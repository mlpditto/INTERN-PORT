// 🔒 PDPA name mask before AI (docs/features/pdpa-mask.md) — the admin side. The server (callAIProxy → piiMask) does the
// hiding and puts the names back; this file only knows which ✨ AI calls are masked and draws their three states:
//   busy(btn)          the one button state while it runs: "🔒 ⏳ model reading…"
//   line(pii)          the grey count line under a result ("" when nothing was hidden) · note(el, pii) puts it right after el
//                      · text(pii) the same words for a toast
//   offline(el, retry) the offline message with ↻ Retry, in el (or after it, for a textarea) · isOffline(err)
//                      · ask(retry) the same as a dialog, for a flow with no result box (OK = ↻ Retry)
// callUniversalAI reads FEATURES to turn the browser's direct-to-provider fallback off for these calls (fail closed).
(function () {
    'use strict';
    var FEATURES = [
        'case_review_ai', 'case_note_translate', 'case_card_ask', 'case_article',
        'lnr_ai_review',
        'reflective_feedback', 'writing_analysis', 'learning_entry', 'learning_summary',
        'case_to_quiz', 'laboon_brief', 'casecard_translate', 'casecard_prompt', 'casecard_image'
    ];
    var OFFLINE = '🔒 Name check is offline · AI not sent · try again in a minute';
    var BUSY = '🔒 ⏳ model reading…';

    // Remove known values before truncation, local inference or network I/O. Unlike NER this
    // also catches a bare bill number or the same patient repeated in an edited summary.
    function caseText(text, item) {
        const c = item || {};
        const normalize = v => String(v == null ? '' : v).normalize('NFC').replace(/[\u200b\ufeff]/g, '');
        const clean = v => normalize(v).trim();
        let out = normalize(text);
        const history = Array.isArray(c.editHistory) ? c.editHistory : [];
        const previous = key => history.filter(e => e && e.field === key).flatMap(e => [e.from, e.to]);
        const names = [c.customer, ...previous('customer')].map(clean).flatMap(name => {
            const bare = name.replace(/^(?:นางสาว|นาง|นาย|คุณ|น\.ส\.|ด\.ช\.|ด\.ญ\.|Mr\.|Mrs\.|Ms\.)\s*/i, '');
            return [name, bare, ...bare.split(/\s+/).filter(v => v.length >= 2)];
        });
        const refs = [c.caseId, c.caseIdPrev, c.caseGroup && c.caseGroup.base, ...previous('caseId')].map(clean);
        const values = [
            ...refs.concat(refs.map(v => v.replace(/^HN\s*[:#.-]?\s*(?=\d)/i, ''))).map(v => [v, '[case]']),
            ...names.map(v => [v, '[patient]']),
            ...[c.customerTel, c.email, c.phone, c.userId, c.displayName].map(clean).filter(v => v.length >= 2).map(v => [v, '[private]'])
        ];
        const seen = new Set();
        for (const [v, label] of values.sort((a, b) => b[0].length - a[0].length)) {
            if (!v || seen.has(v) || !/[\p{L}\d]/u.test(v)) continue;
            seen.add(v);
            let pattern = v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*');
            const digits = v.replace(/[\s/-]/g, '');
            if (/^\d{4,20}$/.test(digits)) pattern = digits.split('').join('[\\s/-]*');
            // A short ID must not replace the 2 inside "120". Likewise for Latin initials inside words.
            if (/^\d{1,3}$/.test(v)) pattern = '(?<!\\d)' + pattern + '(?!\\d)';
            if (/^[a-z]{1,3}$/i.test(v)) pattern = '\\b' + pattern + '\\b';
            out = out.replace(new RegExp(pattern, 'giu'), label);
        }
        // A labelled HN can also occur without a matching field in an imported note.
        return out.replace(/(?<![a-z])HN\s*[:：.#-]?\s*\d(?:[\d/-]*\d)?/gi, '[case]');
    }

    var css = document.createElement('style');
    css.textContent = '.pii-line{color:#9ca3af;font-size:11px;line-height:1.4;margin-top:4px}'
        + '.pii-off{color:#92400e;background:#fffbeb;border:1px solid #fcd34d;border-radius:8px;padding:6px 10px;font-size:12px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px}'
        + '.pii-retry{border:1px solid #f59e0b;background:#fff;color:#92400e;border-radius:999px;padding:2px 10px;font-weight:700;cursor:pointer}';
    (document.head || document.documentElement).appendChild(css);

    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
    // masked = a listed tag on a model that leaves this computer (an `ol/` Ollama model runs here and is not masked)
    function on(feature, model) { return FEATURES.indexOf(feature) >= 0 && !/^ol\//.test(String(model || '')); }
    // returns done(): puts the button's own content back, unless the caller has already redrawn it
    function busy(btn) {
        if (!btn) return function () {};
        var before = btn.innerHTML, anim = btn.style.animation;
        var t = btn.querySelector && btn.querySelector('.btn-text');
        (t || btn).textContent = BUSY;
        if (!t) btn.style.animation = 'none';   // a spinning icon button (🔍) must not spin the words
        return function () {
            if (String(btn.textContent).indexOf(BUSY) < 0) return;
            btn.innerHTML = before; btn.style.animation = anim;
        };
    }
    function counts(pii) {
        var p = pii || {}, n = function (k) { var v = Number(p[k]); return v > 0 ? v : 0; };
        return { names: n('names'), hn: n('hn'), id: n('id'), phone: n('phone') };
    }
    function parts(pii) {
        var c = counts(pii), en = [], th = [];
        if (c.names) { en.push(c.names + (c.names === 1 ? ' name' : ' names')); th.push('ชื่อ ' + c.names + ' จุด'); }
        if (c.hn) { en.push(c.hn + ' HN'); th.push('HN ' + c.hn + ' จุด'); }
        if (c.id) { en.push(c.id + ' ID'); th.push('เลขบัตร ' + c.id + ' จุด'); }
        if (c.phone) { en.push(c.phone + (c.phone === 1 ? ' phone' : ' phones')); th.push('โทร ' + c.phone + ' จุด'); }
        if (!en.length) return null;
        return { en: '🔒 ' + en.join(' · ') + ' hidden from the AI', th: 'ปิด' + (c.names ? '' : ' ') + th.join(' · ') + ' ก่อนส่ง AI' };
    }
    // the count line as plain text, for a toast ("" when nothing was hidden)
    function text(pii) { var p = parts(pii); return p ? p.en : ''; }
    function line(pii) {
        var p = parts(pii);
        return p ? '<div class="pii-line lang-no-toggle" title="' + esc(p.th) + '">' + esc(p.en) + '</div>' : '';
    }
    // no result box to draw in (a toast / alert flow): the offline message as a dialog, OK = ↻ Retry
    function ask(retry) {
        if (typeof confirm === 'function' && confirm(OFFLINE + '\n\n↻ Retry?') && typeof retry === 'function') setTimeout(retry, 0);   // after the caller's finally
        return true;
    }
    function clearAfter(el) {
        var nx = el && el.nextElementSibling;
        if (nx && nx.classList && (nx.classList.contains('pii-line') || nx.classList.contains('pii-off'))) nx.remove();
    }
    function note(el, pii) {
        if (!el) return;
        clearAfter(el);
        var h = line(pii);
        if (h) el.insertAdjacentHTML('afterend', h);
    }
    function isOffline(e) { return String((e && e.message) || e || '').indexOf(OFFLINE) >= 0; }
    function offline(el, retry) {
        if (!el) return false;
        var html = '<div class="pii-off" role="alert"><span>' + esc(OFFLINE) + '</span><button type="button" class="pii-retry">↻ Retry</button></div>';
        var box;
        if (/^(TEXTAREA|INPUT)$/.test(el.tagName)) {
            el.value = '';
            clearAfter(el);
            el.insertAdjacentHTML('afterend', html);
            box = el.nextElementSibling;
        } else {
            el.hidden = false;
            if (el.style && el.style.display === 'none') el.style.display = '';
            el.innerHTML = html;
            box = el.firstElementChild;
        }
        box.querySelector('.pii-retry').onclick = function () { box.remove(); if (typeof retry === 'function') retry(); };
        return true;
    }
    window.piiAi = { caseText: caseText, FEATURES: FEATURES, OFFLINE: OFFLINE, BUSY: BUSY, on: on, busy: busy, text: text, line: line, note: note, isOffline: isOffline, offline: offline, ask: ask };
})();
