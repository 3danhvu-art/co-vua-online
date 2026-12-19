import { BoardWait, BusyDots } from './Loading';
import { useLocale } from '../i18n/LocaleProvider';
import type { ReactNode } from 'react';
import type { MoveKind } from '../analysis/judge';
import { QuickHelpButton } from '../guide/QuickHelpModal';
import MoveList from '../game/MoveList';
import BoardSidebar, { type BoardSidebarTab } from './BoardSidebar';
import './classic-match.css';

export default function ClassicMatch({
  title, status, statusIcon, tone, moves, moveKinds, board, loadingBoard, evaluation, opponent, player,
  controls, headerAction, controlsTitle, extraTabs = [], defaultTab,
}: {
  title: string;
  status: string;
  statusIcon?: ReactNode;
  tone?: 'check' | 'waiting' | 'over';
  moves: readonly string[];
  moveKinds?: readonly (MoveKind | undefined)[];
  board: ReactNode;
  loadingBoard?: boolean;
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
        <p className="wcc-status" data-tone={tone} role="status">{statusIcon}{status}{loadingBoard && <BusyDots />}</p>
        {headerAction}
        <QuickHelpButton initialTab="moves" compact />
      </header>
      {opponent && <div className="wcc-opponent-slot">{opponent}</div>}
      <div className="wcc-board" aria-busy={loadingBoard || undefined} data-evaluation={evaluation !== undefined || undefined}>
        {evaluation}
        {board}
        {loadingBoard && <BoardWait />}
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
