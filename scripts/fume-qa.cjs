// V101.496 🧪 Fume Hall · 9 lab rooms vs bots (docs/features/fume-hall.md) on the REAL index.html through the 🧰 kit harness,
// phone 390 × 844 + 320 / 360 px. Proves: the 18th tile (phone row after ⛵, PC 🎮 Games tile and 🎮 menu, all fumeOpen()), English
// first, Thai + Korean + 👥 🤖 3–6 on hover, 🔒 LV.6 (owner 2026-12-08); the first open = the one-page tour with the doc's 6
// rules-page lines (EN + TH); the header 🎵 🔊 ❓ ✕ (rule 17); the lobby (seats 3 · 4 · 5 · 6, 🥄 levels, 📄 Rules EN then TH); a full
// seeded 9-room run vs bots with the kit's speed hooks — the run as 🧭 Scout and under a 🤖 Scout (rule 4), my own strip only and the
// screen unchanged when the hidden strips / picks / closed rooms change under it (rules 4 + 12), a timeout → 🙂 that never spends a 🧯
// (rule 5), 😷 spends a 🧯, ☣ costs the bare seats a 🫁, a clean room splits 12 🧪 among the bare seats (rule 6), 🏥 the clinic (rule 7),
// leaks left drops only on an opened ☣ room, the reveal with ▸ Next, the result (places, the per-room line), 🏆, game_plays (rule 10);
// 320 / 360 px fit for 3–6 seats, the 9 doors on one row, targets ≥ 44 px (rule 18); never "night" / "คืน", no pts / beri, no death
// words. 🚪 Forks (V101.498, F1–F9): the run passes the forks — the fork screen "🚪 Fork · Wing A" (the clue card, 🚪 Left / Right
// ≥ 44 px, ⏱ 15 s, 320 px fit), the clue decides from public history (F2), the screen unchanged when the fumes door flips (F6),
// a right pick (🧪 +3), a wrong pick (🧪 −3, no 🫁) and an out-of-time pick (⏱💥), the 7th rules line with the voice kept to t1–t6.
// Every assert's message quotes the doc's rule it checks. FUME_SHOTS=<dir> saves the screens.
const SCOUT_MS = [800, 900];   // a 🤖 Scout's think time while its wait screen is read
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./lib/game-kit-harness.cjs');
const SHOTS = process.env.FUME_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const read = (f) => fs.readFileSync(path.resolve(H.ROOT, f), 'utf8');

// ---- the wiring (static) ---------------------------------------------------------------------------------------------------------
const html = read('public/index.html');
assert.ok(/<title>Internship Portfolio \(V101\.\d+\)<\/title>/.test(html), 'the title carries an intern V101.x version');
for (const f of ['fume-rules.js', 'fume.js']) assert.ok(new RegExp('<script src="' + f.replace('.', '\\.') + '\\?v=V101\\.\\d+" defer></script>').test(html), f + ' is loaded (defer, ?v=)');
assert.ok(html.indexOf('"game-kit.js') < html.indexOf('"fume-rules.js') && html.indexOf('"tide.js') < html.indexOf('"fume-rules.js') && html.indexOf('"fume-rules.js') < html.indexOf('"fume.js') && html.indexOf('"fume.js') < html.indexOf('"game-lock.js'), 'the kit → tide → fume-rules → fume → game-lock');
assert.ok(/'tide', 'fume'(, 'karaoke')?(, 'snap')?\]/.test(read('firestore.rules')), "rule 10: game_plays: game 'fume' (firestore.rules — deploy rules)");
for (const f of ['public/game-top-rank.js', 'functions/game-top-rank.js']) {
  const T = require(path.resolve(H.ROOT, f)); assert.ok(T.GAMES.includes('fume'), f + ': a 🏆 board for fume');
  const ps = [{ userId: 'a', game: 'fume', mode: '4p-l3', win: 'w', endedAt: 1 }, { userId: 'a', game: 'fume', mode: '4p-l2', win: 'w', endedAt: 2 }, { userId: 'b', game: 'fume', mode: '6p-l3', win: 'l', endedAt: 3 }];
  assert.deepEqual(T.board(ps, 'fume').map((r) => [r.userId, r.v]), [['a', 1]], '🏆 Top 5 counts games won against 🥄🥄🥄 Hard bots (<n>p-l3)');
}
assert.equal(read('public/game-top-rank.js'), read('functions/game-top-rank.js'), 'the two GameTopRank copies stay identical');
assert.match(read('public/christmas.js'), /'tvModal', 'fhModal'(, 'karModal')?(, 'snapModal')?(, 'ichModal')?(, 'kidneyModal')?\]/, 'the season music / snow go quiet while 🧪 is open');
const src = read('public/fume.js') + read('public/fume-rules.js');
const BAD = /\bnight|คืน|\bpts\b|\bberi\b|\b(die|dies|died|dead|death|kill)\b|ตาย/i;
assert.ok(!BAD.test(src), 'rule 18: "game" / "room", never "night" / "คืน"; no pts, no beri; no death words — "clinic" only (code and UI)');
assert.ok(!/alice|borderland|tv show|game show/i.test(src), 'our own mechanics, name and theme — no commercial game or TV show in code or UI');

(async () => {
  const t = await H.open({ local: { fhSound: 'on' } });
  const pageErrors = []; t.page.on('pageerror', (e) => pageErrors.push(e.message));   // V101.538: a draw that throws leaves the old screen up
  const p = t.page, G = () => p.evaluate(() => JSON.parse(JSON.stringify(FH._g()))), ph = () => p.evaluate(() => FH._ui().phase);
  const shot = (n) => (SHOTS ? p.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);
  const words = [];   // rule 18: every text + title seen in the popup
  const grab = async () => words.push(await p.$eval('#fhModal', (m) => m.innerText + ' ' + [...m.querySelectorAll('[title],[aria-label]')].map((e) => (e.title || '') + ' ' + (e.getAttribute('aria-label') || '')).join(' ')));

  // ---- the doorway: 18th tile, hover, menu + PC tile, 🔒 LV.6 --------------------------------------------------------------------
  const tiles = await p.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ id: x.id, t: x.textContent.replace(/\s+/g, ''), title: x.title, w: x.scrollWidth <= x.clientWidth + 1 })));
  assert.equal(tiles.length, 23); const last = tiles[17];
  assert.equal(last.id, 'sch-fume-btn', 'user POV 1: Games grid ▸ 🧪 Fume Hall (18th tile, after ⛵)'); assert.equal(tiles[16].id, 'sch-tide-btn'); assert.equal(last.t, '🧪Fume'); assert.ok(tiles.every((x) => x.w), 'no tile name is cut');
  const tip = last.title.split('\n');
  assert.ok(tip.length === 3 && /^Fume Hall · /.test(tip[0]) && H.TH.test(tip[0]) && H.KO.test(tip[1]) && tip[2] === '👥 🤖 3–9', 'rule 17: hover = English · Thai, Korean, 👥 🤖 3–9');
  assert.deepEqual(await p.$eval('#u-fume-chip', (b) => [b.textContent.replace(/\s+/g, ''), b.getAttribute('onclick')]), ['🧪FumeHallmasks&teststrips', 'fumeOpen()'], 'user POV 1: 🎮 menu ▸ 🧪 Fume Hall');
  assert.deepEqual(await p.$eval('#gs-fume', (b) => [b.textContent.replace(/\s+/g, ''), b.getAttribute('onclick')]), ['🧪FumeHallmasks&teststrips', 'fumeOpen()'], 'user POV 1: 🎮 Games ▸ 🧪 Fume Hall');
  assert.equal(await p.evaluate(() => GameLock.need('fume')), 6, 'user POV 1: Below LV.6: 🔒 (owner 2026-12-08, LV.6)');
  assert.equal(await p.evaluate(() => GameLock.opens(6)), "🃏 Liar's Ledger · ⛵ Tide Vault · 🧪 Fume Hall", 'LV.6 opens 🃏 · ⛵ · 🧪');
  assert.equal(await p.evaluate(() => { window.myUserDoc = {}; myScore = 24; updateGrandLineDashboard(); return lvNow; }), 3);
  assert.equal(await p.$eval('#sch-fume-btn', (e) => e.classList.contains('gl-lock') && e.querySelector('.gl-b').textContent), '🔒 LV.6', 'user POV 1: Below LV.6: `🔒 LV.6`');
  await p.evaluate(() => { const m = document.getElementById('achievementUnlockModal'); if (m) m.style.display = 'none'; });
  await p.click('#sch-fume-btn');
  assert.equal(await p.evaluate(() => [getComputedStyle(document.getElementById('gameLockModal')).display, document.getElementById('gl-name').textContent].join()), 'flex,🔒 Fume Hall', 'user POV 1: … and the lock sheet, not the game');
  await p.click('#gl-close');

  // ---- rule 17: the first open = the one-page rules (6 lines, EN then TH) ------------------------------------------------------------
  await p.evaluate(() => fumeOpen());
  assert.equal(await p.textContent('#fh-tour h3'), '🧪 Fume Hall');
  await H.tour(t, { key: 'fh', lines: 7, voice: 'fume-voice/t' });
  { // F9: line 7 has no voice yet — 🔈 Listen reads t1–t6 and stops there (the kit's voices: 6)
    await p.click('#fh-voice'); for (let i = 0; i < 6; i++) await t.endClip();
    const pl = (await t.played()).filter((x) => x.startsWith('fume-voice/t'));
    assert.deepEqual([pl.slice(-6), pl.includes('fume-voice/t7.mp3'), await p.textContent('#fh-voice')], [[1, 2, 3, 4, 5, 6].map((i) => 'fume-voice/t' + i + '.mp3'), false, '🔈 Listen'], 'F9: "(voice line t7 recorded later, the other six stay as they are)" — t1–t6 read, no t7');
    // V101.538: t7 is recorded now (Kore, Thai) but read in Thai mode only — English 🔈 Listen still stops after t6 (above)
  }
  for (let i = 1; i <= 6; i++) assert.ok(fs.statSync(path.resolve(H.ROOT, 'public/fume-voice/t' + i + '.mp3')).size > 10000, 'the 🔈 tour voice fume-voice/t' + i + '.mp3 is there');
  { // V101.538 🎙️ the Thai clips (Kore, 24 kHz mono 64 kbps CBR → seconds = bytes × 8 / 64000): t7 + the watch narrator w01–w17
    const sec = (f) => fs.statSync(path.resolve(H.ROOT, 'public/fume-voice/' + f)).size * 8 / 64000;
    const t7 = sec('t7.mp3'); assert.ok(t7 > 6 && t7 < 16, 'V101.538: fume-voice/t7.mp3 is there, 6–16 s (' + t7.toFixed(1) + ' s)');
    for (let i = 1; i <= 17; i++) { const f = 'w/w' + String(i).padStart(2, '0') + '.mp3', d = sec(f); assert.ok(d > 1.5 && d < 10, 'V101.538: fume-voice/' + f + ' is there, 1.5–10 s (' + d.toFixed(1) + ' s)'); }
    assert.equal(fs.readdirSync(path.resolve(H.ROOT, 'public/fume-voice/w')).length, 17, 'V101.538: exactly the 17 watch clips'); }
  const SIX = [
    "Walk through 9 lab rooms in 3 wings. 4 rooms leak — each wing's sign says how many inside it.",
    'You have 🫁 3 lungs and 🧯 2 filters. Fumes without a mask cost 1 🫁. At 0 you go to the clinic.',
    'Each room you get your own test strip. It is right 7 times in 10. Nobody else sees it.',
    'The 🧭 Scout chooses 😷 or 🙂 first, out loud. Then everyone else chooses in secret.',
    'A mask uses a filter. Clean rooms share 12 🧪 among everyone without a mask — a bare Scout gets 3 more.',
    'Stay out of the clinic with the most 🧪 to win. ⏱ 12 s a room — out of time means no mask.',
    '🚪 After each wing, a fork: read the clue, pick a door. Wrong door −3 🧪, right door +3 🧪.'];
  assert.deepEqual(await p.$$eval('#fh-tour .fh-rule b', (b) => b.map((x) => x.textContent)), SIX, "rule 17 + F9: the 📄 rules page = the doc's 6 lines + the 7th fork line, English first");
  assert.ok(await p.$$eval('#fh-tour .fh-rule', (r) => r.every((x) => /[฀-๿]/.test(x.querySelector('small').textContent) && /[가-힯]/.test(x.title))), 'rule 17: Thai under each line, Korean in title');
  assert.ok(await p.$$eval('#fh-tour .fh-rule small', (r) => r.every((x) => /ค่ะ$/.test(x.textContent.trim()))), 'the Thai lines end politely (ค่ะ) for the voice later');
  await grab(); await shot('fume-tour');
  await p.click('#fh-tnext');
  assert.equal(await p.evaluate(() => localStorage.getItem('fhTourSeen')), '1', 'the tour is seen once (fhTourSeen)');

  // ---- rule 17: the header 🎵 🔊 ❓ ✕ + the music ---------------------------------------------------------------------------------
  await H.shell(t, { key: 'fh', name: 'Fume Hall' });
  assert.ok(await p.isVisible('#fh-mus'), 'rule 17: 🎵 BGM toggle in the header');
  await H.music(t, { key: 'fh', src: 'assets/sounds/fume-bgm.mp3' });
  await p.click('#fh-mus'); assert.equal((await t.music('fh')).on, false, 'rule 17: 🎵 off stops the music alone');
  assert.equal(await p.evaluate(() => localStorage.getItem('fhMusic')), 'off'); await p.click('#fh-mus');
  // V101.538 (owner "UI เสียง ซ้ำซ้อน?"): the two buttons say what each controls — 🎵 the music only, 🔊 every game sound
  const sndLabels = () => p.$$eval('#fh-mus, #fh-snd', (b) => b.map((x) => ({ cap: x.getAttribute('data-cap'), shown: getComputedStyle(x, '::after').content, aria: x.getAttribute('aria-label'), tip: x.title, txt: x.textContent })));
  { const sl = await sndLabels();
    assert.deepEqual(sl.map((x) => [x.cap, x.shown]), [['Music', '"Music"'], ['All sound', '"All sound"']], 'V101.538: 🎵 is captioned "Music", 🔊 "All sound" (shown under the icon)');
    assert.ok(sl[0].aria !== sl[1].aria && sl[0].tip !== sl[1].tip && /background music/.test(sl[0].aria) && /effects, clock ticks and music/.test(sl[1].aria), 'V101.538: 🎵 and 🔊 have distinct aria-labels and hovers ' + JSON.stringify(sl));
    assert.ok(sl.every((x) => H.TH.test(x.tip) && H.KO.test(x.tip)), 'V101.538: the 🎵 / 🔊 hovers carry Thai + Korean');
    assert.deepEqual(sl.map((x) => x.txt), ['🎵', '🔊'], 'the kit\'s 🔊 / 🔇 text stays as it is (the caption is CSS)'); }
  await p.click('#fh-snd'); assert.equal(await p.textContent('#fh-snd'), '🔇'); assert.equal((await sndLabels())[1].cap, 'All sound', 'the caption survives 🔊 → 🔇'); await p.click('#fh-snd');

  // ---- the lobby (rule 1 + user POV 2) -----------------------------------------------------------------------------------------------
  assert.deepEqual(await p.$$eval('#fhModal .fh-pick button', (b) => b.map((x) => x.id)), ['fh-n3', 'fh-n4', 'fh-n5', 'fh-n6', 'fh-n7', 'fh-n8', 'fh-n9', 'fh-lv1', 'fh-lv2', 'fh-lv3'], 'rule 1 + user POV 2: seats 3 · 4 · 5 · 6 · 7 · 8 · 9 + 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard');
  assert.equal(await p.$eval('#fh-n4', (e) => e.classList.contains('on')), true, 'rule 1: 4 seats by default');
  assert.equal(await p.textContent('#fh-start'), '▸ Start', 'user POV 2: ▸ Start');
  await p.click('#fh-n6'); await p.click('#fh-lv3');
  assert.deepEqual(await p.evaluate(() => [localStorage.getItem('fhSeats'), localStorage.getItem('fhLevel')]), ['6', '3'], 'the lobby picks are kept (fhSeats, fhLevel)');
  await p.click('#fh-n4'); await p.click('#fh-lv2');
  assert.match(await p.$eval('#fh-rule1', (e) => e.innerText), /^9 lab rooms in 3 wings · 4 leak · your own strip \+ the 🧭 Scout's mask\n😷 uses a 🧯 · fumes bare = −1 🫁 · most 🧪 out of the clinic wins$/, 'user POV 2: the rule in 2 lines');
  assert.ok(H.TH.test(await p.$eval('#fh-rule1', (e) => e.title)), 'rule 17: Thai on hover');
  assert.equal(await p.textContent('#fh-clock'), '⏱ 12 s a room · out of time = 🙂 No mask · 9 rooms · about 3–4 min', 'rules 1 + 5: 12 s a room, out of time = 🙂, ~3–4 min');
  assert.ok(await p.$('#fhModal [data-gtop="fume"]'), 'user POV 2: the 🏆 Top 5 line (GameTop board fume)');
  { const r = await p.evaluate(() => { const a = document.getElementById('fh-rules').getBoundingClientRect(), b = document.getElementById('fh-start').getBoundingClientRect(); return { row: document.getElementById('fh-rules').parentElement === document.getElementById('fh-start').parentElement, sameLine: Math.abs(a.top - b.top) < 2, left: a.right <= b.left }; });
    assert.deepEqual(r, { row: true, sameLine: true, left: true }, 'user POV 2: last row 📄 Rules │ ▸ Start'); }
  await p.click('#fh-rules');
  assert.equal(await p.$$eval('#fh-rulelist li', (l) => l.length), 7, 'rule 17 + F9: 📄 Rules = 6 lines + the 7th fork line');
  assert.ok(await p.$$eval('#fh-rulelist li', (l) => l.every((x) => !/[฀-๿]/.test(x.querySelector('b').textContent) && /[฀-๿]/.test(x.querySelector('small').textContent))), 'rule 17: the 📄 Rules page shows EN then TH');
  await grab(); await shot('fume-rules');
  await p.click('#fh-rback');
  assert.ok(await p.isVisible('#fh-start'), 'back to the lobby');
  await grab(); await shot('fume-lobby');
  await H.fit(t, { key: 'fh', cut: '.fh-pick button, .fh-top h3, #fh-start, #fh-clock' });

  // ---- a full seeded run vs 3 🥄🥄 bots (4 seats) ---------------------------------------------------------------------------------
  const P5 = [1, 2, 3, 4, 5].map((i) => ({ name: 'P' + i, v: 10 - i, px: '1320211' }));
  await p.evaluate((top) => GameTop._set({ fume: { week: { top: top.slice(0, 3), me: { r: 7, v: 1 } }, all: { top, me: { r: 7, v: 1 } } } }), P5);
  await p.evaluate(() => {
    window.__cues = []; const c = FH.K.cue; FH.K.cue = function (k) { window.__cues.push([FH._ui() && FH._ui().phase, k]); return c.apply(this, arguments); };
    FH.K._clock(999, 1e7); FH.K._bots(800, 900); FH._ms({ gap: 40 }); FH.K.start(4242);
  });
  const until = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 10000 });
  // a 🤖 Scout is slow (0.8–0.9 s) so its wait screen can be read on a slow runner; the others are fast again once the room is read
  const slowScout = () => p.evaluate((ms) => FH.K._bots(ms[0], ms[1]), SCOUT_MS), fastBots = () => p.evaluate(() => FH.K._bots(20, 60));
  const toReveal = () => until(() => FH._ui().phase === 'reveal' || FH._ui().phase === 'end');
  const botsIn = () => until(() => { const g2 = FH._g(); return g2.phase === 'choose' && g2.state.every((x, s) => s === 0 || s === g2.scout || x !== 'in' || !!g2.pick[s]); });
  let g = await G();
  assert.deepEqual([g.n, g.R, g.L, g.lungs, g.filters, g.samples, g.pool], [4, 9, 4, [3, 3, 3, 3], [2, 2, 2, 2], [0, 0, 0, 0], 12], 'rules 1–2: 4 seats · 9 rooms · 4 leak · 🫁 3 · 🧯 2 · 🧪 0 · 12 🧪 a clean room');
  assert.equal(g.leak.reduce((a, b) => a + b, 0), 4, 'rule 2: exactly 4 of the 9 rooms leak');
  assert.equal(await p.$$eval('#fh-doors > div', (d) => d.length), 9, 'user POV 3: a row of 9 doors');
  assert.equal(await p.textContent('#fh-title'), 'Room 1 of 9', 'user POV 3: Room 1 of 9');
  assert.equal(await p.textContent('#fh-left'), '☣ 4 leaks in 9 rooms left', 'rule 2 + user POV 3: the count is public');
  // rule 2b: the wing signs — A shows at room 1, B and C at room 4; a count only
  const wc = (g2, w) => g2.leak.slice(w * 3, w * 3 + 3).reduce((a, b) => a + b, 0);
  const wingSeen = (room, w) => room > w * 3 || (w === 2 && room > 3);
  const signs = async (g2, label) => {
    const want = [0, 1, 2].map((w) => ['A', 'B', 'C'][w] + ' ☣ ' + (wingSeen(g2.room, w) ? wc(g2, w) : '?'));
    assert.deepEqual(await p.$$eval('#fh-wings > span', (x) => x.map((e) => e.textContent)), want, label);
  };
  await signs(g, 'rule 2b + user POV 3: room 1 shows wing A, B and C show ☣ ?');
  assert.equal(await p.textContent('#fh-wleft'), 'Wing A ☣ ' + wc(g, 0) + ' in 3 rooms left', 'user POV 3: Wing A ☣ n in 3 rooms left');
  assert.ok(await p.$$eval('#fh-seats .fh-seat', (x) => x.every((e) => /🫁\d 🧯\d/.test(e.querySelector('.rs').textContent) && /^🧪 \d+$/.test(e.querySelector('.sm').textContent))), 'user POV 3 + rule 11: every seat card shows 🫁 🧯 🧪');
  const seatRows = () => p.$eval('#fh-seats', (s) => ({ n: s.children.length, rows: new Set([...s.children].map((c) => Math.round(c.getBoundingClientRect().top))).size }));
  const doorRow = () => p.$eval('#fh-doors', (d) => new Set([...d.children].map((c) => Math.round(c.getBoundingClientRect().top))).size);
  const big = async (sel) => { const bad = await p.evaluate((q) => [...document.querySelectorAll(q)].filter((x) => x.getBoundingClientRect().height < 44).map((x) => x.id), sel); if (bad.length) console.log('small targets', bad); return !bad.length; };
  assert.deepEqual(await seatRows(), { n: 4, rows: 1 }, 'rule 18: 4 seats on one row');
  assert.equal(await doorRow(), 1, 'rule 18: the 9 doors on one row');
  assert.ok(await big('#fh-mask, #fh-none, #fh-tlog, #fh-trules'), 'rule 18: buttons ≥ 44 px (😷, 🙂, Room log, Rules)');
  assert.ok(await p.$$eval('#fh-mask, #fh-none', (b) => b.every((x) => /[฀-๿]/.test(x.title) && /[가-힯]/.test(x.title))), 'rule 17: Thai + Korean in title');

  // rules 4 + 12: other seats' strips, the closed rooms and the secret picks are never on my screen — flip them all under it
  const same = async (label) => {
    const before = await p.$eval('#fhModal .modal-content', (c) => c.innerHTML);
    const after = await p.evaluate(() => {
      const g2 = FH._g(), keep = JSON.stringify({ own: g2.own, pick: g2.pick, leak: g2.leak, strip: g2.strip });
      const flip = (k) => (k === 'mask' ? 'none' : k === 'none' ? 'mask' : k);
      g2.own = g2.own.map((x, s) => (s ? (x ? 0 : 1) : x));
      if (g2.scout !== 0) g2.strip = g2.strip ? 0 : 1;
      if (g2.phase === 'choose') g2.pick = g2.pick.map((k, s) => (s && s !== g2.scout ? flip(k) : k));
      // the closed rooms: shuffled inside a wing whose sign is up (its count is public — rule 2b), flipped where no sign is up yet
      const L = g2.leak.slice();
      [0, 1, 2].forEach((w) => {
        const idx = [0, 1, 2].map((k) => w * 3 + k).filter((i) => i >= g2.room), seen = g2.room > w * 3 || (w === 2 && g2.room > 3);
        const vals = idx.map((i) => L[i]); (seen ? vals.reverse() : vals.map((x, k) => (vals[k] = x ? 0 : 1))); idx.forEach((i, k) => { g2.leak[i] = vals[k]; });
      });
      FH.K.render(); const out = document.querySelector('#fhModal .modal-content').innerHTML;
      Object.assign(g2, JSON.parse(keep)); FH.K.render(); return out;
    });
    assert.equal(after, before, label);
  };

  // every room: my plan — room 1 my real pick; the room after the 1st reveal the clock runs out (1 s); a known ☣ room → 😷 while I hold a 🧯;
  // a 🤖 seat with 🫁 1 and 🧯 0 walks into a ☣ room → 🏥; as 🧭 Scout I show 😷 on a 🟣 strip (with a 🧯), else 🙂
  let forkN = 0, sawRight = false, sawWrong = false, sawForkOut = false;
  let reveals = 0, timeoutRoom = 0, sawTimeout = false, sawMeScout = false, sawBotScout = false, sawMask = false, sawHit = false, sawShare = false, sawClinic = false, sawStrip = false, sawSame = false, forced = false, sawBonus = false;
  for (let guard = 0; guard < 60; guard++) {
    const u = await ph(); if (u === 'end') break;
    if (u === 'fork') {   // 🚪 F1–F6: the fork screen, my door (1st right, 2nd wrong — and the 🤖 run out of the clock), the fork reveal
      forkN++;
      await until((o) => { const g2 = FH._g(); return g2.phase === 'fork' && (o || g2.state.every((x, s) => s === 0 || x !== 'in' || !!g2.dpick[s])); }, forkN === 2);
      g = await G(); const f = g.fork, me = g.state[0] === 'in', out = forkN === 2;   // out: the 2nd fork, the 🤖 do not pick
      assert.equal(await p.textContent('#fh-title'), '🚪 Fork · Wing ' + 'ABC'[f.wing], 'user POV 1: the hall shows 🚪 Fork · Wing A');
      assert.deepEqual([f.after, g.rooms.length], [3 * (f.wing + 1), f.after], 'F1: after rooms 3, 6, 9 — a fork is not a room');
      assert.equal(await p.textContent('#fh-left'), '☣ ' + (4 - g.rooms.filter((x) => x.leak).length) + ' leaks in ' + (9 - g.rooms.length) + ' rooms left', 'F1: the fork does not count in the leaks');
      assert.equal(await p.textContent('#fh-phase'), 'Pick a door');
      const ans = await p.evaluate(() => { const v2 = FumeRules.view(FH._g(), 0); return { d: FumeRules.solve(v2.fork.clue, v2.hist), fumes: 'fumes' in v2.fork || 'fdoor' in v2 }; });
      assert.deepEqual(ans, { d: g.fdoor, fumes: false }, 'F2 + F6: the clue decides from the public history; the view has no fumes door');
      const clue = await p.$eval('#fh-cluetxt', (e) => [e.textContent, e.title]);
      assert.ok((f.clue.kind === 'signs' ? clue[0] === 'Exactly one sign tells the truth.' : /^Fumes are behind (Left|Right) if .+ — otherwise (Left|Right)\.$/.test(clue[0])) && H.TH.test(clue[1]) && H.KO.test(clue[1]), 'F3: the clue card in English, Thai + Korean on hover ' + clue[0]);
      if (f.clue.kind === 'signs') assert.match(await p.$$eval('.fh-signs > span', (x) => x.map((e) => e.textContent).join(' | ')), /^🚪 Left: “.+” \| 🚪 Right: “.+”$/, 'F3: each door has a sign');
      if (me) {
        assert.equal(await p.$eval('#fh-sec', (e) => e.textContent), out ? '⏱ 0:04' : '⏱ 0:15', 'user POV 1: ⏱ 15 s');
        {
          const a = await p.$eval('#fhModal .modal-content', (c) => c.innerHTML);
          const b = await p.evaluate(() => { const g2 = FH._g(); g2.fdoor = 1 - g2.fdoor; FH.K.render(); const o = document.querySelector('#fhModal .modal-content').innerHTML; g2.fdoor = 1 - g2.fdoor; FH.K.render(); return o; });
          assert.equal(b, a, 'F6: "never which door has fumes until the reveal" — the screen is the same either way');
        }
        assert.ok(await big('#fh-dleft, #fh-dright'), 'user POV 1 + rule 18: 🚪 Left / 🚪 Right ≥ 44 px');
        assert.ok(await p.$$eval('#fh-dleft, #fh-dright', (b) => b.every((x) => /[฀-๿]/.test(x.title) && /[가-힯]/.test(x.title))), 'rule 17: Thai + Korean in title');
        assert.deepEqual(await p.$$eval('#fh-dleft, #fh-dright', (b) => b.map((x) => x.textContent)), ['🚪Leftpick in secret', '🚪Rightpick in secret'], 'user POV 1: two doors 🚪 Left and 🚪 Right; masks are not offered');
        assert.equal(await p.$('#fh-mask'), null, 'user POV 2: masks are not offered at a fork');
        if (forkN === 1) { await grab(); await shot('fume-fork'); await H.fit(t, { key: 'fh', cut: '#fh-dleft, #fh-dright, .fh-picks button small, .fh-top h3, #fh-title, .fh-signs > span, .fh-seat .rs, .fh-seat .sm' }); }
      } else assert.equal(await p.textContent('#fh-msg'), '🏥 In the clinic · watching the others', 'rule 7: no door from the clinic');
      const before = { sm: g.samples.slice(), lu: g.lungs.slice() }, pickK = me ? (forkN === 1 ? ['left', 'right'][1 - ans.d] : ['left', 'right'][ans.d]) : null;
      if (pickK) { await p.click('#fh-d' + pickK); assert.match(await p.textContent('#fh-msg'), /^You chose 🚪 (Left|Right) · waiting…$/); }
      await until(() => FH._ui().phase === 'freveal');
      g = await G(); const fr = g.forks[g.forks.length - 1];
      assert.equal(await p.textContent('#fh-phase'), 'Fork reveal');
      assert.match(await p.textContent('#fh-fdoor'), new RegExp('^☣ Fumes behind 🚪 ' + (fr.fumes ? 'Right' : 'Left')), 'user POV 3: which door had fumes');
      assert.match(await p.textContent('#fh-fpicks'), /^🚪 Left: .* · 🚪 Right: /, 'user POV 3: everyone\'s door');
      if (me) {
        const code = g.res[0][g.res[0].length - 1];
        if (forkN === 1) { sawRight = true; assert.deepEqual([code, g.samples[0]], ['dr', before.sm[0] + 3], 'F4: right door = +3 🧪 · F5 res dr'); assert.match(await p.textContent('#fh-fright'), /^🧪 \+3 each: .*You/, 'user POV 3: 🧪 +3 for the right one'); }
        else {
          sawWrong = true;
          assert.deepEqual([code, g.samples[0]], ['dw', Math.max(0, before.sm[0] - 3)], 'F4: wrong door = −3 🧪 (never below 0) · F5 res dw');
          assert.match(await p.textContent('#fh-fwrong'), /^🧪 −3: .*You/, 'user POV 3: 🧪 −3 for the wrong door');
        }
      }
      assert.deepEqual(g.lungs, before.lu, 'F4: no 🫁 is lost at a fork');
      if (out) {   // F4: "out of time counts as the wrong door" — the 🤖 that did not pick
        const late = fr.auto;
        assert.ok(late.length > 0 && late.every((s) => g.res[s][g.res[s].length - 1] === 'dt' && g.samples[s] === Math.max(0, before.sm[s] - 3)), 'F4: out of time = the wrong door, −3 🧪 · F5 res dt');
        assert.match(await p.textContent('#fh-fpicks'), /⏱💥 out of time = the wrong door: /, 'user POV 3: out of time shown ⏱💥');
        sawForkOut = true;
        await p.evaluate(() => { FH._sec({ fork: 15 }); FH.K._clock(999, 1e7); FH.K._bots(20, 60); });
      }
      if (forkN === 1) { await grab(); await shot('fume-fork-reveal'); await H.fit(t, { key: 'fh', cut: '.fh-top h3, #fh-title, #fh-next, .fh-seat .rs, .fh-seat .sm' }); }
      assert.equal(await p.textContent('#fh-next'), fr.end ? '▸ See the result' : '▸ Next room');
      await p.click('#fh-next');
      continue;
    }
    if (u === 'pick') {
      g = await G();
      const room = g.room, leak = g.leak[room - 1];
      assert.equal(g.state[g.scout], 'in', 'rule 7: a clinic seat is never Scout (room ' + room + ')');
      assert.equal(await p.textContent('#fh-title'), 'Room ' + room + ' of 9');
      if (g.state[0] !== 'in') { assert.equal(await p.textContent('#fh-msg'), '🏥 In the clinic · watching the others', 'rule 7: no picks from the clinic'); await toReveal(); }
      else if (room === timeoutRoom) await toReveal();   // rule 5: I pick nothing
      else if (g.phase === 'scout' && g.scout === 0) {
        sawMeScout = true;
        assert.equal(await p.textContent('#fh-msg'), 'You are the 🧭 Scout · everyone sees your choice', 'rule 4: the Scout picks first, in public');
        assert.equal(await p.$eval('#fh-sec', (e) => e.textContent), '⏱ 0:12', 'rule 5: ⏱ 12 s');
        const mine = await p.evaluate(() => FumeRules.view(FH._g(), 0).strip);
        assert.match(await p.textContent('#fh-strip'), mine ? /^Your strip: 🟣 fumes/ : /^Your strip: 🟢 clean/, 'rule 3 + user POV 4: the Scout sees its own strip');
        const k = mine && g.filters[0] > 0 ? 'mask' : 'none';
        await p.click('#fh-' + k);
        await until(() => FH._g().phase !== 'scout');
        if (await ph() === 'pick') assert.equal(await p.textContent('#fh-scout'), '🧭 You: ' + (k === 'mask' ? '😷 Mask' : '🙂 No mask'), 'rule 4: my Scout pick is shown to all');
        await toReveal();
      } else {
        if (g.phase === 'scout') {
          sawBotScout = true;
          assert.match(await p.textContent('#fh-scout'), /^🧭 \S+ is the Scout · choosing first…$/, 'user POV 4: the 🧭 Scout is marked');
          assert.equal(await p.textContent('#fh-msg'), 'Wait for the 🧭 Scout', 'rule 4: the Scout first');
          assert.ok(await p.$$eval('#fh-mask, #fh-none', (b) => b.every((x) => x.disabled)), 'rule 4: my buttons wait for the Scout');
          await until(() => FH._g().phase !== 'scout');
        }
        await botsIn();
        g = await G();
        const v = await p.evaluate(() => FumeRules.view(FH._g(), 0));
        assert.equal(v.mine, g.own[0], 'rule 3: view(g, 0) carries my own strip');
        assert.match(await p.textContent('#fh-strip'), v.mine ? /^Your strip: 🟣 fumes\s*right 7 times in 10$/ : /^Your strip: 🟢 clean\s*right 7 times in 10$/, 'user POV 4: my private strip, "right 7 times in 10"');
        sawStrip = true;
        assert.match(await p.textContent('#fh-scout'), /^🧭 \S+: (😷 Mask|🙂 No mask)$/, 'rule 4: the Scout\'s pick is public');
        const st = await p.$$eval('#fh-seats .fh-seat .st', (x) => x.map((e) => e.textContent));
        assert.ok(st.every((x, s) => s === g.scout || s === 0 || g.state[s] !== 'in' || x === '✅'), 'rule 12: the others show ✅ only, never their pick ' + st);
        if (!sawSame) { await same('rules 4 + 12: other strips, secret picks and the closed rooms change under the choose screen — not one character changes'); sawSame = true; await grab(); await shot('fume-choose'); }
        const k = leak && g.filters[0] > 0 ? 'mask' : 'none';
        await p.click('#fh-' + k);
        await toReveal();
      }
    }
    if (await ph() === 'end') break;
    // the reveal (user POV 5)
    g = await G(); reveals++;
    const r = g.last;
    assert.equal(await p.textContent('#fh-phase'), 'Room reveal');
    assert.equal(await p.textContent('#fh-rdoor'), 'Room ' + r.room + ': ' + (r.leak ? '☣ Fumes!' : '🟢 Clean'), 'user POV 5: the door opens 🟢 Clean / ☣ Fumes');
    assert.equal(await p.$eval('#fh-door' + r.room, (e) => e.className.replace(' wl', '')), r.leak ? 'f' : 'c', 'user POV 3: the opened door shows 🟢 / ☣');
    const leaksSeen = g.rooms.filter((x) => x.leak).length;
    assert.equal(await p.textContent('#fh-left'), '☣ ' + (4 - leaksSeen) + ' leaks in ' + (9 - g.rooms.length) + ' rooms left', 'what usually lies: leaks left drops only on an opened ☣ room');
    await signs(g, 'rule 2b: the signs of the wings reached so far (room 4 shows B and C)');
    assert.equal(r.bonus, r.scoutPick === 'none' && !r.leak && !r.auto.includes(r.scout) ? 3 : 0, 'rule 6: the Scout bonus — +3 🧪 only to a Scout who chose 🙂 in a 🟢 room');
    if (r.bonus) { sawBonus = true; assert.match(await p.textContent('#fh-rshare'), / · 🧭 \+3 /, 'user POV 5: 🧭 +3 for a bare Scout'); }
    assert.equal(await p.$('#fh-strip'), null, 'rule 4: no strip on the reveal — never shown, not even after');
    const pk = await p.textContent('#fh-rpicks');
    assert.ok(/^😷 .* · 🙂 /.test(pk), 'rule 11: everyone\'s pick in the opened room');
    if (r.leak) {
      assert.deepEqual(r.hit, r.picks.map((k, s) => (k === 'none' ? s : -1)).filter((s) => s >= 0), 'rule 6: ☣ costs every 🙂 seat 1 🫁');
      if (r.hit.includes(0)) { sawHit = true; assert.match(await p.textContent('#fh-rhit'), /^🫁 −1: .*You/, 'user POV 5: who lost a 🫁'); }
    } else if (r.share) {
      assert.equal(r.share, Math.floor(12 / r.bare.length), 'rule 6: a clean room splits 12 🧪 among the 🙂 seats');
      if (r.bare.includes(0)) sawShare = true;
      assert.match(await p.textContent('#fh-rshare'), new RegExp('^🧪 \\+' + r.share + ' each: '), 'user POV 5: 🧪 +n each');
    }
    if (r.picks[0] === 'mask') { sawMask = true; assert.ok(r.masked.includes(0), 'rule 6: 😷 spends a 🧯'); }
    if (r.clinic.length) { sawClinic = true; assert.match(await p.textContent('#fh-rclinic'), /^🏥 .* sent to the clinic$/, 'rule 7: who went to the clinic'); await grab(); await shot('fume-clinic'); }
    if (r.room === timeoutRoom) {
      sawTimeout = true;
      assert.equal(r.picks[0], 'none', 'rule 5: out of time = 🙂 No mask');
      assert.ok(!r.masked.includes(0), 'rule 5: the clock never spends a 🧯');
      if (r.scout !== 0) assert.match(pk, /out of time = 🙂: .*You/, 'user POV 5: the timeout shows');
      await p.evaluate(() => { FH._sec({ room: 12 }); FH.K._clock(999, 1e7); });
    }
    if (reveals === 1) {
      await same('rules 4 + 12: the reveal is drawn from the opened room only');
      timeoutRoom = r.room + 1;
      await p.evaluate(() => { FH._sec({ room: 1 }); FH.K._clock(1, 300); });
      await p.click('#fh-tlog'); assert.equal(await p.$$eval('#fh-log tbody tr', (x) => x.length), 4, 'Room log: one row a seat'); await grab(); await shot('fume-log'); await p.click('#fh-back');
      await H.fit(t, { key: 'fh', cut: '.fh-doors > div, .fh-seat .rs, .fh-seat .sm, .fh-tabs button, .fh-top h3, #fh-next' });
    }
    // rule 7: the next room leaks → a 🤖 seat with 🫁 1 and 🧯 0 goes bare and is sent to the clinic
    if (!forced && !r.end && g.leak[r.room] && reveals >= 2) {
      const b = [1, 2, 3].find((s) => g.state[s] === 'in');
      if (b) { forced = true; await p.evaluate((s) => { const g2 = FH._g(); g2.lungs[s] = 1; g2.filters[s] = 0; FH.K.render(); }, b); }
    }
    if (reveals === 3) { await grab(); await shot('fume-reveal'); }
    assert.ok(await p.isVisible('#fh-next'), 'user POV 5: the reveal waits for ▸ Next with bots');
    assert.equal(await p.textContent('#fh-next'), r.end ? '▸ See the result' : r.fork ? '▸ To the fork' : '▸ Next room', 'F1: a room before a fork leads to it');
    if (r.fork && forkN === 1) await p.evaluate(() => { FH._sec({ fork: 4 }); FH.K._clock(999, 1200); FH.K._bots(60000, 60001); });   // the 2nd fork: the 🤖 let the clock run out
    else await slowScout();
    await p.click('#fh-next');
  }
  assert.ok(sawRight && sawWrong && sawForkOut, 'F4: the run passed the forks as a right pick, a wrong pick and out of time (' + [forkN, sawRight, sawWrong, sawForkOut] + ')');
  assert.ok(sawTimeout && sawMeScout && sawBotScout && sawMask && sawShare && sawClinic && sawStrip && sawSame, 'the run covered timeout · me as Scout · a bot Scout · 😷 · a 🧪 share · 🏥 · my strip · hidden info (' + [sawTimeout, sawMeScout, sawBotScout, sawMask, sawShare, sawClinic, sawStrip, sawSame] + ')');
  const cues = await p.evaluate(() => window.__cues.slice());
  assert.ok(cues.every(([phase, k]) => phase === 'end' || ['tap', 'lock', 'reveal', 'fumes', 'clean', 'clinic', 'tick', 'no'].includes(k)), 'no win / lose sound during play ' + JSON.stringify(cues));

  // ---- the result (rules 8–10, user POV 6) ------------------------------------------------------------------------------------------
  assert.equal(await ph(), 'end');
  g = await G();
  const v = await p.evaluate(() => FumeRules.view(FH._g(), 0)), pl = v.over.places;
  assert.ok(g.rooms.length === 9 || g.state.filter((x) => x === 'in').length <= 1, 'rule 8: the run ends after room 9 or at ≤ 1 seat in');
  const line = g.res[0].map((c) => c[0] === 'd' ? { dr: '🚪🧪', dw: '🚪💥', dt: '🚪⏱💥' }[c] : (c[0] === 'f' ? '☣' : '🟢') + (c[1] === 'm' ? '😷' : '🙂') + (c === 'fn' ? '💥' : '')).join(' ');
  assert.equal(await p.textContent('#fh-line'), line, 'user POV 6: the per-room line (🟢🙂 ☣😷 ☣🙂💥 …) + F5 the forks (🚪🧪 🚪💥 🚪⏱💥)');
  if (g.state[0] === 'in') assert.equal(await p.textContent('#fh-score'), '🧪 ' + g.samples[0] + ' samples · 🫁 ' + g.lungs[0] + ' · 🧯 ' + g.filters[0], 'user POV 6: my 🧪 🫁 🧯');
  const rows = await p.$$eval('#fh-places tbody tr', (tr) => tr.map((x) => [...x.children].map((c) => c.textContent)));
  assert.equal(rows.length, 4, 'rule 9: the places of the whole table');
  assert.ok(rows.every((r2, i) => i === 0 || +r2[0] >= +rows[i - 1][0]), 'rule 9: best first');
  const meRow = rows.find((r2) => r2[1] === 'You');
  assert.deepEqual([+meRow[0], +meRow[2], +meRow[3], +meRow[4]], [pl[0], g.samples[0], g.lungs[0], g.filters[0]], 'rule 9: my place, 🧪 🫁 🧯');
  assert.ok(rows.some((r2) => /^🏥\d$/.test(r2[5])), 'rule 9: the clinic seat ranks with the room it reached');
  assert.match(await p.textContent('#fh-final'), pl[0] === 1 ? /^(🏆 You win|🤝 You share 1st)/ : /^You \d(st|nd|rd|th)/, 'user POV 6: podium / place');
  await H.endRow(t, { key: 'fh' });
  assert.equal(await p.textContent('#fh-games'), '⬅ Lobby', 'user POV 6: ⬅ Lobby · ↻ Play again');
  assert.equal(await p.$$eval('#fhModal [data-gtop-end="fume"] .gtop-r', (r2) => r2.length), 5, 'user POV 6: 🏆 All time Top 5');
  await grab(); await shot('fume-end');
  await H.fit(t, { key: 'fh', cut: '.fh-top h3, #fh-final, .fh-tbl td.nm' });
  const play = await t.lastPlay();
  assert.deepEqual([play.g, play.mode, play.n, play.win, play.score], ['fume', '4p-l2', g.rooms.length, pl[0] === 1 ? 'w' : 'l', String(g.state[0] === 'in' || (g.state.every((x) => x === 'clinic') && pl[0] === 1) ? g.samples[0] : 0)], "rule 10: game_plays: game 'fume', mode '<n>p-l<lv>', rounds = rooms played, score = my 🧪 (0 from the clinic), win w | l");
  assert.deepEqual(play.res, g.res[0], "rule 10: res = one code per room I walked ('cm' 'cn' 'fm' 'fn') + F5: one per fork ('dr' 'dw' 'dt')");
  assert.ok(['dr', 'dw'].every((c) => play.res.includes(c)), "F5: game_plays res carries the fork codes 'dr' / 'dw'");
  assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem('fhStats'))['4p-l2'].n === 1), '🏆 won X of Y at this table (fhStats)');

  // ---- rule 18: 320 / 360 px, 3–6 seats, the 9 doors on one row ---------------------------------------------------------------------
  for (const n of [3, 4, 5, 6, 9]) {
    await p.evaluate((k) => { FH.K.set('n', k); FH.K._clock(999, 1e7); FH.K._bots(60000, 60001); FH.K.start(5); }, n);
    for (const [w, hh] of [[320, 568], [360, 640]]) {
      await p.setViewportSize({ width: w, height: hh });
      const sr = await seatRows();
      assert.ok(sr.n === n && sr.rows <= 2, 'rule 18: ' + n + ' seats fit at ' + w + ' px ' + JSON.stringify(sr));
      assert.equal(await doorRow(), 1, 'rule 18: the 9 doors on one row at ' + w + ' px');
      assert.ok(await big('#fh-mask, #fh-none, #fh-tlog, #fh-trules'), 'rule 18: buttons ≥ 44 px tall at ' + w + ' px');
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await H.fit(t, { key: 'fh', cut: '.fh-doors > div, .fh-seat .rs, .fh-seat .sm, .fh-picks button small, .fh-tabs button, .fh-top h3, #fh-strip' });
    if (n === 6) { await grab(); await shot('fume-6seats'); }
  }
  // rule 18: the 6-seat end screen fits 320 px too
  await p.evaluate(() => { const g2 = FH._g(); FH.K.stop(); while (g2.phase !== 'over') { if (g2.phase === 'scout') FumeRules.scout(g2, 'none'); if (g2.phase === 'choose' || g2.phase === 'fork') FumeRules.settle(g2); FumeRules.next(g2); } FH._ui().phase = 'end'; FH.K.render(); });
  await H.fit(t, { key: 'fh', cut: '.fh-top h3, #fh-final, .fh-tbl td.nm' });
  assert.equal(await p.$$eval('#fh-nobody', (x) => x.length), (await p.evaluate(() => FH._g().state.every((x) => x === 'clinic'))) ? 1 : 0, 'rule 9b: the line only when nobody is left');
  // rule 9b: nobody left → the end card says so
  await p.evaluate(() => { const g2 = FH._g(); g2.state = g2.state.map(() => 'clinic'); g2.lungs = g2.lungs.map(() => 0); FH.K.render(); });
  assert.equal(await p.textContent('#fh-nobody'), '🏥 Nobody left · the last ones standing win by 🧪', 'rule 9b: the end card says 🏥 Nobody left · the last ones standing win by 🧪');
  await H.fit(t, { key: 'fh', cut: '.fh-top h3, #fh-final, .fh-tbl td.nm' });
  await grab(); await shot('fume-nobody');

  // ---- V101.538 🇹🇭 Thai through the site's language switch (lang-toggle.js toggleLang → body.lang-th-on, kept as uiLangTH) -------------
  const setTh = async (on) => {
    await p.evaluate((o) => { localStorage.setItem('uiLangKR', '0'); document.body.classList.remove('lang-kr-on'); if (document.body.classList.contains('lang-th-on') !== o) toggleLang('th'); }, on);
    assert.equal(await p.evaluate(() => [document.body.classList.contains('lang-th-on'), localStorage.getItem('uiLangTH')].join()), on ? 'true,1' : 'false,0', 'the site switch is ' + (on ? 'TH' : 'EN'));
  };
  await setTh(true);   // the open popup redraws on 'lang-changed'
  assert.equal(await p.textContent('#fh-nobody'), '🏥 ไม่เหลือใครแล้ว · คนที่อยู่ได้นานที่สุดชนะด้วย 🧪', 'V101.538: the end card in Thai');
  assert.match(await p.textContent('#fh-final'), /^(🏆 คุณชนะ|🤝 คุณได้ที่ 1 ร่วม|คุณได้ที่ \d)/, 'V101.538: my place in Thai');
  assert.deepEqual(await p.$$eval('#fh-games, #fh-again', (b) => b.map((x) => x.textContent)), ['⬅ หน้าเริ่ม', '↻ เล่นอีกครั้ง'], 'V101.538: the end row in Thai');
  { const sl = await sndLabels();
    assert.deepEqual(sl.map((x) => [x.cap, x.shown]), [['เพลง', '"เพลง"'], ['เสียงทั้งหมด', '"เสียงทั้งหมด"']], 'V101.538: 🎵 "เพลง" · 🔊 "เสียงทั้งหมด" in Thai');
    assert.ok(sl[0].aria !== sl[1].aria && sl.every((x) => H.TH.test(x.aria) && H.TH.test(x.tip.split('\n')[0])), 'V101.538: distinct Thai aria-labels, Thai first in the hover'); }
  await grab();
  await p.evaluate(() => FH.K.lobby());
  assert.deepEqual(await p.$$eval('#fh-rules, #fh-start', (b) => b.map((x) => x.textContent)), ['📄 กติกา', '▸ เริ่ม'], 'V101.538: the lobby buttons in Thai');
  assert.equal(await p.textContent('#fh-clock'), '⏱ ห้องละ 12 วินาที · หมดเวลา = 🙂 ไม่ใส่หน้ากาก · 9 ห้อง · ราว 3–4 นาที', 'V101.538: the clock note in Thai');
  assert.ok(H.TH.test(await p.$eval('#fh-rule1', (e) => e.innerText)) && !/[a-z]{3}/i.test(await p.$eval('#fh-rule1', (e) => e.innerText)), 'V101.538: the rule in 2 lines, Thai only');
  assert.deepEqual(await p.$$eval('#fhModal .fh-lab', (x) => x.map((e) => e.textContent)), ['จำนวนผู้เล่น', 'บอท'], 'V101.538: the lobby labels in Thai');
  assert.equal(await p.$eval('#fh-n4 small', (e) => e.textContent), 'คุณ + 3 🤖');
  await grab(); await shot('fume-th-lobby');
  await H.fit(t, { key: 'fh', cut: '.fh-pick button, .fh-top h3, #fh-start, #fh-clock' });
  { // V101.538 🎙️: in Thai mode 🔈 Listen reads all 7 lines (t7 = Kore, Thai)
    await p.click('#fh-help'); const n0 = (await t.played()).length;
    await p.click('#fh-voice'); for (let i = 0; i < 7; i++) await t.endClip();
    const pl = (await t.played()).slice(n0).filter((x) => x.startsWith('fume-voice/t'));
    assert.deepEqual(pl, [1, 2, 3, 4, 5, 6, 7].map((i) => 'fume-voice/t' + i + '.mp3'), 'V101.538: Thai mode reads t1–t7');
    assert.equal(await p.textContent('#fh-voice'), '🔈 Listen'); await p.click('#fh-tnext'); await p.evaluate(() => FH.K.lobby()); }
  await p.click('#fh-rules');
  assert.ok(await p.$$eval('#fh-rulelist li', (l) => l.length === 7 && l.every((x) => /[฀-๿]/.test(x.querySelector('b').textContent) && !/[฀-๿]/.test(x.querySelector('small').textContent))), 'V101.538: 📄 กติกา shows Thai first, English under');
  assert.equal(await p.textContent('#fhModal .fh-top h3'), '📄 กติกา');
  await grab(); await shot('fume-th-rules');
  await p.click('#fh-rback');
  await p.evaluate(() => { FH.K.set('n', 4); FH.K._clock(999, 1e7); FH.K._bots(60000, 60001); FH.K.start(4242); });
  assert.equal(await p.textContent('#fh-title'), 'ห้อง 1 จาก 9', 'V101.538: the hall in Thai');
  assert.equal(await p.textContent('#fh-left'), '☣ เหลือห้องรั่ว 4 ใน 9 ห้อง');
  assert.match(await p.textContent('#fh-in'), /^ยังอยู่ 4 คน$/);
  assert.equal(await p.$eval('#fh-seat0 .nm', (e) => e.textContent), 'คุณ', 'V101.538: my seat says คุณ');
  assert.deepEqual(await p.$$eval('#fh-mask, #fh-none', (b) => b.map((x) => x.childNodes[1].textContent)), ['ใส่หน้ากาก', 'ไม่ใส่หน้ากาก'], 'V101.538: the pick buttons in Thai');
  assert.deepEqual(await p.$$eval('#fh-tlog, #fh-trules', (b) => b.map((x) => x.textContent)), ['บันทึกห้อง', '📄 กติกา']);
  assert.match(await p.textContent('#fh-strip'), /^แถบตรวจของคุณ: (🟣 มีแก๊ส|🟢 ไม่มีแก๊ส)\s*ถูก 7 ใน 10 ครั้ง$/, 'V101.538: my strip in Thai');
  assert.match(await p.textContent('#fh-scout'), /^🧭 .*(หัวหน้าสำรวจ · กำลังเลือกก่อน…|: (😷 ใส่หน้ากาก|🙂 ไม่ใส่หน้ากาก))$/, 'V101.538: the Scout line in Thai');
  await grab(); await shot('fume-th-play');
  await H.fit(t, { key: 'fh', cut: '.fh-doors > div, .fh-seat .rs, .fh-seat .sm, .fh-picks button small, .fh-tabs button, .fh-top h3, #fh-strip' });
  await p.evaluate(() => { const g2 = FH._g(); FH.K.stop(); if (g2.phase === 'scout') FumeRules.scout(g2, 'none'); FumeRules.settle(g2); FH._ui().phase = 'reveal'; FH.K.render(); });
  assert.match(await p.textContent('#fh-rdoor'), /^ห้อง 1: (☣ มีแก๊ส!|🟢 ไม่รั่ว)$/, 'V101.538: the reveal in Thai');
  assert.equal(await p.textContent('#fh-next'), '▸ ห้องถัดไป');
  assert.equal(await p.textContent('#fh-phase'), 'เปิดห้อง');
  await p.click('#fh-tlog'); assert.deepEqual(await p.$$eval('#fh-log th', (x) => x.map((e) => e.textContent)), ['ผู้เล่น', 'ห้อง', '🧪'], 'V101.538: the room log in Thai'); await grab(); await p.click('#fh-back');
  await grab(); await shot('fume-th-reveal');
  await setTh(false);   // back to English: nothing else changed
  assert.equal(await p.textContent('#fh-phase'), 'Room reveal', 'V101.538: English again once the switch is off');
  assert.equal(await p.textContent('#fh-next'), '▸ Next room');
  assert.deepEqual((await sndLabels()).map((x) => x.cap), ['Music', 'All sound']);
  // the 🚪 fork in Thai: the clue card, the doors and the fork reveal
  await setTh(true);
  await p.evaluate(() => { const g2 = FH._g(); while (g2.phase !== 'fork' && g2.phase !== 'over') { if (g2.phase === 'scout') FumeRules.scout(g2, 'none'); if (g2.phase === 'choose') FumeRules.settle(g2); if (g2.phase !== 'fork') FumeRules.next(g2); } FH._ui().phase = 'fork'; FH.K.render(); });
  assert.equal(await p.textContent('#fh-title'), '🚪 ทางแยก · ปีก A', 'V101.538: the fork in Thai');
  assert.ok(H.TH.test(await p.textContent('#fh-cluetxt')) && /[a-z]/i.test(await p.$eval('#fh-cluetxt', (e) => e.title)), 'V101.538: the clue in Thai, English on hover');
  if (await p.$('#fh-dleft')) assert.deepEqual(await p.$$eval('#fh-dleft, #fh-dright', (b) => b.map((x) => x.textContent)), ['🚪ประตูซ้ายเลือกแบบลับ', '🚪ประตูขวาเลือกแบบลับ'], 'V101.538: the doors in Thai');
  // V101.538 (owner: "Left / Right confused me"): in Thai the fork says what it is, the clue as plain if → then from the real rule data, and what each door costs / gives (fume-rules COST / GAIN)
  assert.equal(await p.textContent('#fh-fhead'), 'ทางแยก: เลือกประตูซ้ายหรือขวา ประตูหนึ่งมีแก๊ส', 'V101.538: the Thai fork heading');
  const fx = await p.evaluate(() => ({ c: FH._g().fork.clue, cost: FumeRules.COST, gain: FumeRules.GAIN }));
  const side = ['ซ้าย', 'ขวา'], fact = (f) => f.t === 'leak' ? 'ห้อง ' + f.room + (f.no ? ' ไม่รั่ว' : ' รั่ว') : 'ห้อง ' + f.room + ' มีคนไม่ใส่หน้ากาก 🙂 ตั้งแต่ ' + f.k + ' คน';
  const wantClue = fx.c.kind === 'signs' ? 'ป้ายสองอันนี้พูดจริงแค่อันเดียว หาอันที่จริงแล้วจะรู้ว่าแก๊สอยู่ประตูไหน' : 'ถ้า' + fact(fx.c.fact) + ' แก๊สอยู่ประตู' + side[fx.c.door] + ' ไม่งั้นอยู่ประตู' + side[1 - fx.c.door];
  assert.equal(await p.textContent('#fh-cluetxt'), wantClue, 'V101.538: the Thai clue is cause → effect, built from the real clue');
  assert.ok(fx.cost === 3 && fx.gain === 3, 'fume-rules: the fork costs / gives 🧪 3');
  assert.equal(await p.textContent('#fh-fwhat'), 'เข้าประตูที่มีแก๊ส เสีย 🧪 ' + fx.cost + ' · เข้าประตูที่ไม่มีแก๊ส ได้ 🧪 ' + fx.gain, 'V101.538: the Thai fork outcome line uses the fume-rules numbers');
  await grab(); await shot('fume-th-fork');
  await H.fit(t, { key: 'fh', cut: '#fh-dleft, #fh-dright, .fh-picks button small, .fh-top h3, #fh-title, .fh-signs > span, .fh-seat .rs, .fh-seat .sm' });
  await p.evaluate(() => { FumeRules.settle(FH._g()); FH._ui().phase = 'freveal'; FH.K.render(); });
  assert.match(await p.textContent('#fh-fdoor'), /^☣ แก๊สอยู่หลัง 🚪 ประตู(ซ้าย|ขวา)/, 'V101.538: the fork reveal in Thai');
  assert.match(await p.textContent('#fh-fpicks'), /^🚪 ซ้าย: .* · 🚪 ขวา: /);
  await grab();
  await setTh(false);
  assert.equal(await p.textContent('#fh-phase'), 'Fork reveal');
  assert.equal(await p.$('#fh-fhead'), null, 'V101.538: the Thai fork heading is Thai-only (English unchanged)');

  // 7–9 seats: every bot has its own name and face, at a play table and in 👀 Watch
  for (const watch of [false, true]) {
    await p.evaluate((w) => { FH.K.lobby(); FH.K.set('n', 9); if (w) { FH._ms({ beat: 60000 }); FH.watch(); } else FH.K.start(5); }, watch);
    const st9 = await p.$$eval('#fh-seats .fh-seat', (x) => x.filter((e) => !e.classList.contains('me')).map((e) => [e.querySelector('.nm').textContent, (e.querySelector('.pxa svg') || {}).outerHTML || '']));
    assert.deepEqual([st9.length, new Set(st9.map((x) => x[0])).size, new Set(st9.map((x) => x[1]).filter(Boolean)).size], Array(3).fill(watch ? 9 : 8), (watch ? 'watch, ' : '') + '9 seats: every bot has its own name and face');
  }
  // 👀 Watch bots (docs/features/fume-watch.md W1–W9)
  await p.evaluate(() => FH.K.lobby());
  assert.match(await p.textContent('#fh-watch'), /^👀 Watch bots/, 'W1: the lobby has 👀 Watch bots');
  const stats0 = await p.evaluate(() => localStorage.getItem('fhStats')), logs0 = (await t.logs()).length;
  await p.evaluate(() => { FH._ms({ beat: 60000 }); FH.K.set('n', 6); });
  await p.click('#fh-watch');
  assert.ok(await p.evaluate(() => !!FH._w()), 'W1: 👀 starts a watch run');
  assert.deepEqual(await p.$$eval('.fh-seat .nm', (x) => x.map((e) => e.textContent)), ['Fox', 'Owl', 'Cat', 'Bear', 'Duck', 'Yak'], 'W1: every seat is a bot');
  assert.equal(await p.$$eval('.fh-seat.me', (x) => x.length), 0, 'W1: no "me" seat');
  assert.ok(await big('#fh-wctl button'), 'W5: the watch controls are ≥ 44 px');
  assert.equal(await p.$('#fh-next'), null, 'W5: no ▸ Next tap needed'); assert.equal(await p.$('#fh-dleft'), null);
  const say = () => p.textContent('#fh-wsay'), wn = () => p.click('#fh-wnext');
  const wclips = async (from) => (await t.played()).slice(from).filter((x) => x.startsWith('fume-voice/w/'));
  await p.evaluate(() => localStorage.setItem('fhSound', 'on')); const pl0 = (await t.played()).length;
  assert.match(await say(), /^Room 1 of 9 · .* is the 🧭 Scout/, 'W3: beat 1 — the room and the Scout');
  await wn(); assert.match(await say(), /’s strip says (🟣 fumes|🟢 clean) → /, 'W3/W4: beat 2 — the Scout’s strip and pick');
  { const g2 = await G(); assert.equal(g2.phase, 'choose'); assert.ok((await say()).startsWith(g2.players[g2.scout].name), 'W2: the line tells the engine’s Scout'); }
  await wn(); assert.match(await say(), /^The others read their strips and pick in secret: /, 'W3: beat 3 — the others');
  await wn(); { const g2 = await G(), r = g2.last; assert.match(await say(), r.leak ? /^Room 1: ☣ Fumes!/ : /^Room 1: 🟢 Clean!/, 'W3/W7: beat 4 — the reveal from the engine'); }
  await wn(); assert.match(await say(), /^Room 2 of 9/, 'W3: the next room');
  assert.equal((await p.$$eval('#fh-wlog > div', (x) => x.length)), 2, 'W6: the 2 lines before stay under it');
  assert.deepEqual(await wclips(pl0), [], 'V101.538 🎙️: no narrator clip in English mode (subtitles only)');
  await setTh(true);   // W6: the switch redraws every line
  assert.match(await say(), /^ห้อง 2 จาก 9 · .* เป็น 🧭 หัวหน้าสำรวจ/, 'W6: the line in Thai');
  assert.match(await p.textContent('#fh-wlog'), /ห้อง 1: /, 'W6: older lines in Thai too');
  assert.match(await p.textContent('#fh-wpause'), /หยุด/); assert.match(await p.textContent('#fh-wskip'), /ดูผล/);
  assert.ok(!/คุณ/.test(await p.textContent('#fhModal')), 'W1: no คุณ on a watch table');
  await grab(); await shot('fume-watch-th');
  await H.fit(t, { key: 'fh', cut: '.fh-top h3, #fh-title, .fh-seat .rs, .fh-seat .sm, .fh-wcap, #fh-wsay, .fh-wlog > div, #fh-wctl' });
  { // V101.538 🎙️: Thai mode plays the event's clip; one at a time, the newest waits; 🔊 off = silent
    const n1 = (await t.played()).length; await wn();
    const c1 = await wclips(n1); assert.equal(c1.length, 1, 'V101.538 🎙️: one Thai clip for the beat'); assert.match(c1[0], /^fume-voice\/w\/w0[2-3]\.mp3$/, 'the Scout clip (😷 w02 / 🙂 w03)');
    await wn(); assert.equal((await wclips(n1)).length, 1, 'the next clip waits while one plays');
    await t.endClip(); assert.deepEqual((await wclips(n1)).slice(1), ['fume-voice/w/w04.mp3'], '… and plays when it ends (the others pick: w04)');
    await t.endClip(); await p.click('#fh-snd'); const n2 = (await t.played()).length; await wn();
    assert.deepEqual(await wclips(n2), [], 'V101.538 🎙️: 🔇 = no clip'); await p.click('#fh-snd'); }
  // ⏸ holds the beats
  await p.evaluate(() => FH._ms({ beat: 80 })); await p.click('#fh-wpause');
  { const a = await say(); await p.waitForTimeout(400); assert.equal(await say(), a, 'W5: ⏸ holds the run'); assert.match(await p.textContent('#fh-wpause'), /เล่นต่อ/); }
  await wn(); assert.ok(await p.evaluate(() => FH._w().paused), 'W5: ⏭ steps while paused');
  // step to the fork
  for (let i = 0; i < 60 && (await G()).phase !== 'fork'; i++) await wn();
  assert.equal((await G()).phase, 'fork', 'W3: the run reaches a fork');
  assert.match(await say(), /^🚪 ทางแยก: เลือกประตูซ้ายหรือขวา ประตูหนึ่งมีแก๊ส · เข้าประตูที่มีแก๊ส เสีย 🧪 3 · เข้าประตูที่ไม่มีแก๊ส ได้ 🧪 3$/, 'W7: the fork line with the engine’s cost / gain');
  assert.match(await p.textContent('#fh-fhead'), /^ทางแยก/);
  await wn(); { const g2 = await G(), d = await p.evaluate(() => FumeRules.solve(FH._g().fork.clue, FH._g().rooms)); const s2 = await say(); assert.ok(s2.startsWith('คำใบ้: '), 'W3: the clue beat'); if (d != null) assert.ok(s2.endsWith('ประตู' + ['ขวา', 'ซ้าย'][d] + 'ปลอดภัย'), 'W3: the reasoning ends on the safe door from FumeRules.solve'); void g2; }
  await grab(); await shot('fume-watch-th-fork');
  await wn(); assert.match(await say(), /^เลือกประตูแบบลับ: /, 'W3: the doors beat');
  { const g2 = await G(); assert.ok(g2.state.every((x, s) => x !== 'in' || !!g2.dpick[s]), 'W2: every bot picked a door'); }
  await wn(); assert.match(await say(), /^☣ แก๊สอยู่หลังประตู(ซ้าย|ขวา)! /, 'W3: the fork reveal beat');
  await setTh(false);
  assert.match(await say(), /^☣ Fumes behind (Left|Right)! /, 'W6: back to English');
  { const n3 = (await t.played()).length; await wn(); await wn(); assert.deepEqual(await wclips(n3), [], 'V101.538 🎙️: English mode stays silent mid-run'); }
  await wn(); await grab(); await shot('fume-watch-en');
  // speed
  await p.click('#fh-wsp4'); assert.equal(await p.evaluate(() => [FH._w().speed, localStorage.getItem('fhWatchSpeed')].join()), '4,4', 'W5: 4x is kept (fhWatchSpeed)');
  await p.click('#fh-wsp1');
  // ⏩ to the result
  await p.click('#fh-wskip');
  assert.equal(await ph(), 'end', 'W5: ⏩ jumps to the result');
  { const g2 = await G(), w = g2.over.win; assert.match(await p.textContent('#fh-wwin'), w.length > 1 ? /^🤝 / : new RegExp('^🏆 ' + g2.players[w[0]].name + ' wins with 🧪 ' + g2.samples[w[0]]), 'W7: the winner from the engine'); }
  assert.equal(await p.textContent('#fh-again'), '▸ Play it yourself'); assert.match(await p.textContent('#fh-wagain'), /Watch again/);
  await grab();
  assert.equal(await p.evaluate(() => localStorage.getItem('fhStats')), stats0, 'W8: no 🏆 count from a watch run');
  assert.equal((await t.logs()).length, logs0, 'W8: no game_plays row from a watch run');
  // a whole run on the clock alone, 3 seats
  await p.evaluate(() => { FH._ms({ beat: 40 }); FH.K.set('n', 3); localStorage.setItem('fhWatchSpeed', '4'); }); await p.click('#fh-wagain');
  await until(() => FH._ui().phase === 'end', true);
  assert.equal((await G()).rooms.length >= 1 && (await ph()), 'end', 'W3: the beats alone play a run to the end');
  assert.equal((await t.logs()).length, logs0, 'W8: still nothing logged');
  await p.evaluate(() => { FH._ms({ beat: 2600 }); localStorage.setItem('fhWatchSpeed', '1'); FH.K.lobby(); });
  assert.deepEqual(pageErrors, [], 'no script error in watch mode');
  assert.deepEqual(pageErrors, [], 'no script error on any screen (EN or TH)');

  // rule 18: never "night" / "คืน", no pts / beri, no death words anywhere the player read
  assert.ok(words.length >= 8 && words.every((w) => !BAD.test(w)), 'rule 18: "game" and "room" — never "night" / "คืน", no pts / beri, "clinic" only — on any screen or hover');

  await p.click('#fh-close');
  assert.equal(await p.isVisible('#fhModal'), false); assert.equal((await t.music('fh')).on, false, '✕ stops the music');
  await t.done('fume-qa: OK — 🚪 forks (Fork · Wing A screen, clue card EN + TH/KR, Left / Right ≥ 44 px, ⏱ 15 s, 320 fit, right +3 🧪, wrong −3 🧪, out of time ⏱💥, no fumes door in view or on screen, rules line 7 with the voice kept to t1–t6); 18th tile (EN + TH + KR + 👥 🤖 3–6, menu + PC tile), 🔒 LV.6 after ⛵; one-page rules 6 lines + the 🚪 7th EN→TH; 🎵 🔊 ❓ ✕ + music hook; lobby 3·4·5·6 · 🥄 1–3 · 📄 Rules; a full 9-room run vs bots (me as 🧭 Scout and a 🤖 Scout, my own strip only, the screen unchanged when hidden strips / picks / rooms change, timeout → 🙂 without a 🧯, 😷 spends a 🧯, ☣ −1 🫁, 🧪 split, 🏥 clinic, leaks left on opened ☣ only, wing signs A at room 1 and B + C at room 4, 🧭 +3 for a bare Scout' + (sawBonus ? ' (seen)' : '') + ', ▸ Next reveals); places, the per-room line, Top 5, game_plays fume 4p-l2; 320/360 fit for 3–6 seats, 9 doors one row, ≥ 44 px; never "night"; 👀 Watch bots (6 bots, 4 beats a room + 4 a fork, EN/TH lines, ⏸ ⏭ 1x/2x/4x ⏩, nothing saved); V101.538 Thai text + 🎙️ Thai voice (t7, w01–w17; Thai mode only) + 🎵/🔊 captions + Thai fork heading / if→then clue / cost-gain');
})().catch((e) => { console.error(e); process.exit(1); });
