// V101.439 💰 Sealed Bid · the animated tutorial (owner: "Sealed Bid ควรมีสอนแบบ Liar's Ledger") on the REAL index.html, 390×844.
// Proves: the first open plays the tutorial on the real screens (seats, prize card, − / ＋ and quick picks, the reveal, the result),
// 7 steps in order with their captions (English, Thai + Korean on hover) and voices (teacher a1…a7, players p2 · p4 · p5, in order: one
// ends → the next plays) while the state moves as the voices say (my +5 and 🔒 Seal, Mint and Poom seal while Fern thinks, Poom's 7
// takes ⭐ 4, the tie at 6 rolls ⭐ 3 over, ⭐ 3 + 3 = ⭐ 6, the end with ⭐ +3 for the most 💰 left); ⏸ stops the voice and ▶ goes on;
// ⏭ and ↺; 📄 Rules opens the one-page rules and ✕ there comes back; ✕ / ▸ Play end it for good (sbAnimSeen) and the next open goes to
// the lobby; ❓ replays it; a real round in progress is not touched by it and goes on afterwards; the demo buttons do nothing; no music
// file is played; reduced motion = no movement; 320 px: nothing sideways.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

for (const f of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'p2', 'p4', 'p5']) assert.ok(fs.statSync(path.resolve('public/sealed-voice/' + f + '.mp3')).size > 10000, 'sealed-voice/' + f + '.mp3 is there');
const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
assert.ok(html.indexOf('<script src="sealed-anim.js?v=V') > html.indexOf('<script src="sealed.js?v=V'), 'sealed-anim.js is loaded after sealed.js');

(async () => {
  const browser = await chromium.launch();
  const mk = async (reduced) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript(() => {
      for (const k of ['internGuideSeen', 'journalTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off'); localStorage.setItem('sbSound', 'off');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      // a fake <audio>: records what plays; a test ends a voice with __end()
      window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
      window.__voice = () => window.__auds.filter((a) => /sealed-voice\//.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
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
      prize: t('#sb-prize b'), seats: [...document.querySelectorAll('#sba .sb-seat .st')].map((e) => e.textContent).join(''), out: t('#sb-out'), phase: g.phase, round: g.round, bids: g.bids.join() };
  });
  const file = (s) => s && s.replace(/^.*sealed-voice\//, '');

  // ---- first open: the tutorial on the real screens
  await page.click('#sch-sb-btn');
  assert.ok(await page.isVisible('#sba'), 'the first open plays the tutorial');
  assert.ok(await page.isVisible('#sba #sb-seats') && await page.isVisible('#sba #sb-prize') && await page.isVisible('#sba .sb-quick'), 'on the real round screen');
  assert.deepEqual(await page.$$eval('#sba .sb-seat .nm', (e) => e.map((x) => x.textContent)), ['You', 'Mint', 'Poom', 'Fern']);
  let s = await v(); assert.equal(s.i, 0); assert.equal(file(s.voice), 'a1.mp3'); assert.equal(s.prize, '⭐ 4'); assert.equal(await page.textContent('#sba span#sb-next'), 'next: ⭐ 3');
  assert.match(s.cap, /^Everyone has 💰 25/);
  const tip = await page.$eval('#sba-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await page.$eval('#sba #sb-prize', (e) => e.classList.contains('sba-hl')), 'the prize is marked');
  // walk the voices: each one ending plays the next; the state moves with them
  const order = [];
  for (let k = 0; k < 40 && order.length < 10; k++) {
    const cur = file((await v()).voice); if (cur && order[order.length - 1] !== cur) order.push(cur);
    if (cur === 'a3.mp3') { await page.waitForTimeout(2300); s = await v(); assert.equal(s.seats, '✅✅✅⏳', 'Mint and Poom sealed, Fern still thinks'); }
    await page.evaluate(() => window.__end()); await page.waitForTimeout(800);
    if (cur === 'a2.mp3') { s = await v(); assert.equal(s.val, '5', 'my +5'); assert.ok(await page.$eval('#sba #sb-seal', (e) => e.classList.contains('sba-hl')), '🔒 Seal marked'); }
    if (cur === 'p2.mp3') { s = await v(); assert.ok(s.i === 1 ? /^🔒 Your bid 💰 5/.test(await page.textContent('#sba #sb-mybid')) : s.i === 2, 'I sealed 5'); }
    if (cur === 'a2.mp3' || cur === 'p2.mp3') assert.equal((await v()).phase, 'bid');
  }
  assert.deepEqual(order, ['a1', 'a2', 'p2', 'a3', 'p4', 'a4', 'p5', 'a5', 'a6', 'a7'].map((x) => x + '.mp3'), 'the voices in order: teacher and players');
  s = await v(); assert.equal(s.i, 6); assert.equal(s.phase, 'end');
  assert.match(await page.textContent('#sba #sb-final'), /You win.*most 💰 left gets ⭐ \+3/);
  assert.match(await page.textContent('#sba #sb-rank'), /You💰 16 · ⭐ \+3⭐ 11/, 'the most 💰 left gets ⭐ +3');
  assert.ok(await page.isVisible('#sba-play') && await page.isVisible('#sba-try'), 'the last step waits on ▸ Play / ▸ Try it');
  assert.equal(await page.$('#sba .sb-end .sb-endrow:visible'), null, 'the real end buttons are hidden in the demo');
  // the steps in between: the reveal, the tie, the roll-over
  await page.click('#sba-again'); for (let k = 0; k < 3; k++) await page.click('#sba-next');
  s = await v(); assert.deepEqual([s.i, s.phase, s.out], [3, 'show', '🏆 Poom takes ⭐ 4pays 💰 7 · the others keep their chips'], 'Poom’s 7 takes ⭐ 4');
  await page.click('#sba-next'); s = await v(); assert.equal(s.i, 4); assert.match(s.out, /^💥 Tie at the top — nobody wins.*Mint and Fern pay 6 each · ⭐ 3 rolls over/);
  await page.click('#sba-next'); s = await v(); assert.deepEqual([s.i, s.phase, s.round, s.prize], [5, 'bid', 3, '⭐ 6']); assert.match(await page.textContent('#sba #sb-prize'), /＋ 3 rolled over/);
  // the demo buttons do nothing to a real game
  await page.evaluate(() => { SB.add(1); SB.to(9); SB.seal(); SB.next(); }); assert.equal(await page.evaluate(() => SB._g()), null, 'no real game started by the demo buttons');
  assert.equal((await v()).val, '0', 'and the demo itself does not move');
  // ⏸ / ▶
  await page.click('#sba-pause'); assert.equal(await page.evaluate(() => [SBAnim._paused(), !!window.__voice()].join()), 'true,false', '⏸ stops the voice');
  await page.click('#sba-pause'); assert.equal(file((await v()).voice), 'a6.mp3', '▶ says this step again');
  await page.click('#sba-again'); assert.equal((await v()).i, 0, '↺ from the top');
  // 📄 Rules and back
  await page.click('#sba-rules'); assert.ok(await page.isVisible('#sb-tour'), '📄 the one-page rules');
  await page.click('#sb-tnext'); assert.ok(await page.isVisible('#sba'), '▸ there comes back to the tutorial');
  // ✕: for good; the next open = the lobby; ❓ replays
  await page.click('#sba-skip'); assert.equal(await page.evaluate(() => localStorage.getItem('sbAnimSeen')), '1');
  assert.ok(await page.isVisible('#sb-start'), 'then the lobby');
  await page.evaluate(() => { SB.close(); sealedOpen(); }); assert.ok(await page.isVisible('#sb-start'), 'the next open = the lobby');
  // a real round: ❓ pauses it, the tutorial ends back in it
  await page.evaluate(() => { SB._bots(60000, 60000); SB.start(5); SB.to(4); });
  await page.click('#sb-help'); assert.ok(await page.isVisible('#sba'), '❓ replays the tutorial');
  await page.click('#sba-skip'); assert.ok(await page.isVisible('#sb-seats') && !(await page.$('#sba')), 'back in my round');
  assert.deepEqual(await page.evaluate(() => [SB._g().round, SB._g().bids[0], SB._ui().bid, SB._g().players[0].chips]), [1, null, 4, 25], 'my round untouched');
  assert.equal(await page.evaluate(() => window.__auds.filter((a) => !/sealed-voice\//.test(a.src)).length), 0, 'no music');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(page.errors, []);

  // ---- reduced motion: still; 320 px
  const rp = await mk(true);
  await rp.evaluate(() => sealedOpen());
  assert.ok(await rp.$eval('#sba', (e) => e.classList.contains('still')), 'reduced motion: no movement');
  await rp.setViewportSize({ width: 320, height: 640 });
  for (let k = 0; k < 7; k++) { assert.ok(await rp.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#sbModal .modal-content').scrollWidth <= document.querySelector('#sbModal .modal-content').clientWidth + 1), '320 px: nothing sideways, step ' + k); await rp.evaluate(() => SBAnim.next()); }
  assert.deepEqual(rp.errors, []);
  await browser.close();
  console.log('sealed-anim-qa: OK — first open = the tutorial on the real screens, 7 steps, captions TH + KR, voices a1…a7 / p2 p4 p5 in order with the state moving (+5, 🔒 Seal, Mint + Poom seal, Poom 7 takes ⭐ 4, tie 6 rolls over, ⭐ 3 + 3 = 6, end ⭐ +3), ⏸ ▶ ⏭ ↺, 📄 Rules and back, ✕ = for good, ❓ replays, a real round untouched, no music; reduced motion; 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
