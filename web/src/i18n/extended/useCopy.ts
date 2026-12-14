import { useLocale } from '../LocaleProvider';
import { translateCopy } from './copy';

export function useCopy() {
  const { locale } = useLocale();
  return (source: string, ...values: readonly (string | number)[]) => translateCopy(locale, source, ...values);
}
