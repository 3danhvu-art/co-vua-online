import type { Color, PieceType } from 'shared';

type ByPiece = Partial<Record<PieceType, `skin-${string}`>>;
type Cue = `skin-${string}`;
type Voice = 'sakura' | 'pet' | 'crimson' | 'white' | 'black' | 'sun' | 'moon';
type Side = { voice: Voice; move: Cue; capture: Cue; check?: Cue; captures?: ByPiece; checks?: ByPiece };
const sakura = { voice: 'sakura', move: 'skin-sakura-move', capture: 'skin-sakura-capture', check: 'skin-sakura-check' } as const;
const pet = {
  voice: 'pet', move: 'skin-pet-move', capture: 'skin-pet-capture',
  checks: { q: 'skin-pet-check-q', r: 'skin-pet-check-r', b: 'skin-pet-check-b', n: 'skin-pet-check-n', p: 'skin-pet-check-p' },
} as const;
const crimson = (side: Color) => ({
  voice: 'crimson', move: 'skin-crimson-move', capture: 'skin-crimson-capture', check: 'skin-crimson-check',
  captures: {
    k: 'skin-crimson-royal', q: 'skin-crimson-royal', b: 'skin-crimson-bishop',
    n: 'skin-crimson-knight', p: `skin-crimson-pawn-${side}`,
  },
} as const);
const celestial = (name: 'sun' | 'moon') => ({
  voice: name, move: `skin-${name}-move`, capture: `skin-${name}-capture`, check: `skin-${name}-check`,
  captures: { b: `skin-${name}-light`, n: `skin-${name}-light`, p: `skin-${name}-light` },
} as const);
const cues: Record<string, Record<Color, Side>> = {
  'sakura-blossom': { w: sakura, b: sakura },
  'royal-crimson': { w: crimson('w'), b: crimson('b') },
  'pet-board': { w: pet, b: pet },
  'horrorfic-chess': {
    w: { voice: 'white', move: 'skin-horror-move-w', capture: 'skin-horror-capture-w', check: 'skin-white-check' },
    b: { voice: 'black', move: 'skin-horror-move-b', capture: 'skin-horror-capture-b', check: 'skin-black-check' },
  },
  'sun-moon-goddess': { w: celestial('sun'), b: celestial('moon') },
};
export type SkinSfxName = Cue;

function forSkin(id: string) {
  return Object.hasOwn(cues, id) ? cues[id] : undefined;
}

export function skinMoveSfx(id: string, side: Color, action: 'move' | 'capture' | 'check', piece?: PieceType) {
  const set = forSkin(id)?.[side];
  if (!set) return action;
  if (action === 'check') return (piece && set.checks?.[piece]) ?? set.check ?? 'check';
  if (action === 'capture' && piece) return set.captures?.[piece] ?? set.capture;
  return set[action];
}

type Ending = 'win' | 'lose' | 'draw';
const endings: Ending[] = ['win', 'lose', 'draw'];

export function promotionSfx(id: string, side: Color): Cue | 'promote' {
  const voice = forSkin(id)?.[side].voice;
  return voice ? `skin-${voice}-promote` : 'promote';
}

export function resultSfx(id: string, side: Color, result: Ending): Cue | `game-${Ending}` {
  const voice = forSkin(id)?.[side].voice;
  return voice ? `skin-${voice}-${result}` : `game-${result}`;
}

export function skinSounds(id: string) {
  const sides = forSkin(id);
  if (!sides) return [];
  const names = (['w', 'b'] as const).flatMap(side => {
    const s = sides[side];
    return [
      s.move, s.capture, s.check, ...Object.values(s.captures ?? {}), ...Object.values(s.checks ?? {}),
      promotionSfx(id, side), ...endings.map(result => resultSfx(id, side, result)),
    ];
  });
  if (id === 'royal-crimson') names.push('skin-crimson-mate');
  return [...new Set(names.filter((n): n is Cue => !!n?.startsWith('skin-')))];
}
