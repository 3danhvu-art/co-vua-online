export type EndgameGoal = 'win' | 'draw';

export type EndgameDrillItem = {
  id: string;
  title: string;
  goal: EndgameGoal;
  fen: string;
  targetMoves: number;
  summary: string;
  tip: string;
};

export const ENDGAME_DRILLS: readonly EndgameDrillItem[] = [
  {
    id: 'drill-kq-vs-k',
    title: 'Vua + Hậu vs Vua',
    goal: 'win',
    fen: '4k3/8/8/8/8/8/3Q4/4K3 w - - 0 1',
    targetMoves: 15,
    summary: 'Dồn Vua Đen ra biên bàn cờ bằng kỹ thuật hộp thu nhỏ và chiếu hết.',
    tip: 'Cẩn thận đừng để Vua Đen hết nước đi khi không bị chiếu (Stalemate)!',
  },
  {
    id: 'drill-kr-vs-k',
    title: 'Vua + Xe vs Vua',
    goal: 'win',
    fen: '4k3/8/8/8/8/8/8/4K2R w - - 0 1',
    targetMoves: 20,
    summary: 'Cắt hàng bằng Xe và dùng Vua chiếm thế Đối Vua để dồn Vua địch ra biên.',
    tip: 'Giữ Xe cách xa Vua địch để không bị ăn, dùng Vua ép Vua địch lùi dần từng hàng.',
  },
  {
    id: 'drill-kp-vs-k',
    title: 'Tàn cuộc Tốt (Đối Vua)',
    goal: 'win',
    fen: '8/4k3/8/8/4K3/4P3/8/8 w - - 0 1',
    targetMoves: 25,
    summary: 'Đưa Vua đi trước Tốt, giành thế Đối Vua để hộ tống Tốt phong Hậu và chiếu hết.',
    tip: 'Luôn giữ Vua đứng trước Tốt; nước đầu tốt nhất là Ke5 giành thế Đối Vua.',
  },
  {
    id: 'drill-lucena',
    title: 'Thế Lucena (Xây cầu)',
    goal: 'win',
    fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
    targetMoves: 25,
    summary: 'Kỹ thuật tàn cuộc Xe quan trọng nhất: đuổi Vua địch rồi xây cầu bằng Xe ở hàng 4.',
    tip: 'Chiếu Vua Đen rời cột d (Rc1-c2 hoặc Rd1+), sau đó đưa Xe lên hàng 4 để che chiếu.',
  },
  {
    id: 'drill-philidor',
    title: 'Thế Philidor (Thủ hòa)',
    goal: 'draw',
    fen: '4k3/8/4P3/4K3/8/r7/8/7R b - - 0 1',
    targetMoves: 15,
    summary: 'Cầm Đen thủ hòa khi kém 1 Tốt bằng cách giữ Xe ở hàng 6 rồi chuyển xuống chiếu sau lưng.',
    tip: 'Giữ Xe ở hàng 6 chặn Vua Trắng tiến lên; khi Tốt lên e6 thì chuyển Xe xuống hàng 1 chiếu liên tục.',
  },
  {
    id: 'drill-kbb-vs-k',
    title: 'Vua + 2 Tượng vs Vua',
    goal: 'win',
    fen: '4k3/8/8/8/8/8/8/2B1KB2 w - - 0 1',
    targetMoves: 25,
    summary: 'Phối hợp cặp Tượng khác màu tạo bức tường chéo dồn Vua Đen vào góc.',
    tip: 'Đặt hai Tượng song song cạnh nhau ở trung tâm rồi thu hẹp dần không gian của Vua Đen.',
  },
];
