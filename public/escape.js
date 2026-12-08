/* V101.455 🔦 Half-Lit Room · co-op escape, game 13 — stage 2: 🤖 solo with Pip on the 🧰 game kit (game-kit.js). Owner approved
   2026-12-03 (docs/features/escape.md), "start stage 2" 2026-12-04. Opens at LV.9 (game-lock.js).
   V101.456 stage 3 ("start stage 3" 2026-12-04): 🤖 Solo │ 🌐 Friends — rooms of 2–4 (escape-online.js + functions/room-escape.js);
   the same panels draw the room as this phone may see it (ESC.live: my share only, the server clock, faces + 👀 ✅ ❓ pings,
   ⤵ take a quiet player's clues, 🏳 leave); game_plays mode 'live<n>-l<lv>', every player still in the room logs the team's time.
   The lights in a small room have failed: each phone lights only part of the clues. Solo = you + 🤖 Pip, who holds the other half
   and answers fixed question chips (no free text, no AI; Pip never lies — EscapeGen.pip over Pip's own share, never the answer).
   One room = 🥄 3 puzzle locks + 🚪 · 🥄🥄 / 🥄🥄🥄 4 + 🚪, opened in order (escape-gen.js makes them from a seed). One clock for the room:
   🥄 10:00 · 🥄🥄 12:00 · 🥄🥄🥄 14:00 (it stands still while ❓ is open); 💡 3 a game, ≤ 2 a lock, −1:00 each (grey under 1:00); a
   wrong answer −0:30 and the input rests 3 s; 0:00 = lights out (lost), the end shows only the answer of the lock in progress.
   Pip by level: 🥄 says its whole half when a lock opens (and offers a hint after 2:00) · 🥄🥄 one card a tap, ~1 s · 🥄🥄🥄 yes / no
   chips only, ~2 s. Every opened lock drops a 🔑 digit on one phone (you, Pip, you, Pip); the door wants them in the plate's order.
   No pts, no beri. Kept (kit key 'esc'): escLevel, escSound, escTourSeen, escStats ('2p-l<lv>' = solo per level), escLast.
   game_plays: game 'escape', mode 'solo-l<lv>', rounds = locks reached, score = seconds used incl. penalties (lights out = the
   limit), win 'w' | 'l', res a lock = L B F G S T O D + x a wrong answer + h a hint + ! open at the time out.
   🏆 one board per level: escape1 / escape2 / escape3 (fastest escape). window.escapeOpen (never window.escape, a built-in), window.ESC.
   Stage 3 seam: every panel is drawn from what this phone may see (lockSeen: the shared part, my clues, my 🔑) and every move goes
   through act.* (try / hint), so a room client (EscOnline, spec.net) can feed the same screens from the referee.
   V101.499 the 🎬 step tutorial (escape-anim.js, ESCAnim on game-tutor.js; owner-approved script 2026-12-09, docs/features/escape-tutorial.md)
   paints this same room through ESC._demo from its own fixed demo state — the first open (escAnimSeen) shows it paused on step 1; ❓
   replays it outside a game (mid-game ❓ keeps the one-page tour); never over a 🌐 friends room. While it shows, the room's buttons only
   knock on it: no clock runs, no game_plays row, nothing in escStats / escLast. */
(function () {
    'use strict';
    if (!window.GameKit || !window.EscapeGen) return;
    var E = window.EscapeGen, g = null, ui = null, demo = null;   // demo: V101.499 the step tutorial (escape-anim.js) while it shows
    var PIPMS = [250, 1000, 2000], REST = 3000, OFFER = 120000, HINTS = 3, PEN_X = 30, PEN_H = 60;
    var PIP = ['Pip', '2241035'];
    var COLS = ['R', 'Y', 'G', 'B', 'P'], CEMO = { R: '🔴', Y: '🟡', G: '🟢', B: '🔵', P: '🟣' };
    var OUTL = ['○ circle', '△ triangle', '◇ diamond', '⌂ house', '∪ cup'], STRK = ['↑', '→', '↓', '←'];
    var LV = ['🥄', '🥄🥄', '🥄🥄🥄'];
    var HEAD = { T1: 'set the lamps', T2: 'find each symbol’s number', T3: 'where does the walk end?', T4: 'type the 4-digit code', T5: 'flip switches to reach the target', T6: 'what is number 5?', T7: 'build the lonely tile', T8: 'the 🔑 digits in the plate’s order' };
    function cl(i) { return CEMO[COLS[i]] + COLS[i]; }
    function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

    var M = '#escModal';
    var CSS = M + ' .esc-rd{font-size:.72em;font-weight:800;color:#fcd34d;white-space:nowrap;margin-right:2px}'
        + M + ' .esc-duo{display:flex;align-items:center;justify-content:center;gap:8px;font-weight:800;font-size:.85em}' + M + ' .esc-duo span{color:#a8a29e}'
        + M + ' .esc-bar{display:flex;align-items:center;gap:6px;min-width:0}' + M + ' .esc-strip{display:flex;gap:2px;flex:none}'
        + M + ' .esc-strip i{font-style:normal;width:24px;height:26px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;font-size:.85em;background:#1c1917;border:1px solid #3a332c}'
        + M + ' .esc-strip i.now{border-color:#fbbf24;box-shadow:0 0 8px rgba(251,191,36,.6);background:#3a2a10}' + M + ' .esc-strip i.ok{background:#14301f;border-color:#22c55e}'
        + M + ' .esc-clk{flex:1;min-width:0}' + M + ' .esc-hb{border:1px solid #3a332c;background:#1c1917;color:#fde68a;border-radius:12px;padding:0 8px;min-height:40px;font-weight:900;white-space:nowrap;flex:none}' + M + ' .esc-hb:disabled{opacity:.4;cursor:default}'
        + M + ' .esc-ph{font-weight:900;font-size:.82em;color:#fde68a;letter-spacing:.04em}' + M + ' .esc-ph small{color:#a8a29e;font-weight:700;letter-spacing:0;text-transform:none}'
        + M + ' .esc-sn{font-size:.74em;color:#a8a29e;font-weight:700;margin-top:-6px}'
        + M + ' .esc-torch{border-radius:14px;padding:8px 10px;background:radial-gradient(ellipse at 20% 0%,rgba(251,191,36,.22),rgba(28,25,23,.95) 70%);border:1px solid #57472c}'
        + M + ' .esc-torch>b{display:block;font-size:.68em;letter-spacing:.1em;color:#fbbf24;margin-bottom:3px}'
        + M + ' .esc-torch ul{margin:0;padding:0 0 0 16px;font-size:.84em;line-height:1.45;color:#fafaf9}' + M + ' .esc-torch li.h{list-style:none;margin-left:-16px;font-weight:900;color:#fde68a;font-size:.9em;margin-top:2px}'
        + M + ' .esc-in{display:flex;flex-direction:column;gap:6px;align-items:stretch}'
        + M + ' .esc-row{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px}'
        + M + ' .esc-k{min-width:0;min-height:48px;border-radius:12px;border:1px solid #3a332c;background:#1c1917;color:#fafaf9;font-weight:900;font-size:1em;padding:2px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}'
        + M + ' .esc-k small{font-size:.62em;color:#a8a29e;font-weight:700}' + M + ' .esc-k.on{background:#b45309;border-color:#fbbf24;color:#fff}' + M + ' .esc-k.fix{box-shadow:0 0 0 2px #fbbf24}' + M + ' .esc-k:disabled{opacity:.5;cursor:default}'
        + M + ' .esc-try{border:0;border-radius:14px;background:#b45309;color:#fff;font-weight:900;padding:10px;min-height:48px;font-size:1em}' + M + ' .esc-try:disabled{opacity:.45;cursor:default}'
        + M + ' .esc-msg{font-size:.84em;font-weight:800;text-align:center;min-height:1.2em;color:#fde68a}' + M + ' .esc-msg.no{color:#fca5a5}' + M + ' .esc-msg.ok{color:#86efac}'
        + M + ' .esc-wx{color:#fca5a5;font-weight:900;font-size:.8em;margin-left:6px}'
        + M + ' .esc-hints{display:flex;flex-direction:column;gap:3px;font-size:.8em;font-weight:700;color:#fde68a}'
        + M + ' .esc-pat{display:flex;gap:4px;align-items:center;font-size:.8em;font-weight:800;color:#d6c7a1}' + M + ' .esc-pat>span:first-child{width:52px;flex:none}'
        + M + ' .esc-pat i{font-style:normal;flex:1;min-width:0;text-align:center;border-radius:8px;padding:3px 0;background:#1c1917;border:1px solid #3a332c;color:#a8a29e}' + M + ' .esc-pat i.on{background:#fbbf24;color:#1c1917;border-color:#fbbf24}' + M + ' .esc-pat i.ring{box-shadow:0 0 0 2px #f472b6}'
        + M + ' .esc-map{display:grid;grid-template-columns:14px repeat(5,minmax(0,1fr));gap:0;align-items:stretch}'
        + M + ' .esc-map>span{font-size:.7em;font-weight:800;color:#a8a29e;text-align:center;align-self:center}'
        + M + ' .esc-t{min-height:44px;display:flex;align-items:center;justify-content:center;font-size:1.15em;background:#1c1917;border:1px solid #2c2620;color:#fafaf9;position:relative}'
        + M + ' .esc-t.wr{border-right:4px solid #f59e0b}' + M + ' .esc-t.wd{border-bottom:4px solid #f59e0b}' + M + ' .esc-t.st{color:#fbbf24}' + M + ' .esc-t.ring{box-shadow:inset 0 0 0 3px #f472b6}'
        + M + ' .esc-gl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}' + M + ' .esc-gl>div{display:flex;gap:6px;align-items:center;background:#1c1917;border:1px solid #3a332c;border-radius:10px;padding:4px 6px;min-width:0}'
        + M + ' .esc-gl small{font-size:.66em;color:#d6c7a1;font-weight:700;line-height:1.25;min-width:0}' + M + ' .esc-gl svg{flex:none}'
        + M + ' .esc-strp{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}' + M + ' .esc-strp>div{min-height:44px;border-radius:10px;background:#1c1917;border:1px solid #3a332c;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:1.05em}'
        + M + ' .esc-strp small{font-size:.6em;color:#a8a29e;font-weight:700}' + M + ' .esc-strp .torn{color:#57534e;letter-spacing:-2px}' + M + ' .esc-strp .ask{border-color:#fbbf24;color:#fbbf24}'
        + M + ' .esc-tiles{display:flex;flex-wrap:wrap;gap:5px}' + M + ' .esc-tile{display:inline-flex;align-items:center;gap:2px;padding:4px 7px;border-radius:9px;background:#292524;border:1px solid #44403c;font-weight:900;font-size:.86em}'
        + M + ' .esc-keys{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}'
        + M + ' .esc-code{display:flex;gap:6px;justify-content:center}' + M + ' .esc-code i{font-style:normal;width:40px;height:44px;border-radius:10px;border:1px solid #57472c;background:#1c1917;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:1.3em;color:#fde68a}'
        + M + ' .esc-pip{display:flex;flex-direction:column;gap:6px;border-top:1px solid #3a332c;padding-top:8px}'
        + M + ' .esc-bub{display:flex;gap:8px;align-items:flex-start;font-size:.86em;font-weight:700;line-height:1.4}' + M + ' .esc-bub>div{background:#292524;border:1px solid #44403c;border-radius:4px 14px 14px 14px;padding:6px 10px;min-width:0;flex:1;overflow-wrap:anywhere}'
        + M + ' .esc-bub q{display:block;font-size:.85em;color:#a8a29e;quotes:none;margin-bottom:1px}'
        + M + ' .esc-chips{display:flex;flex-wrap:wrap;gap:5px;max-height:94px;overflow-y:auto}'
        + M + ' .esc-chip{border:1px solid #57472c;background:#1c1917;color:#fde68a;border-radius:999px;padding:6px 11px;min-height:40px;font-weight:800;font-size:.8em;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}'
        + M + ' .esc-chip.on{background:#b45309;color:#fff;border-color:#fbbf24}' + M + ' .esc-chip:disabled{opacity:.45;cursor:default}'
        + M + ' .esc-qp{display:flex;flex-direction:column;gap:5px;background:#1c1917;border:1px solid #3a332c;border-radius:12px;padding:6px}'
        + M + ' .esc-qp .lab{font-size:.68em;font-weight:900;color:#a8a29e;letter-spacing:.06em}' + M + ' .esc-qp .opts{display:flex;flex-wrap:wrap;gap:4px}'
        + M + ' .esc-qp .opts button{min-width:40px;min-height:40px;border-radius:10px;border:1px solid #3a332c;background:#292524;color:#fafaf9;font-weight:800;font-size:.85em;padding:2px 6px}' + M + ' .esc-qp .opts button.on{background:#b45309;border-color:#fbbf24}'
        + M + ' .esc-tok{font-size:.85em;font-weight:900;color:#fde68a}' + M + ' .esc-tok small{color:#a8a29e;font-weight:700}'
        + M + ' .esc-ask{display:flex;gap:6px;align-items:center;justify-content:center;font-weight:800;font-size:.86em}' + M + ' .esc-ask button{border-radius:12px;min-height:44px;padding:0 14px;font-weight:900;border:1px solid #3a332c;background:#1c1917;color:#fafaf9}' + M + ' .esc-ask button.y{background:#b45309;border-color:#fbbf24;color:#fff}'
        + M + ' .esc-locks{display:flex;flex-direction:column;gap:4px}' + M + ' .esc-locks>div{display:flex;gap:8px;align-items:center;background:#1c1917;border:1px solid #3a332c;border-radius:10px;padding:5px 10px;font-weight:800;font-size:.85em}'
        + M + ' .esc-locks .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' + M + ' .esc-locks .tm{color:#fde68a;white-space:nowrap}' + M + ' .esc-locks .mk{color:#fca5a5;white-space:nowrap;font-size:.9em}' + M + ' .esc-locks>div.bang{border-color:#ef4444}'
        + M + ' .esc-res{border-radius:14px;padding:12px 10px;text-align:center;font-weight:900;font-size:1.15em;background:#1c1917;color:#fafaf9}' + M + ' .esc-res.win{background:radial-gradient(ellipse at 50% 0%,rgba(251,191,36,.35),#1c3a2a 75%);color:#fef3c7}' + M + ' .esc-res.out{background:#0a0a0a;color:#a8a29e;border:1px solid #292524}'
        + M + ' .esc-res small{display:block;font-weight:700;font-size:.72em;color:#d6c7a1;margin-top:3px}' + M + ' .esc-ans{font-size:.84em;font-weight:800;color:#fde68a;text-align:center;background:#1c1917;border:1px dashed #57472c;border-radius:12px;padding:8px}'
        + M + ' .esc-pen{font-size:.78em;color:#a8a29e;text-align:center;font-weight:700}'
        + M + ' .esc-team{border-top:0;padding-top:0;border-bottom:1px solid #3a332c;padding-bottom:8px}' + M + ' .esc-mates{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px}'
        + M + ' .esc-mate{display:flex;flex-direction:column;align-items:center;gap:1px;min-width:0;font-size:.72em;font-weight:800;color:#fafaf9;line-height:1.2}' + M + ' .esc-mate .fr{position:relative;display:inline-flex;border-radius:50%;box-shadow:0 0 0 2px #3a332c}'
        + M + ' .esc-mate.me .fr{box-shadow:0 0 0 2px #fbbf24}' + M + ' .esc-mate.away .fr,' + M + ' .esc-mate.gone .fr{opacity:.45}' + M + ' .esc-mate .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' + M + ' .esc-mate small{color:#a8a29e;font-weight:700;min-height:1.2em;white-space:nowrap}'
        + M + ' .esc-mate .png{position:absolute;right:-8px;top:-8px;font-style:normal;font-size:1.25em;background:#292524;border:1px solid #fbbf24;border-radius:50%;width:24px;height:24px;display:flex;align-items:center;justify-content:center}'
        + M + ' .esc-pings{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}' + M + ' .esc-pings .esc-chip{padding:6px 4px;text-align:center}'
        + M + ' .esc-take{border:1px dashed #fbbf24;background:#292524;color:#fde68a;border-radius:12px;min-height:44px;padding:4px 10px;font-weight:800;font-size:.82em;white-space:normal}'
        + M + ' .esc-t.dk{color:#44403c;background:#0c0a09}'
        + '@media (max-width:359px){' + M + ' .esc-strip i{width:21px;height:24px;font-size:.78em}' + M + ' .esc-hb{padding:0 6px}' + M + ' .esc-chip{padding:5px 9px;font-size:.76em}' + M + ' .esc-code i{width:36px}' + M + ' .esc-gl{grid-template-columns:minmax(0,1fr)}}';

    var K = GameKit.create({
        key: 'esc', game: 'escape', name: 'Half-Lit Room', icon: '🔦', th: 'ห้องครึ่งแสง', ko: '반쯤 밝은 방', css: CSS,
        theme: { bg: '#0c0a09', card: '#1c1917', line: '#3a332c', accent: '#b45309', hi: '#fbbf24', title: '#fde68a', text: '#e7e5e4', soft: '#d6c7a1', mute: '#a8a29e', ink: '#fafaf9' },
        rule: ['Each phone lights only half the room.<br>Talk, open every lock, find the door.', 'แต่ละเครื่องส่องเห็นแค่ครึ่งห้อง · คุยกัน ไขกุญแจทุกอัน แล้วหาประตู', '휴대폰마다 방의 절반만 비춰요 · 대화하고, 모든 자물쇠를 열고, 문을 찾으세요'],
        tour: [
            ['หนีออกจากห้องด้วยกัน ไขกุญแจให้ครบก่อนหมดเวลา', 'Escape the room together: open every lock before the clock runs out', '함께 방을 탈출하세요: 시간이 끝나기 전에 모든 자물쇠를 여세요'],
            ['แต่ละเครื่องเห็นคำใบ้แค่บางส่วน ต้องคุยกันเพื่อรวมคำใบ้', 'Each phone sees only part of the clues · talk to put them together', '휴대폰마다 단서의 일부만 보여요 · 대화로 단서를 맞춰 보세요'],
            ['เล่นคนเดียว พิปถือคำใบ้อีกครึ่ง แตะคำถามเพื่อถามพิป', 'Solo: Pip holds the other half · tap a question to ask Pip', '혼자 하기: 핍이 나머지 절반을 가졌어요 · 질문을 눌러 핍에게 물어보세요'],
            ['ขอคำใบ้เสียหนึ่งนาที ได้สามครั้ง ตอบผิดเสียสามสิบวินาที', '💡 Hint −1:00 (3 a game) · wrong answer −0:30', '💡 힌트 −1:00 (한 게임에 3번) · 오답 −0:30'],
            ['ทุกกุญแจที่เปิดได้ให้ตัวเลขหนึ่งตัว ประตูต้องใช้ทุกตัวเรียงให้ถูก', 'Every lock drops a 🔑 digit · the door needs them all, in order', '자물쇠마다 🔑 숫자 하나 · 문은 모든 숫자를 순서대로 원해요']],
        voice: 'escape-voice/t', music: 'assets/sounds/escape-bgm.mp3',
        seats: [2, 2], seat: 2, level: 2, levelLab: 'Level', low: 60, ticks: 10, turn: 720, bots: [PIP], back: 'lobby',
        board: function (K) { return 'escape' + (g && ui ? ui.lv : K.cfg.lv); },
        net: function () { return window.EscOnline || null; },   // 🌐 stage 3 (V101.456): escape-online.js, the 🤖 Solo │ 🌐 Friends switch
        modes: [[0, '🤖 Solo', 'Solo with Pip · เล่นคนเดียวกับพิป · 핍과 혼자'], [1, '🌐 Friends', 'Friends 2–4 · เล่นกับเพื่อน 2–4 คน · 친구 2–4명']],
        lobby: function (K) { return '<div class="esc-duo" id="esc-duo">' + K.face(0, 26) + '<b>You</b><span>+</span><b>🤖 ' + PIP[0] + '</b>' + K.face(1, 26) + '</div>'; },
        won: function (K) {
            var st = K.stats()[K.mode()];
            return st && st.n ? '<div class="esc-won" id="esc-won" title="' + K.tt('', 'หนีออกได้ ' + st.w + ' จาก ' + st.n + ' เกม (เครื่องนี้)', st.n + '판 중 ' + st.w + '번 탈출') + '">🔓 escaped ' + st.w + ' of ' + st.n + ' at ' + LV[K.cfg.lv - 1] + '</div>' : '';
        },
        note: function (K) {
            var lim = E.LIMIT[K.cfg.lv], n = K.cfg.lv === 1 ? 4 : 5;
            return '<div class="esc-note" id="esc-clock" title="' + K.tt('', 'ห้องนี้มีเวลา ' + mmss(lim) + ' นาที · ' + n + ' กุญแจ · คำใบ้เสีย 1 นาที (3 ครั้ง) · ตอบผิดเสีย 30 วินาที', '방 전체 ' + mmss(lim) + ' · 자물쇠 ' + n + '개 · 힌트 −1:00 (3번) · 오답 −0:30') + '">⏱ ' + mmss(lim) + ' for the room · ' + n + ' locks<br>💡 hint −1:00 (3) · wrong −0:30</div>';
        },
        reset: function () { quit(); g = null; ui = null; },
        start: function (K, seed) { quit(); begin(seed); },
        view: function () { if (demo) return demo.html(); return !g ? '' : ui.over ? endHtml() : roomHtml(); },
        onClose: function () { if (window.ESCAnim && ESCAnim.active()) ESCAnim.stop(true); demo = null; },   // V101.499 ✕ ends the tutorial for good (escAnimSeen)
        tutorial: function () { return !!(!g && !friends() && window.ESCAnim && ESCAnim.start()); },   // V101.499 the first open (escAnimSeen) and ❓ outside a game
        after: function () { if (demo && demo.after) demo.after(); },
        log: function (K) {
            if (!g || demo) return null;
            var done = !!ui.over, reached = done ? (ui.over === 'w' ? g.locks.length : ui.at + 1) : ui.at;
            return { id: ui.id, n: reached, done: done, mode: 'solo-l' + ui.lv, win: done ? ui.over : null, score: done ? String(ui.over === 'w' ? ui.used : g.limit) : '',
                res: ui.locks.slice(0, done ? reached : ui.at).map(resCode) };
        }
    });
    var esc = K.esc;
    function quit() { if (demo && window.ESCAnim && ESCAnim.active()) ESCAnim.stop(true); demo = null; }   // V101.499 the tutorial ends, quietly
    /** V101.499 a 🌐 friends room is open, coming (?esc=<code>) or chosen in the lobby: the tutorial stays away */
    function friends() { return !!((window.EscOnline && EscOnline.active()) || /[?&]esc=\d{4}/.test(location.search) || document.querySelector('#escModal #esc-mode-1.on')); }
    /** the room clock's seconds (the tutorial shows its own still clock) */
    function left() { return demo ? ui.clk : K.left(); }
    function resCode(r) { return r.code + new Array(r.x + 1).join('x') + new Array(r.h + 1).join('h') + (r.bang ? '!' : ''); }

    // ---- a game ----------------------------------------------------------------------------------------------------------------
    function begin(seed) {
        var lv = K.cfg.lv;
        g = E.generate(seed, lv, 1, { last: K.get('escLast') || null });
        K.put('escLast', g.first || '');
        ui = { id: K.newId(), lv: lv, seed: seed, at: 0, hintsLeft: HINTS, over: null, used: 0, recorded: false, mine: [],
            locks: g.locks.map(function (l) { return { code: l.code, name: l.name, icon: l.icon, x: 0, h: 0, sec: 0, open: false, bang: false }; }) };
        enter(0);
        K.clockStart(out, g.limit, g.limit);
    }
    function lock() { return g && g.locks[ui.at]; }
    /** what this phone may see of the active lock (stage 3: the room client gives the same shape) */
    function lockSeen() {
        var l = lock();
        if (g.live) return { lock: l, mine: l.clues || [], lines: l.lines || [] };   // 🌐 my hand doc: only my seat(s)' clues
        return { lock: l, mine: l.clues.filter(function (c) { return c.seat === 0; }), lines: l.seats[0].lines };
    }
    function enter(k) {
        ui.at = k; var l = g.locks[k];
        ui.L = { start: k === 0 ? g.limit : K.left(), h: 0, inp: freshInput(l), msg: '', tone: '', rest: false, hints: [], fix: {}, card: 0, pick: null, pipRead: null, tried: null, confirm: false, offer: false };
        ui.view = E.pipView(l); ui.busy = false;
        if (ui.lv === 1) { ui.bubble = { q: '', a: chatty(l) }; var at = k; K.later(function () { if (g && !ui.over && ui.at === at && ui.hintsLeft > 0 && ui.L.h < 2) { ui.L.offer = true; ui.bubble = { q: '', a: 'Want a hint? (−1:00)' }; K.render(); } }, OFFER); }
        else ui.bubble = { q: '', a: k === 0 ? 'Ask me — I hold the other half.' : 'Next lock. Ask me.' };
    }
    /** 🥄 Pip says its whole half when a lock opens */
    function chatty(l) {
        var v = ui.view, a = E.pip(v, 'all', {});
        if (a) return a.text;
        if (l.t === 'T8') { var t = E.pip(v, 'tokens', {}).text, p = E.pip(v, 'plate', {}); return t + (p && p.val ? ' · ' + p.text : ''); }
        return 'My cards: ' + l.seats[1].lines.join(' · ');
    }
    function freshInput(l) {
        var s = l.shared;
        if (l.t === 'T1') return { lamps: arr(s.lamps, -1) };
        if (l.t === 'T2') return { v: arr(s.symbols.length, 0) };
        if (l.t === 'T5') return { sw: arr(s.switches, 0) };
        if (l.t === 'T7') return { c: -1, s: -1, n: 0 };
        if (l.t === 'T3') return { sym: null };
        return { d: '' };
    }
    function arr(n, v) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; }
    function out() { lightsOut(); }
    function lightsOut() {
        if (!g || ui.over) return;
        K.clockStop(); ui.over = 'l'; ui.locks[ui.at].bang = true; ui.used = g.limit;
        if (!ui.recorded) { ui.recorded = true; K.record(false); }
        K.cue('lose'); K.render();
    }
    /** a penalty takes seconds off the room clock at once; 0 = lights out (rule 8) */
    function penalty(sec) {
        var l = K.left() - sec;
        if (l <= 0) { K.clockStop(); lightsOut(); return false; }
        K.clockStart(out, l, g.limit); return true;
    }
    function opened() {
        var l = lock(), r = ui.locks[ui.at];
        r.open = true; r.sec = Math.max(0, ui.L.start - K.left());
        if (l.token) { if (l.token.seat === 0) ui.mine.push(l.token); }
        if (ui.at === g.locks.length - 1) {
            K.clockStop(); ui.over = 'w'; ui.used = g.limit - K.left();
            if (!ui.recorded) { ui.recorded = true; K.record(true); }
            K.cue('win'); K.render(); return;
        }
        var tok = l.token ? ' · 🔑 ' + l.token.colour + (l.token.seat === 0 ? ' ' + l.token.digit + ' drops on your phone' : ' drops on ' + PIP[0] + '’s phone') : '';
        K.cue('win');
        enter(ui.at + 1);
        ui.L.msg = '✅ Lock ' + ui.at + ' open' + tok; ui.L.tone = 'ok';
        K.render();
    }

    // ---- moves (stage 3: the same calls go to the referee) ------------------------------------------------------------------------
    var act = {
        try: function (ans) {
            if (demo) return;
            if (!g || ui.over || ui.L.rest || ans == null || ans === '') return;
            if (g.live) return liveAct('try', { lock: ui.at, answer: String(ans) });   // 🌐 only the referee checks
            var l = lock();
            if (E.check(l, ans)) return opened();
            var r = ui.locks[ui.at]; r.x++;
            if (l.t === 'T5') ui.L.tried = triedPattern(l, ans);
            ui.L.msg = '✗ Not yet · −0:30'; ui.L.tone = 'no'; ui.L.rest = true; K.cue('no');
            if (!penalty(PEN_X)) return;
            var at = ui.at, L = ui.L;
            K.later(function () { if (g && !ui.over && ui.at === at && ui.L === L) { L.rest = false; if (L.tone === 'no') L.msg = ''; K.render(); } }, REST);
            K.render();
        },
        hint: function () {
            if (demo || !hintOk()) return;
            if (g.live) { ui.L.confirm = false; return liveAct('hint', { lock: ui.at, k: ui.L.h + 1 }); }   // 🌐 k = 1 or 2: the same k twice costs once
            var l = lock(), L = ui.L, h = l.hints[L.h];
            ui.hintsLeft--; L.h++; ui.locks[ui.at].h = L.h; L.confirm = false; L.offer = false;
            L.hints.push(h.text); reveal(l, h.reveal); K.cue('call');
            if (!penalty(PEN_H)) return;
            K.render();
        }
    };
    function hintOk() { return !!(g && !ui.over && ui.hintsLeft > 0 && ui.L.h < 2 && left() >= 60 && !ui.sending && !(g.live && lock().wait)); }
    function reveal(l, r) {
        if (!r) return; var L = ui.L;
        if (l.t === 'T1') { L.inp.lamps[r.lamp - 1] = COLS.indexOf(r.colour); L.fix.lamp = r.lamp - 1; }
        else if (l.t === 'T2') { var i = l.shared.symbols.indexOf(r.symbol); L.inp.v[i] = r.value; L.fix.sym = i; }
        else if (l.t === 'T3') L.fix.tile = r.tile;
        else if (l.t === 'T5') { if (r.switch) { L.inp.sw[r.switch - 1] = 1; L.fix.sw = r.switch - 1; } if (r.lamps) L.fix.lamps = r.lamps; }
        else if (l.t === 'T6') L.fix.num3 = r.value;
        else if (l.t === 'T7') { L.inp.c = COLS.indexOf(r.colour); L.fix.c = L.inp.c; }
        else if (l.t === 'T4' || l.t === 'T8') L.fix.first = String(r.digit);
    }
    function triedPattern(l, ans) {
        var p = l.shared.start;
        l.clues.forEach(function (c) { if (ans.charAt(c.sw) === '1') p ^= c.mask; });
        return p;
    }

    // ---- 🤖 Pip's chips ---------------------------------------------------------------------------------------------------------
    /** the chips under the lock: { id, label, chip, args: [{ k, lab, opts: [[value, text]] }], seq, fixed } */
    function chips(l) {
        var lv = ui.lv, s = l.shared, out = [], i;
        var colours = function (n) { var o = []; for (var c = 0; c < n; c++) o.push([c, cl(c)]); return o; };
        var nums = function (n, f) { var o = []; for (var q = 0; q < n; q++) o.push([q, f ? f(q) : String(q + 1)]); return o; };
        if (l.t === 'T1') {
            if (lv === 1) out.push({ id: 'all', label: 'Read me your cards', chip: 'all' });
            if (lv < 3) out.push({ id: 'card', label: 'Read me a card', chip: 'card', seq: true });
            out.push({ id: 'where', label: 'Where can … go?', chip: 'where', args: [{ k: 'colour', lab: 'COLOUR', opts: colours(s.palette.length) }] });
            out.push({ id: 'can', label: 'Can lamp … be …?', chip: 'can', args: [{ k: 'lamp', lab: 'LAMP', opts: nums(s.lamps) }, { k: 'colour', lab: 'COLOUR', opts: colours(s.palette.length) }] });
        } else if (l.t === 'T2') {
            var sy = s.symbols.map(function (x, j) { return [j, x]; });
            if (lv === 1) out.push({ id: 'all', label: 'Read me your shelves', chip: 'all' });
            if (lv < 3) out.push({ id: 'shelf', label: 'Read me a shelf', chip: 'shelf', seq: true });
            out.push({ id: 'heavier', label: 'Is … heavier than …?', chip: 'heavier', args: [{ k: 'a', lab: 'IS', opts: sy }, { k: 'b', lab: 'HEAVIER THAN', opts: sy }] });
            out.push({ id: 'odd', label: 'Is … odd?', chip: 'odd', args: [{ k: 'a', lab: 'SYMBOL', opts: sy }] });
        } else if (l.t === 'T3') {
            if (lv === 1) out.push({ id: 'all', label: 'Read me the route', chip: 'all' });
            if (lv === 2) out.push({ id: 'next', label: 'Next move', chip: 'move', seq: true });
            if (lv === 3) { out.push({ id: 'move', label: 'Move …?', chip: 'move', args: [{ k: 'k', lab: 'MOVE', opts: nums(s.moves) }] }); out.push({ id: 'facing', label: 'Where do I start facing?', chip: 'facing' }); }
        } else if (l.t === 'T4') {
            if (lv === 1) out.push({ id: 'what', label: 'What is this glyph?', chip: 'what', args: [{ k: 'pos', lab: 'MY GLYPH', opts: nums(4, function (q) { return 'Glyph ' + (q + 1); }) }] });
            else {
                var a = [{ k: 'o', lab: 'OUTLINE', opts: OUTL.map(function (x, j) { return [j, x]; }) }, { k: 's', lab: 'STROKE POINTS', opts: STRK.map(function (x, j) { return [j, x]; }) }, { k: 'd', lab: 'DOT', opts: [[0, 'inside'], [1, 'outside']] }];
                if (lv === 3) a.push({ k: 'f', lab: 'FILLED?', opts: [[0, 'hollow'], [1, 'filled']] });
                out.push({ id: 'describe', label: 'Describe a glyph', chip: 'describe', args: a });
            }
        } else if (l.t === 'T5') {
            if (lv < 3) out.push({ id: 'flips', label: 'What does switch … flip?', chip: 'flips', args: [{ k: 'k', lab: 'SWITCH', opts: nums(s.switches) }] });
            else out.push({ id: 'flipLamp', label: 'Does switch … flip lamp …?', chip: 'flipLamp', args: [{ k: 'k', lab: 'SWITCH', opts: nums(s.switches) }, { k: 'x', lab: 'LAMP', opts: nums(s.lamps, function (q) { return 'ABCDEF'.charAt(q); }) }] });
        } else if (l.t === 'T6') {
            if (lv === 1) out.push({ id: 'all', label: 'Read me your numbers', chip: 'all' });
            out.push({ id: 'num', label: lv === 3 ? 'Read me one number' : 'What is number …?', chip: 'num', args: [{ k: 'k', lab: 'NUMBER', opts: nums(s.length) }] });
            if (lv === 3) out.push({ id: 'bigger', label: 'Is number … bigger than …?', chip: 'bigger', args: [{ k: 'k', lab: 'IS NUMBER', opts: nums(s.length) }, { k: 'j', lab: 'BIGGER THAN', opts: nums(s.length) }] });
        } else if (l.t === 'T7') {
            if (lv === 1) out.push({ id: 'all', label: 'Read me your tiles', chip: 'all' });
            out.push({ id: 'have', label: 'Do you have this? (the pad’s tile)', chip: 'have', pad: true });
        } else if (l.t === 'T8') {
            out.push({ id: 'tokens', label: 'What are your 🔑?', chip: 'tokens' });
            if (lv < 3) out.push({ id: 'plate', label: 'Read me the plate', chip: 'plate' });
            else out.push({ id: 'kth', label: 'Which colour goes …?', chip: 'kth', args: [{ k: 'k', lab: 'PLACE', opts: nums(s.digits, function (q) { return ['1st', '2nd', '3rd', '4th'][q]; }) }] });
        }
        for (i = 0; i < out.length; i++) out[i].n = i;
        return out;
    }
    function chipById(id) { return chips(lock()).filter(function (c) { return c.id === id; })[0]; }
    function padTile() { var p = ui.L.inp; return p.c >= 0 && p.s >= 0 && p.n > 0 ? { c: p.c, s: p.s, num: p.n } : null; }
    var PIPC = {
        tap: function (id) {
            if (demo) return demo.tap && demo.tap('chip', id);
            if (!g || ui.over || ui.busy) return;
            var c = chipById(id); if (!c) return;
            if (c.args) { ui.L.pick = ui.L.pick && ui.L.pick.id === id ? null : { id: id, a: {} }; K.cue('tap'); K.render(); return; }
            if (c.seq) return ask(c, c.chip === 'move' ? { k: ui.L.card++ % lock().shared.moves } : { i: ui.L.card++ });
            if (c.pad) { var t = padTile(); if (!t) { ui.bubble = { q: c.label, a: 'Build a tile on the pad first.' }; K.render(); return; } return ask(c, t); }
            ask(c, {});
        },
        arg: function (k, v) { if (demo) return demo.tap && demo.tap('arg', { k: k, v: v }); if (!ui || !ui.L.pick) return; ui.L.pick.a[k] = v; K.cue('tap'); K.render(); },
        ask: function () {
            if (demo) return demo.tap && demo.tap('ask');
            var p = ui && ui.L.pick, c = p && chipById(p.id); if (!c || ui.busy) return;
            if (!c.args.every(function (a) { return p.a[a.k] != null; })) return;
            var a = {}; Object.keys(p.a).forEach(function (k) { a[k] = p.a[k]; });
            if (c.chip === 'what') { var gl = lockSeen().mine.filter(function (x) { return x.kind === 'code' && x.pos === a.pos; })[0].g; a = { o: gl.o, s: gl.s, d: gl.d }; }
            ui.L.pick = null; ask(c, a, p.a);
        }
    };
    function question(c, a, raw) {
        var l = lock(); raw = raw || a;
        if (c.chip === 'where') return 'Where can ' + cl(a.colour) + ' go?';
        if (c.chip === 'can') return 'Can lamp ' + (a.lamp + 1) + ' be ' + cl(a.colour) + '?';
        if (c.chip === 'heavier') return 'Is ' + l.shared.symbols[a.a] + ' heavier than ' + l.shared.symbols[a.b] + '?';
        if (c.chip === 'odd') return 'Is ' + l.shared.symbols[a.a] + ' odd?';
        if (c.chip === 'move' && !c.seq) return 'Move ' + (a.k + 1) + '?';
        if (c.chip === 'what') return 'What is glyph ' + (raw.pos + 1) + '?';
        if (c.chip === 'describe') return OUTL[a.o] + ' · stroke ' + STRK[a.s] + ' · dot ' + (a.d ? 'outside' : 'inside') + (a.f != null ? ' · ' + (a.f ? 'filled' : 'hollow') : '') + '?';
        if (c.chip === 'flips') return 'What does switch ' + (a.k + 1) + ' flip?';
        if (c.chip === 'flipLamp') return 'Does switch ' + (a.k + 1) + ' flip lamp ' + 'ABCDEF'.charAt(a.x) + '?';
        if (c.chip === 'num') return 'What is number ' + (a.k + 1) + '?';
        if (c.chip === 'bigger') return 'Is number ' + (a.k + 1) + ' bigger than number ' + (a.j + 1) + '?';
        if (c.chip === 'have') return 'Do you have ' + cl(a.c) + ' ' + lock().shared.shapes[a.s] + ' ' + a.num + '?';
        if (c.chip === 'kth') return 'Which colour goes ' + ['1st', '2nd', '3rd', '4th'][a.k] + '?';
        return c.label;
    }
    /** Pip answers from its own share only (EscapeGen.pip over pipView: no answer in it), after a short think by level */
    function ask(c, a, raw) {
        var l = lock(), at = ui.at, L = ui.L, q = question(c, a, raw);
        ui.lastAsk = { chip: c.chip, a: a };
        ui.busy = true; L.offer = false; ui.bubble = { q: q, a: '…' }; K.cue('tap'); K.render();
        K.later(function () {
            if (!g || ui.over || ui.at !== at) { if (ui) ui.busy = false; return; }
            var r = E.pip(ui.view, c.chip, a) || { text: 'My cards don’t say.', val: null };
            if (l.t === 'T6' && ui.lv === 3 && c.chip === 'num' && r.val != null) {   // 🥄🥄🥄: Pip reads only one of its two numbers
                if (L.pipRead == null) L.pipRead = a.k;
                else if (L.pipRead !== a.k) r = { text: 'I read you number ' + (L.pipRead + 1) + ' already — I’ll read only one. Ask me yes / no.', val: null };
            }
            ui.busy = false; ui.bubble = { q: q, a: r.text }; K.cue('say'); K.render();
        }, PIPMS[ui.lv - 1]);
    }

    // ---- input taps -------------------------------------------------------------------------------------------------------------
    var IN = {   // V101.499 while the tutorial shows, every tap only knocks on it (demo.tap)
        lamp: function (i) { if (demo) return demo.tap && demo.tap('lamp', i); var L = ui.L, l = lock(); if (L.rest || L.fix.lamp === i) return; var n = l.shared.palette.length, v = L.inp.lamps[i]; L.inp.lamps[i] = v + 1 >= n ? -1 : v + 1; K.cue('tap'); K.render(); },
        wheel: function (i, d) { if (demo) return demo.tap && demo.tap('wheel', { i: i, d: d }); var L = ui.L; if (L.rest || L.fix.sym === i) return; var v = L.inp.v[i] + d; L.inp.v[i] = v < 1 ? 9 : v > 9 ? 1 : v; K.cue('tap'); K.render(); },
        sym: function (j) { if (demo) return demo.tap && demo.tap('sym', j); var L = ui.L; if (L.rest) return; L.inp.sym = lock().shared.pad[j]; K.cue('tap'); K.render(); },
        sw: function (i) { if (demo) return demo.tap && demo.tap('sw', i); var L = ui.L; if (L.rest || L.fix.sw === i) return; L.inp.sw[i] = 1 - L.inp.sw[i]; L.tried = null; K.cue('tap'); K.render(); },
        tile: function (k, v) { if (demo) return demo.tap && demo.tap('tile', { k: k, v: v }); var L = ui.L; if (L.rest || (k === 'c' && L.fix.c != null)) return; L.inp[k] = L.inp[k] === v ? (k === 'n' ? 0 : -1) : v; K.cue('tap'); K.render(); },
        key: function (d) { if (demo) return demo.tap && demo.tap('key', d); var L = ui.L, max = keyMax(lock()); if (L.rest) return; if (d === 'del') L.inp.d = L.inp.d.slice(0, -1); else if (L.inp.d.length < max) L.inp.d += d; K.cue('tap'); K.render(); },
        go: function () { if (demo) return demo.tap && demo.tap('go'); var a = answerOf(lock()); if (a != null) act.try(a); },
        hint: function () { if (demo) return demo.tap && demo.tap('hint'); if (!hintOk()) return; ui.L.confirm = true; K.render(); },
        hintNo: function () { if (demo) return demo.tap && demo.tap('hintNo'); ui.L.confirm = false; K.render(); },
        hintYes: function () { if (demo) return demo.tap && demo.tap('hintYes'); act.hint(); }
    };
    function keyMax(l) { return l.t === 'T4' ? 4 : l.t === 'T8' ? l.shared.digits : 3; }
    /** the answer the input holds now, or null when it is not complete */
    function answerOf(l) {
        var p = ui.L.inp;
        if (l.t === 'T1') return p.lamps.every(function (x) { return x >= 0; }) ? p.lamps.map(function (x) { return COLS[x]; }).join('') : null;
        if (l.t === 'T2') return p.v.every(function (x) { return x > 0; }) ? p.v.join('') : null;
        if (l.t === 'T3') return p.sym;
        if (l.t === 'T5') return p.sw.join('');
        if (l.t === 'T7') { var t = padTile(); return t ? COLS[t.c] + l.shared.shapes[t.s] + t.num : null; }
        var need = l.t === 'T6' ? 1 : keyMax(l);
        return p.d.length >= need ? p.d : null;
    }

    // ---- 🌐 friends rooms (stage 3, V101.456): escape-online.js gives the room as this phone may see it (rooms/{id} + my hand doc);
    // the same panels draw it, the moves go to the referee (functions/room-escape.js). The clock counts down to the server's deadline
    // (it never pauses); the input on each phone is its own, the shared part (hints, ✗, the rest, the lock) comes from the room.
    var LIVE = null, AWAY_MS = 45000, PING_MS = 4000;
    var PINGS = { look: ['👀', 'Look at mine', 'ดูของฉัน', '내 거 봐'], ok: ['✅', 'Got it', 'เข้าใจแล้ว', '알았어'], stuck: ['❓', 'I’m stuck', 'ติดอยู่', '막혔어'] };
    function who(u) { var p = LIVE && LIVE.room.players[u]; return u === LIVE.uid ? 'You' : (p && p.name) || '?'; }
    function seatWho(s) { var st = LIVE.room.g.seat || {}, k; for (k in st) if (st[k] === s) return k; return null; }
    function possOf(s) { var o = (LIVE.room.g.own || {})[LIVE.uid] || []; return o.indexOf(s) >= 0 ? 'your' : who(seatWho(s)) + '’s'; }
    function pface(p, sz) {
        var PA = window.PixelAvatar;
        if (p && p.px && PA && PA.ok(p.px)) return PA.face(p.px, sz, 'esc-av');
        if (p && p.pic) return '<img class="esc-av" style="width:' + sz + 'px;height:' + sz + 'px;object-fit:cover" src="' + esc(p.pic) + '" alt="" referrerpolicy="no-referrer">';
        return '<span class="esc-av" style="width:' + sz + 'px;height:' + sz + 'px">' + esc(((p && p.name) || '?').slice(0, 1)) + '</span>';
    }
    /** my lines: one seat as dealt; seats taken over get a "Nan’s:" head */
    function linesOf(h) {
        if (h.lines.length === 1) return h.lines[0].lines;
        var out = []; h.lines.forEach(function (x) { var u = seatWho(x.seat); out.push(u === LIVE.uid ? 'Yours:' : who(u) + '’s:'); out = out.concat(x.lines); });
        return out;
    }
    /** the half maps I hold, as one map with the columns I cannot see dark */
    function mapOf(mine) {
        var ms = mine.filter(function (c) { return /^map/.test(c.part); });
        if (!ms.length) return null;
        if (ms.length === 1 && ms[0].part === 'map') return ms[0];
        var m = { start: null, walls: [], symbols: [], cols: {} };
        ms.forEach(function (c) {
            if (c.start) m.start = c.start;
            (c.walls || []).forEach(function (w) { if (m.walls.indexOf(w) < 0) m.walls.push(w); });
            m.symbols = m.symbols.concat(c.symbols || []);
            (c.part === 'mapL' ? [0, 1, 2] : c.part === 'mapR' ? [3, 4] : [0, 1, 2, 3, 4]).forEach(function (x) { m.cols[x] = 1; });
        });
        return m;
    }
    function hintText(h) { return h.tpl && h.seat != null ? h.tpl.replace('{name}', possOf(h.seat)) : h.text; }
    /** ✅ Lock n open · 🔑 🟥 7 drops on your phone (the digit shows when my hand has it) / … drops on Nan’s phone */
    function openText(m) {
        var mine = ((LIVE.room.g.own || {})[LIVE.uid] || []).indexOf(m.tokSeat) >= 0, t = ui.mine.filter(function (x) { return x.lock === m.lock; })[0];
        return '✅ Lock ' + (m.lock + 1) + ' open' + (m.colour ? ' · 🔑 ' + m.colour + (mine ? ' ' + (t ? t.digit + ' ' : '') + 'drops on your phone' : ' drops on ' + who(seatWho(m.tokSeat)) + '’s phone') : '');
    }
    /** a room event, said on every phone: ✗ · ✅ + where the 🔑 went · 💡 · ⤵ · 🏳 */
    function event(m) {
        var L = ui.L, by = m.by === LIVE.uid, name = who(m.by);
        if (m.k === 'x' && m.lock === ui.at) { L.msg = (by ? '✗ Not yet' : '✗ ' + name + ': not yet') + ' · −0:30'; L.tone = 'no'; K.cue('no'); }
        else if (m.k === 'open') { L.open = m; L.msg = openText(m); L.tone = 'ok'; K.cue('win'); }
        else if (m.k === 'hint' && m.lock === ui.at) { L.msg = '💡 ' + (by ? 'Hint' : name + ' took a hint') + ' · −1:00'; L.tone = ''; K.cue('call'); }
        else if (m.k === 'take') { L.msg = '⤵ ' + name + ' took ' + (m.of === LIVE.uid ? 'a copy of your' : who(m.of) + '’s') + ' clues'; L.tone = ''; }
        else if (m.k === 'left') { L.msg = '🏳 ' + name + ' left · their clues went to ' + (m.to === LIVE.uid ? 'you' : who(m.to)); L.tone = ''; K.cue('call'); }
    }
    /** ctx = { id, uid, room, hand, now() server ms, act(action, data) → Promise, guest } — called on every draw of a room in play / over */
    function liveSync(ctx) {
        LIVE = ctx;
        var room = ctx.room, G = room.g, h = ctx.hand, now = ctx.now(), fresh = !g || !g.live || g.id !== ctx.id;
        if (!G) return;
        if (fresh) {
            g = { live: true, id: ctx.id, limit: G.limit, locks: [] };
            ui = { id: ctx.id, lv: G.lv, at: -1, hintsLeft: G.hintsLeft, over: null, used: 0, mine: [], locks: [], busy: false, sending: false, msgT: G.msg ? G.msg.t : 0, clk: 0, pingT: {}, claimed: 0 };
            Object.keys(G.pings || {}).forEach(function (u) { ui.pingT[u] = G.pings[u].at; });
        }
        var mine = h && !h.gone && h.at === G.at ? h : null;
        g.limit = G.limit;
        g.locks = G.locks.map(function (x, k) {
            var o = { t: x.t, code: x.code, name: x.name, icon: x.icon };
            if (k === G.at && G.cur) { o.shared = G.cur.shared; o.clues = mine ? mine.clues : []; o.lines = mine ? linesOf(mine) : []; o.wait = !mine; }
            return o;
        });
        ui.locks = G.locks.map(function (x) { return { code: x.code, name: x.name, icon: x.icon, x: x.x, h: x.h, sec: x.sec, open: x.open, bang: !!x.bang }; });
        ui.lv = G.lv; ui.hintsLeft = G.hintsLeft; ui.n = G.n;
        ui.mine = h && h.tokens ? h.tokens.map(function (t) { return { lock: t.lock, colour: t.colour, digit: t.digit }; }) : [];
        if (G.at !== ui.at) { ui.at = G.at; ui.L = { start: 0, h: 0, inp: freshInput(g.locks[G.at]), msg: '', tone: '', rest: false, hints: [], fix: {}, card: 0, pick: null, tried: null, srvTried: null, confirm: false, restT: 0 }; }
        var L = ui.L, l = lock();
        while (L.h < G.cur.hints.length) { var hh = G.cur.hints[L.h]; L.hints.push(hintText(hh)); reveal(l, hh.reveal); L.h++; }
        if (G.cur.tried !== L.srvTried) { L.srvTried = G.cur.tried; L.tried = G.cur.tried; }   // T5: the lamps a wrong ▸ Try made, on every phone
        L.rest = now < G.restUntil;
        if (L.rest && L.restT !== G.restUntil) { L.restT = G.restUntil; var ru = L; K.later(function () { if (ui && ui.L === ru) K.render(); }, G.restUntil - now + 50); }
        if (G.msg && G.msg.t > ui.msgT) { ui.msgT = G.msg.t; event(G.msg); }
        else if (L.open && L.msg.indexOf('✅') === 0) L.msg = openText(L.open);   // my 🔑 arrived after the room
        Object.keys(G.pings || {}).forEach(function (u) { var p = G.pings[u]; if (p.at > (ui.pingT[u] || 0)) { ui.pingT[u] = p.at; if (u !== ctx.uid && !fresh) K.cue('seat'); } });
        if (room.status === 'done') {
            var r = room.result || {};
            if (!ui.over) { ui.over = r.win === 'w' ? 'w' : 'l'; ui.used = r.used || G.limit; ui.reason = r.reason; ui.reveal = r.reveal || null; K.clockStop(); if (!fresh) K.cue(ui.over === 'w' ? 'win' : 'lose'); }
        } else {
            var left = Math.ceil((G.deadline - now) / 1000);
            if (left <= 0) { K.clockStop(); liveOut(); }
            else if (ui.clk !== G.deadline || Math.abs(K.left() - left) > 1) { ui.clk = G.deadline; K.clockStart(liveOut, left, G.limit); }
        }
        liveLog();
    }
    /** the room clock reached 0 on this phone: ask the referee (it alone decides lights out) */
    function liveOut() { if (!LIVE || !ui || ui.over || Date.now() - ui.claimed < 3000) return; ui.claimed = Date.now(); LIVE.act('claim', {}).then(null, function () { }); }
    function liveAct(action, data) {
        if (ui.sending) return;
        var L = ui.L; ui.sending = true; K.render();
        LIVE.act(action, data).then(function () { if (ui) ui.sending = false; K.render(); }, function (e) {
            if (!ui) return; ui.sending = false;
            if (ui.L === L) { L.msg = (e && e.message) || 'Failed · try again'; L.tone = 'no'; }
            K.render();
        });
    }
    /** game_plays (registered players): escape · live<n>-l<lv>; at the end every player still in the room logs the team's time */
    function liveLog(left) {
        if (!window.GameLog || !LIVE || LIVE.guest || !g || !g.live) return;
        var done = !!ui.over || !!left, w = ui.over === 'w' && !left, reached = done ? (w ? ui.locks.length : ui.at + 1) : ui.at;
        var s = { id: 'esc-' + g.id, n: reached, done: false, mode: 'live' + ui.n + '-l' + ui.lv, win: null, score: '', res: ui.locks.slice(0, ui.at).map(resCode) };
        var sent = []; try { sent = JSON.parse(K.get('escLogged') || '[]') || []; } catch (e) { sent = []; }
        if (sent.indexOf(g.id) >= 0) return;
        try {
            if (!done) return GameLog.see('escape', s);
            GameLog.see('escape', Object.assign({}, s, { n: Math.max(0, reached - 1) }));   // a phone that opens a finished room still logs it
            GameLog.see('escape', Object.assign(s, { n: reached, done: true, win: w ? 'w' : 'l', score: String(w ? ui.used : g.limit), res: ui.locks.slice(0, reached).map(resCode) }));
            sent.push(g.id); K.put('escLogged', JSON.stringify(sent.slice(-30)));
        } catch (e) { }
    }
    function teamHtml() {
        var R = LIVE.room, G = R.g, now = LIVE.now(), me = LIVE.uid, mineSeats = (G.own || {})[me] || [];
        var mates = R.order.map(function (u, i) {
            var p = R.players[u] || {}, pg = (G.pings || {})[u], fresh = pg && now - pg.at < PING_MS, gone = (G.gone || {})[u], away = !gone && u !== me && now - ((G.seen || {})[u] || 0) >= AWAY_MS;
            return '<div class="esc-mate' + (u === me ? ' me' : '') + (away ? ' away' : '') + (gone ? ' gone' : '') + '" id="esc-mate' + i + '"><span class="fr">' + pface(p, 34) + (fresh ? '<i class="png" id="esc-png' + i + '" title="' + esc(PINGS[pg.k][1]) + '">' + PINGS[pg.k][0] + '</i>' : '') + '</span>'
                + '<span class="nm">' + esc(who(u)) + '</span><small>' + (gone ? '🏳 left' : away ? '📡 away' : p.guest ? 'guest' : u === R.creatorAuth ? 'host' : '') + '</small></div>';
        }).join('');
        var takes = R.order.map(function (u, i) {
            if (u === me || (G.gone || {})[u] || now - ((G.seen || {})[u] || 0) < AWAY_MS) return '';
            if (((G.own || {})[u] || []).every(function (s) { return mineSeats.indexOf(s) >= 0; })) return '';
            var n = esc(who(u));
            return '<button type="button" class="esc-take" id="esc-take' + i + '" onclick="ESC.live.take(' + i + ')" title="' + K.tt('Copy their clues to your phone (they keep them too)', 'คัดลอกคำใบ้ของเพื่อนที่หายไปมาที่เครื่องนี้', '자리 비운 친구의 단서 가져오기') + '">📡 ' + n + ' is away · ⤵ Take ' + n + '’s clues</button>';
        }).join('');
        var pings = '<div class="esc-pings" id="esc-pings" role="group" aria-label="Ping your team">' + ['look', 'ok', 'stuck'].map(function (k) { var P = PINGS[k]; return '<button type="button" class="esc-chip" id="esc-ping-' + k + '" onclick="ESC.live.ping(\'' + k + '\')" title="' + K.tt(P[1], P[2], P[3]) + '">' + P[0] + ' ' + P[1] + '</button>'; }).join('') + '</div>';
        return '<div class="esc-pip esc-team" id="esc-team"><div class="esc-mates" id="esc-mates">' + mates + '</div>' + pings + takes + '</div>';
    }

    // ---- screens ----------------------------------------------------------------------------------------------------------------
    function stripHtml() {
        return '<div class="esc-strip" id="esc-strip" aria-label="Locks">' + g.locks.map(function (l, k) {
            var r = ui.locks[k], now = k === ui.at, door = k === g.locks.length - 1;
            return '<i class="' + (r.open ? 'ok' : now ? 'now' : '') + '" title="' + (r.open ? 'Open' : now ? K.esc(l.name) : 'Locked') + '">' + (r.open ? '✅' : now ? l.icon : door ? '🚪' : '🔒') + '</i>';
        }).join('') + '</div>';
    }
    function cluesBox(head, inner) { return '<div class="esc-torch" id="esc-clues"><b>' + head + '</b>' + inner + '</div>'; }
    function bullets(lines) { return '<ul>' + lines.map(function (x) { return /:$/.test(x) ? '<li class="h">' + esc(x.replace(/:$/, '')) + '</li>' : '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }
    function patHtml(label, m, K5, id, ring) {
        var h = '<div class="esc-pat" id="' + id + '"><span>' + label + '</span>';
        for (var i = 0; i < K5; i++) { var L = 'ABCDEF'.charAt(i); h += '<i class="' + ((m >> i) & 1 ? 'on' : '') + (ring && ring.indexOf(L) >= 0 ? ' ring' : '') + '">' + L + ((m >> i) & 1 ? '●' : '○') + '</i>'; }
        return h + '</div>';
    }
    function glyphSvg(gl, sz) {
        var O = ['<circle cx="20" cy="20" r="13"/>', '<path d="M20 5 L35 32 L5 32 Z"/>', '<path d="M20 4 L36 20 L20 36 L4 20 Z"/>', '<path d="M6 17 L20 5 L34 17 L34 34 L6 34 Z"/>', '<path d="M6 7 L6 23 Q6 35 20 35 Q34 35 34 23 L34 7"/>'];
        var ink = gl.f ? '#1c1917' : '#fde68a';
        return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 42 42" aria-hidden="true"><g fill="' + (gl.f ? '#fbbf24' : 'none') + '" stroke="#fde68a" stroke-width="2.4" stroke-linejoin="round">' + O[gl.o] + '</g>'
            + '<g transform="rotate(' + (90 * gl.s) + ' 20 21)" stroke="' + ink + '" stroke-width="2.6" fill="none" stroke-linecap="round"><path d="M20 28 V14 M16 18 L20 13 L24 18"/></g>'
            + (gl.d ? '<circle cx="38" cy="38" r="3" fill="#f472b6"/>' : '<circle cx="13" cy="27" r="2.8" fill="#f472b6"/>') + '</svg>';
    }
    function mapHtml(c, ring) {
        var walls = {}, sym = {};
        (c.walls || []).forEach(function (w) { var a = w.split(/[|_]/)[0]; walls[a + (w.indexOf('|') > 0 ? 'r' : 'd')] = 1; });
        (c.symbols || []).forEach(function (x) { sym[x.tile] = x.sym; });
        var h = '<div class="esc-map" id="esc-map" role="grid" aria-label="The floor, 5 by 5"><span></span>';
        for (var col = 0; col < 5; col++) h += '<span>' + 'ABCDE'.charAt(col) + '</span>';
        for (var row = 1; row <= 5; row++) {
            h += '<span>' + row + '</span>';
            for (var cc = 0; cc < 5; cc++) {
                var t = 'ABCDE'.charAt(cc) + row, st = c.start === t, dark = c.cols && !c.cols[cc];   // 🌐 a half map: the other columns are dark
                h += '<div class="esc-t' + (walls[t + 'r'] ? ' wr' : '') + (walls[t + 'd'] ? ' wd' : '') + (st ? ' st' : '') + (ring === t ? ' ring' : '') + (dark ? ' dk' : '') + '" data-t="' + t + '" title="' + t + (dark ? ' · not on your map' : '') + '">' + (dark ? '▒' : st ? '★' : sym[t] || '') + '</div>';
            }
        }
        return h + '</div><div class="esc-sn">★ start · ▮ amber edge = wall · a bump = stay' + (c.cols ? ' · ▒ on another phone' : '') + '</div>';
    }
    function keypad(l) {
        var L = ui.L, max = keyMax(l), slots = '';
        for (var i = 0; i < max; i++) slots += '<i>' + (L.inp.d.charAt(i) || (i === 0 && L.fix.first ? '<small style="opacity:.5">' + L.fix.first + '</small>' : '·')) + '</i>';
        var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0'].map(function (d) { return '<button type="button" class="esc-k" id="esc-key' + d + '" onclick="ESC.in.key(\'' + d + '\')"' + (L.rest ? ' disabled' : '') + ' aria-label="' + (d === 'del' ? 'Delete' : d) + '">' + (d === 'del' ? '⌫' : d) + '</button>'; }).join('');
        return '<div class="esc-code" id="esc-code" aria-label="Your answer">' + slots + '</div><div class="esc-keys">' + keys + tryBtn(l) + '</div>';
    }
    function tryBtn(l) { var a = answerOf(l); return '<button type="button" class="esc-try" id="esc-try" onclick="ESC.in.go()"' + (a == null || ui.L.rest || ui.sending ? ' disabled' : '') + '>▸ Try</button>'; }
    function panel() {
        var S = lockSeen(), l = S.lock, L = ui.L, s = l.shared, body = '', inp = '';
        var title = '<div class="esc-ph" id="esc-ph">' + l.icon + ' ' + esc(l.name.toUpperCase()) + ' <small>· ' + (l.t === 'T1' ? 'set the ' + s.lamps + ' lamps' : HEAD[l.t]) + '</small>' + (ui.locks[ui.at].x ? '<span class="esc-wx" id="esc-wrong">✗ ' + ui.locks[ui.at].x + '</span>' : '') + '</div>';
        if (g.live && l.wait) return '<div class="esc-in" id="esc-panel">' + title + cluesBox('YOUR CLUES', '<div class="esc-sn">Your torch is coming on…</div>') + '</div>';   // 🌐 my hand arrives a moment after the room
        var others = g.live ? 'The others hold the rest.' : '';
        if (l.t === 'T1') {
            body = cluesBox('YOUR CARDS', bullets(S.lines)) + '<div class="esc-sn">' + esc(s.note) + '</div>';
            inp = '<div class="esc-row" id="esc-lamps">' + L.inp.lamps.map(function (v, i) { return '<button type="button" class="esc-k' + (L.fix.lamp === i ? ' fix' : '') + '" id="esc-lamp' + i + '" onclick="ESC.in.lamp(' + i + ')"' + (L.rest ? ' disabled' : '') + ' aria-label="Lamp ' + (i + 1) + (v >= 0 ? ' ' + COLS[v] : ' dark') + '"><small>' + (i + 1) + '</small>' + (v >= 0 ? cl(v) : '·') + '</button>'; }).join('') + '</div>' + tryBtn(l);
        } else if (l.t === 'T2') {
            body = cluesBox('YOUR SHELVES', bullets(S.lines)) + '<div class="esc-sn">' + esc(s.note) + '</div>';
            inp = '<div class="esc-row" id="esc-wheels">' + s.symbols.map(function (sy, i) {
                var fx = L.fix.sym === i, dis = L.rest || fx ? ' disabled' : '';
                return '<div style="display:flex;flex-direction:column;gap:3px;min-width:0"><button type="button" class="esc-k" style="min-height:40px" id="esc-up' + i + '" onclick="ESC.in.wheel(' + i + ',1)"' + dis + ' aria-label="' + sy + ' up">▲</button>'
                    + '<div class="esc-k' + (fx ? ' fix' : '') + '" id="esc-v' + i + '" aria-label="' + sy + ' value"><small>' + sy + '</small>' + (L.inp.v[i] || '·') + '</div>'
                    + '<button type="button" class="esc-k" style="min-height:40px" id="esc-dn' + i + '" onclick="ESC.in.wheel(' + i + ',-1)"' + dis + ' aria-label="' + sy + ' down">▼</button></div>';
            }).join('') + '</div>' + tryBtn(l);
        } else if (l.t === 'T3') {
            var m = mapOf(S.mine), rt = S.mine.filter(function (c) { return c.moves; });
            body = (m ? cluesBox('YOUR PART · THE MAP', mapHtml(m, L.fix.tile)) : '') + rt.map(function (c) { return cluesBox('YOUR PART · ' + esc(c.text.toUpperCase()), bullets(c.lines)); }).join('')
                + '<div class="esc-sn">' + esc(s.note) + ' ' + (g.live ? 'The route has ' + s.moves + ' moves. ' + others : PIP[0] + ' has the route (' + s.moves + ' moves).') + '</div>';
            inp = '<div class="esc-lab" style="font-size:.72em;font-weight:900;color:#a8a29e">IT ENDS ON</div><div class="esc-keys" style="grid-template-columns:repeat(5,minmax(0,1fr))" id="esc-pad">' + s.pad.map(function (x, j) { return '<button type="button" class="esc-k' + (L.inp.sym === x ? ' on' : '') + '" id="esc-sym' + j + '" onclick="ESC.in.sym(' + j + ')"' + (L.rest ? ' disabled' : '') + ' aria-pressed="' + (L.inp.sym === x) + '">' + x + '</button>'; }).join('') + '</div>' + tryBtn(l);
        } else if (l.t === 'T4') {
            var code = S.mine.filter(function (c) { return c.kind === 'code'; }).sort(function (a, b) { return a.pos - b.pos; }), key = S.mine.filter(function (c) { return c.kind === 'key'; });
            var rule = S.lines.filter(function (x) { return /^The key shows/.test(x); })[0];
            body = (code.length ? cluesBox('YOUR PART · THE LOCK FACE', '<div class="esc-gl" id="esc-glyphs">' + code.map(function (c) { return '<div>' + glyphSvg(c.g, 38) + '<small><b>' + (c.pos + 1) + '</b> ' + esc(c.text.replace(/^Glyph \d: /, '')) + '</small></div>'; }).join('') + '</div>') : '')
                + (key.length ? cluesBox('YOUR PART · THE KEY CARD', '<div class="esc-gl" id="esc-keycard">' + key.map(function (c) { return '<div>' + glyphSvg(c.g, 38) + '<small><b>= ' + c.digit + '</b> ' + esc(c.text.replace(/ = \d+$/, '')) + '</small></div>'; }).join('') + '</div>' + (rule ? '<div class="esc-sn" style="margin-top:4px">' + esc(rule) + '</div>' : '')) : '')
                + '<div class="esc-sn">' + esc(s.note) + ' ' + (g.live ? others : PIP[0] + ' has the key card.') + '</div>';
            inp = keypad(l);
        } else if (l.t === 'T5') {
            body = cluesBox('YOUR WIRING CARDS', bullets(S.lines))
                + patHtml('Start', s.start, s.lamps, 'esc-start', null) + patHtml('Target', s.target, s.lamps, 'esc-target', L.fix.lamps)
                + (L.tried != null ? patHtml('Last ▸ Try', L.tried, s.lamps, 'esc-tried', null) : '') + '<div class="esc-sn">' + esc(s.note) + '</div>';
            inp = '<div class="esc-row" id="esc-sws">' + L.inp.sw.map(function (v, i) { return '<button type="button" class="esc-k' + (v ? ' on' : '') + (L.fix.sw === i ? ' fix' : '') + '" id="esc-sw' + i + '" onclick="ESC.in.sw(' + i + ')"' + (L.rest ? ' disabled' : '') + ' aria-pressed="' + !!v + '" aria-label="Switch ' + (i + 1) + (v ? ' up' : ' down') + '"><small>' + (i + 1) + '</small>' + (v ? '⬆' : '⬇') + '</button>'; }).join('') + '</div>' + tryBtn(l);
        } else if (l.t === 'T6') {
            var nums = {}; S.mine.forEach(function (c) { nums[c.pos] = c.val; });
            body = cluesBox('YOUR NUMBERS', '<div class="esc-strp" id="esc-strp">' + [0, 1, 2, 3].map(function (i) { var v = nums[i] != null ? nums[i] : i === 2 && L.fix.num3 != null ? L.fix.num3 : null; return '<div class="' + (v == null ? 'torn' : '') + '"><small>' + (i + 1) + '</small>' + (v == null ? '▒▒' : v) + '</div>'; }).join('') + '<div class="ask"><small>5</small>?</div></div>')
                + '<div class="esc-sn">' + esc(s.note) + '</div>';
            inp = keypad(l);
        } else if (l.t === 'T7') {
            body = cluesBox('YOUR TILES', '<div class="esc-tiles" id="esc-mytiles">' + S.mine.map(function (c) { return '<span class="esc-tile"' + (c.rot ? ' style="transform:rotate(' + c.rot + 'deg)"' : '') + '>' + cl(c.tile.c) + ' ' + s.shapes[c.tile.s] + ' ' + c.tile.num + '</span>'; }).join('') + '</div>')
                + '<div class="esc-sn">' + esc(s.note) + '</div>';
            var p = L.inp, nn = [];
            for (var q = 1; q <= s.numbers; q++) nn.push(q);
            inp = '<div class="esc-row" id="esc-pc">' + s.colours.map(function (x, i) { return '<button type="button" class="esc-k' + (p.c === i ? ' on' : '') + (L.fix.c === i ? ' fix' : '') + '" id="esc-tc' + i + '" onclick="ESC.in.tile(\'c\',' + i + ')"' + (L.rest ? ' disabled' : '') + '>' + x + '</button>'; }).join('') + '</div>'
                + '<div class="esc-row" id="esc-ps">' + s.shapes.map(function (x, i) { return '<button type="button" class="esc-k' + (p.s === i ? ' on' : '') + '" id="esc-ts' + i + '" onclick="ESC.in.tile(\'s\',' + i + ')"' + (L.rest ? ' disabled' : '') + '>' + x + '</button>'; }).join('') + '</div>'
                + '<div class="esc-row" id="esc-pn">' + nn.map(function (x) { return '<button type="button" class="esc-k' + (p.n === x ? ' on' : '') + '" id="esc-tn' + x + '" onclick="ESC.in.tile(\'n\',' + x + ')"' + (L.rest ? ' disabled' : '') + '>' + x + '</button>'; }).join('') + '</div>' + tryBtn(l);
        } else if (l.t === 'T8') {
            body = cluesBox('YOUR PART', bullets(S.lines.length ? S.lines : ['(nothing — ask ' + (g.live ? 'the others' : PIP[0]) + ')'])) + '<div class="esc-sn">' + esc(s.note) + '</div>';
            inp = keypad(l);
        }
        var hints = L.hints.length ? '<div class="esc-hints" id="esc-hints">' + L.hints.map(function (h, i) { return '<div>💡' + (i + 1) + ' ' + esc(h) + '</div>'; }).join('') + '</div>' : '';
        var conf = L.confirm ? '<div class="esc-ask" id="esc-confirm">❗ Use a hint? −1:00 <button type="button" class="y" id="esc-hyes" onclick="ESC.in.hintYes()">💡 Yes</button><button type="button" id="esc-hno" onclick="ESC.in.hintNo()">No</button></div>' : '';
        return '<div class="esc-in" id="esc-panel">' + title + body + hints + conf + inp + '<div class="esc-msg' + (L.tone ? ' ' + L.tone : '') + '" id="esc-msg" aria-live="polite">' + esc(L.msg) + '</div></div>';
    }
    function pipHtml() {
        var l = lock(), L = ui.L, cs = chips(l), b = ui.bubble || { q: '', a: '' };
        var pick = '';
        if (L.pick) {
            var c = chipById(L.pick.id);
            if (c) pick = '<div class="esc-qp" id="esc-pick">' + c.args.map(function (a) { return '<div class="lab">' + a.lab + '</div><div class="opts">' + a.opts.map(function (o) { var on = L.pick.a[a.k] === o[0]; return '<button type="button" class="' + (on ? 'on' : '') + '" id="esc-o-' + a.k + o[0] + '" onclick="ESC.pip.arg(\'' + a.k + '\',' + o[0] + ')" aria-pressed="' + on + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; }).join('')
                + '<button type="button" class="esc-try" id="esc-ask" onclick="ESC.pip.ask()"' + (c.args.every(function (a) { return L.pick.a[a.k] != null; }) && !ui.busy ? '' : ' disabled') + '>Ask ' + PIP[0] + ' ▸</button></div>';
        }
        var offer = L.offer && hintOk() ? '<button type="button" class="esc-chip on" id="esc-offer" onclick="ESC.in.hint()">💡 Yes, a hint (−1:00)</button>' : '';
        return '<div class="esc-pip" id="esc-pipbox"><div class="esc-bub" id="esc-bub">' + K.face(1, 30) + '<div><q>' + (b.q ? 'You: ' + esc(b.q) : '🤖 ' + PIP[0]) + '</q><span id="esc-say">' + esc(b.a) + '</span></div></div>'
            + '<div class="esc-chips" id="esc-chips" role="group" aria-label="Ask ' + PIP[0] + '">' + offer + cs.map(function (c) { var on = L.pick && L.pick.id === c.id; return '<button type="button" class="esc-chip' + (on ? ' on' : '') + '" id="esc-c-' + c.id + '" onclick="ESC.pip.tap(\'' + c.id + '\')"' + (ui.busy ? ' disabled' : '') + ' aria-pressed="' + !!on + '">' + esc(c.label) + '</button>'; }).join('') + '</div>' + pick + '</div>';
    }
    function tokensHtml() {
        return '<div class="esc-tok" id="esc-tok">🔑 yours: ' + (ui.mine.length ? ui.mine.map(function (t) { return t.colour + ' ' + t.digit; }).join(' · ') : '<small>none yet</small>') + '</div>';
    }
    function roomHtml() {
        var hb = '<button type="button" class="esc-hb" id="esc-hint" onclick="ESC.in.hint()"' + (hintOk() && !ui.L.confirm ? '' : ' disabled') + ' title="' + K.tt('Hint −1:00 · ' + ui.hintsLeft + ' left (2 a lock)', 'คำใบ้ เสีย 1 นาที', '힌트 −1:00') + '" aria-label="Hint, ' + ui.hintsLeft + ' left">💡' + ui.hintsLeft + '</button>';
        var flag = g.live ? '<button type="button" class="esc-x" id="esc-flag" onclick="ESC.live.resign()" aria-label="Leave the game" title="' + K.tt('Leave the game · your clues go to the others', 'ออกจากเกม คำใบ้ของคุณจะไปอยู่กับเพื่อน', '게임 나가기 · 단서는 친구에게') + '">🏳</button>' : '';
        return '<div class="esc esc-play">' + K.top('🔦 Half-Lit Room', '<span class="esc-rd" id="esc-rd">Lock ' + (ui.at + 1) + '/' + g.locks.length + '</span>' + flag)
            + '<div class="esc-bar">' + stripHtml() + '<div class="esc-clk">' + K.clockHtml(demo ? ui.clk : undefined) + '</div>' + hb + '</div>'
            + (g.live ? teamHtml() + panel() : panel() + pipHtml()) + tokensHtml() + '</div>';
    }
    function endHtml() {
        var w = ui.over === 'w', done = ui.locks.filter(function (r) { return r.open; }).length, l = lock();
        var head = w ? '🚪✨ ESCAPED in ' + mmss(ui.used) : (g.live && ui.reason === 'left' ? '🏳 EVERYONE LEFT · ' : '🌑 LIGHTS OUT · ') + done + ' of ' + g.locks.length + ' locks';
        var team = g.live ? LIVE.room.order.filter(function (u) { return !(LIVE.room.g.gone || {})[u] || u === LIVE.uid; }).map(function (u) { return esc(who(u)); }).join(' + ') : 'You + 🤖 ' + PIP[0];
        var rv = g.live ? ui.reveal : { icon: l.icon, name: l.name, text: l.answerText };   // 🌐 only the lock in progress, from the referee
        var xs = 0, hs = 0; ui.locks.forEach(function (r) { xs += r.x; hs += r.h; });
        var rows = ui.locks.map(function (r, k) {
            if (!r.open && !r.bang) return '';
            return '<div class="' + (r.bang ? 'bang' : '') + '"><span class="nm">' + r.icon + ' ' + esc(r.name) + '</span><span class="tm">' + (r.open ? mmss(r.sec) : '🌑') + '</span><span class="mk">' + (r.x ? '✗' + r.x + ' ' : '') + (r.h ? '💡' + r.h : '') + '</span></div>';
        }).join('');
        var inner = '<div class="esc-res ' + (w ? 'win' : 'out') + '" id="esc-final">' + head + '<small>' + LV[ui.lv - 1] + ' · ' + team + '</small></div>'
            + (w || !rv ? '' : '<div class="esc-ans" id="esc-reveal">The answer of ' + rv.icon + ' ' + esc(rv.name) + ': ' + esc(rv.text) + '</div>')
            + '<div class="esc-locks" id="esc-locks">' + rows + '</div>'
            + (xs || hs ? '<div class="esc-pen" id="esc-pen">penalties ' + (xs ? '−' + mmss(xs * PEN_X) + ' ✗' : '') + (xs && hs ? ' · ' : '') + (hs ? '−' + mmss(hs * PEN_H) + ' 💡' : '') + '</div>' : '');
        return K.endHtml(w ? '🔦 Escaped' : '🔦 Lights out', inner);
    }

    /** 🌐 the room client (escape-online.js) draws through these; the faces row's buttons call them */
    var LIVEAPI = {
        sync: liveSync,
        html: function () { return g && g.live ? (ui.over ? endHtml() : roomHtml()) : ''; },
        ping: function (k) { if (!g || !g.live || ui.over || !PINGS[k]) return; K.cue('tap'); LIVE.act('ping', { k: k }).then(null, function () { }); },
        take: function (i) { if (!g || !g.live || ui.over) return; var u = LIVE.room.order[i]; if (u) liveAct('take', { target: u }); },
        resign: function () {
            if (!g || !g.live || ui.over || !window.confirm('Leave this game? Your clues go to the others.')) return;
            var at = ui.at, lg = function () { if (ui && ui.at === at) liveLog(true); };
            lg(); LIVE.resign();
        }
    };
    window.ESC = { K: K, in: IN, pip: PIPC, act: act, live: LIVEAPI,
        state: function () { return { g: g, ui: ui }; }, answer: function () { return g && !ui.over ? answerOf(lock()) : null; },
        _pip: function (a) { PIPMS = a; }, _clock: function (sec) { if (g && !ui.over) K.clockStart(out, sec, g.limit); }, _rest: function (ms) { REST = ms; }, _offer: function (ms) { OFFER = ms; },   // test hooks
        _demo: {   // V101.499 for escape-anim.js (the step tutorial on the shared engine game-tutor.js)
            set: function (d) { demo = d; K.clockStart(null, E.LIMIT[1], E.LIMIT[1]); K.clockStop(); K.render(); },   // the bar's 100 % = 🥄 10:00; nothing runs
            render: function () { K.render(); }, duck: K.duck, cue: K.cue,
            put: function (k, v) { K.put(k, String(v)); },
            resume: function () { demo = null; K.render(); },   // ▸ Play / ✕: back to the lobby
            tap: function (k, v) { if (demo && demo.tap) return demo.tap(k, v); },
            rules: function () { K.tour(); },   // 📄 Rules = the one-page tour; its ▸ Start / ✕ paints the tutorial again
            /** the REAL room drawn from a demo state { g, ui } (the game's own g / ui are put back at once) */
            view: function (s) { return withState(s, roomHtml); },
            /** Pip's real chip on a demo state: { id, chip, label, q, text, val } — the answer is EscapeGen.pip over Pip's own share;
                a chip with args and no `a` yet gives only { id, chip, label, args } (the pick panel opens) */
            ask: function (s, id, a) {
                return withState(s, function () {
                    var c = chipById(id); if (!c) return null;
                    if (c.args && !a) return { id: id, chip: c.chip, label: c.label, args: c.args };
                    if (!a) a = c.seq ? { i: ui.L.card++ } : {};
                    var r = E.pip(ui.view, c.chip, a) || { text: 'My cards don’t say.', val: null };
                    return { id: id, chip: c.chip, label: c.label, q: question(c, a), text: r.text, val: r.val };
                });
            },
            chips: function (s) { return withState(s, function () { return chips(lock()).map(function (c) { return c.id; }); }); }
        } };
    function withState(s, fn) { var g0 = g, u0 = ui; g = s.g; ui = s.ui; try { return fn(); } finally { g = g0; ui = u0; } }
    window.escapeOpen = function () { K.open(); };
})();
