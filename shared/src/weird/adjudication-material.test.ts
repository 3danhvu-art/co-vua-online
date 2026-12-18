import { describe, expect, it } from 'vitest';
import { type Piece, type WeirdState } from './board';
import { type MoveInput, playWeird, weirdReviewLeaf, weirdStatus, weirdViewStatus } from './game';
import { at, setup } from './test-utils';

const drawn = { over: true, winner: null, reason: 'insufficient' };
const controls = [
  ['w', '8/7k/8/8/3B1B2/8/1r6/K7 w - - 0 1', 'd4', 'b2', 'f4', 'e4', 'h7', 'g8'],
  ['b', 'k7/1R6/8/3b1b2/8/8/7K/8 b - - 0 1', 'd5', 'b7', 'f5', 'e5', 'h2', 'g1'],
] as const;
function played(state: WeirdState, move: MoveInput) {
  const result = playWeird(state, move);
  if (!result || result === 'forbidden') throw Error('unexpected illegal move: ' + JSON.stringify(move));
  return result.state;
}
describe('insufficient: bishop square colour is not fixed by unspent variant moves', () => {
  for (const [attacker, fen, from, to, bishop, lateral, king, kingDest] of controls) {
    it(attacker + ' actual capture, legal reply, Quick Feet changes colour', () => {
      let s = setup(fen, { [bishop]: ['quick'] });
      s = played(s, { from, to });
      expect(weirdStatus(s).over).toBe(false);
      expect(weirdReviewLeaf(s).status.over).toBe(false);
      expect(weirdViewStatus(s, attacker).over).toBe(false);
      s = played(s, { from: king, to: kingDest });
      s = played(s, { from: bishop, to: lateral, via: 'quick' });
      expect(at(s, lateral)?.spent).toContain('quick');
      expect(weirdStatus(s).over).toBe(false); // now opposite-colour bishops, even though Quick is spent
    });
    it(attacker + ' spent Quick / absent Quick: same-colour ending is still drawn', () => {
      for (const patch of [ { abilities: [] }, { abilities: ['quick'], spent: ['quick'] } ] satisfies Partial<Piece>[]) {
        const s = played(setup(fen, {}, { [bishop]: patch }), { from, to });
        expect(weirdStatus(s)).toEqual(drawn);
        expect(playWeird(s, { from: king, to: kingDest })).toBe(null);
      }
    });
  }
  it('same colour with other verified hue-changing board moves: Bash and post-shield orthogonal step', () => {
    const fen = '8/7k/8/8/5B2/8/1B6/K7 w - - 0 1';
    const bash = setup(fen, { f4: ['bash'] });
    expect(at(played(bash, { from: 'f4', to: 'f5', via: 'bash' }), 'f5')?.spent).toContain('bash');
    const quiet = setup(fen, {}, { f4: { labQuiet: true } });
    expect(at(played(quiet, { from: 'f4', to: 'e4' }), 'e4')?.type).toBe('b');
    expect(weirdStatus(setup(fen, { f4: ['jump'] }))).toEqual(drawn); // bishop Jump stays on diagonals
    expect(weirdStatus(setup(fen, {}, { f4: { labResume: true } }))).toEqual(drawn); // step already used
  });
  it('keeps classical insufficient material in unmodified positions', () => {
    for (const fen of ['8/7k/8/8/8/8/8/K7 w - - 0 1', '8/7k/8/8/3B4/8/8/K7 w - - 0 1',
      '8/7k/8/8/3N4/8/8/K7 w - - 0 1']) expect(weirdStatus(setup(fen))).toEqual(drawn);
    // A lone bishop changing its own square colour still has no second mate piece.
    expect(weirdStatus(setup('8/7k/8/8/3B4/8/8/K7 w - - 0 1', { d4: ['quick'] }))).toEqual(drawn);
  });
});
