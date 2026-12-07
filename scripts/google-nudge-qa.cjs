// V101.483 — 🔗 Connect Google nudge (public/google-nudge.js; owner 2026-12-07 pick C: avatar badge + home banner).
// Proves: index.html loads the css/js and the own-doc listener calls gnPaint(da); a user without googleLink gets the G badge on the
// avatar and the banner under the profile card, and the Info Connect row moves out of 🔗 Social to the top and glows; the badge opens
// Info; the banner Connect calls connectGoogleAccount(); ✕ hides it for 7 days (stays hidden on the next paint, back after 7 days);
// when googleLink arrives the badge turns ✓ with a burst, the banner leaves, the row goes back into Social; a user who is already
// connected sees nothing; a Google browser session sees nothing; 320 px has nothing sideways. SHOTS=1 writes shots/google-nudge-*.png.
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const JS = fs.readFileSync(path.resolve('public/google-nudge.js'), 'utf8');
const CSS = fs.readFileSync(path.resolve('public/google-nudge.css'), 'utf8');
const HTML = fs.readFileSync(path.resolve('public/index.html'), 'utf8');

// the bits of index.html the nudge touches (same ids and nesting)
const FIXTURE = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;font-family:sans-serif">
<div id="card" style="background:#fff;padding:10px"><div class="profile-info-row" style="display:flex;gap:10px;align-items:center">
  <div style="position:relative;flex-shrink:0"><img id="u-img" style="width:40px;height:40px;border-radius:50%;border:3px solid #ec4899;background:#fbcfe8"><div id="u-award-badge"></div></div>
  <div><b>Joeylive</b><br><span>14.08 pts</span></div></div>
  <div id="status-row" style="display:none"></div></div>
<div id="mission">📜 Mission</div>
<div id="personalInfoModal" style="display:none"><div class="modal-content"><h3>Info</h3><div id="pi-settings" hidden></div><p>Personal</p>
  <details class="pi-socials"><summary>🔗 Social</summary><div id="pi-google-row" class="pi-google-row"><span id="pi-google-title">Connect Google</span><button id="pi-google-btn">Connect</button></div><div class="pi-social-list"></div></details>
</div></div></body></html>`;

(async () => {
    assert.ok(/<link rel="stylesheet" href="google-nudge[.]css[?]v=V101[.][0-9]+">/.test(HTML), 'css loaded');
    assert.ok(/<script src="google-nudge[.]js[?]v=V101[.][0-9]+" defer><[/]script>/.test(HTML), 'js loaded');
    const mk = HTML.indexOf("String(link.email).replace("), mask = mk > 0 ? HTML.slice(mk + 27, HTML.indexOf(", '$1•••@')", mk)) : '';
    assert.ok(mask.startsWith('/'), 'Info row masks the e-mail');
    const re = eval(mask);
    assert.equal('joeyjoey@gmail.com'.replace(re, '$1•••@'), 'joey•••@gmail.com'); assert.equal('ab@x.io'.replace(re, '$1•••@'), 'ab•••@x.io');
    assert.ok(HTML.includes("'✓ Google connected'"), 'Info row title ✓');
    assert.ok(/paintDateAlert\(!da\.startDate \|\| !da\.endDate\);\s*\n\s*if \(typeof gnPaint === 'function'\) gnPaint\(da\);/.test(HTML), 'own-doc listener paints the nudge');
    assert.ok(/<title>Internship Portfolio \(V101\.\d+\)<\/title>/.test(HTML), 'title');
    for (const id of ['u-img', 'status-row', 'pi-google-row', 'pi-settings']) assert.ok(HTML.includes(`id="${id}"`), id + ' still in index.html');
    assert.ok(/<details class="pi-socials">/.test(HTML), 'Social fold still there');

    const browser = await chromium.launch();
    const shots = process.env.SHOTS === '1';
    if (shots) fs.mkdirSync('shots', { recursive: true });
    async function page(w, opts) {
        const ctx = await browser.newContext({ viewport: { width: w, height: 700 }, reducedMotion: (opts && opts.reduce) ? 'reduce' : 'no-preference' });
        const p = await ctx.newPage();
        await p.route('https://mlpditto.github.io/**', (r) => r.fulfill({ contentType: 'text/html', body: FIXTURE }));   // a real origin: localStorage works
        await p.goto('https://mlpditto.github.io/INTERN-PORT/');
        await p.evaluate((o) => {
            window.__calls = [];
            window.openPersonalInfoModal = () => { window.__calls.push('info'); document.getElementById('personalInfoModal').style.display = 'block'; };
            window.connectGoogleAccount = () => window.__calls.push('connect');
            if (o && o.googleSession) window.isGoogleBrowserSession = true;
            if (o && o.hideUntil) localStorage.setItem('gnHideUntil', String(o.hideUntil));
        }, opts || {});
        await p.addStyleTag({ content: CSS });
        await p.addScriptTag({ content: JS });
        return p;
    }
    const state = (p) => p.evaluate(() => {
        const row = document.getElementById('pi-google-row'), b = document.getElementById('gn-badge');
        return { badge: !!b, ok: !!(b && b.classList.contains('gn-ok')), banner: !!document.getElementById('gn-banner'), bannerGone: !!document.querySelector('#gn-banner.gn-gone'),
            rowInSocial: row.parentElement.classList.contains('pi-socials'), rowGlow: row.classList.contains('gn-glow'),
            bannerAfterCard: !!(document.getElementById('gn-banner') && document.getElementById('gn-banner').previousElementSibling.id === 'card'),
            side: document.documentElement.scrollWidth > innerWidth };
    });

    // 1. not connected, phone 320 px
    let p = await page(320);
    await p.evaluate(() => gnPaint({ startDate: '2026-11-01' }));
    let s = await state(p);
    assert.ok(s.badge && !s.ok, 'G badge on the avatar');
    assert.ok(s.banner && s.bannerAfterCard, 'banner right under the profile card');
    assert.ok(!s.rowInSocial && s.rowGlow, 'Info row out of Social, glowing');
    assert.equal(await p.evaluate(() => document.getElementById('pi-google-row').previousElementSibling.id), 'pi-settings', 'row at the top of Info');
    assert.ok(!s.side, '320 px: nothing sideways');
    const cut = await p.$$eval('#gn-banner button, #gn-banner b', (l) => l.filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length);
    assert.equal(cut, 0, '320 px: banner fits');
    await p.waitForTimeout(1600);
    if (shots) await p.screenshot({ path: 'shots/google-nudge-320.png', clip: { x: 0, y: 0, width: 320, height: 200 } });
    await p.evaluate(() => gnPaint({}));   // a second paint makes no second badge / banner
    assert.equal(await p.$$eval('#gn-badge, #gn-banner', (l) => l.length), 2, 'repaint adds nothing');
    await p.click('#gn-badge');
    assert.deepEqual(await p.evaluate(() => window.__calls), ['info'], 'badge opens Info');
    if (shots) await p.screenshot({ path: 'shots/google-nudge-info.png' });
    await p.click('#gn-go');
    assert.deepEqual(await p.evaluate(() => window.__calls), ['info', 'connect'], 'banner Connect = connectGoogleAccount()');

    // 2. googleLink arrives → ✓ + burst, banner leaves, row back in Social, ✓ fades
    await p.evaluate(() => gnPaint({ googleLink: { uid: 'g1', email: 'a@b.c' } }));
    s = await state(p);
    assert.ok(s.ok, 'badge turns ✓'); assert.ok(s.bannerGone, 'banner slides away');
    assert.ok(s.rowInSocial && !s.rowGlow, 'row back inside Social');
    assert.ok(await p.$$eval('.gn-spark', (l) => l.length) > 0, 'burst');
    assert.equal(await p.evaluate(() => document.querySelector('.pi-socials summary').nextElementSibling.id), 'pi-google-row', 'row back first in Social');
    if (shots) await p.screenshot({ path: 'shots/google-nudge-done.png', clip: { x: 0, y: 0, width: 320, height: 160 } });
    assert.ok(!(await p.$('#gn-seal')), 'no seal yet while the ✓ shows');
    await p.waitForTimeout(6000);
    s = await state(p);
    assert.ok(!s.badge && !s.banner, '✓ fades and the banner is gone');
    assert.ok(await p.$('#gn-seal.gn-seal-in'), 'pick A: the ✓ settles into the Google seal');
    if (shots) await p.screenshot({ path: 'shots/google-nudge-seal.png', clip: { x: 0, y: 0, width: 320, height: 120 } });
    await p.click('#gn-seal');
    assert.equal((await p.evaluate(() => window.__calls)).slice(-1)[0], 'info', 'seal tap = Info');
    await p.context().close();

    // 3. ✕ = hidden for 7 days
    p = await page(390);
    await p.evaluate(() => gnPaint({}));
    await p.waitForTimeout(1300);
    await p.click('#gn-x');
    await p.waitForTimeout(500);
    s = await state(p);
    assert.ok(!s.banner && s.badge, '✕ removes the banner, the badge stays');
    const until = Number(await p.evaluate(() => localStorage.getItem('gnHideUntil')));
    assert.ok(Math.abs(until - Date.now() - 7 * 864e5) < 60e3, 'hidden for 7 days');
    await p.evaluate(() => gnPaint({}));
    assert.ok(!(await state(p)).banner, 'still hidden on the next paint');
    await p.context().close();
    p = await page(390, { hideUntil: Date.now() - 1000 });
    await p.evaluate(() => gnPaint({}));
    assert.ok((await state(p)).banner, 'back after the 7 days');
    await p.context().close();

    // 4. already connected / Google session / no doc → nothing
    p = await page(390);
    await p.evaluate(() => { gnPaint({ googleLink: { uid: 'g1' } }); gnPaint(null); });
    s = await state(p); assert.ok(!s.badge && !s.banner && s.rowInSocial && !s.rowGlow, 'connected: no nudge');
    assert.equal(await p.$$eval('#gn-seal', (l) => l.length), 1, 'connected on load: one seal, no pop-in');
    const sb = await p.$eval('#gn-seal', (e) => { const r = e.getBoundingClientRect(), a = document.getElementById('u-img').getBoundingClientRect(); return { dl: a.left - r.left, dy: r.bottom - a.bottom, inR: r.right < a.right, w: r.width }; });
    assert.ok(sb.w === 18 && sb.dl > 0 && sb.dy > 0 && sb.inR, 'V101.484: seal at the avatar bottom-LEFT, nothing past the avatar right edge (the ✓ covered the pts): ' + JSON.stringify(sb));
    assert.equal(await p.$eval('#gn-seal', (e) => getComputedStyle(e, '::after').gridArea), '1 / 1', 'the ✓ sits inside the G ring');
    await p.evaluate(() => gnPaint({ googleLink: { uid: 'g1' } }));
    assert.equal(await p.$$eval('#gn-seal', (l) => l.length), 1, 'repaint: still one seal');
    await p.evaluate(() => gnPaint({}));
    s = await state(p); assert.ok(s.badge && !(await p.$('#gn-seal')), 'unlinked again: seal gone, nudge back');
    await p.context().close();
    p = await page(390, { googleSession: true });
    await p.evaluate(() => gnPaint({}));
    s = await state(p); assert.ok(!s.badge && !s.banner && !!(await p.$('#gn-seal')), 'Google browser session: no nudge, seal shown');
    await p.context().close();

    // 5. reduced motion: shown, no animation
    p = await page(390, { reduce: true });
    await p.evaluate(() => gnPaint({}));
    assert.equal(await p.$eval('#gn-banner', (e) => getComputedStyle(e).animationName), 'none', 'reduced motion: no animation');
    assert.equal(await p.$eval('#gn-badge', (e) => getComputedStyle(e).opacity), '1', 'reduced motion: badge visible');
    await p.context().close();

    await browser.close();
    console.log('google-nudge-qa: all checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
