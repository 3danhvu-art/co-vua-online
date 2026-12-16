/**
 * Hai lớp canvas VFX của AI 2 phủ lên 8x8 ô của bàn pixel: `under` dưới quân, `over` trên quân.
 * Hiệu ứng lặp (tile thời tiết, dấu trạng thái, cảnh báo ô) chạy theo thế cờ; hiệu ứng một lần chỉ chạy
 * cho hành động mới nhất (không chạy khi tải lại trang hay Đi lại).
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { WeirdState } from 'shared';
import { soundManager } from '../audio/soundManager';
import type { WeirdSfxName } from '../audio/themes';
import type { PieceCode } from '../ui/game-data';
import { type Board, playEffect, prepareEffect, startAmbient, startWarning } from '../vfx';
import { type Loop, loopsOf, type Shot, warningsOf } from './vfxPlan';
import { shotTiming } from './weirdSfx';

export type VfxShots = { id: number; shots: readonly Shot[]; sounds?: readonly WeirdSfxName[] };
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

export default function WeirdVfx({ state, shots, orientation, pieceSrc, playOnMount = false, fog }: {
  state: WeirdState;
  shots: VfxShots | null;
  orientation: Board['orientation'];
  playOnMount?: boolean;
  fog?: Record<string, 'thin' | 'thick'>;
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

  const initialSeen = (shots?.id ?? 0) - Number(playOnMount);
  const seen = useRef(initialSeen);
  const activeAudio = useRef(new Map<() => void, number>());
  const generation = useRef(0);
  const turnStart = useRef<number | undefined>(undefined);
  const ready = box !== null;

  useEffect(() => {
    const sounds = activeAudio.current;
    return () => {
      generation.current++;
      for (const stop of sounds.keys()) stop();
      sounds.clear();
      seen.current = initialSeen;
    };
  }, []);

  useEffect(() => {
    const id = shots?.id ?? 0;
    const t = target();
    if (!box || !t) return;
    const advanced = id > seen.current;
    if (id < seen.current) {
      generation.current++;
      for (const stop of activeAudio.current.keys()) stop();
      activeAudio.current.clear();
    }
    seen.current = id;
    if (!advanced || !shots) return;

    const view = board(box);
    for (const shot of shots.shots) {
      if (!shot.sprite) prepareEffect(shot.name, shot.squares, view);
    }
    const startAt = performance.now();
    const currentGeneration = generation.current;
    turnStart.current = startAt;
    const audioPlayed = new Set<WeirdSfxName>();
    for (const [stop, until] of activeAudio.current) {
      if (until < startAt) activeAudio.current.delete(stop);
    }
    const schedule = (name: WeirdSfxName, delay: number, origin = startAt) => {
      if (audioPlayed.has(name)) return;
      audioPlayed.add(name);
      const delayMs = Math.max(0, origin + delay - performance.now());
      const stop = soundManager.scheduleWeirdSfx(name, delayMs);
      // One-shot clips last at most 2.08 seconds.
      activeAudio.current.set(stop, origin + delay + 2500);
    };
    for (const name of shots.sounds ?? []) schedule(name, 0);
    for (const shot of shots.shots) {
      const timing = shotTiming(shot.name);
      const play = (img?: HTMLImageElement | null) => {
        if (generation.current !== currentGeneration || over.current !== t.over) return;
        if (shot.sprite) prepareEffect(shot.name, shot.squares, view, img ?? undefined);
        const origin = shot.sprite ? performance.now() : startAt;
        if (timing.sound) schedule(timing.sound, timing.audioDelay, origin);
        void playEffect(t, shot.name, shot.squares, view, {
          startAt: origin, delayMs: timing.visualDelay, ...(img ? { sprite: img } : {}),
        });
      };
      if (shot.sprite) void sprite(pieceSrc(shot.sprite)).then(play);
      else play();
    }
  }, [shots, ready]);

  // Ambient layers keep their phase when an unrelated turn changes the overlay list.
  const loops = loopsOf(state, fog);
  const warnings = warningsOf(state);
  const loopKey = JSON.stringify([loops, warnings]);
  const epochs = useRef(new Map<string, number>());
  useEffect(() => {
    const t = target();
    if (!box || !t) return;
    let live = true;
    const stops: (() => void)[] = [];
    const previous = epochs.current;
    const next = new Map<string, number>();
    const start = (loop: Loop) => {
      const key = JSON.stringify([loop.name, loop.squares]);
      const sound = loop.name.startsWith('weather.') ? `weird-${loop.name.slice('weather.'.length)}` : null;
      const fired = turnStart.current !== undefined && shots?.sounds?.some((name) => name === sound);
      const startAt = (fired ? undefined : previous.get(key)) ?? turnStart.current ?? performance.now();
      next.set(key, startAt);
      if (!loop.sprite) return void stops.push(startAmbient(t, loop.name, loop.squares, board(box), { startAt }));
      void sprite(pieceSrc(loop.sprite)).then((img) => {
        if (live) stops.push(startAmbient(t, loop.name, loop.squares, board(box), { startAt, ...(img ? { sprite: img } : {}) }));
      });
    };
    loops.forEach(start);
    epochs.current = next;
    turnStart.current = undefined;
    warnings.forEach((w) => stops.push(startWarning(t, w.skill, w.squares, w.movesLeft, board(box))));
    return () => {
      live = false;
      stops.forEach((stop) => stop());
    };
  }, [loopKey, box, orientation, pieceSrc, shots?.id]);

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
