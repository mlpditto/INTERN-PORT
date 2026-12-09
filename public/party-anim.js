/* V101.469 🎪 Party Night · the step tutorial (plan "ทุกเกมมีสอนเล่นแบบ step by step"; script approved by the owner 2026-12-05,
   docs/features/party-night.md rule 24), on the shared engine public/game-tutor.js — the same build as 🔢 secret-anim.js.
   A) 8 steps on the REAL Party Night screens (party.js paints them from this file's state through PT._demo): the teacher (🎓) plays
   one night with 3 bots, the demo night forced to 🎈 → 🐑 → ⏱ → 🎯 → 🎈 (round 5 = 🎈 with the 🔥 ×2 dot and card):
   1 the 4-seat row + the round dots ○○○○○ · 2 the 🎈 card: she pumps 3×, stops, a bot pops (✋ done) · 3 the 🎈 round result, points
   3·2·1 · 4 the 🐑 card: 3 secret picks, the gates open with who went where · 5 the ⏱ card: the clock runs 3 s, hides to ?.??, she
   stops · 6 the 🎯 card: she types 32 on the pad → the 0–100 result line with the average + target · 7 the dots ✓✓✓✓🔥 + the round-5
   card ×2 · 8 the podium 🥇🥈🥉 + Top 5. Captions EN (TH + KR on hover). One voice a step: public/party-voice/a1…a8.mp3 (recorded by
   the owner separately — a missing file just waits the fallback time, nothing breaks).
   B) ▸ Try it (nothing counted, nothing saved, no game_plays row): 1 🎈 pump at least 2× then ✋ Stop (a pop = hint b1; the 2nd miss
   points at ✋) · 2 🐑 tap any gate before the time ends, then the gates open (a time-out = hint b2) · 3 🎯 type a number on the pad,
   then the 0–100 result line (a time-out = hint b3; the 2nd miss: the teacher types 40 + Next ▸). Then "พร้อมแล้ว!" → ▸ Play.
   Opens paused on step 1 with ▶ Start tutorial (owner rule V101.460); the first open (ptAnimSeen) and ❓ (outside a night) replay it;
   📄 Rules = the one-page ❓ tour (t1…t6 untouched). Hint voices public/party-voice/b1…b3.mp3. window.PTAnim. */
(function () {
    'use strict';
    var D = function () { return window.PT && PT._demo; };
    var R = function () { return window.PartyRules; };
    var TRYMS = { gate: 8000, pad: 8000 };   // ▸ Try it: how long a stage waits before the time-out hint (the tests shrink it)

    // ---- the demo night: fixed numbers, the order 🎈 🐑 ⏱ 🎯 🎈 (round 5 ×2) --------------------------------------------------
    function PS() { return [{ id: 'me', name: 'You' }, { id: 'b1', name: 'Fox', bot: true, level: 2 }, { id: 'b2', name: 'Owl', bot: true, level: 2 }, { id: 'b3', name: 'Cat', bot: true, level: 2 }]; }
    function night(rounds, r, pts, over) { return { n: 4, rs: 7, r: r, pts: pts, rounds: rounds, over: over || null, order: ['b', 'g', 't', 'p', 'b'], players: PS() }; }
    function fresh(k, round, pop) {
        if (k === 'b') return { game: 'b', round: round, done: false, pop: pop || 12, size: [0, 0, 0, 0], popped: [false, false, false, false], stop: [false, false, false, false] };
        if (k === 'g') return { game: 'g', round: round, done: false, k: 0, picks: [], now: [-1, -1, -1, -1], leaf: [0, 0, 0, 0], got: [] };
        if (k === 't') return { game: 't', round: round, done: false, go: [false, false, false, false], time: [null, null, null, null], stop: [false, false, false, false] };
        return { game: 'p', round: round, done: false, num: [null, null, null, null], out: [false, false, false, false] };
    }
    /** the finished rounds of the teacher's night (the same picture on every ⏭ / ↺) */
    function D1() { return { game: 'b', round: 1, done: true, pop: 12, size: [3, 11, 7, 0], popped: [false, false, false, true], stop: [true, true, true, true], val: [3, 11, 7, null], place: [3, 1, 2, 4], gain: [1, 3, 2, 0] }; }
    function D2() { return { game: 'g', round: 2, done: true, k: 3, picks: [], got: [], leaf: [7, 1, 4, 3], val: [7, 1, 4, 3], place: [1, 4, 2, 3], gain: [3, 0, 2, 1] }; }
    function D3() { return { game: 't', round: 3, done: true, go: [true, true, true, true], stop: [true, true, true, true], time: [9.97, 10.12, 9.7, 10.55], val: [-0.03, -0.12, -0.3, -0.55], place: [1, 2, 3, 4], gain: [3, 2, 1, 0] }; }
    function D4() { return { game: 'p', round: 4, done: true, num: [32, 40, 35, 45], out: [false, false, false, false], avg: 38, target: 30.4, val: [-1.6, -9.6, -4.6, -14.6], place: [1, 3, 2, 4], gain: [3, 1, 2, 0] }; }
    function D5() { return { game: 'b', round: 5, done: true, pop: 14, size: [12, 10, 7, 0], popped: [false, false, false, true], stop: [true, true, true, true], val: [12, 10, 7, null], place: [1, 2, 3, 4], gain: [6, 4, 2, 0] }; }

    var STEPS = [
        { say: ['a1'], scene: 'start', cap: ['A game = 5 rounds of quick mini-games in a random order · everyone plays at the same time · most points wins', 'หนึ่งเกมมี 5 รอบ เป็นมินิเกมสั้น ๆ สุ่มลำดับว่าเกมไหนมาก่อน ทุกคนเล่นพร้อมกัน · แต้มรวมมากสุดชนะ', '한 게임 = 짧은 미니게임 5라운드 · 순서는 랜덤 · 모두 동시에 플레이 · 점수가 가장 많으면 승리'] },   // V101.508: bots only until the 🌐 room ships (owner 2026-12-09) · V101.475 owner: เกม not คืน + the random order said out loud (the a1 voice matches — owner-approved re-record, copied in, never regenerate)
        { say: ['a2'], scene: 'pump', fx: 'pta-pop', cap: ['🎈 Pop Last: pump it big, stop before it pops · popped = size 0', '🎈 สูบลูกโป่งให้ใหญ่ แล้วหยุดก่อนแตก · ถ้าแตก = ขนาด 0', '🎈 Pop Last: 크게 불고 터지기 전에 멈춰요 · 터지면 크기 0'] },
        { say: ['a3'], scene: 'bres', fx: 'pta-pop', cap: ['After each round: 1st 3 · 2nd 2 · 3rd 1 points', 'จบแต่ละรอบ ที่หนึ่งได้ 3 ที่สองได้ 2 ที่สามได้ 1 แต้ม', '라운드마다 1등 3점 · 2등 2점 · 3등 1점'] },
        { say: ['a4'], scene: 'gates', fx: 'pta-pop', cap: ['🐑 Lonely Gate: secretly pick 1 of 3 gates · the fewest sheep win', '🐑 แอบเลือก 1 จาก 3 ประตู · ประตูที่แกะน้อยสุดชนะ', '🐑 Lonely Gate: 3개 중 문 하나를 몰래 선택 · 양이 가장 적은 문이 승리'] },
        { say: ['a5'], scene: 'clock', fx: 'pta-pop', cap: ['⏱ Ten Seconds: the clock hides after 3 s · stop at 10.00 s', '⏱ นาฬิกาซ่อนหลัง 3 วินาที · หยุดให้ตรง 10.00 วินาที', '⏱ Ten Seconds: 3초 뒤 시계가 숨어요 · 10.00초에 멈추기'] },
        { say: ['a6'], scene: 'pad', fx: 'pta-pop', cap: ['🎯 Point Eight: pick 0–100 · the target = 0.8 × the average', '🎯 เลือกเลข 0–100 · เป้าหมาย = 0.8 เท่าของค่าเฉลี่ยทุกคน', '🎯 Point Eight: 0–100 선택 · 목표 = 평균의 0.8배'] },
        { say: ['a7'], scene: 'five', fx: 'pta-pop', cap: ['The last round counts ×2', 'รอบสุดท้ายคะแนนคูณสอง', '마지막 라운드는 점수 2배'] },
        { say: ['a8'], scene: 'podium', fx: 'pta-pop', cap: ['The podium ends the game · ties share the win · you + 🤖, 3–6 seats', 'จบเกมด้วยโพเดียม 🥇🥈🥉 · เสมอ = ชนะร่วมกัน · เล่นกับบอต รวม 3–6 ที่นั่ง', '시상대로 마무리 · 동점은 함께 승리 · 나 + 🤖, 3–6석'] }   // V101.508: bots only until the 🌐 room ships (owner 2026-12-09) · V101.475 owner: เกม not คืน (the a8 voice matches — owner-approved re-record, copied in, never regenerate)
    ];
    /** the state at the start of step k (made fresh, so ⏭ and ↺ always land on the same picture) */
    function stateAt(k) {
        var sc = STEPS[k].scene;
        if (sc === 'start') return { g: night([fresh('b', 1)], 0, [0, 0, 0, 0]), ui: { phase: 'card' } };
        if (sc === 'pump') return { g: night([fresh('b', 1)], 0, [0, 0, 0, 0]), ui: { phase: 'play', me: { paused: 0 } } };
        if (sc === 'bres') return { g: night([D1()], 1, [1, 3, 2, 0]), ui: { phase: 'result' } };
        if (sc === 'gates') return { g: night([D1(), fresh('g', 2)], 1, [1, 3, 2, 0]), ui: { phase: 'play', gpick: 1, reveal: false, timedOut: false, me: { paused: 0 } } };
        if (sc === 'clock') return { g: night([D1(), D2(), fresh('t', 3)], 2, [4, 3, 4, 1]), ui: { phase: 'play', me: { paused: 0 } } };
        if (sc === 'pad') return { g: night([D1(), D2(), D3(), fresh('p', 4)], 3, [7, 5, 5, 1]), ui: { phase: 'play', me: { paused: 0 } } };
        if (sc === 'five') return { g: night([D1(), D2(), D3(), D4(), fresh('b', 5, 14)], 4, [10, 6, 7, 1]), ui: { phase: 'card' } };
        return { g: night([D1(), D2(), D3(), D4(), D5()], 5, [16, 10, 9, 1], { win: [0] }), ui: { phase: 'end' } };   // 'podium'
    }
    function view(st) { return D().view(st); }
    function enter(k, T) {
        var sc = STEPS[k].scene, st = T.st(), Rr = st.g.rounds[st.g.r];
        if (sc === 'pump') {   // the teacher pumps 3×, stops; Cat 💥 pops (his seat turns ✋ done)
            [1, 2, 3].forEach(function (n) { T.later(500 + n * 700, function () { Rr.size[0] = n; T.fx(''); T.paint(); }); });
            T.later(3100, function () { Rr.stop[0] = true; T.paint(); });
            T.later(3900, function () { Rr.popped[3] = true; Rr.size[3] = 0; T.paint(); });
        }
        if (sc === 'gates') {   // her secret pick, then the gates open: who went where + the 🌿, then pick 2 of 3
            T.later(900, function () { Rr.now[0] = 0; T.fx(''); T.paint(); });
            T.later(1900, function () {
                Rr.now = [0, 1, 1, 2]; var l = R().leaves(Rr.now);
                Rr.picks.push(Rr.now); Rr.got.push(l); Rr.leaf = Rr.leaf.map(function (x, s) { return x + l[s]; });
                Rr.now = [-1, -1, -1, -1]; Rr.k = 1; st.ui.reveal = true; T.paint();
            });
            T.later(3900, function () { st.ui.reveal = false; st.ui.gpick = 2; T.paint(); });
        }
        if (sc === 'clock') {   // ▶ Go: the clock shows for 3 s, hides to ?.??, she stops near 10
            var m = st.ui.me;
            T.later(600, function () { Rr.go[0] = true; m.t0 = performance.now(); m.pauseAt = m.t0 + 10; T.fx(''); T.paint(); });
            T.later(1300, function () { m.pauseAt = m.t0 + 1470; T.paint(); });
            T.later(2000, function () { m.pauseAt = m.t0 + 2460; T.paint(); });
            T.later(2800, function () { m.pauseAt = m.t0 + 3200; T.paint(); });
            T.later(4000, function () { m.stop = 9.97; Rr.stop[0] = true; Rr.time[0] = 9.97; T.paint(); });
        }
        if (sc === 'pad') {   // she types 3, then 32; the lock-in → the 0–100 result line with the average + 🎯 target
            T.later(800, function () { Rr.num[0] = 3; T.fx(''); T.paint(); });
            T.later(1500, function () { Rr.num[0] = 32; T.paint(); });
            T.later(2700, function () { st.g.rounds[3] = D4(); st.g.r = 4; st.g.pts = [10, 6, 7, 1]; st.ui.phase = 'result'; T.fx('pta-pop'); T.paint(); });
        }
    }
    function beat(f, T) {   // a voice that ended early: the step's picture complete
        var st = T.st(), Rr = st.g.rounds[Math.min(st.g.r, st.g.rounds.length - 1)];
        if (f === 'a2') { Rr.size[0] = 3; Rr.stop[0] = true; Rr.popped[3] = true; Rr.size[3] = 0; }
        if (f === 'a5') { Rr.go[0] = true; st.ui.me.t0 = st.ui.me.t0 || performance.now(); st.ui.me.stop = 9.97; Rr.stop[0] = true; Rr.time[0] = 9.97; }
        if (f === 'a6' && st.ui.phase !== 'result') { st.g.rounds[3] = D4(); st.g.r = 4; st.g.pts = [10, 6, 7, 1]; st.ui.phase = 'result'; }
        T.fx(''); T.paint();
    }
    function mark(T) {   // what this step is about, on the real screen
        var sc = T.scene(), st = T.st(), hl = T.hl;
        if (sc === 'start') { hl('#pt-strip'); hl('#pt-dots'); }
        if (sc === 'pump') { hl('#pt-bal'); hl(st.g.rounds[0].stop[0] ? '#pt-stop' : '#pt-pump'); }
        if (sc === 'bres') hl('#pt-res');
        if (sc === 'gates') { hl('#pt-gates'); if (st.ui.reveal) hl('#pt-line'); }
        if (sc === 'clock') { hl('#pt-clk'); hl('#pt-go'); }
        if (sc === 'pad') { if (st.ui.phase === 'result') { hl('#pt-nl'); hl('#pt-res'); } else { hl('#pt-num'); hl('#pt-pad'); } }
        if (sc === 'five') { hl('#pt-dots'); hl('#pt-card'); }
        if (sc === 'podium') { hl('#pt-pod'); hl('[data-gtop-end="party"]'); }
        if (sc === 'try') {
            var k = T.tri();
            if (k === 0) { hl('#pt-bal'); hl(T.miss() >= 2 ? '#pt-stop' : '#pt-pump'); }   // the 2nd miss: the teacher points at ✋
            if (k === 1) hl('#pt-gates');
            if (k === 2) { if (st.ui.phase === 'result') hl('#pt-nl'); else { hl('#pt-num'); hl('#pt-pad'); } }
        }
    }

    // ---- ▸ Try it: the player's own 🎈 → 🐑 → 🎯 — real PartyRules moves, nothing counted or saved ------------------------------
    function tryState() {
        var g = night([fresh('b', 1, R().popPoint(Math.random))], 0, [0, 0, 0, 0]);
        g.rounds[0].stop = [false, true, true, true];   // the bots are already done (✋): only the player's balloon moves
        return { g: g, ui: { phase: 'play', gpick: 1, reveal: false, timedOut: false, me: { paused: 0 } }, np: '', tok: 0, ktok: 0 };
    }
    function cur(st) { return st.g.rounds[st.g.r]; }
    /** run fn later, only if the player is still on stage k with this same state (the engine clears its own timers on every hint) */
    function arm(ms, k, st, fn) { setTimeout(function () { if (window.PTAnim && PTAnim.active() && PTAnim._try() === k && PTAnim._st() === st) fn(); }, ms); }
    /** the stage's time-out: a synthetic tap through the host (party.js routes it back into the engine, so it counts as a miss) */
    function tmo(ms, k, st) { arm(ms, k, st, function () { if (!PTAnim._shown()) D().tap('tmo'); }); }
    /** stage 3's lock-in: the round ends for real (PartyRules.finish → the average, the 🎯 target, the 0–100 line) */
    function lockIn(T, st, auto) {
        R().finish(st.g); st.ui.phase = 'result'; T.fx('pta-pop'); T.paint();
        if (auto) arm(2400, 2, st, function () { if (!PTAnim._shown()) D().tap('done'); });
    }
    var STAGES = [
        { say: null, fx: 'pta-pop',
            cap: ['Your turn: 🎈 pump at least 2 times, then ✋ Stop — nothing is scored or saved', 'ถึงตาคุณ: สูบลูกโป่งอย่างน้อย 2 ครั้ง แล้วกด ✋ หยุด · ไม่นับคะแนน ไม่บันทึก', '내 차례: 🎈 2번 이상 펌프, 그다음 ✋ 멈추기 · 점수 없음'],
            hint: { say: 'b1', cap: ['💥 It popped — size 0! Pump a few times and ✋ Stop before the pop', 'โป๊ะ! ลูกโป่งแตกเหลือขนาด 0 · สูบสัก 2–3 ครั้งแล้วรีบกด ✋ หยุดก่อนแตก', '💥 터졌어요 — 크기 0! 몇 번 불고 터지기 전에 ✋ 멈추기'] },
            tap: function (kind, v, T) {
                var st = T.st(), Rr = cur(st);
                if (kind === 'pump') {
                    if (Rr.stop[0] || Rr.popped[0]) return;
                    var r = R().pump(st.g, 0); T.fx(''); T.paint();
                    if (!r.popped) return;
                    arm(1500, 0, st, function () { Rr.popped[0] = false; Rr.size[0] = 0; Rr.pop = R().popPoint(Math.random); T.paint(); });   // the 💥 shows with the hint, then a new balloon
                    return false;
                }
                if (kind === 'stop') {
                    if (Rr.popped[0] || Rr.stop[0]) return;
                    if (Rr.size[0] < 2) return false;   // too early: pump at least 2 first
                    R().stop(st.g, 0); T.fx(''); T.paint(); return true;
                }
            } },
        { say: null, fx: 'pta-pop',
            cap: ['🐑 Tap any gate before the time runs out, then watch the gates open', '🐑 แตะประตูไหนก็ได้ก่อนหมดเวลา แล้วดูประตูเปิดว่าใครไปไหน', '🐑 시간 안에 아무 문이나 탭 · 문이 열리는 걸 보세요'],
            hint: { say: 'b2', cap: ['⏱ Out of time! Just tap one of the 3 gates — the fewest sheep win', 'หมดเวลาแล้ว! แตะประตูสักบานจาก 3 บาน · ประตูที่แกะน้อยสุดชนะ', '⏱ 시간 초과! 3개 중 문 하나만 탭 — 양이 적은 문이 승리'] },
            enter: function (T) {
                var st = T.st();
                st.g.rounds[0].done = true; st.g.rounds[1] = fresh('g', 2); st.g.r = 1;
                st.ui.phase = 'play'; st.ui.gpick = 1; st.ui.reveal = false; st.ui.timedOut = false;
                tmo(TRYMS.gate, 1, st);
            },
            tap: function (kind, v, T) {
                var st = T.st(), Rr = cur(st);
                if (kind === 'gate') {
                    if (st.ui.reveal || !R().pick(st.g, 0, v).ok) return;
                    T.fx(''); T.paint(); st.tok++;
                    arm(700, 1, st, function () { Rr.now[1] = 1; Rr.now[2] = 1; Rr.now[3] = 2; R().open(st.g); st.ui.reveal = true; T.paint(); });
                    arm(3000, 1, st, function () { D().tap('done'); });
                    return;
                }
                if (kind === 'tmo') { if (Rr.now[0] >= 0 || Rr.k > 0 || st.ui.reveal) return; tmo(TRYMS.gate, 1, st); return false; }
                if (kind === 'done') return true;
            } },
        { say: null, fx: 'pta-pop',
            cap: ['🎯 Type a number 0–100 on the pad, then see the result line', '🎯 พิมพ์เลข 0–100 บนแป้น แล้วดูเส้นผล 0–100 พร้อมค่าเฉลี่ยและเป้า', '🎯 패드로 0–100 숫자 입력 · 결과 선을 보세요'],
            hint: { say: 'b3', cap: ['⏱ Out of time! Type any number 0–100 — near 0.8 × the average is best', 'หมดเวลาแล้ว! พิมพ์เลขอะไรก็ได้ 0–100 · ยิ่งใกล้ 0.8 ของค่าเฉลี่ยยิ่งดี', '⏱ 시간 초과! 아무 숫자나 0–100 입력 — 평균의 0.8배 근처가 최고'] },
            reveal: { cap: ['The teacher types 40 — watch the 0–100 result line · Next ▸', 'ครูพิมพ์ 40 ให้ดู · ดูเส้นผล 0–100 แล้วกด Next ▸', '선생님이 40을 입력해요 · 0–100 결과 선을 보고 Next ▸'],
                show: function (T) { var st = T.st(); R().point(st.g, 0, 40); T.paint(); arm(1300, 2, st, function () { lockIn(T, st, false); }); } },
            enter: function (T) {
                var st = T.st();
                st.g.rounds[1].done = true; st.g.rounds[2] = fresh('p', 3); st.g.r = 2;
                cur(st).num = [null, 35, 40, 45];   // the bots have picked (✅); only the player's number is open
                st.ui.phase = 'play'; st.np = '';
                tmo(TRYMS.pad, 2, st);
            },
            tap: function (kind, v, T) {
                var st = T.st(), Rr = cur(st), typed = function (n) {
                    if (!R().point(st.g, 0, n).ok) return;
                    T.fx(''); T.paint(); st.ktok++;
                    var tok = st.ktok; arm(1400, 2, st, function () { if (tok === st.ktok && st.ui.phase === 'play' && !PTAnim._shown()) lockIn(T, st, true); });
                };
                if (kind === 'done') return true;
                if (st.ui.phase === 'result') return;
                if (kind === 'key') { var np = String(st.np || '') + v; if (parseInt(np, 10) > 100) np = String(v); st.np = String(parseInt(np, 10)); typed(parseInt(np, 10)); return; }
                if (kind === 'add') { var m = Rr.num[0], n = m == null ? 50 : Math.max(0, Math.min(100, m + v)); st.np = String(n); typed(n); return; }
                if (kind === 'tmo') { if (Rr.num[0] != null) return; tmo(TRYMS.pad, 2, st); return false; }
            } },
        { say: null, fx: 'pta-pop', end: true, cap: ['พร้อมแล้ว! ▸ Play', 'พร้อมแล้ว! กด ▸ Play เล่นจริงได้เลย', '준비 완료! ▸ Play'] }
    ];

    var CSS = '#ptModal .pta #pt-help{display:none}'
        + '#ptModal .pta:not(.pta-try) .pt-big,#ptModal .pta:not(.pta-try) .pt-alt,#ptModal .pta:not(.pta-try) .pt-gate,#ptModal .pta:not(.pta-try) .pt-key,#ptModal .pta:not(.pta-try) .pt-card{pointer-events:none}'
        + '#ptModal .pta #pt-again,#ptModal .pta #pt-games,#ptModal .pta #pt-start,#ptModal .pta #pt-go,#ptModal .pta .pt-pick button{pointer-events:none}'
        + '#ptModal .pta-bar button{font-family:inherit;margin:0;box-shadow:none;cursor:pointer;width:auto;min-height:0}'
        + '#ptModal .pta-bar>.pt-go,#ptModal .pta-bar .pta-endrow{width:100%}#ptModal .pta-bar .pta-endrow{display:flex;gap:8px}#ptModal .pta-bar .pta-endrow .pt-go{flex:1;min-height:48px}'
        + '#ptModal .pta-bar .pta-endrow .pta-back{flex:none;min-height:48px;padding:0 14px;border:1px solid #45306e;border-radius:14px;background:#2b1a4a;color:#c4b5fd;font-weight:800;font-size:1em;white-space:nowrap;cursor:pointer}'
        + '#ptModal .pta-pop .pt-stage,#ptModal .pta-pop .pt-gates,#ptModal .pta-pop .pt-pad,#ptModal .pta-pop .pt-pod,#ptModal .pta-pop .pt-card,#ptModal .pta-pop .pt-nl{animation:pta-pop .45s ease-out}@keyframes pta-pop{from{transform:scale(.96);opacity:.5}}';
    window.PTAnim = GameTutor.create({
        name: 'PTAnim', pre: 'pta', scope: '#ptModal', dir: 'party-voice/', seen: 'ptAnimSeen',
        host: D, ready: function () { return !!(D() && window.PartyRules); },
        steps: STEPS, stateAt: stateAt, view: view, enter: enter, beat: beat, mark: mark, rules: function () { PT.K.tour(); },
        cls: { go: 'pt-go', back: 'pta-back', endrow: 'pta-endrow' },
        theme: { bg: '#1f1235', line: '#db2777', ink: '#f9a8d4', cap: '#fff', btn: '#2b1a4a', btnLine: '#45306e', dot: '#45306e', done: '#db2777', now: '#f472b6', hl: '#f472b6', glow: 'rgba(244,114,182,.35)' },
        css: CSS, tryIt: { state: tryState, stages: STAGES }
    });
    PTAnim._tryMs = function (o) { Object.assign(TRYMS, o || {}); return TRYMS; };   // for scripts/party-anim-qa.cjs
})();
