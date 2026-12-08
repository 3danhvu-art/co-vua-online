import { createGameServer } from './app';
import { createSupabaseAuthenticator } from './auth';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Thiếu biến môi trường ${name} (xem server/.env.example)`);
  return value;
}

const port = Number(process.env.PORT ?? 3001);
const server = createGameServer({
  authenticate: createSupabaseAuthenticator(required('SUPABASE_URL'), required('SUPABASE_PUBLISHABLE_KEY')),
  corsOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
});

server.httpServer.listen(port, () => console.log(`Server cờ vua chạy ở cổng ${port}`));
