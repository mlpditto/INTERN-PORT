// 📰 Ranya Journal posts in the PONEGLYPH Gallery (admin V102.779, owner 2026-12-19: "งาน RJ มารวมใน PONEGLYPH ด้วย", upload button in admin).
// One picture per post: the file lives in Storage rj-posts/<sha256>.<ext> (admin only), the list in Firestore _meta/rj_gallery { items: [...] }.
// shortcut: one _meta doc holds the whole list (about 300 bytes a post), fine to ~1,000 posts; move to its own collection (needs a rules deploy) beyond that.
(function (root) {
    'use strict';
    var STATUS = [
        { id: 'draft', label: 'ร่าง' },
        { id: 'review', label: 'รอตรวจข้าม' },
        { id: 'owner', label: 'รอเจ้าของ' },
        { id: 'published', label: 'เผยแพร่แล้ว' }
    ];
    var EXT = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' };
    var MAX_BYTES = 10 * 1024 * 1024;   // same cap as storage.rules

    function statusOk(s) { return STATUS.some(function (x) { return x.id === s; }); }
    // What the admin typed → what is stored. Throws a short Thai message the form shows as is.
    function clean(f) {
        var no = String((f && f.no) || '').trim().slice(0, 24), title = String((f && f.title) || '').trim().slice(0, 80);
        if (!title) throw new Error('ใส่ชื่องาน');
        return { no: no, title: title, status: statusOk(f.status) ? f.status : 'draft' };
    }
    function checkFile(file) {
        if (!file) throw new Error('เลือกไฟล์รูป');
        if (!EXT[file.type]) throw new Error('รับเฉพาะ PNG · JPG · WebP');
        if (file.size > MAX_BYTES) throw new Error('ไฟล์เกิน 10 MB');
    }
    // Gallery items, newest first. A doc that is missing or broken gives an empty list.
    function toItems(data) {
        var list = (data && Array.isArray(data.items)) ? data.items : [];
        return list.filter(function (x) { return x && x.id && x.url; }).map(function (x) {
            return { type: 'rj', id: String(x.id), no: String(x.no || ''), name: String(x.title || '(untitled)'), url: String(x.url), path: String(x.path || ''),
                status: statusOk(x.status) ? x.status : 'draft', addedAt: String(x.addedAt || ''), fileBase: String(x.no || 'rj').replace(/[^\w.-]+/g, '_') || 'rj' };
        }).sort(function (a, b) { return b.addedAt.localeCompare(a.addedAt); });
    }

    function ref(db) { return db.collection('_meta').doc('rj_gallery'); }
    // Read-modify-write inside a transaction, so two tabs cannot drop each other's post.
    function change(db, fn) {
        return db.runTransaction(function (tx) {
            return tx.get(ref(db)).then(function (snap) {
                var d = snap.exists ? (snap.data() || {}) : {}, items = Array.isArray(d.items) ? d.items.slice() : [];
                tx.set(ref(db), { items: fn(items) }, { merge: true });
            });
        });
    }
    function load(db) { return ref(db).get().then(function (s) { return toItems(s.exists ? s.data() : null); }); }

    async function sha256Hex(file) {
        var buf = await root.crypto.subtle.digest('SHA-256', await file.arrayBuffer());
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    }
    // Upload the picture, then add the post. The same picture twice replaces its own entry (content-addressed id).
    async function add(db, storage, file, fields, now) {
        checkFile(file);
        var f = clean(fields), id = await sha256Hex(file), path = 'rj-posts/' + id + EXT[file.type];
        var snap = await storage.ref(path).put(file, { contentType: file.type });
        var url = await snap.ref.getDownloadURL();
        var entry = { id: id, no: f.no, title: f.title, status: f.status, url: url, path: path, addedAt: now || new Date().toISOString() };
        await change(db, function (items) { return items.filter(function (x) { return x && x.id !== id; }).concat([entry]); });
        return entry;
    }
    function setStatus(db, id, status) {
        if (!statusOk(status)) return Promise.reject(new Error('bad status'));
        return change(db, function (items) { return items.map(function (x) { return x && x.id === id ? Object.assign({}, x, { status: status }) : x; }); });
    }
    // The list entry goes first: a file left behind is harmless, an entry without its file is a broken tile.
    async function remove(db, storage, id, path) {
        await change(db, function (items) { return items.filter(function (x) { return x && x.id !== id; }); });
        if (/^rj-posts\/[a-f0-9]{64}\.(png|jpg|webp)$/.test(path || '')) await storage.ref(path).delete().catch(function () { });
    }

    function tileHtml(it, i, esc) {
        return '<div class="mgw-card" data-rj="' + esc(it.id) + '">'
            + '<a class="cv rj" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer" title="Open full size in a new tab">'
            + '<img src="' + esc(it.url) + '" loading="lazy" alt="' + esc(it.name) + '">'
            + (it.no ? '<span class="no">' + esc(it.no) + '</span>' : '') + '</a>'
            + '<div class="bd"><div class="nm" title="' + esc(it.name) + '">' + esc(it.name) + '</div>'
            + '<div class="rw"><select class="st ' + esc(it.status) + '" aria-label="สถานะ" onchange="mgwRjStatus(' + i + ', this.value)">'
            + STATUS.map(function (s) { return '<option value="' + s.id + '"' + (s.id === it.status ? ' selected' : '') + '>' + s.label + '</option>'; }).join('') + '</select>'
            + '<span class="bt"><button type="button" onclick="mgwDownloadGalleryItem(' + i + ')" title="Download">⬇</button>'
            + '<button type="button" class="del" onclick="mgwRjAskDelete(' + i + ')" title="Delete this post from the gallery" aria-label="Delete post">🗑</button></span></div>'
            + '</div></div>';
    }

    var api = { STATUS: STATUS, MAX_BYTES: MAX_BYTES, clean: clean, checkFile: checkFile, toItems: toItems, load: load, add: add, setStatus: setStatus, remove: remove, tileHtml: tileHtml };
    if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RjGallery = api;
})(typeof window !== 'undefined' ? window : globalThis);
