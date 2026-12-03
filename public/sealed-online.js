/* V101.413 💰 Sealed Bid with friends (owner 2026-11-30 "ห้องเล่นกับเพื่อน"; live rooms, ⏱ 20 s a round; the rooms list / code / invite
   follow the 🌙 rooms). Drawn inside the Sealed Bid popup: sealed.js calls SBOnline.lobbyHtml() for the 🌐 Friends tab and
   SBOnline.view() while a room is open. The referee is roomAct with game 'sealed' (functions/room-sealed.js). This file reads
   rooms/{id} (the prize, the next one, everyone's 💰 ⭐, WHO sealed — never how much — and after a round every bid) and
   rooms/{id}/hand/{my login} (my seat, my own bid), and sends create / join / start / bid / next / claim / resign / cancel.
   view() turns the room so that my seat is seat 0, which is what sealed.js draws (the same bid, reveal and result screens as
   practice). Out of time: a phone asks the room to go on and everyone still to bid bids 0. 📤 invites in LINE (?sb=<code>).
   English first. game_plays: game 'sealed', mode 'live'. window.SBOnline. */
(function () {
    'use strict';
    var st = { uid: null, list: [], err: '', msg: '', busy: false, open: null, room: null, hand: null, unList: null, unRoom: null, unHand: null, tick: null, pending: null, key: '', ui: null, tried: false, claiming: false, logged: {} };
    function K() { return (window.SB && SB._net) || {}; }
    function rr() { if (K().render) K().render(); }
    function cue(k) { if (K().cue) K().cue(k); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function call(data) { return Promise.resolve(window.ensureAuthLink && ensureAuthLink()).then(function () { return firebase.functions().httpsCallable('roomAct')(Object.assign({ game: 'sealed' }, data)); }).then(function (r) { return r.data || {}; }); }
    function msg(e) {
        var c = e && e.details && e.details.code;
        return { 'no-room': 'No open room with that code', kicked: 'The host removed you from this room', full: 'Room full (6)', started: 'Already started', few: 'Needs 2 players', early: 'There is still time', sealed: 'Your bid is sealed', 'bad-bid': 'Bid 0 to your chips', 'not-now': 'Too late for that', 'not-host': 'Only the host does that', 'not-playing': 'The game is over', left: 'You left this game' }[c]
            || (e && e.code === 'permission-denied' ? 'Open the app in LINE first' : 'Failed · try again');
    }
    function pface(p, sz) {
        sz = sz || 26;
        if (p && p.px && window.PixelAvatar && PixelAvatar.ok(p.px)) return PixelAvatar.face(p.px, sz, 'sb-av');
        if (p && p.pic) return '<img class="sb-av" style="width:' + sz + 'px;height:' + sz + 'px;object-fit:cover" src="' + esc(p.pic) + '" alt="" referrerpolicy="no-referrer">';
        return '<span class="sb-av" style="width:' + sz + 'px;height:' + sz + 'px">' + (p && p.bot ? '🤖' : esc(((p && p.name) || '?').slice(0, 1))) + '</span>';
    }
    function pname(g, u) { return u === st.uid ? 'You' : esc((g.players[u] || {}).name || '?'); }
    function css() {
        if (document.getElementById('sbo-css')) return;
        var s = document.createElement('style'); s.id = 'sbo-css';
        s.textContent = '#sbModal .sbo-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}#sbModal .sbo-f{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:44px;max-width:64px;font-size:.72em;font-weight:800;line-height:1.2;color:#e9d5ff}'
            + '#sbModal .sbo-f .fr{width:40px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:50%;border:3px solid #2e2a5a}#sbModal .sbo-f.me .fr{border-color:#f59e0b}#sbModal .sbo-f .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sbModal .sbo-f small{color:#a5b4fc;font-weight:800}'
            + '#sbModal .sbo-pill{border:1px solid #4c3fa3;background:#1d1a3d;color:#fde68a;border-radius:999px;padding:3px 10px;font-size:.8em;font-weight:800;white-space:nowrap;min-height:32px}'
            + '#sbModal .sbo-room{display:flex;align-items:center;gap:8px;border:1px solid #2e2a5a;border-radius:14px;padding:8px 10px;background:#1d1a3d;text-align:left;width:100%;font-weight:800;font-size:.9em;color:#e9d5ff;min-height:48px}'
            + '#sbModal .sbo-room>span{min-width:0;flex:1}#sbModal .sbo-room small{display:block;font-weight:600;color:#a5b4fc;font-size:.8em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#sbModal .sbo-room .go{color:#fbbf24;white-space:nowrap}#sbModal .sbo-room .wait{color:#8b87c9;white-space:nowrap}'
            + '#sbModal .sbo-code{display:flex;gap:6px;justify-content:center}#sbModal .sbo-code span{width:44px;height:52px;border-radius:12px;background:#0b0a1a;border:1px solid #f59e0b;color:#fcd34d;font-size:28px;font-weight:900;display:flex;align-items:center;justify-content:center}'
            + '#sbModal .sbo-join{display:flex;gap:6px}#sbModal .sbo-join input{flex:1;min-width:0;font-size:16px;font-weight:900;text-align:center;letter-spacing:4px;border:1px solid #2e2a5a;background:#100e24;color:#fde68a;border-radius:12px;padding:8px}#sbModal .sbo-join input::placeholder{letter-spacing:normal;color:#6b67a8}'
            + '#sbModal .sbo-join .sb-go{flex:none;background:#25224a;color:#e9d5ff}#sbModal .sb-go.alt{background:#25224a;color:#e9d5ff}#sbModal .sb-err{color:#fca5a5;font-weight:800;text-align:center;font-size:.85em}';
        document.head.appendChild(s);
    }
    // no sign-in → the list says so and looks again RETRY_MS later, as long as it is still on screen (V101.408 lesson)
    var RETRY_MS = 5000;
    function listed() { var el = document.getElementById('sbo-code'); return !!el && el.getClientRects().length > 0; }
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
                st.list = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }).filter(function (x) { return x.game === 'sealed'; });
                if (st.pending) { var c = st.pending; st.pending = null; SBOnline.join(c); }
                rr();
            }, function () { st.err = 'Could not load rooms'; rr(); });
            rr();
        }).catch(function () { failed('Open in LINE to play with friends'); });
    }
    function busy(p) { st.busy = true; st.msg = ''; rr(); return p.then(function (x) { st.busy = false; rr(); return x; }, function (e) { st.busy = false; st.msg = msg(e); rr(); return null; }); }
    function note() { return st.msg ? '<div class="' + (/^📋/.test(st.msg) ? 'sb-note' : 'sb-err') + '" id="sbo-msg">' + esc(st.msg) + '</div>' : ''; }
    function seatOf(g, u) { return (g.order || []).indexOf(u); }
    function left() { var g = st.room; return g && g.turnDeadline ? Math.max(0, Math.ceil((g.turnDeadline - Date.now()) / 1000)) : 0; }
    var BACK = '<button type="button" class="sb-x" onclick="SBOnline.leave()" aria-label="Back to the rooms">✕</button>';

    /** the rooms list + ＋ New room + join by code (inside the Sealed Bid lobby, under 🌐 Friends) */
    function lobbyHtml() {
        css(); start();
        var h = st.err ? '<div class="sb-err">' + esc(st.err) + '</div>' : '';
        h += note();
        st.list.filter(function (x) { return x.status === 'playing' || x.status === 'lobby'; }).sort(function (a, b) { return b.updatedAt - a.updatedAt; }).forEach(function (x) {
            h += '<button type="button" class="sbo-room" data-room="' + x.id + '" onclick="SBOnline.open(\'' + x.id + '\')"><span>💰 ' + (x.status === 'lobby' ? '🔑 ' + x.code : '👥 ' + x.order.length) + '<small>' + x.order.map(function (u) { return pname(x, u); }).join(' · ') + '</small></span>'
                + (x.status === 'lobby' ? '<span class="wait" style="flex:none">Waiting…</span>' : '<b class="go">▶ Round ' + ((x.g && x.g.round) || 1) + '/8</b>') + '</button>';
        });
        return h + '<div class="sb-note" id="sbo-key" title="2–6 คน · ไม่ครบ 3 เติม 🤖 · รอบละ 20 วินาที&#10;2–6명 · 3명이 안 되면 🤖 · 라운드당 20초">👥 2–6 · 🤖 fill to 3 · ⏱ 20 s a round</div>'
            + '<button type="button" class="sb-go" id="sbo-new" onclick="SBOnline.create()"' + (st.busy ? ' disabled' : '') + '>＋ New room · ⚡ live</button>'
            + '<div class="sbo-join"><input id="sbo-code" inputmode="numeric" maxlength="4" placeholder="Room code" aria-label="Room code"><button type="button" class="sb-go" id="sbo-join" onclick="SBOnline.join()">Join</button></div>';
    }
    /** the waiting room: the code, who is in, ▸ Start for the host */
    function roomHtml(g) {
        var host = g.creatorAuth === st.uid, n = g.order.length;
        return '<div class="sb sbo"><div class="sb-top"><h3>💰 Room</h3>' + (host ? '<button type="button" class="sbo-pill" id="sbo-invite" onclick="SBOnline.invite()">📤 Invite</button>' : '') + BACK + '</div>'
            + '<div class="sbo-code" id="sbo-roomcode">' + g.code.split('').map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>'
            + '<div class="sbo-row" id="sbo-seats">' + g.order.map(function (u) { return '<div class="sbo-f' + (u === st.uid ? ' me' : '') + '"><div class="fr">' + pface(g.players[u], 30) + '</div><span class="nm">' + pname(g, u) + '</span><small>' + (u === g.creatorAuth ? 'host' : '✓') + gtag(g, u) + '</small>' + kickBtn(g, u) + '</div>'; }).join('') + '</div>'
            + '<div class="sb-note" id="sbo-room-key">8 prizes · 💰 25 each · 👥 2–6' + (n < 3 ? ' · + 🤖 ' + (3 - n) : '') + ' · ⏱ 20 s a round</div>' + note()
            + (host ? '<button type="button" class="sb-go" id="sbo-start" onclick="SBOnline.startGame()"' + (n < 2 || st.busy ? ' disabled' : '') + '>▸ Start · ' + (n < 2 ? 'needs 2' : n) + '</button>'
                + '<button type="button" class="sb-x sb-back" onclick="SBOnline.cancel()">✕ Close room</button>' : '<div class="sb-note" id="sbo-wait">⏳ Waiting for the host</div>') + '</div>';
    }
    function closedHtml(text) { return '<div class="sb sbo"><div class="sb-top"><h3>💰 Room</h3>' + BACK + '</div><div class="sb-note" id="sbo-closed">' + text + '</div><button type="button" class="sb-go" id="sb-rooms" onclick="SBOnline.leave()">⬅ Rooms</button></div>'; }

    /** what sealed.js draws: { html } for the waiting room, or { g, ui } = the game as I may see it, my seat turned to seat 0.
        g carries an `order` of 8 with only the prize now and the next one (the room never shows the rest) — what the rules read. */
    function view() {
        css();
        var g = st.room, load = { html: '<div class="sb"><div class="sb-top"><h3>💰 Room</h3>' + BACK + '</div><div class="sb-note">Loading…</div></div>' };
        if (!g) return load;
        if (g.status === 'lobby') return { html: roomHtml(g) };
        var G = g.g, me = seatOf(g, st.uid), h = st.hand;
        if (!G || me < 0) return { html: closedHtml('This room is closed') };
        if (g.status === 'done' && G.phase !== 'end') return { html: closedHtml('Everyone left · the game is over') };
        if (G.phase === 'bid' && (!h || h.seat !== me || h.round !== G.round)) return load;   // my hand arrives a moment after the room
        var n = G.n, rot = function (s) { return (s - me + n) % n; }, rr8 = function (a) { var o = []; (a || []).forEach(function (x, s) { o[rot(s)] = x; }); return o; };
        var order = []; for (var i = 0; i < G.rounds; i++) order.push(0); order[G.round - 1] = G.prize; if (G.round < G.rounds) order[G.round] = G.next;
        var V = { n: n, round: G.round, pot: G.pot, phase: G.phase, chips0: G.chips0, bonusStars: G.bonusStars, order: order, players: [], bids: [], hist: [], res: null };
        G.players.forEach(function (p, s) { V.players[rot(s)] = { name: p.name, bot: p.bot, chips: p.chips, stars: p.stars, bonus: p.bonus || 0 }; });
        (G.sealed || []).forEach(function (x, s) { V.bids[rot(s)] = !x ? null : rot(s) === 0 ? (h && h.bid != null ? h.bid : 0) : -1; });   // others' sealed bids: a mark, never the amount
        var turn = function (r) { return r && Object.assign({}, r, { bids: rr8(r.bids), win: r.win >= 0 ? rot(r.win) : -1, tie: (r.tie || []).map(rot), auto: r.auto ? rr8(r.auto) : null }); };
        V.hist = (G.hist || []).map(turn); V.res = turn(G.res);
        if (G.phase === 'end') V.final = rr8(G.final);
        var ui = st.ui = st.ui || { id: st.open, bid: 0, left: 0, shown: {}, pend: {}, hist: [], busy: false, seen: 0, live: true };
        ui.left = left(); ui.busy = st.busy; ui.msg = st.msg; ui.host = g.creatorAuth === st.uid;
        if (V.phase === 'bid') ui.bid = Math.max(0, Math.min(V.players[0].chips, ui.bid));
        if (window.GameLog && !isGuest() && !g.players[st.uid].left && !st.logged[st.open]) {   // the time I spend, a round at a time; one game_plays doc at the end
            var done = G.phase === 'end', meRes = (G.hist || []).map(function (r) { return (r.win === me ? 'w' : (r.tie || []).indexOf(me) >= 0 ? 't' : '') + r.bids[me]; });
            try { GameLog.see('sealed', { id: st.open, n: (G.hist || []).length, done: done, mode: 'live', win: done ? ((g.result && g.result.win) || []).indexOf(st.uid) >= 0 ? 'w' : 'l' : null, score: done ? String(G.final[me]) : '', res: meRes }); } catch (e) { }
            if (done) st.logged[st.open] = 1;
        }
        return { g: V, ui: ui };
    }
    /** twice a second: the clock; when it runs out a phone asks the room to go on (mine first, the others a little later) */
    function tick() {
        clearInterval(st.tick);
        st.tick = setInterval(function () {
            var g = st.room; if (!g || g.status !== 'playing' || !g.g || !g.turnDeadline) return;
            var l = left(), e = document.getElementById('sb-sec');
            if (e && window.SB && SB._tick) SB._tick(l);   // V101.440 the clock + its bar live in the prize card
            var over = Date.now() - g.turnDeadline, me = seatOf(g, st.uid);
            if (over < 0 || st.busy) return;
            if (over > 600 + 600 * Math.max(0, me) && !st.claiming) { st.claiming = true; call({ action: 'claim', roomId: st.open }).then(function () { st.claiming = false; }, function () { st.claiming = false; }); }
        }, 500);
    }
    function share(alt, title, big, button, uri) {
        var card = { type: 'flex', altText: alt, contents: { type: 'bubble', size: 'kilo',
            header: { type: 'box', layout: 'vertical', backgroundColor: '#14122b', paddingAll: '16px', contents: [{ type: 'text', text: '💰 Sealed Bid', color: '#fcd34d', size: 'xs', weight: 'bold' }, { type: 'text', text: title, color: '#ffffff', size: 'lg', weight: 'bold', wrap: true }] },
            body: { type: 'box', layout: 'vertical', contents: [{ type: 'text', text: big, size: 'xxl', weight: 'bold', align: 'center' }, { type: 'text', text: 'Bid in secret for 8 prizes · the top bid wins and pays', size: 'xs', color: '#6b7280', align: 'center', wrap: true }] },
            footer: { type: 'box', layout: 'vertical', contents: [{ type: 'button', style: 'primary', color: '#b45309', height: 'sm', action: { type: 'uri', label: button, uri: uri } }] } } };
        var text = alt + '\n' + uri;
        var viaLine = window.liff && liff.isApiAvailable && liff.isApiAvailable('shareTargetPicker') && (!liff.isLoggedIn || liff.isLoggedIn()) ? Promise.resolve(liff.shareTargetPicker([card])).then(function (x) { return x ? 'sent' : 'closed'; }, function () { return null; }) : Promise.resolve(null);
        return viaLine.then(function (x) {
            if (x === 'sent' || x === 'closed') return x === 'sent';
            if (navigator.share) return navigator.share({ text: text }).then(function () { return true; }, function () { return false; });
            try { return navigator.clipboard.writeText(text).then(function () { st.msg = '📋 Link copied'; rr(); return true; }, function () { return false; }); } catch (e) { return false; }
        });
    }
    function link(q) { return 'https://liff.line.me/' + (typeof USER_LIFF_ID !== 'undefined' ? USER_LIFF_ID : '') + '?sb=' + q; }

    // 👥 guests + the host's ✕ in the waiting room (docs/features/room-guest-kick.md). A guest (LINE, not registered in the app) plays
    // but writes no game_plays (no 🏆 Top 5). The host removes a player before the start; the removed phone goes back to the rooms.
    var KICKED = 'The host removed you from this room';
    function isGuest() { var g = st.room; return !!(g && g.players && (g.players[st.uid] || {}).guest); }
    function gtag(g, u) { return (g.players[u] || {}).guest ? ' · guest' : ''; }
    function kickBtn(g, u) {
        if (g.status !== 'lobby' || g.creatorAuth !== st.uid || u === st.uid || u === g.creatorAuth) return '';
        var n = esc((g.players[u] || {}).name || '?');
        return '<button type="button" class="ip-kick" data-kick="' + esc(u) + '" aria-label="Remove ' + n + '" title="Remove ' + n + '" onclick="SBOnline.kick(&quot;' + esc(u) + '&quot;)" style="flex:none;border:0;background:#fee2e2;color:#b91c1c;border-radius:50%;width:20px;height:20px;padding:0;font-size:11px;font-weight:900;line-height:20px;cursor:pointer">✕</button>';
    }
    /** removed by the host: the room no longer lists me, or can no longer be read → back to the rooms with the message */
    function kickedOut() { SBOnline.leave(); st.room = null; st.msg = KICKED; rr(); }
    function gone(s) { var x = s && s.exists ? s.data() : null; if (!x || !st.uid || (x.authUids || []).indexOf(st.uid) >= 0) return false; kickedOut(); return true; }
    function lost(e) { if (!(st.room && st.room.status === 'lobby' && e && e.code === 'permission-denied')) return false; kickedOut(); return true; }

    window.SBOnline = {
        lobbyHtml: lobbyHtml, view: view,
        active: function () { return !!st.open; },
        /** am I still playing in the open room (🏳 shows) */
        playing: function () { var g = st.room; return !!(g && g.status === 'playing' && g.players[st.uid] && !g.players[st.uid].left); },
        host: function () { return !!(st.room && st.room.creatorAuth === st.uid); },
        /** the face of seat s as sealed.js counts it (my seat = 0) */
        face: function (s, sz) { var g = st.room; if (!g || !g.g) return ''; var me = seatOf(g, st.uid), u = g.order[(s + Math.max(0, me)) % g.g.n]; return pface(g.players[u], sz); },
        create: function () { return busy(call({ action: 'create' })).then(function (r) { if (r && r.roomId) SBOnline.open(r.roomId); }); },
        join: function (code) {
            var el = document.getElementById('sbo-code'); code = String(code || (el && el.value) || '').replace(/\D/g, '');
            if (code.length !== 4) { st.msg = 'Enter the 4-digit code'; return rr(); }
            if (!st.uid) { st.pending = code; start(); return; }
            return busy(call({ action: 'join', code: code })).then(function (r) { if (r && r.roomId) SBOnline.open(r.roomId); });
        },
        open: function (id) {
            SBOnline.close(); st.open = id; st.room = null; st.hand = null; st.msg = ''; st.key = ''; st.ui = null;
            st.unRoom = db.collection('rooms').doc(id).onSnapshot(function (s) { if (gone(s)) return;
                st.room = s.exists ? s.data() : null;
                var g = st.room, G = g && g.g, key = (g && g.wait) || '';
                if (G && key !== st.key) {   // a new round / reveal: the sound, my stepper back to 0, the message goes
                    if (st.key && G.res && (G.phase === 'show' || G.phase === 'end')) { var me = seatOf(g, st.uid); cue(G.res.win === me ? 'win' : G.res.tie && G.res.tie.length ? 'tie' : 'lose'); }
                    if (G.phase === 'bid' && st.ui) st.ui.bid = 0;
                    st.key = key; st.msg = '';
                }
                rr();
            }, function (e) { if (lost(e)) return; st.msg = 'Could not load the room'; rr(); });
            st.unHand = db.collection('rooms').doc(id).collection('hand').doc(st.uid).onSnapshot(function (s) { st.hand = s.exists ? s.data() : null; rr(); }, function () { });
            tick(); rr();
        },
        close: function () { if (st.unRoom) st.unRoom(); if (st.unHand) st.unHand(); st.unRoom = st.unHand = null; clearInterval(st.tick); st.open = null; st.ui = null; },
        leave: function () { SBOnline.close(); if (K().reset) K().reset(); rr(); },
        invite: function () { var g = st.room; if (!g) return; var nm = (g.players[g.creatorAuth] || {}).name || 'A friend'; return share('💰 ' + nm + ' invites you to Sealed Bid · code ' + g.code, nm + ' invites you', '🔑 ' + g.code, '▸ Join', link(g.code)); },
        startGame: function () { return busy(call({ action: 'start', roomId: st.open })); },
        cancel: function () { return busy(call({ action: 'cancel', roomId: st.open })); },
        kick: function (u) { var g = st.room; if (!g || !st.open) return; var n = (g.players[u] || {}).name || 'this player'; if (!window.confirm('Remove ' + n + ' from the room?')) return; return busy(call({ action: 'kick', roomId: st.open, target: u })); },
        bid: function (v) { if (st.busy) return; return busy(call({ action: 'bid', roomId: st.open, v: v })).then(function (r) { if (r) cue('seal'); }); },
        next: function () { if (st.busy) return; return busy(call({ action: 'next', roomId: st.open })); },
        resign: function () { if (!st.open || !window.confirm('Leave this game? A 🤖 takes your seat.')) return; return busy(call({ action: 'resign', roomId: st.open })).then(function (r) { if (r) SBOnline.leave(); }); },
        deepLink: function (v) { v = String(v || ''); if (/^\d{4}$/.test(v)) { if (st.uid) SBOnline.join(v); else { st.pending = v; start(); } } },
        _st: function () { return st; }
    };
})();
