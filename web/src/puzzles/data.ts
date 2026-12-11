import type { MessageKey } from '../i18n/messages/vi';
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

export const THEME_LABEL: Record<PuzzleTheme, MessageKey> = {
  mateIn1: "theme.mateIn1",
  mateIn2: "theme.mateIn2",
  mateIn3: "theme.mateIn3",
  backRank: "theme.backRank",
  fork: "theme.fork",
  pin: "theme.pin",
  skewer: "theme.skewer",
  smothered: "theme.smothered",
  endgame: "theme.endgame",
  doubleAttack: "theme.doubleAttack",
  discovered: "theme.discovered",
  deflection: "theme.deflection",
  overload: "theme.overload",
  sacrifice: "theme.sacrifice",
};

export type DifficultyTier = 'all' | 'beginner' | 'intermediate' | 'advanced';

export const TIER_LABEL: Record<DifficultyTier, MessageKey> = {
  all: "tier.all",
  beginner: "tier.beginner",
  intermediate: "tier.intermediate",
  advanced: "tier.advanced",
};

export function matchesTier(rating: number, tier: DifficultyTier): boolean {
  if (tier === 'all') return true;
  if (tier === 'beginner') return rating < 900;
  if (tier === 'intermediate') return rating >= 900 && rating < 1400;
  return rating >= 1400;
}

export type Puzzle = {
  id: string;
  title: MessageKey;
  fen: string;
  /** Chuỗi nước đi UCI xen kẽ: [Người chơi 1, Máy đáp 1, Người chơi 2, ...] */
  solution: readonly string[];
  alternativeSolutions?: readonly (readonly string[])[];
  rating: number;
  themes: readonly PuzzleTheme[];
  hint: MessageKey;
  explanation: MessageKey;
};

export const PUZZLES: readonly Puzzle[] = [
  // ================= Cơ bản (< 900 Elo) =================
  {
    id: 'pz-09',
    title: "puzzle.pz-09.title",
    fen: '6k1/5p2/5PpQ/8/8/8/6PP/6K1 w - - 0 1',
    solution: ['h6g7'],
    rating: 450,
    themes: ['mateIn1'],
    hint: "puzzle.pz-09.hint",
    explanation: "puzzle.pz-09.explanation",
  },
  {
    id: 'pz-01',
    title: "puzzle.pz-01.title",
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    solution: ['e1e8'],
    rating: 500,
    themes: ['mateIn1', 'backRank'],
    hint: "puzzle.pz-01.hint",
    explanation: "puzzle.pz-01.explanation",
  },
  {
    id: 'pz-02',
    title: "puzzle.pz-02.title",
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solution: ['h5f7'],
    rating: 550,
    themes: ['mateIn1'],
    hint: "puzzle.pz-02.hint",
    explanation: "puzzle.pz-02.explanation",
  },
  {
    id: 'pz-10',
    title: "puzzle.pz-10.title",
    fen: '4r1k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1',
    solution: ['e8e1'],
    rating: 600,
    themes: ['mateIn1', 'backRank'],
    hint: "puzzle.pz-10.hint",
    explanation: "puzzle.pz-10.explanation",
  },
  {
    id: 'pz-11',
    title: "puzzle.pz-11.title",
    fen: '4k3/8/8/3pp3/8/2N1B3/8/4K3 b - - 0 1',
    solution: ['d5d4', 'c3e4', 'd4e3'],
    rating: 650,
    themes: ['fork'],
    hint: "puzzle.pz-11.hint",
    explanation: "puzzle.pz-11.explanation",
  },
  {
    id: 'pz-03',
    title: "puzzle.pz-03.title",
    fen: 'r3k3/ppp2ppp/8/1N6/8/8/PPP2PPP/4K3 w - - 0 1',
    solution: ['b5c7', 'e8d7', 'c7a8'],
    rating: 700,
    themes: ['fork'],
    hint: "puzzle.pz-03.hint",
    explanation: "puzzle.pz-03.explanation",
  },
  {
    id: 'pz-12',
    title: "puzzle.pz-12.title",
    fen: '6k1/5p2/6pp/r7/8/8/3Q1PPP/6K1 w - - 0 1',
    solution: ['d2d8', 'g8g7', 'd8a5'],
    rating: 800,
    themes: ['doubleAttack'],
    hint: "puzzle.pz-12.hint",
    explanation: "puzzle.pz-12.explanation",
  },
  {
    id: 'pz-04',
    title: "puzzle.pz-04.title",
    fen: '4k3/ppp2ppp/4q3/8/8/8/PPP2PPP/R4RK1 w - - 0 1',
    solution: ['a1e1', 'e6e1', 'f1e1'],
    rating: 850,
    themes: ['pin'],
    hint: "puzzle.pz-04.hint",
    explanation: "puzzle.pz-04.explanation",
  },

  // ================= Trung cấp (900–1399 Elo) =================
  {
    id: 'pz-13',
    title: "puzzle.pz-13.title",
    fen: '5bk1/5ppp/8/p7/8/2Q5/5PPP/4K3 b - - 0 1',
    solution: ['f8b4', 'c3b4', 'a5b4'],
    rating: 900,
    themes: ['pin'],
    hint: "puzzle.pz-13.hint",
    explanation: "puzzle.pz-13.explanation",
  },
  {
    id: 'pz-05',
    title: "puzzle.pz-05.title",
    fen: 'r3k3/ppp2pp1/8/8/8/8/PPP2PP1/6KR w - - 0 1',
    solution: ['h1h8', 'e8d7', 'h8a8'],
    rating: 950,
    themes: ['skewer'],
    hint: "puzzle.pz-05.hint",
    explanation: "puzzle.pz-05.explanation",
  },
  {
    id: 'pz-14',
    title: "puzzle.pz-14.title",
    fen: '4k3/qpp2ppp/8/4N3/8/8/PPP2PPP/4R1K1 w - - 0 1',
    solution: ['e5c6', 'e8d7', 'c6a7'],
    rating: 1000,
    themes: ['discovered'],
    hint: "puzzle.pz-14.hint",
    explanation: "puzzle.pz-14.explanation",
  },
  {
    id: 'pz-06',
    title: "puzzle.pz-06.title",
    fen: '6rk/6pp/8/6N1/8/8/6PP/6K1 w - - 0 1',
    solution: ['g5f7'],
    rating: 1050,
    themes: ['mateIn1', 'smothered'],
    hint: "puzzle.pz-06.hint",
    explanation: "puzzle.pz-06.explanation",
  },
  {
    id: 'pz-07',
    title: "puzzle.pz-07.title",
    fen: '7k/4P1pp/8/8/8/8/8/6K1 w - - 0 1',
    solution: ['e7e8q'],
    rating: 1100,
    themes: ['mateIn1', 'endgame'],
    hint: "puzzle.pz-07.hint",
    explanation: "puzzle.pz-07.explanation",
  },
  {
    id: 'pz-15',
    title: "puzzle.pz-15.title",
    fen: '7r/5p1p/8/4k3/8/8/5PPP/2B3K1 w - - 0 1',
    solution: ['c1b2', 'e5e6', 'b2h8'],
    rating: 1150,
    themes: ['skewer'],
    hint: "puzzle.pz-15.hint",
    explanation: "puzzle.pz-15.explanation",
  },
  {
    id: 'pz-08',
    title: "puzzle.pz-08.title",
    fen: '3r2k1/4Qppp/8/b7/8/8/5PPP/4R1K1 w - - 0 1',
    solution: ['e7e8', 'd8e8', 'e1e8'],
    rating: 1200,
    themes: ['mateIn2', 'backRank', 'sacrifice'],
    hint: "puzzle.pz-08.hint",
    explanation: "puzzle.pz-08.explanation",
  },
  {
    id: 'pz-16',
    title: "puzzle.pz-16.title",
    fen: '5r1k/4N1pp/8/7Q/8/3R4/8/6K1 w - - 0 1',
    solution: ['h5h7', 'h8h7', 'd3h3'],
    rating: 1350,
    themes: ['mateIn2', 'sacrifice'],
    hint: "puzzle.pz-16.hint",
    explanation: "puzzle.pz-16.explanation",
  },

  // ================= Nâng cao (1400+ Elo) =================
  {
    id: 'pz-17',
    title: "puzzle.pz-17.title",
    fen: '5r1k/6pp/7N/8/8/1Q6/6PP/6K1 w - - 0 1',
    solution: ['b3g8', 'f8g8', 'h6f7'],
    rating: 1550,
    themes: ['mateIn2', 'smothered', 'sacrifice'],
    hint: "puzzle.pz-17.hint",
    explanation: "puzzle.pz-17.explanation",
  },
  {
    id: 'pz-18',
    title: "puzzle.pz-18.title",
    fen: '4kr2/3n1ppp/8/6B1/8/8/5PPP/1Q1R2K1 w - - 0 1',
    solution: ['b1b8', 'd7b8', 'd1d8'],
    rating: 1700,
    themes: ['mateIn2', 'deflection', 'sacrifice'],
    hint: "puzzle.pz-18.hint",
    explanation: "puzzle.pz-18.explanation",
  },

  // ================= Mở rộng & Nâng cao (Part 10) =================
  {
    id: 'pz-19',
    title: "puzzle.pz-19.title",
    fen: '8/4k3/8/8/4K3/4P3/8/8 w - - 0 1',
    solution: ['e4e5', 'e7d7', 'e5f6'],
    alternativeSolutions: [
      ['e4e5', 'e7d7', 'e5d5'],
      ['e4e5', 'e7d7', 'e5f5'],
      ['e4e5', 'e7d7', 'e5f4'],
      ['e4d5', 'e7d7', 'e3e4'],
      ['e4d5', 'e7d7', 'd5e5'],
      ['e4f5', 'e7f7', 'e3e4'],
      ['e4f5', 'e7f7', 'f5e5'],
    ],
    rating: 1150,
    themes: ['endgame'],
    hint: "puzzle.pz-19.hint",
    explanation: "puzzle.pz-19.explanation",
  },
  {
    id: 'pz-20',
    title: "puzzle.pz-20.title",
    fen: '3r2k1/5ppp/8/8/8/2Q5/5PPP/3R2K1 w - - 0 1',
    solution: ['d1d8'],
    rating: 750,
    themes: ['backRank', 'mateIn1'],
    hint: "puzzle.pz-20.hint",
    explanation: "puzzle.pz-20.explanation",
  },
  {
    id: 'pz-21',
    title: "puzzle.pz-21.title",
    fen: '2r3k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1',
    solution: ['d2d8', 'c8d8', 'd1d8'],
    rating: 1300,
    themes: ['backRank', 'deflection', 'mateIn2'],
    hint: "puzzle.pz-21.hint",
    explanation: "puzzle.pz-21.explanation",
  },
  {
    id: 'pz-22',
    title: "puzzle.pz-22.title",
    fen: '6k1/5p1p/6p1/8/2B5/5Q2/5PPP/6K1 w - - 0 1',
    solution: ['f3f7', 'g8h8', 'f7g8'],
    rating: 1450,
    themes: ['doubleAttack', 'mateIn2'],
    hint: "puzzle.pz-22.hint",
    explanation: "puzzle.pz-22.explanation",
  },
  {
    id: 'pz-23',
    title: "puzzle.pz-23.title",
    fen: '3r2k1/pp2qpp1/5n1p/8/1b6/6QP/P1P2PP1/1R1R2K1 w - - 0 1',
    solution: ['d1d8', 'e7d8', 'b1b4'],
    rating: 1500,
    themes: ['overload'],
    hint: "puzzle.pz-23.hint",
    explanation: "puzzle.pz-23.explanation",
  },
  {
    id: 'pz-24',
    title: "puzzle.pz-24.title",
    fen: '3r2k1/5ppp/8/8/3b4/8/5PPP/3Q2K1 b - - 0 1',
    solution: ['d4f2', 'g1f2', 'd8d1'],
    rating: 1600,
    themes: ['doubleAttack'],
    hint: "puzzle.pz-24.hint",
    explanation: "puzzle.pz-24.explanation",
  },
  {
    id: 'pz-25',
    title: "puzzle.pz-25.title",
    fen: '4r1k1/5ppp/8/8/q7/8/4RPPP/4R1K1 w - - 0 1',
    solution: ['e2e8', 'a4e8', 'e1e8'],
    rating: 1650,
    themes: ['sacrifice', 'deflection', 'mateIn2'],
    hint: "puzzle.pz-25.hint",
    explanation: "puzzle.pz-25.explanation",
  },
  {
    id: 'pz-26',
    title: "puzzle.pz-26.title",
    fen: '5rk1/4qpp1/6P1/8/8/8/5PP1/3Q2KR w - - 0 1',
    solution: ['h1h8', 'g8h8', 'd1h5', 'h8g8', 'h5h7'],
    rating: 1850,
    themes: ['mateIn3', 'sacrifice'],
    hint: "puzzle.pz-26.hint",
    explanation: "puzzle.pz-26.explanation",
  },
];
