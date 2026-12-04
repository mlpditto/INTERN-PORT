/* V101.459 🕒 game patch dates (owner 2026-12-04: "อยากให้มี shadow เล็กๆ แจ้งวันที่อัพเดต patch ของแต่ละเกมด้วยครับ"; format "Update 261203";
   + "ปรับให้แต่ละเกมมีเลข version"): each tile of the PC 🎮 Games section (#section-games) gets one small faint line under its
   subtitle — "v1.12 · Update 261203": the game's version and the day of its last patch as YYMMDD (Bangkok), the same text in every
   language. Within the last 3 days the line is tinted a little. game-patch.json { key: { date, v } } is made at deploy by
   scripts/game-patch-gen.cjs (the commits that touched the game's own files; docs/features/game-patch.md). Fetched once (with the page version), kept in memory; no file / a bad file / file:// = no line, no error. Only the
   section tiles — not the phone row, not the 🎮 menu. window.GamePatch. */
(function () {
    'use strict';
    var data = null, asked = null, FRESH_DAYS = 3;
    function version() { var m = /V\d+\.\d+/.exec(document.title || ''); return m ? m[0] : ''; }
    /** "2026-12-03" → "261203" */
    function yymmdd(d) { var m = /^(\d{2})(\d{2})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? m[2] + m[3] + m[4] : ''; }
    /** today in Bangkok as a day number */
    function today() { return Math.floor((Date.now() + 7 * 3600e3) / 864e5); }
    function dayNo(d) { var t = Date.parse(d + 'T00:00:00Z'); return isFinite(t) ? Math.floor(t / 864e5) : NaN; }
    function paint() {
        if (!data) return;
        var tiles = document.querySelectorAll('#section-games .gs-tile');
        for (var i = 0; i < tiles.length; i++) {
            var el = tiles[i], m = /^gs-([a-z0-9]+)$/.exec(el.id || ''), g = m && data[m[1]], d = g && g.date, s = yymmdd(d), t = el.querySelector('.t');
            var v = g && /^v\d+\.\d+$/.test(g.v) ? g.v + ' · ' : '';
            var line = el.querySelector('.gs-up');
            if (!s || !t) { if (line) line.remove(); continue; }
            if (!line) { line = document.createElement('span'); line.className = 'gs-up'; t.appendChild(line); }
            line.textContent = v + 'Update ' + s;
            var age = today() - dayNo(d);
            line.classList.toggle('gs-up-new', age >= 0 && age < FRESH_DAYS);
        }
    }
    function load() {
        if (asked) return asked;
        if (location.protocol === 'file:' || typeof fetch !== 'function') { asked = Promise.resolve(null); return asked; }
        asked = fetch('game-patch.json?v=' + encodeURIComponent(version()))
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (j) { data = j && typeof j === 'object' && !Array.isArray(j) ? j : null; paint(); return data; })
            .catch(function () { data = null; return null; });
        return asked;
    }
    /** only where the section is on screen (≥ 768 px); a phone that never shows it never asks */
    function start() {
        if (!document.getElementById('section-games')) return;
        var mq = window.matchMedia ? window.matchMedia('(min-width: 768px)') : null;
        if (!mq || mq.matches) { load(); return; }
        var on = function () { if (mq.matches) load(); };
        if (mq.addEventListener) mq.addEventListener('change', on); else if (mq.addListener) mq.addListener(on);
    }
    window.GamePatch = { load: load, paint: paint, yymmdd: yymmdd, data: function () { return data; } };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
