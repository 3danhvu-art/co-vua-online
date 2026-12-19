/** Trang gộp chế độ: Chơi với bot (/bot), Chơi 2 người (/local) và Học (/learn). */
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useLocale } from '../i18n/LocaleProvider';
import type { MessageKey } from '../i18n/messages/vi';
import { LESSONS } from '../courses/data';
import { loadCourseProgress } from '../courses/storage';
import { onProgressMerged } from '../lib/supabaseProgress';
import { PUZZLES } from '../puzzles/data';
import { loadPuzzleProgress } from '../puzzles/storage';
import { Icon } from './components';
import './hubs.css';

export type BotMode = 'classic' | 'weird' | 'coach';
export const BOT_MODES: readonly BotMode[] = ['classic', 'weird', 'coach'];

export function botMode(value: string | null): BotMode {
  return BOT_MODES.includes(value as BotMode) ? (value as BotMode) : 'classic';
}

const MODE_LABEL: Record<BotMode, MessageKey> = { classic: 'hub.modeClassic', weird: 'hub.modeWeird', coach: 'hub.modeCoach' };
const MODE_HINT: Record<BotMode, MessageKey> = {
  classic: 'hub.botModeHint.classic',
  weird: 'hub.botModeHint.weird',
  coach: 'hub.botModeHint.coach',
};

/** Đường dẫn của một chế độ bot; giữ thế cờ tự chọn (?fen=) khi đổi giữa Cổ điển và HLV. */
export function botModeHref(mode: BotMode, fen?: string | null): string {
  const params = new URLSearchParams();
  if (mode !== 'classic') params.set('mode', mode);
  if (fen && mode !== 'weird') params.set('fen', fen);
  const query = params.toString();
  return query ? `/bot?${query}` : '/bot';
}

/**
 * Chọn chế độ ở đầu màn cài đặt của /bot. Khách chỉ chơi được Cổ điển; Weird và HLV dẫn sang đăng nhập
 * rồi quay lại đúng chế độ.
 */
export function BotModeSwitch({ current, guest = false, fen }: { current: BotMode; guest?: boolean; fen?: string | null }) {
  const { t } = useLocale();
  return (
    <div className="wch-mode">
      <nav className="wch-mode-tabs" aria-label={t('mode')}>
        {BOT_MODES.map((mode) => {
          const locked = guest && mode !== 'classic';
          const href = botModeHref(mode, fen);
          return (
            <Link
              key={mode}
              to={locked ? '/login' : href}
              state={locked ? { from: href } : undefined}
              className={`wch-mode-tab${mode === current ? ' on' : ''}`}
              aria-current={mode === current ? 'page' : undefined}
              title={locked ? t('hub.accountNeeded') : undefined}
            >
              {t(MODE_LABEL[mode])}
              {locked && <Icon name="lock" />}
            </Link>
          );
        })}
      </nav>
      <p className="wch-mode-hint">{t(MODE_HINT[current])}</p>
    </div>
  );
}

/**
 * Thẻ lớn của trang gộp chế độ: sân khấu hình minh họa ở trên, tên và mô tả bên dưới, nút hành động ở đáy.
 * Dùng tiền tố riêng wch-hub-* để không đụng .wch-card của Lịch sử ván.
 */
function HubCard({ to, art, title, children, badge, progress, cta, state }: {
  to: string;
  art: readonly string[];
  title: string;
  children: string;
  badge?: string;
  progress?: { done: number; total: number; label: string };
  cta: string;
  state?: unknown;
}) {
  const percent = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
  return (
    <Link className="wch-hub-card" to={to} state={state}>
      <span className="wch-hub-stage" aria-hidden>
        {art.map((src) => <img key={src} className="px" src={src} alt="" width={96} height={96} />)}
      </span>
      <span className="wch-hub-body">
        <b className="wch-hub-title">{title}</b>
        <span className="wch-hub-desc">{children}</span>
        {progress && (
          <span className="wch-hub-progress">
            <span className="wch-hub-bar" aria-hidden><i style={{ width: `${percent}%` }} /></span>
            <small>{progress.label}</small>
          </span>
        )}
      </span>
      <span className="wch-hub-cta">{cta} <span aria-hidden>→</span></span>
      {badge && <small className="wch-badge">{badge}</small>}
    </Link>
  );
}

/** /local: chọn Cờ thường hay Weird trước khi vào bàn chung máy. */
export function TwoPlayerHub({ guest = false }: { guest?: boolean }) {
  const { t } = useLocale();
  return (
    <section className="wch-hub" aria-labelledby="two-player-title">
      <header>
        <h1 id="two-player-title">{t('nav.twoPlayer')}</h1>
        <p>{t('hub.twoPlayerIntro')}</p>
      </header>
      <div className="wch-grid">
        <HubCard to="/local/classic" art={['/art/pieces/wk.png', '/art/pieces/bk.png']} title={t('hub.modeClassic')} cta={t('playNow')}>
          {t('hub.classicLocalDesc')}
        </HubCard>
        <HubCard
          to={guest ? '/login' : '/local/weird'}
          state={guest ? { from: '/local/weird' } : undefined}
          art={['/art/icons/weather/ice.png', '/art/icons/portal.png', '/art/icons/weather/lava.png']}
          title={t('hub.modeWeird')}
          badge={guest ? t('hub.accountNeeded') : undefined}
          cta={t('playNow')}
        >
          {t('hub.weirdLocalDesc')}
        </HubCard>
      </div>
    </section>
  );
}

function readLearnProgress() {
  try {
    return {
      puzzles: loadPuzzleProgress(localStorage).solvedIds.length,
      lessons: loadCourseProgress(localStorage).completedIds.length,
    };
  } catch {
    return { puzzles: 0, lessons: 0 };
  }
}

/** /learn: Puzzle và Khóa học chung một chỗ. */
export function LearnHub() {
  const { t } = useLocale();
  const [progress, setProgress] = useState(readLearnProgress);
  useEffect(() => onProgressMerged(() => setProgress(readLearnProgress())), []);
  return (
    <section className="wch-hub" aria-labelledby="learn-title">
      <header>
        <h1 id="learn-title">{t('nav.learn')}</h1>
        <p>{t('hub.learnIntro')}</p>
      </header>
      <div className="wch-grid">
        <HubCard
          to="/puzzles"
          art={['/art/pieces/wn.png', '/art/pieces/bk.png']}
          title={t('puzzles')}
          progress={{ done: progress.puzzles, total: PUZZLES.length, label: t('hub.puzzlesProgress', progress.puzzles, PUZZLES.length) }}
          cta={t('start')}
        >
          {t('puzzlesDescription')}
        </HubCard>
        <HubCard
          to="/courses"
          art={['/art/pieces/wr.png', '/art/pieces/wq.png', '/art/pieces/wb.png']}
          title={t('beginnerCourse')}
          progress={{ done: progress.lessons, total: LESSONS.length, label: t('hub.coursesProgress', progress.lessons, LESSONS.length) }}
          cta={t('start')}
        >
          {t('courseDescription')}
        </HubCard>
      </div>
    </section>
  );
}
