import { useContext, useLayoutEffect, useRef, useState } from 'react';
import { MotionPreferenceContext } from '../app/settings';
import { soundManager } from '../audio/soundManager';
import { DUPLICATE_MARKS, type PreviewState, type Reward } from './sunMoonPreview';
import type { Copy } from './sunMoonPreviewCopy';
import './sun-moon-reveal.css';

type PreviewDraw = NonNullable<PreviewState['lastDraw']>;
export type RevealDraw = Omit<PreviewDraw,'reward'> & { reward: Reward|'marks'; duplicateMarks?:number; marks?:number };
type Phase = 'open' | 'loop' | 'still';
const cue = { sun: 3.70, moon: 4.30 };
const chestColors = { commonChest: '#d0a47a', rareChest: '#83c9ff', epicChest: '#dab0ff' };

// The preview awards categories, not a particular profile image or chest content.
function CategoryIcon({ reward }: { reward: Exclude<Reward, 'fullSkin'> }) {
  switch (reward) {
    case 'avatar':
      return <><circle cx="32" cy="22" r="12" /><path d="M10 55a22 18 0 0 1 44 0Z" /></>;
    case 'avatarFrame':
      return <><path d="M7 15l8-8h34l8 8v34l-8 8H15l-8-8Z" /><rect x="15" y="15" width="34" height="34" fill="none" />
        <path d="m32 1 6 6-6 6-6-6Z" fill="currentColor" /></>;
    case 'keepsake':
      return <><rect x="5" y="10" width="54" height="44" rx="4" /><circle cx="41" cy="23" r="6" fill="currentColor" />
        <path fill="none" d="m6 44 15-16 17 18 10-9 10 9" /></>;
    case 'wpoint':
      return <><circle cx="32" cy="32" r="27" /><circle cx="32" cy="32" r="21" strokeWidth="1" />
        <path strokeWidth="4" fill="none" d="m19 23 7 19 6-16 6 16 7-19" /></>;
    default:
      return <g style={{color: chestColors[reward]}}>
        <path d="M5 29v-5a10 10 0 0 1 10-10h34a10 10 0 0 1 10 10v5Zm2 6h50v17H7Z" />
        <path d="M15 14v15m34-15v15M15 35v17m34-17v17" />
        <path fill="currentColor" d="m32 24 7 8-7 9-7-9Z" />
      </g>;
  }
}

function RewardArt({ draw }: { draw: RevealDraw }) {
  if (draw.duplicate) return <span className="wcsm-refund">+{draw.duplicateMarks ?? DUPLICATE_MARKS}</span>;
  if (draw.reward==='marks') return <span className="wcsm-refund">+{draw.marks}</span>;
  if (draw.reward === 'fullSkin') {
    const prefix = import.meta.env.BASE_URL + 'art/skins/sun-moon-goddess/pieces/' + (draw.banner === 'sun' ? 'w' : 'b');
    return <>{['n', 'q', 'k'].map(piece => <img key={piece} src={prefix + piece + '.png'} alt="" />)}</>;
  }
  return <svg viewBox="0 0 64 64" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"
    strokeLinecap="round" fill="#19162d"><CategoryIcon reward={draw.reward} /></svg>;
}

export default function SunMoonReveal({ draw, label, t, onDismiss }: {
  draw: RevealDraw; label: string; t: Copy; onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLVideoElement>(null);
  const loop = useRef<HTMLVideoElement>(null);
  const { banner, duplicate } = draw;
  const base = import.meta.env.BASE_URL + 'art/events/sun-moon-reveal-v7/' + banner;
  const motion = useContext(MotionPreferenceContext);
  const [phase, setPhase] = useState<Phase>(motion === 'full' ? 'open' : 'still');
  const [shown, show] = useState(false);
  const [audio] = useState(() => soundManager.getSettings());
  const [muted, mute] = useState(!audio.sfxEnabled || audio.sfxVolume === 0);
  const revealed = phase !== 'open' || shown;

  function advance() {
    if (revealed) onDismiss();
    else setPhase('still');
  }

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  useLayoutEffect(() => {
    if (phase === 'still') return;
    const video = (phase === 'open' ? opener : loop).current!;
    video.volume = phase === 'open' ? audio.sfxVolume : 0;
    let active = true;
    let timeout: number;
    let frame: number;

    // Use the movie's clock, not wall time: buffering and tab switches must not
    // award early. The poster remains available for a missing codec or file.
    function tick() {
      if (video.currentTime >= cue[banner]) show(true);
      else frame = requestAnimationFrame(tick);
    }
    async function play() {
      try {
        await video.play();
      } catch (error) {
        if (!active || document.hidden) return;
        if (error instanceof DOMException && error.name === 'NotAllowedError' && !video.muted) {
          // Some browsers allow an inline film but deny its soundtrack.
          video.muted = true;
          mute(true);
          try {
            await video.play();
            return;
          } catch {
            if (!active || document.hidden) return;
          }
        }
        setPhase('still');
      }
    }
    function syncPlayback() {
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
      if (document.hidden) {
        video.pause();
        return;
      }
      if (phase === 'open') {
        frame = requestAnimationFrame(tick);
        timeout = window.setTimeout(() => setPhase('still'), 12_000);
      }
      void play();
    }
    document.addEventListener('visibilitychange', syncPlayback);
    syncPlayback();
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', syncPlayback);
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
      video.pause();
    };
  }, [phase, banner, audio.sfxVolume]);

  return <dialog ref={dialog} className="wcsm-reveal" data-sfx="off" data-phase={phase} data-banner={banner}
    aria-label={t.draw + ' · ' + t[banner]} onCancel={event => { event.preventDefault(); advance(); }}>
    <div className="wcsm-film" aria-hidden="true">
      <img className="wcsm-poster" src={base + '-end.webp'} alt="" />
      {phase !== 'still' && <video ref={loop} src={base + '-loop.mp4'} playsInline loop muted
        disablePictureInPicture preload="auto" onError={() => { if (phase === 'loop') setPhase('still'); }} />}
      {phase === 'open' && <video ref={opener} src={base + '-open.mp4'} playsInline muted={muted}
        disablePictureInPicture onEnded={() => setPhase('loop')} onError={() => setPhase('still')} />}
      {revealed && <div className="wcsm-prize"><RewardArt draw={draw} /></div>}
    </div>
    <div className="wcsm-film-bar">
      <span>{t.preview} · {t[banner]}</span>
      <button type="button" onClick={advance}>{revealed ? t.close : t.skip}
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none"
          stroke="currentColor" strokeWidth="1.6"><path d={revealed ? 'M3 3l10 10M13 3 3 13' : 'M2 3l5 5-5 5M9 3l5 5-5 5'} /></svg>
      </button>
      {phase === 'open' && audio.sfxEnabled && audio.sfxVolume > 0 &&
        <button type="button" aria-label={muted ? t.unmute : t.mute} onClick={() => mute(!muted)}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" fill="none"
            stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
            <path d="M2 7h4l5-4v14l-5-4H2Z" /><path d={muted ? 'M14 8l5 5m-5 0 5-5' : 'M14 7q3 3 0 6m2-9q6 6 0 12'} />
          </svg>
        </button>}
    </div>
    <div className="wcsm-film-caption" role="status">
      {revealed && <><strong>{label}</strong>{duplicate && <span>{t.duplicate}</span>}</>}
    </div>
  </dialog>;
}
