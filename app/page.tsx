"use client";

import { useState, useCallback, useEffect } from "react";
import { CARDS, type Card } from "@/lib/cards";

function pickRandomPair(excludeIds?: [string, string]): [Card, Card] {
  const pool = [...CARDS];
  const firstIndex = Math.floor(Math.random() * pool.length);
  const first = pool.splice(firstIndex, 1)[0];

  let secondIndex = Math.floor(Math.random() * pool.length);
  let second = pool[secondIndex];

  // Avoid showing the exact same pair twice in a row when possible
  if (
    excludeIds &&
    pool.length > 1 &&
    ((first.id === excludeIds[0] && second.id === excludeIds[1]) ||
      (first.id === excludeIds[1] && second.id === excludeIds[0]))
  ) {
    secondIndex = (secondIndex + 1) % pool.length;
    second = pool[secondIndex];
  }

  return [first, second];
}

export default function Home() {
  const [pair, setPair] = useState<[Card, Card]>([CARDS[0], CARDS[1]]);
  const [votesCast, setVotesCast] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPair(pickRandomPair());
  }, []);

  const handleVote = useCallback(
    async (winner: Card, loser: Card) => {
      if (submitting) return;
      setSubmitting(true);
      setError(null);

      try {
        const res = await fetch("/api/vote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ winnerId: winner.id, loserId: loser.id }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Failed to record vote");
        }

        setVotesCast((n) => n + 1);
        setPair(pickRandomPair([winner.id, loser.id]));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setSubmitting(false);
      }
    },
    [submitting]
  );

  const [left, right] = pair;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center px-6 py-12">
      <header className="w-full max-w-4xl flex flex-col items-center text-center gap-3 mb-8">
        <h1 className="text-4xl font-bold tracking-tight">
          Trench: Decay — Card Voting
        </h1>
        <div className="text-lg text-zinc-400">
          Session votes: <span className="font-semibold text-zinc-100">{votesCast}</span>
        </div>
        <p className="text-lg text-zinc-300">
          Keep in mind that different people and different builds will value different cards! This is just a general survey!
        </p>
      </header>

      <main className="w-full max-w-4xl mb-8">
        {error && (
          <div className="mb-6 border border-red-800 bg-red-950/60 px-4 py-3 text-sm text-red-200 text-center">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { card: left, opponent: right },
            { card: right, opponent: left },
          ].map(({ card, opponent }) => (
            <button
              key={card.id}
              type="button"
              disabled={submitting}
              onClick={() => handleVote(card, opponent)}
              className="group text-center border border-zinc-800 bg-zinc-900/70 p-8 transition-all hover:border-zinc-500 hover:bg-zinc-900 hover:-translate-y-0.5 disabled:opacity-50 disabled:pointer-events-none cursor-pointer flex flex-col items-center justify-center min-h-[240px]"
            >
              {card.image ? (
                <img
                  src={card.image}
                  alt={card.name}
                  className="w-[180px] h-[315px] object-contain mx-auto mb-4 border border-zinc-800"
                />
              ) : (
                <div className="w-[180px] h-[315px] mx-auto mb-4 border border-dashed border-zinc-800 bg-zinc-950/60 flex items-center justify-center text-xs text-zinc-600">
                  No image yet
                </div>
              )}
              <h2 className="text-3xl font-semibold text-zinc-50 mb-2 group-hover:text-white">
                {card.name}
              </h2>
              {card.description && (
                <p className="text-lg text-zinc-400 leading-relaxed">{card.description}</p>
              )}
            </button>
          ))}
        </div>
      </main>

      <footer className="w-full max-w-4xl flex items-center justify-center gap-6 border-t border-zinc-800 pt-6">
        <button
          type="button"
          onClick={() => setPair(pickRandomPair([left.id, right.id]))}
          disabled={submitting}
          className="text-base text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
        >
          Skip this matchup
        </button>

        <span className="text-base text-zinc-500">
          Your votes are recorded anonymously.
        </span>
      </footer>
    </div>
  );
}
