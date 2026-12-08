import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import AuthForm from './AuthForm';
import { serverUrl, supabase } from './lib/supabase';
import LocalGame from './LocalGame';
import OnlineArea from './online/OnlineArea';

export default function App() {
  const [local, setLocal] = useState(supabase === null);

  return (
    <main>
      <h1>Cờ Vua</h1>
      {supabase && local && (
        <button className="link" onClick={() => setLocal(false)}>← Về trang chủ</button>
      )}
      {local || !supabase ? <LocalGame /> : <Account client={supabase} onLocal={() => setLocal(true)} />}
    </main>
  );
}

function Account({ client, onLocal }: { client: SupabaseClient; onLocal: () => void }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [profile, setProfile] = useState<{ name: string; rating: number } | null>(null);
  const userId = session?.user.id;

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

  const getToken = useCallback(
    async () => (await client.auth.getSession()).data.session?.access_token ?? '',
    [client],
  );

  if (session === undefined) return <p>Đang tải…</p>;
  if (!session) {
    return (
      <section className="home">
        <AuthForm auth={client.auth} />
        <button onClick={onLocal}>Chơi 2 người chung máy</button>
      </section>
    );
  }
  return (
    <OnlineArea
      key={userId}
      serverUrl={serverUrl}
      getToken={getToken}
      profile={profile}
      onLocal={onLocal}
      onSignOut={() => void client.auth.signOut()}
    />
  );
}
