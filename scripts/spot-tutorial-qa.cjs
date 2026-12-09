// V101.504 🪞 Memory Fracture · step tutorial QA (docs/features/spot-tutorial.md, public/spot-anim.js on public/game-tutor.js)
// Checks every rule 1–9 under "Checkable rules" on the REAL public/index.html at 390×844, 320×640, and 820×1180 (iPad).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

// Script load order in index.html
const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const at = (f) => html.indexOf('<script src="' + f + '?v=V');
assert.ok(at('game-tutor.js') > 0 && at('game-tutor.js') < at('spot-anim.js') && at('spot-scene.js') < at('spot-anim.js') && at('spot.js') < at('spot-anim.js') && at('spot-online.js') < at('spot-anim.js'), 'game-tutor.js, spot-scene.js, spot.js, spot-online.js, then spot-anim.js');

const VOICES = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'];
const animSrc = fs.readFileSync(path.resolve('public/spot-anim.js'), 'utf8');
for (const f of VOICES) assert.ok(animSrc.includes("'" + f + "'"), 'Rule 7 (Audio & ducking): spot-anim.js wires voice ' + f);
const HAVE = VOICES.every((f) => fs.existsSync(path.resolve('public/spot-voice/' + f + '.mp3')));
const TH = /[\u0E00-\u0E7F]/, KO = /[\uAC00-\uD7AF]/;

// Rule 4 (Demo legality & fact-checked drugs): verify SpotScene.make(1, 143) & SpotScene.score() in Node
const SpotScene = require(path.resolve('public/spot-scene.js'));
{
  const sc = SpotScene.make(1, 143);
  assert.equal(sc.diffs.length, 4, 'Rule 4 (Demo legality & fact-checked drugs): 4 changes on Level 1 shelf');
  assert.match(sc.diffs[0].say, /predniSONE/, 'Rule 4 (Demo legality & fact-checked drugs): slot 6 predniSONE colour');
  assert.match(sc.diffs[1].say, /metroNIDAZOLE/, 'Rule 4 (Demo legality & fact-checked drugs): slots 7 & 0 swap');
  assert.ok(sc.diffs[2].danger && /glipiZIDE/.test(sc.diffs[2].say), 'Rule 4 (Demo legality & fact-checked drugs): slot 8 glipiZIDE ⚠️ danger');
  assert.match(sc.diffs[3].say, /Amoxicillin/, 'Rule 4 (Demo legality & fact-checked drugs): slot 2 Amoxicillin count');
  const res = SpotScene.score(sc, [6, 8, 2, 1], 1.5);
  assert.deepEqual({ n: res.n, wrong: res.wrong, raw: res.raw, pts: res.pts, gem: res.gem }, { n: 3, wrong: [1], raw: 3, pts: 4.5, gem: -1 }, 'Rule 4 (Demo legality & fact-checked drugs): SpotScene.score([6,8,2,1], 1.5) verified');
}

(async () => {
  const browser = await chromium.launch();
  const mk = async (vp, touch, query, refuseVoice) => {
    const page = await browser.newPage({ viewport: vp || { width: 390, height: 844 }, isMobile: touch !== false, hasTouch: touch !== false });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript((refuse) => {
      for (const k of ['internGuideSeen', 'journalTourSeen', 'snTourSeen', 'snAnimSeen', 'r13TourSeen', 'r13AnimSeen', 'spotTourSeen']) localStorage.setItem(k, '1');
      localStorage.setItem('intern_theme', 'off');
      localStorage.setItem('spotLevel', '2'); localStorage.setItem('spotCat', 'art');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }), initializeApp: () => {}, apps: [1] };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      window.__auds = [];
      window.Audio = function (src) {
        const a = {
          src: String(src || ''), loop: false, volume: 1, paused: true, onended: null,
          play() {
            if (refuse && /spot-voice\/[ab]\d/.test(this.src)) return Promise.reject(new Error('NotSupportedError'));
            this.paused = false; return Promise.resolve();
          },
          pause() { this.paused = true; }
        };
        window.__auds.push(a); return a;
      };
      window.__voice = () => window.__auds.filter((a) => /spot-voice\/[ab]\d/.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /spot-bgm/.test(a.src));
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

  const page = await mk();
  await page.evaluate(() => { localStorage.removeItem('spotAnimSeen'); spotOpen(); });

  // Rule 1: Paused start (V101.460)
  assert.ok(await page.isVisible('#spa'), 'Rule 1 (Paused start): first open starts the step tutorial');
  assert.ok(await page.evaluate(() => document.getElementById('spa').classList.contains('still') && SPAnim._wait() && SPAnim._paused() && SPAnim._i() === 0), 'Rule 1 (Paused start): step 1 paused with class still');
  assert.ok(await page.isVisible('#spa-start') && await page.isVisible('#spa-rules') && await page.isVisible('#spa-skip'), 'Rule 1 (Paused start): ▶ Start tutorial, 📄 Rules, and ✕ visible');
  const left0 = await page.textContent('#sp-left');
  await page.waitForTimeout(3100);
  assert.deepEqual(await page.evaluate(() => [SPAnim._played(), SPAnim._i(), SPAnim._wait()]), [[], 0, true], 'Rule 1 (Paused start): zero voices play for 3 s until ▶ Start tutorial');
  assert.equal(await page.textContent('#sp-left'), left0, 'Rule 6 (Inert demo & no timer leak): clock stays frozen at ' + left0 + ' during pause');

  // Tap ▶ Start tutorial → plays a1 + ducks bgm
  await page.click('#spa-start');
  assert.equal(await page.evaluate(() => SPAnim._played()[0]), 'spot-voice/a1.mp3', 'Rule 1 (Paused start): tapping ▶ Start tutorial plays a1');
  assert.equal(await page.evaluate(() => window.__bgm() && window.__bgm().volume), 0.08, 'Rule 7 (Audio & ducking): bgm ducks 0.25 → 0.08 during speech');

  const expectedHl = [
    ['#sp-gem', '#sp-rail'],
    ['.sp-pic', '#sp-ready'],
    ['.sp-gone', '.sp-bets'],
    ['#sp-find'],
    ['#sp-taps', '#sp-done'],
    ['.sp-small', '#sp-list'],
    ['#sp-list > div:nth-child(3)', '#sp-sum', '#sp-gem'],
    ['#sp-final', '#sp-rounds'],
    ['.sp-lv', '#sp-cat', '.sp-mode']
  ];
  for (let step = 0; step < 9; step++) {
    assert.equal(await page.evaluate(() => SPAnim._i()), step, 'Step ' + (step + 1) + ' active');
    const info = await page.evaluate((sels) => {
      const cap = document.getElementById('spa-cap');
      const hlOk = sels.every((s) => { const el = document.querySelector('#spa ' + s); return el && el.classList.contains('spa-hl'); });
      return {
        en: cap ? cap.textContent : '',
        title: cap ? cap.title : '',
        hlOk,
        gone: !!document.querySelector('#spa .sp-pic.sp-gone'),
        hasRevealMarks: !!document.querySelector('#spa svg circle[stroke="#16a34a"], #spa svg path[stroke="#dc2626"]'),
        again: !!document.querySelector('#spa #sp-again'),
        startBtn: !!document.querySelector('#spa #sp-start'),
        playBtn: !!document.querySelector('#spa-play'),
        tryBtn: !!document.querySelector('#spa-try')
      };
    }, expectedHl[step]);
    assert.ok(info.hlOk, 'Rule 3 (Real UI & accurate highlights): step ' + (step + 1) + ' highlights ' + expectedHl[step].join(', '));
    assert.ok(info.en.length > 10 && TH.test(info.title) && KO.test(info.title), 'Step ' + (step + 1) + ' caption EN + TH/KO hover');
    if (step === 0 || step === 1) {
      assert.equal(info.hasRevealMarks, false, 'Rule 5 (No hidden info leaked): Look has no reveal marks');
    }
    if (step === 2) {
      assert.equal(info.gone, true, 'Rule 5 (No hidden info leaked): Bet shows blurred .sp-gone shelf');
      assert.match(await page.textContent('#spa .sp-gone'), /🫥/, 'Rule 5 (No hidden info leaked): Bet shows 🫥 overlay');
      await page.waitForTimeout(1550);
      assert.equal(await page.$eval('#sp-bet-15', (b) => b.classList.contains('on')), true, 'Step 3 animates ×1.5 selection');
    }
    if (step === 3) {
      assert.equal(info.hasRevealMarks, false, 'Rule 5 (No hidden info leaked): Find shows no reveal marks');
      await page.waitForTimeout(3450);
      assert.equal(await page.$$eval('#sp-taps i.u', (d) => d.length), 4, 'Step 4 animates 4 amber taps');
    }
    if (step === 5) {
      assert.equal(info.hasRevealMarks, true, 'Step 6 shows green/red reveal marks');
      assert.equal(await page.$$eval('#sp-list > div', (d) => d.length), 4, 'Step 6 lists all 4 changes');
    }
    if (step === 6) {
      assert.equal(await page.textContent('#sp-sum'), '✅ 3 (⚠️ +1) ❌ 1 → 3 × 1.5 = 4.5 · 💎 −1', 'Rule 4 (Demo legality & fact-checked drugs): exact #sp-sum line');
    }
    if (step === 7) {
      assert.equal(info.again, false, 'Rule 8 (No duplicate Play buttons): step 8 omits #sp-again');
      assert.equal(await page.evaluate(() => /Levels/.test(document.getElementById('spa').textContent)), false, 'Rule 8 (No duplicate Play buttons): step 8 omits ⬅ Levels');
      assert.match(await page.textContent('#sp-final'), /🏆 ⭐ 14.5.*🎯 12/, 'Step 8 shows 🏆 ⭐ 14.5 / 🎯 12');
    }
    if (step === 8) {
      assert.equal(info.startBtn, false, 'Rule 8 (No duplicate Play buttons): step 9 omits #sp-start');
      assert.ok(info.playBtn && info.tryBtn, 'Rule 8 (No duplicate Play buttons): Coach bar holds single ▸ Play + ▸ Try it');
      await page.evaluate(() => window.__end());
      assert.equal(await page.evaluate(() => window.__bgm() && window.__bgm().volume), 0.25, 'Rule 7 (Audio & ducking): bgm restores 0.08 → 0.25 after speech');
    } else {
      await page.click('#spa-next');
    }
  }
  assert.deepEqual(await page.evaluate(() => SPAnim._played()), ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9'].map((f) => 'spot-voice/' + f + '.mp3'), 'Rule 7 (Audio & ducking): a1…a9 played in order');

  // ⏸ / ▶ and ↺ controls
  await page.click('#spa-again');
  assert.equal(await page.evaluate(() => SPAnim._i()), 0, '↺ restarts from step 1');
  await page.click('#spa-pause');
  assert.equal(await page.evaluate(() => SPAnim._paused()), true, '⏸ pauses');
  await page.click('#spa-pause');
  assert.equal(await page.evaluate(() => SPAnim._paused()), false, '▶ resumes');

  // Rule 2: 📄 Rules opens unchanged #sp-tour (5 rules) and returns cleanly
  await page.click('#spa-rules');
  assert.ok(await page.isVisible('#sp-tour'), 'Rule 2 (Re-entry & legacy tour): 📄 Rules opens #sp-tour');
  assert.equal(await page.$$eval('#sp-tour .sp-rule', (r) => r.length), 5, 'Rule 2 (Re-entry & legacy tour): #sp-tour keeps 5 rules');
  await page.click('#sp-tnext');
  assert.ok(await page.isVisible('#spa') && await page.evaluate(() => SPAnim._paused()), 'Rule 2 (Re-entry & legacy tour): closing #sp-tour returns cleanly to tutorial');

  // ▸ Try it — run 1: 1st miss → hint (b3 / b5 / b7) then right tap advances (b2 / b4 / b6)
  await page.evaluate(() => { for (let k = SPAnim._i(); k < 8; k++) SPAnim.next(); });
  await page.click('#spa-try');
  assert.equal(await page.evaluate(() => SPAnim._try()), 0, 'Try it starts at stage 1');
  // Stage 1: tap shelf cell → hint b3; tap #sp-ready → stage 2 (b2)
  await page.evaluate(() => SP.tap(6));
  assert.equal(await page.evaluate(() => [SPAnim._try(), SPAnim._miss(), SPAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([0, 1, 'spot-voice/b3.mp3']), 'Try stage 1: tapping cell plays hint b3');
  await page.click('#sp-ready');
  assert.equal(await page.evaluate(() => [SPAnim._try(), SPAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([1, 'spot-voice/b2.mp3']), 'Try stage 1: #sp-ready advances to stage 2 with b2');
  assert.ok(await page.$('#spa .sp-gone'), 'Rule 5 (No hidden info leaked): Try stage 2 blurs shelf (.sp-gone)');
  // Stage 2: tap #sp-bet-1 → hint b5; tap #sp-bet-15 → stage 3 (b4)
  await page.click('#sp-bet-1');
  assert.equal(await page.evaluate(() => [SPAnim._try(), SPAnim._miss(), SPAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([1, 1, 'spot-voice/b5.mp3']), 'Try stage 2: wrong bet plays hint b5');
  await page.click('#sp-bet-15');
  assert.equal(await page.evaluate(() => [SPAnim._try(), SPAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([2, 'spot-voice/b4.mp3']), 'Try stage 2: ×1.5 advances to stage 3 with b4');
  // Stage 3: tap untouched cell 1 + undo + done with 0 hits → hint b7; tap swap cell 0 (proves SpotScene.judge accepts either swap slot!) + done → b6
  await page.evaluate(() => SP.tap(1));
  assert.equal(await page.$$eval('#sp-taps i.u', (d) => d.length), 1, 'Try stage 3: tapping cell adds amber dot');
  await page.evaluate(() => SP.tap(1));
  assert.equal(await page.$$eval('#sp-taps i.u', (d) => d.length), 0, 'Try stage 3: tapping same cell undoes ring');
  await page.click('#sp-done');
  assert.equal(await page.evaluate(() => [SPAnim._try(), SPAnim._miss(), SPAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([2, 1, 'spot-voice/b7.mp3']), 'Try stage 3: 0 hits plays hint b7');
  await page.evaluate(() => SP.tap(0));
  await page.click('#sp-done');
  assert.equal(await page.evaluate(() => [SPAnim._try(), SPAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([3, 'spot-voice/b6.mp3']), 'Try stage 3: tapping swap slot 0 + Done passes with b6');

  // ▸ Try it — run 2: 2nd-miss reveal + Next ▸ (#spa-tnext) on all 3 stages
  await page.evaluate(() => SPAnim.tryIt());
  await page.evaluate(() => { SP.tap(6); SP.tap(6); });
  assert.equal(await page.evaluate(() => SPAnim._shown() && document.querySelector('#sp-ready').classList.contains('spa-hl')), true, 'Try stage 1: 2nd miss highlights #sp-ready');
  await page.click('#spa-tnext');
  await page.click('#sp-bet-1'); await page.click('#sp-bet-2');
  assert.equal(await page.evaluate(() => SPAnim._shown() && document.querySelector('#sp-bet-15').classList.contains('spa-hl')), true, 'Try stage 2: 2nd miss highlights #sp-bet-15');
  await page.click('#spa-tnext');
  await page.click('#sp-done'); await page.click('#sp-done');
  assert.equal(await page.evaluate(() => SPAnim._shown() && SPAnim._st().g.rounds[0].taps.includes(6)), true, 'Try stage 3: 2nd miss rings slot 6');
  await page.click('#spa-tnext');
  assert.equal(await page.evaluate(() => SPAnim._try()), 3, 'Try stage 3 Next ▸ reaches Ready!');

  // Rule 6: Inert demo & no timer leak, cat & level untouched
  assert.deepEqual(await page.evaluate(() => window.__logged), [], 'Rule 6 (Inert demo & no timer leak): zero GameLog.see calls');
  await page.click('#spa-play');
  assert.equal(await page.evaluate(() => localStorage.getItem('spotAnimSeen')), '1', 'Rule 6 (Inert demo & no timer leak): ▸ Play sets spotAnimSeen');
  assert.equal(await page.evaluate(() => SP._g()), null, 'Rule 6 (Inert demo & no timer leak): exit leaves g = null');
  assert.equal(await page.evaluate(() => [localStorage.getItem('spotLevel'), localStorage.getItem('spotCat')]).then(JSON.stringify), JSON.stringify(['2', 'art']), 'Rule 6 (Inert demo & no timer leak): level and cat untouched');

  // Rule 2: ❓ (#sp-help) replays SPAnim.start()
  await page.click('#sp-help');
  assert.ok(await page.isVisible('#spa') && await page.evaluate(() => SPAnim._wait()), 'Rule 2 (Re-entry & legacy tour): ❓ replays tutorial paused');
  await page.click('#spa-skip');
  assert.ok(await page.isVisible('#sp-start'), '✕ returns to lobby');
  await page.evaluate(() => SP.close());
  assert.deepEqual(page.errors, []);
  await page.close();

  // ---- Missing audio fallback
  {
    const p = await mk(null, true, '', true);
    await p.evaluate(() => { localStorage.removeItem('spotAnimSeen'); spotOpen(); });
    await p.click('#spa-start');
    await p.waitForTimeout(80);
    assert.equal(await p.evaluate(() => SPAnim._deaf()), true, 'Missing audio fallback shows 🔈 Listen');
    await p.click('#spa-next');
    assert.equal(await p.evaluate(() => SPAnim._i()), 1, 'Missing audio fallback still steps through');
    assert.deepEqual(p.errors, []);
    await p.close();
  }

  // ---- Never over 🌐 Friends or ?spot=<code> link
  {
    const p = await mk();
    await p.evaluate(() => { localStorage.removeItem('spotAnimSeen'); spotOpen(); });
    assert.ok(await p.isVisible('#spa'), 'First open shows tutorial');
    await p.evaluate(() => SP.online(1));
    assert.ok(!(await p.$('#spa')) && await p.evaluate(() => !SPAnim.active()), '🌐 Friends stops tutorial quietly');
    await p.close();

    const q = await mk(null, true, '?spot=1234');
    await q.waitForTimeout(550);
    assert.ok(!(await q.$('#spa')) && await q.evaluate(() => !localStorage.getItem('spotAnimSeen') && !SPAnim.active()), 'Opening ?spot= invite link skips tutorial and keeps spotAnimSeen unset');
    await q.close();
  }

  // ---- Rule 9 (Fit): 320 px, 390 px, iPad — shelf shrinks cleanly, zero overlap, zero horizontal overflow
  for (const [w, h] of [[320, 640], [390, 844], [820, 1180]]) {
    const p = await mk({ width: w, height: h }, true);
    for (const mode of ['step1', 'step3', 'step6', 'step8', 'step9', 'try3']) {
      await p.evaluate((m) => {
        localStorage.removeItem('spotAnimSeen'); spotOpen(); SPAnim.begin();
        const go = { step1: 0, step3: 2, step6: 5, step8: 7, step9: 8, try3: 8 }[m];
        for (let k = 0; k < go; k++) SPAnim.next();
        if (m === 'try3') { SPAnim.tryIt(); SP.ready(); SP.bet(1.5); }
      }, mode);
      const fit = await p.evaluate(() => {
        const mc = document.querySelector('#spModal .modal-content');
        const box = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return b.width && b.height ? { t: b.top, b: b.bottom, l: b.left, r: b.right } : null; };
        const over = (x, y) => !!(x && y && x.t < y.b - 1 && y.t < x.b - 1 && x.l < y.r - 1 && y.l < x.r - 1);
        const side = mc.scrollWidth <= mc.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1;
        const wide = [...document.querySelectorAll('#spa button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).length;
        const cover = ['#spa .sp-pic', '#spa #sp-ready', '#spa .sp-bets', '#spa #sp-done'].some((q) => { const e = document.querySelector(q); if (!e) return false; e.scrollIntoView({ block: 'start' }); return over(box('#spa-bar'), box(q)); });
        return { side, wide, cover };
      });
      assert.deepEqual(fit, { side: true, wide: 0, cover: false }, 'Rule 9 (Fit): ' + w + ' px ' + mode + ' — zero overflow or overlap ' + JSON.stringify(fit));
      await p.evaluate(() => { SPAnim.stop(true); SP.close(); });
    }
    assert.deepEqual(p.errors, []);
    await p.close();
  }

  await browser.close();
  console.log('spot-tutorial-qa: OK — all 9 checkable rules passed (320 / 390 / iPad)' + (HAVE ? '; all 16 voice files present' : ' (voice files pending)'));
})().catch((e) => { console.error(e); process.exit(1); });
