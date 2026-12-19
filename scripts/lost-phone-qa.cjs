// V101.560 — 📍 Find a lost phone sheet (public/lost-phone.js; owner 2026-12-19).
// Proves: the 📍 button sits right after 📌 in Settings with EN · TH · KO label; lost-phone.js loads at V101.560;
// iPhone / iPad (Macintosh + touch) / Android / PC each open on the right steps (PC starts on iPhone); chips switch;
// 4 steps per system from the article (EN bold + Thai under + Korean in data-kr-title); Do it now box; 5 source links;
// green button label and URL; LINE uses liff.openWindow external; 📋 copies the same finder URL; ✕ / Esc / backdrop close;
// no console errors, no network call; fits at 320 / 390 / 768 px. SHOTS=1 writes shots/lost-phone-*.png.
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const JS = fs.readFileSync(path.resolve('public/lost-phone.js'), 'utf8');
const HTML = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const UA = {
    iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
    lineIphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/14.20.0',
    android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36',
    pc: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
};
const LINK = { ios: 'https://www.icloud.com/find', android: 'https://www.google.com/android/find' };
const LABEL = { ios: 'Open icloud.com/find ↗', android: 'Open google.com/android/find ↗' };
const SOURCE_HREFS = [
    'https://support.apple.com/guide/icloud/play-a-sound-on-a-device-mmfc0f19b5/icloud',
    'https://support.apple.com/guide/icloud/use-lost-mode-mmfc0f0165/icloud',
    'https://support.apple.com/guide/icloud/locate-a-device-mmfc0f2442/icloud',
    'https://support.apple.com/en-us/104978',
    'https://support.google.com/android/answer/6160491'
];

(async () => {
    // wiring in index.html
    assert.ok(/<title>[^<]*V101\.560[^<]*<\/title>/.test(HTML), 'title carries V101.560');
    const hi = HTML.indexOf('id="btn-home-tip"'), li = HTML.indexOf('id="btn-lost-phone"');
    assert.ok(hi > 0 && li > hi && li - hi < 1000 && HTML.slice(hi, li).includes('<!-- V101.560'), '📍 sits right after 📌 in Settings');
    const bm = HTML.slice(li, HTML.indexOf('</button>', li) + 9);
    assert.ok(bm.includes('onclick="openLostPhone()"') && bm.includes('title="Find a lost phone · ตามหามือถือหาย · 분실 휴대폰 찾기"') && bm.includes('aria-label="Find a lost phone · ตามหามือถือหาย · 분실 휴대폰 찾기"') && bm.includes('>📍</button>'), '📍 button has EN · TH · KO title and aria-label');
    assert.ok(/<script src="home-tip\.js\?v=V101\.476" defer><\/script>\s*<script src="lost-phone\.js\?v=V101\.560" defer><\/script>/.test(HTML), 'lost-phone.js loads after home-tip.js at V101.560');
    assert.ok(/@media \(pointer: coarse\) \{ #personalInfoModal \.pi-settings-row button \{ width:44px; height:44px; \} \}/.test(HTML), 'Settings icons stay 44 px on a coarse pointer');
    assert.ok(JS.includes('data-kr-title="분실 휴대폰 찾기"') && JS.includes('data-kr-title="잃어버리기 전에 지금 하기"'), 'panel headings carry Korean in data-kr-title');

    const browser = await chromium.launch();
    async function page(ua, w, h, touch) {
        const mac = /Macintosh/.test(ua);
        const ctx = await browser.newContext({ userAgent: ua, viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch && !mac, permissions: ['clipboard-read', 'clipboard-write'] });
        if (mac) await ctx.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }));
        const p = await ctx.newPage();
        const errs = [], extra = [];
        p.on('pageerror', (e) => errs.push(String(e)));
        p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
        await p.route('https://mlpditto.github.io/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:system-ui,sans-serif}button{width:100%;padding:12px;border-radius:10px;border:none;font-weight:600;cursor:pointer;transition:.2s;min-height:48px;display:flex;align-items:center;justify-content:center;gap:5px}</style></head><body></body></html>' }));
        await p.goto('https://mlpditto.github.io/INTERN-PORT/');
        p.on('request', (r) => { if (!/^https:\/\/mlpditto\.github\.io\//.test(r.url())) extra.push(r.url()); });
        await p.addScriptTag({ content: JS });
        return { p, errs, extra, ctx };
    }
    const pressed = (p) => p.$eval('.lp-chip[aria-pressed="true"]', (b) => b.dataset.k);
    const steps = (p) => p.$$eval('#lp-steps li', (ls) => ls.map((li) => ({
        en: li.querySelector('.lp-en').textContent.trim(), th: li.querySelector('small').textContent.trim(),
        ko: li.getAttribute('data-kr-title') || '', title: li.getAttribute('title') || '', bold: li.querySelectorAll('.lp-en b').length
    })));
    const nowBox = (p) => p.$$eval('.lp-now li', (ls) => ls.map((li) => ({ en: li.querySelector('.lp-en').textContent.trim(), th: li.querySelector('small').textContent.trim(), ko: li.getAttribute('data-kr-title') || '' })));
    const openText = (p) => p.$eval('#lp-open', (b) => b.textContent.trim());
    const openState = (p) => p.$eval('#lostPhoneOverlay', (o) => o.classList.contains('open'));
    const fits = (p) => p.evaluate(() => {
        const box = document.querySelector('#lostPhoneOverlay .lp-box'), br = box.getBoundingClientRect();
        const bad = [...document.querySelectorAll('#lostPhoneOverlay .lp-box *')].filter((e) => {
            const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false;
            return r.left < -0.5 || r.right > innerWidth + 0.5 || e.scrollWidth > e.clientWidth + 1;
        }).map((e) => e.id || e.className || e.tagName);
        return { side: document.documentElement.scrollWidth > innerWidth, bad, left: br.left, right: br.right, width: br.width, height: br.height, bottom: br.bottom, vw: innerWidth, vh: innerHeight };
    });
    const shots = process.env.SHOTS === '1';
    if (shots) fs.mkdirSync('shots', { recursive: true });

    // 🍎 iPhone, 320 px: the whole sheet, copy, close paths, chip switch
    let { p, errs, extra, ctx } = await page(UA.iphone, 320, 1100, true);
    await p.evaluate(() => window.openLostPhone()); await p.waitForTimeout(320);
    assert.equal(await openState(p), true, 'sheet opens');
    assert.equal(await pressed(p), 'ios', 'iPhone opens on 🍎');
    let meta = await p.evaluate(() => {
        const o = document.querySelector('#lostPhoneOverlay'), h = o.querySelector('h3'), sub = o.querySelector('.lp-sub'), box = o.querySelector('.lp-box');
        return { role: o.getAttribute('role'), modal: o.getAttribute('aria-modal'), label: o.getAttribute('aria-label'), display: getComputedStyle(o).display,
            head: h.textContent.trim(), headKo: h.getAttribute('data-kr-title'), sub: sub.textContent.trim(), subTitle: sub.getAttribute('title'), subKo: sub.getAttribute('data-kr-title'),
            boxW: box.getBoundingClientRect().width, boxBottom: box.getBoundingClientRect().bottom, bg: getComputedStyle(box).backgroundColor };
    });
    assert.equal(meta.role, 'dialog'); assert.equal(meta.modal, 'true'); assert.equal(meta.label, 'Find a lost phone'); assert.equal(meta.display, 'flex');
    assert.equal(meta.head, '📍 Find a lost phone', 'heading is 📍 Find a lost phone'); assert.ok(/분실/.test(meta.headKo), 'heading has Korean in data-kr-title');
    assert.equal(meta.sub, 'มือถือหาย? สั่งดังได้แม้ปิดเสียง', 'Thai title line under heading');
    assert.equal(meta.subTitle, 'Lost your phone? Make it ring, even on silent', 'English title kept in title');
    assert.ok(/휴대폰 분실/.test(meta.subKo), 'sub line has Korean in data-kr-title');
    assert.equal(meta.bg, 'rgb(255, 255, 255)', 'sheet has a solid card background');
    let st = await steps(p);
    assert.equal(st.length, 4, 'iPhone: 4 steps');
    assert.ok(st[0].en.includes('On another device, go to icloud.com/find.') && st[0].en.includes("lost phone's Apple Account") && st[0].en.includes('Find Devices') && st[0].th.includes('Find Devices'), 'iPhone step 1 = iCloud find + Find Devices');
    assert.ok(st[1].en.includes('Pick the phone and see where it is on the map.') && st[1].th.includes('แผนที่'), 'iPhone step 2 = map');
    assert.ok(st[2].en.includes('Mark As Lost') && st[2].en.includes('Lock Screen') && st[2].en.includes('Apple Pay is paused') && st[2].th.includes('Apple Pay'), 'iPhone step 3 = Mark As Lost');
    assert.ok(st[3].en.includes('Play Sound') && st[3].en.includes('2 minutes') && st[3].en.includes('offline') && st[3].th.includes('2 นาที'), 'iPhone step 4 = Play Sound');
    assert.ok(st.every((s) => s.en && s.th && s.ko && s.title) && st.some((s) => s.bold >= 1), 'each step: EN bold, Thai under, KO in data-kr-title, EN baseline title');
    assert.ok(/다른 기기에서/.test(st[0].ko) && /Play Sound/.test(st[3].ko), 'Korean step text from the draft');
    let now = await nowBox(p);
    assert.equal(now.length, 3, 'Do it now: 3 lines');
    assert.ok(now[0].en.includes('Find My') && now[0].en.includes('Send Last Location') && now[0].th.includes('Send Last Location'), 'Do it now: iPhone Find My + Send Last Location');
    assert.ok(now[1].en.includes('Android: turn on Find Hub.') && now[2].en.includes('Remember your Apple / Google password.'), 'Do it now: Android Find Hub + password');
    assert.ok(now.every((x) => x.th && x.ko), 'Do it now: Thai and Korean present');
    assert.ok(await p.$eval('.lp-now-h', (e) => e.textContent.trim() === '✅ Do it now, before you lose it'), 'Do it now heading');
    assert.ok((await p.textContent('.lp-src')).includes('Sources:') && (await p.textContent('.lp-src')).includes('Apple Support') && (await p.textContent('.lp-src')).includes('Google Android Help'), 'Sources line names both supports');
    const srcs = await p.$$eval('.lp-src a', (as) => as.map((a) => ({ href: a.href, target: a.target, rel: a.rel, title: a.title })));
    assert.deepEqual(srcs.map((a) => a.href), SOURCE_HREFS, '5 source links, exact URLs');
    assert.ok(srcs.every((a) => a.target === '_blank' && /noopener/.test(a.rel) && a.title), 'source links open safely with a title');
    assert.equal(await openText(p), LABEL.ios, 'iPhone green button label');
    assert.ok(/icloud\.com\/find/.test(await p.$eval('#lp-open', (b) => b.getAttribute('data-kr-title'))), 'green button has Korean in data-kr-title');
    assert.equal(await p.$eval('#lp-copy', (b) => b.getAttribute('aria-label')), 'Copy link');
    assert.equal(await p.$eval('#lp-copy', (b) => b.textContent.trim()), '📋');
    let f = await fits(p);
    assert.ok(!f.side && !f.bad.length, '320 px: nothing sideways or cut ' + JSON.stringify(f));
    assert.ok(f.width <= 520.5 && f.bottom <= 1100.5, '320 px: sheet fits its width and viewport ' + JSON.stringify(f));
    if (shots) await p.screenshot({ path: 'shots/lost-phone-320.png' });

    // 📋 copies the finder URL; ✓ feedback
    await p.click('#lp-copy');
    await p.waitForFunction(() => document.querySelector('#lp-copy').textContent.trim() === '✓');
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), LINK.ios, '📋 copies icloud.com/find');
    await p.waitForFunction(() => document.querySelector('#lp-copy').textContent.trim() === '📋', null, { timeout: 3000 });

    // switch to 🤖 Android and back
    await p.click('.lp-chip[data-k="android"]');
    assert.equal(await pressed(p), 'android', 'chip switches to Android');
    st = await steps(p);
    assert.equal(st.length, 4, 'Android: 4 steps');
    assert.ok(st[0].en.includes('google.com/android/find') && st[0].en.includes("lost phone's Google Account") && st[0].th.includes('Google'), 'Android step 1 = Google find');
    assert.ok(st[1].en.includes('last known place'), 'Android step 2 = location');
    assert.ok(st[2].en.includes('Mark as lost') && st[2].en.includes('PIN') && st[2].ko.includes('PIN'), 'Android step 3 = Mark as lost PIN');
    assert.ok(st[3].en.includes('Play sound') && st[3].en.includes('5 minutes') && st[3].en.includes('online') && st[3].th.includes('5 นาที'), 'Android step 4 = Play sound 5 min');
    assert.ok(st.every((s) => s.en && s.th && s.ko && s.title) && st.some((s) => s.bold >= 1), 'Android steps: EN bold, Thai, Korean attrs');
    assert.equal(await openText(p), LABEL.android, 'Android green button label');
    await p.click('#lp-copy');
    await p.waitForFunction(() => document.querySelector('#lp-copy').textContent.trim() === '✓');
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), LINK.android, '📋 copies google.com/android/find');
    await p.click('.lp-chip[data-k="ios"]');
    assert.equal(await pressed(p), 'ios', 'chip switches back to iPhone');

    // close paths
    await p.click('.lp-x'); assert.equal(await openState(p), false, '✕ closes');
    await p.evaluate(() => window.openLostPhone()); await p.waitForTimeout(320); assert.equal(await pressed(p), 'ios', 'reopens on own device'); assert.equal(await openState(p), true);
    await p.keyboard.press('Escape'); assert.equal(await openState(p), false, 'Esc closes');
    await p.evaluate(() => window.openLostPhone()); await p.waitForTimeout(320); await p.mouse.click(5, 5); assert.equal(await openState(p), false, 'backdrop closes');
    assert.deepEqual(errs, [], 'no console / page errors at 320'); assert.deepEqual(extra, [], 'sheet makes no network call');
    await ctx.close();

    // short phone viewport: sheet scrolls inside, never wider than 320
    ({ p, errs, extra, ctx } = await page(UA.iphone, 320, 568, true));
    await p.evaluate(() => window.openLostPhone()); await p.waitForTimeout(320);
    f = await fits(p);
    assert.ok(!f.side && !f.bad.length, '320 x 568: nothing sideways or cut ' + JSON.stringify(f));
    assert.ok(f.bottom <= 568.5 && f.height <= 544.5, '320 x 568: sheet stays inside the viewport and scrolls');
    assert.equal(await p.$eval('.lp-box', (b) => getComputedStyle(b).overflowY), 'auto', 'sheet body scrolls when tall');
    await ctx.close();

    // 390 px screenshot (iPhone)
    ({ p, errs, extra, ctx } = await page(UA.iphone, 390, 900, true));
    await p.evaluate(() => window.openLostPhone()); await p.waitForTimeout(320);
    f = await fits(p);
    assert.ok(!f.side && !f.bad.length, '390 px: nothing sideways or cut ' + JSON.stringify(f));
    assert.equal(await pressed(p), 'ios');
    if (shots) await p.screenshot({ path: 'shots/lost-phone-390.png' });
    await ctx.close();

    // 🍎 iPad (Macintosh + touch), 768 px; also the 768 screenshot
    ({ p, errs, extra, ctx } = await page(UA.ipad, 768, 960, true));
    await p.evaluate(() => window.openLostPhone()); await p.waitForTimeout(320);
    assert.equal(await pressed(p), 'ios', 'iPad (Macintosh + touch) opens on 🍎');
    assert.equal(await (await steps(p)).length, 4);
    f = await fits(p);
    assert.ok(!f.side && !f.bad.length, '768 px: nothing sideways or cut ' + JSON.stringify(f));
    assert.ok(f.width <= 520.5 && f.left >= 0 && f.right <= 768.5, '768 px: centred sheet max 520 px wide');
    if (shots) await p.screenshot({ path: 'shots/lost-phone-768.png' });
    await ctx.close();

    // Android UA opens on 🤖; 💻 PC starts on 🍎 and offers only the two chips
    ({ p, errs, extra, ctx } = await page(UA.android, 390, 844, true));
    await p.evaluate(() => window.openLostPhone()); await p.waitForTimeout(320);
    assert.equal(await pressed(p), 'android', 'Android opens on 🤖');
    assert.equal(await openText(p), LABEL.android, 'Android UA green label');
    assert.ok((await steps(p))[0].en.includes('google.com/android/find'));
    await ctx.close();
    ({ p, errs, extra, ctx } = await page(UA.pc, 1024, 800, false));
    await p.evaluate(() => window.openLostPhone()); await p.waitForTimeout(320);
    assert.equal(await pressed(p), 'ios', 'computer starts on 🍎 iPhone');
    const chips = await p.$$eval('.lp-chip', (bs) => bs.map((b) => [b.dataset.k, b.textContent.trim()]));
    assert.deepEqual(chips, [['ios', '🍎 iPhone'], ['android', '🤖 Android']], 'only the two phone chips');
    assert.deepEqual(errs, [], 'no console / page errors on Android / PC'); assert.deepEqual(extra, [], 'no network call on Android / PC');
    await ctx.close();

    // inside LINE on iPhone: the green button uses liff.openWindow external (no window.open)
    ({ p, errs, extra, ctx } = await page(UA.lineIphone, 390, 844, true));
    await p.evaluate(() => window.openLostPhone()); await p.waitForTimeout(320);
    await p.evaluate(() => {
        window.__opened = []; window.__wins = [];
        window.open = function () { window.__wins.push([...arguments]); return null; };
        window.liff = { isInClient: () => true, openWindow: function (o) { window.__opened.push(o); } };
    });
    await p.click('#lp-open');
    assert.deepEqual(await p.evaluate(() => window.__opened), [{ url: LINK.ios, external: true }], 'LINE iPhone: liff.openWindow external with icloud URL');
    await p.click('.lp-chip[data-k="android"]');
    await p.click('#lp-open');
    assert.deepEqual(await p.evaluate(() => window.__opened), [{ url: LINK.ios, external: true }, { url: LINK.android, external: true }], 'LINE Android: liff.openWindow external with google URL');
    assert.deepEqual(await p.evaluate(() => window.__wins), [], 'LINE does not call window.open');
    f = await fits(p);
    assert.ok(!f.side && !f.bad.length, 'LINE 390 px fits ' + JSON.stringify(f));
    assert.deepEqual(errs, [], 'no console / page errors in LINE'); assert.deepEqual(extra, [], 'no network call in LINE');
    await ctx.close();

    // outside LINE: green button calls window.open with the finder URL
    ({ p, errs, extra, ctx } = await page(UA.iphone, 390, 844, true));
    await p.evaluate(() => window.openLostPhone()); await p.waitForTimeout(320);
    await p.evaluate(() => { window.__wins = []; window.open = function () { window.__wins.push([...arguments]); return null; }; });
    await p.click('#lp-open');
    assert.deepEqual(await p.evaluate(() => window.__wins), [[LINK.ios, '_blank', 'noopener']], 'browser: window.open icloud URL');
    await p.click('.lp-chip[data-k="android"]');
    await p.click('#lp-open');
    assert.deepEqual(await p.evaluate(() => window.__wins), [[LINK.ios, '_blank', 'noopener'], [LINK.android, '_blank', 'noopener']], 'browser: window.open Android URL');
    await ctx.close();

    await browser.close();
    console.log('lost-phone-qa: OK — 📍 after 📌 in Settings, V101.560, EN/TH/KO; iPhone/iPad/Android/PC device; 4+4 steps; Do it now; 5 sources; LINE liff external; 📋 copies finder URL; ✕/Esc/backdrop; 320/390/768 fit; no console errors or network');
})().catch((e) => { console.error(e); process.exit(1); });
