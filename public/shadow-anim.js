/* V101.505 ⚫⚪ Shadow tiles · the step tutorial (plan "ทุกเกมมีสอนเล่นแบบ step by step"; owner-approved script 2026-12-08,
   docs/features/shadow-tutorial.md), on the shared engine public/game-tutor.js.
   A) 9 steps on the REAL screens (shadow.js paints them from fixed Easy fixture through BW._demo):
      Fixture rounds 1–8 (You/🤖): 8/5, 2/2, 0/4, 4/1, 3/7, 1/0, 7/6, 6/3 → W D L W L W W W → 5 : 2 (your 5 and bot 8 unused).
      a1 header/score/dots · a2 3×3 hand 0–8 (even ⚫, odd ⚪) · a3 face-down ⚪ opener · a4 select 8 → ▸ ลง → 🏆 ชนะ 1:0 (bot tile
      stays face down) · a5 📓 notebook sheet (🤖 เหลือ ⚫ 5 · ⚪ 3) · a6 winner leads R2 → ⚫ 2 tie → R3 same leader · a7 R8 4:2 → ⚫ 6
      → 5:2 end · a8 #bw-reveal opens played bot tiles in order (all at once under reduced motion; tap opens rest; #bw-share inert) ·
      a9 lobby rails (🤖 / 📱 / 🌐, Hard 🧠 + #bw-l3-note, single ▸ Play in Coach bar).
      No bot numbers ever appear before a8 (no text, captions, tooltips, ARIA, hidden HTML, or number cues).
   B) ▸ Try it (same white opener before a4, untimed, unsaved):
      1 Which tile always beats a white opener? → 8 (any other = b2, hands/score preserved; 2nd miss demonstrates 8 → 🏆 ชนะ, Next ▸) ·
      2 Open 📓 notebook to check bot colours left (#bw-next first = b4; 2nd miss opens sheet & highlights #bw-left, Next ▸) ·
      3 Close sheet, ▸ ต่อ → R2, lead black 2 → 🤝 เสมอ → R3 same leader (wrong = b6; 2nd miss shows tie & same leader, Next ▸) ·
      Done (b7) → ▸ Play / ✕ returns to lobby.
   Opens paused on step 1 with ▶ Start tutorial (owner rule V101.460); first open (bwAnimSeen) & ❓ replay it; 📄 Rules = #bw-tour.
   window.BWAnim. */
(function () {
    'use strict';
    var D = function () { return window.BW && BW._demo; };
    var ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    var FIX = [[8, 5], [2, 2], [0, 4], [4, 1], [3, 7], [1, 0], [7, 6], [6, 3]];   // W D L W L W W W → 5 : 2
    function col(n) { return n % 2 ? 'w' : 'b'; }
    function cmp(a, b) { return a > b ? 'win' : a < b ? 'lose' : 'draw'; }

    /** Build legal Shadow tiles state after applying count fixture rounds (0..8) */
    function build(count, opts) {
        opts = opts || {};
        var g = { me: ALL.slice(), bot: ALL.slice(), hist: [], sc: { me: 0, bot: 0 }, lead: 'bot', sel: null, botTile: 5, last: null, end: false, mem: false, two: false, lt: null, cover: false };
        for (var i = 0; i < count; i++) {
            var m = FIX[i][0], b = FIX[i][1], res = cmp(m, b);
            g.me.splice(g.me.indexOf(m), 1); g.bot.splice(g.bot.indexOf(b), 1);
            g.hist.push({ m: m, b: b, mc: col(m), bc: col(b), res: res, lead: g.lead, dump: false });
            if (res === 'win') g.sc.me++; else if (res === 'lose') g.sc.bot++;
            if (res !== 'draw') g.lead = res === 'win' ? 'me' : 'bot';
            g.last = (i === count - 1 && opts.keepLast) ? g.hist[g.hist.length - 1] : null;
            g.botTile = null;
        }
        if (g.sc.me >= 5 || g.sc.bot >= 5 || g.hist.length === 9) {
            g.end = true; g.last = g.hist[g.hist.length - 1]; g.botTile = null;
        } else if (!g.last && g.lead === 'bot' && count < FIX.length) {
            g.botTile = FIX[count][1];
        }
        if (opts.sel != null) g.sel = opts.sel;
        return g;
    }

    function stateAt(k) {
        if (k === 0 || k === 1 || k === 2 || k === 3) {
            return { screen: 'play', g: build(0), lvl: 1, nb: false, shown: 0, hl: '' };
        }
        if (k === 4) {
            return { screen: 'play', g: build(1, { keepLast: true }), lvl: 1, nb: false, shown: 0, hl: '' };
        }
        if (k === 5) {
            return { screen: 'play', g: build(1, { keepLast: true }), lvl: 1, nb: false, shown: 0, hl: '' };
        }
        if (k === 6) {
            return { screen: 'play', g: build(7), lvl: 1, nb: false, shown: 0, hl: '' };
        }
        if (k === 7) {
            return { screen: 'end', g: build(8), lvl: 1, nb: false, shown: GameTutor.reduced() ? 8 : 0, hl: '' };
        }
        return { screen: 'lobby', g: null, lvl: 3, nb: false, shown: 0, hl: '' };
    }

    var STEPS = [
        { say: ['a1'], scene: 'top',
            cap: ['Round and score are at the top.', 'ด้านบนมีรอบที่กำลังเล่นและคะแนนของทั้งสองฝั่ง จุดแถวถัดลงมาใช้ดูผลแต่ละรอบ', '위쪽에서 라운드와 점수를 확인하세요.'] },
        { say: ['a2'], scene: 'hand',
            cap: ['Each side has 0–8. Even ⚫, odd ⚪. Use each tile once.', 'ทั้งสองฝั่งมีไพ่เลข 0–8 คนละชุด ใช้ได้ใบละครั้ง เลขคู่สีดำ เลขคี่สีขาว', '각자 0–8을 한 번씩 써요. 짝수는 검정, 홀수는 흰색이에요.'] },
        { say: ['a3'], scene: 'opener',
            cap: ['The first tile is face down. White means an odd number.', 'คนลงก่อนวางไพ่คว่ำไว้ เห็นแค่สี ไพ่ขาวเป็นเลขคี่แต่ยังไม่รู้เลข', '먼저 낸 패는 뒤집어 두어요. 흰색은 홀수예요.'] },
        { say: ['a4'], scene: 'play',
            cap: ['Select a tile, then place it. The higher number scores.', 'แตะเลข 8 แล้วกดลง เลขที่สูงกว่าได้ 1 แต้ม', '패를 골라 내세요. 숫자가 더 큰 쪽이 점수를 얻어요.'] },
        { say: ['a5'], scene: 'nb',
            cap: ['The notebook shows past rounds and bot colours left.', 'สมุดด้านล่างบอกผลรอบที่ผ่านมาและจำนวนไพ่ดำ/ขาวที่บอทเหลือ', '기록장에서 지난 라운드와 봇에게 남은 색을 확인하세요.'] },
        { say: ['a6'], scene: 'tie',
            cap: ['The winner leads next. A tie scores nothing and keeps the same leader.', 'คนชนะได้ลงก่อนรอบถัดไป ถ้าเสมอไม่มีแต้มและคนลงก่อนยังเป็นคนเดิม', '이긴 쪽이 다음에 먼저 내요. 비기면 점수와 선공이 그대로예요.'] },
        { say: ['a7'], scene: 'win5',
            cap: ['First to 5 wins. After 9 rounds, compare the score.', 'ใครถึง 5 แต้มก่อนชนะ หรือครบ 9 รอบเทียบคะแนน', '먼저 5점을 내면 이겨요. 9라운드가 끝나면 점수를 비교해요.'] },
        { say: ['a8'], scene: 'reveal', fx: 'bwa-pop',
            cap: ['At the end, turn over the played tiles and review the rounds.', 'พอเกมจบจะเปิดเลขไพ่ที่บอทลงไปทีละใบ แตะเพื่อเปิดทั้งหมดได้', '게임이 끝나면 낸 패를 뒤집어 라운드를 돌아보세요.'] },
        { say: ['a9'], scene: 'lobby', fx: 'bwa-pop',
            cap: ['Choose a level or play with a friend. Hard hides used marks and your notebook numbers.', 'เลือกความยาก 3 ระดับ (ยากต้องจำเอง) หรือเล่น 2 คน / ห้องออนไลน์กับเพื่อน', '난이도를 고르거나 친구와 하세요. 어려움에서는 사용 표시와 내 기록 숫자가 숨겨져요.'] }
    ];

    function enter(k, T) {
        var st = T.st();
        if (k === 3) {
            T.later(750, function () { st.g.sel = 8; T.cue('pick'); T.paint(); });
            T.later(1700, function () { st.g = build(1, { keepLast: true }); T.cue('place'); T.cue('win'); T.paint(); });
        } else if (k === 4) {
            T.later(700, function () { st.nb = true; T.cue('pick'); T.paint(); });
        } else if (k === 5) {
            T.later(750, function () { st.g = build(1); T.cue('pick'); T.paint(); });
            T.later(1500, function () { st.g.sel = 2; T.cue('pick'); T.paint(); });
            T.later(2250, function () { st.g = build(2, { keepLast: true }); T.cue('place'); T.cue('draw'); T.paint(); });
            T.later(3300, function () { st.g = build(2); T.paint(); });
        } else if (k === 6) {
            T.later(1100, function () { st.g.sel = 6; T.cue('pick'); T.paint(); });
            T.later(2000, function () { st.g = build(8); st.screen = 'end'; st.shown = GameTutor.reduced() ? 8 : 0; T.cue('place'); T.cue('win'); T.paint(); });
        } else if (k === 7) {
            if (GameTutor.reduced()) { st.shown = 8; T.paint(); }
            else {
                for (var n = 1; n <= 8; n++) {
                    (function (count) {
                        T.later(count * 420, function () {
                            if (st.shown < count) { st.shown = count; T.paint(); }
                        });
                    })(n);
                }
            }
        }
    }

    function mark(T) {
        if (T.tri() >= 0) {
            if (T.st().hl) T.hl(T.st().hl);
            return;
        }
        var sc = T.scene(), st = T.st();
        if (sc === 'top') { T.hl('.bw-top'); T.hl('#bw-score'); T.hl('.bw-dots'); }
        else if (sc === 'hand') { T.hl('#bw-hand'); }
        else if (sc === 'opener') { T.hl('#bw-table'); T.hl('#bw-say'); }
        else if (sc === 'play') {
            if (st.g.last) { T.hl('#bw-res'); T.hl('#bw-score'); }
            else { T.hl('#bw-hand [data-n="8"]'); T.hl('#bw-play'); }
        }
        else if (sc === 'nb') {
            if (st.nb) { T.hl('#bw-sheet'); T.hl('#bw-left'); }
            else { T.hl('#bw-nb'); }
        }
        else if (sc === 'tie') {
            if (st.g.last) { T.hl('#bw-res'); T.hl('#bw-next'); }
            else { T.hl('#bw-table'); T.hl('#bw-say'); }
        }
        else if (sc === 'win5') {
            if (st.screen === 'end') { T.hl('#bw-final'); }
            else { T.hl('#bw-score'); T.hl('.bw-dots'); }
        }
        else if (sc === 'reveal') { T.hl('#bw-final'); T.hl('#bw-reveal'); T.hl('#bw-again'); T.hl('#bw-lvl'); }
        else if (sc === 'lobby') { T.hl('.bw-who'); T.hl('#bw-lv3'); T.hl('#bw-l3-note'); }
    }

    function view(st) { return D().view(st); }

    // ---- B · ▸ Try it (same white opener before a4; untimed, unsaved) ----------------------------------------------------------
    function tryState() {
        return { screen: 'play', g: build(0), lvl: 1, nb: false, shown: 0, hl: '' };
    }
    var STAGES = [
        { say: 'b1', fx: 'bwa-pop',
            cap: ['Which tile always beats a white opener?', 'เลือกไพ่ที่ชนะไพ่ขาวได้แน่นอนแล้วกดลง', '흰색 선공을 항상 이기는 패를 내세요.'],
            hint: { say: 'b2', cap: ['White goes up to 7. Find a higher tile.', 'ไพ่ขาวออกได้ถึงเลข 7 ลองหาไพ่ที่สูงกว่า 7', '흰 패는 최대 7이에요. 더 큰 패를 찾으세요.'] },
            reveal: { cap: ['Black 8 beats every white tile. · Next ▸', 'ไพ่ดำ 8 ชนะไพ่ขาวได้ทุกใบ · กด Next ▸', '검정 8은 모든 흰 패를 이겨요. · Next ▸'],
                show: function (T) { var st = T.st(); st.g = build(1, { keepLast: true }); st.hl = '#bw-res'; T.cue('place'); T.cue('win'); T.paint(); } },
            enter: function (T) { var st = T.st(); st.screen = 'play'; st.g = build(0); st.nb = false; st.hl = ''; },
            tap: function (kind, v, T) {
                var st = T.st();
                if (kind === 'pick' && st.g.me.indexOf(v) >= 0) { st.g.sel = v; T.cue('pick'); T.fx(''); T.paint(); return; }
                if (kind === 'play') {
                    if (st.g.sel == null) return;
                    if (st.g.sel === 8) { st.g = build(1, { keepLast: true }); T.cue('place'); T.cue('win'); return true; }
                    st.g.sel = null; T.paint(); return false;
                }
            } },
        { say: 'b3', fx: 'bwa-pop',
            cap: ["Open the notebook and check the bot's colours left.", 'เปิดสมุดด้านล่างเพื่อดูว่าบอทเหลือไพ่แต่ละสีกี่ใบ', '기록장을 열고 봇에게 남은 색을 확인하세요.'],
            hint: { say: 'b4', cap: ['Open 📓 before going on.', 'แตะแถบสมุด 📓 ใต้ปุ่มต่อก่อนนะคะ', '넘어가기 전에 📓를 열어 보세요.'] },
            reveal: { cap: ['The bot has ⚫ 5 and ⚪ 3 left. · Next ▸', 'บอทเหลือ ⚫ 5 และ ⚪ 3 · กด Next ▸', '봇에게 ⚫ 5장, ⚪ 3장이 남았어요. · Next ▸'],
                show: function (T) { var st = T.st(); st.nb = true; st.hl = '#bw-left'; T.cue('pick'); T.paint(); } },
            enter: function (T) { var st = T.st(); st.screen = 'play'; if (!st.g.hist.length) st.g = build(1, { keepLast: true }); st.nb = false; st.hl = ''; },
            tap: function (kind, v, T) {
                var st = T.st();
                if (kind === 'nb') { st.nb = true; st.hl = '#bw-left'; T.cue('pick'); return true; }
                if (kind === 'next') return false;
            } },
        { say: 'b5', fx: 'bwa-pop',
            cap: ['Go to round 2 and lead with black 2.', 'ปิดสมุด กด ▸ ต่อ แล้วลงไพ่ดำเลข 2 ในรอบสอง', '2라운드로 넘어가 검정 2를 먼저 내세요.'],
            hint: { say: 'b6', cap: ['Select black 2 and place it.', 'มองหาไพ่ดำเลข 2 ในมือแล้วกดลงอีกครั้งนะคะ', '검정 2를 골라 내세요.'] },
            reveal: { cap: ['Black 2 ties here. The same side leads again. · Next ▸', 'ไพ่ดำ 2 เสมอ คะแนนและคนลงก่อนจึงเหมือนเดิม · กด Next ▸', '이 예에서 검정 2는 비겨요. 같은 쪽이 다시 먼저 내요. · Next ▸'],
                show: function (T) { var st = T.st(); st.nb = false; st.g = build(2, { keepLast: true }); st.hl = '#bw-res'; T.cue('place'); T.cue('draw'); T.paint(); } },
            enter: function (T) { var st = T.st(); st.screen = 'play'; if (!st.g.hist.length) st.g = build(1, { keepLast: true }); st.nb = true; st.hl = '#bw-left'; },
            tap: function (kind, v, T) {
                var st = T.st();
                if (kind === 'nb') { st.nb = !st.nb; st.hl = ''; T.cue('pick'); T.fx(''); T.paint(); return; }
                if (kind === 'next' && st.g.last) { st.nb = false; st.g = build(1); st.hl = ''; T.cue('pick'); T.fx(''); T.paint(); return; }
                if (kind === 'pick' && !st.g.last && st.g.me.indexOf(v) >= 0) { st.g.sel = v; st.hl = ''; T.cue('pick'); T.fx(''); T.paint(); return; }
                if (kind === 'play' && !st.g.last) {
                    if (st.g.sel == null) return;
                    if (st.g.sel === 2) { st.g = build(2, { keepLast: true }); st.hl = ''; T.cue('place'); T.cue('draw'); return true; }
                    st.g.sel = null; T.paint(); return false;
                }
            } },
        { say: 'b7', fx: 'bwa-pop', end: true,
            enter: function (T) {
                var st = T.st();
                st.nb = false;
                T.later(1500, function () { if (st.g && st.g.hist.length === 2 && st.g.last) { st.g = build(2); T.paint(); } });
            },
            cap: ['Ready! ▸ Play returns to the lobby.', 'พร้อมเล่นจริงแล้วค่ะ · กด ▸ Play กลับหน้าล็อบบี้', '준비됐어요! ▸ Play로 로비로 돌아가요.'] }
    ];

    var M = '#bwModal .bwa';
    var CSS = M + ' #bw-help{display:none}'
        + M + ':not(.bwa-try) #bw-hand button,' + M + ':not(.bwa-try) #bw-play,' + M + ':not(.bwa-try) #bw-next,' + M + ':not(.bwa-try) #bw-nb,' + M + ' #bw-again,' + M + ' #bw-share,' + M + ' #bw-lvl,' + M + ' .bw-who button,' + M + ' .bw-lvs button{pointer-events:none}'
        + M + ' .bw-sheet{position:static;max-width:none;max-height:190px;overflow:auto;border-radius:14px;padding:10px 12px;margin:0;box-shadow:none;border:1px solid #4c1d95}'
        + '#bwModal .bwa-bar button{font-family:inherit;margin:0;box-shadow:none;cursor:pointer;width:auto;min-height:0}'
        + '#bwModal .bwa-bar>.bw-go,#bwModal .bwa-bar .bwa-endrow{width:100%}#bwModal .bwa-bar .bwa-endrow{display:flex;gap:8px}#bwModal .bwa-bar .bwa-endrow .bw-go{flex:1;min-height:48px}'
        + '#bwModal .bwa-bar .bwa-endrow .bwa-back{flex:none;min-height:48px;padding:0 14px;border:1px solid #4c1d95;border-radius:14px;background:#25224a;color:#e9d5ff;font-weight:800;font-size:1em;white-space:nowrap;cursor:pointer}'
        + '#bwModal .bwa-pop .bw-table,#bwModal .bwa-pop .bw-cards,#bwModal .bwa-pop .bw-lvs,#bwModal .bwa-pop .bw-who{animation:bwa-pop .45s ease-out}'
        + '@keyframes bwa-pop{from{transform:scale(.96);opacity:.5}}';

    window.BWAnim = GameTutor.create({
        name: 'BWAnim', pre: 'bwa', scope: '#bwModal', dir: 'shadow-voice/', seen: 'bwAnimSeen',
        host: D, ready: function () { return !!D(); },
        steps: STEPS, stateAt: stateAt, view: view, enter: enter, mark: mark, rules: function () { BW.tour(); },
        cls: { go: 'bw-go', back: 'bwa-back', endrow: 'bwa-endrow' },
        theme: { bg: '#1b1738', line: '#7c3aed', ink: '#e9d5ff', cap: '#fff', btn: '#25224a', btnLine: '#4c1d95', dot: '#4c1d95', done: '#7c3aed', now: '#c4b5fd', hl: '#facc15', glow: 'rgba(250,204,21,.35)' },
        css: CSS, tryIt: { state: tryState, stages: STAGES }
    });
    // Allow tapping #bw-reveal in a8 to open all remaining played tiles immediately
    var origSet = window.BW && BW._demo ? BW._demo.set : null;
    window.BWAnim._showAll = function () {
        if (!window.BWAnim.active()) return;
        var st = window.BWAnim._st();
        if (st && st.screen === 'end' && st.g && st.shown < st.g.hist.length) { st.shown = st.g.hist.length; D().render(); }
    };
    window.BWAnim._build = build;
})();
