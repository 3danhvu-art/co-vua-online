import { useLocale } from '../i18n/LocaleProvider';
import type { ReactNode } from 'react';
import type { MoveKind } from '../analysis/judge';
import MoveList from '../MoveList';
import { Panel } from './components';
import './classic-match.css';

export default function ClassicMatch({
  title, status, statusIcon, tone, moves, moveKinds, board, evaluation, opponent, player, controls, headerAction, belowBoard,
  alignBoard = false, controlsTitle,
}: {
  title: string;
  status: string;
  statusIcon?: ReactNode;
  tone?: 'check' | 'waiting' | 'over';
  moves: readonly string[];
  moveKinds?: readonly (MoveKind | undefined)[];
  board: ReactNode;
  /** Pass null to reserve the space while evaluation is turned off. */
  evaluation?: ReactNode;
  opponent?: ReactNode;
  player?: ReactNode;
  controls: ReactNode;
  headerAction?: ReactNode;
  belowBoard?: ReactNode;
  alignBoard?: boolean;
  controlsTitle?: string;
}) {
  const { t } = useLocale();
  return (
    <section className="wcc-match" data-align-board={alignBoard || undefined}>
      <header className="wcc-heading">
        <h1>{title}</h1>
        <p className="wcc-status" data-tone={tone} role="status">{statusIcon}{status}</p>
        {headerAction}
      </header>
      <div className="wcc-main">
        {opponent}
        <div className="wcc-board" data-evaluation={evaluation !== undefined || undefined}>
          {evaluation}
          {board}
        </div>
        {player}
        {belowBoard}
      </div>
      <aside className="wcc-side">
        <Panel title={controlsTitle ?? (tone === 'over' ? t('afterTheGame') : t('duringTheGame'))} className="wcc-controls">
          {controls}
        </Panel>
        <details className="wc-panel wcc-moves" open>
          <summary className="wc-panel-title">{t('moveList')} <small>{t('movesCount', moves.length)}</small></summary>
          <MoveList moves={moves} kinds={moveKinds} />
        </details>
      </aside>
    </section>
  );
}
