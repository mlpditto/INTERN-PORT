/* V101.572 🚨 CODE ICH · กล่องฉุกเฉิน CODE ICH · 코드 ICH (owner 2026-12-20 "Ok"; docs/features/code-ich.md) — game 21, LV.1, solo.
   The game itself is public/code-ich.html: 3 fictional cases (warfarin ICH, a Thai hospital without 4F-PCC right away, one of three other
   anticoagulants), a 9-topic Smart Card and a debrief, all taken from the draft in docs/features/code-ich.md with the sources in
   docs/features/code-ich-sources.md (not yet pharmacist-reviewed: the page says so on every screen). This file only opens it: a full-screen
   sheet with a ✕ back bar and the page in an iframe, in the site's language (TH / EN / KO from lang-toggle.js's body classes; the page's own
   TH · EN · KO buttons still switch it). Nothing is saved, no score is sent, no network call. Esc or ✕ closes and gives focus back; while it
   is open the page behind is inert and christmas.js sees #ichModal (music pauses, no snow). window.ichOpen / window.ichClose. */
(function () {
    'use strict';
    var VER = 'V101.572', ID = 'ichModal', back = null, prevOverflow = '', inerted = [];
    function lang() {
        var b = document.body || { classList: { contains: function () { return false; } } };
        return b.classList.contains('lang-kr-on') ? 'ko' : b.classList.contains('lang-th-on') ? 'th' : 'en';
    }
    var BACK = { th: 'กลับ', en: 'Back', ko: '뒤로' };
    function css() {
        if (document.getElementById('ich-css')) return;
        var s = document.createElement('style'); s.id = 'ich-css';
        s.textContent = '#' + ID + '{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;background:#1a1626}'
            + '#' + ID + ' .ci-bar{display:flex;align-items:center;gap:8px;min-height:48px;padding:2px 8px;padding-top:max(2px,env(safe-area-inset-top));background:#110e1a;color:#f5f2fa;border-bottom:1px solid #4a3d5e}'
            + '#' + ID + ' .ci-x{flex:none;width:auto;margin:0;min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:0 10px;border:1px solid #4a3d5e;border-radius:999px;background:transparent;color:#f5f2fa;font-size:15px;cursor:pointer}'
            + '#' + ID + ' .ci-x:focus-visible{outline:3px solid #ffc857;outline-offset:2px}'
            + '#' + ID + ' .ci-t{flex:1;min-width:0;font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
            + '#' + ID + ' iframe{flex:1;width:100%;border:0;display:block;background:#1a1626}'
            + 'body:has(#' + ID + ') .xm-hint,body:has(#' + ID + ') .xm-hint-pulse{display:none!important}';   // a tap inside the iframe cannot reach christmas.js to hide its hint
        document.head.appendChild(s);
    }
    function onKey(e) {
        if (e.key !== 'Escape') return;
        try { var w = document.getElementById('ich-frame').contentWindow; if (w && w.ichCardOpen && w.ichCardOpen()) return; } catch (x) { /* other origin */ }   // Esc closes the 📋 Smart Card first
        close();
    }
    function open() {
        if (document.getElementById(ID)) return;
        css(); back = document.activeElement; var L = lang();
        var m = document.createElement('div'); m.id = ID; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'CODE ICH');
        m.innerHTML = '<div class="ci-bar"><button type="button" class="ci-x" id="ich-close" aria-label="' + BACK[L] + '"><span aria-hidden="true">✕</span> ' + BACK[L] + '</button>'
            + '<span class="ci-t" title="CODE ICH · กล่องฉุกเฉิน CODE ICH · 코드 ICH"><span aria-hidden="true">🚨</span> CODE ICH</span></div>'
            + '<iframe id="ich-frame" title="CODE ICH" src="code-ich.html?v=' + VER + '&lang=' + L + '"></iframe>';
        document.body.appendChild(m);
        // aria-modal: the page behind is inert while the sheet is open, so Tab and screen readers stay inside it
        inerted = Array.prototype.filter.call(document.body.children, function (el) { return el !== m && !el.inert && el.tagName !== 'SCRIPT'; });
        inerted.forEach(function (el) { el.inert = true; });
        prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
        document.getElementById('ich-close').onclick = close;
        document.addEventListener('keydown', onKey, true);
        var f = document.getElementById('ich-frame');
        f.addEventListener('load', function () { try { f.contentWindow.addEventListener('keydown', onKey, true); } catch (e) { /* other origin */ } f.focus(); });
    }
    function close() {
        var m = document.getElementById(ID); if (!m) return;
        m.remove(); document.body.style.overflow = prevOverflow;
        inerted.forEach(function (el) { el.inert = false; }); inerted = [];
        document.removeEventListener('keydown', onKey, true);
        if (back && back.focus) try { back.focus(); } catch (e) { /* gone */ }
        back = null;
    }
    window.ichOpen = open; window.ichClose = close;
})();
