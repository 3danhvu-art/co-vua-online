import { useEffect, useRef, useState } from 'react';
import { type Color, type RatingChange, replay } from 'shared';
import { useClockLowSfx, useMoveSfx, useOutcomeSfx } from '../audio/chessSfx';
import { playSfx } from '../audio/soundManager';
import GameBoard from '../GameBoard';
import Review from '../analysis/Review';
import { useAnalysis } from '../analysis/useAnalysis';
import ClassicMatch from '../ui/ClassicMatch';
import { PixelDialog } from '../ui/components';
import { formatClock, type OnlineState, resultText } from './state';
import type { useOnline } from './useOnline';

type Props = {
  game: NonNullable<OnlineState['game']>;
  connected: boolean;
  onReconnect?: () => void;
  /** Có sau khi server lưu xong ván này. */
  ratingChange: RatingChange | null;
  actions: Pick<ReturnType<typeof useOnline>, 'move' | 'resign' | 'offerDraw' | 'declineDraw' | 'leaveGame' | 'search'>;
  /** Bật thì hỏi lại trước khi đầu hàng. */
  confirmResign: boolean;
  moveEffects?: boolean;
};

export default function OnlineGame({ game: { snapshot, you, at, optimistic }, connected, onReconnect, ratingChange, actions, confirmResign, moveEffects = false }: Props) {
  const [now, setNow] = useState(Date.now);
  const [asking, setAsking] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  const moves = optimistic ?? snapshot.moves;
  const turn = replay(snapshot.moves).turn();
  const { result, drawOffer } = snapshot;
  const finishedAnalysis = useAnalysis(snapshot.moves, moveEffects && !!result && snapshot.moves.length > 0 && !reviewing, { latestOnly: true });
  const running = !result && snapshot.moves.length >= 2;
  const myTurn = !result && !optimistic && turn === you;
  const myClockMs = snapshot.clock[you] - (running && turn === you ? Math.max(0, now - at) : 0);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!startedRef.current && !result && snapshot.moves.length === 0) {
      startedRef.current = true;
      playSfx('game-start');
    }
  }, [result, snapshot.moves.length]);

  useMoveSfx(moves, { perspectiveColor: you, skipOutcome: true, enabled: !result });
  useOutcomeSfx(result, you);
  useClockLowSfx(myClockMs, running && turn === you);

  const player = (color: Color) => {
    const info = color === 'w' ? snapshot.white : snapshot.black;
    const left = snapshot.clock[color] - (running && turn === color ? Math.max(0, now - at) : 0);
    return (
      <div className={`wcc-player${!result && turn === color ? ' active' : ''}`}>
        <span><img className="px" src={`/art/pieces/${color}k.png`} alt="" width={32} height={32} /> <b>{info.name}</b> ({info.rating})</span>
        <strong>{formatClock(left)}</strong>
      </div>
    );
  };

  const orientation = you === 'w' ? 'white' : 'black';
  const status = result ? resultText(result, you)
    : !connected ? (onReconnect ? 'Mất kết nối' : 'Mất kết nối · Đang kết nối lại…')
      : optimistic ? 'Đang gửi nước đi…'
        : turn === you ? 'Đến lượt bạn' : 'Đợi đối thủ';

  if (result && reviewing) {
    return (
      <Review moves={snapshot.moves} orientation={orientation} onBack={() => setReviewing(false)} />
    );
  }

  return (
    <>
      <ClassicMatch
        title="Cổ điển online"
        status={status}
        tone={result ? 'over' : !connected || !myTurn ? 'waiting' : undefined}
        moves={moves}
        opponent={player(you === 'w' ? 'b' : 'w')}
        player={player(you)}
        board={
          <GameBoard
            moves={result ? snapshot.moves : moves}
            orientation={orientation}
            enabled={myTurn && connected}
            onMove={actions.move}
            celebrateLastMove={!!result && moveEffects && finishedAnalysis.reviewed.at(-1)?.kind === 'brilliant'}
          />
        }
        controls={
          <>
            {!connected && onReconnect && <button className="wc-btn" onClick={onReconnect}>Kết nối lại</button>}
            {result ? (
              <>
                {ratingChange && <p>Điểm của bạn: {ratingChange.before} → <strong>{ratingChange.after}</strong></p>}
                {snapshot.moves.length > 0 && (
                  <button className="wc-btn primary" onClick={() => setReviewing(true)}>Xem lại ván</button>
                )}
                <div className="wcc-actions">
                  <button className="wc-btn" disabled={!connected} onClick={actions.search}>Tìm trận mới</button>
                  <button className="wc-btn" onClick={actions.leaveGame}>Về menu</button>
                </div>
              </>
            ) : drawOffer && drawOffer !== you ? (
              <>
                <p>Đối thủ xin hoà</p>
                <div className="wcc-actions">
                  <button className="wc-btn primary" disabled={!connected} onClick={actions.offerDraw}>Đồng ý</button>
                  <button className="wc-btn" disabled={!connected} onClick={actions.declineDraw}>Từ chối</button>
                </div>
              </>
            ) : (
              <div className="wcc-actions">
                <button className="wc-btn" disabled={!connected || drawOffer === you} onClick={actions.offerDraw}>
                  {drawOffer === you ? 'Đã xin hoà' : 'Xin hoà'}
                </button>
                <button className="wc-btn danger" disabled={!connected} onClick={() => (confirmResign ? setAsking(true) : actions.resign())}>
                  Đầu hàng
                </button>
              </div>
            )}
          </>
        }
      />
      <PixelDialog
        open={asking && !result}
        title="Đầu hàng?"
        tone="danger"
        onClose={() => setAsking(false)}
        actions={
          <>
            <button className="wc-btn" onClick={() => setAsking(false)} data-autofocus>Chơi tiếp</button>
            <button
              className="wc-btn danger"
              disabled={!connected}
              onClick={() => {
                setAsking(false);
                actions.resign();
              }}
            >
              Đầu hàng
            </button>
          </>
        }
      />
    </>
  );
}
