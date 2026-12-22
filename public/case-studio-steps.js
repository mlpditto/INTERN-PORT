// Split Studio, ONE page (V102.408): the summary + source on the left; the image settings, the preview and the actions on the right.
// There are no steps to switch: Generate rebuilds the prompt if the summary changed, then makes the image; Save draft opens once an image exists.
// The generation / save / refine functions in admin.html are untouched — this file only arranges them.
document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('alabastaCaseCardModal');
    if (!root) return;
    const find = selector => root.querySelector(selector);
    const byId = suffix => document.getElementById('alabasta-case-card-' + suffix);
    root.classList.add('case-studio-stepped', 'lang-no-toggle');
    const inputs = find('.case-studio-inputs');
    const summary = byId('safe-summary');
    const prompt = byId('prompt');
    const left = document.createElement('div');
    left.className = 'case-studio-panel';
    inputs.append(left);
    left.append(byId('step-1'), byId('step-2'), find('.alabasta-casecard-details'));   // V102.416: summary → prompt (the thing to edit before Generate) → source details
    const preview = find('.case-studio-preview');
    const settings = find('.case-studio-settings');
    const chips = [...settings.querySelectorAll('#alabasta-case-card-quick-rail button[data-value]')];   // V102.592: the model chips only — image-model-prices.js adds 3 vendor-logo buttons to this rail (they were the blank first pill)
    // the <select>s stay as hidden value holders every other line reads; the visible controls are chip rails (quiz-cover look)
    const model = document.createElement('select');
    model.id = 'case-studio-image-model';
    chips.forEach(chip => model.add(new Option(chip.textContent, chip.dataset.value)));
    const mode = document.createElement('select');
    mode.id = 'case-studio-mode';
    [['ai', 'AI image'], ['html-overlay', 'Illustration + HTML']].forEach(([value, label]) => mode.add(new Option(label, value)));
    model.hidden = mode.hidden = true;
    const layout = document.createElement('select');
    layout.id = 'case-studio-layout';
    [['infographic', 'Case infographic'], ['lifestyle', 'Lifestyle triggers'], ['symptoms', 'Symptoms + body'], ['selfcare', 'Self-care'], ['minimal', 'Minimal']].forEach(([value, label]) => layout.add(new Option(label, value)));
    layout.hidden = true;
    settings.innerHTML = '<h4>Image</h4><div class="cs-grp"><span class="cs-lbl" id="cs-layout-lbl">Template</span><div class="cs-seg" role="radiogroup" aria-labelledby="cs-layout-lbl"></div></div><div class="cs-grp"><span class="cs-lbl" id="cs-mode-lbl">Mode</span><div class="cs-seg" role="radiogroup" aria-labelledby="cs-mode-lbl"></div></div><div class="cs-grp"><span class="cs-lbl" id="cs-model-lbl" title="Image model">Model</span><div class="cs-seg" role="radiogroup" aria-labelledby="cs-model-lbl"></div></div>';
    settings.append(layout, mode, model);
    const [layoutRail, modeRail, modelRail] = settings.querySelectorAll('.cs-seg');
    const ownerOf = id => (/gemini|nano/i.test(id) ? 'gemini' : /muse/i.test(id) ? 'meta' : /gpt|openai/i.test(id) ? 'openai' : /grok/i.test(id) ? 'grok' : '');
    const seg = (rail, items, pick) => items.forEach(([value, label, title, pending]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.dataset.value = value; b.title = title || label; b.setAttribute('role', 'radio');
        if (pending) { b.dataset.apiPending = pending; b.setAttribute('aria-disabled', 'true'); }
        const owner = pick.logos && ownerOf(value);
        if (owner) { const logo = document.createElement('span'); logo.className = 'cs-logo'; logo.dataset.owner = owner; logo.setAttribute('aria-hidden', 'true'); b.append(logo); }
        b.append(label);
        if (pick.logos && /^(gemini-|as\/)/.test(value)) { b.dataset.bill = 'google'; b.title += window.CREDIT_TIP || ''; }   // V102.528: the credits dot (text-ai-chips.css)
        b.onclick = () => { if (busy || b.dataset.apiPending || pick.sel.value === value) return; pick.sel.value = value; pick.sel.onchange(); };
        rail.append(b);
    });
    seg(layoutRail, [
        ['infographic', '📊 Case', 'Title, history, symptoms, callouts and recommendations as real text; no person drawn'],
        ['lifestyle', '🍽️ Lifestyle', 'A grid of 4-6 tiles: one trigger from the case per tile, icon + short label (teal / amber, white)'],
        ['symptoms', '🫃 Symptoms', 'A body-area schematic with callouts to the symptoms; the right third left empty for your text'],
        ['selfcare', '✅ Self-care', 'Six plain-language self-care tiles (3x2); the advice is written by the model — review it'],
        ['minimal', '✨ Minimal', 'Icons and a short title only']
    ], { sel: layout });
    seg(modeRail, [['ai', 'AI image', 'AI image — AI draws the whole image'], ['html-overlay', 'HTML', 'Illustration + HTML — AI draws the illustration; the title and tags are real HTML text']], { sel: mode });
    // V102.417 lean: one single line of short names (the logo says the family — Gemini ◆ 3 · 2 Lite · Pro, OpenAI Flare · Sunburst, Grok; the full name is the tooltip)
    const fullName = Object.fromEntries(chips.map(chip => [chip.dataset.value, chip.textContent.trim()]));
    const SHORT = { 'as/gemini-nano-banana-3': '3', 'as/gemini-3.1-flash-lite-image': '2 Lite', 'as/gemini-3-pro-image': 'Pro', 'mm/muse-image-2.0': 'Image 2', 'gpt-image-2.6-flare': 'Flare', 'gpt-image-2.6-sunburst': 'Sunburst', 'or/x-ai/grok-imagine-image-2.0': 'Grok 2.0' };
    seg(modelRail, chips.map(chip => [chip.dataset.value, SHORT[chip.dataset.value] || chip.textContent.trim(), chip.textContent.trim() + ' (' + chip.dataset.value + ')', chip.dataset.apiPending || '']), { sel: model, logos: true });
    // V102.429 (style 5, mockup pick 2026-10-26): one logo per maker, that maker's models as plain chips beside it (Gemini · OpenAI · Grok)
    [...modelRail.querySelectorAll('button')].forEach(b => {
        const logo = b.querySelector('.cs-logo'), owner = logo ? logo.dataset.owner : '';
        let group = modelRail.lastElementChild;
        if (!group || !group.classList.contains('cs-maker') || group.dataset.owner !== owner) {
            group = document.createElement('span'); group.className = 'cs-maker'; group.dataset.owner = owner;
            if (logo) group.append(logo);
            modelRail.append(group);
        } else if (logo) logo.remove();
        group.append(b);
    });
    modeRail.parentElement.classList.add('cs-mode-inline');   // the Mode switch sits on the "Image" heading row
    // only one fold open at a time (Prompt | Source & advanced details) — opening one closes the other, so the left column never doubles in height
    const folds = [byId('step-2'), find('.alabasta-casecard-details')];
    folds.forEach(f => f.addEventListener('toggle', () => { if (f.open) folds.forEach(o => { if (o !== f) o.open = false; }); }));
    model.onchange = () => { switchAndRegenerateAlabastaCaseCard(model.value, false); render(); };
    const rebuildNow = () => run(async () => { await rebuildAlabastaCaseCardPromptFromInputs({ quiet: true }); reviewed = summary.value; });   // the prompt differs per layout: rebuilt now, so an edit made after the switch is kept
    mode.onchange = () => { selectCaseCardCompositeMode(mode.value); layout.value = getCaseCardLayout(); render(); rebuildNow(); };
    layout.onchange = () => { selectCaseCardLayout(layout.value); render(); rebuildNow(); };
    // V102.416: a one-line hint under the model rail, a ★ on the model suggested for the chosen template (never switches by itself), and
    // 👍 / 👎 on the finished image → counted per model + template in _meta/case_card_feedback (admin-only doc, no rules change) and shown as "👍 n/m here".
    // The hints / suggestions come from an outside model comparison — expectations, not measurements of ours; our own votes replace them over time.
    const HINTS = {
        'gpt-image-2.6-sunburst': 'Most accurate text · a little slower',
        'gpt-image-2.6-flare': 'Fast drafts · quality close to Sunburst',
        'as/gemini-3-pro-image': 'High quality · slower and pricier',
        'as/gemini-nano-banana-3': 'Good all-round · fast enough',
        'as/gemini-3.1-flash-lite-image': 'Fastest of the Google models · lower quality',
        'or/x-ai/grok-imagine-image-2.0': 'About 1 minute · needs OpenRouter credit',
        'mm/muse-image-2.0': 'New · cheapest · Thai text untested'   // V102.776
    };
    const SUGGEST = { infographic: 'gpt-image-2.6-sunburst', lifestyle: 'as/gemini-nano-banana-3', symptoms: 'as/gemini-3-pro-image', selfcare: 'gpt-image-2.6-flare', minimal: 'as/gemini-nano-banana-3' };
    const hintEl = document.createElement('div');
    hintEl.className = 'cs-model-hint'; hintEl.setAttribute('aria-live', 'polite');
    modelRail.after(hintEl);
    const fbKey = s => String(s).replace(/[^\w-]/g, '_');
    const fbRef = () => (typeof db !== 'undefined' && db && typeof firebase !== 'undefined') ? db.collection('_meta').doc('case_card_feedback') : null;
    let tally = {};
    // V102.592: a renamed model keeps the votes of the one it replaced (GPT Image 2.5 → 2.6, Grok Imagine Quality → 2.0)
    const PREV = { 'gpt-image-2.6-flare': 'gpt-image-2.5-flare', 'gpt-image-2.6-sunburst': 'gpt-image-2.5-sunburst', 'or/x-ai/grok-imagine-image-2.0': 'or/x-ai/grok-imagine-image-quality' };
    const votes = id => { let up = 0, down = 0; [id, PREV[id]].filter(Boolean).forEach(m => { const t = (tally.tally || {})[fbKey(m)] || {}; Object.keys(t).forEach(k => { up += (t[k] || {}).up || 0; down += (t[k] || {}).down || 0; }); }); return { up, down }; };
    const rateRow = document.createElement('div');
    rateRow.className = 'cs-rate'; rateRow.hidden = true;
    rateRow.innerHTML = '<span>Rate this image</span><button type="button" data-vote="up" title="Good — counted for this model" aria-label="Like this image">👍</button><button type="button" data-vote="down" title="Not good — counted for this model" aria-label="Dislike this image">👎</button>';
    byId('image-download').before(rateRow);   // V102.428: 👍 / 👎 sit in the bar on the image, beside ⬇ PNG
    let lastGen = null, voted = false;
    async function loadTally() {
        const ref = fbRef(); if (!ref) return;
        try { const snap = await ref.get(); tally = (snap && snap.exists && snap.data()) || {}; render(); } catch (e) { console.warn('[case-card] feedback tally unavailable:', e && e.message); }
    }
    rateRow.onclick = async e => {
        const btn = e.target.closest('[data-vote]');
        if (!btn || voted || !lastGen) return;
        voted = true; render();
        const verdict = btn.dataset.vote, k = fbKey(lastGen.model);
        tally.tally = tally.tally || {}; const m = tally.tally[k] = tally.tally[k] || {}; const l = m[lastGen.layout] = m[lastGen.layout] || {}; l[verdict] = (l[verdict] || 0) + 1;
        render();
        const ref = fbRef(); if (!ref) return;
        try { await ref.set({ tally: { [k]: { [lastGen.layout]: { [verdict]: firebase.firestore.FieldValue.increment(1) } } }, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }); }
        catch (err) { console.warn('[case-card] feedback not saved:', err && err.message); }
    };
    const actions = find('.alabasta-casecard-action-group.final');
    const generate = byId('generate-btn');
    const save = byId('save-btn');
    const status = document.createElement('div');
    status.className = 'case-studio-workflow-status'; status.setAttribute('role', 'status');
    preview.prepend(settings);
    // V102.428 (lean A, mockup pick 2026-10-26): ONE screen, no scroll. The header is one line (title · case # · privacy · ✕ /
    // Save draft / Generate), so the footer goes; its message line moves under the summary. The status line lives in the bar on
    // the image and only speaks when the image is stale (the pill already says Generating / Ready).
    const header = find('.alabasta-casecard-header');
    const idChip = document.createElement('span');
    idChip.className = 'cs-idc'; idChip.hidden = true;
    header.querySelector('.alabasta-casecard-title').after(idChip);
    const idBadge = byId('id-badge');
    // V102.447 (owner): the intern who sent the case — their LINE picture (or an initial) sits beside the case number
    const avatar = document.createElement('span');
    avatar.className = 'cs-av'; avatar.hidden = true;
    idChip.before(avatar);
    const caseUser = () => {
        try {
            const c = typeof getAlabastaCaseById === 'function' ? getAlabastaCaseById(byId('id').value) : null;
            return c ? ((typeof usersData !== 'undefined' && Array.isArray(usersData) ? usersData : []).find(u => u && u.id === c.userId) || { displayName: c.displayName || '' }) : null;
        } catch (e) { return null; }
    };
    const paintAvatar = () => {
        const u = idChip.hidden ? null : caseUser(), name = u && String(u.displayName || '').trim();
        avatar.hidden = !u || (!u.pictureUrl && !name);
        if (avatar.hidden) { avatar.replaceChildren(); return; }
        avatar.title = name || '';
        const initial = document.createElement('span'); initial.textContent = [...(name || '?')][0] || '?';
        if (u.pictureUrl) {
            const img = document.createElement('img');
            img.src = u.pictureUrl; img.alt = ''; img.referrerPolicy = 'no-referrer'; img.loading = 'lazy';
            img.onerror = () => avatar.replaceChildren(initial);
            avatar.replaceChildren(img);
        } else avatar.replaceChildren(initial);
    };
    // V102.592 (owner): the header chip also shows the case no. as soon as "Patient agreed" is ticked (before any image), not only after Generate
    const consentNo = () => {
        const box = document.getElementById('alabasta-case-card-consent'); if (!box || !box.checked) return '';
        const item = typeof getAlabastaCaseById === 'function' ? getAlabastaCaseById((byId('id') || {}).value || '') : null;
        const no = String((item && (item.caseGroup && item.caseGroup.base || item.caseId)) || '').trim();
        return no ? '#' + no : '';
    };
    const syncId = () => { const t = (!idBadge.hidden && idBadge.textContent) || consentNo(); idChip.textContent = t; idChip.hidden = !t; paintAvatar(); };
    window.paintCaseCardConsentNo = () => syncId();
    new MutationObserver(syncId).observe(idBadge, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    header.append(actions);
    inputs.append(byId('meta'));
    byId('image-status').after(status);
    // V102.418: the things to do, in order, as numbers on the headings (a guide on ONE page — nothing to switch)
    byId('step-1').querySelector('label').dataset.n = '1'; settings.querySelector('h4').dataset.n = '2';
    let busy = false, generated = '', reviewed = '';
    const snapshot = () => JSON.stringify([summary.value, prompt.value, model.value, mode.value, layout.value]);
    function render() {
        const stale = generated && generated !== snapshot();
        const overlay = mode.value === 'html-overlay';   // illustration only → always the minimal layout
        [[layoutRail, layout], [modeRail, mode], [modelRail, model]].forEach(([rail, select]) => rail.querySelectorAll('button').forEach(b => {
            const on = b.dataset.value === select.value;
            b.setAttribute('aria-checked', on ? 'true' : 'false'); b.classList.toggle('active', on); b.disabled = busy || (select === layout && overlay);
        }));
        modelRail.querySelectorAll('button').forEach(b => {
            const id = b.dataset.value, sug = SUGGEST[layout.value] === id, v = votes(id);
            b.classList.toggle('cs-sug', sug);
            const tip = (fullName[id] || id) + (HINTS[id] ? ' — ' + HINTS[id] : '') + (sug ? ' · ★ suggested for this template' : '') + (v.up + v.down ? ' · 👍 ' + v.up + '/' + (v.up + v.down) + ' here' : '') + (b.dataset.bill === 'google' ? (window.CREDIT_TIP || '') : '');   // V102.528
            b.title = b.dataset.apiPending ? b.dataset.apiPending + ' — ' + tip : tip;
        });
        const cur = votes(model.value);
        hintEl.textContent = (HINTS[model.value] || '') + (SUGGEST[layout.value] === model.value ? ' · ★ suggested for this template' : '') + (cur.up + cur.down ? ' · 👍 ' + cur.up + '/' + (cur.up + cur.down) + ' here' : '');
        rateRow.hidden = !generated || !!stale || busy || !lastGen || voted;
        save.hidden = !generated;
        generate.disabled = busy; save.disabled = busy || !!stale;
        if (!busy) { generate.textContent = generated ? 'Regenerate image' : 'Generate image'; save.textContent = 'Save draft'; }
        status.textContent = busy ? 'Working…' : stale ? 'Settings changed — generate a new image.' : generated ? 'Ready for review' : 'Generate & review';
        status.dataset.state = busy ? 'busy' : stale ? 'stale' : generated ? 'ready' : 'idle';
        promptPeek.textContent = prompt.value.trim().split('\n')[0];
        root.classList.toggle('case-studio-busy', busy);
    }
    async function run(task) {
        if (busy) return;
        busy = true; render();
        try { await task(); } catch (error) { byId('meta').textContent = 'Unable to complete action: ' + error.message; }
        finally { busy = false; render(); }
    }
    generate.onclick = () => run(async () => {
        if (!summary.value.trim()) { byId('meta').textContent = 'Enter a case summary to continue.'; return; }
        if (summary.value !== reviewed) { await rebuildAlabastaCaseCardPromptFromInputs({ quiet: true }); reviewed = summary.value; }
        const previousImage = byId('image-preview').getAttribute('src');
        const previousDownload = byId('image-download').getAttribute('href');
        const success = await generateAlabastaCaseCardImage();
        if (success) { generated = snapshot(); lastGen = { model: model.value, layout: layout.value }; voted = false; }
        else {
            if (previousImage) byId('image-preview').src = previousImage;
            else byId('image-wrap').style.display = 'none';
            byId('image-download').href = previousDownload || '#';
            byId('image-status').textContent = previousImage ? 'Previous image · generation failed' : 'Generation failed';
        }
    });
    save.onclick = () => run(() => saveAlabastaCaseCardScaffold());
    find('.casecard-inline-tools button').onclick = () => run(async () => {
        await rebuildAlabastaCaseCardPromptFromInputs(); reviewed = summary.value;
    });
    byId('refine-btn').onclick = () => run(() => refineAlabastaCaseCardPromptWithSelectedModel());
    summary.removeAttribute('onblur');
    summary.addEventListener('input', render); prompt.addEventListener('input', render);
    // V102.414: "the patient agreed" — saved on the case by admin.html; the summary is rebuilt under the looser rule
    const consentRow = document.createElement('label');
    consentRow.className = 'cs-consent';
    consentRow.title = 'Tick only when the patient agreed to share the workplace name and exact dates. Saved on this case; the summary is rebuilt from the original note.';
    consentRow.innerHTML = '<input type="checkbox" id="alabasta-case-card-consent"><span>Patient agreed · workplace + dates may appear</span>';
    byId('step-1').querySelector('.alabasta-casecard-note').after(consentRow);
    // V102.438 (owner): the medicine that was dispensed, in its own field — typed by the admin, saved on the case, and written onto the card
    const dispRow = document.createElement('label');
    dispRow.className = 'cs-disp';
    dispRow.title = 'The medicine dispensed to the patient (generic name). Saved on this case and shown on the card; leave empty to show none.';
    dispRow.innerHTML = '<span>💊 Dispensed</span><input type="text" id="alabasta-case-card-dispensed" maxlength="80" autocomplete="off" placeholder="Generic name + strength · e.g. ibuprofen 400 mg">';
    consentRow.after(dispRow);
    dispRow.querySelector('input').onchange = () => run(() => rebuildAlabastaCaseCardPromptFromInputs({ quiet: true }));
    const consentBox = consentRow.querySelector('input');
    consentBox.onchange = () => {
        const want = consentBox.checked;
        run(async () => { const done = typeof window.onCaseCardConsentChange === 'function' ? await window.onCaseCardConsentChange(want) : false; if (done === false) consentBox.checked = !want; else reviewed = ''; window.paintCaseCardConsentNo(); });
    };
    window.resetCaseStudioSteps = () => {
        generated = ''; reviewed = summary.value; lastGen = null; voted = false;
        model.value = byId('model').value; mode.value = getCaseCardCompositeMode(); layout.value = getCaseCardLayout();
        byId('step-2').open = false; find('.alabasta-casecard-details').open = false; payEl.hidden = true; techBtn.textContent = TECH; render();
    };
    find('.alabasta-casecard-subtitle').textContent = 'Review the summary, pick a model, then generate.';
    find('.alabasta-casecard-badge').textContent = '🛡 Privacy';   // V102.592 (owner): the green pill already says OK — no ✓
    find('.alabasta-casecard-badge').title = 'Privacy checked · no identifiers should appear in the summary or image prompt · ตรวจข้อมูลระบุตัวบุคคลในสรุปและภาพอีกครั้งก่อนบันทึก';
    byId('step-1').querySelector('label').textContent = 'Anonymized summary';
    byId('step-1').querySelector('.alabasta-casecard-note').textContent = 'Check accuracy and remove identifying details before generating.';
    // the two folds read as one-line rows: an icon, the name, then a peek at what is inside
    const promptPeek = document.createElement('span');
    promptPeek.className = 'cs-peek';
    byId('step-2').querySelector('summary').replaceChildren('✎ Prompt', promptPeek);
    byId('step-2').querySelector('summary').title = 'เปิดดูหรือแก้ไขพรอมป์ต์';
    byId('step-2').querySelector('.alabasta-casecard-note').textContent = 'Optional: edit the prompt before generating.';
    find('.alabasta-casecard-details-kicker span').textContent = 'Source';
    find('.alabasta-casecard-details-kicker').insertAdjacentHTML('beforeend', '<span class="cs-peek">category · image brief · original note</span>');
    find('.alabasta-casecard-details-summary').title = 'ดูข้อมูลต้นฉบับ หมวดหมู่ และข้อมูลประกอบ';
    ['taxonomy', 'safe-payload', 'original'].forEach((id, i) => { root.querySelector(`label[for="alabasta-case-card-${id}"]`).textContent = ['Taxonomy summary', 'Safe payload', 'Original note'][i]; });
    find('#alabasta-case-card-image-wrap > label').textContent = 'Image preview';
    byId('regenerate-btn').hidden = true;
    byId('image-download').title = 'ดาวน์โหลดภาพเป็นไฟล์ PNG';
    generate.title = 'สร้างภาพจากสรุปและพรอมป์ต์ปัจจุบัน'; save.title = 'บันทึกสรุปและพรอมป์ต์ ส่วนไฟล์ภาพให้ดาวน์โหลด PNG';
    // V102.403: Category chips (Korean = its own toggle, off by default) + a readable "what the image will follow" list.
    // The two textareas stay the data source for every other function (hidden); the technical JSON opens on a button.
    const KO = /[\u3131-\u318E\uAC00-\uD7A3]+/g;
    const noKo = s => String(s || '').replace(KO, '').replace(/\s+/g, ' ').trim();
    const taxEl = byId('taxonomy'), payEl = byId('safe-payload');
    const taxLabel = root.querySelector('label[for="alabasta-case-card-taxonomy"]'), payLabel = root.querySelector('label[for="alabasta-case-card-safe-payload"]');
    taxEl.hidden = payEl.hidden = true;
    taxLabel.textContent = 'Category'; payLabel.textContent = 'What the image will follow';
    // V102.418: ONE flag chip cycles the Category language EN -> TH -> KR (English first); the saved taxonomy value is never touched.
    // Only the system name has three names (CASE_SYSTEM_BY_KEY); the symptom tags exist in English only.
    const LANGS = [['en', '\uD83C\uDDFA\uD83C\uDDF8', 'English'], ['th', '\uD83C\uDDF9\uD83C\uDDED', 'ไทย'], ['kr', '\uD83C\uDDF0\uD83C\uDDF7', '한국어']];
    let lang = 'en'; try { const s = localStorage.getItem('caseStudioLang'); if (LANGS.some(l => l[0] === s)) lang = s; } catch (e) {}
    const langBtn = document.createElement('button');
    langBtn.type = 'button'; langBtn.className = 'cs-lang-btn';
    const paintLang = () => {
        const i = LANGS.findIndex(l => l[0] === lang), nx = LANGS[(i + 1) % 3];
        langBtn.textContent = LANGS[i][1]; langBtn.dataset.lang = lang;
        langBtn.title = 'Category language: ' + LANGS[i][2] + ' — click for ' + nx[2]; langBtn.setAttribute('aria-label', langBtn.title);
    };
    paintLang();
    taxLabel.after(langBtn);
    const chipBox = document.createElement('div'); chipBox.className = 'cs-chips'; chipBox.setAttribute('aria-label', 'Category');
    taxEl.after(chipBox);
    const ing = document.createElement('ul'); ing.className = 'cs-ing';
    const TECH = 'View technical payload ›';
    const techBtn = document.createElement('button');
    techBtn.type = 'button'; techBtn.className = 'cs-tech-btn'; techBtn.textContent = TECH; techBtn.title = 'The exact JSON sent with the prompt (read-only)';
    techBtn.onclick = () => { payEl.hidden = !payEl.hidden; techBtn.textContent = payEl.hidden ? TECH : 'Hide technical payload ‹'; };
    payEl.before(ing, techBtn);
    const count = document.createElement('span'); count.className = 'cs-count';
    byId('step-1').querySelector('label').append(count);
    const chip = (text, sys) => { const s = document.createElement('span'); s.className = 'cs-chip' + (sys ? ' sys' : ''); s.textContent = text; return s; };
    let chipState = { head: '', tags: [], key: '' };
    const sysName = () => {
        const names = ((window.CASE_SYSTEM_BY_KEY || {})[chipState.key] || {}).label || {};
        return (lang === 'th' ? names.th : lang === 'kr' ? (names.ko || (chipState.head.match(KO) || []).join(' ')) : names.en) || noKo(chipState.head) || chipState.head;
    };
    const renderChips = () => { const n = sysName(); chipBox.replaceChildren(...[n ? chip(n, true) : null, ...chipState.tags.map(t => chip(t))].filter(Boolean)); };
    langBtn.onclick = () => { lang = LANGS[(LANGS.findIndex(l => l[0] === lang) + 1) % 3][0]; try { localStorage.setItem('caseStudioLang', lang); } catch (e) {} paintLang(); renderChips(); };
    let edited = false;   // true once the admin types in the summary (programmatic fills fire no input event); a fresh case resets it
    const words = () => { const n = summary.value.trim().split(/\s+/).filter(Boolean).length; count.textContent = n ? n + (n === 1 ? ' word' : ' words') + (edited ? ' · edited' : '') : ''; };
    const origEl = byId('original');
    const fit = () => { origEl.style.height = 'auto'; origEl.style.height = Math.min(origEl.scrollHeight + 2, 360) + 'px'; };
    find('.alabasta-casecard-details').addEventListener('toggle', fit);
    window.renderCaseCardAdvanced = () => {
        edited = false;
        const raw = String(taxEl.value || '').trim(), cut = raw.indexOf(' - ');
        const head = cut < 0 ? raw : raw.slice(0, cut);
        const tags = cut < 0 ? [] : raw.slice(cut + 3).split(',').map(x => x.trim()).filter(Boolean);
        let p = {}; try { p = JSON.parse(payEl.value || '{}') || {}; } catch (e) {}
        chipState = { head, tags, key: String(p.primarySystemKey || '') }; renderChips();
        const rows = [];
        if (p.textContent && p.textContent.title) rows.push(['Title', noKo(p.textContent.title)]);
        if (Array.isArray(p.symptomTags) && p.symptomTags.length) rows.push(['Focus', p.symptomTags.join(' · ')]);
        if (p.stylePreset) rows.push(['Style', String(p.stylePreset)]);
        if (p.privacyStatus === 'patient_safe_anonymized') rows.push(['Privacy', 'Anonymized · patient-safe']);
        const no = (Array.isArray(p.negativePrompt) ? p.negativePrompt : []).map(x => String(x).replace(/^no\s+/i, ''));
        if (no.length) rows.push(['Avoids', no.slice(0, 4).join(', '), no.slice(4)]);
        ing.replaceChildren(...rows.map(([k, v, rest]) => {
            const li = document.createElement('li'), s = document.createElement('b'); s.textContent = k + ': '; li.append(s, v);
            if (rest && rest.length) {
                const more = document.createElement('span'), btn = document.createElement('button'), label = '+' + rest.length + ' more';
                more.textContent = ', ' + rest.join(', '); more.hidden = true;
                btn.type = 'button'; btn.className = 'cs-more'; btn.textContent = label; btn.setAttribute('aria-expanded', 'false');
                btn.onclick = () => { more.hidden = !more.hidden; btn.textContent = more.hidden ? label : 'show less'; btn.setAttribute('aria-expanded', more.hidden ? 'false' : 'true'); };
                li.append(more, ' ', btn);
            }
            return li;
        }));
        words(); fit();
    };
    summary.addEventListener('input', () => { edited = true; words(); });
    // V102.435 (owner): the text Close button duplicated the ✕ (same handler) — the header keeps ✕ only
    actions.querySelector('[onclick="closeAlabastaCaseCardModal()"]').remove();
    find('.close-modal').title = 'ปิดหน้าต่าง';
    find('.casecard-inline-tools button').title = 'สร้างพรอมป์ต์ใหม่จากสรุปปัจจุบัน';
    find('.casecard-inline-tools button:nth-child(2)').title = 'คัดลอกพรอมป์ต์';
    byId('refine-btn').title = 'ใช้ AI ปรับปรุงพรอมป์ต์';
    byId('refine-model').title = 'เลือกโมเดลสำหรับปรับปรุงพรอมป์ต์';
    resetCaseStudioSteps(); renderCaseCardAdvanced(); loadTally();
});
