import type { GameSnapshot, GameSyncReply, MoveAction } from 'shared';
import { describe, expect, it } from 'vitest';
import { initialState, type OnlineEvent, type OnlineState, reduce } from './state';

const request: MoveAction = { gameId: 'g1', actionId: 'move-e4', expectedRevision: 0, from: 'e2', to: 'e4' };
const scope = { gameId: request.gameId, actionId: request.actionId };
const snapshot = (patch: Partial<GameSnapshot> = {}): GameSnapshot => ({
  id: scope.gameId, revision: 0,
  white: { userId: 'u1', name: 'An', rating: 1200 },
  black: { userId: 'u2', name: 'Bình', rating: 1200 },
  moves: [], clock: { w: 600_000, b: 600_000 }, drawOffer: null, result: null,
  ...patch,
});
const board = (game: GameSnapshot = snapshot(), at = 100): OnlineEvent => ({ type: 'game', game, you: 'w', at });
const send = (legacy = false): OnlineEvent => ({ type: 'optimistic', moves: ['e4'], pending: { request, phase: 'sending', legacy } });
const run = (...events: OnlineEvent[]): OnlineState => events.reduce(reduce, initialState);
const sync = (reply: GameSyncReply): OnlineEvent => ({ type: 'move-sync', scope, reply, at: 500 });
const begin = () => run(board(), send());

describe('Basic Online action reconciliation', () => {
  it('finishes the matching older ACK without rolling back the newer board or clock', () => {
    const advanced = snapshot({ revision: 2, moves: ['e4', 'e5'], clock: { w: 598_000, b: 597_000 } });
    const pending = reduce(begin(), board(advanced, 300));
    expect(pending.game?.pending?.request).toBe(request);
    const acked = reduce(pending, { type: 'move-ack', receipt: { ...scope, ok: true, revision: 1 } });
    expect(acked.game).toMatchObject({ snapshot: advanced, at: 300, pending: null, optimistic: null });
  });

  it('ignores ACKs from another game or action, including not-found and session-replaced replies', () => {
    const pending = begin();
    expect(reduce(pending, { type: 'move-ack', receipt: { ...scope, gameId: 'old', ok: false, revision: null, reason: 'not_found' } })).toBe(pending);
    expect(reduce(pending, { type: 'move-ack', receipt: { ...scope, actionId: 'old', ok: false, revision: null, reason: 'session_replaced' } })).toBe(pending);
  });

  it('keeps the authoritative snapshot and timestamp when a same or older revision arrives', () => {
    const advanced = snapshot({ revision: 2, moves: ['e4', 'e5'], clock: { w: 598_000, b: 597_000 } });
    const current = run(board(advanced, 300));
    expect(reduce(current, board({ ...advanced, clock: { w: 600_000, b: 600_000 } }, 900)).game).toBe(current.game);
    expect(reduce(current, board(snapshot({ revision: 1, moves: ['e4'] }), 1000)).game).toBe(current.game);
  });

  it('discards an explicitly rejected move and releases the original turn', () => {
    const state = reduce(begin(), { type: 'move-ack', receipt: { ...scope, ok: false, revision: 0, reason: 'illegal_move' } });
    expect(state.game).toMatchObject({ snapshot: { moves: [], revision: 0 }, pending: null, optimistic: null, issue: 'online.moveRejected' });
  });

  it('waits for authoritative state when the ACK arrives before its board frame', () => {
    const state = reduce(begin(), { type: 'move-ack', receipt: { ...scope, ok: true, revision: 1 } });
    expect(state.game).toMatchObject({ snapshot: { moves: [] }, pending: { phase: 'syncing' }, optimistic: null });
  });

  it('keeps the same request through sync and retry, then installs the recovered board', () => {
    const syncing = reduce(begin(), { type: 'move-phase', scope, phase: 'syncing' });
    expect(syncing.game).toMatchObject({ pending: { request, phase: 'syncing' }, optimistic: null });
    const retrying = reduce(syncing, sync({ gameId: scope.gameId, ok: false, reason: 'rate_limited' }));
    expect(retrying.game?.pending).toEqual({ request, legacy: false, phase: 'retry' });
    const recovered = snapshot({ revision: 1, moves: ['e4'] });
    const state = reduce(retrying, sync({ gameId: scope.gameId, ok: true, snapshot: recovered, you: 'w', action: { ...scope, ok: true, revision: 1 } }));
    expect(state.game).toMatchObject({ snapshot: recovered, at: 500, pending: null, optimistic: null, issue: null });
  });

  it('ignores a foreign response and retries a mislabeled snapshot instead of clearing the move', () => {
    const pending = begin();
    expect(reduce(pending, sync({ gameId: 'old', ok: false, reason: 'not_found' }))).toBe(pending);
    const malformed = reduce(pending, sync({ gameId: scope.gameId, ok: true, snapshot: snapshot({ id: 'old' }), you: 'w', action: null }));
    expect(malformed.game).toMatchObject({ snapshot: { id: scope.gameId }, pending: { request, phase: 'retry' } });
  });

  it('clears a missing match and makes session replacement sticky, even with subsequent events', () => {
    const missing = reduce(begin(), sync({ gameId: scope.gameId, ok: false, reason: 'not_found' }));
    expect(missing).toMatchObject({ game: null, notice: 'online.gameNotFound' });
    const replaced = reduce(begin(), sync({ gameId: scope.gameId, ok: false, reason: 'session_replaced' }));
    expect(replaced).toMatchObject({ connection: 'replaced', game: { pending: null, optimistic: null } });
    expect(reduce(reduce(replaced, board(snapshot({ revision: 1, moves: ['e4'] }))), { type: 'connection', status: 'connecting' })).toBe(replaced);
  });

  it('reports an unavailable saved match after reload, but not on an ordinary empty session', () => {
    expect(run({ type: 'ready', hasGame: false, resumeGameId: 'previous-match' }))
      .toMatchObject({ ready: true, game: null, notice: 'online.gameNotFound' });
    expect(run({ type: 'ready', hasGame: false })).toMatchObject({ ready: true, game: null, notice: null });
  });

  it('supports a legacy server snapshot without revisions', () => {
    const previous = snapshot({ revision: undefined });
    const state = run(board(previous), send(true), board({ ...previous, moves: ['e4'] }, 300));
    expect(state.game).toMatchObject({ snapshot: { moves: ['e4'] }, at: 300, pending: null, optimistic: null });
  });

  it('keeps a terminal frame received while syncing, including its exact review history', () => {
    const final = snapshot({ revision: 4, moves: ['f3', 'e5', 'g4', 'Qh4#'], result: { winner: 'b', reason: 'checkmate' } });
    const finished = reduce(begin(), sync({ gameId: scope.gameId, ok: true, snapshot: final, you: 'w', action: null }));
    expect(finished.game).toMatchObject({ snapshot: final, pending: null, optimistic: null, issue: null });
    const late = board(snapshot({ revision: 3, moves: final.moves.slice(0, 3) }), 999);
    expect(reduce(reduce(finished, late), { type: 'ready', hasGame: false }).game?.snapshot).toBe(final);
  });
});
