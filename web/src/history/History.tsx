import { useEffect, useState } from 'react';
import { resultText } from '../online/state';
import { type PastGame, signed } from './games';
import Replay from './Replay';

type Props = { load: () => Promise<PastGame[]>; onBack: () => void };

export default function History({ load, onBack }: Props) {
  const [games, setGames] = useState<PastGame[] | 'error' | null>(null);
  const [open, setOpen] = useState<PastGame | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setGames(null);
    load().then(
      (list) => current && setGames(list),
      () => current && setGames('error'),
    );
    return () => void (current = false);
  }, [load, attempt]);

  if (open) return <Replay game={open} onBack={() => setOpen(null)} />;

  return (
    <section className="history">
      <button className="link" onClick={onBack}>← Về trang chủ</button>
      <h2>Lịch sử</h2>
      {games === null ? (
        <p>Đang tải…</p>
      ) : games === 'error' ? (
        <p className="notice">
          Không tải được lịch sử. <button onClick={() => setAttempt(attempt + 1)}>Thử lại</button>
        </p>
      ) : games.length === 0 ? (
        <p>Bạn chưa có ván online nào.</p>
      ) : (
        <ul>
          {games.map((game) => (
            <li key={game.id}>
              <button onClick={() => setOpen(game)}>
                <span>
                  <strong>{game.opponent}</strong>
                  <small>{new Date(game.finishedAt).toLocaleString('vi-VN')}</small>
                </span>
                <span>
                  {resultText(game.result, game.you)}
                  <small>{signed(game.delta)} → {game.rating}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
