// 🔔 Telegram alerts UI (intern V101.458 / admin V102.734, docs/features/telegram-notify.md).
// Intern: the REAL row markup, CSS and functions from public/index.html (Info ▸ ⚙ Settings, under the LINE opt-out) in Chromium:
//   hidden when TG_NOTIFY_BOT is '' or nobody is signed in; Link → tgLinkCode → https://t.me/MLPint_bot?start=<code>, waits on the
//   users doc and turns ✓ Linked · Unlink; Unlink → tgUnlink → Link again; fits 390 px and 320 px with all three languages showing.
// Admin: the REAL userTgMarkHtml / renderUserTgCount from public/admin.html: ✈️ after a linked name, "✈️ n" in the Users header
//   (title "Telegram linked: n"), hidden at 0, never a chat id.
// TG_SHOTS=<dir> also saves screenshots (390 px linked / unlinked, 320 px, admin row).
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const html = fs.readFileSync('public/index.html', 'utf8').replace(/\r\n/g, '\n');
const admin = fs.readFileSync('public/admin.html', 'utf8').replace(/\r\n/g, '\n');
const shots = process.env.TG_SHOTS || '';

// ---- static pins
assert.match(html, /<title>Internship Portfolio \(V101\.\d+\)<\/title>/);
assert.match(admin, /<title>Nika Admin \(V102\.\d+\)<\/title>/);
assert.ok(html.includes("const TG_NOTIFY_BOT = 'MLPint_bot';"), 'the bot username is one constant');
const optAt = html.indexOf('id="settings-line-notify-optout"'), rowAt = html.indexOf('<div id="pi-tg-row"'), endAt = html.indexOf('<div class="pi-settings-row">', optAt);
assert.ok(optAt > 0 && rowAt > optAt && rowAt < endAt, 'the row sits in ⚙ Settings, right under the LINE opt-out');
const loadFn = html.slice(html.indexOf('        function loadSettingsPrefs() {'), html.indexOf('        function saveSettingsPref('));
assert.ok(loadFn.includes('renderTgRow(null);') && loadFn.includes('try { renderTgRow(d); }'), 'Settings paints the row from the users doc');
assert.ok(!/tgLinked\s*:/.test(html.replace(/renderTgRow\(\{ tgLinked: false \}\)/, '')), 'the page never writes tgLinked itself (server only)');
assert.ok(admin.includes("googleGSvg(11)}</span>` : ''}${userTgMarkHtml(d)}"), '✈️ right after the Google mark in the Users row');
assert.ok(admin.includes('<span id="user-tg-count" class="u-tg-count" hidden></span>') && admin.includes('renderUserTgCount();   // 🔔'), 'count in the Users header');

const line = (marker) => { const i = html.indexOf(marker); assert.ok(i >= 0, marker); return html.slice(html.lastIndexOf('\n', i) + 1, html.indexOf('\n', i)); };
const css = html.split('\n').filter((l) => /#personalInfoModal \.pi-(tg|settings)/.test(l)).join('\n');
const rowHtml = line('<div id="pi-tg-row"'), optHtml = line('id="settings-line-notify-optout"');
const js = html.slice(html.indexOf('        // 🔔 V101.458 Telegram alerts'), html.indexOf('        // V101.295 (owner): 🙈 hide my birthday'));
assert.ok(js.includes('function renderTgRow(') && js.includes('async function tgUnlinkNow('));
const grab = (src, marker) => { const i = src.indexOf(marker); assert.ok(i >= 0, marker); let d = 0, k = src.indexOf('{', i); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) break; } return src.slice(i, k + 1); };
const adminJs = grab(admin, 'function userTgMarkHtml(') + '\n' + grab(admin, 'function renderUserTgCount(');
const adminCss = admin.split('\n').filter((l) => /^\s*\.u-tg(-count)? \{/.test(l)).join('\n');

const page0 = (bot) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>body{margin:0;font-family:system-ui,'Noto Sans Thai',sans-serif;background:#94a3b8}#personalInfoModal .modal-content{background:#fff;margin:0 auto;padding:16px;box-sizing:border-box;max-width:420px}${css}</style>
<div id="personalInfoModal"><div class="modal-content"><div id="pi-settings" class="pi-settings">${optHtml}${rowHtml}</div></div></div>
<script>
var userId = 'U1', __calls = [], __opened = [], __toasts = [], __snap = null, __stopped = 0;
var showToast = (m) => __toasts.push(m);
window.open = (u) => { __opened.push(u); return {}; };
var firebase = { functions: () => ({ httpsCallable: (n) => async (d) => { __calls.push(n); return n === 'tgLinkCode' ? { data: { code: 'ABCDEFGH23', expiresAtMs: 1 } } : { data: { ok: true } }; } }) };
var db = { collection: () => ({ doc: () => ({ onSnapshot: (fn) => { __snap = fn; return () => { __stopped++; }; } }) }) };
window.db = db;
</script><script>${bot === undefined ? js : js.replace("const TG_NOTIFY_BOT = 'MLPint_bot';", "const TG_NOTIFY_BOT = " + JSON.stringify(bot) + ';')}</script>`;

(async () => {
    const browser = await chromium.launch();
    try {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 300 }, deviceScaleFactor: 2 });
        const page = await ctx.newPage();
        const errs = []; page.on('pageerror', (e) => errs.push(e.message));
        const fits = async (w) => {
            await page.setViewportSize({ width: w, height: 300 });
            const m = await page.evaluate(() => { const r = document.getElementById('pi-tg-row').getBoundingClientRect(), b = document.getElementById('pi-tg-btn').getBoundingClientRect();
                return { row: [r.left, r.right], btn: [b.left, b.right, b.height], doc: document.documentElement.scrollWidth, vw: innerWidth }; });
            assert.ok(m.doc <= m.vw, w + ' px: no sideways scroll ' + JSON.stringify(m));
            assert.ok(m.btn[0] >= m.row[0] && m.btn[1] <= m.row[1] + 0.5 && m.btn[2] >= 28, w + ' px: the button stays inside the row ' + JSON.stringify(m));
        };
        const state = () => page.evaluate(() => ({ hidden: document.getElementById('pi-tg-row').hidden, linked: document.getElementById('pi-tg-row').classList.contains('is-linked'),
            btn: document.getElementById('pi-tg-btn').textContent, sub: document.getElementById('pi-tg-sub').textContent }));

        // hidden while the bot is not configured (its own page: setContent keeps the window, and the constant is a const)
        const p0 = await ctx.newPage();
        await p0.setContent(page0(''));
        assert.equal(await p0.evaluate(() => { renderTgRow({}); return document.getElementById('pi-tg-row').hidden; }), true, "TG_NOTIFY_BOT '' hides the row");
        await p0.close();
        // real constant
        await page.setContent(page0());
        await page.evaluate(() => { userId = ''; renderTgRow({}); });
        assert.equal((await state()).hidden, true, 'not signed in → hidden');
        await page.evaluate(() => { userId = 'U1'; renderTgRow({ displayName: 'A' }); });
        assert.deepEqual(await state(), { hidden: false, linked: false, btn: 'Link · เชื่อม · 연결', sub: 'Instead of LINE · แทนไลน์ · 라인 대신' });
        await fits(390);
        await fits(320);
        await page.setViewportSize({ width: 390, height: 300 });
        // Link
        await page.click('#pi-tg-btn');
        await page.waitForFunction(() => __opened.length === 1);
        let v = await page.evaluate(() => ({ calls: __calls, opened: __opened }));
        assert.deepEqual(v, { calls: ['tgLinkCode'], opened: ['https://t.me/MLPint_bot?start=ABCDEFGH23'] });
        assert.match((await state()).sub, /^Tap Start in Telegram/);
        // the webhook sets the flag → the listener paints ✓ and stops
        await page.evaluate(() => __snap({ data: () => ({ tgLinked: true }) }));
        assert.deepEqual(await state(), { hidden: false, linked: true, btn: 'Unlink · เลิก · 해제', sub: '✓ Linked · เชื่อมแล้ว · 연결됨' });
        assert.equal(await page.evaluate(() => __stopped), 1, 'listener stopped once linked');
        await fits(390);
        await fits(320);
        // Unlink
        await page.click('#pi-tg-btn');
        await page.waitForFunction(() => __calls.length === 2);
        assert.equal(await page.evaluate(() => __calls[1]), 'tgUnlink');
        assert.deepEqual(await state(), { hidden: false, linked: false, btn: 'Link · เชื่อม · 연결', sub: 'Instead of LINE · แทนไลน์ · 라인 대신' });
        // a failed code request says so and leaves the button usable
        await page.evaluate(() => { firebase.functions = () => ({ httpsCallable: () => async () => { throw new Error('internal'); } }); });
        await page.click('#pi-tg-btn');
        await page.waitForFunction(() => __toasts.length === 2);
        assert.match(await page.evaluate(() => __toasts[1]), /Could not start Telegram link/);
        assert.equal(await page.evaluate(() => document.getElementById('pi-tg-btn').disabled), false);
        assert.deepEqual(errs, []);

        // ---- the same row with the REAL lang-toggle.js, per language (EN · EN+TH · EN+KR), linked and not, 390 + 320 px
        const langCss = html.split('\n').filter((l) => /^\s*(\.lang-kr, \.lang-th \{|body\.lang-(kr|th)-on \.lang-(kr|th) \{)/.test(l)).join('\n');
        assert.equal(langCss.split('\n').length, 3, 'the three lang rules');
        const lp = await ctx.newPage();
        await lp.route('http://app.test/**', (route) => {
            const u = route.request().url();
            if (u.endsWith('/lang-toggle.js')) return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync('public/lang-toggle.js', 'utf8') });
            return route.fulfill({ contentType: 'text/html', body: page0().replace('<style>', '<style>' + langCss) + '<script src="/lang-toggle.js"></script>' });
        });
        for (const [lang, th, kr] of [['en', '0', '0'], ['th', '1', '0'], ['kr', '0', '1']]) {
            await lp.goto('http://app.test/');
            await lp.evaluate(([a, b]) => { localStorage.setItem('uiLangTH', a); localStorage.setItem('uiLangKR', b); }, [th, kr]);
            await lp.reload();
            for (const linked of [false, true]) {
                await lp.evaluate((l) => renderTgRow({ tgLinked: l }), linked);
                await lp.waitForTimeout(50);
                for (const w of [390, 320]) {
                    await lp.setViewportSize({ width: w, height: 300 });
                    const m = await lp.evaluate(() => { const r = document.getElementById('pi-tg-row').getBoundingClientRect(), b = document.getElementById('pi-tg-btn').getBoundingClientRect();
                        return { ok: document.documentElement.scrollWidth <= innerWidth && b.left >= r.left && b.right <= r.right + 0.5, title: document.getElementById('pi-tg-title').innerText, btn: document.getElementById('pi-tg-btn').innerText }; });
                    assert.ok(m.ok, `${lang} ${linked ? 'linked' : 'unlinked'} ${w} px fits`);
                    if (lang === 'th') assert.ok(m.title.includes('รับแจ้งเตือนทางเทเลแกรม') && !/텔레그램/.test(m.title), 'TH mode: Thai shows, Korean hidden: ' + m.title);
                    if (lang === 'en') assert.equal(m.title.replace(/\s+/g, ' ').trim(), '🔔 Telegram alerts', 'EN mode: ' + m.title);
                    if (shots && lang === 'th') await lp.locator('#personalInfoModal .modal-content').screenshot({ path: path.join(shots, `profile-${w}-${linked ? 'linked' : 'unlinked'}.png`) });
                }
            }
        }
        await lp.close();

        // ---- admin
        const ap = await ctx.newPage();
        await ap.setViewportSize({ width: 1000, height: 220 });
        await ap.setContent(`<!doctype html><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;margin:12px;--text-sub:#64748b}${adminCss}</style>
<table><thead><tr><th>User <span id="user-sec-count" style="margin-left:4px;font-size:0.72em;font-weight:800;color:var(--text-sub)">Active 3</span><span id="user-tg-count" class="u-tg-count" hidden></span></th></tr></thead><tbody id="tb"></tbody></table>
<script>var usersData = [];\n${adminJs}</script>`);
        assert.equal(await ap.evaluate(() => { renderUserTgCount(); return document.getElementById('user-tg-count').hidden; }), true, 'nobody linked → no count');
        const a = await ap.evaluate(() => {
            usersData = [{ id: 'U1', displayName: 'Ann', tgLinked: true }, { id: 'U2', displayName: 'Bee' }, { id: 'U3', displayName: 'Cat', tgLinked: true }, { id: 'P1', isPreReg: true, tgLinked: true }, { id: 'U4', tgLinked: 'yes' }];
            renderUserTgCount();
            document.getElementById('tb').innerHTML = usersData.slice(0, 3).map((d) => `<tr><td style="font-weight:bold">${d.displayName}${userTgMarkHtml(d)}</td></tr>`).join('');
            const c = document.getElementById('user-tg-count');
            return { hidden: c.hidden, text: c.textContent, title: c.title, rows: [...document.querySelectorAll('#tb td')].map((td) => td.textContent), html: document.body.innerHTML };
        });
        assert.deepEqual([a.hidden, a.text, a.title], [false, '✈️ 2', 'Telegram linked: 2'], 'count: linked interns only (not pre-reg, not a non-true value)');
        assert.deepEqual(a.rows, ['Ann ✈️', 'Bee', 'Cat ✈️']);
        assert.ok(!/chatId|12345/.test(a.html), 'no chat id on the admin page');
        if (shots) await ap.screenshot({ path: path.join(shots, 'admin-users-tg.png') });
        await ap.close();
    } finally {
        await browser.close();
    }
    console.log('tg-notify-ui-qa: PASS — profile row hidden without the bot / sign-in; Link → t.me/MLPint_bot?start=<code> → ✓ Linked · Unlink → Link; 390 + 320 px fit; admin ✈️ + "Telegram linked: n"');
})().catch((e) => { console.error('tg-notify-ui-qa: FAIL', e); process.exit(1); });
