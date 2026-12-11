import { type BotLevel, type Candidate, chooseBotMove, type WeirdHintSnapshot } from 'shared';

export type BotRequest = { id: number; snapshot: WeirdHintSnapshot; level: BotLevel };
export type BotResponse = { id: number; candidates: Candidate[] };

self.onmessage = ({ data }: MessageEvent<BotRequest>) => {
  const response: BotResponse = { id: data.id, candidates: chooseBotMove(data.snapshot, data.level) };
  self.postMessage(response);
};
