export type CourseStageId = 'fide' | 'tactics' | 'openings' | 'endgames';

export type Lesson = {
  id: string;
  stage: CourseStageId;
  title: string;
  summary: string;
  theory: readonly string[];
  fen: string;
  /** Chuỗi nước đi UCI xen kẽ: [Người học 1, Máy đáp 1, Người học 2, ...] */
  solution: readonly string[];
  /** Nếu true, bất kỳ nước chiếu hết hợp lệ nào cũng được tính là hoàn thành bài. */
  acceptAnyMate?: boolean;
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
    title: 'Khai cuộc thực chiến',
    description: 'Kiểm soát trung tâm, phát triển quân nhanh với các hệ thống khai cuộc kinh điển.',
  },
  {
    id: 'endgames',
    number: '04',
    title: 'Kỹ thuật tàn cuộc căn bản',
    description: 'Kết thúc ván đấu chính xác khi còn Vua + Hậu hoặc Vua + Xe.',
  },
];

export const LESSONS: readonly Lesson[] = [
  // Chặng 1: Luật FIDE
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

  // Chặng 2: Chiến thuật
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

  // Chặng 3: Khai cuộc
  {
    id: 'open-italian',
    stage: 'openings',
    title: 'Khai cuộc Ý (Italian Game · C50)',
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
    id: 'open-queens-gambit',
    stage: 'openings',
    title: 'Gambit Hậu (Queen’s Gambit · D06)',
    summary: 'Thí tạm tốt cánh để giành quyền kiểm soát trung tâm.',
    theory: [
      'Sau 1. d4 d5, Trắng đi 2. c4 nhằm thách thức tốt trung tâm d5 của Đen.',
      'Đây không phải thí quân thật sự vì Trắng luôn có thể lấy lại tốt hoặc giành không gian trung tâm vượt trội.',
      'Thực hành: Thiết lập nước 1. d4 và 2. c4.',
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    solution: ['d2d4', 'd7d5', 'c2c4'],
    hint: 'Đẩy tốt d2 lên d4, sau khi Đen đáp d5 thì đẩy tốt c2 lên c4.',
    successText: 'Chính xác! Gambit Hậu là một trong những khai cuộc vững chắc nhất lịch sử.',
  },

  // Chặng 4: Tàn cuộc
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
];
