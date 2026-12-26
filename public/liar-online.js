/* V101.428 🃏 Liar's Ledger with friends (owner 2026-12-02: every game gets 🌐 friends; live rooms, ⏱ 30 s a turn; the rooms list / code /
   invite follow the 💰 rooms). Drawn inside the Liar's Ledger popup: liar.js calls LLOnline.lobbyHtml() for the 🌐 Friends tab and
   LLOnline.view() while a room is open. The referee is roomAct with game 'liar' (functions/room-liar.js). This file reads rooms/{id}
   (the seats, ❤, whose turn, the claim, what everyone said this round, and at the reveal every hand) and rooms/{id}/hand/{my login}
   (my seat, my own cards this round), and sends create / join / start / say / call / next / claim / resign / cancel.
   view() turns the room so that my seat is seat 0, which is what liar.js draws (the same turn, reveal and result screens as practice).
   Out of time: a phone asks the room to go on and the late seat says one more. 📤 invites in LINE (?liar=<code>).
   English first. game_plays: game 'liar', mode 'live'. window.LLOnline. */
(function () {
    'use strict';
    var st = { uid: null, list: [], err: '', msg: '', busy: false, open: null, room: null, hand: null, unList: null, unRoom: null, unHand: null, tick: null, pending: null, key: '', ui: null, tried: false, claiming: false, logged: {}, bots: 0, lv: 2 };
    function K() { return (window.LL && LL._net) || {}; }
    function rr() { if (K().render) K().render(); }
    function cue(k) { if (K().cue) K().cue(k); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function call(data) { return Promise.resolve(window.ensureAuthLink && ensureAuthLink()).then(function () { return firebase.functions().httpsCallable('roomAct')(Object.assign({ game: 'liar' }, data)); }).then(function (r) { return r.data || {}; }); }
    function msg(e) {
        var c = e && e.details && e.details.code;
        return { 'no-room': 'No open room with that code', kicked: 'The host removed you from this room', full: 'Room full (9)', started: 'Already started', few: 'Needs 2 players', early: 'There is still time', 'bad-say': 'Say more than the last claim', 'no-claim': 'Nobody has said a number yet', 'not-your-turn': 'Not your turn', 'not-now': 'Too late for that', 'not-host': 'Only the host does that', 'not-playing': 'The game is over', left: 'You left this game', 'bad-bots': 'Up to 9 seats' }[c]
            || (e && e.code === 'permission-denied' ? 'Open the app in LINE first' : 'Failed · try again');
    }
    function pface(p, sz) {
        sz = sz || 26;
        if (p && p.px && window.PixelAvatar && PixelAvatar.ok(p.px)) return PixelAvatar.face(p.px, sz, 'll-av');
        if (p && p.pic) return '<img class="ll-av" style="width:' + sz + 'px;height:' + sz + 'px;object-fit:cover" src="' + esc(p.pic) + '" alt="" referrerpolicy="no-referrer">';
        return '<span class="ll-av" style="width:' + sz + 'px;height:' + sz + 'px">' + (p && p.bot ? '🤖' : esc(((p && p.name) || '?').slice(0, 1))) + '</span>';
    }
    function pname(g, u) { return u === st.uid ? 'You' : esc((g.players[u] || {}).name || '?'); }
    function css() {
        if (document.getElementById('llo-css')) return;
        var s = document.createElement('style'); s.id = 'llo-css';
        s.textContent = '#llModal .llo-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}#llModal .llo-f{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:44px;max-width:64px;font-size:.72em;font-weight:800;line-height:1.2;color:#e9d5ff}'
            + '#llModal .llo-f .fr{width:40px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:50%;border:3px solid #2e2a5a}#llModal .llo-f.me .fr{border-color:#38bdf8}#llModal .llo-f .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#llModal .llo-f small{color:#a5b4fc;font-weight:800}'
            + '#llModal .llo-pill{border:1px solid #2e2a5a;background:#1d1a3d;color:#7dd3fc;border-radius:999px;padding:3px 10px;font-size:.8em;font-weight:800;white-space:nowrap;min-height:32px}'
            + '#llModal .llo-room{display:flex;align-items:center;gap:8px;border:1px solid #2e2a5a;border-radius:14px;padding:8px 10px;background:#1d1a3d;text-align:left;width:100%;font-weight:800;font-size:.9em;color:#e9d5ff;min-height:48px}'
            + '#llModal .llo-room>span{min-width:0;flex:1}#llModal .llo-room small{display:block;font-weight:600;color:#a5b4fc;font-size:.8em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#llModal .llo-room .go{color:#7dd3fc;white-space:nowrap}#llModal .llo-room .wait{color:#8b87c9;white-space:nowrap}'
            + '#llModal .llo-code{display:flex;gap:6px;justify-content:center}#llModal .llo-code span{width:44px;height:52px;border-radius:12px;background:#0b0a1a;border:1px solid #38bdf8;color:#bae6fd;font-size:28px;font-weight:900;display:flex;align-items:center;justify-content:center}'
            + '#llModal .llo-join{display:flex;gap:6px}#llModal .llo-join input{flex:1;min-width:0;font-size:16px;font-weight:900;text-align:center;letter-spacing:4px;border:1px solid #2e2a5a;background:#100e24;color:#bae6fd;border-radius:12px;padding:8px}#llModal .llo-join input::placeholder{letter-spacing:normal;color:#6b67a8}'
            + '#llModal .llo-join .ll-go{flex:none;background:#25224a;color:#e9d5ff}#llModal .ll-go.alt{background:#25224a;color:#e9d5ff}#llModal .ll-err{color:#fca5a5;font-weight:800;text-align:center;font-size:.85em}';
        document.head.appendChild(s);
    }
    // no sign-in → the list says so and looks again RETRY_MS later, as long as it is still on screen (V101.408 lesson)
    var RETRY_MS = 5000;
    function listed() { var el = document.getElementById('llo-code'); return !!el && el.getClientRects().length > 0; }
    function failed(m) {
        st.err = m; st.tried = false; st.failAt = Date.now(); rr();
        clearTimeout(st.again); st.again = setTimeout(function () { if (listed()) start(); }, RETRY_MS + 20);
    }
    function start() {
        if (st.unList || st.tried || Date.now() - (st.failAt || 0) < RETRY_MS) return;
        st.tried = true;
        Promise.resolve(typeof ensureFirebaseAuthReady === 'function' ? ensureFirebaseAuthReady(10000) : null).then(function () {
            var u = window.firebase && firebase.auth && firebase.auth().currentUser; st.uid = u && u.uid;
            if (!st.uid || typeof db === 'undefined') return failed('Open in LINE to play with friends');
            st.err = ''; st.unList = db.collection('rooms').where('authUids', 'array-contains', st.uid).onSnapshot(function (s) {
                st.list = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }).filter(function (x) { return x.game === 'liar'; });
                if (st.pending) { var c = st.pending; st.pending = null; LLOnline.join(c); }
                if (!st.open) rr();   // V101.479: the list only draws the lobby โ€” redrawing an open room here wiped a card mid-tap (dropped taps)
            }, function () { st.err = 'Could not load rooms'; rr(); });
            rr();
        }).catch(function () { failed('Open in LINE to play with friends'); });
    }
    function busy(p) { st.busy = true; st.msg = ''; rr(); return p.then(function (x) { st.busy = false; rr(); return x; }, function (e) { st.busy = false; st.msg = msg(e); rr(); return null; }); }
    function note() { return st.msg ? '<div class="' + (/^📋/.test(st.msg) ? 'll-note' : 'll-err') + '" id="llo-msg">' + esc(st.msg) + '</div>' : ''; }
    function seatOf(g, u) { return (g.order || []).indexOf(u); }
    function left() { var g = st.room; return g && g.turnDeadline ? Math.max(0, Math.ceil((g.turnDeadline - Date.now()) / 1000)) : 0; }
    var BACK = '<button type="button" class="ll-x" onclick="LLOnline.leave()" aria-label="Back to the rooms">✕</button>';
    var LV = [['🥄', 'Easy'], ['🥄🥄', 'Medium'], ['🧠', 'Hard']];

    /** the rooms list + ＋ New room + join by code (inside the Liar's Ledger lobby, under 🌐 Friends) */
    function lobbyHtml() {
        css(); start();
        var h = st.err ? '<div class="ll-err">' + esc(st.err) + '</div>' : '';
        h += note();
        st.list.filter(function (x) { return x.status === 'playing' || x.status === 'lobby'; }).sort(function (a, b) { return b.updatedAt - a.updatedAt; }).forEach(function (x) {
            h += '<button type="button" class="llo-room" data-room="' + x.id + '" onclick="LLOnline.open(\'' + x.id + '\')"><span>🃏 ' + (x.status === 'lobby' ? '🔑 ' + x.code : '👥 ' + x.order.length) + '<small>' + x.order.map(function (u) { return pname(x, u); }).join(' · ') + '</small></span>'
                + (x.status === 'lobby' ? '<span class="wait" style="flex:none">Waiting…</span>' : '<b class="go">▶ Round ' + ((x.g && x.g.round) || 1) + '</b>') + '</button>';
        });
        return h + '<div class="ll-note" id="llo-key" title="2–9 ที่นั่ง · เพื่อนได้ 2–9 คน · เจ้าของห้องเติม 🤖 ได้ · ตาละ 30 วินาที&#10;2–9석 · 친구 2–9명 · 방장이 🤖 추가 가능 · 차례당 30초">👥 2–9 · ＋ 🤖 if you like · ⏱ 30 s a turn</div>'
            + '<button type="button" class="ll-go" id="llo-new" onclick="LLOnline.create()"' + (st.busy ? ' disabled' : '') + '>＋ New room · ⚡ live</button>'
            + '<div class="llo-join"><input id="llo-code" inputmode="numeric" maxlength="4" placeholder="Room code" aria-label="Room code"><button type="button" class="ll-go" id="llo-join" onclick="LLOnline.join()">Join</button></div>';
    }
    /** the waiting room: the code, who is in, ＋ 🤖 and ▸ Start for the host */
    function roomHtml(g) {
        var host = g.creatorAuth === st.uid, n = g.order.length, room = Math.min(7, 9 - n);   // room-liar.js: SEATS 9, MAX_BOTS 7
        st.bots = Math.max(0, Math.min(st.bots, room));
        var pick = host ? '<div class="ll-lab">Add bots</div><div class="ll-pick" role="group" aria-label="Bots" id="llo-bots"' + (room > 4 ? ' style="grid-auto-flow:row;grid-template-columns:repeat(4,minmax(0,1fr))"' : '') + '>' + [0, 1, 2, 3, 4, 5, 6, 7].filter(function (k) { return k <= room; }).map(function (k) { return '<button type="button" id="llo-b' + k + '" class="' + (st.bots === k ? 'on' : '') + '" aria-pressed="' + (st.bots === k) + '" onclick="LLOnline.set(\'bots\',' + k + ')">' + (k ? '+' + k : '0') + '<small>' + (k ? '🤖' : 'friends only') + '</small></button>'; }).join('') + '</div>'
            + (st.bots ? '<div class="ll-pick" role="group" aria-label="Bot level" id="llo-lv">' + LV.map(function (x, i) { var k = i + 1; return '<button type="button" id="llo-lv' + k + '" class="' + (st.lv === k ? 'on' : '') + '" aria-pressed="' + (st.lv === k) + '" onclick="LLOnline.set(\'lv\',' + k + ')">' + x[0] + '<small>' + x[1] + '</small></button>'; }).join('') + '</div>' : '') : '';
        return '<div class="ll llo"><div class="ll-top"><h3>🃏 Room</h3>' + (host ? '<button type="button" class="llo-pill" id="llo-invite" onclick="LLOnline.invite()">📤 Invite</button>' : '') + BACK + '</div>'
            + '<div class="llo-code" id="llo-roomcode">' + g.code.split('').map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>'
            + '<div class="llo-row" id="llo-seats">' + g.order.map(function (u) { return '<div class="llo-f' + (u === st.uid ? ' me' : '') + '"><div class="fr">' + pface(g.players[u], 30) + '</div><span class="nm">' + pname(g, u) + '</span><small>' + (u === g.creatorAuth ? 'host' : '✓') + gtag(g, u) + '</small>' + kickBtn(g, u) + '</div>'; }).join('') + '</div>'
            + '<div class="ll-note" id="llo-room-key">❤ 3 · 3 cards each (0–5) · 👥 ' + n + (host && st.bots ? ' + 🤖 ' + st.bots : '') + ' · ⏱ 30 s a turn</div>' + pick + note()
            + (host ? '<button type="button" class="ll-go" id="llo-start" onclick="LLOnline.startGame()"' + (n < 2 || st.busy ? ' disabled' : '') + '>▸ Start · ' + (n < 2 ? 'needs 2' : (n + st.bots) + ' seats') + '</button>'
                + '<button type="button" class="ll-x ll-back" onclick="LLOnline.cancel()">✕ Close room</button>' : '<div class="ll-note" id="llo-wait">⏳ Waiting for the host</div>') + '</div>';
    }
    function closedHtml(text) { return '<div class="ll llo"><div class="ll-top"><h3>🃏 Room</h3>' + BACK + '</div><div class="ll-note" id="llo-closed">' + text + '</div><button type="button" class="ll-go" id="ll-rooms" onclick="LLOnline.leave()">⬅ Rooms</button></div>'; }

    /** what liar.js draws: { html } for the waiting room, or { g, ui } = the game as I may see it, my seat turned to seat 0 */
    function view() {
        css();
        var g = st.room, load = { html: '<div class="ll"><div class="ll-top"><h3>🃏 Room</h3>' + BACK + '</div><div class="ll-note">Loading…</div></div>' };
        if (!g) return load;
        if (g.status === 'lobby') return { html: roomHtml(g) };
        var G = g.g, me = seatOf(g, st.uid), h = st.hand;
        if (!G || me < 0) return { html: closedHtml('This room is closed') };
        if (g.status === 'done' && G.phase !== 'end') return { html: closedHtml('Everyone left · the game is over') };
        if (G.phase === 'talk' && G.players[me].lives > 0 && (!h || h.seat !== me || h.round !== G.round)) return load;   // my cards arrive a moment after the room
        var n = G.n, rot = function (s) { return s == null || s < 0 ? s : (s - me + n) % n; }, turnArr = function (a, f) { var o = []; (a || []).forEach(function (x, s) { o[rot(s)] = f ? f(x) : x; }); return o; };
        var V = { n: n, cards: G.cards, max: G.max, lives: G.lives, round: G.round, phase: G.phase, turn: rot(G.turn), starter: rot(G.starter), claim: G.claim ? { n: G.claim.n, by: rot(G.claim.by) } : null,
            talk: (G.talk || []).map(function (t) { return { by: rot(t.by), n: t.n, auto: t.auto }; }), players: [], hist: [], res: null };
        G.players.forEach(function (p, s) { V.players[rot(s)] = { name: p.name, bot: p.bot, lives: p.lives, outAt: p.outAt == null ? undefined : p.outAt, hand: rot(s) === 0 && h && h.round === G.round ? (h.cards || []).slice() : [] }; });
        V.hist = (G.hist || []).map(function (x) { return Object.assign({}, x, { claimer: rot(x.claimer), caller: rot(x.caller), loser: rot(x.loser) }); });
        if (G.res) {
            var r = G.res;
            V.res = Object.assign({}, r, { claimer: rot(r.claimer), caller: rot(r.caller), loser: rot(r.loser), hands: turnArr(r.hands, function (x) { return (x && x.c) || []; }), talk: (r.talk || []).map(function (t) { return { by: rot(t.by), n: t.n, auto: t.auto }; }) });
            if (G.phase !== 'talk') V.players[0].hand = V.res.hands[0];
        }
        if (G.phase === 'end') V.winner = rot(G.winner);
        var ui = st.ui = st.ui || { id: st.open, n: 1, left: 0, hist: [], busy: false, seen: 0, live: true };
        var key = g.wait || '';
        if (ui.key !== key) { ui.key = key; if (V.phase === 'talk' && V.turn === 0) ui.n = V.claim ? V.claim.n + 1 : 1; }   // my turn again: the stepper starts at the lowest I may say
        ui.left = left(); ui.busy = st.busy; ui.msg = st.msg; ui.host = g.creatorAuth === st.uid;
        if (window.GameLog && !isGuest() && !g.players[st.uid].left && !st.logged[st.open]) {   // the time I spend, a round at a time; one game_plays doc at the end
            var done = G.phase === 'end', meRes = (G.hist || []).map(function (x) { return x.loser === me ? 'L' : x.caller === me || x.claimer === me ? 'W' : '.'; });
            try { GameLog.see('liar', { id: st.open, n: (G.hist || []).length, done: done, mode: 'live', win: done ? (G.winner === me ? 'w' : 'l') : null, score: done ? ((g.result && g.result.rank || []).indexOf(st.uid) + 1) + '/' + n : '', res: meRes }); } catch (e) { }
            if (done) st.logged[st.open] = 1;
        }
        return { g: V, ui: ui };
    }
    /** twice a second: the clock; when it runs out a phone asks the room to go on (mine first, the others a little later) */
    function tick() {
        clearInterval(st.tick);
        st.tick = setInterval(function () {
            var g = st.room; if (!g || g.status !== 'playing' || !g.g || !g.turnDeadline) return;
            var l = left(), e = document.getElementById('ll-sec'), nx = document.getElementById('llo-hostsec');
            if (e) { e.textContent = '⏱ 0:' + (l < 10 ? '0' : '') + l; e.classList.toggle('low', l <= 5); }
            if (nx) nx.textContent = l;
            var over = Date.now() - g.turnDeadline, me = seatOf(g, st.uid), mine = g.g.phase === 'talk' && g.g.turn === me;
            if (over < 0 || st.busy) return;
            if (over > 600 + (mine ? 0 : 600 * (1 + Math.max(0, me))) && !st.claiming) { st.claiming = true; call({ action: 'claim', roomId: st.open }).then(function () { st.claiming = false; }, function () { st.claiming = false; }); }
        }, 500);
    }
    function share(alt, title, big, button, uri) {
        var card = { type: 'flex', altText: alt, contents: { type: 'bubble', size: 'kilo',
            header: { type: 'box', layout: 'vertical', backgroundColor: '#13122a', paddingAll: '16px', contents: [{ type: 'text', text: "🃏 Liar's Ledger", color: '#7dd3fc', size: 'xs', weight: 'bold' }, { type: 'text', text: title, color: '#ffffff', size: 'lg', weight: 'bold', wrap: true }] },
            body: { type: 'box', layout: 'vertical', contents: [{ type: 'text', text: big, size: 'xxl', weight: 'bold', align: 'center' }, { type: 'text', text: 'Bluff the total of the hidden cards · call 🤥 Liar', size: 'xs', color: '#6b7280', align: 'center', wrap: true }] },
            footer: { type: 'box', layout: 'vertical', contents: [{ type: 'button', style: 'primary', color: '#0369a1', height: 'sm', action: { type: 'uri', label: button, uri: uri } }] } } };
        var text = alt + '\n' + uri;
        var viaLine = window.liff && liff.isApiAvailable && liff.isApiAvailable('shareTargetPicker') && (!liff.isLoggedIn || liff.isLoggedIn()) ? Promise.resolve(liff.shareTargetPicker([card])).then(function (x) { return x ? 'sent' : 'closed'; }, function () { return null; }) : Promise.resolve(null);
        return viaLine.then(function (x) {
            if (x === 'sent' || x === 'closed') return x === 'sent';
            if (navigator.share) return navigator.share({ text: text }).then(function () { return true; }, function () { return false; });
            try { return navigator.clipboard.writeText(text).then(function () { st.msg = '📋 Link copied'; rr(); return true; }, function () { return false; }); } catch (e) { return false; }
        });
    }
    function link(q) { return 'https://liff.line.me/' + (typeof USER_LIFF_ID !== 'undefined' ? USER_LIFF_ID : '') + '?liar=' + q; }

    // 👥 guests + the host's ✕ in the waiting room (docs/features/room-guest-kick.md). A guest (LINE, not registered in the app) plays
    // but writes no game_plays (no 🏆 Top 5). The host removes a player before the start; the removed phone goes back to the rooms.
    var KICKED = 'The host removed you from this room';
    function isGuest() { var g = st.room; return !!(g && g.players && (g.players[st.uid] || {}).guest); }
    function gtag(g, u) { return (g.players[u] || {}).guest ? ' · guest' : ''; }
    function kickBtn(g, u) {
        if (g.status !== 'lobby' || g.creatorAuth !== st.uid || u === st.uid || u === g.creatorAuth) return '';
        var n = esc((g.players[u] || {}).name || '?');
        return '<button type="button" class="ip-kick" data-kick="' + esc(u) + '" aria-label="Remove ' + n + '" title="Remove ' + n + '" onclick="LLOnline.kick(&quot;' + esc(u) + '&quot;)" style="flex:none;border:0;background:#fee2e2;color:#b91c1c;border-radius:50%;width:20px;height:20px;padding:0;font-size:11px;font-weight:900;line-height:20px;cursor:pointer">✕</button>';
    }
    /** removed by the host: the room no longer lists me, or can no longer be read → back to the rooms with the message */
    function kickedOut() { LLOnline.leave(); st.room = null; st.msg = KICKED; rr(); }
    function gone(s) { var x = s && s.exists ? s.data() : null; if (!x || !st.uid || (x.authUids || []).indexOf(st.uid) >= 0) return false; kickedOut(); return true; }
    function lost(e) { if (!(st.room && st.room.status === 'lobby' && e && e.code === 'permission-denied')) return false; kickedOut(); return true; }

    window.LLOnline = {
        lobbyHtml: lobbyHtml, view: view,
        active: function () { return !!st.open; },
        /** am I still playing in the open room (🏳 shows) */
        playing: function () { var g = st.room; return !!(g && g.status === 'playing' && g.players[st.uid] && !g.players[st.uid].left); },
        host: function () { return !!(st.room && st.room.creatorAuth === st.uid); },
        /** the face of seat s as liar.js counts it (my seat = 0) */
        face: function (s, sz) { var g = st.room; if (!g || !g.g) return ''; var me = seatOf(g, st.uid), u = g.order[(s + Math.max(0, me)) % g.g.n]; return pface(g.players[u], sz); },
        set: function (k, v) { if (k === 'bots' && v >= 0 && v <= 4) st.bots = v; if (k === 'lv' && v >= 1 && v <= 3) st.lv = v; rr(); },
        create: function () { return busy(call({ action: 'create' })).then(function (r) { if (r && r.roomId) LLOnline.open(r.roomId); }); },
        join: function (code) {
            var el = document.getElementById('llo-code'); code = String(code || (el && el.value) || '').replace(/\D/g, '');
            if (code.length !== 4) { st.msg = 'Enter the 4-digit code'; return rr(); }
            if (!st.uid) { st.pending = code; start(); return; }
            return busy(call({ action: 'join', code: code })).then(function (r) { if (r && r.roomId) LLOnline.open(r.roomId); });
        },
        open: function (id) {
            LLOnline.close(); st.open = id; st.room = null; st.hand = null; st.msg = ''; st.key = ''; st.ui = null;
            st.unRoom = db.collection('rooms').doc(id).onSnapshot(function (s) { if (gone(s)) return;
                st.room = s.exists ? s.data() : null;
                var g = st.room, G = g && g.g, key = (g && g.wait) || '';
                if (G && key !== st.key) {   // something happened: the sound, the message goes
                    if (st.key && G.res && (G.phase === 'show' || G.phase === 'end')) { var me = seatOf(g, st.uid); cue(G.res.loser === me ? 'lose' : G.res.caller === me || G.res.claimer === me ? 'win' : 'call'); }
                    else if (st.key && G.phase === 'talk') cue('say');
                    st.key = key; st.msg = '';
                }
                rr();
            }, function (e) { if (lost(e)) return; st.msg = 'Could not load the room'; rr(); });
            st.unHand = db.collection('rooms').doc(id).collection('hand').doc(st.uid).onSnapshot(function (s) { st.hand = s.exists ? s.data() : null; rr(); }, function () { });
            tick(); rr();
        },
        close: function () { if (st.unRoom) st.unRoom(); if (st.unHand) st.unHand(); st.unRoom = st.unHand = null; clearInterval(st.tick); st.open = null; st.ui = null; },
        leave: function () { LLOnline.close(); if (K().reset) K().reset(); rr(); },
        invite: function () { var g = st.room; if (!g) return; var nm = (g.players[g.creatorAuth] || {}).name || 'A friend'; return share("🃏 " + nm + " invites you to Liar's Ledger · code " + g.code, nm + ' invites you', '🔑 ' + g.code, '▸ Join', link(g.code)); },
        startGame: function () { return busy(call({ action: 'start', roomId: st.open, bots: st.bots, level: st.lv })); },
        cancel: function () { return busy(call({ action: 'cancel', roomId: st.open })); },
        kick: function (u) { var g = st.room; if (!g || !st.open) return; var n = (g.players[u] || {}).name || 'this player'; if (!window.confirm('Remove ' + n + ' from the room?')) return; return busy(call({ action: 'kick', roomId: st.open, target: u })); },
        say: function (n) { if (st.busy) return; return busy(call({ action: 'say', roomId: st.open, n: n })); },
        liar: function () { if (st.busy) return; return busy(call({ action: 'call', roomId: st.open })); },
        next: function () { if (st.busy) return; return busy(call({ action: 'next', roomId: st.open })); },
        resign: function () { if (!st.open || !window.confirm('Leave this game? A 🤖 takes your seat.')) return; return busy(call({ action: 'resign', roomId: st.open })).then(function (r) { if (r) LLOnline.leave(); }); },
        deepLink: function (v) { v = String(v || ''); if (/^\d{4}$/.test(v)) { if (st.uid) LLOnline.join(v); else { st.pending = v; start(); } } },
        _st: function () { return st; }
    };
})();
