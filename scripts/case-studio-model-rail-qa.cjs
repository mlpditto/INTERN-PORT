// V102.592: Case Card Studio model rail on the REAL admin.html (every script loaded, network blocked). image-model-prices.js adds 3 vendor-logo
// buttons to #alabasta-case-card-quick-rail before case-studio-steps.js copies that rail, so the Studio drew 3 empty buttons = a blank first pill.
// Also pins the models: GPT Image 2.6 (2026-11-04) and Grok Imagine Image 2.0 (grok-imagine-image-quality has no OpenRouter endpoint since 11-02).
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const ADMIN = require('url').pathToFileURL(path.join(process.cwd(), 'public/admin.html')).href;

(async () => {
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
        await page.addInitScript(() => {
            const any = new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : any, apply: () => any });
            window.firebase = new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : any, apply: () => any });
        });
        await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
        await page.goto(ADMIN, { waitUntil: 'load' });
        await page.waitForTimeout(1200);
        const r = await page.evaluate(() => {
            const seg = document.querySelector('#cs-model-lbl + .cs-seg');
            return {
                groups: [...seg.children].map(g => (g.dataset.owner || '?') + ':' + [...g.querySelectorAll('button')].map(b => b.dataset.value).join(',')),
                blank: [...seg.querySelectorAll('button')].filter(b => !b.dataset.value || b.dataset.value === 'undefined' || !b.textContent.trim()).length,
                options: [...document.getElementById('case-studio-image-model').options].map(o => o.value),
            };
        });
        assert.equal(r.blank, 0, 'no empty button in the model rail: ' + r.groups.join(' | '));
        assert.deepEqual(r.groups, ['gemini:as/gemini-nano-banana-3,as/gemini-3.1-flash-lite-image,as/gemini-3-pro-image', 'meta:mm/muse-image-2.0', 'openai:gpt-image-2.6-flare,gpt-image-2.6-sunburst', 'grok:or/x-ai/grok-imagine-image-2.0'], 'Gemini · Meta (V102.776) · OpenAI 2.6 · Grok 2.0, no blank group first');
        assert.equal(r.options.length, 7, 'the hidden <select> holds the 7 models only: ' + r.options);
        const no = await page.evaluate(() => {
            window.getAlabastaCaseById = () => ({ caseId: '26-31877' });
            document.getElementById('alabasta-case-card-id').value = 'doc1';
            const box = document.getElementById('alabasta-case-card-consent'), el = document.querySelector('#alabastaCaseCardModal .cs-idc');
            box.checked = true; window.paintCaseCardConsentNo(); const on = [el.hidden, el.textContent];
            box.checked = false; window.paintCaseCardConsentNo(); return { on, off: el.hidden };
        });
        assert.deepEqual(no.on, [false, '#26-31877'], 'ticked: the header chip shows the case no. before any image');
        assert.equal(no.off, true, 'not ticked: hidden');
        console.log('PASS: Case Card Studio model rail — no blank pill, GPT Image 2.6 Flare / Sunburst, Grok Imagine 2.0, case no. in the header when consent is ticked');
    } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
