/* V102.743 — 🪪 Profile edits on the admin Dashboard (owner 2026-12-12 "User แก้ Profile ควรมี log ให้ ADMIN ทราบ"):
   one card under the 🎮 card reading profile_change_logs (written server-side by the users/{userId} trigger, admin read only —
   see docs/features/profile-change-log.md). Header pills = today's edits (🪪 n) and today's ⚠️ suspicious ones; a chip rail
   👀 ทั้งหมด │ ⚠️ 1d · 7d · 30d; tap a row's 👤 name to see only that user (a ✕ chip clears it). A row: 🕒 when · 👤 target ·
   editor (name + a grey type pill: anon / LINE / Google / admin / server) · field: old → new per changed field; a suspicious row
   gets a red left edge + ⚠️ whose hover lists the reasons. Queries stay on the two composite indexes (userId+at, suspicious+at);
   user ∧ suspicious filters userId server-side and suspicious client-side. Shown once a read succeeds (an empty log still shows —
   the admin must see the log is live); hidden on a failed read; 5-min throttle via the quizzes onSnapshot. window.profileLog. */
(function () {
    'use strict';
    var DAY = 864e5, LIMIT = 200, last = 0, rows = null, susOnly = false, days = 7, user = null, today = null;
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function ms(at) { return at && typeof at.toMillis === 'function' ? at.toMillis() : at && at.seconds ? at.seconds * 1000 : +at || 0; }
    function pad(n) { return ('0' + n).slice(-2); }
    function when(at) { var d = new Date(ms(at)); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
    function midnight() { var d = new Date(Date.now()); d.setHours(0, 0, 0, 0); return d; }
    var TYPE = { anonymous: 'anon', line: 'LINE', google: 'Google', admin: 'admin', server: 'server' };
    function val(v) { v = v == null || v === '' ? '—' : String(v); return v.length > 60 ? v.slice(0, 59) + '…' : v; }
    function rowHtml(r) {
        var ch = (r.changes || []).map(function (c) {
            return '<div class="pc"><b>' + esc(c.field) + '</b>: <s>' + esc(val(c.before)) + '</s> → ' + esc(val(c.after)) + '</div>';
        }).join('');
        var sus = r.suspicious ? '<span class="pw" tabindex="0" title="' + esc((r.reasons || []).join(' · ') || 'suspicious') + '">⚠️</span>' : '';
        return '<tr' + (r.suspicious ? ' class="sus"' : '') + '><td class="tm">' + esc(when(r.at)) + sus + '</td>' +
            '<td><button type="button" class="pu" onclick="profileLog.user(' + esc(JSON.stringify(r.userId)) + ')" title="ดูเฉพาะคนนี้ · 이 사용자만" aria-label="ดูเฉพาะ ' + esc(r.targetName || r.userId) + '">👤 ' + esc(r.targetName || r.userId || '…') + '</button></td>' +
            '<td>' + esc(r.editorName || r.editorUid || '…') + ' <span class="pt">' + esc(TYPE[r.editorType] || r.editorType || '?') + '</span></td>' +
            '<td class="cg">' + (ch || '—') + '</td></tr>';
    }
    function chip(on, click, label, title) { return '<button type="button" class="pl-chip' + (on ? ' on' : '') + '" onclick="profileLog.' + click + '"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + label + '</button>'; }
    function html() {
        var list = (rows || []).filter(function (r) { return !susOnly || r.suspicious; });
        var h = '<div class="pl-h">🪪 Profile edits' +
            (today ? ' <span class="pill" title="แก้โปรไฟล์วันนี้ · 오늘 수정">🪪 ' + today.n + '</span>' +
                (today.sus ? ' <span class="pill red" title="เข้าข่ายสวมรอยวันนี้ (ดูเหตุผลที่ ⚠️ ของแถว)">⚠️ ' + today.sus + '</span>' : '') : '') + '</div>';
        h += '<div class="pl-chips" role="group" aria-label="Filter">' +
            chip(!susOnly, "sus(false)", 'ทั้งหมด', 'ทุกการแก้ · 전체') + chip(susOnly, "sus(true)", '⚠️', 'เฉพาะที่เข้าข่ายสวมรอย · 의심스러운 수정만') +
            [1, 7, 30].map(function (d) { return chip(days === d, 'days(' + d + ')', d + 'd', 'ย้อนหลัง ' + d + ' วัน'); }).join('') +
            (user ? chip(true, "user(null)", '👤 ' + esc((list[0] && list[0].targetName) || user) + ' ✕', 'เลิกกรองคนนี้ · 필터 해제') : '') + '</div>';
        if (!list.length) return h + '<div class="pl-z">ยังไม่มีการแก้โปรไฟล์' + (susOnly ? 'ที่เข้าข่าย' : '') + 'ในช่วงนี้</div>';
        h += '<table class="pl-t"><thead><tr><th>🕒</th><th>👤 ถูกแก้</th><th>ผู้แก้</th><th>ฟิลด์: เดิม → ใหม่</th></tr></thead><tbody>' +
            list.map(rowHtml).join('') + '</tbody></table>';
        if (list.length >= LIMIT) h += '<div class="pl-z">แสดง ' + LIMIT + ' รายการล่าสุด</div>';
        return h;
    }
    function render() {
        var el = document.getElementById('pcl-admin');
        if (!el) return;
        if (rows === null) { el.hidden = true; return; }
        el.innerHTML = html(); el.hidden = false;
    }
    function query() {
        var q = db.collection('profile_change_logs');
        if (user) q = q.where('userId', '==', user);               // (userId, at) index; suspicious filters client-side
        else if (susOnly) q = q.where('suspicious', '==', true);   // (suspicious, at) index
        return q.where('at', '>=', new Date(Date.now() - days * DAY)).orderBy('at', 'desc').limit(LIMIT).get();
    }
    function load() {
        query().then(function (s) { rows = s.docs.map(function (d) { return d.data(); }); render(); })
            .catch(function () { rows = null; render(); });
        db.collection('profile_change_logs').where('at', '>=', midnight()).limit(500).get()
            .then(function (s) {
                var n = 0, sus = 0; s.docs.forEach(function (d) { n++; if (d.data().suspicious) sus++; });
                today = { n: n, sus: sus }; render();
            }).catch(function () { /* keep the old pills */ });
    }
    function refresh(force) {
        if (typeof db === 'undefined' || !document.getElementById('pcl-admin')) return;
        if (!force && Date.now() - last < 5 * 60000) return;
        last = Date.now();
        load();
    }
    window.profileLog = {
        refresh: refresh,
        sus: function (v) { susOnly = v; if (user) render(); else load(); },   // with a user filter ⚠️ is client-side — no re-read
        days: function (d) { days = d; load(); },
        user: function (u) { user = u; load(); },
        _set: function (l, t) { rows = l; today = t || today; render(); }
    };
})();
