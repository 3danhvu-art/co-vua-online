import { useEffect, useMemo, useState } from 'react';
import {
  type Color, type Loadout, loadoutErrors, type MoveInput, PRESETS, playWeird, presetFor, replayWeird, statusText,
  weirdStatus,
} from 'shared';
import { ABILITY, type PieceCode } from '../ui/game-data';
import type { LogEntry } from '../ui/match';
import { WeirdSetup, WeirdTable } from '../ui/weird-play';
import { describe } from './events';
import WeirdBoard, { pieceSrc } from './WeirdBoard';

type Saved = { white: string; black: string; moves: MoveInput[] };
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

  if (!saved) return <Setup onStart={(white, black) => setSaved({ white, black, moves: [] })} />;
  return <Playing saved={saved} onChange={(moves) => setSaved({ ...saved, moves })} onNew={() => setSaved(null)} />;
}

function Setup({ onStart }: { onStart: (white: string, black: string) => void }) {
  const [white, setWhite] = useState(PRESETS[0].id);
  const [black, setBlack] = useState(PRESETS[0].id);
  const errors = useMemo(() => {
    const loadouts = loadoutsOf({ white, black });
    return [...loadoutErrors('w', loadouts.w), ...loadoutErrors('b', loadouts.b)];
  }, [white, black]);

  return (
    <WeirdSetup
      presets={PRESETS}
      white={white}
      black={black}
      onPick={(side, id) => (side === 'w' ? setWhite(id) : setBlack(id))}
      errors={errors}
      onStart={() => onStart(white, black)}
      pieceSrc={pieceSrc}
    />
  );
}

function Playing({ saved, onChange, onNew }: { saved: Saved; onChange: (moves: MoveInput[]) => void; onNew: () => void }) {
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [inspect, setInspect] = useState<string | null>(null);
  const { state, played } = useMemo(() => replayWeird(loadoutsOf(saved), saved.moves), [saved]);
  const status = weirdStatus(state);
  const presetName = (id: string) => PRESETS.find((p) => p.id === id)?.name ?? id;

  const log: LogEntry[] = played.flatMap((p, i) =>
    p.events.flatMap((event) => {
      const line = describe(event);
      return line ? [{ turn: Math.floor(i / 2) + 1, side: line.side, text: line.text, kind: line.kind ?? 'move' }] : [];
    }),
  );

  const last = saved.moves.at(-1);
  const lastPlayed = played.at(-1);
  const fx = last && lastPlayed
    ? { id: saved.moves.length, from: last.from, to: last.to, capture: lastPlayed.events.some((e) => e.type === 'capture'), check: null }
    : null;

  const piece = inspect ? state.board[squareIndex(inspect)] : null;

  return (
    <WeirdTable
      status={statusText(status)}
      over={status.over}
      check={!status.over && status.check}
      turn={state.turn}
      moveNumber={Math.floor(saved.moves.length / 2) + 1}
      presets={{ w: presetName(saved.white), b: presetName(saved.black) }}
      board={
        <WeirdBoard
          state={state}
          orientation={orientation}
          enabled={!status.over}
          lastMove={last ?? null}
          fx={fx}
          onMove={(move) => {
            const result = playWeird(state, move);
            if (result && result !== 'forbidden') onChange([...saved.moves, move]); // cảnh báo 'forbidden': Task 10
          }}
          onSelect={setInspect}
        />
      }
      piece={
        piece && inspect
          ? {
            code: `${piece.color}${piece.type === 'z' ? 'p' : piece.type}` as PieceCode,
            square: inspect,
            abilities: piece.abilities.filter((a) => !piece.spent.includes(a)),
            status: [
              ...(piece.type === 'z' ? ['Zombie: đi 1 ô thẳng hoặc ngang.'] : []),
              ...piece.spent.map((a) => `Đã dùng ${ABILITY[a].name}.`),
              ...(piece.boost > 0 ? [`Được +1 tầm trong ${piece.boost} lượt.`] : []),
              ...(piece.fear > 0 ? [`Bị giảm tầm thêm ${piece.fear} nước.`] : []),
            ],
          }
          : null
      }
      pieceSrc={pieceSrc}
      log={log}
      moves={played.map((p) => p.notation)}
      canUndo={saved.moves.length > 0}
      onUndo={() => onChange(saved.moves.slice(0, -1))}
      onNew={() => (!saved.moves.length || status.over || window.confirm('Bỏ ván đang chơi?')) && onNew()}
      onFlip={() => setOrientation(orientation === 'white' ? 'black' : 'white')}
    />
  );
}

const squareIndex = (sq: string) => (sq.charCodeAt(1) - 49) * 8 + sq.charCodeAt(0) - 97;
