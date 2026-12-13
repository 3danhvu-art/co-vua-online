/** Màn che giữa hai lượt ở hai người một máy (spec thẻ bài mục 4): không hiện bàn cờ, bài hay nhật ký của ai. */
import type { Color } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';

export default function HandOff({ next, onReady }: { next: Color; onReady(): void }) {
  const { t } = useLocale();
  const side = t(next === 'w' ? 'white' : 'black');
  return (
    <div className="wc wcw wcw-setup wcw-handoff">
      <h2 className="wcw-title">{t('weirdLocal.passDeviceTo', side)}</h2>
      <p>{t('weirdLocal.dontLook')}</p>
      <button className="wc-btn primary big" data-autofocus onClick={onReady}>{t('handOff.ready', side)}</button>
    </div>
  );
}
