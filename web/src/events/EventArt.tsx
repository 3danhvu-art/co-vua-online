import { useState, type ImgHTMLAttributes } from 'react';

export type EventArtSet = '01-sun-moon' | '02-horrorfic' | '03-weird' | '04-puzzle';

type Props = Pick<ImgHTMLAttributes<HTMLImageElement>, 'className' | 'style' | 'loading'> & {
  artSet?: EventArtSet;
  variant: 'banner' | 'cover';
  fallback: string;
};

export default function EventArt({ artSet, variant, fallback, ...props }: Props) {
  const [failed, setFailed] = useState('');
  const banner = variant === 'banner';
  const width = banner ? 800 : 640;
  const height = banner ? 120 : 300;
  const base = `${import.meta.env.BASE_URL}art/events/weirdchess-main/${artSet}/${artSet}-${variant}-${width}x${height}`;
  const gif = `${base}.gif`;
  const png = `${base}.png`;

  if (!artSet || failed === png) {
    return <img {...props} src={fallback} alt="" width={width} height={height} />;
  }

  return (
    <picture className="wcev-art">
      {failed !== gif && (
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
