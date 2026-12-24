// V101.445 🌙 Midnight Market · the animated tutorial (the same kind as 💰 Sealed Bid and 🃏 Liar's Ledger) on the REAL index.html, 390×844.
// V101.460: every start (first open, ❓) opens PAUSED on step 1 and waits for ▶ Start tutorial (owner 2026-12-04).
// Proves: the first open plays the tutorial on the real screens (the table, the queue, the turn box, your card, the reveal, the result),
// 7 steps in order with their captions (English, Thai + Korean on hover) and voices (teacher a1…a7, players p3 · p4 · p5, in order: one
// ends → the next plays) while the state moves as the voices say (Fox ↔ 🗑; Owl takes the 📡 from Cat = Cat +3; Cat ↔ Fox; you tap
// the 🗑 and ⇄ Swap; ⬅ your turn again: 👁 💼 2 = 🖼 3 … 🖼 1, you take your 🖼 3 back; the cards turn: 🖼 3 × 2 = 6; the end: total × buddy);
// ⏸ stops the voice and ▶ goes on; ⏭ and ↺; 📄 Rules opens the one-page rules and ▸ there comes back; ✕ / ▸ Play end it for good
// (mmAnimSeen) and the next open goes to the lobby; ❓ replays it; a real heist in progress is not touched by it and goes on afterwards;
// the demo buttons do nothing; music: starts on the open (a tap), assets/sounds/midnight-bgm.mp3, loops, 0.25, 0.08 under a voice,
// 🔇 / a hidden page / ✕ stop it, nothing else plays; a ?mm=<code> friends link does not start it; reduced motion = no movement;
// 320 px: nothing sideways.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

for (const f of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'p3', 'p4', 'p5']) assert.ok(fs.statSync(path.resolve('public/midnight-voice/' + f + '.mp3')).size > 10000, 'midnight-voice/' + f + '.mp3 is there');
assert.ok(fs.statSync(path.resolve('public/assets/sounds/midnight-bgm.mp3')).size > 50000, 'the music file is there');
for (let i = 1; i <= 5; i++) assert.ok(fs.existsSync(path.resolve('public/midnight-voice/t' + i + '.mp3')), 'the one-page tour voice t' + i + ' is still there');
const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
assert.ok(html.indexOf('<script src="midnight-anim.js?v=V') > html.indexOf('<script src="midnight.js?v=V'), 'midnight-anim.js is loaded after midnight.js');

(async () => {
  const browser = await chromium.launch();
  const mk = async (reduced, q) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript(() => {
      for (const k of ['gamesRowOpen', 'internGuideSeen', 'journalTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      // a fake <audio>: records what plays; a test ends a voice with __end()
      window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
      window.__voice = () => window.__auds.filter((a) => /midnight-voice\//.test(a.src) && !a.paused).slice(-1)[0];
      window.__bgm = () => window.__auds.find((a) => /midnight-bgm/.test(a.src));
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
    });
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href + (q || ''), { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    return page;
  };
  const page = await mk(false);
  const v = () => page.evaluate(() => {
    const t = (q) => { const e = document.querySelector('#mma ' + q); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, g = MMAnim._st().g, u = MMAnim._st().ui;
    return { who: (document.getElementById('mma-who') || {}).textContent, vol: (window.__bgm() || {}).volume, i: MMAnim._i(), p0: g.at.p0.k + g.at.p0.n, cap: t('#mma-cap'), voice: (window.__voice() || {}).src || null, phase: g.phase, pass: g.pass, heist: g.heist, log: g.log.map((l) => l.by + l.to).join(' '),
      mine: t('#mm-mine .mm-card'), guide: t('#mm-guide'), sel: u.sel, peek: u.peek, bin: (document.querySelector('#mma #mm-s-b .mm-kn') || {}).textContent || null, f1: (document.querySelector('#mma #mm-s-f1 .mm-kn') || {}).textContent || null };
  });
  const file = (s) => s && s.replace(/^.*midnight-voice\//, '');
  const hl = (q) => page.$eval('#mma ' + q, (b) => b.classList.contains('mma-hl'));

  // V101.460 (owner 2026-12-04: "เกมที่มี tutorial แบบ animation จะยังไม่ auto play ทันที user ควรกดก่อนเสมอ"): every start opens PAUSED
  // on step 1 — no voice made, no timers, nothing moves — with a big ▶ Start tutorial (+ ✕ and 📄 Rules); that tap plays the first voice inside it.
  const waitsForTap = async (pg, what, rules) => {
    const n0 = await pg.evaluate(() => window.__auds.filter((a) => /midnight-voice\//.test(a.src)).length);
    const look = () => pg.evaluate(() => ({ i: MMAnim._i(), wait: MMAnim._wait(), played: MMAnim._played().length, voices: window.__auds.filter((a) => /midnight-voice\//.test(a.src)).length,
      still: document.getElementById('mma').classList.contains('still'), start: !!document.getElementById('mma-start'), pause: !!document.getElementById('mma-pause'), st: JSON.stringify(MMAnim._st()) }));
    const want = await look();
    assert.deepEqual([want.i, want.wait, want.played, want.voices, want.still, want.start, want.pause], [0, true, 0, n0, true, true, false], what + ': opens paused on step 1 — no voice, the big ▶ Start tutorial, nothing moving');
    await pg.waitForTimeout(3200);
    assert.deepEqual(await look(), want, what + ': 3 s later still step 1, no voice made, the scene unchanged (no timers)');
    assert.ok(await pg.isVisible('#mma-start') && await pg.isVisible('#mma-skip') && await pg.isVisible('#mma-rules'), what + ': ▶ Start tutorial, ✕ and 📄 Rules');
    assert.equal(await pg.textContent('#mma-start'), '▶ Start tutorial'); assert.ok(/[฀-๿]/.test(await pg.$eval('#mma-start', (e) => e.title)), 'Thai on hover');
    const b = await pg.$eval('#mma-start', (e) => e.getBoundingClientRect()); assert.ok(b.height >= 48 && b.width >= 200, what + ': a big button');
    if (rules) { await pg.click('#mma-rules'); assert.ok(await pg.isVisible('#mm-tour'), '📄 Rules while waiting'); await rules(); assert.deepEqual(await look(), want, what + ': back from 📄 Rules, still waiting'); }
    const tapped = await pg.evaluate(() => { document.getElementById('mma-start').click(); const v = window.__voice(); return { src: v && v.src.replace(/^.*\//, ''), i: MMAnim._i(), wait: MMAnim._wait(), paused: MMAnim._paused() }; });
    assert.deepEqual(tapped, { src: 'a1.mp3', i: 0, wait: false, paused: false }, what + ': the tap plays the first voice inside it');
  };
  // ---- first open: the tutorial on the real screens
  await page.click('#sch-mm-btn');
  assert.ok(await page.isVisible('#mma'), 'the first open plays the tutorial');
  assert.ok(await page.isVisible('#mma #mm-strip') && await page.isVisible('#mma .mm-fence') && await page.isVisible('#mma #mm-mine') && await page.isVisible('#mma #mm-guide'), 'on the real table screen');
  assert.deepEqual(await page.$$eval('#mma .mm-seat .nm', (e) => e.map((x) => x.textContent)), ['Fox', 'Owl', 'Cat']);
  assert.equal(await page.$eval('#mma .mm-seat.bud .nm', (e) => e.textContent), 'Cat', 'my 🤝 buddy is Cat');
  const bgm = await page.evaluate(() => { const b = window.__bgm(); return b && { src: b.src, loop: b.loop, paused: b.paused }; });
  assert.deepEqual(bgm, { src: 'assets/sounds/midnight-bgm.mp3', loop: true, paused: false }, 'the music starts on the open, loops');
  await waitsForTap(page, 'first open', () => page.click('#mm-tnext'));
  let s = await v(); assert.equal(s.i, 0); assert.equal(file(s.voice), 'a1.mp3'); assert.equal(s.vol, 0.08, 'ducked under the voice'); assert.equal(s.mine, '🖼3', 'my card: 🖼 3'); assert.match(s.guide, /^Fox is choosing/);
  assert.match(s.cap, /^One hidden card each/);
  const tip = await page.$eval('#mma-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await hl('#mm-mine') && await hl('.mm-fence'), 'my card and the 💼 / 🗑 are marked');
  // the controls
  assert.deepEqual(await page.$$eval('#mma-bar .mma-ctl button', (b) => b.map((x) => x.textContent)), ['⏸', '⏭', '↺', '📄 Rules', '✕']);
  // walk the voices: each one ending plays the next; the state moves with them
  const order = [], WHO = { 'p3.mp3': '🤖 Cat', 'p4.mp3': '🗣 You', 'p5.mp3': '🗣 You' };
  for (let k = 0; k < 40 && order.length < 10; k++) {
    const cur = file((await v()).voice); if (cur && order[order.length - 1] !== cur) order.push(cur);
    if (cur) assert.equal((await v()).who, WHO[cur] || '🎓 Coach', 'the badge names the speaker of ' + cur);
    if (cur === 'a2.mp3') { await page.waitForTimeout(1600); s = await v(); assert.equal(s.log, '1b', 'Fox swapped with the Bin'); assert.ok(await hl('#mm-strip'), 'the queue is marked'); assert.match(s.guide, /Fox swapped with the Bin/); }
    if (cur === 'a3.mp3') { await page.waitForTimeout(1400); s = await v(); assert.equal(s.log, '1b 2p3'); assert.match(s.guide, /Owl swapped with Cat · 📡 Cat \+3/, 'Owl took the 📡: Cat +3'); }
    if (cur === 'a5.mp3') {
      assert.deepEqual([s.i, (await v()).pass, (await v()).guide.slice(0, 23)], [4, 2, 'Your turn · swap 2 of 2'], '⬅ my turn again');
      await page.waitForTimeout(1200); assert.ok((await v()).peek && await hl('#mm-s-f1'), '👁 on, 💼 2 marked');
      await page.waitForTimeout(2400); s = await v(); assert.deepEqual([s.peek, s.f1], [false, '🖼1'], '👁 💼 2 = 🖼 1');
      assert.equal(await page.textContent('#mma #mm-peek'), '👁 Peek · 0', 'the peek is used');
    }
    await page.evaluate(() => window.__end()); await page.waitForTimeout(800);
    s = await v();
    if (cur === 'p3.mp3') assert.ok(s.i === 2 ? s.log === '1b 2p3 3p1' : s.i === 3, 'Cat swapped with Fox');
    if (cur === 'a4.mp3') { assert.equal(s.sel, 'b', 'I tap the 🗑'); assert.ok(await hl('#mm-swap')); assert.equal(await page.textContent('#mma #mm-swap'), '⇄ Swap with 🗑'); }
    if (cur === 'p4.mp3') { assert.ok(s.i === 3 || s.i === 4); assert.equal(s.mine, '🪙4', 'I swapped with the Bin'); assert.equal(s.bin, '🖼3', 'the 🗑 wears my 🖼 3 tag'); }
    if (cur === 'a5.mp3') { assert.equal(s.sel, 'b'); }
    if (cur === 'p5.mp3') { assert.equal(s.p0, 'A3', 'my 🖼 3 back'); assert.equal(s.i, 5, 'then the cards turn'); }
  }
  assert.deepEqual(order, ['a1', 'a2', 'a3', 'p3', 'a4', 'p4', 'a5', 'p5', 'a6', 'a7'].map((x) => x + '.mp3'), 'the voices in order: teacher and players');
  s = await v(); assert.equal(s.i, 6); assert.equal(s.phase, 'end');
  assert.equal(await page.textContent('#mma #mm-final'), '🏆 You win');
  assert.match(await page.textContent('#mma #mm-rank'), /^🥇You14 × +12168🥈🤝 Cat12 × +9108/, 'final = 14 × my buddy Cat\'s 12');
  assert.ok(await page.isVisible('#mma-play') && await page.isVisible('#mma-try'), 'the last step waits on ▸ Play / ▸ Try it');
  assert.equal(!!(await page.$('#mma #mm-again:visible')), false, 'the real end buttons are hidden in the demo');
  // the reveal: 🖼 3 × 2 = 6, the 📡 minus, Cat's +3
  await page.click('#mma-again'); for (let k = 0; k < 5; k++) await page.click('#mma-next');
  s = await v(); assert.deepEqual([s.i, s.phase], [5, 'show']);
  const rows = await page.$$eval('#mma #mm-res .mm-row', (r) => r.map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
  assert.deepEqual(rows, ['Cat🪙 ×1 · +3 📡🪙4+7', 'You🖼 ×2🖼3+6', 'Foxno buyer💎50', 'Owlstarts next📡−3−3'].map((x) => x.replace(/Cat/, '🤝 Cat')), 'the reveal: ' + JSON.stringify(rows));
  assert.equal(!!(await page.$('#mma #mm-next:visible')), false, 'no ▸ Heist 2 in the demo'); assert.equal(!!(await page.$('#mma #mm-coach-head')), false, 'no 🧭 in the demo');
  assert.ok(await hl('#mm-res'));
  // the demo buttons do nothing to a real game
  await page.click('#mma-again'); await page.click('#mma-next'); await page.click('#mma-next'); await page.click('#mma-next');
  await page.evaluate(() => { MM.pick('b'); MM.swap(); MM.peek(); MM.next(); }); assert.equal(await page.evaluate(() => MM._g()), null, 'no real game started by the demo buttons');
  s = await v(); assert.deepEqual([s.i, s.sel, s.log], [3, null, '1b 2p3 3p1'], 'and the demo itself does not move');
  // ⏸ / ▶
  await page.click('#mma-pause'); assert.equal(await page.evaluate(() => [MMAnim._paused(), !!window.__voice()].join()), 'true,false', '⏸ stops the voice');
  assert.equal((await v()).vol, 0.25, 'no voice: the music back up to 0.25');
  await page.click('#mma-pause'); assert.equal(file((await v()).voice), 'a4.mp3', '▶ says this step again');
  await page.click('#mma-again'); assert.equal((await v()).i, 0, '↺ from the top');
  // 📄 Rules and back
  await page.click('#mma-rules'); assert.ok(await page.isVisible('#mm-tour'), '📄 the one-page rules');
  await page.click('#mm-tnext'); assert.ok(await page.isVisible('#mma'), '▸ there comes back to the tutorial');
  // ✕: for good; the next open = the lobby; ❓ replays
  await page.click('#mma-skip'); assert.equal(await page.evaluate(() => localStorage.getItem('mmAnimSeen')), '1');
  assert.ok(await page.isVisible('#mm-start'), 'then the lobby');
  await page.evaluate(() => { MM.close(); midnightOpen(); }); assert.ok(await page.isVisible('#mm-start'), 'the next open = the lobby');
  // a real heist: ❓ pauses it, the tutorial ends back in it
  await page.evaluate(() => { MM._step(60000); MM.start(5); });
  await page.waitForFunction(() => MM._g() && MidnightRules.turn(MM._g()) >= 0);
  const before = await page.evaluate(() => JSON.stringify([MM._g().log, MM._g().at, MM._g().ti]));
  await page.click('#mm-help'); assert.ok(await page.isVisible('#mma'), '❓ replays the tutorial');
  await waitsForTap(page, '❓ replay');
  await page.click('#mma-skip'); assert.ok(await page.isVisible('#mm-guide') && !(await page.$('#mma')), 'back in my heist');
  assert.equal(await page.evaluate(() => JSON.stringify([MM._g().log, MM._g().at, MM._g().ti])), before, 'my heist untouched');
  assert.equal(await page.evaluate(() => window.__auds.filter((a) => !/midnight-voice\/|midnight-bgm/.test(a.src)).length), 0, 'no other sound file');
  assert.equal(await page.evaluate(() => window.__auds.filter((a) => /midnight-bgm/.test(a.src)).length), 1, 'one music player');
  // music: 🔇 / 🔊, hidden page, close
  await page.click('#mm-snd'); assert.equal(await page.evaluate(() => window.__bgm().paused), true, '🔇 stops the music');
  assert.equal(await page.evaluate(() => localStorage.getItem('mmSound')), 'off');
  await page.click('#mm-snd'); assert.equal(await page.evaluate(() => window.__bgm().paused), false, '🔊 starts it again');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal(await page.evaluate(() => window.__bgm().paused), true, 'the page hidden pauses it');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal(await page.evaluate(() => window.__bgm().paused), false, 'and it comes back');
  await page.evaluate(() => MM.close()); assert.equal(await page.evaluate(() => window.__bgm().paused), true, '✕ closing the game stops it');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(page.errors, []);

  // ---- a friends link (?mm=<code>) does not start it
  const dl = await mk(false); await dl.evaluate(() => applyTabDeepLink(new URLSearchParams('mm=1234'))); await dl.waitForTimeout(900);   // what ?mm=1234 runs once signed in
  assert.deepEqual(await dl.evaluate(() => [!!document.querySelector('#mma'), MMAnim.active(), getComputedStyle(document.getElementById('mmModal')).display, (document.querySelector('#mm-mode-1') || {}).className, window.__auds.filter((a) => !a.paused && /midnight-voice\//.test(a.src)).length]), [false, false, 'flex', 'on', 0], '?mm=: the friends tab, no tutorial, no voice');
  assert.deepEqual(dl.errors, []);

  // ---- reduced motion: still; 320 px
  const rp = await mk(true);
  await rp.evaluate(() => midnightOpen());
  assert.ok(await rp.$eval('#mma', (e) => e.classList.contains('still')), 'reduced motion: no movement');
  assert.deepEqual(await rp.evaluate(() => [MMAnim._wait(), MMAnim._i(), MMAnim._played().length, !!window.__voice()]), [true, 0, 0, false], 'reduced motion: waits for the tap too');
  await rp.click('#mma-start'); assert.match(await rp.evaluate(() => window.__voice().src), /a1\.mp3$/, 'reduced motion: the tap starts it');
  await rp.setViewportSize({ width: 320, height: 640 });
  await rp.evaluate(() => { MMAnim.next(); MMAnim.next(); }); await rp.evaluate(() => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } });
  assert.deepEqual(await rp.$eval('#mma-who', (e) => [e.textContent, e.scrollWidth <= e.clientWidth + 1, e.getBoundingClientRect().height < 30]), ['🤖 Cat', true, true], '320 px: the speaker badge fits on one line');
  await rp.evaluate(() => MMAnim.restart());
  for (let k = 0; k < 7; k++) { assert.ok(await rp.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#mmModal .modal-content').scrollWidth <= document.querySelector('#mmModal .modal-content').clientWidth + 1), '320 px: nothing sideways, step ' + k); await rp.evaluate(() => MMAnim.next()); }
  assert.deepEqual(rp.errors, []);
  await browser.close();
  console.log('midnight-anim-qa: OK — first open = the tutorial on the real screens, 7 steps, captions TH + KR, voices a1…a7 / p3 p4 p5 in order with the state moving (Fox ↔ 🗑, Owl takes the 📡 = Cat +3, my ⇄ 🗑, ⬅ 👁 💼 2 = 🖼, my 🖼 3 back, 🖼 3 × 2 = 6, end total × buddy), ⏸ ▶ ⏭ ↺, 📄 Rules and back, ✕ = for good, ❓ replays, a real heist untouched; music midnight-bgm loops at 0.25, 0.08 under voices, 🔇 / hidden / close stop it; ?mm= does not start it; reduced motion; 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
