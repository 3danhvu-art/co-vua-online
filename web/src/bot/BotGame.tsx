import { useEffect, useRef, useState } from 'react';
import { type Color, getStatus, playMove, replay, statusText } from 'shared';
import MoveCard from '../analysis/MoveCard';
import { EngineError, EvalBar } from '../analysis/parts';
import Review from '../analysis/Review';
import type { Book } from '../analysis/openings';
import { loadShowEval, saveShowEval } from '../analysis/settings';
import { useAnalysis } from '../analysis/useAnalysis';
import GameBoard from '../GameBoard';
import MoveList from '../MoveList';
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
    <button key={value} className={value === current ? '' : 'secondary'} aria-pressed={value === current} onClick={() => set(value)}>
      {label}
    </button>
  );
  return (
    <section className="home">
      <h2>Chơi với máy</h2>
      <p>Mức độ</p>
      <div className="actions">
        {(Object.keys(LEVELS) as Level[]).map((key) => option<Level>(key, level, LEVELS[key].label, setLevel))}
      </div>
      <p>Bạn cầm quân</p>
      <div className="actions">
        {option<Color | 'random'>('w', side, 'Trắng', setSide)}
        {option<Color | 'random'>('b', side, 'Đen', setSide)}
        {option<Color | 'random'>('random', side, 'Ngẫu nhiên', setSide)}
      </div>
      <button onClick={() => onStart({ level, you: side === 'random' ? (random() < 0.5 ? 'w' : 'b') : side, moves: [] })}>
        Bắt đầu
      </button>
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
      <>
        <p><button className="link" onClick={() => setReviewing(false)}>← Về ván cờ</button></p>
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

  return (
    <>
      <p className="status" role="status">
        {status.over ? statusText(status) : botTurn ? 'Máy đang nghĩ…' : status.check ? 'Bạn đang bị chiếu' : 'Đến lượt bạn'}
      </p>
      {failed && (
        <p className="notice">
          Không tải được máy cờ. <button onClick={retry}>Thử lại</button>
        </p>
      )}
      <div className="layout">
        <div className={showEval ? 'review with-bar' : 'board'}>
          {showEval && <EvalBar value={analysis.evals[moves.length]} orientation={orientation} />}
          <GameBoard
            moves={moves}
            orientation={orientation}
            enabled={!status.over && !botTurn}
            onMove={onChange}
          />
        </div>
        <aside>
          <p>Mức {LEVELS[level].label}</p>
          <div className="actions">
            <button
              disabled={undoTo < 0}
              onClick={() => {
                setFailed(false);
                onChange(moves.slice(0, undoTo));
              }}
            >
              Đi lại
            </button>
            <button onClick={() => (!moves.length || status.over || window.confirm('Bỏ ván đang chơi?')) && onNew()}>
              Ván mới
            </button>
          </div>
          <label className="toggle">
            <input type="checkbox" checked={showEval} onChange={(e) => {
                setShowEval(e.target.checked);
                saveShowEval(localStorage, e.target.checked);
              }} /> Hiện đánh giá
          </label>
          {showEval && analysis.failed && <EngineError onRetry={analysis.retry} />}
          {showEval && undoTo >= 0 && <MoveCard san={moves[undoTo]} reviewed={analysis.reviewed[undoTo]} />}
          {status.over && <button onClick={() => setReviewing(true)}>Phân tích ván</button>}
          <MoveList moves={moves} />
          <p className="credit">
            Máy cờ: <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noreferrer">Stockfish.js</a>,{' '}
            <a href={`${import.meta.env.BASE_URL}stockfish/Copying.txt`} target="_blank" rel="noreferrer">GPLv3</a>
          </p>
        </aside>
      </div>
    </>
  );
}
