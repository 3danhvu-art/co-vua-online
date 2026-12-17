import * as shieldV2 from './pixelfx/fx/weird/ab-shield-v2.js';
import * as breakStock from './pixelfx/fx/weird/ab-break.js';
import * as recoilV2 from './pixelfx/fx/weird/ab-recoil-v2.js';
import { pixelfx } from './bridge';
import { type Effect, type Paint, diamond } from './pixels';

const CYAN = '#73e1ff', ICE = '#f0fcff', AMBER = '#ffbe61', WHITE = '#fff4c6', EDGE = '#3f2938';
const Q = 25;
const multi = { margin: 48 };

export const guardShield = pixelfx('ability.shield.step', shieldV2, { fps: Q, frames: 19, still: 4, multi });
export const recoilBlock = pixelfx('ability.recoil', recoilV2, { fps: Q, frames: 21, still: 11, multi });
export const breakRecoilWard = pixelfx('ability.break.recoil', breakStock, { fps: 12, frames: 12, still: 4, multi, options: { palette: shieldV2.CHAMPAGNE } });
export const recoilBreak = pixelfx('ability.recoil.pierced', recoilV2, { fps: Q, frames: 21, still: 11, multi, options: { pierced: true } });

function ink(paint: Paint, x: number, y: number, s: number, color: string) {
  paint(Math.round(x), Math.round(y), s, s, color);
}

export const guardStep: Effect = {
  fps: Q, frames: 34, still: 0,
  draw({over,cells,frame}) {
    const at=cells[0]; if(!at)return;
    const c=frame<17?CYAN:ICE, x=at.x, y=at.y+35;
    for(const edge of [x+6,x+29]) {
      over(edge,y,5,1,c); over(edge < x+20 ? edge : edge+4,y-3,1,3,c);
    }
  },
};
export const recoilLock: Effect = {
  fps: Q, frames: 31, still: 0,
  draw({over,cells,frame}) {
    const at=cells[0];if(!at)return;
    const y=at.y+(frame<15?5:6);
    diamond(over,at.x+20,y,4,EDGE);
    diamond(over,at.x+20,y,2,AMBER);
    ink(over,at.x+12,y,2,WHITE);
    ink(over,at.x+26,y,2,WHITE);
  },
};
