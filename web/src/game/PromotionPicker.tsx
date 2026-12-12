import { useLocale } from '../i18n/LocaleProvider';
import type { Color, Promotion } from 'shared';
import { PixelDialog } from '../ui/components';
import { pieceKind } from '../ui/game-data';
import { useSkin } from '../ui/SkinProvider';
import '../ui/promotion.css';

const CHOICES: readonly Promotion[] = ['q', 'r', 'b', 'n'];

type Props = { side: Color; to: string | undefined; onPick: (piece: Promotion) => void; onCancel: () => void };

export default function PromotionPicker({ side, to, onPick, onCancel }: Props) {
  const { t } = useLocale();
  const { pieceSrc } = useSkin();
  return (
    <PixelDialog
      open={to !== undefined}
      className="wcp-promote"
      kicker={<span className="wcp-promote-emblem" aria-hidden>
        <img src={pieceSrc(`${side}p`)} alt="" width={48} height={48} />
      </span>}
      title={t('pawnPromotion')}
      onClose={onCancel}
      actions={<button type="button" className="wc-btn wcp-promote-cancel" onClick={onCancel}>{t('promotionCancel')}</button>}
    >
      <p>{t('promotionContext', t(side === 'w' ? 'whiteColor' : 'blackColor'), to ?? '')}</p>
      <div className="wcp-promote-choices">
        {CHOICES.map((piece) => {
          const code = `${side}${piece}` as const;
          return (
            <button key={piece} type="button" className="wc-btn wcp-promote-choice" data-autofocus={piece === 'q' || undefined} onClick={() => onPick(piece)}>
              <span className="wcp-promote-tile"><img src={pieceSrc(code)} alt="" width={64} height={64} /></span>
              <span>{pieceKind(code, t)}</span>
            </button>
          );
        })}
      </div>
    </PixelDialog>
  );
}
