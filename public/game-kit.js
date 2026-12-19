/* 🧰 Game kit (2026-12-03): the shared parts of the newest games (💰 sealed.js, 🃏 liar.js, 🌙 midnight.js, 🧊 count.js), so a new
   game (11–32) writes only its rules and its own screens. Loaded by index.html since V101.453 (🎲 House Rule; ♟ Blind Grid V101.454); the tag
   <script src="game-kit.js?v=…" defer> sits once, before the kit games (grid.js, house.js). docs/features/game-kit.md · scripts/game-kit-qa.cjs.
   One call makes a game's kit:  var K = GameKit.create({ key: 'bgr', game: 'grid', name: 'Blind Grid', icon: '♟', … });
   V101.454 ♟ Blind Grid (index.html loads the kit right before grid.js, then house.js); it added: seats [2, 2] = a duel
   (no seat pick), spec.unit ("20 s a round"), spec.backName ("⬅ Lobby").
   V101.455 🔦 Half-Lit Room (one room clock, a 🏆 board per level) added, all optional: spec.board(K) (the GameTop board id, default
   spec.game), spec.low / spec.ticks (red / tick from n s, default 5), K.clockStart(out, sec, full) (the bar's 100 %, default
   spec.turn), spec.levelLab ('Level', default 'Bots'), spec.won(K) / spec.note(K) (the lobby's "won X of Y" / clock lines).
   V101.456 🔦 friends rooms (the first kit game with a room client, escape-online.js): spec.modes = the 🤖 │ 🌐 labels
   ([[0, '🤖 Solo', hover], [1, '🌐 Friends', hover]], default 🤖 Bots │ 🌐 Friends).
   V101.540 ♟ Blind Grid (outside UX review): spec.leaveAsk(K) → { title, body, no, yes } (each [English, Thai]) or null. When it
   gives an object, ✕ and a tap on the backdrop ask first in an in-page panel (#<key>-ask, role alertdialog; ▸ no = keep playing,
   ▸ yes = close). While it is open the clock stands still and K.bot / K.later wait, as under ❓. A native confirm() is not used:
   tests cannot answer it. No leaveAsk = ✕ closes at once, as before. ▸ no (keep playing) is the filled main button, ▸ yes the outline one.
   V101.540 spec.langs (opt-in, ♟ first; owner on PR #2674 "ก่อนเริ่มเกมควรให้เลือกภาษา UI ตามภาษาที่เลือก"): ONE language, ไทย or
   English, never stacked. A picker (#<key>-langpick) before the first tutorial / tour / lobby while <key>Lang is not kept; the app's
   language (body.lang-th-on / uiLangTH) is marked; a lobby row (#<key>-langrow) changes it. K.lang() 'th' | 'en', K.L(en, th),
   K.tt(en, th, ko) = the chosen one only. spec.voiceLang 'th' = the tour's 🔈 Listen only in Thai. No langs = nothing changes.
   What it gives (the same behaviour as the games it was taken from):
   - the popup #<key>Modal: a header (title with a Thai + Korean hover, 🔊/🔇 kept as <key>Sound, ❓, ✕), open / close, CSS scoped to
     #<key>Modal and .<key>-… that fits 320 px; a tap on the dark backdrop closes it;
   - 🎵 music (#2562 / V101.442): only while the popup is open, loop, 0.25, ducked to 0.08 while any voice plays (a counter), paused
     when the page is hidden, started from the tap that opens the game or 🔊; short cues made in the phone (no files);
   - ❓ a one-page tour of the rules (English line first, Thai under it), silent until 🔈 Listen, then read line after line;
     the first open shows it (<key>TourSeen), or the game's animated tutorial first (spec.tutorial, <key>AnimSeen);
   - the lobby: 🏆 Top 5 line (GameTop), 🧑‍🎨 face row (PixelAvatar), the rule in 2 lines, 🤖 Bots │ 🌐 Friends (when spec.net),
     players min–max, 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard 🧠 (both kept: <key>Seats, <key>Level), "🏆 won X of Y at this table"
     (<key>Stats), the clock note, ▸ Start;
   - bot seat names + pixel faces, bot moves at random moments, a turn clock (bar + ⏱ 0:ss, a tick in the last 5 s) that calls
     the game's auto move at 0 and stands still while the tour is open;
   - the end: the game's result + 🏆 All time Top 5 (GameTop.endBoard) + ⬅ Games · ↻ Play again on one row; GameLog.see(game, …)
     after every render of a game in progress (spec.log), so game_plays gets one doc when it ends.
   English first; hover titles = English · Thai · Korean. window.GameKit. */
(function () {
    'use strict';
    if (window.GameKit) return;
    var VOL = 0.25, DUCK = 0.08, all = {};
    function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    /** a hover title: English · Thai · Korean, one a line (attribute-safe) */
    function tt() { return [].slice.call(arguments).filter(function (x) { return x; }).map(esc).join('&#10;'); }

    // ---- short cues made in the phone (the same notes as sealed.js / liar.js) -------------------------------------------------
    var CUES = { tap: [[620, .04]], seal: [[440, .06], [660, .09]], say: [[523, .05], [659, .07]], seat: [[880, .03]], call: [[330, .08], [262, .16]],
        win: [[523, .08], [659, .08], [784, .16]], tie: [[300, .12], [220, .18]], lose: [[392, .1], [330, .14]], tick: [[1000, .03]], no: [[180, .18]] };
    var SQUARE = { no: 1, tie: 1, call: 1 }, ac = null;
    function beep(notes, square) {
        try {
            ac = ac || new (window.AudioContext || window.webkitAudioContext)();
            var t = ac.currentTime;
            notes.forEach(function (p) {
                var o = ac.createOscillator(), v = ac.createGain(); o.type = square ? 'square' : 'sine'; o.frequency.value = p[0];
                v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.08, t + .01); v.gain.exponentialRampToValueAtTime(.0001, t + p[1]);
                o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + p[1] + .02); t += p[1];
            });
        } catch (e) { /* no sound on this phone */ }
    }

    var LV = [['🥄', 'Easy', 'ง่าย · 쉬움'], ['🥄🥄', 'Medium', 'กลาง · 보통'], ['🥄🥄🥄', 'Hard 🧠', 'ยาก · 어려움']];
    var LVTH = ['ง่าย', 'กลาง', 'ยาก 🧠'];   // V101.540 spec.langs: the Thai words on the 🥄 buttons
    var THEME = { bg: '#14122b', card: '#1d1a3d', line: '#2e2a5a', accent: '#b45309', hi: '#f59e0b', title: '#fde68a', text: '#e2e8f0', soft: '#a5b4fc', mute: '#8b87c9', ink: '#e9d5ff' };

    function css(P, T) {
        var M = '#' + P + 'Modal', p = '.' + P + '-';
        return M + '{z-index:10000}' + M + ' .modal-content{max-width:440px;width:calc(100% - 20px);box-sizing:border-box;padding:14px 14px calc(16px + env(safe-area-inset-bottom));border-radius:20px;background:' + T.bg + ';color:' + T.text + ';box-shadow:inset 0 0 0 1px ' + T.line + ';max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);overflow:auto;text-align:left}'
            + M + ' .' + P + '{display:flex;flex-direction:column;gap:10px;font-variant-numeric:tabular-nums;min-width:0}' + M + ' button{font-family:inherit;width:auto;min-height:0;margin:0;box-shadow:none;cursor:pointer}' + M + ' button:focus-visible{outline:3px solid ' + T.hi + ';outline-offset:2px}'
            + M + ' ' + p + 'top{display:flex;align-items:center;gap:4px;min-width:0}' + M + ' ' + p + 'top h3{margin:0;flex:1;min-width:0;font-size:1.05em;color:' + T.title + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
            + M + ' ' + p + 'x{background:none;border:0;color:' + T.mute + ';font-size:1.1em;padding:2px 4px;min-width:32px;min-height:32px;flex:none}'
            + M + ' ' + p + 'ear{font-size:.78em;font-weight:800;padding:5px 10px;border:1px solid currentColor;border-radius:999px;white-space:nowrap;color:' + T.title + ';min-width:0}'
            + M + ' ' + p + 'rule1{font-size:.82em;color:' + T.title + ';text-align:center;line-height:1.5}' + M + ' ' + p + 'note{font-size:.78em;color:' + T.soft + ';text-align:center;font-weight:700}' + M + ' ' + p + 'won{font-size:.8em;color:' + T.soft + ';text-align:center;margin-top:-4px;font-weight:700}'
            + M + ' ' + p + 'lab{font-size:.72em;font-weight:900;color:' + T.mute + ';letter-spacing:.08em;text-transform:uppercase;margin-bottom:-6px}' + M + ' ' + p + 'err{color:#fca5a5;font-weight:800;text-align:center;font-size:.85em}'
            + M + ' ' + p + 'pick{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px}' + M + ' ' + p + 'pick button{min-width:0;border:1px solid ' + T.line + ';background:' + T.card + ';color:' + T.ink + ';border-radius:12px;padding:7px 2px 6px;font-weight:900;display:flex;flex-direction:column;align-items:center;gap:1px;min-height:48px}'
            + M + ' ' + p + 'pick button small{font-size:.68em;font-weight:700;color:' + T.soft + ';white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}' + M + ' ' + p + 'pick button.on{background:' + T.accent + ';border-color:' + T.accent + ';color:#fff}' + M + ' ' + p + 'pick button.on small{color:' + T.title + '}'
            + M + ' ' + p + 'mode button{min-height:40px;flex-direction:row;gap:6px;font-size:.95em}'
            + M + ' ' + p + 'go{border:0;border-radius:14px;background:' + T.accent + ';color:#fff;font-weight:900;font-size:1.05em;padding:12px;min-height:48px;white-space:nowrap}' + M + ' ' + p + 'go:disabled{opacity:.45;cursor:default}'
            + M + ' ' + p + 'endrow{display:flex;gap:8px;align-items:stretch}' + M + ' ' + p + 'endrow ' + p + 'go{flex:1;min-width:0}' + M + ' ' + p + 'endrow ' + p + 'back{border:1px solid ' + T.line + ';border-radius:14px;padding:0 14px;min-height:48px;white-space:nowrap;font-size:.9em;font-weight:800}'
            + M + ' ' + p + 'av{border-radius:50%;background:' + T.card + ';display:inline-flex;align-items:center;justify-content:center;flex:none;overflow:hidden;font-weight:900;font-size:.8em;color:' + T.ink + '}'
            + M + ' ' + p + 'seats{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px}'
            + M + ' ' + p + 'seat{min-width:0;background:' + T.card + ';border:1px solid ' + T.line + ';border-radius:12px;padding:5px 2px;display:flex;flex-direction:column;align-items:center;gap:1px;font-size:.72em;color:' + T.soft + ';font-weight:700;line-height:1.2}'
            + M + ' ' + p + 'seat .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:' + T.ink + '}' + M + ' ' + p + 'seat .nm.lg{font-size:.8em;letter-spacing:-.3px}' + M + ' ' + p + 'seat.me{border-color:' + T.hi + ';box-shadow:inset 0 0 0 1px ' + T.hi + '}' + M + ' ' + p + 'seat.now{box-shadow:0 0 0 2px ' + T.hi + '}'
            + M + ' ' + p + 'ask{position:fixed;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,.72)}' + M + ' ' + p + 'askbox{max-width:340px;width:100%;box-sizing:border-box;background:' + T.bg + ';color:' + T.text + ';border:1px solid ' + T.line + ';border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:10px;text-align:center}'
            + M + ' ' + p + 'askbox h4{margin:0;font-size:1.1em;color:' + T.title + '}' + M + ' ' + p + 'askbox p{margin:0;font-size:.88em;line-height:1.45}' + M + ' ' + p + 'askbox small{display:block;font-size:.85em;color:' + T.soft + ';font-weight:700}'
            + M + ' ' + p + 'askrow{display:flex;gap:8px}' + M + ' ' + p + 'askrow button{flex:1;min-width:0;min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:14px;font-weight:900;padding:6px 8px;line-height:1.2}' + M + ' ' + p + 'askrow ' + p + 'back{border:1px solid ' + T.line + ';background:' + T.card + ';color:' + T.ink + '}' + M + ' ' + p + 'askrow small{color:inherit;opacity:.8}'
            + M + ' ' + p + 'askrow ' + p + 'go{font-size:1em;padding:6px 8px;white-space:normal}'
            + M + ' ' + p + 'langq{font-size:1.05em;font-weight:900;color:' + T.title + ';text-align:center;margin-top:10px}' + M + ' ' + p + 'lang button{min-height:72px;font-size:1.2em}'
            + M + ' ' + p + 'langrow{display:flex;align-items:center;justify-content:center;gap:8px;font-size:.8em;font-weight:800;color:' + T.soft + '}' + M + ' ' + p + 'langrow button{border:1px solid ' + T.line + ';background:' + T.card + ';color:' + T.ink + ';border-radius:999px;padding:0 14px;min-height:36px;font-weight:800}' + M + ' ' + p + 'langrow button.on{background:' + T.accent + ';border-color:' + T.accent + ';color:#fff}'
            + M + ' ' + p + 'tm{display:flex;align-items:center;gap:8px}' + M + ' ' + p + 'tm i{flex:1;height:6px;border-radius:999px;background:rgba(255,255,255,.14);overflow:hidden}' + M + ' ' + p + 'tm u{display:block;height:100%;background:#fbbf24;border-radius:999px;transition:width .9s linear}'
            + M + ' ' + p + 'tm .t{font-size:.82em;font-weight:800;color:' + T.title + ';white-space:nowrap}' + M + ' ' + p + 'tm.low u{background:#ef4444}' + M + ' ' + p + 'tm.low .t{color:#f87171}'
            + M + ' ' + p + 'rev{display:flex;flex-direction:column;gap:5px}' + M + ' ' + p + 'rev>div{display:flex;align-items:center;gap:8px;background:' + T.card + ';border:1px solid ' + T.line + ';border-radius:12px;padding:6px 10px;font-weight:800;color:' + T.ink + ';min-width:0}'
            + M + ' ' + p + 'rev .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' + M + ' ' + p + 'rev small{color:' + T.soft + ';font-weight:700;font-size:.8em;white-space:nowrap}' + M + ' ' + p + 'rev b{font-size:1.1em;color:#fcd34d;min-width:30px;text-align:right;white-space:nowrap}' + M + ' ' + p + 'rev .rk{min-width:20px;text-align:center}'
            + M + ' ' + p + 'rev>div.me{box-shadow:inset 4px 0 0 ' + T.hi + '}' + M + ' ' + p + 'rev>div.win{background:#1c3a2a;border-color:#22c55e}' + M + ' ' + p + 'rev>div.win b{color:#86efac}'
            + M + ' ' + p + 'res{border-radius:14px;padding:10px;text-align:center;font-weight:900;background:' + T.card + ';color:' + T.ink + '}' + M + ' ' + p + 'res.win{background:#1c3a2a;color:#86efac}' + M + ' ' + p + 'res small{display:block;font-weight:700;font-size:.8em;color:' + T.text + ';margin-top:2px}'
            + M + ' ' + p + 'rules{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}' + M + ' ' + p + 'rule{display:flex;gap:10px;align-items:center;background:' + T.card + ';border:1px solid ' + T.line + ';border-radius:12px;padding:6px 10px}'
            + M + ' ' + p + 'rule>i{flex:none;width:24px;height:24px;border-radius:50%;background:' + T.accent + ';color:#fff;font-style:normal;font-weight:900;font-size:.8em;line-height:24px;text-align:center}' + M + ' ' + p + 'rule.now{border-color:' + T.hi + ';box-shadow:0 0 0 2px rgba(245,158,11,.45)}'
            + M + ' ' + p + 'rule>div{min-width:0;flex:1}' + M + ' ' + p + 'rule b{display:block;font-weight:700;font-size:.86em;line-height:1.3;color:#fff}' + M + ' ' + p + 'rule small{display:block;font-size:.72em;font-weight:600;line-height:1.35;color:' + T.soft + '}'
            + M + ' .pxa-row{background:' + T.card + ';border-color:' + T.line + '}' + M + ' .pxa-row b{color:#fff}' + M + ' .pxa-row small{color:' + T.soft + '}'
            + '@media (max-width:359px){' + M + ' .modal-content{padding-left:10px;padding-right:10px}' + M + ' ' + p + 'seat{font-size:.64em}' + M + ' ' + p + 'pick button small{font-size:.6em}' + M + ' ' + p + 'endrow ' + p + 'back{padding:0 10px}}'
            + '@media (prefers-reduced-motion:reduce){' + M + ' *{transition:none!important;animation:none!important}}';
    }

    /**
     * spec = {
     *   key: 'bg'                 2–8 lowercase letters/digits: ids (bg-…), classes (.bg-…), #bgModal, kept keys (bgSound, bgSeats, …)
     *   game: 'blind'             game_plays game id and the 🏆 GameTop board
     *   name, icon                'Blind Grid', '🔲' (English); th, ko: the name in Thai / Korean for the hover
     *   rule: [en, th, ko]        the rule in 2 lines under the faces (en may hold one <br>)
     *   tour: [[th, en, ko], …]   the ❓ page, one line each (ko optional: the line's hover); voice: 'blind-voice/t' → t1.mp3 … tN.mp3 (optional: no 🔈 Listen without); voices: 6 = only lines 1–6 are read (later lines not recorded yet)
     *   music: 'assets/sounds/blind-bgm.mp3' (optional)
     *   seats: [3, 6], seat: 4    players at the table (you + bots) and the first pick; [2, 2] = a duel, no seat pick; levels: false hides 🥄 (default shown), level: 2
     *   bots: [['Baron', '1320211'], …]  one per bot seat: name + PixelAvatar code (7 digits)
     *   turn: 20, timeout: [en, th, ko]  seconds a turn and what happens at 0 ("out of time = bid 0"); unit: 'round' (the lobby note says "20 s a round", default 'turn')
     *   botMs: [600, 2600]        a bot moves at a random moment in this window (K.bot)
     *   cues: { name: [[hz, s], …] }  more cues (or new notes for one of tap seal say seat call win tie lose tick no)
     *   theme: { bg, card, line, accent, hi, title, text, soft, mute, ink }  colours; css: '…'  the game's own CSS (scope it to #<key>Modal)
     *   view(K)    → the HTML of the game in progress, or '' for the lobby
     *   start(K, seed)  make a new game (K.players() are the seats); the kit draws it after
     *   reset(K)   forget the game (back to the lobby)          lobby(K) → more lobby HTML above the clock note (optional)
     *   log(K)     → GameLog state { id, n, done, mode, win, score, res } while a game is on, or null
     *   after(K)   after each draw (optional)   tutorial(K) → true when it started an animated tutorial (optional)
     *   modes: [[0, '🤖 Solo', 'th · ko'], [1, '🌐 Friends', 'th · ko']]  the 🤖 │ 🌐 labels (optional, default 🤖 Bots │ 🌐 Friends)
     *   net()      → the 🌐 room client when the game has one: { active(), lobbyHtml(), view(), leave(), close(), face(s, sz) } (optional)
     *   langs: true               V101.540 one language (ไทย │ English picker, <key>Lang); voiceLang: 'th' the voice's language; backNameTh: 'ล็อบบี้'
     *   back: 'close' (default: ⬅ Games closes the popup) | 'lobby' (⬅ Players: back to the lobby, as 💰 🃏 🌙); backName: 'Lobby' → ⬅ Lobby
     * }
     */
    function create(spec) {
        if (!spec || !/^[a-z][a-z0-9]{1,7}$/.test(spec.key || '')) throw new Error('GameKit.create: key must be 2–8 lowercase letters / digits');
        if (all[spec.key]) return all[spec.key];
        var P = spec.key, ME = 'GameKit.all.' + P, T = Object.assign({}, THEME, spec.theme || {});
        var TOUR = spec.tour || [], BOTS = spec.bots || [], SEATS = spec.seats || [3, 6], LEVELS = spec.levels !== false;
        var asking = false, tour = -1, tread = -1, aud = null, bgm = null, ducks = 0, timers = [], held = [], clock = null, onOut = null, left = 0;
        var TURN = spec.turn || 20, TICK = 1000, BOTMS = (spec.botMs || [600, 2600]).slice(), multi = false, FULL = 0, LOW = spec.low || 5, TICKS = spec.ticks || 5;
        var cfg = { n: Math.max(SEATS[0], Math.min(SEATS[1], spec.seat || 4)), lv: spec.level || 2 };
        var a = +get(P + 'Seats'), b = +get(P + 'Level'); if (a >= SEATS[0] && a <= SEATS[1]) cfg.n = a; if (b >= 1 && b <= 3) cfg.lv = b;
        // ---- V101.540 one language (spec.langs): ไทย or English, picked before the first game, kept as <key>Lang ----------------
        var LANGS = !!spec.langs, picking = false;
        function appLang() { var bd = document.body; return (bd && bd.classList.contains('lang-th-on')) || get('uiLangTH') === '1' ? 'th' : 'en'; }
        function kept() { var v = get(P + 'Lang'); return v === 'th' || v === 'en' ? v : ''; }
        function lang() { return LANGS ? kept() || appLang() : 'en'; }
        function isTh() { return LANGS && lang() === 'th'; }
        function L(en, th) { return isTh() ? th : en; }
        /** a hover title: with spec.langs the chosen language only, else English · Thai · Korean */
        function TT(en, th, ko) { return LANGS ? esc(isTh() ? th : en) : tt(en, th, ko); }
        function voiceOk() { return !!spec.voice && (!LANGS || !spec.voiceLang || lang() === spec.voiceLang); }
        function langBtns() { var l = lang(); return [['th', 'ไทย'], ['en', 'English']].map(function (x) { var on = l === x[0]; return '<button type="button" id="' + id('lang-' + x[0]) + '" lang="' + x[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="' + ME + '.pickLang(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join(''); }
        function langPickHtml() {
            return '<div class="' + P + ' ' + P + '-langpick" id="' + id('langpick') + '"><div class="' + P + '-top"><h3>' + esc(spec.icon || '') + ' ' + esc(spec.name) + '</h3>'
                + '<button type="button" class="' + P + '-x" id="' + id('close') + '" onclick="' + ME + '.close()" aria-label="' + L('Close', 'ปิด') + '">✕</button></div>'
                + '<div class="' + P + '-langq" id="' + id('langq') + '">' + L('Choose the game language', 'เลือกภาษาของเกม') + '</div>'
                + '<div class="' + P + '-pick ' + P + '-lang" role="group" aria-label="' + L('Language', 'ภาษา') + '">' + langBtns() + '</div>'
                + '<div class="' + P + '-note">' + L('You can change it later in the lobby', 'เปลี่ยนได้ภายหลังที่หน้าเริ่มเกม') + '</div></div>';
        }
        function langRow() { return LANGS ? '<div class="' + P + '-langrow" id="' + id('langrow') + '" role="group" aria-label="ภาษา · Language"><span>ภาษา · Language</span>' + langBtns() + '</div>' : ''; }
        document.addEventListener('lang-changed', function () { if (LANGS && !kept() && shown()) render(); });   // not picked yet: the default follows the app
        function id(x) { return P + '-' + x; }
        function el(x) { return document.getElementById(id(x)); }
        function net() { var N = spec.net && spec.net(); return N && N.active && N.active() ? N : null; }
        function shown() { var m = document.getElementById(P + 'Modal'); return !!(m && m.style.display !== 'none'); }
        function stats() { try { return JSON.parse(get(P + 'Stats') || '{}') || {}; } catch (e) { return {}; } }

        // ---- sound ------------------------------------------------------------------------------------------------------------
        function sndOn() { return get(P + 'Sound') !== 'off'; }
        function musOn() { return get(P + 'Music') !== 'off'; }   // V101.474 (owner "ควรมีปุ่มให้ปิด BGM ของเกมได้ด้วย"): the game's own 🎵 pref, kept as <key>Music; the button shows only for spec.musicBtn games
        function cue(k) { if (!sndOn()) return; var n = (spec.cues && spec.cues[k]) || CUES[k]; if (n) beep(n, !!SQUARE[k]); }
        function music(on) {
            if (!spec.music) return;
            if (!on || !sndOn() || !musOn() || !shown() || document.hidden) { if (bgm) { try { bgm.pause(); } catch (e) { } } return; }   // V101.474: + the 🎵 pref — cues, voices and effects never pass here, only the BGM
            try {
                if (!bgm) { bgm = new Audio(spec.music); bgm.loop = true; bgm.preload = 'auto'; }
                bgm.volume = ducks > 0 ? DUCK : VOL;
                var p = bgm.play(); if (p && p.catch) p.catch(function () { });
            } catch (e) { }
        }
        function duck(on) { ducks = Math.max(0, ducks + (on ? 1 : -1)); if (bgm) bgm.volume = ducks > 0 ? DUCK : VOL; }
        document.addEventListener('visibilitychange', function () { music(!document.hidden); });
        function sndBtn() { return '<button type="button" class="' + P + '-x ' + P + '-snd" id="' + id('snd') + '" onclick="' + ME + '.sound()" aria-label="' + L('Sound', 'เสียง') + '" aria-pressed="' + sndOn() + '" title="' + TT('Sound on / off', 'เปิด / ปิดเสียง', '소리 켜기 / 끄기') + '">' + (sndOn() ? '🔊' : '🔇') + '</button>'; }
        // V101.474 the 🎵 BGM-only toggle (opt-in per game with spec.musicBtn — other games' headers stay as they are until the
        // owner asks): off = the music alone stops; cues, tutorial voices and effects keep following 🔊 as before.
        function musBtn() { return spec.music && spec.musicBtn ? '<button type="button" class="' + P + '-x ' + P + '-mus" id="' + id('mus') + '" onclick="' + ME + '.bgm()" aria-label="' + L('Music', 'เพลง') + '" aria-pressed="' + musOn() + '" style="opacity:' + (musOn() ? '1' : '.35') + '" title="' + TT('Music on / off', 'เปิด / ปิดเพลง', '음악 켜기 / 끄기') + '">🎵</button>' : ''; }
        /** one voice clip (a tutorial line, a hint): the music ducks under it; then() when it ends or cannot play */
        function voiceClip(src, then) {
            var x = null, done = function () { if (!x) return; x.onended = null; x = null; duck(false); if (then) then(); };
            try { x = new Audio(src); duck(true); x.onended = done; var p = x.play(); if (p && p.catch) p.catch(done); } catch (e) { if (x) done(); else if (then) then(); }
            return { stop: function () { if (x) { x.onended = null; try { x.pause(); } catch (e) { } x = null; duck(false); } } };
        }

        // ---- ❓ the tour: one page, silent until 🔈 Listen, the voice reads line after line ------------------------------------
        function ear(on) {
            if (LANGS) return voiceOk() ? '<button type="button" class="' + P + '-x ' + P + '-ear" id="' + id('voice') + '" onclick="' + ME + '.voice()" aria-label="' + (on ? L('Stop the voice', 'หยุดเสียงบรรยาย') : L('Listen', 'ฟังเสียงบรรยาย')) + '" aria-pressed="' + !!on + '">' + (on ? L('⏹ Stop', '⏹ หยุด') : L('🔈 Listen', '🔈 ฟัง')) + '</button>' : '';   // V101.540 spec.voiceLang: the Thai voice in Thai mode only
            return spec.voice ? '<button type="button" class="' + P + '-x ' + P + '-ear" id="' + id('voice') + '" onclick="' + ME + '.voice()" aria-label="' + (on ? 'Stop the voice' : 'Listen') + '" aria-pressed="' + !!on + '" title="' + (on ? 'หยุดเสียงบรรยาย · 음성 정지' : 'ฟังเสียงบรรยาย · 음성 듣기') + '">' + (on ? '⏹ Stop' : '🔈 Listen') + '</button>' : '';
        }
        function hush() { if (aud) { aud.onended = null; try { aud.pause(); } catch (e) { } aud = null; duck(false); } tread = -1; }
        function mark(i) { tread = i; var r = document.querySelectorAll('#' + id('tour') + ' .' + P + '-rule'); for (var k = 0; k < r.length; k++) r[k].classList.toggle('now', k === i); var x = el('voice'); if (x) x.outerHTML = ear(i >= 0); }
        function say(i) {
            hush();
            try {
                var x = aud = new Audio(spec.voice + (i + 1) + '.mp3'); mark(i); duck(true);
                x.onended = function () { if (aud !== x) return; aud = null; duck(false); if (tour >= 0 && i < Math.min(TOUR.length, spec.voices || TOUR.length) - 1) say(i + 1); else mark(-1); };
                var p = x.play(); if (p && p.catch) p.catch(function () { if (aud === x) { aud = null; duck(false); mark(-1); } });
            } catch (e) { aud = null; mark(-1); }
        }
        // V101.563 🐞 Report a bug under the rules (bug-report.js): signed-in only; the game key goes with it ('' when the sheet is not loaded)
        function bugBtn() { return window.bugReport && bugReport.tourButton ? bugReport.tourButton(spec.game || P, LANGS ? (isTh() ? 'th' : 'en') : null) : ''; }
        function tourHtml() {
            if (LANGS) return '<div class="' + P + ' ' + P + '-tour" id="' + id('tour') + '"><div class="' + P + '-top"><h3>' + esc(spec.icon || '') + ' ' + esc(spec.name) + '</h3>' + ear(tread >= 0)   // V101.540 one line a rule, one language
                + '<button type="button" class="' + P + '-x" onclick="' + ME + '.tourEnd()" aria-label="' + L('Close the tour', 'ปิดหน้ากติกา') + '">✕</button></div>'
                + '<ol class="' + P + '-rules">' + TOUR.map(function (s, i) { return '<li class="' + P + '-rule' + (i === tread ? ' now' : '') + '"><i aria-hidden="true">' + (i + 1) + '</i><div><b>' + (isTh() ? s[0] : s[1]) + '</b></div></li>'; }).join('') + '</ol>'
                + '<button type="button" class="' + P + '-go" id="' + id('tnext') + '" onclick="' + ME + '.tourEnd()">' + L('▸ Start', '▸ เริ่ม') + '</button>' + bugBtn() + '</div>';
            return '<div class="' + P + ' ' + P + '-tour" id="' + id('tour') + '"><div class="' + P + '-top"><h3 title="How to play · วิธีเล่น · 게임 방법">' + esc(spec.icon || '') + ' ' + esc(spec.name) + '</h3>' + ear(tread >= 0)
                + '<button type="button" class="' + P + '-x" onclick="' + ME + '.tourEnd()" aria-label="Close the tour">✕</button></div>'
                + '<ol class="' + P + '-rules">' + TOUR.map(function (s, i) { return '<li class="' + P + '-rule' + (i === tread ? ' now' : '') + '"' + (s[2] ? ' title="' + esc(s[2]) + '"' : '') + '><i aria-hidden="true">' + (i + 1) + '</i><div><b>' + s[1] + '</b><small>' + s[0] + '</small></div></li>'; }).join('') + '</ol>'
                + '<button type="button" class="' + P + '-go" id="' + id('tnext') + '" onclick="' + ME + '.tourEnd()">▸ Start</button>' + bugBtn() + '</div>';
        }

        // ---- the header -------------------------------------------------------------------------------------------------------
        /** the header of every screen: title, the game's extra buttons, 🔊, ❓, ✕ (in a 🌐 room ✕ = back to the rooms) */
        function top(title, extra) {
            var N = net();
            return '<div class="' + P + '-top"><h3 title="' + (LANGS ? esc(spec.name) : tt(spec.name, spec.th, spec.ko)) + '">' + title + '</h3>' + (extra || '') + musBtn() + sndBtn()
                + '<button type="button" class="' + P + '-x" id="' + id('help') + '" onclick="' + ME + '.help()" aria-label="' + L('How to play', 'วิธีเล่น') + '" title="' + TT('How to play', 'วิธีเล่น', '게임 방법') + '">❓</button>'
                + (N ? '<button type="button" class="' + P + '-x" id="' + id('back') + '" onclick="' + ME + '.leave()" aria-label="' + L('Back to the rooms', 'กลับไปหน้าห้อง') + '">✕</button>'
                    : '<button type="button" class="' + P + '-x" id="' + id('close') + '" onclick="' + ME + '.closeAsk()" aria-label="' + L('Close', 'ปิด') + '">✕</button>') + '</div>';
        }

        // ---- seats: names and faces -------------------------------------------------------------------------------------------
        function myName() { var PA = window.PixelAvatar; try { return (PA && PA.name && PA.name()) || 'You'; } catch (e) { return 'You'; } }
        function players() {
            var ps = [{ id: 'me', name: myName() }];
            for (var i = 1; i < cfg.n; i++) { var B = BOTS[(i - 1) % (BOTS.length || 1)] || ['Bot ' + i, '']; ps.push({ id: 'bot' + i, name: B[0], px: B[1], bot: true, level: cfg.lv }); }
            return ps;
        }
        function name(s, ps) { if (s === 0) return L('You', 'คุณ'); var p = ps && ps[s], B = BOTS[s - 1]; return esc((p && p.name) || (B && B[0]) || 'Bot ' + s); }
        function face(s, sz, ps) {
            var PA = window.PixelAvatar, f = '', N = net(), c = P + '-av';
            sz = sz || 22;
            if (N && N.face) f = N.face(s, sz);
            else if (PA) { try { var px = s === 0 ? null : (ps && ps[s] && ps[s].px) || (BOTS[s - 1] && BOTS[s - 1][1]); f = s === 0 ? (PA.myFace ? PA.myFace(sz, c) : PA.face(PA.mine(), sz, c)) : px && PA.ok(px) ? PA.face(px, sz, c) : ''; } catch (e) { f = ''; } }
            return f || '<span class="' + c + '" style="width:' + sz + 'px;height:' + sz + 'px">' + (s === 0 ? L('Y', 'ค') : name(s, ps).charAt(0)) + '</span>';
        }
        /** the name in a seat box: long bot names are a little smaller at 5+ seats, so 6 seats fit 320 px (as sealed.js V101.443) */
        function seatName(s, ps) { var n = name(s, ps), lg = s > 0 && (ps ? ps.length : cfg.n) >= 5 && n.length >= 7; return '<span class="nm' + (lg ? ' lg' : '') + '">' + n + '</span>'; }
        function mode() { return cfg.n + 'p-l' + cfg.lv; }

        // ---- the lobby --------------------------------------------------------------------------------------------------------
        function seatPick() {
            if (SEATS[0] === SEATS[1]) return '';   // a duel (♟ Blind Grid): nothing to pick
            var ks = []; for (var k = SEATS[0]; k <= SEATS[1]; k++) ks.push(k);
            return '<div class="' + P + '-lab" title="' + TT('Players at the table', 'จำนวนผู้เล่น', '플레이어 수') + '">' + L('Players at the table', 'จำนวนผู้เล่น') + '</div><div class="' + P + '-pick" role="group" aria-label="' + L('Players', 'ผู้เล่น') + '">' + ks.map(function (k) { return '<button type="button" id="' + id('n' + k) + '" class="' + (cfg.n === k ? 'on' : '') + '" aria-pressed="' + (cfg.n === k) + '" onclick="' + ME + '.set(\'n\',' + k + ')">' + k + '<small>' + L('you', 'คุณ') + ' + ' + (k - 1) + ' 🤖</small></button>'; }).join('') + '</div>';
        }
        function levelPick() {
            if (!LEVELS) return '';
            var lab = spec.levelLab || 'Bots';
            return '<div class="' + P + '-lab" title="' + (lab === 'Bots' ? TT('Bots', 'บอท', '봇') : TT(lab, 'ระดับ', '난이도')) + '">' + esc(L(lab, lab === 'Bots' ? 'บอท' : 'ระดับ')) + '</div><div class="' + P + '-pick" role="group" aria-label="' + L('Bot level', 'ระดับบอท') + '">' + LV.map(function (x, i) { var k = i + 1; return '<button type="button" id="' + id('lv' + k) + '" class="' + (cfg.lv === k ? 'on' : '') + '" aria-pressed="' + (cfg.lv === k) + '" title="' + TT(x[1], x[2].split(' · ')[0], x[2].split(' · ')[1]) + '" onclick="' + ME + '.set(\'lv\',' + k + ')">' + x[0] + '<small>' + L(x[1], LVTH[i]) + '</small></button>'; }).join('') + '</div>';
        }
        function modePick() {
            if (!spec.net || !spec.net()) return '';
            var ms = spec.modes || [[0, '🤖 Bots', 'เล่นกับบอท · 봇과 플레이'], [1, '🌐 Friends', 'เล่นกับเพื่อน · 친구와 플레이']];   // V101.456 🔦 '🤖 Solo'
            if (LANGS && !spec.modes) ms = [[0, L('🤖 Bots', '🤖 บอท'), ''], [1, L('🌐 Friends', '🌐 เพื่อน'), '']];   // V101.540 one language, no Thai · Korean hover
            return '<div class="' + P + '-pick ' + P + '-mode" role="group" aria-label="' + L('Mode', 'โหมด') + '">' + ms.map(function (k) { var on = !!k[0] === multi; return '<button type="button" id="' + id('mode-' + k[0]) + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '"' + (k[2] ? ' title="' + esc(k[2]) + '"' : '') + ' onclick="' + ME + '.online(' + k[0] + ')">' + k[1] + '</button>'; }).join('') + '</div>';
        }
        function board() { return (spec.board && spec.board(K)) || spec.game; }   // V101.455 🔦 one 🏆 board per level
        function topLine() { return window.GameTop && spec.game ? (LANGS ? GameTop.line(board(), true, lang()) : GameTop.line(board(), true)) : ''; }
        function faceRow() { var PA = window.PixelAvatar; try { return PA && PA.lobbyRow ? (LANGS ? PA.lobbyRow(lang()) : PA.lobbyRow()) : ''; } catch (e) { return ''; } }
        function ruleLine() { var r = spec.rule; if (r && LANGS) return '<div class="' + P + '-rule1" id="' + id('rule1') + '">' + (isTh() ? r[1] : r[0]) + '</div>'; return r ? '<div class="' + P + '-rule1" id="' + id('rule1') + '" title="' + tt(r[1], r[2]) + '">' + r[0] + '</div>' : ''; }
        function wonLine() {
            if (spec.won) return spec.won(K) || ''; var st = stats()[mode()];
            if (LANGS) return st && st.n ? '<div class="' + P + '-won" id="' + id('won') + '">' + L('🏆 won ' + st.w + ' of ' + st.n + ' at this table', '🏆 ชนะ ' + st.w + ' จาก ' + st.n + ' เกมที่โต๊ะนี้') + '</div>' : '';
            return st && st.n ? '<div class="' + P + '-won" id="' + id('won') + '" title="' + tt('', 'ชนะ ' + st.w + ' จาก ' + st.n + ' เกมที่โต๊ะนี้ (เครื่องนี้)', '이 테이블에서 ' + st.n + '판 중 ' + st.w + '승') + '">🏆 won ' + st.w + ' of ' + st.n + ' at this table</div>' : '';
        }
        function clockNote() {
            if (spec.note) return spec.note(K) || '';
            var o = spec.timeout || ['out of time = a move is made for you', 'หมดเวลา = ระบบเดินให้', '시간 초과 = 자동 진행'];
            if (LANGS) return '<div class="' + P + '-note" id="' + id('clock') + '">⏱ ' + L(TURN + ' s a ' + esc(spec.unit || 'turn'), (spec.unit === 'round' ? 'รอบละ ' : 'ตาละ ') + TURN + ' วินาที') + ' · ' + esc(L(o[0], o[1])) + '</div>';
            return '<div class="' + P + '-note" id="' + id('clock') + '" title="' + tt('', 'แต่ละตามีเวลา ' + TURN + ' วินาที · ' + o[1], '차례마다 ' + TURN + '초 · ' + o[2]) + '">⏱ ' + TURN + ' s a ' + esc(spec.unit || 'turn') + ' · ' + esc(o[0]) + '</div>';
        }
        function lobbyHtml() {
            var head = top(esc(spec.icon || '') + ' ' + esc(spec.name)) + topLine() + faceRow() + ruleLine() + modePick();
            if (multi && spec.net && spec.net()) return '<div class="' + P + ' ' + P + '-lobby">' + head + spec.net().lobbyHtml() + langRow() + '</div>';
            var go = '<button type="button" class="' + P + '-go" id="' + id('start') + '" onclick="' + ME + '.start()">' + L('▸ Start', '▸ เริ่ม') + '</button>';
            // V101.484: spec.startWith(K) = a button that sits left of ▸ Start in one row (owner 2026-12-07: 📄 Rules │ ▸ Start)
            var w = spec.startWith ? spec.startWith(K) || '' : '';
            if (w) go = '<div class="' + P + '-gorow" id="' + id('gorow') + '" style="display:flex;gap:8px;align-items:stretch">'
                + w.replace('<button ', '<button style="flex:1;min-width:0;margin:0" ') + go.replace('<button ', '<button style="flex:1.6;min-width:0;margin:0" ') + '</div>';
            return '<div class="' + P + ' ' + P + '-lobby">' + head + seatPick() + levelPick() + (spec.lobby ? spec.lobby(K) || '' : '') + wonLine() + clockNote()
                + langRow() + go + '</div>';
        }

        // ---- timers: bot moves and my turn clock ------------------------------------------------------------------------------
        /** run fn after ms; while the ❓ tour is open it waits, and runs when the tour closes */
        function later(fn, ms) { var h = setTimeout(function () { timers.splice(timers.indexOf(h), 1); if (tour >= 0 || asking) held.push(fn); else fn(); }, ms); timers.push(h); return h; }
        function bot(fn) { return later(fn, BOTMS[0] + Math.random() * (BOTMS[1] - BOTMS[0])); }
        function clockStop() { clearInterval(clock); clock = null; onOut = null; }
        function stopAll() { timers.forEach(clearTimeout); timers = []; held = []; clockStop(); askClear(); }
        // ---- V101.540 the leave question (spec.leaveAsk): an in-page panel, the clock and the bots wait while it is open -------
        function askClear() { asking = false; var a = el('ask'); if (a && a.parentNode) a.parentNode.removeChild(a); }
        function askHtml(q) {
            var two = function (x) { x = [].concat(x); if (LANGS) return esc(isTh() && x[1] ? x[1] : x[0]); return esc(x[0]) + (x[1] ? '<small lang="th">' + esc(x[1]) + '</small>' : ''); };
            return '<div class="' + P + '-askbox"><h4 id="' + id('askt') + '">' + two(q.title) + '</h4><p id="' + id('askb') + '">' + two(q.body) + '</p>'
                + '<div class="' + P + '-askrow"><button type="button" class="' + P + '-go" id="' + id('askno') + '" onclick="' + ME + '.askNo()">' + two(q.no) + '</button>'
                + '<button type="button" class="' + P + '-back" id="' + id('askyes') + '" onclick="' + ME + '.askYes()">' + two(q.yes) + '</button></div></div>';
        }
        function bar(l) { return Math.max(0, Math.min(100, l / (FULL || TURN) * 100)) + '%'; }
        /** the turn clock; l = the seconds to show (V101.485: a tutorial shows a full, still clock), else the running clock's */
        function clockHtml(l) { var x = typeof l === 'number' ? l : left; return '<div class="' + P + '-tm' + (x <= LOW ? ' low' : '') + '" id="' + id('tm') + '"><i><u id="' + id('bar') + '" style="width:' + bar(x) + '"></u></i><span class="t" id="' + id('sec') + '">' + secText(x) + '</span></div>'; }
        function secText(l) { l = Math.max(0, l); return '⏱ ' + Math.floor(l / 60) + ':' + ('0' + (l % 60)).slice(-2); }
        function tick(l) { var e = el('sec'), b2 = el('bar'), m = el('tm'); if (e) e.textContent = secText(l); if (b2) b2.style.width = bar(l); if (m) m.classList.toggle('low', l <= LOW); }
        /** my turn: the clock runs from `sec` (default spec.turn); at 0 the cue 'no' and out() — the game's auto move.
            `full` = the bar's 100 % (🔦 a room clock restarted after a penalty keeps its bar; default spec.turn) */
        function clockStart(out, sec, full) {
            clearInterval(clock); onOut = out; left = sec || TURN; FULL = full || 0;
            clock = setInterval(function () {
                if (tour >= 0 || asking || !shown()) return;   // the tour or the leave question is open (or the popup hidden): the clock stands still
                left--; tick(left);
                if (left > 0) { if (left <= TICKS) cue('tick'); return; }
                var f = onOut; clockStop(); cue('no'); if (f) f();
            }, TICK);
        }

        // ---- the end ----------------------------------------------------------------------------------------------------------
        function endRow() {
            if (net()) return '<button type="button" class="' + P + '-go" id="' + id('rooms') + '" onclick="' + ME + '.leave()">' + L('⬅ Rooms', '⬅ ห้อง') + '</button>';
            var lob = spec.back === 'lobby', bn = spec.backName;   // ⬅ Players (💰 🃏 🌙) or the game's own word (♟ ⬅ Lobby)
            if (LANGS) return '<div class="' + P + '-endrow"><button type="button" class="' + P + '-x ' + P + '-back" id="' + id('games') + '" onclick="' + ME + (lob ? '.lobby()' : '.close()') + '">' + (lob ? '⬅ ' + esc(L(bn || 'Players', spec.backNameTh || 'ผู้เล่น')) : L('⬅ Games', '⬅ เกม')) + '</button>'   // V101.540 one language
                + '<button type="button" class="' + P + '-go" id="' + id('again') + '" onclick="' + ME + '.again()">' + L('↻ Play again', '↻ เล่นอีกครั้ง') + '</button></div>';
            return '<div class="' + P + '-endrow"><button type="button" class="' + P + '-x ' + P + '-back" id="' + id('games') + '" onclick="' + ME + (lob ? '.lobby()' : '.close()') + '" title="' + (lob ? (bn ? tt('Back to the lobby', 'กลับไปหน้าเริ่มเกม', '로비로') : tt('Players and bots', 'ผู้เล่นและบอท', '플레이어')) : tt('Back to the games', 'กลับไปหน้าเกม', '게임 목록으로')) + '">' + (lob ? '⬅ ' + esc(bn || 'Players') : '⬅ Games') + '</button>'
                + '<button type="button" class="' + P + '-go" id="' + id('again') + '" onclick="' + ME + '.again()" title="' + tt('Play again', 'เล่นอีกครั้ง', '다시 하기') + '">↻ Play again</button></div>';
        }
        function endBoard() { return window.GameTop && spec.game ? (LANGS ? GameTop.endBoard(board(), true, lang()) : GameTop.endBoard(board(), true)) : ''; }
        /** a whole end screen: header, the game's result HTML, 🏆 All time Top 5, ⬅ Games · ↻ Play again */
        function endHtml(title, inner) { return '<div class="' + P + ' ' + P + '-end">' + top(title) + (inner || '') + endBoard() + endRow() + '</div>'; }
        /** 🏆 won X of Y at this table (this phone): call once when a game against the bots ends */
        function record(won) { var s = stats(), k = mode(), x = s[k] || { w: 0, n: 0 }; x.n++; if (won) x.w++; s[k] = x; put(P + 'Stats', JSON.stringify(s)); }

        // ---- the popup --------------------------------------------------------------------------------------------------------
        function root() {
            var m = document.getElementById(P + 'Modal');
            if (!m) {
                if (!document.getElementById(P + '-css')) { var st = document.createElement('style'); st.id = P + '-css'; st.textContent = css(P, T) + (spec.css || ''); document.head.appendChild(st); }
                m = document.createElement('div'); m.id = P + 'Modal'; m.className = 'modal lang-no-toggle'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', spec.name);
                m.innerHTML = '<div class="modal-content"><div id="' + id('body') + '"></div></div>';
                m.addEventListener('click', function (e) { if (e.target === m) K.closeAsk(); });
                document.body.appendChild(m);
            }
            return m;
        }
        function render() {
            var m = root(), N = tour < 0 ? net() : null, v = N && N.view ? N.view() : '', html;
            html = picking ? langPickHtml() : tour >= 0 ? tourHtml() : v || (spec.view && spec.view(K)) || lobbyHtml();
            document.getElementById(id('body')).innerHTML = html;
            m.style.display = 'flex';
            if (picking) return;
            if (tour < 0 && spec.after) spec.after(K);
            if (tour < 0 && !N && spec.log && window.GameLog) { var s = spec.log(K); if (s) GameLog.see(spec.game, s); }
        }

        var K = {
            key: P, spec: spec, cfg: cfg, esc: esc, tt: TT, get: get, put: put, id: id, el: el,
            // V101.540 one language (spec.langs)
            lang: lang, L: L, langRow: langRow, picking: function () { return picking; },
            setLang: function (v) { if (LANGS && (v === 'th' || v === 'en')) { put(P + 'Lang', v); render(); } },
            /** a tap on ไทย / English: keep it; from the picker go on as a first open would (tutorial, tour, lobby) */
            pickLang: function (v) { if (!LANGS || (v !== 'th' && v !== 'en')) return; put(P + 'Lang', v); if (!picking) return render(); picking = false; K.next(); },
            next: function () {
                if (spec.tutorial && !get(P + 'AnimSeen') && spec.tutorial(K)) return;
                if (TOUR.length && !get(P + 'TourSeen')) return K.tour();
                render();
            },
            // the popup
            open: function () {
                stopAll(); if (spec.reset) spec.reset(K); root().style.display = 'flex'; music(true);   // the tap that opened the game starts the music
                picking = LANGS && !kept(); if (picking) return render();   // V101.540 the language first
                K.next();
            },
            /** V101.550 K43: straight into a watcher run (👀 on the game card): skip the language picker and tutorial; the game's own start() reads the watch flag its window.<game>Watch set */
            watch: function () {
                multi = false; picking = false; tour = -1; if (spec.reset) spec.reset(K); music(true); K.start();
            },
            /** ✕ / the backdrop: ask first when the game gives spec.leaveAsk (V101.540), else close */
            closeAsk: function () {
                if (asking) return;
                var q = tour < 0 && !net() && spec.leaveAsk ? spec.leaveAsk(K) : null;
                if (!q) return K.close();
                asking = true; var d = document.createElement('div'); d.className = P + '-ask'; d.id = id('ask');
                d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', id('askt')); d.setAttribute('aria-describedby', id('askb'));
                d.innerHTML = askHtml(q); root().appendChild(d); var b = el('askno'); if (b) b.focus();
            },
            askNo: function () { askClear(); var h = held; held = []; h.forEach(function (f) { f(); }); var c = el('close'); if (c) c.focus(); },
            askYes: function () { K.close(); },
            asking: function () { return asking; },
            close: function () { stopAll(); hush(); tour = -1; picking = false; music(false); var N = spec.net && spec.net(); if (N && N.close) N.close(); if (spec.onClose) spec.onClose(K); var m = document.getElementById(P + 'Modal'); if (m) m.style.display = 'none'; },
            render: render, shown: shown, top: top, net: net,
            // sound
            sound: function () { put(P + 'Sound', sndOn() ? 'off' : 'on'); music(sndOn()); document.querySelectorAll('#' + P + 'Modal .' + P + '-snd').forEach(function (x) { x.textContent = sndOn() ? '🔊' : '🔇'; x.setAttribute('aria-pressed', sndOn()); }); },
            soundOn: sndOn, cue: cue, music: music, duck: duck, voiceClip: voiceClip,
            bgm: function () { put(P + 'Music', musOn() ? 'off' : 'on'); music(true); document.querySelectorAll('#' + P + 'Modal .' + P + '-mus').forEach(function (x) { x.setAttribute('aria-pressed', musOn()); x.style.opacity = musOn() ? '1' : '.35'; }); },   // V101.474 🎵 only
            musicOn: musOn,
            // ❓
            help: function () { hush(); if (spec.tutorial && spec.tutorial(K)) return; K.tour(); },
            tour: function () { tour = 0; render(); },
            tourEnd: function () { hush(); tour = -1; put(P + 'TourSeen', '1'); var h = held; held = []; render(); h.forEach(function (f) { f(); }); },
            voice: function () { if (tour < 0 || !voiceOk()) return; if (tread >= 0) { hush(); render(); } else say(0); },
            touring: function () { return tour >= 0; },
            // the lobby
            set: function (k, v) { if (k === 'n' && v >= SEATS[0] && v <= SEATS[1]) { cfg.n = v; put(P + 'Seats', String(v)); } if (k === 'lv' && v >= 1 && v <= 3) { cfg.lv = v; put(P + 'Level', String(v)); } render(); },
            online: function (v) { stopAll(); multi = !!v; if (spec.reset) spec.reset(K); var N = spec.net && spec.net(); if (!multi && N && N.close) N.close(); render(); },
            leave: function () { var N = spec.net && spec.net(); if (N && N.leave) N.leave(); else K.lobby(); },
            lobby: function () { stopAll(); if (spec.reset) spec.reset(K); render(); },
            lobbyHtml: lobbyHtml, seatPick: seatPick, levelPick: levelPick, modePick: modePick, topLine: topLine, faceRow: faceRow, ruleLine: ruleLine, wonLine: wonLine, clockNote: clockNote,
            start: function (seed) { stopAll(); spec.start(K, seed || Math.floor(Math.random() * 2147483647) + 1); render(); },
            again: function () { K.start(); },
            // seats
            players: players, name: name, seatName: seatName, face: face, mode: mode, newId: function () { return Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); },
            // timers
            later: later, bot: bot, stop: stopAll, clockStart: clockStart, clockStop: clockStop, clockHtml: clockHtml, left: function () { return left; }, tick: tick,
            // the end
            endRow: endRow, endBoard: endBoard, endHtml: endHtml, record: record, stats: stats,
            // test hooks (scripts/game-kit-qa.cjs and each game's own test)
            _music: function () { return { on: !!(bgm && !bgm.paused), vol: bgm ? bgm.volume : 0, loop: !!(bgm && bgm.loop), src: bgm ? bgm.src : '' }; },
            _ducks: function () { return ducks; },
            _clock: function (sec, ms) { TURN = sec; if (ms != null) TICK = ms; },
            _bots: function (lo, hi) { BOTMS = [lo, hi]; }
        };
        all[P] = K;
        return K;
    }
    window.GameKit = { create: create, all: all, esc: esc, tt: tt, VOL: VOL, DUCK: DUCK, cues: Object.keys(CUES), version: 1 };
})();
