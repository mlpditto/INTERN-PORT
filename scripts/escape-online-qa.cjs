// V101.456 🔦 Half-Lit Room with friends (docs/features/escape.md stage 3) on the REAL index.html — phones (logins) playing through the
// REAL referee (functions/room-act.js → room-escape.js runs here in node on a small in-memory Firestore; the pages reach it through
// exposeFunction and their listeners poll it). Proves: the lobby switch 🤖 Solo │ 🌐 Friends (solo still there); the host opens a room
// at the chosen 🥄 (code, 📤 hands over ?esc=<code>); a friend joins by the code, a guest by the ?esc= link (· guest); a second guest
// joins and the host's ✕ removes them (back to the rooms, "removed"); only the host starts (needs 2); three phones on the same lock
// each show their OWN share (their hand's lines; never another seat's) and the page state holds no answer; 👀 on one phone shows on
// the others; a wrong answer = ✗ on every phone and a team-wide rest; 💡 = a ❗ confirm, the hint on every phone; a right answer
// opens the lock everywhere and the 🔑 lands on the right phone; a quiet player (seen > 45 s ago) shows 📡 away and ⤵ Take copies their
// clues; ✕ and back: the room and the same clues again; the door → ESCAPED on every phone with ⬅ Rooms and 🏆 escape1, the two
// registered players log game_plays escape · live3-l1 · w · the team time, the guest logs nothing; 🏳 leave hands the clues over;
// the deadline passing = lights out showing only the lock in progress; the room fits 320 px. ESC_SHOTS=<dir> saves 390 px pictures.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const R = require(path.resolve('functions/room-act.js'));
const E = require(path.resolve('public/escape-gen.js'));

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
store.set('user_auth_links/authC', { effectiveUserId: 'UC', verified: true, verifiedUserId: 'UC', displayName: 'Fern' });   // guests: a LINE link, no users doc
store.set('user_auth_links/authD', { effectiveUserId: 'UD', verified: true, verifiedUserId: 'UD', displayName: 'Dew' });
let seed = 11; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

async function phone(browser, auth, w) {
  const page = await browser.newPage({ viewport: { width: w || 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.errors = errors;
  page.on('dialog', (d) => d.accept());
  await page.exposeFunction('__roomAct', async (data) => { try { return { ok: await R.handle({ auth: { uid: auth }, data }, { db, HttpsError, now: Date.now(), rand }) }; } catch (e) { return { err: { code: e.code, details: e.details, message: e.message } }; } });
  await page.exposeFunction('__doc', (p) => (store.has(p) ? clone(store.get(p)) : null));
  await page.exposeFunction('__list', (col, uid) => [...store.keys()].filter((k) => k.startsWith(col + '/') && !k.slice(col.length + 1).includes('/') && (store.get(k).authUids || []).includes(uid)).map((k) => Object.assign({ __id: k.split('/').pop() }, clone(store.get(k)))));
  await page.addInitScript((auth) => {
    for (const k of ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'escTourSeen', 'escAnimSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    localStorage.setItem('escSound', 'off'); localStorage.setItem('intern_theme', 'off'); localStorage.setItem('gameLvMax', '99');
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
    const s = GameLog.see; GameLog.see = function (g, x) { if (x && x.done) window.__logs.push({ g, mode: x.mode, win: x.win, score: x.score, n: x.n, res: x.res }); return s.apply(this, arguments); }; });
  return page;
}
const text = (p, sel) => p.$eval(sel, (e) => e.textContent.replace(/\s+/g, ' ').trim());
// 20 s: four phones on a busy CI runner (#2581; the timeouts it was raised for were the wrong lock number below)
const until = (p, fn, arg, ms) => p.waitForFunction(fn, arg, { timeout: ms || 20000 });
const shot = (X, n) => (process.env.ESC_SHOTS ? X.locator('#escModal .modal-content').screenshot({ path: path.join(process.env.ESC_SHOTS, 'escape-friends-' + n + '.png') }) : null);
const roomKey = () => [...store.keys()].filter((k) => /^rooms\/[^/]+$/.test(k) && store.get(k).game === 'escape').pop();
const full = (rk) => { const s = store.get(rk + '/secret/puzzle'); return E.generate(s.seed, s.lv, s.n, {}); };
const poke = (rk, f) => { const r = clone(store.get(rk)); f(r); store.set(rk, r); };

(async () => {
  const browser = await chromium.launch();
  const A = await phone(browser, 'authA'), B = await phone(browser, 'authB'), C = await phone(browser, 'authC'), D = await phone(browser, 'authD');

  // ---- the lobby switch: 🤖 Solo │ 🌐 Friends; solo is still there
  await A.evaluate(() => escapeOpen());
  await until(A, () => !!document.getElementById('esc-mode-0'));
  assert.deepEqual(await A.$$eval('#escModal [aria-label="Mode"] button', (b) => b.map((x) => x.textContent + (x.classList.contains('on') ? '*' : ''))), ['🤖 Solo*', '🌐 Friends']);
  assert.ok(await A.$('#esc-start'), 'solo ▸ Start is still there'); assert.match(await text(A, '#esc-duo'), /You\s*\+\s*🤖 Pip/);
  await shot(A, 'lobby');
  await A.click('#esc-mode-1'); await until(A, () => !!document.getElementById('eso-new'));
  assert.equal(!!(await A.$('#esc-start')), false, 'no solo Start on the friends tab');
  assert.ok(await A.$('#esc-lv1') && await A.$('#esc-clock'), 'the level and the room clock on the friends tab too');
  await A.click('#esc-lv1');
  assert.match(await text(A, '#eso-key'), /^👥 2–4/);
  await A.click('#eso-new'); await until(A, () => !!document.getElementById('eso-roomcode'));
  const code = (await text(A, '#eso-roomcode')).replace(/\D/g, '');
  assert.match(code, /^\d{4}$/); assert.equal(store.get(roomKey()).lv, 1, 'the room takes the 🥄 picked');
  assert.equal(await text(A, '#eso-room-key'), '👥 2–4 · 🥄 · ⏱ 10:00');
  assert.match(await text(A, '#eso-start'), /▸ Start · needs 2/); assert.ok(await A.$eval('#eso-start', (b) => b.disabled));
  await A.click('#eso-invite'); await until(A, () => !!window.__clip);
  assert.match(await A.evaluate(() => window.__clip), new RegExp('invites you to Half-Lit Room · code ' + code + '\\n.*\\?esc=' + code + '$'));

  // ---- a friend by the code, a guest by the ?esc= link, a second guest removed by the host's ✕
  await B.evaluate(() => { escapeOpen(); ESC.K.online(1); });
  await until(B, () => !!document.getElementById('eso-code'));
  await B.fill('#eso-code', code); await B.click('#eso-join');
  await until(B, () => !!document.getElementById('eso-wait'));
  await C.evaluate((c) => { escapeOpen(); ESC.K.tourEnd(); ESC.K.online(1); EscOnline.deepLink(c); }, code);
  await until(C, () => !!document.getElementById('eso-wait'));
  await D.evaluate((c) => { escapeOpen(); ESC.K.online(1); EscOnline.deepLink(c); }, code);
  await until(D, () => !!document.getElementById('eso-wait'));
  await until(A, () => document.querySelectorAll('#eso-seats .eso-p:not(.free)').length === 4);
  assert.deepEqual(await A.$$eval('#eso-seats .eso-p .nm', (n) => n.map((x) => x.textContent.trim())), ['You (host)', 'Poom', 'Fern · guest', 'Dew · guest']);
  assert.equal(await A.$$eval('#eso-seats .ip-kick', (b) => b.length), 3, 'the host has ✕ on the others');
  assert.equal(await B.$$eval('#eso-seats .ip-kick', (b) => b.length), 0, 'only the host');
  await A.click('#eso-seats .ip-kick[data-kick="authD"]');
  await until(D, () => !!document.getElementById('eso-new') && /removed you/.test((document.getElementById('eso-msg') || {}).textContent || ''));
  await until(A, () => document.querySelectorAll('#eso-seats .eso-p:not(.free)').length === 3);
  await shot(A, 'waiting-room');
  assert.match(await text(A, '#eso-start'), /▸ Start \(3 players\)/);
  await A.click('#eso-start');
  for (const X of [A, B, C]) await until(X, () => !!document.getElementById('esc-panel') && !document.querySelector('#esc-panel .esc-sn') !== null && !/torch is coming/.test(document.getElementById('esc-panel').textContent));
  const rk = roomKey(); let room = store.get(rk), F = full(rk);
  assert.deepEqual([room.g.n, room.g.lv, F.locks.length], [3, 1, 4]);
  await D.fill('#eso-code', code); await D.click('#eso-join');
  await until(D, () => /No open room/.test((document.getElementById('eso-msg') || {}).textContent || ''), null);

  // ---- three phones, the same lock, each its own share
  const hands = { A: () => store.get(rk + '/hand/authA'), B: () => store.get(rk + '/hand/authB'), C: () => store.get(rk + '/hand/authC') };
  async function ownShare(at) {
    const l = full(rk).locks[at], lineOf = {}; l.seats.forEach((s, i) => s.lines.forEach((x) => { (lineOf[x] = lineOf[x] || new Set()).add(i); }));
    const panels = {};
    for (const [nm, X] of [['A', A], ['B', B], ['C', C]]) {
      await until(X, (at) => /Lock (\d)/.exec((document.getElementById('esc-rd') || {}).textContent || '') && +/Lock (\d)/.exec(document.getElementById('esc-rd').textContent)[1] === at + 1 && !/torch is coming/.test(document.getElementById('esc-panel').textContent), at);
      const h = hands[nm](), mine = new Set(h.seats);
      const tx = await X.$eval('#esc-panel', (e) => e.innerText);
      panels[nm] = tx;
      if (['T1', 'T2', 'T5', 'T8'].includes(l.t)) {
        h.lines.forEach((x) => x.lines.forEach((ln) => assert.ok(tx.includes(ln.trim().replace(/:$/, '')), nm + ' sees their own line: ' + ln)));
        Object.keys(lineOf).filter((ln) => ![...lineOf[ln]].some((s) => mine.has(s))).forEach((ln) => assert.ok(!tx.includes(ln.trim()), nm + ' never sees another seat\'s line: ' + ln));
      }
      const page = await X.evaluate(() => JSON.stringify({ r: EscOnline._st().room, h: EscOnline._st().hand, s: ESC.state() }));
      assert.ok((l.t === "T7" || !page.includes(JSON.stringify(l.answerText).slice(1, -1))) && !/"answer"/.test(page), nm + ": no answer anywhere on the phone (" + l.t + " " + l.answerText + ")");   // T7: the lonely tile is one of its holder's tiles
    }
    assert.ok(new Set(Object.values(panels)).size === 3, 'three phones, three different shares');
    return l;
  }
  let l = await ownShare(0);
  await shot(A, 'same-lock-phone1'); await shot(B, 'same-lock-phone2');
  // the face row: you + the others, 👀 ✅ ❓
  assert.deepEqual(await B.$$eval('#esc-mates .esc-mate .nm', (n) => n.map((x) => x.textContent)), ['Mint', 'You', 'Fern']);
  assert.equal(await text(C, '#esc-mate2 small'), 'guest');
  await B.click('#esc-ping-look');
  for (const X of [A, C]) await until(X, () => (document.getElementById('esc-png1') || {}).textContent === '👀');
  await until(A, () => !document.getElementById('esc-png1'), null, 8000);   // a ping shows 4 s

  // ---- a wrong answer: ✗ on every phone, the team rests 3 s; 💡 on every phone
  const wrong = l.answer === '111' ? '222' : '111';
  await A.evaluate((w) => ESC.act.try(w), wrong);
  for (const X of [A, B, C]) await until(X, () => /✗ 1/.test((document.getElementById('esc-wrong') || {}).textContent || '') && /not yet · −0:30|Not yet · −0:30/i.test(document.getElementById('esc-msg').textContent));
  assert.match(await text(B, '#esc-msg'), /^✗ Mint: not yet · −0:30$/);
  await until(C, (r) => ESC.state().ui.L.restT === r, store.get(rk).g.restUntil);   // C went into the team's rest (it may be over already on a slow runner)
  const dl = store.get(rk).g.deadline;
  await until(B, () => ESC.state().ui.L.rest === false, null, 6000);
  await B.click('#esc-hint'); await B.click('#esc-hyes');
  for (const X of [A, B, C]) await until(X, () => !!document.getElementById('esc-hints'));
  assert.equal(store.get(rk).g.deadline, dl - 60000, '−1:00');
  assert.match(await text(A, '#esc-msg'), /^💡 Poom took a hint · −1:00$/);

  // ---- answer helper: typed on the lock's own keys where it has them
  async function enter(X, at) {
    const L = full(rk).locks[at];
    if (['T4', 'T6', 'T8'].includes(L.t)) { for (const d of L.answer) await X.click('#esc-key' + d); await X.click('#esc-try'); }
    else if (L.t === 'T3') { await X.click('#esc-sym' + L.shared.pad.indexOf(L.answer)); await X.click('#esc-try'); }
    else await X.evaluate((a) => ESC.act.try(a), L.answer);
  }
  await enter(C, 0);
  for (const X of [A, B, C]) await until(X, () => /Lock 2\//.test((document.getElementById('esc-rd') || {}).textContent || ''));
  const tokSeat = F.locks[0].token.seat;
  assert.match(await text(A, '#esc-msg'), new RegExp('^✅ Lock 1 open · 🔑 🟥 ' + (tokSeat === 0 ? F.locks[0].token.digit + ' drops on your phone' : 'drops on (Poom|Fern)’s phone') + '$'));
  assert.equal(await text([A, B, C][tokSeat], '#esc-tok'), '🔑 yours: 🟥 ' + F.locks[0].token.digit, 'the 🔑 on its phone');
  assert.ok((await text([A, B, C][(tokSeat + 1) % 3], '#esc-tok')).includes('none yet'));
  l = await ownShare(1);

  // ---- a quiet player: 📡 away, ⤵ Take copies their clues (they keep them)
  // C goes quiet: its 20 s beat stops first (on a slow run that beat landed after the poke and Fern was back before ⤵ Take — 2/20 at 10 in parallel)
  await C.evaluate(() => clearInterval(EscOnline._st().beat));
  poke(rk, (r) => { r.g.seen.authC = Date.now() - 50000; });
  await until(A, () => !!document.getElementById('esc-take2'));
  assert.match(await text(A, '#esc-take2'), /^📡 Fern is away · ⤵ Take Fern’s clues$/); assert.equal(await text(A, '#esc-mate2 small'), '📡 away');
  await A.click('#esc-take2');
  await until(A, () => !document.getElementById('esc-take2') && EscOnline._st().hand && EscOnline._st().hand.seats.length === 2);
  assert.deepEqual(store.get(rk).g.own.authA, [0, 2]); assert.deepEqual(store.get(rk).g.own.authC, [2]);
  await until(B, () => /took Fern’s clues/.test(document.getElementById('esc-msg').textContent));

  // ---- ✕ back to the rooms and in again: the same room, the same clues
  // the panel's words, one text node at a time (innerText needs layout: under CPU load a read came back without its line breaks,
  // "tileYOUR TILES🟡Y ● 1🔴R" — 9 of 20 runs at 4× throttle failed "back in: the same clues" on the same words)
  const clues = () => { const p = document.getElementById('esc-panel'); if (!p) return null; const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), o = []; while (w.nextNode()) { const t = w.currentNode.nodeValue.replace(/\s+/g, ' ').trim(); if (t) o.push(t); } return o.join(' ').replace(/✅ Lock 1 open.*$/, '').replace(/⤵.*$/, '').trim(); };
  const bBefore = await B.evaluate(clues);
  await B.click('#esc-back'); await until(B, () => !!document.getElementById('eso-new'));
  assert.match(await text(B, '#escModal .eso-room'), /▶ Lock 2\/4/);
  await B.click('#escModal .eso-room'); await until(B, () => !!document.getElementById('esc-panel') && !ESC.state().g.locks[ESC.state().ui.at].wait);
  assert.equal(await B.evaluate(clues), bBefore, 'back in: the same clues');

  // ---- the rest of the room → the door → ESCAPED on every phone; registered players log the team time, the guest nothing
  for (let at = 1; at < F.locks.length; at++) {
    await until(B, (at) => ESC.state().ui && ESC.state().ui.at === at && !ESC.state().ui.L.rest && !(ESC.state().g.locks[at].wait), at);
    // opening lock `at` moves the room to lock at + 1, shown as "Lock <at + 2>/" (was at + 1 = the lock just opened: it passed only
    // while a phone had not yet polled the move, so a slow runner timed out — #2576, #2577, #2579, #2581)
    if (at < F.locks.length - 1) { await enter(B, at); for (const X of [A, B, C]) await until(X, (n) => new RegExp('Lock ' + n + '/').test((document.getElementById('esc-rd') || {}).textContent || ''), at + 2); continue; }
    await ownShare(at);
    // B steps out to the rooms list (as if the app were closed) — A opens the door
    await B.click('#esc-back'); await until(B, () => !!document.getElementById('eso-new'));
    await until(A, () => !ESC.state().ui.L.rest);
    await enter(A, at);
  }
  for (const X of [A, C]) await until(X, () => !!document.getElementById('esc-final'));
  room = store.get(rk);
  assert.deepEqual([room.status, room.result.win], ['done', 'w']); assert.deepEqual(room.result.team, ['authA', 'authB', 'authC']);
  for (const X of [A, C]) {
    assert.equal(await text(X, '#esc-final'), '🚪✨ ESCAPED in ' + Math.floor(room.result.used / 60) + ':' + String(room.result.used % 60).padStart(2, '0') + '🥄 · ' + (X === A ? 'You + Poom + Fern' : 'Mint + Poom + You'));
    assert.equal(await text(X, '#esc-rooms'), '⬅ Rooms'); await X.evaluate(() => { GameTop._set({ escape1: { week: { top: [], me: null }, all: { top: [{ v: 61, name: 'Nan', pic: '', px: '' }], me: null } } }); ESC.K.render(); }); assert.ok(await X.$('#escModal [data-gtop-end="escape1"]'), '🏆 Top 5 of escape1');
    assert.equal(!!(await X.$('#esc-reveal')), false);
  }
  await shot(A, 'end');
  await until(B, () => window.__logs.some((x) => x.g === 'escape'));   // B was not on the room: the rooms list logs the team time
  assert.equal(!!(await B.$('#escModal .eso-room')), false, 'a finished room leaves the list');
  for (const X of [A, B]) {
    const logs = await X.evaluate(() => window.__logs.filter((x) => x.g === 'escape'));
    assert.equal(logs.length, 1); assert.deepEqual([logs[0].mode, logs[0].win, logs[0].score, logs[0].n], ['live3-l1', 'w', String(room.result.used), 4], 'game_plays: escape · live3-l1 · w · the team time');
    assert.equal(logs[0].res.length, 4); assert.match(logs[0].res[0], /^[LBFGSTOD]x/);
  }
  assert.equal(await C.evaluate(() => window.__logs.filter((x) => x.g === 'escape').length), 0, 'a guest logs no game_plays');
  await A.click('#esc-rooms'); await until(A, () => !!document.getElementById('eso-new'));

  // ---- 🏳 leave hands the clues over; the deadline passing = lights out with only the lock in progress
  await A.click('#eso-new'); await until(A, () => !!document.getElementById('eso-roomcode'));
  const code2 = (await text(A, '#eso-roomcode')).replace(/\D/g, '');
  await until(B, () => !!document.getElementById('eso-code'));
  await B.fill('#eso-code', code2); await B.click('#eso-join'); await until(A, () => !document.getElementById('eso-start').disabled);
  await A.click('#eso-start');
  for (const X of [A, B]) await until(X, () => !!document.getElementById('esc-flag'));
  const rk2 = roomKey();
  await B.click('#esc-flag');
  await until(B, () => !!document.getElementById('eso-new'));
  await until(A, () => /Poom left · their clues went to you/.test(document.getElementById('esc-msg').textContent) && EscOnline._st().hand.seats.length === 2);
  assert.equal(await text(A, '#esc-mate1 small'), '🏳 left');
  const bl = await B.evaluate(() => window.__logs.filter((x) => x.g === 'escape').slice(-1)[0]);
  assert.deepEqual([bl.mode, bl.win, bl.score], ['live2-l1', 'l', '600'], 'the leaver logs a loss');
  // 320 px: nothing sideways in the room
  await A.setViewportSize({ width: 320, height: 640 });
  await A.waitForTimeout(300);
  assert.ok(await A.evaluate(() => { const m = document.querySelector('#escModal .modal-content'); return m.scrollWidth <= m.clientWidth + 1 && [...m.querySelectorAll('button, .esc-mate')].every((b) => b.getBoundingClientRect().right <= m.getBoundingClientRect().right + 1); }), 'the room fits 320 px');
  await A.setViewportSize({ width: 390, height: 844 });
  poke(rk2, (r) => { r.g.deadline = Date.now() - 100; });
  await until(A, () => !!document.getElementById('esc-final'), null, 10000);
  const F2 = full(rk2), r2 = store.get(rk2);
  assert.deepEqual([r2.result.win, r2.result.reason], ['l', 'time']);
  assert.match(await text(A, '#esc-final'), /^🌑 LIGHTS OUT · 0 of 4 locks/);
  assert.equal(await text(A, '#esc-reveal'), 'The answer of ' + F2.locks[0].icon + ' ' + F2.locks[0].name + ': ' + F2.locks[0].answerText, 'only the lock in progress');
  await shot(A, 'lights-out');

  for (const X of [A, B, C, D]) assert.deepEqual(X.errors, [], 'no page errors');
  await browser.close();
  console.log('escape-online-qa: OK — 🤖 Solo │ 🌐 Friends (solo kept); room at the 🥄 picked, code, 📤 ?esc=; join by code + by link (· guest), the host\'s ✕ removes a guest, no join after the start; 3 phones on one lock each see only their own share, no answer on any phone; 👀 shows on the others 4 s; ✗ + team rest on every phone; 💡 confirm, −1:00 everywhere; open → 🔑 on its phone; 📡 away → ⤵ Take copies; ✕ and back = same clues; the door → ESCAPED everywhere, ⬅ Rooms, 🏆 escape1; game_plays live3-l1 w team time ×2 (one phone off the room logs it from the rooms list), guest none; 🏳 hands clues over (leaver logs l); deadline → lights out with only the lock in progress; 320 px fits');
})().catch((e) => { console.error(e); process.exit(1); });
