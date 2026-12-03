// 🔒 PDPA name mask before AI (docs/features/pdpa-mask.md) — what the admin sees. The REAL Learning Note Review modal and the case
// ✨ AI review (case-review-ai.js), the real pii-mask.js, lnr-ai.js and the REAL callUniversalAI (+ its wrapper) cut from admin.html;
// only fetch (= callAIProxy) is faked. Checks: the one busy state "🔒 ⏳ model reading…", the grey 🔒 count line with its Thai hover,
// no line when nothing was hidden, the offline message with ↻ Retry (and Retry runs it again), no browser fallback, and the credit
// line in AI API Settings ▸ Usage. Made-up text only.
//   node scripts/pii-mask-ui-qa.cjs        (SHOT=1 also saves qa-pii-mask.png)
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const html = fs.readFileSync('public/admin.html', 'utf8').replace(/\r\n/g, '\n');
const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
function grabDiv(marker) {
    const start = html.indexOf(marker), re = /<div\b|<\/div>/g; let depth = 0; re.lastIndex = start;
    assert.ok(start > 0, marker);
    for (let m; (m = re.exec(html));) { depth += m[0] === '</div>' ? -1 : 1; if (depth === 0) return html.slice(start, re.lastIndex); }
    throw new Error('no ' + marker);
}
function grabFn(head) {
    const start = html.indexOf(head); assert.ok(start > 0, head); let depth = 0;
    for (let i = html.indexOf('{', start); i < html.length; i++) { if (html[i] === '{') depth++; else if (html[i] === '}' && --depth === 0) return html.slice(start, i + 1); }
}
const cut = (from, to) => { const a = html.indexOf(from); assert.ok(a > 0, from); return html.slice(a, html.indexOf(to, a) + to.length); };
const raw = cut('        window.callUniversalAI = async function(modelName, prompt, isJson = false', '\n        };');
const wrapFrom = html.indexOf('        const _callUniversalAIRaw = window.callUniversalAI;');
const wrap = html.slice(wrapFrom, html.indexOf('\n        };', html.indexOf('window.callUniversalAI = async function(modelName, prompt, isJson, visionData', wrapFrom)) + 11);
const fns = ['function syncLearningNoteReviewChips(', 'function setLearningNoteReviewScore(', 'function lnrAppendTemplate(', 'function lnrRenderToggles(', 'function setLearningNoteStars(', 'function lnrRenderStars(', 'function lnrRenderSelectedTags(', 'function lnrAddTag(', 'window.safeJsonParse = function('].map(grabFn).join(';\n');
const url = f => pathToFileURL(path.resolve('public', f)).href;
const page = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${url('text-ai-chips.css')}"><style>${styles}</style>
<style>#learningNoteReviewModal{display:flex!important}#acc-usage{display:block!important}</style>
${grabDiv('<div id="learningNoteReviewModal"')}
<div id="case-review-ai-head"></div><div id="case-review-ai" hidden></div><input id="case-note-ai-model" value="gemini-3.8-flash">
<button id="case-review-reply-draft"></button><span id="case-review-reply-toggle"></span>
<div class="ais-acc">${grabDiv('<div id="acc-usage"')}</div>
<script>window.alert=()=>{};window.DEFAULT_REVIEW_MODEL='gemini-3.8-flash';window.lnrRenderSuggestedTaxonomy=()=>{};window.lnrAutoSuggestTags=()=>{};
window.updateAIUsage=()=>{};window.recordAiLatency=()=>{};window._aiAuthHeaders=async()=>({'Content-Type':'application/json'});
window.__sent=[];window.__replies=[];
window.fetch=async(u,o)=>{__sent.push({url:u,body:JSON.parse(o.body)});const r=__replies.shift()||{status:500,body:{error:'no reply queued'}};
  if(r.wait)await new Promise(res=>setTimeout(res,r.wait));return {ok:r.status===200,status:r.status,json:async()=>r.body,text:async()=>JSON.stringify(r.body)};};
${fns}</script>
<script src="${url('pii-mask.js')}"></script>
<script>${raw}\n${wrap}</script>
<script src="${url('ai-model-ui.js')}"></script><script src="${url('lnr-ai.js')}"></script><script src="${url('case-review-ai.js')}"></script>`;
const tmp = path.join(os.tmpdir(), 'pii-mask-ui-qa.html'); fs.writeFileSync(tmp, page);

const OFFLINE = '🔒 Name check is offline · AI not sent · try again in a minute';
const NOTE = { id: 'n1', title: 'ป้าแดงมาซื้อยาแก้ไอ', description: 'ป้าแดง อายุ 70 ปี HN 6512345 ไอ 3 วัน หลานชื่อน้องต้นข้าว (made up)' };
const ok = (text, pii) => ({ status: 200, wait: 400, body: { text, model: 'gemini-3.8-flash', tokens: 9, usage: { totalTokens: 9 }, finishReason: 'STOP', jsonValid: true, ...(pii ? { pii } : {}) } });
const LNR = JSON.stringify({ checks: [{ kind: 'ok', quote: '', text: 'ป้าแดง: ซักประวัติครบ' }], pts: 0.2, stars: 3, comment: 'ดีมาก', tags: [], plan: {} });
const CRA = JSON.stringify({ ask: ['ไข้'], ddx: ['URI'], followUp: '3 วัน', meds: ['dextromethorphan'], missing: ['แพ้ยา'], privacy: '', score: 0.2, scoreWhy: 'ok', reply: 'ดีมาก' });
const offline = { status: 503, wait: 200, body: { error: OFFLINE, piiOffline: true } };

(async () => {
    const browser = await chromium.launch();
    try {
        for (const width of [1280, 390]) {
            const p = await browser.newPage({ viewport: { width, height: 1000 } }), errs = [];
            p.on('pageerror', e => errs.push(e.message));
            await p.goto(pathToFileURL(tmp).href);
            await p.waitForFunction(() => !!window.lnrAi && !!window.piiAi && !!window.caseReviewAi);
            const M = '#learningNoteReviewModal ';
            await p.evaluate((n) => { window._lnrCurrent = n; window._lnrStars = 0; window._lnrTags = []; syncLearningNoteReviewChips(); lnrRenderToggles(); lnrRenderSelectedTags(); lnrRenderStars(); document.getElementById('lnr-content').textContent = n.description; lnrAi.reset(n); }, NOTE);
            await p.click(M + '#lnr-ai-fold > summary');
            await p.evaluate(() => { const b = document.querySelector('#lnr-ai .text-ai-chips button[data-value="gemini-3.8-flash"]'); if (b) b.click(); });

            // 1. a masked run: one busy state, then the result with the grey line
            await p.evaluate((r) => __replies.push(r), ok(LNR, { names: 3, hn: 1, id: 0, phone: 0 }));
            await p.click(M + '#lnr-ai-run');
            await p.waitForTimeout(100);
            assert.equal(await p.textContent(M + '#lnr-ai-run'), '🔒 ⏳ model reading…', 'While it runs, the button shows "🔒 ⏳ model reading…"');
            await p.waitForSelector(M + '#lnr-ai-out .pii-line');
            const sent = await p.evaluate(() => __sent[0]);
            assert.equal(sent.body.feature, 'lnr_ai_review'); assert.equal(sent.body.generationOptions && sent.body.generationOptions.piiBtn, undefined, 'the button is never sent');
            const line = await p.evaluate(() => { const l = document.querySelector('#learningNoteReviewModal #lnr-ai-out .pii-line'); const r = l.getBoundingClientRect(); return { text: l.textContent, title: l.title, color: getComputedStyle(l).color, h: r.height, after: !!l.previousElementSibling && l.previousElementSibling.classList.contains('lnr-ai-card') }; });
            assert.equal(line.text, '🔒 3 names · 1 HN hidden from the AI', 'A small grey line under the result says `🔒 3 names · 1 HN hidden from the AI`');
            assert.equal(line.title, 'ปิดชื่อ 3 จุด · HN 1 จุด ก่อนส่ง AI', 'Hover shows the Thai version: `ปิดชื่อ 3 จุด · HN 1 จุด ก่อนส่ง AI`');
            assert.equal(line.color, 'rgb(156, 163, 175)', 'the line is grey'); assert.ok(line.h > 0 && line.after, 'drawn under the result card');
            assert.equal(await p.textContent(M + '#lnr-ai-run'), '✨ Run', 'the button comes back');
            assert.match(await p.textContent(M + '#lnr-ai-out .lnr-ai-card'), /ป้าแดง/, 'the result reads with the real names');
            if (width === 1280 && process.env.SHOT) await p.locator(M + '.modal-content').screenshot({ path: 'qa-pii-mask.png' });

            // 2. nothing hidden: no line
            await p.evaluate((r) => __replies.push(r), ok(LNR, { names: 0, hn: 0, id: 0, phone: 0 }));
            await p.click(M + '#lnr-ai-run');
            await p.waitForFunction(() => document.querySelector('#lnr-ai-run').textContent === '✨ Run' && document.querySelector('#lnr-ai-out .lnr-ai-card:not(.lnr-ai-wait)'));
            assert.equal(await p.locator(M + '#lnr-ai-out .pii-line').count(), 0, 'If nothing needed hiding, the line does not show.');

            // 3. mask down: the offline message with ↻ Retry, one proxy call and nothing else; Retry runs it again
            const before = await p.evaluate(() => __sent.length);
            await p.evaluate((r) => __replies.push(r), offline);
            await p.click(M + '#lnr-ai-run');
            await p.waitForSelector(M + '#lnr-ai-out .pii-off');
            const off = await p.evaluate(() => ({ text: document.querySelector('#lnr-ai-out .pii-off span').textContent, retry: document.querySelector('#lnr-ai-out .pii-off .pii-retry').textContent, role: document.querySelector('#lnr-ai-out .pii-off').getAttribute('role') }));
            assert.equal(off.text, OFFLINE, 'If the mask service is down, the AI does not run. The admin sees `🔒 Name check is offline · AI not sent · try again in a minute` with ↻ Retry.');
            assert.equal(off.retry, '↻ Retry'); assert.equal(off.role, 'alert');
            assert.equal(await p.evaluate(() => __sent.length) - before, 1, 'The text never goes out unmasked: one proxy call, no browser fallback');
            assert.ok((await p.evaluate(() => __sent.map(s => s.url))).every(u => /callAIProxy/.test(u)), 'only the proxy was called');
            await p.evaluate((r) => __replies.push(r), ok(LNR, { names: 1, hn: 0, id: 0, phone: 1 }));
            await p.click(M + '#lnr-ai-out .pii-retry');
            await p.waitForSelector(M + '#lnr-ai-out .pii-line');
            assert.equal(await p.textContent(M + '#lnr-ai-out .pii-line'), '🔒 1 name · 1 phone hidden from the AI', '↻ Retry runs it again');
            assert.equal(await p.getAttribute(M + '#lnr-ai-out .pii-line', 'title'), 'ปิดชื่อ 1 จุด · โทร 1 จุด ก่อนส่ง AI');
            assert.equal(await p.locator(M + '#lnr-ai-out .pii-off').count(), 0);

            // 4. the case ✨ AI review (🔍): the same three states
            const C = { id: 'c1', note: 'นางสมศรี ใจดี HN 6512345 ไอ 3 วัน (made up)', disease: 'URI' };
            await p.addStyleTag({ content: '#learningNoteReviewModal{display:none!important}' });   // the modal is done; it would cover the case row
            await p.evaluate((c) => caseReviewAi.prime(c), C);
            await p.evaluate((r) => __replies.push(r), ok(CRA, { names: 2, hn: 1, id: 1, phone: 0 }));
            await p.click('#case-review-ai-btn');
            await p.waitForTimeout(100);
            assert.equal(await p.textContent('#case-review-ai-btn'), '🔒 ⏳ model reading…', 'case review: "🔒 ⏳ model reading…"');
            assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('case-review-ai-btn')).animationName), 'none', 'the words do not spin');
            await p.waitForSelector('#case-review-ai .pii-line');
            assert.equal(await p.textContent('#case-review-ai .pii-line'), '🔒 2 names · 1 HN · 1 ID hidden from the AI');
            assert.equal(await p.getAttribute('#case-review-ai .pii-line', 'title'), 'ปิดชื่อ 2 จุด · HN 1 จุด · เลขบัตร 1 จุด ก่อนส่ง AI');
            assert.equal(await p.evaluate(() => __sent[__sent.length - 1].body.feature), 'case_review_ai');
            await p.evaluate((r) => __replies.push(r), offline);
            await p.click('#case-review-ai-btn');
            await p.waitForSelector('#case-review-ai .pii-off');
            assert.equal(await p.isVisible('#case-review-ai .pii-off .pii-retry'), true, 'case review: the offline message with ↻ Retry');
            await p.evaluate((r) => __replies.push(r), ok(CRA, null));
            await p.click('#case-review-ai .pii-retry');
            await p.waitForSelector('#case-review-ai .crai-finds');
            assert.equal(await p.locator('#case-review-ai .pii-line').count(), 0, 'nothing hidden: no line');

            // 5. Credit
            const credit = await p.evaluate(() => { const c = document.getElementById('pii-credit'); const a = c.querySelector('a'); return { text: c.textContent.replace(/\s+/g, ' ').trim(), href: a && a.href, vis: c.getBoundingClientRect().height > 0 }; });
            assert.ok(credit.vis && credit.text.includes('Thai name finder: OpenThai 2.0 NLP Core Lite by OpenThai × iApp (CC BY-SA 4.0)'), 'Credit: AI API Settings ▸ Usage shows the line "Thai name finder: OpenThai 2.0 NLP Core Lite by OpenThai × iApp (CC BY-SA 4.0)" with a link to the model page.');
            assert.equal(credit.href, 'https://huggingface.co/iapp/OpenThai2.0-NLP-Core-Lite', 'with a link to the model page');
            assert.ok(grabDiv('<div id="acc-usage"').includes('id="pii-credit"'), 'inside AI API Settings ▸ Usage & quota');

            assert.deepEqual(errs, [], 'no page errors');
            await p.close();
        }
        // the helper alone: counts → words
        const p = await browser.newPage();
        await p.goto(pathToFileURL(tmp).href);
        const words = await p.evaluate(() => [piiAi.line({ names: 0, hn: 0, id: 0, phone: 2 }), piiAi.line(null), piiAi.text({ names: 1, hn: 2 }), piiAi.on('lnr_ai_review', 'ol/local'), piiAi.on('ai_review', 'gpt-6-luna'), piiAi.on('case_note_translate', 'gpt-6-luna')]);
        assert.match(words[0], /title="ปิด โทร 2 จุด ก่อนส่ง AI">🔒 2 phones hidden from the AI</);
        assert.equal(words[1], ''); assert.equal(words[2], '🔒 1 name · 2 HN hidden from the AI');
        assert.deepEqual(words.slice(3), [false, false, true], 'a local Ollama model and an unlisted tag are not masked');
        console.log('PASS: pii-mask-ui-qa — 🔒 ⏳ model reading…, the grey 🔒 line (Thai hover), no line when nothing hidden, offline + ↻ Retry without a browser fallback, the OpenThai credit; 1280 + 390');
    } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
