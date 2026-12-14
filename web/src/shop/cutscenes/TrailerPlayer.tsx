import { useCopy } from '../../i18n/extended/useCopy';
import { useEffect, useRef, useState } from 'react';
import type { SkinTrailerDef } from './trailers';

export default function TrailerPlayer({
  trailer,
  title,
  run,
  still,
  done,
  onEnded,
}: {
  trailer: SkinTrailerDef;
  title: string;
  /** Tăng mỗi lần người chơi bấm "Xem lại" để tua về đầu và phát lại. */
  run: number;
  /** Giảm chuyển động (prefers-reduced-motion hoặc data-motion='reduce'): chỉ hiện poster tĩnh. */
  still: boolean;
  /** Đã kết thúc hoặc người chơi đã bấm Bỏ qua: giữ poster tĩnh cạnh thẻ Shop. */
  done: boolean;
  onEnded: () => void;
}) {
  const tr = useCopy();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (still || done) return;
    const v = videoRef.current;
    if (!v) return;
    setPaused(false);
    setProgress(0);
    try {
      v.currentTime = 0;
    } catch {
      // jsdom hoặc trình duyệt chưa nạp metadata.
    }
    const attempt = v.play?.();
    if (attempt && typeof attempt.catch === 'function') {
      attempt.catch(() => {
        // Nếu trình duyệt chặn tự phát có tiếng, tự tắt tiếng và phát tiếp để không đứng khung hình.
        v.muted = true;
        setMuted(true);
        v.play?.().catch(() => setPaused(true));
      });
    }
  }, [run, still, done, trailer.skinId]);

  if (still || done) {
    return (
      <div className="wcs-trailer-frame" data-poster="true">
        <img
          className="wcs-trailer-poster"
          src={trailer.poster}
          alt={title}
          width={trailer.width}
          height={trailer.height}
        />
      </div>
    );
  }

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      setPaused(false);
      v.play?.().catch(() => setPaused(true));
    } else {
      v.pause?.();
      setPaused(true);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !v.duration || !Number.isFinite(v.duration)) return;
    setProgress(Math.min(1, Math.max(0, v.currentTime / v.duration)));
  };

  return (
    <div className="wcs-trailer-frame">
      <video
        ref={videoRef}
        className="wcs-trailer-video"
        poster={trailer.poster}
        playsInline
        muted={muted}
        preload="auto"
        aria-label={title}
        onTimeUpdate={handleTimeUpdate}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onEnded={onEnded}
        onError={onEnded}
      >
        <source src={trailer.webm} type="video/webm" />
        <source src={trailer.mp4} type="video/mp4" />
      </video>

      <div className="wcs-trailer-hud">
        <div className="wcs-trailer-controls">
          <button
            type="button"
            className="wc-btn wcs-trailer-btn"
            aria-label={paused ? tr('Phát trailer') : tr('Tạm dừng trailer')}
            aria-pressed={paused}
            onClick={togglePlay}
          >
            {paused ? '▶' : '❚❚'}
          </button>
          <button
            type="button"
            className="wc-btn wcs-trailer-btn"
            aria-label={muted ? tr('Bật tiếng trailer') : tr('Tắt tiếng trailer')}
            aria-pressed={muted}
            onClick={toggleMute}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
        <div className="wcs-trailer-bar" aria-hidden>
          <span style={{ transform: `scaleX(${progress})` }} />
        </div>
      </div>
    </div>
  );
}
