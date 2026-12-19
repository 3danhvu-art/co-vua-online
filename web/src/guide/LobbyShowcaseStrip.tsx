import EventArt, { type EventArtSet } from '../events/EventArt';
import { useLocale } from '../i18n/LocaleProvider';
import type { Locale } from '../i18n/locale';
import { translateContent, translateCopy } from '../i18n/extended/copy';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { LESSONS } from '../courses/data';
import { loadCourseProgress } from '../courses/storage';
import { onProgressMerged } from '../lib/supabaseProgress';
import { PUZZLES } from '../puzzles/data';
import { loadPuzzleProgress } from '../puzzles/storage';
import LobbyBannerArt, { lobbyArtBase } from './LobbyBannerArt';
import './lobby-strip.css';

export const LOBBY_STRIP_INTERVAL_MS = 10_000;
/** Giới hạn tối đa số ảnh quảng bá trong banner Sảnh (không vượt quá 10 ảnh). */
export const MAX_LOBBY_BANNERS = 10;

export type LobbyBannerItem = {
  id: string;
  artSet?: EventArtSet;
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
}, locale: Locale = 'vi'): readonly LobbyBannerItem[] {
  const base = import.meta.env.BASE_URL;
  return [
    {
      id: 'horrorfic-skin',
      artSet: '02-horrorfic',
      image: `${base}art/banners/horrorfic-skin.png`,
      kicker: 'Skin Huyền thoại',
      title: 'Horrorfic Chess — 2 giao diện Ngày & Đêm',
      subtitle: 'Quân cờ Tử Địa, khung ấn đá cổ và hiệu ứng Nghi thức hồi sinh đã mở bán tại Shop.',
      to: '/shop',
      ctaLabel: 'Xem tại Shop →',
    },
    {
      id: 'weird-mode',
      artSet: '03-weird',
      image: `${base}art/banners/weird-mode.png`,
      kicker: 'Chế độ mới',
      title: 'WeirdChess — 11 Kỹ năng ẩn, 11 Thẻ bài & 3 Thời tiết',
      subtitle: 'Lắp bộ kỹ năng bí mật, tích năng lượng rút bài và làm chủ thời tiết ngay trong thực chiến.',
      to: '/bot?mode=weird',
      ctaLabel: 'Chơi thử ngay →',
    },
    {
      id: 'courses-puzzles',
      artSet: '04-puzzle',
      image: `${base}art/banners/courses-puzzles.png`,
      kicker: 'Khóa học & Puzzle',
      title: 'Tham gia Khóa học & chinh phục Puzzle Streak',
      subtitle: translateCopy(locale, 'Tiến độ của bạn: {0}/{1} Puzzle · Streak {2} · {3}/{4} bài Khóa học.', progress.puzzlesSolved, PUZZLES.length, progress.bestStreak, progress.lessonsDone, LESSONS.length),
      to: '/puzzles',
      ctaLabel: 'Luyện ngay →',
    },
    {
      id: 'update-news',
      image: `${base}art/banners/update-news.png`,
      kicker: 'Bản cập nhật mới',
      title: 'Tin cập nhật mới nhất — Skin Nhật Nguyệt & Set up Weird',
      subtitle: 'Mở bán skin Huyền thoại Nhật Nguyệt Thần Điện, nâng cấp Shop, âm thanh Weird & bảng sự kiện.',
      to: '/events?tab=notices',
      ctaLabel: 'Xem chi tiết →',
    },
  ];
}

export default function LobbyShowcaseStrip({
  items,
}: {
  /** Danh sách ảnh banner tùy chọn; luôn giới hạn tối đa MAX_LOBBY_BANNERS (10) ảnh. */
  items?: readonly LobbyBannerItem[];
}) {
  const { locale } = useLocale();
  const tr = (s: string, ...values: (string | number)[]) => translateCopy(locale, s, ...values);
  const [progress, setProgress] = useState(readProgress);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setProgress(readProgress());
    return onProgressMerged(() => setProgress(readProgress()));
  }, []);

  const banners = useMemo(
    () => translateContent(locale, (items ?? buildDefaultBanners(progress, locale)).slice(0, MAX_LOBBY_BANNERS)),
    [items, progress, locale],
  );

  const count = banners.length;
  const safeIdx = count > 0 ? slideIdx % count : 0;

  const remainingMsRef = useRef(LOBBY_STRIP_INTERVAL_MS);
  const startedAtRef = useRef(0);
  const lastSlideRef = useRef(safeIdx);

  if (lastSlideRef.current !== safeIdx) {
    lastSlideRef.current = safeIdx;
    remainingMsRef.current = LOBBY_STRIP_INTERVAL_MS;
  }

  useEffect(() => {
    if (paused || count <= 1) return;
    startedAtRef.current = Date.now();
    const id = window.setTimeout(() => {
      remainingMsRef.current = LOBBY_STRIP_INTERVAL_MS;
      setSlideIdx((cur) => (cur + 1) % count);
    }, remainingMsRef.current);
    return () => {
      window.clearTimeout(id);
      const elapsed = Date.now() - startedAtRef.current;
      remainingMsRef.current = Math.max(50, remainingMsRef.current - elapsed);
    };
  }, [paused, count, safeIdx]);

  if (count === 0) return null;

  const current = banners[safeIdx];
  const hero = items ? undefined : lobbyArtBase(current.id, locale);
  const loading = safeIdx === 0 ? 'eager' : 'lazy';
  const go = (next: number) => setSlideIdx((next + count) % count);

  return (
    <section
      className="wc-panel wcl-strip"
      aria-label={tr("Banner nổi bật WeirdChess")}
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
        <div className="wcl-banner-art">
          {hero ? (
            <LobbyBannerArt key={hero} base={hero} fallback={current.image} loading={loading} />
          ) : (
            <EventArt
              className="wcl-banner-img"
              artSet={current.artSet}
              variant="banner"
              fallback={current.image}
              loading={loading}
            />
          )}
        </div>
        <div className="wcl-banner-bar">
          <span className="wcl-banner-kicker">{current.kicker}</span>
          <div className="wcl-banner-text">
            <h3 className="wcl-banner-title">{current.title}</h3>
            <p className="wcl-banner-sub">{current.subtitle}</p>
          </div>
          <span className="wcl-banner-cta">{current.ctaLabel}</span>
        </div>
      </Link>

      {count > 1 && (
        <>
          <button
            type="button"
            className="wcl-edge-btn prev"
            aria-label={tr("Ảnh trước")}
            onClick={() => go(safeIdx - 1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="wcl-edge-btn next"
            aria-label={tr("Ảnh tiếp theo")}
            onClick={() => go(safeIdx + 1)}
          >
            ›
          </button>

          <div className="wcl-dots" role="tablist" aria-label={tr("Chọn ảnh banner")}>
            {banners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={i === safeIdx}
                aria-label={`${tr("Ảnh {0}", i + 1)}: ${b.title}`}
                className="wcl-dot"
                onClick={() => setSlideIdx(i)}
              />
            ))}
          </div>

          <div className="wcl-progress-track" aria-hidden="true">
            <div
              key={safeIdx}
              className={`wcl-progress-fill${paused ? ' paused' : ''}`}
              style={{ animationDuration: `${LOBBY_STRIP_INTERVAL_MS}ms` }}
            />
          </div>
        </>
      )}
    </section>
  );
}
