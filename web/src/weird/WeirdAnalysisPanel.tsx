import { useEffect, useState } from 'react';
import { ABILITY_INFO, type AbilityCode, type MoveInput, type MoveKind, type WeirdAnalysis, type WeirdState, weirdHintSnapshot } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import { Panel } from '../ui/components';
import type { WeirdAnalysisRequest } from './analysis.worker';

const MOVE_ABILITY: Partial<Record<MoveKind, AbilityCode>> = {
  boost: 'confident', quick: 'quick', jump: 'jump', bash: 'bash', forceCastle: 'castle',
};

export default function WeirdAnalysisPanel({ state, mode }: { state: WeirdState; mode: WeirdAnalysisRequest['mode'] }) {
  const { t } = useLocale();
  const [result, setResult] = useState<WeirdAnalysis | 'error'>();
  useEffect(() => {
    let worker: Worker | undefined;
    let active = true;
    try {
      worker = new Worker(new URL('./analysis.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<WeirdAnalysis>) => {
        if (active) setResult(data);
        worker?.terminate();
      };
      worker.onerror = () => {
        if (active) setResult('error');
        worker?.terminate();
      };
      const request: WeirdAnalysisRequest = mode === 'hint'
        ? { state: weirdHintSnapshot(state), mode }
        : { state, mode };
      worker.postMessage(request);
    } catch {
      setResult('error');
    }
    return () => {
      active = false;
      worker?.terminate();
    };
  }, [state, mode]);

  const display = (move: MoveInput) => {
    if (move.via === 'pass') return t('weirdLocal.skipExtraMove');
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
          : <ol className="wcw-analysis-line">{result.line.map((move, index) => <li key={index}>{display(move)}</li>)}</ol>}
      </div>
    </Panel>
  );
}
