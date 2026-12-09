import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import OnlineGame from '../online/OnlineGame';
import type { useOnline } from '../online/useOnline';
import { Menu } from '../ui/pages';
import type { Theme } from '../ui/theme';
import Shell from './Shell';
import type { Profile } from './useAccount';

const REPLACED = 'Bạn đã mở game ở tab hoặc thiết bị khác. Tải lại trang để chơi tại đây.';

/** Những gì cây route cần khi đã đăng nhập. */
export type SignedInView = {
  menu: ReactNode;
  play: ReactNode;
  /** Bọc trang cần đăng nhập: hiện thông báo khi phiên bị tab khác thay. */
  page: (element: ReactNode) => ReactNode;
};

type Props = {
  online: typeof useOnline;
  serverUrl: string;
  getToken: () => Promise<string>;
  profile: Profile | null;
  onRating: (rating: number) => void;
  theme: Theme;
  onToggleTheme: () => void;
  confirmResign: boolean;
  children: (view: SignedInView) => ReactNode;
};

/** Render với key = userId để mỗi tài khoản có một kết nối riêng. */
export default function SignedIn({ online: useOnlineHook, serverUrl, getToken, profile, onRating, theme, onToggleTheme, confirmResign, children }: Props) {
  const online = useOnlineHook(serverUrl, getToken);
  const { connection, searching, game, notice, rating } = online.state;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const path = useRef(pathname);
  path.current = pathname;

  // Mỗi lần bấm tìm trận thì đếm lại từ 0.
  const [searchRun, setSearchRun] = useState(0);
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    if (!searching) {
      setSeconds(null);
      return;
    }
    setSeconds(0);
    const timer = setInterval(() => setSeconds((value) => (value ?? 0) + 1), 1000);
    return () => clearInterval(timer);
  }, [searching, searchRun]);

  useEffect(() => {
    if (rating) onRating(rating.after);
  }, [rating, onRating]);

  const gameId = game?.snapshot.id;
  useEffect(() => {
    if (gameId && path.current !== '/play') navigate('/play');
  }, [gameId, navigate]);

  const chrome = { theme, onToggleTheme };
  const connected = connection === 'online';

  const view: SignedInView = {
    menu: profile ? (
      <Menu
        {...chrome}
        profile={{ name: profile.name, ratingWeird: null, ratingClassic: profile.rating }}
        searching={seconds}
        onSearch={() => {
          setSearchRun((n) => n + 1);
          online.search();
        }}
        onCancel={online.cancel}
        connected={connected}
        onRetry={connection === 'failed' ? online.reconnect : undefined}
        notice={notice}
      />
    ) : (
      <Shell {...chrome}><p role="status">Đang tải hồ sơ…</p></Shell>
    ),
    play: game ? (
      <Shell {...chrome} back="/menu">
        <OnlineGame
          key={game.snapshot.id}
          game={game}
          connected={connected}
          ratingChange={rating?.gameId === game.snapshot.id ? rating : null}
          actions={online}
          confirmResign={confirmResign}
        />
      </Shell>
    ) : (
      <Navigate to="/menu" replace />
    ),
    page: (element) =>
      connection === 'replaced' ? (
        <Shell {...chrome}><p className="notice" role="alert">{REPLACED}</p></Shell>
      ) : (
        element
      ),
  };

  return <>{children(view)}</>;
}
