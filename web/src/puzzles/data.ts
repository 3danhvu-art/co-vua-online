export type PuzzleTheme =
  | 'mateIn1'
  | 'mateIn2'
  | 'backRank'
  | 'fork'
  | 'pin'
  | 'skewer'
  | 'smothered'
  | 'endgame';

export const THEME_LABEL: Record<PuzzleTheme, string> = {
  mateIn1: 'Chiếu hết 1 nước',
  mateIn2: 'Chiếu hết 2 nước',
  backRank: 'Hàng cuối',
  fork: 'Bắt đôi',
  pin: 'Đòn ghìm',
  skewer: 'Đòn xiên',
  smothered: 'Chiếu bí ngạt',
  endgame: 'Tàn cuộc',
};

export type Puzzle = {
  id: string;
  title: string;
  fen: string;
  /** Chuỗi nước đi UCI xen kẽ: [Người chơi 1, Máy đáp 1, Người chơi 2, ...] */
  solution: readonly string[];
  rating: number;
  themes: readonly PuzzleTheme[];
  hint: string;
  explanation: string;
};

export const PUZZLES: readonly Puzzle[] = [
  {
    id: 'pz-01',
    title: 'Chiếu hết hàng cuối',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    solution: ['e1e8'],
    rating: 500,
    themes: ['mateIn1', 'backRank'],
    hint: 'Vua Đen bị chính hàng tốt của mình chặn đường thoát.',
    explanation: 'Xe lên e8 chiếu hết ngay lập tức vì Vua Đen không có ô thoát.',
  },
  {
    id: 'pz-02',
    title: 'Đòn chiếu hết 4 nước',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solution: ['h5f7'],
    rating: 550,
    themes: ['mateIn1'],
    hint: 'Ô f7 chỉ được duy nhất Vua Đen bảo vệ.',
    explanation: 'Hậu ăn f7 được Tượng c4 bảo vệ, tạo thế chiếu hết kinh điển.',
  },
  {
    id: 'pz-03',
    title: 'Mã bắt đôi Vua và Xe',
    fen: 'r3k3/ppp2ppp/8/1N6/8/8/PPP2PPP/4K3 w - - 0 1',
    solution: ['b5c7', 'e8d7', 'c7a8'],
    rating: 700,
    themes: ['fork'],
    hint: 'Tìm ô để Mã vừa chiếu Vua vừa tấn công Xe góc bàn.',
    explanation: 'Nxc7+ chiếu Vua đồng thời tấn công Xe a8, buộc Đen phải mất Xe.',
  },
  {
    id: 'pz-04',
    title: 'Ghìm Hậu vào Vua',
    fen: '4k3/ppp2ppp/4q3/8/8/8/PPP2PPP/R4RK1 w - - 0 1',
    solution: ['a1e1', 'e6e1', 'f1e1'],
    rating: 850,
    themes: ['pin'],
    hint: 'Hậu và Vua Đen đang đứng trên cùng một cột mở.',
    explanation: 'Re1 ghìm chặt Hậu Đen vào Vua; Xe e1 đã có Xe f1 bảo vệ nên Trắng ăn lời Hậu.',
  },
  {
    id: 'pz-05',
    title: 'Đòn xiên hàng 8',
    fen: 'r3k3/ppp2pp1/8/8/8/8/PPP2PP1/6KR w - - 0 1',
    solution: ['h1h8', 'e8d7', 'h8a8'],
    rating: 950,
    themes: ['skewer'],
    hint: 'Chiếu Vua Đen dọc theo hàng ngang số 8.',
    explanation: 'Rh8+ buộc Vua Đen phải tránh, để lộ Xe a8 phía sau cho Trắng ăn không.',
  },
  {
    id: 'pz-06',
    title: 'Chiếu bí ngạt trong góc',
    fen: '6rk/6pp/8/6N1/8/8/6PP/6K1 w - - 0 1',
    solution: ['g5f7'],
    rating: 1050,
    themes: ['mateIn1', 'smothered'],
    hint: 'Mã có thể nhảy qua đầu quân khác để chiếu Vua đang bị vây kín.',
    explanation: 'Nf7# là đòn chiếu bí ngạt: Vua Đen bị chính quân mình bít hết đường chạy.',
  },
  {
    id: 'pz-07',
    title: 'Phong cấp chiếu hết',
    fen: '7k/4P1pp/8/8/8/8/8/6K1 w - - 0 1',
    solution: ['e7e8q'],
    rating: 1100,
    themes: ['mateIn1', 'endgame'],
    hint: 'Đẩy tốt xuống hàng cuối để phong Hậu.',
    explanation: 'Phong Hậu ở e8 chiếu hết ngay lập tức vì Vua Đen bị khóa ở góc h8.',
  },
  {
    id: 'pz-08',
    title: 'Hy sinh Hậu chiếu hết 2 nước',
    fen: '3r2k1/4Qppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    solution: ['e7e8', 'd8e8', 'e1e8'],
    rating: 1200,
    themes: ['mateIn2', 'backRank'],
    hint: 'Xe Đen ở d8 đang phải gánh nhiệm vụ phòng thủ hàng cuối.',
    explanation: 'Qe8+ buộc Rxe8, sau đó Rxe8# chiếu hết hàng cuối không thể đỡ.',
  },
];
