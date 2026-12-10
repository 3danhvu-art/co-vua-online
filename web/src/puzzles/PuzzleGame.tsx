import { useEffect, useMemo, useRef, useState } from 'react';
import { playMove, type Promotion, replay } from 'shared';
import { type Engine, loadStockfish } from '../bot/engine';
import GameBoard from '../GameBoard';
import ClassicMatch from '../ui/ClassicMatch';
import { Icon } from '../ui/components';
import { PUZZLES, type Puzzle, type PuzzleTheme, THEME_LABEL } from './data';
import { checkPuzzleMove, updatePuzzleRating } from './solver';
import { loadPuzzleProgress, savePuzzleProgress } from './storage';
import './puzzles.css';

const REPLY_DELAY_MS = 380;

type Props = {
  createEngine?: () => Engine;
  puzzles?: readonly Puzzle[];
};

export default function PuzzleGame({ createEngine = loadStockfish, puzzles = PUZZLES }: Props) {
  const engine = useRef<Engine | null>(null);
  const replyTimer = useRef<number | null>(null);
  const roundGen = useRef(0);
  const [progress, setProgress] = useState(() => loadPuzzleProgress(localStorage));
  const [theme, setTheme] = useState<PuzzleTheme | 'all'>('all');
  const [index, setIndex] = useState(0);
  const [moves, setMoves] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [state, setState] = useState<'playing' | 'wrong' | 'solved'>('playing');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [hadMistake, setHadMistake] = useState(false);

  const filtered = useMemo(
    () => (theme === 'all' ? puzzles : puzzles.filter((p) => p.themes.includes(theme))),
    [puzzles, theme],
  );
  const puzzle = filtered[index % (filtered.length || 1)] ?? puzzles[0];

  function clearPendingReply() {
    roundGen.current += 1;
    if (replyTimer.current !== null) {
      window.clearTimeout(replyTimer.current);
      replyTimer.current = null;
    }
  }

  useEffect(() => savePuzzleProgress(localStorage, progress), [progress]);
  useEffect(
    () => () => {
      clearPendingReply();
      engine.current?.close();
      engine.current = null;
    },
    [],
  );

  // Reset trạng thái mỗi khi đổi bài tập
  function resetBoard() {
    clearPendingReply();
    setMoves([]);
    setStep(0);
    setState('playing');
    setFeedback(null);
    setHintLevel(0);
    setHadMistake(false);
  }

  useEffect(() => {
    resetBoard();
  }, [puzzle.id]);

  const sideToMove = replay([], puzzle.fen).turn();
  const orientation = sideToMove === 'w' ? 'white' : 'black';

  function getEngineForCheck(playedUci: string): Engine | null {
    const needsStockfish =
      playedUci !== puzzle.solution[step] &&
      puzzle.themes.some((t) => t === 'mateIn1' || t === 'mateIn2');
    if (!needsStockfish) return null;
    try {
      engine.current ??= createEngine();
      return engine.current;
    } catch {
      return null;
    }
  }

  async function handleMove(nextMoves: string[], from: string, to: string, promotion?: Promotion) {
    if (state !== 'playing') return;
    const gen = roundGen.current;
    const playedUci = `${from}${to}${promotion ?? ''}`;
    setMoves(nextMoves);

    const verdict = await checkPuzzleMove(puzzle, nextMoves, playedUci, step, getEngineForCheck(playedUci));
    if (gen !== roundGen.current) return;

    if (!verdict.ok) {
      setState('wrong');
      setFeedback(verdict.reason);
      if (!hadMistake) {
        setHadMistake(true);
        setProgress((prev) => ({
          ...prev,
          rating: updatePuzzleRating(prev.rating, puzzle.rating, false),
          streak: 0,
        }));
      }
      return;
    }

    setHintLevel(0);
    if (verdict.solved) {
      setState('solved');
      setFeedback(verdict.alternative ? `Chính xác! (Lời giải thay thế) ${puzzle.explanation}` : puzzle.explanation);
      if (!hadMistake) {
        setProgress((prev) => {
          const nextStreak = prev.streak + 1;
          const solvedIds = prev.solvedIds.includes(puzzle.id) ? prev.solvedIds : [...prev.solvedIds, puzzle.id];
          return {
            rating: updatePuzzleRating(prev.rating, puzzle.rating, true),
            streak: nextStreak,
            bestStreak: Math.max(prev.bestStreak, nextStreak),
            solvedIds,
          };
        });
      }
      return;
    }

    // Tự động đi nước đáp trả của máy
    if (verdict.replyUci) {
      const rFrom = verdict.replyUci.slice(0, 2);
      const rTo = verdict.replyUci.slice(2, 4);
      const rPromo = (verdict.replyUci[4] as Promotion | undefined) || undefined;
      replyTimer.current = window.setTimeout(() => {
        replyTimer.current = null;
        if (gen !== roundGen.current) return;
        const afterReply = playMove(nextMoves, rFrom, rTo, rPromo, puzzle.fen);
        if (afterReply) {
          setMoves(afterReply);
          setStep((s) => s + 2);
          setFeedback('Chính xác! Hãy tìm nước đi tiếp theo.');
        }
      }, REPLY_DELAY_MS);
    }
  }

  function retryMove() {
    clearPendingReply();
    setMoves((prev) => prev.slice(0, -1));
    setState('playing');
    setFeedback(null);
  }

  function showSolution() {
    clearPendingReply();
    let cur: string[] = [];
    for (const uci of puzzle.solution) {
      const next = playMove(cur, uci.slice(0, 2), uci.slice(2, 4), (uci[4] as Promotion | undefined) || undefined, puzzle.fen);
      if (!next) break;
      cur = next;
    }
    setMoves(cur);
    setState('solved');
    setHadMistake(true);
    setFeedback(`Lời giải: ${puzzle.explanation}`);
  }

  function nextPuzzle() {
    setIndex((i) => (i + 1) % (filtered.length || 1));
  }

  const expectedUci = puzzle.solution[step];
  const arrows =
    hintLevel === 2 && state === 'playing' && expectedUci
      ? [{ startSquare: expectedUci.slice(0, 2), endSquare: expectedUci.slice(2, 4), color: '#4c9f50' }]
      : [];

  const statusLabel =
    state === 'solved'
      ? 'Đã giải xong!'
      : state === 'wrong'
        ? 'Chưa chính xác'
        : `Tìm nước tốt nhất cho ${sideToMove === 'w' ? 'Trắng' : 'Đen'}`;

  return (
    <ClassicMatch
      title="Bài tập chiến thuật (Puzzle)"
      status={statusLabel}
      tone={state === 'solved' ? 'over' : state === 'wrong' ? 'check' : undefined}
      moves={moves}
      board={
        <GameBoard
          fen={puzzle.fen}
          moves={moves}
          orientation={orientation}
          enabled={state === 'playing'}
          onMove={(next, from, to, promo) => void handleMove(next, from, to, promo)}
          arrows={arrows}
        />
      }
      controls={
        <div className="wcpz-panel">
          <div className="wcpz-stats">
            <span>Elo: <strong>{progress.rating}</strong></span>
            <span>Chuỗi: <strong>{progress.streak}</strong></span>
            <span>Đã giải: <strong>{progress.solvedIds.length}/{puzzles.length}</strong></span>
          </div>

          <label className="wcpz-filter">
            Chủ đề
            <select
              value={theme}
              onChange={(e) => {
                setTheme(e.target.value as PuzzleTheme | 'all');
                setIndex(0);
              }}
            >
              <option value="all">Tất cả ({puzzles.length})</option>
              {(Object.keys(THEME_LABEL) as PuzzleTheme[]).map((t) => (
                <option key={t} value={t}>{THEME_LABEL[t]}</option>
              ))}
            </select>
          </label>

          <div className="wcpz-meta">
            <strong>{puzzle.title}</strong>
            <span className="wc-hint">Độ khó: {puzzle.rating} Elo · {puzzle.themes.map((t) => THEME_LABEL[t]).join(', ')}</span>
          </div>

          {hintLevel >= 1 && state === 'playing' && (
            <p className="wcpz-hint-box" role="status">💡 {puzzle.hint}</p>
          )}

          {feedback && (
            <p className={`wcpz-feedback ${state}`} role="status">{feedback}</p>
          )}

          <div className="wcc-actions">
            {state === 'wrong' && (
              <button className="wc-btn primary" onClick={retryMove}>
                <Icon name="undo" />Thử lại
              </button>
            )}
            {state === 'playing' && (
              <button
                className="wc-btn"
                onClick={() => setHintLevel((h) => (h < 2 ? ((h + 1) as 1 | 2) : 2))}
              >
                {hintLevel === 0 ? 'Gợi ý' : 'Chỉ mũi tên'}
              </button>
            )}
            {state !== 'solved' && (
              <button className="wc-btn" onClick={showSolution}>Xem lời giải</button>
            )}
            <button className="wc-btn primary" onClick={nextPuzzle}>
              {state === 'solved' ? 'Bài tiếp theo →' : 'Bỏ qua'}
            </button>
          </div>
        </div>
      }
    />
  );
}
