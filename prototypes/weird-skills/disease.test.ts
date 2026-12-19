import { describe, expect, it } from 'vitest';
import { live, parseSquare, type WeirdState } from '../../shared/src/weird/board';
import { legalMoves, playWeird, weirdFromFen, weirdInCheck } from '../../shared/src/weird/game';
import { attacks } from '../../shared/src/weird/moves';
import { diseaseQuotas, labDiseaseSnapshot, tickLabDisease } from '../../shared/src/weird/weather/diseaseLab';
import { create, initialLab, mirrorFen } from './lab';

const sq=(s:string)=>parseSquare(s)!;
const run=(s:WeirdState,from:string,to:string)=>{
  const r=playWeird(s,{from,to});if(!r || r==='forbidden')throw new Error(from+'→'+to+' bị từ chối');return r;
};
describe.each([false,true])('Dịch Bệnh • đảo màu=%s',(flip)=>{
  const c=(name:string)=>flip?name[0]+(9-Number(name[1])):name;
  const play=(s:WeirdState,a:string,b:string)=>run(s,c(a),c(b));
  const at=(s:WeirdState,n:string)=>s.board[sq(c(n))];
  const start=(id:string)=>initialLab(id,flip);
  const happens=(r:ReturnType<typeof run>,effect:'vaccine'|'lost'|'kingLocked',poison:number)=>r.events.some(e=>e.type==='labDisease'&&e.effect===effect&&e.poison===poison);
  it('D01 • 64 + 40 ô thường: nạn nhân mất, quân ăn mất ở 104 độc',()=>{
    const s=start('D01'),r=play(s,'d4','e4');
    expect(at(r.state,'d4')).toBeNull();
    expect(at(r.state,'e4')).toBeNull();
    expect(happens(r,'lost',104)).toBe(true);
    expect(r.events.filter(e=>e.type==='capture')).toHaveLength(1);
    expect(r.state.labDisease?.ply).toBe(1);
  });
  it('D02 • cùng bàn, có Vắc-xin: chuyển đủ độc, cứu quân ăn, xóa cả axit',()=>{
    const s=start('D02'),r=play(s,'d4','e4');
    expect(s.board).toEqual(start('D01').board);
    expect(at(r.state,'e4')).toMatchObject({id:c('d4'),type:'q',labPoison:0,labAcid:0});
    expect(happens(r,'vaccine',104)).toBe(true);
    expect(happens(r,'lost',104)).toBe(false);
    expect(r.events.filter(e=>e.type==='capture')).toHaveLength(1);
    expect(r.state.labDisease?.tiles).toHaveLength(4);
    expect(r.state.labDisease?.tiles.every(t=>t.left===5)).toBe(true);
  });
  it('D03 • Vua 100 độc khóa kỹ năng nhưng vẫn ăn và giải chiếu',()=>{
    const s=start('D03');expect(weirdInCheck(s)).toBe(true);
    expect(live(at(s,'a1')!,'quick')).toBe(false);
    const r=play(s,'a1','b1');
    expect(r.events.some(e=>e.type==='capture')).toBe(true);
    expect(at(r.state,'b1')).toMatchObject({type:'k',labPoison:100});
    expect(weirdInCheck({...r.state,turn:s.turn})).toBe(false);
    expect(live(at(r.state,'b1')!,'quick')).toBe(false);
  });
  it('D04 • axit trần 6, ra khỏi mưa hồi cách 2 lượt chủ; độc độc lập',()=>{
    const a=play(start('D04'),'a1','a2').state;
    expect(at(a,'d4')).toMatchObject({labPoison:20,labAcid:6});
    const b=play(a,'h7','h8').state;
    expect(at(b,'d4')).toMatchObject({labPoison:20,labAcid:6});
    const targets=legalMoves(b).filter(m=>m.from===sq(c('d4'))).map(m=>m.to);
    expect(targets).toContain(sq(c('d3')));
    expect(targets).not.toContain(sq(c('d2')));
    const e=play(b,'d4','d3').state;
    expect(at(e,'d3')).toMatchObject({labPoison:20,labAcid:6,labAcidRecovery:1});
    const f=play(e,'h8','h7').state;
    expect(at(f,'d3')).toMatchObject({labPoison:20,labAcid:6,labAcidRecovery:1});
    const g=play(f,'d3','d2').state;
    expect(at(g,'d2')).toMatchObject({labPoison:20,labAcid:5,labAcidRecovery:0});
  });
  it('D05 • khói +4 sau nước hợp lệ, chạm 100 loại quân nhưng không tự xóa quân khác',()=>{
    const r=play(start('D05'),'a1','a2');
    expect(at(r.state,'d4')).toBeNull();
    expect(at(r.state,'a2')?.type).toBe('k');
    expect(at(r.state,'g7')?.type).toBe('p');
    expect(happens(r,'lost',100)).toBe(true);
    expect(r.events.some(e=>e.type==='capture')).toBe(false);
  });
  it('D06 • seed, snapshot và nước bị từ chối không lệch RNG hay số nước',()=>{
    const s=start('D06'), snapshot=JSON.parse(JSON.stringify(s)) as WeirdState;
    expect(s.labDisease?.seed).toBe(417);
    expect(s.labDisease).toEqual(start('D06').labDisease);
    expect(s.labDisease?.tiles).toHaveLength(21);
    expect(playWeird(s,{from:c('e2'),to:c('e5')})).toBeNull();
    expect(play(s,'e2','e4')).toEqual(play(snapshot,'e2','e4'));
    const r=play(s,'e2','e4');
    expect(r.state.labDisease?.ply).toBe(121);
    expect(r.state.labDisease?.rng).toBe(s.labDisease?.rng);
    const game=create('D06',flip);
    expect(game.play(c('e2'),c('e5')).ok).toBe(false);
    expect(game.view().weather?.ply).toBe(120);
  });
  it('D07 • Vua 96 + 4: mất kỹ năng, vẫn ở bàn, Vắc-xin khôi phục',()=>{
    const s=start('D07');expect(live(at(s,'a1')!,'quick')).toBe(true);
    const r=play(s,'b2','b3');
    expect(happens(r,'kingLocked',100)).toBe(true);
    expect(at(r.state,'a1')).toMatchObject({type:'k',labPoison:100});
    expect(live(at(r.state,'a1')!,'quick')).toBe(false);
    const later=play(r.state,'h8','h7').state;
    const cured=play(later,'a1','a2');
    expect(at(cured.state,'a2')).toMatchObject({type:'k',labPoison:0});
    expect(live(at(cured.state,'a2')!,'quick')).toBe(true);
  });
});
it('tầm đi và chiếu của Xe/Tượng/Hậu giảm riêng, không đổi bước thường của Tốt/Vua/Mã',()=>{
  for(const [type,near,far] of [['R','d5','d7'],['B','e5','g7'],['Q','e5','g7']] as const){
    const s=weirdFromFen('8/7k/8/8/3'+type+'4/8/1P6/K7 w - - 0 1'); const i=sq('d4');
    const hit=near;
    expect(attacks(s.board,i)).toContain(sq(far));
    const board=[...s.board];board[i]={...board[i]!,labAcid:6}; const acid={...s,board};
    expect(attacks(board,i)).toContain(sq(hit));expect(attacks(board,i)).not.toContain(sq(far));
    expect(legalMoves(acid).some(m=>m.from===i&&m.to===sq(far))).toBe(false);
  }
  for(const [fen,sr,target] of [
    ['8/7k/8/8/3P4/8/1P6/K7 w - - 0 1','d4','d5'],
    ['8/7k/8/8/3N4/8/1P6/K7 w - - 0 1','d4','e6'],
    ['8/7k/8/8/8/8/1P6/K7 w - - 0 1','a1','a2'],
  ]){
    const s=weirdFromFen(fen);const board=[...s.board]; const i=sq(sr);board[i]={...board[i]!,labAcid:6};
    expect(legalMoves({...s,board}).some(m=>m.from===i&&m.to===sq(target))).toBe(true);
  }
});
it('biên số lượng, bố trí Vắc-xin và thời hạn ảnh chụp theo seed',()=>{
  for(const [ply,a,c] of [[0,1,2],[29,1,2],[30,1,3],[59,1,3],[60,2,3],[69,2,3],[70,2,4],[99,2,4],[100,2,5],[119,2,5],[120,3,5]]){
    expect(diseaseQuotas(ply)).toEqual({acid:a,corrosion:c,vaccine:4});
    const weather=labDiseaseSnapshot(417,ply);
    expect(weather.tiles.filter(t=>t.kind==='acid'&&t.left===12)).toHaveLength(a*4);
    expect(weather.tiles.filter(t=>t.kind==='corrosion'&&t.left===10)).toHaveLength(c);
    expect(weather.tiles.filter(t=>t.kind==='vaccine'&&t.left===6&&t.square<32)).toHaveLength(2);
    expect(weather.tiles.filter(t=>t.kind==='vaccine'&&t.left===6&&t.square>=32)).toHaveLength(2);
    expect(new Set(weather.tiles.map(t=>t.square)).size).toBe(a*4+c+4);
  }
});

it.each([false,true])('VX trên ô ăn quyết định một nước ghim còn che được Vua hay không, đảo=%s',flip=>{
  const c=(name:string)=>flip?name[0]+(9-Number(name[1])):name;
  const fen='4r2k/6p1/8/8/8/4r3/1P2R3/4K3 w - - 0 1';
  const s=weirdFromFen(flip?mirrorFen(fen):fen);
  const board=[...s.board];
  const start=sq(c('e2')),dest=sq(c('e3'));
  board[start]={...board[start]!,labPoison:64};
  board[dest]={...board[dest]!,labPoison:40};
  const a={...s, board, labDisease:{ply:0,tiles:[]}};
  expect(weirdInCheck(a)).toBe(false);
  expect(playWeird(a,{from:c('e2'),to:c('e3')})).toBeNull();
  const r=run({...a,labDisease:{ply:0,tiles:[{kind:'vaccine',square:dest,left:6}]}},c('e2'),c('e3'));
  expect(r.state.board[dest]).toMatchObject({type:'r',labPoison:0});
  expect(weirdInCheck({...r.state,turn:s.turn})).toBe(false);
});
it('vùng Vắc-xin, khói, mưa hết lần lượt ở nhịp 6/10/12',()=>{
  let wx=labDiseaseSnapshot(417,0);
  const s=weirdFromFen('7k/8/8/8/8/8/8/K7 w - - 0 1');
  for(let i=1;i<=12;i++){
    wx=tickLabDisease(Array(64).fill(null),{...s,labDisease:wx},{...s.castling},[])!;
    expect(wx.ply).toBe(i);
    expect(wx.tiles.some(x=>x.kind==='vaccine')).toBe(i<6);
    expect(wx.tiles.some(x=>x.kind==='corrosion')).toBe(i<10);
    expect(wx.tiles.some(x=>x.kind==='acid')).toBe(i<12);
  }
});
