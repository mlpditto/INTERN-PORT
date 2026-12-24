// V101.439 💰 Sealed Bid · the animated tutorial (owner: "Sealed Bid ควรมีสอนแบบ Liar's Ledger") on the REAL index.html, 390×844.
// V101.460: every start (first open, ❓) opens PAUSED on step 1 and waits for ▶ Start tutorial (owner 2026-12-04).
// Proves: the first open plays the tutorial on the real screens (seats, prize card, − / ＋ and quick picks, the reveal, the result),
// 7 steps in order with their captions (English, Thai + Korean on hover) and voices (teacher a1…a7, players p2 · p4 · p5, in order: one
// ends → the next plays) while the state moves as the voices say (my +5 and 🔒 Seal, Baron and Duchess seal while Broker thinks, Duchess's 7
// takes ⭐ 4, the tie at 6 rolls ⭐ 3 over, ⭐ 3 + 3 = ⭐ 6, the end with ⭐ +3 for the most 💰 left); ⏸ stops the voice and ▶ goes on;
// ⏭ and ↺; 📄 Rules opens the one-page rules and ✕ there comes back; ✕ / ▸ Play end it for good (sbAnimSeen) and the next open goes to
// the lobby; ❓ replays it; a real round in progress is not touched by it and goes on afterwards; the demo buttons do nothing;
// reduced motion = no movement; 320 px: nothing sideways.
// V101.442 🎵 music (owner pick sealed-b2), as in liar-anim-qa: starts on the open (a tap), assets/sounds/sealed-bgm.mp3, loops, 0.25,
// 0.08 while any voice plays (the tutorial's and the 📄 Rules 🔈 Listen), 🔇 stops it (kept as sbSound), 🔊 starts it again, the page
// hidden pauses it, ✕ closing the game stops it; the file is there.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

for (const f of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'p2', 'p4', 'p5']) assert.ok(fs.statSync(path.resolve('public/sealed-voice/' + f + '.mp3')).size > 10000, 'sealed-voice/' + f + '.mp3 is there');
const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
assert.ok(html.indexOf('<script src="sealed-anim.js?v=V') > html.indexOf('<script src="sealed.js?v=V'), 'sealed-anim.js is loaded after sealed.js');
assert.ok(fs.statSync(path.resolve('public/assets/sounds/sealed-bgm.mp3')).size > 50000, 'the music file is there');

(async () => {
  const browser = await chromium.launch();
  const mk = async (reduced) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript(() => {
      for (const k of ['gamesRowOpen', 'internGuideSeen', 'journalTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      // a fake <audio>: records what plays; a test ends a voice with __end()
      window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
      window.__voice = () => window.__auds.filter((a) => /sealed-voice\//.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /sealed-bgm/.test(a.src));
    });
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    return page;
  };
  const page = await mk(false);
  const v = () => page.evaluate(() => {
    const t = (q) => { const e = document.querySelector('#sba ' + q); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, g = SBAnim._st().g;
    return { i: SBAnim._i(), cap: t('#sba-cap'), voice: (window.__voice() || {}).src || null, val: (document.querySelector('#sba #sb-val') || {}).firstChild ? document.querySelector('#sba #sb-val').firstChild.textContent : null,
      vol: (window.__bgm() || {}).volume, prize: t('#sb-prize b'), seats: [...document.querySelectorAll('#sba .sb-seat .st')].map((e) => e.textContent).join(''), out: t('#sb-out'), phase: g.phase, round: g.round, bids: g.bids.join() };
  });
  const file = (s) => s && s.replace(/^.*sealed-voice\//, '');

  // V101.460 (owner 2026-12-04: "เกมที่มี tutorial แบบ animation จะยังไม่ auto play ทันที user ควรกดก่อนเสมอ"): every start opens PAUSED
  // on step 1 — no voice made, no timers, nothing moves — with a big ▶ Start tutorial (+ ✕ and 📄 Rules); that tap plays the first voice inside it.
  const waitsForTap = async (pg, what, rules) => {
    const n0 = await pg.evaluate(() => window.__auds.filter((a) => /sealed-voice\//.test(a.src)).length);
    const look = () => pg.evaluate(() => ({ i: SBAnim._i(), wait: SBAnim._wait(), played: SBAnim._played().length, voices: window.__auds.filter((a) => /sealed-voice\//.test(a.src)).length,
      still: document.getElementById('sba').classList.contains('still'), start: !!document.getElementById('sba-start'), pause: !!document.getElementById('sba-pause'), st: JSON.stringify(SBAnim._st()) }));
    const want = await look();
    assert.deepEqual([want.i, want.wait, want.played, want.voices, want.still, want.start, want.pause], [0, true, 0, n0, true, true, false], what + ': opens paused on step 1 — no voice, the big ▶ Start tutorial, nothing moving');
    await pg.waitForTimeout(3200);
    assert.deepEqual(await look(), want, what + ': 3 s later still step 1, no voice made, the scene unchanged (no timers)');
    assert.ok(await pg.isVisible('#sba-start') && await pg.isVisible('#sba-skip') && await pg.isVisible('#sba-rules'), what + ': ▶ Start tutorial, ✕ and 📄 Rules');
    assert.equal(await pg.textContent('#sba-start'), '▶ Start tutorial'); assert.ok(/[฀-๿]/.test(await pg.$eval('#sba-start', (e) => e.title)), 'Thai on hover');
    const b = await pg.$eval('#sba-start', (e) => e.getBoundingClientRect()); assert.ok(b.height >= 48 && b.width >= 200, what + ': a big button');
    if (rules) { await pg.click('#sba-rules'); assert.ok(await pg.isVisible('#sb-tour'), '📄 Rules while waiting'); await rules(); assert.deepEqual(await look(), want, what + ': back from 📄 Rules, still waiting'); }
    const tapped = await pg.evaluate(() => { document.getElementById('sba-start').click(); const v = window.__voice(); return { src: v && v.src.replace(/^.*\//, ''), i: SBAnim._i(), wait: SBAnim._wait(), paused: SBAnim._paused() }; });
    assert.deepEqual(tapped, { src: 'a1.mp3', i: 0, wait: false, paused: false }, what + ': the tap plays the first voice inside it');
  };
  // ---- first open: the tutorial on the real screens
  await page.click('#sch-sb-btn');
  assert.ok(await page.isVisible('#sba'), 'the first open plays the tutorial');
  assert.ok(await page.isVisible('#sba #sb-seats') && await page.isVisible('#sba #sb-prize') && await page.isVisible('#sba .sb-quick'), 'on the real round screen');
  assert.deepEqual(await page.$$eval('#sba .sb-seat .nm', (e) => e.map((x) => x.textContent)), ['You', 'Baron', 'Duchess', 'Broker']);
  const bgm = await page.evaluate(() => { const b = window.__bgm(); return b && { src: b.src, loop: b.loop, paused: b.paused }; });
  assert.deepEqual(bgm, { src: 'assets/sounds/sealed-bgm.mp3', loop: true, paused: false }, 'the music starts on the open, loops');
  await waitsForTap(page, 'first open', null);
  let s = await v(); assert.equal(s.i, 0); assert.equal(file(s.voice), 'a1.mp3'); assert.equal(s.vol, 0.08, 'ducked under the voice'); assert.equal(s.prize, '⭐ 4'); assert.equal(await page.textContent('#sba span#sb-next'), 'next: ⭐ 3');
  assert.match(s.cap, /^Everyone has 💰 25/);
  const tip = await page.$eval('#sba-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await page.$eval('#sba #sb-prize', (e) => e.classList.contains('sba-hl')), 'the prize is marked');
  // walk the voices: each one ending plays the next; the state moves with them
  const order = [], whoOf = {};   // V101.443 the speaker badge on each voice line
  for (let k = 0; k < 40 && order.length < 10; k++) {
    const cur = file((await v()).voice); if (cur && order[order.length - 1] !== cur) order.push(cur);
    if (cur && !(cur in whoOf)) whoOf[cur] = await page.textContent('#sba-who');
    if (cur === 'a3.mp3') { await page.waitForTimeout(2300); s = await v(); assert.equal(s.seats, '✅✅✅⏳', 'Baron and Duchess sealed, Broker still thinks'); }
    await page.evaluate(() => window.__end()); await page.waitForTimeout(800);
    if (cur === 'a2.mp3') { s = await v(); assert.equal(s.val, '5', 'my +5'); assert.ok(await page.$eval('#sba #sb-seal', (e) => e.classList.contains('sba-hl')), '🔒 Seal marked'); }
    if (cur === 'p2.mp3') { s = await v(); assert.ok(s.i === 1 ? /^🔒 Your bid 💰 5/.test(await page.textContent('#sba #sb-mybid')) : s.i === 2, 'I sealed 5'); }
    if (cur === 'a2.mp3' || cur === 'p2.mp3') assert.equal((await v()).phase, 'bid');
  }
  assert.deepEqual(order, ['a1', 'a2', 'p2', 'a3', 'p4', 'a4', 'p5', 'a5', 'a6', 'a7'].map((x) => x + '.mp3'), 'the voices in order: teacher and players');
  assert.deepEqual(whoOf, { 'a1.mp3': '🎓 Coach', 'a2.mp3': '🎓 Coach', 'p2.mp3': '🙂 You', 'a3.mp3': '🎓 Coach', 'p4.mp3': '🤖 Duchess', 'a4.mp3': '🎓 Coach', 'p5.mp3': '🤖 Baron', 'a5.mp3': '🎓 Coach', 'a6.mp3': '🎓 Coach', 'a7.mp3': '🎓 Coach' }, 'the badge names the speaker: 🎓 Coach, or the bot whose line plays');
  assert.equal(await page.textContent('#sba-who'), '🎓 Coach', 'nothing playing: 🎓 Coach');
  s = await v(); assert.equal(s.i, 6); assert.equal(s.phase, 'end'); assert.equal(s.vol, 0.25, 'back to 0.25 once the voice ends');
  assert.match(await page.textContent('#sba #sb-final'), /You win.*most 💰 left gets ⭐ \+3/);
  assert.match(await page.textContent('#sba #sb-rank'), /You💰 16 · ⭐ \+3⭐ 11/, 'the most 💰 left gets ⭐ +3');
  assert.ok(await page.isVisible('#sba-play') && await page.isVisible('#sba-try'), 'the last step waits on ▸ Play / ▸ Try it');
  assert.equal(!!(await page.$('#sba .sb-end .sb-endrow:visible')), false, 'the real end buttons are hidden in the demo');
  // the steps in between: the reveal, the tie, the roll-over
  await page.click('#sba-again'); for (let k = 0; k < 3; k++) await page.click('#sba-next');
  s = await v(); assert.deepEqual([s.i, s.phase, s.out], [3, 'show', '🏆 Duchess takes ⭐ 4pays 💰 7 · the others keep their chips'], 'Duchess’s 7 takes ⭐ 4');
  await page.click('#sba-next'); s = await v(); assert.equal(s.i, 4); assert.match(s.out, /^💥 Tie at the top — nobody wins.*Baron and Broker pay 6 each · ⭐ 3 rolls over/);
  await page.click('#sba-next'); s = await v(); assert.deepEqual([s.i, s.phase, s.round, s.prize], [5, 'bid', 3, '⭐ 6']); assert.match(await page.textContent('#sba #sb-prize'), /＋ 3 rolled over/);
  // the demo buttons do nothing to a real game
  await page.evaluate(() => { SB.add(1); SB.to(9); SB.seal(); SB.next(); }); assert.equal(await page.evaluate(() => SB._g()), null, 'no real game started by the demo buttons');
  assert.equal((await v()).val, '0', 'and the demo itself does not move');
  // ⏸ / ▶
  await page.click('#sba-pause'); assert.equal(await page.evaluate(() => [SBAnim._paused(), !!window.__voice()].join()), 'true,false', '⏸ stops the voice');
  assert.equal(await page.textContent('#sba-who'), '🎓 Coach', '⏸: 🎓 Coach');
  await page.click('#sba-pause'); assert.equal(file((await v()).voice), 'a6.mp3', '▶ says this step again');
  await page.click('#sba-again'); assert.equal((await v()).i, 0, '↺ from the top');
  // 📄 Rules and back
  await page.click('#sba-rules'); assert.ok(await page.isVisible('#sb-tour'), '📄 the one-page rules');
  assert.equal((await v()).vol, 0.25, 'no voice: 0.25');
  await page.click('#sb-voice'); assert.equal((await v()).vol, 0.08, '🔈 Listen on the rules ducks it too');
  await page.click('#sb-voice'); assert.equal((await v()).vol, 0.25, '⏹ Stop: back to 0.25');
  await page.click('#sb-tnext'); assert.ok(await page.isVisible('#sba'), '▸ there comes back to the tutorial');
  // ✕: for good; the next open = the lobby; ❓ replays
  await page.click('#sba-skip'); assert.equal(await page.evaluate(() => localStorage.getItem('sbAnimSeen')), '1');
  assert.ok(await page.isVisible('#sb-start'), 'then the lobby');
  await page.evaluate(() => { SB.close(); sealedOpen(); }); assert.ok(await page.isVisible('#sb-start'), 'the next open = the lobby');
  // a real round: ❓ pauses it, the tutorial ends back in it
  await page.evaluate(() => { SB._bots(60000, 60000); SB.start(5); SB.to(4); });
  await page.click('#sb-help'); assert.ok(await page.isVisible('#sba'), '❓ replays the tutorial');
  await waitsForTap(page, '❓ replay');
  await page.click('#sba-skip'); assert.ok(await page.isVisible('#sb-seats') && !(await page.$('#sba')), 'back in my round');
  assert.deepEqual(await page.evaluate(() => [SB._g().round, SB._g().bids[0], SB._ui().bid, SB._g().players[0].chips]), [1, null, 4, 25], 'my round untouched');
  assert.deepEqual(await page.evaluate(() => window.__auds.filter((a) => !/sealed-voice\//.test(a.src)).map((a) => a.src)), ['assets/sounds/sealed-bgm.mp3'], 'one music player, nothing else');
  assert.deepEqual(await page.evaluate(() => SB._music()), { on: true, vol: 0.25, loop: true, src: 'assets/sounds/sealed-bgm.mp3' }, 'SB._music()');
  // music: 🔇 / 🔊, hidden page, close
  await page.click('#sb-snd'); assert.equal(await page.evaluate(() => window.__bgm().paused), true, '🔇 stops the music');
  assert.equal(await page.evaluate(() => localStorage.getItem('sbSound')), 'off');
  await page.evaluate(() => { SB.close(); sealedOpen(); }); assert.equal(await page.evaluate(() => window.__bgm().paused), true, '🔇 is kept: the next open stays quiet');
  await page.click('#sb-snd'); assert.equal(await page.evaluate(() => window.__bgm().paused), false, '🔊 starts it again');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal(await page.evaluate(() => window.__bgm().paused), true, 'the page hidden pauses it');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal(await page.evaluate(() => window.__bgm().paused), false, 'and it comes back');
  await page.evaluate(() => SB.close()); assert.equal(await page.evaluate(() => window.__bgm().paused), true, '✕ closing the game stops it');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal(await page.evaluate(() => window.__bgm().paused), true, 'and the page coming back does not start it while the game is closed');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(page.errors, []);

  // ---- reduced motion: still; 320 px
  const rp = await mk(true);
  await rp.evaluate(() => sealedOpen());
  assert.ok(await rp.$eval('#sba', (e) => e.classList.contains('still')), 'reduced motion: no movement');
  assert.deepEqual(await rp.evaluate(() => [SBAnim._wait(), SBAnim._i(), SBAnim._played().length, !!window.__voice()]), [true, 0, 0, false], 'reduced motion: waits for the tap too');
  await rp.click('#sba-start'); assert.match(await rp.evaluate(() => window.__voice().src), /a1\.mp3$/, 'reduced motion: the tap starts it');
  await rp.setViewportSize({ width: 320, height: 640 });
  for (let k = 0; k < 7; k++) { assert.ok(await rp.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#sbModal .modal-content').scrollWidth <= document.querySelector('#sbModal .modal-content').clientWidth + 1), '320 px: nothing sideways, step ' + k); await rp.evaluate(() => SBAnim.next()); }
  // V101.443 at 320 px a bot's name fits the badge on one line (Duchess, the longest in the demo)
  await rp.evaluate(() => { SBAnim.restart(); for (let k = 0; k < 3; k++) SBAnim.next(); });
  const fit = await rp.evaluate(() => { const w = document.getElementById('sba-who'), b = document.getElementById('sba-bar').getBoundingClientRect(), r = w.getBoundingClientRect(), lh = parseFloat(getComputedStyle(w).lineHeight);
    return { t: w.textContent, one: r.height <= lh + 4, cut: w.scrollWidth > w.clientWidth + 1, inBox: r.left >= b.left && r.right <= b.right }; });
  assert.deepEqual(fit, { t: '🤖 Duchess', one: true, cut: false, inBox: true }, '320 px: 🤖 Duchess on one line in the box');
  assert.ok(await rp.evaluate(() => { const b = document.getElementById('sba-bar').getBoundingClientRect(); return [...document.querySelectorAll('#sba-bar .sba-ctl button')].every((x) => x.getBoundingClientRect().right <= b.right && x.scrollWidth <= x.clientWidth + 1); }), '320 px: ⏸ ⏭ ↺ 📄 Rules ✕ all inside the box');
  assert.deepEqual(rp.errors, []);
  await browser.close();
  console.log('sealed-anim-qa: OK — first open = the tutorial on the real screens, 7 steps, captions TH + KR, the badge 🎓 Coach / 🤖 Duchess · 🤖 Baron on their lines, voices a1…a7 / p2 p4 p5 in order with the state moving (+5, 🔒 Seal, Baron + Duchess seal, Duchess 7 takes ⭐ 4, tie 6 rolls over, ⭐ 3 + 3 = 6, end ⭐ +3), music sealed-bgm loops at 0.25, 0.08 under voices, 🔇 (kept) / 🔊 / hidden / close; ⏸ ▶ ⏭ ↺, 📄 Rules and back, ✕ = for good, ❓ replays, a real round untouched, no music; reduced motion; 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
