import { useEffect, useMemo, useState } from 'react';
import {
  ABILITIES_PER_SIDE, ABILITY_INFO, type AbilityCode, type Played, isCardAction, isGhostAction, isMoveAction, isReviveAction, type MoveKind, WEIRD_JUDGE_PROFILES, WEIRD_MATE,
  type WeirdAction, type WeirdAnalysis, type WeirdState, weirdHintSnapshot,
} from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import { Panel } from '../ui/components';
import { CARD, PIECE_KIND } from '../ui/game-data';
import MoveIcon from '../analysis/MoveIcon';
import { KINDS } from '../analysis/judge';
import type { WeirdAnalysisRequest, WeirdJudgment, WeirdReviewUpdate } from './analysis.worker';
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
      if (!active) return;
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

// In-memory only, scoped to one completed replay. Never shared with Hint, Live, or another game.
const REVIEW_CACHE_LIMIT = 128;
type ReviewEntry = { suggestion: WeirdAnalysis; final?: WeirdJudgment };
type ReviewCache = Map<number, ReviewEntry>;
type ReviewPosition = { cache: ReviewCache; step: number };
type ReviewRequest = Extract<WeirdAnalysisRequest, { mode: 'review' }>;

function useReviewJudgment(request: ReviewRequest | null, target?: ReviewPosition) {
  const step = target?.step, cache = target?.cache;
  const saved = step === undefined ? undefined : cache?.get(step);
  const [error, setError] = useState<WeirdAnalysisRequest>();
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!request || !cache || step === undefined) return;
    const cached = cache.get(step);
    if (cached) {
      cache.delete(step);
      cache.set(step, cached);
    }
    if (cached?.final) return;
    let active = true;
    let worker: Worker | undefined;
    const stop = () => {
      if (!active) return;
      active = false;
      worker?.terminate();
    };
    const fail = () => {
      if (!active) return;
      setError(request);
      stop();
    };
    // Scrubbing rapidly should not spawn a CPU-heavy Worker for every passed position.
    const start = setTimeout(() => {
      try {
        worker = new Worker(new URL('./analysis.worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }: MessageEvent<WeirdReviewUpdate>) => {
          if (!active) return;
          const { searching, kind, ...analysis } = data;
          const previous = cache.get(step)?.suggestion;
          const deeper = previous && previous.depth > analysis.depth;
          if (deeper && searching) return;
          // On a restart the final grade can arrive at a lower depth. Keep its own
          // scores and depth intact, separate from the deepest compatible suggestion.
          const suggestion = deeper && !previous.limitedBy && !analysis.limitedBy
            && previous.specialActions === analysis.specialActions ? previous : analysis;
          cache.delete(step);
          cache.set(step, { suggestion, final: searching ? undefined : { ...analysis, kind } });
          if (cache.size > REVIEW_CACHE_LIMIT) cache.delete(cache.keys().next().value!);
          refresh((n) => n + 1);
          if (!searching) stop();
        };
        worker.onerror = fail;
        worker.postMessage(request);
      } catch {
        fail();
      }
    }, 100);
    return () => {
      clearTimeout(start);
      stop();
    };
  }, [cache, request, step]);
  const failed = !!request && error === request;
  return {
    result: request ? saved?.suggestion ?? (failed ? 'error' as const : undefined) : undefined,
    final: request ? saved?.final : undefined,
    searching: !!request && !saved?.final && !failed,
    interrupted: !!request && !!saved && !saved.final && failed,
  };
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

export function WeirdReviewControls({ step, onStep, start, state, actions, onReview, unlocked }: {
  step: number | null; onStep: (step: number | null) => void; start: WeirdState; state: WeirdState;
  actions: readonly WeirdAction[]; onReview: () => void; unlocked?: boolean;
}) {
  const { t } = useLocale();
  const cache = useMemo<ReviewCache>(() => new Map(), [start, actions]);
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
      <WeirdAnalysisPanel state={state} mode="review" played={next} review={{ cache, step }} />
    </>
  );
}

export default function WeirdAnalysisPanel(props: { state: WeirdState } & (
  | { mode: 'hint'; played?: never; review?: never }
  | { mode: 'review'; played?: WeirdAction; review: ReviewPosition }
)) {
  const { state, mode, played, review } = props;
  const { locale, t } = useLocale();
  const request = useMemo<WeirdAnalysisRequest>(() => mode === 'hint'
    ? { state: weirdHintSnapshot(state), mode }
    : { state, mode, played, progress: true }, [state, mode, played]);
  const hint = useJudgment<WeirdJudgment>(request.mode === 'hint' ? request : null);
  const progress = useReviewJudgment(request.mode === 'review' ? request : null, review);
  const result = mode === 'hint' ? hint : progress.result;
  const limit = result && result !== 'error' ? result.limitedBy : undefined;
  const limitNote = limit ? t(limit === 'fog' ? 'weirdEngine.limitFog'
    : limit === 'ghost' ? 'weirdEngine.limitGhost' : 'weirdEngine.limitCard') : undefined;

  const ready = result && result !== 'error' ? result : undefined;
  const suggested = ready?.actionLine ?? ready?.line ?? [];

  // Both numbers come from the same completed iteration as the visible depth,
  // not from a possibly shallower final message after scrubbing back.
  const cardScore = (score: number) => {
    if (Math.abs(score) >= WEIRD_MATE - WEIRD_JUDGE_PROFILES.browser.review.maxDepth) {
      return t(score > 0 ? 'gameWon' : 'gameLost');
    }
    return (score / 100).toLocaleString(locale, {
      minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero',
    });
  };
  const display = (action: WeirdAction) => {
    if (isGhostAction(action)) {
      return action.ghost ? t('weirdEngine.ghostMove', action.ghost.from, action.ghost.to) : t('cards.skipGhost');
    }
    if (isReviveAction(action)) {
      return action.revive ? `${t(CARD.revive.name)} · ${action.revive}` : t('cards.skipRevive');
    }
    if (isCardAction(action)) {
      const tail = [action.piece && t(PIECE_KIND[action.piece]), ...(action.targets ?? [])].filter(Boolean);
      return t(CARD[action.card].name) + (tail.length ? ` · ${tail.join(' ')}` : '');
    }
    if (!isMoveAction(action)) return t('cards.swapTitle');
    if (action.via === 'pass') return t('weirdLocal.skipExtraMove');
    const ability = action.via ? MOVE_ABILITY[action.via] : undefined;
    const promotion = action.promotion ? `=${action.promotion.toUpperCase()}` : '';
    return `${action.from} → ${action.to}${promotion}${ability ? ` · ${ABILITY_INFO[ability].name}` : ''}`;
  };

  return (
    <Panel title={t(mode === 'hint' ? 'puzzleGame.hint' : 'weirdEngine.reviewLine')}>
      {mode === 'hint' && <p className="wcw-note">{t('weirdEngine.visibleHint')}</p>}
      <div role="status">
        {result === 'error' ? t('analysisFailed') : result === undefined ? t('analysisInProgress')
          : suggested.length === 0 ? limitNote ?? t('weirdEngine.noSuggestion')
          : mode === 'hint' ? <strong>{display(suggested[0])}</strong>
          : <ol className="wcw-analysis-line">{suggested.map((action, index) => <li key={index}>{display(action)}</li>)}</ol>}
        {ready && (
          <>
            {suggested.length > 0 && <p className="wcw-note" data-review-search={mode === 'review'
              ? progress.searching ? 'running' : progress.interrupted ? 'interrupted' : 'finished' : undefined}>
              Weird · d{ready.depth}/{WEIRD_JUDGE_PROFILES.browser[mode].maxDepth}
              {progress.searching && <> · {t('weirdEngine.deepening')}</>}
              {progress.interrupted && <> · {t('analysisFailed')}</>}
            </p>}
            {suggested.length > 0 && limitNote && <p className="wcw-note">{limitNote}</p>}
            {mode === 'review' && played && isCardAction(played) && ready.keepCard
              && ready.playedScore !== undefined && !ready.limitedBy ? (
                <>
                  <p data-card-comparison>
                    {t('weirdEngine.cardComparison', t(state.turn === 'w' ? 'white' : 'black'),
                      cardScore(ready.playedScore), display(ready.keepCard.move), cardScore(ready.keepCard.score))}
                  </p>
                  <p className="wcw-note">{t('weirdEngine.cardEstimate')}</p>
                </>
              ) : ready.specialActions && <p className="wcw-note">{t('weirdEngine.specialReview')}</p>}
            {played && (
              <p>
                {t('weirdEngine.playedAction', display(played))}
                {isMoveAction(played) && !progress.searching && (progress.final?.kind ? (
                  <> · <MoveIcon kind={progress.final.kind} /> {t(KINDS[progress.final.kind].label)}
                    {progress.final.depth !== ready.depth && <> · d{progress.final.depth}</>}
                  </>
                ) : <> · {t('noEvaluation')}</>)}
              </p>
            )}
          </>
        )}
      </div>
    </Panel>
  );
}
