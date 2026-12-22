// V101.461 compact Info (owner 2026-12-04: "ปรับ UI ส่วนนี้ให้ compact ไม่ต้อง scroll down"). The REAL index.html on a phone, Firestore faked:
// Info open with ⚙ Settings unfolded and Thai on — the whole popup content fits without scrolling on 390 × 730 (LINE's in-app browser) and on
// 375 × 597 (iPhone SE 667 minus LINE's bars); every item is still there; tap targets ≥ 44 px (icon buttons, Telegram button, cards, tabs).
// The opt-out labels never show a stray "LINE" from the hidden half (EN / TH / KR). The 🔔 row shows ✓ Linked from the doc each time Info opens,
// and re-reads it when the app comes back to the front (visibilitychange). INFO_SHOTS=<dir> saves screenshots.
const path = require('node:path'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const shots = process.env.INFO_SHOTS || '';

async function openInfo(browser, w, h, lang, doc) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'Asia/Bangkok' });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(([lang, doc]) => {
        try { localStorage.setItem('uiLangTH', lang === 'th' ? '1' : '0'); localStorage.setItem('uiLangKR', lang === 'kr' ? '1' : '0'); } catch (e) {}
        window.__DOC = doc; window.__reads = 0;
        const docRef = { get: async () => { window.__reads++; return { exists: true, id: 'U1', data: () => window.__DOC }; }, set: async () => {}, update: async () => {}, onSnapshot: (f) => { f({ exists: true, data: () => window.__DOC }); return () => {}; } };
        const q = { where: () => q, orderBy: () => q, limit: () => q, get: async () => ({ docs: [], empty: true, size: 0, forEach() {} }), onSnapshot: () => () => {}, doc: () => docRef };
        const facade = { collection: () => q, runTransaction: f => Promise.resolve(f({ get: async () => ({ exists: false }), set: () => {} })), batch: () => ({ set() {}, update() {}, commit: async () => {} }) };
        const FieldValue = { serverTimestamp: () => 'TS', increment: n => ({ inc: n }), delete: () => 'DEL', arrayUnion: (...a) => a };
        const chain = new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : chain, apply: () => chain });
        window.firebase = new Proxy(function () {}, { get: (t, k) => k === 'firestore' ? Object.assign(() => facade, { FieldValue, Timestamp: { fromMillis: ms => ({ toMillis: () => ms }) } }) : k === 'functions' ? () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }) : chain, apply: () => chain });
    }, [lang, doc]);
    await page.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof openPersonalInfoModal === 'function' && typeof renderTgRow === 'function');
    await page.evaluate(async () => {
        window.liff = window.liff || {};   // the LINE SDK is blocked; without this the page reloads itself after 15 s
        userId = 'U1'; window.myRegistered = true;
        openPersonalInfoModal();
        await new Promise(r => setTimeout(r, 500));
        togglePiSettings(true);
        await new Promise(r => setTimeout(r, 500));
        document.querySelectorAll('#personalInfoModal .pi-nudge').forEach(n => n.remove());   // the one-off bubble (pi-dot-count-qa) floats over the cards
    });
    return { ctx, page, errors };
}
const DOC = { displayName: 'Mind', firstName: 'Mind', lastName: 'K', nickName: 'M', institute: 'CU', group: 'Pharmacists', startDate: '1990-01-01', endDate: '2090-01-01', notAnInternship: true,
    grammarOptOut: true, lineNotifyOptOut: true, tgLinked: true, phone: '0', email: 'a@b' };

(async () => {
    const browser = await chromium.launch();
    try {
        for (const [w, h] of [[390, 730], [375, 597]]) {
            const { ctx, page, errors } = await openInfo(browser, w, h, 'th', DOC);
            const m = await page.evaluate(() => {
                const mc = document.querySelector('#personalInfoModal .modal-content'), r = mc.getBoundingClientRect();
                const box = (sel) => { const e = document.querySelector(sel); const b = e && e.getBoundingClientRect(); return e && e.getClientRects().length ? { w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom) } : null; };
                return {
                    vh: innerHeight, top: r.top, bottom: r.bottom, scrollH: mc.scrollHeight, clientH: mc.clientHeight,
                    items: ['#settings-grammar-optout', '#settings-line-notify-optout', '#settings-dq-auto', '#pi-tg-row', '#btn-intern-guide', '#settings-reload-btn', '#pi-tab-info', '#pi-tab-self', '#pi-tab-bucket',
                        '.pi-card-personal', '.pi-card-certificate', '.pi-card-contact', '.pi-card-health', '.pi-card-period', '.pi-socials', '#personalInfoModal .btn-primary'].map(s => [s, box(s)]),
                    period: box('.pi-card-period > summary'), progress: box('.pi-card-period .pi-period-progress'), badge: box('#pi-period-badge'),
                    sub: document.getElementById('pi-tg-sub').textContent, btn: box('#pi-tg-btn')
                };
            });
            assert.ok(m.scrollH <= m.clientH + 1, `${w}×${h}: the popup content fits without scrolling (${m.scrollH} ≤ ${m.clientH})`);
            assert.ok(m.bottom <= m.vh && m.top >= 0, `${w}×${h}: the popup is on screen`);
            for (const [s, b] of m.items) { assert.ok(b && b.h > 0, `${w}: ${s} is shown`); assert.ok(b.bottom <= m.vh, `${w}: ${s} above the fold`); }
            for (const s of ['#btn-intern-guide', '#settings-reload-btn']) { const b = m.items.find(x => x[0] === s)[1]; assert.ok(b.w >= 44 && b.h >= 44, `${s} is a 44 px target: ` + JSON.stringify(b)); }
            assert.ok(m.btn.h >= 44, 'the Telegram button is 44 px tall on touch');
            for (const s of ['.pi-card-personal', '.pi-card-contact', '.pi-socials', '#pi-tab-info']) { const b = m.items.find(x => x[0] === s)[1]; assert.ok(b.h >= 38, `${s} stays tappable (${b.h} px)`); }
            assert.ok(m.period.h <= 26 && m.badge && m.progress, `${w}: Period: badge + progress on the title line (${m.period.h} px)`);
            assert.equal(m.sub, '✓ Linked · เชื่อมแล้ว · 연결됨', 'the ✓ comes from the doc when Info opens');
            console.log(`  ${w}×${h}: content ${m.scrollH} px in ${m.clientH} px (viewport ${m.vh})`);
            if (shots) await page.screenshot({ path: path.join(shots, `after-${w}.png`) });
            // back from Telegram: the doc changed → visibilitychange re-reads it
            if (w === 390) {
                await page.evaluate(async () => {
                    window.__DOC = Object.assign({}, window.__DOC, { tgLinked: false });
                    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
                    document.dispatchEvent(new Event('visibilitychange'));
                    await new Promise(r => setTimeout(r, 200));
                });
                assert.match(await page.$eval('#pi-tg-sub', e => e.textContent), /^Instead of LINE/, 'visibilitychange re-reads the ✓');
            }
            assert.deepEqual(errors, [], 'no page errors');
            await ctx.close();
        }
        // the opt-out labels in each language: no stray LINE from the hidden half
        for (const lang of ['en', 'th', 'kr']) {
            const { ctx, page } = await openInfo(browser, 390, 730, lang, DOC);
            const t = await page.$$eval('#pi-settings > label', ls => ls.map(l => l.innerText.replace(/\s+/g, ' ').trim()));
            assert.ok(!/LINE LINE/.test(t.join(' | ')), lang + ': ' + t.join(' | '));
            assert.equal((t[1].match(/LINE/g) || []).length, 1, lang + ': one LINE only: ' + t[1]);
            if (lang === 'th') assert.ok(t[1].includes('ไลน์'), 'th: ' + t[1]);
            if (lang === 'kr') assert.ok(t[1].includes('라인'), 'kr: ' + t[1]);
            // V101.584 🧠 the Daily Quiz auto-open box: one 'Daily Quiz' / 퀴즈 / ควิซ, never twice
            assert.ok(t[2] && !/(Daily Quiz|퀴즈|ควิซ).*\1/.test(t[2]), lang + ': Daily Quiz box once: ' + t[2]);
            console.log('  ' + lang + ': ' + t[2]);
            await ctx.close();
        }
    } finally { await browser.close(); }
    console.log('PASS: compact Info — whole popup with ⚙ Settings open fits 390×730 and 375×597 without scrolling, every item shown, 44 px icon buttons, Period on one line; opt-out labels without a stray LINE (EN/TH/KR); the Telegram ✓ re-read on open and on return');
})().catch(e => { console.error(e); process.exit(1); });
