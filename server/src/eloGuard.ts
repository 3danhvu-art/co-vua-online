import type { GameSnapshot } from 'shared';

export type EloPolicy = {
  rated: boolean;
  reason: 'repeated_pair' | 'forfeit_streak' | null;
};

// SAN is the server's move history. A ply is one player's move.
export function eligibleForRating(game: GameSnapshot): boolean {
  return game.mode !== 'casual' && !!game.result && game.result.reason !== 'aborted'
    && (game.result.reason !== 'agreement' || game.moves.length >= 20);
}

const PAIR_WINDOW_MS = 30 * 60_000;
const PAIR_THRESHOLD = 3;
const FORFEIT_WINDOW_MS = 10 * 60_000;
const FORFEIT_THRESHOLD = 3;

export class EloGuard {
  private readonly pairs = new Map<string, number[]>();
  private readonly forfeits = new Map<string, number[]>();

  markPair(whiteId: string, blackId: string, now: number): EloPolicy {
    const key = [whiteId, blackId].sort().join(':');
    const recent = (this.pairs.get(key) ?? []).filter((at) => now - at <= PAIR_WINDOW_MS);
    recent.push(now);
    this.pairs.set(key, recent);
    return { rated: recent.length < PAIR_THRESHOLD, reason: recent.length >= PAIR_THRESHOLD ? 'repeated_pair' : null };
  }

  evaluate(game: GameSnapshot, now: number): EloPolicy {
    if (!game.result || !eligibleForRating(game)) return { rated: false, reason: null };

    const pairKey = [game.white.userId, game.black.userId].sort().join(':');
    const pairRecent = (this.pairs.get(pairKey) ?? []).filter((at) => now - at <= PAIR_WINDOW_MS);
    const pairPolicy: EloPolicy = {
      rated: pairRecent.length < PAIR_THRESHOLD,
      reason: pairRecent.length >= PAIR_THRESHOLD ? 'repeated_pair' : null,
    };

    if (game.result.reason === 'resign' || game.result.reason === 'abandon' || game.result.reason === 'timeout') {
      const loser = game.result.winner === null
        ? null
        : game.result.winner === 'w'
          ? game.black.userId
          : game.white.userId;
      if (loser) {
        const recent = (this.forfeits.get(loser) ?? []).filter((at) => now - at <= FORFEIT_WINDOW_MS);
        recent.push(now);
        this.forfeits.set(loser, recent);
        if (recent.length >= FORFEIT_THRESHOLD) return { rated: false, reason: 'forfeit_streak' };
      }
    }

    return pairPolicy;
  }
}
