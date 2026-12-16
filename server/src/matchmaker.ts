import type { PlayerInfo } from 'shared';

const BASE_WINDOW = 100;
const WIDEN_EVERY_MS = 10_000;

type Waiting = { player: PlayerInfo; since: number };

export class Matchmaker {
  /** Map giữ thứ tự vào hàng: người chờ lâu nhất đứng đầu. */
  private readonly queue = new Map<string, Waiting>();

  join(player: PlayerInfo, now: number): void {
    if (!this.queue.has(player.userId)) this.queue.set(player.userId, { player, since: now });
  }

  updateRating(userId: string, rating: number): void {
    const waiting = this.queue.get(userId);
    if (waiting) waiting.player = { ...waiting.player, rating };
  }

  leave(userId: string): void {
    this.queue.delete(userId);
  }

  has(userId: string): boolean {
    return this.queue.has(userId);
  }

  /** Ghép được cặp nào thì lấy cặp đó ra khỏi hàng. */
  pair(now: number): [PlayerInfo, PlayerInfo][] {
    const pairs: [PlayerInfo, PlayerInfo][] = [];
    for (const [userId, waiting] of this.queue) {
      if (!this.queue.has(userId)) continue;
      const window = BASE_WINDOW + BASE_WINDOW * Math.floor((now - waiting.since) / WIDEN_EVERY_MS);
      const gap = (other: Waiting) => Math.abs(other.player.rating - waiting.player.rating);
      const [best] = [...this.queue.values()]
        .filter((other) => other.player.userId !== userId && gap(other) <= window)
        .sort((a, b) => gap(a) - gap(b));
      if (!best) continue;
      this.queue.delete(userId);
      this.queue.delete(best.player.userId);
      pairs.push([waiting.player, best.player]);
    }
    return pairs;
  }
}
