/* ⛵ Tide Vault — the rules, pure (owner approved 2026-12-07, docs/features/tide-vault.md; our own open idea, our own name and theme).
   A game = 4 dives into one 6-chamber sea cave for 3–6 seats; every dive Chamber 1 is entered by all (rule 6), then at each step
   (Depth 2 → 6, 15 s) every seat still inside picks 🤿 Push · ⚓ Anchor · 🫧 Vent (once a game) in secret; the step resolves
   A Anchor (bank 🎒, split the loose floor, 🐚 +3 to a lone Anchor) → B Vent + the Tide surge from the public 8-token bag
   (+1 +1 +2 +2 +3 +3 +4 🌀; 🌀 repeats the previous RAW surge, +2 on Depth 1; any Vent halves the surge once) → C 🌊 ≥ 10 floods
   (pouches inside lost) → D the chamber's pearls split (Venters +2 first) → E Depth 6 banks everyone left.
   Doc rule → code: 1 DIVES / DEPTHS · 2 SEATS · 3 create() · 4 BAG / FLOOD / newDive() · 5 POOLS · 6 newDive() · 7 pick() ·
   8 close() · 9 settle() (A–E in order) · 10–11 view() (picks hidden until the step settles; the bag only as the sorted tokens
   left, never a draw order — a token is drawn uniformly from what is left at the moment of the draw, so no order exists) ·
   12–13 places() · 14 the screens' log (tide.js) · 15 the bots read a view() only · 16 Easy · 17 Medium · 18 Hard · 19 the sims.
   Bot tuning (scripts/tide-rules-check.cjs, TIDE_SIM=1 prints it; 2000 seeded 4-seat games a cell, a shared 1st = 1/k of a win):
   🥄🥄🥄 Hard vs 3 Medium 51.0 % · Medium vs 3 Medium 24.1 % · all-Medium floods 30.2 % ✓ — 🥄 Easy vs 3 Medium 26.3 % (gate ≤ 18 %) and
   Depth 6 in 6.8 % of dives (gate ≥ 15 %; an always-Push table: 14.8 %) are open for the owner (docs/features/tide-vault.md).
   window.TideRules (module.exports for the checks; functions/ can require it for the stage 2 room referee). */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.TideRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var DIVES = 4, DEPTHS = 6, SEATS = [3, 9], SEC = { step: 15 }, FLOOD = 10, LONE = 3, VENT = 2;   // owner 2026-12-26: a bot table holds up to 9
    var POOLS = [6, 8, 10, 12, 16, 20];                  // rule 5: Depth 1 … 6
    var BAG = [1, 1, 2, 2, 3, 3, 4, 0];                  // rule 4: 0 = 🌀 Undertow
    var PICKS = ['push', 'anchor', 'vent'];

    function rand(g) {   // mulberry32 in g.rs (seeded: the same seed = the same game for the same moves)
        g.rs = (g.rs + 0x6D2B79F5) >>> 0; var t = g.rs;
        t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function rng(seed) { var s = { rs: (seed >>> 0) || 1 }; return function () { return rand(s); }; }
    function sum(a) { var t = 0; for (var i = 0; i < a.length; i++) t += a[i]; return t; }
    function tokenText(t) { return t ? '+' + t : '🌀'; }

    // ---- a new game (rules 1–3) ---------------------------------------------------------------------------------------------------
    /** players = [{ id, name, bot, level }], 3–6 seats (seat 0 = me); seed = any whole number */
    function create(players, seed) {
        var n = players.length; if (n < SEATS[0] || n > SEATS[1]) throw new Error('3–9 seats');
        var g = { n: n, D: DIVES, rs: (seed >>> 0) || 1, d: 0, phase: 'choose', over: null };
        g.players = players.map(function (p) { return { id: p.id, name: p.name, bot: !!p.bot, level: p.level || 2 }; });
        g.banked = g.players.map(function () { return 0; });       // rule 3: 🏦 0
        g.vent = g.players.map(function () { return 1; });         // rule 3: 🫧 1 for the whole game
        g.floods = g.players.map(function () { return 0; });
        g.res = g.players.map(function () { return []; });         // per dive: pearls banked, or 'x' on a flood
        g.dives = [];
        newDive(g);
        return g;
    }
    /** rules 4 + 6: a fresh dive — 🌊 0, floor 0, 🎒 0, a full bag; everyone enters Chamber 1 and the first surge is drawn */
    function newDive(g) {
        g.d++; g.tide = 0; g.floor = 0; g.depth = 1; g.lastRaw = null; g.spent = [];
        g.bag = BAG.slice();                                       // the tokens left (drawn uniformly at the moment of a draw)
        g.pouch = g.players.map(function () { return 0; });
        g.state = g.players.map(function () { return 'in'; });     // in · anchored · flooded · safe (banked at Depth 6)
        g.start = g.banked.slice();
        g.steps = [];
        var each = Math.floor(POOLS[0] / g.n), rem = POOLS[0] % g.n;
        g.pouch = g.pouch.map(function () { return each; }); g.floor += rem;
        var tk = draw(g), raw = tk || 2;                            // 🌀 on Depth 1 counts as +2
        g.lastRaw = raw; g.tide += raw;
        g.last = { kind: 'start', dive: g.d, depth: 1, each: each, rem: rem, token: tk, raw: raw, eff: raw, tide: g.tide, floor: g.floor };
        newStep(g);
    }
    function draw(g) { var i = Math.floor(rand(g) * g.bag.length), t = g.bag[i]; g.bag.splice(i, 1); g.spent.push(t); return t; }
    function newStep(g) { g.pick = g.players.map(function () { return null; }); g.phase = 'choose'; }
    function inside(g) { var a = []; g.state.forEach(function (x, s) { if (x === 'in') a.push(s); }); return a; }

    // ---- a step: the secret pick (rules 7, 8) --------------------------------------------------------------------------------------
    /** seat s (still inside) picks 'push' | 'anchor' | 'vent' (vent only with 🫧 1); once picked it stands */
    function pick(g, s, k) {
        if (g.over || g.phase !== 'choose' || g.state[s] !== 'in' || g.pick[s] || PICKS.indexOf(k) < 0) return { ok: false };
        if (k === 'vent' && !g.vent[s]) return { ok: false };
        g.pick[s] = k; return { ok: true };
    }
    function allPicked(g) { return g.state.every(function (x, s) { return x !== 'in' || !!g.pick[s]; }); }
    /** rule 8: the clock ends — every seat inside that did not pick Anchors (the clock never spends 🫧) */
    function close(g) {
        if (g.over || g.phase !== 'choose') return null;
        var auto = []; g.state.forEach(function (x, s) { if (x === 'in' && !g.pick[s]) { g.pick[s] = 'anchor'; auto.push(s); } });
        return { auto: auto };
    }

    // ---- the step resolves (rule 9: A → B → C → D → E) ---------------------------------------------------------------------------
    function settle(g) {
        if (g.over || g.phase !== 'choose') return null;
        close(g);
        var depth = g.depth + 1, rec = { kind: 'step', dive: g.d, depth: depth, picks: g.pick.slice(), anchors: [], got: {}, floorEach: 0, lone: -1, vents: [],
            token: null, raw: null, eff: null, tide: g.tide, flooded: false, lost: {}, pool: POOLS[depth - 1], each: 0, rem: 0, finish: false, finishEach: 0, ended: false };
        // A — Anchor first, before the surge
        g.state.forEach(function (x, s) { if (x === 'in' && g.pick[s] === 'anchor') rec.anchors.push(s); });
        rec.anchors.forEach(function (s) { rec.got[s] = g.pouch[s]; g.banked[s] += g.pouch[s]; g.pouch[s] = 0; g.state[s] = 'anchored'; });
        if (rec.anchors.length) {
            var k = rec.anchors.length, fe = Math.floor(g.floor / k);
            rec.floorEach = fe; rec.anchors.forEach(function (s) { g.banked[s] += fe; }); g.floor -= fe * k;
            if (k === 1) { rec.lone = rec.anchors[0]; g.banked[rec.lone] += LONE; }
        }
        var act = inside(g);
        if (!act.length) { rec.ended = true; rec.floor = g.floor; return endStep(g, rec, true); }
        // B — Vent + the Tide surge
        act.forEach(function (s) { if (g.pick[s] === 'vent') { rec.vents.push(s); g.vent[s] = 0; } });
        var tk = draw(g), raw = tk || (g.lastRaw == null ? 2 : g.lastRaw);
        var eff = rec.vents.length ? Math.floor(raw / 2) : raw;   // one halving, however many Vent
        g.lastRaw = raw; g.tide += eff;
        rec.token = tk; rec.raw = raw; rec.eff = eff; rec.tide = g.tide;
        // C — the flood check
        if (g.tide >= FLOOD) {
            rec.flooded = true;
            act.forEach(function (s) { rec.lost[s] = g.pouch[s]; g.pouch[s] = 0; g.state[s] = 'flooded'; g.floods[s]++; });
            rec.floor = g.floor; g.depth = depth;
            return endStep(g, rec, true);
        }
        // D — safe: Venters +2, then the chamber splits; the rest drops to the floor
        rec.vents.forEach(function (s) { g.pouch[s] += VENT; });
        rec.each = Math.floor(rec.pool / act.length); rec.rem = rec.pool % act.length;
        act.forEach(function (s) { g.pouch[s] += rec.each; }); g.floor += rec.rem;
        g.depth = depth;
        // E — Depth 6: everyone left banks + an even share of the floor (the rest is lost)
        if (depth >= DEPTHS) {
            rec.finish = true; var fe2 = Math.floor(g.floor / act.length); rec.finishEach = fe2;
            act.forEach(function (s) { rec.got[s] = g.pouch[s] + fe2; g.banked[s] += g.pouch[s] + fe2; g.pouch[s] = 0; g.state[s] = 'safe'; });
            g.floor = 0; rec.floor = 0;
            return endStep(g, rec, true);
        }
        rec.floor = g.floor;
        return endStep(g, rec, false);
    }
    function endStep(g, rec, diveOver) {
        rec.diveOver = diveOver;
        g.steps.push(rec); g.last = rec; g.phase = 'reveal';
        if (diveOver) {
            var res = g.players.map(function (p, s) { return g.state[s] === 'flooded' ? 'x' : g.banked[s] - g.start[s]; });
            res.forEach(function (x, s) { g.res[s].push(x); });
            g.dives.push({ dive: g.d, reach: g.depth, flooded: rec.flooded, res: res, tide: g.tide });
            rec.res = res;
            if (g.d >= g.D) finish(g);
        }
        return rec;
    }
    /** after the reveal: the next step, the next dive, or the end (phase 'over') */
    function next(g) {
        if (g.phase !== 'reveal') return false;
        if (g.over) { g.phase = 'over'; return true; }
        if (g.last.diveOver) newDive(g); else newStep(g);
        return true;
    }

    // ---- the end (rules 12, 13) ------------------------------------------------------------------------------------------------------
    /** most 🏦 → fewest 💥 → a shared place (1, 2, 2, 4) */
    function places(st) {
        function better(a, b) { if (a.banked !== b.banked) return a.banked > b.banked; return a.floods < b.floods; }
        return st.map(function (a) { var p = 1; st.forEach(function (b) { if (better(b, a)) p++; }); return p; });
    }
    function finish(g) {
        var st = g.players.map(function (p, s) { return { banked: g.banked[s], floods: g.floods[s] }; }), pl = places(st);
        g.over = { stats: st, places: pl, win: pl.map(function (p, s) { return p === 1 ? s : -1; }).filter(function (s) { return s >= 0; }) };
    }

    // ---- what seat s may see (rules 10, 11) -------------------------------------------------------------------------------------------
    function pubStep(r) {
        if (!r) return null;
        var o = JSON.parse(JSON.stringify(r)); delete o.picks;   // the picks themselves: only what they did (anchors / vents) shows
        return o;
    }
    function view(g, s) {
        var over = g.phase === 'over', choose = g.phase === 'choose';
        var v = { n: g.n, me: s, dives: g.D, dive: g.d, depth: g.depth, step: choose ? g.depth + 1 : g.depth, phase: g.phase,
            pools: POOLS.slice(), flood: FLOOD, tide: g.tide, floor: g.floor, lastRaw: g.lastRaw,
            left: g.bag.slice().sort(function (a, b) { return (a || 9) - (b || 9); }), spent: g.spent.slice(),
            seats: g.players.map(function (p, k) { return { banked: g.banked[k], pouch: g.pouch[k], vent: g.vent[k], state: g.state[k], floods: g.floods[k], res: g.res[k].slice(), locked: choose && g.state[k] === 'in' && !!g.pick[k] }; }),
            pick: choose ? g.pick[s] : null,
            last: pubStep(g.last), hist: g.dives.map(function (x) { return { dive: x.dive, reach: x.reach, flooded: x.flooded, res: x.res.slice() }; }),
            over: null };
        v.inside = v.seats.filter(function (x) { return x.state === 'in'; }).length;
        if (over) v.over = { places: g.over.places.slice(), win: g.over.win.slice() };
        return v;
    }

    // ---- 🤖 the bots (rules 15–19): a view() object ONLY ----------------------------------------------------------------------------
    /* the knobs (tuned by scripts/tide-rules-check.cjs — rule 19):
       🥄 Easy (rule 16): no bag counting — once 🌊 ≥ 6 or Depth ≥ 4 it Anchors ~55 %, else Pushes; 🫧 ~25 % when 🌊 ≥ 7.
       🥄🥄 Medium (rule 17): the exact pFlood from the tokens left, step by step to Depth 6 (plan()): EV(Push) = the chance to come
         through × (🎒 + its chamber share, everyone inside assumed to stay) and the best of the steps after, against EV(Anchor) =
         🎒 + an estimated floor share; a random lean a step (people differ); 🫧 when pFlood ≥ 0.45 and 🎒 ≥ 10.
       🥄🥄🥄 Hard (rule 18): the same exact plan, and it models each other seat inside as a Medium player from that seat's public
         🎒 / 🫧 row (how likely it stays or Anchors → the chamber split, the floor split and the 🐚 lone bonus); it saves 🫧 for
         Depth 4–6 with a high flood risk, or Dive 4 to catch the leader; a random lean a step too (a person, not a solver). */
    var BOT = { easyAnchor: 0.55, easyVent: 0.25, medLean: [0.2, 1.8], medFloor: 2, medVentP: 0.45, medVentPouch: 10, medStay: 1,
        hardDecay: 0.6, hardVentP: 0.3, hardVentPouch: 8, hardVentKeep: 4, hardLate: 1.1, hardAhead: 0.9, hardLean: [0.45, 1.75] };
    /** the chance the next surge floods, from the tokens left (counted, never an order) */
    function pFlood(v, venting) {
        var L = v.left; if (!L.length) return 0; var f = 0;
        L.forEach(function (t) { var raw = t || (v.lastRaw == null ? 2 : v.lastRaw), eff = venting ? Math.floor(raw / 2) : raw; if (v.tide + eff >= v.flood) f++; });
        return f / L.length;
    }
    /** EV of the step `st` from here (exact over the tokens left, then the best of Anchor / Push at each step after):
     *  P = { act(st): seats sharing chamber st (me included), anchor(pouch, floor, root): what ⚓ banks, vent: halve the first surge } */
    function plan(st, tide, L, lastRaw, pouch, floor, P, root) {
        var anchor = P.anchor(pouch, floor, root), push = 0, n = L.length, seen = {};
        for (var i = 0; i < n; i++) {
            var t = L[i]; if (seen[t]) continue; seen[t] = 1;
            var c = 0; for (var j = 0; j < n; j++) if (L[j] === t) c++;
            var raw = t || (lastRaw == null ? 2 : lastRaw), eff = root && P.vent ? Math.floor(raw / 2) : raw;
            if (tide + eff >= FLOOD) continue;   // flooded: 0
            var act = P.act(st, root), pool = POOLS[st - 1], share = pool / act, L2 = L.slice(); L2.splice(i, 1);
            var pouch2 = pouch + share + (root && P.vent ? VENT : 0), floor2 = floor * (root ? P.keepFloor : 1) + (pool % Math.max(1, Math.round(act)));
            var val = st >= DEPTHS ? pouch2 + floor2 / act : plan(st + 1, tide + eff, L2, raw, pouch2, floor2, P, false).best;
            push += c / n * val;
        }
        return { anchor: anchor, push: push, best: Math.max(anchor, push) };
    }
    /** rule 17: what a Medium player in seat s works out (also what 🥄🥄🥄 Hard thinks seat s will do — from its public row) */
    function medPlan(v, s, vent) {
        var x = v.seats[s], act = 1 + Math.max(0, v.inside - 1) * BOT.medStay;
        return plan(v.step, v.tide, v.left, v.lastRaw, x.pouch, v.floor, { act: function () { return act; }, anchor: function (p, f) { return p + f / BOT.medFloor; }, keepFloor: 1, vent: !!vent }, true);
    }
    function easy(v, r) {
        var me = v.seats[v.me];
        if (me.vent && v.tide >= 7 && r() < BOT.easyVent) return 'vent';
        if ((v.tide >= 6 || v.depth >= 4) && r() < BOT.easyAnchor) return 'anchor';
        return 'push';
    }
    function medVents(v, s) { var x = v.seats[s]; return !!x.vent && pFlood(v, false) >= BOT.medVentP && x.pouch >= BOT.medVentPouch; }
    function medium(v, r) {
        var lean = BOT.medLean[0] + r() * (BOT.medLean[1] - BOT.medLean[0]);
        if (medVents(v, v.me)) return 'vent';
        if (pFlood(v, false) === 0) return 'push';   // nothing left in the bag can flood this step: staying is free
        var e = medPlan(v, v.me);
        return e.push * lean > e.anchor ? 'push' : 'anchor';
    }
    /** how likely seat s (another seat inside) Anchors this step, if it plays as Medium (its lean unknown → a share of the range) */
    function anchorOdds(v, s) {
        if (medVents(v, s) || pFlood(v, false) === 0) return 0;
        var e = medPlan(v, s);
        if (e.push <= 0) return 1;
        var cut = e.anchor / e.push, a = BOT.medLean[0], b = BOT.medLean[1];   // it Anchors when lean ≤ cut
        return Math.max(0, Math.min(1, (cut - a) / (b - a)));
    }
    /** the chance of k other Anchors (independent seats) */
    function kDist(ps) { var d = [1]; ps.forEach(function (p) { var e = d.map(function () { return 0; }).concat([0]); d.forEach(function (q, k) { e[k] += q * (1 - p); e[k + 1] += q * p; }); d = e; }); return d; }
    function hard(v, r) {
        var me = v.seats[v.me], others = [];
        v.seats.forEach(function (x, s) { if (s !== v.me && x.state === 'in') others.push(s); });
        var odds = others.map(function (s) { return anchorOdds(v, s); }), kd = kDist(odds);
        var stay0 = others.length - odds.reduce(function (a, b) { return a + b; }, 0);
        var P = {
            act: function (st, root) { return 1 + stay0 * (root ? 1 : Math.pow(BOT.hardDecay, st - v.step)); },
            anchor: function (p, f, root) {
                if (root) { var a = 0; kd.forEach(function (q, k) { a += q * (p + Math.floor(f / (k + 1)) + (k === 0 ? LONE : 0)); }); return a; }
                return p + f * 0.5 + LONE * 0.5;   // later: about half the floor, about a coin-flip for 🐚
            },
            keepFloor: kd[0], vent: false
        };
        var e = plan(v.step, v.tide, v.left, v.lastRaw, me.pouch, v.floor, P, true);
        // the standings: Dive 4 behind the leader → more risk; ahead → bank it
        var lead = 0, mine = me.banked + me.pouch; v.seats.forEach(function (x, s) { if (s !== v.me) lead = Math.max(lead, x.banked + x.pouch); });
        var risk = (v.dive === v.dives ? (mine < lead ? BOT.hardLate : me.banked > lead ? BOT.hardAhead : 1) : 1) * (BOT.hardLean[0] + r() * (BOT.hardLean[1] - BOT.hardLean[0]));
        if (me.vent) {
            P.vent = true; var ev = plan(v.step, v.tide, v.left, v.lastRaw, me.pouch, v.floor, P, true); P.vent = false;
            var p = pFlood(v, false), last = v.dive === v.dives;
            var high = v.step >= 4 && p >= BOT.hardVentP && me.pouch >= BOT.hardVentPouch;
            var keep = last ? 0 : BOT.hardVentKeep;   // 🫧 kept for a later dive is worth something
            if ((high || (last && p >= 0.2)) && ev.push * risk - keep > Math.max(e.anchor, e.push * risk)) return 'vent';
        }
        return e.push * risk > e.anchor ? 'push' : 'anchor';
    }
    /** a bot's pick from its view only (lv 1 · 2 · 3); null when it is not inside */
    function botPick(v, lv, r) {
        if (v.phase !== 'choose' || v.seats[v.me].state !== 'in') return null;
        return lv <= 1 ? easy(v, r) : lv >= 3 ? hard(v, r) : medium(v, r);
    }

    /** a whole bot game for the checks: levels = one per seat */
    function playGame(levels, seed, opts) {
        var g = create(levels.map(function (l, i) { return { id: 'p' + i, name: 'P' + i, bot: true, level: l }; }), seed), r = rng((seed * 31 + 7) >>> 0);
        while (g.phase !== 'over') {
            if (g.phase === 'choose') {
                g.players.forEach(function (p, s) { var k = botPick(view(g, s), levels[s], r); if (k) pick(g, s, k); });
                settle(g);
                if (opts && opts.each) opts.each(g);
            }
            next(g);
        }
        return g;
    }

    return { create: create, pick: pick, allPicked: allPicked, close: close, settle: settle, next: next, places: places, view: view,
        pFlood: pFlood, plan: plan, botPick: botPick, anchorOdds: anchorOdds, playGame: playGame, tokenText: tokenText,
        DIVES: DIVES, DEPTHS: DEPTHS, SEATS: SEATS, SEC: SEC, FLOOD: FLOOD, LONE: LONE, VENT: VENT, POOLS: POOLS, BAG: BAG, PICKS: PICKS, BOT: BOT, rand: rand, rng: rng, sum: sum };
});
