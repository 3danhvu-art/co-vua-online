import { useState } from 'react';
import { isMoveAction, type WeirdAction, weirdStatus } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import type { useWeirdGame } from './gameView';
import { useWeirdAnalysis } from './useWeirdAnalysis';
import { useReviewPanel } from './WeirdAnalysisPanel';

/** Chỉ chuyển sang dữ liệu đầy đủ sau khi ván kết thúc và người chơi đã chọn xem lại. */
export function useWeirdReview(
  { start, state, status, played, last }: ReturnType<typeof useWeirdGame>,
  { moves, reviewUnlocked }: { moves: readonly WeirdAction[]; reviewUnlocked?: boolean },
  onReview: () => void,
  botTurn = false,
) {
  const { t } = useLocale();
  const [cursor, setCursor] = useState<number | null>(null);
  const step = status.over && reviewUnlocked ? cursor : null;
  const boardState = step === null ? state : step === 0 ? start : played[step - 1].state;
  const boardStatus = step === null ? status : weirdStatus(boardState);
  const showEval = step !== null || boardStatus.over || !(boardState.cards?.fog || boardState.cards?.ghost || boardState.cards?.pendingRevive
    || boardState.board.some(piece => piece?.masked && !piece.known));
  const previous = step === null ? undefined : moves[step - 1];
  const lastMove = step === null ? last : previous && isMoveAction(previous) ? previous : null;
  const live = useWeirdAnalysis(boardState, 'public', step === null && showEval && !boardStatus.over && !botTurn);
  const review = useReviewPanel(start, boardState, moves, boardStatus.over ? null : step);
  const analysis = step === null ? live : review.analysis;

  const controls = !status.over ? null : step === null ? (
    <>
      {!reviewUnlocked && <p className="wcw-note">{t('weirdEngine.reviewNotice')}</p>}
      <button className="wc-btn" onClick={() => { onReview(); setCursor(0); }}>{t('reviewGame')}</button>
    </>
  ) : (
    <>
      <button className="wc-btn" onClick={() => setCursor(null)}>{t('backToTheGame')}</button>
      <div className="wcw-analysis-controls">
        <button className="wc-btn" disabled={step === 0} onClick={() => setCursor(step - 1)}>{t('previousMove')}</button>
        <span aria-live="polite">{step} / {played.length}</span>
        <button className="wc-btn" disabled={step === played.length} onClick={() => setCursor(step + 1)}>{t('nextMove')}</button>
      </div>
      {review.panel}
    </>
  );
  return { boardState, boardStatus, showEval, analysis, lastMove, step, controls };
}
