// Types for the parts of the pixelfx core the game uses (the core itself is plain JavaScript).
export type Frame = { w: number; h: number; ox: number; oy: number; color: Uint32Array; light: Uint32Array };
export type FxModule = { meta: FxMeta };
export type FxMeta = { size: [number, number]; origin: [number, number]; duration: number; loop: boolean };
export type Fx = { update(dt: number): void; draw(frame: Frame, layer: 'back' | 'front'): void };
export function createFrame(w: number, h: number, ox?: number, oy?: number): Frame;
export function clearFrame(f: Frame): Frame;
export function createFx(mod: FxModule, o?: Record<string, unknown>): Fx;
export function composite(f: Frame, out: Uint8ClampedArray, bg?: null | number, lightK?: number): Uint8ClampedArray;
