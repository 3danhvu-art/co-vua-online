import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { LESSONS } from '../courses/data';
import { loadCourseProgress } from '../courses/storage';
import { onProgressMerged } from '../lib/supabaseProgress';
import { PUZZLES } from '../puzzles/data';
import { loadPuzzleProgress } from '../puzzles/storage';
import { pieceSrc } from '../ui/game-data';
import { WEATHER_GUIDES } from './content';
import { QuickHelpModal, type QuickHelpTab } from './QuickHelpModal';
import './lobby-strip.css';

export const LOBBY_STRIP_INTERVAL_MS = 10_000;

type SlideId = 'tips' | 'weather' | 'progress' | 'featured';

const SLIDES: readonly { id: SlideId; label: string }[] = [
  { id: 'tips', label: 'Mẹo Weird' },
  { id: 'weather', label: 'Thời tiết & Bài' },
  { id: 'progress', label: 'Tiến độ của bạn' },
  { id: 'featured', label: 'Nổi bật' },
];

const WEIRD_TIPS: readonly { icon: string; title: string; text: string }[] = [
  {
    icon: '/art/icons/bash.png',
    title: 'Đi thường vs Đi bằng Ability',
    text: 'Chuột trái = đi thường giữ kín ability · Chuột phải (hoặc giữ lâu trên điện thoại) vào ô đích = kích hoạt ability.',
  },
  {
    icon: '/art/icons/shield.png',
    title: 'Shield cứu mạng trước Thời tiết',
    text: 'Ability Shield chưa dùng không chỉ chặn 1 lần bị ăn mà còn đỡ được 1 lần chết cháy (5🔥) hoặc rơi hố Sụp Đổ!',
  },
  {
    icon: '/art/cards/freeze.png',
    title: 'Ăn quân lớn = Bùng nổ thẻ bài',
    text: 'Cứ 3 điểm năng lượng rút 1 lá: ăn Xe (+6đ) rút liền 2 lá, ăn Hậu (+9đ) rút liền 3 lá. Đừng quên dùng lá Không tính nước trước khi đi!',
  },
  {
    icon: '/art/icons/weather/lava.png',
    title: 'Luôn để mắt dấu cảnh báo (!)',
    text: 'Đợt thời tiết công khai ô sắp dính trước 8–10 nước. Bấm vào bất kỳ ô nào trên bàn cờ để xem kỹ năng nào sắp rơi xuống đó.',
  },
  {
    icon: '/art/icons/break.png',
    title: 'Break xuyên mọi bẫy hy sinh',
    text: 'Nghi quân địch giữ Shield, Pawn Boom hay Zombie? Cho quân mang Break ăn trực diện để vô hiệu hóa toàn bộ hiệu ứng mục tiêu.',
  },
  {
    icon: '/art/icons/struggle.png',
    title: 'Lật kèo bằng Struggle Round',
    text: 'Gắn Struggle Round cho 1 quân ở vị trí an toàn: khi Vua bị chiếu hết lần đầu, quân đó lập tức lên ngôi Vua mới để tiếp tục ván!',
  },
];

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

export default function LobbyShowcaseStrip() {
  const [slideIdx, setSlideIdx] = useState(0);
  const [tipIdx, setTipIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [helpTab, setHelpTab] = useState<QuickHelpTab | null>(null);
  const [progress, setProgress] = useState(readProgress);

  useEffect(() => {
    setProgress(readProgress());
    return onProgressMerged(() => setProgress(readProgress()));
  }, []);

  const isPaused = paused || helpTab !== null;

  useEffect(() => {
    if (isPaused) return;
    const id = window.setInterval(() => {
      setSlideIdx((cur) => (cur + 1) % SLIDES.length);
    }, LOBBY_STRIP_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [isPaused, slideIdx]);

  const currentSlide = SLIDES[slideIdx];
  const currentTip = WEIRD_TIPS[tipIdx];

  const go = (next: number) => setSlideIdx((next + SLIDES.length) % SLIDES.length);

  return (
    <section
      className="wc-panel wcl-strip"
      aria-label="Góc nhanh WeirdChess"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div className="wcl-head">
        <div className="wcl-tabs" role="tablist" aria-label="Mục nổi bật ở Sảnh">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === slideIdx}
              className="wcl-tab"
              onClick={() => setSlideIdx(i)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="wcl-nav">
          <span className="wcl-timer-tag" aria-hidden="true">
            {isPaused ? 'Tạm dừng' : '10s'}
          </span>
          <button
            type="button"
            className="wc-btn wcl-arrow"
            aria-label="Mục trước"
            onClick={() => go(slideIdx - 1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="wc-btn wcl-arrow"
            aria-label="Mục tiếp theo"
            onClick={() => go(slideIdx + 1)}
          >
            ›
          </button>
        </div>
      </div>

      <div className="wcl-body" role="tabpanel" aria-label={currentSlide.label}>
        {currentSlide.id === 'tips' && (
          <div className="wcl-slide wcl-slide-tip">
            <img className="px wcl-tip-icon" src={currentTip.icon} alt="" width={44} height={44} />
            <div className="wcl-tip-copy">
              <h3>{currentTip.title}</h3>
              <p>{currentTip.text}</p>
            </div>
            <div className="wcl-actions">
              <button
                type="button"
                className="wc-btn"
                onClick={() => setTipIdx((i) => (i + 1) % WEIRD_TIPS.length)}
              >
                Mẹo khác ↻
              </button>
              <Link className="wc-btn primary" to="/guide">Hướng dẫn nhanh</Link>
            </div>
          </div>
        )}

        {currentSlide.id === 'weather' && (
          <div className="wcl-slide wcl-slide-weather">
            <div className="wcl-weather-pills">
              {WEATHER_GUIDES.map((w) => (
                <div key={w.kind} className="wcl-weather-chip">
                  <img className="px" src={w.icon} alt="" width={28} height={28} />
                  <div>
                    <strong>{w.name}</strong>
                    <span>{w.skills.map((sk) => sk.name).join(' · ')}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="wcl-actions">
              <button type="button" className="wc-btn" onClick={() => setHelpTab('weather')}>
                Xem Thời tiết
              </button>
              <button type="button" className="wc-btn primary" onClick={() => setHelpTab('cards')}>
                Xem 12 Thẻ bài
              </button>
            </div>
          </div>
        )}

        {currentSlide.id === 'progress' && (
          <div className="wcl-slide wcl-slide-progress">
            <div className="wcl-stats">
              <div className="wcl-stat">
                <img className="px" src={pieceSrc('wn')} alt="" width={28} height={28} />
                <div>
                  <b>{progress.puzzlesSolved}/{PUZZLES.length}</b>
                  <span>Puzzle đã giải</span>
                </div>
              </div>
              <div className="wcl-stat">
                <img className="px" src="/art/icons/confident.png" alt="" width={28} height={28} />
                <div>
                  <b>{progress.bestStreak}</b>
                  <span>Kỷ lục Streak</span>
                </div>
              </div>
              <div className="wcl-stat">
                <img className="px" src={pieceSrc('wq')} alt="" width={28} height={28} />
                <div>
                  <b>{progress.lessonsDone}/{LESSONS.length}</b>
                  <span>Bài Khóa học</span>
                </div>
              </div>
            </div>
            <div className="wcl-actions">
              <Link className="wc-btn primary" to="/puzzles">Giải Puzzle</Link>
              <Link className="wc-btn" to="/courses">Học tiếp</Link>
            </div>
          </div>
        )}

        {currentSlide.id === 'featured' && (
          <div className="wcl-slide wcl-slide-featured">
            <div className="wcl-promo">
              <img className="px" src={pieceSrc('bq')} alt="" width={36} height={36} />
              <div>
                <h3>Cửa hàng Skin &amp; VFX</h3>
                <p>Dùng Wpoint thử &amp; mở khóa Anh Đào, Royal Crimson, Pet Board, Horrorfic Chess.</p>
              </div>
              <Link className="wc-btn primary" to="/shop">Ghé Shop</Link>
            </div>
            <div className="wcl-promo">
              <img className="px" src={pieceSrc('wk')} alt="" width={36} height={36} />
              <div>
                <h3>Đấu cùng Huấn luyện viên</h3>
                <p>Radar cảnh báo mối đe dọa, gợi ý 2 nấc &amp; thử nước khác ngay trong trận.</p>
              </div>
              <Link className="wc-btn" to="/coach">Đấu HLV</Link>
            </div>
          </div>
        )}
      </div>

      <div className="wcl-progress-track" aria-hidden="true">
        <div
          key={slideIdx}
          className={`wcl-progress-fill${isPaused ? ' paused' : ''}`}
        />
      </div>

      <QuickHelpModal
        open={helpTab !== null}
        onClose={() => setHelpTab(null)}
        initialTab={helpTab ?? 'weather'}
      />
    </section>
  );
}
