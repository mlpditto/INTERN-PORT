// 🔦 Half-Lit Room (docs/features/escape.md, stage 2: solo with 🤖 Pip) on the REAL index.html, a 390 × 844 phone (and 320 px), through
// the game kit harness (scripts/lib/game-kit-harness.cjs). Proves: the 13th tile (🔦 Half-Lit, after 🎲, Thai + Korean hover) and its
// 🔒 LV.9 sheet; the first open = the one-page ❓ tour, 5 lines (the doc's), silent until 🔈 Listen, then escape-voice/t1…t5 in order;
// the header (🔊 kept as escSound, ❓, ✕) and the music (escape-bgm.mp3, 0.25, 0.08 under a voice, 🔇, hidden page, ✕ stops it);
// the lobby (no seat pick, You + 🤖 Pip, Level 🥄 1–3 kept as escLevel, the room clock 10:00 · 4 / 12:00 · 5 / 14:00 · 5 locks with the
// hint / wrong costs, the 🏆 line of that level's board escape1–3); two seeded solo games that together open every template (T1–T7 + 🚪)
// through the UI: a Pip chip on every lock answers what EscapeGen.pip says over Pip's own share (🥄🥄 one card a tap, 🥄🥄🥄 only
// yes / no chips with a "…" think first, 🥄 Pip reads its whole half when a lock opens), the answer typed / tapped / built on the
// lock's own input, ▸ Try, the 🔑 line; a wrong answer = −0:30, ✗ 1 and a 3 s rest; 💡 = a ❗ confirm, −1:00, 2 a lock, 3 a game, grey
// under 1:00; ❓ stops the clock; the Switch Board lamps change only on ▸ Try; escaped = time used incl. penalties, the locks with
// their seconds / ✗ / 💡, 🏆 All time Top 5 of escape2, ⬅ Players · ↻ Play again; lights out at 0:00 shows only the answer of the lock
// in progress; game_plays rows (escape · solo-l<lv> · rounds = locks reached · score = seconds used · res L B F G S T O D + x h !);
// "🔓 escaped X of Y"; escLast moves the first lock; every panel fits 320 px; the 🏆 ranking (escape1–3, lowest first, one row a
// person, ties to the earlier play, both copies the same); no page errors.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./lib/game-kit-harness.cjs');
const ROOT = H.ROOT, rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const EG = require(path.join(ROOT, 'public/escape-gen.js'));

for (let i = 1; i <= 5; i++) assert.ok(fs.statSync(path.join(ROOT, 'public/escape-voice/t' + i + '.mp3')).size > 10000, 'escape-voice/t' + i + '.mp3 is there');
assert.ok(fs.statSync(path.join(ROOT, 'public/assets/sounds/escape-bgm.mp3')).size > 100000, 'the music file is there');
const html = rd('public/index.html'), at = (f) => html.indexOf('"' + f + '?v=');
for (const f of ['game-kit.js', 'escape-gen.js', 'escape.js']) assert.ok(html.includes('<script src="' + f + '?v=V'), f + ' is loaded with a version');
assert.ok(at('game-kit.js') < at('house.js') && at('house.js') < at('escape-gen.js') && at('escape-gen.js') < at('escape.js') && at('escape.js') < at('game-lock.js'), 'kit → … → house → escape-gen → escape → lock');
assert.ok(!/window\.escape\s*=/.test(rd('public/escape.js')) && /window\.escapeOpen = /.test(rd('public/escape.js')), 'the open function is escapeOpen, never window.escape (a built-in)');
assert.ok(/'grid', 'house', 'escape'(, 'party')?(, 'signal')?(, 'mosaic')?(, 'tide')?(, 'fume')?(, 'karaoke')?(, 'snap')?]/.test(rd('firestore.rules')), 'firestore.rules lets game_plays take game escape');
assert.ok(/esc: 9/.test(rd('public/game-lock.js')) && /'grid', 'house', 'esc'\]/.test(rd('public/game-lock.js')) && /esc: \['🔦', 'Half-Lit Room'\]/.test(rd('public/game-lock.js')), 'game-lock: LV.9, after 🎲');
assert.ok(rd('public/christmas.js').split("'escModal'").length === 3, 'christmas.js: no theme music or snow over 🔦 (QUIET + GAMES)');
assert.ok(/\['escape', '🔦', 'Half-Lit Room'/.test(rd('public/game-admin.js')) && /escape: 'lock'/.test(rd('public/game-admin.js')), 'admin 🎮: the 🔦 chip, unit lock');
// 🏆 one board per level, the fastest escape
assert.equal(rd('functions/game-top-rank.js'), rd('public/game-top-rank.js'), 'the 🏆 ranking: both copies the same');
const GT = require(path.join(ROOT, 'functions/game-top-rank.js'));
assert.ok(['escape1', 'escape2', 'escape3'].every((b) => GT.GAMES.includes(b)) && !GT.GAMES.includes('escape'), 'gameTop ranks escape1 / escape2 / escape3');
{
  const P = (userId, mode, win, score, endedAt) => ({ userId, game: 'escape', mode, win, score: String(score), endedAt });
  const plays = [P('a', 'solo-l2', 'w', 461, 50), P('a', 'solo-l2', 'w', 400, 90), P('b', 'live3-l2', 'w', 400, 70), P('c', 'solo-l2', 'l', 720, 10), P('d', 'solo-l1', 'w', 100, 5), P('e', 'solo-l3', 'w', 300, 5)];
  assert.deepEqual(GT.board(plays, 'escape2').map((r) => [r.userId, r.v]), [['b', 400], ['a', 400]], 'escape2: lowest first, one row a person (their best), a tie goes to the earlier play, solo + friends together, lights out never counts');
  assert.deepEqual(GT.board(plays, 'escape1').map((r) => r.userId), ['d']); assert.deepEqual(GT.board(plays, 'escape3').map((r) => r.userId), ['e'], 'a board per level, by the -l<lv> of mode');
}
// the two seeded games of this test open every template between them
const A = { seed: 1, lv: 2 }, B = { seed: 3, lv: 3 };
const tA = EG.generate(A.seed, A.lv, 1, {}).locks.map((l) => l.t), tB = EG.generate(B.seed, B.lv, 1, {}).locks.map((l) => l.t);
assert.deepEqual([...new Set(tA.concat(tB))].sort(), ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8'], 'the two games hold every template: ' + tA + ' · ' + tB);

(async () => {
  const t = await H.open({ kit: false, local: { escSound: 'on', escAnimSeen: '1' } });   // V101.499: the step tutorial has its own test (escape-tutorial-qa)
  const p = t.page;
  const S = () => p.evaluate(() => { const s = ESC.state(); if (!s.g) return null; const l = s.g.locks[s.ui.at]; return { at: s.ui.at, t: l.t, ans: l.answer, over: s.ui.over, left: ESC.K.left(), hints: s.ui.hintsLeft, h: s.ui.L.h, x: s.ui.locks[s.ui.at].x, rest: s.ui.L.rest, msg: s.ui.L.msg, n: s.g.locks.length, limit: s.g.limit }; });
  const K = (f, ...a) => p.evaluate(([f, a]) => ESC.K[f](...a), [f, a]);
  const tx = (sel) => p.textContent(sel);
  const fit320 = (label) => H.fit(t, { key: 'esc', sizes: [[320, 568]], cut: '.esc-chip, .esc-try, .esc-k, .esc-ph' }).catch((e) => { throw new Error(label + ': ' + e.message); });

  // ---- the door: the 13th tile after 🎲, English first, Thai + Korean on hover; 🔒 LV.9 before that level
  const tiles = await p.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ id: x.id, t: x.textContent.replace(/\s+/g, ''), title: x.title, w: x.scrollWidth <= x.clientWidth + 1 })));
  assert.equal(tiles.length, 20); assert.deepEqual([tiles[11].t, tiles[12].t, tiles[12].id], ['🎲House', '🔦Half-Lit', 'sch-esc-btn']);
  assert.ok(/^Half-Lit Room · /.test(tiles[12].title) && H.TH.test(tiles[12].title) && H.KO.test(tiles[12].title) && /👥 🤖 1 · 🌐 2–4$/.test(tiles[12].title) && tiles[12].w, 'hover: Thai + Korean + 👥; the name is not cut');
  for (const id of ['gs-esc', 'u-esc-chip']) assert.equal(await p.$eval('#' + id, (e) => e.getAttribute('onclick')), 'escapeOpen()', id + ' opens the game too');
  await p.evaluate(() => { window.myUserDoc = {}; myScore = 75; updateGrandLineDashboard(); });   // LV.8
  assert.equal(await p.$eval('#sch-esc-btn .gl-b', (e) => e.textContent), '🔒 LV.9', 'grey 🔒 LV.9 under LV.9');
  assert.equal(await p.evaluate(() => GameLock.need('esc')), 9);
  await p.click('#sch-esc-btn');
  assert.equal(await tx('#gl-name'), '🔒 Half-Lit Room', 'the lock sheet, not the game');
  assert.equal(await p.evaluate(() => !!document.getElementById('escModal')), false);
  await p.click('#gl-close');
  await p.evaluate(() => { myScore = 81; updateGrandLineDashboard(); const m = document.getElementById('achievementUnlockModal'); if (m) m.style.display = 'none'; });   // LV.9
  assert.equal(!!(await p.$('#sch-esc-btn.gl-lock')), false, 'LV.9: open');

  // ---- the first open = the tour, silent until 🔈 Listen, then the 5 voice files in order; the open (a tap) starts the music
  await p.click('#sch-esc-btn');
  assert.ok(await p.isVisible('#esc-tour'), 'first open = the tour');
  assert.equal((await t.music('esc')).on, true, 'the open starts the music');
  await H.tour(t, { key: 'esc', lines: 5, voice: 'escape-voice/t' });
  await p.click('#esc-voice');
  for (let i = 2; i <= 5; i++) { await t.endClip(); assert.equal((await t.played()).filter((s) => /escape-voice/.test(s)).slice(-1)[0], 'escape-voice/t' + i + '.mp3', 'line ' + i); }
  assert.equal((await t.music('esc')).vol, 0.08, 'the voice ducks the music');
  await t.endClip(); assert.equal(await tx('#esc-voice'), '🔈 Listen', 'after line 5 it stops'); assert.equal((await t.music('esc')).vol, 0.25);
  assert.deepEqual(await p.$$eval('#esc-tour .esc-rule b', (b) => b.map((x) => x.textContent)), ['Escape the room together: open every lock before the clock runs out', 'Each phone sees only part of the clues · talk to put them together', 'Solo: Pip holds the other half · tap a question to ask Pip', '💡 Hint −1:00 (3 a game) · wrong answer −0:30', 'Every lock drops a 🔑 digit · the door needs them all, in order'], 'the 5 lines of the doc (rule 33)');
  assert.deepEqual(await p.$$eval('#esc-tour .esc-rule small', (b) => b.map((x) => x.textContent)), ['หนีออกจากห้องด้วยกัน ไขกุญแจให้ครบก่อนหมดเวลา', 'แต่ละเครื่องเห็นคำใบ้แค่บางส่วน ต้องคุยกันเพื่อรวมคำใบ้', 'เล่นคนเดียว พิปถือคำใบ้อีกครึ่ง แตะคำถามเพื่อถามพิป', 'ขอคำใบ้เสียหนึ่งนาที ได้สามครั้ง ตอบผิดเสียสามสิบวินาที', 'ทุกกุญแจที่เปิดได้ให้ตัวเลขหนึ่งตัว ประตูต้องใช้ทุกตัวเรียงให้ถูก'], 'the Thai the voice reads');
  assert.ok(await p.$$eval('#esc-tour .esc-rule', (r) => r.every((x) => /[가-힯]/.test(x.title))), 'Korean on hover');
  await p.click('#esc-tnext');
  assert.equal(await p.evaluate(() => localStorage.getItem('escTourSeen')), '1');

  // ---- header, music, lobby
  await H.shell(t, { key: 'esc', name: 'Half-Lit Room' });
  await H.music(t, { key: 'esc', src: 'assets/sounds/escape-bgm.mp3' });
  assert.equal(await p.$$eval('#escModal .esc-pick[aria-label="Players"]', (b) => b.length), 0, 'solo = you + Pip: no seat pick');
  assert.match(await tx('#esc-duo'), /You\s*\+\s*🤖 Pip/);
  const rule = await p.$eval('#esc-rule1', (e) => [e.innerText, e.title]); assert.match(rule[0], /^Each phone lights only half the room\.\nTalk, open every lock, find the door\.$/); assert.ok(H.TH.test(rule[1]) && H.KO.test(rule[1]));
  assert.equal(await p.$eval('#escModal .esc-lab', (e) => e.textContent), 'Level');
  assert.deepEqual(await p.$$eval('#escModal .esc-pick[aria-label="Bot level"] button', (b) => b.map((x) => x.textContent)), ['🥄Easy', '🥄🥄Medium', '🥄🥄🥄Hard 🧠']);
  for (const [lv, note] of [[1, '⏱ 10:00 for the room · 4 locks💡 hint −1:00 (3) · wrong −0:30'], [3, '⏱ 14:00 for the room · 5 locks💡 hint −1:00 (3) · wrong −0:30'], [2, '⏱ 12:00 for the room · 5 locks💡 hint −1:00 (3) · wrong −0:30']]) {
    await p.click('#esc-lv' + lv);
    assert.equal(await p.evaluate(() => localStorage.getItem('escLevel')), String(lv), '🥄 kept as escLevel');
    assert.equal(await tx('#esc-clock'), note, 'the room clock follows the level (rule 5)');
    assert.ok(await p.$('#escModal [data-gtop="escape' + lv + '"]'), 'the 🏆 line of board escape' + lv);
  }
  assert.equal(!!(await p.$('#esc-won')), false, 'no "escaped X of Y" before a game');
  await H.fit(t, { key: 'esc', cut: '.esc-pick button small, .esc-go' });

  // ---- helpers: ask Pip through a chip, and type / tap / build the answer on the lock's own input
  const askChip = async (id, pickFirst = true) => {
    await p.click('#esc-c-' + id);
    if (await p.$('#esc-pick')) {
      if (pickFirst) await p.$$eval('#esc-pick .opts', (os) => os.forEach((o, i) => o.querySelectorAll('button')[Math.min(i, o.querySelectorAll('button').length - 1)].click()));
      await p.click('#esc-ask');
    }
    await p.waitForFunction(() => !ESC.state().ui.busy, null, { timeout: 5000 });
    const r = await p.evaluate(() => { const s = ESC.state(), l = s.g.locks[s.ui.at], q = s.ui.lastAsk, want = EscapeGen.pip(EscapeGen.pipView(l), q.chip, q.a); return { say: document.getElementById('esc-say').textContent, want: want && want.text, chip: q.chip, a: q.a }; });
    return r;
  };
  const enter = async () => {
    const s = await S(), L = await p.evaluate(() => { const s = ESC.state(); return { fix: s.ui.L.fix, shared: s.g.locks[s.ui.at].shared, inp: s.ui.L.inp }; });
    const COLS = ['R', 'Y', 'G', 'B', 'P'];
    if (s.t === 'T1') { for (let i = 0; i < s.ans.length; i++) { if (L.fix.lamp === i) continue; const c = COLS.indexOf(s.ans[i]); for (let k = L.inp.lamps[i]; k < c; k++) await p.click('#esc-lamp' + i); } }
    else if (s.t === 'T2') { for (let i = 0; i < s.ans.length; i++) { if (L.fix.sym === i) continue; for (let k = L.inp.v[i]; k < +s.ans[i]; k++) await p.click('#esc-up' + i); } }
    else if (s.t === 'T3') await p.click('#esc-sym' + L.shared.pad.indexOf(s.ans));
    else if (s.t === 'T5') { for (let i = 0; i < s.ans.length; i++) if (String(L.inp.sw[i]) !== s.ans[i]) await p.click('#esc-sw' + i); }
    else if (s.t === 'T7') { const [c, sh, n] = [...s.ans]; if (L.fix.c == null) await p.click('#esc-tc' + COLS.indexOf(c)); await p.click('#esc-ts' + L.shared.shapes.indexOf(sh)); await p.click('#esc-tn' + n); }
    else { for (let k = 0; k < 4; k++) await p.click('#esc-keydel'); for (const d of s.ans) await p.click('#esc-key' + d); }
    assert.equal(await p.evaluate(() => ESC.answer()), s.ans, s.t + ': the input holds the answer');
  };
  const openLock = async () => {
    const s = await S(); await enter(); await p.click('#esc-try');
    const n = await S();
    if (s.at === s.n - 1) assert.equal(n.over, 'w', 'the door opens: escaped');
    else { assert.equal(n.at, s.at + 1, s.t + ' opens, the next lock lights'); assert.match(await tx('#esc-msg'), new RegExp('^✅ Lock ' + (s.at + 1) + ' open')); }
  };

  // ==== game A: 🥄🥄 seed 1 (T6 T7 T3 T2 🚪) ===================================================================================
  await p.evaluate(() => { ESC._pip([0, 30, 300]); ESC._rest(400); localStorage.removeItem('escLast'); });
  await K('start', A.seed);
  let s = await S();
  assert.deepEqual([s.n, s.limit, s.left, s.hints], [5, 720, 720, 3], '🥄🥄: 4 locks + 🚪, 12:00, 💡 3');
  assert.equal(await p.evaluate(() => localStorage.getItem('escLast')), 'T6', 'escLast = the first template of this game');
  assert.match(await tx('#esc-rd'), /^Lock 1\/5$/);
  assert.deepEqual(await p.$$eval('#esc-strip i', (i) => i.map((x) => x.textContent)), ['🔢', '🔒', '🔒', '🔒', '🚪'], 'the lock strip: the active lock lit, the door last');
  assert.match(await tx('#esc-sec'), /^⏱ 12:00$/);
  assert.match(await tx('#esc-tok'), /🔑 yours: none yet/);
  assert.equal(!!(await p.$('#esc-c-all')), false, '🥄🥄: Pip never reads its whole half');
  // T6 🔢 Torn Strip: numbers 1–2 are mine, 3–4 torn; Pip reads one number a tap
  assert.match(await tx('#esc-ph'), /TORN STRIP/);
  assert.deepEqual(await p.$$eval('#esc-strp > div', (d) => d.map((x) => x.className)), ['', '', 'torn', 'torn', 'ask'], 'numbers 1–2 mine, 3–4 torn, 5 = ?');
  let r = await askChip('num'); assert.equal(r.say, r.want); assert.equal(r.say, 'I can\'t see that — it\'s on your side.', 'number 1 is on my side: Pip says so');
  await p.click('#esc-c-num'); await p.click('#esc-o-k3'); await p.click('#esc-ask'); await p.waitForFunction(() => !ESC.state().ui.busy);
  r = await p.evaluate(() => { const s = ESC.state(), l = s.g.locks[s.ui.at]; return [document.getElementById('esc-say').textContent, 'Number 4 is ' + l.clues.find((c) => c.pos === 3).val]; });
  assert.equal(r[0], r[1], 'Pip reads number 4 (its own)');
  // a wrong answer: −0:30, ✗ 1, the input rests 3 s
  const l0 = (await S()).left;
  await p.click('#esc-key9'); await p.click('#esc-key9'); await p.click('#esc-key9'); await p.click('#esc-try');
  s = await S(); assert.ok(l0 - s.left >= 30 && l0 - s.left <= 31, 'wrong answer −0:30 (' + l0 + ' → ' + s.left + ')');
  assert.deepEqual([s.x, s.rest, s.msg], [1, true, '✗ Not yet · −0:30']); assert.equal(await tx('#esc-wrong'), '✗ 1');
  assert.equal(await p.$eval('#esc-key1', (b) => b.disabled), true, 'the input rests');
  await p.waitForFunction(() => !ESC.state().ui.L.rest, null, { timeout: 3000 });
  assert.equal(await p.$eval('#esc-key1', (b) => b.disabled), false, 'then it is back');
  await fit320('T6');
  await openLock();
  assert.match(await tx('#esc-msg'), /🔑 🟥 \d drops on your phone/); assert.match(await tx('#esc-tok'), /^🔑 yours: 🟥 \d$/, 'lock 1 → my 🔑');
  // T7 🧩 Lonely Tile: the pad builds a tile, "Do you have this?" asks about it; 💡 ×2 on one lock
  assert.match(await tx('#esc-ph'), /LONELY TILE/);
  r = await askChip('have'); assert.equal(r.say, 'Build a tile on the pad first.');
  const mineTile = await p.evaluate(() => { const s = ESC.state(); return s.g.locks[s.ui.at].clues.find((c) => c.seat === 0).tile; });
  await p.click('#esc-tc' + mineTile.c); await p.click('#esc-ts' + mineTile.s); await p.click('#esc-tn' + mineTile.num);
  r = await askChip('have'); assert.equal(r.say, r.want); assert.deepEqual(r.a, mineTile, 'asks about the pad’s tile'); assert.match(r.say, /^(Yes, one\.|No\.)$/);
  let l1 = (await S()).left;
  await p.click('#esc-hint'); assert.match(await tx('#esc-confirm'), /^❗ Use a hint\? −1:00/, 'a ❗ confirm first');
  await p.click('#esc-hno'); s = await S(); assert.deepEqual([s.hints, s.h, await p.$('#esc-confirm')], [3, 0, null], 'No: nothing spent');
  await p.click('#esc-hint'); await p.click('#esc-hyes');
  s = await S(); assert.ok(l1 - s.left >= 60 && l1 - s.left <= 61, '💡 −1:00'); assert.deepEqual([s.hints, s.h], [2, 1]);
  assert.match(await tx('#esc-hints'), /^💡1 It's on your phone$/, 'hint 1 = a nudge');
  await p.click('#esc-hint'); await p.click('#esc-hyes');
  s = await S(); assert.deepEqual([s.hints, s.h], [1, 2]); assert.match(await tx('#esc-hints'), /💡2 Its colour is /, 'hint 2 = a piece of the answer');
  assert.equal(await p.evaluate(() => { const s = ESC.state(); return ['R', 'Y', 'G', 'B'][s.ui.L.inp.c] === s.g.locks[s.ui.at].answer[0]; }), true, 'the colour is set on the pad');
  assert.equal(await p.$eval('#esc-hint', (b) => b.disabled), true, 'at most 2 on one lock');
  await fit320('T7');
  await openLock();
  assert.match(await tx('#esc-msg'), /🔑 🟨 drops on Pip’s phone/, 'lock 2 → Pip’s 🔑 (no digit on my phone)');
  // T3 🧭 Floor Tiles: my map, Pip's route one move a tap; the 3rd 💡 of the game; ❓ stops the clock
  assert.match(await tx('#esc-ph'), /FLOOR TILES/);
  assert.equal(await p.$$eval('#esc-map .esc-t', (c) => c.length), 25);
  assert.equal(await p.$$eval('#esc-pad button', (b) => b.length), 20, 'the 20-symbol pad');
  for (let k = 1; k <= 2; k++) { r = await askChip('next'); assert.equal(r.say, r.want); assert.deepEqual(r.a, { k: k - 1 }); assert.match(r.say, new RegExp('^Move ' + k + ': ')); }
  l1 = (await S()).left;
  await p.click('#esc-hint'); await p.click('#esc-hyes'); s = await S(); assert.equal(s.hints, 0); assert.equal(await tx('#esc-hint'), '💡0');
  assert.equal(await p.$eval('#esc-hint', (b) => b.disabled), true, '3 a game: none left');
  await K('_clock', 720, 40); await p.evaluate(() => ESC._clock(ESC.K.left()));
  await p.waitForTimeout(250); const run = (await S()).left; assert.ok(run < l1 - 60, 'the clock runs');
  await p.click('#esc-help'); assert.ok(await p.isVisible('#esc-tour'));
  const t0 = (await S()).left; await p.waitForTimeout(400); assert.equal((await S()).left, t0, '❓ open: the clock stands still');
  await p.click('#esc-tnext'); assert.ok(await p.isVisible('#esc-map'), 'back to the same lock');
  await p.waitForTimeout(300); assert.ok((await S()).left < t0, 'and runs again after');
  await K('_clock', 720, 1000); await p.evaluate(() => ESC._clock(ESC.K.left()));
  await fit320('T3');
  await openLock();
  // T2 ⚖ Balance Shelf: Read me a shelf (one a tap), Is … heavier than …?
  assert.match(await tx('#esc-ph'), /BALANCE SHELF/);
  r = await askChip('shelf'); assert.equal(r.say, r.want);
  r = await askChip('heavier'); assert.equal(r.say, r.want); assert.match(r.say, /^(Yes, |No, |My shelves don't compare them\.)/);
  await fit320('T2');
  await openLock();
  // 🚪 the door: my 🔑 + the plate (or Pip's), Pip's 🔑 by a chip
  assert.match(await tx('#esc-ph'), /THE DOOR/);
  assert.deepEqual(await p.$$eval('#esc-strip i', (i) => i.map((x) => x.textContent)), ['✅', '✅', '✅', '✅', '🚪']);
  r = await askChip('tokens'); assert.equal(r.say, r.want); assert.match(r.say, /^My 🔑: 🟨 \d · 🟦 \d$/, 'Pip holds locks 2 and 4');
  r = await askChip('plate'); assert.equal(r.say, r.want);
  await fit320('T8');
  const before = await S();
  await openLock();
  // escaped: the time used incl. penalties, the locks, 🏆 Top 5 of escape2, the end row
  const used = before.limit - before.left;
  assert.equal(await tx('#esc-final'), '🚪✨ ESCAPED in ' + Math.floor(used / 60) + ':' + ('0' + used % 60).slice(-2) + '🥄🥄 · You + 🤖 Pip');
  assert.equal(await p.$$eval('#esc-locks > div', (d) => d.length), 5, 'every lock with its seconds');
  assert.match(await p.$eval('#esc-locks > div', (d) => d.textContent), /Torn Strip\d+:\d\d✗1/);
  assert.match(await tx('#esc-pen'), /^penalties −0:30 ✗ · −3:00 💡$/);
  await H.endRow(t, { key: 'esc' }); assert.equal(await tx('#esc-games'), '⬅ Players');
  const P5 = [['Nan', 401], ['Mint', 425], ['Tul', 461], ['Bo', 490], ['Ploy', 542]].map(([name, v]) => ({ name, v, px: '1320211' }));
  await p.evaluate((top) => { GameTop._set({ escape2: { week: { top: top.slice(0, 3), me: { r: 7, v: 600 } }, all: { top, me: { r: 7, v: 600 } } } }); ESC.K.render(); }, P5);
  assert.equal(await p.$$eval('#escModal [data-gtop-end="escape2"] .gtop-r', (r) => r.length), 5, '🏆 All time Top 5 of the level just played (escape2)');
  assert.match(await tx('#escModal [data-gtop-end="escape2"]'), /Nan6:41.*You #7 · 10:00$/, 'times as m:ss, my place under the five');
  // the game_plays row
  let play = await t.lastPlay();
  assert.deepEqual([play.g, play.mode, play.n, play.win, play.score], ['escape', 'solo-l2', 5, 'w', String(used)], 'game_plays: escape · solo-l2 · 5 locks · w · score = seconds used incl. penalties');
  assert.deepEqual(play.res, ['Tx', 'Ohh', 'Fh', 'B', 'D'], 'res: a letter a lock + x a wrong answer + h a hint');
  assert.equal(new Set((await t.logs()).filter((x) => x.done).map((x) => x.id)).size, 1, 'one finished game (GameLog writes it once)');
  await H.fit(t, { key: 'esc', cut: '.esc-go, .esc-back' });
  await K('lobby'); assert.equal(await tx('#esc-won'), '🔓 escaped 1 of 1 at 🥄🥄');
  assert.equal(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('escStats'))).join()), '2p-l2', 'escStats per level (solo)');
  // escLast: the next game never starts with the same template
  assert.notEqual(await p.evaluate(() => { ESC.K.start(1); return ESC.state().g.first; }), 'T6', 'rule 2: the first lock differs from the last game’s first');

  // ==== game B: 🥄🥄🥄 seed 3 (T1 T5 T4 T7 🚪): yes / no chips only, ~2 s "…" ===================================================
  await K('set', 'lv', 3); await p.evaluate(() => localStorage.removeItem('escLast'));
  await K('start', B.seed);
  s = await S(); assert.deepEqual([s.n, s.limit], [5, 840], '🥄🥄🥄: 14:00');
  // T1 🎨 Lamp Row
  assert.match(await tx('#esc-ph'), /LAMP ROW · set the 5 lamps/);
  assert.deepEqual(await p.$$eval('#esc-chips button', (b) => b.map((x) => x.id)), ['esc-c-where', 'esc-c-can'], '🥄🥄🥄: no Read me a card');
  await p.click('#esc-c-can'); await p.click('#esc-o-lamp0'); await p.click('#esc-o-colour0'); await p.click('#esc-ask');
  assert.equal(await tx('#esc-say'), '…', 'Pip thinks first');
  assert.match(await tx('#esc-bub q'), /^You: Can lamp 1 be 🔴R\?$/);
  await p.waitForFunction(() => !ESC.state().ui.busy);
  r = await p.evaluate(() => { const s = ESC.state(), l = s.g.locks[s.ui.at]; return [document.getElementById('esc-say').textContent, EscapeGen.pip(EscapeGen.pipView(l), 'can', { lamp: 0, colour: 0 }).text]; });
  assert.equal(r[0], r[1]);
  r = await askChip('where'); assert.equal(r.say, r.want);
  assert.equal(await p.$eval('#esc-lamp0', (b) => b.textContent), '1·'); await p.click('#esc-lamp0'); assert.equal(await p.$eval('#esc-lamp0', (b) => b.textContent), '1🔴R', 'a tap cycles the lamp’s colour');
  assert.equal(await p.$eval('#esc-try', (b) => b.disabled), true, '▸ Try waits for every lamp');
  await fit320('T1');
  await openLock();
  // T5 💡 Switch Board: the lamps change only on ▸ Try
  assert.match(await tx('#esc-ph'), /SWITCH BOARD/);
  r = await askChip('flipLamp'); assert.equal(r.say, r.want); assert.match(r.say, /^(Yes, switch|No, switch|I can't see that)/);
  const st0 = await tx('#esc-start'); await p.click('#esc-sw0'); await p.click('#esc-sw1');
  assert.equal(await tx('#esc-start'), st0, 'flipping changes no lamp'); assert.equal(!!(await p.$('#esc-tried')), false, 'nothing lit before ▸ Try');
  const sw = await p.evaluate(() => ESC.state().ui.L.inp.sw.join(''));
  if (sw !== (await S()).ans) {
    await p.click('#esc-try'); assert.ok(await p.$('#esc-tried'), '▸ Try lights the lamps that set makes');
    await p.waitForFunction(() => !ESC.state().ui.L.rest, null, { timeout: 3000 });
  }
  await fit320('T5');
  await openLock();
  // T4 🔣 Glyph Key: describe a glyph by its parts
  assert.match(await tx('#esc-ph'), /GLYPH KEY/);
  assert.equal(await p.$$eval('#esc-glyphs svg', (g) => g.length), 4, 'my lock face: 4 glyphs');
  const g0 = await p.evaluate(() => { const s = ESC.state(); return s.g.locks[s.ui.at].clues.find((c) => c.kind === 'code' && c.pos === 0).g; });
  await p.click('#esc-c-describe'); for (const k of ['o', 's', 'd', 'f']) await p.click('#esc-o-' + k + g0[k]); await p.click('#esc-ask');
  await p.waitForFunction(() => !ESC.state().ui.busy);
  r = await p.evaluate(() => { const s = ESC.state(), l = s.g.locks[s.ui.at], q = s.ui.lastAsk; return [document.getElementById('esc-say').textContent, EscapeGen.pip(EscapeGen.pipView(l), q.chip, q.a).text, l.answer[0]]; });
  assert.equal(r[0], r[1]); assert.match(r[0], new RegExp(r[2] + '( \\(|$)'), 'describing glyph 1 gives its digit (the first of the code)');
  await fit320('T4');
  await openLock();
  // T7 🧩 Lonely Tile at 🥄🥄🥄: no Read me your tiles
  assert.deepEqual(await p.$$eval('#esc-chips button', (b) => b.map((x) => x.id)), ['esc-c-have']);
  await fit320('T7 hard');
  await openLock();
  // 🚪 at 🥄🥄🥄: Which colour goes …? only when the plate says it
  assert.deepEqual(await p.$$eval('#esc-chips button', (b) => b.map((x) => x.id)), ['esc-c-tokens', 'esc-c-kth']);
  r = await askChip('kth'); assert.equal(r.say, r.want);
  await openLock();
  play = await t.lastPlay(); assert.deepEqual([play.mode, play.win, play.n], ['solo-l3', 'w', 5]);
  assert.ok(play.res.every((c, i) => new RegExp('^' + 'LSGOD'[i] + 'x?$').test(c)), 'res ' + play.res);

  // ==== game C: 🥄, Pip reads its whole half; a hint offer after 2:00; lights out ===============================================
  await K('set', 'lv', 1); await p.evaluate(() => { localStorage.removeItem('escLast'); ESC._offer(300); });
  await K('start', 11);
  s = await S(); assert.deepEqual([s.n, s.limit], [4, 600], '🥄: 3 locks + 🚪, 10:00');
  const whole = await p.evaluate(() => { const s = ESC.state(), l = s.g.locks[0], v = EscapeGen.pipView(l), a = EscapeGen.pip(v, 'all', {}); return [document.getElementById('esc-say').textContent, a ? a.text : 'My cards: ' + l.seats[1].lines.join(' · ')]; });
  assert.equal(whole[0], whole[1], '🥄: Pip says its whole half when the lock opens');
  await p.waitForFunction(() => document.getElementById('esc-offer'), null, { timeout: 3000 });
  assert.equal(await tx('#esc-say'), 'Want a hint? (−1:00)', 'Pip offers a hint (you still decide)');
  await p.click('#esc-offer'); assert.ok(await p.$('#esc-confirm'), 'the offer opens the ❗ confirm'); await p.click('#esc-hno');
  await openLock();
  // grey under 1:00
  await p.evaluate(() => ESC._clock(59)); await K('render'); assert.equal(await p.$eval('#esc-hint', (b) => b.disabled), true, '💡 grey under 1:00');
  // lights out at 0:00: only the answer of the lock in progress
  const cur = await p.evaluate(() => { const s = ESC.state(); return { t: s.g.locks[1].answerText, name: s.g.locks[1].name, later: s.g.locks.slice(2).map((l) => l.answerText) }; });
  await K('_clock', 600, 30); await p.evaluate(() => ESC._clock(3));
  await p.waitForFunction(() => document.getElementById('esc-final'), null, { timeout: 3000 });
  assert.match(await tx('#esc-final'), /^🌑 LIGHTS OUT · 1 of 4 locks/);
  assert.equal(await tx('#esc-reveal'), 'The answer of ' + (await p.evaluate(() => ESC.state().g.locks[1].icon)) + ' ' + cur.name + ': ' + cur.t, 'the lock in progress, with its answer');
  const endText = await tx('#escModal');
  assert.ok(cur.later.every((x) => !endText.includes(x)), 'no answer of a lock never reached');
  play = await t.lastPlay(); assert.deepEqual([play.mode, play.n, play.win, play.score, play.res.length], ['solo-l1', 2, 'l', '600', 2], 'lights out: score = the full limit, 2 locks reached');
  assert.match(play.res[1], /!$/, 'the lock open at the time out ends with !');
  await K('_clock', 600, 1000);
  // lights out by a penalty
  await K('start', 12); await p.evaluate(() => ESC._clock(20));
  for (const d of '000') await p.click('#esc-key' + d).catch(() => {});
  await p.evaluate(() => ESC.act.try('zzz'));
  assert.match(await tx('#esc-final'), /^🌑 LIGHTS OUT/, 'a −0:30 past 0:00 = lights out (rule 8)');

  // ✕ closes, the music stops
  await p.click('#esc-close');
  assert.equal(await p.isVisible('#escModal'), false); assert.equal((await t.music('esc')).on, false, '✕ stops the music');
  await t.done('escape-qa: OK — 13th tile 🔦 Half-Lit after 🎲 (TH + KR + 👥 hover), 🔒 LV.9 sheet then open; 5-line tour silent until 🔈 Listen, t1…t5, ducks the music; header 🔊 ❓ ✕, music 0.25 / 0.08 / 🔇 / hidden / ✕; lobby You + Pip, Level kept, 10:00·4 / 12:00·5 / 14:00·5, Top 5 line per level; 🥄🥄 seed 1 + 🥄🥄🥄 seed 3 open T1–T7 + 🚪 through the UI with Pip chips (= EscapeGen.pip, one card a tap, yes / no + "…" at 🥄🥄🥄); wrong −0:30 + ✗ + 3 s rest; 💡 confirm −1:00, 2 a lock, 3 a game, grey under 1:00; ❓ stops the clock; Switch lamps only on ▸ Try; escaped time + locks + Top 5 escape2 + ⬅ Players · ↻; game_plays escape solo-l2 / l3 / l1 (res + x h !); escaped 1 of 1; escLast; 🥄 Pip reads its half + offers a hint; lights out shows only the current answer (also by a penalty); 320 px fits; 🏆 escape1–3 lowest first');
})().catch((e) => { console.error(e); process.exit(1); });
