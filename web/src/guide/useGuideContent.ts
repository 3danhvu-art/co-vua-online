import { useMemo } from 'react';
import { useLocale } from '../i18n/LocaleProvider';
import { translateContent } from '../i18n/extended/copy';
import { GUIDE_CONTENT } from './content';

export function useGuideContent() {
  const { locale } = useLocale();
  return useMemo(() => translateContent(locale, GUIDE_CONTENT), [locale]);
}
