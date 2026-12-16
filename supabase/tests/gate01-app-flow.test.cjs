// Run with: node --test supabase/tests/gate01-app-flow.test.cjs
// Real app entry point, actual local PostgreSQL/Stockfish, synthetic identities.
const assert = require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { access, mkdir, mkdtemp, readFile, rename, rm, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { resolve, join } = require('node:path');
const { test } = require('node:test');
const { setTimeout: sleep } = require('node:timers/promises');
const { Chess } = require('chess.js');
const { io } = require('socket.io-client');
const { createClient } = require('@supabase/supabase-js');
const { freshDatabase } = require('./gate01.cjs');
const { createTestApi } = require('./gate01-app-api.cjs');
const {require: loadTs} = require('tsx/cjs/api');

const root = resolve(__dirname,'../..');
const opening = 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');

async function waitFor(predicate,label,timeout=12_000) {
  const deadline = Date.now()+timeout;
  do {
    const value = await predicate();
    if (value) return value;
    await sleep(30);
  } while (Date.now()<deadline);
  assert.fail('Timed out waiting for '+label);
}

async function startApp(t, api, disk, worker) {
  const child = spawn(process.execPath,['--import','tsx','server/src/main.ts'], {
    cwd:root,
    env:{ PATH:process.env.PATH, HOME:disk, TMPDIR:disk, TSX_DISABLE_CACHE:'1',
      PORT:'0', BIND_HOST:'127.0.0.1', WEB_ORIGIN:'http://127.0.0.1',
      SUPABASE_URL:api.url, SUPABASE_PUBLISHABLE_KEY:api.publishableKey,
      SUPABASE_SECRET_KEY:api.serviceKey, GAME_OUTBOX_DIR:join(disk,'spool'),
      ...(worker ? {STOCKFISH_PATH:worker} : {}) },
    stdio:['ignore','pipe','pipe'],
  });
  let stdout='', stderr='';
  child.stdout.on('data',buf=>{stdout+=buf.toString();});
  child.stderr.on('data',buf=>{stderr+=buf.toString();});
  const exited=once(child,'exit');
  const sockets = [];
  const stop = async (signal='SIGTERM') => {
    for (const socket of sockets) socket.close();
    if (child.exitCode === null && child.signalCode === null) child.kill(signal);
    await exited;
  };
  t.after(()=>stop());
  let port;
  try {
    port = await waitFor(() => {
      if (child.exitCode !== null || child.signalCode !== null) assert.fail('App exited: '+stderr);
      return stdout.match(/ở cổng (\d+)/)?.[1];
    },'real app to bind loopback');
  } catch (e) {
    throw new Error(`${e.message}\n${stderr}`,{cause:e});
  }
  const url = `http://127.0.0.1:${port}`;
  assert.equal((await fetch(url+'/health')).status,200);
  return {
    stop,
    ready: async (wanted) => {
      const response=await fetch(url+'/ready/engine');
      const {state}=await response.json();
      assert.equal(response.status,state==='ready'?200:503);
      return state===wanted;
    },
    logs:()=>({stdout,stderr}),
    async client(player) {
      const socket = io(url,{auth:{token:player},transports:['websocket'],reconnection:false,forceNew:true});
      sockets.push(socket);
      const states=[];
      const updates=[];
      const readied=[];
      socket.on('session:ready',hasGame=>readied.push(hasGame));
      socket.on('game:state',(game,you)=>states.push({game,you}));
      socket.on('rating:update',(id,rating)=>updates.push({id,rating}));
      const connected = new Promise((resolve,reject) => {
        socket.once('connect',resolve);
        socket.once('connect_error',reject);
      });
      await connected;
      return {socket,states,readied,latest:()=>states.at(-1),updates,id:player};
    },
  };
}

async function draw(app,a,b,plies,room=false) {
  const [left,right]=await Promise.all([app.client(a),app.client(b)]);
  if (room) {
    const created = once(left.socket,'room:created');
    left.socket.emit('room:create',{mode:'ranked',timeControl:{baseMinutes:5,incrementSeconds:3},color:'w',style:'classic'});
    const [info]=await created;
    right.socket.emit('room:join',info.code);
  } else {
    left.socket.emit('queue:join',{mode:'ranked'});
    right.socket.emit('queue:join',{mode:'ranked'});
  }
  await waitFor(()=>left.latest()&&right.latest(),'ranked match');
  let [white,black]=left.latest().you==='w'?[left,right]:[right,left];
  const {id}=white.latest().game;
  const chess = new Chess();
  for (const [i,san] of opening.slice(0,plies).entries()) {
    const move=chess.move(san);
    const client=move.color==='w'?white:black;
    client.socket.emit('game:move',{gameId:id,from:move.from,to:move.to});
    await waitFor(()=>white.latest().game.moves.length===i+1 && black.latest().game.moves.length===i+1,'legal SAN at ply '+(i+1));
    if (room && i===3) {
      white=await app.client(white.id);
      await waitFor(()=>white.latest()?.game.id===id,'active game after reconnect');
      assert.deepEqual(white.latest().game.moves,opening.slice(0,i+1));
      assert.deepEqual(white.latest().game.timeControl,{baseMinutes:5,incrementSeconds:3});
    }
  }
  white.socket.emit('game:draw-offer',id);
  await waitFor(()=>black.latest().game.drawOffer==='w','white draw offer');
  black.socket.emit('game:draw-offer',id);
  await waitFor(()=>[white,black].every(p=>p.states.some(s=>s.game.id===id&&s.game.savingResult)),'provisional agreement');
  return {id,fen:chess.fen(),white,black};
}

function dataSnapshots(db, ids) {
  return db.query(`select p.id,p.rating,w.balance,
      (coalesce((select sum(l.delta) from public.wpoint_ledger l where l.user_id=p.id),0))::int ledger_balance
    from public.profiles p join public.wallets w on w.user_id=p.id
    where p.id=any($1::uuid[]) order by p.id`,[ids]).then(r=>r.rows);
}
const gameRow=(db,id)=>db.query('select * from public.games where id=$1',[id]).then(r=>r.rows[0]);
const ledgerRows=(db,id)=>db.query("select user_id,delta from public.wpoint_ledger where ref=$1 and reason='game_result' order by user_id",[id]).then(r=>r.rows);
const shellArg = s => "'"+s.replaceAll("'","'\\''")+"'";


async function context(t) {
  const {replay} = loadTs('../../shared/src/index.ts',__filename);
  const {loadHistory} = loadTs('../../web/src/history/games.ts',__filename);
  const fixture=await freshDatabase(t);
  const {a,b,db}=fixture;
  const players=[a,b];
  await db.query('update public.profiles set rating=1260 where id=$1',[a]);
  const initial=await dataSnapshots(db,players);
  assert.equal(initial.length,2);
  assert.deepEqual(initial.map(p=>p.balance),[0,0]);
  const info=(await db.query(`select current_setting('fsync') fsync,current_setting('synchronous_commit') synchronous_commit,
    current_setting('full_page_writes') full_page_writes`)).rows[0];
  assert.deepEqual(info,{fsync:'on',synchronous_commit:'on',full_page_writes:'on'});
  t.diagnostic('Local PostgreSQL durability settings: '+JSON.stringify(info));
  const disk=await mkdtemp(join(tmpdir(),'gate01-app-'));
  t.after(()=>rm(disk,{recursive:true,force:true}));
  const engine=join(root,'node_modules','stockfish','bin','stockfish-19-lite-single.js');
  await access(engine);
  const binary=join(disk,'stockfish-uci');
  await writeFile(binary,'#!/bin/sh\nexec '+shellArg(process.execPath)+' '+shellArg(engine)+'\n',{mode:0o700});
  const api=await createTestApi(t,players,fixture.connect);
  const read=async user=>loadHistory(createClient(api.url,api.publishableKey,{
    auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:'Bearer '+user}},
  }),user);
  const history=async (user,id,fen,plies,delta,timeControl,result={winner:null,reason:'agreement'}) => {
    const record=(await read(user)).find(row=>row.id===id);
    assert.ok(record,'game available via normal history client');
    assert.deepEqual(record.result,result);
    assert.equal(record.timeControl,timeControl);
    assert.equal(record.moves.length,plies);
    assert.equal(replay(record.moves).fen(),fen);
    assert.equal(record.delta,delta);
  };
  return {fixture,players,initial,disk,binary,api,history,read,replay,a,b};
}

async function terminal(game) {
  await waitFor(()=>game.white.latest()?.game.result && game.black.latest()?.game.result,'database-confirmed terminal agreement');
  for(const player of [game.white,game.black]) {
    assert.deepEqual(player.latest().game.result,{winner:null,reason:'agreement'});
    assert.equal(player.latest().game.savingResult,undefined);
    assert.equal(player.states.filter(s=>s.game.id===game.id && s.game.result).length,1);
  }
}

async function assertStillPending(game) {
  for(const player of [game.white,game.black]) {
    assert.equal(player.latest().game.result,null);
    assert.equal(player.latest().game.savingResult,true);
    assert.equal(player.states.some(s=>s.game.id===game.id && !!s.game.result),false);
  }
}

async function confirmedOnce(t,db,ctx,id,{wait=110_000}={}) {
  const confirmed=await waitFor(async()=>{
    const row=await gameRow(db,id);
    return row?.settlement_status==='confirmed'&&row;
  },'actual engine and atomic settlement',wait);
  assert.equal(confirmed.engine_status,'reviewed');
  assert.ok(confirmed.engine_positions>=12);
  assert.equal(confirmed.engine_suspicious,false);
  assert.equal(confirmed.rated,true);
  assert.ok(confirmed.white_after!==confirmed.white_before);
  assert.equal(confirmed.white_after+confirmed.black_after,confirmed.white_before+confirmed.black_before);
  const ledger=await ledgerRows(db,id);
  assert.deepEqual(ledger.map(row=>row.delta),[25,25]);
  const after=await dataSnapshots(db,ctx.players);
  for(const row of after) {
    assert.equal(row.balance,25);
    assert.equal(row.balance,row.ledger_balance);
    const side=confirmed.white_id===row.id?'white':'black';
    assert.equal(row.rating,confirmed[side+'_after']);
  }
  assert.equal((await db.query('select count(*)::int n from public.games where id=$1',[id])).rows[0].n,1);
  t.diagnostic('Actual Stockfish 19 lite WASM at depth 18: '+confirmed.engine_positions+' positions; one settled game, two ledger rows.');
  return {confirmed,ledger,after};
}

test('R3-03/04/05/09: exact socket terminal boundary, PostgreSQL outage and stable-ID lost-ACK retry', {timeout:220_000}, async t=>{
  const ctx=await context(t);
  const {fixture,players,initial,disk,binary,api,history,a,b}=ctx;
  let db=fixture.db;
  api.controls.recordMode='hold-ack';
  const app=await startApp(t,api,disk,binary);
  const early=await draw(app,a,b,19);
  await waitFor(()=>api.controls.attempts.some(r=>r.id===early.id&&r.result==='committed-awaiting-ack'),'hold response after actual SQL commit');
  await assertStillPending(early);
  assert.equal((await gameRow(db,early.id)).settlement_status,'ineligible');
  assert.equal((await gameRow(db,early.id)).time_control,'10+0');
  assert.deepEqual(await ledgerRows(db,early.id),[]);
  assert.deepEqual(await dataSnapshots(db,players),initial);
  api.controls.recordMode='normal';
  api.controls.releaseAck();
  await terminal(early);
  await history(a,early.id,early.fen,19,0,'10+0');
  // Leave the ineligible result's engine job pending; the eligible case below
  // is the one expected to be reviewed and receive points.
  await db.query("update public.games set engine_review_ready_at=now()+interval '1 hour' where id=$1",[early.id]);
  early.white.socket.close();
  early.black.socket.close();

  // Play while the DB is reachable for Auth, temporarily hold the result
  // before an SQL write, then physically stop the isolated PostgreSQL process.
  api.controls.recordMode='offline';
  const enough=await draw(app,a,b,20,true);
  await waitFor(()=>api.controls.attempts.some(r=>r.id===enough.id),'initial unavailable write attempt');
  await assertStillPending(enough);
  assert.equal(await gameRow(db,enough.id),undefined);
  await fixture.suspend();
  const attemptsWhileDown=api.controls.attempts.filter(r=>r.id===enough.id).length;
  await waitFor(()=>api.controls.attempts.filter(r=>r.id===enough.id).length>attemptsWhileDown,'same-ID retry while PostgreSQL stopped');
  await assertStillPending(enough);
  await assert.rejects(access(join(disk,'spool')),{code:'ENOENT'});
  db=await fixture.resume();
  await api.reinitialize();
  assert.equal(await gameRow(db,enough.id),undefined);
  assert.deepEqual(await dataSnapshots(db,players),initial);

  api.controls.recordMode='bad-receipt';
  await waitFor(()=>api.controls.attempts.some(r=>r.id===enough.id&&r.result==='bad-receipt'),'wrong-ID protocol response');
  await assertStillPending(enough);
  assert.equal(await gameRow(db,enough.id),undefined);

  api.controls.recordMode='drop-ack';
  await waitFor(()=>api.controls.attempts.some(r=>r.id===enough.id&&r.result==='committed-no-ack'),'actual commit, lost HTTP acknowledgement');
  await assertStillPending(enough);
  const row=await gameRow(db,enough.id);
  assert.equal(row.settlement_status,'pending');
  assert.equal(row.engine_status,'pending');
  assert.equal(row.time_control,'5+3');
  assert.deepEqual(await dataSnapshots(db,players),initial);
  assert.deepEqual(await ledgerRows(db,enough.id),[]);
  enough.white=await app.client(enough.white.id);
  await waitFor(()=>enough.white.latest()?.game.savingResult===true,'same frozen match after reconnect');
  assert.equal(enough.white.latest().game.id,enough.id);
  assert.deepEqual(enough.white.latest().game.moves,opening);
  const attempts=api.controls.attempts.filter(r=>r.id===enough.id);
  assert.ok(attempts.every(r=>r.clock==='5+3'));
  api.controls.recordMode='normal';
  await terminal(enough);
  assert.ok(api.controls.attempts.some(r=>r.id===enough.id&&r.result==='committed'));
  assert.deepEqual(await dataSnapshots(db,players),initial);
  assert.deepEqual(await ledgerRows(db,enough.id),[]);

  // Preserve R2 worker recovery in the new delivery path.
  await waitFor(()=>app.ready('ready'),'Stockfish initially ready');
  const parked=binary+'.parked';
  await rename(binary,parked);
  api.controls.holdClaims=false;
  await waitFor(()=>api.controls.deferrals.includes(enough.id),'a missing engine returned its eligible match lease');
  await waitFor(()=>app.ready('unavailable'),'readiness reflects a lost engine');
  const deferred=await gameRow(db,enough.id);
  assert.equal(deferred.engine_status,'pending');
  assert.equal(deferred.engine_review_attempts,0);
  assert.deepEqual(await dataSnapshots(db,players),initial);
  assert.deepEqual(await ledgerRows(db,enough.id),[]);
  await rename(parked,binary);
  await waitFor(()=>app.ready('ready'),'worker recovered without app restart',45_000);
  const {confirmed,ledger}=await confirmedOnce(t,db,ctx,enough.id);
  for(const user of players) {
    const side=confirmed.white_id===user?'white':'black';
    await history(user,enough.id,enough.fen,20,confirmed[side+'_after']-confirmed[side+'_before'],'5+3');
  }
  await waitFor(()=>[enough.white,enough.black].every(s=>s.updates.some(u=>u.id===enough.id)), 'authoritative rating after terminal receipt');
  await assert.rejects(access(join(disk,'spool')),{code:'ENOENT'});
  assert.deepEqual(await ledgerRows(db,early.id),[]);
  assert.equal(ledger.length,2);
  assert.deepEqual(api.controls.errors,[]);
});

test('R3-06: process loss before a DB commit is not presented as recoverable', {timeout:90_000}, async t=>{
  const ctx=await context(t);
  const {fixture,players,initial,disk,api,a,b}=ctx;
  api.controls.recordMode='offline';
  const app=await startApp(t,api,disk);
  const lost=await draw(app,a,b,20,true);
  await waitFor(()=>api.controls.attempts.some(r=>r.id===lost.id),'the gateway rejected the write');
  await assertStillPending(lost);
  await assert.rejects(access(join(disk,'spool')),{code:'ENOENT'});
  await app.stop('SIGKILL');
  const restored=await fixture.restart();
  await api.reinitialize();
  api.controls.recordMode='normal';
  const next=await startApp(t,api,disk);
  for(const user of [a,b]) {
    const client=await next.client(user);
    await waitFor(()=>client.readied.length,'session reply after restart');
    assert.deepEqual(client.readied,[false]);
    assert.equal((await ctx.read(user)).some(row=>row.id===lost.id),false);
  }
  assert.equal(await gameRow(restored,lost.id),undefined);
  assert.deepEqual(await dataSnapshots(restored,players),initial);
});

test('R3-07/08: DB restores a committed game without a live spool; safe reads of v0 and v1', {timeout:150_000}, async t=>{
  const ctx=await context(t);
  const {fixture,initial,disk,binary,api,a,b,replay,history,players}=ctx;
  api.controls.recordMode='drop-ack';
  let app=await startApp(t,api,disk,binary);
  const surviving=await draw(app,a,b,20);
  await waitFor(()=>api.controls.attempts.some(r=>r.id===surviving.id&&r.result==='committed-no-ack'),'actual committed game before process loss');
  await assertStillPending(surviving);
  await assert.rejects(access(join(disk,'spool')),{code:'ENOENT'});
  assert.deepEqual(await ledgerRows(fixture.db,surviving.id),[]);
  await app.stop('SIGKILL');

  const db=await fixture.restart();
  await api.reinitialize();
  assert.equal((await gameRow(db,surviving.id)).settlement_status,'pending');
  assert.deepEqual(await dataSnapshots(db,players),initial);
  await history(a,surviving.id,surviving.fen,20,0,'10+0');
  await assert.rejects(access(join(disk,'spool')),{code:'ENOENT'});

  // Files here represent an explicitly supplied, preserved spool from R2 or older,
  // not the sole source of durability for the live game above.
  const spool=join(disk,'spool');
  await mkdir(spool,{mode:0o700});
  const legacy=[0,1].map(format=>{
    const id=randomUUID();
    const payload={p_id:id,p_white:a,p_black:b,p_moves:['e4','e5'],p_winner:'w',p_reason:'resign',
      p_rated:false,p_integrity_reason:null,p_engine_status:'not_configured',p_engine_positions:0,
      p_engine_match_rate:0,p_engine_avg_cp_loss:-1,p_engine_suspicious:false};
    const content=JSON.stringify(format===0?payload:{version:1,args:{...payload,p_time_control:'15+5'}})+'\n';
    return {id,format,content,path:join(spool,id+'.json')};
  });
  for(const f of legacy) await writeFile(f.path,f.content,{mode:0o600});
  api.controls.recordMode='offline';
  app=await startApp(t,api,disk,binary);
  for(const f of legacy) {
    await waitFor(()=>api.controls.attempts.some(r=>r.id===f.id),'legacy drain unavailable');
    assert.equal(await readFile(f.path,'utf8'),f.content);
    assert.equal(await gameRow(db,f.id),undefined);
  }
  const sessions=await Promise.all(players.map(id=>app.client(id)));
  for(const c of sessions) {
    await waitFor(()=>c.readied.length,'session reply after restart');
    assert.deepEqual(c.readied,[false]); // history recovered, not a live socket session
  }
  api.controls.recordMode='normal';
  for(const f of legacy) {
    await waitFor(async()=> {
      try { await access(f.path); return false; } catch(error) { if(error.code==='ENOENT')return true; throw error; }
    },'remove old spool only after verified durable receipt');
    const restored=await gameRow(db,f.id);
    assert.equal(restored.settlement_status,'ineligible');
    assert.equal(restored.time_control,f.format===0?null:'15+5');
    assert.equal(api.controls.attempts.find(r=>r.id===f.id&&r.result==='committed').clockSent,f.format===1);
    assert.deepEqual(await ledgerRows(db,f.id),[]);
    await history(a,f.id,replay(['e4','e5']).fen(),2,0,f.format===0?null:'15+5',{winner:'w',reason:'resign'});
  }
  assert.deepEqual(await ledgerRows(db,surviving.id),[]);
  api.controls.holdClaims=false;
  const {ledger,after}=await confirmedOnce(t,db,ctx,surviving.id);
  await waitFor(()=>sessions.every(c=>c.updates.some(u=>u.id===surviving.id)),'confirmed rating delivered after reconnect');
  await app.stop();
  const restarted=await fixture.restart();
  assert.deepEqual(await dataSnapshots(restarted,players),after);
  assert.deepEqual(await ledgerRows(restarted,surviving.id),ledger);
  assert.deepEqual(api.controls.errors,[]);
});
