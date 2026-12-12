// ♟ Blind Grid (docs/features/blind-grid.md, stage 2) on the REAL index.html, a 390 × 844 phone (and 320 px), through the game kit
// harness (scripts/lib/game-kit-harness.cjs). Proves: the 11th tile (♟ Grid, after 🃏, Thai + Korean hover) and its 🔒 LV.7 sheet;
// the first open = the one-page ❓ tour, 5 lines, silent until 🔈 Listen, then grid-voice/t1…t5 in order; the header (🔊 kept as
// bgrSound, ❓, ✕) and the music (grid-bgm.mp3, 0.25, 0.08 under a voice, 🔇, hidden page, ✕ stops it); the lobby (no seat pick,
// you vs 🟠 Fox, 🥄 1–3 kept as bgrLevel, "⏱ 20 s a round · out of time = your tapped square or a random one", 🏆 Top 5 line); a full game vs 🥄 from a
// seed: tap = gold ring → 🛡 → 🔒 Seal → both picks flip, the 🛡 spent; out of time with a tapped square (sealed, 🛡 not spent even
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
  await p.click('#bgr-c12');
  assert.ok(await p.$eval('#bgr-c12', (e) => e.classList.contains('tap')), 'the tapped square has the gold ring');
  await p.click('#bgr-c13'); assert.ok(await p.$eval('#bgr-c13', (e) => e.classList.contains('tap')) && !(await p.$eval('#bgr-c12', (e) => e.classList.contains('tap'))), 'change the square freely');
  await p.click('#bgr-c12');
  await p.click('#bgr-shield'); assert.equal(await p.getAttribute('#bgr-shield', 'aria-pressed'), 'true');
  assert.equal(await p.textContent('#bgr-seal'), '🔒 Seal C3 🛡');
  await p.click('#bgr-seal');
  // V101.501 (review 2026-12-09: at 320 px "Sealed C3 🛡 · waiting for Fox…" widened the box 270 → 292 px): the waiting line wraps
  // under the seal inside the button; nothing sideways or cut at 320 / 360 px, the board keeps its size
  assert.deepEqual(await p.$eval('#bgr-seal', (b) => [b.disabled, b.textContent]), [true, '✅ Sealed C3 🛡 waiting for Fox…']);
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

  // ✕ closes, the music stops
  await p.click('#bgr-close');
  assert.equal(await p.isVisible('#bgrModal'), false); assert.equal((await t.music('bgr')).on, false, '✕ stops the music');
  await t.done('grid-qa: OK — 11th tile ♟ Grid after 🃏 (TH + KR hover), 🔒 LV.7 sheet then open; first open = 5-line tour, silent until 🔈 Listen, t1…t5 in order, ducks the music; header 🔊 ❓ ✕, music 0.25 / 0.08 / 🔇 / hidden / ✕; lobby: no seat pick, you vs Fox, 🥄 kept (bgrLevel), 20 s a round; a seeded game vs 🥄: gold ring, 🛡, 🔒 Seal, flip, 🛡 spent; out of time = the tapped square without 🛡 / a random one (o); result: outlines = largest groups, score line, 🏆/🤖/🤝 and the squares tie-break; All time Top 5; ⬅ Lobby · ↻ Play again; game_plays grid l1 × 12; won X of 1; ≥ 56 px / ≥ 48 px squares, fits 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
