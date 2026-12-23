// V102.794: 🖍 cover before AI. One tool for Import PDF (case-import.js) and for the file an intern attached to a Case (case-file-review.js).
// The file stays in this browser. Every page needs a bar or a tick that it holds nothing private, then every finished picture is looked at,
// and only those exact pictures are handed to send(). A page that was not checked cannot go out.
(function () {
    const SCALE = 1.6, SIDE = 1900, QUALITY = [0.82, 0.7, 0.6, 0.5], MAX_B64 = 2 * 1024 * 1024, MAX_TOTAL = 18 * 1024 * 1024;   // the same limits as functions/case-file-read.js
    const kept = {};   // bars of a file closed halfway: this tab's memory only, never the pictures
    let box, st = null, opening = null;

    function shell(html, title) {
        if (!box) { box = document.createElement('dialog'); box.id = 'cim-box'; box.className = 'lang-no-toggle'; box.addEventListener('close', () => { if (!box.open) wipe(); });   // Esc; the event is late, so a box opened again in between is left alone
            document.body.append(box); }
        if (title) box.dataset.title = title;
        box.innerHTML = '<div class="cim-h"><b></b><button type="button" class="cim-x" aria-label="Close">×</button></div>' + html;
        box.querySelector('.cim-h b').textContent = box.dataset.title || '';
        box.querySelector('.cim-x').onclick = close;
        if (!box.open) box.showModal();
        return box;
    }
    function free(pages) { pages.forEach(p => { p.canvas.width = p.canvas.height = 0; }); }
    function wipe() {   // the pages leave memory with the box
        if (st) free(st.pages);
        st = null; opening = null; box.innerHTML = '';
    }
    function close() { if (box && box.open) { box.close(); wipe(); } }
    async function pdfPages(data, max) {
        if (pdfjsLib.GlobalWorkerOptions) pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        const pdf = await pdfjsLib.getDocument({ data, isEvalSupported: false }).promise;
        try {
            if (pdf.numPages > max) throw Object.assign(new Error('too long'), { pages: pdf.numPages });
            const pages = [];
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i), one = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: Math.min(SCALE, SIDE / Math.max(one.width, one.height)) }), canvas = document.createElement('canvas');
                canvas.width = vp.width; canvas.height = vp.height;
                await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
                pages.push({ canvas, bars: [], clear: false });
            }
            return pages;
        } finally { pdf.destroy(); }
    }
    async function photoPages(blob) {
        const img = await createImageBitmap(blob), k = Math.min(1, SIDE / Math.max(img.width, img.height)), canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * k); canvas.height = Math.round(img.height * k);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        img.close();
        return [{ canvas, bars: [], clear: false }];
    }
    // o: { pages, to: who reads them, key: keep the bars under this name, send: async images => {} }
    function start(o) {
        const old = o.key && kept[o.key];
        if (old && old.length === o.pages.length) o.pages.forEach((p, i) => Object.assign(p, old[i]));
        st = { ...o, at: 0 };
        cover();
    }
    const done = p => p.bars.length > 0 || p.clear;
    function keep() { if (st.key) kept[st.key] = st.pages.map(p => ({ bars: p.bars, clear: p.clear })); }
    const nav = (n, note) => `<div class="cim-pg"><button type="button" id="cim-prev" aria-label="Previous page"${st.at ? '' : ' disabled'}>‹</button><span>Page ${st.at + 1} / ${n}</span><button type="button" id="cim-next" aria-label="Next page"${st.at < n - 1 ? '' : ' disabled'}>›</button><small>${note}</small></div>`;
    function wireNav(paint) {
        box.querySelector('#cim-prev').onclick = () => { st.at--; paint(); box.scrollTop = 0; };
        box.querySelector('#cim-next').onclick = () => { st.at++; paint(); box.scrollTop = 0; };
    }

    function cover() {
        keep();
        const p = st.pages[st.at], n = st.pages.length, left = st.pages.map((x, i) => (done(x) ? 0 : i + 1)).filter(Boolean);
        shell(`<p class="cim-n">Drag to cover: name, HN, address, phone, doctor, signature, <b>hospital name</b> and <b>stamp</b>. Tap a bar to remove it.</p>
            ${nav(n, p.bars.length + (p.bars.length === 1 ? ' bar' : ' bars'))}
            <div class="cim-stage" id="cim-stage"></div>
            <label class="cim-s"><input type="checkbox" id="cim-clear"${p.clear ? ' checked' : ''}${p.bars.length ? ' disabled' : ''}> Page ${st.at + 1} has nothing private</label>
            <div class="cim-a"><span class="cim-left" role="status">${left.length ? 'Still to check: page ' + left.join(', ') : ''}</span><button type="button" class="cim-go" id="cim-look"${left.length ? ' disabled' : ''}>Look before sending</button></div>`);
        const stage = box.querySelector('#cim-stage');
        p.canvas.className = 'cim-page'; stage.append(p.canvas);
        paintBars(stage, p);
        const rel = e => { const r = p.canvas.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; };
        let from = null, live = null;
        stage.onpointerdown = e => {
            if (e.target.closest('.cim-bar')) return;
            e.preventDefault(); from = rel(e); live = { x: from.x, y: from.y, w: 0, h: 0 };
            stage.setPointerCapture(e.pointerId);
        };
        stage.onpointermove = e => {
            if (!from) return;
            const at = rel(e);
            live = { x: Math.min(from.x, at.x), y: Math.min(from.y, at.y), w: Math.abs(at.x - from.x), h: Math.abs(at.y - from.y) };
            paintBars(stage, p, live);
        };
        stage.onpointerup = () => {
            if (!from) return;   // a tap on a bar: its own click removes it
            if (live.w > 0.01 && live.h > 0.005) { p.bars.push(live); p.clear = false; }
            from = null; live = null;
            cover();
        };
        wireNav(cover);
        box.querySelector('#cim-clear').onchange = e => { p.clear = e.target.checked; cover(); };
        box.querySelector('#cim-look').onclick = look;
    }
    function paintBars(stage, p, live) {
        stage.querySelectorAll('.cim-bar').forEach(b => b.remove());
        p.bars.concat(live ? [live] : []).forEach((b, i) => {
            const el = document.createElement('button');
            el.type = 'button'; el.className = 'cim-bar'; el.setAttribute('aria-label', 'Remove this bar');
            el.style.cssText = `left:${b.x * 100}%;top:${b.y * 100}%;width:${b.w * 100}%;height:${b.h * 100}%`;
            el.onclick = () => { p.bars.splice(i, 1); cover(); };
            stage.append(el);
        });
    }
    // a new canvas: the bars are burnt in, and a JPEG has no text layer to read under them
    function flatten(p, quality) {
        const c = document.createElement('canvas'), x = c.getContext('2d');
        c.width = p.canvas.width; c.height = p.canvas.height;
        x.drawImage(p.canvas, 0, 0);
        x.fillStyle = '#000';
        p.bars.forEach(b => x.fillRect(b.x * c.width, b.y * c.height, b.w * c.width, b.h * c.height));
        return c.toDataURL('image/jpeg', quality).split(',')[1];
    }
    function look() {
        if (!st.pages.every(done)) return;
        let images;
        for (const q of QUALITY) {
            images = st.pages.map(p => flatten(p, q));
            if (images.every(s => s.length <= MAX_B64) && images.reduce((a, s) => a + s.length, 0) <= MAX_TOTAL) break;
            images = null;
        }
        if (!images) return shell('<p class="cim-n">This file is too large to send. Open it to read it yourself.</p>');
        const seen = new Set();
        st.at = 0;
        const paint = () => {
            seen.add(st.at);
            const all = seen.size === images.length;
            shell(`<p class="cim-n">Exactly these pictures go to <b id="cim-to"></b>. Check that nothing private is left.</p>
                ${nav(images.length, '')}
                <div class="cim-stage cim-final"><img class="cim-page" alt="Page ${st.at + 1} as it will be sent" src="data:image/jpeg;base64,${images[st.at]}"></div>
                <div class="cim-a"><span class="cim-left" role="status">${all ? '' : 'Look at every page first'}</span><button type="button" id="cim-back">‹ Cover more</button><button type="button" class="cim-go" id="cim-send"${all ? '' : ' disabled'}>Send ${images.length === 1 ? '1 page' : images.length + ' pages'}</button></div>`);
            box.querySelector('#cim-to').textContent = st.to;
            wireNav(paint);
            box.querySelector('#cim-back').onclick = () => { st.at = 0; cover(); };
            box.querySelector('#cim-send').onclick = () => st.send(images);
        };
        paint();
    }
    window.caseCover = {
        shell, pdfPages, photoPages, start, close,
        again() { if (st) { st.at = 0; cover(); } },
        // open() → a token: false once this opening was closed, so a slow load never brings the box back
        open(html, title) { const mine = {}; shell(html, title); opening = mine; return () => opening === mine && box.open; }
    };
})();
