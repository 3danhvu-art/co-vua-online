import { replay } from 'shared';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'co-vua:van-chung-may';

export function clearMoves(store: Pick<Storage, 'removeItem'>): void {
  try {
    store.removeItem(KEY);
  } catch {
    // Trình duyệt chặn lưu: vẫn chơi được.
  }
}

export function saveMoves(store: Store, moves: readonly string[]): void {
  try {
    store.setItem(KEY, JSON.stringify(moves));
  } catch {
    // Trình duyệt chặn lưu hoặc hết chỗ: vẫn chơi tiếp, chỉ không giữ được ván.
  }
}

export function loadMoves(store: Store): string[] {
  try {
    const data: unknown = JSON.parse(store.getItem(KEY) ?? '[]');
    if (!Array.isArray(data) || !data.every((move) => typeof move === 'string')) return [];
    replay(data); // ném lỗi nếu có nước sai
    return data;
  } catch {
    return [];
  }
}
