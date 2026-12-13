import { useEffect, useState } from 'react';
import {
  ABILITY_KINDS, type AbilityCode, type Color, type MoveInput, type MoveKind, type Promotion, type SkillCode, weirdNeedsPromotion, weirdOptions, type WeirdState, weirdStatus, weirdTargets,
} from 'shared';
import type { Translate } from '../i18n/locale';
import { useLocale } from '../i18n/LocaleProvider';
import { playSfx } from '../audio/soundManager';
import type { MessageKey } from '../i18n/messages/vi';
import PromotionPicker from '../game/PromotionPicker';
import PixelBoard, { type Effect, type MoveFx } from '../ui/board';
import type { Outcome } from '../ui/board-fx';
import { PixelDialog } from '../ui/components';
import { useSkin } from '../ui/SkinProvider';
import type { BadgeState } from '../ui/game-data';
import { weirdBoardView } from '../ui/weird-play';
import { type Warning, warningsOf } from './vfxPlan';
import WeirdVfx, { type VfxShots } from './WeirdVfx';

type Props = {
  state: WeirdState;
  orientation: 'white' | 'black';
  enabled: boolean;
  /** Phe "của mình" (luật 2026-12-12): luôn thấy đủ ability của phe này; mặc định là bên đang đi (2 người 1 máy). */
  ownSide?: Color;
  lastMove?: { from: string; to: string } | null;
  fx?: MoveFx | null;
  /** VFX một lần của nước cuối (AI 2); null khi đang xem lại nước cũ. */
  vfx?: VfxShots | null;
  /** Game result for `resultSide` (default: the side at the bottom of the board). */
  result?: Outcome;
  resultSide?: Color;
  onMove: (move: MoveInput) => void;
  /** Square of the piece being inspected (selected), or null. */
  onSelect?: (square: string | null) => void;
  onSquareInspect?: (square: string) => void;
  onSquarePreview?: (square: string | null) => void;
};

/** Nút cho từng kiểu nước khi một ô đến được bằng nhiều cách. */
const KIND_LABEL: Partial<Record<MoveKind, MessageKey>> = {
  castle: 'weirdBoard.kindCastle',
  forceCastle: 'weirdBoard.kindForceCastle',
  bash: 'weirdBoard.kindBash',
  boost: 'weirdBoard.kindBoost',
  double: 'weirdBoard.kindNormal',
  enpassant: 'weirdBoard.kindEnPassant',
};
/** Kiểu nước mang tên ability: giữ nguyên tên riêng. */
const KIND_NAME: Partial<Record<MoveKind, string>> = { quick: 'Quick Feet', jump: 'Jump' };

const squareName = (i: number) => 'abcdefgh'[i % 8] + (Math.floor(i / 8) + 1);
const squareIndex = (sq: string) => (sq.charCodeAt(1) - 49) * 8 + sq.charCodeAt(0) - 97;

/** Kiểu ô theo kỹ năng (Đá Lửa không để lại tile); số nhỏ hơn được ưu tiên khi một ô có nhiều tile. */
const TILE_EFFECT: Record<SkillCode, [Effect, number] | null> = {
  wall: ['wall', 0], collapse: ['hole', 1], quake: ['quake', 2], carpet: ['carpet', 3], chill: ['chill', 4], rock: null,
};

/** Ô thời tiết: mỗi ô một kiểu (tường thắng băng lạnh). */
function effectsOf(state: WeirdState): Record<string, Effect> {
  const best: Record<string, [Effect, number]> = {};
  for (const tile of state.weather?.tiles ?? []) {
    const fx = TILE_EFFECT[tile.skill];
    if (!fx) continue;
    for (const i of tile.squares) {
      const sq = squareName(i);
      if (!best[sq] || fx[1] < best[sq][1]) best[sq] = fx;
    }
  }
  return Object.fromEntries(Object.entries(best).map(([sq, [fx]]) => [sq, fx]));
}

/** Nhãn góc ô: buff, giảm tầm, Zombie, trạng thái thời tiết (đều là thông tin công khai). */
function tagsOf(state: WeirdState, t: Translate) {
  const tags: Record<string, { text: string; label: string }> = {};
  const frozen = new Set((state.weather?.tiles ?? []).filter((tile) => tile.skill === 'wall').flatMap((tile) => tile.squares));
  // Ô sắp dính kỹ năng (luật 2026-12-12): ghi chữ, không chỉ dựa vào khung màu của VFX; ô trống cũng có.
  const warned = new Map<number, Warning[]>();
  for (const w of warningsOf(state)) for (const sq of w.squares) warned.set(squareIndex(sq), [...(warned.get(squareIndex(sq)) ?? []), w]);
  state.board.forEach((p, i) => {
    const parts: { text: string; label: string }[] = [];
    if (!p) {
      for (const w of warned.get(i) ?? []) parts.push({ text: '!', label: t('weather.tag.warn', t(`weather.skill.${w.skill}` as const), w.movesLeft) });
      if (parts.length) tags[squareName(i)] = { text: '!', label: parts.map((part) => part.label).join(', ') };
      return;
    }
    if (p.type === 'z') parts.push({ text: 'Z', label: p.wait > 0 ? t('weirdBoard.zombieWaiting') : 'Zombie' });
    if (p.type !== 'z' && p.wait > 0) parts.push({ text: '⏸', label: t('weirdBoard.restTag') });
    if (p.boost > 0) parts.push({ text: '+1', label: t('weirdBoard.boostTag', p.boost) });
    if (p.fear > 0) parts.push({ text: `−${p.fear}`, label: t('weirdBoard.fearTag', p.fear) });
    if (p.burn > 0) parts.push({ text: `🔥${p.burn}`, label: t('weather.tag.burn', p.burn) });
    if (p.stun > 0) parts.push({ text: '⚡', label: t('weather.tag.stun', p.stun) });
    if (p.weak > 0) parts.push({ text: '↓', label: t('weather.tag.weak', p.weak) });
    if (frozen.has(i)) parts.push({ text: '❄', label: t('weather.tag.frozen') });
    for (const w of warned.get(i) ?? []) parts.push({ text: '!', label: t('weather.tag.warn', t(`weather.skill.${w.skill}` as const), w.movesLeft) });
    if (parts.length) {
      tags[squareName(i)] = {
        text: parts.map((part) => part.text).join(' '),
        label: parts.map((part) => part.label).join(', '),
      };
    }
  });
  return tags;
}

/**
 * Bàn cờ Weird: luật lấy từ bộ luật dùng chung, vẽ bằng bàn pixel (ui/board).
 * Phe mình thấy đủ ability (chưa lộ: mờ, đã lộ: sáng, đã dùng: mờ + gạch); phe đối thủ chỉ thấy cái đã lộ.
 * Chuột trái = nước thường; chuột phải vào ô đích = nước nhờ ability (luật 2026-12-12).
 */
export default function WeirdBoard({ state, orientation, enabled, ownSide, lastMove = null, fx = null, vfx = null, result, resultSide, onMove, onSelect, onSquareInspect, onSquarePreview }: Props) {
  const { t } = useLocale();
  const { pieceSrc } = useSkin();
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState<{ from: string; to: string; via?: MoveKind } | null>(null);
  const [choice, setChoice] = useState<{ from: string; to: string; kinds: MoveKind[] } | null>(null);

  useEffect(() => {
    setSelected(null);
    setPending(null);
    setChoice(null);
  }, [state, enabled]);
  useEffect(() => onSelect?.(selected), [selected, onSelect]);

  const targets = (square: string) => (enabled ? weirdTargets(state, square) : []);
  const own = ownSide ?? state.turn;
  const status = weirdStatus(state);
  const mated = status.over && status.reason === 'checkmate' ? state.turn : null;
  const view = weirdBoardView(
    state.board,
    (i): readonly AbilityCode[] => {
      const p = state.board[i];
      if (!p) return [];
      return p.color === own ? p.abilities : p.shown;
    },
    (i) => {
      const p = state.board[i];
      if (!p) return undefined;
      const states: Partial<Record<AbilityCode, BadgeState>> = {};
      for (const a of p.color === own ? p.abilities : p.shown) {
        if (p.spent.includes(a)) states[a] = 'spent';
        else if (!p.shown.includes(a)) states[a] = 'hidden';
      }
      return states;
    },
  );
  const zombiePawns = new Set<string>();
  state.board.forEach((piece, index) => {
    if (piece?.type === 'z' || (piece?.type === 'p' && /^[e-h][1-8]$/.test(piece.id))) zombiePawns.add(squareName(index));
  });

  /**
   * Chọn kiểu nước: chuột trái lấy nước thường (nếu ô chỉ đến được nhờ ability thì lấy ability),
   * chuột phải (`alt`) lấy nước ability. Còn nhiều kiểu trong nhóm đã chọn mới hỏi.
   */
  function attempt(from: string, to: string, promotion?: Promotion, via?: MoveKind, alt = false): boolean {
    setSelected(null);
    if (!enabled || !targets(from).some((target) => target.to === to)) return false;
    if (!via) {
      const kinds = weirdOptions(state, from, to);
      const ability = kinds.filter((k) => ABILITY_KINDS.includes(k));
      const plain = kinds.filter((k) => !ABILITY_KINDS.includes(k));
      const group = alt ? (ability.length ? ability : plain) : (plain.length ? plain : ability);
      if (group.length > 1) {
        setChoice({ from, to, kinds: group });
        return false;
      }
      if (group.length === 1 && kinds.length > 1) via = group[0];
    }
    if (!promotion && weirdNeedsPromotion(state, from, to)) {
      setPending({ from, to, via });
      return false;
    }
    onMove({ from, to, ...(promotion ? { promotion } : {}), ...(via ? { via } : {}) });
    return true;
  }

  function onSquare(square: string, alt = false) {
    const reachable = selected ? targets(selected) : [];
    if (selected && reachable.some((target) => target.to === square)) {
      attempt(selected, square, undefined, undefined, alt);
      return;
    }
    // Any piece can be selected to inspect it; only the side to move gets targets.
    if (reachable.length > 0 && !view.pieces[square]) playSfx('illegal');
    setSelected(square !== selected && view.pieces[square] ? square : null);
  }

  const reach = selected ? targets(selected) : [];
  const side = orientation === 'white' ? 'w' : 'b';
  const captureAt = (sq: string) => view.pieces[sq] !== undefined && view.pieces[sq]![0] !== state.turn;
  const kindLabel = (kind: MoveKind, to: string) => {
    if (kind === 'normal') return t(captureAt(to) ? 'weirdBoard.kindCapture' : 'weirdBoard.kindNormal');
    const key = KIND_LABEL[kind];
    return key ? t(key) : KIND_NAME[kind] ?? kind;
  };

  return (
    <>
      <PixelBoard
        pieces={view.pieces}
        abilities={view.abilities}
        tags={tagsOf(state, t)}
        effects={effectsOf(state)}
        pieceSrc={pieceSrc}
        zombiePawns={zombiePawns}
        orientation={side}
        selected={selected}
        targets={reach.filter((target) => !target.ability && !view.pieces[target.to]).map((target) => target.to)}
        captures={reach.filter((target) => !target.ability && view.pieces[target.to]).map((target) => target.to)}
        abilityTargets={reach.filter((target) => target.ability).map((target) => target.to)}
        lastMove={lastMove}
        fx={fx}
        result={result}
        resultSide={resultSide}
        mated={mated}
        canDrag={(sq) => targets(sq).length > 0}
        onSquare={onSquare}
        onSquareInspect={onSquareInspect}
        onSquarePreview={onSquarePreview}
        onAltSquare={(sq) => onSquare(sq, true)}
        badgeStates={view.badgeStates}
        onMove={(from, to) => attempt(from, to)}
        label={t('weirdChessboard')}
        overlay={<WeirdVfx state={state} shots={vfx} orientation={orientation} pieceSrc={pieceSrc} />}
      />
      <PixelDialog
        open={choice !== null}
        title={t('weirdBoard.chooseMove')}
        onClose={() => setChoice(null)}
        actions={<button className="wc-btn ghost" onClick={() => setChoice(null)}>{t('cancel')}</button>}
      >
        <div className="wcw-options">
          {choice?.kinds.map((kind, i) => (
            <button
              key={kind}
              className="wc-btn"
              onClick={() => {
                const { from, to } = choice;
                setChoice(null);
                attempt(from, to, undefined, kind);
              }}
              {...(i === 0 ? { 'data-autofocus': true } : {})}
            >
              {kindLabel(kind, choice.to)}
            </button>
          ))}
        </div>
      </PixelDialog>
      <PromotionPicker
        side={state.turn}
        to={pending?.to}
        onPick={(piece) => {
          if (pending) attempt(pending.from, pending.to, piece, pending.via);
          setPending(null);
        }}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
