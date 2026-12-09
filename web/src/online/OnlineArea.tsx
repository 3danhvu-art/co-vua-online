import { useEffect, useState } from 'react';
import OnlineGame from './OnlineGame';
import { useOnline } from './useOnline';

type Props = {
  serverUrl: string;
  getToken: () => Promise<string>;
  profile: { name: string; rating: number } | null;
  onLocal: () => void;
  onBot: () => void;
  onWeird: () => void;
  onHistory: () => void;
  onRating: (rating: number) => void;
  onSignOut: () => void;
  online?: typeof useOnline;
};

export default function OnlineArea({ serverUrl, getToken, profile, onLocal, onBot, onWeird, onHistory, onRating, onSignOut, online: useOnlineHook = useOnline }: Props) {
  const online = useOnlineHook(serverUrl, getToken);
  const { connection, searching, game, notice, rating } = online.state;

  useEffect(() => {
    if (rating) onRating(rating.after);
  }, [rating, onRating]);

  if (connection === 'replaced') {
    return <p className="notice">Bạn đã mở game ở tab hoặc thiết bị khác. Tải lại trang để chơi tại đây.</p>;
  }

  const banner =
    connection === 'connecting' ? (
      <p className="notice">Đang kết nối máy chủ…</p>
    ) : connection === 'failed' ? (
      <p className="notice">
        Máy chủ từ chối kết nối. <button onClick={online.reconnect}>Thử lại</button>
      </p>
    ) : null;

  if (game) {
    return (
      <>
        {banner}
        <OnlineGame
          key={game.snapshot.id}
          game={game}
          connected={connection === 'online'}
          ratingChange={rating?.gameId === game.snapshot.id ? rating : null}
          actions={online}
        />
      </>
    );
  }

  return (
    <section className="home">
      {banner}
      {notice && <p className="notice">{notice}</p>}
      <p className="status">{profile ? `${profile.name} · ${profile.rating} điểm` : 'Đang tải hồ sơ…'}</p>
      {searching ? (
        <>
          <Waiting />
          <button className="secondary" onClick={online.cancel}>Huỷ tìm trận</button>
        </>
      ) : (
        <>
          <button disabled={connection !== 'online'} onClick={online.search}>Tìm trận</button>
          <button onClick={onBot}>Chơi với máy</button>
          <button onClick={onLocal}>Chơi 2 người chung máy</button>
          <button onClick={onWeird}>Chơi Weird (thử)</button>
          <button onClick={onHistory}>Lịch sử</button>
          <button className="secondary" onClick={onSignOut}>Đăng xuất</button>
        </>
      )}
    </section>
  );
}

function Waiting() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return <p role="status">Đang tìm đối thủ… {seconds} giây</p>;
}
