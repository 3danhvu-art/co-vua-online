import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { nameOf, playWeird, weirdFromFen, weirdTargets, type MoveInput, type WeirdState } from 'shared';
import WeirdBoard from '../../src/weird/WeirdBoard';
import type { VfxShots } from '../../src/weird/WeirdVfx';
import { shotsOf } from '../../src/weird/vfxPlan';
import '../../src/styles.css';
import './lab.css';

type Scene = 'shield' | 'recoil' | 'pierced';
const labels = { shield: 'Khiên', recoil: 'Phản Chấn', pierced: 'Break × Phản Chấn' };
const fen = '7k/8/8/3r4/3P4/2N5/R7/4K3 w - - 0 1';
const icon = (file: string) => '/art/icons/' + file + '.png';
function fixture(scene: Scene): WeirdState {
  const start = weirdFromFen(fen);
  return {...start, guardRules: 2, board: start.board.map((p, i) => !p ? null :
    nameOf(i) === 'd5' ? {...p, abilities:[scene === 'shield' ? 'shield' : 'recoil']} :
    nameOf(i) === 'c3' && scene === 'pierced' ? {...p, abilities:['break']} : p)};
}
function Lab() {
  const [scene, setScene] = useState<Scene>('shield');
  const [state, setState] = useState(() => fixture('shield'));
  const [shots, setShots] = useState<VfxShots | null>(null);
  const [last, setLast] = useState<MoveInput | null>(null);
  const [message, setMessage] = useState('Thử Mã trắng c3 ăn Xe đen d5.');
  const [count, setCount] = useState(0);
  function reset(next: Scene) {
    setScene(next); setState(fixture(next)); setShots(null); setLast(null); setCount(0);
    setMessage('Thử Mã trắng c3 ăn Xe đen d5.');
  }
  function move(input: MoveInput) {
    const after = playWeird(state, input);
    if (!after || after === 'forbidden') {
      setMessage(input.from + ' → ' + input.to + ': nước này không hợp lệ.');
      return;
    }
    const e = after.events.find((ev) => ev.type === 'recoil');
    const blocked = after.events.some((ev) => ev.type === 'shield');
    setMessage(e?.type === 'recoil'
      ? e.pierced ? 'Break xuyên được. Mã vẫn bị choáng.' : 'Phản Chấn cản cú ăn và làm choáng Mã.'
      : blocked ? 'Khiên đỡ. Xe chỉ đi 1 ô, không ăn hoặc chiếu.' : input.from + ' → ' + input.to + ' hợp lệ.');
    setShots({id:count+1, shots:shotsOf(state, after.state, input, after.events)});
    setLast(input); setCount(count+1); setState(after.state);
  }
  const limited = state.board.some(p => p?.shieldLimited);
  const locked = state.board.some(p => p?.recoilStun);
  return <main className="guard-lab" data-turn={state.turn} data-limited={limited} data-locked={locked} data-count={count}>
    <header><small>MẪU THỬ KỸ NĂNG • WEIRDCHESS</small><h1>Khiên &amp; Phản Chấn</h1></header>
    <nav aria-label="Tình huống">{(Object.keys(labels) as Scene[]).map((s) =>
      <button key={s} aria-pressed={s === scene} onClick={() => reset(s)}>{labels[s]}</button>)}</nav>
    <div className="guard-icons" aria-label="Icon kỹ năng">
      <span><img src={icon('shield-guard')} width="24" height="24" alt=""/><img src={icon('small/shield-guard')} width="12" height="12" alt=""/> Khiên</span>
      <span><img src={icon('recoil')} width="24" height="24" alt=""/><img src={icon('small/recoil')} width="12" height="12" alt=""/> Phản Chấn</span>
    </div>
    <WeirdBoard state={state} key={scene} orientation="white" enabled lastMove={last} vfx={shots} onMove={move}/>
    <p className="guard-text" role="status">{message}</p>
    <div className="guard-steps">
      <button onClick={() => reset(scene)}>Đặt lại</button>
      {count === 0 && <button onClick={() => move({from:'c3',to:'d5'})}>Thử cú ăn c3 × d5</button>}
      {count === 1 && <button onClick={() => move(scene==='shield' ? {from:'d5',to:'d6'} : {from:'h8',to:'g8'})}>{scene==='shield'?'Đi Xe d5 → d6':'Đi Vua h8 → g8'}</button>}
      {count === 2 && scene !== 'shield' && <button onClick={() => move({from:'e1',to:'f1'})}>Đi quân khác để hết choáng</button>}
    </div>
    <p className="guard-meta">Lượt {state.turn === 'w' ? 'trắng' : 'đen'} · {limited ? 'Khiên: giới hạn 1 ô' : locked ? 'Phản Chấn: choáng 1 lượt' : 'Không có giới hạn'}.</p>
    {scene==='shield' && limited && <p className="guard-meta">Ô đi của Xe d5: {weirdTargets(state,'d5').map(p=>p.to).join(', ') || '—'}</p>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<Lab/>);
