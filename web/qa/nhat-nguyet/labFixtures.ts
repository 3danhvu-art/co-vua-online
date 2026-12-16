// Extracted from the committed scenarios in web/src/events/sunMoonPreview.test.ts
// at 3cf6c7e (test file introduced in bd98e82). Keep the production reducer intact.
import { createPreview, previewReducer, type PreviewAction, type PreviewState } from '../../src/events/sunMoonPreview';

export const cases = {
  season: { title:'14 ngày · 61 Sao Nhật', section:'draw', note:'Tích đủ 14 ngày, giải cả 40 câu và dồn lượt đổi cho Nhật. Có 61 Sao Nhật, 7 Sao Nguyệt trước khi quay.' },
  pity: { title:'Bảo đảm · Lượt 70', section:'draw', note:'Đã giả lập 69 lượt Nhật chưa trúng. Quay 1 Sao Nhật để nhận bộ Ngày và xem bộ đếm về 0. Mẫu này cấp sẵn Sao, không phải thu nhập 14 ngày.' },
  login: { title:'Điểm danh · 7 mốc', section:'daily', note:'Đã nhận đủ 7 mốc vào các ngày lẻ. Xem lịch ngày 14 hoặc thử đổi Ấn, Wpoint trong mục Đổi Sao.' },
  solved: { title:'Giải xong · 40 câu', section:'shop', note:'Mỗi tuyến có 600 Ấn sau 20 câu. Thử đổi 150 Ấn lấy 1 Sao hoặc giải lại và kiểm tra xem ví có cộng lần hai không.' },
  shop: { title:'Đổi Sao · Hết hạn mức', section:'shop', note:'Đã nhận Sao miễn phí và đổi 10 Sao bằng Wpoint thử. Hai tuyến dùng chung giới hạn, nhưng Ấn từng tuyến vẫn đổi được.' },
  matches: { title:'Đấu · Đủ Ấn trong ngày', section:'arena', note:'Đã đạt 300 Ấn xếp hạng và 100 Ấn đấu bot. Vào Điểm danh, sang ngày tiếp theo rồi trở lại để kiểm tra giới hạn mới.' },
  duplicate: { title:'Vật phẩm · Đồ trùng và hòm', section:'draw', note:'Đã quay 16 lần theo mẫu: 4 món riêng, 4 lần trùng hoàn 120 Ấn, 6 hòm và 200 Wpoint thử. Mở Túi đồ thử trong ví để đối chiếu.' },
  empty: { title:'Ngày 1 · Bắt đầu từ đầu', section:'puzzles', note:'Ví trống. Chơi thử từ đầu, nhận quà điểm danh hoặc giải thế cờ đầu tiên của mỗi tuyến.' },
} as const;
export type LabCase = keyof typeof cases;
export function seed(id: LabCase) {
  let state: PreviewState = createPreview();
  const act = (a: PreviewAction) => { state = previewReducer(state, a); };
  const advance = () => act({ type:'advance' });
  const claim = () => act({ type:'login', day:state.day });
  const solveBoth = () => {
    for (let number = 1; number <= 20; number++) {
      for (const banner of ['sun','moon'] as const) act({ type:'solve', banner, number });
    }
  };
  switch (id) {
    case 'season':
      for (let day=1; day<=14; day++) {
        if (day > 1) advance();
        claim();
        for (let i=0; i<20; i++) act({ type:'match', banner:'sun', mode:'basic', roll:0.5 });
        for (let i=0; i<4; i++) act({ type:'match', banner:'sun', mode:'bot', roll:0 });
      }
      solveBoth();
      for (let i=0; i<44; i++) act({ type:'exchange', banner:'sun', source:'marks' });
      for (let i=0; i<10; i++) act({ type:'exchange', banner:'sun', source:'wpoint' });
      act({ type:'exchange', banner:'sun', source:'free' });
      break;
    case 'pity':
      state = {...state,stars:{ sun:70, moon:2 }};
      act({ type:'draw', banner:'moon', roll:0.65 });
      for (let i=1; i<70; i++) act({ type:'draw', banner:'sun', roll:0.65 });
      break;
    case 'login':
      for (let i=1; i<=7; i++) {
        claim();
        advance();
        if (i < 7) advance();
      }
      break;
    case 'solved':
      solveBoth();
      break;
    case 'shop':
      act({ type:'exchange', banner:'moon', source:'free' });
      for (let i=1; i<=6; i++) { claim(); advance(); }
      for (let i=0; i<10; i++) act({ type:'exchange', banner:i%2 ? 'moon':'sun', source:'wpoint' });
      break;
    case 'matches': {
      const rank = { type:'match', mode:'basic', banner:'sun', roll:0.999 } as const;
      for (let i=0; i<14; i++) act(rank);
      act({ ...rank, mode:'weird', banner:'moon', roll:0 });
      act(rank);
      for (let i=0; i<4; i++) act({ type:'match', mode:'bot', banner:'moon', roll:0 });
      break;
    }
    case 'duplicate':
      state = {...state,stars:{ sun:16, moon:0 }};
      for (const roll of [0,0.20,0.25,0.99,0.30,0.45,0.95,0.55]) {
        for (let i=0; i<2; i++) act({ type:'draw', banner:'sun', roll });
      }
      break;
    case 'empty':
      break;
  }
  return state;
}
