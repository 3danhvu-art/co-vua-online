import { describe, expect, it } from 'vitest';
import { type AbilityCode, nameOf, parseSquare, type WeirdState } from '../board';
import { legalMoves, newWeirdGame, playWeird, type MoveInput, type Played, withSeen } from '../game';
import { attacks } from '../moves';
import { at, setup, withWeather } from '../test-utils';
import { weirdView } from '../view';

const fixtures = [
  { fen: '7k/8/8/3r4/3P4/2N5/R7/4K3 w - - 0 1', source: 'c3', guard: 'd5', step: 'd6', far: 'd7', capture: 'd4', check: 'e5', attackerKing: 'e1', attackerKingStep: 'f1', otherDefender: 'h8', otherDefenderStep: 'g8' },
  { fen: '4k3/r7/2n5/3p4/3R4/8/8/7K b - - 0 1', source: 'c6', guard: 'd4', step: 'd3', far: 'd2', capture: 'd5', check: 'e4', attackerKing: 'e8', attackerKingStep: 'f8', otherDefender: 'h1', otherDefenderStep: 'g1' },
] as const;

function made(fen: string, abilities: Record<string, AbilityCode[]> = {}): WeirdState {
  return withSeen({ ...setup(fen, abilities), guardRules: 2 });
}
function play(state: WeirdState, from: string, to: string): Played {
  const move: MoveInput = { from, to };
  const result = playWeird(state, move);
  if (!result || result === 'forbidden') throw new Error('Không đi được ' + JSON.stringify(move));
  return result;
}
const can = (state: WeirdState, from: string, to?: string) =>
  legalMoves(state).some((m) => nameOf(m.from) === from && (to === undefined || nameOf(m.to) === to));

describe('guard rules v2 opt-in', () => {
  it('keeps old creation/replay default while exposing explicit opt-in', () => {
    expect(newWeirdGame({ w: {}, b: {} }).guardRules).toBeUndefined();
    expect(newWeirdGame({ w: {}, b: {} }, { guardRules: 2 }).guardRules).toBe(2);
    const f = fixtures[0];
    const result = play(setup(f.fen, { [f.guard]: ['shield'] }), f.source, f.guard);
    expect(at(result.state, f.guard)).toMatchObject({ wait: 1, spent: ['shield'] });
    expect(at(result.state, f.guard)?.shieldLimited).toBeUndefined();
    expect(can(result.state, f.guard)).toBe(false);
  });

  it.each(fixtures)('Shield allows exactly one legal quiet square and forbids an expiring check: $guard', (f) => {
    const result = play(made(f.fen, { [f.guard]: ['shield'] }), f.source, f.guard);
    const s = result.state;
    expect(s.guardRules).toBe(2);
    expect(at(s, f.source)?.id).toBe(f.source);
    expect(at(s, f.guard)).toMatchObject({ wait: 0, shieldLimited: true, spent: ['shield'] });
    expect(result.events).toContainEqual({ type: 'shield', piece: f.guard, by: f.source, square: f.guard, against: 'capture' });
    expect(result.events.some(({ type }) => type === 'capture')).toBe(false);
    expect(attacks(s.board, parseSquare(f.guard)!)).toEqual([]);
    expect(can(s, f.guard, f.step)).toBe(true);
    expect(can(s, f.guard, f.far)).toBe(false);
    expect(can(s, f.guard, f.capture)).toBe(false);
    expect(can(s, f.guard, f.check)).toBe(false);
    expect(can(s, f.otherDefender, f.otherDefenderStep)).toBe(true);
    expect(at(weirdView(s, s.turn === 'w' ? 'b' : 'w'), f.guard)?.shieldLimited).toBe(true);
    const stepped = play(s, f.guard, f.step).state;
    expect(at(stepped, f.step)?.shieldLimited).toBeUndefined();
    const replied = play(stepped, f.attackerKing, f.attackerKingStep).state;
    expect(can(replied, f.step, f.capture)).toBe(true);
  });

  it.each(fixtures)('Phản Chấn blocks once and locks only the attacker on its next owner turn: $guard', (f) => {
    const before = made(f.fen, { [f.guard]: ['recoil'] });
    expect(at(weirdView(before, before.turn), f.guard)?.abilities).toEqual([]);
    const hit = play(before, f.source, f.guard);
    expect(at(hit.state, f.guard)).toMatchObject({ id: f.guard, spent: ['recoil'], shown: ['recoil'] });
    expect(at(hit.state, f.source)).toMatchObject({ id: f.source, recoilStun: true, stun: 0 });
    expect(hit.events).toContainEqual({ type: 'recoil', piece: f.guard, target: f.source, square: f.guard, at: f.source, pierced: false });
    expect(hit.events.some(({ type }) => type === 'capture')).toBe(false);
    const ownerTurn = play(hit.state, f.otherDefender, f.otherDefenderStep).state;
    expect(can(ownerTurn, f.source)).toBe(false);
    expect(can(ownerTurn, f.attackerKing, f.attackerKingStep)).toBe(true);
    const ownerDone = play(ownerTurn, f.attackerKing, f.attackerKingStep).state;
    expect(at(ownerDone, f.source)?.recoilStun).toBeUndefined();
    const later = play(ownerDone, f.otherDefenderStep, f.otherDefender).state;
    const taken = play(later, f.source, f.guard);
    expect(at(taken.state, f.guard)?.id).toBe(f.source);
    expect(taken.events.some(({ type }) => type === 'recoil')).toBe(false);
  });

  it.each(fixtures)('Break penetrates and still takes recoil on the landing square: $guard', (f) => {
    const result = play(made(f.fen, { [f.source]: ['break'], [f.guard]: ['recoil'] }), f.source, f.guard);
    expect(at(result.state, f.source)).toBeNull();
    expect(at(result.state, f.guard)).toMatchObject({ id: f.source, recoilStun: true, spent: ['break'], stun: 0 });
    expect(result.events).toContainEqual({ type: 'capture', piece: f.source, target: f.guard, square: f.guard });
    expect(result.events).toContainEqual({ type: 'recoil', piece: f.guard, target: f.source, square: f.guard, at: f.guard, pierced: true });
    const toAttacker = play(result.state, f.otherDefender, f.otherDefenderStep).state;
    expect(can(toAttacker, f.guard)).toBe(false);
  });

  it('keeps recoil through the weather tick on the action that applied it', () => {
    const f = fixtures[0];
    const fixture = withWeather(made(f.fen, { [f.guard]: ['recoil'] }), { kind: 'ice', next: 99 });
    const hit = play(fixture, f.source, f.guard);
    expect(hit.state.weather?.ply).toBe(1);
    expect(at(hit.state, f.source)?.recoilStun).toBe(true);
    const next = play(hit.state, f.guard, f.step);
    expect(next.state.weather?.ply).toBe(2);
    expect(at(next.state, f.source)?.recoilStun).toBe(true);
    expect(can(next.state, f.source)).toBe(false);
  });
});
