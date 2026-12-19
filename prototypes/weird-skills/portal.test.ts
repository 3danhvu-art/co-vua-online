import {describe,it,expect} from 'vitest';
import {nameOf,parseSquare,other,type WeirdState} from '../../shared/src/weird/board';
import {playWeird,legalMoves,withSeen,weirdStatus,weirdInCheck} from '../../shared/src/weird/game';
import {landingPool,seedPairs,gateCount} from '../../shared/src/weird/weather/portalLab';
import {initialLab,create} from './lab';
const idx=(n:string)=>parseSquare(n)!;
describe.each([false,true])('Lỗ Sâu • đảo=%s',mirror=>{
 const c=(s:string)=>mirror?s[0]+(9-Number(s[1])):s;
 const start=(id:string)=>initialLab(id,mirror);
 const at=(s:WeirdState,n:string)=>s.board[idx(c(n))];
 const run=(s:WeirdState,a:string,b:string)=>{const r=playWeird(s,{from:c(a),to:c(b)});if(!r||r==='forbidden')throw Error(a+'→'+b);return r;};
 it('W01: không lọc ô địch khống chế, không ăn thay ở đầu ra',()=>{
   const s=start('W01'),r=run(s,'d2','d4'); expect(at(r.state,'e5')).toMatchObject({id:c('d2'),moved:true});expect(at(r.state,'d4')).toBeNull();
   expect(r.events.some(e=>e.type==='capture')).toBe(false);expect(at(run(r.state,'h2','e5').state,'e5')).toMatchObject({type:'b'});});
 it('W02: tất cả hàng xóm bận, mất đúng một quân; không ghi ăn',()=>{
   const s=start('W02'),r=run(s,'d2','d4');expect(r.state.board.filter(Boolean)).toHaveLength(s.board.filter(Boolean).length-1);
   expect(r.events.filter(e=>e.type==='labPortal'&&e.effect==='lost')).toHaveLength(1);
   expect(r.events.some(e=>e.type==='capture')).toBe(false); for(const n of ['a7','b7','b8'])expect(at(r.state,n)?.id).toBe(at(s,n)?.id);});
 it('W03: mở cổng dưới Xe, trả lại bên bị chiếu, chính xác một ply/một tick bên đi',()=>{
   const s=start('W03');s.board=s.board.map((p,i)=>p&&[c('a1'),c('h8')].includes(nameOf(i))?{...p,weak:2}:p);
   const r=run(s,'b2','b3'),t=r.state;expect(t.turn).toBe(s.turn);expect(weirdInCheck(t)).toBe(true);
   expect(t.labPortal).toMatchObject({ply:19,left:10});expect(t.fullmove-s.fullmove).toBe(s.turn==='b'?1:0);
   expect(at(t,'a1')?.weak).toBe(1);expect(at(t,'h8')?.weak).toBe(2);
   expect(at(t,'f1')).toMatchObject({id:c('d5')});expect(playWeird(t,{from:c('b3'),to:c('b4')})).toBeNull();
   const u=run(t,'a1','a2').state;expect(u.turn).toBe(other(s.turn));expect(u.labPortal?.ply).toBe(20);expect(at(u,'a2')?.weak).toBe(0);expect(at(u,'h8')?.weak).toBe(2);});
 it('W04: chiếu hết do ô đáp, hết ván thật',()=>{const s=start('W04'),r=run(s,'d2','d4');
   expect(at(r.state,'g7')).toMatchObject({type:'q'});expect(weirdStatus(r.state)).toMatchObject({over:true,winner:s.turn,reason:'checkmate'});
   expect(legalMoves(r.state)).toHaveLength(0);expect(r.notation.endsWith('#')).toBe(true);});
 it('W05: cổng mở dưới Vua không kéo Vua, không bốc RNG',()=>{const s=start('W05'),r=run(s,'b2','b3');expect(at(r.state,'a1')?.id).toBe(c('a1'));
   expect(r.state.labPortal?.rng).toBe(s.labPortal?.rng);expect(r.events.filter(e=>e.type==='labPortal'&&e.effect==='arrived')).toHaveLength(0);});
 it('W06/W07: cổng tạo đúng mốc 45/80 và ổn định sau tải trạng thái',()=>{for(const [id,ply,num] of [['W06',45,4],['W07',80,6]] as const){
   const s=start(id),r=run(s,'b2','b3');expect(r.state.labPortal).toMatchObject({ply,left:10});const pairs=r.state.labPortal!.pairs;
   expect(pairs.flat()).toHaveLength(num);expect(new Set(pairs.flat()).size).toBe(num);
   expect(pairs.map(p=>p.map(nameOf))).toEqual([['f6','a3'],['b8','g3'],['b4','f3']].slice(0,num/2).map(p=>p.map(c)));
   expect(run(JSON.parse(JSON.stringify(s)),'b2','b3')).toEqual(r);}});
 it('W08: nhịp thứ 10 vẫn dùng được, nhịp sau đã mất cổng',()=>{const r=run(start('W08'),'d2','d4');expect(at(r.state,'e5')?.id).toBe(c('d2'));
   expect(r.events.filter(e=>e.type==='labPortal').map(e=>e.effect)).toEqual(['arrived','expired']);expect(r.state.labPortal).toMatchObject({ply:10,left:0,pairs:[]});});
 it('W09: chặn chiếu bằng ô đáp thật; nước không giải chiếu bị từ chối không đổi RNG/lượt',()=>{
   const g=create('W09',mirror),v=g.view();expect(v.checks).toBeTruthy();expect(g.play(c('b2'),c('b3')).ok).toBe(false);expect(g.view()).toEqual(v);
   expect(g.play(c('c3'),c('c2')).ok).toBe(true);const next=g.view();expect(next.board[c('d1')]).toMatchObject({type:'r'});expect(next.portal?.ply).toBe(1);expect(next.checks).toBeUndefined();});
 it('sinh nước, xem preview lặp lại không tiêu seed hoặc làm thay đổi bàn',()=>{
   const s=start('W01'),raw=JSON.stringify(s);legalMoves(s);legalMoves(s);weirdStatus(s);expect(JSON.stringify(s)).toBe(raw);
   const a=run(s,'d2','d4'),b=run(JSON.parse(raw),'d2','d4');expect(a).toEqual(b);
   expect(a.state.labPortal?.rng).not.toBe(s.labPortal!.rng);});
 it('cùng vị trí nhưng stream khác không đếm lặp sai',()=>{
   const s=start('W01'),{seen,...raw}=s;const t=withSeen({...raw,labPortal:{...s.labPortal!,rng:123}});expect(t.seen.at(-1)).not.toBe(seen.at(-1));});
 it('không chọn ô đầu cổng khác hoặc có quân; không vượt cạnh bàn',()=>{
   const s=start('W02'),g=s.labPortal!; const board=[...s.board];board[idx(c('b7'))]=null;
   expect(landingPool(board,g,idx(c('a8')))).toEqual([idx(c('b7'))]);
   expect(landingPool(board,{...g,pairs:[...g.pairs,[idx(c('b7')),idx(c('a5'))]]},idx(c('a8')))).toEqual([]);});
 it('ngừng rõ ràng khi cùng lúc kéo hai quân; không tự định thứ tự',()=>{
   const s=start('W03');s.labPortal={...s.labPortal!,pairs:[[idx(c('d5')),idx(c('b3'))]]};
   const r=run(s,'b2','b3');expect(r.state.labPortal?.hold).toContain('Nhiều quân');expect(playWeird(r.state,{from:c('h8'),to:c('h7')})).toBeNull();});
});
it('biên trước/đúng/sau mốc, seed tái lập, không trùng đầu cổng',()=>{
 for(const [n,k] of [[1,2],[44,2],[45,4],[46,4],[79,4],[80,6],[81,6]])for(let seed=1;seed<=64;seed++){
   expect(gateCount(n)).toBe(k);const v=seedPairs(seed,n);expect(v).toEqual(seedPairs(seed,n));expect(new Set(v.pairs.flat()).size).toBe(k);}});
