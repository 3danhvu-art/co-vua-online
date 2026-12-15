import { type CSSProperties, useEffect, useState } from 'react';
import type { PieceCode } from '../game-data';
import './minimalist-idle-approved.css';

const SHEETS = `${import.meta.env.BASE_URL}art/skins/minimalist/fx/approved-idle/`;
const FRAME_MS = 40;
const LOOP_FRAMES = 120;
const FILE_OFFSETS = [0, 44, 90, 22, 76, 36, 104, 58] as const;
const TYPE_OFFSETS = { p: 112, n: 0, b: 44, r: 36, q: 8, k: 25 } as const;

export function minimalistIdleOffset(square: string, sprite: PieceCode) {
  const file = FILE_OFFSETS[square.charCodeAt(0) - 97];
  const rank = Number(square[1]);
  if (square.length !== 2 || file === undefined || !(rank >= 1 && rank <= 8)) return undefined;
  const kind = sprite[1] as keyof typeof TYPE_OFFSETS;
  return (file + 27 * (8 - rank) + (sprite[0] === 'b' ? 25 : 0) + TYPE_OFFSETS[kind]) % LOOP_FRAMES;
}

const decoded = new Set<PieceCode>();
const warming = new Map<PieceCode, Promise<void>>();

function decodeSheet(sprite: PieceCode, url: string) {
  if (decoded.has(sprite)) return Promise.resolve();
  const existing = warming.get(sprite);
  if (existing) return existing;
  const image = new Image();
  image.decoding = 'async';
  let load: Promise<void>;
  if (typeof image.decode === 'function') {
    image.src = url;
    load = image.decode();
  } else {
    load = new Promise((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = reject;
      image.src = url;
    });
  }
  const pending = load.then(() => { decoded.add(sprite); }).finally(() => { warming.delete(sprite); });
  warming.set(sprite, pending);
  return pending;
}

function IdleSheet({ sprite, square, phase }: { sprite: PieceCode; square: string; phase: number }) {
  const url = `${SHEETS}idle-${sprite}-sheet.png`;
  const [startPhase, setStartPhase] = useState<number>();
  useEffect(() => {
    let active = true;
    void decodeSheet(sprite, url).then(() => {
      // The shared clock keeps the square's phase through flips and remounts. Paint
      // is done by CSS, with no frame-by-frame React work or canvas texture uploads.
      if (active) setStartPhase((performance.now() + phase * FRAME_MS) % (FRAME_MS * LOOP_FRAMES));
    }, () => { /* Never remove the real piece when a cosmetic resource cannot decode. */ });
    return () => { active = false; };
  }, [sprite, url, phase]);

  return <span aria-hidden className="wc-mn-idle-item" data-sprite={sprite} data-idle-square={square}
    data-ready={startPhase !== undefined || undefined} style={{
      '--wc-mn-sheet': `url("${url}")`,
      '--wc-mn-idle-name': `wc-mn-idle-${sprite[1]}`,
      '--wc-mn-delay': `-${startPhase ?? 0}ms`,
    } as CSSProperties} />;
}

export function MinimalistIdleArt({ sprite, src, square, active, className = '' }: {
  sprite: PieceCode; src: string; square?: string; active: boolean; className?: string;
}) {
  const phase = active && square ? minimalistIdleOffset(square, sprite) : undefined;
  return <span className={`wc-mn-piece ${className}`.trim()}>
    <img src={src} alt="" draggable={false} />
    {square && phase !== undefined && <IdleSheet key={`${sprite}:${square}`} sprite={sprite} square={square} phase={phase} />}
  </span>;
}
