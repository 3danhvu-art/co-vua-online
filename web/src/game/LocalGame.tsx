import { chessStatus } from '../i18n/chessStatus';
import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useState } from 'react';
import { getStatus } from 'shared';
import MoveCard from '../analysis/MoveCard';
import type { Book } from '../analysis/openings';
import { EngineError, EvalBar } from '../analysis/parts';
import Review from '../analysis/Review';
import { loadShowEval, saveShowEval } from '../analysis/settings';
import { useAnalysis } from '../analysis/useAnalysis';
import type { Engine } from '../bot/engine';
import { useMoveSfx } from '../audio/chessSfx';
import { playSfx } from '../audio/soundManager';
import FacingToggle from '../ui/FacingToggle';
import GameBoard from './GameBoard';
import { guestLocalStore } from './guestStorage';
import { clearMoves, loadMoves, saveMoves } from './storage';
import ClassicMatch from '../ui/ClassicMatch';
import GuestResultDialog from '../ui/GuestResultDialog';
import { Icon } from '../ui/components';

type Props = { createEngine?: () => Engine; loadBook?: () => Promise<Book>; moveEffects?: boolean; guest?: boolean };

export default function LocalGame({ createEngine, loadBook, moveEffects = false, guest = false }: Props) {
  const { t } = useLocale();
  const [moves, setMoves] = useState(() => loadMoves(guest ? guestLocalStore : localStorage));
  const [played, setPlayed] = useState(false);
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [evalPreference, setShowEval] = useState(() => !guest && loadShowEval(localStorage));
  const [reviewing, setReviewing] = useState(false);
  const showEval = !guest && evalPreference;
  const showMoveEffects = !guest && moveEffects;
  const analysis = useAnalysis(moves, (showEval || (showMoveEffects && played)) && !reviewing, { createEngine, loadBook, latestOnly: !showEval });

  useEffect(() => {
    if (!guest) saveMoves(localStorage, moves);
    else if (moves.length) saveMoves(guestLocalStore, moves);
    else clearMoves(guestLocalStore);
  }, [guest, moves]);

  const status = getStatus(moves);
  const statusLabel = chessStatus(status, t);
  useMoveSfx(moves);

  function newGame() {
    if (moves.length && !status.over && !window.confirm(t('abandonTheCurrentGame'))) return;
    playSfx('game-start');
    setMoves([]);
    setPlayed(false);
  }

  if (!guest && reviewing) {
    return (
      <Review moves={moves} orientation={orientation} createEngine={createEngine} loadBook={loadBook} onBack={() => setReviewing(false)} />
    );
  }

  const matchView = (
    <ClassicMatch
      title={t('localClassicChess')}
      status={statusLabel}
      tone={status.over ? 'over' : status.check ? 'check' : undefined}
      moves={moves}
      moveKinds={showEval ? analysis.reviewed.map((move) => move?.kind) : undefined}
      evaluation={guest ? undefined : showEval ? (
        <EvalBar evals={analysis.evals} step={moves.length} orientation={orientation} failed={analysis.failed} />
      ) : null}
      board={
        <GameBoard
          moves={moves}
          orientation={orientation}
          enabled={!status.over}
          onMove={(next) => { setPlayed(true); setMoves(next); }}
          lastMoveKind={showEval ? analysis.reviewed.at(-1)?.kind : undefined}
          celebrateLastMove={showMoveEffects && played && analysis.reviewed.at(-1)?.kind === 'brilliant'}
        />
      }
      controls={
        <>
          <div className="wcc-actions">
            <button className="wc-btn" onClick={() => setOrientation(orientation === 'white' ? 'black' : 'white')}>
              <Icon name="flip" />{t('flipBoard')}
            </button>
            <button className="wc-btn" data-sfx={!moves.length || status.over ? 'game-start' : undefined} onClick={newGame}><Icon name="plus" />{t('newGame')}</button>
          </div>
          <FacingToggle />
          {!guest && (
            <label className="wcc-eval">
              <input
                type="checkbox"
                checked={showEval}
                onChange={(e) => {
                  setShowEval(e.target.checked);
                  saveShowEval(localStorage, e.target.checked);
                }}
              />
              {t('showEvaluation')}
            </label>
          )}
          {showEval && analysis.failed && <EngineError onRetry={analysis.retry} />}
          {showEval && moves.length > 0 && (
            <div className="wcc-eval-feedback">
              <MoveCard san={moves.at(-1)} reviewed={analysis.reviewed.at(-1)} failed={analysis.failed} />
            </div>
          )}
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
