/* ♟ Blind Grid — the rules, pure (owner approved 2026-12-03, docs/features/blind-grid.md; our own name, rules and drawings).
   Two sides on a 5 × 5 board: side 0 = you 🔵, side 1 = the bot 🟠. 12 rounds; each round both pick one empty square in secret,
   optionally with 🛡 (2 each). Different squares: each takes its own. The same square: a 🧱 wall, unless only one side used 🛡 —
   that side takes it. A 🛡 that was turned on is spent, clash or not. Out of time: the tapped square (or a random empty one), never
   with 🛡. After round 12 the score is the largest group of own squares joined up / down / left / right; higher wins, then more
   squares in total, then 🤝 a draw. No pts, no beri.
   The bot never sees the other side's pick: botPick(view(g, side), level, rnd) gets the board, the 🛡 counts and the round only.
   Stage 1 (scripts/grid-rules-check.cjs, 3000 bot games a pairing, 2026-12-03) — drafted numbers kept: 5 × 5 · 12 rounds · 🛡 2 · 20 s.
   Results, win / draw / loss % of the first-named bot (sides swapped every other game):
     Hard vs Medium 81.9 / 4.1 / 14.0 · Medium vs Easy 87.3 / 7.0 / 5.7 · Hard vs Easy 100.0 / 0.0 / 0.0
   → rule 18 met (🧠 > 🥄🥄 ≥ 60 %, 🥄🥄 > 🥄 ≥ 70 %, draws ≤ 10 %). Same-level games draw a lot (not a target, for the owner):
     Medium vs Medium 19.2 / 61.1 / 19.7 · Hard vs Hard 4.5 / 91.6 / 3.9 — two careful players often end with equal groups and totals.
   The same file can run in functions/ later (a room referee). window.GridRules. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.GridRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var SIZE = 5, ROUNDS = 12, SHIELDS = 2, TURN = 20, EMPTY = 0, WALL = 3;
    var COLS = 'ABCDE';
    function rand(g) {   // mulberry32; the state is one number in g.rs, so a game can be stored and go on
        g.rs = (g.rs + 0x6D2B79F5) >>> 0; var t = g.rs;
        t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    /** a random-number function of its own (bots, tests): seeded */
    function rng(seed) { var s = { rs: (seed >>> 0) || 1 }; return function () { return rand(s); }; }
    /** 'C3' for a square index (column letter, row number) */
    function label(i, n) { n = n || SIZE; return COLS.charAt(i % n) + (Math.floor(i / n) + 1); }
    function own(side) { return side + 1; }   // the board value of a side: 1 = 🔵 you, 2 = 🟠 bot
    /** the squares next to i (up / down / left / right only) */
    function near(i, n) {
        n = n || SIZE; var r = Math.floor(i / n), c = i % n, out = [];
        if (r > 0) out.push(i - n); if (r < n - 1) out.push(i + n); if (c > 0) out.push(i - 1); if (c < n - 1) out.push(i + 1);
        return out;
    }
    /** every group of value v on the board: [[cells]], joined orthogonally (diagonals do not join) */
    function groups(board, v, n) {
        n = n || Math.round(Math.sqrt(board.length)); var seen = {}, out = [];
        for (var i = 0; i < board.length; i++) {
            if (board[i] !== v || seen[i]) continue;
            var g = [], st = [i]; seen[i] = 1;
            while (st.length) { var x = st.pop(); g.push(x); near(x, n).forEach(function (y) { if (board[y] === v && !seen[y]) { seen[y] = 1; st.push(y); } }); }
            out.push(g.sort(function (a, b) { return a - b; }));
        }
        return out;
    }
    /** the largest group of value v: { n, cells } (the first found when two are as big) */
    function largest(board, v) { var best = { n: 0, cells: [] }; groups(board, v).forEach(function (g) { if (g.length > best.n) best = { n: g.length, cells: g }; }); return best; }
    function total(board, v) { var k = 0; for (var i = 0; i < board.length; i++) if (board[i] === v) k++; return k; }
    function empties(board) { var out = []; for (var i = 0; i < board.length; i++) if (board[i] === EMPTY) out.push(i); return out; }

    /** a new game; opt = { size, rounds, shields } for tuning */
    function create(seed, opt) {
        opt = opt || {};
        var n = opt.size || SIZE, rounds = opt.rounds || ROUNDS, sh = opt.shields == null ? SHIELDS : opt.shields;
        if (rounds * 2 > n * n - 1) throw new Error('too many rounds for the board');   // ≥ 1 empty square always (rule 3)
        var g = { n: n, rounds: rounds, round: 1, board: [], shields: [sh, sh], rs: (seed >>> 0) || 1, hist: [], over: false };
        for (var i = 0; i < n * n; i++) g.board.push(EMPTY);
        // 🥄 Easy's plan: 🛡 on in two random rounds (rule 14)
        var a = 1 + Math.floor(rand(g) * rounds), b = a; while (b === a) b = 1 + Math.floor(rand(g) * rounds);
        g.plan = [a, b];
        return g;
    }
    /** what a bot may see: the board, the 🛡 counts (mine first), the round. Never the other side's pick. */
    function view(g, side) {
        return { n: g.n, board: g.board.slice(), me: own(side), op: own(1 - side), shields: [g.shields[side], g.shields[1 - side]], round: g.round, rounds: g.rounds, plan: g.plan.slice() };
    }
    function canPick(g, side, sq, sh) { return !g.over && sq >= 0 && sq < g.board.length && sq === Math.floor(sq) && g.board[sq] === EMPTY && (!sh || g.shields[side] > 0); }
    /** out of time (rule 10): the tapped square if it is still empty, else a random empty one; never with 🛡 */
    function autoPick(g, tapped) {
        if (tapped != null && g.board[tapped] === EMPTY) return { sq: tapped, sh: false, auto: true };
        var e = empties(g.board); return { sq: e[Math.floor(rand(g) * e.length)], sh: false, auto: true };
    }
    /** both picks are in: settle the round (rule 8–9). picks = [{ sq, sh, auto }, { sq, sh, auto }]. Returns the round's record or null. */
    function play(g, p0, p1) {
        var ps = [p0, p1];
        if (g.over || !ps.every(function (p, s) { return p && canPick(g, s, p.sq, p.sh && !p.auto); })) return null;
        var sh = ps.map(function (p) { return !!p.sh && !p.auto; });   // the clock never spends a 🛡
        sh.forEach(function (on, s) { if (on) g.shields[s]--; });      // spent, clash or not
        var rec = { round: g.round, sq: [p0.sq, p1.sq], sh: sh, auto: [!!p0.auto, !!p1.auto], took: [false, false], wall: null, out: ['', ''] };
        if (p0.sq !== p1.sq) {
            g.board[p0.sq] = own(0); g.board[p1.sq] = own(1); rec.took = [true, true]; rec.out = ['t', 't'];
        } else if (sh[0] !== sh[1]) {
            var w = sh[0] ? 0 : 1; g.board[p0.sq] = own(w); rec.took[w] = true; rec.out[w] = 's'; rec.out[1 - w] = 'x';
        } else {
            g.board[p0.sq] = WALL; rec.wall = p0.sq; rec.out = ['c', 'c'];
        }
        g.hist.push(rec);
        if (g.round >= g.rounds) g.over = true; else g.round++;
        return rec;
    }
    /** the score (rule 11–12): { score: [a, b], total: [a, b], win: 0 | 1 | -1 (🤝), groups: [cells of each largest] } */
    function result(g) {
        var L = [largest(g.board, 1), largest(g.board, 2)], T = [total(g.board, 1), total(g.board, 2)];
        var win = L[0].n !== L[1].n ? (L[0].n > L[1].n ? 0 : 1) : T[0] !== T[1] ? (T[0] > T[1] ? 0 : 1) : -1;
        return { score: [L[0].n, L[1].n], total: T, win: win, groups: [L[0].cells, L[1].cells] };
    }
    /** a side's game_plays code for a round: t took · c clash 🧱 · s won with 🛡 · x lost to their 🛡 · o out of time */
    function code(rec, side) { return rec.auto[side] ? 'o' : rec.out[side]; }

    // ---- 🤖 the bots -------------------------------------------------------------------------------------------------------------
    /** for each empty square: the size of v's group through it if v took it, and the largest after (max with the largest now) */
    function reach(board, v, n) {
        var id = {}, size = [], gs = groups(board, v, n), L = 0;
        gs.forEach(function (g, k) { size[k] = g.length; if (g.length > L) L = g.length; g.forEach(function (x) { id[x] = k; }); });
        var out = {};
        empties(board).forEach(function (i) {
            var seen = {}, s = 1, joins = 0;
            near(i, n).forEach(function (y) { var k = id[y]; if (k != null && !seen[k]) { seen[k] = 1; s += size[k]; joins++; } });
            out[i] = { through: s, after: Math.max(L, s), gain: Math.max(L, s) - L, joins: joins };
        });
        return { L: L, at: out };
    }
    function free(board, i, n) { var k = 0; near(i, n).forEach(function (y) { if (board[y] === EMPTY) k++; }); return k; }
    function pickOf(list, rnd) { return list[Math.floor(rnd() * list.length)]; }
    function best(list, val) { var b = -Infinity, out = []; list.forEach(function (x) { var v = val(x); if (v > b + 1e-9) { b = v; out = [x]; } else if (Math.abs(v - b) <= 1e-9) out.push(x); }); return out; }
    /** 🥄🥄 Medium's squares: the ones that grow its own largest group most */
    function greedy(v, side) { var R = reach(v.board, side, v.n), e = empties(v.board); return { R: R, set: best(e, function (i) { return R.at[i].after; }) }; }

    /** a bot's pick from what it may see (view), level 1–3, rnd() in [0, 1) → { sq, sh } */
    function botPick(v, level, rnd) {
        rnd = rnd || Math.random;
        var e = empties(v.board), n = v.n, myS = v.shields[0];
        if (!e.length) return null;
        if (level <= 1) return { sq: pickOf(e, rnd), sh: myS > 0 && v.plan.indexOf(v.round) >= 0 };   // rule 14
        var mine = greedy(v, v.me), theirs = greedy(v, v.op);
        if (level === 2) {   // rule 15
            var sq = pickOf(mine.set, rnd);
            return { sq: sq, sh: myS > 0 && theirs.set.length < e.length && theirs.set.indexOf(sq) >= 0 };
        }
        return hard(v, rnd, e, n, mine.R, theirs);   // rule 16
    }
    /** how good a board is for side me against op with `left` rounds to go: the best group (its size and the empty squares around it,
        as many as there are rounds left), a little for the squares in total */
    function worth(board, me, op, left, n) {
        function f(v) {
            var b = 0, tot = 0;
            groups(board, v, n).forEach(function (g) {
                var fr = {}, k = 0; tot += g.length;
                g.forEach(function (x) { near(x, n).forEach(function (y) { if (board[y] === EMPTY && !fr[y]) { fr[y] = 1; k++; } }); });
                var w = g.length + FR * Math.min(k, left); if (w > b) b = w;
            });
            return b + 0.05 * tot;
        }
        return f(me) - f(op);
    }
    var FR = 0.45;
    /** 🥄🥄🥄 Hard 🧠 (rule 16): scores its own growth and the other side's best squares (it guesses them as 🥄🥄 would pick), so it
        grows, blocks (a square that would join two of their groups, or cut their best group off) or takes its second best when the
        best would clash; it spends 🛡 where taking a square both of them want matters most. It never sees the other pick. */
    function hard(v, rnd, e, n, R, T) {
        var myS = v.shields[0], opS = v.shields[1], left = v.rounds - v.round, me = v.me, op = v.op, B = v.board;
        var guess = T.set.length <= 10 ? T.set : [], PG = guess.length ? 0.85 : 0;
        var mineSet = greedy(v, me).set;
        function qSh(t) { return opS <= 0 ? 0 : mineSet.length < e.length && mineSet.indexOf(t) >= 0 ? 0.7 : 0.1; }   // will they 🛡 on t
        var shCost = left < myS ? 0 : 0.9 * (1 + left / v.rounds) / myS;   // a 🛡 is worth less as the rounds run out
        var top = null;
        e.forEach(function (s) {
            // the other side takes t (one of its guessed best squares), or I only see my own square land (the rest)
            var b1 = B.slice(); b1[s] = me; var alone = worth(b1, me, op, left, n), wall = B.slice(); wall[s] = WALL;
            var wWall = worth(wall, me, op, left, n), lose = B.slice(); lose[s] = op; var wLose = worth(lose, me, op, left, n);
            var spread = 0, pClash = guess.length ? (guess.indexOf(s) >= 0 ? PG / guess.length : 0) : 1 / e.length, q = qSh(s);
            guess.forEach(function (t) { if (t === s) return; var b2 = b1.slice(); b2[t] = op; spread += (PG / guess.length) * worth(b2, me, op, left, n); });
            var rest = 1 - PG - (guess.length ? 0 : pClash);
            [false, true].forEach(function (sh) {
                if (sh && myS <= 0) return;
                var clash = sh ? (1 - q) * alone + q * wWall : (1 - q) * wWall + q * wLose;
                var ev = spread + rest * alone + pClash * clash - (sh ? shCost : 0) + rnd() * 0.01;
                if (!top || ev > top.ev) top = { sq: s, sh: sh, ev: ev };
            });
        });
        return { sq: top.sq, sh: top.sh };
    }

    return { SIZE: SIZE, ROUNDS: ROUNDS, SHIELDS: SHIELDS, TURN: TURN, EMPTY: EMPTY, WALL: WALL, create: create, view: view, canPick: canPick, autoPick: autoPick,
        play: play, result: result, code: code, groups: groups, largest: largest, total: total, empties: empties, near: near, label: label, botPick: botPick, rand: rand, rng: rng, reach: reach };
});
