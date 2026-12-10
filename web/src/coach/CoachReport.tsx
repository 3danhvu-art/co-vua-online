import { useLocale } from '../i18n/LocaleProvider';
import { Link } from 'react-router';
import type { CoachGameReport } from './report';
import './coach.css';

type Props = {
  report: CoachGameReport;
  analyzing: boolean;
};

export default function CoachReport({ report, analyzing }: Props) {
  const { t } = useLocale();
  const phaseList = [report.phases.opening, report.phases.middlegame, report.phases.endgame];

  return (
    <section className="wccoach-report" aria-label={t('coachReport.coachReport')}>
      <header className="wccoach-report-head">
        <strong>{t('coachReport.coachReport')}</strong>
        {report.overallAccuracy !== null && (
          <span className="wccoach-acc-pill">{t('coachReport.accuracy')} {report.overallAccuracy}%</span>
        )}
      </header>

      {analyzing && <p className="wc-hint">{t('coachReport.finishingTheAnalysisOfThe')}</p>}

      <div className="wccoach-phases">
        {phaseList.map((phase) => (
          <div key={phase.label} className="wccoach-phase">
            <span>{phase.label}</span>
            <strong>{phase.accuracy !== null ? `${phase.accuracy}%` : '—'}</strong>
          </div>
        ))}
      </div>

      <div className="wccoach-rec">
        <strong>🎯 {report.recommendation.title}</strong>
        <p>{report.recommendation.reason}</p>
        <Link className="wc-btn primary" to={report.recommendation.to}>
          {report.recommendation.ctaLabel} →
        </Link>
      </div>
    </section>
  );
}
