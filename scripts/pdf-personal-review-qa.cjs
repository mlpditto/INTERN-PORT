// V102.766: the SENT 📰 Personal review (quiz_attempts/{id}.adminComment) printed in the "Incorrect Questions Review" PDF,
// under Quiz/Student/Date and before the wrong questions. Runs the REAL reviewQuiz() + exportIncorrectToPDF() from
// public/admin.html (file://, network blocked, Firebase = self-returning Proxy, fake attempts keyed by attempt id).
// Fake Thai names and a fake COPD quiz only; no real person, no Firestore, no AI.
// Checks: long multi-line review → one .pdf-rvpara per line, **bold** kept, sits after Date and before the first question;
// person B gets B's review only; no adminComment (draft only in localStorage) → PDF identical to the no-review baseline;
// HTML in the review is escaped; the 2 wrong questions (Q2, Q4) are always all there.
// SAMPLE=<dir> also loads jsPDF/html2canvas from cdnjs (only that host) and saves real PDFs (long / person B / empty) there.
const path = require('node:path'), assert = require('node:assert/strict'), fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const ADMIN = pathToFileURL(path.resolve('public/admin.html')).href;
const SAMPLE = process.env.SAMPLE || '';
const A = 'นศภ. ทดสอบ ก (ปลอม)', B = 'นศภ. ทดสอบ ข (ปลอม)';

const quiz = () => ({
  id: 'qc', title: 'COPD (แบบทดสอบปลอม)', shortTitle: 'COPD', quizType: 'standard', totalPoints: 4,
  questions: [
    { type: 'choice', q: 'อุปกรณ์พ่นยาชนิดใดต้องสูดช้าและลึก', options: ['DPI', 'pMDI', 'Nebuliser', 'Soft-mist'], correct: 1 },
    { type: 'choice', q: 'NAC ใน COPD ใช้เสริมบนยาหลักตัวใด', options: ['SABA อย่างเดียว', 'LABA/LAMA', 'ยาปฏิชีวนะป้องกัน', 'สเตียรอยด์ชนิดกิน'], correct: 1 },
    { type: 'choice', q: 'อาการใดอยู่ในคะแนน CAT', options: ['ไข้', 'น้ำหนักขึ้น', 'ไอ', 'ผื่น'], correct: 2 },
    { type: 'choice', q: 'PANTHEON: NAC 1,200 mg/วัน ลดการกำเริบได้ราวเท่าไร (ข้อปลอม)', options: ['22%', '49%', '5%', '80%'], correct: 1 },
  ],
});
const LONG = (() => {
  const out = ['**ภาพรวม** ทำได้ 2/4 ข้อ ยังสับสนเรื่องยาหลักกับยาเสริม', ''];
  for (let i = 1; i <= 26; i++) {
    out.push(`${i}. **ประเด็นที่ ${i}** ทบทวนหลักการเลือกยาพ่นตามกลุ่มผู้ป่วย ตรวจเทคนิคการพ่นทุกครั้งที่พบ และอธิบายให้ผู้ป่วยเข้าใจเหตุผลของการใช้ยาต่อเนื่อง (ข้อความทดสอบยาวเพื่อดูการตัดบรรทัดในหน้า PDF)`);
    if (i % 5 === 0) out.push('');
  }
  out.push('', '📚 อ่านเพิ่มเติม', '- GOLD 2025 pocket guide (แหล่งปลอม)', '- คู่มือเทคนิคการพ่นยา (แหล่งปลอม)', '', 'สู้ ๆ นะ 💪');
  return out.join('\n');
})();
const SENT_AT = Date.UTC(2026, 11, 18, 3, 0, 0);
const att = (who, uid, extra) => ({ quizId: 'qc', userId: uid, displayName: who, pictureUrl: '', status: 'pending', correctCount: 2, totalQuestions: 4, answers: [1, 0, 2, 0], ...extra });

async function open(browser, docs, id, draft) {
  const ctx = await browser.newContext({ viewport: { width: 940, height: 900 }, deviceScaleFactor: 1, acceptDownloads: true });
  const page = await ctx.newPage();
  await page.addInitScript(({ id, draft }) => {
    const P = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? undefined : (k === 'then' ? () => P : P)), apply: () => P, construct: () => P });
    window.firebase = P; window.mermaid = P;
    try { localStorage.clear(); if (draft) localStorage.setItem('rv_draft_' + id, draft); } catch (e) {}
  }, { id, draft: draft || '' });
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith('file:') || (SAMPLE && u.startsWith('https://cdnjs.cloudflare.com/'))) ? r.continue() : r.abort(); });
  await page.goto(ADMIN, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const dialogs = [];
  page.on('dialog', d => { dialogs.push(d.message()); d.accept(); });
  await page.evaluate(({ quiz, docs, SENT_AT }) => {
    [...document.querySelectorAll('body > *')].filter(e => /Admin Portal/.test(e.innerText || '')).forEach(e => e.style.setProperty('display', 'none', 'important'));
    const ts = (ms) => ({ toDate: () => new Date(ms), toMillis: () => ms });
    for (const d of Object.values(docs)) { d.timestamp = ts(SENT_AT - 86400000); if (d.adminComment) d.adminCommentAt = ts(SENT_AT); }
    window.db = { collection: () => ({ doc: (k) => ({
      get: async () => ({ exists: !!docs[k], data: () => docs[k] }),
      update: async () => { throw new Error('qa: no writes'); },
    }) }) };
    window.quizzesData = [quiz]; window.usersData = [];
    window.renderMdInline = window.renderMdInline || (t => String(t == null ? '' : t));
  }, { quiz: quiz(), docs, SENT_AT });
  await page.evaluate((id) => reviewQuiz(id), id);
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#reviewQuizOverlay').count(), 1, 'overlay renders' + (dialogs.length ? ': ' + dialogs[0] : ''));
  return { page, ctx, dialogs };
}

// Runs the real PDF export up to html2canvas and returns the HTML it was about to draw.
async function pdfHtml(page) {
  return page.evaluate(async () => {
    window.__pdf = null;
    const real = [window.jspdf, window.html2canvas];   // SAMPLE mode needs them back afterwards
    window.jspdf = { jsPDF: function () {} };
    window.html2canvas = async (el) => { window.__pdf = el.innerHTML; throw new Error('qa-stop'); };
    try { await exportIncorrectToPDF(); } catch (e) {}
    [window.jspdf, window.html2canvas] = real;
    return window.__pdf || '';
  });
}

// Exercise the real slicing loop offline. Model ink extending above the DOM box,
// as html2canvas does with Thai marks. Record the source rows BEFORE JPEG encoding.
async function checkPageBreaks(page) {
  const result = await page.evaluate(async () => {
    const original = [window.jspdf, window.html2canvas, CanvasRenderingContext2D.prototype.drawImage];
    const pages = [], ink = [], draws = [];
    let canvas;
    window.html2canvas = async (el, { scale }) => {
      if (!el.classList.contains('lang-no-toggle')) throw Error('protect Thai text during capture');
      canvas = document.createElement('canvas');
      canvas.width = el.offsetWidth * scale;
      canvas.height = el.offsetHeight * scale;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#333';
      for (const item of el.querySelectorAll('.pdf-rvpara, .pdf-qblock')) {
        if (!item.textContent.trim()) continue;
        const r = item.getBoundingClientRect();
        const top = Math.round((r.top - el.getBoundingClientRect().top) * scale) - 8;
        const bottom = Math.round((r.bottom - el.getBoundingClientRect().top) * scale) - 13;
        ink.push([top, bottom]);
        ctx.fillRect(150, top, 200, bottom - top);
      }
      return canvas;
    };
    CanvasRenderingContext2D.prototype.drawImage = function (src, x, y, ...args) {
      if (src === canvas) draws.push([-y, this.canvas.height - y]);
      return original[2].call(this, src, x, y, ...args);
    };
    window.jspdf = { jsPDF: function () {
      this.internal = { pageSize: { getWidth: () => 210, getHeight: () => 297 } };
      this.addImage = (_, type, x, y, w, h) => pages.push([y, 297 - y - h]);
      this.addPage = this.save = () => {};
    } };
    try { await exportIncorrectToPDF(); }
    finally { [window.jspdf, window.html2canvas, CanvasRenderingContext2D.prototype.drawImage] = original; }
    return { pages, draws, ink };
  });
  const { pages, draws, ink } = result;
  assert.ok(pages.length >= 2 && pages.length === draws.length);
  assert.ok(ink.length >= 29);
  for (const [a, b] of ink) {
    assert.equal(draws.filter(([s, e]) => a >= s && b <= e).length, 1, 'each ink block fits exactly once: ' + [a, b]);
  }
  pages.forEach(([top, bottom], i) => {
    if (i) assert.equal(draws[i][0], draws[i - 1][1], 'no lost or repeated rows');
    assert.ok(top >= 10 && bottom >= 10, '10 mm clear margins on page ' + (i + 1));
  });
}

// SAMPLE mode: the real jsPDF + html2canvas, saved through the browser download.
async function savePdf(page, file) {
  await page.waitForFunction(() => window.jspdf && window.html2canvas, null, { timeout: 30000 });
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.evaluate(() => exportIncorrectToPDF())]);
  await dl.saveAs(file);
  assert.ok(fs.statSync(file).size > 10000, file + ' written');
}

const parse = (page, html) => page.evaluate((h) => {
  const d = new DOMParser().parseFromString('<div id=r>' + h + '</div>', 'text/html');
  const rv = d.querySelector('.pdf-rv'), q1 = d.querySelector('.pdf-qblock');
  const date = [...d.querySelectorAll('div')].find(e => /^\s*Date:/.test(e.textContent));
  const before = (a, b) => !!(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
  return {
    rv: !!rv, paras: d.querySelectorAll('.pdf-rvpara').length, strong: rv ? rv.querySelectorAll('strong').length : 0,
    rvText: rv ? rv.textContent : '', qblocks: d.querySelectorAll('.pdf-qblock').length,
    afterDate: before(date, rv), beforeQ: before(rv, q1), imgs: d.querySelectorAll('img, script').length,
  };
}, html);

(async () => {
  const browser = await chromium.launch();
  const qTexts = ['NAC ใน COPD ใช้เสริมบนยาหลักตัวใด', 'PANTHEON: NAC 1,200 mg/วัน'];
  const hasWrongQs = (html, tag) => { for (const t of qTexts) assert.ok(html.includes(t), tag + ': wrong question still printed: ' + t); };
  try {
    // ---- baseline: no review at all
    let base;
    {
      const { page, ctx } = await open(browser, { qc_u1: att(A, 'u1') }, 'qc_u1');
      base = await pdfHtml(page);
      const p = await parse(page, base);
      assert.match(base, /Incorrect Questions Review/);
      assert.equal(p.rv, false, 'no review → no block');
      assert.equal(p.qblocks, 2, 'baseline: 2 wrong questions');
      hasWrongQs(base, 'baseline');
      await ctx.close();
    }
    // ---- 1. long sent review for A (B also has one, must not leak)
    const docs = { qc_u1: att(A, 'u1', { adminComment: LONG }), qc_u2: att(B, 'u2', { adminComment: 'รีวิวของ ข เท่านั้น **เน้นเทคนิคพ่นยา**' }) };
    {
      const { page, ctx } = await open(browser, docs, 'qc_u1');
      const html = await pdfHtml(page);
      const p = await parse(page, html);
      assert.ok(p.rv, 'A: review block printed');
      assert.ok(p.afterDate && p.beforeQ, 'A: review sits after Date and before the first wrong question');
      assert.equal(p.paras, LONG.trim().split('\n').length, 'A: one line per review line (blank lines kept)');
      assert.equal(p.strong, 27, 'A: every **bold** kept');
      assert.match(p.rvText, /📰 Personal review/);
      assert.match(p.rvText, /📚 อ่านเพิ่มเติม/);
      assert.ok(!p.rvText.includes('**'), 'A: no raw ** left');
      assert.ok(!html.includes('รีวิวของ ข'), 'A: B\'s review never shows');
      assert.ok(html.includes(A) && !html.includes(B), 'A: A\'s name only');
      assert.equal(p.qblocks, 2, 'A: 2 wrong questions');
      hasWrongQs(html, 'A');
      await checkPageBreaks(page);
      if (SAMPLE) await savePdf(page, path.join(SAMPLE, 'sample-long-review.pdf'));
      await ctx.close();
    }
    // ---- 2. person B
    {
      const { page, ctx } = await open(browser, docs, 'qc_u2');
      const html = await pdfHtml(page);
      const p = await parse(page, html);
      assert.ok(p.rv && p.afterDate && p.beforeQ, 'B: review block in place');
      assert.match(p.rvText, /รีวิวของ ข เท่านั้น/);
      assert.equal(p.strong, 1);
      assert.ok(!html.includes('ประเด็นที่ 1') && !html.includes(A), 'B: nothing of A');
      assert.equal(p.qblocks, 2, 'B: 2 wrong questions');
      hasWrongQs(html, 'B');
      if (SAMPLE) await savePdf(page, path.join(SAMPLE, 'sample-person-b.pdf'));
      await ctx.close();
    }
    // ---- 3. not sent: only a local draft → PDF is the old one
    {
      const { page, ctx } = await open(browser, { qc_u1: att(A, 'u1') }, 'qc_u1', 'ร่างที่ยังไม่ส่ง ห้ามขึ้น PDF');
      const html = await pdfHtml(page);
      assert.ok(!html.includes('ร่างที่ยังไม่ส่ง'), 'draft never printed');
      assert.ok(!/pdf-rv/.test(html), 'no review block');
      const norm = s => s.replace(/Date:[^<]*/, '').replace(/\s+/g, ' ');
      assert.equal(norm(html), norm(base), 'empty case: PDF identical to before');
      if (SAMPLE) await savePdf(page, path.join(SAMPLE, 'sample-no-review.pdf'));
      await ctx.close();
    }
    // ---- 4. whitespace-only review → treated as none
    {
      const { page, ctx } = await open(browser, { qc_u1: att(A, 'u1', { adminComment: '  \n \n' }) }, 'qc_u1');
      assert.ok(!/pdf-rv/.test(await pdfHtml(page)), 'blank review → no block');
      await ctx.close();
    }
    // ---- 5. HTML in the review is shown as text
    {
      const evil = '<img src=x onerror="window.__xss=1"> <script>window.__xss=2</script> **<b>หนา</b>**';
      const { page, ctx } = await open(browser, { qc_u1: att(A, 'u1', { adminComment: evil }) }, 'qc_u1');
      const html = await pdfHtml(page);
      const p = await parse(page, html);
      assert.equal(p.imgs, 0, 'no <img>/<script> element from the review');
      assert.match(html, /&lt;img src=x/);
      assert.match(p.rvText, /<script>window.__xss=2<\/script>/, 'script shown as text');
      assert.equal(p.strong, 1, 'bold still works around escaped text');
      assert.equal(await page.evaluate(() => window.__xss), undefined, 'nothing ran');
      await ctx.close();
    }
    console.log('pdf-personal-review-qa: OK' + (SAMPLE ? ' (samples in ' + SAMPLE + ')' : ''));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
