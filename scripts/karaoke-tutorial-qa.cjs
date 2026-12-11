// V101.522 🎤 KARA-O · the step tutorial (karaoke-anim.js, KarAnim on game-tutor.js; owner-approved script 2026-12-11, voice Botnoi
// Ava, docs/features/karaoke-tutorial.md) on the REAL index.html, 390×844 touch phone (+ 320 px, an iPad and a PC for the fit).
// One assert per rule T1–T7 (each message quotes the rule), the captions = the doc's tables (EN on screen, title EN · TH · KR), the
// fixture (Read It First, 🥄 Easy: lines 1 ✓ · 4 ⏱ · 6 ✓ · 7 ✓ → 310, ✓ 3 / 4, best combo ×2), nothing logged or saved, ⏭ / ↺ rebuild
// the same picture, reduced motion, 📄 Rules = the tour and back, ✕ for good, ❓ replays; ▸ Try it: line 6 and line 7 with no clock
// (wrong = hint, the 2nd = the answer + Next ▸), line 8 on the real clock once (late = red + b8 + ↺ Again / Next ▸; right = b7),
// "Ready!" → ▸ Play. KARA_SHOTS=<dir> saves a3 · a5 · a7 · Try it stage 1 at 390 px and PC width.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./lib/game-kit-harness.cjs');
const SHOTS = process.env.KARA_SHOTS || '';
const { TH, KO, ROOT } = H;

// ---- the wiring: index.html loads the engine, the songs and the game before the tutorial; one version
const html = fs.readFileSync(path.resolve(ROOT, 'public/index.html'), 'utf8');
const at = (f) => html.indexOf('<script src="' + f + '?v=V');
assert.ok(at('game-tutor.js') > 0 && at('game-tutor.js') < at('karaoke-anim.js') && at('karaoke-songs.js') < at('karaoke-anim.js') && at('karaoke.js') < at('karaoke-anim.js'), 'game-tutor.js, karaoke-songs.js, karaoke.js, then karaoke-anim.js');
const ver = (html.match(/<title>Internship Portfolio \((V\d+\.\d+)\)<\/title>/) || [])[1];
// V101.523: both carry a cache-busting ?v=, not pinned to the title (the title moves with every later PR)
assert.ok(ver && /karaoke-anim\.js\?v=V\d+\.\d+"/.test(html) && /karaoke\.js\?v=V\d+\.\d+"/.test(html), 'karaoke.js and karaoke-anim.js carry a ?v= version');
const anim = fs.readFileSync(path.resolve(ROOT, 'public/karaoke-anim.js'), 'utf8');
const VOICES = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8'];
for (const f of VOICES) assert.ok(anim.includes("'" + f + "'"), 'karaoke-anim.js uses the voice ' + f);
const HAVE = VOICES.filter((f) => fs.existsSync(path.resolve(ROOT, 'public/karaoke-voice/' + f + '.mp3')));

// ---- the doc's tables: A (a1–a8: EN<br>KR | TH), B (the stage prompts **EN** / KR) and the Try it voices (b1–b8)
const doc = fs.readFileSync(path.resolve(ROOT, 'docs/features/karaoke-tutorial.md'), 'utf8');
const rowsA = {}, rowsB = [], said = {};
for (const ln of doc.split(/\r?\n/)) {
  let m = ln.match(/^\| (a\d) \|[^|]*\| (.+?)<br>(.+?) \| (.+?) \|$/); if (m) rowsA[m[1]] = [m[2], m[4], m[3]];
  m = ln.match(/^\| (?:\d|Done) \| \*\*(.+?)\*\* \/ (\S.*?[.!])(?= |$)/); if (m) rowsB.push([m[1], m[2]]);
  m = ln.match(/^\| (b\d) \| (.+?) \|$/); if (m) said[m[1]] = m[2];
}
assert.equal(Object.keys(rowsA).length, 8, 'the doc has 8 demo steps'); assert.equal(rowsB.length, 4, 'the doc has 3 Try it stages + Done'); assert.equal(Object.keys(said).length, 8, 'the doc has b1–b8');
const qcap = (c) => [c[0], c[1].startsWith(c[0] + ' · ') ? c[1].slice(c[0].length + 3) : c[1], c[2]];   // [EN, TH, KR] from [EN, EN · TH, KR]

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const mk = async (o = {}) => {
    const t = await H.open({ kit: false, local: Object.assign({ karSound: 'on', karTourSeen: '1', karSong: 'course', karLevel: '2' }, o.local || {}), viewport: o.viewport, pc: o.pc });
    if (o.reduced) await t.page.emulateMedia({ reducedMotion: 'reduce' });
    await t.page.evaluate(() => {
      window.__voice = () => window.__auds.filter((a) => /karaoke-voice\/[ab]\d/.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__cues = []; const c = KAR.K.cue; KAR.K.cue = function (k) { window.__cues.push(k); return c.apply(this, arguments); };
    });
    return t;
  };
  const t = await mk(), p = t.page;
  const v = () => p.evaluate(() => ({ i: KarAnim._i(), tri: KarAnim._try(), wait: KarAnim._wait(), shown: KarAnim._shown(), miss: KarAnim._miss(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: (document.getElementById('kara-cap') || {}).textContent, title: (document.getElementById('kara-cap') || {}).title }));
  const hl = (q) => p.$eval('#kara ' + q, (e) => e.classList.contains('kara-hl'));
  const txt = (q) => p.$eval('#kara ' + q, (e) => e.textContent.replace(/\s+/g, ' ').trim());
  const cls = (q) => p.$eval('#kara ' + q, (e) => e.className.replace(' kara-hl', ''));
  const words = () => p.$$eval('#kara #kar-ch button', (b) => b.map((x) => x.textContent));
  const track = () => p.evaluate(() => window.__played.filter((s) => /karaoke\/\w+\.mp3/.test(s)).length);   // the backing track
  const inert = () => p.evaluate(() => [window.__logs.filter((x) => x.g === 'karaoke').length, localStorage.getItem('karBest'), localStorage.getItem('karSong'), localStorage.getItem('karLevel'), !!KAR._run(), !!KAR._res(), Object.keys(localStorage).filter((k) => /^kar/.test(k) && !/^kar(AnimSeen|Sound|TourSeen)$/.test(k)).sort().join()]);
  const INERT = [0, null, 'course', '2', false, false, 'karLevel,karSong'];
  const shot = (n) => (SHOTS ? p.screenshot({ path: path.join(SHOTS, n + '-390.png') }) : null);
  const pic = () => p.evaluate(() => { const r = document.querySelector('#kara > .kar'); return r ? r.innerHTML.replace(/ kara-hl/g, '') : ''; });   // the game's screen, without the marks
  const endStep = async (k) => { await p.evaluate(() => window.__end()); await p.waitForFunction((k) => KarAnim._i() === k, k, { timeout: 4000 }); };

  // ---- T1: the first open waits on ▶ Start tutorial
  await p.evaluate(() => karaokeOpen());
  let s = await v();
  assert.ok(await p.isVisible('#kara') && await p.isVisible('#kara-start') && await p.isVisible('#kara-rules') && await p.isVisible('#kara-skip') && s.wait && s.i === 0 && s.voice === null
    && await p.evaluate(() => KarAnim._played().length === 0 && document.getElementById('kara').classList.contains('still')),
    'T1. The tutorial never starts by itself: first open waits on `▶ Start tutorial`.');
  assert.ok(!(await p.isVisible('#kara #kar-help')), '❓ is hidden while it shows');
  assert.ok(await p.isVisible('#kara #kar-songs') && await hl('#kar-songs') && (await cls('#kar-song-label')).includes('on'), 'step 1 on the real lobby: Read It First is picked, the songs marked');
  const look = () => p.evaluate(() => JSON.stringify([KarAnim._i(), KarAnim._wait(), KarAnim._played(), document.getElementById('kara').innerHTML]));
  const before = await look(); await p.waitForTimeout(2500); assert.equal(await look(), before, '2.5 s later: the same, nothing played');
  await p.evaluate(() => { KAR.pick('ask'); KAR.K.set('lv', 3); KAR.K.start(); KAR.tap(0); KAR.layer(2); KAR.practice(); });
  assert.deepEqual(await inert(), INERT, 'taps on the demo lobby change nothing and start no song');
  assert.equal((await v()).i, 0);
  await p.click('#kara-rules'); assert.ok(await p.isVisible('#kar-tour'), '📄 Rules = the one-page tour');
  await p.click('#kar-tnext'); assert.ok(await p.isVisible('#kara-start'), 'its ▸ Start comes back to the tutorial, still waiting');
  await p.evaluate(() => localStorage.removeItem('karAnimSeen'));
  assert.deepEqual(await p.evaluate(() => { document.getElementById('kara-start').click(); return [((window.__voice() || {}).src || '').replace(/^.*\//, ''), KarAnim._wait()]; }), ['a1.mp3', false], 'the tap plays a1 inside it');

  // ---- A: 8 steps, each voice, caption = the doc, its place marked; the picture at the step's start and after its voice
  const pics = [];
  for (let k = 0; k < 8; k++) {
    s = await v(); const f = 'a' + (k + 1);
    assert.equal(s.i, k, 'step ' + (k + 1)); assert.equal(s.voice, f + '.mp3', 'step ' + (k + 1) + ' says ' + f);
    assert.deepEqual(qcap(await p.evaluate((k) => KarAnim._steps[k].cap, k)), rowsA[f], f + ': the caption = the doc (EN · TH · KR)');
    assert.equal(s.cap, rowsA[f][0]); assert.equal(s.title, rowsA[f][1] + '\n' + rowsA[f][2], f + ': the title is TH · KR'); assert.equal(await txt('#kara-sub'), rowsA[f][1], f + ': the Thai subtitle under the English caption = the teacher line');
    if (k === 0) { await endStep(1); continue; }
    if (k === 1) {
      assert.ok(await hl('#kar-lyr') && await hl('#kar-beat'), 'a2 marks the lyrics and the beat');
      assert.equal(await p.$$eval('#kara #kar-lyr .kar-ln', (l) => l.length), 2, 'two lyric lines');
      assert.equal(await txt('#kar-cur .w.on'), 'หยิบ', 'the lit word = the first word of line 1');
      assert.match(await txt('#kar-title'), /^อ่านฉลากก่อนใช้|Read It First|·/);
    }
    if (k === 2) {
      assert.ok(await hl('#kar-bk0') && await hl('#kar-ch'), 'a3 marks the blank and the word buttons');
      assert.equal(await txt('#kar-bk0'), '____'); assert.deepEqual((await words()).sort(), ['ทิ้งซอง', 'อ่านฉลาก', 'อ่านราคา'].sort(), 'a3: อ่านฉลาก · ทิ้งซอง · อ่านราคา');
      await shot('a3');
    }
    if (k === 3) {
      assert.deepEqual([await txt('#kar-bk0'), (await cls('#kar-bk0')).includes('cnt')], ['3', true], 'a4 starts on 3');
      await p.waitForTimeout(2000);
      assert.equal(await txt('#kar-bk0'), '1', 'then 2, then 1');
      assert.equal(await p.evaluate(() => window.__cues.filter((c) => c === 'tick').length), 3, 'one soft tick per count');
    }
    if (k === 4) {
      assert.ok(await hl('#kar-ch'), 'a5 marks the buttons'); await p.waitForTimeout(1500);
      assert.deepEqual([await txt('#kar-bk0'), await cls('#kar-bk0'), await txt('#kar-msg'), await txt('#kar-sc')], ['อ่านฉลาก', 'kar-bk ok', '✓ +100', '⭐ 100 · ×1'], 'a5: the teacher taps อ่านฉลาก: green, +100, combo 1');
      await shot('a5');
    }
    if (k === 5) {
      assert.equal(await txt('#kar-sc'), '⭐ 100 · ×1'); assert.equal(await txt('#kar-bk3'), '3', 'a6: line 4 counts');
      await p.waitForTimeout(3000);
      assert.deepEqual([await txt('#kar-bk3'), await cls('#kar-bk3'), await txt('#kar-msg'), await txt('#kar-sc')], ['ห้ามขับ', 'kar-bk bad', '⏱ Too late · ห้ามขับ', '⭐ 100 · ×0'], 'a6: the count ends: the right word in red, ⏱, combo 0');
    }
    if (k === 6) {
      assert.deepEqual([await txt('#kar-pts'), await txt('#kar-right')], ['310', '✓ 3 / 4 · best combo ×2'], 'the fixture: 100 + 0 + 100 + 110 = 310, ✓ 3 / 4, best combo 2');
      assert.ok(await hl('#kar-score') && await p.isVisible('#kara #kar-best') && await p.isVisible('#kara #kar-missbtn'), 'a7: the score, ⭐, 📜 Missed words');
      await shot('a7');
      await p.waitForTimeout(3200);
      assert.deepEqual(await p.$$eval('#kara #kar-miss > div', (d) => d.map((x) => x.id)), ['kar-miss3'], '📜 layer 2: the ห้ามขับ line only'); assert.ok(await hl('#kar-miss3'));
    }
    if (k === 7) {
      assert.ok(await hl('#kar-practice'), 'a8 marks ↻ Missed only'); await p.waitForTimeout(3300);
      assert.ok(await hl('#kar-lv3') && (await cls('#kar-lv3')).includes('on'), 'then 🥄🥄🥄 in the lobby');
      assert.ok(await p.isVisible('#kara-play') && await p.isVisible('#kara-try'), 'after a8: ▸ Play and ▸ Try it');
    }
    if (k < 7) await endStep(k + 1);
  }
  // T2: no backing track in A; ⏭ / ↺ rebuild the same picture
  const same = [];
  for (let k = 1; k < 8; k++) {
    const a = await p.evaluate((k) => { KarAnim.restart(); for (let n = 0; n < k; n++) KarAnim.next(); return document.querySelector('#kara > .kar').innerHTML.replace(/ kara-hl/g, ''); }, k);
    await p.waitForTimeout(150);
    const b = await p.evaluate((k) => { KarAnim.next(); KarAnim.restart(); for (let n = 0; n < k; n++) KarAnim.next(); return document.querySelector('#kara > .kar').innerHTML.replace(/ kara-hl/g, ''); }, k);
    same.push(a === b && a.length > 100);
  }
  const frozen = await p.evaluate(() => { KarAnim.restart(); KarAnim.next(); KarAnim.next(); KarAnim.next(); KarAnim.next(); return [KarAnim._st().t, document.getElementById('kar-sc').textContent, document.getElementById('kar-bk0').textContent]; });
  assert.ok((await track()) === 0 && same.every(Boolean) && !(await p.evaluate(() => KAR._aud())) && frozen[0] === 10000 && frozen[1] === '⭐ 0 · ×0' && frozen[2] === '1',
    'T2. During A no backing track plays; the screen shows fixed song times; `⏭` / `↺` rebuild the same picture from the step (score, combo, colours, count). (' + JSON.stringify([await track(), same, frozen]) + ')');
  await p.evaluate(() => KarAnim.pause()); assert.equal((await v()).voice, null, '⏸ stops the voice'); await p.evaluate(() => KarAnim.pause()); assert.equal((await v()).voice, 'a5.mp3', '▶ goes on');

  // ---- B: ▸ Try it
  await p.evaluate(() => { for (let n = 0; n < 8; n++) KarAnim.next(); });
  await p.click('#kara-try');
  s = await v();
  assert.deepEqual([s.tri, s.cap, s.voice], [0, rowsB[0][0], 'b1.mp3'], 'stage 1: ' + rowsB[0][0] + ' (b1)');
  assert.equal(s.title, said.b1 + '\n' + rowsB[0][1], 'stage 1 title TH (b1) · KR'); assert.equal(await txt('#kara-sub'), said.b1, 'stage 1 Thai subtitle = b1');
  assert.match(await txt('#kar-cur'), /ยาที่เขียนว่า\s*____\s*ห้ามเอามากิน/, 'line 6: ยาที่เขียนว่า [____] ห้ามเอามากิน');
  assert.equal((await words()).length, 3, '3 buttons');
  assert.ok(await hl('#kar-ch'), 'stage 1 marks the buttons');
  await shot('try1');
  const w6 = await words(), r6 = w6.indexOf('ใช้ภายนอก'), x6 = [0, 1, 2].filter((i) => i !== r6);
  await p.waitForTimeout(1500);
  const noClock1 = await p.evaluate(() => [KarAnim._st().t, KAR._demo.liveOn()]);
  await p.click('#kara #kar-c' + x6[0]); s = await v();
  const hint1 = [s.tri, s.miss, s.cap, s.voice, await p.$eval('#kara #kar-c' + x6[0], (b) => b.disabled && b.classList.contains('bad'))];
  await p.click('#kara #kar-c' + x6[1]); s = await v();
  const rev1 = [s.tri, s.shown, await txt('#kar-bk5'), await cls('#kar-bk5'), await hl('#kar-c' + r6), await p.isVisible('#kara-tnext')];
  assert.deepEqual(hint1, [0, 1, 'Read the end of the line again: which medicine must never be eaten?', 'b3.mp3', true], 'a miss: ✗ on that button, hint b3, still stage 1');
  assert.deepEqual(rev1, [0, true, 'ใช้ภายนอก', 'kar-bk ok', true, true], 'the 2nd miss: ใช้ภายนอก filled and marked, Next ▸');
  await p.click('#kara-tnext'); s = await v();
  assert.deepEqual([s.tri, s.cap, s.voice], [1, rowsB[1][0], 'b4.mp3'], 'stage 2: ' + rowsB[1][0] + ' (b4; no b2 after a shown answer)');
  const c0 = await txt('#kar-bk6'); await p.waitForTimeout(1300); const c1 = await txt('#kar-bk6'); await p.waitForTimeout(1200); const c2 = await txt('#kar-bk6');
  assert.ok(/^[123]$/.test(c0) && c0 !== c1 && c1 !== c2, 'the count loops slowly (' + [c0, c1, c2] + ')');
  await p.waitForTimeout(2600); const noClock2 = [await p.evaluate(() => KarAnim._try()), await p.evaluate(() => KAR._demo.liveOn()), await txt('#kar-bk6')];
  const w7 = await words(), r7 = w7.indexOf('วันหมดอายุ'), x7 = [0, 1, 2].find((i) => i !== r7);
  await p.click('#kara #kar-c' + x7); s = await v(); const hint2 = [s.tri, s.cap, s.voice];
  assert.deepEqual(hint2, [1, 'Before you use a medicine, check the date it runs out. Try again.', 'b5.mp3'], 'stage 2 miss: hint b5');
  await p.click('#kara #kar-c' + r7); s = await v();
  assert.deepEqual([s.tri, s.cap, s.voice, await txt('#kar-sc')], [2, rowsB[2][0], 'b6.mp3', '⭐ 210 · ×2'], 'วันหมดอายุ → green, combo 2; stage 3: ' + rowsB[2][0] + ' (b6)');
  assert.ok(noClock1[0] === 55938 && !noClock1[1] && noClock2[0] === 1 && !noClock2[1] && /^[123]$/.test(noClock2[2]) && await p.evaluate(() => !KAR._demo.liveOn()) && (await track()) === 0,
    'T4. Try it stages 1–2 have no clock (the window never closes) …');
  await p.waitForTimeout(600); assert.equal(await p.evaluate(() => KAR._demo.liveOn()), false, 'the music waits while the teacher speaks (b6)');
  await p.evaluate(() => window.__end()); await p.waitForFunction(() => KAR._demo.liveOn(), null, { timeout: 3000 });
  const live = await p.evaluate(() => { const a = KAR._demo.liveAud(); return [a.src, a.currentTime, !a.paused]; });
  assert.deepEqual(live, ['karaoke/label.mp3', 72.5, true], 'then line 8 plays on the real music from the end of line 7');
  await p.evaluate(() => { KAR._demo.liveAud().currentTime = 75.7; }); await p.waitForTimeout(200);
  assert.deepEqual((await words()).sort(), ['ข้างเตียง', 'ใกล้มือ', 'พ้นมือ'].sort(), 'line 8: พ้นมือ + two 🥄🥄 wrong words');
  assert.equal(await txt('#kar-bk7'), '3', 'the real clock counts 3 · 2 · 1');
  await p.evaluate(() => { KAR._demo.liveAud().currentTime = 77.6; }); await p.waitForTimeout(250);
  s = await v();
  const late = [s.tri, s.cap, s.voice, await txt('#kar-bk7'), await cls('#kar-bk7'), await p.isVisible('#kara-again1'), await p.isVisible('#kara-next'), await p.evaluate(() => KAR._demo.liveOn())];
  assert.deepEqual(late, [2, 'A little late. ↺ Again, or Next ▸.', 'b8.mp3', 'พ้นมือ', 'kar-bk bad', true, true, false], 'late: red as in the game, b8, ↺ Again / Next ▸, the music stops');
  await p.click('#kara-again1'); await p.waitForTimeout(100);
  assert.deepEqual([await txt('#kar-bk7'), await p.evaluate(() => KAR._demo.liveOn()), await txt('#kar-sc')], ['____', true, '⭐ 210 · ×2'], '↺ Again: the line once more, the score as before');
  assert.ok(await p.evaluate(() => KAR._demo.liveAud().currentTime === 72.5 && window.__played.filter((s) => /karaoke\/label\.mp3/.test(s)).length === 2) && (await track()) === 2,
    'T4. … stage 3 uses the real clock for one line only.');
  await p.evaluate(() => { KAR._demo.liveAud().currentTime = 75.8; }); await p.waitForTimeout(200);
  await p.click('#kara #kar-c' + (await words()).indexOf('พ้นมือ')); s = await v();
  assert.deepEqual([s.tri, s.cap, s.voice, await p.isVisible('#kara-play'), await p.evaluate(() => KAR._demo.liveOn())], [3, rowsB[3][0], 'b7.mp3', true, false], 'in time → green, b7, "Ready!" with ▸ Play');
  assert.equal(await txt('#kar-sc'), '⭐ 330 · ×3');
  await p.click('#kara-play');
  assert.ok(await p.isVisible('#kar-start') && !(await p.$('#kara')) && await p.evaluate(() => localStorage.getItem('karAnimSeen') === '1' && !KarAnim.active()), '▸ Play → the lobby, for good');
  assert.deepEqual(await inert(), INERT, 'T3. Demo and Try it write nothing: no `game_plays`, no ⭐ best, no 🏆, no `GameLog`, and the picked song and level stay as they were.');
  assert.ok(await p.$eval('#kar-song-course', (e) => e.classList.contains('on')), 'the lobby shows the player\'s own song again');

  // T5 (both no-clock stages): a wrong tap never advances; the second miss shows the answer
  await p.evaluate(() => { KAR.K.help(); for (let n = 0; n < 8; n++) KarAnim.next(); KarAnim.tryIt(); });
  assert.equal((await v()).tri, 0, '❓ replays it (Try it again)');
  const ww = await words(), rr = ww.indexOf('ใช้ภายนอก'), xx = [0, 1, 2].filter((i) => i !== rr);
  await p.click('#kara #kar-c' + xx[0]); const t5a = await v(); await p.evaluate((i) => KAR.tap(i), xx[0]); const t5b = await v();
  await p.click('#kara #kar-c' + xx[1]); const t5c = await v();
  assert.ok(t5a.tri === 0 && t5b.tri === 0 && t5b.miss === 1 && t5c.tri === 0 && t5c.shown && await txt('#kar-bk5') === 'ใช้ภายนอก',
    'T5. A wrong Try it tap never advances; the second miss shows the answer.');
  // the right first tap: b2 then b4; line 8 wrong word: red, b8; Next ▸ → Ready! with no b7
  await p.evaluate(() => { KarAnim.tryIt(); });
  await p.click('#kara #kar-c' + (await words()).indexOf('ใช้ภายนอก')); s = await v();
  assert.deepEqual([s.tri, s.voice, await txt('#kar-sc')], [1, 'b2.mp3', '⭐ 100 · ×1'], 'ใช้ภายนอก → green, +100, b2 …');
  await p.evaluate(() => window.__end()); assert.equal((await v()).voice, 'b4.mp3', '… then b4');
  await p.click('#kara #kar-c' + (await words()).indexOf('วันหมดอายุ'));
  await p.evaluate(() => window.__end()); await p.waitForFunction(() => KAR._demo.liveOn(), null, { timeout: 3000 });
  await p.evaluate(() => { KAR._demo.liveAud().currentTime = 75.3; }); await p.waitForTimeout(200);
  await p.click('#kara #kar-c' + (await words()).indexOf('ใกล้มือ')); s = await v();
  assert.deepEqual([s.tri, s.voice, await cls('#kar-bk7'), await txt('#kar-msg')], [2, 'b8.mp3', 'kar-bk bad', '✗ พ้นมือ'], 'a wrong word on line 8: red as in the game, b8');
  await p.click('#kara-next'); s = await v();
  assert.deepEqual([s.tri, s.voice], [3, null], 'Next ▸ → Ready! (no b7)');
  await p.click('#kara-skip');
  assert.deepEqual(await inert(), INERT, 'still nothing written');
  // ✕ on the header ends it for good; the next open is the lobby; a real song starts clean
  await p.evaluate(() => { localStorage.removeItem('karAnimSeen'); KAR.K.close(); karaokeOpen(); });
  assert.ok(await p.isVisible('#kara-start'), 'unseen: the first open shows it again');
  await p.click('#kar-close'); assert.ok(await p.evaluate(() => !KarAnim.active() && localStorage.getItem('karAnimSeen') === '1'), '✕ (the game) ends it for good');
  await p.evaluate(() => karaokeOpen()); assert.ok(!(await p.$('#kara')) && await p.isVisible('#kar-start'), 'seen: the lobby');
  await p.evaluate(() => KAR._manual(true)); await p.click('#kar-start');
  assert.ok(await p.evaluate(() => !!KAR._run() && KAR._run().s.id === 'course' && KAR._run().lv === 2 && KAR._run().score === 0), 'a real song starts clean (the player\'s song and level)');
  await p.evaluate(() => KAR.K.close());

  // T7: captions English; every caption title English · Thai · Korean; the voice is Thai
  const caps = await p.evaluate(() => {
    const out = KarAnim._steps.map((s) => s.cap); return out;
  });
  const tryCaps = [rowsB.map((r) => r[0])];
  const okCaps = caps.every((c) => !TH.test(c[0]) && !c[1].startsWith(c[0]) && TH.test(c[1]) && !/[A-Za-z]{3}/.test(c[1].replace(/Next|Play/g, '')) && KO.test(c[2]));
  const played = await p.evaluate(() => KarAnim._played());
  assert.ok(okCaps && tryCaps[0].every((c) => !TH.test(c)) && played.every((f) => /^karaoke-voice\/[ab]\d\.mp3$/.test(f)) && Object.values(said).every((x) => TH.test(x)),
    'T7. Captions English; every caption title English · Thai · Korean; the voice is Thai.');
  assert.deepEqual(t.errors, []);
  await t.browser.close();

  // ---- reduced motion: still, no animation; the steps still walk
  {
    const r = await mk({ reduced: true });
    await r.page.evaluate(() => { karaokeOpen(); KarAnim.begin(); KarAnim.next(); });
    const st = await r.page.evaluate(() => { const e = document.getElementById('kara'); const b = document.querySelector('#kara .kar-bk'); return [e.classList.contains('still'), getComputedStyle(b).animationName, KarAnim._i()]; });
    assert.deepEqual(st, [true, 'none', 1], 'reduced motion: the tutorial runs still (no pop, no glow)');
    await r.page.emulateMedia({ reducedMotion: 'no-preference' }); await r.page.evaluate(() => { KarAnim.restart(); KarAnim.next(); });
    assert.deepEqual(await r.page.evaluate(() => [document.getElementById('kara').classList.contains('still'), getComputedStyle(document.querySelector('#kara .kar-bk')).animationName]), [false, 'kara-pop'], 'without it: the pop plays');
    assert.deepEqual(r.errors, []); await r.browser.close();
  }

  // ---- T6: 320 / 390 px and iPad (+ a PC): the caption box and the word buttons both reachable, buttons ≥ 44 px
  const fit = [];
  for (const [w, h, pc] of [[320, 640], [390, 844], [820, 1180], [1280, 800, true]]) {
    const r = await mk({ viewport: { width: w, height: h }, pc });
    for (const stage of ['a3', 'a8', 'try1', 'try3']) {
      await r.page.evaluate((stage) => {
        localStorage.removeItem('karAnimSeen'); karaokeOpen(); KarAnim.begin();
        if (stage === 'a3') { KarAnim.next(); KarAnim.next(); }
        if (stage !== 'a3') for (let k = 0; k < 7; k++) KarAnim.next();
        if (stage.startsWith('try')) KarAnim.tryIt();
      }, stage);
      if (stage === 'try3') {
        await r.page.evaluate(() => { const ch = (w) => [...document.querySelectorAll('#kara #kar-ch button')].find((b) => b.textContent === w).click(); ch('ใช้ภายนอก'); ch('วันหมดอายุ'); window.__end(); });
        await r.page.waitForFunction(() => KAR._demo.liveOn(), null, { timeout: 3000 });
        await r.page.evaluate(() => { KAR._demo.liveAud().currentTime = 77.6; }); await r.page.waitForTimeout(250);
      }
      const m = await r.page.evaluate(() => {
        const box = (e) => { const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right, h: b.height }; };
        const over = (x, y) => x.t < y.b - 1 && y.t < x.b - 1 && x.l < y.r - 1 && y.l < x.r - 1;
        const bar = document.getElementById('kara-bar'), btns = [...document.querySelectorAll('#kara #kar-ch button, #kara .kar-songs button, #kara #kar-practice, #kara-bar button')];
        const hidden = btns.filter((e) => { e.scrollIntoView({ block: 'center' }); const b = box(e); return over(box(bar), b) && !bar.contains(e) || b.t < 0 || b.b > innerHeight + 1; }).map((e) => e.id || e.textContent);
        bar.scrollIntoView({ block: 'end' }); const cb = box(document.getElementById('kara-cap'));
        const small = [...document.querySelectorAll('#kara #kar-ch button, #kara .kar-songs button, #kara #kar-practice, #kara-bar .kar-go, #kara-bar .kara-back')].filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.id || e.textContent);
        const wide = [...document.querySelectorAll('#kara button')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1); }).length;
        return { hidden, small, wide, cap: cb.t >= 0 && cb.b <= innerHeight, n: document.querySelectorAll('#kara #kar-ch button').length };
      });
      fit.push([w + ' ' + stage, m]);
      if (SHOTS && w === 1280 && ['a3', 'try1'].includes(stage)) await r.page.screenshot({ path: path.join(SHOTS, stage + '-pc.png') });
      await r.page.evaluate(() => { KarAnim.stop(true); KAR.K.close(); });
    }
    if (SHOTS && w === 1280) {   // a5 · a7 at PC width
      for (const [n, k, wait] of [['a5', 4, 1500], ['a7', 6, 300]]) {
        await r.page.evaluate((k) => { localStorage.removeItem('karAnimSeen'); karaokeOpen(); KarAnim.begin(); for (let n = 0; n < k; n++) KarAnim.next(); }, k);
        await r.page.waitForTimeout(wait); await r.page.screenshot({ path: path.join(SHOTS, n + '-pc.png') });
        await r.page.evaluate(() => { KarAnim.stop(true); KAR.K.close(); });
      }
    }
    assert.deepEqual(r.errors, []); await r.browser.close();
  }
  const bad = fit.filter(([, m]) => m.hidden.length || m.small.length || m.wide || !m.cap);
  assert.ok(bad.length === 0 && fit.filter(([n]) => /try/.test(n)).every(([, m]) => m.n === 3),
    'T6. 320 / 390 px and iPad: the caption box and the word buttons are both reachable; buttons stay ≥ 44 px. ' + JSON.stringify(bad));

  console.log('karaoke-tutorial-qa: OK — T1 waits on ▶ Start tutorial (📄 Rules = the tour and back, demo taps inert) · 8 steps a1…a8 = the doc (EN + the Thai subtitle, title TH · KR), each marking its place on the real song screen (songs → 🥄 · lyrics + beat · blank + buttons · 3 · 2 · 1 + ticks · อ่านฉลาก +100 ×1 · ห้ามขับ ⏱ red ×0 · 310 · ✓ 3 / 4 · ×2 → 📜 · ↻ → 🥄🥄🥄) · T2 frozen, no backing track, ⏭ / ↺ same picture · ⏸ ▶ · Try it: line 6 / line 7 no clock (b3 · b5 hints, 2nd miss = answer + Next ▸, b2 → b4), line 8 on the real clock once (late / wrong = red + b8, ↺ Again once, Next ▸; right = b7) → Ready! ▸ Play · T3 nothing written (game_plays, ⭐, 🏆, GameLog, karSong, karLevel) · T5 · T6 320 / 390 / iPad / PC · T7 · reduced motion · ✕ for good, ❓ replays, a real song starts clean' + (HAVE.length === 16 ? '; all 16 voice files present' : '; voice files present: ' + (HAVE.join(' ') || 'none') + ' (the rest fall back to the engine)'));
})().catch((e) => { console.error(e); process.exit(1); });
