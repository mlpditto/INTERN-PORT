/* V101.454 ♟ Blind Grid · practice with 🤖 — game 11, the first game on the 🧰 game kit (game-kit.js). Owner approved 2026-12-03
   (docs/features/blind-grid.md, Lite: bots only, a one-page voiced ❓ tour, music; 🏆 Top 5 on the end screen).
   You 🔵 and one 🤖 🟠 (Fox, 🥄 1–3) pick an empty square of a 5 × 5 board in secret at the same time, 12 rounds. Different
   squares: each takes its own. The same square: a 🧱 wall, unless only one side turned on 🛡 (2 each, spent clash or not). Then
   the largest group joined up / down / left / right wins; equal → more squares; still equal → 🤝. 20 s a round; out of time =
   the tapped square, or a random empty one, never with 🛡. No pts, no beri. Rules + bots: grid-rules.js (window.GridRules).
   Kept on the phone: bgrLevel, bgrSound, bgrStats, bgrTourSeen (the kit, key 'bgr' — 'bw' is ⚫ Shadow tiles).
   game_plays: game 'grid', mode 'l<level>', score = my largest group, win 'w' | 'l' | 'd', res a round: t took · c clash 🧱 ·
   s won with 🛡 · x lost to their 🛡 · o out of time. Opens at LV.7 (game-lock.js). window.gridOpen, window.BGR. */
(function () {
    'use strict';
    if (!window.GameKit || !window.GridRules) return;
    var R = window.GridRules, g = null, ui = null, FLIP = 1700;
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
            ['ตาละยี่สิบวินาที หมดเวลาสุ่มช่องให้', '⏱ 20 s a round · out of time = a random square', '⏱ 한 라운드 20초 · 시간 초과 = 무작위 칸']],
        voice: 'grid-voice/t', music: 'assets/sounds/grid-bgm.mp3',
        seats: [2, 2], seat: 2, turn: R.TURN, unit: 'round', botMs: [1000, 6000], bots: [BOT], back: 'lobby', backName: 'Lobby',
        timeout: ['out of time = a random square', 'หมดเวลา = สุ่มช่องให้', '시간 초과 = 무작위 칸'],
        reset: function () { g = null; ui = null; },
        start: function (K, seed) { g = R.create(seed); ui = { id: K.newId(), lv: K.cfg.lv, last: '', recorded: false }; round(true); },
        lobby: function (K) { return '<div class="bgr-vs" id="bgr-vs">' + K.face(0, 26) + '<b>🔵 You</b><span>vs</span><b>🟠 ' + BOT[0] + '</b>' + K.face(1, 26) + '</div>'; },
        view: function () { return !g ? '' : ui.phase === 'end' ? endHtml() : playHtml(); },
        log: function (K) {
            if (!g) return null;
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
    function tap(i) {
        if (!g || ui.phase !== 'pick' || ui.mine || g.board[i] !== R.EMPTY) return;
        ui.tap = i; K.cue('tap'); K.render();
    }
    function shield() {
        if (!g || ui.phase !== 'pick' || ui.mine || g.shields[0] <= 0) return;
        ui.sh = !ui.sh; K.cue('tap'); K.render();
    }
    function seal() {
        if (!g || ui.phase !== 'pick' || ui.mine || ui.tap == null) return;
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
        var a = R.label(rec.sq[0]), b = R.label(rec.sq[1]), t = rec.auto[0] ? '⏱ Out of time · ' : '';
        if (rec.wall != null) return t + 'Clash at ' + a + ' → 🧱' + (rec.sh[0] ? ' · both 🛡 spent' : '');
        if (rec.out[0] === 's') return t + 'Your 🛡 took ' + a;
        if (rec.out[0] === 'x') return t + BOT[0] + '’s 🛡 took ' + a;
        var s = [];
        if (rec.sh[0]) s.push('your 🛡 spent'); if (rec.sh[1]) s.push(BOT[0] + '’s 🛡 spent');
        return t + 'You took ' + a + ' · ' + BOT[0] + ' took ' + b + (s.length ? ' · ' + s.join(' · ') : '');
    }

    // ---- screens ---------------------------------------------------------------------------------------------------------
    function cellHtml(i, o) {
        var v = g.board[i], cls = 'bgr-sq', txt = '', what = 'empty';
        if (v === 1) { cls += ' me'; txt = '●'; what = 'yours'; } else if (v === 2) { cls += ' op'; txt = '◆'; what = BOT[0] + '’s'; } else if (v === R.WALL) { cls += ' wall'; txt = '🧱'; what = 'wall'; }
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
        return '<div class="bgr-side ' + (s ? 'op' : 'me') + '" id="bgr-side' + s + '">' + K.face(s, 22) + '<span class="nm">' + (s ? '🟠 ' + BOT[0] : '🔵 You') + '</span>'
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
                + '<div class="bgr-clk">' + K.clockHtml() + '</div></div>'
                + (ui.mine ? '<button type="button" class="bgr-go wait" id="bgr-seal" disabled>✅ Sealed ' + R.label(ui.mine.sq) + (ui.mine.sh ? ' 🛡' : '') + ' <span class="w">waiting for ' + BOT[0] + '…</span></button>'   // V101.501 wraps at 320 px
                    : '<button type="button" class="bgr-go" id="bgr-seal" onclick="BGR.seal()"' + (ui.tap == null ? ' disabled>Tap an empty square' : '>🔒 Seal ' + R.label(ui.tap) + (ui.sh ? ' 🛡' : '')) + '</button>');
        } else ctl = '<div class="bgr-ctl"><div class="bgr-clk"></div></div><button type="button" class="bgr-go" id="bgr-seal" disabled>' + (g.over ? '▸ Result…' : '▸ Round ' + g.round + '…') + '</button>';
        var rd = pick ? g.round : f ? f.round : g.round;
        return '<div class="bgr bgr-play">' + K.top('♟ Blind Grid', '<span class="bgr-rd" id="bgr-rd" title="' + K.tt('Round', 'รอบ', '라운드') + '">Round ' + rd + '/' + g.rounds + '</span>') + strip + board
            + '<div class="bgr-last" id="bgr-last" aria-live="polite">' + (ui.last ? 'Last: ' + K.esc(ui.last) : '') + '</div>' + ctl + '</div>';
    }
    function endHtml() {
        var r = R.result(g), you = r.score[0], bot = r.score[1];
        var head = r.win === 0 ? '🏆 You win' : r.win === 1 ? '🤖 ' + BOT[0] + ' wins' : '🤝 Draw';
        var why = you !== bot ? 'biggest group' : r.win === -1 ? 'equal groups and squares (' + r.total[0] + ' each)' : 'equal groups · more squares: You ' + r.total[0] + ' · ' + BOT[0] + ' ' + r.total[1];
        var inner = '<div class="bgr-end">' + boardHtml({ g0: r.groups[0], g1: r.groups[1] }) + '</div>'
            + '<div class="bgr-score" id="bgr-score">You ' + you + ' · 🤖 ' + BOT[0] + ' ' + bot + '</div>'
            + '<div class="bgr-res' + (r.win === 0 ? ' win' : '') + '" id="bgr-final">' + head + '<small>' + K.esc(why) + '</small></div>';
        return K.endHtml('♟ Result', inner);
    }

    window.BGR = { tap: tap, shield: shield, seal: seal, K: K, state: function () { return { g: g, ui: ui }; }, _flip: function (ms) { FLIP = ms; } };   // _flip: the test's shorter reveal
    window.gridOpen = function () { K.open(); };
})();
