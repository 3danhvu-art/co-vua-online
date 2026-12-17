import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { nameOf, parseSquare, playAction, weirdFromFen, type MoveInput, type WeirdAction, type WeirdState } from 'shared';
import { withHand } from '../../../shared/src/weird/cards/test-utils';
import WeirdBoard from '../../src/weird/WeirdBoard';
import type { VfxShots } from '../../src/weird/WeirdVfx';
import { shotsOf } from '../../src/weird/vfxPlan';
import '../../src/styles.css';
import './lab.css';

type Scene = 'manual'|'death';
const fens={manual:'7k/8/8/5p2/2NNBR2/8/8/K7 w - - 0 1',death:'7k/8/5n2/8/3NBR2/8/8/K7 b - - 0 1'};
function start(mode:Scene):WeirdState{
  const raw=weirdFromFen(fens[mode]);
  const state:WeirdState={...raw,blessRules:1,board:raw.board.map((p,i)=>{
   if(!p)return p;
   switch(nameOf(i)){
    case 'e4':return {...p,abilities:['bless']};
    case 'd4':return {...p,stun:2,burn:3,chill:2};
    case 'c4':return {...p,weak:3};
    default:return p;
   }
  })};
  return mode==='manual'?withHand(state,'b',['stun','stun']):state;
}
function Lab(){
 const [scene,setScene]=useState<Scene>('manual'), [state,setState]=useState(()=>start('manual'));
 const [id,setId]=useState(0),[shot,setShot]=useState<VfxShots|null>(null);
 const [orientation,setOrientation]=useState<'white'|'black'>('white');
 const [note,setNote]=useState('Ban Phước từ Tượng e4.');
 const [last,setLast]=useState<MoveInput|null>(null);
 function reset(next:Scene){setScene(next);setState(start(next));setId(0);setShot(null);setLast(null);setNote('Ban Phước từ Tượng e4.');}
 function commit(a:WeirdAction){
  const result=playAction(state,a);
  if(!result||result==='forbidden'){setNote('Hành động không hợp lệ.');return;}
  const move='from' in a?a:{from:'',to:''};
  const blessing=result.events.find(e=>e.type==='bless');
  const spent=result.events.some(e=>e.type==='blessWard');
  const stunned=result.events.some(e=>e.type==='stunned');
  setNote(blessing ? 'Mã d4 được gỡ trạng thái xấu, Xe f4 nhận dấu một lần.' :
     spent ? 'Dấu trên Xe f4 chặn Choáng đầu tiên rồi tắt.' :
     stunned ? 'Choáng lần sau áp dụng bình thường.' : 'Đã chuyển lượt.');
  setShot({id:id+1,shots:shotsOf(state,result.state,move,result.events)});
  setLast(move.from&&move.from!==move.to?move:null);
  setState(result.state);setId(id+1);
 }
 const rook=state.board[parseSquare('f4')!], horse=state.board[parseSquare('d4')!];
 return <main className="bless-lab" data-count={id} data-cleared={!horse?.stun&&!horse?.chill&&!horse?.burn} data-ward={!!rook?.blessWard} data-stun={rook?.stun??0}>
  <header><small>WEIRDCHESS / MẪU KỸ NĂNG V1</small><h1>Ban Phước</h1></header>
  <nav aria-label="Tình huống"><button aria-pressed={scene==='manual'} onClick={()=>reset('manual')}>Chủ động</button><button aria-pressed={scene==='death'} onClick={()=>reset('death')}>Khi bị ăn</button></nav>
  <p className="bless-icon"><img src="/art/icons/bless.png" width="24" height="24" alt=""/><img src="/art/icons/small/bless.png" width="12" height="12" alt=""/> Kỹ năng quân <img src="/art/icons/small/bless-ward.png" width="12" height="12" alt=""/> Dấu chặn một lần</p>
  <WeirdBoard state={state} key={scene} ownSide="w" enabled orientation={orientation} lastMove={last} vfx={shot} onMove={commit}/>
  <p className="bless-info" role="status">{note}</p>
  <button onClick={()=>reset(scene)}>Đặt lại</button>
  <button onClick={()=>setOrientation(orientation==='white'?'black':'white')}>Xoay bàn</button>
  {id===0 && (scene==='manual'?<button onClick={()=>commit({from:'e4',to:'e4',via:'bless'})}>Kích hoạt Ban Phước</button>:<button onClick={()=>commit({from:'f6',to:'e4'})}>Mã đen ăn Tượng e4</button>)}
  {scene==='manual' && (id===1||id===3) && <button onClick={()=>commit({card:'stun',hand:0,targets:['f4']})}>{id===1?'Thử Choáng lần 1':'Thử Choáng lần 2'}</button>}
  {scene==='manual'&&id===2&&<button onClick={()=>commit({from:'a1',to:'a2'})}>Chuyển sang lượt Đen</button>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<Lab/>);
