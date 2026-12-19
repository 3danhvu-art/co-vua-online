/**
 * Lưu trạng thái đã xem các tour hướng dẫn tương tác (Weird & tài khoản mới) theo localStorage.
 * Phát sự kiện tùy chỉnh để nút "Xem lại hướng dẫn" mở lại tour ngay trên màn hình đang mở.
 */

const PREFIX = 'wc:tour:';
export const TOUR_RESET_EVENT = 'wc-tour-reset';

export type WeirdTourPhase = 'weird-ability' | 'weird-deck' | 'weird-match';

export const WEIRD_TOUR_KEYS: readonly WeirdTourPhase[] = [
  'weird-ability',
  'weird-deck',
  'weird-match',
];

export const accountTourKey = (userId: string) => `account:${userId}`;

function storageKey(id: string) {
  return `${PREFIX}${id}`;
}

export function hasSeenTour(id: string): boolean {
  try {
    return localStorage.getItem(storageKey(id)) === '1';
  } catch {
    return false;
  }
}

export function markTourSeen(id: string): void {
  try {
    localStorage.setItem(storageKey(id), '1');
  } catch {
    // Bỏ qua khi trình duyệt chặn localStorage (chế độ ẩn danh).
  }
}

export function clearTourSeen(id: string): void {
  try {
    localStorage.removeItem(storageKey(id));
  } catch {
    // Bỏ qua.
  }
}

export function resetWeirdTours(): void {
  for (const key of WEIRD_TOUR_KEYS) clearTourSeen(key);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(TOUR_RESET_EVENT, { detail: { scope: 'weird' } }));
  }
}

export function resetAccountTour(userId: string): void {
  clearTourSeen(accountTourKey(userId));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(TOUR_RESET_EVENT, { detail: { scope: 'account', userId } }));
  }
}
