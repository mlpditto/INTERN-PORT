// V102.739 📲 iPad Quiz R9, admin side (docs/features/ipad-quiz.md) — runs the REAL reviewQuiz() from public/admin.html
// (file://, network blocked, Firebase = self-returning Proxy, fake attempt doc), same harness as review-lean-qa.cjs. Checks:
//   - the 🛡 chip uses summary.riskLabel from the attempt, not a re-count of events
//   - a Split Screen badge with the count appears only when summary.splitViewCount > 0
//   - an Away badge from summary.awayTotalSec, as seconds under a minute and "Xm Ys" above
//   - a 📱 device line from summary.device inside the Cheat Monitoring panel
//   - split_view / split_view_end events show their width / seconds in Recent Events
//   - an OLD attempt without the new fields renders exactly as before (count-fallback label, no new badges)
const path = require('node:path'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const ADMIN = pathToFileURL(path.resolve('public/admin.html')).href;

const choiceQ = (i) => ({ type: 'choice', q: 'Question ' + (i + 1), options: ['A', 'B', 'C', 'D'], correct: 1 });
const baseQuiz = () => ({ id: 'q1', title: 'Retail Pharmacy-1', shortTitle: 'RP-1', quizType: 'standard', totalPoints: 1, questions: Array.from({ length: 6 }, (_, i) => choiceQ(i)) });
const baseAttempt = (extra) => Object.assign({ quizId: 'q1', userId: 'u1', displayName: 'nt', pictureUrl: '', status: 'pending', correctCount: 6, totalQuestions: 6, answers: [1, 1, 1, 1, 1, 1] }, extra || {});

async function open(browser, { quiz, attempt, cheat }) {
  const ctx = await browser.newContext({ viewport: { width: 940, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const P = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? undefined : (k === 'then' ? () => P : P)), apply: () => P, construct: () => P });
    window.firebase = P; window.mermaid = P;
  });
  await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(ADMIN, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const dialogs = [];
  page.on('dialog', d => { dialogs.push(d.message()); d.dismiss(); });
  await page.evaluate(({ quiz, attempt, cheat }) => {
    [...document.querySelectorAll('body > *')].filter(e => /Admin Portal/.test(e.innerText || '')).forEach(e => e.style.setProperty('display', 'none', 'important'));
    if (cheat) attempt.cheatMonitoring = cheat;
    attempt.timestamp = { toDate: () => new Date(), toMillis: () => Date.now() };
    window.db = { collection: () => ({ doc: () => ({ get: async () => ({ exists: true, data: () => attempt }) }) }) };
    window.quizzesData = [quiz]; window.usersData = [];
    window.renderMdInline = window.renderMdInline || (t => String(t == null ? '' : t));
  }, { quiz, attempt, cheat: cheat || null });
  await page.evaluate(() => reviewQuiz('q1_u1'));
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#reviewQuizOverlay').count(), 1, 'overlay renders' + (dialogs.length ? ': ' + dialogs[0] : ''));
  return { page, ctx };
}

(async () => {
  const browser = await chromium.launch();
  try {
    // ---- 1. riskLabel from the attempt wins over the count fallback (1 event would re-count to "Low")
    {
      const cheat = {
        summary: { totalEvents: 1, riskScore: 6, riskLabel: 'Moderate', splitViewCount: 2, awayTotalSec: 8, device: 'iPad · Safari' },
        events: [
          { type: 'split_view', timestamp: Date.now(), details: { width: 400, screenWidth: 820, count: 1 } },
          { type: 'split_view_end', timestamp: Date.now(), details: { seconds: 12 } }
        ]
      };
      const { page, ctx } = await open(browser, { quiz: baseQuiz(), attempt: baseAttempt(), cheat });
      const chip = page.locator('#reviewQuizOverlay .rv-sig').first();
      assert.match(await chip.innerText(), /Cheat\s+Moderate\s*·\s*1/, 'the 🛡 chip reads the attempt riskLabel (Moderate), not the 1-event re-count (Low)');
      assert.equal(await page.locator('#rv-sig-cheat').isVisible(), true, 'riskLabel Moderate opens the panel by itself');
      const panel = await page.locator('#rv-sig-cheat').innerText();
      assert.match(panel, /Split Screen\s*\n?\s*2/i, 'Split Screen badge carries splitViewCount');
      assert.match(panel, /Away\s*\n?\s*8s/i, 'Away badge reads 8s');
      assert.match(panel, /📱 iPad · Safari/, 'the device line comes from summary.device');
      assert.match(panel, /400px of 820px screen/, 'a split_view event shows its width against the screen');
      assert.match(panel, /split view end/, 'split_view_end is listed');
      assert.match(panel, /\b12s\b/, 'split_view_end shows its seconds');
      await ctx.close();
    }
    // ---- 2. Away of a minute or more reads as Xm Ys
    {
      const cheat = { summary: { totalEvents: 0, riskLabel: 'None', splitViewCount: 0, awayTotalSec: 65, device: 'iPhone · LINE' }, events: [] };
      const { page, ctx } = await open(browser, { quiz: baseQuiz(), attempt: baseAttempt(), cheat });
      await page.locator('#reviewQuizOverlay .rv-sig').first().click();
      const panel = await page.locator('#rv-sig-cheat').innerText();
      assert.match(panel, /Away\s*\n?\s*1m 5s/i, 'awayTotalSec 65 reads 1m 5s');
      assert.ok(!/Split Screen/i.test(panel), 'splitViewCount 0 → no Split Screen badge');
      assert.match(panel, /📱 iPhone · LINE/);
      await ctx.close();
    }
    // ---- 3. an OLD attempt (no riskLabel / splitViewCount / awayTotalSec / device) renders exactly as before
    {
      const cheat = { summary: { totalEvents: 2, tabSwitchCount: 2 }, events: [{ type: 'tab_hidden', timestamp: Date.now(), details: { hiddenDurationSec: 14 } }] };
      const { page, ctx } = await open(browser, { quiz: baseQuiz(), attempt: baseAttempt(), cheat });
      const chip = page.locator('#reviewQuizOverlay .rv-sig').first();
      assert.match(await chip.innerText(), /Cheat\s+Moderate\s*·\s*2/, 'no riskLabel → the old count fallback still labels (2 events = Moderate)');
      const panel = await page.locator('#rv-sig-cheat').innerText();
      assert.ok(!/Split Screen/i.test(panel), 'old attempt: no Split Screen badge');
      assert.ok(!/Away/i.test(panel), 'old attempt: no Away badge');
      assert.ok(!/📱/.test(panel), 'old attempt: no device line');
      assert.match(panel, /Hidden 14s/, 'the old event detail text is unchanged');
      await ctx.close();
    }
    // ---- 4. no cheat data at all: the chip reads None, nothing new appears
    {
      const { page, ctx } = await open(browser, { quiz: baseQuiz(), attempt: baseAttempt() });
      assert.match(await page.locator('#reviewQuizOverlay .rv-sig').first().innerText(), /Cheat\s+None/);
      assert.equal(await page.locator('#rv-sig-cheat').isHidden(), true, 'a clean reading stays folded');
      await ctx.close();
    }
    console.log('PASS: iPad Quiz R9 admin — 🛡 chip uses summary.riskLabel, Split Screen + Away badges and the 📱 device line only when the attempt has the new fields, split_view events readable, old attempts unchanged');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
