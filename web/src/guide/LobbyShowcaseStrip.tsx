import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { LESSONS } from '../courses/data';
import { loadCourseProgress } from '../courses/storage';
import { onProgressMerged } from '../lib/supabaseProgress';
import { PUZZLES } from '../puzzles/data';
import { loadPuzzleProgress } from '../puzzles/storage';
import './lobby-strip.css';

export const LOBBY_STRIP_INTERVAL_MS = 10_000;
/** Giới hạn tối đa số ảnh quảng bá trong banner Sảnh (không vượt quá 10 ảnh). */
export const MAX_LOBBY_BANNERS = 10;

export type LobbyBannerItem = {
  id: string;
  image: string;
  kicker: string;
  title: string;
  subtitle: string;
  to: string;
  ctaLabel: string;
};

function readProgress() {
  try {
    const puzzle = loadPuzzleProgress(localStorage);
    const course = loadCourseProgress(localStorage);
    return {
      puzzlesSolved: puzzle.solvedIds.length,
      bestStreak: puzzle.bestStreak,
      lessonsDone: course.completedIds.length,
    };
  } catch {
    return { puzzlesSolved: 0, bestStreak: 0, lessonsDone: 0 };
  }
}

export function buildDefaultBanners(progress: {
  puzzlesSolved: number;
  bestStreak: number;
  lessonsDone: number;
}): readonly LobbyBannerItem[] {
  const base = import.meta.env.BASE_URL;
  return [
    {
      id: 'skin-promo',
      image: `${base}art/banners/skin-promo.jpg`,
      kicker: 'Bộ sưu tập Skin mới',
      title: 'Bộ Skin Huyền thoại mới: Nhật Nguyệt Thần Điện!',
      subtitle: 'Dùng thử & mở khóa Sun & Moon Goddess, Horrorfic Chess, Anh Đào, Royal Crimson bằng Wpoint.',
      to: '/shop',
      ctaLabel: 'Xem cửa hàng Skin →',
    },
    {
      id: 'progress-pro',
      image: `${base}art/banners/progress-pro.jpg`,
      kicker: 'Thử thách & Tiến độ',
      title: 'Kiểm tra tiến độ của bạn để pro hơn',
      subtitle: `Đã giải ${progress.puzzlesSolved}/${PUZZLES.length} Puzzle · Kỷ lục Streak ${progress.bestStreak} · ${progress.lessonsDone}/${LESSONS.length} bài Khóa học.`,
      to: '/puzzles',
      ctaLabel: 'Luyện tập ngay →',
    },
    {
      id: 'new-skills',
      image: `${base}art/banners/new-skills.jpg`,
      kicker: 'WeirdChess · Ra mắt',
      title: 'Bộ kĩ năng mới đã ra mắt — đưa vào thực chiến ngay!',
      subtitle: '11 kỹ năng ẩn, 12 thẻ bài phép và 3 thời tiết động đang chờ bạn thử sức cùng Bot Weird.',
      to: '/weird-bot',
      ctaLabel: 'Thực chiến ngay →',
    },
    {
      id: 'coach-mode',
      image: `${base}art/banners/coach-mode.jpg`,
      kicker: 'Chế độ Huấn luyện viên',
      title: 'Cải thiện lối chơi bằng chế độ HLV, thử ngay!',
      subtitle: 'Radar cảnh báo mối đe dọa, gợi ý 2 nấc và thử lại nước sai ngay trên bàn cờ.',
      to: '/coach',
      ctaLabel: 'Thử chế độ HLV →',
    },
  ];
}

export default function LobbyShowcaseStrip({
  items,
}: {
  /** Danh sách ảnh banner tùy chọn; luôn giới hạn tối đa MAX_LOBBY_BANNERS (10) ảnh. */
  items?: readonly LobbyBannerItem[];
}) {
  const [progress, setProgress] = useState(readProgress);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setProgress(readProgress());
    return onProgressMerged(() => setProgress(readProgress()));
  }, []);

  const banners = useMemo(
    () => (items ?? buildDefaultBanners(progress)).slice(0, MAX_LOBBY_BANNERS),
    [items, progress],
  );

  const count = banners.length;
  const safeIdx = count > 0 ? slideIdx % count : 0;

  useEffect(() => {
    if (paused || count <= 1) return;
    const id = window.setInterval(() => {
      setSlideIdx((cur) => (cur + 1) % count);
    }, LOBBY_STRIP_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, count, safeIdx]);

  if (count === 0) return null;

  const current = banners[safeIdx];
  const go = (next: number) => setSlideIdx((next + count) % count);

  return (
    <section
      className="wc-panel wcl-strip"
      aria-label="Banner nổi bật WeirdChess"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <Link
        key={current.id}
        to={current.to}
        className="wcl-banner-link"
        aria-label={`${current.title} — ${current.ctaLabel}`}
      >
        <img
          className="wcl-banner-img"
          src={current.image}
          alt=""
          loading={safeIdx === 0 ? 'eager' : 'lazy'}
        />
        <div className="wcl-banner-scrim" aria-hidden="true" />
        <div className="wcl-banner-copy">
          <span className="wcl-banner-kicker">{current.kicker}</span>
          <h3 className="wcl-banner-title">{current.title}</h3>
          <p className="wcl-banner-sub">{current.subtitle}</p>
          <span className="wcl-banner-cta">{current.ctaLabel}</span>
        </div>
      </Link>

      {count > 1 && (
        <>
          <button
            type="button"
            className="wcl-edge-btn prev"
            aria-label="Ảnh trước"
            onClick={() => go(safeIdx - 1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="wcl-edge-btn next"
            aria-label="Ảnh tiếp theo"
            onClick={() => go(safeIdx + 1)}
          >
            ›
          </button>

          <div className="wcl-dots" role="tablist" aria-label="Chọn ảnh banner">
            {banners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={i === safeIdx}
                aria-label={`Ảnh ${i + 1}: ${b.title}`}
                className="wcl-dot"
                onClick={() => setSlideIdx(i)}
              />
            ))}
          </div>

          <div className="wcl-progress-track" aria-hidden="true">
            <div
              key={safeIdx}
              className={`wcl-progress-fill${paused ? ' paused' : ''}`}
            />
          </div>
        </>
      )}
    </section>
  );
}
