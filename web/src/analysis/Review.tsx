import { useEffect, useRef, useState } from 'react';
import { useMoveSfx } from '../audio/chessSfx';
import GameBoard from '../GameBoard';
import type { Engine } from '../bot/engine';
import { Panel } from '../ui/components';
import { KINDS } from './judge';
import MoveCard from './MoveCard';
import MoveIcon from './MoveIcon';
import type { Book } from './openings';
import { Chart, EngineError, EvalBar } from './parts';
import ReviewSummary from './ReviewSummary';
import { useAnalysis } from './useAnalysis';

type Props = {
  moves: string[];
  orientation: 'white' | 'black';
  createEngine?: () => Engine;
  loadBook?: () => Promise<Book>;
  onBack?: () => void;
  backLabel?: string;
};

const STEP_MS = 600;
const Credit = () => <p className="credit">Sách khai cuộc: lichess-org/chess-openings (CC0)</p>;

/** Xem lại một ván đã chơi, kèm đánh giá. Không dùng cho ván online đang đấu. */
export default function Review({ moves, orientation, createEngine, loadBook, onBack, backLabel = '← Về ván cờ' }: Props) {
  // null: màn tóm tắt; số: đang xem nước thứ `step`.
  const [step, setStep] = useState<number | null>(null);
  // Số nước của đường tốt hơn đã hiện; null: không phát.
  const [played, setPlayed] = useState<number | null>(null);
  const moveList = useRef<HTMLOListElement>(null);
  const { evals, reviewed, opening, progress, failed, retry } = useAnalysis(moves, true, { createEngine, loadBook, order: 'fromStart' });
  const go = (next: number) => {
    setPlayed(null);
    setStep(Math.min(moves.length, Math.max(0, next)));
  };

  const current = step !== null && step > 0 ? reviewed[step - 1] : undefined;
  const line = current?.betterLine ?? [];
  const playing = played !== null;
  const shown = step === null ? [] : playing ? [...moves.slice(0, step - 1), ...line.slice(0, played)] : moves.slice(0, step);
  useMoveSfx(shown, { pieceOnly: true, enabled: step !== null });
  useEffect(() => {
    if (played === null || played >= line.length) return;
    const timer = setTimeout(() => setPlayed(played + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [played, line.length]);

  const viewing = step !== null;
  useEffect(() => {
    if (!viewing) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (event.key === 'ArrowLeft') setStep((s) => (s === null ? s : Math.max(0, s - 1)));
      else if (event.key === 'ArrowRight') setStep((s) => (s === null ? s : Math.min(moves.length, s + 1)));
      else return;
      event.preventDefault();
      setPlayed(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewing, moves.length]);

  useEffect(() => {
    const list = moveList.current;
    const active = list?.querySelector('[aria-current="step"]');
    if (!list || !active) return;
    const bounds = list.getBoundingClientRect();
    const row = active.getBoundingClientRect();
    if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom;
    else if (row.top < bounds.top) list.scrollTop += row.top - bounds.top;
  }, [step]);

  const toolbar = (
    <header className="wcr-header">
      <h1>Phân tích ván</h1>
      <div className="wcr-header-actions">
        {step !== null && <button className="wc-btn" onClick={() => { setPlayed(null); setStep(null); }}>← Tóm tắt</button>}
        {onBack && <button className="wc-btn" onClick={onBack}>{backLabel}</button>}
      </div>
    </header>
  );

  if (step === null) {
    return (
      <section className="wcr-review">
        {toolbar}
        {failed && <EngineError onRetry={retry} />}
        <ReviewSummary evals={evals} reviewed={reviewed} opening={opening} progress={progress} failed={failed} onOpen={go} />
        <Credit />
      </section>
    );
  }

  const last = step > 0 ? `${Math.ceil(step / 2)}${step % 2 ? '.' : '…'} ${moves[step - 1]}` : 'Bắt đầu';
  const arrow = !playing && current?.better && current.betterLan ? current.betterLan : null;
  const turns = Array.from({ length: Math.ceil(moves.length / 2) }, (_, i) => moves.slice(i * 2, i * 2 + 2));

  return (
    <section className="wcr-review">
      {toolbar}
      {failed && <EngineError onRetry={retry} />}
      <div className="wcr-review-grid">
        <div className="wcr-board-area">
          <div className="wcc-board" data-evaluation>
            <EvalBar evals={evals} step={step} orientation={orientation} variation={playing} failed={failed} />
            <GameBoard
              moves={shown}
              orientation={orientation}
              enabled={false}
              onMove={() => {}}
              arrows={arrow ? [{ startSquare: arrow.slice(0, 2), endSquare: arrow.slice(2, 4), color: '#4c9f50' }] : []}
              lastMoveKind={playing ? undefined : current?.kind}
            />
          </div>
          <div className="wcr-nav" aria-label="Điều hướng nước đi">
            <button className="wc-btn icon" aria-label="Về đầu" disabled={step === 0} onClick={() => go(0)}><i className="wcr-step-glyph prev edge" /></button>
            <button className="wc-btn icon" aria-label="Nước trước" disabled={step === 0} onClick={() => go(step - 1)}><i className="wcr-step-glyph prev" /></button>
            <span role="status">{last}</span>
            <button className="wc-btn icon" aria-label="Nước sau" disabled={step === moves.length} onClick={() => go(step + 1)}><i className="wcr-step-glyph" /></button>
            <button className="wc-btn icon" aria-label="Đến cuối" disabled={step === moves.length} onClick={() => go(moves.length)}><i className="wcr-step-glyph edge" /></button>
          </div>
        </div>
        <div className="wcr-insight">
          <Panel title="Đánh giá nước đi" className="wcr-move-panel">
            <MoveCard san={moves[step - 1]} reviewed={current} failed={failed} />
            {current?.better && line.length > 0 && (
              <button className="wc-btn" onClick={() => setPlayed(playing ? null : 0)}>{playing ? 'Dừng' : 'Xem đường đi'}</button>
            )}
          </Panel>
          <Panel title="Các nước đã đi">
            <ol ref={moveList} className="move-list" aria-label="Các nước đã đi">
              {turns.map((turn, turnIndex) => (
                <li key={turnIndex}>
                  <span aria-hidden="true">{turnIndex + 1}.</span>
                  {turn.map((san, parity) => {
                    const i = turnIndex * 2 + parity;
                    const kind = reviewed[i]?.kind;
                    return (
                      <button key={i} aria-label={kind ? `${san}, ${KINDS[kind].label}` : san}
                        aria-current={i + 1 === step ? 'step' : undefined} onClick={() => go(i + 1)}>
                        {san}{kind && <MoveIcon kind={kind} />}
                      </button>
                    );
                  })}
                </li>
              ))}
            </ol>
          </Panel>
          <Panel title="Diễn biến lợi thế">
            <Chart evals={evals} step={step} onStep={go} />
          </Panel>
        </div>
      </div>
      <Credit />
    </section>
  );
}
