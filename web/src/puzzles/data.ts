export type PuzzleTheme =
  | 'mateIn1'
  | 'mateIn2'
  | 'mateIn3'
  | 'backRank'
  | 'fork'
  | 'pin'
  | 'skewer'
  | 'smothered'
  | 'endgame'
  | 'doubleAttack'
  | 'discovered'
  | 'deflection'
  | 'overload'
  | 'sacrifice';

export const THEME_LABEL: Record<PuzzleTheme, string> = {
  mateIn1: 'Chiếu hết 1 nước',
  mateIn2: 'Chiếu hết 2 nước',
  mateIn3: 'Chiếu hết 3 nước',
  backRank: 'Hàng cuối',
  fork: 'Bắt đôi',
  pin: 'Đòn ghìm',
  skewer: 'Đòn xiên',
  smothered: 'Chiếu bí ngạt',
  endgame: 'Tàn cuộc',
  doubleAttack: 'Tấn công đôi',
  discovered: 'Chiếu mở',
  deflection: 'Đánh lạc hướng',
  overload: 'Quá tải',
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

  // ================= Mở rộng & Nâng cao (Part 10) =================
  {
    id: 'pz-19',
    title: 'Tàn cuộc Tốt: Phá vây phong cấp',
    fen: '8/8/8/8/1k6/8/1P1K4/8 w - - 0 1',
    solution: ['d2c2', 'b4c4', 'b2b3'],
    rating: 1150,
    themes: ['endgame'],
    hint: 'Đưa Vua sang cột c để che chắn cho Tốt b2 tiến lên.',
    explanation: 'Kc2 giữ thế đối Vua chéo và mở đường an toàn cho Tốt b3 tiến tới phong cấp.',
  },
  {
    id: 'pz-20',
    title: 'Đánh lạc hướng Hậu phòng thủ',
    fen: '3r2k1/5ppp/8/8/8/2Q5/5PPP/3R2K1 w - - 0 1',
    solution: ['d1d8'],
    rating: 750,
    themes: ['backRank', 'mateIn1'],
    hint: 'Hàng cuối của Đen không có quân nào bảo vệ ô d8.',
    explanation: 'Rxd8# chiếu hết hàng cuối ngay lập tức.',
  },
  {
    id: 'pz-21',
    title: 'Phá hủy quân phòng thủ hàng cuối',
    fen: '2r3k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1',
    solution: ['d2d8', 'c8d8', 'd1d8'],
    rating: 1300,
    themes: ['backRank', 'deflection', 'mateIn2'],
    hint: 'Hai Xe Trắng chồng trên cột d có thể xuyên thủng Xe c8 phòng thủ của Đen.',
    explanation: 'Rd8+ buộc Rxd8, sau đó Rxd8# chiếu hết hàng cuối.',
  },
  {
    id: 'pz-22',
    title: 'Tấn công đôi bằng Hậu và Tượng',
    fen: '6k1/5p1p/6p1/8/2B5/5Q2/5PPP/6K1 w - - 0 1',
    solution: ['f3f7', 'g8h8', 'f7g8'],
    rating: 1450,
    themes: ['doubleAttack', 'mateIn2'],
    hint: 'Dùng Hậu ăn Tốt f7 chiếu Vua để ép Vua Đen vào góc h8, rồi kết liễu ở g8 với Tượng c4 bảo vệ.',
    explanation: '1. Qxf7+ Kh8 2. Qg8# chiếu hết với Tượng c4 bảo vệ từ xa.',
  },
  {
    id: 'pz-23',
    title: 'Hậu Đen quá tải ở hàng 7',
    fen: '3r2k1/pp2qpp1/7p/8/1b6/8/P1P2PPP/1R1R2K1 w - - 0 1',
    solution: ['d1d8', 'e7d8', 'b1b4'],
    rating: 1500,
    themes: ['overload'],
    hint: 'Hậu Đen e7 đang phải gánh nhiệm vụ bảo vệ cả Xe d8 lẫn Tượng b4.',
    explanation: '1. Rxd8+ Qxd8 2. Rxb4 giúp Trắng ăn trọn Tượng b4 do Hậu Đen bị quá tải.',
  },
  {
    id: 'pz-24',
    title: 'Chiếu mở bắt Hậu (Cầm Đen)',
    fen: '3r2k1/5ppp/8/8/3b4/8/5PPP/3Q2K1 b - - 0 1',
    solution: ['d4f2', 'g1f2', 'd8d1'],
    rating: 1600,
    themes: ['discovered', 'doubleAttack'],
    hint: 'Tượng d4 ăn f2 chiếu Vua để mở toang cột d cho Xe d8 bắt Hậu d1.',
    explanation: '1... Bxf2+! 2. Kxf2 Rxd1 giúp Đen thắng gọn Hậu Trắng bằng đòn chiếu mở.',
  },
  {
    id: 'pz-25',
    title: 'Thí Xe kéo Hậu chiếu hết 2 nước',
    fen: '4r1k1/5ppp/8/8/q7/8/4RPPP/4R1K1 w - - 0 1',
    solution: ['e2e8', 'a4e8', 'e1e8'],
    rating: 1650,
    themes: ['sacrifice', 'deflection', 'mateIn2'],
    hint: 'Thí Xe e2 ăn Xe e8 để kéo Hậu a4 rời vị trí, rồi Xe e1 chiếu hết.',
    explanation: '1. Rxe8+ Qxe8 2. Rxe8# hoàn tất đòn kéo quân phòng thủ và chiếu hết hàng cuối.',
  },
  {
    id: 'pz-26',
    title: 'Đòn chiếu hết Thang máy (Ladder Mate)',
    fen: '4k3/8/8/8/8/8/R7/1R4K1 w - - 0 1',
    solution: ['b1b7', 'e8d8', 'a2a8'],
    rating: 1850,
    themes: ['mateIn2', 'endgame'],
    hint: 'Dùng một Xe cắt ngang hàng 7 để khóa Vua Đen trên hàng 8, rồi Xe kia chiếu hết.',
    explanation: 'Rb7 cắt đứt đường thoát xuống hàng 7, sau đó Ra8# hoàn tất đòn chiếu hết hai Xe.',
  },
];
