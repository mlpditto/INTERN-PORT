/* V101.474 📈 Signal Market · the step tutorial (plan "ทุกเกมมีสอนเล่นแบบ step by step"; script + voices approved by the owner
   2026-12-06, docs/features/signal-tutorial.md) on the shared engine public/game-tutor.js (as 🔢 secret-anim.js / 🧊 count-anim.js).
   A) 8 steps on the REAL Signal Market screens (signal.js paints them from this file's state through SG._demo): the teacher (Kore)
   plays a scripted short night with 🤖 Fox · Owl · Cat — the demo night LOCKS two rules so the picture reads at a glance:
   ⚡ Energy = 🫣 Shy and 💊 Health = 📣 Crowd (the other five draw history rules too, so round 1 closes flat as the real game does).
   1 the 7 cards + 500 🪙 (a1) · 2 the teacher taps + and buys ⚡ ×3 (a2) · 3 a round close — every price moves at once, ⚡ up
   💊 down (a3) · 4 the round-3 hint sheet with ▢▢▢ (a4) · 5 🔍 Peek on ⚡ + the public "🔍 used" badge (a5) · 6 she sells ⚡ at a
   profit and the wealth strip moves (a6) · 7 ⏸ Pause — clock, bots and prices all stand still (a7) · 8 the end: podium + the 7
   rules revealed on the graphs (a8) · the last step holds ▸ Play and ▸ Try it. Captions EN (TH + KR on hover).
   B) ▸ Try it (no score, nothing saved, no game_plays row — signal.js log() returns null while the demo is set): 3 beats on a
   fresh locked night — buy ≥ 1 share before the round closes (idle = voice b1; the 2nd miss points at the + button) · use the
   revealed hint (⚡ = 🫣 Shy; idle or the wrong stock = b2) · tap 🔍 Peek (idle = b3; the 2nd miss the teacher peeks ⚡ for you
   with Next ▸) · then "Ready!" → ▸ Play. A beat with no clock ticks a 14 s timer instead — a time-out counts as a miss.
   Opens PAUSED on step 1 with ▶ Start tutorial (owner rule V101.460); the first open (sgAnimSeen, gated by the kit's open()),
   ❓ replays it, 📄 Rules = the one-page ❓ tour (voices t1…t7 untouched). Voices public/signal-voice/a1…a8 · b1…b3 (owner ✓,
   recorded with the โหมดอัดเสียงครู skill — never regenerate). window.SGAnim.
   V101.472 (owner 2026-12-06): the first open adds .sga-first — a dark sheet dims the board and ▶ Start tutorial pulses
   (reduced motion = a still glow; gone on ▶ / ✕ / ▸ and on every later open) — and the game's own ⬅ Games / ↻ Play again row
   hides while the tutorial paints (step 8 only keeps the Coach's ▸ Play · ▸ Try it).
   V101.474 (owner picked mockups theme-a/theme-a2 — "แยกสามสถานะชัดสุด"): the tutorial wears its own theme — the demo fades the
   board amber-framed with a 🎓 Tutorial tag (the highlighted piece keeps full colour), ▸ Try it goes full-colour in a green frame
   with "✋ Try it · not scored", a real night keeps the plain theme. Signal-scoped CSS below; the engine's new 🔈 Listen button
   (a refused voice line) slots into the lean bar after the dots. */
(function () {
    'use strict';
    if (!window.GameTutor) return;
    var D = function () { return window.SG && SG._demo; }, R = function () { return window.SignalRules; };
    var PS = [{ id: 'me', name: 'You' }, { id: 'bot1', name: 'Fox', px: '1320211', bot: true, level: 2 },
        { id: 'bot2', name: 'Owl', px: '0102031', bot: true, level: 2 }, { id: 'bot3', name: 'Cat', px: '3211102', bot: true, level: 2 }];
    // the locked demo deal (pool indexes): ⚡ 🫣 Shy · 💻 🤝 Loyal · 💊 📣 Crowd · 🛒 🥇 Leader · 🍜 🤫 Quiet · ✈️ ☯️ Balance · 🎬 🔥 Hot
    // — every one a history rule, so close 1 is flat exactly as the real game's rule 8 says
    var DEAL = [0, 7, 1, 9, 11, 18, 19];
    /** a night dealt as written (deterministic): the deal is forced, the hint-word order redrawn for the forced sentences */
    function night(seed) {
        var g = R().create(PS, 12, seed);
        g.deal = DEAL.slice(); g.partner = DEAL.map(function () { return -1; });
        var r = R().rng(42);
        g.order = DEAL.map(function (x, s) {
            var idx = R().sentence(g, s).split(' ').map(function (w, i) { return i; }), out = [];
            while (idx.length) out.push(idx.splice(Math.floor(r() * idx.length), 1)[0]);
            return out;
        });
        g.know = g.players.map(function () { return -1; });
        return g;
    }
    function ui0(left) { return { id: 'demo', phase: 'trade', paused: false, sheet: false, rec: true, left: left || 18, sec: 25, plan: [], tickMs: 1000 }; }
    // the scripted rounds (all through the real engine): r1 the teacher buys ⚡ ×3, the bots trade; r2 Fox dumps 💊, 🛒 is bought —
    // so close 3 reads round 2 (rule 8): ⚡ nobody bought → +15 (up) · 💊 sells > buys → −10 (down)
    function trades1(g) { R().trade(g, 0, 0, 1); R().trade(g, 0, 0, 1); R().trade(g, 0, 0, 1); R().trade(g, 1, 2, 2); R().trade(g, 2, 6, 1); R().trade(g, 3, 4, 1); }
    function trades2(g) { R().trade(g, 1, 2, -2); R().trade(g, 2, 3, 2); R().trade(g, 3, 3, 1); }
    /** the state at the start of step k (rebuilt from the top, so ⏭ and ↺ always land on the same picture) */
    function stateAt(k) {
        var st = { g: night(7), ui: ui0() };
        var G = st.g;
        if (k >= 2) { trades1(G); R().close(G); trades2(G); R().close(G); }
        if (k === 2) { st.ui.out = R().close(G); st.ui.phase = 'close'; return st; }   // the close of round 3: ⚡ ▲ · 💊 ▼
        if (k >= 3) R().close(G);
        if (k === 3) { st.ui.phase = 'read'; st.ui.sheet = true; return st; }           // V101.472: the read break opens the sheet — the next piece
        if (k >= 5) { R().peek(G, 0, 0); }                                              // step 5 peeks ⚡ by timer; later steps keep it
        if (k >= 6) { if (G.hold[0][0] > 0) R().trade(G, 0, 0, -G.hold[0][0]); }        // step 6 sells by timer; later steps keep it
        if (k === 6) st.ui.paused = true;                                               // ⏸
        if (k >= 7) { while (!G.over) R().close(G); st.ui.phase = 'end'; }              // the night runs out: podium + the reveal
        if (k === 4 || k === 5) st.ui.left = 20;
        return st;
    }
    var STEPS = [
        { say: ['a1'], scene: 'board', fx: 'sga-pop', cap: ['A market of 7 stocks · you start with 500 🪙 · richest at the end of the game wins',
            'ตลาดนี้มีหุ้นเจ็ดตัวนะคะ เราเริ่มด้วยเหรียญห้าร้อย จบเกมใครรวยที่สุดชนะค่ะ', '주식 7개 · 500 🪙로 시작 · 게임이 끝날 때 가장 부자가 승리'] },
        { say: ['a2'], scene: 'buy', cap: ['Tap + to buy any stock · cash goes down, your shares show on the card',
            'อยากได้หุ้นไหนก็กดบวกซื้อได้เลยนะคะ เงินสดจะลดลง และจำนวนหุ้นขึ้นมาบนการ์ดค่ะ', '+ 를 눌러 매수 · 현금이 줄고 보유 주식이 카드에 표시'] },
        { say: ['a3'], scene: 'close', fx: 'sga-pop', cap: ['At the close every price moves at once — each stock follows its own hidden rule · read, then ▶ Next round',
            'พอหมดรอบ ราคาทุกตัวขยับพร้อมกันค่ะ ไม่มีการสุ่มเลยนะคะ หุ้นแต่ละตัวมีกฎลับของตัวเอง', '마감에 모든 가격이 한꺼번에 — 운이 아니라 각자의 숨은 규칙대로'] },
        { say: ['a4'], scene: 'hint', fx: 'sga-pop', cap: ['Round 3: the next hint piece opens for everyone (piece 1 shows from the deal) · ▢▢▢ keeps the word count',
            'ถึงรอบสาม ระบบจะเผยใบ้ของทุกหุ้นพร้อมกันนะคะ ช่องว่างบอกจำนวนคำ ลองเดากฎจากราคาประกอบดูค่ะ', '3라운드: 모두 같은 힌트 시트 · ▢▢▢가 단어 수를 알려줘요'] },
        { say: ['a5'], scene: 'peek', cap: ['🔍 Peek twice a game: the next hint piece early · everyone sees you used it, never what you saw',   // V101.474 owner: the quota reads "per game" (อาจเล่นกลางวัน); the a5 voice matches (owner-approved re-record, copied in — never regenerate)
            'เรามีตาส่องสองครั้งต่อเกมค่ะ เห็นใบ้ถัดไปก่อนใคร แต่ทุกคนจะรู้ว่าเราใช้สิทธิ์นะคะ', '🔍 게임당 2번: 다음 힌트를 먼저 · 사용한 건 모두에게 보여요'] },
        { say: ['a6'], scene: 'sell', cap: ['Crack the rule, buy low, sell high · the strip shows everyone’s wealth and rank all game long',
            'พอจับทางได้ ซื้อถูกขายแพงนะคะ กระดานกลางโชว์ทรัพย์สินและอันดับของทุกคนตลอดเวลาค่ะ', '규칙을 읽고 싸게 사서 비싸게 팔기 · 모두의 재산과 순위가 항상 표시'] },
        { say: ['a7'], scene: 'pause', cap: ['⏸ Pause any time vs bots — the clock, the bots and the prices wait · no trading while paused',
            'คิดไม่ทันกดพักได้เลยค่ะ เล่นกับบอทพักได้ไม่จำกัด แต่ระหว่างพักซื้อขายไม่ได้นะคะ', '⏸ 언제든 일시정지 · 시계·봇·가격이 멈춰요 · 일시정지 중 거래 불가'] },
        { say: ['a8'], scene: 'end', fx: 'sga-pop', cap: ['The game ends: cash + shares × the closing price · the 7 rules revealed on the graphs — the other 15 stay sealed',
            'จบเกมนับเงินสดรวมหุ้นคูณราคาปิดค่ะ แล้วจะเฉลยกฎทั้งเจ็ดบนกราฟ ส่วนกฎที่เหลือในคลังยังเป็นความลับนะคะ', '게임이 끝나면 현금 + 주식×종가 · 7개 규칙이 그래프에 공개'] }
    ];
    function view(st) { return D().view(st); }
    function enter(k, T) {   // the step's own moves on screen (beat() completes them if a voice ends early)
        var st = T.st(), G = st.g;
        if (k === 1) [900, 1700, 2500].forEach(function (ms) { T.later(ms, function () { if (R().trade(G, 0, 0, 1).ok) { T.cue('trade'); T.fx(''); T.paint(); } }); });
        if (k === 2) {   // V101.472: the close holds on the read break — the teacher taps ▶ Next round when done reading
            T.later(2200, function () { st.ui.phase = 'read'; T.fx(''); T.paint(); });
            T.later(3800, function () { T.cue('tap'); st.ui.phase = 'trade'; st.ui.left = 18; T.paint(); });
        }
        if (k === 4) {
            T.later(1200, function () { if (R().peek(G, 0, 0).ok) T.cue('bell'); T.fx(''); T.paint(); });
            T.later(2800, function () { st.ui.sheet = true; T.paint(); });
        }
        if (k === 5) [1000, 1800, 2600].forEach(function (ms) { T.later(ms, function () { if (R().trade(G, 0, 0, -1).ok) { T.cue('trade'); T.fx(''); T.paint(); } }); });
    }
    function beat(f, T) {   // after a voice line the step's picture is complete
        var st = T.st(); if (!st) return;
        var G = st.g;
        if (f === 'a2') while (G.hold[0][0] < 3) { if (!R().trade(G, 0, 0, 1).ok) break; }
        if (f === 'a5') { if (!G.peekAt[0][0]) R().peek(G, 0, 0); st.ui.sheet = true; }
        if (f === 'a6') { if (G.hold[0][0] > 0) R().trade(G, 0, 0, -G.hold[0][0]); }
        T.fx(''); T.paint();
    }
    function mark(T) {   // what the step talks about, on the real screen
        var sc = T.scene(), st = T.st(), hl = T.hl;
        if (sc === 'board') { hl('#sg-grid'); hl('#sg-cash'); }
        if (sc === 'buy') { hl('#sg-buy0'); hl('#sg-cash'); }
        if (sc === 'close') { if (st.ui.phase === 'read') hl('#sg-go'); else hl('.sg-close'); }   // the class: the kit's header ✕ is also id sg-close
        if (sc === 'hint') hl('#sg-sheet');
        if (sc === 'peek') { if (st.ui.sheet) hl('#sg-hint0'); else if (st.g.peekAt[0][0]) hl('#sg-pk0'); else hl('#sg-peek0'); }
        if (sc === 'sell') { hl('#sg-sell0'); hl('#sg-strip'); }
        if (sc === 'pause') hl('#sg-paused');
        if (sc === 'end') { hl('#sg-pod'); hl('#sg-rul0'); }
        if (sc === 'try') {
            var k = T.tri();
            if (k === 0) { if (T.miss() >= 2) hl('#sg-buy0'); else hl('#sg-grid'); }                       // the 2nd miss points at +
            if (k === 1) { if (st.ui.sheet) hl('#sg-hint0'); else hl('#sg-st0'); }
            if (k === 2) { if (T.shown() || st.ui.sheet) hl('#sg-sheet'); else hl('#sg-peek0'); }
        }
    }

    // ---- ▸ Try it: a fresh locked night (⚡ = 🫣 Shy), round 4 of 12, the first hint open — no clock, a 14 s timer is the "round" --
    function tryState() {
        var g2 = night(11);
        R().trade(g2, 1, 2, 2); R().trade(g2, 2, 6, 1); R().trade(g2, 3, 4, 1); R().close(g2);
        R().trade(g2, 1, 2, -2); R().trade(g2, 2, 3, 2); R().trade(g2, 3, 3, 1); R().close(g2);
        R().close(g2);   // after close 3: reveal level 1 — ⚡'s 🫣 sentence is partly open
        return { g: g2, ui: ui0(25) };
    }
    /** a stage with no tap for `ms` counts as a miss (the host routes it back as a 'timeout' tap) */
    function arm(k) { return function (T) { (function again() { setTimeout(function () { if (window.SGAnim && SGAnim.active() && SGAnim._try() === k && !SGAnim._shown()) { D().tap('timeout'); again(); } }, 14000); })(); }; }
    /** the taps every stage shares: 📜 open / close the sheet, ⏸ inert — true = handled (neutral) */
    function soft(kind, T) {
        var st = T.st();
        if (kind === 'hints') { st.ui.sheet = true; T.fx(''); T.paint(); return true; }
        if (kind === 'sheetEnd' || kind === 'go') { st.ui.sheet = false; T.fx(''); T.paint(); return true; }
        if (kind === 'pause' || kind === 'timeoutOff') return true;
        return false;
    }
    var STAGES = [
        { say: null, fx: 'sga-pop', enter: arm(0),
            cap: ['Your turn — buy at least 1 share: tap + on any card before the round closes · no score, nothing saved',
                'ถึงตาคุณแล้วค่ะ ลองซื้อหุ้นอย่างน้อยหนึ่งหุ้น แตะปุ่มบวกบนการ์ดก่อนหมดรอบ · ไม่นับคะแนน', '내 차례 — 아무 카드의 + 로 1주 매수 · 점수 없음'],
            hint: { say: 'b1', cap: ['Tap + on any stock before the round ends', 'ลองกดบวกที่หุ้นสักตัวก่อนหมดรอบนะคะ', '라운드가 끝나기 전에 아무 종목의 + 를 눌러 보세요'] },
            tap: function (kind, j, T) {
                if (soft(kind, T)) return;
                if (kind === 'buy') { if (R().trade(T.st().g, 0, j, 1).ok) { T.cue('trade'); return true; } return; }
                if (kind === 'timeout' || kind === 'sell' || kind === 'peek') return false;
            } },
        { say: null, fx: 'sga-pop', enter: arm(1),
            cap: ['The ⚡ Energy hint is part-open: 🫣 Shy — a quiet round lifts it · use it: buy or sell ⚡ (📜 Hints to read it)',
                'ใบ้ของ ⚡ เผยแล้วบางส่วน กฎ 🫣 ชอบรอบที่เงียบค่ะ ลองใช้มัน ซื้อหรือขาย ⚡ ดูนะคะ (กด 📜 อ่านใบ้ได้)', '⚡ 힌트가 조금 열렸어요: 🫣 — 조용한 라운드에 올라요 · ⚡를 사거나 팔기 (📜로 읽기)'],
            hint: { say: 'b2', cap: ['The hint says this stock likes a quiet round — use it: trade ⚡ Energy', 'ใบ้บอกว่าหุ้นตัวนี้ชอบตอนเงียบนะคะ ลองใช้มันดูค่ะ · ซื้อหรือขาย ⚡', '힌트: 이 종목은 조용할 때 올라요 — ⚡ 거래'] },
            tap: function (kind, j, T) {
                if (soft(kind, T)) return;
                if ((kind === 'buy' || kind === 'sell') && j === 0) { if (R().trade(T.st().g, 0, 0, kind === 'buy' ? 1 : -1).ok) { T.cue('trade'); return true; } return; }
                if (kind === 'buy' || kind === 'sell' || kind === 'peek' || kind === 'timeout') return false;
            } },
        { say: null, fx: 'sga-pop', enter: arm(2),
            cap: ['Now 🔍 Peek: tap 🔍 on any card — the next hint piece early · everyone sees the badge, the content stays yours',
                'ลองกดส่องดูบ้างค่ะ แตะ 🔍 บนการ์ดหุ้นตัวไหนก็ได้ เห็นใบ้ถัดไปก่อนเวลา ทุกคนเห็นแค่ว่าเราใช้สิทธิ์นะคะ', '이제 🔍 Peek: 아무 카드의 🔍 — 다음 힌트를 먼저'],
            hint: { say: 'b3', cap: ['Tap the 🔍 Peek button on a stock card — it costs nothing', 'กดแว่นขยายบนการ์ดหุ้นได้เลยนะคะ ไม่เสียอะไรค่ะ', '카드의 🔍 버튼을 눌러 보세요 — 손해 없어요'] },
            reveal: { cap: ['Watch — the teacher peeks ⚡ for you: the next piece shows on the sheet · Next ▸',
                'ครูกดให้ดูนะคะ ใบ้ท่อนถัดไปของ ⚡ โผล่บนแผ่นใบ้แล้วค่ะ', '선생님이 대신 🔍 — ⚡의 다음 조각이 시트에 · 다음 ▸'],
                show: function (T) { var st = T.st(); if (!st.g.peekAt[0][0]) R().peek(st.g, 0, 0); st.ui.sheet = true; T.cue('bell'); } },
            tap: function (kind, j, T) {
                if (soft(kind, T)) return;
                if (kind === 'peek') { var st = T.st(); if (R().peek(st.g, 0, j).ok) { st.ui.sheet = true; T.cue('bell'); return true; } return; }
                if (kind === 'buy' || kind === 'sell' || kind === 'timeout') return false;
            } },
        { say: null, fx: 'sga-pop', end: true, enter: function (T) { T.st().ui.sheet = false; },
            cap: ['Ready! You can buy, read the hints and peek — ▸ Play', 'พร้อมแล้ว! ซื้อขายเป็น อ่านใบ้เป็น ส่องเป็นแล้วค่ะ ▸ เล่นเลย', '준비 완료! ▸ 플레이'] }
    ];

    var CSS = '#sgModal .sga .sg-top #sg-help{display:none}'
        + '#sgModal .sga:not(.sga-try) .sg-st button,#sgModal .sga:not(.sga-try) .sg-acts button,#sgModal .sga:not(.sga-try) .sg-pbar button,#sgModal .sga:not(.sga-try) .sg-sheet .sg-go,#sgModal .sga:not(.sga-try) .sg-hint button,#sgModal .sga:not(.sga-try) .sg-pick button{pointer-events:none}'   // V101.473: the sheet's small 🔍 too
        // V101.472 owner: "มี Play กับ Play again ชวนงง" — while the tutorial is up (step 8 shows the demo end screen) the game's
        // own ⬅ Games / ↻ Play again row hides; the only ways out are the Coach's ▸ Play · ▸ Try it (and the bar's ✕ / ⏭).
        // The real end screen after a real night is untouched — .sga only exists while the tutorial paints.
        + '#sgModal .sga .sg-endrow{display:none}'
        // V101.472 owner: "เปิดหน้าจอมาเจอเยอะไปหมด อาจต้องมี animation นำสายตา" — on the very FIRST open (no sgAnimSeen) the
        // modal gets .sga-first: a dark translucent sheet dims the whole board (and blocks its taps), the Coach bar + the game
        // header float above it, and ▶ Start tutorial pulses (the .still screen kills animations, so the pulse needs !important;
        // reduced motion = the still glow only). ▶ / ✕ / ▸ drop the sheet at once — the wrapper under GameTutor.create below.
        + '#sgModal.sga-first #sga::before{content:"";position:absolute;inset:-6px;background:rgba(1,10,8,.72);border-radius:18px;z-index:1}'
        + '#sgModal.sga-first #sga-bar{z-index:2}#sgModal.sga-first #sga .sg-top{position:relative;z-index:2}'
        + '#sgModal.sga-first #sga-start{box-shadow:0 0 0 3px rgba(45,212,191,.45),0 0 26px rgba(45,212,191,.55)}'
        + '#sgModal.sga-first #sga.still #sga-start{animation:sga-call 1.15s ease-in-out infinite!important}'
        + '@keyframes sga-call{50%{transform:scale(1.045);box-shadow:0 0 0 6px rgba(45,212,191,.6),0 0 34px rgba(45,212,191,.8)}}'
        + '@media (prefers-reduced-motion:reduce){#sgModal.sga-first #sga.still #sga-start{animation:none!important}}'
        + '#sgModal .sga-bar button{font-family:inherit;margin:0;box-shadow:none;cursor:pointer;width:auto}'
        // V101.473 owner: "พยายาม merge lean+inline UI ส่วนนี้" — the Coach bar collapses from 3 layers to 2 (phone) / 1 (PC).
        // Signal-only on purpose: game-tutor.js is shared by 5 other games, so this restyles OUR bar through spec.css —
        // .sga-ctl{display:contents} lifts the dots / 📄 / ✕ up into the bar's own flex row and `order` lines everything up as
        // caption → ● dots → (⏸ ⏭ ↺) → 📄 Rules → the main ▶ button (Start tutorial / Next ▸ / ▸ Play · ▸ Try it) → ✕ last.
        // Phone: the caption keeps its own line (2 layers), the main ▶ flexes wide in the control row and stays ≥ 44 px;
        // at very narrow widths it may wrap under — never clipped. The #sga-start element is unchanged, so the first-open
        // guide's pulse / glow / auto-scroll still point at the right button.
        + '#sgModal .sga-bar{flex-direction:row;flex-wrap:wrap;align-items:center;gap:6px 8px}'
        + '#sgModal .sga-bar .sga-cap{flex:1 1 100%;min-height:0}'
        + '#sgModal .sga-bar .sga-sub{flex:1 1 100%;margin-top:-4px}'   // V101.521 the Thai subtitle (game-tutor.js): its own line under the caption on a phone
        + '#sgModal .sga-bar .sga-ctl{display:contents}'
        + '#sgModal .sga-bar .sga-dots{order:1;flex:none;gap:2px}#sgModal .sga-bar .sga-dots i{width:5px;height:5px}'   // the small ● set the owner asked for
        + '#sgModal #sga-pause{order:2}#sgModal #sga-next{order:3}#sgModal #sga-again{order:4}#sgModal #sga-rules{order:5;padding:0 6px}#sgModal #sga-skip{order:7}'
        + '#sgModal .sga-bar>.sg-go,#sgModal .sga-bar .sga-endrow{order:6;flex:1 1 110px;width:auto;min-width:0;min-height:44px;font-size:.85em;padding:0 10px}'
        + '#sgModal .sga-bar .sga-endrow{display:flex;gap:8px}#sgModal .sga-bar .sga-endrow .sg-go{flex:1;min-height:44px}'
        + '@media (min-width:900px) and (pointer:fine){'   // PC: ONE row — Coach pill · caption · ● · 📄 · ▶ · ✕ (same break as the wide board)
        + '#sgModal .sga-bar .sga-cap{flex:1.2 1 0;min-width:0;min-height:0;text-align:left;justify-content:flex-start}'
        + '#sgModal .sga-bar .sga-sub{flex:1 1 0;min-width:0;margin-top:0;text-align:left}'   // V101.521 PC: the Thai line follows the caption in the same row
        + '#sgModal .sga-bar>.sg-go,#sgModal .sga-bar .sga-endrow{flex:0 1 auto;min-height:44px}'
        + '#sgModal .sga-bar>.sg-go{padding:0 18px;font-size:1em}#sgModal .sga-bar .sga-endrow .sg-go{flex:none;padding:0 14px}'
        + '#sgModal .sga-bar .sga-dots{gap:4px}#sgModal .sga-bar .sga-dots i{width:7px;height:7px}'
        + '#sgModal .sga-bar .sga-start{width:auto;min-height:44px;font-size:1em}}'
        + '#sgModal .sga-bar .sga-endrow .sga-back{flex:none;min-height:48px;padding:0 14px;border:1px solid #1f5244;border-radius:14px;background:#123229;color:#9fd8c8;font-weight:800;font-size:1em;white-space:nowrap;cursor:pointer}'
        + '#sgModal .sga-pop .sg-grid,#sgModal .sga-pop .sg-close,#sgModal .sga-pop .sg-sheet,#sgModal .sga-pop .sg-pod{animation:sga-pop .45s ease-out}@keyframes sga-pop{from{transform:scale(.97);opacity:.6}}'
        // V101.474 the tutorial theme A + A2 (owner picked the mockups theme-a / theme-a2: "แยกสามสถานะชัดสุด") — Signal-scoped:
        // DEMO (amber classroom): the board fades (saturate .7 / brightness .85) except whatever the teacher highlights, the modal
        // wears a 3 px amber frame and a "🎓 Tutorial" tag sits by the game's name. ▸ TRY IT (green): full colour, a 3 px green
        // frame, a "✋ Try it · not scored" strip above the board. A REAL night has no .sga, so none of it exists there — and
        // browsers without :has() simply keep the plain modal frame. Plain colours, no animation (reduced-motion safe).
        + '@supports selector(:has(a)){'
        + ':root #sgModal .modal-content:has(.sga:not(.sga-try)){outline:3px solid #f59e0b;outline-offset:-3px}'
        + ':root #sgModal .modal-content:has(.sga.sga-try){outline:3px solid #16a34a;outline-offset:-3px}'
        + '#sgModal .sga:not(.sga-try) :is(.sg-st,.sg-strip,.sg-cash,.sg-acts,.sg-rh,.sg-hint,.sg-mv,.sg-side,.sg-read,.sg-pbar):not(.sga-hl):not(:has(.sga-hl)){filter:saturate(.7) brightness(.85)}'
        + '#sgModal .sga:not(.sga-try) .sga-hl :is(.sg-st,.sg-strip,.sg-cash,.sg-acts,.sg-rh,.sg-hint,.sg-mv,.sg-side,.sg-read,.sg-pbar){filter:none!important}'   // a step that highlights a whole block (step 1 = the grid) keeps everything inside it vivid
        + '}'
        + '#sgModal .sga:not(.sga-try) .sg-top h3::after{content:"🎓 Tutorial";margin-left:8px;font-size:.6em;font-weight:900;color:#78350f;background:#fbbf24;border-radius:999px;padding:2px 8px;vertical-align:middle;letter-spacing:.3px}'
        + '#sgModal .sga.sga-try .sg-play::before{content:"✋ Try it · not scored";align-self:center;background:#16a34a;color:#fff;font-weight:900;font-size:.8em;border-radius:999px;padding:4px 12px;order:-1}'
        + '#sgModal #sga-listen{order:2}';   // V101.474 the engine's 🔈 Listen (a refused voice) slots in right after the ● dots on the lean bar
    window.SGAnim = GameTutor.create({
        name: 'SGAnim', pre: 'sga', scope: '#sgModal', dir: 'signal-voice/', seen: 'sgAnimSeen',
        host: D, ready: function () { return !!(D() && window.SignalRules); },
        steps: STEPS, stateAt: stateAt, view: view, enter: enter, beat: beat, mark: mark,
        rules: function () { SG.K.tour(); },
        cls: { go: 'sg-go', back: 'sga-back', endrow: 'sga-endrow' },
        theme: { bg: '#0c211b', line: '#1f5244', ink: '#9fd8c8', cap: '#fff', btn: '#123229', btnLine: '#1f5244', dot: '#1f5244', done: '#0d9488', now: '#2dd4bf', hl: '#fbbf24', glow: 'rgba(251,191,36,.35)' },
        css: CSS, tryIt: { state: tryState, stages: STAGES }
    });

    // V101.472 the first-open guide (owner: "เปิดหน้าจอมาเจอเยอะไปหมด อาจต้องมี animation นำสายตาให้กดตรงไหนก่อน"):
    // only while no sgAnimSeen is written yet (the very first open — a ❓ replay has the flag and skips this), .sga-first goes on
    // the modal: the sheet above dims the board, the Coach bar + ▶ Start tutorial pulse above it (CSS above; reduced motion =
    // the still glow), and the bar scrolls into view if it sits off-screen. ▶ Start / ✕ / ▸ drop it at once — then never again.
    (function () {
        var A = window.SGAnim;
        function first(on) {
            var m = document.getElementById('sgModal'); if (!m) return;
            m.classList.toggle('sga-first', !!on);
            if (!on) return;
            var b = document.getElementById('sga-bar');
            if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        }
        ['begin', 'tryIt', 'stop'].forEach(function (k) { var f = A[k]; A[k] = function () { first(false); return f.apply(A, arguments); }; });
        // V101.473 owner "กดบทสอนแล้วไม่มีเสียงสอน": the kit's 🔇 never gated the teacher's voice in code, but it DID mislead —
        // the game sat silent (no music) with a muted icon while the voice could still be refused by the browser. The tap on
        // ▶ Start tutorial / ▸ Try it is the user asking to HEAR the teacher, so it turns the game sound back on (K.sound()
        // flips sgSound, repaints 🔊 and starts the music, which then ducks under the voice as usual). Signal-scoped — the
        // shared game-tutor.js is untouched.
        ['begin', 'tryIt'].forEach(function (k) { var f = A[k]; A[k] = function () { try { if (SG && SG.K && !SG.K.soundOn()) SG.K.sound(); } catch (e) { } return f.apply(A, arguments); }; });
        var s = A.start;
        A.start = function () { var r = s.apply(A, arguments); first(r && !localStorage.getItem('sgAnimSeen')); return r; };
    })();
})();
