/** Approved Nguyệt Nhật gameplay sprites. Update React at event boundaries only. */
import { type CSSProperties, useEffect, useLayoutEffect, useState, useRef } from 'react';
import type { PieceCode, Side } from './game-data';
import { NGUYET_NHAT } from './skin';
import './skins/nguyet-approved.css';

const ART = `${import.meta.env.BASE_URL}art/skins/${NGUYET_NHAT}`;
const pathFor = (file: string) => `${ART}/fx/approved/${file}.png`;
const FRAME_MS = 40;
export const NGUYET_SLIDE_MS = 180;
const MOVE_MS = 21 * FRAME_MS;
const STRIKE_MS = 28 * FRAME_MS;
const OFFSETS = [0, 43, 88, 20, 73, 35, 103, 58];
type Kind = 'move' | 'capture' | 'promote';
type Layer = 'origin' | 'rider' | 'arrival' | 'under' | 'body' | 'over';

type Move = {
  token: number; from: string; to: string; source?: string; destination: PieceCode;
  capture: boolean; promote?: boolean; travelMs?: 0 | typeof NGUYET_SLIDE_MS;
};

export type NguyetCue = Pick<Move, 'token' | 'from' | 'to'> & {
  type: Kind; sprite: PieceCode; target?: PieceCode; travelMs: number;
};
export type NguyetShot = NguyetCue & { start: number };

export function nguyetCue(move: Move): NguyetCue | undefined {
  const { token, from, to, source, destination, capture, promote, travelMs = NGUYET_SLIDE_MS } = move;
  const actor = source?.replace(/z$/, 'p') ?? (promote ? `${destination[0]}p` : destination);
  if (!/^[wb][pnbrqk]$/.test(actor) || actor[0] !== destination[0] || from === to) return;
  const sprite = actor as PieceCode;
  const main = { token, from, to, sprite, travelMs };
  if (promote) {
    // Capturing to promote has exactly one replacement sequence. Never use the victim or a skin theme.
    if (sprite[1] !== 'p' || !/^[wb][qrbn]$/.test(destination)) return;
    return { ...main, type: 'promote', target: destination };
  }
  return { ...main, type: capture ? 'capture' : 'move' };
}

export function nguyetDuration(type: Kind, travelMs = NGUYET_SLIDE_MS) {
  return travelMs + (type === 'move' ? MOVE_MS : STRIKE_MS);
}

export function useNguyetShot(cue: NguyetCue | undefined, enabled: boolean): NguyetShot | undefined {
  const key = cue ? JSON.stringify([cue.token, cue.from, cue.to, cue.sprite, cue.type, cue.target, cue.travelMs]) : undefined;
  const previous = useRef<string | undefined>(undefined);
  const [live, setLive] = useState<{ key: string; start: number }>();
  useLayoutEffect(() => {
    const fresh = previous.current !== key;
    previous.current = key;
    if (!enabled || !cue || !key) {
      setLive(undefined);
      return;
    }
    if (!fresh) return;
    const start = performance.now();
    setLive({ key, start });
    const t = window.setTimeout(() => setLive(current => current?.key === key ? undefined : current), nguyetDuration(cue.type, cue.travelMs));
    return () => window.clearTimeout(t);
    // The key snapshots every field of this move. Unrelated renders do not extend the one-shot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);
  return enabled && cue && live && live.key === key ? { ...cue, start: live.start } : undefined;
}

function grid(square: string, facing: Side): [number, number] {
  const x = square.charCodeAt(0) - 97;
  const y = 8 - Number(square[1]);
  return facing === 'w' ? [x, y] : [7 - x, 7 - y];
}

export function nguyetIdleOffset(square: string, code: PieceCode) {
  const [x, y] = grid(square, 'w');
  return ((OFFSETS[x] ?? 0) + 27 * (Number.isFinite(y) ? y : 0) + (code[0] === 'b' ? 28 : 0)) % 120;
}

const decoded = new Set<string>();
const decoding = new Map<string, Promise<void>>();

function load(file: string) {
  if (decoded.has(file)) return Promise.resolve();
  const existing = decoding.get(file);
  if (existing) return existing;
  const i = new Image();
  i.decoding = 'async';
  const task = (typeof i.decode === 'function'
    ? (i.src = pathFor(file), i.decode())
    : new Promise<void>((resolve, reject) => { i.onload = () => resolve(); i.onerror = reject; i.src = pathFor(file); }))
    .then(() => { decoded.add(file); }).finally(() => { decoding.delete(file); });
  decoding.set(file, task);
  return task;
}

function useDecoded(files: readonly string[]) {
  const key = files.join('|');
  const [ready, setReady] = useState('');
  useEffect(() => {
    if (!key) return;
    let valid = true;
    Promise.all(key.split('|').map(load)).then(() => {
      if (valid) setReady(key);
    }, () => { /* Do not hide the playable game piece if its decorative atlas fails. */ });
    return () => { valid = false; };
  }, [key]);
  return key === ready || files.every(f => decoded.has(f));
}

export function useNguyetWarmup(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const pending = ['w', 'b'].flatMap(side => ['q', 'r', 'b', 'n'].flatMap(type =>
      ['under', 'body', 'over'].map(layer => `promote-${side}${type}-${layer}`))).filter(f => !decoded.has(f));
    if (!pending.length) return;
    let offset = 0;
    let timer: number;
    const next = () => {
      for (const f of pending.slice(offset, offset + 4)) void load(f).catch(() => {});
      offset += 4;
      if (offset < pending.length) timer = window.setTimeout(next, 160);
    };
    timer = window.setTimeout(next, 350);
    return () => window.clearTimeout(timer);
  }, [active]);
}

function styleFor(file: string, cols: number, rows = 1) {
  return { '--wcn-sheet': `url("${pathFor(file)}")`, '--wcn-cols': cols, '--wcn-rows': rows } as CSSProperties;
}

function NguyetIdle({ code, square }: { code: PieceCode; square: string }) {
  const file = `idle-${code}-sheet`;
  const ready = useDecoded([file]);
  return <span className="wc-nguyet-idle" data-sprite={code} data-ready={ready || undefined}
    style={{ ...styleFor(file, 20, 6), '--wcn-phase': `-${nguyetIdleOffset(square, code) * FRAME_MS}ms` } as CSSProperties} aria-hidden />;
}

export function NguyetPiece({ code, square, motion, className = '' }: {
  code: PieceCode; square?: string; motion: boolean; className?: string;
}) {
  return <span className={`wc-nguyet-piece ${className}`.trim()} data-sprite={code}>
    <img src={`${ART}/pieces/${code}.png`} alt="" draggable={false} />
    {motion && square && <NguyetIdle square={square} code={code} />}
  </span>;
}

export function NguyetEvent({ shot, facing, origin = false }: { shot: NguyetShot; facing: Side; origin?: boolean }) {
  const { sprite, target, type, from, to, start, travelMs } = shot;
  const moving = type === 'move';
  const promote = type === 'promote';
  const layers: Layer[] = moving ? (origin ? ['origin'] : ['rider', 'arrival']) : promote ? ['under', 'body', 'over'] : ['under', 'over'];
  const stem = moving ? `quiet-${sprite}` : `${type}-${target ?? sprite}`;
  const variants = layers.map(layer => `${stem}-${layer}`);
  const ready = useDecoded(promote ? variants : []);
  // When art decodes late, seek to the current frame; do not delay the game, replay or cut off a reveal.
  const [lateBy, setLateBy] = useState<number>();
  useLayoutEffect(() => {
    if (ready) setLateBy(current => current ?? Math.max(0, performance.now() - start));
  }, [ready, start]);
  const [a, b] = grid(from, facing);
  const [x, y] = grid(to, facing);
  const opacitySafe = ready && lateBy !== undefined && lateBy < nguyetDuration(type, travelMs);
  return <span className={origin ? 'wc-nguyet-origin' : 'wc-nguyet-event'} data-event={type} data-sprite={sprite} data-target={target}
    data-far={sprite[0] !== facing || undefined} data-ready={opacitySafe || undefined} aria-hidden style={{
      '--wcn-dx': `${100 * (a - x)}%`, '--wcn-dy': `${100 * (b - y)}%`,
      '--wcn-travel': `${travelMs}ms`, '--wcn-flight-delay': `-${lateBy ?? 0}ms`,
      '--wcn-land-delay': `${travelMs - (lateBy ?? 0)}ms`,
    } as CSSProperties}>
    {opacitySafe && <>
      {promote && <img className="wc-nguyet-advance" src={`${ART}/pieces/${sprite}.png`} alt="" draggable={false} />}
      {variants.map((name, i) => <span className="wc-nguyet-layer" key={name} data-layer={layers[i]}
        style={styleFor(name, promote ? 7 : moving ? 21 : 28, promote ? 4 : 1)} />)}
    </>}
  </span>;
}
