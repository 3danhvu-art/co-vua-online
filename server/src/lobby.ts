import type { ReadSettlements } from './recorder';
import { randomInt, randomUUID } from 'node:crypto';
import {
  type Color, type GameSnapshot, type MatchMode, type PlayerInfo, type RatingChanges, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH,
  type RoomInfo, type RoomOptions, type ServerEvents,
} from 'shared';
import { EloGuard } from './eloGuard';
import { NO_ENGINE_REVIEW, PENDING_ENGINE_REVIEW } from './engineReview';
import { Match, type MatchSettings } from './match';
import { Matchmaker } from './matchmaker';
import { audit, WindowCounter } from './security';

export type Connection = {
  send<E extends keyof ServerEvents>(event: E, ...args: Parameters<ServerEvents[E]>): void;
  close(): void;
};

export type LobbyOptions = {
  now: () => number;
  random: () => number;
  persistFinished?: (game: GameSnapshot) => void | Promise<void>;
  onFinished: (game: GameSnapshot) => void | Promise<RatingChanges | null | void>;
  queueEngineReviews?: boolean;
};

/** Phòng chưa có ai vào thì tự đóng sau 30 phút. */
export const ROOM_TTL_MS = 30 * 60_000;

type PendingSave = { game: GameSnapshot; retryAt: number; inFlight: boolean };

type Room = RoomInfo & { host: string; createdAt: number };

export class Lobby {
  private readonly queues: Record<MatchMode, Matchmaker> = { ranked: new Matchmaker(), casual: new Matchmaker() };
  /** Phòng theo mã, và mã phòng theo người tạo (mỗi người một phòng). */
  private readonly rooms = new Map<string, Room>();
  private readonly hosting = new Map<string, string>();
  private readonly eloGuard = new EloGuard();
  private readonly replacements = new WindowCounter();
  private readonly online = new Map<string, { player: PlayerInfo; connection: Connection; lastVersion?: number }>();
  private readonly saving = new Map<Match,PendingSave>();
  private readonly playing = new Map<string, Match>();

  constructor(private readonly options: LobbyOptions) {}

  connect(player: PlayerInfo, connection: Connection): void {
    const previous = this.online.get(player.userId);
    this.online.set(player.userId, { player, connection });
    if (previous) {
      const now = this.options.now();
      const count = this.replacements.record(player.userId, now, 10 * 60_000, 3);
      if (count) audit({ event: 'suspicious_activity', socketId: 'lobby', userId: player.userId, category: 'reconnect_scan', count });
      this.leaveQueues(player.userId);
      this.closeRoom(player.userId);
      previous.connection.send('session:replaced');
      previous.connection.close();
    }
    const match = this.playing.get(player.userId);
    connection.send('session:ready', match !== undefined);
    if (!match) return;
    match.reconnect(match.colorOf(player.userId)!, this.options.now());
    if (match.result && !this.saving.has(match)) this.finish(match);
    else this.sendState(match, player.userId);
  }

  disconnect(userId: string, connection: Connection): void {
    if (this.online.get(userId)?.connection !== connection) return;
    this.online.delete(userId);
    this.leaveQueues(userId);
    this.closeRoom(userId);
    const match = this.playing.get(userId);
    if (!match) return;
    match.disconnect(match.colorOf(userId)!, this.options.now());
    if (match.result) this.finish(match);
  }

  joinQueue(userId: string, mode: MatchMode = 'ranked'): void {
    const entry = this.online.get(userId);
    if (!entry) return;
    if (this.playing.has(userId)) return this.sendState(this.playing.get(userId)!, userId);
    this.closeRoom(userId, true);
    // Mỗi lúc chỉ chờ ở một hàng.
    this.queues[mode === 'ranked' ? 'casual' : 'ranked'].leave(userId);
    this.queues[mode].join(entry.player, this.options.now());
    entry.connection.send('queue:status', true, mode);
    this.pair();
  }

  leaveQueue(userId: string): void {
    this.leaveQueues(userId);
    this.online.get(userId)?.connection.send('queue:status', false);
  }

  /** Mở phòng riêng: chỉ ai có mã (hoặc được mời) mới vào được. */
  createRoom(userId: string, options: RoomOptions): void {
    const entry = this.online.get(userId);
    if (!entry) return;
    if (this.playing.has(userId)) return this.sendState(this.playing.get(userId)!, userId);
    if (options.style !== 'classic') return entry.connection.send('room:error', 'unsupported');
    this.leaveQueues(userId);
    this.closeRoom(userId);
    const room: Room = { ...options, code: this.newRoomCode(), host: userId, createdAt: this.options.now() };
    this.rooms.set(room.code, room);
    this.hosting.set(userId, room.code);
    entry.connection.send('room:created', this.roomInfo(room));
  }

  cancelRoom(userId: string): void {
    this.closeRoom(userId, true);
  }

  joinRoom(userId: string, code: string): void {
    const entry = this.online.get(userId);
    if (!entry) return;
    if (this.playing.has(userId)) return this.sendState(this.playing.get(userId)!, userId);
    const room = this.rooms.get(code);
    const host = room && this.online.get(room.host);
    if (!room || !host) return entry.connection.send('room:error', 'not_found');
    if (room.host === userId) return entry.connection.send('room:error', 'self');
    if (this.playing.has(room.host)) return entry.connection.send('room:error', 'busy');
    this.leaveQueues(userId);
    this.closeRoom(userId);
    this.rooms.delete(code);
    this.hosting.delete(room.host);
    const hostWhite = room.color === 'random' ? this.options.random() < 0.5 : room.color === 'w';
    const [white, black] = hostWhite ? [host.player, entry.player] : [entry.player, host.player];
    this.start(white, black, { mode: room.mode, timeControl: room.timeControl, room: room.code });
  }

  /**
   * Chỗ nối cho lời mời trực tiếp (phần bạn bè): tra phòng đang mở của một người
   * để gửi mã cho bạn bè; người được mời vào bằng `joinRoom` như nhập mã.
   */
  roomOf(userId: string): RoomInfo | null {
    const code = this.hosting.get(userId);
    const room = code ? this.rooms.get(code) : undefined;
    return room ? this.roomInfo(room) : null;
  }

  act(userId: string, gameId: string, action: (match: Match, color: Color, now: number) => void): void {
    const match = this.playing.get(userId);
    if (!match || match.id !== gameId) return;
    if (this.saving.has(match)) return this.sendState(match,userId);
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
      if (this.saving.has(match) || match.tick(now)) this.finish(match);
    }
    for (const room of [...this.rooms.values()]) {
      if (now - room.createdAt >= ROOM_TTL_MS) this.closeRoom(room.host, true);
    }
    this.pair();
  }

  private leaveQueues(userId: string): void {
    this.queues.ranked.leave(userId);
    this.queues.casual.leave(userId);
  }

  private closeRoom(userId: string, notify = false): void {
    const code = this.hosting.get(userId);
    if (!code) return;
    this.hosting.delete(userId);
    this.rooms.delete(code);
    if (notify) this.online.get(userId)?.connection.send('room:closed');
  }

  private roomInfo({ code, mode, timeControl, color, style }: Room): RoomInfo {
    return { code, mode, timeControl, color, style };
  }

  /** Mã lấy từ nguồn ngẫu nhiên mật mã để không đoán được mã phòng người khác. */
  private newRoomCode(): string {
    for (;;) {
      let code = '';
      for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
        code += ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
  }

  async refreshSettlements(read: ReadSettlements, gameId?: string): Promise<void> {
    // A response for an old connection must never reset a new session's profile.
    const pending = [...this.online.entries()];
    for (let i=0; i<pending.length; i+=100) {
      const sessions = new Map(pending.slice(i,i+100));
      const updates = await read([...sessions.keys()],gameId);
      for (const row of updates) {
        const userId = row.user_id;
        const entry = sessions.get(userId);
        if (!entry || this.online.get(userId) !== entry || row.settlement_version <= (entry.lastVersion ?? 0)) continue;
        const match = this.playing.get(userId);
        // A worker may finish while the first insert acknowledgement is lost.
        // Send the confirmed rating only after the terminal snapshot.
        if (match?.id === row.game_id && this.saving.has(match)) continue;
        entry.lastVersion = row.settlement_version;
        const change = { before: row.rating_before, after: row.rating_after };
        entry.player = { ...entry.player, rating: change.after };
        this.queues.ranked.updateRating(userId, change.after);
        this.queues.casual.updateRating(userId, change.after);
        entry.connection.send('rating:update',row.game_id,change);
      }
    }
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
    for (const mode of ['ranked', 'casual'] as const) {
      for (const pair of this.queues[mode].pair(now)) {
        const [white, black] = this.options.random() < 0.5 ? pair : [pair[1], pair[0]];
        this.start(white, black, { mode });
      }
    }
  }

  private start(white: PlayerInfo, black: PlayerInfo, settings: MatchSettings): void {
    const now = this.options.now();
    if (settings.mode !== 'casual') this.eloGuard.markPair(white.userId, black.userId, now);
    const match = new Match(randomUUID(), white, black, now, undefined, settings);
    this.playing.set(white.userId, match);
    this.playing.set(black.userId, match);
    this.broadcast(match);
  }

  private sendState(match: Match, userId: string, final?: GameSnapshot): void {
    const saved = this.saving.get(match)?.game;
    const game = final ?? (saved
      ? {...saved,result:null,drawOffer:null,savingResult:true as const}
      : match.snapshot(this.options.now()));
    this.online.get(userId)?.connection.send('game:state', game, match.colorOf(userId)!);
  }

  private broadcast(match: Match, final?: GameSnapshot): void {
    this.sendState(match, match.white.userId, final);
    this.sendState(match, match.black.userId, final);
  }

  private finish(match: Match): void {
    const now = this.options.now();
    const persist = this.options.persistFinished;
    let pending = this.saving.get(match);
    if (!pending) {
      // Snapshot and rating policy are evaluated once, before any RPC can run.
      const snapshot = match.snapshot(now);
      const policy = match.mode === 'casual' ? { rated:false, reason:null } : this.eloGuard.evaluate(snapshot, now);
      const shouldReview = this.options.queueEngineReviews && snapshot.result?.reason !== 'aborted';
      const game = { ...snapshot, rated:policy.rated, integrityReason:policy.reason,
        engineReview: shouldReview ? PENDING_ENGINE_REVIEW : NO_ENGINE_REVIEW };
      // An aborted start is a cancellation, not a database-recorded result.
      // No-persistence Lobby fixtures retain their synchronous behavior.
      if (!persist || game.result?.reason === 'aborted') return this.complete(match,game);
      pending = {game,retryAt:now,inFlight:false};
      this.saving.set(match,pending);
      this.broadcast(match);
    }
    if (!persist || pending.inFlight || now < pending.retryAt) return;
    const job = pending;
    job.inFlight = true;
    void Promise.resolve()
      .then(() => persist(job.game))
      .then(() => {
        if (this.saving.get(match) !== job) return;
        this.saving.delete(match);
        this.complete(match,job.game);
      }, () => {
        if (this.saving.get(match) !== job) return;
        job.inFlight = false;
        job.retryAt = this.options.now() + 5_000;
        console.error('Chưa nhận xác nhận ghi ván; đang thử lại',match.id);
      });
  }

  private complete(match: Match, saved: GameSnapshot): void {
    this.broadcast(match,saved);
    this.playing.delete(match.white.userId);
    this.playing.delete(match.black.userId);
    Promise.resolve()
      .then(() => this.options.onFinished(saved))
      .then((changes) => {
        if (changes && saved.rated && saved.engineReview?.status !== 'pending') this.applyRatings(saved, changes);
      })
      .catch(() => console.error('Không thể đồng bộ sau ván', saved.id));
  }
}
