import { useLocale } from './i18n/LocaleProvider';
import { PIECE_KIND } from './ui/game-data';
import type { Promotion } from 'shared';

const CHOICES: readonly Promotion[] = ['q', 'r', 'b', 'n'];

type Props = { onPick: (piece: Promotion) => void; onCancel: () => void };

export default function PromotionPicker({ onPick, onCancel }: Props) {
  const { t } = useLocale();
  return (
    <div className="overlay">
      <div className="dialog" role="dialog" aria-label={t('choosePromotion')}>
        <p>{t('promoteTo')}</p>
        {CHOICES.map((piece) => (
          <button key={piece} onClick={() => onPick(piece)}>{t(PIECE_KIND[piece])}</button>
        ))}
        <button className="secondary" onClick={onCancel}>{t('cancel')}</button>
      </div>
    </div>
  );
}
