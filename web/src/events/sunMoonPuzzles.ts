/**
 * Preview-only challenges. Not the SQL-backed event registry; never submit these
 * answers for real account rewards. Source: Lichess puzzle export (Dec 2026),
 * https://database.lichess.org/#puzzles — CC0. Ratings are puzzle snapshots,
 * not ratings of players. Each source URL identifies the original row.
 *
 * The export's first move is the opponent's setup: already applied in our FEN.
 * Even indices in solution are the player's turns, odd indices are auto-replies.
 * Sun: White forces mate. Moon: Black starts in check and defends/counters.
 */
export type SunMoonPuzzle = {
  readonly id: string;
  readonly side: 'sun' | 'moon';
  readonly number: number;
  readonly tier: number;
  readonly mode: 'standard';
  readonly rating: number;
  readonly source: string;
  readonly fen: string;
  readonly solution: readonly string[];
};

function puzzle(side: SunMoonPuzzle['side'], number: number, rating: number,
  lichessId: string, fen: string, line: string): SunMoonPuzzle {
  return {
    id: side + number, side, number, tier: Math.ceil(number / 5), mode: 'standard',
    rating, source: 'https://lichess.org/training/' + lichessId, fen,
    solution: line.split(' ').map((uci) => 'move:' + uci.slice(0, 2) + ':' + uci.slice(2)),
  };
}

export const SUN_MOON_PUZZLES: readonly SunMoonPuzzle[] = [
  puzzle('sun', 1, 522, '0OYyD', '1r6/7p/p2bN1pk/1p1b4/1P6/P4R2/N5PP/7K w - - 0 34', 'f3h3'),
  puzzle('sun', 2, 543, '7KjlW', 'r1bqk2r/pp2bppp/4p1n1/2ppN3/2PP4/1P3Q2/P4PPP/RN2KB1R w KQkq - 2 11', 'f3f7'),
  puzzle('sun', 3, 621, '1FrhY', '2r3rk/6pp/p6N/1pP2p2/1P5q/2R4P/P4PP1/6K1 w - - 0 35', 'h6f7'),
  puzzle('sun', 4, 741, '3sE51', 'r1b2r1k/pp4pp/1q6/2Npp3/3n4/6P1/PPP3KP/R2Q1R2 w - - 2 19', 'f1f8'),
  puzzle('sun', 5, 742, 'F7c6r', '4r2k/pp5p/6b1/2p1rpBp/2Bp4/8/PPP2PP1/2KR4 w - - 1 28', 'g5f6'),

  puzzle('sun', 6, 1097, '4Gdlg', '2r1rbk1/pp1R3p/6p1/1P3p2/P1b1Np1n/5P1P/5KB1/1N5R w - - 0 32', 'e4f6 g8h8 d7h7'),
  puzzle('sun', 7, 1126, 'EEa51', '1Q3b1r/3q1ppp/4pk2/3n4/P4P2/B3n3/P2RK1PP/8 w - - 7 23', 'b8e5 f6g6 e5g5'),
  puzzle('sun', 8, 1197, '9JT7B', 'rnb2rk1/6bR/2p3P1/p3p1N1/7Q/3qp3/PP3P2/R3K3 w Q - 0 22', 'h7h8 g7h8 h4h7'),
  puzzle('sun', 9, 1274, '5OQHU', 'r2qkb1r/1p3ppp/p2p4/2pBN3/3nP3/3P3P/PPP2PP1/R1Bb1RK1 w kq - 0 12', 'd5f7 e8e7 c1g5'),
  puzzle('sun', 10, 1352, '1A94d', '8/pp6/1kp1N1p1/1r5p/1QP1r2P/1KP5/8/8 w - - 5 35', 'c4c5 b6a6 e6c7'),

  puzzle('sun', 11, 1401, '6kooY', '2rb1rk1/1q3p1p/6p1/1pQ5/p7/5P2/PP3P1P/R1B1R1K1 w - - 1 25', 'c5f8 g8f8 c1h6 f8g8 e1e8'),
  puzzle('sun', 12, 1446, 'AJLXl', '1kr5/2p2p2/1pP1p3/R7/P1Q2b2/5P2/4KP2/2q5 w - - 1 44', 'a5a8 b8a8 c4a6 a8b8 a6b7'),
  puzzle('sun', 13, 1498, '6hoGQ', '5k2/2pb1npp/1qr2p2/5P2/4Q3/1P1PR2P/6P1/7K w - - 1 31', 'e4e7 f8g8 e7e8 d7e8 e3e8'),
  puzzle('sun', 14, 1655, 'Ba42D', 'rn5r/ppp3pp/2kbQn2/8/2N1p3/1P2B3/P1P2PPP/qN2K2R w K - 0 13', 'c4a5 c6b5 e6c4 b5a5 c4a4'),
  puzzle('sun', 15, 1697, '0MAkP', '1rb4r/pp1nN1pk/1b1pNn1p/5P2/3pP3/2P2R2/PP4PP/R1B3K1 w - - 0 19', 'e6g5 h6g5 f3h3 f6h5 h3h5'),

  puzzle('sun', 16, 1811, '7aEcv', 'r3k2r/6pp/p1p2p2/2B1b3/8/3q4/Q6P/4R1K1 w kq - 0 35', 'a2e6 e8d8 c5b6 e5c7 e6e7 d8c8 e7c7'),
  puzzle('sun', 17, 1846, '2InZ4', '2k3rr/R1p5/1p2N3/3pPp1n/1P1P2qp/2P5/5Q1P/R6K w - - 1 33', 'a7c7 c8b8 a1a8 b8a8 f2a2 a8b8 a2a7'),
  puzzle('sun', 18, 1917, '8Zj02', '8/2R4p/pk2p1p1/4BpP1/P1p2P2/2Pr1rbK/6R1/8 w - - 8 43', 'g2b2 b6a5 c7c5 a5a4 b2b4 a4a3 c5a5'),
  puzzle('sun', 19, 2038, 'F89c1', '3r3k/pp1n1R2/2pQ2Bp/4q1p1/8/3P3P/P1P3P1/7K w - - 6 29', 'f7h7 h8g8 g6f7 g8h7 d6g6 h7h8 g6h6'),
  puzzle('sun', 20, 2181, '8qAtD', '6r1/pb1N1pk1/1p2p2p/n1pp4/7P/qPP1P3/P1Q2P2/1K1R4 w - - 0 30', 'd1g1 g7h8 c2h7 h8h7 d7f6 h7h8 g1g8'),

  puzzle('moon', 1, 458, '2lCqY', 'r1bqkbnr/ppp1pBpp/2n5/4P3/3p4/8/PPPP1PPP/RNBQK1NR b KQkq - 0 4', 'e8f7'),
  puzzle('moon', 2, 691, '49PFQ', '8/5pk1/p6p/2p4P/P1P5/8/1P1r2Q1/5K2 b - - 0 35', 'd2g2'),
  puzzle('moon', 3, 694, '5isP0', 'r4rk1/4RBpp/p7/1p5q/3P2n1/6P1/P3QPP1/3R2K1 b - - 0 34', 'f8f7'),
  puzzle('moon', 4, 726, '7hmKT', '3r1nk1/R7/3p2R1/3K2Pp/1p5P/1P6/P7/8 b - - 0 48', 'f8g6'),
  puzzle('moon', 5, 783, '9Dgeq', 'r3k1nr/p1pq2pp/4Rp2/N2p4/1b1P4/8/PPP2PPP/RNBQ2K1 b kq - 0 12', 'd7e6'),

  puzzle('moon', 6, 1106, '8L1J7', '2Q4k/p3rr1p/1p1p1b2/3P4/2P5/4qP2/PP2B1P1/4RK1R b - - 6 31', 'e7e8 c8e8 e3e8'),
  puzzle('moon', 7, 1147, '1Vx8F', 'r2qkb1r/ppp2pp1/4b3/1Bn1P2p/4Q3/2P4P/PP1N1PP1/R1B1K2R b KQkq - 4 12', 'c7c6 b5c6 b7c6'),
  puzzle('moon', 8, 1255, '1gJRw', 'r2qk2r/p3p2p/1nQ2p1b/5bpP/2BP4/5N2/PP3PP1/R1B1K2R b KQkq - 0 15', 'f5d7 c6e4 b6c4'),
  puzzle('moon', 9, 1284, 'BY0iA', 'r1b5/ppp4p/2n3p1/1N1Q2k1/8/7P/P1q2P2/1R2KB1R b K - 0 27', 'c8f5 b5c7 c2b1'),
  puzzle('moon', 10, 1361, 'BJmvB', 'r3k2r/5BRp/1p6/p1p5/1P2pn2/P1P4P/5P1P/2R1K3 b kq - 0 20', 'e8f8 g7g4 f4d3'),

  puzzle('moon', 11, 1419, '6Weo2', '2Q5/5ppk/7p/1P6/P2PBq2/5P2/1r6/R4RbK b - - 2 37', 'g7g6 c8h3 b2h2 h1g1 h2h3'),
  puzzle('moon', 12, 1436, '4Hx7F', '8/8/p1p1p2p/P2pP1k1/1P1P3P/6K1/8/8 b - - 0 50', 'g5f5 g3f3 h6h5 f3e3 f5g4'),
  puzzle('moon', 13, 1523, '1j1X5', '4q3/p2n2k1/4Pr2/P5Q1/1ppP3P/5N2/1P4K1/5R2 b - - 2 37', 'f6g6 e6d7 g6g5 h4g5 e8d7'),
  puzzle('moon', 14, 1591, 'FFKVw', '7r/2p2pk1/2p3p1/2P5/7q/P1Q1P3/5PP1/1R4K1 b - - 3 33', 'f7f6 f2f3 h4h1 g1f2 h1b1'),
  puzzle('moon', 15, 1722, '4pmdt', '2R5/4Q3/1p2pNpp/8/6kn/7q/1P3P2/6K1 b - - 1 41', 'g4f5 e7b7 h4f3 b7f3 h3f3'),

  puzzle('moon', 16, 1864, '4PcUB', '8/2bRk3/2Q1p3/2P2p1p/2P5/4PpqP/6P1/6K1 b - - 1 34', 'e7f6 c6f3 g3e1 f3f1 c7h2 g1h2 e1f1'),
  puzzle('moon', 17, 1943, '8vDYI', '8/8/p6k/1R6/1P5p/8/1r1BKP2/8 b - - 0 50', 'b2d2 e2d2 a6b5 d2e3 h6g5 e3f3 g5f5'),
  puzzle('moon', 18, 1977, '8LuRf', 'r7/4p3/3ppkp1/q7/1p2P1PQ/1Pr2P2/2PR4/1K5R b - - 6 32', 'f6f7 h4h7 f7e8 h7h8 e8d7 h8a8 a5a8'),
  puzzle('moon', 19, 2124, '7FdOO', '4Rb2/p1kr1pp1/1q3r2/6Qp/2R5/1N6/PP3PPP/6K1 b - - 0 24', 'c7b7 c4d4 d7d4 b3d4 b6d4 g5b5 f6b6'),
  puzzle('moon', 20, 2282, '49PUQ', '2kr1r2/ppp3pp/7n/3p4/3P2B1/2P1q3/PP3RPP/R2Q2K1 b - - 2 18', 'c8b8 g4f3 h6g4 d1e2 e3f2 e2f2 g4f2'),
];
