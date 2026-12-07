// V101.476 — 📌 Add to Home Screen guide (public/home-tip.js; owner 2026-12-06 "ตัวสอนสร้าง bookmark … User ส่วนมากมี iPad iPhone").
// Proves: the 📌 button sits next to 📖 in Settings and loads home-tip.js; iPhone, iPad (iPadOS = "Macintosh" + touch), Android and PC each open on
// their own steps; inside LINE step 0 "Open in Safari" calls liff.openWindow({ external: true }) with the plain app address; the chips switch
// device; 📋 copies the link; ✕ / backdrop / Esc close; nothing sideways at 320 px. SHOTS=1 writes shots/home-tip-*.png.
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const JS = fs.readFileSync(path.resolve('public/home-tip.js'), 'utf8');
const HTML = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const UA = {
    iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
    lineIphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/14.20.0',
    android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36',
    pc: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
};

(async () => {
    // wiring in index.html
    assert.ok(/id="btn-intern-guide"[^\n]*\n[^\n]*\n\s*<button type="button" id="btn-home-tip" onclick="openHomeTip\(\)"/.test(HTML), '📌 sits right after 📖 in Settings');
    assert.ok(HTML.includes('<script src="home-tip.js?v=V101.476" defer></script>'), 'home-tip.js is loaded');

    const browser = await chromium.launch();
    async function page(ua, w, touch, liff) {
        const ctx = await browser.newContext({ userAgent: ua, viewport: { width: w, height: 640 }, hasTouch: !!touch, isMobile: !!touch && !/Macintosh/.test(ua), permissions: ['clipboard-read', 'clipboard-write'] });
        if (/Macintosh/.test(ua)) await ctx.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }));
        const p = await ctx.newPage();
        await p.route('https://mlpditto.github.io/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body></body></html>' }));
        await p.goto('https://mlpditto.github.io/INTERN-PORT/?page=x#y');   // the link box drops ?query and #hash
        if (liff) await p.evaluate(() => { window.__opened = []; window.liff = { isInClient: () => true, openWindow: (o) => window.__opened.push(o) }; });
        await p.addScriptTag({ content: JS });
        await p.evaluate(() => window.openHomeTip());
        return p;
    }
    const pressed = (p) => p.$eval('.ht-chip[aria-pressed="true"]', (b) => b.dataset.k);
    const steps = (p) => p.$$eval('#ht-steps li', (l) => l.map((x) => x.textContent));
    const fits = (p) => p.evaluate(() => ({ side: document.documentElement.scrollWidth > innerWidth, cut: [...document.querySelectorAll('#homeTipOverlay button, #homeTipOverlay li')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className || e.id || e.textContent.slice(0, 20)) }));
    const shots = process.env.SHOTS === '1';
    if (shots) fs.mkdirSync('shots', { recursive: true });

    // 🍎 iPhone Safari, 320 px
    let p = await page(UA.iphone, 320, true);
    assert.equal(await pressed(p), 'ios', 'iPhone opens on 🍎');
    let s = await steps(p);
    assert.equal(s.length, 4); assert.ok(/Safari/.test(s[0]) && /Share/.test(s[1]) && /Add to Home Screen/.test(s[2]) && /เพิ่มไปยังหน้าจอโฮม/.test(s[2]), 'iOS steps: Safari → Share → Add to Home Screen');
    assert.ok(/Add Bookmark/.test(await p.textContent('.ht-alt')), 'iOS: the bookmark alternative');
    assert.equal(!!(await p.$('#ht-inline')), false, 'no LINE box in Safari');
    assert.equal(await p.inputValue('#ht-link'), 'https://mlpditto.github.io/INTERN-PORT/', 'the link box holds the app address');
    let f = await fits(p); assert.ok(!f.side && !f.cut.length, '320 px: nothing sideways or cut ' + JSON.stringify(f));
    if (shots) await p.screenshot({ path: 'shots/home-tip-iphone-320.png' });
    await p.click('#ht-copy');
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), 'https://mlpditto.github.io/INTERN-PORT/', '📋 copies the link');
    assert.ok(/Copied/.test(await p.textContent('#ht-copy')));
    await p.click('.ht-chip[data-k="android"]');
    assert.equal(await pressed(p), 'android'); assert.ok(/⋮/.test((await steps(p))[1]), 'chip switches to the Android steps');
    await p.click('.ht-x'); assert.equal(await p.$eval('#homeTipOverlay', (o) => o.classList.contains('open')), false, '✕ closes');
    await p.evaluate(() => window.openHomeTip()); assert.equal(await pressed(p), 'ios', 'reopens on the own device');
    await p.keyboard.press('Escape'); assert.equal(await p.$eval('#homeTipOverlay', (o) => o.classList.contains('open')), false, 'Esc closes');
    await p.evaluate(() => window.openHomeTip()); await p.mouse.click(5, 5); assert.equal(await p.$eval('#homeTipOverlay', (o) => o.classList.contains('open')), false, 'backdrop closes');
    await p.context().close();

    // 🍎 iPad (iPadOS says Macintosh + touch)
    p = await page(UA.ipad, 768, true);
    assert.equal(await pressed(p), 'ios', 'iPad (Macintosh + touch) opens on 🍎');
    if (shots) await p.screenshot({ path: 'shots/home-tip-ipad.png' });
    await p.context().close();

    // inside LINE on iPhone: step 0 opens Safari through LIFF
    p = await page(UA.lineIphone, 390, true, true);
    assert.ok(/Safari/.test(await p.textContent('#ht-inline')), 'LINE: open in Safari first');
    f = await fits(p); assert.ok(!f.side && !f.cut.length, 'LINE box at 390 px fits ' + JSON.stringify(f));
    if (shots) await p.screenshot({ path: 'shots/home-tip-line-iphone.png' });
    await p.click('#ht-open');
    assert.deepEqual(await p.evaluate(() => window.__opened), [{ url: 'https://mlpditto.github.io/INTERN-PORT/', external: true }], 'LINE: liff.openWindow external with the plain address');
    await p.context().close();
    p = await page(UA.lineIphone, 320, true, true);
    f = await fits(p); assert.ok(!f.side && !f.cut.length, 'LINE box at 320 px fits ' + JSON.stringify(f));
    await p.context().close();

    // 🤖 Android · 💻 PC
    p = await page(UA.android, 360, true);
    assert.equal(await pressed(p), 'android', 'Android opens on 🤖');
    if (shots) await p.screenshot({ path: 'shots/home-tip-android.png' });
    await p.context().close();
    p = await page(UA.pc, 1024, false);
    assert.equal(await pressed(p), 'pc', 'PC opens on 💻'); assert.ok(/Ctrl \+ D/.test((await steps(p))[0]));
    assert.equal(!!(await p.$('.ht-alt')), false, 'PC: no alternative line');
    await p.context().close();

    await browser.close();
    console.log('home-tip-qa: OK — 📌 next to 📖; iPhone / iPad (Macintosh + touch) / Android / PC open on their own steps; LINE → Open in Safari via liff.openWindow external; chips switch; 📋 copies; ✕ / Esc / backdrop close; 320 px fits');
})().catch((e) => { console.error(e); process.exit(1); });
