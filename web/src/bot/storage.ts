import type { Color } from 'shared';
import { replay } from 'shared';
import { LEVELS, type Level } from './engine';

export type BotMatch = { level: Level; you: Color; moves: string[] };

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const KEY = 'co-vua:van-voi-may';

export function saveBotMatch(store: Store, match: BotMatch | null): void {
  try {
    if (match) store.setItem(KEY, JSON.stringify(match));
    else store.removeItem(KEY);
  } catch {
    // Trình duyệt chặn lưu: vẫn chơi được.
  }
}

export function loadBotMatch(store: Store): BotMatch | null {
  try {
    const data = JSON.parse(store.getItem(KEY) ?? 'null') as BotMatch | null;
    if (!data || !Object.hasOwn(LEVELS, data.level) || (data.you !== 'w' && data.you !== 'b')) return null;
    replay(data.moves); // ném lỗi nếu hỏng
    return data;
  } catch {
    return null;
  }
}
