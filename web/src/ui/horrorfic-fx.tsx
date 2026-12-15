/** Playback for the approved Horrorfic sheets. State changes at event boundaries;
 * per-frame work is CSS, not a board-wide JavaScript animation loop. */
import { type CSSProperties, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { FxSide, Outcome } from './board-fx';
import type { PieceCode } from './game-data';
import { HORRORFIC } from './skin';
import './skins/horrorfic-approved.css';

export const HORRORFIC_ART = `${import.meta.env.BASE_URL}art/skins/${HORRORFIC}`;
const ART = `${HORRORFIC_ART}/fx/approved`;
export type HorrorficSprite = PieceCode | 'wz' | 'bz';
export type HorrorficWinner = FxSide | null | undefined;
export type HorrorficMatch = { key: string; winner?: FxSide | null; review?: boolean; historical?: boolean };
export type HorrorficArrival = {
  token: number;
  from: string;
  to: string;
  sprite: HorrorficSprite;
  target?: PieceCode;
  capture: boolean;
  check?: boolean;
};

export function horrorficSprite(code: PieceCode, zombie: boolean): HorrorficSprite {
  return zombie && code[1] === 'p' ? (code[0] === 'w' ? 'wz' : 'bz') : code;
}

export function winnerOf(outcome: Outcome | null | undefined, side: FxSide): HorrorficWinner {
  if (outcome === 'draw') return null;
  if (outcome === 'win') return side;
  if (outcome === 'lose') return side === 'w' ? 'b' : 'w';
  return undefined;
}

export function horrorficResult(winner: HorrorficWinner, perspective: FxSide): Outcome | undefined {
  return winner === undefined ? undefined : winner === null ? 'draw' : winner === perspective ? 'win' : 'lose';
}

function pref() {
  if (typeof document === 'undefined') return { enabled: true, motion: true, mode: 'night' as const };
  const { moveEffects, motion, theme } = document.documentElement.dataset;
  const enabled = moveEffects !== 'off';
  return {
    enabled,
    motion: enabled && !document.hidden && motion !== 'reduce' &&
      (motion === 'full' || !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
    mode: theme === 'light' ? 'day' as const : 'night' as const,
  };
}

export function useHorrorficPreferences(active: boolean) {
  const [state, setState] = useState(pref);
  useLayoutEffect(() => {
    if (!active) return;
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const change = () => {
      const next = pref();
      setState((p) => p.mode === next.mode && p.enabled === next.enabled && p.motion === next.motion ? p : next);
    };
    const observer = new MutationObserver(change);
    observer.observe(document.documentElement, {
      attributes: true, attributeFilter: ['data-move-effects', 'data-motion', 'data-theme'],
    });
    document.addEventListener('visibilitychange', change);
    media?.addEventListener?.('change', change);
    change();
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', change);
      media?.removeEventListener?.('change', change);
    };
  }, [active]);
  return state;
}

const shots = { win: 22, lose: 23, draw: 23 } as const;
type Phase = 'waiting' | 'opening' | 'hold';
type ActiveResult = { key: string; phase: Phase; opening: boolean };

export function useHorrorficResult({
  active, contract, inferred, perspective, motion, settleMs,
}: {
  active: boolean;
  contract?: HorrorficMatch;
  inferred?: FxSide | null;
  perspective: FxSide;
  motion: boolean;
  settleMs: number;
}) {
  const fallback = useId();
  const matchKey = contract?.key ?? fallback;
  const winner = contract === undefined ? inferred : contract.winner;
  const outcome = horrorficResult(winner, perspective);
  const key = winner === undefined ? undefined : JSON.stringify([matchKey, winner, perspective]);
  const previous = useRef<{ matchKey: string; winner: HorrorficWinner; active: boolean } | undefined>(undefined);
  const [state, setState] = useState<ActiveResult>();
  // Compute the decision only on a genuine terminal edge. A loaded match, perspective switch,
  // remount, or switch back from Review uses the exact terminal pose without replay.
  const schedule = useRef<{ key: string; delay: number; cutoff: number } | undefined>(undefined);
  const viewing = !!contract?.review;
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = { matchKey, winner, active };
    if (!active || !key || !outcome) {
      schedule.current = undefined;
      setState(undefined);
      return;
    }
    if (!motion || viewing) schedule.current = undefined;
    else if (before?.active && before.matchKey === matchKey && before.winner === undefined) {
      const start = performance.now() + settleMs;
      schedule.current = { key, delay: start, cutoff: start + shots[outcome] * 40 };
    }
    const scheduled = schedule.current?.key === key ? schedule.current : undefined;
    const stamp = performance.now();
    if (!scheduled || stamp >= scheduled.cutoff) {
      setState({ key, phase: 'hold', opening: false });
      return;
    }
    if (stamp < scheduled.delay) setState({ key, phase: 'waiting', opening: false });
    else setState({ key, phase: 'opening', opening: true });
    const start = stamp < scheduled.delay ? window.setTimeout(() => {
      setState({ key, phase: 'opening', opening: true });
    }, scheduled.delay - stamp) : undefined;
    const end = window.setTimeout(() => setState({ key, phase: 'hold', opening: true }), scheduled.cutoff - stamp);
    return () => { window.clearTimeout(start); window.clearTimeout(end); };
  // settleMs is sampled at the result edge; later changes in arrival do not restart the opening.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, key, matchKey, motion, outcome, viewing, winner]);
  const current = state?.key === key ? state : undefined;
  const phase = !active || !outcome ? undefined : viewing || !motion ? 'hold' : current?.phase ?? 'hold';
  return {
    matchKey,
    outcome,
    winner,
    key,
    phase,
    opening: !!(active && motion && !viewing && current?.opening),
    historical: !!contract?.historical,
  };
}

export function atSquare(square: string, facing: FxSide) {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  return facing === 'w' ? [file, 7 - rank] as const : [7 - file, rank] as const;
}

function sheet(file: string, cols: number, millis: number, extra?: CSSProperties) {
  return {
    '--wc-sheet': `url("${ART}/${file}.png")`,
    '--wc-cols': cols, '--wc-duration': `${millis}ms`, ...extra,
  } as CSSProperties;
}

const readySheets = new Set<string>();
const pendingSheets = new Map<string, Promise<void>>();

function decodeSheet(file: string) {
  if (readySheets.has(file)) return Promise.resolve();
  const existing = pendingSheets.get(file);
  if (existing) return existing;
  const i = new Image();
  i.decoding = 'async';
  i.src = `${ART}/${file}.png`;
  const task = (typeof i.decode === 'function' ? i.decode() : Promise.resolve()).then(() => {
    readySheets.add(file);
  }).finally(() => { pendingSheets.delete(file); });
  pendingSheets.set(file, task);
  return task;
}

function useDecoded(files: string[]) {
  const key = files.join('|');
  const [ready, setReady] = useState('');
  useEffect(() => {
    let disposed = false;
    Promise.all(key.split('|').filter(Boolean).map(decodeSheet))
      .then(() => { if (!disposed) setReady(key); }, () => { /* Keep the actual piece if the art cannot load. */ });
    return () => { disposed = true; };
  }, [key]);
  return ready === key || files.every((f) => readySheets.has(f));
}

/** Small one-time warmup after the board is painted. The game never waits for art. */
export function useHorrorficWarmup(active: boolean) {
  useEffect(() => {
    if (!active || readySheets.has('promote-wq-body-p') && readySheets.has('lose-b-terminal-body')) return;
    const parts = ['under', 'body-p', 'body-z', 'over'];
    const files = [
      ...(['w', 'b'] as const).flatMap((side) =>
        ['q', 'r', 'b', 'n'].flatMap((target) => parts.map((part) => `promote-${side}${target}-${part}`))),
      ...(['win-w', 'win-b', 'lose-w', 'lose-b', 'draw']).flatMap((name) =>
        (name === 'draw' ? ['under', 'over'] : ['under', 'body', 'over'])
          .flatMap((part) => [`${name}-${part}`, `${name}-terminal-${part}`])),
    ];
    let i = 0;
    let timer: number | undefined;
    function next() {
      if (document.hidden) return;
      for (let n = 0; n < 6 && i < files.length; n++, i++) void decodeSheet(files[i]).catch(() => {});
      if (i < files.length) timer = window.setTimeout(next, 160);
    }
    timer = window.setTimeout(next, 400);
    return () => window.clearTimeout(timer);
  }, [active]);
}

export function HorrorficIdle({ sprite, square }: { sprite: HorrorficSprite; square?: string }) {
  const [x, y] = square ? atSquare(square, 'w') : [0, 0];
  const offset = ([0, 43, 88, 20, 73, 35, 103, 58][x] + 27 * y + (sprite[0] === 'b' ? 28 : 0)) % 120;
  const file = `idle-${sprite}-sheet`;
  const ready = useDecoded([file]);
  return <span className="wc-horror-idle-v2" data-sprite={sprite} data-ready={ready || undefined} aria-hidden
    style={sheet(file, 20, 800, { '--wc-offset': `-${40 * offset}ms` } as CSSProperties)} />;
}

export function HorrorficPieceEvent({ arrival, facing, origin = false }: {
  arrival: HorrorficArrival; facing: FxSide; origin?: boolean;
}) {
  const { sprite, target, from, to, capture } = arrival;
  const code = target ?? sprite;
  const [a, b] = atSquare(from, facing);
  const [x, y] = atSquare(to, facing);
  const offset = { '--wc-dx': `${100 * (a - x)}%`, '--wc-dy': `${100 * (b - y)}%` } as CSSProperties;
  const base = `promote-${code}`;
  const variants = target ? [`${base}-under`, `${base}-body-${sprite[1] === 'z' ? 'z' : 'p'}`, `${base}-over`] : [];
  const ready = useDecoded(variants);
  const type = target ? 'promote' : capture ? 'capture' : 'move';
  const knight = !origin && type === 'move' && sprite[1] === 'n';
  // Wait only on overlay readiness; the position and the ordinary piece have already been updated.
  const active = !!target && ready;
  return <span className={origin ? 'wc-horror-piece-origin' : 'wc-horror-piece-event'}
    data-event={type} data-sprite={sprite} data-target={target} data-ready={active || undefined}
    style={offset} aria-hidden>
    {target ? active && <>
      <img className="wc-horror-piece-slide-pawn" src={`${HORRORFIC_ART}/pieces/${sprite}.png`} alt="" draggable={false} />
      {variants.map((file, j) => <span key={file} className={`wc-horror-strip wc-horror-reveal wc-horror-reveal-${j}`} style={sheet(file, 25, 1000)} />)}
    </> : capture ? <span className="wc-horror-strip wc-horror-capture" style={sheet(`capture-${code}`, 20, 1000)} />
      : <>
        {knight && <img className="wc-horror-knight-body" src={`${HORRORFIC_ART}/pieces/${sprite}.png`} alt="" draggable={false} />}
        {!origin && sprite[1] === 'q' && [8, 7].map((frame, i) =>
          <span key={frame} className="wc-horror-queen-echo" style={sheet(`move-${code}-origin`, 18, 0, {
            '--wc-cell': `${frame * 100 / 17}%`, '--wc-lag': `${i === 0 ? 100 : 50}ms`,
          } as CSSProperties)} />)}
        <span className={`wc-horror-strip wc-horror-move-${origin ? 'origin' : 'rider'}${knight ? ' wc-horror-knight-rider' : ''}`}
          style={sheet(`move-${code}-${origin ? 'origin' : 'rider'}`, 18, 900)} />
      </>}
  </span>;
}

export function HorrorficOutcome({
  result, square, perspective, facing, motion, under = false,
}: {
  result: ReturnType<typeof useHorrorficResult>;
  square?: string;
  perspective: FxSide;
  facing: FxSide;
  motion: boolean;
  under?: boolean;
}) {
  const { phase, outcome, key, winner, historical } = result;
  const art = outcome === 'draw' ? 'draw' : `${outcome}-${perspective}`;
  const show = !!(phase && phase !== 'waiting' && outcome);
  const main = outcome === 'draw' || !!square;
  const isHold = phase === 'hold';
  const suffix = isHold ? '-terminal' : '';
  const bodyReady = useDecoded(show && main && !under && !historical && outcome !== 'draw' ?
    (motion ? [`${art}-body`, `${art}-terminal-body`] : [`${art}-terminal-body`]) : []);
  const segments = outcome === 'draw' ? (under ? ['under', 'over'] : [])
    : under ? ['under'] : ['body', 'over'];
  const [x, y] = outcome !== 'draw' && square ? atSquare(square, facing) : [3.5, 3.5];
  const style = { left: `${(x + .5) * 12.5}%`, top: `${(y + .5) * 12.5}%` };
  if (!show || (under && (!main || historical))) return null;
  if (!main || historical) return <span className="wc-horror-result-marker" data-outcome={outcome} data-winner={winner ?? 'draw'} aria-hidden />;
  const idleFile = `${art}-${outcome === 'lose' ? 'death-' : ''}idle-over`;
  const idle = isHold && motion && (outcome === 'draw' ? under : !under);
  return <span className={`wc-horror-result-layer ${under ? 'wc-horror-outcome-under' : 'wc-horror-outcome'}`}
    key={`${key}-${phase}`} aria-hidden data-outcome={outcome} data-phase={phase} data-winner={winner ?? 'draw'}
    data-square-anchor={outcome === 'draw' ? undefined : square}
    data-king-replaced={!under && outcome !== 'draw' && bodyReady || undefined}>
    <span className="wc-horror-result-art" style={style}>
      {segments.map((part) => (
        <span key={part} className={isHold ? 'wc-horror-terminal' : 'wc-horror-strip'} data-layer={part}
          style={sheet(`${art}${suffix}-${part}`, isHold ? 1 : shots[outcome!], shots[outcome!] * 40)} />
      ))}
      {idle && <span className="wc-horror-strip wc-horror-result-idle" style={sheet(idleFile, 50, 2000)} />}
    </span>
  </span>;
}
