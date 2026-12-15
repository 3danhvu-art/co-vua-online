import { useLocale } from '../i18n/LocaleProvider';
import { chessStatus } from '../i18n/chessStatus';
import { useEffect, useRef, useState } from 'react';
import { getStatus, playMove, replay } from 'shared';
import { type Engine, LEVELS, loadStockfish } from '../bot/engine';
import { capBotGoCommand, tacticalBudgetMs } from '../bot/timeControl';
import { useMoveSfx, useOutcomeSfx } from '../audio/chessSfx';
import GameBoard from '../game/GameBoard';
import ClassicMatch from '../ui/ClassicMatch';
import { Icon } from '../ui/components';
import type { EndgameDrillItem } from './endgameDrills';

const THINK_MS = 350;

type Props = {
  drill: EndgameDrillItem;
  createEngine?: () => Engine;
  onBack: () => void;
};

export default function EndgameDrill({ drill, createEngine = loadStockfish, onBack }: Props) {
  const { t } = useLocale();
  const engine = useRef<Engine | null>(null);
  const [drillState, setDrillState] = useState<{ ownerId: string; moves: string[]; failed: boolean }>(() => ({
    ownerId: drill.id,
    moves: [],
    failed: false,
  }));
  const active =
    drillState.ownerId === drill.id
      ? drillState
      : { ownerId: drill.id, moves: [] as string[], failed: false };
  const { moves, failed } = active;
  const setMoves = (nextMoves: string[]) =>
    setDrillState({ ownerId: drill.id, moves: nextMoves, failed: false });
  const setFailed = (nextFailed: boolean) =>
    setDrillState((prev) => ({
      ownerId: drill.id,
      moves: prev.ownerId === drill.id ? prev.moves : [],
      failed: nextFailed,
    }));

  useEffect(() => {
    setDrillState({ ownerId: drill.id, moves: [], failed: false });
  }, [drill.id]);

  useEffect(
    () => () => {
      engine.current?.close();
      engine.current = null;
    },
    [],
  );

  const playerSide = replay([], drill.fen).turn();
  const orientation = playerSide === 'w' ? 'white' : 'black';
  const status = getStatus(moves, drill.fen);
  const botTurn = !status.over && status.turn !== playerSide;
  const playerMovesCount = Math.ceil(moves.length / 2);

  useEffect(() => {
    if (!botTurn) return;
    let alive = true;
    const chess = replay(moves, drill.fen);
    const uciMoves = chess.history({ verbose: true }).map((m) => m.lan);
    const budgetMs = tacticalBudgetMs(chess.moves({ verbose: true }), chess.inCheck());
    const go = capBotGoCommand(LEVELS.elo2200.go, null, budgetMs);
    const think = async () => {
      engine.current ??= createEngine();
      return engine.current.bestMove(uciMoves, LEVELS.elo2200, drill.fen, undefined, go);
    };
    const pause = new Promise((done) => setTimeout(done, THINK_MS));
    Promise.all([think(), pause]).then(
      ([move]) => {
        if (!alive) return;
        const next = playMove(moves, move.from, move.to, move.promotion, drill.fen);
        if (next) setMoves(next);
        else setFailed(true);
      },
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
      engine.current?.stop();
    };
  }, [moves.join(' '), botTurn, drill.fen]);

  const wonDrill =
    status.over &&
    ((drill.goal === 'win' && status.winner === playerSide) ||
      (drill.goal === 'draw' && status.winner === null));

  const lostDrill = status.over && !wonDrill;
  const drillOutcomeSfx = status.over
    ? wonDrill
      ? 'game-win'
      : status.winner === null
        ? 'game-draw'
        : 'game-lose'
    : undefined;

  useMoveSfx(moves, { fen: drill.fen, perspectiveColor: playerSide, enabled: !status.over });
  useOutcomeSfx(status.over ? status : null, playerSide, drillOutcomeSfx);

  const statusLabel = wonDrill
    ? t('endgameDrill.goalReachedIn0Moves', playerMovesCount)
    : lostDrill
      ? status.reason === 'stalemate'
        ? t('endgameDrill.stalemateTryAgain')
        : t('endgameDrill.goalMissed0', chessStatus(status, t))
      : botTurn
        ? t('endgameDrill.stockfishIsDefending')
        : t('endgameDrill.yourTurn0', playerSide === 'w' ? t('white') : t('black'));

  // The user's move starts each pair, even in drills where Black moves first.
  const undoTo = moves.length - (moves.length % 2 === 0 ? 2 : 1);

  return (
    <ClassicMatch
      controlsTitle={t('lessonTab')}
      title={t('endgameDrill.practice0', t(drill.title))}
      status={statusLabel}
      tone={wonDrill ? 'over' : lostDrill ? 'check' : botTurn ? 'waiting' : undefined}
      moves={moves}
      board={
        <GameBoard
          key={drill.id}
          fen={drill.fen}
          moves={moves}
          orientation={orientation}
          enabled={!status.over && !botTurn}
          onMove={setMoves}
        />
      }
      controls={
        <div className="wccr-lesson-panel">
          <button type="button" className="wc-btn" onClick={onBack}>
            <Icon name="back" />{t('endgameDrill.backToCourses')}
          </button>

          <p className="wc-hint">
            {t('endgameDrill.goal')} <strong>{drill.goal === 'win' ? t('endgameDrill.checkmateStockfish') : t('endgameDrill.holdADraw')}</strong> {t('endgameDrill.moves')} <strong>{playerMovesCount}</strong> {t('endgameDrill.targetCount', drill.targetMoves)}
          </p>

          <p className="wccr-box playing">{t(drill.summary)}</p>
          <p className="wccr-box hint">💡 {t(drill.tip)}</p>

          {failed && (
            <p className="wccr-box wrong" role="alert">
              {t('endgameDrill.stockfishCouldNotLoadSelect')}
            </p>
          )}

          <div className="wcc-actions">
            <button
              type="button"
              className="wc-btn"
              disabled={undoTo < 0}
              onClick={() => {
                setFailed(false);
                setMoves(moves.slice(0, undoTo));
              }}
            >
              <Icon name="undo" />{t('undo')}
            </button>
            <button
              type="button"
              className="wc-btn primary"
              onClick={() => {
                setFailed(false);
                setMoves([]);
              }}
            >
              {t('coursePage.restart')}
            </button>
          </div>
        </div>
      }
    />
  );
}
