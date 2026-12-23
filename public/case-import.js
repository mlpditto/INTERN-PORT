// V102.560: Import PDF into Alabasta. The file stays in this browser: the admin draws bars, the pages are flattened to new JPEGs, and only those go to be read.
// Nothing is kept but the text the admin approves. The card has no intern, so it is written as reviewed and carries no points.
// V102.794: the covering itself is case-cover.js: every page is covered or ticked, and the finished pictures are looked at before Send.
(function () {
    const MAX_PAGES = 6;
    const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const WARN = { hn: 'an HN', id: 'an ID number', email: 'an e-mail', phone: 'a phone number', name: 'a name', place: 'a hospital or clinic name' };
    const FLAG = { high: '▲ High', low: '▼ Low', limit: '● At limit' };
    let box, st = null, isOpen;

    const shell = html => { box = caseCover.shell(html); };
    function start() {
        isOpen = caseCover.open('<p class="cim-n">Pick a PDF. It stays in this browser. You cover private details next, and only the covered pages are sent.</p><input type="file" id="cim-file" accept="application/pdf">', '📄 Import PDF');
        document.getElementById('cim-file').onchange = e => { if (e.target.files[0]) load(e.target.files[0]); };
    }
    async function load(file) {
        const still = isOpen;
        shell('<p class="cim-n" role="status">Opening the PDF…</p>');
        try {
            const pages = await caseCover.pdfPages(await file.arrayBuffer(), MAX_PAGES);
            if (still()) caseCover.start({ pages, to: 'Google', send });
        } catch (e) {
            console.warn('case import', e && e.message);
            if (still()) shell(`<p class="cim-n">${e && e.pages ? `This PDF has ${Number(e.pages)} pages. The limit is ${MAX_PAGES}.` : 'Could not open this PDF.'}</p>`);
        }
    }
    async function send(images) {
        const still = isOpen;
        shell('<p class="cim-n" role="status">Reading the covered pages…</p>');
        try {
            const r = (await adminApp.functions().httpsCallable('importCaseRead', { timeout: 150000 })({ images })).data || {};
            if (!still()) return;
            if (!r.read) return caseCover.again();
            st = { read: r.read }; review();
        } catch (e) {
            console.warn('importCaseRead', e && e.message);
            if (still()) shell('<p class="cim-n">The pages could not be read. Please try again.</p>');
        }
    }
    function review() {
        const r = st.read, b = r.basics;
        const bits = [b.age && b.age + ' y', b.sex, b.heightCm && b.heightCm + ' cm', b.weightKg && b.weightKg + ' kg', b.bmi && 'BMI ' + b.bmi, b.bp && 'BP ' + b.bp, b.pulse && b.pulse + ' /min'].filter(Boolean);
        const warn = r.warnings.length ? `<p class="cim-warn">⚠️ This text may contain ${r.warnings.map(w => WARN[w] || w).join(', ')}. Go back and cover more; this card cannot be created.</p>` : '<p class="cim-ok">✓ No name, HN, ID, phone, e-mail or hospital found in the text.</p>';
        shell(`<label class="cim-t"><span>Title</span><input id="cim-title" maxlength="80" value="${esc(r.title)}"></label>
            <p class="cim-b">${esc(bits.join(' · '))}</p>
            ${r.labs.length ? `<table class="cim-lab"><thead><tr><th>Test</th><th>Result</th><th>Normal</th><th></th></tr></thead><tbody>${r.labs.map(l => `<tr class="cim-f-${esc(l.flag)}"><td>${esc(l.test)}</td><td>${esc(l.value)} ${esc(l.unit)}</td><td>${esc(l.range)}</td><td>${esc(FLAG[l.flag] || '')}</td></tr>`).join('')}</tbody></table><p class="cim-n">Flags come from the printed range, not from AI.</p>` : ''}
            ${r.notes.length ? `<ul class="cim-ul">${r.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
            ${r.sensitive.length ? `<label class="cim-s"><input type="checkbox" id="cim-sens"> Add ${r.sensitive.length} sensitive finding${r.sensitive.length > 1 ? 's' : ''} to the card (left out by default)</label>` : ''}
            ${warn}
            <div class="cim-a"><button type="button" id="cim-back">‹ Cover more</button><button type="button" class="cim-go" id="cim-make"${r.warnings.length ? ' disabled' : ''}>Create case card</button></div>`);
        box.querySelector('#cim-back').onclick = () => caseCover.again();
        box.querySelector('#cim-make').onclick = make;
    }
    function noteOf(r, withSensitive) {
        const b = r.basics, head = [b.age && 'Age ' + b.age, b.sex, b.heightCm && b.heightCm + ' cm', b.weightKg && b.weightKg + ' kg', b.bmi && 'BMI ' + b.bmi, b.bp && 'BP ' + b.bp, b.pulse && 'Pulse ' + b.pulse].filter(Boolean).join(' · ');
        const labs = r.labs.map(l => `${l.test}: ${l.value}${l.unit ? ' ' + l.unit : ''}${l.range ? ' (normal ' + l.range + ')' : ''}${FLAG[l.flag] ? ' ' + FLAG[l.flag] : ''}`);
        return [head].concat(labs, r.notes, withSensitive ? r.sensitive : []).filter(Boolean).join('\n');
    }
    async function make() {
        const r = st.read, btn = box.querySelector('#cim-make'), title = (box.querySelector('#cim-title').value || '').trim() || r.title;
        const sens = !!(box.querySelector('#cim-sens') || {}).checked;
        btn.disabled = true;
        try {
            const ts = firebase.firestore.FieldValue.serverTimestamp();
            await db.collection('cases').add({
                authUid: firebase.auth().currentUser.uid, userId: 'case-import', displayName: 'Imported case', pictureUrl: '',
                caseId: 'IMP-' + Date.now().toString(36).toUpperCase(), customer: '', customerTel: '',
                disease: title, diseaseSystemKey: null, diseaseSystemLabel: title, symptomTags: [],
                note: noteOf(r, sens), caseLabs: r.labs, importedFrom: 'pdf', importedBy: ALLOWED_EMAIL || 'admin',
                status: 'reviewed', isArchived: false, adminBonus: 0, timestamp: ts, reviewedAt: ts
            });
            caseCover.close();
            if (typeof showToast === 'function') showToast('Case card created: ' + title);
        } catch (e) { console.warn('case import save', e && e.message); btn.disabled = false; alert('Could not save the card.'); }
    }
    window.caseImport = { start, noteOf };
    document.addEventListener('DOMContentLoaded', () => {
        const near = document.getElementById('alabasta-status-rejected');
        if (!near) return;
        const b = document.createElement('button');
        b.type = 'button'; b.id = 'alabasta-import-pdf'; b.className = 'alabasta-filter-pill'; b.textContent = '📄 Import PDF'; b.title = 'Import a report as a case card. Private details are covered in this browser first.';
        b.onclick = start;
        near.after(b);
    });
})();
