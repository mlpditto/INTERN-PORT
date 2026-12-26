/* 🃏 Liar's Ledger — the rules, pure (owner pick 2026-12-01, docs/NEXT-GAMES-PLAN.md §9: a bluffing game about a hidden total, our own
   name, rules and drawings). Rules only: the page and the room referee use this file in later PRs.
   2–9 seats, empty seats get bots. Owner 2026-12-26: a friends room holds up to 9. Practice chips stay 2–6. Everyone has ❤ LIVES. A round: every seat still in gets CARDS hidden cards (0…MAX), sees only its own.
   From the starter, in turn, a seat either SAYS a number n — "the cards on the table add up to at least n", higher than the last one —
   or calls 🤥 Liar on the last claim. Then every card turns: total ≥ n → the caller loses a ❤, else the claimer does.
   The loser starts the next round (out → the next seat still in). ❤ 0 = out. The last seat in wins.
   Out of time: the seat says one more than the last claim (or 1).
   The file keeps what everyone has said this round (g.talk), so the bots, like people, read the others from what they said.
   The same file runs on the page (window.LiarRules) and in functions/ (the room referee).
   Tuning (2026-12-01, 600–1000 bot games a cell): 3 cards · 0–5 · ❤ 3 kept — 2 cards made 🧠 barely better than 🥄🥄 at 2 seats; ❤ 2 is
   shorter but the levels stay the same. 4 seats: Easy vs 3 Medium 3 %, Hard vs 3 Medium 39 %, Medium vs 3 Hard 15 % (fair 25 %);
   2 seats Hard 70 %, 6 seats Hard 27 % (fair 17 %). A game: 2 seats ≈ 4 rounds · 26 turns, 4 seats ≈ 10 rounds · 96 turns,
   6 seats ≈ 16 rounds · 200 turns (most of them bots). Seat order is fair (the first seat wins its share). */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.LiarRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var MIN = 2, MAX_SEATS = 9, CARDS = 3, MAXV = 5, LIVES = 3;
    function rand(g) {   // mulberry32; the state is one number in g.rs, so a game can be stored and go on
        g.rs = (g.rs + 0x6D2B79F5) >>> 0; var t = g.rs;
        t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    /** a new game: players = [{ id, name, bot, level }], 2–9 of them; seed = any whole number; opt = { cards, max, lives } for tuning */
    function create(players, seed, opt) {
        var n = players.length; if (n < MIN || n > MAX_SEATS) throw new Error('2–9 seats');
        opt = opt || {};
        var g = { n: n, rs: (seed >>> 0) || 1, cards: opt.cards || CARDS, max: opt.max || MAXV, lives: opt.lives || LIVES, round: 0, phase: '', hist: [],
            players: players.map(function (p) { return { id: p.id, name: p.name, bot: !!p.bot, level: p.level || 1, lives: opt.lives || LIVES, hand: [] }; }) };
        g.players.forEach(function (p) { p.mood = 0.85 + rand(g) * 0.3; });   // 🤖 each bot's own nerve, so two bots of a level do not play alike
        deal(g, Math.floor(rand(g) * n));
        return g;
    }
    function inGame(g, s) { return g.players[s].lives > 0; }
    function alive(g) { var a = []; for (var s = 0; s < g.n; s++) if (inGame(g, s)) a.push(s); return a; }
    function nextIn(g, s) { for (var k = 1; k <= g.n; k++) { var t = (s + k) % g.n; if (inGame(g, t)) return t; } return s; }
    function deal(g, starter) {
        g.round++; g.phase = 'talk'; g.res = null; g.talk = []; g.claim = null;
        g.players.forEach(function (p, s) { p.hand = []; if (inGame(g, s)) for (var i = 0; i < g.cards; i++) p.hand.push(Math.floor(rand(g) * (g.max + 1))); });
        g.turn = inGame(g, starter) ? starter : nextIn(g, starter); g.starter = g.turn;
    }
    /** the cards on the table, and the most they could add up to */
    function tableCards(g) { return alive(g).length * g.cards; }
    function top(g) { return tableCards(g) * g.max; }
    function total(g) { var t = 0; g.players.forEach(function (p, s) { if (inGame(g, s)) p.hand.forEach(function (c) { t += c; }); }); return t; }
    /** the smallest number seat s may say now */
    function minSay(g) { return g.claim ? g.claim.n + 1 : 1; }
    function canSay(g, s, n) { return g.phase === 'talk' && g.turn === s && n === Math.floor(n) && n >= minSay(g) && n <= top(g); }
    function canCall(g, s) { return g.phase === 'talk' && g.turn === s && !!g.claim; }
    /** seat s says "at least n" */
    function say(g, s, n, auto) {
        n = Number(n); if (!canSay(g, s, n)) return false;
        g.claim = { n: n, by: s }; g.talk.push({ by: s, n: n, auto: !!auto }); g.turn = nextIn(g, s);
        return true;
    }
    /** seat s calls 🤥 Liar on the last claim */
    function call(g, s) {
        if (!canCall(g, s)) return false;
        var t = total(g), c = g.claim, loser = t >= c.n ? s : c.by;
        g.players[loser].lives--;
        g.res = { round: g.round, claim: c.n, claimer: c.by, caller: s, total: t, loser: loser, out: g.players[loser].lives <= 0, truth: t >= c.n,
            hands: g.players.map(function (p) { return p.hand.slice(); }), talk: g.talk.slice() };
        g.hist.push({ round: g.round, claim: c.n, claimer: c.by, caller: s, total: t, loser: loser, says: g.talk.length });
        if (g.players[loser].lives <= 0) g.players[loser].outAt = g.hist.length;   // the round it went out (for the ranking)
        g.phase = 'show';
        return true;
    }
    /** out of time: one more than the last claim (or 1); when even the top is said, the claim is called */
    function timeout(g) {
        if (g.phase !== 'talk') return false;
        var s = g.turn, n = minSay(g);
        if (n <= top(g)) return say(g, s, n, true);
        return call(g, s);
    }
    /** after the cards are shown: the next round, or the end */
    function next(g) {
        if (g.phase !== 'show') return false;
        var a = alive(g);
        if (a.length <= 1) { g.phase = 'end'; g.winner = a[0]; return true; }
        deal(g, g.res.loser);
        return true;
    }
    /** seats, best first: the winner, then the later a seat went out the better */
    function ranking(g) {
        return g.players.map(function (p, s) { return s; }).sort(function (a, b) {
            var A = g.players[a].lives > 0 ? 1e9 : g.players[a].outAt, B = g.players[b].lives > 0 ? 1e9 : g.players[b].outAt;
            return B - A || a - b;
        });
    }

    // ---- 🤖 bots: they see what a person sees — their own cards, how many cards are on the table, every claim of this round, the past rounds
    /** P(sum of k cards, each 0…max uniform, ≥ x) — exact, by counting */
    var memo = {};
    function tail(k, max, x) {
        if (x <= 0) return 1; if (x > k * max) return 0;
        var key = k + ':' + max, d = memo[key];
        if (!d) {
            d = [1];
            for (var i = 0; i < k; i++) { var nd = []; for (var a = 0; a < d.length; a++) for (var v = 0; v <= max; v++) nd[a + v] = (nd[a + v] || 0) + d[a] / (max + 1); d = nd; }
            for (var j = d.length - 2; j >= 0; j--) d[j] += d[j + 1];   // → P(sum ≥ j)
            memo[key] = d;
        }
        return d[x] || 0;
    }
    /** the chances of one seat's hand sum 0…cards·max (uniform cards) */
    function handDist(g) { var d = [1]; for (var i = 0; i < g.cards; i++) { var nd = []; for (var a = 0; a < d.length; a++) for (var v = 0; v <= g.max; v++) nd[a + v] = (nd[a + v] || 0) + d[a] / (g.max + 1); d = nd; } return d; }
    function conv(a, b) { var o = []; for (var i = 0; i < a.length; i++) if (a[i]) for (var j = 0; j < b.length; j++) o[i + j] = (o[i + j] || 0) + a[i] * b[j]; for (var k = 0; k < o.length; k++) o[k] = o[k] || 0; return o; }
    function mineOf(g, s) { return g.players[s].hand.reduce(function (a, b) { return a + b; }, 0); }
    /** 🧠 what seat s believes each other seat holds, from what it said this round: a seat that jumps to n most likely thought n was safe
        from its own hand (its hand made P(table ≥ n) ≥ ½); a step of one says little. Returns the chances of the table total. */
    function belief(g, s) {
        var H = handDist(g), k = tableCards(g) - g.cards, tot = [1];
        alive(g).forEach(function (o) {
            if (o === s) return;
            var post = H.slice(), kOther = tableCards(g) - g.cards;
            g.talk.forEach(function (t, i) {
                if (t.by !== o || t.auto) return;
                var prev = i ? g.talk[i - 1].n : 0, jump = t.n - prev;
                if (jump <= 1) return;   // the smallest step: no news
                for (var h = 0; h < post.length; h++) post[h] *= tail(kOther, g.max, t.n - h) >= 0.5 ? 1 : 0.25;   // 0.25: a bluff is possible
            });
            var z = post.reduce(function (a, b) { return a + b; }, 0) || 1;
            tot = conv(tot, post.map(function (x) { return x / z; }));
        });
        return tot;
    }
    /** P(the table holds at least n) as seat s sees it */
    function chance(g, s, n) {
        var mine = mineOf(g, s);
        if (g.players[s].level >= 3) { var t = belief(g, s), q = 0; for (var i = Math.max(0, n - mine); i < t.length; i++) q += t[i]; return Math.min(1, q); }
        return tail(tableCards(g) - g.cards, g.max, n - mine);
    }
    /** 🥄🥄 the plain rule: call a claim that looks unlikely; else jump to the highest n that still looks likely (a few steps at most) */
    function plainMove(g, s, want, bar, hand) {
        var min = minSay(g), k = tableCards(g) - g.cards, mine = hand != null ? hand : mineOf(g, s), P = function (n) { return tail(k, g.max, n - mine); };
        if (min > top(g)) return { call: true };
        if (g.claim && P(g.claim.n) < bar) return { call: true };
        var n = min; while (n + 1 <= top(g) && n + 1 - min < 4 && P(n + 1) >= want) n++;
        return { say: n };
    }
    /** 🧠 one step ahead: for "call" and for each n it could say, imagine the hidden cards many times (weighted by what each seat said)
        and how the next seat — playing the plain rule — would answer; take the move that loses a ❤ least often */
    function smartMove(g, s) {
        var min = minSay(g), mine = mineOf(g, s), nx = (function () { for (var k = 1; k <= g.n; k++) { var t = (s + k) % g.n; if (g.players[t].lives > 0) return t; } return s; })();
        var H = handDist(g), others = alive(g).filter(function (o) { return o !== s; }), K = 160, mood = g.players[s].mood;
        // each other seat's hand-sum chances from what it said (as in belief)
        var post = {};
        others.forEach(function (o) {
            var d = H.slice(), kO = tableCards(g) - g.cards;
            g.talk.forEach(function (t, i) { if (t.by !== o || t.auto) return; var prev = i ? g.talk[i - 1].n : 0; if (t.n - prev <= 1) return; for (var h = 0; h < d.length; h++) d[h] *= tail(kO, g.max, t.n - h) >= 0.6 ? 1 : 0.3; });
            var z = d.reduce(function (x, y) { return x + y; }, 0) || 1; post[o] = d.map(function (x) { return x / z; });
        });
        function draw(d) { var r = rand(g), c = 0; for (var h = 0; h < d.length; h++) { c += d[h]; if (r <= c) return h; } return d.length - 1; }
        var cand = []; for (var n = min; n <= Math.min(top(g), min + 6); n++) cand.push(n);
        var lose = { call: 0 }, total = 0; cand.forEach(function (n) { lose[n] = 0; });
        for (var k = 0; k < K; k++) {
            var hs = {}, sum = mine; others.forEach(function (o) { hs[o] = draw(post[o]); sum += hs[o]; });
            if (g.claim && sum >= g.claim.n) lose.call++;
            cand.forEach(function (n) {
                if (nx === s) return;
                var save = g.claim; g.claim = { n: n, by: s };   // what the next seat would do after I say n
                var m = plainMove(g, nx, 0.6, 0.38, hs[nx]); g.claim = save;
                if (m.call && sum < n) lose[n]++;   // called and my n was too high
            });
            total++;
        }
        var best = g.claim ? 'call' : null, bv = g.claim ? lose.call / total : 2;
        cand.forEach(function (n) { var v = lose[n] / total + (n - min) * 0.004 / mood; if (v < bv - 1e-9) { bv = v; best = n; } });   // ties: the smaller step
        return best === 'call' ? { call: true } : { say: best };
    }
    /** a bot's move: { say: n } or { call: true } — 🥄 1 rough, 🥄🥄 2 counts its odds, 🧠 3 reads the claims and thinks one step ahead */
    function botMove(g, s) {
        var lv = g.players[s].level || 1, min = minSay(g);
        if (min > top(g)) return { call: true };
        if (lv <= 1) {
            var p = g.claim ? tail(tableCards(g) - g.cards, g.max, g.claim.n - mineOf(g, s)) : 1;
            if (g.claim && (p < 0.3 || rand(g) < 0.12)) return { call: true };
            return { say: Math.min(top(g), min + Math.floor(rand(g) * 3)) };
        }
        if (lv === 2) { var md = g.players[s].mood; return plainMove(g, s, 0.6 / md, 0.38 * md); }
        return smartMove(g, s);
    }

    return { MIN: MIN, MAX: MAX_SEATS, CARDS: CARDS, MAXV: MAXV, LIVES: LIVES, create: create, alive: alive, tableCards: tableCards, top: top, total: total,
        minSay: minSay, canSay: canSay, canCall: canCall, say: say, call: call, timeout: timeout, next: next, ranking: ranking, botMove: botMove, chance: chance, tail: tail, rand: rand };
});
