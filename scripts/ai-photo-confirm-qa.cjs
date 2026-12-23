// V101.601 (owner 2026-12-23 via PO "A เพิ่มขั้นยืนยัน"): the 3 read-a-picture-with-AI buttons on the intern side (Drug and Disease
// "📷 Fill from image", Product "Read label") send the picture to AI ONLY after the intern has seen it, ticked "this picture has no
// patient data" and tapped the AI button. docs/features/ai-photo-confirm.md R1–R6. The REAL public/index.html on a touch phone
// (file://, network blocked, Firebase stubbed, fetch recorded). SHOT=<dir> writes 320 / 390 px PNGs.
'use strict';
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const INDEX = pathToFileURL(path.resolve('public/index.html')).href;
const SHOT = process.env.SHOT || '';
const idx = fs.readFileSync('public/index.html', 'utf8');
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };

// a 64×64 PNG, made once in the page and handed to the file inputs
const KINDS = [
    { k: 'dc', name: 'Drug', input: 'dc-image-input', btn: 'dc-ai-read', task: 'intern_drug_vision', modal: 'drugCodexSubmitModal',
        open: () => { try { dcOpenSubmit('new', { from: 'submit-new' }); } catch (e) { if (!/firebase\./.test(e.message)) throw e; } document.getElementById('drugCodexSubmitModal').style.setProperty('display', 'block', 'important'); } },
    { k: 'dx', name: 'Disease', input: 'dx-image-input', btn: 'dx-ai-read', task: 'intern_disease_vision', modal: 'diseaseCodexSubmitModal',
        open: () => { try { dxOpenSubmit('new', { from: 'submit-new' }); } catch (e) { if (!/firebase\./.test(e.message)) throw e; } document.getElementById('diseaseCodexSubmitModal').style.setProperty('display', 'block', 'important'); } },
    { k: 'p', name: 'Product', input: 'p-photo-input', btn: 'p-vision-btn', task: 'intern_product_vision', modal: 'unified-submit-modal',
        open: () => { openUnifiedModal(); selectSubmissionType('product'); } },
];

// R0 static: no AI call is reachable from a pick handler any more
ok(!/await ddReadImageWithAI\(kind\);/.test(idx), 'R1: picking a Drug / Disease picture no longer calls ddReadImageWithAI');
ok(/id="p-vision-btn" class="pl-ai-btn ai-ok-l1" disabled/.test(idx) && /id="dc-ai-read" class="ai-ok-btn ai-ok-l1" disabled/.test(idx) && /id="dx-ai-read" class="ai-ok-btn ai-ok-l1" disabled/.test(idx), 'R2: all 3 AI buttons start disabled');
ok((idx.match(/if \(!aiOkTicked\('p'\)\)|if \(!aiOkTicked\(kind\)\)/g) || []).length === 2, 'R3: both AI readers refuse without the tick (a forced call does nothing)');
ok(/<link rel="stylesheet" href="ai-photo-ok\.css\?v=V101\.\d+">/.test(idx), 'the tick CSS is loaded');

async function open(browser, w) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
        window.firebase = { auth: () => ({ currentUser: null, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({ collection: () => ({ doc: () => ({ get: () => Promise.resolve({ exists: false, data: () => ({}) }), onSnapshot: () => () => {} }), where: () => ({ get: () => Promise.resolve({ docs: [] }), onSnapshot: () => () => {} }), get: () => Promise.resolve({ docs: [] }), orderBy: () => ({ get: () => Promise.resolve({ docs: [] }) }) }) }), { FieldValue: { serverTimestamp: () => 0, delete: () => 0 } }), storage: () => ({}) };
        window.__ai = [];
        const real = window.fetch;
        window.fetch = function (url, opt) {   // every call to the AI proxy is recorded and answered; nothing leaves the page
            if (/callAIProxy/.test(String(url))) { const b = JSON.parse((opt && opt.body) || '{}'); window.__ai.push({ task: b.task, img: !!(b.visionData && b.visionData.image_base64) });
                return Promise.resolve(new Response(JSON.stringify({ text: 'NAME: Test box\nPACK: -\nCATEGORY: -\nDESC: -\nNAME_EN: Test\n' }), { status: 200, headers: { 'Content-Type': 'application/json' } })); }
            return real.apply(this, arguments);
        };
    });
    await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(INDEX, { waitUntil: 'load' });
    await page.evaluate(() => {
        document.getElementById('main-app').style.setProperty('display', 'block', 'important');
        const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
        window.ensureFirebaseAuthReady = async () => ({ getIdToken: async () => 't' });
    });
    await page.waitForTimeout(500);
    return { page, errors, ctx };
}
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAQklEQVR42u3PAQ0AAAgDoL9/aaYhMwLaKpXq9QEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAZ+ACwLnAQENaVeqAAAAAElFTkSuQmCC', 'base64');
const pick = (page, K) => page.setInputFiles('#' + K.input, { name: 'box.png', mimeType: 'image/png', buffer: PNG });
const st = (page, K0) => page.evaluate(K => {
    const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
    const row = document.getElementById(K.k + '-ai-ok-row'), box = document.getElementById(K.k + '-ai-ok'), btn = document.getElementById(K.btn);
    const lab = row && row.querySelector('label.ai-ok');
    const shown = el => el ? [...el.querySelectorAll('.l1-en, .l1-kr, .l1-th')].filter(vis).map(s => s.className.match(/l1-(en|kr|th)/)[1]).join(',') : '';
    return { calls: window.__ai.length, last: window.__ai[window.__ai.length - 1] || null, row: vis(row), tick: !!(box && box.checked), btnOff: !!(btn && btn.disabled), btnVis: vis(btn),
        labShown: shown(lab), btnShown: shown(btn), labText: lab ? [...lab.querySelectorAll('.l1-en, .l1-kr, .l1-th')].filter(vis).map(s => s.textContent).join('') : '',
        tickH: box ? Math.round(lab.getBoundingClientRect().height) : 0, sw: document.documentElement.scrollWidth };
}, { k: K0.k, btn: K0.btn });

(async () => {
    const browser = await chromium.launch();
    try {
        for (const w of [390, 320]) {
            for (const K of KINDS) {
                const { page, errors, ctx } = await open(browser, w);
                await page.evaluate(new Function('return (' + K.open.toString() + ')()'));
                await page.waitForTimeout(300);
                await pick(page, K); await page.waitForTimeout(700);
                let s = await st(page, K);
                ok(s.calls === 0, `R1 ${K.name} ${w}: picking a picture sends nothing to AI (${s.calls} calls)`);
                ok(s.row && !s.tick && s.btnOff && s.btnVis, `R2 ${K.name} ${w}: after the pick the picture, the unticked "no patient data" box and a disabled AI button show`);
                ok(s.labShown === 'en' && s.btnShown === 'en' && /no patient data/.test(s.labText), `R5 ${K.name} ${w}: one language (English) on the tick and the button`);
                ok(s.tickH >= 44 && s.sw <= w, `R6 ${K.name} ${w}: the tick is a ≥ 44 px target, no side scroll (${s.tickH} px, page ${s.sw})`);
                if (SHOT) await page.locator('#' + K.k + '-ai-ok-row').screenshot({ path: path.join(SHOT, `ai-ok-${K.k}-before-${w}.png`) }).catch(() => {});
                if (SHOT) await page.screenshot({ path: path.join(SHOT, `ai-ok-${K.k}-screen-${w}.png`) });
                await page.evaluate(k => k === 'p' ? readProductPhotoWithAI() : ddReadImageWithAI(k), K.k); await page.waitForTimeout(200);
                s = await st(page, K);
                ok(s.calls === 0, `R3 ${K.name} ${w}: a forced AI call without the tick sends nothing`);
                await page.click('#' + K.btn, { force: true }).catch(() => {}); await page.waitForTimeout(200);
                ok((await st(page, K)).calls === 0, `R3 ${K.name} ${w}: tapping the disabled button sends nothing`);
                await page.check('#' + K.k + '-ai-ok'); await page.waitForTimeout(100);
                s = await st(page, K);
                ok(s.tick && !s.btnOff && s.calls === 0, `R2 ${K.name} ${w}: the tick turns the button on and still sends nothing`);
                if (SHOT) await page.locator('#' + K.k + '-ai-ok-row').screenshot({ path: path.join(SHOT, `ai-ok-${K.k}-ticked-${w}.png`) }).catch(() => {});
                await page.click('#' + K.btn); await page.waitForTimeout(600);
                s = await st(page, K);
                ok(s.calls === 1 && s.last.task === K.task && s.last.img, `R2 ${K.name} ${w}: tick + tap = one AI call (${K.task}) with the picture`);
                await pick(page, K); await page.waitForTimeout(700);
                s = await st(page, K);
                ok(!s.tick && s.btnOff && s.calls === 1, `R4 ${K.name} ${w}: a new picture clears the tick and sends nothing`);
                await page.evaluate(k => k === 'p' ? clearProductPhoto() : ddImageClear(k), K.k); await page.waitForTimeout(100);
                s = await st(page, K);
                ok(!s.tick && s.btnOff && (K.k === 'p' || !s.row), `R4 ${K.name} ${w}: removing the picture clears the tick${K.k === 'p' ? '' : ' and hides the row'}`);
                if (w === 390) for (const [on, want, re] of [[['lang-th-on'], 'th', /ไม่มีข้อมูลผู้ป่วย/], [['lang-kr-on'], 'kr', /환자 정보/], [['lang-th-on', 'lang-kr-on'], 'th', /ไม่มีข้อมูลผู้ป่วย/]]) {
                    await pick(page, K); await page.waitForTimeout(600);
                    await page.evaluate(on => { document.body.classList.remove('lang-th-on', 'lang-kr-on'); on.forEach(c => document.body.classList.add(c)); }, on);
                    s = await st(page, K);
                    ok(s.labShown === want && s.btnShown === want && re.test(s.labText), `R5 ${K.name}: ${on.join(' + ')} → only ${want} on the tick and the button (${s.labShown} / ${s.btnShown})`);
                    if (SHOT && want !== 'en' && on.length === 1) await page.locator('#' + K.k + '-ai-ok-row').screenshot({ path: path.join(SHOT, `ai-ok-${K.k}-${want}-390.png`) }).catch(() => {});
                }
                ok(!errors.filter(e => !/firebase|Firebase/.test(e)).length, `${K.name} ${w}: no page errors (${errors.join(' | ').slice(0, 200)})`);
                await ctx.close();
            }
        }
    } finally { await browser.close(); }
    console.log('PASS: AI picture confirm — Drug · Disease · Product: nothing sent on pick, tick + tap = one call, forced / disabled = nothing, new or removed picture clears the tick, one language, 320 / 390 · ' + n + ' checks');
})().catch(e => { console.error('FAIL: ' + e.message); process.exit(1); });
