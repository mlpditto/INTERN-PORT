// V101.428 🃏 Liar's Ledger with friends on the REAL index.html — two phones (two logins) playing through the REAL referee
// (functions/room-act.js → room-liar.js runs here in node on a small in-memory Firestore; the pages reach it through exposeFunction
// and their listeners poll it). Proves: the 🤖 Bots │ 🌐 Friends rail; the host opens a room (code, 📤 hands over ?liar=<code>), a friend
// joins by the code, only the host starts, the host adds a 🤖 at a level; both phones draw the same table turned to themselves ("You"
// first); each phone shows its own 3 cards and never the other's (the room doc they read has no hand); only the seat to move gets
// ⬆ Raise / 🤥 Liar, the other sees who is thinking; a claim shows on both phones; 🤥 Liar opens the reveal on both with every hand and
// the same total and loser; only the host has Next round ▸, the other sees "⏳ Host"; when the time runs out the room says one more for
// the late seat (⏱); 🏳 leaving hands the seat to a 🤖 and takes me back to the rooms; played to the end the host sees the ranking with
// ⬅ Rooms and logs liar 'live'; 360 × 640 fits without scrolling.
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
    for (const k of ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'sbTourSeen', 'llTourSeen', 'llAnimSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    localStorage.setItem('llSound', 'off'); localStorage.setItem('intern_theme', 'off');
    window.__clip = null; window.__logs = [];
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.__clip = t; return Promise.resolve(); } }, configurable: true });
    const poll = (get, cb) => { let last = '@', busy = false; const f = async () => { if (busy) return; busy = true; let v; try { v = await get(); } finally { busy = false; } const j = JSON.stringify(v); if (j !== last) { last = j; cb(v); } }; f(); const t = setInterval(f, 100); return () => clearInterval(t); };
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
const shot = (X, n) => (process.env.LL_SHOTS ? X.locator('#llModal .modal-content').screenshot({ path: path.join(process.env.LL_SHOTS, n + '.png') }) : null);   // optional proof pictures

(async () => {
  const browser = await chromium.launch();
  const A = await phone(browser, 'authA'), B = await phone(browser, 'authB');
  const roomKey = () => [...store.keys()].find((k) => /^rooms\/[^/]+$/.test(k) && store.get(k).game === 'liar' && store.get(k).status !== 'done');
  const late = (rk) => { store.set(rk, Object.assign(clone(store.get(rk)), { turnDeadline: Date.now() - 100 })); };

  // the mode rail: practice stays, 🌐 Friends shows the rooms
  await A.evaluate(() => { liarOpen(); });
  assert.deepEqual(await A.$$eval('#llModal [aria-label="Mode"] button', (b) => b.map((x) => x.textContent + (x.classList.contains('on') ? '*' : ''))), ['🤖 Bots*', '🌐 Friends']);
  assert.ok(await A.$('#ll-start'), 'practice is still there');
  await A.click('#ll-mode-1'); await until(A, () => !!document.getElementById('llo-new'));
  assert.equal(!!(await A.$('#ll-start')), false); assert.equal(await text(A, '#llo-new'), '＋ New room · ⚡ live');
  assert.deepEqual(await A.$eval('#llo-key', (e) => [e.textContent, /[฀-๿]/.test(e.title) && /[가-힯]/.test(e.title)]), ['👥 2–9 · ＋ 🤖 if you like · ⏱ 30 s a turn', true]);
  await A.click('#llo-new'); await until(A, () => !!document.getElementById('llo-roomcode'));
  const code = (await text(A, '#llo-roomcode')).replace(/\D/g, '');
  assert.match(code, /^\d{4}$/);
  assert.match(await text(A, '#llo-start'), /^▸ Start · needs 2$/); assert.ok(await A.$eval('#llo-start', (b) => b.disabled));
  await A.click('#llo-invite'); await until(A, () => !!window.__clip);
  assert.match(await A.evaluate(() => window.__clip), new RegExp("invites you to Liar's Ledger · code " + code + '\\n.*\\?liar=' + code + '$'));

  // the friend joins by the code; only the host starts; the host adds a 🤖 (🥄🥄)
  await B.evaluate(() => { liarOpen(); LL.online(1); });
  await until(B, () => !!document.getElementById('llo-code'));
  await B.fill('#llo-code', code); await B.click('#llo-join');
  await until(B, () => !!document.getElementById('llo-wait'));
  assert.equal(!!(await B.$('#llo-start')), false, 'only the host starts'); assert.equal(!!(await B.$('#llo-bots')), false, 'only the host adds bots');
  await until(A, () => document.querySelectorAll('#llo-seats .llo-f').length === 2);
  await A.click('#llo-b1'); await until(A, () => !!document.getElementById('llo-lv2'));
  assert.match(await text(A, '#llo-room-key'), /👥 2 \+ 🤖 1/); assert.equal(await text(A, '#llo-start'), '▸ Start · 3 seats');
  await shot(A, 'liarroom-lobby');
  await A.click('#llo-start');
  for (const X of [A, B]) await until(X, () => !!document.getElementById('ll-seats') && document.querySelectorAll('#llModal .ll-cards:not(.sm) .ll-card').length === 3);
  const rk = roomKey(); let room = store.get(rk);
  assert.deepEqual(room.order, ['authA', 'authB', 'bot1']); assert.equal(room.g.players[2].level, 2);
  for (const [X, want] of [[A, ['You', 'Poom', '🤖1']], [B, ['You', '🤖1', 'Mint']]]) assert.deepEqual(await X.$$eval('#ll-seats .ll-seat .nm', (n) => n.map((x) => x.textContent)), want, 'my seat first on every phone');
  // my own cards only
  const cardsOf = (X) => X.$$eval('#llModal .ll-cards:not(.sm) .ll-card', (c) => c.map((x) => +x.textContent));
  assert.deepEqual(await cardsOf(A), store.get(rk + '/hand/authA').cards); assert.deepEqual(await cardsOf(B), store.get(rk + '/hand/authB').cards);
  assert.equal(await B.evaluate(() => JSON.stringify(LLOnline._st().room.g.players).includes('"hand"')), false, 'the room doc B reads has no hand');

  // only the seat to move acts; a claim shows on both phones
  const mover = () => { const r = store.get(rk); return r.order[r.g.turn]; };
  const P = (u) => (u === 'authA' ? A : B), Q = (u) => (u === 'authA' ? B : A);
  for (let k = 0; k < 3 && store.get(rk).g.phase === 'talk' && !store.get(rk).g.claim; k++) await new Promise((r) => setTimeout(r, 100));
  let u = mover(); await until(P(u), () => !!document.getElementById('ll-raise'));
  assert.equal(await Q(u).$('#ll-raise'), null); assert.match(await text(Q(u), '#ll-who'), /is thinking…$/);
  await shot(P(u), 'liarroom-turn');
  const min = (store.get(rk).g.claim ? store.get(rk).g.claim.n : 0) + 1;
  await P(u).click('#ll-plus'); await P(u).click('#ll-raise');
  await until(Q(u), (n) => (document.getElementById('ll-talk') || {}).textContent && document.getElementById('ll-talk').textContent.includes('≥ ' + n), min + 1);
  assert.ok(store.get(rk).g.talk.some((t) => t.n === min + 1), 'the claim reached the room');

  // 🤥 Liar: both phones show every hand, the same total and loser
  for (let k = 0; k < 20 && store.get(rk).g.phase === 'talk'; k++) {
    u = mover(); await until(P(u), () => !!document.getElementById('ll-call') && !document.getElementById('ll-call').disabled);
    await P(u).click('#ll-call');
    await until(A, () => !!document.getElementById('ll-rev') || !!document.getElementById('ll-raise') || !!document.getElementById('ll-who'));
  }
  for (const X of [A, B]) await until(X, () => !!document.getElementById('ll-rev'));
  room = store.get(rk);
  for (const X of [A, B]) {
    assert.match(await text(X, '#ll-total'), new RegExp('^Table total ' + room.g.res.total + room.g.res.total + ' '));
    assert.equal(await X.$$eval('#ll-rev > div', (r) => r.length), 3, 'every hand shows');
  }
  await shot(A, 'liarroom-reveal');
  assert.equal(await A.$eval('#ll-next', (b) => b.disabled), false);
  assert.match(await text(B, '#ll-next'), /^⏳ Host · \d+$/); assert.ok(await B.$eval('#ll-next', (b) => b.disabled));
  await A.click('#ll-next');
  for (const X of [A, B]) await until(X, () => !document.getElementById('ll-rev') && !!document.getElementById('ll-seats'));
  assert.equal(store.get(rk).g.round, 2);

  // out of time: the room says one more for the late seat (⏱)
  const len = store.get(rk).g.talk.length, wasClaim = store.get(rk).g.claim ? store.get(rk).g.claim.n : 0, lateSeat = store.get(rk).g.turn;
  late(rk);
  await until(A, (l) => (window.__lt = l, true), len);
  for (let k = 0; k < 60 && store.get(rk).g.talk.length === len && store.get(rk).g.phase === 'talk'; k++) await new Promise((r) => setTimeout(r, 100));
  const t0 = store.get(rk).g.phase === 'talk' ? store.get(rk).g.talk[len] : store.get(rk).g.res.talk[len];
  assert.deepEqual([t0.by, t0.n, t0.auto], [lateSeat, wasClaim + 1, true], 'time out: +1 for the late seat');

  // 🏳 B leaves: back to the rooms, a 🤖 takes the seat, A plays on to the end
  await until(B, () => !!document.getElementById('ll-resign'));
  await B.click('#ll-resign');
  await until(B, () => !!document.getElementById('llo-new'));
  assert.equal(store.get(rk).g.players[1].bot, true);
  for (let k = 0; k < 200 && store.get(rk).status === 'playing'; k++) {
    await A.waitForFunction(() => !!document.getElementById('ll-rank') || !!document.getElementById('ll-rev') || !!document.getElementById('ll-raise') || !!document.getElementById('ll-outnote'), null, { timeout: 8000 });
    if (await A.$('#ll-rank')) break;
    if (await A.$('#ll-rev')) {   // the page redraws whenever the room changes: a tap that lands on a node being replaced is tapped again
      for (let t = 0; t < 5 && (await A.$('#ll-rev')); t++) { await A.click('#ll-next').catch(() => {}); await A.waitForFunction(() => !document.getElementById('ll-rev'), null, { timeout: 2000 }).catch(() => {}); }
      assert.equal(!!(await A.$('#ll-rev')), false, 'Next round ▸ moves the room on'); continue;
    }
    if (await A.$('#ll-outnote')) { late(rk); await new Promise((r) => setTimeout(r, 1500)); continue; }   // A is out: the bots go on (claim moves the reveal on)
    if (await A.$('#ll-call:not([disabled])')) await A.click('#ll-call'); else await A.click('#ll-raise');
    await new Promise((r) => setTimeout(r, 150));
  }
  await until(A, () => !!document.getElementById('ll-rank') || !!document.getElementById('llo-closed'));
  room = store.get(rk); assert.equal(room.status, 'done');
  if (await A.$('#ll-rank')) {
    assert.equal(await A.$$eval('#ll-rank > div', (r) => r.length), 3);
    assert.ok(await A.$('#ll-rooms'), '⬅ Rooms at the end'); assert.equal(!!(await A.$('#ll-again')), false, 'no ↻ Play again in a room');
    const log = await A.evaluate(() => window.__logs.pop());
    assert.deepEqual([log.g, log.mode], ['liar', 'live']); assert.equal(log.win, room.result.win.includes('authA') ? 'w' : 'l');
  }

  // 👥 a guest (LINE link, no users doc) joins; the host ✕ in the waiting room; the removed phone goes back to the rooms
  store.set('user_auth_links/authG', { effectiveUserId: 'UG', verified: true, verifiedUserId: 'UG', displayName: 'Guest Gal' });
  const G = await phone(browser, 'authG'), KICKED = 'The host removed you from this room';
  if (await A.$('#ll-rooms')) await A.click('#ll-rooms');
  await until(A, () => !!document.getElementById('llo-new'));
  await A.click('#llo-new'); await until(A, () => !!document.getElementById('llo-roomcode'));
  const codeK = (await text(A, '#llo-roomcode')).replace(/\D/g, '');
  await G.evaluate(() => { liarOpen(); LL.online(1); }); await until(G, () => !!document.getElementById('llo-code'));
  await G.fill('#llo-code', codeK); await G.click('#llo-join');
  await until(A, () => document.querySelectorAll('#llo-seats .llo-f').length === 2); await until(G, () => !!document.getElementById('llo-seats'));
  assert.deepEqual(await A.$$eval('#llo-seats .llo-f', (r) => r.map((x) => { const k = x.querySelector('.ip-kick'); return k ? k.getAttribute('aria-label') : null; })), [null, 'Remove Guest Gal'], 'the host: ✕ on the guest, none on their own seat');
  assert.match(await text(A, '#llo-seats'), /Guest Gal✓ · guest/, '· guest on the guest seat');
  assert.equal(!!(await G.$('#llo-seats .ip-kick')), false, 'only the host sees ✕');
  let askedK = ''; A.once('dialog', (d) => { askedK = d.message(); }); await A.click('#llo-seats [data-kick="authG"]');
  await until(G, (m) => !!document.getElementById('llo-new') && ((document.getElementById('llo-msg') || {}).textContent || '') === m, KICKED);
  assert.equal(askedK, 'Remove Guest Gal from the room?');
  await until(A, () => document.querySelectorAll('#llo-seats .llo-f').length === 1);
  await until(G, () => !document.querySelector('.llo-room')).catch(() => {});   // V101.509: the list refreshes a moment after the kick message (flaked 1 in 3 on CI)
  assert.equal(!!(await G.$('.llo-room')), false, 'the room is gone from their list');
  await G.evaluate(() => { LLOnline._st().msg = ''; }); await G.fill('#llo-code', codeK); await G.click('#llo-join');
  await until(G, (m) => ((document.getElementById('llo-msg') || {}).textContent || '') === m, KICKED);
  await A.evaluate(() => LLOnline.leave());

  // 360 × 640: a turn fits without scrolling (a new room, 2 people)
  if (await A.$('#ll-rooms')) await A.click('#ll-rooms');
  await until(A, () => !!document.getElementById('llo-new'));
  await A.click('#llo-new'); await until(A, () => !!document.getElementById('llo-roomcode'));
  const code2 = (await text(A, '#llo-roomcode')).replace(/\D/g, '');
  await B.fill('#llo-code', code2); await B.click('#llo-join'); await until(A, () => document.querySelectorAll('#llo-seats .llo-f').length === 2);
  await A.click('#llo-start'); await until(A, () => !!document.getElementById('ll-seats'));
  await A.setViewportSize({ width: 360, height: 640 });
  const fit = await A.$eval('#llModal .modal-content', (c) => ({ side: c.scrollWidth <= c.clientWidth + 1, down: c.scrollHeight <= c.clientHeight + 1 }));
  assert.ok(fit.side && fit.down, '360 × 640 fits ' + JSON.stringify(fit));
  // 9 people in one room on a small phone (scripts/lib/room-nine.cjs)
  await require('./lib/room-nine.cjs')({ browser, phone, store, call: (uid, data) => R.handle({ auth: { uid }, data }, { db, HttpsError, now: Date.now(), rand }), game: 'liar', pre: 'llo', modal: '#llModal',
    open: () => { liarOpen(); LL.online(1); }, seats: '#ll-seats', item: '.ll-seat',
    lobby: async (p, n) => assert.deepEqual(await p.$$eval('#llo-bots button', (b) => b.map((x) => x.id)), Array.from({ length: Math.min(7, 9 - n) + 1 }, (_, k) => 'llo-b' + k), n + ' people: the host can add up to ' + Math.min(7, 9 - n) + ' 🤖, as the server allows') });
  for (const X of [A, B, G]) assert.deepEqual(X.errors, []);
  await browser.close();
  console.log('liar-online-qa: OK — 👥 a guest joins (· guest), host-only ✕ with confirm, the removed phone back at the rooms with the message, no rejoin; 🤖 Bots │ 🌐 Friends; room, code, 📤 ?liar=; join by code; host starts + adds a 🤖 at a level; my seat first on both phones; my own cards only (no hand in the room); only the mover gets Raise / Liar; claims show on both; 🤥 → the same reveal (every hand, total) on both; host-only Next (⏳ Host); time out → +1 (⏱); 🏳 → 🤖, back to rooms; ranking + ⬅ Rooms + game_plays liar live; 360 × 640 fits');
})().catch((e) => { console.error(e); process.exit(1); });
