import { describe,expect,it } from 'vitest';
import { type WeirdState,nameOf,parseSquare } from '../../shared/src/weird/board';
import { labShieldSacrificeMoves,legalMoves,playWeird,weirdInCheck,weirdStatus,withSeen } from '../../shared/src/weird/game';
import { shieldForecast } from '../../shared/src/weird/moves';
import { create,initialLab } from './lab';
const idx=(s:string)=>parseSquare(s)!;

describe.each([false,true])('Khiên vỡ và tự phá • đảo màu %s',flip=>{
  const c=(s:string)=>flip?s[0]+(9-Number(s[1])):s;
  const start=(id:string)=>initialLab(id,flip);
  const at=(s:WeirdState,n:string)=>s.board[idx(c(n))];
  const move=(s:WeirdState,a:string,b:string,own=false)=>playWeird(s,{from:c(a),to:c(b),...(own&&{breakOwnShield:true as const})});
  const run=(s:WeirdState,a:string,b:string,own=false)=>{const v=move(s,a,b,own);if(!v||v==='forbidden')throw Error(a+'→'+b);return v;};
  const targets=(s:WeirdState,a:string)=>legalMoves(s).filter(m=>m.from===idx(c(a))).map(m=>nameOf(m.to)).sort();
  it.each([
    ['X01','d3',['c3','e3','d2','d4']],
    ['X02','d4',['c4','d3','d5']],
    ['X03','d4',['c4','e4','d3','d5']],
    ['X04','e4',['d4','f4']],
    ['X05','d4',['c4','e4','d3','d5']],
    ['X06','d4',['c4','e4','d3','d5']],
  ] as const)('%s: exact orthogonal set restricted by occupancy and own king', (id,a,expected)=>{
    expect(targets(start(id),a)).toEqual(expected.map(c).sort());
  });
  it('Mã đỡ thật và không được ăn/nhảy; sau nước đáp tầm Mã thường hồi đầy đủ',()=>{
    const s=start('X10');
    const defended=run(s,'b4','d3');expect(defended.events.some(e=>e.type==='labWard'&&e.blocked)).toBe(true);
    expect(targets(defended.state,'d3')).toEqual(['c3','d2','d4','e3'].map(c).sort());
    expect(move(defended.state,'d3','b4')).toBeNull();
    expect(move(defended.state,'d3','c3',true)).toBeNull();
    const r=run(defended.state,'d3','c3');expect(at(r.state,'c3')).toMatchObject({type:'n',labResume:true});
    expect(at(r.state,'c3')?.labQuiet).toBeUndefined();
    // The new knight's restored range hits a2, but does not currently hit a1.
    expect(weirdInCheck(r.state)).toBe(false);
    const rsp=run(r.state,'h2','h3');expect(at(rsp.state,'c3')?.labResume).toBeUndefined();
    expect(targets(rsp.state,'c3')).toContain(c('b5'));
    expect(targets(rsp.state,'c3')).not.toContain(c('d3'));
  });
  it('Mã d3–d4 theo ảnh chỉ cảnh báo trước khi hồi chiếu Vua e2',()=>{
    const r=run(start('X01'),'d3','d4');expect(r.notation).not.toMatch(/[+#]$/);
    expect(weirdInCheck(r.state)).toBe(false);
    expect(shieldForecast(r.state)).toEqual({king:idx(c('e2')),sources:[idx(c('d4'))]});
    expect(move(r.state,'a2','a3')).toBeNull();
    const evasion=targets(r.state,'e2');
    expect(evasion.length).toBeGreaterThan(0);
    const reply=run(r.state,'e2',c(evasion[0]));expect(reply.state.seen.length).toBe(r.state.seen.length+1);
  });
  it('không ghé sát Vua địch ngay cả nếu Vua địch đang hồi Khiên',()=>{
    const s=initialLab('X04',flip),board=[...s.board],enemy=at(s,'h8')!;
    board[idx(c('h8'))]=null;board[idx(c('c4'))]={...enemy,labQuiet:true};
    const left={...s,board};
    expect(move(left,'e4','d4')).toBeNull();
  });
  it('tự phá nguyên tử: tắt, xem đích, chọn sai, tải lại không làm mất Khiên; chọn đúng mới chiếu hết',()=>{
    const s=start('X07'),before=JSON.stringify(s);
    expect(move(s,'g6','g7')).toBeNull();
    expect(labShieldSacrificeMoves(s).map(m=>m.to)).toContain(idx(c('g7')));
    expect(move(s,'g6','g5',true)).toBeNull();
    expect(JSON.stringify(s)).toBe(before);expect(at(s,'g6')?.labWard).toBe('shield');
    const r=run(s,'g6','g7',true);expect(run(JSON.parse(before),'g6','g7',true)).toEqual(r);
    expect(r.events.filter(e=>e.type==='labShieldSacrifice')).toHaveLength(1);
    expect(r.state.seen.length).toBe(s.seen.length+1);
    expect(r.state.turn).not.toBe(s.turn);expect(r.state.fullmove).toBe(s.fullmove+(s.turn==='b'?1:0));
    expect(at(r.state,'g7')?.labWard).toBeUndefined();expect(at(r.state,'g7')?.labQuiet).toBeUndefined();
    expect(at(r.state,'g7')?.labResume).toBeUndefined();
    expect(weirdStatus(r.state)).toMatchObject({over:true,winner:s.turn,reason:'checkmate'});
  });
  it('chiếu không bắt buộc tự phá; nếu tự phá thì mất Khiên còn nguyên, không kiểm lại lần hai',()=>{
    const s=start('X07'),normal=run(s,'g6','h6'),v=run(s,'g6','h6',true);
    expect(at(normal.state,'h6')?.labWard).toBe('shield');
    expect(weirdInCheck(normal.state)).toBe(true);expect(weirdInCheck(v.state)).toBe(true);
    expect(at(v.state,'h6')?.labWard).toBeUndefined();
    expect(weirdStatus(v.state).over).toBe(false);
    const reply=run(v.state,'h8','g8');
    expect(move(reply.state,'h6','h7',true)).toBeNull();
  });
  it('không đi nước tạo chiếu mà làm lộ Vua mình; có thể ăn chiếu nếu vẫn hợp lệ',()=>{
    const s=start('X08');const snap=JSON.stringify(s);
    expect(move(s,'e2','h5',true)).toBeNull();expect(JSON.stringify(s)).toBe(snap);
    const r=run(s,'e2','e8',true);
    expect(r.events.some(e=>e.type==='capture'&&e.square===c('e8'))).toBe(true);
    expect(r.events.some(e=>e.type==='labShieldSacrifice')).toBe(true);expect(weirdInCheck(r.state)).toBe(true);
    expect(weirdInCheck({...r.state,turn:s.turn})).toBe(false);
  });
  it('Khiên còn, tự phá: nước ăn g7# được; Khiên đã vỡ: cùng nước ăn bị cấm',()=>{
    const s=start('X09');expect(move(s,'g6','g7')).toBeNull();
    const active=run(s,'g6','g7',true);expect(active.events.some(e=>e.type==='capture')).toBe(true);
    const broken={...s,board:s.board.map((p,i)=>p&&i===idx(c('g6'))?{...p,labWard:undefined,labQuiet:true as const}:p)};
    expect(move(broken,'g6','g7')).toBeNull();expect(move(broken,'g6','g7',true)).toBeNull();
  });
  it('không có Khiên đang hoạt động, hoặc Phản Chấn, không được dùng nút tự phá',()=>{
    expect(labShieldSacrificeMoves(start('R01'))).toHaveLength(0);
    expect(labShieldSacrificeMoves(start('S06'))).toHaveLength(0);
    const s=start('S02'),r=run(s,'c3','d5');
    expect(labShieldSacrificeMoves(r.state)).toHaveLength(0);
  });
});
