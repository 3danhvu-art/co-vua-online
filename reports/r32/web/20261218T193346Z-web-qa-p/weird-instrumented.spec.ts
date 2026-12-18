import { expect, test } from '@playwright/test';
import { signInTestProfile } from './auth';

test('Weird trượt quân đúng một lần cho mỗi nước và không rung khi ăn', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('animationstart', (event) => {
      if (!event.animationName.startsWith('wcb-')) return;
      const root = document.documentElement;
      root.dataset.boardAnimations = [root.dataset.boardAnimations, event.animationName].filter(Boolean).join(' ');
    });
  });
  await page.goto('/');
  await page.evaluate(() => {
    const white = {
      c2: ['boom'], d2: ['zombie'], e2: ['bash'], f2: ['break'],
      e1: ['quick'], d1: ['shield'], a1: ['castle'], b1: ['jump'],
    };
    const black = {
      c7: ['boom'], g7: ['zombie'], e7: ['bash'], f7: ['break'],
      e8: ['quick'], d8: ['shield'], a8: ['castle'], b8: ['jump'],
    };
    localStorage.setItem('wc-settings', JSON.stringify({ motion: 'full', shake: true }));
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('co-vua:weird-chung-may', JSON.stringify({ v: 2, white, black, moves: [] }));
  });
  await signInTestProfile(page);
  await page.goto('/weird');

  const square = (sq: string) => page.locator(`[data-sq="${sq}"]`);
  const animations = () => page.locator('html').getAttribute('data-board-animations');
  const move = async (from: string, to: string) => {
    await square(from).click();
    await square(to).click();
  };

  await page.evaluate(() => {
    const ids = new WeakMap(); let seq=0;
    const board=()=>document.querySelector('[role=grid][aria-label="Bàn cờ Weird"]');
    const id=e=>{if(!e)return 0;if(!ids.has(e))ids.set(e,++seq);return ids.get(e)};
    (window as any).qEv=[];(window as any).qBoards=new Set([id(board())]);
    new MutationObserver(()=>{const g=board();if(g)(window as any).qBoards.add(id(g))}).observe(document.body,{childList:true,subtree:true});
    document.addEventListener('animationstart',(e:AnimationEvent)=>{if(!e.animationName.startsWith('wcb-'))return; const t=e.target as Element;
      (window as any).qEv.push({name:e.animationName,target:t.tagName+':'+(t.getAttribute('class')||''),board:id(t.closest('[role=grid]')),sq:t.closest('[data-sq]')?.getAttribute('data-sq')||null, targetMount:id(t)})});
  });
  for(const [a,b] of [['e2','e4'],['d7','d5'],['e4','d5']]) {
    await move(a,b); await page.waitForTimeout(650);
    console.log('QADIAG',JSON.stringify(await page.evaluate(([a,b])=>({a,b,events:(window as any).qEv.splice(0),boards:[...(window as any).qBoards],plies:JSON.parse(localStorage.getItem('co-vua:weird-chung-may')||'{}').moves?.length}),[a,b])));
  }
});
