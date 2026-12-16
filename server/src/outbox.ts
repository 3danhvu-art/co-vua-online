import { randomUUID } from 'node:crypto';
import {
  closeSync, existsSync, fsyncSync, lstatSync, mkdirSync, openSync, readdirSync,
  readFileSync, renameSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import type { EndReason } from 'shared';
import type { RecordGame } from './recorder';

type Args = Parameters<RecordGame>[0];
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const jobFile = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.json$/i;
const statuses = ['pending', 'reviewed', 'insufficient', 'failed', 'not_configured'];
const reasons: Record<Exclude<EndReason,'aborted'>,true> = {
  checkmate:true, resign:true, timeout:true, abandon:true, agreement:true,
  stalemate:true, threefold:true, insufficient:true, fifty:true,
};
const fields = [
  'p_id','p_white','p_black','p_moves','p_winner','p_reason','p_rated','p_integrity_reason',
  'p_engine_status','p_engine_positions','p_engine_match_rate','p_engine_avg_cp_loss','p_engine_suspicious',
];

function syncDirectory(dir: string) {
  if (process.platform === 'win32') return; // Required POSIX durability is not available here.
  const fd = openSync(dir,'r');
  try { fsyncSync(fd); } finally { closeSync(fd); }
}

function decode(text: string, name: string): Args | null {
  let parsed: Partial<Args> | null;
  try { parsed = JSON.parse(text); } catch { return null; }
  if (!parsed || typeof parsed !== 'object' || Object.keys(parsed).length !== fields.length
      || fields.some(key => !Object.hasOwn(parsed!,key))) return null;
  if (typeof parsed.p_id !== 'string' || parsed.p_id + '.json' !== name
      || typeof parsed.p_white !== 'string' || !uuid.test(parsed.p_white)
      || typeof parsed.p_black !== 'string' || !uuid.test(parsed.p_black)
      || !Array.isArray(parsed.p_moves) || !parsed.p_moves.every(san => typeof san === 'string')
      || (parsed.p_winner !== null && parsed.p_winner !== 'w' && parsed.p_winner !== 'b')
      || !parsed.p_reason || !Object.hasOwn(reasons,parsed.p_reason)
      || (parsed.p_integrity_reason !== null && parsed.p_integrity_reason !== 'repeated_pair'
        && parsed.p_integrity_reason !== 'forfeit_streak')
      || !parsed.p_engine_status || !statuses.includes(parsed.p_engine_status)
      || typeof parsed.p_engine_positions !== 'number' || !Number.isSafeInteger(parsed.p_engine_positions)
      || parsed.p_engine_positions < 0
      || !Number.isFinite(parsed.p_engine_match_rate) || !Number.isFinite(parsed.p_engine_avg_cp_loss)
      || typeof parsed.p_rated !== 'boolean' || typeof parsed.p_engine_suspicious !== 'boolean') return null;
  return parsed as Args;
}

function readJob(path: string, name: string): Args | null {
  return lstatSync(path).isFile() ? decode(readFileSync(path,'utf8'),name) : null;
}

/** One process, one private spool, on a pre-provisioned persistent storage parent. */
export function createMatchOutbox(dir: string, record: RecordGame, notify: (id:string) => Promise<void>,
  sync = syncDirectory) {
  // Requiring an existing parent prevents accidental creation of missing
  // mount directories on the root filesystem. It does not prove a mount exists.
  try { mkdirSync(dir,{mode:0o700}); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  if (!lstatSync(dir).isDirectory()) throw new Error('Outbox path must be a private directory');
  // Sync even when the path already exists: a previous process can have died
  // after mkdir but before persisting the parent's directory entry.
  sync(dirname(dir));
  let busy = false;
  function preserve(name: string, why: 'partial' | 'invalid') {
    const held = `${name}.held-${why}-${randomUUID()}`;
    renameSync(join(dir,name),join(dir,held));
    console.error('Cần kiểm tra hồ sơ lưu ván bị giữ lại',held);
    sync(dir);
  }
  function enqueue(args: Args) {
    const name = args.p_id + '.json';
    if (!jobFile.test(name)) throw new Error('Invalid game ID');
    const contents = JSON.stringify(args);
    if (!decode(contents,name)) throw new Error('Invalid outbox record');
    const file = join(dir,name);
    if (existsSync(file)) {
      const existing = readJob(file,name);
      if (existing && !isDeepStrictEqual(existing,args)) throw new Error('Conflicting outbox record');
      if (!existing) preserve(name,'invalid');
    }
    if (!existsSync(file)) {
      if (existsSync(file+'.tmp')) preserve(name+'.tmp','partial');
      // Keep secrets, tokens and player display names out of the spool.
      writeFileSync(file+'.tmp',contents,{flag:'wx',mode:0o600,flush:true});
      renameSync(file+'.tmp',file);
    }
    // A retry (including an existing visible file) must repeat this barrier.
    sync(dir);
  }
  async function flush() {
    if (busy) return;
    busy = true;
    try {
      const names = readdirSync(dir);
      const ready = names.filter(name=>jobFile.test(name));
      const partial = names.filter(name=>name.endsWith('.tmp') && jobFile.test(name.slice(0,-4)));
      if (!ready.length && !partial.length) return;
      sync(dir); // fence a rename still awaiting the directory sync
      for (const name of partial) preserve(name,'partial');
      for (const name of ready) {
        const path = join(dir,name);
        try {
          const args = readJob(path,name);
          if (!args) { preserve(name,'invalid'); continue; }
          await record(args);
          // If a lost directory unlink is replayed after power loss, its ID
          // remains safe: PostgreSQL has already acknowledged the same game.
          unlinkSync(path);
          try { sync(dir); } catch { console.error('Đã ghi ván nhưng chưa xác nhận xóa hồ sơ lưu',name); }
          try { await notify(args.p_id); } catch { console.error('Không thể đồng bộ Elo',name); }
        } catch {
          console.error('Giữ lại kết quả ván để thử lại',name);
        }
      }
    } catch {
      console.error('Không đọc được hàng đợi kết quả');
    } finally {
      busy = false;
    }
  }
  return {enqueue,flush};
}
