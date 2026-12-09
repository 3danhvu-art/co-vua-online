import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import RequireAuth from './app/RequireAuth';
import { submitAuth } from './app/auth';
import { useSettings } from './app/settings';
import Shell from './app/Shell';
import BotGame from './bot/BotGame';
import { loadHistory } from './history/games';
import History from './history/History';
import { serverUrl, supabase } from './lib/supabase';
import LocalGame from './LocalGame';
import OnlineArea from './online/OnlineArea';
import { useOnline } from './online/useOnline';
import { Landing, Login, SettingsPage, type AuthSubmit } from './ui/pages';
import { useTheme } from './ui/theme';
import WeirdLocal from './weird/WeirdLocal';
import { pieceSrc } from './weird/WeirdBoard';

const NO_SERVER = 'Chưa cấu hình máy chủ, chỉ chơi được chung máy và với máy.';

type Props = { client?: SupabaseClient | null; online?: typeof useOnline };

export default function App({ client = supabase, online = useOnline }: Props) {
  const location = useLocation();
  const navigate = useNavigate();
  const { choice, theme, choose, toggle } = useTheme();
  const [settings, setSettings] = useSettings();
  const [session, setSession] = useState<Session | null | undefined>(client ? undefined : null);
  const [profile, setProfile] = useState<{ name: string; rating: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const userId = session?.user.id;

  useEffect(() => {
    if (!client) {
      setSession(null);
      return;
    }
    const { data } = client.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, [client]);

  useEffect(() => {
    if (location.pathname !== '/login') {
      setError(null);
      setNotice(null);
    }
  }, [location.pathname]);

  useEffect(() => {
    setProfile(null);
    if (!client || !userId) return;
    void client
      .from('profiles')
      .select('display_name, rating')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => data && setProfile({ name: data.display_name, rating: data.rating }));
  }, [client, userId]);

  const getToken = useCallback(
    async () => (await client?.auth.getSession())?.data.session?.access_token ?? '',
    [client],
  );
  const load = useCallback(() => (client ? loadHistory(client, userId ?? '') : Promise.resolve([])), [client, userId]);
  const onRating = useCallback((rating: number) => setProfile((old) => old && { ...old, rating }), []);

  async function onSubmit(data: AuthSubmit) {
    if (!client) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    const result = await submitAuth(client.auth, data);
    setError(result.error);
    setNotice(result.notice);
    setBusy(false);
  }

  const chrome = { theme, onToggleTheme: toggle };
  const signedIn = !!session;
  const back = signedIn ? '/menu' : '/';
  const from = (location.state as { from?: string } | null)?.from ?? '/menu';
  const route = (element: React.ReactNode) => (
    <div className="wc-route" key={location.pathname}>{element}</div>
  );
  const offline = (element: React.ReactNode) =>
    route(<Shell {...chrome} back={back}>{element}</Shell>);

  return (
    <Routes location={location}>
      <Route
        path="/"
        element={signedIn ? <Navigate to={from} replace /> : route(<Landing {...chrome} pieceSrc={pieceSrc} />)}
      />
      <Route
        path="/login"
        element={
          signedIn ? (
            <Navigate to={from} replace />
          ) : (
            route(
              <Login
                {...chrome}
                pieceSrc={pieceSrc}
                onSubmit={(data) => void onSubmit(data)}
                error={client ? error : NO_SERVER}
                notice={notice}
                busy={busy}
              />,
            )
          )
        }
      />
      <Route
        path="/settings"
        element={route(
          <SettingsPage
            {...chrome}
            themeChoice={choice}
            onTheme={choose}
            settings={settings}
            onChange={setSettings}
            backTo={back}
            name={signedIn ? (profile?.name ?? '') : undefined}
            onSignOut={signedIn ? () => void client?.auth.signOut() : undefined}
          />,
        )}
      />
      <Route path="/local" element={offline(<LocalGame />)} />
      <Route path="/weird" element={offline(<WeirdLocal />)} />
      <Route path="/bot" element={offline(<BotGame />)} />
      {/* Tạm thời: Task 5 thay bằng Menu và trang /play. */}
      <Route
        path="/menu"
        element={
          <RequireAuth session={session}>
            {route(
              <Shell {...chrome} back="/">
                <OnlineArea
                  key={userId}
                  online={online}
                  serverUrl={serverUrl}
                  getToken={getToken}
                  profile={profile}
                  onLocal={() => navigate('/local')}
                  onBot={() => navigate('/bot')}
                  onWeird={() => navigate('/weird')}
                  onHistory={() => navigate('/history')}
                  onRating={onRating}
                  onSignOut={() => void client?.auth.signOut()}
                />
              </Shell>,
            )}
          </RequireAuth>
        }
      />
      <Route
        path="/history"
        element={
          <RequireAuth session={session}>
            {route(<Shell {...chrome} back="/menu"><History load={load} onBack={() => navigate('/menu')} /></Shell>)}
          </RequireAuth>
        }
      />
      <Route path="/play" element={<RequireAuth session={session}><Navigate to="/menu" replace /></RequireAuth>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
