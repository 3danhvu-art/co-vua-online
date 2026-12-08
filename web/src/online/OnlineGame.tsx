import { useEffect, useState } from 'react';
import { type Color, type RatingChange, replay } from 'shared';
import GameBoard from '../GameBoard';
import MoveList from '../MoveList';
import { formatClock, type OnlineState, resultText } from './state';
import type { useOnline } from './useOnline';

type Props = {
  game: NonNullable<OnlineState['game']>;
  connected: boolean;
  /** Có sau khi server lưu xong ván này. */
  ratingChange: RatingChange | null;
  actions: Pick<ReturnType<typeof useOnline>, 'move' | 'resign' | 'offerDraw' | 'declineDraw' | 'leaveGame' | 'search'>;
};

export default function OnlineGame({ game: { snapshot, you, at, optimistic }, connected, ratingChange, actions }: Props) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  const moves = optimistic ?? snapshot.moves;
  const turn = replay(snapshot.moves).turn();
  const { result, drawOffer } = snapshot;
  const running = !result && snapshot.moves.length >= 2;
  const myTurn = !result && !optimistic && turn === you;

  const player = (color: Color) => {
    const info = color === 'w' ? snapshot.white : snapshot.black;
    const left = snapshot.clock[color] - (running && turn === color ? Math.max(0, now - at) : 0);
    return (
      <div className={`player${!result && turn === color ? ' active' : ''}`}>
        <span>{info.name} ({info.rating})</span>
        <strong>{formatClock(left)}</strong>
      </div>
    );
  };

  const status = result ? resultText(result, you) : turn === you ? 'Đến lượt bạn' : 'Đợi đối thủ';

  return (
    <>
      <p className="status" role="status">{status}</p>
      {result && ratingChange && (
        <p>Điểm của bạn: {ratingChange.before} → <strong>{ratingChange.after}</strong></p>
      )}
      <div className="layout">
        <div className="board-column">
          {player(you === 'w' ? 'b' : 'w')}
          <GameBoard
            moves={moves}
            orientation={you === 'w' ? 'white' : 'black'}
            enabled={myTurn && connected}
            onMove={actions.move}
          />
          {player(you)}
        </div>
        <aside>
          {result ? (
            <div className="actions">
              <button onClick={actions.search}>Tìm trận mới</button>
              <button className="secondary" onClick={actions.leaveGame}>Về trang chủ</button>
            </div>
          ) : drawOffer && drawOffer !== you ? (
            <div className="actions">
              <span>Đối thủ xin hoà</span>
              <button onClick={actions.offerDraw}>Đồng ý</button>
              <button className="secondary" onClick={actions.declineDraw}>Từ chối</button>
            </div>
          ) : (
            <div className="actions">
              <button disabled={!connected || drawOffer === you} onClick={actions.offerDraw}>
                {drawOffer === you ? 'Đã xin hoà' : 'Xin hoà'}
              </button>
              <button
                className="secondary"
                disabled={!connected}
                onClick={() => window.confirm('Bạn chắc chắn đầu hàng?') && actions.resign()}
              >
                Đầu hàng
              </button>
            </div>
          )}
          <MoveList moves={moves} />
        </aside>
      </div>
    </>
  );
}
