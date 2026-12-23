/* V101.495 ⛵ Tide Vault · the step tutorial (plan "ทุกเกมมีสอนเล่นแบบ step by step"; script approved by the owner 2026-12-08,
   docs/features/tide-tutorial.md), on the shared engine public/game-tutor.js — the same build as ◈ mosaic-anim.js.
   A) 9 steps on the REAL Tide Vault screen (tide.js paints it from this file's state through TV._demo), each with a glowing outline
   on the place it explains: 1 the header + ⏱ · 2 the chambers + Chamber 1's split + the floor · 3 the 🌊 bar + the Tide Bag · 4 the
   seats (⏳ → ✅ one by one, the picks never shown) · 5 the teacher taps 🤿 Push → Surge +2 · 🌊 3 · 6 Fox ⚓ alone: +8 with the
   floor + 🐚 · 7 the teacher taps 🫧 Vent: +4 halved to +2 · 🌊 8 · 8 the teacher taps ⚓ Anchor at 🌊 8: +16, then 🌊 11 FLOODED!
   Owl −10 · Cat −10 · 9 the Dive log, then the end picture (You 38 · Fox 38 — I win on fewer floods).
   The demo dive is the real engine: TideRules.create(…, seed 1004) draws +1, +2, +3, +4, +3; dives 2–4 for the end picture are
   Medium picks for every seat from TideRules.rng(12) — never the game's own random. The game's g / ui are never touched (a new game
   after ✕ / ▸ Play starts clean). No clock runs. Captions EN (TH + KR on hover). One voice a step: public/tide-voice/a1…a9.mp3.
   B) ▸ Try it (nothing counted, nothing saved, no game_plays row), the same dive: 1 Depth 2 · 🌊 1 → 🤿 (⚓ / 🫧 = hint b3) ·
   2 Depth 4 · 🌊 6 → 🫧 (🤿 / ⚓ = hint b5) · 3 Depth 5 · 🌊 8 → ⚓ (🤿 = hint b7); the 2nd miss shows the answer + Next ▸; after a
   right pick the reveal's own ▸ Next moves on. Then "Ready!" → ▸ Play. Voices b1…b7.
   Opens paused on step 1 with ▶ Start tutorial (owner rule V101.460); the first open (tvAnimSeen) and ❓ (outside a game) replay it;
   📄 Rules = the game's one-page rules page. window.TVAnim. */
(function () {
    'use strict';
    var D = function () { return window.TV && TV._demo; };
    var R = function () { return window.TideRules; };
    var NAMES = ['You', 'Fox', 'Owl', 'Cat'], SEED = 1004, ENDSEED = 12;
    // the demo dive (Dive 1), a row per step Depth 2 → 5; '-' = already out
    var DIVE = [['push', 'push', 'push', 'push'], ['push', 'anchor', 'push', 'push'], ['vent', '-', 'push', 'push'], ['anchor', '-', 'push', 'push']];

    // ---- the demo state: fixed, the same picture on every ⏭ / ↺ ---------------------------------------------------------------
    function base() {
        var g = R().create(NAMES.map(function (n, i) { return { id: i ? 'b' + i : 'me', name: n, bot: i > 0, level: 2 }; }), SEED);
        return { g: g, ui: { id: 'demo', phase: 'choose', panel: '', rec: true, t: 0, ending: false, clk: 15, glow: false } };
    }
    function sync(st) { st.ui.phase = st.g.phase === 'over' ? 'end' : st.g.phase; }
    function row(st) { return DIVE[st.g.depth - 1]; }   // the moves of the step being chosen (Depth = g.depth + 1)
    function lockBots(st, n) { var g = st.g, m = row(st), k = 0; [1, 2, 3].forEach(function (s) { if (g.state[s] === 'in' && !g.pick[s] && k < (n == null ? 3 : n)) { R().pick(g, s, m[s]); k++; } }); }
    function mine(st, k) { var g = st.g; if (g.phase === 'choose' && !g.pick[0]) R().pick(g, 0, k || row(st)[0]); }
    function settle(st) { if (st.g.phase !== 'choose') return; lockBots(st); mine(st); R().settle(st.g); sync(st); }
    function on(st) { if (st.g.phase === 'reveal') { R().next(st.g); sync(st); } }
    function toEnd(st) {
        var g = st.g; if (g.phase === 'over') return;
        var r = R().rng(ENDSEED);
        if (g.d === 1 && g.phase === 'reveal') R().next(g);
        while (g.phase !== 'over') {
            if (g.phase === 'choose') { g.players.forEach(function (p, s) { var k = R().botPick(R().view(g, s), 2, r); if (k) R().pick(g, s, k); }); R().settle(g); }
            R().next(g);
        }
        st.ui.panel = ''; sync(st);
    }
    var STEPS = [
        { say: ['a1'], scene: 'head', fx: 'tida-pop', cap: ['4 dives · 6 chambers each · every step: choose in secret within 15 s · ⏱ the time left', 'ดำน้ำ 4 รอบ · รอบละ 6 ห้อง · ทุกขั้นเลือกแบบลับใน 15 วินาที · ⏱ เวลาที่เหลือ', '4번 잠수 · 각 6개의 방 · 매 단계 15초 안에 비밀 선택 · ⏱ 남은 시간'] },
        { say: ['a2'], scene: 'cave', fx: 'tida-pop', cap: ['Every chamber’s pearls show from the start · Chamber 1: everyone splits it · the rest drops to the floor', 'ไข่มุกทุกห้องเห็นตั้งแต่ต้น · ห้อง 1 ทุกคนแบ่งเท่ากัน · เศษตกอยู่บนพื้นถ้ำ', '방마다 진주가 처음부터 보여요 · 1번 방은 모두 나눠요 · 나머지는 바닥에'] },
        { say: ['a3'], scene: 'tide', fx: 'tida-pop', cap: ['🌊 The Tide · each step draws 1 token from the public bag: +1 to +4, 🌀 repeats the last · 10 = flooded', 'ระดับน้ำ · ทุกขั้นจับ 1 เหรียญจากถุงที่ทุกคนเห็น: +1 ถึง +4, 🌀 ซ้ำค่าก่อนหน้า · ถึง 10 = ถ้ำท่วม', '조류 · 매 단계 공개 주머니에서 1개: +1~+4, 🌀 직전 반복 · 10 = 잠김'] },
        { say: ['a4'], scene: 'seats', fx: 'tida-pop', cap: ['The 4 players: 🏦 banked is safe · 🎒 the pouch is not yet · ✅ = chosen, but nobody sees what', 'ผู้เล่น 4 คน · 🏦 ในคลังปลอดภัย · 🎒 ในถุงยังไม่ปลอดภัย · ✅ = เลือกแล้ว แต่ไม่มีใครเห็นว่าเลือกอะไร', '플레이어 4명 · 🏦 보관은 안전 · 🎒 주머니는 아직 · ✅ = 선택함, 무엇인지는 비밀'] },
        { say: ['a5'], scene: 'push', cap: ['🤿 Push = into the next chamber to split its pearls · the Tide is low: safe to go on', '🤿 ดำต่อ = เข้าห้องถัดไปแบ่งไข่มุก · น้ำยังต่ำ ดำต่อได้ปลอดภัย', '🤿 계속 잠수 = 다음 방의 진주를 나눠요 · 조류가 낮아 안전'] },
        { say: ['a6'], scene: 'anchor', fx: 'tida-pop', cap: ['⚓ Anchor = leave before the Tide: the pouch is banked, the floor is split · alone = 🐚 +3', '⚓ ทอดสมอ = ออกก่อนน้ำขึ้น · ไข่มุกในถุงเข้าคลัง แบ่งไข่มุกบนพื้น · ออกคนเดียวได้ 🐚 +3', '⚓ 닻 = 조류 전에 나가기 · 주머니 보관, 바닥 나눔 · 혼자면 🐚 +3'] },
        { say: ['a7'], scene: 'vent', cap: ['🫧 Vent (once a game): stay in, +2 pearls, and this step’s surge is halved for everyone inside', '🫧 ระบายฟอง (ครั้งเดียวต่อเกม): อยู่ต่อ +2 ไข่มุก และน้ำขั้นนี้ขึ้นครึ่งเดียวสำหรับทุกคนในถ้ำ', '🫧 배출(게임당 1회): 머물며 +2, 이번 조류는 안의 모두에게 절반'] },
        { say: ['a8'], scene: 'flood', cap: ['🌊 8: most tokens left make 10 → ⚓ · still inside at the flood = the pouch is lost · the bank stays', 'น้ำ 8: เหรียญที่เหลือส่วนใหญ่ทำให้ถึง 10 → ทอดสมอ · อยู่ในถ้ำตอนท่วม = เสียถุง · คลังไม่หาย', '🌊 8: 남은 토큰 대부분이 10 → ⚓ · 잠길 때 안에 있으면 주머니 잃음 · 보관은 그대로'] },
        { say: ['a9'], scene: 'end', cap: ['After 4 dives the most 🏦 wins · equal → fewer 💥 floods wins · still equal → a shared place', 'จบ 4 รอบ ไข่มุกในคลังมากสุดชนะ · เท่ากัน → โดนท่วมน้อยกว่าชนะ · ยังเท่า → อันดับร่วม', '4번 후 🏦 최다 승리 · 같으면 💥 적은 쪽 · 또 같으면 공동 순위'] }
    ];
    /** the state at the start of step k (made fresh, so ⏭ and ↺ always land on the same picture) */
    function stateAt(k) {
        var st = base();
        if (k >= 4) lockBots(st);                        // step 5: the bots have chosen (step 4 shows them lock)
        if (k >= 5) { settle(st); on(st); lockBots(st); mine(st); }   // step 6: Depth 3 chosen — Fox ⚓, the rest 🤿
        if (k >= 6) { settle(st); on(st); lockBots(st); }             // step 7: Depth 4, Owl + Cat chosen
        if (k >= 7) { settle(st); on(st); lockBots(st); }             // step 8: Depth 5, 🌊 8
        if (k >= 8) { settle(st); on(st); st.ui.panel = 'log'; }      // step 9: Dive 2 starts, the Dive log open
        return st;
    }
    function view(st) { return D().view(st); }
    function enter(k, T) {
        var sc = STEPS[k].scene, st = T.st(), ui = st.ui;
        if (sc === 'head') for (var t = 1; t <= 6; t++) T.later(t * 1000, function () { if (ui.clk > 9) { ui.clk--; T.paint(); } });
        if (sc === 'seats') [1, 2, 3].forEach(function (s, j) { T.later(900 + j * 900, function () { lockBots(st, 1); T.cue('lock'); T.paint(); }); });
        if (sc === 'push' || sc === 'vent' || sc === 'flood') {
            T.later(1500, function () { if (st.g.phase === 'choose' && !st.g.pick[0]) { mine(st); T.cue('lock'); T.paint(); } });
            T.later(3300, function () { if (st.g.phase === 'choose') { settle(st); T.cue(st.g.last.flooded ? 'flood' : 'reveal'); T.fx('tida-pop'); T.paint(); } });
        }
        if (sc === 'anchor') T.later(1200, function () { if (st.g.phase === 'choose') { settle(st); T.cue('reveal'); T.fx('tida-pop'); T.paint(); } });
        if (sc === 'end') T.later(4800, function () { if (ui.phase !== 'end') { toEnd(st); T.cue('win'); T.fx('tida-pop'); T.paint(); } });
    }
    function beat(f, T) {   // a voice that ended early: the step's picture complete
        var st = T.st();
        if (f === 'a4') lockBots(st);
        if (f === 'a5' || f === 'a6' || f === 'a7' || f === 'a8') settle(st);
        if (f === 'a9') toEnd(st);
        T.fx(''); T.paint();
    }
    function mark(T) {   // what this step is about, on the real screen
        var sc = T.scene(), st = T.st(), g = st.g, ui = st.ui, hl = T.hl, rv = ui.phase === 'reveal';
        if (sc === 'head') { hl('.tv-head'); hl('#tv-tm'); }
        if (sc === 'cave') { hl('#tv-ch'); hl('#tv-start'); hl('#tv-floorv'); }
        if (sc === 'tide') { hl('#tv-tide'); hl('#tv-bag'); }
        if (sc === 'seats') hl('#tv-seats');
        if (sc === 'push') hl(rv ? '#tv-rv' : '#tv-push');
        if (sc === 'anchor') { if (rv) { hl('#tv-ranchor'); hl('#tv-seat1'); } else hl('#tv-seats'); }
        if (sc === 'vent') { if (rv) { hl('#tv-rvent'); hl('#tv-rsurge'); hl('#tv-seat0'); } else hl('#tv-vent'); }
        if (sc === 'flood') { if (rv) { hl('#tv-ranchor'); hl('#tv-rflood'); } else hl('#tv-anchor'); }
        if (sc === 'end') { if (ui.phase === 'end') { hl('#tv-final'); hl('#tv-places'); } else hl('#tv-log'); }
        if (sc === 'try') {
            var k = T.tri(), nx = document.querySelector('#tvModal #tida #tv-next');
            if (rv) { hl('#tv-rv'); if (nx && !T.shown() && !STAGES[k].end) hl('#tv-next'); }
            else { hl('.tv-picks'); if (ui.glow) hl('#tv-anchor'); }
            if (nx && (T.shown() || STAGES[k].end)) nx.style.display = 'none';   // the Coach's Next ▸ / ▸ Play lead on from here
            // V101.533: since the Thai subtitle (V101.521) the sticky Coach bar is taller — on a 320 px phone it sat on top of the
            // reveal's Next ▸. Scroll the screen just enough that what is lit stays above the bar (no move when it already fits).
            if (rv) lift(nx && nx.style.display !== 'none' ? nx : document.querySelector('#tvModal #tida #tv-rv'));
        }
    }
    function lift(e) {
        var bar = document.querySelector('#tvModal #tida-bar'); if (!e || !bar) return;
        var sc = e.parentElement; while (sc && !(sc.scrollHeight > sc.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
        var d = e.getBoundingClientRect().bottom - bar.getBoundingClientRect().top + 8;
        if (sc && d > 0) sc.scrollTop += d;
    }

    // ---- ▸ Try it: the player's own taps on the real screen — real TideRules moves, nothing counted or saved --------------------
    function tryState() { var st = base(); lockBots(st); return st; }
    /** a stage's pick: right → the step settles and its reveal shows (its ▸ Next moves on); wrong → false (nothing picked) */
    function choose(right) {
        return function (kind, v, T) {
            var st = T.st(), g = st.g;
            if (kind === 'next') return g.phase === 'reveal' ? true : undefined;
            if (kind !== 'pick' || g.phase !== 'choose' || g.pick[0]) return;
            if (v !== right) return false;
            mine(st, v); settle(st); T.cue(g.last.flooded ? 'flood' : 'reveal'); T.fx('tida-pop'); T.paint();
        };
    }
    /** the next stage starts at its Depth: what is left of the previous step is played as in the demo dive */
    function upTo(st, depth) { var g = st.g; while (g.depth < depth) { if (g.phase === 'choose') settle(st); else on(st); } if (g.phase === 'reveal' && g.depth === depth && !g.last.diveOver) on(st); lockBots(st); st.ui.glow = false; }
    var STAGES = [
        { say: 'b1', fx: 'tida-pop',
            cap: ['Your turn · 🌊 1 — pick the move that gets more pearls · nothing is scored or saved', 'ถึงตาคุณ · น้ำยังต่ำ เลือกทางที่ได้ไข่มุกเพิ่ม · ไม่นับคะแนน ไม่บันทึก', '내 차례 · 🌊 1 — 진주를 더 얻는 선택 · 점수 없음'],
            hint: { say: 'b3', cap: ['✗ No rush — no token left can make the Tide 10 (+4 → 🌊 5)', '✗ ยังไม่ต้องรีบ · ยังไม่มีเหรียญไหนทำให้น้ำถึงสิบ (+4 → 🌊 5)', '✗ 서두르지 마요 — 남은 어떤 토큰도 조류 10을 못 만들어요'] },
            reveal: { cap: ['The answer: 🤿 Push — the biggest token +4 makes only 🌊 5 · Next ▸', 'เฉลย: 🤿 ดำต่อ · เหรียญใหญ่สุด +4 น้ำแค่ 5 · กด Next ▸', '정답: 🤿 계속 잠수 — 최대 +4여도 🌊 5 · Next ▸'],
                show: function (T) { var st = T.st(); if (st.g.phase === 'choose') { mine(st, 'push'); settle(st); } T.paint(); } },
            tap: choose('push') },
        { say: 'b2', fx: 'tida-pop',
            cap: ['🌊 6 — pick the move that stays in, safe for sure', 'น้ำหกแล้ว · เลือกทางที่อยู่ต่อได้แบบปลอดภัยแน่นอน', '🌊 6 — 확실히 안전하게 머무는 선택'],
            hint: { say: 'b5', cap: ['✗ Not that one — a +4 would make the Tide exactly 10', '✗ ยังไม่ใช่ · ถ้าจับได้ +4 น้ำจะถึงสิบพอดี', '✗ 아니에요 — +4가 나오면 조류가 딱 10'] },
            reveal: { cap: ['The answer: 🫧 Vent — halved, the most is +2 → 🌊 8 · Next ▸', 'เฉลย: 🫧 ระบายฟอง · ลดครึ่ง มากสุด +2 → 🌊 8 · กด Next ▸', '정답: 🫧 배출 — 절반, 최대 +2 → 🌊 8 · Next ▸'],
                show: function (T) { var st = T.st(); if (st.g.phase === 'choose') { mine(st, 'vent'); settle(st); } T.paint(); } },
            enter: function (T) { upTo(T.st(), 3); },
            tap: choose('vent') },
        { say: 'b4', fx: 'tida-pop',
            cap: ['🌊 8 · 🫧 used — keep the 🎒 12 pearls in your pouch', 'น้ำแปด · ใช้ระบายฟองแล้ว · รักษาไข่มุก 12 เม็ดในถุงไว้', '🌊 8 · 🫧 사용함 — 주머니의 진주 12개를 지켜요'],
            hint: { say: 'b7', cap: ['✗ Not that one — 3 of the 4 tokens left make the Tide 10', '✗ ยังไม่ใช่ · เหรียญที่เหลือ 3 ใน 4 ทำให้น้ำถึงสิบ', '✗ 아니에요 — 남은 4개 중 3개가 조류 10'] },
            reveal: { cap: ['The answer: ⚓ Anchor — bank the pouch before the flood · Next ▸', 'เฉลย: ⚓ ทอดสมอ · เก็บถุงเข้าคลังก่อนน้ำท่วม · กด Next ▸', '정답: ⚓ 닻 — 잠기기 전에 주머니 보관 · Next ▸'],
                show: function (T) { T.st().ui.glow = true; T.paint(); } },
            enter: function (T) { upTo(T.st(), 4); },
            tap: choose('anchor') },
        { say: 'b6', fx: 'tida-pop', end: true, cap: ['Ready! ▸ Play = a real game', 'พร้อมแล้ว! กด ▸ Play เพื่อเล่นจริงได้เลย', '준비 완료! ▸ Play = 실전 게임'],
            enter: function (T) { var st = T.st(); if (st.g.phase === 'choose') { mine(st, 'anchor'); settle(st); } st.ui.glow = false; } }
    ];

    var CSS = '#tvModal .tida #tv-help{display:none}'
        + '#tvModal .tida:not(.tida-try) .tv-picks button,#tvModal .tida:not(.tida-try) #tv-next{pointer-events:none}'
        + '#tvModal .tida .tv-tabs button,#tvModal .tida #tv-back{pointer-events:none}'
        + '#tvModal .tida-bar button{font-family:inherit;margin:0;box-shadow:none;cursor:pointer;width:auto;min-height:0}'
        + '#tvModal .tida-bar>.tv-btn,#tvModal .tida-bar .tida-endrow{width:100%}#tvModal .tida-bar .tida-endrow{display:flex;gap:8px}#tvModal .tida-bar .tida-endrow .tv-btn{flex:1;min-height:48px}'
        + '#tvModal .tida-bar .tida-endrow .tida-back{flex:none;min-height:48px;padding:0 14px;border:1px solid #1f4a6b;border-radius:14px;background:#12304a;color:#bae6fd;font-weight:800;font-size:1em;white-space:nowrap;cursor:pointer}'
        + '#tvModal .tida-pop .tv-seats,#tvModal .tida-pop .tv-rv,#tvModal .tida-pop .tv-picks,#tvModal .tida-pop .tv-ch,#tvModal .tida-pop .tv-bag,#tvModal .tida-pop .tv-res,#tvModal .tida-pop #tv-plog{animation:tida-pop .45s ease-out}@keyframes tida-pop{from{transform:scale(.96);opacity:.5}}';
    window.TVAnim = GameTutor.create({
        name: 'TVAnim', pre: 'tida', scope: '#tvModal', dir: 'tide-voice/', seen: 'tvAnimSeen',
        host: D, ready: function () { return !!(D() && window.TideRules); },
        steps: STEPS, stateAt: stateAt, view: view, enter: enter, beat: beat, mark: mark, rules: function () { TV._demo.rules(); },
        cls: { go: 'tv-btn', back: 'tida-back', endrow: 'tida-endrow' },
        theme: { bg: '#0b1d2a', line: '#0e7490', ink: '#bae6fd', cap: '#fff', btn: '#12304a', btnLine: '#1f4a6b', dot: '#1f4a6b', done: '#0e7490', now: '#38bdf8', hl: '#facc15', glow: 'rgba(250,204,21,.35)' },
        css: CSS, tryIt: { state: tryState, stages: STAGES }
    });
})();
