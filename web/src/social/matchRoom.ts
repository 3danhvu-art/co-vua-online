import type { JoinedRoom } from './api';

/**
 * Trang vào phòng đấu theo mã. Phần sảnh/trận custom sở hữu route này; hòm thư chỉ chuyển tới đây
 * khi người chơi nhận lời mời. Đổi ở một chỗ này nếu route thật khác.
 */
export const matchRoomPath = (roomCode: string) => `/room/${encodeURIComponent(roomCode)}`;

/** state đi kèm khi chuyển trang, để trang phòng biết người chơi đến từ lời mời. */
export type MatchRoomState = { invite: JoinedRoom };
