import { expect, test } from '@playwright/test';
import { reviewCastPlacement } from '../src/weird/reviewCastPlan';
import { CARD_CODES, playAction, parseSquare, type CardCode, type CardInput, type WeirdAction, type WeirdState } from 'shared';
import { withCards, withHand } from '../../shared/src/weird/cards/test-utils';
import { setup, withWeather } from '../../shared/src/weird/test-utils';
import { cardStep } from '../src/weird/cardPresentation';

const inputs: Record<CardCode, Omit<CardInput, 'card' | 'hand'>> = {
  cool: { targets: ['h7'] }, shorten: { targets: ['d4'] }, weaken: {}, cleanse: { targets: ['h2'] },
  breakTile: { targets: ['d4'] }, shiftTile: { targets: ['d4', 'd3'] }, stun: { targets: ['h7'] },
  expose: { targets: ['h7', 'a8'] }, reinforce: { targets: ['a1'], piece: 'n' }, fog: {}, revive: { targets: ['g1'] },
};
const square = (s: string) => parseSquare(s)!;
const base = withWeather(setup('k7/7p/8/8/8/8/7P/4K1N1 w - - 0 1', { h7: ['shield'] }, {
  h7: { weak: 2 }, h2: { chill: 2 },
}), { kind: 'ice', tiles: [{ skill: 'wall', squares: [square('d4')], left: 4 }] });

function apply(state: WeirdState, action: WeirdAction) {
  const r = playAction(state, action);
  if (!r || r === 'forbidden') throw new Error(`Unexpected invalid action: ${JSON.stringify(action)}`);
  return r;
}


function buildCases() {
  const launch = (before: WeirdState, action: CardInput, name: string = action.card) => {
    const accepted = apply(before, action);
    const plan = cardStep(before, accepted, action, 'w');
    return { name, card: action.card, placement: reviewCastPlacement(action.card, plan) };
  };
  const all = CARD_CODES.map(card => launch(withHand(base, 'w', [card]), { card, hand: 0, ...inputs[card] }));
  const burn = setup('k7/7p/8/8/8/8/7P/4K1N1 w - - 0 1', {}, { h7: { burn: 3 } });
  all.push(launch(withHand(burn, 'w', ['cool']), { card: 'cool', hand: 0, targets: ['h7'] }, 'steam'));
  {
    const state = withWeather(setup('8/p7/3k4/8/8/8/7P/4K3 w - - 0 1'), {
      kind: 'ice', next: 99, tiles: [{ skill: 'wall', squares: [square('d4')], left: 3 }],
    });
    const before = withCards(withHand(state, 'w', ['shiftTile']), (cards) => ({ ...cards, fog: { color: 'b', left: 4 } }));
    const action = { card: 'shiftTile', hand: 0, targets: ['d4', 'd6'] } as const;
    all.push(launch(before, action, 'hidden'));
  }
  {
    const state = setup('r2b1rk1/1p1p3p/8/p1n5/4P3/1PN2N2/P4PPP/R2Q2K1 b - - 0 1', { c5: ['shield'] });
    const start = withHand(withHand(state, 'b', ['reinforce']), 'w', ['expose']);
    const placement = apply(start, { card: 'reinforce', hand: 0, targets: ['f6'], piece: 'q' });
    const illusion = apply(placement.state, { ghost: { from: 'f6', to: 'f5' } });
    const action = { card: 'expose', hand: 0, targets: ['c5', 'f5'] } as const;
    all.push(launch(illusion.state, action, 'mixed'));
  }
  return all;
}

// Bounded render matrix. Geometry is synthetic, but playAction → projected plan → launch → canvas are real.
test('11 owner casts: visible face, pixel art, projected impact, privacy, interruption', async ({ page }) => {
  const cases = buildCases();
  expect(CARD_CODES).toHaveLength(11);
  expect(cases.find(x=>x.name==='hidden')!.placement.targetSquares).toBeNull();
  expect(cases.find(x=>x.name==='mixed')!.placement.targetSquares).toEqual(['c5']);
  expect(cases.find(x=>x.name==='cool')!.placement.cooling).toBe('frost');
  expect(cases.find(x=>x.name==='steam')!.placement.cooling).toBe('steam');
  await page.setViewportSize({width:360,height:720});
  await page.route('**/review-check', route=>route.fulfill({contentType:'text/html',body:`<!doctype html><script type="module">import RefreshRuntime from '/@react-refresh';RefreshRuntime.injectIntoGlobalHook(window);window.$RefreshReg$ = () => {}; window.$RefreshSig$ = () => type => type;window.__vite_plugin_react_preamble_installed__ = true;</script><body style="margin:0">
    <div class="wcw-card-table">
      <div class="wcw-card-surface"><div class="wcb" style="position:absolute;left:20px;top:48px;width:320px;height:320px"></div></div>
      <div class="wcw-card-fan"><div class="wcw-card-slot" data-hand-index="0" style="position:absolute;left:72px;top:520px;width:56px;height:84px">
        <div class="wcw-gesture-card"><div class="wcw-card-face" style="display:block;width:56px;height:84px;background:#ffe"></div></div>
      </div></div>
    </div></body>`}));
  await page.goto('/review-check');
  const result = await page.evaluate(async cases => {
    const path = '/src/weird/reviewCastLaunch.ts';
    const { launchReviewCard }:typeof import('../src/weird/reviewCastLaunch') = await import(path);
    const grid = document.querySelector<HTMLElement>('.wcb')!;
    const slot = document.querySelector<HTMLElement>('.wcw-gesture-card')!;
    for (let rank = 1; rank <= 8; rank++) for (let file = 0; file < 8; file++) {
      const sq=document.createElement('div');
      sq.dataset.sq='abcdefgh'[file]+rank;
      sq.style.cssText='position:absolute;width:40px;height:40px;left:'+file*40+'px;top:'+(8-rank)*40+'px';
      grid.appendChild(sq);
    }
    const orig=window.requestAnimationFrame, cancel=window.cancelAnimationFrame;
    let interrupts=0, seq=0;
    const raf = new Map<number,FrameRequestCallback>();
    window.requestAnimationFrame = fn => {raf.set(++seq,fn);return seq};
    window.cancelAnimationFrame = id => {raf.delete(id)};
    function step(at:number) {
      const entries=[...raf.entries()];
      raf.clear();
      for(const [,fn] of entries)fn(at);
    }
    const run = ({card,placement}:typeof cases[number]) => {
      slot.dataset.card=card;
      return launchReviewCard(++seq,0,card,'w',placement,()=>{interrupts++});
    };
    const flags=document.documentElement.dataset;
    try {
      const rows = cases.map(c=>{
        const shot=run(c);
        if(!shot)throw new Error('missing cast: '+c.name);
        const {startAt,impactAt}=shot.clock;
        const root=document.querySelector<HTMLElement>('.wcw-review-cast')!;
        const canvas=root.querySelector<HTMLCanvasElement>('.wcw-cast-trail')!;
        const ctx=canvas.getContext('2d')!;
        const face=root.querySelector<HTMLElement>('.wcw-review-cast-face')!;
        const ink = (x:number,y:number,w:number,h:number) => {
          const pixels=ctx.getImageData(x,y,w,h).data;
          let count=0;
          for(let i=3;i<pixels.length;i+=4)if(pixels[i])count++;
          return count;
        };
        const cell=(sq:string)=>{
          const b=grid.querySelector<HTMLElement>('[data-sq="'+sq+'"]')!.getBoundingClientRect();
          return ink(b.left,b.top,b.width,b.height);
        };
        step(startAt+350);
        const hand = ink(0,368,360,352);
        const visible = Number(face.style.opacity)>0 && face.style.transform!=='';
        const inert = root.inert && root.getAttribute('aria-hidden')==='true' && getComputedStyle(root).pointerEvents==='none';
        const target=c.placement.targetSquares?.at(-1);
        let board=0,landing=0,decoy=0,spill=0;
        for(const offset of [45,155,250,355]){
          step(impactAt+offset);
          const boardPx=ink(20,48,320,320);
          board+=boardPx;
          if(target)landing+=cell(target);
          if(c.name==='mixed')decoy+=cell('f5');
          spill+=ink(0,0,360,720)-boardPx;
        }
        const hidden=Number(face.style.opacity)===0;
        step(impactAt+555);
        const tail=ink(0,0,360,720);
        shot.stop();
        return {name:c.name,kind:canvas.dataset.cardLaunchKind,ms:impactAt-startAt,visible,hidden,inert,hand,board,landing,decoy,tail,spill,clean:!root.isConnected};
      });
      flags.motion='reduce';
      const reduced=run(cases[0])===null;
      delete flags.motion;
      flags.moveEffects='off';
      const off=run(cases[0])===null;
      delete flags.moveEffects;
      const interrupted=run(cases[0])!;
      flags.motion='reduce';
      step(interrupted.clock.startAt+225);
      delete flags.motion;
      return {rows,reduced,off,interrupts,roots:document.querySelectorAll('.wcw-review-cast').length,pending:raf.size};
    }finally{
      window.requestAnimationFrame=orig;
      window.cancelAnimationFrame=cancel;
    }
  }, cases);
  console.log('matrix',JSON.stringify(result));
  expect(result).toMatchObject({reduced:true,off:true,interrupts:1,roots:0,pending:0});
  for(const row of result.rows) {
    const kind = row.name==='hidden' ? 'neutral' : ['fog','weaken'].includes(row.name) ? 'area' : 'placed';
    expect(row,row.name).toMatchObject({kind,visible:true,hidden:true,inert:true,decoy:0,tail:0,spill:0,clean:true});
    expect(row.ms,row.name).toBeCloseTo(700,3);
    if(kind==='neutral'){
      expect(row.board+row.hand,row.name).toBe(0);
    }else{
      expect(row.hand,row.name).toBeGreaterThan(0);
      expect(row.board,row.name).toBeGreaterThan(0);
      if(kind==='placed')expect(row.landing,row.name).toBeGreaterThan(0);
    }
  }
});
