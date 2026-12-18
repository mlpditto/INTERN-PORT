// V102.739 📲 iPad Quiz R9, admin side (docs/features/ipad-quiz.md) — runs the REAL reviewQuiz() from public/admin.html
// (file://, network blocked, Firebase = self-returning Proxy, fake attempt doc), same harness as review-lean-qa.cjs. Checks:
//   Monitoring stays folded at every risk level. Counts and risk points remain distinct.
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
      const bar = page.locator('.rv-monitor');
      const panel = page.locator('#rv-sig-cheat');
      assert.equal(await bar.getAttribute('aria-expanded'), 'false');
      assert.equal(await panel.isVisible(), false);
      assert.match(await bar.innerText(), /Moderate · 6 risk pts\s+1 event/);
      assert.match(await bar.innerText(), /Split screen\s+2/);
      assert.match(await bar.innerText(), /Away\s+8s/);
      assert.match(await bar.innerText(), /iPad · Safari/);
      await bar.press('Enter');
      assert.equal(await panel.isVisible(), true);
      assert.match(await panel.innerText(), /400px of 820px screen/);
      assert.match(await panel.innerText(), /split view end/);
      assert.match(await panel.innerText(), /\b12s\b/);
      await bar.press('Space');
      assert.equal(await panel.isVisible(), false);
      await ctx.close();
    }
    // A recorded duration is independent of the event count.
    {
      const cheat = { summary: { totalEvents: 0, riskLabel: 'None', splitViewCount: 0, awayTotalSec: 65, device: 'iPhone · LINE' }, events: [] };
      const { page, ctx } = await open(browser, { quiz: baseQuiz(), attempt: baseAttempt(), cheat });
      const bar = page.locator('.rv-monitor');
      assert.match(await bar.innerText(), /Away\s+1m 5s/);
      assert.doesNotMatch(await bar.innerText(), /Split screen/);
      assert.match(await bar.innerText(), /iPhone · LINE/);
      await ctx.close();
    }
    // Legacy label fallback, with no synthetic risk points.
    {
      const cheat = { summary: { totalEvents: 2, tabSwitchCount: 2 }, events: [{ type: 'tab_hidden', timestamp: Date.now(), details: { hiddenDurationSec: 14 } }] };
      const { page, ctx } = await open(browser, { quiz: baseQuiz(), attempt: baseAttempt(), cheat });
      const bar = page.locator('.rv-monitor');
      assert.match(await bar.innerText(), /Moderate\s+2 events/);
      assert.doesNotMatch(await bar.innerText(), /risk pts|Away|Split screen/);
      await bar.click();
      assert.match(await page.locator('#rv-sig-cheat').innerText(), /Hidden 14s/);
      await ctx.close();
    }
    // Simulated After, then switch attempts in the same browser while expanded.
    {
      const cheat = {
        summary: { riskLabel: 'Moderate', riskScore: 8, totalEvents: 18, blurCount: 8, awayTotalSec: 151, device: 'iPhone · Safari' },
        events: Array.from({ length: 6 }, (_, i) => ({
          type: i % 2 ? 'window_blur' : 'window_focus', timestamp: new Date(Date.UTC(2026, 11, 18, 2, 5 + i, 12)).toISOString(),
          details: i % 2 ? {} : { seconds: 15 + i }
        }))
      };
      const { page, ctx } = await open(browser, { quiz: baseQuiz(), attempt: baseAttempt({displayName: 'ตัวอย่าง ก · Demo A'}), cheat });
      const bar = page.locator('.rv-monitor'), panel = page.locator('#rv-sig-cheat');
      assert.equal(await bar.count(), 1);
      assert.match(await bar.innerText(), /Moderate · 8 risk pts\s+18 events\s+Window blur\s+8\s+Away\s+2m 31s\s+iPhone · Safari/);
      assert.doesNotMatch(await bar.innerText(), /Tab hidden|Split screen/);
      assert.equal(await panel.isHidden(), true);
      assert.equal(await bar.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(255, 255, 255)');
      const shot = async name => {
        if (process.env.MONITOR_SHOTS) await page.screenshot({ path: path.join(process.env.MONITOR_SHOTS, name + '.png') });
      };
      await shot('after-compact');
      await bar.click();
      assert.match(await panel.innerText(), /Split screen\s+0/);
      assert.match(await panel.innerText(), /cannot establish cheating/);
      assert.equal(await panel.locator('li time').count(), 5);
      assert.match(await panel.locator('time').first().innerText(), /\d+:\d+:\d+/);
      await shot('after-details');
      for (const width of [320, 390, 768]) {
        await page.setViewportSize({ width, height: 844 });
        for (const el of [bar, panel]) assert.ok(await el.evaluate(e => e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= innerWidth), 'fits ' + width);
        if (width === 390) await shot('after-mobile');
      }
      await page.evaluate(async attempt => {
        attempt.timestamp = { toDate: () => new Date(), toMillis: () => Date.now() };
        window.db = { collection: () => ({ doc: () => ({ get: async () => ({ exists: true, data: () => attempt }) }) }) };
        await reviewQuiz('q1_u2');
      }, baseAttempt({ userId: 'u2', displayName: 'Demo B', cheatMonitoring: {
        summary: { riskLabel: 'High', totalEvents: 5, device: 'เครื่องทดสอบ <img src=x>' },
        events: [{ type: '<img src=x>', details: { key: '<script>test</script>' } }]
      }}));
      assert.equal(await bar.count(), 1);
      assert.equal(await panel.isHidden(), true);
      assert.match(await bar.innerText(), /High\s+5 events/);
      assert.doesNotMatch(await bar.innerText(), /risk pts|iPhone|Window blur|Moderate/);
      assert.equal(await bar.locator('.rv-risk').evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(185, 28, 28)');
      await bar.click();
      assert.equal(await page.locator('.rv-monitor img, #rv-sig-cheat img, #rv-sig-cheat script').count(), 0);
      assert.match(await panel.innerText(), /<script>test/);
      await ctx.close();
    }
    for (const cheat of [null, { summary: { totalEvents: 0, riskScore: 0, awayTotalSec: 0 }, events: [] }]) {
      const { page, ctx } = await open(browser, { quiz: baseQuiz(), attempt: baseAttempt(), cheat });
      const bar = page.locator('.rv-monitor');
      assert.match(await bar.innerText(), cheat ? /None · 0 risk pts\s+0 events/ : /None\s+0 events/);
      assert.doesNotMatch(await bar.innerText(), /Away/);
      await bar.click();
      assert.match(await page.locator('#rv-sig-cheat').innerText(), /No event records available/);
      await ctx.close();
    }
    console.log('PASS: compact monitoring, risk vs events, keyboard, details, mobile, missing values, switching attempts and escaping');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
