import { useMemo } from 'react';
import { SpotlightTour, type TourStep } from './SpotlightTour';
import { accountTourKey } from './tourState';

/**
 * Giới thiệu từng tính năng của WeirdChess ngay lần đầu tài khoản vào Sảnh (/menu).
 * Lưu trạng thái theo userId trong localStorage để không lặp lại; có thể mở lại từ Sảnh hoặc Cài đặt.
 */
export default function AccountOnboarding({
  userId,
  name,
}: {
  userId: string;
  name: string;
}) {
  const steps = useMemo<readonly TourStep[]>(
    () => [
      {
        id: 'welcome-profile',
        target: '.wcp-profile',
        kicker: 'Chào mừng tài khoản mới',
        icon: '/art/pieces/wk.png',
        title: `Xin chào ${name || 'kỳ thủ'}!`,
        body: 'Tài khoản của bạn đã sẵn sàng. Hệ thống sẽ tự động lưu điểm Elo, lịch sử ván đấu, Wpoint và tiến độ giải Puzzle/Khóa học của bạn.',
        tip: 'Bạn có thể bỏ qua giới thiệu này bất kỳ lúc nào và mở lại sau trong Sảnh hoặc Cài đặt.',
      },
      {
        id: 'welcome-weird-bot',
        target: '.wcp-casual',
        kicker: 'Tính năng nổi bật · WeirdChess',
        icon: '/art/icons/shield.png',
        title: 'Chế độ Weird & Đấu Bot Weird',
        body: 'Trải nghiệm cờ vua biến thể với 11 kỹ năng ẩn (Ability), 12 thẻ bài phép và 3 kiểu thời tiết động (Kỷ Băng Hà, Dung Nham, Thảm Hoạ).',
        tip: 'Lần đầu vào chế độ Weird sẽ có tour tương tác riêng chỉ dẫn từng bước cách lắp kỹ năng, chọn bài và né thời tiết!',
      },
      {
        id: 'welcome-ranked',
        target: '.wcp-play',
        kicker: 'Thi đấu trực tuyến',
        icon: '/art/pieces/wr.png',
        title: 'Sảnh Xếp hạng & Wpoint',
        body: 'Ghép trận trực tuyến với người chơi khác ở chế độ Cờ Cổ điển để tính điểm Elo và nhận Wpoint thưởng sau mỗi ván xếp hạng.',
      },
      {
        id: 'welcome-practice',
        target: '[aria-labelledby="lobby-practice"]',
        kicker: 'Rèn luyện kỳ nghệ',
        icon: '/art/pieces/wn.png',
        title: 'Máy 13 mức Elo, HLV, Puzzle & Khóa học',
        body: 'Luyện tập cùng Stockfish (400–3600 Elo), bật Huấn luyện viên (Coach) cảnh báo sai lầm & gợi ý 2 nấc, chinh phục chuỗi Puzzle Streak và 5 chặng Khóa học từ Khai cuộc đến Tàn cuộc.',
      },
      {
        id: 'welcome-tools-shop',
        target: '[aria-labelledby="lobby-tools"]',
        kicker: 'Công cụ & Cửa hàng',
        icon: '/art/pieces/wq.png',
        title: 'Phân tích, Xếp bàn cờ & Cửa hàng Skin',
        body: 'Phân tích sâu mọi thế cờ bằng Stockfish, tự xếp bàn cờ (FEN), xem lại ván đã đấu và dùng Wpoint ghé Cửa hàng mở khóa các bộ Skin bàn cờ + hiệu ứng VFX đặc biệt.',
      },
      {
        id: 'welcome-weird-panel',
        target: '.wcp-lobby-weird',
        kicker: 'Sẵn sàng vào trận',
        icon: '/art/icons/weather/ice.png',
        title: '11 Kỹ năng Weird & Trang Hướng dẫn',
        body: 'Di chuột vào từng biểu tượng kỹ năng ở khung này để xem nhanh tác dụng, chơi thử 2 người chung máy tại /weird hoặc mở trang Hướng dẫn chi tiết bất kỳ lúc nào.',
        cta: { label: 'Xem trang Hướng dẫn đầy đủ', to: '/guide' },
      },
    ],
    [name],
  );

  return (
    <SpotlightTour
      tourId={accountTourKey(userId)}
      scope="account"
      label="Giới thiệu tính năng cho tài khoản mới"
      steps={steps}
    />
  );
}
