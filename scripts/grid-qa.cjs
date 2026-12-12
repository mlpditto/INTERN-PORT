// ♟ Blind Grid (docs/features/blind-grid.md, stage 2) on the REAL index.html, a 390 × 844 phone (and 320 px), through the game kit
// harness (scripts/lib/game-kit-harness.cjs). Proves: the 11th tile (♟ Grid, after 🃏, Thai + Korean hover) and its 🔒 LV.7 sheet;
// the first open = the one-page ❓ tour, 5 lines, silent until 🔈 Listen, then grid-voice/t1…t5 in order; the header (🔊 kept as
// bgrSound, ❓, ✕) and the music (grid-bgm.mp3, 0.25, 0.08 under a voice, 🔇, hidden page, ✕ stops it); the lobby (no seat pick,
// you vs 🟠 Fox, 🥄 1–3 kept as bgrLevel, "⏱ 20 s a round · out of time = your tapped square or a random one", 🏆 Top 5 line); a full game vs 🥄 from a
// seed: tap = gold ring → 🛡 → 🔒 Lock → both picks flip, the 🛡 spent; out of time with a tapped square (sealed, 🛡 not spent even
// when it was on) and with none (a random empty square); the last-round line; the result (both largest groups outlined, "You n · 🤖
// Fox m", 🏆 / 🤖 / 🤝 incl. a forced draw), 🏆 All time Top 5, ⬅ Lobby · ↻ Play again on one row; one game_plays row (game grid,
// mode l1, 12 rounds, res t c s x o, score = my largest group); "won X of Y"; squares ≥ 56 px at 390 and ≥ 48 px at 320; no page errors.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./lib/game-kit-harness.cjs');
const ROOT = H.ROOT, rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

for (let i = 1; i <= 5; i++) assert.ok(fs.statSync(path.join(ROOT, 'public/grid-voice/t' + i + '.mp3')).size > 10000, 'grid-voice/t' + i + '.mp3 is there');
assert.ok(fs.statSync(path.join(ROOT, 'public/assets/sounds/grid-bgm.mp3')).size > 100000, 'the music file is there');
const html = rd('public/index.html');
for (const f of ['game-kit.js', 'grid-rules.js', 'grid.js']) assert.ok(html.includes('<script src="' + f + '?v=V'), f + ' is loaded with a version');
assert.ok(html.indexOf('"game-kit.js?v=') < html.indexOf('"grid-rules.js?v=') && html.indexOf('"grid-rules.js?v=') < html.indexOf('"grid.js?v=') && html.indexOf('"grid.js?v=') < html.indexOf('"game-lock.js?v='), 'kit → rules → game → lock');
assert.ok(/'liar', 'grid'(, 'house')?(, 'escape')?(, 'party')?(, 'signal')?(, 'mosaic')?(, 'tide')?(, 'fume')?(, 'karaoke')?(, 'snap')?]/.test(rd('firestore.rules')), 'firestore.rules lets game_plays take game grid');
assert.equal(rd('functions/game-top-rank.js'), rd('public/game-top-rank.js'), 'the 🏆 ranking: both copies the same');
const GT = require(path.join(ROOT, 'functions/game-top-rank.js'));
assert.ok(GT.GAMES.includes('grid'), 'gameTop ranks grid');
assert.deepEqual([{ game: 'grid', win: 'w', mode: 'l3' }, { game: 'grid', win: 'w', mode: 'l2' }, { game: 'grid', win: 'd', mode: 'l3' }].map((p) => GT.value(p, 'grid')), [1, null, null], '🏆 = wins against 🧠 Hard');
assert.ok(/grid: 7/.test(rd('public/game-lock.js')) && /'liar', ('tide', )?('fume', )?'grid'(, 'house')?(, 'esc')?]/.test(rd('public/game-lock.js')), 'game-lock: LV.7, after 🃏');
assert.ok(rd('public/christmas.js').split("'bgrModal'").length === 3, 'christmas.js: no theme music or snow over ♟ (QUIET + GAMES)');
assert.ok(/\['grid', '♟', 'Blind Grid'/.test(rd('public/game-admin.js')) && /grid: 'round'/.test(rd('public/game-admin.js')), 'admin 🎮: the ♟ chip, unit round');

(async () => {
  const t = await H.open({ kit: false, local: { bgrSound: 'on', bgrAnimSeen: '1' } });   // V101.511: step tutorial has its own test (grid-tutorial-qa)
  const p = t.page, S = () => p.evaluate(() => { const s = BGR.state(); return s.g && { board: s.g.board.slice(), shields: s.g.shields.slice(), round: s.g.round, over: s.g.over, hist: s.g.hist.length, phase: s.ui.phase, last: s.ui.last }; });
  const K = (f, ...a) => p.evaluate(([f, a]) => BGR.K[f](...a), [f, a]);

  // the door: the 11th tile after 🃏, English first, Thai + Korean on hover; 🔒 LV.7 before that level
  const tiles = await p.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ id: x.id, t: x.textContent.replace(/\s+/g, ''), title: x.title, w: x.scrollWidth <= x.clientWidth + 1 })));
  assert.equal(tiles.length, 20);   // V101.470 📈 the 15th game assert.deepEqual([tiles[9].t, tiles[10].t, tiles[10].id], ['🃏Liar', '♟Grid', 'sch-grid-btn']);
  assert.ok(/^Blind Grid · /.test(tiles[10].title) && H.TH.test(tiles[10].title) && H.KO.test(tiles[10].title) && tiles[10].w, 'hover: Thai + Korean; the name is not cut');
  for (const id of ['gs-grid', 'u-grid-chip']) assert.equal(await p.$eval('#' + id, (e) => e.getAttribute('onclick')), 'gridOpen()', id + ' opens the game too');
  await p.evaluate(() => { window.myUserDoc = {}; myScore = 55; updateGrandLineDashboard(); });   // LV.6
  assert.equal(await p.$eval('#sch-grid-btn .gl-b', (e) => e.textContent), '🔒 LV.7', 'grey 🔒 LV.7 under LV.7');
  await p.click('#sch-grid-btn');
  assert.equal(await p.textContent('#gl-name'), '🔒 Blind Grid', 'the lock sheet, not the game');
  assert.equal(await p.evaluate(() => !!document.getElementById('bgrModal')), false);
  await p.click('#gl-close');
  await p.evaluate(() => { myScore = 61; updateGrandLineDashboard(); const m = document.getElementById('achievementUnlockModal'); if (m) m.style.display = 'none'; });   // LV.7
  assert.equal(!!(await p.$('#sch-grid-btn.gl-lock')), false, 'LV.7: open');

  // the first open = the tour, silent until 🔈 Listen, then the 5 voice files in order; the open (a tap) starts the music
  await p.click('#sch-grid-btn');
  assert.ok(await p.isVisible('#bgr-tour'), 'first open = the tour');
  assert.equal((await t.music('bgr')).on, true, 'the open starts the music');
  await H.tour(t, { key: 'bgr', lines: 5, voice: 'grid-voice/t' });
  await p.click('#bgr-voice');
  for (let i = 2; i <= 5; i++) { await t.endClip(); assert.equal((await t.played()).filter((s) => /grid-voice/.test(s)).slice(-1)[0], 'grid-voice/t' + i + '.mp3', 'line ' + i); }
  assert.equal((await t.music('bgr')).vol, 0.08, 'the voice ducks the music');
  await t.endClip(); assert.equal(await p.textContent('#bgr-voice'), '🔈 Listen', 'after line 5 it stops'); assert.equal((await t.music('bgr')).vol, 0.25);
  assert.deepEqual(await p.$$eval('#bgr-tour .bgr-rule b', (b) => b.map((x) => x.textContent)), ['Pick one empty square in secret · the bot does the same', 'Different squares: each takes its own · same square: it becomes a 🧱 wall', '🛡 Shield ×2: win a clash if only you used one · a used 🛡 is gone', '12 rounds · score = your biggest joined group (up, down, left, right)', '⏱ 20 s a round · out of time = your tapped square or a random one'], 'the 5 lines of the doc');
  assert.ok(await p.$$eval('#bgr-tour .bgr-rule', (r) => r.every((x) => /[가-힯]/.test(x.title))), 'Korean on hover (rule 24)');
  await p.click('#bgr-tnext');
  assert.equal(await p.evaluate(() => localStorage.getItem('bgrTourSeen')), '1');

  // header, music, lobby
  await H.shell(t, { key: 'bgr', name: 'Blind Grid' });
  await H.music(t, { key: 'bgr', src: 'assets/sounds/grid-bgm.mp3' });
  assert.equal(await p.$$eval('#bgrModal .bgr-pick[aria-label="Players"]', (b) => b.length), 0, 'a duel: no seat pick');
  assert.match(await p.textContent('#bgr-vs'), /🔵 You\s*vs\s*🟠 Fox/);
  assert.ok(await p.$('#bgrModal [data-gtop="grid"]'), 'the 🏆 Top 5 line');
  assert.equal(await p.textContent('#bgr-clock'), '⏱ 20 s a round · out of time = your tapped square or a random one');
  const rule = await p.$eval('#bgr-rule1', (e) => [e.innerText, e.title]); assert.match(rule[0], /^Both pick a square in secret.*\n12 rounds/); assert.ok(H.TH.test(rule[1]) && H.KO.test(rule[1]));
  assert.deepEqual(await p.$$eval('#bgrModal .bgr-pick[aria-label="Bot level"] button', (b) => b.map((x) => x.textContent)), ['🥄Easy', '🥄🥄Medium', '🥄🥄🥄Hard 🧠']);
  await p.click('#bgr-lv3'); assert.equal(await p.evaluate(() => localStorage.getItem('bgrLevel')), '3');
  await p.click('#bgr-lv1'); assert.equal(await p.evaluate(() => localStorage.getItem('bgrLevel')), '1', '🥄 kept as bgrLevel');
  await H.fit(t, { key: 'bgr', cut: '.bgr-pick button small, .bgr-go' });

  // a game vs 🥄 from a seed; the bot seals at a random moment (made quick here), the reveal is shorter
  await K('_bots', 2500, 2500); await p.evaluate(() => BGR._flip(150));   // round 1: Fox takes 2.5 s, so my seal shows the waiting line (V101.501)
  await K('start', 4242);
  await K('_bots', 60, 120);
  let s = await S(); assert.deepEqual([s.round, s.phase, s.shields, s.board.every((x) => x === 0)], [1, 'pick', [2, 2], true]);
  assert.match(await p.textContent('#bgr-rd'), /^Round 1\/12$/);
  assert.equal(await p.$$eval('#bgr-board .bgr-sq', (b) => b.length), 25);
  const sz = await p.$eval('#bgr-c0', (e) => e.getBoundingClientRect().width); assert.ok(sz >= 56, '390 px: squares ≥ 56 px (' + sz + ')');
  assert.equal(await p.$eval('#bgr-seal', (b) => b.disabled), true, 'nothing tapped: no seal');
  // V101.540 clearer screen (docs/features/blind-grid.md)
  // doc: 'One goal line sits under the header, next to `Round n/12`: "🎯 Win: the biggest group joined up/down/left/right after 12 rounds" (Thai + Korean on hover)'
  const goal = await p.$eval('#bgr-goal', (e) => [e.textContent, e.title, !!e.querySelector('#bgr-rd'), !e.closest('.bgr-top')]);
  assert.equal(goal[0].replace(/^Round 1\/12/, ''), '🎯 Win: the biggest group joined up/down/left/right after 12 rounds', 'the goal line');
  assert.ok(H.TH.test(goal[1]) && H.KO.test(goal[1]) && goal[2] && goal[3], 'the goal line: Thai + Korean hover, Round n/12 beside it, under the header');
  // doc: 'With no square tapped the button is disabled and reads "Tap a square first"'
  assert.equal(await p.textContent('#bgr-seal'), 'Tap a square first');
  // doc: 'a status "⏳ Not locked yet" / "✅ Locked (hidden)" (role="status", Thai on hover)'
  const st0 = await p.$eval('#bgr-st0', (e) => [e.textContent, e.getAttribute('role'), e.title]);
  assert.deepEqual(st0.slice(0, 2), ['⏳ Not locked yet', 'status']); assert.ok(H.TH.test(st0[2]), 'the status: Thai on hover');
  // doc: 'then "▣ Biggest n · Total n · 🛡 n left" with an aria-label in words (the 🛡 count is shown here only, not on the toggle)'
  const sc0 = await p.$eval('#bgr-side0 .sc', (e) => [e.textContent, e.getAttribute('aria-label')]);
  assert.deepEqual(sc0, ['▣ Biggest 0 · Total 0 · 🛡 2 left', 'Biggest group 0 squares, total 0 squares, 2 shields left']);
  // doc: 'The toggle reads "🛡 Use shield: Off" / "🛡 Use shield: On" (aria-pressed; On is filled cyan, never gold)'
  assert.deepEqual(await p.$eval('#bgr-shield', (b) => [b.textContent, b.getAttribute('aria-pressed')]), ['🛡 Use shield: Off', 'false'], 'the toggle has no count');
  // doc: 'each button at least 44 × 44 px with 8 px between'
  const hb = await p.$$eval('#bgrModal .bgr-top button', (bs) => bs.map((b) => b.getBoundingClientRect()).map((r) => [r.left, r.right, r.width, r.height]));
  assert.ok(hb.length >= 3 && hb.every((r) => r[2] >= 44 && r[3] >= 44), 'header buttons ≥ 44 × 44 ' + JSON.stringify(hb));
  assert.ok(hb.slice(1).every((r, i) => r[0] - hb[i][1] >= 8 - 0.5), 'header buttons 8 px apart ' + JSON.stringify(hb));
  // doc: 'square borders ≥ 3 : 1 against the square and the page'
  const lum = (c) => { const v = c.match(/\d+/g).slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const cc = await p.$eval('#bgr-c0', (e) => { const s = getComputedStyle(e); return [s.borderTopColor, s.backgroundColor, getComputedStyle(document.querySelector('#bgrModal .modal-content')).backgroundColor]; });
  assert.ok(ratio(cc[0], cc[1]) >= 3 && ratio(cc[0], cc[2]) >= 3, 'square borders ≥ 3 : 1 ' + cc.join(' / '));
  // doc: 'the bar is grey, orange-red in the last 5 s, never gold'
  const GOLD = 'rgb(251, 191, 36)';
  assert.notEqual(await p.$eval('#bgr-bar', (e) => getComputedStyle(e).backgroundColor), GOLD, 'the clock bar is not gold');
  await p.click('#bgr-c12');
  assert.ok(await p.$eval('#bgr-c12', (e) => e.classList.contains('tap')), 'the tapped square has the gold ring');
  // doc: 'You tap a square (gold ring and a ✓; gold is used for nothing else)'
  assert.equal(await p.$eval('#bgr-c12', (e) => e.textContent), '✓', 'the tapped square shows a ✓');
  assert.match(await p.$eval('#bgr-c12', (e) => getComputedStyle(e).boxShadow), /251, 191, 36/, 'the gold ring');
  await p.click('#bgr-c13'); assert.ok(await p.$eval('#bgr-c13', (e) => e.classList.contains('tap')) && !(await p.$eval('#bgr-c12', (e) => e.classList.contains('tap'))), 'change the square freely');
  await p.click('#bgr-c12');
  await p.click('#bgr-shield'); assert.equal(await p.getAttribute('#bgr-shield', 'aria-pressed'), 'true');
  assert.equal(await p.textContent('#bgr-shield'), '🛡 Use shield: On');
  const shOn = await p.$eval('#bgr-shield', (b) => getComputedStyle(b).backgroundColor); assert.ok(shOn !== GOLD && shOn !== 'rgb(161, 98, 7)' && shOn !== 'rgba(0, 0, 0, 0)', 'On is filled, never gold: ' + shOn);
  // doc: 'The one word is Lock / ล็อก everywhere (button, captions, voices); "Seal" is no longer shown.'
  assert.equal(await p.textContent('#bgr-seal'), '🔒 Lock C3 🛡');
  await p.click('#bgr-seal');
  // V101.501 (review 2026-12-09: at 320 px "Sealed C3 🛡 · waiting for Fox…" widened the box 270 → 292 px): the waiting line wraps
  // under the seal inside the button; nothing sideways or cut at 320 / 360 px, the board keeps its size
  assert.deepEqual(await p.$eval('#bgr-seal', (b) => [b.disabled, b.textContent]), [true, '✅ Locked C3 🛡 waiting for Fox…']);
  assert.equal(await p.textContent('#bgr-st0'), '✅ Locked (hidden)', 'doc: "✅ Locked (hidden)"');
  assert.ok(!/Seal/.test(await p.textContent('#bgrModal .bgr-play')), '"Seal" is no longer shown');
  const sq = await p.$eval('#bgr-c0', (e) => e.getBoundingClientRect().width);
  await H.fit(t, { key: 'bgr', cut: '.bgr-go, .bgr-shb, .bgr-side .sc' });
  assert.equal(await p.$eval('#bgr-c0', (e) => e.getBoundingClientRect().width), sq, 'the board is not pushed');
  assert.equal(await p.evaluate(() => BGR.state().g.hist.length), 0, 'still waiting for Fox while the fit was checked');
  await p.waitForFunction(() => BGR.state().g.hist.length === 1, null, { timeout: 5000 });
  s = await S(); assert.equal(s.shields[0], 1, 'the 🛡 is spent, clash or not');
  assert.ok([1, 3].includes(s.board[12]), 'C3 is mine (or a wall)');
  assert.ok(await p.$eval('#bgr-last', (e) => /^Last: /.test(e.textContent)), 'the last-round line');
  assert.match(s.last, /C3/);
  await p.waitForFunction(() => BGR.state().ui.phase === 'pick' && BGR.state().g.round === 2, null, { timeout: 5000 });

  // out of time with a tapped square and 🛡 on: that square is sealed, the 🛡 is not spent, the code is o
  await K('_clock', 2, 400);
  await p.waitForFunction(() => BGR.state().ui.phase === 'pick', null, { timeout: 3000 });
  // doc: 'orange-red in the last 5 s'
  await p.evaluate(() => BGR.K.tick(4));
  const low = await p.$eval('#bgr-bar', (e) => getComputedStyle(e).backgroundColor); assert.ok(low !== GOLD && /^rgb\(2[0-9]{2}, (1[0-2][0-9]|[0-9]{1,2}), /.test(low), 'last 5 s: orange-red ' + low);
  // round 2 started with the old clock length: seal it now, the next round gets the short clock
  await p.evaluate(() => { const g = BGR.state().g; BGR.tap(g.board.indexOf(0)); BGR.seal(); });
  await p.waitForFunction(() => BGR.state().g.round === 3 && BGR.state().ui.phase === 'pick', null, { timeout: 5000 });
  await p.evaluate((i) => { BGR.tap(i); BGR.shield(); }, await p.evaluate(() => BGR.state().g.board.findIndex((x, i) => x === 0 && i > 15)));
  const tapped = await p.evaluate(() => BGR.state().ui.tap);
  await p.waitForFunction(() => BGR.state().g.hist.length === 3, null, { timeout: 5000 });
  let h = await p.evaluate(() => BGR.state().g.hist[2]);
  assert.deepEqual([h.sq[0], h.auto[0], h.sh[0]], [tapped, true, false], 'out of time: the tapped square, never with 🛡');
  assert.equal((await S()).shields[0], 1, 'the clock never spends the 🛡');
  assert.match((await S()).last, /^⏱ Out of time/);
  // out of time with nothing tapped: a random empty square
  await p.waitForFunction(() => BGR.state().g.hist.length === 4, null, { timeout: 5000 });
  h = await p.evaluate(() => BGR.state().g.hist[3]); assert.equal(h.auto[0], true); assert.ok(h.sq[0] >= 0 && h.sq[0] < 25, 'a random empty square');
  await K('_clock', 20, 1000);

  // play on to the end: seal the first empty square each round
  await p.evaluate(async () => {
    for (let k = 0; k < 400 && !document.getElementById('bgr-final'); k++) {
      const st = BGR.state(); if (st.ui && st.ui.phase === 'pick' && !st.ui.mine) { BGR.tap(st.g.board.indexOf(0)); BGR.seal(); }
      await new Promise((r) => setTimeout(r, 60));
    }
  });
  assert.ok(await p.isVisible('#bgr-final'), 'after round 12: the result');
  const end = await p.evaluate(() => { const g = BGR.state().g, r = GridRules.result(g); return { r, score: document.getElementById('bgr-score').textContent, fin: document.getElementById('bgr-final').textContent, g0: document.querySelectorAll('#bgrModal .bgr-sq.g0').length, g1: document.querySelectorAll('#bgrModal .bgr-sq.g1').length }; });
  assert.equal(end.score, 'You ' + end.r.score[0] + ' · 🤖 Fox ' + end.r.score[1]);
  assert.ok(end.fin.startsWith(end.r.win === 0 ? '🏆 You win' : end.r.win === 1 ? '🤖 Fox wins' : '🤝 Draw'));
  assert.deepEqual([end.g0, end.g1], end.r.score, 'only the largest groups are outlined');
  await H.endRow(t, { key: 'bgr' });
  assert.equal(await p.textContent('#bgr-games'), '⬅ Lobby');
  // 🏆 All time Top 5 on the end screen
  const P5 = [1, 2, 3, 4, 5].map((i) => ({ name: 'P' + i, v: 10 - i, px: '1320211' }));
  await p.evaluate((top) => { GameTop._set({ grid: { week: { top: top.slice(0, 3), me: { r: 7, v: 1 } }, all: { top, me: { r: 7, v: 1 } } } }); BGR.K.render(); }, P5);
  assert.equal(await p.$$eval('#bgrModal [data-gtop-end="grid"] .gtop-r', (r) => r.length), 5, '🏆 All time Top 5');
  assert.match(await p.textContent('#bgrModal [data-gtop-end="grid"]'), /You #7/);
  // the game_plays row
  const play = await t.lastPlay();
  assert.equal(play.g, 'grid'); assert.equal(play.mode, 'l1'); assert.equal(play.n, 12); assert.equal(play.res.length, 12);
  assert.ok(play.res.every((c) => /^[tcsxo]$/.test(c)), 'res codes t c s x o ' + play.res.join(''));
  assert.deepEqual(play.res.slice(2, 4), ['o', 'o'], 'out of time = o');
  assert.equal(play.score, String(end.r.score[0])); assert.equal(play.win, end.r.win === 0 ? 'w' : end.r.win === 1 ? 'l' : 'd');
  assert.equal(new Set((await t.logs()).filter((x) => x.done).map((x) => x.id)).size, 1, 'one finished game (GameLog writes it once)');
  await p.evaluate(() => { BGR._flip(0); });
  await H.fit(t, { key: 'bgr', cut: '.bgr-go, .bgr-back, .bgr-score' });
  // 🤝: equal groups and equal squares
  await p.evaluate(() => { const g = BGR.state().g; g.board = [1, 1, 0, 2, 2, 1, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; BGR.K.render(); });
  assert.match(await p.textContent('#bgr-final'), /^🤝 Draw/); assert.match(await p.textContent('#bgr-score'), /^You 3 · 🤖 Fox 3$/);
  await p.evaluate(() => { const g = BGR.state().g; g.board = [1, 1, 0, 2, 2, 1, 0, 0, 2, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; BGR.K.render(); });
  assert.match(await p.textContent('#bgr-final'), /^🤖 Fox wins.*more squares: You 3 · Fox 4/, 'equal groups: more squares wins');

  // ↻ Play again = a new game id; ⬅ Lobby says won X of 1
  await p.$eval('#bgr-again', (b) => b.click()); assert.ok(await p.isVisible('#bgr-board')); assert.notEqual((await t.logs()).pop().id, play.id, 'a new game id');
  await K('lobby'); assert.match(await p.textContent('#bgr-won'), /^🏆 won [01] of 1 at this table$/);
  assert.equal(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('bgrStats'))).join()), '2p-l1', 'bgrStats per level');

  // 320 px: the board shrinks first, squares ≥ 48 px, nothing sideways
  await K('start', 7);
  await p.setViewportSize({ width: 320, height: 568 });
  const s320 = await p.$eval('#bgr-c0', (e) => e.getBoundingClientRect().width); assert.ok(s320 >= 48, '320 px: squares ≥ 48 px (' + s320 + ')');
  await H.fit(t, { key: 'bgr', cut: '.bgr-side .sc, .bgr-shb, .bgr-go' });

  // doc: '✕ in the header (or a tap outside the popup) during a bot game asks first: "Leave the game?" with
  //   "This game ends here and is not saved: no win or loss, no Top 5." ▸ Keep playing goes back to the same round, ▸ Leave closes.
  //   The round clock waits while the question is open.'
  await p.setViewportSize({ width: 390, height: 844 });
  const rd0 = (await S()).round, plays0 = (await t.logs()).filter((x) => x.done).length;
  await p.click('#bgr-close');
  assert.ok(await p.isVisible('#bgrModal') && await p.isVisible('#bgr-ask'), '✕ mid-game asks first');
  const ask = await p.$eval('#bgr-ask', (e) => [e.getAttribute('role'), e.querySelector('h4').textContent, e.querySelector('p').textContent, document.getElementById('bgr-askno').textContent, document.getElementById('bgr-askyes').textContent]);
  assert.equal(ask[0], 'alertdialog');
  assert.match(ask[1], /^Leave the game\?/); assert.match(ask[2], /^This game ends here and is not saved: no win or loss, no Top 5\./);
  assert.ok(!/pts|beri|point/i.test(ask.join(' ')), 'it never says points are lost (there are none)');
  assert.match(ask[3], /^Keep playing/); assert.match(ask[4], /^Leave/);
  const ab = await p.$$eval('#bgr-ask button', (bs) => bs.map((b) => b.getBoundingClientRect().height)); assert.ok(ab.every((h) => h >= 44), 'the two answers ≥ 44 px');
  const sec0 = await p.textContent('#bgr-sec'); await new Promise((r) => setTimeout(r, 2300));
  assert.equal(await p.textContent('#bgr-sec'), sec0, 'the round clock waits while the question is open');
  await p.click('#bgr-askno');
  assert.ok(!(await p.$('#bgr-ask')) && await p.isVisible('#bgr-board'), 'Keep playing: back to the board');
  assert.equal((await S()).round, rd0, 'the same round');
  await p.mouse.click(3, 400);   // a tap outside the popup asks too
  assert.ok(await p.isVisible('#bgr-ask'), 'a tap outside the popup asks too');
  await p.click('#bgr-askyes');
  assert.equal(await p.isVisible('#bgrModal'), false, 'Leave closes'); assert.equal((await t.music('bgr')).on, false, '✕ stops the music');
  assert.equal((await t.logs()).filter((x) => x.done).length, plays0, 'a game left midway writes no finished row');
  // doc: 'Before ▸ Start, on the result screen, and in a 🌐 room ✕ closes at once.'
  await p.evaluate(() => gridOpen()); await p.waitForSelector('#bgr-vs');
  await p.click('#bgr-close'); assert.equal(await p.isVisible('#bgrModal'), false, 'the lobby: ✕ closes at once');
  await t.done('grid-qa: OK — 11th tile ♟ Grid after 🃏 (TH + KR hover), 🔒 LV.7 sheet then open; first open = 5-line tour, silent until 🔈 Listen, t1…t5 in order, ducks the music; header 🔊 ❓ ✕, music 0.25 / 0.08 / 🔇 / hidden / ✕; lobby: no seat pick, you vs Fox, 🥄 kept (bgrLevel), 20 s a round; a seeded game vs 🥄: goal line, Not locked yet / Locked (hidden), ▣ Biggest · Total · 🛡 left, Use shield Off/On, gold ring + ✓ (gold only there), 🔒 Lock, flip, 🛡 spent; out of time = the tapped square without 🛡 / a random one (o); result: outlines = largest groups, score line, 🏆/🤖/🤝 and the squares tie-break; All time Top 5; ⬅ Lobby · ↻ Play again; game_plays grid l1 × 12; won X of 1; ≥ 56 px / ≥ 48 px squares, fits 320 px; 44 px header buttons 8 px apart, borders ≥ 3:1, bar not gold / orange-red ≤ 5 s; ✕ mid-game asks (Keep playing / Leave, clock waits), lobby ✕ closes at once');
})().catch((e) => { console.error(e); process.exit(1); });
