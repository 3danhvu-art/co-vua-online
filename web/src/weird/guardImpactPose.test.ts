import { describe, expect, it } from 'vitest';
import { guardKeyframes } from './guardImpactPose';

const along = (frame:Keyframe) => Number(String(frame.transform).match(/^translate\((-?[0-9.]+)px/)?.[1]);
describe('local guard recoil', () => {
  it.each(['block','recoil'] as const)('contacts, holds and throws back before restoring the same square (%s)',kind=>{
    const {frames}=guardKeyframes(kind,80,0,40)!;
    const xs=frames.map(along);
    expect(xs[0]).toBe(0);
    expect(xs[2]).toBe(xs[3]);
    expect(xs[2]).toBeCloseTo(59.2);
    expect(Math.min(...xs)).toBeLessThan(-5);
    expect(xs.at(-1)).toBe(0);
  });
  it('Break crosses the lip and settles on the actual landing; reverses on a flipped board',()=>{
    const forward=guardKeyframes('break',80,0,40)!.frames.map(along);
    const reverse=guardKeyframes('break',-80,0,40)!.frames.map(along);
    expect(forward[0]).toBe(-80);
    expect(forward[2]).toBe(forward[3]);
    expect(Math.max(...forward)).toBeGreaterThan(3);
    expect(forward.at(-1)).toBe(0);
    expect(reverse.map(x=>x===0?0:-x)).toEqual(forward.map(x=>x===0?0:x));
    expect(guardKeyframes('block',0,0,40)).toBeNull();
  });
});
