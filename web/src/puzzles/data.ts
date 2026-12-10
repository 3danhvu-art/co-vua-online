export type PuzzleTheme =
  | 'mateIn1'
  | 'mateIn2'
  | 'backRank'
  | 'fork'
  | 'pin'
  | 'skewer'
  | 'smothered'
  | 'endgame'
  | 'doubleAttack'
  | 'discovered'
  | 'deflection'
  | 'sacrifice';

export const THEME_LABEL: Record<PuzzleTheme, string> = {
  mateIn1: 'Chiếu hết 1 nước',
  mateIn2: 'Chiếu hết 2 nước',
  backRank: 'Hàng cuối',
  fork: 'Bắt đôi',
  pin: 'Đòn ghìm',
  skewer: 'Đòn xiên',
  smothered: 'Chiếu bí ngạt',
  endgame: 'Tàn cuộc',
  doubleAttack: 'Tấn công đôi',
  discovered: 'Chiếu mở',
  deflection: 'Đánh lạc hướng',
  sacrifice: 'Hy sinh',
};

export type DifficultyTier = 'all' | 'beginner' | 'intermediate' | 'advanced';

export const TIER_LABEL: Record<DifficultyTier, string> = {
  all: 'Mọi độ khó',
  beginner: 'Cơ bản (< 900)',
  intermediate: 'Trung cấp (900–1399)',
  advanced: 'Nâng cao (1400+)',
};

export function matchesTier(rating: number, tier: DifficultyTier): boolean {
  if (tier === 'all') return true;
  if (tier === 'beginner') return rating < 900;
  if (tier === 'intermediate') return rating >= 900 && rating < 1400;
  return rating >= 1400;
}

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
  // ================= Cơ bản (< 900 Elo) =================
  {
    id: 'pz-09',
    title: 'Hậu phối hợp Tốt chiếu hết',
    fen: '6k1/5p2/5PpQ/8/8/8/6PP/6K1 w - - 0 1',
    solution: ['h6g7'],
    rating: 450,
    themes: ['mateIn1'],
    hint: 'Tốt Trắng ở f6 đang bảo vệ trực tiếp ô g7 trước mặt Vua Đen.',
    explanation: 'Qg7# chiếu hết ngay lập tức vì Hậu được Tốt f6 bảo vệ vững chắc.',
  },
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
    id: 'pz-10',
    title: 'Chiếu hết hàng cuối (Cầm Đen)',
    fen: '4r1k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1',
    solution: ['e8e1'],
    rating: 600,
    themes: ['mateIn1', 'backRank'],
    hint: 'Hàng 1 của Trắng hoàn toàn bỏ trống.',
    explanation: 'Re1# chiếu hết hàng cuối vì Vua Trắng bị hàng tốt f2–g2–h2 chặn kín.',
  },
  {
    id: 'pz-11',
    title: 'Tốt bắt đôi Mã và Tượng',
    fen: '4k3/8/8/3p4/8/2N1B3/8/4K3 b - - 0 1',
    solution: ['d5d4', 'c3e4', 'd4e3'],
    rating: 650,
    themes: ['fork'],
    hint: 'Đẩy tốt trung tâm tiến lên để tấn công đồng thời hai quân nhẹ của Trắng.',
    explanation: '1... d4! bắt đôi Mã c3 và Tượng e3, giúp Đen ăn lời trọn vẹn một quân nhẹ.',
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
    id: 'pz-12',
    title: 'Hậu tấn công đôi Vua và Xe',
    fen: '6k1/5p2/6pp/r7/8/8/3Q1PPP/6K1 w - - 0 1',
    solution: ['d2d8', 'g8g7', 'd8a5'],
    rating: 800,
    themes: ['doubleAttack'],
    hint: 'Chiếu Vua Đen ở hàng 8 sao cho Hậu đồng thời nhắm thẳng vào Xe a5.',
    explanation: 'Qd8+ vừa chiếu Vua vừa tấn công Xe a5 không được bảo vệ theo đường chéo.',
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

  // ================= Trung cấp (900–1399 Elo) =================
  {
    id: 'pz-13',
    title: 'Tượng ghìm Hậu (Cầm Đen)',
    fen: '5bk1/5ppp/8/p7/8/2Q5/5PPP/4K3 b - - 0 1',
    solution: ['f8b4', 'c3b4', 'a5b4'],
    rating: 900,
    themes: ['pin'],
    hint: 'Đưa Tượng lên ô b4 có Tốt a5 bảo vệ để ghìm Hậu Trắng vào Vua.',
    explanation: '1... Bb4 ghìm Hậu c3 vào Vua e1; Hậu Trắng buộc phải đổi lấy Tượng.',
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
    id: 'pz-14',
    title: 'Chiếu mở bắt Hậu',
    fen: '4k3/qpp2ppp/8/4N3/8/8/PPP2PPP/4R1K1 w - - 0 1',
    solution: ['e5c6', 'e8d7', 'c6a7'],
    rating: 1000,
    themes: ['discovered'],
    hint: 'Di chuyển Mã để mở đường cho Xe e1 chiếu Vua, đồng thời Mã tấn công Hậu a7.',
    explanation: 'Nc6+ mở đường chiếu từ Xe e1 và trực tiếp tấn công Hậu Đen ở a7.',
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
    id: 'pz-15',
    title: 'Tượng xiên Vua và Xe',
    fen: '7r/5p1p/8/4k3/8/8/5PPP/2B3K1 w - - 0 1',
    solution: ['c1b2', 'e5e6', 'b2h8'],
    rating: 1150,
    themes: ['skewer'],
    hint: 'Vua Đen và Xe h8 đang nằm trên cùng một đường chéo dài.',
    explanation: 'Bb2+ xiên thẳng qua Vua e5 xuống Xe h8 ở cuối đường chéo.',
  },
  {
    id: 'pz-08',
    title: 'Hy sinh Hậu chiếu hết hàng cuối',
    fen: '3r2k1/4Qppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    solution: ['e7e8', 'd8e8', 'e1e8'],
    rating: 1200,
    themes: ['mateIn2', 'backRank', 'sacrifice'],
    hint: 'Xe Đen ở d8 đang phải gánh nhiệm vụ phòng thủ hàng cuối.',
    explanation: 'Qe8+ buộc Rxe8, sau đó Rxe8# chiếu hết hàng cuối không thể đỡ.',
  },
  {
    id: 'pz-16',
    title: 'Đòn chiếu hết Anastasia',
    fen: '7k/4N1pp/8/7Q/8/3R4/8/6K1 w - - 0 1',
    solution: ['h5h7', 'h8h7', 'd3h3'],
    rating: 1350,
    themes: ['mateIn2', 'sacrifice'],
    hint: 'Mã e7 đã khóa chặt hai ô g8 và g6. Hãy hy sinh Hậu để mở cột h cho Xe.',
    explanation: 'Qxh7+! buộc Kxh7, sau đó Rh3# tạo đòn chiếu hết Anastasia kinh điển.',
  },

  // ================= Nâng cao (1400+ Elo) =================
  {
    id: 'pz-17',
    title: 'Chiếu bí ngạt 2 nước (Philidor)',
    fen: '5r1k/6pp/7N/8/8/1Q6/6PP/6K1 w - - 0 1',
    solution: ['b3g8', 'f8g8', 'h6f7'],
    rating: 1550,
    themes: ['mateIn2', 'smothered', 'sacrifice'],
    hint: 'Hy sinh Hậu vào ô g8 để ép Xe Đen tự bịt đường thoát của Vua.',
    explanation: 'Qg8+! Rxg8 (Vua không thể ăn vì có Mã h6 bảo vệ), rồi Nf7# chiếu bí ngạt.',
  },
  {
    id: 'pz-18',
    title: 'Đòn chiếu hết Opera',
    fen: '4kr2/3n1ppp/8/6B1/8/8/5PPP/1Q1R2K1 w - - 0 1',
    solution: ['b1b8', 'd7b8', 'd1d8'],
    rating: 1700,
    themes: ['mateIn2', 'deflection', 'sacrifice'],
    hint: 'Hy sinh Hậu chiếu ở b8 để kéo Mã d7 rời khỏi vị trí phòng thủ ô d8.',
    explanation: 'Qb8+! buộc Nxb8, mở toang cột d cho Rd8# được Tượng g5 bảo vệ.',
  },
];
