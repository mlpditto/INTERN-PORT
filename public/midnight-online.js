/* V101.404 🌙 Midnight Market with friends (owner 2026-11-30: "ห้องเล่นกับเพื่อนของ Midnight Market (3–7 คน เติมบอทให้ครบ 4)"; live rooms,
   ⏱ 45 s a swap; the rooms list / code / invite follow the 🪞 rooms the owner picked). Drawn inside the Midnight Market popup:
   midnight.js calls MMOnline.lobbyHtml() for the 🌐 Friends tab and MMOnline.view() while a room is open. The referee is roomAct
   with game 'midnight' (functions/room-midnight.js). This file reads rooms/{id} (seats, the queue, who swapped with what, totals —
   every card only at 📊, the buddies only at the end) and rooms/{id}/hand/{my login} (my seat, my card, the cards I know, my buddy),
   and sends create / join / start / swap / peek / next / claim / resign / cancel. view() turns the room so that my seat is seat 0,
   which is what midnight.js draws (the same table, reveal and result as practice). When my 45 s end, the card I tapped is swapped
   (nothing tapped: the room swaps with the Bin); a waiting phone moves a late room on. 📤 invites in LINE (?mm=<code>). English
   only. game_plays: game 'midnight', mode 'live'. window.MMOnline. */
(function () {
    'use strict';
    var st = { uid: null, list: [], err: '', msg: '', busy: false, open: null, room: null, hand: null, unList: null, unRoom: null, unHand: null, tick: null, pending: null, key: '', auto: '', ui: null, logLen: 0, tried: false, claiming: false, logged: {} };
    function R() { return window.MidnightRules; }
    function K() { return (window.MM && MM._net) || {}; }
    function rr() { if (K().render) K().render(); }
    function cue(k) { if (K().cue) K().cue(k); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function call(data) { return Promise.resolve(window.ensureAuthLink && ensureAuthLink()).then(function () { return firebase.functions().httpsCallable('roomAct')(Object.assign({ game: 'midnight' }, data)); }).then(function (r) { return r.data || {}; }); }
    function msg(e) {
        var c = e && e.details && e.details.code;
        return { 'no-room': 'No open room with that code', kicked: 'The host removed you from this room', full: 'Room full (7)', started: 'Already started', few: 'Needs 3 players', early: 'There is still time', 'not-your-turn': 'Not your turn', 'bad-swap': 'You cannot swap with that', 'no-peek': 'You cannot look at that', 'not-now': 'Too late for that', 'not-host': 'Only the host does that', 'not-playing': 'The game is over' }[c]
            || (e && e.code === 'permission-denied' ? 'Open the app in LINE first' : 'Failed · try again');
    }
    function pface(p, sz) {
        sz = sz || 26;
        if (p && p.px && window.PixelAvatar && PixelAvatar.ok(p.px)) return PixelAvatar.face(p.px, sz, 'mm-av');
        if (p && p.pic) return '<img class="mm-av" style="width:' + sz + 'px;height:' + sz + 'px;object-fit:cover" src="' + esc(p.pic) + '" alt="" referrerpolicy="no-referrer">';
        return '<span class="mm-av" style="width:' + sz + 'px;height:' + sz + 'px">' + (p && p.bot ? '🤖' : esc(((p && p.name) || '?').slice(0, 1))) + '</span>';
    }
    function pname(g, u) { return u === st.uid ? 'You' : esc((g.players[u] || {}).name || '?'); }
    function css() {
        if (document.getElementById('mmo-css')) return;
        var s = document.createElement('style'); s.id = 'mmo-css';
        s.textContent = '#mmModal .mmo-row{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}#mmModal .mmo-f{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:44px;max-width:60px;font-size:.7em;font-weight:800;line-height:1.2;color:#0f172a}'
            + '#mmModal .mmo-f .fr{width:38px;height:38px;display:flex;align-items:center;justify-content:center;border-radius:50%;border:3px solid #cbd5e1}#mmModal .mmo-f.me .fr{border-color:#0d9488}#mmModal .mmo-f.me .nm{color:#0f766e}'
            + '#mmModal .mmo-f .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mmModal .mmo-f small{color:#64748b;font-weight:800}'
            + '#mmModal .mmo-pill{border:1px solid #cbd5e1;background:#fff;color:#0f172a;border-radius:999px;padding:3px 10px;font-size:.8em;font-weight:800;white-space:nowrap;min-height:32px}'
            + '#mmModal .mmo-room{display:flex;align-items:center;gap:8px;border:1px solid #e2e8f0;border-radius:14px;padding:8px 10px;background:#fff;text-align:left;width:100%;font-weight:800;font-size:.9em;color:#0f172a;min-height:48px}'
            + '#mmModal .mmo-room>span{min-width:0;flex:1}#mmModal .mmo-room small{display:block;font-weight:600;color:#64748b;font-size:.8em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mmModal .mmo-room .go{color:#0f766e;white-space:nowrap}#mmModal .mmo-room .wait{color:#64748b;white-space:nowrap}'
            + '#mmModal .mmo-code{display:flex;gap:6px;justify-content:center}#mmModal .mmo-code span{width:44px;height:52px;border-radius:12px;background:#0f172a;color:#facc15;font-size:28px;font-weight:900;display:flex;align-items:center;justify-content:center}'
            + '#mmModal .mmo-join{display:flex;gap:6px}#mmModal .mmo-join input{flex:1;min-width:0;font-size:16px;font-weight:900;text-align:center;letter-spacing:4px;border:2px solid #cbd5e1;border-radius:12px;padding:8px}#mmModal .mmo-join input::placeholder{letter-spacing:normal}'
            + '#mmModal .mmo-join .mm-go{flex:none;background:#fff;color:#0f172a;border:2px solid #cbd5e1}';
        document.head.appendChild(s);
    }
    // V101.408: no sign-in → the list says so and looks again RETRY_MS later, as long as it is still on screen. It used to ask again
    // inside its own redraw: a page with no sign-in at all asked without end and froze.
    var RETRY_MS = 5000;
    function listed() { var el = document.getElementById('mmo-code'); return !!el && el.getClientRects().length > 0; }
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
                st.list = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }).filter(function (x) { return x.game === 'midnight'; });
                if (st.pending) { var c = st.pending; st.pending = null; MMOnline.join(c); }
                rr();
            }, function () { st.err = 'Could not load rooms'; rr(); });
            rr();
        }).catch(function () { failed('Open in LINE to play with friends'); });
    }
    function busy(p) { st.busy = true; st.msg = ''; rr(); return p.then(function (x) { st.busy = false; rr(); return x; }, function (e) { st.busy = false; st.msg = msg(e); rr(); return null; }); }
    function note() { return st.msg ? '<div class="' + (/^📋/.test(st.msg) ? 'mm-note' : 'mm-err') + '" id="mmo-msg">' + esc(st.msg) + '</div>' : ''; }
    function seatOf(g, u) { return (g.order || []).indexOf(u); }
    function left() { var g = st.room; return g && g.turnDeadline ? Math.max(0, Math.ceil((g.turnDeadline - Date.now()) / 1000)) : 0; }
    var BACK = '<button type="button" class="mm-x" onclick="MMOnline.leave()" aria-label="Back to the rooms">✕</button>';

    /** the rooms list + ＋ New room + join by code (inside the Midnight Market lobby, under 🌐 Friends) */
    function lobbyHtml() {
        css(); start();
        var h = st.err ? '<div class="mm-err">' + esc(st.err) + '</div>' : '';
        h += note();
        st.list.filter(function (x) { return x.status === 'playing' || x.status === 'lobby'; }).sort(function (a, b) { return b.updatedAt - a.updatedAt; }).forEach(function (x) {
            h += '<button type="button" class="mmo-room" data-room="' + x.id + '" onclick="MMOnline.open(\'' + x.id + '\')"><span>🌙 ' + (x.status === 'lobby' ? '🔑 ' + x.code : '👥 ' + x.order.length) + '<small>' + x.order.map(function (u) { return pname(x, u); }).join(' · ') + '</small></span>'
                + (x.status === 'lobby' ? '<span class="wait" style="flex:none">Waiting…</span>' : '<b class="go">▶ Heist ' + ((x.g && x.g.heist) || 1) + '/3</b>') + '</button>';
        });
        return h + '<button type="button" class="mm-go" id="mmo-new" onclick="MMOnline.create()"' + (st.busy ? ' disabled' : '') + '>＋ New room · ⚡ live</button>'
            + '<div class="mmo-join"><input id="mmo-code" inputmode="numeric" maxlength="4" placeholder="Room code" aria-label="Room code"><button type="button" class="mm-go" id="mmo-join" onclick="MMOnline.join()">Join</button></div>';
    }
    /** the waiting room: the code, who is in, ▸ Start for the host */
    function roomHtml(g) {
        var host = g.creatorAuth === st.uid, n = g.order.length;
        return '<div class="mm mmo"><div class="mm-top"><h3>🌙 Room</h3>' + (host ? '<button type="button" class="mmo-pill" id="mmo-invite" onclick="MMOnline.invite()">📤 Invite</button>' : '') + BACK + '</div>'
            + '<div class="mmo-code" id="mmo-roomcode">' + g.code.split('').map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>'
            + '<div class="mmo-row" id="mmo-seats">' + g.order.map(function (u) { return '<div class="mmo-f' + (u === st.uid ? ' me' : '') + '"><div class="fr">' + pface(g.players[u], 28) + '</div><span class="nm">' + pname(g, u) + '</span><small>' + (u === g.creatorAuth ? 'host' : '✓') + gtag(g, u) + '</small>' + kickBtn(g, u) + '</div>'; }).join('') + '</div>'
            + '<div class="mm-note" id="mmo-key">3 heists · 👥 3–7' + (n === 3 ? ' · + 🤖 1' : '') + ' · ⏱ 45 s a swap</div>' + note()
            + (host ? '<button type="button" class="mm-go" id="mmo-start" onclick="MMOnline.startGame()"' + (n < 3 || st.busy ? ' disabled' : '') + '>▸ Start · ' + (n < 3 ? 'needs 3' : n) + '</button>'
                + '<button type="button" class="mm-x" style="align-self:center;font-size:.8em" onclick="MMOnline.cancel()">✕ Close room</button>' : '<div class="mm-note" id="mmo-wait">⏳ Waiting for the host</div>') + '</div>';
    }
    function closedHtml(text) { return '<div class="mm mmo"><div class="mm-top"><h3>🌙 Room</h3>' + BACK + '</div><div class="mm-note" id="mmo-closed">' + text + '</div><button type="button" class="mm-go" id="mm-rooms" onclick="MMOnline.leave()">⬅ Rooms</button></div>'; }

    /** what midnight.js draws: { html } for the waiting room, or { g, ui } = the game as I may see it, my seat turned to seat 0 */
    function view() {
        css();
        var g = st.room, load = { html: '<div class="mm"><div class="mm-top"><h3>🌙 Room</h3>' + BACK + '</div><div class="mm-note">Loading…</div></div>' };
        if (!g) return load;
        if (g.status === 'lobby') return { html: roomHtml(g) };
        var G = g.g, me = seatOf(g, st.uid), h = st.hand;
        if (!G || me < 0) return { html: closedHtml('This room is closed') };
        if (g.status === 'done' && G.phase !== 'end') return { html: closedHtml('Everyone left · the game is over') };
        if (G.phase !== 'end' && (!h || h.seat !== me || h.heist !== G.heist)) return load;   // my hand arrives a moment after the room
        var n = G.n, rot = function (s) { return (s - me + n) % n; }, rk = function (k) { return k.charAt(0) === 'p' ? 'p' + rot(+k.slice(1)) : k; };
        var open = G.phase === 'show' || G.phase === 'end';
        var V = { n: n, heists: G.heists, heist: G.heist, phase: G.phase, pass: G.pass, ti: G.ti, first: rot(G.first), players: [], bonus: [], at: {}, know: [{}], partner: [], res: null,
            log: (G.log || []).map(function (l) { return { by: rot(l.by), to: rk(l.to), pass: l.pass, bonus: l.bonus >= 0 ? rot(l.bonus) : -1, auto: !!l.auto }; }) };
        G.players.forEach(function (p, s) { V.players[rot(s)] = { name: p.name, bot: p.bot, total: p.total, peek: p.peek }; V.bonus[rot(s)] = (G.bonus || [])[s] || 0; });
        if (open) {
            Object.keys(G.at || {}).forEach(function (k) { V.at[rk(k)] = G.at[k]; });
            V.res = []; (G.res || []).forEach(function (r, s) { V.res[rot(s)] = r; });
            if (G.next != null) V.next = rot(G.next);
        } else {
            V.at.p0 = h.card;
            Object.keys(h.know || {}).forEach(function (k) { V.know[0][rk(k)] = h.know[k]; });
        }
        if (G.phase === 'end') { G.partner.forEach(function (p, s) { V.partner[rot(s)] = rot(p); }); V.final = []; G.final.forEach(function (f, s) { V.final[rot(s)] = f; }); }
        else V.partner[0] = rot(h.partner);
        var ui = st.ui = st.ui || { id: st.open, sel: null, peek: false, hit: null, hist: [], left: 0, auto: -1, busy: false, msg: '' };
        var last = V.log[V.log.length - 1];
        ui.left = left(); ui.busy = st.busy; ui.msg = st.msg; ui.hit = G.phase === 'swap' && last ? ['p' + last.by, last.to] : null;
        if (G.phase !== 'swap' || R().turn(V) !== 0) { ui.sel = null; ui.peek = false; }
        if (window.GameLog && !isGuest() && !g.players[st.uid].left && !st.logged[st.open]) {   // the time I spend, a heist at a time; one game_plays doc at the end
            try { GameLog.see('midnight', { id: st.open, n: open ? G.heist : G.heist - 1, done: G.phase === 'end', mode: 'live', win: G.phase === 'end' ? ((g.result && g.result.rank || [])[0] === st.uid ? 'w' : 'l') : null, score: G.phase === 'end' ? String(G.final[me]) : '', res: [] }); } catch (e) { }
            if (G.phase === 'end') st.logged[st.open] = 1;
        }
        return { g: V, ui: ui };
    }
    /** twice a second: the seconds and the bar; my tapped card goes when my time ends; a waiting phone moves a late room on */
    function tick() {
        clearInterval(st.tick);
        st.tick = setInterval(function () {
            var g = st.room; if (!g || g.status !== 'playing' || !g.g || !g.turnDeadline) return;
            var l = left(), e = document.getElementById('mm-sec'), b = document.getElementById('mm-bar'), T = (K().TURN && K().TURN()) || 45;
            if (e) { e.textContent = l; e.classList.toggle('low', l <= 5 && !e.classList.contains('wait')); } if (b) b.style.width = Math.max(0, Math.min(100, Math.round(100 * l / T))) + '%';
            var G = g.g, over = Date.now() - g.turnDeadline, me = seatOf(g, st.uid);
            if (over < 0 || st.busy) return;
            if (G.phase === 'swap' && R().turn(G) === me && st.auto !== g.wait) {   // my time is up: the card I tapped, else the room picks (the Bin)
                st.auto = g.wait;
                var sel = st.ui && st.ui.sel;
                busy(call(sel ? { action: 'swap', roomId: st.open, to: unrot(sel, me, G.n) } : { action: 'claim', roomId: st.open }));
                return;
            }
            if (over > 1500 + 700 * Math.max(0, me) && !st.claiming) { st.claiming = true; call({ action: 'claim', roomId: st.open }).then(function () { st.claiming = false; }, function () { st.claiming = false; }); }
        }, 500);
    }
    function unrot(key, me, n) { return key.charAt(0) === 'p' ? 'p' + ((+key.slice(1) + me) % n) : key; }
    function share(alt, title, big, button, uri) {
        var card = { type: 'flex', altText: alt, contents: { type: 'bubble', size: 'kilo',
            header: { type: 'box', layout: 'vertical', backgroundColor: '#0f172a', paddingAll: '16px', contents: [{ type: 'text', text: '🌙 Midnight Market', color: '#facc15', size: 'xs', weight: 'bold' }, { type: 'text', text: title, color: '#ffffff', size: 'lg', weight: 'bold', wrap: true }] },
            body: { type: 'box', layout: 'vertical', contents: [{ type: 'text', text: big, size: 'xxl', weight: 'bold', align: 'center' }, { type: 'text', text: 'Swap hidden cards · match the Buyer · a secret buddy', size: 'xs', color: '#6b7280', align: 'center', wrap: true }] },
            footer: { type: 'box', layout: 'vertical', contents: [{ type: 'button', style: 'primary', color: '#0f172a', height: 'sm', action: { type: 'uri', label: button, uri: uri } }] } } };
        var text = alt + '\n' + uri;
        var viaLine = window.liff && liff.isApiAvailable && liff.isApiAvailable('shareTargetPicker') && (!liff.isLoggedIn || liff.isLoggedIn()) ? Promise.resolve(liff.shareTargetPicker([card])).then(function (x) { return x ? 'sent' : 'closed'; }, function () { return null; }) : Promise.resolve(null);
        return viaLine.then(function (x) {
            if (x === 'sent' || x === 'closed') return x === 'sent';
            if (navigator.share) return navigator.share({ text: text }).then(function () { return true; }, function () { return false; });
            try { return navigator.clipboard.writeText(text).then(function () { st.msg = '📋 Link copied'; rr(); return true; }, function () { return false; }); } catch (e) { return false; }
        });
    }
    function link(q) { return 'https://liff.line.me/' + (typeof USER_LIFF_ID !== 'undefined' ? USER_LIFF_ID : '') + '?mm=' + q; }

    // 👥 guests + the host's ✕ in the waiting room (docs/features/room-guest-kick.md). A guest (LINE, not registered in the app) plays
    // but writes no game_plays (no 🏆 Top 5). The host removes a player before the start; the removed phone goes back to the rooms.
    var KICKED = 'The host removed you from this room';
    function isGuest() { var g = st.room; return !!(g && g.players && (g.players[st.uid] || {}).guest); }
    function gtag(g, u) { return (g.players[u] || {}).guest ? ' · guest' : ''; }
    function kickBtn(g, u) {
        if (g.status !== 'lobby' || g.creatorAuth !== st.uid || u === st.uid || u === g.creatorAuth) return '';
        var n = esc((g.players[u] || {}).name || '?');
        return '<button type="button" class="ip-kick" data-kick="' + esc(u) + '" aria-label="Remove ' + n + '" title="Remove ' + n + '" onclick="MMOnline.kick(&quot;' + esc(u) + '&quot;)" style="flex:none;border:0;background:#fee2e2;color:#b91c1c;border-radius:50%;width:20px;height:20px;padding:0;font-size:11px;font-weight:900;line-height:20px;cursor:pointer">✕</button>';
    }
    /** removed by the host: the room no longer lists me, or can no longer be read → back to the rooms with the message */
    function kickedOut() { MMOnline.leave(); st.room = null; st.msg = KICKED; rr(); }
    function gone(s) { var x = s && s.exists ? s.data() : null; if (!x || !st.uid || (x.authUids || []).indexOf(st.uid) >= 0) return false; kickedOut(); return true; }
    function lost(e) { if (!(st.room && st.room.status === 'lobby' && e && e.code === 'permission-denied')) return false; kickedOut(); return true; }

    window.MMOnline = {
        lobbyHtml: lobbyHtml, view: view,
        active: function () { return !!st.open; },
        /** am I still playing in the open room (🏳 shows) */
        playing: function () { var g = st.room; return !!(g && g.status === 'playing' && g.players[st.uid] && !g.players[st.uid].left); },
        host: function () { return !!(st.room && st.room.creatorAuth === st.uid); },
        /** the face of seat s as midnight.js counts it (my seat = 0) */
        face: function (s, sz) { var g = st.room; if (!g || !g.g) return ''; var me = seatOf(g, st.uid), u = g.order[(s + Math.max(0, me)) % g.g.n]; return pface(g.players[u], sz); },
        create: function () { return busy(call({ action: 'create' })).then(function (r) { if (r && r.roomId) MMOnline.open(r.roomId); }); },
        join: function (code) {
            var el = document.getElementById('mmo-code'); code = String(code || (el && el.value) || '').replace(/\D/g, '');
            if (code.length !== 4) { st.msg = 'Enter the 4-digit code'; return rr(); }
            if (!st.uid) { st.pending = code; start(); return; }
            return busy(call({ action: 'join', code: code })).then(function (r) { if (r && r.roomId) MMOnline.open(r.roomId); });
        },
        open: function (id) {
            MMOnline.close(); st.open = id; st.room = null; st.hand = null; st.msg = ''; st.key = ''; st.auto = ''; st.ui = null; st.logLen = 0;
            st.unRoom = db.collection('rooms').doc(id).onSnapshot(function (s) { if (gone(s)) return;
                st.room = s.exists ? s.data() : null;
                var g = st.room, G = g && g.g, key = (g && g.wait) || '';
                if (G && key !== st.key) {   // a new turn / step: my tap starts empty, the message goes
                    if (st.key) { var n = (G.log || []).length, l = G.log && G.log[n - 1], me = seatOf(g, st.uid); cue(G.phase === 'show' || G.phase === 'end' ? 'show' : l && l.bonus === me ? 'bonus' : l && l.to === 'p' + me ? 'mine' : 'swap'); }
                    st.key = key; st.msg = ''; if (st.ui) { st.ui.sel = null; st.ui.peek = false; }
                }
                rr();
            }, function (e) { if (lost(e)) return; st.msg = 'Could not load the room'; rr(); });
            st.unHand = db.collection('rooms').doc(id).collection('hand').doc(st.uid).onSnapshot(function (s) { st.hand = s.exists ? s.data() : null; rr(); }, function () { });
            tick(); rr();
        },
        close: function () { if (st.unRoom) st.unRoom(); if (st.unHand) st.unHand(); st.unRoom = st.unHand = null; clearInterval(st.tick); st.open = null; st.ui = null; },
        leave: function () { MMOnline.close(); if (K().reset) K().reset(); rr(); },
        invite: function () { var g = st.room; if (!g) return; var nm = (g.players[g.creatorAuth] || {}).name || 'A friend'; return share('🌙 ' + nm + ' invites you to Midnight Market · code ' + g.code, nm + ' invites you', '🔑 ' + g.code, '▸ Join', link(g.code)); },
        startGame: function () { return busy(call({ action: 'start', roomId: st.open })); },
        cancel: function () { return busy(call({ action: 'cancel', roomId: st.open })); },
        kick: function (u) { var g = st.room; if (!g || !st.open) return; var n = (g.players[u] || {}).name || 'this player'; if (!window.confirm('Remove ' + n + ' from the room?')) return; return busy(call({ action: 'kick', roomId: st.open, target: u })); },
        /** from midnight.js: keys are as it counts them (my seat = p0) */
        swap: function (key) { var g = st.room; if (!g || !g.g || st.busy) return; return busy(call({ action: 'swap', roomId: st.open, to: unrot(key, seatOf(g, st.uid), g.g.n) })); },
        peek: function (key) { if (st.busy) return; return busy(call({ action: 'peek', roomId: st.open, key: key })).then(function (r) { if (r) cue('peek'); }); },
        next: function () { if (st.busy) return; return busy(call({ action: 'next', roomId: st.open })); },
        resign: function () { if (!st.open || !window.confirm('Leave this game? A 🤖 takes your seat.')) return; return busy(call({ action: 'resign', roomId: st.open })).then(function (r) { if (r) MMOnline.leave(); }); },
        deepLink: function (v) { v = String(v || ''); if (/^\d{4}$/.test(v)) { if (st.uid) MMOnline.join(v); else { st.pending = v; start(); } } },
        _st: function () { return st; }
    };
})();
