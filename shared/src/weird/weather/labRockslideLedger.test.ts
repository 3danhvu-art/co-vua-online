import { describe, it, expect } from 'vitest';
import { parseSquare } from '../board';
import { playAction } from '../game';
import { setup, withWeather, at } from '../test-utils';
import { applyRockslide, rockGrowth } from './labRockslide';
const ri=(n:number)=>({axis:'rank' as const,index:n}), fi=(n:number)=>({axis:'file' as const,index:n});
describe('actual fall vs protected rescue are distinct in slide growth (not a lane-cap rule)',()=>{
  for(const mirror of [false,true]) for(const shield of [false,true]) {
    it(`actual native hole handoff mirror=${mirror}, shield=${shield}`,()=>{
      const fen = mirror?'k7/1p6/8/3rB3/8/8/P7/7K b - - 0 1':'7k/p7/8/8/3Rb3/8/1P6/K7 w - - 0 1';
      const victim=mirror?'e5':'e4', mover=mirror?['b7','b6']:['b2','b3'];
      const st=withWeather(setup(fen,shield?{[victim]:['shield']}:{}),{
        kind:'disaster',rng:7,ply:7,next:99,
        tiles:[{skill:'collapse',squares:[parseSquare(victim)!],left:2}]});
      const act=playAction(st,{from:mover[0],to:mover[1]});
      if(!act||act==='forbidden')throw Error('failed to perform normal native action');
      expect(act.state.weather?.fallen).toBe(shield?0:1);
      expect(!!at(act.state,victim)).toBe(shield);
      expect(act.events.filter(e=>e.type==='fell').length).toBe(shield?0:1);
      if(shield) expect(at(act.state,victim)?.spent).toContain('shield');
      // Hit the rook on its file, with pre-existing stun; do not hit the rescued piece.
      const s=act.state;
      const sq=parseSquare(mirror?'d5':'d4')!;
      const b=s.board.map((p,i)=>p&&i===sq?{...p,stun:2}:p);
      const rock=applyRockslide({...s,board:b},[fi(3)]);
      if(!rock.ok)throw Error(rock.reason);
      expect(rock.events.map(e=>e.type)).toEqual(['crush']);
      expect(rock.qualifyingDeaths).toBe(shield?1:2);
      expect(rockGrowth(rock.qualifyingDeaths)).toBe(shield?0:1);
      expect(rock.state.weather?.ply).toBe(s.weather?.ply);
    });
  }
});
