/* V101.494 ◈ Mosaic Auction · the step tutorial (plan "ทุกเกมมีสอนเล่นแบบ step by step"; script approved by the owner 2026-12-08,
   docs/features/mosaic-tutorial.md), on the shared engine public/game-tutor.js — the same build as 🎲 house-anim.js.
   A) 9 steps on the REAL Mosaic screen (mosaic.js paints it from this file's state through MOS._demo), each with a glowing outline
   on the place it explains: 1 the header + ⏱ · 2 My board (the 3×3 preview, the 8 lines light one by one) · 3 the seats row (the
   bots lock one by one) · 4 the teacher taps ● → Lock ● · 5 My coins: the teacher taps 3 + 1 → Seal bid · 4 · 6 the seats go
   Bidding → Sealed (+ "every coin is paid · 0 = bottom") · 7 the reveal ● 3 chose · 4 · ▲ 2 chose · Secret · ■ 1 chose · 2 · 8 the
   Secret glows, 3 ● tiles fly to a hidden seat (?) — never to "You" (rule 11) · 9 Round history, then the end picture.
   The demo round: You + Ivy + Ash ●, Oak + Elm ▲, Fern ■; bids 3+1 · 1+1 · 2 · 5+1 · 3 · 2. Every move is a real MosaicRules move
   on a demo state of its own — the game's g / ui are never touched (a new game after ✕ / ▸ Play starts clean). No clock runs.
   Captions EN (TH + KR on hover). One voice a step: public/mosaic-voice/a1…a9.mp3 (Kore, polite นะคะ / ค่ะ).
   B) ▸ Try it (nothing counted, nothing saved, no game_plays row): 1 pick ▲ ▸ Lock (another shape = hint b3) · 2 seal exactly 4 (any
   set that sums to 4; ≠ 4 = hint b5, the coins come back; the 2nd miss taps 3 + 1 for you, Next ▸) · 3 tap the dearest shape on the
   reveal (▲, the Secret one; a miss = hint b7, the 2nd shows it, Next ▸). Then "Ready!" → ▸ Play. Voices b1…b7.
   Opens paused on step 1 with ▶ Start tutorial (owner rule V101.460); the first open (mosAnimSeen) and ❓ (outside a game) replay it;
   📄 Rules = the game's one-page rules page. window.MOSAnim. */
(function () {
    'use strict';
    var D = function () { return window.MOS && MOS._demo; };
    var R = function () { return window.MosaicRules; };
    var NAMES = ['You', 'Ivy', 'Ash', 'Oak', 'Elm', 'Fern'];
    var CH = [0, 0, 0, 1, 1, 2], BIDS = [[3, 1], [1, 1], [2], [5, 1], [3], [2]];   // the demo round
    var LOCKS = [3, 1, 5, 2, 4];   // step 3: the order the bots lock in
    var C3 = 6, C1 = 0;            // my purse = COINS: index 6 is a 3, index 0 a 1
    // rounds 2–7 for the end picture (step 9): the bots bid their smallest coin; I win alone with 6 lines · 8 cells
    var PLAN = [[2, 0, 0, 1, 2, 2], [1, 1, 2, 1, 0, 0], [0, 2, 1, 0, 2, 1], [2, 0, 2, 1, 1, 0], [1, 2, 0, 2, 0, 1], [0, 1, 1, 2, 0, 2]],
        MINE = [[2], [2], [1], [1], [2], [3]];
    // ▸ Try it: I take ▲; the bots: Ivy + Ash ●, Oak ▲, Elm + Fern ■ → ● 4 · ▲ Secret (6) · ■ 2
    var TCH = [-1, 0, 0, 1, 2, 2], TBIDS = [null, [3, 1], [2], [5, 1], [2], [1]];

    // ---- the demo state: fixed, the same picture on every ⏭ / ↺ ---------------------------------------------------------------
    function base() {
        var g = R().create(NAMES.map(function (n, i) { return { id: i ? 'b' + i : 'me', name: n, bot: i > 0, level: 2 }; }), 7);
        return { g: g, ui: { id: 'demo', phase: 'choose', sel: -1, pick: [], panel: '', rec: true, t: 0, clk: 20, ln: 0, note: false, fly: false, glow: false, tap: false } };
    }
    function lockBots(g, n) { LOCKS.slice(0, n).forEach(function (s) { if (g.choice[s] < 0) R().choose(g, s, CH[s]); }); }
    function toBid(st) { var g = st.g; lockBots(g, 5); if (g.choice[0] < 0) R().choose(g, 0, 0); R().closeChoose(g); st.ui.phase = 'bid'; st.ui.sel = -1; st.ui.pick = []; st.ui.clk = 25; }
    function sealMe(st) { if (!st.g.bid[0]) R().bid(st.g, 0, BIDS[0]); st.ui.pick = []; }
    function sealBots(g, n) { [1, 2, 3, 4, 5].slice(0, n).forEach(function (s) { if (!g.bid[s]) R().bid(g, s, BIDS[s]); }); }
    function sealed(g) { return g.bid.filter(function (b) { return b; }).length; }
    function toReveal(st) { sealMe(st); sealBots(st.g, 5); R().settle(st.g); st.ui.phase = 'reveal'; st.ui.panel = ''; }
    function toEnd(st) {
        var g = st.g; if (g.phase !== 'reveal' || g.r !== 1) return;
        PLAN.forEach(function (p, k) {
            R().next(g); p.forEach(function (sh, s) { R().choose(g, s, sh); }); R().closeChoose(g);
            g.players.forEach(function (x, s) { R().bid(g, s, s ? [Math.min.apply(null, g.purse[s])] : MINE[k]); });
            R().settle(g);
        });
        R().next(g); st.ui.phase = 'end'; st.ui.panel = '';
    }
    var STEPS = [
        { say: ['a1'], scene: 'head', fx: 'mosa-pop', cap: ['7 rounds · each: Choose a shape → Place your bid → Round reveal · ⏱ the time left', '7 รอบ · แต่ละรอบ: เลือกทรง → ยื่นประมูล → เปิดผล · ⏱ เวลาที่เหลือ', '7라운드 · 도형 선택 → 입찰 → 공개 · ⏱ 남은 시간'] },
        { say: ['a2'], scene: 'board', fx: 'mosa-pop', cap: ['My board: the same 3×3 for everyone · ● ▲ ■ three each · fill the most of its 8 lines', 'กระดาน 3×3 เหมือนกันทุกคน · ● ▲ ■ อย่างละ 3 ช่อง · เติมให้ครบหลายแถวที่สุด (8 แถว)', '내 보드: 모두 같은 3×3 · ● ▲ ■ 각 3칸 · 8줄 중 최대한 많이'] },
        { say: ['a3'], scene: 'seats', fx: 'mosa-pop', cap: ['The players: a locked shape shows to everyone at once', 'ผู้เล่นทั้งหมด · ใครล็อกทรงแล้ว ทุกคนเห็นทันที', '플레이어: 확정한 도형은 바로 모두에게 보여요'] },
        { say: ['a4'], scene: 'shapes', cap: ['Tap a shape, then Lock · 20 s — not locked = a random shape', 'แตะทรง แล้วกด Lock · 20 วินาที · ไม่ล็อก = สุ่มให้', '도형을 탭하고 Lock · 20초 · 안 하면 무작위'] },
        { say: ['a5'], scene: 'coins', fx: 'mosa-pop', cap: ['Tap coins for a secret bid · 30 for everyone · no change: 4 = 3 + 1', 'แตะเหรียญเพื่อยื่นราคาลับ · ทุกคนเริ่ม 30 · ไม่มีทอน: 4 = 3 + 1', '코인을 탭해 비밀 입찰 · 모두 30 · 거스름 없음: 4 = 3 + 1'] },
        { say: ['a6'], scene: 'sealed', cap: ['Every coin you seal is paid, win or lose · at least 1 each round · 0 = the bottom group', 'ยื่นแล้วจ่ายทุกเหรียญ ชนะหรือแพ้ · อย่างน้อย 1 ทุกรอบ · ยื่น 0 = กลุ่มท้ายสุด', '입찰한 코인은 모두 지불 · 매 라운드 최소 1 · 0 = 꼴찌 그룹'] },
        { say: ['a7'], scene: 'reveal', fx: 'mosa-pop', cap: ['The reveal: how many chose each shape + the winning price — nobody is told who won', 'เปิดผล: แต่ละทรงมีกี่คนเลือก + ราคาที่ชนะ · ไม่มีใครรู้ว่าใครชนะ', '공개: 도형별 선택 인원 + 낙찰가 · 누가 이겼는지는 아무도 몰라요'] },
        { say: ['a8'], scene: 'secret', cap: ['The dearest price stays Secret · the top bid wins 1 tile per player who chose it · ties share, rounded down', 'ราคาแพงสุดเป็นความลับ · คนให้สูงสุดได้แผ่นเท่าจำนวนคนที่เลือก · เสมอแบ่ง ปัดลง', '최고가는 비밀 · 최고 입찰자가 고른 인원수만큼 타일 · 동점은 나누고 내림'] },
        { say: ['a9'], scene: 'end', cap: ['Round history any time · after round 7 your tiles are laid for the most lines · lines → cells → coins left', 'ดูย้อนหลังที่ Round history · จบ 7 รอบ ระบบวางให้ได้แถวมากสุด · แถว → ช่อง → เหรียญเหลือ', '라운드 기록 · 7라운드 후 최다 줄로 배치 · 줄 → 칸 → 남은 코인'] }
    ];
    /** the state at the start of step k (made fresh, so ⏭ and ↺ always land on the same picture) */
    function stateAt(k) {
        var st = base(), g = st.g, sc = STEPS[k].scene;
        if (sc === 'board') st.ui.panel = 'board';
        if (k >= 3) lockBots(g, 5);
        if (k >= 4) toBid(st);
        if (sc === 'sealed') st.ui.pick = [C3, C1];
        if (k >= 6) toReveal(st);
        if (sc === 'end') st.ui.panel = 'hist';
        return st;
    }
    function view(st) { return D().view(st); }
    function enter(k, T) {
        var sc = STEPS[k].scene, st = T.st(), g = st.g, ui = st.ui;
        if (sc === 'head') for (var t = 1; t <= 6; t++) T.later(t * 1000, function () { if (ui.clk > 14) { ui.clk--; T.paint(); } });
        if (sc === 'board') for (var l = 1; l <= 8; l++) (function (l) { T.later(600 + l * 900, function () { ui.ln = l; T.paint(); }); })(l);
        if (sc === 'seats') LOCKS.forEach(function (s, j) { T.later(900 + j * 800, function () { if (g.choice[s] < 0) { R().choose(g, s, CH[s]); T.cue('tap'); T.paint(); } }); });
        if (sc === 'shapes') {
            T.later(1500, function () { if (g.choice[0] < 0) { ui.sel = 0; T.cue('tap'); T.paint(); } });
            T.later(2900, function () { if (g.choice[0] < 0) { R().choose(g, 0, 0); T.cue('lock'); T.paint(); } });
        }
        if (sc === 'coins') {
            T.later(1600, function () { if (!ui.pick.length) { ui.pick = [C3]; T.cue('tap'); T.paint(); } });
            T.later(2700, function () { if (ui.pick.length === 1) { ui.pick = [C3, C1]; T.cue('tap'); T.paint(); } });
        }
        if (sc === 'sealed') {
            T.later(900, function () { if (!g.bid[0]) { sealMe(st); T.cue('seal'); T.paint(); } });
            [1, 2, 3, 4, 5].forEach(function (s, j) { T.later(1800 + j * 600, function () { if (!g.bid[s]) { R().bid(g, s, BIDS[s]); T.paint(); } }); });
            T.later(5200, function () { ui.note = true; T.fx('mosa-pop'); T.paint(); });
        }
        if (sc === 'secret') T.later(3200, function () { if (!ui.fly) { ui.fly = true; T.fx('mosa-fly'); T.paint(); } });
        if (sc === 'end') T.later(4800, function () { if (ui.phase !== 'end') { toEnd(st); T.fx('mosa-pop'); T.paint(); } });
    }
    function beat(f, T) {   // a voice that ended early: the step's picture complete
        var st = T.st(), g = st.g, ui = st.ui;
        if (f === 'a2') ui.ln = 0;
        if (f === 'a3') lockBots(g, 5);
        if (f === 'a4' && g.choice[0] < 0) R().choose(g, 0, 0);
        if (f === 'a5') ui.pick = [C3, C1];
        if (f === 'a6') { sealMe(st); sealBots(g, 5); ui.note = true; }
        if (f === 'a8') ui.fly = true;
        if (f === 'a9') toEnd(st);
        T.fx(''); T.paint();
    }
    function add(sel, cls) { var e = document.querySelector('#mosModal ' + sel); if (e) e.classList.add(cls); return e; }
    function mark(T) {   // what this step is about, on the real screen
        var sc = T.scene(), st = T.st(), g = st.g, ui = st.ui, hl = T.hl;
        if (sc === 'head') hl('#mos-rcard');   // V101.536: one frame round the whole header card (was two frames flush on the text)
        if (sc === 'board') { hl('#mos-board'); if (ui.ln > 0) R().LINES[ui.ln - 1].forEach(function (i) { add('#mos-cell' + i, 'mosa-ln'); }); }
        if (sc === 'seats') hl('#mos-seats');
        if (sc === 'shapes') { hl(g.choice[0] >= 0 ? '#mos-seat0' : '.mos-shapes'); if (ui.sel >= 0 && g.choice[0] < 0) hl('#mos-lock'); }
        if (sc === 'coins') { hl('#mos-coins'); if (ui.pick.length > 1) hl('#mos-seal'); }
        if (sc === 'sealed') {
            hl('#mos-seats');
            var m = ui.note && document.getElementById('mos-msg');
            if (m && !document.getElementById('mosa-note')) {
                m.insertAdjacentHTML('afterend', '<div class="mos-tip" id="mosa-note" title="ทุกเหรียญที่ยื่นต้องจ่าย · ยื่น 0 = กลุ่มท้ายสุด&#10;입찰한 코인은 모두 지불 · 0 = 꼴찌 그룹">Every coin you seal is paid · 0 = bottom group<small>จ่ายทุกเหรียญ ชนะหรือแพ้ · ยื่น 0 = กลุ่มท้ายสุด</small></div>');
                hl('#mosa-note');
            }
        }
        if (sc === 'reveal') hl('#mos-rv');
        if (sc === 'secret') { hl('#mos-pr1'); if (ui.fly) { hl('#mos-rv0'); fly(); } }
        if (sc === 'end') { if (ui.phase === 'end') { hl('#mos-final'); hl('#mos-board'); } else hl('#mos-hist'); }
        if (sc === 'try') {
            var k = T.tri();
            if (k === 0) hl(ui.sel >= 0 && g.choice[0] < 0 ? '#mos-lock' : '.mos-shapes');
            if (k === 1) hl(ui.pick.length ? '#mos-seal' : '#mos-coins');
            if (k === 2) {
                hl(ui.glow ? '#mos-rv1' : '#mos-rv');
                [0, 1, 2].forEach(function (i) {   // the reveal's 3 boxes take a tap only here
                    var e = document.getElementById('mos-rv' + i); if (!e) return;
                    e.setAttribute('role', 'button'); e.setAttribute('tabindex', '0'); e.classList.add('mosa-pick');
                    e.onclick = function () { MOS._demo.tap('rv', i); };
                    e.onkeydown = function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); MOS._demo.tap('rv', i); } };
                });
            }
        }
    }
    /** step 8: the ● tiles go to a seat nobody can see (rule 11: never to "You") */
    function fly() {
        var b = document.getElementById('mos-rv0'); if (!b || document.getElementById('mosa-fly')) return;
        b.insertAdjacentHTML('beforeend', '<span class="mosa-tiles" id="mosa-fly" aria-label="3 tiles to a hidden seat"><i class="sh0">●</i><i class="sh0">●</i><i class="sh0">●</i> → <b>?</b></span>');
    }

    // ---- ▸ Try it: the player's own taps on the real screen — real MosaicRules moves, nothing counted or saved ------------------
    function tryState() {
        var st = base(), g = st.g;
        TCH.forEach(function (sh, s) { if (sh >= 0) R().choose(g, s, sh); });
        return st;
    }
    function arm(ms, k, st, fn) { setTimeout(function () { if (window.MOSAnim && MOSAnim.active() && MOSAnim._try() === k && MOSAnim._st() === st) fn(); }, ms); }
    function sum(st) { var p = st.g.purse[0]; return st.ui.pick.reduce(function (a, i) { return a + (p[i] || 0); }, 0); }
    var STAGES = [
        { say: 'b1', fx: 'mosa-pop',
            cap: ['Your turn: tap ▲ Triangle, then Lock — nothing is scored or saved', 'ถึงตาคุณ: แตะ ▲ สามเหลี่ยม แล้วกด Lock · ไม่นับคะแนน ไม่บันทึก', '내 차례: ▲ 삼각형을 탭하고 Lock · 점수 없음'],
            hint: { say: 'b3', cap: ['✗ Not that one — the triangle is the shape with 3 corners ▲', '✗ ยังไม่ใช่ · สามเหลี่ยมคือทรงที่มี 3 มุม ▲', '✗ 아니에요 — 삼각형은 꼭짓점이 3개 ▲'] },
            tap: function (kind, v, T) {
                var st = T.st(), g = st.g; if (g.choice[0] >= 0) return;
                if (kind === 'pick') { if (v >= 0 && v <= 2) { st.ui.sel = v; T.cue('tap'); T.fx(''); T.paint(); } return; }
                if (kind === 'lock') {
                    if (st.ui.sel < 0) return;
                    if (st.ui.sel === 1) { R().choose(g, 0, 1); T.cue('lock'); T.paint(); return true; }
                    st.ui.sel = -1; T.paint(); return false;   // the lock stays open: try again
                }
            } },
        { say: 'b2', fx: 'mosa-pop',
            cap: ['Tap coins for a bid of exactly 4, then Seal bid — no change', 'แตะเหรียญให้รวมได้ 4 พอดี แล้วกด Seal bid · ไม่มีทอน', '코인으로 정확히 4를 만들고 Seal bid · 거스름 없음'],
            hint: { say: 'b5', cap: ['✗ Not 4 — there is no change: make exactly 4 (3 + 1, 2 + 2 …)', '✗ ยังไม่ใช่ 4 · ไม่มีทอน รวมให้ได้ 4 พอดี (3 + 1, 2 + 2 …)', '✗ 4가 아니에요 — 거스름 없음: 정확히 4 (3 + 1, 2 + 2 …)'] },
            reveal: { cap: ['The answer: 3 + 1 = 4 · Next ▸', 'เฉลย: 3 + 1 = 4 · กด Next ▸', '정답: 3 + 1 = 4 · Next ▸'],
                show: function (T) {
                    var st = T.st(); st.ui.pick = [C3, C1]; T.paint();
                    arm(1300, 1, st, function () { if (!st.g.bid[0]) { R().bid(st.g, 0, [3, 1]); st.ui.pick = []; T.cue('seal'); T.paint(); } });
                } },
            enter: function (T) {
                var st = T.st(), g = st.g;
                if (g.choice[0] < 0) R().choose(g, 0, 1);
                if (g.phase === 'choose') { R().closeChoose(g); TBIDS.forEach(function (c, s) { if (c) R().bid(g, s, c); }); }
                st.ui.phase = 'bid'; st.ui.sel = -1; st.ui.pick = []; st.ui.clk = 25;
            },
            tap: function (kind, v, T) {
                var st = T.st(), g = st.g; if (g.bid[0]) return;
                if (kind === 'coin') { var j = st.ui.pick.indexOf(v); if (j >= 0) st.ui.pick.splice(j, 1); else if (v >= 0 && v < g.purse[0].length) st.ui.pick.push(v); T.cue('tap'); T.fx(''); T.paint(); return; }
                if (kind === 'clear') { st.ui.pick = []; T.paint(); return; }
                if (kind === 'seal') {
                    var t = sum(st); if (t < 1) return;
                    if (t === 4) { R().bid(g, 0, st.ui.pick.map(function (i) { return g.purse[0][i]; })); st.ui.pick = []; T.cue('seal'); T.paint(); return true; }
                    st.ui.pick = []; T.paint(); return false;   // the coins come back
                }
            } },
        { say: 'b4', fx: 'mosa-pop',
            cap: ['The reveal: tap the shape with the dearest price this round', 'เปิดผล: แตะทรงที่ราคาแพงที่สุดในรอบนี้', '공개: 이번 라운드 가장 비싼 도형을 탭'],
            hint: { say: 'b7', cap: ['✗ Not that one — the dearest price of the round is hidden', '✗ ยังไม่ใช่ · ราคาแพงที่สุดของรอบจะถูกซ่อนไว้', '✗ 아니에요 — 라운드 최고가는 숨겨져요'] },
            reveal: { cap: ['The answer: ▲ — “Secret” is always the dearest · Next ▸', 'เฉลย: ▲ · ราคาที่ขึ้นว่า Secret คือแพงที่สุดเสมอ · กด Next ▸', '정답: ▲ — “Secret”은 늘 최고가 · Next ▸'],
                show: function (T) { T.st().ui.glow = true; T.paint(); } },
            enter: function (T) {
                var st = T.st(), g = st.g;
                if (g.phase === 'bid') { if (!g.bid[0]) R().bid(g, 0, [3, 1]); R().settle(g); }
                st.ui.phase = 'reveal'; st.ui.pick = []; st.ui.glow = false;
            },
            tap: function (kind, v, T) { if (kind !== 'rv') return; if (v === 1) { T.st().ui.glow = true; T.cue('tap'); return true; } return false; } },
        { say: 'b6', fx: 'mosa-pop', end: true, cap: ['Ready! ▸ Play = a real game', 'พร้อมแล้ว! กด ▸ Play เพื่อเล่นจริงได้เลย', '준비 완료! ▸ Play = 실전 게임'] }
    ];

    var CSS = '#mosModal .mosa #mos-help{display:none}'
        + '#mosModal .mosa:not(.mosa-try) .mos-shapes button,#mosModal .mosa:not(.mosa-try) .mos-coin,#mosModal .mosa:not(.mosa-try) .mos-row button,#mosModal .mosa:not(.mosa-try) #mos-lock{pointer-events:none}'
        + '#mosModal .mosa #mos-next,#mosModal .mosa .mos-tabs button,#mosModal .mosa #mos-back{pointer-events:none}'
        + '#mosModal .mosa .mos-shapes button:disabled{opacity:1}'
        + '#mosModal .mosa-bar button{font-family:inherit;margin:0;box-shadow:none;cursor:pointer;width:auto;min-height:0}'
        + '#mosModal .mosa-bar>.mos-btn,#mosModal .mosa-bar .mosa-endrow{width:100%}#mosModal .mosa-bar .mosa-endrow{display:flex;gap:8px}#mosModal .mosa-bar .mosa-endrow .mos-btn{flex:1;min-height:48px}'
        + '#mosModal .mosa-bar .mosa-endrow .mosa-back{flex:none;min-height:48px;padding:0 14px;border:1px solid #2a4257;border-radius:14px;background:#172a39;color:#f5d0a9;font-weight:800;font-size:1em;white-space:nowrap;cursor:pointer}'
        + '#mosModal .mosa .mos-cell.mosa-ln{opacity:1;border-style:solid;border-color:#facc15;background:#2a2a1a}'
        + '#mosModal .mosa .mosa-pick{cursor:pointer}'
        + '#mosModal .mosa .mos-rv>div{position:relative}#mosModal .mosa-tiles{display:block;font-weight:900;font-size:.9em;color:#f5d0a9;white-space:nowrap}#mosModal .mosa-tiles i{font-style:normal;display:inline-block}'
        + '#mosModal .mosa-fly .mosa-tiles i{animation:mosa-fly .9s ease-out both}#mosModal .mosa-fly .mosa-tiles i:nth-child(2){animation-delay:.15s}#mosModal .mosa-fly .mosa-tiles i:nth-child(3){animation-delay:.3s}'
        + '@keyframes mosa-fly{from{transform:translateY(-36px) scale(1.4);opacity:0}}'
        + '#mosModal .mosa-pop .mos-seats,#mosModal .mosa-pop .mos-shapes,#mosModal .mosa-pop .mos-coins,#mosModal .mosa-pop .mos-rv,#mosModal .mosa-pop .mos-panel,#mosModal .mosa-pop .mos-res,#mosModal .mosa-pop #mosa-note{animation:mosa-pop .45s ease-out}@keyframes mosa-pop{from{transform:scale(.96);opacity:.5}}';
    window.MOSAnim = GameTutor.create({
        name: 'MOSAnim', pre: 'mosa', scope: '#mosModal', dir: 'mosaic-voice/', seen: 'mosAnimSeen',
        host: D, ready: function () { return !!(D() && window.MosaicRules); },
        steps: STEPS, stateAt: stateAt, view: view, enter: enter, beat: beat, mark: mark, rules: function () { MOS._demo.rules(); },
        cls: { go: 'mos-btn', back: 'mosa-back', endrow: 'mosa-endrow' },
        theme: { bg: '#101e2b', line: '#b8642e', ink: '#f5d0a9', cap: '#fff', btn: '#172a39', btnLine: '#2a4257', dot: '#2a4257', done: '#b8642e', now: '#f5b981', hl: '#facc15', glow: 'rgba(250,204,21,.35)' },
        css: CSS, tryIt: { state: tryState, stages: STAGES }
    });
})();
