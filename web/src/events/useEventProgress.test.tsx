// @vitest-environment jsdom
import type { SupabaseClient } from '@supabase/supabase-js';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { actionAllowed, decodeEventResponse, eventActionInput, useEventProgress, type EventProgressResponse } from './useEventProgress';

const reply = (eventId = 'weird-mastery'): EventProgressResponse => ({
  ok: true, code: 'ok',
  progress: { eventId, phase: 'earning', points: 20, todayPoints: 20, coins: 20, tickets: 1,
    owns: [], ownedRewards: [], claimedToday: false, canClaim: true, loginCount: 0, completed: [], earned: [],
    weekStartsAt: null, earnStartsAt: null, earnEndsAt: null, spendEndsAt: null },
  catalog: { mode: 'permanent', active: true, onlineRewardsAvailable: false,
    dailyCap: null, daily: { coins: 20, tickets: 1, limit: 3 }, drawPool: [], shop: [], milestones: [] },
});

afterEach(cleanup);

describe('event reward client/transport boundary', () => {
  it('never serializes client-supplied event time, player, balances or points', () => {
    expect(eventActionInput('weird-mastery', {kind: 'solve', challengeId: 'solo1', moves: ['move:e1:e2']}, 'request')).toEqual({
      p_event_id:'weird-mastery', p_action:'solve', p_request_id:'request',
      p_value:'solo1', p_solution:['move:e1:e2'],
    });
  });

  it('rejects foreign event or unrecognized snapshots and respects preview and spend-only', () => {
    expect(decodeEventResponse(reply('other'), 'weird-mastery')).toBeNull();
    expect(decodeEventResponse({ ok:true }, 'weird-mastery')).toBeNull();
    const snapshot = reply();
    snapshot.catalog.active = false;
    expect(actionAllowed(snapshot, {kind:'draw'})).toBe(false);
    snapshot.catalog.active = true;
    snapshot.progress.phase = 'spend';
    expect(actionAllowed(snapshot, {kind:'claim'})).toBe(false);
    expect(actionAllowed(snapshot, {kind:'draw'})).toBe(true);
    expect(actionAllowed(snapshot, {kind:'exchange', itemId:'one'})).toBe(true);
  });

  it('does not fetch or submit while the visitor is signed out', async () => {
    const rpc = vi.fn();
    const client = { rpc } as unknown as SupabaseClient;
    const { result } = renderHook(() => useEventProgress('weird-mastery', client, null));
    expect(result.current.status).toBe('signed-out');
    await act(async () => { await result.current.submit({kind:'draw'}); });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('retains the original request id on a lost draw response and never sends a second in-flight draw', async () => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: reply(), error: null })
      .mockRejectedValueOnce(new Error('network dropped'))
      .mockResolvedValueOnce({ data: reply(), error: null });
    const client = { rpc } as unknown as SupabaseClient;
    const { result } = renderHook(() => useEventProgress('weird-mastery', client, 'u1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(async () => {
      await Promise.all([result.current.submit({kind:'draw'}), result.current.submit({kind:'draw'})]);
    });
    expect(rpc).toHaveBeenCalledTimes(2);
    await act(async () => { await result.current.submit({kind:'draw'}); });
    expect(rpc).toHaveBeenCalledTimes(3);
    expect(rpc.mock.calls[1][1].p_request_id).toEqual(rpc.mock.calls[2][1].p_request_id);
  });

  it('discards an outstanding response on account switch', async () => {
    let first!: (v: unknown) => void;
    const rpc = vi.fn().mockReturnValueOnce(new Promise((resolve) => { first = resolve; }))
      .mockResolvedValueOnce({ data:reply(), error:null });
    const client = { rpc } as unknown as SupabaseClient;
    const { result, rerender } = renderHook(({ user }: {user: string | null}) => useEventProgress('weird-mastery', client, user),
      { initialProps:{user:'one'} as {user: string | null} });
    rerender({user:'two'});
    const expired = reply();
    expired.progress.coins = 999;
    await act(async () => { first({ data:expired, error:null }); });
    await waitFor(() => expect(result.current.data?.progress.coins).toBe(20));
    rerender({user:null});
    expect(result.current.data).toBeNull();
  });
});
