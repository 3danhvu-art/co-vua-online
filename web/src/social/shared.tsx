import { useCallback } from 'react';
import { useLocale } from '../i18n/LocaleProvider';
import type { Translate } from '../i18n/locale';
import { type MatchMode, SocialError } from './api';

/** Phong bì pixel 16x16, cùng kiểu với bộ icon ở ui/components. */
export function MailIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden focusable="false">
      <path
        d="M1 3h14v10H1zM2 4v8h12V4zM2 4h1v1H2zM13 4h1v1h-1zM3 5h1v1H3zM12 5h1v1h-1zM4 6h1v1H4zM11 6h1v1h-1zM5 7h1v1H5zM10 7h1v1h-1zM6 8h4v1H6z"
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  );
}

/** Hai người pixel 16x16, cho mục Bạn bè ở thanh điều hướng. */
export function FriendsIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden focusable="false">
      <path
        d="M10 1h3v1h1v3h-1v1h-3V5H9V2h1zM10 7h4v1h1v1h1v5h-5v-3h-1V9H9V8h1zM3 4h3v1h1v3H6v1H3V8H2V5h1zM2 10h5v1h1v1h1v3H0v-3h1v-1h1z"
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  );
}

export function modeLabel(t: Translate, mode: MatchMode) {
  return mode === 'weird' ? t('social.mode.weird') : t('social.mode.classic');
}

/** "Weird · Xếp hạng · 10+5 · Phòng AB12" */
export function inviteDetails(t: Translate, invite: { mode: MatchMode; rated: boolean; timeControl: string | null; roomCode: string }) {
  return [
    modeLabel(t, invite.mode),
    invite.rated ? t('social.rated') : t('social.casual'),
    invite.timeControl,
    t('social.room', invite.roomCode),
  ].filter(Boolean).join(' · ');
}

/** Dịch lỗi từ database sang câu chữ. */
export function useSocialError() {
  const { t } = useLocale();
  return useCallback((error: unknown) => {
    const code = error instanceof SocialError ? error.code : 'unknown';
    return t(`social.error.${code}`);
  }, [t]);
}
