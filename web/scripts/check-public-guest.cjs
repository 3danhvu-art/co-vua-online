const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { resolve } = require('node:path');
const serve = require('serve-handler');
const { chromium } = require('playwright');

const root = resolve(__dirname, '../dist');
const beta = '/beta-khach/';
const existingKeys = {
  'wc-settings': '{"motion":"full"}',
  'co-vua:audio-settings': '{"sfxEnabled":true}',
  'wc-locale': 'en-US',
  'wc-theme': 'dark',
  'wc-local-facing': 'false',
};
const existingMatch = JSON.stringify({mode:'local',value:JSON.stringify(['e2e4'])});
const csp = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'";

async function main() {
  const builtOrigin = process.env.GUEST_VERIFY_ORIGIN;
  const server = builtOrigin ? null : createServer((request, response) => {
    if (request.url.startsWith(beta)) response.setHeader('Content-Security-Policy', csp);
    serve(request, response, { public: root });
  });
  if (server) await new Promise((res) => server.listen(0, '127.0.0.1', res));
  const origin = builtOrigin || `http://127.0.0.1:${server.address().port}`;
  assert.equal(new URL(origin).origin, origin);
  let browser;
  try {
    const extraArgs = process.env.PLAYWRIGHT_SINGLE_PROCESS ? ['--single-process','--no-zygote','--disable-gpu'] : [];
    browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
      args: ['--no-sandbox','--disable-dev-shm-usage',...extraArgs],
      timeout: 12000,
    });
    const [home, guest] = await Promise.all([fetch(origin+'/'), fetch(origin+beta)]);
    assert.ok(home.ok && guest.ok);
    assert.doesNotMatch(await home.text(), /<title>WeirdChess · Beta 0.1<\/title>/);
    assert.match(await guest.text(), /<title>WeirdChess · Beta 0.1<\/title>/);
    assert.match(guest.headers.get('Content-Security-Policy') || '', /frame-ancestors 'none'/);

    for (const width of [1366, 375]) {
      const touch = width < 400;
      const context = await browser.newContext({ viewport:{width,height:850}, isMobile:touch, hasTouch:touch, locale:'en-US', serviceWorkers:'block' });
      const bad = [], errors = [], missing = [], workers = [];
      await context.route('**/*', request => {
        const u = new URL(request.request().url());
        if (u.origin === origin && (u.pathname.startsWith(beta) || u.pathname.startsWith('/art/') || u.pathname.startsWith('/ui/'))) return request.continue();
        bad.push(request.request().url());
        return request.abort();
      });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      page.on('websocket', s => bad.push(s.url()));
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => {
        if (r.status() >= 400) missing.push([r.status(),new URL(r.url()).pathname]);
        if (r.ok() && r.url().includes(beta+'stockfish/')) workers.push(new URL(r.url()).pathname);
      });
      await page.addInitScript(({existingKeys,existingMatch}) => {
        if (!sessionStorage.getItem('beta-qa-seeded')) {
          for (const [k,v] of Object.entries(existingKeys)) localStorage.setItem(k,v);
          sessionStorage.setItem('co-vua:van-khach',existingMatch);
          sessionStorage.setItem('beta-qa-seeded','1');
        }
      }, {existingKeys,existingMatch});
      const go = (route) => page.goto(origin+beta+'#'+route);
      await page.goto(origin+beta);
      await page.getByRole('heading',{name:'WeirdChess · Beta 0.1'}).waitFor();
      await page.locator('main a[href$="#/guest"]').click();
      await page.locator('main a[href$="#/local/classic"]').click();
      const square = label => page.locator('[aria-label^="Square '+label+'"]');
      const move = async (from,to) => {
        const act=touch?'tap':'click';
        await square(from)[act]();
        await square(to)[act]();
        await page.waitForTimeout(650); // Allow the board to finish changing orientation.
      };
      await move('f2','f3'); await move('e7','e5'); await move('g2','g4'); await move('d8','h4');
      await page.getByText(/checkmate/i).first().waitFor();
      assert.equal(await page.locator('a[href*="/login"]').count(),0);
      await page.reload();
      await page.getByText(/checkmate/i).first().waitFor();
      await go('/settings');
      await page.getByRole('radio',{name:'Reduced',exact:true}).check();
      await page.reload();
      assert.equal(await page.locator('html').getAttribute('data-motion'),'reduce');
      await go('/guide');
      await page.getByRole('heading',{name:'Guide',exact:true}).waitFor();
      for (const route of ['/login','/shop','/events','/play','/local/weird','/bot?mode=weird']) {
        await go(route);
        await page.getByRole('heading',{name:'Not available in this beta'}).waitFor();
      }
      await go('/bot');
      await page.getByRole('button',{name:'White',exact:true}).click();
      await page.getByRole('button',{name:'Start',exact:true}).click();
      try {
        await page.getByText('Your turn',{exact:true}).waitFor();
        await move('e2','e4');
        await page.waitForFunction(() => /Your turn|You are in check/.test(document.querySelector('.wcc-status')?.textContent || '') && document.querySelector('[aria-label^="Square e4,"]'), {}, {timeout:20000});
      } catch (error) {
        console.error({width, status:await page.locator('.wcc-status').textContent(), e4:await square('e4').getAttribute('aria-label'), bad,errors,missing,workers});
        throw error;
      }
      assert.ok(workers.some(p=>p.endsWith('.js')) && workers.some(p=>p.endsWith('.wasm')), workers.join(', '));
      assert.deepEqual(await page.evaluate(keys => Object.fromEntries(Object.keys(keys).map(k=>[k,localStorage.getItem(k)])),existingKeys),existingKeys);
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('co-vua:van-khach')),existingMatch);
      assert.ok(await page.evaluate(()=>sessionStorage.getItem('wc-public-guest:co-vua:van-khach')));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.deepEqual({bad,errors,missing},{bad:[],errors:[],missing:[]});
      console.log(`${width}px PASS: checkmate/reload, Bot JS+WASM, held routes, preferences, no network leaks, main storage unchanged`);
    }
  } finally {
    await browser?.close();
    server?.close();
  }
}
main().catch(error => { console.error(error); process.exitCode=1; });
