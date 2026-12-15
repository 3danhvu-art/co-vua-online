import type { CardCode, CardRulesVersion } from 'shared';
import type { MessageKey } from '../i18n/messages/vi';
import { CARD } from '../ui/game-data';

export function cardTextKey(code: CardCode, rules?: CardRulesVersion): MessageKey {
  return code === 'reinforce' && rules === 2 ? 'card.reinforce.v2Text' : CARD[code].text;
}
