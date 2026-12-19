import { LoadingStatus } from '../ui/Loading';
import { useLocale } from '../i18n/LocaleProvider';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import OnlineGame from '../online/OnlineGame';
import AccountOnboarding from '../guide/AccountOnboarding';
import { resetAccountTour } from '../guide/tourState';
import type { useOnline } from '../online/useOnline';
import { useRoomInviteCleanup } from '../social/roomInvites';
import { useWallet } from '../shop/WalletContext';
import type { GameWpoint } from '../shop/wpoint';
import { Menu } from '../ui/pages';
import type { Theme } from '../ui/theme';
import Shell from './Shell';
import type { Profile } from './useAccount';

/** Những gì cây route cần khi đã đăng nhập. */
export type SignedInView = {
  menu: ReactNode;
  play: ReactNode;
  /** Đang có ván chưa xong: không được đăng xuất. */
  unfinished: boolean;
  /** Bọc trang cần đăng nhập: hiện thông báo khi phiên bị tab khác thay. */
  page: (element: ReactNode) => ReactNode;
};

type Props = {
  userId: string;
  online: typeof useOnline;
  serverUrl: string;
  getToken: () => Promise<string>;
  profile: Profile | null;
  profileFailed: boolean;
  onRetryProfile: () => void;
  onRating: (rating: number) => void;
  theme: Theme;
  onToggleTheme: () => void;
  confirmResign: boolean;
  moveEffects?: boolean;
  children: (view: SignedInView) => ReactNode;
};

/** Render với key = userId để mỗi tài khoản có một kết nối riêng. */
export default function SignedIn({ userId, online: useOnlineHook, serverUrl, getToken, profile, profileFailed, onRetryProfile, onRating, theme, onToggleTheme, confirmResign, moveEffects, children }: Props) {
  const { t } = useLocale();
  const online = useOnlineHook(serverUrl, getToken);
  const { connection, ready, searching, searchMode, room, roomError, game, notice, rating } = online.state;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const path = useRef(pathname);
  path.current = pathname;
  useRoomInviteCleanup(room?.code ?? null);

  // Mỗi lần bắt đầu tìm trận thì đếm lại từ 0.
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    if (!searching) {
      setSeconds(null);
      return;
    }
    setSeconds(0);
    const timer = setInterval(() => setSeconds((value) => (value ?? 0) + 1), 1000);
    return () => clearInterval(timer);
  }, [searching]);

  useEffect(() => {
    if (rating) onRating(rating.after);
  }, [rating, onRating]);

  // Server đọc tên, avatar và khung lúc kết nối. Đổi xong thì nối lại (khi đang rảnh) để trận sau
  // đối thủ thấy bản mới; đang chờ phòng, tìm trận hay đang chơi thì đợi xong mới nối lại.
  const look = profile ? `${profile.name}|${profile.avatar ?? ''}|${profile.frame ?? ''}` : null;
  const sentLook = useRef(look);
  const reconnect = online.reconnect;
  const idle = !game && !searching && !room;
  useEffect(() => {
    if (look === null) return;
    if (sentLook.current === null) {
      sentLook.current = look;
      return;
    }
    if (look === sentLook.current || !idle || connection !== 'online') return;
    sentLook.current = look;
    reconnect();
  }, [look, idle, connection, reconnect]);

  // Ván rank xong: server đã cộng Wpoint cùng lúc ghi ván, nên tải lại số dư và xem ván này được bao nhiêu.
  const wallet = useWallet();
  const [wpoint, setWpoint] = useState<{ gameId: string; value: GameWpoint } | null>(null);
  const ratedGame = rating?.gameId;
  const refreshWallet = wallet?.refresh;
  const gameWpoint = wallet?.gameWpoint;
  useEffect(() => {
    if (!ratedGame || !refreshWallet || !gameWpoint) return;
    let current = true;
    refreshWallet();
    void gameWpoint(ratedGame).then((value) => current && setWpoint({ gameId: ratedGame, value }), () => {});
    return () => void (current = false);
  }, [ratedGame, refreshWallet, gameWpoint]);

  const gameId = game?.snapshot.id;
  // Chỉ chuyển khi có ván mới; navigate đổi mỗi lần đổi trang nên không dựa vào deps.
  const seenGame = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (gameId === seenGame.current) return;
    seenGame.current = gameId;
    if (gameId && path.current !== '/play') navigate('/play');
  }, [gameId, navigate]);

  const chrome = { theme, onToggleTheme };
  const connected = connection === 'online';
  // Ván chưa xong: giữ người chơi ở /play, không cho về menu (bấm tìm trận ở menu sẽ bỏ ván đang chạy).
  const unfinished = !!game && !game.snapshot.result;

  // Chưa biết có ván đang chạy hay không (vừa tải lại trang): chờ thay vì đẩy về menu.
  const waiting = !game && !ready && connection !== 'failed' && connection !== 'replaced';

  const view: SignedInView = {
    unfinished,
    menu: unfinished ? (
      <Navigate to="/play" replace />
    ) : profile ? (
      <>
        <Menu
          {...chrome}
          profile={{ name: profile.name, avatar: profile.avatar, frame: profile.frame, ratingWeird: null, ratingClassic: profile.rating }}
          searching={searching ? (seconds ?? 0) : null}
          searchingMode={searchMode}
          onSearch={online.search}
          onCancel={online.cancel}
          room={room}
          roomError={roomError}
          onCreateRoom={online.createRoom}
          onJoinRoom={online.joinRoom}
          onCancelRoom={online.cancelRoom}
          connected={connected}
          onRetry={connection === 'failed' ? online.reconnect : undefined}
          notice={notice && t(notice)}
          onReplayOnboarding={() => resetAccountTour(userId)}
        />
        <AccountOnboarding userId={userId} name={profile.name} />
      </>
    ) : profileFailed ? (
      <Shell {...chrome}>
        <p className="wc-error" role="alert">
          {t('couldNotLoadYourProfile')} <button className="wc-btn" onClick={onRetryProfile}>{t('tryAgain')}</button>
        </p>
      </Shell>
    ) : (
      <Shell {...chrome}><LoadingStatus label={t('loadingProfile')} /></Shell>
    ),
    play: game ? (
      <Shell {...chrome} back={unfinished ? undefined : '/menu'}>
        <OnlineGame
          key={game.snapshot.id}
          game={game}
          connected={connected}
          onReconnect={connection === 'failed' ? online.reconnect : undefined}
          ratingChange={rating?.gameId === game.snapshot.id ? rating : null}
          wpoint={wpoint?.gameId === game.snapshot.id ? wpoint.value : null}
          actions={online}
          confirmResign={confirmResign}
          moveEffects={moveEffects}
        />
      </Shell>
    ) : waiting ? (
      <Shell {...chrome}><LoadingStatus board label={t('connecting')} /></Shell>
    ) : (
      <Navigate to="/menu" replace />
    ),
    page: (element) =>
      connection === 'replaced' ? (
        <Shell {...chrome}><p className="notice" role="alert">{t('sessionReplaced')}</p></Shell>
      ) : (
        element
      ),
  };

  return <>{children(view)}</>;
}
