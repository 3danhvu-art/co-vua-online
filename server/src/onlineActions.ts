import type { ActionReceipt, ActionScope, Color, GameSyncRequest, MoveAction, MoveRequest } from 'shared';
import { hasOnlyKeys, isObjectPayload, validGameId, validSquare } from './security';

function readSquares({ gameId, from, to, promotion }: Record<string, unknown>): MoveRequest | null {
  if (!validGameId(gameId) || !validSquare(from) || !validSquare(to)) return null;
  if (promotion !== undefined && (typeof promotion !== 'string' || !['q', 'r', 'b', 'n'].includes(promotion))) return null;
  return { gameId, from, to, promotion: promotion as MoveRequest['promotion'] };
}

export function parseMove(data: unknown): MoveRequest | null {
  if (!isObjectPayload(data) || !hasOnlyKeys(data, ['gameId', 'from', 'to', 'promotion'])) return null;
  return readSquares(data);
}

function validActionId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value);
}

export function actionScope(data: unknown): ActionScope {
  return isObjectPayload(data)
    ? { gameId: validGameId(data.gameId) ? data.gameId : '', actionId: validActionId(data.actionId) ? data.actionId : '' }
    : { gameId: '', actionId: '' };
}

export function parseAction(data: unknown): MoveAction | null {
  if (!isObjectPayload(data) || !hasOnlyKeys(data, ['gameId', 'actionId', 'expectedRevision', 'from', 'to', 'promotion'])) return null;
  const { actionId, expectedRevision } = data;
  if (!validActionId(actionId) || typeof expectedRevision !== 'number' || !Number.isSafeInteger(expectedRevision) || expectedRevision < 0) return null;
  const move = readSquares(data);
  return move ? { ...move, actionId, expectedRevision } : null;
}

export function parseSync(data: unknown): GameSyncRequest | null {
  if (!isObjectPayload(data) || !hasOnlyKeys(data, ['gameId', 'actionId'])) return null;
  if (!validGameId(data.gameId) || (data.actionId !== undefined && !validActionId(data.actionId))) return null;
  return { gameId: data.gameId, actionId: data.actionId };
}

const actionFingerprint = (move: MoveAction) => JSON.stringify([move.expectedRevision, move.from, move.to, move.promotion ?? null]);

/** Held only for this one match, separately per authenticated player. Never evict a receipt and reapply its old ID. */
export class ActionLedger {
  private readonly receipts: Record<Color, Map<string, { fingerprint: string; receipt: ActionReceipt }>> = { w: new Map(), b: new Map() };

  lookup(color: Color, action: MoveAction): ActionReceipt | 'conflict' | undefined {
    const stored = this.receipts[color].get(action.actionId);
    if (!stored) return undefined;
    return stored.fingerprint === actionFingerprint(action) ? stored.receipt : 'conflict';
  }

  receipt(color: Color, actionId?: string): ActionReceipt | null {
    return (actionId && this.receipts[color].get(actionId)?.receipt) || null;
  }

  hasSpace(color: Color): boolean {
    return this.receipts[color].size < 8_192;
  }

  record(color: Color, move: MoveAction, receipt: ActionReceipt): ActionReceipt {
    this.receipts[color].set(move.actionId, { fingerprint: actionFingerprint(move), receipt });
    return receipt;
  }
}
