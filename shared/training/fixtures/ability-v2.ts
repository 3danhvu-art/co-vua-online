import type { AbilityCode } from '../../src/weird/board';
import type { MoveInput } from '../../src/weird/game';
import type { WeirdEvent } from '../../src/weird/moves';

export const capture = '4k3/8/8/3n4/8/2N5/8/4K3 w - - 0 1';
export const abilityCases: { ability: AbilityCode; fen: string; loadout: Record<string, AbilityCode[]>; move: MoveInput; event: WeirdEvent['type'] }[] = [
  { ability: 'shield', fen: capture, loadout: { d5: ['shield'] }, move: { from: 'c3', to: 'd5' }, event: 'shield' },
  { ability: 'break', fen: capture, loadout: { c3: ['break'], d5: ['shield'] }, move: { from: 'c3', to: 'd5' }, event: 'ignore' },
  { ability: 'jump', fen: '4k3/8/3p4/8/8/3P4/8/3RK3 w - - 0 1', loadout: { d1: ['jump'] }, move: { from: 'd1', to: 'd6', via: 'jump' }, event: 'capture' },
  { ability: 'boom', fen: '7k/8/8/3p4/2N1P3/8/8/3QK3 w - - 0 1', loadout: { d5: ['boom'] }, move: { from: 'd1', to: 'd5' }, event: 'boom' },
  { ability: 'confident', fen: '7k/8/p7/3p4/2P5/2N5/8/7K w - - 0 1', loadout: { c3: ['confident'] }, move: { from: 'c3', to: 'd5' }, event: 'boost' },
  { ability: 'zombie', fen: '7k/8/8/3p4/8/8/Q7/7K w - - 0 1', loadout: { d5: ['zombie'] }, move: { from: 'a2', to: 'd5' }, event: 'zombie' },
  { ability: 'castle', fen: '4kr2/8/8/8/8/8/8/4K2R w K - 0 1', loadout: { h1: ['castle'] }, move: { from: 'e1', to: 'g1', via: 'forceCastle' }, event: 'ability' },
  { ability: 'struggle', fen: '3b3k/8/1pp5/2p5/K1P4r/N7/8/2n5 b - - 0 1', loadout: { b6: ['boom'], a3: ['struggle'] }, move: { from: 'b6', to: 'b5' }, event: 'crown' },
  { ability: 'quick', fen: '4k3/8/8/8/8/8/2p5/2B1K3 w - - 0 1', loadout: { c1: ['quick'] }, move: { from: 'c1', to: 'c2', via: 'quick' }, event: 'capture' },
  { ability: 'fear', fen: 'Q7/8/3k4/8/8/8/8/n6K w - - 0 1', loadout: { a1: ['fear'] }, move: { from: 'a8', to: 'a1' }, event: 'fear' },
  { ability: 'bash', fen: '4k3/8/8/4n3/4P3/8/8/4K3 w - - 0 1', loadout: { e4: ['bash'] }, move: { from: 'e4', to: 'e5', via: 'bash' }, event: 'push' },
];
