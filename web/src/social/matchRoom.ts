import type { JoinedRoom } from './api';

/**
 * Link vào phòng đấu theo mã. Sảnh (/menu) tự vào phòng khi thấy ?room=MÃ, rồi bỏ mã khỏi địa chỉ;
 * hòm thư chỉ chuyển tới đây khi người chơi nhận lời mời.
 */
export const matchRoomPath = (roomCode: string) => `/menu?room=${encodeURIComponent(roomCode)}`;

/** state đi kèm khi chuyển trang, để sảnh biết người chơi đến từ lời mời. */
export type MatchRoomState = { invite: JoinedRoom };
