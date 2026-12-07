// 🧠 Daily Quiz (V101.487, docs/features/daily-quiz.md R1–R8): the REAL public/daily-quiz.js inside the REAL index.html on a 390 px / 320 px touch phone,
// with a fake Firestore (nothing leaves the page). Every assert names the rule it checks.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const html = fs.readFileSync('public/index.html', 'utf8').replace(/\r\n/g, '\n');
const js = fs.readFileSync('public/daily-quiz.js', 'utf8'), arts = fs.readFileSync('public/articles.js', 'utf8'), doc = fs.readFileSync('docs/features/daily-quiz.md', 'utf8');
assert.ok(/<script src="daily-quiz\.js\?v=V101\.\d+" defer><\/script>/.test(html), 'index.html loads daily-quiz.js');
assert.ok(/if \(window\.internArticles\) internArticles\.onUserDoc\(\);[^\n]*\n\s*if \(window\.dailyQuiz\) dailyQuiz\.onUserDoc\(\);/.test(html), 'the users/{uid} snapshot hands over to daily-quiz.js');
assert.ok(/quizzesCache = s\.docs\.map[^\n]*\n\s*window\.quizzesLoaded = true;/.test(html), 'the quizzes snapshot marks the cache as loaded');
assert.ok(/var POPUP = false;/.test(arts), 'R7: the 📰 article popup is switched off');
assert.ok(!/increment\(/.test(js), 'R6: the page never writes Beri itself');
for (const r of ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8']) assert.ok(doc.includes('- ' + r + ' '), 'the doc has rule ' + r);

const D = 864e5;
async function boot(browser, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'Asia/Bangkok', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    const facade = { collection: n => window.__fake.collection(n), runTransaction: f => window.__fake.runTransaction(f) };
    const FieldValue = { serverTimestamp: () => 'TS', increment: n => ({ inc: n }), delete: () => 'DEL', arrayUnion: (...a) => a };
    const chain = new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : chain, apply: () => chain });
    window.firebase = new Proxy(function () {}, {
      get: (t, k) => k === 'firestore' ? Object.assign(() => facade, { FieldValue, Timestamp: { fromMillis: ms => ({ toMillis: () => ms }) } })
        : k === 'functions' ? () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }) : chain,
      apply: () => chain
    });
    window.__writes = [];
    window.__fake = {
      collection: n => ({
        where: () => ({ get: async () => ({ docs: [] }) }),
        doc: id => ({ id, path: n + '/' + id, set: async (v, o) => { window.__writes.push([n, id, JSON.parse(JSON.stringify(v)), o]); } })
      }),
      runTransaction: async f => f({ get: async () => ({ exists: false }), set: () => {} })
    };
  });
  await page.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.dailyQuiz && window.internArticles && typeof renderUnifiedHistory === 'function');
  await page.evaluate(({ D }) => {
    document.getElementById('main-app').style.setProperty('display', 'block', 'important');
    const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    document.querySelectorAll('.modal').forEach(m => { m.style.display = 'none'; });
    const g = document.getElementById('internGuideOverlay'); if (g) g.classList.remove('open');
    const now = Date.now(), q = (t, k, x) => ({ type: 'choice', q: t, content: '', options: ['Alpha', 'Bravo', 'Charlie', 'Delta'], correct: [k], explanation: x === undefined ? 'Because **' + t + '**' : x });   // the quiz bank's shape: stem in q, correct = [index]
    // ended bank quiz (3 usable + 1 without explanation + 1 multi-answer), a tagged set (2), a live quiz, a poll, a future quiz
    quizzesCache = [
      { id: 'ended', deadline: now - D, isActive: false, questions: [q('E0', 0), q('E1', 1), q('E2', 2), q('E3', 3, ''), Object.assign(q('E4', 0), { correct: [0, 1] })] },
      { id: 'set1', tags: ['daily-quiz'], isActive: false, questions: [q('S0', 1), Object.assign(q('', 2), { q: undefined, question: 'S1' })] },   // a hand-made set may use question
      { id: 'live', deadline: now + D, isActive: true, questions: [q('L0', 0)] },
      { id: 'poll', deadline: now - D, isPoll: true, questions: [q('P0', 0)] },
      { id: 'later', deadline: now + D, isActive: false, questions: [q('F0', 0)] }
    ];
    window.quizzesLoaded = true;
    userId = 'U1'; window.myRegistered = true;
  }, { D });
  return { ctx, page, errors };
}

(async () => {
  const browser = await chromium.launch();
  try {
    const { ctx, page, errors } = await boot(browser, 390);

    // ---- pure rules
    const p = await page.evaluate(({ D }) => {
      const Q = dailyQuiz, now = Date.now(), keys = Q._pool(quizzesCache, now);
      const days = ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12'];
      const big = Array.from({ length: 30 }, (_, i) => 'z#' + i);
      const round = [];
      for (let d = 0; d < 10; d++) round.push(...Q._pickDay(big, new Date(Date.UTC(2026, 11, 8 + d)).toISOString().slice(0, 10)));
      return {
        keys: keys.slice().sort(),
        ordered: JSON.stringify(keys) === JSON.stringify(Q._pool(quizzesCache.slice().reverse(), now)),
        same: JSON.stringify(Q._pickDay(keys, days[0])) === JSON.stringify(Q._pickDay(keys.slice(), days[0])),
        three: days.map(d => Q._pickDay(keys, d).length),
        nextDiffers: JSON.stringify(Q._pickDay(keys, days[0])) !== JSON.stringify(Q._pickDay(keys, days[1])),
        roundUnique: new Set(round).size, roundLen: round.length,
        usable: [Q._usable({ options: ['a', 'b'], correct: 0, question: 'x', explanation: 'y' }), Q._usable({ options: ['a', 'b'], correct: 0, question: 'x', explanation: '' }),
          Q._usable({ options: ['a'], correct: 0, question: 'x', explanation: 'y' }), Q._usable({ type: 'text', options: ['a', 'b'], correct: 0, question: 'x', explanation: 'y' }),
          Q._usable({ options: ['a', 'b'], correct: [1], question: 'x', explanation: 'y' }), Q._usable({ options: ['a', 'b'], correct: 5, question: 'x', explanation: 'y' }), Q._usable({ type: 'choice', q: 'x', content: '', options: ['a', 'b'], correct: [1], explanation: 'y' })],
        eligible: [Q._eligible({ id: '--x', tags: ['daily-quiz'] }, now), Q._eligible({ id: 'r', quizType: 'read_only', deadline: now - D }, now), Q._eligible({ id: 't', tagList: ['#Daily-Quiz'] }, now),
          Q._eligible({ id: 'n', deadline: { toMillis: () => now - 1 } }, now), Q._eligible({ id: 'nd' }, now)],
        bkk: Q._bkkDay(Date.UTC(2026, 11, 8, 17, 30))
      };
    }, { D });
    assert.deepEqual(p.keys, ['ended#0', 'ended#1', 'ended#2', 'set1#0', 'set1#1'], 'R3: ended + tagged quizzes, single-answer with an explanation; not live, not a poll, not a future quiz');
    assert.deepEqual(p.usable, [true, false, false, false, true, false, true], 'R3: usable = choice, ≥2 options, one valid key, an explanation (V101.488: the bank keeps the stem in q.q)');
    assert.deepEqual(p.eligible, [false, false, true, true, false], 'R3: "--" ids and read-only never; the daily-quiz tag (any case, #) or a passed deadline; no deadline and no tag = not in the pool');
    assert.ok(p.ordered && p.same, 'R2: the same pool and the same day give the same 3 questions, whatever order the quizzes load in');
    assert.deepEqual(p.three, [3, 3, 3, 3, 3], 'R2/D3: 3 questions a day');
    assert.ok(p.nextDiffers, 'R4: the next day takes the next 3');
    assert.deepEqual([p.roundUnique, p.roundLen], [30, 30], 'R4: a question comes back only after the whole pool went round (30 questions, 10 days, no repeat)');
    assert.equal(p.bkk, '2026-12-09', 'R1: the day is the Bangkok date (00:30 Bangkok = the next day)');

    // ---- the popup
    const r = await page.evaluate(async () => {
      const out = {}, wait = ms => new Promise(res => setTimeout(res, ms)), today = dailyQuiz._bkkDay(Date.now());
      window.myUserDoc = { id: 'U1', group: 'EXTERN', division: 'RSU', startDate: '2026-09-01' };
      out.owed = dailyQuiz.owed();
      out.artOff = internArticles._popupOn();
      // waits for another popup
      const enroll = document.getElementById('enrollModal'); enroll.style.display = 'flex';
      dailyQuiz.later(); out.busy = !!document.getElementById('dq-sheet');
      enroll.style.display = 'none';
      // the 🔔 "still to do" sheet holds the slot
      const held = window.owedRemind && owedRemind.holds; if (window.owedRemind) owedRemind.holds = () => true;
      dailyQuiz.later(); out.held = !!document.getElementById('dq-sheet');
      if (window.owedRemind) owedRemind.holds = held;
      await wait(2200);   // the retry after the modal closed
      const sh = document.getElementById('dq-sheet');
      out.shown = !!sh; if (!sh) return out;
      out.popDay = [window.myUserDoc.dailyQuizPopDay === today, __writes.some(w => w[0] === 'users' && w[1] === 'U1' && w[2].dailyQuizPopDay === today && w[3] && w[3].merge)];
      const rect = sh.getBoundingClientRect();
      out.sheet = { bottom: Math.round(innerHeight - rect.bottom), w: Math.round(rect.width), title: sh.querySelector('#dq-title').textContent, n: sh.querySelector('.dq-n').textContent, opts: sh.querySelectorAll('.dq-o').length,
        role: sh.getAttribute('role'), anim: getComputedStyle(sh).animationName };
      const e0 = window.myUserDoc.dailyQuiz[today];
      out.saved = [e0.q.length, e0.a.join(','), e0.done];
      // answer wrong on purpose: pick an option that is not the key
      const find = k => { const [id, i] = k.split('#'); return quizzesCache.find(z => z.id === id).questions[+i]; };
      const key0 = find(e0.q[0]).correct, wrongPick = (key0 + 1) % 4;
      sh.querySelectorAll('.dq-o')[wrongPick].click(); await wait(20);
      out.locked = [sh.querySelector('.dq-o.key').dataset.j === String(key0), sh.querySelector('.dq-o.bad').dataset.j === String(wrongPick), sh.querySelectorAll('.dq-o[disabled]').length, sh.querySelector('.dq-v').textContent,
        /<strong>|\*\*/.test(sh.querySelector('.dq-why').innerHTML)];
      sh.querySelectorAll('.dq-o')[key0].click(); out.noChange = window.myUserDoc.dailyQuiz[today].a[0] === wrongPick;
      out.write1 = (__writes.filter(w => w[2].dailyQuiz).pop() || [])[2];
      // close early, come back from History (Continue)
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await wait(20);
      out.esc = !!document.getElementById('dq-sheet');
      dailyQuiz.later(); out.sameDay = !!document.getElementById('dq-sheet');
      const it = dailyQuiz.historyItems();
      out.hist = it.map(i => [i.id, i.submissionType, i.noDelete, i.metadata.done]);
      out.pillCont = dailyQuiz.pillHtml(it[0]);
      const box = document.createElement('div'); box.innerHTML = dailyQuiz.detailHtml(it[0]); document.body.appendChild(box);
      out.detailOpen = [!!box.querySelector('.dq-cont'), box.querySelectorAll('.dq-why').length];
      box.querySelector('.dq-cont').click(); box.remove(); await wait(20);
      const sh2 = document.getElementById('dq-sheet');
      out.resume = sh2 ? sh2.querySelector('.dq-n').textContent : null;
      // Next: the 2nd question opened where it stopped; answer the rest with the key
      for (let i = 1; i < 3; i++) {
        const e = window.myUserDoc.dailyQuiz[today], s = document.getElementById('dq-sheet');
        s.querySelectorAll('.dq-o')[find(e.q[i]).correct].click(); await wait(10);
        s.querySelector('.dq-go').click(); await wait(10);
      }
      out.finishText = null;
      const asked = []; window.awardAct = async k => { asked.push(k); return { status: asked.length === 1 ? 'awarded' : 'already' }; };
      // the last Next was "See my score": it ran before awardAct was stubbed — reopen and check the end view, then finish via the server stub
      const e = window.myUserDoc.dailyQuiz[today];
      out.done = [e.done, e.ok, e.a.length];
      out.end = document.querySelector('#dq-sheet .dq-end b') && document.querySelector('#dq-sheet .dq-end b').textContent;
      return Object.assign(out, { e: JSON.parse(JSON.stringify(e)) });
    });
    assert.equal(r.owed, true, 'R7: the "still to do" sheet sees today\'s quiz as owed');
    assert.equal(r.artOff, false, 'R7: the 📰 article popup is off');
    assert.equal(r.busy, false, 'R1: never on top of another popup');
    assert.equal(r.held, false, 'R1/R7: yields while the 🔔 "still to do" sheet holds the day');
    assert.equal(r.shown, true, 'R1: opens once the other popup has closed');
    assert.deepEqual(r.popDay, [true, true], 'R1: writes dailyQuizPopDay (merge) the day it opens');
    assert.ok(r.sheet.bottom === 0 && r.sheet.w === 390, 'a bottom sheet across the phone: ' + JSON.stringify(r.sheet));
    assert.deepEqual([r.sheet.title, r.sheet.n, r.sheet.opts, r.sheet.role], ['Daily Quiz', '1 / 3', 4, 'dialog'], 'one question at a time, 1 / 3, its options');
    assert.equal(r.sheet.anim, 'none', 'R8: Reduce Motion = no animation');
    assert.deepEqual(r.saved, [3, ',,', false], 'R5: today\'s 3 are saved when the sheet opens, no answers yet');
    assert.deepEqual(r.locked, [true, true, 4, '✗ Not quite', true], 'tap = locked; the key green, the wrong pick red; the explanation shows (markdown)');
    assert.equal(r.noChange, true, 'a locked answer does not change');
    assert.ok(r.write1 && Array.isArray(r.write1.dailyQuiz[Object.keys(r.write1.dailyQuiz)[0]].q), 'R5: the answer is written to users/{uid}.dailyQuiz.<day>');
    assert.equal(r.esc, false, 'Esc closes and keeps the answers');
    assert.equal(r.sameDay, false, 'R1: once a day — it does not open again by itself');
    assert.deepEqual(r.hist.map(h => h.slice(1)), [['daily_quiz', true, false]], 'R5: one 🧠 History row per day, never deletable');
    assert.ok(/▶ Continue/.test(r.pillCont), 'today\'s unfinished row says ▶ Continue');
    assert.deepEqual(r.detailOpen, [true, 1], 'the row shows the Continue button and the explanation of the answered question only');
    assert.equal(r.resume, '2 / 3', 'Continue opens where it stopped');
    assert.deepEqual(r.done, [true, 2, 3], 'R5: finished, 2 of 3 right (the first on purpose wrong)');
    assert.equal(r.end, '2 of 3 correct', 'the end view shows the score');

    // ---- award: finishing asks the server once (R6)
    const w = await page.evaluate(async () => {
      const wait = ms => new Promise(res => setTimeout(res, ms)), today = dailyQuiz._bkkDay(Date.now());
      dailyQuiz.close(); await wait(10);
      const asked = [], toasts = [], tf = window.showToast;
      window.awardAct = async k => { asked.push(k); return { status: asked.length === 1 ? 'awarded' : 'already' }; };
      window.showToast = m => toasts.push(m);
      // a new day's entry, answered but not finished
      const e = window.myUserDoc.dailyQuiz[today]; e.done = false; e.a = e.a.slice();
      dailyQuiz.open(); await wait(10);
      document.querySelector('#dq-sheet .dq-go').click(); await wait(50);
      const out = { asked: asked.slice(), toasts: toasts.slice(), pill: !!document.querySelector('#dq-sheet .dq-beri') };
      window.showToast = tf;
      dailyQuiz.close();
      const it = dailyQuiz.historyItems()[0];
      out.pill2 = dailyQuiz.pillHtml(it);
      const box = document.createElement('div'); box.innerHTML = dailyQuiz.detailHtml(it);
      out.detail = [!!box.querySelector('.dq-cont'), box.querySelectorAll('.dq-why').length, box.querySelectorAll('.dq-ha .ok').length];
      // a past day: read-only (no Continue), and answer() does nothing
      window.myUserDoc.dailyQuiz['2026-01-01'] = { q: e.q.slice(), a: [null, null, null], ok: 0, done: false, at: Date.UTC(2026, 0, 1, 3) };
      const old = dailyQuiz.historyItems().find(i => i.metadata.day === '2026-01-01');
      box.innerHTML = dailyQuiz.detailHtml(old);
      out.past = [!!box.querySelector('.dq-cont'), dailyQuiz.pillHtml(old)];
      out.owedAfter = dailyQuiz.owed();
      // History renders the 🧠 row and its chip
      const c = document.getElementById('work-section-content'); if (c && c.style.display === 'none' && typeof toggleWorkSection === 'function') toggleWorkSection();
      try { switchWorkTab('history'); } catch (x) {}
      renderUnifiedHistory(); await wait(100);
      out.rows = document.querySelectorAll('[data-delete-type="daily_quiz"]').length;
      out.chip = !!document.querySelector('#unified-type-filters [data-filter="daily_quiz"]') || /🧠/.test((document.getElementById('unified-type-filters') || {}).textContent || '');
      return out;
    });
    assert.deepEqual(w.asked, ['dailyQuiz'], 'R6: finishing asks awardAct(\'dailyQuiz\')');
    assert.ok(w.pill && w.toasts.includes('🪙 +1 Beri'), 'R6: +1 Beri shows when the server paid');
    assert.ok(/✓ 2\/3/.test(w.pill2), 'a finished row says ✓ n/3: ' + w.pill2);
    assert.deepEqual(w.detail, [false, 3, 3], 'a finished row: no Continue, every explanation, the key in green on each question (your right pick, or the key next to the wrong one)');
    assert.equal(w.past[0], false, 'R1: a past day is read-only (no Continue)');
    assert.ok(!/Continue/.test(w.past[1]), 'R1: a past unfinished day shows its score, not Continue');
    assert.equal(w.owedAfter, false, 'R7: done today = nothing owed');
    assert.equal(w.rows, 2, 'History lists one 🧠 row per day');
    assert.ok(w.chip, 'History has the 🧠 type chip');

    // ---- languages (R8)
    const lang = await page.evaluate(async () => {
      const wait = ms => new Promise(res => setTimeout(res, ms)), today = dailyQuiz._bkkDay(Date.now());
      const e = window.myUserDoc.dailyQuiz[today]; e.done = false; e.a = [null, null, null];
      const out = {};
      for (const [cls, l] of [['lang-th-on', 'th'], ['lang-kr-on', 'ko']]) {
        document.body.classList.add(cls); dailyQuiz.open(); await wait(10);
        document.querySelector('#dq-sheet .dq-o').click(); await wait(10);
        out[l] = [document.querySelector('#dq-sheet .dq-go').textContent, document.querySelector('#dq-sheet .dq-x').getAttribute('aria-label')];
        dailyQuiz.close(); document.body.classList.remove(cls); e.a = [null, null, null];
      }
      return out;
    });
    assert.deepEqual(lang, { th: ['ข้อต่อไป', 'ปิด'], ko: ['다음', '닫기'] }, 'R8: TH / KO labels');
    assert.deepEqual(errors, [], 'no page errors: ' + errors.join(' | '));
    await ctx.close();

    // ---- 320 px fit (R8)
    const small = await boot(browser, 320);
    const fit = await small.page.evaluate(async () => {
      const wait = ms => new Promise(res => setTimeout(res, ms));
      quizzesCache[0].questions[0].q = 'Which of the following is the best first-line choice for a long question that wraps onto several lines on a small phone?';
      quizzesCache.forEach(z => (z.questions || []).forEach(q => { q.options = ['A long option text that must wrap inside the card on a 320 px phone', 'Short', 'Another fairly long option text here', 'D']; }));
      window.myUserDoc = { id: 'U1' }; dailyQuiz.open(); await wait(20);
      document.querySelector('#dq-sheet .dq-o').click(); await wait(10);
      const sh = document.getElementById('dq-sheet'), r = sh.getBoundingClientRect();
      const over = [...sh.querySelectorAll('*')].filter(el => { const b = el.getBoundingClientRect(); return b.width && (b.right > r.right + 0.5 || b.left < r.left - 0.5); }).map(el => el.className || el.tagName);
      const go = sh.querySelector('.dq-go').getBoundingClientRect();
      return { w: Math.round(r.width), scroll: sh.scrollWidth <= sh.clientWidth, over, goH: Math.round(go.height), optH: Math.round(sh.querySelector('.dq-o').getBoundingClientRect().height) };
    });
    assert.equal(fit.w, 320, 'R8: the sheet spans a 320 px phone');
    assert.ok(fit.scroll && !fit.over.length, 'R8: nothing sticks out sideways at 320 px: ' + JSON.stringify(fit.over));
    assert.ok(fit.goH >= 44 && fit.optH >= 44, 'R8: tap targets ≥ 44 px: ' + JSON.stringify(fit));
    assert.deepEqual(small.errors, [], 'no page errors at 320 px: ' + small.errors.join(' | '));
    await small.ctx.close();
    console.log('PASS: 🧠 Daily Quiz — pool (ended + tagged, explained single-answer), same 3 for everyone a day, full round before repeats, once a day, waits for other popups and the 🔔 sheet, locks + key/red + explanation, saved per day, Continue, +1 Beri via awardAct, History rows + chip, past days read-only, TH/KO, Reduce Motion, 320 px; 📰 popup off');
  } finally { await browser.close(); }
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
