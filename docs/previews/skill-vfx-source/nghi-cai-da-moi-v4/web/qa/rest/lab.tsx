import { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { isRestAction, nameOf, playAction, weirdFromFen, weirdRestTargets, type MoveInput, type RestInput, type WeirdAction, type WeirdState } from 'shared';
import WeirdBoard from '../../src/weird/WeirdBoard';
import type { VfxShots } from '../../src/weird/WeirdVfx';
import { shotsOf } from '../../src/weird/vfxPlan';
import '../../src/styles.css';
import './lab.css';

const fen='4k3/p7/1n6/8/2P5/8/4P3/4KB2 b - - 0 1';
const track:MoveInput[]=[
 {from:'b6',to:'c4'},{from:'e2',to:'e3'},{from:'a7',to:'a6'},{from:'f1',to:'g2'},
 {from:'a6',to:'a5'},{from:'e3',to:'e4'},{from:'a5',to:'a4'},
];
function start():WeirdState{
 const state=weirdFromFen(fen);
 return {...state,restRules:1,restReserves:[],board:state.board.map((p,i)=>p&&nameOf(i)==='c4'?{...p,abilities:['rest']}:p)};
}
function Lab(){
 const [state,setState]=useState(start),[id,setId]=useState(0),[cursor,setCursor]=useState(0),[shots,setShots]=useState<VfxShots|null>(null);
 const [last,setLast]=useState<MoveInput|null>(null),[note,setNote]=useState('Mã Đen chuẩn bị ăn Tốt Trắng c4.');
 const reserve=state.restReserves?.find(r=>r.piece.id==='c4');
 const targets=reserve?weirdRestTargets(state,reserve.piece.id):[];
 const root=useRef<HTMLElement>(null),slot=useRef<HTMLSpanElement>(null),runner=useRef<HTMLSpanElement>(null);
 const [journey,setJourney]=useState<{kind:'leave'|'return';square:string;id:number}|null>(null);
 useLayoutEffect(()=>{
  const host=root.current, traySlot=slot.current, actor=runner.current;
  if(!host||!traySlot||!actor?.animate||!journey||document.documentElement.dataset.motion==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const place=host.querySelector<HTMLElement>('[data-sq="'+journey.square+'"]');
  if(!place)return;
  const box=host.getBoundingClientRect(),s=traySlot.getBoundingClientRect(),t=place.getBoundingClientRect();
  const tray=[s.left+s.width/2-box.left,s.top+s.height/2-box.top];
  const tile=[t.left+t.width/2-box.left,t.top+t.height/2-box.top];
  const leaving=journey.kind==='leave';
  const [a,b]=leaving?[tile,tray]:[tray,tile];
  const total=leaving?720:650;
  const frame=(ms:number,u:number,down:number,tilt:number,scale:number,opacity=1,easing='linear'):Keyframe=>{
    const x=a[0]+(b[0]-a[0])*u+Math.sin(u*Math.PI)*(leaving?-14:11)-20;
    const y=a[1]+(b[1]-a[1])*u+down-20;
    return {offset:ms/total,transform:'translate('+x+'px,'+y+'px) rotate('+tilt+'deg) scale('+scale+')',opacity,easing};
  };
  const frames=leaving?[
    frame(0,0,0,0,1),frame(72,0,6,-8,.96),frame(140,.02,9,7,.92),
    frame(225,.15,1,-12,.85),frame(290,.28,-4,10,.78),frame(368,.45,2,-10,.69),
    frame(435,.62,-4,8,.61),frame(510,.78,1,-8,.54),frame(575,.93,-3,6,.50),
    frame(650,1,0,0,.47),frame(720,1,0,0,.47,0),
  ]:[
    frame(0,0,0,0,.47),frame(72,.04,-4,-9,.50),frame(154,.18,0,10,.56),
    frame(240,.35,-4,-9,.65),frame(315,.53,0,7,.74),frame(399,.72,-4,-6,.86),
    frame(480,.89,-2,5,.96),frame(555,1,0,0,1),frame(650,1,0,0,1,0),
  ];
  const delay=leaving?130:0;
  host.dataset.running=journey.kind;
  const anim=actor.animate(frames,{duration:total,delay,fill:'backwards'});
  anim.id='rest-journey';
  const livePiece=leaving?null:place.querySelector<HTMLElement>('.wcb-piece:not(.ghost) .px');
  const reveal=livePiece?.animate([{opacity:0},{opacity:0,offset:.98},{opacity:1}],{duration:555,fill:'backwards'});
  const clean=()=>{if(host.dataset.running===journey.kind)delete host.dataset.running;};
  anim.addEventListener('finish',clean,{once:true});
  return()=>{anim.cancel();reveal?.cancel();clean();};
 },[journey]);
 function commit(action:WeirdAction|RestInput){
  const out=playAction(state,action);
  if(!out||out==='forbidden'){setNote('Ô đó chưa hợp lệ.');return;}
  const move=('from' in action)?action:{from:'',to:''};
  const restStart=out.events.some(e=>e.type==='restStart');
  const returned=isRestAction(action);
  const after=out.state.restReserves?.find(r=>r.piece.id==='c4');
  setNote(restStart?'Tốt chạy xuống viền bàn; Mã Đen vẫn đứng c4.':returned?`Tốt đã trở lại ở ${action.to}.`:
    after?.left===0?'Tốt đã sẵn sàng. Đến lượt Trắng, chọn một ô được đánh dấu.':'Chỉ lượt của phe Trắng làm giảm số chờ.');
  const leaving=out.events.find(e=>e.type==='restStart');
  setJourney(leaving?.type==='restStart'?{kind:'leave',square:leaving.square,id:id+1}:returned?{kind:'return',square:action.to,id:id+1}:null);
  setLast(move.from?move:null);
  setShots({id:id+1,shots:shotsOf(state,out.state,move,out.events)});
  setId(id+1);setState(out.state);
 }
 function next(){
  const move=track[cursor];
  if(move){commit(move);setCursor(cursor+1);}
 }
 function reset(){setState(start());setId(0);setCursor(0);setShots(null);setLast(null);setJourney(null);setNote('Mã Đen chuẩn bị ăn Tốt Trắng c4.');}
 return <main ref={root} className="rest-lab" data-count={id} data-left={reserve?.left??-1} data-owner={state.turn}>
  <header><small>WEIRDCHESS / MẪU KỸ NĂNG V1</small><h1>Nghỉ Cái Đã</h1></header>
  <p className="rest-icon"><img src="/art/icons/rest.png" width="24" height="24" alt=""/><img src="/art/icons/small/rest.png" width="12" height="12" alt=""/> Tốt 3 · Mã 5 · Xe 10 · Hậu 20 lượt phe mình</p>
  <WeirdBoard state={state} ownSide="w" enabled orientation="white" lastMove={last} vfx={shots} onMove={commit}
    restSelection={targets.length&&reserve?{squares:targets,onPick:square=>commit({rest:reserve.piece.id,to:square})}:undefined}
    restRail={<span className="rest-rail-marker" data-mini={!!reserve} data-ready={reserve?.left===0} aria-live="polite">
      <span className="rest-slot" ref={slot} data-mini={!!reserve}>
        {reserve&&<img src="/art/pieces/wp.png" width="19" height="19" alt="Tốt Trắng đang nghỉ"/>}
        {reserve?.left===0&&<span className="rest-plus" aria-hidden>+</span>}
      </span>
      {reserve&&<b className="rest-count" key={reserve.left} aria-label={reserve.left?`Còn ${reserve.left} lượt Trắng`:'Đã sẵn sàng'}>{reserve.left}</b>}
    </span>}/>

  <span ref={runner} className="rest-flight" data-kind={journey?.kind} aria-hidden>
    <img src="/art/pieces/wp.png" alt=""/>
    <svg className="rest-crack" viewBox="0 0 40 40"><path d="M20 11l-4 6 5 3-3 5 5 5m-2-10 5-2m-8 7-5 2" /></svg>
  </span>
  <p className="rest-info" role="status">{note}</p>
  <button onClick={reset}>Đặt lại</button>
  {cursor<track.length&&<button onClick={next}>{cursor===0?'Mã Đen ăn Tốt c4':`Đi ${track[cursor].from} → ${track[cursor].to}`}</button>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<Lab/>);
