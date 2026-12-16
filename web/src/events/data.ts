import type { EventArtSet } from './EventArt';
import sunMoonCopy from './sunMoonPreviewCopy';
import { liveCopy } from './sunMoonLiveCopy';
import { LOGIN_REWARDS, MARKS_PER_STAR, PUZZLE_MARKS, SEASON_DAYS } from './sunMoonPreview';
import type { Locale } from '../i18n/locale';
import { translateContent } from '../i18n/extended/copy';
import { LESSONS } from '../courses/data';
import { loadCourseProgress } from '../courses/storage';
import { PUZZLES } from '../puzzles/data';
import { loadPuzzleProgress } from '../puzzles/storage';

export type EventCategory = 'skin' | 'mode' | 'challenge' | 'season';
export type NoticeTag = 'update' | 'skin' | 'feature' | 'system';
export type EventTone = 'solar' | 'crimson' | 'arcane' | 'emerald' | 'notice';

export type EventHighlightTile = {
  icon: string;
  label: string;
  value: string;
};

export type EventMilestone = {
  id: string;
  label: string;
  current: number;
  target: number;
  reward: string;
};

export type EventAction = {
  label: string;
  to: string;
  icon?: string;
};

export type GameEvent = {
  id: string;
  category: EventCategory;
  tone: EventTone;
  artPosition: string;
  badge: string;
  status: 'active' | 'permanent';
  statusText: string;
  duration: string;
  icon: string;
  artSet?: EventArtSet;
  banner: string;
  cover: string;
  shortTitle: string;
  title: string;
  summary: string;
  highlights: readonly EventHighlightTile[];
  rules: readonly string[];
  primaryAction: EventAction;
  secondaryAction?: EventAction;
  hasLiveProgress?: boolean;
};

export type NoticeChangeItem = {
  tag: 'MỚI' | 'SKIN' | 'CÂN BẰNG' | 'SỬA LỖI';
  icon: string;
  text: string;
};

export type GameNotice = {
  id: string;
  tag: NoticeTag;
  tone: EventTone;
  artPosition: string;
  badge: string;
  date: string;
  version?: string;
  pinned?: boolean;
  icon: string;
  banner: string;
  shortTitle: string;
  title: string;
  summary: string;
  tldr: readonly string[];
  changes: readonly NoticeChangeItem[];
  primaryAction?: EventAction;
};

export type PlayerEventProgress = {
  puzzlesSolved: number;
  puzzlesTotal: number;
  bestStreak: number;
  lessonsDone: number;
  lessonsTotal: number;
};

export function readPlayerEventProgress(): PlayerEventProgress {
  try {
    const puzzle = loadPuzzleProgress(localStorage);
    const course = loadCourseProgress(localStorage);
    return {
      puzzlesSolved: puzzle.solvedIds.length,
      puzzlesTotal: PUZZLES.length,
      bestStreak: puzzle.bestStreak,
      lessonsDone: course.completedIds.length,
      lessonsTotal: LESSONS.length,
    };
  } catch {
    return {
      puzzlesSolved: 0,
      puzzlesTotal: PUZZLES.length,
      bestStreak: 0,
      lessonsDone: 0,
      lessonsTotal: LESSONS.length,
    };
  }
}

function sourceEventMilestones(
  eventId: string,
  progress: PlayerEventProgress,
): readonly EventMilestone[] {
  if (eventId === 'puzzle-course-sprint') {
    return [
      {
        id: 'ms-puzzles',
        label: 'Giải đúng 10 bài Puzzle chiến thuật',
        current: Math.min(progress.puzzlesSolved, 10),
        target: 10,
        reward: 'Huy hiệu Chiến thuật',
      },
      {
        id: 'ms-streak',
        label: 'Đạt chuỗi Puzzle Streak 5 bài liên tiếp',
        current: Math.min(progress.bestStreak, 5),
        target: 5,
        reward: 'Mốc Bất bại',
      },
      {
        id: 'ms-courses',
        label: 'Hoàn thành 5 bài học Khai cuộc / Phòng thủ',
        current: Math.min(progress.lessonsDone, 5),
        target: 5,
        reward: 'Chứng chỉ Học viện',
      },
    ];
  }
  return [];
}

function asset(rel: string): string {
  const base = import.meta.env.BASE_URL ?? '/';
  return `${base}${rel}`;
}

function sourceGameEvents(): readonly GameEvent[] {
  return [
    {
      id: 'sun-moon-launch',
      artSet: '01-sun-moon',
      category: 'skin',
      tone: 'solar',
      artPosition: '58% center',
      badge: 'SKIN HUYỀN THOẠI',
      status: 'active',
      statusText: 'Đang diễn ra',
      duration: 'Bộ skin Ngày & Đêm',
      icon: asset('art/skins/sun-moon-goddess/pieces/wk.png'),
      banner: asset('art/banners/update-news.png'),
      cover: asset('art/events/cover-sun-moon.png'),
      shortTitle: 'Nhật Nguyệt Thần Điện',
      title: 'Sự kiện Ra mắt — Nhật Nguyệt Thần Điện',
      summary:
        'Bộ skin Huyền thoại tự động đổi 2 giao diện Nhật Điện (Ngày) và Nguyệt Điện (Đêm) theo theme, kèm bộ quân ánh dương – ánh nguyệt riêng.',
      highlights: [
        {
          icon: asset('art/skins/sun-moon-goddess/pieces/wk.png'),
          label: 'Nhật Điện (Ngày)',
          value: 'Vàng ánh dương',
        },
        {
          icon: asset('art/skins/sun-moon-goddess/pieces/bk.png'),
          label: 'Nguyệt Điện (Đêm)',
          value: 'Xanh tinh tú',
        },
        {
          icon: asset('art/icons/pixel/winner.png'),
          label: 'Hạng Skin',
          value: 'Huyền thoại',
        },
        {
          icon: asset('art/icons/pixel/correct.png'),
          label: 'Mở bán Shop',
          value: '15.000 Wpoint',
        },
      ],
      rules: [
        'Vào Shop Skin để xem trước trực tiếp cả 2 chế độ Ngày (Nhật Điện) và Đêm (Nguyệt Điện) trước khi mở khóa.',
        'Sau khi sở hữu, nhấn trang bị trong Shop: giao diện Sảnh, bàn cờ và toàn bộ bộ quân sẽ đổi ngay lập tức.',
        'Đổi nút Ngày/Đêm ở góc phải trên cùng để chuyển nhanh giữa Nhật Điện và Nguyệt Điện bất cứ lúc nào.',
      ],
      primaryAction: { label: 'Mở Shop Skin →', to: '/shop', icon: asset('art/skins/sun-moon-goddess/pieces/wk.png') },
      secondaryAction: { label: 'Thử trên bàn cờ', to: '/bot', icon: asset('art/skins/sun-moon-goddess/pieces/bk.png') },
    },
    {
      id: 'horrorfic-night',
      artSet: '02-horrorfic',
      category: 'skin',
      tone: 'crimson',
      artPosition: '78% center',
      badge: 'SỰ KIỆN SKIN',
      status: 'active',
      statusText: 'Đang diễn ra',
      duration: 'Đang mở tại Shop',
      icon: asset('art/skins/horrorfic-chess/pieces/bk.png'),
      banner: asset('art/banners/horrorfic-skin.png'),
      cover: asset('art/events/cover-horrorfic.png'),
      shortTitle: 'Tử Địa Horrorfic Chess',
      title: 'Khám phá Tử Địa — Skin Horrorfic Chess',
      summary:
        'Hai thế giới Xương Trắng (Ngày) và Bóng Đêm Tử Địa (Đêm) cùng bàn cờ ấn đá cổ, hiệu ứng nghi thức hồi sinh và đom đóm ma mị.',
      highlights: [
        {
          icon: asset('art/skins/horrorfic-chess/pieces/wk.png'),
          label: 'Phe Xương Trắng',
          value: 'Giao diện Ngày',
        },
        {
          icon: asset('art/skins/horrorfic-chess/pieces/bk.png'),
          label: 'Phe Hồn Ma',
          value: 'Giao diện Đêm',
        },
        {
          icon: asset('art/icons/pixel/winner.png'),
          label: 'Hiệu ứng riêng',
          value: 'Nước đi & Ăn quân',
        },
      ],
      rules: [
        'Mở Shop Skin và chọn thẻ Horrorfic Chess để xem trình diễn hiệu ứng di chuyển và ăn quân riêng biệt.',
        'Skin hỗ trợ đồng thời cả Cờ Cổ điển và chế độ WeirdChess (hiển thị đầy đủ huy hiệu kỹ năng ẩn).',
      ],
      primaryAction: { label: 'Xem tại Shop →', to: '/shop', icon: asset('art/skins/horrorfic-chess/pieces/bk.png') },
      secondaryAction: { label: 'Đọc hướng dẫn Skin', to: '/guide', icon: asset('art/analysis/book.png') },
    },
    {
      id: 'weird-mastery',
      artSet: '03-weird',
      category: 'mode',
      tone: 'arcane',
      artPosition: '52% center',
      badge: 'CHẾ ĐỘ MỚI',
      status: 'permanent',
      statusText: 'Mở thường trực',
      duration: '11 Ability · 11 Thẻ bài · 3 Thời tiết',
      icon: asset('art/icons/shield.png'),
      banner: asset('art/banners/weird-mode.png'),
      cover: asset('art/events/cover-weird-mode.png'),
      shortTitle: 'Thử thách WeirdChess',
      title: 'Thực chiến WeirdChess',
      summary:
        'Tự thiết lập 8 kỹ năng ẩn trước ván tại mục Set up Weird, tích năng lượng rút thẻ phép và làm chủ 3 thời tiết Băng · Dung Nham · Thảm Họa.',
      highlights: [
        {
          icon: asset('art/icons/shield.png'),
          label: 'Kỹ năng ẩn',
          value: '11 Ability',
        },
        {
          icon: asset('art/cards/freeze.png'),
          label: 'Kho thẻ phép',
          value: '11 Thẻ bài',
        },
        {
          icon: asset('art/icons/weather/ice.png'),
          label: 'Biến đổi sân',
          value: '3 Thời tiết',
        },
        {
          icon: asset('art/cards/teleport.png'),
          label: 'Bộ Set up',
          value: 'Tùy chỉnh tự do',
        },
      ],
      rules: [
        'Bước 1: Mở Set up Weird để lắp đúng 8 kỹ năng khác nhau (ít nhất 4 Tốt mang kỹ năng) và chọn bộ bài.',
        'Bước 2: Vào Weird với máy để thực chiến — chuột trái đi thường giữ kín kỹ năng, chuột phải (hoặc giữ lâu trên điện thoại) để kích hoạt kỹ năng.',
        'Bước 3: Theo dõi thanh thời tiết và năng lượng để tung thẻ bài lật ngược thế cờ.',
      ],
      primaryAction: { label: 'Đấu Bot Weird ngay →', to: '/bot?mode=weird', icon: asset('art/icons/shield.png') },
      secondaryAction: { label: 'Mở Set up Weird', to: '/setup', icon: asset('art/cards/teleport.png') },
    },
    {
      id: 'puzzle-course-sprint',
      artSet: '04-puzzle',
      category: 'challenge',
      tone: 'emerald',
      artPosition: '66% center',
      badge: 'THỬ THÁCH',
      status: 'active',
      statusText: 'Đang theo dõi tiến độ',
      duration: 'Cập nhật tự động theo tài khoản',
      icon: asset('art/analysis/brilliant.png'),
      banner: asset('art/banners/courses-puzzles.png'),
      cover: asset('art/events/cover-puzzles-courses.png'),
      shortTitle: 'Puzzle Streak & Khóa học',
      title: 'Đua chuỗi Puzzle Streak & Học viện Khai cuộc',
      summary:
        'Chinh phục chuỗi Puzzle bất bại tăng dần Elo từ 400 đến 1900 và hoàn thành các chặng Khai cuộc Trắng, Phòng thủ Đen, Tàn cuộc cơ bản.',
      highlights: [
        {
          icon: asset('art/analysis/brilliant.png'),
          label: 'Kho bài tập',
          value: `${PUZZLES.length} Puzzle`,
        },
        {
          icon: asset('art/analysis/book.png'),
          label: 'Học viện',
          value: `${LESSONS.length} Bài học`,
        },
        {
          icon: asset('art/icons/pixel/correct.png'),
          label: 'Đồng bộ đám mây',
          value: 'Tự lưu tiến độ',
        },
      ],
      rules: [
        'Giải đúng liên tiếp trong chế độ Puzzle Streak để nâng kỷ lục cá nhân — sai 1 nước sẽ chốt điểm chuỗi.',
        'Các chặng Khóa học kết nối trực tiếp sách khai cuộc ECO và engine Stockfish để cảnh báo nước lệch sách.',
        'Tiến độ của bạn được tự động đồng bộ lên tài khoản và hiển thị trực tiếp ngay trong bảng sự kiện này.',
      ],
      primaryAction: { label: 'Vào luyện Puzzle →', to: '/puzzles', icon: asset('art/analysis/brilliant.png') },
      secondaryAction: { label: 'Mở Khóa học', to: '/courses', icon: asset('art/analysis/book.png') },
      hasLiveProgress: true,
    },
  ];
}

function sourceGameNotices(): readonly GameNotice[] {
  return [
    {
      id: 'patch-v1-4',
      tag: 'update',
      tone: 'notice',
      artPosition: '88% center',
      badge: 'CẬP NHẬT v1.4',
      date: '14/12/2026',
      version: 'v1.4',
      pinned: true,
      icon: asset('art/skins/sun-moon-goddess/pieces/wk.png'),
      banner: asset('art/banners/update-news.png'),
      shortTitle: 'Bản cập nhật v1.4 — Sảnh & Skin mới',
      title: 'Bản cập nhật v1.4 — Nhật Nguyệt Thần Điện & Trung tâm Sự kiện',
      summary:
        'Ra mắt skin Huyền thoại Nhật Nguyệt Thần Điện, làm mới toàn bộ banner pixel-art chuẩn game và mở Trung tâm Sự kiện kiểu mới tại Sảnh.',
      tldr: [
        'Mở bán skin Huyền thoại Nhật Nguyệt Thần Điện (15.000 Wpoint, 2 giao diện Ngày & Đêm).',
        'Làm lại 4 banner sảnh bằng sprite pixel thật của game, tự co giãn vừa gọn 1 màn hình laptop.',
        'Ra mắt Popup Tổng quan Sự kiện & Thông báo và trang chi tiết /events.',
      ],
      changes: [
        {
          tag: 'SKIN',
          icon: asset('art/skins/sun-moon-goddess/pieces/wk.png'),
          text: 'Bổ sung skin Huyền thoại Nhật Nguyệt Thần Điện vào Shop với đầy đủ bàn cờ, quân cờ và 2 theme Ngày/Đêm.',
        },
        {
          tag: 'MỚI',
          icon: asset('art/icons/pixel/winner.png'),
          text: 'Cột Sự kiện & Cập nhật tại Sảnh mở Popup 2 cột trực quan và trang Sự kiện riêng.',
        },
        {
          tag: 'SỬA LỖI',
          icon: asset('art/icons/pixel/correct.png'),
          text: 'Tinh chỉnh chiều cao sảnh /menu giúp các máy màn hình 768p và 1080p scale 125–150% không bị cắt khung banner.',
        },
      ],
      primaryAction: { label: 'Mở Shop xem Skin →', to: '/shop' },
    },
    {
      id: 'patch-v1-3',
      tag: 'feature',
      tone: 'arcane',
      artPosition: '82% center',
      badge: 'TÍNH NĂNG',
      date: '13/12/2026',
      version: 'v1.3',
      icon: asset('art/skins/royal-crimson/pieces/wk.png'),
      banner: asset('art/banners/weird-mode.png'),
      shortTitle: 'Set up Weird & Shop Skin nâng cấp',
      title: 'Ra mắt trang Set up Weird & Nâng cấp giao diện Shop Skin',
      summary:
        'Tách riêng mục Set up Weird giúp tùy chỉnh bộ 8 kỹ năng nhanh hơn, làm mới skin Royal Crimson và nâng cấp chỉ báo ô đi pixel cho từng skin.',
      tldr: [
        'Thêm mục Set up Weird ngay trong thanh điều hướng Sảnh.',
        'Làm lại toàn bộ bộ quân & hiệu ứng của skin Royal Crimson.',
        'Nâng cấp icon chỉ báo nước đi 16×16 riêng cho từng bộ skin.',
      ],
      changes: [
        {
          tag: 'MỚI',
          icon: asset('art/icons/shield.png'),
          text: 'Trang /setup hỗ trợ chọn preset nhanh hoặc kéo–thả từng kỹ năng lên quân cờ rõ ràng hơn trên cả máy tính lẫn điện thoại.',
        },
        {
          tag: 'SKIN',
          icon: asset('art/skins/royal-crimson/pieces/wk.png'),
          text: 'Rework đồ họa và hiệu ứng di chuyển của bộ skin Royal Crimson.',
        },
        {
          tag: 'SỬA LỖI',
          icon: asset('art/icons/pixel/correct.png'),
          text: 'Tối ưu thao tác kéo–thả và chuyển tab trên màn hình cảm ứng.',
        },
      ],
      primaryAction: { label: 'Mở Set up Weird →', to: '/setup' },
    },
    {
      id: 'patch-v1-2',
      tag: 'system',
      tone: 'emerald',
      artPosition: '86% center',
      badge: 'HỆ THỐNG',
      date: '12/12/2026',
      version: 'v1.2',
      icon: asset('art/pieces/wk.png'),
      banner: asset('art/banners/courses-puzzles.png'),
      shortTitle: 'Hướng dẫn 2 chế độ & Chế độ HLV',
      title: 'Hướng dẫn nhanh 30 giây, Tour người mới & 12 mức Bot Stockfish',
      summary:
        'Chia trang Hướng dẫn thành 2 chế độ Đơn giản hóa và Đầy đủ, thêm Tour tương tác trong WeirdChess và mở rộng Bot lên tới 3600 Elo.',
      tldr: [
        'Trang /guide có nút chuyển giữa bản Đơn giản hóa (đọc 30s) và bản Đầy đủ chi tiết.',
        'Thêm chế độ Đấu cùng HLV nhắc lỗi sai, gợi ý 2 nấc và cảnh báo đe dọa.',
        'Mở rộng 12 mức Bot Stockfish từ người mới tới Siêu Kiện Tướng 3600 Elo.',
      ],
      changes: [
        {
          tag: 'MỚI',
          icon: asset('art/analysis/book.png'),
          text: 'Chế độ Đơn giản hóa mặc định tại /guide giúp người mới nắm nhanh luật WeirdChess trong 3 bước.',
        },
        {
          tag: 'CÂN BẰNG',
          icon: asset('art/pieces/wn.png'),
          text: 'Phân nhóm 12 mức Elo Bot gọn gàng, bổ sung âm thanh SFX không trễ.',
        },
      ],
      primaryAction: { label: 'Xem trang Hướng dẫn →', to: '/guide' },
    },
  ];
}

export function getAllTrackableIds(): string[] {
  return [
    ...getGameEvents().map((e) => e.id),
    ...getGameNotices().map((n) => n.id),
  ];
}

export type SunMoonPublic = {phase:'earning'|'upcoming'|'spend'|'closed'; earnEnds:string; start:string;spendEnds:string;cost:number;solveMarks:number;loginSteps:number};
export function getGameEvents(locale: Locale = 'vi', sunMoon?:SunMoonPublic|null): readonly GameEvent[] {
  const t = sunMoonCopy[locale];
  const live = liveCopy(locale);
  return translateContent(locale, sourceGameEvents()).map(event => event.id === 'sun-moon-launch'
    ? {
      ...event, statusText: sunMoon ? live[sunMoon.phase] : t.preview, summary: t.intro,
      ...(sunMoon ? {duration:event.duration+' · '+live.event, rules:[live.noCash,live.earnNote,live.onlineInfo]} : {}),
      highlights: [
        { icon: event.icon, label: t.puzzles, value: t.sun + ' 20 · ' + t.moon + ' 20' },
        { icon: asset('art/icons/pixel/correct.png'), label: t.firstClear, value: '+' + (sunMoon?.solveMarks??PUZZLE_MARKS) + ' ' + t.marks },
        { icon: asset('art/skins/sun-moon-goddess/target-sun.png'), label: t.daily, value: sunMoon ? String(sunMoon.loginSteps) : LOGIN_REWARDS.length + ' / ' + SEASON_DAYS },
        { icon: asset('art/skins/sun-moon-goddess/target-moon.png'), label: t.shop, value: (sunMoon?.cost??MARKS_PER_STAR) + ' ' + t.marks + " → 1 " + t.star },
      ],
    }
    : event);
}
export function getGameNotices(locale: Locale = 'vi'): readonly GameNotice[] {
  return translateContent(locale, sourceGameNotices());
}
export function buildEventMilestones(eventId: string, progress: PlayerEventProgress, locale: Locale = 'vi'): readonly EventMilestone[] {
  return translateContent(locale, sourceEventMilestones(eventId, progress));
}
