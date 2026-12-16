import { lstatSync } from 'node:fs';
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
const record = secretKey ? supabaseRecordGame(url,secretKey) : undefined;

function openLegacyOutbox() {
  if (!record) return undefined;
  try {
    const path = resolve(process.env.GAME_OUTBOX_DIR || '.game-outbox');
    if (!lstatSync(path,{throwIfNoEntry:false})) return undefined;
    return createMatchOutbox(path,record,notify);
  } catch {
    // Leave legacy files alone when storage cannot be verified. It isn't the
    // write path for new matches; failure here must not block their DB writes.
    console.error('Không thể mở hàng đợi cũ; giữ nguyên để đối soát');
    return undefined;
  }
}

const outbox = openLegacyOutbox();
let reviewWorker: ReturnType<typeof startEngineReviewWorker> | undefined;
const reviewQueue = secretKey && stockfishPath ? createEngineReviewQueue(url, secretKey, notify) : undefined;
if (!secretKey) console.warn('Thiếu SUPABASE_SECRET_KEY: máy chủ không nhận ván online.');

const server = createGameServer({
  authenticate: createSupabaseAuthenticator(url, required('SUPABASE_PUBLISHABLE_KEY')),
  admitOnline: !!record,
  persistFinished: async (game) => {
    const args = recordArguments(game);
    if (!record || !args) throw new Error('Finished game cannot be stored');
    await record(args);
  },
  onFinished: (game) => game.result?.reason === 'aborted' ? undefined : notify(game.id),
  queueEngineReviews: !!secretKey,
  engineReadiness: () => reviewWorker?.readiness() ?? (reviewQueue ? 'checking' : 'disabled'),
  // Trình duyệt gửi origin không có dấu / ở cuối.
  corsOrigin: (process.env.WEB_ORIGIN ?? 'http://localhost:5173').replace(/\/+$/, ''),
});

function started() {
  const address = server.httpServer.address();
  console.log(`Server cờ vua chạy ở cổng ${typeof address === 'object' ? address?.port ?? port : port}`);
  if (record) {
    if (!reviewQueue) console.warn('Thiếu STOCKFISH_PATH: kết quả xếp hạng chờ chấm, chưa cộng Elo hoặc Wpoint.');
    const refresh = setInterval(() => {
      void notify().catch(() => console.error('Sẽ thử đồng bộ Elo lại'));
    }, 30_000);
    server.httpServer.once('close', () => clearInterval(refresh));
  }
  if (outbox) {
    void outbox.flush();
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
