import { chessStatus } from '../i18n/chessStatus';
import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useId, useMemo, useState } from 'react';
import { getStatus, replay } from 'shared';
import type { Book } from '../analysis/openings';
import Review from '../analysis/Review';
import { useAnalysis } from '../analysis/useAnalysis';
import type { Engine } from '../bot/engine';
import { useMoveSfx } from '../audio/chessSfx';
import { playSfx } from '../audio/soundManager';
import FacingToggle, { useLocalFacing } from '../ui/FacingToggle';
import GameBoard from './GameBoard';
import { couldBeLiveBrilliant } from './liveBrilliant';
import { guestLocalStore } from './guestStorage';
import { TURN_FLIP_DELAY_MS, useTurnOrientation } from './useTurnOrientation';
import { clearMoves, loadMoves, saveMoves } from './storage';
import ClassicMatch from '../ui/ClassicMatch';
import GuestResultDialog from '../ui/GuestResultDialog';
import { Icon } from '../ui/components';

type Props = { createEngine?: () => Engine; loadBook?: () => Promise<Book>; moveEffects?: boolean; guest?: boolean };

export default function LocalGame({ createEngine, loadBook, moveEffects = false, guest = false }: Props) {
  const { t } = useLocale();
  const gameId = useId();
  const [round, setRound] = useState(0);
  const [moves, setMoves] = useState(() => loadMoves(guest ? guestLocalStore : localStorage));
  const [played, setPlayed] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const showMoveEffects = !guest && moveEffects;
  const liveRating = useMemo(() => showMoveEffects && played && !reviewing &&
    couldBeLiveBrilliant(replay(moves).history({ verbose: true }).at(-1)), [showMoveEffects, played, moves, reviewing]);
  const analysis = useAnalysis(moves, liveRating, { createEngine, loadBook, range: 'lastMove' });
  const brilliant = liveRating && analysis.reviewed.at(-1)?.kind === 'brilliant';

  useEffect(() => {
    if (!guest) saveMoves(localStorage, moves);
    else if (moves.length) saveMoves(guestLocalStore, moves);
    else clearMoves(guestLocalStore);
  }, [guest, moves]);

  const status = getStatus(moves);
  const facing = useLocalFacing();
  // Hai người chung máy: bàn quay về bên tới lượt, trừ khi đang ngồi đối diện hoặc ván đã xong.
  const [orientation, flipBoard] = useTurnOrientation(moves.length % 2 ? 'b' : 'w', !facing && !status.over, TURN_FLIP_DELAY_MS);
  const horrorficMatch = { key: `${gameId}:${round}`, winner: status.over ? status.winner : undefined };
  const statusLabel = chessStatus(status, t);
  useMoveSfx(moves);

  function newGame() {
    if (moves.length && !status.over && !window.confirm(t('abandonTheCurrentGame'))) return;
    playSfx('game-start');
    setMoves([]);
    setRound((n) => n + 1);
    setPlayed(false);
  }

  if (!guest && reviewing) {
    return (
      <Review horrorficMatch={horrorficMatch} moves={moves} orientation={orientation} createEngine={createEngine} loadBook={loadBook} onBack={() => setReviewing(false)} />
    );
  }

  const matchView = (
    <ClassicMatch
      title={t('localClassicChess')}
      status={statusLabel}
      tone={status.over ? 'over' : status.check ? 'check' : undefined}
      moves={moves}
      board={
        <GameBoard
          moves={moves}
          horrorficMatch={horrorficMatch}
          orientation={orientation}
          animateOrientation
          enabled={!status.over}
          onMove={(next) => { setPlayed(true); setMoves(next); }}
          lastMoveKind={brilliant ? 'brilliant' : undefined}
          celebrateLastMove={brilliant}
        />
      }
      controls={
        <>
          <div className="wcc-actions">
            <button className="wc-btn" onClick={flipBoard}>
              <Icon name="flip" />{t('flipBoard')}
            </button>
            <button className="wc-btn" data-sfx={!moves.length || status.over ? 'game-start' : undefined} onClick={newGame}><Icon name="plus" />{t('newGame')}</button>
          </div>
          <FacingToggle />
          {!guest && status.over && <button className="wc-btn primary" onClick={() => setReviewing(true)}>{t('analyzeGame')}</button>}
        </>
      }
    />
  );

  return (
    <>
      {matchView}
      {guest && status.over && <GuestResultDialog mode="local" result={statusLabel} />}
    </>
  );
}
