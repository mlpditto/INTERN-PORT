// V101.519 🎤 KARA-O · game 19 (docs/features/karaoke.md K1–K14) on the REAL index.html through the 🧰 kit harness, phone
// 390 × 844 + 320 / 360 px. A manual clock drives it: the test sets the song's own audio time (audio.currentTime, the fake Audio)
// and calls KAR._frame() — the same frame requestAnimationFrame runs — so every check reads the music's time, never a timer.
// Proves: the wiring (rules, 🏆 boards per song + level = the best score, season quiet), the 19th tile (hover EN · TH · KR + 👥 1,
// the grey 👤 1 badge, 🔒 LV.2), the 6-line tour, the header, the lobby (3 songs, 🥄 levels, no seats, rule, note, 🏆 line), a
// Medium song: buttons from the line's start, 3 · 2 · 1 + tick on the last 3 beats, ⏱ late at the blank, first tap only, points +
// combo + the 200 cap, ❓ pauses / resumes from the audio's own time, 🔇 keeps the song running with the beat bar, an app switch
// pauses; the two-layer end, one game_plays doc, ⭐ karBest; ↻ Missed only (practice: no score, no ⭐, no log); the 1669 note;
// ✕ mid-song = no log; 320 / 360 px fit. Every assert's message quotes the doc's rule it checks. KAR_SHOTS=<dir> saves screens.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./lib/game-kit-harness.cjs');
const SHOTS = process.env.KAR_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const read = (f) => fs.readFileSync(path.resolve(H.ROOT, f), 'utf8');

// ---- the wiring (static) ---------------------------------------------------------------------------------------------------------
const html = read('public/index.html');
for (const f of ['karaoke-songs.js', 'karaoke.js']) assert.ok(new RegExp('<script src="' + f.replace('.', '\\.') + '\\?v=V101\\.\\d+" defer></script>').test(html), f + ' is loaded (defer, ?v=)');
assert.ok(html.indexOf('"game-kit.js') < html.indexOf('"karaoke-songs.js') && html.indexOf('"karaoke-songs.js') < html.indexOf('"karaoke.js') && html.indexOf('"karaoke.js') < html.indexOf('"game-lock.js'), 'the kit → the songs → the game → game-lock');
assert.ok(/'fume', 'karaoke'(, 'snap')?\]/.test(read('firestore.rules')), "K12: game_plays: game 'karaoke' (firestore.rules — deploy rules)");
assert.equal(read('public/game-top-rank.js'), read('functions/game-top-rank.js'), 'the two GameTopRank copies stay identical');
for (const f of ['public/game-top-rank.js', 'functions/game-top-rank.js']) {
  const T = require(path.resolve(H.ROOT, f));
  for (const s of ['label', 'course', 'ask']) for (const l of [1, 2, 3]) assert.ok(T.GAMES.includes('karaoke-' + s + '-' + l), f + ': a 🏆 board karaoke-' + s + '-' + l);
  const ps = [{ userId: 'a', game: 'karaoke', mode: 'label-l2', win: 'l', score: '900', endedAt: 1 }, { userId: 'a', game: 'karaoke', mode: 'label-l2', win: 'w', score: '1200', endedAt: 2 },
    { userId: 'b', game: 'karaoke', mode: 'label-l2', win: 'l', score: '1000', endedAt: 3 }, { userId: 'c', game: 'karaoke', mode: 'label-l1', win: 'w', score: '5000', endedAt: 4 },
    { userId: 'd', game: 'karaoke', mode: 'course-l2', win: 'w', score: '9999', endedAt: 5 }, { userId: 'e', game: 'karaoke', mode: 'label-l2', win: null, score: '3000', endedAt: 6 },
    { userId: 'f', game: 'karaoke', mode: 'label-l2', win: 'l', score: '0', endedAt: 7 }];
  assert.deepEqual(T.board(ps, 'karaoke-label-2').map((r) => [r.userId, r.v]), [['a', 1200], ['b', 1000]], 'K12: 🏆 Top 5 = the best score per song + level (a song left early, another level or song, a 0 do not count)');
}
assert.match(read('public/christmas.js'), /'fhModal', 'karModal'(, 'snapModal')?(, 'ichModal')?(, 'kidneyModal')?\]/, 'the season music / snow go quiet while 🎤 is open');
const src = read('public/karaoke.js') + read('public/karaoke-songs.js');
assert.ok(!/getUserMedia|mediaDevices|MediaRecorder/.test(src), 'Nothing is recorded: the game never asks for the microphone');
for (const s of ['label', 'course', 'ask']) assert.ok(fs.statSync(path.resolve(H.ROOT, 'public/karaoke/' + s + '.mp3')).size > 100000, 'K2: the backing track karaoke/' + s + '.mp3 is there');

(async () => {
  const t = await H.open({ kit: false, local: { karSound: 'on', karAnimSeen: '1' } });
  const p = t.page;
  const shot = (n) => (SHOTS ? p.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);
  await p.evaluate(() => { KAR._manual(true); window.__cues = []; const c = KAR.K.cue; KAR.K.cue = function (k) { window.__cues.push(k); return c.apply(this, arguments); }; });
  const at = (ms) => p.evaluate((x) => { KAR._aud().currentTime = x / 1000; KAR._frame(); }, ms);
  const R = () => p.evaluate(() => { const r = KAR._run(); return r && JSON.parse(JSON.stringify({ score: r.score, combo: r.combo, best: r.best, right: r.right, paused: r.paused, fb: r.fb, practice: r.practice, seg: r.seg, items: r.items.map((x) => ({ line: x.line, res: x.res, pick: x.pick, pts: x.pts, ans: x.bl.ans, t: x.bl.t, choices: x.choices })) })); });
  const cues = () => p.evaluate(() => window.__cues.splice(0));
  const txt = (sel) => p.$eval(sel, (e) => e.textContent);
  const B = await p.evaluate(() => { const b = KarSongs.build(KarSongs.get('label')); return { beat: b.beat, dur: b.dur, lines: b.lines.map((L) => ({ start: L.start, end: L.end, t: L.blank && L.blank.t, ans: L.blank && L.blank.ans })) }; });
  const house = () => p.$eval('#karModal', (m) => m.innerText + ' ' + [...m.querySelectorAll('[title]')].map((e) => e.title).join(' ')).then((x) => assert.ok(!/\b(night|pts|beri)\b|คืน/i.test(x), 'K14: the house words — no night, no pts, no beri on screen'));
  const tapWord = async (line, w) => { const r = await R(), x = r.items.find((i) => i.line === line); const k = x.choices.indexOf(w); assert.ok(k >= 0, 'the word ' + w + ' is a button'); await p.click('#kar-c' + k); };

  // ---- the doorway: the 19th tile, hover, 👤 1, menu + PC tile, 🔒 LV.2 -------------------------------------------------------------
  const tiles = await p.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ id: x.id, t: x.textContent.replace(/\s+/g, ''), title: x.title, w: x.scrollWidth <= x.clientWidth + 1 })));
  assert.equal(tiles.length, 22); const last = tiles[18];
  assert.equal(last.id, 'sch-karaoke-btn', 'user POV 1: Games row ▸ 🎤 KARA-O (the 19th tile, after 🧪)'); assert.equal(tiles[17].id, 'sch-fume-btn'); assert.equal(last.t, '🎤KARA-O'); assert.ok(tiles.every((x) => x.w), 'no tile name is cut');
  const tip = last.title.split('\n');
  assert.ok(tip.length === 3 && /^KARA-O · /.test(tip[0]) && H.TH.test(tip[0]) && H.KO.test(tip[1]) && tip[2] === '👥 1', 'K14 + user POV 1: hover = English · Thai, Korean, 👥 1');
  assert.deepEqual(await p.$eval('#sch-karaoke-btn .solo-n', (e) => [e.dataset.seats, e.getAttribute('aria-label')]), ['1', 'solo'], 'user POV 1 + K1: a grey 👤 1 badge (solo), like every door says how many play');
  assert.equal(await p.$$eval('#sch-karaoke-btn .fb-n, #sch-karaoke-btn .bot-n, #gs-karaoke .fb-n, #gs-karaoke .bot-n', (e) => e.length), 0, 'K1: no 🌐 room badge, no 🤖 bots badge');
  assert.deepEqual(await p.$eval('#u-karaoke-chip', (b) => [b.textContent.replace(/\s+/g, ''), b.getAttribute('onclick')]), ['🎤KARA-Ofillthedrugsong', 'karaokeOpen()'], 'user POV 1: 🎮 menu ▸ 🎤 KARA-O');
  assert.deepEqual(await p.$eval('#gs-karaoke', (b) => [b.textContent.replace(/\s+/g, ''), b.getAttribute('onclick')]), ['🎤KARA-Ofillthedrugsong', 'karaokeOpen()'], 'user POV 1: 🎮 Games ▸ 🎤 KARA-O');
  assert.equal(await p.evaluate(() => GameLock.need('karaoke')), 2, 'user POV 1: opens at LV.2');
  assert.equal(await p.evaluate(() => GameLock.opens(2)), '🪨 Carry 13 · 🎤 KARA-O · 🥣 Cereal', 'user POV 1: LV.2, after 🪨');
  assert.equal(await p.evaluate(() => { window.myUserDoc = {}; myScore = 0; updateGrandLineDashboard(); return lvNow; }), 1);
  assert.equal(await p.$eval('#sch-karaoke-btn', (e) => e.classList.contains('gl-lock') && e.querySelector('.gl-b').textContent), '🔒 LV.2', 'user POV 1: below LV.2 the door is locked');
  await p.evaluate(() => { const m = document.getElementById('achievementUnlockModal'); if (m) m.style.display = 'none'; });
  await p.click('#sch-karaoke-btn');
  assert.equal(await p.evaluate(() => [getComputedStyle(document.getElementById('gameLockModal')).display, document.getElementById('gl-name').textContent].join()), 'flex,🔒 KARA-O', 'user POV 1: locked doors show what they need, as every game');
  await p.click('#gl-close');
  await p.evaluate(() => { myScore = 24; updateGrandLineDashboard(); const m = document.getElementById('achievementUnlockModal'); if (m) m.style.display = 'none'; });
  assert.equal(await p.$eval('#sch-karaoke-btn', (e) => e.classList.contains('gl-lock')), false, 'LV.3: the door is open');

  // ---- user POV 2: the first open = the one-page tour (6 lines, EN then TH), 🔈 Listen reads t1–t6 -----------------------------------------
  await p.click('#sch-karaoke-btn');
  assert.equal(await txt('#kar-tour h3'), '🎤 KARA-O');
  await H.tour(t, { key: 'kar', lines: 6, voice: 'karaoke-voice/t' });
  for (let i = 1; i <= 6; i++) assert.ok(fs.statSync(path.resolve(H.ROOT, 'public/karaoke-voice/t' + i + '.mp3')).size > 10000, 'the 🔈 tour voice karaoke-voice/t' + i + '.mp3 is there');
  assert.ok(await p.$$eval('#kar-tour .kar-rule', (r) => r.every((x) => /[가-힯]/.test(x.title))), 'K14: Korean on hover of every tour line');
  await p.click('#kar-tnext');

  // ---- user POV 3: the lobby ------------------------------------------------------------------------------------------------------
  await H.shell(t, { key: 'kar', name: 'KARA-O' });
  const lob = await p.evaluate(() => ({ songs: [...document.querySelectorAll('#kar-songs button')].map((b) => [b.id, b.querySelector('em').textContent, Math.round(b.getBoundingClientRect().height) >= 44, /[฀-๿]/.test(b.title) && /[가-힯]/.test(b.title)]),
    lv: [...document.querySelectorAll('#karModal [id^="kar-lv"]')].map((b) => b.textContent.replace(/\s+/g, '')), seats: document.querySelector('#karModal').textContent.includes('Players at the table'),
    rule: document.getElementById('kar-rule1').textContent, top: !!document.querySelector('#karModal [data-gtop="karaoke-label-2"]'), start: !!document.getElementById('kar-start') }));
  assert.deepEqual(lob.songs, [['kar-song-label', '1:25', true, true], ['kar-song-course', '1:21', true, true], ['kar-song-ask', '1:17', true, true]], 'K2 + user POV 3: 3 songs, each 60–90 s, with title, topic, length; hover EN · TH · KR');
  assert.deepEqual(lob.lv, ['🥄Easy', '🥄🥄Medium', '🥄🥄🥄Hard🧠'], 'user POV 3: 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard');
  assert.equal(lob.seats, false, 'K1: solo — no seats to pick');
  assert.match(lob.rule, /100 \+ 10 × combo/, 'K8 in the lobby rule');
  assert.ok(lob.top && lob.start, 'user POV 3: 🏆 Top 5 of the picked song + level, ▸ Start');
  assert.match(await txt('#kar-clock'), /^🎵 1:25 · 8 blanks/, 'K4: Medium = 8 blanks');
  await p.click('#kar-lv1'); assert.match(await txt('#kar-clock'), /· 4 blanks/, 'K4: Easy = 4 blanks');
  assert.ok(await p.$('#karModal [data-gtop="karaoke-label-1"]'), 'K12: the 🏆 board follows the level');
  await p.click('#kar-song-course');
  assert.deepEqual(await p.evaluate(() => [document.getElementById('kar-song-course').className, localStorage.getItem('karSong'), !!document.querySelector('#karModal [data-gtop="karaoke-course-1"]')]), ['on', 'course', true], 'K12: the 🏆 board follows the song (kept as karSong)');
  await p.click('#kar-song-label'); await p.click('#kar-lv2');
  await H.fit(t, { key: 'kar', cut: '#kar-songs b' });
  await house(); await shot('lobby');

  // ---- a Medium song on the music's own clock --------------------------------------------------------------------------------------
  await p.click('#kar-start');
  assert.equal((await t.played()).slice(-1)[0], 'karaoke/label.mp3', 'user POV 4: ▸ Start plays the song');
  assert.equal(await p.evaluate(() => KAR._aud().muted), false, '🔊 on: the music is heard');
  let r = await R(); assert.equal(r.fb, null, 'K9: the audio time is the clock (no fallback timer)');
  assert.equal(r.items.length, 8); assert.ok(r.items.every((x) => x.choices.length === 4 && x.choices.includes(x.ans)), 'K5: Medium = 4 buttons, the answer among them');
  await at(0);
  assert.match(await txt('#kar-cur'), /^♪ Intro · 8$/, 'the intro counts the beats to the first line');
  assert.equal(await txt('#kar-wait'), '♪ Get ready'); assert.equal(await p.$('#kar-c0'), null, 'no buttons in the intro');
  await at(B.lines[0].start - 1); assert.equal(await p.$('#kar-c0'), null, 'K6: no buttons before the line with the blank starts');
  await at(B.lines[0].start);
  const ch0 = await p.$$eval('#kar-ch button', (b) => b.map((x) => [x.disabled, Math.round(x.getBoundingClientRect().height) >= 44]));
  assert.deepEqual(ch0, [[false, true], [false, true], [false, true], [false, true]], 'K6 + K13: the word buttons show when the line with the blank starts, ≥ 44 px');
  assert.equal(await txt('#kar-bk0'), '____', 'user POV 5: the blank shows ____');
  const h0 = await p.$eval('#kar-lyr', (e) => e.getBoundingClientRect().height);
  await shot('play-line');
  // K6: 3 · 2 · 1 on the last 3 beats
  await cues();
  await at(B.lines[0].t - 3 * B.beat - 50); assert.equal(await txt('#kar-bk0'), '____', 'K6: no count before the last 3 beats');
  const counts = [];
  for (const k of [3, 2, 1]) { await at(B.lines[0].t - k * B.beat + 10); counts.push(await p.$eval('#kar-bk0', (e) => e.textContent + ':' + e.className)); }
  assert.deepEqual(counts, ['3:kar-bk cnt', '2:kar-bk cnt', '1:kar-bk cnt'], 'K6: the blank shows 3 · 2 · 1 on the last 3 beats before it is sung');
  assert.deepEqual(await cues(), ['tick', 'tick', 'tick'], 'K6: with 🔊 on, a soft tick per count');
  // the sung word lights up (user POV 4), the lines never jump (K13)
  const lit = await p.$$eval('#kar-cur [data-k]', (w) => w.map((x) => (x.classList.contains('on') ? 'on' : x.classList.contains('sung') ? 's' : '-')).join(''));
  assert.ok(/^s*on/.test(lit), 'user POV 4: the word being sung lights up, the words before it are sung (' + lit + ')');
  assert.equal(await p.$eval('#kar-lyr', (e) => e.getBoundingClientRect().height), h0, 'K13: the two lyric lines never jump when a word lights');
  // K8 right = 100 + 10 × combo; K7 only the first tap
  await tapWord(0, B.lines[0].ans);
  r = await R();
  assert.deepEqual([r.items[0].res, r.items[0].pts, r.score, r.combo], ['o', 100, 100, 1], 'K8: right = 100 + 10 × 0');
  assert.deepEqual(await p.$eval('#kar-bk0', (e) => [e.textContent, e.className]), [B.lines[0].ans, 'kar-bk ok'], 'user POV 6: right → the word fills in green');
  assert.equal(await txt('#kar-msg'), '✓ +100'); assert.deepEqual(await cues(), ['ok'], 'user POV 6: ✓ cue');
  assert.ok(await p.$$eval('#kar-ch button', (b) => b.every((x) => x.disabled)), 'K7: answered = the buttons lock');
  { const other = r.items[0].choices.findIndex((w) => w !== B.lines[0].ans); await p.evaluate((k) => KAR.tap(k), other); }
  r = await R(); assert.deepEqual([r.items[0].res, r.items[0].pick, r.score], ['o', B.lines[0].ans, 100], 'K7: only the first tap counts');
  await at(B.lines[1].start);
  assert.equal(await p.$$eval('#kar-ch button:not([disabled])', (b) => b.length), 4, 'K6: the next blank line brings fresh buttons');
  await tapWord(1, B.lines[1].ans);
  r = await R(); assert.deepEqual([r.items[1].pts, r.score, r.combo], [110, 210, 2], 'K8: right = 100 + 10 × the combo before this answer (1)');
  assert.equal(await txt('#kar-sc'), '⭐ 210 · ×2');
  // K7: the window closes when the music reaches the blank
  await at(B.lines[2].start); await at(B.lines[2].t - 1);
  r = await R(); assert.equal(r.items[2].res, null, 'K7: still open 1 ms before the blank'); await cues();
  await at(B.lines[2].t);
  r = await R(); assert.deepEqual([r.items[2].res, r.combo], ['t', 0], 'K7: no answer when the music reaches the blank = ⏱ late = wrong, combo back to 0');
  assert.deepEqual(await p.$eval('#kar-bk2', (e) => [e.textContent, e.className]), [B.lines[2].ans, 'kar-bk bad'], 'user POV 6: late → the right word fills in red');
  assert.equal(await txt('#kar-msg'), '⏱ Too late · ' + B.lines[2].ans); assert.deepEqual(await cues(), ['bad'], 'user POV 6: ✗ cue');
  await p.evaluate(() => KAR.tap(0)); r = await R(); assert.equal(r.items[2].res, 't', 'K7: a tap after the blank changes nothing');
  // a wrong word
  await at(B.lines[3].start);
  r = await R(); const wrong3 = r.items[3].choices.find((w) => w !== B.lines[3].ans);
  await tapWord(3, wrong3);
  r = await R(); assert.deepEqual([r.items[3].res, r.items[3].pts, r.score, r.combo], ['x', 0, 210, 0], 'K8: wrong = 0 and combo = 0');
  assert.deepEqual(await p.$$eval('#kar-ch button', (b) => b.map((x) => x.className).sort()), ['', '', 'bad', 'ok'], 'user POV 6: wrong → my word red, the right word green');
  // K8 the cap: combo 10 or more still adds 100
  await p.evaluate(() => { KAR._run().combo = 12; });
  await at(B.lines[4].start); await tapWord(4, B.lines[4].ans);
  r = await R(); assert.deepEqual([r.items[4].pts, r.score], [200, 410], 'K8: combo cap 10, so at most 200 a blank');
  // K10: ❓ pauses the music and the lyrics; closing ❓ goes on from the audio's own time
  await at(B.lines[5].start);
  const nPlay = (await t.played()).length;
  await p.click('#kar-help');
  r = await R(); assert.equal(r.paused, true, 'K10: ❓ pauses the song');
  assert.equal((await t.played()).slice(-1)[0], 'stop', 'K10: ❓ pauses the music');
  assert.ok(await p.isVisible('#kar-tour'), 'the ❓ page shows');
  await p.evaluate(() => KAR.tap(0)); r = await R(); assert.equal(r.items[5].res, null, 'K10: no tap lands while ❓ is open');
  await p.evaluate((x) => { KAR._aud().currentTime = x / 1000; }, B.lines[5].start + 400);   // the phone resumed a little off
  await p.click('#kar-tnext');
  r = await R(); assert.equal(r.paused, false);
  assert.deepEqual((await t.played()).slice(nPlay), ['stop', 'karaoke/label.mp3'], 'K10: closing ❓ plays the same song on');
  assert.equal(await p.evaluate(() => Math.round(KAR._now())), B.lines[5].start + 400, '"What usually lies": after resume the lyrics re-read the audio\'s own time');
  assert.equal(await p.$$eval('#kar-ch button:not([disabled])', (b) => b.length), 4, 'K10: back on the same line, the buttons still open');
  // K9: 🔇 mutes the music, the song still runs and the beat bar pulses
  await p.click('#kar-snd');
  assert.equal(await p.evaluate(() => KAR._aud().muted), true, 'K9: 🔇 mutes the music');
  r = await R(); assert.equal(r.paused, false, 'K9: the muted song still runs');
  const beats = [];
  for (const k of [0, 1, 2, 3]) { await at(B.lines[5].start + 2 * B.beat + k * B.beat + 5); beats.push(await p.$$eval('#kar-beat i', (d) => d.findIndex((x) => x.classList.contains('on')))); }
  assert.deepEqual(beats, [2, 3, 0, 1], 'K9: the beat bar pulses on every beat while muted');
  assert.equal(await p.$eval('#kar-beat i.on', (e) => e.classList.contains('d') || null), null);
  await p.click('#kar-snd'); assert.equal(await p.evaluate(() => KAR._aud().muted), false, '🔊 back on');
  await tapWord(5, B.lines[5].ans);
  // an app switch pauses like ❓ and comes back from the audio's own time
  await t.hidden(true); r = await R(); assert.equal(r.paused, true, '"What usually lies": an app switch pauses the song');
  await t.hidden(false); r = await R(); assert.equal(r.paused, false, 'coming back goes on');
  await at(B.lines[6].start); await tapWord(6, B.lines[6].ans);
  await at(B.lines[7].start); await tapWord(7, B.lines[7].ans);
  r = await R();
  const score = r.score, bestCombo = r.best;
  assert.deepEqual([r.items.map((x) => x.res).join(''), score, bestCombo], ['ootxoooo', 100 + 110 + 200 + 200 + 200 + 200, 16], 'K8: the run so far');
  assert.equal(await t.lastPlay(), null, 'K12: no game_plays before the song ends');
  await house(); await shot('play-answered');
  await H.fit(t, { key: 'kar', cut: '#kar-ch button' });

  // ---- the song ends → K11 layer 1 -------------------------------------------------------------------------------------------------
  await at(B.dur);
  assert.equal(await p.evaluate(() => KAR._run()), null);
  assert.equal(await txt('#kar-pts'), score.toLocaleString('en-US'), 'K11: the score');
  assert.equal(await txt('#kar-right'), '✓ 6 / 8 · best combo ×16', 'K11: ✓ n / N, the best combo');
  assert.deepEqual(await p.$eval('#kar-best', (e) => [e.textContent, e.className]), ['⭐ New best!', 'nb'], 'K11: ⭐ my best for this song + level');
  assert.equal(await txt('#kar-missbtn'), '📜 Missed words (2)', 'K11: 📜 Missed words');
  await H.endRow(t, { key: 'kar' });
  assert.ok(await p.$('#karModal [data-gtop-end="karaoke-label-2"]'), 'K11: 🏆 Top 5 of this song + level');
  assert.match(await p.$eval('#karModal h3', (e) => e.textContent), /Song done/);
  const play1 = await t.lastPlay();
  assert.deepEqual([play1.g, play1.mode, play1.score, play1.win, play1.done, play1.res], ['karaoke', 'label-l2', String(score), 'l', true, ['o', 'o', 't', 'x', 'o', 'o', 'o', 'o', 'c16']], "K12: one game_plays doc per finished song (game 'karaoke', mode '<song>-l<level>', score, right / wrong / late, combo)");
  assert.deepEqual(JSON.parse(await p.evaluate(() => localStorage.getItem('karBest'))), { 'label-l2': { s: score, r: 6, n: 8 } }, 'K11: ⭐ my best is kept on this phone (karBest)');
  await house(); await shot('end-1');
  await H.fit(t, { key: 'kar' });

  // ---- K11 layer 2: only the missed lines, the right word, ⬅ back -------------------------------------------------------------------
  await p.click('#kar-missbtn');
  const miss = await p.$$eval('#kar-miss > div', (d) => d.map((x) => [x.id, x.querySelector('em').textContent, x.querySelector('small').textContent]));
  assert.deepEqual(miss, [['kar-miss2', B.lines[2].ans, '⏱ Too late'], ['kar-miss3', B.lines[3].ans, '✗ You: ' + wrong3]], 'K11 layer 2: only the lines with a ✗ / ⏱ blank, each with the right word');
  await house(); await shot('end-2');
  await H.fit(t, { key: 'kar' });
  await p.click('#kar-back1'); assert.ok(await p.$('#kar-score'), 'K11: ⬅ back to layer 1');
  await p.click('#kar-missbtn');

  // ---- ↻ Missed only: just those lines, music from each line's start, practice = no score / ⭐ / 🏆 / log ----------------------------
  const logsBefore = (await t.logs()).length;
  await p.click('#kar-practice');
  r = await R(); assert.deepEqual([r.practice, r.items.map((x) => x.line)], [true, [2, 3]], 'K11: ↻ Missed only plays just the missed lines');
  assert.equal(await p.evaluate(() => Math.round(KAR._aud().currentTime * 1000)), B.lines[2].start, "K11: music from the line's start");
  assert.match(await txt('#kar-title'), /^↻ Missed only · /);
  await at(B.lines[2].start + 10); await tapWord(2, B.lines[2].ans);
  assert.equal(await txt('#kar-sc'), '✓ 1 / 2', 'K11 practice: ✓ count, no score');
  await at(B.lines[2].end - 10);
  assert.equal(await p.evaluate(() => Math.round(KAR._aud().currentTime * 1000)), B.lines[3].start, "K11: at the line's end the music jumps to the next missed line's start");
  await at(B.lines[3].start + 10); await tapWord(3, B.lines[3].ans);
  await at(B.lines[3].end - 10);
  assert.equal(await txt('#kar-pscore b'), '✓ 2 / 2'); assert.match(await txt('#kar-pscore small'), /no score, no ⭐, no 🏆/, 'K11: practice: no score, no ⭐, no 🏆');
  const after = (await t.logs()).slice(logsBefore);
  assert.ok(after.every((x) => x.id === play1.id), 'K11: practice writes no log (only the finished song\'s own doc is seen again) ' + JSON.stringify(after.map((x) => x.id)));
  assert.equal((await t.lastPlay()).id, play1.id);
  assert.deepEqual(JSON.parse(await p.evaluate(() => localStorage.getItem('karBest'))), { 'label-l2': { s: score, r: 6, n: 8 } }, 'K11: practice gives no ⭐');
  await shot('practice-end');
  await p.click('#kar-back1');

  // ---- K10: ✕ mid-song = no score, no log --------------------------------------------------------------------------------------------
  await p.click('#kar-again');
  r = await R(); assert.equal(r.score, 0, '↻ Play again starts the song over');
  const id2 = await p.evaluate(() => KAR._run().items && KAR.K.spec.log(KAR.K).id);
  await at(B.lines[0].start); await tapWord(0, B.lines[0].ans);
  await p.click('#kar-close');
  assert.equal(await p.isVisible('#karModal'), false);
  assert.equal(await p.evaluate(() => KAR._run()), null, 'K10: ✕ ends the song');
  assert.equal((await t.played()).slice(-1)[0], 'stop', 'K10: ✕ stops the music');
  assert.ok(!(await t.logs()).some((x) => x.id === id2 && x.done), 'K10 + K12: a song left early is not logged');
  assert.equal((await t.lastPlay()).id, play1.id);

  // ---- K11 the safety note: course line 7 → 1669; an Easy song left to run out = every blank ⏱ ----------------------------------------
  await p.evaluate(() => karaokeOpen());
  await p.click('#kar-song-course'); await p.click('#kar-lv1');
  await p.click('#kar-start');
  r = await R(); assert.ok(r.items.length === 4 && r.items.every((x) => x.choices.length === 3), 'K4 + K5: Easy = 4 blanks, 3 buttons');
  const CD = await p.evaluate(() => KarSongs.build(KarSongs.get('course')).dur);
  await at(CD);
  assert.equal(await txt('#kar-right'), '✓ 0 / 4 · best combo ×0');
  assert.equal(await p.$('#kar-best.nb') !== null, true, 'K11: a first song on this level is a new best');
  const play2 = await t.lastPlay(); assert.deepEqual([play2.mode, play2.score, play2.win], ['course-l1', '0', 'l'], 'K12: the second song is its own doc');
  await p.click('#kar-missbtn');
  assert.match(await txt('#kar-miss6 .nt'), /1669/, 'K11: swelling of the face / trouble breathing → call 1669 (course line 7 · index 6)');
  assert.ok(await p.$eval('#kar-miss6 .nt', (e) => /call 1669/.test(e.title) && /[가-힯]/.test(e.title)), 'K14: the Thai note hovers in English · Korean');
  await shot('note-1669');
  await H.fit(t, { key: 'kar' });

  await t.done('karaoke-qa: OK — 🎤 KARA-O (K1–K14): wiring (rules, 🏆 best per song + level, season quiet, no microphone); the 19th tile (EN + TH + KR + 👥 1, 👤 1 badge, 🔒 LV.2); the 6-line tour; header; lobby (3 songs, 🥄 levels, no seats, 4 / 8 blanks); a Medium song on the audio clock: buttons from the line start, 3·2·1 + ticks, late at the blank, first tap only, 100 + 10 × combo (cap 200), ❓ pause / resume from the audio time, 🔇 runs with the beat bar, app switch; layer 1 + 2, one game_plays, ⭐ karBest; ↻ Missed only (no score / ⭐ / log); ✕ = no log; the 1669 note; 320 / 360 px fit');
})().catch((e) => { console.error(e); process.exit(1); });
