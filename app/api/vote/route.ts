import { NextResponse } from "next/server";
import { CARDS } from "@/lib/cards";
import { supabase } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { winnerId, loserId } = body as {
      winnerId?: string;
      loserId?: string;
    };

    if (!winnerId || !loserId || winnerId === loserId) {
      return NextResponse.json(
        { error: "Invalid winnerId or loserId" },
        { status: 400 }
      );
    }

    const winnerCard = CARDS.find((c) => c.id === winnerId);
    const loserCard = CARDS.find((c) => c.id === loserId);

    if (!winnerCard || !loserCard) {
      return NextResponse.json(
        { error: "Unknown card ID" },
        { status: 400 }
      );
    }

    // Ensure both cards exist in Supabase before inserting the vote
    // (required because votes.winner_id and votes.loser_id reference cards.id)
    const { error: upsertError } = await supabase.from("cards").upsert(
      [
        {
          id: winnerCard.id,
          name: winnerCard.name,
          description: winnerCard.description,
          rarity: winnerCard.rarity,
        },
        {
          id: loserCard.id,
          name: loserCard.name,
          description: loserCard.description,
          rarity: loserCard.rarity,
        },
      ],
      { onConflict: "id", ignoreDuplicates: true }
    );

    if (upsertError) {
      return NextResponse.json(
        { error: upsertError.message },
        { status: 500 }
      );
    }

    const { error: voteError } = await supabase.from("votes").insert({
      winner_id: winnerId,
      loser_id: loserId,
    });

    if (voteError) {
      return NextResponse.json(
        { error: voteError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}
