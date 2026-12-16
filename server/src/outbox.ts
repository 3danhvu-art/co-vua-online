import { randomUUID } from 'node:crypto';
import {
  closeSync, constants, existsSync, fstatSync, fsyncSync, lstatSync, mkdirSync, openSync, readdirSync,
  readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import type { EndReason } from 'shared';
import type { RecordGame } from './recorder';

type Args = Parameters<RecordGame>[0];
type Decoded = { format: 0 | 1; args: Args };
const MAX_RECORD_BYTES = 1024 * 1024;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const jobFile = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.json$/i;
const statuses = ['pending', 'reviewed', 'insufficient', 'failed', 'not_configured'];
const reasons: Record<Exclude<EndReason,'aborted'>,true> = {
  checkmate:true, resign:true, timeout:true, abandon:true, agreement:true,
  stalemate:true, threefold:true, insufficient:true, fifty:true,
};
const oldFields = [
  'p_id','p_white','p_black','p_moves','p_winner','p_reason','p_rated','p_integrity_reason',
  'p_engine_status','p_engine_positions','p_engine_match_rate','p_engine_avg_cp_loss','p_engine_suspicious',
];
const newFields = [...oldFields,'p_time_control'];
const clockPattern = /^[0-9]{1,2}\+[0-9]{1,2}$/;

function exactFields(value: object, fields: string[]) {
  return Object.keys(value).length === fields.length && fields.every(key=>Object.hasOwn(value,key));
}

function syncDirectory(dir: string) {
  const fd = openSync(dir,'r');
  try { fsyncSync(fd); } finally { closeSync(fd); }
}

function decode(text: string, name: string): Decoded | 'unknown-version' | null {
  let parsed: Partial<Args> & {version?:unknown;args?:unknown};
  try { parsed = JSON.parse(text); } catch { return null; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  let format: 0 | 1 = 0;
  if (Object.hasOwn(parsed,'version')) {
    if (parsed.version !== 1) return 'unknown-version';
    if (!exactFields(parsed,['version','args']) || !parsed.args || typeof parsed.args !== 'object'
        || Array.isArray(parsed.args)) return null;
    parsed = parsed.args as Partial<Args>;
    format = 1;
  }
  if (!exactFields(parsed,format===1?newFields:oldFields)) return null;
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
  if (format===1 && parsed.p_time_control!==null
      && (typeof parsed.p_time_control!=='string'||!clockPattern.test(parsed.p_time_control))) return null;
  return {format,args:parsed as Args};
}

function assertPrivateDirectory(dir: string, uid: number) {
  const metadata = lstatSync(dir);
  if (!metadata.isDirectory() || metadata.uid !== uid || (metadata.mode & 0o7777) !== 0o700) {
    throw new Error('Outbox requires a mode-0700 directory owned by the server user');
  }
}

function assertTrustedParents(parent: string, uid: number) {
  if (realpathSync(parent) !== parent) throw new Error('Outbox parent path must not contain symlinks');
  for (let path=parent; ; path=dirname(path)) {
    const s=lstatSync(path);
    // Allow the system's sticky root-owned directory (e.g. /tmp) as an
    // ancestor of a private test directory, but not mutable shared parents.
    if (!s.isDirectory() || (s.uid!==uid && s.uid!==0)
        || ((s.mode & 0o022) && !(path!==parent && s.uid===0 && (s.mode & 0o1000)))) {
      throw new Error('Outbox requires a trusted pre-provisioned parent directory');
    }
    if (dirname(path)===path) return;
  }
}

function readJob(path: string, name: string, uid: number): ReturnType<typeof decode> {
  let fd;
  try { fd=openSync(path,constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code==='ELOOP') return null;
    throw error;
  }
  try {
    const s=fstatSync(fd);
    if (!s.isFile() || s.uid!==uid || s.nlink!==1 || (s.mode & 0o7777)!==0o600 || s.size>MAX_RECORD_BYTES) return null;
    return decode(readFileSync(fd,{encoding:'utf8'}),name);
  } finally {
    closeSync(fd);
  }
}

/** One server user/process per private POSIX spool on a provisioned storage parent. */
export function createMatchOutbox(dir: string, record: RecordGame, notify: (id:string) => Promise<void>,
  sync = syncDirectory) {
  if (!isAbsolute(dir) || !process.geteuid || !constants.O_NOFOLLOW) {
    throw new Error('Outbox requires an absolute path and POSIX ownership checks');
  }
  const uid=process.geteuid();
  const parent=dirname(dir);
  assertTrustedParents(parent,uid);
  try { mkdirSync(dir,{mode:0o700}); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  assertPrivateDirectory(dir,uid);
  // Needed even when the path already exists after an interrupted mkdir.
  sync(parent);
  let busy = false;
  function preserve(name: string, why: 'partial' | 'invalid' | 'unknown-version') {
    const held = `${name}.held-${why}-${randomUUID()}`;
    renameSync(join(dir,name),join(dir,held));
    console.error('Cần kiểm tra hồ sơ lưu ván bị giữ lại',held);
    sync(dir);
  }
  function enqueue(args: Args) {
    assertPrivateDirectory(dir,uid);
    const name = args.p_id + '.json';
    if (!jobFile.test(name)) throw new Error('Invalid game ID');
    const newArgs={...args,p_time_control:args.p_time_control??null};
    const contents = JSON.stringify({version:1,args:newArgs});
    if (Buffer.byteLength(contents)>MAX_RECORD_BYTES || !decode(contents,name)) throw new Error('Invalid outbox record');
    const file = join(dir,name);
    if (lstatSync(file,{throwIfNoEntry:false})) {
      const existing = readJob(file,name,uid);
      if (existing==='unknown-version') throw new Error('Outbox entry already has an unknown version');
      if (existing) {
        const comparison = existing.format===0 ? {...existing.args,p_time_control:newArgs.p_time_control} : existing.args;
        if (!isDeepStrictEqual(comparison,newArgs)) throw new Error('Conflicting outbox record');
      } else preserve(name,'invalid');
    }
    if (!existsSync(file)) {
      if (lstatSync(file+'.tmp',{throwIfNoEntry:false})) preserve(name+'.tmp','partial');
      // Keep secrets, tokens and player display names out of the spool.
      writeFileSync(file+'.tmp',contents,{flag:'wx',mode:0o600,flush:true});
      renameSync(file+'.tmp',file);
    }
    sync(dir);
  }
  async function flush() {
    if (busy) return;
    busy = true;
    try {
      assertPrivateDirectory(dir,uid);
      const names = readdirSync(dir);
      const ready = names.filter(name=>jobFile.test(name));
      const partial = names.filter(name=>name.endsWith('.tmp') && jobFile.test(name.slice(0,-4)));
      if (!ready.length && !partial.length) return;
      sync(dir); // fence a rename still awaiting the directory sync
      for (const name of partial) preserve(name,'partial');
      for (const name of ready) {
        const path = join(dir,name);
        try {
          const decoded = readJob(path,name,uid);
          if (!decoded || decoded==='unknown-version') { preserve(name,decoded??'invalid'); continue; }
          // A v0 entry goes down the same RPC route without inventing a clock.
          await record(decoded.args);
          unlinkSync(path);
          try { sync(dir); } catch { console.error('Đã ghi ván nhưng chưa xác nhận xóa hồ sơ lưu',name); }
          try { await notify(decoded.args.p_id); } catch { console.error('Không thể đồng bộ Elo',name); }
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
