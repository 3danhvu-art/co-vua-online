import type { MessageKey } from '../i18n/messages/vi';
export type EndgameGoal = 'win' | 'draw';

export type EndgameDrillItem = {
  id: string;
  title: MessageKey;
  goal: EndgameGoal;
  fen: string;
  targetMoves: number;
  summary: MessageKey;
  tip: MessageKey;
};

export const ENDGAME_DRILLS: readonly EndgameDrillItem[] = [
  {
    id: 'drill-kq-vs-k',
    title: "drill.drill-kq-vs-k.title",
    goal: 'win',
    fen: '4k3/8/8/8/8/8/3Q4/4K3 w - - 0 1',
    targetMoves: 15,
    summary: "drill.drill-kq-vs-k.summary",
    tip: "drill.drill-kq-vs-k.tip",
  },
  {
    id: 'drill-kr-vs-k',
    title: "drill.drill-kr-vs-k.title",
    goal: 'win',
    fen: '4k3/8/8/8/8/8/8/4K2R w - - 0 1',
    targetMoves: 20,
    summary: "drill.drill-kr-vs-k.summary",
    tip: "drill.drill-kr-vs-k.tip",
  },
  {
    id: 'drill-kp-vs-k',
    title: "drill.drill-kp-vs-k.title",
    goal: 'win',
    fen: '8/4k3/8/8/4K3/4P3/8/8 w - - 0 1',
    targetMoves: 25,
    summary: "drill.drill-kp-vs-k.summary",
    tip: "drill.drill-kp-vs-k.tip",
  },
  {
    id: 'drill-lucena',
    title: "drill.drill-lucena.title",
    goal: 'win',
    fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
    targetMoves: 25,
    summary: "drill.drill-lucena.summary",
    tip: "drill.drill-lucena.tip",
  },
  {
    id: 'drill-philidor',
    title: "drill.drill-philidor.title",
    goal: 'draw',
    fen: '4k3/8/4P3/4K3/8/r7/8/7R b - - 0 1',
    targetMoves: 15,
    summary: "drill.drill-philidor.summary",
    tip: "drill.drill-philidor.tip",
  },
  {
    id: 'drill-kbb-vs-k',
    title: "drill.drill-kbb-vs-k.title",
    goal: 'win',
    fen: '4k3/8/8/8/8/8/8/2B1KB2 w - - 0 1',
    targetMoves: 25,
    summary: "drill.drill-kbb-vs-k.summary",
    tip: "drill.drill-kbb-vs-k.tip",
  },
];
