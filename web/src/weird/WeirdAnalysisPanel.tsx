import { ABILITY_INFO, type AbilityCode, type Color, type MoveInput, type MoveKind, type WeirdState } from 'shared';
import { KINDS } from '../analysis/judge';
import { WeirdScoreDetails } from './WeirdScoreDetails';
import { useLocale } from '../i18n/LocaleProvider';
import { Panel } from '../ui/components';
import { type AnalysisResult, useWeirdAnalysis, weirdScoreLabel } from './useWeirdAnalysis';

const MOVE_ABILITY: Partial<Record<MoveKind, AbilityCode>> = {
  boost: 'confident', quick: 'quick', jump: 'jump', bash: 'bash', forceCastle: 'castle',
};

export function WeirdHintPanel({ state }: { state: WeirdState }) {
  const result = useWeirdAnalysis(state, 'hint');
  return <WeirdAnalysisPanel mode="hint" turn={state.turn} result={result} extra={state.extra !== null} />;
}

export default function WeirdAnalysisPanel({ mode, result, extra, turn }: {
  mode: 'hint' | 'review'; result: AnalysisResult; extra: boolean; turn: Color;
}) {
  const { t } = useLocale();
  const display = (move: MoveInput, isExtra = extra) => {
    if (move.via === 'pass') return t(isExtra ? 'weirdLocal.skipExtraMove' : 'weather.passStunned');
    const ability = move.via ? MOVE_ABILITY[move.via] : undefined;
    const promotion = move.promotion ? `=${move.promotion.toUpperCase()}` : '';
    return `${move.from} → ${move.to}${promotion}${ability ? ` · ${ABILITY_INFO[ability].name}` : ''}`;
  };

  const analysis = mode === 'review' && result && result !== 'error' ? result : undefined;
  const review = analysis?.review;
  const points = (score: number) => weirdScoreLabel(turn === 'w' ? score : -score);
  return (
    <Panel title={t(mode === 'hint' ? 'puzzleGame.hint' : 'best')}>
      {mode === 'hint' && <p className="wcw-note">{t('weirdEngine.visibleHint')}</p>}
      <div role="status">
        {result === 'error' ? t('analysisFailed') : result === undefined ? t('analysisInProgress')
          : !result.best ? t('weirdEngine.noSuggestion')
          : mode === 'hint' ? <>
            <strong>{display(result.best)}</strong>
            {result.fallback && <p className="wcw-note">{t('weirdEngine.quickHint')}</p>}
          </>
          : <ol className="wcw-analysis-line">{result.line.map((move, index) => <li key={index}>{display(move, index === 0 ? extra : result.line[index - 1].via === 'forceCastle')}</li>)}</ol>}
        {review && analysis && (
          <section className="wcw-move-grade" data-grade={review.kind}>
            <div>{t('weirdReview.played')} · {display(review.line[0])}</div>
            <strong>{t(KINDS[review.kind].label)}</strong>
            {review.motif && <p className="wcw-note">{t(`weirdReview.${review.motif}`)}</p>}
            <dl>
              <div><dt>{t('weirdReview.immediate')}</dt><dd>{points(review.immediate)}</dd></div>
              <div><dt>{t('weirdReview.projected')}</dt><dd>{points(review.score)}</dd></div>
            </dl>
            <small>{t('weirdReview.white')} · {t('weirdReview.depth')} {analysis.depth}</small>
            {review.line.length > 1 && review.score !== analysis.score && (
              <div>
                <b>{t('weirdReview.continuation')}</b>
                <ol className="wcw-analysis-line">{review.line.slice(1).map((move, i) =>
                  <li key={i}>{display(move, review.line[i].via === 'forceCastle')}</li>)}</ol>
              </div>
            )}
          </section>
        )}
      </div>
      {mode === 'hint' && result && result !== 'error' && result.breakdown && <WeirdScoreDetails data={result.breakdown} hint />}
    </Panel>
  );
}
