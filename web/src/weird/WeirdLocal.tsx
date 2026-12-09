import { useEffect, useMemo, useState } from 'react';
import {
  type Color, type Loadout, loadoutErrors, type MoveInput, PRESETS, presetFor, RANGE_TEXT, replayWeird, statusText,
  weirdStatus,
} from 'shared';
import MoveList from '../MoveList';
import { ABILITY, EventLog, type LogEvent } from '../ui/weird';
import { describe, PIECE_NAME } from './events';
import WeirdBoard from './WeirdBoard';
import './weird-local.css';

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

  const picker = (label: string, value: string, set: (id: string) => void) => (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {PRESETS.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="home wd-setup">
      <h2>WeirdChess: chơi thử chung máy</h2>
      <p>Chọn bộ ability mẫu cho mỗi bên. Grimoire để tự lắp sẽ có sau.</p>
      {picker('Trắng', white, setWhite)}
      {picker('Đen', black, setBlack)}
      <Legend />
      {errors.map((e) => (
        <p key={e} role="alert">{e}</p>
      ))}
      <button disabled={errors.length > 0} onClick={() => onStart(white, black)}>Bắt đầu</button>
    </section>
  );
}

function Legend() {
  return (
    <ul className="wd-legend">
      {(['range', 'block', 'slow', 'drag'] as const).map((code) => (
        <li key={code}>
          <b>{ABILITY[code].mark}</b> {ABILITY[code].name}: {ABILITY[code].hint}
          {code === 'range' && (
            <ul>
              {(['p', 'n', 'b', 'r', 'q', 'k'] as const).map((t) => (
                <li key={t}>{PIECE_NAME[t]}: {RANGE_TEXT[t].toLowerCase()}</li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

function Playing({ saved, onChange, onNew }: { saved: Saved; onChange: (moves: MoveInput[]) => void; onNew: () => void }) {
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const { state, played } = useMemo(() => replayWeird(loadoutsOf(saved), saved.moves), [saved]);
  const status = weirdStatus(state);
  const presetName = (id: string) => PRESETS.find((p) => p.id === id)?.name;

  const log: LogEvent[] = played
    .flatMap((p, i) =>
      p.events.flatMap((event) => {
        const line = describe(event);
        return line ? [{ turn: Math.floor(i / 2) + 1, ...line }] : [];
      }),
    )
    .reverse();

  return (
    <>
      <p className="status" role="status">{statusText(status)}</p>
      <div className="layout">
        <WeirdBoard
          state={state}
          orientation={orientation}
          enabled={!status.over}
          onMove={(move) => onChange([...saved.moves, move])}
        />
        <aside>
          <p>Trắng: {presetName(saved.white)} · Đen: {presetName(saved.black)}</p>
          <div className="actions">
            <button disabled={!saved.moves.length} onClick={() => onChange(saved.moves.slice(0, -1))}>Đi lại</button>
            <button onClick={() => (!saved.moves.length || status.over || window.confirm('Bỏ ván đang chơi?')) && onNew()}>
              Ván mới
            </button>
            <button onClick={() => setOrientation(orientation === 'white' ? 'black' : 'white')}>Xoay bàn</button>
          </div>
          <EventLog events={log} />
          <MoveList moves={played.map((p) => p.notation)} />
          <details>
            <summary>Ký hiệu ability</summary>
            <Legend />
          </details>
        </aside>
      </div>
    </>
  );
}
