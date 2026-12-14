import { useMemo } from 'react';
import { useLocale } from '../i18n/LocaleProvider';
import { translateContent, translateCopy } from '../i18n/extended/copy';
import { SpotlightTour, type TourStep } from './SpotlightTour';
import type { WeirdTourPhase } from './tourState';

const WEIRD_STEPS: Record<WeirdTourPhase, readonly TourStep[]> = {
  'weird-ability': [
    {
      id: 'ability-kit',
      target: '.wcw-kit',
      kicker: 'Chế độ Weird · Chuẩn bị',
      icon: '/art/icons/shield.png',
      title: 'Lắp 8 Kỹ năng (Ability) bí mật',
      body: 'Bạn có 8 ability khác nhau để gắn lên 16 quân cờ (bắt buộc ít nhất 4 Tốt; Vua chỉ lắp được nhóm Buff hoặc Range). Bạn có thể bấm chọn nhanh 3 bộ mẫu hoặc kéo-thả biểu tượng kỹ năng lên từng quân.',
      tip: 'Mỗi ability chỉ kích hoạt tối đa 1 lần mỗi trận. Lắp khéo léo sẽ tạo nhiều bất ngờ cho đối thủ!',
    },
    {
      id: 'ability-library',
      target: '.wcw-library',
      kicker: 'Chế độ Weird · Ẩn thông tin',
      icon: '/art/icons/jump.png',
      title: 'Thư viện 11 Ability & cơ chế suy luận',
      body: 'Bấm vào bất kỳ kỹ năng nào trong thư viện để xem mô tả chi tiết và hình minh họa động. Khi vào trận, đối thủ chỉ biết tên 8 ability bạn mang — không biết quân nào giữ cho tới khi bạn kích hoạt.',
    },
    {
      id: 'ability-next',
      target: '.wcw-setup > .wc-btn.primary',
      kicker: 'Chế độ Weird · Tiếp theo',
      icon: '/art/icons/quick.png',
      title: 'Chuyển sang chọn bộ bài phép',
      body: 'Khi bộ trang bị đã hợp lệ (không còn dòng báo đỏ), bấm nút này để xây bộ 20 thẻ bài phép mang vào trận.',
    },
  ],
  'weird-deck': [
    {
      id: 'deck-editor',
      target: '.wcw-deck',
      kicker: 'Chế độ Weird · Thẻ bài',
      icon: '/art/cards/freeze.png',
      title: 'Xây bộ 20 Thẻ bài phép',
      body: 'Chọn tối đa 3 bản cho mỗi loại trong 12 thẻ bài, hoặc bấm "Cân bằng" / "Mưu mẹo" để điền nhanh. Phân biệt rõ lá Không tính nước (đánh xong vẫn đi cờ) và lá Tính nước (thay cho nước đi).',
      tip: 'Vào trận bạn rút sẵn 3 lá, cầm tối đa 5 lá và tích năng lượng từ ăn quân (3 điểm = rút 1 lá).',
    },
    {
      id: 'deck-opponent',
      target: '.wcw-deck-list',
      kicker: 'Chế độ Weird · Đọc đối thủ',
      icon: '/art/icons/break.png',
      title: 'Xem trước bộ bài đối thủ',
      body: 'Danh sách 20 lá của đối thủ công khai ngay ở đây. Hãy chỉnh bộ bài của bạn để khắc chế (ví dụ mang Thanh Tẩy/Hạ Nhiệt chống Dung Nham, hoặc Lộ Diện chống Sương Mù và Trợ Quân).',
    },
  ],
  'weird-match': [
    {
      id: 'match-board',
      target: '.wcw-board',
      kicker: 'Trận đấu Weird · Bàn cờ',
      icon: '/art/icons/bash.png',
      title: 'Đi cờ & kích hoạt Ability',
      body: 'Chuột trái vào ô đích = đi nước thường (giữ nguyên ability). Khi một ô đến được bằng cả nước thường lẫn ability, hãy bấm chuột phải (hoặc giữ lâu trên điện thoại) vào ô đích để chọn đi bằng ability.',
      tip: 'Huy hiệu trên quân phe bạn: mờ = chưa lộ với đối thủ · sáng = đã lộ · mờ có gạch chéo đỏ = đã dùng.',
    },
    {
      id: 'match-weather',
      target: '.wcw-weather',
      kicker: 'Trận đấu Weird · Thời tiết',
      icon: '/art/icons/weather/lava.png',
      title: 'Thời tiết động & ô cảnh báo (!)',
      body: 'Mỗi trận có 1 kiểu Thời tiết (Kỷ Băng Hà, Dung Nham hoặc Thảm Hoạ). Trước 8–10 nước, các ô sắp dính sẽ gắn dấu (!). Bấm vào bất kỳ ô nào trên bàn cờ để xem chi tiết hiệu ứng ở ô đó.',
      tip: 'Cẩn thận: Vua bị cháy đủ 5 tầng hoặc rơi xuống hố Sụp Đổ là thua ngay! Shield chưa dùng đỡ được 1 lần chết thời tiết.',
    },
    {
      id: 'match-cards',
      target: '.wcw-card-fan',
      kicker: 'Trận đấu Weird · Thẻ bài',
      icon: '/art/cards/freeze.png',
      title: 'Dùng thẻ bài phép & Năng lượng',
      body: 'Ăn quân tích năng lượng (3 điểm = 1 lá). Nháy đúp để xem hiệu ứng. Kéo thẻ vào ba hàng phía đối thủ để kích hoạt, rồi chọn ô sáng nếu lá cần mục tiêu. Tối đa 1 lá mỗi lượt và 10 lá cả trận.',
    },
    {
      id: 'match-help',
      target: '.wcw-help-btn',
      kicker: 'Trận đấu Weird · Tra cứu',
      icon: '/art/icons/confident.png',
      title: 'Cần nhớ lại luật? Bấm nút ?',
      body: 'Nút ? trong giao diện ván đấu mở bảng tra cứu nhanh 11 Ability, 12 Thẻ bài, Thời tiết và Ký hiệu bất cứ lúc nào mà không làm gián đoạn ván đấu.',
      cta: { label: 'Mở trang hướng dẫn đầy đủ', to: '/guide' },
    },
  ],
};

/** Tour tương tác dạng spotlight — CHỈ dùng trong chế độ Weird (/weird và /weird-bot). */
export default function WeirdTour({
  phase,
  enabled = true,
}: {
  phase: WeirdTourPhase;
  enabled?: boolean;
}) {
  const { locale } = useLocale();
  const steps = useMemo(() => translateContent(locale, WEIRD_STEPS[phase]), [locale, phase]);
  return (
    <SpotlightTour
      tourId={phase}
      scope="weird"
      label={translateCopy(locale, "Hướng dẫn tương tác chế độ Weird")}
      steps={steps}
      enabled={enabled}
    />
  );
}
