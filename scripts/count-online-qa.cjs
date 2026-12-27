// V101.429 🧊 Count Fast with friends on the REAL index.html — two phones (two logins) playing through the REAL referee
// (functions/room-act.js → room-count.js runs here in node on a small in-memory Firestore; the pages reach it through exposeFunction
// and their listeners poll it). Proves: the 🤖 Solo │ 🌐 Friends rail; the host opens a room (code, 📤 hands over ?count=<code>), a
// friend joins by the code, only the host starts with 🟥 / 🧊 and 🥄; both phones draw the SAME picture from the room seed; my answer
// shows only to me, the other phone sees that I answered; when both answered the reveal shows each answer ✓ / ✗ and the right one; only
// the host goes on; time up → the reveal with no answers; 🏳 leaving takes me back to the rooms; played to the end: the ranking,
// ⬅ Rooms, game_plays count 'live'; 360 px fits.
// V101.442 🎵 music in a room (count.js plays it while the window is open): on for both phones in the room, 🔊 / 🔇 in the room's
// header too (320 px still fits), on after 🏳 back to the rooms, off when the game is closed.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const R = require(path.resolve('functions/room-act.js'));

const store = new Map(); let auto = 0;
const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const snap = (p) => ({ id: p.split('/').pop(), exists: store.has(p), data: () => clone(store.get(p)), ref: docRef(p) });
function docRef(p) { return { id: p.split('/').pop(), path: p, get: async () => snap(p), set: async (v) => { store.set(p, clone(v)); }, update: async (v) => { store.set(p, Object.assign(clone(store.get(p)) || {}, clone(v))); }, collection: (n) => colRef(p + '/' + n) }; }
function colRef(p, filters, lim) {
  filters = filters || [];
  return { doc: (id) => docRef(p + '/' + (id || ('room' + String(++auto).padStart(8, '0')))), where: (f, op, v) => colRef(p, filters.concat([[f, v]]), lim), limit: (n) => colRef(p, filters, n),
    get: async () => { let docs = [...store.keys()].filter((k) => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).filter((k) => filters.every(([f, v]) => (store.get(k) || {})[f] === v)).map(snap); if (lim) docs = docs.slice(0, lim); return { empty: !docs.length, docs }; } };
}
const db = { collection: (n) => colRef(n), runTransaction: async (fn) => { const w = []; const tx = { get: (r) => r.get(), set: (r, v) => w.push(() => r.set(v)), update: (r, v) => w.push(() => r.update(v)) }; const out = await fn(tx); for (const f of w) await f(); return out; } };
class HttpsError extends Error { constructor(code, msg, details) { super(msg); this.code = code; this.details = details; } }
for (const [a, u, n] of [['authA', 'UA', 'Mint'], ['authB', 'UB', 'Poom']]) { store.set('user_auth_links/' + a, { effectiveUserId: u, verified: true, verifiedUserId: u }); store.set('users/' + u, { nickName: n }); }
let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

async function phone(browser, auth) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.errors = errors;
  page.on('dialog', (d) => d.accept());
  await page.exposeFunction('__roomAct', async (data) => { try { return { ok: await R.handle({ auth: { uid: auth }, data }, { db, HttpsError, now: Date.now(), rand }) }; } catch (e) { return { err: { code: e.code, details: e.details, message: e.message } }; } });
  await page.exposeFunction('__doc', (p) => (store.has(p) ? clone(store.get(p)) : null));
  await page.exposeFunction('__list', (col, uid) => [...store.keys()].filter((k) => k.startsWith(col + '/') && !k.slice(col.length + 1).includes('/') && (store.get(k).authUids || []).includes(uid)).map((k) => Object.assign({ __id: k.split('/').pop() }, clone(store.get(k)))));
  await page.addInitScript((auth) => {
    for (const k of ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'countAnimSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'sbTourSeen', 'llTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    localStorage.setItem('llSound', 'off'); localStorage.setItem('intern_theme', 'off');
    window.__clip = null; window.__logs = [];
    window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
    window.__bgm = () => window.__auds.find((a) => /count-bgm/.test(a.src));
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.__clip = t; return Promise.resolve(); } }, configurable: true });
    const poll = (get, cb) => { let last = '@'; const f = async () => { const v = await get(); const j = JSON.stringify(v); if (j !== last) { last = j; cb(v); } }; f(); const t = setInterval(f, 100); return () => clearInterval(t); };
    const docApi = (p) => ({ onSnapshot: (cb) => poll(() => window.__doc(p), (v) => cb({ exists: !!v, data: () => v })), collection: (n) => ({ doc: (id) => docApi(p + '/' + n + '/' + id) }) });
    const fake = { collection: (c) => ({ doc: (id) => docApi(c + '/' + id), where: (f, op, uid) => ({ onSnapshot: (cb) => poll(() => window.__list(c, uid), (v) => cb({ docs: v.map((x) => ({ id: x.__id, data: () => x })) })) }), add: () => Promise.resolve() }) };
    window.firebase = { auth: () => ({ currentUser: { uid: auth }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }),
      functions: () => ({ httpsCallable: (name) => (d) => (name === 'roomAct' ? window.__roomAct(d).then((r) => { if (r.err) { const e = new Error(r.err.message); e.code = r.err.code; e.details = r.err.details; throw e; } return { data: r.ok }; }) : Promise.reject(new Error('off'))) }),
      firestore: Object.assign(() => fake, { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  }, auth);
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); window.db = window.db || firebase.firestore();
    const s = GameLog.see; GameLog.see = function (g, x) { if (x && x.done) window.__logs.push({ g, mode: x.mode, win: x.win, score: x.score }); return s.apply(this, arguments); }; });
  return page;
}
const text = (p, sel) => p.$eval(sel, (e) => e.textContent.replace(/\s+/g, ' ').trim());
const until = (p, fn, arg) => p.waitForFunction(fn, arg, { timeout: 8000 });


(async () => {
  const browser = await chromium.launch();
  const A = await phone(browser, 'authA'), B = await phone(browser, 'authB');
  const roomKey = () => [...store.keys()].find((k) => /^rooms\/[^/]+$/.test(k) && store.get(k).game === 'count' && store.get(k).status !== 'done');
  const late = (rk) => { store.set(rk, Object.assign(clone(store.get(rk)), { turnDeadline: Date.now() - 100 })); };
  const C = require(path.resolve('public/count-rules.js'));
  const shotC = (X, n) => (process.env.COUNT_SHOTS ? X.locator('#countModal .modal-content').screenshot({ path: path.join(process.env.COUNT_SHOTS, n + '.png') }) : null);

  // the rail: 🤖 Solo stays, 🌐 Friends shows the rooms
  await A.evaluate(() => { countOpen(); });
  assert.deepEqual(await A.$$eval('#cg-with button', (b) => b.map((x) => x.textContent + (x.classList.contains('on') ? '*' : ''))), ['🤖 Solo*', '🌐 Friends']);
  assert.ok(await A.$('#cg-rect'), 'solo is still there');
  await A.click('#cg-friends'); await until(A, () => !!document.getElementById('cgo-new'));
  assert.equal(!!(await A.$('#cg-rect')), false); assert.equal(await text(A, '#cgo-new'), '＋ New room · ⚡ live');
  assert.deepEqual(await A.$eval('#cgo-key', (e) => [e.textContent, /[฀-๿]/.test(e.title) && /[가-힯]/.test(e.title)]), ['👥 2–9 · the same 5 pictures · ⏱ 30 s each', true]);
  await A.click('#cgo-new'); await until(A, () => !!document.getElementById('cgo-roomcode'));
  const code = (await text(A, '#cgo-roomcode')).replace(/\D/g, '');
  assert.match(code, /^\d{4}$/);
  await A.click('#cgo-invite'); await until(A, () => !!window.__clip);
  assert.ok((await A.evaluate(() => window.__clip)).includes('?count=' + code), '📤 the invite carries ?count=<code>');
  assert.ok(await A.$eval('#cgo-start', (b) => b.disabled), 'needs 2');
  await shotC(A, 'lobby-alone');

  // B joins by the code; only the host starts; the host picks 🧊 and 🥄🥄🥄
  await B.evaluate(() => { countOpen(); CG.online(1); });
  await until(B, () => !!document.getElementById('cgo-code'));
  await B.fill('#cgo-code', code); await B.click('#cgo-join');
  await until(B, () => !!document.getElementById('cgo-wait'));
  await until(A, () => document.querySelectorAll('#cgo-seats .cgo-f').length === 2);
  assert.equal(!!(await B.$('#cgo-start')), false, 'only the host starts');
  await A.click('#cgo-m-cube'); await A.click('#cgo-lv3');
  await shotC(A, 'countroom-lobby');
  await A.click('#cgo-start');
  await until(A, () => !!document.getElementById('cg-ask')); await until(B, () => !!document.getElementById('cg-ask'));
  const rk = roomKey(); let g = store.get(rk).g;
  assert.deepEqual([g.mode, g.lv, g.q, g.phase], ['cube', 3, 0, 'ask']);

  // both phones draw the same picture from the room's seed
  const figA = await A.$eval('#cg-fig', (e) => e.innerHTML), figB = await B.$eval('#cg-fig', (e) => e.innerHTML);
  assert.equal(figA, figB, 'the same picture on both phones');
  const want = C.count(C.picture('cube', C.LV[3][0], g.seeds[0]));
  assert.match(await text(A, '#cgo-sec'), /^⏱ 0:[23]\d$/, '30 s by the room clock');
  // 🎵 the music plays in the room on both phones; 🔇 / 🔊 sit in the room's header
  const on = (X) => X.evaluate(() => !!(window.__bgm() && !window.__bgm().paused && window.__bgm().loop && window.__bgm().volume === 0.25));
  assert.ok(await on(A) && await on(B), 'music on in the room, both phones');
  assert.ok(await B.$('#countModal .cg-top #cg-snd'), '🔊 in the room header');
  await B.click('#cg-snd'); assert.equal(await B.evaluate(() => window.__bgm().paused), true, '🔇 in the room stops it');
  await B.click('#cg-snd'); assert.ok(await on(B), '🔊 starts it again');
  await A.setViewportSize({ width: 320, height: 640 });
  assert.ok(await A.evaluate(() => { const t = document.querySelector('#countModal .cg-top'); return t.scrollWidth <= t.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth; }), '320 px: the room header fits');
  await A.setViewportSize({ width: 390, height: 844 });
  await shotC(A, 'countroom-question');

  // A answers right: only "who" shows; B answers wrong → the reveal on both
  for (const d of String(want)) await A.click('#countModal .cg-pad button:text-is("' + d + '")');
  await A.click('#cgo-ok');
  await until(A, () => !!document.getElementById('cgo-mine'));
  assert.match(await text(A, '#cgo-mine'), new RegExp('^📨 ' + want + ' · waiting'));
  await until(B, () => document.querySelector('#cgo-sent .cgo-f.ok') !== null);
  assert.equal(await B.$$eval('#cgo-sent .cgo-f.ok', (e) => e.length), 1, 'B sees A has answered');
  assert.ok(!(await B.$eval('#countModal', (e) => e.textContent)).includes('📨'), 'B does not see what A answered');
  const wrong = want + 1;
  await B.evaluate((w) => { String(w).split('').forEach((d) => CGOnline.key(+d)); }, wrong);
  await B.evaluate(() => CGOnline.ok());
  await until(A, () => !!document.getElementById('cgo-res')); await until(B, () => !!document.getElementById('cgo-res'));
  const rowsA = await A.$$eval('#cgo-res .cgo-r', (r) => r.map((x) => x.querySelector('.a').textContent));
  assert.deepEqual(rowsA, ['✓ ' + want, '✗ ' + wrong], 'the reveal: each answer, ✓ / ✗');
  assert.equal(await text(A, '#cgo-truth'), '= ' + want);
  assert.ok(await A.$('#cgo-next'), 'the host goes on'); assert.equal(!!(await B.$('#cgo-next')), false); assert.match(await text(B, '#cgo-wait'), /^⏳ Host/);
  await shotC(A, 'countroom-reveal');

  // question 2: nobody answers → the time runs out → the reveal with no answers
  await A.click('#cgo-next'); await until(B, () => !!document.getElementById('cg-ask')); await until(A, () => !!document.getElementById('cg-ask'));
  assert.equal(store.get(rk).g.q, 1);
  late(rk); await until(A, () => !!document.getElementById('cgo-res'));
  assert.deepEqual(await A.$$eval('#cgo-res .cgo-r .a', (r) => r.map((x) => x.textContent)), ['⏱', '⏱'], 'time up: no answers');

  // B leaves: A plays on alone to the end
  await B.evaluate(() => CGOnline.resign()); await until(B, () => !!document.getElementById('cgo-new'));
  assert.ok(await on(B), 'back at the rooms: the window is still open, the music goes on');
  await B.evaluate(() => CG.close()); assert.equal(await B.evaluate(() => window.__bgm().paused), true, '✕ closing the game stops it');
  for (let q = 2; q < 5; q++) {
    await A.evaluate(() => CGOnline.next()); await until(A, (q) => !!document.getElementById('cg-ask') || (window.CGOnline && CGOnline._st().room && CGOnline._st().room.g.q === q), q);
    await until(A, () => !!document.getElementById('cg-ask'));
    g = store.get(rk).g; const n = C.count(C.picture(g.mode, C.LV[g.lv][g.q], g.seeds[g.q]));
    await A.evaluate((n) => { String(n).split('').forEach((d) => CGOnline.key(+d)); CGOnline.ok(); }, n);
    await until(A, () => !!document.getElementById('cgo-res'));
  }
  await A.evaluate(() => CGOnline.next());
  await until(A, () => !!document.getElementById('cgo-rank'));
  assert.match(await text(A, '#cgo-final'), /^🏆 You win/);
  assert.ok(await A.$('#cgo-rooms'), '⬅ Rooms at the end');
  await until(A, () => window.__logs.some((x) => x.g === 'count'));
  const log = await A.evaluate(() => window.__logs.find((x) => x.g === 'count'));
  assert.deepEqual([log.mode, log.win], ['live', 'w'], 'game_plays: count, live');
  assert.ok(await on(A), 'music on to the end of the room game');

  // fits 360 × 640
  for (const X of [A]) { await X.setViewportSize({ width: 360, height: 640 }); assert.ok(await X.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '360 px: nothing sideways'); }
  await A.evaluate(() => CG.close()); assert.equal(await A.evaluate(() => window.__bgm().paused), true, '✕ closing the game in a room stops the music');
  assert.deepEqual(A.errors, []); assert.deepEqual(B.errors, []);
  await browser.close();
  console.log('count-online-qa: OK — 🤖 Solo │ 🌐 Friends rail; room code, 📤 ?count=, join by code, host picks 🧊 🥄🥄🥄 and starts; both phones draw the same picture from the room seed, ⏱ 30 s; answers stay hidden (only who), the reveal shows each ✓ / ✗ and the answer; only the host goes on; time up → no answers; 🏳 leave; played to the end: ranking, ⬅ Rooms, game_plays count live; 360 px');
})().catch((e) => { console.error(e); process.exit(1); });
