import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLocale } from '../i18n/LocaleProvider';
import PixelBoard, { type MoveFx } from '../ui/board';
import { pieceSrcFor, type PieceCode } from '../ui/game-data';
import type { SkinDef } from '../ui/skin';
import { chosenTheme } from '../ui/theme';
import TrailerPlayer from './cutscenes/TrailerPlayer';
import { getSkinTrailer } from './cutscenes/trailers';
import type { CatalogSkin } from './wpoint';
import './showcase.css';

/**
 * Đoạn giới thiệu skin khi bấm "Xem thử" trong shop: một màn chiếu ngắn mặc chính skin đó
 * (data-skin, data-theme trên hộp thoại), không đổi giao diện của trang.
 * - Skin có video trailer (như Horrorfic Chess): phát trailer WebM/MP4 có âm thanh, nút tạm dừng/tắt tiếng/bỏ qua,
 *   và hiện poster tĩnh preview.png ngay ở màn cuối khi giảm chuyển động.
 * - Skin chưa có trailer riêng: dùng màn chiếu bàn cờ tương tác (tên skin -> bàn hạ xuống -> quân rơi -> 3 nước mẫu -> thẻ skin).
 */

const BACK = 'rnbqkbnr';
const FILES = 'abcdefgh';

function rank(side: 'w' | 'b', row: number, pawns: boolean): Record<string, PieceCode> {
  const out: Record<string, PieceCode> = {};
  for (let i = 0; i < 8; i++) out[`${FILES[i]}${row}`] = `${side}${pawns ? 'p' : BACK[i]}` as PieceCode;
  return out;
}

/** Thứ tự quân rơi vào bàn: hàng sau trắng, tốt trắng, tốt đen, hàng sau đen. */
const DROPS = [rank('w', 1, false), rank('w', 2, true), rank('b', 7, true), rank('b', 8, false)];
const MOVES: { from: string; to: string; capture: boolean }[] = [
  { from: 'e2', to: 'e4', capture: false },
  { from: 'd7', to: 'd5', capture: false },
  { from: 'e4', to: 'd5', capture: true },
];

/** Mốc thời gian (ms) của từng bước; bước cuối là màn thẻ skin. */
const STEPS = [0, 1100, 1900, 2150, 2400, 2650, 3400, 4100, 4800, 5900];
export const SHOWCASE_END = STEPS.length - 1;
const FIRST_DROP = 2;
const FIRST_MOVE = FIRST_DROP + DROPS.length;

/** Thế cờ ở một bước của đoạn chiếu. */
export function showcaseBoard(step: number) {
  const pieces: Partial<Record<string, PieceCode>> = {};
  const dropped = Math.min(DROPS.length, Math.max(0, step - FIRST_DROP + 1));
  for (let i = 0; i < dropped; i++) Object.assign(pieces, DROPS[i]);
  const played = Math.min(MOVES.length, Math.max(0, step - FIRST_MOVE + 1));
  let fx: MoveFx | null = null;
  for (let i = 0; i < played; i++) {
    const m = MOVES[i];
    pieces[m.to] = pieces[m.from];
    delete pieces[m.from];
    fx = { id: i + 1, from: m.from, to: m.to, capture: m.capture, check: null };
  }
  return { pieces, fx, lastMove: fx ? { from: fx.from, to: fx.to } : null };
}

function reducedMotion(): boolean {
  const root = document.documentElement;
  if (root.dataset.motion === 'reduce') return true;
  if (root.dataset.motion === 'full') return false;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

export default function SkinShowcase({ skin, name, rarity, description, actions, onClose }: {
  skin: SkinDef; name: string; rarity: CatalogSkin['rarity']; description?: string;
  /** Nút mua / trang bị của thẻ skin, hiện ở màn cuối. */
  actions: ReactNode;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const ref = useRef<HTMLDialogElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const trailer = useMemo(() => getSkinTrailer(skin.id), [skin.id]);
  const [still] = useState(reducedMotion);
  const [run, setRun] = useState(0);
  const [step, setStep] = useState(still ? SHOWCASE_END : 0);
  const done = step >= SHOWCASE_END;

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal?.();
    return () => { if (d?.open) d.close?.(); };
  }, []);

  const timers = useRef<number[]>([]);
  const stop = () => { timers.current.forEach((timer) => window.clearTimeout(timer)); timers.current = []; };
  useEffect(() => {
    if (still) return;
    setStep(0);
    if (trailer) return;
    timers.current = STEPS.slice(1).map((at, i) => window.setTimeout(() => setStep(i + 1), at));
    return stop;
  }, [run, still, trailer]);

  // Màn cuối: đưa tiêu điểm vào nút đầu tiên của thẻ skin (nút Bỏ qua đã biến mất).
  useEffect(() => {
    if (done) endRef.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus();
  }, [done]);

  const board = useMemo(() => showcaseBoard(step), [step]);
  const src = useMemo(() => pieceSrcFor(skin), [skin]);

  return (
    <dialog
      ref={ref}
      className="wcs-show"
      data-skin={skin.artId ?? skin.id}
      data-theme={skin.baseTheme ?? chosenTheme()}
      data-trailer={trailer ? 'true' : undefined}
      data-step={step}
      data-still={still || undefined}
      data-done={done || undefined}
      aria-labelledby={`${id}-t`}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
    >
      <div className="wcs-show-sky" aria-hidden />
      <div className="wcs-show-motes" aria-hidden>
        {Array.from({ length: 16 }, (_, i) => <i key={i} />)}
      </div>
      <span className="wcs-show-bar top" aria-hidden />
      <span className="wcs-show-bar bottom" aria-hidden />

      <div className="wcs-show-stage">
        {trailer ? (
          <div className="wcs-show-trailer">
            <TrailerPlayer
              trailer={trailer}
              title={name}
              run={run}
              still={still}
              done={done}
              onEnded={() => setStep(SHOWCASE_END)}
            />
          </div>
        ) : (
          <div className="wcs-show-board" aria-hidden inert>
            <PixelBoard
              pieces={board.pieces}
              pieceSrc={src}
              fx={board.fx}
              lastMove={board.lastMove}
              showCoords={false}
              sideSkins={{ w: skin.id, b: skin.id }}
              showcaseSkin={skin.id}
            />
          </div>
        )}

        <div className="wcs-show-title">
          <p className="wcs-show-kicker">{t('shop.show.kicker')}</p>
          <h2 id={`${id}-t`}>{name}</h2>
          <span className="wcs-rarity" data-rarity={rarity}>{t(`rarity.${rarity}`)}</span>
        </div>

        {done && (
          <div className="wcs-show-end" ref={endRef}>
            {description && <p className="wcs-show-desc">{description}</p>}
            <div className="wcs-actions">
              {actions}
              {!still && <button type="button" className="wc-btn" onClick={() => setRun((n) => n + 1)}>{t('shop.show.replay')}</button>}
              <button type="button" className="wc-btn" onClick={onClose}>{t('shop.show.close')}</button>
            </div>
          </div>
        )}
      </div>

      {!done && (
        <button type="button" className="wc-btn wcs-show-skip" autoFocus onClick={() => { stop(); setStep(SHOWCASE_END); }}>
          {t('shop.show.skip')}
        </button>
      )}
    </dialog>
  );
}
