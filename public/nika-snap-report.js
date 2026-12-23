/* V102.746 — 💊 Label Snap · player reports on the Dashboard review queue (docs/features/label-snap.md S18g).
   The game's 🚩 form (S18c/S18d, PR #2666) writes docs into the existing `reports` collection with type 'snap_card';
   this file lists them per card next to the Access Requests section, with the status buttons รอดู · แก้แล้ว · ไม่แก้ (S18e).
   Player reports are an extra layer only — the cards keep their "ยังไม่ผ่านการตรวจ" banner until the real fact check (S14).
   Card names come from snap-cards.js (loaded lazily; until the game PR is merged the raw cardId shows instead).
   window.NikaSnapReport — started from admin.html's Firestore init. */
(function () {
    'use strict';

    var PART = { clue: '🏷️ คำใบ้ฉลาก', name: '💊 ชื่อยา', dose: '⚖️ ขนาดยา', tell: '🗣️ บอกคนไข้', other: '📌 อื่น ๆ' };
    var STATUS = ['รอดู', 'แก้แล้ว', 'ไม่แก้'];
    var ST_COLOR = { 'รอดู': '#d97706', 'แก้แล้ว': '#059669', 'ไม่แก้': '#64748b' };

    var dbRef = null, reports = [], open = {}, cardsTried = false;

    function tsMs(at) {
        if (!at) return 0;
        if (typeof at.toMillis === 'function') return at.toMillis();
        if (typeof at.seconds === 'number') return at.seconds * 1000;
        return +at || 0;
    }

    /** group the raw report docs per card: newest report first inside a card,
        cards with the most รอดู first (then the most recent report). */
    function groupReports(list) {
        var by = {};
        (list || []).forEach(function (r) {
            var k = String(r.cardId || '?');
            (by[k] = by[k] || []).push(r);
        });
        return Object.keys(by).map(function (k) {
            var rs = by[k].slice().sort(function (a, b) { return tsMs(b.at) - tsMs(a.at); });
            return {
                cardId: k,
                reports: rs,
                pending: rs.filter(function (r) { return r.status === 'รอดู'; }).length,
                last: tsMs(rs[0] && rs[0].at)
            };
        }).sort(function (a, b) { return (b.pending - a.pending) || (b.last - a.last); });
    }

    function esc(v) {
        if (typeof escapeHtml === 'function') return escapeHtml(v == null ? '' : String(v));
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function cardName(id) {
        try {
            var c = typeof window !== 'undefined' && window.SnapCards && window.SnapCards.get(id);
            return (c && c.th) ? c.th : id;
        } catch (e) { return id; }
    }

    /* The card data ships with the game's PR; until it is merged the request 404s and the raw ids show. */
    function loadCards() {
        if (cardsTried || (typeof window !== 'undefined' && window.SnapCards)) return;
        cardsTried = true;
        var s = document.createElement('script');
        s.src = 'snap-cards.js?v=V102.746';
        s.onload = render;
        s.onerror = function () { };
        document.head.appendChild(s);
    }

    function who(r) {
        var list = (typeof usersData !== 'undefined' && usersData) || [];
        var u = list.find ? list.find(function (x) { return x.id && x.id === r.userId; }) : null;
        if (u && u.displayName) return u.displayName;
        if (r.userId) return r.userId;
        return r.uid ? String(r.uid).slice(0, 6) + '…' : '?';
    }

    function fmtAt(r) {
        var ms = tsMs(r.at);
        return ms ? new Date(ms).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';
    }

    function statusBtns(r) {
        return STATUS.map(function (st) {
            var on = r.status === st, c = ST_COLOR[st];
            return '<button onclick="NikaSnapReport.setStatus(\'' + esc(r.id) + '\', \'' + st + '\')" ' +
                'style="border:1px solid ' + c + '; border-radius:10px; padding:2px 10px; font-size:0.78em; font-weight:800; cursor:pointer; ' +
                (on ? 'background:' + c + '; color:#fff;' : 'background:transparent; color:' + c + ';') + '">' + st + '</button>';
        }).join(' ');
    }

    function render() {
        var section = document.getElementById('snap-report-section');
        var box = document.getElementById('snap-report-list');
        var chip = document.getElementById('chip-snap');
        var count = document.getElementById('stat-snap-count');
        if (!section || !box) return;

        var groups = groupReports(reports);
        var pending = groups.reduce(function (n, g) { return n + g.pending; }, 0);

        if (!groups.length) {
            section.style.display = 'none';
            if (chip) chip.style.display = 'none';
            if (count) count.innerText = 0;
            if (typeof updateReviewQueueEmptyState === 'function') updateReviewQueueEmptyState();
            return;
        }
        loadCards();
        section.style.display = 'block';
        if (count) count.innerText = pending;
        if (chip) chip.style.display = pending ? 'flex' : 'none';
        if (typeof updateReviewQueueEmptyState === 'function') updateReviewQueueEmptyState();

        box.innerHTML = groups.map(function (g) {
            var opened = !!open[g.cardId];
            var head = '<button onclick="NikaSnapReport.toggle(\'' + esc(g.cardId) + '\')" ' +
                'style="width:100%; text-align:left; border:none; background:#fff1f2; border-radius:12px; padding:9px 12px; cursor:pointer; display:flex; align-items:center; gap:8px; font-weight:800; color:#9f1239;">' +
                '<span>' + (opened ? '▾' : '▸') + '</span><span>💊 ' + esc(cardName(g.cardId)) + '</span>' +
                '<span style="margin-left:auto; font-weight:700; font-size:0.82em; color:#be123c;">' +
                g.reports.length + ' รายงาน' + (g.pending ? ' · ⏳ ' + g.pending + ' รอดู' : ' · ✓') + '</span></button>';
            var rows = !opened ? '' : g.reports.map(function (r) {
                return '<div style="border-top:1px dashed #fecdd3; padding:8px 12px; font-size:0.88em;">' +
                    '<div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">' +
                    '<span style="background:#ffe4e6; color:#9f1239; border-radius:9px; padding:1px 8px; font-weight:800; font-size:0.85em;">' + (PART[r.part] || esc(r.part || '?')) + '</span>' +
                    '<b>' + esc(who(r)) + '</b>' +
                    '<small style="color:#94a3b8;">' + fmtAt(r) + ' · ' + esc(r.dataVer || '') + (r.lv ? ' · LV.' + esc(r.lv) : '') + '</small>' +
                    '<span style="margin-left:auto; display:flex; gap:5px;">' + statusBtns(r) + '</span></div>' +
                    '<div style="margin-top:4px; color:#334155; white-space:pre-wrap;">' + esc(r.text) + '</div>' +
                    (r.source ? '<div style="margin-top:2px; color:#64748b; font-size:0.85em;">📚 ' + esc(r.source) + '</div>' : '') +
                    '</div>';
            }).join('');
            return '<div style="border:1px solid #fecdd3; border-radius:12px; margin-bottom:8px; overflow:hidden;">' + head + rows + '</div>';
        }).join('');
    }

    function start(db) {
        if (!db || dbRef) return;
        dbRef = db;
        db.collection('reports').where('type', '==', 'snap_card').onSnapshot(function (s) {
            reports = s.docs.map(function (d) { var v = d.data(); v.id = d.id; return v; });
            render();
        }, function (e) {
            console.error('🔥 [Firestore Error] snap reports:', e);
        });
    }

    function setStatus(id, status) {
        if (STATUS.indexOf(status) < 0 || !dbRef) return;
        dbRef.collection('reports').doc(id).update({ status: status }).catch(function (e) {
            if (typeof showToast === 'function') showToast('เปลี่ยนสถานะไม่ได้: ' + (e && (e.code || e.message)));
        });
    }

    function toggle(cardId) { open[cardId] = !open[cardId]; render(); }

    var api = { start: start, setStatus: setStatus, toggle: toggle, _group: groupReports, _ts: tsMs, _part: PART, _status: STATUS, _render: render };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.NikaSnapReport = api;
})();
