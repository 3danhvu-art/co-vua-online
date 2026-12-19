import { LoadingStatus } from '../ui/Loading';
import { LanguagePicker, useLocale } from '../i18n/LocaleProvider';
import type { Session } from '@supabase/supabase-js';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';

export default function RequireAuth({ session, children }: { session: Session | null | undefined; children: ReactNode }) {
  const { t } = useLocale();
  const location = useLocation();
  if (session === undefined) return <main><LanguagePicker /><LoadingStatus label={t('loading')} /></main>;
  if (session === null) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  return <>{children}</>;
}
