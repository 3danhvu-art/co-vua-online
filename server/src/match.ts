import { Chess } from 'chess.js';
import { type Color, type GameSnapshot, type PlayerInfo, type Promotion, type Result, statusOf } from 'shared';

export const CLOCK_MS = 10 * 60_000;
export const FIRST_MOVE_MS = 30_000;
export const RECONNECT_MS = 60_000;

const other = (color: Color): Color => (color === 'w' ? 'b' : 'w');

/** Một ván online. Mọi hàm nhận `now` (mili giây) để server là nơi duy nhất giữ giờ. */
export class Match {
  result: Result | null = null;
  private readonly chess: Chess;
  private readonly clock: Record<Color, number> = { w: CLOCK_MS, b: CLOCK_MS };
  private readonly gone: Record<Color, number | null> = { w: null, b: null };
  private drawOffer: Color | null = null;
  /** Lúc bắt đầu lượt hiện tại. */
  private turnStart: number;

  constructor(
    readonly id: string,
    readonly white: PlayerInfo,
    readonly black: PlayerInfo,
    now: number,
    fen?: string,
  ) {
    this.chess = new Chess(fen);
    this.turnStart = now;
  }

  colorOf(userId: string): Color | null {
    if (userId === this.white.userId) return 'w';
    return userId === this.black.userId ? 'b' : null;
  }

  private get started(): boolean {
    return this.chess.history().length >= 2;
  }

  /** Kết thúc ván nếu đã qua một mốc thời gian. Trả về true nếu ván vừa kết thúc. */
  tick(now: number): boolean {
    if (this.result) return false;
    const turn = this.chess.turn();
    const events: [number, () => Result][] = [
      this.started
        ? [this.turnStart + this.clock[turn], () => this.timeoutResult(turn)]
        : [this.turnStart + FIRST_MOVE_MS, () => ({ winner: null, reason: 'aborted' })],
    ];
    for (const color of ['w', 'b'] as const) {
      const since = this.gone[color];
      if (since !== null) events.push([since + RECONNECT_MS, () => this.forfeit(color, 'abandon')]);
    }
    const [deadline, outcome] = events.sort((a, b) => a[0] - b[0])[0];
    if (now < deadline) return false;
    this.finish(outcome(), deadline);
    return true;
  }

  move(color: Color, move: { from: string; to: string; promotion?: Promotion }, now: number): boolean {
    this.tick(now);
    if (this.result || color !== this.chess.turn()) return false;
    const found = this.chess
      .moves({ verbose: true })
      .find((m) => m.from === move.from && m.to === move.to && (!m.promotion || m.promotion === move.promotion));
    if (!found) return false;
    if (this.started) this.clock[color] -= now - this.turnStart;
    this.chess.move(found.san);
    this.turnStart = now;
    if (this.drawOffer === other(color)) this.drawOffer = null;
    const status = statusOf(this.chess);
    if (status.over) this.finish({ winner: status.winner, reason: status.reason }, now);
    return true;
  }

  resign(color: Color, now: number): void {
    this.tick(now);
    if (!this.result) this.finish(this.forfeit(color, 'resign'), now);
  }

  offerDraw(color: Color, now: number): void {
    this.tick(now);
    if (this.result) return;
    if (this.drawOffer === other(color)) this.finish({ winner: null, reason: 'agreement' }, now);
    else this.drawOffer = color;
  }

  declineDraw(color: Color, now: number): void {
    this.tick(now);
    if (this.drawOffer === other(color)) this.drawOffer = null;
  }

  disconnect(color: Color, now: number): void {
    this.tick(now);
    this.gone[color] ??= now;
  }

  reconnect(color: Color, now: number): void {
    this.tick(now);
    this.gone[color] = null;
  }

  snapshot(now: number): GameSnapshot {
    const clock = { ...this.clock };
    const turn = this.chess.turn();
    if (!this.result && this.started) clock[turn] = Math.max(0, clock[turn] - (now - this.turnStart));
    return {
      id: this.id,
      white: this.white,
      black: this.black,
      moves: this.chess.history(),
      clock,
      drawOffer: this.drawOffer,
      result: this.result,
    };
  }

  private forfeit(loser: Color, reason: 'resign' | 'abandon'): Result {
    return this.started ? { winner: other(loser), reason } : { winner: null, reason: 'aborted' };
  }

  private timeoutResult(loser: Color): Result {
    // Đối thủ chỉ còn vua, hoặc vua và một mã/tượng: không đủ quân để thắng.
    const pieces = this.chess.board().flat().filter((p) => p && p.color !== loser && p.type !== 'k');
    const canWin = pieces.length > 1 || pieces.some((p) => p!.type !== 'n' && p!.type !== 'b');
    return { winner: canWin ? other(loser) : null, reason: 'timeout' };
  }

  private finish(result: Result, at: number): void {
    const turn = this.chess.turn();
    // Ván kết thúc sau nước đi thì turnStart === at nên không trừ gì thêm.
    if (this.started) this.clock[turn] = Math.max(0, this.clock[turn] - (at - this.turnStart));
    this.result = result;
    this.drawOffer = null;
  }
}
