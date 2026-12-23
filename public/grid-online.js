/* V101.507 ♟ Blind Grid with a friend (docs/features/blind-grid-room.md; owner approved 2026-12-09). A room of 2, guests welcome,
   the host's ✕ only in the waiting room; the host leaving the waiting room closes it (rule 3). Drawn inside the ♟ popup through the
   kit's net hooks: grid.js's spec.net → window.GridOnline; the 🌐 Friends tab = lobbyHtml() (my rooms, ＋ New room, Join by code);
   a room open = view() (the waiting room here; a room in play / over is drawn by grid.js through BGR.live).
   The referee is roomAct with game 'grid' (functions/room-grid.js). This file reads rooms/{id} (the board so far, 🛡 counts, the
   round, the phase, the deadline, who has sealed — never where — the last flip, the result) and rooms/{id}/hand/{my login} (my own
   seal and backup square) and sends create / join / start / cancel / kick / draft / seal / claim / resign.
   The clock is the server's: phones count down to `deadline` with the server time every reply carries; past it either phone asks
   `claim` and the referee settles the round (rule 6, 8). 📤 invites in LINE (?grid=<code>). English first. window.GridOnline.
   V101.540 one language (owner on PR #2674): every line here follows the game's ไทย │ English choice (BGR.K.lang(), W(en, th));
   no Thai / Korean hover under English. The 📤 LINE card stays English: it goes to another person, whose language is unknown. */
(function () {
    'use strict';
    var st = { uid: null, list: [], err: '', msg: '', busy: false, open: null, room: null, hand: null, unList: null, unRoom: null, unHand: null, tick: null, pending: null, tried: false, skew: 0, sig: '', claimAt: 0, failAt: 0, off: false, roomErr: false, cache: false, fresh: true };
    var RETRY_MS = 5000, SEATS = 2;
    function K() { return window.BGR && BGR.K; }
    function W(en, th) { var k = K(); return k && k.lang && k.lang() === 'th' ? th : en; }   // V101.540 one language
    function rr() { var k = K(); if (k && k.shown()) k.render(); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function now() { return Date.now() + st.skew; }
    function call(data) {
        var t0 = Date.now();
        return Promise.resolve(window.ensureAuthLink && ensureAuthLink()).then(function () { return firebase.functions().httpsCallable('roomAct')(Object.assign({ game: 'grid' }, data)); })
            .then(function (r) { var x = r.data || {}; if (typeof x.now === 'number') st.skew = x.now - Math.round((t0 + Date.now()) / 2); back(); return x; }, function (e) { if (e && e.details && e.details.code) back(); throw e; });
    }
    function msg(e) {
        var c = e && e.details && e.details.code;
        if (W(0, 1)) return { 'no-room': 'ไม่มีห้องที่เปิดอยู่ด้วยรหัสนี้', kicked: KICKED_TH, full: 'ห้องเต็มแล้ว (2)', started: 'เริ่มเกมไปแล้ว', few: 'รอเพื่อนก่อน',
            'not-host': 'ทำได้เฉพาะเจ้าของห้อง', 'not-yours': 'ทำได้เฉพาะเจ้าของห้อง', 'not-playing': 'เกมจบแล้ว', moved: 'รอบนี้ผ่านไปแล้ว',
            sealed: 'ล็อกไปแล้ว', 'bad-pick': 'ช่องนี้มีคนได้แล้ว หรือโล่หมดแล้ว', early: 'ยังไม่ถึงเวลา', code: 'ลองอีกครั้ง' }[c]
            || (e && e.code === 'permission-denied' ? 'เปิดแอปใน LINE ก่อน' : 'ไม่สำเร็จ · ลองอีกครั้ง');
        return { 'no-room': 'No open room with that code', kicked: 'The host removed you from this room', full: 'Room full (2)', started: 'Already started', few: 'Wait for a friend',
            'not-host': 'Only the host does that', 'not-yours': 'Only the host does that', 'not-playing': 'The game is over', moved: 'The round already moved on',
            sealed: 'Already sealed', 'bad-pick': 'That square is taken or no 🛡 left', early: 'Not yet', code: 'Try again' }[c]
            || (e && e.code === 'permission-denied' ? 'Open the app in LINE first' : 'Failed · try again');
    }
    function pface(p, sz) {
        sz = sz || 26;
        if (p && p.px && window.PixelAvatar && PixelAvatar.ok(p.px)) return PixelAvatar.face(p.px, sz, 'bgr-av');
        if (p && p.pic) return '<img class="bgr-av" style="width:' + sz + 'px;height:' + sz + 'px;object-fit:cover" src="' + esc(p.pic) + '" alt="" referrerpolicy="no-referrer">';
        return '<span class="bgr-av" style="width:' + sz + 'px;height:' + sz + 'px">' + esc(((p && p.name) || '?').slice(0, 1)) + '</span>';
    }
    function pname(g, u) { return u === st.uid ? W('You', 'คุณ') : esc((g.players[u] || {}).name || '?'); }
    function seatOf(g) { return g ? g.order.indexOf(st.uid) : -1; }
    function other(g) { var s = seatOf(g); return s < 0 ? null : g.players[g.order[1 - s]] || null; }
    function css() {
        if (document.getElementById('bgo-css')) return;
        var M = '#bgrModal', s = document.createElement('style'); s.id = 'bgo-css';
        s.textContent = M + ' .bgo-room{display:flex;align-items:center;gap:8px;border:1px solid #334155;border-radius:14px;padding:8px 10px;background:#1e293b;text-align:left;width:100%;font-weight:800;font-size:.9em;color:#f1f5f9;min-height:48px}'
            + M + ' .bgo-room>span{min-width:0;flex:1}' + M + ' .bgo-room small{display:block;font-weight:600;color:#94a3b8;font-size:.8em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' + M + ' .bgo-room .go{color:#fbbf24;white-space:nowrap}' + M + ' .bgo-room .wait{color:#94a3b8;white-space:nowrap}'
            + M + ' .bgo-coderow{display:flex;align-items:center;gap:8px;justify-content:space-between;background:#1e293b;border:1px solid #334155;border-radius:14px;padding:8px 10px}' + M + ' .bgo-coderow .lab{font-size:.72em;font-weight:900;color:#94a3b8;letter-spacing:.06em}'
            + M + ' .bgo-code{display:flex;gap:4px}' + M + ' .bgo-code span{width:34px;height:42px;border-radius:10px;background:#0f172a;border:1px solid #22d3ee;color:#e0f2fe;font-size:22px;font-weight:900;display:flex;align-items:center;justify-content:center}'
            + M + ' .bgo-pill{border:1px solid #0e7490;background:#164e63;color:#e0f2fe;border-radius:999px;padding:4px 10px;font-size:.8em;font-weight:800;white-space:nowrap;min-height:36px}'
            + M + ' .bgo-ppl{display:flex;flex-direction:column;gap:5px}' + M + ' .bgo-p{display:flex;align-items:center;gap:8px;background:#1e293b;border:1px solid #334155;border-radius:12px;padding:5px 10px;min-height:40px;font-weight:800;font-size:.9em;color:#f1f5f9}'
            + M + ' .bgo-p .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' + M + ' .bgo-p small{color:#94a3b8;font-weight:700}' + M + ' .bgo-p.me{box-shadow:inset 4px 0 0 #22d3ee}' + M + ' .bgo-p.free{color:#7c8aa5;border-style:dashed;font-weight:700}'
            + M + ' .bgo-join{display:flex;gap:6px}' + M + ' .bgo-join input{flex:1;min-width:0;font-size:16px;font-weight:900;text-align:center;letter-spacing:4px;border:1px solid #334155;background:#0f172a;color:#e0f2fe;border-radius:12px;padding:8px}'
            + M + ' .bgo-join input::placeholder{letter-spacing:normal;color:#7c8aa5}' + M + ' .bgo-join .bgr-go{flex:none;background:#1e293b;color:#e0f2fe;border:1px solid #334155}' + M + ' .bgo-alt{border:1px solid #334155!important;background:#1e293b!important;color:#cbd5e1!important}'
            + M + ' .bgo-ok{color:#86efac;font-weight:800;text-align:center;font-size:.85em}'
            + M + ' .bgr-recon{flex:none;border:1px solid #b45309;background:#451a03;color:#fde68a;border-radius:999px;padding:2px 7px;font-size:.68em;font-weight:800;white-space:nowrap;margin-right:2px}';
        document.head.appendChild(s);
    }

    // ---- the rooms list (no sign-in → it says so and looks again RETRY_MS later while still on screen, as 🔦 escape-online.js) ------
    function listed() { var el = document.getElementById('bgo-code'); return !!el && el.getClientRects().length > 0; }
    function failed(m) { st.err = m; st.tried = false; st.failAt = Date.now(); rr(); clearTimeout(st.again); st.again = setTimeout(function () { if (listed()) start(); }, RETRY_MS + 20); }
    function start() {
        if (st.unList || st.tried || Date.now() - (st.failAt || 0) < RETRY_MS) return;
        st.tried = true;
        Promise.resolve(typeof ensureFirebaseAuthReady === 'function' ? ensureFirebaseAuthReady(10000) : null).then(function () {
            var u = window.firebase && firebase.auth && firebase.auth().currentUser; st.uid = u && u.uid;
            if (!st.uid || typeof db === 'undefined') return failed(W('Open in LINE to play with friends', 'เปิดใน LINE เพื่อเล่นกับเพื่อน'));
            st.err = ''; st.unList = db.collection('rooms').where('authUids', 'array-contains', st.uid).onSnapshot(function (s) {
                st.list = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }).filter(function (x) { return x.game === 'grid'; });
                if (st.pending) { var c = st.pending; st.pending = null; GridOnline.join(c); }
                rr();
            }, function () { st.err = W('Could not load rooms', 'โหลดห้องไม่ได้'); rr(); });
            rr();
        }).catch(function () { failed(W('Open in LINE to play with friends', 'เปิดใน LINE เพื่อเล่นกับเพื่อน')); });
    }
    function busy(p) { st.busy = true; st.msg = ''; rr(); return p.then(function (x) { st.busy = false; rr(); return x; }, function (e) { st.busy = false; st.msg = msg(e); rr(); return null; }); }
    function note() { return st.msg ? '<div class="' + (/^📋/.test(st.msg) ? 'bgo-ok' : 'bgr-err') + '" id="bgo-msg">' + esc(st.msg) + '</div>' : ''; }
    function OUT() { return W('⏱ 20 s a round · out of time = your last tapped square (else a random one), never 🛡', '⏱ รอบละ 20 วินาที · หมดเวลา = ช่องที่แตะไว้ล่าสุด (ไม่มีก็สุ่ม) ไม่ใช้โล่'); }

    /** the 🌐 Friends tab: my rooms (a room in play can be opened again), ＋ New room, Join by code */
    function lobbyHtml() {
        css(); start();
        var h = '<div class="bgr-note" id="bgo-clock">' + OUT() + '</div>';
        h += st.err ? '<div class="bgr-err">' + esc(st.err) + '</div>' : '';
        h += note();
        st.list.filter(function (x) { return x.status === 'playing' || x.status === 'lobby'; }).sort(function (a, b) { return b.updatedAt - a.updatedAt; }).forEach(function (x) {
            h += '<button type="button" class="bgo-room" data-room="' + x.id + '" onclick="GridOnline.open(\'' + x.id + '\')"><span>♟ ' + (x.status === 'lobby' ? '🔑 ' + x.code : '👥 2')
                + '<small>' + x.order.map(function (u) { return pname(x, u); }).join(' · ') + '</small></span>'
                + (x.status === 'lobby' ? '<span class="wait" style="flex:none">' + W('Waiting…', 'รออยู่…') + '</span>' : '<b class="go">' + W('▶ Round ', '▶ รอบ ') + Math.min((x.g && x.g.round) || 1, 12) + '/12</b>') + '</button>';
        });
        return h + '<div class="bgr-note" id="bgo-key">' + W('👥 2 · you and one friend', '👥 2 · คุณกับเพื่อนอีกหนึ่งคน') + '</div>'
            + '<button type="button" class="bgr-go" id="bgo-new" onclick="GridOnline.create()"' + (st.busy ? ' disabled' : '') + '>' + W('＋ New room', '＋ ห้องใหม่') + '</button>'
            + '<div class="bgo-join"><input id="bgo-code" inputmode="numeric" maxlength="4" placeholder="' + W('Room code', 'รหัสห้อง') + '" aria-label="' + W('Room code', 'รหัสห้อง') + '"><button type="button" class="bgr-go" id="bgo-join" onclick="GridOnline.join()">' + W('Join', 'เข้าห้อง') + '</button></div>';
    }
    /** the waiting room: the code, 📤 Invite, who is in (guest tag, the host's ✕), ▸ Start for the host */
    function waitHtml(g) {
        var host = g.creatorAuth === st.uid, n = g.order.length, k = K(), rows = '';
        g.order.forEach(function (u) { var p = g.players[u] || {}; rows += '<div class="bgo-p' + (u === st.uid ? ' me' : '') + '">' + pface(p, 26) + '<span class="nm">' + pname(g, u) + (u === g.creatorAuth ? ' <small>' + W('(host)', '(เจ้าของห้อง)') + '</small>' : '') + (p.guest ? ' <small>' + W('· guest', '· แขก') + '</small>' : '') + '</span>' + kickBtn(g, u) + '</div>'; });
        for (var i = n; i < SEATS; i++) rows += '<div class="bgo-p free">·  ' + W('(one more seat)', '(ว่างอีกหนึ่งที่)') + '</div>';
        return '<div class="bgr bgo">' + k.top(W('♟ Blind Grid · Friends', '♟ Blind Grid · เพื่อน'))
            + '<div class="bgo-coderow"><span class="lab">' + W('ROOM CODE', 'รหัสห้อง') + '</span><div class="bgo-code" id="bgo-roomcode">' + g.code.split('').map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>'
            + '<button type="button" class="bgo-pill" id="bgo-invite" onclick="GridOnline.invite()">' + W('📤 Invite', '📤 ชวนเพื่อน') + '</button></div>'
            + '<div class="bgr-note" id="bgo-room-key">' + W('👥 2 · 12 rounds · 🛡 2 each · ⏱ 20 s', '👥 2 · 12 รอบ · 🛡 คนละ 2 · ⏱ 20 วิ') + '</div>'
            + '<div class="bgo-ppl" id="bgo-seats">' + rows + '</div>' + note()
            + (host ? '<button type="button" class="bgr-go" id="bgo-start" onclick="GridOnline.startGame()"' + (n < SEATS || st.busy ? ' disabled' : '') + '>' + W('▸ Start', '▸ เริ่ม') + (n < SEATS ? W(' · needs 2', ' · ต้องมี 2 คน') : '') + '</button>'
                + '<button type="button" class="bgr-go bgo-alt" id="bgo-cancel" onclick="GridOnline.cancel()">' + W('✕ Close room', '✕ ปิดห้อง') + '</button>' : '<div class="bgr-note" id="bgo-wait">' + W('⏳ Waiting for the host', '⏳ รอเจ้าของห้องเริ่ม') + '</div>') + '</div>';
    }
    function closedHtml(text) { var k = K(); return '<div class="bgr bgo">' + k.top('♟ Blind Grid') + '<div class="bgr-note" id="bgo-closed">' + text + '</div><button type="button" class="bgr-go" id="bgo-rooms" onclick="GridOnline.leave()">' + W('⬅ Rooms', '⬅ ห้อง') + '</button></div>'; }
    function ctx() {
        var g = st.room, o = other(g);
        return { id: st.open, uid: st.uid, seat: seatOf(g), room: g, hand: st.hand, now: now, guest: isGuest(), opName: (o && o.name) || W('Friend', 'เพื่อน'),
            draft: draft, seal: seal, resign: resign, recon: recon() };
    }
    /** what the kit draws while a room is open: the waiting room, or the room as this phone may see it (grid.js) */
    function view() {
        css();
        var g = st.room, k = K();
        if (!g) return '<div class="bgr bgo">' + k.top('♟ Blind Grid') + '<div class="bgr-note">' + W('Loading…', 'กำลังโหลด…') + '</div></div>';
        if (g.status === 'lobby') return waitHtml(g);
        if (!g.g) return closedHtml(W('This room is closed', 'ห้องนี้ปิดแล้ว'));
        if (seatOf(g) < 0) return closedHtml(W('This room is closed', 'ห้องนี้ปิดแล้ว'));
        BGR.live.sync(ctx());
        return BGR.live.html();
    }
    // V101.507 Reconnecting… (owner 2026-12-09): offline, a listener error, the room served from the cache, or a deadline 5 s gone with
    // no new room snapshot while playing. It hides when a fresh snapshot (or any referee reply) arrives; 🔒 Seal and the backup wait.
    var STALE_MS = 5000;
    function dueAt(G) { return G.phase === 'pick' ? G.deadline : G.phase === 'show' ? G.showUntil + 20000 : 0; }
    function recon() {
        var g = st.room; if (!st.open || !g || g.status !== 'playing' || !g.g) return false;
        var due = dueAt(g.g);
        return st.off || st.roomErr || st.cache || !st.fresh || (due > 0 && now() > due + STALE_MS);
    }
    function back() { if (!st.fresh && !st.off) { st.fresh = true; rr(); } }
    window.addEventListener('offline', function () { st.off = true; st.fresh = false; rr(); });
    window.addEventListener('online', function () {
        st.off = false; rr();
        var id = st.open; setTimeout(function () { if (st.fresh || st.open !== id || typeof db === 'undefined') return; var r = db.collection('rooms').doc(id); if (r && typeof r.get === 'function') r.get({ source: 'server' }).then(function (s) { if (st.open === id && s && !(s.metadata && s.metadata.fromCache)) back(); }, function () { }); }, 1500);
    });
    function act(action, data) {
        return call(Object.assign({ action: action, roomId: st.open }, data || {})).then(function (r) { return r; }, function (e) { var x = new Error(msg(e)); x.code = e && e.details && e.details.code; throw x; });
    }
    /** rule 8: the last tapped square (the newest seq wins on the server); a lost one is fine — the next tap sends again */
    function draft(round, sq) { return act('draft', { round: round, sq: sq, seq: Date.now() }).then(null, function () { }); }
    function seal(round, sq, sh) { return act('seal', { round: round, sq: sq, sh: !!sh }); }
    /** 🏳 Leave game (grid.js asked first): the end screen then says "You left" */
    function resign() { return busy(call({ action: 'resign', roomId: st.open })); }
    /** once a second: the clock; past the deadline → claim (the referee settles); the flip's end → the next round's screen */
    function tick() {
        clearInterval(st.tick);
        st.tick = setInterval(function () {
            var g = st.room; if (!g || !g.g) return;
            var G = g.g, t = now(), me = Math.max(0, seatOf(g)), k = K();
            var due = dueAt(G);
            if (g.status === 'playing' && due > 0 && t > due + 500 + 400 * me && Date.now() - st.claimAt > 3000) { st.claimAt = Date.now(); act('claim').then(null, function () { }); }
            var showing = G.phase === 'show' && t < G.showUntil, sig = g.status + G.round + (showing ? 's' : 'p') + (recon() ? 'r' : '');
            if (sig !== st.sig) { st.sig = sig; rr(); return; }
            var l = BGR.live.left(); if (l != null && k) k.tick(l);
        }, 250);
    }
    function share(alt, title, big, button, uri) {
        var card = { type: 'flex', altText: alt, contents: { type: 'bubble', size: 'kilo',
            header: { type: 'box', layout: 'vertical', backgroundColor: '#0f172a', paddingAll: '16px', contents: [{ type: 'text', text: '♟ Blind Grid', color: '#67e8f9', size: 'xs', weight: 'bold' }, { type: 'text', text: title, color: '#ffffff', size: 'lg', weight: 'bold', wrap: true }] },
            body: { type: 'box', layout: 'vertical', contents: [{ type: 'text', text: big, size: 'xxl', weight: 'bold', align: 'center' }, { type: 'text', text: 'Pick squares in secret · the biggest group wins', size: 'xs', color: '#6b7280', align: 'center', wrap: true }] },
            footer: { type: 'box', layout: 'vertical', contents: [{ type: 'button', style: 'primary', color: '#0e7490', height: 'sm', action: { type: 'uri', label: button, uri: uri } }] } } };
        var text = alt + '\n' + uri;
        var viaLine = window.liff && liff.isApiAvailable && liff.isApiAvailable('shareTargetPicker') && (!liff.isLoggedIn || liff.isLoggedIn()) ? Promise.resolve(liff.shareTargetPicker([card])).then(function (x) { return x ? 'sent' : 'closed'; }, function () { return null; }) : Promise.resolve(null);
        return viaLine.then(function (x) {
            if (x === 'sent' || x === 'closed') return x === 'sent';
            if (navigator.share) return navigator.share({ text: text }).then(function () { return true; }, function () { return false; });
            try { return navigator.clipboard.writeText(text).then(function () { st.msg = W('📋 Link copied', '📋 คัดลอกลิงก์แล้ว'); rr(); return true; }, function () { return false; }); } catch (e) { return false; }
        });
    }
    function link(q) { return 'https://liff.line.me/' + (typeof USER_LIFF_ID !== 'undefined' ? USER_LIFF_ID : '') + '?grid=' + q; }

    // 👥 guests + the host's ✕ in the waiting room (docs/features/room-guest-kick.md): a guest plays but writes no game_plays.
    var KICKED = 'The host removed you from this room', KICKED_TH = 'เจ้าของห้องนำคุณออกจากห้องนี้';
    function isGuest() { var g = st.room; return !!(g && g.players && (g.players[st.uid] || {}).guest); }
    function kickBtn(g, u) {
        if (g.status !== 'lobby' || g.creatorAuth !== st.uid || u === st.uid || u === g.creatorAuth) return '';
        var n = esc((g.players[u] || {}).name || '?');
        return '<button type="button" class="ip-kick" data-kick="' + esc(u) + '" aria-label="' + W('Remove ', 'นำออก: ') + n + '"" onclick="GridOnline.kick(&quot;' + esc(u) + '&quot;)" style="flex:none;border:0;background:#fee2e2;color:#b91c1c;border-radius:50%;width:22px;height:22px;padding:0;font-size:11px;font-weight:900;line-height:22px;cursor:pointer">✕</button>';
    }
    function kickedOut() { GridOnline.leave(); st.room = null; st.msg = W(KICKED, KICKED_TH); rr(); }
    function gone(s) { var x = s && s.exists ? s.data() : null; if (!x || !st.uid || (x.authUids || []).indexOf(st.uid) >= 0) return false; kickedOut(); return true; }
    function lost(e) { if (!(st.room && st.room.status === 'lobby' && e && e.code === 'permission-denied')) return false; kickedOut(); return true; }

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
    window.GridOnline = {
        lobbyHtml: lobbyHtml, view: view,
        active: function () { return !!st.open; },
        /** the kit's faces: 0 = me, 1 = the other person in the room */
        face: function (s, sz) { var g = st.room; if (!g) return ''; var p = s === 0 ? g.players[st.uid] : other(g); return pface(p, sz); },
        create: function () { return busy(call({ action: 'create' })).then(function (r) { if (r && r.roomId) GridOnline.open(r.roomId); }); },
        join: function (code) {
            var el = document.getElementById('bgo-code'); code = String(code || (el && el.value) || '').replace(/\D/g, '');
            if (code.length !== 4) { st.msg = W('Enter the 4-digit code', 'ใส่รหัส 4 หลัก'); return rr(); }
            if (!st.uid) { st.pending = code; start(); return; }
            return busy(call({ action: 'join', code: code })).then(function (r) { if (r && r.roomId) GridOnline.open(r.roomId); });
        },
        open: function (id) {
            GridOnline.close(); st.open = id; st.room = null; st.hand = null; st.msg = ''; st.sig = '';
            st.off = navigator.onLine === false; st.fresh = !st.off; st.roomErr = false; st.cache = false; listen(id);
            tick(); rr();
        },
        close: function () { clearTimeout(st.relisten); if (st.unRoom) st.unRoom(); if (st.unHand) st.unHand(); st.unRoom = st.unHand = null; clearInterval(st.tick); st.open = null; if (window.BGR && BGR.live) BGR.live.reset(); },
        leave: function () { GridOnline.close(); var k = K(); if (k) k.lobby(); },
        invite: function () { var g = st.room; if (!g) return; var nm = (g.players[st.uid] || {}).name || 'A friend'; return share('♟ ' + nm + ' invites you to Blind Grid · code ' + g.code, nm + ' invites you', '🔑 ' + g.code, '▸ Join', link(g.code)); },
        startGame: function () { return busy(call({ action: 'start', roomId: st.open })); },
        cancel: function () { return busy(call({ action: 'cancel', roomId: st.open })).then(function (r) { if (r) GridOnline.leave(); }); },
        kick: function (u) { var g = st.room; if (!g || !st.open) return; var n = (g.players[u] || {}).name || 'this player'; if (!window.confirm(W('Remove ' + n + ' from the room?', 'นำ ' + n + ' ออกจากห้อง?'))) return; return busy(call({ action: 'kick', roomId: st.open, target: u })); },
        deepLink: function (v) { v = String(v || ''); if (/^\d{4}$/.test(v)) { if (st.uid) GridOnline.join(v); else { st.pending = v; start(); } } },
        now: now, recon: recon,
        _st: function () { return st; }
    };
})();
