import { enPassantVictim, other, parseSquare, type WeirdState } from '../board';
import { blessGuard, blessOnDeath } from '../abilities/bless';
import type { WeirdEvent } from '../moves';
import { snowOwner, naturalCold } from './snow';
import { nextInt } from './rng';
import { fireSkill, frozen, kill, planSkill, type Tick } from './skills';
import { SKILLS_OF, type SkillCode } from './types';

import {applyFirePillar,getPillar,pillarBurnStep} from './labFirePillar';
import {applyRockslide} from './labRockslide';
import {WeatherDecision} from './thirdTypes';

type State = Omit<WeirdState, 'seen'>;

/** Uniform pick without replacement. No RNG draw for a sole remaining skill:
 * Lava/Disaster keep their original warning, second skill, exact seeded squares and next wave. */
function pickWaveSkill(tick: Tick, exclude?: SkillCode): SkillCode {
  const choices = SKILLS_OF[tick.weather.kind].filter((s) => s !== exclude && (s !== 'snow' || tick.weather.snowWave));
  if (choices.length === 1) return choices[0];
  const [idx, rng] = nextInt(tick.weather.rng, 0, choices.length - 1);
  tick.weather = { ...tick.weather, rng };
  return choices[idx];
}

/** Nhịp thời tiết giữa hai nước (gọi khi lượt vừa đổi bên và có thời tiết). */
export function advanceWeather(state: State, project = false, before?: Pick<WeirdState,'board'|'weather'>): { state: State; events: WeirdEvent[] } {
  const side = state.turn;
  const mover = other(side);
  const tick: Tick = { board: [...state.board], weather: { ...state.weather!, ply: state.weather!.ply + 1 }, events: [], died: false, ...(state.ruleset === 4 && { ruleset: 4 as const }) };
  let rights=state.castling, ep=state.ep;
  const done = () => {
    if(tick.died && (state.weather?.thirdTrial || state.board.some(p=>p?.labPillarAge!==undefined))) {
      // Clearing physical victims cannot leave reusable castling or en-passant rights.
      const corners={wk:7,wq:0,bk:63,bq:56} as const;
      for(const k of Object.keys(corners) as (keyof typeof corners)[]) {
        const i=corners[k]; if(rights[k] && state.board[i]?.type==='r' && !tick.board[i])
          rights={...rights,[k]:false};
      }
      if(ep!==null && !enPassantVictim({turn:state.turn,board:tick.board,ep}))ep=null;
    }
    return {state:{...state,castling:rights,ep,board:tick.board,weather:tick.weather,halfmove:tick.died?0:state.halfmove},events:tick.events};
  };

  // 1. Bộ đếm của bên vừa đi.
  const iceOf = () => {
    const result=frozen(tick.weather);
    tick.board.forEach((p,i)=>{if(p?.snowFrozen && p.type!=='k') result.add(i);});
    return result;
  };
  let ice = iceOf();
  tick.board.forEach((p, i) => {
    if (p?.color === mover && !ice.has(i) && (p.stun || p.weak || p.chill)) {
      tick.board[i] = { ...p, stun: Math.max(0, p.stun - 1), weak: Math.max(0, p.weak - 1), chill: Math.max(0, p.chill - 1) };
    }
  });
  // End of exactly the owner's frozen turn; never decrement on the conversion tick.
  tick.board.forEach((p,i)=>{if(p?.color===mover && p.snowFrozen) tick.board[i]={...p,snowFrozen:undefined};});
  ice=iceOf();
  // An actual relocation onto an established cold square is a new exposure, not each shared tick spent there.
  if(before) {
    const tiles=state.weather!.tiles;
    const has=(src:readonly typeof tiles[number][], i:number, skill:'chill'|'wall'|'snow')=>src.some(t=>t.skill===skill && t.squares.includes(i));
    const prev=before.weather?.tiles??[];
    tick.board.forEach((p,i)=>{
      if(!p || (!p.snowRapid && !p.snowDeficit)) return;
      for(const skill of ['wall','chill','snow'] as const) {
        if((skill!=='snow' || p.snowRapid) && has(tiles,i,skill) && (before.board[i]?.id!==p.id || !has(prev,i,skill))) {
          // Dời Ô can bring a fresh external wall to a previously unfrozen piece.
          // A previously frozen occupant is immune to other effects (including a wall moved over it).
          if(skill==='wall' ? !before.board[i]?.snowFrozen : !ice.has(i)) naturalCold(tick,i,skill,before.weather?.ply??state.weather!.ply);
          break;
        }
      }
    });
  }
  // 2. Rơi hố.
  const holes = new Set(tick.weather.tiles.filter((t) => t.skill === 'collapse').flatMap((t) => t.squares));
  for (const s of holes) if (tick.board[s] && !ice.has(s)) kill(tick, s, 'fell');
  if (tick.weather.lost) return done();
  // 3. Tile hết hạn.
  tick.weather = {
    ...tick.weather,
    tiles: tick.weather.tiles.map((t) => ({ ...t, left: t.left - 1 })).filter((t) => t.left > 0),
  };
  // 4. Phát động (ô đã chọn sẵn; ô có Vua được bốc lại).
  const staged = tick.weather.thirdTrial;
  if (staged && !project) {
    if (tick.weather.next===tick.weather.ply || tick.weather.pending?.at===tick.weather.ply)
      throw new WeatherDecision('lab:simultaneous-scheduled-wave');
    const {thirdTrial:_,...clear}=tick.weather;
    tick.weather=clear;
    tick.events.push({type:'labThirdCast',plan:staged});
    if(staged.kind==='pillar') {
      const r=applyFirePillar(tick,staged.squares);
      if(!r.ok)throw new WeatherDecision(r.reason);
    } else {
      const r=applyRockslide({...state,board:tick.board,weather:tick.weather,seen:[]},staged.lanes,tick.weather.thirdCrushed??0,false);
      if(!r.ok)throw new WeatherDecision(r.reason+(r.square?'@'+r.square:''));
      const pre=tick.board;
      tick.board=[...r.state.board]; rights=r.state.castling;ep=r.state.ep;
      if(r.crushed)tick.weather={...tick.weather,thirdCrushed:r.crushed};
      for(const e of r.events) {
        if(e.type==='crush')tick.died=true;
        tick.events.push({type:'labSlideHit',effect:e.type,lane:e.lane,square:e.square,piece:e.id});
        // Ruleset 4: quân mang Ban Phước chưa dùng bị Đá Đè thì tự kích hoạt tại ô đó.
        // C7: Khiên không bao giờ tới đây (applyRockslide giữ 'protection-order-unset' khi có Khiên).
        const s=parseSquare(e.square)!;
        if(e.type==='crush' && tick.ruleset===4 && pre[s]) blessOnDeath(tick.board,s,pre[s]!,tick.events);
      }
    }
  }
  const w = tick.weather;
  if (!project && w.pending && w.pending.at === w.ply) {
    const { skill, squares } = w.pending;
    tick.weather = { ...w, pending: null };
    fireSkill(tick, skill, squares);
  } else if (!project && w.next === w.ply) {
    tick.events.push({ type: 'wave', phase: 'start', kind: w.kind });
    // Thường đã chọn sẵn ở bước 5b; thế cờ dựng tay (không có plan) thì chọn ngay.
    let plan = w.plan;
    if (!plan) {
      plan = planSkill(tick, w.ply, pickWaveSkill(tick));
    }
    tick.weather = { ...tick.weather, next: null, plan: null };
    fireSkill(tick, plan.skill, plan.squares);
    if (!tick.weather.lost) {
      const [delay, rng] = nextInt(tick.weather.rng, 1, 4);
      tick.weather = { ...tick.weather, rng };
      const second = pickWaveSkill(tick, plan.skill);
      tick.weather = { ...tick.weather, pending: planSkill(tick, w.ply + delay, second) };
    }
  }
  if (tick.weather.lost) return done();
  // 5. Kết thúc đợt.
  const v = tick.weather;
  if (!project && v.next === null && v.pending === null && v.tiles.length === 0) {
    // Sau 60 nước các đợt dày hơn: 10–16 nước thay cho 14–21.
    const [gap, rng] = v.ply >= 60 ? nextInt(v.rng, 10, 16) : nextInt(v.rng, 14, 21);
    const [warn, rng2] = nextInt(rng, 8, 10);
    tick.weather = { ...v, rng: rng2, next: v.ply + gap, warn };
    tick.events.push({ type: 'wave', phase: 'end', kind: v.kind });
  }
  // 5b. Từ `warn` (8–10) nước trước đợt sau: chọn sẵn kỹ năng đầu và ô của nó (công khai để cảnh báo theo ô).
  const u = tick.weather;
  if (!project && u.next !== null && u.plan === null && u.next - u.ply <= u.warn) {
    const skill = pickWaveSkill(tick);
    tick.weather = { ...tick.weather, plan: planSkill(tick, u.next, skill) };
  }
  // 6. Trước lượt của side.
  ice = iceOf();
  const on = (skill: string) => new Set(tick.weather.tiles.filter((t) => t.skill === skill).flatMap((t) => t.squares));
  const snow = on('snow');
  const carpet = on('carpet');
  const quake = on('quake');
  for (let i = 0; i < 64; i++) {
    const occupant=tick.board[i];
    if (occupant?.color!==side) continue;
    // User-approved exception for the snow meter: sample the occupied square on every
    // owner turn; a separate wall never grants a second rapid point in the same ply.
    snowOwner(tick,i,snow.has(i));
    const p=tick.board[i];
    if(!p || p.snowFrozen || ice.has(i)) continue;
    // Quân vừa trúng Đá Lửa trong nhịp này giữ đủ +2 (không giảm).
    let burn:number;
    if(getPillar(p)!==null) {
      const a=pillarBurnStep(p,{carpet:carpet.has(i),fresh:!!tick.hit?.has(i)});
      // Projection is non-binding, as for normal as-yet-unfired weather. The real step returns a hold.
      if(!a.ok){if(project)continue;throw new WeatherDecision(a.reason);}
      tick.board[i]=a.piece;burn=a.piece.burn;
    } else {
      burn=carpet.has(i)?p.burn+1:tick.hit?.has(i)?p.burn:Math.max(0,p.burn-1);
      // Ban Phước (ruleset 4) chặn lần Thảm Lửa cộng cháy; Khiên đỡ cái chết trước (C7).
      tick.board[i]=blessGuard(p,{...p,burn},burn>=5);
      burn=tick.board[i]!.burn;
    }
    if (burn >= 5) {
      kill(tick, i, 'burned');
      if (tick.weather.lost) return done();
      continue;
    }
    if (quake.has(i)) {
      const q = tick.board[i]!;
      const shaken = { ...q, stun: Math.max(q.stun, 1), weak: Math.max(q.weak, 2) };
      tick.board[i] = blessGuard(q, shaken);
      if (tick.board[i] === shaken) tick.events.push({ type: 'stunned', piece: p.id, turns: shaken.stun });
    }
  }
  return done();
}
