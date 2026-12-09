/* V101.467 🎪 Party Night · a family party of mini-games vs 🤖, game 14 (owner approved 2026-12-04, docs/features/party-night.md; our
   own mini-games) — on the 🧰 game kit (game-kit.js): the popup, 🔊 / ❓ / ✕, 🎵 music, the one-page voiced tour, the lobby, the bot
   seats, the round clock, the end row and 🏆 All time Top 5 come from GameKit. Rules + bots in party-rules.js.
   A night = 5 rounds, each one of 🎈 Pop Last (25 s) · 🐑 Lonely Gate (3 picks × 11 s) · ⏱ Ten Seconds (20 s) · 🎯 Point Eight (25 s,
   owner approved 2026-12-05, ×0.8), everyone at the same time: a title card (3 s, tap to skip) → the mini-game → the round result
   (3 s) → the next. Places → 3 · 2 · 1 points, round 5 ×2; the podium at the end, a tie at the top = 🤝 a shared win.
   You + 2–5 bots (3–6 seats), 🥄 1–3.
   The bots plan their move from PartyRules.view() at the start (their size, gate, time, number) and act on their own clock — never
   on mine; they never see my 🎯 number before the lock-in (the view hides it). The pop point is never in the DOM before the result
   (the balloon's wobble depends on its size only). ⏱ uses performance.now() between my two taps and stands still while ❓ is open
   (the kit's clock and bot moves do too). 🎯 keeps the full 15 s (a pick can change until the lock-in); the round result draws
   everyone's number on a 0–100 line with the average and the 🎯 target.
   🎵 party-a 'Balloon Pop Groove' — owner's pick 2026-12-04 (assets/sounds/party-bgm.mp3). Voice party-voice/t1…t6, one per tour
   line in order: line 5 🎯 = t5, line 6 points = t6 (🎯 sits with the mini-games, points last — owner 2026-12-05).
   No pts, no beri. Kept: ptSeats, ptLevel, ptSound, ptStats, ptTourSeen, ptAnimSeen.
   V101.469 the 🎬 step tutorial (party-anim.js, PTAnim on game-tutor.js; owner-approved script 2026-12-05) paints these same screens
   through PT._demo — the first open (ptAnimSeen) shows it paused on step 1; ❓ replays it outside a night (mid-night ❓ keeps the
   one-page tour, whose clock-pause the night needs); its 📄 Rules = the tour above (t1…t6 untouched). While it is open nothing is
   played or logged (log returns null).
   V101.509 🌐 Friends (docs/features/party-room.md): spec.net → PTOnline (party-online.js); a room's night is drawn by these same
   screens through PT._live from the room turned so my seat is seat 0, my taps go to the referee, no tap-to-skip (R11), no 🏆 board.
   game_plays: game 'party', mode '<n>p-l<lv>', 5 rounds, score = my points, win 'w' when I win (a 🤝 shared win counts), res per
   round = the mini-game + my place (b1 🎈 1st · g2 🐑 2nd · t4 ⏱ 4th · p1 🎯 1st). Opens at LV.3 (game-lock.js). window.partyOpen, window.PT (tests). */
(function () {
    'use strict';
    var R = function () { return window.PartyRules; };
    var g = null, ui = null, tick = null, demo = null, lv = null, LV = null, MS = { card: 3000, result: 3000, reveal: 2200, end: 700, pump: [380, 720] };   // demo: V101.469 the step tutorial (party-anim.js) paints the screens from its own state
    var GATE = [['🟥', 'Red', 'แดง'], ['🟨', 'Yellow', 'เหลือง'], ['🟦', 'Blue', 'น้ำเงิน']];
    var CSS = '#ptModal .pt-dots{display:flex;gap:2px;align-items:center;font-size:.74em;margin-right:2px;white-space:nowrap}#ptModal .pt-dots i{font-style:normal;min-width:14px;text-align:center;color:#a78bfa}#ptModal .pt-dots i.ok{color:#86efac}#ptModal .pt-dots i.now{color:#f472b6}'
        + '#ptModal .pt-strip{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px}#ptModal .pt-sc{min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;background:#2b1a4a;border:1px solid #45306e;border-radius:10px;padding:4px 1px;font-size:.7em;font-weight:800;color:#c4b5fd;line-height:1.2}'
        + '#ptModal .pt-sc .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fdf4ff}#ptModal .pt-sc .nm.lg{font-size:.8em;letter-spacing:-.3px}#ptModal .pt-sc b{color:#fde68a;font-size:1.15em}#ptModal .pt-sc.me{border-color:#f472b6}#ptModal .pt-sc .st{min-height:1.1em}'
        + '#ptModal .pt-head{text-align:center;line-height:1.3}#ptModal .pt-head b{display:block;color:#fde68a;font-size:.98em}#ptModal .pt-head small{color:#c4b5fd;font-weight:700;font-size:.8em}'
        + '#ptModal .pt-card{border:0;width:100%;background:#2b1a4a;border-radius:18px;padding:22px 10px;color:#fdf4ff;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}#ptModal .pt-card .ic{font-size:3em;line-height:1}#ptModal .pt-card b{font-size:1.25em;color:#fde68a}#ptModal .pt-card small{color:#c4b5fd;font-weight:700}#ptModal .pt-card .x2{color:#fb923c;font-weight:900}'
        + '#ptModal .pt-stage{display:flex;align-items:center;justify-content:center;min-height:200px;position:relative}'
        + '#ptModal .pt-bal{border-radius:50% 50% 47% 47%;background:radial-gradient(circle at 35% 30%,#fbcfe8,#ec4899 55%,#9d174d);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:1.6em;text-shadow:0 1px 2px #0006;position:relative;transition:width .15s,height .15s;animation:ptw var(--d,2s) ease-in-out infinite}'
        + '#ptModal .pt-bal::after{content:"";position:absolute;bottom:-14px;left:50%;width:2px;height:14px;background:#f9a8d4}#ptModal .pt-pop{font-size:4em;line-height:1}'
        + '@keyframes ptw{0%,100%{transform:rotate(calc(var(--w,1deg)*-1)) scale(1)}50%{transform:rotate(var(--w,1deg)) scale(1.02)}}'
        + '#ptModal .pt-others{display:flex;flex-wrap:wrap;gap:6px 10px;justify-content:center;font-size:.8em;font-weight:800;color:#c4b5fd}#ptModal .pt-others span{display:inline-flex;align-items:center;gap:3px}'
        + '#ptModal .pt-acts{display:flex;gap:8px}#ptModal .pt-acts>button{min-width:0}#ptModal .pt-big{flex:2;border:0;border-radius:16px;background:#db2777;color:#fff;font-weight:900;font-size:1.15em;padding:14px 8px;min-height:56px;white-space:nowrap}#ptModal .pt-big:disabled,#ptModal .pt-alt:disabled{opacity:.45;cursor:default}'
        + '#ptModal .pt-alt{flex:1;border:1px solid #45306e;border-radius:16px;background:#2b1a4a;color:#fdf4ff;font-weight:900;font-size:1.05em;padding:12px 6px;min-height:56px;white-space:nowrap}'
        + '#ptModal .pt-gates{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#ptModal .pt-gate{border:2px solid #45306e;background:#2b1a4a;border-radius:16px;color:#fdf4ff;padding:12px 2px;min-height:96px;display:flex;flex-direction:column;align-items:center;gap:4px;font-weight:900;min-width:0}'
        + '#ptModal .pt-gate .ic{font-size:2.2em;line-height:1}#ptModal .pt-gate.on{border-color:#f472b6;background:#4a1d4f;box-shadow:0 0 0 2px #f472b6}#ptModal .pt-gate small{font-size:.72em;color:#c4b5fd;font-weight:800}#ptModal .pt-gate .who{display:flex;flex-wrap:wrap;gap:2px;justify-content:center;min-height:20px}#ptModal .pt-gate .lf{color:#86efac}'
        + '#ptModal .pt-clk{font-size:3em;font-weight:900;color:#fde68a;text-align:center;letter-spacing:1px;font-variant-numeric:tabular-nums}#ptModal .pt-clk.hid{color:#a78bfa}'
        + '#ptModal .pt-line{font-size:.82em;font-weight:800;color:#fde68a;text-align:center;min-height:1.3em}'
        + '#ptModal .pt-pod{display:grid;grid-template-columns:1fr 1fr 1fr;align-items:end;gap:6px;text-align:center}#ptModal .pt-pod>div{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;font-weight:800;font-size:.8em;color:#fdf4ff}'
        + '#ptModal .pt-pod .blk{width:100%;border-radius:10px 10px 0 0;background:#45306e;display:flex;align-items:flex-start;justify-content:center;padding-top:4px;font-size:1.4em}#ptModal .pt-pod .p1 .blk{height:70px;background:#b45309}#ptModal .pt-pod .p2 .blk{height:50px}#ptModal .pt-pod .p3 .blk{height:36px}'
        + '#ptModal .pt-pod .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ptModal .pt-pod b{color:#fde68a}'
        + '#ptModal .pt-num{font-size:2.4em;min-height:1.2em}'
        + '#ptModal .pt-pad{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}#ptModal .pt-key{border:1px solid #45306e;border-radius:12px;background:#2b1a4a;color:#fdf4ff;font-weight:900;font-size:1.1em;padding:8px 0;min-height:44px}#ptModal .pt-key.op{background:#4a1d4f;border-color:#f472b6;color:#fde68a}'
        + '#ptModal .pt-nl{position:relative;height:66px;margin:4px 14px 14px;border-bottom:2px solid #45306e}#ptModal .pt-nl>span{position:absolute;transform:translateX(-50%)}'
        + '#ptModal .pt-nl .pt-nl-p{display:flex;flex-direction:column;align-items:center;font-size:.62em;font-weight:800;color:#c4b5fd;line-height:1.1}#ptModal .pt-nl .pt-nl-p.win small{color:#fde68a}'
        + '#ptModal .pt-nl .pt-nl-t{bottom:-10px;font-size:.95em;z-index:1}#ptModal .pt-nl .pt-nl-a{bottom:0;width:2px;height:14px;background:#a78bfa}'
        + '#ptModal .pt-nl .e{position:absolute;bottom:-16px;font-size:.6em;font-weight:800;color:#a78bfa;font-style:normal}'
        + '@media (max-width:359px){#ptModal .pt-sc{font-size:.62em}#ptModal .pt-dots{font-size:.62em;gap:1px}#ptModal .pt-dots i{min-width:9px}#ptModal .pt-play .pt-top h3{font-size:.94em}#ptModal .pt-big{font-size:1.02em}#ptModal .pt-gate{min-height:84px}}';

    var K = GameKit.create({
        key: 'pt', game: 'party', name: 'Party Night', icon: '🎪', th: 'ปาร์ตี้ไนท์ · มินิเกมพร้อมกันทั้งวง', ko: '파티 나이트 · 다 같이 미니게임',
        theme: { bg: '#1f1235', card: '#2b1a4a', line: '#45306e', accent: '#db2777', hi: '#f472b6', title: '#fde68a', text: '#f1f5f9', soft: '#c4b5fd', mute: '#a78bfa', ink: '#fdf4ff' },
        rule: ['5 quick mini-games · everyone plays at the same time<br>1st 3 · 2nd 2 · 3rd 1 points · the last round counts ×2',
            'ห้ามินิเกมสั้น ๆ ทุกคนเล่นพร้อมกัน · ที่หนึ่งได้ 3 ที่สองได้ 2 ที่สามได้ 1 รอบสุดท้ายคูณสอง', '짧은 미니게임 5개 · 모두 동시에 · 1등 3점 2등 2점 3등 1점, 마지막 라운드는 2배'],
        tour: [['ห้ามินิเกมสั้น ๆ ทุกคนเล่นพร้อมกันนะคะ', '5 quick mini-games · everyone plays at the same time', '짧은 미니게임 5개 · 모두 동시에'],
            ['สูบลูกโป่งแล้วหยุดก่อนแตก ลูกใหญ่สุดชนะค่ะ', '🎈 Pump the balloon and stop before it pops · biggest wins', '🎈 풍선을 불고 터지기 전에 멈춰요 · 가장 큰 풍선이 승리'],
            ['เลือกประตูที่คนเลือกน้อยที่สุดนะคะ', '🐑 Pick the gate the fewest others pick', '🐑 가장 적게 고른 문을 골라요'],
            ['หยุดนาฬิกาที่ซ่อนอยู่ให้ตรงสิบวินาทีค่ะ', '⏱ Stop the hidden clock at 10.00 s', '⏱ 숨은 시계를 10.00초에 멈춰요'],
            ['เลือกเลขศูนย์ถึงร้อย ใกล้แปดสิบเปอร์เซ็นต์ของค่าเฉลี่ยที่สุดชนะค่ะ', '🎯 Pick 0–100 · nearest to 0.8 × the average wins', '🎯 0–100 중에서 평균의 0.8에 가장 가까우면 승리'],
            ['ที่หนึ่งได้สาม ที่สองได้สอง ที่สามได้หนึ่ง รอบสุดท้ายคะแนนคูณสองค่ะ', '1st 3 · 2nd 2 · 3rd 1 points · the last round counts double', '1등 3점 · 2등 2점 · 3등 1점 · 마지막 라운드는 2배']],
        voice: 'party-voice/t', music: 'assets/sounds/party-bgm.mp3',
        seats: [3, 6], seat: 4, level: 2, turn: 15, botMs: [700, 4500],
        bots: [['Fox', '1320211'], ['Owl', '0102031'], ['Cat', '3211102'], ['Bear', '1111111'], ['Duck', '0000000']],
        cues: { pump: [[520, .04]], pop: [[160, .2]], gate: [[700, .05], [880, .08]] },
        css: CSS,
        net: function () { return window.PTOnline || null; },   // V101.509 🌐 Friends (party-online.js, docs/features/party-room.md)
        note: function (K) { return '<div class="pt-note" id="pt-clock" title="' + K.tt('', '🎈 🎯 25 วินาที · 🐑 3 ครั้ง ครั้งละ 11 วินาที · ⏱ 20 วินาที · หมดเวลา = 🎈 หยุดที่ขนาดนั้น · 🐑 สุ่มประตู · ⏱ ที่สุดท้าย · 🎯 สุ่มเลข', '🎈 🎯 25초 · 🐑 11초씩 3번 · ⏱ 20초 · 시간 초과 = 🎈 그 크기로 멈춤 · 🐑 무작위 문 · ⏱ 꼴찌 · 🎯 무작위 숫자') + '">⏱ 🎈 🎯 25 s · 🐑 3 × 11 s · ⏱ 20 s · out of time = 🎈 stops · 🐑 a random gate · ⏱ last · 🎯 a random number</div>'; },
        reset: function () { stopTick(); g = null; ui = null; },
        onClose: function () { stopTick(); if (window.PTAnim && PTAnim.active()) PTAnim.stop(true); demo = null; },   // V101.469 ✕ ends the tutorial for good (ptAnimSeen)
        tutorial: function () { return !!(!g && !room() && window.PTAnim && PTAnim.start()); },   // V101.469 the first open (ptAnimSeen) and ❓ outside a night; mid-night ❓ keeps the one-page tour (the clocks pause under it)
        start: function (K, seed) { stopTick(); g = R().create(K.players(), seed); ui = { id: K.newId(), res: [], phase: 'card', rec: false, me: {}, line: '' }; card(); },
        view: function (K) { return demo ? demo.html() : !g ? '' : g.over && ui.phase === 'end' ? endHtml() : playHtml(); },
        after: function (K) { if (demo && demo.after) demo.after(); },   // V101.469 the tutorial's highlights
        log: function (K) { if (!g || demo) return null; var w = won(); return { id: ui.id, n: g.r, done: !!(g.over && ui.phase === 'end'), mode: K.mode(), win: g.over ? (w ? 'w' : 'l') : null, score: String(g.pts[0]), res: ui.res.slice() }; }
    });
    var esc = K.esc;
    function room() { var N = window.PTOnline; return !!(N && N.active()); }   // V101.509 a 🌐 room is open (its screens: PT._live)
    /** the round clock: in a room the server's deadline (party-online.js), else the kit's own */
    function clk() { return lv ? K.clockHtml(lv.left()) : K.clockHtml(); }
    function won() { return !!(g && g.over && g.over.win.indexOf(0) >= 0); }
    function info(k) { return R().INFO[k]; }
    function rd() { return R().cur(g); }

    // ---- ⏱ my own clock pauses while ❓ is open (the kit holds its clock and the bots; my performance.now() needs this) ------------
    var kTour = K.tour, kEnd = K.tourEnd;
    K.tour = function () { if (ui && ui.me.t0 && !ui.me.pauseAt) ui.me.pauseAt = performance.now(); kTour(); };
    K.tourEnd = function () { if (ui && ui.me.pauseAt) { ui.me.paused += performance.now() - ui.me.pauseAt; ui.me.pauseAt = 0; } kEnd(); };
    function elapsed() { var m = ui && ui.me; if (!m || !m.t0) return 0; var now = m.pauseAt || performance.now(); return Math.max(0, (now - m.t0 - m.paused) / 1000); }
    function stopTick() { if (tick) { clearInterval(tick); tick = null; } }

    // ---- the night: title card → play → result → next --------------------------------------------------------------------------
    function card() { ui.phase = 'card'; ui.line = ''; K.later(play, MS.card); }
    function play() {
        if (!g || ui.phase !== 'card') return;
        var k = rd().game; ui.phase = 'play'; ui.me = { paused: 0 }; K.cue('seat');
        if (k === 'b') playBalloon(); else if (k === 'g') playGate(); else if (k === 'p') playPoint(); else playClock();
        K.render();
    }
    function allDone() {
        var Rr = rd(); if (!Rr || Rr.done) return false;
        if (Rr.game === 'b') return Rr.size.every(function (x, s) { return Rr.popped[s] || Rr.stop[s]; });
        if (Rr.game === 't') return Rr.stop.every(function (x) { return x; });
        return false;
    }
    function maybeEnd() { if (allDone() && !ui.ending) { ui.ending = true; K.clockStop(); K.later(roundEnd, MS.end); } }
    function roundEnd() {
        if (!g || ui.phase !== 'play') return;
        K.clockStop(); stopTick(); ui.ending = false;
        var Rr = R().finish(g); if (!Rr) return;
        ui.res.push(Rr.game + Rr.place[0]); ui.phase = 'result';
        K.cue(Rr.place[0] === 1 ? 'win' : Rr.place[0] === g.n ? 'lose' : 'say');
        K.later(nextRound, MS.result); K.render();
    }
    function nextRound() {
        if (!g || ui.phase !== 'result') return;
        if (g.over) { ui.phase = 'end'; if (!ui.rec) { ui.rec = true; K.record(won()); K.cue(won() ? 'win' : 'lose'); } K.render(); return; }
        R().next(g); card(); K.render();
    }

    // 🎈 -----------------------------------------------------------------------------------------------------------------------------
    function playBalloon() {
        K.clockStart(roundEnd, info('b').sec);
        g.players.forEach(function (p, s) {
            if (!s) return;
            var target = R().botTarget(R().view(g, s), p.level, Math.random);   // planned now, from the view only (no pop point)
            var step = function () {
                var Rr = rd(); if (!Rr || Rr.done || Rr.game !== 'b' || ui.phase !== 'play') return;
                if (Rr.size[s] >= target) { R().stop(g, s); K.render(); return maybeEnd(); }
                var r = R().pump(g, s); if (r.popped) { K.render(); return maybeEnd(); }
                K.later(step, MS.pump[0] + Math.random() * (MS.pump[1] - MS.pump[0]));
            };
            K.later(step, 300 + Math.random() * 700);
        });
    }
    function balloonHtml() {
        var v = R().view(g, 0).play, sz = v.size, d = Math.min(190, 64 + sz * 7), mine = !v.popped && !v.stop;
        // the wobble depends on the size only: more in the middle sizes (10–14), the same for every pop point
        var w = sz >= 10 && sz <= 14 ? 4 : sz >= 6 ? 2.5 : 1.5, sp = sz >= 10 && sz <= 14 ? 0.9 : 1.6;
        var stage = v.popped ? '<div class="pt-pop" id="pt-pop" aria-label="Popped">💥</div>'
            : '<div class="pt-bal" id="pt-bal" style="width:' + d + 'px;height:' + Math.round(d * 1.12) + 'px;--w:' + w + 'deg;--d:' + sp + 's" aria-label="Size ' + sz + '"><span id="pt-size">' + sz + '</span></div>';
        return '<div class="pt-stage">' + stage + '</div>' + clk() + others(v.done)
            + '<div class="pt-line" id="pt-line">' + (v.popped ? '💥 Popped · size 0 this round' : v.stop ? '✋ Kept size ' + sz : 'Pump · stop before it pops') + '</div>'
            + '<div class="pt-acts"><button type="button" class="pt-big" id="pt-pump" onclick="PT.pump()"' + (mine ? '' : ' disabled') + '>🎈 Pump</button><button type="button" class="pt-alt" id="pt-stop" onclick="PT.stop()"' + (mine ? '' : ' disabled') + '>✋ Stop</button></div>';
    }

    // 🐑 -----------------------------------------------------------------------------------------------------------------------------
    function playGate() { ui.gpick = 1; pickStart(); }
    function pickStart() {
        ui.reveal = false; ui.timedOut = false;
        K.clockStart(function () { if (!g || ui.phase !== 'play' || ui.reveal) return; ui.timedOut = R().cur(g).now[0] < 0; gateOpen(); }, info('g').sec);
        g.players.forEach(function (p, s) {
            if (!s) return;
            var gt = R().botGate(R().view(g, s), p.level, Math.random);   // planned now: the picks of this pick are not in the view
            K.bot(function () { var Rr = rd(); if (!Rr || Rr.done || Rr.game !== 'g' || ui.reveal || ui.phase !== 'play') return; R().pick(g, s, gt); K.render(); gateReady(); });
        });
    }
    function gateReady() { var Rr = rd(); if (Rr.now.every(function (x) { return x >= 0; }) && !ui.reveal && !ui.wait) { ui.wait = true; K.later(function () { ui.wait = false; if (!ui.reveal && rd() && !rd().done && rd().game === 'g' && rd().now.every(function (x) { return x >= 0; })) gateOpen(); }, 400); } }
    function gateOpen() {
        if (!g || ui.phase !== 'play' || ui.reveal) return;
        K.clockStop(); R().open(g); ui.reveal = true; K.cue('gate');
        K.later(function () {
            if (!g || ui.phase !== 'play') return;
            if (rd().k >= info('g').picks) return roundEnd();
            ui.gpick++; pickStart(); K.render();
        }, MS.reveal);
        K.render();
    }
    function gateHtml() {
        var v = R().view(g, 0).play, last = ui.reveal ? v.picks[v.picks.length - 1] : null, got = ui.reveal ? v.got[v.got.length - 1] : null;
        var gates = GATE.map(function (x, i) {
            var inner = '';
            if (last) { var who = []; last.forEach(function (gt, s) { if (gt === i) who.push(K.face(s, 18, g.players)); }); var lf = null; last.forEach(function (gt, s) { if (gt === i) lf = got[s]; }); inner = '<span class="who">' + who.join('') + '</span><small class="lf">' + (lf == null ? '—' : '🌿 ' + lf) + '</small>'; }
            else inner = '<small>' + x[1] + '</small>';
            return '<button type="button" class="pt-gate' + (!last && v.mine === i ? ' on' : '') + (last && last[0] === i ? ' on' : '') + '" id="pt-g' + i + '" onclick="PT.gate(' + i + ')"' + (last ? ' disabled' : '') + ' aria-pressed="' + ((last ? last[0] : v.mine) === i) + '" title="' + K.tt(x[1] + ' gate', 'ประตู' + x[2], '') + '"><span class="ic" aria-hidden="true">' + x[0] + '</span>' + inner + '</button>';
        }).join('');
        var chose = v.chose.map(function (c) { return c; });
        return '<div class="pt-head"><small id="pt-pick">Pick ' + Math.min(ui.gpick, 3) + '/3 · 🌿 ' + v.leaf[0] + '</small></div><div class="pt-gates" id="pt-gates">' + gates + '</div>'
            + (ui.reveal ? '' : clk()) + (ui.reveal ? '' : others(chose, '✅'))
            + '<div class="pt-line" id="pt-line">' + (ui.reveal ? (ui.timedOut ? (lv ? '⏳ No gate this pick · ' : '⏱ Out of time · a random gate · ') : '') + 'You got 🌿 ' + got[0] : v.mine >= 0 ? 'Picked ' + GATE[v.mine][0] + ' · it can change until the gates open' : 'Tap a gate in secret') + '</div>';
    }

    // ⏱ -----------------------------------------------------------------------------------------------------------------------------
    function playClock() {
        K.clockStart(roundEnd, info('t').sec);
        g.players.forEach(function (p, s) {
            if (!s) return;
            var t = R().botTime(R().view(g, s), p.level, Math.random);   // planned now; the bot's own ▶ Go and ✋ Stop
            K.later(function () {
                if (!g || ui.phase !== 'play' || rd().game !== 't') return; R().go(g, s); K.render();
                K.later(function () { if (!g || ui.phase !== 'play' || rd().game !== 't') return; R().clock(g, s, t); K.render(); maybeEnd(); }, t * 1000);
            }, 400 + Math.random() * 2600);
        });
    }
    function clockText() {
        var m = ui.me; if (!m.t0) return '0.00'; if (m.stop != null) return '?.??';
        var e = elapsed(); return e < info('t').show ? e.toFixed(2) : '?.??';
    }
    function clockHtml2() {
        var v = R().view(g, 0).play, go = v.go[0], st = v.stop[0], txt = clockText();
        return '<div class="pt-clk' + (txt === '?.??' ? ' hid' : '') + '" id="pt-clk" aria-live="off">' + txt + '</div>' + clk() + others(v.stop)
            + '<div class="pt-line" id="pt-line">' + (st ? '✋ Stopped · your time shows at the result' : go ? 'Stop at 10.00 s · the clock hides after 3 s' : 'Tap ▶ Go to start your own clock') + '</div>'
            + '<div class="pt-acts"><button type="button" class="pt-big" id="pt-go" onclick="' + (go ? 'PT.halt()' : 'PT.go()') + '"' + (st ? ' disabled' : '') + '>' + (go ? '✋ Stop' : '▶ Go') + '</button></div>';
    }

    // 🎯 -----------------------------------------------------------------------------------------------------------------------------
    function playPoint() {
        ui.np = '';
        K.clockStart(roundEnd, info('p').sec);   // the full 25 s: every pick can change until the lock-in
        g.players.forEach(function (p, s) {
            if (!s) return;
            var n = R().botPoint(R().view(g, s), p.level, Math.random);   // planned now, from the view only (my number is not in it)
            K.bot(function () { var Rr = rd(); if (!Rr || Rr.done || Rr.game !== 'p' || ui.phase !== 'play') return; R().point(g, s, n); K.render(); });
        });
    }
    function pointHtml() {
        var v = R().view(g, 0).play, mine = v.mine;
        var key = function (d) { return '<button type="button" class="pt-key" id="pt-k' + d + '" onclick="PT.key(' + d + ')">' + d + '</button>'; };
        var pad = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(key).join('')
            + '<button type="button" class="pt-key op" id="pt-minus" onclick="PT.add(-1)" aria-label="minus 1">−</button>' + key(0)
            + '<button type="button" class="pt-key op" id="pt-plus" onclick="PT.add(1)" aria-label="plus 1">+</button>';
        return '<div class="pt-clk pt-num" id="pt-num" aria-live="off">' + (mine == null ? '—' : mine) + '</div>' + clk() + others(v.chose, '✅')
            + '<div class="pt-line" id="pt-line">' + (mine == null ? 'Pick 0–100 in secret · nearest to 🎯 0.8 × the average' : 'Picked ' + mine + ' · it can change until the time ends') + '</div>'
            + '<div class="pt-pad" id="pt-pad">' + pad + '</div>';
    }
    /** the round result: everyone's number on a 0–100 line, the average |, the 🎯 target, the nearest highlighted */
    function numLineHtml(Rr) {
        var marks = g.players.map(function (p, s) {
            if (Rr.num[s] == null) return '';
            return '<span class="pt-nl-p' + (Rr.place[s] === 1 ? ' win' : '') + '" style="left:' + Rr.num[s] + '%;top:' + (s % 2 ? 0 : 24) + 'px">' + K.face(s, 16, g.players) + '<small>' + Rr.num[s] + '</small></span>';
        }).join('');
        return '<div class="pt-nl" id="pt-nl" role="img" aria-label="Everyone\'s number on a 0 to 100 line · average ' + Rr.avg + ' · target ' + Rr.target.toFixed(2) + '">'
            + '<i class="e" style="left:0">0</i><i class="e" style="right:0">100</i>'
            + '<span class="pt-nl-a" style="left:' + Rr.avg + '%" title="' + K.tt('average ' + Rr.avg, 'ค่าเฉลี่ย ' + Rr.avg, '') + '"></span>'
            + '<span class="pt-nl-t" style="left:' + Rr.target + '%" title="' + K.tt('target ' + Rr.target.toFixed(2), 'เป้า ' + Rr.target.toFixed(2), '') + '">🎯</span>' + marks + '</div>';
    }

    // ---- shared pieces ---------------------------------------------------------------------------------------------------------------
    function others(done, mark) {
        return '<div class="pt-others" id="pt-others">' + g.players.map(function (p, s) { return s ? '<span>' + K.face(s, 18, g.players) + (done[s] ? (mark || '✋') : '⏳') + '</span>' : ''; }).join('') + '</div>';
    }
    function dots() {
        return '<span class="pt-dots" id="pt-dots" aria-label="Round ' + Math.min(5, g.r + (ui.phase === 'result' || ui.phase === 'end' ? 0 : 1)) + ' of 5">' + [0, 1, 2, 3, 4].map(function (i) {
            var done = i < g.r, now = !done && i === g.r && ui.phase !== 'result';
            return '<i class="' + (done ? 'ok' : now ? 'now' : '') + '">' + (done ? '✓' : i === 4 ? '🔥' : now ? '●' : '○') + '</i>';
        }).join('') + '</span>';
    }
    function strip() {
        var hi = Math.max.apply(null, g.pts), lead = g.pts.filter(function (x) { return x === hi; }).length === 1 && hi > 0;
        return '<div class="pt-strip" id="pt-strip">' + g.players.map(function (p, s) {
            return '<div class="pt-sc' + (s ? '' : ' me') + '">' + K.face(s, 20, g.players) + K.seatName(s, g.players) + '<b>' + g.pts[s] + (lead && g.pts[s] === hi ? '👑' : '') + '</b></div>';
        }).join('') + '</div>';
    }
    function head() {
        var Rr = rd(), k = Rr.game, x2 = Rr.round === R().DOUBLE;
        return '<div class="pt-head"><b id="pt-title">Round ' + Rr.round + ' · ' + info(k).icon + ' ' + info(k).name + (x2 ? ' · 🔥 ×2' : '') + '</b><small>' + esc(info(k).en) + '</small></div>';
    }
    function cardHtml() {
        var Rr = rd(), k = Rr.game, I = info(k), x2 = Rr.round === R().DOUBLE;
        if (lv) return '<div class="pt-card pto-card" id="pt-card" role="status"><small>Round ' + Rr.round + ' of 5</small><span class="ic" aria-hidden="true">' + I.icon + '</span><b>' + I.name + '</b>'   // R11 a room: 5 s, no tap to skip
            + '<span title="' + esc(I.th) + '">' + esc(I.en) + '</span>' + (x2 ? '<span class="x2">🔥 ×2 · the last round counts double</span>' : '') + '<small id="pt-in">starts in ' + lv.left() + ' s</small></div>';
        return '<button type="button" class="pt-card" id="pt-card" onclick="PT.skip()" title="' + K.tt('Tap to start', 'แตะเพื่อเริ่ม', '탭하여 시작') + '"><small>Round ' + Rr.round + ' of 5</small><span class="ic" aria-hidden="true">' + I.icon + '</span><b>' + I.name + '</b>'
            + '<span title="' + esc(I.th) + '">' + esc(I.en) + '</span>' + (x2 ? '<span class="x2">🔥 ×2 · the last round counts double</span>' : '') + '<small>tap to start</small></button>';
    }
    function num(Rr, s) {
        if (Rr.idle && Rr.idle[s]) return '⏳ no move';   // V101.509 R9 a room: no move = last place, 0 points
        if (Rr.game === 'b') return Rr.popped[s] ? '💥 0' : '🎈 ' + Rr.size[s];
        if (Rr.game === 'g') return '🌿 ' + Rr.leaf[s];
        if (Rr.game === 'p') { var d = Math.round((Rr.num[s] - Rr.target) * 100) / 100; return (Rr.out[s] ? '🎲 ' : '') + '🎯 ' + Rr.num[s] + ' (' + (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(2) + ')'; }
        if (Rr.time[s] == null) return Rr.go[s] ? '⏱ —' : '⏱ no ▶';
        var gp = R().gap(Rr.time[s]); return '⏱ ' + Rr.time[s].toFixed(2) + ' (' + (gp >= 0 ? '+' : '−') + Math.abs(gp).toFixed(2) + ')';
    }
    function resultHtml() {
        var Rr = g.rounds[g.r - 1], ord = g.players.map(function (p, s) { return s; }).sort(function (a, b) { return Rr.place[a] - Rr.place[b] || a - b; });
        var md = ['🥇', '🥈', '🥉'];
        return '<div class="pt-head"><b id="pt-rtitle">Round ' + Rr.round + ' · ' + info(Rr.game).icon + ' ' + info(Rr.game).name + ' · result</b><small>' + (Rr.game === 'b' ? 'It popped at ' + Rr.pop : Rr.game === 'g' ? '3 picks · fewest sheep 🌿 3 · middle 🌿 1' : Rr.game === 'p' ? 'Average ' + Rr.avg + ' · 🎯 target ' + Rr.target.toFixed(2) : 'Closest to 10.00 s wins') + (Rr.round === R().DOUBLE ? ' · 🔥 ×2' : '') + '</small></div>'
            + (Rr.game === 'p' ? numLineHtml(Rr) : '')
            + '<div class="pt-rev" id="pt-res">' + ord.map(function (s) {
                return '<div class="' + (s ? '' : 'me') + (Rr.place[s] === 1 ? ' win' : '') + '"><span class="rk">' + (md[Rr.place[s] - 1] || Rr.place[s]) + '</span>' + K.face(s, 22, g.players) + '<span class="nm">' + K.name(s, g.players) + '</span><small>' + num(Rr, s) + '</small><b>+' + Rr.gain[s] + '</b></div>';
            }).join('') + '</div>';
    }
    function playHtml() {
        var body;
        if (ui.phase === 'card') body = cardHtml();
        else if (ui.phase === 'result') body = resultHtml();
        else { var k = rd().game; body = head() + (k === 'b' ? balloonHtml() : k === 'g' ? gateHtml() : k === 'p' ? pointHtml() : clockHtml2()); }
        return '<div class="pt pt-play">' + K.top('🎪 Party Night', (lv ? lv.extra() : '') + dots()) + strip() + body + (lv ? lv.foot() : '') + '</div>';
    }

    // ---- the end: podium -------------------------------------------------------------------------------------------------------------
    function endHtml() {
        var pl = R().places(g.pts), w = g.over.win, me = won(), ord = g.players.map(function (p, s) { return s; }).sort(function (a, b) { return pl[a] - pl[b] || a - b; });
        var col = function (pos) { var ss = ord.filter(function (s) { return pl[s] === pos; }); return '<div class="p' + pos + '">' + ss.map(function (s) { return K.face(s, 26, g.players) + '<span class="nm">' + K.name(s, g.players) + '</span><b>' + g.pts[s] + '</b>'; }).join('') + '<div class="blk">' + ['🥇', '🥈', '🥉'][pos - 1] + '</div></div>'; };
        var who = w.length > 1 ? '🤝 ' + w.map(function (s) { return K.name(s, g.players); }).join(' · ') + ' share the win' : me ? '🏆 You win the game' : K.name(w[0], g.players) + ' wins the game';   // V101.475 owner: เกม not คืน
        var inner = '<div class="pt-pod" id="pt-pod">' + col(2) + col(1) + col(3) + '</div>'
            + '<div class="pt-res' + (me ? ' win' : '') + '" id="pt-final">' + who + '<small id="pt-mine">You: ' + ordinal(pl[0]) + ' place · ' + g.pts[0] + ' points</small></div>';
        if (lv) return '<div class="pt pt-end">' + K.top('🎪 ' + (me ? 'You win' : 'Result')) + inner + '<div class="pt-note" id="pt-roomnote">🌐 A friends room · not in the 🏆 Top 5</div>' + K.endRow() + '</div>';   // R12
        return K.endHtml('🎪 ' + (me ? 'You win' : 'Result'), inner);
    }
    function ordinal(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }

    // ---- my taps -----------------------------------------------------------------------------------------------------------------------
    function net(k, v) { if (!room() || !LV) return false; LV.tap(k, v); return true; }   // V101.509 a 🌐 room: my taps go to the referee
    function live(k) { return g && ui.phase === 'play' && rd() && !rd().done && rd().game === k; }
    var PT = window.PT = {
        _g: function () { return g; }, _ui: function () { return ui; }, K: K, _ms: function (o) { Object.assign(MS, o || {}); return MS; }, _elapsed: elapsed,
        _next: function () { if (demo || room()) return; if (g && ui.phase === 'result') { K.stop(); nextRound(); } },
        skip: function () { if (demo || room()) return;   // R11 no skip in a room
            if (g && ui.phase === 'card') { K.stop(); play(); } },
        pump: function () { if (demo) return demo.tap && demo.tap('pump'); if (net('pump')) return; if (!live('b')) return; var r = R().pump(g, 0); if (!r.ok) return; K.cue(r.popped ? 'pop' : 'pump'); K.render(); if (r.popped) maybeEnd(); },
        stop: function () { if (demo) return demo.tap && demo.tap('stop'); if (net('stop')) return; if (!live('b')) return; if (R().stop(g, 0).ok) { K.cue('tap'); K.render(); maybeEnd(); } },
        gate: function (i) { if (demo) return demo.tap && demo.tap('gate', i); if (net('gate', i)) return; if (!live('g') || ui.reveal) return; if (R().pick(g, 0, i).ok) { K.cue('tap'); K.render(); gateReady(); } },
        key: function (d) {
            if (demo) return demo.tap && demo.tap('key', d);   // V101.469 ▸ Try it types on the real pad
            if (net('key', d)) return;
            if (!live('p')) return;
            var np = String((ui.np || '')) + d; if (parseInt(np, 10) > 100) np = String(d);
            var n = parseInt(np, 10); ui.np = String(n);
            if (R().point(g, 0, n).ok) { K.cue('tap'); K.render(); }
        },
        add: function (d) {
            if (demo) return demo.tap && demo.tap('add', d);
            if (net('add', d)) return;
            if (!live('p')) return;
            var v = R().view(g, 0).play.mine, n = v == null ? 50 : Math.max(0, Math.min(100, v + d));
            ui.np = String(n);
            if (R().point(g, 0, n).ok) { K.cue('tap'); K.render(); }
        },
        go: function () {
            if (demo) return;
            if (net('go')) return;
            if (!live('t') || ui.me.t0) return; R().go(g, 0); ui.me.t0 = performance.now(); ui.me.paused = 0; K.cue('tap');
            stopTick(); tick = setInterval(function () { var e = document.getElementById('pt-clk'); if (!e || !ui || !ui.me.t0) return; var t = clockText(); if (e.textContent !== t) { e.textContent = t; e.classList.toggle('hid', t === '?.??'); } }, 40);
            K.render();
        },
        halt: function () { if (demo) return; if (net('halt')) return; if (!live('t') || !ui.me.t0 || ui.me.stop != null) return; var e = elapsed(); ui.me.stop = e; stopTick(); R().clock(g, 0, e); K.cue('tap'); K.render(); maybeEnd(); },
        _live: {   // V101.509 🌐 party-online.js: the night drawn from the room, turned so that my seat is seat 0 (as _demo.view)
            html: function (s, L) {
                var og = g, ou = ui; LV = L; lv = L; g = s.g; ui = s.ui;
                try { return g.over && ui.phase === 'end' ? endHtml() : playHtml(); }
                finally { g = og; ui = ou; lv = null; }
            },
            clockText: function (m) { var ou = ui; ui = { me: m }; try { return clockText(); } finally { ui = ou; } }
        },
        _demo: {   // V101.469 for party-anim.js (the step tutorial on the shared engine game-tutor.js)
            set: function (d) { demo = d; K.render(); }, render: function () { K.render(); }, duck: K.duck, cue: K.cue,
            put: function (k, v) { K.put(k, String(v)); },
            resume: function () { demo = null; K.render(); },   // ▸ Play / ✕: back to the lobby
            tap: function (k, v) { if (demo && demo.tap) return demo.tap(k, v); },   // ▸ Try it's own timers knock on the engine (a time-out miss, a stage done)
            view: function (s) {   // the real screens drawn from the tutorial's state (the game's own playHtml / endHtml)
                var og = g, ou = ui;
                g = s.g; ui = s.ui;
                try { return !g ? K.lobbyHtml() : g.over && ui.phase === 'end' ? endHtml() : playHtml(); }
                finally { g = og; ui = ou; }
            }
        }
    };
    window.partyOpen = function () { K.open(); };
})();
