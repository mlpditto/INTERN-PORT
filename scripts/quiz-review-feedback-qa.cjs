// V102.760: AI "💡 ควรทบทวน" box (public/quiz-review-feedback.js) — runs the REAL reviewQuiz() and exportIncorrectToPDF() from
// public/admin.html (file://, network blocked, Firebase = self-returning Proxy, fake attempt, mocked AI + mocked quiz-doc update).
// Fake COPD quiz only; no real person, no real AI call, no real Firestore write.
// Checks: flag OFF → nothing new; flag ON → one box under each wrong choice only, ✨ → draft (📝), ✅ → approved, ✏️ → edit + save,
// header 💡 drafts every wrong option still empty (one AI call each) and shows the usage counter, the PDF prints approved only,
// and the prompt never carries the student's name or score.
const path = require('node:path'), assert = require('node:assert/strict'), fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const ADMIN = pathToFileURL(path.resolve('public/admin.html')).href;
const SHOT = process.env.SHOT || '';
const STUDENT = 'Fake Intern Zulu';

const quiz = () => ({
  id: 'qc', title: 'COPD (fake test quiz)', shortTitle: 'COPD', quizType: 'standard', totalPoints: 4,
  materials: [{ name: 'GOLD 2025 pocket guide (fake ref)', url: 'https://example.invalid/gold' }],
  questions: [
    { type: 'choice', q: 'Which inhaler device needs a slow, deep breath?', options: ['DPI', 'pMDI', 'Nebuliser', 'Soft-mist'], correct: 1 },
    { type: 'choice', q: 'NAC in COPD is added on top of which base therapy?', options: ['Short-acting bronchodilator only', 'LABA/LAMA', 'Antibiotic prophylaxis', 'Oral steroid'], correct: 1 },
    { type: 'choice', q: 'Which symptom is part of the CAT score?', options: ['Fever', 'Weight gain', 'Cough', 'Rash'], correct: 2 },
    { type: 'choice', q: 'In PANTHEON, NAC 1,200 mg/day cut exacerbations by about how much? (fake item)', options: ['22%', '49%', '5%', '80%'], correct: 1 },
  ],
});
const attempt = () => ({ quizId: 'qc', userId: 'u1', displayName: STUDENT, pictureUrl: '', status: 'pending', correctCount: 2, totalQuestions: 4, answers: [1, 0, 2, 0] });
const AI_TEXT = '🎯 แนวคิดหลัก: NAC เป็นยาเสริม ไม่ใช่ยาหลัก\n❌ ทำไมข้อ 1 ผิด: SABA อย่างเดียวไม่ใช่ base therapy\n📖 ทบทวน: GOLD 2025 pocket guide (fake ref)\n🧠 จำง่าย: base ก่อน add-on';

async function open(browser, flagOn) {
  const ctx = await browser.newContext({ viewport: { width: 940, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript((flag) => {
    const P = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? undefined : (k === 'then' ? () => P : P)), apply: () => P, construct: () => P });
    window.firebase = P; window.mermaid = P;
    try { localStorage.removeItem('rv_fb_usage'); if (flag) localStorage.setItem('rv_fb_on', '1'); else localStorage.removeItem('rv_fb_on'); } catch (e) {}
  }, flagOn);
  await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(ADMIN, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const dialogs = [];
  page.on('dialog', d => { dialogs.push(d.message()); d.accept(); });
  await page.evaluate(({ quiz, attempt, AI_TEXT }) => {
    [...document.querySelectorAll('body > *')].filter(e => /Admin Portal/.test(e.innerText || '')).forEach(e => e.style.setProperty('display', 'none', 'important'));
    attempt.timestamp = { toDate: () => new Date(), toMillis: () => Date.now() };
    window.__updates = []; window.__prompts = [];
    window.db = { collection: (c) => ({ doc: (id) => ({
      get: async () => ({ exists: true, data: () => attempt }),
      update: async (o) => { window.__updates.push({ c, id, o: JSON.parse(JSON.stringify(o, (k, v) => (typeof v === 'function' ? undefined : v))) }); },
    }) }) };
    window.callUniversalAI = async (model, prompt, json, img, sys, meta) => {
      window.__prompts.push({ model, prompt, meta });
      return { text: AI_TEXT, model, raw: { usage: { input_tokens: 700, output_tokens: 300 } } };
    };
    window.quizzesData = [quiz]; window.usersData = [];
    window.renderMdInline = window.renderMdInline || (t => String(t == null ? '' : t));
  }, { quiz: quiz(), attempt: attempt(), AI_TEXT });
  await page.evaluate(() => reviewQuiz('qc_u1'));
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#reviewQuizOverlay').count(), 1, 'overlay renders' + (dialogs.length ? ': ' + dialogs[0] : ''));
  return { page, ctx, dialogs };
}

// Runs the real PDF export up to html2canvas and returns the HTML it was about to draw.
async function pdfHtml(page) {
  return page.evaluate(async () => {
    window.__pdf = null;
    window.jspdf = { jsPDF: function () {} };
    window.html2canvas = async (el) => { window.__pdf = el.innerHTML; throw new Error('qa-stop'); };
    try { await exportIncorrectToPDF(); } catch (e) {}
    return window.__pdf || '';
  });
}

(async () => {
  const browser = await chromium.launch();
  try {
    // ---- 1. flag OFF (the default): the dialog and the PDF are unchanged
    {
      const { page, ctx } = await open(browser, false);
      assert.equal(await page.locator('.rvfb').count(), 0, 'flag off: no box');
      assert.equal(await page.locator('#reviewQuizOverlay button[title^="💡"]').count(), 0, 'flag off: no 💡 header button');
      const html = await pdfHtml(page);
      assert.match(html, /Incorrect Questions Review/, 'PDF still renders');
      assert.doesNotMatch(html, /ควรทบทวน/, 'flag off: nothing in the PDF');
      assert.equal(await page.evaluate(() => window.__prompts.length), 0, 'flag off: no AI call');
      await ctx.close();
    }
    // ---- 2. flag ON
    {
      const { page, ctx, dialogs } = await open(browser, true);
      const boxes = page.locator('#reviewQuizOverlay .rvfb');
      assert.equal(await boxes.count(), 2, 'one box per wrong answer (Q2, Q4), none under the right ones');
      assert.deepEqual(await boxes.evaluateAll(b => b.map(x => x.dataset.p)), ['0', '0'], 'the box is for the picked wrong option');
      assert.equal(await boxes.locator('button', { hasText: 'สร้าง feedback' }).count(), 2, 'empty boxes offer ✨ สร้าง feedback');
      const head = page.locator('#reviewQuizOverlay button[title^="💡"]');
      assert.equal(await head.count(), 1, 'one 💡 header button');
      if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, 'rvfb-1-empty.png'), fullPage: false }); }

      // ✨ on Q2 → a draft
      await boxes.first().locator('button', { hasText: 'สร้าง feedback' }).click();
      await page.waitForFunction(() => window.__updates.length === 1);
      let u = await page.evaluate(() => window.__updates[0]);
      assert.equal(u.c, 'quizzes'); assert.equal(u.id, 'qc', 'saved on the quiz doc');
      const field = Object.keys(u.o)[0];
      assert.match(field, /^reviewFeedback\.f[0-9a-z]+$/, 'one dotted field per question+option: ' + field);
      assert.equal(u.o[field].status, 'draft'); assert.equal(u.o[field].text, AI_TEXT);
      assert.equal(u.o[field].model, 'claude-haiku-5-5', 'Haiku by default');
      const q2 = page.locator('#reviewQuizOverlay .rvfb').first();
      assert.match(await q2.innerText(), /📝 ร่าง/, 'shows as a draft');
      assert.match(await q2.locator('.rvfb-t').innerText(), /NAC เป็นยาเสริม/);
      assert.deepEqual(await page.evaluate(() => { const q = quizzesData[0].questions[1]; return rvFb.approvedFor('qc', q, [0]); }), [], 'a draft is not approved');
      assert.doesNotMatch(await pdfHtml(page), /ควรทบทวน/, 'a draft stays out of the PDF');

      // the prompt: question content only
      const p0 = await page.evaluate(() => window.__prompts[0]);
      assert.equal(p0.meta.feature, 'review_feedback');
      assert.match(p0.prompt, /QUESTION: NAC in COPD is added on top of which base therapy\?/);
      assert.match(p0.prompt, /CORRECT: 2\. LABA\/LAMA/);
      assert.match(p0.prompt, /PICKED \(wrong\): 1\. Short-acting bronchodilator only/);
      assert.match(p0.prompt, /QUIZ MATERIALS: GOLD 2025 pocket guide \(fake ref\)/);
      assert.match(p0.prompt, /Invent no number, dose, percentage, study/);
      assert(!p0.prompt.includes(STUDENT) && !/correctCount|u1\b|score/i.test(p0.prompt), 'no student data in the prompt');

      // ✅ approve
      await page.locator('#reviewQuizOverlay .rvfb').first().locator('button[title="อนุมัติ"]').click();
      await page.waitForFunction(() => window.__updates.length === 2);
      u = await page.evaluate(() => window.__updates[1]);
      assert.equal(Object.values(u.o)[0].status, 'approved');
      assert.match(await page.locator('#reviewQuizOverlay .rvfb').first().innerText(), /✅/);
      assert.doesNotMatch(await page.locator('#reviewQuizOverlay .rvfb').first().innerText(), /📝 ร่าง/);

      // ✏️ edit → 💾 ✅
      await page.locator('#reviewQuizOverlay .rvfb').first().locator('button[title="แก้ไข"]').click();
      await page.locator('#reviewQuizOverlay .rvfb textarea').fill('🎯 แก้แล้ว: base therapy = LABA/LAMA');
      await page.locator('#reviewQuizOverlay .rvfb button[title="บันทึกและอนุมัติ"]').click();
      await page.waitForFunction(() => window.__updates.length === 3);
      u = Object.values((await page.evaluate(() => window.__updates[2])).o)[0];
      assert.equal(u.status, 'approved'); assert.equal(u.edited, true); assert.equal(u.text, '🎯 แก้แล้ว: base therapy = LABA/LAMA');
      assert.equal(await page.evaluate(() => window.__prompts.length), 1, 'approve / edit make no AI call');

      // 💡 header: every wrong option still empty (4 questions × 3 wrong − 1 done = 11)
      await head.click();
      await page.waitForFunction(() => window.__prompts.length === 12, null, { timeout: 10000 });
      await page.waitForTimeout(200);
      assert(dialogs.some(d => /ร่าง feedback 11 ตัวเลือกผิด/.test(d) && /\$0\.0/.test(d)), 'confirm names the count and a price: ' + dialogs.join(' | '));
      assert.match(await page.locator('#reviewQuizOverlay .rvfb-use').innerText(), /^12 · ≈\$0\.00\d$/, 'usage counter');
      assert.match(await page.locator('#reviewQuizOverlay .rvfb').nth(1).innerText(), /📝 ร่าง/, 'Q4 now has a draft');
      assert.match(await page.locator('#reviewQuizOverlay .rvfb').first().locator('.rvfb-t').innerText(), /แก้แล้ว/, 'the approved Q2 text is untouched');
      const prompts = await page.evaluate(() => window.__prompts.map(p => p.prompt));
      assert(prompts.every(p => !p.includes(STUDENT)), 'no prompt carries the student name');
      assert(prompts.some(p => /PICKED \(wrong\): 1\. 22%/.test(p) && /CORRECT: 2\. 49%/.test(p)), 'PANTHEON item sent with its own options');
      // a second 💡 has nothing left to do
      await head.click(); await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => window.__prompts.length), 12, 'nothing left: no new call');

      if (SHOT) {
        await page.locator('#reviewQuizOverlay .rvfb').first().scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(SHOT, 'rvfb-2-approved-draft.png'), fullPage: false });
      }
      // the PDF prints the approved Q2 only
      const html = await pdfHtml(page);
      assert.equal((html.match(/💡 ควรทบทวน/g) || []).length, 1, 'one approved box in the PDF');
      assert.match(html, /💡 ควรทบทวน \(1\):<\/strong><br>🎯 แก้แล้ว/);
      if (SHOT) {
        const pg = await ctx.newPage();
        await pg.setContent('<div style="width:794px;padding:40px 48px;font-family:sans-serif">' + html + '</div>');
        await pg.screenshot({ path: path.join(SHOT, 'rvfb-3-pdf.png'), fullPage: true });
      }
      await ctx.close();
    }
    console.log('quiz-review-feedback-qa: ok');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
