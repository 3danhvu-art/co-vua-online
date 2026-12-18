// Disposable WEB-N1 adapter. Does not start a server, perform I/O, or interpret JWTs.
import { performance } from 'node:perf_hooks';

const pathRoles = new Map([
  ['GET /rest/v1/learning_progress', 'learning-read'],
  ['POST /rest/v1/learning_progress', 'learning-save'],
  ['POST /rest/v1/rpc/inbox_summary', 'inbox-summary'],
]);
const distinctHeaders = new Set(['host', 'origin', 'authorization']);
const forbiddenHeaders = new Set([
  'x-http-method-override', 'x-http-method', 'x-method-override',
  'x-original-url', 'x-rewrite-url', 'x-forwarded-method',
]);
const uid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const emptyUid = '00000000-0000-0000-0000-000000000000';

function knownUid(value) {
  return typeof value === 'string' && uid.test(value) && value !== emptyUid;
}

function loopbackOrigin(value) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol)
      || !['127.0.0.1', '[::1]'].includes(url.hostname) || value !== url.origin) {
    throw new TypeError('QA guard needs a canonical numeric loopback origin');
  }
  return url;
}

function inspect(req, expectedHost, expectedOrigin) {
  const { method, url, rawHeaders } = req;
  if (typeof url !== 'string' || url.length > 8192 || /[\u0000-\u0020\u007f\\#]/.test(url)) {
    return { deny: 404 };
  }
  const query = url.indexOf('?');
  const path = query === -1 ? url : url.slice(0, query);
  const route = pathRoles.get(method + ' ' + path);
  if (!route) return { deny: 404 };
  if (!Array.isArray(rawHeaders) || rawHeaders.length % 2 !== 0) return { deny: 403 };
  const headers = new Map();
  for (let i = 0; i < rawHeaders.length; i += 2) {
    const name = rawHeaders[i];
    const value = rawHeaders[i + 1];
    if (typeof name !== 'string' || typeof value !== 'string') return { deny: 403 };
    const key = name.toLowerCase();
    if (forbiddenHeaders.has(key)) return { deny: 403 };
    if (!distinctHeaders.has(key)) continue;
    if (headers.has(key)) return { deny: 403 };
    headers.set(key, value);
  }
  const authorization = headers.get('authorization');
  const origin = headers.get('origin');
  if (headers.get('host') !== expectedHost || (origin !== undefined && origin !== expectedOrigin)
      || !authorization || authorization.length > 8192
      || !/^Bearer [A-Za-z0-9._~-]+$/i.test(authorization)) return { deny: 403 };
  return { route, method, url, authorization, origin };
}

function reject(res, status) {
  if (res.destroyed || res.writableEnded) return;
  if (res.headersSent) {
    res.destroy();
    return;
  }
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store',
  });
  res.end(JSON.stringify({ error: status === 404 ? 'qa_route_not_enabled' : 'qa_private_access_unavailable' }));
}

/**
 * verifyIdentity({authorization, signal}) => {status:'verified', ownerId, sessionId, role:'authenticated',
 *   context:'ordinary'} | {status:'denied'} | {status:'unknown'}
 * readLiveState({ownerId, sessionId, signal}) => {status:'active', ownerId, sessionId,
 *   policy:'current-ordinary'} | {status:'inactive'} | {status:'unknown'}
 *
 * Both adapters are trusted, same-environment, current and uncached. A generic
 * /user 200, unverified claims or a session row alone cannot implement both.
 * forwardOriginal(req,res) must use a fixed local PostgREST destination and
 * preserve original caller auth, search params, other end-to-end metadata and body.
 * This module supplies no fallback upstream, application or Auth proxy.
 */
export function makeQaPrivateHandler({
  gateOrigin, browserOrigin = gateOrigin, verifyIdentity, readLiveState, forwardOriginal, budgetMs = 1500,
}) {
  const gateway = loopbackOrigin(gateOrigin);
  const browser = loopbackOrigin(browserOrigin);
  if (typeof forwardOriginal !== 'function' || !Number.isInteger(budgetMs)
      || budgetMs < 1 || budgetMs > 5000) throw new TypeError('Invalid QA gateway setup');

  return async function handle(req, res) {
    const initial = inspect(req, gateway.host, browser.origin);
    if (initial.deny) return reject(res, initial.deny);
    if (typeof verifyIdentity !== 'function' || typeof readLiveState !== 'function') return reject(res, 503);

    const controller = new AbortController();
    const start = performance.now();
    const cancel = () => controller.abort();
    req.once?.('aborted', cancel);
    res.once?.('close', cancel);
    const timer = setTimeout(cancel, budgetMs);
    const canceled = new Promise(resolve => {
      if (controller.signal.aborted) resolve(503);
      else controller.signal.addEventListener('abort', () => resolve(503), { once: true });
    });

    async function decision() {
      const signal = controller.signal;
      if (req.aborted || res.destroyed || signal.aborted) return 503;
      const identity = await verifyIdentity({ authorization: initial.authorization, signal });
      if (identity?.status === 'denied') return 403;
      if (identity?.status !== 'verified'
          || !knownUid(identity.ownerId) || !knownUid(identity.sessionId)) return 503;
      const { ownerId, sessionId } = identity;
      if (identity.role !== 'authenticated' || identity.context !== 'ordinary') return 403;
      if (signal.aborted) return 503;
      const state = await readLiveState({ ownerId, sessionId, signal });
      if (state?.status === 'inactive') return 403;
      if (state?.status !== 'active' || state.policy !== 'current-ordinary'
          || !knownUid(state.ownerId) || !knownUid(state.sessionId)) return 503;
      return state.ownerId === ownerId && state.sessionId === sessionId ? 200 : 403;
    }

    let status;
    try {
      status = await Promise.race([decision(), canceled]);
      if (controller.signal.aborted || performance.now() - start >= budgetMs || req.aborted || res.destroyed) {
        status = 503;
      }
    } catch {
      status = 503;
    } finally {
      clearTimeout(timer);
      req.off?.('aborted', cancel);
      res.off?.('close', cancel);
    }
    if (status !== 200) return reject(res, status);
    const end = inspect(req, gateway.host, browser.origin);
    if (end.deny || ['route', 'method', 'url', 'authorization', 'origin'].some(k => end[k] !== initial[k])) {
      return reject(res, 403);
    }
    // Single forward, no recreation/upgrade of request authority and no retries.
    try {
      await forwardOriginal(req, res);
    } catch {
      // Do not attempt to retry unknown writes or expose adapter errors.
      return reject(res, 502);
    }
  };
}
