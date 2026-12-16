import { Lobby, type Connection } from './lobby';
import type { GameSnapshot } from 'shared';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { createMatchOutbox } from './outbox';
import type { RecordGame } from './recorder';

const args: Parameters<RecordGame>[0] = {
  p_id:'00000000-0000-4000-8000-000000000001', p_white:'00000000-0000-4000-8000-00000000000a', p_black:'00000000-0000-4000-8000-00000000000b',
  p_moves:['e4','e5'], p_winner:'w', p_reason:'resign', p_rated:true,
  p_integrity_reason:null, p_engine_status:'pending', p_engine_positions:0,
  p_engine_match_rate:0, p_engine_avg_cp_loss:-1, p_engine_suspicious:false,
};

it('keeps undelivered records through restart, replays the same game ID and removes only after acknowledgement', async () => {
  const dir = mkdtempSync(join(tmpdir(),'gate01-outbox-'));
  try {
    const offline = vi.fn<RecordGame>().mockRejectedValue(new Error('timeout'));
    const old = createMatchOutbox(dir,offline,async () => {});
    old.enqueue(args);
    old.enqueue(args);
    expect(readdirSync(dir)).toHaveLength(1);
    const log = vi.spyOn(console,'error').mockImplementation(() => {});
    try { await old.flush(); } finally { log.mockRestore(); }
    expect(offline).toHaveBeenCalledExactlyOnceWith(args);
    expect(readdirSync(dir)).toHaveLength(1);
    const resumed = vi.fn<RecordGame>().mockResolvedValue({
      white_before:1200, white_after:1200, black_before:1200, black_after:1200,
    });
    const notify = vi.fn(async () => {});
    const restarted = createMatchOutbox(dir,resumed,notify);
    await Promise.all([restarted.flush(), restarted.flush()]);
    expect(resumed).toHaveBeenCalledExactlyOnceWith(args);
    expect(readdirSync(dir)).toHaveLength(0);
    expect(notify).toHaveBeenCalledWith(args.p_id);
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
});


it('never announces the end before a durable handoff; retry does not count a second forfeit', async () => {
  let now = 0;
  const persist = vi.fn().mockImplementationOnce(() => { throw new Error('volume unavailable'); });
  const onFinished = vi.fn();
  const lobby = new Lobby({now:()=>now,random:()=>0,persistFinished:persist,onFinished});
  const snapshots: GameSnapshot[] = [];
  const connection: Connection = {
    send(event,...args) { if (event === 'game:state') snapshots.push(args[0] as GameSnapshot); },
    close() {},
  };
  for (const userId of ['A','B']) {
    lobby.connect({userId,name:userId,rating:1200},connection);
    lobby.joinQueue(userId);
  }
  const id = snapshots[0].id;
  lobby.act('A',id,(m,c,t) => m.move(c,{from:'e2',to:'e4'},t));
  lobby.act('B',id,(m,c,t) => m.move(c,{from:'e7',to:'e5'},t));
  const log = vi.spyOn(console,'error').mockImplementation(() => {});
  try { lobby.act('A',id,(m,c,t) => m.resign(c,t)); } finally { log.mockRestore(); }
  lobby.joinQueue('A');
  expect(snapshots.some(s => s.result)).toBe(false);
  now = 5000;
  lobby.tick();
  await Promise.resolve();
  expect(persist).toHaveBeenCalledTimes(2);
  expect(persist.mock.calls[0][0]).toBe(persist.mock.calls[1][0]);
  expect(onFinished).toHaveBeenCalledOnce();
  expect(snapshots.filter(s => s.result)).toHaveLength(2);
});

it('does not deliver an in-flight rating response to a replacement session', async () => {
  const lobby = new Lobby({now:()=>0,random:()=>0,onFinished:()=>{}});
  const user = {userId:'A',name:'Test A',rating:1200};
  const send = vi.fn();
  lobby.connect(user,{send,close(){}});
  const old = lobby.refreshSettlements(async () =>
    [{game_id:'old',user_id:'A',rating_before:1200,rating_after:1184,settlement_version:1}]);
  lobby.connect({...user,rating:1216},{send,close(){}});
  await old;
  expect(send.mock.calls.filter(args => args[0]==='rating:update')).toHaveLength(0);
});

it('repeats the durability barrier for visible files after a directory sync error', async () => {
  const dir = mkdtempSync(join(tmpdir(),'gate01-sync-'));
  const log = vi.spyOn(console,'error').mockImplementation(() => {});
  try {
    const save = vi.fn<RecordGame>().mockResolvedValue({
      white_before:1200, white_after:1200, black_before:1200, black_after:1200,
    });
    let writable = false;
    const sync = vi.fn((path:string) => { if (path===dir && !writable) throw new Error('sync failed'); });
    const outbox = createMatchOutbox(dir,save,async () => {},sync);
    expect(() => outbox.enqueue(args)).toThrow('sync failed');
    expect(readdirSync(dir)).toHaveLength(1);
    await outbox.flush();
    expect(save).not.toHaveBeenCalled();
    expect(() => outbox.enqueue(args)).toThrow('sync failed');
    writable = true;
    outbox.enqueue(args);
    await outbox.flush();
    expect(sync.mock.calls).toEqual([[tmpdir()],[dir],[dir],[dir],[dir],[dir],[dir]]);
    expect(save).toHaveBeenCalledExactlyOnceWith(args);
  } finally {
    log.mockRestore();
    rmSync(dir,{recursive:true,force:true});
  }
});

it('syncs the pre-provisioned parent at creation and a restart', () => {
  const parent=mkdtempSync(join(tmpdir(),'gate01-parent-'));
  try {
    const dir=join(parent,'results');
    const sync=vi.fn();
    const create=(path: string) => createMatchOutbox(path,vi.fn<RecordGame>(),async()=>{},sync);
    create(dir);
    create(dir);
    expect(sync.mock.calls).toEqual([[parent],[parent]]);
    expect(()=>create(join(parent,'missing','results'))).toThrow(/ENOENT/);
  } finally { rmSync(parent,{recursive:true,force:true}); }
});

it('preserves interrupted and malformed records separately and delivers other games', async () => {
  const dir=mkdtempSync(join(tmpdir(),'gate01-recovery-'));
  const log=vi.spyOn(console,'error').mockImplementation(()=>{});
  try {
    const bad='00000000-0000-4000-8000-000000000002.json';
    const partial='00000000-0000-4000-8000-000000000003.json.tmp';
    writeFileSync(join(dir,bad),'invalid-json');
    writeFileSync(join(dir,partial),'incomplete-json');
    const record=vi.fn<RecordGame>().mockResolvedValue({white_before:1200,white_after:1200,black_before:1200,black_after:1200});
    const queue=createMatchOutbox(dir,record,async()=>{});
    queue.enqueue(args);
    await queue.flush();
    await queue.flush();
    const held=readdirSync(dir);
    expect(held).toHaveLength(2);
    for (const [name,reason,contents] of [[bad,'invalid','invalid-json'],[partial,'partial','incomplete-json']]) {
      const file=held.find(f=>f.startsWith(name+'.held-'+reason));
      expect(file).toBeDefined();
      expect(readFileSync(join(dir,file!),'utf8')).toBe(contents);
    }
    expect(log).toHaveBeenCalledTimes(2);
    expect(record).toHaveBeenCalledExactlyOnceWith(args);
  } finally {
    log.mockRestore();
    rmSync(dir,{recursive:true,force:true});
  }
});

it('does not acknowledge a conflicting existing result; can replace a malformed copy from the live snapshot', async () => {
  const dir=mkdtempSync(join(tmpdir(),'gate01-live-recovery-'));
  const log=vi.spyOn(console,'error').mockImplementation(()=>{});
  try {
    const path=join(dir,args.p_id+'.json');
    writeFileSync(path,'{"p_id":"'+args.p_id+'"}'); // incomplete but valid JSON
    const record=vi.fn<RecordGame>().mockResolvedValue({white_before:1200,white_after:1200,black_before:1200,black_after:1200});
    const queue=createMatchOutbox(dir,record,async()=>{});
    queue.enqueue(args);
    expect(()=>queue.enqueue({...args,p_moves:['d4','d5']})).toThrow('Conflicting outbox record');
    await queue.flush();
    expect(record).toHaveBeenCalledExactlyOnceWith(args);
    expect(readdirSync(dir)).toEqual([expect.stringMatching(/\.held-invalid-/)]);
  } finally {
    log.mockRestore();
    rmSync(dir,{recursive:true,force:true});
  }
});
