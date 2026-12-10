import { useEffect, useRef, useState } from 'react';
import { getStatus, playMove, replay, statusText } from 'shared';
import { type Engine, LEVELS, loadStockfish } from '../bot/engine';
import { useMoveSfx, useOutcomeSfx } from '../audio/chessSfx';
import GameBoard from '../GameBoard';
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
    const uciMoves = replay(moves, drill.fen).history({ verbose: true }).map((m) => m.lan);
    const think = async () => {
      engine.current ??= createEngine();
      return engine.current.bestMove(uciMoves, LEVELS.elo2200, drill.fen);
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
  useOutcomeSfx(status.over ? { winner: status.winner } : null, playerSide, drillOutcomeSfx);

  const statusLabel = wonDrill
    ? `Hoàn thành mục tiêu sau ${playerMovesCount} nước!`
    : lostDrill
      ? status.reason === 'stalemate'
        ? 'Hòa hết nước đi (Stalemate)! Hãy thử lại.'
        : `Chưa đạt mục tiêu (${statusText(status)})`
      : botTurn
        ? 'Stockfish đang phòng thủ…'
        : `Lượt của bạn (${playerSide === 'w' ? 'Trắng' : 'Đen'})`;

  const mine = (index: number) => (index % 2 === 0) === (playerSide === 'w');
  let undoTo = moves.length - 1;
  while (undoTo >= 0 && !mine(undoTo)) undoTo--;

  return (
    <ClassicMatch
      title={`Thực chiến: ${drill.title}`}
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
            <Icon name="back" />Quay lại Khóa học
          </button>

          <p className="wc-hint">
            Mục tiêu: <strong>{drill.goal === 'win' ? 'Chiếu hết Stockfish' : 'Thủ hòa thành công'}</strong> ·
            Số nước: <strong>{playerMovesCount}</strong> (chuẩn ≤ {drill.targetMoves})
          </p>

          <p className="wccr-box playing">{drill.summary}</p>
          <p className="wccr-box hint">💡 {drill.tip}</p>

          {failed && (
            <p className="wccr-box wrong" role="alert">
              Không tải được Stockfish. Hãy bấm "Làm lại từ đầu".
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
              <Icon name="undo" />Đi lại
            </button>
            <button
              type="button"
              className="wc-btn primary"
              onClick={() => {
                setFailed(false);
                setMoves([]);
              }}
            >
              Làm lại từ đầu
            </button>
          </div>
        </div>
      }
    />
  );
}
