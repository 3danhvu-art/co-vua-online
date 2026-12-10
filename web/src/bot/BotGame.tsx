import { useEffect, useRef, useState } from 'react';
import { type Color, getStatus, playMove, replay, statusText } from 'shared';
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
import GameBoard from '../GameBoard';
import ClassicMatch from '../ui/ClassicMatch';
import { Icon, Panel } from '../ui/components';
import { pickBookMove } from './bookMove';
import { type Engine, LEVELS, type Level, loadStockfish } from './engine';
import { type BotMatch, loadBotMatch, saveBotMatch } from './storage';

/** Máy trả lời quá nhanh thì khó theo dõi. */
const MIN_THINK_MS = 400;

type Props = {
  createEngine?: () => Engine;
  loadBook?: () => Promise<Book>;
  random?: () => number;
  thinkMs?: number;
  initialCoach?: CoachMode;
  initialFen?: string;
};

export default function BotGame({
  createEngine = loadStockfish,
  loadBook = defaultLoadBook,
  random = Math.random,
  thinkMs = MIN_THINK_MS,
  initialCoach,
  initialFen,
}: Props) {
  const checkedFen = initialFen ? sanitizeAndValidateFen(initialFen) : null;
  const customFen = checkedFen?.valid ? checkedFen.normalizedFen : undefined;

  const [match, setMatch] = useState<BotMatch | null>(() =>
    customFen ? null : loadBotMatch(localStorage),
  );
  useEffect(() => saveBotMatch(localStorage, match), [match]);

  if (!match) return <Setup random={random} initialFen={customFen} onStart={setMatch} />;
  return (
    <Playing
      match={match}
      createEngine={createEngine}
      loadBook={loadBook}
      random={random}
      thinkMs={thinkMs}
      initialCoach={initialCoach}
      onChange={(moves) => setMatch({ ...match, moves })}
      onNew={() => setMatch(null)}
    />
  );
}

function Setup({
  random,
  initialFen,
  onStart,
}: {
  random: () => number;
  initialFen?: string;
  onStart: (match: BotMatch) => void;
}) {
  const [level, setLevel] = useState<Level>('elo800');
  const [side, setSide] = useState<Color | 'random'>('w');
  const option = <T extends string>(value: T, current: T, label: string, set: (next: T) => void) => (
    <button
      type="button"
      key={value}
      className={value === current ? 'wc-btn primary' : 'wc-btn'}
      aria-pressed={value === current}
      onClick={() => set(value)}
    >
      {label}{value === current && <span aria-hidden>✓</span>}
    </button>
  );
  const currentLevel = LEVELS[level];

  return (
    <section className="wcc-setup" aria-labelledby="bot-setup-title">
      <Panel className="wcc-setup-options">
        <header className="wcc-setup-header">
          <img className="px" src="/art/pieces/bn.png" alt="" width={48} height={48} />
          <h1 id="bot-setup-title">Chơi với máy</h1>
        </header>
        <form onSubmit={(event) => {
          event.preventDefault();
          onStart({
            level,
            you: side === 'random' ? (random() < 0.5 ? 'w' : 'b') : side,
            moves: [],
            fen: initialFen,
          });
        }}>
          <fieldset>
            <legend>Mức độ (Elo)</legend>
            <div className="wcc-options">
              {(Object.keys(LEVELS) as Level[]).map((key) =>
                option(key, level, `${LEVELS[key].label} · ${LEVELS[key].elo}`, setLevel),
              )}
            </div>
            <p className="wc-hint">{currentLevel.label} ({currentLevel.elo} Elo): {currentLevel.tagline}</p>
          </fieldset>
          <fieldset>
            <legend>Màu quân</legend>
            <div className="wcc-options">
              {option('w', side, 'Trắng', setSide)}
              {option('b', side, 'Đen', setSide)}
              {option('random', side, 'Ngẫu nhiên', setSide)}
            </div>
          </fieldset>
          <button type="submit" className="wc-btn primary big">Bắt đầu</button>
        </form>
      </Panel>
      <figure className="wcc-setup-preview">
        <figcaption>
          <strong>{initialFen ? 'Thế cờ tùy chỉnh' : 'Bàn cờ xuất phát'}</strong>
          <span>{side === 'random' ? 'Màu quân được chọn khi bắt đầu' : `Bạn cầm quân ${side === 'w' ? 'Trắng' : 'Đen'}`}</span>
        </figcaption>
        <div className="wcc-board" inert>
          <GameBoard moves={[]} fen={initialFen} enabled={false} orientation={side === 'b' ? 'black' : 'white'} onMove={() => {}} />
        </div>
      </figure>
    </section>
  );
}

type PlayingProps = Required<Omit<Props, 'initialCoach' | 'initialFen'>> & {
  initialCoach?: CoachMode;
  match: BotMatch;
  onChange: (moves: string[]) => void;
  onNew: () => void;
};

function Playing({ match: { level, you, moves, fen }, createEngine, loadBook, random, thinkMs, initialCoach, onChange, onNew }: PlayingProps) {
  const engine = useRef<Engine | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const status = getStatus(moves, fen);
  const [showEval, setShowEval] = useState(() => loadShowEval(localStorage));
  const [coachMode, setCoachMode] = useState<CoachMode>(() => initialCoach ?? loadCoachMode(localStorage));
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [reviewing, setReviewing] = useState(false);
  const [botBook, setBotBook] = useState<Book | null>(null);
  const analysisEnabled = !fen && (showEval || coachMode !== 'off') && !reviewing;
  const analysis = useAnalysis(moves, analysisEnabled, { createEngine, loadBook });
  const orientation = you === 'w' ? 'white' : 'black';
  const botTurn = !status.over && status.turn !== you;

  useEffect(() => {
    if (fen || LEVELS[level].elo < 1000 || botBook) return;
    let alive = true;
    try {
      loadBook().then(
        (b) => alive && setBotBook(b),
        () => alive && setBotBook(new Map()),
      );
    } catch {
      setBotBook(new Map());
    }
    return () => {
      alive = false;
    };
  }, [level, botBook, loadBook]);

  useEffect(() => {
    setHintLevel(0);
  }, [moves.length]);

  useEffect(
    () => () => {
      engine.current?.close();
      engine.current = null;
    },
    [],
  );

  useEffect(() => {
    if (!botTurn) return;
    // Đi lại hoặc ván mới trong lúc máy nghĩ: bỏ câu trả lời cũ.
    let current = true;
    const uciMoves = replay(moves, fen).history({ verbose: true }).map((m) => m.lan);
    const settings = LEVELS[level];
    const think = async () => {
      const fromBook = fen ? null : pickBookMove(moves, botBook, settings, random);
      if (fromBook) return fromBook;
      engine.current ??= createEngine();
      return engine.current.bestMove(uciMoves, settings, fen, random);
    };
    const pause = new Promise((done) => setTimeout(done, thinkMs));
    Promise.all([think(), pause]).then(
      ([move]) => {
        if (!current) return;
        const next = playMove(moves, move.from, move.to, move.promotion, fen);
        if (next) onChange(next);
        else setFailed(true);
      },
      () => current && setFailed(true),
    );
    return () => {
      current = false;
      engine.current?.stop();
    };
  }, [moves.join(' '), botTurn, level, attempt, fen]);

  // Lùi về trước nước gần nhất của người chơi.
  const mine = (index: number) => (index % 2 === 0) === (you === 'w');
  let undoTo = moves.length - 1;
  while (undoTo >= 0 && !mine(undoTo)) undoTo--;

  if (reviewing) {
    return (
      <Review moves={moves} orientation={orientation} createEngine={createEngine} loadBook={loadBook} onBack={() => setReviewing(false)} />
    );
  }

  function retry() {
    engine.current?.close();
    engine.current = null;
    setFailed(false);
    setAttempt(attempt + 1);
  }

  const lastIndex = moves.length - 1;
  const lastWasPlayer = lastIndex >= 0 && mine(lastIndex);
  const primaryAdvice =
    coachMode !== 'off' && lastIndex >= 0
      ? buildCoachAdvice(moves[lastIndex], analysis.reviewed[lastIndex], lastWasPlayer, coachMode)
      : null;
  const coachAdvice =
    primaryAdvice ??
    (coachMode !== 'off' && !lastWasPlayer && undoTo >= 0
      ? buildCoachAdvice(moves[undoTo], analysis.reviewed[undoTo], true, coachMode)
      : null);

  const currentEval = analysis.evals[moves.length];
  const bestForPlayer = !status.over && !botTurn ? currentEval?.best ?? null : null;
  const currentFen = replay(moves, fen).fen();
  const threat =
    coachMode !== 'off' && !status.over && !botTurn
      ? detectThreats(currentFen, you)
      : null;
  const principleTip =
    !fen && coachMode === 'full' && !status.over && !botTurn
      ? checkOpeningPrinciples(moves, you)
      : null;
  const coachReport =
    !fen && coachMode !== 'off' && status.over && moves.length > 0
      ? buildCoachReport(moves, analysis.reviewed, you)
      : null;
  const hintText =
    hintLevel > 0 && bestForPlayer
      ? buildHintText(currentFen, bestForPlayer, hintLevel as 1 | 2)
      : null;
  const hintArrows =
    hintLevel === 2 && bestForPlayer
      ? [{ startSquare: bestForPlayer.slice(0, 2), endSquare: bestForPlayer.slice(2, 4), color: '#4c9f50' }]
      : [];

  const turnLabel = status.over ? statusText(status)
    : botTurn ? (failed ? 'Máy cờ gặp lỗi' : 'Máy đang nghĩ…')
      : status.check ? 'Bạn đang bị chiếu' : 'Đến lượt bạn';

  return (
    <ClassicMatch
      title="Chơi với máy"
      status={turnLabel}
      tone={status.over ? 'over' : botTurn ? 'waiting' : status.check ? 'check' : undefined}
      moves={moves}
      moveKinds={showEval ? analysis.reviewed.map((move) => move?.kind) : undefined}
      evaluation={showEval ? <EvalBar evals={analysis.evals} step={moves.length} orientation={orientation} failed={analysis.failed} /> : null}
      board={<GameBoard moves={moves} fen={fen} orientation={orientation} enabled={!status.over && !botTurn} onMove={onChange} arrows={hintArrows} lastMoveKind={showEval ? analysis.reviewed.at(-1)?.kind : undefined} />}
      controls={
        <>
          <p>Mức <strong>{LEVELS[level].label} ({LEVELS[level].elo} Elo)</strong> · Bạn cầm {you === 'w' ? 'Trắng' : 'Đen'}</p>
          {failed && (
            <p className="notice" role="alert">
              Không tải được máy cờ. <button className="wc-btn" onClick={retry}>Thử lại</button>
            </p>
          )}
          <div className="wcc-actions">
            <button
              className="wc-btn"
              disabled={undoTo < 0}
              onClick={() => {
                setFailed(false);
                onChange(moves.slice(0, undoTo));
              }}
            >
              <Icon name="undo" />Đi lại
            </button>
            <button className="wc-btn" onClick={() => (!moves.length || status.over || window.confirm('Bỏ ván đang chơi?')) && onNew()}>
              <Icon name="plus" />Ván mới
            </button>
          </div>
          <label className="wcc-eval">
            <input type="checkbox" checked={showEval} onChange={(e) => {
              setShowEval(e.target.checked);
              saveShowEval(localStorage, e.target.checked);
            }} />
            Hiện đánh giá
          </label>
          <label className="wccoach-mode-row">
            Huấn luyện viên
            <select
              value={coachMode}
              onChange={(e) => {
                const next = e.target.value as CoachMode;
                setCoachMode(next);
                saveCoachMode(localStorage, next);
              }}
            >
              {(Object.keys(COACH_MODES) as CoachMode[]).map((m) => (
                <option key={m} value={m}>{COACH_MODES[m].label}</option>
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
              canHint={!status.over && !botTurn && !!bestForPlayer}
              canUndo={undoTo >= 0}
              thinking={analysis.progress.done < analysis.progress.total && !analysis.failed}
              onHint={() => setHintLevel((h) => (h < 2 ? ((h + 1) as 1 | 2) : 2))}
              onRetryMove={() => {
                setFailed(false);
                onChange(moves.slice(0, undoTo));
              }}
            />
          )}
          {coachReport && (
            <CoachReport
              report={coachReport}
              analyzing={analysis.progress.done < analysis.progress.total && !analysis.failed}
            />
          )}
          {analysisEnabled && analysis.failed && <EngineError onRetry={analysis.retry} />}
          {showEval && moves.length > 0 && (
            <div className="wcc-eval-feedback">
              <MoveCard san={moves.at(-1)} reviewed={analysis.reviewed.at(-1)} failed={analysis.failed} />
            </div>
          )}
          {status.over && !fen && <button className="wc-btn primary" onClick={() => setReviewing(true)}>Phân tích ván</button>}
          <p className="credit">
            Máy cờ: <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noreferrer">Stockfish.js</a>,{' '}
            <a href={`${import.meta.env.BASE_URL}stockfish/Copying.txt`} target="_blank" rel="noreferrer">GPLv3</a>
          </p>
        </>
      }
    />
  );
}
