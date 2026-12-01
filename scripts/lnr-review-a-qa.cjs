// V102.722 (owner pick A, mock-lnr/A.png): Learning Note "Review & Score" — the REAL admin.html in Chromium, the modal opened by the real
// reviewLearningNote() with a sample note. Checks: the "Score this note" card (stars by the title, 7 pts chips + custom, "Feedback to <name>",
// Request revision + "✓ Approve · n pts" that reads disabled until pts are picked), ⋯ More holds tags / suggestions / taxonomy / 💊 / Feature /
// Escalate / follow-up / Approve without pts and they still call the same handlers, "✨ Draft with AI ▾" opens the existing model picker / steer / Run,
// the footer is Cancel only, and nothing spills sideways at 1600 · 1280 · 900 · 390 px.
//   node scripts/lnr-review-a-qa.cjs          (SHOT_DIR=<dir> also saves built-<width>.png there)
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const NOTE = {
    id: 'qa-note-1', title: 'ฝึกงานที่ Boots — สัปดาห์แรกของปี 4', displayName: 'Bew', clientSubmittedAt: '2026-11-28T14:20:00',
    metadata: { tags: ['Community pharmacy', 'Counselling'] },
    description: 'สัปดาห์นี้เป็นสัปดาห์แรกที่ได้ไปฝึกงานที่ร้าน Boots ตอนเรียนปี 4\n\nลูกค้าขอยาแก้ปวดหัว พี่เภสัชกรชวนถามเรื่องการตั้งครรภ์ก่อน จึงเปลี่ยนจาก ibuprofen เป็น paracetamol\n\nสิ่งที่ได้เรียนรู้คือการซักประวัติสำคัญกว่าการจำชื่อยา'
};

(async () => {
    const browser = await chromium.launch();
    try {
        for (const [width, height] of [[1600, 900], [1280, 800], [900, 800], [390, 844]]) {
            const page = await browser.newPage({ viewport: { width, height } }), errs = [];
            page.on('pageerror', e => errs.push(e.message));
            await page.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
            await page.addInitScript(() => {
                window.firebase = new Proxy(function () {}, { get: () => window.firebase, apply: () => window.firebase });
                try { localStorage.setItem('adminGuideSeen', '1'); localStorage.setItem('intern_theme', 'off'); } catch (e) { /* storage blocked */ }
            });
            await page.goto(pathToFileURL(path.join(process.cwd(), 'public/admin.html')).href);
            await page.waitForFunction(() => typeof reviewLearningNote === 'function' && !!window.lnrAi);
            await page.waitForTimeout(500);
            errs.length = 0;   // the page's own boot noise without network (CDN libs, service worker) is not this modal's
            const M = '#learningNoteReviewModal ';
            await page.evaluate(n => {
                n.timestamp = { toDate: () => new Date(n.clientSubmittedAt) };
                learningNotesCache = [n];
                window.__calls = [];
                // the outcome writers + the thread loader are recorded, not run (no Firestore here) — the buttons must still reach them by name
                ['saveLearningNoteReview', 'requestLearningNoteRevision', 'approveLearningNoteNoScore', 'lnrScanDrugs'].forEach(f => { window[f] = () => __calls.push(f); });
                window.lnrLoadThread = () => {};
                reviewLearningNote(n.id);
                lnrAi.run = () => __calls.push('lnrAi.run');
            }, NOTE);
            await page.waitForSelector(M + '.lnr-dialog', { state: 'visible' });

            // ---- the score card
            const card = M + '.lnr-decide ';
            assert.equal(await page.locator(card + '.lnr-chip').count(), 7, '7 pts chips in the card');
            assert.equal(await page.locator(card + '#lnr-score-input').count(), 1, 'custom pts box in the card');
            assert.equal(await page.locator(card + '#lnr-comment').count(), 1);
            assert.equal(await page.locator(card + '.lnr-decide-h #lnr-stars').count(), 1, 'stars beside the title');
            assert.equal((await page.locator(card + 'label[for="lnr-comment"]').textContent()).replace(/\s+/g, ' ').replace(/ optional.*/, '').trim(), 'Feedback to Bew');
            if (width >= 900) assert.equal(await page.locator(card + '#lnr-chip-row > *').evaluateAll(e => new Set(e.map(x => x.getBoundingClientRect().top)).size), 1, 'pts on one row @' + width);
            assert.equal(await page.locator(card + '.lnr-tpl-row .lnr-tpl').count(), 7, 'Quick add icons');
            assert.match(await page.locator(card + '.lnr-tpl-row').innerText(), /^Quick add/);

            const save = page.locator(card + '.lnr-save');
            assert.equal(await save.getAttribute('aria-disabled'), 'true', 'reads disabled until pts');
            assert.equal(await save.innerText(), 'Pick pts to approve');
            assert.equal(await save.evaluate(b => getComputedStyle(b).backgroundImage), 'none', 'no purple gradient while disabled');
            await page.click(card + '.lnr-chip[data-score="1.5"]');
            assert.equal(await save.getAttribute('aria-disabled'), 'false');
            assert.equal(await save.innerText(), '✓ Approve · 1.5 pts', 'the primary says what will happen');
            assert.match(await save.evaluate(b => getComputedStyle(b).backgroundImage), /gradient/);
            await page.fill('#lnr-score-input', '0.4');
            assert.equal(await save.innerText(), '✓ Approve · 0.4 pts', 'a custom value too');
            await save.click();
            await page.click(card + '.lnr-rev');
            assert.deepEqual(await page.evaluate(() => __calls.splice(0)), ['saveLearningNoteReview', 'requestLearningNoteRevision'], 'card buttons call the same handlers');
            assert.ok(await save.isVisible() && await page.locator(card + '.lnr-rev').isVisible());

            // ---- ⋯ More
            const more = page.locator(M + '#lnr-more');
            assert.equal(await more.evaluate(d => d.open), false, 'folded on open');
            assert.match(await page.locator(M + '#lnr-more > summary').innerText(), /More[\s\S]*Tags \(2\)/, 'the tag count rides on the folded summary');
            for (const id of ['lnr-tag-input', 'lnr-tags-selected', 'lnr-tag-autosuggest', 'lnr-drug-scan-btn', 'lnr-taxonomy-search', 'lnr-tag-suggested', 'lnr-feature-toggle', 'lnr-escalate-toggle', 'lnr-followup-date'])
                assert.equal(await page.locator(`#lnr-more #${id}`).count(), 1, id + ' under ⋯ More');
            await page.click(M + '#lnr-more > summary');
            await page.fill('#lnr-tag-input', 'pregnancy'); await page.click(M + '.lnr-tag-add button');
            assert.deepEqual(await page.evaluate(() => window._lnrTags), ['Community pharmacy', 'Counselling', 'pregnancy']);
            assert.match(await page.locator(M + '#lnr-more > summary').innerText(), /Tags \(3\)/);
            await page.click('#lnr-feature-toggle');
            assert.equal(await page.evaluate(() => window._lnrFeature), true);
            await page.click('#lnr-escalate-toggle');
            assert.deepEqual(await page.evaluate(() => [window._lnrFeature, window._lnrEscalate]), [false, true]);
            await page.fill('#lnr-followup-date', '2026-12-15');
            assert.equal(await page.inputValue('#lnr-followup-date'), '2026-12-15');
            await page.click(M + '.lnr-taxonomy > summary');
            assert.equal(await page.locator('#lnr-taxonomy-search').isVisible(), true);
            await page.click('#lnr-drug-scan-btn');
            await page.click(M + '#lnr-more .lnr-nopts');
            assert.deepEqual(await page.evaluate(() => __calls.splice(0)), ['lnrScanDrugs', 'approveLearningNoteNoScore']);

            // ---- ✨ Draft with AI ▾
            assert.equal(await page.locator('#lnr-ai-steer').isVisible(), false, 'AI folded on open');
            await page.click(M + '#lnr-ai-fold > summary');
            assert.equal(await page.locator('#lnr-ai-steer').isVisible(), true);
            assert.ok(await page.locator('#lnr-ai .text-ai-chips button[data-value]').count() > 3, 'the shared model picker is inside');
            await page.fill('#lnr-ai-steer', 'check the doses'); await page.click('#lnr-ai-run');
            assert.deepEqual(await page.evaluate(() => __calls.splice(0)), ['lnrAi.run']);

            // ---- footer + no side scroll
            assert.deepEqual(await page.locator(M + '.lnr-footer button').evaluateAll(b => b.map(x => x.innerText.trim())), ['Cancel']);
            const fit = await page.evaluate(() => { const d = document.querySelector('#learningNoteReviewModal .lnr-dialog'); const over = [...d.querySelectorAll('.lnr-controls *, .lnr-footer *')].filter(e => e.offsetParent && e.getBoundingClientRect().right > d.getBoundingClientRect().right + 1).map(e => e.id || e.className); return { over, page: document.documentElement.scrollWidth <= innerWidth }; });
            assert.deepEqual(fit.over, [], 'nothing past the dialog edge @' + width); assert.equal(fit.page, true);

            if (process.env.SHOT_DIR) {
                // folded state, then the open ⋯ More
                await page.evaluate(() => { document.querySelectorAll('#learningNoteReviewModal details').forEach(d => d.open = false); setLearningNoteReviewScore(1.0); setLearningNoteStars(4); document.getElementById('lnr-comment').value = 'ซักประวัติเรื่องการตั้งครรภ์ได้ดีมาก 👍 ลองเพิ่มเหตุผลว่าทำไม NSAIDs ไม่เหมาะในไตรมาสแรก'; window._lnrTags = window._lnrTags.slice(0, 2); lnrRenderSelectedTags(); });
                await page.waitForTimeout(400);   // let the chip / caret transitions settle
                await page.locator(M + '.lnr-dialog').screenshot({ path: path.join(process.env.SHOT_DIR, `built-${width}.png`) });
                if (width === 1600 || width === 390) {
                    await page.evaluate(() => { document.getElementById('lnr-more').open = true; document.getElementById('lnr-ai-fold').open = true; });
                    await page.waitForTimeout(400);
                    await page.locator(M + '.lnr-dialog').screenshot({ path: path.join(process.env.SHOT_DIR, `built-${width}-open.png`) });
                }
            }

            await page.click(M + '.lnr-footer .lnr-cancel');
            assert.equal(await page.locator(M.trim()).isVisible(), false, 'Cancel closes');
            // reopening folds everything again
            await page.evaluate(() => reviewLearningNote('qa-note-1'));
            assert.deepEqual(await page.evaluate(() => ['lnr-more', 'lnr-ai-fold'].map(id => document.getElementById(id).open)), [false, false], 'folded again for the next note');
            assert.equal(await save.getAttribute('aria-disabled'), 'true', 'no pts carried over');
            assert.deepEqual(errs, [], 'no page errors while reviewing @' + width);
            await page.close();
        }
        console.log('PASS lnr-review-a-qa: score card (stars by the title, 7 pts chips + custom on one row, "Feedback to Bew", Request revision + "✓ Approve · n pts" disabled-looking until pts), ⋯ More holds tags/suggested/💊/taxonomy/Feature/Escalate/⏰/Approve without pts with the same handlers, ✨ Draft with AI ▾ opens the model picker + steer + Run, footer = Cancel, fits at 1600/1280/900/390');
    } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
