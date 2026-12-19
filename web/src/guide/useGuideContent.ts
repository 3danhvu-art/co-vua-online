import type { CardRulesVersion } from 'shared';
import { useMemo } from 'react';
import { useLocale } from '../i18n/LocaleProvider';
import { translateContent } from '../i18n/extended/copy';
import { GUIDE_CONTENT } from './content';

export function useGuideContent(cardRules?: CardRulesVersion) {
  const { locale, t } = useLocale();
  return useMemo(() => {
    const content = translateContent(locale, GUIDE_CONTENT);
    if (cardRules === 2) return content;
    return { ...content, CARD_GUIDES: content.CARD_GUIDES.map((card) => card.code === 'reinforce' ? {
      ...card, short: t('cards.reinforceGuideShort'), text: t('card.reinforce.text'), note: t('cards.reinforceGuideNote'),
    } : card) };
  }, [locale, t, cardRules]);
}
