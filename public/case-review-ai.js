// Admin ▸ Cases ▸ Review: the score modal checks the intern's Case with the LOCAL model (Ollama, `ol/local`) as soon as it opens.
// Nothing leaves this computer, and the prompt carries only the Note + disease + system (no name, no HN).
// Advisory only: a failed / slow / missing local AI never blocks Save Score. The score it suggests pre-fills the field only while untouched.
// V102.423: lean header (the model chip + 🔍 live on the title row, #case-review-ai-head); the findings below; the model ALSO drafts a short reply to the
// intern (what is missing / what to add) — it only fills the reply box when the admin presses ✨ Draft; nothing is sent or saved by the AI.
// V102.593 (owner): ONE model rail — the check uses the model picked in the Case Note's "Model" rail (#case-note-ai-model, the same one Translate
// uses); Ollama is just one vendor there. It never runs by itself: 🔍 beside Translate starts it. A failure is a small ⚠️ (the reason in its tooltip).
(function () {
    const MODEL = () => ((document.getElementById('case-note-ai-model') || {}).value || 'ol/local');
    const label = (id) => { const b = document.querySelector('#ecn-providers button[data-value="' + id + '"], #ecn-providers [data-model="' + id + '"]'); return (b && (b.getAttribute('aria-label') || b.textContent || '').trim()) || id; };
    const SCORES = [0.1, 0.2, 0.5];
    let run = 0;
    let abort = null;
    let draft = '';   // the model's reply for the intern, kept until the modal closes

    const box = () => document.getElementById('case-review-ai');
    const headEl = () => document.getElementById('case-review-ai-head');
    const esc = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s)) : String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'));
    const list = (v, n) => (Array.isArray(v) ? v : []).map(x => String(x == null ? '' : x).trim()).filter(Boolean).slice(0, n || 4);

    function buildPrompt(c) {
        return [
            'ROLE: clinical pharmacist reviewing an intern\'s patient Case note.',
            'Reply with PURE JSON only, no markdown. Write each item in the same language as the Note, 1-4 words each.',
            'Keys: ask (array, up to 4: what to ask the patient next), ddx (array, up to 4: conditions to consider),',
            'followUp (string: when to follow up, <= 8 words), meds (array, up to 4: drugs that may be relevant, including ones in the Note),',
            'missing (array, up to 4: information a complete Case note should have but this one does not, e.g. symptom duration, allergies, current drugs, age),',
            'privacy (string: a phrase in the Note that could identify the patient, or ""), score (0.1, 0.2 or 0.5: bonus for how complete and thoughtful the Note is),',
            'scoreWhy (string, <= 10 words),',
            'reply (string: a kind message to the INTERN who wrote the Note, in Thai, at most 3 short sentences: one thing done well, then exactly what to add or ask the patient next time — use the items in missing / ask; no score, no patient identifiers).',
            '',
            'Disease: ' + (c.disease || c.diseaseName || '-'),
            'System: ' + (c.diseaseSystemLabel || '-'),
            'Note: ' + String(c.note || '').slice(0, 1500)
        ].join('\n');
    }

    function parse(text) {
        if (typeof window.safeJsonParse === 'function') return window.safeJsonParse(text);
        return JSON.parse(String(text).replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim());
    }

    const row = (icon, title, inner, cls) => `<div class="crai-f${cls ? ' ' + cls : ''}" title="${esc(title)}"><i>${icon}</i>${inner}</div>`;
    const chips = (a) => `<span class="crai-c">${a.map(x => `<u>${esc(x)}</u>`).join('')}</span>`;

    // the privacy warning first (the one thing worth stopping for), then what is missing / to ask, then conditions + follow-up on ONE row, then drugs
    function render(d) {
        const out = [];
        const ask = list(d.ask), ddx = list(d.ddx), meds = list(d.meds), missing = list(d.missing);
        const follow = String(d.followUp || '').trim().slice(0, 80);
        const priv = String(d.privacy || '').trim().slice(0, 80);
        if (priv) out.push(row('🔒', 'อาจระบุตัวผู้ป่วยได้', `<span>${esc(priv)}</span>`, 'bad'));
        if (missing.length) out.push(row('📝', 'ข้อมูลที่ Note ยังขาด', chips(missing)));
        if (ask.length) out.push(row('❓', 'ควรซักถามเพิ่ม', chips(ask)));
        if (ddx.length || follow) out.push(row('🩺', 'โรคที่ควรนึกถึง · ระยะที่ควรติดตาม', (ddx.length ? chips(ddx) : '<span></span>') + (follow ? `<i title="ระยะที่ควรติดตาม">📅</i><span class="crai-fu">${esc(follow)}</span>` : '')));
        if (meds.length) out.push(row('💊', 'ยาที่อาจเกี่ยวข้อง', chips(meds)));
        return out.join('');
    }

    function applyScore(d) {
        const s = Number(d.score);
        if (!SCORES.includes(s)) return;
        const input = document.getElementById('case-review-score-input');
        const chip = document.querySelector('#ecn-score-rail .case-score-chip[data-score="' + s + '"], #caseReviewScoreModal .case-score-chip[data-score="' + s + '"]');
        if (chip) { chip.classList.add('ai'); chip.title = 'AI: ' + String(d.scoreWhy || '').slice(0, 80); }
        // only an untouched field (still the saved 0.0 / empty) is pre-filled — never overwrite what the admin typed
        if (input && !input.dataset.crTouched && (!input.value || Number(input.value) === 0) && typeof setCaseReviewScoreValue === 'function') setCaseReviewScoreValue(s);
    }

    // 🔍 only (the model is the rail's); running = 🔍 spins; a failure = ⚠️ beside it with the reason as its tooltip
    function head(state, why) {
        const h = headEl();
        const m = label(MODEL());
        const html = state === 'run'
            ? '<button type="button" class="dca-ai-review-btn crai-run" id="case-review-ai-btn" disabled title="Checking with ' + esc(m) + '…" aria-label="AI check running">🔍</button>'
            : '<button type="button" class="dca-ai-review-btn" id="case-review-ai-btn" title="AI check with ' + esc(m) + ' (the model in the rail)" aria-label="AI check">🔍</button>'
              + (state === 'err' ? '<span class="crai-warn" title="' + esc(why || 'The AI check failed') + ' — press 🔍 to try again" aria-label="AI check failed">⚠️</span>' : '');
        if (h) h.innerHTML = html;
        return '';
    }
    function replyDraft(d) {
        draft = String((d && d.reply) || '').replace(/\s+/g, ' ').trim().slice(0, 500);
        const b = document.getElementById('case-review-reply-draft'), t = document.getElementById('case-review-reply-toggle');
        if (b) { b.disabled = !draft; b.title = draft ? 'Fill the reply with the AI draft (you can edit it)' : 'The AI had no draft for this case'; }
        if (t) t.classList.toggle('has-draft', !!draft);
    }

    async function start(caseItem) {
        const el = box();
        if (!el) return;
        cancel();
        const mine = ++run;
        abort = new AbortController();
        draft = ''; replyDraft(null);
        const note = String((caseItem && caseItem.note) || '').trim();
        const btnHook = () => { const b = document.getElementById('case-review-ai-btn'); if (b) b.onclick = () => start(caseItem); };
        el.hidden = false;
        if (note.length < 10) { head('err', 'Note สั้นเกินไป · the note is too short'); el.hidden = true; btnHook(); return; }
        head('run'); el.innerHTML = '';
        try {
            const r = await window.callUniversalAI(MODEL(), buildPrompt(caseItem), true, null, '', { feature: 'case_review_ai', temperature: 0.2, maxTokens: 800, signal: abort.signal, piiBtn: document.getElementById('case-review-ai-btn') });
            if (mine !== run) return;
            const d = parse(r && r.text);
            if (!d || typeof d !== 'object') throw new Error('The model did not return JSON.');
            head('idle'); el.innerHTML = '<div class="crai-finds">' + render(d) + '</div>' + window.piiAi.line(r.pii);   // 🔒 PDPA grey line
            applyScore(d); replyDraft(d);
        } catch (e) {
            if (mine !== run || (e && e.reviewCancelled)) return;
            if (window.piiAi.isOffline(e)) { head('idle'); window.piiAi.offline(el, () => start(caseItem)); btnHook(); return; }   // 🔒 PDPA: AI not sent
            head('err', (e && e.message) || ''); el.hidden = true; el.innerHTML = '';
        }
        btnHook();
    }

    function cancel() { run++; if (abort) { try { abort.abort(); } catch (_) {} abort = null; } }

    function hide() {
        cancel();
        draft = '';
        const el = box();
        if (el) { el.hidden = true; el.innerHTML = ''; }
        const h = headEl(); if (h) h.innerHTML = '';
        const input = document.getElementById('case-review-score-input');
        if (input) delete input.dataset.crTouched;
        document.querySelectorAll('#ecn-score-rail .case-score-chip.ai, #caseReviewScoreModal .case-score-chip.ai').forEach(c => { c.classList.remove('ai'); c.removeAttribute('title'); });
        replyDraft(null);
    }

    // ✨ Draft: fill the reply box with the model's text (asks before replacing something the admin typed)
    function useDraft() {
        const t = document.getElementById('case-review-reply-text');
        if (!t || !draft) return false;
        if (t.value.trim() && t.value.trim() !== draft && typeof confirm === 'function' && !confirm('Replace your reply with the AI draft?')) return false;
        t.value = draft; t.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
    }

    document.addEventListener('input', (e) => { if (e.target && e.target.id === 'case-review-score-input') e.target.dataset.crTouched = '1'; });
    document.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('#caseReviewScoreModal .case-score-chip')) { const i = document.getElementById('case-review-score-input'); if (i) i.dataset.crTouched = '1'; } });

    // the sheet / modal opens: only the 🔍 is drawn, nothing runs until it is pressed
    function prime(caseItem) {
        hide();
        head('idle');
        const b = document.getElementById('case-review-ai-btn'); if (b) b.onclick = () => start(caseItem);
    }

    window.caseReviewAi = { start, prime, hide, buildPrompt, render, useDraft };
})();
