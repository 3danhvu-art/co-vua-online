import { ABILITY_INFO, type AbilityCode, type MoveInput, type MoveKind, type WeirdState } from 'shared';
import { WeirdScoreDetails } from './WeirdScoreDetails';
import { useLocale } from '../i18n/LocaleProvider';
import { Panel } from '../ui/components';
import { type AnalysisResult, useWeirdAnalysis } from './useWeirdAnalysis';

const MOVE_ABILITY: Partial<Record<MoveKind, AbilityCode>> = {
  boost: 'confident', quick: 'quick', jump: 'jump', bash: 'bash', forceCastle: 'castle',
};

export function WeirdHintPanel({ state }: { state: WeirdState }) {
  const result = useWeirdAnalysis(state, 'hint');
  return <WeirdAnalysisPanel mode="hint" result={result} extra={state.extra !== null} />;
}

export default function WeirdAnalysisPanel({ mode, result, extra }: {
  mode: 'hint' | 'review'; result: AnalysisResult; extra: boolean;
}) {
  const { t } = useLocale();
  const display = (move: MoveInput, isExtra = extra) => {
    if (move.via === 'pass') return t(isExtra ? 'weirdLocal.skipExtraMove' : 'weather.passStunned');
    const ability = move.via ? MOVE_ABILITY[move.via] : undefined;
    const promotion = move.promotion ? `=${move.promotion.toUpperCase()}` : '';
    return `${move.from} → ${move.to}${promotion}${ability ? ` · ${ABILITY_INFO[ability].name}` : ''}`;
  };

  return (
    <Panel title={t(mode === 'hint' ? 'puzzleGame.hint' : 'best')}>
      {mode === 'hint' && <p className="wcw-note">{t('weirdEngine.visibleHint')}</p>}
      <div role="status">
        {result === 'error' ? t('analysisFailed') : result === undefined ? t('analysisInProgress')
          : !result.best ? t('weirdEngine.noSuggestion')
          : mode === 'hint' ? <strong>{display(result.best)}</strong>
          : <ol className="wcw-analysis-line">{result.line.map((move, index) => <li key={index}>{display(move, index === 0 ? extra : result.line[index - 1].via === 'forceCastle')}</li>)}</ol>}
      </div>
      {mode === 'hint' && result && result !== 'error' && result.breakdown && <WeirdScoreDetails data={result.breakdown} hint />}
    </Panel>
  );
}
