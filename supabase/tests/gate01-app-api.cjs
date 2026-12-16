// A loopback-only HTTP facade used by the Gate 01 integration fixtures.
// It parses only the actual application's synthetic API requests and delegates
// domain behavior/RLS to migrated PostgreSQL. It is not a PostgREST emulator.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { once } = require('node:events');

const serviceKey = 'gate01-synthetic-service-key';
const publishableKey = 'gate01-synthetic-publishable-key';
const recordKeys = ['p_id','p_white','p_black','p_moves','p_winner','p_reason','p_rated','p_integrity_reason',
  'p_engine_status','p_engine_positions','p_engine_match_rate','p_engine_avg_cp_loss','p_engine_suspicious','p_time_control'];

async function createTestApi(t, ids, connect) {
  let service, user;
  // The real Supabase key/URL are never read by this harness.
  const initialize = async () => {
    service = await connect();
    await service.query('set role service_role');
    user = await connect();
  };
  await initialize();
  const controls = { holdClaims: true, claims:0, deferrals:[], recordMode: 'normal', attempts: [], errors: [], releaseAck:null };
  const authIds = new Set(ids);
  const json = (res,body,status=200) => {
    res.writeHead(status, {'content-type':'application/json'});
    res.end(JSON.stringify(body));
  };
  const asUser = (token) => {
    assert.ok(authIds.has(token), 'synthetic player required');
    return token;
  };
  // Serialize per-connection JWT context and read only its user's permitted records.
  let userReads = Promise.resolve();
  function ownRows(token,sql,values=[]) {
    const request = userReads.then(async () => {
      await user.query('begin');
      try {
        await user.query('set local role authenticated');
        await user.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:token})]);
        return (await user.query(sql,values)).rows;
      } finally { await user.query('rollback'); }
    });
    userReads = request.catch(()=>{});
    return request;
  }
  const api = createServer(async (req,res) => {
    let route;
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      route = url.pathname;
      const token = (req.headers.authorization || '').replace(/^Bearer /,'');
      const eq = name => (url.searchParams.get(name) || '').slice(3);
      if (route === '/auth/v1/user' && req.method === 'GET') {
        const id = asUser(token);
        return json(res, { id, aud:'authenticated', role:'authenticated', email:'test@weirdchess.invalid' });
      }
      if (route === '/rest/v1/profiles' && req.method === 'GET') {
        const id = asUser(token);
        assert.equal(eq('id'),id);
        return json(res, await ownRows(id,'select display_name,rating,avatar,frame from public.profiles where id=$1',[id]));
      }
      if (route === '/rest/v1/games' && req.method === 'GET') {
        const id = asUser(token);
        return json(res, await ownRows(id,`select g.*,
          json_build_object('display_name',w.display_name) as white,
          json_build_object('display_name',b.display_name) as black
          from public.games g
          left join public.profiles w on w.id=g.white_id
          left join public.profiles b on b.id=g.black_id
          order by g.finished_at desc limit 50`));
      }
      assert.equal(token, serviceKey, 'synthetic service key required');
      assert.equal(req.method,'POST');
      const args = await readJson(req);
      switch (route) {
        case '/rest/v1/rpc/record_game_durable': {
          const attempt={id:args.p_id,result:'reached',clock:args.p_time_control,clockSent:Object.hasOwn(args,'p_time_control')};
          controls.attempts.push(attempt);
          if (controls.recordMode === 'offline') return json(res,{message:'Local DB transport unavailable'},503);
          if (controls.recordMode === 'bad-receipt') {
            attempt.result='bad-receipt';
            return json(res,{game_id:'00000000-0000-4000-8000-000000000001',white_before:1200,
              white_after:1200,black_before:1200,black_after:1200});
          }
          const mode=controls.recordMode;
          const row=(await service.query(
            'select * from public.record_game_durable($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)',
            recordKeys.map(key=>args[key]),
          )).rows[0];
          attempt.result='committed';
          if (mode === 'hold-ack') {
            attempt.result='committed-awaiting-ack';
            await new Promise(resolve=>{controls.releaseAck=resolve;});
            attempt.result='committed';
          }
          if (mode === 'drop-ack') {
            attempt.result='committed-no-ack';
            req.socket.destroy();
            return;
          }
          return json(res,row);
        }
        case '/rest/v1/rpc/claim_engine_review':
          controls.claims++;
          return json(res,controls.holdClaims ? [] : (await service.query('select * from public.claim_engine_review()')).rows);
        case '/rest/v1/rpc/renew_engine_review':
          return json(res,(await service.query('select public.renew_engine_review($1,$2) ok',
            [args.p_game_id,args.p_lease_id])).rows[0].ok);
        case '/rest/v1/rpc/defer_engine_review': {
          const row=(await service.query('select public.defer_engine_review($1,$2) ok',
            [args.p_game_id,args.p_lease_id])).rows[0];
          if (row.ok) controls.deferrals.push(args.p_game_id);
          return json(res,row.ok);
        }
        case '/rest/v1/rpc/complete_engine_review':
          return json(res,(await service.query('select public.complete_engine_review($1,$2,$3,$4) ok',
            [args.p_game_id,args.p_lease_id,args.p_result,args.p_retry_seconds])).rows[0].ok);
        case '/rest/v1/rpc/latest_match_settlements': {
          const rows=(await service.query('select * from public.latest_match_settlements($1,$2)',[args.p_users,args.p_game])).rows;
          return json(res, rows.map(row=>({...row,settlement_version:Number(row.settlement_version)})));
        }
        default:
          return json(res,{message:'Unexpected synthetic API route'},404);
      }
    } catch (e) {
      controls.errors.push({route,message:e.message});
      if (!res.destroyed) json(res,{message:'Synthetic API error'},500);
    }
  });
  api.listen(0,'127.0.0.1');
  await once(api,'listening');
  t.after(async () => {
    controls.releaseAck?.();
    const closed = once(api,'close');
    api.close();
    api.closeAllConnections();
    await closed;
  });
  return {controls, reinitialize:initialize,
    url:`http://127.0.0.1:${api.address().port}`,serviceKey,publishableKey};
}

async function readJson(req) {
  const chunks=[];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

module.exports = { createTestApi };
