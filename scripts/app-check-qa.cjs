// V101.524 🛡️ Turnstile → Firebase App Check, monitor mode (docs/features/app-check.md).
// Proves: (node) functions/app-check-turnstile.js answers every case — good token → App Check token for our web app,
// Cloudflare no / wrong host / no token / Cloudflare down / mint fails / no secret → 4xx-5xx, never a throw; index.js exports
// appCheckTurnstile as a plain HTTPS endpoint with the secret only from Secret Manager. (page) index.html loads the App Check
// SDK + app-check.js after firebase-functions.js and calls start() right after initializeApp, before `const db`; the real
// public/app-check.js on a stubbed real host gets a token through a fake Turnstile + exchange, a failing Turnstile rejects
// (fail-open: Firebase sends without a token) and nothing is ever enforced; on other hosts it stays off. No real network.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const A = require(path.resolve('functions/app-check-turnstile.js'));
const idx = fs.readFileSync('functions/index.js', 'utf8');
const html = fs.readFileSync('public/index.html', 'utf8').replace(/\r\n/g, '\n');
const client = fs.readFileSync('public/app-check.js', 'utf8');

// ---- functions (node) ----
assert.match(idx, /exports\.appCheckTurnstile = onRequest\(\{ secrets: \['TURNSTILE_SECRET'\]/, 'a plain HTTPS endpoint (not onCall: the SDK would wait on itself), secret from Secret Manager');
assert.ok(!/TURNSTILE_SECRET\s*=|0x4AAAAAAA[A-Za-z0-9_-]{20,}/.test(idx + fs.readFileSync('functions/app-check-turnstile.js', 'utf8')), 'no secret value in the code');
assert.equal(A.APP_ID, '1:367076866368:web:9c6559652cb0a78ddce2a5', 'tokens are for the intern web app');
for (const h of ['mlpditto.github.io', 'intern-port.pages.dev', 'mlp-int.work', 'www.mlp-int.work']) assert.ok(A.hostAllowed(h), h + ' allowed');
for (const h of ['evil.com', 'pr-1.intern-port-preview.pages.dev', 'mlp-int.work.evil.com', '', undefined]) assert.ok(!A.hostAllowed(h), String(h) + ' refused');

(async () => {
  const sv = (body, ok = true) => async (u, o) => { sv.last = { u, form: String(o.body) }; if (!ok) throw new Error('down'); return { json: async () => body }; };
  const mint = async (appId, o) => ({ token: 'AC.' + appId, ttlMillis: o.ttlMillis });
  const T = 'x'.repeat(40);
  let f = sv({ success: true, hostname: 'intern-port.pages.dev' });
  let r = await A.exchange({ token: T, ip: '1.2.3.4', secret: 'S', fetchFn: f, mintFn: mint });
  assert.equal(r.status, 200, 'good token → 200'); assert.equal(r.body.token, 'AC.' + A.APP_ID); assert.equal(r.body.ttlMillis, 3600000, '1 hour token');
  assert.equal(sv.last.u, 'https://challenges.cloudflare.com/turnstile/v0/siteverify', 'checked with Cloudflare siteverify');
  assert.match(sv.last.form, /secret=S/); assert.match(sv.last.form, /remoteip=1\.2\.3\.4/);
  r = await A.exchange({ token: T, secret: 'S', fetchFn: sv({ success: false, 'error-codes': ['invalid-input-response'] }), mintFn: mint });
  assert.equal(r.status, 403, 'Cloudflare says no → 403'); assert.deepEqual(r.body.codes, ['invalid-input-response']);
  r = await A.exchange({ token: T, secret: 'S', fetchFn: sv({ success: true, hostname: 'evil.com' }), mintFn: mint });
  assert.deepEqual([r.status, r.body.error], [403, 'wrong host'], 'a token solved on another site → 403');
  r = await A.exchange({ token: '', secret: 'S', fetchFn: f, mintFn: mint }); assert.equal(r.status, 400, 'no token → 400');
  r = await A.exchange({ token: { a: 1 }, secret: 'S', fetchFn: f, mintFn: mint }); assert.equal(r.status, 400, 'not a string → 400');
  r = await A.exchange({ token: T, secret: 'S', fetchFn: sv({}, false), mintFn: mint }); assert.equal(r.status, 502, 'Cloudflare down → 502');
  r = await A.exchange({ token: T, secret: 'S', fetchFn: f, mintFn: async () => { throw new Error('iam'); } }); assert.equal(r.status, 500, 'mint fails → 500');
  r = await A.exchange({ token: T, secret: '', fetchFn: f, mintFn: mint }); assert.deepEqual([r.status, r.body.error], [500, 'not configured'], 'no secret → 500');

  // ---- index.html wiring (static) ----
  const iFn = html.indexOf('firebasejs/8.10.1/firebase-functions.js'), iAc = html.indexOf('firebasejs/8.10.1/firebase-app-check.js'), iJs = html.search(/<script src="app-check\.js\?v=V\d+\.\d+"><\/script>/);
  assert.ok(iFn > 0 && iAc > iFn && iJs > iAc, 'App Check SDK 8.10.1 then app-check.js, after firebase-functions.js');
  const iInit = html.indexOf('firebase.initializeApp(firebaseConfig);'), iStart = html.indexOf('window.ipAppCheck.start()'), iDb = html.indexOf('const db = firebase.firestore();');
  assert.ok(iInit > 0 && iStart > iInit && iStart < iDb, 'start() runs right after initializeApp, before the first Firestore use');
  assert.match(html.slice(iStart - 60, iStart + 120), /try \{ if \(window\.ipAppCheck\) window\.ipAppCheck\.start\(\); \} catch/, 'start() can never break the boot');
  assert.match(html, /<title>Internship Portfolio \(V101\.\d+\)<\/title>/);
  assert.match(client, /SITE_KEY = '0x4AAAAAAGrKbkBR9Wx5dThI'/, 'public site key in the page');
  assert.ok(!/enforce|setTokenAutoRefreshEnabled\(false\)/i.test(client.replace(/\/\/.*$/gm, '')), 'monitor mode: nothing about enforcement in the client');

  // ---- the real public/app-check.js in a browser on a stubbed real host ----
  const b = await chromium.launch();
  async function page(host, ts, ex) {
    const p = await b.newPage();
    const hits = { ts: 0, ex: 0, other: [] };
    await p.route('**/*', async (rt) => {
      const u = rt.request().url();
      if (u === 'https://' + host + '/') return rt.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head><script>' +
        // a fake firebase v8 with the App Check surface the page uses
        'window.__act=[];window.firebase={appCheck:Object.assign(function(){return{activate:function(p,auto){window.__act.push({p:p,auto:auto})}}},{CustomProvider:function(o){this.getToken=o.getToken}})};' +
        '</script><script src="/app-check.js"></script></head><body><p>boot</p><script>window.__started=window.ipAppCheck.start();</script></body></html>' });
      if (u === 'https://' + host + '/app-check.js') return rt.fulfill({ contentType: 'application/javascript', body: client });
      if (u.startsWith('https://challenges.cloudflare.com/turnstile/v0/api.js')) { hits.ts++; return rt.fulfill({ contentType: 'application/javascript', body: ts }); }
      if (u === 'https://us-central1-intern-port-edfa7.cloudfunctions.net/appCheckTurnstile') {
        hits.ex++; hits.exBody = rt.request().postData();
        return rt.fulfill(ex);
      }
      hits.other.push(u); return rt.abort();
    });
    await p.goto('https://' + host + '/');
    return { p, hits };
  }
  const goodTs = 'window.turnstile={render:function(el,o){window.__ts=o;setTimeout(function(){o.callback("ts-token-0123456789")},10);return "w1"},remove:function(){}};';
  const badTs = 'window.turnstile={render:function(el,o){setTimeout(function(){o["error-callback"]("110200")},10);return "w1"},remove:function(){}};';
  const okEx = { status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ token: 'AC-TOKEN', ttlMillis: 3600000 }) };

  {   // a real host: activated with auto-refresh, the token comes from the exchange
    const { p, hits } = await page('intern-port.pages.dev', goodTs, okEx);
    assert.equal(await p.evaluate(() => window.__started), true, 'on intern-port.pages.dev start() activates');
    const act = await p.evaluate(() => window.__act.map((a) => ({ auto: a.auto, has: typeof a.p.getToken })));
    assert.deepEqual(act, [{ auto: true, has: 'function' }], 'activate(CustomProvider, auto-refresh) once');
    assert.equal(hits.ts, 0, 'Turnstile is not loaded at boot (lazy, never slows the page)');
    const t0 = Date.now();
    const tok = await p.evaluate(() => window.__act[0].p.getToken());
    assert.equal(tok.token, 'AC-TOKEN', 'getToken → the exchanged App Check token');
    assert.ok(tok.expireTimeMillis >= t0 + 3600000 - 5000 && tok.expireTimeMillis <= Date.now() + 3600000 + 5000, 'expires in about 1 hour');
    assert.deepEqual(JSON.parse(hits.exBody), { token: 'ts-token-0123456789' }, 'the Turnstile token is POSTed to appCheckTurnstile');
    assert.equal(await p.evaluate(() => window.__ts.sitekey), '0x4AAAAAAGrKbkBR9Wx5dThI');
    assert.equal(await p.evaluate(() => document.querySelectorAll('body > div').length), 0, 'the hidden Turnstile box is removed after use');
    await p.evaluate(() => window.__act[0].p.getToken());
    assert.equal(hits.ex, 2, 'every renewal makes a fresh Turnstile token (single use)');
    assert.deepEqual(hits.other, [], 'no other network');
    await p.close();
  }
  {   // Turnstile fails → getToken rejects (Firebase then sends without a token), the page keeps working
    const { p, hits } = await page('mlpditto.github.io', badTs, okEx);
    const res = await p.evaluate(() => window.__act[0].p.getToken().then(() => 'resolved', (e) => 'rejected ' + e.message));
    assert.match(res, /^rejected turnstile 110200/, 'a failed check rejects, it does not hang');
    assert.equal(hits.ex, 0, 'no exchange without a Turnstile token');
    assert.deepEqual(await p.evaluate(() => [window.ipAppCheck.state.fail, document.body.innerText.trim()]), [1, 'boot'], 'fail counted, page untouched');
    await p.close();
  }
  {   // the exchange says 403 → rejects
    const { p } = await page('mlp-int.work', goodTs, { status: 403, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"error":"wrong host"}' });
    assert.match(await p.evaluate(() => window.__act[0].p.getToken().then(() => 'resolved', (e) => e.message)), /exchange 403 wrong host/);
    await p.close();
  }
  for (const host of ['localhost', 'pr-7.intern-port-preview.pages.dev']) {   // off elsewhere: QA, previews
    const { p, hits } = await page(host, goodTs, okEx);
    assert.deepEqual(await p.evaluate(() => [window.__started, window.__act.length, window.ipAppCheck.state.on]), [false, 0, false], host + ': App Check stays off');
    assert.equal(hits.ts + hits.ex, 0, host + ': never calls Cloudflare or the exchange');
    await p.close();
  }
  await b.close();
  console.log('app-check-qa: all passed');
})().catch((e) => { console.error(e); process.exit(1); });
