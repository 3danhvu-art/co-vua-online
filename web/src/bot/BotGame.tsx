import { useEffect, useRef, useState } from 'react';
import { type Color, getStatus, playMove, replay, statusText } from 'shared';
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
          <h1 id="bot-setup-title">Chơi với máy</h1>
        </header>
        <form onSubmit={(event) => {
          event.preventDefault();
          onStart({ level, you: side === 'random' ? (random() < 0.5 ? 'w' : 'b') : side, moves: [] });
        }}>
          <fieldset>
            <legend>Mức độ</legend>
            <div className="wcc-options">
              {(Object.keys(LEVELS) as Level[]).map((key) => option(key, level, LEVELS[key].label, setLevel))}
            </div>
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
          <strong>Bàn cờ xuất phát</strong>
          <span>{side === 'random' ? 'Màu quân được chọn khi bắt đầu' : `Bạn cầm quân ${side === 'w' ? 'Trắng' : 'Đen'}`}</span>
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
      <Review moves={moves} orientation={orientation} createEngine={createEngine} loadBook={loadBook} onBack={() => setReviewing(false)} />
    );
  }

  function retry() {
    engine.current?.close();
    engine.current = null;
    setFailed(false);
    setAttempt(attempt + 1);
  }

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
      board={<GameBoard moves={moves} orientation={orientation} enabled={!status.over && !botTurn} onMove={onChange} lastMoveKind={showEval ? analysis.reviewed.at(-1)?.kind : undefined} />}
      controls={
        <>
          <p>Mức <strong>{LEVELS[level].label}</strong> · Bạn cầm {you === 'w' ? 'Trắng' : 'Đen'}</p>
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
          {showEval && analysis.failed && <EngineError onRetry={analysis.retry} />}
          {showEval && moves.length > 0 && (
            <div className="wcc-eval-feedback">
              <MoveCard san={moves.at(-1)} reviewed={analysis.reviewed.at(-1)} failed={analysis.failed} />
            </div>
          )}
          {status.over && <button className="wc-btn primary" onClick={() => setReviewing(true)}>Phân tích ván</button>}
          <p className="credit">
            Máy cờ: <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noreferrer">Stockfish.js</a>,{' '}
            <a href={`${import.meta.env.BASE_URL}stockfish/Copying.txt`} target="_blank" rel="noreferrer">GPLv3</a>
          </p>
        </>
      }
    />
  );
}
