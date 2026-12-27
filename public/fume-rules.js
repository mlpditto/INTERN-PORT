/* 🧪 Fume Hall — the rules, pure (owner approved 2026-12-08 with fix B, docs/features/fume-hall.md; our own game, our own name and
   theme — the mechanic family "hidden hazard rooms + a known count + limited protection" only, nothing else taken from any show or game).
   A game = 1 run of 9 lab rooms for 3–6 seats; 4 rooms leak (a seeded shuffle; the count public, which rooms hidden). Every seat has
   🫁 3 lungs and 🧯 3 filters. Each room every seat still in gets a private test strip (right 70 %); the 🧭 Scout (rotating over the
   seats still in) picks 😷 Mask / 🙂 No mask first, in public; then everyone else picks in secret (⏱ 12 s, out of time = 🙂).
   😷 spends a 🧯 whatever the room is; ☣ + 🙂 = −1 🫁 (0 = sent to the clinic, out of the run); a 🟢 room's 12 🧪 samples split evenly
   among the seats that went 🙂 (the rest is lost). The run ends after room 9 or when ≤ 1 seat is still in.
   Places: still in → most 🧪 → more 🫁 → more 🧯 → (clinic) later room reached → most 🧪 → more 🧯 → a shared place.
   Rule 9b (owner 2026-12-08, "คนอยู่นานสุดชนะ"): nobody left (every seat in the clinic) → the 1st place wins and keeps its 🧪 as the score.
   Clue B1 (rule 2b, owner 2026-12-08): 3 wings of 3 rooms; a wing's leak count is public once reached (room 4 shows B and C);
   with it 🧯 2 (not 3) and the Scout bonus: a Scout who chose 🙂 in a 🟢 room gets +3 🧪 (rule 6).
   Forks F1–F9 (owner approved 2026-12-09, "ประตูคำใบ้ตรรกะ"): after rooms 3, 6 and 9, while ≥ 2 seats are in, a fork — two doors,
   one with fumes (seeded), a clue built from the run's public history only (memory · count · two signs, one lies); every seat in
   picks a door in secret (⏱ 15 s, out of time = the wrong door); tune A (owner 2026-12-09): wrong = −3 🧪 (never below 0, no 🫁
   lost), right = +3 🧪 each; res 'dr' / 'dw' / 'dt'.
   Doc rule → code: 1 ROOMS / SEATS · 2 create() (LUNGS, FILTERS, LEAKS) · 3 newRoom() (the Scout, the strips) · 4 scout() ·
   5 pick() / close() · 6–8 settle() (POOL) · 9 places() · 10 score() + the screens' log (fume.js) · 11–12 view() (only my own
   strip, never the room order or anyone else's strip) · 13 Easy · 14 Medium · 15 Hard · 16 the sims (scripts/fume-rules-check.cjs).
   window.FumeRules (module.exports for the checks). */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.FumeRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var ROOMS = 9, LEAKS = 4, LUNGS = 3, FILTERS = 2, BONUS = 3, TRUE = 0.7, OWN = 0.7, POOL = 12,   // rules 2, 3, 6
        WING = 3, SEATS = [3, 9], SEC = { room: 12, fork: 15 };   // owner 2026-12-26: a bot table holds up to 9
    var PICKS = ['mask', 'none'];
    var FORKS = [3, 6, 9], DOORS = ['left', 'right'], GAIN = 3, COST = 3, AIM = [0.55, 0.75, 0.95];   // F1, F4, F7 (Easy · Medium · Hard)

    function rand(g) {   // mulberry32 in g.rs (seeded: the same seed = the same game for the same moves)
        g.rs = (g.rs + 0x6D2B79F5) >>> 0; var t = g.rs;
        t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function rng(seed) { var s = { rs: (seed >>> 0) || 1 }; return function () { return rand(s); }; }

    // ---- a new game (rules 1–3) ---------------------------------------------------------------------------------------------------
    /** players = [{ id, name, bot, level }], 3–6 seats (seat 0 = me); seed = any whole number; opts = { rooms, leaks, lungs, filters, truth } (the sims) */
    function create(players, seed, opts) {
        var n = players.length; if (n < SEATS[0] || n > SEATS[1]) throw new Error('3–9 seats');
        var o = opts || {};
        var g = { n: n, W: o.wing != null ? o.wing : WING, O: o.own != null ? o.own : OWN, R: o.rooms || ROOMS, L: o.leaks || LEAKS, T: o.truth || TRUE, rs: (seed >>> 0) || 1, room: 0, phase: 'scout', over: null };
        g.players = players.map(function (p) { return { id: p.id, name: p.name, bot: !!p.bot, level: p.level || 2 }; });
        g.lungs = g.players.map(function () { return o.lungs || LUNGS; });
        g.filters = g.players.map(function () { return o.filters || FILTERS; });
        g.state = g.players.map(function () { return 'in'; });     // in · clinic
        g.reach = g.players.map(function () { return 0; });        // the last room each seat walked into
        g.res = g.players.map(function () { return []; });        // per room walked: 'cm' 'cn' 'fm' 'fn'
        g.F = o.forks || FORKS; g.gain = o.gain != null ? o.gain : GAIN; g.cost = o.cost != null ? o.cost : COST; g.forks = []; g.fork = null;   // F1: the forks walked
        g.pool = o.pool != null ? o.pool : POOL; g.bonus = o.bonus != null ? o.bonus : BONUS; g.samples = g.players.map(function () { return 0; });
        // rule 2: exactly L of R rooms leak — a Fisher–Yates shuffle (kept only in g, never in a view)
        var a = []; for (var i = 0; i < g.R; i++) a.push(i < g.L ? 1 : 0);
        for (var j = a.length - 1; j > 0; j--) { var k = Math.floor(rand(g) * (j + 1)), t = a[j]; a[j] = a[k]; a[k] = t; }
        g.leak = a;
        g.rooms = [];   // the revealed rooms: { room, leak, scout, scoutPick, picks, hit, clinic }
        g.scout = -1;
        newRoom(g, true);
        return g;
    }
    // ---- rule 2b: the wing signs -------------------------------------------------------------------------------------------------------
    function wingsOf(g) { var a = []; if (!g.W) return a; for (var w = 0; w * g.W < g.R; w++) a.push(w); return a; }
    function wingLeaks(g, w) { var c = 0; for (var i = w * g.W; i < Math.min(g.R, (w + 1) * g.W); i++) c += g.leak[i]; return c; }
    /** a wing's sign is public once the run reaches it; the last wing shows with the one before it (it follows from the total) */
    function wingSeen(g, w) { var last = Math.ceil(g.R / g.W) - 1; return g.room > w * g.W || (w === last && w > 0 && g.room > (w - 1) * g.W); }
    function inSeats(g) { var a = []; g.state.forEach(function (x, s) { if (x === 'in') a.push(s); }); return a; }
    /** rule 3: the next room — the Scout moves to the next seat still in (room 1: a random seat), the strip is drawn */
    function newRoom(g, first) {
        g.room++;
        if (first) g.scout = Math.floor(rand(g) * g.n);
        else { var s = g.scout; for (var i = 1; i <= g.n; i++) { var c = (s + i) % g.n; if (g.state[c] === 'in') { g.scout = c; break; } } }
        var truth = g.leak[g.room - 1], ok = rand(g) < g.T;
        g.strip = ok ? truth : 1 - truth;                     // 1 = 🟣 fumes, 0 = 🟢 clean
        g.own = g.players.map(function (p, s) { return s === g.scout ? g.strip : g.O ? (rand(g) < g.O ? truth : 1 - truth) : null; });
        g.pick = g.players.map(function () { return null; });
        g.phase = 'scout';
        inSeats(g).forEach(function (s) { g.reach[s] = g.room; });
    }

    // ---- the picks (rules 4, 5) -----------------------------------------------------------------------------------------------------
    function legal(g, s, k) { return PICKS.indexOf(k) >= 0 && !(k === 'mask' && g.filters[s] <= 0); }
    /** rule 4: the Scout picks first, in public. auto = the Scout's own 12 s ran out (V101.502: the clock's 🙂 earns no rule-6 bonus) */
    function scout(g, k, auto) {
        if (g.over || g.phase !== 'scout' || !legal(g, g.scout, k)) return { ok: false };
        g.pick[g.scout] = k; g.sauto = !!auto; g.phase = 'choose'; return { ok: true };
    }
    /** rule 5: every other seat still in picks in secret; once picked it stands */
    function pick(g, s, k) {
        if (g.over || g.phase !== 'choose' || s === g.scout || g.state[s] !== 'in' || g.pick[s] || !legal(g, s, k)) return { ok: false };
        g.pick[s] = k; return { ok: true };
    }
    function allPicked(g) { var a = g.phase === 'fork' ? g.dpick : g.pick; return g.state.every(function (x, s) { return x !== 'in' || !!a[s]; }); }
    /** rule 5: the clock ends — the Scout (if still to pick) and every seat that did not pick go 🙂 (the clock never spends a 🧯) */
    function close(g) {
        if (g.over) return null;
        var auto = [];
        if (g.phase === 'scout') { g.pick[g.scout] = 'none'; auto.push(g.scout); g.phase = 'choose'; }
        if (g.phase !== 'choose') return null;
        if (g.sauto && auto.indexOf(g.scout) < 0) auto.push(g.scout);   // the Scout's clock ran out before the others' clock
        g.sauto = false;
        g.state.forEach(function (x, s) { if (x === 'in' && !g.pick[s]) { g.pick[s] = 'none'; auto.push(s); } });
        return { auto: auto };
    }

    // ---- the room opens (rules 6–8) ---------------------------------------------------------------------------------------------------
    function settle(g) {
        if (g.phase === 'fork') return forkSettle(g);
        if (g.over || (g.phase !== 'choose' && g.phase !== 'scout')) return null;
        var c = close(g);
        var leak = g.leak[g.room - 1], rec = { room: g.room, leak: leak, scout: g.scout, scoutPick: g.pick[g.scout], picks: g.pick.slice(), auto: c ? c.auto : [], masked: [], hit: [], clinic: [] };
        inSeats(g).forEach(function (s) {
            if (g.pick[s] === 'mask') { g.filters[s]--; rec.masked.push(s); }
            else if (leak) { g.lungs[s]--; rec.hit.push(s); if (g.lungs[s] <= 0) { g.state[s] = 'clinic'; rec.clinic.push(s); } }
            g.res[s].push((leak ? 'f' : 'c') + (g.pick[s] === 'mask' ? 'm' : 'n'));
        });
        rec.share = 0; rec.bonus = 0;
        if (!leak && g.pool) { var bare = inSeats(g).filter(function (s) { return g.pick[s] === 'none'; }); if (bare.length) { rec.share = Math.floor(g.pool / bare.length); bare.forEach(function (s) { g.samples[s] += rec.share; }); }
            // rule 6: the Scout bonus — only a Scout who chose 🙂 itself (not the clock)
            rec.bonus = 0; if (g.bonus && g.pick[g.scout] === 'none' && rec.auto.indexOf(g.scout) < 0 && g.state[g.scout] === 'in') { rec.bonus = g.bonus; g.samples[g.scout] += g.bonus; } rec.bare = bare; }
        g.rooms.push(rec); g.last = rec; g.phase = 'reveal';
        rec.fork = g.F.indexOf(g.room) >= 0 && inSeats(g).length >= 2;   // F1: a fork follows (only while ≥ 2 seats are in)
        rec.end = !rec.fork && (g.room >= g.R || inSeats(g).length <= 1);   // rule 8
        if (rec.end) finish(g);
        return rec;
    }
    /** after the reveal: the next room, or the end (phase 'over') */
    function next(g) {
        if (g.phase === 'reveal' && g.last.fork && !g.over) { newFork(g); return true; }
        if (g.phase !== 'reveal' && g.phase !== 'freveal') return false;
        if (g.over) { g.phase = 'over'; return true; }
        newRoom(g, false); return true;
    }

    // ---- 🚪 the forks (F1–F7) ---------------------------------------------------------------------------------------------------------
    /* a fact of the run so far (F3: opened rooms and their revealed picks only): { t: 'leak', room, no } "room r leaked" (no: "was clean")
       · { t: 'bare', room, k } "k or more seats went 🙂 in room r". A sign on door d: a fact, or { t: 'clean' } "I am clean" ·
       { t: 'ofumes' } "the other door has fumes". A clue: { kind: 'memory' | 'count', fact, door } "fumes behind door if fact, else
       the other" · { kind: 'signs', signs: [left, right] } "exactly one sign tells the truth". Doors are 0 = left, 1 = right. */
    function truth(hist, f) {
        var r = hist.filter(function (x) { return x.room === f.room; })[0]; if (!r) return null;
        if (f.t === 'leak') return !!r.leak !== !!f.no;
        return r.picks.filter(function (k) { return k === 'none'; }).length >= f.k;
    }
    function says(hist, x, d, w) { return x.t === 'clean' ? w !== d : x.t === 'ofumes' ? w !== d : truth(hist, x); }   // sign x on door d, fumes behind w
    /** F3 two signs: the worlds (fumes behind 0 / 1) where exactly one sign tells the truth */
    function worlds(hist, sg) { return [0, 1].filter(function (w) { return (says(hist, sg[0], 0, w) ? 1 : 0) + (says(hist, sg[1], 1, w) ? 1 : 0) === 1; }); }
    /** F2: the door with fumes, read from the public history alone (null = the clue does not decide) */
    function solve(c, hist) {
        if (c.kind === 'signs') { var w = worlds(hist, c.signs); return w.length === 1 ? w[0] : null; }
        var t = truth(hist, c.fact); return t == null ? null : t ? c.door : 1 - c.door;
    }
    function fact(g, kind) {
        var r = g.rooms[Math.floor(rand(g) * g.rooms.length)];
        if (kind === 'bare') { var n = r.picks.filter(function (k) { return !!k; }).length; return n >= 2 ? { t: 'bare', room: r.room, k: 2 + Math.floor(rand(g) * (n - 1)) } : null; }
        return { t: 'leak', room: r.room, no: kind === 'not' };
    }
    function clue(g, d) {   // F3: seeded, from g.rooms (the opened rooms) only — never the strips or the closed rooms
        var kind = Math.floor(rand(g) * 3), f;
        if (kind === 2) for (var i = 0; i < 60; i++) {   // two signs, one lies: keep a pair only when exactly one world fits (= d)
            var sg = [0, 1].map(function () { var x = rand(g); return x < 0.2 ? { t: 'clean' } : x < 0.4 ? { t: 'ofumes' } : fact(g, x < 0.6 ? 'not' : x < 0.8 ? 'leak' : 'bare') || { t: 'clean' }; });
            var w = worlds(g.rooms, sg); if (w.length === 1 && w[0] === d) return { kind: 'signs', signs: sg };
        }
        if (kind === 1 && (f = fact(g, 'bare'))) return { kind: 'count', fact: f, door: truth(g.rooms, f) ? d : 1 - d };
        f = fact(g, 'leak'); return { kind: 'memory', fact: f, door: truth(g.rooms, f) ? d : 1 - d };
    }
    function newFork(g) {
        var d = rand(g) < 0.5 ? 0 : 1;   // F2: one fumes door, 50/50 — kept in g.fdoor, never in a view (F6)
        g.fdoor = d; g.dpick = g.players.map(function () { return null; });
        g.fork = { n: g.forks.length + 1, after: g.room, wing: Math.floor((g.room - 1) / WING), clue: clue(g, d) };
        g.phase = 'fork';
    }
    /** F4: every seat still in picks a door in secret, at once; once picked it stands */
    function door(g, s, k) {
        if (g.over || g.phase !== 'fork' || g.state[s] !== 'in' || g.dpick[s] || DOORS.indexOf(k) < 0) return { ok: false };
        g.dpick[s] = k; return { ok: true };
    }
    /** F4–F5: the fork opens — wrong door (or out of time) = −3 🧪 (never below 0, no 🫁 lost), right door = +3 🧪 each; res 'dr' / 'dw' / 'dt' */
    function forkSettle(g) {
        var d = g.fdoor, rec = { n: g.fork.n, after: g.fork.after, wing: g.fork.wing, clue: g.fork.clue, fumes: d, picks: g.dpick.slice(), auto: [], right: [], wrong: [], gain: g.gain, cost: g.cost };
        inSeats(g).forEach(function (s) {
            var k = g.dpick[s]; if (!k) rec.auto.push(s);
            if (k === DOORS[1 - d]) { g.samples[s] += g.gain; rec.right.push(s); g.res[s].push('dr'); return; }
            g.samples[s] = Math.max(0, g.samples[s] - g.cost); rec.wrong.push(s); g.res[s].push(k ? 'dw' : 'dt');
        });
        g.forks.push(rec); g.lfork = rec; g.fork = null; g.phase = 'freveal';
        rec.end = g.room >= g.R || inSeats(g).length <= 1;
        if (rec.end) finish(g);
        return rec;
    }

    // ---- the end (rule 9) --------------------------------------------------------------------------------------------------------------
    /** still in → most 🧪 → more 🫁 → more 🧯 → (clinic) later room reached → most 🧪 → more 🧯 → a shared place (1, 2, 2, 4) */
    function places(st) {
        function key(a) { return a.in ? [1, a.samples || 0, a.lungs, a.filters, 0] : [0, a.reach || 0, a.samples || 0, a.filters, 0]; }
        function better(a, b) { var x = key(a), y = key(b); for (var i = 0; i < 5; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; }
        return st.map(function (a) { var p = 1; st.forEach(function (b) { if (better(b, a)) p++; }); return p; });
    }
    function stats(g) { return g.players.map(function (p, s) { return { in: g.state[s] === 'in', lungs: g.lungs[s], filters: g.filters[s], reach: g.reach[s], samples: g.samples[s] }; }); }
    function finish(g) {
        var st = stats(g), pl = places(st);
        g.over = { stats: st, places: pl, win: pl.map(function (p, s) { return p === 1 ? s : -1; }).filter(function (s) { return s >= 0; }) };
    }
    /** rule 9b: nobody left — every seat ended in the clinic */
    function nobody(g) { return g.state.every(function (x) { return x === 'clinic'; }); }
    /** rule 10: the score kept in game_plays — the 🧪 samples while still in, 0 from the clinic (rule 9b: a 1st place keeps its 🧪) */
    function score(g, s) {
        if (g.state[s] === 'in') return g.samples[s];
        return g.over && nobody(g) && g.over.places[s] === 1 ? g.samples[s] : 0;
    }

    // ---- what seat s may see (rules 11, 12) -------------------------------------------------------------------------------------------
    function pubRoom(r) {
        // a revealed room: every pick is public now (rule 11); the strip never was in it
        return r ? JSON.parse(JSON.stringify(r)) : null;
    }
    function view(g, s) {
        var opened = g.rooms.length, leaksSeen = g.rooms.filter(function (r) { return r.leak; }).length;
        var v = { n: g.n, me: s, rooms: g.R, leaks: g.L, truth: g.T, room: g.room, phase: g.phase, scout: g.scout,
            leaksLeft: g.L - leaksSeen, roomsLeft: g.R - opened,
            scoutPick: g.phase === 'scout' ? null : g.pick[g.scout],
            strip: (g.phase === 'scout' || g.phase === 'choose') && s === g.scout ? g.strip : null,   // rule 12: the Scout only, and only before the room opens
            pool: g.pool, bonus: g.bonus, seats: g.players.map(function (p, k) { return { samples: g.samples[k], lungs: g.lungs[k], filters: g.filters[k], state: g.state[k], reach: g.reach[k], res: g.res[k].slice(),
                locked: g.phase === 'choose' && g.state[k] === 'in' && k !== g.scout && !!g.pick[k] }; }),
            mine: (g.phase === 'scout' || g.phase === 'choose') && s !== g.scout && g.state[s] === 'in' ? g.own[s] : null, own: g.O,
            pick: g.phase === 'choose' || g.phase === 'scout' ? g.pick[s] : null,
            last: pubRoom(g.last), hist: g.rooms.map(pubRoom), over: null,
            // F6: the clue and both doors, my own door — never which door has fumes until the reveal (g.fdoor stays in g)
            fork: g.phase === 'fork' ? pubRoom(g.fork) : null, door: g.phase === 'fork' ? g.dpick[s] : null,
            lfork: g.phase === 'freveal' ? pubRoom(g.lfork) : null, forks: g.forks.map(pubRoom) };
        if (g.phase === 'fork') v.seats.forEach(function (x, k) { x.locked = x.state === 'in' && !!g.dpick[k]; });
        // rule 2b: the signs of the wings reached so far (a count only, never which room); wing / wLeft / wRooms = the current wing
        v.wings = wingsOf(g).map(function (w) {
            var a = w * g.W, b = Math.min(g.R, a + g.W), seen = wingSeen(g, w), hit = 0, done = 0;
            g.rooms.forEach(function (r) { if (r.room > a && r.room <= b) { done++; hit += r.leak; } });
            return { from: a + 1, to: b, leaks: seen ? wingLeaks(g, w) : null, left: seen ? wingLeaks(g, w) - hit : null, roomsLeft: b - a - done };
        });
        if (g.W) { v.wing = Math.floor((g.room - 1) / g.W); v.wLeft = v.wings[v.wing].left; v.wRooms = v.wings[v.wing].roomsLeft; }
        v.inside = v.seats.filter(function (x) { return x.state === 'in'; }).length;
        if (g.phase === 'over' || (g.over && (g.phase === 'reveal' || g.phase === 'freveal'))) v.over = { places: g.over.places.slice(), win: g.over.win.slice() };
        return v;
    }

    // ---- 🤖 the bots (rules 13–16): a view() object ONLY ---------------------------------------------------------------------------------
    /* the knobs (tuned by scripts/fume-rules-check.cjs — rule 16; FUME_SIM=1 prints the table):
       🥄 Easy (rule 13): as Scout follows its strip; else copies the Scout half the time, else a coin; never counts leaks.
       🥄🥄 Medium (rule 14): p = leaks left / rooms left, then Bayes on its own strip (70 %) and on the Scout's pick (taken as an honest
         strip, 70 %; a Scout with 🧯 0 says nothing); masks when p ≥ its line: 0.5, 0.3 when it holds a 🧯 for every leak left, 0.15
         lower on its last 🫁; a small random lean. As Scout it is honest: its strip + the count → the same line.
       🥄🥄🥄 Hard (rule 15): the same Bayes, but it reads the Scout's spot (a pick that a fair Scout would make on either strip says
         nothing) and each Scout's record vs the opened rooms; it counts how many others go bare (each played as a Medium) for this
         room's 🧪 share, then an exact plan over the rooms left (dp(): rooms, leaks, 🧯, 🫁, both clues of every later room → staying in,
         then 🧪, then 🫁 / 🧯); as Scout, at most one bluff a run: 😷 on a 🟢 strip with a spare 🧯, when a seat is level or ahead.
       2000 seeded 4-seat games a cell, a shared 1st = 1/k of a win: Hard vs 3 Medium 33.9 % · Easy vs 3 Medium 12.5 % ·
       Medium vs 3 Medium 24.8 % · all-Medium clinic 34.2 % a seat · a shared 1st 44 % (clue B1 + 🧯 2 + the Scout bonus).
       With the 🚪 forks (V101.498, tune A −3 / +3 🧪, bots right 55 / 75 / 95 %): Hard 49.7 % · Easy 7.9 % · Medium 24.9 % ·
       clinic 33.5 % · a shared 1st 25.3 %. */
    var BOT = { easyCopy: 0.5, medLine: 0.5, medRich: 0.3, medLast: 0.15, medLean: 0.08, hardPrior: 20, hardLean: 0.03, bluff: 0.5, hardBig: 10, hardLung: 3, hardFilter: 0.05, hardS: 0.6, hardTwo: 0.7 };
    function post(p, said, t) {   // P(leak | the Scout said 😷 (said = 1) / 🙂 (0)), the Scout right with chance t
        var a = said ? p * t : p * (1 - t), b = said ? (1 - p) * (1 - t) : (1 - p) * t;
        return a + b > 0 ? a / (a + b) : p;
    }
    function prior(v) {   // rule 2b: this wing's leaks left / its rooms left when its sign is up, else the whole hall's
        if (v.wLeft != null && v.wRooms > 0) return v.wLeft / v.wRooms;
        return v.roomsLeft > 0 ? v.leaksLeft / v.roomsLeft : 0;
    }
    /** the rooms left as segments [rooms, leaks]: the current wing, then each wing whose sign is up, the rest merged (rule 2b) */
    function segs(v) {
        if (!v.wings || v.wLeft == null) return [[v.roomsLeft, v.leaksLeft]];
        var out = [], kn = 0, ur = 0;
        v.wings.forEach(function (w, i) {
            if (i < v.wing || w.roomsLeft <= 0) return;
            if (w.left != null) { out.push([w.roomsLeft, w.left]); kn += w.left; } else ur += w.roomsLeft;
        });
        if (ur) out.push([ur, Math.max(0, v.leaksLeft - kn)]);
        return out;
    }
    function scoutSaid(v) {   // 1 · 0 · null (nothing to read: the Scout has no 🧯, or it is me)
        if (v.scout === v.me || v.scoutPick == null) return null;
        var sc = v.seats[v.scout]; if (sc.filters <= 0 && v.scoutPick === 'none') return null;
        return v.scoutPick === 'mask' ? 1 : 0;
    }
    function medLine(v, s) { var x = v.seats[s], l = BOT.medLine; if (x.filters >= v.leaksLeft) l = BOT.medRich; if (x.lungs <= 1) l -= BOT.medLast; return l; }
    function easy(v, r) {
        var me = v.seats[v.me];
        if (v.me === v.scout) return v.strip && me.filters > 0 ? 'mask' : 'none';
        var k = r() < BOT.easyCopy && v.scoutPick ? v.scoutPick : r() < 0.5 ? 'mask' : 'none';
        return k === 'mask' && me.filters <= 0 ? 'none' : k;
    }
    function medium(v, r) {
        var me = v.seats[v.me]; if (me.filters <= 0) return 'none';
        var p = prior(v);
        if (v.me === v.scout) p = post(p, v.strip, v.truth);
        else { if (v.mine != null) p = post(p, v.mine, v.own); var said = scoutSaid(v); if (said != null) p = post(p, said, v.truth); }
        return p >= medLine(v, v.me) + (r() * 2 - 1) * BOT.medLean ? 'mask' : 'none';
    }
    /** Hard: how far each seat's Scout picks have matched the opened rooms (a prior of the strip's truth, weight hardPrior) */
    function trust(v, s, t) {
        var ok = t * BOT.hardPrior, all = BOT.hardPrior;
        v.hist.forEach(function (r) { if (r.scout !== s) return; var sp = r.scoutPick === 'mask' ? 1 : 0; if (r.auto.indexOf(s) >= 0) return; all++; if (sp === r.leak) ok++; });
        return Math.max(0.5, Math.min(0.97, ok / all));
    }
    /** the best expected end value from here: R rooms left, L leaks among them, f 🧯, h 🫁; every later room comes with a Scout pick right with chance t */
    var memo = {};
    function dp(R, L, f, h, t, S) { return dpS([[R, L]], f, h, t, S); }
    function drop(sg, leak) {   // the segments after one room of the first segment opens (leak 1 / 0)
        var a = sg.map(function (x) { return x.slice(); }); a[0][0]--; a[0][1] -= leak;
        while (a.length && a[0][0] <= 0) a.shift(); return a;
    }
    function dpS(sg, f, h, t, S) {
        if (h <= 0) return 0;
        while (sg.length && sg[0][0] <= 0) sg = sg.slice(1);
        if (!sg.length) return BOT.hardBig + h * BOT.hardLung + f * BOT.hardFilter;
        var key = [JSON.stringify(sg), f, h, t, S, BOT.hardTwo, BOT.hardBig, BOT.hardLung, BOT.hardFilter].join(','); if (memo[key] != null) return memo[key];
        var p = Math.max(0, Math.min(1, sg[0][1] / sg[0][0])), best = 0, t2 = BOT.hardTwo;   // a later room: the Scout's pick (right with chance t) and, if strips are dealt to all, my own strip (t2)
        [1, 0].forEach(function (a) { (t2 ? [1, 0] : [null]).forEach(function (b) {
            var pl = p * (a ? t : 1 - t) * (b == null ? 1 : b ? t2 : 1 - t2), pc = (1 - p) * (a ? 1 - t : t) * (b == null ? 1 : b ? 1 - t2 : t2), ps = pl + pc; if (ps <= 0) return;
            best += ps * roomBest(sg, f, h, pl / ps, t, S, S).v;
        }); });
        memo[key] = best; return best;
    }
    function roomBest(sg, f, h, q, t, S, now) {   // this room's leak chance q, my share if I go bare in a clean room = now → the better of 😷 and 🙂
        var y = sg[0][1] > 0 ? drop(sg, 1) : null, n0 = sg[0][1] < sg[0][0] ? drop(sg, 0) : null;   // a certain room has one branch only
        function at(a, ff, hh) { return a ? dpS(a, ff, hh, t, S) : 0; }
        var mask = f > 0 ? q * at(y, f - 1, h) + (1 - q) * at(n0, f - 1, h) : -1;
        var none = q * at(y, f, h - 1) + (1 - q) * (now + at(n0, f, h));
        return mask > none ? { k: 'mask', v: mask, d: mask - none } : { k: 'none', v: none, d: mask - none };
    }
    function hard(v, r) {
        var me = v.seats[v.me]; if (me.filters <= 0) return 'none';
        var p = prior(v), q = p;
        if (v.me === v.scout) {
            q = post(p, v.strip, v.truth);
            // the one bluff a run: 😷 on a 🟢 strip with a 🧯 to spare, when someone is level with or ahead of me
            var bluffed = v.hist.some(function (x) { return x.scout === v.me && x.scoutPick === 'mask' && !x.leak; });
            var ahead = v.seats.some(function (x, s) { return s !== v.me && x.state === 'in' && (x.lungs > me.lungs || (x.lungs === me.lungs && x.filters >= me.filters)); });
            if (!v.strip && !bluffed && me.filters >= 2 && me.filters > v.leaksLeft && ahead && r() < BOT.bluff) return 'mask';
        } else {
            if (v.mine != null) q = post(q, v.mine, v.own);
            var said = scoutSaid(v);
            // read the Scout's spot: when a fair Scout in its seat would pick the same on either strip, its pick says nothing
            var pr = prior(v), l = medLine(v, v.scout);
            if (said != null && (post(pr, 1, v.truth) >= l) !== (post(pr, 0, v.truth) >= l)) q = post(q, said, trust(v, v.scout, v.truth));
        }
        var S = v.pool ? Math.round(v.pool / Math.max(1, v.inside * BOT.hardS)) : 0, now = S;
        if (v.pool) {   // how many others go bare: each other seat played as a Medium with a strip of its own (its strip unknown to me)
            var bare = 1, pr2 = prior(v), sd = v.scoutPick == null ? null : v.scoutPick === 'mask' ? 1 : 0;
            v.seats.forEach(function (x, s) {
                if (s === v.me || x.state !== 'in') return;
                if (s === v.scout) { bare += v.scoutPick === 'none' ? 1 : 0; return; }
                if (x.filters <= 0) { bare += 1; return; }
                [1, 0].forEach(function (st) {
                    var ps = st ? q * v.own + (1 - q) * (1 - v.own) : q * (1 - v.own) + (1 - q) * v.own, pp = post(pr2, st, v.own);
                    if (sd != null) pp = post(pp, sd, v.truth);
                    if (pp < medLine(v, s)) bare += ps;
                });
            });
            now = v.pool / bare;
        }
        if (v.bonus && v.me === v.scout) now += v.bonus;   // rule 6: my Scout bonus if I go bare in a clean room
        var sg = segs(v); if (!sg.length || sg[0][0] <= 0) sg = [[1, q >= 0.5 ? 1 : 0]];
        q = sg[0][1] <= 0 ? 0 : sg[0][1] >= sg[0][0] ? 1 : q;   // rule 2b: a certain room is played as certain
        var b = roomBest(sg, me.filters, me.lungs, q, v.truth, S, now);
        return b.d + (r() * 2 - 1) * BOT.hardLean > 0 ? 'mask' : 'none';
    }
    /** a bot's pick from its view only (lv 1 · 2 · 3); null when it has nothing to pick now */
    function botPick(v, lv, r) {
        var me = v.seats[v.me]; if (me.state !== 'in' || v.pick) return null;
        if (v.phase === 'scout' ? v.me !== v.scout : v.phase !== 'choose' || v.me === v.scout) return null;
        return lv <= 1 ? easy(v, r) : lv >= 3 ? hard(v, r) : medium(v, r);
    }

    /** F7: a bot's door from its view only — it reads the public clue, then is right with chance AIM[lv] (seeded r) */
    function botDoor(v, lv, r) {
        if (v.phase !== 'fork' || v.seats[v.me].state !== 'in' || v.door) return null;
        var d = solve(v.fork.clue, v.hist), ok = r() < AIM[Math.max(1, Math.min(3, lv)) - 1];
        return DOORS[d == null ? (r() < 0.5 ? 0 : 1) : ok ? 1 - d : d];
    }
    /** a whole bot game for the checks: levels = one per seat */
    function playGame(levels, seed, opts) {
        var g = create(levels.map(function (l, i) { return { id: 'p' + i, name: 'P' + i, bot: true, level: l }; }), seed, opts), r = rng((seed * 31 + 7) >>> 0);
        while (g.phase !== 'over') {
            if (g.phase === 'scout') { var k = botPick(view(g, g.scout), levels[g.scout], r); scout(g, k || 'none'); }
            if (g.phase === 'choose') {
                g.players.forEach(function (p, s) { var k2 = botPick(view(g, s), levels[s], r); if (k2) pick(g, s, k2); });
                settle(g);
                if (opts && opts.each) opts.each(g);
            }
            if (g.phase === 'fork') { g.players.forEach(function (p, s) { var d = botDoor(view(g, s), levels[s], r); if (d) door(g, s, d); }); settle(g); }
            next(g);
        }
        return g;
    }

    return { create: create, scout: scout, pick: pick, allPicked: allPicked, close: close, settle: settle, next: next, places: places, view: view, score: score, nobody: nobody,
        door: door, solve: solve, worlds: worlds, truth: truth, botDoor: botDoor, FORKS: FORKS, DOORS: DOORS, GAIN: GAIN, COST: COST, AIM: AIM,
        post: post, dp: dp, dpS: dpS, segs: segs, prior: prior, trust: trust, botPick: botPick, playGame: playGame,
        ROOMS: ROOMS, WING: WING, BONUS: BONUS, LEAKS: LEAKS, LUNGS: LUNGS, FILTERS: FILTERS, TRUE: TRUE, OWN: OWN, POOL: POOL, SEATS: SEATS, SEC: SEC, PICKS: PICKS, BOT: BOT, rand: rand, rng: rng };
});
