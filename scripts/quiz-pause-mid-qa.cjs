// V101.480 ⏸ Break on a question page (owner pick ก + ค, 2026-12-07) — one assert per rule B3–B8 of docs/features/quiz-break.md.
// The REAL public/index.html + quiz-break.js + cheat-detector.js (file://, network blocked, Firebase stubbed).
//   node scripts/quiz-pause-mid-qa.cjs
const path = require('node:path'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const INDEX = pathToFileURL(path.resolve('public/index.html')).href;

(async () => {
    const browser = await chromium.launch({ headless: true });
    try {
        const ctx = await browser.newContext({ viewport: { width: 820, height: 1100 }, hasTouch: true, timezoneId: 'Asia/Bangkok' });
        const page = await ctx.newPage();
        const errors = []; page.on('pageerror', e => errors.push(e.message));
        const dialogs = []; page.on('dialog', d => { dialogs.push(d.message()); d.accept(); });
        await page.addInitScript(() => {
            window.__sets = [];
            const doc = (col, id) => ({ id, get: () => Promise.resolve({ exists: false, data: () => ({}) }), set: (d, o) => { window.__sets.push({ col, id, d: JSON.parse(JSON.stringify(d)), merge: !!(o && o.merge) }); return Promise.resolve(); }, update: (d) => { window.__sets.push({ col, id, d: JSON.parse(JSON.stringify(d)), update: true }); return Promise.resolve(); }, onSnapshot: () => () => {} });
            const q = (col) => ({ doc: (id) => doc(col, id), where: () => q(col), orderBy: () => q(col), limit: () => q(col), get: () => Promise.resolve({ docs: [], size: 0, empty: true, forEach: () => {} }), onSnapshot: () => () => {}, add: () => Promise.resolve({ id: 'x' }) });
            const fs = () => ({ collection: q, runTransaction: () => Promise.resolve({ status: 'skip' }), batch: () => ({ set() {}, update() {}, commit: () => Promise.resolve() }) });
            window.firebase = { auth: () => ({ currentUser: null, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(fs, { FieldValue: { serverTimestamp: () => 'TS', delete: () => 0, increment: n => n, arrayUnion: (...v) => v } }) };
        });
        await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
        await page.goto(INDEX, { waitUntil: 'load' });
        await page.waitForFunction(() => !!window.qzBreak && typeof window.initCheatDetector === 'function');
        await page.evaluate(() => { window.liff = window.liff || {}; });   // the LINE SDK is blocked here: stop the boot's 15 s reload from cutting the run

        // no Read first page anywhere: before V101.480 this quiz could never be paused
        const QUIZ = (o) => Object.assign({ id: 'pz1', title: 'Pause quiz', quizType: 'standard', timerMode: 'per_question', allowBreak: true, isActive: true, totalTimer: 300,
            questions: [
                { type: 'choice', q: 'Which drop is a beta-blocker?', options: ['Timolol', 'Latanoprost', 'Brimonidine'], correct: 0, timer: 60 },
                { type: 'choice', q: 'Pick one?', options: ['A', 'B'], correct: 0, timer: 60 },
                { type: 'choice', q: 'Pick another?', options: ['C', 'D'], correct: 1, timer: 60 }
            ], deadline: { toDate: () => new Date(Date.now() + 3 * 864e5) } }, o || {});
        await page.evaluate((src) => { window.__mk = new Function('o', 'return (' + src + ')(o);'); }, QUIZ.toString());
        const start = (o) => page.evaluate((o) => {
            document.getElementById('main-app').style.setProperty('display', 'block', 'important');
            const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
            window.requireRegistered = () => true;
            userId = 'U1'; userProfile = { displayName: 'NATT' };
            currentQuiz = window.__mk(o);
            quizzesCache = [currentQuiz]; quizAttemptsCache = { pz1: { quizId: 'pz1', userId: 'U1', status: 'started' } };
            isPracticeMode = false; currentStep = 0; shuffleMap = [[2, 0, 1], null, null]; primerSeen = []; answerChecked = [];
            userAnswers = new Array(3).fill(null); stepTimeRemaining = new Array(3).fill(null); durationsPerQuestion = new Array(3).fill(0); accumulatedTime = 0;
            timeLeftForStep = currentQuiz.timerMode === 'total_time' ? currentQuiz.totalTimer : 0;   // runQuiz sets the whole-quiz clock; renderQuizStep keeps it
            document.getElementById('quizModal').style.display = 'flex';
            renderQuizStep();
            // runQuiz ends with initCheatDetector(); this stub skips runQuiz, so start it the same way (no window.currentQuiz mirror: V101.480 exposes the real one)
            stopCheatDetector(); initCheatDetector();
        }, o || null);
        const st = () => page.evaluate(() => ({
            open: document.getElementById('quizModal').style.display, paused: document.getElementById('quizModal').classList.contains('qzb-paused'),
            hold: !!document.getElementById('qzb-hold'), blur: getComputedStyle(document.getElementById('quiz-run-container')).filter,
            left: timeLeftForStep, timer: document.getElementById('quiz-q-timer').innerText, dur: durationsPerQuestion[currentStep], step: currentStep,
            btn: (() => { const b = document.getElementById('btn-quiz-break'); return !!b && !b.hidden && getComputedStyle(b).display !== 'none'; })()
        }));
        const take = async (reason) => {
            await page.click('#btn-quiz-break');
            if (reason) await page.click(`#qzb-sheet [data-r="${reason}"]`);
            await page.click('#qzb-sheet .qzb-go');
            await page.waitForSelector('#qzb-hold .qzb-resume');
        };
        const hide = (on) => page.evaluate((on) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event(on ? 'blur' : 'focus')); }, on);

        // ---- per-question quiz, question 1 not answered yet
        await start();
        // V101.480: the detector sees the runner's quiz and user (before: window.currentQuiz was undefined, so it never started)
        assert.deepEqual(await page.evaluate(() => [window.currentQuiz === currentQuiz, window.userId, cheatMonitor.active]), [true, 'U1', true], 'cheat detector is live in a quiz');
        {
            const c = await page.evaluate(() => cheatMonitor.tabSwitchCount);
            await hide(true); await hide(false);
            assert.equal(await page.evaluate(() => cheatMonitor.tabSwitchCount), c + 1, 'leaving the quiz counts');
            await page.waitForFunction(() => __sets.some(x => x.col === 'quiz_attempts' && x.id === 'pz1_U1' && x.d.cheatMonitoring && x.d.cheatMonitoring.summary.tabSwitchCount >= 1), null, { timeout: 8000 });
            await page.evaluate(() => { stopCheatDetector(); initCheatDetector(); });   // fresh counts for the B7 checks below
        }
        let s = await st();
        assert.ok(s.btn, 'B3: ⏸ on a question page of a quiz with no Read first');
        await page.waitForTimeout(2200);
        await page.click('#btn-quiz-break');
        const sheet = await page.evaluate(() => ({ head: document.querySelector('#qzb-sheet b').innerText, meta: document.querySelector('#qzb-sheet .qzb-meta').innerText }));
        assert.equal(sheet.head, '⏸ Break during question 1');
        assert.match(sheet.meta, /s left, stopped/); assert.match(sheet.meta, /blurred until ▶ Resume/);
        await page.click('#qzb-sheet .qzb-no');
        assert.equal(await page.evaluate(() => __sets.filter(x => x.d.pausedAt).length), 0, 'Cancel writes nothing');

        await take('work');
        s = await st();
        assert.ok(s.open === 'flex' && s.paused && s.hold, 'ค: the break stays in the runner with ▶ Resume');
        assert.match(s.blur, /blur\(/, 'B4: the question and its choices are blurred');
        assert.equal(s.btn, false, 'no ⏸ during a break');
        assert.match(s.timer, /^⏸ 0:5\d$/, 'the timer shows ⏸ and the seconds left');
        // B4: a tap where a choice is does nothing
        const box = await page.evaluate(() => { const r = document.querySelector('#quiz-run-container .qt-choice-list label, #quiz-run-container label').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
        await page.mouse.click(box.x, box.y);
        assert.equal(await page.evaluate(() => userAnswers[0]), null, 'B4: no answer can change during a break');
        // B8: saved at once, with where + seen
        let w = await page.evaluate(() => __sets.filter(x => x.col === 'quiz_attempts' && x.d.pausedAt).pop());
        assert.equal(w.d.breaks.length, 1);
        assert.equal(w.d.breaks[0].where, 'question', 'B8: where = question (nothing answered yet)');
        assert.ok(w.d.breaks[0].seen >= 2 && w.d.breaks[0].seen <= 5, 'B8: seen = seconds on screen before ⏸, got ' + w.d.breaks[0].seen);
        assert.equal(w.d.breakState.mid, true); assert.equal(w.d.breakState.timeLeft, s.left);
        // B5: nothing moves for 3 s
        await page.waitForTimeout(3100);
        const s2 = await st();
        assert.equal(s2.left, s.left, 'B5: the seconds left stay the same'); assert.equal(s2.timer, s.timer, 'B5: the timer text stays the same');
        assert.equal(s2.dur, s.dur, 'B5: the step duration does not grow');
        // B7: leaving the app during the break adds no cheat points, and is not "abandoned"
        const n0 = await page.evaluate(() => __sets.length);
        const c0 = await page.evaluate(() => [cheatMonitor.tabSwitchCount, cheatMonitor.blurCount]);   // (window capture-blur also counts focus moves inside the page)
        await hide(true); await hide(false);
        assert.deepEqual(await page.evaluate(() => [cheatMonitor.active, cheatMonitor.tabSwitchCount, cheatMonitor.blurCount]), [true].concat(c0), 'B7: no cheat points during a break');
        await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));   // (pagehide also stops the detector, as before — start a fresh one for the check after ▶)
        assert.equal(await page.evaluate((n) => __sets.slice(n).filter(x => x.d.status === 'abandoned').length, n0), 0, 'B7: pagehide during a break does not mark abandoned');
        await page.evaluate(() => initCheatDetector());
        // B6: ▶ Resume — the same second, then the clock runs again
        await page.click('#qzb-hold .qzb-resume');
        s = await st();
        assert.ok(!s.paused && !s.hold && s.open === 'flex'); assert.equal(s.left, s2.left, 'B6: ▶ Resume goes on from the same second');
        w = await page.evaluate(() => __sets.filter(x => x.col === 'quiz_attempts' && 'pausedAt' in x.d).pop());
        assert.equal(w.d.pausedAt, null); assert.equal(typeof w.d.breaks[0].back, 'number', 'the break end is stamped at ▶ Resume');
        await page.waitForTimeout(2200);
        assert.ok((await st()).left < s.left, 'the clock runs after ▶ Resume');
        await hide(true); await hide(false);
        assert.equal(await page.evaluate(() => cheatMonitor.tabSwitchCount), 1, 'B7: after the break, leaving counts again');

        // ---- answered, then a break; ✕ closes without "answers NOT saved"; the card reopens it blurred (B6)
        await page.locator('#quiz-run-container .qt-choice-list label').nth(0).click();
        const picked = await page.evaluate(() => userAnswers[0]);
        assert.notEqual(picked, null);
        dialogs.length = 0;
        await take('');
        w = await page.evaluate(() => __sets.filter(x => x.col === 'quiz_attempts' && x.d.pausedAt).pop());
        assert.equal(w.d.breaks[1].where, 'answered', 'B8: where = answered');
        const left2 = (await st()).left;
        const n1 = await page.evaluate(() => __sets.length);
        await page.evaluate(() => closeQuiz());
        assert.equal((await st()).open, 'none'); assert.deepEqual(dialogs, [], '✕ during a break asks nothing');
        assert.equal(await page.evaluate(() => currentQuiz), null);
        assert.equal(await page.evaluate((n) => __sets.slice(n).filter(x => x.d.status === 'abandoned').length, n1), 0, 'not abandoned');
        assert.match(await page.evaluate(() => document.getElementById('toast').innerText), /⏸ Saved/);

        await page.evaluate(() => { const t = document.getElementById('toast'); if (t) t.classList.remove('show'); });
        const n2 = await page.evaluate(() => __sets.length);
        await page.evaluate(() => runQuiz('pz1'));
        s = await st();
        assert.ok(s.open === 'flex' && s.paused && s.hold, 'B6: the card reopens the same question, still blurred');
        assert.equal(s.step, 0); assert.equal(s.left, left2, 'B6: the same seconds left, not a fresh timer');
        assert.equal(await page.evaluate(() => userAnswers[0]), picked); assert.deepEqual(await page.evaluate(() => shuffleMap[0]), [2, 0, 1], 'same answers and choice order');
        assert.ok(!dialogs.some(m => /already started/.test(m)), 'no 🚫 brick');
        assert.equal(await page.evaluate((n) => __sets.slice(n).filter(x => 'pausedAt' in x.d).length, n2), 0, 'still paused until ▶ Resume');
        await page.waitForTimeout(1500);
        assert.equal((await st()).left, left2, 'B5: no clock while it waits on the card-reopened break');
        await page.click('#qzb-hold .qzb-resume');
        assert.equal(await page.evaluate((n) => __sets.slice(n).filter(x => x.d.pausedAt === null).length, n2), 1, '▶ Resume ends the break once');
        assert.equal((await st()).btn, false, 'B2: two breaks used → no ⏸');

        // ---- total-time quiz: the whole clock stops (B5)
        await start({ timerMode: 'total_time', totalTimer: 120 });
        await page.waitForTimeout(1200);
        await take('meal');
        const t0 = await st();
        await page.waitForTimeout(2100);
        const t1 = await st();
        assert.equal(t1.left, t0.left, 'B5: a total-time clock stops too'); assert.match(t1.timer, /^⏸ 1:5\d$/);
        await page.click('#qzb-hold .qzb-resume');
        assert.equal((await st()).left, t0.left, 'B6: total time goes on from the same second');

        assert.deepEqual(errors, [], 'no page errors');
        console.log('PASS quiz-pause-mid-qa');
    } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
