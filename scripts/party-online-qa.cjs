// V101.509 🎪 Party Night with friends (docs/features/party-room.md R1–R13) on the REAL index.html — phones playing through the REAL
// referee (functions/room-act.js → room-party.js runs here in node on a small in-memory Firestore; the pages reach it through
// exposeFunction and their listeners poll it). Proves: 🤖 Bots │ 🌐 Friends (the bots are still there); ＋ New room (code, 📤 ?party=<code>);
// a friend joins by the code; the host picks the seats (3–9, 🤖 🥄🥄 fill the rest); each phone draws itself as seat 0 ("You");
// title card 5 s with no tap-to-skip (R11); 🎈 grows at once on my tap (R5); 🐑 a pick can change (R7), no pick = no gate (R9);
// ⏱ ▶ Go / ✋ Stop; 🎯 the pad; no move = "⏳ no move", last, +0 (R9); round result → next on the server's clock; offline →
// "Reconnecting…" in the header and the taps wait (R8); ✕ and back = my seat (R8); the podium on both, ⬅ Rooms, no 🏆 board,
// each registered phone logs one game_plays party · room-4p (R12); a 9-seat room of long Thai names fits 320 px, the 10th phone is
// refused "Room full (9)" (R1); 🏳 Leave game → my seat plays on as 🤖, the host leaving does not stop the night (R10).
// PARTY_SHOTS=<dir> saves pictures.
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
let q = Promise.resolve();
const db = { collection: (n) => colRef(n), runTransaction: (fn) => { const run = q.then(async () => { const w = []; const tx = { get: (r) => r.get(), set: (r, v) => w.push(() => r.set(v)), update: (r, v) => w.push(() => r.update(v)) }; const out = await fn(tx); for (const f of w) await f(); return out; }); q = run.then(() => {}, () => {}); return run; } };
class HttpsError extends Error { constructor(code, msg, details) { super(msg); this.code = code; this.details = details; } }
const THAI = ['ณัฐธิดาประเสริฐวงศ์ศรีสุข', 'พิมพ์ชนกเจริญรุ่งเรืองกิจ', 'กิตติพัฒน์วรวิทย์สกุลชัย', 'ธนวัฒน์ศักดิ์สิทธิ์มงคล', 'ปภาวรินทร์อัครเดชาวงศ์', 'ศิริพรจันทร์เพ็ญวงศ์สกุล', 'อภิชาติบุญส่งเจริญผล'];
for (const [a, u, n] of [['authA', 'UA', 'Mint'], ['authB', 'UB', 'Poom'], ['authD', 'UD', THAI[0]], ['authE', 'UE', THAI[1]], ['authF', 'UF', THAI[2]], ['authG', 'UG', THAI[3]], ['authH', 'UH', THAI[4]], ['authI', 'UI', THAI[5]], ['authJ', 'UJ', THAI[6]]]) { store.set('user_auth_links/' + a, { effectiveUserId: u, verified: true, verifiedUserId: u }); store.set('users/' + u, { nickName: n }); }
store.set('user_auth_links/authC', { effectiveUserId: 'UC', verified: true, verifiedUserId: 'UC', displayName: 'Fern' });   // a guest
let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const ref = (auth, data) => R.handle({ auth: { uid: auth }, data: Object.assign({ game: 'party' }, data) }, { db, HttpsError, now: Date.now(), rand });

async function phone(browser, auth, w) {
  const page = await browser.newPage({ viewport: { width: w || 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.errors = errors;
  page.dialogs = []; page.on('dialog', (d) => { page.dialogs.push(d.message()); d.accept(); });
  await page.exposeFunction('__roomAct', async (data) => { try { return { ok: await R.handle({ auth: { uid: auth }, data }, { db, HttpsError, now: Date.now(), rand }) }; } catch (e) { return { err: { code: e.code, details: e.details, message: e.message } }; } });
  await page.exposeFunction('__doc', (p) => (store.has(p) ? clone(store.get(p)) : null));
  await page.exposeFunction('__list', (col, uid) => [...store.keys()].filter((k) => k.startsWith(col + '/') && !k.slice(col.length + 1).includes('/') && (store.get(k).authUids || []).includes(uid)).map((k) => Object.assign({ __id: k.split('/').pop() }, clone(store.get(k)))));
  await page.addInitScript((auth) => {
    for (const k of ['internGuideSeen', 'journalTourSeen', 'ptTourSeen', 'ptAnimSeen']) localStorage.setItem(k, '1');
    localStorage.setItem('ptSound', 'off'); localStorage.setItem('ptMusic', 'off'); localStorage.setItem('intern_theme', 'off'); localStorage.setItem('gameLvMax', '99');
    window.__clip = null; window.__logs = [];
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.__clip = t; return Promise.resolve(); } }, configurable: true });
    const poll = (get, cb) => { let last = '@'; const f = async () => { const v = await get(); const j = JSON.stringify(v); if (j !== last) { last = j; cb(v); } }; f(); const t = setInterval(f, 100); return () => clearInterval(t); };
    const docApi = (p) => ({ onSnapshot: (a, b) => { const cb = typeof a === 'function' ? a : b; return poll(() => window.__doc(p), (v) => cb({ exists: !!v, data: () => v })); }, collection: (n) => ({ doc: (id) => docApi(p + '/' + n + '/' + id) }) });
    const fake = { collection: (c) => ({ doc: (id) => docApi(c + '/' + id), where: (f, op, uid) => ({ onSnapshot: (cb) => poll(() => window.__list(c, uid), (v) => cb({ docs: v.map((x) => ({ id: x.__id, data: () => x })) })) }), add: () => Promise.resolve() }) };
    window.firebase = { auth: () => ({ currentUser: { uid: auth }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }),
      functions: () => ({ httpsCallable: (name) => (d) => (name === 'roomAct' ? window.__roomAct(d).then((r) => { if (r.err) { const e = new Error(r.err.message); e.code = r.err.code; e.details = r.err.details; throw e; } return { data: r.ok }; }) : Promise.reject(new Error('off'))) }),
      firestore: Object.assign(() => fake, { FieldValue: { serverTimestamp: () => 0 } }) };
  }, auth);
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); window.db = window.db || firebase.firestore();
    const s = GameLog.see; GameLog.see = function (g, x) { if (x && x.done) window.__logs.push({ g, id: x.id, mode: x.mode, win: x.win, score: x.score, n: x.n, res: x.res }); return s.apply(this, arguments); }; });
  return page;
}
const text = (p, sel) => p.$eval(sel, (e) => e.textContent.replace(/\s+/g, ' ').trim());
const until = (p, fn, arg, ms) => p.waitForFunction(fn, arg, { timeout: ms || 20000 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (X, n) => (process.env.PARTY_SHOTS ? X.locator('#ptModal .modal-content').screenshot({ path: path.join(process.env.PARTY_SHOTS, 'party-friends-' + n + '.png') }) : null);
const rooms = () => [...store.keys()].filter((k) => /^rooms\/[^/]+$/.test(k) && store.get(k).game === 'party');
const room = (rk) => store.get(rk);
const poke = (rk, f) => { const r = clone(store.get(rk)); f(r); store.set(rk, r); };
/** the server's clock runs out now (a phone or this test may `claim`) */
async function timeUp(rk) { poke(rk, (r) => { r.turnDeadline = Date.now() - 1; }); try { await ref('authA', { action: 'claim', roomId: rk.split('/')[1] }); } catch (e) { /* a phone claimed first */ } }
const phaseOn = (X, ph, game) => until(X, ([ph, game]) => { const s = window.PTOnline && PTOnline.state(); return !!s && PTOnline._st().room.g.phase === ph && (!game || PTOnline._st().room.g.game === game); }, [ph, game]);
const fits = (X) => X.evaluate(() => { const m = document.querySelector('#ptModal .modal-content'); return m.scrollWidth <= m.clientWidth + 1 && [...m.querySelectorAll('button')].every((b) => b.getBoundingClientRect().right <= m.getBoundingClientRect().right + 1); });
const overflow = (X) => X.evaluate(() => [...document.querySelectorAll('#ptModal .pt-top, #ptModal .pt-strip, #ptModal .pt-acts, #ptModal .pt-gates, #ptModal .pt-pad, #ptModal .pto-p, #ptModal .pto-seats, #ptModal .pt-rev > div')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.id || e.className));

(async () => {
  const browser = await chromium.launch();
  const A = await phone(browser, 'authA', 390), B = await phone(browser, 'authB', 320);

  // ---- the lobby switch: 🤖 Bots │ 🌐 Friends; the bots are still there
  await A.evaluate(() => partyOpen());
  await until(A, () => !!document.getElementById('pt-mode-0'));
  assert.deepEqual(await A.$$eval('#ptModal [aria-label="Mode"] button', (b) => b.map((x) => x.textContent + (x.classList.contains('on') ? '*' : ''))), ['🤖 Bots*', '🌐 Friends']);
  assert.ok(await A.$('#pt-start'), 'bots ▸ Start is still there');
  await A.click('#pt-mode-1'); await until(A, () => !!document.getElementById('pto-new'));
  assert.equal(!!(await A.$('#pt-start')), false, 'no bots Start on the friends tab');
  assert.match(await text(A, '#pto-key'), /👥 2–9 friends · 🤖 fill the table to 3/);
  assert.match(await text(A, '#pto-clock'), /no move = last place, 0 points/, 'R9 in the lobby');
  await A.click('#pto-new'); await until(A, () => !!document.getElementById('pto-roomcode'));
  const code = (await text(A, '#pto-roomcode')).replace(/\D/g, '');
  assert.match(code, /^\d{4}$/, 'a 4-digit code');
  assert.match(await text(A, '#pto-start'), /▸ Start · needs 2/); assert.ok(await A.$eval('#pto-start', (b) => b.disabled), 'R1 the host starts with 2 people');
  await A.click('#pto-invite'); await until(A, () => !!window.__clip);
  assert.match(await A.evaluate(() => window.__clip), new RegExp('invites you to Party Night · code ' + code + '\\n.*\\?party=' + code + '$'), '📤 ?party=<code>');
  await shot(A, 'waiting-room');

  // ---- a friend by the code; the host picks 4 seats (2 🤖)
  await B.evaluate(() => { partyOpen(); PT.K.online(1); });
  await until(B, () => !!document.getElementById('pto-code'));
  await B.fill('#pto-code', code); await B.click('#pto-join');
  await until(B, () => !!document.getElementById('pto-wait'));
  await until(A, () => document.querySelectorAll('#pto-seats .pto-p:not(.free)').length === 2);
  assert.deepEqual(await A.$$eval('#pto-seats .pto-p:not(.free) .nm', (n) => n.map((x) => x.textContent.trim())), ['You (host)', 'Poom']);
  assert.deepEqual(await A.$$eval('.pto-seats button', (b) => b.map((x) => x.id + (x.classList.contains('on') ? '*' : '') + (x.disabled ? '-' : ''))), ['pto-s3*', 'pto-s4', 'pto-s5', 'pto-s6', 'pto-s7', 'pto-s8', 'pto-s9'], 'R1 seats 3–9, 3 by default');
  assert.equal(await B.$$eval('.pto-seats button', (b) => b.length), 0, 'only the host picks the seats');
  assert.ok(await fits(B), 'the waiting room fits 320 px');
  await A.click('#pto-s4'); assert.match(await text(A, '#pto-start'), /▸ Start \(2 \+ 2 🤖\)/);
  await A.click('#pto-start');
  for (const X of [A, B]) await phaseOn(X, 'card');
  const rk = rooms().pop(), rid = rk.split('/')[1];
  assert.equal(room(rk).order.length, 4, 'R1 2 people + 2 🤖');

  // ---- R11 the title card: no tap to skip, it goes on the server's clock
  assert.equal(await A.$eval('#pt-card', (e) => e.tagName), 'DIV', 'R11 the title card is not a button in a room');
  assert.match(await text(A, '#pt-card'), /Round 1 of 5[\s\S]*starts in \d s/);
  await A.evaluate(() => PT.skip()); await wait(300);
  assert.equal(room(rk).g.phase, 'card', 'R11 PT.skip does nothing in a room');
  assert.deepEqual(await A.$$eval('#pt-strip .pt-sc .nm', (n) => n.map((x) => x.textContent.trim())), ['You', 'Poom', '🤖1', '🤖2'], 'A: me first');
  assert.deepEqual(await B.$$eval('#pt-strip .pt-sc .nm', (n) => n.map((x) => x.textContent.trim())), ['You', '🤖1', '🤖2', 'Mint'], 'B: me first, the table turned');
  assert.ok(await A.$('#pto-leave') && await B.$('#pto-leave'), '🏳 Leave game on both');

  const seen = new Set(); let offlineDone = false, backDone = false;
  for (let round = 1; round <= 5; round++) {
    await timeUp(rk);   // the title card's 5 s
    const G = room(rk).g, k = G.game; seen.add(k);
    for (const X of [A, B]) await phaseOn(X, 'play', k);
    assert.equal(G.round, round);

    if (!offlineDone && round === 2) {   // ---- R8 offline → Reconnecting… in the header, my taps wait; back with a fresh snapshot
      offlineDone = true;
      await B.context().setOffline(true);
      await until(B, () => !!document.getElementById('pto-recon'));
      assert.equal(await text(B, '#pto-recon'), 'Reconnecting…');
      assert.match(await B.$eval('#pto-recon', (e) => e.title), /Reconnecting… · the clock keeps going[\s\S]*กำลังเชื่อมต่อใหม่[\s\S]*다시 연결 중/, 'TH + KR on hover');
      assert.ok(await B.$eval('#pto-recon', (e) => !!e.closest('.pt-top')), 'the pill is in the header');
      assert.ok(await fits(B), 'the pill fits 320 px'); assert.deepEqual(await overflow(B), [], 'the pill: no box overflows');
      await shot(B, 'reconnecting-320');
      const before = JSON.stringify(store.get(rk + '/hand/authB'));
      await B.evaluate((k) => { if (k === 'b') PT.pump(); else if (k === 'g') PT.gate(2); else if (k === 't') PT.go(); else PT.key(7); }, k);
      await wait(600);
      assert.equal(JSON.stringify(store.get(rk + '/hand/authB')), before, 'R8 a tap while Reconnecting… sends nothing');
      await B.context().setOffline(false); await wait(400);
      poke(rk, (r) => { r.updatedAt = Date.now(); });   // the server sends the room again
      await until(B, () => !document.getElementById('pto-recon'));
    }
    if (!backDone && round === 3) {   // ---- R8 ✕ and back = my seat
      backDone = true;
      await B.click('#pt-back'); await until(B, () => !!document.querySelector('.pto-room[data-room]'));
      assert.match(await text(B, '.pto-room'), /▶ Round 3\/5/);
      await B.click('.pto-room'); await phaseOn(B, 'play', k);
      assert.equal(await text(B, '#pt-strip .pt-sc.me .nm'), 'You', 'R8 back in my seat');
    }

    if (k === 'b') {   // ---- R5 🎈 one call per pump, the page grows at once; B stops at once
      for (let i = 0; i < 3; i++) await A.click('#pt-pump');
      await until(A, () => { const s = document.getElementById('pt-size'); return !!document.getElementById('pt-pop') || (s && s.textContent === '3'); });
      await until(A, () => !document.getElementById('pt-pump') || true);
      await wait(400);
      const h = store.get(rk + '/hand/authA');
      assert.ok(h.popped || h.size === 3, 'R5 3 taps = 3 pumps on the referee');
      await B.click('#pt-stop');
      if (!h.popped) await A.click('#pt-stop');
      await until(A, () => /✋/.test(document.getElementById('pt-others').textContent) || !document.getElementById('pt-others'));
    } else if (k === 'g') {   // ---- R7 a pick can change; R9 B never picks → no gate, 🌿 0, last
      for (let pk = 1; pk <= 3; pk++) {
        await until(A, () => !!document.getElementById('pt-g0') && !document.getElementById('pt-g0').disabled);
        await A.click('#pt-g0'); await A.click('#pt-g1'); await wait(500);
        assert.equal(store.get(rk + '/hand/authA').mine, 1, 'R7 the newest pick wins');
        await timeUp(rk);
        if (pk < 3) {
          await phaseOn(A, 'reveal'); await phaseOn(B, 'reveal');
          assert.match(await text(B, '#pt-line'), /⏳ No gate this pick · You got 🌿 0/, 'R9 no pick = no gate');
          assert.equal(await A.$eval('#pt-g1', (e) => e.classList.contains('on')), true);
          await timeUp(rk); await phaseOn(A, 'play', 'g');
        }
      }
    } else if (k === 't') {   // ---- ⏱ ▶ Go / ✋ Stop on my own clock
      await A.click('#pt-go'); await B.click('#pt-go'); await wait(1200);
      assert.match(await text(A, '#pt-clk'), /^[01]\.\d\d$/, 'the clock shows for 3 s');
      await A.click('#pt-go'); await B.click('#pt-go');
    } else {   // ---- 🎯 the pad; R9 B leaves it empty
      await A.click('#pt-k3'); await A.click('#pt-k2'); await wait(500);
      assert.equal(await text(A, '#pt-num'), '32'); assert.equal(store.get(rk + '/hand/authA').mine, 32);
      await timeUp(rk);
    }
    for (const X of [A, B]) await phaseOn(X, 'result');
    assert.match(await text(A, '#pt-rtitle'), new RegExp('Round ' + round + ' · '));
    if (k === 'g' || k === 'p') {
      const rows = await A.$$eval('#pt-res > div', (d) => d.map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
      assert.match(rows[rows.length - 1], /^4.*Poom\s*⏳ no move\s*\+0$/, 'R9 no move = last, +0 · ' + rows.join(' | '));
    }
    assert.ok(await fits(B), 'round ' + round + ' result fits 320 px'); assert.deepEqual(await overflow(B), []);
    await shot(B, 'result-' + round + '-' + k);
    await timeUp(rk);   // the round result's 5 s
  }
  assert.equal(seen.size, 4, 'every mini-game played');

  // ---- the podium on both, ⬅ Rooms, no 🏆 board; R12 one game_plays party · room-4p each
  for (const X of [A, B]) await until(X, () => !!document.getElementById('pt-pod'));
  assert.ok(await A.$('#pt-rooms') && !(await A.$('#pt-again')), '⬅ Rooms, no ↻ Play again in a room');
  assert.match(await text(A, '#pt-roomnote'), /not in the 🏆 Top 5/);
  assert.equal(room(rk).status, 'done');
  for (const X of [A, B]) {
    await until(X, () => window.__logs.some((x) => x.g === 'party'));
    const logs = await X.evaluate(() => window.__logs.filter((x) => x.g === 'party'));
    assert.equal(new Set(logs.map((x) => x.id)).size, 1, 'one night · GameLog writes an id once'); assert.equal(logs[0].mode, 'room-4p', 'R12 mode room-4p'); assert.equal(logs[0].n, 5); assert.equal(logs[0].res.length, 5);
  }
  await shot(A, 'podium');
  await A.click('#pt-rooms'); await until(A, () => !!document.getElementById('pto-new'));

  // ---- R1 a 9-seat room of long Thai names fits 320 px; the 10th phone is refused
  await A.click('#pto-new'); await until(A, () => !!document.getElementById('pto-roomcode'));
  const code2 = (await text(A, '#pto-roomcode')).replace(/\D/g, '');
  await B.click('#pt-rooms').catch(() => {}); await until(B, () => !!document.getElementById('pto-code'));
  await B.fill('#pto-code', code2); await B.click('#pto-join'); await until(B, () => !!document.getElementById('pto-wait'));
  for (const a of ['authD', 'authE', 'authF', 'authG', 'authH', 'authI', 'authJ']) await ref(a, { action: 'join', code: code2 });
  await until(B, () => document.querySelectorAll('#pto-seats .pto-p:not(.free)').length === 9);
  assert.ok(await fits(B), 'a waiting room of 9 long Thai names fits 320 px'); assert.deepEqual(await overflow(B), []);
  await shot(B, 'waiting-9-320');
  const C = await phone(browser, 'authC', 390);
  await C.evaluate((c) => { partyOpen(); PT.K.online(1); PTOnline.deepLink(c); }, code2);
  await until(C, () => /Room full \(9\)/.test((document.getElementById('pto-msg') || {}).textContent || ''));
  await until(A, () => !!document.getElementById('pto-s9') && !document.getElementById('pto-s8').disabled === false);
  assert.deepEqual(await A.$$eval('.pto-seats button', (b) => b.map((x) => x.id + (x.disabled ? '-' : ''))), ['pto-s3-', 'pto-s4-', 'pto-s5-', 'pto-s6-', 'pto-s7-', 'pto-s8-', 'pto-s9'], 'R1 9 people: 9 seats only');
  await A.click('#pto-start');
  for (const X of [A, B]) await phaseOn(X, 'card');
  const rk2 = rooms().filter((x) => room(x).code === code2 && room(x).status === 'playing')[0];
  await timeUp(rk2);
  for (const X of [A, B]) await phaseOn(X, 'play');
  assert.ok(await fits(B), '9 long Thai names in play fit 320 px'); assert.deepEqual(await overflow(B), []);
  await shot(B, 'play-9-320');

  // ---- R10 🏳 B leaves: B sees the rooms, the seat plays on as 🤖; the host leaving does not stop the night
  await B.click('#pto-leave');
  assert.match(B.dialogs.pop(), /Leave the game\? Your seat plays on as a 🤖/);
  await until(B, () => !!document.getElementById('pto-new'));
  await until(B, () => !document.querySelector('.pto-room'), null, 5000).catch(async () => assert.fail('a left night is not in my rooms · ' + await text(B, '.pto-room')));
  await until(A, () => [...document.querySelectorAll('#pt-strip .nm')].some((e) => e.textContent.trim() === 'Poom 🤖'));
  await A.click('#pto-leave'); await until(A, () => !!document.getElementById('pto-new'));
  assert.equal(room(rk2).status, 'playing', 'R10 the host left · the night goes on');
  await timeUp(rk2);
  assert.equal(room(rk2).status, 'playing');

  for (const X of [A, B, C]) assert.deepEqual(X.errors, [], 'no page errors');
  for (const X of [A, B]) assert.equal(await X.evaluate(() => !!document.getElementById('pto-recon')), false, 'no Reconnecting… left over');
  await browser.close();
  console.log('party-online-qa: OK — 🤖 Bots │ 🌐 Friends, ＋ New room + 📤 ?party=, join by code, seats 3–9 (R1), me = seat 0 on each phone, title card no skip (R11), 🎈 R5 · 🐑 R7/R9 · ⏱ · 🎯 R9, Reconnecting… + taps wait (R8), ✕ and back = my seat (R8), podium + ⬅ Rooms + no 🏆 board, game_plays room-4p each (R12), 9 long Thai names fit 320 px, 10th refused, 🏳 → 🤖 and the host leaving does not stop it (R10)');
})().catch((e) => { console.error(e); process.exit(1); });
