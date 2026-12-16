import { Lobby, type Connection } from './lobby';
import type { GameSnapshot } from 'shared';
import { chmodSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { createMatchOutbox } from './outbox';
import type { RecordGame } from './recorder';

function testSpool() {
  const parent=mkdtempSync(join(tmpdir(),'gate01-spool-'));
  const dir=join(parent,'results');
  mkdirSync(dir,{mode:0o700});
  return {dir,parent};
}

const args: Parameters<RecordGame>[0] = {
  p_id:'00000000-0000-4000-8000-000000000001', p_white:'00000000-0000-4000-8000-00000000000a', p_black:'00000000-0000-4000-8000-00000000000b',
  p_moves:['e4','e5'], p_winner:'w', p_reason:'resign', p_rated:true,
  p_integrity_reason:null, p_engine_status:'pending', p_engine_positions:0,
  p_engine_match_rate:0, p_engine_avg_cp_loss:-1, p_engine_suspicious:false,
};

it('keeps undelivered records through restart, replays the same game ID and removes only after acknowledgement', async () => {
  const {dir,parent} = testSpool();
  try {
    const offline = vi.fn<RecordGame>().mockRejectedValue(new Error('timeout'));
    const old = createMatchOutbox(dir,offline,async () => {});
    old.enqueue(args);
    old.enqueue(args);
    expect(readdirSync(dir)).toHaveLength(1);
    const log = vi.spyOn(console,'error').mockImplementation(() => {});
    try { await old.flush(); } finally { log.mockRestore(); }
    expect(offline).toHaveBeenCalledExactlyOnceWith({...args,p_time_control:null});
    expect(readdirSync(dir)).toHaveLength(1);
    const resumed = vi.fn<RecordGame>().mockResolvedValue({
      white_before:1200, white_after:1200, black_before:1200, black_after:1200,
    });
    const notify = vi.fn(async () => {});
    const restarted = createMatchOutbox(dir,resumed,notify);
    await Promise.all([restarted.flush(), restarted.flush()]);
    expect(resumed).toHaveBeenCalledExactlyOnceWith({...args,p_time_control:null});
    expect(readdirSync(dir)).toHaveLength(0);
    expect(notify).toHaveBeenCalledWith(args.p_id);
  } finally {
    rmSync(parent,{recursive:true,force:true});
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
  try {
    lobby.act('A',id,(m,c,t) => m.resign(c,t));
    await Promise.resolve(); // begin attempt
    await Promise.resolve(); // record failed attempt/retry deadline
  } finally { log.mockRestore(); }
  lobby.joinQueue('A');
  expect(snapshots.some(s => s.result)).toBe(false);
  expect(snapshots.at(-1)?.savingResult).toBe(true);
  now = 5000;
  lobby.tick();
  // Let the acknowledgement and onFinished callbacks settle.
  for(let i=0;i<4;i++) await Promise.resolve();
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
  const {dir,parent} = testSpool();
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
    expect(sync.mock.calls).toEqual([[parent],[dir],[dir],[dir],[dir],[dir],[dir]]);
    expect(save).toHaveBeenCalledExactlyOnceWith({...args,p_time_control:null});
  } finally {
    log.mockRestore();
    rmSync(parent,{recursive:true,force:true});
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
  const {dir,parent} = testSpool();
  const log=vi.spyOn(console,'error').mockImplementation(()=>{});
  try {
    const bad='00000000-0000-4000-8000-000000000002.json';
    const partial='00000000-0000-4000-8000-000000000003.json.tmp';
    writeFileSync(join(dir,bad),'invalid-json',{mode:0o600});
    writeFileSync(join(dir,partial),'incomplete-json',{mode:0o600});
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
    expect(record).toHaveBeenCalledExactlyOnceWith({...args,p_time_control:null});
  } finally {
    log.mockRestore();
    rmSync(parent,{recursive:true,force:true});
  }
});

it('does not acknowledge a conflicting existing result; can replace a malformed copy from the live snapshot', async () => {
  const {dir,parent} = testSpool();
  const log=vi.spyOn(console,'error').mockImplementation(()=>{});
  try {
    const path=join(dir,args.p_id+'.json');
    writeFileSync(path,'{"p_id":"'+args.p_id+'"}',{mode:0o600}); // incomplete but valid JSON
    const record=vi.fn<RecordGame>().mockResolvedValue({white_before:1200,white_after:1200,black_before:1200,black_after:1200});
    const queue=createMatchOutbox(dir,record,async()=>{});
    queue.enqueue(args);
    expect(()=>queue.enqueue({...args,p_moves:['d4','d5']})).toThrow('Conflicting outbox record');
    await queue.flush();
    expect(record).toHaveBeenCalledExactlyOnceWith({...args,p_time_control:null});
    expect(readdirSync(dir)).toEqual([expect.stringMatching(/\.held-invalid-/)]);
  } finally {
    log.mockRestore();
    rmSync(parent,{recursive:true,force:true});
  }
});

it('refuses an existing shared or wrong-owner directory without changing it', () => {
  const parent=mkdtempSync(join(tmpdir(),'gate01-owned-'));
  const dir=join(parent,'results');
  mkdirSync(dir,{mode:0o755});
  const start=()=>createMatchOutbox(dir,vi.fn<RecordGame>(),async()=>{});
  try {
    expect(start).toThrow(/mode-0700/);
    expect(lstatSync(dir).mode & 0o777).toBe(0o755);
    chmodSync(dir,0o700);
    const actual=process.geteuid!();
    const owner=vi.spyOn(process,'geteuid').mockReturnValue(actual+1);
    try { expect(start).toThrow(/owned|trusted/); } finally { owner.mockRestore(); }
    expect(lstatSync(dir).uid).toBe(actual);
    expect(()=>start()).not.toThrow();
  } finally { rmSync(parent,{recursive:true,force:true}); }
});

it('keeps legacy bytes until ack, replays without a clock, and writes an explicitly versioned new record', async () => {
  const {dir,parent}=testSpool();
  const log=vi.spyOn(console,'error').mockImplementation(()=>{});
  try {
    const name=args.p_id+'.json';
    const old=JSON.stringify(args)+'\n';
    writeFileSync(join(dir,name),old,{mode:0o600});
    const notify=vi.fn(async()=>{});
    const record=vi.fn<RecordGame>().mockRejectedValueOnce(new Error('DB unavailable')).mockResolvedValue({
      white_before:1200,white_after:1200,black_before:1200,black_after:1200,
    });
    const previous=createMatchOutbox(dir,record,notify);
    expect(()=>previous.enqueue({...args,p_time_control:'5+3'})).toThrow('Conflicting outbox record');
    expect(readFileSync(join(dir,name),'utf8')).toBe(old);
    await previous.flush();
    expect(readFileSync(join(dir,name),'utf8')).toBe(old);
    const recovered=createMatchOutbox(dir,record,notify);
    await recovered.flush();
    expect(record.mock.calls).toEqual([[args],[args]]);
    expect(notify).toHaveBeenCalledOnce();
    const updated={...args,p_time_control:'5+3'};
    recovered.enqueue(updated);
    expect(JSON.parse(readFileSync(join(dir,name),'utf8'))).toEqual({version:1,args:updated});
    await recovered.flush();
    expect(record).toHaveBeenLastCalledWith(updated);
  } finally {
    log.mockRestore();
    rmSync(parent,{recursive:true,force:true});
  }
});

it('retains an unfamiliar envelope and does not dispatch it', async () => {
  const {dir,parent}=testSpool();
  const log=vi.spyOn(console,'error').mockImplementation(()=>{});
  try {
    const name=args.p_id+'.json';
    const envelope=JSON.stringify({version:200,args});
    writeFileSync(join(dir,name),envelope,{mode:0o600});
    const record=vi.fn<RecordGame>();
    const outbox=createMatchOutbox(dir,record,async()=>{});
    expect(()=>outbox.enqueue(args)).toThrow('unknown version');
    await outbox.flush();
    const [held]=readdirSync(dir);
    expect(held).toMatch(/\.held-unknown-version-/);
    expect(readFileSync(join(dir,held),'utf8')).toBe(envelope);
    expect(record).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
    rmSync(parent,{recursive:true,force:true});
  }
});
