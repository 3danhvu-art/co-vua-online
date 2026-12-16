import { resolve } from 'node:path';
import { createMatchOutbox } from './outbox';
import { createGameServer } from './app';
import { createSupabaseAuthenticator } from './auth';
import { createEngineReviewQueue, startEngineReviewWorker } from './engineReviewWorker';
import { recordArguments, settlementReader, supabaseRecordGame } from './recorder';
import { createStockfishGameReviewer, createStockfishReadinessCheck } from './stockfishReview';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Thiếu biến môi trường ${name} (xem server/.env.example)`);
  return value;
}

const port = Number(process.env.PORT ?? 3001);
const bindHost = process.env.BIND_HOST?.trim();
const url = required('SUPABASE_URL');
const secretKey = process.env.SUPABASE_SECRET_KEY;
const stockfishPath = process.env.STOCKFISH_PATH?.trim();
const readSettlement = secretKey ? settlementReader(url, secretKey) : undefined;
async function notify(id?: string): Promise<void> {
  if (readSettlement) await server.refreshSettlements(readSettlement,id);
}
const outbox = secretKey ? createMatchOutbox(
  resolve(process.env.GAME_OUTBOX_DIR || '.game-outbox'), supabaseRecordGame(url, secretKey), notify,
) : undefined;
let reviewWorker: ReturnType<typeof startEngineReviewWorker> | undefined;
const reviewQueue = secretKey && stockfishPath ? createEngineReviewQueue(url, secretKey, notify) : undefined;
if (!secretKey) console.warn('CHƯA có SUPABASE_SECRET_KEY: ván đấu sẽ không được lưu và không tính điểm.');

const server = createGameServer({
  authenticate: createSupabaseAuthenticator(url, required('SUPABASE_PUBLISHABLE_KEY')),
  persistFinished: (game) => {
    if (!outbox) return;
    const args = recordArguments(game);
    if (!args) return;
    outbox.enqueue(args);
  },
  onFinished: () => { void outbox?.flush(); },
  queueEngineReviews: !!secretKey,
  engineReadiness: () => reviewWorker?.readiness() ?? (reviewQueue ? 'checking' : 'disabled'),
  // Trình duyệt gửi origin không có dấu / ở cuối.
  corsOrigin: (process.env.WEB_ORIGIN ?? 'http://localhost:5173').replace(/\/+$/, ''),
});

function started() {
  const address = server.httpServer.address();
  console.log(`Server cờ vua chạy ở cổng ${typeof address === 'object' ? address?.port ?? port : port}`);
  if (outbox) {
    if (!reviewQueue) console.warn('Thiếu STOCKFISH_PATH: kết quả xếp hạng chờ chấm, chưa cộng Elo hoặc Wpoint.');
    void outbox.flush();
    const refresh = setInterval(() => {
      void notify().catch(() => console.error('Sẽ thử đồng bộ Elo lại'));
    }, 30_000);
    server.httpServer.once('close', () => clearInterval(refresh));
    const timer = setInterval(() => void outbox.flush(), 5_000);
    server.httpServer.once('close', () => clearInterval(timer));
  }
  if (reviewQueue && stockfishPath) {
    const stop = reviewWorker = startEngineReviewWorker(reviewQueue, createStockfishGameReviewer(stockfishPath),createStockfishReadinessCheck(stockfishPath));
    server.httpServer.once('close', stop);
    process.once('SIGTERM', closeOnSignal);
    process.once('SIGINT', closeOnSignal);
    function closeOnSignal() {
      stop();
      void server.close().catch(() => { process.exitCode = 1; });
    }
  }
}

if (bindHost) server.httpServer.listen(port, bindHost, started);
else server.httpServer.listen(port, started);
