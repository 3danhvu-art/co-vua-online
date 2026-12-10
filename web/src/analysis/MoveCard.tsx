import { useLocale } from '../i18n/LocaleProvider';
import { KINDS } from './judge';
import MoveIcon from './MoveIcon';
import type { Reviewed } from './useAnalysis';

export default function MoveCard({ san, reviewed, failed = false, summaryOnly = false, showDialogue = true }: {
  san: string | undefined;
  reviewed: Reviewed | undefined;
  failed?: boolean;
  summaryOnly?: boolean;
  showDialogue?: boolean;
}) {
  const { t } = useLocale();
  if (!san) return <p className="wcr-verdict wcr-muted">{t('startOfTheGame')}</p>;
  if (!reviewed) {
    return <p className="wcr-verdict wcr-muted">{san}{failed ? ': ' + t('noEvaluation') : t('moveAnalyzing')}</p>;
  }

  return (
    <div className="wcr-verdict">
      <div className="wcr-verdict-head">
        <MoveIcon kind={reviewed.kind} />
        <strong className="wcr-san">{san}</strong>
        <span>{t(KINDS[reviewed.kind].label)}</span>
      </div>
      {!summaryOnly && (
        <>
          <p>{reviewed.main}</p>
          {reviewed.better && <p className="wcr-better">{reviewed.better}</p>}
          {showDialogue && <p className="review-dialogue">{reviewed.dialogue}</p>}
        </>
      )}
    </div>
  );
}
