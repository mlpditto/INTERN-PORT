// V102.794: 🖍 the file an intern attached to a Case, from the Dashboard's / Review's button to the call that leaves the browser.
// The real case-cover.js + case-file-review.js, a drawn page with made-up details, stubbed Storage and callable. No real file, no AI. 1024 and 390 px.
// Runs twice: with a stand-in for pdf.js, then on real PDFs through the real pdf.js (pdfjs-dist 3.11.174, or PDFJS_DIR=<its build folder>). CI must have it.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const read = f => fs.readFileSync(f, 'utf8');
const css = read('public/case-import.css'), js = read('public/case-cover.js') + '\n' + read('public/case-file-review.js'), admin = read('public/admin.html');
let PDFJS = process.env.PDFJS_DIR;
if (!PDFJS) try { PDFJS = path.dirname(require.resolve('pdfjs-dist/build/pdf.min.js')); } catch (_) { assert.ok(!process.env.GITHUB_ACTIONS, 'CI installs pdfjs-dist (qa.yml)'); }

assert.ok(admin.indexOf('src="case-cover.js?v=') > 0 && admin.indexOf('src="case-cover.js?v=') < admin.indexOf('src="case-import.js?v='), 'admin.html loads the tool before Import PDF');
assert.match(admin, /nikaDashV2\.onCases\(casesData\)/, 'the live case list feeds the Dashboard');
const Module = require('node:module'), load = Module._load;
Module._load = (id, ...a) => id === 'axios' ? {} : load(id, ...a);   // CI has no functions/node_modules, and nothing here calls out
const server = require.resolve('../functions/case-file-read.js'), limits = /const MAX_PAGES = (\d+), MAX_B64 = ([^,]+), MAX_TOTAL = ([^;]+);/.exec(read(server));
assert.ok(js.includes('const MAX_PAGES = ' + limits[1] + ';') && js.includes('MAX_B64 = ' + limits[2] + ', MAX_TOTAL = ' + limits[3] + ';'), 'the page and the server hold the same limits');

// a small valid PDF with n pages of made-up text
function pdf(n) {
    const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [' + Array.from({ length: n }, (_, i) => (4 + i * 2) + ' 0 R').join(' ') + '] /Count ' + n + ' >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
    for (let i = 0; i < n; i++) {
        const s = 'BT /F1 18 Tf 60 760 Td (Name: TEST PERSON   HN: 000000) Tj 0 -60 Td (Page ' + (i + 1) + ': cough for 3 days, no fever) Tj ET';
        objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ' + (5 + i * 2) + ' 0 R >>', '<< /Length ' + s.length + ' >>\nstream\n' + s + '\nendstream');
    }
    let out = '%PDF-1.4\n'; const at = [];
    objs.forEach((o, i) => { at.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    const x = out.length;
    return Buffer.from(out + 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + at.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer << /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF', 'latin1');
}

(async () => {
    const browser = await chromium.launch();
    try {
        for (const REAL of [null, PDFJS].filter((x, i) => !i || x)) for (const width of [1024, 390]) {
            const page = await browser.newPage({ viewport: { width, height: 900 } }), errs = [], files = { 'long.pdf': pdf(8), 'huge.pdf': pdf(31), 'max.pdf': pdf(30), 'heavy.pdf': pdf(30) }, gone = [];
            page.on('pageerror', e => errs.push(e.message));
            await page.route('**/*', r => {
                const u = new URL(r.request().url()), name = path.basename(u.pathname);
                if (u.pathname === '/a.html') return r.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><style>body{font-family:sans-serif}${css}</style><div id="case-file-box"></div>` });
                if (REAL && name.startsWith('pdf.')) return r.fulfill({ contentType: 'text/javascript', body: read(path.join(REAL, name)) });
                if (files[name]) return r.fulfill({ contentType: 'application/pdf', body: files[name] });
                if (name === 'photo.jpg') return r.fulfill({ contentType: 'image/svg+xml', body: '' });
                gone.push(u.href); return r.fulfill({ status: 404, body: '' });
            });
            await page.goto('https://qa.test/a.html');
            if (REAL) await page.addScriptTag({ url: 'https://qa.test/pdf.min.js' });
            await page.evaluate(real => {
                window.__sent = []; window.__said = []; window.showToast = m => window.__said.push(m);
                window.adminApp = {
                    storage: () => ({ ref: p => ({ getDownloadURL: async () => 'https://qa.test/files/' + p.split('/').pop() }) }),
                    functions: () => ({ httpsCallable: n => async d => { window.__sent.push([n, d]); if (window.__fail) throw new Error('down'); return { data: { ok: true } }; } })
                };
                if (!real) window.pdfjsLib = { GlobalWorkerOptions: {}, getDocument: ({ data }) => {
                    const n = Number(/\/Count (\d+)/.exec(new TextDecoder('latin1').decode(data))[1]);
                    return { promise: Promise.resolve({ numPages: n, destroy() {}, getPage: async i => ({ getViewport: ({ scale }) => ({ width: 595 * scale, height: 842 * scale, scale }), render: ({ canvasContext: x, viewport: v }) => {
                        x.fillStyle = '#fff'; x.fillRect(0, 0, v.width, v.height); x.fillStyle = '#000'; x.font = 18 * v.scale + 'px sans-serif';
                        x.fillText('Name: TEST PERSON   HN: 000000', 60 * v.scale, 82 * v.scale); x.fillText('Page ' + i + ': cough for 3 days, no fever', 60 * v.scale, 142 * v.scale);
                        if (window.__noise) x.drawImage(window.__noise, 0, v.height * .3);   // scans that are hard to pack
                        return { promise: Promise.resolve() };
                    } }) }) };
                } };
            }, !!REAL);
            await page.addScriptTag({ content: js });
            const open = (name, model) => page.evaluate(([name, model]) => { window.caseFileReview.cover({ id: 'c1', caseFile: { path: 'case-files/u1/' + name, size: 9 } }, model); }, [name, model]);
            const drag = async (x0, y0, x1, y1) => { const s = await page.locator('#cim-stage').boundingBox(); await page.mouse.move(s.x + s.width * x0, s.y + s.height * y0); await page.mouse.down(); await page.mouse.move(s.x + s.width * x1, s.y + s.height * y1, { steps: 3 }); await page.mouse.up(); };
            const off = id => page.locator(id).isDisabled();

            // 8 pages: more than Import PDF takes
            await open('long.pdf'); await page.waitForSelector('#cim-stage');
            assert.match(await page.locator('.cim-pg').innerText(), /Page 1 \/ 8/);
            assert.deepEqual(await page.locator('.cim-page').evaluate(c => [c.width, c.height]), [1190, 1684], 'V102.796: A4 at 144 dpi, small handwriting stays readable');
            await drag(.08, .06, .75, .12); assert.equal(await page.locator('.cim-bar').count(), 1);
            if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/cover-' + width + '.png' });
            // closed halfway: the bars are still there next time, and nothing was sent
            await page.click('.cim-x'); await open('long.pdf'); await page.waitForSelector('#cim-stage');
            assert.equal(await page.locator('.cim-bar').count(), 1, 'bars kept');
            for (let i = 2; i <= 8; i++) {
                assert.equal(await off('#cim-look'), true, 'page ' + i + ' not checked yet');
                await page.click('#cim-next');
                if (i === 8) await page.check('#cim-clear'); else await drag(.08, .06, .75, .12);
            }
            await page.click('#cim-look');
            assert.match(await page.locator('#cim-box').innerText(), /go to iApp and Google/);
            if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/look-' + width + '.png' });
            for (let i = 2; i <= 8; i++) { assert.equal(await off('#cim-send'), true); await page.click('#cim-next'); }
            // a bar changed after the look: every page has to be looked at again
            assert.equal(await off('#cim-send'), false); await page.click('#cim-back'); await drag(.08, .3, .5, .34); await page.click('#cim-look');
            for (let i = 2; i <= 8; i++) { assert.equal(await off('#cim-send'), true, 'look again after a change'); await page.click('#cim-next'); }
            assert.equal((await page.evaluate(() => window.__sent)).length, 0, 'nothing left before Send');
            assert.ok(await page.locator('#cim-box').evaluate(b => b.scrollWidth <= b.clientWidth + 1), 'fits @' + width);
            await page.click('#cim-send'); await page.waitForFunction(() => window.__sent.length === 1);
            const [name, d] = (await page.evaluate(() => window.__sent))[0];
            assert.equal(name, 'readCaseFile'); assert.deepEqual(Object.keys(d).sort(), ['caseDocId', 'images'], 'pictures and the case id, nothing else');
            assert.equal(require(server).validImages(d.images), true, 'the server takes them'); assert.equal(d.images.length, 8);
            assert.equal(await page.locator('#cim-box').evaluate(b => b.open), false);
            // the name line: all black where the bar is; the clinical line stays; page 8 (ticked) keeps its text
            const dark = (b64, y0, y1) => page.evaluate(([b64, y0, y1]) => new Promise(ok => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const p = x.getImageData(i.width * .1 | 0, i.height * y0 | 0, i.width * .6 | 0, i.height * (y1 - y0) | 0).data; let n = 0; for (let k = 0; k < p.length; k += 4) if (p[k] < 60) n++; ok(n / (p.length / 4)); }; i.src = 'data:image/jpeg;base64,' + b64; }), [b64, y0, y1]);
            assert.ok(await dark(d.images[0], .07, .11) > .99, 'the name is under solid black in the picture that left');
            const line = await dark(d.images[0], .14, .18); assert.ok(line > .01 && line < .5, 'the clinical line is readable: ' + line);
            const eight = await dark(d.images[7], .07, .11); assert.ok(eight > .01 && eight < .5, 'a ticked page goes as it is: ' + eight);

            // another reader is named, a failed call says so
            await page.evaluate(() => { window.__fail = true; window.__said = []; window.__sent = []; });
            await open('long.pdf', 'gpt-6-sol'); await page.waitForSelector('#cim-stage'); await page.click('#cim-look');
            assert.match(await page.locator('#cim-box').innerText(), /go to OpenAI/);
            assert.equal(await off('#cim-send'), true, 'kept bars do not skip the look');
            for (let i = 2; i <= 8; i++) await page.click('#cim-next');
            await page.click('#cim-send'); await page.waitForFunction(() => window.__said.some(s => /could not be sent/.test(s)));
            assert.equal((await page.evaluate(() => window.__sent))[0][1].model, 'gpt-6-sol');

            // over the limit, a file that does not load, a close while it loads: nothing goes out, and a closed box stays closed
            await page.evaluate(() => { window.__sent = []; });
            await open('huge.pdf'); await page.waitForFunction(() => /31 pages\. The limit is 30\. Nothing was sent/.test(document.getElementById('cim-box').textContent)); await page.click('.cim-x');
            await open('missing.pdf'); await page.waitForFunction(() => /Could not open this file/.test(document.getElementById('cim-box').textContent)); await page.click('.cim-x');
            await page.evaluate(() => { window.caseFileReview.cover({ id: 'c1', caseFile: { path: 'case-files/u1/long.pdf' } }); document.getElementById('cim-box').close(); });
            await page.waitForTimeout(300); assert.equal(await page.locator('#cim-box').evaluate(b => b.open), false, 'a slow load does not bring the box back');

            // 30 pages, the most there is: heavy scans are packed harder until they fit; scans that never fit are not sent
            if (width === 1024) {
                const fill = async name => { await open(name); await page.waitForSelector('#cim-stage'); for (let i = 1; i <= 30; i++) { await page.check('#cim-clear'); if (i < 30) await page.click('#cim-next'); } await page.click('#cim-look'); };
                const noise = h => page.evaluate(h => { const c = window.__noise = document.createElement('canvas'); c.width = 1190; c.height = h; const x = c.getContext('2d'), d = x.createImageData(1190, h); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); }, h);
                await page.evaluate(() => { window.__fail = false; });
                if (!REAL) await noise(900);
                await fill('max.pdf'); for (let i = 2; i <= 30; i++) await page.click('#cim-next');
                await page.click('#cim-send'); await page.waitForFunction(() => window.__sent.length === 1);
                const most = (await page.evaluate(() => window.__sent))[0][1].images, total = most.reduce((n, s) => n + s.length, 0);
                assert.ok(most.length === 30 && require(server).validImages(most), '30 pages pass the server limits: ' + total);
                if (!REAL) {
                    assert.ok(total > 12 * 1024 * 1024, 'close to the 18 MB limit: ' + total);
                    await page.evaluate(() => { window.__sent = []; }); await noise(1178);
                    await fill('heavy.pdf'); assert.match(await page.locator('#cim-box').innerText(), /too large to send/); await page.click('.cim-x');
                    assert.equal((await page.evaluate(() => window.__sent)).length, 0);
                }
                await page.evaluate(() => { window.__sent = []; window.__noise = null; });
            }

            // a photo: one page, shrunk to 1900 px, sent as a new JPEG
            await page.unroute('**/*'); await page.route('**/photo.jpg', async r => r.fulfill({ contentType: 'image/jpeg', body: Buffer.from(photo, 'base64') }));
            const photo = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 1200; c.height = 2200; const x = c.getContext('2d'); x.fillStyle = '#eee'; x.fillRect(0, 0, 1200, 2200); return c.toDataURL('image/jpeg').split(',')[1]; });
            await page.evaluate(() => { window.__fail = false; });
            await open('photo.jpg', 'claude-opus-5-6'); await page.waitForSelector('#cim-stage');
            assert.deepEqual(await page.locator('.cim-page').evaluate(c => [c.width, c.height]), [1036, 1900]);
            assert.equal(await off('#cim-look'), true); await drag(.1, .1, .5, .2); await page.click('#cim-look');
            assert.match(await page.locator('#cim-box').innerText(), /go to Anthropic[\s\S]*Send 1 page/); await page.click('#cim-send');
            await page.waitForFunction(() => window.__sent.length === 1);
            assert.notEqual((await page.evaluate(() => window.__sent))[0][1].images[0], photo, 'never the original photo');

            // a phone photo taken sideways (EXIF orientation 6): shown and sent upright
            await page.evaluate(() => { window.__sent = []; });
            const raw = Buffer.from(await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 2200; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#eee'; x.fillRect(0, 0, 2200, 1200); x.fillStyle = '#f00'; x.fillRect(0, 0, 400, 300); return c.toDataURL('image/jpeg').split(',')[1]; }), 'base64');
            const exif = Buffer.from('ffe1002245786966000049492a00080000000100120103000100000006000000' + '00000000', 'hex');
            await page.unroute('**/photo.jpg'); await page.route('**/photo.jpg', r => r.fulfill({ contentType: 'image/jpeg', body: Buffer.concat([raw.subarray(0, 2), exif, raw.subarray(2)]) }));
            await page.evaluate(() => { window.caseFileReview.cover({ id: 'c1', caseFile: { path: 'case-files/u1/photo.jpg', size: 9 } }); });
            await page.waitForSelector('#cim-stage'); await page.click('#cim-look');   // the bar of the photo above is kept under the same name
            assert.deepEqual(await page.locator('.cim-page').evaluate(async i => { await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const red = (a, b) => { const p = x.getImageData(a, b, 1, 1).data; return p[0] > 200 && p[1] < 60; }; return [c.width, c.height, red(c.width - 20, 20), red(20, 20)]; }), [1036, 1900, true, false], 'upright');
            await page.click('.cim-x');

            assert.deepEqual(gone.map(u => path.basename(u)), ['missing.pdf']); assert.deepEqual(errs, []);
            await page.close();
        }
        console.log('PASS case-cover-qa' + (PDFJS ? ' (stand-in + real pdf.js)' : ' (stand-in only: no pdfjs-dist here)'));
    } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
