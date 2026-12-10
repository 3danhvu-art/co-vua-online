import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useState } from 'react';
import { replay } from 'shared';
import GameBoard from '../GameBoard';
import type { Engine } from '../bot/engine';
import { KINDS } from './judge';
import MoveCard from './MoveCard';
import type { Book } from './openings';
import { Chart, EngineError, EvalBar } from './parts';
import ReviewSummary from './ReviewSummary';
import { useAnalysis } from './useAnalysis';

type Props = { moves: string[]; orientation: 'white' | 'black'; createEngine?: () => Engine; loadBook?: () => Promise<Book> };

const STEP_MS = 600;
function Credit() {
  const { t } = useLocale();
  return <p className="credit">{t('openingBookCredit')}</p>;
}

/** Xem lại một ván đã chơi, kèm đánh giá. Không dùng cho ván online đang đấu. */
export default function Review({ moves, orientation, createEngine, loadBook }: Props) {
  const { t } = useLocale();
  // null: màn tóm tắt; số: đang xem nước thứ `step`.
  const [step, setStep] = useState<number | null>(null);
  // Số nước của đường tốt hơn đã hiện; null: không phát.
  const [played, setPlayed] = useState<number | null>(null);
  const { evals, reviewed, opening, progress, failed, retry } = useAnalysis(moves, true, { createEngine, loadBook, order: 'fromStart' });
  const go = (next: number) => {
    setPlayed(null);
    setStep(Math.min(moves.length, Math.max(0, next)));
  };

  const line = step !== null && step > 0 ? reviewed[step - 1]?.betterLine ?? [] : [];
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
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return;
      if (event.key === 'ArrowLeft') setStep((s) => (s === null ? s : Math.max(0, s - 1)));
      else if (event.key === 'ArrowRight') setStep((s) => (s === null ? s : Math.min(moves.length, s + 1)));
      else return;
      setPlayed(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewing, moves.length]);

  if (step === null) {
    return (
      <div className="review">
        {failed && <EngineError onRetry={retry} />}
        <ReviewSummary reviewed={reviewed} opening={opening} progress={progress} onOpen={go} />
        <Credit />
      </div>
    );
  }

  const last = step > 0 ? `${Math.ceil(step / 2)}${step % 2 ? '.' : '…'} ${moves[step - 1]}` : t('start');
  const current = step > 0 ? reviewed[step - 1] : undefined;
  const playing = played !== null;
  const shown = playing ? [...moves.slice(0, step - 1), ...line.slice(0, played)] : moves.slice(0, step);
  const target = step > 0 ? replay(moves.slice(0, step)).history({ verbose: true })[step - 1]?.to : undefined;
  const mark = current ? (current.kind === 'book' ? t('book') : KINDS[current.kind].mark) : '';
  const marks = !playing && current && target && mark ? { [target]: { text: mark, kind: current.kind } } : undefined;
  const arrow = !playing && current?.better && current.betterLan ? current.betterLan : null;

  return (
    <div className="review">
      {failed && <EngineError onRetry={retry} />}
      <p><button className="link" onClick={() => { setPlayed(null); setStep(null); }}>{t('summary')}</button></p>
      <div className="with-bar">
        <EvalBar value={evals[step]} orientation={orientation} />
        <GameBoard
          moves={shown}
          orientation={orientation}
          enabled={false}
          onMove={() => {}}
          arrows={arrow ? [{ startSquare: arrow.slice(0, 2), endSquare: arrow.slice(2, 4), color: '#4c9f50' }] : []}
          marks={marks}
        />
      </div>
      <div className="actions replay">
        <button aria-label={t('firstPosition')} disabled={step === 0} onClick={() => go(0)}>⏮</button>
        <button aria-label={t('previousMove')} disabled={step === 0} onClick={() => go(step - 1)}>◀</button>
        <span role="status">{last}</span>
        <button aria-label={t('nextMove')} disabled={step === moves.length} onClick={() => go(step + 1)}>▶</button>
        <button aria-label={t('finalPosition')} disabled={step === moves.length} onClick={() => go(moves.length)}>⏭</button>
      </div>
      <MoveCard san={moves[step - 1]} reviewed={current} />
      {current?.better && line.length > 0 && (
        <button onClick={() => setPlayed(playing ? null : 0)}>{playing ? t('stop') : t('showLine')}</button>
      )}
      <ol className="move-list">
        {moves.map((san, i) => {
          const r = reviewed[i];
          return (
            <li key={i}>
              <button className={`${r ? `k-${r.kind} ` : ''}${i + 1 === step ? 'current' : ''}`} aria-current={i + 1 === step} onClick={() => go(i + 1)}>
                {san}<span>{r ? (r.kind === 'book' ? t('book') : KINDS[r.kind].mark) : ''}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <Chart evals={evals} step={step} onStep={go} />
      <Credit />
    </div>
  );
}
