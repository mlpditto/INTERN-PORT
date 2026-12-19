// V101.560 — 📍 Find a lost phone sheet (public/lost-phone.js; owner 2026-12-19). V101.561 — Thai always shown (.lang-no-toggle) in EN mode.
// Proves: the 📍 button sits right after 📌 in Settings with EN · TH · KO label; lost-phone.js loads at V101.561;
// iPhone / iPad (Macintosh + touch) / Android / PC each open on the right steps (PC starts on iPhone); chips switch;
// 4 steps per system from the article draft v3, matched line for line (EN bold + Thai under + Korean in data-kr-title); Do it now box; 5 source links (4th label "Find My (lost device)");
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

const SOURCE_TITLES = [
    'Apple — Play a sound on a device (iCloud.com)',
    'Apple — Use Lost Mode (iCloud.com)',
    'Apple — Locate a device (iCloud.com)',
    'Apple — Use Find My to locate your lost Apple device or AirTag',
    'Google — Find, secure, or erase a lost Android device'
];
const SOURCE_LABELS = ['Apple Support', 'Lost Mode', 'Locate a device', 'Find My (lost device)', 'Google Android Help'];
const SOURCE_LINE = 'Sources: Apple Support (Play a sound · Lost Mode · Locate a device · Find My (lost device)) · Google Android Help';
// Draft v3 (owner-approved 19 Dec 2026), every line of the sheet in EN / TH / KO.
const V3_STEPS = {
    ios: [
        {
            en: "On another device, go to icloud.com/find. Sign in with the lost phone's Apple Account. Tap Find Devices to skip the 2-step code.",
            th: 'ใช้เครื่องอื่นเข้า icloud.com/find ล็อกอิน Apple Account เครื่องที่หาย กด Find Devices เพื่อข้ามรหัส 2 ชั้น',
            ko: '다른 기기에서 icloud.com/find 접속. 분실한 폰의 Apple 계정으로 로그인. Find Devices를 누르면 2단계 인증 코드를 건너뛸 수 있음'
        },
        {
            en: 'Pick the phone and see where it is on the map.',
            th: 'เลือกเครื่อง ดูพิกัดบนแผนที่',
            ko: '기기를 골라 지도에서 위치 확인'
        },
        {
            en: 'Tap Mark As Lost. It locks with the passcode. Your message and number show on the Lock Screen. Apple Pay is paused.',
            th: 'กด Mark As Lost เครื่องล็อกด้วยรหัสผ่าน ข้อความ + เบอร์ขึ้นบนจอล็อก Apple Pay หยุดใช้ชั่วคราว',
            ko: 'Mark As Lost 누르기. 암호로 잠기고, 메시지와 전화번호가 잠금 화면에 표시. Apple Pay 사용 일시 중지'
        },
        {
            en: 'When you are close, tap Play Sound. It rings for about 2 minutes, even on silent. If the phone is offline, it rings when it reconnects.',
            th: 'พออยู่ใกล้เครื่อง กด Play Sound ดังราว 2 นาที แม้ปิดเสียงไว้ ถ้าออฟไลน์ จะดังเมื่อกลับมาต่อเน็ต',
            ko: '가까이 가면 Play Sound 누르기. 무음이어도 약 2분간 울림. 오프라인이면 다시 연결될 때 울림'
        }
    ],
    android: [
        {
            en: "Go to google.com/android/find. Sign in with the lost phone's Google Account.",
            th: 'เข้า google.com/android/find ล็อกอินบัญชี Google ของเครื่องที่หาย',
            ko: 'google.com/android/find 접속. 분실한 폰의 Google 계정으로 로그인'
        },
        {
            en: 'See where it is (or its last known place).',
            th: 'ดูพิกัด (หรือตำแหน่งล่าสุด)',
            ko: '위치(또는 마지막 위치) 확인'
        },
        {
            en: 'Tap Mark as lost. It locks with your PIN.',
            th: 'กด Mark as lost เครื่องจะล็อกด้วย PIN',
            ko: 'Mark as lost 누르기 — PIN으로 잠김'
        },
        {
            en: 'Tap Play sound. It rings at full volume for 5 minutes, even on silent. The phone must be on and online.',
            th: 'กด Play sound ดังเต็มที่ 5 นาที แม้ตั้งเงียบหรือสั่น เครื่องต้องเปิดอยู่และต่อเน็ต',
            ko: 'Play sound 누르기. 무음·진동 모드여도 5분간 최대 음량으로 울림. 폰이 켜져 있고 인터넷에 연결돼야 함'
        }
    ]
};
const V3_NOW = [
    { en: 'iPhone: turn on Find My and Send Last Location.', th: 'iPhone: เปิด Find My + Send Last Location', ko: 'iPhone: 나의 찾기와 Send Last Location 켜기' },
    { en: 'Android: check that Find Hub is on.', th: 'Android: เช็กว่าเปิด Find Hub ไว้', ko: 'Android: Find Hub가 켜져 있는지 확인' },
    { en: 'Remember your Apple / Google password.', th: 'จำรหัสผ่าน Apple / Google ให้ได้', ko: 'Apple / Google 비밀번호 기억해 두기' }
];

(async () => {
    // wiring in index.html
    const tv = +((/<title>[^<]*V101\.(\d+)[^<]*<\/title>/.exec(HTML) || [])[1] || 0); assert.ok(tv >= 560, 'title carries V101.560 or later (saw ' + tv + ')');
    const hi = HTML.indexOf('id="btn-home-tip"'), li = HTML.indexOf('id="btn-lost-phone"');
    assert.ok(hi > 0 && li > hi && li - hi < 1000 && HTML.slice(hi, li).includes('<!-- V101.560'), '📍 sits right after 📌 in Settings');
    const bm = HTML.slice(li, HTML.indexOf('</button>', li) + 9);
    assert.ok(bm.includes('onclick="openLostPhone()"') && bm.includes('title="Find a lost phone · ตามหามือถือหาย · 분실 휴대폰 찾기"') && bm.includes('aria-label="Find a lost phone · ตามหามือถือหาย · 분실 휴대폰 찾기"') && bm.includes('>📍</button>'), '📍 button has EN · TH · KO title and aria-label');
    assert.ok(/<script src="home-tip\.js\?v=V101\.476" defer><\/script>\s*<script src="lost-phone\.js\?v=V101\.561" defer><\/script>/.test(HTML), 'lost-phone.js loads after home-tip.js at V101.561');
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
    assert.equal(meta.sub, 'มือถือหาย? สั่งดังได้แม้ปิดเสียง', 'v3 Thai title line under heading');
    assert.equal(meta.subTitle, 'Lost your phone? Make it ring, even on silent', 'v3 English title kept in title');
    assert.equal(meta.subKo, '휴대폰 분실? 무음이어도 울리게', 'v3 Korean title in data-kr-title');
    assert.equal(meta.bg, 'rgb(255, 255, 255)', 'sheet has a solid card background');
    let st = await steps(p);
    assert.equal(st.length, 4, 'iPhone: 4 steps');
    assert.deepEqual(st.map((s) => ({ en: s.en, th: s.th, ko: s.ko })), V3_STEPS.ios, 'iPhone steps match draft v3 exactly (EN / TH / KO)');
    assert.ok(st.every((s) => s.en && s.th && s.ko && s.title) && st[0].bold === 2 && st[2].bold === 1 && st[3].bold === 1, 'each step: EN bold, Thai under, KO in data-kr-title, EN baseline title');
    let now = await nowBox(p);
    assert.equal(now.length, 3, 'Do it now: 3 lines');
    assert.deepEqual(now.map((x) => ({ en: x.en, th: x.th, ko: x.ko })), V3_NOW, 'Do it now matches draft v3 exactly (EN / TH / KO)');
    assert.ok(await p.$eval('.lp-now-h', (e) => e.textContent.trim() === '✅ Do it now, before you lose it' && e.parentElement.getAttribute('title') === 'Do it now, before you lose it' && e.parentElement.getAttribute('data-th-title') === 'ทำไว้ตอนนี้ ก่อนเครื่องหาย' && e.parentElement.getAttribute('data-kr-title') === '잃어버리기 전에 지금 하기'), 'Do it now heading in EN (visible) + TH / KO attrs');
    assert.equal(await p.$eval('.lp-now-th', (e) => e.textContent.trim()), 'ทำไว้ตอนนี้ ก่อนเครื่องหาย', 'Do it now Thai line under heading');
    const srcP = await p.$eval('.lp-src', (e) => ({ text: e.textContent.replace(/\s+/g, ' ').trim(), title: e.getAttribute('title'), kr: e.getAttribute('data-kr-title') }));
    assert.equal(srcP.text, SOURCE_LINE, 'Sources line matches draft v3 exactly');
    assert.equal(srcP.title, 'Sources: Apple Support · Google Android Help', 'Sources title');
    assert.equal(srcP.kr, '출처: Apple Support · Google Android Help', 'Sources Korean in data-kr-title');
    const srcs = await p.$$eval('.lp-src a', (as) => as.map((a) => ({ text: a.textContent.trim(), href: a.href, target: a.target, rel: a.rel, title: a.title })));
    assert.deepEqual(srcs.map((a) => a.href), SOURCE_HREFS, '5 source links, exact URLs (4th = Find My lost device 104978)');
    assert.deepEqual(srcs.map((a) => a.title), SOURCE_TITLES, '5 source titles match draft v3');
    assert.deepEqual(srcs.map((a) => a.text), SOURCE_LABELS, 'source link labels: 4th is "Find My (lost device)"');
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
    assert.deepEqual(st.map((s) => ({ en: s.en, th: s.th, ko: s.ko })), V3_STEPS.android, 'Android steps match draft v3 exactly (EN / TH / KO)');
    assert.ok(st.every((s) => s.en && s.th && s.ko && s.title) && st[0].bold === 1 && st[2].bold === 1 && st[3].bold === 1, 'Android steps: EN bold, Thai, Korean attrs');
    now = await nowBox(p);
    assert.deepEqual(now.map((x) => ({ en: x.en, th: x.th, ko: x.ko })), V3_NOW, 'Android tab: Do it now matches draft v3 exactly');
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

    // V101.561 Thai always shown: with the real lang-toggle.js running in EN mode (body has no lang-th-on), the sheet's Thai is not
    // wrapped into hidden .lang-th spans; every Thai line stays visible under the English. Korean stays out of the visible text.
    ({ p, errs, extra, ctx } = await page(UA.iphone, 390, 844, true));
    await p.evaluate(() => { try { localStorage.setItem('uiLangTH', '0'); localStorage.setItem('uiLangKR', '0'); } catch (_) { /* ignore */ } });
    await p.addScriptTag({ content: fs.readFileSync(path.resolve('public/lang-toggle.js'), 'utf8') });
    await p.addStyleTag({ content: '.lang-kr, .lang-th { display: none; } body.lang-th-on .lang-th { display: inline; } body.lang-kr-on .lang-kr { display: inline; }' });
    assert.ok(!(await p.evaluate(() => document.body.classList.contains('lang-th-on'))), 'EN mode: body has no lang-th-on');
    await p.evaluate(() => window.openLostPhone()); await p.waitForTimeout(400);
    assert.ok(await p.$eval('#lostPhoneOverlay', (o) => o.classList.contains('lang-no-toggle')), 'overlay carries .lang-no-toggle');
    assert.equal(await p.$$eval('#lostPhoneOverlay .lang-th, #lostPhoneOverlay .lang-kr', (a) => a.length), 0, 'EN mode: no Thai / Korean wrapped into hidden spans');
    let vis = await p.evaluate(() => [...document.querySelectorAll('#lostPhoneOverlay #lp-steps li small, #lostPhoneOverlay .lp-now li small, #lostPhoneOverlay .lp-sub, #lostPhoneOverlay .lp-now-th')].map((e) => ({ h: e.getBoundingClientRect().height, t: e.innerText })));
    assert.ok(vis.length === 9 && vis.every((v) => v.h > 0 && /[\u0E00-\u0E7F]/.test(v.t)), 'EN mode: every Thai line is visible ' + JSON.stringify(vis));
    let inner = await p.$eval('#lostPhoneOverlay', (o) => o.innerText);
    assert.ok(inner.includes('Apple Pay หยุดใช้ชั่วคราว') && inner.includes('พออยู่ใกล้เครื่อง กด Play Sound'), 'EN mode: v3 Thai text in the visible sheet');
    assert.ok(!/[\uAC00-\uD7AF]/.test(inner), 'Korean is not in the visible text (data-kr-* only)');
    await p.click('.lp-chip[data-k="android"]'); await p.waitForTimeout(200);
    assert.equal(await p.$$eval('#lostPhoneOverlay .lang-th', (a) => a.length), 0, 'EN mode after the chip re-render: Thai still not wrapped');
    inner = await p.$eval('#lostPhoneOverlay', (o) => o.innerText);
    assert.ok(inner.includes('ดังเต็มที่ 5 นาที') && inner.includes('เช็กว่าเปิด Find Hub ไว้'), 'EN mode Android: Thai visible');
    if (shots) { await p.click('.lp-chip[data-k="ios"]'); await p.waitForTimeout(200); await p.locator('#lostPhoneOverlay .lp-box').screenshot({ path: 'shots/lost-phone-en-mode-390.png' }); }
    assert.deepEqual(errs, [], 'no console / page errors with lang-toggle'); assert.deepEqual(extra, [], 'no network call with lang-toggle');
    await ctx.close();

    await browser.close();
    console.log('lost-phone-qa: OK — 📍 after 📌 in Settings, V101.561, Thai shown in EN mode (lang-no-toggle), EN/TH/KO; exact draft v3 text on every step, Do it now box and 5 sources; iPhone/iPad/Android/PC device; 4+4 steps; LINE liff external; 📋 copies finder URL; ✕/Esc/backdrop; 320/390/768 fit; no console errors or network');
})().catch((e) => { console.error(e); process.exit(1); });
