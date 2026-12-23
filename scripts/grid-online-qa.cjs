// V101.507 ♟ Blind Grid with a friend (docs/features/blind-grid-room.md) on the REAL index.html — two phones (390 px and 320 px)
// playing through the REAL referee (functions/room-act.js → room-grid.js runs here in node on a small in-memory Firestore; the pages
// reach it through exposeFunction and their listeners poll it). Proves: 🤖 Bots │ 🌐 Friends (bots still there); ＋ New room (code,
// 📤 hands over ?grid=<code>); a friend joins by the code; a 3rd phone is refused "Room full (2)"; only the host starts; each phone
// paints itself 🔵 and the other 🟠 with the other's name; a seal shows ✅ on the other phone and never where; the flip on both;
// out of time = the last tapped square without 🛡 (⏱ on both lines); ✕ and back = the same round; 12 rounds → the result on both
// (my seat's score first, ⬅ Rooms, no bots' Top 5), each registered phone logs one game_plays grid · live; 🏳 Leave game asks, the
// leaver sees "You left", the other "You win · Opponent left", nobody logs; the host's ✕ Close room closes the waiting room;
// the play screen fits 320 px with squares ≥ 48 px. Owner 2026-12-09: 🏳 → Cancel keeps the game going on both phones; a 24-letter Thai
// name fits 320 px (header, sides, the waiting line); ❓ in a round: the server clock keeps going and the round settles on time, ✕ the
// tour = back to the board; offline → "Reconnecting…" in the header, 🔒 Lock locked and the backup waits, back only with a fresh
// snapshot. GRID_SHOTS=<dir> saves pictures.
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
// one transaction at a time (Firestore retries a transaction that raced; here they simply queue)
let q = Promise.resolve();
const db = { collection: (n) => colRef(n), runTransaction: (fn) => { const run = q.then(async () => { const w = []; const tx = { get: (r) => r.get(), set: (r, v) => w.push(() => r.set(v)), update: (r, v) => w.push(() => r.update(v)) }; const out = await fn(tx); for (const f of w) await f(); return out; }); q = run.then(() => {}, () => {}); return run; } };
class HttpsError extends Error { constructor(code, msg, details) { super(msg); this.code = code; this.details = details; } }
for (const [a, u, n] of [['authA', 'UA', 'Mint'], ['authB', 'UB', 'Poom']]) { store.set('user_auth_links/' + a, { effectiveUserId: u, verified: true, verifiedUserId: u }); store.set('users/' + u, { nickName: n }); }
store.set('user_auth_links/authC', { effectiveUserId: 'UC', verified: true, verifiedUserId: 'UC', displayName: 'Fern' });   // a guest: a LINE link, no users doc
let seed = 11; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

async function phone(browser, auth, w) {
  const page = await browser.newPage({ viewport: { width: w || 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.errors = errors;
  page.dialogs = []; page.dismiss = false; page.on('dialog', (d) => { page.dialogs.push(d.message()); if (page.dismiss) d.dismiss(); else d.accept(); });
  await page.exposeFunction('__roomAct', async (data) => { try { return { ok: await R.handle({ auth: { uid: auth }, data }, { db, HttpsError, now: Date.now(), rand }) }; } catch (e) { return { err: { code: e.code, details: e.details, message: e.message } }; } });
  await page.exposeFunction('__doc', (p) => (store.has(p) ? clone(store.get(p)) : null));
  await page.exposeFunction('__list', (col, uid) => [...store.keys()].filter((k) => k.startsWith(col + '/') && !k.slice(col.length + 1).includes('/') && (store.get(k).authUids || []).includes(uid)).map((k) => Object.assign({ __id: k.split('/').pop() }, clone(store.get(k)))));
  await page.addInitScript((auth) => {
    for (const k of ['internGuideSeen', 'journalTourSeen', 'bgrTourSeen', 'bgrAnimSeen']) localStorage.setItem(k, '1');
    localStorage.setItem('bgrSound', 'off'); localStorage.setItem('bgrLang', 'en'); localStorage.setItem('bgrMusic', 'off'); localStorage.setItem('intern_theme', 'off'); localStorage.setItem('gameLvMax', '99');
    window.__clip = null; window.__logs = [];
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.__clip = t; return Promise.resolve(); } }, configurable: true });
    const poll = (get, cb) => { let last = '@'; const f = async () => { const v = await get(); const j = JSON.stringify(v); if (j !== last) { last = j; cb(v); } }; f(); const t = setInterval(f, 100); return () => clearInterval(t); };
    const docApi = (p) => ({ onSnapshot: (a, b) => { const cb = typeof a === 'function' ? a : b; return poll(() => window.__doc(p), (v) => cb({ exists: !!v, data: () => v })); }, collection: (n) => ({ doc: (id) => docApi(p + '/' + n + '/' + id) }) });
    const fake = { collection: (c) => ({ doc: (id) => docApi(c + '/' + id), where: (f, op, uid) => ({ onSnapshot: (cb) => poll(() => window.__list(c, uid), (v) => cb({ docs: v.map((x) => ({ id: x.__id, data: () => x })) })) }), add: () => Promise.resolve() }) };
    window.firebase = { auth: () => ({ currentUser: { uid: auth }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }),
      functions: () => ({ httpsCallable: (name) => (d) => (name === 'roomAct' ? window.__roomAct(d).then((r) => { if (r.err) { const e = new Error(r.err.message); e.code = r.err.code; e.details = r.err.details; throw e; } return { data: r.ok }; }) : Promise.reject(new Error('off'))) }),
      firestore: Object.assign(() => fake, { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  }, auth);
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); window.db = window.db || firebase.firestore();
    const s = GameLog.see; GameLog.see = function (g, x) { if (x && x.done) window.__logs.push({ g, id: x.id, mode: x.mode, win: x.win, score: x.score, n: x.n, res: x.res }); return s.apply(this, arguments); }; });
  return page;
}
const text = (p, sel) => p.$eval(sel, (e) => e.textContent.replace(/\s+/g, ' ').trim());
const until = (p, fn, arg, ms) => p.waitForFunction(fn, arg, { timeout: ms || 20000 });
const shot = (X, n) => (process.env.GRID_SHOTS ? X.locator('#bgrModal .modal-content').screenshot({ path: path.join(process.env.GRID_SHOTS, 'grid-friends-' + n + '.png') }) : null);
const roomKey = () => [...store.keys()].filter((k) => /^rooms\/[^/]+$/.test(k) && store.get(k).game === 'grid').pop();
const poke = (rk, f) => { const r = clone(store.get(rk)); f(r); store.set(rk, r); };
// a set deadline in the pick phase (a room still in its flip moves on the way the referee would: phase pick, deadline set)
const holdIn = (rk, at) => poke(rk, (r) => { if (r.g.phase === 'show') { r.g.phase = 'pick'; r.g.showUntil = 0; } r.g.deadline = at; });
const roundOn = (X, n) => until(X, (n) => { const s = BGR.live.state(); return !!s && s.phase === 'pick' && s.round === n && !s.sending && !!document.getElementById('bgr-board'); }, n);
const overflow = (X) => X.evaluate(() => [...document.querySelectorAll('#bgrModal .bgr-top, #bgrModal .bgr-side, #bgrModal #bgr-seal, #bgrModal .bgr-ctl')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.id || e.className));
const fits = (X) => X.evaluate(() => { const m = document.querySelector('#bgrModal .modal-content'); return m.scrollWidth <= m.clientWidth + 1 && [...m.querySelectorAll('button')].every((b) => b.getBoundingClientRect().right <= m.getBoundingClientRect().right + 1); });

(async () => {
  const browser = await chromium.launch();
  const A = await phone(browser, 'authA', 390), B = await phone(browser, 'authB', 320), C = await phone(browser, 'authC', 390);

  // ---- the lobby switch: 🤖 Bots │ 🌐 Friends; the bots are still there
  await A.evaluate(() => gridOpen());
  await until(A, () => !!document.getElementById('bgr-mode-0'));
  assert.deepEqual(await A.$$eval('#bgrModal [aria-label="Mode"] button', (b) => b.map((x) => x.textContent + (x.classList.contains('on') ? '*' : ''))), ['🤖 Bots*', '🌐 Friends']);
  assert.ok(await A.$('#bgr-start'), 'bots ▸ Start is still there');
  await A.click('#bgr-mode-1'); await until(A, () => !!document.getElementById('bgo-new'));
  assert.equal(!!(await A.$('#bgr-start')), false, 'no bots Start on the friends tab');
  assert.match(await text(A, '#bgo-clock'), /out of time = your last tapped square \(else a random one\), never 🛡/, 'rule 8 in the lobby');
  assert.equal(await text(A, '#bgo-key'), '👥 2 · you and one friend');
  await A.click('#bgo-new'); await until(A, () => !!document.getElementById('bgo-roomcode'));
  const code = (await text(A, '#bgo-roomcode')).replace(/\D/g, '');
  assert.match(code, /^\d{4}$/, 'rule 1: a 4-digit code');
  assert.match(await text(A, '#bgo-start'), /▸ Start · needs 2/); assert.ok(await A.$eval('#bgo-start', (b) => b.disabled), 'rule 3: the host starts with 2');
  await A.click('#bgo-invite'); await until(A, () => !!window.__clip);
  assert.match(await A.evaluate(() => window.__clip), new RegExp('invites you to Blind Grid · code ' + code + '\\n.*\\?grid=' + code + '$'), '📤 ?grid=<code>');
  await shot(A, 'waiting-room');

  // ---- a friend by the code; a 3rd phone (the ?grid= link) is refused: Room full (2)
  await B.evaluate(() => { gridOpen(); BGR.K.online(1); });
  await until(B, () => !!document.getElementById('bgo-code'));
  await B.fill('#bgo-code', code); await B.click('#bgo-join');
  await until(B, () => !!document.getElementById('bgo-wait'));
  await until(A, () => document.querySelectorAll('#bgo-seats .bgo-p:not(.free)').length === 2);
  assert.deepEqual(await A.$$eval('#bgo-seats .bgo-p .nm', (n) => n.map((x) => x.textContent.trim())), ['You (host)', 'Poom']);
  assert.equal(await A.$$eval('#bgo-seats .ip-kick', (b) => b.length), 1, 'the host has ✕ on the friend');
  assert.equal(await B.$$eval('#bgo-seats .ip-kick', (b) => b.length), 0, 'only the host');
  await C.evaluate((c) => { gridOpen(); BGR.K.online(1); GridOnline.deepLink(c); }, code);
  await until(C, () => /Room full \(2\)/.test((document.getElementById('bgo-msg') || {}).textContent || ''));
  assert.equal(store.get(roomKey()).order.length, 2, 'rule 2: 2 seats');
  await A.click('#bgo-start');
  for (const X of [A, B]) await roundOn(X, 1);
  const rk = roomKey(); const hold = (at) => holdIn(rk, at);

  // ---- each phone paints itself 🔵 with the other's name 🟠
  assert.match(await text(A, '#bgr-side0 .nm'), /🔵 You/); assert.match(await text(A, '#bgr-side1 .nm'), /🟠 Poom/);
  assert.match(await text(B, '#bgr-side0 .nm'), /🔵 You/); assert.match(await text(B, '#bgr-side1 .nm'), /🟠 Mint/);
  assert.ok(await A.$('#bgr-leave') && await B.$('#bgr-leave'), '🏳 Leave game on both');

  // ---- round 1: A taps A1 (the backup goes to the referee), 🛡, 🔒 Lock → ✅ on B, never where; B seals B2 → the flip on both
  await A.click('#bgr-c0');
  await until(A, () => true); await new Promise((r) => setTimeout(r, 700));
  assert.deepEqual(store.get(rk + '/secret/grid').backup[0] && store.get(rk + '/secret/grid').backup[0].sq, 0, 'rule 8: the tapped square is kept as the backup');
  assert.equal(store.get(rk + '/hand/authA').backup, 0, 'my hand shows my own backup');
  await A.click('#bgr-shield'); await A.click('#bgr-seal');
  await until(A, () => /✅ Locked A1 🛡/.test((document.getElementById('bgr-seal') || {}).textContent || ''));
  assert.match(await text(A, '#bgr-seal'), /waiting for Poom…/);
  // blind-grid.md (V101.540): 'The one word is Lock / ล็อก everywhere (button, captions, voices); "Seal" is no longer shown.' and
  // '... in a 🌐 room (✕ = back to the rooms; 🏳 has its own question) ✕ closes at once' — no kit leave question in a room
  assert.ok(!(await A.$('#bgr-close')) && await A.$('#bgr-back'), 'a room: ✕ is back to the rooms');
  await until(B, () => (document.getElementById('bgr-st1') || {}).textContent === '✅ Locked (hidden)');
  const bPage = await B.evaluate(() => JSON.stringify({ r: GridOnline._st().room, h: GridOnline._st().hand }));
  assert.ok(!/"picks"|"backup":0|"rs"/.test(bPage), 'rule 4: B\'s phone holds nothing of A\'s pick');
  assert.equal(await B.$eval('#bgr-c0', (e) => e.className), 'bgr-sq', 'A1 is still empty on B');
  await B.click('#bgr-c6'); await B.click('#bgr-seal');
  await until(A, () => BGR.live.state().phase === 'flip' || BGR.state().g.hist.length === 1);
  await until(B, () => BGR.state().g.hist.length === 1);
  for (const X of [A, B]) await roundOn(X, 2);
  assert.deepEqual(await A.evaluate(() => [document.getElementById('bgr-c0').className, document.getElementById('bgr-c6').className]), ['bgr-sq me', 'bgr-sq op']);
  assert.deepEqual(await B.evaluate(() => [document.getElementById('bgr-c0').className, document.getElementById('bgr-c6').className]), ['bgr-sq op', 'bgr-sq me'], 'rule 5: each phone is 🔵');
  assert.equal(await text(B, '#bgr-last'), 'Last: You took B2 · Mint took A1 · Mint’s 🛡 spent');
  assert.equal(await text(A, '#bgr-last'), 'Last: You took A1 · Poom took B2 · your 🛡 spent');
  assert.match(await A.$eval('#bgr-side0 .sc', (e) => e.getAttribute('aria-label')), /, 1 shield left$/);   // V101.540: the shield count lives once, in the score line

  // ---- round 2: A taps C3 (🛡 on) and never seals; B seals E5; the deadline passes → C3 for A, 🛡 not spent
  await A.click('#bgr-c12'); await A.click('#bgr-shield');
  await new Promise((r) => setTimeout(r, 700));
  await B.click('#bgr-c24'); await B.click('#bgr-seal');
  await until(A, () => (document.getElementById('bgr-st1') || {}).textContent === '✅ Locked (hidden)');
  poke(rk, (r) => { r.g.deadline = Date.now() - 50; });
  for (const X of [A, B]) await until(X, () => BGR.state().g.hist.length === 2);
  assert.deepEqual([store.get(rk).g.board[12], store.get(rk).g.shields[0]], [1, 1], 'rule 8: out of time = the tapped square, never 🛡');
  await until(A, () => /^Last: ⏱ Out of time · You took C3/.test(document.getElementById('bgr-last').textContent));
  await until(B, () => /⏱ Mint out of time$/.test(document.getElementById('bgr-last').textContent));
  for (const X of [A, B]) await roundOn(X, 3);
  await shot(A, 'round3-390'); await shot(B, 'round3-320');

  // ---- 320 px: the play screen fits, squares ≥ 48 px
  assert.ok(await fits(B), 'the room fits 320 px');
  assert.ok(await B.$eval('#bgr-c0', (e) => e.getBoundingClientRect().width >= 48), 'squares ≥ 48 px at 320');
  assert.ok(await fits(A), 'the room fits 390 px');

  // ---- ✕ back to the rooms and in again: the same round
  await B.click('#bgr-back'); await until(B, () => !!document.getElementById('bgo-new'));
  assert.match(await text(B, '#bgrModal .bgo-room'), /▶ Round 3\/12/);
  await B.click('#bgrModal .bgo-room'); await roundOn(B, 3);
  assert.equal(await B.$eval('#bgr-c0', (e) => e.className), 'bgr-sq op', 'back in: the same board');

  // ---- 🏳 Leave game → Cancel: the board stays, the game goes on, no result on either phone (rule 14 asks first)
  hold(Date.now() + 120000);   // room for the checks below; the clock is the server's
  A.dismiss = true; await A.click('#bgr-leave'); A.dismiss = false;
  assert.match(A.dialogs.slice(-1)[0], /^Leave the game\? It counts as a loss and Poom wins\.$/, '🏳 asks first');
  await new Promise((r) => setTimeout(r, 600));
  assert.equal(store.get(rk).status, 'playing', 'Cancel: the room is still playing'); assert.equal(store.get(rk).result == null, true, 'Cancel: no result');
  for (const X of [A, B]) { assert.equal(!!(await X.$('#bgr-final')), false, 'Cancel: no result screen'); assert.ok(await X.$('#bgr-board'), 'Cancel: the board stays'); }
  await roundOn(A, 3);

  // ---- a long real name (24 Thai letters) on the 320 px phone: header, sides and the waiting line fit, nothing overflows
  const LONG = 'ณัฐวุฒิ ศรีสุวรรณวงศ์ชัย'; assert.equal(LONG.length, 24);
  poke(rk, (r) => { r.players.authA.name = LONG; r.updatedAt = Date.now(); });
  await until(B, (n) => document.querySelector('#bgr-side1 .nm').textContent.includes(n), LONG);
  assert.ok(await fits(B), 'a 24-letter name fits 320 px'); assert.deepEqual(await overflow(B), [], 'a long name: no box overflows');
  await B.click('#bgr-c23'); await B.click('#bgr-seal');
  await until(B, (n) => /waiting for/.test((document.getElementById('bgr-seal') || {}).textContent || '') && document.getElementById('bgr-seal').textContent.includes(n), LONG);
  assert.ok(await fits(B), 'the waiting line with a long name fits 320 px'); assert.deepEqual(await overflow(B), [], 'the waiting line wraps, never overflows');
  assert.ok(await B.$eval('#bgr-seal', (e) => e.getBoundingClientRect().height <= 64), 'the waiting button stays two short lines');
  await shot(B, 'long-name-320');
  poke(rk, (r) => { r.players.authA.name = 'Mint'; r.updatedAt = Date.now(); });
  await until(B, () => document.querySelector('#bgr-side1 .nm').textContent.includes('Mint'));

  // ---- ❓ during a round: the tour opens, the server clock keeps going (deadline unchanged), the round settles on time; ✕ = the board
  const due = Date.now() + 2500; hold(due);
  await until(A, () => BGR.live.left() <= 3);
  await A.click('#bgr-help'); await until(A, () => !!document.getElementById('bgr-tour'));
  await new Promise((r) => setTimeout(r, 800));
  assert.equal(store.get(rk).g.deadline, due, '❓ does not move the deadline (rule 6)');
  for (let t = 0; store.get(rk).g.hist.length < 3 && t < 80; t++) await new Promise((r) => setTimeout(r, 100));
  assert.equal(store.get(rk).g.hist.length, 3, 'the round settled while ❓ was open');
  assert.ok(Date.now() - due < 4000, 'the round settled on time while ❓ was open (' + (Date.now() - due) + ' ms after the deadline)');
  await until(B, () => BGR.state().g.hist.length === 3, null, 8000);
  assert.equal(store.get(rk).g.board[23], 2, 'B\'s sealed D5 counted'); assert.ok(store.get(rk).g.hist[2].auto[0], 'A was out of time');
  assert.ok(await A.$('#bgr-tour'), 'the tour is still open on A');
  await A.click('#bgr-tnext'); await roundOn(A, 4);
  assert.ok(await A.$('#bgr-board'), '✕ the tour → back to the board');

  // ---- offline on the 320 px phone: "Reconnecting…" in the header, 🔒 Lock locked, the backup waits; back only with a fresh snapshot
  await roundOn(B, 4);
  hold(Date.now() + 120000);
  await until(B, () => BGR.live.left() > 60);
  const bk = () => (store.get(rk + '/hand/authB') || {}).backup;
  await B.context().setOffline(true);
  await until(B, () => !!document.getElementById('bgr-recon'));
  assert.equal(await text(B, '#bgr-recon'), 'Reconnecting…');
  assert.equal(await B.$eval('#bgr-recon', (e) => e.title), 'Reconnecting… · the clock keeps going on the server', 'V101.540 one language: the hover in English only');
  assert.ok(await B.$eval('#bgr-recon', (e) => !!e.closest('.bgr-top')), 'the pill is in the room header');
  const before = bk();
  const free = await B.evaluate(() => BGR.state().g.board.indexOf(0)); const freeLab = await B.$eval('#bgr-c' + free, (e) => e.dataset.sq);
  await B.click('#bgr-c' + free); await new Promise((r) => setTimeout(r, 700));
  assert.equal(bk(), before, 'Reconnecting…: the backup is not sent');
  assert.match(await text(B, '#bgr-seal'), new RegExp('^🔒 Lock ' + freeLab)); assert.ok(await B.$eval('#bgr-seal', (e) => e.disabled), 'Reconnecting…: 🔒 Lock is locked');
  await B.evaluate(() => BGR.seal()); await new Promise((r) => setTimeout(r, 300));
  assert.equal(store.get(rk).g.sealed[1], false, 'no seal while Reconnecting…');
  assert.ok(await fits(B), 'the pill fits 320 px'); assert.deepEqual(await overflow(B), [], 'the pill: no box overflows');
  await shot(B, 'reconnecting-320');
  await B.context().setOffline(false); await new Promise((r) => setTimeout(r, 2000));
  assert.ok(await B.$('#bgr-recon'), 'online again but no fresh snapshot yet: still Reconnecting…');
  poke(rk, (r) => { r.updatedAt = Date.now(); });   // the server sends the room again
  await until(B, () => !document.getElementById('bgr-recon'));
  assert.ok(await B.$('#bgr-rd'), 'the round label is back');
  await until(B, () => !document.getElementById('bgr-seal').disabled);
  await new Promise((r) => setTimeout(r, 700));
  assert.equal(bk(), free, 'back: the waiting backup (' + freeLab + ') went to the referee');

  // ---- the rest up to 12: each phone seals the first empty square it sees (a clash = 🧱 is fine)
  for (let n = 4; n <= 12; n++) {
    for (const [X, back] of [[A, false], [B, true]]) {
      await roundOn(X, n);
      await X.evaluate((back) => { const b = BGR.state().g.board; let i = back ? b.length - 1 : 0; while (b[i] !== 0) i += back ? -1 : 1; BGR.tap(i); BGR.seal(); }, back);
    }
    if (n < 12) for (const X of [A, B]) await until(X, (n) => BGR.state().g.hist.length >= n, n);
  }
  for (const X of [A, B]) await until(X, () => !!document.getElementById('bgr-final'));
  const room = store.get(rk);
  assert.deepEqual([room.status, room.result.reason, room.g.hist.length], ['done', 'score', 12], 'rule 13: 12 rounds, then the score');
  const sc = room.result.score;
  assert.equal(await text(A, '#bgr-score'), 'You ' + sc[0] + ' · 🟠 Poom ' + sc[1]);
  assert.equal(await text(B, '#bgr-score'), 'You ' + sc[1] + ' · 🟠 Mint ' + sc[0], 'my score first on each phone');
  const wA = room.result.win === -1 ? 'd' : room.result.win === 0 ? 'w' : 'l', wB = wA === 'd' ? 'd' : wA === 'w' ? 'l' : 'w';
  assert.match(await text(A, '#bgr-final'), wA === 'w' ? /^🏆 You win/ : wA === 'l' ? /^🟠 Poom wins/ : /^🤝 Draw/);
  for (const X of [A, B]) {
    assert.equal(await text(X, '#bgr-rooms'), '⬅ Rooms');
    assert.equal(!!(await X.$('#bgrModal [data-gtop-end]')), false, 'no bots\' 🏆 Top 5 on a friends\' game');
  }
  await shot(A, 'end');
  for (const [X, w, s] of [[A, wA, sc[0]], [B, wB, sc[1]]]) {
    await until(X, () => window.__logs.some((x) => x.g === 'grid'));
    const logs = await X.evaluate(() => window.__logs.filter((x) => x.g === 'grid'));
    assert.equal(logs.length, 1, 'rule 15: one row');
    assert.deepEqual([logs[0].mode, logs[0].win, logs[0].score, logs[0].n, logs[0].res.length], ['live', w, String(s), 12, 12], 'rule 15: game_plays grid · live · my result');
    assert.match(logs[0].res.join(''), /^[tcsxo]+$/);
  }
  await A.click('#bgr-rooms'); await until(A, () => !!document.getElementById('bgo-new'));
  assert.equal(!!(await A.$('#bgrModal .bgo-room')), false, 'a finished room leaves the list');

  // ---- a guest by the ?grid= link; 🏳 Leave game asks; the leaver: "You left", the other: "You win · Opponent left"; nobody logs
  await A.click('#bgo-new'); await until(A, () => !!document.getElementById('bgo-roomcode'));
  const code2 = (await text(A, '#bgo-roomcode')).replace(/\D/g, '');
  await C.evaluate(() => { BGR.K.lobby(); });
  await C.evaluate((c) => GridOnline.deepLink(c), code2);
  await until(C, () => !!document.getElementById('bgo-wait'));
  await until(A, () => /Fern · guest/.test(document.getElementById('bgo-seats').textContent) && !document.getElementById('bgo-start').disabled);
  await A.click('#bgo-start');
  for (const X of [A, C]) await roundOn(X, 1);
  const rk2 = roomKey();
  await C.click('#bgr-c3'); await C.click('#bgr-leave');
  await until(C, () => !!document.getElementById('bgr-final'));
  assert.match(C.dialogs.slice(-1)[0], /^Leave the game\? It counts as a loss and Mint wins\.$/, '🏳 asks first');
  assert.match(await text(C, '#bgr-final'), /^🏳 You left\s*Mint wins$/);
  await until(A, () => !!document.getElementById('bgr-final'));
  assert.match(await text(A, '#bgr-final'), /^🏆 You win\s*Opponent left$/, 'rule 14');
  assert.deepEqual([store.get(rk2).result.reason, store.get(rk2).result.winner], ['left', 'authA']);
  await new Promise((r) => setTimeout(r, 500));
  assert.equal(await A.evaluate(() => window.__logs.filter((x) => x.g === 'grid').length), 1, 'rule 15: Opponent left logs nothing');
  assert.equal(await C.evaluate(() => window.__logs.filter((x) => x.g === 'grid').length), 0, 'a guest logs nothing');
  await shot(A, 'opponent-left');

  // ---- the host's ✕ Close room closes the waiting room (rule 3)
  await A.click('#bgr-rooms'); await until(A, () => !!document.getElementById('bgo-new'));
  await A.click('#bgo-new'); await until(A, () => !!document.getElementById('bgo-cancel'));
  const rk3 = roomKey();
  await A.click('#bgo-cancel'); await until(A, () => !!document.getElementById('bgo-new'));
  assert.deepEqual([store.get(rk3).status, store.get(rk3).result.reason], ['done', 'cancelled']);

  for (const X of [A, B, C]) assert.deepEqual(X.errors, [], 'no page errors');
  for (const X of [A, B]) assert.equal(await X.evaluate(() => !!document.getElementById('bgr-recon')), false, 'no Reconnecting… left over');
  await browser.close();
  console.log('grid-online-qa: OK — 🤖 Bots │ 🌐 Friends (bots kept); room code, 📤 ?grid=; join by code, a 3rd phone "Room full (2)", only the host starts with 2; each phone 🔵 with the other\'s name; tap = backup on the referee, seal = ✅ on the other phone and never where; the flip on both; out of time = the tapped square without 🛡 (⏱ on both lines); 320 px fits, squares ≥ 48 px; ✕ and back = same round; 12 rounds → my score first, ⬅ Rooms, no Top 5, game_plays grid live ×2; guest by ?grid=, 🏳 asks, "You left" / "You win · Opponent left", nobody logs; ✕ Close room closes the waiting room; 🏳 → Cancel keeps playing; a 24-letter Thai name fits 320 px; ❓ keeps the server clock, the round settles on time; offline → Reconnecting… (Seal locked, backup waits) until a fresh snapshot');
})().catch((e) => { console.error(e); process.exit(1); });
