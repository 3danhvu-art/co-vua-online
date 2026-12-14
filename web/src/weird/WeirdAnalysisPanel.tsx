import { useEffect, useMemo, useState } from 'react';
import {
  ABILITIES_PER_SIDE, ABILITY_INFO, type AbilityCode, type Played, isMoveAction, type MoveInput, type MoveKind, WEIRD_JUDGE,
  type WeirdAction, type WeirdState, weirdHintSnapshot,
} from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import { Panel } from '../ui/components';
import MoveIcon from '../analysis/MoveIcon';
import { KINDS } from '../analysis/judge';
import type { WeirdAnalysisRequest, WeirdJudgment } from './analysis.worker';
import { commonPosition, possibleOffer } from './weirdJudging';
import { revealedOf } from './gameView';

const MOVE_ABILITY: Partial<Record<MoveKind, AbilityCode>> = {
  boost: 'confident', quick: 'quick', jump: 'jump', bash: 'bash', forceCastle: 'castle',
};

/** Changing positions, closing hints or leaving review cancels both the search and the pending result. */
function useJudgment<T>(request: WeirdAnalysisRequest | null) {
  const [reply, setReply] = useState<{ request: WeirdAnalysisRequest; result: T | 'error' }>();
  useEffect(() => {
    if (!request) return;
    let worker: Worker | undefined;
    let active = true;
    const stop = () => {
      active = false;
      worker?.terminate();
    };
    const finish = (result: T | 'error') => {
      if (!active) return;
      setReply({ request, result });
      stop();
    };
    try {
      worker = new Worker(new URL('./analysis.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<T>) => finish(data);
      worker.onerror = () => finish('error');
      worker.postMessage(request);
    } catch {
      finish('error');
    }
    return stop;
  }, [request]);
  return reply?.request === request ? reply.result : undefined;
}

export function WeirdLiveBadge({ start, history, action }: {
  start: WeirdState; history: readonly Played[]; action: WeirdAction;
}) {
  const { t } = useLocale();
  const request = useMemo<WeirdAnalysisRequest | null>(() => {
    if (!isMoveAction(action)) return null;
    const state = commonPosition(history.at(-2)?.state ?? start);
    if (!state || !possibleOffer(state, action)) return null;
    const weather = state.weather;
    if (weather && (weather.tiles.length || weather.pending || (weather.next !== null && weather.next <= weather.ply + 3))) return null;
    // Never infer that an ability is absent by looking at a private loadout. Both viewers
    // must already have seen the opponent's full set of skills in public events.
    const prior = history.slice(0, -1);
    if (revealedOf(prior, start, 'w').b.size !== ABILITIES_PER_SIDE
      || revealedOf(prior, start, 'b').w.size !== ABILITIES_PER_SIDE) return null;
    return { mode: 'live', state, played: action };
  }, [start, history, action]);
  const brilliant = useJudgment<boolean>(request);
  return brilliant === true ? <p aria-live="polite"><MoveIcon kind="brilliant" /> {t('brilliant')}</p> : null;
}

export function WeirdReviewControls({ step, onStep, state, actions, onReview, unlocked }: {
  step: number | null; onStep: (step: number | null) => void; state: WeirdState;
  actions: readonly WeirdAction[]; onReview: () => void; unlocked?: boolean;
}) {
  const { t } = useLocale();
  if (step === null) return (
    <>
      {!unlocked && <p className="wcw-note">{t('weirdEngine.reviewNotice')}</p>}
      <button className="wc-btn" onClick={() => { onReview(); onStep(0); }}>{t('reviewGame')}</button>
    </>
  );
  const next = actions[step];
  return (
    <>
      <button className="wc-btn" onClick={() => onStep(null)}>{t('backToTheGame')}</button>
      <div className="wcw-analysis-controls">
        <button className="wc-btn" disabled={step === 0} onClick={() => onStep(step - 1)}>{t('previousMove')}</button>
        <span aria-live="polite">{step} / {actions.length}</span>
        <button className="wc-btn" disabled={step === actions.length} onClick={() => onStep(step + 1)}>{t('nextMove')}</button>
      </div>
      <WeirdAnalysisPanel state={state} mode="review" played={next && isMoveAction(next) ? next : undefined} />
    </>
  );
}

export default function WeirdAnalysisPanel({ state, mode, played }: {
  state: WeirdState; mode: 'hint' | 'review'; played?: MoveInput;
}) {
  const { t } = useLocale();
  const request = useMemo<WeirdAnalysisRequest>(() => mode === 'hint'
    ? { state: weirdHintSnapshot(state), mode }
    : { state, mode, played }, [state, mode, played]);
  const result = useJudgment<WeirdJudgment>(request);
  const limit = result && result !== 'error' ? result.limitedBy : undefined;
  const limitNote = limit ? t(limit === 'fog' ? 'weirdEngine.limitFog'
    : limit === 'ghost' ? 'weirdEngine.limitGhost' : 'weirdEngine.limitCard') : undefined;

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
          : !result.best ? limitNote ?? t('weirdEngine.noSuggestion')
          : mode === 'hint' ? <strong>{display(result.best)}</strong>
          : <ol className="wcw-analysis-line">{result.line.map((move, index) => <li key={index}>{display(move)}</li>)}</ol>}
        {result && result !== 'error' && result.best && (
          <>
            <p className="wcw-note">Weird · d{result.depth}/{WEIRD_JUDGE[mode].maxDepth}</p>
            {limitNote && <p className="wcw-note">{limitNote}</p>}
            {played && <p>{display(played)} · {result.kind
              ? <><MoveIcon kind={result.kind} /> {t(KINDS[result.kind].label)}</> : t('noEvaluation')}</p>}
          </>
        )}
      </div>
    </Panel>
  );
}
