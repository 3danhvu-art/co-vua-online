import { useLocale } from '../i18n/LocaleProvider';
import type { ReactNode } from 'react';
import type { MoveKind } from '../analysis/judge';
import { QuickHelpButton } from '../guide/QuickHelpModal';
import MoveList from '../game/MoveList';
import BoardSidebar, { type BoardSidebarTab } from './BoardSidebar';
import './classic-match.css';

export default function ClassicMatch({
  title, status, statusIcon, tone, moves, moveKinds, board, evaluation, opponent, player,
  controls, headerAction, controlsTitle, extraTabs = [], defaultTab,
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
  controlsTitle?: string;
  extraTabs?: readonly BoardSidebarTab[];
  defaultTab?: string;
}) {
  const { t } = useLocale();
  return (
    <section className="wcc-match">
      <header className="wcc-heading">
        <h1>{title}</h1>
        <p className="wcc-status" data-tone={tone} role="status">{statusIcon}{status}</p>
        {headerAction}
        <QuickHelpButton initialTab="moves" compact />
      </header>
      {opponent && <div className="wcc-opponent-slot">{opponent}</div>}
      <div className="wcc-board" data-evaluation={evaluation !== undefined || undefined}>
        {evaluation}
        {board}
      </div>
      {player && <div className="wcc-player-slot">{player}</div>}
      <BoardSidebar className="wcc-side" defaultTab={defaultTab} tabs={[
        {
          id: 'controls',
          label: controlsTitle ?? (tone === 'over' ? t('afterTheGame') : t('duringTheGame')),
          className: 'wcc-controls',
          content: controls,
        },
        ...extraTabs,
        {
          id: 'moves',
          label: t('moveList'),
          shortLabel: t('movesTab'),
          meta: t('movesCount', moves.length),
          className: 'wcc-moves',
          content: <MoveList moves={moves} kinds={moveKinds} />,
        },
      ]} />
    </section>
  );
}
