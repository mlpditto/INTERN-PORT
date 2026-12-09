// V101.503 🪨 Carry 13 · step tutorial QA (docs/features/rock13-tutorial.md, public/rock13-anim.js on public/game-tutor.js)
// Checks every rule 1–9 under "Checkable rules" on the REAL public/index.html at 390×844, 320×640, and 820×1180 (iPad).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

// Script load order in index.html
const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const at = (f) => html.indexOf('<script src="' + f + '?v=V');
assert.ok(at('game-tutor.js') > 0 && at('game-tutor.js') < at('rock13-anim.js') && at('rock13-rules.js') < at('rock13-anim.js') && at('rock13.js') < at('rock13-anim.js') && at('rock13-online.js') < at('rock13-anim.js'), 'game-tutor.js, rock13-rules.js, rock13.js, rock13-online.js, then rock13-anim.js');

const VOICES = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'];
const animSrc = fs.readFileSync(path.resolve('public/rock13-anim.js'), 'utf8');
for (const f of VOICES) assert.ok(animSrc.includes("'" + f + "'"), 'Rule 7 (Audio & ducking): rock13-anim.js wires voice ' + f);
const HAVE = VOICES.every((f) => fs.existsSync(path.resolve('public/rock13-voice/' + f + '.mp3')));
const TH = /[\u0E00-\u0E7F]/, KO = /[\uAC00-\uD7AF]/;

// Rule 4 (Demo legality): verify against public/rock13-rules.js in Node
const Rock13Rules = require(path.resolve('public/rock13-rules.js'));
{
  const seats = [{ id: 'me', name: 'คุณ' }, { id: 'bot1', name: '🤖1', bot: true }, { id: 'bot2', name: '🤖2', bot: true }, { id: 'bot3', name: '🤖3', bot: true }];
  const g = Rock13Rules.create(seats, 7, 2);
  Rock13Rules.submit(g, 0, 5, 'r'); Rock13Rules.submit(g, 1, 6, 'g'); Rock13Rules.submit(g, 2, 0, 'g'); Rock13Rules.submit(g, 3, 2, 'b');
  while (g.phase === 'place') Rock13Rules.place(g, Rock13Rules.turn(g));
  Rock13Rules.submit(g, 0, 1, 'b'); Rock13Rules.submit(g, 1, 4, 'g'); Rock13Rules.submit(g, 2, 3, 'r'); Rock13Rules.submit(g, 3, 0, 'r');
  while (g.phase === 'place') Rock13Rules.place(g, Rock13Rules.turn(g));
  assert.deepEqual(g.stands, { r: [5, 3, 0], g: [6, 0, 4], b: [2, 1] }, 'Rule 4 (Demo legality): Round 3 start carriers verified by Rock13Rules');
  assert.deepEqual(g.players[0].cards, [0, 2, 3, 4, 6], 'Rule 4 (Demo legality): Round 3 hand verified by Rock13Rules');
  Rock13Rules.submit(g, 0, 4, 'g'); Rock13Rules.submit(g, 1, 2, 'w'); Rock13Rules.submit(g, 2, 4, 'r'); Rock13Rules.submit(g, 3, 3, 'r');
  assert.deepEqual(g.main, [1, 2, 0, 3], 'Rule 4 (Demo legality): queue order 🌈 2 🤖1 → 🔴 4 🤖2 → 🟢 4 คุณ → 🔴 3 🤖3');
  assert.equal(Rock13Rules.place(g, 1, 'g').total, 12, 'Rule 4 (Demo legality): 🤖1 🌈 2 → 🟢 12/13');
  assert.equal(Rock13Rules.place(g, 2).total, 12, 'Rule 4 (Demo legality): 🤖2 🔴 4 → 🔴 12/13');
  assert.equal(Rock13Rules.canPass(g, 0), true, 'Rule 4 (Demo legality): คุณ canPass before passing');
  assert.equal(Rock13Rules.pass(g, 0), true, 'Rule 4 (Demo legality): คุณ passes legally');
  assert.deepEqual(Rock13Rules.place(g, 3), { st: 'r', total: 15, take: 4 }, 'Rule 4 (Demo legality): 🤖3 🔴 3 busts 🔴 for 🪨 +4');
  assert.equal(Rock13Rules.canPass(g, 0), false, 'Rule 4 (Demo legality): last player cannot pass');
  assert.deepEqual(Rock13Rules.place(g, 0), { st: 'g', total: 16, take: 4 }, 'Rule 4 (Demo legality): คุณ 🟢 4 busts 🟢 for 🪨 +4');
  assert.equal(g.first, 0, 'Rule 4 (Demo legality): 👑 moves to คุณ');
  assert.deepEqual(Rock13Rules.ranking(g), [1, 2, 3, 0], 'Rule 4 (Demo legality): end ranking 🤖1, 🤖2, 🤖3, คุณ');
}

(async () => {
  const browser = await chromium.launch();
  const mk = async (vp, touch, query, refuseVoice) => {
    const page = await browser.newPage({ viewport: vp || { width: 390, height: 844 }, isMobile: touch !== false, hasTouch: touch !== false });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript((refuse) => {
      for (const k of ['internGuideSeen', 'journalTourSeen', 'snTourSeen', 'snAnimSeen', 'r13TourSeen']) localStorage.setItem(k, '1');
      localStorage.setItem('intern_theme', 'off');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }), initializeApp: () => {}, apps: [1] };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      window.__auds = [];
      window.Audio = function (src) {
        const a = {
          src: String(src || ''), loop: false, volume: 1, paused: true, onended: null,
          play() {
            if (refuse && /rock13-voice\/[ab]\d/.test(this.src)) return Promise.reject(new Error('NotSupportedError'));
            this.paused = false; return Promise.resolve();
          },
          pause() { this.paused = true; }
        };
        window.__auds.push(a); return a;
      };
      window.__voice = () => window.__auds.filter((a) => /rock13-voice\/[ab]\d/.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /rock13-bgm/.test(a.src));
      window.__logged = [];
      let gl;
      Object.defineProperty(window, 'GameLog', { configurable: true, get: () => gl, set: (v) => { gl = v && Object.assign({}, v, { see: (game, x) => { window.__logged.push(game); return v.see(game, x); } }); } });
    }, !!refuseVoice);
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href + (query || ''), { waitUntil: 'load' });
    await page.evaluate(() => {
      document.getElementById('main-app').style.setProperty('display', 'block', 'important');
      const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    });
    return page;
  };

  // ---- Main walkthrough on 390×844
  const page = await mk();
  await page.evaluate(() => { localStorage.removeItem('r13AnimSeen'); rock13Open(); });

  // Rule 1: Paused start (V101.460)
  assert.ok(await page.isVisible('#r13a'), 'Rule 1 (Paused start): first open starts the step tutorial');
  assert.ok(await page.evaluate(() => document.getElementById('r13a').classList.contains('still') && R13Anim._wait() && R13Anim._paused() && R13Anim._i() === 0), 'Rule 1 (Paused start): step 1 paused with class still');
  assert.ok(await page.isVisible('#r13a-start') && await page.isVisible('#r13a-rules') && await page.isVisible('#r13a-skip'), 'Rule 1 (Paused start): ▶ Start tutorial, 📄 Rules, and ✕ visible');
  assert.equal(await page.evaluate(() => R13Sound.playing), false, 'Rule 6 (Inert demo): R13Sound.music off while paused');
  await page.waitForTimeout(3100);
  assert.deepEqual(await page.evaluate(() => [R13Anim._played(), R13Anim._i(), R13Anim._wait()]), [[], 0, true], 'Rule 1 (Paused start): zero voices play for 3 s until ▶ Start tutorial');

  // Tap ▶ Start tutorial → plays a1 inside gesture + ducks bgm
  await page.click('#r13a-start');
  assert.equal(await page.evaluate(() => R13Anim._played()[0]), 'rock13-voice/a1.mp3', 'Rule 1 (Paused start): tapping ▶ Start tutorial plays a1');
  assert.equal(await page.evaluate(() => window.__bgm() && window.__bgm().volume), 0.08, 'Rule 7 (Audio & ducking): bgm ducks 0.25 → 0.08 during speech');

  // Walk steps 1..9, verifying real UI, highlights, no hidden info, no tactics, no duplicate Play
  const expectedHl = [
    ['#r13-round', '#r13-pl', '.r13-st'],
    ['.r13-hand', '#r13-send'],
    ['#r13-q', '#r13-pl span:nth-child(3)'],
    ['#r13-st-g'],
    ['#r13-st-r'],
    ['#r13-turn', '#r13-pass'],
    ['#r13-st-r', '#r13-pl span:nth-child(4)'],
    ['#r13-turn', '#r13-st-g'],
    ['#r13-final', '#r13-rank']
  ];
  for (let step = 0; step < 9; step++) {
    assert.equal(await page.evaluate(() => R13Anim._i()), step, 'Step ' + (step + 1) + ' active');
    const info = await page.evaluate((sels) => {
      const cap = document.getElementById('r13a-cap');
      const hlOk = sels.every((s) => { const el = document.querySelector('#r13a ' + s); return el && el.classList.contains('r13a-hl'); });
      return {
        en: cap ? cap.textContent : '',
        title: cap ? cap.title : '',
        hlOk,
        subs: Object.keys(R13Anim._st().g.subs || {}).length,
        phase: R13Anim._st().g.phase,
        box: R13Sound.playing,
        again: !!document.querySelector('#r13a #r13-again'),
        playBtn: !!document.querySelector('#r13a-play'),
        tryBtn: !!document.querySelector('#r13a-try')
      };
    }, expectedHl[step]);
    assert.ok(info.hlOk, 'Rule 3 (Real UI & accurate highlights): step ' + (step + 1) + ' highlights ' + expectedHl[step].join(', '));
    assert.ok(info.en.length > 10 && TH.test(info.title) && KO.test(info.title), 'Step ' + (step + 1) + ' caption EN + TH/KO hover');
    assert.ok(!/เคล็ด|กับดัก|ควรเก็บ|เก็บไว้/.test(info.en + info.title), 'Rule 5 (No hidden-info leak & no tactics): no tactics in step ' + (step + 1));
    assert.equal(info.box, false, 'Rule 6 (Inert demo): R13Sound.music stays off on step ' + (step + 1));
    if (step === 1) {
      // Step 2: submit phase — bots' secret picks must never exist in g.subs
      assert.equal(info.subs, 0, 'Rule 5 (No hidden-info leak & no tactics): step 2 has zero bot secret picks in g.subs');
      await page.waitForTimeout(1850);
      assert.match(await page.textContent('#r13-send'), /4 · 🟢/, 'Step 2 animates card 4 + chip 🟢');
      assert.equal(await page.evaluate(() => Object.keys(R13Anim._st().g.subs || {}).length), 0, 'Rule 5 (No hidden-info leak & no tactics): bots remain hidden after step 2 animation');
    }
    if (step === 3) {
      await page.waitForTimeout(1100);
      assert.match(await page.textContent('#r13-st-g'), /12\/13/, 'Step 4 animates 🤖1 🌈 2 → 🟢 12/13');
    }
    if (step === 4) {
      await page.waitForTimeout(1100);
      assert.match(await page.textContent('#r13-st-r'), /12\/13/, 'Step 5 animates 🤖2 🔴 4 → 🔴 12/13');
    }
    if (step === 5) {
      assert.ok(await page.isVisible('#r13-put') && await page.isVisible('#r13-pass'), 'Step 6 shows #r13-put and #r13-pass');
      await page.waitForTimeout(1750);
      assert.match(await page.textContent('#r13-news'), /Pass/, 'Step 6 animates ⏭ Pass');
    }
    if (step === 6) {
      await page.waitForTimeout(1100);
      assert.match(await page.textContent('#r13-news'), /🤖3 ทำหินหล่น · 🪨 \+4/, 'Step 7 animates 💥 🤖3 🪨 +4');
      assert.match(await page.textContent('#r13-st-r'), /3\/13/, 'Step 7 stone 3 stays on 🔴');
    }
    if (step === 7) {
      assert.equal(await page.$('#r13-pass'), null, 'Step 8 hides ⏭ Pass when last');
      await page.waitForTimeout(1550);
      assert.match(await page.textContent('#r13-pl'), /👑 คุณ/, 'Step 8 moves 👑 to คุณ');
    }
    if (step === 8) {
      assert.equal(info.again, false, 'Rule 8 (No duplicate Play buttons): step 9 omits #r13-again');
      assert.equal(await page.evaluate(() => /ตั้งค่า/.test(document.getElementById('r13a').textContent)), false, 'Rule 8 (No duplicate Play buttons): step 9 omits ⬅ ตั้งค่า');
      assert.ok(info.playBtn && info.tryBtn, 'Rule 8 (No duplicate Play buttons): Coach bar holds single ▸ Play + ▸ Try it');
      // End voice restores bgm volume to 0.25
      await page.evaluate(() => window.__end());
      assert.equal(await page.evaluate(() => window.__bgm() && window.__bgm().volume), 0.25, 'Rule 7 (Audio & ducking): bgm restores 0.08 → 0.25 after speech');
    } else {
      await page.click('#r13a-next');
    }
  }
  assert.deepEqual(await page.evaluate(() => R13Anim._played()), ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9'].map((f) => 'rock13-voice/' + f + '.mp3'), 'Rule 7 (Audio & ducking): a1…a9 played in order');

  // ⏸ / ▶ and ↺ controls
  await page.click('#r13a-again');
  assert.equal(await page.evaluate(() => R13Anim._i()), 0, '↺ restarts from step 1');
  await page.click('#r13a-pause');
  assert.equal(await page.evaluate(() => R13Anim._paused()), true, '⏸ pauses playback');
  await page.click('#r13a-pause');
  assert.equal(await page.evaluate(() => R13Anim._paused()), false, '▶ resumes playback');

  // Rule 2: 📄 Rules opens unchanged one-page #r13-tour (5 rules) and returns cleanly
  await page.click('#r13a-rules');
  assert.ok(await page.isVisible('#r13-tour'), 'Rule 2 (Re-entry & legacy tour): 📄 Rules opens #r13-tour');
  assert.equal(await page.$$eval('#r13-tour .r13-rule', (r) => r.length), 5, 'Rule 2 (Re-entry & legacy tour): #r13-tour keeps 5 rules');
  await page.click('#r13-tnext');
  assert.ok(await page.isVisible('#r13a') && await page.evaluate(() => R13Anim._paused()), 'Rule 2 (Re-entry & legacy tour): closing #r13-tour returns cleanly to tutorial');

  // ▸ Try it — run 1: 1st miss → hint (b3 / b5 / b7) then right tap advances (b2 / b4 / b6)
  await page.evaluate(() => { for (let k = R13Anim._i(); k < 8; k++) R13Anim.next(); });
  await page.click('#r13a-try');
  assert.equal(await page.evaluate(() => R13Anim._try()), 0, 'Try it starts at stage 1');
  assert.equal(await page.evaluate(() => Object.keys(R13Anim._st().g.subs || {}).length), 0, 'Rule 5 (No hidden-info leak & no tactics): Try it stage 1 hides bots picks');
  await page.click('.r13-card[data-card="3"]');
  await page.click('.r13-chip[data-chip="r"]');
  await page.click('#r13-send');
  assert.equal(await page.evaluate(() => [R13Anim._try(), R13Anim._miss(), R13Anim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([0, 1, 'rock13-voice/b3.mp3']), 'Try stage 1: 1st miss plays b3');
  await page.click('.r13-card[data-card="2"]');
  await page.click('.r13-chip[data-chip="b"]');
  await page.click('#r13-send');
  assert.equal(await page.evaluate(() => [R13Anim._try(), R13Anim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([1, 'rock13-voice/b2.mp3']), 'Try stage 1 right tap opens stage 2 with b2');
  await page.click('#r13-put');
  assert.equal(await page.evaluate(() => [R13Anim._try(), R13Anim._miss(), R13Anim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([1, 1, 'rock13-voice/b5.mp3']), 'Try stage 2: 1st miss plays b5');
  await page.click('#r13-pass');
  assert.equal(await page.evaluate(() => [R13Anim._try(), R13Anim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([2, 'rock13-voice/b4.mp3']), 'Try stage 2 right tap opens stage 3 with b4');
  assert.equal(await page.isVisible('#r13-pass'), false, 'Try stage 3 hides #r13-pass');
  await page.click('#r13-st-r');
  assert.equal(await page.evaluate(() => [R13Anim._try(), R13Anim._miss(), R13Anim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([2, 1, 'rock13-voice/b7.mp3']), 'Try stage 3: 1st miss plays b7');
  await page.click('#r13-st-b');
  assert.equal(await page.evaluate(() => [R13Anim._try(), R13Anim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([3, 'rock13-voice/b6.mp3']), 'Try stage 3 right tap finishes with b6');

  // ▸ Try it — run 2: 2nd-miss reveal + Next ▸ (#r13a-tnext) on all 3 stages
  await page.evaluate(() => R13Anim.tryIt());
  await page.click('.r13-card[data-card="3"]'); await page.click('.r13-chip[data-chip="r"]');
  await page.click('#r13-send'); await page.click('#r13-send');
  assert.equal(await page.evaluate(() => R13Anim._shown() && document.querySelector('#r13-send').classList.contains('r13a-hl')), true, 'Try stage 1: 2nd miss selects 2+🔵 & highlights #r13-send');
  await page.click('#r13a-tnext');
  await page.click('#r13-put'); await page.click('#r13-put');
  assert.equal(await page.evaluate(() => R13Anim._shown() && document.querySelector('#r13-pass').classList.contains('r13a-hl')), true, 'Try stage 2: 2nd miss highlights #r13-pass');
  await page.click('#r13a-tnext');
  await page.click('#r13-st-r'); await page.click('#r13-st-g', { force: true });
  assert.equal(await page.evaluate(() => R13Anim._shown() && document.querySelector('#r13-st-b').classList.contains('r13a-hl')), true, 'Try stage 3: 2nd miss highlights #r13-st-b');
  await page.click('#r13a-tnext');
  assert.equal(await page.evaluate(() => R13Anim._try()), 3, 'Try stage 3 Next ▸ reaches Ready!');

  // Rule 6: Inert demo & clean exit
  assert.deepEqual(await page.evaluate(() => window.__logged), [], 'Rule 6 (Inert demo & clean exit): zero GameLog.see calls during tutorial');
  await page.click('#r13a-play');
  assert.equal(await page.evaluate(() => localStorage.getItem('r13AnimSeen')), '1', 'Rule 6 (Inert demo & clean exit): ▸ Play writes r13AnimSeen');
  assert.ok(await page.isVisible('#r13-start'), 'Rule 6 (Inert demo & clean exit): ▸ Play returns to clean lobby');

  // Rule 2: ❓ (#r13-help) replays R13Anim.start()
  await page.click('#r13-help');
  assert.ok(await page.isVisible('#r13a') && await page.evaluate(() => R13Anim._wait()), 'Rule 2 (Re-entry & legacy tour): ❓ restarts tutorial paused');
  await page.click('#r13a-skip');
  assert.ok(await page.isVisible('#r13-start'), '✕ exits back to lobby');

  // Rule 6: real game starts clean with zero phantom drop/fall animation
  await page.click('#r13-start');
  assert.equal(await page.evaluate(() => document.querySelectorAll('#r13Modal .r13-drop, #r13Modal .r13-fall').length), 0, 'Rule 6 (Inert demo & clean exit): first real game has no phantom drop/fall animation');
  await page.evaluate(() => R13.close());
  assert.deepEqual(page.errors, []);
  await page.close();

  // ---- Missing audio fallback: tutorial still works cleanly when audio files are missing/refused
  {
    const p = await mk(null, true, '', true);
    await p.evaluate(() => { localStorage.removeItem('r13AnimSeen'); rock13Open(); });
    await p.click('#r13a-start');
    await p.waitForTimeout(80);
    assert.equal(await p.evaluate(() => R13Anim._deaf()), true, 'Missing audio fallback shows 🔈 Listen without crashing');
    await p.click('#r13a-next');
    assert.equal(await p.evaluate(() => R13Anim._i()), 1, 'Missing audio fallback still steps through tutorial');
    assert.deepEqual(p.errors, []);
    await p.close();
  }

  // ---- Never over 🌐 Friends or ?r13=<code> link
  {
    const p = await mk();
    await p.evaluate(() => { localStorage.removeItem('r13AnimSeen'); rock13Open(); });
    assert.ok(await p.isVisible('#r13a'), 'First open shows tutorial');
    await p.evaluate(() => R13.online(1));
    assert.ok(!(await p.$('#r13a')) && await p.evaluate(() => !R13Anim.active()), 'Switching to 🌐 Friends stops tutorial quietly');
    await p.close();

    const q = await mk(null, true, '?r13=1234');
    await q.waitForTimeout(550);
    assert.ok(!(await q.$('#r13a')) && await q.evaluate(() => !localStorage.getItem('r13AnimSeen') && !R13Anim.active()), 'Opening ?r13= invite link skips tutorial and keeps r13AnimSeen unset');
    await q.close();
  }

  // ---- Rule 9 (Fit): 320 px, 390 px, iPad — zero horizontal overflow, zero overlapping buttons/caption covering controls
  for (const [w, h] of [[320, 640], [390, 844], [820, 1180]]) {
    const p = await mk({ width: w, height: h }, true);
    for (const mode of ['step1', 'step6', 'step9', 'try1', 'try3']) {
      await p.evaluate((m) => {
        localStorage.removeItem('r13AnimSeen'); rock13Open(); R13Anim.begin();
        if (m === 'step6') for (let k = 0; k < 5; k++) R13Anim.next();
        if (m === 'step9') for (let k = 0; k < 8; k++) R13Anim.next();
        if (m === 'try1' || m === 'try3') { for (let k = 0; k < 8; k++) R13Anim.next(); R13Anim.tryIt(); }
        if (m === 'try3') { R13.card(2); R13.chip('b'); R13.send(); R13.pass(); }
      }, mode);
      const fit = await p.evaluate(() => {
        const mc = document.querySelector('#r13Modal .modal-content');
        const box = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return b.width && b.height ? { t: b.top, b: b.bottom, l: b.left, r: b.right } : null; };
        const over = (x, y) => !!(x && y && x.t < y.b - 1 && y.t < x.b - 1 && x.l < y.r - 1 && y.l < x.r - 1);
        const side = mc.scrollWidth <= mc.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1;
        const wide = [...document.querySelectorAll('#r13a button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).length;
        const cover = ['#r13a .r13-st', '#r13a .r13-hand', '#r13a #r13-send', '#r13a #r13-turn'].some((q) => { const e = document.querySelector(q); if (!e) return false; e.scrollIntoView({ block: 'start' }); return over(box('#r13a-bar'), box(q)); });
        return { side, wide, cover };
      });
      assert.deepEqual(fit, { side: true, wide: 0, cover: false }, 'Rule 9 (Fit): ' + w + ' px ' + mode + ' — zero overflow or overlap ' + JSON.stringify(fit));
      await p.evaluate(() => { R13Anim.stop(true); R13.close(); });
    }
    assert.deepEqual(p.errors, []);
    await p.close();
  }

  await browser.close();
  console.log('rock13-tutorial-qa: OK — all 9 checkable rules passed (320 / 390 / iPad)' + (HAVE ? '; all 16 voice files present' : ' (voice files pending)'));
})().catch((e) => { console.error(e); process.exit(1); });
