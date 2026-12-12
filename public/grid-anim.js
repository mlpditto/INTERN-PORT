/* V101.540: one word Lock in the captions (was Seal), the Coach highlight sky blue (gold = the tapped square only), Coach
   buttons 44 × 44 px 8 px apart, the leave button ข้าม / Skip (game-tutor spec.skip).
   V101.540 one language (owner on PR #2674): game-tutor spec.lang = the game's bgrLang (BGR.K.lang()). ไทย = the Thai caption,
   Thai buttons, the Thai voice; English = the English caption and buttons, no voice (a reading pause moves the steps).
   V101.511 ♟ Blind Grid · the step tutorial (plan "ทุกเกมมีสอนเล่นแบบ step by step"; owner-approved script 2026-12-09,
   docs/features/grid-tutorial.md), on the shared engine public/game-tutor.js.
   A) 9 steps on the REAL screens (grid.js paints them from pure GridRules.create(42) + GridRules.play() through BGR._demo):
      1 #bgr-rd + #bgr-board (empty 5×5) · 2 score strip (#bgr-side0/#bgr-side1, Fox #bgr-st1 ⏳→✅ without showing square) ·
      3 tap C3 (#bgr-c12 .tap) + ⏱ clock (#bgr-tm) + #bgr-seal · 4 R1 flip (C3 ●, D2 ◆) · 5 R2 clash C2 → 🧱 · 6 R3 shield clash
      B3 🛡 → Your 🛡 took B3 · 7 R4 shield spent without clash (B4 🛡 / D3 → 🛡 0) · 8 R5 diagonal A5 vs orthogonal B3-C3-B4
      (▣ 3 · total 4) · 9 end screen ♟ Result (You 8 · 🤖 Fox 5, 🏆 You win, bare endHtml(true) so Coach bar holds single ▸ Play).
   B) ▸ Try it (GridRules.create(7) after R1 A3/D2, untimed, unsaved, Fox moves via GridRules.botPick(GridRules.view(g, 1), 2)):
      1 Pick any orthogonal neighbor of A3 (A2, A4, or B3 — validated via GridRules.near) + Seal (wrong = b3, 2nd miss seals B3) ·
      2 Toggle #bgr-shield on + seal D3 to win deterministic clash vs Fox's botPick (wrong = b5, 2nd miss seals D3 🛡) ·
      3 Pick any square where GridRules.reach(g.board, 1, 5).at[sq].gain > 0 (wrong = b7, 2nd miss seals C3 or B3) ·
      Done (b6) → ▸ Play returns to clean lobby.
   Opens paused on step 1 with ▶ Start tutorial (owner rule V101.460); first open (bgrAnimSeen) & ❓ in lobby replay it;
   📄 Rules = #bgr-tour (5 lines, t1…t5 untouched). Voices public/grid-voice/a1…a9 & b1…b7 (silent fallback when missing).
   window.BGRAnim. */
(function () {
    'use strict';
    var D = function () { return window.BGR && BGR._demo; };
    var R = function () { return window.GridRules; };

    var MOVES = [
        [{ sq: 12, sh: false }, { sq: 8, sh: false }],   // R1: C3 / D2
        [{ sq: 7, sh: false },  { sq: 7, sh: false }],   // R2: C2 / C2 → 🧱
        [{ sq: 11, sh: true },  { sq: 11, sh: false }],  // R3: B3 🛡 / B3 → Your 🛡 took B3
        [{ sq: 16, sh: true },  { sq: 13, sh: false }],  // R4: B4 🛡 / D3 → your 🛡 spent
        [{ sq: 20, sh: false }, { sq: 14, sh: false }],  // R5: A5 / E3 → ▣ 3 · total 4 (A5 diagonal)
        [{ sq: 17, sh: false }, { sq: 18, sh: true }],   // R6: C4 / D4 🛡
        [{ sq: 22, sh: false }, { sq: 9, sh: false }],   // R7: C5 / E2
        [{ sq: 21, sh: false }, { sq: 0, sh: false }],   // R8: B5 / A1
        [{ sq: 10, sh: false }, { sq: 24, sh: false }],  // R9: A3 / E5
        [{ sq: 3, sh: false },  { sq: 1, sh: true }],    // R10: D1 / B1 🛡
        [{ sq: 4, sh: false },  { sq: 5, sh: false }],   // R11: E1 / A2
        [{ sq: 23, sh: false }, { sq: 23, sh: false }]   // R12: D5 / D5 → 🧱
    ];

    function runMoves(count) {
        var r = R(), g = r.create(42), rec = null;
        for (var i = 0; i < count; i++) rec = r.play(g, MOVES[i][0], MOVES[i][1]);
        return { g: g, rec: rec };
    }
    function mkUi(over) {
        return Object.assign({ id: 'demo', lv: 2, phase: 'pick', tap: null, sh: false, mine: null, bot: null, flip: null, last: '', clk: R().TURN, recorded: false }, over || {});
    }

    function stateAt(k) {
        var d = D(), last = function (rec) { return rec && d && d.lastLine ? d.lastLine(rec) : ''; };
        if (k === 0) {
            return { g: runMoves(0).g, ui: mkUi({ clk: 20 }), hl: '' };
        }
        if (k === 1) {
            return { g: runMoves(0).g, ui: mkUi({ clk: 20, bot: null }), hl: '' };
        }
        if (k === 2) {
            return { g: runMoves(0).g, ui: mkUi({ clk: 20, bot: { sq: 8, sh: false }, tap: 12 }), hl: '' };
        }
        if (k === 3) {
            var x1 = runMoves(1);
            return { g: x1.g, ui: mkUi({ phase: 'flip', flip: x1.rec, last: last(x1.rec) }), hl: '' };
        }
        if (k === 4) {
            var x2 = runMoves(2);
            return { g: x2.g, ui: mkUi({ phase: 'flip', flip: x2.rec, last: last(x2.rec) }), hl: '' };
        }
        if (k === 5) {
            var x2b = runMoves(2);
            return { g: x2b.g, ui: mkUi({ phase: 'pick', tap: 11, sh: true, bot: { sq: 11, sh: false }, last: last(x2b.rec), clk: 16 }), hl: '' };
        }
        if (k === 6) {
            var x3 = runMoves(3);
            return { g: x3.g, ui: mkUi({ phase: 'pick', tap: 16, sh: true, bot: { sq: 13, sh: false }, last: last(x3.rec), clk: 16 }), hl: '' };
        }
        if (k === 7) {
            var x5 = runMoves(5);
            return { g: x5.g, ui: mkUi({ phase: 'flip', flip: x5.rec, last: last(x5.rec) }), hl: '' };
        }
        var x12 = runMoves(12);
        return { g: x12.g, ui: mkUi({ phase: 'end', last: last(x12.rec) }), hl: '' };
    }

    var STEPS = [
        { say: ['a1'], scene: 'board',
            cap: ['12 rounds on a 5×5 board · each round both sides pick 1 empty square in secret', 'ดวลกัน 12 รอบบนกระดาน 5×5 · ทุกรอบต่างฝ่ายแอบเลือกช่องว่างคนละ 1 ช่องพร้อมกัน', '5×5 보드에서 12라운드 · 매 라운드 각자 빈 칸 1개를 비밀로 골라요'] },
        { say: ['a2'], scene: 'strip',
            cap: ['Biggest group (▣) · total squares · 🛡 left · ✅ means Fox locked (the square stays hidden)', 'แถบบนบอกกลุ่มใหญ่สุด (▣) ช่องรวม และโล่ที่เหลือ · ✅ คือฟ็อกซ์ล็อกแล้ว (ยังไม่เห็นช่อง)', '가장 큰 무리(▣) · 전체 칸 · 남은 🛡 · ✅는 Fox가 잠금 완료(칸은 비공개)'] },
        { say: ['a3'], scene: 'seal',
            cap: ['Tap an empty square (gold ring), then 🔒 Lock in 20 s · out of time = tapped or random square, no 🛡', 'แตะช่องว่างให้ขึ้นกรอบเหลือง แล้วกด 🔒 ล็อก ใน 20 วิ · หมดเวลาล็อกช่องที่แตะหรือสุ่มให้โดยไม่ใช้โล่', '빈 칸을 눌러(노란 테두리) 20초 안에 🔒 Seal · 시간 초과 시 선택한 칸이나 무작위 칸(🛡 없음)'] },
        { say: ['a4'], scene: 'flip', fx: 'bgra-pop',
            cap: ["Both picks flip together · different squares = each side takes its own (● yours, ◆ Fox's)", 'เปิดพร้อมกัน · เลือกคนละช่อง ต่างฝ่ายได้ช่องของตัวเอง (● ของเรา, ◆ ของฟ็อกซ์)', '동시에 공개 · 다른 칸이면 각자 차지(● 내 칸, ◆ Fox 칸)'] },
        { say: ['a5'], scene: 'wall', fx: 'bgra-pop',
            cap: ['Same square with no 🛡 = a 🧱 wall · nobody takes it and it stays blocked all game', 'เลือกช่องเดียวกันโดยไม่มี 🛡 = กำแพง 🧱 · ไม่มีใครได้และใช้ไม่ได้ตลอดเกม', '🛡 없이 같은 칸 = 🧱 벽 · 아무도 못 갖고 게임 끝까지 막혀요'] },
        { say: ['a6'], scene: 'shieldwin',
            cap: ['🛡 Shield ×2: turn it on before locking · if you clash and only you used 🛡, you take the square', '🛡 โล่คนละ 2 อัน · กดเปิดก่อนล็อก ถ้าชนกันและมีเราใช้โล่ฝ่ายเดียว เราได้ช่องนั้น', '🛡 방패 ×2: 잠그기 전에 켜기 · 충돌 시 혼자 🛡를 썼다면 그 칸을 가져가요'] },
        { say: ['a7'], scene: 'shieldcost',
            cap: ['A turned-on 🛡 is always spent, clash or not · if both sides use 🛡 on the same square, it still turns to 🧱', 'เปิดโล่แล้วเสียทันทีแม้ไม่ชนกัน · ถ้าเปิดโล่ชนกันทั้งสองฝ่ายก็ยังกลายเป็นกำแพง 🧱', '켠 🛡는 충돌 여부와 무관하게 소모 · 둘 다 같은 칸에 🛡를 쓰면 여전히 🧱 벽'] },
        { say: ['a8'], scene: 'group', fx: 'bgra-pop',
            cap: ['Score = your biggest group joined up, down, left or right · diagonals do not join (▣ biggest 3, total 4)', 'แต้มหลัก = กลุ่มใหญ่สุดที่ติดกันขึ้น ลง ซ้าย ขวา · แนวทแยงไม่นับ (▣ 3 จาก 4 ช่องรวม)', '점수 = 상하좌우로 이어진 가장 큰 무리 · 대각선은 연결 안 됨 (▣ 3, 전체 4)'] },
        { say: ['a9'], scene: 'end', fx: 'bgra-pop',
            cap: ['After round 12: biggest group wins · tie → more total squares · still tied → 🤝 Draw', 'ครบ 12 รอบ กลุ่มใหญ่สุดชนะ · เท่ากันดูจำนวนช่องรวม · ยังเท่ากัน → 🤝 เสมอ', '12라운드 후 가장 큰 무리 승리 · 동률 시 전체 칸 수 · 여전히 동률 → 🤝 무승부'] }
    ];

    function enter(k, T) {
        var st = T.st(), r = R(), d = D();
        if (k === 1) {
            T.later(1200, function () { st.ui.bot = { sq: 8, sh: false }; T.cue('seat'); T.paint(); });
        } else if (k === 2) {
            T.later(800, function () { st.ui.clk = 19; T.paint(); });
            T.later(1600, function () { st.ui.clk = 18; T.paint(); });
            T.later(2400, function () { st.ui.clk = 17; T.paint(); });
        } else if (k === 5) {
            T.later(1500, function () {
                if (st.ui.phase === 'pick') {
                    var rec = r.play(st.g, { sq: 11, sh: true }, { sq: 11, sh: false });
                    if (rec) { st.ui.phase = 'flip'; st.ui.flip = rec; st.ui.last = d.lastLine(rec); T.cue('win'); T.paint(); }
                }
            });
        } else if (k === 6) {
            T.later(1500, function () {
                if (st.ui.phase === 'pick') {
                    var rec = r.play(st.g, { sq: 16, sh: true }, { sq: 13, sh: false });
                    if (rec) { st.ui.phase = 'flip'; st.ui.flip = rec; st.ui.last = d.lastLine(rec); T.cue('say'); T.paint(); }
                }
            });
        }
    }

    function mark(T) {
        if (T.tri() >= 0) {
            if (T.st().hl) T.hl(T.st().hl);
            return;
        }
        var sc = T.scene();
        if (sc === 'board') { T.hl('#bgr-rd'); T.hl('#bgr-board'); }
        else if (sc === 'strip') { T.hl('#bgr-side0'); T.hl('#bgr-side1'); }
        else if (sc === 'seal') { T.hl('#bgr-c12'); T.hl('#bgr-tm'); T.hl('#bgr-seal'); }
        else if (sc === 'flip') { T.hl('#bgr-c12'); T.hl('#bgr-c8'); T.hl('#bgr-last'); }
        else if (sc === 'wall') { T.hl('#bgr-c7'); T.hl('#bgr-last'); }
        else if (sc === 'shieldwin') { T.hl('#bgr-shield'); T.hl('#bgr-seal'); T.hl('#bgr-c11'); }
        else if (sc === 'shieldcost') { T.hl('#bgr-shield'); T.hl('#bgr-side0'); T.hl('#bgr-last'); }
        else if (sc === 'group') { T.hl('#bgr-board'); T.hl('#bgr-side0'); }
        else if (sc === 'end') { T.hl('.bgr-end #bgr-board'); T.hl('#bgr-score'); T.hl('#bgr-final'); }
    }

    function view(st) { return D().view(st); }

    // ---- B · ▸ Try it (GridRules.create(7) after R1 A3/D2; Fox moves via GridRules.botPick(GridRules.view(g, 1), 2)) -----------
    function tryBase() {
        var r = R(), g = r.create(7);
        var rec = r.play(g, { sq: 10, sh: false }, { sq: 8, sh: false });   // R1: A3 (10) / D2 (8)
        return { g: g, ui: mkUi({ phase: 'pick', bot: { sq: 18, sh: false }, last: D().lastLine(rec), clk: r.TURN }), hl: '' };
    }
    function tryState() { return tryBase(); }

    var STAGES = [
        { say: 'b1', fx: 'bgra-pop',
            cap: ['Tap an empty square next to your blue A3, then 🔒 Lock', 'แตะช่องว่างที่ติดกับช่องสีฟ้า A3 แล้วกดล็อก', '파란 칸 A3 옆(상하좌우) 빈 칸을 눌러 🔒 Lock 하세요'],
            hint: { say: 'b3', cap: ['Must be up, down, left or right — diagonals do not join', 'ต้องอยู่ขึ้น ลง ซ้าย หรือขวา แนวทแยงไม่นับ', '상하좌우로 붙어야 해요 — 대각선은 연결되지 않아요'] },
            reveal: { cap: ['Locked B3 (joins A3 → ▣ 2) · Next ▸', 'ล็อกช่อง B3 ให้แล้วค่ะ (ติดกับ A3 → ▣ 2) · กด ต่อไป ▸', 'B3를 잠갔어요 (A3와 연결 → ▣ 2) · Next ▸'],
                show: function (T) {
                    var st = T.st(), r = R(), rec = r.play(st.g, { sq: 11, sh: false }, { sq: 18, sh: false });
                    st.ui = mkUi({ phase: 'flip', flip: rec, last: D().lastLine(rec), clk: r.TURN });
                    st.hl = '#bgr-c11'; T.cue('say'); T.paint();
                } },
            enter: function (T) { var b = tryBase(), st = T.st(); st.g = b.g; st.ui = b.ui; st.hl = ''; },
            tap: function (kind, v, T) {
                var st = T.st(), r = R();
                if (kind === 'tap' && st.g.board[v] === r.EMPTY) { st.ui.tap = v; T.cue('tap'); T.fx(''); T.paint(); return; }
                if (kind === 'shield') return;   // #bgr-shield stays off in Stage 1
                if (kind === 'seal') {
                    if (st.ui.tap == null) return;
                    if (r.near(10, st.g.n).indexOf(st.ui.tap) >= 0) {
                        var rec = r.play(st.g, { sq: st.ui.tap, sh: false }, { sq: 18, sh: false });
                        st.ui = mkUi({ phase: 'pick', bot: r.botPick(r.view(st.g, 1), 2), last: D().lastLine(rec), clk: r.TURN });
                        T.cue('say'); return true;
                    }
                    return false;
                }
            } },
        { say: 'b2', fx: 'bgra-pop',
            cap: ['Turn on 🛡 Use shield, then lock D3 to win the clash', 'กดเปิดโล่ แล้วล็อกช่อง D3 เพื่อชิงตัดหน้า', '🛡 방패를 켠 뒤 D3를 잠가 충돌에서 이기세요'],
            hint: { say: 'b5', cap: ['Turn on 🛡 Use shield first, then tap D3 and 🔒 Lock', 'เปิดปุ่มโล่ก่อน แล้วเลือก D3 กดล็อก', '먼저 🛡 방패를 켜고 D3를 눌러 잠그세요'] },
            reveal: { cap: ['🛡 Shield + D3 wins the clash (Your 🛡 took D3) · Next ▸', 'เปิดโล่ + ล็อก D3 ชนะการชน (โล่ของเรายึด D3) · กด ต่อไป ▸', '🛡 + D3로 충돌 승리 (Your 🛡 took D3) · Next ▸'],
                show: function (T) {
                    var st = T.st(), r = R(), bp = r.botPick(r.view(st.g, 1), 2);
                    var rec = r.play(st.g, { sq: 13, sh: true }, bp);
                    st.ui = mkUi({ phase: 'flip', flip: rec, last: D().lastLine(rec), clk: r.TURN });
                    st.hl = '#bgr-c13'; T.cue('win'); T.paint();
                } },
            enter: function (T) {
                var st = T.st(), r = R();
                st.ui.phase = 'pick'; st.ui.tap = null; st.ui.sh = false; st.ui.mine = null; st.ui.flip = null;
                st.ui.bot = r.botPick(r.view(st.g, 1), 2); st.ui.clk = r.TURN; st.hl = '';
            },
            tap: function (kind, v, T) {
                var st = T.st(), r = R();
                if (kind === 'tap' && st.g.board[v] === r.EMPTY) { st.ui.tap = v; T.cue('tap'); T.fx(''); T.paint(); return; }
                if (kind === 'shield' && st.g.shields[0] > 0) { st.ui.sh = !st.ui.sh; T.cue('tap'); T.fx(''); T.paint(); return; }
                if (kind === 'seal') {
                    if (st.ui.tap == null) return;
                    if (st.ui.sh && st.ui.tap === 13) {
                        var bp = r.botPick(r.view(st.g, 1), 2);
                        var rec = r.play(st.g, { sq: 13, sh: true }, bp);
                        st.ui = mkUi({ phase: 'pick', bot: r.botPick(r.view(st.g, 1), 2), last: D().lastLine(rec), clk: r.TURN });
                        T.cue('win'); return true;
                    }
                    return false;
                }
            } },
        { say: 'b4', fx: 'bgra-pop',
            cap: ['Lock one more square to grow your biggest group to 3+', 'ล็อกอีกหนึ่งช่อง เพื่อขยายกลุ่มใหญ่สุดให้เป็นสามช่องขึ้นไป', '한 칸 더 잠가 가장 큰 무리를 3칸 이상으로 키우세요'],
            hint: { say: 'b7', cap: ['Join onto your 2-square group on the left to reach 3+', 'ต่อจากกลุ่มสองช่องทางซ้ายให้เป็นสามช่องติดกัน', '왼쪽의 2칸 무리에 이어서 3칸 이상으로 만드세요'] },
            reveal: { cap: ['Expanded your biggest group to 3+ · Next ▸', 'ขยายกลุ่มใหญ่สุดเป็น 3+ แล้วค่ะ · กด ต่อไป ▸', '가장 큰 무리를 3칸 이상으로 키웠어요 · Next ▸'],
                show: function (T) {
                    var st = T.st(), r = R(), sq = st.g.board[11] === 1 ? 12 : 11;   // C3 (12) if B3 is yours (makes ▣ 4), else B3 (11, makes ▣ 3)
                    var bp = r.botPick(r.view(st.g, 1), 2);
                    var rec = r.play(st.g, { sq: sq, sh: false }, bp);
                    st.ui = mkUi({ phase: 'flip', flip: rec, last: D().lastLine(rec), clk: r.TURN });
                    st.hl = '#bgr-c' + sq; T.cue('win'); T.paint();
                } },
            enter: function (T) {
                var st = T.st(), r = R();
                st.ui.phase = 'pick'; st.ui.tap = null; st.ui.sh = false; st.ui.mine = null; st.ui.flip = null;
                st.ui.bot = r.botPick(r.view(st.g, 1), 2); st.ui.clk = r.TURN; st.hl = '';
            },
            tap: function (kind, v, T) {
                var st = T.st(), r = R();
                if (kind === 'tap' && st.g.board[v] === r.EMPTY) { st.ui.tap = v; T.cue('tap'); T.fx(''); T.paint(); return; }
                if (kind === 'shield' && st.g.shields[0] > 0) { st.ui.sh = !st.ui.sh; T.cue('tap'); T.fx(''); T.paint(); return; }
                if (kind === 'seal') {
                    if (st.ui.tap == null) return;
                    var reach = r.reach(st.g.board, 1, st.g.n);
                    if (reach.at[st.ui.tap] && reach.at[st.ui.tap].gain > 0) {
                        var bp = r.botPick(r.view(st.g, 1), 2);
                        var rec = r.play(st.g, { sq: st.ui.tap, sh: false }, bp);
                        st.ui = mkUi({ phase: 'flip', flip: rec, last: D().lastLine(rec), clk: r.TURN });
                        T.cue('win'); return true;
                    }
                    return false;
                }
            } },
        { say: 'b6', fx: 'bgra-pop', end: true,
            cap: ['Ready! ▸ Play = back to the lobby', 'พร้อมเล่นจริงแล้วค่ะ · กด ▸ เล่นเลย กลับหน้าล็อบบี้', '준비 완료! ▸ Play = 로비로 이동'] }
    ];

    var M = '#bgrModal .bgra';
    var CSS = M + ' #bgr-help{display:none}'
        + M + ':not(.bgra-try) .bgr-sq,' + M + ':not(.bgra-try) #bgr-shield,' + M + ':not(.bgra-try) #bgr-seal{pointer-events:none}'
        + M + '.bgra-t0 #bgr-shield{pointer-events:none;opacity:.45}'
        + M + '.still .bgr-sq.nw{animation:none!important}'
        + '#bgrModal .bgra-bar button{font-family:inherit;margin:0;box-shadow:none;cursor:pointer;width:auto;min-height:0}'
        + '#bgrModal .bgra-bar>.bgr-go,#bgrModal .bgra-bar .bgra-endrow{width:100%}#bgrModal .bgra-bar .bgra-endrow{display:flex;gap:8px}#bgrModal .bgra-bar .bgra-endrow .bgr-go{flex:1;min-height:48px}'
        + '#bgrModal .bgra-bar .bgra-endrow .bgra-back{flex:none;min-height:48px;padding:0 14px;border:1px solid #334155;border-radius:14px;background:#1e293b;color:#e0f2fe;font-weight:800;font-size:1em;white-space:nowrap;cursor:pointer}'
        + '#bgrModal .bgra-pop .bgr-board,#bgrModal .bgra-pop .bgr-last,#bgrModal .bgra-pop .bgr-score,#bgrModal .bgra-pop .bgr-res{animation:bgra-pop .45s ease-out}'
        + '@keyframes bgra-pop{from{transform:scale(.96);opacity:.5}}'
        // V101.540 Coach buttons 44 × 44 px, 8 px apart (the dots get their own row); the leave button says ข้าม / Skip
        + '#bgrModal .bgra-bar .bgra-ctl{gap:8px;flex-wrap:wrap}#bgrModal .bgra-bar .bgra-ctl .bgra-dots{flex:1 0 100%;justify-content:center}'
        + '#bgrModal .bgra-bar .bgra-ctl button{min-width:44px;min-height:44px}#bgrModal .bgra-bar .bgra-ctl #bgra-skip{white-space:nowrap;font-size:.8em}';

    window.BGRAnim = GameTutor.create({
        name: 'BGRAnim', pre: 'bgra', scope: '#bgrModal', dir: 'grid-voice/', seen: 'bgrAnimSeen',
        host: D, ready: function () { return !!(D() && R()); },
        steps: STEPS, stateAt: stateAt, view: view, enter: enter, mark: mark, rules: function () { BGR.K.tour(); },
        cls: { go: 'bgr-go', back: 'bgra-back', endrow: 'bgra-endrow' }, skip: function (l) { return l === 'th' ? 'ข้าม' : 'Skip'; },
        lang: function () { return window.BGR && BGR.K ? BGR.K.lang() : 'en'; }, voiceLang: 'th',   // V101.540 one language; the clips are Thai
        theme: { bg: '#0f172a', line: '#0e7490', ink: '#e0f2fe', cap: '#fff', btn: '#1e293b', btnLine: '#334155', dot: '#334155', done: '#0e7490', now: '#38bdf8', hl: '#38bdf8', glow: 'rgba(56,189,248,.35)' },
        css: CSS, tryIt: { state: tryState, stages: STAGES }
    });
    window.BGRAnim._moves = MOVES;
})();
