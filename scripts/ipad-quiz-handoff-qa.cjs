// V101.493 📲 iPad Quiz round 1A (docs/features/ipad-quiz.md) on the REAL index.html, Firebase stubbed:
//   R1 the 📲 line on a phone quiz card that can be started; the 🛡 line instead on an iPad (820 × 1180 touch, iPadOS UA that
//      says "Macintosh"); nothing on a PC; nothing on a done card; index.html calls IPQ.decorate for every quiz card.
//   R2 the QR is the Connect Google code: web_link_codes/<32 hex> { userId, used:false, expiresAt = now + 15 min }, the link
//      carries &quiz=<id>, the sheet counts 15:00 down and shows ⌛ at 0:00; an account with Google connected gets ?quiz=<id>
//      and no code is written.
//   R3 after Connect Google from such a QR the ✅ card says "Open the quiz" and goes to ?quiz=<id>; ?quiz=<unknown> → toast.
//   R4 a 📌 Home Screen app signs in with signInWithRedirect, Safari with signInWithPopup; back from a redirect with no Google
//      user → "Open this page in Safari to sign in".
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const UA_IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';   // iPadOS Safari
const URL = pathToFileURL(path.resolve('public/index.html')).href;

async function load(browser, opts, initArg) {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript((a) => {
    for (const k of ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen']) localStorage.setItem(k, '1');
    localStorage.setItem('wolfCoachSeen', 'all');
    if (a.standalone) Object.defineProperty(Navigator.prototype, 'standalone', { get: () => true, configurable: true });
    let off = 0; const rn = Date.now; Date.now = () => rn() + off; window.__adv = (ms) => { off += ms; };
    window.__ev = []; window.__sets = {}; window.__docs = {}; window.__user = { uid: 'anon1', isAnonymous: true, providerData: [] };
    const doc = (p) => ({
      set: (d) => { window.__sets[p] = d; return Promise.resolve(); },
      update: (d) => { window.__sets[p + '#u'] = d; return Promise.resolve(); },
      get: () => Promise.resolve(window.__docs[p] ? { exists: true, data: () => window.__docs[p] } : { exists: false, data: () => ({}) }),
      onSnapshot: () => () => {}, collection: (c) => col(p + '/' + c),
    });
    const col = (c) => ({ doc: (id) => doc(c + '/' + id), where: () => col(c), orderBy: () => col(c), limit: () => col(c), get: () => Promise.resolve({ docs: [], empty: true, forEach() {} }), onSnapshot: () => () => {}, add: () => Promise.resolve({ id: 'x' }) });
    function GoogleAuthProvider() {}
    window.firebase = {
      auth: Object.assign(() => ({
        get currentUser() { return window.__user; }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve(), signOut: () => Promise.resolve(),
        signInWithPopup: () => { window.__ev.push('popup'); return Promise.resolve({ user: { uid: 'g1', email: 'g@x.com', providerData: [{ providerId: 'google.com' }] } }); },
        signInWithRedirect: () => { window.__ev.push('redirect'); return Promise.resolve(); },
      }), { GoogleAuthProvider }),
      functions: () => ({ httpsCallable: () => () => Promise.reject(new Error('off')) }),
      firestore: Object.assign(() => ({ collection: col, batch: () => ({ set: (r, d) => r.set(d), update: (r, d) => r.update(d), commit: () => Promise.resolve() }) }),
        { FieldValue: { serverTimestamp: () => 0, arrayUnion: () => 0 }, Timestamp: { fromMillis: (ms) => ({ ms, toMillis: () => ms }) } }),
    };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...x) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...x); };
  }, initArg || {});
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => {
    document.getElementById('main-app').style.setProperty('display', 'block', 'important');
    const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    userId = 'U1'; userProfile = { userId: 'U_raw', displayName: 'มายด์' };
    window.__toasts = []; window.showToast = (m) => window.__toasts.push(m);
  });
  return { ctx, page, errors };
}

const cardLine = (page, startable) => page.evaluate((s) => {
  const card = document.createElement('div');
  card.innerHTML = '<div class="assign-footer">' + (s ? '<button onclick="confirmRunQuiz(\'q1\')">🚀 Start</button>' : '<button onclick="viewQuizAnswers(\'q1\')">View</button>') + '</div>';
  document.body.append(card);
  IPQ.decorate(card, { id: 'q1' });
  const l = card.querySelector('.ipq-line'); card.remove();
  return l ? l.textContent : '';
}, startable);

(async () => {
  const src = fs.readFileSync('public/index.html', 'utf8');
  assert.match(src, /if \(item\.type === 'quiz' && window\.IPQ\) IPQ\.decorate\(card, item\.data\)/, 'R1: every quiz card goes through IPQ.decorate');
  assert.match(src, /<script src="ipad-quiz\.js\?v=V101\.\d+"><\/script>/, 'ipad-quiz.js is loaded');

  const browser = await chromium.launch();
  try {
    // ── phone ──
    const phone = await load(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: UA_IPHONE });
    let p = phone.page;
    assert.equal(await cardLine(p, true), '📲 Do it on an iPad · ทำบน iPad', 'R1: the 📲 line shows on a phone, on a card that can be started');
    assert.equal(await cardLine(p, false), '', 'R1: not on a done card');

    // R2: no Google yet → a one-use 15-minute Connect Google code + &quiz=
    const t0 = await p.evaluate(() => Date.now());
    await p.evaluate(() => IPQ.open('q1'));
    await p.waitForSelector('#ipq-sheet .ipq-qr svg', { timeout: 5000 });
    const r2 = await p.evaluate(() => {
      const key = Object.keys(window.__sets).find((k) => k.startsWith('web_link_codes/'));
      const d = window.__sets[key];
      return { key, userId: d.userId, used: d.used, exp: d.expiresAt.ms, by: d.createdByAuthUid, href: document.querySelector('#ipq-sheet .ipq-url').href, time: document.querySelector('#ipq-sheet .ipq-time').textContent };
    });
    const code = r2.key.split('/')[1];
    assert.match(code, /^[a-f0-9]{32}$/, 'R2: the code has the Connect Google shape');
    assert.equal(r2.userId, 'U1'); assert.equal(r2.used, false, 'R2: one use — written unused'); assert.equal(r2.by, 'anon1');
    assert.ok(Math.abs(r2.exp - t0 - 15 * 60 * 1000) < 5000, 'R2: good for 15 minutes');
    assert.ok(r2.href.endsWith('?link=' + code + '&quiz=q1'), 'R2: the QR link carries the code and the quiz: ' + r2.href);
    assert.ok(/^⏳ 1[45]:\d\d$/.test(r2.time), 'R2: the sheet counts 15:00 down: ' + r2.time);
    await p.evaluate(() => window.__adv(15 * 60 * 1000 + 1000));
    await p.waitForFunction(() => /Expired/.test(document.querySelector('#ipq-sheet .ipq-qr').textContent), null, { timeout: 3000 });
    assert.equal(await p.evaluate(() => document.querySelector('#ipq-sheet .ipq-url')), null, 'R2: an expired QR is gone');
    await p.evaluate(() => IPQ.close());

    // step 5: Google already connected → the plain quiz link, no code written
    await p.evaluate(() => { window.__sets = {}; window.__docs['users/U1'] = { googleLink: { uid: 'g1', email: 'g@x.com' } }; });
    await p.evaluate(() => IPQ.open('q1'));
    await p.waitForSelector('#ipq-sheet .ipq-qr svg', { timeout: 5000 });
    assert.ok((await p.evaluate(() => document.querySelector('#ipq-sheet .ipq-url').href)).endsWith('/index.html?quiz=q1'), 'step 5: ?quiz=<id>');
    assert.equal(await p.evaluate(() => Object.keys(window.__sets).filter((k) => k.startsWith('web_link_codes/')).length), 0, 'step 5: no code written');
    await p.evaluate(() => IPQ.close());

    // R3: ?quiz=<a quiz this account cannot see> → toast
    await p.evaluate(() => { try { applyTabDeepLink(new URLSearchParams('quiz=nope')); } catch (_) { } });
    await p.waitForFunction(() => window.__toasts.some((m) => /not open for you/.test(m)), null, { timeout: 12000 });

    // R4 in Safari: popup
    await p.evaluate(() => { window.__ev = []; signInWithGoogleForBrowser(); });
    await p.waitForFunction(() => window.__ev.length > 0);
    assert.deepEqual(await p.evaluate(() => window.__ev), ['popup'], 'R4: Safari / Chrome keep signInWithPopup');

    // R3: Connect Google from a 📲 QR → "Open the quiz" → ?quiz=<id>
    await p.evaluate((c) => { window.__docs['web_link_codes/' + c] = { userId: 'U1', rawLiffUserId: 'U_raw', displayName: 'มายด์', used: false }; history.replaceState(null, '', location.pathname + '?link=' + c + '&quiz=q1'); }, code);
    await p.evaluate((c) => finishGoogleLink(c, { uid: 'g1', email: 'g@x.com' }), code);
    const btn = await p.evaluate(() => document.getElementById('boot-link-open').textContent);
    assert.match(btn, /^Open the quiz เปิดควิซ/, 'R3: the ✅ card opens the quiz');
    assert.equal(await p.evaluate((c) => window.__sets['user_auth_links/g1'].linkCode, code), code, 'the link doc is written as before');
    await Promise.all([p.waitForURL(/index\.html\?quiz=q1$/), p.evaluate(() => document.getElementById('boot-link-open').click())]);
    assert.deepEqual(phone.errors, [], 'phone: no page errors');
    await phone.ctx.close();

    // ── iPad (Safari) ──
    const ipad = await load(browser, { viewport: { width: 820, height: 1180 }, screen: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, userAgent: UA_IPAD });
    p = ipad.page;
    assert.equal(await p.evaluate(() => cheatDevice.label()), 'iPad · Safari', 'iPadOS "Macintosh" + touch is an iPad');
    assert.equal(await cardLine(p, true), '🛡 Leaving the quiz, split screen and copy are recorded · การออกจากหน้า แบ่งจอ และคัดลอก จะถูกบันทึก', 'step 6: the 🛡 line on an iPad');
    assert.ok(!(await cardLine(p, true)).includes('📲'), 'R1: no 📲 on an iPad');
    await ipad.ctx.close();

    // ── PC ──
    const pc = await load(browser, { viewport: { width: 1366, height: 768 } });
    assert.equal(await cardLine(pc.page, true), '', 'R1: nothing on a PC');
    await pc.ctx.close();

    // ── 📌 Home Screen app ──
    const home = await load(browser, { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, userAgent: UA_IPAD }, { standalone: true });
    p = home.page;
    assert.equal(await p.evaluate(() => cheatDevice.label()), 'iPad · Home Screen');
    await p.evaluate(() => { window.__ev = []; signInWithGoogleForBrowser(); });
    await p.waitForFunction(() => window.__ev.length > 0);
    assert.deepEqual(await p.evaluate(() => window.__ev), ['redirect'], 'R4: the Home Screen app uses signInWithRedirect');
    assert.equal(await p.evaluate(() => sessionStorage.getItem('ipqGoogleRedirect')), 'signin');
    await p.evaluate(() => showSignInChooser());   // back from the redirect, still the anonymous user
    assert.match(await p.evaluate(() => document.getElementById('boot-google-msg').textContent), /Open this page in Safari to sign in/, 'R4: no user back → open in Safari');
    assert.equal(await p.evaluate(() => sessionStorage.getItem('ipqGoogleRedirect')), null, 'the redirect tag is used once');
    assert.deepEqual(home.errors, [], 'home screen: no page errors');
    await home.ctx.close();
  } finally {
    await browser.close();
  }
  console.log('ipad-quiz-handoff-qa: all checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
