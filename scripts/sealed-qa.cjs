// V101.412 💰 Sealed Bid · practice (owner 2026-11-30, docs/NEXT-GAMES-PLAN.md §8, screen pick A = − / ＋ and quick picks) on the REAL
// index.html, 390×844. Proves: the 9th tile (phone row now 3 rows of 3), the PC 🎮 Games tile and 🎮 menu open it, English first with
// a Thai + Korean hover; the first open shows the ONE-page tour of the rules (5 lines), silent until 🔈 Listen, then read line after
// line (sealed-voice/t1…t5, files present); 👥 3–6 and 🤖 🥄 1–3 are remembered; a round: the seats with 💰 ⭐ and ⏳ → ✅, the prize
// card, the next prize, the 20 s clock, − / ＋ / 0 · +1 · +3 · +5 · All within my 💰, 🔒 Seal; then every bid highest first and who
// pays; out of time = bid 0; 8 rounds → the result (most ⭐, ⭐ +3 for the most 💰 left), 🏆 won X of Y in the lobby, and
// game_plays game 'sealed' mode '<seats>p-l<level>' with 8 rounds; 6 seats fit 320 px wide and 360 × 640 without scrolling.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

for (let i = 1; i <= 5; i++) assert.ok(fs.existsSync(path.resolve('public/sealed-voice/t' + i + '.mp3')), 'sealed-voice/t' + i + '.mp3 is there');
const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
for (const f of ['sealed-rules.js', 'sealed.js']) assert.ok(html.includes('<script src="' + f + '?v=V'), f + ' is loaded with a version');
assert.ok(/'midnight', 'sealed'(, 'liar')?(, 'grid')?(, 'house')?(, 'escape')?(, 'party')?(, 'signal')?(, 'mosaic')?(, 'tide')?(, 'fume')?(, 'karaoke')?(, 'snap')?]/.test(fs.readFileSync(path.resolve('firestore.rules'), 'utf8')), 'firestore.rules lets game_plays take game sealed');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { localStorage.setItem('intern_theme', 'off');   /* no season theme: 🎄 / 🎃 turn on by the date (music, photo hold) */ 
    for (const k of ['gamesRowOpen', 'internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    localStorage.setItem('sbSound', 'off'); localStorage.setItem('sbAnimSeen', '1');   /* V101.439 the animated tutorial: sealed-anim-qa.cjs */
    window.__played = []; window.Audio = function (src) { this.src = src; this.paused = true; window.__aud = this; };
    window.Audio.prototype.play = function () { this.paused = false; window.__played.push(this.src); return Promise.resolve(); };
    window.Audio.prototype.pause = function () { if (!this.paused) window.__played.push('stop'); this.paused = true; };
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.reject(new Error('off')) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => {
    document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    window.__logs = []; const see = GameLog.see; GameLog.see = function (gm, s) { window.__logs.push(JSON.parse(JSON.stringify(Object.assign({ g: gm }, s)))); return see.apply(this, arguments); };
  });
  const G = () => page.evaluate(() => JSON.parse(JSON.stringify(SB._g())));
  const KO = /[가-힯]/, TH = /[฀-๿]/;

  // the doorway: the 9th tile, 3 rows of 3, English first, Thai + Korean on hover; the PC 🎮 Games tile and 🎮 menu too
  const tiles = await page.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ t: x.textContent.replace(/\s+/g, ''), y: Math.round(x.getBoundingClientRect().top), w: x.scrollWidth <= x.clientWidth + 1, title: x.title })));
  assert.equal(tiles.length, 23); assert.match(tiles[8].t, /^💰Sealed$/);
  assert.deepEqual([0, 3, 6].map((i) => new Set(tiles.slice(i, i + 3).map((x) => x.y)).size), [1, 1, 1], '3 rows of 3'); assert.ok(tiles[3].y > tiles[0].y && tiles[6].y > tiles[3].y);
  assert.ok(tiles.every((x) => x.w), 'no tile name is cut');
  assert.ok(/^Sealed Bid · /.test(tiles[8].title) && TH.test(tiles[8].title) && KO.test(tiles[8].title), 'hover: Thai + Korean');
  assert.deepEqual(await page.$eval('#u-sb-chip', (b) => [b.textContent, b.getAttribute('onclick')]), ['💰Sealed Bidbid in secret', 'sealedOpen()']);
  assert.deepEqual(await page.$eval('#gs-sb', (b) => [b.textContent.replace(/\s+/g, ''), b.getAttribute('onclick')]), ['💰SealedBidbidinsecret', 'sealedOpen()']);

  // the first open = the tour: one page, 5 lines, silent until 🔈 Listen (V101.411), then read line after line
  await page.click('#sch-sb-btn');
  assert.ok(await page.isVisible('#sb-tour'), 'first open = the tour');
  assert.equal(await page.$$eval('#sb-tour .sb-rule', (r) => r.length), 5);
  assert.ok(await page.$$eval('#sb-tour .sb-rule', (r) => r.every((x) => !/[฀-๿]/.test(x.querySelector('b').textContent) && /[฀-๿]/.test(x.querySelector('small').textContent))), 'English line first, Thai under it');
  assert.deepEqual(await page.evaluate(() => window.__played), [], 'silent until asked');
  assert.equal(await page.textContent('#sb-voice'), '🔈 Listen');
  await page.click('#sb-voice');
  assert.deepEqual(await page.evaluate(() => window.__played), ['sealed-voice/t1.mp3']); assert.equal(await page.textContent('#sb-voice'), '⏹ Stop');
  assert.equal(await page.$$eval('#sb-tour .sb-rule', (r) => r.findIndex((x) => x.classList.contains('now'))), 0);
  await page.evaluate(() => window.__aud.onended()); assert.equal(await page.evaluate(() => window.__played.slice(-1)[0]), 'sealed-voice/t2.mp3', 'then line 2');
  await page.click('#sb-voice'); assert.equal(await page.textContent('#sb-voice'), '🔈 Listen', '⏹ Stop stops');
  await page.click('#sb-tnext');
  assert.equal(await page.evaluate(() => localStorage.getItem('sbTourSeen')), '1');

  // the lobby: players 3–6, bots 🥄 1–3, remembered; the clock is announced; English first
  assert.ok(await page.isVisible('#sb-start'));
  assert.match(await page.textContent('#sb-clock'), /20 s a round · out of time = bid 0/);
  // V101.568 🎧 the podcast: a tap plays sealed-voice/podcast.mp3, the next pauses, leaving the lobby (stop()) ends it
  const pod = () => page.evaluate(() => [document.getElementById('sb-pod').textContent, window.__played.slice(-1)[0]]);
  assert.equal((await pod())[0], '🎧');
  await page.click('#sb-pod'); assert.deepEqual(await pod(), ['⏸', 'sealed-voice/podcast.mp3'], 'plays');
  await page.click('#sb-pod'); assert.deepEqual(await pod(), ['🎧', 'stop'], 'pauses');
  await page.click('#sb-pod'); await page.click('#sb-n4'); assert.equal((await pod())[0], '⏸', 'a lobby pick keeps it playing');
  await page.evaluate(() => SB.lobby()); assert.deepEqual(await pod(), ['🎧', 'stop'], 'stop() ends it');
  assert.ok(fs.statSync(path.resolve(__dirname, '..', 'public', 'sealed-voice', 'podcast.mp3')).size > 1e6, 'the podcast file ships');
  await page.click('#sb-n6'); await page.click('#sb-lv3');
  assert.deepEqual(await page.evaluate(() => [localStorage.getItem('sbSeats'), localStorage.getItem('sbLevel')]), ['6', '3']);
  await page.click('#sb-n4'); await page.click('#sb-lv2');
  assert.equal(await page.$eval('#sb-lv3', (b) => b.textContent), '🥄🥄🥄Hard 🧠');

  // a round: seats, prize, next, clock; − / ＋ / quick picks stay within my 💰; bots ⏳ → ✅
  await page.evaluate(() => { SB._bots(150, 400); });
  await page.click('#sb-start');
  let g = await G();
  assert.equal(g.n, 4); assert.equal(g.phase, 'bid'); assert.equal(g.players[0].chips, 25);
  assert.equal(await page.$$eval('#sb-seats .sb-seat', (s) => s.length), 4);
  assert.match(await page.textContent('#sb-prize'), new RegExp('^PRIZE⭐ ' + g.order[0] + 'next: ⭐ ' + g.order[1]), 'the card says PRIZE only (the round is in the header) and holds the next prize');
  assert.match(await page.textContent('.sb-top h3'), /Round 1\/8/);
  assert.equal(!!(await page.$('.sb-play .sb-row')), false, 'no separate row under the prize card');
  assert.ok(await page.$eval('#sb-prize', (c) => !!c.querySelector('#sb-sec') && !!c.querySelector('#sb-bar')), 'the clock and its bar are inside the card');
  assert.equal(await page.textContent('#sb-next'), 'next: ⭐ ' + g.order[1]);
  assert.match(await page.textContent('#sb-sec'), /^⏱ 0:(20|19)$/);
  assert.ok(await page.$eval('#sb-minus', (b) => b.disabled), '− off at 0');
  await page.click('#sb-q3'); assert.match(await page.textContent('#sb-val'), /^5of your 💰 25$/);
  await page.click('#sb-plus'); await page.click('#sb-q2'); assert.match(await page.textContent('#sb-val'), /^9/);
  await page.click('#sb-q4'); assert.match(await page.textContent('#sb-val'), /^25/); assert.ok(await page.$eval('#sb-plus', (b) => b.disabled), '＋ off at All');
  await page.click('#sb-q0'); await page.click('#sb-q2'); await page.click('#sb-minus'); assert.match(await page.textContent('#sb-val'), /^2/);
  await page.waitForFunction(() => document.querySelectorAll('#sb-seats .sb-seat.done').length === 3, null, { timeout: 5000 });
  assert.equal(await page.$$eval('#sb-seats .st', (s) => s.map((x) => x.textContent).join('')), '⏳✅✅✅', 'the bots sealed, I have not');
  assert.equal(await page.evaluate(() => SB._g().phase), 'bid', 'the round waits for me');
  await page.click('#sb-seal');
  await page.waitForSelector('#sb-rev');
  g = await G();
  assert.equal(g.phase, 'show'); assert.equal(g.res.bids[0], 2);
  const rows = await page.$$eval('#sb-rev > div', (r) => r.map((x) => +x.querySelector('b').textContent));
  assert.deepEqual(rows, g.res.bids.slice().sort((a, b) => b - a), 'every bid, highest first');
  assert.match(await page.textContent('#sb-out'), g.res.win >= 0 ? /takes? ⭐/ : /Tie at the top|Nobody bid/);
  assert.equal(await page.evaluate(() => SB._ui().hist[0]), (g.res.win === 0 ? 'w' : g.res.tie.includes(0) ? 't' : '') + '2');
  await page.waitForFunction(() => !document.getElementById('sb-next').disabled);
  await page.click('#sb-next');
  g = await G(); assert.equal(g.round, 2); assert.equal(g.phase, 'bid');

  // out of time: my bid is 0
  await page.evaluate(() => SB._clock(2, 60));
  await page.waitForSelector('#sb-rev', { timeout: 5000 });
  g = await G(); assert.equal(g.res.bids[0], 0, 'out of time = 0');
  await page.evaluate(() => SB._clock(20, 1000));

  // the rest of the game: a few chips each round; 8 rounds → the result
  for (let r = 3; r <= 9; r++) {
    await page.waitForFunction(() => !document.getElementById('sb-next').disabled); await page.click('#sb-next');
    if (r === 9) break;
    await page.waitForSelector('#sb-seal:not([disabled])'); if (await page.$('#sb-q1:not([disabled])')) await page.click('#sb-q1'); await page.click('#sb-seal');   // out of chips: +1 is off, bid 0
    await page.waitForSelector('#sb-rev', { timeout: 5000 });
  }
  g = await G();
  assert.equal(g.phase, 'end'); assert.ok(await page.isVisible('#sb-rank'));
  assert.equal(await page.$$eval('#sb-rank > div', (r) => r.length), 4);
  const fin = await page.textContent('#sb-final'); assert.match(fin, /most ⭐ after 8 prizes · most 💰 left gets ⭐ \+3/);
  const most = Math.max(...g.players.map((p) => p.chips));
  assert.ok(g.players.every((p) => p.bonus === (p.chips === most && most > 0 ? 3 : 0)), 'the bonus went to the most 💰');
  const log = await page.evaluate(() => window.__logs.filter((x) => x.done).pop());
  assert.equal(log.g, 'sealed'); assert.equal(log.mode, '4p-l2'); assert.equal(log.res.length, 8); assert.equal(log.score, String(g.final[0]));
  assert.equal(log.win, (await page.evaluate(() => SealedRules.winners(SB._g()).includes(0))) ? 'w' : 'l');
  // V101.420 a tie on ⭐ at the top is settled by 💰 left, and the result says so; ⬅ Players and ↻ Play again share one row
  const tie = await page.evaluate(() => { const g = SB._g(); g.players.forEach((p, i) => { p.chips = [6, 13, 2, 9][i]; p.bonus = 0; }); g.final = [6, 6, 3, 1]; SB._render(); const t = document.getElementById('sb-tie'); const r = (s) => document.querySelector(s).getBoundingClientRect().top; return [t && t.textContent, Math.abs(r('.sb-back') - r('#sb-again')) < 4]; });
  assert.equal(tie[0], 'Tie on ⭐ 6 · Baron wins on 💰 left (13 vs 6)'); assert.equal(tie[1], true, 'one row');
  await page.click('.sb-back');
  assert.match(await page.textContent('#sb-won'), /^🏆 won [01] of 1 at this table$/);

  // 6 seats fit narrow phones: nothing sideways, no scroll on the bid screen at 360 × 640
  await page.click('#sb-n6'); await page.click('#sb-start');
  for (const [w, h] of [[320, 568], [360, 640]]) {
    await page.setViewportSize({ width: w, height: h });
    const f = await page.$eval('#sbModal .modal-content', (c) => ({ side: c.scrollWidth <= c.clientWidth + 1, down: c.scrollHeight <= c.clientHeight + 1, cut: [...c.querySelectorAll('.sb-seat .nm, .sb-quick button, .sb-go')].some((e) => e.scrollWidth > e.clientWidth + 1) }));
    assert.ok(f.side && !f.cut, w + ' px: nothing sideways or cut ' + JSON.stringify(f));
    if (w === 360) assert.ok(f.down, '360 × 640: the bid screen fits without scrolling');
    // V101.443 (owner) the bots have character names, the long ones a little smaller so they are not cut
    assert.deepEqual(await page.$$eval('#sb-seats .sb-seat .nm', (n) => n.map((x) => x.textContent)), ['You', 'Baron', 'Duchess', 'Broker', 'Collector', 'Heiress'], 'the bots: Baron · Duchess · Broker · Collector · Heiress');
  }
  await page.evaluate(() => SB.close());
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('sealed-qa: OK — 9th tile (3 × 3), tour silent until 🔈 Listen, lobby 3–6 × 🥄 1–3 remembered, − ＋ quick picks, bots ⏳ → ✅, reveal highest first, out of time = 0, 8 rounds → result + bonus, game_plays sealed 4p-l2, 6 seats fit 320 / 360 px');
})().catch((e) => { console.error(e); process.exit(1); });
