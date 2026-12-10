import { chessStatus } from '../i18n/chessStatus';
import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useRef, useState } from 'react';
import { type Color, getStatus, playMove, replay } from 'shared';
import MoveCard from '../analysis/MoveCard';
import { EngineError, EvalBar } from '../analysis/parts';
import Review from '../analysis/Review';
import type { Book } from '../analysis/openings';
import { loadShowEval, saveShowEval } from '../analysis/settings';
import { useAnalysis } from '../analysis/useAnalysis';
import GameBoard from '../GameBoard';
import ClassicMatch from '../ui/ClassicMatch';
import { Icon, Panel } from '../ui/components';
import { type Engine, type EngineMove, LEVELS, type Level, loadStockfish } from './engine';
import { type BotMatch, loadBotMatch, saveBotMatch } from './storage';

/** Máy trả lời quá nhanh thì khó theo dõi. */
const MIN_THINK_MS = 400;

type Props = { createEngine?: () => Engine; loadBook?: () => Promise<Book>; random?: () => number; thinkMs?: number };

export default function BotGame({ createEngine = loadStockfish, loadBook, random = Math.random, thinkMs = MIN_THINK_MS }: Props) {
  const [match, setMatch] = useState<BotMatch | null>(() => loadBotMatch(localStorage));
  useEffect(() => saveBotMatch(localStorage, match), [match]);

  if (!match) return <Setup random={random} onStart={setMatch} />;
  return (
    <Playing
      match={match}
      createEngine={createEngine}
      loadBook={loadBook}
      random={random}
      thinkMs={thinkMs}
      onChange={(moves) => setMatch({ ...match, moves })}
      onNew={() => setMatch(null)}
    />
  );
}

function Setup({ random, onStart }: { random: () => number; onStart: (match: BotMatch) => void }) {
  const { t } = useLocale();
  const [level, setLevel] = useState<Level>('easy');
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
  return (
    <section className="wcc-setup" aria-labelledby="bot-setup-title">
      <Panel className="wcc-setup-options">
        <header className="wcc-setup-header">
          <img className="px" src="/art/pieces/bn.png" alt="" width={48} height={48} />
          <h1 id="bot-setup-title">{t('playTheComputer')}</h1>
        </header>
        <form onSubmit={(event) => {
          event.preventDefault();
          onStart({ level, you: side === 'random' ? (random() < 0.5 ? 'w' : 'b') : side, moves: [] });
        }}>
          <fieldset>
            <legend>{t('difficulty')}</legend>
            <div className="wcc-options">
              {(Object.keys(LEVELS) as Level[]).map((key) => option(key, level, t(LEVELS[key].label), setLevel))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{t('side')}</legend>
            <div className="wcc-options">
              {option('w', side, t('white'), setSide)}
              {option('b', side, t('black'), setSide)}
              {option('random', side, t('random'), setSide)}
            </div>
          </fieldset>
          <button type="submit" className="wc-btn primary big">{t('start')}</button>
        </form>
      </Panel>
      <figure className="wcc-setup-preview">
        <figcaption>
          <strong>{t('startingPosition')}</strong>
          <span>{side === 'random' ? t('yourSideIsChosenWhen') : t('youPlay0', side === 'w' ? t('white') : t('black'))}</span>
        </figcaption>
        <div className="wcc-board" inert>
          <GameBoard moves={[]} enabled={false} orientation={side === 'b' ? 'black' : 'white'} onMove={() => {}} />
        </div>
      </figure>
    </section>
  );
}

type PlayingProps = Required<Omit<Props, 'loadBook'>> & {
  loadBook?: () => Promise<Book>;
  match: BotMatch;
  onChange: (moves: string[]) => void;
  onNew: () => void;
};

function Playing({ match: { level, you, moves }, createEngine, loadBook, random, thinkMs, onChange, onNew }: PlayingProps) {
  const { t } = useLocale();
  const engine = useRef<Engine | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const status = getStatus(moves);
  const [showEval, setShowEval] = useState(() => loadShowEval(localStorage));
  const [reviewing, setReviewing] = useState(false);
  const analysis = useAnalysis(moves, showEval && !reviewing, { createEngine, loadBook });
  const orientation = you === 'w' ? 'white' : 'black';
  const botTurn = !status.over && status.turn !== you;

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
    const chess = replay(moves);
    const settings = LEVELS[level];
    const think = async (): Promise<EngineMove> => {
      if (random() < settings.randomness) {
        const legal = chess.moves({ verbose: true });
        return legal[Math.floor(random() * legal.length)] as EngineMove;
      }
      engine.current ??= createEngine();
      return engine.current.bestMove(replay(moves).history({ verbose: true }).map((m) => m.lan), settings);
    };
    const pause = new Promise((done) => setTimeout(done, thinkMs));
    Promise.all([think(), pause]).then(
      ([move]) => {
        if (!current) return;
        const next = playMove(moves, move.from, move.to, move.promotion);
        if (next) onChange(next);
        else setFailed(true);
      },
      () => current && setFailed(true),
    );
    return () => {
      current = false;
      engine.current?.stop();
    };
    // onChange/createEngine/random đổi mỗi lần vẽ lại; chỉ chạy lại khi ván đổi.
  }, [moves.join(' '), botTurn, level, attempt]);

  // Lùi về trước nước gần nhất của người chơi.
  const mine = (index: number) => (index % 2 === 0) === (you === 'w');
  let undoTo = moves.length - 1;
  while (undoTo >= 0 && !mine(undoTo)) undoTo--;

  if (reviewing) {
    return (
      <>
        <p><button className="link" onClick={() => setReviewing(false)}>{t('backToTheGame')}</button></p>
        <Review moves={moves} orientation={orientation} createEngine={createEngine} loadBook={loadBook} />
      </>
    );
  }

  function retry() {
    engine.current?.close();
    engine.current = null;
    setFailed(false);
    setAttempt(attempt + 1);
  }

  const turnLabel = status.over ? chessStatus(status, t)
    : botTurn ? (failed ? t('engineError') : t('computerIsThinking'))
      : status.check ? t('youAreInCheck') : t('yourTurn');

  return (
    <ClassicMatch
      title={t('playTheComputer')}
      status={turnLabel}
      tone={status.over ? 'over' : botTurn ? 'waiting' : status.check ? 'check' : undefined}
      moves={moves}
      evaluation={showEval ? <EvalBar value={analysis.evals[moves.length]} orientation={orientation} /> : null}
      board={<GameBoard moves={moves} orientation={orientation} enabled={!status.over && !botTurn} onMove={onChange} />}
      controls={
        <>
          <p>{t('level')} <strong>{t(LEVELS[level].label)}</strong> {t('youPlay')} {you === 'w' ? t('white') : t('black')}</p>
          {failed && (
            <p className="notice" role="alert">
              {t('couldNotLoadTheChess')} <button className="wc-btn" onClick={retry}>{t('tryAgain')}</button>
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
              <Icon name="undo" />{t('undo')}
            </button>
            <button className="wc-btn" onClick={() => (!moves.length || status.over || window.confirm(t('abandonTheCurrentGame'))) && onNew()}>
              <Icon name="plus" />{t('newGame')}
            </button>
          </div>
          <label className="wcc-eval">
            <input type="checkbox" checked={showEval} onChange={(e) => {
              setShowEval(e.target.checked);
              saveShowEval(localStorage, e.target.checked);
            }} />
            {t('showEvaluation')}
          </label>
          {showEval && analysis.failed && <EngineError onRetry={analysis.retry} />}
          {showEval && undoTo >= 0 && (
            <div className="wcc-eval-feedback">
              <MoveCard san={moves[undoTo]} reviewed={analysis.reviewed[undoTo]} summaryOnly={!status.over} />
            </div>
          )}
          {status.over && <button className="wc-btn primary" onClick={() => setReviewing(true)}>{t('analyzeGame')}</button>}
          <p className="credit">
            {t('chessEngine')} <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noreferrer">Stockfish.js</a>,{' '}
            <a href={`${import.meta.env.BASE_URL}stockfish/Copying.txt`} target="_blank" rel="noreferrer">GPLv3</a>
          </p>
        </>
      }
    />
  );
}
