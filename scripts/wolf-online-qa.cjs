// V101.430 🐺 Werewolf with friends on the REAL index.html — three phones (three logins) playing through the REAL referee
// (functions/room-act.js → room-wolf.js runs here in node on a small in-memory Firestore; the pages reach it through exposeFunction and
// their listeners poll it). Proves: the 🤖 Bots │ 🌐 Friends rail; the host opens a room (code, 📤 ?wolf=<code>), two friends join by the
// code, only the host starts with a table size and a bot level; the room never shows a living player's role, each phone sees its own role
// and a wolf sees its mates; night picks, the 🧪, the day's tags (seen by the others), ready → vote, votes secret until counted, the clock;
// 🏳 leaving hands the seat to a 🤖 and takes me back to the rooms; the game ends on every phone with every role and You win / lose;
// game_plays logs wolf 'live'; the 👥 10 friends badge.
// V101.447 🎵 music in a room (wolf.js plays it while the Werewolf window is open): on at 0.25 for every phone; the game's one 🔊 / 🔇
// (wolfSound) sits in the room header too, stops the cues and the music (kept) and fits at 320 px at night / day / vote; the room's
// nightfall howl and morning bells (WW._net.cue) duck it to 0.08 for 2.2 s, short cues do not; ✕ closing the game stops it.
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
let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

async function phone(browser, auth) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.errors = errors;
  page.on('dialog', (d) => d.accept());
  await page.exposeFunction('__roomAct', async (data) => { try { return { ok: await R.handle({ auth: { uid: auth }, data }, { db, HttpsError, now: Date.now(), rand }) }; } catch (e) { return { err: { code: e.code, details: e.details, message: e.message } }; } });
  await page.exposeFunction('__doc', (p) => (store.has(p) ? clone(store.get(p)) : null));
  await page.exposeFunction('__list', (col, uid) => [...store.keys()].filter((k) => k.startsWith(col + '/') && !k.slice(col.length + 1).includes('/') && (store.get(k).authUids || []).includes(uid)).map((k) => Object.assign({ __id: k.split('/').pop() }, clone(store.get(k)))));
  await page.addInitScript((auth) => {
    for (const k of ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'sbTourSeen', 'llTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    localStorage.setItem('wolfSound', 'on'); localStorage.setItem('ww_sound', 'off'); localStorage.setItem('intern_theme', 'off');   // V101.447 🔊 on: the music plays in the room
    window.__clip = null; window.__logs = [];
    window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, preload: '', onended: null, onerror: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
    window.__bgm = () => window.__auds.find((a) => /wolf-bgm/.test(a.src));
    window.__cues = []; window.addEventListener('DOMContentLoaded', () => { const S = window.WWSound, p = S && S.play; if (p) S.play = function (k) { const b = window.__bgm(); window.__cues.push([k, b && !b.paused ? b.volume : null]); return p.apply(this, arguments); }; });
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
const shot = (X, n) => (process.env.WW_SHOTS ? X.locator('#wolfModal .modal-content').screenshot({ path: path.join(process.env.WW_SHOTS, n + '.png') }) : null);   // optional proof pictures

(async () => {
  const browser = await chromium.launch();
  const P = { A: await phone(browser, 'authA'), B: await phone(browser, 'authB'), C: await phone(browser, 'authC') }, A = P.A, B = P.B, C = P.C;
  const roomKey = () => [...store.keys()].find((k) => /^rooms\/[^/]+$/.test(k) && store.get(k).game === 'wolf' && store.get(k).status !== 'done');
  const late = (rk) => { store.set(rk, Object.assign(clone(store.get(rk)), { turnDeadline: Date.now() - 100 })); };
  const room = () => store.get(roomKey() || [...store.keys()].filter((k) => /^rooms\/[^/]+$/.test(k) && store.get(k).game === 'wolf').pop());
  const handOf = (x) => { const k = [...store.keys()].filter((k2) => /^rooms\/[^/]+$/.test(k2) && store.get(k2).game === 'wolf').pop(); return store.get(k + '/hand/auth' + x); };

  // the mode rail: practice stays, 🌐 Friends shows the rooms
  await A.evaluate(() => { wolfOpen(); });
  assert.deepEqual(await A.$$eval('#ww-mode button', (b) => b.map((x) => x.textContent + (x.classList.contains('on') ? '*' : ''))), ['🤖 Bots*', '🌐 Friends']);
  assert.ok(await A.$('#ww-start'), 'practice is still there');
  await A.click('#ww-mode-1'); await until(A, () => !!document.getElementById('wwo-new'));
  assert.equal(!!(await A.$('#ww-start')), false); assert.equal(await text(A, '#wwo-new'), '＋ New room · ⚡ live');
  assert.deepEqual(await A.$eval('#wwo-key', (e) => [/[฀-๿]/.test(e.title) && /[가-힯]/.test(e.title)]), [true], 'TH + KR on hover');
  await A.click('#wwo-new'); await until(A, () => !!document.getElementById('wwo-roomcode'));
  const code = (await text(A, '#wwo-roomcode')).replace(/\D/g, '');
  assert.match(code, /^\d{4}$/);
  await A.click('#wwo-invite'); await until(A, () => !!window.__clip);
  assert.ok((await A.evaluate(() => window.__clip)).includes('?wolf=' + code), '📤 the link opens the room');
  // friends join by code
  for (const X of [B, C]) {
    await X.evaluate(() => { wolfOpen(); WW.online(1); }); await until(X, () => !!document.getElementById('wwo-code'));
    await X.fill('#wwo-code', code); await X.click('#wwo-join'); await until(X, () => !!document.getElementById('wwo-wait'));
  }
  await until(A, () => document.querySelectorAll('#wwo-who > div').length === 3);
  assert.equal(!!(await B.$('#wwo-start')), false, 'only the host starts');
  // the host: 6 seats (3 🤖) at 🌆 Easy · V101.431 seats up to 12 and the 🎲 extras (🏹 💘 ticked; 😈 🧱 need 7+ → grey)
  assert.deepEqual(await A.$$eval('#wwo-seats button', (b) => b.map((x) => x.textContent)), ['5', '6', '7', '8', '9', '10', '11', '12'], 'seats 5–12');
  await A.click('#wwo-s6'); await A.click('#wwo-lv1');
  assert.deepEqual(await A.$$eval('#wwo-extras button', (b) => b.map((x) => x.id.slice(6) + (x.disabled ? '-' : ''))), ['hunter', 'cupid', 'minion-', 'jester', 'mason-'], '6 seats: 😈 🧱 grey');
  assert.match(await text(A, '#wwo-x-mason'), /7\+ seats/, 'the grey chip says why');
  await A.click('#wwo-x-hunter'); await A.click('#wwo-x-cupid');
  assert.equal(await A.evaluate(() => localStorage.getItem('wolfExtras')), '["hunter","cupid"]', 'the ticks are kept on the phone');
  assert.equal(await A.$eval('#wwo-x-jester', (b) => b.disabled), true, '🏹 💘 took the 👤 the 🃏 needed');
  assert.equal(await text(A, '#wwo-start'), '▸ Start · 6 seats');
  await shot(A, 'wolfroom-lobby');
  await A.click('#wwo-start');
  for (const X of [A, B, C]) await until(X, () => !!document.getElementById('wwo-table'));
  let r = room();
  assert.deepEqual([r.status, r.order.length, r.g.players.filter((p) => p.bot).length, r.g.extras], ['playing', 6, 3, ['hunter', 'cupid']]);
  assert.ok(r.g.players.every((p) => p.role === null), 'the room never shows a living role');
  // 🎵 the music plays in the room on every phone; 🔊 / 🔇 in the room header
  const mix = (X) => X.evaluate(() => { const b = window.__bgm(); return b && { on: !b.paused, loop: b.loop, vol: b.volume, src: b.src }; });
  const M = (vol, on = true) => ({ on, loop: true, vol, src: 'assets/sounds/wolf-bgm.mp3' });
  const calm = (X) => X.waitForFunction(() => window.__bgm().volume === 0.25, null, { timeout: 4000 });
  for (const X of [A, B, C]) { await calm(X); assert.deepEqual(await mix(X), M(0.25), 'music on in the room at 0.25'); }
  assert.ok(await B.$('#wolfModal .ww-top #ww-snd'), '🔊 in the room header');
  await B.click('#ww-snd'); assert.deepEqual([await text(B, '#ww-snd'), await B.evaluate(() => localStorage.getItem('wolfSound')), (await mix(B)).on], ['🔇', 'off', false], '🔇 in the room stops the music, the one switch of the game, kept');
  await B.click('#ww-snd'); assert.deepEqual([await text(B, '#ww-snd'), await mix(B)], ['🔊', M(0.25)], '🔊 brings it back');
  // the room's cues come through WW._net.cue: the howl and the bells duck it for 2.2 s, short cues do not
  for (const k of ['night', 'morning']) { const t0 = Date.now(); await B.evaluate((x) => WW._net.cue(x), k); assert.equal((await mix(B)).vol, 0.08, k + ': ducked'); await calm(B); const dt = Date.now() - t0; assert.ok(dt >= 1900 && dt < 3800, k + ': back to 0.25 after ' + dt + ' ms'); }
  for (const k of ['bite', 'vote', 'out']) { await B.evaluate((x) => WW._net.cue(x), k); assert.equal((await mix(B)).vol, 0.25, k + ': no duck'); }
  /** 320 px: the room header with 🔊 + 🏳 + ✕ stays on one row */
  const fits320 = async (X, at) => {
    await X.setViewportSize({ width: 320, height: 640 });
    const v = await X.evaluate(() => { const t = document.querySelector('#wolfModal .ww-top'), r = t.getBoundingClientRect(), ok = [...t.children].every((c) => { const b = c.getBoundingClientRect(); return b.right <= r.right + 1 && Math.abs(b.top + b.height / 2 - (r.top + r.height / 2)) < 12; }); return { snd: !!t.querySelector('#ww-snd'), x: t.querySelectorAll('.ww-x').length, ok, over: t.scrollWidth - t.clientWidth, page: document.documentElement.scrollWidth <= innerWidth }; });
    await X.setViewportSize({ width: 390, height: 844 });
    assert.ok(v.snd && v.ok && v.over <= 1 && v.page, '320 px ' + at + ': the room header (🔊 + 🏳 + ✕) fits on one row ' + JSON.stringify(v));
  };
  await fits320(A, 'night');

  // every phone: its own role, its mates only if a wolf, a 6-seat table with "You" on my own seat
  const R2 = { A: handOf('A').role, B: handOf('B').role, C: handOf('C').role };
  for (const x of ['A', 'B', 'C']) {
    const v = await P[x].evaluate(() => ({ seats: document.querySelectorAll('#wwo-table .ww-seat').length, me: (document.querySelector('#wwo-table .ww-seat.me') || {}).textContent || '', marks: [...document.querySelectorAll('#wwo-table .mk')].map((m) => m.textContent) }));
    assert.equal(v.seats, 6); assert.ok(v.me.includes('You'), x + ': my seat says You');
    if (R2[x] !== 'wolf') assert.ok(!v.marks.includes('🐺'), x + ': no wolf marks for a non-wolf');
    else assert.equal(v.marks.filter((m) => m === '🐺').length, handOf(x).mates.length, x + ': a wolf sees its mates');
  }
  await shot(A, 'wolfroom-night');

  /** one move per phone and phase, through the UI; returns true when someone acted */
  const tapIn = (X, sel) => X.evaluate((q) => { const e = document.querySelector(q); if (e && !e.disabled) e.click(); }, sel);   // a tap that a re-render cannot detach
  async function act(x) {
    const X = P[x], h = handOf(x), g = room().g; if (!h || !g || room().status !== 'playing') return false;
    if (g.phase === 'shot' && h.shoot && await X.$('#wwo-shoot')) {   // 🏹 I died a hunter: shoot the first seat I can
      const t = (await X.$$eval('#wwo-table .ww-seat.pick', (b) => b.map((e) => +e.dataset.seat)))[0];
      if (t == null) { await tapIn(X, '#wwo-noshot'); return true; }
      await tapIn(X, '#wwo-table .ww-seat[data-seat="' + t + '"]'); await until(X, () => { const b = document.getElementById('wwo-shoot'); return !b || !b.disabled; });
      if (await X.$('#wwo-shoot:not([disabled])')) { await tapIn(X, '#wwo-shoot'); sawShot = true; } return true;
    }
    if (!h.alive) return false;
    const ids = await X.$$eval('#wwo-table .ww-seat.pick', (b) => b.map((e) => +e.dataset.seat));
    if (g.phase === 'night' && h.cupid && !h.done && ids.length > 1 && await X.$('#wwo-night-go')) {   // 💘 two seats, then go
      for (const k of ids.slice(0, 2)) await tapIn(X, '#wwo-table .ww-seat[data-seat="' + k + '"]');
      await until(X, () => { const b = document.getElementById('wwo-night-go'); return !b || !b.disabled; });
      if (await X.$('#wwo-night-go:not([disabled])')) { await tapIn(X, '#wwo-night-go'); sawCupid = true; } return true;
    }
    if (g.phase === 'night' && !h.done && ids.length && await X.$('#wwo-night-go')) {
      await tapIn(X, '#wwo-table .ww-seat[data-seat="' + ids[0] + '"]'); await until(X, () => { const b = document.getElementById('wwo-night-go'); return !b || !b.disabled; });
      if (await X.$('#wwo-night-go:not([disabled])')) await tapIn(X, '#wwo-night-go'); return true;
    }
    if (g.phase === 'witch' && h.role === 'witch' && !h.done && await X.$('#wwo-witch-go')) { if (await X.$('#wwo-heal')) await tapIn(X, '#wwo-heal'); await tapIn(X, '#wwo-witch-go'); return true; }
    if (g.phase === 'day' && !g.ready[h.seat] && await X.$('#wwo-ready')) {
      if (!g.tags[h.seat]) {
        const other = (await X.$$eval('#wwo-table .ww-seat.pick', (b) => b.map((e) => +e.dataset.seat)))[0];
        if (!(await X.$('#wwo-say'))) await tapIn(X, '#wwo-table .ww-seat[data-seat="' + other + '"]'); await until(X, () => !!document.getElementById('wwo-say') || !document.getElementById('wwo-ready'));
        if (await X.$('#wwo-say')) await tapIn(X, '#wwo-say button:first-child'); await X.waitForTimeout(250);
        return true;
      }
      await tapIn(X, '#wwo-ready'); return true;
    }
    if (g.phase === 'vote' && !g.voted[h.seat] && await X.$('#wwo-vote')) {
      if (ids.length) await tapIn(X, '#wwo-table .ww-seat[data-seat="' + ids[0] + '"]'); else await tapIn(X, '#wwo-skip');
      await until(X, () => { const b = document.getElementById('wwo-vote'); return !b || !b.disabled; });
      if (await X.$('#wwo-vote:not([disabled])')) await tapIn(X, '#wwo-vote'); return true;
    }
    return false;
  }
  let sawDay = false, sawVote = false, sawTag = false, resigned = false, sawShot = false, sawCupid = false;
  for (let guard = 0; guard < 120 && room().status === 'playing'; guard++) {
    const before = JSON.stringify(room().g);
    let acted = false;
    for (const x of resigned ? ['A', 'B'] : ['A', 'B', 'C']) { if (await act(x)) { acted = true; break; } }
    const g = room().g;
    if (g.phase === 'day' && !sawDay) {
      sawDay = true; await until(A, () => /☀️ Day/.test(document.querySelector('#wolfModal h3').textContent)); await shot(A, 'wolfroom-day'); await fits320(A, 'day');
      { // V101.438: a seat a 🤖 took over shows one public line (the log only; injected here, the referee keeps it)
        const rk = roomKey(), d = clone(store.get(rk)); d.g.idled = [{ s: 5, day: d.g.day }]; store.set(rk, d);
        await until(A, () => !!document.querySelector('#wolfModal .wwo-idle'));
        assert.match(await text(A, '#wolfModal .wwo-idle'), /^🤖 .+ went idle — a bot plays for them$/);
        assert.match(await A.getAttribute('#wolfModal .wwo-idle', 'title'), /ไม่ได้กด 2 รอบติด[\s\S]*2번 연속/);
      }
    }
    if (g.phase === 'day' && !sawTag && Object.keys(g.tags).some((s) => +s === handOf('A').seat)) {   // my tag shows on the other phones
      const s = handOf('A').seat; sawTag = true;
      await until(B, (s2) => !!document.querySelector('#wwo-table .ww-seat[data-seat="' + s2 + '"] .tag'), s);
    }
    if (g.phase === 'vote' && !sawVote) {
      sawVote = true; await until(A, () => /^🗳 Day/.test(document.querySelector('#wolfModal h3').textContent));
      assert.ok(!JSON.stringify(g).includes('ballot'), 'nobody sees the votes before they are counted'); await shot(A, 'wolfroom-vote'); await fits320(A, 'vote');
      if (!resigned && handOf('C').alive) {   // 🏳 C leaves: a 🤖 takes the seat, C is back at the rooms
        await C.click('#wwo-resign'); await until(C, () => !!document.getElementById('wwo-new')); resigned = true;
        assert.equal(room().players.authC.left, true);
      }
    }
    if (!acted && JSON.stringify(room().g) === before) { const rk = roomKey(); if (rk) late(rk); await A.waitForTimeout(1500); }
    else await A.waitForTimeout(250);
  }
  r = room();
  console.log('people acted: 💘 ' + sawCupid + ' · 🏹 ' + sawShot + ' (by the deal)');
  assert.equal(r.status, 'done', 'the game ends'); assert.ok(sawDay && sawVote, 'it walked night → day → vote');
  await until(A, () => !!document.getElementById('wwo-res'));
  for (const X of [A, B]) {
    const v = await X.evaluate(() => ({ rows: document.querySelectorAll('#wwo-res .r').length, mine: document.getElementById('wwo-mine').textContent, rooms: !!document.getElementById('wwo-rooms') }));
    assert.deepEqual([v.rows, v.rooms], [6, true]);
  }
  const won = r.result.win.includes('authA');
  assert.equal(await text(A, '#wwo-mine'), won ? '🎉 You win' : '😵 You lose');
  await shot(A, 'wolfroom-end');
  { // V101.438 ⏱ the round limit shows on the end screen (the room doc says capped)
    const k = [...store.keys()].filter((x) => /^rooms\/[^/]+$/.test(x) && store.get(x).game === 'wolf').pop(), d = clone(store.get(k));
    d.g.capped = true; store.set(k, d);
    await until(A, () => !!document.getElementById('wwo-cap'));
    assert.equal(await text(A, '#wwo-cap'), '⏱ Round limit — decided by who is left');
    assert.match(await A.getAttribute('#wwo-cap', 'title'), /ครบ 12 รอบ[\s\S]*12라운드/);
  }
  assert.deepEqual(await A.evaluate(() => window.__logs.filter((x) => x.g === 'wolf').map((x) => [x.mode, x.win])), [['live', won ? 'w' : 'l']], 'game_plays: wolf live');
  // 🎵 every nightfall howl / morning bells the room played: the music under it at 0.08; at the end it goes on at 0.25; ✕ stops it
  for (const X of [A, B]) {
    const big = (await X.evaluate(() => window.__cues)).filter(([k]) => k === 'night' || k === 'morning');
    assert.deepEqual(big.filter(([, v]) => v !== 0.08), [], 'the room\'s howls and bells: the music at 0.08 (' + big.length + ')');
    await calm(X); assert.deepEqual(await mix(X), M(0.25), 'the end: the music on at 0.25');
  }
  assert.ok((await mix(C)).on, 'back at the rooms: the window is still open, the music goes on');
  for (const X of [A, B, C]) { await X.evaluate(() => WW.close()); assert.equal((await mix(X)).on, false, '✕ closing the game stops the music'); }
  // the friends badge
  assert.equal(await A.evaluate(() => GameLock.room('wolf')), 12);   // V101.431: up to 12
  for (const X of [A, B, C]) assert.deepEqual(X.errors, []);
  await browser.close();
  console.log('wolf-online-qa: OK — 🤖 │ 🌐 rail; host opens a room (code, 📤 ?wolf=), 2 friends join by code, only the host starts (6 seats, 🤖 3 at 🌆); roles stay secret, each phone its own role, wolves see mates; night picks, 🧪, day tags seen by the others, ready → vote, votes secret until counted; 🏳 → 🤖 and back to the rooms; the game ends on every phone with the roles, You win / lose, ⬅ Rooms; game_plays wolf live; 👥 12 badge; seats 5–12, 🎲 extras ticked + kept, grey with the reason, 🏹 💘 played; 🎵 music on in the room at 0.25 on every phone, 0.08 for 2.2 s under the howl / bells, the one 🔇 / 🔊 in the room header (320 px fits), ✕ stops it');
})().catch((e) => { console.error(e); process.exit(1); });
