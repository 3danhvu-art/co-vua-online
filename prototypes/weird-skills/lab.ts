import { live, nameOf, parseSquare, type Piece, type WeirdState } from '../../shared/src/weird/board';
import { labShieldSacrificeMoves, legalMoves, playWeird, weirdFromFen, weirdInCheck, weirdStatus, withSeen } from '../../shared/src/weird/game';

import { shieldForecast } from '../../shared/src/weird/moves';
import { diseaseDuration, labDiseaseSnapshot, type LabDisease, type LabTileKind } from '../../shared/src/weird/weather/diseaseLab';

import { seedPairs, type PortalLab } from '../../shared/src/weird/weather/portalLab';

type Fixture = {
  id: string; title: string; description: string; hints: string[];
  fen: string; setup: Record<string, 'shield' | 'rebound' | 'break'>;
  recovery?:string[];
  gate?:{seed:number;ply?:number;left?:number;pending?:true;pairs?:[string,string][]};
  disease?: { debuff?: Record<string,{acid?:number;poison?:number;quick?:boolean}>; tiles?: readonly {kind:LabTileKind;squares:string[]}[]; seed?:number; ply?:number };
};
const base = '7k/8/8/3r4/8/2N5/8/K7 w - - 0 1';
export const scenarios: readonly Fixture[] = [
  { id:'S01', title:'S01 · Khiên: một ô', description:'Khiên đỡ một đòn; quân mang Khiên vẫn còn bước yên một ô.', hints:['Mã c3 thử ăn Xe d5.', 'So Xe d5→d4 với d5→d3; Vua h8 vẫn có nước.'], fen:base, setup:{d5:'shield'} },
  { id:'S02', title:'S02 · Khiên vỡ: không ăn, dù sát bên', description:'Sau cú đỡ, Xe chỉ bước một ô trống theo dấu +. Ô có quân địch không phải nước ăn hợp lệ trong lượt hồi.', hints:['Mã c3 thử ăn Xe d5.', 'So d5→d4 (được đi) với d5×e5 (bị từ chối).'], fen:'7k/8/8/3rP3/8/2N5/3P4/K7 w - - 0 1', setup:{d5:'shield'} },
  { id:'S03', title:'S03 · Khiên: cảnh báo chiếu', description:'Xe đi được đúng một ô dù sẽ đe dọa hàng của Vua sau khi hồi tầm. Đây là cảnh báo, chưa phải chiếu thật.', hints:['Mã c3 thử ăn Xe d5, rồi Xe d5→d4.', 'Thử Mã c3→e2; phải né bằng Vua a4→a5. Sau khi Vua né, Xe hồi tầm.'], fen:'7k/8/8/3r4/K7/2N5/8/8 w - - 0 1', setup:{d5:'shield'} },
  { id:'S04', title:'S04 · Không Break: Vua phải né', description:'Mã mang Khiên đang chiếu Vua; thử ăn không xuyên được Khiên, vì vậy nước đó không giải chiếu và bị từ chối.', hints:['Vua e1 đang bị Mã d3 chiếu.', 'Thử Mã b4 ăn d3, rồi né bằng Vua e1→e2.'], fen:'4k3/8/8/8/1N6/3n4/P7/4K3 w - - 0 1', setup:{d3:'shield'} },
  { id:'S05', title:'S05 · Có Khiên: chiếu được, không chiếu hết', description:'Hậu còn Khiên có thể chiếu khi Vua địch còn đường thoát; nước tạo chiếu hết bị loại.', hints:['Thử Hậu g6→g7, sau đó Hậu g6→h6.', 'Sau h6, Vua h8 có thể né tới g8.'], fen:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1', setup:{g6:'shield'} },
  { id:'S06', title:'S06 · Đối chứng: không Khiên thì chiếu hết', description:'Cùng thế cờ S05, bỏ Khiên. Nước chiếu hết thông thường vẫn hợp lệ.', hints:['Đi Hậu g6→g7; kiểm kết quả chiếu hết.'], fen:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1', setup:{} },
  { id:'S07', title:'S07 · Dùng Tốt chắn trước khi Xe hồi', description:'Lặp S03 với Tốt ở b3. Có thể chắn đường tấn công trước khi Xe hồi tầm, không bắt buộc phải dời Vua.', hints:['Mã c3 thử ăn d5; Xe d5→d4; thử Mã c3→e2 rồi Tốt b3→b4.', 'Quan sát Vua a4 vẫn đứng yên và an toàn.'], fen:'7k/8/8/3r4/K7/1PN5/8/8 w - - 0 1', setup:{d5:'shield'} },
  { id:'S08', title:'S08 · Break là đường thoát khỏi chiếu', description:'Thêm đúng Break cho Mã Trắng trong thế S04. Giờ ăn xuyên và giải được chiếu.', hints:['Mã b4 ăn Mã d3; Vua e1 an toàn. So với S04.'], fen:'4k3/8/8/8/1N6/3n4/P7/4K3 w - - 0 1', setup:{d3:'shield',b4:'break'} },
  { id:'S09', title:'S09 · Hậu có Khiên, Vua có Break', description:'Nước chiếu được chấp nhận vì Vua có Break và còn một nước thoát hợp lệ: ăn xuyên quân chiếu.', hints:['Hậu g6→g7; Vua h8 ăn Hậu g7 bằng Break.', 'Khác S05: ở đây Vua f5 không bảo vệ g7.'], fen:'7k/8/6Q1/5K2/8/8/8/8 w - - 0 1', setup:{g6:'shield',h8:'break'} },
  { id:'S10', title:'S10 · Có thể ăn Xe đã mất Khiên để né', description:'Nếu nước ăn hợp lệ và loại đúng nguồn dọa chiếu, không buộc phải dời Vua.', hints:['Mã c3 thử ăn d5; Xe d5→d4; sau đó Mã e2 ăn Xe d4.', 'Xe đã tiêu Khiên ở cú ăn đầu, nên không cần Break.'], fen:'7k/8/8/3r4/K7/1PN5/4N3/8 w - - 0 1', setup:{d5:'shield'} },
  { id:'R01', title:'R01 · Phản Chấn', description:'Đỡ một lần và chỉ làm choáng đúng quân vừa tấn công ở lượt kế của phe nó.', hints:['Mã c3 thử ăn Xe d5, rồi Vua h8→h7.', 'So Mã c3 với Vua a1; thử thêm một vòng để kiểm hồi.'], fen:base, setup:{d5:'rebound'} },
  { id:'B01', title:'B01 · Break × Phản Chấn', description:'Mã ăn xuyên và đáp vào d5, nhưng vẫn bị choáng ở lượt kế của Trắng.', hints:['Mã c3 ăn d5, rồi Vua h8→h7.', 'Kiểm Mã d5 không đi; Vua a1 vẫn đi.'], fen:'7k/8/8/3r4/8/2N5/1P6/K7 w - - 0 1', setup:{d5:'rebound',c3:'break'} },
  { id:'B02', title:'B02 · Break để giải chiếu', description:'Mã ăn xuyên Phản Chấn và giải chiếu, sau đó chịu choáng đúng một lượt chủ.', hints:['Mã b4 ăn Mã d3 đang chiếu Vua e1.', 'Vua Đen e8→e7; sau đó thử Mã d3 và Vua e1.'], fen:'4k3/8/8/8/1N6/3n4/P7/4K3 w - - 0 1', setup:{d3:'rebound',b4:'break'} },
  { id:'D01', title:'D01 · 64 + 40 độc, ô thường', description:'Hậu 64 độc ăn Xe 40 độc ở ô thường. Cả hai rời bàn, vì Hậu lên 104.', hints:['Chọn Hậu d4, ăn Xe e4.', 'So với D02: giữ nguyên bàn và nước ăn.'], fen:'8/6pk/8/8/3Qr3/8/1P6/K7 w - - 0 1', setup:{}, disease:{debuff:{d4:{poison:64,acid:2},e4:{poison:40}}} },
  { id:'D02', title:'D02 · 64 + 40 độc, ô Vắc-xin', description:'Cùng nước ăn nhưng e4 là Vắc-xin. Hậu sống, sạch cả độc lẫn axit; Xe vẫn bị ăn.', hints:['Chọn Hậu d4, ăn Xe e4.', 'Đọc chỉ số và nhật ký ở e4 sau nước ăn.'], fen:'8/6pk/8/8/3Qr3/8/1P6/K7 w - - 0 1', setup:{}, disease:{debuff:{d4:{poison:64,acid:2},e4:{poison:40}}, tiles:[{kind:'vaccine',squares:['e4','a3','e8','h7']}]} },
  { id:'D03', title:'D03 · Vua 100 độc vẫn giải chiếu', description:'Vua ở ngưỡng 100 mất quyền dùng kỹ năng chứ không chết hay mất quyền đi/ăn.', hints:['Vua a1 đang bị Xe b1 chiếu.', 'Dùng Vua a1 ăn Xe b1 để giải chiếu.'], fen:'7k/6p1/8/8/8/8/2P5/Kr6 w - - 0 1', setup:{}, disease:{debuff:{a1:{poison:100,quick:true}}} },
  { id:'D04', title:'D04 · Axit: tới trần và hồi', description:'Xe bắt đầu 5 axit. Mưa đẩy lên 6; ra ngoài mưa giảm 1 sau hai lượt của phe Xe, không sau hai nước chung.', hints:['Vua a1 tới a2; Vua h7 tới h8.', 'Xe d4 tới d3; Vua h8 về h7; Xe d3 tới d2.'], fen:'8/6pk/8/8/3R4/2N5/1P6/K7 w - - 0 1', setup:{}, disease:{debuff:{d4:{acid:5,poison:20}},tiles:[{kind:'acid',squares:['d4','e4','d5','e5']}]} },
  { id:'D05', title:'D05 · Khói +4 tới ngưỡng độc', description:'Xe 96 độc đứng trong khói sẽ đạt 100 sau một nhịp và rời bàn. Axit chưa bao giờ cộng vào mốc này.', hints:['Chọn Vua a1 tới a2 và xem Xe d4.', 'Không trộn ca này với Chống Đỡ hay Khiên.'], fen:'7k/6p1/8/8/3R4/8/1P6/K7 w - - 0 1', setup:{}, disease:{debuff:{d4:{poison:96}},tiles:[{kind:'corrosion',squares:['d4','e4']}]} },
  { id:'D06', title:'D06 · Hạt giống 417 tại nước 120', description:'Ảnh chụp tái lập với seed 417: 3 vùng mưa, 5 ô khói, 4 ô Vắc-xin. Không tự mở đợt mới trong bản thử.', hints:['Chọn nước hợp lệ bất kỳ. Quan sát mốc 6/10/12.', 'Chơi lại rồi lặp đúng chuỗi để đối chiếu.'], fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 61', setup:{}, disease:{seed:417,ply:120} },
  { id:'D07', title:'D07 · Vua khóa rồi hồi kỹ năng', description:'Khói đẩy Vua từ 96 lên 100. Ô Vắc-xin sau đó giải độc và mở lại kỹ năng.', hints:['Tốt b2 tới b3; Vua h8 tới h7.', 'Vua a1 tới a2 có Vắc-xin.'], fen:'7k/6p1/8/8/8/8/1P6/K7 w - - 0 1', setup:{}, disease:{debuff:{a1:{poison:96,quick:true}},tiles:[{kind:'corrosion',squares:['a1','g5']},{kind:'vaccine',squares:['a2','b4','b7','e8']}]} },

  {id:'W01',title:'W01 · Đáp vào ô bị khống chế',fen:'7k/6p1/8/8/8/8/1P1R3b/K7 w - - 0 1',setup:{},gate:{seed:7,pairs:[['d4','f6']]},description:'Quân không né ô nguy hiểm khi qua Lỗ Sâu.',hints:['Xe d2 → d4. Cặp d4 ↔ f6 đưa Xe đến e5, nơi Tượng h2 có thể ăn.']},
  {id:'W02',title:'W02 · Đầu ra bị lấp kín',fen:'1n5k/pp6/8/8/8/8/1P1R4/K7 w - - 0 1',setup:{},gate:{seed:7,pairs:[['d4','a8']]},description:'Không có ô đáp thì quân đi cổng mất, không ăn quân đang chặn.',hints:['Xe d2 → d4. Kiểm ba ô a7, b7, b8 quanh đầu ra a8.']},
  {id:'W03',title:'W03 · Cổng mở ngay dưới Xe địch',fen:'7k/6p1/8/3r4/8/8/1P6/K7 w - - 0 1',setup:{},gate:{seed:7,ply:18,pending:true,pairs:[['d5','g1']]},description:'Mở cổng sau một nước hợp lệ. Xe đang đứng trên cổng làm chính bên vừa đi bị chiếu.',hints:['Tốt b2 → b3: Xe địch từ d5 đáp f1 chiếu Vua a1.', 'Không nhảy thêm một nước chung. Vua a1 → a2 để giải chiếu.']},
  {id:'W04',title:'W04 · Ô đáp tạo chiếu hết',fen:'7k/8/5K2/8/8/8/3Q4/8 w - - 0 1',setup:{},gate:{seed:6,pairs:[['d4','h7']]},description:'Kết ván do chiếu hết từ ô đáp, không phải từ ô vào cổng.',hints:['Hậu d2 → d4, đáp g7 được Vua f6 bảo vệ. Kiểm Vua h8 hết nước.']},
  {id:'W05',title:'W05 · Cổng mở dưới chân Vua',fen:'7k/6p1/8/8/8/8/1P6/K7 w - - 0 1',setup:{},gate:{seed:7,pending:true,pairs:[['a1','c7']]},description:'Vua đứng trên đầu cổng khi nó xuất hiện không bị dịch chuyển.',hints:['Tốt b2 → b3. So vị trí Vua a1 và hai đầu cổng.']},
  {id:'W06',title:'W06 · Mốc 45: hai cặp',fen:'7k/6p1/8/8/8/8/1P6/K7 w - - 0 23',setup:{},gate:{seed:417,ply:44,pending:true},description:'Đợt dựng sẵn mở tại nước chung 45 với 4 đầu cổng.',hints:['Tốt b2 → b3. Ghi cặp cổng rồi bấm Chơi lại và đi lại cùng nước.']},
  {id:'W07',title:'W07 · Mốc 80: ba cặp',fen:'7k/6p1/8/8/8/8/1P6/K7 w - - 0 40',setup:{},gate:{seed:417,ply:79,pending:true},description:'Cùng seed, đợt dựng sẵn ở nước 80 có 6 đầu cổng.',hints:['Tốt b2 → b3. So với W06: đếm đủ 3 cặp, theo dõi 10 nước hiệu lực.']},
  {id:'W08',title:'W08 · Nước hiệu lực cuối',fen:'7k/6p1/8/8/8/8/1P1R3b/K7 w - - 0 1',setup:{},gate:{seed:7,ply:9,left:1,pairs:[['d4','f6']]},description:'Nước cuối vẫn kích hoạt cổng rồi mới gỡ nó. Không tự mở đợt kế.',hints:['Xe d2 → d4. Kiểm ô đáp e5 và bộ đếm từ 1 về 0.']},
  {id:'W09',title:'W09 · Qua cổng để giải chiếu',fen:'7k/6p1/8/8/8/2R5/1P6/K6r w - - 0 1',setup:{},gate:{seed:7,pairs:[['c2','e2']]},description:'Đang bị chiếu: nước vô can không được tính. Ô đáp của Xe mới là ô chặn đường chiếu.',hints:['Tốt b2 → b3 không giải chiếu. Xe c3 → c2 tới d1 chắn ngang hàng Vua a1.']},

  {id:'X01',title:'X01 · Mã đã vỡ Khiên: bốn hướng',fen:'8/4k3/8/8/1N6/3n4/P3K3/8 b - - 2 2',setup:{},recovery:['d3'],description:'Thế trong ảnh: Mã đen ở d3 vừa mất Khiên. Thay chữ L bằng đúng một bước theo dấu +, trên ô trống.',hints:['Chọn Mã d3, thử c3, e3, d2, d4. Đổi thế bằng Chơi lại.', 'Thử d3×b4: không được ăn hay nhảy chữ L.']},
  {id:'X02',title:'X02 · Tượng thay đường chéo bằng dấu +',fen:'7k/8/8/8/3Bp3/8/1P6/K7 w - - 0 1',setup:{},recovery:['d4'],description:'Tượng tạm được đi ngang/dọc, không chéo. Ô e4 có Tốt địch không thể ăn.',hints:['Tượng d4→d5 được; d4→e5 và d4×e4 không được.']},
  {id:'X03',title:'X03 · Tốt được đi ngang hoặc lùi một ô',fen:'7k/8/8/8/3P4/4p3/8/K7 w - - 0 1',setup:{},recovery:['d4'],description:'Dấu + thay nước thường của Tốt trong đúng lượt hồi. Không chéo, không đi hai ô.',hints:['Tốt d4→c4 hoặc d4→d3 được. Thử lùi một ô, rồi đảo màu để đối chiếu.']},
  {id:'X04',title:'X04 · Vua vẫn phải tránh đường chiếu',fen:'4r2k/8/8/8/4K3/8/P7/8 w - - 0 1',setup:{},recovery:['e4'],description:'Mẫu dựng cho Vua đang hồi: đúng một ô dấu + và phải thật sự thoát chiếu.',hints:['Vua e4→d4 hoặc f4 được; e4→e5 vẫn trong đường Xe e8; bước chéo không được.']},
  {id:'X05',title:'X05 · Hậu không đi chéo khi hồi',fen:'7k/8/8/8/3Q4/8/1P6/K7 w - - 0 1',setup:{},recovery:['d4'],description:'Dấu + thay cả tám hướng bình thường của Hậu.',hints:['Hậu d4→e4 được; d4→e5 và d4→f4 không được.']},
  {id:'X06',title:'X06 · Quân phụ cũng dùng dấu +',fen:'7k/8/8/8/3Z4/8/1P6/K7 w - - 0 1',setup:{},recovery:['d4'],description:'Quân phụ thử nghiệm tuân cùng giới hạn dấu + như các quân chuẩn.',hints:['Thử d4→d3 hoặc d4→c4. Ô chéo e5 không hợp lệ.']},
  {id:'X07',title:'X07 · Tự phá Khiên rồi đi chiếu hết',fen:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1',setup:{g6:'shield'},description:'Chủ động bỏ Khiên nhưng chỉ khi nước đi dự kiến thực hiện hợp lệ và chính quân đó chiếu.',hints:['Chọn Hậu g6, bấm Tự phá Khiên để chiếu.', 'g6→g5 không chiếu nên không tiêu Khiên; g6→g7 chiếu hết.']},
  {id:'X08',title:'X08 · Tự phá Khiên không bỏ luật ghim',fen:'4r2k/8/8/8/8/8/P3Q3/4K3 w - - 0 1',setup:{e2:'shield'},description:'Tự phá không phải quyền bỏ qua an toàn Vua. Hậu bị ghim trên cột e.',hints:['Chọn Hậu e2, bấm Tự phá Khiên để chiếu; e2→h5 làm hở Vua e1 nên bị từ chối.', 'e2×e8 hợp lệ và chiếu Vua h8.']},
  {id:'X09',title:'X09 · Khiên còn: tự phá kèm nước ăn chiếu',fen:'7k/6r1/5KQ1/8/8/8/8/8 w - - 0 1',setup:{g6:'shield'},description:'Tự phá Khiên còn nguyên kèm nước hợp lệ khác với lượt hồi sau cú đỡ: nước ăn chiếu vẫn được phép.',hints:['Chọn Hậu g6, bấm Tự phá Khiên để chiếu rồi ăn Xe g7.']},

  {id:'X10',title:'X10 · Mã thực sự đỡ đòn rồi đi dấu +',fen:'7k/8/8/8/1N6/3n4/7P/K7 w - - 0 1',setup:{d3:'shield'},description:'Không dựng sẵn hồi Khiên: Mã đen thật sự đỡ đòn rồi nhận giới hạn dấu +.',hints:['Mã b4 thử ăn d3. Sau khi đỡ, Mã d3 đi được c3.', 'Mã không được nhảy về b4 để ăn quân vừa đánh.']},

];
const mirrorSquare = (s:string) => s[0] + (9-Number(s[1]));
export function mirrorFen(s:string):string {
  const [board,turn,rights,ep,half,full]=s.split(' ');
  const flip=(v:string)=>v===v.toLowerCase()?v.toUpperCase():v.toLowerCase();
  const reversed=board.split('/').reverse().join('/').replace(/[a-z]/gi,flip);
  const swapRights=(rights.match(/[kqKQ]/g)??[]).map(flip);
  return [reversed,turn==='w'?'b':'w',[...'KQkq'].filter(r=>swapRights.includes(r)).join('')||'-',ep==='-'?'-':mirrorSquare(ep),half,full].join(' ');
}
export function initialLab(id:string, mirrored=false):WeirdState {
  const fixture=scenarios.find(s=>s.id===id); if(!fixture)throw new Error('Không tìm thấy ca QA: '+id);
  const {seen:_,...start}=weirdFromFen(mirrored?mirrorFen(fixture.fen):fixture.fen);
  const slots=Object.fromEntries(Object.entries(fixture.setup).map(([sq,kind])=>[mirrored?mirrorSquare(sq):sq,kind]));
  const stage=fixture.disease;
  const transform=(sq:string)=>mirrored?mirrorSquare(sq):sq;
  const markers=Object.fromEntries(Object.entries(stage?.debuff??{}).map(([sq,value])=>[transform(sq),value]));
  const remapIndex=(square:number)=>parseSquare(transform(nameOf(square)))!;
  let labDisease:LabDisease|undefined;
  if(stage) {
    if (stage.seed!==undefined) {
      const wx=labDiseaseSnapshot(stage.seed,stage.ply);
      labDisease={...wx,tiles:wx.tiles.map(tile=>({...tile,square:remapIndex(tile.square)}))};
    } else {
      labDisease={ply:stage.ply??0,tiles:(stage.tiles??[]).flatMap(t=>t.squares.map(sq=>({square:parseSquare(transform(sq))!,kind:t.kind,left:diseaseDuration[t.kind]})))};
    }
  }
  let labPortal:PortalLab|undefined;
  if(fixture.gate){const g=fixture.gate, ply=g.ply??0;
    const {pairs,rng}=g.pairs?{pairs:g.pairs.map(([a,b])=>[parseSquare(a)!,parseSquare(b)!] as const),rng:g.seed}:seedPairs(g.seed,ply+(g.pending?1:0));
    labPortal={seed:g.seed,rng,ply,left:g.pending?0:g.left??10,pending:g.pending,mirrored:mirrored||undefined,pairs:pairs.map(([a,b])=>[remapIndex(a),remapIndex(b)])};
  }
  const board=start.board.map((p,i):Piece|null=>{
    if(!p)return p;
    const mode=slots[nameOf(i)], status=markers[nameOf(i)];
    if(mode==='break') p={...p,abilities:[...p.abilities,'break']};
    else if(mode) p={...p,labWard:mode};
    if(fixture.recovery?.some(sq=>transform(sq)===nameOf(i)))p={...p,labQuiet:true};
    if(status) p={...p,labAcid:status.acid,labPoison:status.poison,abilities:status.quick?[...p.abilities,'quick']:p.abilities};
    return p;
  });
  return withSeen({...start,board,...(labDisease&&{labDisease}),...(labPortal&&{labPortal})});
}
const side=(c:'w'|'b')=>c==='w'?'Trắng':'Đen';
export function create(id:string, mirrored=false) {
  let state=initialLab(id,mirrored);
  return {
    view() {
      const status=weirdStatus(state);
      const result=status.over?(status.winner?side(status.winner)+' thắng ('+(status.reason==='checkmate'?'chiếu hết':status.reason)+')':status.reason==='insufficient'?'Hòa: thiếu quân.':'Ván kết thúc ('+status.reason+').'):undefined;
      const board=Object.fromEntries(state.board.flatMap((p,i)=>p?[[nameOf(i),{
        color:p.color,type:p.type,
        ability:p.labWard==='shield'?'Khiên':p.labWard==='rebound'?'Phản Chấn':live(p,'break')?'Break':live(p,'quick')?'Quick Feet':undefined,
        status:[p.labQuiet?'Khiên vỡ: chỉ đi 1 ô trống hình +, không ăn hay chiếu.':'',p.labResume?'Đợi hết lượt đối thủ để hồi tầm.':'',p.labStun?'Choáng ở lượt kế của phe này.':'',p.labAcid?`Axit ${p.labAcid}/6`:'',p.labPoison?`Độc ${p.labPoison}`:'',p.type==='k'&&(p.labPoison??0)>=100?'Khóa kỹ năng':''].filter(Boolean).join(' · ')||undefined,
      }]]:[]));
      const wx=state.labDisease;
      const weather=wx?{ply:wx.ply,tiles:Object.fromEntries(wx.tiles.map(t=>[nameOf(t.square),t.kind]))}:undefined;
      const g=state.labPortal;
      const portal=g?{seed:g.seed,ply:g.ply,left:g.left,pending:!!g.pending,pairs:g.pairs.map(pair=>pair.map(nameOf)),hold:g.hold}:undefined;
      const risk=shieldForecast(state);
      const forecast=risk?{king:nameOf(risk.king),sources:risk.sources.map(nameOf)}:undefined;
      return {turn:state.turn,board,result:portal?.hold||result,weather,portal,forecast,checks:weirdInCheck(state)?side(state.turn)+' đang bị chiếu.':undefined};
    },
    legalMoves(breakOwnShield=false) {
      if(state.labPortal?.hold||weirdStatus(state).over)return [];
      return (breakOwnShield?labShieldSacrificeMoves(state):legalMoves(state)).map(m=>({from:nameOf(m.from),to:nameOf(m.to)}));
    },
    play(from:string,to:string,breakOwnShield=false) {
      if(state.labPortal?.hold)return {ok:false,message:state.labPortal.hold};
      const a=parseSquare(from),b=parseSquare(to);
      if(a===null||b===null)return {ok:false,message:'Ô không hợp lệ.'};
      const chosen=(breakOwnShield?labShieldSacrificeMoves(state):legalMoves(state)).find(m=>m.from===a&&m.to===b);
      if(!chosen)return {ok:false,message:'Nước đi không hợp lệ.'};
      const result=playWeird(state,{from,to,promotion:chosen.promotion,via:chosen.kind,...(breakOwnShield&&{breakOwnShield:true as const})});
      if(!result||result==='forbidden')return {ok:false,message:'Nước đi không hợp lệ.'};
      state=result.state;
      const tags=result.events.flatMap(e=>e.type==='labShieldSacrifice'?['Tự phá Khiên để đi chiếu.']:e.type==='labWard'?
        [e.ward==='shield'?'Khiên đỡ đòn.':e.blocked?'Phản Chấn đỡ đòn; quân tấn công bị choáng.':'Break ăn xuyên Phản Chấn; quân ăn vẫn bị choáng.']:
        e.type==='labPortal'?[e.effect==='arrived'?`Lỗ Sâu ${e.entry} ↔ ${e.exit}: đáp ${e.to}.`:e.effect==='lost'?`Lỗ Sâu ${e.entry} ↔ ${e.exit}: hết ô đáp, mất quân.`:e.effect==='opened'?'Đợt Lỗ Sâu đã mở.':e.effect==='expired'?'Cổng hết hạn.':'Tạm dừng: nhiều quân cùng kích hoạt.']:
        e.type==='labDisease'?[e.effect==='lost'?`Độc ${e.poison}: quân ở ${e.square} rời bàn.`:e.effect==='vaccine'?`Vắc-xin ${e.square}: sạch độc và axit.`:`Độc ${e.poison}: Vua bị khóa kỹ năng, không mất Vua.`]:[]);
      return {ok:true,message:[result.notation,...tags].join(' · ')};
    },
  };
}
if (typeof window !== 'undefined') Object.assign(window,{WeirdLawLab:{scenarios,create}});
