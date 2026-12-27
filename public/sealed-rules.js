/* 💰 Sealed Bid — the rules, pure (owner pick 2026-11-30, docs/NEXT-GAMES-PLAN.md §8: a game-show sealed-bid auction, our own
   name, rules and drawings). Rules only: the page and the room referee use this file in later PRs.
   3–9 seats, empty seats get bots. Owner 2026-12-26: a friends room holds up to 9. Practice chips stay 3–6. Everyone starts with the same 💰 chips. 8 prizes ⭐ 1 1 2 3 3 4 5 6 in a shuffled order, one a
   round; everyone also sees the next one. Each round all seats bid in secret at the same time, 0 up to their chips (out of time = 0).
   The one top bid takes the prize (and anything rolled over) and pays its bid; the others pay nothing.
   💥 A tie at the top: every tied seat pays its bid, nobody takes it, the prize rolls over onto the next one.
   Everyone bids 0: the prize rolls over too. A roll-over left after the last prize is lost.
   After 8 prizes the seat(s) with the most 💰 left get ⭐ +BONUS. Most ⭐ wins; a tie goes to more 💰 left.
   Stars are the score of one game only: no pts and no beri (owner 2026-11-30).
   Every bid of a round is shown after the round (g.hist), so the bots, like people, read the others from what they did.
   The same file runs on the page (window.SealedRules) and in functions/ (the room referee).
   Tuning (2026-11-30, 1500–3000 bot games a cell, 4 seats unless said; fair share 25 %):
   · 💰 25 · ⭐ +3 chosen. 20 💰 let 🥄 Easy win 28–34 % against 🥄🥄 Medium (no better than Medium); 25 → 17 %; 30 → 5–7 %.
   · ⭐ +3 changes the winner in 24 % of the games (+2: 15 %, +4: 33 %): saving 💰 is a real second aim, not the main one.
   · 🧠 Hard first fought itself (all at "one more than the obvious", 13/13/13 ties) and lost 45 % to one Medium at 6 seats.
     Now: its own mood, a 💰 pace (≤ 1.6 × fair share until the last prize) and a random pick among bids within 1 ⭐ of the best.
     Hard vs 3 Medium 38 % · Medium vs 3 Hard 22 % · Easy vs 3 Medium 17 %; 3/5/6 seats Hard 52/32/25 % (fair 33/20/17).
   · A person who always pays k 💰 per ⭐ against 3 Hard: k = 1 10 %, 2 36 %, 3 27 %, 4 7 % — the best fixed rule beats the bots
     a little, there is no sure way. A tie at the top happens in about 1 round of 4. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.SealedRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var PACE = 1.6, NEAR = 1, MIN = 3, MAX = 9, PRIZES = [1, 1, 2, 3, 3, 4, 5, 6], CHIPS = 25, BONUS = 3;
    function rand(g) {   // mulberry32; the state is one number in g.rs, so a game can be stored and go on
        g.rs = (g.rs + 0x6D2B79F5) >>> 0; var t = g.rs;
        t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function shuffle(g, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand(g) * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

    /** a new game: players = [{ id, name, bot, level }], 3–9 of them; seed = any whole number; opt = { chips, bonus } for tuning only */
    function create(players, seed, opt) {
        var n = players.length; if (n < MIN || n > MAX) throw new Error('3–9 seats');
        opt = opt || {};
        var chips = opt.chips != null ? opt.chips : CHIPS;
        var g = { n: n, rs: (seed >>> 0) || 1, chips0: chips, bonusStars: opt.bonus != null ? opt.bonus : BONUS, round: 1, pot: 0, phase: 'bid', hist: [], res: null,
            players: players.map(function (p) { return { id: p.id, name: p.name, bot: !!p.bot, level: p.level || 1, chips: chips, stars: 0, bonus: 0 }; }) };
        g.order = shuffle(g, PRIZES.slice()); if (opt.pace || opt.near != null) g.tune = { pace: opt.pace, near: opt.near };   // tuning runs only
        g.players.forEach(function (p) { p.mood = 0.8 + rand(g) * 0.4; });   // 🤖 each bot's own taste for risk, so two bots of a level do not bid alike
        g.bids = players.map(function () { return null; });
        return g;
    }
    function rounds(g) { return g.order.length; }
    /** the prize now (without the roll-over), and the one after it (0 = none) */
    function prize(g) { return g.order[g.round - 1]; }
    function nextPrize(g) { return g.round < g.order.length ? g.order[g.round] : 0; }
    /** what the round is worth now: the prize + the roll-over */
    function stake(g) { return prize(g) + g.pot; }
    function canBid(g, s, v) { return g.phase === 'bid' && s >= 0 && s < g.n && g.bids[s] === null && v === Math.floor(v) && v >= 0 && v <= g.players[s].chips; }
    /** seat s seals bid v: true when taken. When the last seat bids, the round is resolved */
    function bid(g, s, v) {
        v = Number(v); if (!canBid(g, s, v)) return false;
        g.bids[s] = v;
        if (g.bids.every(function (b) { return b !== null; })) resolve(g);
        return true;
    }
    /** out of time: every seat that has not bid bids 0 */
    function timeout(g) { if (g.phase !== 'bid') return false; for (var s = 0; s < g.n; s++) if (g.bids[s] === null) g.bids[s] = 0; resolve(g); return true; }
    function waiting(g) { var w = []; for (var s = 0; s < g.n; s++) if (g.bids[s] === null) w.push(s); return w; }
    function resolve(g) {
        var b = g.bids.slice(), top = Math.max.apply(null, b), at = [], s;
        for (s = 0; s < g.n; s++) if (b[s] === top) at.push(s);
        var res = { round: g.round, prize: prize(g), pot: g.pot, stake: stake(g), bids: b, top: top, win: -1, tie: [], lost: 0,
            fair: g.players.map(function (p, i) { return fair(g, i); }) };   // each seat's fair share before paying: the bots read boldness from it
        if (top > 0 && at.length === 1) {
            res.win = at[0]; g.players[at[0]].chips -= top; g.players[at[0]].stars += res.stake; g.pot = 0;
        } else {
            if (top > 0) { res.tie = at; at.forEach(function (x) { g.players[x].chips -= top; }); }
            g.pot = res.stake;
            if (g.round >= g.order.length) { res.lost = g.pot; g.pot = 0; }
        }
        g.hist.push(res); g.res = res; g.phase = 'show';
    }
    /** after the round is shown: the next round, or the end (bonus, then ranking) */
    function next(g) {
        if (g.phase !== 'show') return false;
        if (g.round < g.order.length) { g.round++; g.bids = g.players.map(function () { return null; }); g.res = null; g.phase = 'bid'; return true; }
        var most = Math.max.apply(null, g.players.map(function (p) { return p.chips; }));
        g.players.forEach(function (p) { p.bonus = most > 0 && p.chips === most ? g.bonusStars : 0; });
        g.final = g.players.map(function (p) { return p.stars + p.bonus; });
        g.phase = 'end';
        return true;
    }
    /** seats, best first: ⭐ with the bonus, then 💰 left, then the seat */
    function ranking(g) {
        var f = g.final || g.players.map(function (p) { return p.stars; });
        return g.players.map(function (p, i) { return i; }).sort(function (a, b) { return f[b] - f[a] || g.players[b].chips - g.players[a].chips || a - b; });
    }
    /** the seats that share first place (a tie on ⭐ and 💰) */
    function winners(g) { var r = ranking(g), f = g.final || []; return r.filter(function (s) { return f[s] === f[r[0]] && g.players[s].chips === g.players[r[0]].chips; }); }

    // ---- 🤖 bots: they see what a person sees — the prize, the next one, everyone's 💰 and ⭐, and every bid shown so far ----------
    function left(g) {   // ⭐ still to come, this round included, with the roll-over
        var t = g.pot; for (var i = g.round - 1; i < g.order.length; i++) t += g.order[i]; return t;
    }
    function fair(g, s) { return g.players[s].chips * stake(g) / Math.max(1, left(g)); }   // a share of my 💰 as big as this round's share of the ⭐ left
    function ratios(g, s) {   // how hard seat s has bid against its fair share in the rounds everyone saw, with a few guesses for a start
        var r = [0.5, 1, 1.5, 2]; g.hist.forEach(function (h) { if (h.fair && h.fair[s] > 0.5) r.push(h.bids[s] / h.fair[s], h.bids[s] / h.fair[s]); });
        return r;
    }
    function pace(g) { return g.tune && g.tune.pace || PACE; }
    function clamp(g, s, v) { return Math.max(0, Math.min(g.players[s].chips, Math.round(v))); }
    /** 🧠 level 3: imagine the others' bids many times from how they bid so far, then take the bid worth the most ⭐:
        a win brings the stake; a paid chip costs the ⭐ it could still buy later (the ⭐ after this one ÷ all 💰 on the table,
        so nothing on the last prize); on the last two prizes keeping the most 💰 brings the bonus. */
    function smartBid(g, s) {
        var c = g.players[s].chips, v = stake(g), o, k, b, all = 0, others = 0, R = [], K = 90, tops = [];
        for (o = 0; o < g.n; o++) { all += g.players[o].chips; if (o !== s) { R[o] = ratios(g, o); others = Math.max(others, g.players[o].chips); } }
        var chip = (left(g) - v) / Math.max(1, all);
        for (k = 0; k < K; k++) {
            var top = 0;
            for (o = 0; o < g.n; o++) if (o !== s) { var r = R[o][Math.floor(rand(g) * R[o].length)]; top = Math.max(top, clamp(g, o, fair(g, o) * r * (0.8 + rand(g) * 0.4))); }
            tops.push(top);
        }
        var late = g.round >= g.order.length - 1;
        function keep(x) { return !late ? 0 : x > others ? g.bonusStars : x === others ? g.bonusStars / 2 : 0; }
        var best = -1e9, evs = [];
        var cap = g.round >= g.order.length ? c : Math.min(c, Math.ceil(fair(g, s) * pace(g)));   // pace the 💰 over the game: an all-in fight early leaves the late prizes to anyone patient
        for (b = 0; b <= cap; b++) {
            var ev = 0;
            for (k = 0; k < K; k++) {
                var t = tops[k];
                if (b > t) ev += v * g.players[s].mood - b * chip + keep(c - b);
                else if (b === t && b > 0) ev += -b * chip + keep(c - b);
                else ev += keep(c);
            }
            evs.push(ev / K); if (ev / K > best) best = ev / K;
        }
        var near = []; for (b = 0; b <= cap; b++) if (evs[b] >= best - (g.tune && g.tune.near != null ? g.tune.near : NEAR)) near.push(b);   // any bid nearly as good: people cannot read a bot that is not always the same
        return near[Math.floor(rand(g) * near.length)];
    }
    /** a bot's bid: 🥄 level 1 bids about the prize with noise, 🥄🥄 2 a share of its 💰 by the ⭐ left, 🧠 3 reads the others (smartBid) */
    function botBid(g, s) {
        var lv = g.players[s].level || 1, v = stake(g);
        if (lv <= 1) return clamp(g, s, v * (0.5 + rand(g) * 1.0));
        if (lv === 2) return clamp(g, s, fair(g, s) * g.players[s].mood * (0.9 + rand(g) * 1.0));
        return smartBid(g, s);
    }

    return { MIN: MIN, MAX: MAX, PRIZES: PRIZES, CHIPS: CHIPS, BONUS: BONUS, create: create, rounds: rounds, prize: prize, nextPrize: nextPrize, stake: stake,
        canBid: canBid, bid: bid, timeout: timeout, waiting: waiting, next: next, ranking: ranking, winners: winners, botBid: botBid, fair: fair, rand: rand };
});
