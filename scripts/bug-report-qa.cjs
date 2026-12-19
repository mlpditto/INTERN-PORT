// V101.563 🐞 Report a bug sheet (public/bug-report.js + bug-report-rules.js; owner 2026-12-19, docs/features/bug-report.md B1–B6).
// Proves: 🐞 sits right after 📍 in Settings with EN · TH · KO label, the scripts load at V101.563, History + heatmap + GameKit ❓ are
// wired; the sheet: counter (Send off under 10), the short hint, the page / game chooser prefilled (escape → esc), the folded details
// are exactly what is sent (version, page, language, screen, LINE · iOS, last 5 console errors scrubbed), an image is shrunk to a
// ≤ 1280 px JPEG and a non-image is refused, the text is scrubbed before it leaves (email / phone / token / URL query), every state
// (sent #n, added to #n, received, daily limit, failed + retry with the draft kept in sessionStorage, offline), Thai shown in EN mode,
// History rows from bug_status (Open · Received · Fixed · Closed + Issue link), the 🐞 line under a game's rules only when signed in,
// no network call, fits at 320 / 390 / 768. The callable is a stub — nothing is sent anywhere. SHOTS=1 writes the PR screenshots.
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const RULES = fs.readFileSync(path.resolve('public/bug-report-rules.js'), 'utf8');
const JS = fs.readFileSync(path.resolve('public/bug-report.js'), 'utf8');
const LANG = fs.readFileSync(path.resolve('public/lang-toggle.js'), 'utf8');
const HTML = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const LEAN = fs.readFileSync(path.resolve('public/history-lean.js'), 'utf8');
const KIT = fs.readFileSync(path.resolve('public/game-kit.js'), 'utf8');
const UA_LINE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/14.20.0';
const UA_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36';
const SHOT_DIR = 'docs/features/img';

(async () => {
    // ── wiring in the page ──
    const li = HTML.indexOf('id="btn-lost-phone"'), bi = HTML.indexOf('id="btn-bug"');
    assert.ok(li > 0 && bi > li && bi - li < 700 && HTML.slice(li, bi).includes('<!-- V101.563'), '🐞 sits right after 📍 in Settings');
    const bm = HTML.slice(bi, HTML.indexOf('</button>', bi) + 9);
    assert.ok(bm.includes(`onclick="openBugReport('settings')"`) && bm.includes('title="Report a bug · แจ้งปัญหา · 버그 신고"') && bm.includes('aria-label="Report a bug · แจ้งปัญหา · 버그 신고"') && bm.includes('>🐞</button>'), '🐞 has EN · TH · KO title and aria-label');
    assert.ok(/<script src="bug-report-rules\.js\?v=V101\.563"><\/script><script src="bug-report\.js\?v=V101\.563"><\/script>/.test(HTML), 'the rules load before the sheet, at V101.563');
    assert.ok(/<title>[^<]*V101\.(\d+)/.exec(HTML)[1] >= 563, 'title V101.563 or later');
    assert.ok(HTML.includes("window.bugReport ? bugReport.historyItems() : []"), 'History takes the 🐞 rows');
    assert.ok(HTML.includes('if (window.bugReport) bugReport.onUserDoc();'), 'the bug_status listener arms with the users doc');
    assert.ok(HTML.includes("it.submissionType === 'bug')) return;"), 'a bug report never lights a Schedule day');
    assert.ok(LEAN.includes("bug: { e: '🐞', n: 'Bug' }") && LEAN.includes("'message', 'bug']") && LEAN.includes('bugReport.pillHtml(s)') && LEAN.includes('bugReport.detailHtml(s)'), 'history-lean knows the 🐞 type');
    assert.ok(KIT.includes("bugReport.tourButton(spec.game || P, LANGS ? (isTh() ? 'th' : 'en') : null)") && (KIT.match(/\+ bugBtn\(\) \+ '<\/div>'/g) || []).length === 2, 'both GameKit ❓ layouts end with the 🐞 line');

    const browser = await chromium.launch();
    async function page(ua, w, h, opts) {
        opts = opts || {};
        const ctx = await browser.newContext({ userAgent: ua, viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
        const p = await ctx.newPage();
        const errs = [], extra = [];
        p.on('pageerror', (e) => errs.push(String(e)));
        await p.route('https://mlpditto.github.io/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Internship Portfolio (V101.563)</title><style>body{font-family:system-ui,sans-serif;margin:0}button{width:100%;padding:12px;border-radius:10px;border:none;font-weight:600;cursor:pointer;min-height:48px;display:flex;align-items:center;justify-content:center;gap:5px}</style></head><body><div id="unified-timeline"></div></body></html>' }));
        await p.goto('https://mlpditto.github.io/INTERN-PORT/');
        p.on('request', (r) => { if (!/^https:\/\/mlpditto\.github\.io\//.test(r.url()) && !/^(data|blob):/.test(r.url())) extra.push(r.url()); });
        await p.evaluate((signedIn) => {
            window.__calls = []; window.__reply = () => ({ data: { id: 'x1', issue: 1234, dup: false, held: false, dryRun: false } });
            window.firebase = { auth: () => ({ currentUser: signedIn ? { uid: 'test-intern' } : null }), functions: () => ({ httpsCallable: (name) => async (data) => { window.__calls.push({ name, data }); return window.__reply(data); } }) };
        }, opts.signedIn !== false);
        if (opts.lang) await p.addScriptTag({ content: LANG });
        await p.addScriptTag({ content: RULES });
        await p.addScriptTag({ content: JS });
        return { p, errs, extra, ctx };
    }
    const fits = (p) => p.evaluate(() => {
        const box = document.querySelector('#bugOverlay .bg-box'), br = box.getBoundingClientRect();
        const bad = [...box.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; return r.left < br.left - 0.5 || r.right > br.right + 0.5 || (e.tagName !== 'TEXTAREA' && e.tagName !== 'SELECT' && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'auto'); }).map((e) => e.id || e.className || e.tagName);
        const small = [...box.querySelectorAll('button:not([hidden]), select, summary')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height < 43.5; }).map((e) => e.id || e.className);
        return { side: document.documentElement.scrollWidth > innerWidth, bad, small, top: br.top, bottom: br.bottom, vh: innerHeight, w: br.width };
    });
    const shots = process.env.SHOTS === '1';
    if (shots) fs.mkdirSync(SHOT_DIR, { recursive: true });
    const shot = async (p, name) => { if (shots) await p.screenshot({ path: path.join(SHOT_DIR, 'bug-report-' + name + '.png') }); };

    // ── 390 px, LINE on iPhone, from Sealed Bid's ❓ ──
    let { p, errs, extra, ctx } = await page(UA_LINE, 390, 844);
    await p.evaluate(() => { console.error('TypeError: x is undefined at https://www.mlp-int.work/sealed.js?v=V101.563#L3 mail a.b@example.com tok eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0NTY3'); });
    await p.evaluate(() => window.openBugReport('game:sb')); await p.waitForTimeout(300);
    let m = await p.evaluate(() => {
        const o = document.querySelector('#bugOverlay'), s = document.querySelector('#bg-send');
        return { open: o.classList.contains('open'), role: o.getAttribute('role'), modal: o.getAttribute('aria-modal'), cls: o.className, head: o.querySelector('h3').childNodes[0].textContent.trim(), headKo: o.querySelector('h3').getAttribute('data-kr-title'),
            page: document.querySelector('#bg-page').value, send: s.disabled, sendText: s.childNodes[0].textContent, count: document.querySelector('#bg-count').textContent,
            ver: document.querySelector('#bg-m-ver').textContent, mpage: document.querySelector('#bg-m-page').textContent, lang: document.querySelector('#bg-m-lang').textContent,
            screen: document.querySelector('#bg-m-screen').textContent, ua: document.querySelector('#bg-m-ua').textContent, errs: [...document.querySelectorAll('#bg-m-errs li')].map((l) => l.textContent) };
    });
    assert.deepEqual([m.open, m.role, m.modal, m.cls], [true, "dialog", "true", "lang-no-toggle open"], "a dialog that lang-toggle leaves alone");
    assert.equal(m.head, '🐞 Report a bug'); assert.equal(m.headKo, '버그 신고');
    assert.equal(m.page, 'game:sb', 'the chooser starts on the game it was opened from');
    assert.equal(m.send, true, 'Send is off with no text'); assert.equal(m.sendText, 'Send'); assert.equal(m.count, '0 / 10 min');
    assert.deepEqual([m.ver, m.mpage, m.lang, m.screen, m.ua], ['V101.563', '💰 Sealed Bid', 'English', '390×844 @3x', 'LINE 14.20 · iOS 18'], 'the folded details');
    assert.equal(m.errs.length, 1, 'the console error is kept for the team');
    ['?v=', '#L3', 'a.b@example.com', 'eyJ'].forEach((x) => assert.ok(!m.errs[0].includes(x), 'the kept error is scrubbed of ' + x + ': ' + m.errs[0]));
    await shot(p, '390-empty');

    // the counter, the short hint on leaving the box, then enough text
    await p.fill('#bg-text', 'froze'); await p.click('#bg-steps');
    m = await p.evaluate(() => ({ count: document.querySelector('#bg-count').textContent, send: document.querySelector('#bg-send').disabled, short: !!document.querySelector('#bg-short'), inv: document.querySelector('#bg-text').getAttribute('aria-invalid') }));
    assert.deepEqual(m, { count: '5 / 10 min', send: true, short: true, inv: 'true' }, 'under 10: Send off, the hint shows on leaving the box');
    await shot(p, '390-short');
    await p.fill('#bg-text', 'Sealed froze at round 3 — mail me at nurse.a@example.com or 081-234-5678, see https://www.mlp-int.work/?uid=abc');
    await p.fill('#bg-steps', 'Tapped 👀 Watch bots then Next');
    m = await p.evaluate(() => ({ count: document.querySelector('#bg-count').textContent, met: document.querySelector('#bg-count').classList.contains('met'), send: document.querySelector('#bg-send').disabled, short: !!document.querySelector('#bg-short') }));
    assert.equal(m.met, true); assert.equal(m.send, false, 'Send on at 10+'); assert.equal(m.short, false, 'the hint goes away'); assert.match(m.count, /^\d+ \/ 1000$/);

    // an image: a 2400×1200 PNG → ≤ 1280 px JPEG; a text file → refused
    await p.evaluate(async () => {
        const c = document.createElement('canvas'); c.width = 2400; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#3549b8'; x.fillRect(0, 0, 2400, 1200); x.fillStyle = '#fff'; x.font = '200px sans-serif'; x.fillText('Sealed', 200, 700);
        const b = await new Promise((ok) => c.toBlob(ok, 'image/png'));
        const dt = new DataTransfer(); dt.items.add(new File([b], 'IMG_0042.png', { type: 'image/png' }));
        const inp = document.querySelector('#bg-file'); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await p.waitForSelector('#bg-img');
    m = await p.evaluate(async () => {
        const S = bugReport._state(), im = new Image(); im.src = 'data:image/jpeg;base64,' + S.img; await im.decode();
        return { jpeg: S.img.slice(0, 4), w: im.naturalWidth, h: im.naturalHeight, name: S.imgName, kb: Math.round(S.img.length * 0.75 / 1024) };
    });
    assert.equal(m.jpeg, '/9j/', 'sent as JPEG'); assert.deepEqual([m.w, m.h], [1280, 640], 'shrunk to 1280 px on the long side'); assert.equal(m.name, 'IMG_0042.png'); assert.ok(m.kb < 1400, 'small enough for the callable');
    await shot(p, '390-filled');
    await p.evaluate(() => document.querySelector('#bg-details').open = true);
    await shot(p, '390-details');
    await p.evaluate(() => document.querySelector('#bg-details').open = false);

    // send → the payload is scrubbed and equals the details; the sheet says Sent · #1234
    await p.click('#bg-send'); await p.waitForSelector('#bg-done-h');
    m = await p.evaluate(() => ({ calls: window.__calls, h: document.querySelector('#bg-done-h').textContent, back: !!document.querySelector('#bg-back'), hist: !!document.querySelector('#bg-history'), draft: sessionStorage.getItem('bugDraft'), focus: document.activeElement && document.activeElement.id }));
    assert.equal(m.calls.length, 1); assert.equal(m.calls[0].name, 'reportBug');
    const d = m.calls[0].data;
    ['nurse.a@example.com', '081-234-5678', '?uid'].forEach((x) => assert.ok(!d.text.includes(x), 'scrubbed before sending: ' + x));
    assert.ok(d.text.includes('[email]') && d.text.includes('[phone]'));
    assert.equal(d.page, 'game:sb'); assert.equal(d.steps, 'Tapped 👀 Watch bots then Next');
    assert.deepEqual([d.meta.ver, d.meta.lang, d.meta.screen, d.meta.ua, d.meta.errors.length], ['V101.563', 'en', '390×844 @3x', 'LINE 14.20 · iOS 18', 1], 'what is sent = what the details showed');
    assert.ok(d.image.startsWith('/9j/'));
    assert.equal(m.h, 'Sent · #1234'); assert.equal(m.back, true, 'from a game: Back to the game'); assert.equal(m.hist, false); assert.equal(m.draft, null); assert.equal(m.focus, 'bg-done-h', 'focus moves to the result');
    await shot(p, '390-sent');

    // duplicate → Added to #1234; held / dry run → Received
    for (const [reply, want] of [[{ id: 'x2', issue: 1234, dup: true }, 'Added to #1234'], [{ id: 'x3', issue: null, dup: false, held: true }, 'Received'], [{ id: 'x4', issue: null, dryRun: true }, 'Received']]) {
        await p.evaluate((r) => { window.__reply = () => ({ data: r }); window.openBugReport('settings'); }, reply);
        await p.fill('#bg-text', 'The shop page shows an empty list'); await p.click('#bg-send'); await p.waitForSelector('#bg-done-h');
        assert.equal(await p.textContent('#bg-done-h'), want);
        assert.equal(await p.$('#bg-history') !== null, true, 'from Settings: View in History');
        if (reply.dup) await shot(p, '390-added');
    }

    // failed → note + ↻ Retry, the draft is kept and comes back when the sheet opens again
    await p.evaluate(() => { window.__reply = () => { const e = new Error('internal'); e.code = 'functions/internal'; throw e; }; window.openBugReport('settings'); });
    await p.fill('#bg-text', 'History does not load after the update'); await p.fill('#bg-steps', 'Opened Work then History'); await p.click('#bg-send');
    await p.waitForSelector('.bg-note');
    m = await p.evaluate(() => ({ note: document.querySelector('.bg-note b').textContent, btn: document.querySelector('#bg-send').childNodes[0].textContent, dis: document.querySelector('#bg-send').disabled, draft: JSON.parse(sessionStorage.getItem('bugDraft')), text: document.querySelector('#bg-text').value }));
    assert.equal(m.note, 'Couldn’t send. Your draft is still here.'); assert.equal(m.btn, '↻ Retry'); assert.equal(m.dis, false);
    assert.deepEqual(m.draft, { text: 'History does not load after the update', steps: 'Opened Work then History', page: 'settings' }); assert.equal(m.text, 'History does not load after the update');
    await shot(p, '390-failed');
    await p.evaluate(() => { window.closeBugReport(); window.openBugReport(); });
    assert.equal(await p.inputValue('#bg-text'), 'History does not load after the update', 'the draft comes back');
    await p.evaluate(() => { window.__reply = () => ({ data: { id: 'x5', issue: 77 } }); });
    await p.click('#bg-send'); await p.waitForSelector('#bg-done-h');
    assert.equal(await p.textContent('#bg-done-h'), 'Sent · #77'); assert.equal(await p.evaluate(() => sessionStorage.getItem('bugDraft')), null, 'sent → the draft is gone');

    // the daily limit
    await p.evaluate(() => { window.__reply = () => { const e = new Error('3 reports a day'); e.code = 'functions/resource-exhausted'; e.details = { code: 'limit' }; throw e; }; window.openBugReport('hub'); });
    await p.fill('#bg-text', 'A fourth report on the same day'); await p.click('#bg-send'); await p.waitForSelector('.bg-note');
    m = await p.evaluate(() => ({ note: document.querySelector('.bg-note b').textContent, btn: document.querySelector('#bg-send').childNodes[0].textContent, dis: document.querySelector('#bg-send').disabled }));
    assert.deepEqual(m, { note: 'You’ve sent 3 reports today.', btn: 'Daily limit reached', dis: true });
    await shot(p, '390-limit');
    await p.evaluate(() => { window.closeBugReport(); window.openBugReport('hub'); });
    assert.equal(await p.evaluate(() => document.querySelector('#bg-send').disabled), true, 'the limit stays for the day when the sheet opens again');

    // offline
    await p.evaluate(() => { window.closeBugReport(); });
    await ctx.close();
    ({ p, errs, extra, ctx } = await page(UA_ANDROID, 390, 844));
    await p.evaluate(() => window.openBugReport('game:escape'));
    assert.equal(await p.inputValue('#bg-page'), 'game:esc', 'GameKit escape → the GameLock key esc');
    assert.equal(await p.textContent('#bg-m-ua'), 'Chrome 130 · Android 14');
    await ctx.setOffline(true);
    await p.fill('#bg-text', 'The rooms list never loads'); await p.click('#bg-send'); await p.waitForSelector('.bg-note');
    assert.equal(await p.textContent('.bg-note b'), 'You’re offline. Reconnect and retry.'); assert.equal(await p.evaluate(() => window.__calls.length), 0, 'offline: nothing is called');
    await ctx.setOffline(false);
    // a file that is not an image
    await p.evaluate(() => { const dt = new DataTransfer(); dt.items.add(new File(['hello'], 'notes.txt', { type: 'text/plain' })); const inp = document.querySelector('#bg-file'); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); });
    await p.waitForSelector('.bg-err');
    assert.match(await p.textContent('.bg-err b'), /^Couldn’t open that image/); assert.equal(await p.evaluate(() => bugReport._state().img), null);

    // History rows from bug_status
    await p.evaluate(() => {
        const docs = [{ id: 'a', authUid: 'test-intern', page: 'game:sb', issue: 1234, dup: false, status: 'closed', fixed: true, createdAtMs: 1766100000000, closedAtMs: 1766200000000 },
            { id: 'b', authUid: 'test-intern', page: 'shop', issue: 1240, dup: true, status: 'open', fixed: false, createdAtMs: 1766110000000 },
            { id: 'c', authUid: 'test-intern', page: 'quiz', issue: null, dup: false, status: 'held', fixed: false, createdAtMs: 1766120000000 },
            { id: 'd', authUid: 'test-intern', page: 'hub', issue: 1250, dup: false, status: 'closed', fixed: false, createdAtMs: 1766130000000, closedAtMs: 1766140000000 }];
        window.__q = null;
        window.db = { collection: (c) => ({ where: (f, op, v) => { window.__q = [c, f, op, v]; return { onSnapshot: (cb) => { cb({ docs: docs.map((x) => ({ id: x.id, data: () => x })) }); return () => { }; } }; } }) };
        window.bugReport.onUserDoc();
    });
    await p.waitForTimeout(1700);
    m = await p.evaluate(() => ({ q: window.__q, items: bugReport.historyItems().map((s) => [s.id, s.submissionType, s.title, s.status, s.score, s.noDelete, bugReport.pillHtml(s).replace(/<[^>]+>/g, '')]), detail: bugReport.detailHtml(bugReport.historyItems()[0]) }));
    assert.deepEqual(m.q, ['bug_status', 'authUid', '==', 'test-intern'], 'reads only my own status docs');
    assert.deepEqual(m.items, [
        ['bug_a', 'bug', 'Bug #1234 · Sealed Bid', 'fixed', 0, true, '✓ Fixed'],
        ['bug_b', 'bug', 'Bug #1240 · Shop', 'open', 0, true, 'Open'],
        ['bug_c', 'bug', 'Bug report · Quiz', 'received', 0, true, 'Received'],
        ['bug_d', 'bug', 'Bug #1250 · Home', 'closed', 0, true, 'Closed']], 'History rows: never pending, never scored');
    assert.ok(m.detail.includes('href="https://github.com/mlpditto/INTERN-PORT/issues/1234"') && m.detail.includes('💰 Sealed Bid'), 'detail: the game + the public Issue link');
    assert.deepEqual(errs, [], 'no page errors'); assert.deepEqual(extra, [], 'no network call');
    await ctx.close();

    // the 🐞 line under a game's rules: signed in only
    ({ p, errs, extra, ctx } = await page(UA_LINE, 390, 844, { signedIn: false }));
    assert.equal(await p.evaluate(() => bugReport.tourButton('sb')), '', 'logged out: no 🐞');
    await ctx.close();
    ({ p, errs, extra, ctx } = await page(UA_LINE, 390, 844));
    m = await p.evaluate(() => bugReport.tourButton('fume'));
    assert.ok(m.includes(`onclick="openBugReport('game:fume')"`) && m.includes('aria-label="Report a bug · แจ้งปัญหา · 버그 신고"') && m.includes('class="lang-no-toggle"'), 'signed in: 🐞 Report a bug with the game key');
    assert.equal(await p.evaluate(() => bugReport.tourButton('grid', 'en')), `<button type="button" class="bug-tour-btn" onclick="openBugReport('game:grid')" aria-label="Report a bug">🐞 Report a bug</button>`, 'a one-language ❓ page (EN): English only');
    assert.equal(await p.evaluate(() => bugReport.tourButton('grid', 'th')), `<button type="button" class="bug-tour-btn" onclick="openBugReport('game:grid')" aria-label="แจ้งปัญหา">🐞 แจ้งปัญหา</button>`, 'a one-language ❓ page (TH): Thai only');
    await ctx.close();

    // Thai always shown in EN mode (lang-toggle loaded, body has no lang-th-on)
    ({ p, errs, extra, ctx } = await page(UA_LINE, 390, 844, { lang: true }));
    await p.evaluate(() => window.openBugReport('settings')); await p.waitForTimeout(300);
    m = await p.evaluate(() => ({ thOn: document.body.classList.contains('lang-th-on'), wrapped: document.querySelectorAll('#bugOverlay .lang-th').length,
        hidden: [...document.querySelectorAll('#bugOverlay .th')].filter((e) => !e.getClientRects().length || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden').map((e) => e.textContent).slice(0, 3),
        n: document.querySelectorAll('#bugOverlay .th').length }));
    assert.equal(m.thOn, false, 'EN mode'); assert.equal(m.wrapped, 0, 'lang-toggle wraps nothing in the sheet'); assert.ok(m.n >= 8, 'Thai lines present (' + m.n + ')'); assert.deepEqual(m.hidden, [], 'every Thai line is visible in EN mode');
    await shot(p, '390-th');
    await ctx.close();

    // fits at 320 / 390 / 768, 44 px targets
    for (const [w, h] of [[320, 640], [390, 844], [768, 1024]]) {
        ({ p, errs, extra, ctx } = await page(UA_LINE, w, h));
        await p.evaluate(() => window.openBugReport('game:sb')); await p.waitForTimeout(300);
        await p.fill('#bg-text', 'Sealed froze at round 3 and the timer stopped');
        const f = await fits(p);
        assert.equal(f.side, false, w + ': no sideways scroll'); assert.deepEqual(f.bad, [], w + ': nothing spills out'); assert.deepEqual(f.small, [], w + ': every control ≥ 44 px');
        assert.ok(f.top >= 0 && f.bottom <= f.vh + 0.5, w + ': the sheet stays on screen');
        if (w === 768) assert.ok(f.w <= 520 && f.bottom < f.vh - 10, '768: a centred card');
        assert.ok(await p.isVisible('#bg-send'), w + ': Send is on screen without scrolling (the footer stays)');
        await shot(p, String(w));
        assert.deepEqual(errs, [], w + ': no page errors'); assert.deepEqual(extra, [], w + ': no network call');
        await ctx.close();
    }
    await browser.close();
    console.log('bug-report-qa: OK — 🐞 after 📍 (EN · TH · KO), scripts V101.563, History / heatmap / GameKit wired; counter + short hint; page chooser (escape → esc); details = payload (LINE · iOS, errors scrubbed); image → 1280 px JPEG, non-image refused; scrubbed before sending; sent #n · added to #n · received · limit · failed + retry + draft · offline; Thai visible in EN mode; History rows (Fixed / Open / Received / Closed); 🐞 under rules only signed in; no network; 320 / 390 / 768 fit');
})().catch((e) => { console.error(e); process.exit(1); });
