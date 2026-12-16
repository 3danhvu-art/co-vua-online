import { randomInt, randomUUID } from 'node:crypto';
import {
  type ActionReceipt, type ActionRejectReason, type Color, type GameSnapshot, type GameSyncReply, type GameSyncRequest, type MoveAction, type MatchMode, type PlayerInfo, type RatingChanges, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH,
  type RoomInfo, type RoomOptions, type ServerEvents,
} from 'shared';
import { EloGuard } from './eloGuard';
import { NO_ENGINE_REVIEW, PENDING_ENGINE_REVIEW } from './engineReview';
import { Match, type MatchSettings } from './match';
import { Matchmaker } from './matchmaker';
import { ActionLedger } from './onlineActions';
import { audit, WindowCounter } from './security';

export type Connection = {
  send<E extends keyof ServerEvents>(event: E, ...args: Parameters<ServerEvents[E]>): void;
  close(): void;
};

export type LobbyOptions = {
  now: () => number;
  random: () => number;
  onFinished: (game: GameSnapshot) => void | Promise<RatingChanges | null | void>;
  queueEngineReviews?: boolean;
};

/** Phòng chưa có ai vào thì tự đóng sau 30 phút. */
export const ROOM_TTL_MS = 30 * 60_000;

/** Reconnect can recover an unseen final state while this process still owns it. */
export const RECENT_GAME_TTL_MS = 5 * 60_000;
const MAX_RECENT_GAMES = 128;

type Room = RoomInfo & { host: string; createdAt: number };

export class Lobby {
  private readonly queues: Record<MatchMode, Matchmaker> = { ranked: new Matchmaker(), casual: new Matchmaker() };
  /** Phòng theo mã, và mã phòng theo người tạo (mỗi người một phòng). */
  private readonly rooms = new Map<string, Room>();
  private readonly hosting = new Map<string, string>();
  private readonly eloGuard = new EloGuard();
  private readonly replacements = new WindowCounter();
  private readonly online = new Map<string, { player: PlayerInfo; connection: Connection }>();
  private readonly playing = new Map<string, Match>();
  private readonly ledgers = new WeakMap<Match, ActionLedger>();
  private readonly recent = new Map<string, { match: Match; until: number }>();

  constructor(private readonly options: LobbyOptions) {}

  connect(player: PlayerInfo, connection: Connection, resumeGameId?: string): void {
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
    const completed = !match && resumeGameId ? this.recentGame(player.userId, resumeGameId) : undefined;
    connection.send('session:ready', !!(match || completed));
    if (!match) {
      if (completed) this.sendState(completed, player.userId);
      return;
    }
    match.reconnect(match.colorOf(player.userId)!, this.options.now());
    if (match.result) this.finish(match);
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
    const before = match.revision;
    action(match, match.colorOf(userId)!, this.options.now());
    if (match.result) this.finish(match);
    else if (match.revision !== before) this.broadcast(match);
    else this.sendState(match, userId);
  }

  submitMove(userId: string, connection: Connection, request: MoveAction): ActionReceipt {
    const { gameId, actionId, expectedRevision } = request;
    const scope = { gameId, actionId };
    const reject = (reason: ActionRejectReason, revision: number | null = null): ActionReceipt =>
      ({ ...scope, ok: false, reason, revision });
    if (this.online.get(userId)?.connection !== connection) return reject('session_replaced');
    const active = this.playing.get(userId);
    const match = active?.id === gameId ? active : this.recentGame(userId, gameId);
    if (!match) return reject('not_found');
    const color = match.colorOf(userId)!;
    const ledger = this.ledgers.get(match)!;
    const prior = ledger.lookup(color, request);
    if (prior === 'conflict') return reject('action_conflict', match.revision);
    if (prior) return prior; // Same ID and payload wins over stale revision, even after checkmate.
    if (!ledger.hasSpace(color)) return reject('action_limit', match.revision);

    const now = this.options.now();
    match.tick(now);
    let receipt: ActionReceipt;
    if (match.result) receipt = reject('game_finished', match.revision);
    else if (!match.canUseMoveRevision(expectedRevision)) receipt = reject('stale_revision', match.revision);
    else if (!match.move(color, request, now)) receipt = reject('illegal_move', match.revision);
    else receipt = { ...scope, ok: true, revision: match.revision };
    ledger.record(color, request, receipt);
    if (match === active && match.result) this.finish(match);
    else if (receipt.ok) this.broadcast(match);
    return receipt;
  }

  syncGame(userId: string, connection: Connection, { gameId, actionId }: GameSyncRequest): GameSyncReply {
    if (this.online.get(userId)?.connection !== connection) return { gameId, ok: false, reason: 'session_replaced' };
    const active = this.playing.get(userId);
    const match = active?.id === gameId ? active : this.recentGame(userId, gameId);
    if (!match) return { gameId, ok: false, reason: 'not_found' };
    const now = this.options.now();
    if (match === active && match.tick(now)) this.finish(match);
    const you = match.colorOf(userId)!;
    return { gameId, ok: true, snapshot: match.snapshot(now), you, action: this.ledgers.get(match)!.receipt(you, actionId) };
  }

  private recentGame(userId: string, gameId: string): Match | undefined {
    const item = this.recent.get(gameId);
    if (!item) return undefined;
    if (item.until <= this.options.now()) {
      this.recent.delete(gameId);
      return undefined;
    }
    return item.match.colorOf(userId) ? item.match : undefined;
  }

  tick(): void {
    const now = this.options.now();
    for (const [id, item] of this.recent) {
      if (item.until <= now) this.recent.delete(id);
    }
    for (const match of new Set(this.playing.values())) {
      if (match.tick(now)) this.finish(match);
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
    this.ledgers.set(match, new ActionLedger());
    this.playing.set(white.userId, match);
    this.playing.set(black.userId, match);
    this.broadcast(match);
  }

  private sendState(match: Match, userId: string): void {
    this.online.get(userId)?.connection.send('game:state', match.snapshot(this.options.now()), match.colorOf(userId)!);
  }

  private broadcast(match: Match): void {
    this.sendState(match, match.white.userId);
    this.sendState(match, match.black.userId);
  }

  private finish(match: Match): void {
    const now = this.options.now();
    this.recent.set(match.id, { match, until: now + RECENT_GAME_TTL_MS });
    if (this.recent.size > MAX_RECENT_GAMES) this.recent.delete(this.recent.keys().next().value!);
    this.broadcast(match);
    this.playing.delete(match.white.userId);
    this.playing.delete(match.black.userId);
    const snapshot = match.snapshot(now);
    // Ván giao lưu không tính Elo và không đếm vào luật chống cày điểm.
    const policy = match.mode === 'casual' ? { rated: false, reason: null } : this.eloGuard.evaluate(snapshot, now);
    const baseGame = { ...snapshot, rated: policy.rated, integrityReason: policy.reason };
    const shouldReview = this.options.queueEngineReviews && snapshot.result?.reason !== 'aborted';
    const game = { ...baseGame, engineReview: shouldReview ? PENDING_ENGINE_REVIEW : NO_ENGINE_REVIEW };

    Promise.resolve()
      .then(() => this.options.onFinished(game))
      .then((changes) => {
        if (changes) this.applyRatings(baseGame, changes);
      })
      .catch((error) => console.error('Không lưu được ván', game.id, error));
  }
}
