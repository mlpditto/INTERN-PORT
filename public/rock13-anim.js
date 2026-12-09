/* V101.503 🪨 Carry 13 · the step tutorial (plan "ทุกเกมมีสอนเล่นแบบ step by step"; owner-approved script 2026-12-08,
   docs/features/rock13-tutorial.md), on the shared engine public/game-tutor.js.
   A) 9 steps on the REAL game screens (rock13.js paints them from this file's legal Rock13Rules state through R13._demo), each with
   a glowing outline (r13a-hl) on the element it explains: 1 carriers + players + header · 2 secret hand + Send (bots stay hidden) ·
   3 reveal & placing queue (🌈 first, higher card, 👑 tie-break) · 4 🤖1 🌈 2 → 🟢 12/13 (⚠ 1 left) · 5 🤖2 🔴 4 → 🔴 12/13 ·
   6 your turn (red 💥 preview) → ⏭ Pass · 7 🤖3 🔴 3 → 15 ≥ 13 💥 (🪨 +4 incl. 0) · 8 last turn (no Pass) → 💥 & 👑 moves to คุณ ·
   9 end ranking (single ▸ Play in Coach bar).
   Rules only — no tactics; bots' secret picks never appear in submit steps. Nothing is logged or saved.
   Captions EN (TH + KO on hover). Voices public/rock13-voice/a1…a9 (steps) and b1…b7 (Try it) — missing files fall back to the
   engine's silent timer.
   B) ▸ Try it (legal Rock13Rules states, untimed, unsaved): 1 pick card 2 + chip 🔵 → ▸ ส่ง (wrong = b3, 2nd miss selects 2+🔵 &
   highlights Send, Next ▸) · 2 tap ⏭ Pass (wrong = b5, 2nd miss highlights ⏭ Pass, Next ▸) · 3 🌈 3 tap a safe carrier 🔵 (wrong =
   b7, 2nd miss highlights 🔵, Next ▸) · Ready! → ▸ Play.
   Opens paused on step 1 with ▶ Start tutorial (owner rule V101.460); first open (r13AnimSeen) & ❓ replay it; 📄 Rules = #r13-tour.
   window.R13Anim. */
(function () {
    'use strict';
    var D = function () { return window.R13 && R13._demo; };
    var R = function () { return window.Rock13Rules; };
    var SEATS = [{ id: 'me', name: 'คุณ' }, { id: 'bot1', name: '🤖1', bot: true }, { id: 'bot2', name: '🤖2', bot: true }, { id: 'bot3', name: '🤖3', bot: true }];

    // ---- legal demo states built through Rock13Rules ---------------------------------------------------------------------------
    function baseRound3() {
        var r = R(), g = r.create(SEATS, 7, 2);
        // Round 1: คุณ 5🔴, 🤖1 6🟢, 🤖2 0🟢, 🤖3 2🔵
        r.submit(g, 0, 5, 'r'); r.submit(g, 1, 6, 'g'); r.submit(g, 2, 0, 'g'); r.submit(g, 3, 2, 'b');
        while (g.phase === 'place') r.place(g, r.turn(g));
        // Round 2: คุณ 1🔵, 🤖1 4🟢, 🤖2 3🔴, 🤖3 0🔴
        r.submit(g, 0, 1, 'b'); r.submit(g, 1, 4, 'g'); r.submit(g, 2, 3, 'r'); r.submit(g, 3, 0, 'r');
        while (g.phase === 'place') r.place(g, r.turn(g));
        return g;
    }
    function revealRound3(g) {
        var r = R();
        r.submit(g, 0, 4, 'g'); r.submit(g, 1, 2, 'w'); r.submit(g, 2, 4, 'r'); r.submit(g, 3, 3, 'r');
        return g;
    }
    function rainbowTryGame() {
        var r = R(), g = r.create(SEATS, 7, 2);
        r.submit(g, 0, 5, 'r'); r.submit(g, 1, 6, 'g'); r.submit(g, 2, 2, 'b'); r.submit(g, 3, 2, 'r');
        while (g.phase === 'place') r.place(g, r.turn(g));
        r.submit(g, 0, 1, 'b'); r.submit(g, 1, 4, 'g'); r.submit(g, 2, 3, 'r'); r.submit(g, 3, 1, 'g');
        while (g.phase === 'place') r.place(g, r.turn(g));
        r.submit(g, 0, 3, 'w'); r.submit(g, 1, 0, 'b'); r.submit(g, 2, 0, 'g'); r.submit(g, 3, 0, 'r');
        return g;
    }

    function stateAt(k) {
        var r = R(), g = baseRound3(), pick = { card: null, chip: null }, news = '', end = false;
        if (k >= 2) revealRound3(g);
        if (k >= 4) r.place(g, 1, 'g');                                       // 🤖1 🌈 2 → 🟢 12/13
        if (k >= 5) r.place(g, 2);                                            // 🤖2 🔴 4 → 🔴 12/13
        if (k >= 6) { r.pass(g, 0); news = '⏭ คุณ Pass · วางท้าย'; }         // คุณ ⏭ Pass
        if (k >= 7) { r.place(g, 3); news = '💥 🤖3 ทำหินหล่น · 🪨 +4'; }     // 🤖3 🔴 3 → 15 💥
        if (k >= 8) { r.place(g, 0); news = ''; end = true; }                 // คุณ 🟢 4 → 16 💥, end ranking picture
        if (D() && D().resetSeen) D().resetSeen(g);
        return { g: g, pick: pick, news: news, end: end, hl: '' };
    }

    var STEPS = [
        { say: ['a1'], scene: 'carriers',
            cap: ['3 carriers 🔴 🟢 🔵 — never let one reach 13; fewest 🪨 wins', 'คนแบกกระดานหินสามคน 🔴 🟢 🔵 · ห้ามให้ใครแบกถึง 13 · 🪨 น้อยสุดชนะ', '짐꾼 3명 🔴 🟢 🔵 — 13 이상이 되지 않게 놓아요 · 🪨가 가장 적으면 승리'] },
        { say: ['a2'], scene: 'hand',
            cap: ['Pick 1 card (0–6) and 1 chip in secret, then tap Send — each is used once per 7 rounds', 'ทุกรอบแอบเลือกการ์ด 1 ใบกับชิป 1 อันแล้วกดส่ง · ใช้ได้ครั้งเดียวในชุด 7 รอบ', '매 라운드 카드(0–6) 1장과 칩 1개를 비밀로 골라 제출해요 · 7라운드 동안 한 번씩만 사용'] },
        { say: ['a3'], scene: 'queue', fx: 'r13a-pop',
            cap: ['Placing order: 🌈 first, then higher cards · ties go clockwise from 👑', 'คิววาง: 🌈 ก่อน แล้วเลขมากไปน้อย · เลขเท่ากันเริ่มจาก 👑 วนตามเข็ม', '놓는 순서: 🌈 먼저, 그다음 큰 숫자 · 동률이면 👑부터 시계 방향'] },
        { say: ['a4'], scene: 'wild',
            cap: ['🌈 picks any carrier 🔴 🟢 🔵 when its turn comes · 11+ shakes with ⚠ left', 'ชิป 🌈 เลือกคนแบกสีไหนก็ได้ตอนถึงตา · 11 ขึ้นไปกระดานจะสั่นเตือน', '🌈 칩은 자기 차례에 원하는 짐꾼을 골라요 · 11 이상이면 경고 표시'] },
        { say: ['a5'], scene: 'safe',
            cap: ['Under 13 is safe — the stone stays on the board and the carrier bends lower', 'รวมไม่ถึง 13 วางได้ปลอดภัย · หินอยู่บนกระดานและคนแบกจะย่อเข่าลง', '합이 13 미만이면 안전해요 · 돌이 보드에 남고 짐꾼이 더 숙여져요'] },
        { say: ['a6'], scene: 'pass',
            cap: ['Place previews the weight (red on 💥) · tap ⏭ Pass once a round (never last) to place after everyone else', 'ปุ่มวางบอกผลล่วงหน้า (สีแดงเมื่อ 💥) · กด ⏭ Pass ได้รอบละครั้ง (ห้ามข้ามเป็นคนสุดท้าย)', '놓기 버튼에 예상 합계(💥 시 빨간색)가 떠요 · 라운드당 한 번 ⏭ Pass 가능(마지막 차례 제외)'] },
        { say: ['a7'], scene: 'bust',
            cap: ['Reach 13+: you take every old stone at 🪨 1 each (0 counts too) · your stone stays', 'ถึง 13 ขึ้นไป: รับหินเก่าทุกก้อนเป็น 🪨 ก้อนละ 1 (เลข 0 ก็นับ) · ก้อนของเราอยู่ต่อ', '13 이상이면 기존 돌을 모두 🪨 1개씩(0도 포함) 가져가요 · 내가 놓은 돌은 남아요'] },
        { say: ['a8'], scene: 'crown',
            cap: ['No Pass when last · the last player to take stones holds 👑 next round', 'เหลือคนสุดท้ายกด Pass ไม่ได้ · คนสุดท้ายที่รับหินจะได้ 👑 รอบถัดไป', '마지막 차례엔 Pass 불가 · 라운드에서 마지막으로 돌을 받은 사람이 다음 라운드 👑'] },
        { say: ['a9'], scene: 'end', fx: 'r13a-pop',
            cap: ['7 or 14 rounds (new hand after round 7, stones stay) · fewest 🪨 wins, ties favour earlier take', 'เล่น 7 หรือ 14 รอบ (หลังรอบ 7 แจกการ์ดกับชิปใหม่ หินอยู่ต่อ) · 🪨 น้อยสุดชนะ เสมอดูคนรับหินนานกว่า', '7 또는 14라운드(7라운드 후 손패 리필, 돌은 유지) · 🪨 최소 승리, 동률은 먼저 받은 쪽 우위'] }
    ];

    function enter(k, T) {
        var st = T.st(), r = R();
        if (k === 1) {
            T.later(900, function () { st.pick.card = 4; T.cue('pick'); T.paint(); });
            T.later(1700, function () { st.pick.chip = 'g'; T.cue('pick'); T.paint(); });
        } else if (k === 3) {
            T.later(950, function () {
                if (r.turn(st.g) === 1) { r.place(st.g, 1, 'g'); T.cue('put'); T.paint(); }
            });
        } else if (k === 4) {
            T.later(950, function () {
                if (r.turn(st.g) === 2) { r.place(st.g, 2); T.cue('put'); T.paint(); }
            });
        } else if (k === 5) {
            T.later(1600, function () {
                if (r.canPass(st.g, 0)) { r.pass(st.g, 0); st.news = '⏭ คุณ Pass · วางท้าย'; T.cue('pass'); T.paint(); }
            });
        } else if (k === 6) {
            T.later(950, function () {
                if (r.turn(st.g) === 3) { r.place(st.g, 3); st.news = '💥 🤖3 ทำหินหล่น · 🪨 +4'; T.cue('fall'); T.paint(); }
            });
        } else if (k === 7) {
            T.later(1400, function () {
                if (r.turn(st.g) === 0) { r.place(st.g, 0); st.news = '💥 คุณ ทำหินหล่น · 🪨 +4'; T.cue('fall'); T.paint(); }
            });
        }
    }

    function mark(T) {
        if (T.tri() >= 0) {
            var hl = T.st().hl;
            if (hl) T.hl(hl);
            return;
        }
        var sc = T.scene();
        if (sc === 'carriers') { T.hl('#r13-round'); T.hl('#r13-pl'); T.hl('.r13-st'); }
        else if (sc === 'hand') { T.hl('.r13-hand'); T.hl('#r13-send'); }
        else if (sc === 'queue') { T.hl('#r13-q'); T.hl('#r13-pl span:nth-child(3)'); }
        else if (sc === 'wild') { T.hl('#r13-q .now'); T.hl('#r13-st-g'); }
        else if (sc === 'safe') { T.hl('#r13-q .now'); T.hl('#r13-st-r'); }
        else if (sc === 'pass') {
            if (T.st().g.passed.indexOf(0) >= 0) { T.hl('#r13-q'); T.hl('#r13-news'); }
            else { T.hl('#r13-turn'); T.hl('#r13-pass'); }
        }
        else if (sc === 'bust') { T.hl('#r13-st-r'); T.hl('#r13-news'); T.hl('#r13-pl span:nth-child(4)'); }
        else if (sc === 'crown') {
            if (T.st().g.phase === 'place') { T.hl('#r13-turn'); T.hl('#r13-st-g'); }
            else { T.hl('#r13-st-g'); T.hl('#r13-pl span:nth-child(1)'); }
        }
        else if (sc === 'end') { T.hl('#r13-final'); T.hl('#r13-rank'); }
    }

    function view(st) { return D().view(st); }

    // ---- B · ▸ Try it (3 interactive stages + done, untimed, unsaved) ----------------------------------------------------------
    function tryState() {
        var g = baseRound3();
        if (D() && D().resetSeen) D().resetSeen(g);
        return { g: g, pick: { card: null, chip: null }, news: '', end: false, hl: '' };
    }
    var STAGES = [
        { say: 'b1', fx: 'r13a-pop',
            cap: ['Pick card 2 and chip 🔵, then tap ▸ ส่ง', 'เลือกการ์ดเลข 2 กับชิป 🔵 แล้วกด ▸ ส่ง', '숫자 2 카드와 🔵 칩을 골라 ▸ ส่ง을 누르세요'],
            hint: { say: 'b3', cap: ['Pick card 2 and chip 🔵, then tap Send', 'ยังไม่ใช่นะคะ ลองแตะการ์ดเลข 2 กับชิป 🔵 แล้วกด ▸ ส่ง', '숫자 2 카드와 🔵 칩을 고른 뒤 제출하세요'] },
            reveal: { cap: ['Card 2 + chip 🔵 selected — tap ▸ ส่ง or Next ▸', 'เลือกการ์ด 2 กับชิป 🔵 ให้แล้วค่ะ · กด Next ▸', '카드 2 + 🔵 선택됨 · Next ▸'],
                show: function (T) { var st = T.st(); st.pick = { card: 2, chip: 'b' }; st.hl = '#r13-send'; T.paint(); } },
            enter: function (T) { var st = T.st(); st.g = baseRound3(); st.pick = { card: null, chip: null }; st.news = ''; st.end = false; st.hl = ''; if (D() && D().resetSeen) D().resetSeen(st.g); },
            tap: function (kind, v, T) {
                var st = T.st();
                if (kind === 'card' && st.g.players[0].cards.indexOf(v) >= 0) { st.pick.card = v; T.cue('pick'); T.fx(''); T.paint(); return; }
                if (kind === 'chip' && (st.g.players[0].chips[v] || 0) > 0) { st.pick.chip = v; T.cue('pick'); T.fx(''); T.paint(); return; }
                if (kind === 'send') {
                    if (st.pick.card == null || !st.pick.chip) return;
                    if (st.pick.card === 2 && st.pick.chip === 'b') { T.cue('put'); return true; }
                    return false;
                }
            } },
        { say: 'b2', fx: 'r13a-pop',
            cap: ['Try tapping ⏭ Pass to wait until the end', 'ลองกด ⏭ Pass เพื่อย้ายไปวางท้ายคิว', '⏭ Pass를 눌러 맨 뒤로 미뤄 보세요'],
            hint: { say: 'b5', cap: ['Try the ⏭ Pass button next to Place', 'ปุ่มนั้นคือวางหินค่ะ ลองแตะ ⏭ Pass ข้างกัน', '놓기 옆의 ⏭ Pass 버튼을 눌러 보세요'] },
            reveal: { cap: ['Tap ⏭ Pass (highlighted) · Next ▸', 'ปุ่ม ⏭ Pass สว่างอยู่ค่ะ · กด Next ▸', '강조된 ⏭ Pass 버튼 · Next ▸'],
                show: function (T) { T.st().hl = '#r13-pass'; T.paint(); } },
            enter: function (T) {
                var st = T.st(), r = R(), g = revealRound3(baseRound3());
                r.place(g, 1, 'g'); r.place(g, 2);
                st.g = g; st.pick = { card: null, chip: null }; st.news = ''; st.end = false; st.hl = '';
                if (D() && D().resetSeen) D().resetSeen(g);
            },
            tap: function (kind, v, T) {
                var st = T.st(), r = R();
                if (kind === 'pass') { r.pass(st.g, 0); st.news = '⏭ คุณ Pass · วางท้าย'; T.cue('pass'); return true; }
                if (kind === 'put') return false;
            } },
        { say: 'b4', fx: 'r13a-pop',
            cap: ['Tap a carrier that stays under 13', 'แตะคนแบกที่วางแล้วยังไม่ถึง 13', '13 미만으로 남는 짐꾼을 탭하세요'],
            hint: { say: 'b7', cap: ['That carrier reaches 13 — check the totals under each carrier', 'คนแบกนี้รวมถึง 13 แล้ว ลองดูตัวเลขข้างใต้ที่ยังไม่ถึง 13', '13 이상이 돼요 — 아래 합계를 확인하세요'] },
            reveal: { cap: ['Blue 🔵 stays at 6 (under 13) · Next ▸', 'สีน้ำเงิน 🔵 รวมเป็น 6 ยังไม่ถึง 13 · กด Next ▸', '파랑 🔵는 합 6으로 안전해요 · Next ▸'],
                show: function (T) { T.st().hl = '#r13-st-b'; T.paint(); } },
            enter: function (T) {
                var st = T.st(), g = rainbowTryGame();
                st.g = g; st.pick = { card: null, chip: null }; st.news = ''; st.end = false; st.hl = '';
                if (D() && D().resetSeen) D().resetSeen(g);
            },
            tap: function (kind, v, T) {
                var st = T.st(), r = R();
                if (kind !== 'put' || !v) return;
                if (v === 'b') { r.place(st.g, 0, 'b'); T.cue('put'); return true; }
                return false;
            } },
        { say: 'b6', fx: 'r13a-pop', end: true,
            cap: ['Ready! ▸ Play = a real game', 'พร้อมเล่นจริงแล้วค่ะ · กด ▸ Play ได้เลย', '준비 완료! ▸ Play = 실전 게임'] }
    ];

    var M = '#r13Modal .r13a';
    var CSS = M + ' #r13-help{display:none}'
        + M + ':not(.r13a-try) .r13-card,' + M + ':not(.r13a-try) .r13-chip,' + M + ':not(.r13a-try) #r13-send,' + M + ':not(.r13a-try) #r13-put,' + M + ':not(.r13a-try) #r13-pass,' + M + ':not(.r13a-try) .r13-c{pointer-events:none}'
        + M + '.r13a-t2 #r13-pass{display:none}'
        + '#r13Modal .r13a-bar button{font-family:inherit;margin:0;box-shadow:none;cursor:pointer;width:auto;min-height:0}'
        + '#r13Modal .r13a-bar>.r13-go,#r13Modal .r13a-bar .r13a-endrow{width:100%}#r13Modal .r13a-bar .r13a-endrow{display:flex;gap:8px}#r13Modal .r13a-bar .r13a-endrow .r13-go{flex:1;min-height:48px}'
        + '#r13Modal .r13a-bar .r13a-endrow .r13a-back{flex:none;min-height:48px;padding:0 14px;border:1px solid #57452c;border-radius:14px;background:#3a2d1b;color:#fde68a;font-weight:800;font-size:1em;white-space:nowrap;cursor:pointer}'
        + '#r13Modal .r13a-pop .r13-q,#r13Modal .r13a-pop .r13-rank,#r13Modal .r13a-pop .r13-big,#r13Modal .r13a-pop .r13-turn{animation:r13a-pop .45s ease-out}'
        + '@keyframes r13a-pop{from{transform:scale(.96);opacity:.5}}';

    window.R13Anim = GameTutor.create({
        name: 'R13Anim', pre: 'r13a', scope: '#r13Modal', dir: 'rock13-voice/', seen: 'r13AnimSeen',
        host: D, ready: function () { return !!(D() && R()); },
        steps: STEPS, stateAt: stateAt, view: view, enter: enter, mark: mark, rules: function () { R13.tour(); },
        cls: { go: 'r13-go', back: 'r13a-back', endrow: 'r13a-endrow' },
        theme: { bg: '#292014', line: '#c9973a', ink: '#fde68a', cap: '#fff', btn: '#3a2d1b', btnLine: '#57452c', dot: '#57452c', done: '#c9973a', now: '#fbbf24', hl: '#facc15', glow: 'rgba(250,204,21,.35)' },
        css: CSS, tryIt: { state: tryState, stages: STAGES }
    });
    window.R13Anim._build = { stateAt: stateAt, rainbow: rainbowTryGame };
})();
