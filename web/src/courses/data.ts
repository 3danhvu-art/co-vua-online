import type { MessageKey } from '../i18n/messages/vi';
export type CourseStageId = 'fide' | 'tactics' | 'openings' | 'defenses' | 'endgames';

export type Lesson = {
  id: string;
  stage: CourseStageId;
  title: MessageKey;
  eco?: string;
  summary: MessageKey;
  theory: readonly MessageKey[];
  fen: string;
  /** Chuỗi nước đi UCI xen kẽ: [Người học 1, Máy đáp 1, Người học 2, ...] */
  solution: readonly string[];
  /** Nếu true, bất kỳ nước chiếu hết hợp lệ nào cũng được tính là hoàn thành bài. */
  acceptAnyMate?: boolean;
  /** Nếu true, kích hoạt tra cứu sách khai cuộc (openings.json) trong lúc thực hành. */
  openingBook?: boolean;
  hint: MessageKey;
  successText: MessageKey;
};

export type CourseStage = {
  id: CourseStageId;
  number: string;
  title: MessageKey;
  description: MessageKey;
};

export const COURSE_STAGES: readonly CourseStage[] = [
  {
    id: 'fide',
    number: '01',
    title: "stage.fide.title",
    description: "stage.fide.description",
  },
  {
    id: 'tactics',
    number: '02',
    title: "stage.tactics.title",
    description: "stage.tactics.description",
  },
  {
    id: 'openings',
    number: '03',
    title: "stage.openings.title",
    description: "stage.openings.description",
  },
  {
    id: 'defenses',
    number: '04',
    title: "stage.defenses.title",
    description: "stage.defenses.description",
  },
  {
    id: 'endgames',
    number: '05',
    title: "stage.endgames.title",
    description: "stage.endgames.description",
  },
];

export const LESSONS: readonly Lesson[] = [
  // ================= Chặng 1: Luật FIDE =================
  {
    id: 'fide-castling',
    stage: 'fide',
    title: "course.fide-castling.title",
    summary: "course.fide-castling.summary",
    theory: [
      "course.fide-castling.theory.1",
      "course.fide-castling.theory.2",
      "course.fide-castling.theory.3",
    ],
    fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    solution: ['e1g1'],
    hint: "course.fide-castling.hint",
    successText: "course.fide-castling.successText",
  },
  {
    id: 'fide-en-passant',
    stage: 'fide',
    title: "course.fide-en-passant.title",
    summary: "course.fide-en-passant.summary",
    theory: [
      "course.fide-en-passant.theory.1",
      "course.fide-en-passant.theory.2",
      "course.fide-en-passant.theory.3",
    ],
    fen: 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3',
    solution: ['e5d6'],
    hint: "course.fide-en-passant.hint",
    successText: "course.fide-en-passant.successText",
  },
  {
    id: 'fide-promotion',
    stage: 'fide',
    title: "course.fide-promotion.title",
    summary: "course.fide-promotion.summary",
    theory: [
      "course.fide-promotion.theory.1",
      "course.fide-promotion.theory.2",
      "course.fide-promotion.theory.3",
    ],
    fen: '8/4P1k1/8/8/8/8/8/4K3 w - - 0 1',
    solution: ['e7e8q'],
    hint: "course.fide-promotion.hint",
    successText: "course.fide-promotion.successText",
  },

  // ================= Chặng 2: Chiến thuật =================
  {
    id: 'tac-fork',
    stage: 'tactics',
    title: "course.tac-fork.title",
    summary: "course.tac-fork.summary",
    theory: [
      "course.tac-fork.theory.1",
      "course.tac-fork.theory.2",
      "course.tac-fork.theory.3",
    ],
    fen: 'r3k3/ppp2ppp/8/1N6/8/8/PPP2PPP/4K3 w - - 0 1',
    solution: ['b5c7', 'e8d7', 'c7a8'],
    hint: "course.tac-fork.hint",
    successText: "course.tac-fork.successText",
  },
  {
    id: 'tac-pin',
    stage: 'tactics',
    title: "course.tac-pin.title",
    summary: "course.tac-pin.summary",
    theory: [
      "course.tac-pin.theory.1",
      "course.tac-pin.theory.2",
      "course.tac-pin.theory.3",
    ],
    fen: '4k3/ppp2ppp/4q3/8/8/8/PPP2PPP/R4RK1 w - - 0 1',
    solution: ['a1e1', 'e6e1', 'f1e1'],
    hint: "course.tac-pin.hint",
    successText: "course.tac-pin.successText",
  },

  // ================= Chặng 3: Khai cuộc (Cầm Trắng) =================
  {
    id: 'open-italian',
    stage: 'openings',
    eco: 'C50',
    openingBook: true,
    title: "course.open-italian.title",
    summary: "course.open-italian.summary",
    theory: [
      "course.open-italian.theory.1",
      "course.open-italian.theory.2",
      "course.open-italian.theory.3",
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    solution: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4'],
    hint: "course.open-italian.hint",
    successText: "course.open-italian.successText",
  },
  {
    id: 'open-ruy-lopez',
    stage: 'openings',
    eco: 'C60',
    openingBook: true,
    title: "course.open-ruy-lopez.title",
    summary: "course.open-ruy-lopez.summary",
    theory: [
      "course.open-ruy-lopez.theory.1",
      "course.open-ruy-lopez.theory.2",
      "course.open-ruy-lopez.theory.3",
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    solution: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'],
    hint: "course.open-ruy-lopez.hint",
    successText: "course.open-ruy-lopez.successText",
  },
  {
    id: 'open-scotch',
    stage: 'openings',
    eco: 'C44',
    openingBook: true,
    title: "course.open-scotch.title",
    summary: "course.open-scotch.summary",
    theory: [
      "course.open-scotch.theory.1",
      "course.open-scotch.theory.2",
      "course.open-scotch.theory.3",
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    solution: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4'],
    hint: "course.open-scotch.hint",
    successText: "course.open-scotch.successText",
  },
  {
    id: 'open-queens-gambit',
    stage: 'openings',
    eco: 'D06',
    openingBook: true,
    title: "course.open-queens-gambit.title",
    summary: "course.open-queens-gambit.summary",
    theory: [
      "course.open-queens-gambit.theory.1",
      "course.open-queens-gambit.theory.2",
      "course.open-queens-gambit.theory.3",
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    solution: ['d2d4', 'd7d5', 'c2c4'],
    hint: "course.open-queens-gambit.hint",
    successText: "course.open-queens-gambit.successText",
  },
  {
    id: 'open-london',
    stage: 'openings',
    eco: 'D02',
    openingBook: true,
    title: "course.open-london.title",
    summary: "course.open-london.summary",
    theory: [
      "course.open-london.theory.1",
      "course.open-london.theory.2",
      "course.open-london.theory.3",
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    solution: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3'],
    hint: "course.open-london.hint",
    successText: "course.open-london.successText",
  },

  // ================= Chặng 4: Phòng thủ (Cầm Đen) =================
  {
    id: 'def-sicilian',
    stage: 'defenses',
    eco: 'B20',
    openingBook: true,
    title: "course.def-sicilian.title",
    summary: "course.def-sicilian.summary",
    theory: [
      "course.def-sicilian.theory.1",
      "course.def-sicilian.theory.2",
      "course.def-sicilian.theory.3",
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    solution: ['c7c5', 'g1f3', 'd7d6'],
    hint: "course.def-sicilian.hint",
    successText: "course.def-sicilian.successText",
  },
  {
    id: 'def-french',
    stage: 'defenses',
    eco: 'C00',
    openingBook: true,
    title: "course.def-french.title",
    summary: "course.def-french.summary",
    theory: [
      "course.def-french.theory.1",
      "course.def-french.theory.2",
      "course.def-french.theory.3",
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    solution: ['e7e6', 'd2d4', 'd7d5'],
    hint: "course.def-french.hint",
    successText: "course.def-french.successText",
  },
  {
    id: 'def-caro-kann',
    stage: 'defenses',
    eco: 'B10',
    openingBook: true,
    title: "course.def-caro-kann.title",
    summary: "course.def-caro-kann.summary",
    theory: [
      "course.def-caro-kann.theory.1",
      "course.def-caro-kann.theory.2",
      "course.def-caro-kann.theory.3",
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    solution: ['c7c6', 'd2d4', 'd7d5'],
    hint: "course.def-caro-kann.hint",
    successText: "course.def-caro-kann.successText",
  },
  {
    id: 'def-qgd',
    stage: 'defenses',
    eco: 'D30',
    openingBook: true,
    title: "course.def-qgd.title",
    summary: "course.def-qgd.summary",
    theory: [
      "course.def-qgd.theory.1",
      "course.def-qgd.theory.2",
      "course.def-qgd.theory.3",
    ],
    fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2',
    solution: ['e7e6', 'b1c3', 'g8f6'],
    hint: "course.def-qgd.hint",
    successText: "course.def-qgd.successText",
  },
  {
    id: 'def-kid',
    stage: 'defenses',
    eco: 'E60',
    openingBook: true,
    title: "course.def-kid.title",
    summary: "course.def-kid.summary",
    theory: [
      "course.def-kid.theory.1",
      "course.def-kid.theory.2",
      "course.def-kid.theory.3",
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1',
    solution: ['g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7'],
    hint: "course.def-kid.hint",
    successText: "course.def-kid.successText",
  },

  // ================= Chặng 5: Tàn cuộc =================
  {
    id: 'end-queen-mate',
    stage: 'endgames',
    title: "course.end-queen-mate.title",
    summary: "course.end-queen-mate.summary",
    theory: [
      "course.end-queen-mate.theory.1",
      "course.end-queen-mate.theory.2",
      "course.end-queen-mate.theory.3",
    ],
    fen: '4k3/8/4K3/8/8/8/8/7Q w - - 0 1',
    solution: ['h1a8'],
    acceptAnyMate: true,
    hint: "course.end-queen-mate.hint",
    successText: "course.end-queen-mate.successText",
  },
  {
    id: 'end-rook-mate',
    stage: 'endgames',
    title: "course.end-rook-mate.title",
    summary: "course.end-rook-mate.summary",
    theory: [
      "course.end-rook-mate.theory.1",
      "course.end-rook-mate.theory.2",
      "course.end-rook-mate.theory.3",
    ],
    fen: '4k3/8/4K3/8/8/8/8/7R w - - 0 1',
    solution: ['h1h8'],
    acceptAnyMate: true,
    hint: "course.end-rook-mate.hint",
    successText: "course.end-rook-mate.successText",
  },
  {
    id: 'end-opposition',
    stage: 'endgames',
    title: "course.end-opposition.title",
    summary: "course.end-opposition.summary",
    theory: [
      "course.end-opposition.theory.1",
      "course.end-opposition.theory.2",
      "course.end-opposition.theory.3",
    ],
    fen: '8/4k3/8/8/4K3/4P3/8/8 w - - 0 1',
    solution: ['e4e5'],
    hint: "course.end-opposition.hint",
    successText: "course.end-opposition.successText",
  },
];
