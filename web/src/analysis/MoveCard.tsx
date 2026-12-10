import { useLocale } from '../i18n/LocaleProvider';
import { KINDS } from './judge';
import type { Reviewed } from './useAnalysis';

export default function MoveCard({ san, reviewed, summaryOnly = false }: {
  san: string | undefined;
  reviewed: Reviewed | undefined;
  summaryOnly?: boolean;
}) {
  const { t } = useLocale();
  if (!san) return <p className="verdict">{t('startOfTheGame')}</p>;
  if (!reviewed) return <p className="verdict">{san}{t('moveAnalyzing')}</p>;
  const { label, mark } = KINDS[reviewed.kind];
  return (
    <p className={`verdict k-${reviewed.kind}`}>
      <strong>{san}{reviewed.kind === 'book' ? t('book') : mark}</strong> {t(label)}
      {!summaryOnly && (
        <>
          <br />{reviewed.main}
          {reviewed.better && <><br />{reviewed.better}</>}
          <span className="review-dialogue">{reviewed.dialogue}</span>
        </>
      )}
    </p>
  );
}
