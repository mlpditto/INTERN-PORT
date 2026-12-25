// V102.272: admin Holidays — (1) the 🎌 panel beside the Event form (pick a country + year, load its list, tick the days interns should see, save one Firestore
// document per country and year: holidays/<CC>_<year>), and (2) the 🗓 "coming up" strip on the Dashboard (3 days back … 14 days ahead; health 🩺 and cat 🐱 days
// are shown to interns only after an admin approves them: holidays/OBS_<year>). Lists: Thailand = public/th-holidays.json, Japan / Korea / Singapore = Nager.Date
// (fetched from this browser), health + cat days = public/observances.json. Interns read the saved documents only — they never call Nager.Date.
(function () {
    'use strict';
    var COUNTRIES = [['TH', '🇹🇭', 'Thailand'], ['JP', '🇯🇵', 'Japan'], ['KR', '🇰🇷', 'South Korea'], ['SG', '🇸🇬', 'Singapore']];
    var KIND = {
        h: { bg: '#fff1f2', bd: '#fecdd3', fg: '#9f1239', ic: '🎌', name: 'Public holidays', th: 'วันหยุด' },
        m: { bg: '#ecfdf5', bd: '#a7f3d0', fg: '#065f46', ic: '🩺', name: 'Health days', th: 'สุขภาพ' },
        c: { bg: '#fffbeb', bd: '#fde68a', fg: '#92400e', ic: '🐱', name: 'Cat days', th: 'วันแมว' },
        b: { bg: '#fdf2f8', bd: '#fbcfe8', fg: '#9d174d', ic: '🎂', name: 'Birthdays', th: 'วันเกิด' }
    };
    var BACK = 3, AHEAD = 14;
    var S = { cc: 'TH', year: 0, list: [], ticked: [], from: '', dirty: false, state: 'idle', err: '', saved: {}, obs: {}, obsList: [], loaded: false, loading: false, hide: {} };
    var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var bkkToday = function () { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date()); };
    var dayNum = function (d) { return Math.round(Date.parse(d + 'T00:00:00Z') / 86400000); };
    // today, small, on the calendar button (V102.806: the Dashboard has no heading box any more)
    var todayLabel = function (d) { var x = new Date(d + 'T00:00:00Z'), f = function (o) { o.timeZone = 'UTC'; return x.toLocaleDateString('th-TH-u-ca-buddhist', o); }; return ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'][x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + f({ month: 'short' }) + ' ' + String(x.getUTCFullYear() + 543).slice(-2); };
    var shortDate = function (d) { return new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }); };
    var docId = function (cc, y) { return cc + '_' + y; };
    var flagOf = function (cc) { var c = COUNTRIES.find(function (x) { return x[0] === cc; }); return c ? c[1] : cc; };
    S.year = Number(bkkToday().slice(0, 4));

    // ---- pure helpers (also used by the test)
    function expandObs(obsList, years) { var out = []; years.forEach(function (y) { obsList.forEach(function (o) { out.push({ d: y + '-' + o.md, k: o.k, t: o.en }); }); }); return out; }
    // everything dated between today−BACK and today+AHEAD: the saved public holidays (always "approved": they were ticked), and the health / cat days with their approval
    function windowItems(saved, obsList, obsApproved, today) {
        var t = dayNum(today), lo = t - BACK, hi = t + AHEAD, years = [Number(today.slice(0, 4)), Number(new Date((hi) * 86400000).toISOString().slice(0, 4)), Number(new Date(lo * 86400000).toISOString().slice(0, 4))].filter(function (y, i, a) { return a.indexOf(y) === i; });
        var items = [];
        Object.keys(saved).forEach(function (id) { var cc = id.split('_')[0]; (saved[id] || []).forEach(function (h) { items.push({ d: h.d, k: 'h', f: flagOf(cc), t: h.en, on: true, cc: cc }); }); });
        expandObs(obsList, years).forEach(function (o) { var a = (obsApproved[o.d.slice(0, 4)] || []).some(function (x) { return x.d === o.d && x.k === o.k; }); items.push({ d: o.d, k: o.k, f: KIND[o.k].ic, t: o.t, on: a }); });
        return items.filter(function (i) { var n = dayNum(i.d); return n >= lo && n <= hi; }).sort(function (a, b) { return a.d.localeCompare(b.d) || 'hmc'.indexOf(a.k) - 'hmc'.indexOf(b.k); });
    }
    // V102.276: the same items for one whole month (m = 0..11), any year — the month view under the 🗓 button
    function monthItems(saved, obsList, obsApproved, y, m) {
        var pre = y + '-' + (m < 9 ? '0' : '') + (m + 1) + '-', items = [];
        Object.keys(saved).forEach(function (id) { var cc = id.split('_')[0]; (saved[id] || []).forEach(function (h) { if (String(h.d).indexOf(pre) === 0) items.push({ d: h.d, k: 'h', f: flagOf(cc), t: h.en, on: true, cc: cc }); }); });
        expandObs(obsList, [y]).forEach(function (o) { if (o.d.indexOf(pre) !== 0) return; var a = (obsApproved[String(y)] || []).some(function (x) { return x.d === o.d && x.k === o.k; }); items.push({ d: o.d, k: o.k, f: KIND[o.k].ic, t: o.t, on: a }); });
        return items.sort(function (a, b) { return a.d.localeCompare(b.d) || 'hmc'.indexOf(a.k) - 'hmc'.indexOf(b.k); });
    }
    // V102.330: 🎂 birthdays of one month (m = 1–12) from usersData via birthdayInMonth (admin.html) — everyone not hidden; admin only.
    function birthdays(y, m) {
        var list = (typeof usersData !== 'undefined' && Array.isArray(usersData)) ? usersData : [];
        if (typeof window.birthdayInMonth !== 'function') return [];
        return list.map(function (u) { var b = window.birthdayInMonth(u, y, m); return b ? { d: b.d, k: 'b', f: '🎂', t: u.displayName || u.fullName || '', uid: u.id } : null; })
            .filter(Boolean).sort(function (a, b) { return a.d.localeCompare(b.d) || a.t.localeCompare(b.t); });
    }
    // ✓ = shown to interns: a public holiday is always ✓ (ticked in 🎌 Holidays), a health / cat day is a button (👁 = not shown yet)
    function okHtml(i) {
        if (i.k === 'b') return '<button type="button" class="hol-ok" onclick="openUserHub(\'' + i.uid + '\')" title="Open in the User Hub">↗</button>';   // admin only, never shown to interns
        return i.k === 'h' ? '<span class="hol-ok on fixed" title="Interns see this day (ticked in 🎌 Holidays)">✓</span>' : '<button type="button" class="hol-ok' + (i.on ? ' on' : '') + '" onclick="Holidays.toggleObs(\'' + i.d + '\',\'' + i.k + '\')" aria-pressed="' + !!i.on + '" title="' + (i.on ? 'Shown to interns — tap to hide' : 'Not shown to interns — tap to show') + '">' + (i.on ? '✓' : '👁') + '</button>';
    }

    // ---- data
    function css() {
        if (document.getElementById('hol-css')) return;
        var s = document.createElement('style'); s.id = 'hol-css';
        s.textContent = '.hol-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;align-items:start}.hol-right{border-left:1px solid #f1f5f9;padding-left:18px;min-width:0;position:relative}' +
            '@media(max-width:860px){.hol-grid{grid-template-columns:1fr}.hol-right{border-left:0;padding-left:0;border-top:1px solid #f1f5f9;padding-top:14px}}' +
            '.hol-chips{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:8px}.hol-chip{position:relative;width:auto;min-height:0;margin:0;padding:4px 11px;border-radius:999px;font-size:14px;font-weight:700;cursor:pointer;border:1px solid #e2e8f0;background:#fff;color:#475569}' +
            '.hol-chip[aria-pressed="true"]{border-color:#c4b5fd;background:#ede9fe;color:#5b21b6}.hol-chip .hol-n{font-size:12px;color:#15803d;margin-left:4px}.hol-dot{position:absolute;top:-3px;right:-3px;width:10px;height:10px;border-radius:50%;background:#f59e0b;border:2px solid #fff}' +
            '.hol-src{display:flex;align-items:center;gap:6px;margin-bottom:6px;font-size:12.5px;color:#64748b}.hol-ib{width:32px;min-height:0;height:32px;padding:0;margin:0;border-radius:8px;border:1px solid #e2e8f0;background:#fff;cursor:pointer}' +
            '.hol-empty{border:1px dashed #cbd5e1;border-radius:10px;padding:18px 14px;text-align:center;color:#64748b;font-size:13px;line-height:1.6}.hol-empty b{color:#475569}.hol-fab[hidden]{display:none}' +
            '.hol-list{max-height:300px;overflow:auto;border:1px solid #f1f5f9;border-radius:10px;margin-bottom:60px}.hol-list table{width:100%;border-collapse:collapse}.hol-list td{padding:4px 6px;border-bottom:1px solid #f1f5f9;font-size:13.5px}.hol-list td.d{color:#64748b;white-space:nowrap;font-variant-numeric:tabular-nums;font-size:12.5px;width:48px}.hol-list td.c{width:26px}.hol-list input{width:auto;margin:0}.hol-list small{color:#94a3b8}' +
            '.hol-fab{position:absolute;right:20px;bottom:6px;width:48px;height:48px;min-height:0;padding:0;margin:0;border:0;border-radius:50%;cursor:pointer;display:grid;place-items:center;box-shadow:0 4px 12px rgba(15,23,42,.2);transition:background .3s}.hol-fab i{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#fff;font-style:normal;font-size:18px}' +
            '.hol-fab[data-state="saving"] i{animation:holSpin 1s linear infinite}@keyframes holSpin{to{transform:rotate(360deg)}}.hol-fab[data-state="saved"] i{color:#16a34a;font-weight:900}.hol-fab[data-state="error"] i{color:#dc2626}' +
            '#hol-strip{position:relative;display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 auto 10px;max-width:1680px;padding:6px 10px;background:#fff;border:1px solid #e2e8f0;border-radius:12px}#hol-strip[hidden]{display:none}.hol-pill{display:inline-flex;align-items:center;gap:5px;padding:4px 6px 4px 10px;border-radius:999px;border:1px solid;font-size:12.5px;font-weight:700;white-space:nowrap}.hol-pill em{font-style:normal;font-weight:800;opacity:.7}' +
            '.hol-summary{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:#475569;padding:3px 8px;border-radius:999px;background:#f8fafc;border:1px dashed #e2e8f0;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hol-summary:hover{border-color:#c4b5fd;color:#5b21b6;background:#f5f3ff}.hol-summary b{color:#1e293b;font-weight:700}' +
            '.hol-ok{display:inline-grid;place-items:center;width:22px;height:22px;min-height:0;padding:0;margin:0 0 0 2px;border-radius:50%;font-size:12px;font-weight:900;cursor:pointer;border:1.5px dashed #cbd5e1;background:#fff;color:#94a3b8;flex:none}.hol-ok.on{background:#16a34a;color:#fff;border:0}.hol-ok.fixed{cursor:default}' +
            '.hol-filter-wrap{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;margin-left:auto}' +
            '.hol-all-btn{display:inline-flex;align-items:center;gap:4px;width:auto;min-height:30px;margin:0;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer;border:1px solid #cbd5e1;background:#fff;color:#475569;font-family:inherit;white-space:nowrap}' +
            '.hol-all-btn[aria-pressed="true"]{border-color:#7c3aed;background:#ede9fe;color:#5b21b6}.hol-all-btn:hover{border-color:#a78bfa}' +
            '.hol-kinds{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap}.hol-kinds button{display:inline-flex;align-items:center;gap:4px;width:auto;min-height:30px;margin:0;padding:2px 9px;border-radius:999px;font-size:12.5px;font-weight:700;cursor:pointer;border:1.5px solid;font-family:inherit;white-space:nowrap;transition:opacity .15s,box-shadow .15s}' +
            '.hol-kinds button[aria-pressed="true"]{box-shadow:inset 0 0 0 1px rgba(15,23,42,.08)}.hol-kinds button[aria-pressed="false"]{opacity:.38;border-style:dashed}' +
            '.hol-ki{font-size:14px;line-height:1}.hol-kc{font-size:11px;font-weight:800;padding:0 5px;border-radius:999px;background:rgba(255,255,255,.78);color:inherit;line-height:1.45}' +
            'body.dark-mode #hol-strip{background:#1e192b;border-color:#342c47}body.dark-mode .hol-summary{background:#241e33;border-color:#342c47;color:#cbd5e1}body.dark-mode .hol-summary b{color:#f8fafc}body.dark-mode .hol-all-btn{background:#241e33;border-color:#475569;color:#e2e8f0}body.dark-mode .hol-all-btn[aria-pressed="true"]{background:#3b2667;border-color:#a78bfa;color:#ede9fe}' +
            '@media(max-width:640px){#hol-strip{padding:6px 8px;gap:5px}.hol-kl,.hol-calbtn-lbl{display:none}.hol-filter-wrap{margin-left:0;width:100%;justify-content:flex-start}.hol-summary{font-size:12px}}';
        document.head.appendChild(s);
        var c = document.createElement('style'); c.id = 'hol-cal-css';
        c.textContent = '.hol-calbtn{display:inline-flex;align-items:center;gap:5px;width:auto;min-height:30px;margin:0;padding:2px 10px;border-radius:8px;border:1px solid #ddd6fe;background:#f5f3ff;color:#6d28d9;font-size:13.5px;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap}' +
            '.hol-today{font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}.hol-filter-wrap>.hol-today{color:#475569;padding:0 4px}body.dark-mode .hol-filter-wrap>.hol-today,body.dark-mode #hol-strip>.hol-today{color:#cbd5e1}#hol-strip>.hol-today{position:absolute;right:12px;bottom:-8px;z-index:1;padding:0 6px;font-size:11px;line-height:14px;border-radius:7px;background:#fff;color:#475569}body.dark-mode #hol-strip>.hol-today{background:#1e192b}' +
            '#hol-cal{margin:-4px auto 12px;max-width:1680px;padding:12px 14px;background:#fff;border:1px solid #ddd6fe;border-radius:14px;box-shadow:0 4px 16px rgba(42,18,72,.05)}#hol-cal[hidden]{display:none}#hol-cal img.emoji,#hol-strip img.emoji{width:1.1em;height:1.1em;vertical-align:-.15em}' +
            '.hol-split{display:grid;grid-template-columns:minmax(320px,356px) minmax(0,1fr);gap:16px;align-items:start}' +
            '.hol-cal-pane{min-width:0}.hol-side-pane{min-width:0;border-left:1px solid #ede9fe;padding-left:16px;display:flex;flex-direction:column;gap:8px}' +
            '.hol-ch{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:8px}.hol-ch b{font-weight:800;color:#6d28d9;font-size:14px}.hol-ch button{width:auto;min-height:28px;margin:0;padding:1px 9px;border-radius:8px;border:1px solid #e2e8f0;background:#fff;color:#334155;font-weight:700;cursor:pointer;font-family:inherit}.hol-ch button:hover{border-color:#c4b5fd;color:#5b21b6}.hol-ns{margin-left:auto;display:inline-flex;gap:4px;flex-wrap:wrap}' +
            '.hol-n{font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px;border:1px solid}' +
            '.hol-cg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.hol-dn{font-size:11px;font-weight:700;text-align:center;color:#94a3b8;padding-bottom:2px}.hol-dn.we{color:#be185d}' +
            '.hol-c{display:flex;align-items:center;justify-content:space-between;gap:2px;width:auto;height:36px;min-height:0;margin:0;padding:3px 4px;border-radius:8px;border:1px solid #f1f5f9;background:#f8fafc;font-size:12px;cursor:default;font-family:inherit;color:#475569;box-sizing:border-box}.hol-c.we{background:#f1f5f9}.hol-c.e{background:transparent;border-color:transparent;height:36px}' +
            '.hol-c b{font-weight:600;line-height:1;flex:none}.hol-c span{white-space:nowrap;line-height:1;overflow:hidden;font-size:11.5px;min-width:0}.hol-c.has{cursor:pointer;font-weight:700}.hol-c.today b{background:#7c3aed;color:#fff;border-radius:999px;padding:1px 4px}.hol-c.past{opacity:.58}.hol-c.sel{box-shadow:0 0 0 2px #7c3aed}' +
            '.k-h{background:#fff1f2;border-color:#fecdd3;color:#9f1239}.k-m{background:#ecfdf5;border-color:#a7f3d0;color:#065f46}.k-c{background:#fffbeb;border-color:#fde68a;color:#92400e}.k-b{background:#fdf2f8;border-color:#fbcfe8;color:#9d174d}' +
            '.hol-side-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between;padding-bottom:6px;border-bottom:1px solid #f1f5f9}.hol-side-t{font-weight:800;font-size:14px;color:#1e293b;display:flex;align-items:center;gap:6px;flex-wrap:wrap}.hol-side-acts{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}' +
            '.hol-side-btn{width:auto;min-height:28px;margin:0;padding:2px 10px;border-radius:8px;border:1px solid #ddd6fe;background:#f5f3ff;color:#6d28d9;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap}.hol-side-btn:hover{background:#ede9fe}.hol-side-btn.ghost{background:#fff;border-color:#e2e8f0;color:#475569}' +
            '.hol-det{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0;padding:8px 10px;border-radius:10px;background:#faf8fd;border:1px solid #ede9fe;font-size:12.5px}.hol-cd{font-weight:800;color:#5b21b6;white-space:nowrap}.hol-cr{display:inline-flex;align-items:center;gap:6px;padding:3px 6px 3px 10px;border:1px solid #e2e8f0;border-radius:999px;font-size:12.5px;font-weight:600}.hol-cr .hol-ok{margin:0}' +
            '.hol-mlist{display:flex;flex-direction:column;gap:6px;max-height:244px;overflow-y:auto;padding-right:2px}' +
            '.hol-mrow{display:grid;grid-template-columns:64px minmax(0,1fr) auto auto;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;border:1px solid #f1f5f9;background:#fff;font-size:12.5px;cursor:pointer;transition:border-color .15s,background .15s}.hol-mrow:hover{border-color:#ddd6fe;background:#faf8fd}.hol-mrow.is-sel{border-color:#8b5cf6;background:#f5f3ff}.hol-mrow.is-past{opacity:.65}' +
            '.hol-md{font-weight:800;color:#475569;font-variant-numeric:tabular-nums;white-space:nowrap}.hol-mt{font-weight:700;color:#1e293b;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hol-mk{font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;border:1px solid;white-space:nowrap}' +
            '.hol-mempty{padding:14px 12px;border:1px dashed #e2e8f0;border-radius:10px;text-align:center;color:#64748b;font-size:12.5px}' +
            'body.dark-mode #hol-cal{background:#1e192b;border-color:#342c47}body.dark-mode .hol-side-pane{border-color:#342c47}body.dark-mode .hol-side-h{border-color:#342c47}body.dark-mode .hol-side-t,body.dark-mode .hol-mt{color:#f3effb}body.dark-mode .hol-c{background:#241e33;border-color:#342c47;color:#cbd5e1}body.dark-mode .hol-c.we{background:#2b233d}body.dark-mode .hol-det{background:#241e33;border-color:#3f3154}body.dark-mode .hol-mrow{background:#241e33;border-color:#342c47}body.dark-mode .hol-mrow.is-sel{background:#2e214a;border-color:#a78bfa}body.dark-mode .hol-md{color:#cbd5e1}' +
            '@media(max-width:767px){#hol-cal{padding:10px}.hol-split{grid-template-columns:minmax(0,1fr);gap:12px}.hol-side-pane{border-left:0;padding-left:0;border-top:1px solid #ede9fe;padding-top:10px}.hol-mrow{grid-template-columns:56px minmax(0,1fr) auto;gap:6px}.hol-mk{display:none}}';
        document.head.appendChild(c);
    }
    function loadDocs() {
        if (S.loading || S.loaded) return Promise.resolve();
        S.loading = true;
        var obsFile = fetch('observances.json').then(function (r) { return r.ok ? r.json() : { items: [] }; }).then(function (j) { S.obsList = (j.items || []).map(function (o) { return { md: o.md, k: o.k, en: o.en }; }); }).catch(function () { S.obsList = []; });
        var docs = db.collection('holidays').get().then(function (snap) {
            snap.docs.forEach(function (d) { var x = d.data() || {}, id = d.id; if (id.indexOf('OBS_') === 0) S.obs[id.slice(4)] = x.items || []; else S.saved[id] = x.items || []; });
        }).catch(function (e) { S.err = (e && e.message) || 'read failed'; });
        return Promise.all([obsFile, docs]).then(function () { S.loaded = true; S.loading = false; });
    }
    function sourceList(cc, year) {
        if (cc === 'TH') return fetch('th-holidays.json').then(function (r) { if (!r.ok) throw new Error('th-holidays.json ' + r.status); return r.json(); }).then(function (j) { return ((j.years || {})[year] || []).map(function (h) { return { d: h.d, en: h.en, local: h.th }; }); });
        return fetch('https://date.nager.at/api/v3/PublicHolidays/' + year + '/' + cc).then(function (r) { if (r.status === 204) return []; if (!r.ok) throw new Error('Nager.Date ' + r.status); return r.json(); })
            .then(function (a) { return a.map(function (h) { return { d: h.date, en: h.name, local: h.localName === h.name ? '' : h.localName }; }); });
    }
    function applyList(list, from) {
        list = list.slice().sort(function (a, b) { return a.d.localeCompare(b.d); });
        var saved = S.saved[docId(S.cc, S.year)], have = saved ? new Set(saved.map(function (h) { return h.d; })) : null;
        S.list = list; S.ticked = list.map(function (h) { return have ? have.has(h.d) : true; }); S.from = from; S.dirty = false; S.state = 'idle'; S.err = '';
    }
    function showSaved() {   // what is saved for this country + year, shown as ticked rows (the source list is one tap away)
        var saved = S.saved[docId(S.cc, S.year)];
        if (saved) { S.list = saved.slice(); S.ticked = saved.map(function () { return true; }); S.from = 'saved'; } else { S.list = []; S.ticked = []; S.from = ''; }
        S.dirty = false; S.state = 'idle';
    }

    // ---- the panel
    function render() {
        var box = document.getElementById('hol-panel'); if (!box) return;
        var n = S.ticked.filter(Boolean).length, total = S.list.length, pct = total ? Math.round(100 * n / total) : 0;
        var ring = S.state === 'saved' ? '#16a34a' : S.state === 'saving' ? '#7c3aed' : S.state === 'error' ? '#dc2626' : '#f59e0b';
        var glyph = S.state === 'saved' ? '✓' : S.state === 'saving' ? '⏳' : S.state === 'error' ? '⚠️' : '💾';
        var idle = S.state === 'idle' && !S.dirty;
        var chips = COUNTRIES.map(function (c) {
            var saved = S.saved[docId(c[0], S.year)], on = c[0] === S.cc;
            return '<button type="button" class="hol-chip" aria-pressed="' + on + '" aria-label="' + esc(c[2]) + '" title="' + esc(c[2]) + '" onclick="Holidays.pick(\'' + c[0] + '\')">' + c[1] + (saved ? '<span class="hol-n">✓ ' + saved.length + '</span>' : '') + (on && S.dirty ? '<span class="hol-dot"></span>' : '') + '</button>';
        }).join('');
        var years = [S.year0, S.year0 + 1].map(function (y) { return '<button type="button" class="hol-chip" aria-pressed="' + (y === S.year) + '" onclick="Holidays.setYear(' + y + ')">' + y + '</button>'; }).join('');
        var src = S.cc === 'TH' ? '<button type="button" class="hol-ib" onclick="Holidays.load()" title="Load the list kept in the app" aria-label="Load list">📄</button>' : '<button type="button" class="hol-ib" onclick="Holidays.load()" title="Fetch from Nager.Date" aria-label="Fetch list">⬇</button>';
        var flag = (COUNTRIES.filter(function (c) { return c[0] === S.cc; })[0] || ['', '', ''])[1];   // V102.458: empty state
        var note = S.state === 'error' ? esc(S.err) : S.from === 'saved' ? 'saved' : S.from === 'loading' ? '…' : S.from ? (S.cc === 'TH' ? 'from the app' : 'just now') : '';
        var rows = S.list.map(function (h, i) { return '<tr><td class="c"><input type="checkbox" ' + (S.ticked[i] ? 'checked' : '') + ' onchange="Holidays.tick(' + i + ',this.checked)" aria-label="' + esc(h.en) + '"></td><td class="d">' + h.d.slice(5) + '</td><td>' + esc(h.en) + (h.local ? ' <small>' + esc(h.local) + '</small>' : '') + '</td></tr>'; }).join('');
        box.innerHTML = '<h2 style="margin-top:0;">🎌 Holidays</h2><div class="hol-chips">' + chips + '<span style="flex:1"></span>' + years + '</div>' +
            '<div class="hol-src">' + src + '<span>' + note + '</span><span style="flex:1"></span><button type="button" class="hol-ib" onclick="Holidays.tickAll(true)" title="Tick all" aria-label="Tick all">☑</button><button type="button" class="hol-ib" onclick="Holidays.tickAll(false)" title="Clear all" aria-label="Clear all">☐</button></div>' +
            (total ? '<div class="hol-list"><table>' + rows + '</table></div>' : S.from === 'loading' ? '<div class="hol-empty">Loading…</div>' : '<div class="hol-empty"><b>' + flag + ' No saved holidays for ' + S.year + ' yet</b><br>Tap ' + (S.cc === 'TH' ? '📄 to load the list kept in the app' : '⬇ to fetch the list') + ', tick the days to keep, then save.</div>') +
            '<button type="button" class="hol-fab" data-state="' + (idle ? 'idle' : S.state === 'idle' ? 'dirty' : S.state) + '" onclick="Holidays.save()" ' + (!total ? 'disabled hidden ' : '') + 'title="' + (S.state === 'error' ? esc(S.err) : 'Save ' + n + ' of ' + total + ' days') + '" aria-label="Save" style="background:' + (idle ? '#e2e8f0' : 'conic-gradient(' + ring + ' ' + (S.state === 'saved' || S.state === 'saving' ? 100 : pct) + '%, #e2e8f0 0)') + '"><i>' + glyph + '</i></button>';
    }
    function init() {
        css(); S.year0 = Number(bkkToday().slice(0, 4)); if (!S.year) S.year = S.year0;
        render();
        return loadDocs().then(function () { if (S.from === '') showSaved(); render(); renderStrip(); });
    }
    function pick(cc) { S.cc = cc; showSaved(); render(); }
    function setYear(y) { S.year = y; showSaved(); render(); }
    function load() {
        S.from = 'loading'; render();
        return sourceList(S.cc, S.year).then(function (l) { applyList(l, 'src'); render(); }).catch(function (e) { S.from = ''; S.state = 'error'; S.err = (e && e.message) || 'load failed'; render(); });
    }
    function tick(i, on) { S.ticked[i] = !!on; S.dirty = true; S.state = 'idle'; render(); }
    function tickAll(on) { S.ticked = S.list.map(function () { return !!on; }); S.dirty = true; S.state = 'idle'; render(); }
    function save() {
        if (S.state === 'saving' || !S.list.length) return Promise.resolve();
        var items = S.list.filter(function (h, i) { return S.ticked[i]; }).map(function (h) { return { d: h.d, en: h.en, local: h.local || '' }; }), id = docId(S.cc, S.year);
        S.state = 'saving'; render();
        return db.collection('holidays').doc(id).set({ country: S.cc, year: S.year, items: items, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }).then(function () {
            S.saved[id] = items; S.dirty = false; S.state = 'saved'; S.from = 'saved'; render(); renderStrip();
            setTimeout(function () { if (S.state === 'saved') { S.state = 'idle'; render(); } }, 2000);
        }).catch(function (e) { S.state = 'error'; S.err = (e && e.message) || 'save failed'; render(); });
    }

    // ---- the Dashboard strip
    function monthAllItems(y, m) {
        return monthItems(S.saved, S.obsList, S.obs, y, m).concat(birthdays(y, m + 1))
            .sort(function (a, b) { return a.d.localeCompare(b.d) || 'hmcb'.indexOf(a.k) - 'hmcb'.indexOf(b.k); });
    }
    function renderStrip() {
        var host = document.getElementById('tab-sidequest'); if (!host || !S.loaded) return;
        var el = document.getElementById('hol-strip');
        if (!el) { el = document.createElement('div'); el.id = 'hol-strip'; el.className = 'lang-no-toggle'; host.insertBefore(el, host.firstChild); }
        var today = bkkToday(), ty = Number(today.slice(0, 4)), tm = Number(today.slice(5, 7)) - 1;
        var all = windowItems(S.saved, S.obsList, S.obs, today), items = all.filter(function (i) { return !S.hide[i.k]; });
        el.hidden = false; S.day = today;
        var bd = S.hide.b ? [] : birthdays(ty, tm + 1);
        var bdPills = bd.map(function (i) {
            var diff = dayNum(i.d) - dayNum(today), tail = diff === 0 ? 'today' : diff > 0 ? '+' + diff : String(diff), on = diff === 0;
            return '<span class="hol-pill" style="cursor:pointer;background:' + (on ? '#db2777' : KIND.b.bg) + ';border-color:' + KIND.b.bd + ';color:' + (on ? '#fff' : KIND.b.fg) + ';opacity:' + (diff < 0 ? 0.5 : 1) + '" title="Birthday · วันเกิด · 생일 — open in the User Hub" onclick="openUserHub(\'' + i.uid + '\')">🎂 ' + shortDate(i.d) + ' <span style="font-weight:600;opacity:.9">' + esc(i.t) + '</span> <em>' + tail + '</em></span>';
        }).join('');
        var pills = bdPills + items.slice(0, 12).map(function (i) {
            var k = KIND[i.k], diff = dayNum(i.d) - dayNum(today), tail = diff === 0 ? 'today' : diff > 0 ? '+' + diff : String(diff);
            return '<span class="hol-pill" style="cursor:pointer;background:' + k.bg + ';border-color:' + k.bd + ';color:' + k.fg + ';opacity:' + (diff < 0 ? 0.5 : 1) + '" title="' + esc(i.t) + '" onclick="Holidays.openDay(\'' + i.d + '\', event)">' + i.f + ' ' + shortDate(i.d) + ' <span style="font-weight:600;opacity:.85">' + esc(i.t.length > 24 ? i.t.slice(0, 23) + '…' : i.t) + '</span> <em>' + tail + '</em>' + okHtml(i) + '</span>';
        }).join('');
        var c = calState(), open = !!c.open;
        var refY = open ? c.y : ty, refM = open ? c.m : tm;
        var refItems = monthAllItems(refY, refM), mc = { h: 0, m: 0, c: 0, b: 0 };
        refItems.forEach(function (i) { if (mc[i.k] != null) mc[i.k]++; });
        var totalAll = mc.h + mc.m + mc.c + mc.b;
        var allOn = !S.hide.h && !S.hide.m && !S.hide.c && !S.hide.b;
        var summary = '';
        if (!pills) {
            var nm = tm === 11 ? 0 : tm + 1, ny = tm === 11 ? ty + 1 : ty;
            var upcoming = monthAllItems(ty, tm).concat(monthAllItems(ny, nm)).filter(function (i) { return !S.hide[i.k] && i.d >= today; });
            var visMonth = refItems.filter(function (i) { return !S.hide[i.k]; }).length;
            if (upcoming.length) {
                var nx = upcoming[0], nd = dayNum(nx.d) - dayNum(today);
                var tailTx = nd === 0 ? 'วันนี้' : 'อีก ' + nd + ' วัน';
                summary = '<span class="hol-summary" onclick="Holidays.openDay(\'' + nx.d + '\', event)" title="กดเพื่อเปิดปฏิทินที่วันนี้">ถัดไป: <b>' + nx.f + ' ' + shortDate(nx.d) + ' ' + esc(nx.t.length > 28 ? nx.t.slice(0, 27) + '…' : nx.t) + '</b> (' + tailTx + ')' + (visMonth ? ' · เดือนนี้ ' + visMonth + ' รายการ' : '') + '</span>';
            } else if (visMonth > 0) {
                summary = '<span class="hol-summary" onclick="Holidays.toggleCal()" title="กดเพื่อเปิดปฏิทินรายเดือน">เดือนนี้มี <b>' + visMonth + ' รายการ</b> · กดปฏิทินเพื่อดู</span>';
            } else if (!allOn) {
                summary = '<span class="hol-summary" onclick="Holidays.showAllKinds()">ซ่อนบางหมวดอยู่ · กด <b>ทั้งหมด</b> เพื่อแสดง</span>';
            } else {
                summary = '<span class="hol-summary" onclick="Holidays.toggleCal()">ไม่มีวันสำคัญในช่วง 14 วันนี้ · กดปฏิทินดูทั้งเดือน</span>';
            }
        }
        var kinds = ['h', 'm', 'c', 'b'].map(function (k) {
            var x = KIND[k];
            return '<button type="button" aria-pressed="' + !S.hide[k] + '" title="' + x.name + '" style="background:' + x.bg + ';border-color:' + x.bd + ';color:' + x.fg + '" onclick="Holidays.toggleKind(\'' + k + '\')"><span class="hol-ki">' + x.ic + '</span><span class="hol-kl">' + x.th + '</span><span class="hol-kc">' + mc[k] + '</span></button>';
        }).join('');
        var allBtn = '<button type="button" class="hol-all-btn" aria-pressed="' + allOn + '" title="แสดงทุกหมวด · Show all" onclick="Holidays.showAllKinds()">ทั้งหมด<span class="hol-kc">' + totalAll + '</span></button>';
        el.innerHTML = '<button type="button" class="hol-calbtn" onclick="Holidays.toggleCal()" aria-expanded="' + open + '" aria-controls="hol-cal" aria-label="ปฏิทิน ' + todayLabel(today) + ' วันนี้" title="Month view">🗓 <span class="hol-calbtn-lbl">ปฏิทิน</span> <span class="hol-today">' + todayLabel(today) + '</span> ' + (open ? '▴' : '▾') + '</button>' + pills + summary + '<span class="hol-filter-wrap">' + allBtn + '<span class="hol-kinds">' + kinds + '</span></span>';
        renderCal();
        if (window.twemoji) twemoji.parse(el, { folder: 'svg', ext: '.svg' });
        fitToday(el);
        if (!S.fit && window.ResizeObserver) { S.fit = new ResizeObserver(function () { if (el.clientWidth !== S.fitW) fitToday(el); }); S.fit.observe(el); }
    }
    // the date never adds a line to the strip: on a narrow phone it moves from the calendar button to the free space beside ทั้งหมด, or onto the bottom edge when both lines are full
    function fitToday(el) {
        var d = el.querySelector('.hol-today'), btn = el.querySelector('.hol-calbtn'), all = el.querySelector('.hol-all-btn');
        S.fitW = el.clientWidth; if (!d || !S.fitW) return;
        btn.insertBefore(d, btn.lastChild); d.style.display = 'none'; var h = el.offsetHeight; d.style.display = '';
        if (el.offsetHeight > h) { all.after(d); if (el.offsetHeight > h) el.appendChild(d); }
    }
    // ---- V102.276 / V102.750: Split Card month view (compact calendar left + month/day list right)
    function calState() { if (!S.cal) { var t = bkkToday(); S.cal = { open: false, y: Number(t.slice(0, 4)), m: Number(t.slice(5, 7)) - 1, sel: '' }; } return S.cal; }
    function renderCal() {
        var strip = document.getElementById('hol-strip'), c = calState(), el = document.getElementById('hol-cal');
        if (!strip) return;
        if (!el) { el = document.createElement('div'); el.id = 'hol-cal'; el.className = 'lang-no-toggle'; strip.parentNode.insertBefore(el, strip.nextSibling); }
        el.hidden = !c.open; if (!c.open) return;
        var today = bkkToday(), items = monthAllItems(c.y, c.m).filter(function (i) { return !S.hide[i.k]; }), by = {}, n = { h: 0, m: 0, c: 0, b: 0 };
        items.forEach(function (i) { (by[i.d] = by[i.d] || []).push(i); n[i.k]++; });
        var pad = (new Date(Date.UTC(c.y, c.m, 1)).getUTCDay() + 6) % 7, dim = new Date(Date.UTC(c.y, c.m + 1, 0)).getUTCDate(), cells = '';
        for (var p = 0; p < pad; p++) cells += '<span class="hol-c e"></span>';
        for (var d = 1; d <= dim; d++) {
            var key = c.y + '-' + (c.m < 9 ? '0' : '') + (c.m + 1) + '-' + (d < 10 ? '0' : '') + d, it = by[key] || [], col = (pad + d - 1) % 7 > 4;
            cells += '<button type="button" class="hol-c' + (it.length ? ' has k-' + it[0].k : '') + (col ? ' we' : '') + (key === today ? ' today' : '') + (key === c.sel ? ' sel' : '') + (key < today ? ' past' : '') + '" onclick="Holidays.pickDay(\'' + key + '\')"><b>' + d + '</b><span>' + it.map(function (i) { return i.f; }).join('') + '</span></button>';
        }
        var title = new Date(Date.UTC(c.y, c.m, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
        var counts = ['h', 'm', 'c', 'b'].filter(function (k) { return n[k]; }).map(function (k) { return '<span class="hol-n k-' + k + '" title="' + KIND[k].name + '">' + KIND[k].ic + ' ' + n[k] + '</span>'; }).join('');
        var sel = c.sel ? (by[c.sel] || []) : [], detHtml = '';
        if (c.sel) detHtml = '<div class="hol-det"><span class="hol-cd">' + shortDate(c.sel) + ' ' + c.sel.slice(0, 4) + '</span>' + (sel.length ? sel.map(function (i) { return '<span class="hol-cr k-' + i.k + '"><span>' + i.f + '</span><span>' + esc(i.t) + '</span>' + okHtml(i) + '</span>'; }).join('') : '<span class="hol-cr">Nothing on this day</span>') + '</div>';
        var rowsHtml = items.length ? '<div class="hol-mlist">' + items.map(function (i) {
            var k = KIND[i.k], isSel = c.sel && i.d === c.sel, isPast = i.d < today;
            return '<div class="hol-mrow' + (isSel ? ' is-sel' : '') + (isPast ? ' is-past' : '') + '" onclick="Holidays.rowPick(\'' + i.d + '\', event)">'
                + '<span class="hol-md">' + shortDate(i.d) + '</span>'
                + '<span class="hol-mt" title="' + esc(i.t) + '">' + i.f + ' ' + esc(i.t) + '</span>'
                + '<span class="hol-mk k-' + i.k + '">' + k.th + '</span>'
                + okHtml(i)
                + '</div>';
        }).join('') + '</div>' : '<div class="hol-mempty">' + (S.hide.h || S.hide.m || S.hide.c || S.hide.b ? 'ไม่มีรายการตามหมวดที่เลือก — <button type="button" class="hol-side-btn" onclick="Holidays.showAllKinds()">แสดงทั้งหมด</button>' : 'ไม่มีวันหยุดหรือวันสำคัญในเดือนนี้') + '</div>';
        var sideTitle = c.sel ? 'รายการวันที่ ' + shortDate(c.sel) + ' · ทั้งเดือน ' + items.length + ' รายการ' : 'รายการเดือน ' + title + ' (' + items.length + ')';
        var clearBtn = c.sel ? '<button type="button" class="hol-side-btn ghost" onclick="Holidays.clearDay()">ดูทั้งเดือน</button>' : '';
        var mgrBtn = '<button type="button" class="hol-side-btn" onclick="Holidays.openManager()" title="เปิดหน้าจัดการวันหยุดและสร้างกิจกรรม">🎌 จัดการวันหยุด</button>';
        var leftPane = '<div class="hol-cal-pane"><div class="hol-ch"><button type="button" onclick="Holidays.calMove(-1)" aria-label="Previous month">‹</button><b>' + title + '</b><button type="button" onclick="Holidays.calMove(1)" aria-label="Next month">›</button><button type="button" onclick="Holidays.calToday()">Today</button><span class="hol-ns">' + counts + '</span></div>'
            + '<div class="hol-cg">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (x, k) { return '<span class="hol-dn' + (k > 4 ? ' we' : '') + '">' + x + '</span>'; }).join('') + cells + '</div></div>';
        var rightPane = '<div class="hol-side-pane"><div class="hol-side-h"><span class="hol-side-t">' + sideTitle + '</span><span class="hol-side-acts">' + clearBtn + mgrBtn + '</span></div>' + detHtml + rowsHtml + '</div>';
        el.innerHTML = '<div class="hol-split">' + leftPane + rightPane + '</div>';
        if (window.twemoji) twemoji.parse(el, { folder: 'svg', ext: '.svg' });   // Windows draws flag emoji as letters
    }
    function toggleCal() { var c = calState(); c.open = !c.open; renderStrip(); }
    function openDay(d, ev) {
        if (ev && ev.target && ev.target.closest && ev.target.closest('.hol-ok')) return;   // the ✓ inside a pill keeps its own job
        var c = calState(); c.open = true; c.y = Number(d.slice(0, 4)); c.m = Number(d.slice(5, 7)) - 1; c.sel = d; renderStrip();
    }
    function rowPick(d, ev) {
        if (ev && ev.target && ev.target.closest && ev.target.closest('.hol-ok')) return;
        pickDay(d);
    }
    function pickDay(d) { var c = calState(); c.sel = c.sel === d ? '' : d; renderCal(); }
    function clearDay() { var c = calState(); c.sel = ''; renderCal(); }
    function calMove(n) { var c = calState(), t = c.y * 12 + c.m + n; c.y = Math.floor(t / 12); c.m = t % 12; c.sel = ''; renderStrip(); }
    function calToday() { var c = calState(), t = bkkToday(); c.y = Number(t.slice(0, 4)); c.m = Number(t.slice(5, 7)) - 1; c.sel = t; renderStrip(); }
    function toggleKind(k) { S.hide[k] = !S.hide[k]; renderStrip(); }
    function showAllKinds() { S.hide = {}; renderStrip(); }
    function openManager() {
        if (typeof window.openTaskModal === 'function' && typeof window.switchModalTab === 'function') {
            window.openTaskModal();
            window.switchModalTab('event');
        }
    }
    function toggleObs(d, k) {
        var y = d.slice(0, 4), items = (S.obs[y] || []).slice(), at = items.findIndex(function (x) { return x.d === d && x.k === k; });
        if (at >= 0) items.splice(at, 1); else { var o = S.obsList.find(function (x) { return y + '-' + x.md === d && x.k === k; }); items.push({ d: d, k: k, en: o ? o.en : '' }); }
        items.sort(function (a, b) { return a.d.localeCompare(b.d); });
        var before = S.obs[y]; S.obs[y] = items; renderStrip();
        return db.collection('holidays').doc('OBS_' + y).set({ kind: 'obs', year: Number(y), items: items, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }).catch(function (e) { S.obs[y] = before || []; renderStrip(); if (typeof showToast === 'function') showToast('⚠️ ' + ((e && e.message) || 'save failed')); });
    }
    // a page left open over midnight shows the new day when the admin comes back to it
    document.addEventListener('visibilitychange', function () { if (!document.hidden && S.day && S.day !== bkkToday()) renderStrip(); });
    function boot() { css(); return loadDocs().then(renderStrip); }
    window.Holidays = { init: init, boot: boot, pick: pick, setYear: setYear, load: load, tick: tick, tickAll: tickAll, save: save, toggleKind: toggleKind, showAllKinds: showAllKinds, toggleObs: toggleObs, renderStrip: renderStrip, toggleCal: toggleCal, openDay: openDay, rowPick: rowPick, pickDay: pickDay, clearDay: clearDay, calMove: calMove, calToday: calToday, openManager: openManager, _monthItems: monthItems, _S: S, _windowItems: windowItems, _expandObs: expandObs };
})();
