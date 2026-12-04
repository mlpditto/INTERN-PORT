/* V101.462 🧊 Count Fast · the step tutorial (plan "ทุกเกมมีสอนเล่นแบบ step by step"; script approved by the owner 2026-12-04, "ตามร่าง",
   docs/features/count-tutorial.md), the first game on the shared engine public/game-tutor.js.
   A) 7 steps on the REAL Count Fast screens (count.js paints them from this file's state through CG._demo), the teacher (Kore, Thai)
   explains each: 1 the two games 🟥 / 🧊 · 2 the 🥄 level and ⏱ / 🧘 · 3 a small rectangle drawing, its rectangles lighting one by one ·
   4 the pad: the teacher types 5, then ✓ · 5 the answer: every rectangle numbered + the sum line · 6 a cube stack, the height of each
   column coming up · 7 the 5 round dots, ⏱ and 🏆 (right = 100 + 5 × the seconds left). Captions in English (Thai + Korean on hover).
   B) ▸ Try it: you count — an easy rectangle drawing (3–5 rectangles) and a 2 × 2 cube stack (5–7 cubes), both made by the game's own
   counter (CountRules.rectsIn / the stack's heights), so the answers are computed. A wrong ✓ = a hint (voice b2 / b4) and try again;
   the 2nd wrong = the real answer screen (numbered rectangles / the heights on the columns) and Next ▸. Then "Ready!" → ▸ Play.
   No score, nothing saved, no game_plays row (GameLog is never called while it is open).
   Opens paused on step 1 with ▶ Start tutorial (owner rule V101.460); the first open (countAnimSeen), ? replays it, 📄 Rules = the
   one-page ❓ tour; a 🌐 invite link (?count=) skips it. Voices public/count-voice/a1…a7 · b1…b4 (the tour's t1…t3 untouched).
   window.CGAnim. */
(function () {
    'use strict';
    var D = function () { return window.CG && CG._demo; }, R = function () { return window.CountRules; };
    // the demo pictures: an 8 × 6 frame, a line down at 5 and a line across the right part at 3 = 5 rectangles (counted, not typed)
    function lines(boxes, W, H) {
        var hs = {}, vs = {};
        boxes.forEach(function (b) {
            for (var x = b[0]; x < b[2]; x++) { hs[x + ',' + b[1]] = 1; hs[x + ',' + b[3]] = 1; }
            for (var y = b[1]; y < b[3]; y++) { vs[b[0] + ',' + y] = 1; vs[b[2] + ',' + y] = 1; }
        });
        var ans = R().rectsIn(hs, vs, W, H);
        return { mode: 'rect', W: W, H: H, hs: hs, vs: vs, ans: ans, n: ans.length, look: 0 };
    }
    function demoRect() { return lines([[0, 0, 8, 6], [0, 0, 5, 6], [5, 0, 8, 3]], 8, 6); }
    function demoCube() { var h = [[3, 2, 1], [2, 1, 0], [1, 0, 0]]; return { mode: 'cube', n: 3, h: h, n2: sum(h), look: 1 }; }
    function sum(h) { return h.reduce(function (a, r) { return a + r.reduce(function (x, y) { return x + y; }, 0); }, 0); }
    function cols(p) { return p.h.reduce(function (a, r) { return a + r.filter(Boolean).length; }, 0); }
    function play(p, o) {   // a question on the real play screen
        var g = { mode: p.mode, lv: 1, i: 0, score: 0, right: 0, res: [], qt: [], free: false, p: p, typed: '', left: 30, el: 0, done: null };
        for (var k in o) g[k] = o[k];
        return g;
    }
    // ---- ▸ Try it: the puzzles, from the game's own counter ----
    function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
    function tryRect() {   // an easy drawing: a 6 × 4 frame + 1–2 boxes, kept when the counter says 3–5
        for (var t = 0; t < 500; t++) {
            var W = 6, H = 4, boxes = [[0, 0, W, H]], k = ri(1, 2);
            for (var j = 0; j < k; j++) { var x1 = ri(0, W - 1), y1 = ri(0, H - 1); boxes.push([x1, y1, ri(x1 + 1, W), ri(y1 + 1, H)]); }
            var p = lines(boxes, W, H); if (p.n >= 3 && p.n <= 5) { p.look = ri(0, 4); return p; }
        }
        return lines([[0, 0, 6, 4], [0, 0, 3, 4]], 6, 4);   // 3 (never reached in practice)
    }
    function tryCube() {   // a 2 × 2 staircase (back corner tallest, never taller toward you) with 5–7 cubes
        for (var t = 0; t < 500; t++) {
            var a = ri(2, 4), b = ri(Math.max(0, a - 2), a), c = ri(Math.max(0, a - 2), a), d = ri(0, Math.min(b, c)), h = [[a, b], [c, d]], n = sum(h);
            if (n >= 5 && n <= 7) return { mode: 'cube', n: 2, h: h, n2: n, look: ri(0, 4) };
        }
        return { mode: 'cube', n: 2, h: [[3, 1], [1, 1]], n2: 6, look: 0 };
    }
    function count(p) { return R().count(p); }

    var STEPS = [
        { say: ['a1'], scene: 'modes', cap: ['Two games: 🟥 count the Rectangles or 🧊 count the Cubes · pick one', 'เกมนี้มีสองแบบ นับสี่เหลี่ยม 🟥 หรือนับลูกบาศก์ 🧊 · เลือกได้เลย', '두 가지: 🟥 사각형 세기 또는 🧊 큐브 세기 · 하나를 고르세요'] },
        { say: ['a2'], scene: 'rails', cap: ['Pick a level 🥄, then ⏱ race 30 s a question or 🧘 no timer', 'เลือกระดับ 🥄 แล้วเลือก ⏱ แข่งเวลา 30 วินาที หรือ 🧘 ไม่จับเวลา', '난이도 🥄 선택, 그리고 ⏱ 문제당 30초 또는 🧘 시간 제한 없음'] },
        { say: ['a3'], scene: 'look', fx: 'cga-pop', cap: ['Count every rectangle whose 4 sides are drawn · the ones inside others and the outer frame too', 'นับทุกสี่เหลี่ยมที่มีเส้นครบสี่ด้าน · รวมรูปที่ซ้อนกัน และกรอบนอกด้วย', '네 변이 모두 그려진 사각형을 모두 세기 · 겹친 것과 바깥 테두리도'] },
        { say: ['a4'], scene: 'type', cap: ['Type how many you counted, then ✓', 'พิมพ์จำนวนที่นับได้ แล้วกด ✓', '센 개수를 입력하고 ✓'] },
        { say: ['a5'], scene: 'answer', fx: 'cga-pop', cap: ['The answer shows every rectangle, numbered, and how they add up · see what you missed', 'เฉลยแสดงทุกรูปพร้อมเลข และบอกวิธีรวม · ดูว่าพลาดตรงไหน', '정답: 모든 사각형에 번호와 더하는 방법 · 놓친 곳 확인'] },
        { say: ['a6'], scene: 'cubes', fx: 'cga-pop', cap: ['Cubes: the hidden ones count too · add up the height of each column', 'นับลูกบาศก์ รวมก้อนที่ถูกบังด้วย · นับความสูงของแต่ละเสาแล้วบวกกัน', '큐브: 가려진 것도 셈 · 각 기둥의 높이를 더하기'] },
        { say: ['a7'], scene: 'score', cap: ['5 questions a round, each a bit harder · right = 100 + 5 × the seconds left', 'หนึ่งรอบมี 5 ข้อ ยากขึ้นเรื่อยๆ · ตอบถูกได้ 100 + 5 × วินาทีที่เหลือ', '한 판에 5문제, 점점 어려워짐 · 정답 = 100 + 5 × 남은 초'] }
    ];
    /** the state at the start of step k (made fresh, so ⏭ and ↺ always land on the same picture) */
    function stateAt(k) {
        var sc = STEPS[k].scene, r = demoRect();
        if (sc === 'modes' || sc === 'rails') return { g: null };
        if (sc === 'look') return { g: play(r), lit: -1 };
        if (sc === 'type') return { g: play(r) };
        if (sc === 'answer') return { g: play(r, { typed: String(r.n), left: 24, res: [true], right: 1, qt: [6], score: 220, done: { right: true, pts: 220, typed: String(r.n) } }) };
        var c = demoCube();
        if (sc === 'cubes') return { g: play(c), up: 0 };
        return { g: play(c, { i: 2, left: 21, res: [true, true], right: 2, qt: [6, 12], score: 410 }) };   // Q1 24 s left = 220 · Q2 18 s left = 190
    }
    function fig(st) {   // the picture this step draws itself
        var p = st.g && st.g.p, dr = D().draw;
        if (st.lit != null && st.lit >= 0) return dr.rect(p, p.ans[st.lit]);
        if (st.up != null) return dr.cube(p, st.up);
        return null;
    }
    function view(st) { if (st.g) st.fig = fig(st); return D().view(st); }
    function enter(k, T) {
        var sc = STEPS[k].scene, st = T.st();
        if (sc === 'look') st.g.p.ans.forEach(function (x, j) { T.later(700 + j * 900, function () { st.lit = j; T.fx(''); T.paint(); }); });   // the rectangles light one by one
        if (sc === 'type') { T.later(1000, function () { st.g.typed = String(st.g.p.n); T.fx(''); T.paint(); }); T.later(2000, function () { st.ok = true; T.paint(); }); }   // the teacher types 5, then ✓
        if (sc === 'cubes') { var n = cols(st.g.p); for (var j = 1; j <= n; j++) (function (j) { T.later(600 + j * 700, function () { st.up = j; T.fx(''); T.paint(); }); })(j); }   // the heights, one column at a time
    }
    function beat(f, T) {   // a voice that ended early: the step's picture complete
        var st = T.st();
        if (f === 'a3') st.lit = st.g.p.ans.length - 1;
        if (f === 'a4') { st.g.typed = String(st.g.p.n); st.ok = true; }
        if (f === 'a6') st.up = cols(st.g.p);
        T.fx(''); T.paint();
    }
    function mark(T) {   // what this step is about, on the real screen
        var sc = T.scene(), st = T.st(), hl = T.hl;
        if (sc === 'modes') { hl('#cg-rect'); hl('#cg-cube'); }
        if (sc === 'rails') { hl('.cg-rail[aria-label="Level"]'); hl('.cg-rail[aria-label="Timer"]'); }
        if (sc === 'look' || sc === 'cubes') hl('#cg-fig');
        if (sc === 'type') hl(st.ok ? '#cg-ok' : st.g.typed ? '#cg-ans' : '.cg-pad');
        if (sc === 'answer') { hl('#cg-thumbs'); hl('#cg-eq'); }
        if (sc === 'score') { hl('.cg-dots'); hl('#cg-clock'); hl('#cg-score'); }
        if (sc === 'try') {
            if (T.shown()) hl(st.g.p.mode === 'rect' ? '#cg-thumbs' : '#cg-fig');
            else if (T.tri() < 2) hl(st.g.typed ? '#cg-ok' : '.cg-pad');
        }
    }

    // ---- ▸ Try it ----
    function tryState() { return { g: play(tryRect(), { free: true }) }; }
    function typed(kind, k, T) {   // the pad and ✓ during a Try-it stage: true = right, false = wrong (a hint), nothing = typing
        var g = T.st().g;
        if (kind === 'key') { g.typed = k === 'del' ? g.typed.slice(0, -1) : (g.typed + k).replace(/^0+(?=\d)/, '').slice(0, 2); T.fx(''); T.paint(); return; }
        if (kind !== 'ok' || g.typed === '') return;
        if (+g.typed === count(g.p)) return true;
        g.last = g.typed; g.typed = ''; return false;
    }
    function reveal(T) {   // the 2nd wrong answer: the game's own answer screen
        var g = T.st().g; g.done = { right: false, pts: 0, typed: g.last || '' }; g.qt = [0];
    }
    function ans(T) { return count(T.st().g.p); }
    var STAGES = [
        { say: 'b1', fx: 'cga-pop', tap: typed,
            cap: ['Your turn: how many rectangles? Type it, then ✓ · no score', 'ถึงตาคุณ: มีสี่เหลี่ยมกี่รูป? พิมพ์แล้วกด ✓ · ไม่นับคะแนน', '내 차례: 사각형은 몇 개? 입력 후 ✓ · 점수 없음'],
            hint: { say: 'b2', cap: ['Don\'t forget the outer frame and the ones inside others · try again', 'อย่าลืมกรอบนอก และรูปที่ซ้อนกัน · ลองอีกครั้ง', '바깥 테두리와 겹친 사각형도 잊지 마세요 · 다시'] },
            reveal: { show: reveal, cap: function (T) { var n = ans(T); return ['It is ' + n + ' · every rectangle is numbered below · Next ▸', 'คำตอบคือ ' + n + ' รูป · ดูทุกรูปพร้อมเลขด้านล่าง', '정답 ' + n + '개 · 아래 번호 그림 참고 · 다음 ▸']; } } },
        { say: 'b3', fx: 'cga-pop', tap: typed,
            cap: ['Now the cubes: how many in this stack? The hidden ones count too', 'ต่อไปลูกบาศก์: กองนี้มีกี่ก้อน? รวมก้อนที่ถูกบัง', '이제 큐브: 몇 개? 가려진 것도 포함'],
            hint: { say: 'b4', cap: ['Look at the height of each column, then add them up', 'ดูความสูงของแต่ละเสา แล้วบวกกัน', '각 기둥의 높이를 보고 더하세요'] },
            reveal: { show: reveal, cap: function (T) { var n = ans(T); return ['It is ' + n + ' · the number on each column is its height · Next ▸', 'คำตอบคือ ' + n + ' ก้อน · เลขบนเสา = ความสูงของเสา', '정답 ' + n + '개 · 기둥의 숫자 = 높이 · 다음 ▸']; } } },
        { say: null, fx: 'cga-pop', end: true, cap: ['Ready! ▸ Play', 'พร้อมแล้ว! ▸ เล่นเลย', '준비 완료! ▸ 플레이'] }
    ];
    STAGES[1].enter = function (T) { T.st().g = play(tryCube(), { free: true }); };   // stage 2: a new picture, the cube stack
    STAGES[2].enter = function (T) { var g = T.st().g; if (!g.done) g.done = { right: true, pts: 0, typed: g.typed }; g.qt = [0]; };   // done: the answer screen

    var CSS = '#countModal .cga .cg-top #cg-help{display:none}'
        + '#countModal .cga:not(.cga-try) .cg-pad button,#countModal .cga:not(.cga-try) #cg-ok,#countModal .cga .cg-modes button,#countModal .cga .cg-rail button,#countModal .cga #cg-next{pointer-events:none}'
        + '#countModal .cga #cg-next,#countModal .cga #cg-took{display:none}'
        + '#countModal .cga-bar button{font-family:inherit;margin:0;box-shadow:none;cursor:pointer;width:auto}'
        + '#countModal .cga-bar>.cg-go,#countModal .cga-bar .cg-endrow{width:100%}#countModal .cga-bar .cg-endrow .cg-go{min-height:48px}#countModal .cga-bar .cg-endrow .cg-back{min-height:48px}'
        + '#countModal .cga-pop .cg-fig{animation:cga-pop .45s ease-out}@keyframes cga-pop{from{transform:scale(.94);opacity:.4}}';
    window.CGAnim = GameTutor.create({
        name: 'CGAnim', pre: 'cga', scope: '#countModal', dir: 'count-voice/', seen: 'countAnimSeen',
        host: D, ready: function () { return !!(D() && R()); },
        steps: STEPS, stateAt: stateAt, view: view, enter: enter, beat: beat, mark: mark, rules: function () { CG.tour(); },
        cls: { go: 'cg-go', back: 'cg-x cg-back', endrow: 'cg-endrow' },
        theme: { bg: '#0f172a', line: '#f97316', ink: '#fed7aa', cap: '#fff', btn: '#1e293b', btnLine: '#334155', dot: '#334155', done: '#c2410c', now: '#fb923c', hl: '#f97316', glow: 'rgba(249,115,22,.3)' },
        css: CSS, tryIt: { state: tryState, stages: STAGES }
    });
})();
