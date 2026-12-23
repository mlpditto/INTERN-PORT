/* V101.534 💊 Label Snap — the rules, pure (owner approved 2026-12-12, docs/features/label-snap.md S3–S12; our own game, our own
   cards, pictures and words — only the genre idea "see a fragment → race to grab the matching card → a wrong grab costs" is borrowed).
   No DOM, no timers: the caller gives the time t (ms) to every call, so a test drives a whole game on a made-up clock.
     create(cards, lv, seed, n)  a new game: 24 cards, 🥄 lv 1–3, a seeded shuffle, n seats (seat 0 = you, the rest 🤖)
     start(g, t)                 the first round
     tap(g, s, id, t)            seat s taps card id → 'take' | 'wrong' | 'blur' | 'lock' | 'guard' | 'none'
     step(g, t)                  runs everything due up to t in time order (🤖 taps, ⏱ time-up, the end of a card back) → events
     next(g, t)                  ▸ on the card back: the next round now (S7 "tap ▸ to go on sooner")
     places(g)                   S11: places by points, tie → fewer wrong taps, still tied → the same place
   S3  board 8 / 12 / 12, 4 a row; a taken card is replaced from the deck. 🥄🥄🥄 Hard deals the deck in look-alike pairs side by side
       (slots 0-1, 2-3, …): a freed slot waits until its pair-mate is taken too, then the next pair fills both (so S4 holds).
   S4  each round asks for a card on the board (the round list = the board cards in order; new cards join at the bottom).
   S4a V101.537 every round from the 2nd on, the board takes a new order (a seeded shuffle on its own stream from the game seed, so the
       🤖 times of a seed stay; never the order of the round before; Hard moves whole pairs and may swap their sides, so i ^ 1 is still
       the pair-mate). The same seed = the same orders (a shared room seed = one order for everyone). 🤖 pick by card id, never by place.
   S6  blur 0.5 s · S7 right first = +1, the back 3 s · S8 wrong = −1 + 🔒 2 s · S9 one tap a seat per 300 ms
   S10 nobody right 10 s after the blur → nobody scores, the clue goes to the bottom, the card stays (a 1.5 s ⏱ pause, then on)
   S12 🤖 reaction after the blur Easy 3.5–6 s · Medium 2.5–4.5 s · Hard 1.6–3.2 s; wrong 20 / 12 / 6 % (a wrong 🤖 tap = a random
       other card on the board, then its 2 s lock and a fresh try). window.SnapRules (module.exports for the checks).
   S3b V101.594 (owner 2026-12-23 "ตัวเลือกไม่ควรลดลง"): once the deck is empty (Hard: also a slot waiting for its pair-mate), a freed slot gets a decoy instead of staying empty — a card
       already taken this game (never asked again; a tap on it is a wrong tap like any other card), picked on its own seeded stream, so the
       board keeps 8 / 12 / 12 choices to the last card and the 🤖 times and orders of a seed stay the same.
   S19 V101.594 (owner "สุ่มให้มีโจทย์วิธีใช้ยาภาษาอังกฤษบ้าง"): about 1 round in 4 (EN_SHARE) shows the English label line when the card has
       one (`clueEn`), decided on its own seeded stream. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.SnapRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var BOARD = [8, 12, 12], ROW = 4, BLUR = 500, ROUND = 10000, LOCK = 2000, GUARD = 300, BACK = 3000, MISS = 1500;
    var BOT_T = [[3500, 6000], [2500, 4500], [1600, 3200]], BOT_WRONG = [0.2, 0.12, 0.06], ORDER_SALT = 0x5A17C0DE;
    var DECOY_SALT = 0x0DEC0715, EN_SALT = 0x0E7C1E5A, EN_SHARE = 0;   // S3b · S19: EN_SHARE = the share of English rounds (0 = off). OFF on the live site (owner 2026-12-23 "ขึ้นเว็บ แต่ปิดโจทย์อังกฤษไว้ก่อน") until the owner checks the 24 English lines; the plan is 0.25
    var OPT_SALT = 0x0B7E0A5E, EN_OPT = 1;   // S19b: EN_OPT = the share of English rounds whose card names are English too (owner 2026-12-23 "โจทย์ภาษาอังกฤษ ตัวเลือกต้องภาษาอังกฤษด้วย" = every English round; 0 = off)

    function rng(seed) { var a = seed >>> 0 || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function shuffle(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

    function create(cards, lv, seed, n) {
        lv = lv >= 1 && lv <= 3 ? lv : 2; n = n || 4;
        var r = rng(seed || 1), by = {}, deck;
        cards.forEach(function (c) { by[c.id] = c; });
        if (lv === 3) {   // Hard: whole look-alike pairs, side by side
            var seen = {}, pairs = [];
            cards.forEach(function (c) { if (seen[c.id]) return; seen[c.id] = seen[c.partner] = 1; pairs.push(shuffle([c.id, c.partner], r)); });
            deck = [].concat.apply([], shuffle(pairs, r));
        } else deck = shuffle(cards.map(function (c) { return c.id; }), r);
        var size = BOARD[lv - 1], board = deck.splice(0, size);
        var g = { lv: lv, rnd: r, ornd: rng(((seed || 1) ^ ORDER_SALT) >>> 0), drnd: rng(((seed || 1) ^ DECOY_SALT) >>> 0), ernd: rng(((seed || 1) ^ EN_SALT) >>> 0), prnd: rng(((seed || 1) ^ OPT_SALT) >>> 0), gone: [], decoy: {}, by: by, total: cards.length, deck: deck, board: board, queue: shuffle(board.slice(), r), taken: 0, takers: [],
            seats: [], phase: 'ready', round: null, k: 0, until: 0, last: null, log: [] };
        for (var s = 0; s < n; s++) g.seats.push({ bot: s > 0, score: 0, rights: 0, wrongs: 0, pile: [], lock: 0, tap: -1e9, plan: null });
        return g;
    }
    /** the card ids on the board in slot order (null = an empty slot, Hard only) */
    function onBoard(g, id) { return g.board.indexOf(id) >= 0; }
    /** S4a: the board in a new order (seeded, never the order it had; Hard keeps each pair in its two slots 2k, 2k+1) */
    function reorder(g) {
        var b = g.board, old = b.join('|'), nb, i;
        if (g.lv === 3) {
            var pairs = [];
            for (i = 0; i < b.length; i += 2) pairs.push(g.ornd() < 0.5 ? [b[i], b[i + 1]] : [b[i + 1], b[i]]);
            nb = [].concat.apply([], shuffle(pairs, g.ornd));
            if (nb.join('|') === old) nb = nb.slice(2).concat(nb.slice(0, 2));
        } else {
            nb = shuffle(b.slice(), g.ornd);
            if (nb.join('|') === old) nb = nb.slice(1).concat(nb.slice(0, 1));
        }
        g.board = nb;
    }
    function begin(g, t) {
        if (!g.queue.length) { g.phase = 'over'; g.round = null; return; }
        g.k++;
        if (g.k > 1) reorder(g);
        var id = g.queue[0];
        g.round = { k: g.k, card: id, t0: t, sharp: t + BLUR, end: t + BLUR + ROUND, by: null, en: !!(g.by[id] && g.by[id].clueEn) && g.ernd() < EN_SHARE };
        g.round.enOpt = g.round.en && g.prnd() < EN_OPT;   // S19b (owner 2026-12-23 "โจทย์ภาษาอังกฤษ ตัวเลือกต้องภาษาอังกฤษด้วย"): every English round shows the English card names
        g.phase = 'clue';
        for (var s = 0; s < g.seats.length; s++) if (g.seats[s].bot) g.seats[s].plan = plan(g, g.round.sharp);
    }
    /** S12: one 🤖 try — when (after `from`) and whether it is a wrong grab */
    function plan(g, from) { var T = BOT_T[g.lv - 1]; return { at: from + T[0] + g.rnd() * (T[1] - T[0]), wrong: g.rnd() < BOT_WRONG[g.lv - 1] }; }
    function start(g, t) { begin(g, t); return g; }

    /** S3b: a decoy for a freed slot once the deck is empty: a card already taken and not on the board (own seeded stream), else null */
    function decoy(g, i) {
        var free = function (x) { return x != null && g.gone.indexOf(x) >= 0 && g.board.indexOf(x) < 0; };
        if (g.lv === 3) {   // S4 holds for decoys too: a look-alike only ever sits beside its pair-mate
            var nb = g.board[i ^ 1], p = nb != null && g.by[nb] ? g.by[nb].partner : null;
            if (free(p)) { g.decoy[p] = 1; return p; }   // the neighbour's look-alike (already taken) comes back beside it
        }
        var c = g.gone.filter(function (x) { return free(x) && (g.lv !== 3 || g.board.indexOf((g.by[x] || {}).partner) < 0); });
        if (!c.length) return null;
        var id = c[Math.floor(g.drnd() * c.length)]; g.decoy[id] = 1; return id;
    }
    function take(g, s, t) {
        var R = g.round, id = R.card, S = g.seats[s], i = g.board.indexOf(id);
        S.score++; S.rights++; S.pile.push(id); g.taken++; g.takers.push(s); g.gone.push(id);
        R.by = s; g.queue.shift();
        if (g.lv === 3) {
            var m = i ^ 1;
            g.board[i] = null;
            if ((g.board[m] == null || g.gone.indexOf(g.board[m]) >= 0) && g.deck.length) {   // both slots free (a decoy counts as free): the next pair fills them
                var a = g.deck.shift(), b = g.deck.shift();
                g.board[i] = a; g.board[m] = b;
                g.queue = g.queue.concat(shuffle([a, b], g.rnd));
            } else g.board[i] = decoy(g, i);   // S3b: the slot waits for its pair-mate (or no pair is left): a decoy keeps the 12 choices
        } else {
            var nx = g.deck.length ? g.deck.shift() : null;
            g.board[i] = nx || decoy(g, i);                        // S3b
            if (nx) g.queue.push(nx);
        }
        g.phase = 'back'; g.until = t + BACK;
        g.last = { type: 'take', s: s, id: id, t: t };
    }
    /** seat s taps card id at time t */
    function tap(g, s, id, t) {
        var S = g.seats[s], R = g.round;
        if (g.phase !== 'clue' || !R || !S) return 'none';
        if (t < R.sharp) return 'blur';                                  // S6: taps in the blur do nothing
        if (t < S.lock) return 'lock';                                   // S8: locked 2 s
        if (t - S.tap < GUARD) return 'guard';                           // S9: one tap per 300 ms
        if (id == null || !onBoard(g, id)) return 'none';                // an empty slot
        S.tap = t;
        if (id === R.card) { take(g, s, t); return 'take'; }             // S7
        S.score--; S.wrongs++; S.lock = t + LOCK;                        // S8 (a score can go below 0)
        g.last = { type: 'wrong', s: s, id: id, t: t };
        if (S.bot) S.plan = plan(g, S.lock);                             // S12: a fresh try after the lock
        return 'wrong';
    }
    function timeUp(g, t) {
        var R = g.round;
        g.queue.push(g.queue.shift());                                   // S10: the clue goes to the bottom, the card stays
        g.phase = 'miss'; g.until = t + MISS;
        g.last = { type: 'miss', id: R.card, t: t };
    }
    /** run everything due up to t, in time order; returns the events [{ type, s, id, t, res }] */
    function step(g, t) {
        var ev = [];
        for (var guard = 0; guard < 500; guard++) {
            if (g.phase === 'clue') {
                var R = g.round, due = R.end, who = -1;
                for (var s = 1; s < g.seats.length; s++) { var P = g.seats[s].plan; if (P && P.at < due) { due = P.at; who = s; } }
                if (due > t) break;
                if (who < 0) { timeUp(g, due); ev.push({ type: 'miss', id: R.card, t: due }); continue; }
                var B = g.seats[who], pl = B.plan, pick = R.card;
                B.plan = null;
                if (pl.wrong) { var o = g.board.filter(function (x) { return x && x !== R.card; }); if (o.length) pick = o[Math.floor(g.rnd() * o.length)]; }
                var res = tap(g, who, pick, pl.at);
                if (res === 'guard' || res === 'lock') B.plan = { at: Math.max(B.lock, B.tap + GUARD), wrong: false };
                ev.push({ type: 'bot', s: who, id: pick, t: pl.at, res: res });
            } else if (g.phase === 'back' || g.phase === 'miss') {
                if (g.until > t) break;
                var at = g.until; begin(g, at); ev.push({ type: g.phase === 'over' ? 'over' : 'round', t: at });
            } else break;
        }
        return ev;
    }
    /** ▸ on the card back: on to the next round now */
    function next(g, t) { if (g.phase !== 'back' && g.phase !== 'miss') return false; begin(g, t); return true; }
    /** S11 places, 1-based, by seat */
    function places(g) {
        return g.seats.map(function (S) {
            var p = 1; g.seats.forEach(function (O) { if (O.score > S.score || (O.score === S.score && O.wrongs < S.wrongs)) p++; });
            return p;
        });
    }
    /** the look-alike slot next to slot i on Hard (the pair-mate), else -1 */
    function mate(g, i) { return g.lv === 3 ? i ^ 1 : -1; }

    return { EN_SHARE: EN_SHARE, EN_OPT: EN_OPT, BOARD: BOARD, ROW: ROW, BLUR: BLUR, ROUND: ROUND, LOCK: LOCK, GUARD: GUARD, BACK: BACK, MISS: MISS, BOT_T: BOT_T, BOT_WRONG: BOT_WRONG,
        rng: rng, create: create, start: start, tap: tap, step: step, next: next, places: places, mate: mate };
});
