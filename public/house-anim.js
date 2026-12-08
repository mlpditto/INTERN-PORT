/* V101.485 🎲 House Rule · the step tutorial (plan "ทุกเกมมีสอนเล่นแบบ step by step"; script approved by the owner 2026-12-08,
   docs/features/house-tutorial.md), on the shared engine public/game-tutor.js — the same build as 🎪 party-anim.js.
   A) 9 steps on the REAL House Rule table (house.js paints it from this file's state through HR._demo), each with a glowing outline on
   the place it explains: 1 the seats bar (🃏 count · ❤ · ⏳) · 2 the row (the first card, always ✓) · 3 the last ✓ card (its yellow
   outline) · 4 your hand + ⏱ (a card lifts, ▶ Play shows it) · 5 the teacher plays 🔴6 → ✓ at the end of the row · 6 Fox plays 🔵4 →
   ✗ under the last card, Fox draws 1 · 7 💡 Rules (8) opens · 8 Owl guesses wrong → crossed out for everyone, ❤ −1 · 9 the teacher
   names the rule → 🏆 win, then the same win by an empty hand. The demo's secret rule is a2 "The same colour as the last".
   Captions EN (TH + KR on hover). One voice a step: public/house-voice/a1…a9.mp3 (Kore, polite นะคะ / ค่ะ).
   B) ▸ Try it (nothing counted, nothing saved, no game_plays row; the same secret rule, the row all 🔴 so far): 1 play a card that
   fits (a wrong one = ✗ under the row + draw 1, hint b3) · 2 open 💡 Rules (8) · 3 💡 Guess ▸ pick ▸ Confirm (wrong = crossed out,
   ❤ −1, hint b7; the 2nd miss shows the answer). Then "พร้อมแล้ว!" → ▸ Play. Voices b1…b7.
   Opens paused on step 1 with ▶ Start tutorial (owner rule V101.460); the first open (hrAnimSeen) and ❓ (outside a game) replay it;
   📄 Rules = the one-page ❓ tour (t1…t5 untouched). window.HRAnim.
   V101.492 (owner "UI มี Play ซ้ำหลายจุด", docs/features/house-rule.md rule 30): on the end screen (step 9 after the win, Try it done)
   the Coach bar has no ▸ Play of its own — the end screen's ⬅ Players · ↻ Play again are live and end the tutorial (house.js quit());
   the last caption points at ↻ Play again. Colours in captions carry their shape (HouseRules.tag). */
(function () {
    'use strict';
    var D = function () { return window.HR && HR._demo; };
    var R = function () { return window.HouseRules; };
    function C(c, n, two) { return c * 9 + n - 1 + (two ? 36 : 0); }   // card id: colour 0 🔴 1 🟡 2 🟢 3 🔵, number 1–9 (two = the 2nd copy)
    var CARDS = ['a5', 'a2', 'a7', 'a1', 'a3', 'a6', 'a4', 'a8'], SECRET = 1;   // the 8 rule cards; a2 "The same colour as the last" is the secret

    // ---- the demo table: fixed cards, the same picture on every ⏭ / ↺ --------------------------------------------------------
    function PS(hands) {
        var names = ['You', 'Fox', 'Owl', 'Cat'];
        return hands.map(function (h, s) { return { id: s ? 'b' + s : 'me', name: names[s], bot: s > 0, level: 1, hand: h, hearts: 2 }; });
    }
    function base() {
        var g = { n: 4, rs: 7, level: 1, turn: 0, turns: 0, over: null, last: null, hist: [],
            deck: [C(2, 3), C(1, 7), C(3, 1), C(0, 2, true), C(2, 5), C(1, 1, true), C(3, 7)],
            cards: CARDS.slice(), secret: CARDS[SECRET], crossed: CARDS.map(function () { return false; }),
            players: PS([[C(0, 6), C(1, 2), C(3, 4), C(2, 7), C(0, 3), C(1, 8), C(3, 9)],
                [C(3, 4, true), C(2, 2), C(1, 5), C(0, 8), C(2, 9), C(1, 1), C(3, 6)],
                [C(1, 3), C(2, 4), C(0, 9), C(3, 2), C(1, 6), C(2, 8), C(0, 4)],
                [C(2, 1), C(3, 5), C(1, 9), C(0, 7), C(2, 6), C(3, 3), C(1, 4)]]),
            row: [{ k: C(0, 1), x: [] }] };
        return { g: g, ui: { id: 'demo', sel: -1, guess: false, pick: -1, open: false, res: [], rec: true } };
    }
    var STEPS = [
        { say: ['a1'], scene: 'seats', fx: 'hra-pop', cap: ['The players: 🃏 cards in hand · ❤ guesses left · ⏳ whose turn', 'แถวบนคือผู้เล่น · 🃏 จำนวนไพ่ในมือ · ❤ สิทธิ์ทายกฎ · ⏳ ตาของใคร', '플레이어: 🃏 손패 수 · ❤ 남은 추측 · ⏳ 누구 차례'] },
        { say: ['a2'], scene: 'row', fx: 'hra-flip', cap: ['The row: the game turns the first card — it is always ✓', 'ตรงกลางคือแถวไพ่ · เกมเปิดใบแรกให้ ใบนี้ถูกเสมอ', '가운데 줄: 첫 카드는 게임이 뒤집어요 — 항상 ✓'] },
        { say: ['a3'], scene: 'last', fx: 'hra-pop', cap: ['The yellow outline = the last ✓ card · the secret rule always compares with it', 'ใบท้ายแถวที่มีกรอบสีเหลือง = ใบล่าสุด · กฎลับเทียบกับใบนี้ทุกครั้ง', '노란 테두리 = 마지막 ✓ 카드 · 숨은 규칙은 늘 이 카드와 비교해요'] },
        { say: ['a4'], scene: 'hand', fx: 'hra-pop', cap: ['Your hand: tap a card, then ▶ Play · ⏱ 30 s a turn', 'ไพ่ในมือเรา: แตะไพ่หนึ่งใบ แล้วกด ▶ Play · ⏱ ตาละ 30 วินาที', '내 손패: 카드를 탭하고 ▶ Play · ⏱ 한 턴 30초'] },
        { say: ['a5'], scene: 'fit', cap: ['Fits the rule → it joins the end of the row ✓ and becomes the last card', 'เข้ากฎ → ต่อท้ายแถว ✓ และกลายเป็นใบล่าสุด', '규칙에 맞으면 → 줄 끝에 ✓, 새 마지막 카드'] },
        { say: ['a6'], scene: 'miss', cap: ['Does not fit → ✗ under the row, and you draw 1 · the ✗ cards are clues', 'ไม่เข้ากฎ → ✗ ไปอยู่ใต้แถว และจั่วเพิ่ม 1 ใบ · ไพ่ใต้แถวคือเบาะแส', '안 맞으면 → 줄 아래 ✗, 1장 뽑기 · ✗ 카드는 단서'] },
        { say: ['a7'], scene: 'list', fx: 'hra-pop', cap: ['💡 Rules (8): every rule it could be — the secret is one of them', '💡 Rules (8): กฎที่เป็นไปได้ทั้งหมด · กฎลับคือหนึ่งในนี้', '💡 Rules (8): 가능한 규칙 전부 — 숨은 규칙은 이 중 하나'] },
        { say: ['a8'], scene: 'wrong', cap: ['💡 Guess when sure · wrong = ❤ −1 and that rule is crossed out for everyone', '💡 ทายเมื่อมั่นใจ · ผิด = ❤ −1 และข้อนั้นถูกขีดฆ่าให้ทุกคนเห็น', '💡 확신할 때 추측 · 틀리면 ❤ −1, 그 규칙은 모두에게 지워져요'] },
        { say: ['a9'], scene: 'win', cap: ['Name the rule = win at once · or empty your hand to win too', 'ทายถูก = ชนะทันที · หรือวางไพ่ให้หมดมือก็ชนะ', '규칙을 맞히면 바로 승리 · 손패를 비워도 승리'] }
    ];
    /** the state at the start of step k (made fresh, so ⏭ and ↺ always land on the same picture) */
    function stateAt(k) {
        var st = base(), g = st.g, sc = STEPS[k].scene;
        if (sc === 'fit') st.ui.sel = 0;
        if (k >= 5) R().play(g, 0, 0);                    // 🔴6 ✓
        if (k >= 6) { R().play(g, 1, 0); st.ui.open = true; }   // Fox 🔵4 ✗ + draws 1
        if (k >= 8) { R().guess(g, 2, 0); g.turn = 0; st.ui.guess = true; st.ui.pick = SECRET; }   // Owl's wrong 💡; my turn again
        return st;
    }
    function view(st) { return D().view(st); }
    function enter(k, T) {
        var sc = STEPS[k].scene, st = T.st(), g = st.g;
        if (sc === 'hand') T.later(1400, function () { st.ui.sel = 0; T.paint(); });
        if (sc === 'fit') T.later(1300, function () { if (g.row.length === 1) { R().play(g, 0, 0); st.ui.sel = -1; T.fx('hra-in'); T.paint(); } });
        if (sc === 'miss') T.later(1300, function () { if (g.turn === 1) { R().play(g, 1, 0); T.fx('hra-in'); T.paint(); } });
        if (sc === 'wrong') T.later(1500, function () { if (!g.crossed[0]) { R().guess(g, 2, 0); T.fx('hra-pop'); T.paint(); } });
        if (sc === 'win') {
            T.later(1500, function () { if (!g.over) { R().guess(g, 0, SECRET); T.fx('hra-pop'); T.paint(); } });
            T.later(4300, function () { emptyWin(st); T.fx('hra-pop'); T.paint(); });
        }
    }
    function emptyWin(st) { var g = st.g; g.players[0].hand = []; g.over = { win: [0], how: 'empty' }; }
    function beat(f, T) {   // a voice that ended early: the step's picture complete
        var st = T.st(), g = st.g;
        if (f === 'a4') st.ui.sel = 0;
        if (f === 'a5' && g.row.length === 1) { R().play(g, 0, 0); st.ui.sel = -1; }
        if (f === 'a6' && g.turn === 1) R().play(g, 1, 0);
        if (f === 'a8' && !g.crossed[0]) R().guess(g, 2, 0);
        if (f === 'a9') { if (!g.over) R().guess(g, 0, SECRET); }
        T.fx(''); T.paint();
    }
    function mark(T) {   // what this step is about, on the real screen
        var sc = T.scene(), st = T.st(), g = st.g, hl = T.hl;
        if (g.over) { var dup = document.getElementById('hra-play'); if (dup) dup.parentNode.removeChild(dup); }   // V101.492 one Play: the end screen's own ↻
        if (sc === 'seats') hl('#hr-seats');
        if (sc === 'row') hl('.hr-rowbox');
        if (sc === 'last') hl('.hr-col.last');
        if (sc === 'hand') { hl('#hr-hand'); hl('.hr-mine'); if (st.ui.sel >= 0) hl('#hr-play'); }
        if (sc === 'fit') { if (g.row.length > 1) hl('.hr-col.last'); else hl('#hr-play'); }
        if (sc === 'miss') { hl('#hr-seats .hr-seat:nth-child(2)'); if (g.turn !== 1) hl('.hr-x'); }
        if (sc === 'list') { hl('#hr-fold'); hl('#hr-rules'); }
        if (sc === 'wrong') { hl('#hr-seats .hr-seat:nth-child(3)'); if (g.crossed[0]) hl('#hr-r0'); else hl('#hr-guess'); }
        if (sc === 'win') { if (g.over) hl('#hr-final'); else hl('#hr-r' + SECRET); }
        if (sc === 'try') {
            var k = T.tri();
            if (k === 0) { hl(st.ui.sel >= 0 ? '#hr-play' : '#hr-hand'); if (T.miss()) hl('.hr-rowbox'); }
            if (k === 1) hl('#hr-fold');
            if (k === 2) { if (g.over) hl('#hr-final'); else if (st.ui.guess) hl(st.ui.pick >= 0 ? '#hr-confirm' : '#hr-rules'); else hl('#hr-guess'); }
        }
    }

    // ---- ▸ Try it: the player's own moves on the real table — real HouseRules moves, nothing counted or saved -------------------
    function tryState() {
        var st = base(), g = st.g;
        g.row = [{ k: C(0, 1), x: [C(3, 2)] }, { k: C(0, 5), x: [] }];   // all 🔴 so far, one ✗ 🔵2 under 🔴1 as a clue
        g.players[0].hand = [C(1, 4), C(0, 7), C(3, 8), C(2, 3), C(0, 2), C(1, 9), C(2, 6)];
        return st;
    }
    function arm(ms, k, st, fn) { setTimeout(function () { if (window.HRAnim && HRAnim.active() && HRAnim._try() === k && HRAnim._st() === st) fn(); }, ms); }
    var STAGES = [
        { say: 'b1', fx: 'hra-pop',
            cap: ['Your turn: tap a card that should fit, then ▶ Play — nothing is scored or saved', 'ถึงตาคุณ: แตะไพ่ที่น่าจะเข้ากฎ แล้วกด ▶ Play · ไม่นับคะแนน ไม่บันทึก', '내 차례: 맞을 것 같은 카드를 탭하고 ▶ Play · 점수 없음'],
            hint: { say: 'b3', cap: ['✗ Not this one — look at the colours in the row and try again', '✗ ยังไม่เข้ากฎ · ดูสีของไพ่ในแถว แล้วเลือกใหม่', '✗ 아니에요 — 줄의 색을 보고 다시'] },
            tap: function (kind, v, T) {
                var st = T.st(), g = st.g;
                if (kind === 'sel') { if (g.over) return; st.ui.sel = st.ui.sel === v ? -1 : v; T.cue('tap'); T.fx(''); T.paint(); return; }
                if (kind === 'play') {
                    if (st.ui.sel < 0) return;
                    var r = R().play(g, 0, st.ui.sel); g.turn = 0; st.ui.sel = -1; T.fx('hra-in'); T.paint();
                    return r.ok ? r.fit : undefined;
                }
            } },
        { say: ['b2', 'b4'], fx: 'hra-pop',
            cap: ['✓ It fits! Now tap 💡 Rules (8) to see every rule it could be', '✓ เข้ากฎ! ต่อไปแตะ 💡 Rules (8) เพื่อดูกฎที่เป็นไปได้', '✓ 맞아요! 이제 💡 Rules (8)을 탭해 가능한 규칙 보기'],
            enter: function (T) { var st = T.st(); st.g.turn = 0; st.ui.sel = -1; st.ui.open = false; },
            tap: function (kind, v, T) { var st = T.st(); if (kind === 'fold' && !st.ui.open) { st.ui.open = true; T.cue('tap'); T.paint(); return true; } } },
        { say: 'b5', fx: 'hra-pop',
            cap: ['💡 Guess ▸ pick the rule you think it is ▸ 💡 Confirm', '💡 Guess ▸ เลือกข้อที่คิดว่าใช่ ▸ 💡 Confirm', '💡 Guess ▸ 맞다고 생각하는 규칙 선택 ▸ 💡 Confirm'],
            hint: { say: 'b7', cap: ['✗ Not that one (❤ −1) — what do all the cards in the row share?', '✗ ยังไม่ใช่ (❤ −1) · ทุกใบในแถวมีอะไรเหมือนกัน?', '✗ 아니에요 (❤ −1) — 줄의 카드들이 공통으로 가진 건?'] },
            reveal: { cap: function () { return ['The answer: “The same colour as the last” — every card in the row is 🔴 · Next ▸', 'เฉลย: “สีเดียวกับใบล่าสุด” · ทุกใบในแถวเป็นสีแดง · กด Next ▸', '정답: “마지막 카드와 같은 색” — 줄이 모두 🔴 · Next ▸'].map(R().tag); },   // V101.492 🔴●
                show: function (T) {
                    var st = T.st(), g = st.g; st.ui.guess = true; st.ui.pick = SECRET; T.paint();
                    arm(1300, 2, st, function () { g.turn = 0; g.players[0].hearts = Math.max(1, g.players[0].hearts); R().guess(g, 0, SECRET); T.fx('hra-pop'); T.paint(); });
                } },
            enter: function (T) { var st = T.st(); st.g.turn = 0; st.ui.guess = false; st.ui.pick = -1; },
            tap: function (kind, v, T) {
                var st = T.st(), g = st.g; if (g.over) return;
                if (kind === 'guess') { st.ui.guess = !!v; st.ui.pick = -1; T.fx(''); T.paint(); return; }
                if (kind === 'pick') { if (!st.ui.guess || g.crossed[v]) return; st.ui.pick = v; T.cue('tap'); T.fx(''); T.paint(); return; }
                if (kind === 'confirm') {
                    if (!st.ui.guess || st.ui.pick < 0) return;
                    var r = R().guess(g, 0, st.ui.pick); if (!r.ok) return;
                    if (r.right) { T.fx('hra-pop'); T.paint(); return true; }
                    g.turn = 0; st.ui.pick = -1; T.paint(); return false;
                }
            } },
        { say: 'b6', fx: 'hra-pop', end: true, cap: ['Ready! ↻ Play again = a real game', 'พร้อมแล้ว! กด ↻ Play again เพื่อเล่นจริงได้เลย', '준비 완료! ↻ Play again = 실전 게임'] }   // V101.492 no ▸ Play prompt on the end screen
    ];

    var CSS = '#hrModal .hra #hr-help{display:none}'
        + '#hrModal .hra:not(.hra-try) .hr-hand button,#hrModal .hra:not(.hra-try) .hr-acts button,#hrModal .hra:not(.hra-try) .hr-fold,#hrModal .hra:not(.hra-try) .hr-rl{pointer-events:none}'
        + '#hrModal .hra #hr-start,#hrModal .hra .hr-pick button{pointer-events:none}'   // V101.492 ⬅ Players · ↻ Play again stay live on the end screen
        + '#hrModal .hra-bar button{font-family:inherit;margin:0;box-shadow:none;cursor:pointer;width:auto;min-height:0}'
        + '#hrModal .hra-bar>.hr-go,#hrModal .hra-bar .hra-endrow{width:100%}#hrModal .hra-bar .hra-endrow{display:flex;gap:8px}#hrModal .hra-bar .hra-endrow .hr-go{flex:1;min-height:48px}'
        + '#hrModal .hra-bar .hra-endrow .hra-back{flex:none;min-height:48px;padding:0 14px;border:1px solid #23533d;border-radius:14px;background:#143326;color:#a7f3d0;font-weight:800;font-size:1em;white-space:nowrap;cursor:pointer}'
        + '#hrModal .hra-pop .hr-seats,#hrModal .hra-pop .hr-rowbox,#hrModal .hra-pop .hr-rules,#hrModal .hra-pop .hr-res{animation:hra-pop .45s ease-out}@keyframes hra-pop{from{transform:scale(.96);opacity:.5}}'
        + '#hrModal .hra-flip .hr-col:first-child>.hr-cd{animation:hra-flip .6s ease-out}@keyframes hra-flip{from{transform:rotateY(90deg)}}'
        + '#hrModal .hra-in .hr-col.last>.hr-cd,#hrModal .hra-in .hr-x .hr-cd:last-child{animation:hra-in .5s ease-out}@keyframes hra-in{from{transform:translateY(40px);opacity:0}}';
    window.HRAnim = GameTutor.create({
        name: 'HRAnim', pre: 'hra', scope: '#hrModal', dir: 'house-voice/', seen: 'hrAnimSeen',
        host: D, ready: function () { return !!(D() && window.HouseRules); },
        steps: STEPS, stateAt: stateAt, view: view, enter: enter, beat: beat, mark: mark, rules: function () { HR.K.tour(); },
        cls: { go: 'hr-go', back: 'hra-back', endrow: 'hra-endrow' },
        theme: { bg: '#0d2419', line: '#f59e0b', ink: '#fde68a', cap: '#fff', btn: '#143326', btnLine: '#23533d', dot: '#23533d', done: '#b45309', now: '#f59e0b', hl: '#fbbf24', glow: 'rgba(251,191,36,.35)' },
        css: CSS, tryIt: { state: tryState, stages: STAGES }
    });
})();
