/* V101.439 💰 Sealed Bid · the animated tutorial (owner 2026-12-03: "Sealed Bid ควรมีสอนแบบ Liar's Ledger"), the same kind as 🃏:
   A) a short demo plays on the REAL game screens (sealed.js paints them from a scripted state through SB._demo) — everyone has 💰 25
   and the prize is ⭐ 4 (next ⭐ 3); you tap +5 and 🔒 Seal; Baron, Duchess and Broker seal one by one; the bids open: Duchess's 7 takes ⭐ 4
   and pays 💰 7; next round Baron and Broker tie at 6, both pay and the prize rolls over (⭐ 3 + 3 = ⭐ 6); after 8 prizes the most ⭐
   wins and the most 💰 left gets ⭐ +3. Each step has a caption (English, Thai + Korean on hover) and its voice: the teacher (Kore)
   explains, the players (Puck) speak up. ⏸ / ▶ · ⏭ next step · ↺ from the top · 📄 the one-page rules · ✕ skip.
   B) ▸ Try it: a short round where YOU play: the prize is ⭐ 6, bid 8 and 🔒 Seal (you take it); Next prize ▸; only ⭐ 1 now, so
   bid 0 and keep your 💰. Each step waits for your own tap; a wrong one gets a hint (voice b2 / b5); done (b6) → ▸ Play.
   Shown on the first open (sbAnimSeen), ❓ replays it. Reduced motion: no movement, the same captions and voices. No music.
   V101.443 (owner): the bots are Baron · Duchess · Broker · Collector · Heiress (the lines that say a name were re-recorded), and the
   badge on the caption box names the speaker: 🎓 Coach, or 🤖 <bot> while that bot's line plays (Try it = always 🎓 Coach).
   V101.460 (owner 2026-12-04: "เกมที่มี tutorial แบบ animation จะยังไม่ auto play ทันที user ควรกดก่อนเสมอ"): every start (the first open and ❓)
   opens PAUSED on step 1 — the first picture still, no voice, no timers — with a big ▶ Start tutorial; that tap plays the first
   voice (inside the tap, for iPhone / LINE) and from there it runs as before. Reduced motion waits for the tap too.
   V101.462: runs on the shared engine public/game-tutor.js (GameTutor.create) — the voice queue, the caption box, ▶ Start tutorial,
   ⏸ ⏭ ↺ 📄 ✕ and ▸ Try it live there; this file keeps only the demo game, the steps, the Try-it stages and the colours. Same behaviour.
   window.SBAnim. */
(function () {
    'use strict';
    var D = function () { return window.SB && SB._demo; }, R = function () { return window.SealedRules; };
    var PS = [{ id: 'me', name: 'You' }, { id: 'bot1', name: 'Baron', bot: true, level: 2 }, { id: 'bot2', name: 'Duchess', bot: true, level: 2 }, { id: 'bot3', name: 'Broker', bot: true, level: 2 }];
    function game(order) { var g = R().create(PS, 7); g.order = order.slice(); return g; }
    function ui0(id) { return { id: id, bid: 0, left: 20, shown: {}, pend: {}, hist: [], busy: false, auto: -1, seen: 0 }; }
    function bids(g, list) { list.forEach(function (v, s) { if (v != null && g.bids[s] === null) R().bid(g, s, v); }); }

    var TRY = [
        ['Your turn: the prize is ⭐ 6 · bid 8 (+5, +3), then 🔒 Seal', 'ถึงตาคุณ: รางวัล ⭐ 6 · ใส่ 8 (+5, +3) แล้วกด 🔒 ปิดซอง', '내 차례: 상품 ⭐ 6 · 8 입찰 (+5, +3), 그리고 🔒 봉인'],
        ['You take ⭐ 6 and pay 💰 8 · tap Next prize ▸', 'คุณได้ ⭐ 6 จ่าย 💰 8 · กด Next prize ▸', '⭐ 6 획득, 💰 8 지불 · Next prize ▸'],
        ['Only ⭐ 1 now · keep your 💰: tap 0, then 🔒 Seal', 'รอบนี้แค่ ⭐ 1 · เก็บ 💰 ไว้: กด 0 แล้วกด 🔒 ปิดซอง', '이번엔 ⭐ 1뿐 · 💰 아끼기: 0, 그리고 🔒 봉인'],
        ['Well done! You kept your 💰 · the most 💰 left at the end gets ⭐ +3 · ready to play', 'เก่งมาก! เก็บ 💰 ไว้ได้ · จบเกม 💰 เหลือมากสุดได้ ⭐ +3 · พร้อมเล่นแล้ว', '잘했어요! 💰 아낌 · 끝에 💰 최다 ⭐ +3 · 이제 시작']
    ];
    var HINT = { 0: ['Not yet · make it 8, then 🔒 Seal', 'ยังไม่ใช่ · ทำให้เป็น 8 ก่อน แล้วค่อยกด 🔒 ปิดซอง', '아직 · 8로 맞추고 🔒 봉인'],
        2: ['Tap 0 first, then 🔒 Seal', 'กด 0 ก่อน แล้วค่อยกด 🔒 ปิดซอง', '먼저 0, 그리고 🔒 봉인'] };
    function tryState() {   // ⭐ 6 now, ⭐ 1 next; the bots have sealed 6 · 5 · 2
        var g = game([6, 1, 4, 3, 3, 5, 2, 1]); bids(g, [null, 6, 5, 2]);
        return { g: g, ui: ui0('try') };
    }
    // my own taps during ▸ Try it (the stage's tap: true = right, false = a hint, nothing = only my bid moved)
    function setBid(T, v) { var st = T.st(), c = st.g.players[0].chips; v = Math.max(0, Math.min(c, Math.round(v))); if (v !== st.ui.bid) { st.ui.bid = v; D().cue('tap'); } T.fx(''); T.paint(); }
    function bidTap(want) {
        return function (kind, d, T) {
            var st = T.st();
            if (kind === 'add') return setBid(T, st.ui.bid + d);
            if (kind === 'to') return setBid(T, d);
            if (kind === 'seal' && st.ui.bid === want) { R().bid(st.g, 0, st.ui.bid); D().cue(want ? 'win' : 'lose'); return true; }
            return false;
        };
    }
    var STAGES = [
        { cap: TRY[0], say: 'b1', fx: 'sba-pop', tap: bidTap(8), hint: { cap: HINT[0], say: 'b2' } },
        { cap: TRY[1], say: 'b3', fx: 'sba-flip', tap: function (kind, d, T) { if (kind !== 'next') return; R().next(T.st().g); bids(T.st().g, [null, 3, 1, 0]); D().cue('tap'); return true; } },   // ⭐ 1: Baron 3 · Duchess 1 · Broker 0 sealed
        { cap: TRY[2], say: 'b4', fx: 'sba-pop', tap: bidTap(0), hint: { cap: HINT[2], say: 'b5' } },
        { cap: TRY[3], say: 'b6', fx: 'sba-flip', end: true }
    ];

    // [voice files, caption EN, TH, KR, scene]
    var STEPS = [
        [['a1'], 'Everyone has 💰 25 · 8 ⭐ prizes, one a round · you see the next one too', 'ทุกคนมี 💰 25 · รางวัล ⭐ 8 ใบ เปิดทีละใบ · เห็นใบถัดไปด้วย', '모두 💰 25 · ⭐ 상품 8개, 한 라운드에 하나 · 다음 상품도 보임', 'deal'],
        [['a2', 'p2'], 'Everyone bids in secret at once · +5, then 🔒 Seal', 'ทุกคนใส่ราคาลับพร้อมกัน · กด +5 แล้วกด 🔒 ปิดซอง', '모두 동시에 비밀 입찰 · +5, 그리고 🔒 봉인', 'bid'],
        [['a3'], 'Baron, Duchess and Broker seal too · nobody sees a bid until all are in', 'บารอน ดัชเชส โบรกเกอร์ ปิดซองด้วย · ไม่มีใครเห็นราคาจนกว่าจะครบ', '남작, 공작부인, 브로커도 봉인 · 모두 낼 때까지 아무도 못 봄', 'wait'],
        [['p4', 'a4'], 'The bids open: Duchess bid the most · takes ⭐ 4 and pays 💰 7 · the others pay nothing', 'เปิดซอง: ดัชเชสให้สูงสุด · ได้ ⭐ 4 จ่าย 💰 7 · คนอื่นไม่เสียอะไร', '공개: 공작부인이 최고가 · ⭐ 4 획득, 💰 7 지불 · 나머지는 0', 'show'],
        [['p5', 'a5'], 'Tie at the top: Baron and Broker bid 6 · both pay, nobody wins · the prize rolls over', 'เสมอสูงสุด: บารอนกับโบรกเกอร์ 6 เท่ากัน · จ่ายทั้งคู่ ไม่มีใครได้ · รางวัลทบไป', '최고가 동점: 남작·브로커 6 · 둘 다 지불, 낙찰 없음 · 상품 이월', 'tie'],
        [['a6'], 'So this prize is ⭐ 3 + 3 rolled over = ⭐ 6', 'รางวัลรอบนี้จึงเป็น ⭐ 3 + ทบ 3 = ⭐ 6', '이번 상품은 ⭐ 3 + 이월 3 = ⭐ 6', 'roll'],
        [['a7'], 'After 8 prizes the most ⭐ wins · the most 💰 left gets ⭐ +3 · your turn to play!', 'ครบ 8 ใบ ⭐ มากสุดชนะ · 💰 เหลือมากสุดได้ ⭐ +3 · ไปเล่นกันเลย!', '8개 후 ⭐ 최다 승리 · 💰 최다 남김 ⭐ +3 · 이제 플레이!', 'end']
    ].map(function (s, k) { return { say: s[0], cap: [s[1], s[2], s[3]], scene: s[4], fx: k === 0 ? 'sba-deal' : k === 3 || k === 4 ? 'sba-flip' : 'sba-pop' }; });
    // the bids of the whole demo game: You · Baron · Duchess · Broker (round 1 Duchess takes ⭐ 4, round 2 a tie, then you end with the most 💰)
    var BIDS = [[5, 3, 7, 0], [4, 6, 2, 6], [7, 5, 3, 6], [2, 10, 4, 7], [0, 0, 2, 0], [6, 3, 5, 9], [2, 1, 0, 1], [0, 0, 1, 0]];
    /** the state at the start of step k (replayed from the top, so ⏭ and ↺ always land on the same picture) */
    function stateAt(k) {
        var g = game([4, 3, 3, 6, 1, 5, 2, 1]), u = ui0('demo');
        if (k >= 2) { u.bid = 5; R().bid(g, 0, 5); }   // you sealed 5 (step 1)
        if (k >= 3) bids(g, BIDS[0]);                    // everyone sealed: Duchess's 7 takes it (step 2)
        if (k >= 4) { R().next(g); bids(g, BIDS[1]); }   // the tie
        if (k >= 5) { R().next(g); u.bid = 0; }          // ⭐ 3 + 3 rolled over
        if (k >= 6) { for (var r = 2; r < BIDS.length; r++) { bids(g, BIDS[r]); R().next(g); } }   // to the end
        return { g: g, ui: u };
    }
    // V101.443 the badge names the speaker: 🎓 Coach (the teacher, Try it, or nothing playing) · 🤖 <bot> on a player line (its seat)
    var PWHO = { p2: 0, p4: 2, p5: 1 };   // my 5 · Duchess's 7 · Baron in the tie
    function who(T) {
        if (T.tri() >= 0 || T.speaking() !== 'p' || !(T.line() in PWHO)) return '🎓 Coach';
        var s = PWHO[T.line()], st = T.st(), p = st && st.g.players[s]; return s === 0 ? '🙂 You' : '🤖 ' + (p ? p.name : '');
    }
    function mark(T) {   // marks on the real screen: what this step is about
        var sc = T.scene(), tri = T.tri(), st = T.st(), hl = T.hl;
        if (tri === 0) hl(st.ui.bid === 8 ? '#sb-seal' : st.ui.bid === 0 ? '#sb-q3' : st.ui.bid === 5 ? '#sb-q2' : st.ui.bid < 8 ? '#sb-plus' : '#sb-minus');
        if (tri === 1) hl('button#sb-next'); if (tri === 2) hl(st.ui.bid === 0 ? '#sb-seal' : '#sb-q0'); if (tri === 3) hl('#sb-out');
        if (sc === 'deal') { hl('#sb-seats'); hl('#sb-prize'); } if (sc === 'bid') hl(st.ui.bid === 5 ? '#sb-seal' : '#sb-q3');
        if (sc === 'wait') hl('#sb-seats'); if (sc === 'show' || sc === 'tie') hl('#sb-out'); if (sc === 'roll') hl('#sb-prize'); if (sc === 'end') hl('#sb-final');
    }
    /** what moves after a voice line: your +5, your seal */
    function beat(f, T) {
        var st = T.st();
        if (f === 'a2') { st.ui.bid = 5; D().cue('tap'); T.fx('sba-pop'); T.paint(); }
        if (f === 'p2') { R().bid(st.g, 0, 5); D().cue('seal'); T.fx(''); T.paint(); }
    }
    function enter(k, T) {   // Baron, then Duchess seal; Broker still thinks
        if (STEPS[k].scene === 'wait') [[1, 900], [2, 1900]].forEach(function (b) {
            T.later(b[1], function () { var st = T.st(); if (st.g.bids[b[0]] === null) { R().bid(st.g, b[0], BIDS[0][b[0]]); D().cue('seat'); T.fx(''); T.paint(); } });
        });
    }
    // the game's own look (the caption box itself: game-tutor.js, in these colours)
    var CSS = '#sbModal .sba .sb-top #sb-help,#sbModal .sba .sb-top #sb-resign,#sbModal .sba .sb-top #sb-back{display:none}'
        + '#sbModal .sba-deal .sb-seat{animation:sba-deal .5s ease-out both}#sbModal .sba-deal .sb-seat:nth-child(2){animation-delay:.12s}#sbModal .sba-deal .sb-seat:nth-child(3){animation-delay:.24s}#sbModal .sba-deal .sb-seat:nth-child(4){animation-delay:.36s}'
        + '#sbModal .sba-deal .sb-prize{animation:sba-pop .6s .5s ease-out both}@keyframes sba-deal{from{transform:translateY(-40px);opacity:0}}'
        + '#sbModal .sba-pop #sb-val,#sbModal .sba-pop .sb-prize b{animation:sba-pop .45s ease-out}@keyframes sba-pop{40%{transform:scale(1.25)}}'
        + '#sbModal .sba-flip .sb-rev>div{animation:sba-flip .5s ease-out both}#sbModal .sba-flip .sb-rev>div:nth-child(2){animation-delay:.12s}#sbModal .sba-flip .sb-rev>div:nth-child(3){animation-delay:.24s}#sbModal .sba-flip .sb-rev>div:nth-child(4){animation-delay:.36s}'
        + '@keyframes sba-flip{from{transform:rotateX(90deg);opacity:.2}}'
        + '#sbModal .sba .sb-bid button,#sbModal .sba .sb-quick button,#sbModal .sba #sb-seal,#sbModal .sba .sb-show .sb-go,#sbModal .sba .sb-end .sb-endrow button{pointer-events:none}'
        + '#sbModal .sba .sb-show button#sb-next,#sbModal .sba .sb-end .sb-endrow{display:none}#sbModal .sba-t1 .sb-show button#sb-next{display:block}'
        + '#sbModal .sba-try .sb-bid button,#sbModal .sba-try .sb-quick button,#sbModal .sba-try #sb-seal,#sbModal .sba-t1 .sb-show .sb-go{pointer-events:auto}#sbModal .sba-bar .sb-endrow #sba-play{min-height:48px}';
    window.SBAnim = GameTutor.create({
        name: 'SBAnim', pre: 'sba', scope: '#sbModal', dir: 'sealed-voice/', seen: 'sbAnimSeen',
        host: D, ready: function () { return !!(D() && R()); },
        steps: STEPS, stateAt: stateAt, view: function (st) { return D().view(st.g, st.ui); },
        enter: enter, beat: beat, mark: mark, who: who, rules: function () { SB.tour(); },
        cls: { go: 'sb-go', back: 'sb-x sb-back', endrow: 'sb-endrow' }, css: CSS,   // the colours: GameTutor.THEME (they were Sealed Bid's)
        tryIt: { state: tryState, stages: STAGES }
    });
})();
