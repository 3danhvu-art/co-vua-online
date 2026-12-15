import { HORRORFIC } from '../../ui/skin';

export type SkinTrailerDef = {
  skinId: string;
  webm: string;
  mp4: string;
  poster: string;
  durationSec: number;
  width: number;
  height: number;
};

function trailerAsset(skinId: string, file: string): string {
  return `${import.meta.env.BASE_URL}art/skins/${skinId}/trailer/${file}`;
}

export const SAKURA_BLOSSOM = 'sakura-blossom';
export const ROYAL_CRIMSON = 'royal-crimson';

/** Danh sách skin đã có video trailer Shop do Role 2 dựng. */
export const SKIN_TRAILERS: Readonly<Record<string, SkinTrailerDef>> = {
  [HORRORFIC]: {
    skinId: HORRORFIC,
    webm: trailerAsset(HORRORFIC, 'trailer.webm'),
    mp4: trailerAsset(HORRORFIC, 'trailer.mp4'),
    poster: trailerAsset(HORRORFIC, 'preview.png'),
    durationSec: 31,
    width: 960,
    height: 540,
  },
  [SAKURA_BLOSSOM]: {
    skinId: SAKURA_BLOSSOM,
    webm: trailerAsset(SAKURA_BLOSSOM, 'trailer.webm'),
    mp4: trailerAsset(SAKURA_BLOSSOM, 'trailer.mp4'),
    poster: trailerAsset(SAKURA_BLOSSOM, 'preview.png'),
    durationSec: 29,
    width: 960,
    height: 540,
  },
  [ROYAL_CRIMSON]: {
    skinId: ROYAL_CRIMSON,
    webm: trailerAsset(ROYAL_CRIMSON, 'trailer.webm'),
    mp4: trailerAsset(ROYAL_CRIMSON, 'trailer.mp4'),
    poster: trailerAsset(ROYAL_CRIMSON, 'preview.png'),
    durationSec: 33,
    width: 960,
    height: 540,
  },
};

export function getSkinTrailer(skinId: string): SkinTrailerDef | null {
  return Object.hasOwn(SKIN_TRAILERS, skinId) ? SKIN_TRAILERS[skinId] : null;
}
