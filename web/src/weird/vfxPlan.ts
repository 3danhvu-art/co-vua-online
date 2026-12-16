/**
 * Ghép sự kiện và trạng thái Weird với tên VFX của AI 2 (web/src/vfx, docs/design/vfx/yeu-cau.md mục 2).
 * Thuần dữ liệu, không đụng DOM: WeirdVfx.tsx gọi playEffect / startAmbient theo danh sách này.
 */
import { type MoveInput, nameOf, parseSquare, type SkillCode, type WeirdEvent, type WeirdState } from 'shared';
import { statusEffects } from '../vfx';
import type { PieceCode } from '../ui/game-data';

/** Hiệu ứng một lần. `sprite`: ô (trong thế cờ trước nước) của quân mà hiệu ứng vẽ lại, như quân cháy hay rơi hố. */
export type Shot = { name: string; squares: string[]; sprite?: PieceCode };
/** Hiệu ứng lặp trên một nhóm ô; `sprite` là quân đang đứng trên ô đó (Tường Băng, Băng Lạnh vẽ băng lên quân). */
export type Loop = { name: string; squares: string[]; sprite?: PieceCode };

const codeOf = (p: { color: string; type: string }): PieceCode => `${p.color}${p.type === 'z' ? 'p' : p.type}` as PieceCode;

function finder(...states: WeirdState[]) {
  return (id: string): { square: string; code: PieceCode } | null => {
    for (const s of states) {
      const i = s.board.findIndex((p) => p?.id === id);
      if (i >= 0) return { square: nameOf(i), code: codeOf(s.board[i]!) };
    }
    return null;
  };
}

/** Ô ở giữa khi nước đi dài đúng 2 bước theo đường thẳng hoặc chéo (ô bị Jump nhảy qua). */
function between(from: string, to: string): string | null {
  const df = to.charCodeAt(0) - from.charCodeAt(0);
  const dr = Number(to[1]) - Number(from[1]);
  if (df % 2 || dr % 2 || (df === 0 && dr === 0)) return null;
  return String.fromCharCode(from.charCodeAt(0) + df / 2) + (Number(from[1]) + dr / 2);
}

const squaresOf = (ids: readonly string[], find: ReturnType<typeof finder>) =>
  ids.map((id) => find(id)?.square).filter((s): s is string => !!s);

function weakenTargets(before: WeirdState, after: WeirdState): string[] {
  const out: string[] = [];
  for (let i = 0; i < 64; i++) {
    const prev = before.board[i];
    const next = after.board[i];
    if (!prev || !next) continue;
    const changed =
      prev.boost !== next.boost
      || prev.revive !== next.revive
      || prev.stun !== next.stun
      || prev.weak !== next.weak
      || prev.fear !== next.fear
      || prev.chill !== next.chill
      || prev.burn !== next.burn;
    if (changed) out.push(nameOf(i));
  }
  return ['d4', ...out];
}

/** Hiệu ứng một lần cho một hành động: `before`/`after` là thế cờ trước và sau, `move` là nước đã đi. */
export function shotsOf(before: WeirdState, after: WeirdState, move: MoveInput, events: readonly WeirdEvent[]): Shot[] {
  const beforeFirst = finder(before, after);
  const afterFirst = finder(after, before);
  const out: Shot[] = [];
  for (const e of events) {
    switch (e.type) {
      case 'shield':
        // Đỡ thời tiết (cháy, rơi hố): không có quân tấn công, hiệu ứng đứng tại chỗ.
        out.push({ name: 'ability.shield', squares: [e.square, e.against === 'weather' ? e.square : move.from] });
        break;
      case 'ignore': {
        const target = beforeFirst(e.target)?.square ?? move.to;
        out.push({ name: 'ability.break', squares: [target, move.from] });
        break;
      }
      case 'ability':
        if (e.ability === 'jump') {
          const mid = between(move.from, move.to);
          out.push({ name: 'ability.jump', squares: mid ? [move.from, move.to, mid] : [move.from, move.to] });
        } else if (e.ability === 'quick') {
          out.push({ name: 'ability.quick', squares: [move.from, move.to] });
        } else if (e.ability === 'castle' && after.extra !== null) {
          out.push({ name: 'ability.castle', squares: [e.square, nameOf(after.extra), move.to] });
        }
        break;
      case 'boom': {
        const pawn = beforeFirst(e.piece)?.square ?? move.to;
        out.push({ name: 'ability.boom', squares: [pawn, ...squaresOf(e.removed, beforeFirst)] });
        break;
      }
      case 'boost':
        out.push({ name: 'ability.confident', squares: [move.to, ...squaresOf(e.affected, afterFirst)] });
        break;
      case 'zombie':
        out.push({ name: 'ability.zombie', squares: [e.square] });
        break;
      case 'crown':
        out.push({ name: 'ability.struggle', squares: [e.square] });
        break;
      case 'fear':
        out.push({ name: 'ability.fear', squares: [move.to, ...squaresOf(e.affected, afterFirst)] });
        break;
      case 'push':
        out.push({ name: 'ability.bash', squares: [e.from, e.to] });
        break;
      case 'burned': {
        const code = beforeFirst(e.piece)?.code;
        out.push({ name: 'death.burned', squares: [e.square], sprite: code }, { name: 'status.burnout', squares: [e.square] });
        break;
      }
      case 'fell':
        out.push({ name: 'death.fell', squares: [e.square], sprite: beforeFirst(e.piece)?.code });
        break;
      case 'skill':
        if (e.skill === 'rock') out.push({ name: 'weather.rock', squares: e.squares });
        break;
      case 'card':
        switch (e.card) {
          case 'stun':
          case 'expose':
          case 'cleanse':
          case 'shorten':
          case 'breakTile':
          case 'reinforce':
          case 'revive':
            if (e.targets.length) out.push({ name: `card.${e.card}`, squares: [...e.targets] });
            break;
          case 'shiftTile':
            if (e.targets.length >= 2) out.push({ name: 'card.shiftTile', squares: [...e.targets] });
            break;
          case 'weaken':
            out.push({ name: 'card.weaken', squares: weakenTargets(before, after) });
            break;
          case 'fog':
            out.push({ name: 'card.fog', squares: e.color === 'w' ? ['a1', 'h4'] : ['a8', 'h5'] });
            break;
          case 'cool': {
            const sq = e.targets[0];
            if (sq) {
              const idx = parseSquare(sq);
              const hadBurn = idx !== null && (before.board[idx]?.burn ?? 0) > 0;
              out.push({ name: hadBurn ? 'card.cool.quench' : 'card.cool.chill', squares: [sq] });
            }
            break;
          }
        }
        break;
      case 'reveal':
        out.push({ name: 'card.reveal', squares: [e.square] });
        break;
      case 'ghostHit':
        out.push({ name: 'card.ghostHit', squares: [e.square] });
        break;
      case 'ghostEnd':
        for (const p of e.pieces) out.push({ name: 'card.ghostEnd', squares: [p.from, p.to] });
        break;
      case 'bump':
        out.push({ name: 'card.bump', squares: [e.at, e.by] });
        break;
      case 'revive':
        out.push({ name: 'card.revived', squares: [e.square] });
        break;
      case 'draw':
      case 'swap':
      case 'expose':
      case 'chilled':
      case 'skipTurn':
        break;
      default:
        break;
    }
  }
  return out;
}

/** Thứ tự ưu tiên khi một ô có nhiều tile (giống nhãn chữ trên ô): tường, hố, động đất, thảm lửa, băng lạnh. */
const TILE_RANK = { wall: 0, collapse: 1, quake: 2, carpet: 3, chill: 4 } as const;

/** Hiệu ứng lặp của cả bàn: tile thời tiết, dấu trạng thái (kể cả kẻ săn dấu Phục Sinh) và sương mù 2 góc nhìn. */
export function loopsOf(state: WeirdState, fog?: Record<string, 'thin' | 'thick'>): Loop[] {
  const best = new Map<number, keyof typeof TILE_RANK>();
  for (const tile of state.weather?.tiles ?? []) {
    if (tile.skill === 'rock') continue;
    for (const i of tile.squares) {
      const had = best.get(i);
      if (had === undefined || TILE_RANK[tile.skill] < TILE_RANK[had]) best.set(i, tile.skill);
    }
  }
  const out: Loop[] = [];
  for (const [i, skill] of [...best].sort((a, b) => a[0] - b[0])) {
    const piece = state.board[i];
    const withPiece = skill === 'wall' || skill === 'chill';
    out.push({ name: `weather.${skill}`, squares: [nameOf(i)], ...(withPiece && piece ? { sprite: codeOf(piece) } : {}) });
  }
  const killers = new Set((state.cards?.reviveWatches ?? []).map((w) => w.killerId));
  state.board.forEach((p, i) => {
    if (!p) return;
    const counts = killers.has(p.id) ? { ...p, reviveKiller: 1 } : p;
    for (const name of statusEffects(counts)) out.push({ name, squares: [nameOf(i)] });
  });
  if (fog) {
    const thin: string[] = [];
    const thick: string[] = [];
    for (const [sq, kind] of Object.entries(fog)) {
      if (kind === 'thin') thin.push(sq);
      else thick.push(sq);
    }
    if (thin.length) out.push({ name: 'card.fog.thin', squares: thin });
    if (thick.length) out.push({ name: 'card.fog.thick', squares: thick });
  }
  return out;
}

/** Khung cảnh báo trên các ô một kỹ năng sắp phát động (10 tới 1 nước nữa). */
export type Warning = { skill: SkillCode; squares: string[]; movesLeft: number };

/** Cảnh báo theo ô: kỹ năng đầu của đợt sau (`plan`) và kỹ năng thứ hai đang chờ (`pending`). */
export function warningsOf(state: WeirdState): Warning[] {
  const w = state.weather;
  if (!w) return [];
  return [w.plan, w.pending].flatMap((p) => {
    const movesLeft = p ? p.at - w.ply : 0;
    return p && movesLeft >= 1 && movesLeft <= 10 ? [{ skill: p.skill, squares: p.squares.map(nameOf), movesLeft }] : [];
  });
}
