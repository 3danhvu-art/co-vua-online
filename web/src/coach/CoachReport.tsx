import { Link } from 'react-router';
import type { CoachGameReport } from './report';
import './coach.css';

type Props = {
  report: CoachGameReport;
  analyzing: boolean;
};

export default function CoachReport({ report, analyzing }: Props) {
  const phaseList = [report.phases.opening, report.phases.middlegame, report.phases.endgame];

  return (
    <section className="wccoach-report" aria-label="Báo cáo Huấn luyện viên">
      <header className="wccoach-report-head">
        <strong>Báo cáo Huấn luyện viên</strong>
        {report.overallAccuracy !== null && (
          <span className="wccoach-acc-pill">Độ chính xác: {report.overallAccuracy}%</span>
        )}
      </header>

      {analyzing && <p className="wc-hint">Đang hoàn tất phân tích các nước còn lại…</p>}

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
