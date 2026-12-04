/* V101.456 🔦 Half-Lit Room with friends (docs/features/escape.md stage 3; owner "start stage 3" 2026-12-04). Rooms of 2–4, guests
   welcome, the host's ✕ only in the waiting room. Drawn inside the 🔦 popup through the kit's net hooks: escape.js's
   spec.net → window.EscOnline; the 🌐 Friends tab = lobbyHtml() (the level, my rooms, ＋ New room, Join by code); a room open =
   view() (the waiting room here; a room in play / over is drawn by escape.js through ESC.live with what this phone may see).
   The referee is roomAct with game 'escape' (functions/room-escape.js). This file reads rooms/{id} (the shared part: lock strip,
   active lock's shared part, hints given, the deadline, pings, who was seen when) and rooms/{id}/hand/{my login} (my seat(s), my
   share of the ACTIVE lock, my 🔑) and sends create / join / start / cancel / kick / try / hint / ping / beat / take / claim / resign.
   The room clock is the server's: phones count down to `deadline` with the server time every reply carries; past it any phone
   asks `claim` (lights out). A silent `beat` every 20 s while the page is visible; a player quiet 45 s shows 📡 away on the others.
   📤 invites in LINE (?esc=<code>). English first. window.EscOnline. */
(function () {
    'use strict';
    var st = { uid: null, list: [], err: '', msg: '', busy: false, open: null, room: null, hand: null, unList: null, unRoom: null, unHand: null, tick: null, beat: null, pending: null, tried: false, skew: 0, sig: '', claimAt: 0 };
    var BEAT_MS = 20000, RETRY_MS = 5000, LIMIT = { 1: 600, 2: 720, 3: 840 }, LVN = ['🥄', '🥄🥄', '🥄🥄🥄'];
    function K() { return window.ESC && ESC.K; }
    function rr() { var k = K(); if (k && k.shown()) k.render(); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function mmss(s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
    function now() { return Date.now() + st.skew; }
    function call(data) {
        var t0 = Date.now();
        return Promise.resolve(window.ensureAuthLink && ensureAuthLink()).then(function () { return firebase.functions().httpsCallable('roomAct')(Object.assign({ game: 'escape' }, data)); })
            .then(function (r) { var x = r.data || {}; if (typeof x.now === 'number') st.skew = x.now - Math.round((t0 + Date.now()) / 2); return x; });
    }
    function msg(e) {
        var c = e && e.details && e.details.code;
        return { 'no-room': 'No open room with that code', kicked: 'The host removed you from this room', full: 'Room full (4)', started: 'Already started', few: 'Needs 2 players',
            'not-host': 'Only the host does that', 'not-yours': 'Only the host does that', 'not-playing': 'The game is over', left: 'You left this game', moved: 'The lock already moved on',
            rest: 'Wait a moment…', early: 'Not yet', 'no-hints': 'No hints left', late: 'Under 1:00 left · no hints' }[c]
            || (e && e.code === 'permission-denied' ? 'Open the app in LINE first' : 'Failed · try again');
    }
    function pface(p, sz) {
        sz = sz || 26;
        if (p && p.px && window.PixelAvatar && PixelAvatar.ok(p.px)) return PixelAvatar.face(p.px, sz, 'esc-av');
        if (p && p.pic) return '<img class="esc-av" style="width:' + sz + 'px;height:' + sz + 'px;object-fit:cover" src="' + esc(p.pic) + '" alt="" referrerpolicy="no-referrer">';
        return '<span class="esc-av" style="width:' + sz + 'px;height:' + sz + 'px">' + esc(((p && p.name) || '?').slice(0, 1)) + '</span>';
    }
    function pname(g, u) { return u === st.uid ? 'You' : esc((g.players[u] || {}).name || '?'); }
    function css() {
        if (document.getElementById('eso-css')) return;
        var M = '#escModal', s = document.createElement('style'); s.id = 'eso-css';
        s.textContent = M + ' .eso-room{display:flex;align-items:center;gap:8px;border:1px solid #3a332c;border-radius:14px;padding:8px 10px;background:#1c1917;text-align:left;width:100%;font-weight:800;font-size:.9em;color:#fafaf9;min-height:48px}'
            + M + ' .eso-room>span{min-width:0;flex:1}' + M + ' .eso-room small{display:block;font-weight:600;color:#d6c7a1;font-size:.8em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' + M + ' .eso-room .go{color:#fbbf24;white-space:nowrap}' + M + ' .eso-room .wait{color:#a8a29e;white-space:nowrap}'
            + M + ' .eso-coderow{display:flex;align-items:center;gap:8px;justify-content:space-between;background:#1c1917;border:1px solid #3a332c;border-radius:14px;padding:8px 10px}' + M + ' .eso-coderow .lab{font-size:.72em;font-weight:900;color:#a8a29e;letter-spacing:.06em}'
            + M + ' .eso-code{display:flex;gap:4px}' + M + ' .eso-code span{width:34px;height:42px;border-radius:10px;background:#0c0a09;border:1px solid #fbbf24;color:#fde68a;font-size:22px;font-weight:900;display:flex;align-items:center;justify-content:center}'
            + M + ' .eso-pill{border:1px solid #57472c;background:#292524;color:#fde68a;border-radius:999px;padding:4px 10px;font-size:.8em;font-weight:800;white-space:nowrap;min-height:36px}'
            + M + ' .eso-ppl{display:flex;flex-direction:column;gap:5px}' + M + ' .eso-p{display:flex;align-items:center;gap:8px;background:#1c1917;border:1px solid #3a332c;border-radius:12px;padding:5px 10px;min-height:40px;font-weight:800;font-size:.9em;color:#fafaf9}'
            + M + ' .eso-p .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' + M + ' .eso-p small{color:#d6c7a1;font-weight:700}' + M + ' .eso-p.me{box-shadow:inset 4px 0 0 #fbbf24}' + M + ' .eso-p.free{color:#78716c;border-style:dashed;font-weight:700}'
            + M + ' .eso-join{display:flex;gap:6px}' + M + ' .eso-join input{flex:1;min-width:0;font-size:16px;font-weight:900;text-align:center;letter-spacing:4px;border:1px solid #3a332c;background:#0c0a09;color:#fde68a;border-radius:12px;padding:8px}'
            + M + ' .eso-join input::placeholder{letter-spacing:normal;color:#78716c}' + M + ' .eso-join .esc-go{flex:none;background:#292524;color:#fde68a}' + M + ' .eso-alt{border:1px solid #3a332c!important;background:#1c1917!important;color:#d6c7a1!important}'
            + M + ' .eso-ok{color:#86efac;font-weight:800;text-align:center;font-size:.85em}';
        document.head.appendChild(s);
    }

    // ---- the rooms list (no sign-in → it says so and looks again RETRY_MS later while still on screen, as 💰 V101.408) --------------
    function listed() { var el = document.getElementById('eso-code'); return !!el && el.getClientRects().length > 0; }
    function failed(m) { st.err = m; st.tried = false; st.failAt = Date.now(); rr(); clearTimeout(st.again); st.again = setTimeout(function () { if (listed()) start(); }, RETRY_MS + 20); }
    function start() {
        if (st.unList || st.tried || Date.now() - (st.failAt || 0) < RETRY_MS) return;
        st.tried = true;
        Promise.resolve(typeof ensureFirebaseAuthReady === 'function' ? ensureFirebaseAuthReady(10000) : null).then(function () {
            var u = window.firebase && firebase.auth && firebase.auth().currentUser; st.uid = u && u.uid;
            if (!st.uid || typeof db === 'undefined') return failed('Open in LINE to play with friends');
            st.err = ''; st.unList = db.collection('rooms').where('authUids', 'array-contains', st.uid).onSnapshot(function (s) {
                st.list = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }).filter(function (x) { return x.game === 'escape'; });
                if (st.pending) { var c = st.pending; st.pending = null; EscOnline.join(c); }
                backfill(); rr();
            }, function () { st.err = 'Could not load rooms'; rr(); });
            rr();
        }).catch(function () { failed('Open in LINE to play with friends'); });
    }
    /** 🏆 a registered player whose phone was closed when the team escaped logs the team's time the next time the rooms load */
    function backfill() {
        if (!window.GameLog) return;
        var sent = []; try { sent = JSON.parse(localStorage.getItem('escLogged') || '[]') || []; } catch (e) { sent = []; }
        st.list.forEach(function (x) {
            var r = x.result, G = x.g;
            if (x.status !== 'done' || !G || !r || r.win !== 'w' || x.id === st.open || sent.indexOf(x.id) >= 0 || (r.team || []).indexOf(st.uid) < 0 || (x.players[st.uid] || {}).guest) return;
            var s = { id: 'esc-' + x.id, n: G.locks.length - 1, done: false, mode: 'live' + G.n + '-l' + G.lv, win: null, score: '', res: [] };
            try {
                GameLog.see('escape', s);
                GameLog.see('escape', Object.assign({}, s, { n: G.locks.length, done: true, win: 'w', score: String(r.used), res: G.locks.map(function (l) { return l.code + new Array(l.x + 1).join('x') + new Array(l.h + 1).join('h'); }) }));
            } catch (e) { }
            sent.push(x.id);
        });
        try { localStorage.setItem('escLogged', JSON.stringify(sent.slice(-30))); } catch (e) { }
    }
    function busy(p) { st.busy = true; st.msg = ''; rr(); return p.then(function (x) { st.busy = false; rr(); return x; }, function (e) { st.busy = false; st.msg = msg(e); rr(); return null; }); }
    function note() { return st.msg ? '<div class="' + (/^📋/.test(st.msg) ? 'eso-ok' : 'esc-err') + '" id="eso-msg">' + esc(st.msg) + '</div>' : ''; }
    function mineGone(x) { return !!(x.g && x.g.gone && x.g.gone[st.uid]); }

    /** the 🌐 Friends tab: the level, my rooms (a room in play can be opened again), ＋ New room, Join by code */
    function lobbyHtml() {
        css(); start();
        var k = K(), h = k ? k.levelPick() + k.clockNote() : '';
        h += st.err ? '<div class="esc-err">' + esc(st.err) + '</div>' : '';
        h += note();
        st.list.filter(function (x) { return (x.status === 'playing' || x.status === 'lobby') && !mineGone(x); }).sort(function (a, b) { return b.updatedAt - a.updatedAt; }).forEach(function (x) {
            h += '<button type="button" class="eso-room" data-room="' + x.id + '" onclick="EscOnline.open(\'' + x.id + '\')"><span>🔦 ' + (x.status === 'lobby' ? '🔑 ' + x.code : '👥 ' + x.order.length) + ' · ' + LVN[(x.lv || 2) - 1]
                + '<small>' + x.order.map(function (u) { return pname(x, u); }).join(' · ') + '</small></span>'
                + (x.status === 'lobby' ? '<span class="wait" style="flex:none">Waiting…</span>' : '<b class="go">▶ Lock ' + (((x.g && x.g.at) || 0) + 1) + '/' + ((x.g && x.g.locks.length) || 5) + '</b>') + '</button>';
        });
        return h + '<div class="esc-note" id="eso-key" title="2–4 คน · แต่ละเครื่องเห็นคำใบ้ต่างกัน · ' + 'คุยกันทาง LINE หรือโทร&#10;2–4명 · 휴대폰마다 다른 단서 · LINE이나 통화로 대화">👥 2–4 · every phone gets different clues</div>'
            + '<button type="button" class="esc-go" id="eso-new" onclick="EscOnline.create()"' + (st.busy ? ' disabled' : '') + '>＋ New room</button>'
            + '<div class="eso-join"><input id="eso-code" inputmode="numeric" maxlength="4" placeholder="Room code" aria-label="Room code"><button type="button" class="esc-go" id="eso-join" onclick="EscOnline.join()">Join</button></div>';
    }
    /** the waiting room: the code, 📤 Invite, who is in (guest tag, the host's ✕), ▸ Start for the host */
    function waitHtml(g) {
        var host = g.creatorAuth === st.uid, n = g.order.length, k = K(), lv = g.lv || 2, rows = '';
        g.order.forEach(function (u) { var p = g.players[u] || {}; rows += '<div class="eso-p' + (u === st.uid ? ' me' : '') + '">' + pface(p, 26) + '<span class="nm">' + pname(g, u) + (u === g.creatorAuth ? ' <small>(host)</small>' : '') + (p.guest ? ' <small>· guest</small>' : '') + '</span>' + kickBtn(g, u) + '</div>'; });
        for (var i = n; i < 4; i++) rows += '<div class="eso-p free">·  (one more seat)</div>';
        return '<div class="esc eso">' + k.top('🔦 Half-Lit Room · Friends')
            + '<div class="eso-coderow"><span class="lab">ROOM CODE</span><div class="eso-code" id="eso-roomcode">' + g.code.split('').map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>'
            + '<button type="button" class="eso-pill" id="eso-invite" onclick="EscOnline.invite()">📤 Invite</button></div>'
            + '<div class="esc-note" id="eso-room-key">👥 2–4 · ' + LVN[lv - 1] + ' · ⏱ ' + mmss(LIMIT[lv]) + '</div>'
            + '<div class="eso-ppl" id="eso-seats">' + rows + '</div>'
            + '<div class="esc-note" id="eso-tip" title="แต่ละเครื่องได้คำใบ้ต่างกัน โทรหาเพื่อนหรือคุยใน LINE&#10;휴대폰마다 다른 단서 · 친구에게 전화하거나 LINE으로 대화">Each phone gets different clues —<br>call your friends or talk in LINE.</div>' + note()
            + (host ? '<button type="button" class="esc-go" id="eso-start" onclick="EscOnline.startGame()"' + (n < 2 || st.busy ? ' disabled' : '') + '>▸ Start' + (n < 2 ? ' · needs 2' : ' (' + n + ' players)') + '</button>'
                + '<button type="button" class="esc-go eso-alt" id="eso-cancel" onclick="EscOnline.cancel()">✕ Close room</button>' : '<div class="esc-note" id="eso-wait">⏳ Waiting for the host</div>') + '</div>';
    }
    function closedHtml(text) { var k = K(); return '<div class="esc eso">' + k.top('🔦 Half-Lit Room') + '<div class="esc-note" id="eso-closed">' + text + '</div><button type="button" class="esc-go" id="esc-rooms" onclick="EscOnline.leave()">⬅ Rooms</button></div>'; }
    function ctx() { return { id: st.open, uid: st.uid, room: st.room, hand: st.hand, now: now, act: act, resign: resign, guest: isGuest() }; }
    /** what the kit draws while a room is open: the waiting room, or the room as this phone may see it (escape.js) */
    function view() {
        css();
        var g = st.room, k = K();
        if (!g) return '<div class="esc eso">' + k.top('🔦 Half-Lit Room') + '<div class="esc-note">Loading…</div></div>';
        if (g.status === 'lobby') return waitHtml(g);
        if (!g.g) return closedHtml('This room is closed');
        if (mineGone(g)) return closedHtml('You left this game');
        ESC.live.sync(ctx());
        return ESC.live.html();
    }
    /** a move on the room: the reply's server time keeps the clock right; a refusal says why (never the answer) */
    function act(action, data) {
        return call(Object.assign({ action: action, roomId: st.open }, data || {})).then(function (r) { return r; }, function (e) { var x = new Error(msg(e)); x.code = e && e.details && e.details.code; throw x; });
    }
    function resign() { return busy(call({ action: 'resign', roomId: st.open })).then(function (r) { if (r) EscOnline.leave(); }); }
    /** once a second: pings fade, 📡 away tags, the rest ends, the deadline passes → claim (the referee decides) */
    function tick() {
        clearInterval(st.tick);
        st.tick = setInterval(function () {
            var g = st.room; if (!g || g.status !== 'playing' || !g.g) return;
            var G = g.g, t = now(), me = g.order.indexOf(st.uid);
            if (t > G.deadline + 500 + 400 * Math.max(0, me) && Date.now() - st.claimAt > 3000) { st.claimAt = Date.now(); act('claim').then(null, function () { }); }
            var sig = g.order.map(function (u) { var p = (G.pings || {})[u]; return (p && t - p.at < 4000 ? 'p' : '') + (t - ((G.seen || {})[u] || 0) >= 45000 ? 'a' : ''); }).join() + (t < G.restUntil ? 'r' : '');
            if (sig !== st.sig) { st.sig = sig; rr(); }
        }, 1000);
    }
    function beat() { var g = st.room; if (!st.open || !g || g.status !== 'playing' || document.hidden || mineGone(g)) return; act('beat').then(null, function () { }); }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) beat(); });
    function share(alt, title, big, button, uri) {
        var card = { type: 'flex', altText: alt, contents: { type: 'bubble', size: 'kilo',
            header: { type: 'box', layout: 'vertical', backgroundColor: '#0c0a09', paddingAll: '16px', contents: [{ type: 'text', text: '🔦 Half-Lit Room', color: '#fde68a', size: 'xs', weight: 'bold' }, { type: 'text', text: title, color: '#ffffff', size: 'lg', weight: 'bold', wrap: true }] },
            body: { type: 'box', layout: 'vertical', contents: [{ type: 'text', text: big, size: 'xxl', weight: 'bold', align: 'center' }, { type: 'text', text: 'Escape together · every phone sees half the clues', size: 'xs', color: '#6b7280', align: 'center', wrap: true }] },
            footer: { type: 'box', layout: 'vertical', contents: [{ type: 'button', style: 'primary', color: '#b45309', height: 'sm', action: { type: 'uri', label: button, uri: uri } }] } } };
        var text = alt + '\n' + uri;
        var viaLine = window.liff && liff.isApiAvailable && liff.isApiAvailable('shareTargetPicker') && (!liff.isLoggedIn || liff.isLoggedIn()) ? Promise.resolve(liff.shareTargetPicker([card])).then(function (x) { return x ? 'sent' : 'closed'; }, function () { return null; }) : Promise.resolve(null);
        return viaLine.then(function (x) {
            if (x === 'sent' || x === 'closed') return x === 'sent';
            if (navigator.share) return navigator.share({ text: text }).then(function () { return true; }, function () { return false; });
            try { return navigator.clipboard.writeText(text).then(function () { st.msg = '📋 Link copied'; rr(); return true; }, function () { return false; }); } catch (e) { return false; }
        });
    }
    function link(q) { return 'https://liff.line.me/' + (typeof USER_LIFF_ID !== 'undefined' ? USER_LIFF_ID : '') + '?esc=' + q; }

    // 👥 guests + the host's ✕ in the waiting room (docs/features/room-guest-kick.md): a guest plays but writes no game_plays (no 🏆);
    // the removed phone goes back to the rooms with the message.
    var KICKED = 'The host removed you from this room';
    function isGuest() { var g = st.room; return !!(g && g.players && (g.players[st.uid] || {}).guest); }
    function kickBtn(g, u) {
        if (g.status !== 'lobby' || g.creatorAuth !== st.uid || u === st.uid || u === g.creatorAuth) return '';
        var n = esc((g.players[u] || {}).name || '?');
        return '<button type="button" class="ip-kick" data-kick="' + esc(u) + '" aria-label="Remove ' + n + '" title="Remove ' + n + '" onclick="EscOnline.kick(&quot;' + esc(u) + '&quot;)" style="flex:none;border:0;background:#fee2e2;color:#b91c1c;border-radius:50%;width:22px;height:22px;padding:0;font-size:11px;font-weight:900;line-height:22px;cursor:pointer">✕</button>';
    }
    function kickedOut() { EscOnline.leave(); st.room = null; st.msg = KICKED; rr(); }
    function gone(s) { var x = s && s.exists ? s.data() : null; if (!x || !st.uid || (x.authUids || []).indexOf(st.uid) >= 0) return false; kickedOut(); return true; }
    function lost(e) { if (!(st.room && st.room.status === 'lobby' && e && e.code === 'permission-denied')) return false; kickedOut(); return true; }

    window.EscOnline = {
        lobbyHtml: lobbyHtml, view: view,
        active: function () { return !!st.open; },
        create: function () { var k = K(); return busy(call({ action: 'create', level: k ? k.cfg.lv : 2 })).then(function (r) { if (r && r.roomId) EscOnline.open(r.roomId); }); },
        join: function (code) {
            var el = document.getElementById('eso-code'); code = String(code || (el && el.value) || '').replace(/\D/g, '');
            if (code.length !== 4) { st.msg = 'Enter the 4-digit code'; return rr(); }
            if (!st.uid) { st.pending = code; start(); return; }
            return busy(call({ action: 'join', code: code })).then(function (r) { if (r && r.roomId) EscOnline.open(r.roomId); });
        },
        open: function (id) {
            EscOnline.close(); st.open = id; st.room = null; st.hand = null; st.msg = ''; st.sig = '';
            st.unRoom = db.collection('rooms').doc(id).onSnapshot(function (s) { if (gone(s)) return; st.room = s.exists ? s.data() : null; rr(); }, function (e) { if (lost(e)) return; st.msg = 'Could not load the room'; rr(); });
            st.unHand = db.collection('rooms').doc(id).collection('hand').doc(st.uid).onSnapshot(function (s) { st.hand = s.exists ? s.data() : null; rr(); }, function () { });
            tick(); clearInterval(st.beat); st.beat = setInterval(beat, BEAT_MS);
            setTimeout(beat, 300);   // back in the room: seen again (and the server time)
            rr();
        },
        close: function () { if (st.unRoom) st.unRoom(); if (st.unHand) st.unHand(); st.unRoom = st.unHand = null; clearInterval(st.tick); clearInterval(st.beat); st.open = null; },
        leave: function () { EscOnline.close(); var k = K(); if (k) k.lobby(); },
        invite: function () { var g = st.room; if (!g) return; var nm = (g.players[st.uid] || {}).name || 'A friend'; return share('🔦 ' + nm + ' invites you to Half-Lit Room · code ' + g.code, nm + ' invites you', '🔑 ' + g.code, '▸ Join', link(g.code)); },
        startGame: function () { return busy(call({ action: 'start', roomId: st.open })); },
        cancel: function () { return busy(call({ action: 'cancel', roomId: st.open })).then(function (r) { if (r) EscOnline.leave(); }); },
        kick: function (u) { var g = st.room; if (!g || !st.open) return; var n = (g.players[u] || {}).name || 'this player'; if (!window.confirm('Remove ' + n + ' from the room?')) return; return busy(call({ action: 'kick', roomId: st.open, target: u })); },
        deepLink: function (v) { v = String(v || ''); if (/^\d{4}$/.test(v)) { if (st.uid) EscOnline.join(v); else { st.pending = v; start(); } } },
        now: now,
        _st: function () { return st; }
    };
})();
