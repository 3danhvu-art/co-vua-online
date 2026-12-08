import { createGameServer } from './app';
import { createSupabaseAuthenticator } from './auth';
import { createGameRecorder, supabaseRecordGame } from './recorder';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Thiếu biến môi trường ${name} (xem server/.env.example)`);
  return value;
}

const port = Number(process.env.PORT ?? 3001);
const url = required('SUPABASE_URL');
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!secretKey) console.warn('CHƯA có SUPABASE_SECRET_KEY: ván đấu sẽ không được lưu và không tính điểm.');

const server = createGameServer({
  authenticate: createSupabaseAuthenticator(url, required('SUPABASE_PUBLISHABLE_KEY')),
  onFinished: secretKey ? createGameRecorder(supabaseRecordGame(url, secretKey)) : undefined,
  // Trình duyệt gửi origin không có dấu / ở cuối.
  corsOrigin: (process.env.WEB_ORIGIN ?? 'http://localhost:5173').replace(/\/+$/, ''),
});

server.httpServer.listen(port, () => console.log(`Server cờ vua chạy ở cổng ${port}`));
