// V102.771 (owner, B+C): the AI tags each block of the 📰 Personal review — [Q2], [Q2, Q4], [GENERAL], [REFERENCES] — and on send
// the tagged blocks are also stored per question (quiz_attempts/{id}.adminCommentByQ = { "2": "…" }). The "Incorrect Questions
// Review" PDF then prints each block under its own wrong question, a grouped block once (the next question gets "📰 → Q2"),
// and [GENERAL] + [REFERENCES] + blocks for questions that are not wrong in one box after the last question. An untagged
// (older) review still prints in one box at the top (pdf-personal-review-qa.cjs covers that).
// Runs the REAL rvParseReview(), rvTagLines(), reviewQuiz() and exportIncorrectToPDF() from public/admin.html (file://,
// network blocked, Firebase = self-returning Proxy, fake attempts keyed by attempt id). Fake Thai names and a fake COPD
// quiz only; no real person, no Firestore, no AI. SAMPLE=<dir> saves sample-perq.pdf there (loads jsPDF/html2canvas from cdnjs).
const path = require('node:path'), assert = require('node:assert/strict'), fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const ADMIN = pathToFileURL(path.resolve('public/admin.html')).href;
const SAMPLE = process.env.SAMPLE || '';
const A = 'นศภ. ทดสอบ ก (ปลอม)';

const quiz = () => ({
  id: 'qc', title: 'COPD (แบบทดสอบปลอม)', shortTitle: 'COPD', quizType: 'standard', totalPoints: 4,
  questions: [
    { type: 'choice', q: 'อุปกรณ์พ่นยาชนิดใดต้องสูดช้าและลึก', options: ['DPI', 'pMDI', 'Nebuliser', 'Soft-mist'], correct: 1 },
    { type: 'choice', q: 'NAC ใน COPD ใช้เสริมบนยาหลักตัวใด', options: ['SABA อย่างเดียว', 'LABA/LAMA', 'ยาปฏิชีวนะป้องกัน', 'สเตียรอยด์ชนิดกิน'], correct: 1 },
    { type: 'choice', q: 'อาการใดอยู่ในคะแนน CAT', options: ['ไข้', 'น้ำหนักขึ้น', 'ไอ', 'ผื่น'], correct: 2 },
    { type: 'choice', q: 'PANTHEON: NAC 1,200 mg/วัน ลดการกำเริบได้ราวเท่าไร (ข้อปลอม)', options: ['49%', '22%', '5%', '80%'], correct: 1 },
  ],
});
const SENT_AT = Date.UTC(2026, 11, 18, 3, 0, 0);
// answers [1,0,2,0] → Q2 and Q4 wrong, Q1 and Q3 right
const att = (extra) => ({ quizId: 'qc', userId: 'u1', displayName: A, pictureUrl: '', status: 'pending', correctCount: 2, totalQuestions: 4, answers: [1, 0, 2, 0], ...extra });

const TAGGED = [
  '[Q2]', 'NAC เป็นยา **เสริม** บน LABA/LAMA ไม่ใช่ยาหลัก', 'ทบทวน GOLD group E',
  '[Q4] PANTHEON ลดการกำเริบราว **22%** (ข้อความปลอม)',
  '[GENERAL]', 'ภาพรวมดี ทำได้ 2/4 ข้อ',
  '[REFERENCES]', '- GOLD 2025 pocket guide (แหล่งปลอม)', '- PANTHEON 2014 (แหล่งปลอม)',
].join('\n');
const GROUPED = ['[Q2, Q4]', 'ทั้งสองข้อเรื่อง NAC: เป็นยาเสริม ลดการกำเริบราว 22% (ปลอม)', '[Q3]', 'ข้อนี้ตอบถูก แต่ขอเสริมเรื่อง CAT (ปลอม)', '[REFERENCES]', '- GOLD 2025 (แหล่งปลอม)'].join('\n');

async function open(browser, docs, id) {
  const ctx = await browser.newContext({ viewport: { width: 940, height: 900 }, deviceScaleFactor: 1, acceptDownloads: true });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const P = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? undefined : (k === 'then' ? () => P : P)), apply: () => P, construct: () => P });
    window.firebase = P; window.mermaid = P;
    try { localStorage.clear(); } catch (e) {}
  });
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
  if (id) {
    await page.evaluate((id) => reviewQuiz(id), id);
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#reviewQuizOverlay').count(), 1, 'overlay renders' + (dialogs.length ? ': ' + dialogs[0] : ''));
  }
  return { page, ctx };
}

// Runs the real PDF export up to html2canvas and returns the HTML it was about to draw.
const pdfHtml = (page) => page.evaluate(async () => {
  window.__pdf = null;
  const real = [window.jspdf, window.html2canvas];
  window.jspdf = { jsPDF: function () {} };
  window.html2canvas = async (el) => { window.__pdf = el.innerHTML; throw new Error('qa-stop'); };
  try { await exportIncorrectToPDF(); } catch (e) {}
  [window.jspdf, window.html2canvas] = real;
  return window.__pdf || '';
});

async function savePdf(page, file) {
  await page.waitForFunction(() => window.jspdf && window.html2canvas, null, { timeout: 30000 });
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.evaluate(() => exportIncorrectToPDF())]);
  await dl.saveAs(file);
  assert.ok(fs.statSync(file).size > 10000, file + ' written');
}

// Where every review box sits: inside which wrong question (by its "Q<n>" heading text), or top / end.
const layout = (page, html) => page.evaluate((h) => {
  const d = new DOMParser().parseFromString('<div id=r>' + h + '</div>', 'text/html');
  const qs = [...d.querySelectorAll('.pdf-qblock')];
  const after = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  const qn = (q) => (q.textContent.match(/NAC ใน COPD/) ? 2 : q.textContent.match(/PANTHEON/) ? 4 : 0);
  return {
    qblocks: qs.map(qn),
    boxes: [...d.querySelectorAll('.pdf-rv')].map(b => {
      const q = b.closest('.pdf-qblock');
      const where = q ? 'Q' + qn(q) : after(b, qs[0]) ? 'top' : after(qs[qs.length - 1], b) ? 'end' : '?';
      return { where, text: [...b.children].map(c => c.textContent).join(' ').replace(/\s+/g, ' ').trim(), strong: b.querySelectorAll('strong').length };
    }),
    pointers: qs.map(q => (q.textContent.match(/📰 → Q\d+/) || [''])[0]),
    bad: d.querySelectorAll('img, script').length,
  };
}, html);

(async () => {
  const browser = await chromium.launch();
  try {
    // ---- 1. the parser
    {
      const { page, ctx } = await open(browser, {}, null);
      const r = await page.evaluate(({ TAGGED, GROUPED }) => ({
        t: rvParseReview(TAGGED), g: rvParseReview(GROUPED), plain: rvParseReview('ไม่มีแท็ก\n**หนา**'), empty: rvParseReview(''),
        spaced: rvParseReview('[ q 7 ]\nตัวเล็กก็ได้\n[Q7]\nต่อท้าย'),
        lines: rvTagLines('[Q2, Q4] ก\n[GENERAL]\nข\n[REFERENCES]\n- ค'),
      }), { TAGGED, GROUPED });
      assert.deepEqual(r.t.byQ, { 2: 'NAC เป็นยา **เสริม** บน LABA/LAMA ไม่ใช่ยาหลัก\nทบทวน GOLD group E', 4: 'PANTHEON ลดการกำเริบราว **22%** (ข้อความปลอม)' }, 'single tags + text on the tag line');
      assert.equal(r.t.general, 'ภาพรวมดี ทำได้ 2/4 ข้อ');
      assert.equal(r.t.refs, '- GOLD 2025 pocket guide (แหล่งปลอม)\n- PANTHEON 2014 (แหล่งปลอม)');
      assert.equal(r.t.tagged, true);
      assert.equal(r.g.byQ[2], r.g.byQ[4], 'grouped tag stored under both');
      assert.ok(r.g.byQ[3]);
      assert.deepEqual(r.plain, { byQ: {}, general: 'ไม่มีแท็ก\n**หนา**', refs: '', tagged: false }, 'untagged → all general, not tagged');
      assert.deepEqual(r.empty, { byQ: {}, general: '', refs: '', tagged: false });
      assert.equal(r.spaced.byQ[7], 'ตัวเล็กก็ได้\n\nต่อท้าย', 'lower case / spaces ok, repeated tag joined');
      assert.equal(r.lines, '📌 Q2, Q4 ก\nข\n📚 \n- ค', 'rvTagLines for the preview / intern card');
      await ctx.close();
    }
    // ---- 2. tagged review → under each wrong question + one end box, no top box
    {
      const { page, ctx } = await open(browser, { a1: att({ adminComment: TAGGED }) }, 'a1');
      const html = await pdfHtml(page);
      const L = await layout(page, html);
      assert.deepEqual(L.qblocks, [2, 4], 'both wrong questions printed');
      assert.deepEqual(L.boxes.map(b => b.where), ['Q2', 'Q4', 'end'], 'one box per question + one at the end, none at the top');
      assert.match(L.boxes[0].text, /^📰 Review NAC เป็นยา เสริม บน LABA\/LAMA/);
      assert.match(L.boxes[0].text, /ทบทวน GOLD group E/);
      assert.equal(L.boxes[0].strong, 1);
      assert.match(L.boxes[1].text, /PANTHEON ลดการกำเริบราว 22%/);
      assert.ok(!L.boxes[0].text.includes('PANTHEON') && !L.boxes[1].text.includes('LABA'), 'no block in the wrong place');
      assert.match(L.boxes[2].text, /^📰 Personal review · .+ ภาพรวมดี ทำได้ 2\/4 ข้อ 📚 - GOLD 2025 pocket guide \(แหล่งปลอม\) - PANTHEON 2014 \(แหล่งปลอม\)$/, 'end box: date, general, refs');
      assert.ok(!/\[(Q\d|GENERAL|REFERENCES)/.test(html), 'no raw tag in the PDF');
      assert.equal(html.split('NAC เป็นยา').length - 1, 1, 'Q2 text once');
      if (SAMPLE) await savePdf(page, path.join(SAMPLE, 'sample-perq.pdf'));
      await ctx.close();
    }
    // ---- 3. grouped [Q2, Q4] prints once + pointer; [Q3] (answered right) goes to the end box
    {
      const { page, ctx } = await open(browser, { a1: att({ adminComment: GROUPED }) }, 'a1');
      const html = await pdfHtml(page);
      const L = await layout(page, html);
      assert.deepEqual(L.boxes.map(b => b.where), ['Q2', 'end']);
      assert.deepEqual(L.pointers, ['', '📰 → Q2'], 'Q4 points back to Q2');
      assert.equal(html.split('ทั้งสองข้อเรื่อง NAC').length - 1, 1, 'grouped text once');
      assert.match(L.boxes[1].text, /📌 Q3 ข้อนี้ตอบถูก แต่ขอเสริมเรื่อง CAT \(ปลอม\) 📚 - GOLD 2025/, 'orphan Q3 + refs at the end');
      assert.ok(!L.boxes[1].text.includes('ทั้งสองข้อ'), 'the grouped block is not repeated at the end');
      await ctx.close();
    }
    // ---- 4. stored adminCommentByQ wins over parsing the text
    {
      const { page, ctx } = await open(browser, { a1: att({ adminComment: TAGGED, adminCommentByQ: { 4: 'จาก Firestore (ปลอม)' } }) }, 'a1');
      const L = await layout(page, await pdfHtml(page));
      assert.deepEqual(L.boxes.map(b => b.where), ['Q4', 'end']);
      assert.match(L.boxes[0].text, /จาก Firestore \(ปลอม\)/);
      await ctx.close();
    }
    // ---- 5. old untagged review: still one box on top (and an empty adminCommentByQ changes nothing)
    {
      const { page, ctx } = await open(browser, { a1: att({ adminComment: 'รีวิวเก่าไม่มีแท็ก **หนา**', adminCommentByQ: {} }) }, 'a1');
      const L = await layout(page, await pdfHtml(page));
      assert.deepEqual(L.boxes.map(b => b.where), ['top']);
      assert.deepEqual(L.pointers, ['', '']);
      await ctx.close();
    }
    // ---- 6. HTML inside a tagged block stays text
    {
      const evil = '[Q2]\n<img src=x onerror="window.__xss=1"> **<b>หนา</b>**\n[GENERAL]\n<script>window.__xss=2</script>';
      const { page, ctx } = await open(browser, { a1: att({ adminComment: evil }) }, 'a1');
      const html = await pdfHtml(page);
      const L = await layout(page, html);
      assert.equal(L.bad, 0, 'no <img>/<script> element from the review');
      assert.match(L.boxes[0].text, /<img src=x/);
      assert.match(L.boxes[1].text, /<script>window.__xss=2<\/script>/);
      assert.equal(await page.evaluate(() => window.__xss), undefined, 'nothing ran');
      await ctx.close();
    }
    console.log('pdf-review-perq-qa: OK' + (SAMPLE ? ' (sample in ' + SAMPLE + ')' : ''));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
