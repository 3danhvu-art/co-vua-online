import type { MessageKey } from './i18n/messages/vi';
import { useLocale } from './i18n/LocaleProvider';
import type { SupabaseClient } from '@supabase/supabase-js';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router';
import AnalysisBoard from './analysis/AnalysisBoard';
import RequireAuth from './app/RequireAuth';
import { submitAuth } from './app/auth';
import { installUiClickSfx } from './audio/soundManager';
import { MotionPreferenceContext, useSettings } from './app/settings';
import Shell from './app/Shell';
import SignedIn, { type SignedInView } from './app/SignedIn';
import { useAccount } from './app/useAccount';
import BotGame from './bot/BotGame';
import CoursePage from './courses/CoursePage';
import BoardEditor from './editor/BoardEditor';
import EventsPage from './events/EventsPage';
import GuidePage from './guide/GuidePage';
import LegalPage from './legal/LegalPage';
import { resetAccountTour, resetWeirdTours } from './guide/tourState';
import History from './history/History';
import { serverUrl, supabase } from './lib/supabase';
import { syncLearningProgressOnLogin } from './lib/supabaseProgress';
import LocalGame from './game/LocalGame';
import { useOnline } from './online/useOnline';
import PuzzleGame from './puzzles/PuzzleGame';
import ShopPage from './shop/ShopPage';
import SkinPicker from './shop/SkinPicker';
import { WalletProvider } from './shop/WalletContext';
import FriendsPage from './social/FriendsPage';
import { SocialProvider } from './social/SocialContext';
import { IconStyleContext } from './ui/GameIcon';
import { useSkin } from './ui/SkinProvider';
import { GuestLobby, Landing, Login, SettingsPage, type AuthSubmit } from './ui/pages';
import { BotModeSwitch, botMode, botModeHref, LearnHub, TwoPlayerHub } from './ui/PlayHubs';
import SetupPage from './ui/SetupPage';
import { useTheme } from './ui/theme';
import WeirdBot from './weird/WeirdBot';
import WeirdLocal from './weird/WeirdLocal';


/** Đường cũ (/coach, /weird-bot) dẫn về /bot với đúng chế độ, giữ ?fen= nếu có. */
function LegacyBotRedirect({ mode }: { mode: 'coach' | 'weird' }) {
  const [params] = useSearchParams();
  return <Navigate to={botModeHref(mode, params.get('fen'))} replace />;
}

function AnalysisRoute() {
  const [params] = useSearchParams();
  return <AnalysisBoard initialFen={params.get('fen') ?? undefined} />;
}

type Props = { client?: SupabaseClient | null; online?: typeof useOnline };

export default function App({ client = supabase, online = useOnline }: Props) {
  const { t } = useLocale();
  const location = useLocation();
  const navigate = useNavigate();
  const { choice, theme, choose, toggle } = useTheme();
  const { pieceSrc, setSkin } = useSkin();
  const [settings, setSettings] = useSettings();
  const account = useAccount(client);
  const { session, profile } = account;
  const userId = session?.user.id ?? null;

  useEffect(() => installUiClickSfx(), []);

  // Khách luôn dùng bàn mặc định; skin là của tài khoản.
  useEffect(() => {
    if (session === null) setSkin('default');
  }, [session, setSkin]);

  useEffect(() => {
    if (!client || !userId) return;
    const sync = new AbortController();
    void syncLearningProgressOnLogin(userId, { client, signal: sync.signal }).catch(() => {
      // Chưa áp dụng migration hoặc ngoại tuyến: vẫn giữ tiến độ ở localStorage.
    });
    return () => sync.abort();
  }, [client, userId]);
  const [busy, setBusy] = useState(false);
  const authPendingRef = useRef(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [notice, setNotice] = useState<MessageKey | null>(null);
  const [signOutError, setSignOutError] = useState<MessageKey | null>(null);

  useEffect(() => {
    if (location.pathname !== '/login') {
      setError(null);
      setNotice(null);
    }
    setSignOutError(null);
  }, [location.pathname]);

  async function onSubmit(data: AuthSubmit) {
    if (!client || authPendingRef.current) return;
    authPendingRef.current = true;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const result = await submitAuth(client.auth, data);
      setError(result.error);
      setNotice(result.notice);
    } finally {
      authPendingRef.current = false;
      setBusy(false);
    }
  }

  const chrome = { theme, onToggleTheme: toggle };
  const from = (location.state as { from?: string } | null)?.from ?? '/menu';
  const authMode = new URLSearchParams(location.search).get('mode') === 'signup' ? 'signup' : 'signin';
  const route = (element: ReactNode) => (
    <div className="wc-route" key={location.pathname}>{element}</div>
  );

  async function onSignOut() {
    setSignOutError(null);
    const { error: failed } = await account.signOut();
    if (failed) setSignOutError("signOutFailed");
    else navigate('/');
  }

  /** signed = null khi chưa đăng nhập (hoặc chưa biết). */
  const routes = (signed: SignedInView | null) => {
    const back = signed ? '/menu' : '/';
    const guarded = (element: (view: SignedInView) => ReactNode) =>
      signed ? route(signed.page(element(signed))) : <RequireAuth session={session}>{null}</RequireAuth>;
    const accountPage = (element: ReactNode, backTo = '/menu') => guarded(() => <Shell {...chrome} back={backTo}>{element}</Shell>);
    const classic = (element: ReactNode, backTo?: string) => route(
      <Shell {...chrome} back={backTo ?? (signed ? '/menu' : '/guest')}>
        {session === undefined ? <p className="wc-hint" role="status">{t('loading')}</p> : element}
      </Shell>,
    );

    /** /bot gộp Chơi với máy, Đấu cùng HLV và Bot Weird; chế độ nằm ở ?mode=. Khách chỉ chơi Cổ điển. */
    const botPage = (view: SignedInView | null) => {
      const params = new URLSearchParams(location.search);
      const mode = botMode(params.get('mode'));
      const fen = params.get('fen');
      const header = <BotModeSwitch current={mode} guest={!view} fen={fen} />;
      if (mode === 'weird') return accountPage(<WeirdBot header={header} />);
      if (mode === 'coach') {
        return accountPage(
          <BotGame key="coach" initialCoach="full" initialFen={fen ?? undefined} moveEffects={settings.moveEffects} header={header} />,
        );
      }
      return classic(
        <BotGame key="classic" initialFen={fen ?? undefined} moveEffects={settings.moveEffects} guest={!view} header={header} />,
      );
    };

    return (
      <Routes location={location}>
        <Route
          path="/"
          element={signed ? <Navigate to={from} replace /> : route(<Landing {...chrome} pieceSrc={pieceSrc} />)}
        />
        <Route
          path="/login"
          element={
            signed ? (
              <Navigate to={from} replace />
            ) : (
              route(
                <Login
                  key={authMode}
                  {...chrome}
                  pieceSrc={pieceSrc}
                  initialMode={authMode}
                  onSubmit={(data) => void onSubmit(data)}
                  error={client ? (error && t(error)) : t('serverUnavailable')}
                  notice={notice && t(notice)}
                  accessHint={from === '/weird' || from === '/local/weird' || from.includes('mode=weird') ? t('guest.weirdAccountOnly') : undefined}
                  busy={busy}
                />,
              )
            )
          }
        />
        <Route
          path="/settings"
          element={route(
            <>
              {signed?.unfinished && (
                <p className="wc-hint" role="status">{t('finishGameBeforeSignOut')}</p>
              )}
              {signOutError && <p className="wc-error" role="alert">{t(signOutError)}</p>}
            <SettingsPage
              {...chrome}
              themeChoice={choice}
              onTheme={choose}
              settings={settings}
              onChange={setSettings}
              backTo={signed?.unfinished ? '/play' : back}
              name={signed ? (profile?.name ?? '') : undefined}
              onSignOut={signed && !signed.unfinished ? () => void onSignOut() : undefined}
              skinPicker={signed ? <SkinPicker /> : undefined}
              onReplayAccountTour={signed && userId && !signed.unfinished ? () => {
                resetAccountTour(userId);
                navigate('/menu');
              } : undefined}
              onResetWeirdTour={signed ? () => resetWeirdTours() : undefined}
              look={signed && profile ? { avatar: profile.avatar, frame: profile.frame, nameChangedAt: profile.nameChangedAt } : undefined}
              profileActions={signed && profile ? { onSaveLook: account.updateLook, onRename: account.rename, loadEventFrames: account.eventFrames } : undefined}
            />
            </>,
          )}
        />
        <Route path="/guest" element={signed ? <Navigate to="/menu" replace /> : route(
          <Shell {...chrome} back="/"><GuestLobby pieceSrc={pieceSrc} /></Shell>,
        )} />
        <Route path="/local" element={classic(<TwoPlayerHub guest={!signed} />)} />
        <Route path="/local/classic" element={classic(<LocalGame moveEffects={settings.moveEffects} guest={!signed} />, '/local')} />
        <Route path="/local/weird" element={accountPage(<WeirdLocal />, '/local')} />
        <Route path="/bot" element={botPage(signed)} />
        <Route path="/weird" element={<Navigate to="/local/weird" replace />} />
        <Route path="/weird-bot" element={<LegacyBotRedirect mode="weird" />} />
        <Route path="/setup" element={accountPage(<SetupPage />)} />
        <Route path="/coach" element={<LegacyBotRedirect mode="coach" />} />
        <Route path="/learn" element={accountPage(<LearnHub />)} />
        <Route path="/puzzles" element={accountPage(<PuzzleGame userId={userId} client={client} />, '/learn')} />
        <Route path="/courses" element={accountPage(<CoursePage userId={userId} client={client} />, '/learn')} />
        <Route path="/analysis" element={accountPage(<AnalysisRoute />)} />
        <Route path="/editor" element={accountPage(<BoardEditor />)} />
        <Route path="/guide" element={route(<Shell {...chrome} back={back}><GuidePage /></Shell>)} />
        <Route path="/terms" element={route(<Shell {...chrome} back={back}><LegalPage /></Shell>)} />
        <Route path="/legal" element={<Navigate to="/terms" replace />} />
        <Route path="/events" element={route(<Shell {...chrome} back={back}><EventsPage eventClient={client} eventUserId={session === undefined ? undefined : userId} /></Shell>)} />
        <Route path="/events/:eventId" element={route(<Shell {...chrome} back="/events"><EventsPage eventClient={client} eventUserId={session === undefined ? undefined : userId} /></Shell>)} />
        <Route path="/shop" element={accountPage(<ShopPage />)} />
        <Route path="/friends" element={accountPage(<FriendsPage />)} />
        <Route path="/menu" element={guarded((view) => view.menu)} />
        <Route path="/play" element={guarded((view) => view.play)} />
        <Route
          path="/history"
          element={guarded(() => (
            <Shell {...chrome} back="/menu">
              <History load={account.loadHistory} onBack={() => navigate('/menu')} />
            </Shell>
          ))}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  };

  return (
    <IconStyleContext.Provider value={settings.iconStyle}>
      <MotionPreferenceContext.Provider value={settings.motion}>
      <WalletProvider client={client} userId={userId}>
      <SocialProvider client={client} userId={userId}>
      {session ? (
        <SignedIn
          key={session.user.id}
          userId={session.user.id}
          online={online}
          serverUrl={serverUrl}
          getToken={account.getToken}
          profile={profile}
          profileFailed={account.profileFailed}
          onRetryProfile={account.retryProfile}
          onRating={account.setRating}
          {...chrome}
          confirmResign={settings.confirmResign}
          moveEffects={settings.moveEffects}
        >
          {routes}
        </SignedIn>
      ) : routes(null)}
      </SocialProvider>
      </WalletProvider>
      </MotionPreferenceContext.Provider>
    </IconStyleContext.Provider>
  );
}
