import { type Translate } from '../i18n/locale';
import { chessStatus } from '../i18n/chessStatus';
import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  type Color, type Loadout, loadoutIssues, type MoveInput, PRESETS, presetFor, replayWeird,
  weirdStatus,
} from 'shared';
import { playSfx } from '../audio/soundManager';
import { type PieceCode } from '../ui/game-data';
import { useSkin } from '../ui/SkinProvider';
import type { LogEntry } from '../ui/match';
import { WeirdSetup, WeirdTable } from '../ui/weird-play';
import { describe } from './events';
import WeirdBoard from './WeirdBoard';

type Saved = { white: string; black: string; moves: MoveInput[] };
const PRESET_NAMES = { balanced: 'balanced', attack: 'attack', defense: 'defense' } as const;

function presetName(id: string, t: Translate) {
  return Object.hasOwn(PRESET_NAMES, id) ? t(PRESET_NAMES[id as keyof typeof PRESET_NAMES]) : id;
}

function rangeText(t: Translate) {
  return { p: t('rangePawn'), n: t('rangeStep'), b: t('rangeStep'), r: t('rangeRook'), q: t('rangeQueen'), k: t('rangeKing') };
}

const KEY = 'co-vua:weird-chung-may';

function load(): Saved | null {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (!data || !Array.isArray(data.moves)) return null;
    replayWeird(loadoutsOf(data), data.moves); // ném lỗi nếu hỏng
    return data;
  } catch {
    return null;
  }
}

function loadoutsOf({ white, black }: Pick<Saved, 'white' | 'black'>): Record<Color, Loadout> {
  const find = (id: string) => PRESETS.find((p) => p.id === id);
  const w = find(white);
  const b = find(black);
  if (!w || !b) throw new Error('Bộ trang bị không tồn tại');
  return { w: presetFor('w', w), b: presetFor('b', b) };
}

/** Chơi thử chế độ Weird hai người chung máy. */
export default function WeirdLocal() {
  const [saved, setSaved] = useState<Saved | null>(load);

  useEffect(() => {
    try {
      if (saved) localStorage.setItem(KEY, JSON.stringify(saved));
      else localStorage.removeItem(KEY);
    } catch {
      // Trình duyệt chặn lưu: vẫn chơi được.
    }
  }, [saved]);

  if (!saved) {
    return (
      <Setup
        onStart={(white, black) => {
          playSfx('game-start');
          setSaved({ white, black, moves: [] });
        }}
      />
    );
  }
  return <Playing saved={saved} onChange={(moves) => setSaved({ ...saved, moves })} onNew={() => setSaved(null)} />;
}

function Setup({ onStart }: { onStart: (white: string, black: string) => void }) {
  const { t } = useLocale();
  const { pieceSrc } = useSkin();
  const [white, setWhite] = useState(PRESETS[0].id);
  const [black, setBlack] = useState(PRESETS[0].id);
  const errors = useMemo(() => {
    const loadouts = loadoutsOf({ white, black });
    return [...loadoutIssues('w', loadouts.w), ...loadoutIssues('b', loadouts.b)].map(([key, ...args]) => t(key, ...args));
  }, [white, black, t]);

  return (
    <WeirdSetup
      presets={PRESETS.map((preset) => ({ ...preset, name: presetName(preset.id, t) }))}
      white={white}
      black={black}
      onPick={(side, id) => (side === 'w' ? setWhite(id) : setBlack(id))}
      errors={errors}
      onStart={() => onStart(white, black)}
      pieceSrc={pieceSrc}
      rangeText={rangeText(t)}
    />
  );
}

function Playing({ saved, onChange, onNew }: { saved: Saved; onChange: (moves: MoveInput[]) => void; onNew: () => void }) {
  const { t } = useLocale();
  const { pieceSrc } = useSkin();
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [inspect, setInspect] = useState<string | null>(null);
  const { state, played } = useMemo(() => replayWeird(loadoutsOf(saved), saved.moves), [saved]);
  const status = weirdStatus(state);

  const log: LogEntry[] = played.flatMap((p, i) =>
    p.events.flatMap((event) => {
      const line = describe(event, t);
      return line ? [{ turn: Math.floor(i / 2) + 1, side: line.side, text: line.text, kind: line.kind ?? 'move' }] : [];
    }),
  );

  const last = saved.moves.at(-1);
  const lastPlayed = played.at(-1);
  const prevLenRef = useRef(saved.moves.length);

  useEffect(() => {
    const steppedOne = saved.moves.length === prevLenRef.current + 1;
    prevLenRef.current = saved.moves.length;
    if (!steppedOne) return;
    if (status.over) {
      playSfx(status.reason === 'checkmate' ? 'game-win' : 'game-draw');
      return;
    }
    if (status.check) {
      playSfx('check');
      return;
    }
    if (lastPlayed?.events.some((e) => e.type === 'promote')) {
      playSfx('promote');
      return;
    }
    if (lastPlayed?.events.some((e) => e.type === 'capture')) {
      playSfx('capture');
      return;
    }
    playSfx('move');
  }, [saved.moves.length]);
  const fx = last && lastPlayed
    ? { id: saved.moves.length, from: last.from, to: last.to, capture: lastPlayed.events.some((e) => e.type === 'capture'), check: null }
    : null;

  const piece = inspect ? state.board[squareIndex(inspect)] : null;

  return (
    <WeirdTable
      status={chessStatus(status, t)}
      over={status.over}
      check={!status.over && status.check}
      turn={state.turn}
      moveNumber={Math.floor(saved.moves.length / 2) + 1}
      presets={{ w: presetName(saved.white, t), b: presetName(saved.black, t) }}
      board={
        <WeirdBoard
          state={state}
          orientation={orientation}
          enabled={!status.over}
          lastMove={last ?? null}
          fx={fx}
          onMove={(move) => onChange([...saved.moves, move])}
          onSelect={setInspect}
        />
      }
      piece={
        piece && inspect
          ? {
            code: `${piece.color}${piece.type}` as PieceCode,
            square: inspect,
            abilities: piece.abilities.filter((a) => a !== 'block' || !piece.blockUsed),
            status: [
              ...(piece.blockUsed && piece.abilities.includes('block') ? [t('blockHasBeenUsed')] : []),
              ...(piece.slowed > 0 ? [t('weirdLocal.slowedFor0MoreMoves', piece.slowed)] : []),
            ],
          }
          : null
      }
      pieceSrc={pieceSrc}
      log={log}
      blocked={lastPlayed?.events.some((event) => event.type === 'block')}
      moves={played.map((p) => p.notation)}
      canUndo={saved.moves.length > 0}
      onUndo={() => onChange(saved.moves.slice(0, -1))}
      onNew={() => (!saved.moves.length || status.over || window.confirm(t('abandonTheCurrentGame'))) && onNew()}
      onFlip={() => setOrientation(orientation === 'white' ? 'black' : 'white')}
      rangeText={rangeText(t)}
    />
  );
}

const squareIndex = (sq: string) => (sq.charCodeAt(1) - 49) * 8 + sq.charCodeAt(0) - 97;
