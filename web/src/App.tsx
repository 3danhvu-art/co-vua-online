import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import AuthForm from './AuthForm';
import BotGame from './bot/BotGame';
import { loadHistory } from './history/games';
import History from './history/History';
import { serverUrl, supabase } from './lib/supabase';
import LocalGame from './LocalGame';
import OnlineArea from './online/OnlineArea';
import WeirdLocal from './weird/WeirdLocal';

type Mode = 'home' | 'local' | 'bot' | 'weird';

function OfflineModes({ onPlay }: { onPlay: (mode: Mode) => void }) {
  return (
    <>
      <button onClick={() => onPlay('bot')}>Chơi với máy</button>
      <button onClick={() => onPlay('local')}>Chơi 2 người chung máy</button>
      <button onClick={() => onPlay('weird')}>Chơi Weird (thử)</button>
    </>
  );
}

export default function App() {
  const [mode, setMode] = useState<Mode>('home');

  return (
    <main>
      <h1>Cờ Vua</h1>
      {mode !== 'home' && (
        <button className="link" onClick={() => setMode('home')}>← Về trang chủ</button>
      )}
      {mode === 'local' ? (
        <LocalGame />
      ) : mode === 'bot' ? (
        <BotGame />
      ) : mode === 'weird' ? (
        <WeirdLocal />
      ) : supabase ? (
        <Account client={supabase} onPlay={setMode} />
      ) : (
        <section className="home">
          <OfflineModes onPlay={setMode} />
        </section>
      )}
    </main>
  );
}

function Account({ client, onPlay }: { client: SupabaseClient; onPlay: (mode: Mode) => void }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [profile, setProfile] = useState<{ name: string; rating: number } | null>(null);
  const userId = session?.user.id;
  const [history, setHistory] = useState(false);
  const load = useCallback(() => loadHistory(client, userId ?? ''), [client, userId]);
  const onRating = useCallback((rating: number) => setProfile((old) => old && { ...old, rating }), []);

  useEffect(() => {
    const { data } = client.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, [client]);

  useEffect(() => {
    setProfile(null);
    if (!userId) return;
    void client
      .from('profiles')
      .select('display_name, rating')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => data && setProfile({ name: data.display_name, rating: data.rating }));
  }, [client, userId]);

  const nameTaken = useCallback(async (name: string) => {
    const { data, error } = await client.rpc('display_name_taken', { name });
    if (error) throw error;
    return data === true;
  }, [client]);

  const getToken = useCallback(
    async () => (await client.auth.getSession()).data.session?.access_token ?? '',
    [client],
  );

  if (session === undefined) return <p>Đang tải…</p>;
  if (!session) {
    return (
      <section className="home">
        <AuthForm auth={client.auth} nameTaken={nameTaken} />
        <OfflineModes onPlay={onPlay} />
      </section>
    );
  }
  // Chỉ mở được từ trang chủ (không trong ván), nên ngắt kết nối ở đây là an toàn.
  if (history) return <History load={load} onBack={() => setHistory(false)} />;
  return (
    <OnlineArea
      key={userId}
      serverUrl={serverUrl}
      getToken={getToken}
      profile={profile}
      onLocal={() => onPlay('local')}
      onBot={() => onPlay('bot')}
      onWeird={() => onPlay('weird')}
      onHistory={() => setHistory(true)}
      onRating={onRating}
      onSignOut={() => void client.auth.signOut()}
    />
  );
}
