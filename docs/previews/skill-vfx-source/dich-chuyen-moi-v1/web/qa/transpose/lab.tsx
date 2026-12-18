import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { nameOf, parseSquare, playWeird, weirdFromFen, weirdInCheck, type MoveInput, type WeirdState } from 'shared';
import WeirdBoard from '../../src/weird/WeirdBoard';
import type { VfxShots } from '../../src/weird/WeirdVfx';
import { shotsOf } from '../../src/weird/vfxPlan';
import '../../src/styles.css';
import './lab.css';

const cases = {
  quiet:{fen:'7k/6p1/5R2/8/3B4/8/8/K7 w - - 0 1', from:'d4', to:'f6', label:'Đổi chỗ thường'},
  check:{fen:'4k3/8/8/4N3/8/2R5/8/K7 w - - 0 1', from:'c3', to:'e5', label:'Đổi chỗ tạo chiếu'},
};
type Scenario = keyof typeof cases;
function fixture(scene:Scenario):WeirdState {
  const input=cases[scene], start=weirdFromFen(input.fen);
  return {...start,swapRules:1,board:start.board.map((p,i)=>p&&nameOf(i)===input.from ? {...p,abilities:['transpose']} : p)};
}
const pieceLabel = {p:'Tốt', n:'Mã', b:'Tượng', r:'Xe', q:'Hậu', k:'Vua', z:'Zombie'} as const;
function Lab() {
 const [scene,setScene]=useState<Scenario>('quiet');
 const [state,setState]=useState(()=>fixture('quiet'));
 const [vfx,setVfx]=useState<VfxShots|null>(null);
 const [last,setLast]=useState<MoveInput|null>(null);
 const [message,setMessage]=useState('Chọn quân có icon rồi chọn quân đồng minh được đánh dấu.');
 const [count,setCount]=useState(0);
 const spec=cases[scene];
 function reset(s:Scenario) {
   setScene(s);setState(fixture(s));setVfx(null);setLast(null);setCount(0);
   setMessage('Chọn quân có icon rồi chọn quân đồng minh được đánh dấu.');
 }
 function commit(input:MoveInput) {
   const output=playWeird(state,input);
   if(!output||output==='forbidden') {setMessage('Không đổi được hai quân ở các ô này.');return;}
   const swap=output.events.find(e=>e.type==='transpose');
   setMessage(swap ? `Hai quân đã đổi ô ${swap.from} ↔ ${swap.to}.${weirdInCheck(output.state)?' Đen đang bị chiếu.':''}` :
     `Đã đi ${input.from} → ${input.to}.`);
   setVfx({id:count+1,shots:shotsOf(state,output.state,input,output.events)});
   setLast(input);setState(output.state);setCount(count+1);
 }
 const one=state.board[parseSquare(spec.from)!],two=state.board[parseSquare(spec.to)!];
 return <main className="swap-lab" data-turn={state.turn} data-check={weirdInCheck(state)} data-count={count}>
   <header><small>WEIRDCHESS / MẪU KỸ NĂNG V1</small><h1>Dịch Chuyển</h1></header>
   <nav aria-label="Tình huống">{(Object.keys(cases) as Scenario[]).map(s=><button key={s} aria-pressed={s===scene} onClick={()=>reset(s)}>{cases[s].label}</button>)}</nav>
   <p className="swap-icon"><img src="/art/icons/transpose.png" width="24" height="24" alt="" /><img src="/art/icons/small/transpose.png" width="12" height="12" alt="" /> Hai quân phe mình · 2 ô · 1 lượt</p>
   <WeirdBoard state={state} key={scene} ownSide="w" orientation="white" enabled lastMove={last} vfx={vfx} onMove={commit}/>
   <p className="swap-info" role="status">{message}</p>
   <p className="swap-meta" data-swap-position>{spec.from}: {one?pieceLabel[one.type]:'trống'} · {spec.to}: {two?pieceLabel[two.type]:'trống'} · Lượt {state.turn==='w'?'Trắng':'Đen'}</p>
   <button onClick={()=>reset(scene)}>Đặt lại</button>
 </main>;
}
createRoot(document.getElementById('root')!).render(<Lab/>);
