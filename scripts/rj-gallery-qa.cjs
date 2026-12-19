// V102.779: 📰 Ranya Journal posts in the PONEGLYPH Gallery — the REAL panel markup, CSS, gallery code (cut from public/admin.html) and
// public/rj-gallery.js, with Firestore and Storage faked. Upload → tile → status → delete, the 📰 RJ chip, board cards (owner pick C).
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '..');
const admin = fs.readFileSync(path.join(root, 'public', 'admin.html'), 'utf8');
const lib = fs.readFileSync(path.join(root, 'public', 'rj-gallery.js'), 'utf8');
const rules = fs.readFileSync(path.join(root, 'storage.rules'), 'utf8');
const cut = (a, b) => { const i = admin.indexOf(a); assert.ok(i > 0, a); const j = admin.indexOf(b, i); assert.ok(j > i, b); return admin.slice(i, j); };

// --- static
assert.match(admin, /<script src="rj-gallery\.js\?v=V[\d.]+"><\/script>/, 'the script is loaded');
const rule = rules.slice(rules.indexOf('match /rj-posts/{fileName}'), rules.indexOf('match /{allPaths=**}'));
assert.ok(/allow read, delete: if isAdmin\(\);/.test(rule) && /allow create, update: if isAdmin\(\)\s+&& request\.resource\.size < 10 \* 1024 \* 1024\s+&& request\.resource\.contentType\.matches\('image\/\.\*'\);/.test(rule), 'rj-posts/: admin only, 10 MB, images');
assert.ok(!/isSignedIn|if true/.test(rule), 'nobody but an admin');

// --- pure
const R = require(path.join(root, 'public', 'rj-gallery.js'));
assert.deepEqual(R.clean({ no: '  RJ-1  ', title: ' Folic ', status: 'owner' }), { no: 'RJ-1', title: 'Folic', status: 'owner' });
assert.equal(R.clean({ title: 'x', status: 'hacked' }).status, 'draft', 'an unknown status falls back to draft');
assert.equal(R.clean({ title: 'x'.repeat(200) }).title.length, 80);
assert.throws(() => R.clean({ title: '  ' }), /ใส่ชื่องาน/);
assert.throws(() => R.checkFile(null), /เลือกไฟล์/);
assert.throws(() => R.checkFile({ type: 'application/pdf', size: 10 }), /PNG/);
assert.throws(() => R.checkFile({ type: 'image/png', size: R.MAX_BYTES + 1 }), /10 MB/);
assert.deepEqual(R.toItems(null), []); assert.deepEqual(R.toItems({ items: 'x' }), []);
assert.deepEqual(R.toItems({ items: [{ id: 'a', url: 'u', title: 'Old', addedAt: '2026-01-01' }, null, { id: 'b' }, { id: 'c', url: 'u2', title: 'New', no: 'RJ 2/x', status: 'zzz', addedAt: '2026-02-01' }] })
    .map(x => [x.type, x.name, x.status, x.fileBase]), [['rj', 'New', 'draft', 'RJ_2_x'], ['rj', 'Old', 'draft', 'rj']], 'newest first, broken rows dropped, safe download name');

(async () => {
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
        const css = cut('        /* V102.345: clip save state', '        /* V102.353:');
        const panel = cut('<div id="lp-gallery-panel"', '<!-- Monitor panel').replace('style="display:none; margin-top:16px;"', 'style="margin:24px;"');
        await page.route('https://qa.test/', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body style="font-family:Segoe UI,sans-serif;background:#f4f6fb"><style>' + css + '</style>' + panel }));
        await page.goto('https://qa.test/');
        await page.evaluate(() => {
            window.io = { puts: [], dels: [], toasts: [], doc: null, denyPut: false };
            const thumb = n => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 280"><rect width="200" height="280" fill="#fff"/><rect x="14" y="14" width="172" height="40" fill="#0f766e"/><rect x="14" y="66" width="80" height="90" fill="#fde68a"/><rect x="106" y="66" width="80" height="90" fill="#bae6fd"/><rect x="14" y="170" width="172" height="12" fill="#cbd5e1"/><rect x="14" y="192" width="140" height="12" fill="#cbd5e1"/><text x="20" y="42" font-size="18" fill="#fff">' + n + '</text></svg>');
            window.adminApp = { storage: () => ({ ref: p => ({
                put: async (f, meta) => { if (window.io.denyPut) { const e = new Error('User does not have permission'); e.code = 'storage/unauthorized'; throw e; } window.io.puts.push([p, meta.contentType]); return { ref: { getDownloadURL: async () => thumb(window.io.puts.length) } }; },
                delete: async () => { window.io.dels.push(p); } }) }) };
            const snap = rows => ({ forEach: f => rows.forEach(r => f({ id: r.id, data: () => r.d })) });
            const meta = { get: async () => ({ exists: !!window.io.doc, data: () => window.io.doc }) };
            window.db = {
                collection: c => c === '_meta' ? { doc: () => meta }
                    : c === 'cases' ? { orderBy: () => ({ limit: () => ({ get: async () => snap([{ id: 'c1', d: { caseCardImage: { downloadUrl: thumb('C'), caseId: '27442', disease: 'GI' } } }]) }) }) }
                    : { get: async () => snap(c === 'drug_codex' ? [{ id: 'd1', d: { genericName: 'Omeprazole', pkVisual: { downloadUrl: thumb('D'), style: 'admet' } } }] : c === 'disease_codex' ? [{ id: 'x1', d: { diseaseName: 'GERD', pathoVisual: { downloadUrl: thumb('X') } } }] : []) },
                runTransaction: async fn => fn({ get: async r => r.get(), set: (r, d) => { window.io.doc = Object.assign({}, window.io.doc, d); } })
            };
            window.dxaEscapeHtml = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
            window.showToast = t => window.io.toasts.push(t);
            window.glcCostFmt = () => '';
        });
        await page.addScriptTag({ content: lib });
        await page.addScriptTag({ content: cut('        async function mgwLoadCodexGallery()', '        // V102.345: a kept clip') + cut('        async function mgwDownloadGalleryItem(', '        // =====') });
        await page.evaluate(() => mgwLoadCodexGallery());

        // the chip rail has 📰 RJ right after All; the form is closed
        assert.deepEqual(await page.$$eval('#mgw-gallery-filter [data-filter]', bs => bs.map(b => b.dataset.filter)), ['all', 'rj', 'disease', 'drug', 'case', 'clip']);
        assert.equal(await page.$eval('#mgw-rj-form', f => f.hidden), true);
        // board cards: ink border + hard shadow + a colour mat per kind
        const look = await page.$$eval('#mgw-gallery-grid .mgw-card', cs => cs.map(c => { const s = getComputedStyle(c), m = getComputedStyle(c.querySelector('.cv')); return [c.querySelector('.cv').className, s.borderTopWidth, s.boxShadow.includes('4px 4px 0px'), m.backgroundColor]; }));
        assert.deepEqual(look, [['cv case', '2px', true, 'rgb(255, 201, 51)'], ['cv disease', '2px', true, 'rgb(31, 179, 122)'], ['cv drug', '2px', true, 'rgb(61, 107, 255)']], 'case · disease · drug cards');

        // ＋ RJ → form → upload
        await page.click('#mgw-rj-add-btn');
        assert.deepEqual(await page.evaluate(() => [document.getElementById('mgw-rj-form').hidden, document.getElementById('mgw-rj-add-btn').getAttribute('aria-expanded')]), [false, 'true']);
        const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
        // a storage rules deploy that has not happened yet → a plain line in the form, nothing stored
        await page.evaluate(() => { window.io.denyPut = true; });
        await page.setInputFiles('#mgw-rj-file', { name: 'a.png', mimeType: 'image/png', buffer: png });
        await page.fill('#mgw-rj-no', 'RJ-261214-01'); await page.fill('#mgw-rj-title', '<b>สมุนไพรแก้หวัด</b>'); await page.selectOption('#mgw-rj-status', 'owner');
        await page.click('#mgw-rj-save');
        await page.waitForFunction(() => /storage rules/.test(document.getElementById('mgw-rj-msg').textContent));
        assert.equal(await page.evaluate(() => window.io.doc), null, 'nothing written when the upload is refused');
        await page.evaluate(() => { window.io.denyPut = false; });
        await page.click('#mgw-rj-save');
        await page.waitForSelector('#mgw-gallery-grid [data-rj]');
        const up = await page.evaluate(() => ({ puts: window.io.puts, items: window.io.doc.items, hidden: document.getElementById('mgw-rj-form').hidden, toast: window.io.toasts.slice(-1)[0], title: document.getElementById('mgw-rj-title').value }));
        assert.match(up.puts[0][0], /^rj-posts\/[0-9a-f]{64}\.png$/); assert.equal(up.puts[0][1], 'image/png');
        assert.equal(up.items.length, 1); assert.deepEqual([up.items[0].no, up.items[0].title, up.items[0].status, up.items[0].path], ['RJ-261214-01', '<b>สมุนไพรแก้หวัด</b>', 'owner', up.puts[0][0]]);
        assert.deepEqual([up.hidden, up.title], [true, ''], 'the form closes and clears'); assert.match(up.toast, /📰/);
        // the tile: first in the grid, number pill, the title as text (not markup), status pill = the stored one
        const tile = await page.$eval('#mgw-gallery-grid > :first-child', t => ({ rj: !!t.dataset.rj, no: t.querySelector('.no').textContent, nm: t.querySelector('.nm').textContent, bold: !!t.querySelector('.nm b'), st: t.querySelector('select.st').value, mat: getComputedStyle(t.querySelector('.cv')).backgroundColor, stBg: getComputedStyle(t.querySelector('select.st')).backgroundColor }));
        assert.deepEqual(tile, { rj: true, no: 'RJ-261214-01', nm: '<b>สมุนไพรแก้หวัด</b>', bold: false, st: 'owner', mat: 'rgb(255, 111, 168)', stBg: 'rgb(255, 201, 51)' });
        // the same picture again replaces its own entry (content-addressed), a second picture adds one
        await page.click('#mgw-rj-add-btn'); await page.setInputFiles('#mgw-rj-file', { name: 'a.png', mimeType: 'image/png', buffer: png }); await page.fill('#mgw-rj-title', 'Folic acid'); await page.click('#mgw-rj-save');
        await page.waitForFunction(() => window.io.doc.items.length === 1 && window.io.doc.items[0].title === 'Folic acid');
        await page.click('#mgw-rj-add-btn'); await page.setInputFiles('#mgw-rj-file', { name: 'b.jpg', mimeType: 'image/jpeg', buffer: Buffer.concat([png, Buffer.from('x')]) }); await page.fill('#mgw-rj-title', 'สีเสมหะ'); await page.fill('#mgw-rj-no', 'RJ-2'); await page.click('#mgw-rj-save');
        await page.waitForFunction(() => window.io.doc.items.length === 2 && document.querySelectorAll('#mgw-gallery-grid [data-rj]').length === 2);
        assert.match(await page.evaluate(() => window.io.puts.slice(-1)[0][0]), /\.jpg$/);
        // a PDF is refused with a plain line
        await page.click('#mgw-rj-add-btn'); await page.setInputFiles('#mgw-rj-file', { name: 'c.pdf', mimeType: 'application/pdf', buffer: png }); await page.fill('#mgw-rj-title', 'pdf'); await page.click('#mgw-rj-save');
        await page.waitForFunction(() => /PNG/.test(document.getElementById('mgw-rj-msg').textContent));
        await page.click('#mgw-rj-add-btn');

        // 📰 RJ chip = only the posts; the count follows
        await page.click('#mgw-gallery-filter [data-filter="rj"]');
        assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#mgw-gallery-grid > *').length, document.querySelectorAll('#mgw-gallery-grid [data-rj]').length, document.getElementById('mgw-gallery-count').textContent]), [2, 2, '2 images']);
        // status pill saves on change
        await page.selectOption('#mgw-gallery-grid [data-rj] select.st', 'published');
        await page.waitForFunction(() => window.io.doc.items.some(x => x.status === 'published'));
        assert.equal(await page.$eval('#mgw-gallery-grid [data-rj] select.st', s => s.value + '|' + getComputedStyle(s).backgroundColor), 'published|rgb(31, 179, 122)');
        // 🗑 asks inside the tile; Cancel keeps it; Delete removes the entry, then the file
        await page.click('#mgw-gallery-grid [data-rj] .del'); await page.click('#mgw-gallery-grid [data-rj] [data-cancel]');
        assert.equal(await page.evaluate(() => window.io.doc.items.length), 2);
        const gone = await page.$eval('#mgw-gallery-grid [data-rj]', t => t.dataset.rj);
        await page.click('#mgw-gallery-grid [data-rj] .del'); await page.click('#mgw-gallery-grid [data-rj] [data-go]');
        await page.waitForFunction(() => window.io.doc.items.length === 1 && document.querySelectorAll('#mgw-gallery-grid [data-rj]').length === 1);
        assert.deepEqual(await page.evaluate(() => window.io.dels.map(p => p.slice(9, 73))), [gone], 'its own file is deleted');
        await page.click('#mgw-gallery-filter [data-filter="all"]');
        assert.equal(await page.$$eval('#mgw-gallery-grid > *', a => a.length), 4, 'RJ + case + disease + drug');
        if (process.env.RJ_SHOT) await page.screenshot({ path: process.env.RJ_SHOT, fullPage: true });
        // phone width: nothing runs off the side
        await page.setViewportSize({ width: 390, height: 800 });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390), '390 px: no sideways scroll');
        console.log('PASS: rj-gallery-qa — rules admin-only, form checks, upload (content-addressed, refused upload writes nothing, PDF refused), board cards with a colour mat per kind, 📰 RJ chip, status pill saves, 🗑 asks in the tile, title escaped, 390 px');
    } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
