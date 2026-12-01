export interface VoteRecord {
  winner_id: string;
  loser_id: string;
}

export interface CardRating {
  id: string;
  strength: number;
  /** Human-readable score centered around 1000 */
  score: number;
  wins: number;
  losses: number;
}

/**
 * Estimates card strength using the Bradley-Terry model via
 * iterative Minorization-Maximization (MM).
 *
 * A small prior (virtual half-win/half-loss against a baseline) keeps
 * cards with 0 wins or 0 losses from collapsing to 0 or infinity.
 */
export function computeBradleyTerryScores(
  cardIds: string[],
  votes: VoteRecord[],
  iterations = 30
): Record<string, CardRating> {
  const wins: Record<string, number> = {};
  const losses: Record<string, number> = {};
  const matchups: Record<string, Record<string, number>> = {};
  const strength: Record<string, number> = {};

  for (const id of cardIds) {
    wins[id] = 0;
    losses[id] = 0;
    matchups[id] = {};
    strength[id] = 1.0;
  }

  for (const vote of votes) {
    if (!(vote.winner_id in wins) || !(vote.loser_id in wins)) continue;
    if (vote.winner_id === vote.loser_id) continue;

    wins[vote.winner_id] += 1;
    losses[vote.loser_id] += 1;
    matchups[vote.winner_id][vote.loser_id] =
      (matchups[vote.winner_id][vote.loser_id] ?? 0) + 1;
    matchups[vote.loser_id][vote.winner_id] =
      (matchups[vote.loser_id][vote.winner_id] ?? 0) + 1;
  }

  const activeIds = cardIds.filter((id) => wins[id] + losses[id] > 0);

  // Iterative MM update (only on cards that have at least 1 vote)
  for (let iter = 0; iter < iterations; iter++) {
    if (activeIds.length === 0) break;
    const nextStrength: Record<string, number> = {};

    for (const i of activeIds) {
      let denom = 0;
      for (const j of activeIds) {
        if (i === j) continue;
        const nij = matchups[i][j] ?? 0;
        if (nij > 0) {
          denom += nij / (strength[i] + strength[j]);
        }
      }

      // Small smoothing prior (+0.5 win, +0.5/strength[i] denom) prevents 0/NaN
      const smoothedWins = wins[i] + 0.5;
      const smoothedDenom = denom + 0.5 / (strength[i] + 1);
      nextStrength[i] = smoothedWins / smoothedDenom;
    }

    // Normalize geometric mean of active cards to 1.0 so unvoted cards don't skew scores
    const logSum = activeIds.reduce(
      (sum, id) => sum + Math.log(Math.max(nextStrength[id], 1e-9)),
      0
    );
    const scale = Math.exp(logSum / activeIds.length);
    for (const id of activeIds) {
      strength[id] = nextStrength[id] / scale;
    }
  }

  const results: Record<string, CardRating> = {};
  for (const id of cardIds) {
    results[id] = {
      id,
      strength: strength[id],
      score: Math.round(1000 + 400 * Math.log10(Math.max(strength[id], 1e-9))),
      wins: wins[id],
      losses: losses[id],
    };
  }

  return results;
}
