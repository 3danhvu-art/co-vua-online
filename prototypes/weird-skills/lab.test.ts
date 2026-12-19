import { describe, expect, it } from 'vitest';
import { type WeirdState, parseSquare } from '../../shared/src/weird/board';
import { legalMoves, playWeird, weirdInCheck, weirdStatus, withSeen } from '../../shared/src/weird/game';
import { attacks, shieldForecast } from '../../shared/src/weird/moves';
import { create, initialLab } from './lab';

const ix=(s:string)=>parseSquare(s)!;
const at=(s:WeirdState,sq:string)=>s.board[ix(sq)];
const act=(s:WeirdState,from:string,to:string)=>{
  const result=playWeird(s,{from,to}); if (!result||result==='forbidden') throw new Error(from+'→'+to+' từ chối'); return result;
};
describe.each([false,true])('Phòng thử • đảo màu=%s',(flip)=>{
  const c=(square:string)=>flip?square[0]+(9-Number(square[1])):square;
  const has=(s:WeirdState,a:string,b?:string)=>legalMoves(s).some(m=>m.from===ix(c(a))&&(b===undefined||m.to===ix(c(b))));
  const piece=(s:WeirdState,a:string)=>at(s,c(a));
  const play=(s:WeirdState,a:string,b:string)=>act(s,c(a),c(b));
  const start=(id:string)=>initialLab(id,flip);
  it('S01: đỡ một lần, thử 1 ô/2 ô, quân khác đi; khi hết lượt giới hạn biến mất',()=>{
    const fresh=start('S01'), r=play(fresh,'c3','d5');
    expect(r.events.some(e=>e.type==='labWard'&&e.ward==='shield'&&e.blocked)).toBe(true);
    expect(piece(r.state,'c3')?.type).toBe('n');
    expect(piece(r.state,'d5')).toMatchObject({type:'r',labQuiet:true,wait:0});
    expect(piece(r.state,'d5')?.labWard).toBeUndefined();
    expect(has(r.state,'d5','d4')).toBe(true);
    expect(has(r.state,'d5','d3')).toBe(false);
    expect(has(r.state,'h8','h7')).toBe(true);
    const quiet=play(r.state,'d5','d4');
    expect(piece(quiet.state,'d4')?.labQuiet).toBeUndefined();
    const king=play(r.state,'h8','h7');
    expect(piece(king.state,'d5')?.labQuiet).toBeUndefined();
    expect(play(king.state,'c3','d5').events.some(e=>e.type==='capture')).toBe(true);
  });
  it('S02: cùng một ô tầm bước nhưng ô đang có quân không ăn được sau khi Khiên vỡ',()=>{
    const r=play(start('S02'),'c3','d5');
    expect(has(r.state,'d5','d4')).toBe(true);
    for(const dest of ['e5','d3','d2'])expect(has(r.state,'d5',dest)).toBe(false);
    expect(play(r.state,'d5','d4').events.some(e=>e.type==='capture')).toBe(false);
    expect(playWeird(r.state,{from:c('d5'),to:c('e5')})).toBeNull();
  });
  it('S03: d5→d4 hợp lệ, dự báo thay vì chiếu thật; phải né, không tăng lượt thêm',()=>{
    const afterBlock=play(start('S03'),'c3','d5').state;
    expect(attacks(afterBlock.board,ix(c('d5')))).toEqual([]);
    expect(has(afterBlock,'d5','d4')).toBe(true);
    expect(has(afterBlock,'d5','d6')).toBe(true);
    expect(shieldForecast(play(afterBlock,'d5','d6').state)).toBeNull();
    const threatened=play(afterBlock,'d5','d4');
    const t=threatened.state;
    expect(t.turn).not.toBe(afterBlock.turn);
    expect(t.fullmove).toBe(afterBlock.fullmove+(afterBlock.turn==='b'?1:0));
    expect(t.seen.length).toBe(afterBlock.seen.length+1);
    expect(threatened.notation).not.toMatch(/[+#]$/);
    expect(weirdInCheck(t)).toBe(false);
    expect(shieldForecast(t)).toEqual({king:ix(c('a4')),sources:[ix(c('d4'))]});
    expect(playWeird(t,{from:c('c3'),to:c('e2')})).toBeNull();
    const right=play(t,'a4','a5').state;
    expect(piece(right,'d4')?.labResume).toBeUndefined();
    expect(shieldForecast(right)).toBeNull();
    expect(has(right,'d4','d2')).toBe(true);
    expect(right.seen.length).toBe(t.seen.length+1);
  });
  it('S03: chụp trạng thái để tái lập cảnh báo, nước không hợp lệ không sửa trạng thái',()=>{
    const t=play(play(start('S03'),'c3','d5').state,'d5','d4').state;
    const snapshot=JSON.stringify(t);
    const restored=JSON.parse(snapshot);
    expect(shieldForecast(t)).toEqual(shieldForecast(restored));
    expect(playWeird(t,{from:c('c3'),to:c('e2')})).toBeNull();
    expect(JSON.stringify(t)).toBe(snapshot);
    expect(play(t,'a4','a5')).toEqual(play(restored,'a4','a5'));
    const {seen,...raw}=restored as WeirdState;
    expect(withSeen({...raw,board:raw.board.map(p=>p&&{...p,labResume:undefined})}).seen.at(-1)).not.toBe(seen.at(-1));
  });
  it('S04 vs S08: không Break không ăn Khiên để giải chiếu; có Break vẫn phải hợp lệ',()=>{
    const s=start('S04');expect(weirdInCheck(s)).toBe(true);
    const saved=JSON.stringify(s);
    expect(has(s,'b4','d3')).toBe(false);
    expect(playWeird(s,{from:c('b4'),to:c('d3')})).toBeNull();
    expect(JSON.stringify(s)).toBe(saved);expect(piece(s,'d3')?.labWard).toBe('shield');
    expect(has(s,'e1','e2')).toBe(true);expect(play(s,'e1','e2').state.turn).not.toBe(s.turn);
    const broken=play(start('S08'),'b4','d3');
    expect(piece(broken.state,'d3')).toMatchObject({id:c('b4'),spent:['break']});expect(weirdInCheck({...broken.state,turn:s.turn})).toBe(false);
  });
  it('S05/S06: chiếu bình thường có lối thoát được phép; chưa tiêu Khiên không được chiếu hết',()=>{
    const s=start('S05');expect(has(s,'g6','g7')).toBe(false);
    expect(playWeird(s,{from:c('g6'),to:c('g7')})).toBeNull();
    const r=play(s,'g6','h6');expect(weirdInCheck(r.state)).toBe(true);
    expect(weirdStatus(r.state).over).toBe(false);expect(has(r.state,'h8','g8')).toBe(true);
    expect(weirdStatus(play(start('S06'),'g6','g7').state)).toMatchObject({winner:s.turn,reason:'checkmate'});
  });
  it('S07: chắn trước khi hồi tầm, nước ngoài đường chiếu không qua',()=>{
    const t=play(play(start('S07'),'c3','d5').state,'d5','d4').state;
    expect(shieldForecast(t)).not.toBeNull();expect(weirdInCheck(t)).toBe(false);
    expect(has(t,'b3','b4')).toBe(true);expect(has(t,'c3','e2')).toBe(false);
    const u=play(t,'b3','b4').state;
    expect(piece(u,'a4')?.type).toBe('k');expect(piece(u,'d4')?.labResume).toBeUndefined();
    expect(weirdInCheck({...u,turn:t.turn})).toBe(false);
  });
  it('S09: Break của bên bị chiếu là đường thoát và cho phép nước chiếu',()=>{
    const r=play(start('S09'),'g6','g7');
    expect(weirdStatus(r.state).over).toBe(false);
    expect(legalMoves(r.state).map(m=>[m.from,m.to])).toEqual([[ix(c('h8')),ix(c('g7'))]]);
    expect(piece(play(r.state,'h8','g7').state,'g7')).toMatchObject({type:'k',spent:['break']});
  });
  it('S10: loại nguồn chiếu hợp lệ nếu Khiên đã tiêu, không khóa nhầm thành chỉ được đi Vua',()=>{
    const t=play(play(start('S10'),'c3','d5').state,'d5','d4').state;
    expect(shieldForecast(t)).not.toBeNull();
    const r=play(t,'e2','d4');expect(piece(r.state,'d4')).toMatchObject({type:'n',id:c('e2')});
    expect(shieldForecast(r.state)).toBeNull();
  });
  it('chiếu tiềm tàng không có lời giải: không phát sinh chiếu hết trong thời gian hồi',()=>{
    const s=start('S06');const board=s.board.map((p,i)=>p&&i===ix(c('g6'))?{...p,labQuiet:true as const}:p);
    const ready={...s,board};
    expect(playWeird(ready,{from:c('g6'),to:c('g7')})).toBeNull();
    expect(weirdStatus(ready).over).toBe(false);
  });
  it('R01: đúng lần đỡ, đúng quân choáng, đúng lượt, không tác động quân khác',()=>{
    const s=start('R01');
    const r=play(s,'c3','d5'); expect(r.events).toContainEqual({type:'labWard',ward:'rebound',piece:c('d5'),by:c('c3'),square:c('d5'),blocked:true});
    expect(piece(r.state,'c3')?.labStun).toBe(true);
    expect(piece(r.state,'d5')?.labWard).toBeUndefined();
    const a=play(r.state,'h8','h7').state;
    expect(piece(a,'c3')?.labStun).toBe(true);
    expect(has(a,'c3')).toBe(false);
    expect(has(a,'a1','a2')).toBe(true);
    const b=play(a,'a1','a2').state;
    expect(piece(b,'c3')?.labStun).toBeUndefined();
    expect(has(play(b,'h7','h8').state,'c3')).toBe(true);
  });
  it('B01: ăn xuyên thực sự và Break tiêu; choáng đi theo quân đến ô đích rồi hết',()=>{
    const r=play(start('B01'),'c3','d5');
    expect(r.events.some(e=>e.type==='capture'&&e.target===c('d5'))).toBe(true);
    expect(r.events.some(e=>e.type==='labWard'&&e.ward==='rebound'&&!e.blocked)).toBe(true);
    expect(piece(r.state,'d5')).toMatchObject({id:c('c3'),labStun:true,spent:['break']});
    expect(piece(r.state,'c3')).toBeNull();
    expect(weirdStatus(r.state).over).toBe(false);
    const a=play(r.state,'h8','h7').state;
    expect(has(a,'d5')).toBe(false);
    expect(has(a,'a1','a2')).toBe(true);
    const b=play(a,'a1','a2').state;
    expect(has(play(b,'h7','h8').state,'d5')).toBe(true);
  });
  it('B02: Break giải chiếu ngay cả khi choáng vẫn được lập lịch',()=>{
    const s=start('B02');expect(weirdInCheck(s)).toBe(true);
    const r=play(s,'b4','d3');
    expect(weirdInCheck({...r.state,turn:s.turn})).toBe(false);
    expect(piece(r.state,'d3')).toMatchObject({id:c('b4'),labStun:true,spent:['break']});
    const a=play(r.state,'e8','e7').state;
    expect(has(a,'d3')).toBe(false);
    expect(has(a,'e1','e2')).toBe(true);
  });
  it('snapshot build thử phân biệt trạng thái mới và khớp sau khi nạp JSON',()=>{
    const r=play(start('B01'),'c3','d5').state;
    const loaded=JSON.parse(JSON.stringify(r)) as WeirdState;
    expect(legalMoves(loaded)).toEqual(legalMoves(r));
    expect(play(loaded,'h8','h7')).toEqual(play(r,'h8','h7'));
    const {seen,...rest}=loaded;
    const without=withSeen({...rest,board:rest.board.map(p=>p&&{...p,labStun:undefined})});
    expect(without.seen.at(-1)).not.toEqual(seen.at(-1));
  });
  it('adapter dùng chính engine, cập nhật bàn và từ chối nước bị hạn chế',()=>{
    const game=create('S01',flip);
    expect(game.play(c('c3'),c('d5')).ok).toBe(true);
    expect(game.view().board[c('d5')]).toMatchObject({type:'r',status:expect.stringMatching(/1 ô/)});
    expect(game.play(c('d5'),c('d3')).ok).toBe(false);
    expect(game.play(c('d5'),c('d4')).ok).toBe(true);
  });
});
