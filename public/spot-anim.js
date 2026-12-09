/* V101.504 🪞 Memory Fracture · the step tutorial (plan "ทุกเกมมีสอนเล่นแบบ step by step"; owner-approved script 2026-12-08,
   docs/features/spot-tutorial.md), on the shared engine public/game-tutor.js.
   A) 9 steps on the REAL screens (spot.js paints them from verified SpotScene.make(1, 143) through SP._demo), each with a glowing
   outline (spa-hl) on the element it explains: 1 header + steps rail · 2 👀 Look shelf + ▸ Ready · 3 🎲 blurred shelf + bets → ×1.5 ·
   4 🔍 Find shelf + taps & undo · 5 taps bar (changes + 2) + ✓ Done · 6 📊 reveal marks + list · 7 ⚠️ danger +2 & score/gems ·
   8 end summary (🏆 ⭐ 14.5 / 🎯 12, no duplicate Play) · 9 lobby preview (🥄/🥄🥄/🥄🥄🥄, 💊/🖼, 🤖/🌐, no duplicate Start).
   No hidden info leaked (orig only during Look/Bet; blurred .sp-gone during Bet; no reveal marks during Find). No clock ticks, no
   GameLog.see calls. Captions EN (TH + KO on hover). Voices public/spot-voice/a1…a9 & b1…b7 (silent timer fallback when missing).
   B) ▸ Try it (same SpotScene.make(1, 143) shelf, untimed, unsaved): 1 👀 Look → tap ▸ Ready (cell tap = hint b3, 2nd miss glows
   #sp-ready) · 2 🎲 Bet → tap ×1.5 (wrong = hint b5, 2nd miss glows #sp-bet-15) · 3 🔍 Find → tap ≥ 1 real changed slot (checked by
   SpotScene.judge, swaps count on either slot) + ✓ Done (0 hits = hint b7, 2nd miss rings slot 6 & glows it) · Ready! → ▸ Play.
   Opens paused on step 1 with ▶ Start tutorial (owner rule V101.460); first open (spotAnimSeen) & ❓ replay it; 📄 Rules = #sp-tour.
   window.SPAnim. */
(function () {
    'use strict';
    var D = function () { return window.SP && SP._demo; };
    var S = function () { return window.SpotScene; };

    function demoScene() { return S().make(1, 143); }
    function mkRound(sc, taps, bet) {
        var r = { seed: sc.seed, kind: '', sc: sc, bet: bet || 1, taps: (taps || []).slice(), res: null };
        return r;
    }
    function mkEndGame() {
        var s = S();
        var sc1 = s.make(1, 143), r1 = mkRound(sc1, [6, 8, 2, 1], 1.5); r1.res = s.score(sc1, r1.taps, r1.bet);   // 4.5 pts, gem -1
        var sc2 = s.make(1, 146), t2 = sc2.diffs.map(function (d) { return d.cells[0]; }), r2 = mkRound(sc2, t2, 1); r2.res = s.score(sc2, t2, 1);   // 5 pts, gem +1
        var sc3 = s.make(1, 167), t3 = sc3.diffs.map(function (d) { return d.cells[0]; }), r3 = mkRound(sc3, t3, 1); r3.res = s.score(sc3, t3, 1);   // 5 pts, gem +1
        var pts = r1.res.pts + r2.res.pts + r3.res.pts;   // 14.5 / target 12
        var gem = Math.max(0, 3 + r1.res.gem + r2.res.gem + r3.res.gem);
        return { id: 'demo', level: 1, cat: 'shelf', round: 3, gem: gem, pts: pts, phase: 'end', left: 0, rounds: [r1, r2, r3] };
    }

    function stateAt(k) {
        var s = S(), sc = demoScene();
        if (k === 0 || k === 1) {
            return { screen: 'play', g: { id: 'demo', level: 1, cat: 'shelf', round: 1, gem: 3, pts: 0, phase: 'look', left: s.LOOK, rounds: [mkRound(sc, [], 1)] }, betOn: -1, hl: '' };
        }
        if (k === 2) {
            return { screen: 'play', g: { id: 'demo', level: 1, cat: 'shelf', round: 1, gem: 3, pts: 0, phase: 'bet', left: s.BET, rounds: [mkRound(sc, [], 1)] }, betOn: -1, hl: '' };
        }
        if (k === 3) {
            return { screen: 'play', g: { id: 'demo', level: 1, cat: 'shelf', round: 1, gem: 3, pts: 0, phase: 'find', left: s.FIND, rounds: [mkRound(sc, [], 1.5)] }, betOn: 1.5, hl: '' };
        }
        if (k === 4) {
            return { screen: 'play', g: { id: 'demo', level: 1, cat: 'shelf', round: 1, gem: 3, pts: 0, phase: 'find', left: 52, rounds: [mkRound(sc, [6, 8, 2, 1], 1.5)] }, betOn: 1.5, hl: '' };
        }
        if (k === 5 || k === 6) {
            var r = mkRound(sc, [6, 8, 2, 1], 1.5);
            r.res = s.score(sc, r.taps, r.bet);
            return { screen: 'play', g: { id: 'demo', level: 1, cat: 'shelf', round: 1, gem: 3 + r.res.gem, pts: r.res.pts, phase: 'show', left: 0, rounds: [r] }, betOn: 1.5, hl: '' };
        }
        if (k === 7) {
            return { screen: 'end', g: mkEndGame(), betOn: -1, hl: '' };
        }
        return { screen: 'lobby', g: null, level: 1, cat: 'shelf', betOn: -1, hl: '' };
    }

    var STEPS = [
        { say: ['a1'], scene: 'rail',
            cap: ['3 rounds · 4 steps each: 👀 Look (60 s) → 🎲 Bet (10 s) → 🔍 Find (90 s) → 📊 Reveal · start with 💎 3', 'เล่น 3 รอบ · รอบละ 4 ขั้น: 👀 จำ (60 วิ) → 🎲 เดิมพัน (10 วิ) → 🔍 จับผิด (90 วิ) → 📊 เฉลย · เริ่มที่ 💎 3', '3라운드 · 각 4단계: 👀 기억(60초) → 🎲 베팅(10초) → 🔍 찾기(90초) → 📊 결과 · 💎 3으로 시작'] },
        { say: ['a2'], scene: 'look',
            cap: ['👀 60 s to remember the shelf: name, strength, colour, count (×1/×2) and directions (SIG) · tap ▸ Ready early', '👀 60 วิ จำชั้นยาให้แม่น ทั้งชื่อยา ขนาด สี จำนวน และวิธีใช้ · จำได้แล้วกด ▸ Ready ได้เลย', '👀 60초 동안 약 이름·용량·색·수량·용법을 기억해요 · 준비되면 ▸ Ready로 바로 이동'] },
        { say: ['a3'], scene: 'bet', fx: 'spa-pop',
            cap: ['🎲 Shelf hides (10 s) — pick a multiplier: ×1 free · ×1.5 (💎1) · ×2 (💎2) · no tap = ×1', '🎲 ชั้นยาหายไป (10 วิ) · เลือกตัวคูณ: ×1 ฟรี · ×1.5 (💎1) · ×2 (💎2) · ไม่กด = ×1', '🎲 선반이 숨겨져요(10초) · 배수 선택: ×1 무료 · ×1.5(💎1) · ×2(💎2) · 미선택 = ×1'] },
        { say: ['a4'], scene: 'find',
            cap: ['🔍 90 s to tap slots that changed (tap a ring again to undo) · swaps count on either slot', '🔍 90 วิ แตะช่องที่เปลี่ยน (แตะวงซ้ำเพื่อยกเลิก) · คู่สลับที่แตะช่องไหนก็นับว่าเจอ', '🔍 90초 안에 바뀐 칸을 눌러요(다시 누르면 취소) · 자리 바꿈은 둘 중 하나만 눌러도 인정'] },
        { say: ['a5'], scene: 'taps',
            cap: ['You get (changes + 2) taps — amber dots count them · tap ✓ Done when finished', 'ได้สิทธิ์แตะเท่าจำนวนจุดเปลี่ยนบวกเพิ่มอีก 2 ครั้ง (จุดสีส้ม) · เสร็จแล้วกด ✓ Done', '바뀐 개수 + 2번까지 누를 수 있어요(주황 점) · 끝나면 ✓ Done을 눌러요'] },
        { say: ['a6'], scene: 'reveal', fx: 'spa-pop',
            cap: ['📊 Green = found · dashed = missed · ✗ = wrong · every change is named below', '📊 เขียว = เจอ · เส้นประ = พลาด · ✗ = ผิด · ด้านล่างบอกทุกจุดที่เปลี่ยน', '📊 초록 = 정답 · 점선 = 놓침 · ✗ = 오답 · 아래 목록에 모든 변화가 표시돼요'] },
        { say: ['a7'], scene: 'score',
            cap: ['Found +1 (⚠️ danger = +2), wrong −1 (min 0), × bet · all found & 0 wrong = +💎1 · ×2 with >2 wrong = −💎1 extra', 'เจอ +1 (⚠️ อันตราย +2) ผิด −1 (ไม่ติดลบ) แล้วคูณเดิมพัน · ครบไม่ผิดเลยได้ 💎 คืน 1 · ×2 ผิดเกิน 2 เสีย 💎 เพิ่ม 1', '정답 +1(⚠️ 위험 +2), 오답 −1(최소 0) × 배수 · 완벽 시 💎 +1 · ×2에서 오답 3개 이상 💎 −1 추가'] },
        { say: ['a8'], scene: 'end', fx: 'spa-pop',
            cap: ['After 3 rounds, total ⭐ is checked against 🎯 (total changes) · reach 🎯 for 🏆', 'ครบ 3 รอบรวมคะแนน ⭐ เทียบเป้าหมาย 🎯 (จำนวนจุดเปลี่ยนรวม) · ถึงเป้าได้ 🏆', '3라운드 합계 ⭐를 목표 🎯(총 변화 수)과 비교해요 · 달성하면 🏆'] },
        { say: ['a9'], scene: 'lobby', fx: 'spa-pop',
            cap: ['Choose 🥄 / 🥄🥄 / 🥄🥄🥄, switch to 🖼 Art (wall → jars → tiles), or play 🌐 Friends', 'เลือกความยากได้ 3 ระดับ · ลองหมวด 🖼 Art (ผนังภาพ → โถยา → ภาพแบ่งช่อง) หรือแข่งห้อง 🌐 Friends', '난이도 3단계 · 🖼 명화 모드(갤러리→약병→타일)와 🌐 친구 방도 있어요'] }
    ];

    function enter(k, T) {
        var st = T.st();
        if (k === 1) {
            T.later(1600, function () { st.hl = '#sp-ready'; T.paint(); });
        } else if (k === 2) {
            T.later(1400, function () { st.betOn = 1.5; T.cue('go'); T.paint(); });
        } else if (k === 3) {
            var c = st.g.rounds[0];
            T.later(700, function () { c.taps = [6]; T.cue('go'); T.paint(); });
            T.later(1300, function () { c.taps = []; T.paint(); });               // brief undo demo
            T.later(1800, function () { c.taps = [6]; T.paint(); });
            T.later(2300, function () { c.taps = [6, 8]; T.paint(); });
            T.later(2800, function () { c.taps = [6, 8, 2]; T.paint(); });
            T.later(3300, function () { c.taps = [6, 8, 2, 1]; T.paint(); });
        }
    }

    function mark(T) {
        if (T.tri() >= 0) {
            if (T.st().hl) T.hl(T.st().hl);
            return;
        }
        var sc = T.scene();
        if (sc === 'rail') { T.hl('#sp-gem'); T.hl('#sp-rail'); }
        else if (sc === 'look') { T.hl('.sp-pic'); T.hl('#sp-ready'); }
        else if (sc === 'bet') { T.hl('.sp-gone'); T.hl('.sp-bets'); }
        else if (sc === 'find') { T.hl('#sp-find'); }
        else if (sc === 'taps') { T.hl('#sp-taps'); T.hl('#sp-done'); }
        else if (sc === 'reveal') { T.hl('.sp-small'); T.hl('#sp-list'); }
        else if (sc === 'score') { T.hl('#sp-list > div:nth-child(3)'); T.hl('#sp-sum'); T.hl('#sp-gem'); }
        else if (sc === 'end') { T.hl('#sp-final'); T.hl('#sp-rounds'); }
        else if (sc === 'lobby') { T.hl('.sp-lv'); T.hl('#sp-cat'); T.hl('.sp-mode'); }
    }

    function view(st) { return D().view(st); }

    // ---- B · ▸ Try it (same SpotScene.make(1, 143) shelf, untimed, unsaved) ---------------------------------------------------
    function tryState() {
        var s = S(), sc = demoScene();
        return { screen: 'play', g: { id: 'try', level: 1, cat: 'shelf', round: 1, gem: 3, pts: 0, phase: 'look', left: s.LOOK, rounds: [mkRound(sc, [], 1)] }, betOn: -1, hl: '' };
    }
    var STAGES = [
        { say: 'b1', fx: 'spa-pop',
            cap: ['Remember predniSONE (orange box, row 3 left) and Amoxicillin (×1, top right), then tap ▸ Ready', 'จำกล่อง predniSONE สีส้ม กับ Amoxicillin หนึ่งกล่องไว้ แล้วกด ▸ Ready', 'predniSONE(주황 상자)와 Amoxicillin(×1)을 기억한 뒤 ▸ Ready를 누르세요'],
            hint: { say: 'b3', cap: ['Look first, then tap ▸ Ready below to move to Bet', 'ช่วงนี้ดูภาพจำก่อนนะคะ แตะ ▸ Ready ด้านล่างเพื่อไปขั้นเดิมพัน', '먼저 기억한 뒤 아래 ▸ Ready를 눌러 베팅으로 이동해요'] },
            reveal: { cap: ['Tap ▸ Ready (highlighted) · Next ▸', 'แตะปุ่ม ▸ Ready ที่สว่างอยู่ค่ะ · กด Next ▸', '강조된 ▸ Ready 버튼 · Next ▸'],
                show: function (T) { T.st().hl = '#sp-ready'; T.paint(); } },
            enter: function (T) {
                var st = T.st(), s = S(), sc = demoScene();
                st.screen = 'play'; st.betOn = -1; st.hl = '';
                st.g = { id: 'try', level: 1, cat: 'shelf', round: 1, gem: 3, pts: 0, phase: 'look', left: s.LOOK, rounds: [mkRound(sc, [], 1)] };
            },
            tap: function (kind, v, T) {
                if (kind === 'ready') { T.cue('gone'); return true; }
                if (kind === 'cell') return false;
            } },
        { say: 'b2', fx: 'spa-pop',
            cap: ['Pick the ×1.5 bet (💎1)', 'แตะปุ่มเดิมพัน ×1.5 ที่ใช้หนึ่งเพชร', '×1.5 베팅(💎1) 버튼을 누르세요'],
            hint: { say: 'b5', cap: ['Tap the middle ×1.5 button (costs 💎1)', 'ยังไม่ใช่นะคะ แตะปุ่ม ×1.5 ตรงกลางที่ใช้ 💎1', '가운데 ×1.5 버튼(💎1)을 누르세요'] },
            reveal: { cap: ['Tap ×1.5 (highlighted) · Next ▸', 'ปุ่ม ×1.5 สว่างอยู่ค่ะ · กด Next ▸', '강조된 ×1.5 버튼 · Next ▸'],
                show: function (T) { T.st().hl = '#sp-bet-15'; T.paint(); } },
            enter: function (T) {
                var st = T.st(), s = S();
                st.g.phase = 'bet'; st.g.left = s.BET; st.betOn = -1; st.hl = '';
            },
            tap: function (kind, v, T) {
                if (kind !== 'bet') return;
                if (v === 1.5) { T.st().g.rounds[0].bet = 1.5; T.st().betOn = 1.5; T.cue('go'); return true; }
                return false;
            } },
        { say: 'b4', fx: 'spa-pop',
            cap: ['Tap at least 1 changed slot (e.g. predniSONE colour or Amoxicillin ×2), then tap ✓ Done', 'แตะช่องที่เปลี่ยนอย่างน้อยหนึ่งช่อง แล้วกด ✓ Done', '바뀐 칸을 하나 이상 탭한 뒤 ✓ Done을 누르세요'],
            hint: { say: 'b7', cap: ["No changed slot tapped yet — check predniSONE's box colour or Amoxicillin's count", 'ยังไม่โดนช่องที่เปลี่ยนนะคะ ดูสีกล่อง predniSONE หรือจำนวน Amoxicillin', '바뀐 칸을 아직 못 찾았어요 — predniSONE 색이나 Amoxicillin 수량을 보세요'] },
            reveal: { cap: ['predniSONE (slot 6: orange → green) ringed · Next ▸', 'วงช่อง predniSONE (สีส้ม → เขียว) ให้แล้วค่ะ · กด Next ▸', 'predniSONE(색 변화) 칸을 표시했어요 · Next ▸'],
                show: function (T) { var st = T.st(); st.g.rounds[0].taps = [6]; st.hl = '.sp-cell[data-k="6"]'; T.paint(); } },
            enter: function (T) {
                var st = T.st(), s = S();
                st.g.phase = 'find'; st.g.left = s.FIND; st.g.rounds[0].taps = []; st.g.rounds[0].bet = 1.5; st.hl = '';
            },
            tap: function (kind, v, T) {
                var st = T.st(), c = st.g.rounds[0], max = c.sc.diffs.length + 2;
                if (kind === 'cell') {
                    var i = c.taps.indexOf(v);
                    if (i >= 0) c.taps.splice(i, 1); else if (c.taps.length < max) c.taps.push(v);
                    T.fx(''); T.paint(); return;
                }
                if (kind === 'done') {
                    var j = S().judge(c.sc, c.taps);
                    if (j.n >= 1) {
                        c.res = S().score(c.sc, c.taps, c.bet);
                        st.g.phase = 'show'; st.g.gem = Math.max(0, 3 + c.res.gem);
                        T.cue('ok'); return true;
                    }
                    return false;
                }
            } },
        { say: 'b6', fx: 'spa-pop', end: true,
            cap: ['Ready! ▸ Play = a real game', 'พร้อมเล่นจริงแล้วค่ะ · กด ▸ Play ได้เลย', '준비 완료! ▸ Play = 실전 게임'] }
    ];

    var M = '#spModal .spa';
    var CSS = M + ' #sp-help{display:none}'
        + M + ':not(.spa-try) #sp-ready,' + M + ':not(.spa-try) .sp-bet,' + M + ':not(.spa-try) #sp-find,' + M + ':not(.spa-try) #sp-done,' + M + ' #sp-next,' + M + ' .sp-lv button,' + M + ' .sp-mode button{pointer-events:none}'
        + M + ' .sp-pic svg{max-height:min(36dvh,270px)}'
        + M + ' .sp-gone svg{max-height:min(32dvh,230px)}'
        + M + ' .sp-small svg{max-height:min(24dvh,180px)}'
        + M + ' #sp-next{display:none}'
        + '#spModal .spa-bar button{font-family:inherit;margin:0;box-shadow:none;cursor:pointer;width:auto;min-height:0}'
        + '#spModal .spa-bar>.sp-go,#spModal .spa-bar .spa-endrow{width:100%}#spModal .spa-bar .spa-endrow{display:flex;gap:8px}#spModal .spa-bar .spa-endrow .sp-go{flex:1;min-height:48px}'
        + '#spModal .spa-bar .spa-endrow .spa-back{flex:none;min-height:48px;padding:0 14px;border:1px solid #4c1d95;border-radius:14px;background:#2e1065;color:#ede9fe;font-weight:800;font-size:1em;white-space:nowrap;cursor:pointer}'
        + '#spModal .spa-pop .sp-pic,#spModal .spa-pop .sp-bets,#spModal .spa-pop .sp-list,#spModal .spa-pop .sp-rounds,#spModal .spa-pop .sp-lv{animation:spa-pop .45s ease-out}'
        + '@keyframes spa-pop{from{transform:scale(.96);opacity:.5}}';

    window.SPAnim = GameTutor.create({
        name: 'SPAnim', pre: 'spa', scope: '#spModal', dir: 'spot-voice/', seen: 'spotAnimSeen',
        host: D, ready: function () { return !!(D() && S()); },
        steps: STEPS, stateAt: stateAt, view: view, enter: enter, mark: mark, rules: function () { SP.tour(); },
        cls: { go: 'sp-go', back: 'spa-back', endrow: 'spa-endrow' },
        theme: { bg: '#1e1038', line: '#8b5cf6', ink: '#ede9fe', cap: '#fff', btn: '#2e1065', btnLine: '#4c1d95', dot: '#4c1d95', done: '#8b5cf6', now: '#c4b5fd', hl: '#facc15', glow: 'rgba(250,204,21,.35)' },
        css: CSS, tryIt: { state: tryState, stages: STAGES }
    });
    window.SPAnim._build = { stateAt: stateAt };
})();
