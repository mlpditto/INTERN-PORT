// V101.413 💰 Sealed Bid with friends on the REAL index.html — two phones (two logins) playing through the REAL referee
// (functions/room-act.js → room-sealed.js runs here in node on a small in-memory Firestore; the pages reach it through
// exposeFunction and their listeners poll it). Proves: the 🤖 Bots │ 🌐 Friends rail; the host opens a room (code, 📤 hands over
// ?sb=<code>), a friend joins by the code, only the host starts; a 🤖 takes the 3rd seat; both phones draw the same round turned to
// themselves ("You" first); my sealed bid shows on my phone only — the other phone sees ✅, never the amount; the last bid opens the
// round on both phones with the same bids, highest first; only the host has Next prize ▸, the other sees "⏳ Host"; when the time
// runs out the room bids 0 for whoever is late (⏱ time out); 🏳 leaving hands the seat to a 🤖 and takes me back to the rooms; played
// to the end the host sees the result and logs sealed 'live'; 360 × 640 fits without scrolling.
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
for (const [a, u, n] of [['authA', 'UA', 'Mint'], ['authB', 'UB', 'Poom'], ['authC', 'UC', 'Fern']]) { store.set('user_auth_links/' + a, { effectiveUserId: u, verified: true, verifiedUserId: u }); store.set('users/' + u, { nickName: n }); }
let seed = 11; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

async function phone(browser, auth) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.errors = errors;
  page.on('dialog', (d) => d.accept());
  await page.exposeFunction('__roomAct', async (data) => { try { return { ok: await R.handle({ auth: { uid: auth }, data }, { db, HttpsError, now: Date.now(), rand }) }; } catch (e) { return { err: { code: e.code, details: e.details, message: e.message } }; } });
  await page.exposeFunction('__doc', (p) => (store.has(p) ? clone(store.get(p)) : null));
  await page.exposeFunction('__list', (col, uid) => [...store.keys()].filter((k) => k.startsWith(col + '/') && !k.slice(col.length + 1).includes('/') && (store.get(k).authUids || []).includes(uid)).map((k) => Object.assign({ __id: k.split('/').pop() }, clone(store.get(k)))));
  await page.addInitScript((auth) => {
    for (const k of ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    localStorage.setItem('sbSound', 'off'); localStorage.setItem('sbTourSeen', '1'); localStorage.setItem('sbAnimSeen', '1');
    window.__clip = null; window.__logs = [];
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
const shot = (X, n) => (process.env.SB_SHOTS ? X.locator('#sbModal .modal-content').screenshot({ path: path.join(process.env.SB_SHOTS, n + '.png') }) : null);   // optional proof pictures

(async () => {
  const browser = await chromium.launch();
  const A = await phone(browser, 'authA'), B = await phone(browser, 'authB');
  const roomKey = () => [...store.keys()].find((k) => /^rooms\/[^/]+$/.test(k) && store.get(k).game === 'sealed');
  const late = (rk) => { store.set(rk, Object.assign(clone(store.get(rk)), { turnDeadline: Date.now() - 100 })); };

  // the mode rail: practice stays, 🌐 Friends shows the rooms
  await A.evaluate(() => { sealedOpen(); SB.tourEnd(); });
  assert.deepEqual(await A.$$eval('#sbModal [aria-label="Mode"] button', (b) => b.map((x) => x.textContent + (x.classList.contains('on') ? '*' : ''))), ['🤖 Bots*', '🌐 Friends']);
  assert.ok(await A.$('#sb-start'), 'practice is still there');
  await A.click('#sb-mode-1'); await until(A, () => !!document.getElementById('sbo-new'));
  assert.equal(!!(await A.$('#sb-start')), false); assert.equal(await text(A, '#sbo-new'), '＋ New room · ⚡ live');
  assert.deepEqual(await A.$eval('#sbo-key', (e) => [e.textContent, /[฀-๿]/.test(e.title) && /[가-힯]/.test(e.title)]), ['👥 2–9 · 🤖 fill to 3 · ⏱ 20 s a round', true]);
  await shot(A, 'r0-friends-tab');
  await A.click('#sbo-new'); await until(A, () => !!document.getElementById('sbo-roomcode'));
  await shot(A, 'r1-room');
  const code = (await text(A, '#sbo-roomcode')).replace(/\D/g, '');
  assert.match(code, /^\d{4}$/);
  assert.match(await text(A, '#sbo-start'), /^▸ Start · needs 2$/); assert.ok(await A.$eval('#sbo-start', (b) => b.disabled));
  await A.click('#sbo-invite'); await until(A, () => !!window.__clip);
  assert.match(await A.evaluate(() => window.__clip), new RegExp('invites you to Sealed Bid · code ' + code + '\\n.*\\?sb=' + code + '$'));

  // the friend joins by the code; only the host starts; a 🤖 takes the 3rd seat
  await B.evaluate(() => { sealedOpen(); SB.tourEnd(); SB.online(1); });
  await until(B, () => !!document.getElementById('sbo-code'));
  await B.fill('#sbo-code', code); await B.click('#sbo-join');
  await until(B, () => !!document.getElementById('sbo-wait'));
  await until(A, () => document.querySelectorAll('#sbo-seats .sbo-f').length === 2);
  assert.match(await text(A, '#sbo-room-key'), /\+ 🤖 1/);
  await A.click('#sbo-start');
  for (const X of [A, B]) await until(X, () => !!document.getElementById('sb-seal'));
  const rk = roomKey(); let room = store.get(rk);
  assert.deepEqual(room.order, ['authA', 'authB', 'bot1']);
  for (const [X, seatsWant] of [[A, ['You', 'Poom', '🤖1']], [B, ['You', '🤖1', 'Mint']]]) {
    const seats = await X.$$eval('#sb-seats .sb-seat .nm', (n) => n.map((x) => x.textContent));
    assert.deepEqual(seats, seatsWant, 'my seat first on every phone, the others in table order after me');
    assert.match(await text(X, '#sb-prize'), new RegExp('^PRIZE ?⭐ ' + room.g.prize));
    assert.equal(await text(X, '#sb-next'), room.g.next ? 'next: ⭐ ' + room.g.next : 'last prize');
    assert.match(await text(X, '#sb-sec'), /^⏱ 0:(1\d|20)$/);
  }

  // A seals 3: A sees it; B sees ✅ only, never the amount
  await A.click('#sb-q2'); await A.click('#sb-seal');
  await until(A, () => !!document.getElementById('sb-mybid'));
  await shot(A, 'r2a-bid-sealed'); await until(B, () => document.querySelectorAll('#sb-seats .sb-seat.done').length === 2); await shot(B, 'r2b-bid-guest');
  assert.match(await text(A, '#sb-mybid'), /^🔒 Your bid 💰 3 ?waiting for Poom$/);
  await until(B, () => document.querySelectorAll('#sb-seats .sb-seat.done').length === 2);
  assert.deepEqual(await B.$$eval('#sb-seats .st', (s) => s.map((x) => x.textContent)), ['⏳', '✅', '✅']);
  assert.equal(await B.evaluate(() => JSON.stringify(SBOnline._st().room).includes('"bids"')), false, 'the room doc B reads has no bids');
  // B seals 3: both phones open the round, the same bids
  await B.click('#sb-q2'); await B.click('#sb-seal');
  for (const X of [A, B]) await until(X, () => !!document.getElementById('sb-rev'));
  await shot(A, 'r3-reveal-host');
  room = store.get(rk);
  const shown = (X) => X.$$eval('#sb-rev > div', (r) => r.map((x) => x.querySelector('.nm').textContent + ':' + x.querySelector('b').textContent));
  const want = (me) => room.g.res.bids.map((b, s) => [s, b]).sort((x, y) => y[1] - x[1] || ((x[0] - me + 3) % 3) - ((y[0] - me + 3) % 3)).map(([s, b]) => (s === me ? 'You' : ['Mint', 'Poom', '🤖1'][s]) + ':' + b);
  assert.deepEqual(await shown(A), want(0)); assert.deepEqual(await shown(B), want(1));
  // only the host goes on
  assert.equal(await A.$eval('#sb-next', (b) => b.disabled), false);
  assert.match(await text(B, '#sb-next'), /^⏳ Host · \d+$/); assert.ok(await B.$eval('#sb-next', (b) => b.disabled));
  await shot(B, 'r4-reveal-guest');
  await A.click('#sb-next');
  for (const X of [A, B]) await until(X, () => /Round 2\/8/.test((document.querySelector('.sb-top h3') || {}).textContent || '') && !!document.getElementById('sb-seal'));

  // out of time: the room bids 0 for whoever is late
  late(rk);
  for (const X of [A, B]) await until(X, () => !!document.getElementById('sb-rev'));
  await shot(A, 'r5-timeout');
  room = store.get(rk); assert.deepEqual([room.g.res.bids[0], room.g.res.bids[1]], [0, 0]); assert.deepEqual(room.g.res.auto, [true, true, false]);
  assert.equal(await A.$$eval('#sb-rev small', (s) => s.filter((x) => x.textContent === '⏱ time out').length), 2);

  // 🏳 B leaves: back to the rooms, a 🤖 takes the seat, A plays on
  await A.click('#sb-next'); await until(B, () => !!document.getElementById('sb-resign'));
  await B.click('#sb-resign');
  await until(B, () => !!document.getElementById('sbo-new'));
  await until(A, () => !!document.getElementById('sb-seal'));
  assert.equal(store.get(rk).g.players[1].bot, true);
  // A plays the game out
  for (let k = 0; k < 30 && store.get(rk).status === 'playing'; k++) {
    if (await A.$('#sb-seal:not([disabled])')) { await A.click('#sb-q1'); await A.click('#sb-seal'); }
    await A.waitForFunction(() => !!document.getElementById('sb-rev') || !!document.getElementById('sb-rank'), null, { timeout: 8000 });
    if (await A.$('#sb-rank')) break;
    await A.click('#sb-next');
    await A.waitForFunction(() => !!document.getElementById('sb-seal') || !!document.getElementById('sb-rank'), null, { timeout: 8000 });
  }
  await until(A, () => !!document.getElementById('sb-rank'));
  await shot(A, 'r6-result');
  room = store.get(rk); assert.equal(room.status, 'done');
  assert.equal(await A.$$eval('#sb-rank > div', (r) => r.length), 3);
  assert.ok(await A.$('#sb-rooms'), '⬅ Rooms at the end');
  const log = await A.evaluate(() => window.__logs.pop());
  assert.deepEqual([log.g, log.mode], ['sealed', 'live']); assert.equal(log.win, room.result.win.includes('authA') ? 'w' : 'l');

  // 360 × 640: a round fits without scrolling (a new room, 2 people)
  await A.click('#sb-rooms'); await until(A, () => !!document.getElementById('sbo-new'));
  await A.click('#sbo-new'); await until(A, () => !!document.getElementById('sbo-roomcode'));
  const code2 = (await text(A, '#sbo-roomcode')).replace(/\D/g, '');
  await B.fill('#sbo-code', code2); await B.click('#sbo-join'); await until(A, () => document.querySelectorAll('#sbo-seats .sbo-f').length === 2);
  await A.click('#sbo-start'); await until(A, () => !!document.getElementById('sb-seal'));
  await A.setViewportSize({ width: 360, height: 640 });
  const fit = await A.$eval('#sbModal .modal-content', (c) => ({ side: c.scrollWidth <= c.clientWidth + 1, down: c.scrollHeight <= c.clientHeight + 1 }));
  assert.ok(fit.side && fit.down, '360 × 640 fits ' + JSON.stringify(fit));
  // 9 people in one room on a small phone (scripts/lib/room-nine.cjs)
  await require('./lib/room-nine.cjs')({ browser, phone, store, call: (uid, data) => R.handle({ auth: { uid }, data }, { db, HttpsError, now: Date.now(), rand }), game: 'sealed', pre: 'sbo', modal: '#sbModal',
    open: () => { sealedOpen(); SB.tourEnd(); SB.online(1); }, seats: '#sb-seats', item: '.sb-seat' });
  for (const X of [A, B]) assert.deepEqual(X.errors, []);
  await browser.close();
  console.log('sealed-online-qa: OK — 🤖 Bots │ 🌐 Friends; room, code, 📤 ?sb=; join by code; host starts, 🤖 3rd seat; my seat first on both phones; my bid on my phone only (✅ elsewhere); the same reveal, highest first; host-only Next (⏳ Host); time out → 0 (⏱); 🏳 → 🤖, back to rooms; result + game_plays sealed live; 360 × 640 fits');
})().catch((e) => { console.error(e); process.exit(1); });
