/* V101.499 🔦 Half-Lit Room · the step tutorial (plan "ทุกเกมมีสอนเล่นแบบ step by step"; script approved by the owner 2026-12-09,
   docs/features/escape-tutorial.md), on the shared engine public/game-tutor.js — the same build as ◈ mosaic-anim.js / 🎲 house-anim.js.
   A) 10 steps on the REAL solo room (escape.js paints it from this file's state through ESC._demo), each with a glowing outline on
   the place it explains: 1 the lock strip · 2 ⏱ the room clock · 3 YOUR SHELVES · 4 Pip's chips (the teacher taps "Read me your
   shelves") · 5 the two halves put together · 6 the wheels → ▸ Try → ✅ · 7 a wrong try (−0:30, the input rests) · 8 💡 "Use a hint?"
   · 9 🔑 🟥 6 drops, the next lock lights · 10 🚪 the door: Pip's 🔑 + the plate → 2 6 → escaped.
   The demo room (🥄, You + 🤖 Pip): ⚖ Balance Shelf (yours ◆ + ● = 10, Pip's ●● ⚖ ◆◆◆ → ◆ 4 ● 6, 🔑 🟥 6 to you) · a 2nd ⚖ lock
   (🔑 🟨 2 to Pip) · 🚪 the door (plate on Pip: Order: 🟨 🟥 → 2 6). Fixed numbers, built by hand in EscapeGen's own lock shape
   (EscapeGen._.finishLock); every Pip bubble comes from EscapeGen.pip over Pip's own share (ESC._demo.ask), never written here.
   The game's g / ui are never touched; no clock runs; nothing is logged or saved (no game_plays, escStats, escLast, 🏆).
   Captions EN (TH + KR on hover). Voices public/escape-voice/a1…a10 (steps) and b1…b7 (Try it) — a missing file falls back to the
   engine's silent timer.
   B) ▸ Try it (another room, nothing timed or saved): 1 ask Pip for its half ("Read me your shelves" / "Read me a shelf"; another
   chip = Pip answers truly + hint b3) · 2 the wheels ◆ 3 ● 6 ▸ Try (a miss = hint b5, the 2nd turns the wheels for you, Next ▸) ·
   3 the door 6 1 (a miss = hint b7, the 2nd fills the keypad, Next ▸). Then "Ready!" → ▸ Play.
   Opens paused on step 1 with ▶ Start tutorial (owner rule V101.460); the first open (escAnimSeen) and ❓ (outside a game) replay it;
   📄 Rules = the game's one-page tour. window.ESCAnim. */
(function () {
    'use strict';
    var D = function () { return window.ESC && ESC._demo; };
    var E = function () { return window.EscapeGen; };
    var SYM = ['◆', '●'], TOK = ['🟥', '🟨'], LIM = 600;   // 🥄: the room clock 10:00

    // ---- the demo rooms: EscapeGen's lock shape, fixed numbers --------------------------------------------------------------------
    function pan(c) { var s = ''; c.forEach(function (x, i) { for (var j = 0; j < x; j++) s += SYM[i]; }); return s; }
    function shelfText(sh) { return sh.type === 'sum' ? '◆ + ● = ' + sh.rhs : pan(sh.L) + ' ⚖ ' + pan(sh.R) + ' (level)'; }   // = EscapeGen's shelfText
    /** a ⚖ Balance Shelf: my shelf ◆ + ● = sum, Pip's a level one; v = [◆, ●]; tok = the 🔑 it drops */
    function shelf(sum, lev, v, tok) {
        var mine = { type: 'sum', L: [1, 1], R: [0, 0], rhs: sum };
        var lock = {
            t: 'T2', shared: { symbols: SYM.slice(), note: 'Each symbol is a different whole number 1–9.' },
            clues: [{ seat: 0, sh: mine, text: shelfText(mine), need: true }, { seat: 1, sh: lev, text: shelfText(lev), need: true }],
            answer: v.join(''), answerText: '◆=' + v[0] + ' ●=' + v[1], space: 72,
            hints: [{ k: 1, text: 'Start with the shelf that has only two symbols' }, { k: 2, text: '◆ is ' + v[0], reveal: { symbol: '◆', value: v[0] } }],
            token: tok
        };
        return E()._.finishLock(lock, 1, 2, true);
    }
    function token(k, digit) { return { digit: digit, colour: TOK[k], seat: k % 2, text: '🔑 ' + TOK[k] + ' ' + digit }; }
    /** 🚪 the door: the tokens of the two locks, the plate (on Pip) = order */
    function door(toks, order) {
        var ans = order.map(function (x) { return toks[x].digit; }).join(''), text = 'Order: ' + order.map(function (x) { return TOK[x]; }).join(' ');
        var lock = {
            t: 'T8', m: 2, plateSeat: 1, order: order, shared: { digits: 2, colours: TOK.slice(), note: 'Every 🔑 is a different digit. The door wants them in the plate\'s order.' },
            clues: toks.map(function (t, i) { return { seat: t.seat, kind: 'token', tok: i, digit: t.digit, text: '🔑 ' + TOK[i] + ' ' + t.digit, need: true }; })
                .concat([{ seat: 1, kind: 'plate', st: { type: 'order', order: order, text: text }, text: text, need: true }]),
            answer: ans, answerText: ans.split('').join(' ') + ' (' + order.map(function (x) { return TOK[x]; }).join(' ') + ')', space: 100,
            hints: [{ k: 1, text: 'Put the colours in order first, then read the digits' }, { k: 2, text: 'The first digit is ' + ans[0], reveal: { pos: 1, digit: +ans[0] } }]
        };
        return E()._.finishLock(lock, 1, 2, true);
    }
    /** A: ⚖ ◆ + ● = 10 · ●● ⚖ ◆◆◆ → 46 (🔑 🟥 6, yours) · ⚖ ◆ + ● = 8 · ◆ ⚖ ●●● → 62 (🔑 🟨 2, Pip's) · 🚪 🟨 🟥 → 26 */
    function roomA() {
        var t0 = token(0, 6), t1 = token(1, 2);
        return [shelf(10, { type: 'level', L: [0, 2], R: [3, 0] }, [4, 6], t0), shelf(8, { type: 'level', L: [1, 0], R: [0, 3] }, [6, 2], t1), door([t0, t1], [1, 0])];
    }
    /** B (▸ Try it): ⚖ ◆ + ● = 9 · ◆◆ ⚖ ● → 36 (🔑 🟥 6, yours) · ⚖ ◆ + ● = 5 · ◆ ⚖ ●●●● → 41 (🔑 🟨 1, Pip's) · 🚪 🟥 🟨 → 61 */
    function roomB() {
        var t0 = token(0, 6), t1 = token(1, 1);
        return [shelf(9, { type: 'level', L: [2, 0], R: [0, 1] }, [3, 6], t0), shelf(5, { type: 'level', L: [1, 0], R: [0, 4] }, [4, 1], t1), door([t0, t1], [0, 1])];
    }
    function fresh(l) { return l.t === 'T2' ? { v: l.shared.symbols.map(function () { return 0; }) } : { d: '' }; }
    /** lock k lights: a fresh input, Pip's view of that lock (its own share only) */
    function enterLock(st, k) {
        var ui = st.ui, l = st.g.locks[k];
        ui.at = k; ui.view = E().pipView(l); ui.busy = false;
        ui.L = { start: 0, h: 0, inp: fresh(l), msg: '', tone: '', rest: false, hints: [], fix: {}, card: 0, pick: null, pipRead: null, tried: null, confirm: false, offer: false };
        ui.bubble = { q: '', a: k === 0 ? 'Ask me — I hold the other half.' : 'Next lock. Ask me.' };
    }
    function room(locks) {
        var st = { g: { limit: LIM, locks: locks }, ui: { id: 'demo', lv: 1, seed: 0, at: 0, hintsLeft: 3, over: null, used: 0, recorded: true, mine: [], sending: false, clk: LIM, wk: 0, tap: '',
            locks: locks.map(function (l) { return { code: l.code, name: l.name, icon: l.icon, x: 0, h: 0, sec: 0, open: false, bang: false }; }) } };
        enterLock(st, 0);
        return st;
    }
    /** Pip answers a chip (the real chip, EscapeGen.pip over Pip's share) into the bubble */
    function answer(st, id, a) { var r = D().ask(st, id, a); if (r && r.q != null) st.ui.bubble = { q: r.q, a: r.text }; return r; }
    function opened(st, k, sec) {   // lock k opens: ✅ on the strip, its 🔑 to the phone it drops on
        var ui = st.ui, l = st.g.locks[k], r = ui.locks[k]; if (r.open) return;
        r.open = true; r.sec = sec; if (l.token && l.token.seat === 0) ui.mine.push({ colour: l.token.colour, digit: l.token.digit });
    }
    function escaped(st) {
        var ui = st.ui; opened(st, st.g.locks.length - 1, 64);
        ui.L.msg = '🚪✨ Escaped · You + 🤖 Pip'; ui.L.tone = 'ok';
    }
    function wrongTry(st) { var ui = st.ui; if (ui.locks[0].x) return; ui.locks[0].x = 1; ui.clk = LIM - 30; ui.L.msg = '✗ Not yet · −0:30'; ui.L.tone = 'no'; ui.L.rest = true; }
    function toToken(st) {   // ⚖ open (after the ✗): 🔑 🟥 6 on my phone, lock 2 lights
        opened(st, 0, 85); enterLock(st, 1);
        st.ui.L.msg = '✅ Lock 1 open · 🔑 🟥 6 drops on your phone'; st.ui.L.tone = 'ok';
    }

    var STEPS = [
        { say: ['a1'], scene: 'strip', fx: 'esca-pop', cap: ['One room, a few locks, opened in order · the last one is the 🚪 door', 'ห้องนี้มีกุญแจหลายดอก เปิดทีละดอกตามลำดับ · ดอกสุดท้ายคือประตู 🚪', '방에는 자물쇠가 여러 개 · 순서대로 열어요 · 마지막은 🚪 문'] },
        { say: ['a2'], scene: 'clock', fx: 'esca-pop', cap: ['⏱ One clock for the whole room: 🥄 10:00 · 🥄🥄 12:00 · 🥄🥄🥄 14:00 · 0:00 = lights out', 'ทั้งห้องมีเวลาเดียว: ง่าย 10 นาที · กลาง 12 · ยาก 14 · หมดเวลา = ไฟดับ แพ้ทันที', '⏱ 방 전체에 시계 하나: 🥄 10:00 · 🥄🥄 12:00 · 🥄🥄🥄 14:00 · 0:00 = 소등'] },
        { say: ['a3'], scene: 'clues', fx: 'esca-pop', cap: ['YOUR SHELVES: your half of the clues · half alone cannot answer', 'ตรงนี้คือคำใบ้ครึ่งของเรา · ครึ่งเดียวยังตอบไม่ได้ ต้องได้ครึ่งของพิปด้วย', '내 선반: 단서의 절반 · 절반만으로는 못 풀어요'] },
        { say: ['a4'], scene: 'chips', cap: ['Tap a question to ask 🤖 Pip · Pip never lies, and says so when its cards don’t know', 'แตะคำถามเพื่อถามพิป · พิปไม่เคยโกหก เรื่องไหนไม่อยู่ในคำใบ้ พิปจะบอกตรงๆ', '질문을 눌러 🤖 핍에게 물어요 · 핍은 거짓말을 안 하고, 모르면 모른다고 해요'] },
        { say: ['a5'], scene: 'work', cap: ['Put the halves together: level = the same weight · 2● = 3◆ and ◆ + ● = 10 → ◆ 4 · ● 6', 'เอาสองครึ่งมารวมกัน: ตาชั่งเท่ากัน = น้ำหนักเท่ากัน · 2● = 3◆ และ ◆ + ● = 10 → ◆ 4 · ● 6', '두 절반을 합쳐요: 수평 = 같은 무게 · 2● = 3◆, ◆ + ● = 10 → ◆ 4 · ● 6'] },
        { say: ['a6'], scene: 'wheels', cap: ['Turn the wheels ▲ ▼, then ▸ Try', 'หมุนตัวเลขด้วยลูกศร ▲ ▼ แล้วกด ▸ Try', '▲ ▼ 로 숫자를 돌리고 ▸ Try'] },
        { say: ['a7'], scene: 'wrong', cap: ['A wrong answer: −0:30 off the clock, and the input rests 3 s', 'ตอบผิด: เวลาลด 30 วินาที และต้องรอ 3 วินาทีก่อนลองใหม่', '오답: 시계 −0:30, 입력은 3초 쉬어요'] },
        { say: ['a8'], scene: 'hint', cap: ['💡 Hint: 3 a game, −1:00 each · the 1st says which clue matters, the 2nd opens one part of the answer', 'คำใบ้ 💡 ทั้งเกม 3 ครั้ง ครั้งละ 1 นาที · ครั้งแรกบอกคำใบ้สำคัญ ครั้งที่สองเปิดคำตอบหนึ่งส่วน', '💡 힌트: 한 게임 3번, 각 −1:00 · 1번째는 중요한 단서, 2번째는 답 한 칸'] },
        { say: ['a9'], scene: 'token', fx: 'esca-pop', cap: ['Every open lock drops a 🔑 digit · some on your phone, some on Pip’s', 'ทุกกุญแจที่เปิดได้ให้เลข 🔑 หนึ่งตัว · บางตัวอยู่ที่เรา บางตัวอยู่ที่พิป', '열린 자물쇠마다 🔑 숫자 하나 · 내 폰에도, 핍 폰에도'] },
        { say: ['a10'], scene: 'door', fx: 'esca-pop', cap: ['🚪 The door: every 🔑 digit in the plate’s order · ask Pip → 2 6 → escaped', 'ประตูต้องใช้เลข 🔑 ทุกตัวเรียงตามป้าย · ถามพิปว่าป้ายเรียงยังไง → 2 6 → หนีออกได้', '🚪 문: 모든 🔑 숫자를 판의 순서대로 · 핍에게 물어요 → 2 6 → 탈출'] }
    ];
    /** the state at the start of step k (made fresh, so ⏭ and ↺ always land on the same picture) */
    function stateAt(k) {
        var st = room(roomA()), sc = STEPS[k].scene, ui = st.ui;
        if (k >= 4) answer(st, 'all');                     // Pip has read its shelves
        if (sc === 'wrong') ui.L.inp.v = [5, 5];
        if (sc === 'hint') { wrongTry(st); ui.L.rest = false; ui.L.msg = ''; ui.L.tone = ''; }
        if (k >= 8) { wrongTry(st); toToken(st); }
        if (sc === 'door') { opened(st, 1, 70); enterLock(st, 2); ui.clk = LIM - 30 - 155; }
        return st;
    }
    function view(st) { return D().view(st); }
    function turn(st, i, to, t0, T) {   // the teacher turns wheel i up to `to`, one ▲ a tick
        for (var n = 1; n <= to; n++) (function (n) { T.later(t0 + n * 280, function () { var v = st.ui.L.inp.v; if (v[i] < n) { v[i] = n; T.cue('tap'); T.paint(); } }); })(n);
        return t0 + to * 280;
    }
    function enter(k, T) {
        var sc = STEPS[k].scene, st = T.st(), ui = st.ui;
        if (sc === 'chips') {
            T.later(1400, function () { if (ui.tap) return; ui.tap = 'all'; ui.busy = true; ui.bubble = { q: 'Read me your shelves', a: '…' }; T.cue('tap'); T.paint(); });
            T.later(2300, function () { if (!ui.busy) return; ui.busy = false; answer(st, 'all'); T.cue('say'); T.paint(); });
        }
        if (sc === 'work') for (var w = 1; w <= 3; w++) (function (w) { T.later(500 + w * 1100, function () { if (ui.wk < w) { ui.wk = w; T.paint(); } }); })(w);
        if (sc === 'wheels') {
            var t = turn(st, 1, 6, turn(st, 0, 4, 300, T) + 200, T);
            T.later(t + 600, function () { if (!ui.locks[0].open) { opened(st, 0, 85); ui.L.msg = '✅ Lock 1 open'; ui.L.tone = 'ok'; T.cue('win'); T.fx('esca-pop'); T.paint(); } });
        }
        if (sc === 'wrong') {
            T.later(1200, function () { if (!ui.locks[0].x) { wrongTry(st); T.cue('no'); T.paint(); } });
            T.later(4200, function () { if (ui.L.rest) { ui.L.rest = false; T.paint(); } });
        }
        if (sc === 'hint') T.later(1600, function () { if (!ui.L.confirm) { ui.L.confirm = true; T.cue('tap'); T.paint(); } });
        if (sc === 'door') {
            T.later(1000, function () { if (!ui.tap) { ui.tap = 'tokens'; answer(st, 'tokens'); T.cue('say'); T.paint(); } });
            T.later(2400, function () { if (ui.tap === 'tokens') { ui.tap = 'plate'; answer(st, 'plate'); T.cue('say'); T.paint(); } });
            T.later(3500, function () { if (!ui.L.inp.d) { ui.L.inp.d = '2'; T.cue('tap'); T.paint(); } });
            T.later(3900, function () { if (ui.L.inp.d === '2') { ui.L.inp.d = '26'; T.cue('tap'); T.paint(); } });
            T.later(4600, function () { if (!ui.locks[2].open) { escaped(st); T.cue('win'); T.fx('esca-pop'); T.paint(); } });
        }
    }
    function beat(f, T) {   // a voice that ended early: the step's picture complete
        var st = T.st(), ui = st.ui;
        if (f === 'a4') { ui.tap = 'all'; ui.busy = false; answer(st, 'all'); }
        if (f === 'a5') ui.wk = 3;
        if (f === 'a6') { ui.L.inp.v = [4, 6]; opened(st, 0, 85); ui.L.msg = '✅ Lock 1 open'; ui.L.tone = 'ok'; }
        if (f === 'a7') { wrongTry(st); ui.L.rest = false; }
        if (f === 'a8') ui.L.confirm = true;
        if (f === 'a10') { ui.tap = 'plate'; answer(st, 'plate'); ui.L.inp.d = '26'; escaped(st); }
        T.fx(''); T.paint();
    }
    function add(sel, cls) { var e = document.querySelector('#escModal ' + sel); if (e) e.classList.add(cls); return e; }
    var WORK = ['●● ⚖ ◆◆◆ → 2● = 3◆', '◆ + ● = 10', '◆ 4 · ● 6 → 4 + 6 = 10 ✓ · 6 + 6 = 4 + 4 + 4 ✓'];
    function mark(T) {   // what this step is about, on the real screen
        var sc = T.scene(), st = T.st(), ui = st.ui, hl = T.hl;
        if (sc === 'strip') { hl('#esc-strip'); hl('#esc-rd'); }
        if (sc === 'clock') hl('#esc-tm');
        if (sc === 'clues') hl('#esc-clues');
        if (sc === 'chips') { if (ui.tap) { hl('#esc-c-all'); add('#esc-c-all', 'on'); hl('#esc-bub'); } else hl('#esc-chips'); }
        if (sc === 'work') {
            hl('#esc-clues'); hl('#esc-bub');
            var c = document.getElementById('esc-clues');
            if (c && ui.wk > 0 && !document.getElementById('esca-work')) {
                c.insertAdjacentHTML('afterend', '<div class="esc-torch esca-work" id="esca-work" title="รวมสองครึ่ง: ตาชั่งเท่ากัน = น้ำหนักเท่ากัน&#10;두 절반 합치기: 수평 = 같은 무게"><b>BOTH HALVES</b><ul>'
                    + WORK.slice(0, ui.wk).map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>');
                hl('#esca-work');
            }
        }
        if (sc === 'wheels') { if (ui.locks[0].open) { hl('#esc-msg'); hl('#esc-strip'); } else if (ui.L.inp.v[0] === 4 && ui.L.inp.v[1] === 6) hl('#esc-try'); else hl('#esc-wheels'); }
        if (sc === 'wrong') { if (ui.locks[0].x) { hl('#esc-msg'); hl('#esc-tm'); } else hl('#esc-try'); }
        if (sc === 'hint') hl(ui.L.confirm ? '#esc-confirm' : '#esc-hint');
        if (sc === 'token') { hl('#esc-tok'); hl('#esc-strip'); }
        if (sc === 'door') { if (ui.locks[2].open) { hl('#esc-msg'); hl('#esc-strip'); } else if (ui.L.inp.d) hl('#esc-code'); else { hl('#esc-bub'); if (ui.tap) hl('#esc-c-' + ui.tap); } }
        if (sc === 'try') {
            var k = T.tri();
            if (k === 0) hl(ui.L.pick ? '#esc-pick' : '#esc-chips');
            if (k === 1) hl(ui.locks[0].open ? '#esc-msg' : ui.L.inp.v.every(function (x) { return x > 0; }) ? '#esc-try' : '#esc-wheels');
            if (k === 2) hl(ui.locks[2].open ? '#esc-msg' : ui.L.inp.d.length === 2 ? '#esc-try' : ui.tap ? '#esc-code' : '#esc-chips');
            if (k === 3) { hl('#esc-msg'); hl('#esc-strip'); }
        }
    }

    // ---- ▸ Try it: the player's own taps on the real room — nothing timed, scored or saved ---------------------------------------------
    function tryState() { return room(roomB()); }
    function arm(ms, k, st, fn) { setTimeout(function () { if (window.ESCAnim && ESCAnim.active() && ESCAnim._try() === k && ESCAnim._st() === st) fn(); }, ms); }
    /** Pip's chips work in every stage (the real chips, the real answers); returns the answer when Pip spoke */
    function chipTap(kind, v, T) {
        var st = T.st(), L = st.ui.L, r;
        if (kind === 'chip') {
            r = D().ask(st, v); if (!r) return null;
            if (r.args) { L.pick = L.pick && L.pick.id === v ? null : { id: v, a: {} }; T.cue('tap'); T.paint(); return null; }
            L.pick = null; st.ui.bubble = { q: r.q, a: r.text }; st.ui.tap = v; T.cue('say'); T.fx(''); T.paint(); return r;
        }
        if (kind === 'arg' && L.pick && v) { L.pick.a[v.k] = v.v; T.cue('tap'); T.paint(); return null; }
        if (kind === 'ask' && L.pick) {
            var c = D().ask(st, L.pick.id); if (!c || !c.args.every(function (a) { return L.pick.a[a.k] != null; })) return null;
            var a = {}; Object.keys(L.pick.a).forEach(function (k) { a[k] = L.pick.a[k]; });
            r = answer(st, L.pick.id, a); L.pick = null; T.cue('say'); T.fx(''); T.paint(); return r;
        }
        return null;
    }
    var STAGES = [
        { say: 'b1', fx: 'esca-pop',
            cap: ['Your turn — nothing is timed or saved · start by asking 🤖 Pip for its half', 'ลองเล่นเองบ้าง ไม่จับเวลา ไม่บันทึก · เริ่มจากถามพิปก่อน', '직접 해 봐요 — 시간·기록 없음 · 먼저 🤖 핍에게 절반을 물어봐요'],
            hint: { say: 'b3', cap: ['Pip answered truly — now ask Pip to read its shelves', 'พิปตอบตามจริงแล้ว · ลองขอให้พิปอ่านตาชั่งของพิปดู', '핍은 사실대로 답했어요 — 이제 선반을 읽어 달라고 해요'] },
            tap: function (kind, v, T) {
                if (kind === 'chip' && (v === 'all' || v === 'shelf')) { chipTap(kind, v, T); return true; }   // Pip's whole shelf
                var r = chipTap(kind, v, T);
                return r ? false : undefined;   // another question: a true answer, then the hint
            } },
        { say: 'b2', fx: 'esca-pop',
            cap: ['Put the two shelves together, turn the wheels, then ▸ Try', 'เอาตาชั่งสองอันมารวมกัน แล้วหมุนตัวเลข กด ▸ Try', '두 선반을 합쳐서 숫자를 돌리고 ▸ Try'],
            hint: { say: 'b5', cap: ['✗ Not yet — level = the same weight: ◆◆ weighs as much as one ●', '✗ ยังไม่ใช่ · ตาชั่งเท่ากัน ◆ สองอันหนักเท่า ● หนึ่งอัน', '✗ 아직 — 수평 = 같은 무게: ◆◆ 는 ● 하나와 같아요'] },
            reveal: { cap: ['The answer: ◆ 3 · ● 6 (3 + 6 = 9 · 3 + 3 = 6) · Next ▸', 'เฉลย: ◆ 3 · ● 6 (3 + 6 = 9 · 3 + 3 = 6) · กด Next ▸', '정답: ◆ 3 · ● 6 (3 + 6 = 9 · 3 + 3 = 6) · Next ▸'],
                show: function (T) {
                    var st = T.st(); st.ui.L.inp.v = [3, 6]; st.ui.L.msg = ''; st.ui.L.tone = ''; T.paint();
                    arm(1300, 1, st, function () { if (!st.ui.locks[0].open) { opened(st, 0, 0); st.ui.L.msg = '✅ Lock 1 open · 🔑 🟥 6 drops on your phone'; st.ui.L.tone = 'ok'; T.cue('win'); T.paint(); } });
                } },
            tap: function (kind, v, T) {
                var st = T.st(), L = st.ui.L; if (st.ui.locks[0].open) return;
                if (kind === 'wheel' && v && v.i >= 0 && v.i <= 1) { var x = L.inp.v[v.i] + (v.d > 0 ? 1 : -1); L.inp.v[v.i] = x < 1 ? 9 : x > 9 ? 1 : x; L.msg = ''; L.tone = ''; T.cue('tap'); T.fx(''); T.paint(); return; }
                if (kind === 'go') {
                    if (!L.inp.v.every(function (x) { return x > 0; })) return;
                    if (L.inp.v.join('') === st.g.locks[0].answer) { opened(st, 0, 0); T.cue('win'); return true; }
                    L.msg = '✗ Not yet'; L.tone = 'no'; T.paint(); return false;   // no time taken in Try it
                }
                chipTap(kind, v, T);
            } },
        { say: 'b4', fx: 'esca-pop',
            cap: ['✅ 🔑 🟥 6 is yours · now 🚪 the door: ask Pip, type the digits, ▸ Try', 'ถูกต้อง ได้ 🔑 🟥 6 แล้ว · ต่อไปคือประตู: ถามพิป ใส่ตัวเลข กด ▸ Try', '✅ 🔑 🟥 6 · 이제 🚪 문: 핍에게 묻고 숫자를 넣고 ▸ Try'],
            hint: { say: 'b7', cap: ['✗ Not yet — read the colours on the plate and follow their order', '✗ ยังไม่ใช่ · ดูสีบนป้ายแล้วเรียงตามนั้น', '✗ 아직 — 판의 색 순서를 따라요'] },
            reveal: { cap: ['The answer: 6 1 — 🟥 then 🟨, as the plate says · Next ▸', 'เฉลย: 6 1 · 🟥 แล้ว 🟨 ตามป้าย · กด Next ▸', '정답: 6 1 — 판대로 🟥 다음 🟨 · Next ▸'],
                show: function (T) {
                    var st = T.st(); st.ui.L.inp.d = st.g.locks[2].answer; st.ui.L.msg = ''; st.ui.L.tone = ''; T.paint();
                    arm(1300, 2, st, function () { if (!st.ui.locks[2].open) { escaped(st); T.cue('win'); T.paint(); } });
                } },
            enter: function (T) {
                var st = T.st();
                opened(st, 0, 0); opened(st, 1, 0); enterLock(st, 2); st.ui.tap = '';
                st.ui.L.msg = '✅ 🔑 🟥 6 drops on your phone'; st.ui.L.tone = 'ok';
            },
            tap: function (kind, v, T) {
                var st = T.st(), L = st.ui.L; if (st.ui.locks[2].open) return;
                if (kind === 'key') { if (v === 'del') L.inp.d = L.inp.d.slice(0, -1); else if (/^\d$/.test(v) && L.inp.d.length < 2) L.inp.d += v; L.msg = ''; L.tone = ''; T.cue('tap'); T.fx(''); T.paint(); return; }
                if (kind === 'go') {
                    if (L.inp.d.length < 2) return;
                    if (L.inp.d === st.g.locks[2].answer) { escaped(st); T.cue('win'); return true; }
                    L.inp.d = ''; L.msg = '✗ Not yet'; L.tone = 'no'; T.paint(); return false;
                }
                chipTap(kind, v, T);
            } },
        { say: 'b6', fx: 'esca-pop', end: true, cap: ['🚪✨ Escaped! Ready — ▸ Play = a real room', 'หนีออกมาได้แล้ว! พร้อมเล่นจริง กด ▸ Play ได้เลย', '🚪✨ 탈출! 준비 완료 — ▸ Play = 실전'] }
    ];

    var M = '#escModal .esca';
    var CSS = M + ' #esc-help{display:none}'
        + M + ':not(.esca-try) .esc-k,' + M + ':not(.esca-try) .esc-try,' + M + ':not(.esca-try) .esc-chip,' + M + ':not(.esca-try) .esc-qp button,' + M + ' .esc-hb,' + M + ' .esc-ask button{pointer-events:none}'
        + M + ' .esc-k:disabled,' + M + ' .esc-try:disabled{cursor:default}'
        + '#escModal .esca-bar button{font-family:inherit;margin:0;box-shadow:none;cursor:pointer;width:auto;min-height:0}'
        + '#escModal .esca-bar>.esc-go,#escModal .esca-bar .esca-endrow{width:100%}#escModal .esca-bar .esca-endrow{display:flex;gap:8px}#escModal .esca-bar .esca-endrow .esc-go{flex:1;min-height:48px}'
        + '#escModal .esca-bar .esca-endrow .esca-back{flex:none;min-height:48px;padding:0 14px;border:1px solid #44403c;border-radius:14px;background:#292524;color:#fde68a;font-weight:800;font-size:1em;white-space:nowrap;cursor:pointer}'
        + M + ' .esca-work ul{list-style:none;padding:0}' + M + ' .esca-work li{animation:esca-pop .45s ease-out}'
        + '#escModal .esca-pop .esc-strip,#escModal .esca-pop .esc-tm,#escModal .esca-pop .esc-torch,#escModal .esca-pop .esc-tok,#escModal .esca-pop .esc-msg,#escModal .esca-pop .esc-bub{animation:esca-pop .45s ease-out}'
        + '@keyframes esca-pop{from{transform:scale(.96);opacity:.5}}'
        + '@media (max-width:359px){' + M + ' .esc-chip{padding:5px 7px;font-size:.72em}}';   // 320 px: Pip's chips in ≤ 2 rows under the caption box
    window.ESCAnim = GameTutor.create({
        name: 'ESCAnim', pre: 'esca', scope: '#escModal', dir: 'escape-voice/', seen: 'escAnimSeen',
        host: D, ready: function () { return !!(D() && window.EscapeGen && EscapeGen._ && EscapeGen._.finishLock); },
        steps: STEPS, stateAt: stateAt, view: view, enter: enter, beat: beat, mark: mark, rules: function () { ESC._demo.rules(); },
        cls: { go: 'esc-go', back: 'esca-back', endrow: 'esca-endrow' },
        theme: { bg: '#1c1917', line: '#b45309', ink: '#fde68a', cap: '#fff', btn: '#292524', btnLine: '#44403c', dot: '#44403c', done: '#b45309', now: '#fbbf24', hl: '#facc15', glow: 'rgba(250,204,21,.35)' },
        css: CSS, tryIt: { state: tryState, stages: STAGES }
    });
    window.ESCAnim._rooms = { A: roomA, B: roomB };   // for the QA script (each lock checked against EscapeGen.solve)
})();
