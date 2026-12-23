// V102.802: pdf.js 6.5.438 is served from public/libs/pdfjs/ (no CDN) and every PDF is opened by openPdf() in public/pdf-open.js.
// Static: the files are the published ones, nothing else calls getDocument or loads pdf.js from outside. Then the REAL admin.html over HTTP (network
// stubbed) opens made-up PDFs in the five places: Import from CV, the applicant viewer, the CV text for review, the cover tool, Compare for a split case.
// Fixtures: Thai text with a turned page, and scans in JPEG, JPEG 2000 and JBIG2 (the last two need the wasm folder).   QA_BROWSER=firefox|webkit to try another engine.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), crypto = require('node:crypto'), assert = require('node:assert/strict');
const LIB = 'public/libs/pdfjs/', VER = '6.5.438', engine = process.env.QA_BROWSER || 'chromium';
// sha256 of pdfjs-dist 6.5.438 legacy/build + wasm. An upgrade changes all of these together, and ?v= in admin.html.
const FILES = {
    'pdf.min.mjs': '522ad2c83bc8a0010e7f0cc60d0892b77c8d2bf2c9702dc12288311d94270f42',
    'pdf.worker.min.mjs': 'b4c8353ded0d88d2e2009574a29eb4e0c3ff7e942ecdf51ef5f71566a9667f31',
    'wasm/jbig2.wasm': '466f45c2a61a698152fb5400c27e56ff2ceb73dcb71fde3fc366a502308eaab0',
    'wasm/jbig2_nowasm_fallback.js': '70150223396487e1ccfef7eac61fc780074ad7fcc9e843b702a8a3bc23107494',
    'wasm/openjpeg.wasm': '7ea4b2b04613370ad4e9c1162da750cc88b4b176eac0d0c164b3caff23fc0a46',
    'wasm/openjpeg_nowasm_fallback.js': '2855f1590e7fd7abbbf204cd13a5c09d30c92fe2c9313fb72b64aa763fe8b4f3',
    'wasm/qcms_bg.wasm': '663d86126d5f5fcb1c61490f94353e2a8375660b8c5498ab3ebab5a34b08800e',
};
for (const [f, want] of Object.entries(FILES)) assert.equal(crypto.createHash('sha256').update(fs.readFileSync(LIB + f)).digest('hex'), want, f + ' is not the published file');
const admin = fs.readFileSync('public/admin.html', 'utf8');
assert.ok(admin.includes('<script type="module" src="libs/pdfjs/pdf.min.mjs?v=' + VER + '"></script>') && /<script src="pdf-open\.js\?v=V102\.\d+"><\/script>/.test(admin), 'admin.html loads both');
const callers = [], cdn = [];
for (const f of fs.readdirSync('public', { recursive: true }).map(f => String(f).replace(/\\/g, '/')).filter(f => /\.(html|m?js)$/.test(f) && !f.startsWith('libs/pdfjs/') && fs.statSync('public/' + f).isFile())) {
    const src = fs.readFileSync('public/' + f, 'utf8');
    if (/\bgetDocument\s*(\?\.)?\s*\(/.test(src)) callers.push(f);
    if (/https?:\/\/[^\s"'`]*(pdf\.js|pdfjs)[^\s"'`]*\.m?js/i.test(src)) cdn.push(f);
}
assert.deepEqual(callers, ['pdf-open.js'], 'open a PDF with openPdf(), not getDocument()');
assert.deepEqual(cdn, [], 'no pdf.js from another site');

const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.pdf': 'application/pdf' };
const server = http.createServer((q, r) => {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), root = path.resolve(p.startsWith('/fx/') ? 'scripts/fixtures/pdfjs' : 'public'), f = path.join(root, p.replace(/^\/fx\//, '/'));
    if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
(async () => {
    await new Promise(ok => server.listen(0, '127.0.0.1', ok));
    const home = 'http://127.0.0.1:' + server.address().port, browser = await require(process.env.PLAYWRIGHT_MODULE || 'playwright')[engine].launch();
    try {
        const open = async block => {
            const page = await browser.newPage({ viewport: { width: 1200, height: 900 } }), seen = [], errs = [];
            page.on('pageerror', e => { if (!/mermaid|ServiceWorker/i.test(e.message)) errs.push(e.message); });
            page.on('console', m => { if (/pdf|wasm|jbig|jpx/i.test(m.text()) && m.type() !== 'log') seen.push('console: ' + m.text()); });
            page.on('response', r => { if (r.url().includes('/libs/pdfjs/')) seen.push(path.basename(new URL(r.url()).pathname) + ' ' + r.status()); });
            await page.route(u => u.origin !== home || (block && u.pathname.startsWith('/libs/pdfjs/')), r => {
                const u = r.request().url();
                if (/pdf\.?js/i.test(u)) seen.push('asked: ' + u);
                if (u.startsWith(home)) return r.abort();
                if (/generative-ai/.test(u)) return r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export class GoogleGenerativeAI{constructor(){}getGenerativeModel(){return {}}} export default {};' });
                return r.fulfill({ status: 200, contentType: /\.css/.test(u) ? 'text/css' : 'text/javascript', body: '' });
            });
            await page.addInitScript(() => { window.firebase = new Proxy(function () {}, { get: () => window.firebase, apply: () => window.firebase }); });
            await page.goto(home + '/admin.html');
            await page.waitForFunction(() => document.readyState === 'complete' && typeof gsCvPdfText === 'function' && window.caseFileReview && window.caseCover);
            return { page, seen, errs };
        };
        const { page, seen, errs } = await open(false);
        assert.equal(await page.evaluate(() => window.pdfjsLib && pdfjsLib.version), VER, 'the module sets window.pdfjsLib');
        const got = await page.evaluate(async () => {
            const get = async n => (await fetch('/fx/' + n)).arrayBuffer(), out = {};
            // how much of a canvas is drawn: dark (text) and red (the box in the scans), in 1/1000
            const ink = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let dark = 0, red = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] < 90 && d[i + 1] < 90) dark++; else if (d[i] > 150 && d[i + 1] < 90) red++; } return [c.width, c.height, Math.round(dark / d.length * 4000), Math.round(red / d.length * 4000)]; };
            const img = async b64 => { const i = new Image(); i.src = 'data:image/jpeg;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return ink(c); };
            const scans = ['scan-jpeg.pdf', 'scan-jpx.pdf', 'scan-jbig2.pdf'];
            // 1. Import from CV: the text, then page 1 as a picture
            const cv = await gsCvPdfText(await get('text-thai.pdf')); out.cvText = cv.text; out.cvPic = await img((await gsCvImage(null, cv.pdf)).image_base64);
            for (const s of scans) { const r = await gsCvPdfText(await get(s)); out['cv ' + s] = [r.text, await img((await gsCvImage(null, r.pdf)).image_base64)]; }
            // 2. the applicant viewer
            const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;top:0;width:824px;height:600px'; document.body.append(box);
            for (const s of ['text-thai.pdf', ...scans]) { await apvRenderPdf('/fx/' + s, box); out['viewer ' + s] = [...box.querySelectorAll('canvas')].map(ink); }
            box.remove();
            // 3. the CV text for the AI review (no AI is called here)
            out.review = await apdExtractPdfText('/fx/text-thai.pdf');
            // 4. the cover tool (Import PDF and the file of a case)
            for (const s of ['text-thai.pdf', ...scans]) out['cover ' + s] = (await caseCover.pdfPages(await get(s), 30)).map(p => ink(p.canvas));
            out.tooLong = await caseCover.pdfPages(await get('text-thai.pdf'), 1).catch(e => e.pages);
            out.broken = await caseCover.pdfPages(new TextEncoder().encode('not a pdf').buffer, 30).catch(e => e.name);
            // 5. Compare: only the pages of this case
            const c = { id: 'made-up', caseFile: { path: 'x/text-thai.pdf', size: 9 }, caseGroup: { id: 'g', index: 2, total: 2, from: 2, to: 2, filePages: 2 }, caseFileRead: { status: 'done', pages: 2, rows: [] } };
            db = { collection: () => ({ doc: () => ({ onSnapshot: () => () => {} }) }) }; adminApp = { storage: () => ({ ref: () => ({ getDownloadURL: async () => location.origin + '/fx/text-thai.pdf' }) }) };
            caseFileReview.start(c); document.querySelector('#case-file-box [data-a="compare"]').click();
            for (let i = 0; i < 100 && !document.querySelector('#crf-pages canvas, #crf-pages iframe'); i++) await new Promise(r => setTimeout(r, 50));
            await new Promise(r => setTimeout(r, 400));
            out.compare = [...document.querySelectorAll('#crf-pages > *')].map(e => e.tagName === 'CANVAS' ? ink(e) : e.tagName);
            return out;
        });
        if (process.env.SHOW) console.log(JSON.stringify(got, null, 1), seen);
        const TH = 'ข้อมูลสมมติสำหรับทดสอบ', near = (a, w, h, dark, red, why) => assert.ok(Math.abs(a[0] - w) <= 1 && Math.abs(a[1] - h) <= 1 && a[2] >= dark[0] && a[2] <= dark[1] && a[3] >= red[0] && a[3] <= red[1], why + ': ' + JSON.stringify(a));
        for (const t of [got.cvText, got.review]) assert.ok(t.includes('TEST CV: Applicant Example 0000') && t.includes('SECOND PAGE') && t.normalize('NFC').replace(/\s/g, '').includes(TH), 'the text comes out, Thai too: ' + t);
        near(got.cvPic, 1131, 1600, [3, 30], [0, 0], 'CV picture');
        // the made-up scan: a line of text (5) and a box of 384 × 80 points = 61 of 1000 (red in colour, black in JBIG2)
        const scan = (a, s, w, h, why) => /jbig2/.test(s) ? near(a, w, h, [62, 72], [0, 0], why + ' ' + s) : near(a, w, h, [3, 9], [57, 65], why + ' ' + s);
        for (const s of ['scan-jpeg.pdf', 'scan-jpx.pdf', 'scan-jbig2.pdf']) {
            assert.equal(got['cv ' + s][0], '', 'a scan has no text'); scan(got['cv ' + s][1], s, 1131, 1600, 'CV');
            scan(got['viewer ' + s][0], s, 800, 1132, 'viewer'); scan(got['cover ' + s][0], s, 1190, 1684, 'cover');
        }
        assert.equal(got['viewer text-thai.pdf'].length, 2); assert.equal(got['cover text-thai.pdf'].length, 2);
        near(got['viewer text-thai.pdf'][0], 800, 1132, [3, 30], [0, 0], 'viewer page 1'); near(got['cover text-thai.pdf'][1], 1684, 1190, [2, 30], [0, 0], 'a turned page is drawn turned');
        assert.equal(got.tooLong, 2, 'too many pages is still told'); assert.equal(got.broken, 'InvalidPDFException', 'a broken file is an error, not a blank page');
        assert.equal(got.compare.length, 1); assert.ok(got.compare[0][0] > got.compare[0][1] && got.compare[0][2] >= 2, 'Compare draws page 2 only: ' + JSON.stringify(got.compare));
        assert.deepEqual(seen.filter(s => !/ 200$|Indexing all PDF objects/.test(s)), [], 'every library file is here, none asked from another site, no warning but the broken file');
        for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs', 'jbig2.wasm', 'openjpeg.wasm']) assert.ok(seen.includes(f + ' 200'), f + ' is used');
        if (engine === 'chromium') assert.deepEqual(errs, []);   // other engines stop at the stubbed AI module, not at a PDF
        await page.close();
        const no = await open(true);
        assert.equal(await no.page.evaluate(() => apdExtractPdfText('/fx/text-thai.pdf').catch(e => e.message)), 'pdf.js did not load', 'a clear error when the library is missing');
        console.log('PASS: pdf.js ' + VER + ' from this site (' + engine + ') — five places open Thai text, JPEG, JPEG 2000 and JBIG2 scans; no CDN');
    } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
