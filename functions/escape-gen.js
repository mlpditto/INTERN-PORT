/* 🔦 Half-Lit Room (game 13, co-op escape) · stage 1: the puzzle generator + solvers + Pip's answers, pure
   (docs/features/escape.md, approved by the owner 2026-12-03). No DOM, no Firebase: window.EscapeGen on the page,
   require() in Node (scripts/escape-gen-check.cjs, later functions/ for the room referee).

   EscapeGen.generate(seed, level 1–3, players 1–4, { last }) → one room: 3 (🥄) or 4 (🥄🥄 🥄🥄🥄) puzzle locks drawn
   from T1–T7 (never one twice, the first ≠ opts.last), then 🚪 T8 the door. Solo (players = 1) has 2 seats:
   seat 0 = the player, seat 1 = 🤖 Pip. Every lock: shared (on every phone), clues [{ seat, text, … }],
   seats[s].lines (what seat s reads), answer (a string; check(lock, a)), space (answers possible), hints [h1, h2],
   token (puzzle locks: the 🔑 digit, its colour and the seat that gets it), and in solo pip (every fixed chip with
   Pip's answer). The same seed + level + players always makes the same room.

   Changes from the approved draft, the smallest that let every lock pass rule 4 (see the doc, "Stage 1 results"):
   - T3 Floor Tiles: the answer pad has 20 symbols (the floor still shows 8–12 of them): 8 answers broke rule 4d.
   - T5 Switch Board: 🥄 is 5 × 5 (1–2 lamps a switch, 32 answers): 4 × 4 had 16 answers, under rule 4d's 20.
   - T6 Torn Strip: 4 numbers, 2 a phone, the answer is number 5; solo and 2 players only (the 7-number odd / even strip let
     one phone read the 8th alone for nearly every rule of the library).
   - T2 Balance Shelf: with 3–4 players at least as many symbols and shelves as players; tipped shelves at every level.
   - T4 Glyph Key: a twin is exactly a mirrored stroke or the dot on the other side (any one-part difference = twin made
     the 9- and 12-glyph keys impossible).
   - T7 Lonely Tile: in solo the lonely tile is always on the player's side (else 🥄🥄🥄 Pip's yes / no chip needs up to 80 asks).
   - T8 The Door: in solo, when you and Pip hold as many 🔑 each, the plate is yours (Pip's 🥄🥄🥄 chips cannot read relations).
   - Lamp Row / Balance Shelf 🥄🥄🥄 solo: Pip's half is what its chips can tell (`Lamp n is not X`, `X is at an end`; `◆ is heavier than ●`).
   Stage 1 results (scripts/escape-gen-check.cjs, 2026-12-03): 24 000 rooms (2000 a level × players 1–4), 112 000 locks, every one
   passes rule 4; 601 113 Pip answers true; 10 000 🥄🥄🥄 solo locks solved by chips only; re-draws avg 1.0–2.0, worst 25 of 50;
   ~37 s. Per-template numbers in docs/features/escape.md "Stage 1 results". */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.EscapeGen = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // ---------- seeded random (mulberry32, as midnight-rules.js) ----------
    function rng(seed) {
        var s = (seed >>> 0) || 1;
        return function () {
            s = (s + 0x6D2B79F5) >>> 0; var t = s;
            t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    function ri(r, n) { return Math.floor(r() * n); }
    function pick(r, a) { return a[ri(r, a.length)]; }
    function shuffle(r, a) { for (var i = a.length - 1; i > 0; i--) { var j = ri(r, i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
    function perms(a) {
        if (a.length <= 1) return [a.slice()];
        var out = [];
        a.forEach(function (x, i) { perms(a.slice(0, i).concat(a.slice(i + 1))).forEach(function (p) { out.push([x].concat(p)); }); });
        return out;
    }
    function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

    // ---------- bitsets over an answer table ----------
    function bsAll(n) { var b = new Uint32Array((n + 31) >> 5); for (var i = 0; i < n; i++) b[i >> 5] |= 1 << (i & 31); return b; }
    function bsAnd(a, b) { var c = new Uint32Array(a.length); for (var i = 0; i < a.length; i++) c[i] = a[i] & b[i]; return c; }
    function bsAndInto(c, b) { for (var i = 0; i < c.length; i++) c[i] &= b[i]; return c; }
    function pc32(x) { x = x - ((x >>> 1) & 0x55555555); x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return Math.imul((x + (x >>> 4)) & 0x0F0F0F0F, 0x01010101) >>> 24; }
    function pop(b) { var n = 0; for (var i = 0; i < b.length; i++) if (b[i]) n += pc32(b[i]); return n; }
    function has(b, i) { return (b[i >> 5] >>> (i & 31)) & 1; }
    function firstBit(b) { for (var i = 0; i < b.length; i++) if (b[i]) for (var j = 0; j < 32; j++) if ((b[i] >>> j) & 1) return i * 32 + j; return -1; }
    function bitsOf(n, f) { var b = new Uint32Array((n + 31) >> 5); for (var i = 0; i < n; i++) if (f(i)) b[i >> 5] |= 1 << (i & 31); return b; }

    var LIMIT = { 1: 600, 2: 720, 3: 840 };          // rule 5: the room clock, seconds
    var TOKEN = ['🟥', '🟨', '🟩', '🟦'];             // rule 11: lock 1–4 colours
    var TOKEN_NAME = ['red', 'yellow', 'green', 'blue'];
    var CANT = 'I can\'t see that — it\'s on your side.';
    var META = {
        T1: { code: 'L', name: 'Lamp Row', icon: '🎨' }, T2: { code: 'B', name: 'Balance Shelf', icon: '⚖' },
        T3: { code: 'F', name: 'Floor Tiles', icon: '🧭' }, T4: { code: 'G', name: 'Glyph Key', icon: '🔣' },
        T5: { code: 'S', name: 'Switch Board', icon: '💡' }, T6: { code: 'T', name: 'Torn Strip', icon: '🔢' },
        T7: { code: 'O', name: 'Lonely Tile', icon: '🧩' }, T8: { code: 'D', name: 'The Door', icon: '🚪' }
    };
    var PUZZLES = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    var MAX_DRAWS = 50, FAIL = {};
    function no(w) { FAIL[w] = (FAIL[w] || 0) + 1; return null; }

    function seatName(solo, s) { return solo ? (s === 0 ? 'you' : 'Pip') : 'Player ' + (s + 1); }
    function seatPoss(solo, s) { return solo ? (s === 0 ? 'your' : 'Pip\'s') : 'Player ' + (s + 1) + '\'s'; }
    /** card templates: m cards → a seat each (n = 2: half and half; 3–4: round-robin after a shuffle) */
    function dealCards(r, m, n) {
        var idx = shuffle(r, range(m)), seat = new Array(m), h = r() < 0.5 ? Math.ceil(m / 2) : Math.floor(m / 2);
        idx.forEach(function (c, i) { seat[c] = n === 2 ? (i < h ? 0 : 1) : i % n; });
        return seat;
    }
    /** bitset templates: each seat alone ≥ need answers; with 3–4 seats, the team without any one seat ≥ 2 */
    function seatsOk(bits, seat, n, N, need) {
        for (var s = 0; s < n; s++) {
            var alone = bsAll(N), wo = bsAll(N), any = false;
            for (var i = 0; i < bits.length; i++) if (seat[i] === s) { bsAndInto(alone, bits[i]); any = true; } else bsAndInto(wo, bits[i]);
            if (!any || pop(alone) < need) return false;
            if (n > 2 && pop(wo) < 2) return false;
        }
        return true;
    }
    /** drop clues not needed (rule 4c): `keepLast` ones are tried last */
    function minimise(r, bits, N, keepLast) {
        var idx = shuffle(r, range(bits.length).filter(function (i) { return !keepLast[i]; })).concat(range(bits.length).filter(function (i) { return keepLast[i]; }));
        var alive = bits.map(function () { return true; });
        idx.forEach(function (i) {
            alive[i] = false;
            var b = bsAll(N); bits.forEach(function (x, j) { if (alive[j]) bsAndInto(b, x); });
            if (pop(b) !== 1) alive[i] = true;
        });
        return alive;
    }

    // ======================================================================================
    // T1 🎨 Lamp Row
    // ======================================================================================
    var COLS = ['R', 'Y', 'G', 'B', 'P'], CEMO = { R: '🔴', Y: '🟡', G: '🟢', B: '🔵', P: '🟣' };
    function cl(i) { return CEMO[COLS[i]] + COLS[i]; }
    var LAMP = {
        1: { lamps: 4, cols: 4, lo: 3, hi: 4, types: ['end', 'adj', 'left'], req: [] },
        2: { lamps: 5, cols: 5, lo: 5, hi: 6, types: ['end', 'adj', 'left', 'notAt', 'notAdj'], req: [['notAt', 'notAdj']] },
        3: { lamps: 5, cols: 4, dup: true, lo: 6, hi: 7, types: ['end', 'adj', 'left', 'notAt', 'notAdj', 'between', 'ifThen'], req: [['between'], ['ifThen']] }
    };
    var lampLibs = {};
    function lampLib(level) {
        if (lampLibs[level]) return lampLibs[level];
        var c = LAMP[level], rows = [], L = c.lamps, i, X, Y, k;
        if (c.dup) {
            for (var x = 0; x < 1024; x++) {
                var row = [], m = x, used = [0, 0, 0, 0];
                for (i = 0; i < 5; i++) { row.push(m & 3); used[m & 3]++; m >>= 2; }
                if (used.every(function (u) { return u >= 1; })) rows.push(row);
            }
        } else rows = perms(range(c.cols));
        var N = rows.length;
        function near(r, X, Y, d) { for (var i = 0; i + d < L; i++) if ((r[i] === X && r[i + d] === Y) || (r[i] === Y && r[i + d] === X)) return true; return false; }
        function left(r, X, Y) { for (var i = 0; i < L; i++) if (r[i] === X) for (var j = i + 1; j < L; j++) if (r[j] === Y) return true; return false; }
        var defs = [];
        for (X = 0; X < c.cols; X++) defs.push({ type: 'end', key: 'end:' + X, text: cl(X) + ' is at an end', cols: [X], lamps: [], f: (function (X) { return function (r) { return r[0] === X || r[L - 1] === X; }; })(X) });
        for (X = 0; X < c.cols; X++) for (Y = X + 1; Y < c.cols; Y++) {
            defs.push({ type: 'adj', key: 'adj:' + X + ':' + Y, text: cl(X) + ' is right next to ' + cl(Y), cols: [X, Y], lamps: [], f: (function (X, Y) { return function (r) { return near(r, X, Y, 1); }; })(X, Y) });
            defs.push({ type: 'notAdj', key: 'notAdj:' + X + ':' + Y, text: cl(X) + ' and ' + cl(Y) + ' are not next to each other', cols: [X, Y], lamps: [], f: (function (X, Y) { return function (r) { return !near(r, X, Y, 1); }; })(X, Y) });
            defs.push({ type: 'between', key: 'between:' + X + ':' + Y, text: 'Exactly one lamp between ' + cl(X) + ' and ' + cl(Y), cols: [X, Y], lamps: [], f: (function (X, Y) { return function (r) { return near(r, X, Y, 2); }; })(X, Y) });
        }
        for (X = 0; X < c.cols; X++) for (Y = 0; Y < c.cols; Y++) if (X !== Y)
            defs.push({ type: 'left', key: 'left:' + X + ':' + Y, text: cl(X) + ' is somewhere left of ' + cl(Y), cols: [X, Y], lamps: [], f: (function (X, Y) { return function (r) { return left(r, X, Y); }; })(X, Y) });
        for (k = 0; k < L; k++) for (X = 0; X < c.cols; X++)
            defs.push({ type: 'notAt', key: 'notAt:' + k + ':' + X, text: 'Lamp ' + (k + 1) + ' is not ' + cl(X), cols: [X], lamps: [k], f: (function (k, X) { return function (r) { return r[k] !== X; }; })(k, X) });
        for (var a = 0; a < L; a++) for (var b = 0; b < L; b++) if (a !== b) for (X = 0; X < c.cols; X++) for (Y = 0; Y < c.cols; Y++)
            defs.push({ type: 'ifThen', key: 'ifThen:' + a + ':' + X + ':' + b + ':' + Y, text: 'If lamp ' + (a + 1) + ' is ' + cl(X) + ', lamp ' + (b + 1) + ' is ' + cl(Y), cols: [X, Y], lamps: [a, b], f: (function (a, X, b, Y) { return function (r) { return r[a] !== X || r[b] === Y; }; })(a, X, b, Y) });
        var cards = {}, list = [];
        defs.forEach(function (d) {
            if (c.types.indexOf(d.type) < 0) return;
            d.bits = bitsOf(N, function (i) { return d.f(rows[i]); });
            var p = pop(d.bits); if (p === 0 || p === N) return;
            delete d.f; cards[d.key] = d; list.push(d);
        });
        var cell = [];
        for (k = 0; k < L; k++) { cell.push([]); for (X = 0; X < c.cols; X++) cell[k].push(bitsOf(N, (function (k, X) { return function (i) { return rows[i][k] === X; }; })(k, X))); }
        return (lampLibs[level] = { rows: rows, N: N, L: L, cols: c.cols, cards: cards, list: list, cell: cell });
    }
    function rowKey(row) { return row.map(function (x) { return COLS[x]; }).join(''); }
    function rowText(row) { return row.map(cl).join(' '); }

    function pipCanTell(d, Lb, s) { return d.type === 'notAt' || (d.type === 'end' && Lb.rows[s].filter(function (x) { return x === d.cols[0]; }).length === 1); }
    function genT1(r, level, n, solo) {
        var c = LAMP[level], Lb = lampLib(level), N = Lb.N, s = ri(r, N);
        var tr = Lb.list.filter(function (d) { return has(d.bits, s); });
        var chosen = [], req = [], cur = bsAll(N);
        c.req.forEach(function (types) {
            var d = pick(r, tr.filter(function (x) { return types.indexOf(x.type) >= 0; }));
            chosen.push(d); req.push(true); bsAndInto(cur, d.bits);
        });
        // 🥄🥄🥄: stronger cards first (else the weak "if … then" cards make 9–11 card sets, the doc wants 6–7);
        // solo 🥄🥄🥄: Pip's half is cards its chips can tell (lamp n is not X · X is at an end), so seed a few
        var pool = shuffle(r, tr.slice()), pc = pop(cur);
        if (level === 3) {
            var w = pool.map(function (d) { return pop(d.bits) * (0.35 + r()); });
            var ord = range(pool.length).sort(function (a, b) { return w[a] - w[b]; });
            pool = ord.map(function (i) { return pool[i]; });
        }
        if (solo && level === 3) pool = shuffle(r, tr.filter(function (d) { return pipCanTell(d, Lb, s); })).slice(0, 3).concat(pool);
        for (var i = 0; i < pool.length && pc > 1; i++) {
            var nx = bsAnd(cur, pool[i].bits), np = pop(nx);
            if (np < pc) { chosen.push(pool[i]); req.push(false); cur = nx; pc = np; }
        }
        if (pc !== 1) return null;
        var alive = minimise(r, chosen.map(function (d) { return d.bits; }), N, req);
        chosen = chosen.filter(function (d, i) { return alive[i]; });
        if (!c.req.every(function (types) { return chosen.some(function (d) { return types.indexOf(d.type) >= 0; }); })) return null;
        var lo = Math.max(c.lo, n), hi = Math.max(c.hi, n);
        if (chosen.length < lo || chosen.length > hi) return null;
        var bits = chosen.map(function (d) { return d.bits; });
        for (var t = 0; t < 12; t++) {
            var seat = solo && level === 3 ? chosen.map(function (d) { return pipCanTell(d, Lb, s) ? 1 : 0; }) : dealCards(r, chosen.length, n);
            if (!seatsOk(bits, seat, n, N, 3)) { if (solo && level === 3) return no('T1:pipdeal'); continue; }
            var lock = {
                t: 'T1', shared: { lamps: Lb.L, palette: range(Lb.cols).map(cl), note: c.dup ? 'One colour is on two lamps. A card about that colour means at least one of its lamps.' : 'Every colour is on one lamp.' },
                clues: chosen.map(function (d, i) { return { seat: seat[i], key: d.key, text: d.text, need: true }; }),
                answer: rowKey(Lb.rows[s]), answerText: rowText(Lb.rows[s]), space: N
            };
            // hint 1: the card that cuts the most rows alone; hint 2: one lamp lit
            var best = 0; chosen.forEach(function (d, i) { if (pop(d.bits) < pop(chosen[best].bits)) best = i; });
            var bc = chosen[best].cols[0], lamp = ri(r, Lb.L);
            lock.hints = [
                { k: 1, seat: seat[best], tpl: 'One of {name} cards is about ' + cl(bc), text: 'One of ' + seatPoss(solo, seat[best]) + ' cards is about ' + cl(bc) },
                { k: 2, text: 'Lamp ' + (lamp + 1) + ' is ' + cl(Lb.rows[s][lamp]), reveal: { lamp: lamp + 1, colour: COLS[Lb.rows[s][lamp]] } }
            ];
            if (solo && level === 3 && chipSolve(finishLock(lock, level, n, solo)) !== lock.answer) return no('T1:chip');
            return lock;
        }
        return null;
    }
    function solveT1(lock, idx) {
        var Lb = lampLib(lock.level), b = bsAll(Lb.N);
        idx.forEach(function (i) { bsAndInto(b, Lb.cards[lock.clues[i].key].bits); });
        var n = pop(b); return { n: n, one: n === 1 ? rowKey(Lb.rows[firstBit(b)]) : null };
    }
    function pipT1(v, chip, a) {
        var Lb = lampLib(v.level), mine = v.share, b = v._b;
        if (!b) { b = bsAll(Lb.N); mine.forEach(function (c) { bsAndInto(b, Lb.cards[c.key].bits); }); Object.defineProperty(v, '_b', { value: b }); }
        if (chip === 'all') return { text: 'My cards: ' + mine.map(function (c) { return c.text; }).join(' · '), val: mine.map(function (c) { return c.key; }) };
        if (chip === 'card') { var c = mine[a.i % mine.length]; return { text: c.text, val: c.key }; }
        function mentions(X, k) { return mine.some(function (c) { var d = Lb.cards[c.key]; return d.cols.indexOf(X) >= 0 || (k != null && d.lamps.indexOf(k) >= 0); }); }
        if (chip === 'where') {
            var not = []; for (var k = 0; k < Lb.L; k++) if (!pop(bsAnd(b, Lb.cell[k][a.colour]))) not.push(k + 1);
            if (!not.length) return { text: 'My cards don\'t say.', val: [] };
            return { text: 'My cards say ' + cl(a.colour) + ' is not lamp ' + not.join(' or '), val: not };
        }
        if (chip === 'can') {
            if (!pop(bsAnd(b, Lb.cell[a.lamp][a.colour]))) {
                var one = mine.filter(function (c) { return !pop(bsAnd(Lb.cards[c.key].bits, Lb.cell[a.lamp][a.colour])); })[0];
                return { text: one ? 'No — my card says “' + one.text + '”' : 'No — my cards together rule it out.', val: 'no', card: one ? one.key : null };
            }
            if (mentions(a.colour, a.lamp)) return { text: 'Yes, my cards allow it.', val: 'yes' };
            return { text: 'My cards don\'t say.', val: 'unknown' };
        }
        return null;
    }
    function chipsT1(level) {
        var Lb = lampLib(level), out = [], k, X;
        if (level === 1) out.push({ chip: 'all', a: {} });
        if (level < 3) for (k = 0; k < 7; k++) out.push({ chip: 'card', a: { i: k } });
        for (X = 0; X < Lb.cols; X++) out.push({ chip: 'where', a: { colour: X } });
        for (k = 0; k < Lb.L; k++) for (X = 0; X < Lb.cols; X++) out.push({ chip: 'can', a: { lamp: k, colour: X } });
        return out;
    }
    function chipSolveT1(lock, ask) {
        var Lb = lampLib(lock.level), b = bsAll(Lb.N);
        lock.clues.forEach(function (c) { if (c.seat === 0) bsAndInto(b, Lb.cards[c.key].bits); });
        for (var k = 0; k < Lb.L; k++) for (var X = 0; X < Lb.cols; X++) {
            if (ask('can', { lamp: k, colour: X }).val === 'no') for (var w = 0; w < b.length; w++) b[w] &= ~Lb.cell[k][X][w];
        }
        return pop(b) === 1 ? rowKey(Lb.rows[firstBit(b)]) : null;
    }

    // ======================================================================================
    // T2 ⚖ Balance Shelf
    // ======================================================================================
    var SYM = ['◆', '●', '▲', '■'];
    var SHELF = { 1: { k: 2, base: 2 }, 2: { k: 3, base: 3 }, 3: { k: 4, base: 4 } };
    var assignCache = {};
    function assigns(k) {
        if (assignCache[k]) return assignCache[k];
        var out = [];
        (function rec(cur) {
            if (cur.length === k) { out.push(cur.slice()); return; }
            for (var v = 1; v <= 9; v++) if (cur.indexOf(v) < 0) { cur.push(v); rec(cur); cur.pop(); }
        })([]);
        var flat = new Int8Array(out.length * k); out.forEach(function (a, i) { for (var j = 0; j < k; j++) flat[i * k + j] = a[j]; });
        return (assignCache[k] = { N: out.length, k: k, flat: flat });
    }
    function dot(c, v, off) { var s = 0; for (var i = 0; i < c.length; i++) s += c[i] * v[off + i]; return s; }
    function shelfTrue(sh, v, off) {
        var l = dot(sh.L, v, off);
        if (sh.type === 'sum') return l === sh.rhs;
        var rr = dot(sh.R, v, off);
        return sh.type === 'level' ? l === rr : l > rr;
    }
    function shelfBits(sh, k) {
        var A = assigns(k), f = A.flat, b = new Uint32Array((A.N + 31) >> 5), c = [], i, j, off, x;
        for (j = 0; j < k; j++) c.push(sh.L[j] - (sh.type === 'sum' ? 0 : sh.R[j]));
        var rhs = sh.type === 'sum' ? sh.rhs : 0, tip = sh.type === 'tip';
        for (i = 0, off = 0; i < A.N; i++, off += k) {
            x = 0; for (j = 0; j < k; j++) x += c[j] * f[off + j];
            if (tip ? x > 0 : x === rhs) b[i >> 5] |= 1 << (i & 31);
        }
        return b;
    }
    function pan(c) { var s = ''; c.forEach(function (x, i) { for (var j = 0; j < x; j++) s += SYM[i]; }); return s; }
    function shelfText(sh) {
        if (sh.type === 'sum') return sh.L.map(function (x, i) { return x ? SYM[i] : null; }).filter(Boolean).join(' + ') + ' = ' + sh.rhs;
        if (sh.type === 'level') return pan(sh.L) + ' ⚖ ' + pan(sh.R) + ' (level)';
        return pan(sh.L) + ' is heavier than ' + pan(sh.R) + ' (tipped)';
    }
    function zeros(k) { return range(k).map(function () { return 0; }); }
    function drawShelf(r, k, v, type) {
        var i, t;
        if (type === 'sum') {
            var idx = shuffle(r, range(k)).slice(0, 2 + ri(r, k - 1)), L = zeros(k);
            idx.forEach(function (j) { L[j] = 1; });
            return { type: 'sum', L: L, R: zeros(k), rhs: dot(L, v, 0) };
        }
        for (t = 0; t < 20; t++) {
            var side = range(k).map(function () { return ri(r, 3); });
            if (side.indexOf(1) < 0 || side.indexOf(2) < 0) continue;
            var Lc = zeros(k), Rc = zeros(k);
            for (i = 0; i < k; i++) if (side[i] === 1) Lc[i] = 1 + ri(r, 2);
            if (type === 'tip') {
                for (i = 0; i < k; i++) if (side[i] === 2) Rc[i] = 1 + ri(r, 2);
                var a = dot(Lc, v, 0), b = dot(Rc, v, 0);
                if (a === b) continue;
                return a > b ? { type: 'tip', L: Lc, R: Rc } : { type: 'tip', L: Rc, R: Lc };
            }
            // level: find right pans over the symbols on side 2 that balance
            var rs = range(k).filter(function (j) { return side[j] === 2; }), opts = [], need = dot(Lc, v, 0);
            var tot = rs.length, lim = Math.pow(4, tot);
            for (var m = 0; m < lim; m++) {
                var cnt = zeros(k), mm = m, ok = true, items = 0;
                for (var q = 0; q < tot; q++) { cnt[rs[q]] = mm & 3; items += mm & 3; if (!(mm & 3)) ok = false; mm >>= 2; }
                if (ok && items <= 4 && dot(cnt, v, 0) === need) opts.push(cnt);
            }
            if (!opts.length) continue;
            return { type: 'level', L: Lc, R: pick(r, opts) };
        }
        return null;
    }
    var shelfBitsCache = new WeakMap();
    function lockShelfBits(lock) {
        var b = shelfBitsCache.get(lock);
        if (!b) { b = lock.clues.map(function (c) { return shelfBits(c.sh, lock.shared.symbols.length); }); shelfBitsCache.set(lock, b); }
        return b;
    }
    /** symbols: 2 / 3 / 4 by level; with 3–4 players at least one a player (else some player could hold no needed shelf) */
    function shelfK(level, n) { return Math.max(SHELF[level].k, n > 2 ? n : 0); }
    function oneVsOne(sh) { return sh.type === 'tip' && sh.L.filter(Boolean).length === 1 && sh.R.filter(Boolean).length === 1 && Math.max.apply(null, sh.L.concat(sh.R)) === 1; }
    function genT2(r, level, n, solo) {
        for (var att = 0; att < 6; att++) { var lock = tryT2(r, level, n, solo); if (lock) return lock; }
        return null;
    }
    function tryT2(r, level, n, solo) {
        var k = shelfK(level, n), A = assigns(k), s = ri(r, A.N), v = Array.prototype.slice.call(A.flat, s * k, s * k + k);
        var pipTips = solo && level === 3;   // solo 🥄🥄🥄: Pip's shelves are "◆ is heavier than ●" — exactly what its chips can tell
        var types = pipTips ? ['level', 'level', 'sum'] : level === 3 || n > 2 ? ['level', 'level', 'sum', 'tip', 'tip'] : ['level', 'level', 'sum'];
        var chosen = [], bits = [], cur = bsAll(A.N), pc = A.N, t;
        if (pipTips) for (t = 0; t < 3; t++) {
            var ab = shuffle(r, range(k)), L = zeros(k), R = zeros(k);
            if (v[ab[0]] > v[ab[1]]) { L[ab[0]] = 1; R[ab[1]] = 1; } else { L[ab[1]] = 1; R[ab[0]] = 1; }
            var tb = shelfBits({ type: 'tip', L: L, R: R }, k);
            chosen.push({ type: 'tip', L: L, R: R }); bits.push(tb); bsAndInto(cur, tb); pc = pop(cur);
        }
        for (t = 0; t < 40 && pc > 1; t++) {
            var sh = drawShelf(r, k, v, pick(r, types)); if (!sh) continue;
            var b = shelfBits(sh, k), nx = bsAnd(cur, b), np = pop(nx);
            if (np < pc) { chosen.push(sh); bits.push(b); cur = nx; pc = np; }
        }
        if (pc !== 1) return no('T2:unique');
        var alive = minimise(r, bits, A.N, bits.map(function () { return false; }));
        chosen = chosen.filter(function (x, i) { return alive[i]; }); bits = bits.filter(function (x, i) { return alive[i]; });
        var lo = Math.max(SHELF[level].base, n), hi = Math.max(SHELF[level].base + 1, n + 1);
        if (chosen.length < lo || chosen.length > hi) return no('T2:count');
        if (level === 3 && !chosen.some(function (x) { return x.type === 'tip'; })) return no('T2:tip');
        for (var d = 0; d < 12; d++) {
            var seat = pipTips ? chosen.map(function (x) { return oneVsOne(x) ? 1 : 0; }) : dealCards(r, chosen.length, n);
            if (!seatsOk(bits, seat, n, A.N, 3)) { if (pipTips) return no('T2:pipdeal'); continue; }
            var two = chosen.filter(function (x) { return x.L.concat(x.R).filter(Boolean).length === 2; }).length;
            var sym = ri(r, k);
            var lock = {
                t: 'T2', shared: { symbols: SYM.slice(0, k), note: 'Each symbol is a different whole number 1–9.' },
                clues: chosen.map(function (x, i) { return { seat: seat[i], sh: x, text: shelfText(x), need: true }; }),
                answer: v.join(''), answerText: v.map(function (x, i) { return SYM[i] + '=' + x; }).join(' '), space: A.N
            };
            lock.hints = [
                { k: 1, text: two ? 'Start with the shelf that has only two symbols' : 'Start with the shelf that has the fewest symbols' },
                { k: 2, text: SYM[sym] + ' is ' + v[sym], reveal: { symbol: SYM[sym], value: v[sym] } }
            ];
            if (pipTips && chipSolve(finishLock(lock, level, n, solo)) !== lock.answer) return no('T2:chip');
            return lock;
        }
        return no('T2:deal');
    }
    function solveT2(lock, idx) {
        var k = lock.shared.symbols.length, A = assigns(k), all = lockShelfBits(lock), b = bsAll(A.N);
        idx.forEach(function (i) { bsAndInto(b, all[i]); });
        var n = pop(b), f = firstBit(b);
        return { n: n, one: n === 1 ? Array.prototype.slice.call(A.flat, f * k, f * k + k).join('') : null };
    }
    function pipT2(v, chip, a) {
        var k = v.shared.symbols.length, A = assigns(k), mine = v.share, b = v._b;
        if (!b) { b = bsAll(A.N); mine.forEach(function (c) { bsAndInto(b, shelfBits(c.sh, k)); }); Object.defineProperty(v, '_b', { value: b }); }
        if (chip === 'all') return { text: 'My shelves: ' + mine.map(function (c) { return c.text; }).join(' · '), val: mine.length };
        if (chip === 'shelf') { var c = mine[a.i % mine.length]; return { text: c.text, val: a.i % mine.length }; }
        var gt = 0, lt = 0, odd = 0, even = 0;
        for (var i = 0; i < A.N; i++) if (has(b, i)) {
            var x = A.flat[i * k + a.a];
            if (chip === 'heavier') { if (x > A.flat[i * k + a.b]) gt++; else lt++; }
            else if (x % 2) odd++; else even++;
        }
        if (chip === 'heavier') {
            if (!lt) return { text: 'Yes, ' + SYM[a.a] + ' is heavier than ' + SYM[a.b] + '.', val: 'yes' };
            if (!gt) return { text: 'No, ' + SYM[a.a] + ' is lighter than ' + SYM[a.b] + '.', val: 'no' };
            return { text: 'My shelves don\'t compare them.', val: 'unknown' };
        }
        if (chip === 'odd') {
            if (!even) return { text: 'Yes, ' + SYM[a.a] + ' is odd.', val: 'yes' };
            if (!odd) return { text: 'No, ' + SYM[a.a] + ' is even.', val: 'no' };
            return { text: 'My shelves don\'t say.', val: 'unknown' };
        }
        return null;
    }
    function chipsT2(level) {
        var k = SHELF[level].k, out = [], i, j;   // solo: n = 2, so the symbols are the level's
        if (level === 1) out.push({ chip: 'all', a: {} });
        if (level < 3) for (i = 0; i < 6; i++) out.push({ chip: 'shelf', a: { i: i } });
        for (i = 0; i < k; i++) for (j = 0; j < k; j++) if (i !== j) out.push({ chip: 'heavier', a: { a: i, b: j } });
        for (i = 0; i < k; i++) out.push({ chip: 'odd', a: { a: i } });
        return out;
    }
    function chipSolveT2(lock, ask) {
        var k = lock.shared.symbols.length, A = assigns(k), b = bsAll(A.N);
        lock.clues.forEach(function (c) { if (c.seat === 0) bsAndInto(b, shelfBits(c.sh, k)); });
        var rules = [];
        for (var i = 0; i < k; i++) {
            var o = ask('odd', { a: i }).val; if (o !== 'unknown') rules.push({ odd: i, yes: o === 'yes' });
            for (var j = 0; j < k; j++) if (i !== j) { var h = ask('heavier', { a: i, b: j }).val; if (h !== 'unknown') rules.push({ a: i, b: j, yes: h === 'yes' }); }
        }
        for (var x = 0; x < A.N; x++) if (has(b, x)) {
            var off = x * k, ok = rules.every(function (q) {
                if (q.odd != null) return (A.flat[off + q.odd] % 2 === 1) === q.yes;
                return (A.flat[off + q.a] > A.flat[off + q.b]) === q.yes;
            });
            if (!ok) b[x >> 5] &= ~(1 << (x & 31));
        }
        var f = firstBit(b);
        return pop(b) === 1 ? Array.prototype.slice.call(A.flat, f * k, f * k + k).join('') : null;
    }

    // ======================================================================================
    // T3 🧭 Floor Tiles (5 × 5, A–E across, 1–5 down)
    // ======================================================================================
    var FSYM = ['◐', '⬟', '✚', '◈', '☾', '⬢', '⬡', '✿', '✦', '♠', '♣', '♥', '♦', '☀', '☂', '♫', '⚑', '✈', '☘', '⚓'];
    var FLOOR = {
        1: { moves: 6, walls: [0, 0], syms: 8, bumps: 0, turns: false },
        2: { moves: 9, walls: [4, 6], syms: 10, bumps: 1, turns: false },
        3: { moves: 10, walls: [5, 7], syms: 12, bumps: 2, turns: true }
    };
    var DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1], ARROW = { U: 0, R: 1, D: 2, L: 3 };
    var MOVE_TEXT = { U: '⬆ up', D: '⬇ down', L: '⬅ left', R: '➡ right' }, TURN_TEXT = { F: '⬆ step', L: '↰ turn left', R: '↱ turn right' };
    var FACE = ['⬆ up', '➡ right', '⬇ down', '⬅ left'];
    function tname(t) { return 'ABCDE'.charAt(t % 5) + (Math.floor(t / 5) + 1); }
    function nb(t, d) { var r = Math.floor(t / 5) + DR[d], c = t % 5 + DC[d]; return r < 0 || r > 4 || c < 0 || c > 4 ? -1 : r * 5 + c; }
    function wallSet(walls) { var w = new Uint8Array(100); walls.forEach(function (x) { var u = nb(x[0], x[1]); w[x[0] * 4 + x[1]] = 1; w[u * 4 + (x[1] + 2) % 4] = 1; }); return w; }
    function stepT(w, t, d, ignore) { var u = nb(t, d); if (u < 0 || (!ignore && w[t * 4 + d])) return { t: t, bump: true }; return { t: u, bump: false }; }
    function walk(world, route, facing, ignore, upto) {
        var w = world.ws || (world.ws = wallSet(world.walls)), t = world.start, f = facing || 0, bumps = 0;
        var end = upto == null ? route.length : upto;
        for (var i = 0; i < end; i++) {
            var m = route[i];
            if (world.turns) { if (m === 'L') { f = (f + 3) % 4; continue; } if (m === 'R') { f = (f + 1) % 4; continue; } }
            var s = stepT(w, t, world.turns ? f : ARROW[m], ignore); t = s.t; if (s.bump) bumps++;
        }
        return { end: t, bumps: bumps };
    }
    function connected(walls) {
        var w = wallSet(walls), seen = new Uint8Array(25), q = [0]; seen[0] = 1;
        while (q.length) { var t = q.pop(); for (var d = 0; d < 4; d++) { var s = stepT(w, t, d); if (!s.bump && !seen[s.t]) { seen[s.t] = 1; q.push(s.t); } } }
        for (var i = 0; i < 25; i++) if (!seen[i]) return false; return true;
    }
    function randWalls(r, cnt, region) {
        for (var tries = 0; tries < 50; tries++) {
            var all = [];
            for (var t = 0; t < 25; t++) [1, 2].forEach(function (d) { var u = nb(t, d); if (u >= 0 && (!region || (region(t) && region(u)))) all.push([t, d]); });
            var walls = shuffle(r, all).slice(0, cnt);
            if (connected(walls)) return walls;
        }
        return null;
    }
    function randRoute(r, len, turns) {
        var out = [];
        for (var i = 0; i < len; i++) out.push(turns ? (r() < 0.6 ? 'F' : r() < 0.5 ? 'L' : 'R') : pick(r, ['U', 'D', 'L', 'R']));
        return out;
    }
    function inLeft(t) { return t % 5 < 3; }
    function floorParts(n) { return n === 2 ? ['map', 'route'] : n === 3 ? ['map', 'r1', 'r2'] : ['mapL', 'mapR', 'r1', 'r2']; }
    function mapLines(world, region) {
        var lines = ['    ' + 'ABCDE'.split('').filter(function (x, c) { return !region || region(c); }).join('   ')], ws = world.ws || (world.ws = wallSet(world.walls));
        for (var row = 0; row < 5; row++) {
            var line = (row + 1) + '   ', under = '    ';
            for (var c = 0; c < 5; c++) {
                if (region && !region(c)) continue;
                var t = row * 5 + c, ch = t === world.start ? '★' : (world.sym[t] || '·');
                line += ch + (c < 4 && (!region || region(c + 1)) ? (ws[t * 4 + 1] ? ' ┃ ' : '   ') : (c < 4 && ws[t * 4 + 1] ? ' ┃' : ''));
                under += (ws[t * 4 + 2] ? '━' : ' ') + '   ';
            }
            lines.push(line.replace(/\s+$/, ''));
            if (row < 4 && under.trim()) lines.push(under.replace(/\s+$/, ''));
        }
        return lines;
    }
    function genT3(r, level, n, solo) {
        for (var att = 0; att < 10; att++) { var lock = tryT3(r, level, n, solo); if (lock) return lock; }
        return null;
    }
    function tryT3(r, level, n, solo) {
        var cfg = FLOOR[level], i;
        var nw = cfg.walls[0] + ri(r, cfg.walls[1] - cfg.walls[0] + 1), walls = randWalls(r, nw);
        if (!walls) return null;
        var world = { walls: walls, start: ri(r, 25), facing: cfg.turns ? ri(r, 4) : 0, turns: cfg.turns, sym: {} };
        var route = randRoute(r, cfg.moves, cfg.turns);
        if (cfg.turns && route.filter(function (m) { return m === 'F'; }).length < 6) return null;
        var w = walk(world, route, world.facing, false), ig = walk(world, route, world.facing, true);
        if (w.bumps < cfg.bumps || w.end === world.start) return null;
        if (level > 1 && ig.end === w.end) return null;
        var tiles = [w.end];
        if (level > 1) { if (ig.end === world.start) return null; tiles.push(ig.end); }
        shuffle(r, range(25)).forEach(function (t) { if (tiles.length < cfg.syms && t !== world.start && tiles.indexOf(t) < 0) tiles.push(t); });
        var ids = shuffle(r, FSYM.slice());
        tiles.forEach(function (t, j) { world.sym[t] = ids[j]; });
        world.route = route;
        var parts = floorParts(n), h = Math.ceil(route.length / 2);
        var seatOf = solo ? range(parts.length) : shuffle(r, range(parts.length));
        var lock = {
            t: 'T3', world: world,
            shared: { pad: FSYM.slice(), note: 'A move into a wall or off the floor is a bump: you stay.' + (cfg.turns ? ' Turns do not move you.' : '') },
            clues: parts.map(function (p, j) {
                var c = { seat: seatOf[j], part: p, need: false };
                if (p === 'map' || p === 'mapL' || p === 'mapR') {
                    var reg = p === 'map' ? null : p === 'mapL' ? function (c) { return c < 3; } : function (c) { return c >= 3; };
                    c.text = p === 'map' ? 'The map' : p === 'mapL' ? 'The map, columns A–C' : 'The map, columns D–E';
                    c.lines = mapLines(world, reg);
                    var inR = function (t) { return !reg || reg(t % 5); };
                    c.start = inR(world.start) ? tname(world.start) : null;
                    c.walls = walls.filter(function (x) { return inR(x[0]) || inR(nb(x[0], x[1])); }).map(function (x) { return tname(x[0]) + (x[1] === 1 ? '|' : '_') + tname(nb(x[0], x[1])); });
                    c.symbols = Object.keys(world.sym).filter(function (t) { return inR(+t); }).map(function (t) { return { tile: tname(+t), sym: world.sym[t] }; });
                } else {
                    var from = p === 'r2' ? h : 0, to = p === 'r1' ? h : route.length;
                    c.text = p === 'route' ? 'The route' : 'The route, moves ' + (from + 1) + '–' + to;
                    c.from = from; c.moves = route.slice(from, to);
                    c.lines = (cfg.turns && from === 0 ? ['Start facing ' + FACE[world.facing]] : []).concat(c.moves.map(function (m, q) { return 'Move ' + (from + q + 1) + ': ' + (cfg.turns ? TURN_TEXT[m] : MOVE_TEXT[m]); }));
                    if (cfg.turns && from === 0) c.facing = world.facing;
                }
                return c;
            }),
            answer: world.sym[w.end], answerText: world.sym[w.end] + ' on ' + tname(w.end), space: FSYM.length,
            bumps: w.bumps, ignoreEnd: level > 1 ? world.sym[ig.end] : null
        };
        var half = walk(world, route, world.facing, false, Math.floor(route.length / 2)).end;
        lock.hints = [{ k: 1, text: 'Remember: a wall means you stay' }, { k: 2, text: 'After ' + Math.floor(route.length / 2) + ' moves you are on ' + tname(half), reveal: { tile: tname(half), after: Math.floor(route.length / 2) } }];
        // the MAP alone: the end could be any of ≥ 6 symbol tiles (n = 2, 3)
        if (parts[0] === 'map' && solveT3(lock, [0], 99).n < 6) return null;
        return lock;
    }
    /** what the visible parts allow: exact when the whole map is seen, else witness worlds (a lower bound, enough for "≥ 2") */
    function solveT3(lock, idx, limit) {
        var world = lock.world, parts = idx.map(function (i) { return lock.clues[i].part; });
        var see = function (p) { return parts.indexOf(p) >= 0; };
        var mapAll = see('map') || (see('mapL') && see('mapR'));
        var route = world.route, h = Math.ceil(route.length / 2);
        var segs = see('route') || (!lock.clues.some(function (c) { return c.part === 'r1'; }) ? false : null);
        var segList = lock.clues.some(function (c) { return c.part === 'route'; }) ? [{ from: 0, to: route.length, vis: see('route') }] : [{ from: 0, to: h, vis: see('r1') }, { from: h, to: route.length, vis: see('r2') }];
        var faceKnown = !world.turns || segList[0].vis;
        var toks = world.turns ? ['F', 'L', 'R'] : ['U', 'D', 'L', 'R'];
        var found = {};
        found[lock.answer] = 1; void segs;
        if (mapAll) {
            if (segList.every(function (s) { return s.vis; })) return { n: 1, one: lock.answer };
            var ws = world.ws || (world.ws = wallSet(world.walls)), st = new Uint8Array(100), f;
            if (faceKnown) st[world.start * 4 + world.facing] = 1; else for (f = 0; f < 4; f++) st[world.start * 4 + f] = 1;
            var apply = function (st, m) {
                var nx = new Uint8Array(100);
                for (var x = 0; x < 100; x++) if (st[x]) {
                    var t = x >> 2, ff = x & 3;
                    if (world.turns && m === 'L') nx[t * 4 + (ff + 3) % 4] = 1;
                    else if (world.turns && m === 'R') nx[t * 4 + (ff + 1) % 4] = 1;
                    else nx[stepT(ws, t, world.turns ? ff : ARROW[m]).t * 4 + ff] = 1;
                }
                return nx;
            };
            segList.forEach(function (s) {
                for (var i = s.from; i < s.to; i++) {
                    if (s.vis) st = apply(st, route[i]);
                    else { var u = new Uint8Array(100); toks.forEach(function (m) { var a = apply(st, m); for (var x = 0; x < 100; x++) u[x] |= a[x]; }); st = u; }
                }
            });
            found = {};
            for (var x = 0; x < 100; x++) if (st[x] && world.sym[x >> 2]) found[world.sym[x >> 2]] = 1;
            var keys = Object.keys(found);
            return { n: keys.length, one: keys.length === 1 ? keys[0] : null };
        }
        var r = rng(hashStr(lock.answer + '|' + parts.join(',') + '|' + world.start));
        var hideL = !see('map') && !see('mapL'), hideR = !see('map') && !see('mapR');
        var visSyms = Object.keys(world.sym).filter(function (t) { var c = (+t) % 5; return (c < 3 && !hideL) || (c >= 3 && !hideR); }).map(function (t) { return world.sym[t]; });
        for (var tr = 0; tr < 80 && Object.keys(found).length < limit; tr++) {
            var alt = { turns: world.turns, sym: {}, walls: [], start: world.start, facing: faceKnown ? world.facing : ri(r, 4) };
            var region = function (t) { var c = t % 5; return (c < 3 && hideL) || (c >= 3 && hideR); };
            var keep = world.walls.filter(function (x) { return !(region(x[0]) && region(nb(x[0], x[1]))); });
            var nHidden = world.walls.length - keep.length;
            var extra = randWalls(r, nHidden + ri(r, 2), region) || [];
            alt.walls = keep.concat(extra);
            if (region(world.start)) alt.start = pick(r, range(25).filter(region));
            Object.keys(world.sym).forEach(function (t) { if (!region(+t)) alt.sym[t] = world.sym[t]; });
            var free = shuffle(r, range(25).filter(function (t) { return region(t) && t !== alt.start; }));
            var pool = shuffle(r, FSYM.filter(function (s) { return visSyms.indexOf(s) < 0; }));
            var cnt = Math.min(free.length, 3 + ri(r, 6));
            for (var q = 0; q < cnt; q++) alt.sym[free[q]] = pool[q];
            var rt = [];
            segList.forEach(function (s) { for (var i = s.from; i < s.to; i++) rt.push(s.vis ? route[i] : pick(r, toks)); });
            var e = walk(alt, rt, alt.facing, false).end;
            if (alt.sym[e]) found[alt.sym[e]] = 1;
        }
        var k2 = Object.keys(found);
        return { n: k2.length, one: k2.length === 1 ? k2[0] : null };
    }
    function pipT3(v, chip, a) {
        var mine = v.share, all = [], face = null;
        mine.forEach(function (c) { if (c.moves) { c.moves.forEach(function (m, q) { all[c.from + q] = m; }); if (c.facing != null) face = c.facing; } });
        var turns = v.level === 3, txt = function (m) { return turns ? TURN_TEXT[m] : MOVE_TEXT[m]; };
        if (chip === 'all') return { text: 'My route: ' + (face != null ? 'start facing ' + FACE[face] + ' · ' : '') + all.map(txt).join(' · '), val: all.slice() };
        if (chip === 'move') { var m = all[a.k]; return m ? { text: 'Move ' + (a.k + 1) + ': ' + txt(m), val: m } : { text: a.k < (v.shared.moves || 99) ? CANT : 'There is no move ' + (a.k + 1) + '.', val: null }; }
        if (chip === 'facing') return face != null ? { text: 'Start facing ' + FACE[face], val: face } : { text: CANT, val: null };
        return null;
    }
    function chipsT3(level) {
        var out = [], cfg = FLOOR[level];
        if (level === 1) out.push({ chip: 'all', a: {} });
        for (var k = 0; k < cfg.moves; k++) out.push({ chip: 'move', a: { k: k } });
        if (level === 3) out.push({ chip: 'facing', a: {} });
        return out;
    }
    function chipSolveT3(lock, ask) {
        var world = lock.world, route = [];
        for (var k = 0; k < world.route.length; k++) { var m = ask('move', { k: k }).val; if (!m) return null; route.push(m); }
        var f = world.turns ? ask('facing', {}).val : 0;
        if (f == null) return null;
        // the player's own map (seat 0 holds it in solo)
        return world.sym[walk(world, route, f, false).end] || null;
    }

    // ======================================================================================
    // T4 🔣 Glyph Key
    // ======================================================================================
    var OUTL = ['○', '△', '◇', '⌂', '∪'], OUTN = ['circle', 'triangle', 'diamond', 'house', 'cup'];
    var STRK = ['↑', '→', '↓', '←'], DOTN = ['dot inside', 'dot outside'];
    var GLYPH = { 1: { K: 6, tw: 0 }, 2: { K: 9, tw: 2 }, 3: { K: 12, tw: 3 } };
    function gdiff(a, b) { return (a.o !== b.o) + (a.s !== b.s) + (a.d !== b.d); }
    function isTwin(a, b) { return a.o === b.o && ((a.s === b.s && a.d !== b.d) || (a.d === b.d && a.s === (b.s ^ 2))); }
    function gsame(a, b) { return a.o === b.o && a.s === b.s && a.d === b.d; }
    function gtext(g, withFill) { return OUTL[g.o] + ' ' + OUTN[g.o] + ' · stroke ' + STRK[g.s] + ' · ' + DOTN[g.d] + (withFill ? ' · ' + (g.f ? 'filled' : 'hollow') : ''); }
    function genT4(r, level, n, solo) {
        var cfg = GLYPH[level], key = [], twins = [], t, g;
        function oneDiffWith(g) { return key.filter(function (x) { return isTwin(x, g); }).length; }
        for (t = 0; t < 400 && twins.length < cfg.tw; t++) {
            g = { o: ri(r, 5), s: ri(r, 4), d: ri(r, 2) };
            var g2 = r() < 0.5 ? { o: g.o, s: g.s, d: 1 - g.d } : { o: g.o, s: g.s ^ 2, d: g.d };
            if (key.some(function (x) { return gsame(x, g) || gsame(x, g2) || isTwin(x, g) || isTwin(x, g2); })) continue;
            twins.push([key.length, key.length + 1]); key.push(g, g2);
        }
        for (t = 0; t < 2000 && key.length < cfg.K; t++) {
            g = { o: ri(r, 5), s: ri(r, 4), d: ri(r, 2) };
            if (key.some(function (x) { return gsame(x, g); }) || oneDiffWith(g)) continue;
            key.push(g);
        }
        if (key.length < cfg.K || twins.length < cfg.tw) return null;
        var digits = shuffle(r, range(10)).slice(0, Math.min(10, cfg.K));
        while (digits.length < cfg.K) digits.push(ri(r, 10));
        shuffle(r, digits);
        if (twins.some(function (p) { return digits[p[0]] === digits[p[1]]; })) return null;
        var entries = key.map(function (g, i) { return { g: g, digit: digits[i], twin: twins.some(function (p) { return p.indexOf(i) >= 0; }) }; });
        var codeIdx = shuffle(r, range(cfg.K)).slice(0, 4);
        if (level > 1 && !codeIdx.some(function (i) { return entries[i].twin; })) return null;
        var fills = codeIdx.map(function () { return level === 3 && r() < 0.5 ? 1 : 0; });
        if (level === 3 && !fills.some(Boolean)) fills[ri(r, 4)] = 1;
        var ans = codeIdx.map(function (i, p) { return (entries[i].digit + fills[p]) % 10; });
        // the key card order (what the KEY phone shows), and halves for 3–4 players
        for (var d = 0; d < 20; d++) {
            var order = shuffle(r, range(cfg.K)), hK = Math.ceil(cfg.K / 2);
            var half = function (e) { return order.indexOf(e) < hK ? 0 : 1; };
            if (n >= 3 && !(codeIdx.some(function (e) { return half(e) === 0; }) && codeIdx.some(function (e) { return half(e) === 1; }))) continue;
            var seats = solo ? [0, 1, 2, 3] : shuffle(r, range(n));
            var clues = [];
            codeIdx.forEach(function (e, p) {
                var cs = n === 4 ? seats[p < 2 ? 0 : 1] : seats[0];
                var g = { o: entries[e].g.o, s: entries[e].g.s, d: entries[e].g.d }; if (level === 3) g.f = fills[p];
                clues.push({ seat: cs, kind: 'code', pos: p, g: g, entry: order.indexOf(e), text: 'Glyph ' + (p + 1) + ': ' + gtext(g, level === 3), need: true });
            });
            order.forEach(function (e, q) {
                var ks = n === 2 ? seats[1] : n === 3 ? seats[1 + half(e)] : seats[2 + half(e)];
                clues.push({ seat: ks, kind: 'key', entry: q, g: entries[e].g, digit: entries[e].digit, text: gtext(entries[e].g, false) + ' = ' + entries[e].digit, need: codeIdx.indexOf(e) >= 0 });
            });
            var lock = {
                t: 'T4', shared: { glyphs: 4, note: 'Glyphs are made of an outline, a stroke that points one way and a dot inside or outside' + (level === 3 ? ', hollow or filled' : '') + '.' },
                keyRule: level === 3 ? 'The key shows hollow glyphs. A filled glyph is its digit + 1 (9 → 0).' : null,
                clues: clues, answer: ans.join(''), answerText: ans.join(' '), space: 10000,
                twins: twins.map(function (p) { return [order.indexOf(p[0]), order.indexOf(p[1])]; })
            };
            lock.hints = [{ k: 1, text: 'Watch the twins: check which way the stroke points' }, { k: 2, text: 'The first digit is ' + ans[0], reveal: { pos: 1, digit: ans[0] } }];
            return lock;
        }
        return null;
    }
    function solveT4(lock, idx) {
        var vis = {}; idx.forEach(function (i) { vis[i] = 1; });
        var codes = [], keys = {};
        lock.clues.forEach(function (c, i) { if (c.kind === 'code' && vis[i]) codes[c.pos] = c; if (c.kind === 'key' && vis[i]) keys[c.entry] = c; });
        var n = 1, out = '';
        for (var p = 0; p < 4; p++) {
            var c = codes[p], k = c && keys[c.entry];
            if (!c || !k) { n *= 10; continue; }
            out += (k.digit + (c.g.f ? 1 : 0)) % 10;
        }
        return { n: n, one: n === 1 ? out : null };
    }
    function pipT4(v, chip, a) {
        var mine = v.share.filter(function (c) { return c.kind === 'key'; }), rule = v.level === 3;
        if (chip !== 'what' && chip !== 'describe') return null;
        if (!mine.length) return { text: CANT, val: null };
        var m = mine.filter(function (c) { return (a.o == null || c.g.o === a.o) && (a.s == null || c.g.s === a.s) && (a.d == null || c.g.d === a.d); });
        if (!m.length) return { text: 'No glyph like that on my key.', val: 'none' };
        if (m.length > 1) {
            var part = ['s', 'd', 'o'].filter(function (p) { return a[p] == null && m.some(function (c) { return c.g[p] !== m[0].g[p]; }); })[0];
            return { text: 'Two of mine fit — ' + (part === 's' ? 'which way is the stroke?' : part === 'd' ? 'is the dot inside or outside?' : 'what is the outline?'), val: 'more', ask: part };
        }
        var dg = m[0].digit;
        if (!rule) return { text: 'That\'s ' + dg, val: dg };
        if (a.f == null) return { text: 'Hollow, that\'s ' + dg + '; filled, ' + (dg + 1) % 10, val: 'fill?', hollow: dg };
        return { text: a.f ? 'Filled: that\'s ' + (dg + 1) % 10 + ' (' + dg + ' + 1)' : 'That\'s ' + dg, val: a.f ? (dg + 1) % 10 : dg };
    }
    function chipsT4(level) {
        var out = [];
        for (var o = 0; o < 5; o++) for (var s = 0; s < 4; s++) for (var d = 0; d < 2; d++) {
            if (level === 3) { out.push({ chip: 'describe', a: { o: o, s: s, d: d, f: 0 } }); out.push({ chip: 'describe', a: { o: o, s: s, d: d, f: 1 } }); }
            else out.push({ chip: level === 1 ? 'what' : 'describe', a: { o: o, s: s, d: d } });
        }
        return out;
    }
    function chipSolveT4(lock, ask) {
        var out = '';
        for (var p = 0; p < 4; p++) {
            var c = lock.clues.filter(function (x) { return x.kind === 'code' && x.pos === p && x.seat === 0; })[0];
            if (!c) return null;
            var v = ask('describe', c.g).val;
            if (typeof v !== 'number') return null;
            out += v;
        }
        return out;
    }

    // ======================================================================================
    // T5 💡 Switch Board
    // ======================================================================================
    var SWB = { 1: { K: 5, lo: 1, hi: 2 }, 2: { K: 5, lo: 2, hi: 3 }, 3: { K: 6, lo: 2, hi: 4, master: true } };
    var LET = 'ABCDEF';
    function bitc(x) { var c = 0; while (x) { c += x & 1; x >>= 1; } return c; }
    function lampsOf(m, K) { var s = []; for (var i = 0; i < K; i++) if ((m >> i) & 1) s.push(LET.charAt(i)); return s; }
    function rankOk(masks, K) {
        var rows = masks.slice(), rank = 0;
        for (var b = 0; b < K; b++) {
            var p = -1; for (var i = rank; i < rows.length; i++) if ((rows[i] >> b) & 1) { p = i; break; }
            if (p < 0) continue;
            var t = rows[p]; rows[p] = rows[rank]; rows[rank] = t;
            for (i = 0; i < rows.length; i++) if (i !== rank && ((rows[i] >> b) & 1)) rows[i] ^= rows[rank];
            rank++;
        }
        return rank === K;
    }
    var achCache = {};
    function achievable(level) {
        if (achCache[level]) return achCache[level];
        var c = SWB[level], K = c.K, S = 1 << K, allowed = [];
        for (var m = 1; m < S; m++) allowed.push(m);   // a switch whose card you have not seen may flip any lamps
        var ach = [null, new Uint8Array(S)];
        allowed.forEach(function (m) { ach[1][m] = 1; });
        for (var k = 2; k <= K; k++) { ach[k] = new Uint8Array(S); for (var x = 0; x < S; x++) if (ach[k - 1][x]) allowed.forEach(function (m) { ach[k][x ^ m] = 1; }); }
        return (achCache[level] = ach);
    }
    function patText(m, K) { var s = []; for (var i = 0; i < K; i++) s.push(LET.charAt(i) + ((m >> i) & 1 ? '●' : '○')); return s.join(' '); }
    function swText(i, m, K) { return m === (1 << K) - 1 && K === 6 ? 'Switch ' + (i + 1) + ' is the master: it flips every lamp' : 'Switch ' + (i + 1) + ' flips lamp' + (bitc(m) > 1 ? 's ' : ' ') + lampsOf(m, K).join(' and '); }
    function genT5(r, level, n, solo) {
        var c = SWB[level], K = c.K, masks = [], i, tries = 0;
        var mi = c.master ? ri(r, K) : -1;
        do { masks = []; for (i = 0; i < K; i++) {
            if (i === mi) { masks.push((1 << K) - 1); continue; }
            var w = c.lo + ri(r, c.hi - c.lo + 1), lamps = shuffle(r, range(K)).slice(0, w), m = 0;
            lamps.forEach(function (x) { m |= 1 << x; }); masks.push(m);
        } } while (!rankOk(masks, K) && ++tries < 40);
        if (!rankOk(masks, K)) return no('T5:rank');
        var start = ri(r, 1 << K), set = 0, sz = 2 + ri(r, K - 2);
        shuffle(r, range(K)).slice(0, sz).forEach(function (x) { set |= 1 << x; });
        var target = start; for (i = 0; i < K; i++) if ((set >> i) & 1) target ^= masks[i];
        for (var d = 0; d < 12; d++) {
            var seat = dealCards(r, K, n);
            var lock = {
                t: 'T5', level: level, shared: { lamps: K, switches: K, start: start, target: target, startText: patText(start, K), targetText: patText(target, K), note: 'The lamps light only on ▸ Try.' },
                clues: masks.map(function (m, j) { return { seat: seat[j], sw: j, mask: m, text: swText(j, m, K), need: true }; }),
                answer: range(K).map(function (j) { return (set >> j) & 1 ? '1' : '0'; }).join(''),
                answerText: 'switches up: ' + range(K).filter(function (j) { return (set >> j) & 1; }).map(function (j) { return j + 1; }).join(', '),
                space: 1 << K
            };
            var ok = true;
            for (var s = 0; s < n && ok; s++) {
                var alone = [], wo = [];
                lock.clues.forEach(function (x, j) { (x.seat === s ? alone : wo).push(j); });
                if (!alone.length || solveT5(lock, alone, 99).n < 4) ok = false;
                if (n > 2 && solveT5(lock, wo, 2).n < 2) ok = false;
            }
            if (!ok) continue;
            if (lock.clues.some(function (x, j) { return solveT5(lock, range(K).filter(function (q) { return q !== j; }), 2).n === 1; })) return null;
            var on = range(K).filter(function (j) { return (set >> j) & 1; }), sw = pick(r, on), diff = lampsOf(start ^ target, K);
            lock.hints = [{ k: 1, text: 'Compare start and target: only lamps ' + diff.join(', ') + ' must change', reveal: { lamps: diff } }, { k: 2, text: 'Switch ' + (sw + 1) + ' is up', reveal: { switch: sw + 1 } }];
            return lock;
        }
        return null;
    }
    function solveT5(lock, idx, limit) {
        var K = lock.shared.switches, ach = achievable(lock.level), known = {}, d = lock.shared.start ^ lock.shared.target, n = 0, one = null;
        idx.forEach(function (i) { known[lock.clues[i].sw] = lock.clues[i].mask; });
        for (var S = 0; S < (1 << K); S++) {
            var rres = d, unk = 0;
            for (var j = 0; j < K; j++) if ((S >> j) & 1) { if (known[j] != null) rres ^= known[j]; else unk++; }
            if (unk ? ach[unk][rres] : rres === 0) { n++; one = S; if (n >= (limit || 1e9)) break; }
        }
        return { n: n, one: n === 1 ? range(K).map(function (j) { return (one >> j) & 1 ? '1' : '0'; }).join('') : null };
    }
    function pipT5(v, chip, a) {
        var c = v.share.filter(function (x) { return x.sw === a.k; })[0];
        if (chip === 'flips') return c ? { text: c.text, val: c.mask } : { text: CANT, val: null };
        if (chip === 'flipLamp') return c ? ((c.mask >> a.x) & 1 ? { text: 'Yes, switch ' + (a.k + 1) + ' flips lamp ' + LET.charAt(a.x) + '.', val: 'yes' } : { text: 'No, switch ' + (a.k + 1) + ' does not flip lamp ' + LET.charAt(a.x) + '.', val: 'no' }) : { text: CANT, val: null };
        return null;
    }
    function chipsT5(level) {
        var K = SWB[level].K, out = [];
        for (var k = 0; k < K; k++) { if (level < 3) out.push({ chip: 'flips', a: { k: k } }); else for (var x = 0; x < K; x++) out.push({ chip: 'flipLamp', a: { k: k, x: x } }); }
        return out;
    }
    function chipSolveT5(lock, ask) {
        var K = lock.shared.switches, masks = [];
        lock.clues.forEach(function (c) { if (c.seat === 0) masks[c.sw] = c.mask; });
        for (var k = 0; k < K; k++) if (masks[k] == null) {
            var m = 0;
            for (var x = 0; x < K; x++) { var v = ask('flipLamp', { k: k, x: x }).val; if (v == null) return null; if (v === 'yes') m |= 1 << x; }
            masks[k] = m;
        }
        var d = lock.shared.start ^ lock.shared.target, hits = [];
        for (var S = 0; S < (1 << K); S++) { var e = 0; for (var j = 0; j < K; j++) if ((S >> j) & 1) e ^= masks[j]; if (e === d) hits.push(S); }
        return hits.length === 1 ? range(K).map(function (j) { return (hits[0] >> j) & 1 ? '1' : '0'; }).join('') : null;
    }

    // ======================================================================================
    // T6 🔢 Torn Strip — one rule from a library; every rule with every parameter is checked
    // ======================================================================================
    function dsum(x) { var s = 0; while (x) { s += x % 10; x = Math.floor(x / 10); } return s; }
    var FAMS = [
        { id: 'add', lv: 1, hint: 'It adds the same number each time', ps: function (f) { for (var a = 1; a <= 60; a++) for (var k = 2; k <= 15; k++) f([a, k]); }, seq: function (p) { return range(8).map(function (i) { return p[0] + p[1] * i; }); } },
        { id: 'sub', lv: 1, hint: 'It takes away the same number each time', ps: function (f) { for (var a = 50; a <= 200; a++) for (var k = 2; k <= 15; k++) f([a, k]); }, seq: function (p) { return range(8).map(function (i) { return p[0] - p[1] * i; }); } },
        { id: 'dbl', lv: 1, hint: 'Each number doubles', ps: function (f) { for (var a = 1; a <= 7; a++) f([a]); }, seq: function (p) { return range(8).map(function (i) { return p[0] * Math.pow(2, i); }); } },
        { id: 'grow', lv: 2, hint: 'The steps grow by one each time', ps: function (f) { for (var a = 1; a <= 40; a++) for (var s = 1; s <= 6; s++) f([a, s]); }, seq: function (p) { var o = [p[0]]; for (var i = 1; i < 8; i++) o.push(o[i - 1] + p[1] + i - 1); return o; } },
        { id: 'alt', lv: 2, hint: 'It takes turns: add one number, then take away another', ps: function (f) { for (var a = 1; a <= 60; a++) for (var x = 2; x <= 15; x++) for (var y = 1; y <= 14; y++) if (x !== y) f([a, x, y]); }, seq: function (p) { var o = [p[0]]; for (var i = 1; i < 8; i++) o.push(o[i - 1] + (i % 2 ? p[1] : -p[2])); return o; } },
        { id: 'fib', lv: 2, hint: 'Each number is the two before it added', ps: function (f) { for (var a = 1; a <= 12; a++) for (var b = 1; b <= 12; b++) f([a, b]); }, seq: function (p) { var o = [p[0], p[1]]; for (var i = 2; i < 8; i++) o.push(o[i - 1] + o[i - 2]); return o; } },
        { id: 'dblInc', lv: 3, hint: 'It takes turns: double, then add 1', ps: function (f) { for (var a = 1; a <= 9; a++) f([a]); }, seq: function (p) { var o = [p[0]]; for (var i = 1; i < 8; i++) o.push(i % 2 ? o[i - 1] * 2 : o[i - 1] + 1); return o; } },
        { id: 'incDbl', lv: 3, hint: 'It takes turns: add 1, then double', ps: function (f) { for (var a = 1; a <= 9; a++) f([a]); }, seq: function (p) { var o = [p[0]]; for (var i = 1; i < 8; i++) o.push(i % 2 ? o[i - 1] + 1 : o[i - 1] * 2); return o; } },
        { id: 'sq', lv: 3, hint: 'Square numbers, moved up or down a little', ps: function (f) { for (var c = 0; c <= 20; c++) for (var k = -5; k <= 5; k++) if (k) f([c, k]); }, seq: function (p) { return range(8).map(function (i) { return (i + 1 + p[0]) * (i + 1 + p[0]) + p[1]; }); } },
        { id: 'dsum', lv: 3, hint: 'Each step adds the digit sum of the number before', ps: function (f) { for (var a = 10; a <= 150; a++) f([a]); }, seq: function (p) { var o = [p[0]]; for (var i = 1; i < 8; i++) o.push(o[i - 1] + dsum(o[i - 1])); return o; } }
    ];
    // Stage 1 change: a strip of 4 readable numbers, numbers 1–2 on one phone and 3–4 on the other, the answer is
    // number 5. The draft (7 numbers, odd / even, the 8th) failed rule 4b on every rule of the library: 3–4 numbers
    // pin a 1–3 number rule, and the phone with numbers 2, 4, 6 reads the 8th straight off every "in turns" rule.
    var SEEN = 4, ANS = 4;
    var strip = null;
    function stripLib() {
        if (strip) return strip;
        var inst = [], idx = new Map();
        FAMS.forEach(function (F, fi) {
            F.ps(function (p) {
                var s = F.seq(p).slice(0, ANS + 1);
                if (s.some(function (x) { return x < 0 || x > 999; })) return;
                var id = inst.length; inst.push({ f: fi, p: p, s: s });
                for (var i = 0; i < SEEN; i++) { var key = i * 1000 + s[i], l = idx.get(key); if (!l) idx.set(key, l = []); l.push(id); }
            });
        });
        return (strip = { inst: inst, idx: idx });
    }
    /** the rule instances (every family × every parameter) that fit the numbers seen: known = [[pos 0–3, value], …] */
    function stripFits(known) {
        var S = stripLib();
        if (!known.length) return S.inst;
        var best = null;
        known.forEach(function (kv) { var l = S.idx.get(kv[0] * 1000 + kv[1]) || []; if (!best || l.length < best.length) best = l; });
        return best.filter(function (id) { var s = S.inst[id].s; return known.every(function (kv) { return s[kv[0]] === kv[1]; }); }).map(function (id) { return S.inst[id]; });
    }
    function genT6(r, level, n, solo) {
        if (n !== 2) return no('T6:n');   // a 2-phone lock: 3–4 players never draw it (see the doc)
        var fams = FAMS.filter(function (F) { return F.lv === level; }), F = pick(r, fams), all = [];
        F.ps(function (p) { all.push(p); });
        var p = pick(r, all), s = F.seq(p).slice(0, ANS + 1);
        if (s.some(function (x) { return x < 0 || x > 999; })) return no('T6:range');
        var fits = stripFits(range(SEEN).map(function (i) { return [i, s[i]]; }));
        if (fits.some(function (x) { return x.s[ANS] !== s[ANS] || x.f !== fits[0].f; })) return no('T6:unique');
        var first = solo ? 0 : ri(r, 2);
        var lock = {
            t: 'T6', family: F.id, params: p, shared: { length: SEEN, ask: ANS + 1, note: 'A strip of ' + SEEN + ' numbers that follow one rule. What is number ' + (ANS + 1) + '?' },
            clues: range(SEEN).map(function (i) { return { seat: i < 2 ? first : 1 - first, pos: i, val: s[i], text: 'Number ' + (i + 1) + ': ' + s[i], need: false }; }),
            answer: String(s[ANS]), answerText: s.slice(0, SEEN).join(', ') + ' → ' + s[ANS], space: 1000
        };
        for (var q = 0; q < 2; q++) if (solveT6(lock, seatClues(lock, q)).n < 2) return no('T6:alone');
        lock.hints = [{ k: 1, text: F.hint }, { k: 2, text: 'Number 3 is ' + s[2], reveal: { pos: 3, value: s[2] } }];
        if (solo && level === 3 && chipSolve(finishLock(lock, level, n, solo)) !== lock.answer) return no('T6:chip');
        return lock;
    }
    function solveT6(lock, idx) {
        var fits = stripFits(idx.map(function (i) { return [lock.clues[i].pos, lock.clues[i].val]; })), nth = {};
        fits.forEach(function (x) { nth[x.s[ANS]] = 1; });
        var k = Object.keys(nth);
        return { n: k.length, one: k.length === 1 ? k[0] : null, rules: fits.length };
    }
    function pipT6(v, chip, a) {
        var mine = {}; v.share.forEach(function (c) { mine[c.pos] = c.val; });
        if (chip === 'all') return { text: 'My numbers: ' + Object.keys(mine).map(function (k) { return 'number ' + (+k + 1) + ' is ' + mine[k]; }).join(' · '), val: mine };
        if (chip === 'num') return mine[a.k] != null ? { text: 'Number ' + (a.k + 1) + ' is ' + mine[a.k], val: mine[a.k] } : { text: CANT, val: null };
        if (chip === 'bigger') {
            if (mine[a.k] == null || mine[a.j] == null) return { text: CANT, val: null };
            if (mine[a.k] === mine[a.j]) return { text: 'They are the same.', val: 'same' };
            return mine[a.k] > mine[a.j] ? { text: 'Yes, number ' + (a.k + 1) + ' is bigger.', val: 'yes' } : { text: 'No, number ' + (a.k + 1) + ' is smaller.', val: 'no' };
        }
        return null;
    }
    function chipsT6(level) {
        var out = [];
        if (level === 1) out.push({ chip: 'all', a: {} });
        for (var k = 0; k < SEEN; k++) out.push({ chip: 'num', a: { k: k } });
        if (level === 3) for (k = 0; k < SEEN; k++) for (var j = 0; j < SEEN; j++) if (k !== j) out.push({ chip: 'bigger', a: { k: k, j: j } });
        return out;
    }
    /** 🥄🥄🥄: Pip reads ONE of its numbers (any pick must work) + yes / no comparisons */
    function chipSolveT6(lock, ask) {
        var mine = lock.clues.filter(function (c) { return c.seat === 0; }).map(function (c) { return [c.pos, c.val]; });
        var pips = range(SEEN).filter(function (k) { return ask('num', { k: k }).val != null; });
        var cmp = [];
        pips.forEach(function (k) { pips.forEach(function (j) { if (k < j) cmp.push([k, j, ask('bigger', { k: k, j: j }).val]); }); });
        var answers = pips.map(function (pk) {
            var known = mine.concat([[pk, ask('num', { k: pk }).val]]), e = {};
            stripFits(known).forEach(function (x) {
                if (cmp.every(function (c) { var a = x.s[c[0]], b = x.s[c[1]]; return c[2] === 'same' ? a === b : c[2] === 'yes' ? a > b : a < b; })) e[x.s[ANS]] = 1;
            });
            var k = Object.keys(e); return k.length === 1 ? k[0] : null;
        });
        return answers.every(function (x) { return x === answers[0]; }) ? answers[0] : null;
    }

    // ======================================================================================
    // T7 🧩 Lonely Tile
    // ======================================================================================
    var SHAPE = ['▲', '●', '■', '◆'];
    var TILE = { 1: { c: 3, s: 3, num: 3, pairs: 4, near: 0 }, 2: { c: 4, s: 4, num: 3, pairs: 6, near: 3 }, 3: { c: 4, s: 4, num: 5, pairs: 8, near: 5, turn: true } };
    function tileOf(id, cfg) { return { c: Math.floor(id / (cfg.s * cfg.num)), s: Math.floor(id / cfg.num) % cfg.s, num: id % cfg.num + 1 }; }
    function tileId(t, cfg) { return (t.c * cfg.s + t.s) * cfg.num + t.num - 1; }
    function tileKey(t) { return COLS[t.c] + SHAPE[t.s] + t.num; }
    function tileText(t) { return cl(t.c) + ' ' + SHAPE[t.s] + ' ' + t.num; }
    function same2(a, b) { return (a.c === b.c) + (a.s === b.s) + (a.num === b.num) === 2; }
    function genT7(r, level, n, solo) {
        var cfg = TILE[level], space = cfg.c * cfg.s * cfg.num, lone = ri(r, space), L = tileOf(lone, cfg);
        var near = shuffle(r, range(space).filter(function (id) { return id !== lone && same2(tileOf(id, cfg), L); }));
        var nNear = Math.min(near.length, cfg.near + ri(r, 2));
        var ids = near.slice(0, nNear);
        shuffle(r, range(space)).forEach(function (id) { if (ids.length < cfg.pairs && id !== lone && ids.indexOf(id) < 0) ids.push(id); });
        var nearCount = ids.filter(function (id) { return same2(tileOf(id, cfg), L); }).length;
        if (nearCount < cfg.near) return null;
        var cnt = range(n).map(function () { return 0; }), hold = [];
        var lseat = solo ? 0 : ri(r, n); cnt[lseat]++; hold.push({ id: lone, seat: lseat });
        ids.forEach(function (id) {
            var order = shuffle(r, range(n)).sort(function (a, b) { return cnt[a] - cnt[b]; }), a = order[0], b = order[1];
            cnt[a]++; cnt[b]++; hold.push({ id: id, seat: a }, { id: id, seat: b });
        });
        if (cnt.some(function (x) { return !x; })) return null;
        shuffle(r, hold);
        var lock = {
            t: 'T7', shared: { colours: range(cfg.c).map(cl), shapes: SHAPE.slice(0, cfg.s), numbers: cfg.num, note: 'Every tile has a twin on another phone, except one.' + (cfg.turn ? ' Tiles may be drawn turned; turning does not matter.' : '') },
            clues: hold.map(function (h) { var t = tileOf(h.id, cfg); return { seat: h.seat, tile: t, id: h.id, rot: cfg.turn ? 90 * ri(r, 4) : 0, text: tileText(t), need: true }; }),
            answer: tileKey(L), answerText: tileText(L), space: space, nearMiss: nearCount
        };
        lock.hints = [{ k: 1, seat: lseat, tpl: 'It\'s on {name} phone', text: 'It\'s on ' + seatPoss(solo, lseat) + ' phone' }, { k: 2, text: 'Its colour is ' + cl(L.c), reveal: { colour: COLS[L.c] } }];
        return lock;
    }
    function solveT7(lock, idx, limit, n) {
        var vis = {}; idx.forEach(function (i) { vis[i] = 1; });
        var seatsSeen = {}; idx.forEach(function (i) { seatsSeen[lock.clues[i].seat] = 1; });
        var hidden = range(n || lock.n).some(function (s) { return !seatsSeen[s]; });
        var count = {}; idx.forEach(function (i) { var k = tileKey(lock.clues[i].tile); count[k] = (count[k] || 0) + 1; });
        var U = Object.keys(count).filter(function (k) { return count[k] === 1; });
        var nn = U.length + (hidden ? lock.space - Object.keys(count).length : 0);
        return { n: nn, one: nn === 1 ? U[0] : null };
    }
    function pipT7(v, chip, a) {
        var mine = v.share;
        if (chip === 'all') return { text: 'My tiles: ' + mine.map(function (c) { return c.text; }).join(' · '), val: mine.map(function (c) { return tileKey(c.tile); }) };
        if (chip === 'have') {
            var k = tileKey(a), hit = mine.filter(function (c) { return tileKey(c.tile) === k; }).length;
            return hit ? { text: 'Yes, one.', val: 'yes' } : { text: 'No.', val: 'no' };
        }
        return null;
    }
    function chipsT7(level) {
        var cfg = TILE[level], out = [];
        if (level === 1) out.push({ chip: 'all', a: {} });
        for (var id = 0; id < cfg.c * cfg.s * cfg.num; id++) out.push({ chip: 'have', a: tileOf(id, cfg) });
        return out;
    }
    function chipSolveT7(lock, ask) {
        var lonely = lock.clues.filter(function (c) { return c.seat === 0 && ask('have', c.tile).val === 'no'; });
        return lonely.length === 1 ? tileKey(lonely[0].tile) : null;
    }

    // ======================================================================================
    // T8 🚪 The Door — the 🔑 digits (on the phones that opened them) + the plate (the order)
    // ======================================================================================
    var ORD = ['first', 'second', 'third', 'fourth'];
    function tk(i) { return TOKEN[i] + ' ' + TOKEN_NAME[i]; }
    function plateDefs(m, level) {
        var out = [], a, b, k;
        if (level === 1) return out;
        for (a = 0; a < m; a++) {
            for (k = 0; k < m; k++) {
                out.push({ type: 'kth', a: a, k: k, text: tk(a) + ' is ' + (k === m - 1 ? 'last' : ORD[k]), f: (function (a, k) { return function (o) { return o[k] === a; }; })(a, k) });
                out.push({ type: 'notKth', a: a, k: k, text: tk(a) + ' is not ' + (k === m - 1 ? 'last' : ORD[k]), f: (function (a, k) { return function (o) { return o[k] !== a; }; })(a, k) });
            }
            for (b = 0; b < m; b++) if (a !== b) {
                out.push({ type: 'after', a: a, b: b, text: tk(a) + ' is right after ' + tk(b), f: (function (a, b) { return function (o) { return o.indexOf(a) === o.indexOf(b) + 1; }; })(a, b) });
                out.push({ type: 'before', a: a, b: b, text: tk(a) + ' is somewhere before ' + tk(b), f: (function (a, b) { return function (o) { return o.indexOf(a) < o.indexOf(b); }; })(a, b) });
                if (a < b) out.push({ type: 'apart', a: a, b: b, text: tk(a) + ' and ' + tk(b) + ' are not next to each other', f: (function (a, b) { return function (o) { return Math.abs(o.indexOf(a) - o.indexOf(b)) > 1; }; })(a, b) });
            }
        }
        if (level === 3) {
            var dg = function (o, d) { return o.map(function (x) { return d[x]; }); };
            var odd = function (v) { return v.map(function (x, i) { return x % 2 ? i : -1; }).filter(function (i) { return i >= 0; }); };
            out.push({ type: 'd', text: 'The biggest digit is not first', f: function (o, d) { var v = dg(o, d); return v[0] !== Math.max.apply(null, v); } });
            out.push({ type: 'd', text: 'The biggest digit is first', f: function (o, d) { var v = dg(o, d); return v[0] === Math.max.apply(null, v); } });
            out.push({ type: 'd', text: 'The smallest digit is not last', f: function (o, d) { var v = dg(o, d); return v[v.length - 1] !== Math.min.apply(null, v); } });
            out.push({ type: 'd', text: 'The smallest digit is last', f: function (o, d) { var v = dg(o, d); return v[v.length - 1] === Math.min.apply(null, v); } });
            out.push({ type: 'd', text: 'The biggest digit comes before the smallest', f: function (o, d) { var v = dg(o, d); return v.indexOf(Math.max.apply(null, v)) < v.indexOf(Math.min.apply(null, v)); } });
            out.push({ type: 'd', text: 'The smallest digit comes before the biggest', f: function (o, d) { var v = dg(o, d); return v.indexOf(Math.min.apply(null, v)) < v.indexOf(Math.max.apply(null, v)); } });
            out.push({ type: 'd', text: 'The two odd digits are next to each other', f: function (o, d) { var p = odd(dg(o, d)); return p.length === 2 && p[1] - p[0] === 1; } });
            out.push({ type: 'd', text: 'The two odd digits are not next to each other', f: function (o, d) { var p = odd(dg(o, d)); return p.length === 2 && p[1] - p[0] > 1; } });
            out.push({ type: 'd', text: 'The first digit is even', f: function (o, d) { return d[o[0]] % 2 === 0; } });
            out.push({ type: 'd', text: 'The first digit is odd', f: function (o, d) { return d[o[0]] % 2 === 1; } });
            out.push({ type: 'd', text: 'The last digit is bigger than the first', f: function (o, d) { return d[o[o.length - 1]] > d[o[0]]; } });
            out.push({ type: 'd', text: 'The last digit is smaller than the first', f: function (o, d) { return d[o[o.length - 1]] < d[o[0]]; } });
        }
        out.forEach(function (x, i) { x.id = i; });
        return out;
    }
    var plateCache = {};
    function plates(m, level) { var k = m + ':' + level; return plateCache[k] || (plateCache[k] = { defs: plateDefs(m, level), orders: perms(range(m)) }); }
    function statementOf(lock, c) { if (c.st.type === 'order') return { f: function (o) { return o.join() === c.st.order.join(); } }; return plates(lock.m, lock.level).defs[c.st.id]; }
    /** the door: enumerate unknown digits (all 🔑 digits differ) × orders, stop at `limit` different answers */
    function solveT8(lock, idx, limit) {
        var m = lock.m, P = plates(m, lock.level), dig = range(m).map(function () { return null; }), sts = [];
        idx.forEach(function (i) { var c = lock.clues[i]; if (c.kind === 'token') dig[c.tok] = c.digit; else sts.push(statementOf(lock, c)); });
        var unk = range(m).filter(function (i) { return dig[i] == null; }), found = {}, n = 0, lim = limit || 1e9, one = null;
        var orders = P.orders.filter(function (o) { return sts.every(function (s) { return s.type === 'd' || s.f(o); }); });
        var dsts = sts.filter(function (s) { return s.type === 'd'; });
        (function rec(j) {
            if (n >= lim) return;
            if (j === unk.length) {
                for (var q = 0; q < orders.length && n < lim; q++) {
                    var o = orders[q];
                    if (!dsts.every(function (s) { return s.f(o, dig); })) continue;
                    var a = o.map(function (x) { return dig[x]; }).join('');
                    if (!found[a]) { found[a] = 1; n++; one = a; }
                }
                return;
            }
            for (var dd = 0; dd < 10 && n < lim; dd++) if (dig.indexOf(dd) < 0) { dig[unk[j]] = dd; rec(j + 1); dig[unk[j]] = null; }
        })(0);
        return { n: n, one: n === 1 ? one : null };
    }
    function genDoor(r, level, n, solo, tokens) {
        var m = tokens.length, P = plates(m, level), holds = range(n).map(function () { return 0; });
        tokens.forEach(function (t) { holds[t.seat]++; });
        var min = Math.min.apply(null, holds), cand = range(n).filter(function (s) { return holds[s] === min; });
        var plateSeat = solo ? (cand.indexOf(0) >= 0 ? 0 : 1) : cand[cand.length - 1];
        var dig = tokens.map(function (t) { return t.digit; });
        var order = shuffle(r, range(m)), ans = order.map(function (x) { return dig[x]; }).join('');
        var sts;
        if (level === 1) sts = [{ type: 'order', order: order, text: 'Order: ' + order.map(function (x) { return TOKEN[x]; }).join(' ') }];
        else {
            var oi = P.orders.map(function (o) { return o.join(); }).indexOf(order.join());
            var tr = P.defs.filter(function (d) { return d.type === 'd' ? d.f(order, dig) : d.f(order); });
            var bitsFor = function (d) { return bitsOf(P.orders.length, function (i) { return d.type === 'd' ? d.f(P.orders[i], dig) : d.f(P.orders[i]); }); };
            var chosen = [], bits = [], cur = bsAll(P.orders.length), pc = P.orders.length, req = [];
            if (level === 3) { var d0 = pick(r, tr.filter(function (d) { return d.type === 'd'; })); chosen.push(d0); bits.push(bitsFor(d0)); req.push(true); bsAndInto(cur, bits[0]); pc = pop(cur); }
            shuffle(r, tr.filter(function (d) { return d.type !== 'kth' || r() < 0.3; })).forEach(function (d) {
                if (pc <= 1) return;
                var b = bitsFor(d), nx = bsAnd(cur, b), np = pop(nx);
                if (np < pc) { chosen.push(d); bits.push(b); req.push(false); cur = nx; pc = np; }
            });
            if (pc !== 1 || !has(cur, oi)) return null;
            var alive = minimise(r, bits, P.orders.length, req);
            chosen = chosen.filter(function (x, i) { return alive[i]; });
            if (level === 3 && !(chosen.some(function (d) { return d.type === 'd'; }) && chosen.some(function (d) { return d.type !== 'd'; }))) return null;
            sts = chosen.map(function (d) { return { type: d.type, id: d.id, text: d.text, k: d.k, a: d.a }; });
        }
        var lock = {
            t: 'T8', m: m, plateSeat: plateSeat, order: order, shared: { digits: m, colours: TOKEN.slice(0, m), note: 'Every 🔑 is a different digit. The door wants them in the plate\'s order.' },
            clues: tokens.map(function (t, i) { return { seat: t.seat, kind: 'token', tok: i, digit: t.digit, text: '🔑 ' + TOKEN[i] + ' ' + t.digit, need: true }; })
                .concat(sts.map(function (s) { return { seat: plateSeat, kind: 'plate', st: s, text: s.text, need: true }; })),
            answer: ans, answerText: ans.split('').join(' ') + ' (' + order.map(function (x) { return TOKEN[x]; }).join(' ') + ')', space: Math.pow(10, m)
        };
        lock.hints = [{ k: 1, text: 'Put the colours in order first, then read the digits' }, { k: 2, text: 'The first digit is ' + ans[0], reveal: { pos: 1, digit: +ans[0] } }];
        return lock;
    }
    function pipT8(v, chip, a) {
        var toks = v.share.filter(function (c) { return c.kind === 'token'; }), pl = v.share.filter(function (c) { return c.kind === 'plate'; });
        if (chip === 'tokens') return toks.length ? { text: 'My 🔑: ' + toks.map(function (c) { return TOKEN[c.tok] + ' ' + c.digit; }).join(' · '), val: toks.map(function (c) { return [c.tok, c.digit]; }) } : { text: 'I have no 🔑.', val: [] };
        if (chip === 'plate') return pl.length ? { text: 'The plate: ' + pl.map(function (c) { return c.text; }).join(' · '), val: pl.length } : { text: 'The plate is on your side.', val: null };
        if (chip === 'kth') {
            if (!pl.length) return { text: 'The plate is on your side.', val: null };
            var o = pl.filter(function (c) { return c.st.type === 'order'; })[0];
            if (o) return { text: 'The ' + ORD[a.k] + ' is ' + TOKEN[o.st.order[a.k]], val: o.st.order[a.k] };
            var d = pl.filter(function (c) { return c.st.type === 'kth' && c.st.k === a.k; })[0];
            return d ? { text: 'The ' + ORD[a.k] + ' is ' + TOKEN[d.st.a], val: d.st.a } : { text: 'The plate doesn\'t say — work it out.', val: 'unknown' };
        }
        return null;
    }
    function chipsT8(level) {
        var out = [{ chip: 'tokens', a: {} }];
        if (level < 3) out.push({ chip: 'plate', a: {} });
        else for (var k = 0; k < 4; k++) out.push({ chip: 'kth', a: { k: k } });
        return out;
    }
    function chipSolveT8(lock, ask) {
        var idx = [];
        lock.clues.forEach(function (c, i) { if (c.seat === 0) idx.push(i); });
        var theirs = ask('tokens', {}).val || [];
        // what Pip read out joins the player's own clues
        theirs.forEach(function (td) { lock.clues.forEach(function (c, i) { if (c.kind === 'token' && c.tok === td[0] && c.digit === td[1] && idx.indexOf(i) < 0) idx.push(i); }); });
        var s = solveT8(lock, idx, 2);
        return s.n === 1 ? s.one : null;
    }

    // ======================================================================================
    // the room
    // ======================================================================================
    var T = {
        T1: { gen: genT1, solve: solveT1, pip: pipT1, chips: chipsT1, chip: chipSolveT1 },
        T2: { gen: genT2, solve: solveT2, pip: pipT2, chips: chipsT2, chip: chipSolveT2 },
        T3: { gen: genT3, solve: solveT3, pip: pipT3, chips: chipsT3, chip: chipSolveT3 },
        T4: { gen: genT4, solve: solveT4, pip: pipT4, chips: chipsT4, chip: chipSolveT4 },
        T5: { gen: genT5, solve: solveT5, pip: pipT5, chips: chipsT5, chip: chipSolveT5 },
        T6: { gen: genT6, solve: solveT6, pip: pipT6, chips: chipsT6, chip: chipSolveT6 },
        T7: { gen: genT7, solve: solveT7, pip: pipT7, chips: chipsT7, chip: chipSolveT7 },
        T8: { gen: null, solve: solveT8, pip: pipT8, chips: chipsT8, chip: chipSolveT8 }
    };
    var SHARE_HEAD = {
        T1: 'YOUR CARDS', T2: 'YOUR SHELVES', T3: 'YOUR PART', T4: 'YOUR PART', T5: 'YOUR WIRING CARDS', T6: 'YOUR NUMBERS', T7: 'YOUR TILES', T8: 'YOUR PART'
    };
    function finishLock(lock, level, n, solo) {
        var M = META[lock.t];
        lock.code = M.code; lock.name = M.name; lock.icon = M.icon; lock.level = level; lock.n = n; lock.solo = solo;
        if (lock.t === 'T5') lock.shared.moves = undefined;
        if (lock.t === 'T3') lock.shared.moves = lock.world.route.length;
        lock.seats = range(n).map(function (s) {
            var lines = [];
            lock.clues.forEach(function (c) {
                if (c.seat !== s) return;
                if (c.lines) { lines.push(c.text + ':'); c.lines.forEach(function (l) { lines.push('  ' + l); }); }
                else lines.push(c.text);
            });
            if (lock.t === 'T4' && lock.keyRule && lock.clues.some(function (c) { return c.seat === s && c.kind === 'key'; })) lines.push(lock.keyRule);
            if (lock.t === 'T8' && s === lock.plateSeat) { var at = lines.indexOf(lock.clues.filter(function (c) { return c.kind === 'plate'; })[0].text); lines.splice(at, 0, 'THE PLATE (the order):'); }
            return { name: seatName(solo, s), head: SHARE_HEAD[lock.t], lines: lines };
        });
        return lock;
    }
    /** what Pip may use: the shared part + Pip's own share (never the answer) */
    function pipView(lock) {
        var share = lock.clues.filter(function (c) { return c.seat === 1; }).map(function (c) { return JSON.parse(JSON.stringify(c)); });
        return { t: lock.t, level: lock.level, shared: JSON.parse(JSON.stringify(lock.shared)), share: share };
    }
    function pip(view, chip, args) { return T[view.t].pip(view, chip, args || {}); }
    function pipTable(lock) {
        var v = pipView(lock), out = [];
        T[lock.t].chips(lock.level).forEach(function (c) { var a = pip(v, c.chip, c.a); if (a) out.push({ chip: c.chip, args: c.a, text: a.text, val: a.val }); });
        return out;
    }
    /** 🥄🥄🥄 solo: the player's own share + Pip's chips only (Pip gets a view without the answer) */
    function chipSolve(lock) {
        var v = pipView(lock);
        return T[lock.t].chip(lock, function (chip, a) { return pip(v, chip, a) || { val: null }; });
    }
    /** candidates left by the clues `idx` (indices into lock.clues): { n, one }; n is capped at `limit` where it can be */
    function solve(lock, idx, limit) { return T[lock.t].solve(lock, idx, limit || 2, lock.n); }
    function check(lock, answer) { return String(answer) === lock.answer; }
    function seatClues(lock, s) { var o = []; lock.clues.forEach(function (c, i) { if (c.seat === s) o.push(i); }); return o; }

    /** rule 4 on a finished lock: one answer; each seat alone ≥ need (T1 T2 3, T5 4, T3's whole MAP 6, else 2);
        with 3–4 seats the team without any one seat ≥ 2; every clue marked `need` is needed */
    function aloneNeed(lock, s) {
        if (lock.t === 'T1' || lock.t === 'T2') return 3;
        if (lock.t === 'T5') return 4;
        if (lock.t === 'T3' && lock.clues.some(function (c) { return c.seat === s && c.part === 'map'; })) return 6;
        return 2;
    }
    function rule4(lock) {
        var all = range(lock.clues.length), full = solve(lock, all, 2);
        if (full.n !== 1 || full.one !== lock.answer || lock.space < 20) return false;
        for (var s = 0; s < lock.n; s++) {
            var mine = seatClues(lock, s), need = aloneNeed(lock, s);
            if (!mine.length || solve(lock, mine, need).n < need) return false;
            if (lock.n > 2 && solve(lock, all.filter(function (i) { return lock.clues[i].seat !== s; }), 2).n < 2) return false;
        }
        return lock.clues.every(function (c, i) { return !c.need || solve(lock, all.filter(function (j) { return j !== i; }), 2).n !== 1; });
    }
    function makeLock(t, r, level, n, solo, stats) {
        for (var d = 1; d <= MAX_DRAWS; d++) {
            var lock = T[t].gen(r, level, n, solo);
            if (lock) { finishLock(lock, level, n, solo); if (!rule4(lock)) { no(t + ':rule4'); continue; } lock.draws = d; return lock; }
        }
        if (stats) stats.fallback = (stats.fallback || 0) + 1;
        return null;
    }
    /** one room: seed (any whole number), level 1–3, players 1–4 (1 = solo with Pip), opts.last = the first template of the last game */
    function generate(seed, level, players, opts) {
        opts = opts || {};
        level = Math.max(1, Math.min(3, level | 0)); players = Math.max(1, Math.min(4, players | 0));
        var solo = players === 1, n = solo ? 2 : players, count = level === 1 ? 3 : 4;
        var r = rng(((seed >>> 0) ^ Math.imul(level, 0x9E3779B1) ^ Math.imul(players, 0x85EBCA77)) >>> 0);
        var order = shuffle(r, PUZZLES.filter(function (t) { return t !== 'T6' || n === 2; }));
        if (opts.last && order[0] === opts.last) { var sw = 1 + ri(r, order.length - 1), x = order[0]; order[0] = order[sw]; order[sw] = x; }
        var locks = [], i = 0;
        while (locks.length < count && i < order.length) {
            var lr = rng(Math.floor(r() * 4294967296));
            var lock = makeLock(order[i++], lr, level, n, solo, opts.stats);
            if (lock) locks.push(lock);
        }
        var digits = shuffle(r, range(10)).slice(0, locks.length);
        var tokens = locks.map(function (l, k) {
            l.token = { digit: digits[k], colour: TOKEN[k], seat: k % n, text: '🔑 ' + TOKEN[k] + ' ' + digits[k] };
            return l.token;
        });
        var door = null;
        for (var d = 1; d <= MAX_DRAWS && !door; d++) {
            door = genDoor(rng(Math.floor(r() * 4294967296)), level, n, solo, tokens);
            if (door) { finishLock(door, level, n, solo); door.draws = d; if (!rule4(door)) { no('T8:rule4'); door = null; } }
        }
        if (!door && opts.stats) opts.stats.fallback = (opts.stats.fallback || 0) + 1;
        locks.push(door);
        if (solo) locks.forEach(function (l) { if (l) l.pip = pipTable(l); });
        return {
            seed: seed >>> 0, level: level, players: players, seats: n, solo: solo, limit: LIMIT[level],
            seatNames: range(n).map(function (s) { return seatName(solo, s); }),
            first: locks[0] && locks[0].t, locks: locks
        };
    }

    return {
        generate: generate, solve: solve, check: check, pip: pip, pipView: pipView, pipTable: pipTable, chipSolve: chipSolve,
        seatClues: seatClues, META: META, PUZZLES: PUZZLES, LIMIT: LIMIT, MAX_DRAWS: MAX_DRAWS,
        // for the check script
        _: { isTwin: isTwin, FAIL: FAIL, T: T, finishLock: finishLock, lampLib: lampLib, assigns: assigns, shelfTrue: shelfTrue, walk: walk, wallSet: wallSet, gdiff: gdiff, tileKey: tileKey, stripFits: stripFits, plates: plates, FAMS: FAMS, FLOOR: FLOOR, GLYPH: GLYPH, TILE: TILE, SWB: SWB, rowKey: rowKey, rng: rng }
    };
});
