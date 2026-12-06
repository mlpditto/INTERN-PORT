/* 📈 Signal Market — the rules, pure (owner approved "Ok" 2026-12-05, docs/features/signal-market.md; our own market, stocks and
   rules — nothing from a commercial game). A night = 12 rounds (lobby 12 · 16 · 20 · 24) × 25 s on one shared clock; 1–10 players
   (owner 2026-12-05, was 1–6), bots fill to at least 4 seats; 500 🪙 cash; 7 sector stocks ⚡ Energy VOLT · 💻 Tech NOVA ·
   💊 Health MEDI · 🛒 Retail MART · 🍜 Food BITE · ✈️ Travel TRIP · 🎬 Media SHOW (owner 2026-12-05 "ควรมีถึง 7", was the
   4-animal set; our own fictional sectors) at 100 🪙, floor 10 🪙.
   Doc rule → code: 1 create()/ROUNDS · 2 MIN/MAX · 3 CASH/START/FLOOR · 4 trade() · 5 close() (deterministic, no randomness after
   the deal) · 6 deal in create() (7 of the POOL of 22 — owner 2026-12-05, was 4 — no duplicates, uniform) · 7 ctx() reads only public state · 8 idle = null
   (round 1 has no "last round": the trades a rule reads are the PREVIOUS round's — the same numbers the board shows — and a price
   move "last round" is the one applied at the previous close) · 9 close() rounds to a whole 🪙 and clamps to the floor ·
   10 revealLevel()/hintText() (▢▢▢ keeps the word count) · 11 peek() (×2, use public, content private) · 12 view() reveals the 4
   drawn rules only when g.over (fired rounds marked; the 15 undrawn stay secret) · 13–34 POOL (the exact formulas) ·
   35 view() board · 36 wealth()/places()/leaders() (🤝 shared win) · 37 end (the page + GameTop) · 38 log mode <n>p-l<lv>-r<R> ·
   39–40 botTrades() from view()-grade data only (🧠 knows ONE stock's rule, g.know) · 41–42 scripts/signal-rules-check.cjs
   (10 000 nights; the numbers it landed are in BOT below) · 43–48 the shell (signal.js / index.html; 47–48 = stage 2, not built).
   Trade-rule timing, read precisely (rule 7 + 8 + 35): at the close of round k a rule's "last round" buys / sells / trade counts are
   those of round k−1 — exactly the numbers on the board during round k — so a sharp player can work the close out; round 1 is idle
   for them. Holdings (⚖️ 🏠 💎) are the live totals at the close. Price history rules read the move applied at the previous close.
   🥇 Leader with every stock equal = no leader (0) · 🐱 Copycat ties take the lowest stock · 🌅 first half = rounds 1…R/2.
   Stage 1 bot tuning (scripts/signal-rules-check.cjs, 2026-12-05, SIGNAL_SIM=1 prints it; 2000 nights a cell over the whole pool,
   rounds cycling 12/16/20/24): 🧠 Hard works its known stock's close out on 75 % of its rounds (else Medium momentum); a Medium
   trades a random 1–5 shares and sits out 20 % of rounds, so three Mediums do not march in step. Landed (7 stocks): 🧠 Hard vs
   3 Medium 44.2 % (35–60) · 🥄 Easy vs 3 Medium 12.3 % (≤ 20); rule 41 over 10 000 nights at tables of 4…10 seats (owner
   2026-12-05: up to 10 players, 7 stocks; the holdings thresholds 🏠 💎 ⚖️ hold unchanged at every size — no scaling needed):
   every rule drawn + fires, average effects −8.0…+8.4 %/round (🔥 −7.97 · 🤝 +8.35), floor-pinned 6.8 % of nights,
   max final price 4 503 (< 100× start).
   window.SignalRules (module.exports for the checks; functions/ can require it for the stage 2 room referee). */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.SignalRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var MIN = 2, MAX = 10, ROUNDS = [12, 16, 20, 24], CASH = 500, START = 100, FLOOR = 10, PEEKS = 2;
    // 7 sector stocks (owner 2026-12-05, "ควรมีถึง 7"): emoji + sector name + a small ticker; th = the Thai hover word
    var STOCKS = [{ icon: '⚡', name: 'Energy', tk: 'VOLT', th: 'พลังงาน' }, { icon: '💻', name: 'Tech', tk: 'NOVA', th: 'เทคโนโลยี' },
        { icon: '💊', name: 'Health', tk: 'MEDI', th: 'สุขภาพ' }, { icon: '🛒', name: 'Retail', tk: 'MART', th: 'ค้าปลีก' },
        { icon: '🍜', name: 'Food', tk: 'BITE', th: 'อาหาร' }, { icon: '✈️', name: 'Travel', tk: 'TRIP', th: 'ท่องเที่ยว' },
        { icon: '🎬', name: 'Media', tk: 'SHOW', th: 'สื่อบันเทิง' }];
    var NS = STOCKS.length;   // 7 — every loop below reads the list, never a hard-coded count
    function range() { var a = []; for (var i = 0; i < NS; i++) a.push(i); return a; }
    function zeros() { return range().map(function () { return 0; }); }
    function rand(g) {   // mulberry32; one number in g.rs — the deal is the last draw, play is deterministic (rule 5)
        g.rs = (g.rs + 0x6D2B79F5) >>> 0; var t = g.rs;
        t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function rng(seed) { var s = { rs: (seed >>> 0) || 1 }; return function () { return rand(s); }; }

    /* ---- the pool of 22 (doc rules 13–34). Each rule reads only ctx = public state (rule 7):
       r round · R rounds · s my stock · partner (🪞 only) · price[] now (before this close) · dPrev[] the price change at the
       previous close · pPrev[] the % applied at the previous close · pPrev2[] two closes ago · streak[] rises in a row before this
       close · buys/sells/tradeN[] of the PREVIOUS round (null in round 1) · held[] totals now · holders[] seats holding ≥ 1 · n seats.
       fx returns the % move, or null = idle (rule 8). text = the hint sentence (▢▢▢ hides words, rule 10). */
    var POOL = [
        { k: 'shy', icon: '🫣', name: 'Shy', text: 'no one bought it last round · up 15% · any buy · down 5%', th: 'รอบที่แล้วไม่มีใครซื้อ · ขึ้น 15% · มีคนซื้อ · ลง 5%',
            fx: function (c) { return c.buys ? (c.buys[c.s] === 0 ? 15 : -5) : null; } },
        { k: 'crowd', icon: '📣', name: 'Crowd', text: 'last round more buys than sells · up 10% · more sells · down 10% · equal · still', th: 'รอบที่แล้วซื้อมากกว่าขาย · ขึ้น 10% · ขายมากกว่า · ลง 10% · เท่ากัน · นิ่ง',
            fx: function (c) { return c.buys ? (c.buys[c.s] > c.sells[c.s] ? 10 : c.sells[c.s] > c.buys[c.s] ? -10 : 0) : null; } },
        { k: 'mirror', icon: '🪞', name: 'Mirror', pair: true, text: 'its partner stock rose last round · down 10% · partner fell · up 10%', th: 'หุ้นคู่ของมันขึ้นรอบที่แล้ว · ลง 10% · หุ้นคู่ลง · ขึ้น 10%',
            fx: function (c) { return c.dPrev ? (c.dPrev[c.partner] > 0 ? -10 : c.dPrev[c.partner] < 0 ? 10 : 0) : null; } },
        { k: 'echo', icon: '🔁', name: 'Echo', text: 'repeats its own move of two rounds ago · when that was still · the other stocks’ average move', th: 'ทำซ้ำการขยับของตัวเองเมื่อ 2 รอบก่อน · ถ้าตอนนั้นนิ่ง · ใช้ค่าเฉลี่ยการขยับของหุ้นตัวอื่นแทน',
            // read precisely: echoing only itself would echo its own idle rounds 1–2 forever (silence all night), so a zero of its
            // own echoes the market of two rounds ago instead — the average % move of the other stocks (public state, rule 7)
            fx: function (c) { if (!c.pPrev2) return null; var own = c.pPrev2[c.s]; if (own) return own; var sum = 0, k = 0; for (var o = 0; o < c.pPrev2.length; o++) if (o !== c.s) { sum += c.pPrev2[o]; k++; } return Math.round(sum / k); } },
        { k: 'even', icon: '⚖️', name: 'Even keel', text: 'total shares held is even · up 12% · odd · down 8%', th: 'จำนวนหุ้นที่ทุกคนถือรวมกันเป็นเลขคู่ · ขึ้น 12% · เลขคี่ · ลง 8%',
            fx: function (c) { return c.held[c.s] % 2 === 0 ? 12 : -8; } },
        { k: 'house', icon: '🏠', name: 'Full house', text: 'every player holds it · up 20% · exactly one holds it · down 15%', th: 'ผู้เล่นทุกคนถือหุ้นนี้ · ขึ้น 20% · มีคนถือแค่คนเดียว · ลง 15%',
            fx: function (c) { return c.holders[c.s] === c.n ? 20 : c.holders[c.s] === 1 ? -15 : 0; } },
        { k: 'wave', icon: '🌊', name: 'Wave', text: 'up 8% every round · after 3 rises in a row · down 20% and restart', th: 'ขึ้น 8% ทุกรอบ · พอขึ้นติดกันครบ 3 รอบ · ลง 20% แล้วเริ่มใหม่',
            fx: function (c) { return c.streak[c.s] >= 3 ? -20 : 8; } },
        { k: 'loyal', icon: '🤝', name: 'Loyal', text: 'no one sold it last round · up 10% · any sell · down 10%', th: 'รอบที่แล้วไม่มีใครขาย · ขึ้น 10% · มีคนขาย · ลง 10%',
            fx: function (c) { return c.sells ? (c.sells[c.s] === 0 ? 10 : -10) : null; } },
        { k: 'scarce', icon: '💎', name: 'Scarce', text: 'five or fewer shares held in total · up 15% · fifteen or more · down 10%', th: 'หุ้นนี้ถูกถือรวมกันไม่เกิน 5 หุ้น · ขึ้น 15% · 15 หุ้นขึ้นไป · ลง 10%',
            fx: function (c) { return c.held[c.s] <= 5 ? 15 : c.held[c.s] >= 15 ? -10 : 0; } },
        { k: 'leader', icon: '🥇', name: 'Leader', text: 'it took the most buys last round · up 12% · the fewest · down 8%', th: 'ถูกซื้อมากที่สุดรอบที่แล้ว · ขึ้น 12% · น้อยที่สุด · ลง 8%',
            fx: function (c) { if (!c.buys) return null; var hi = Math.max.apply(null, c.buys), lo = Math.min.apply(null, c.buys); return hi === lo ? 0 : c.buys[c.s] === hi ? 12 : c.buys[c.s] === lo ? -8 : 0; } },
        { k: 'under', icon: '🐾', name: 'Underdog', text: 'it is the one cheapest stock · up 15% · the one dearest · down 5%', th: 'เป็นหุ้นที่ถูกที่สุดเพียงตัวเดียว · ขึ้น 15% · แพงที่สุดเพียงตัวเดียว · ลง 5%',
            fx: function (c) { var p = c.price, me = p[c.s], lo = Math.min.apply(null, p), hi = Math.max.apply(null, p); var los = p.filter(function (x) { return x === lo; }).length, his = p.filter(function (x) { return x === hi; }).length; return me === lo && los === 1 ? 15 : me === hi && his === 1 ? -5 : 0; } },
        { k: 'quiet', icon: '🤫', name: 'Quiet market', text: 'fewer than 3 trades in the whole market last round · up 18% · else · down 6%', th: 'รอบที่แล้วทั้งตลาดซื้อขายรวมไม่ถึง 3 ครั้ง · ขึ้น 18% · นอกนั้น · ลง 6%',
            fx: function (c) { return c.tradeN ? (c.tradeN.reduce(function (a, b) { return a + b; }, 0) < 3 ? 18 : -6) : null; } },
        { k: 'rebound', icon: '⛑️', name: 'Rebound', text: 'it fell last round · up 12% · it rose · down 4% · still · it follows the market', th: 'รอบที่แล้วมันลง · ขึ้น 12% · มันขึ้น · ลง 4% · ถ้านิ่ง · ดูหุ้นตัวอื่นรวมกันแทน (ลง → ขึ้น 12% · ขึ้น → ลง 4%)',
            // read precisely: its own price moves only by this rule, so "flat → 0" would hold it flat all night; when its own price
            // was still it reads the other stocks' average move last round instead (fell → +12, rose → −4, flat → 0)
            fx: function (c) { if (!c.dPrev) return null; var d = c.dPrev[c.s]; if (d === 0) { var sum = 0; for (var o = 0; o < c.dPrev.length; o++) if (o !== c.s) sum += c.dPrev[o]; d = sum; } return d < 0 ? 12 : d > 0 ? -4 : 0; } },
        { k: 'sticky', icon: '🧲', name: 'Sticky', text: 'its price did not change last round · up 14% · it changed · down 4%', th: 'รอบที่แล้วราคาไม่เปลี่ยน · ขึ้น 14% · เปลี่ยน · ลง 4%',
            fx: function (c) { return c.dPrev ? (c.dPrev[c.s] === 0 ? 14 : -4) : null; } },
        { k: 'copy', icon: '🐱', name: 'Copycat', text: 'copies the biggest move among the other stocks last round · at most 12% either way', th: 'เลียนแบบการขยับที่แรงที่สุดของหุ้นตัวอื่นรอบที่แล้ว · ไม่เกิน 12% ทั้งขึ้นและลง',
            fx: function (c) { if (!c.pPrev) return null; var best = 0; for (var o = 0; o < c.pPrev.length; o++) { if (o === c.s) continue; if (Math.abs(c.pPrev[o]) > Math.abs(best)) best = c.pPrev[o]; } return Math.max(-12, Math.min(12, best)); } },
        { k: 'contra', icon: '🙃', name: 'Contrarian', text: 'more of the other stocks rose than fell last round · down 10% · more fell · up 10%', th: 'รอบที่แล้วหุ้นตัวอื่นขึ้นมากกว่าลง · ลง 10% · ลงมากกว่า · ขึ้น 10%',
            fx: function (c) { if (!c.dPrev) return null; var up = 0, dn = 0; for (var o = 0; o < c.dPrev.length; o++) { if (o === c.s) continue; if (c.dPrev[o] > 0) up++; if (c.dPrev[o] < 0) dn++; } return up > dn ? -10 : dn > up ? 10 : 0; } },
        { k: 'odd', icon: '🎭', name: 'Odd rounds', text: 'up 9% on odd rounds · down 6% on even rounds', th: 'ขึ้น 9% ในรอบเลขคี่ · ลง 6% ในรอบเลขคู่',
            fx: function (c) { return c.r % 2 ? 9 : -6; } },
        { k: 'burst', icon: '💥', name: 'Burst', text: 'every 4th round · up 25% · other rounds · down 5%', th: 'ทุก ๆ 4 รอบ (4, 8, 12…) · ขึ้น 25% · รอบอื่น · ลง 5%',
            fx: function (c) { return c.r % 4 === 0 ? 25 : -5; } },
        { k: 'balance', icon: '☯️', name: 'Balance', text: 'last round its buys equalled its sells with both above zero · up 16% · else · down 4%', th: 'รอบที่แล้วยอดซื้อเท่ายอดขายและมากกว่า 0 ทั้งคู่ · ขึ้น 16% · นอกนั้น · ลง 4%',
            fx: function (c) { return c.buys ? (c.buys[c.s] === c.sells[c.s] && c.buys[c.s] > 0 ? 16 : -4) : null; } },
        { k: 'hot', icon: '🔥', name: 'Hot streak', text: 'six or more trades on it last round · up 12% · zero trades · down 10%', th: 'รอบที่แล้วถูกซื้อขายรวม 6 ครั้งขึ้นไป · ขึ้น 12% · ไม่มีการซื้อขายเลย · ลง 10%',
            fx: function (c) { return c.tradeN ? (c.tradeN[c.s] >= 6 ? 12 : c.tradeN[c.s] === 0 ? -10 : 0) : null; } },
        { k: 'anchor', icon: '⚓', name: 'Anchor', text: 'price above 100 · down 7% · below 100 · up 7% · at 100 · it leans against the market', th: 'ราคาเกิน 100 · ลง 7% · ต่ำกว่า 100 · ขึ้น 7% · ที่ 100 พอดี · ขยับสวนค่าเฉลี่ยของตลาด',
            // read precisely: a stock dealt ⚓ starts at exactly 100 and would sit there all night; exactly at home it leans against
            // the rest of the market instead (the other stocks' average above 100 → −7, below → +7, at 100 → 0)
            fx: function (c) { var p = c.price[c.s]; if (p !== START) return p > START ? -7 : 7; var sum = 0, k = 0; for (var o = 0; o < c.price.length; o++) if (o !== c.s) { sum += c.price[o]; k++; } var avg = sum / k; return avg > START ? -7 : avg < START ? 7 : 0; } },
        { k: 'early', icon: '🌅', name: 'Early bird', text: 'up 10% in the first half of the game · down 5% in the second half', th: 'ขึ้น 10% ในครึ่งแรกของเกม · ลง 5% ในครึ่งหลัง',
            fx: function (c) { return c.r <= c.R / 2 ? 10 : -5; } }
    ];

    // ---- shared with the other games: places / leaders (rule 36, the Party Night tie rule) --------------------------------------
    function places(vals) {
        var n = vals.length;
        return vals.map(function (v) { if (v == null) return n; var p = 1; vals.forEach(function (w) { if (w != null && w > v) p++; }); return p; });
    }
    function leaders(vals) { var hi = Math.max.apply(null, vals); return vals.map(function (v, s) { return v === hi ? s : -1; }).filter(function (s) { return s >= 0; }); }

    // ---- a new night (rules 1–3, 6) ------------------------------------------------------------------------------------------------
    /** players = [{ id, name, bot, level }], 2–10 seats; rounds 12/16/20/24; seed = any whole number */
    function create(players, rounds, seed) {
        var n = players.length; if (n < MIN || n > MAX) throw new Error('2–10 seats');
        if (ROUNDS.indexOf(rounds) < 0) throw new Error('12 · 16 · 20 · 24 rounds');
        var g = { n: n, R: rounds, rs: (seed >>> 0) || 1, r: 0, over: null };
        g.players = players.map(function (p) { return { id: p.id, name: p.name, bot: !!p.bot, level: p.level || 2 }; });
        // rule 6: 7 of the 22 (owner 2026-12-05, was 4 — one per sector stock), no duplicates, uniform; 🪞 draws its partner;
        // the reveal order of every hint word is drawn now too
        var left = POOL.map(function (x, i) { return i; });
        g.deal = range().map(function () { return left.splice(Math.floor(rand(g) * left.length), 1)[0]; });
        g.partner = g.deal.map(function (ri, s) { if (!POOL[ri].pair) return -1; var o = range().filter(function (x) { return x !== s; }); return o[Math.floor(rand(g) * o.length)]; });
        g.order = g.deal.map(function (ri, s) {   // the hint words' reveal order per stock (rule 10), drawn at the deal
            var w = words(g, s), idx = w.map(function (x, i) { return i; }), out = [];
            while (idx.length) out.push(idx.splice(Math.floor(rand(g) * idx.length), 1)[0]);
            return out;
        });
        // rule 39: each 🧠 Hard bot knows ONE stock's rule (random at the deal) — never more
        g.know = g.players.map(function (p) { return p.bot && p.level === 3 ? Math.floor(rand(g) * NS) : -1; });
        g.cash = g.players.map(function () { return CASH; });
        g.hold = g.players.map(function () { return zeros(); });
        g.hist = [range().map(function () { return START; })];   // hist[k] = the prices after close k
        g.moves = [];                               // moves[k] = the % applied at close k+1 (0 when idle)
        g.fired = range().map(function () { return []; });   // rule 12: the rounds where the rule moved the price
        g.last = null;                              // the previous round's buys/sells/tradeN (rule 8: round 1 has none)
        g.cur = { buys: zeros(), sells: zeros(), tradeN: zeros() };
        g.peeksLeft = g.players.map(function () { return PEEKS; });
        g.peekAt = g.players.map(function () { return zeros(); });   // rule 11: my extra reveal level per stock
        return g;
    }
    function price(g) { return g.hist[g.hist.length - 1]; }
    function rule(g, s) { return POOL[g.deal[s]]; }
    /** the hint sentence of stock s (🪞 names its partner at the deal — rule 15) */
    function sentence(g, s) { var R2 = rule(g, s), t = R2.text; return R2.pair ? 'partner ' + STOCKS[g.partner[s]].icon + ' · ' + t : t; }
    function sentenceTh(g, s) { var R2 = rule(g, s); return R2.th ? (R2.pair ? 'หุ้นคู่ ' + STOCKS[g.partner[s]].icon + ' · ' + R2.th : R2.th) : null; }   // V101.475: the Thai line names the 🪞 partner like the English one
    function words(g, s) { return sentence(g, s).split(' '); }

    // ---- trading (rule 4) ----------------------------------------------------------------------------------------------------------
    /** seat s buys (qty > 0) or sells (qty < 0) whole shares at the shown price; one call = one trade (🤫 🔥 count calls) */
    function trade(g, s, stock, qty) {
        if (g.over || !(stock >= 0 && stock < NS) || !qty || qty !== Math.round(qty)) return { ok: false };
        var p = price(g)[stock];
        if (qty > 0) { if (g.cash[s] < p * qty) return { ok: false }; g.cash[s] -= p * qty; g.hold[s][stock] += qty; g.cur.buys[stock] += qty; }
        else { if (g.hold[s][stock] < -qty) return { ok: false }; g.cash[s] += p * -qty; g.hold[s][stock] += qty; g.cur.sells[stock] += -qty; }
        g.cur.tradeN[stock]++;
        return { ok: true, cash: g.cash[s], hold: g.hold[s][stock] };
    }

    // ---- the round close (rules 5, 8, 9): all four prices move at once, nothing random -----------------------------------------------
    function ctx(g, s) {
        var k = g.hist.length - 1;   // closes so far; this is close k+1 of round r = g.r + 1
        return { r: g.r + 1, R: g.R, s: s, partner: g.partner[s], n: g.n, price: price(g),
            dPrev: k >= 1 ? price(g).map(function (x, j) { return x - g.hist[k - 1][j]; }) : null,
            pPrev: k >= 1 ? g.moves[k - 1] : null, pPrev2: k >= 2 ? g.moves[k - 2] : null,
            streak: range().map(function (j) { var st = 0; for (var i = k; i >= 1 && g.hist[i][j] > g.hist[i - 1][j]; i--) st++; return st; }),
            buys: g.last && g.last.buys, sells: g.last && g.last.sells, tradeN: g.last && g.last.tradeN,
            held: range().map(function (j) { return g.hold.reduce(function (a, h) { return a + h[j]; }, 0); }),
            holders: range().map(function (j) { return g.hold.filter(function (h) { return h[j] >= 1; }).length; }) };
    }
    function close(g) {
        if (g.over) return null;
        var p = price(g), pct = range().map(function (s) { var x = rule(g, s).fx(ctx(g, s)); return x == null ? 0 : x; });
        var np = p.map(function (x, s) { return Math.max(FLOOR, x + Math.round(x * pct[s] / 100)); });
        var out = { round: g.r + 1, pct: pct, from: p.slice(), to: np };
        np.forEach(function (x, s) { if (x !== p[s]) g.fired[s].push(g.r + 1); });
        g.moves.push(pct); g.hist.push(np);
        g.last = g.cur; g.cur = { buys: zeros(), sells: zeros(), tradeN: zeros() };
        g.r++;
        if (g.r >= g.R) g.over = { win: leaders(wealth(g)) };   // rule 36: highest wealth, equal = 🤝 shared
        return out;
    }

    // ---- wealth and places (rule 36) ----------------------------------------------------------------------------------------------
    function wealth(g) { var p = price(g); return g.players.map(function (x, s) { return g.cash[s] + g.hold[s].reduce(function (a, h, j) { return a + h * p[j]; }, 0); }); }

    // ---- hints (rule 10) and 🔍 peeks (rule 11) ------------------------------------------------------------------------------------
    /** the shared reveal level 1–4 (V101.472 owner "ควรแสดงคำใบ้บางส่วนให้เดาได้บ้าง?"): piece 1 opens WITH the deal, and the
     *  25 / 50 / 75 % marks each open the next piece — the sheet is never all ▢▢▢ and never complete before the result */
    function revealLevel(g) { var lv = 1; [1, 2, 3].forEach(function (k) { if (g.r >= g.R * k / 4) lv++; }); return lv; }
    /** how many words level L shows of len (L 5 = all; 1–4 = about a quarter each, capped at len − 1: never all before the end) */
    function shownCount(len, L) { return L >= 5 ? len : L <= 0 ? 0 : Math.min(len - 1, Math.max(L, Math.round(len * L / 4))); }
    /** the hint sheet line seat s sees for stock j: the sentence with ▢▢▢ for the hidden words (the word count always shows) */
    function hintText(g, s, j, atLevel) {
        var L = atLevel != null ? atLevel : Math.max(revealLevel(g), g.peekAt[s][j]);
        var w = words(g, j), cnt = shownCount(w.length, L), seen = {};
        for (var i = 0; i < cnt; i++) seen[g.order[j][i]] = 1;
        return w.map(function (x, i) { return seen[i] ? x : '▢▢▢'; }).join(' ');
    }
    /** 🔍 Peek: see stock j's next hint piece one reveal early; 2 a night; the use is public, the stock + content are not */
    function peek(g, s, j) {
        if (g.over || !(j >= 0 && j < NS) || g.peeksLeft[s] <= 0) return { ok: false };
        var nx = Math.min(5, revealLevel(g) + 1);   // V101.472: 5 = in full (one ahead of the last shared piece)
        if (g.peekAt[s][j] >= nx) return { ok: false };   // already ahead on this stock
        g.peekAt[s][j] = nx; g.peeksLeft[s]--;
        return { ok: true, level: nx, text: hintText(g, s, j) };
    }

    // ---- what seat s may see (rules 7, 12, 35): the board, never the hidden pairing ------------------------------------------------
    function view(g, s) {
        var w = wealth(g);
        var v = { n: g.n, me: s, r: g.r, round: Math.min(g.R, g.r + 1), rounds: g.R, level: revealLevel(g),
            price: price(g).slice(), hist: g.hist.map(function (h) { return h.slice(); }),
            lastBuys: g.last ? g.last.buys.slice() : null, lastSells: g.last ? g.last.sells.slice() : null, lastTrades: g.last ? g.last.tradeN.slice() : null,
            held: range().map(function (j) { return g.hold.reduce(function (a, h) { return a + h[j]; }, 0); }),
            wealth: w, places: places(w), peeks: g.peeksLeft.map(function (x) { return PEEKS - x; }),
            cash: g.cash[s], mine: g.hold[s].slice(), peeksLeft: g.peeksLeft[s],
            hints: range().map(function (j) { var lv = Math.max(revealLevel(g), g.peekAt[s][j]); return { text: hintText(g, s, j), level: lv, th: lv >= 5 ? sentenceTh(g, j) : null }; }),   // V101.475 owner "เพิ่ม version คำใบ้ภาษาไทยด้วย": Thai only once the sentence is IN FULL — a translation of a part-hidden line would leak the ▢▢▢ words
            over: null };
        if (g.over) v.over = { win: g.over.win.slice(),
            rules: range().map(function (j) { var R2 = rule(g, j); return { icon: R2.icon, name: R2.name, text: sentence(g, j), th: sentenceTh(g, j), fired: g.fired[j].slice() }; }) };
        return v;
    }

    // ---- 🤖 the bots (rules 39–40): view()-grade data only; 🧠 knows ONE stock's rule ------------------------------------------------
    /* tuned by scripts/signal-rules-check.cjs (rule 42) — the knobs:
       🥄 Easy: idle on `idle` of its rounds, else one random 1-share trade.
       🥄🥄 Medium: momentum — buys last close's biggest riser (up to `medQ` shares), sells its own biggest faller; round 1 buys 1 at random.
       🧠 Hard: on `use` of its rounds it works its known stock's next move out (its rule + the board) and buys up to `hardQ` before a
       rise ≥ `edge` % / sells all before a fall ≤ −`edge` %; otherwise (and for the other stocks) it trades like Medium. */
    var BOT = { idle: 0.4, easyQ: 1, medQ: 5, sellQ: 1, medMin: 3, medIdle: 0.2, hardQ: 6, use: 0.75, edge: 4 };
    /** what the known stock's rule will do at this close, from board data only (the previous round's trades + prices + holdings) */
    function predict(g, s) {
        var j = g.know[s]; if (j < 0) return null;
        var x = rule(g, j).fx(ctx(g, j));
        return x == null ? null : { stock: j, pct: x };
    }
    function botTrades(g, s, r) {
        var lv = g.players[s].level, p = price(g), done = false;
        if (lv === 3 && r() < BOT.use) {
            var pr = predict(g, s);
            if (pr) {
                if (pr.pct >= BOT.edge) { var q = Math.min(BOT.hardQ, Math.floor(g.cash[s] / p[pr.stock])); if (q > 0) { trade(g, s, pr.stock, q); done = true; } }
                else if (pr.pct <= -BOT.edge && g.hold[s][pr.stock] > 0) { trade(g, s, pr.stock, -g.hold[s][pr.stock]); done = true; }
            }
            if (done) return;
        }
        if (lv <= 1) {
            if (r() < BOT.idle) return;   // ~40 % of rounds idle
            var j = Math.floor(r() * NS);
            if (r() < 0.5 && g.cash[s] >= p[j]) trade(g, s, j, BOT.easyQ);
            else if (g.hold[s][j] > 0) trade(g, s, j, -1);
            else if (g.cash[s] >= p[j]) trade(g, s, j, BOT.easyQ);
            return;
        }
        // Medium momentum (and Hard off its rule): buy the biggest riser, sell my biggest faller — size and pace on its OWN clock
        // (a random 1…medQ and a medIdle skip), so three Mediums do not march in step (rule 40)
        if (r() < BOT.medIdle) return;
        var k = g.hist.length - 1;
        if (k < 1) { var j0 = Math.floor(r() * NS); if (g.cash[s] >= p[j0]) trade(g, s, j0, 1 + Math.floor(r() * 2)); return; }
        var d = p.map(function (x, j2) { return x - g.hist[k - 1][j2]; });
        var up = 0; d.forEach(function (x, j2) { if (x > d[up]) up = j2; });
        if (d[up] >= BOT.medMin) { var q2 = Math.min(1 + Math.floor(r() * BOT.medQ), Math.floor(g.cash[s] / p[up])); if (q2 > 0) trade(g, s, up, q2); }
        var dn = -1; d.forEach(function (x, j2) { if (g.hold[s][j2] > 0 && x < 0 && (dn < 0 || x < d[dn])) dn = j2; });
        if (dn >= 0) trade(g, s, dn, -Math.min(BOT.sellQ, g.hold[s][dn]));
    }
    /** every bot seat trades once this round (the page spreads the same calls over the 25 s) */
    function botRound(g, who) {
        var r = function () { return rand(g); };
        (who || g.players.map(function (p, s) { return s; })).forEach(function (s) { if (g.players[s].bot) botTrades(g, s, r); });
    }
    function playNight(levels, rounds, seed) {
        var g = create(levels.map(function (l, i) { return { id: 'p' + i, name: 'P' + i, bot: true, level: l }; }), rounds, seed);
        while (!g.over) { botRound(g); close(g); }
        return g;
    }

    return { create: create, trade: trade, close: close, view: view, wealth: wealth, places: places, leaders: leaders,
        revealLevel: revealLevel, hintText: hintText, peek: peek, sentence: sentence, shownCount: shownCount, predict: predict,
        botTrades: botTrades, botRound: botRound, playNight: playNight,
        POOL: POOL, STOCKS: STOCKS, BOT: BOT, ROUNDS: ROUNDS, CASH: CASH, START: START, FLOOR: FLOOR, PEEKS: PEEKS, MIN: MIN, MAX: MAX, rand: rand, rng: rng };
});
