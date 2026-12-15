import { useContext, useState } from 'react';
import { MotionPreferenceContext } from '../app/settings';
import type { Locale } from '../i18n/locale';

const mobile = '(max-width: 767px)';
const animate = '(prefers-reduced-motion: no-preference)';

// Only built-in slides have titles baked into the art. Never translate an ID or a URL.
export function lobbyArtBase(id: string, locale: Locale): string | undefined {
  const root = `${import.meta.env.BASE_URL}art/banners/lobby-localized/`;
  const lang = locale === 'en-GB' ? 'en-US' : locale;
  switch (id) {
    case 'horrorfic-skin': return `${root}${lang}/horrorfic-lobby`;
    case 'weird-mode': return `${root}shared/weird-hero`;
    case 'courses-puzzles': return `${root}${lang}/puzzle-streak`;
    case 'update-news': return `${root}${lang}/update-news`;
  }
}

type Props = {
  base: string;
  fallback: string;
  loading: 'eager' | 'lazy';
};

export default function LobbyBannerArt({ base, fallback, loading }: Props) {
  const motion = useContext(MotionPreferenceContext);
  const [failed, setFailed] = useState<'gif' | 'png'>();
  const showGif = motion !== 'reduce' && !failed;
  const small = `${base}-640x200`;
  const wide = `${base}-1200x156`;

  // If the matching still also fails, restore the original art and the visible HTML heading.
  if (failed === 'png') return <img className="wcl-banner-img" src={fallback} alt="" loading={loading} />;

  return (
    <picture className="wcl-localized-art">
      {showGif && <source media={`${mobile} and ${animate}`} srcSet={`${small}.gif`} />}
      <source media={mobile} srcSet={`${small}.png`} />
      {showGif && <source media={animate} srcSet={`${wide}.gif`} />}
      <img
        className="wcl-banner-img"
        src={`${wide}.png`}
        alt=""
        loading={loading}
        onError={({ currentTarget }) => setFailed(currentTarget.currentSrc.endsWith('.gif') ? 'gif' : 'png')}
      />
    </picture>
  );
}
