type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'co-vua:hien-danh-gia';

export function loadShowEval(store: Store): boolean {
  try {
    return store.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function saveShowEval(store: Store, on: boolean): void {
  try {
    store.setItem(KEY, on ? '1' : '0');
  } catch {
    // Trình duyệt chặn lưu: công tắc vẫn dùng được, chỉ không nhớ.
  }
}
