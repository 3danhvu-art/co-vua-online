import { useContext, useState, type ImgHTMLAttributes } from 'react';
import { MotionPreferenceContext } from '../app/settings';
import type { Theme } from '../ui/theme';

export type EventArtSet = '01-sun-moon' | '02-horrorfic' | '03-weird' | '04-puzzle';

type Props = Pick<ImgHTMLAttributes<HTMLImageElement>, 'className' | 'style' | 'loading'> & (
  | { variant: 'banner' | 'cover'; artSet?: EventArtSet; fallback: string; theme?: never }
  | { variant: 'overview'; theme: Theme; artSet?: never; fallback?: never }
);

export default function EventArt({ artSet, variant, fallback, theme, ...props }: Props) {
  const motion = useContext(MotionPreferenceContext);
  const [failed, setFailed] = useState('');
  const banner = variant !== 'cover';
  const width = banner ? 800 : 640;
  const height = banner ? 120 : 300;
  const root = `${import.meta.env.BASE_URL}art/events/`;
  const base = variant === 'overview'
    ? `${root}overview/event-overview-${theme === 'light' ? 'day' : 'night'}-800x120`
    : `${root}weirdchess-main/${artSet}/${artSet}-${variant}-${width}x${height}`;
  const gif = `${base}.gif`;
  const png = `${base}.png`;

  // The overview has no associated event. Keep the button's own background if both files fail.
  if (variant === 'overview' && failed === png) return null;
  if (variant !== 'overview' && (!artSet || failed === png)) {
    return <img {...props} src={fallback} alt="" width={width} height={height} />;
  }

  return (
    <picture className="wcev-art">
      {failed !== gif && motion !== 'reduce' && (
        <source media="(prefers-reduced-motion: no-preference)" srcSet={gif} />
      )}
      <img
        {...props}
        src={png}
        alt=""
        width={width}
        height={height}
        onError={({ currentTarget }) => setFailed(currentTarget.currentSrc.endsWith('.gif') ? gif : png)}
      />
    </picture>
  );
}
