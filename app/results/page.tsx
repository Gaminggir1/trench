import { Suspense } from "react";
import Link from "next/link";
import { CARDS } from "@/lib/cards";
import { computeBradleyTerryScores } from "@/lib/bradleyTerry";
import { supabase } from "@/lib/supabase";

async function ResultsContent() {
  const { data: votes, error } = await supabase
    .from("votes")
    .select("winner_id, loser_id");

  const ratings = computeBradleyTerryScores(
    CARDS.map((c) => c.id),
    votes ?? []
  );

  const ranked = CARDS.map((card) => ({
    ...card,
    ...ratings[card.id],
  })).sort((a, b) => b.score - a.score);

  return (
    <>
      <p className="text-sm text-zinc-400 mb-6">
        Based on {votes?.length ?? 0} total recorded votes (Bradley–Terry model)
      </p>

      {error && (
        <div className="mb-6 rounded-lg border border-red-800 bg-red-950/60 px-4 py-3 text-sm text-red-200">
          Could not load votes: {error.message}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/50">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-400 bg-zinc-900">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Card</th>
              <th className="px-4 py-3">Rarity</th>
              <th className="px-4 py-3 text-right">Score</th>
              <th className="px-4 py-3 text-right">W – L</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/80">
            {ranked.map((card, index) => (
              <tr key={card.id} className="hover:bg-zinc-900/80">
                <td className="px-4 py-3.5 font-mono text-zinc-400">
                  {index + 1}
                </td>
                <td className="px-4 py-3.5">
                  <div className="font-medium text-zinc-100">{card.name}</div>
                  <div className="text-xs text-zinc-400">{card.description}</div>
                </td>
                <td className="px-4 py-3.5 text-zinc-300">{card.rarity}</td>
                <td className="px-4 py-3.5 text-right font-mono font-semibold text-zinc-100">
                  {card.score}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-zinc-400">
                  {card.wins} – {card.losses}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

async function ResultsGate({
  searchParams,
}: {
  searchParams: Promise<{ key?: string }>;
}) {
  const { key } = await searchParams;

  if (!process.env.ADMIN_SECRET || key !== process.env.ADMIN_SECRET) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center px-6">
        <div className="text-center">
          <h1 className="text-xl font-bold mb-2">Access Denied</h1>
          <p className="text-sm text-zinc-400">This page is private.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 px-6 py-12">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <h1 className="text-2xl font-bold tracking-tight">
            Trench: Decay — Rankings
          </h1>
          <div className="flex items-center gap-3">
            <a
              href={`/api/export?key=${encodeURIComponent(key)}`}
              className="rounded-full border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-900 transition-colors"
            >
              Download JSON
            </a>
            <Link
              href="/"
              className="rounded-full bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 hover:bg-white transition-colors"
            >
              Back to Voting
            </Link>
          </div>
        </header>

        <ResultsContent />
      </div>
    </div>
  );
}

export default function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ key?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center text-sm">
          Loading...
        </div>
      }
    >
      <ResultsGate searchParams={searchParams} />
    </Suspense>
  );
}
