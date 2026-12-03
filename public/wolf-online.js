/* V101.430 🐺 Werewolf with friends (owner 2026-12-02: every game gets 🌐 friends; Werewolf is the last). Drawn inside the Werewolf popup:
   wolf.js calls WWOnline.lobbyHtml() for the 🌐 Friends tab and WWOnline.html() while a room is open. The referee is roomAct with game
   'wolf' (functions/room-wolf.js: the same wolf-rules.js + wolf-ai.js as practice). This file reads rooms/{id} (the seats, who is dead
   and their role, the day's tags, who has voted, the last night and vote, every role at the end) and rooms/{id}/hand/{my login} (my seat,
   my role, my wolf mates and their bites tonight, my 🔮 checks, the bite when I am the 🧪 deciding), and sends create / join / start /
   night / witch / say / ready / next / vote / claim / resign / cancel. Live: 🌙 60 s · 🧪 30 s · ☀️ 90 s · 🗳 45 s; out of time a phone
   asks the room to go on (a missing pick = none, a missing vote = ⏭). The day speaks with the practice's chips (🤨 · 👍 · 🔮), no chat.
   📤 invites in LINE (?wolf=<code>). game_plays: game 'wolf', mode 'live'. English first, Thai + Korean on hover. window.WWOnline.
   V101.431 (owner 2026-12-02): 5–12 seats and the host's 🎲 extras (🏹 💘 😈 🃏 🧱, kept on the phone with the practice's ticks as
   wolfExtras); 💘 the cupid pairs on night 1 (cupid), 🏹 a dead hunter shoots (shoot, 30 s, out of time = none); my hand adds 😈 the
   wolves, 🧱 the other mason, 💘 my lover. */
(function () {
    'use strict';
    var st = { uid: null, list: [], err: '', msg: '', busy: false, open: null, room: null, hand: null, unList: null, unRoom: null, unHand: null, tick: null, pending: null, key: '', tried: false, claiming: false, logged: {}, seats: 7, lv: 2, sel: null, aim: false, heal: false, poison: null, pair: [], extras: null };
    var E = { wolf: '🐺', seer: '🔮', guard: '🛡️', witch: '🧪', villager: '👤', hunter: '🏹', cupid: '💘', minion: '😈', jester: '🃏', mason: '🧱' };
    var RN = { wolf: 'Werewolf', seer: 'Seer', guard: 'Guard', witch: 'Witch', villager: 'Villager', hunter: 'Hunter', cupid: 'Cupid', minion: 'Minion', jester: 'Jester', mason: 'Mason' };
    var RTH = { wolf: 'หมาป่า', seer: 'ผู้หยั่งรู้', guard: 'บอดี้การ์ด', witch: 'แม่มด', villager: 'ชาวบ้าน', hunter: 'นักล่า', cupid: 'คิวปิด', minion: 'สมุนหมาป่า', jester: 'ตัวตลก', mason: 'ช่างก่อ' };
    // V101.431 🎲 the extras the host may tick (wolf-rules.js countsError says what a table size takes)
    var EXTRAS = ['hunter', 'cupid', 'minion', 'jester', 'mason'];
    var WHY = { 'hunter-needs-6': '6+ seats', 'cupid-needs-6': '6+ seats', 'jester-needs-6': '6+ seats', 'minion-needs-7': '7+ seats', 'masons-need-7': '7+ seats', sum: 'no 👤 left to swap' };
    function myExtras() { if (st.extras) return st.extras; var v = []; try { v = JSON.parse(localStorage.getItem('wolfExtras') || '[]'); } catch (e) { v = []; } st.extras = EXTRAS.filter(function (r) { return (v || []).indexOf(r) >= 0; }); return st.extras; }
    function deckOf(n, ex) { var W = window.WolfRules, c = W.defaultCounts(n); EXTRAS.forEach(function (r) { if (ex.indexOf(r) >= 0) c = W.addExtra(c, r); }); return c; }
    /** why extra r cannot join the others at n seats ('' = it can) */
    function blocked(n, ex, r) { var W = window.WolfRules; if (!W) return ''; var alone = W.countsError(deckOf(n, [r]), n); if (alone) return WHY[alone] || alone; var t = ex.filter(function (x) { return x !== r; }).concat([r]), c = deckOf(n, t); if (c[r] === (deckOf(n, ex.filter(function (x) { return x !== r; }))[r] || 0)) return WHY.sum; var e = W.countsError(c, n); return e ? (WHY[e] || e) : ''; }
    var LV = [[1, '🌆', 'Easy'], [2, '🌙', 'Medium'], [3, '🌕', 'Hard']];
    function K() { return (window.WW && WW._net) || {}; }
    function rr() { if (K().render) K().render(); }
    function cue(k) { if (K().cue) K().cue(k); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function call(data) { return Promise.resolve(window.ensureAuthLink && ensureAuthLink()).then(function () { return firebase.functions().httpsCallable('roomAct')(Object.assign({ game: 'wolf' }, data)); }).then(function (r) { return r.data || {}; }); }
    function msg(e) {
        var c = e && e.details && e.details.code;
        return { 'no-room': 'No open room with that code', kicked: 'The host removed you from this room', full: 'Room full (12)', 'bad-extras': 'That extra does not fit this table', started: 'Already started', few: 'Needs 2 players', early: 'There is still time', 'bad-pick': 'You cannot pick that one', done: 'Already chosen', 'not-now': 'Too late for that', 'not-host': 'Only the host does that', 'not-playing': 'The game is over', left: 'You left this game', dead: 'You are out', 'bad-seats': '5–12 seats', 'no-power': 'Nothing to do tonight' }[c]
            || (e && e.code === 'permission-denied' ? 'Open the app in LINE first' : 'Failed · try again');
    }
    function pface(p, sz) {
        sz = sz || 26;
        if (p && p.px && window.PixelAvatar && PixelAvatar.ok(p.px)) return PixelAvatar.face(p.px, sz, '');
        if (p && p.pic) return '<img style="width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;object-fit:cover" src="' + esc(p.pic) + '" alt="" referrerpolicy="no-referrer">';
        return p && p.bot ? '🤖' : esc(((p && p.name) || '?').slice(0, 1));
    }
    function css() {
        if (document.getElementById('wwo-css')) return;
        var s = document.createElement('style'); s.id = 'wwo-css';
        s.textContent = '#wolfModal .wwo-room{display:flex;align-items:center;gap:8px;border:1px solid #e2e8f0;border-radius:14px;padding:8px 10px;background:#fff;text-align:left;width:100%;font-weight:800;font-size:.9em;min-height:48px;margin-top:6px}'
            + '#wolfModal .wwo-room>span{min-width:0;flex:1}#wolfModal .wwo-room small{display:block;font-weight:600;color:#64748b;font-size:.8em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#wolfModal .wwo-room .go{color:#7c3aed;white-space:nowrap}'
            + '#wolfModal .wwo-code{display:flex;gap:6px;justify-content:center;margin:6px 0}#wolfModal .wwo-code span{width:44px;height:52px;border-radius:12px;background:#1e1b4b;color:#e0e7ff;font-size:28px;font-weight:900;display:flex;align-items:center;justify-content:center}'
            + '#wolfModal .wwo-join{display:flex;gap:6px;margin-top:8px}#wolfModal .wwo-join input{flex:1;min-width:0;font-size:16px;font-weight:900;text-align:center;letter-spacing:4px;border:1px solid #cbd5e1;border-radius:12px;padding:8px}#wolfModal .wwo-join input::placeholder{letter-spacing:normal}'
            + '#wolfModal .wwo-who{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:6px 0}#wolfModal .wwo-who>div{display:flex;flex-direction:column;align-items:center;font-size:.72em;font-weight:800;max-width:60px}#wolfModal .wwo-who .fr{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#f1f5f9;font-size:18px}'
            + '#wolfModal .wwo-err{color:#dc2626;font-weight:800;text-align:center;font-size:.85em;margin:6px 0}#wolfModal .wwo-sec{font-variant-numeric:tabular-nums}#wolfModal .wwo-sec.low{color:#dc2626}'
            + '#wolfModal .wwo-cap{margin:6px 0 2px;padding:6px 10px;border-radius:10px;background:rgba(250,204,21,.15);color:#facc15;font-weight:800;font-size:13px;text-align:center}'   // V101.438 ⏱
            + '#wolfModal .ww-seat .vk{position:absolute;top:2px;left:4px;font-size:11px}#wolfModal .wwo-end .r{display:flex;justify-content:space-between;gap:6px;padding:6px 8px;border-radius:10px;background:#f8fafc;margin:4px 0;font-size:.9em}#wolfModal .wwo-end .r.w{background:#dcfce7}#wolfModal .wwo-end .r.me{outline:2px solid #7c3aed}'
            + '#wolfModal .wwo-pick{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin:6px 0}#wolfModal .wwo-pick button{min-width:44px;min-height:40px;border-radius:12px;border:1px solid #cbd5e1;background:#fff;font-weight:800}#wolfModal .wwo-pick button.on{background:#ede9fe;border-color:#7c3aed;color:#5b21b6}#wolfModal .wwo-pick button:disabled{opacity:.45}#wolfModal .wwo-pick button small{display:block;font-size:.65em;font-weight:700;color:#64748b}';
        document.head.appendChild(s);
    }
    var RETRY_MS = 5000;
    function listed() { var el = document.getElementById('wwo-code'); return !!el && el.getClientRects().length > 0; }
    function failed(m) { st.err = m; st.tried = false; st.failAt = Date.now(); rr(); clearTimeout(st.again); st.again = setTimeout(function () { if (listed()) start(); }, RETRY_MS + 20); }
    function start() {
        if (st.unList || st.tried || Date.now() - (st.failAt || 0) < RETRY_MS) return;
        st.tried = true;
        Promise.resolve(typeof ensureFirebaseAuthReady === 'function' ? ensureFirebaseAuthReady(10000) : null).then(function () {
            var u = window.firebase && firebase.auth && firebase.auth().currentUser; st.uid = u && u.uid;
            if (!st.uid || typeof db === 'undefined') return failed('Open in LINE to play with friends');
            st.err = ''; st.unList = db.collection('rooms').where('authUids', 'array-contains', st.uid).onSnapshot(function (s) {
                st.list = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }).filter(function (x) { return x.game === 'wolf'; });
                if (st.pending) { var c = st.pending; st.pending = null; WWOnline.join(c); }
                rr();
            }, function () { st.err = 'Could not load rooms'; rr(); });
            rr();
        }).catch(function () { failed('Open in LINE to play with friends'); });
    }
    function busy(p) { st.busy = true; st.msg = ''; rr(); return p.then(function (x) { st.busy = false; rr(); return x; }, function (e) { st.busy = false; st.msg = msg(e); rr(); return null; }); }
    function note() { return st.msg ? '<div class="' + (/^📋/.test(st.msg) ? 'ww-note' : 'wwo-err') + '" id="wwo-msg">' + esc(st.msg) + '</div>' : ''; }
    function seatOf(g, u) { return (g.order || []).indexOf(u); }
    function left() { var g = st.room; return g && g.turnDeadline ? Math.max(0, Math.ceil((g.turnDeadline - Date.now()) / 1000)) : 0; }
    function clock() { var l = left(); return '<span class="ww-pill wwo-sec' + (l <= 10 ? ' low' : '') + '" id="wwo-sec">⏱ ' + l + '</span>'; }
    function top(title, pills) {
        var on = WWOnline.playing();
        var snd = window.WW && WW._snd ? WW._snd() : '';   // V101.447 🔊 / 🔇 in the room too: the game's one switch for the cues and the music
        return '<div class="ww-top"><h3>' + title + '</h3>' + (pills || '') + snd + (on ? '<button type="button" class="ww-x" id="wwo-resign"' + (snd ? ' style="margin-left:6px"' : '') + ' onclick="WWOnline.resign()" title="Leave the game · a 🤖 takes your seat" aria-label="Leave the game">🏳</button>' : '')
            + '<button type="button" class="ww-x" style="margin-left:6px" onclick="WWOnline.leave()" aria-label="Back to the rooms">✕</button></div>';
    }

    /** the rooms list + ＋ New room + join by code (inside the Werewolf lobby, under 🌐 Friends) */
    function lobbyHtml() {
        css(); start();
        var h = st.err ? '<div class="wwo-err">' + esc(st.err) + '</div>' : '';
        h += note();
        st.list.filter(function (x) { return x.status === 'playing' || x.status === 'lobby'; }).sort(function (a, b) { return b.updatedAt - a.updatedAt; }).forEach(function (x) {
            h += '<button type="button" class="wwo-room" data-room="' + x.id + '" onclick="WWOnline.open(\'' + x.id + '\')"><span>🐺 ' + (x.status === 'lobby' ? '🔑 ' + x.code : '👥 ' + x.order.length) + '<small>' + x.order.map(function (u) { return u === st.uid ? 'You' : esc((x.players[u] || {}).name || '?'); }).join(' · ') + '</small></span>'
                + (x.status === 'lobby' ? '<span class="go" style="color:#94a3b8">Waiting…</span>' : '<b class="go">▶ Day ' + ((x.g && x.g.day) || 1) + '</b>') + '</button>';
        });
        return h + '<div class="ww-note" id="wwo-key" title="5–12 ที่นั่ง · เพื่อน 2 คนขึ้นไป · ที่ว่างเติม 🤖 · 🎲 บทเสริมได้ · คืน 60 วิ · กลางวัน 90 วิ · โหวต 45 วิ&#10;5–12석 · 친구 2명 이상 · 빈자리는 🤖 · 🎲 추가 역할 · 밤 60초 · 낮 90초 · 투표 45초">👥 5–12 seats · 🤖 fill the rest · 🎲 extras · 🌙 60 s · ☀️ 90 s · 🗳 45 s</div>'
            + '<button type="button" class="ww-primary" id="wwo-new" onclick="WWOnline.create()"' + (st.busy ? ' disabled' : '') + '>＋ New room · ⚡ live</button>'
            + '<div class="wwo-join"><input id="wwo-code" inputmode="numeric" maxlength="4" placeholder="Room code" aria-label="Room code"><button type="button" class="ww-chip" id="wwo-join" onclick="WWOnline.join()">Join</button></div>';
    }
    /** the waiting room: the code, who is in, the table size and the bots' level, ▸ Start for the host */
    function roomHtml(g) {
        var host = g.creatorAuth === st.uid, n = g.order.length, min = Math.max(5, n);
        st.seats = Math.max(min, Math.min(12, st.seats));
        var ex = myExtras().filter(function (r) { return !blocked(st.seats, myExtras(), r); });
        var pick = host ? '<div class="ww-mini" style="text-align:center">👥 Seats · 🤖 ' + (st.seats - n) + '</div><div class="wwo-pick" id="wwo-seats">' + [5, 6, 7, 8, 9, 10, 11, 12].filter(function (k) { return k >= min; }).map(function (k) { return '<button type="button" id="wwo-s' + k + '" class="' + (st.seats === k ? 'on' : '') + '" aria-pressed="' + (st.seats === k) + '" onclick="WWOnline.set(\'seats\',' + k + ')">' + k + '</button>'; }).join('') + '</div>'
            + '<div class="ww-mini" style="text-align:center" title="บทเสริม · แทน 👤 ชาวบ้าน&#10;추가 역할 · 👤 대신">🎲 Extras · swap a 👤</div><div class="wwo-pick" id="wwo-extras">' + EXTRAS.map(function (r) {
                var why = blocked(st.seats, ex, r), on = ex.indexOf(r) >= 0;
                return '<button type="button" id="wwo-x-' + r + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '"' + (why && !on ? ' disabled' : '') + ' title="' + RN[r] + ' · ' + RTH[r] + (why ? ' · ' + why : '') + '" onclick="WWOnline.extra(\'' + r + '\')">' + E[r] + '<small>' + (why && !on ? why : RN[r]) + '</small></button>';
            }).join('') + '</div>'
            + (st.seats > n ? '<div class="wwo-pick" id="wwo-lv">' + LV.map(function (x) { return '<button type="button" id="wwo-lv' + x[0] + '" class="' + (st.lv === x[0] ? 'on' : '') + '" aria-pressed="' + (st.lv === x[0]) + '" onclick="WWOnline.set(\'lv\',' + x[0] + ')">' + x[1] + ' ' + x[2] + '</button>'; }).join('') + '</div>' : '') : '';
        return '<div class="ww">' + top('🐺 Room', host ? '<button type="button" class="ww-pill acc" id="wwo-invite" onclick="WWOnline.invite()">📤 Invite</button>' : '')
            + '<div class="wwo-code" id="wwo-roomcode">' + g.code.split('').map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>'
            + '<div class="wwo-who" id="wwo-who">' + g.order.map(function (u) { return '<div><span class="fr">' + pface(g.players[u], 32) + '</span>' + (u === st.uid ? 'You' : esc((g.players[u] || {}).name || '?')) + '<small>' + (u === g.creatorAuth ? 'host' : '✓') + gtag(g, u) + '</small>' + kickBtn(g, u) + '</div>'; }).join('') + '</div>'
            + pick + note()
            + (host ? '<button type="button" class="ww-primary" id="wwo-start" onclick="WWOnline.startGame()"' + (n < 2 || st.busy ? ' disabled' : '') + '>▸ Start · ' + (n < 2 ? 'needs 2' : st.seats + ' seats') + '</button>'
                + '<button type="button" class="ww-chip" style="display:block;margin:8px auto 0" onclick="WWOnline.cancel()">✕ Close room</button>' : '<div class="ww-note" id="wwo-wait">⏳ Waiting for the host</div>') + '</div>';
    }
    function closedHtml(text) { return '<div class="ww">' + top('🐺 Room') + '<div class="ww-note" id="wwo-closed">' + text + '</div><button type="button" class="ww-primary" id="wwo-rooms" onclick="WWOnline.leave()">⬅ Rooms</button></div>'; }

    function nm(g, s) { var u = g.order[s]; return u === st.uid ? 'You' : esc((g.players[u] || {}).name || '?'); }
    /** the table: a seat per player — number, face, name; the dead with their role; the day's tag, ✓ voted, what only I know */
    function seatsHtml(g, opts) {
        var G = g.g, me = seatOf(g, st.uid), h = st.hand || {}, out = '<div class="ww-seats" id="wwo-table">';
        G.players.forEach(function (p, s) {
            var dead = !p.alive, can = !dead && opts.can && opts.can(s), on = opts.on === s;
            var mk = '';
            if (!dead && s !== me && h.role === 'wolf' && (h.mates || []).indexOf(s) >= 0) mk = '🐺';
            else if (!dead && h.role === 'minion' && (h.wolves || []).indexOf(s) >= 0) mk = '🐺';   // 😈 knows the wolves
            else if (!dead && s !== me && h.role === 'mason' && (h.mates || []).indexOf(s) >= 0) mk = '🧱';
            else if (!dead && h.checks && (s in h.checks)) mk = h.checks[s] ? '🐺' : '👤';
            if (!dead && s !== me && h.lover === s) mk = (mk || '') + '💘';
            if (!dead && st.pair.indexOf(s) >= 0) mk = '💘';
            var tag = '', t = (G.tags || {})[s];
            if (dead) tag = '<span class="tag' + (p.role === 'wolf' ? ' r' : '') + '">' + E[p.role] + ' ' + (RN[p.role] || p.role) + '</span>';
            else if (opts.tags && t && t.k !== 'quiet') tag = t.k === 'sus' ? '<span class="tag r">🤨 ' + nm(g, num(t.t)) + '</span>' : t.k === 'trust' ? '<span class="tag g">👍 ' + nm(g, num(t.t)) + '</span>' : t.k === 'claim' ? '<span class="tag v">🔮 ' + nm(g, num(t.t)) + ' ' + (t.wolf ? '🐺' : '👤') + '</span>' : '';
            var extra = opts.extra ? opts.extra(s) : '';
            out += '<button type="button" class="ww-seat' + (s === me ? ' me' : '') + (dead ? ' dead' : '') + (can ? ' pick' : '') + (on ? ' on' : '') + '" data-seat="' + s + '"' + (can ? ' onclick="WWOnline.tap(' + s + ')"' : ' disabled') + '>'
                + '<span class="n">' + (s + 1) + '</span>' + (mk ? '<span class="mk">' + mk + '</span>' : '') + (opts.voted && G.voted && G.voted[s] ? '<span class="vk">✓</span>' : '')
                + '<span class="f">' + (dead ? '💀' : pface(g.players[g.order[s]], 26)) + '</span>' + nm(g, s) + tag + extra + '</button>';
        });
        return out + '</div>';
    }
    function num(id) { return typeof id === 'number' ? id : +String(id).replace(/^s/, ''); }
    function lastNight(g) { var G = g.g, d = G.lastNight; return d == null ? '' : d.length ? '🌙 ' + d.map(function (s) { return '💀 ' + nm(g, s) + ' ' + E[G.players[s].role]; }).join(' · ') : '🌙 A quiet night · nobody died'; }
    /** V101.438: the seats a 🤖 took over this round or the last (2 missed phases in a row) */
    function idleLines(g) {
        var G = g.g;
        return (G.idled || []).filter(function (x) { return x.day >= G.day - 1; }).map(function (x) {
            return '<span class="wwo-idle" title="' + nm(g, x.s) + ' ไม่ได้กด 2 รอบติด · บอทเล่นแทน&#10;' + nm(g, x.s) + ' 2번 연속 미응답 · 봇이 대신합니다">🤖 ' + nm(g, x.s) + ' went idle — a bot plays for them</span>';
        });
    }
    function lastShot(g) { var x = g.g.lastShot; return !x ? '' : x.t != null ? '🏹 ' + nm(g, x.by) + ' shot ' + nm(g, x.t) + ' ' + E[g.g.players[x.t].role] : '🏹 ' + nm(g, x.by) + ' did not shoot'; }
    function lastVote(g) { var v = g.g.lastVote; return !v ? '' : v.out != null ? '🗳 ' + nm(g, v.out) + ' voted out ' + E[g.g.players[v.out].role] : '🗳 A tie · nobody left'; }
    function rolePill() { var h = st.hand; if (!h || !h.role) return ''; return '<span class="ww-pill acc" id="wwo-role" title="' + (RN[h.role] || h.role) + ' · ' + (RTH[h.role] || '') + '" aria-label="My role: ' + (RN[h.role] || h.role) + '">' + E[h.role] + (h.alive ? '' : '💀') + '</span>'; }

    function nightHtml(g) {
        var G = g.g, h = st.hand || {}, r = h.role, alive = h.alive, me = seatOf(g, st.uid), ask = '😴 Eyes closed…', can = null, on = st.sel, btn = '', extra = null, lines = [];
        if (G.lastVote && G.day > 1) lines.push(lastVote(g));
        if (G.lastShot && G.lastShot.day === G.day - 1) lines.push(lastShot(g));
        idleLines(g).forEach(function (x) { lines.push(x); });
        if (r === 'cupid' && h.pair) lines.push('💘 ' + nm(g, h.pair[0]) + ' + ' + nm(g, h.pair[1]));
        if (!alive) ask = '💀 Watching';
        else if (r === 'cupid' && h.cupid && !h.done) {   // 💘 night 1: two lovers (myself allowed)
            ask = '💘 Pick two lovers'; can = function () { return true; }; on = null;
            btn = st.pair.length === 2 ? '💘 Pair ' + nm(g, st.pair[0]) + ' + ' + nm(g, st.pair[1]) : '';
        } else if (r === 'wolf' && !h.done) {
            ask = '🐺 Who do we bite?'; can = function (s) { return s !== me && (h.mates || []).indexOf(s) < 0; };
            var want = {}; Object.keys(h.bites || {}).forEach(function (w) { (want[h.bites[w]] = want[h.bites[w]] || []).push(+w); });
            extra = function (s) { return want[s] ? '<span class="ww-want">🐺 ' + want[s].map(function (w) { return nm(g, w); }).join(' · ') + '</span>' : ''; };
            btn = st.sel != null ? '🐺 Bite ' + nm(g, st.sel) : '';
        } else if (r === 'seer' && !h.done) {
            ask = '🔮 Who do you check?'; can = function (s) { return s !== me && !(h.checks && s in h.checks); }; btn = st.sel != null ? '🔮 Check ' + nm(g, st.sel) : '';
        } else if (r === 'guard' && !h.done) {
            ask = '🛡️ Who do you guard?'; can = function (s) { return s !== h.lastGuard; }; btn = st.sel != null ? '🛡️ Guard ' + nm(g, st.sel) : '';
            if (h.lastGuard != null) lines.push('Last night you guarded ' + nm(g, h.lastGuard) + ' · pick someone else');
        } else if (r === 'seer' && h.seen) { ask = '🔮 ' + nm(g, h.seen.t) + ' = ' + (h.seen.wolf ? '🐺 a wolf' : '👤 not a wolf'); on = h.seen.t; }
        else if (h.done && (r === 'wolf' || r === 'guard')) ask = '✓ Chosen · waiting for the night to end';
        if (r === 'wolf' && h.bites) { var mine = h.bites[me]; if (mine != null) on = mine; }
        var hd = '<div class="ww">' + top('🌙 Night ' + G.day, rolePill() + clock()) + '<div class="ww-note" id="wwo-ask" style="font-weight:800;text-align:center">' + ask + '</div>' + seatsHtml(g, { can: can, on: on, extra: extra });
        if (lines.length) hd += '<div class="ww-note" id="wwo-night-note">' + lines.join('<br>') + '</div>';
        hd += note();
        if (can) hd += '<button type="button" class="ww-primary" id="wwo-night-go" onclick="WWOnline.night()"' + (btn && !st.busy ? '' : ' disabled') + '>' + (btn || ({ wolf: '🐺 Tap who to bite', seer: '🔮 Tap who to check', guard: '🛡️ Tap who to guard', cupid: '💘 Tap two seats' }[r])) + '</button>';
        return hd + '</div>';
    }
    function witchHtml(g) {
        var G = g.g, h = st.hand || {}, me = seatOf(g, st.uid), mine = h.role === 'witch' && h.alive && !h.done, pot = h.potions || {};
        if (!mine) return '<div class="ww">' + top('🌙 Night ' + G.day, rolePill() + clock()) + '<div class="ww-note" id="wwo-ask" style="font-weight:800;text-align:center">🧪 The witch is deciding…</div>' + seatsHtml(g, {}) + '</div>';
        var hd = '<div class="ww">' + top('🌙 Night ' + G.day, rolePill() + clock()) + '<div class="ww-note" id="wwo-ask" style="font-weight:800;text-align:center">🧪 Use a potion?</div>'
            + seatsHtml(g, { can: st.aim ? function (s) { return s !== me; } : null, on: st.poison })
            + '<div class="ww-note" id="wwo-bite">' + (h.bite != null ? '🐺 Tonight they bite ' + nm(g, h.bite) : '🐺 Nobody is bitten tonight') + '</div><div class="ww-row">';
        if (pot.heal && h.bite != null) hd += '<button type="button" class="ww-chip' + (st.heal ? ' on' : '') + '" id="wwo-heal" onclick="WWOnline.heal()">💊 Save ' + nm(g, h.bite) + '</button>';
        if (pot.poison) hd += '<button type="button" class="ww-chip' + (st.aim ? ' on' : '') + '" id="wwo-poison" onclick="WWOnline.aim()">☠️ Poison' + (st.poison != null ? ' ' + nm(g, st.poison) : '') + '</button>';
        return hd + '</div>' + note() + '<button type="button" class="ww-primary" id="wwo-witch-go" onclick="WWOnline.witch()"' + (st.busy ? ' disabled' : '') + '>' + (st.heal || st.poison != null ? '🧪 Done' : '⏭ No potion') + '</button></div>';
    }
    function dayHtml(g) {
        var G = g.g, h = st.hand || {}, me = seatOf(g, st.uid), alive = h.alive, host = g.creatorAuth === st.uid, lines = [], ready = (G.ready || {})[me];
        var ln = lastNight(g); if (ln) lines.push(ln);
        if (G.lastShot && G.lastShot.day === G.day) lines.push(lastShot(g));
        idleLines(g).forEach(function (x) { lines.push(x); });
        if (h.lover != null) lines.push('💘 Your lover: ' + nm(g, h.lover) + ' · if one dies, so does the other');
        if (h.role === 'minion') lines.push('😈 The wolves: ' + (h.wolves || []).map(function (s) { return nm(g, s); }).join(' · ') + ' · they do not know you');
        if (h.role === 'mason' && (h.mates || []).length) lines.push('🧱 The other mason: ' + h.mates.map(function (s) { return nm(g, s); }).join(' · '));
        if (h.checks && Object.keys(h.checks).length) lines.push('🔮 ' + Object.keys(h.checks).map(function (s) { return nm(g, +s) + ' ' + (h.checks[s] ? '🐺' : '👤'); }).join(' · '));
        var hd = '<div class="ww">' + top('☀️ Day ' + G.day, rolePill() + clock()) + seatsHtml(g, { can: alive ? function (s) { return s !== me; } : null, on: st.sel, tags: true });
        hd += '<div class="ww-note" id="wwo-day-note">' + lines.join('<br>') + (alive && st.sel == null ? (lines.length ? '<br>' : '') + 'Tap a seat, then say something' : '') + '</div>';
        if (alive && st.sel != null) {
            var n = nm(g, st.sel);
            hd += '<div class="ww-say" id="wwo-say"><button type="button" class="ww-chip" onclick="WWOnline.say(\'sus\')" title="สงสัย">🤨 Suspect ' + n + '</button><button type="button" class="ww-chip" onclick="WWOnline.say(\'trust\')" title="เชื่อ">👍 Trust ' + n + '</button>'
                + '<button type="button" class="ww-chip" onclick="WWOnline.say(\'claim\',true)" title="อ้างว่าส่องแล้วเป็นหมาป่า">🔮 ' + n + ' is 🐺</button><button type="button" class="ww-chip" onclick="WWOnline.say(\'claim\',false)" title="อ้างว่าส่องแล้วไม่ใช่หมาป่า">🔮 ' + n + ' is 👤</button></div>';
        }
        hd += note();
        if (alive) hd += '<button type="button" class="ww-primary" id="wwo-ready" onclick="WWOnline.ready()"' + (ready || st.busy ? ' disabled' : '') + '>' + (ready ? '✓ Ready · waiting for the others' : '🗳 Ready to vote') + '</button>';
        if (host) hd += '<button type="button" class="ww-chip" id="wwo-next" style="display:block;margin:8px auto 0" onclick="WWOnline.next()">⏭ Vote now (host)</button>';
        return hd + '</div>';
    }
    function shotHtml(g) {   // 🏹 V101.431: the dead hunter takes one living player along (30 s, out of time = none)
        var G = g.g, h = st.hand || {}, mine = !!h.shoot;
        var hd = '<div class="ww wolf">' + top('🏹 The hunter', rolePill() + clock()) + '<div class="ww-note" id="wwo-ask" style="font-weight:800;text-align:center">' + (mine ? '🏹 You died · shoot someone?' : '🏹 ' + nm(g, G.shooter) + ' is aiming…') + '</div>'
            + seatsHtml(g, { can: mine ? function (s) { return G.players[s].alive; } : null, on: st.sel, tags: true });
        hd += note();
        if (mine) hd += '<div class="ww-row"><button type="button" class="ww-chip" id="wwo-noshot" onclick="WWOnline.shoot(true)">⏭ No shot</button></div>'
            + '<button type="button" class="ww-primary" id="wwo-shoot" onclick="WWOnline.shoot()"' + (st.sel == null || st.busy ? ' disabled' : '') + '>' + (st.sel != null ? '🏹 Shoot ' + nm(g, st.sel) : '🏹 Tap who to shoot') + '</button>';
        return hd + '</div>';
    }
    function voteHtml(g) {
        var G = g.g, h = st.hand || {}, me = seatOf(g, st.uid), alive = h.alive, done = (G.voted || {})[me];
        var hd = '<div class="ww wolf">' + top('🗳 Day ' + G.day, rolePill() + clock()) + seatsHtml(g, { can: alive && !done ? function (s) { return s !== me; } : null, on: st.sel, tags: true, voted: true });
        hd += '<div class="ww-row">' + (alive && !done ? '<button type="button" class="ww-chip' + (st.sel === 'skip' ? ' on' : '') + '" id="wwo-skip" onclick="WWOnline.tap(\'skip\')">⏭ Skip</button>' : '') + '<span class="ww-note">A tie = nobody leaves · votes show when counted</span></div>' + note();
        if (alive) hd += '<button type="button" class="ww-primary" id="wwo-vote" onclick="WWOnline.vote()"' + (done || st.sel == null || st.busy ? ' disabled' : '') + '>' + (done ? '✓ Voted · waiting for the others' : st.sel === 'skip' ? '⏭ Skip' : st.sel != null ? '🗳 Vote ' + nm(g, st.sel) : '🗳 Tap who to vote out') + '</button>';
        return hd + '</div>';
    }
    function endHtml(g) {
        var G = g.g, me = seatOf(g, st.uid), wins = G.wins || [], won = wins.indexOf(me) >= 0;
        var hd = '<div class="ww">' + top(G.winner === 'wolf' ? '🐺 The wolves win' : G.winner === 'jester' ? '🃏 The jester wins' : G.winner === 'lovers' ? '💘 The lovers win' : '🏆 The village wins', '<span class="ww-pill ' + (won ? 'win' : 'lose') + '" id="wwo-mine">' + (won ? '🎉 You win' : '😵 You lose') + '</span>') + (G.capped ? '<div class="wwo-cap" id="wwo-cap" title="ครบ 12 รอบ · ตัดสินจากคนที่เหลือ&#10;12라운드 제한 · 남은 사람으로 판정">⏱ Round limit — decided by who is left</div>' : '') + '<div class="wwo-end" id="wwo-res">';
        var order = G.players.map(function (p, s) { return s; }).sort(function (a, b) { return (wins.indexOf(b) >= 0) - (wins.indexOf(a) >= 0) || a - b; });
        order.forEach(function (s) {
            var p = G.players[s], d = (G.deaths || []).filter(function (x) { return x.s === s; })[0];
            hd += '<div class="r' + (wins.indexOf(s) >= 0 ? ' w' : '') + (s === me ? ' me' : '') + '"><b>' + E[p.role] + ' ' + nm(g, s) + '</b><span>' + (d ? (d.how === 'vote' ? '💀 voted out day ' + d.day : d.how === 'shot' ? '🏹 shot day ' + d.day : '💀 died night ' + d.day) : '✅ alive') + (G.lovers && G.lovers.indexOf(s) >= 0 ? ' · 💘' : '') + '</span></div>';
        });
        return hd + '</div>' + (window.GameTop ? GameTop.endBoard('wolf') : '') + '<button type="button" class="ww-primary" id="wwo-rooms" onclick="WWOnline.leave()">⬅ Rooms</button></div>';
    }

    /** what wolf.js draws while a room is open */
    function html() {
        css();
        var g = st.room;
        if (!g) return '<div class="ww">' + top('🐺 Room') + '<div class="ww-note">Loading…</div></div>';
        if (g.status === 'lobby') return roomHtml(g);
        var G = g.g, me = seatOf(g, st.uid);
        if (!G || me < 0) return closedHtml('This room is closed');
        if (g.status === 'done' && G.phase !== 'end') return closedHtml('Everyone left · the game is over');
        if (!st.hand || st.hand.seat !== me) return '<div class="ww">' + top('🐺 Room') + '<div class="ww-note">Loading…</div></div>';
        if (window.GameLog && !isGuest() && !(g.players[st.uid] || {}).left && !st.logged[st.open]) {
            var done = G.phase === 'end';
            try { GameLog.see('wolf', { id: st.open, n: done ? G.day : G.day - 1, done: done, mode: 'live', win: done ? ((G.wins || []).indexOf(me) >= 0 ? 'w' : 'l') : null, score: done ? 'D' + G.day : '' }); } catch (e) { }
            if (done) st.logged[st.open] = 1;
        }
        return G.phase === 'night' ? nightHtml(g) : G.phase === 'witch' ? witchHtml(g) : G.phase === 'day' ? dayHtml(g) : G.phase === 'vote' ? voteHtml(g) : G.phase === 'shot' ? shotHtml(g) : endHtml(g);
    }
    /** twice a second: the clock; when it runs out a phone asks the room to go on (the host first, the others a little later) */
    function tick() {
        clearInterval(st.tick);
        st.tick = setInterval(function () {
            var g = st.room; if (!g || g.status !== 'playing' || !g.g || !g.turnDeadline) return;
            var l = left(), e = document.getElementById('wwo-sec');
            if (e) { e.textContent = '⏱ ' + l; e.classList.toggle('low', l <= 10); }
            var over = Date.now() - g.turnDeadline, me = seatOf(g, st.uid);
            if (over < 0 || st.busy) return;
            if (over > 600 + 600 * Math.max(0, me) && !st.claiming) { st.claiming = true; call({ action: 'claim', roomId: st.open }).then(function () { st.claiming = false; }, function () { st.claiming = false; }); }
        }, 500);
    }
    function share(alt, title, big, button, uri) {
        var card = { type: 'flex', altText: alt, contents: { type: 'bubble', size: 'kilo',
            header: { type: 'box', layout: 'vertical', backgroundColor: '#1e1b4b', paddingAll: '16px', contents: [{ type: 'text', text: '🐺 Werewolf', color: '#c4b5fd', size: 'xs', weight: 'bold' }, { type: 'text', text: title, color: '#ffffff', size: 'lg', weight: 'bold', wrap: true }] },
            body: { type: 'box', layout: 'vertical', contents: [{ type: 'text', text: big, size: 'xxl', weight: 'bold', align: 'center' }, { type: 'text', text: 'Hidden roles · find the wolves before they find you', size: 'xs', color: '#6b7280', align: 'center', wrap: true }] },
            footer: { type: 'box', layout: 'vertical', contents: [{ type: 'button', style: 'primary', color: '#6d28d9', height: 'sm', action: { type: 'uri', label: button, uri: uri } }] } } };
        var text = alt + '\n' + uri;
        var viaLine = window.liff && liff.isApiAvailable && liff.isApiAvailable('shareTargetPicker') && (!liff.isLoggedIn || liff.isLoggedIn()) ? Promise.resolve(liff.shareTargetPicker([card])).then(function (x) { return x ? 'sent' : 'closed'; }, function () { return null; }) : Promise.resolve(null);
        return viaLine.then(function (x) {
            if (x === 'sent' || x === 'closed') return x === 'sent';
            if (navigator.share) return navigator.share({ text: text }).then(function () { return true; }, function () { return false; });
            try { return navigator.clipboard.writeText(text).then(function () { st.msg = '📋 Link copied'; rr(); return true; }, function () { return false; }); } catch (e) { return false; }
        });
    }
    function link(q) { return 'https://liff.line.me/' + (typeof USER_LIFF_ID !== 'undefined' ? USER_LIFF_ID : '') + '?wolf=' + q; }
    function fresh() { st.sel = null; st.aim = false; st.heal = false; st.poison = null; st.pair = []; }

    // 👥 guests + the host's ✕ in the waiting room (docs/features/room-guest-kick.md). A guest (LINE, not registered in the app) plays
    // but writes no game_plays (no 🏆 Top 5). The host removes a player before the start; the removed phone goes back to the rooms.
    var KICKED = 'The host removed you from this room';
    function isGuest() { var g = st.room; return !!(g && g.players && (g.players[st.uid] || {}).guest); }
    function gtag(g, u) { return (g.players[u] || {}).guest ? ' · guest' : ''; }
    function kickBtn(g, u) {
        if (g.status !== 'lobby' || g.creatorAuth !== st.uid || u === st.uid || u === g.creatorAuth) return '';
        var n = esc((g.players[u] || {}).name || '?');
        return '<button type="button" class="ip-kick" data-kick="' + esc(u) + '" aria-label="Remove ' + n + '" title="Remove ' + n + '" onclick="WWOnline.kick(&quot;' + esc(u) + '&quot;)" style="flex:none;border:0;background:#fee2e2;color:#b91c1c;border-radius:50%;width:20px;height:20px;padding:0;font-size:11px;font-weight:900;line-height:20px;cursor:pointer">✕</button>';
    }
    /** removed by the host: the room no longer lists me, or can no longer be read → back to the rooms with the message */
    function kickedOut() { WWOnline.leave(); st.room = null; st.msg = KICKED; rr(); }
    function gone(s) { var x = s && s.exists ? s.data() : null; if (!x || !st.uid || (x.authUids || []).indexOf(st.uid) >= 0) return false; kickedOut(); return true; }
    function lost(e) { if (!(st.room && st.room.status === 'lobby' && e && e.code === 'permission-denied')) return false; kickedOut(); return true; }

    window.WWOnline = {
        lobbyHtml: lobbyHtml, html: html,
        active: function () { return !!st.open; },
        isNight: function () { var g = st.room; return !!(g && g.g && g.status === 'playing' && (g.g.phase === 'night' || g.g.phase === 'witch')); },
        playing: function () { var g = st.room; return !!(g && g.status === 'playing' && g.players[st.uid] && !g.players[st.uid].left); },
        set: function (k, v) { if (k === 'seats' && v >= 5 && v <= 12) st.seats = v; if (k === 'lv' && v >= 1 && v <= 3) st.lv = v; rr(); },
        create: function () { return busy(call({ action: 'create' })).then(function (r) { if (r && r.roomId) WWOnline.open(r.roomId); }); },
        join: function (code) {
            var el = document.getElementById('wwo-code'); code = String(code || (el && el.value) || '').replace(/\D/g, '');
            if (code.length !== 4) { st.msg = 'Enter the 4-digit code'; return rr(); }
            if (!st.uid) { st.pending = code; start(); return; }
            return busy(call({ action: 'join', code: code })).then(function (r) { if (r && r.roomId) WWOnline.open(r.roomId); });
        },
        open: function (id) {
            WWOnline.close(); st.open = id; st.room = null; st.hand = null; st.msg = ''; st.key = ''; fresh();
            st.unRoom = db.collection('rooms').doc(id).onSnapshot(function (s) { if (gone(s)) return;
                st.room = s.exists ? s.data() : null;
                var g = st.room, G = g && g.g, key = (g && g.wait) || '';
                if (G && key !== st.key) {   // a new phase: the sound, my picks start fresh
                    if (st.key) cue(G.phase === 'night' ? 'night' : G.phase === 'day' ? ((G.lastNight || []).length ? 'death' : 'morning') : G.phase === 'vote' ? 'vote' : G.phase === 'end' ? ((G.wins || []).indexOf(seatOf(g, st.uid)) >= 0 ? 'win' : 'lose') : '');
                    st.key = key; st.msg = ''; fresh();
                }
                rr();
            }, function (e) { if (lost(e)) return; st.msg = 'Could not load the room'; rr(); });
            st.unHand = db.collection('rooms').doc(id).collection('hand').doc(st.uid).onSnapshot(function (s) { st.hand = s.exists ? s.data() : null; rr(); }, function () { });
            tick(); rr();
        },
        close: function () { if (st.unRoom) st.unRoom(); if (st.unHand) st.unHand(); st.unRoom = st.unHand = null; clearInterval(st.tick); st.open = null; },
        leave: function () { WWOnline.close(); rr(); },
        invite: function () { var g = st.room; if (!g) return; var n = (g.players[g.creatorAuth] || {}).name || 'A friend'; return share('🐺 ' + n + ' invites you to Werewolf · code ' + g.code, n + ' invites you', '🔑 ' + g.code, '▸ Join', link(g.code)); },
        extra: function (r) {   // 🎲 tick / untick (kept on the phone: the practice uses the same ticks)
            var ex = myExtras().slice(), i = ex.indexOf(r); if (i >= 0) ex.splice(i, 1); else if (!blocked(st.seats, ex, r)) ex.push(r);
            st.extras = EXTRAS.filter(function (x) { return ex.indexOf(x) >= 0; }); try { localStorage.setItem('wolfExtras', JSON.stringify(st.extras)); } catch (e) { } rr();
        },
        startGame: function () { var ex = myExtras().filter(function (r) { return !blocked(st.seats, myExtras(), r); }); return busy(call({ action: 'start', roomId: st.open, seats: st.seats, level: st.lv, extras: ex })); },
        shoot: function (none) { if (st.busy || (!none && st.sel == null)) return; var t = none ? null : st.sel; return busy(call({ action: 'shoot', roomId: st.open, target: t })).then(function (r) { if (r && t != null) cue('out'); }); },
        cancel: function () { return busy(call({ action: 'cancel', roomId: st.open })); },
        kick: function (u) { var g = st.room; if (!g || !st.open) return; var n = (g.players[u] || {}).name || 'this player'; if (!window.confirm('Remove ' + n + ' from the room?')) return; return busy(call({ action: 'kick', roomId: st.open, target: u })); },
        tap: function (s) {
            var g = st.room; if (!g || !g.g) return;
            if (g.g.phase === 'witch' && st.aim) st.poison = st.poison === s ? null : s;
            else if (g.g.phase === 'night' && st.hand && st.hand.cupid && !st.hand.done) { var i = st.pair.indexOf(s); if (i >= 0) st.pair.splice(i, 1); else { st.pair.push(s); if (st.pair.length > 2) st.pair.shift(); } }
            else st.sel = st.sel === s ? null : s;
            rr();
        },
        night: function () {
            if (st.hand && st.hand.cupid && !st.hand.done) { if (st.busy || st.pair.length !== 2) return; var p = st.pair.slice(); return busy(call({ action: 'cupid', roomId: st.open, a: p[0], b: p[1] })).then(function (r) { if (r) cue('heal'); }); }
            if (st.busy || st.sel == null) return; var t = st.sel; return busy(call({ action: 'night', roomId: st.open, target: t })).then(function (r) { if (r) { var h = st.hand || {}; cue(h.role === 'wolf' ? 'bite' : h.role === 'guard' ? 'guard' : 'seeGood'); } }); },
        heal: function () { st.heal = !st.heal; if (st.heal) cue('heal'); rr(); },
        aim: function () { if (st.aim) { st.aim = false; st.poison = null; } else st.aim = true; rr(); },
        witch: function () { if (st.busy) return; return busy(call({ action: 'witch', roomId: st.open, heal: !!st.heal, poison: st.poison })); },
        say: function (k, wolf) { if (st.busy || st.sel == null) return; var t = st.sel; st.sel = null; return busy(call({ action: 'say', roomId: st.open, k: k, target: t, wolf: !!wolf })); },
        ready: function () { if (st.busy) return; return busy(call({ action: 'ready', roomId: st.open })); },
        next: function () { if (st.busy) return; return busy(call({ action: 'next', roomId: st.open })); },
        vote: function () { if (st.busy || st.sel == null) return; var t = st.sel; return busy(call({ action: 'vote', roomId: st.open, target: t })); },
        resign: function () { if (!st.open || !window.confirm('Leave this game? A 🤖 takes your seat.')) return; return busy(call({ action: 'resign', roomId: st.open })).then(function (r) { if (r) WWOnline.leave(); }); },
        deepLink: function (v) { v = String(v || ''); if (/^\d{4}$/.test(v)) { if (st.uid) WWOnline.join(v); else { st.pending = v; start(); } } },
        _st: function () { return st; }
    };
})();
