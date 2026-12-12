// V101.467 🎪 Party Night · mini-games vs bots (docs/features/party-night.md; 🎯 Point Eight added 2026-12-05) on the REAL index.html
// through the 🧰 kit harness, phone
// 390 × 844 + 320 / 360 px. Proves: the 14th tile (phone row, PC 🎮 Games tile and 🎮 menu, all partyOpen()), English first, Thai +
// Korean + 👥 on hover, 🔒 LV.3; the first open = the 🎬 step tutorial paused on step 1 (V101.469, party-anim-qa.cjs drives it), its
// 📄 Rules = the ONE-page tour (6 lines), silent until 🔈 Listen (party-voice/t1…t6), ✕ = ptAnimSeen → the lobby; header 🔊 ❓ ✕;
// music 0.25 / 0.08 under a voice / 🔇 / hidden / ✕ (assets/sounds/party-bgm.mp3, party-a);
// the lobby: 👥 3–6 and 🥄 1–3 kept (ptSeats, ptLevel), the clock note, the 🏆 line; a seeded night (🎈 🐑 ⏱ 🎈 🎯): a title card
// (tap to skip), 🎈 pump + stop (the balloon looks the same whatever the pop point; the pop point is not in the DOM), 🐑 3 picks
// with a time-out, ⏱ ▶ Go / ✋ Stop with the clock hidden after 3 s and standing still while ❓ is open, round results + points, a 💥
// pop, 🎯 in round 5 with 🔥 ×2 (the pad types and restarts over 100, −/+ nudge, my number secret from the DOM, out of time = a 🎲
// random number, the result's 0–100 line with the average and 🎯 target, equal distance shares a place); the podium, my place, 🏆
// All time Top 5, ⬅ Games · ↻ Play again; a 🤝 shared win; one game_plays (party,
// 4p-l2, 5 rounds, res b/g/t/p + my place, score = my points); "won X of 1"; 320 / 360 px at 6 seats: the score strip on one line.
// Every assert's message quotes the doc's rule it checks. PARTY_SHOTS=<dir> also saves the screens for the owner.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./lib/game-kit-harness.cjs');
const SHOTS = process.env.PARTY_SHOTS || '';
const PartyRules = require(path.resolve(H.ROOT, 'public/party-rules.js'));
const read = (f) => fs.readFileSync(path.resolve(H.ROOT, f), 'utf8');

for (let i = 1; i <= 6; i++) assert.ok(fs.existsSync(path.resolve(H.ROOT, 'public/party-voice/t' + i + '.mp3')), 'rule 25: voice public/party-voice/t' + i + '.mp3 (t6 🎯 added 2026-12-05)');
assert.ok(fs.existsSync(path.resolve(H.ROOT, 'public/assets/sounds/party-bgm.mp3')), 'rule 23: 🎵 public/assets/sounds/party-bgm.mp3');
const html = read('public/index.html');
for (const f of ['party-rules.js', 'party.js']) assert.ok(html.includes('<script src="' + f + '?v=V'), f + ' is loaded with a version');
assert.ok(html.indexOf('"game-kit.js') < html.indexOf('"party.js'), 'the kit before the game');
assert.ok(/'escape', 'party'(, 'signal')?(, 'mosaic')?(, 'tide')?(, 'fume')?(, 'karaoke')?(, 'snap')?\]/.test(read('firestore.rules')), "rule 20: game_plays: game party (add to firestore.rules — deploy rules)");
for (const f of ['public/game-top-rank.js', 'functions/game-top-rank.js']) {
  const T = require(path.resolve(H.ROOT, f)); assert.ok(T.GAMES.includes('party'), f + ': a 🏆 board for party');
  const ps = [{ userId: 'a', game: 'party', mode: '4p-l3', win: 'w', endedAt: 1 }, { userId: 'a', game: 'party', mode: '4p-l2', win: 'w', endedAt: 2 }, { userId: 'b', game: 'party', mode: '5p-l3', win: 'l', endedAt: 3 }];
  assert.deepEqual(T.board(ps, 'party').map((r) => [r.userId, r.v]), [['a', 1], ['b', null]].filter((r) => r[1] != null), 'rule 21: 🏆 Top 5 counts nights won against 🧠 Hard bots (<n>p-l3)');
}
assert.match(read('public/game-admin.js'), /\['party', '🎪', 'Party Night'/, 'rule 20: Admin 🎮: a 🎪 chip');
assert.match(read('public/game-admin.js'), /party: 'night'/, 'rule 20: unit "night"');

(async () => {
  const t = await H.open({ local: { ptSound: 'on' } });
  const p = t.page, G = () => p.evaluate(() => JSON.parse(JSON.stringify(PT._g()))), phase = (ph) => p.waitForFunction((x) => PT._ui() && PT._ui().phase === x, ph, { timeout: 20000 });
  const shot = (n) => (SHOTS ? p.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);

  // the doorway: the 14th tile (after 🔦), hover, the PC tile and menu, 🔒 LV.3
  const tiles = await p.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ id: x.id, t: x.textContent.replace(/\s+/g, ''), title: x.title, w: x.scrollWidth <= x.clientWidth + 1 })));
  const last = tiles[13];
  assert.equal(tiles.length, 20);   // V101.470 📈 the 15th game assert.equal(last.id, 'sch-party-btn', 'Games grid ▸ 🎪 Party Night (14th tile)'); assert.equal(last.t, '🎪Party'); assert.ok(tiles.every((x) => x.w), 'no tile name is cut');
  const tip = last.title.split('\n');
  assert.ok(tip.length === 3 && /^Party Night · /.test(tip[0]) && H.TH.test(tip[0]) && H.KO.test(tip[1]) && tip[2] === '👥 🤖 3–6 · 🌐 2–6', 'hover: Thai, Korean, 👥 🤖 3–6 · 🌐 2–6 (V101.509 🌐 Friends)');
  assert.deepEqual(await p.$eval('#u-party-chip', (b) => [b.textContent, b.getAttribute('onclick')]), ['🎪Party Nightmini-game night', 'partyOpen()']);
  assert.deepEqual(await p.$eval('#gs-party', (b) => [b.textContent.replace(/\s+/g, ''), b.getAttribute('onclick')]), ['🎪PartyNightmini-gamenight', 'partyOpen()']);
  assert.equal(await p.evaluate(() => GameLock.need('party')), 3, 'rule 22: 🔒 opens at LV.3');
  assert.equal(await p.evaluate(() => GameLock.opens(3)), '🪞 Memory Fracture · 🎪 Party Night · 🐺 Werewolf', 'rule 22: ORDER gets party after spot');
  assert.equal(await p.evaluate(() => { window.myUserDoc = {}; myScore = 14; updateGrandLineDashboard(); return lvNow; }), 2);
  assert.equal(await p.$eval('#sch-party-btn', (e) => e.classList.contains('gl-lock') && e.querySelector('.gl-b').textContent), '🔒 LV.3', 'Below its LV: 🔒 LV.n and the lock sheet');
  await p.click('#sch-party-btn');
  assert.equal(await p.evaluate(() => [getComputedStyle(document.getElementById('gameLockModal')).display, document.getElementById('gl-name').textContent].join()), 'flex,🔒 Party Night', 'the lock sheet, not the game');
  await p.click('#gl-close');

  // rule 24: the first open = the 🎬 step tutorial, paused on step 1 (scripts/party-anim-qa.cjs drives the steps)
  await p.evaluate(() => partyOpen());
  assert.ok(await p.isVisible('#pta-start') && await p.isVisible('#pta-rules') && await p.isVisible('#pta-skip'), 'rule 24: the first open = the tutorial paused, ▶ Start tutorial · 📄 Rules · ✕');
  assert.equal(await p.textContent('#pta-start'), '▶ Start tutorial');
  // rule 25: its 📄 Rules = the one-page tour, 6 lines, silent until 🔈 Listen
  await p.click('#pta-rules');
  assert.equal(await p.textContent('#pt-tour h3'), '🎪 Party Night');
  await H.tour(t, { key: 'pt', lines: 6, voice: 'party-voice/t' });
  assert.deepEqual(await p.$$eval('#pt-tour .pt-rule b', (b) => b.map((x) => x.textContent)), ['5 quick mini-games · everyone plays at the same time', '🎈 Pump the balloon and stop before it pops · biggest wins', '🐑 Pick the gate the fewest others pick', '⏱ Stop the hidden clock at 10.00 s', '🎯 Pick 0–100 · nearest to 0.8 × the average wins', '1st 3 · 2nd 2 · 3rd 1 points · the last round counts double'], 'rule 25: ❓ 📄 Rules: one page, 6 lines (the doc\'s table; line 5 🎯 with the mini-games, points last — owner 2026-12-05)');
  assert.equal(await p.$eval('#pt-tour .pt-rule:nth-child(5) small', (e) => e.textContent), 'เลือกเลขศูนย์ถึงร้อย ใกล้แปดสิบเปอร์เซ็นต์ของค่าเฉลี่ยที่สุดชนะค่ะ', 'rule 25: the 🎯 Thai voice line (t5, line 5)');
  assert.equal(await p.$eval('#pt-tour .pt-rule:nth-child(3) small', (e) => e.textContent), 'เลือกประตูที่คนเลือกน้อยที่สุดนะคะ', 'rule 25: the Thai voice line under each');
  await p.click('#pt-tnext');
  assert.equal(await p.evaluate(() => localStorage.getItem('ptTourSeen')), '1', 'rule 19: localStorage ptTourSeen');
  assert.ok(await p.isVisible('#pta-start'), 'the tour\'s ▸ Start comes back to the tutorial, still waiting');
  await p.click('#pta-skip');
  assert.equal(await p.evaluate(() => localStorage.getItem('ptAnimSeen')), '1', 'rule 19/24: ✕ writes ptAnimSeen');
  assert.ok(await p.isVisible('#pt-start') && !(await p.$('#pta')), '✕ → the lobby; the next open skips the tutorial');

  // the header and the music (rule 23)
  await H.shell(t, { key: 'pt', name: 'Party Night' });
  assert.equal(await p.evaluate(() => localStorage.getItem('ptSound')), 'on', 'rule 19: localStorage ptSound (🔇 kept)');
  await H.music(t, { key: 'pt', src: 'assets/sounds/party-bgm.mp3' });
  assert.ok(/party-a 'Balloon Pop Groove' — owner's pick 2026-12-04/.test(read('public/party.js')), "rule 23: party-a 'Balloon Pop Groove' — owner's pick");

  // the lobby: 👥 3–6, 🥄 1–3, kept; the 🏆 line; the rule in 2 lines; the clock note
  assert.deepEqual(await p.$$eval('#ptModal .pt-pick button', (b) => b.map((x) => x.id)), ['pt-mode-0', 'pt-mode-1', 'pt-n3', 'pt-n4', 'pt-n5', 'pt-n6', 'pt-lv1', 'pt-lv2', 'pt-lv3'], 'Lobby: 🤖 Bots │ 🌐 Friends (V101.509), 👥 3 · 4 · 5 · 6 seats, 🥄 chips');
  await p.click('#pt-n5'); await p.click('#pt-lv3');
  assert.deepEqual(await p.evaluate(() => [localStorage.getItem('ptSeats'), localStorage.getItem('ptLevel')]), ['5', '3'], 'rule 19: localStorage ptSeats, ptLevel (both kept)');
  assert.ok(await p.$('#ptModal [data-gtop="party"]'), 'the 🏆 line');
  const rule = await p.$eval('#pt-rule1', (e) => [e.innerText, e.title]);
  assert.match(rule[0], /^5 quick mini-games · everyone plays at the same time\n1st 3 · 2nd 2 · 3rd 1 points · the last round counts ×2$/, 'Lobby: 2 rule lines'); assert.ok(H.TH.test(rule[1]) && H.KO.test(rule[1]));
  assert.equal(await p.textContent('#pt-clock'), '⏱ 🎈 🎯 25 s · 🐑 3 × 11 s · ⏱ 20 s · out of time = 🎈 stops · 🐑 a random gate · ⏱ last · 🎯 a random number');
  await p.click('#pt-n4'); await p.click('#pt-lv2');
  await shot('party-lobby');

  // rule 28 (engine): equal distance shares the higher place (sum 100 → 🎯 20: distances 10 · 10 · 5 · 15)
  {
    const n = PartyRules.create([0, 1, 2, 3].map((i) => ({ id: 'p' + i })), 2);
    let guard = 0; while (PartyRules.cur(n).game !== 'p' && guard++ < 10) { PartyRules.botRound(n); PartyRules.finish(n); PartyRules.next(n); }
    [[0, 10], [1, 30], [2, 25], [3, 35]].forEach(([s, x]) => PartyRules.point(n, s, x));
    const F = PartyRules.finish(n);
    assert.deepEqual([F.target, F.place], [20, [2, 2, 1, 4]], 'rule 28: equal distance shares the higher place (Party Night tie rule)');
    assert.equal(F.gain[0], F.gain[1], 'rule 28: both tied seats take the same points');
  }

  // a seeded night: the order 🎈 🐑 ⏱ 🎈 🎯; short cards / results; bots quick
  const P5 = [1, 2, 3, 4, 5].map((i) => ({ name: 'P' + i, v: 10 - i, px: '1320211' }));
  await p.evaluate((top) => GameTop._set({ party: { week: { top: top.slice(0, 3), me: { r: 7, v: 1 } }, all: { top, me: { r: 7, v: 1 } } } }), P5);
  const seed = await p.evaluate(() => { for (let s = 1; ; s++) if (PartyRules.create([1, 2, 3, 4].map((i) => ({ id: 'p' + i })), s).order.join('') === 'bgtbp') return s; });
  await p.evaluate((s) => { PT._ms({ card: 60000, result: 60000, reveal: 150, end: 50, pump: [60, 120] }); PT.K._bots(60, 200); PT.K.start(s); }, seed);
  let g = await G();
  assert.deepEqual([g.n, g.order.join(''), g.r], [4, 'bgtbp', 0]);
  assert.match(await p.textContent('#pt-card'), /^Round 1 of 5🎈Pop LastPump · stop before it pops · biggest winstap to start$/, 'Each round: a title card (🎈 / 🐑 / ⏱ + its one-line rule, 3 s, tap to skip)');
  assert.equal(await p.$$eval('#pt-dots i', (d) => d.map((x) => x.textContent).join('')), '●○○○🔥', 'Night bar: 5 dots (done ✓ · now ● · 🔥 on round 5)');
  assert.deepEqual(await p.$$eval('#pt-strip .nm', (n) => n.map((x) => x.textContent)), ['You', 'Fox', 'Owl', 'Cat'], 'the score strip (faces + points)');
  await p.click('#pt-card');
  assert.equal(await p.evaluate(() => PT._ui().phase), 'play', 'tap to skip');

  // 🎈: the pop point is not in the DOM, the balloon looks the same whatever it is
  const look = (pop) => p.evaluate((x) => { PartyRules.cur(PT._g()).pop = x; PT.K.render(); return document.getElementById('pt-bal').outerHTML + document.getElementById('pt-line').textContent; }, pop);
  assert.equal(await look(9), await look(19), 'What usually lies: the pop point must not be in the DOM, the view, or the balloon\'s look before the result');
  await look(17);
  assert.ok(!(await p.evaluate(() => document.getElementById('ptModal').innerText.includes('17') || /pop=|data-pop/.test(document.getElementById('ptModal').innerHTML))), 'the pop point (17) is nowhere in the popup');
  for (let i = 0; i < 5; i++) await p.click('#pt-pump');
  assert.equal(await p.textContent('#pt-size'), '5', 'rule 7: 🎈 Pump = +1 size.');
  assert.equal(await p.$eval('#pt-bal', (e) => e.style.getPropertyValue('--w')), '1.5deg', 'the wobble depends on the size only');
  await shot('party-balloon');
  await p.click('#pt-stop');
  assert.equal(await p.textContent('#pt-line'), '✋ Kept size 5', 'rule 8: ✋ Stop keeps the size.');
  assert.ok(await p.$eval('#pt-pump', (b) => b.disabled), 'no pumping after ✋ Stop');
  await phase('result');
  g = await G(); let R1 = g.rounds[0];
  assert.deepEqual([R1.size[0], R1.stop[0], R1.popped[0]], [5, true, false]);
  assert.equal(await p.$$eval('#pt-res > div', (r) => r.length), 4, 'Round result: places with faces');
  assert.match(await p.textContent('#pt-rtitle'), /^Round 1 · 🎈 Pop Last · result$/); assert.match(await p.textContent('#pt-res'), /🎈 5\+\d/, 'the round\'s numbers (sizes) and +points');
  assert.match(await p.textContent('#ptModal .pt-head small'), /^It popped at 17/, 'the pop point shows at the result');
  assert.deepEqual(g.pts, R1.gain, 'rule 2: After each round the places give points');
  assert.ok(R1.gain.every((x, s) => x === [3, 2, 1, 0][R1.place[s] - 1]), 'rule 2: 1st = 3 · 2nd = 2 · 3rd = 1, the rest 0');
  await shot('party-result');
  assert.equal(await p.$$eval('#pt-dots i', (d) => d.map((x) => x.textContent).join('')), '✓○○○🔥');
  await p.evaluate(() => { PT._ms({ result: 80 }); PT._next(); });

  // 🐑: 3 picks, the third out of time (a random gate)
  await phase('card'); assert.match(await p.textContent('#pt-card'), /🐑Lonely Gate/); await p.click('#pt-card');
  assert.equal(await p.$$eval('#pt-gates .pt-gate', (b) => b.length), 3, 'rule 10: 3 gates (🟥 🟨 🟦)');
  await p.click('#pt-g0');
  assert.equal(await p.getAttribute('#pt-g0', 'aria-pressed'), 'true');
  assert.ok(!(await p.evaluate(() => document.querySelector('#pt-gates .who'))), 'rule 5: 🐑 shows the picks only after the gate closes');
  await shot('party-gate');
  await p.waitForFunction(() => PartyRules.cur(PT._g()).k === 1 && PT._ui().reveal);
  assert.ok(await p.$$eval('#pt-gates .who', (w) => w.length === 3), 'after the gates open: sheep faces under each gate and the 🌿 each scored');
  await p.waitForFunction(() => !PT._ui().reveal); await p.click('#pt-g2');
  await p.waitForFunction(() => PartyRules.cur(PT._g()).k === 2 && !PT._ui().reveal);
  await p.evaluate(() => PT.K._clock(8, 25));   // the third pick runs out
  await p.waitForFunction(() => PT._ui().reveal || PT._ui().phase !== 'play');
  assert.equal(await p.evaluate(() => PT._ui().timedOut), true);
  assert.match(await p.textContent('#pt-line'), /^⏱ Out of time · a random gate · You got 🌿 \d$/, 'rule 12: Out of time (11 s) = a random gate.');
  await p.evaluate(() => PT.K._clock(15, 1000));
  await phase('result'); g = await G(); const R2 = g.rounds[1];
  assert.equal(R2.picks.length, 3); assert.deepEqual([R2.picks[0][0], R2.picks[1][0]], [0, 2]);
  assert.deepEqual(R2.place, PartyRules.places(R2.leaf), 'rule 13: Place = most 🌿 over the 3 picks.');

  // ⏱: ▶ Go, the clock shows 3 s then ?.??; ❓ stops my clock too; ✋ Stop
  await phase('card'); assert.match(await p.textContent('#pt-card'), /⏱Ten Seconds/); await p.click('#pt-card');
  assert.equal(await p.textContent('#pt-go'), '▶ Go'); assert.equal(await p.textContent('#pt-clk'), '0.00');
  await p.click('#pt-go');
  await p.waitForTimeout(400);
  assert.match(await p.textContent('#pt-clk'), /^[0-2]\.\d\d$/, 'rule 14: the time shows for the first 3 s');
  await p.waitForFunction(() => document.getElementById('pt-clk').textContent === '?.??', null, { timeout: 4000 });
  assert.ok(await p.evaluate(() => PT._elapsed() >= 3), 'rule 14: then hides (?.??)');
  await shot('party-clock');
  const e0 = await p.evaluate(() => PT._elapsed());
  await p.click('#pt-help'); assert.ok(await p.isVisible('#pt-tour'));
  await p.waitForTimeout(1200);
  await p.click('#pt-tnext');
  const e1 = await p.evaluate(() => PT._elapsed());
  assert.ok(e1 - e0 < 0.5, 'What usually lies: Ten Seconds while ❓ is open — my own ⏱ must also pause (' + e0.toFixed(2) + ' → ' + e1.toFixed(2) + ')');
  await p.click('#pt-go');
  assert.equal(await p.textContent('#pt-line'), '✋ Stopped · your time shows at the result');
  await phase('result'); g = await G(); const R3 = g.rounds[2];
  assert.ok(R3.time[0] > 3 && R3.time[0] < 6, '⏱ uses performance.now() between the two taps');
  const gp = PartyRules.gap(R3.time[0]);
  assert.ok((await p.textContent('#pt-res')).includes('⏱ ' + R3.time[0].toFixed(2) + ' (−' + Math.abs(gp).toFixed(2) + ')'), 'rule 15: your time and the gap (+0.42 / −0.17) show at the round result');
  assert.deepEqual(R3.place, PartyRules.places(R3.time.map((x, s) => (R3.stop[s] && x != null ? -Math.abs(x - 10) : null))), 'rule 16: Place = smallest gap (early and late are the same).');

  // round 4 🎈: a 💥 pop
  await phase('card'); await p.click('#pt-card');
  await p.evaluate(() => { PartyRules.cur(PT._g()).pop = 3; });
  for (let i = 0; i < 3; i++) await p.click('#pt-pump');
  assert.ok(await p.isVisible('#pt-pop')); assert.equal(await p.textContent('#pt-line'), '💥 Popped · size 0 this round', 'rule 7: Reach the pop point → 💥 it pops: size 0 for this round.');
  await phase('result'); g = await G();
  assert.equal(g.rounds[3].place[0], 4, 'rule 9: popped = last');
  assert.match(await p.textContent('#pt-res'), /💥 0\+0/);

  // round 5 🎯: 🔥 ×2 · the pad + −/+, the secret number, out of time = a 🎲 random number, the 0–100 line with the 🎯 target
  await phase('card');
  assert.match(await p.textContent('#pt-card'), /🎯Point Eight/, 'rule 26: the 🎯 title card');
  assert.match(await p.textContent('#pt-card'), /🔥 ×2 · the last round counts double/, 'rule 3: Round 5 counts double (🔥 ×2 on its dot and title card)');
  assert.equal(await p.$$eval('#pt-dots i', (d) => d.map((x) => x.textContent).join('')), '✓✓✓✓🔥');
  await p.click('#pt-card');
  assert.equal(await p.textContent('#pt-num'), '—', 'rule 26: no pick yet');
  assert.deepEqual(await p.$$eval('#pt-pad button', (b) => b.map((x) => x.textContent)), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '−', '0', '+'], 'rule 26: a number pad + −/+ buttons');
  await p.click('#pt-k7'); assert.equal(await p.textContent('#pt-num'), '7', 'rule 26: the pad types');
  await p.click('#pt-k5'); assert.equal(await p.textContent('#pt-num'), '75');
  await p.click('#pt-k9'); assert.equal(await p.textContent('#pt-num'), '9', 'rule 26: over 100 starts over with the tapped digit');
  await p.click('#pt-plus'); await p.click('#pt-plus'); await p.click('#pt-minus');
  assert.equal(await p.textContent('#pt-num'), '10', 'rule 26: −/+ nudge by 1');
  assert.equal(await p.textContent('#pt-line'), 'Picked 10 · it can change until the time ends', 'rule 26: the pick can change until the time ends');
  await p.waitForFunction(() => PT._g().rounds[4].num.slice(1).every((x) => x != null));
  assert.ok(await p.evaluate(() => { const v = PartyRules.view(PT._g(), 0).play; return v.mine === 10 && !('num' in v) && !('avg' in v) && !('target' in v) && v.chose.every(Boolean); }), 'rule 5: the others\' numbers (and the target) stay out of the view before the result — only ✅ chose');
  await shot('party-point');
  await p.evaluate(() => { PartyRules.cur(PT._g()).num[0] = null; PT._ms({ result: 60000 }); PT.K._clock(25, 25); });
  // the 🎯 clock (25 s, owner 2026-12-05) was started at 1 s ticks before _clock could shrink them: this wait sits out the real round
  await p.waitForFunction((x) => PT._ui() && PT._ui().phase === x, 'result', { timeout: 40000 });
  g = await G(); const R5 = g.rounds[4];
  assert.ok(R5.out[0] === true && R5.num[0] >= 0 && R5.num[0] <= 100 && R5.num[0] === Math.round(R5.num[0]), 'rule 26: Out of time = a random whole number (mine was cleared)');
  assert.equal(R5.target, PartyRules.target(R5.num), 'rule 27: 🎯 target = 0.8 × the average (2 decimals)');
  assert.equal(await p.textContent('#ptModal .pt-head small'), 'Average ' + R5.avg + ' · 🎯 target ' + R5.target.toFixed(2) + ' · 🔥 ×2', 'rule 29: the average and the 🎯 target at the round result');
  assert.equal(await p.$$eval('#pt-nl .pt-nl-p', (m) => m.length), 4, 'rule 29: everyone\'s number on a 0–100 line');
  assert.ok(await p.$('#pt-nl .pt-nl-t') && await p.$('#pt-nl .pt-nl-a'), 'rule 29: the 🎯 target and the average on the line');
  assert.match(await p.textContent('#pt-res'), /🎲 🎯 \d+ \([+−]\d+\.\d\d\)/, 'rule 26: my out-of-time number is marked 🎲 random');
  assert.deepEqual(R5.place, PartyRules.places(R5.num.map((x) => -Math.abs(x - R5.target))), 'rule 28: Place = nearest to the 🎯 target.');
  assert.ok(R5.gain.every((x, s) => x === [6, 4, 2, 0][R5.place[s] - 1]), 'rule 3: Round 5 counts double');
  await shot('party-point-result');
  await p.evaluate(() => { PT._ms({ result: 80 }); PT._next(); });
  await phase('end');
  g = await G();
  const pl = PartyRules.places(g.pts), win = g.over.win;
  assert.deepEqual(win, g.pts.map((x, s) => (x === Math.max(...g.pts) ? s : -1)).filter((s) => s >= 0), 'rule 4: Most points after round 5 wins the night.');
  assert.ok(await p.isVisible('#pt-pod'), 'End: the podium 🥇🥈🥉 with faces and totals');
  assert.equal(await p.textContent('#pt-mine'), 'You: ' + pl[0] + ['st', 'nd', 'rd', 'th', 'th', 'th'][pl[0] - 1] + ' place · ' + g.pts[0] + ' points', 'my place');
  await H.endRow(t, { key: 'pt' });
  assert.equal(await p.$$eval('#ptModal [data-gtop-end="party"] .gtop-r', (r) => r.length), 5, '🏆 All time Top 5');
  await shot('party-end');
  const play = await t.lastPlay(), me = win.includes(0);
  assert.deepEqual([play.g, play.mode, play.n, play.win, play.score], ['party', '4p-l2', 5, me ? 'w' : 'l', String(g.pts[0])], 'rule 20: game_plays: game party, mode <seats>p-l<level>, 5 rounds, score = my points, win w when I win');
  assert.deepEqual(play.res, g.rounds.map((x) => x.game + x.place[0]), 'rule 20: res per round = the mini-game + my place (b1 · g2 · t4)');
  assert.ok(play.res.every((x) => /^[bgtp][1-4]$/.test(x)), 'rule 20: res codes b/g/t/p + my place');
  assert.equal(new Set((await t.logs()).filter((x) => x.done).map((x) => x.id)).size, 1, 'one finished night');
  assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem('ptStats'))['4p-l2'].n === 1), 'rule 19: localStorage ptStats');

  // a 🤝 shared win: the podium says it and game_plays counts it as a win
  await p.evaluate(() => { PT._ms({ card: 60000 }); PT.K._bots(60000, 60001); PT.K.start(4242); PT.K.stop(); const g = PT._g(); while (!g.over) { PartyRules.botRound(g); PartyRules.finish(g); PartyRules.next(g); } g.pts = [14, 14, 9, 5]; g.over = { win: PartyRules.leaders(g.pts) }; PT._ui().res = g.rounds.map((x) => x.game + x.place[0]); PT._ui().phase = 'end'; PT.K.render(); });
  assert.match(await p.textContent('#pt-final'), /^🤝 You · Fox share the win/, 'rule 4: A tie at the top: all of them win (🤝 shared win).');
  const sp = await t.lastPlay(); assert.equal(sp.win, 'w', 'rule 20: a 🤝 shared win counts');

  // 320 / 360 px, 6 seats: the score strip on one line, nothing sideways (🎈 and 🐑 screens)
  await p.evaluate(() => { PT.K.set('n', 6); PT._ms({ card: 60000 }); PT.K._bots(60000, 60001); PT.K.start(1); PT.skip(); });
  for (const sz of [[320, 568], [360, 640]]) {
    await p.setViewportSize({ width: sz[0], height: sz[1] });
    const one = await p.$eval('#pt-strip', (s) => { const tops = [...s.children].map((c) => c.getBoundingClientRect().top); return Math.max(...tops) - Math.min(...tops) < 2 && s.children.length === 6; });
    assert.ok(one, '320px with 6 seats: The score strip must fit in one line (K.seatName) — ' + sz[0]);
    if (sz[0] === 320) await shot('party-320-6seats');
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await H.fit(t, { key: 'pt', cut: '.pt-sc .nm, .pt-big, .pt-alt, .pt-top h3' });
  await p.evaluate(() => { const g = PT._g(); PartyRules.botRound(g); PartyRules.finish(g); PartyRules.next(g); while (PartyRules.cur(g).game !== 'g') { PartyRules.botRound(g); PartyRules.finish(g); PartyRules.next(g); } PT._ui().phase = 'card'; PT.skip(); });
  await H.fit(t, { key: 'pt', cut: '.pt-sc .nm, .pt-gate, .pt-top h3' });
  await p.click('#pt-close');
  assert.equal(await p.isVisible('#ptModal'), false); assert.equal((await t.music('pt')).on, false, '✕ stops the music');
  await t.done('party-qa: OK — 14th tile (EN + TH + KR + 👥 3–6), 🔒 LV.3 after 🪞; first open = the 🎬 tutorial paused (▶ Start tutorial), its 📄 Rules = the one-page tour 6 lines (🎯 t6) silent until 🔈 Listen, ✕ = ptAnimSeen → the lobby; 🔊 ❓ ✕; music party-a 0.25/0.08/🔇/hidden/✕; 👥 3–6 · 🥄 1–3 kept; title card + tap; 🎈 pump/stop, same look for every pop point, 💥 = last; 🐑 3 picks + random on time-out; ⏱ shown 3 s then ?.??, paused under ❓; 🎯 pad + −/+, secret number, 🎲 random on time-out, 0–100 line with avg + target, tie shares; results + points, 🔥 ×2 on the 🎯 round; podium, Top 5, 🤝 shared win; game_plays party 4p-l2 5 rounds res b/g/t/p; 6 seats fit 320/360 px');
})().catch((e) => { console.error(e); process.exit(1); });
