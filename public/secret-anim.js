/* V101.465 🔢 Secret number · the step tutorial (plan "ทุกเกมมีสอนเล่นแบบ step by step"; script approved by the owner 2026-12-05, "ตามร่าง",
   docs/features/secret-tutorial.md), the second game on the shared engine public/game-tutor.js (after 🧊 count-anim.js).
   A) 7 steps on the REAL Secret number screens (secret.js paints them from this file's state through SN._demo), the teacher (Kore, Thai)
   plays vs 🤖 at level 🟩 so the board crosses out for her: 1 the 1–100 board + 🎫 · 2 the help levels 🟩 ✏️ 📏 🧠 · 3 she asks "> 50 ?",
   🤖 answers ✓ and 1–50 are crossed out, 🎫 1 · 4 the other question chips (no-number ones once) · 5 she taps a live number, wrong, the
   cell flashes ✗ and 🎫 +1 · 6 the right guess: the end screen, 🎫 used + 🏅 · 7 🤖 Practice │ 🌐 Friends. Captions EN (TH + KR on hover).
   B) ▸ Try it: a REAL random secret (every answer from the game's own question table SN._qs): ask "> 50 ?" yourself (wrong move = hint
   b2; from the 2nd miss the teacher points at the > __? chip), then ask any one question, then the app answers 2–3 more (the unit digit,
   then > the median) until 2–3 numbers are left and you tap your guess — a wrong tap = hint b4 and really costs 🎫 1; the 2nd wrong
   shows the number with Next ▸. Then "Ready!" → ▸ Play. No score, nothing saved, no game_plays row (GameLog is never called).
   Opens paused on step 1 with ▶ Start tutorial (owner rule V101.460); the first open (snAnimSeen), ❓ replays it, 📄 Rules = the
   one-page ❓ tour; a 🌐 invite link (?sn=) skips it. Voices public/secret-voice/a1…a7 · b1…b4 (the tour's t1…t5 untouched).
   window.SNAnim. */
(function () {
    'use strict';
    var D = function () { return window.SN && SN._demo; };
    var N = 67;   // the demo's secret (odd, > 50, so "> 50 ?" ✓ and "Even?" ✗ both show a cut)
    function qOf(id) { var QS = SN._qs; for (var i = 0; i < QS.length; i++) if (QS[i][0] === id) return QS[i]; return null; }
    /** a log entry answered by the game's own question table (never typed in) */
    function entry(id, a, b, n) { var Q = qOf(id); return { id: id, a: a || 0, b: b || 0, ans: !!Q[3](n, a || 0, b || 0), txt: Q[4](a || 0, b || 0) }; }
    function game(log, wrong, end) {
        var t = Date.now();
        return { id: 'demo', n: N, log: log || [], wrong: wrong || [], mine: [], end: !!end, at: t - 47000, endAt: t, newBest: !!end };
    }
    /** the numbers still possible for any state (the same rule as the game's live()) */
    function liveOf(g, extra) {
        var all = (g.log || []).concat(extra || []), out = [];
        for (var n = 1; n <= 100; n++) {
            var ok = g.wrong.indexOf(n) < 0;
            for (var i = 0; ok && i < all.length; i++) { var L = all[i], Q = qOf(L.id); if (!!Q[3](n, L.a, L.b) !== L.ans) ok = false; }
            if (ok) out.push(n);
        }
        return out;
    }
    function dup(g, id, a, b) { for (var i = 0; i < g.log.length; i++) { var L = g.log[i]; if (L.id === id && (id === 'range' ? Math.min(L.a, L.b) === Math.min(a, b) && Math.max(L.a, L.b) === Math.max(a, b) : L.a === a)) return true; } return false; }

    var STEPS = [
        { say: ['a1'], scene: 'board', cap: ['The bot keeps a secret number 1–100 · find it with the fewest 🎫', 'บอทแอบเลือกเลขไว้ 1 ตัว ตั้งแต่ 1 ถึง 100 · หาให้เจอโดยใช้ 🎫 น้อยที่สุด', '봇이 1–100 중 숫자 하나를 숨겨요 · 🎫 최소로 찾기'] },
        { say: ['a2'], scene: 'levels', cap: ['Pick a help level: 🟩 the app crosses out for you · 🧠 no help at all', 'เลือกระดับตัวช่วย: 🟩 แอปขีดเลขที่ตัดทิ้งให้ · 🧠 ไม่มีตัวช่วยเลย', '도움 단계 선택: 🟩 앱이 지워 줘요 · 🧠 도움 없음'] },
        { say: ['a3'], scene: 'ask', fx: 'sna-pop', cap: ['Ask one question a 🎫 — always a true answer · "> 50 ?" ✓ crosses out 1–50', 'ถามได้ทีละข้อ ข้อละ 🎫 1 · บอทตอบจริงเสมอ · ถาม > 50 ? ได้ ✓ เลข 1–50 ถูกขีดทิ้ง', '질문 하나에 🎫 1 — 항상 진실 · > 50 ? ✓면 1–50이 지워져요'] },
        { say: ['a4'], scene: 'chips', cap: ['More questions: Even? ÷3? Prime? Ends in __? In __–__? · the ones with no number ask once', 'ยังมีคำถามอื่น: เลขคู่? หาร 3 ลงตัว? จำนวนเฉพาะ? หลักหน่วย? ช่วงเลข? · ข้อที่ไม่มีตัวเลขถามได้ครั้งเดียว', '다른 질문: 짝수? ÷3? 소수? 끝자리? 범위? · 숫자 없는 질문은 한 번만'] },
        { say: ['a5'], scene: 'guess', fx: 'sna-pop', cap: ['Ready? Tap a number to guess · a wrong guess costs 🎫 +1', 'พร้อมแล้วแตะเลขเพื่อทายได้เลย · ทายผิดเสีย 🎫 เพิ่ม 1 ใบ', '준비되면 숫자를 탭해서 추측 · 틀리면 🎫 +1'] },
        { say: ['a6'], scene: 'end', fx: 'sna-pop', cap: ['Guess right and the game ends · fewer 🎫 = better · a best per level, Top 5 counts 🧠 only', 'ทายถูกเกมจบ · ใช้ 🎫 น้อยยิ่งเก่ง · สถิติดีสุดแยกตามระดับ ท็อป 5 นับเฉพาะ 🧠', '맞히면 끝 · 🎫 적을수록 좋아요 · 레벨별 기록, Top 5는 🧠만'] },
        { say: ['a7'], scene: 'modes', cap: ['Play with friends too: everyone has a secret number, take turns asking · a right guess = ⭐ 3', 'เล่นกับเพื่อนได้ด้วย: ทุกคนมีเลขลับของตัวเอง ผลัดกันถาม · ทายถูกได้ ⭐ 3', '친구와도: 각자 비밀 숫자, 번갈아 질문 · 맞히면 ⭐ 3'] }
    ];
    var GT50 = function () { return entry('gt', 50, 0, N); }, EVEN = function () { return entry('even', 0, 0, N); }, GT75 = function () { return entry('gt', 75, 0, N); };
    /** the state at the start of step k (made fresh, so ⏭ and ↺ always land on the same picture) */
    function stateAt(k) {
        var sc = STEPS[k].scene;
        if (sc === 'board') return { g: game(), help: 1 };
        if (sc === 'levels' || sc === 'modes') return { g: null, help: 1 };
        if (sc === 'ask') return { g: game(), help: 1, pend: null };
        if (sc === 'chips') return { g: game([GT50()]), help: 1 };
        if (sc === 'guess') return { g: game([GT50(), EVEN()]), help: 1 };
        return { g: game([GT50(), EVEN(), GT75()], [71], true), help: 1, best: 4 };   // 'end': 🎫 4, 🏅 New best
    }
    function view(st) { return D().view(st); }
    function enter(k, T) {
        var sc = STEPS[k].scene, st = T.st();
        if (sc === 'ask') {   // the teacher picks > __?, types 50, asks; 🤖 answers and 1–50 are crossed out
            T.later(900, function () { st.pend = 'gt'; T.fx(''); T.paint(); });
            T.later(1800, function () { var f = document.querySelector('#sna #sn-a'); if (f) f.value = '50'; });
            T.later(2800, function () { st.g.log.push(GT50()); st.pend = null; T.fx('sna-pop'); T.paint(); });
        }
        if (sc === 'chips') T.later(1400, function () { st.g.log.push(EVEN()); T.fx(''); T.paint(); });   // a no-number chip asked: it shows ✗ and turns off
        if (sc === 'guess') T.later(1300, function () { st.g.wrong.push(71); st.g.flash = true; st.toast = '✗ Not 71 · 🎫 +1'; T.fx(''); T.paint(); st.g.flash = false; });
    }
    function beat(f, T) {   // a voice that ended early: the step's picture complete
        var st = T.st();
        if (f === 'a3') { st.g.log = [GT50()]; st.pend = null; }
        if (f === 'a4') { if (st.g.log.length < 2) st.g.log.push(EVEN()); }
        if (f === 'a5') { if (!st.g.wrong.length) { st.g.wrong.push(71); st.toast = '✗ Not 71 · 🎫 +1'; } st.g.flash = false; }
        T.fx(''); T.paint();
    }
    function mark(T) {   // what this step is about, on the real screen
        var sc = T.scene(), st = T.st(), hl = T.hl;
        if (sc === 'board') { hl('#sn-grid'); hl('#sn-used'); }
        if (sc === 'levels') hl('[aria-label="Help"]');
        if (sc === 'ask') { if (st.g.log.length) { hl('#sn-log'); hl('#sn-grid'); } else if (st.pend) { hl('#sn-ask'); } else hl('[data-q="gt"]'); }
        if (sc === 'chips') hl('.sn-chips');
        if (sc === 'guess') { if (st.g.wrong.length) { hl('#sn-toast'); hl('#sn-used'); } else hl('#sn-grid'); }
        if (sc === 'end') { hl('#sn-best'); hl('#sn-stats'); }
        if (sc === 'modes') hl('[aria-label="Mode"]');
        if (sc === 'try') {
            var k = T.tri();
            if (k === 0) { if (T.miss() >= 2) { hl('[data-q="gt"]'); if (st.pend === 'gt') hl('#sn-ask'); } else if (st.pend) hl('#sn-ask'); else hl('.sn-chips'); }   // the 2nd miss: the teacher points at the button
            if (k === 1) hl('.sn-chips');
            if (k === 2 && !T.shown()) hl('#sn-grid');
        }
    }

    // ---- ▸ Try it: a real random secret; every answer from the game's own question table ----
    function tryState() { return { g: { id: 'try', n: 1 + Math.floor(Math.random() * 100), log: [], wrong: [], mine: [], end: false, at: Date.now() }, help: 1, pend: null }; }
    function lohi(Q) { return Q[0] === 'unit' ? [0, 9] : [1, 100]; }
    /** stage 3: the app answers 2–3 more (the unit digit, then > the median) until 2–3 numbers are left */
    function autoQs(g) {
        var list = [], FREE = ['even', 'div3', 'prime'];
        var has = function (id, a) { return g.log.concat(list).some(function (L) { return L.id === id && (L.a || 0) === (a || 0); }); };
        if (!has('unit', g.n % 10)) list.push(entry('unit', g.n % 10, 0, g.n));
        while (list.length < 3) {
            var L = liveOf(g, list); if (L.length <= 3) break;
            var a = L[Math.max(0, Math.ceil(L.length / 2) - 1)]; if (has('gt', a)) break;
            list.push(entry('gt', a, 0, g.n));
        }
        for (var i = 0; list.length < 2 && i < FREE.length; i++) {   // always at least 2 answers, never cutting below 2 live
            if (has(FREE[i], 0)) continue;
            var E = entry(FREE[i], 0, 0, g.n); if (liveOf(g, list.concat([E])).length >= 2) list.push(E);
        }
        return list;
    }
    var STAGES = [
        { say: 'b1', fx: 'sna-pop',
            cap: ['Your turn: ask "> 50 ?" — tap the > __? chip, type 50, then Ask 🎫 · no score', 'ถึงตาคุณ: ถาม > 50 ? · แตะชิป > __? ใส่ 50 แล้วกด Ask · ไม่นับคะแนน', '내 차례: > 50 ? — > __? 칩을 탭, 50 입력, Ask · 점수 없음'],
            hint: { say: 'b2', cap: ['Hint: ask "greater than 50?" — it cuts half at once · the > __? chip, then 50', 'คำใบ้: ลองถามว่ามากกว่า 50 ไหม จะตัดได้ครึ่งหนึ่งทันที · แตะชิป > __? แล้วใส่ 50', '힌트: "50보다 큰가요?" — 반이 바로 지워져요 · > __? 칩, 50'] },
            tap: function (kind, v, T) {
                var st = T.st();
                if (kind === 'pick') { if (v === 'gt') { st.pend = 'gt'; T.fx(''); T.paint(); return; } return false; }
                if (kind === 'ask') { if (st.pend === 'gt' && v && v.a === 50) { st.g.log.push(entry('gt', 50, 0, st.g.n)); st.pend = null; return true; } return false; }
                if (kind === 'cell') return false;
            } },
        { say: null, fx: 'sna-pop',
            cap: ['Nice! Now ask one more question — any kind — and watch what gets crossed out', 'เก่งมาก ถามเองอีก 1 ข้อ แบบไหนก็ได้ แล้วดูเลขที่ถูกขีดทิ้ง', '좋아요! 아무 질문이나 하나 더 — 지워지는 숫자를 보세요'],
            hint: { say: null, cap: ['Ask one question first — tap any chip above the board', 'ถามอีก 1 ข้อก่อน · แตะชิปคำถามเหนือตาราง', '먼저 질문 하나 — 보드 위의 칩을 탭'] },
            tap: function (kind, v, T) {
                var st = T.st(), g = st.g;
                if (kind === 'pick') {
                    var Q = qOf(v); if (!Q) return;
                    if (!Q[2]) { if (dup(g, v, 0, 0)) { st.toast = 'Already asked'; T.fx(''); T.paint(); return; } g.log.push(entry(v, 0, 0, g.n)); st.pend = null; return true; }
                    st.pend = v; st.toast = null; T.fx(''); T.paint(); return;
                }
                if (kind === 'ask') {
                    var P = st.pend && qOf(st.pend); if (!P) return;
                    var r = lohi(P), a = v && v.a, b = v && v.b;
                    if (!(Number.isInteger(a) && a >= r[0] && a <= r[1] && (P[2] < 2 || (Number.isInteger(b) && b >= 1 && b <= 100)))) { st.toast = 'Enter ' + r[0] + '–' + r[1]; T.fx(''); T.paint(); return; }
                    if (dup(g, st.pend, a, b)) { st.toast = 'Already asked'; T.fx(''); T.paint(); return; }
                    g.log.push(entry(st.pend, a, b, g.n)); st.pend = null; st.toast = null; return true;
                }
                if (kind === 'cell') return false;
            } },
        { say: 'b3', fx: 'sna-pop',
            cap: ['The app answered a few more for you — only 2–3 numbers are left · tap the one you believe!', 'ระบบตอบให้อีก 2–3 ข้อ จนเหลือเลขไม่กี่ตัว · แตะเลขที่คิดว่าใช่ได้เลย', '앱이 몇 개 더 답했어요 — 2–3개만 남음 · 믿는 숫자를 탭!'],
            enter: function (T) {   // the extra answers come up one by one; taps wait for them
                var st = T.st(), list = autoQs(st.g); st.busy = true; st.toast = null; st.pend = null;
                var later = function (ms, fn) { setTimeout(function () { if (window.SNAnim && SNAnim.active() && SNAnim._try() === 2 && SNAnim._st() === st) fn(); }, ms); };   // not T.later: the stage's voice clears those
                list.forEach(function (L, j) { later(600 + j * 1000, function () { st.g.log.push(L); T.paint(); }); });
                later(600 + list.length * 1000, function () { st.busy = false; T.paint(); });
            },
            hint: { say: 'b4', cap: ['No problem — that cost 🎫 1 · try one of the numbers still open', 'ไม่เป็นไร เสียตั๋ว 1 ใบ · ลองแตะตัวที่ยังเหลือ', '괜찮아요 — 🎫 1 · 남은 숫자 중에서 다시'] },
            reveal: { cap: function (T) { var n = T.st().g.n; return ['It was ' + n + '! · Next ▸', 'เฉลย: เลขลับคือ ' + n, '정답은 ' + n + ' · 다음 ▸']; },
                show: function (T) { var g = T.st().g; g.end = true; g.endAt = Date.now(); g.newBest = false; } },
            tap: function (kind, v, T) {
                var st = T.st(), g = st.g;
                if (kind !== 'cell' || st.busy) return;
                if (v === g.n) { g.end = true; g.endAt = Date.now(); g.newBest = false; return true; }
                if (g.wrong.indexOf(v) < 0) g.wrong.push(v); st.toast = '✗ Not ' + v + ' · 🎫 +1';   // really costs 🎫 1, like the game
                return false;
            } },
        { say: null, fx: 'sna-pop', end: true, cap: ['Ready! ▸ Play', 'พร้อมแล้ว! ▸ เล่นเลย', '준비 완료! ▸ 플레이'],
            enter: function (T) { var g = T.st().g; if (!g.end) { g.end = true; g.endAt = Date.now(); g.newBest = false; } } }
    ];

    var CSS = '#snModal .sna .sn-top #sn-help{display:none}'
        + '#snModal .sna:not(.sna-try) .sn-chips button,#snModal .sna:not(.sna-try) .sn-grid button,#snModal .sna:not(.sna-try) #sn-ask,#snModal .sna:not(.sna-try) .sn-row input{pointer-events:none}'
        + '#snModal .sna .sn-lvs button,#snModal .sna #sn-start,#snModal .sna #sn-again,#snModal .sna #sn-share,#snModal .sna .sn-more,#snModal .sna #sn-cross,#snModal .sna #sn-aim,#snModal .sna #sn-guess{pointer-events:none}'
        + '#snModal .sna-bar button{font-family:inherit;margin:0;box-shadow:none;cursor:pointer;width:auto}'
        + '#snModal .sna-bar>.sn-go,#snModal .sna-bar .sna-endrow{width:100%}#snModal .sna-bar .sna-endrow{display:flex;gap:8px}#snModal .sna-bar .sna-endrow .sn-go{flex:1;min-height:48px}'
        + '#snModal .sna-bar .sna-endrow .sna-back{flex:none;min-height:48px;padding:0 14px;border:1px solid #e2e8f0;border-radius:14px;background:#fff;color:#64748b;font-weight:800;font-size:1em;white-space:nowrap;cursor:pointer}'
        + '#snModal .sna-pop .sn-grid,#snModal .sna-pop .sn-big,#snModal .sna-pop .sn-chips{animation:sna-pop .45s ease-out}@keyframes sna-pop{from{transform:scale(.96);opacity:.5}}';
    window.SNAnim = GameTutor.create({
        name: 'SNAnim', pre: 'sna', scope: '#snModal', dir: 'secret-voice/', seen: 'snAnimSeen',
        host: D, ready: function () { return !!(D() && window.SN && SN._qs); },
        steps: STEPS, stateAt: stateAt, view: view, enter: enter, beat: beat, mark: mark, rules: function () { SN.tour(); },
        cls: { go: 'sn-go', back: 'sna-back', endrow: 'sna-endrow' },
        theme: { bg: '#042f2e', line: '#0d9488', ink: '#99f6e4', cap: '#fff', btn: '#134e4a', btnLine: '#115e59', dot: '#115e59', done: '#0d9488', now: '#2dd4bf', hl: '#14b8a6', glow: 'rgba(45,212,191,.35)' },
        css: CSS, tryIt: { state: tryState, stages: STAGES }
    });
})();
