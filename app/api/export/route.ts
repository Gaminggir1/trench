import { NextResponse } from "next/server";
import { CARDS } from "@/lib/cards";
import { computeBradleyTerryScores } from "@/lib/bradleyTerry";
import { supabase } from "@/lib/supabase";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");

  if (!process.env.ADMIN_SECRET || key !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: votes, error } = await supabase
    .from("votes")
    .select("winner_id, loser_id, created_at")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const ratings = computeBradleyTerryScores(
    CARDS.map((c) => c.id),
    votes ?? []
  );

  const rankings = CARDS.map((card) => ({
    ...card,
    ...ratings[card.id],
  })).sort((a, b) => b.score - a.score);

  const payload = {
    exportedAt: new Date().toISOString(),
    totalVotes: votes?.length ?? 0,
    rankings,
    votes: votes ?? [],
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="trench-decay-rankings.json"',
    },
  });
}
