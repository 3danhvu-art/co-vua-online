/** Effect palette: 3-tone H/B/S ramps from docs/design/style.md sections 3 and 9. Solid colours only, no alpha. */
export type Ramp = { h: string; b: string; s: string };

export const INK = '#3a2a1c';
export const WHITE = '#ffffff';
export const ICE: Ramp = { h: '#f2fbff', b: '#a9daf2', s: '#6fb4d8' };
export const LAVA: Ramp = { h: '#ffd27a', b: '#ff8a2a', s: '#e0521a' };
export const STONE: Ramp = { h: '#eee6d6', b: '#cfc3ae', s: '#a89a82' };
/** Dark crust of cooled lava and scorch marks. */
export const CRUST = '#6e1f0e';
export const ASH: Ramp = { h: '#8a847a', b: '#6b6760', s: '#3d3a36' };

/** Every colour an effect may use (a test checks nothing outside this list is painted). */
export const ALLOWED: ReadonlySet<string> = new Set([
  INK, WHITE, CRUST,
  ...[ICE, LAVA, STONE, ASH].flatMap((r) => [r.h, r.b, r.s]),
]);
