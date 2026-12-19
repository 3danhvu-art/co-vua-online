import { type BotLevel, type Candidate, planBotTurn, type WeirdAction, type WeirdHintSnapshot } from 'shared';

export type BotRequest = { id: number; snapshot: WeirdHintSnapshot; level: BotLevel };
/**
 * candidates: nước đi theo thứ tự thử; actions (nếu có): đổi bài / lá / nước giả đi trước, theo kế hoạch của máy
 * (planBotTurn). Không có actions = chỉ một nước đi.
 */
export type BotResponse = { id: number; candidates: Candidate[]; actions?: WeirdAction[] };

self.onmessage = ({ data }: MessageEvent<BotRequest>) => {
  const { actions, candidates } = planBotTurn(data.snapshot, data.level, { now: () => performance.now() });
  const response: BotResponse = { id: data.id, candidates, actions };
  self.postMessage(response);
};
