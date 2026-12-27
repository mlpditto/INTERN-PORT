/* V101.509 🎪 Party Night with friends (docs/features/party-room.md R1–R13, owner approved 2026-12-09). Rooms of 2–9 people (owner 2026-12-26); 🤖 🥄🥄
   fill the table to 3 seats and the host may ask for up to 9 seats in all. Drawn inside the 🎪 popup through the kit's net hooks:
   party.js spec.net → window.PTOnline; the 🌐 Friends tab = lobbyHtml() (my rooms, ＋ New room, Join by code); a room open = view()
   (the waiting room here; a night in play / over is drawn by party.js's own screens through PT._live, from a copy of the room turned
   so that my seat is seat 0).
   The referee is roomAct with game 'party' (functions/room-party.js). This file reads rooms/{id} (who moved ⏳ / ✋ / ✅, the opened 🐑
   picks, the points, the finished rounds, the deadline) and rooms/{id}/hand/{my login} (my own size / pick / number / Go) and sends
   create / join / start / cancel / kick / claim / resign / pump / stop / pick / point / go / clock.
   R3 the clock is the server's: phones count down to `turnDeadline` with the server time every reply carries; past it any phone asks
   `claim`. R5 🎈 grows at once on my tap, one call per pump; a 💥 from the referee wins. R7 🐑 / 🎯 the newest pick is sent (one call
   in flight, the latest waits). R8 back in the room = my seat; offline / a listener error / a stale deadline → "Reconnecting…" in the
   header and my taps wait (as ♟ grid-online.js V101.507). R10 🏳 Leave game → my seat plays on as a 🤖. R12 a registered player logs
   one game_plays 'party' with mode 'room-<n>p' (never in the 🏆 Top 5). 📤 invites in LINE (?party=<code>). window.PTOnline. */
(function () {
    'use strict';
    var st = { uid: null, list: [], err: '', msg: '', busy: false, open: null, room: null, hand: null, unList: null, unRoom: null, unHand: null, tick: null, pending: null, tried: false, skew: 0, sig: '', claimAt: 0, failAt: 0,
        off: false, roomErr: false, cache: false, fresh: true, seats: 0, key: '', loc: null, left: -1, tickCue: -1 };
    var RETRY_MS = 5000, STALE_MS = 5000, SEATS = 9, FULL = { card: 5, result: 5, reveal: 3, b: 25, g: 11, t: 20, p: 25 };
    function K() { return window.PT && PT.K; }
    function R() { return window.PartyRules; }
    function rr() { var k = K(); if (k && k.shown()) k.render(); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function now() { return Date.now() + st.skew; }
    function call(data) {
        var t0 = Date.now();
        return Promise.resolve(window.ensureAuthLink && ensureAuthLink()).then(function () { return firebase.functions().httpsCallable('roomAct')(Object.assign({ game: 'party' }, data)); })
            .then(function (r) { var x = r.data || {}; if (typeof x.now === 'number') st.skew = x.now - Math.round((t0 + Date.now()) / 2); back(); return x; });
    }
    function msg(e) {
        var c = e && e.details && e.details.code;
        return { 'no-room': 'No open room with that code', kicked: 'The host removed you from this room', full: 'Room full (9)', started: 'Already started', few: 'Needs 2 players',
            'not-host': 'Only the host does that', 'not-yours': 'Only the host does that', 'not-playing': 'The game is over', left: 'You left this game', 'bad-seats': '3–9 seats',
            early: 'Not yet', late: 'Out of time', 'not-now': 'Not now' }[c]
            || (e && e.code === 'permission-denied' ? 'Open the app in LINE first' : 'Failed · try again');
    }
    function pface(p, sz) {
        sz = sz || 26;
        if (p && p.bot) return '<span class="pt-av" style="width:' + sz + 'px;height:' + sz + 'px;font-size:' + Math.round(sz * 0.7) + 'px;background:none">🤖</span>';
        if (p && p.px && window.PixelAvatar && PixelAvatar.ok(p.px)) return PixelAvatar.face(p.px, sz, 'pt-av');
        if (p && p.pic) return '<img class="pt-av" style="width:' + sz + 'px;height:' + sz + 'px;object-fit:cover;border-radius:50%" src="' + esc(p.pic) + '" alt="" referrerpolicy="no-referrer">';
        return '<span class="pt-av" style="width:' + sz + 'px;height:' + sz + 'px">' + esc(((p && p.name) || '?').slice(0, 1)) + '</span>';
    }
    function pname(g, u) { return u === st.uid ? 'You' : esc((g.players[u] || {}).name || '?'); }
    function css() {
        if (document.getElementById('pto-css')) return;
        var M = '#ptModal', s = document.createElement('style'); s.id = 'pto-css';
        s.textContent = M + ' .pto-room{display:flex;align-items:center;gap:8px;border:1px solid #45306e;border-radius:14px;padding:8px 10px;background:#2b1a4a;text-align:left;width:100%;font-weight:800;font-size:.9em;color:#fdf4ff;min-height:48px}'
            + M + ' .pto-room>span{min-width:0;flex:1}' + M + ' .pto-room small{display:block;font-weight:600;color:#c4b5fd;font-size:.8em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' + M + ' .pto-room .go{color:#fde68a;white-space:nowrap;flex:none}' + M + ' .pto-room .wait{color:#a78bfa;white-space:nowrap;flex:none}'
            + M + ' .pto-coderow{display:flex;align-items:center;gap:8px;justify-content:space-between;background:#2b1a4a;border:1px solid #45306e;border-radius:14px;padding:8px 10px;min-width:0}' + M + ' .pto-coderow .pto-pill{flex:none;padding:4px 8px}' + M + ' .pto-coderow .lab{min-width:0;font-size:.72em;font-weight:900;color:#a78bfa;letter-spacing:.06em}'
            + M + ' .pto-code{display:flex;gap:3px;flex:none}' + M + ' .pto-code span{width:28px;height:40px;border-radius:10px;background:#1f1235;border:1px solid #f472b6;color:#fde68a;font-size:21px;font-weight:900;display:flex;align-items:center;justify-content:center}'
            + M + ' .pto-pill{border:1px solid #45306e;background:#1f1235;color:#fde68a;border-radius:999px;padding:4px 10px;font-size:.8em;font-weight:800;white-space:nowrap;min-height:36px}'
            + M + ' .pto-ppl{display:flex;flex-direction:column;gap:5px}' + M + ' .pto-p{display:flex;align-items:center;gap:8px;background:#2b1a4a;border:1px solid #45306e;border-radius:12px;padding:4px 10px;min-height:38px;font-weight:800;font-size:.9em;color:#fdf4ff;min-width:0}'
            + M + ' .pto-p .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' + M + ' .pto-p small{color:#c4b5fd;font-weight:700}' + M + ' .pto-p.me{box-shadow:inset 4px 0 0 #f472b6}' + M + ' .pto-p.free{color:#a78bfa;border-style:dashed;font-weight:700}'
            + M + ' .pto-join{display:flex;gap:6px}' + M + ' .pto-join input{flex:1;min-width:0;font-size:16px;font-weight:900;text-align:center;letter-spacing:4px;border:1px solid #45306e;background:#1f1235;color:#fde68a;border-radius:12px;padding:8px}'
            + M + ' .pto-join input::placeholder{letter-spacing:normal;color:#a78bfa}' + M + ' .pto-join .pt-go{flex:none;width:auto;padding-left:16px;padding-right:16px;margin:0}' + M + ' .pto-alt{border:1px solid #45306e!important;background:#2b1a4a!important;color:#c4b5fd!important}'
            + M + ' .pto-ok{color:#86efac;font-weight:800;text-align:center;font-size:.85em}' + M + ' .pto-err{color:#fda4af;font-weight:800;text-align:center;font-size:.85em}' + M + ' .pto-note{color:#c4b5fd;font-weight:700;text-align:center;font-size:.8em}'
            + M + ' .pto-seats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}' + M + ' .pto-seats button{border:1px solid #45306e;background:#2b1a4a;color:#fdf4ff;border-radius:12px;font-weight:900;min-height:44px;padding:4px 0;display:flex;flex-direction:column;align-items:center;min-width:0}'
            + M + ' .pto-seats button small{font-size:.66em;color:#c4b5fd;font-weight:700;white-space:nowrap}' + M + ' .pto-seats button.on{border-color:#f472b6;background:#4a1d4f;box-shadow:0 0 0 2px #f472b6}' + M + ' .pto-seats button:disabled{opacity:.4}'
            + M + ' .pto-recon{flex:none;border:1px solid #b45309;background:#451a03;color:#fde68a;border-radius:999px;padding:2px 7px;font-size:.68em;font-weight:800;white-space:nowrap;margin-right:2px}'
            + M + ' .pto-leave{display:block;margin:2px auto 0;border:0;background:none;color:#a78bfa;font-weight:800;font-size:.8em;min-height:36px;padding:4px 12px}'
            + M + ' .pt-top:has(.pto-recon) h3{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
            + '@media (max-width:359px){' + M + ' .pto-recon{font-size:.6em;padding:2px 5px;margin-right:0}}'
            + M + ' .pt-card.pto-card{cursor:default}';
        document.head.appendChild(s);
    }

    // ---- the rooms list (no sign-in → it says so and looks again RETRY_MS later while still on screen) -------------------------------
    function listed() { var el = document.getElementById('pto-code'); return !!el && el.getClientRects().length > 0; }
    function failed(m) { st.err = m; st.tried = false; st.failAt = Date.now(); rr(); clearTimeout(st.again); st.again = setTimeout(function () { if (listed()) start(); }, RETRY_MS + 20); }
    function start() {
        if (st.unList || st.tried || Date.now() - (st.failAt || 0) < RETRY_MS) return;
        st.tried = true;
        Promise.resolve(typeof ensureFirebaseAuthReady === 'function' ? ensureFirebaseAuthReady(10000) : null).then(function () {
            var u = window.firebase && firebase.auth && firebase.auth().currentUser; st.uid = u && u.uid;
            if (!st.uid || typeof db === 'undefined') return failed('Open in LINE to play with friends');
            st.err = ''; st.unList = db.collection('rooms').where('authUids', 'array-contains', st.uid).onSnapshot(function (s) {
                st.list = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }).filter(function (x) { return x.game === 'party'; });
                if (st.pending) { var c = st.pending; st.pending = null; PTOnline.join(c); }
                rr();
            }, function () { st.err = 'Could not load rooms'; rr(); });
            rr();
        }).catch(function () { failed('Open in LINE to play with friends'); });
    }
    function busy(p) { st.busy = true; st.msg = ''; rr(); return p.then(function (x) { st.busy = false; rr(); return x; }, function (e) { st.busy = false; st.msg = msg(e); rr(); return null; }); }
    function note() { return st.msg ? '<div class="' + (/^📋/.test(st.msg) ? 'pto-ok' : 'pto-err') + '" id="pto-msg">' + esc(st.msg) + '</div>' : ''; }
    function mineGone(x) { return !!(x && x.players && (x.players[st.uid] || {}).left); }

    /** the 🌐 Friends tab: my rooms (a night in play can be opened again · R8), ＋ New room, Join by code */
    function lobbyHtml() {
        css(); start();
        var h = st.err ? '<div class="pto-err">' + esc(st.err) + '</div>' : '';
        h += note();
        st.list.filter(function (x) { return (x.status === 'playing' || x.status === 'lobby') && !mineGone(x); }).sort(function (a, b) { return b.updatedAt - a.updatedAt; }).forEach(function (x) {
            var people = x.order.filter(function (u) { return !(x.players[u] || {}).bot; });
            h += '<button type="button" class="pto-room" data-room="' + x.id + '" onclick="PTOnline.open(\'' + x.id + '\')"><span>🎪 ' + (x.status === 'lobby' ? '🔑 ' + x.code : '👥 ' + x.order.length)
                + '<small>' + people.map(function (u) { return pname(x, u); }).join(' · ') + '</small></span>'
                + (x.status === 'lobby' ? '<span class="wait">Waiting…</span>' : '<b class="go">▶ Round ' + ((x.g && x.g.round) || 1) + '/5</b>') + '</button>';
        });
        return h + '<div class="pto-note" id="pto-key" title="2–9 คน · บอทเติมให้ครบ 3 ที่ · ทุกคนเล่นพร้อมกันบนมือถือของตัวเอง&#10;2–9명 · 봇이 3자리까지 채워요 · 각자 휴대폰으로 동시에">👥 2–9 friends · 🤖 fill the table to 3</div>'
            + '<div class="pto-note" id="pto-clock" title="หมดเวลาโดยไม่เล่น = ได้ที่สุดท้าย 0 คะแนนรอบนั้น&#10;시간 안에 안 하면 = 꼴찌 0점">⏱ the server keeps the time · no move = last place, 0 points</div>'
            + '<button type="button" class="pt-go" id="pto-new" onclick="PTOnline.create()"' + (st.busy ? ' disabled' : '') + '>＋ New room</button>'
            + '<div class="pto-join"><input id="pto-code" inputmode="numeric" maxlength="4" placeholder="Room code" aria-label="Room code"><button type="button" class="pt-go" id="pto-join" onclick="PTOnline.join()">Join</button></div>';
    }
    /** R1 the host picks the seats: 3–9 and at least everyone here; the rest are 🤖 🥄🥄 */
    function seatsFor(n) { var s = st.seats || 3; return Math.max(3, n, Math.min(SEATS, s)); }
    function seatPick(g, host) {
        var n = g.order.length, on = seatsFor(n), b = '';
        for (var k = 3; k <= SEATS; k++) {
            var ok = k >= n, bots = k - n;
            b += '<button type="button" id="pto-s' + k + '" class="' + (k === on ? 'on' : '') + '" aria-pressed="' + (k === on) + '"' + (ok && host ? '' : ' disabled') + ' onclick="PTOnline.seats(' + k + ')">' + k + '<small>' + (bots > 0 ? '+' + bots + ' 🤖' : '👥') + '</small></button>';
        }
        return '<div class="pt-lab" title="ที่นั่งทั้งหมด · ที่ว่างเป็นบอท&#10;전체 자리 · 빈자리는 봇">Seats at the table</div><div class="pto-seats" role="group" aria-label="Seats">' + b + '</div>';
    }
    /** the waiting room: the code, 📤 Invite, who is in (guest tag, the host's ✕), the seats, ▸ Start for the host */
    function waitHtml(g) {
        var host = g.creatorAuth === st.uid, n = g.order.length, k = K(), rows = '', seats = seatsFor(n);
        g.order.forEach(function (u) { var p = g.players[u] || {}; rows += '<div class="pto-p' + (u === st.uid ? ' me' : '') + '">' + pface(p, 24) + '<span class="nm">' + pname(g, u) + (u === g.creatorAuth ? ' <small>(host)</small>' : '') + (p.guest ? ' <small>· guest</small>' : '') + '</span>' + kickBtn(g, u) + '</div>'; });
        for (var i = n; i < SEATS; i++) rows += '<div class="pto-p free">' + (i < seats ? '🤖 🥄🥄 · or a friend' : '· (one more seat)') + '</div>';
        return '<div class="pt pto">' + k.top('🎪 Party Night · Friends')
            + '<div class="pto-coderow"><span class="lab">ROOM CODE</span><div class="pto-code" id="pto-roomcode">' + g.code.split('').map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>'
            + '<button type="button" class="pto-pill" id="pto-invite" onclick="PTOnline.invite()">📤 Invite</button></div>'
            + '<div class="pto-ppl" id="pto-seats">' + rows + '</div>'
            + (host ? seatPick(g, host) : '<div class="pto-note" id="pto-room-key">👥 ' + n + ' · 🤖 fill to ' + seats + '</div>') + note()
            + (host ? '<button type="button" class="pt-go" id="pto-start" onclick="PTOnline.startGame()"' + (n < 2 || st.busy ? ' disabled' : '') + '>▸ Start' + (n < 2 ? ' · needs 2' : ' (' + n + ' + ' + (seats - n) + ' 🤖)') + '</button>'
                + '<button type="button" class="pt-go pto-alt" id="pto-cancel" onclick="PTOnline.cancel()">✕ Close room</button>' : '<div class="pto-note" id="pto-wait">⏳ Waiting for the host</div>') + '</div>';
    }
    function closedHtml(text) { var k = K(); return '<div class="pt pto">' + k.top('🎪 Party Night') + '<div class="pto-note" id="pto-closed">' + text + '</div><button type="button" class="pt-go" id="pt-rooms" onclick="PTOnline.leave()">⬅ Rooms</button></div>'; }

    // ---- the night turned so that my seat is seat 0 (party.js draws seat 0 as me) -------------------------------------------------------
    function me() { var g = st.room; return g ? g.order.indexOf(st.uid) : -1; }
    function rot(a, m, n) { if (!a) return a; var o = []; for (var i = 0; i < n; i++) o.push(a[(i + m) % n]); return o; }
    function rkey(G) { return G.phase + ':' + G.r + ':' + (G.k || 0); }
    function local() { var G = st.room.g; if (!st.loc || st.loc.r !== G.r) st.loc = { r: G.r, b: null, g: {}, p: null, np: '', me: { paused: 0 }, gate: null, send: {} }; return st.loc; }
    function handNow() { var h = st.hand, G = st.room.g; return h && h.r === G.r && h.game === G.game ? h : {}; }
    function histRound(x, m, n) {
        var y = { game: x.game, round: x.round, done: true, pop: x.pop, avg: x.avg, target: x.target, k: x.k };
        ['val', 'place', 'gain', 'idle', 'size', 'popped', 'stop', 'leaf', 'go', 'time', 'num', 'out'].forEach(function (f) { if (x[f]) y[f] = rot(x[f], m, n); });
        if (x.opens) { y.picks = x.opens.map(function (o) { return rot(o.g, m, n); }); y.got = x.opens.map(function (o) { return rot(o.l, m, n); }); }
        return y;
    }
    function state() {
        var room = st.room, G = room.g, n = G.n, m = me(), h = handNow(), L = local(), z = function (v) { return G.players.map(function () { return v; }); };
        var players = rot(G.players.map(function (p, s) { var x = room.players[room.order[s]] || {}; return { name: (x.name || p.name) + (x.left ? ' 🤖' : ''), bot: p.bot, level: p.level, px: x.px }; }), m, n);
        var rounds = (G.hist || []).map(function (x) { return histRound(x, m, n); }), st2 = rot(G.st, m, n);
        var ui = { phase: G.phase === 'reveal' ? 'play' : G.phase, reveal: G.phase === 'reveal', me: L.me, np: L.np, res: [], line: '' };
        if (G.game) {
            var Rr = { game: G.game, round: G.round, done: false };
            if (G.game === 'b') {
                var b = L.b || { size: h.size || 0, popped: !!h.popped, stop: !!h.stop };
                Rr.size = z(0); Rr.popped = z(false); Rr.stop = st2.map(function (x) { return x === 2; });
                Rr.size[0] = Math.max(b.size, h.size || 0); Rr.popped[0] = !!(b.popped || h.popped); Rr.stop[0] = !!(b.stop || h.stop) && !Rr.popped[0];
            }
            if (G.game === 'g') {
                var picks = (G.opens || []).map(function (o) { return rot(o.g, m, n); }), mine = L.g[G.k] != null ? L.g[G.k] : h.k === G.k && h.mine != null ? h.mine : -1;
                Rr.k = G.k; Rr.picks = picks; Rr.got = (G.opens || []).map(function (o) { return rot(o.l, m, n); }); Rr.leaf = rot(G.leaf, m, n);
                Rr.now = st2.map(function (x) { return x === 2 ? 0 : -1; }); Rr.now[0] = G.phase === 'reveal' ? -1 : mine;
                ui.gpick = G.phase === 'reveal' ? G.k : G.k + 1;
                ui.timedOut = G.phase === 'reveal' && picks.length > 0 && picks[picks.length - 1][0] < 0;
            }
            if (G.game === 't') {
                Rr.go = st2.map(function (x) { return x >= 1; }); Rr.stop = st2.map(function (x) { return x === 2; }); Rr.time = z(null);
                Rr.go[0] = !!(L.me.t0 || h.go); Rr.stop[0] = !!(L.me.stop != null || h.stop); Rr.time[0] = h.time == null ? null : h.time;
                if (h.go && !L.me.t0) L.me.t0 = 1;   // R8 back in the room after my ▶ Go: the clock is hidden; ✋ Stop sends, the referee times it
            }
            if (G.game === 'p') { Rr.num = st2.map(function (x) { return x === 2 ? 0 : null; }); Rr.num[0] = L.p != null ? L.p : h.mine != null ? h.mine : null; }
            rounds.push(Rr);
        }
        var g = { n: n, r: G.r, pts: rot(G.pts, m, n), players: players, rounds: rounds, order: (G.played || []).slice(), over: G.over ? { win: G.over.win.map(function (s) { return (s - m + n) % n; }) } : null };
        return { g: g, ui: ui };
    }

    /** what the kit draws while a room is open: the waiting room, or the night through party.js's own screens */
    function view() {
        css();
        var g = st.room, k = K();
        if (!g) return '<div class="pt pto">' + k.top('🎪 Party Night') + '<div class="pto-note">Loading…</div></div>';
        if (g.status === 'lobby') return waitHtml(g);
        if (mineGone(g)) return closedHtml('You left this game · your seat plays on as a 🤖');
        if (!g.g || g.status === 'done' && g.g.phase !== 'end') return closedHtml(g.result && g.result.reason === 'left' ? 'The game ended · everyone left' : 'This room is closed');
        var s = state(); log(s);
        return PT._live.html(s, LIVE);
    }
    var LIVE = {
        left: function () { return Math.max(0, st.left); },
        extra: function () { return recon() ? '<span class="pto-recon" id="pto-recon" role="status" title="Reconnecting… · the clock keeps going on the server / กำลังเชื่อมต่อใหม่… · เวลายังเดินต่อบนเซิร์ฟเวอร์ / 다시 연결 중… · 서버 시계는 계속 갑니다">Reconnecting…</span>' : ''; },
        foot: function () { var g = st.room; return g && g.status === 'playing' ? '<button type="button" class="pto-leave" id="pto-leave" onclick="PTOnline.resign()" title="ออกจากเกม · ที่นั่งของคุณเล่นต่อเป็นบอท&#10;게임 나가기 · 내 자리는 봇이 이어서">🏳 Leave game</button>' : ''; },
        tap: function (k, v) { return tap(k, v); },
        busy: function () { return recon(); }
    };
    /** R12 a registered player's night → one game_plays 'party' · mode 'room-<n>p' (not counted in the 🏆 Top 5) */
    function log(s) {
        var g = st.room; if (!window.GameLog || !g || isGuest() || mineGone(g)) return;
        var G = g.g, n = G.n, done = G.phase === 'end' && !!G.over;
        try {
            GameLog.see('party', { id: 'ptr-' + st.open, n: G.r, done: done, mode: 'room-' + n + 'p', win: done ? (s.g.over.win.indexOf(0) >= 0 ? 'w' : 'l') : null, score: String(s.g.pts[0]),
                res: s.g.rounds.filter(function (x) { return x.done; }).map(function (x) { return x.game + (x.idle && x.idle[0] ? 'x' : x.place[0]); }) });
        } catch (e) { }
    }

    // ---- my taps (R5 🎈 one call per pump · R7 the newest 🐑 / 🎯 pick wins · locked while Reconnecting…) -------------------------------
    function live(k) { var g = st.room; return !!(g && g.status === 'playing' && g.g && g.g.phase === 'play' && g.g.game === k && !mineGone(g)); }
    function act(action, data) { return call(Object.assign({ action: action, roomId: st.open }, data || {})); }
    /** one call in flight per kind; a newer value waits and goes when it returns */
    function latest(kind, action, data) {
        var L = local(), q = L.send[kind] || (L.send[kind] = { busy: false, next: null });
        if (q.busy) { q.next = data; return; }
        q.busy = true;
        act(action, data).then(done, done);
        function done() { q.busy = false; if (q.next) { var x = q.next; q.next = null; if (live(kind === 'pick' ? 'g' : 'p')) latest(kind, action, x); } }
    }
    function tap(k, v) {
        var cue = K().cue, L;
        if (recon()) { cue('no'); return; }
        if (k === 'pump' || k === 'stop') {
            if (!live('b')) return; L = local(); var h = handNow();
            var b = L.b || (L.b = { size: h.size || 0, popped: !!h.popped, stop: !!h.stop, pend: 0 });
            if (b.popped || b.stop) return;
            if (k === 'stop') { b.stop = true; cue('tap'); rr(); act('stop').then(function (x) { if (x && x.popped) b.popped = true; rr(); }, function () { b.stop = false; rr(); }); return; }
            b.size++; b.pend++; cue('pump'); rr();
            act('pump').then(function (x) {
                b.pend--;
                if (x.popped) { if (!b.popped) cue('pop'); b.popped = true; b.size = x.size; }
                else if (!b.pend && typeof x.size === 'number') b.size = x.size;
                rr();
            }, function () { b.pend--; rr(); });
            return;
        }
        if (k === 'gate') { if (!live('g')) return; L = local(); L.g[st.room.g.k] = v; cue('tap'); rr(); latest('pick', 'pick', { gate: v }); return; }
        if (k === 'key' || k === 'add') {
            if (!live('p')) return; L = local(); var cur = L.p != null ? L.p : handNow().mine, nn;
            if (k === 'key') { var np = String(L.np || '') + v; if (parseInt(np, 10) > 100) np = String(v); nn = parseInt(np, 10); }
            else nn = cur == null ? 50 : Math.max(0, Math.min(100, cur + v));
            L.np = String(nn); L.p = nn; cue('tap'); rr(); latest('point', 'point', { n: nn }); return;
        }
        if (k === 'go') {
            if (!live('t')) return; L = local(); if (L.me.t0) return;
            L.me.t0 = performance.now(); L.me.paused = 0; cue('tap'); rr(); act('go').then(null, function () { });
            clearInterval(st.clk); st.clk = setInterval(function () { var e = document.getElementById('pt-clk'), m = st.loc && st.loc.me; if (!e || !m || !m.t0 || m.stop != null) { if (!m || m.stop != null) clearInterval(st.clk); return; } var t = PT._live.clockText(m); if (e.textContent !== t) { e.textContent = t; e.classList.toggle('hid', t === '?.??'); } }, 40);
            return;
        }
        if (k === 'halt') {
            if (!live('t')) return; L = local(); if (!L.me.t0 || L.me.stop != null) return;
            var sec = Math.max(0, (performance.now() - L.me.t0) / 1000); L.me.stop = sec; clearInterval(st.clk); cue('tap'); rr();
            act('clock', { sec: Math.round(sec * 1000) / 1000 }).then(null, function () { });
        }
    }

    // ---- R8 Reconnecting… (as ♟ grid-online.js V101.507): offline, a listener error, the room from the cache, a deadline 5 s gone ---------
    function recon() {
        var g = st.room; if (!st.open || !g || g.status !== 'playing' || !g.g) return false;
        return st.off || st.roomErr || st.cache || !st.fresh || (g.turnDeadline > 0 && now() > g.turnDeadline + STALE_MS);
    }
    function back() { if (!st.fresh && !st.off) { st.fresh = true; rr(); } }
    window.addEventListener('offline', function () { st.off = true; st.fresh = false; rr(); });
    window.addEventListener('online', function () {
        st.off = false; rr();
        var id = st.open; setTimeout(function () { if (st.fresh || st.open !== id || typeof db === 'undefined') return; var r = db.collection('rooms').doc(id); if (r && typeof r.get === 'function') r.get({ source: 'server' }).then(function (s) { if (st.open === id && s && !(s.metadata && s.metadata.fromCache)) back(); }, function () { }); }, 1500);
    });
    /** R3 four times a second: the bar follows the server's deadline; past it (+ a little per seat) a phone asks `claim` */
    function tick() {
        clearInterval(st.tick);
        st.tick = setInterval(function () {
            var g = st.room; if (!g || g.status !== 'playing' || !g.g) return;
            var G = g.g, t = now(), key = rkey(G), left = Math.max(0, Math.ceil(((g.turnDeadline || t) - t) / 1000)), k = K();
            if (key !== st.key) { st.key = key; changed(G); }
            if (left !== st.left) {
                st.left = left; if (k) k.tick(left);
                var ci = document.getElementById('pt-in'); if (ci) ci.textContent = 'starts in ' + left + ' s';
                if (G.phase === 'play' && left > 0 && left <= 5 && st.tickCue !== left && k && k.shown()) { st.tickCue = left; k.cue('tick'); }
            }
            if (t > g.turnDeadline + 500 + 400 * Math.max(0, me()) && Date.now() - st.claimAt > 3000) { st.claimAt = Date.now(); act('claim').then(null, function () { }); }
            var sig = recon() ? 'r' : ''; if (sig !== st.sig) { st.sig = sig; rr(); }
        }, 250);
    }
    /** a new phase: the bar's 100 % and the cue (the kit's own clock is not used — the server's deadline is the clock) */
    function changed(G) {
        var k = K(), g = st.room; if (!k) return;
        var full = G.phase === 'play' ? FULL[G.game] : FULL[G.phase] || 5, left = Math.max(0, Math.ceil(((g.turnDeadline || now()) - now()) / 1000));
        st.left = left; k.clockStart(function () { }, left || 1, full); k.clockStop();
        if (!k.shown()) return;
        if (G.phase === 'play' && G.k === 0) k.cue('seat');
        if (G.phase === 'reveal') k.cue('gate');
        if (G.phase === 'result' && G.hist && G.hist.length) { var x = G.hist[G.hist.length - 1], p = x.place[me()]; k.cue(p === 1 ? 'win' : p === G.n ? 'lose' : 'say'); }
        if (G.phase === 'end' && G.over) k.cue(G.over.win.indexOf(me()) >= 0 ? 'win' : 'lose');
    }
    function listen(id) {
        var M = { includeMetadataChanges: true }, ref = db.collection('rooms').doc(id), seen = false;
        st.unRoom = ref.onSnapshot(M, function (s) {
            if (st.open !== id || gone(s)) return;
            var cached = !!(s.metadata && s.metadata.fromCache);
            st.room = s.exists ? s.data() : null; st.roomErr = false;
            st.cache = cached && seen;   // the first copy from the phone's cache on opening is not a lost connection
            if (!cached) { seen = true; if (!st.off) st.fresh = true; }
            rr();
        }, function (e) {
            if (lost(e)) return;
            st.roomErr = true; rr();
            clearTimeout(st.relisten); st.relisten = setTimeout(function () { if (st.open !== id) return; if (st.unRoom) st.unRoom(); if (st.unHand) st.unHand(); listen(id); }, 3000);   // a Firestore listener stops after an error
        });
        st.unHand = ref.collection('hand').doc(st.uid).onSnapshot(M, function (s) { if (st.open !== id) return; st.hand = s.exists ? s.data() : null; rr(); }, function () { });
    }
    function share(alt, title, big, button, uri) {
        var card = { type: 'flex', altText: alt, contents: { type: 'bubble', size: 'kilo',
            header: { type: 'box', layout: 'vertical', backgroundColor: '#1f1235', paddingAll: '16px', contents: [{ type: 'text', text: '🎪 Party Night', color: '#fde68a', size: 'xs', weight: 'bold' }, { type: 'text', text: title, color: '#ffffff', size: 'lg', weight: 'bold', wrap: true }] },
            body: { type: 'box', layout: 'vertical', contents: [{ type: 'text', text: big, size: 'xxl', weight: 'bold', align: 'center' }, { type: 'text', text: '5 quick mini-games · everyone plays at the same time', size: 'xs', color: '#6b7280', align: 'center', wrap: true }] },
            footer: { type: 'box', layout: 'vertical', contents: [{ type: 'button', style: 'primary', color: '#db2777', height: 'sm', action: { type: 'uri', label: button, uri: uri } }] } } };
        var text = alt + '\n' + uri;
        var viaLine = window.liff && liff.isApiAvailable && liff.isApiAvailable('shareTargetPicker') && (!liff.isLoggedIn || liff.isLoggedIn()) ? Promise.resolve(liff.shareTargetPicker([card])).then(function (x) { return x ? 'sent' : 'closed'; }, function () { return null; }) : Promise.resolve(null);
        return viaLine.then(function (x) {
            if (x === 'sent' || x === 'closed') return x === 'sent';
            if (navigator.share) return navigator.share({ text: text }).then(function () { return true; }, function () { return false; });
            try { return navigator.clipboard.writeText(text).then(function () { st.msg = '📋 Link copied'; rr(); return true; }, function () { return false; }); } catch (e) { return false; }
        });
    }
    function link(q) { return 'https://liff.line.me/' + (typeof USER_LIFF_ID !== 'undefined' ? USER_LIFF_ID : '') + '?party=' + q; }

    // 👥 guests + the host's ✕ in the waiting room (docs/features/room-guest-kick.md): a guest plays but writes no game_plays
    var KICKED = 'The host removed you from this room';
    function isGuest() { var g = st.room; return !!(g && g.players && (g.players[st.uid] || {}).guest); }
    function kickBtn(g, u) {
        if (g.status !== 'lobby' || g.creatorAuth !== st.uid || u === st.uid || u === g.creatorAuth) return '';
        var n = esc((g.players[u] || {}).name || '?');
        return '<button type="button" class="ip-kick" data-kick="' + esc(u) + '" aria-label="Remove ' + n + '" title="Remove ' + n + '" onclick="PTOnline.kick(&quot;' + esc(u) + '&quot;)" style="flex:none;border:0;background:#fee2e2;color:#b91c1c;border-radius:50%;width:22px;height:22px;padding:0;font-size:11px;font-weight:900;line-height:22px;cursor:pointer">✕</button>';
    }
    function kickedOut() { PTOnline.leave(); st.room = null; st.msg = KICKED; rr(); }
    function gone(s) { var x = s && s.exists ? s.data() : null; if (!x || !st.uid || (x.authUids || []).indexOf(st.uid) >= 0) return false; kickedOut(); return true; }
    function lost(e) { if (!(st.room && st.room.status === 'lobby' && e && e.code === 'permission-denied')) return false; kickedOut(); return true; }

    window.PTOnline = {
        lobbyHtml: lobbyHtml, view: view,
        active: function () { return !!st.open; },
        face: function (s, sz) { var g = st.room; if (!g || !g.g) return ''; var n = g.g.n, real = (s + me() + n) % n, u = g.order[real], p = Object.assign({}, g.players[u] || {}); if (g.g.players[real] && g.g.players[real].bot && !p.left) p.bot = true; return pface(p, sz); },
        create: function () { return busy(call({ action: 'create' })).then(function (r) { if (r && r.roomId) PTOnline.open(r.roomId); }); },
        join: function (code) {
            var el = document.getElementById('pto-code'); code = String(code || (el && el.value) || '').replace(/\D/g, '');
            if (code.length !== 4) { st.msg = 'Enter the 4-digit code'; return rr(); }
            if (!st.uid) { st.pending = code; start(); return; }
            return busy(call({ action: 'join', code: code })).then(function (r) { if (r && r.roomId) PTOnline.open(r.roomId); });
        },
        open: function (id) {
            PTOnline.close(); st.open = id; st.room = null; st.hand = null; st.msg = ''; st.sig = ''; st.key = ''; st.loc = null; st.left = -1;
            st.off = navigator.onLine === false; st.fresh = !st.off; st.roomErr = false; st.cache = false;
            listen(id); tick(); rr();
        },
        close: function () { if (st.unRoom) st.unRoom(); if (st.unHand) st.unHand(); st.unRoom = st.unHand = null; clearInterval(st.tick); clearInterval(st.clk); clearTimeout(st.relisten); st.open = null; st.key = ''; },
        leave: function () { PTOnline.close(); var k = K(); if (k) k.lobby(); },
        seats: function (k) { var g = st.room; if (!g || g.creatorAuth !== st.uid || k < Math.max(3, g.order.length) || k > SEATS) return; st.seats = k; rr(); },
        invite: function () { var g = st.room; if (!g) return; var nm = (g.players[st.uid] || {}).name || 'A friend'; return share('🎪 ' + nm + ' invites you to Party Night · code ' + g.code, nm + ' invites you', '🔑 ' + g.code, '▸ Join', link(g.code)); },
        startGame: function () { var g = st.room; return busy(call({ action: 'start', roomId: st.open, seats: seatsFor(g ? g.order.length : 2) })); },
        cancel: function () { return busy(call({ action: 'cancel', roomId: st.open })).then(function (r) { if (r) PTOnline.leave(); }); },
        kick: function (u) { var g = st.room; if (!g || !st.open) return; var n = (g.players[u] || {}).name || 'this player'; if (!window.confirm('Remove ' + n + ' from the room?')) return; return busy(call({ action: 'kick', roomId: st.open, target: u })); },
        /** R10 🏳 my seat turns into a 🤖 🥄🥄 and the night goes on for the others */
        resign: function () { if (!st.open || !window.confirm('Leave the game? Your seat plays on as a 🤖.')) return; return busy(call({ action: 'resign', roomId: st.open })).then(function (r) { if (r) PTOnline.leave(); }); },
        deepLink: function (v) { v = String(v || ''); if (/^\d{4}$/.test(v)) { if (st.uid) PTOnline.join(v); else { st.pending = v; start(); } } },
        now: now, recon: recon, state: function () { return st.room && st.room.g ? state() : null; },
        _st: function () { return st; }
    };
})();
