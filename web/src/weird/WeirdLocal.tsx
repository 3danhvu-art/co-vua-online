import { useEffect, useMemo, useState } from 'react';
import {
  type Color, type Loadout, loadoutErrors, type MoveInput, PRESETS, playWeird, presetFor, replayWeird, statusText,
  weirdStatus,
} from 'shared';
import { ABILITY, type PieceCode } from '../ui/game-data';
import type { LogEntry } from '../ui/match';
import { WeirdTable } from '../ui/weird-play';
import { describe } from './events';
import LoadoutEditor from './LoadoutEditor';
import WeirdBoard, { pieceSrc } from './WeirdBoard';

type Saved = { v: 2; white: Loadout; black: Loadout; moves: MoveInput[] };
const KEY = 'co-vua:weird-chung-may';

const loadoutsOf = ({ white, black }: Pick<Saved, 'white' | 'black'>): Record<Color, Loadout> => ({ w: white, b: black });

/** Chỉ nhận bản lưu v2 hợp lệ; bản cũ hoặc hỏng thì về màn lắp. */
function load(): Saved | null {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (!data || data.v !== 2 || !Array.isArray(data.moves) || !data.white || !data.black) return null;
    if (loadoutErrors('w', data.white).length || loadoutErrors('b', data.black).length) return null;
    replayWeird(loadoutsOf(data), data.moves); // ném lỗi nếu hỏng
    return data;
  } catch {
    return null;
  }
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

  if (!saved) return <Setup onStart={(white, black) => setSaved({ v: 2, white, black, moves: [] })} />;
  return <Playing saved={saved} onChange={(moves) => setSaved({ ...saved, moves })} onNew={() => setSaved(null)} />;
}

type Phase = 'w' | 'pass-b' | 'b' | 'pass-w';

/** Lắp lần lượt hai bên; màn chuyền máy không hiện bàn cờ hay ability. */
function Setup({ onStart }: { onStart: (white: Loadout, black: Loadout) => void }) {
  const [phase, setPhase] = useState<Phase>('w');
  const [white, setWhite] = useState<Loadout>(() => presetFor('w', PRESETS[0]));
  const [black, setBlack] = useState<Loadout>(() => presetFor('b', PRESETS[0]));

  if (phase === 'pass-b' || phase === 'pass-w') {
    const toBlack = phase === 'pass-b';
    return (
      <div className="wc wcw wcw-setup" style={{ textAlign: 'center', padding: 24 }}>
        <h2 className="wcw-title">Chuyền máy cho {toBlack ? 'Đen' : 'Trắng'}</h2>
        <p>Đừng nhìn màn hình của bên kia.</p>
        <button className="wc-btn primary big" onClick={() => (toBlack ? setPhase('b') : onStart(white, black))}>
          {toBlack ? 'Đen sẵn sàng' : 'Bắt đầu ván'}
        </button>
      </div>
    );
  }

  const isWhite = phase === 'w';
  const value = isWhite ? white : black;
  const invalid = loadoutErrors(isWhite ? 'w' : 'b', value).length > 0;
  const names = Object.values(white).flat().map((c) => ABILITY[c].name);
  return (
    <div className="wc wcw wcw-setup">
      <h2 className="wcw-title">Chuẩn bị ván Weird</h2>
      <LoadoutEditor
        key={phase}
        side={isWhite ? 'w' : 'b'}
        value={value}
        onChange={isWhite ? setWhite : setBlack}
        opponentNames={isWhite ? undefined : names}
      />
      <button className="wc-btn primary big" disabled={invalid} onClick={() => setPhase(isWhite ? 'pass-b' : 'pass-w')}>
        Xong, che lại
      </button>
    </div>
  );
}

function Playing({ saved, onChange, onNew }: { saved: Saved; onChange: (moves: MoveInput[]) => void; onNew: () => void }) {
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [inspect, setInspect] = useState<string | null>(null);
  const { state, played } = useMemo(() => replayWeird(loadoutsOf(saved), saved.moves), [saved]);
  const status = weirdStatus(state);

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
      presets={{ w: 'Bộ đồ đã lắp', b: 'Bộ đồ đã lắp' }}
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
