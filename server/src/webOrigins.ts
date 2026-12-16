import { CLOUDFLARE_WEB_ORIGIN, CLOUD_RUN_WEB_ORIGIN } from 'shared';

/** Render đang đặt WEB_ORIGIN là trang Cloudflare. Hai giao diện dùng chung phòng đấu. */
export function webOrigins(primary = 'http://localhost:5173', override?: string): string[] {
  if (override !== undefined) {
    return [...new Set(override.split(',').map(normalize).filter(Boolean))];
  }
  const origin = normalize(primary);
  return origin === CLOUDFLARE_WEB_ORIGIN ? [CLOUDFLARE_WEB_ORIGIN, CLOUD_RUN_WEB_ORIGIN] : [origin];
}

function normalize(value: string) {
  return value.trim().replace(/\/+$/, '');
}
