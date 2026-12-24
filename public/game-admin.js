/* V102.704 — 🎮 game time on the admin Dashboard (owner pick B, mockup-game-time-admin/): one card under the 🥣 line — a chip per
   game (⚫ ไพ่เงา · 🧊 นับไว · 🥣 Cereal · 🐺 หมาป่า) and a table per person over the last 7 days: 🎮 games, ⌛ seconds per round
   (🐢 much slower / ⚡ much faster than the others in that game), the last game's rounds as small bars (🟧 = its longest round) and
   🏆 wins / games (นับไว: ✓ on average). One query (game_plays endedAt ≥ now − 7 d, written by game-log.js on the intern page), at most
   every 5 minutes; hidden when nobody played or the read fails. window.gameAdmin.
   V102.705 (owner 2026-11-26 "ADMIN จะทราบทั้งหมด"): ⏱ เวลา │ 🏆 อันดับ — every player of the game ranked like the interns' Top 3
   (game-top-rank.js: wins, 🧊 best 5/5 time), สัปดาห์นี้ (from Monday) │ ตลอดกาล (all game_plays, read once when asked, 5 min).
   V102.735 📝 Patch notes (owner 2026-12-04: "ปรับให้แต่ละเกมมีเลข version ... และมีที่ให้ ADMIN อ่าน patch note ได้"; docs/features/game-patch.md):
   a third chip on the card — the games in the same order, each with its version; a list "v1.12 · 261203 · title" (+ the Thai line, + the PR
   link), newest first, the latest 20, scrolling inside the card. From game-patch-notes.json (scripts/game-patch-gen.cjs at deploy), read once
   (?v= the admin version) when the card is first refreshed; no file = no chip. With notes the card shows even in a week nobody played.
   V102.736 🎪 Party Night: its chip (unit night), best = the most points in a night.
   V102.742 (owner 2026-12-12): ◈ ⛵ 🧪 🎤 join the card; 🏆 อันดับ lists every game, an unplayed one shows "ยังไม่มีใครเล่น";
   🎤 KARA-O ranks by best score with a sub-chip per song · level board (game-top-rank.js 'karaoke-<song>-<lv>', 9 boards). */
(function () {
    'use strict';
    var WEEK = 7 * 864e5, last = 0, plays = [], pick = null, view = 'time', per = 'week', all = null, allAt = 0;
    var GAMES = [['count', '🧊', 'Count Fast', 'นับไว · 빨리 세기'], ['secret', '🔢', 'Secret number', 'เลขลับ · 비밀 숫자'], ['secretOn', '🔢🌐', 'Secret number online', 'เลขลับ หลายคน · 비밀 숫자 온라인'], ['bw', '⚫', 'Shadow tiles', 'ไพ่เงา · 그림자 패'], ['rock13', '🪨', 'Carry 13'], ['cereal', '🥣', 'Cereal'], ['spot', '🪞', 'Memory Fracture'], ['wolf', '🐺', 'Werewolf', 'มนุษย์หมาป่า · 늑대인간'], ['midnight', '🌙', 'Midnight Market', 'ตลาดเที่ยงคืน · 미드나잇 마켓'], ['sealed', '💰', 'Sealed Bid', 'ประมูลลับ · 실드 비드'], ['liar', '🃏', "Liar's Ledger", 'ไลเออร์ เลดเจอร์ · 라이어스 레저'], ['grid', '♟', 'Blind Grid', 'ตารางลับ · 블라인드 그리드'], ['house', '🎲', 'House Rule', 'กฎบ้าน · 하우스 룰'], ['escape', '🔦', 'Half-Lit Room', 'ห้องครึ่งแสง · 반쯤 밝은 방'], ['party', '🎪', 'Party Night', 'ปาร์ตี้ไนท์ · 파티 나이트'], ['signal', '📈', 'Signal Market', 'ตลาดหุ้นกฎลับ · 시그널 마켓'], ['mosaic', '◈', 'Mosaic Auction', 'โมเสกประมูล · 모자이크 옥션'], ['tide', '⛵', 'Tide Vault', 'ห้องนิรภัยน้ำขึ้น · 타이드 볼트'], ['fume', '🧪', 'Fume Hall', 'ห้องแล็บแก๊สรั่ว · 퓸 홀'], ['karaoke', '🎤', 'KARA-O', 'คาราโอเกะยา · 노래방']];   // V101.470 📈   // V102.731 🔦   // V102.742 ◈ ⛵ 🧪 🎤   // V102.714: English names; g[3] = the Thai · Korean name on hover
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function is(p, g) { return window.GameTopRank ? GameTopRank.is(p, g) : p.game === g; }   // V102.708 🔢🌐 its own chip
    function avg(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }
    function median(a) { var b = a.slice().sort(function (x, y) { return x - y; }), k = b.length >> 1; return b.length ? (b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2) : 0; }
    function fmt(s) { s = Math.round(s); return s >= 60 ? Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2) : String(s); }
    /** rows for one game: [{ userId, games, perRound, last: [s…], wins, score }], slowest first, with flag 'slow' | 'fast' | '' */
    function rows(list, game) {
        var by = {};
        list.filter(function (p) { return is(p, game) && p.userId && p.rounds && p.rounds.length; }).forEach(function (p) { (by[p.userId] = by[p.userId] || []).push(p); });
        var out = Object.keys(by).map(function (u) {
            var ps = by[u].sort(function (a, b) { return (b.endedAt || 0) - (a.endedAt || 0); }), all = [];
            ps.forEach(function (p) { all = all.concat(p.rounds); });
            var r = { userId: u, games: ps.length, perRound: avg(all), last: ps[0].rounds, wins: ps.filter(function (p) { return p.win === 'w'; }).length };
            if (game === 'count') r.right = avg(ps.map(function (p) { return +(String(p.score).split('/')[0]) || 0; }));
            return r;
        });
        var mid = median(out.map(function (r) { return r.perRound; }));
        out.forEach(function (r) { r.flag = out.length >= 3 && r.perRound >= mid * 1.5 ? 'slow' : out.length >= 3 && r.perRound <= mid * 0.6 ? 'fast' : ''; });
        return out.sort(function (a, b) { return b.perRound - a.perRound; });
    }
    function who(id) {
        var u = (typeof usersData !== 'undefined' ? usersData : []).find(function (x) { return x.id === id; }) || {};
        var name = u.nickname || u.displayName || u.name || '…';
        return (u.pictureUrl ? '<img class="av" src="' + esc(u.pictureUrl) + '" alt="" loading="lazy">' : '<span class="av"></span>') + '<span class="nm">' + esc(name) + '</span>';
    }
    function spark(r) {
        var mx = Math.max.apply(null, r.concat([1])), hi = r.indexOf(mx);
        return '<span class="sp" title="' + r.map(fmt).join(' · ') + ' วิ">' + r.map(function (s, i) { return '<i' + (i === hi ? ' class="hi"' : '') + ' style="height:' + Math.max(15, Math.round(s / mx * 100)) + '%"></i>'; }).join('') + '</span>';
    }
    // ---- V102.735 📝 Patch notes ----
    var notesData = null, notesAsked = false, notePick = null;
    var NOTE_KEY = { count: 'count', secret: 'sn', bw: 'bw', rock13: 'r13', cereal: 'cereal', spot: 'spot', wolf: 'wolf', midnight: 'mm', sealed: 'sb', liar: 'liar', grid: 'grid', house: 'house', escape: 'esc', party: 'party', signal: 'signal', mosaic: 'mosaic', tide: 'tide', fume: 'fume', karaoke: 'karaoke' };   // the card's games → the tile keys of the notes   // V102.742 ◈ ⛵ 🧪 🎤
    function loadNotes() {
        if (notesAsked || typeof fetch !== 'function') return; notesAsked = true;
        var v = (/V\d+\.\d+/.exec(document.title || '') || [''])[0];
        try {
            fetch('game-patch-notes.json?v=' + encodeURIComponent(v)).then(function (r) { return r.ok ? r.json() : null; })
                .then(function (j) { if (j && typeof j === 'object' && !Array.isArray(j)) { notesData = j; render(); } }, function () { /* no notes = no chip */ });
        } catch (e) { /* no notes */ }
    }
    function yymmdd(d) { var m = /^\d{2}(\d{2})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? m[1] + m[2] + m[3] : ''; }
    function notesHtml() {
        var gs = GAMES.filter(function (g) { var k = NOTE_KEY[g[0]]; return k && notesData[k] && Array.isArray(notesData[k].notes); });
        if (!gs.length) return '<div class="gt-k">ยังไม่มี patch notes</div>';
        if (!notePick || !gs.some(function (g) { return g[0] === notePick; })) notePick = gs[0][0];
        var cur = notesData[NOTE_KEY[notePick]], list = cur.notes.slice(0, 20);
        var chips = '<div class="gt-chips" role="group" aria-label="Patch notes game" id="gt-pn-games">' + gs.map(function (g) {
            var on = g[0] === notePick, nv = notesData[NOTE_KEY[g[0]]].v;
            return '<button type="button" class="gt-chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-game="' + g[0] + '" onclick="gameAdmin.notes(\'' + g[0] + '\')"' + (g[3] ? ' title="' + g[3] + '"' : '') + '>' + g[1] + ' ' + esc(g[2]) + (nv ? ' <small>' + esc(nv) + '</small>' : '') + '</button>';
        }).join('') + '</div>';
        var rows = list.map(function (n) {
            var pr = Number.isInteger(n.pr) && n.pr > 0 ? n.pr : 0;
            return '<li><span class="pv">' + esc(n.v) + '</span> · <span class="pd">' + esc(yymmdd(n.date)) + '</span> · <span class="pt">' + esc(n.title) + '</span>'
                + (pr ? ' <a href="https://github.com/mlpditto/INTERN-PORT/pull/' + pr + '" target="_blank" rel="noopener" title="Pull request #' + pr + '">#' + pr + '</a>' : '')
                + (n.th ? '<div class="pth">' + esc(n.th) + '</div>' : '') + '</li>';
        }).join('');
        return chips + '<ol class="gt-pn" id="gt-pn" aria-label="Patch notes">' + rows + '</ol><div class="gt-k">ล่าสุดก่อน · ' + list.length + ' รายการล่าสุด · v&lt;major&gt;.&lt;patch&gt; นับจาก commit ที่แก้ไฟล์ของเกมนั้น</div>';
    }
    function chip(on, js, label) { return '<button type="button" class="gt-chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" onclick="' + js + '">' + label + '</button>'; }
    // V102.742 🎤 the 9 karaoke boards (karaoke-songs.js ids): a sub-chip row, kb = '<song>-<lv>' (null = the first board with a play)
    var kb = null, KSONG = [['label', 'Label', 'อ่านก่อนทุกครั้ง'], ['course', 'Course', 'กินให้จบ หายให้ชัวร์'], ['ask', 'Ask', 'ถามก่อนคู่กัน']];
    function rankHtml(src) {   // V102.705 🏆 everyone, best first
        var R = window.GameTopRank; if (!R) return '';
        if (per === 'week') { var ws = R.weekStart(Date.now()); src = src.filter(function (p) { return (+p.endedAt || 0) >= ws; }); }
        var skip = function (id) { var u = (typeof usersData !== 'undefined' ? usersData : []).find(function (x) { return x.id === id; }); return !!(u && u.isIgnored); };
        var kara = pick === 'karaoke', kchips = '';   // V102.742 🎤 best score, a board per song · level
        if (kara) {
            var keys = []; KSONG.forEach(function (s) { [1, 2, 3].forEach(function (l) { keys.push(s[0] + '-' + l); }); });
            if (!kb) kb = keys.filter(function (k) { return src.some(function (p) { return R.is(p, 'karaoke-' + k); }); })[0] || keys[0];
            kchips = '<div class="gt-chips" role="group" aria-label="Song">' + KSONG.map(function (s) {
                return [1, 2, 3].map(function (l) { var k = s[0] + '-' + l; return '<button type="button" class="gt-chip' + (k === kb ? ' on' : '') + '" aria-pressed="' + (k === kb) + '" onclick="gameAdmin.song(\'' + k + '\')" title="' + s[2] + ' · LV.' + l + '">' + s[1] + ' ' + l + '</button>'; }).join('');
            }).join('') + '</div>';
        }
        var rs = R.board(src, kara ? 'karaoke-' + kb : pick, skip, true), cnt = pick === 'count' || pick === 'escape';   // V102.731 🔦 a time, fastest first
        if (!rs.length) return kchips + '<div class="gt-k">ยังไม่มีใครเล่น' + (per === 'week' ? 'สัปดาห์นี้' : '') + '</div>';
        return kchips + '<table class="gt-t" id="gt-rank"><thead><tr><th class="n">#</th><th>คน</th><th class="n">' + (pick === 'secret' ? '🎫 น้อยสุด 🧠' : pick === 'escape' ? '⏱ หนีเร็วสุด' : cnt ? '⏱ ดีสุด 5/5' : kara ? '🎤 คะแนนสูงสุด' : '🏆 ชนะ') + '</th><th class="n">🎮</th></tr></thead><tbody>'
            + rs.map(function (r, i) { return '<tr><td class="n">' + (r.v == null ? '' : i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1) + '</td><td>' + who(r.userId) + '</td><td class="n">' + (r.v == null ? (cnt || kara || pick === 'secret' ? '—' : '0') : cnt ? fmt(r.v) : r.v) + '</td><td class="n">' + r.n + '</td></tr>'; }).join('')
            + '</tbody></table>';
    }
    // V102.733 (owner 2026-12-04 "ควรแสดงเฉพาะ user ที่ผ่าน register"): plays of someone with no users doc (never registered) are left
    // out of ⏱ and 🏆 (and a game only they played gets no chip), as the interns' Top 5 (gameTop) already does. Until the users list
    // has loaded nobody is left out.
    function registered(list) {
        var us = typeof usersData !== 'undefined' ? usersData : [];
        if (!us.length) return list;
        var ids = {}; us.forEach(function (u) { ids[u.id] = 1; });
        return list.filter(function (p) { return !!ids[p.userId]; });
    }
    function html() {
        var src = registered(view === 'rank' && per === 'all' ? (all || []) : plays);
        var played = GAMES.filter(function (g) { return src.some(function (p) { return is(p, g[0]); }); });
        if (!played.length && !notesData) return '';
        var own = document.querySelector('#tab-sidequest.ndv2-on #ndv2-patches');   // V102.804: the Dashboard has its own Patch notes card
        var nb = notesData && !(own && played.length) ? chip(view === 'notes' || !played.length, "gameAdmin.view('notes')", '📝 Patch notes') : '';
        if (view === 'notes' || !played.length) return '<div class="gt-chips" role="group" aria-label="View">' + (played.length ? chip(false, "gameAdmin.view('time')", '⏱ เวลา') + chip(false, "gameAdmin.view('rank')", '🏆 อันดับ') : '') + nb + '</div>' + notesHtml();
        var have = view === 'rank' ? GAMES : played;   // V102.742 (owner 2026-12-12): 🏆 lists every game, even one with no play
        if (!pick || !have.some(function (g) { return g[0] === pick; })) pick = have[0][0];
        var rs = rows(registered(plays), pick), unit = pick === 'count' ? 'ข้อ' : pick === 'bw' || pick === 'house' ? 'ตา' : pick === 'secret' ? '🎫' : pick === 'escape' ? 'กุญแจ' : pick === 'party' || pick === 'signal' ? 'คืน' : pick === 'karaoke' ? 'ท่อน' : pick === 'rock13' || pick === 'spot' || pick === 'midnight' || pick === 'sealed' || pick === 'liar' || pick === 'grid' || pick === 'mosaic' || pick === 'tide' || pick === 'fume' ? 'รอบ' : 'วัน';
        var top = '<div class="gt-chips" role="group" aria-label="View">' + chip(view === 'time', "gameAdmin.view('time')", '⏱ เวลา') + chip(view === 'rank', "gameAdmin.view('rank')", '🏆 อันดับ') + nb
            + (view === 'rank' ? '<span style="width:8px"></span>' + chip(per === 'week', "gameAdmin.per('week')", 'สัปดาห์นี้') + chip(per === 'all', "gameAdmin.per('all')", 'ตลอดกาล') : '') + '</div>';
        var games = '<div class="gt-chips" role="group" aria-label="Game">' + have.map(function (g) {
            return '<button type="button" class="gt-chip' + (g[0] === pick ? ' on' : '') + '" aria-pressed="' + (g[0] === pick) + '" onclick="gameAdmin.pick(\'' + g[0] + '\')"' + (g[3] ? ' title="' + g[3] + '"' : '') + '>' + g[1] + ' ' + g[2] + '</button>';
        }).join('') + '</div>';
        if (view === 'rank') return top + games + rankHtml(src);
        return top + games
            + '<table class="gt-t"><thead><tr><th>คน</th><th class="n">🎮</th><th class="n">⌛ วิ/' + unit + '</th><th>เกมล่าสุด</th><th class="n">' + (pick === 'count' ? '✓' : '🏆') + '</th></tr></thead><tbody>'
            + rs.map(function (r) {
                return '<tr><td>' + who(r.userId) + '</td><td class="n">' + r.games + '</td><td class="n">' + fmt(r.perRound) + (r.flag === 'slow' ? ' 🐢' : r.flag === 'fast' ? ' ⚡' : '') + '</td><td>' + spark(r.last) + '</td>'
                    + '<td class="n">' + (pick === 'count' ? r.right.toFixed(1) + '/5' : r.wins + '/' + r.games) + '</td></tr>';
            }).join('') + '</tbody></table>'
            + '<div class="gt-k">🐢 ช้ากว่าคนอื่นมาก · ⚡ เร็วกว่ามาก · 🟧 ' + unit + 'ที่นานสุด · 7 วันล่าสุด</div>';
    }
    function render() {
        var host = document.getElementById('gt-admin'); if (!host) return;
        var h = html(); host.hidden = !h; host.innerHTML = h ? '<div class="gt-h">🎮 เวลาเล่นเกม</div>' + h : '';
    }
    function refresh(force) {
        if (typeof db === 'undefined' || !document.getElementById('gt-admin')) return;
        loadNotes();   // V102.735 once
        if (!force && Date.now() - last < 5 * 60000) return;
        last = Date.now();
        db.collection('game_plays').where('endedAt', '>=', Date.now() - WEEK).get()
            .then(function (s) { plays = s.docs.map(function (d) { return d.data(); }); render(); })
            .catch(function () { plays = []; render(); });
    }
    function loadAll() {   // V102.705 ตลอดกาล: every game_plays doc, at most every 5 minutes
        if (typeof db === 'undefined' || (all && Date.now() - allAt < 5 * 60000)) return render();
        allAt = Date.now();
        db.collection('game_plays').get().then(function (s) { all = s.docs.map(function (d) { return d.data(); }); render(); }, function () { all = all || []; render(); });
    }

    // ---- V102.717 🎮 Games tab in the per-user Insight popup (owner 2026-11-30 "แต่ละเกมควรแสดง Stat ของ user ให้ ADMIN ทราบด้วย", pick
    // "mixed" = B cards + C days grid, mock-admin-games/): #insight-games-view. One query per person (game_plays userId == id, kept
    // 5 min): 7d │ 30d │ All; four totals (games, time, wins, plays most); a card per game played — plays, the last game's bars,
    // 🏆 wins + a bar (🧊: ✓ right), ⌛ seconds per round with 🐢 / ⚡ against the others of the last 7 days (the Dashboard's read,
    // 3+ people), the best result, the last time; then the days played over the last 14 days, a row per game.
    var uCache = {}, uId = null, uWin = 30;
    var UNIT = { count: 'question', bw: 'turn', secret: '🎫', secretOn: 'game', rock13: 'round', spot: 'round', midnight: 'heist', sealed: 'round', liar: 'round', grid: 'round', house: 'turn', escape: 'lock', party: 'night', signal: 'night', cereal: 'day', wolf: 'day', mosaic: 'round', tide: 'dive', fume: 'room', karaoke: 'line' };   // V102.742 ◈ ⛵ 🧪 🎤
    function dur(s) { s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + ' h ' + ('0' + m).slice(-2) + ' m' : m ? m + ' m ' + ('0' + s % 60).slice(-2) + ' s' : s + ' s'; }
    function day0(ms) { var d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
    function ago(ms, now) { var d = Math.round((day0(now) - day0(ms)) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? d + ' d ago' : Math.floor(d / 7) + ' wk ago'; }
    /** the best result of one game, as text ('—' when the game has no score to compare) */
    function best(game, ps) {
        var num = function (p) { return parseFloat(p.score); }, ok = ps.filter(function (p) { return p.score != null && p.score !== '' && !isNaN(num(p)); });
        var pick = function (cmp) { return ok.length ? ok.slice().sort(cmp)[0] : null; }, b;
        if (game === 'count') {
            var full = ps.filter(function (p) { var x = String(p.score).split('/'); return x.length === 2 && x[0] === x[1]; }).sort(function (x, y) { return (x.sec || 0) - (y.sec || 0); });
            if (full.length) return '⏱ ' + fmt(full[0].sec || 0) + ' · ' + full[0].score;
            b = pick(function (x, y) { return num(y) - num(x); }); return b ? '✓ ' + b.score : '—';
        }
        if (game === 'bw') { var d = function (p) { var x = String(p.score).split(':'); return (+x[0] || 0) - (+x[1] || 0); }; b = ps.filter(function (p) { return /^\d+:\d+$/.test(String(p.score)); }).sort(function (x, y) { return d(y) - d(x); })[0]; return b ? String(b.score).replace(':', ' : ') : '—'; }
        if (game === 'secret') { b = pick(function (x, y) { return num(x) - num(y); }); return b ? '🎫 ' + num(b) : '—'; }
        if (game === 'rock13') { b = pick(function (x, y) { return num(x) - num(y); }); return b ? '🪨 ' + num(b) : '—'; }
        if (game === 'grid') { b = pick(function (x, y) { return num(y) - num(x); }); return b ? '▣ ' + num(b) : '—'; }   // V102.730 ♟ the largest group
        if (game === 'escape') { b = ps.filter(function (p) { return p.win === 'w' && !isNaN(num(p)); }).sort(function (x, y) { return num(x) - num(y); })[0]; return b ? '🔦 ' + fmt(num(b)) : '—'; }   // V102.731 the fastest escape
        if (game === 'party') { b = pick(function (x, y) { return num(y) - num(x); }); return b ? '🎪 ' + num(b) + ' pts' : '—'; }   // V102.736 most points in a night
        if (game === 'signal') { b = pick(function (x, y) { return num(y) - num(x); }); return b ? '📈 ' + num(b) + ' 🪙' : '—'; }   // V101.470 the richest night
        if (game === 'house') { b = ps.filter(function (p) { return p.win === 'w' && p.rounds && p.rounds.length; }).sort(function (x, y) { return x.rounds.length - y.rounds.length; })[0]; return b ? '🎲 ' + b.rounds.length + ' turns' : '—'; }   // V102.729 fewest turns to a win
        if (game === 'spot' || game === 'midnight' || game === 'sealed' || game === 'secretOn' || game === 'mosaic' || game === 'tide' || game === 'fume' || game === 'karaoke') { b = pick(function (x, y) { return num(y) - num(x); }); return b ? '⭐ ' + String(num(b)).replace('-', '−') : '—'; }   // V102.742 ◈ ⛵ 🧪 🎤 the highest score
        return '—';
    }
    /** one person's numbers: list = their game_plays, days = 7 | 30 | 0 (all), others = everyone's plays of the last 7 days (for 🐢 / ⚡) */
    function userStats(list, userId, days, now, others) {
        var from = days ? now - days * 864e5 : 0, src = (list || []).filter(function (p) { return (+p.endedAt || 0) >= from && p.rounds && p.rounds.length; });
        var out = { total: src.length, sec: 0, wins: 0, decided: 0, most: null, games: [] }, d14 = day0(now) - 13 * 864e5;
        src.forEach(function (p) { out.sec += +p.sec || 0; if (p.win === 'w') out.wins++; if (p.win === 'w' || p.win === 'l' || p.win === 'd') out.decided++; });
        GAMES.forEach(function (G) {
            var ps = src.filter(function (p) { return is(p, G[0]); }).sort(function (a, b) { return (b.endedAt || 0) - (a.endedAt || 0); }); if (!ps.length) return;
            var all = []; ps.forEach(function (p) { all = all.concat(p.rounds); });
            var r = { key: G[0], icon: G[1], name: G[2], tip: G[3] || '', n: ps.length, wins: ps.filter(function (p) { return p.win === 'w'; }).length, decided: ps.filter(function (p) { return p.win === 'w' || p.win === 'l' || p.win === 'd'; }).length,
                per: avg(all), unit: UNIT[G[0]] || 'round', best: best(G[0], ps), last: ps[0].endedAt || 0, lastRounds: ps[0].rounds, flag: '', days: [] };
            if (G[0] === 'count') r.right = avg(ps.map(function (p) { return +(String(p.score).split('/')[0]) || 0; }));
            var oth = rows(others || [], G[0]).filter(function (x) { return x.userId !== userId; }).map(function (x) { return x.perRound; });
            if (oth.length >= 2) { var mid = median(oth); r.flag = r.per >= mid * 1.5 ? 'slow' : r.per <= mid * 0.6 ? 'fast' : ''; }
            for (var i = 0; i < 14; i++) { var a = d14 + i * 864e5; r.days.push((list || []).filter(function (p) { return is(p, G[0]) && p.rounds && p.rounds.length && day0(+p.endedAt || 0) === a; }).length); }
            out.games.push(r);
        });
        out.games.sort(function (a, b) { return b.n - a.n || b.last - a.last; });
        out.most = out.games[0] || null;
        return out;
    }
    var UCSS = '#insight-games-view{font-size:.92em;color:#0f172a}#insight-games-view .gu-bar{display:flex;gap:6px;align-items:center;margin-bottom:12px;flex-wrap:wrap}#insight-games-view .gu-k{font-size:.75em;font-weight:800;color:#94a3b8;letter-spacing:.05em}'
        + '#insight-games-view .gu-pill{width:auto;margin:0;min-height:34px;border:1px solid #cbd5e1;border-radius:999px;padding:4px 14px;font-weight:800;font-size:.85em;background:#fff;color:#0f172a;cursor:pointer;box-shadow:none;font-family:inherit}#insight-games-view .gu-pill.on{background:#0f172a;color:#fff;border-color:#0f172a}'
        + '#insight-games-view .gu-sum{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px}#insight-games-view .gu-sum div{flex:1;min-width:150px;background:linear-gradient(#f8fafc,#fff);border:1px solid #f1f5f9;border-radius:14px;padding:12px 14px;text-align:center}'
        + '#insight-games-view .gu-sum small{display:block;color:#64748b;font-weight:600}#insight-games-view .gu-sum b{font-size:1.5em}#insight-games-view .gu-sum b small{display:inline;font-size:.6em}'
        + '#insight-games-view .gu-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;margin-bottom:16px}#insight-games-view .gu-card{border:1px solid #e2e8f0;border-radius:16px;padding:12px 14px;background:#fff;display:flex;flex-direction:column;gap:6px}'
        + '#insight-games-view .gu-card h4{margin:0;font-size:1em;display:flex;align-items:center;gap:6px}#insight-games-view .gu-card h4 span{font-size:1.4em}#insight-games-view .gu-big{display:flex;justify-content:space-between;align-items:flex-end}#insight-games-view .gu-big b{font-size:1.7em;line-height:1}'
        + '#insight-games-view .gu-row{display:flex;justify-content:space-between;gap:8px;color:#475569;font-size:.86em;white-space:nowrap}#insight-games-view .gu-row b{color:#0f172a}#insight-games-view .gu-win{height:6px;border-radius:999px;background:#e2e8f0;overflow:hidden}#insight-games-view .gu-win i{display:block;height:100%;background:#16a34a}'
        + '#insight-games-view .gu-sp{display:inline-flex;align-items:flex-end;gap:2px;height:22px}#insight-games-view .gu-sp i{width:6px;background:#93c5fd;border-radius:2px 2px 0 0}#insight-games-view .gu-sp i.hi{background:#f97316}'
        + '#insight-games-view .gu-h{font-weight:800;margin-bottom:6px}#insight-games-view .gu-h small{color:#64748b;font-weight:600}#insight-games-view .gu-days{display:grid;grid-template-columns:170px repeat(14,1fr);gap:3px;align-items:center;font-size:.8em;margin-bottom:10px}'
        + '#insight-games-view .gu-days .d{height:20px;border-radius:5px;background:#f1f5f9}#insight-games-view .gu-days .d.p1{background:#bfdbfe}#insight-games-view .gu-days .d.p2{background:#60a5fa}#insight-games-view .gu-days .d.p3{background:#2563eb}#insight-games-view .gu-days .h{color:#94a3b8;text-align:center;font-weight:700}'
        + '#insight-games-view .gu-days .g{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#insight-games-view .gu-note{color:#64748b;font-size:.8em}'
        + '@media (max-width:700px){#insight-games-view .gu-days{grid-template-columns:34px repeat(14,1fr)}#insight-games-view .gu-days .g b{display:none}}';
    function userHtml(st, now) {
        var pills = '<div class="gu-bar" role="group" aria-label="Window"><span class="gu-k">WINDOW</span>' + [[7, '7d'], [30, '30d'], [0, 'All']].map(function (w) { return '<button type="button" class="gu-pill' + (uWin === w[0] ? ' on' : '') + '" aria-pressed="' + (uWin === w[0]) + '" onclick="gameAdmin.userWin(' + w[0] + ')">' + w[1] + '</button>'; }).join('') + '</div>';
        if (!st.total) return pills + '<div class="gu-note" id="gu-empty">No finished game in this window. Games are counted from 2026-11-25, and only when played to the end while signed in.</div>';
        var pct = function (a, b) { return b ? Math.round(100 * a / b) : 0; };
        var sum = '<div class="gu-sum" id="gu-sum"><div><small>Games played</small><b>' + st.total + '</b></div><div><small>Time in games</small><b>' + dur(st.sec) + '</b></div>'
            + '<div><small>Wins</small><b style="color:#16a34a">' + st.wins + '/' + st.decided + ' <small style="color:#64748b">(' + pct(st.wins, st.decided) + '%)</small></b></div>'
            + '<div><small>Plays most</small><b>' + st.most.icon + ' <small>' + esc(st.most.name) + '</small></b></div></div>';
        var sp = function (r) { var mx = Math.max.apply(null, r.concat([1])), hi = r.indexOf(mx); return '<span class="gu-sp" title="' + r.map(fmt).join(' · ') + ' s">' + r.map(function (s, i) { return '<i' + (i === hi ? ' class="hi"' : '') + ' style="height:' + Math.max(15, Math.round(s / mx * 100)) + '%"></i>'; }).join('') + '</span>'; };
        var cards = '<div class="gu-cards" id="gu-cards">' + st.games.map(function (g) {
            return '<div class="gu-card" data-game="' + g.key + '"' + (g.tip ? ' title="' + g.tip + '"' : '') + '><h4><span>' + g.icon + '</span>' + esc(g.name) + '</h4>'
                + '<div class="gu-big"><span><b>' + g.n + '</b> <small style="color:#64748b">play' + (g.n === 1 ? '' : 's') + '</small></span>' + sp(g.lastRounds) + '</div>'
                + (g.key === 'count' ? '<div class="gu-row"><span>✓ right</span><b>' + g.right.toFixed(1) + '/5</b></div>'
                    : g.decided ? '<div class="gu-win"><i style="width:' + pct(g.wins, g.decided) + '%"></i></div><div class="gu-row"><span>🏆 wins</span><b>' + g.wins + '/' + g.decided + ' · ' + pct(g.wins, g.decided) + '%</b></div>' : '<div class="gu-row"><span>🏆 wins</span><b>—</b></div>')
                + '<div class="gu-row"><span>⌛ / ' + g.unit + '</span><b>' + fmt(g.per) + ' s' + (g.flag === 'slow' ? ' 🐢' : g.flag === 'fast' ? ' ⚡' : '') + '</b></div>'
                + '<div class="gu-row"><span>Best</span><b>' + g.best + '</b></div><div class="gu-row"><span>Last</span><span>' + ago(g.last, now) + '</span></div></div>';
        }).join('') + '</div>';
        var d0 = day0(now) - 13 * 864e5, head = ''; for (var i = 0; i < 14; i++) head += '<span class="h">' + new Date(d0 + i * 864e5).getDate() + '</span>';
        var days = '<div class="gu-h">Days played · last 14 days <small>(darker = more games that day)</small></div><div class="gu-days" id="gu-days"><span></span>' + head
            + st.games.map(function (g) { return '<span class="g">' + g.icon + ' <b>' + esc(g.name) + '</b></span>' + g.days.map(function (n) { return '<span class="d' + (n ? ' p' + Math.min(3, n) : '') + '"' + (n ? ' title="' + n + '"' : '') + '></span>'; }).join(''); }).join('') + '</div>';
        return pills + sum + cards + days + '<div class="gu-note">🐢 much slower than the other interns in that game (last 7 days) · ⚡ much faster · 🟧 the longest round of the last game</div>';
    }
    function userRender() {
        var host = document.getElementById('insight-games-view'); if (!host || !uId) return;
        if (!document.getElementById('gu-css')) { var s = document.createElement('style'); s.id = 'gu-css'; s.textContent = UCSS; document.head.appendChild(s); }
        var c = uCache[uId];
        host.innerHTML = !c ? '<div class="gu-note">Loading…</div>' : c.fail ? '<div class="gu-note" id="gu-fail">Could not read the games. Try again in a moment.</div>' : userHtml(userStats(c.list, uId, uWin, Date.now(), plays), Date.now());
    }
    function user(id) {   // the tab was opened for this person
        uId = id; userRender();
        var c = uCache[id]; if (!id || typeof db === 'undefined' || (c && !c.fail && Date.now() - c.at < 5 * 60000)) return;
        db.collection('game_plays').where('userId', '==', id).get()
            .then(function (s) { uCache[id] = { at: Date.now(), list: s.docs.map(function (d) { return d.data(); }) }; if (uId === id) userRender(); },
                function () { uCache[id] = { at: 0, fail: true, list: [] }; if (uId === id) userRender(); });
    }
    window.gameAdmin = { user: user, userStats: userStats, userWin: function (d) { uWin = d === 7 ? 7 : d === 30 ? 30 : 0; userRender(); }, _userSet: function (id, l) { uCache[id] = { at: Date.now(), list: l || [] }; uId = id; userRender(); },
        refresh: refresh, rows: rows, pick: function (g) { pick = g; render(); }, song: function (k) { kb = k; render(); }, _set: function (l) { plays = l || []; render(); },
        notes: function (g) { notePick = g; view = 'notes'; render(); }, _setNotes: function (j) { notesData = j; notesAsked = true; render(); },
        view: function (v) { view = v === 'rank' ? 'rank' : v === 'notes' ? 'notes' : 'time'; if (view === 'rank' && per === 'all') loadAll(); else render(); },
        per: function (k) { per = k === 'all' ? 'all' : 'week'; if (per === 'all') loadAll(); else render(); },
        _setAll: function (l) { all = l || []; allAt = Date.now(); render(); } };
})();
