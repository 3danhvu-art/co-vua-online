import { describe, expect, it } from 'vitest';
import { ABILITY_CODES, ABILITY_INFO } from 'shared';
import { translator, type Locale } from '../locale';
import { translateCopy } from './copy';

/** Chữ có dấu tiếng Việt: ở ngôn ngữ khác nghĩa là chuỗi chưa được dịch. */
const VIETNAMESE = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
const OTHERS: Locale[] = ['en-US', 'en-GB', 'de', 'zh-CN', 'zh-TW'];

describe('kỹ năng Weird được dịch ở mọi ngôn ngữ', () => {
  it.each(OTHERS)('%s: tên, gợi ý kỹ năng và chữ của luật 4', (locale) => {
    const t = translator(locale);
    for (const code of ABILITY_CODES) {
      expect(translateCopy(locale, ABILITY_INFO[code].name), code).not.toMatch(VIETNAMESE);
      expect(t(`abilityHint.${code}`), code).not.toMatch(VIETNAMESE);
    }
    for (const key of ['abilityHint.shieldV4', 'weirdBoard.bless', 'weirdBoard.shieldSacrifice', 'weirdBoard.restTitle', 'weirdBoard.restLeft',
      'weirdBoard.restReady', 'weirdBoard.gambleTag', 'events.bless', 'events.rest', 'events.return', 'events.gamble', 'events.gambleDropped'] as const) {
      expect(t(key, 'X', 'Y'), key).not.toMatch(VIETNAMESE);
    }
  });
});
