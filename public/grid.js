/* V101.454 ♟ Blind Grid · practice with 🤖 — game 11, the first game on the 🧰 game kit (game-kit.js). Owner approved 2026-12-03
   (docs/features/blind-grid.md, Lite: bots only, a one-page voiced ❓ tour, music; 🏆 Top 5 on the end screen).
   You 🔵 and one 🤖 🟠 (Fox, 🥄 1–3) pick an empty square of a 5 × 5 board in secret at the same time, 12 rounds. Different
   squares: each takes its own. The same square: a 🧱 wall, unless only one side turned on 🛡 (2 each, spent clash or not). Then
   the largest group joined up / down / left / right wins; equal → more squares; still equal → 🤝. 20 s a round; out of time =
   the tapped square, or a random empty one, never with 🛡. No pts, no beri. Rules + bots: grid-rules.js (window.GridRules).
   Kept on the phone: bgrLevel, bgrSound, bgrStats, bgrTourSeen (the kit, key 'bgr' — 'bw' is ⚫ Shadow tiles).
   game_plays: game 'grid', mode 'l<level>', score = my largest group, win 'w' | 'l' | 'd', res a round: t took · c clash 🧱 ·
   s won with 🛡 · x lost to their 🛡 · o out of time. Opens at LV.7 (game-lock.js). window.gridOpen, window.BGR.
   V101.507 🌐 a friend's room (docs/features/blind-grid-room.md): spec.net → window.GridOnline (grid-online.js); a room in play is
   drawn by these same screens through BGR.live with what this phone may see — the board seen from my seat (I am always 🔵), the
   other's name for Fox, the server's clock; taps send a backup square (300 ms debounce), 🔒 Seal waits for the referee, 🏳 Leave
   game asks first. game_plays mode 'live', only a 12-round game, never a guest. */
(function () {
    'use strict';
    if (!window.GameKit || !window.GridRules) return;
    var R = window.GridRules, g = null, ui = null, FLIP = 1700, demo = null;   // V101.511 demo: grid-anim.js (BGRAnim) on game-tutor.js
    var BOT = ['Fox', '1320211'];
    var TH = {   // theme: a dark slate board, teal-blue you, orange bot
        bg: '#0f172a', card: '#1e293b', line: '#334155', accent: '#0e7490', hi: '#fbbf24', title: '#e0f2fe', text: '#e2e8f0', soft: '#94a3b8', mute: '#7c8aa5', ink: '#f1f5f9'
    };
    var M = '#bgrModal';
    var CSS = M + ' .bgr-rd{font-size:.75em;font-weight:800;color:#94a3b8;white-space:nowrap;margin-right:2px}'
        + M + ' .bgr-vs{display:flex;align-items:center;justify-content:center;gap:8px;font-weight:800;font-size:.85em;color:#e2e8f0}' + M + ' .bgr-vs span{color:#7c8aa5;font-weight:700}'
        + M + ' .bgr-strip{display:flex;flex-direction:column;gap:4px}'
        + M + ' .bgr-side{display:flex;align-items:center;gap:8px;background:#1e293b;border:1px solid #334155;border-radius:12px;padding:5px 10px;font-size:.82em;font-weight:800;min-width:0}'
        + M + ' .bgr-side .nm{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' + M + ' .bgr-side .sc{flex:1;color:#cbd5e1;white-space:nowrap;font-weight:700}' + M + ' .bgr-side .sh{white-space:nowrap;letter-spacing:-1px}' + M + ' .bgr-side .sh.no{opacity:.35}' + M + ' .bgr-side .st{min-width:18px;text-align:center}'
        + M + ' .bgr-side.me{box-shadow:inset 4px 0 0 #22d3ee}' + M + ' .bgr-side.op{box-shadow:inset 4px 0 0 #fb923c}'
        + M + ' .bgr-board{display:grid;grid-template-columns:16px repeat(5,minmax(0,1fr));gap:4px;align-items:center;user-select:none;-webkit-user-select:none}'
        + M + ' .bgr-lab{font-size:.72em;font-weight:800;color:#7c8aa5;text-align:center}'
        + M + ' .bgr-sq{aspect-ratio:1/1;min-width:0;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:1.3em;font-weight:900;display:flex;align-items:center;justify-content:center;padding:0;position:relative;touch-action:manipulation}'
        + M + ' .bgr-sq.me{background:#0e7490;border-color:#22d3ee}' + M + ' .bgr-sq.op{background:#9a3412;border-color:#fb923c}' + M + ' .bgr-sq.wall{background:#475569;border-color:#64748b;font-size:1.1em}'
        + M + ' .bgr-sq.tap{box-shadow:0 0 0 3px #fbbf24;border-color:#fbbf24}' + M + ' .bgr-sq:disabled{cursor:default}'
        + M + ' .bgr-sq.nw{animation:bgr-flip .6s ease-out}' + M + ' .bgr-sq i{position:absolute;right:2px;top:1px;font-size:.5em;font-style:normal}'
        + M + ' .bgr-sq.g0{box-shadow:0 0 0 3px #67e8f9}' + M + ' .bgr-sq.g1{box-shadow:0 0 0 3px #fdba74}' + M + ' .bgr-end .bgr-sq:not(.g0):not(.g1){opacity:.55}'
        + '@keyframes bgr-flip{0%{transform:rotateY(90deg)}100%{transform:rotateY(0)}}'
        + M + ' .bgr-last{font-size:.82em;font-weight:700;color:#cbd5e1;text-align:center;min-height:1.3em}'
        + M + ' .bgr-ctl{display:flex;align-items:center;gap:8px}' + M + ' .bgr-clk{flex:1;min-width:0}'
        + M + ' .bgr-shb{border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:12px;padding:0 10px;min-height:44px;font-weight:800;font-size:.85em;white-space:nowrap;flex:none}'
        + M + ' .bgr-shb.on{background:#a16207;border-color:#fbbf24;color:#fff}' + M + ' .bgr-shb:disabled{opacity:.45}'
        + M + ' .bgr-score{font-size:1.05em;font-weight:900;text-align:center;color:#f1f5f9}'
        + M + ' .bgr-go.wait{display:flex;flex-direction:column;align-items:center;justify-content:center;white-space:normal;line-height:1.2;padding:5px 10px;overflow-wrap:anywhere}' + M + ' .bgr-go.wait .w{display:block;font-size:.78em;font-weight:800}'   // V101.501 "waiting for Fox…" is a small 2nd line (same height) instead of widening the box at 320 px
        + M + ' .bgr-err{font-size:.8em;font-weight:800;color:#fca5a5;text-align:center}'   // V101.507 🌐 a refused seal
        + '@media (max-width:359px){' + M + ' .bgr-board{gap:3px;grid-template-columns:12px repeat(5,minmax(0,1fr))}' + M + ' .bgr-side{font-size:.74em;padding:4px 8px}' + M + ' .bgr-shb{padding:0 7px;font-size:.78em}}';

    var K = GameKit.create({
        key: 'bgr', game: 'grid', name: 'Blind Grid', icon: '♟', th: 'ตารางลับ', ko: '블라인드 그리드', theme: TH, css: CSS,
        rule: ['Both pick a square in secret · the same square = 🧱<br>12 rounds · the biggest joined group wins',
            'ทั้งสองฝ่ายเลือกช่องแบบลับพร้อมกัน ช่องเดียวกันกลายเป็นกำแพง · 12 รอบ กลุ่มที่ต่อกันใหญ่สุดชนะ',
            '둘 다 비밀리에 칸을 고릅니다 · 같은 칸 = 벽 · 12라운드, 가장 크게 이어진 무리가 승리'],
        tour: [
            ['ทั้งสองฝ่ายเลือกช่องว่างหนึ่งช่องแบบลับพร้อมกัน', 'Pick one empty square in secret · the bot does the same', '비밀리에 빈 칸 하나를 고르세요 · 봇도 똑같이 합니다'],
            ['เลือกคนละช่องได้ช่องของตัวเอง เลือกช่องเดียวกันกลายเป็นกำแพง', 'Different squares: each takes its own · same square: it becomes a 🧱 wall', '다른 칸: 각자 자기 칸을 가져요 · 같은 칸: 🧱 벽이 됩니다'],
            ['มีโล่สองอัน ถ้าชนกันและมีโล่ฝ่ายเดียว ฝ่ายนั้นได้ช่อง ใช้แล้วหมดไป', '🛡 Shield ×2: win a clash if only you used one · a used 🛡 is gone', '🛡 방패 ×2: 혼자 썼다면 충돌한 칸을 가져요 · 쓴 방패는 사라져요'],
            ['สิบสองรอบ แต้มคือกลุ่มช่องที่ต่อกันใหญ่ที่สุด ต่อกันแนวตั้งหรือแนวนอน', '12 rounds · score = your biggest joined group (up, down, left, right)', '12라운드 · 점수 = 가장 크게 이어진 무리 (위, 아래, 왼쪽, 오른쪽)'],
            ['ตาละยี่สิบวินาที หมดเวลาล็อกช่องที่แตะไว้ หรือสุ่มให้', '⏱ 20 s a round · out of time = your tapped square or a random one', '⏱ 한 라운드 20초 · 시간 초과 = 누른 칸 또는 무작위 칸']],
        voice: 'grid-voice/t', music: 'assets/sounds/grid-bgm.mp3',
        seats: [2, 2], seat: 2, turn: R.TURN, unit: 'round', botMs: [1000, 6000], bots: [BOT], back: 'lobby', backName: 'Lobby',
        timeout: ['out of time = your tapped square or a random one', 'หมดเวลา = ช่องที่แตะไว้ หรือสุ่ม', '시간 초과 = 누른 칸 또는 무작위 칸'],
        reset: function () { quit(); g = null; ui = null; LIVE = null; clearTimeout(draftT); },
        onClose: function () { quit(); },   // V101.511 ✕ ends the tutorial for good (bgrAnimSeen)
        tutorial: function () { return !!(!g && window.BGRAnim && BGRAnim.start()); },   // V101.511 first open (bgrAnimSeen) & ❓ in lobby; mid-round ❓ keeps 5-line K.tour()
        after: function () { if (demo && demo.after) demo.after(); },
        start: function (K, seed) { quit(); g = R.create(seed); ui = { id: K.newId(), lv: K.cfg.lv, last: '', recorded: false }; round(true); },
        net: function () { return window.GridOnline || null; },   // V101.507 🌐 2 people (grid-online.js)
        lobby: function (K) { return '<div class="bgr-vs" id="bgr-vs">' + K.face(0, 26) + '<b>🔵 You</b><span>vs</span><b>🟠 ' + BOT[0] + '</b>' + K.face(1, 26) + '</div>'; },
        view: function () { if (demo) return demo.html(); return !g ? '' : ui.phase === 'end' ? endHtml() : playHtml(); },
        log: function (K) {
            if (!g || demo) return null;
            var end = ui.phase === 'end', r = end ? R.result(g) : null;
            return { id: ui.id, n: g.hist.length, done: end, mode: 'l' + ui.lv, win: r ? (r.win === 0 ? 'w' : r.win === 1 ? 'l' : 'd') : null, score: r ? String(r.score[0]) : '', res: g.hist.map(function (h) { return R.code(h, 0); }) };
        }
    });

    // ---- a round: tap ▸ (🛡) ▸ 🔒 Seal; the bot seals at a random moment 1–6 s in; both flip together ------------------------
    function round(first) {
        ui.phase = 'pick'; ui.tap = null; ui.sh = false; ui.mine = null; ui.bot = null; ui.flip = null;
        K.bot(function () {
            if (!g || ui.phase !== 'pick' || ui.bot) return;
            ui.bot = R.botPick(R.view(g, 1), ui.lv, function () { return R.rand(g); });   // the bot sees no pick of mine
            K.cue('seat'); settle();
        });
        K.clockStart(function () { if (!g || ui.phase !== 'pick' || ui.mine) return; ui.mine = R.autoPick(g, ui.tap); settle(); });
        if (!first) K.render();
    }
    function quit() { if (demo && window.BGRAnim && BGRAnim.active()) BGRAnim.stop(true); demo = null; }
    function tap(i) {
        if (demo) return demo.tap && demo.tap('tap', i);
        if (!g || ui.phase !== 'pick' || ui.mine || ui.sending || g.board[i] !== R.EMPTY) return;
        ui.tap = i; ui.err = ''; K.cue('tap'); K.render();
        if (ui.live) sendDraft();   // rule 8: the backup square
    }
    function shield() {
        if (demo) return demo.tap && demo.tap('shield');
        if (!g || ui.phase !== 'pick' || ui.mine || ui.sending || g.shields[0] <= 0) return;
        ui.sh = !ui.sh; K.cue('tap'); K.render();
    }
    function seal() {
        if (demo) return demo.tap && demo.tap('seal');
        if (!g || ui.phase !== 'pick' || ui.mine || ui.sending || ui.tap == null || (ui.live && ui.recon)) return;
        if (ui.live) return liveSeal();
        ui.mine = { sq: ui.tap, sh: ui.sh && g.shields[0] > 0, auto: false }; K.clockStop(); K.cue('seal'); settle();
    }
    function settle() {
        if (!ui.mine || !ui.bot) { K.render(); return; }
        var rec = R.play(g, ui.mine, ui.bot);
        if (!rec) { ui.bot = R.botPick(R.view(g, 1), 1, function () { return R.rand(g); }); rec = R.play(g, ui.mine, ui.bot); }   // never stuck
        ui.flip = rec; ui.phase = 'flip'; ui.last = lastLine(rec);
        K.cue(rec.wall != null ? 'tie' : rec.out[0] === 's' ? 'win' : rec.out[0] === 'x' ? 'lose' : 'say');
        K.render();
        K.later(function () {
            if (!g || ui.phase !== 'flip') return;
            if (!g.over) return round();
            ui.phase = 'end'; var r = R.result(g);
            if (!ui.recorded) { ui.recorded = true; K.record(r.win === 0); }
            K.cue(r.win === 0 ? 'win' : r.win === 1 ? 'lose' : 'tie'); K.render();
        }, FLIP);
    }
    function lastLine(rec) {
        var a = R.label(rec.sq[0]), b = R.label(rec.sq[1]), t = rec.auto[0] ? '⏱ Out of time · ' : '', O = opName();
        var t2 = rec.auto[1] ? ' · ⏱ ' + O + ' out of time' : '';   // 🌐 the referee picked for the other side (never for a bot)
        if (rec.wall != null) return t + 'Clash at ' + a + ' → 🧱' + (rec.sh[0] ? ' · both 🛡 spent' : '') + t2;
        if (rec.out[0] === 's') return t + 'Your 🛡 took ' + a + t2;
        if (rec.out[0] === 'x') return t + O + '’s 🛡 took ' + a + t2;
        var s = [];
        if (rec.sh[0]) s.push('your 🛡 spent'); if (rec.sh[1]) s.push(O + '’s 🛡 spent');
        return t + 'You took ' + a + ' · ' + O + ' took ' + b + (s.length ? ' · ' + s.join(' · ') : '') + t2;
    }

    // ---- screens ---------------------------------------------------------------------------------------------------------
    function cellHtml(i, o) {
        var v = g.board[i], cls = 'bgr-sq', txt = '', what = 'empty';
        if (v === 1) { cls += ' me'; txt = '●'; what = 'yours'; } else if (v === 2) { cls += ' op'; txt = '◆'; what = K.esc(opName()) + '’s'; } else if (v === R.WALL) { cls += ' wall'; txt = '🧱'; what = 'wall'; }
        if (o.tap === i) cls += ' tap';
        if (o.nw && o.nw.indexOf(i) >= 0) cls += ' nw';
        if (o.g0 && o.g0.indexOf(i) >= 0) cls += ' g0'; if (o.g1 && o.g1.indexOf(i) >= 0) cls += ' g1';
        var badge = o.shAt && o.shAt[i] ? '<i aria-hidden="true">🛡</i>' : '';
        var live = o.live && v === R.EMPTY;
        return '<button type="button" class="' + cls + '" id="bgr-c' + i + '" data-sq="' + R.label(i) + '"' + (live ? ' onclick="BGR.tap(' + i + ')"' : ' disabled') + ' aria-label="' + R.label(i) + ' · ' + what + (o.tap === i ? ' · picked' : '') + '">' + txt + badge + '</button>';
    }
    function boardHtml(o) {
        var h = '<div class="bgr-board" id="bgr-board" role="grid" aria-label="Board 5 by 5"><span></span>';
        for (var c = 0; c < g.n; c++) h += '<span class="bgr-lab">' + 'ABCDE'.charAt(c) + '</span>';
        for (var r = 0; r < g.n; r++) { h += '<span class="bgr-lab">' + (r + 1) + '</span>'; for (var c2 = 0; c2 < g.n; c2++) h += cellHtml(r * g.n + c2, o); }
        return h + '</div>';
    }
    function side(s, status) {
        var v = s + 1, L = R.largest(g.board, v).n, T = R.total(g.board, v), n = g.shields[s];
        return '<div class="bgr-side ' + (s ? 'op' : 'me') + '" id="bgr-side' + s + '">' + K.face(s, 22) + '<span class="nm">' + (s ? '🟠 ' + K.esc(opName()) : '🔵 You') + '</span>'
            + '<span class="sc" title="' + K.tt('biggest group · squares in total', 'กลุ่มใหญ่สุด · ช่องทั้งหมด', '가장 큰 무리 · 전체 칸') + '">▣ ' + L + ' · total ' + T + '</span>'
            + '<span class="sh' + (n ? '' : ' no') + '" title="' + K.tt('Shields left', 'โล่ที่เหลือ', '남은 방패') + '" aria-label="' + n + ' shields left">' + (n ? new Array(n + 1).join('🛡') : '🛡 0') + '</span>'
            + (status ? '<span class="st" id="bgr-st' + s + '">' + status + '</span>' : '') + '</div>';
    }
    function playHtml() {
        var pick = ui.phase === 'pick', f = ui.flip, shAt = {};
        if (f) { if (f.sh[0]) shAt[f.sq[0]] = 1; if (f.sh[1]) shAt[f.sq[1]] = 1; }
        var strip = '<div class="bgr-strip">' + side(0, pick ? (ui.mine ? '✅' : '⏳') : '') + side(1, pick ? (ui.bot ? '✅' : '⏳') : '') + '</div>';
        var board = boardHtml({ live: pick && !ui.mine, tap: pick ? (ui.mine ? ui.mine.sq : ui.tap) : null, nw: f ? f.sq : null, shAt: shAt });
        var left = g.shields[0], ctl;
        if (pick) {
            var shOn = ui.mine ? ui.mine.sh : ui.sh;
            ctl = '<div class="bgr-ctl"><button type="button" class="bgr-shb' + (shOn ? ' on' : '') + '" id="bgr-shield" onclick="BGR.shield()" aria-pressed="' + !!shOn + '"' + (left <= 0 || ui.mine ? ' disabled' : '')
                + ' title="' + K.tt('Shield: wins a clash if only you used one · spent either way', 'โล่: ชนะช่องที่ชนกันถ้าใช้ฝ่ายเดียว · ใช้แล้วหมด', '방패: 혼자 쓰면 충돌 칸을 가져감 · 쓰면 사라짐') + '">🛡 Shield ' + (shOn ? 'on' : 'off') + ' · ' + left + '</button>'
                + '<div class="bgr-clk">' + (ui.live ? K.clockHtml(liveLeft()) : K.clockHtml(demo ? ui.clk : undefined)) + '</div></div>'
                + (ui.mine ? '<button type="button" class="bgr-go wait" id="bgr-seal" disabled>✅ Sealed ' + R.label(ui.mine.sq) + (ui.mine.sh ? ' 🛡' : '') + ' <span class="w">waiting for ' + K.esc(opName()) + '…</span></button>'   // V101.501 wraps at 320 px
                    : ui.sending ? '<button type="button" class="bgr-go" id="bgr-seal" disabled>🔒 Sealing ' + R.label(ui.tap) + '…</button>'
                    : '<button type="button" class="bgr-go" id="bgr-seal" onclick="BGR.seal()"' + (ui.tap == null ? ' disabled>Tap an empty square' : ui.recon ? ' disabled>🔒 Seal ' + R.label(ui.tap) + (ui.sh ? ' 🛡' : '') : '>🔒 Seal ' + R.label(ui.tap) + (ui.sh ? ' 🛡' : '')) + '</button>');
        } else ctl = '<div class="bgr-ctl"><div class="bgr-clk"></div></div><button type="button" class="bgr-go" id="bgr-seal" disabled>' + (g.over ? '▸ Result…' : '▸ Round ' + g.round + '…') + '</button>';
        var rd = pick ? g.round : f ? f.round : g.round;
        var pill = ui.live && ui.recon ? '<span class="bgr-recon" id="bgr-recon" role="status" title="' + K.tt('Reconnecting… · the clock keeps going on the server', 'กำลังเชื่อมต่อใหม่… · เวลายังเดินต่อบนเซิร์ฟเวอร์', '다시 연결 중… · 서버 시계는 계속 갑니다') + '">Reconnecting…</span>' : '';
        var flag = ui.live ? '<button type="button" class="bgr-x" id="bgr-leave" onclick="BGR.leaveGame()" aria-label="Leave game" title="' + K.tt('Leave game · you lose this game', 'ออกจากเกม · นับเป็นแพ้', '게임 나가기 · 패배로 기록') + '">🏳</button>' : '';
        return '<div class="bgr bgr-play">' + K.top('♟ Blind Grid', pill + (pill ? '' : '<span class="bgr-rd" id="bgr-rd" title="' + K.tt('Round', 'รอบ', '라운드') + '">Round ' + rd + '/' + g.rounds + '</span>') + flag) + strip + board
            + '<div class="bgr-last" id="bgr-last" aria-live="polite">' + (ui.last ? 'Last: ' + K.esc(ui.last) : '') + '</div>' + (ui.err ? '<div class="bgr-err" id="bgr-err">' + K.esc(ui.err) + '</div>' : '') + ctl + '</div>';
    }
    function endHtml(bare) {
        if (ui.live) return liveEndHtml();
        var r = R.result(g), you = r.score[0], bot = r.score[1];
        var head = r.win === 0 ? '🏆 You win' : r.win === 1 ? '🤖 ' + BOT[0] + ' wins' : '🤝 Draw';
        var why = you !== bot ? 'biggest group' : r.win === -1 ? 'equal groups and squares (' + r.total[0] + ' each)' : 'equal groups · more squares: You ' + r.total[0] + ' · ' + BOT[0] + ' ' + r.total[1];
        var inner = '<div class="bgr-end">' + boardHtml({ g0: r.groups[0], g1: r.groups[1] }) + '</div>'
            + '<div class="bgr-score" id="bgr-score">You ' + you + ' · 🤖 ' + BOT[0] + ' ' + bot + '</div>'
            + '<div class="bgr-res' + (r.win === 0 ? ' win' : '') + '" id="bgr-final">' + head + '<small>' + K.esc(why) + '</small></div>';
        return bare ? '<div class="bgr bgr-end">' + K.top('♟ Result') + inner + '</div>' : K.endHtml('♟ Result', inner);
    }

    // ---- 🌐 a friend's room (V101.507, grid-online.js feeds it; docs/features/blind-grid-room.md) -------------------------------
    // The board is turned to my side's colours only (rule 5): value 1 is always me, the squares A1–E5 stay where they are.
    var LIVE = null, draftT = null, DRAFT_MS = 300;
    function opName() { return LIVE ? LIVE.opName : BOT[0]; }
    function liveLeft() { return Math.max(0, Math.ceil((ui.deadline - LIVE.now()) / 1000)); }
    function turned(seat) {
        var sw = function (v) { return seat === 1 && (v === 1 || v === 2) ? 3 - v : v; };
        var two = function (x) { return seat === 1 ? [x[1], x[0]] : x.slice(); };
        return { sw: sw, rec: function (r) { return r ? { round: r.round, sq: two(r.sq), sh: two(r.sh), auto: two(r.auto), took: two(r.took), wall: r.wall, out: two(r.out) } : null; }, two: two };
    }
    /** the room as this phone may see it: ctx = { id, uid, seat, room, hand, now(), guest, opName, draft(), seal(), resign() } */
    function liveSync(ctx) {
        var room = ctx.room, G = room.g, s = ctx.seat, t = ctx.now(), tr = turned(s);
        if (!ui || !ui.live || ui.id !== ctx.id) { K.stop(); ui = { live: true, id: ctx.id, round: 0, tap: null, sh: false, last: '', err: '', seen: '' }; }
        LIVE = ctx; var was = ui.recon; ui.recon = !!ctx.recon;
        g = { n: G.n, rounds: G.rounds, round: G.round, board: G.board.map(tr.sw), shields: tr.two(G.shields), hist: G.hist.map(tr.rec), over: room.status === 'done' };
        var res = room.result || {}, showing = G.phase === 'show' && t < G.showUntil, prev = ui.phase;
        ui.phase = room.status === 'done' && (res.reason !== 'score' || !showing) ? 'end' : showing ? 'flip' : 'pick';
        if (ui.round !== G.round) { ui.round = G.round; ui.tap = null; ui.sh = false; ui.sending = false; ui.err = ''; clearTimeout(draftT); }
        ui.deadline = G.phase === 'pick' ? G.deadline : G.showUntil + R.TURN * 1000;   // after the flip the next 20 s run from its end (rule 12)
        var h = ctx.hand && ctx.hand.round === G.round ? ctx.hand : null;
        ui.mine = ui.phase === 'pick' && h && h.pick ? { sq: h.pick.sq, sh: !!h.pick.sh, auto: false } : ui.phase === 'pick' && ui.sealed && ui.sealed.round === G.round ? ui.sealed.p : null;
        if (ui.phase === 'pick' && ui.tap == null && h && h.backup != null && g.board[h.backup] === R.EMPTY) ui.tap = h.backup;   // back in the room: my last tap
        ui.bot = ui.phase === 'pick' && G.phase === 'pick' && G.sealed[1 - s] ? {} : null;   // ✅ only: never where
        ui.flip = ui.phase === 'flip' ? tr.rec(G.last) : null;
        ui.last = G.last ? lastLine(tr.rec(G.last)) : '';
        var sig = ui.phase + G.round;
        if (sig !== ui.seen) {
            ui.seen = sig;
            if (ui.phase === 'flip' && prev) { var f = ui.flip; K.cue(f.wall != null ? 'tie' : f.out[0] === 's' ? 'win' : f.out[0] === 'x' ? 'lose' : 'say'); }
            if (ui.phase === 'end' && prev && prev !== 'end') { var w = liveWin(); K.cue(w === 'w' ? 'win' : w === 'l' ? 'lose' : 'tie'); }
        }
        if (was && !ui.recon && ui.draftWait) sendDraft();   // back online: the last tap goes now
        liveLog(room);
    }
    /** w | l | d for me, or null (a room closed before the start) */
    function liveWin() {
        var res = LIVE.room.result || {};
        if (res.reason === 'left') return res.left === LIVE.uid ? 'l' : 'w';
        if (res.reason !== 'score') return null;
        return res.win === -1 ? 'd' : res.win === LIVE.seat ? 'w' : 'l';
    }
    /** rule 15: game_plays (mode 'live') only for a registered member who played all 12 rounds; one row a room (bgrLogged) */
    function liveLog(room) {
        if (!window.GameLog || LIVE.guest) return;
        var res = room.result || {}, G = room.g, k = 'grid-' + LIVE.id, done = room.status === 'done';
        if (done && res.reason !== 'score') return;   // 'Opponent left' / closed: nothing
        var logged = []; try { logged = JSON.parse(K.get('bgrLogged') || '[]') || []; } catch (e) { logged = []; }
        if (logged.indexOf(k) >= 0) return;
        var end = done && ui.phase === 'end' && G.hist.length >= G.rounds, r = end ? R.result(g) : null;
        try { GameLog.see('grid', { id: k, n: end ? G.hist.length : Math.min(G.hist.length, G.rounds - 1), done: end, mode: 'live', win: end ? liveWin() : null, score: r ? String(r.score[0]) : '', res: g.hist.map(function (x) { return R.code(x, 0); }) }); } catch (e) { }
        if (end) { logged.push(k); K.put('bgrLogged', JSON.stringify(logged.slice(-30))); }
    }
    /** rule 8: the last tap as the backup, debounced; while Reconnecting… it waits and goes when the room is back */
    function sendDraft() {
        clearTimeout(draftT); if (!ui || ui.tap == null) return;
        if (ui.recon) { ui.draftWait = true; return; }
        ui.draftWait = false; var rd = ui.round, i = ui.tap;
        draftT = setTimeout(function () { if (LIVE && ui && ui.live && ui.round === rd && !ui.mine && ui.tap === i) LIVE.draft(rd, i); }, DRAFT_MS);
    }
    function liveSeal() {
        var rd = ui.round, p = { sq: ui.tap, sh: ui.sh && g.shields[0] > 0, auto: false };
        clearTimeout(draftT); ui.sending = true; ui.err = ''; K.render();
        return LIVE.seal(rd, p.sq, p.sh).then(function (x) {
            if (!ui || ui.round !== rd) return;
            ui.sending = false;
            if (x && x.ok !== false) { ui.sealed = { round: rd, p: p }; if (ui.phase === 'pick') ui.mine = p; K.cue('seal'); }
            else ui.err = 'The round already moved on';
            K.render();
        }, function (e) { if (!ui || ui.round !== rd) return; ui.sending = false; ui.err = (e && e.message) || 'Failed · try again'; K.render(); });
    }
    function leaveGame() {
        if (!ui || !ui.live || !LIVE || ui.phase === 'end') return;
        if (!window.confirm('Leave the game? It counts as a loss and ' + opName() + ' wins.')) return;   // Cancel: back to the board
        LIVE.resign();
    }
    function liveEndHtml() {
        var res = LIVE.room.result || {}, w = liveWin(), O = K.esc(opName());
        if (res.reason === 'left') {
            var inner = '<div class="bgr-end">' + boardHtml({}) + '</div>'
                + '<div class="bgr-res' + (w === 'w' ? ' win' : '') + '" id="bgr-final">' + (w === 'w' ? '🏆 You win<small>Opponent left</small>' : '🏳 You left<small>' + O + ' wins</small>') + '</div>';
            return '<div class="bgr bgr-end">' + K.top('♟ Result') + inner + K.endRow() + '</div>';
        }
        var r = R.result(g), you = r.score[0], op = r.score[1];
        var head = w === 'w' ? '🏆 You win' : w === 'l' ? '🟠 ' + O + ' wins' : '🤝 Draw';
        var why = you !== op ? 'biggest group' : r.win === -1 ? 'equal groups and squares (' + r.total[0] + ' each)' : 'equal groups · more squares: You ' + r.total[0] + ' · ' + opName() + ' ' + r.total[1];
        var inner2 = '<div class="bgr-end">' + boardHtml({ g0: r.groups[0], g1: r.groups[1] }) + '</div>'
            + '<div class="bgr-score" id="bgr-score">You ' + you + ' · 🟠 ' + O + ' ' + op + '</div>'
            + '<div class="bgr-res' + (w === 'w' ? ' win' : '') + '" id="bgr-final">' + head + '<small>' + K.esc(why) + '</small></div>';
        return '<div class="bgr bgr-end">' + K.top('♟ Result') + inner2 + K.endRow() + '</div>';   // no bots' 🏆 Top 5 here (rule 15)
    }
    var live = {
        sync: liveSync,
        html: function () { return !g || !ui || !ui.live ? '' : ui.phase === 'end' ? liveEndHtml() : playHtml(); },
        left: function () { return ui && ui.live && ui.phase === 'pick' ? liveLeft() : null; },
        state: function () { return ui && ui.live ? { phase: ui.phase, round: ui.round, sending: !!ui.sending, mine: ui.mine, recon: !!ui.recon, tap: ui.tap } : null; },
        reset: function () { LIVE = null; clearTimeout(draftT); if (ui && ui.live) { g = null; ui = null; } },
        _draftMs: function (ms) { DRAFT_MS = ms; }
    };

    window.BGR = {
        tap: tap, shield: shield, seal: seal, leaveGame: leaveGame, live: live, K: K, state: function () { return { g: g, ui: ui }; }, _flip: function (ms) { FLIP = ms; },   // _flip: the test's shorter reveal
        _demo: {   // V101.511 for grid-anim.js (the step tutorial on game-tutor.js)
            set: function (d) { K.stop(); demo = d; K.render(); },
            render: function () { K.render(); },
            duck: K.duck,
            cue: K.cue,
            put: function (k, v) { K.put(k, String(v)); },
            resume: function () { demo = null; K.render(); },
            tap: function (k, v) { if (demo && demo.tap) return demo.tap(k, v); },
            lastLine: lastLine,
            view: function (s) {
                var og = g, ou = ui;
                g = s.g; ui = s.ui;
                try { return ui.phase === 'end' ? endHtml(true) : playHtml(); }
                finally { g = og; ui = ou; }
            }
        }
    };
    window.gridOpen = function () { K.open(); };
})();
