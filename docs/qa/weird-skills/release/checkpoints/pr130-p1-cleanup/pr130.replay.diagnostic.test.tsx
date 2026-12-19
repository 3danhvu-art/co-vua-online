// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {beforeEach,afterEach,expect,it} from 'vitest';
import {mirrorLoadout,loadoutErrors} from 'shared';
import WeirdLocal from './WeirdLocal';
import WeirdBot from './WeirdBot';
import {fakeWorkers} from './fakeBotWorker.test-utils';
const base:any={c2:['boom'],d2:['zombie'],e2:['bash'],f2:['fear'],a1:['shield'],f1:['break'],e1:['quick'],h1:['castle']};
const opp:any={c2:['boom'],d2:['zombie'],e2:['bash'],f2:['fear'],b1:['break'],a1:['castle'],e1:['quick'],h1:['jump']};
const L={white:base,black:mirrorLoadout(opp)};
const moves=['a2a4','e7e5','a1a3','f8a3'].map(s=>({from:s.slice(0,2),to:s.slice(2,4)}));
const click=(s:string)=>fireEvent.click(screen.getByRole('gridcell',{name:new RegExp('^'+s+'\\b')}));
beforeEach(()=>localStorage.clear());afterEach(cleanup);
for(const which of ['local','bot']){
 it('saved v4 selective resume and real recovery move '+which,()=>{
  const key=which==='local'?'co-vua:weird-chung-may':'co-vua:weird-may';
  const s={...(which==='local'?{v:3}:{v:1,level:'easy',human:'w'}),...L,seed:7,ruleset:4,moves};
  expect(loadoutErrors('w',base,4)).toEqual([]);const raw=JSON.stringify(s);localStorage.setItem(key,raw);
  const component=()=>which==='local'?<WeirdLocal/>:<WeirdBot createWorker={fakeWorkers().create}/>;
  let c=render(component());expect(screen.getAllByRole('gridcell')).toHaveLength(64);expect(localStorage.getItem(key)).toEqual(raw);
  click('a3');click('a2');const saved=JSON.parse(localStorage.getItem(key)!);expect(saved.ruleset).toBe(4);expect(saved.moves).toHaveLength(5);expect(saved.moves[4]).toMatchObject({from:'a3',to:'a2'});c.unmount();c=render(component());expect(screen.getAllByRole('gridcell')).toHaveLength(64);expect(screen.getByRole('gridcell',{name:/^a2\b/}).getAttribute('aria-label')).toContain('Xe trắng');expect(JSON.parse(localStorage.getItem(key)!).moves).toHaveLength(5);
 })
}
