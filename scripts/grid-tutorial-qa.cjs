// V101.511 ♟ Blind Grid · step tutorial QA (docs/features/grid-tutorial.md, public/grid-anim.js on public/game-tutor.js)
// Checks every rule 1–12 under "Checkable rules" on the REAL public/index.html at 390×844, 320×568, and 820×1180 (iPad).
// V101.540 one language (owner on PR #2674): the main run is Thai (bgrLang th: Thai buttons + captions only, the Thai voice);
// an English run checks English-only text, no Thai voice (steps move on by a reading pause) and no 🔈 Listen.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

// Script load order in index.html
const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const at = (f) => html.indexOf('<script src="' + f + '?v=V');
assert.ok(at('game-tutor.js') > 0 && at('game-tutor.js') < at('grid-anim.js') && at('grid-rules.js') < at('grid-anim.js') && at('grid.js') < at('grid-anim.js'), 'game-tutor.js, grid-rules.js, grid.js, then grid-anim.js');

const VOICES = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'];
const animSrc = fs.readFileSync(path.resolve('public/grid-anim.js'), 'utf8');
for (const f of VOICES) assert.ok(animSrc.includes("'" + f + "'"), 'grid-anim.js wires voice ' + f);
const HAVE = VOICES.every((f) => fs.existsSync(path.resolve('public/grid-voice/' + f + '.mp3')));
const TH = /[\u0E00-\u0E7F]/, KO = /[\uAC00-\uD7AF]/, TH_RE = TH;

// Rule 5, 6, 7, 8: verify pure GridRules legality + deterministic Stage 2 clash across all 3 Stage-1 outcomes (A2, A4, B3)
const GridRules = require(path.resolve('public/grid-rules.js'));
{
  const g = GridRules.create(42);
  const moves = [
    [{ sq: 12, sh: false }, { sq: 8, sh: false }],
    [{ sq: 7, sh: false },  { sq: 7, sh: false }],
    [{ sq: 11, sh: true },  { sq: 11, sh: false }],
    [{ sq: 16, sh: true },  { sq: 13, sh: false }],
    [{ sq: 20, sh: false }, { sq: 14, sh: false }],
    [{ sq: 17, sh: false }, { sq: 18, sh: true }],
    [{ sq: 22, sh: false }, { sq: 9, sh: false }],
    [{ sq: 21, sh: false }, { sq: 0, sh: false }],
    [{ sq: 10, sh: false }, { sq: 24, sh: false }],
    [{ sq: 3, sh: false },  { sq: 1, sh: true }],
    [{ sq: 4, sh: false },  { sq: 5, sh: false }],
    [{ sq: 23, sh: false }, { sq: 23, sh: false }]
  ];
  moves.forEach((m, i) => assert.ok(GridRules.play(g, m[0], m[1]), 'Rule 5 (Pure GridRules legality): demo round ' + (i + 1) + ' legal'));
  const res = GridRules.result(g);
  assert.deepEqual({ score: res.score, win: res.win }, { score: [8, 5], win: 0 }, 'Rule 5 (Pure GridRules legality): end result You 8 · Fox 5');

  for (const s1 of [5, 15, 11]) {
    const tg = GridRules.create(7);
    assert.ok(GridRules.play(tg, { sq: 10, sh: false }, { sq: 8, sh: false }));
    assert.ok(GridRules.play(tg, { sq: s1, sh: false }, { sq: 18, sh: false }));
    const v1 = GridRules.view(tg, 1);
    assert.equal('pick' in v1, false, 'Rule 4 (No hidden information leaked): GridRules.view(g, 1) has no pick field');
    const bp2 = GridRules.botPick(v1, 2);
    assert.deepEqual(bp2, { sq: 13, sh: false }, 'Rule 7 (Try-it Stage 2 deterministic clash without cheating): after ' + GridRules.label(s1) + ', botPick returns D3 no shield');
    assert.ok(GridRules.play(tg, { sq: 13, sh: true }, bp2));
    const reach = GridRules.reach(tg.board, 1, 5);
    const gains = Object.keys(reach.at).map(Number).filter((sq) => reach.at[sq].gain > 0);
    const bp3 = GridRules.botPick(GridRules.view(tg, 1), 2);
    assert.ok(gains.length >= 4 && !gains.includes(bp3.sq), 'Rule 8 (Try-it Stage 3 live GridRules.reach check): 4-5 valid squares, 0 collision with Fox botPick after ' + GridRules.label(s1));
  }
}

(async () => {
  const browser = await chromium.launch();
  const mk = async (vp, touch, refuseVoice, reducedMotion, lang) => {
    const page = await browser.newPage({ viewport: vp || { width: 390, height: 844 }, isMobile: touch !== false, hasTouch: touch !== false });
    if (reducedMotion) await page.emulateMedia({ reducedMotion: 'reduce' });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript((refuse) => {
      for (const k of ['internGuideSeen', 'journalTourSeen', 'snTourSeen', 'snAnimSeen', 'bgrTourSeen']) localStorage.setItem(k, '1');
      localStorage.setItem('intern_theme', 'off');
      localStorage.setItem('bgrSound', 'on');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }), initializeApp: () => {}, apps: [1] };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      window.__auds = [];
      window.Audio = function (src) {
        const a = {
          src: String(src || ''), loop: false, volume: 1, paused: true, onended: null,
          play() {
            if (refuse && /grid-voice\/[ab]\d/.test(this.src)) return Promise.reject(new Error('NotSupportedError'));
            this.paused = false; return Promise.resolve();
          },
          pause() { this.paused = true; }
        };
        window.__auds.push(a); return a;
      };
      window.__voice = () => window.__auds.filter((a) => /grid-voice\/[ab]\d/.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /grid-bgm/.test(a.src));
      window.__logged = [];
      let gl;
      Object.defineProperty(window, 'GameLog', { configurable: true, get: () => gl, set: (v) => { gl = v && Object.assign({}, v, { see: (game, x) => { window.__logged.push(game); return v.see(game, x); } }); } });
    }, !!refuseVoice);
    await page.addInitScript((l) => { if (l === 'none') { if (!sessionStorage.getItem('qaLang')) { sessionStorage.setItem('qaLang', '1'); localStorage.removeItem('bgrLang'); } } else localStorage.setItem('bgrLang', l); }, lang || 'th');
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => {
      document.getElementById('main-app').style.setProperty('display', 'block', 'important');
      const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    });
    return page;
  };

  // everything a player reads in the popup (text, aria-label, title) is in one language; names, A1…E5, digits, emoji are kept
  const only = async (pg, l, where) => {
    const all = await pg.evaluate(() => { const m = document.querySelector('#bgrModal .modal-content'); const out = [m.innerText];
      m.querySelectorAll('[aria-label],[title]').forEach((e) => ['aria-label', 'title'].forEach((a) => e.getAttribute(a) && out.push(e.getAttribute(a)))); return out.join('\n'); });
    const left = all.replace(/ภาษา · Language|ไทย|English|Blind Grid|Fox|Top 5|\b[A-E][1-5]?\b/g, ' ');
    const bad = l === 'th' ? left.match(/[A-Za-z][A-Za-z ]*/g) : left.match(/[฀-๿][฀-๿ ]*/g);
    assert.equal(bad, null, where + ' (' + l + '): leftovers in the other language ' + JSON.stringify(bad && bad.map((w) => left.slice(Math.max(0, left.indexOf(w) - 30), left.indexOf(w) + w.length + 30))));
  };
  const page = await mk();
  await page.evaluate(() => { localStorage.removeItem('bgrAnimSeen'); gridOpen(); });

  // Rule 1: Paused start (V101.460)
  assert.ok(await page.isVisible('#bgra'), 'Rule 1 (Paused start): first open starts the step tutorial');
  assert.ok(await page.evaluate(() => document.getElementById('bgra').classList.contains('still') && BGRAnim._wait() && BGRAnim._paused() && BGRAnim._i() === 0), 'Rule 1 (Paused start): step 1 paused with class still');
  assert.ok(await page.isVisible('#bgra-start') && await page.isVisible('#bgra-rules') && await page.isVisible('#bgra-skip'), 'Rule 1 (Paused start): ▶ เริ่มสอน, 📄 กติกา, and ข้าม visible');
  assert.deepEqual(await page.evaluate(() => ['start', 'rules'].map((k) => document.getElementById('bgra-' + k).textContent)), ['▶ เริ่มสอน', '📄 กติกา'], 'Thai buttons');
  await only(page, 'th', 'Coach step 1');
  // doc (grid-tutorial.md, V101.540): 'in ♟ the leave button is a word (ข้าม in Thai, Skip in English), not a bare ✕ ... every Coach button is at least 44 × 44 px with 8 px between'
  assert.equal(await page.textContent('#bgra-skip'), 'ข้าม', 'the Coach leave button says ข้าม (Thai only)');
  const cb = await page.$$eval('#bgra .bgra-ctl button', (bs) => bs.filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.top), r.width, r.height]; }));
  assert.ok(cb.length >= 2 && cb.every((r) => r[3] >= 44 && r[4] >= 44), 'Coach buttons ≥ 44 × 44 ' + JSON.stringify(cb));
  assert.ok(cb.slice(1).every((r, i) => r[2] !== cb[i][2] || r[0] - cb[i][1] >= 8 - 1), 'Coach buttons 8 px apart ' + JSON.stringify(cb));
  await page.waitForTimeout(3100);
  assert.deepEqual(await page.evaluate(() => [BGRAnim._played(), BGRAnim._i(), BGRAnim._wait()]), [[], 0, true], 'Rule 1 (Paused start): 0 audio plays and step stays 0 for 3 s');

  // Tap ▶ Start tutorial → plays grid-voice/a1.mp3 + ducks bgm
  await page.click('#bgra-start');
  assert.equal(await page.evaluate(() => BGRAnim._played()[0]), 'grid-voice/a1.mp3', 'Rule 1 (Paused start): tapping ▶ Start tutorial plays grid-voice/a1.mp3');
  assert.equal(await page.evaluate(() => window.__bgm() && window.__bgm().volume), 0.08, 'Rule 11 (Music ducking & reduced motion): bgm ducks 0.25 → 0.08 during speech');

  // Rule 3: Real screen + exact highlights across steps 1–9
  const expectedHl = [
    ['#bgr-rd', '#bgr-board'],
    ['#bgr-side0', '#bgr-side1'],
    ['#bgr-c12', '#bgr-tm', '#bgr-seal'],
    ['#bgr-c12', '#bgr-c8', '#bgr-last'],
    ['#bgr-c7', '#bgr-last'],
    ['#bgr-shield', '#bgr-seal', '#bgr-c11'],
    ['#bgr-shield', '#bgr-side0', '#bgr-last'],
    ['#bgr-board', '#bgr-side0'],
    ['.bgr-end #bgr-board', '#bgr-score', '#bgr-final']
  ];
  for (let step = 0; step < 9; step++) {
    assert.equal(await page.evaluate(() => BGRAnim._i()), step, 'Step ' + (step + 1) + ' active');
    const info = await page.evaluate((sels) => {
      const cap = document.getElementById('bgra-cap');
      const hlOk = sels.every((s) => { const el = document.querySelector('#bgra ' + s); return el && el.classList.contains('bgra-hl'); });
      return { en: cap ? cap.textContent : '', title: cap ? cap.title : '', hlOk };
    }, expectedHl[step]);
    assert.ok(info.hlOk, 'Rule 3 (Real screen + exact highlights): step ' + (step + 1) + ' highlights ' + expectedHl[step].join(', '));
    assert.ok(info.en.length > 10 && TH.test(info.en) && !info.title && !(await page.$('#bgra-cap small, #bgra-sub')), 'Step ' + (step + 1) + ' caption: Thai only, no second language under it or on hover');
    await only(page, 'th', 'Coach step ' + (step + 1));
    if (step === 1) {
      await page.waitForTimeout(1350);
      assert.equal(await page.textContent('#bgr-st1'), '✅ ล็อกแล้ว (ซ่อนอยู่)', 'Rule 4 (No hidden information leaked): Fox #bgr-st1 turns ✅ ล็อกแล้ว (ซ่อนอยู่)');
      assert.equal(await page.$$eval('#bgr-board .bgr-sq.op', (e) => e.length), 0, 'Rule 4 (No hidden information leaked): board stays blank while Fox sealed');
    }
    if (step === 2) {
      assert.equal(await page.textContent('#bgr-sec'), '⏱ 0:20', 'Step 3 shows real clock ⏱ 0:20');
      assert.match(await page.textContent('#bgr-seal'), /🔒 ล็อก C3/, 'Step 3 shows 🔒 ล็อก C3 (Thai of "🔒 Lock C3")');
      await page.waitForTimeout(2550);
      assert.equal(await page.textContent('#bgr-sec'), '⏱ 0:17', 'Step 3 clock ticks 0:20 → 0:17');
    }
    if (step === 3) assert.match(await page.textContent('#bgr-last'), /เราได้ C3 · Fox ได้ D2/, 'Step 4 flip text');
    if (step === 4) assert.match(await page.textContent('#bgr-last'), /ชนกันที่ C2 → 🧱/, 'Step 5 clash wall');
    if (step === 5) {
      await page.waitForTimeout(1650);
      assert.match(await page.textContent('#bgr-last'), /โล่ของเรายึด B3/, 'Step 6 shield clash win');
    }
    if (step === 6) {
      await page.waitForTimeout(1650);
      assert.match(await page.textContent('#bgr-last'), /โล่ของเราหมดไป/, 'Step 7 shield spent without clash');
      assert.match(await page.textContent('#bgr-side0'), /🛡 เหลือ 0/, 'Step 7 shows 🛡 เหลือ 0');
    }
    if (step === 7) assert.match(await page.textContent('#bgr-side0'), /▣ ใหญ่สุด 3 · รวม 4/, 'Step 8 shows ▣ ใหญ่สุด 3 · รวม 4');
    if (step === 8) {
      assert.equal(await page.textContent('#bgr-score'), 'คุณ 8 · 🤖 Fox 5', 'Step 9 end score คุณ 8 · 🤖 Fox 5');
      assert.equal(await page.$('#bgra #bgr-again'), null, 'Step 9 bare end screen omits #bgr-again (single ▸ Play in Coach bar)');
      await page.evaluate(() => window.__end());
      assert.equal(await page.evaluate(() => window.__bgm() && window.__bgm().volume), 0.25, 'Rule 11 (Music ducking & reduced motion): bgm restores 0.08 → 0.25 after speech');
    } else {
      await page.click('#bgra-next');
    }
  }
  assert.deepEqual(await page.evaluate(() => BGRAnim._played()), ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9'].map((f) => 'grid-voice/' + f + '.mp3'), 'a1…a9 played in order');

  // Rule 5: ↺ and ⏭ rebuild identical state
  const s5Before = await page.evaluate(() => { BGRAnim.restart(); for (let k = 0; k < 4; k++) BGRAnim.next(); return BGRAnim._st().g.board.slice(); });
  const s5Again = await page.evaluate(() => { BGRAnim.restart(); for (let k = 0; k < 4; k++) BGRAnim.next(); return BGRAnim._st().g.board.slice(); });
  assert.deepEqual(s5Before, s5Again, 'Rule 5 (Pure GridRules legality): ↺ / ⏭ rebuild identical state');

  // Rule 10: 📄 Rules round-trip
  await page.click('#bgra-rules');
  assert.ok(await page.isVisible('#bgr-tour'), 'Rule 10 (📄 Rules round-trip): #bgra-rules opens #bgr-tour');
  assert.equal(await page.$$eval('#bgr-tour .bgr-rule', (r) => r.length), 5, 'Rule 10 (📄 Rules round-trip): #bgr-tour has 5 lines');
  await page.click('#bgr-tnext');
  assert.ok(await page.isVisible('#bgra') && await page.evaluate(() => BGRAnim._paused()), 'Rule 10 (📄 Rules round-trip): closing #bgr-tour returns to paused tutorial');

  // Rule 6, 7, 8: Try it — run 1 (multi-answer Stage 1 with A2, diagonal rejection B2 → b3, Stage 2 shield clash → b4, Stage 3 reach gain → b6)
  await page.evaluate(() => { for (let k = BGRAnim._i(); k < 8; k++) BGRAnim.next(); });
  await page.click('#bgra-try');
  assert.equal(await page.evaluate(() => BGRAnim._try()), 0, 'Try it starts at stage 1');
  assert.equal(await page.textContent('#bgr-st1'), '✅ ล็อกแล้ว (ซ่อนอยู่)', 'Rule 4 (No hidden information leaked): Fox ✅ shown without revealing square');
  // Stage 1: diagonal B2 (#bgr-c6) rejected → b3; orthogonal A2 (#bgr-c5) accepted → b2
  await page.click('#bgr-c6'); await page.click('#bgr-seal');
  assert.equal(await page.evaluate(() => [BGRAnim._try(), BGRAnim._miss(), BGRAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([0, 1, 'grid-voice/b3.mp3']), 'Rule 6 (Try-it Stage 1 multi-answer check): diagonal B2 rejected with b3');
  await page.click('#bgr-c5'); await page.click('#bgr-seal');
  assert.equal(await page.evaluate(() => [BGRAnim._try(), BGRAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([1, 'grid-voice/b2.mp3']), 'Rule 6 (Try-it Stage 1 multi-answer check): orthogonal A2 accepted → stage 2 (b2)');
  // Stage 2: D3 without shield → b5; shield on + D3 → Your 🛡 took D3 → stage 3 (b4)
  await page.click('#bgr-c13'); await page.click('#bgr-seal');
  assert.equal(await page.evaluate(() => [BGRAnim._try(), BGRAnim._miss(), BGRAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([1, 1, 'grid-voice/b5.mp3']), 'Rule 7 (Try-it Stage 2 deterministic clash without cheating): D3 without shield rejected with b5');
  await page.click('#bgr-shield'); await page.click('#bgr-c13'); await page.click('#bgr-seal');
  assert.equal(await page.evaluate(() => [BGRAnim._try(), BGRAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([2, 'grid-voice/b4.mp3']), 'Rule 7 (Try-it Stage 2 deterministic clash without cheating): 🛡 + D3 wins clash → stage 3 (b4)');
  assert.match(await page.textContent('#bgr-last'), /โล่ของเรายึด D3/, 'Rule 7 (Try-it Stage 2 deterministic clash without cheating): โล่ของเรายึด D3');
  await only(page, 'th', 'Try it stage 3');
  // Stage 3: isolated cell E5 (#bgr-c24, gain === 0) rejected → b7; A1 (#bgr-c0, gain > 0) accepted → b6
  await page.click('#bgr-c24'); await page.click('#bgr-seal');
  assert.equal(await page.evaluate(() => [BGRAnim._try(), BGRAnim._miss(), BGRAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([2, 1, 'grid-voice/b7.mp3']), 'Rule 8 (Try-it Stage 3 live GridRules.reach check): gain === 0 cell rejected with b7');
  await page.click('#bgr-c0'); await page.click('#bgr-seal');
  assert.equal(await page.evaluate(() => [BGRAnim._try(), BGRAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([3, 'grid-voice/b6.mp3']), 'Rule 8 (Try-it Stage 3 live GridRules.reach check): gain > 0 cell A1 accepted → Ready! (b6)');

  // Try it — run 2: 2nd-miss reveals + Next ▸ (#bgra-tnext) on all 3 stages
  await page.evaluate(() => BGRAnim.tryIt());
  await page.click('#bgr-c6'); await page.click('#bgr-seal');
  await page.click('#bgr-c16'); await page.click('#bgr-seal');
  assert.equal(await page.evaluate(() => BGRAnim._shown() && BGRAnim._st().g.board[11] === 1), true, 'Rule 6: Stage 1 2nd miss seals B3');
  await page.click('#bgra-tnext');
  await page.click('#bgr-c13'); await page.click('#bgr-seal');
  await page.click('#bgr-c13'); await page.click('#bgr-seal');
  assert.equal(await page.evaluate(() => BGRAnim._shown() && BGRAnim._st().g.board[13] === 1), true, 'Rule 7: Stage 2 2nd miss demonstrates 🛡 + D3');
  await page.click('#bgra-tnext');
  await page.click('#bgr-c24'); await page.click('#bgr-seal');
  await page.click('#bgr-c24'); await page.click('#bgr-seal');
  assert.equal(await page.evaluate(() => BGRAnim._shown() && BGRAnim._st().g.board[12] === 1), true, 'Rule 8: Stage 3 2nd miss seals C3 (bridging B3 to ▣ 4)');
  await page.click('#bgra-tnext');
  assert.equal(await page.evaluate(() => BGRAnim._try()), 3, 'Stage 3 Next ▸ reaches Ready!');

  // Rule 9: Completely inert & zero writes
  assert.deepEqual(await page.evaluate(() => window.__logged), [], 'Rule 9 (Completely inert & zero writes): 0 game_plays calls');
  assert.equal(await page.evaluate(() => localStorage.getItem('bgrStats')), null, 'Rule 9 (Completely inert & zero writes): bgrStats unchanged');
  await page.click('#bgra-play');
  assert.equal(await page.evaluate(() => localStorage.getItem('bgrAnimSeen')), '1', 'Rule 9 (Completely inert & zero writes): ▸ Play sets bgrAnimSeen');
  assert.equal(await page.evaluate(() => BGR.state().g), null, 'Rule 9 (Completely inert & zero writes): BGR.state().g is null back at lobby');

  // ❓ in lobby replays step tutorial; ❓ mid-round opens 5-line K.tour() (approved Option A)
  await page.click('#bgr-help');
  assert.ok(await page.isVisible('#bgra') && await page.evaluate(() => BGRAnim._wait()), '❓ in lobby replays tutorial paused');
  await page.click('#bgra-skip');
  await page.click('#bgr-start');
  await page.click('#bgr-help');
  assert.ok(await page.isVisible('#bgr-tour') && !(await page.$('#bgra')), '❓ mid-round opens quick 5-line #bgr-tour without replacing live board');
  await page.click('#bgr-tnext');
  await page.evaluate(() => BGR.K.close());
  assert.deepEqual(page.errors, []);
  await page.close();

  // ---- Rule 2: Refused-audio fallback (V101.474)
  {
    const p = await mk(null, true, true, false);
    await p.evaluate(() => { localStorage.removeItem('bgrAnimSeen'); gridOpen(); });
    await p.click('#bgra-start');
    await p.waitForTimeout(80);
    assert.ok(await p.isVisible('#bgra-listen') && await p.evaluate(() => BGRAnim._deaf()), 'Rule 2 (Refused-audio fallback): shows 🔈 Listen (#bgra-listen) when Audio.play() rejects');
    await p.click('#bgra-next');
    assert.equal(await p.evaluate(() => BGRAnim._i()), 1, 'Rule 2 (Refused-audio fallback): steps cleanly without crashing');
    assert.deepEqual(p.errors, []);
    await p.close();
  }

  // ---- V101.540 English: English-only Coach, no Thai voice under English text, steps move on by a reading pause, no 🔈 Listen
  {
    const p = await mk(null, true, false, false, 'en');
    await p.evaluate(() => { localStorage.removeItem('bgrAnimSeen'); gridOpen(); });
    assert.deepEqual(await p.evaluate(() => ['start', 'rules', 'skip'].map((k) => document.getElementById('bgra-' + k).textContent)), ['▶ Start tutorial', '📄 Rules', 'Skip'], 'English buttons');
    await only(p, 'en', 'Coach step 1 (English)');
    await p.click('#bgra-start');
    await p.waitForTimeout(300);
    assert.deepEqual(await p.evaluate(() => [BGRAnim._played(), BGRAnim._deaf(), !!document.getElementById('bgra-listen')]), [[], false, false], 'English: no Thai voice, no 🔈 Listen');
    assert.equal(await p.evaluate(() => window.__auds.filter((a) => /grid-voice/.test(a.src) && !a.paused).length), 0, 'English: no grid-voice clip plays');
    const cap = await p.evaluate(() => { const c = document.getElementById('bgra-cap'); return [c.textContent, c.title]; });
    assert.ok(cap[0].length > 10 && !TH_RE.test(cap[0]) && !cap[1], 'English caption only: ' + cap[0]);
    await only(p, 'en', 'Coach step 1 playing (English)');
    await p.waitForFunction(() => BGRAnim._i() >= 1, null, { timeout: 15000 });
    assert.equal(await p.evaluate(() => BGRAnim._played().length), 0, 'English: step 2 came by the reading pause, still silent');
    await p.click('#bgra-next'); await p.click('#bgra-next');
    assert.ok(await p.evaluate(() => BGRAnim._i()) >= 3 && !TH_RE.test(await p.textContent('#bgr-seal')), 'later steps: the board buttons in English');
    await only(p, 'en', 'Coach later step (English)');
    assert.deepEqual(p.errors, []);
    await p.close();
  }

  // ---- V101.540 the language comes first: before the Coach, the default = the app language, the choice is kept (bgrLang)
  {
    const p = await mk(null, true, false, false, 'none');
    await p.evaluate(() => { localStorage.setItem('uiLangTH', '1'); document.body.classList.add('lang-th-on'); localStorage.removeItem('bgrAnimSeen'); gridOpen(); });
    assert.ok(await p.isVisible('#bgr-langpick') && !(await p.$('#bgra')), 'the picker shows before the Coach');
    assert.ok(await p.$eval('#bgr-lang-th', (b) => b.classList.contains('on') && b.getAttribute('aria-pressed') === 'true'), 'app in Thai: ไทย is the default');
    await p.waitForTimeout(600);
    assert.equal(await p.evaluate(() => window.__auds.filter((a) => /grid-voice/.test(a.src) && !a.paused).length), 0, 'no voice under the picker');
    await p.click('#bgr-lang-th');
    assert.equal(await p.evaluate(() => localStorage.getItem('bgrLang')), 'th', 'kept as bgrLang');
    assert.ok(await p.isVisible('#bgra') && await p.evaluate(() => BGRAnim._wait()), 'then the Coach, paused at step 1');
    assert.equal(await p.textContent('#bgra-skip'), 'ข้าม');
    await p.evaluate(() => { BGRAnim.stop(true); BGR.K.close(); gridOpen(); });
    assert.equal(await p.$('#bgr-langpick'), null, 'remembered: no picker on the next open');
    assert.deepEqual(p.errors, []);
    await p.close();
  }

  // ---- Rule 11: Reduced motion adds .still
  {
    const p = await mk(null, true, false, true);
    await p.evaluate(() => { localStorage.removeItem('bgrAnimSeen'); gridOpen(); BGRAnim.begin(); BGRAnim.next(); BGRAnim.next(); BGRAnim.next(); });
    assert.equal(await p.$eval('#bgra', (e) => e.classList.contains('still')), true, 'Rule 11 (Music ducking & reduced motion): prefers-reduced-motion keeps class .still');
    await p.close();
  }

  // ---- Rule 12: Layout (320×568, 390×844, 820×1180 iPad) — no overflow, squares ≥ 48 px / ≥ 56 px, sticky bar clears controls
  for (const [w, h, minSq] of [[320, 568, 48], [390, 844, 56], [820, 1180, 56]]) {
    const p = await mk({ width: w, height: h }, true, false, false);
    for (const mode of ['step1', 'step3', 'step9', 'try2']) {
      await p.evaluate((m) => {
        localStorage.removeItem('bgrAnimSeen'); gridOpen(); BGRAnim.begin();
        const go = { step1: 0, step3: 2, step9: 8, try2: 8 }[m];
        for (let k = 0; k < go; k++) BGRAnim.next();
        if (m === 'try2') { BGRAnim.tryIt(); BGR.tap(11); BGR.seal(); }
      }, mode);
      const fit = await p.evaluate(() => {
        const mc = document.querySelector('#bgrModal .modal-content');
        const box = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return b.width && b.height ? { t: b.top, b: b.bottom, l: b.left, r: b.right } : null; };
        const over = (x, y) => !!(x && y && x.t < y.b - 1 && y.t < x.b - 1 && x.l < y.r - 1 && y.l < x.r - 1);
        const side = mc.scrollWidth <= mc.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1;
        const sq = Math.min(...[...document.querySelectorAll('#bgra .bgr-sq')].map((e) => e.getBoundingClientRect().width));
        const wide = [...document.querySelectorAll('#bgra button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).length;
        const cover = ['#bgra #bgr-shield', '#bgra #bgr-seal'].some((q) => { const e = document.querySelector(q); if (!e) return false; e.scrollIntoView({ block: 'start' }); return over(box('#bgra-bar'), box(q)); });
        return { side, wide, cover, sq: Math.round(sq) };
      });
      assert.ok(fit.side && fit.wide === 0 && !fit.cover && fit.sq >= minSq, 'Rule 12 (Layout): ' + w + ' px ' + mode + ' — fit & squares ≥ ' + minSq + ' px ' + JSON.stringify(fit));
      await p.evaluate(() => { BGRAnim.stop(true); BGR.K.close(); });
    }
    assert.deepEqual(p.errors, []);
    await p.close();
  }

  await browser.close();
  console.log('grid-tutorial-qa: OK — all 12 checkable rules passed (320 / 390 / iPad)' + (HAVE ? '; all 16 voice files present' : ' (voice files pending)') + '; V101.540 Thai-only Coach + Thai voice, English-only Coach silent (reading pause, no 🔈 Listen)');
})().catch((e) => { console.error(e); process.exit(1); });
