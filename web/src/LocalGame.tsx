import { chessStatus } from './i18n/chessStatus';
import { useLocale } from './i18n/LocaleProvider';
import { useEffect, useState } from 'react';
import { getStatus } from 'shared';
import MoveCard from './analysis/MoveCard';
import type { Book } from './analysis/openings';
import { EngineError, EvalBar } from './analysis/parts';
import Review from './analysis/Review';
import { loadShowEval, saveShowEval } from './analysis/settings';
import { useAnalysis } from './analysis/useAnalysis';
import type { Engine } from './bot/engine';
import GameBoard from './GameBoard';
import { loadMoves, saveMoves } from './game/storage';
import ClassicMatch from './ui/ClassicMatch';
import { Icon } from './ui/components';

type Props = { createEngine?: () => Engine; loadBook?: () => Promise<Book> };

export default function LocalGame({ createEngine, loadBook }: Props) {
  const { t } = useLocale();
  const [moves, setMoves] = useState(() => loadMoves(localStorage));
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [showEval, setShowEval] = useState(() => loadShowEval(localStorage));
  const [reviewing, setReviewing] = useState(false);
  const analysis = useAnalysis(moves, showEval && !reviewing, { createEngine, loadBook });

  useEffect(() => saveMoves(localStorage, moves), [moves]);

  const status = getStatus(moves);

  function newGame() {
    if (moves.length && !status.over && !window.confirm(t('abandonTheCurrentGame'))) return;
    setMoves([]);
  }

  if (reviewing) {
    return (
      <>
        <p><button className="link" onClick={() => setReviewing(false)}>{t('backToTheGame')}</button></p>
        <Review moves={moves} orientation={orientation} createEngine={createEngine} loadBook={loadBook} />
      </>
    );
  }

  return (
    <ClassicMatch
      title={t('localClassicChess')}
      status={chessStatus(status, t)}
      tone={status.over ? 'over' : status.check ? 'check' : undefined}
      moves={moves}
      evaluation={showEval ? <EvalBar value={analysis.evals[moves.length]} orientation={orientation} /> : null}
      board={<GameBoard moves={moves} orientation={orientation} enabled={!status.over} onMove={setMoves} />}
      controls={
        <>
          <div className="wcc-actions">
            <button className="wc-btn" onClick={() => setOrientation(orientation === 'white' ? 'black' : 'white')}>
              <Icon name="flip" />{t('flipBoard')}
            </button>
            <button className="wc-btn" onClick={newGame}><Icon name="plus" />{t('newGame')}</button>
          </div>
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
          {showEval && analysis.failed && <EngineError onRetry={analysis.retry} />}
          {showEval && moves.length > 0 && (
            <div className="wcc-eval-feedback">
              <MoveCard san={moves[moves.length - 1]} reviewed={analysis.reviewed[moves.length - 1]} />
            </div>
          )}
          {status.over && <button className="wc-btn primary" onClick={() => setReviewing(true)}>{t('analyzeGame')}</button>}
        </>
      }
    />
  );
}
