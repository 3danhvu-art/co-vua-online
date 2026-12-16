import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { getStatus, replay } from 'shared';
import type { HorrorficMatch } from '../ui/horrorfic-fx';
import { useMoveSfx } from '../audio/chessSfx';
import GameBoard from '../game/GameBoard';
import type { Engine } from '../bot/engine';
import GameIcon from '../ui/GameIcon';
import BoardSidebar from '../ui/BoardSidebar';
import { KINDS } from './judge';
import MoveCard from './MoveCard';
import MoveIcon from './MoveIcon';
import type { Book } from './openings';
import { Chart, EngineError, EvalBar } from './parts';
import ReviewSummary from './ReviewSummary';
import { loadShowArrows, saveShowArrows } from './settings';
import { useAnalysis } from './useAnalysis';
import { tokenColor } from '../ui/token';

type Props = {
  moves: string[];
  fen?: string;
  orientation: 'white' | 'black';
  createEngine?: () => Engine;
  loadBook?: () => Promise<Book>;
  onBack?: () => void;
  backLabel?: string;
  horrorficMatch?: HorrorficMatch;
};

const STEP_MS = 600;
function Credit() {
  const { t } = useLocale();
  return <p className="credit">{t('openingBookCredit')}</p>;
}

/** Xem lại một ván đã chơi, kèm đánh giá. Không dùng cho ván online đang đấu. */
export default function Review({ moves, fen, orientation, createEngine, loadBook, onBack, backLabel, horrorficMatch }: Props) {
  const { t } = useLocale();
  // null: màn tóm tắt; số: đang xem nước thứ `step`.
  const [step, setStep] = useState<number | null>(null);
  // Số nước của đường tốt hơn đã hiện; null: không phát.
  const [played, setPlayed] = useState<number | null>(null);
  const [showArrows, setShowArrows] = useState(() => loadShowArrows(localStorage));
  const moveList = useRef<HTMLOListElement>(null);
  const reviewId = useId();
  const end = useMemo(() => getStatus(moves, fen), [moves, fen]);
  const resultMatch = { key: reviewId, winner: end.over ? end.winner : undefined, ...horrorficMatch,
    review: true, historical: played !== null || step !== moves.length };
  const start = useMemo(() => replay([], fen), [fen]);
  const startColor = start.turn();
  const startTurn = start.moveNumber();
  const turnOffset = startColor === 'b' ? 1 : 0;
  const { evals, reviewed, opening, progress, failed, retry } = useAnalysis(moves, true, { createEngine, loadBook, order: 'fromStart', fen });
  const go = (next: number) => {
    setPlayed(null);
    setStep(Math.min(moves.length, Math.max(0, next)));
  };

  const current = step !== null && step > 0 ? reviewed[step - 1] : undefined;
  const line = current?.betterLine ?? [];
  const playing = played !== null;
  const shown = step === null ? [] : playing ? [...moves.slice(0, step - 1), ...line.slice(0, played)] : moves.slice(0, step);
  useMoveSfx(shown, { fen, pieceOnly: true, enabled: step !== null });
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
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return;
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
    const panel = list?.closest<HTMLElement>('[role="tabpanel"]');
    if (!list || !panel) return;
    function scrollToCurrent() {
      const active = list?.querySelector('[aria-current="step"]');
      if (!active || !panel || panel.hidden) return;
      const bounds = panel.getBoundingClientRect();
      const row = active.getBoundingClientRect();
      if (row.bottom > bounds.bottom) panel.scrollTop += row.bottom - bounds.bottom;
      else if (row.top < bounds.top) panel.scrollTop += row.top - bounds.top;
    }
    scrollToCurrent();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(scrollToCurrent);
    observer.observe(list);
    return () => observer.disconnect();
  }, [step]);

  const toolbar = (
    <header className="wcr-header">
      <h1>{t('analyzeGame')}</h1>
      <div className="wcr-header-actions">
        {step !== null && <button className="wc-btn" onClick={() => { setPlayed(null); setStep(null); }}>{t('summary')}</button>}
        {onBack && <button className="wc-btn" onClick={onBack}>{backLabel ?? t('backToTheGame')}</button>}
      </div>
    </header>
  );

  if (step === null) {
    return (
      <section className="wcr-review">
        {toolbar}
        {failed && <EngineError onRetry={retry} />}
        <ReviewSummary evals={evals} reviewed={reviewed} opening={opening} progress={progress} failed={failed} startColor={startColor} onOpen={go} />
        <Credit />
      </section>
    );
  }

  const lastPly = turnOffset + step - 1;
  const last = step > 0 ? `${startTurn + Math.floor(lastPly / 2)}${lastPly % 2 ? '…' : '.'} ${moves[step - 1]}` : t('start');
  const arrow = showArrows && !playing && current?.better && current.betterLan ? current.betterLan : null;
  const turns = Array.from({ length: moves.length ? Math.ceil((moves.length + turnOffset) / 2) : 0 }, (_, row) => row * 2 - turnOffset);

  return (
    <section className="wcr-review">
      {toolbar}
      {failed && <EngineError onRetry={retry} />}
      <div className="wcr-review-grid">
        <div className="wcc-board wcr-board-frame" data-evaluation>
          <EvalBar evals={evals} step={step} orientation={orientation} variation={playing} failed={failed}
            book={current?.kind === 'book' || (step === 0 && !!opening)} />
          <GameBoard
            moves={shown}
            horrorficMatch={resultMatch}
            fen={fen}
            orientation={orientation}
            enabled={false}
            showCheckmate
            onMove={() => {}}
            arrows={arrow ? [{ startSquare: arrow.slice(0, 2), endSquare: arrow.slice(2, 4), color: tokenColor('--hint-arrow', '#4c9f50') }] : []}
            lastMoveKind={playing ? undefined : current?.kind}
          />
        </div>
        <div className="wcr-nav" aria-label={t('moveNavigation')}>
          <button className="wc-btn icon" aria-label={t('firstPosition')} disabled={step === 0} onClick={() => go(0)}><span className="wcr-step-back"><GameIcon name="end" /></span></button>
          <button className="wc-btn icon" aria-label={t('previousMove')} disabled={step === 0} onClick={() => go(step - 1)}><span className="wcr-step-back"><GameIcon name="next" /></span></button>
          <span role="status">{last}</span>
          <button className="wc-btn icon" aria-label={t('nextMove')} disabled={step === moves.length} onClick={() => go(step + 1)}><GameIcon name="next" /></button>
          <button className="wc-btn icon" aria-label={t('finalPosition')} disabled={step === moves.length} onClick={() => go(moves.length)}><GameIcon name="end" /></button>
        </div>
        <BoardSidebar className="wcr-insight" tabs={[
          {
            id: 'verdict',
            label: t('moveEvaluation'),
            shortLabel: t('evaluationTab'),
            className: 'wcr-move-panel',
            content: (
              <>
                <h2 className="wc-panel-title">{t('moveEvaluation')}</h2>
                <MoveCard san={moves[step - 1]} reviewed={current} failed={failed} />
                <label className="wc-switch">
                  <span>{t('analysisBoard.showArrows')}</span>
                  <input type="checkbox" role="switch" checked={showArrows} onChange={(e) => {
                    setShowArrows(e.target.checked);
                    saveShowArrows(localStorage, e.target.checked);
                  }} />
                  <span className="track" aria-hidden />
                </label>
                {current?.better && line.length > 0 && (
                  <button className="wc-btn" onClick={() => setPlayed(playing ? null : 0)}>{playing ? t('stop') : t('showLine')}</button>
                )}
              </>
            ),
          },
          {
            id: 'moves',
            label: t('moveList'),
            shortLabel: t('movesTab'),
            content: (
              <ol ref={moveList} className="move-list" aria-label={t('moveList')}>
                {turns.map((whiteIndex, turnIndex) => (
                  <li key={whiteIndex}>
                    <span aria-hidden="true">{startTurn + turnIndex}.</span>
                    {[whiteIndex, whiteIndex + 1].map((i) => {
                      const san = moves[i];
                      if (!san) return <span key={i} aria-hidden="true" />;
                      const kind = reviewed[i]?.kind;
                      return (
                        <button key={i} aria-label={kind ? `${san}, ${t(KINDS[kind].label)}` : san}
                          aria-current={i + 1 === step ? 'step' : undefined} onClick={() => go(i + 1)}>
                          {san}{kind && <MoveIcon kind={kind} />}
                        </button>
                      );
                    })}
                  </li>
                ))}
              </ol>
            ),
          },
          {
            id: 'chart',
            label: t('advantageChart'),
            shortLabel: t('chartTab'),
            content: <Chart evals={evals} step={step} onStep={go} />,
          },
        ]} />
      </div>
      <Credit />
    </section>
  );
}
