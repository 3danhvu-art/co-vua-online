import {
  closeSync, existsSync, fsyncSync, mkdirSync, openSync, readdirSync,
  readFileSync, renameSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import type { RecordGame } from './recorder';

type Args = Parameters<RecordGame>[0];
const jobFile = /^[a-f0-9-]{36}\.json$/i;

function syncDirectory(dir: string) {
  if (process.platform === 'win32') return; // Node cannot open directories for fsync on Windows.
  const fd = openSync(dir,'r');
  try { fsyncSync(fd); } finally { closeSync(fd); }
}

/** Server-owned spool: one process and one private persistent directory per instance. */
export function createMatchOutbox(dir: string, record: RecordGame, notify: (id:string) => Promise<void>,
  sync = syncDirectory) {
  mkdirSync(dir,{recursive:true,mode:0o700});
  let busy = false;
  function enqueue(args: Args) {
    const name = args.p_id + '.json';
    if (!jobFile.test(name)) throw new Error('Invalid game ID');
    const file = join(dir,name);
    if (!existsSync(file)) {
      // Keep secrets, tokens and player display names out of the spool.
      writeFileSync(file+'.tmp',JSON.stringify(args),{mode:0o600,flush:true});
      renameSync(file+'.tmp',file);
    }
    // A file may already be visible after rename even if directory sync failed.
    // A retry must repeat the durability barrier before the lobby acknowledges it.
    sync(dir);
  }
  async function flush() {
    if (busy) return;
    busy = true;
    try {
      const names = readdirSync(dir).filter(f=>jobFile.test(f));
      if (!names.length) return;
      sync(dir); // also fence recovery of any rename still awaiting directory sync
      for (const name of names) {
        const path = join(dir,name);
        try {
          const args: Args = JSON.parse(readFileSync(path,'utf8'));
          if (args.p_id + '.json' !== name) throw new Error('Unexpected match ID');
          await record(args);
          // A crash between commit and unlink redelivers the same idempotency key.
          unlinkSync(path);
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
