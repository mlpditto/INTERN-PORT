/* V101.429 🧊 Count Fast with friends (owner 2026-12-02: every game gets 🌐 friends). Everyone races on the SAME 5 pictures at once:
   the referee (roomAct game 'count', functions/room-count.js) picks a seed per question; this page draws the picture from it with
   count-rules.js (CountRules.picture), so every phone sees the same one. Drawn inside the Count Fast popup: count.js shows the 🤖 Solo │
   🌐 Friends rail, CGOnline.lobbyHtml() under 🌐 and CGOnline.html() while a room is open. Reads rooms/{id} (who is in, the question,
   who has answered, and at the reveal everyone's answer and points) and rooms/{id}/hand/{my login} (my own answer). Sends create / join /
   start / answer / next / claim / resign / cancel. ⏱ 30 s a question by the server clock; out of time a phone asks the room to go on.
   📤 invites in LINE (?count=<code>). game_plays: game 'count', mode 'live' (the 🏆 board counts solo 🥄🥄🥄 only). window.CGOnline. */
(function () {
    'use strict';
    var st = { uid: null, list: [], err: '', msg: '', busy: false, open: null, room: null, hand: null, unList: null, unRoom: null, unHand: null, tick: null, pending: null, tried: false, claiming: false, logged: {}, mode: 'rect', lv: 2, typed: '', tq: -1 };
    var MODES = { rect: ['🟥', 'Rectangles', 'มีสี่เหลี่ยมกี่รูป?'], cube: ['🧊', 'Cubes', 'มีลูกบาศก์กี่ก้อน?'] };
    function R() { return window.CountRules; }
    function rr() { if (window.CG && CG._net) CG._net.render(); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function call(data) { return Promise.resolve(window.ensureAuthLink && ensureAuthLink()).then(function () { return firebase.functions().httpsCallable('roomAct')(Object.assign({ game: 'count' }, data)); }).then(function (r) { return r.data || {}; }); }
    function msg(e) {
        var c = e && e.details && e.details.code;
        return { 'no-room': 'No open room with that code', kicked: 'The host removed you from this room', full: 'Room full (6)', started: 'Already started', few: 'Needs 2 players', early: 'There is still time', late: 'Time is up', sent: 'Already answered', 'not-now': 'Too late for that', 'not-host': 'Only the host does that', 'not-playing': 'The game is over', left: 'You left this game', 'bad-answer': 'A number 0–99' }[c]
            || (e && e.code === 'permission-denied' ? 'Open the app in LINE first' : 'Failed · try again');
    }
    function pface(p, sz) {
        sz = sz || 26;
        if (p && p.px && window.PixelAvatar && PixelAvatar.ok(p.px)) return PixelAvatar.face(p.px, sz, 'cgo-av');
        if (p && p.pic) return '<img class="cgo-av" style="width:' + sz + 'px;height:' + sz + 'px;object-fit:cover" src="' + esc(p.pic) + '" alt="" referrerpolicy="no-referrer">';
        return '<span class="cgo-av" style="width:' + sz + 'px;height:' + sz + 'px">' + esc(((p && p.name) || '?').slice(0, 1)) + '</span>';
    }
    function pname(g, u) { return u === st.uid ? 'You' : esc((g.players[u] || {}).name || '?'); }
    function css() {
        if (document.getElementById('cgo-css')) return;
        var s = document.createElement('style'); s.id = 'cgo-css';
        s.textContent = '#countModal .cgo-av{border-radius:50%;background:#ffedd5;color:#9a3412;display:inline-flex;align-items:center;justify-content:center;font-weight:900;flex:none}'
            + '#countModal .cgo-room{display:flex;align-items:center;gap:8px;border:1px solid #fed7aa;border-radius:14px;padding:8px 10px;background:#fff7ed;text-align:left;width:100%;font-weight:800;font-size:.9em;color:#0f172a;min-height:48px}'
            + '#countModal .cgo-room>span{min-width:0;flex:1}#countModal .cgo-room small{display:block;font-weight:600;color:#64748b;font-size:.8em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#countModal .cgo-room .go{color:#ea580c;white-space:nowrap}'
            + '#countModal .cgo-code{display:flex;gap:6px;justify-content:center}#countModal .cgo-code span{width:44px;height:52px;border-radius:12px;background:#fff7ed;border:1px solid #fdba74;color:#c2410c;font-size:28px;font-weight:900;display:flex;align-items:center;justify-content:center}'
            + '#countModal .cgo-join{display:flex;gap:6px}#countModal .cgo-join input{flex:1;min-width:0;font-size:16px;font-weight:900;text-align:center;letter-spacing:4px;border:1px solid #fed7aa;border-radius:12px;padding:8px}#countModal .cgo-join .cg-go{flex:none;padding:8px 16px}'
            + '#countModal .cgo-seats{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}#countModal .cgo-f{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:44px;max-width:64px;font-size:.72em;font-weight:800;color:#334155}'
            + '#countModal .cgo-f .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#countModal .cgo-f.ok .fr{box-shadow:0 0 0 3px #16a34a}#countModal .cgo-f .fr{border-radius:50%;display:flex}#countModal .cgo-f small{color:#64748b}'
            + '#countModal .cgo-pill{border:1px solid #fed7aa;background:#fff;color:#c2410c;border-radius:999px;padding:3px 10px;font-size:.8em;font-weight:800;white-space:nowrap;min-height:32px}'
            + '#countModal .cgo-rows{display:flex;flex-direction:column;gap:6px}#countModal .cgo-r{display:flex;align-items:center;gap:8px;border:1px solid #e2e8f0;border-radius:12px;padding:6px 10px;background:#fff;font-weight:800}'
            + '#countModal .cgo-r.me{border-color:#fb923c;background:#fff7ed}#countModal .cgo-r .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#countModal .cgo-r .a{min-width:44px;text-align:center}#countModal .cgo-r .p{min-width:52px;text-align:right;color:#16a34a}#countModal .cgo-r .p.z{color:#94a3b8}#countModal .cgo-r .t{min-width:44px;text-align:right;color:#0f172a}'
            + '#countModal .cgo-r .rk{width:22px;text-align:center}#countModal .cg-err{color:#b91c1c;font-weight:800;text-align:center;font-size:.85em}';
        document.head.appendChild(s);
    }
    var RETRY_MS = 5000;
    function listed() { var el = document.getElementById('cgo-code'); return !!el && el.getClientRects().length > 0; }
    function failed(m) { st.err = m; st.tried = false; st.failAt = Date.now(); rr(); clearTimeout(st.again); st.again = setTimeout(function () { if (listed()) start(); }, RETRY_MS + 20); }
    function start() {
        if (st.unList || st.tried || Date.now() - (st.failAt || 0) < RETRY_MS) return;
        st.tried = true;
        Promise.resolve(typeof ensureFirebaseAuthReady === 'function' ? ensureFirebaseAuthReady(10000) : null).then(function () {
            var u = window.firebase && firebase.auth && firebase.auth().currentUser; st.uid = u && u.uid;
            if (!st.uid || typeof db === 'undefined') return failed('Open in LINE to play with friends');
            st.err = ''; st.unList = db.collection('rooms').where('authUids', 'array-contains', st.uid).onSnapshot(function (s) {
                st.list = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }).filter(function (x) { return x.game === 'count'; });
                if (st.pending) { var c = st.pending; st.pending = null; CGOnline.join(c); }
                rr();
            }, function () { st.err = 'Could not load rooms'; rr(); });
            rr();
        }).catch(function () { failed('Open in LINE to play with friends'); });
    }
    function busy(p) { st.busy = true; st.msg = ''; rr(); return p.then(function (x) { st.busy = false; rr(); return x; }, function (e) { st.busy = false; st.msg = msg(e); rr(); return null; }); }
    function note() { return st.msg ? '<div class="' + (/^📋/.test(st.msg) ? 'cg-note' : 'cg-err') + '" id="cgo-msg">' + esc(st.msg) + '</div>' : ''; }
    function seatOf(g, u) { return (g.order || []).indexOf(u); }
    function left() { var g = st.room; return g && g.turnDeadline ? Math.max(0, Math.ceil((g.turnDeadline - Date.now()) / 1000)) : 0; }
    function top(t, extra) { return '<div class="cg-top"><h3>' + t + '</h3>' + (extra || '') + (window.CG && CG._snd ? CG._snd() : '') + '<button type="button" class="cg-x" onclick="CGOnline.leave()" aria-label="Back to the rooms">✕</button></div>'; }

    /** the rooms list + ＋ New room + join by code (inside the Count Fast lobby, under 🌐 Friends) */
    function lobbyHtml() {
        css(); start();
        var h = st.err ? '<div class="cg-err">' + esc(st.err) + '</div>' : '';
        h += note();
        st.list.filter(function (x) { return x.status === 'playing' || x.status === 'lobby'; }).sort(function (a, b) { return b.updatedAt - a.updatedAt; }).forEach(function (x) {
            h += '<button type="button" class="cgo-room" data-room="' + x.id + '" onclick="CGOnline.open(\'' + x.id + '\')"><span>🧊 ' + (x.status === 'lobby' ? '🔑 ' + x.code : '👥 ' + x.order.length) + '<small>' + x.order.map(function (u) { return pname(x, u); }).join(' · ') + '</small></span>'
                + (x.status === 'lobby' ? '<span style="flex:none;color:#94a3b8">Waiting…</span>' : '<b class="go">▶ ' + (((x.g && x.g.q) || 0) + 1) + '/5</b>') + '</button>';
        });
        return h + '<div class="cg-note" id="cgo-key" title="เพื่อน 2–6 คน · ภาพเดียวกันพร้อมกัน 5 ข้อ · ข้อละ 30 วินาที · ตอบถูกเร็วได้แต้มมาก&#10;친구 2–6명 · 같은 그림 5문제 · 문제당 30초 · 빨리 맞힐수록 높은 점수">👥 2–6 · the same 5 pictures · ⏱ 30 s each</div>'
            + '<button type="button" class="cg-go" id="cgo-new" onclick="CGOnline.create()"' + (st.busy ? ' disabled' : '') + '>＋ New room · ⚡ live</button>'
            + '<div class="cgo-join"><input id="cgo-code" inputmode="numeric" maxlength="4" placeholder="Room code" aria-label="Room code"><button type="button" class="cg-go" id="cgo-join" onclick="CGOnline.join()">Join</button></div>';
    }
    /** the waiting room: the code, who is in, 🟥 / 🧊 and 🥄 for the host, ▸ Start */
    function roomHtml(g) {
        var host = g.creatorAuth === st.uid, n = g.order.length;
        var pick = host ? '<div class="cg-rail" role="group" aria-label="Mode" id="cgo-modes">' + ['rect', 'cube'].map(function (k) { return '<button type="button" id="cgo-m-' + k + '" class="' + (st.mode === k ? 'on' : '') + '" aria-pressed="' + (st.mode === k) + '" onclick="CGOnline.set(\'mode\',\'' + k + '\')">' + MODES[k][0] + ' ' + MODES[k][1] + '</button>'; }).join('') + '</div>'
            + '<div class="cg-rail" role="group" aria-label="Level" id="cgo-lvs">' + [1, 2, 3].map(function (k) { return '<button type="button" id="cgo-lv' + k + '" class="' + (st.lv === k ? 'on' : '') + '" aria-pressed="' + (st.lv === k) + '" onclick="CGOnline.set(\'lv\',' + k + ')">' + '🥄'.repeat(k) + '</button>'; }).join('') + '</div>' : '';
        return '<div class="cg">' + top('🧊 Room', host ? '<button type="button" class="cgo-pill" id="cgo-invite" onclick="CGOnline.invite()">📤 Invite</button>' : '')
            + '<div class="cgo-code" id="cgo-roomcode">' + g.code.split('').map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>'
            + '<div class="cgo-seats" id="cgo-seats">' + g.order.map(function (u) { return '<div class="cgo-f"><div class="fr">' + pface(g.players[u], 32) + '</div><span class="nm">' + pname(g, u) + '</span><small>' + (u === g.creatorAuth ? 'host' : '✓') + gtag(g, u) + '</small>' + kickBtn(g, u) + '</div>'; }).join('') + '</div>'
            + '<div class="cg-note" id="cgo-room-key">5 pictures · the same for everyone · ⏱ 30 s · right + fast = more 🏆</div>' + pick + note()
            + (host ? '<button type="button" class="cg-go" id="cgo-start" onclick="CGOnline.startGame()"' + (n < 2 || st.busy ? ' disabled' : '') + '>▸ Start · ' + (n < 2 ? 'needs 2' : '👥 ' + n) + '</button>'
                + '<button type="button" class="cg-x" style="align-self:center" onclick="CGOnline.cancel()">✕ Close room</button>' : '<div class="cg-note" id="cgo-wait">⏳ Waiting for the host</div>') + '</div>';
    }
    function closedHtml(text) { return '<div class="cg">' + top('🧊 Room') + '<div class="cg-note" id="cgo-closed">' + text + '</div><button type="button" class="cg-go" id="cgo-rooms" onclick="CGOnline.leave()">⬅ Rooms</button></div>'; }
    function pic(G, q) { return R().picture(G.mode, R().LV[G.lv][q], G.seeds[q]); }
    /** a question: the picture, who has answered, my answer pad */
    function askHtml(g, G, me) {
        var p = pic(G, G.q), l = left(), mine = st.hand && st.hand.q === G.q ? st.hand.a : null, gone = G.left[me];
        if (st.tq !== G.q) { st.tq = G.q; st.typed = ''; }
        var h = '<div class="cg">' + top(MODES[G.mode][0] + ' ' + (G.q + 1) + '/5 · 👥', '<span class="cg-pill t' + (l <= 5 ? ' low' : '') + '" id="cgo-sec">⏱ 0:' + (l < 10 ? '0' : '') + l + '</span>' + (gone ? '' : '<button type="button" class="cg-x" id="cgo-resign" onclick="CGOnline.resign()" aria-label="Leave this game" title="ออกจากเกมนี้ · 게임 나가기">🏳</button>'))
            + '<div class="cg-fig" id="cg-fig">' + CG._svg(p) + '</div>'
            + '<div class="cgo-seats" id="cgo-sent">' + g.order.map(function (u, s) { return '<div class="cgo-f' + (G.sent[s] ? ' ok' : '') + '" data-seat="' + s + '"><div class="fr">' + pface(g.players[u], 26) + '</div><span class="nm">' + pname(g, u) + '</span><small>' + (G.left[s] ? '🏳' : G.sent[s] ? '✓' : '…') + '</small></div>'; }).join('') + '</div>';
        if (gone) return h + '<div class="cg-note">🏳 You left this game</div></div>';
        if (mine != null) return h + '<div class="cg-res ok" id="cgo-mine">📨 ' + mine + ' · waiting for the others</div>' + note() + '</div>';
        return h + '<div class="cg-ask" id="cg-ask">' + MODES[G.mode][2] + '</div>' + note()
            + '<div class="cg-row"><div class="cg-ans" id="cg-ans">' + st.typed + '</div><button type="button" class="cg-go" id="cgo-ok" onclick="CGOnline.ok()" aria-label="Answer"' + (st.typed === '' || st.busy ? ' disabled' : '') + '>✓</button></div><div class="cg-pad">'
            + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (k) { return '<button type="button" onclick="CGOnline.key(' + k + ')">' + k + '</button>'; }).join('')
            + '<button type="button" onclick="CGOnline.key(\'del\')" aria-label="Delete">⌫</button><button type="button" onclick="CGOnline.key(0)">0</button></div></div>';
    }
    /** the reveal: the answer explained, everyone's answer, ✓ / ✗, points */
    function showHtml(g, G, me) {
        var p = pic(G, G.q), host = g.creatorAuth === st.uid, l = left(), ex = CG._answer(p);
        var rows = g.order.map(function (u, s) { var r = G.res[s]; return '<div class="cgo-r' + (s === me ? ' me' : '') + '" data-seat="' + s + '">' + pface(g.players[u], 24) + '<span class="nm">' + pname(g, u) + '</span><span class="a">' + (r.a == null ? '⏱' : (r.ok ? '✓ ' : '✗ ') + r.a) + '</span><span class="p' + (r.pts ? '' : ' z') + '">+' + r.pts + '</span><span class="t">' + G.pts[s] + '</span></div>'; }).join('');
        return '<div class="cg">' + top(MODES[G.mode][0] + ' ' + (G.q + 1) + '/5 · ' + G.answer)
            + '<div class="cg-fig" id="cg-fig"' + (p.mode === 'rect' ? ' style="display:none"' : '') + '>' + ex[0] + '</div>' + ex[1]
            + '<div class="cg-res ok" id="cgo-truth">= ' + G.answer + '</div><div class="cgo-rows" id="cgo-res">' + rows + '</div>' + note()
            + (host ? '<button type="button" class="cg-go" id="cgo-next" onclick="CGOnline.next()"' + (st.busy ? ' disabled' : '') + '>' + (G.q + 1 < 5 ? '▸ Next picture' : '🏁 Results') + '</button>'
                : '<div class="cg-note" id="cgo-wait">⏳ Host · on by itself in <span id="cgo-hostsec">' + l + '</span> s</div>') + '</div>';
    }
    function endHtml(g, G, me) {
        var rank = (g.result && g.result.rank) || [], medal = ['🥇', '🥈', '🥉'];
        var rows = rank.map(function (u, i) { var s = seatOf(g, u); return '<div class="cgo-r' + (u === st.uid ? ' me' : '') + '"><span class="rk">' + (medal[i] || i + 1) + '</span>' + pface(g.players[u], 24) + '<span class="nm">' + pname(g, u) + '</span><span class="a">✓ ' + G.right[s] + '/5</span><span class="t">' + G.pts[s] + '</span></div>'; }).join('');
        var place = rank.indexOf(st.uid) + 1;
        return '<div class="cg">' + top('🏁 Results') + '<div class="cg-ans" id="cgo-final">' + (place === 1 ? '🏆 You win' : '🏆 ' + pname(g, rank[0]) + ' wins') + '</div>'
            + '<div class="cgo-rows" id="cgo-rank">' + rows + '</div><div class="cg-note">#' + place + ' of ' + rank.length + ' · ' + MODES[G.mode][0] + ' ' + '🥄'.repeat(G.lv) + '</div>'
            + '<button type="button" class="cg-go" id="cgo-rooms" onclick="CGOnline.leave()">⬅ Rooms</button></div>';
    }
    /** what count.js draws while a room is open */
    function html() {
        css();
        var g = st.room, load = '<div class="cg">' + top('🧊 Room') + '<div class="cg-note">Loading…</div></div>';
        if (!g) return load;
        if (g.status === 'lobby') return roomHtml(g);
        var G = g.g, me = seatOf(g, st.uid);
        if (!G || me < 0) return closedHtml('This room is closed');
        if (g.status === 'done' && G.phase !== 'end') return closedHtml('Everyone left · the game is over');
        if (window.GameLog && !isGuest() && !g.players[st.uid].left && !st.logged[st.open]) {   // the time I spend, a question at a time; one game_plays doc at the end
            var done = G.phase === 'end', rank = (g.result && g.result.rank) || [];
            try { GameLog.see('count', { id: st.open, n: G.hist.length, done: done, mode: 'live', win: done ? (rank[0] === st.uid ? 'w' : 'l') : null, score: done ? String(G.pts[me]) : '', res: G.hist.map(function (x) { return x.r[me].ok ? 'R' : '.'; }) }); } catch (e) { }
            if (done) st.logged[st.open] = 1;
        }
        return G.phase === 'ask' ? askHtml(g, G, me) : G.phase === 'show' ? showHtml(g, G, me) : endHtml(g, G, me);
    }
    /** twice a second: the clock; when it runs out a phone asks the room to go on (the host's first, the others a little later) */
    function tick() {
        clearInterval(st.tick);
        st.tick = setInterval(function () {
            var g = st.room; if (!g || g.status !== 'playing' || !g.g || !g.turnDeadline) return;
            var l = left(), e = document.getElementById('cgo-sec'), nx = document.getElementById('cgo-hostsec');
            if (e) { e.textContent = '⏱ 0:' + (l < 10 ? '0' : '') + l; e.classList.toggle('low', l <= 5); }
            if (nx) nx.textContent = l;
            var over = Date.now() - g.turnDeadline, me = seatOf(g, st.uid);
            if (over < 0 || st.busy) return;
            if (over > 600 + (g.creatorAuth === st.uid ? 0 : 600 * (1 + Math.max(0, me))) && !st.claiming) { st.claiming = true; call({ action: 'claim', roomId: st.open }).then(function () { st.claiming = false; }, function () { st.claiming = false; }); }
        }, 500);
    }
    function share(alt, title, big, button, uri) {
        var card = { type: 'flex', altText: alt, contents: { type: 'bubble', size: 'kilo',
            header: { type: 'box', layout: 'vertical', backgroundColor: '#fff7ed', paddingAll: '16px', contents: [{ type: 'text', text: '🧊 Count Fast', color: '#ea580c', size: 'xs', weight: 'bold' }, { type: 'text', text: title, color: '#0f172a', size: 'lg', weight: 'bold', wrap: true }] },
            body: { type: 'box', layout: 'vertical', contents: [{ type: 'text', text: big, size: 'xxl', weight: 'bold', align: 'center' }, { type: 'text', text: 'Count the same pictures · fastest right answer wins', size: 'xs', color: '#6b7280', align: 'center', wrap: true }] },
            footer: { type: 'box', layout: 'vertical', contents: [{ type: 'button', style: 'primary', color: '#ea580c', height: 'sm', action: { type: 'uri', label: button, uri: uri } }] } } };
        var text = alt + '\n' + uri;
        var viaLine = window.liff && liff.isApiAvailable && liff.isApiAvailable('shareTargetPicker') && (!liff.isLoggedIn || liff.isLoggedIn()) ? Promise.resolve(liff.shareTargetPicker([card])).then(function (x) { return x ? 'sent' : 'closed'; }, function () { return null; }) : Promise.resolve(null);
        return viaLine.then(function (x) {
            if (x === 'sent' || x === 'closed') return x === 'sent';
            if (navigator.share) return navigator.share({ text: text }).then(function () { return true; }, function () { return false; });
            try { return navigator.clipboard.writeText(text).then(function () { st.msg = '📋 Link copied'; rr(); return true; }, function () { return false; }); } catch (e) { return false; }
        });
    }
    function link(q) { return 'https://liff.line.me/' + (typeof USER_LIFF_ID !== 'undefined' ? USER_LIFF_ID : '') + '?count=' + q; }

    // 👥 guests + the host's ✕ in the waiting room (docs/features/room-guest-kick.md). A guest (LINE, not registered in the app) plays
    // but writes no game_plays (no 🏆 Top 5). The host removes a player before the start; the removed phone goes back to the rooms.
    var KICKED = 'The host removed you from this room';
    function isGuest() { var g = st.room; return !!(g && g.players && (g.players[st.uid] || {}).guest); }
    function gtag(g, u) { return (g.players[u] || {}).guest ? ' · guest' : ''; }
    function kickBtn(g, u) {
        if (g.status !== 'lobby' || g.creatorAuth !== st.uid || u === st.uid || u === g.creatorAuth) return '';
        var n = esc((g.players[u] || {}).name || '?');
        return '<button type="button" class="ip-kick" data-kick="' + esc(u) + '" aria-label="Remove ' + n + '" title="Remove ' + n + '" onclick="CGOnline.kick(&quot;' + esc(u) + '&quot;)" style="flex:none;border:0;background:#fee2e2;color:#b91c1c;border-radius:50%;width:20px;height:20px;padding:0;font-size:11px;font-weight:900;line-height:20px;cursor:pointer">✕</button>';
    }
    /** removed by the host: the room no longer lists me, or can no longer be read → back to the rooms with the message */
    function kickedOut() { CGOnline.leave(); st.room = null; st.msg = KICKED; rr(); }
    function gone(s) { var x = s && s.exists ? s.data() : null; if (!x || !st.uid || (x.authUids || []).indexOf(st.uid) >= 0) return false; kickedOut(); return true; }
    function lost(e) { if (!(st.room && st.room.status === 'lobby' && e && e.code === 'permission-denied')) return false; kickedOut(); return true; }

    window.CGOnline = {
        lobbyHtml: lobbyHtml, html: html,
        active: function () { return !!st.open; },
        /** a question is on and I can still type (count.js sends keys here) */
        typing: function () { var g = st.room, G = g && g.g; return !!(G && g.status === 'playing' && G.phase === 'ask' && !(st.hand && st.hand.q === G.q) && !G.left[seatOf(g, st.uid)]); },
        set: function (k, v) { if (k === 'mode' && MODES[v]) st.mode = v; if (k === 'lv' && v >= 1 && v <= 3) st.lv = v; rr(); },
        key: function (k) {
            if (!CGOnline.typing()) return;
            st.typed = k === 'del' ? st.typed.slice(0, -1) : (st.typed + k).replace(/^0+(?=\d)/, '').slice(0, 2);
            var a = document.getElementById('cg-ans'); if (a) a.textContent = st.typed; var o = document.getElementById('cgo-ok'); if (o) o.disabled = st.typed === '';
        },
        ok: function () { var G = st.room && st.room.g; if (!G || st.typed === '' || st.busy) return; return busy(call({ action: 'answer', roomId: st.open, q: G.q, a: +st.typed })); },
        create: function () { return busy(call({ action: 'create' })).then(function (r) { if (r && r.roomId) CGOnline.open(r.roomId); }); },
        join: function (code) {
            var el = document.getElementById('cgo-code'); code = String(code || (el && el.value) || '').replace(/\D/g, '');
            if (code.length !== 4) { st.msg = 'Enter the 4-digit code'; return rr(); }
            if (!st.uid) { st.pending = code; start(); return; }
            return busy(call({ action: 'join', code: code })).then(function (r) { if (r && r.roomId) CGOnline.open(r.roomId); });
        },
        open: function (id) {
            CGOnline.close(); st.open = id; st.room = null; st.hand = null; st.msg = ''; st.typed = ''; st.tq = -1;
            st.unRoom = db.collection('rooms').doc(id).onSnapshot(function (s) { if (gone(s)) return; var was = st.room && st.room.wait; st.room = s.exists ? s.data() : null; if (st.room && st.room.wait !== was) st.msg = ''; rr(); }, function (e) { if (lost(e)) return; st.msg = 'Could not load the room'; rr(); });
            st.unHand = db.collection('rooms').doc(id).collection('hand').doc(st.uid).onSnapshot(function (s) { st.hand = s.exists ? s.data() : null; rr(); }, function () { });
            tick(); rr();
        },
        close: function () { if (st.unRoom) st.unRoom(); if (st.unHand) st.unHand(); st.unRoom = st.unHand = null; clearInterval(st.tick); st.open = null; },
        leave: function () { CGOnline.close(); rr(); },
        invite: function () { var g = st.room; if (!g) return; var nm = (g.players[g.creatorAuth] || {}).name || 'A friend'; return share('🧊 ' + nm + ' invites you to Count Fast · code ' + g.code, nm + ' invites you', '🔑 ' + g.code, '▸ Join', link(g.code)); },
        startGame: function () { return busy(call({ action: 'start', roomId: st.open, mode: st.mode, level: st.lv })); },
        cancel: function () { return busy(call({ action: 'cancel', roomId: st.open })); },
        kick: function (u) { var g = st.room; if (!g || !st.open) return; var n = (g.players[u] || {}).name || 'this player'; if (!window.confirm('Remove ' + n + ' from the room?')) return; return busy(call({ action: 'kick', roomId: st.open, target: u })); },
        next: function () { if (st.busy) return; return busy(call({ action: 'next', roomId: st.open })); },
        resign: function () { if (!st.open || !window.confirm('Leave this game?')) return; return busy(call({ action: 'resign', roomId: st.open })).then(function (r) { if (r) CGOnline.leave(); }); },
        deepLink: function (v) { v = String(v || ''); if (/^\d{4}$/.test(v)) { if (st.uid) CGOnline.join(v); else { st.pending = v; start(); } } },
        _st: function () { return st; }
    };
})();
