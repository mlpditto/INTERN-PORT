// V101.404 🌙 Midnight Market with friends on the REAL index.html — three phones (three logins) playing through the REAL referee
// (functions/room-act.js → room-midnight.js runs here in node on a small in-memory Firestore; the pages reach it through
// exposeFunction and their listeners poll it). Proves: the 🤖 Practice │ 🌐 Friends rail; the host opens a room (code, 📤 hands over
// ?mm=<code>), two friends join (by the code, by the link), only the host starts and only with 3; a 🤖 takes the 4th seat; every
// phone draws the same table turned to itself — "You" + my own card face up, everyone else face down, my buddy marked — and no
// phone ever receives another card; the phone in turn says "Your turn · swap n of 2" with the room's seconds, the others
// "<name> is choosing…"; 👁 shows its tag on my phone only; a swap shows as a sentence everywhere ("… took your card" on the
// phone that lost it) and the two hands change; when my time ends the card I tapped is swapped, and with nothing tapped the room
// swaps with the Bin (⏱); 📊 the same reveal everywhere, only the host has ▸ Heist 2, the others see the seconds and the clock
// alone goes on; played to the end every phone shows the result (my sum first, me + my buddy marked) and logs midnight 'live';
// 🏳 leaving hands my seat to a 🤖 and takes me back to the rooms; 320 × 568 and 360 × 640 fit without scrolling.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const R = require(path.resolve('functions/room-act.js'));
const M = require(path.resolve('public/midnight-rules.js'));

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
    for (const k of ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'mmAnimSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    localStorage.setItem('mmSound', 'off'); localStorage.setItem('mmVoice', 'off');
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
const shot = (X, n) => (process.env.MM_SHOTS ? X.locator('#mmModal .modal-content').screenshot({ path: path.join(process.env.MM_SHOTS, n + '.png') }) : null);   // optional proof pictures
const KIND = { J: '💎', G: '🪙', A: '🖼', T: '📡' }, num = (n) => (n < 0 ? '−' + -n : String(n)), cardText = (c) => KIND[c.k] + num(c.n);

(async () => {
  const browser = await chromium.launch();
  const A = await phone(browser, 'authA'), B = await phone(browser, 'authB'), C = await phone(browser, 'authC');
  const all = [A, B, C], NAME = { authA: 'Mint', authB: 'Poom', authC: 'Fern', bot1: '🤖1' }, PG = { authA: A, authB: B, authC: C };
  const roomOf = (code) => [...store.entries()].find(([k, v]) => /^rooms\/[^/]+$/.test(k) && v.code === code && v.game === 'midnight');
  const late = (rk) => { store.set(rk, Object.assign(clone(store.get(rk)), { turnDeadline: Date.now() - 100 })); };

  // the mode rail: practice stays, 🌐 Friends shows the rooms
  await A.evaluate(() => { midnightOpen(); });
  assert.deepEqual(await A.$$eval('#mmModal [aria-label="Mode"] button', (b) => b.map((x) => x.textContent + (x.classList.contains('on') ? '*' : ''))), ['🤖 Practice*', '🌐 Friends']);
  assert.ok(await A.$('#mm-start'), 'practice is still there'); assert.ok(await A.$('#mm-clock'));
  await A.click('#mm-mode-1'); await until(A, () => !!document.getElementById('mmo-new'));
  assert.equal(!!(await A.$('#mm-start')), false); assert.equal(await text(A, '#mmo-new'), '＋ New room · ⚡ live');
  assert.deepEqual(await A.$eval('#mm-key', (e) => [e.textContent, /[฀-๿]/.test(e.title) && /[가-힯]/.test(e.title)]), ['👥 3–9 · 🤖 fill to 4 · ⏱ 45 s a swap', true]);
  await shot(A, 'r1-friends-tab');
  await A.click('#mmo-new'); await until(A, () => !!document.getElementById('mmo-roomcode'));
  const code = (await text(A, '#mmo-roomcode')).replace(/\D/g, ''); assert.match(code, /^\d{4}$/);
  assert.ok(await A.$eval('#mmo-start', (b) => b.disabled), 'alone: Start waits'); assert.equal(await text(A, '#mmo-start'), '▸ Start · needs 3');
  await A.evaluate(() => { window.__clip = null; }); await A.click('#mmo-invite');
  await until(A, () => /\?mm=\d{4}/.test(window.__clip || '')); assert.match(await A.evaluate(() => window.__clip), new RegExp('Mint invites you to Midnight Market · code ' + code));
  await B.evaluate(() => { midnightOpen(); MM.online(1); }); await until(B, () => !!document.getElementById('mmo-code')); await B.fill('#mmo-code', code); await B.click('#mmo-join'); await until(B, () => !!document.getElementById('mmo-seats'));
  assert.equal(await text(A, '#mmo-start'), '▸ Start · needs 3', '2 people: still waiting (the owner\'s pick is 3–7)');
  await C.evaluate((c) => { midnightOpen(); MM.tourEnd(); MM.online(1); MMOnline.deepLink(c); }, code); await until(C, () => !!document.getElementById('mmo-seats'));   // what ?mm=<code> runs
  assert.equal(!!(await B.$('#mmo-start')), false, 'only the host starts'); assert.equal(await text(B, '#mmo-wait'), '⏳ Waiting for the host');
  await until(A, () => /Start · 3$/.test((document.getElementById('mmo-start') || {}).textContent || ''));
  assert.equal(await text(A, '#mmo-key'), '3 heists · 👥 3–9 · + 🤖 1 · ⏱ 45 s a swap', '3 people: a 🤖 will take the 4th seat');
  assert.deepEqual(await A.$$eval('#mmo-seats .mmo-f', (f) => f.map((x) => x.querySelector('.nm').textContent + ':' + x.querySelector('small').textContent)), ['You:host', 'Poom:✓', 'Fern:✓']);
  await shot(A, 'r2-room-waiting');
  await A.click('#mmo-start');
  for (const X of all) await until(X, () => !!document.querySelector('#mmModal .mm-play'));
  const [rk] = roomOf(code), room = () => store.get(rk), order = room().order, sec = () => store.get(rk + '/secret/deal'), G = () => room().g;
  assert.deepEqual(order, ['authA', 'authB', 'authC', 'bot1']);
  const seat = (X) => order.indexOf(Object.keys(PG).find((k) => PG[k] === X)), rot = (X, s) => (s - seat(X) + 4) % 4;
  const inTurn = () => PG[order[M.turn(G())]];
  const settled = (X) => until(X, (n) => { const s = MMOnline._st(); return !s.busy && s.room && s.room.g && s.room.g.log.length === n[0] && s.room.g.phase === n[1] && (n[1] === 'end' || (s.hand && s.hand.heist === s.room.g.heist)); }, [G().log.length, G().phase]);
  const sync = async () => { for (const X of all) await settled(X); };
  await sync();

  // the same table on every phone, turned to itself: You + my card up, the rest face down, my buddy marked; no phone holds another card
  for (const X of all) {
    const s = seat(X), v = await X.evaluate(() => ({ you: [...document.querySelectorAll('#mm-strip .w.me b')].map((b) => b.textContent), seats: [...document.querySelectorAll('#mmModal .mm-seat')].map((e) => e.querySelector('.nm').textContent + (e.classList.contains('bud') ? '*' : '')),
      mine: document.querySelector('#mm-mine .mm-card.up').textContent, up: document.querySelectorAll('#mmModal .mm-felt .mm-card.up').length, back: document.querySelectorAll('#mmModal .mm-felt .mm-card.back').length, mate: document.getElementById('mm-mate').textContent,
      held: JSON.stringify(MMOnline._st().room).includes('"k":'), hand: MMOnline._st().hand, head: document.querySelector('#mmModal .mm-top h3').textContent, resign: !!document.getElementById('mm-resign'), cur: GameLog._cur() && GameLog._cur().game }));
    const names = [1, 2, 3].map((i) => NAME[order[(s + i) % 4]]), bud = sec().partner[s];
    assert.deepEqual(v.you, ['You']); assert.deepEqual(v.seats, names.map((n) => n + (n === NAME[order[bud]] ? '*' : '')), 'seat ' + s + ': the others in table order, my buddy marked');
    assert.equal(v.mine, cardText(sec().at['p' + s]), 'my own card, face up'); assert.deepEqual([v.up, v.back], [0, 3 + 3 + 1], 'everything else face down');
    assert.equal(v.mate, '🤝 ' + NAME[order[bud]] + ' ⭐ 0'); assert.equal(v.held, false, 'the room on my phone holds no card');
    assert.deepEqual(Object.keys(v.hand.know), ['p' + s], 'my hand: my own card only'); assert.equal(v.head, '🌙 Midnight Market'); assert.ok(v.resign, '🏳 is in the top bar'); assert.equal(v.cur, 'midnight', 'the game clock for the admin runs');   // V101.475: the game name stays; Heist n/3 is a pill (#mm-heist)
  }
  // the phone in turn: "Your turn" + the room's seconds; the others: "<name> is choosing…", nothing to tap
  let T = inTurn(), tName = NAME[order[M.turn(G())]];
  for (const X of all) {
    const v = await X.evaluate(() => ({ cls: document.getElementById('mm-guide').className, b: document.querySelector('#mm-guide b').textContent, sec: +document.getElementById('mm-sec').textContent, can: [...document.querySelectorAll('#mmModal .mm-felt .mm-card.back')].filter((c) => !c.disabled).length, go: document.getElementById('mm-swap').textContent }));
    if (X === T) { assert.deepEqual([v.cls, v.b, v.go], ['mm-guide', 'Your turn · swap 1 of 2', '👆 Tap a card']); assert.ok(v.can > 0); } else { assert.deepEqual([v.cls, v.b, v.can, v.go], ['mm-guide wait', tName + ' is choosing…', 0, '… ' + tName]); }
    assert.ok(v.sec > 30 && v.sec <= 45, 'the room\'s 45 s on every phone: ' + v.sec);
  }
  await shot(T, 'r3-my-turn'); await shot(all.find((X) => X !== T), 'r4-waiting');
  // 👁 on my phone only
  const n0 = G().log.length;   // a 🤖 that sits before us has swapped already
  {
    await T.click('#mm-peek'); await T.click('#mm-s-f1'); await until(T, () => !!document.querySelector('#mm-s-f1 .mm-kn') && !MMOnline._st().busy);
    assert.equal(await text(T, '#mm-s-f1 .mm-kn'), cardText(sec().at.f1)); assert.equal(await text(T, '#mm-peek'), '👁 Peek · 0');
    for (const X of all.filter((x) => x !== T)) assert.equal(!!(await X.$('#mm-s-f1 .mm-kn')), false, 'nobody else sees it');
    assert.equal(G().log.length, n0, 'a look is not a swap');
  }
  // a swap with another person: a sentence everywhere, "took your card" where it was lost, both hands change
  const other = all.find((X) => X !== T), mineBefore = sec().at['p' + seat(T)], theirsBefore = sec().at['p' + seat(other)];
  await T.click('#mm-s-p' + rot(T, seat(other)));
  assert.equal(await text(T, '#mm-swap'), '⇄ Swap with ' + NAME[order[seat(other)]]);
  await T.click('#mm-swap'); await until(T, (n) => MMOnline._st().room.g.log.length > n, n0); await sync();
  const l0 = G().log[n0]; assert.deepEqual([l0.by, l0.to], [seat(T), 'p' + seat(other)]);
  assert.equal(await text(T, '#mm-mine .mm-card.up'), cardText(theirsBefore)); assert.equal(await text(other, '#mm-mine .mm-card.up'), cardText(mineBefore), 'the other hand shows its new card');
  if (G().log.length === n0 + 1) {
    assert.match(await text(T, '#mm-ev'), new RegExp('^You swapped with ' + NAME[order[seat(other)]])); assert.match(await text(other, '#mm-ev'), new RegExp('^' + tName + ' took your card'));
    const third = all.find((X) => X !== T && X !== other); assert.match(await text(third, '#mm-ev'), new RegExp('^' + tName + ' swapped with ' + NAME[order[seat(other)]]));
    assert.ok(await other.$('#mm-s-p' + rot(other, seat(T)) + ' .mm-kn'), 'I know where my old card went');
  }
  for (const X of all) assert.equal(await X.evaluate(() => JSON.stringify(MMOnline._st().room).includes('"k":')), false);

  // my time ends with a card tapped: that card is swapped; with nothing tapped: the Bin, marked ⏱
  const myTurn = async () => { await sync(); const X = inTurn(); await until(X, () => /^Your turn/.test((document.querySelector('#mm-guide b') || {}).textContent || '')); return X; };
  if (G().phase === 'swap') {
    T = await myTurn(); const n = G().log.length, tgt = M.targets(Object.assign({}, G(), { at: sec().at }), seat(T)).filter((k) => k[0] === 'p' || sec().at['p' + seat(T)].k !== 'T').find((k) => k !== 'b');
    const vk = tgt[0] === 'p' ? 'p' + rot(T, +tgt.slice(1)) : tgt;
    await T.click('#mm-s-' + vk); late(rk); await until(T, (n) => MMOnline._st().room.g.log.length > n, n); await sync();
    assert.deepEqual([G().log[n].by, G().log[n].to, !!G().log[n].auto], [seat(T), tgt, false], 'time out with a card tapped: that card, my own swap');
  }
  if (G().phase === 'swap') {
    T = await myTurn(); const n = G().log.length, holdsT = sec().at['p' + seat(T)].k === 'T';
    late(rk); await until(T, (n) => MMOnline._st().room.g.log.length > n, n); await sync();
    assert.equal(G().log[n].by, seat(T)); assert.equal(G().log[n].auto, true); if (!holdsT) assert.equal(G().log[n].to, 'b', 'nothing tapped: the Bin');
    if (G().log.length === n + 1 && G().phase === 'swap') assert.match(await text(T, '#mm-ev'), /^⏱ You swapped with /);
  }
  // play to the reveal: each phone in turn taps the first card it may and swaps
  const play = async () => { for (let i = 0; i < 40 && room().status === 'playing' && G().phase === 'swap'; i++) { const X = await myTurn(); const n = G().log.length; await X.click('#mmModal .mm-felt .mm-card.back:not([disabled])'); await X.click('#mm-swap'); await until(X, (n) => { const g = MMOnline._st().room.g; return g.log.length > n || g.phase !== 'swap'; }, n); } };
  await play();
  for (const X of all) await until(X, () => !!document.getElementById('mm-res'));
  assert.equal(G().phase, 'show'); assert.equal(G().log.length, 8, 'two swaps each, the 🤖 too');
  // 📊 the same reveal everywhere; only the host goes on, the others see the seconds
  for (const X of all) {
    const s = seat(X), v = await X.evaluate(() => ({ lab: [...document.querySelectorAll('#mmModal .mm-fence .mm-lab')].map((l) => l.textContent), fence: [...document.querySelectorAll('#mmModal .mm-fence .mm-card.up')].map((c) => c.textContent), rows: [...document.querySelectorAll('#mm-res .mm-row')].map((r) => r.querySelector('.nm').firstChild.textContent.trim().replace('🤝 ', '') + ':' + r.querySelector('.mm-card').textContent + ':' + r.querySelector('b.p').textContent).sort(), me: [...document.querySelectorAll('#mm-res .mm-row.me')].length, bud: [...document.querySelectorAll('#mm-res .mm-row.bud .mm-bud')].map((b) => b.textContent), next: document.getElementById('mm-next').textContent, dis: document.getElementById('mm-next').disabled, sum: document.getElementById('mm-sum').textContent }));
    assert.deepEqual(v.lab, ['💼 BUYER BOUGHT', '🗑 BIN']); assert.deepEqual(v.fence, ['f0', 'f1', 'f2', 'b'].map((k) => cardText(G().at[k])));
    assert.deepEqual(v.rows, G().res.map((r, i) => (i === s ? 'You' : NAME[order[i]]) + ':' + cardText(r.card) + ':' + (r.sum > 0 ? '+' : '') + num(r.sum)).sort(), 'the same reveal, my row named You');
    assert.equal(v.me, 1); assert.deepEqual(v.bud, ['🤝 ' + NAME[order[sec().partner[s]]]]);
    const bt = G().players[sec().partner[s]].total, mt = G().players[s].total; assert.equal(v.sum, 'You ⭐ ' + num(mt) + '×🤝 ' + NAME[order[sec().partner[s]]] + ' ⭐ ' + num(bt) + '=' + num(mt * bt) + 'so far');
    if (X === A) assert.deepEqual([v.next, v.dis], ['▸ Heist 2', false]); else { assert.match(v.next, /^⏳ Host · \d+$/); assert.equal(v.dis, true, 'only the host goes on'); }
  }
  await shot(A, 'r5-reveal');
  await A.click('#mm-next'); for (const X of all) await until(X, () => { const g = MMOnline._st().room.g; return g.heist === 2 && g.phase === 'swap'; });
  for (const X of all) { await until(X, () => !!document.querySelector('#mmModal .mm-play') && MMOnline._st().hand.heist === 2); assert.equal(await text(X, '#mm-heist'), 'Heist 2/3'); assert.equal(await text(X, '#mm-mine .mm-card.up'), cardText(sec().at['p' + seat(X)])); }
  // heist 2: the reveal goes on by the clock alone
  await play(); for (const X of all) await until(X, () => !!document.getElementById('mm-res'));
  late(rk); for (const X of all) await until(X, () => MMOnline._st().room.g.heist === 3);
  // heist 3 → the end: my sum first, me + my buddy marked, the same ranking, one 'live' log each
  await play(); for (const X of all) await until(X, () => !!document.getElementById('mm-res'));
  await A.click('#mm-next'); for (const X of all) await until(X, () => !!document.getElementById('mm-final'));
  const end = room(); assert.equal(end.status, 'done'); const rank = end.result.rank;
  for (const X of all) {
    const s = seat(X), uid = order[s], b = end.g.partner[s], v = await X.evaluate(() => ({ fin: document.getElementById('mm-final').textContent, sum: document.getElementById('mm-sum').textContent, rows: [...document.querySelectorAll('#mm-rank .mm-row')].map((r) => r.querySelector('.nm').textContent.replace('🤝 ', '') + '=' + r.querySelector('b.p').textContent).sort(), me: [...document.querySelectorAll('#mm-rank .mm-row.me .mm-you')].length, bud: [...document.querySelectorAll('#mm-rank .mm-row.bud .mm-bud')].map((x) => x.textContent), rooms: !!document.getElementById('mm-rooms'), again: !!document.getElementById('mm-again'), resign: !!document.getElementById('mm-resign'), logs: window.__logs }));
    assert.equal(v.sum, 'You ⭐ ' + num(end.g.players[s].total) + '×🤝 ' + NAME[order[b]] + ' ⭐ ' + num(end.g.players[b].total) + '=' + num(end.g.final[s]));
    assert.deepEqual(v.rows, end.g.final.map((f, i) => (i === s ? 'You' : NAME[order[i]]) + '=' + num(f)).sort()); assert.equal(v.me, 1); assert.deepEqual(v.bud, ['🤝 ' + NAME[order[b]]]);
    assert.match(v.fin, rank[0] === uid ? /^🏆 You win$/ : /^#\d of 4 · 🏆 /); assert.deepEqual([v.rooms, v.again, v.resign], [true, false, false], 'a room ends with ⬅ Rooms');
    assert.deepEqual(v.logs, [{ g: 'midnight', mode: 'live', win: rank[0] === uid ? 'w' : 'l', score: String(end.g.final[s]) }], 'one live log');
  }
  await shot(A, 'r6-result');
  await A.click('#mm-rooms'); await until(A, () => !!document.getElementById('mmo-new'));

  // 🏳 leaving: a 🤖 takes my seat, I am back at the rooms; small phones fit
  await A.click('#mmo-new'); await until(A, () => !!document.getElementById('mmo-roomcode'));
  const code2 = (await text(A, '#mmo-roomcode')).replace(/\D/g, '');
  for (const X of [B, C]) { await X.evaluate(() => MMOnline.leave()); await until(X, () => !!document.getElementById('mmo-code')); await X.fill('#mmo-code', code2); await X.click('#mmo-join'); await until(X, () => !!document.getElementById('mmo-seats')); }
  await until(A, () => /Start · 3$/.test((document.getElementById('mmo-start') || {}).textContent || '')); await A.click('#mmo-start');
  for (const X of all) await until(X, () => !!document.querySelector('#mmModal .mm-play'));
  const [rk2] = roomOf(code2);
  for (const [w, h] of [[320, 568], [360, 640]]) {
    await B.setViewportSize({ width: w, height: h }); await B.evaluate(() => MM._net.render());
    assert.ok(await B.$eval('#mmModal .modal-content', (c) => { const r = c.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && c.scrollHeight <= c.clientHeight + 1 && c.scrollWidth <= c.clientWidth + 1; }), w + ' × ' + h + ': the room table fits');
  }
  await B.setViewportSize({ width: 390, height: 844 });
  await C.click('#mm-resign'); await until(C, () => !!document.getElementById('mmo-new'));
  const r2 = store.get(rk2), sc = r2.order.indexOf('authC');
  assert.equal(r2.players.authC.left, true); assert.equal(r2.g.players[sc].bot, true); assert.equal(r2.status, 'playing', 'the game goes on');
  // 9 people in one room on a small phone (scripts/lib/room-nine.cjs)
  await require('./lib/room-nine.cjs')({ browser, phone, store, call: (uid, data) => R.handle({ auth: { uid }, data }, { db, HttpsError, now: Date.now(), rand }), game: 'midnight', pre: 'mmo', modal: '#mmModal',
    open: () => { midnightOpen(); MM.online(1); }, seats: '#mm-strip', item: '.w' });
  for (const X of all) assert.deepEqual(X.errors, []);
  await browser.close();
  console.log('midnight-online-qa: OK — 🤖 │ 🌐 rail; room code, 📤 ?mm=, join by code + link, host starts with 3, 🤖 4th seat; the table turned to each phone, my card only, buddy marked, no other card on any phone; Your turn + the room\'s seconds / "<name> is choosing…"; 👁 private; swaps as sentences, hands change; time out: the tapped card / the Bin ⏱; 📊 same everywhere, host or clock goes on; result with my sum, live log; 🏳 → 🤖; 320 × 568 + 360 × 640 fit');
})().catch((e) => { console.error(e); process.exit(1); });
