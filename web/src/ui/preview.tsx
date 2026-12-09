/**
 * Dev-only preview of the WeirdChess site: http://localhost:5173/src/ui/preview.html
 * Routes: #/ (landing), #/login, #/menu, #/match, #/settings.
 * Uses AI 3's sample sprites from docs/design/art/samples/gold until final art is in web/public/art.
 * The match is a playable sample: chess.js for legal moves, a random reply, and one scripted Weird rule (Chặn).
 */
import './theme.css';
import { Chess, type Square } from 'chess.js';
import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Effect, FloatText, MoveFx } from './board';
import { PixelDialog } from './components';
import { type AbilityCode, type CardCode, ENERGY, type PieceCode, pieceKind } from './game-data';
import MatchScreen, { type HandCard, type LogEntry } from './match';
import { Landing, Login, Menu, type Settings, SettingsPage } from './pages';
import { useTheme } from './theme';

const art = import.meta.glob('../../../docs/design/art/samples/gold/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const img = (name: string) => art[`../../../docs/design/art/samples/gold/${name}.png`];
const pieceSrc = (code: PieceCode) => img(code);

function useRoute() {
  const [route, setRoute] = useState(() => location.hash || '#/');
  useEffect(() => {
    const on = () => {
      setRoute(location.hash || '#/');
      window.scrollTo(0, 0);
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return route;
}

/* ---------- Settings persisted on this device ---------- */
const DEFAULT_SETTINGS: Settings = { motion: 'system', shake: true, coords: true, confirmResign: true };
function useSettings() {
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem('wc-settings') ?? '{}') };
    } catch {
      return DEFAULT_SETTINGS;
    }
  });
  useEffect(() => {
    localStorage.setItem('wc-settings', JSON.stringify(settings));
    const root = document.documentElement;
    if (settings.motion === 'system') delete root.dataset.motion;
    else root.dataset.motion = settings.motion;
    root.dataset.shake = settings.shake ? 'on' : 'off';
    root.dataset.coords = settings.coords ? 'on' : 'off';
  }, [settings]);
  return [settings, setSettings] as const;
}

/* ---------- Sample match ---------- */
const START = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 9';
const START_ABILITIES: Record<string, AbilityCode[]> = {
  e5: ['block'], f3: ['range', 'block'], a2: ['slow'], b2: ['drag'], c4: ['range'], h2: ['slow'],
  d7: ['range', 'drag'], h7: ['slow'], f6: ['block'], a7: ['drag'],
};
const LAVA = ['b3', 'g6'];
const DECK: CardCode[] = ['teleport', 'teleport', 'shield', 'shield', 'shield', 'freeze', 'freeze', 'revive', 'revive', 'revive'];

function piecesOf(chess: Chess) {
  const out: Record<string, PieceCode> = {};
  for (const row of chess.board()) for (const cell of row) if (cell) out[cell.square] = `${cell.color}${cell.type}` as PieceCode;
  return out;
}
function kingInCheck(chess: Chess) {
  if (!chess.inCheck()) return null;
  for (const row of chess.board()) for (const c of row) if (c && c.type === 'k' && c.color === chess.turn()) return c.square;
  return null;
}
const num = (n: number) => String(n).replace('.', ',');
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

type Result = { tone: 'win' | 'lose' | 'info'; title: string; text: string; elo: number };

function SampleMatch({ theme, toggle, settings, onRematch }: { theme: 'dark' | 'light'; toggle: () => void; settings: Settings; onRematch: () => void }) {
  const chess = useRef(new Chess(START));
  const [fen, setFen] = useState(START);
  const [selected, setSelected] = useState<string | null>('f3');
  const [last, setLast] = useState<{ from: string; to: string } | null>({ from: 'g8', to: 'f6' });
  const [fx, setFx] = useState<MoveFx | null>(null);
  const [abilities, setAbilities] = useState(START_ABILITIES);
  const [usedBlock, setUsedBlock] = useState<string[]>([]);
  const [frozen, setFrozen] = useState<string | null>('c6');
  const [energy, setEnergy] = useState({ points: 2.5, received: 2 });
  const [hand, setHand] = useState<CardCode[]>(['shield', 'freeze', 'teleport']);
  const [card, setCard] = useState<number | null>(null);
  const [clocks, setClocks] = useState({ w: 331, b: 252 });
  const [log, setLog] = useState<LogEntry[]>([
    { turn: 8, side: 'w', kind: 'card', text: <>dùng <em>Đóng Băng</em> lên Mã c6: Mã không đi được lượt kế.</> },
    { turn: 8, side: 'w', kind: 'weather', text: <>Sắp đến <em>Dung Nham</em>: ô b3 và g6 sẽ nứt.</> },
    { turn: 9, side: 'b', kind: 'move', text: 'Mã g8 → f6' },
  ]);
  const id = useRef(1);
  const [floats, setFloats] = useState<FloatText[]>([]);
  const float = (square: string, text: string, tone: FloatText['tone']) => {
    const f = { id: id.current++, square, text, tone };
    setFloats((l) => [...l, f]);
    setTimeout(() => setFloats((l) => l.filter((x) => x !== f)), 1500);
  };
  const [confirmResign, setConfirmResign] = useState(false);
  const [result, setResult] = useState<Result | null>(() =>
    location.search.includes('demo=win') ? { tone: 'win', title: 'Chiến thắng!', text: 'Chiếu hết ở nước 31. Hậu c4 dùng Tầm xa.', elo: 14 } : null);

  const turn = chess.current.turn();
  const pieces = useMemo(() => piecesOf(chess.current), [fen]);
  const moveNumber = chess.current.moveNumber();
  const check = chess.current.inCheck();

  useEffect(() => {
    const t = setInterval(() => setClocks((c) => ({ ...c, [turn]: Math.max(0, c[turn] - 1) })), 1000);
    return () => clearInterval(t);
  }, [turn]);

  const legal = useCallback((sq: string) => {
    if (sq === frozen) return [];
    return chess.current.moves({ square: sq as Square, verbose: true });
  }, [fen, frozen]);
  const sel = selected ? legal(selected) : [];
  const targets: string[] = sel.filter((m) => !m.captured).map((m) => m.to);
  const captures: string[] = sel.filter((m) => m.captured).map((m) => m.to);

  const push = (e: LogEntry) => setLog((l) => [...l, e]);

  const play = useCallback((from: string, to: string) => {
    const c = chess.current;
    const side = c.turn();
    const victim = c.get(to as Square);
    // Weird demo: Chặn (block) cancels the capture once and passes the turn.
    if (victim && abilities[to]?.includes('block') && !usedBlock.includes(to)) {
      const parts = c.fen().split(' ');
      parts[1] = side === 'w' ? 'b' : 'w';
      parts[3] = '-';
      if (side === 'b') parts[5] = String(Number(parts[5]) + 1);
      c.load(parts.join(' '));
      setUsedBlock((u) => [...u, to]);
      setFx({ id: id.current++, from: to, to, capture: true, check: null });
      float(to, 'Chặn!', 'info');
      push({ turn: moveNumber, side: victim.color, kind: 'ability', text: <>{pieceKind(`${victim.color}${victim.type}` as PieceCode)} {to} dùng <em>Chặn</em>: {pieceKind(`${side}${c.get(from as Square)!.type}` as PieceCode)} {from} không ăn được, bên kia mất lượt.</> });
      setSelected(null);
      setFen(c.fen());
      return;
    }
    const move = c.move({ from, to, promotion: 'q' });
    if (!move) return;
    setAbilities((a) => {
      const next = { ...a };
      delete next[to];
      if (next[from]) next[to] = next[from];
      delete next[from];
      return next;
    });
    if (move.captured && side === 'w') {
      setEnergy((e) => {
        const points = e.points + ENERGY[move.captured!];
        const earned = Math.floor(points / 3) - Math.floor(e.points / 3);
        if (earned > 0 && e.received < 10) setHand((h) => [...h, DECK[(e.received * 7) % DECK.length]]);
        return { points, received: Math.min(10, e.received + Math.max(0, earned)) };
      });
      float(to, `+${num(ENERGY[move.captured])} năng lượng`, 'good');
    }
    if (side === 'b' && frozen) setFrozen(null);
    const king = kingInCheck(c);
    setFx({ id: id.current++, from, to, capture: !!move.captured, check: king });
    if (king) setTimeout(() => float(king, c.isCheckmate() ? 'Chiếu hết!' : 'Chiếu!', 'bad'), 250);
    if (c.isGameOver()) {
      setTimeout(() => setResult(
        c.isCheckmate()
          ? side === 'w'
            ? { tone: 'win', title: 'Chiến thắng!', text: `Chiếu hết ở nước ${c.moveNumber()}.`, elo: 14 }
            : { tone: 'lose', title: 'Bạn thua', text: `Bị chiếu hết ở nước ${c.moveNumber()}.`, elo: -12 }
          : { tone: 'info', title: 'Hoà', text: 'Không còn nước đi hợp lệ hoặc không đủ quân chiếu hết.', elo: 0 },
      ), 900);
    }
    setLast({ from, to });
    push({
      turn: moveNumber, side, kind: move.captured ? 'capture' : 'move',
      text: move.captured
        ? `${pieceKind(`${side}${move.piece}` as PieceCode)} ${from} ăn ${pieceKind(`${side === 'w' ? 'b' : 'w'}${move.captured}` as PieceCode)} ${to}${c.inCheck() ? ', chiếu!' : ''}`
        : `${pieceKind(`${side}${move.piece}` as PieceCode)} ${from} → ${to}${c.inCheck() ? ', chiếu!' : ''}`,
    });
    setSelected(null);
    setCard(null);
    setFen(c.fen());
  }, [abilities, usedBlock, moveNumber, frozen]);

  // Opponent: random legal move after a short think (captures preferred).
  useEffect(() => {
    if (turn !== 'b' || chess.current.isGameOver()) return;
    const t = setTimeout(() => {
      const moves = chess.current.moves({ verbose: true }).filter((m) => m.from !== frozen);
      if (!moves.length) return;
      const caps = moves.filter((m) => m.captured);
      const pool = caps.length && Math.random() < 0.6 ? caps : moves;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      play(pick.from, pick.to);
    }, 900);
    return () => clearTimeout(t);
  }, [turn, fen]);

  function onSquare(sq: string) {
    if (turn !== 'w') return;
    if (selected && (targets.includes(sq) || captures.includes(sq))) return play(selected, sq);
    const p = pieces[sq];
    setSelected(p && p[0] === 'w' && sq !== selected ? sq : null);
  }

  const effects: Record<string, Effect> = Object.fromEntries(LAVA.map((s) => [s, 'lava' as Effect]));
  if (frozen && pieces[frozen]) effects[frozen] = 'ice';
  const handCards: HandCard[] = hand.map((code) => ({ code, playable: !check || code === 'shield' }));
  const piece = selected && pieces[selected]
    ? { code: pieces[selected], square: selected, abilities: abilities[selected] ?? [], status: usedBlock.includes(selected) ? ['Chặn đã dùng trong trận này'] : undefined }
    : null;

  function resign() {
    setConfirmResign(false);
    setResult({ tone: 'lose', title: 'Bạn đã đầu hàng', text: `Trận kết thúc ở nước ${moveNumber}.`, elo: -12 });
  }

  return (
    <>
    <MatchScreen
      theme={theme}
      onToggleTheme={toggle}
      mode="Weird · Xếp hạng · 10 phút"
      moveNumber={moveNumber}
      turn={turn}
      you="w"
      check={check}
      opponent={{ name: 'Hắc Vương', rating: 1482, clock: clock(clocks.b), active: turn === 'b', hand: 2, deck: DECK }}
      player={{ name: 'Bạn', rating: 1510, clock: clock(clocks.w), active: turn === 'w', lowTime: clocks.w < 60 }}
      energy={energy}
      hand={handCards}
      selectedCard={card}
      onCard={(i) => setCard(card === i ? null : i)}
      cardArt={{ shield: img('card-shield'), back: img('card-back') }}
      skill={{ code: 'boots', state: 'locked' }}
      onSkill={() => {}}
      weather={{ turn: moveNumber, slots: [{ code: 'lava', warn: 8, from: 9, to: 11 }, { code: 'ice', warn: 16, from: 17, to: 19 }] }}
      piece={piece}
      pieceSrc={pieceSrc}
      log={log}
      onDraw={() => {
        push({ turn: moveNumber, side: 'w', kind: 'move', text: 'xin hoà.' });
        setTimeout(() => push({ turn: moveNumber, side: 'b', kind: 'move', text: 'từ chối hoà.' }), 1200);
      }}
      onResign={() => (settings.confirmResign ? setConfirmResign(true) : resign())}
      board={{
        pieces,
        pieceSrc,
        orientation: 'w',
        selected,
        targets,
        captures,
        lastMove: last,
        effects,
        abilities,
        canDrag: (sq) => turn === 'w' && pieces[sq]?.[0] === 'w' && legal(sq).length > 0,
        onSquare,
        onMove: play,
        fx,
        floats,
        showCoords: settings.coords,
        label: 'Bàn cờ. Dùng phím mũi tên để di chuyển, Enter để chọn.',
      }}
    />
    <PixelDialog
      open={confirmResign}
      tone="danger"
      title="Đầu hàng?"
      onClose={() => setConfirmResign(false)}
      actions={
        <>
          <button className="wc-btn" onClick={() => setConfirmResign(false)} data-autofocus>Chơi tiếp</button>
          <button className="wc-btn danger" onClick={resign}>Đầu hàng</button>
        </>
      }
    >
      <p>Trận sẽ tính thua và bạn mất Elo. Có thể tắt hộp hỏi này trong Cài đặt.</p>
    </PixelDialog>
    <PixelDialog
      open={!!result}
      tone={result?.tone}
      kicker="Kết thúc trận"
      title={result?.title}
      onClose={() => setResult(null)}
      actions={
        <>
          <a className="wc-btn" href="#/menu">Về menu</a>
          <button className="wc-btn primary" onClick={onRematch} data-autofocus>Đấu lại</button>
        </>
      }
    >
      <p>{result?.text}</p>
      {result && (
        <p className={`wc-elo ${result.elo > 0 ? 'up' : result.elo < 0 ? 'down' : ''}`}>
          Elo Weird <b>{1510 + result.elo}</b> <span>{result.elo > 0 ? `+${result.elo}` : result.elo || '±0'}</span>
        </p>
      )}
    </PixelDialog>
    </>
  );
}

/* ---------- App ---------- */
// Each route mounts fresh inside .wc-route, which plays the page-enter animation.
function Preview() {
  const route = useRoute();
  return <div className="wc-route" key={route}><Pages /></div>;
}

function Pages() {
  const route = useRoute();
  const { theme, choice, choose, toggle } = useTheme();
  const [settings, setSettings] = useSettings();
  const [mode, setMode] = useState<'weird' | 'classic'>('weird');
  const [searching, setSearching] = useState<number | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [matchKey, setMatchKey] = useState(0);

  useEffect(() => {
    if (searching === null) return;
    const t = setTimeout(() => (searching >= 4 ? (setSearching(null), (location.hash = '#/match')) : setSearching(searching + 1)), 1000);
    return () => clearTimeout(t);
  }, [searching]);

  const chrome = { theme, onToggleTheme: toggle };
  switch (route) {
    case '#/login':
      return (
        <Login
          {...chrome}
          pieceSrc={pieceSrc}
          error={authError}
          onSubmit={({ password }) => {
            if (password.length < 8) return setAuthError('Email hoặc mật khẩu không đúng.');
            setAuthError(null);
            location.hash = '#/menu';
          }}
        />
      );
    case '#/menu':
      return (
        <Menu
          {...chrome}
          profile={{ name: 'kimngan', ratingWeird: 1510, ratingClassic: 1388 }}
          mode={mode}
          onMode={setMode}
          searching={searching}
          onSearch={() => setSearching(0)}
          onCancel={() => setSearching(null)}
          connected
        />
      );
    case '#/match':
      return <SampleMatch key={matchKey} theme={theme} toggle={toggle} settings={settings} onRematch={() => setMatchKey((k) => k + 1)} />;
    case '#/settings':
      return (
        <SettingsPage
          {...chrome}
          themeChoice={choice}
          onTheme={choose}
          settings={settings}
          onChange={setSettings}
          name="kimngan"
          onSignOut={() => (location.hash = '#/')}
        />
      );
    default:
      return <Landing {...chrome} pieceSrc={pieceSrc} />;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Preview />
  </StrictMode>,
);
