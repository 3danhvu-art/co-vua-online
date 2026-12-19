import React, {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {useWeirdBot} from './src/weird/useWeirdBot';
import {weirdFromFen, weirdStatus, chooseBotTurn, parseSquare, weirdHintSnapshot, playAction} from 'shared';
import {withSeen} from '../shared/src/weird/game';
const [color,mode,variant] = location.search.substring(1).split(',');
const mirror=color==='b', coord=(sq:string)=>mirror?sq[0]+(9-Number(sq[1])):sq;
const inputFen='r5nk/5K2/5NP1/8/8/8/8/4rr2';
const fen=(mirror?inputFen.replace(/[a-zA-Z]/g,p=>p===p.toLowerCase()?p.toUpperCase():p.toLowerCase()).split('/').reverse().join('/'):inputFen)+' '+color+' - - 0 1';
const {seen:ignored,...base}=weirdFromFen(fen);
const state=withSeen({...base,ruleset:4,board:base.board.map((p,i)=>p?{...p,...(i===parseSquare(coord('g6'))?{abilities:['shield'],fear:variant==='clear'?0:2}:i===parseSquare(coord('f6'))&&variant!=='noskill'?{abilities:['bless'],...(variant==='clear'?{spent:['bless']}:{})}:{})}:null)} as any);
const initial=weirdStatus(state);
const native=chooseBotTurn(weirdHintSnapshot(state),'medium',{random:()=>0,now:()=>0,maxNodes:60});
const log:any={color,mode,variant,fen,initial,native,workers:0,sent:0,callbacks:0,done:false};
const create=()=>{ log.workers++;
  if(mode==='unavailable')throw Error('QA no worker');
  if(mode==='real'){const w=new Worker('./worker.js'); const old=w.postMessage.bind(w); w.postMessage=(x:any)=>{log.sent++;old(x);};return w;}
  const w:any={terminate(){},postMessage(x:any){log.sent++;queueMicrotask(()=>w.onmessage?.({data:{id:x.id,actions:[],candidates:[]}}));},onmessage:null,onerror:null};return w;
};
function App(){const {thinking}=useWeirdBot({state,botSide:state.turn,level:'medium',createWorker:create as any,onPlayed:(played)=>{
  let replay=state;const steps=[];for(const a of played.actions){const r=playAction(replay,a); if(!r||r==='forbidden')throw Error('Cannot replay action');steps.push({action:a,before:replay.turn,after:r.state.turn,status:weirdStatus(r.state)});replay=r.state;}
  log.callbacks++;log.actions=played.actions;log.steps=steps;log.final=weirdStatus(played.state);log.done=true;
}});return createElement('p',{},String(thinking));}
(window as any).qa=log;createRoot(document.getElementById('root')!).render(createElement(App));
