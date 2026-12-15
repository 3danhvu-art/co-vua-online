import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useMemo, useRef, useState } from 'react';

export type EventPhase = 'preview' | 'upcoming' | 'earning' | 'spend' | 'closed';
export type EventMode = 'timed' | 'recurring' | 'permanent';
export type EventAction =
  | { kind: 'claim' }
  | { kind: 'draw' }
  | { kind: 'exchange'; itemId: string }
  | { kind: 'solve'; challengeId: string; moves: string[] };

type DrawItem = { id: string; name: string; chance: number; duplicateCoins: number };
type ShopItem = { id: string; name: string; cost: number };
type Milestone = { points: number; name: string; coins?: number; tickets?: number; item?: string | null };
export type EventProgressResponse = {
  ok: boolean;
  code: string;
  result?: { itemId?: string; name?: string; duplicate?: boolean; coins?: number };
  progress: {
    eventId: string;
    phase: EventPhase;
    points: number;
    todayPoints: number;
    coins: number;
    tickets: number;
    owns: string[];
    ownedRewards: { id: string; name: string }[];
    claimedToday: boolean;
    loginCount: number;
    canClaim: boolean;
    completed: string[];
    earned: number[];
    weekStartsAt: string | null;
    earnStartsAt: string | null;
    earnEndsAt: string | null;
    spendEndsAt: string | null;
  };
  catalog: {
    mode: EventMode;
    active: boolean;
    drawPool: DrawItem[];
    shop: ShopItem[];
    milestones: Milestone[];
    onlineRewardsAvailable: false;
    dailyCap: number | null;
    daily: { coins: number; tickets: number; limit: number | null };
  };
};
type Status = 'signed-out' | 'loading' | 'ready' | 'unavailable';
type Scope = { eventId: string; client: SupabaseClient; userId: string };
type View = {
  scope: Scope | null;
  data: EventProgressResponse | null;
  status: Status;
  pending: boolean;
  error: string | null;
};
type Operation = { requestId: string };
type InFlight = { scope: Scope; revision: number; reading: boolean; submitting: boolean };
const eventPhases = new Set(['preview', 'upcoming', 'earning', 'spend', 'closed']);
const eventModes = new Set(['timed', 'recurring', 'permanent']);
const ints = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const strings = (v: unknown) => Array.isArray(v) && v.every((item) => typeof item === 'string');
const obj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const date = (v: unknown) => v === null || (typeof v === 'string' && Number.isFinite(Date.parse(v)));

export function decodeEventResponse(value: unknown, eventId: string): EventProgressResponse | null {
  if (!obj(value) || typeof value.ok !== 'boolean' || typeof value.code !== 'string') return null;
  const { progress, catalog } = value;
  if (!obj(progress) || !obj(catalog) || progress.eventId !== eventId) return null;
  if (typeof progress.phase !== 'string' || !eventPhases.has(progress.phase) ||
    typeof catalog.mode !== 'string' || !eventModes.has(catalog.mode) ||
    typeof catalog.active !== 'boolean' || catalog.onlineRewardsAvailable !== false ||
    typeof progress.canClaim !== 'boolean' || typeof progress.claimedToday !== 'boolean' ||
    (catalog.dailyCap !== null && !ints(catalog.dailyCap)) || !obj(catalog.daily) ||
    !ints(catalog.daily.coins) || !ints(catalog.daily.tickets) ||
    (catalog.daily.limit !== null && !ints(catalog.daily.limit))) return null;
  if (![progress.points, progress.todayPoints, progress.coins, progress.tickets, progress.loginCount].every(ints) ||
    ![progress.owns, progress.completed].every(strings) ||
    !Array.isArray(progress.ownedRewards) || !progress.ownedRewards.every((x) =>
      obj(x) && typeof x.id === 'string' && typeof x.name === 'string') ||
    !Array.isArray(progress.earned) || !progress.earned.every(ints) ||
    ![progress.weekStartsAt, progress.earnStartsAt, progress.earnEndsAt, progress.spendEndsAt].every(date)) return null;
  if (!Array.isArray(catalog.drawPool) || !catalog.drawPool.every((x) =>
    obj(x) && typeof x.id === 'string' && typeof x.name === 'string' &&
    typeof x.chance === 'number' && Number.isFinite(x.chance) && x.chance > 0 && x.chance <= 100 && ints(x.duplicateCoins)) ||
    !Array.isArray(catalog.shop) || !catalog.shop.every((x) =>
      obj(x) && typeof x.id === 'string' && typeof x.name === 'string' && ints(x.cost)) ||
    !Array.isArray(catalog.milestones) || !catalog.milestones.every((x) =>
      obj(x) && ints(x.points) && typeof x.name === 'string')) return null;
  return value as EventProgressResponse;
}

export function actionAllowed(result: EventProgressResponse | null, action: EventAction): boolean {
  if (!result?.catalog.active) return false;
  const { phase } = result.progress;
  return phase === 'earning' || (phase === 'spend' && (action.kind === 'draw' || action.kind === 'exchange'));
}

export function eventActionInput(eventId: string, action: EventAction, requestId: string) {
  return {
    p_event_id: eventId,
    p_action: action.kind,
    p_request_id: requestId,
    p_value: action.kind === 'solve' ? action.challengeId : action.kind === 'exchange' ? action.itemId : null,
    p_solution: action.kind === 'solve' ? [...action.moves] : null,
  };
}

/** Account- and event-scoped. The browser never creates rewards or controls server time. */
export function useEventProgress(eventId: string | null, client: SupabaseClient | null, userId?: string | null) {
  const scope = useMemo<Scope | null>(() => client && userId && eventId ? { client, userId, eventId } : null,
    [client, userId, eventId]);
  const [view, setView] = useState<View>({ scope: null, data: null, status: 'signed-out', pending: false, error: null });
  const current = useRef<InFlight | null>(null);
  const retry = useRef(new Map<string, Operation>());
  const data = view.scope === scope ? view.data : null;

  useEffect(() => {
    if (!scope) return;
    const run: InFlight = { scope, revision: 0, reading: false, submitting: false };
    current.current = run;
    setView({ scope, data: null, status: 'loading', pending: false, error: null });

    async function refresh() {
      if (!scope || current.current !== run || run.submitting || run.reading) return;
      const version = ++run.revision;
      run.reading = true;
      try {
        const response = await scope.client.rpc('event_progress', { p_event_id: scope.eventId });
        const decoded = response.error ? null : decodeEventResponse(response.data, scope.eventId);
        if (!decoded?.ok) throw new Error('event_progress_unavailable');
        if (current.current !== run || run.revision !== version) return;
        setView({ scope, data: decoded, status: 'ready', pending: false, error: null });
      } catch {
        if (current.current !== run || run.revision !== version) return;
        setView({ scope, data: null, status: 'unavailable', pending: false, error: 'unavailable' });
      } finally {
        run.reading = false;
      }
    }
    const refreshVisible = () => { if (document.visibilityState !== 'hidden') void refresh(); };
    void refresh();
    window.addEventListener('focus', refreshVisible);
    document.addEventListener('visibilitychange', refreshVisible);
    const timer = window.setInterval(refreshVisible, 60_000);
    return () => {
      if (current.current === run) current.current = null;
      window.removeEventListener('focus', refreshVisible);
      document.removeEventListener('visibilitychange', refreshVisible);
      window.clearInterval(timer);
    };
  }, [scope]);

  async function submit(action: EventAction): Promise<EventProgressResponse | null> {
    const run = current.current;
    if (!scope || !run || run.scope !== scope || run.submitting || !actionAllowed(data, action)) return null;
    const fingerprint = JSON.stringify(action);
    const key = JSON.stringify([scope.userId, scope.eventId, fingerprint]);
    // A retry after a lost response must not spend a second ticket or issue another grant.
    let operation = retry.current.get(key);
    if (!operation) {
      operation = { requestId: crypto.randomUUID() };
      retry.current.set(key, operation);
    }
    run.submitting = true;
    run.revision++;
    setView((old) => old.scope === scope ? { ...old, pending: true, error: null } : old);
    try {
      const response = await scope.client.rpc('event_action', eventActionInput(scope.eventId, action, operation.requestId));
      const decoded = response.error ? null : decodeEventResponse(response.data, scope.eventId);
      if (!decoded) throw new Error('event_action_unavailable');
      retry.current.delete(key);
      if (current.current !== run) return null;
      setView({ scope, data: decoded, status: 'ready', pending: false, error: decoded.ok ? null : decoded.code });
      return decoded;
    } catch {
      if (current.current === run) {
        setView((old) => old.scope === scope ? { ...old, pending: false, error: 'unavailable' } : old);
      }
      return null;
    } finally {
      run.submitting = false;
    }
  }

  const status: Status = !scope ? client && eventId && userId === undefined ? 'loading' : 'signed-out'
    : view.scope === scope ? view.status : 'loading';
  return { data, status, pending: !!scope && view.scope === scope && view.pending,
    error: view.scope === scope ? view.error : null, submit };
}
