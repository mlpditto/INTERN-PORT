/* V101.574 🫘 Kidney Rescue · ไตกู้ภัย · 신장 구조대 (K64, owner 2026-12-20 "ทำต่อ"; docs/features/kidney-rescue.md) — game 22, LV.1, solo.
   The game itself is public/kidney-rescue.html: the reviewed prototype v2 kept word for word (14 fictional cases, 8 a game, metformin
   and eGFR, 4 choices, every answer with its source; sources checked in docs/features/kidney-rescue-sources.md). This file only opens it:
   a full-screen sheet with a ✕ back bar and the page in an iframe, in the site's language (TH / EN / KO from lang-toggle.js's body classes;
   the page's own TH · EN · KO buttons still switch it). No score is saved or sent, no network call (V101.580: the page keeps only its 🔊 choice). Esc or ✕ closes and gives focus back.
   window.kidneyOpen / window.kidneyClose. */
(function () {
    'use strict';
    var VER = 'V101.580', ID = 'kidneyModal', back = null, prevOverflow = '', inerted = [];
    function lang() {
        var b = document.body || { classList: { contains: function () { return false; } } };
        return b.classList.contains('lang-kr-on') ? 'ko' : b.classList.contains('lang-th-on') ? 'th' : 'en';
    }
    var BACK = { th: 'กลับ', en: 'Back', ko: '뒤로' };
    function css() {
        if (document.getElementById('kidney-css')) return;
        var s = document.createElement('style'); s.id = 'kidney-css';
        s.textContent = '#' + ID + '{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;background:#fffaf0}'
            + '#' + ID + ' .kr-bar{display:flex;align-items:center;gap:8px;min-height:48px;padding:2px 8px;padding-top:max(2px,env(safe-area-inset-top));background:#085a5c;color:#fff;border-bottom:1px solid #0b7476}'
            + '#' + ID + ' .kr-x{flex:none;width:auto;margin:0;min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:0 10px;border:1px solid #ffffff73;border-radius:999px;background:transparent;color:#fff;font-size:15px;cursor:pointer}'
            + '#' + ID + ' .kr-x:focus-visible{outline:3px solid #ffc857;outline-offset:2px}'
            + '#' + ID + ' .kr-t{flex:1;min-width:0;font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
            + '#' + ID + ' iframe{flex:1;width:100%;border:0;display:block;background:#fffaf0}'
            + 'body:has(#' + ID + ') .xm-hint,body:has(#' + ID + ') .xm-hint-pulse{display:none!important}';   // a tap inside the iframe cannot reach christmas.js to hide its hint
        document.head.appendChild(s);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    function open() {
        if (document.getElementById(ID)) return;
        css(); back = document.activeElement; var L = lang();
        var m = document.createElement('div'); m.id = ID; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Kidney Rescue');
        m.innerHTML = '<div class="kr-bar"><button type="button" class="kr-x" id="kidney-close" aria-label="' + BACK[L] + '"><span aria-hidden="true">✕</span> ' + BACK[L] + '</button>'
            + '<span class="kr-t" title="Kidney Rescue · ไตกู้ภัย · 신장 구조대"><span aria-hidden="true">🫘</span> Kidney Rescue</span></div>'
            + '<iframe id="kidney-frame" title="Kidney Rescue" src="kidney-rescue.html?v=' + VER + '&lang=' + L + '"></iframe>';
        document.body.appendChild(m);
        // aria-modal: the page behind is inert while the sheet is open, so Tab and screen readers stay inside it
        inerted = Array.prototype.filter.call(document.body.children, function (el) { return el !== m && !el.inert && el.tagName !== 'SCRIPT'; });
        inerted.forEach(function (el) { el.inert = true; });
        prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
        document.getElementById('kidney-close').onclick = close;
        document.addEventListener('keydown', onKey, true);
        var f = document.getElementById('kidney-frame');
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
    window.kidneyOpen = open; window.kidneyClose = close;
})();
