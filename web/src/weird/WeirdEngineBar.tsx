import { WEIRD_DECISIVE_SCORE, type Color, type WeirdStatus } from 'shared';
import { WeirdScoreDetails } from './WeirdScoreDetails';
import { useLocale } from '../i18n/LocaleProvider';
import { weirdMeterShare } from './meter';
import { statusText } from './gameView';
import { type AnalysisResult, weirdScoreLabel } from './useWeirdAnalysis';

export default function WeirdEngineBar({ result, status, orientation, review = false, hasCards = false }: {
  result: AnalysisResult;
  status: WeirdStatus;
  orientation: 'white' | 'black';
  review?: boolean;
  hasCards?: boolean;
}) {
  const { t } = useLocale();
  const whiteOnLeft = orientation === 'white';
  const sideName = (color: Color) => t(color === 'w' ? 'white' : 'black');
  const publicCards = hasCards && !review;
  const info = t(review ? 'weirdEngine.reviewPoints' : 'weirdEngine.publicPoints');
  let note = '';
  let label = '…';
  let description = t(result === 'error' ? 'noEvaluation' : 'calculatingScore');
  let whiteShare: number | undefined;
  if (status.over) {
    whiteShare = status.winner === 'w' ? 100 : status.winner === 'b' ? 0 : 50;
    label = status.winner === 'w' ? '1–0' : status.winner === 'b' ? '0–1' : '½–½';
    description = statusText(status, t);
  } else if (result && result !== 'error' && result.score !== null) {
    const cp = status.turn === 'w' ? result.score : -result.score;
    whiteShare = weirdMeterShare(cp, publicCards);
    const publicWin = publicCards && Math.abs(cp) >= WEIRD_DECISIVE_SCORE / 2;
    const depth = result.depth > 0 ? t('weirdReview.depth') + ' ' + result.depth : '';
    note = [result.preview && t('weirdEngine.provisional'), depth,
      publicWin && t('weirdEngine.publicWin')].filter(Boolean).join(' · ');
    label = (result.preview || publicWin ? '≈ ' : '') + weirdScoreLabel(cp);
    description = [label, note].filter(Boolean).join(' · ');
  }
  if (!status.over && (result === 'error' || result?.score === null)) {
    description = t('noEvaluation');
    label = '—';
  }
  const busy = !status.over && result !== 'error' && (!result || !!result.preview);
  const leftShare = whiteShare === undefined ? 50 : whiteOnLeft ? whiteShare : 100 - whiteShare;

  return (
    <div className="wcw-engine" title={status.over ? description : [info, note].filter(Boolean).join(' ')}>
      <div className="wcw-engine-header">
        <span>Engine Point</span>
        {!status.over && result && result !== 'error' && result.breakdown && <WeirdScoreDetails data={result.breakdown} publicCards={publicCards} note={note} />}
        <strong>{label}</strong>
      </div>
      <div className="wcw-engine-track" data-orientation={orientation} data-pending={whiteShare === undefined || undefined}
        role="meter" aria-busy={busy} aria-label={t('positionEvaluation')} aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={whiteShare} aria-valuetext={description}>
        <span style={{ width: `${leftShare}%` }} />
      </div>
      <div className="wcw-engine-sides" aria-hidden="true">
        <span>{sideName(whiteOnLeft ? 'w' : 'b')}</span>
        <span>{sideName(whiteOnLeft ? 'b' : 'w')}</span>
      </div>
    </div>
  );
}
