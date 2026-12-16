import { describe, it, expect } from 'vitest';
import { seed } from './labFixtures';
import { createPreview, previewReducer, nextOdds } from '../../src/events/sunMoonPreview';
describe('Private rehearsal: exact Git data, distinct disposable sessions', () => {
  it('uses the pre-recycling budget from the committed test', () => {
    const s = seed('season');
    expect(s).toMatchObject({day:14, stars:{sun:61,moon:7}, marks:{sun:50,moon:900}, wpoint:1501, todayRankMarks:300,todayBotMarks:100,freeClaimed:true,wpointExchanges:10});
    expect(s.solved).toHaveLength(40);
    expect(s.loginDays).toHaveLength(7);
  });
  it('prepares a separate guaranteed draw without changing the other path', () => {
    const s = seed('pity');
    expect(s.pity).toEqual({sun:69,moon:1});
    expect(nextOdds(s.pity.sun).fullSkin).toBe(100);
    const next = previewReducer(s, {type:'draw',banner:'sun',roll:0});
    expect(next.owned).toEqual(['sun:fullSkin']);
    expect(next.pity).toEqual({sun:0,moon:1});
    expect(next.pulls).toEqual({sun:70,moon:1});
    expect(next.stars).toEqual({sun:0,moon:1});
    expect(seed('pity')).toEqual(s);
  });
  it('keeps the calendar skips and caps', () => {
    const s = seed('login');
    expect(s).toMatchObject({day:14,loginDays:[1,3,5,7,9,11,13],stars:{sun:7,moon:7},marks:{sun:300,moon:300},wpoint:4001});
    expect(previewReducer(s,{type:'login',day:14})).toBe(s);
  });
  it('keeps puzzle idempotence', () => {
    const s = seed('solved');
    expect(s.marks).toEqual({sun:600,moon:600});
    expect(previewReducer(s,{type:'solve',banner:'moon',number:20})).toBe(s);
    expect(previewReducer(s,{type:'exchange',source:'marks',banner:'moon'}).marks).toEqual({sun:600,moon:450});
  });
  it('keeps common shop limits', () => {
    const s = seed('shop');
    expect(s).toMatchObject({freeClaimed:true,wpointExchanges:10,wpoint:1500,stars:{sun:9,moon:10}});
    for (const banner of ['sun','moon'] as const) for (const source of ['wpoint','free'] as const) expect(previewReducer(s,{ type:'exchange',banner,source })).toBe(s);
  });
  it('keeps separate match limits', () => {
    const s = seed('matches');
    expect(s).toMatchObject({todayBotMarks:100,todayRankMarks:300,marks:{sun:290,moon:110}});
    expect(previewReducer(s,{type:'advance'})).toMatchObject({todayBotMarks:0,todayRankMarks:0,marks:s.marks});
  });
  it('matches the inventory and duplicate refunds', () => {
    const s = seed('duplicate');
    expect(s.owned).toHaveLength(4);
    expect(s).toMatchObject({marks:{sun:120,moon:0},chests:{commonChest:2,rareChest:2,epicChest:2},wpoint:200});
  });
  it('starts clean without overwriting a previous state', () => {
    const before = seed('empty');
    seed('season');
    expect(before).toEqual(createPreview());
  });
});
