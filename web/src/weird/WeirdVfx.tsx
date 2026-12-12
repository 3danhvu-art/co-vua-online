/**
 * Hai lớp canvas VFX của AI 2 phủ lên 8x8 ô của bàn pixel: `under` dưới quân, `over` trên quân.
 * Hiệu ứng lặp (tile thời tiết, dấu trạng thái, cảnh báo ô) chạy theo thế cờ; hiệu ứng một lần chỉ chạy
 * khi ván tiến đúng một nước (không chạy khi tải lại trang hay Đi lại).
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { WeirdState } from 'shared';
import type { PieceCode } from '../ui/game-data';
import { type Board, playEffect, startAmbient, startWarning } from '../vfx';
import { type Loop, loopsOf, type Shot, type Warning, warningsOf } from './vfxPlan';

export type VfxShots = { id: number; shots: readonly Shot[] };
type Box = { size: number; left: number; top: number };

const images = new Map<string, HTMLImageElement>();
/** Ảnh quân đã tải xong (để đọc pixel), hoặc null nếu không tải được. */
function sprite(src: string): Promise<HTMLImageElement | null> {
  let img = images.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    images.set(src, img);
  }
  const ready = img;
  if (ready.complete && ready.naturalWidth > 0) return Promise.resolve(ready);
  return ready.decode().then(() => ready, () => null);
}

export default function WeirdVfx({ state, shots, orientation, pieceSrc }: {
  state: WeirdState;
  shots: VfxShots | null;
  orientation: Board['orientation'];
  pieceSrc: (code: PieceCode) => string;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const under = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState<Box | null>(null);

  // Đo lưới ô (.wcb) cùng khung để canvas phủ đúng 8x8 ô, không phủ viền.
  useLayoutEffect(() => {
    const grid = anchor.current?.parentElement?.querySelector<HTMLElement>('.wcb');
    if (!grid) return;
    const measure = () => {
      const size = grid.clientWidth / 8;
      if (!(size > 0)) return;
      setBox((b) => {
        const next = { size, left: grid.offsetLeft + grid.clientLeft, top: grid.offsetTop + grid.clientTop };
        return b && b.size === next.size && b.left === next.left && b.top === next.top ? b : next;
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);

  const target = () => (under.current && over.current ? { under: under.current, over: over.current } : null);
  const board = (b: Box): Board => ({ squareSize: b.size, orientation });

  // Hiệu ứng lặp: chạy lại cả bộ khi danh sách đổi.
  const loops = loopsOf(state);
  const warnings = warningsOf(state);
  const loopKey = JSON.stringify([loops, warnings]);
  useEffect(() => {
    const t = target();
    if (!box || !t) return;
    let live = true;
    const stops: (() => void)[] = [];
    const start = (loop: Loop) => {
      if (!loop.sprite) return void stops.push(startAmbient(t, loop.name, loop.squares, board(box)));
      void sprite(pieceSrc(loop.sprite)).then((img) => {
        if (live) stops.push(startAmbient(t, loop.name, loop.squares, board(box), img ? { sprite: img } : {}));
      });
    };
    loops.forEach(start);
    warnings.forEach((w: Warning) => stops.push(startWarning(t, w.skill, w.squares, w.movesLeft, board(box))));
    return () => {
      live = false;
      stops.forEach((stop) => stop());
    };
  }, [loopKey, box, orientation, pieceSrc]);

  // Hiệu ứng một lần: chỉ khi id tăng đúng 1 (một nước mới).
  const seen = useRef(shots?.id ?? 0);
  useEffect(() => {
    const id = shots?.id ?? 0;
    const step = id === seen.current + 1;
    seen.current = id;
    const t = target();
    if (!step || !shots || !box || !t) return;
    for (const shot of shots.shots) {
      const play = (img?: HTMLImageElement | null) =>
        void playEffect(t, shot.name, shot.squares, board(box), { delayMs: 180, ...(img ? { sprite: img } : {}) });
      if (shot.sprite) void sprite(pieceSrc(shot.sprite)).then(play);
      else play();
    }
  }, [shots?.id]);

  const style = box
    ? { left: box.left, top: box.top, width: box.size * 8, height: box.size * 8 }
    : { display: 'none' };
  return (
    <span ref={anchor} className="wcb-vfx" aria-hidden>
      {/* key theo cỡ ô: đổi cỡ thì dựng canvas mới (mỗi canvas giữ cỡ ô lúc tạo). */}
      <canvas key={`u${box?.size}`} ref={under} className="wcb-vfx-under" style={style} />
      <canvas key={`o${box?.size}`} ref={over} className="wcb-vfx-over" style={style} />
    </span>
  );
}
