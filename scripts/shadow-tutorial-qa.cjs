// V101.505 ⚫⚪ Shadow tiles · step tutorial QA (docs/features/shadow-tutorial.md, public/shadow-anim.js on public/game-tutor.js)
// Checks every rule 1–6 under "Rules (checkable)" on the REAL public/index.html at 390×844, 320×640, and 820×1180 (iPad).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

// Script load order in index.html
const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const at = (f) => html.indexOf('<script src="' + f + '?v=V');
assert.ok(at('game-tutor.js') > 0 && at('game-tutor.js') < at('shadow-anim.js') && at('shadow.js') < at('shadow-anim.js') && at('shadow-online.js') < at('shadow-anim.js'), 'game-tutor.js, shadow.js, shadow-online.js, then shadow-anim.js');

const VOICES = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'];
const animSrc = fs.readFileSync(path.resolve('public/shadow-anim.js'), 'utf8');
for (const f of VOICES) assert.ok(animSrc.includes("'" + f + "'"), 'shadow-anim.js wires voice ' + f);
const HAVE = VOICES.every((f) => fs.existsSync(path.resolve('public/shadow-voice/' + f + '.mp3')));
const TH = /[\u0E00-\u0E7F]/, KO = /[\uAC00-\uD7AF]/;

(async () => {
  const browser = await chromium.launch();
  const mk = async (vp, touch, query, refuseVoice, reducedMotion) => {
    const page = await browser.newPage({ viewport: vp || { width: 390, height: 844 }, isMobile: touch !== false, hasTouch: touch !== false });
    if (reducedMotion) await page.emulateMedia({ reducedMotion: 'reduce' });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript((refuse) => {
      for (const k of ['internGuideSeen', 'journalTourSeen', 'snTourSeen', 'snAnimSeen', 'bwTourSeen']) localStorage.setItem(k, '1');
      localStorage.setItem('intern_theme', 'off');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }), initializeApp: () => {}, apps: [1] };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      window.__auds = [];
      window.Audio = function (src) {
        const a = {
          src: String(src || ''), loop: false, volume: 1, paused: true, onended: null,
          play() {
            if (refuse && /shadow-voice\/[ab]\d/.test(this.src)) return Promise.reject(new Error('NotSupportedError'));
            this.paused = false; return Promise.resolve();
          },
          pause() { this.paused = true; }
        };
        window.__auds.push(a); return a;
      };
      window.__voice = () => window.__auds.filter((a) => /shadow-voice\/[ab]\d/.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /shadow-bgm/.test(a.src));
      window.__logged = [];
      let gl;
      Object.defineProperty(window, 'GameLog', { configurable: true, get: () => gl, set: (v) => { gl = v && Object.assign({}, v, { see: (game, x) => { window.__logged.push(game); return v.see(game, x); } }); } });
      window.__shared = 0;
      window.liff = { isApiAvailable: () => true, isLoggedIn: () => true, shareTargetPicker: () => { window.__shared++; return Promise.resolve('sent'); } };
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
  await page.evaluate(() => { localStorage.removeItem('bwAnimSeen'); bwOpen(); });

  // Rule 6: tutorial first opens paused
  assert.ok(await page.isVisible('#bwa'), 'Rule 6 (Paused start): first open starts the step tutorial');
  assert.ok(await page.evaluate(() => document.getElementById('bwa').classList.contains('still') && BWAnim._wait() && BWAnim._paused() && BWAnim._i() === 0), 'Rule 6 (Paused start): step 1 paused with class still');
  assert.ok(await page.isVisible('#bwa-start') && await page.isVisible('#bwa-rules') && await page.isVisible('#bwa-skip'), 'Rule 6 (Paused start): ▶ Start tutorial, 📄 Rules, and ✕ visible');
  await page.waitForTimeout(3100);
  assert.deepEqual(await page.evaluate(() => [BWAnim._played(), BWAnim._i(), BWAnim._wait()]), [[], 0, true], 'Rule 6 (Paused start): zero voices play for 3 s until ▶ Start tutorial');

  // Rule 1 & Rule 3: tiles 0-8 (5 black even, 4 white odd), #bw-play disabled without selection, #bw-nb hidden before round 1
  const initCheck = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('#bw-hand button')];
    return {
      n: btns.length,
      blacks: btns.filter((b) => b.classList.contains('b')).length,
      whites: btns.filter((b) => b.classList.contains('w')).length,
      playDisabled: document.getElementById('bw-play').disabled,
      nbPresent: !!document.getElementById('bw-nb'),
      botBackText: document.querySelector('#bw-table .bw-t.back').textContent
    };
  });
  assert.deepEqual(initCheck, { n: 9, blacks: 5, whites: 4, playDisabled: true, nbPresent: false, botBackText: '?' }, 'Rule 1 & Rule 3: 0-8 tiles (5 black, 4 white), #bw-play disabled without selection, #bw-nb hidden before R1, bot tile face down');

  // Tap ▶ Start tutorial → plays a1 + ducks bgm
  await page.click('#bwa-start');
  assert.equal(await page.evaluate(() => BWAnim._played()[0]), 'shadow-voice/a1.mp3', 'Rule 6 (Paused start): tapping ▶ Start tutorial plays a1');
  assert.equal(await page.evaluate(() => window.__bgm() && window.__bgm().volume), 0.08, 'Music ducks 0.25 → 0.08 during speech');

  // Walk steps a1..a9
  for (let step = 0; step < 9; step++) {
    assert.equal(await page.evaluate(() => BWAnim._i()), step, 'Step a' + (step + 1) + ' active');
    const info = await page.evaluate(() => {
      const cap = document.getElementById('bwa-cap');
      return {
        en: cap ? cap.textContent : '',
        title: cap ? cap.title : '',
        hlCount: document.querySelectorAll('#bwa .bwa-hl').length,
        numCues: (window.BWSound && BWSound.log || []).filter((k) => /^n\d$/.test(k)).length
      };
    });
    assert.ok(info.hlCount > 0, 'Step a' + (step + 1) + ' highlights explained element');
    assert.ok(info.en.length > 10 && TH.test(info.title) && KO.test(info.title), 'Step a' + (step + 1) + ' caption EN + TH/KO hover');
    if (step < 7) {
      // Rule 5: opposing numbers never appear before end (no number sound cues, no bot number in table)
      assert.equal(info.numCues, 0, 'Rule 5 (Hidden bot numbers): zero number cues before a8 (step a' + (step + 1) + ')');
    }
    if (step === 3) {
      await page.waitForTimeout(1850);
      assert.match(await page.textContent('#bw-res'), /ชนะ/, 'Rule 2 (Higher tile scores): a4 8 beats white opener → 🏆 ชนะ');
      assert.equal(await page.textContent('#bw-score'), 'คุณ 1 : 0 🤖', 'Rule 2 (Higher tile scores): score becomes 1 : 0');
      assert.ok(await page.isVisible('#bw-next'), 'Rule 3 (#bw-next): #bw-next follows nonfinal result');
      assert.equal(await page.textContent('#bw-table .bw-t.back'), '?', 'Rule 5 (Hidden bot numbers): bot tile stays face down after a4');
    }
    if (step === 4) {
      await page.waitForTimeout(850);
      assert.ok(await page.isVisible('#bw-sheet'), 'Rule 3 (Notebook): a5 opens #bw-sheet');
      assert.match(await page.textContent('#bw-left'), /🤖 เหลือ ⚫ 5 · ⚪ 3/, 'Rule 3 (Notebook): #bw-left shows ⚫ 5 · ⚪ 3');
    }
    if (step === 5) {
      await page.waitForTimeout(2400);
      assert.match(await page.textContent('#bw-res'), /เสมอ/, 'Rule 2 (Tie keeps score & leader): a6 black 2 ties');
      assert.equal(await page.textContent('#bw-score'), 'คุณ 1 : 0 🤖', 'Rule 2 (Tie keeps score & leader): score stays 1 : 0');
      await page.waitForTimeout(1050);
      assert.match(await page.textContent('#bw-say'), /คุณลงก่อน/, 'Rule 2 (Tie keeps score & leader): R3 keeps คุณ as leader');
    }
    if (step === 6) {
      await page.waitForTimeout(2150);
      assert.match(await page.textContent('#bw-final'), /🏆 5 : 2/, 'Rule 2 (First to 5 wins): a7 reaches 5 : 2 end layout');
    }
    if (step === 7) {
      // a8: tap #bw-reveal opens all 8 played tiles; #bw-share stays inert
      await page.evaluate(() => BW.showAll());
      assert.equal(await page.$$eval('#bw-reveal .bw-card', (c) => c.length), 8, 'Rule 5 (End reveal): a8 shows all 8 played rounds');
      assert.equal(await page.$$eval('#bw-reveal .bw-t.back', (c) => c.length), 0, 'Rule 5 (End reveal): tapping #bw-reveal opens all played bot tiles');
      await page.evaluate(() => BW.share());
      assert.equal(await page.evaluate(() => window.__shared), 0, 'Rule 6 (Inert demo): #bw-share never triggers LINE share');
    }
    if (step === 8) {
      // Rule 4 (Hard 🧠 lobby explanation) & Rule 6 (single Play in Coach bar, no #bw-start)
      assert.ok(await page.isVisible('#bw-lv3') && await page.isVisible('#bw-l3-note'), 'Rule 4 (Hard 🧠): a9 lobby shows Hard 🧠 and #bw-l3-note');
      assert.equal(await page.$('#bwa #bw-start'), null, 'Rule 6 (Only real lobby starts): a9 omits #bw-start so Coach bar holds single ▸ Play');
      await page.evaluate(() => window.__end());
      assert.equal(await page.evaluate(() => window.__bgm() && window.__bgm().volume), 0.25, 'Music restores 0.08 → 0.25 after speech');
    } else {
      await page.click('#bwa-next');
    }
  }
  assert.deepEqual(await page.evaluate(() => BWAnim._played()), ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9'].map((f) => 'shadow-voice/' + f + '.mp3'), 'a1…a9 played in order');

  // Rule 6: ⏸ / ▶ / ↺ / 📄 Rules
  await page.click('#bwa-again');
  assert.equal(await page.evaluate(() => BWAnim._i()), 0, 'Rule 6 (Restart): ↺ rebuilds step 1');
  await page.click('#bwa-rules');
  assert.ok(await page.isVisible('#bw-tour'), '📄 Rules opens existing 4-scene #bw-tour');
  await page.click('.bw-tskip');
  assert.ok(await page.isVisible('#bwa') && await page.evaluate(() => BWAnim._paused()), 'Closing #bw-tour returns cleanly to tutorial');

  // B · ▸ Try it — run 1: 1st miss → hint (b2 / b4 / b6) then right path (b3 / b5 / b7)
  await page.evaluate(() => { for (let k = BWAnim._i(); k < 8; k++) BWAnim.next(); });
  await page.click('#bwa-try');
  assert.equal(await page.evaluate(() => BWAnim._try()), 0, 'Try it starts at stage 1');
  // Stage 1: wrong tile 6 (could beat 5, NOT guaranteed against 7!) → must be rejected with b2!
  await page.click('#bw-hand [data-n="6"]');
  await page.click('#bw-play');
  assert.equal(await page.evaluate(() => [BWAnim._try(), BWAnim._miss(), BWAnim._st().g.me.includes(6), BWAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([0, 1, true, 'shadow-voice/b2.mp3']), 'Try stage 1: submitting 6 is rejected (not guaranteed vs 7), hand preserved, hint b2');
  // Right tile 8 → advances to stage 2 (b3)
  await page.click('#bw-hand [data-n="8"]');
  await page.click('#bw-play');
  assert.equal(await page.evaluate(() => [BWAnim._try(), BWAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([1, 'shadow-voice/b3.mp3']), 'Try stage 1: submitting 8 advances to stage 2 with b3');
  // Stage 2: pressing #bw-next first → miss (b4); tapping #bw-nb → advances to stage 3 (b5) with sheet open
  await page.click('#bw-next');
  assert.equal(await page.evaluate(() => [BWAnim._try(), BWAnim._miss(), BWAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([1, 1, 'shadow-voice/b4.mp3']), 'Try stage 2: #bw-next before 📓 plays hint b4');
  await page.click('#bw-nb');
  assert.equal(await page.evaluate(() => [BWAnim._try(), BWAnim._st().nb, BWAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([2, true, 'shadow-voice/b5.mp3']), 'Try stage 2: tapping #bw-nb keeps sheet open into stage 3 with b5');
  // Stage 3: close notebook, tap #bw-next, submit wrong tile 4 → miss (b6) without spending 4; submit 2 → Done (b7)
  await page.click('#bw-nb');
  await page.click('#bw-next');
  await page.click('#bw-hand [data-n="4"]');
  await page.click('#bw-play');
  assert.equal(await page.evaluate(() => [BWAnim._try(), BWAnim._miss(), BWAnim._st().g.me.includes(4), BWAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([2, 1, true, 'shadow-voice/b6.mp3']), 'Try stage 3: wrong tile 4 rejected without consuming it, hint b6');
  await page.click('#bw-hand [data-n="2"]');
  await page.click('#bw-play');
  assert.equal(await page.evaluate(() => [BWAnim._try(), BWAnim._played().slice(-1)[0]]).then(JSON.stringify), JSON.stringify([3, 'shadow-voice/b7.mp3']), 'Try stage 3: submitting 2 ties & advances to Done with b7');
  assert.equal(await page.textContent('#bw-table .bw-t.back'), '?', 'Rule 5 (Hidden bot numbers): Try stage 3 tie leaves bot tile face down');

  // B · ▸ Try it — run 2: 2nd-miss reveals + Next ▸ (#bwa-tnext) on all 3 stages
  await page.evaluate(() => BWAnim.tryIt());
  await page.click('#bw-hand [data-n="4"]'); await page.click('#bw-play');
  await page.click('#bw-hand [data-n="6"]'); await page.click('#bw-play');
  assert.equal(await page.evaluate(() => BWAnim._shown() && BWAnim._st().g.sc.me === 1), true, 'Try stage 1: 2nd miss demonstrates 8 → 1:0');
  await page.click('#bwa-tnext');
  await page.click('#bw-next'); await page.click('#bw-next');
  assert.equal(await page.evaluate(() => BWAnim._shown() && BWAnim._st().nb === true), true, 'Try stage 2: 2nd miss opens notebook & highlights counts');
  await page.click('#bwa-tnext');
  await page.click('#bw-next');
  await page.click('#bw-hand [data-n="4"]'); await page.click('#bw-play');
  await page.click('#bw-hand [data-n="0"]'); await page.click('#bw-play');
  assert.equal(await page.evaluate(() => BWAnim._shown() && BWAnim._st().g.hist.length === 2), true, 'Try stage 3: 2nd miss demonstrates black 2 draw');
  await page.click('#bwa-tnext');
  assert.equal(await page.evaluate(() => BWAnim._try()), 3, 'Try stage 3 Next ▸ reaches Ready!');

  // Rule 6: Inert demo — zero GameLog.see, zero shadowStats writes, ▸ Play returns to lobby with real #bw-start
  assert.deepEqual(await page.evaluate(() => window.__logged), [], 'Rule 6 (Inert demo): zero GameLog.see calls');
  assert.equal(await page.evaluate(() => localStorage.getItem('shadowStats')), null, 'Rule 6 (Inert demo): zero shadowStats writes');
  await page.click('#bwa-play');
  assert.equal(await page.evaluate(() => localStorage.getItem('bwAnimSeen')), '1', '▸ Play writes bwAnimSeen');
  assert.ok(await page.isVisible('#bw-start') && await page.evaluate(() => BW._g() === null), 'Rule 6 (Only real lobby starts): ▸ Play returns to lobby without starting a game');

  // ❓ (#bw-help) replays tutorial
  await page.click('#bw-help');
  assert.ok(await page.isVisible('#bwa') && await page.evaluate(() => BWAnim._wait()), '❓ replays tutorial paused');
  await page.click('#bwa-skip');
  assert.ok(await page.isVisible('#bw-start'), '✕ returns to lobby');
  await page.evaluate(() => BW.close());
  assert.deepEqual(page.errors, []);
  await page.close();

  // ---- Rule 5: Reduced motion opens the whole played grid at once in a8
  {
    const p = await mk(null, true, '', false, true);
    await p.evaluate(() => { localStorage.removeItem('bwAnimSeen'); bwOpen(); BWAnim.begin(); for (let k = 0; k < 7; k++) BWAnim.next(); });
    assert.equal(await p.$$eval('#bw-reveal .bw-t.back', (c) => c.length), 0, 'Rule 5 (Reduced motion): a8 opens all 8 played bot tiles at once');
    await p.close();
  }

  // ---- Missing audio fallback
  {
    const p = await mk(null, true, '', true);
    await p.evaluate(() => { localStorage.removeItem('bwAnimSeen'); bwOpen(); });
    await p.click('#bwa-start');
    await p.waitForTimeout(80);
    assert.equal(await p.evaluate(() => BWAnim._deaf()), true, 'Missing audio fallback shows 🔈 Listen');
    await p.click('#bwa-next');
    assert.equal(await p.evaluate(() => BWAnim._i()), 1, 'Missing audio fallback still steps through');
    assert.deepEqual(p.errors, []);
    await p.close();
  }

  // ---- Never over 🌐 Friends or ?bw=<code> room link
  {
    const p = await mk();
    await p.evaluate(() => { localStorage.removeItem('bwAnimSeen'); bwOpen(); });
    await p.evaluate(() => BW.who('online'));
    assert.ok(!(await p.$('#bwa')) && await p.evaluate(() => !BWAnim.active()), '🌐 Friends stops tutorial quietly');
    await p.close();

    const q = await mk(null, true, '?bw=1234');
    await q.waitForTimeout(550);
    assert.ok(!(await q.$('#bwa')) && await q.evaluate(() => !localStorage.getItem('bwAnimSeen') && !BWAnim.active()), 'Opening ?bw=<code> skips tutorial and keeps bwAnimSeen unset');
    await q.close();
  }

  // ---- Rule 6 (Fit): 320 px, 390 px, iPad — zero horizontal overflow, notebook scrolls inline without covering Coach bar
  for (const [w, h] of [[320, 640], [390, 844], [820, 1180]]) {
    const p = await mk({ width: w, height: h }, true);
    for (const mode of ['step1', 'step5', 'step8', 'step9', 'try3sheet']) {
      await p.evaluate((m) => {
        localStorage.removeItem('bwAnimSeen'); bwOpen(); BWAnim.begin();
        const go = { step1: 0, step5: 4, step8: 7, step9: 8, try3sheet: 8 }[m];
        for (let k = 0; k < go; k++) BWAnim.next();
        if (m === 'step5') { BWAnim._st().nb = true; BW._demo.render(); }
        if (m === 'try3sheet') { BWAnim.tryIt(); BW.pick(8); BW.play(); BW.nb(); }
      }, mode);
      const fit = await p.evaluate(() => {
        const mc = document.querySelector('#bwModal .modal-content');
        const box = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return b.width && b.height ? { t: b.top, b: b.bottom, l: b.left, r: b.right } : null; };
        const over = (x, y) => !!(x && y && x.t < y.b - 1 && y.t < x.b - 1 && x.l < y.r - 1 && y.l < x.r - 1);
        const side = mc.scrollWidth <= mc.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1;
        const wide = [...document.querySelectorAll('#bwa button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).length;
        const cover = ['#bwa #bw-play', '#bwa #bw-next', '#bwa #bw-sheet'].some((q) => { const e = document.querySelector(q); if (!e) return false; e.scrollIntoView({ block: 'start' }); return over(box('#bwa-bar'), box(q)); });
        return { side, wide, cover };
      });
      assert.deepEqual(fit, { side: true, wide: 0, cover: false }, 'Rule 6 (Fit): ' + w + ' px ' + mode + ' — zero overflow or overlap ' + JSON.stringify(fit));
      await p.evaluate(() => { BWAnim.stop(true); BW.close(); });
    }
    assert.deepEqual(p.errors, []);
    await p.close();
  }

  await browser.close();
  console.log('shadow-tutorial-qa: OK — all 6 checkable rules passed (320 / 390 / iPad)' + (HAVE ? '; all 16 voice files present' : ' (voice files pending)'));
})().catch((e) => { console.error(e); process.exit(1); });
