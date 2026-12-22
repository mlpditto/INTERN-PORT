// 🧠 Daily Quiz (V101.487, docs/features/daily-quiz.md R1–R11, R13 open round V101.513, R14 auto-open opt-in V101.578): the REAL public/daily-quiz.js inside the REAL index.html on a 390 px / 320 px touch phone,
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
for (const r of ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10', 'R11', 'R13', 'R14']) assert.ok(doc.includes('- ' + r + ' '), 'the doc has rule ' + r);
// R14 (V101.578): the ⚙ Settings box — opt-in, saved like the other two boxes; the popup checks the field before anything else
assert.ok(/<div id="pi-settings" class="pi-settings" hidden>[\s\S]*<input type="checkbox" id="settings-dq-auto" data-field="dailyQuizAutoOpen" onchange="saveSettingsPref\(this\)"><b>Open Daily Quiz automatically<\/b><span>เปิดควิซประจำวันอัตโนมัติ 데일리 퀴즈 자동 열기<\/span><\/label>[\s\S]*id="settings-save-status"/.test(html), 'R14: ⚙ Settings has the Daily Quiz auto-open box (EN / TH / KO)');
assert.ok(/function later\(\) \{\s*if \(blocked\(\) \|\| S\.cur\) return;\s*if \(!autoOn\(\)\) return;/.test(js), 'R14: later() stops first when auto-open is off');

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
  await page.addInitScript(() => { if (!sessionStorage.dqInit) { sessionStorage.dqInit = 1; localStorage.setItem('quizUiLang', 'orig'); } });   // V101.512: the original until R9 (never chosen = Thai, tested there)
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
      // R14 (V101.578): never set / false / not exactly true = no popup at all, and no dailyQuizPopDay written
      out.autoOff = [];
      for (const v of [undefined, false, 'true', 1]) {
        window.myUserDoc = { id: 'U1', group: 'EXTERN', division: 'RSU', startDate: '2026-09-01' }; if (v !== undefined) window.myUserDoc.dailyQuizAutoOpen = v;
        dailyQuiz.later(); await wait(30);
        out.autoOff.push([dailyQuiz.autoOn(), !!document.getElementById('dq-sheet'), window.myUserDoc.dailyQuizPopDay === undefined, !__writes.some(w => w[2] && w[2].dailyQuizPopDay)]);
      }
      // R14: opening by hand still works with auto-open off, without spending the day's popup
      dailyQuiz.open(); await wait(10); out.handOpen = [!!document.getElementById('dq-sheet'), window.myUserDoc.dailyQuizPopDay === undefined];
      dailyQuiz.close(); await wait(10); out.handClosed = !document.getElementById('dq-sheet');
      window.myUserDoc = { id: 'U1', group: 'EXTERN', division: 'RSU', startDate: '2026-09-01', dailyQuizAutoOpen: true };   // the box in ⚙ Settings ticked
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
      let sh = document.getElementById('dq-sheet');
      out.shown = !!sh; if (!sh) return out;
      out.popDay = [window.myUserDoc.dailyQuizPopDay === today, __writes.some(w => w[0] === 'users' && w[1] === 'U1' && w[2].dailyQuizPopDay === today && w[3] && w[3].merge)];
      const rect = sh.getBoundingClientRect();
      out.sheet = { bottom: Math.round(innerHeight - rect.bottom), w: Math.round(rect.width), title: sh.querySelector('#dq-title').textContent, n: sh.querySelector('.dq-n').textContent, opts: sh.querySelectorAll('.dq-o').length + (sh.querySelector('.dq-txt') ? 'txt' : ''),
        role: sh.getAttribute('role'), anim: getComputedStyle(sh).animationName };
      const e0 = window.myUserDoc.dailyQuiz[today];
      const find = k => { const [id, i] = k.split('#'); return quizzesCache.find(z => z.id === id).questions[+i]; };
      out.saved = [e0.q.length, e0.a.join(','), e0.done];
      // ---- R13 Round 1: the questions without their choices, a text box, Skip / Next, ‹ back; nothing marked, nothing sent
      const T1 = 'my own answer one <b>x</b>', T3 = 'third: ยาตัวที่สาม';
      const typeIn = v => { const t = sh.querySelector('.dq-txt'); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); };
      const lab = () => [sh.querySelector('.dq-n').textContent, (sh.querySelector('.dq-rd') || {}).textContent, sh.querySelectorAll('.dq-o').length, !!sh.querySelector('.dq-txt'), sh.querySelector('.dq-go').textContent, !!sh.querySelector('.dq-back'), !!sh.querySelector('.dq-why')];
      out.o1 = lab().concat([document.activeElement === sh.querySelector('.dq-txt'), !!sh.querySelector('.dq-lang'), (sh.querySelector('.dq-q') || {}).textContent === (find(e0.q[0]).q || find(e0.q[0]).question)]);
      dailyQuiz.answer(0); out.o1noPick = window.myUserDoc.dailyQuiz[today].a.join(',');
      typeIn(T1); out.o1typed = sh.querySelector('.dq-go').textContent;
      sh.querySelector('.dq-go').click(); await wait(10);
      out.o2 = lab();
      // close mid-round, reopen: same question, the typed answer kept
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await wait(10);
      dailyQuiz.open(); await wait(10); sh = document.getElementById('dq-sheet');
      out.o2again = sh.querySelector('.dq-n').textContent;
      sh.querySelector('.dq-back').click(); await wait(10);
      out.o1kept = [sh.querySelector('.dq-n').textContent, sh.querySelector('.dq-txt').value, sh.querySelector('.dq-go').textContent];
      sh.querySelector('.dq-go').click(); await wait(10);
      sh.querySelector('.dq-go').click(); await wait(10);   // question 2 left empty = Skip
      out.o3 = lab();
      typeIn(T3); out.o3typed = sh.querySelector('.dq-go').textContent;
      sh.querySelector('.dq-go').click(); await wait(10);
      // ---- Round 2: the same 3 with their choices
      out.r2 = [sh.querySelector('.dq-n').textContent, (sh.querySelector('.dq-rd') || {}).textContent, sh.querySelectorAll('.dq-o').length, !!sh.querySelector('.dq-txt')];
      out.local = JSON.parse(localStorage.getItem('dqOpen_U1_' + today) || 'null');
      out.leak = JSON.stringify(window.__writes).indexOf('my own answer') >= 0 || JSON.stringify(window.__writes).indexOf('ยาตัวที่สาม') >= 0 || JSON.stringify(window.myUserDoc).indexOf('my own answer') >= 0;
      out.stillNull = window.myUserDoc.dailyQuiz[today].a.join(',');
      // answer wrong on purpose: pick an option that is not the key
      const key0 = find(e0.q[0]).correct, wrongPick = (key0 + 1) % 4;
      sh.querySelectorAll('.dq-o')[wrongPick].click(); await wait(20);
      out.locked = [sh.querySelector('.dq-o.key').dataset.j === String(key0), sh.querySelector('.dq-o.bad').dataset.j === String(wrongPick), sh.querySelectorAll('.dq-o[disabled]').length, sh.querySelector('.dq-v') ? 'a visible verdict line' : sh.querySelector('.dq-sr').textContent,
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
      // R13 score page: You wrote · You chose · Answer per question
      const k0 = find(e.q[0]).correct;
      out.sum = [...document.querySelectorAll('#dq-sheet .dq-sum > div')].map(d => d.textContent);
      out.sumK = [k0, 'ABCD'.charAt(k0)];
      out.sumEsc = !!document.querySelector('#dq-sheet .dq-sum .dq-l b, #dq-sheet .dq-sum .dq-st b + b');
      // V101.514: the question first (2 lines, tap = all), then You wrote / You chose / Answer on their own lines
      const items = [...document.querySelectorAll('#dq-sheet .dq-sum > div')];
      out.sumStem = items.map((d, i) => { const st = d.querySelector('.dq-st'); return st && st.textContent.trim() === (i + 1) + '. ' + (find(e.q[i]).q || find(e.q[i]).question) && d.firstElementChild === st; });
      out.sumLines = items.map(d => [...d.querySelectorAll('.dq-l')].map(l => l.textContent.split(':')[0]));
      out.sumLineTops = items.map(d => { const t = [...d.querySelectorAll('.dq-l')].map(l => Math.round(l.getBoundingClientRect().top)); return t.every((v, j) => !j || v > t[j - 1]); });
      const st0 = items[0].querySelector('.dq-st'), cs = getComputedStyle(st0);
      out.clamp = [cs.webkitLineClamp || cs.getPropertyValue('-webkit-line-clamp'), parseInt(cs.fontWeight, 10) >= 700, st0.getAttribute('aria-expanded')];
      st0.click(); out.clampOpen = [st0.getAttribute('aria-expanded'), getComputedStyle(st0).display, !!document.getElementById('dq-sheet')];
      st0.click(); out.clampBack = st0.getAttribute('aria-expanded');
      return Object.assign(out, { e: JSON.parse(JSON.stringify(e)) });
    });
    assert.deepEqual(r.autoOff, [[false, false, true, true], [false, false, true, true], [false, false, true, true], [false, false, true, true]], 'R14: auto-open off unless dailyQuizAutoOpen === true — no sheet, no dailyQuizPopDay');
    assert.deepEqual([r.handOpen, r.handClosed], [[true, true], true], 'R14: opening by hand still works and does not spend the day\'s popup');
    assert.equal(r.owed, true, 'R7: the "still to do" sheet sees today\'s quiz as owed');
    assert.equal(r.artOff, false, 'R7: the 📰 article popup is off');
    assert.equal(r.busy, false, 'R1: never on top of another popup');
    assert.equal(r.held, false, 'R1/R7: yields while the 🔔 "still to do" sheet holds the day');
    assert.equal(r.shown, true, 'R1: opens once the other popup has closed');
    assert.deepEqual(r.popDay, [true, true], 'R1: writes dailyQuizPopDay (merge) the day it opens');
    assert.ok(r.sheet.bottom === 0 && r.sheet.w === 390, 'a bottom sheet across the phone: ' + JSON.stringify(r.sheet));
    assert.deepEqual([r.sheet.title, r.sheet.n, r.sheet.opts, r.sheet.role], ['Daily Quiz', '1 / 3', '0txt', 'dialog'], 'R13: one question at a time, 1 / 3 — Round 1 has a text box and no choices');
    assert.deepEqual(r.o1, ['1 / 3', 'Round 1 · Your own answer', 0, true, 'Skip', false, false, true, true, true], 'R13: Round 1 = the stem, no choices, a focused text box, Skip while empty, no ‹ on question 1, nothing marked; the language capsule stays');
    assert.equal(r.o1noPick, ',,', 'R13: no choice can be picked in Round 1');
    assert.equal(r.o1typed, 'Next', 'R13: Skip turns into Next once something is typed');
    assert.deepEqual(r.o2, ['2 / 3', 'Round 1 · Your own answer', 0, true, 'Skip', true, false], 'R13: Next → question 2 of Round 1, with ‹ back');
    assert.equal(r.o2again, '2 / 3', 'R13: closing mid-round and reopening goes back where it stopped');
    assert.deepEqual(r.o1kept, ['1 / 3', 'my own answer one <b>x</b>', 'Next'], 'R13: ‹ goes back; the typed answer is kept');
    assert.deepEqual(r.o3, ['3 / 3', 'Round 1 · Your own answer', 0, true, 'Answer again with choices ▸', true, false], 'R13: question 3 ends Round 1 with "Answer again with choices ▸"');
    assert.equal(r.o3typed, 'Answer again with choices ▸', 'R13: the last button stays "Answer again with choices ▸" once typed');
    assert.deepEqual(r.r2, ['1 / 3', 'Round 2 · Choices', 4, false], 'R13: Round 2 = the same questions from 1 / 3 with their choices, no text box');
    assert.deepEqual(r.local && [r.local.o, r.local.done], [['my own answer one <b>x</b>', '', 'third: ยาตัวที่สาม'], true], 'R13: the typed answers are kept in this browser (localStorage dqOpen_<uid>_<day>), skip = empty');
    assert.equal(r.leak, false, 'R13: typed answers never reach Firestore (no write, not on the user doc)');
    assert.equal(r.stillNull, ',,', 'R13: Round 1 saves no choice and no score');
    assert.equal(r.sheet.anim, 'none', 'R8: Reduce Motion = no animation');
    assert.deepEqual(r.saved, [3, ',,', false], 'R5: today\'s 3 are saved when the sheet opens, no answers yet');
    assert.deepEqual(r.locked, [true, true, 4, '✗ Not quite', true], 'tap = locked; the key green, the wrong pick red; the explanation shows (markdown); R10: no visible ✓ Correct / ✗ Not quite line, screen readers still hear it');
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
    assert.equal(r.sum.length, 3, 'R13: the score page lists the 3 questions');
    assert.ok(r.sum[0].includes('You wrote: my own answer one <b>x</b>') && /You chose: ✗ [A-D]\. /.test(r.sum[0]) && r.sum[0].includes('Answer: ' + r.sumK[1] + '. '), 'R13: question 1 = You wrote · You chose (✗, picked wrong on purpose) · Answer, typed text shown as text: ' + r.sum[0]);
    assert.ok(r.sum[1].includes('You wrote: (skipped)') && r.sum[1].includes('You chose: ✓ '), 'R13: a skipped question says (skipped); the right pick ✓: ' + r.sum[1]);
    assert.ok(r.sum[2].includes('You wrote: third: ยาตัวที่สาม'), 'R13: question 3 shows what was typed: ' + r.sum[2]);
    assert.equal(r.sumEsc, false, 'R13: typed HTML is escaped, never rendered');
    assert.deepEqual(r.sumStem, [true, true, true], 'R13 (V101.514): each question on the score page starts with its question ("1. …")');
    assert.deepEqual(r.sumLines, [['You wrote', 'You chose', 'Answer'], ['You wrote', 'You chose', 'Answer'], ['You wrote', 'You chose', 'Answer']], 'R13 (V101.514): then You wrote / You chose / Answer, one line each');
    assert.deepEqual(r.sumLineTops, [true, true, true], 'R13 (V101.514): the three lines sit under each other, not on one row');
    assert.deepEqual(r.clamp, ['2', true, 'false'], 'R13 (V101.514): the question is bold and cut to 2 lines');
    assert.deepEqual([r.clampOpen, r.clampBack], [['true', 'block', true], 'false'], 'R13 (V101.514): tap the question = the whole question (the sheet stays open); tap again = 2 lines');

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
      out.detail = [!!box.querySelector('.dq-cont'), box.querySelectorAll('.dq-why').length, box.querySelectorAll('.dq-lk .ok').length];
      out.hWrote = [...box.querySelectorAll('.dq-lw')].map(d => d.textContent);
      const fq = k => { const [id, i] = k.split('#'); return quizzesCache.find(z => z.id === id).questions[+i]; };
      out.hStem = [...box.querySelectorAll('.dq-st')].map((b, i) => b.textContent.trim() === (i + 1) + '. ' + (fq(e.q[i]).q || fq(e.q[i]).question));
      out.hLines = [...box.querySelectorAll('.dq-ha')].map(d => [...d.querySelectorAll('.dq-l')].map(l => l.textContent.split(':')[0]));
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
    assert.ok(w.pill, 'R6: +1 Beri shows when the server paid');
    assert.deepEqual(w.toasts, [], 'R10: the Beri shows once — the badge in the sheet, no toast on top');
    assert.ok(/✓ 2\/3/.test(w.pill2), 'a finished row says ✓ n/3: ' + w.pill2);
    assert.deepEqual(w.hWrote, ['You wrote: my own answer one <b>x</b>', 'You wrote: (skipped)', 'You wrote: third: ยาตัวที่สาม'], 'R13: the History row shows what was typed in Round 1 on this browser');
    assert.deepEqual(w.detail, [false, 3, 3], 'a finished row: no Continue, every explanation, the key in green on each question');
    assert.deepEqual(w.hStem, [true, true, true], 'R13 (V101.514): the History row shows each question first');
    assert.deepEqual(w.hLines, [['You wrote', 'You chose', 'Answer'], ['You wrote', 'You chose', 'Answer'], ['You wrote', 'You chose', 'Answer']], 'R13 (V101.514): History = You wrote / You chose / Answer, one line each');
    assert.equal(w.past[0], false, 'R1: a past day is read-only (no Continue)');
    assert.ok(!/Continue/.test(w.past[1]), 'R1: a past unfinished day shows its score, not Continue');
    assert.equal(w.owedAfter, false, 'R7: done today = nothing owed');
    assert.equal(w.rows, 2, 'History lists one 🧠 row per day');
    assert.ok(w.chip, 'History has the 🧠 type chip');

    // ---- R11: ‹ Review on the score page, ‹ back on a question — answers stay locked, no second save / award
    const rv = await page.evaluate(async () => {
      const wait = ms => new Promise(res => setTimeout(res, ms));
      const asked = []; window.awardAct = async k => { asked.push(k); return { status: 'already' }; };
      const nW = window.__writes.length;
      dailyQuiz.open(); await wait(10);
      const sh = document.getElementById('dq-sheet'), out = {};
      const back = sh.querySelector('.dq-end ~ .dq-btns .dq-back'), done = sh.querySelector('.dq-end ~ .dq-btns .dq-go');
      out.row = [back && back.textContent, done && done.textContent, !!back && !!done && Math.abs(back.getBoundingClientRect().top - done.getBoundingClientRect().top) < 2];
      back.click(); await wait(10);
      out.q3 = [sh.querySelector('.dq-n').textContent, sh.querySelectorAll('.dq-o[disabled]').length, !!sh.querySelector('.dq-why'), sh.querySelector('.dq-go').textContent];
      sh.querySelector('.dq-back').click(); await wait(10);
      out.q2 = sh.querySelector('.dq-n').textContent;
      sh.querySelector('.dq-back').click(); await wait(10);
      out.q1 = [sh.querySelector('.dq-n').textContent, !!sh.querySelector('.dq-back')];
      for (let i = 0; i < 3; i++) { sh.querySelector('.dq-go').click(); await wait(10); }
      out.end = !!sh.querySelector('.dq-end');
      out.noSave = [window.__writes.length - nW, asked.length];
      dailyQuiz.close();
      return out;
    });
    assert.deepEqual(rv.row, ['‹ Review', 'Done', true], 'R11: the score page has ‹ Review next to Done, in one row');
    assert.deepEqual(rv.q3, ['3 / 3', 4, true, 'See my score'], 'R11: ‹ Review opens question 3, still locked, with its explanation');
    assert.equal(rv.q2, '2 / 3', 'R11: ‹ goes to the question before');
    assert.deepEqual(rv.q1, ['1 / 3', false], 'R11: no ‹ on question 1');
    assert.equal(rv.end, true, 'R11: Next walks back to the score page');
    assert.deepEqual(rv.noSave, [0, 0], 'R11: reviewing a finished day writes nothing and asks no second award');

    // ---- R10: a toast only when the sheet was closed before the server answered
    const late = await page.evaluate(async () => {
      const wait = ms => new Promise(res => setTimeout(res, ms)), today = dailyQuiz._bkkDay(Date.now());
      const toasts = [], tf = window.showToast, tc = window.toastCountdown; window.showToast = m => toasts.push(m); window.toastCountdown = ms => toasts.push('drain ' + ms);
      window.awardAct = () => new Promise(res => setTimeout(() => res({ status: 'awarded' }), 60));
      const e = window.myUserDoc.dailyQuiz[today]; e.done = false;
      dailyQuiz.open(); await wait(10);
      document.querySelector('#dq-sheet .dq-go').click(); await wait(5);
      dailyQuiz.close(); await wait(120);
      window.showToast = tf; window.toastCountdown = tc;
      return toasts;
    });
    assert.deepEqual(late, ['🪙 +1 Beri', 'drain 7000'], 'R10: closed before the server paid = one toast instead of the badge, and it drains as a line and closes itself after 7 s');

    // ---- R9: question language capsule
    const tr = await page.evaluate(async () => {
      const wait = ms => new Promise(res => setTimeout(res, ms)), today = dailyQuiz._bkkDay(Date.now()), out = {};
      out.real = typeof window.qtTranslateText === 'function';
      const realTr = window.qtTranslateText, calls = [];
      window.qtTranslateText = async (t, l) => { calls.push(l); await wait(30); if (l === 'ko') throw new Error('offline'); return { text: '[' + l + '] ' + t, source: 'typhoon' }; };
      Object.keys(localStorage).filter(k => k.indexOf('dq_tr_') === 0).forEach(k => localStorage.removeItem(k));
      localStorage.removeItem('quizUiLang');
      const e = window.myUserDoc.dailyQuiz[today]; e.done = false; e.a = [null, null, null];
      const find = k => { const [id, i] = k.split('#'); return quizzesCache.find(z => z.id === id).questions[+i]; };
      // question 2 has an admin-made Thai translation on its quiz
      const [id2, i2] = e.q[1].split('#'), z2 = quizzesCache.find(z => z.id === id2);
      z2.translations = { th: { questions: [] } }; z2.translations.th.questions[+i2] = { q: 'PRE-TH', options: ['ก', 'ข', 'ค', 'ง'] };
      dailyQuiz.open(); await wait(10);
      const sh = document.getElementById('dq-sheet'), q0 = find(e.q[0]);
      out.chips = [...sh.querySelectorAll('.dq-lang button')].map(b => b.textContent + (b.classList.contains('on') ? '*' : ''));
      out.def = [(sh.querySelector('.dq-ts') || {}).textContent, localStorage.getItem('quizUiLang')];
      sh.querySelector('.dq-lang [data-l="th"]').click(); await wait(5);
      out.wait = [(sh.querySelector('.dq-ts') || {}).textContent, sh.querySelector('.dq-q').textContent.trim() === (q0.q || q0.question)];
      await wait(60);
      out.th = [sh.querySelector('.dq-q').textContent.trim(), sh.querySelector('.dq-o span').textContent, !sh.querySelector('.dq-ts'), localStorage.getItem('quizUiLang')];
      const k0 = dailyQuiz._keyOf(q0);
      sh.querySelectorAll('.dq-o')[k0].click(); await wait(10);
      out.key = [sh.querySelector('.dq-o.key').dataset.j === String(k0), window.myUserDoc.dailyQuiz[today].a[0] === k0, /^\[th\] /.test(sh.querySelector('.dq-why').textContent.trim())];
      sh.querySelector('.dq-go').click(); await wait(80);
      out.pre = [sh.querySelector('.dq-q').textContent.trim(), sh.querySelector('.dq-o span').textContent];
      out.preCalls = calls.length;
      // a failed translation keeps the original and says so
      sh.querySelector('.dq-lang [data-l="ko"]').click(); await wait(80);
      out.fail = [(sh.querySelector('.dq-ts') || {}).textContent, sh.querySelector('.dq-q').textContent.trim() === (find(e.q[1]).q || find(e.q[1]).question)];
      sh.querySelector('.dq-lang [data-l="orig"]').click(); await wait(10);
      out.orig = sh.querySelector('.dq-q').textContent.trim() === (find(e.q[1]).q || find(e.q[1]).question);
      dailyQuiz.close();
      // History shows the translation already made
      localStorage.setItem('quizUiLang', 'th');
      const box = document.createElement('div'); box.innerHTML = dailyQuiz.detailHtml(dailyQuiz.historyItems().find(i => i.metadata.day === today));
      out.hist = /\[th\] /.test(box.querySelector('.dq-hq').textContent);
      localStorage.removeItem('quizUiLang'); delete z2.translations; window.qtTranslateText = realTr;
      e.done = true; e.a = e.a.map(v => v == null ? 0 : v);
      return out;
    });
    assert.equal(tr.real, true, 'R9: the page has the quiz runner\'s translator (qtTranslateText)');
    assert.deepEqual(tr.chips, ['🇺🇸', '🇹🇭*', '🇰🇷'], 'R9: the capsule = the original (its own flag) + the other two languages; never chosen = 🇹🇭 Thai on (V101.512)');
    assert.deepEqual(tr.def, ['⏳ Translating…', null], 'R9: never chosen = Thai starts translating at once, and nothing is saved until the user picks');
    assert.deepEqual(tr.wait, ['⏳ Translating…', true], 'R9: while it works the row says ⏳ Translating… and the original shows');
    assert.ok(/^\[th\] /.test(tr.th[0]) && tr.th[1] === '[th] Alpha' && tr.th[2] && tr.th[3] === 'th', 'R9: the question and its choices switch to Thai; the choice is kept (quizUiLang): ' + JSON.stringify(tr.th));
    assert.deepEqual(tr.key, [true, true, true], 'R9: the key and the saved answer are positions — Thai changes neither; the explanation is translated too');
    assert.deepEqual(tr.pre, ['PRE-TH', 'ก'], 'R9: the admin-made translation on the quiz comes first');
    assert.deepEqual(tr.fail, ['⚠️ Could not translate — original shown', true], 'R9: a failed translation says so and keeps the original');
    assert.equal(tr.orig, true, 'R9: the original flag goes back to the original');
    assert.equal(tr.hist, true, 'R9: History shows a translation already made');

    // ---- languages (R8)
    const lang = await page.evaluate(async () => {
      const wait = ms => new Promise(res => setTimeout(res, ms)), today = dailyQuiz._bkkDay(Date.now());
      const e = window.myUserDoc.dailyQuiz[today]; e.done = false; e.a = [null, null, null];
      const out = {};
      const ok = 'dqOpen_U1_' + today, keep = localStorage.getItem(ok);
      for (const [cls, l] of [['lang-th-on', 'th'], ['lang-kr-on', 'ko']]) {
        localStorage.removeItem(ok); document.body.classList.add(cls); dailyQuiz.open(); await wait(10);
        const s1 = document.getElementById('dq-sheet');
        out[l + '1'] = [s1.querySelector('.dq-rd').textContent, s1.querySelector('.dq-go').textContent, s1.querySelector('.dq-txt').getAttribute('placeholder')];
        s1.querySelector('.dq-go').click(); await wait(5); s1.querySelector('.dq-go').click(); await wait(5);
        out[l + '3'] = s1.querySelector('.dq-go').textContent;
        s1.querySelector('.dq-go').click(); await wait(5);
        out[l + '2'] = s1.querySelector('.dq-rd').textContent;
        dailyQuiz.close(); localStorage.setItem(ok, keep);
        dailyQuiz.open(); await wait(10);
        document.querySelector('#dq-sheet .dq-o').click(); await wait(10);
        out[l] = [document.querySelector('#dq-sheet .dq-go').textContent, document.querySelector('#dq-sheet .dq-x').getAttribute('aria-label')];
        dailyQuiz.close(); document.body.classList.remove(cls); e.a = [null, null, null];
      }
      return out;
    });
    assert.deepEqual({ th: lang.th, ko: lang.ko }, { th: ['ข้อต่อไป', 'ปิด'], ko: ['다음', '닫기'] }, 'R8: TH / KO labels');
    assert.deepEqual([lang.th1, lang.th3, lang.th2], [['รอบ 1 · พิมพ์คำตอบเอง', 'ข้าม', 'พิมพ์คำตอบของคุณ — ยังไม่มีตัวเลือก'], 'ตอบอีกครั้งแบบมีตัวเลือก ▸', 'รอบ 2 · เลือกคำตอบ'], 'R13: Thai labels of both rounds');
    assert.deepEqual([lang.ko1, lang.ko3, lang.ko2], [['1라운드 · 직접 답하기', '건너뛰기', '직접 답을 써 보세요 — 보기는 아직 없어요'], '보기를 보고 다시 답하기 ▸', '2라운드 · 보기 선택'], 'R13: Korean labels of both rounds');
    assert.deepEqual(errors, [], 'no page errors: ' + errors.join(' | '));
    await ctx.close();

    // ---- 320 px fit (R8)
    const small = await boot(browser, 320);
    const fit = await small.page.evaluate(async () => {
      const wait = ms => new Promise(res => setTimeout(res, ms));
      quizzesCache[0].questions[0].q = 'Which of the following is the best first-line choice for a long question that wraps onto several lines on a small phone?';
      quizzesCache.forEach(z => (z.questions || []).forEach(q => { q.options = ['A long option text that must wrap inside the card on a 320 px phone', 'Short', 'Another fairly long option text here', 'D']; }));
      window.myUserDoc = { id: 'U1' }; dailyQuiz.open(); await wait(20);
      const sh = document.getElementById('dq-sheet'), r = sh.getBoundingClientRect();
      // R13 Round 1 at 320 px: the text box and the button fit
      const t = sh.querySelector('.dq-txt'); t.value = 'x'.repeat(400); t.dispatchEvent(new Event('input', { bubbles: true }));
      const over1 = [...sh.querySelectorAll('*')].filter(el => { const b = el.getBoundingClientRect(); return b.width && (b.right > r.right + 0.5 || b.left < r.left - 0.5); }).map(el => el.className || el.tagName);
      const open1 = { over1, txtW: Math.round(t.getBoundingClientRect().width), txtFont: parseFloat(getComputedStyle(t).fontSize), max: t.maxLength, goH1: Math.round(sh.querySelector('.dq-go').getBoundingClientRect().height) };
      for (let i = 0; i < 3; i++) { sh.querySelector('.dq-go').click(); await wait(10); }
      document.querySelector('#dq-sheet .dq-o').click(); await wait(10);
      const over = [...sh.querySelectorAll('*')].filter(el => { const b = el.getBoundingClientRect(); return b.width && (b.right > r.right + 0.5 || b.left < r.left - 0.5); }).map(el => el.className || el.tagName);
      const go = sh.querySelector('.dq-go').getBoundingClientRect();
      const optH0 = Math.round(sh.querySelector('.dq-o').getBoundingClientRect().height), goH0 = Math.round(sh.querySelector('.dq-go').getBoundingClientRect().height);
      // V101.514: the score page at 320 px — question + 3 lines inside the sheet
      for (let i = 0; i < 3; i++) { const o = sh.querySelector('.dq-o:not([disabled])'); if (o) { o.click(); await wait(10); } sh.querySelector('.dq-go').click(); await wait(20); }
      const r2 = sh.getBoundingClientRect();
      const overSum = [...sh.querySelectorAll('.dq-sum *')].filter(el => { const b = el.getBoundingClientRect(); return b.width && (b.right > r2.right + 0.5 || b.left < r2.left - 0.5); }).map(el => el.className || el.tagName);
      const sumN = sh.querySelectorAll('.dq-sum .dq-st').length, st = sh.querySelector('.dq-sum .dq-st');
      const clampH = st ? Math.round(st.getBoundingClientRect().height) : 0, lh = st ? parseFloat(getComputedStyle(st).lineHeight) : 0;
      const sum320 = { overSum, sumN, twoLines: !!st && clampH <= Math.ceil(lh * 2) + 1, clampH, lh };
      return { sum320, open1, w: Math.round(r.width), scroll: sh.scrollWidth <= sh.clientWidth, over, goH: goH0, optH: optH0 };
    });
    assert.equal(fit.w, 320, 'R8: the sheet spans a 320 px phone');
    assert.ok(!fit.open1.over1.length && fit.open1.txtW <= 300 && fit.open1.goH1 >= 44, 'R13: Round 1 fits 320 px (text box inside the sheet, button ≥ 44 px): ' + JSON.stringify(fit.open1));
    assert.ok(fit.sum320.sumN === 3 && !fit.sum320.overSum.length && fit.sum320.twoLines, 'R13 (V101.514): the score page fits 320 px and a long question stays at 2 lines: ' + JSON.stringify(fit.sum320));
    assert.ok(fit.open1.txtFont >= 16 && fit.open1.max === 300, 'R13: the text box is 16 px (no iPhone zoom) and takes up to 300 letters: ' + JSON.stringify(fit.open1));
    assert.ok(fit.scroll && !fit.over.length, 'R8: nothing sticks out sideways at 320 px: ' + JSON.stringify(fit.over));
    assert.ok(fit.goH >= 44 && fit.optH >= 44, 'R8: tap targets ≥ 44 px: ' + JSON.stringify(fit));
    assert.deepEqual(small.errors, [], 'no page errors at 320 px: ' + small.errors.join(' | '));
    await small.ctx.close();
    console.log('PASS: 🧠 Daily Quiz — R13 open round (no choices, Skip/Next/‹, kept locally only) → choices → You wrote · You chose · Answer; pool (ended + tagged, explained single-answer), same 3 for everyone a day, full round before repeats, once a day, waits for other popups and the 🔔 sheet, locks + key/red + explanation, saved per day, Continue, +1 Beri via awardAct, History rows + chip, past days read-only, TH/KO, Reduce Motion, 320 px; 📰 popup off; R14 no popup unless ⚙ Settings → Open Daily Quiz automatically');
  } finally { await browser.close(); }
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
