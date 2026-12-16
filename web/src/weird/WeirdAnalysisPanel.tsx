import { useEffect, useMemo, useState } from 'react';
import {
  ABILITIES_PER_SIDE, ABILITY_INFO, type AbilityCode, type Played, isCardAction, isGhostAction, isMoveAction, isReviveAction, type MoveKind, WEIRD_JUDGE_PROFILES, WEIRD_MATE,
  type WeirdAction, type WeirdAnalysis, type WeirdState,
} from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import { WeirdScoreDetails } from './WeirdScoreDetails';
import { useWeirdAnalysis, weirdScoreLabel, type AnalysisResult } from './useWeirdAnalysis';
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
          const { searching, kind, estimate, ...analysis } = data;
          const previous = cache.get(step)?.suggestion;
          const deeper = previous && previous.depth > analysis.depth;
          if (deeper && searching) return;
          // A scored comparison replaces the whole report, including the bar and variation.
          // Standalone proofs without a comparison can keep a deeper compatible suggestion.
          const suggestion = deeper && !previous.limitedBy && !analysis.limitedBy
            && previous.specialActions === analysis.specialActions && !analysis.turnProof && !analysis.review ? previous : analysis;
          cache.delete(step);
          cache.set(step, { suggestion, final: searching ? undefined : { ...analysis, kind, estimate } });
          if (cache.size > REVIEW_CACHE_LIMIT) cache.delete(cache.keys().next().value!);
          refresh((n) => n + 1);
          if (!searching) stop();
        };
        worker.onerror = fail;
        worker.onmessageerror = fail;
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

export function useReviewPanel(start: WeirdState, state: WeirdState, actions: readonly WeirdAction[], step: number | null) {
  const cache = useMemo<ReviewCache>(() => new Map(), [start, actions]);
  const played = step === null ? undefined : actions[step];
  const request = useMemo<ReviewRequest | null>(() => step === null ? null
    : { state, mode: 'review', played, progress: true }, [step, state, played]);
  const progress = useReviewJudgment(request, step === null ? undefined : { cache, step });
  const { result } = progress;
  return {
    analysis: result && result !== 'error' && progress.searching ? { ...result, preview: true } : result,
    panel: request && <WeirdAnalysisPanel state={state} mode="review" played={played} progress={progress} result={result} />,
  };
}

export function WeirdHintPanel({ state }: { state: WeirdState }) {
  const result = useWeirdAnalysis(state, 'hint');
  return <WeirdAnalysisPanel state={state} mode="hint" result={result} />;
}

export default function WeirdAnalysisPanel({ state, mode, played, progress, result }: {
  state: WeirdState; mode: 'hint' | 'review'; played?: WeirdAction;
  progress?: ReturnType<typeof useReviewJudgment>; result: AnalysisResult;
}) {
  const { locale, t } = useLocale();
  const final = progress?.final;
  const grade = final?.kind ?? final?.estimate;
  const review = final?.review;
  const gap = final && review && final.score !== null && final.playedScore === review.score
    && Math.abs(final.score) < WEIRD_MATE / 2 && Math.abs(review.score) < WEIRD_MATE / 2
    ? final.score - review.score : undefined;
  const points = (score: number) => weirdScoreLabel(state.turn === 'w' ? score : -score);
  const limit = result && result !== 'error' ? result.limitedBy : undefined;
  const limitNote = limit ? t(limit === 'fog' ? 'weirdEngine.limitFog'
    : limit === 'ghost' ? 'weirdEngine.limitGhost' : 'weirdEngine.limitCard') : undefined;

  const ready = result && result !== 'error' ? result : undefined;
  const proof = mode === 'review' ? ready?.turnProof : undefined;
  const suggested = ready?.actionLine ?? ready?.line ?? [];

  // Both numbers come from the same completed iteration as the visible depth,
  // not from a possibly shallower final message after scrubbing back.
  const cardScore = (score: number) => {
    if (Math.abs(score) >= WEIRD_MATE / 2) {
      return t(score > 0 ? 'gameWon' : 'gameLost');
    }
    return (score / 100).toLocaleString(locale, {
      minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero',
    });
  };
  const afterCastle = (previous?: WeirdAction) => previous
    ? isMoveAction(previous) && previous.via === 'forceCastle' : state.extra !== null;
  const display = (action: WeirdAction, extra = state.extra !== null, first = true) => {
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
    if (!isMoveAction(action)) {
      if (action.swap === 'drop') return t('cards.dropNew');
      const card = first && state.cards?.[state.turn].hand[action.swap];
      return `${t('cards.swapTitle')} · #${action.swap + 1}${card ? ' · ' + t(CARD[card].name) : ''}`;
    }
    if (action.via === 'pass') return t(extra ? 'weirdLocal.skipExtraMove' : 'weather.passStunned');
    const ability = action.via ? MOVE_ABILITY[action.via] : undefined;
    const promotion = action.promotion ? `=${action.promotion.toUpperCase()}` : '';
    return `${action.from} → ${action.to}${promotion}${ability ? ` · ${ABILITY_INFO[ability].name}` : ''}`;
  };

  const sequence = (actions: WeirdAction[]) =>
    actions.map((a, i) => display(a, afterCastle(actions[i - 1]), i === 0)).join(' · ');

  return (
    <Panel title={t(mode === 'hint' ? 'puzzleGame.hint' : 'weirdEngine.reviewLine')}>
      {mode === 'hint' && <p className="wcw-note">{t('weirdEngine.visibleHint')}</p>}
      <div role="status">
        {result === 'error' ? t('analysisFailed') : result === undefined ? t('analysisInProgress')
          : suggested.length === 0 ? limitNote ?? t('weirdEngine.noSuggestion')
          : mode === 'hint' ? <strong>{display(suggested[0])}</strong>
          : <ol className="wcw-analysis-line">{suggested.map((action, index) => <li key={index}>{display(action, afterCastle(suggested[index - 1]), index === 0)}</li>)}</ol>}
        {ready && (
          <>
            {suggested.length > 0 && <p className="wcw-note" data-review-search={mode === 'review'
              ? progress?.searching ? 'running' : progress?.interrupted ? 'interrupted' : 'finished' : undefined}>
              Weird · d{ready.depth}/{WEIRD_JUDGE_PROFILES.browser[mode].maxDepth}
              {progress?.searching && <> · {t('weirdEngine.deepening')}</>}
              {progress?.interrupted && <> · {t('analysisFailed')}</>}
            </p>}
            {suggested.length > 0 && limitNote && <p className="wcw-note">{limitNote}</p>}
            {ready.fallback && <p className="wcw-note">{t('weirdEngine.quickHint')}</p>}
            {mode === 'review' && played && isCardAction(played) && ready.keepCard
              && ready.playedScore !== undefined && !ready.limitedBy ? (
                <>
                  <p data-card-comparison>
                    {t('weirdEngine.cardComparison', t(state.turn === 'w' ? 'white' : 'black'),
                      cardScore(ready.playedScore), display(ready.keepCard.move), cardScore(ready.keepCard.score))}
                  </p>
                  {!progress?.searching && ready.playedScore * ready.keepCard.score < 0 && (
                    <p className="wcw-note">{t(ready.playedScore > 0 ? 'weirdReview.cardGain' : 'weirdReview.cardLoss')}</p>
                  )}
                  <p className="wcw-note">{t('weirdEngine.cardEstimate')}</p>
                </>
              ) : !proof && ready.specialActions && <p className="wcw-note">{t('weirdEngine.specialReview')}</p>}
            {played && (
              <section className={isMoveAction(played) ? 'wcw-move-grade' : undefined} data-grade={grade}>
                <p>
                  {t('weirdEngine.playedAction', display(played))}
                  {!proof && isMoveAction(played) && !progress?.searching && (grade && final ? (
                    <> · <MoveIcon kind={grade} /> {final.estimate && '≈ '}{t(KINDS[grade].label)}
                      {final.depth !== ready.depth && <> · d{final.depth}</>}
                    </>
                  ) : <> · {t('noEvaluation')}</>)}
                </p>
                {!proof && ready.playedActionLine && !progress?.searching && (
                  <p className="wcw-note" data-played-continuation>
                    {t('weirdReview.continuation')} · {sequence(ready.playedActionLine)}
                  </p>
                )}
                {proof && (
                  <div data-turn-proof={proof.kind}>
                    <p>{proof.kind === 'continuation'
                      ? t('weirdReview.afterSwap', sequence(proof.defense.slice(1)))
                      : proof.kind === 'escape'
                      ? t('weirdReview.turnEscape', sequence(proof.alternative!))
                      : t(`weirdReview.${proof.kind}`)}</p>
                    {(proof.kind === 'missedDraw' || proof.kind === 'escape') && (
                      <p className="wcw-note">{t('weirdReview.refutation', sequence([...proof.defense, ...proof.reply]))}</p>
                    )}
                  </div>
                )}
                {review && final && (
                  <>
                    {final.estimate && <p className="wcw-note">{t('weirdReview.estimate')}</p>}
                    {review.motif && (grade || review.motif === 'compensation') && <p className="wcw-note">{t(`weirdReview.${review.motif}`)}</p>}
                    {review.weatherLoss && <p className="wcw-note">{t('weirdReview.weatherLoss', review.weatherLoss.join(', '))}</p>}
                    {review.escapedFrom && <p className="wcw-note">{t('weirdReview.escape', review.escapedFrom)}</p>}
                    {review.skipped?.map(color => <p key={color} className="wcw-note">
                      {t('events.skipTurn', t(color === 'w' ? 'white' : 'black'))}
                    </p>)}
                    <dl>
                      <div><dt>{t('weirdReview.immediate')}</dt><dd>{points(review.immediate)}</dd></div>
                      <div><dt>{t('weirdReview.projected')}</dt><dd>{points(review.score)}</dd></div>
                      {gap !== undefined && gap >= 0 && <div><dt>{t('weirdReview.gap')}</dt>
                        <dd>{(gap / 100).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</dd>
                      </div>}
                    </dl>
                    <small>{t('weirdReview.white')} · {t('weirdReview.depth')} {final.depth}</small>
                    {review.line.length > 1 && review.score !== final.score && (
                      <div>
                        <b>{t('weirdReview.continuation')}</b>
                        <ol className="wcw-analysis-line">{review.line.slice(1).map((move, i) =>
                          <li key={i}>{display(move, review.line[i].via === 'forceCastle')}</li>)}</ol>
                      </div>
                    )}
                  </>
                )}
              </section>
            )}
          </>
        )}
      </div>
      {mode === 'hint' && ready?.breakdown && <WeirdScoreDetails data={ready.breakdown} hint />}
    </Panel>
  );
}
