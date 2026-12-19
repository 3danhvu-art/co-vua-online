import { describe, expect, it } from 'vitest';
import { nameOf, type WeirdState } from '../board';
import { setup, withWeather } from '../test-utils';
import { advanceWeather } from './advance';
import { SKILL_INFO } from './skills';
import type { SkillCode, WeatherKind } from './types';

const captureWave = (kind:WeatherKind, rng:number, ply:number, warned:boolean) => {
  const next=ply+(warned?9:1);
  let s: Omit<WeirdState,'seen'>=withWeather(setup('7k/8/8/8/8/8/8/K7 w - - 0 1'), { kind, rng, ply, next, warn:8, ...(kind==='ice'?{snowWave:true as const}:{}) });
  const casts: {skill:SkillCode; at:number; squares:readonly string[]}[] = [];
  const ages:number[]=[];
  let firstPlan: typeof casts[number] | null=null;
  for(let i=0;i<40;i++){
    const r=advanceWeather({...s,turn:i%2?'b':'w'}), w=r.state.weather!;
    if(w.plan?.at===next && !firstPlan)firstPlan={ at:next,skill:w.plan.skill,squares:w.plan.squares.map(nameOf) };
    for(const e of r.events)if(e.type==='skill')casts.push({at:w.ply,skill:e.skill,squares:e.squares});
    const tiles=w.tiles.filter(t=>t.skill==='snow'); if(tiles.length){expect(tiles).toHaveLength(3);expect(tiles.every(t=>t.squares.length===1&&t.left===tiles[0].left)).toBe(true);ages.push(tiles[0].left);}
    s=r.state;
    if(r.events.some(e=>e.type==='wave'&&e.phase==='end'))break;
  }
  return {casts,ages,firstPlan};
};
describe('Kỷ Băng Hà – nhóm ba kỹ năng, phát hai kỹ năng khác nhau',()=>{
  it('công thức Mưa Tuyết cố định, không tăng số ô theo giai đoạn',()=>{
    for(const ply of [0,40,90,140,1000]){
      const w=withWeather(setup('7k/8/8/8/8/8/8/K7 w - - 0 1'),{kind:'ice',ply}).weather!;
      expect(SKILL_INFO.snow.count(w)).toBe(3);
    }
    expect(SKILL_INFO.snow.duration).toBe(10);
  });
  it.each([true,false])('chọn không hoàn lại, đủ cả sáu hoán vị, đúng lời cảnh báo và thời gian; cảnh báo=%s',warned=>{
    const keys=new Set<string>();
    for(let seed=1;seed<=128;seed++){
      const r=captureWave('ice',seed,80,warned);
      expect(r).toEqual(captureWave('ice',seed,80,warned));
      expect(r.casts).toHaveLength(2);
      const [a,b]=r.casts;
      expect(a.skill).not.toBe(b.skill);
      expect(b.at-a.at).toBeGreaterThanOrEqual(1);expect(b.at-a.at).toBeLessThanOrEqual(4);
      keys.add(a.skill+'+'+b.skill);
      if(warned)expect(r.firstPlan).toEqual(a);
      const snow=r.casts.find(v=>v.skill==='snow');
      if(snow){
        expect(new Set(snow.squares).size).toBe(3);expect(snow.squares).toHaveLength(3);
        expect(snow.squares).not.toContain('h8');expect(snow.squares).not.toContain('a1');
        expect(r.ages).toEqual([10,9,8,7,6,5,4,3,2,1]);
      }
    }
    expect(keys.size).toBe(6);
  });
});
