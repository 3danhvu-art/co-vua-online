import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { makeQaPrivateHandler } from './qa-private-guard.mjs';

const gateOrigin = 'http://127.0.0.1:34121';
const browserOrigin = 'http://127.0.0.1:34122';
const host = new URL(gateOrigin).host;
const path = '/rest/v1/learning_progress';
const a = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const b = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const old = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const fresh = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const bs = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const coreHeaders = [
  'Host', host, 'Origin', browserOrigin, 'Authorization', 'Bearer fixture.marker',
  'X-QA-Other', 'fixture metadata',
];
const positive = {status:'verified', ownerId:a, sessionId:old, role:'authenticated', context:'ordinary'};
const live = {status:'active', ownerId:a, sessionId:old, policy:'current-ordinary'};

function fixture({
  method = 'GET', url = path, rawHeaders = coreHeaders,
  identity = async () => positive,
  state = async () => live, forward, budgetMs,
} = {}) {
  const req = Object.assign(new EventEmitter(), { method, url, rawHeaders: [...rawHeaders], body: { fixture: true } });
  const newResponse = () => Object.assign(new EventEmitter(), {
    writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true; },
    end(body) { this.body = body; this.writableEnded = true; },
    destroy() { this.destroyed = true; },
  });
  const calls = { identity: 0, state: 0, data: 0 };
  const handlers = makeQaPrivateHandler({
    gateOrigin, browserOrigin, budgetMs,
    verifyIdentity: identity === null ? null : async (args) => {
      ++calls.identity;
      return identity(args, req);
    },
    readLiveState: state === null ? null : async (args) => {
      ++calls.state;
      return state(args);
    },
    forwardOriginal: async (original, response) => {
      ++calls.data;
      assert.equal(original, req);
      if (forward) await forward(original);
      response.writeHead(200, {});
      response.end('positive-control');
    },
  });
  return {req, res: null, calls, async run(){
    this.res = newResponse();
    await handlers(req, this.res);
    return this;
  }};
}

function check(result, status, calls) {
  assert.equal(result.res.status, status);
  assert.deepEqual(result.calls, calls);
  if (status !== 200) {
    assert.equal(result.res.headers['Cache-Control'], 'private, no-store');
    assert.ok(!result.res.body.includes('fixture'));
  }
}

const matrix = [
  ['allow read; original GET/query and headers unchanged', 'GET', path + '?select=user_id%2Cpuzzle_rating', false],
  ['allow save; original POST/query/headers and body unchanged', 'POST', path + '?on_conflict=user_id', true],
  ['allow read-only inbox RPC over POST', 'POST', '/rest/v1/rpc/inbox_summary', false],
];
for (const [name, method, url, isWrite] of matrix) test(name, async () => {
  const result = await fixture({
    method, url, state: async ({ownerId, sessionId, ...rest}) => {
      assert.deepEqual([ownerId, sessionId], [a, old]);
      assert.deepEqual(Object.keys(rest), ['signal']);  // no bearer for the live-state reader
      return live;
    },
    forward: async original => {
      assert.equal(original.method, method);
      assert.equal(original.url, url);
      assert.deepEqual(original.rawHeaders, coreHeaders);
      if (isWrite) assert.deepEqual(original.body, { fixture: true });
    },
  }).run();
  check(result, 200, { identity: 1, state: 1, data: 1 });
});

test('same-origin read may omit Origin; host and identity still required', async () => {
  const f = await fixture({rawHeaders: coreHeaders.filter((_, i) => i !== 2 && i !== 3)}).run();
  check(f, 200, { identity: 1, state: 1, data: 1 });
});

for (const [name, method, url] of [
  ['unscoped public/Auth and worker paths are not forwarded here', 'GET', '/auth/v1/user'],
  ['unlisted method on learning is not forwarded', 'PATCH', path],
  ['unlisted method on inbox is not forwarded', 'GET', '/rest/v1/rpc/inbox_summary'],
  ['near-match target is not forwarded', 'GET', path + '/'],
  ['absolute-form target is not forwarded', 'GET', gateOrigin + path],
  ['alternate RPC and settlement are not forwarded', 'POST', '/rest/v1/rpc/record_game_durable_ack'],
]) test(name, async () => {
  check(await fixture({method, url}).run(), 404, { identity: 0, state: 0, data: 0 });
});

for (const [name, rawHeaders] of [
  ['wrong browser origin is not forwarded', coreHeaders.map((x, i) => i === 3 ? gateOrigin : x)],
  ['wrong host is not forwarded', coreHeaders.map((x, i) => i === 1 ? 'other.invalid' : x)],
  ['missing bearer is not forwarded', coreHeaders.filter((_, i) => i !== 4 && i !== 5)],
  ['ambiguous header is not forwarded', [...coreHeaders, 'authorization', 'Bearer another.fixture']],
  ['routing override is not forwarded', [...coreHeaders, 'x-http-method-override', 'PATCH']],
]) test(name, async () => {
  check(await fixture({rawHeaders}).run(), 403, { identity: 0, state: 0, data: 0 });
});

for (const [name, config, status, id, st] of [
  ['missing active lookup is blocked even if /user would succeed', {state: null}, 503, 0, 0],
  ['missing identity lookup is blocked', {identity: null}, 503, 0, 0],
  ['unverified identity is blocked', {identity:async()=>({status:'unknown'})}, 503, 1, 0],
  ['explicitly rejected identity is blocked', {identity:async()=>({status:'denied'})}, 403, 1, 0],
  ['verification missing a trusted session ID is blocked', {identity:async()=>({...positive,sessionId:null})}, 503, 1, 0],
  ['recovery-only identity stays out of app data', {identity:async()=>({...positive,context:'recovery'})}, 403, 1, 0],
  ['inactive session does not read', {state:async()=>({status:'inactive'})}, 403, 1, 1],
  ['inactive session does not save', {method:'POST',state:async()=>({status:'inactive'})}, 403, 1, 1],
  ['inactive session does not call inbox', {method:'POST',url:'/rest/v1/rpc/inbox_summary',state:async()=>({status:'inactive'})}, 403, 1, 1],
  ['state for different owner is blocked', {state:async()=>({...live,ownerId:b})}, 403, 1, 1],
  ['state for different session is blocked', {state:async()=>({...live,sessionId:fresh})}, 403, 1, 1],
  ['existing row without current policy is not sufficient', {state:async()=>({...live,policy:undefined})}, 503, 1, 1],
  ['state interruption is blocked with a generic response', {state:async()=>{throw Error('fixture detail');}}, 503, 1, 1],
  ['unknown active state result is blocked', {state:async()=>({status:'unknown'})}, 503, 1, 1],
]) test(name, async () => {
  check(await fixture(config).run(), status, { identity: id, state: st, data: 0 });
});

test('timeout and later positive response do not forward', async () => {
  let resolveState;
  let noticed;
  const f = fixture({budgetMs:20, state: async ({signal}) => {
    noticed = signal;
    return new Promise(resolve => {resolveState = resolve;});
  }});
  check(await f.run(), 503, {identity:1, state:1, data:0});
  assert.ok(noticed.aborted);
  resolveState(live);
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(f.calls.data, 0);
});

test('late request metadata change causes no forward', async () => {
  const f = fixture({ identity: async (_, req) => {
    req.rawHeaders[5] = 'Bearer later.fixture';
    return positive;
  }});
  check(await f.run(), 403, {identity:1, state:1, data:0});
});

test('no cached allow after loss of state; B and freshly logged-in A still allowed', async () => {
  let active = true;
  const first = fixture({state: async () => active ? live : {status:'inactive'}});
  check(await first.run(), 200, {identity:1,state:1,data:1});
  active = false;
  check(await first.run(), 403, {identity:2,state:2,data:1});
  for (const [ownerId, sessionId] of [[b, bs], [a, fresh]]) {
    check(await fixture({
      identity: async () => ({...positive, ownerId, sessionId}),
      state: async (ids) => {
        assert.deepEqual([ids.ownerId, ids.sessionId], [ownerId, sessionId]);
        return {...live,ownerId,sessionId};
      },
    }).run(), 200, {identity:1,state:1,data:1});
  }
});

test('failed forwarding does not retry a save', async () => {
  const f = fixture({method:'POST', forward:async()=>{throw Error('fixture detail');}});
  check(await f.run(), 502, {identity:1,state:1,data:1});
});
