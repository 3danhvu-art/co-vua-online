import { chessStatus } from '../i18n/chessStatus';
import { useLocale } from '../i18n/LocaleProvider';
import { type ReactNode, useId, type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { type Color, getStatus, playMove, replay } from 'shared';
import MoveCard from '../analysis/MoveCard';
import { EngineError, EvalBar } from '../analysis/parts';
import Review from '../analysis/Review';
import { type Book, loadBook as defaultLoadBook } from '../analysis/openings';
import { loadShowEval, saveShowEval } from '../analysis/settings';
import { useAnalysis } from '../analysis/useAnalysis';
import CoachBox from '../coach/CoachBox';
import CoachReport from '../coach/CoachReport';
import {
  buildCoachAdvice,
  buildHintText,
  COACH_MODES,
  type CoachMode,
  loadCoachMode,
  saveCoachMode,
} from '../coach/coach';
import { checkOpeningPrinciples } from '../coach/principles';
import { detectThreats } from '../coach/radar';
import { buildCoachReport } from '../coach/report';
import { sanitizeAndValidateFen } from '../editor/validateFen';
import { useClockLowSfx, useMoveSfx, useOutcomeSfx } from '../audio/chessSfx';
import { playSfx } from '../audio/soundManager';
import GameBoard from '../game/GameBoard';
import { guestBotStore } from '../game/guestStorage';
import ClassicMatch from '../ui/ClassicMatch';
import GuestResultDialog from '../ui/GuestResultDialog';
import PlayerResultIcons from '../ui/PlayerResultIcons';
import { outcomeFor } from '../ui/board-fx';
import { Icon, Panel } from '../ui/components';
import { pickBookMove } from './bookMove';
import { type Analysis, type Engine, type EngineMove, GUEST_ELO_LIMIT, LEVELS, type Level, loadStockfish } from './engine';
import { type BotMatch, loadBotMatch, saveBotMatch } from './storage';
import { tokenColor } from '../ui/token';
import {
  botTiming,
  tacticalBudgetMs,
  capBotGoCommand,
  NORMAL_BOT_MS,
  type ClockState,
  createInitialClock,
  formatClockMs,
  resolveTimeout,
  TIME_CONTROLS,
  type TimeControlId,
} from './timeControl';

type Props = {
  createEngine?: () => Engine;
  loadBook?: () => Promise<Book>;
  random?: () => number;
  thinkMs?: number;
  initialCoach?: CoachMode;
  initialFen?: string;
  moveEffects?: boolean;
  guest?: boolean;
  warmStart?: boolean;
  /** Thanh chọn chế độ (Cổ điển / Weird / HLV) hiện ở đầu màn cài đặt. */
  header?: ReactNode;
};

export default function BotGame({
  createEngine = loadStockfish,
  loadBook = defaultLoadBook,
  random = Math.random,
  thinkMs = NORMAL_BOT_MS,
  initialCoach,
  initialFen,
  moveEffects = false,
  guest = false,
  warmStart = createEngine === loadStockfish,
  header,
}: Props) {
  const checkedFen = !guest && initialFen ? sanitizeAndValidateFen(initialFen) : null;
  const customFen = checkedFen?.valid ? checkedFen.normalizedFen : undefined;
  const [match, setMatch] = useState<BotMatch | null>(() => {
    if (customFen) return null;
    const saved = loadBotMatch(guest ? guestBotStore : localStorage);
    if (guest && saved && (saved.fen || LEVELS[saved.level].elo > GUEST_ELO_LIMIT)) return null;
    return saved;
  });
  useEffect(() => saveBotMatch(guest ? guestBotStore : localStorage, match), [guest, match]);
  const botEngine = useRef<Engine | null>(null);
  const settingUp = !match;
  useEffect(() => {
    if (!warmStart || !settingUp) return;
    try {
      const engine = botEngine.current ??= createEngine();
      void engine.warmup?.().catch(() => { /* shown with Retry if a game is started */ });
    } catch { /* creating the worker will be retried when a game is started */ }
  }, [warmStart, settingUp, createEngine]);
  useEffect(() => () => { botEngine.current?.close(); botEngine.current = null; }, [createEngine]);


  const coachSession = !guest && initialCoach !== undefined && initialCoach !== 'off';

  if (!match) return <Setup random={random} initialFen={customFen} coachSession={coachSession} guest={guest} header={header} onStart={setMatch} />;
  return (
    <Playing
      match={match}
      createEngine={createEngine}
      engine={botEngine}
      warmStart={warmStart}
      loadBook={loadBook}
      random={random}
      thinkMs={thinkMs}
      initialCoach={initialCoach}
      coachSession={coachSession}
      guest={guest}
      moveEffects={moveEffects}
      onChange={(moves, clock) =>
        setMatch((prev) => (prev ? { ...prev, moves, ...(clock !== undefined ? { clock } : {}) } : prev))
      }
      onClockSync={(clock) => setMatch((prev) => (prev ? { ...prev, clock } : prev))}
      onNew={() => { botEngine.current?.close(); botEngine.current = null; setMatch(null); }}
    />
  );
}

const ELO_GROUPS: readonly { title: 'botGame.beginnerGroup' | 'botGame.clubGroup' | 'botGame.engineGroup'; keys: readonly Level[] }[] = [
  { title: 'botGame.beginnerGroup', keys: ['elo400', 'elo600', 'elo800', 'elo1000'] },
  { title: 'botGame.clubGroup', keys: ['elo1200', 'elo1500', 'elo1800', 'elo2200'] },
  { title: 'botGame.engineGroup', keys: ['elo2500', 'elo2800', 'elo3200', 'elo3600'] },
];

const GUEST_ELO_GROUPS = [
  ELO_GROUPS[0],
  { title: 'botGame.clubGroup', keys: ['elo1200', 'elo1400'] },
] as const;

function Setup({
  random,
  initialFen,
  coachSession,
  guest,
  header,
  onStart,
}: {
  random: () => number;
  initialFen?: string;
  coachSession: boolean;
  guest: boolean;
  header?: ReactNode;
  onStart: (match: BotMatch) => void;
}) {
  const { t } = useLocale();
  const [level, setLevel] = useState<Level>('elo800');
  const [side, setSide] = useState<Color | 'random'>('w');
  const [timeControl, setTimeControl] = useState<TimeControlId>('unlimited');
  const option = <T extends string>(value: T, current: T, label: string, set: (next: T) => void, detail?: number, fullLabel?: string) => (
    <button
      type="button"
      key={value}
      className={value === current ? 'wc-btn wc-choice primary' : 'wc-btn wc-choice'}
      aria-pressed={value === current}
      aria-label={detail !== undefined ? `${label} · ${detail}` : fullLabel}
      title={fullLabel}
      onClick={() => set(value)}
    >
      <span>{label}{detail !== undefined && <small className="wcc-option-elo">{detail}</small>}</span>
      {value === current && <span aria-hidden>✓</span>}
    </button>
  );
  const currentLevel = LEVELS[level];

  return (
    <section className="wcc-setup" aria-labelledby="bot-setup-title">
      <Panel className="wcc-setup-options">
        <header className="wcc-setup-header">
          <img className="px" src="/art/pieces/bn.png" alt="" width={48} height={48} />
          <h1 id="bot-setup-title">{t(coachSession ? 'playWithCoach' : header ? 'nav.playWithBot' : 'playTheComputer')}</h1>
        </header>
        {header}
        <form onSubmit={(event) => {
          event.preventDefault();
          playSfx('game-start');
          onStart({
            level,
            you: side === 'random' ? (random() < 0.5 ? 'w' : 'b') : side,
            moves: [],
            fen: initialFen,
            timeControl,
            clock: createInitialClock(timeControl),
          });
        }}>
          <div className="wcc-setup-fields">
            <fieldset>
              <legend>{t('difficultyElo')}</legend>
              <div className="wcc-elo-groups">
                {(guest ? GUEST_ELO_GROUPS : ELO_GROUPS).map((group) => (
                  <div className="wcc-elo-group" key={group.title} data-active={(group.keys as readonly Level[]).includes(level) || undefined}>
                    <span className="wcc-elo-group-title">{t(group.title)}</span>
                    <div className="wcc-options wcc-options-elo">
                      {group.keys.map((key) => (
                        <button
                          type="button"
                          key={key}
                          className={key === level ? 'wc-btn wc-choice wcc-elo-cell primary' : 'wc-btn wc-choice wcc-elo-cell'}
                          aria-pressed={key === level}
                          aria-label={`${t(LEVELS[key].label)} · ${LEVELS[key].elo}`}
                          onClick={() => setLevel(key)}
                        >
                          <strong>{LEVELS[key].elo}</strong>
                          <small>{t(LEVELS[key].label)}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="wcc-elo-current" aria-live="polite">
                <strong>{currentLevel.elo}</strong>
                <span><b>{t(currentLevel.label)}</b> {t(currentLevel.tagline)}</span>
              </div>
              {(level === 'elo3200' || level === 'elo3600') && (
                <p className="wcc-full-engine-note">
                  {t('botGame.fullEngineModeStockfishSearches')}
                </p>
              )}
            </fieldset>
            <fieldset>
              <legend>{t('side')}</legend>
              <div className="wcc-options">
                {option('w', side, t('white'), setSide)}
                {option('b', side, t('black'), setSide)}
                {option('random', side, t('random'), setSide)}
              </div>
            </fieldset>
            <fieldset>
              <legend>{t('timeControl')}</legend>
              <div className="wcc-options wcc-options-clock">
                {Object.values(TIME_CONTROLS).map(({ id, shortLabel, label }) =>
                  option(id, timeControl, shortLabel, setTimeControl, undefined, t(label)),
                )}
              </div>
              <p className="wc-hint">{t(TIME_CONTROLS[timeControl].tagline)}</p>
            </fieldset>
          </div>
          <button type="submit" className="wc-btn primary big" data-sfx="game-start">{t('start')}</button>
        </form>
      </Panel>
      <figure className="wcc-setup-preview" data-custom={!!initialFen || undefined}>
        <figcaption>
          <strong>{initialFen ? t('customPosition') : t('startingPosition')}</strong>
          <span>{side === 'random' ? t('yourSideIsChosenWhen') : t('youPlay0', side === 'w' ? t('white') : t('black'))}</span>
        </figcaption>
        <div className="wcc-board" inert>
          <GameBoard moves={[]} fen={initialFen} enabled={false} orientation={side === 'b' ? 'black' : 'white'} onMove={() => {}} />
        </div>
      </figure>
    </section>
  );
}

type PlayingProps = Required<Omit<Props, 'initialCoach' | 'initialFen' | 'header'>> & {
  initialCoach?: CoachMode;
  coachSession: boolean;
  engine: RefObject<Engine | null>;
  match: BotMatch;
  onChange: (moves: string[], clock?: ClockState | null) => void;
  onClockSync: (clock: ClockState) => void;
  onNew: () => void;
};

function Playing({
  match: { level, you, moves, fen, timeControl = 'unlimited', clock: initialClock = null },
  createEngine,
  engine,
  warmStart,
  loadBook,
  random,
  thinkMs,
  initialCoach,
  coachSession,
  guest,
  moveEffects,
  onChange,
  onClockSync,
  onNew,
}: PlayingProps) {
  const { t } = useLocale();
  const [engineReady, setEngineReady] = useState(!warmStart);
  const botInputAt = useRef<{ position: string; at: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const status = getStatus(moves, fen);
  const [displayClock, setDisplayClock] = useState<ClockState | null>(() => initialClock);
  const clockRef = useRef<ClockState | null>(displayClock);
  const lastTickRef = useRef<number>(Date.now());
  const lastSavedRef = useRef<number>(Date.now());
  const timeCfg = TIME_CONTROLS[timeControl];
  const timedOutSide: Color | null = displayClock
    ? displayClock.whiteMs <= 0
      ? 'w'
      : displayClock.blackMs <= 0
        ? 'b'
        : null
    : null;
  const timeoutOutcome = useMemo(
    () => !status.over && timedOutSide ? resolveTimeout(replay(moves, fen), timedOutSide) : null,
    [status.over, timedOutSide, moves, fen],
  );
  const isOver = status.over || timeoutOutcome !== null;
  const activeTurn: Color | null = status.over ? null : status.turn;
  const [evalPreference, setShowEval] = useState(() => !guest && loadShowEval(localStorage));
  const [coachMode, setCoachMode] = useState<CoachMode>(() => guest ? 'off' : (initialCoach ?? loadCoachMode(localStorage)));
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [reviewing, setReviewing] = useState(false);
  const botBook = useRef<Promise<Book | null> | null>(null);
  const position = moves.join(' ');
  const showEval = !guest && evalPreference;
  const showMoveEffects = !guest && moveEffects;
  const coaching = !guest && coachMode !== 'off';
  const botTurn = !isOver && activeTurn !== null && activeTurn !== you;
  // Only the independent judge can score the board. Give the bot the CPU on its turn.
  const analysis = useAnalysis(moves, !reviewing && (coaching || showEval), {
    createEngine, loadBook, fen, paused: botTurn || !engineReady || (!coaching && !moves.length),
    analyzeCurrent: coaching && !isOver, range: coaching ? 'game' : 'position',
  });
  const reviewed = coaching ? analysis.reviewed : analysis.reviewed.map((move) => move?.kind === 'book' ? move : undefined);
  const orientation = you === 'w' ? 'white' : 'black';
  const clockActive = Boolean(displayClock) && !isOver && activeTurn !== null && moves.length > 0 && engineReady && !reviewing && !failed;
  const myClockMs = displayClock ? (you === 'w' ? displayClock.whiteMs : displayClock.blackMs) : null;
  const timeoutSfx = timeoutOutcome
    ? timeoutOutcome.reason === 'insufficient'
      ? 'game-draw'
      : timeoutOutcome.winner === you
        ? 'game-win'
        : 'game-lose'
    : undefined;

  useMoveSfx(moves, { fen, perspectiveColor: you });
  useOutcomeSfx(timeoutOutcome, you, timeoutSfx);
  useClockLowSfx(myClockMs, clockActive && activeTurn === you);

  function applyMoveClock(mover: Color, hadElapsed: boolean): ClockState | null {
    const current = clockRef.current;
    if (!current) return null;
    const now = Date.now();
    const elapsed = hadElapsed ? Math.max(0, now - lastTickRef.current) : 0;
    lastTickRef.current = now;
    const key = mover === 'w' ? 'whiteMs' : 'blackMs';
    const remaining = Math.max(0, current[key] - elapsed);
    const next: ClockState = remaining === 0
      ? { ...current, [key]: 0 }
      : { ...current, [key]: remaining + timeCfg.incrementMs };
    clockRef.current = next;
    setDisplayClock(next);
    return next;
  }

  useEffect(() => {
    if (!clockActive || !activeTurn) return;
    lastTickRef.current = Date.now();
    const id = window.setInterval(() => {
      const prev = clockRef.current;
      if (!prev) return;
      const now = Date.now();
      const elapsed = Math.max(0, now - lastTickRef.current);
      lastTickRef.current = now;
      const next: ClockState = {
        whiteMs: activeTurn === 'w' ? Math.max(0, prev.whiteMs - elapsed) : prev.whiteMs,
        blackMs: activeTurn === 'b' ? Math.max(0, prev.blackMs - elapsed) : prev.blackMs,
      };
      clockRef.current = next;
      setDisplayClock(next);
      if (next.whiteMs === 0 || next.blackMs === 0 || now - lastSavedRef.current >= 1000) {
        lastSavedRef.current = now;
        onClockSync(next);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [clockActive, activeTurn, onClockSync]);

  useEffect(() => {
    if (fen || LEVELS[level].elo < 1000) return;
    botBook.current = Promise.resolve().then(loadBook).catch(() => null);
    return () => { botBook.current = null; };
  }, [level, fen, loadBook]);

  useEffect(() => {
    setHintLevel(0);
  }, [moves.length]);

  useEffect(() => {
    if (!warmStart || isOver || engineReady) return;
    let active = true;
    async function prepare() {
      const worker = engine.current ??= createEngine();
      if (worker.prepareBot) await worker.prepareBot(LEVELS[level]);
      else await worker.warmup?.();
    }
    void prepare().then(
      () => { if (active) setEngineReady(true); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [warmStart, isOver, engineReady, level, attempt, createEngine, engine]);

  useEffect(() => {
    if (!botTurn || !engineReady) return;
    const previousInput = botInputAt.current;
    botInputAt.current = null;
    const started = previousInput?.position === position ? previousInput.at : performance.now();
    const controller = new AbortController();
    const { signal } = controller;
    const chess = replay(moves, fen);
    const legal = chess.moves({ verbose: true });
    const first = legal[0];
    if (!first) return;
    const uciMoves = chess.history({ verbose: true }).map((m) => m.lan);
    const settings = LEVELS[level];
    const botColor = chess.turn();
    const botRemainingMs = clockRef.current
      ? (botColor === 'w' ? clockRef.current.whiteMs : clockRef.current.blackMs)
      : null;
    const go = capBotGoCommand(settings.go, botRemainingMs, tacticalBudgetMs(legal, chess.inCheck()));
    let quick = legal.length === 1;
    let fallback: EngineMove = { from: first.from, to: first.to, promotion: first.promotion as EngineMove['promotion'] };
    let bookTimer: number | undefined;
    let moveTimer: number | undefined;

    function onProgress(info: Analysis) {
      const pv = legal.find((m) => m.lan === info.best);
      if (!pv || signal.aborted) return;
      fallback = {
        from: pv.from, to: pv.to, promotion: pv.promotion as EngineMove['promotion'],
        score: info.score, depth: info.depth,
      };
    }

    async function think(): Promise<EngineMove> {
      if (quick) return fallback;
      if (botBook.current && moves.length < (settings.bookPlies ?? 6)) {
        // Cho cả lượt Trắng đầu tiên cơ hội dùng sách mà không đợi mạng quá lâu.
        const book = await Promise.race([
          botBook.current, new Promise<null>((done) => { bookTimer = window.setTimeout(() => done(null), 150); }),
        ]);
        window.clearTimeout(bookTimer);
        signal.throwIfAborted();
        const fromBook = pickBookMove(moves, book, settings, random);
        if (fromBook) {
          quick = true;
          return fromBook;
        }
      }
      engine.current ??= createEngine();
      return engine.current.bestMove(uciMoves, settings, fen, random, go, { signal, onProgress });
    }

    function commit(move: EngineMove) {
      if (signal.aborted) return;
      const nextClock = applyMoveClock(botColor, moves.length > 0);
      if (nextClock && (botColor === 'w' ? nextClock.whiteMs : nextClock.blackMs) <= 0) {
        onChange(moves, nextClock);
        return;
      }
      const next = playMove(moves, move.from, move.to, move.promotion, fen);
      if (!next) return setFailed(true);
      onChange(next, nextClock);
    }

    // Cả khởi động, tìm kiếm và độ trễ hiển thị đều nằm trong một hạn chót.
    const { deadlineMs } = botTiming(botRemainingMs);
    const elapsed = () => Math.max(0, performance.now() - started);
    moveTimer = window.setTimeout(() => {
      commit(fallback);
      controller.abort();
      engine.current?.close();
      engine.current = null;
      if (warmStart) setEngineReady(false);
    }, Math.max(0, deadlineMs - elapsed()));
    think().then(
      (move) => {
        if (signal.aborted) return;
        window.clearTimeout(moveTimer);
        const { minMs } = botTiming(botRemainingMs, quick);
        const wait = Math.min(thinkMs, minMs) - elapsed();
        if (wait > 0) moveTimer = window.setTimeout(() => commit(move), wait);
        else commit(move);
      },
      () => {
        if (signal.aborted) return;
        window.clearTimeout(moveTimer);
        setFailed(true);
      },
    );
    return () => {
      controller.abort();
      window.clearTimeout(moveTimer);
      window.clearTimeout(bookTimer);
      engine.current?.stop();
    };
  }, [position, botTurn, engineReady, level, attempt, fen, warmStart]);

  // Lùi về trước nước gần nhất của người chơi.
  const startsWith = fen?.split(' ')[1] === 'b' ? 'b' : 'w';
  const mine = (index: number) => (index % 2 === 0) === (you === startsWith);
  let undoTo = moves.length - 1;
  while (undoTo >= 0 && !mine(undoTo)) undoTo--;

  const matchId = useId();
  const result = status.over ? status : timeoutOutcome;
  const horrorficMatch = { key: matchId, winner: result?.winner };

  if (!guest && reviewing) {
    return (
      <Review horrorficMatch={horrorficMatch} moves={moves} fen={fen} orientation={orientation} createEngine={createEngine} loadBook={loadBook} onBack={() => setReviewing(false)} />
    );
  }

  function retry() {
    engine.current?.close();
    engine.current = null;
    setFailed(false);
    setEngineReady(!warmStart);
    setAttempt(attempt + 1);
  }

  const lastIndex = moves.length - 1;
  const summaryOnly = !coaching;
  const feedbackIndex = summaryOnly ? undoTo : lastIndex;
  const lastWasPlayer = lastIndex >= 0 && mine(lastIndex);
  const primaryAdvice =
    coachMode !== 'off' && lastIndex >= 0
      ? buildCoachAdvice(analysis.reviewed[lastIndex], lastWasPlayer, coachMode, t)
      : null;
  const coachAdvice =
    primaryAdvice ??
    (coachMode !== 'off' && !lastWasPlayer && undoTo >= 0
      ? buildCoachAdvice(analysis.reviewed[undoTo], true, coachMode, t)
      : null);

  const currentEval = coaching ? analysis.evals[moves.length] : undefined;
  const bestForPlayer = engineReady && !isOver && !botTurn ? currentEval?.best ?? null : null;
  const currentFen = replay(moves, fen).fen();
  const threat =
    coachMode !== 'off' && !isOver && !botTurn
      ? detectThreats(currentFen, you, t)
      : null;
  const principleTip =
    !fen && coachMode === 'full' && !isOver && !botTurn
      ? checkOpeningPrinciples(moves, you, t)
      : null;
  const coachReport =
    !fen && coachMode !== 'off' && isOver && moves.length > 0
      ? buildCoachReport(moves, analysis.reviewed, you, t, { fen, evals: analysis.evals })
      : null;
  const hintText =
    coachMode !== 'off' && hintLevel > 0 && bestForPlayer
      ? buildHintText(currentFen, bestForPlayer, hintLevel as 1 | 2, t)
      : null;
  const hintArrows =
    coachMode !== 'off' && hintLevel === 2 && bestForPlayer
      ? [{ startSquare: bestForPlayer.slice(0, 2), endSquare: bestForPlayer.slice(2, 4), color: tokenColor('--hint-arrow', '#4c9f50') }]
      : [];

  const timeoutLabel = timeoutOutcome
    ? timeoutOutcome.reason === 'insufficient'
      ? t('botTimedDraw')
      : timeoutOutcome.winner === you
        ? t('botTimedWin')
        : t('botTimedLoss')
    : null;

  const turnLabel = timeoutLabel
    ? timeoutLabel
    : status.over ? chessStatus(status, t)
      : failed ? t('engineError')
      : !engineReady ? `Stockfish · ${t('loading')}`
      : botTurn ? t('computerIsThinking')
        : status.check ? t('youAreInCheck') : t('yourTurn');

  function handlePlayerMove(nextMoves: string[]) {
    const nextClock = applyMoveClock(you, moves.length > 0);
    if (nextClock && (you === 'w' ? nextClock.whiteMs : nextClock.blackMs) <= 0) {
      onChange(moves, nextClock);
      return;
    }
    botInputAt.current = { position: nextMoves.join(' '), at: performance.now() };
    onChange(nextMoves, nextClock);
  }


  const renderPlayerBar = (color: Color) => {
    if (!displayClock && !result) return undefined;
    const isYou = color === you;
    const ms = (color === 'w' ? displayClock?.whiteMs : displayClock?.blackMs) ?? 0;
    const active = !isOver && activeTurn === color;
    const low = ms > 0 && ms <= 15_000;
    const label = isYou ? t('you') : `${t(LEVELS[level].label)} (${LEVELS[level].elo})`;
    return (
      <div className={`wcc-player${active ? ' active' : ''}`}>
        <span>
          <img className="px" src={`/art/pieces/${color}k.png`} alt="" width={32} height={32} />
          <b>{label}</b>
          <PlayerResultIcons color={color} result={result} />
        </span>
        {displayClock && <strong
          role="timer"
          aria-label={t(isYou ? 'yourClock' : 'computerClock')}
          className={low ? 'wcc-clock-low' : undefined}
        >
          {formatClockMs(ms)}
        </strong>}
      </div>
    );
  };

  const matchView = (
    <ClassicMatch
      title={t(coachSession ? 'playWithCoach' : 'playTheComputer')}
      status={turnLabel}
      loadingBoard={!engineReady && !failed && !isOver && moves.length === 0 && !fen}
      tone={isOver ? 'over' : botTurn || !engineReady ? 'waiting' : status.check ? 'check' : undefined}
      moves={moves}
      moveKinds={showEval ? reviewed.map((move) => move?.kind) : undefined}
      opponent={renderPlayerBar(you === 'w' ? 'b' : 'w')}
      player={renderPlayerBar(you)}
      evaluation={guest ? undefined : showEval ? (
        <EvalBar
          evals={analysis.meterEvals}
          step={moves.length}
          book={reviewed.at(-1)?.kind === 'book'}
          orientation={orientation}
          failed={analysis.failed || failed || (!coaching && !moves.length)}
        />
      ) : null}
      board={
        <GameBoard
          moves={moves} fen={fen} orientation={orientation} horrorficMatch={horrorficMatch} enabled={engineReady && !isOver && !botTurn}
          onMove={handlePlayerMove} arrows={hintArrows} result={outcomeFor(result, you)}
          lastMoveKind={showEval ? reviewed.at(-1)?.kind : undefined}
          celebrateLastMove={showMoveEffects && lastWasPlayer && reviewed.at(-1)?.kind === 'brilliant'}
        />
      }
      defaultTab={coachSession ? 'coach' : 'controls'}
      extraTabs={guest ? undefined : [{
        id: 'coach',
        label: t('coach'),
        shortLabel: t('coachTab'),
        content: (
          <div className="wccoach-sidebar">
            <label className="wccoach-mode-row">
              {t('coachModeLabel')}
              <select className="wc-select"
                value={coachMode}
                onChange={(e) => {
                  const next = e.target.value as CoachMode;
                  setCoachMode(next);
                  saveCoachMode(localStorage, next);
                }}
              >
                {(Object.keys(COACH_MODES) as CoachMode[]).map((m) => (
                  <option key={m} value={m}>{t(COACH_MODES[m].label)}</option>
                ))}
              </select>
            </label>
            {coachMode !== 'off' && (
              <CoachBox
                advice={coachAdvice}
                threat={threat}
                principleTip={principleTip}
                hintText={hintText}
                hintLevel={hintLevel}
                canHint={!isOver && !botTurn && !!bestForPlayer}
                canUndo={undoTo >= 0 && timeoutOutcome === null}
                thinking={analysis.progress.done < analysis.progress.total && !analysis.failed}
                onHint={() => setHintLevel((h) => (h < 2 ? ((h + 1) as 1 | 2) : 2))}
                onRetryMove={() => {
                  setFailed(false);
                  lastTickRef.current = Date.now();
                  onChange(moves.slice(0, undoTo), clockRef.current);
                }}
              />
            )}
            {coachReport && (
              <CoachReport
                report={coachReport}
                analyzing={analysis.progress.done < analysis.progress.total && !analysis.failed}
              />
            )}
          </div>
        ),
      }]}
      controls={
        <>
          <p>
            {t('level')} <strong>{t(LEVELS[level].label)} ({LEVELS[level].elo} Elo)</strong> {t('youPlay')} {you === 'w' ? t('white') : t('black')}
            {timeControl !== 'unlimited' && ` · ${timeCfg.shortLabel}`}
          </p>
          {failed && (
            <p className="notice" role="alert">
              {t('couldNotLoadTheChess')} <button className="wc-btn" onClick={retry}>{t('tryAgain')}</button>
            </p>
          )}
          <div className="wcc-actions">
            <button
              className="wc-btn"
              disabled={undoTo < 0 || timeoutOutcome !== null}
              onClick={() => {
                setFailed(false);
                lastTickRef.current = Date.now();
                onChange(moves.slice(0, undoTo), clockRef.current);
              }}
            >
              <Icon name="undo" />{t('undo')}
            </button>
            <button className="wc-btn" onClick={() => (!moves.length || isOver || window.confirm(t('abandonTheCurrentGame'))) && onNew()}>
              <Icon name="plus" />{t('newGame')}
            </button>
          </div>
          {!guest && (
            <label className="wcc-eval">
              <input type="checkbox" checked={showEval} onChange={(e) => {
                setShowEval(e.target.checked);
                saveShowEval(localStorage, e.target.checked);
              }} />
              {t('showEvaluation')}
            </label>
          )}
          {(coaching || showEval) && analysis.failed && <EngineError onRetry={analysis.retry} />}
          {showEval && feedbackIndex >= 0 && (coaching || reviewed[feedbackIndex]) && (
            <div className="wcc-eval-feedback">
              <MoveCard
                san={moves[feedbackIndex]}
                reviewed={reviewed[feedbackIndex]}
                failed={analysis.failed}
                summaryOnly={summaryOnly}
              />
            </div>
          )}
          {!guest && isOver && <button className="wc-btn primary" onClick={() => setReviewing(true)}>{t('analyzeGame')}</button>}
          <p className="credit">
            {t('chessEngine')} <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noreferrer">Stockfish.js</a>,{' '}
            <a href={`${import.meta.env.BASE_URL}stockfish/Copying.txt`} target="_blank" rel="noreferrer">GPLv3</a>
          </p>
        </>
      }
    />
  );

  return (
    <>
      {matchView}
      {guest && isOver && <GuestResultDialog mode="bot" result={turnLabel} />}
    </>
  );
}
