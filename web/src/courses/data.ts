export type CourseStageId = 'fide' | 'tactics' | 'openings' | 'defenses' | 'endgames';

export type Lesson = {
  id: string;
  stage: CourseStageId;
  title: string;
  eco?: string;
  summary: string;
  theory: readonly string[];
  fen: string;
  /** Chuỗi nước đi UCI xen kẽ: [Người học 1, Máy đáp 1, Người học 2, ...] */
  solution: readonly string[];
  /** Nếu true, bất kỳ nước chiếu hết hợp lệ nào cũng được tính là hoàn thành bài. */
  acceptAnyMate?: boolean;
  /** Nếu true, kích hoạt tra cứu sách khai cuộc (openings.json) trong lúc thực hành. */
  openingBook?: boolean;
  hint: string;
  successText: string;
};

export type CourseStage = {
  id: CourseStageId;
  number: string;
  title: string;
  description: string;
};

export const COURSE_STAGES: readonly CourseStage[] = [
  {
    id: 'fide',
    number: '01',
    title: 'Luật FIDE & Nước đi đặc biệt',
    description: 'Nắm vững nhập thành, bắt tốt qua đường và phong cấp theo luật chuẩn FIDE.',
  },
  {
    id: 'tactics',
    number: '02',
    title: 'Đòn chiến thuật cốt lõi',
    description: 'Nhận diện và thực hiện các đòn bắt đôi, ghìm quân quyết định ván đấu.',
  },
  {
    id: 'openings',
    number: '03',
    title: 'Khai cuộc (Cầm Trắng)',
    description: 'Kiểm soát trung tâm và phát triển quân với 5 hệ thống khai cuộc phổ biến nhất.',
  },
  {
    id: 'defenses',
    number: '04',
    title: 'Phòng thủ (Cầm Đen)',
    description: 'Cách đáp trả chắc chắn và phản công sắc bén trước 1. e4 và 1. d4.',
  },
  {
    id: 'endgames',
    number: '05',
    title: 'Kỹ thuật tàn cuộc căn bản',
    description: 'Kết thúc ván đấu chính xác với Hậu, Xe và kỹ thuật Đối vua (Opposition).',
  },
];

export const LESSONS: readonly Lesson[] = [
  // ================= Chặng 1: Luật FIDE =================
  {
    id: 'fide-castling',
    stage: 'fide',
    title: 'Nhập thành cánh Vua (O-O)',
    summary: 'Đưa Vua vào vị trí an toàn và kích hoạt Xe cùng lúc.',
    theory: [
      'Nhập thành là nước đi duy nhất được di chuyển 2 quân (Vua và Xe) trong cùng 1 lượt.',
      'Điều kiện: Vua và Xe chưa từng di chuyển, giữa chúng không có quân cản, và Vua không đang bị chiếu hay đi qua ô bị chiếu.',
      'Thực hành: Hãy nhập thành cánh Vua cho Trắng (kéo Vua từ e1 sang g1).',
    ],
    fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    solution: ['e1g1'],
    hint: 'Di chuyển Vua Trắng từ e1 sang g1 (2 ô về phía Xe h1).',
    successText: 'Chính xác! Vua Trắng đã an toàn ở g1 và Xe f1 sẵn sàng tham chiến.',
  },
  {
    id: 'fide-en-passant',
    stage: 'fide',
    title: 'Bắt tốt qua đường (En Passant)',
    summary: 'Bắt tốt đối phương vừa tiến 2 ô ngang qua tầm kiểm soát.',
    theory: [
      'Khi tốt đối phương đi 2 ô từ hàng xuất phát và đứng ngay cạnh tốt của bạn ở hàng 5 (với Trắng) hoặc hàng 4 (với Đen), bạn được quyền bắt qua đường.',
      'Lưu ý: Quyền bắt qua đường chỉ tồn tại duy nhất ở lượt ngay sau đó.',
      'Thực hành: Tốt Đen vừa đi d7–d5. Hãy dùng tốt e5 bắt qua đường vào ô d6.',
    ],
    fen: 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3',
    solution: ['e5d6'],
    hint: 'Đưa tốt Trắng từ e5 chéo lên ô trống d6.',
    successText: 'Tuyệt vời! Bạn vừa thực hiện chuẩn xác luật bắt tốt qua đường.',
  },
  {
    id: 'fide-promotion',
    stage: 'fide',
    title: 'Phong cấp Tốt',
    summary: 'Đưa tốt tới hàng cuối để biến thành Hậu, Xe, Tượng hoặc Mã.',
    theory: [
      'Khi tốt tiến tới hàng 8 (với Trắng) hoặc hàng 1 (với Đen), nó bắt buộc phải phong cấp thành một quân mới.',
      'Thông thường chọn phong Hậu (9 điểm) để tạo ưu thế áp đảo.',
      'Thực hành: Đẩy tốt e7 lên e8 và chọn phong Hậu.',
    ],
    fen: '8/4P1k1/8/8/8/8/8/4K3 w - - 0 1',
    solution: ['e7e8q'],
    hint: 'Di chuyển tốt e7 lên e8 và chọn Hậu trong bảng phong cấp.',
    successText: 'Chính xác! Tốt đã phong thành Hậu, Trắng thắng chắc tàn cuộc.',
  },

  // ================= Chặng 2: Chiến thuật =================
  {
    id: 'tac-fork',
    stage: 'tactics',
    title: 'Đòn bắt đôi bằng Mã',
    summary: 'Tấn công đồng thời 2 mục tiêu giá trị cao bằng một nước nhảy Mã.',
    theory: [
      'Mã là quân bắt đôi nguy hiểm nhất vì có thể nhảy qua đầu quân khác và không bị đối thủ tấn công lại theo cùng đường đi.',
      'Chiếu Vua đồng thời tấn công Xe hoặc Hậu là dạng bắt đôi mạnh nhất (Royal Fork).',
      'Thực hành: Tìm nước nhảy Mã bắt đôi Vua và Xe Đen, sau đó ăn Xe.',
    ],
    fen: 'r3k3/ppp2ppp/8/1N6/8/8/PPP2PPP/4K3 w - - 0 1',
    solution: ['b5c7', 'e8d7', 'c7a8'],
    hint: 'Nhảy Mã b5 lên c7 để vừa chiếu Vua e8 vừa uy hiếp Xe a8.',
    successText: 'Hoàn hảo! Đòn bắt đôi Nxc7+ giúp Trắng ăn gọn Xe a8.',
  },
  {
    id: 'tac-pin',
    stage: 'tactics',
    title: 'Đòn ghìm tuyệt đối',
    summary: 'Khóa chặt quân địch đứng trước Vua để ăn lời vật chất.',
    theory: [
      'Đòn ghìm tuyệt đối xảy ra khi quân bị ghìm đứng chắn trước Vua — theo luật FIDE, nó không được phép rời khỏi đường ghìm.',
      'Luôn kiểm tra xem quân ghìm của bạn đã có quân bảo vệ hay chưa trước khi thực hiện.',
      'Thực hành: Dùng Xe ghìm Hậu Đen vào Vua trên cột e.',
    ],
    fen: '4k3/ppp2ppp/4q3/8/8/8/PPP2PPP/R4RK1 w - - 0 1',
    solution: ['a1e1', 'e6e1', 'f1e1'],
    hint: 'Đưa Xe a1 sang e1; Xe f1 đã bảo vệ sẵn ô e1.',
    successText: 'Chuẩn xác! Hậu Đen bị ghìm chặt vào Vua và buộc phải mất Hậu.',
  },

  // ================= Chặng 3: Khai cuộc (Cầm Trắng) =================
  {
    id: 'open-italian',
    stage: 'openings',
    eco: 'C50',
    openingBook: true,
    title: 'Khai cuộc Ý (Italian Game)',
    summary: 'Kiểm soát trung tâm và nhắm trực diện vào điểm yếu f7.',
    theory: [
      'Nguyên tắc khai cuộc: 1) Chiếm trung tâm (e4/d4), 2) Phát triển Mã và Tượng, 3) Nhập thành sớm.',
      'Khai cuộc Ý bắt đầu bằng 1. e4 e5 2. Nf3 Nc6 3. Bc4, tạo sức ép ngay lên ô f7.',
      'Thực hành: Đi 3 nước đầu tiên của Trắng trong Khai cuộc Ý.',
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    solution: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4'],
    hint: 'Lần lượt đi tốt e4, phát triển Mã f3, rồi đưa Tượng lên c4.',
    successText: 'Tuyệt vời! Bạn đã thiết lập chuẩn thế trận Khai cuộc Ý (C50).',
  },
  {
    id: 'open-ruy-lopez',
    stage: 'openings',
    eco: 'C60',
    openingBook: true,
    title: 'Khai cuộc Tây Ban Nha (Ruy Lopez)',
    summary: 'Gây áp lực gián tiếp lên trung tâm e5 qua Mã c6.',
    theory: [
      'Ruy Lopez là một trong những khai cuộc được các Đại kiện tướng ưa chuộng nhất lịch sử.',
      'Nước 3. Bb5 tấn công Mã c6 — quân đang bảo vệ tốt e5 của Đen, tạo ưu thế không gian lâu dài.',
      'Thực hành: Thiết lập 1. e4 e5 2. Nf3 Nc6 3. Bb5.',
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    solution: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'],
    hint: 'Đi e4, phát triển Mã f3, sau đó đưa Tượng f1 lên b5.',
    successText: 'Chính xác! Bạn đã hoàn thành thế cờ mở màn của Ruy Lopez (C60).',
  },
  {
    id: 'open-scotch',
    stage: 'openings',
    eco: 'C44',
    openingBook: true,
    title: 'Khai cuộc Scotland (Scotch Game)',
    summary: 'Mở trung tâm ngay lập tức ở nước thứ 3 để tạo thế trận thoáng.',
    theory: [
      'Thay vì đưa Tượng lên c4 hay b5, Trắng đẩy ngay 3. d4 để phá vỡ trung tâm e5 của Đen.',
      'Rất phù hợp cho người chơi thích thế trận mở, dễ phát triển quân và ít lý thuyết rườm rà.',
      'Thực hành: Thiết lập 1. e4 e5 2. Nf3 Nc6 3. d4.',
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    solution: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4'],
    hint: 'Sau 1. e4 e5 2. Nf3 Nc6, đẩy tốt d2 lên d4.',
    successText: 'Chuẩn xác! Khai cuộc Scotland (C44) mở ra không gian rất thoáng cho Trắng.',
  },
  {
    id: 'open-queens-gambit',
    stage: 'openings',
    eco: 'D06',
    openingBook: true,
    title: 'Gambit Hậu (Queen’s Gambit)',
    summary: 'Thí tạm tốt cánh để giành quyền kiểm soát trung tâm.',
    theory: [
      'Sau 1. d4 d5, Trắng đi 2. c4 nhằm thách thức tốt trung tâm d5 của Đen.',
      'Đây không phải thí quân thật sự vì Trắng luôn có thể lấy lại tốt hoặc giành không gian trung tâm vượt trội.',
      'Thực hành: Thiết lập nước 1. d4 và 2. c4.',
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    solution: ['d2d4', 'd7d5', 'c2c4'],
    hint: 'Đẩy tốt d2 lên d4, sau khi Đen đáp d5 thì đẩy tốt c2 lên c4.',
    successText: 'Chính xác! Gambit Hậu (D06) là một trong những khai cuộc vững chắc nhất lịch sử.',
  },
  {
    id: 'open-london',
    stage: 'openings',
    eco: 'D02',
    openingBook: true,
    title: 'Hệ thống London (London System)',
    summary: 'Bố cục hình kim tự tháp chắc chắn, dễ áp dụng trước mọi đối thủ.',
    theory: [
      'Trắng đưa Tượng ô đen ra ngoài chuỗi tốt (Bf4) trước khi đóng khung bằng e3, c3, Nf3.',
      'Ưu điểm lớn nhất là bạn có thể áp dụng cấu trúc tương tự trước hầu hết các cách phòng thủ của Đen.',
      'Thực hành: Thiết lập 1. d4 d5 2. Bf4 Nf6 3. e3.',
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    solution: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3'],
    hint: 'Đi d4, đưa Tượng c1 lên f4, rồi củng cố bằng tốt e3.',
    successText: 'Tuyệt vời! Bạn đã nắm được bộ khung cốt lõi của Hệ thống London (D02).',
  },

  // ================= Chặng 4: Phòng thủ (Cầm Đen) =================
  {
    id: 'def-sicilian',
    stage: 'defenses',
    eco: 'B20',
    openingBook: true,
    title: 'Phòng thủ Sicilia (Sicilian Defense)',
    summary: 'Vũ khí phản công sắc bén nhất của Đen trước 1. e4.',
    theory: [
      'Bằng 1... c5, Đen tạo thế trận bất đối xứng, đổi tốt cánh c lấy tốt trung tâm d của Trắng.',
      'Sau 2. Nf3, nước 2... d6 kiểm soát ô e5 và mở đường cho Tượng c8.',
      'Thực hành (Cầm Đen): Đáp trả 1. e4 bằng 1... c5 và 2... d6.',
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    solution: ['c7c5', 'g1f3', 'd7d6'],
    hint: 'Đẩy tốt c7 lên c5, sau khi Trắng đi Nf3 thì đẩy tốt d7 lên d6.',
    successText: 'Chính xác! Phòng thủ Sicilia (B20) mang lại cơ hội phản công cực mạnh cho Đen.',
  },
  {
    id: 'def-french',
    stage: 'defenses',
    eco: 'C00',
    openingBook: true,
    title: 'Phòng thủ Pháp (French Defense)',
    summary: 'Xây dựng bức tường tốt vững chắc để thách thức trung tâm e4.',
    theory: [
      'Đen đi 1... e6 để chuẩn bị đẩy ngay 2... d5 ở nước tiếp theo, tấn công tốt e4 của Trắng.',
      'Rất chắc chắn, ít bị dính các đòn đánh nhanh vào ô f7.',
      'Thực hành (Cầm Đen): Thiết lập 1... e6 và 2... d5.',
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    solution: ['e7e6', 'd2d4', 'd7d5'],
    hint: 'Đẩy tốt e7 lên e6, sau đó đẩy d7 lên d5.',
    successText: 'Tuyệt vời! Phòng thủ Pháp (C00) giúp Đen phản công bền bỉ vào trung tâm.',
  },
  {
    id: 'def-caro-kann',
    stage: 'defenses',
    eco: 'B10',
    openingBook: true,
    title: 'Phòng thủ Caro-Kann',
    summary: 'Vững chắc như Phòng thủ Pháp nhưng không bị tắc Tượng ô trắng.',
    theory: [
      'Đen chuẩn bị nước 2... d5 bằng 1... c6, giữ đường chéo cho Tượng c8 tự do phát triển.',
      'Cấu trúc tốt của Caro-Kann cực kỳ khỏe khi bước vào tàn cuộc.',
      'Thực hành (Cầm Đen): Thiết lập 1... c6 và 2... d5.',
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    solution: ['c7c6', 'd2d4', 'd7d5'],
    hint: 'Đẩy tốt c7 lên c6, sau đó đẩy d7 lên d5.',
    successText: 'Chuẩn xác! Caro-Kann (B10) là lựa chọn hàng đầu cho lối đánh chắc chắn.',
  },
  {
    id: 'def-qgd',
    stage: 'defenses',
    eco: 'D30',
    openingBook: true,
    title: 'Từ chối Gambit Hậu (QGD)',
    summary: 'Giữ vững tốt trung tâm d5 thay vì ham ăn tốt c4.',
    theory: [
      'Trước 1. d4 d5 2. c4, Đen đi 2... e6 để bảo vệ tốt d5 và mở đường cho Tượng f8.',
      'Sau 3. Nc3, Đen phát triển 3... Nf6 để kiểm soát trung tâm và sẵn sàng nhập thành.',
      'Thực hành (Cầm Đen): Đi 2... e6 và 3... Nf6.',
    ],
    fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2',
    solution: ['e7e6', 'b1c3', 'g8f6'],
    hint: 'Đẩy tốt e7 lên e6 bảo vệ d5, rồi phát triển Mã g8 lên f6.',
    successText: 'Chính xác! QGD (D30) là nền tảng phòng thủ kinh điển chống lại 1. d4.',
  },
  {
    id: 'def-kid',
    stage: 'defenses',
    eco: 'E60',
    openingBook: true,
    title: 'Phòng thủ Ấn Độ Cánh Vua (KID)',
    summary: 'Nhường trung tâm tạm thời để phát triển Tượng fianchetto và phản công cánh Vua.',
    theory: [
      'Đen phát triển nhanh cánh Vua (Nf6, g6, Bg7, O-O), tạo pháo đài cực kỳ an toàn.',
      'Tượng g7 bắn dọc đường chéo dài h8–a1 tạo áp lực lớn lên trung tâm của Trắng.',
      'Thực hành (Cầm Đen): Thiết lập 1... Nf6, 2... g6 và 3... Bg7.',
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1',
    solution: ['g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7'],
    hint: 'Lần lượt đi Mã f6, đẩy tốt g6, rồi đưa Tượng f8 lên g7.',
    successText: 'Hoàn hảo! Thế trận Ấn Độ Cánh Vua (E60) sẵn sàng cho màn phản công bùng nổ.',
  },

  // ================= Chặng 5: Tàn cuộc =================
  {
    id: 'end-queen-mate',
    stage: 'endgames',
    title: 'Chiếu hết bằng Hậu + Vua',
    summary: 'Phối hợp Vua giữ đối diện và Hậu kết liễu trên hàng biên.',
    theory: [
      'Khi Vua địch bị dồn ra biên và Vua bạn đứng đối diện (cách 1 ô), Vua bạn đã khóa toàn bộ 3 ô thoát trước mặt Vua địch.',
      'Lúc này Hậu chỉ cần chiếu dọc theo hàng biên là chiếu hết ngay.',
      'Thực hành: Tìm nước chiếu hết 1 nước cho Trắng.',
    ],
    fen: '4k3/8/4K3/8/8/8/8/7Q w - - 0 1',
    solution: ['h1a8'],
    acceptAnyMate: true,
    hint: 'Đưa Hậu lên hàng 8 (a8 hoặc h8) để chiếu hết.',
    successText: 'Chiếu hết! Vua Trắng ở e6 khóa hết ô thoát d7, e7, f7.',
  },
  {
    id: 'end-rook-mate',
    stage: 'endgames',
    title: 'Chiếu hết bằng Xe + Vua',
    summary: 'Dùng thế đối Vua (Opposition) để Xe chiếu hết ở hàng cuối.',
    theory: [
      'Tương tự tàn cuộc Hậu, khi hai Vua đứng đối mặt trên cùng cột (e6 và e8), Vua địch không thể tiến lên.',
      'Xe chỉ cần trượt lên hàng 8 để chiếu hết.',
      'Thực hành: Đưa Xe lên hàng 8 để kết thúc ván đấu.',
    ],
    fen: '4k3/8/4K3/8/8/8/8/7R w - - 0 1',
    solution: ['h1h8'],
    acceptAnyMate: true,
    hint: 'Đẩy Xe từ h1 thẳng lên h8.',
    successText: 'Chiếu hết! Bạn đã nắm vững kỹ thuật kết liễu bằng Xe + Vua.',
  },
  {
    id: 'end-opposition',
    stage: 'endgames',
    title: 'Giành thế Đối Vua (Opposition)',
    summary: 'Đặt Vua đối diện Vua địch cách 1 ô để ép đối phương nhường đường.',
    theory: [
      'Trong tàn cuộc Tốt, bên nào đặt Vua đối diện Vua địch (cách 1 ô) khi đến lượt đối thủ đi là bên giành được thế Đối Vua.',
      'Khi đó Vua địch buộc phải lùi sang một bên, mở đường cho Vua bạn tiến lên hộ tống Tốt phong cấp.',
      'Thực hành: Đưa Vua Trắng từ e4 lên e5 để giành thế Đối Vua trực tiếp.',
    ],
    fen: '8/4k3/8/8/4K3/4P3/8/8 w - - 0 1',
    solution: ['e4e5'],
    hint: 'Di chuyển Vua Trắng thẳng lên ô e5, đối diện Vua Đen ở e7.',
    successText: 'Chính xác! Trắng giành thế Đối Vua và mở đường cho Tốt tiến tới phong cấp.',
  },
];
