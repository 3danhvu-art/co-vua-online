import { randomUUID } from 'node:crypto';
import type { Color, GameSnapshot, PlayerInfo, RatingChanges, ServerEvents } from 'shared';
import { EloGuard } from './eloGuard';
import { NO_ENGINE_REVIEW, reviewGame, type AnalyzePosition } from './engineReview';
import { Match } from './match';
import { Matchmaker } from './matchmaker';
import { audit, WindowCounter } from './security';

export type Connection = {
  send<E extends keyof ServerEvents>(event: E, ...args: Parameters<ServerEvents[E]>): void;
  close(): void;
};

export type LobbyOptions = {
  now: () => number;
  random: () => number;
  onFinished: (game: GameSnapshot) => void | Promise<RatingChanges | null | void>;
  analyzeGame?: AnalyzePosition;
};

export class Lobby {
  private readonly queue = new Matchmaker();
  private readonly eloGuard = new EloGuard();
  private readonly replacements = new WindowCounter();
  private readonly online = new Map<string, { player: PlayerInfo; connection: Connection }>();
  private readonly playing = new Map<string, Match>();

  constructor(private readonly options: LobbyOptions) {}

  connect(player: PlayerInfo, connection: Connection): void {
    const previous = this.online.get(player.userId);
    this.online.set(player.userId, { player, connection });
    if (previous) {
      const now = this.options.now();
      const count = this.replacements.record(player.userId, now, 10 * 60_000, 3);
      if (count) audit({ event: 'suspicious_activity', socketId: 'lobby', userId: player.userId, category: 'reconnect_scan', count });
      this.queue.leave(player.userId);
      previous.connection.send('session:replaced');
      previous.connection.close();
    }
    const match = this.playing.get(player.userId);
    connection.send('session:ready', match !== undefined);
    if (!match) return;
    match.reconnect(match.colorOf(player.userId)!, this.options.now());
    if (match.result) this.finish(match);
    else this.sendState(match, player.userId);
  }

  disconnect(userId: string, connection: Connection): void {
    if (this.online.get(userId)?.connection !== connection) return;
    this.online.delete(userId);
    this.queue.leave(userId);
    const match = this.playing.get(userId);
    if (!match) return;
    match.disconnect(match.colorOf(userId)!, this.options.now());
    if (match.result) this.finish(match);
  }

  joinQueue(userId: string): void {
    const entry = this.online.get(userId);
    if (!entry) return;
    if (this.playing.has(userId)) return this.sendState(this.playing.get(userId)!, userId);
    this.queue.join(entry.player, this.options.now());
    entry.connection.send('queue:status', true);
    this.pair();
  }

  leaveQueue(userId: string): void {
    this.queue.leave(userId);
    this.online.get(userId)?.connection.send('queue:status', false);
  }

  act(userId: string, gameId: string, action: (match: Match, color: Color, now: number) => void): void {
    const match = this.playing.get(userId);
    if (!match || match.id !== gameId) return;
    const signature = () => {
      const { moves, drawOffer, result } = match.snapshot(this.options.now());
      return JSON.stringify([moves.length, drawOffer, result]);
    };
    const before = signature();
    action(match, match.colorOf(userId)!, this.options.now());
    if (match.result) this.finish(match);
    else if (signature() !== before) this.broadcast(match);
    else this.sendState(match, userId);
  }

  tick(): void {
    const now = this.options.now();
    for (const match of new Set(this.playing.values())) {
      if (match.tick(now)) this.finish(match);
    }
    this.pair();
  }

  private applyRatings(game: GameSnapshot, changes: RatingChanges): void {
    for (const color of ['w', 'b'] as const) {
      const { userId } = color === 'w' ? game.white : game.black;
      const entry = this.online.get(userId);
      if (!entry) continue;
      entry.player = { ...entry.player, rating: changes[color].after };
      entry.connection.send('rating:update', game.id, changes[color]);
    }
  }

  private pair(): void {
    const now = this.options.now();
    for (const pair of this.queue.pair(now)) {
      const [white, black] = this.options.random() < 0.5 ? pair : [pair[1], pair[0]];
      this.eloGuard.markPair(white.userId, black.userId, now);
      const match = new Match(randomUUID(), white, black, now);
      this.playing.set(white.userId, match);
      this.playing.set(black.userId, match);
      this.broadcast(match);
    }
  }

  private sendState(match: Match, userId: string): void {
    this.online.get(userId)?.connection.send('game:state', match.snapshot(this.options.now()), match.colorOf(userId)!);
  }

  private broadcast(match: Match): void {
    this.sendState(match, match.white.userId);
    this.sendState(match, match.black.userId);
  }

  private finish(match: Match): void {
    this.broadcast(match);
    this.playing.delete(match.white.userId);
    this.playing.delete(match.black.userId);
    const now = this.options.now();
    const snapshot = match.snapshot(now);
    const policy = this.eloGuard.evaluate(snapshot, now);
    const baseGame = { ...snapshot, rated: policy.rated, integrityReason: policy.reason };

    Promise.resolve()
      .then(async () => {
        const engineReview = this.options.analyzeGame
          ? await reviewGame(baseGame.moves, this.options.analyzeGame)
          : NO_ENGINE_REVIEW;
        return { ...baseGame, engineReview };
      })
      .then((game) => this.options.onFinished(game))
      .then((changes) => changes && this.applyRatings(baseGame, changes))
      .catch((error) => console.error('Không lưu hoặc phân tích được ván', baseGame.id, error));
  }
}
