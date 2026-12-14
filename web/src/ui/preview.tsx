import { type LocalizedText, type Translate, localize } from '../i18n/locale';
import type { MessageKey } from '../i18n/messages/vi';
import { LocaleProvider, useLocale } from '../i18n/LocaleProvider';
/**
 * Dev-only preview of the WeirdChess site: http://localhost:5173/src/ui/preview.html
 * Routes: #/ (landing), #/login, #/menu, #/match, #/settings.
 * The match is a playable sample: chess.js for legal moves, a random reply, and one scripted Weird rule (Shield).
 */
import './theme.css';
import { Chess, type Square } from 'chess.js';
import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Link, useLocation, useNavigate } from 'react-router';
import { useSettings } from '../app/settings';
import Shell from '../app/Shell';
import { fakeSupabase } from '../shop/fakeSupabase';
import ShopPage from '../shop/ShopPage';
import { WalletProvider } from '../shop/WalletContext';
import type { Effect, FloatText, MoveFx } from './board';
import { PixelDialog } from './components';
import { type AbilityCode, type CardCode, ENERGY, type PieceCode, pieceKind } from './game-data';
import MatchScreen, { type HandCard, type LogEntry } from './match';
import { Landing, Login, Menu, type Settings, SettingsPage } from './pages';
import SetupPage from './SetupPage';
import { SkinProvider } from './SkinProvider';
import { useTheme } from './theme';

// AI 3's final art (web/public/art, approved 2026-12-09).
const pieceSrc = (code: PieceCode) => `/art/pieces/${code}.png`;
const cardArt = { stun: '/art/cards/freeze.png', back: '/art/cards/back.png' };

/* ---------- Sample match ---------- */
const START = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 9';
const START_ABILITIES: Record<string, AbilityCode[]> = {
  e5: ['shield'], f3: ['jump', 'shield'], a2: ['fear'], b2: ['boom'], c4: ['jump'], h2: ['fear'],
  d7: ['jump', 'boom'], h7: ['fear'], f6: ['shield'], a7: ['boom'],
};
const LAVA = ['b3', 'g6'];
const DECK: CardCode[] = ['stun', 'stun', 'supply', 'supply', 'supply', 'expose', 'expose', 'cleanse', 'cleanse', 'cleanse'];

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

type Result = { tone: 'win' | 'lose' | 'info'; title: MessageKey; text: LocalizedText; elo: number };
type DemoLogEntry = Omit<LogEntry, 'text'> & { text: (t: Translate) => LogEntry['text'] };

function SampleMatch({ theme, toggle, settings, onRematch }: { theme: 'dark' | 'light'; toggle: () => void; settings: Settings; onRematch: () => void }) {
  const { t } = useLocale();
  const chess = useRef(new Chess(START));
  const [fen, setFen] = useState(START);
  const [selected, setSelected] = useState<string | null>('f3');
  const [last, setLast] = useState<{ from: string; to: string } | null>({ from: 'g8', to: 'f6' });
  const [fx, setFx] = useState<MoveFx | null>(null);
  const [abilities, setAbilities] = useState(START_ABILITIES);
  const [usedBlock, setUsedBlock] = useState<string[]>([]);
  const [frozen, setFrozen] = useState<string | null>('c6');
  const [energy, setEnergy] = useState({ points: 2.5, received: 2 });
  const [hand, setHand] = useState<CardCode[]>(['supply', 'stun', 'expose']);
  const [card, setCard] = useState<number | null>(null);
  const [clocks, setClocks] = useState({ w: 331, b: 252 });
  const [log, setLog] = useState<DemoLogEntry[]>([
    { turn: 8, side: 'w', kind: 'card', text: (t) => <>{t('preview.uses')} <em>{t('freeze')}</em> {t('preview.onTheKnightAtC6')}</> },
    { turn: 8, side: 'w', kind: 'weather', text: (t) => <>{t('preview.comingUp')} <em>{t('lava')}</em>{t('preview.b3AndG6WillCrack')}</> },
    { turn: 9, side: 'b', kind: 'move', text: (t) => t('preview.knightG8F6') },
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
    location.search.includes('demo=win') ? { tone: 'win', title: 'preview.victory', text: 'preview.checkmateOnMove31The', elo: 14 } : null);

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

  const push = (e: DemoLogEntry) => setLog((l) => [...l, e]);

  const play = useCallback((from: string, to: string) => {
    const c = chess.current;
    const side = c.turn();
    const attacker = c.get(from as Square);
    if (!attacker) return;
    const victim = c.get(to as Square);
    // Weird demo: Shield cancels the capture once and passes the turn.
    if (victim && abilities[to]?.includes('shield') && !usedBlock.includes(to)) {
      const parts = c.fen().split(' ');
      parts[1] = side === 'w' ? 'b' : 'w';
      parts[3] = '-';
      if (side === 'b') parts[5] = String(Number(parts[5]) + 1);
      c.load(parts.join(' '));
      setUsedBlock((u) => [...u, to]);
      setFx({ id: id.current++, from: to, to, capture: true, check: null });
      float(to, 'Shield!', 'info');
      push({ turn: moveNumber, side: victim.color, kind: 'ability', text: (t) => <>{pieceKind(`${victim.color}${victim.type}` as PieceCode, t)} {to} {t('preview.uses')} <em>Shield</em>: {pieceKind(`${side}${attacker.type}` as PieceCode, t)} {from} {t('preview.cannotCaptureTheAttackerLoses')}</> });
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
      float(to, t('preview.energyGain', num(ENERGY[move.captured])), 'good');
    }
    if (side === 'b' && frozen) setFrozen(null);
    const king = kingInCheck(c);
    setFx({ id: id.current++, from, to, capture: !!move.captured, check: king });
    if (king) setTimeout(() => float(king, c.isCheckmate() ? t('checkmate') : t('preview.check'), 'bad'), 250);
    if (c.isGameOver()) {
      setTimeout(() => setResult(
        c.isCheckmate()
          ? side === 'w'
            ? { tone: 'win', title: 'preview.victory', text: ['preview.checkmateOnMove0', c.moveNumber()], elo: 14 }
            : { tone: 'lose', title: 'youLose', text: ['preview.checkmatedOnMove0', c.moveNumber()], elo: -12 }
          : { tone: 'info', title: 'draw', text: 'preview.thereAreNoLegalMoves', elo: 0 },
      ), 900);
    }
    setLast({ from, to });
    const givesCheck = c.inCheck();
    push({
      turn: moveNumber, side, kind: move.captured ? 'capture' : 'move',
      text: (t) => move.captured
        ? t('preview.capture', pieceKind(`${side}${move.piece}` as PieceCode, t), from, pieceKind(`${side === 'w' ? 'b' : 'w'}${move.captured}` as PieceCode, t), to, givesCheck ? t('preview.check2') : '')
        : `${pieceKind(`${side}${move.piece}` as PieceCode, t)} ${from} → ${to}${givesCheck ? t('preview.check2') : ''}`,
    });
    setSelected(null);
    setCard(null);
    setFen(c.fen());
  }, [abilities, usedBlock, moveNumber, frozen, t]);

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
  }, [turn, fen, play, frozen]);

  function onSquare(sq: string) {
    if (turn !== 'w') return;
    if (selected && (targets.includes(sq) || captures.includes(sq))) return play(selected, sq);
    const p = pieces[sq];
    setSelected(p && p[0] === 'w' && sq !== selected ? sq : null);
  }

  const effects: Record<string, Effect> = Object.fromEntries(LAVA.map((s) => [s, 'lava' as Effect]));
  if (frozen && pieces[frozen]) effects[frozen] = 'ice';
  const handCards: HandCard[] = hand.map((code) => ({ code, playable: !check || code === 'supply' }));
  const piece = selected && pieces[selected]
    ? { code: pieces[selected], square: selected, abilities: abilities[selected] ?? [], status: usedBlock.includes(selected) ? [t('preview.blockHasBeenUsedThis')] : undefined }
    : null;

  function resign() {
    setConfirmResign(false);
    setResult({ tone: 'lose', title: 'preview.youResigned', text: ['preview.theGameEndedOnMove', moveNumber], elo: -12 });
  }

  return (
    <>
    <MatchScreen
      theme={theme}
      onToggleTheme={toggle}
      mode={t('preview.weirdRanked10Minutes')}
      moveNumber={moveNumber}
      turn={turn}
      you="w"
      check={check}
      opponent={{ name: t('preview.blackKing'), rating: 1482, clock: clock(clocks.b), active: turn === 'b', hand: 2, deck: DECK }}
      player={{ name: t('you'), rating: 1510, clock: clock(clocks.w), active: turn === 'w', lowTime: clocks.w < 60 }}
      energy={energy}
      hand={handCards}
      selectedCard={card}
      onCard={(i) => setCard(card === i ? null : i)}
      cardArt={cardArt}
      skill={{ code: 'boots', state: 'locked' }}
      onSkill={() => {}}
      weather={{ turn: moveNumber, slots: [{ code: 'lava', warn: 8, from: 9, to: 11 }, { code: 'ice', warn: 16, from: 17, to: 19 }] }}
      piece={piece}
      pieceSrc={pieceSrc}
      log={log.map((entry) => ({ ...entry, text: entry.text(t) }))}
      onDraw={() => {
        push({ turn: moveNumber, side: 'w', kind: 'move', text: (t) => t('preview.offersADraw') });
        setTimeout(() => push({ turn: moveNumber, side: 'b', kind: 'move', text: (t) => t('preview.declinesTheDraw') }), 1200);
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
        label: t('preview.chessboardUseTheArrowKeys'),
      }}
    />
    <PixelDialog
      open={confirmResign}
      tone="danger"
      title={t('onlineGame.resign')}
      onClose={() => setConfirmResign(false)}
      actions={
        <>
          <button className="wc-btn" onClick={() => setConfirmResign(false)} data-autofocus>{t('keepPlaying')}</button>
          <button className="wc-btn danger" onClick={resign}>{t('resign')}</button>
        </>
      }
    >
      <p>{t('preview.resigningCountsAsALoss')}</p>
    </PixelDialog>
    <PixelDialog
      open={!!result}
      tone={result?.tone}
      kicker={t('preview.gameOver')}
      title={result ? t(result.title) : undefined}
      onClose={() => setResult(null)}
      actions={
        <>
          <Link className="wc-btn" to="/menu">{t('backToMenu')}</Link>
          <button className="wc-btn primary" onClick={onRematch} data-autofocus>{t('preview.rematch')}</button>
        </>
      }
    >
      <p>{result && localize(t, result.text)}</p>
      {result && (
        <p className={`wc-elo ${result.elo > 0 ? 'up' : result.elo < 0 ? 'down' : ''}`}>
          Elo Weird <b>{1510 + result.elo}</b> <span>{result.elo > 0 ? `+${result.elo}` : result.elo || '±0'}</span>
        </p>
      )}
    </PixelDialog>
    </>
  );
}

const DEMO_CLIENT = fakeSupabase({
  profiles: [{ id: 'demo', equipped_skin: 'default' }],
  wallets: [{ user_id: 'demo', balance: 18500 }],
  user_skins: [{ user_id: 'demo', skin_id: 'sakura-blossom' }],
  skins: [
    { id: 'default', base_theme: null, price_wp: null, source: 'default', rarity: 'common', active: true, sort: 0 },
    { id: 'sakura-blossom', base_theme: 'light', price_wp: 3000, source: 'shop', rarity: 'rare', active: true, sort: 10 },
    { id: 'royal-crimson', base_theme: 'dark', price_wp: 8000, source: 'shop', rarity: 'epic', active: true, sort: 20 },
    { id: 'pet-board', base_theme: 'light', price_wp: 5000, source: 'shop', rarity: 'rare', active: true, sort: 30 },
    { id: 'sun-moon-goddess', base_theme: 'dark', price_wp: 15000, source: 'shop', rarity: 'legendary', active: true, sort: 50 },
  ],
  wpoint_ledger: [
    { id: 3, user_id: 'demo', delta: -3000, balance_after: 18500, reason: 'purchase', ref: 'sakura-blossom', created_at: '2026-12-13T08:30:00Z' },
    { id: 2, user_id: 'demo', delta: 450, balance_after: 21500, reason: 'game_result', ref: 'match-92', created_at: '2026-12-12T19:10:00Z' },
    { id: 1, user_id: 'demo', delta: 300, balance_after: 21050, reason: 'game_result', ref: 'match-91', created_at: '2026-12-12T18:20:00Z' },
  ],
}).client;

/* ---------- App ---------- */
// Each route mounts fresh inside .wc-route, which plays the page-enter animation.
function Preview() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return <div className="wc-route" key={pathname}><Pages /></div>;
}

function Pages() {
  const { t } = useLocale();
  const route = useLocation().pathname;
  const navigate = useNavigate();
  const { theme, choice, choose, toggle } = useTheme();
  const [settings, setSettings] = useSettings();
  const [searching, setSearching] = useState<number | null>(null);
  const [authError, setAuthError] = useState<'incorrectEmailOrPassword' | null>(null);
  const [matchKey, setMatchKey] = useState(0);

  useEffect(() => {
    if (searching === null) return;
    const t = setTimeout(() => (searching >= 4 ? (setSearching(null), navigate('/match')) : setSearching(searching + 1)), 1000);
    return () => clearTimeout(t);
  }, [searching]);

  const chrome = { theme, onToggleTheme: toggle };
  switch (route) {
    case '/login':
      return (
        <Login
          {...chrome}
          pieceSrc={pieceSrc}
          error={authError && t(authError)}
          onSubmit={({ password }) => {
            if (password.length < 8) return setAuthError('incorrectEmailOrPassword');
            setAuthError(null);
            navigate('/menu');
          }}
        />
      );
    case '/menu':
      return (
        <Menu
          {...chrome}
          profile={{ name: 'kimngan', ratingWeird: 1450, ratingClassic: 1388 }}
          weirdRanked
          searching={searching}
          onSearch={() => setSearching(0)}
          onCancel={() => setSearching(null)}
          connected
        />
      );
    case '/shop':
      return <Shell {...chrome} back="/menu"><ShopPage /></Shell>;
    case '/setup':
      return <Shell {...chrome} back="/menu"><SetupPage /></Shell>;
    case '/match':
      return <SampleMatch key={matchKey} theme={theme} toggle={toggle} settings={settings} onRematch={() => setMatchKey((k) => k + 1)} />;
    case '/settings':
      return (
        <SettingsPage
          {...chrome}
          themeChoice={choice}
          onTheme={choose}
          settings={settings}
          onChange={setSettings}
          backTo="/menu"
          name="kimngan"
          onSignOut={() => navigate('/')}
        />
      );
    default:
      return <Landing {...chrome} pieceSrc={pieceSrc} />;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <LocaleProvider>
        <SkinProvider>
          <WalletProvider client={DEMO_CLIENT} userId="demo">
            <Preview />
          </WalletProvider>
        </SkinProvider>
      </LocaleProvider>
    </HashRouter>
  </StrictMode>,
);
