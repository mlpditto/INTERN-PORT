/* ◈ Mosaic Auction — the rules, pure (owner approved 2026-12-06, docs/features/mosaic-auction.md; our own open idea, our own name
   and theme). A game = 7 rounds (choose 20 s → bid 25 s → reveal 5 s) at a table of 6 · 7 · 8 seats; every seat starts
   with the same whole coins 1 ×3 · 2 ×3 · 3 ×2 · 5 ×1 · 10 ×1 = 30 (no change is given); one 3×3 board for everyone, 3 cells a shape:
       ● ▲ ■
       ■ ■ ●
       ▲ ▲ ●
   Doc rule → code: 1 ROUNDS / SEC · 2 SEATS · 3 COINS · 4 BOARD / LINES · 5 choose() · 6 bid() (a set of my own coins, total ≥ 1) ·
   7 settle() pays every sealed coin · 8 settle() (top bid wins one tile per chooser; equal top bids share, rounded down) ·
   9 closeChoose() (random shape) + settle() (no bid = 0 → bottom group) · 10 view().noCoins / warn · 11–14 view() (never who won,
   never others' bids or coins, never my own tiles before the end; the dearest winning price(s) of the round = Secret, revealed at
   the end; a shape nobody chose or bid on = No bids; a one-seat shape keeps its price like any other) · 15 LINES (all 8) ·
   16 layout() (≤ 3 a shape, most lines, ties → the first cells left → right, top → bottom) · 17–19 places() (bottom group → lines →
   cells → coins left; equal on all = a shared place 1, 2, 2, 4) · 20 view().over · 21–23 the bots: botChoose() / botBid() read ONLY a
   view() object (shapes locked, prices shown, their own coins) and always keep ≥ 1 coin for each round left.
   Bot tuning (scripts/mosaic-rules-check.cjs, MOSAIC_SIM=1 prints it; 2000 seeded games a cell, 6 seats, a shared 1st counts):
   🥄🥄🥄 Hard vs 5 Medium 39.2 % (25–50) · 🥄 Easy vs 5 Medium 4.0 % (≤ 15) · Medium vs 5 Medium 20.2 % · no bot 0-bid in 6000 games.
   window.MosaicRules (module.exports for the checks; functions/ can require it for the stage 2 room referee). */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.MosaicRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var ROUNDS = 7, SEATS = [6, 9], SEC = { choose: 20, bid: 25, reveal: 5 };   // owner 2026-12-26: a bot table holds up to 9
    var COINS = [1, 1, 1, 2, 2, 2, 3, 3, 5, 10];   // rule 3: 30 in whole coins
    var SHAPES = [{ k: 'circle', icon: '●', name: 'Circle', th: 'วงกลม', ko: '원' }, { k: 'triangle', icon: '▲', name: 'Triangle', th: 'สามเหลี่ยม', ko: '삼각형' },
        { k: 'square', icon: '■', name: 'Square', th: 'สี่เหลี่ยม', ko: '사각형' }];
    var BOARD = [0, 1, 2, 2, 2, 0, 1, 1, 0];   // rule 4: cell → shape (0 ● · 1 ▲ · 2 ■), row by row
    var LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];   // rule 15: 3 rows · 3 columns · 2 diagonals
    var CELLS = [0, 1, 2].map(function (sh) { return BOARD.map(function (x, i) { return x === sh ? i : -1; }).filter(function (i) { return i >= 0; }); });

    function rand(g) {   // mulberry32 in g.rs (seeded: the same seed = the same game for the same moves)
        g.rs = (g.rs + 0x6D2B79F5) >>> 0; var t = g.rs;
        t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function rng(seed) { var s = { rs: (seed >>> 0) || 1 }; return function () { return rand(s); }; }
    function sum(a) { var t = 0; for (var i = 0; i < a.length; i++) t += a[i]; return t; }

    // ---- the board (rules 4, 15, 16) ----------------------------------------------------------------------------------------------
    /** lines complete on a filled-cell list (booleans by cell) */
    function linesOf(filled) { var n = 0; LINES.forEach(function (l) { if (filled[l[0]] && filled[l[1]] && filled[l[2]]) n++; }); return n; }
    function combos(arr, k) {   // the k-subsets of arr, in order (arr sorted → lexicographic)
        var out = [];
        (function go(st, cur) { if (cur.length === k) { out.push(cur.slice()); return; } for (var i = st; i < arr.length; i++) { cur.push(arr[i]); go(i + 1, cur); cur.pop(); } })(0, []);
        return out;
    }
    var LAY = {};
    /** rule 16: tiles [●, ▲, ■] (any count; at most 3 a shape are laid, the rest are lost) → the layout with the most lines; equal
     *  layouts take the first cells left → right, top → bottom (the smallest sorted cell list). { cells: [shape | -1 ×9], lines, filled, lost } */
    function layout(tiles) {
        var t = [0, 1, 2].map(function (sh) { return Math.max(0, Math.min(3, tiles[sh] | 0)); }), key = t.join('');
        var lost = [0, 1, 2].map(function (sh) { return Math.max(0, (tiles[sh] | 0) - 3); });
        if (!LAY[key]) {
            var best = null;
            combos(CELLS[0], t[0]).forEach(function (a) {
                combos(CELLS[1], t[1]).forEach(function (b) {
                    combos(CELLS[2], t[2]).forEach(function (c) {
                        var cells = a.concat(b, c).sort(function (x, y) { return x - y; }), f = BOARD.map(function () { return false; });
                        cells.forEach(function (i) { f[i] = true; });
                        var ln = linesOf(f);
                        if (!best || ln > best.lines || (ln === best.lines && lexLess(cells, best.list))) best = { lines: ln, list: cells };
                    });
                });
            });
            LAY[key] = best;
        }
        var b = LAY[key], cells = BOARD.map(function () { return -1; });
        b.list.forEach(function (i) { cells[i] = BOARD[i]; });
        return { cells: cells, lines: b.lines, filled: b.list.length, lost: lost };
    }
    function lexLess(a, b) { for (var i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] < b[i]; return a.length < b.length; }
    /** the most lines tiles [●, ▲, ■] can make */
    function maxLines(tiles) { return layout(tiles).lines; }

    // ---- a new game (rules 1–3) ---------------------------------------------------------------------------------------------------
    /** players = [{ id, name, bot, level }], 6–8 seats (seat 0 = me); seed = any whole number */
    function create(players, seed) {
        var n = players.length; if (n < SEATS[0] || n > SEATS[1]) throw new Error('6–9 seats');
        var g = { n: n, R: ROUNDS, rs: (seed >>> 0) || 1, r: 0, phase: 'choose', over: null };
        g.players = players.map(function (p) { return { id: p.id, name: p.name, bot: !!p.bot, level: p.level || 2 }; });
        g.purse = g.players.map(function () { return COINS.slice(); });
        g.tiles = g.players.map(function () { return [0, 0, 0]; });   // rule 11: kept here, never in view() before the end
        g.zero = g.players.map(function () { return false; });       // rule 18: any 0 bid → the bottom group
        g.hist = [];
        newRound(g);
        return g;
    }
    function newRound(g) { g.choice = g.players.map(function () { return -1; }); g.bid = g.players.map(function () { return null; }); g.phase = 'choose'; }

    // ---- choose (rules 5, 9) --------------------------------------------------------------------------------------------------------
    /** seat s locks a shape (0 ● · 1 ▲ · 2 ■); once locked it shows to everyone and cannot change */
    function choose(g, s, sh) {
        if (g.over || g.phase !== 'choose' || !(sh >= 0 && sh <= 2) || sh !== Math.floor(sh) || g.choice[s] >= 0) return { ok: false };
        g.choice[s] = sh; return { ok: true };
    }
    function allLocked(g) { return g.choice.every(function (x) { return x >= 0; }); }
    /** the choose clock ends: rule 9 — no shape locked → the system picks one at random */
    function closeChoose(g) {
        if (g.over || g.phase !== 'choose') return null;
        var auto = [];
        g.choice.forEach(function (x, s) { if (x < 0) { g.choice[s] = Math.floor(rand(g) * 3); auto.push(s); } });
        g.phase = 'bid';
        return { auto: auto };
    }

    // ---- bid (rules 3, 6, 9, 10) ----------------------------------------------------------------------------------------------------
    /** is coins a sub-multiset of purse? */
    function owns(purse, coins) {
        var left = purse.slice();
        for (var i = 0; i < coins.length; i++) { var j = left.indexOf(coins[i]); if (j < 0) return false; left.splice(j, 1); }
        return true;
    }
    /** seat s seals a set of its own whole coins (total ≥ 1, rule 6) for the shape it chose; a sealed bid stands (rule 9) */
    function bid(g, s, coins) {
        if (g.over || g.phase !== 'bid' || g.bid[s] || !Array.isArray(coins) || !coins.length) return { ok: false };
        if (!coins.every(function (c) { return COINS.indexOf(c) >= 0; }) || !owns(g.purse[s], coins)) return { ok: false };
        var t = sum(coins); if (t < 1) return { ok: false };
        g.bid[s] = { coins: coins.slice().sort(function (a, b) { return a - b; }), total: t };
        return { ok: true, total: t };
    }
    /** a seat is done in the bid phase when it sealed, or it has no coins left (rule 10: it plays on with a 0 bid) */
    function allSealed(g) { return g.bid.every(function (b, s) { return b || !g.purse[s].length; }); }

    // ---- the reveal (rules 7, 8, 9, 11, 12) -------------------------------------------------------------------------------------------
    /** the bid clock ends (or everyone sealed): every sealed coin is paid; the top bid on each shape wins one tile per chooser
     *  (equal top bids share, rounded down); no bid = 0 → the bottom group; the dearest winning price(s) = Secret */
    function settle(g) {
        if (g.over || g.phase !== 'bid') return null;
        var totals = g.bid.map(function (b) { return b ? b.total : 0; });
        totals.forEach(function (t, s) { if (t <= 0) g.zero[s] = true; });                                  // rules 9, 10, 18
        g.bid.forEach(function (b, s) { if (b) b.coins.forEach(function (c) { g.purse[s].splice(g.purse[s].indexOf(c), 1); }); });   // rule 7
        var shapes = [0, 1, 2].map(function (sh) {
            var who = []; g.choice.forEach(function (x, s) { if (x === sh) who.push(s); });
            var top = who.length ? Math.max.apply(null, who.map(function (s) { return totals[s]; })) : 0;
            if (!who.length || top <= 0) return { n: who.length, price: null, none: true, secret: false, winners: [], each: 0 };   // rule 12: No bids
            var win = who.filter(function (s) { return totals[s] === top; }), each = Math.floor(who.length / win.length);   // rule 8
            win.forEach(function (s) { g.tiles[s][sh] += each; });
            return { n: who.length, price: top, none: false, secret: false, winners: win, each: each };
        });
        var priced = shapes.filter(function (x) { return !x.none; }).map(function (x) { return x.price; });
        if (priced.length) { var hi = Math.max.apply(null, priced); shapes.forEach(function (x) { if (!x.none && x.price === hi) x.secret = true; }); }   // rule 12
        var rec = { round: g.r + 1, choice: g.choice.slice(), bids: g.bid.map(function (b) { return b ? { coins: b.coins.slice(), total: b.total } : { coins: [], total: 0 }; }), shapes: shapes };
        g.hist.push(rec);
        g.r++;
        g.phase = 'reveal';
        if (g.r >= g.R) finish(g);
        return rec;
    }
    /** after the reveal: the next round's choose — after round 7's reveal, the end (phase 'over': only now do the Secret prices
     *  and the boards open in view(), so the last reveal keeps its Secret like every other round) */
    function next(g) { if (g.phase !== 'reveal') return false; if (g.over) { g.phase = 'over'; return true; } newRound(g); return true; }

    // ---- the end (rules 16–20) -----------------------------------------------------------------------------------------------------
    function stats(g, s) { var L = layout(g.tiles[s]); return { bottom: g.zero[s], lines: L.lines, cells: L.filled, coins: sum(g.purse[s]), full: L.filled === 9, layout: L }; }
    /** rules 17–19: bottom group last; then most lines → most cells → most coins left; equal on all = the same place (1, 2, 2, 4) */
    function places(st) {
        function better(a, b) {   // is a strictly ahead of b?
            if (a.bottom !== b.bottom) return !a.bottom;
            if (a.lines !== b.lines) return a.lines > b.lines;
            if (a.cells !== b.cells) return a.cells > b.cells;
            return a.coins > b.coins;
        }
        return st.map(function (a) { var p = 1; st.forEach(function (b) { if (better(b, a)) p++; }); return p; });
    }
    function finish(g) {   // after round 7's settle: the result is fixed now, shown from next() on
        var st = g.players.map(function (p, s) { return stats(g, s); }), pl = places(st);
        g.over = { stats: st, places: pl, win: pl.map(function (p, s) { return p === 1 ? s : -1; }).filter(function (s) { return s >= 0; }) };
    }

    // ---- what seat s may see (rules 11–14, 20, 21) -----------------------------------------------------------------------------------
    function view(g, s) {
        var over = g.phase === 'over';   // rule 5: a locked shape is public at once (-1 = not locked yet)
        var v = { n: g.n, me: s, rounds: g.R, round: Math.min(g.R, g.phase === 'reveal' || over ? g.r : g.r + 1), phase: g.phase,
            seats: g.players.map(function (p, k) { return { shape: g.choice[k], locked: g.choice[k] >= 0, sealed: g.phase === 'bid' ? !!g.bid[k] || !g.purse[k].length : g.phase !== 'choose' }; }),
            crowd: [0, 1, 2].map(function (sh) { return g.choice.filter(function (x) { return x === sh; }).length; }),
            purse: g.purse[s].slice(), sealed: g.bid[s] ? { coins: g.bid[s].coins.slice(), total: g.bid[s].total } : null,
            reveals: g.hist.map(function (h) {
                return { round: h.round, shapes: h.shapes.map(function (x) { return { n: x.n, none: x.none, secret: x.secret, price: x.none || (x.secret && !over) ? null : x.price }; }) };
            }),
            mine: g.hist.map(function (h) { return { round: h.round, shape: h.choice[s], coins: h.bids[s].coins.slice(), total: h.bids[s].total }; }),
            over: null };
        if (g.phase === 'reveal' || over) v.seats.forEach(function (x, k) { x.shape = g.hist[g.hist.length - 1].choice[k]; });
        v.left = sum(v.purse) - (v.sealed ? v.sealed.total : 0);
        v.pieces = v.purse.length - (v.sealed ? v.sealed.coins.length : 0);
        v.roundsLeft = over ? 0 : g.R - g.r;   // rounds still to bid in (choose / bid: this one included; reveal: the ones after it)
        v.noCoins = !over && !g.purse[s].length;                         // rule 10
        v.warn = !over && v.purse.length < v.roundsLeft;                 // rule 10: fewer coins than rounds left
        if (over) {
            var me = g.over.stats[s];
            v.over = { board: me.layout, places: g.over.places.slice(), win: g.over.win.slice(),
                seats: g.over.stats.map(function (x, k) { return { lines: x.lines, cells: x.cells, full: x.full, bottom: x.bottom, coins: k === s ? x.coins : null }; }),
                mine: { lines: me.lines, cells: me.cells, coins: me.coins, full: me.full, bottom: me.bottom, tiles: g.tiles[s].slice() } };
        }
        return v;
    }

    // ---- 🤖 the bots (rules 21–23): a view() object ONLY; ≥ 1 coin kept for each round left -------------------------------------------
    /* the knobs (tuned by scripts/mosaic-rules-check.cjs — rule 23):
       🥄 Easy: a random shape; bids its smallest coin (sometimes two small ones).
       🥄🥄 Medium: the shape that adds the most lines to its own board (what it thinks it won so far, from its bids and the shown
         prices — exactly what a player can work out); bids about its coins left ÷ rounds left × a random lean.
       🥄🥄🥄 Hard: as Medium, and it also reads the crowd (shapes locked so far, every shape in the bid phase) and the prices shown:
         alone on a shape it bids 1; else it bids just over the going price for that crowd, more when the shape is worth more lines. */
    var BOT = { easyTwo: 0.25, medLean: [0.6, 1.6], medNoise: 0.35, hardOver: 1, hardCap: 0.6, hardSolo: 1, hardWorth: 0.15 };
    /** what seat v.me thinks it has won so far: a shown price equal to my bid = I won it (alone, I assume); a Secret price on my shape
     *  when my bid tops every shown price that round = I probably won it */
    function guess(v) {
        var t = [0, 0, 0];
        v.mine.forEach(function (m, i) {
            var rv = v.reveals[i]; if (!rv || m.total <= 0) return; var x = rv.shapes[m.shape];
            if (x.none) return;
            if (x.price != null) { if (x.price === m.total) t[m.shape] += x.n; return; }
            if (x.secret) { var shown = rv.shapes.filter(function (y) { return y.price != null; }).map(function (y) { return y.price; }); if (!shown.length || m.total > Math.max.apply(null, shown)) t[m.shape] += x.n; }
        });
        return t;
    }
    function gain(t, sh, k) { var a = t.slice(); a[sh] += k; return maxLines(a) - maxLines(t) + 0.15 * Math.min(Math.max(0, 3 - t[sh]), k); }
    /** the shape a bot locks, from its view only */
    function botChoose(v, lv, r) {
        if (lv <= 1) return Math.floor(r() * 3);
        var t = guess(v), best = -1, bv = -1e9;
        for (var sh = 0; sh < 3; sh++) {
            var k = lv >= 3 ? v.crowd[sh] + 1 : 2;   // Hard counts the seats already on it (+ itself)
            var val = gain(t, sh, k) + (r() - 0.5) * BOT.medNoise * 2;
            if (lv >= 3) val -= 0.12 * Math.max(0, v.crowd[sh] - 1) * (avgPrice(v) / 4);   // a crowded shape costs more
            if (t[sh] >= 3) val -= 1;   // a full shape is worth nothing more
            if (val > bv) { bv = val; best = sh; }
        }
        return best;
    }
    function avgPrice(v) { var ps = []; v.reveals.forEach(function (rv) { rv.shapes.forEach(function (x) { if (x.price != null) ps.push(x.price); }); }); return ps.length ? sum(ps) / ps.length : 3; }
    /** the going price for a crowd of n on one shape: the shown prices of shapes with about that crowd (or all) */
    function going(v, n) {
        var near = [], all = [];
        v.reveals.forEach(function (rv) { rv.shapes.forEach(function (x) { if (x.price != null) { all.push(x.price); if (Math.abs(x.n - n) <= 1) near.push(x.price); } }); });
        var L = near.length >= 2 ? near : all; if (!L.length) return null;
        L = L.slice().sort(function (a, b) { return a - b; });
        return L[Math.floor(L.length * 0.7)];
    }
    /** the coins a bot seals: aim at `target`, use at most the pieces that still leave 1 coin for each round left (rule 22) */
    function pay(purse, target, maxPieces) {
        var vals = [1, 2, 3, 5, 10], cnt = vals.map(function (x) { return purse.filter(function (c) { return c === x; }).length; });
        var best = null, top = null;
        (function go(i, used, tot, pcs) {
            if (pcs > maxPieces) return;
            if (i === vals.length) {
                if (pcs < 1) return;
                if (tot >= target && (!best || tot < best.tot || (tot === best.tot && pcs < best.pcs))) best = { tot: tot, pcs: pcs, used: used.slice() };
                if (!top || tot > top.tot || (tot === top.tot && pcs < top.pcs)) top = { tot: tot, pcs: pcs, used: used.slice() };
                return;
            }
            for (var k = 0; k <= cnt[i]; k++) { used[i] = k; go(i + 1, used, tot + k * vals[i], pcs + k); }
            used[i] = 0;
        })(0, [0, 0, 0, 0, 0], 0, 0);
        var pick = best || top; if (!pick) return [];
        var out = []; pick.used.forEach(function (k, i) { for (var j = 0; j < k; j++) out.push(vals[i]); });
        return out;
    }
    /** the coins a bot seals this round, from its view only ([] = it has no coins) */
    function botBid(v, lv, r) {
        var purse = v.purse; if (!purse.length) return [];
        var after = Math.max(0, v.roundsLeft - 1), maxP = Math.max(1, purse.length - after), money = sum(purse);
        // the money it may spend now and still keep 1 for each round after this one
        var spare = money - after;
        if (lv <= 1) { var s0 = purse.slice().sort(function (a, b) { return a - b; }); return r() < BOT.easyTwo && maxP >= 2 && s0.length >= 2 ? [s0[0], s0[1]] : [s0[0]]; }
        var sh = v.seats[v.me].shape, n = v.crowd[sh], t = guess(v), worth = gain(t, sh, n);
        var target;
        if (lv >= 3) {
            if (n === 1) target = BOT.hardSolo;   // alone on it: the minimum wins
            else {
                var gp = going(v, n); if (gp == null) gp = Math.round(money / v.roundsLeft);
                target = gp + BOT.hardOver + Math.round(worth * BOT.hardWorth);
                target = Math.min(target, Math.max(1, Math.round(spare * BOT.hardCap)));
                if (worth <= 0.2 && t[sh] >= 3) target = 1;
            }
        } else {
            var lean = BOT.medLean[0] + r() * (BOT.medLean[1] - BOT.medLean[0]);
            target = Math.max(1, Math.round(money / v.roundsLeft * lean));
        }
        target = Math.max(1, Math.min(target, Math.max(1, spare)));
        return pay(purse, target, maxP);
    }

    /** a whole bot game for the checks: levels = one per seat; Hard locks last (it waits to read the crowd, as on screen) */
    function playGame(levels, seed, opts) {
        var g = create(levels.map(function (l, i) { return { id: 'p' + i, name: 'P' + i, bot: true, level: l }; }), seed), r = function () { return rand(g); };
        while (!g.over) {
            var order = levels.map(function (l, i) { return i; });
            for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = order[i]; order[i] = order[j]; order[j] = x; }
            order.sort(function (a, b) { return (levels[a] >= 3 ? 1 : 0) - (levels[b] >= 3 ? 1 : 0); });
            order.forEach(function (s) { choose(g, s, botChoose(view(g, s), levels[s], r)); });
            closeChoose(g);
            order.forEach(function (s) { var c = botBid(view(g, s), levels[s], r); if (c.length) bid(g, s, c); });
            settle(g);
            if (opts && opts.each) opts.each(g);
            next(g);
        }
        next(g);   // round 7's reveal → the end
        return g;
    }

    return { create: create, choose: choose, closeChoose: closeChoose, allLocked: allLocked, bid: bid, allSealed: allSealed, settle: settle, next: next,
        layout: layout, maxLines: maxLines, linesOf: linesOf, places: places, stats: stats, view: view, owns: owns,
        guess: guess, botChoose: botChoose, botBid: botBid, pay: pay, playGame: playGame,
        ROUNDS: ROUNDS, SEATS: SEATS, SEC: SEC, COINS: COINS, SHAPES: SHAPES, BOARD: BOARD, LINES: LINES, CELLS: CELLS, BOT: BOT, rand: rand, rng: rng, sum: sum };
});
