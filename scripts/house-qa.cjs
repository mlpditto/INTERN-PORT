// V101.453 🎲 House Rule · practice vs bots (docs/features/house-rule.md) on the REAL index.html through the 🧰 kit harness, phone
// 390 × 844. Proves: the 12th tile (phone row, PC 🎮 Games tile and 🎮 menu, all houseOpen()), English first, Thai + Korean + 👥 on
// hover, 🔒 LV.8; the first open = the ONE-page tour (5 lines), silent until 🔈 Listen, then read line after line (house-voice/t1…t5,
// files present); header 🔊 ❓ ✕; music 0.25 / 0.08 under a voice / 🔇 kept / hidden page / ✕ (assets/sounds/house-bgm.mp3); the lobby:
// 👥 2–4 and 🥄 1–3 kept (hrSeats, hrLevel), one 🥄 = rule + bots, the clock note, the 🏆 line; a seeded game: ▶ Play ✓ joins the row,
// ✗ lies under the last ✓ and draws 1, a wrong 💡 costs ❤ and strikes the card for everyone, out of time plays a card, a right 💡
// wins; the end shows how, the secret rule highlighted, 🏆 All time Top 5, ⬅ Players · ↻ Play again; one game_plays (house, 4p-l2,
// res p x m o g, score 0, win w); "won 1 of 1"; 320 / 360 px: nothing sideways with a 12-card hand; ✕ stops the music.
// V101.492 (docs/features/house-rule.md rules 26–30): the 💡 Rules panel is open from the start with `n/8 left` (TH + KO hover), folds and
// unfolds; a tap strikes a rule as my own note (the game does not change; the counter does; a new game has none; a noted rule can still
// be named); every card has its colour's shape in the corner and every 🔴🟡🟢🔵 on screen has its shape after it; 390 × 844 with the
// panel open and 4 seats: the hand and ▶ Play · 💡 Guess on screen; the end screen has one Play (↻ Play again).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./lib/game-kit-harness.cjs');

for (let i = 1; i <= 5; i++) assert.ok(fs.existsSync(path.resolve(H.ROOT, 'public/house-voice/t' + i + '.mp3')), 'house-voice/t' + i + '.mp3 is there');
assert.ok(fs.existsSync(path.resolve(H.ROOT, 'public/assets/sounds/house-bgm.mp3')), 'the music file is there');
const html = fs.readFileSync(path.resolve(H.ROOT, 'public/index.html'), 'utf8');
for (const f of ['game-kit.js', 'house-rules.js', 'house.js']) assert.ok(html.includes('<script src="' + f + '?v=V'), f + ' is loaded with a version');
assert.ok(html.indexOf('"game-kit.js') < html.indexOf('"house.js'), 'the kit before the game');
assert.ok(/'liar', ('grid', )?'house'(, 'escape')?(, 'party')?(, 'signal')?(, 'mosaic')?(, 'tide')?(, 'fume')?(, 'karaoke')?(, 'snap')?\]/.test(fs.readFileSync(path.resolve(H.ROOT, 'firestore.rules'), 'utf8')), 'firestore.rules lets game_plays take game house');
for (const f of ['public/game-top-rank.js', 'functions/game-top-rank.js']) assert.ok(require(path.resolve(H.ROOT, f)).GAMES.includes('house'), f + ': a 🏆 board for house');

(async () => {
  const t = await H.open({ local: { hrSound: 'on' } });
  const p = t.page, G = () => p.evaluate(() => JSON.parse(JSON.stringify(HR._g()))), UI = () => p.evaluate(() => JSON.parse(JSON.stringify(HR._ui())));
  const myTurn = () => p.waitForFunction(() => { const g = HR._g(); return g && (g.over || g.turn === 0); }, null, { timeout: 15000 });

  // the doorway: the 12th tile (after ♟ Blind Grid), hover, the PC tile and menu, 🔒 LV.8
  const tiles = await p.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ id: x.id, t: x.textContent.replace(/\s+/g, ''), title: x.title, w: x.scrollWidth <= x.clientWidth + 1 })));
  const last = tiles[11];   // V101.455 🔦 Half-Lit Room is the 13th, after 🎲
  assert.equal(tiles.length, 23); assert.equal(last.id, 'sch-house-btn', 'House Rule is the 12th tile'); assert.equal(last.t, '🎲House'); assert.ok(tiles.every((x) => x.w), 'no tile name is cut');
  const tip = last.title.split('\n');
  assert.ok(tip.length === 3 && /^House Rule · /.test(tip[0]) && H.TH.test(tip[0]) && H.KO.test(tip[1]) && tip[2] === '👥 🤖 2–4', 'hover: Thai, Korean, 👥');
  assert.deepEqual(await p.$eval('#u-house-chip', (b) => [b.textContent, b.getAttribute('onclick')]), ['🎲House Ruleguess the rule', 'houseOpen()']);
  assert.deepEqual(await p.$eval('#gs-house', (b) => [b.textContent.replace(/\s+/g, ''), b.getAttribute('onclick')]), ['🎲HouseRuleguesstherule', 'houseOpen()']);
  assert.equal(await p.evaluate(() => GameLock.need('house')), 8, 'opens at LV.8');
  assert.equal(await p.evaluate(() => { window.myUserDoc = {}; myScore = 64; updateGrandLineDashboard(); return lvNow; }), 7);
  assert.equal(await p.$eval('#sch-house-btn', (e) => e.classList.contains('gl-lock') && e.querySelector('.gl-b').textContent), '🔒 LV.8', 'LV.7: 🔒 LV.8');
  await p.click('#sch-house-btn');
  assert.equal(await p.evaluate(() => [getComputedStyle(document.getElementById('gameLockModal')).display, document.getElementById('gl-name').textContent].join()), 'flex,🔒 House Rule', 'the lock sheet, not the game');
  await p.click('#gl-close');

  // the first open = the tour (one page, 5 lines), silent until 🔈 Listen (houseOpen() itself is not locked, as every game's)
  await p.evaluate(() => localStorage.setItem('hrAnimSeen', '1'));   // V101.485: the step tutorial has its own test (house-tutorial-qa)
  await p.evaluate(() => houseOpen());
  assert.equal(await p.textContent('#hr-tour h3'), '🎲 House Rule');
  await H.tour(t, { key: 'hr', lines: 5, voice: 'house-voice/t' });
  assert.match(await p.$eval('#hr-tour .hr-rule:nth-child(3) b', (e) => e.textContent), /last ✓ card/, 'the tour says what "the last card" is');
  await p.click('#hr-tnext');
  assert.equal(await p.evaluate(() => localStorage.getItem('hrTourSeen')), '1');

  // the header and the music
  await H.shell(t, { key: 'hr', name: 'House Rule' });
  await H.music(t, { key: 'hr', src: 'assets/sounds/house-bgm.mp3' });

  // the lobby: 👥 2–4, 🥄 1–3 (one picker = rule + bots), kept; the clock note; the 🏆 line
  assert.deepEqual(await p.$$eval('#hrModal .hr-pick button', (b) => b.map((x) => x.id)), ['hr-n2', 'hr-n3', 'hr-n4', 'hr-lv1', 'hr-lv2', 'hr-lv3']);
  await p.click('#hr-n3'); await p.click('#hr-lv3');
  assert.deepEqual(await p.evaluate(() => [localStorage.getItem('hrSeats'), localStorage.getItem('hrLevel')]), ['3', '3'], 'both kept');
  assert.match(await p.textContent('#hr-lvnote'), /^🥄 sets both: the rule and the bots$/);
  assert.equal(await p.textContent('#hr-clock'), '⏱ 30 s a turn · out of time = a random card is played');
  // V101.567 🎧 the podcast: one tap plays house-voice/podcast.mp3 and ducks the music, the next pauses; ▸ Start stops it
  const pod = () => p.evaluate(() => { const a = window.__auds.filter((x) => /podcast\.mp3$/.test(x.src)); return [document.getElementById('hr-pod').textContent, a.length, a[0] ? a[0].paused : null, HR.K._music().vol]; });
  assert.deepEqual(await pod(), ['🎧 Podcast · 5:19', 0, null, 0.25], 'no player until the tap');
  await p.click('#hr-pod'); assert.deepEqual(await pod(), ['⏸ Podcast', 1, false, 0.08], 'plays, the music ducks');
  await p.click('#hr-pod'); assert.deepEqual(await pod(), ['🎧 Podcast · 5:19', 1, true, 0.25], 'pauses, the music is back');
  await p.click('#hr-pod'); await p.click('#hr-n2'); assert.deepEqual(await pod(), ['⏸ Podcast', 1, false, 0.08], 'a lobby pick keeps it playing, one player');
  await p.evaluate(() => { HR.K.start(1); HR.K.lobby(); }); assert.deepEqual(await pod(), ['🎧 Podcast · 5:19', 1, true, 0.25], '▸ Start stops it');
  assert.ok(require('fs').statSync(require('path').join(__dirname, '..', 'public', 'house-voice', 'podcast.mp3')).size > 1e6, 'the podcast file ships');
  assert.ok(await p.$('#hrModal [data-gtop="house"]'), 'the 🏆 Top 5 line');
  const rule = await p.$eval('#hr-rule1', (e) => [e.innerText, e.title]);
  assert.match(rule[0], /^A secret house rule decides which cards may join the row\n/); assert.ok(H.TH.test(rule[1]) && H.KO.test(rule[1]));
  await p.setViewportSize({ width: 320, height: 568 });
  const startIn = await p.evaluate(() => { const b = document.getElementById('hr-start').getBoundingClientRect(), c = document.querySelector('#hrModal .modal-content').getBoundingClientRect(); return { top: b.top, bottom: b.bottom, box: c.bottom, vh: innerHeight }; });
  assert.ok(startIn.top >= 0 && startIn.bottom <= startIn.box + 1 && startIn.bottom <= startIn.vh + 1, '320×568 lobby: ▸ Start stays inside the box ' + JSON.stringify(startIn));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click('#hr-n4'); await p.click('#hr-lv2');

  // a seeded game: 4 seats, 🥄🥄; the bots cannot 💡 (❤ 0) so the game stays on; the secret is fixed
  const P5 = [1, 2, 3, 4, 5].map((i) => ({ name: 'P' + i, v: 10 - i, px: '1320211' }));
  await p.evaluate((top) => GameTop._set({ house: { week: { top: top.slice(0, 3), me: { r: 7, v: 1 } }, all: { top, me: { r: 7, v: 1 } } } }), P5);
  await p.evaluate(() => { HR.K._bots(40, 80); HR.K.start(12345); const g = HR._g(); g.secret = 'b1'; g.players.forEach((x, s) => { if (s) x.hearts = 0; }); g.row = [{ k: 4 - 1, x: [] }]; g.players[0].hand[0] = 0 * 9 + 7 - 1; HR.K.render(); });
  let g = await G();
  assert.deepEqual([g.n, g.turn, g.players[0].hand.length, g.cards.length, g.row.length], [4, 0, 7, 8, 1]);
  assert.equal(await p.$$eval('#hr-seats .hr-seat', (s) => s.length), 4);
  assert.deepEqual(await p.$$eval('#hr-seats .nm', (n) => n.map((x) => x.textContent)), ['You', 'Fox', 'Owl', 'Cat']);
  assert.equal(await p.$$eval('#hr-hand .hr-cd', (c) => c.length), 7, 'my 7 cards');
  assert.ok(await p.$eval('#hr-play', (b) => b.disabled), '▶ Play waits for a card');
  assert.match(await p.textContent('#hr-sec'), /^⏱ 0:(30|29)$/, 'my clock: 30 s');
  // V101.492 rule 26: the panel is open from the start, `8/8 left` with Thai + Korean on hover; it folds and unfolds
  assert.equal(await p.$$eval('#hr-rules .hr-rl', (r) => r.length), 8, 'rule 26: the 8 rules in view from the start'); assert.ok(H.TH.test(await p.getAttribute('#hr-r0', 'title')), 'Thai on hover');
  assert.equal(await p.textContent('#hr-left'), '8/8 left', 'rule 26: the counter');
  { const tl = await p.getAttribute('#hr-left', 'title'); assert.ok(tl.includes('เหลือ 8 จาก 8 ข้อ') && tl.includes('8개 중 8개 남음'), 'rule 26: TH + KO on the counter ' + tl); }
  await p.click('#hr-fold'); assert.equal(await p.$$eval('#hr-rules', (r) => r.length), 0, 'rule 26: it folds');
  await p.click('#hr-fold'); assert.equal(await p.$$eval('#hr-rules .hr-rl', (r) => r.length), 8, 'rule 26: and opens again');
  // V101.492 rule 29: shapes on every card corner and after every colour in text
  const SH = { '🔴': '●', '🟡': '▲', '🟢': '■', '🔵': '◆' };
  const shapes = async (where, noCards) => {
    const r = await p.evaluate(() => ({ txt: (() => { const m = document.getElementById('hrModal').cloneNode(true); m.querySelectorAll('.hr-cd').forEach((c) => c.remove()); return m.textContent + ' ' + [...m.querySelectorAll('[title]')].map((e) => e.title).join(' '); })(),   // the text; the cards are checked below
      cards: [...document.querySelectorAll('#hrModal .hr-cd')].map((c) => [c.querySelector('i').textContent, (c.querySelector('s') || {}).textContent, getComputedStyle(c.querySelector('s') || c).visibility]) }));
    for (const [e, sh] of Object.entries(SH)) { const bare = r.txt.split(e).slice(1).filter((x) => !x.startsWith(sh)); assert.equal(bare.length, 0, 'rule 29 (' + where + '): every ' + e + ' has ' + sh + ' after it'); }
    assert.ok((noCards || r.cards.length > 0) && r.cards.every((c) => SH[c[0]] === c[1] && c[2] === 'visible'), 'rule 29 (' + where + '): every card shows its shape ' + JSON.stringify(r.cards.slice(0, 3)));
    return r;
  };
  await shapes('table');
  assert.ok((await p.textContent('#hr-rules')).includes('🟢■'), 'rule 29: "Odd numbers only or colour 🟢■"');
  assert.ok(/^Your turn · the row starts with 🔴●4$/.test(await p.textContent('#hr-line')), 'rule 29: the turn line ' + await p.textContent('#hr-line'));
  // V101.492 rule 27: a tap = my own strike-out; the game does not change, the counter does
  const sj = await p.evaluate(() => HR._g().cards.indexOf(HR._g().secret));   // strike even the secret: only a note
  const g0 = await G();
  await p.click('#hr-r' + sj);
  assert.ok(await p.$eval('#hr-r' + sj, (b) => b.classList.contains('my') && getComputedStyle(b.querySelector('span')).textDecorationLine === 'line-through' && b.getAttribute('aria-pressed') === 'true'), 'rule 27: struck');
  assert.equal(await p.textContent('#hr-left'), '7/8 left', 'rule 27: 7/8 left');
  { const g1 = await G(); assert.deepEqual([g1.crossed, g1.turn, g1.turns, g1.players[0].hearts, g1.secret], [g0.crossed, g0.turn, g0.turns, g0.players[0].hearts, g0.secret], 'rule 27: the game is not changed'); }
  await p.click('#hr-r' + sj); assert.equal(await p.textContent('#hr-left'), '8/8 left', 'rule 27: a 2nd tap clears it');
  await p.click('#hr-r' + sj); assert.equal(await p.textContent('#hr-left'), '7/8 left');
  // V101.492 rule 28: 390 × 844, 4 seats, the panel open: the whole hand and ▶ Play · 💡 Guess on screen
  { const b = await p.evaluate(() => ['#hr-hand', '#hr-play', '#hr-guess', '#hr-rules'].map((q) => Math.round(document.querySelector(q).getBoundingClientRect().bottom)).concat(innerHeight));
    assert.ok(b[0] <= b[4] && b[1] <= b[4] && b[2] <= b[4], 'rule 28: hand / Play / Guess on a 390 × 844 screen ' + b); }

  // ▶ Play ✓: 🔴7 after 🔴4 under "same colour or same number"
  await p.click('#hr-c0'); assert.equal(await p.textContent('#hr-play'), '▶ Play 🔴●7');   // V101.492 rule 29
  await p.click('#hr-play');
  g = await G(); assert.deepEqual([g.row.length, g.players[0].hand.length, g.last.fit], [2, 6, true], '✓ joins the row');
  assert.equal(await p.textContent('#hr-line'), 'You played 🔴●7 ✓');
  await myTurn();

  // V101.492 rule 28 again with ✗ cards under the row: everything still on screen
  await p.evaluate(() => { const g = HR._g(); g.row[0].x = [9, 20]; HR.K.render(); });
  { const b = await p.evaluate(() => ['#hr-hand', '#hr-play', '#hr-guess'].map((q) => Math.round(document.querySelector(q).getBoundingClientRect().bottom)).concat(innerHeight));
    assert.ok(b[0] <= b[3] && b[1] <= b[3] && b[2] <= b[3], 'rule 28: with ✗ cards too ' + b); }
  await shapes('✗ cards');
  // ▶ Play ✗: a card that does not fit goes under the last ✓, and I draw 1 (the last ✓ stays the last)
  const before = await p.evaluate(() => { const g = HR._g(), R = HouseRules, l = g.row[g.row.length - 1].k; for (let k = 0; k < 36; k++) if (!R.fits(g.secret, k, l)) { g.players[0].hand[0] = k; break; } HR.K.render(); return { row: g.row.length, deck: g.deck.length, last: l }; });
  await p.click('#hr-c0'); await p.click('#hr-play');
  g = await G(); const col = g.row.findIndex((r) => r.k === before.last);
  assert.ok(col >= 0 && g.row[col].x.length >= 1, '✗ lies under the last ✓');
  assert.equal(g.players[0].hand.length, 6, 'and I drew 1 (still 6)');
  assert.match(await p.textContent('#hr-line'), /^You played .+ ✗ and drew 1$/);
  assert.ok(await p.$eval('#hr-row .hr-x .hr-cd', (e) => !!e), 'the ✗ card is drawn tucked under its ✓');
  await myTurn();

  // 💡 wrong: ❤ −1 and the card is crossed out for everyone
  await p.click('#hr-guess');
  assert.equal(await p.$$eval('#hr-rules button.hr-rl', (b) => b.length), 8, 'the 💡 sheet lists the 8 rule cards');
  assert.ok(await p.$eval('#hr-confirm', (b) => b.disabled), 'Confirm waits for a pick');
  const wrong = await p.evaluate(() => { const g = HR._g(); return g.cards.findIndex((id, j) => id !== g.secret && !g.crossed[j]); });
  await p.click('#hr-r' + wrong); await p.click('#hr-confirm');
  g = await G(); assert.deepEqual([g.players[0].hearts, g.crossed[wrong]], [1, true], '❤ −1, crossed out');
  assert.equal(await p.textContent('#hr-line'), 'You guessed “' + (await p.evaluate((j) => HouseRules.tag(HouseRules.rule(HR._g().cards[j]).en), wrong)) + '” ✗ · ❤ −1');
  assert.ok(!(await p.evaluate(() => HouseRules.possible(HouseRules.view(HR._g(), 2)))).includes(wrong), 'crossed out for the bots too');
  // out of time on my next turn: a card is played for me (the clock never guesses)
  await p.evaluate(() => HR.K._clock(2, 40));
  await p.evaluate(() => new Promise((ok) => { const h = setInterval(() => { if (HR._ui().res.includes('o')) { clearInterval(h); HR.K._clock(30, 1000); ok(); } }, 5); }));
  g = await G(); const o = g.hist.filter((x) => x.s === 0 && x.why === 'time');
  assert.equal(o.length, 1, 'out of time = one card played'); assert.equal(o[0].act, 'play');
  await myTurn();
  assert.equal(await p.textContent('#hr-left'), '6/8 left', 'rule 27: 8 − 1 crossed out − 1 my note');
  assert.ok(await p.$eval('#hr-r' + wrong, (b) => b.disabled && b.classList.contains('out')), 'rule 27: a crossed-out rule cannot be noted');
  await p.click('#hr-guess');
  assert.ok(await p.$eval('#hr-r' + wrong, (b) => b.disabled && b.classList.contains('out')), 'the crossed card is struck and cannot be named');
  assert.ok(await p.$eval('#hr-r' + sj, (b) => !b.disabled && b.classList.contains('my')), 'rule 27: my note stays struck in 💡 but can still be named');

  // 💡 right: a win at once
  const right = await p.evaluate(() => HR._g().cards.indexOf(HR._g().secret));
  await p.click('#hr-r' + right); await p.click('#hr-confirm');
  await p.waitForSelector('#hr-final');
  assert.equal(await p.$eval('#hr-final', (e) => e.firstChild.textContent), '🏆 You win');
  assert.match(await p.textContent('#hr-final small'), /^💡 named the rule · turn \d+$/);
  assert.equal(await p.$eval('#hrModal .hr-rl.sec', (e) => e.querySelector('span').textContent), 'Same colour or same number as the last', 'the secret rule highlighted');
  await H.endRow(t, { key: 'hr' });
  await shapes('end', true);   // the end screen shows no cards, only text
  { const plays = await p.$$eval('#hrModal button', (b) => b.filter((x) => /\bPlay\b/.test(x.textContent) && x.offsetParent).map((x) => x.id)); assert.deepEqual(plays, ['hr-again'], 'rule 30: one Play on the end screen ' + plays); }
  assert.equal(await p.$$eval('#hrModal [data-gtop-end="house"] .gtop-r', (r) => r.length), 5, '🏆 All time Top 5 on the end screen');
  const play = await t.lastPlay();
  assert.deepEqual([play.g, play.mode, play.win, play.score, play.res], ['house', '4p-l2', 'w', '0', ['p', 'x', 'm', 'o', 'g']], 'game_plays: house 4p-l2, my turns p x m o g');
  assert.equal(play.n, (await G()).turns, 'rounds = turns');
  assert.equal((await t.logs()).filter((x) => x.done).length, 1, 'one finished game');
  await p.screenshot({ path: process.env.HOUSE_SHOTS ? path.join(process.env.HOUSE_SHOTS, 'house-end.png') : path.join(require('node:os').tmpdir(), 'house-end.png') });

  // ⬅ Players: the lobby says "won 1 of 1"
  await p.click('#hr-games');
  assert.equal(await p.textContent('#hr-won'), '🏆 won 1 of 1 at this table');
  if (process.env.HOUSE_SHOTS) await p.screenshot({ path: path.join(process.env.HOUSE_SHOTS, 'house-lobby.png') });

  // 320 / 360 px: a 12-card hand after many ✗, 4 seats, a long row — nothing sideways
  await p.evaluate(() => { HR.K._bots(60000, 60001); HR.K.start(777); const g = HR._g(); g.players[0].hand = [0, 10, 20, 30, 5, 15, 25, 35, 8, 17, 26, 34]; for (let i = 0; i < 14; i++) g.row.push({ k: (i * 7) % 36, x: i % 3 ? [] : [(i * 5) % 36, (i * 11) % 36] }); HR.sel(3); });
  if (process.env.HOUSE_SHOTS) await p.screenshot({ path: path.join(process.env.HOUSE_SHOTS, 'house-mid.png') });
  assert.equal(await p.$$eval('#hr-rules .hr-rl.my', (r) => r.length), 0, 'rule 27: a new game starts with no notes'); assert.equal(await p.textContent('#hr-left'), '8/8 left');
  const rv = await p.$eval('#hr-row', (r) => [r.scrollLeft, r.clientWidth, r.scrollWidth]); assert.ok(rv[0] + rv[1] >= rv[2] - 2, 'the newest card is in view ' + rv);
  await H.fit(t, { key: 'hr', cut: '.hr-seat .nm, .hr-go, .hr-alt, .hr-top h3' });
  // Short screens: the open rules list scrolls inside the panel. Hand and Play / Guess are in the viewport before any scroll.
  for (const [w, h, mustScroll] of [[320, 568, true], [390, 844, false], [768, 1024, true], [1024, 768, true]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.evaluate(() => { if (window.GameTablet) GameTablet.fit(); const c = document.querySelector('#hrModal .modal-content'); if (c) c.scrollTop = 0; const r = document.getElementById('hr-rules'); if (r) r.scrollTop = 0; });
    const fit = await p.evaluate(() => {
      const vh = innerHeight, one = (id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.top >= -1 && r.bottom <= vh + 1 && r.height > 8; };
      const rules = document.getElementById('hr-rules'), modal = document.querySelector('#hrModal .modal-content');
      return { hand: one('hr-hand'), play: one('hr-play'), guess: one('hr-guess'), open: document.getElementById('hr-fold').getAttribute('aria-expanded'), rulesScroll: rules.scrollHeight > rules.clientHeight + 2, modalDown: modal.scrollHeight - modal.clientHeight };
    });
    assert.equal(fit.open, 'true', w + '×' + h + ': the rules panel stays open');
    assert.ok(fit.hand && fit.play && fit.guess && fit.modalDown <= 1, w + '×' + h + ': hand and Play/Guess are in view before scroll ' + JSON.stringify(fit));
    if (mustScroll) assert.ok(fit.rulesScroll, w + '×' + h + ': the rules list scrolls inside the panel');
  }
  await p.setViewportSize({ width: 320, height: 568 });
  await p.click('#hr-r7');
  assert.equal(await p.textContent('#hr-left'), '7/8 left', 'a note still counts on a short screen');
  assert.ok(await p.$eval('#hr-r7', (b) => b.classList.contains('my') && getComputedStyle(b.querySelector('span')).textDecorationLine === 'line-through'), 'the note is still a strike-through');
  await p.click('#hr-close');
  assert.equal(await p.isVisible('#hrModal'), false); assert.equal((await t.music('hr')).on, false, '✕ stops the music');
  await t.done('house-qa: OK — 12th tile (EN + TH + KR + 👥 2–4 hover, PC tile + menu), 🔒 LV.8; one-page tour 5 lines, silent until 🔈 Listen; 🔊 ❓ ✕; music 0.25/0.08/🔇/hidden/✕; 👥 2–4 · 🥄 1–3 kept; ✓ joins, ✗ under the last ✓ + draw 1, wrong 💡 ❤ −1 + struck for all, time-out plays a card, right 💡 wins; secret shown, Top 5, ⬅ Players · ↻; game_plays house 4p-l2 p x m o g; won 1 of 1; 12 cards fit 320/360 px');
})().catch((e) => { console.error(e); process.exit(1); });
