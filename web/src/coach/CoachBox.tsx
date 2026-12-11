import { useLocale } from '../i18n/LocaleProvider';
import GameIcon from '../ui/GameIcon';
import type { CoachAdvice } from './coach';
import type { ThreatAlert } from './radar';
import './coach.css';

type Props = {
  advice: CoachAdvice | null;
  threat?: ThreatAlert | null;
  principleTip?: string | null;
  hintText: string | null;
  hintLevel: 0 | 1 | 2;
  canHint: boolean;
  canUndo: boolean;
  thinking: boolean;
  onHint: () => void;
  onRetryMove: () => void;
};

export default function CoachBox({
  advice,
  threat = null,
  principleTip = null,
  hintText,
  hintLevel,
  canHint,
  canUndo,
  thinking,
  onHint,
  onRetryMove,
}: Props) {
  const { t } = useLocale();
  const mood = advice?.mood ?? (threat?.severity === 'high' ? 'blunder' : threat ? 'warn' : 'info');

  return (
    <section className={`wccoach-box mood-${mood}`} aria-label={t('coach')}>
      <header className="wccoach-head">
        <img
          className="px wccoach-avatar"
          src={`${import.meta.env.BASE_URL}art/pieces/wk.png`}
          alt=""
          width={32}
          height={32}
        />
        <div>
          <strong>{advice ? advice.title : t('coach')}</strong>
          <small>{thinking ? t('coachBox.analyzingThePosition') : t('coachBox.readyToHelp')}</small>
        </div>
      </header>

      <p className="wccoach-msg">
        {advice ? advice.message : t('coachBox.makeYourFirstMoveOr')}
      </p>

      {advice?.suggestion && <p className="wccoach-sub">{advice.suggestion}</p>}

      {threat && (
        <div className={`wccoach-threat sev-${threat.severity}`} role="alert">
          <strong>⚠ {threat.title}</strong>
          <span>{threat.message}</span>
        </div>
      )}

      {principleTip && (
        <p className="wccoach-principle" role="status">
          📘 {principleTip}
        </p>
      )}

      {hintText && <p className="wccoach-hint" role="status">💡 {hintText}</p>}

      <div className="wccoach-actions">
        {advice?.canRetry && canUndo && (
          <button type="button" className="wc-btn primary" onClick={onRetryMove}>
            <GameIcon name="retry" />{t('coachBox.tryAnotherMove')}
          </button>
        )}
        {canHint && (
          <button type="button" className="wc-btn" onClick={onHint} disabled={hintLevel >= 2}>
            {hintLevel === 0 ? t('coachBox.showPieceHint') : hintLevel === 1 ? t('puzzleGame.showArrow') : t('coachBox.hintShown')}
          </button>
        )}
      </div>
    </section>
  );
}
