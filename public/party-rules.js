/* 🎪 Party Night — the rules, pure (owner approved 2026-12-04, docs/features/party-night.md; our own mini-games, not a commercial game's).
   A night = 5 rounds; each round is one of 4 mini-games (🎯 Point Eight added — owner approved 2026-12-05, ×0.8), played by
   everyone at the same time:
     🎈 Pop Last (15 s)       the same balloon for all with the same hidden pop point (8–20 pumps, weighted to the middle); 🎈 Pump = +1,
                              reaching the pop point = 💥 size 0; ✋ Stop (or the time) keeps the size; biggest kept size wins, popped = last.
     🐑 Lonely Gate (3 × 11 s) 3 gates; each pick everyone taps one in secret, then they open: the gate with the fewest sheep 🌿 3 each,
                              the middle 🌿 1, the most 0 (equal counts share the higher score, an empty gate is not counted); most 🌿 wins.
     ⏱ Ten Seconds (20 s)     ▶ Go starts your own clock (shown 3 s, then ?.??); ✋ Stop as near 10.00 s as you can; smallest gap wins,
                              never ▶ Go or no ✋ Stop by 20 s = last.
     🎯 Point Eight (25 s)    everyone picks a whole number 0–100 in secret (changeable until the time ends; no pick = a random
                              number); 🎯 target = 0.8 × the average (2 decimals); nearest wins, equal distance shares the higher place.
   Each mini-game comes at least once, never twice in a row, the order random. Places → points 1st 3 · 2nd 2 · 3rd 1 (ties share the
   higher place: two 1sts both get 3, the next is 3rd); round 5 counts ×2; most points wins the night, a tie at the top = 🤝 all win.
   The bots see only view(g, s) — never the pop point before the result, never the other picks before the gate opens — and decide
   on their own (their target, their gate, their time), not on my moves.
   Stage 1 (scripts/party-rules-check.cjs, 2026-12-04, 2000 nights a cell, 4 seats; PARTY_SIM=1 prints them). The drafted rule 18 could not
   be met (🎈 Hard vs Easy is at most 59.1 % for ANY stop, tie = ½; drafted bots: Hard vs 3 Medium 82.3 %, Easy 22.1 %, 🐑 57.8 %), so the
   owner relaxed it (2026-12-04, no player-facing rule changed) and the bots were tuned (BOT below):
     · Medium 🎈 stops at 10–13 (was 10–12) · Medium 🐑 follows its rule 30 % of picks, else a random gate · Hard 🐑 reads the habits
       70 % of picks (else random) with a prior that people lean away from a crowd
     · Hard vs 3 Medium 59.4 % (35–60) · Easy vs 3 Medium 12.5 % (≤ 20) · Medium vs 3 Medium 27.2 % (20–30)
     · Hard beats Easy (1 Hard + 1 Easy + 2 Medium, 2000 rounds each, a tie = ½): 🎈 59.2 % · 🐑 56.0 % · ⏱ 92.9 % (each ≥ 55)
   With 🎯 in the night (2026-12-05) a Hard that always solves won 76.9 % of nights vs 3 Medium (a one-step table sits ~10 off the
   target, so solving nails it), so Hard 🎯 solves on 30 % of its picks (else one step, as 🐑's read) — the same relaxed targets now hold:
     · Hard vs 3 Medium 58.7 % (35–60) · Easy vs 3 Medium 11.3 % (≤ 20) · Medium vs 3 Medium 25.2 % (20–30)
     · Hard beats Easy: 🎈 59.5 % · 🐑 55.4 % · ⏱ 92.8 % · 🎯 73.8 % (each ≥ 55)
   🎵 party-a 'Balloon Pop Groove' — owner's pick 2026-12-04 (assets/sounds/party-bgm.mp3).
   The same file can run in functions/ later (the stage 2 room referee). window.PartyRules. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.PartyRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var ROUNDS = 5, MIN = 3, MAX = 6, PTS = [3, 2, 1], DOUBLE = 5;
    var GAMES = ['b', 'g', 't', 'p'];   // 🎈 Pop Last · 🐑 Lonely Gate · ⏱ Ten Seconds · 🎯 Point Eight
    var INFO = {
        b: { icon: '🎈', name: 'Pop Last', sec: 25, en: 'Pump · stop before it pops · biggest wins', th: 'สูบลูกโป่ง หยุดก่อนแตก ลูกใหญ่สุดชนะ' },
        g: { icon: '🐑', name: 'Lonely Gate', sec: 11, picks: 3, en: 'Pick the gate the fewest others pick', th: 'เลือกประตูที่คนเลือกน้อยที่สุด' },
        t: { icon: '⏱', name: 'Ten Seconds', sec: 20, show: 3, aim: 10, en: 'Go, then stop the hidden clock at 10.00 s', th: 'กดเริ่ม แล้วหยุดนาฬิกาที่ซ่อนให้ตรง 10 วินาที' },
        p: { icon: '🎯', name: 'Point Eight', sec: 25, top: 100, mul: 0.8, en: 'Pick 0–100 · nearest to 0.8 × the average wins', th: 'เลือกเลข 0–100 ใกล้ 0.8 ของค่าเฉลี่ยที่สุดชนะ' }
    };
    var GATES = 3, LEAF = [3, 1, 0];
    function rand(g) {   // mulberry32; the state is one number in g.rs, so a night can be stored and go on
        g.rs = (g.rs + 0x6D2B79F5) >>> 0; var t = g.rs;
        t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    /** a random-number function of its own (bots, tests): seeded */
    function rng(seed) { var s = { rs: (seed >>> 0) || 1 }; return function () { return rand(s); }; }

    // ---- the night: order, places, points ---------------------------------------------------------------------------------------
    /** rule 1: 5 rounds, each mini-game at least once, never the same twice in a row, random (draw again until it holds) */
    function order(r) {
        for (;;) {
            var o = [], prev = '';
            for (var i = 0; i < ROUNDS; i++) { var ok = GAMES.filter(function (x) { return x !== prev; }); prev = ok[Math.floor(r() * ok.length)]; o.push(prev); }
            if (GAMES.every(function (x) { return o.indexOf(x) >= 0; })) return o;
        }
    }
    /** rule 2: vals (higher = better; null = last whatever the others) → places 1…n; equal values share the higher place
        (two 1sts, the next is 3rd); every null shares the last place n */
    function places(vals) {
        var n = vals.length;
        return vals.map(function (v) {
            if (v == null) return n;
            var p = 1; vals.forEach(function (w) { if (w != null && w > v) p++; }); return p;
        });
    }
    /** rule 2 + 3: the points of a place (×2 in round 5) */
    function points(place, round) { return (PTS[place - 1] || 0) * (round === DOUBLE ? 2 : 1); }
    /** rule 4: the seats with the most points (more than one = 🤝 a shared win) */
    function leaders(pts) { var hi = Math.max.apply(null, pts); return pts.map(function (p, s) { return p === hi ? s : -1; }).filter(function (s) { return s >= 0; }); }

    // ---- 🎈 the pop point -------------------------------------------------------------------------------------------------------
    /** rule 6: 8–20 pumps, 8–10 ⅙ · 11–17 ⅔ · 18–20 ⅙ (uniform inside each band) */
    function popPoint(r) { var x = r(); return x < 1 / 6 ? 8 + Math.floor(r() * 3) : x < 5 / 6 ? 11 + Math.floor(r() * 7) : 18 + Math.floor(r() * 3); }
    /** P(pop point = k) for k = 8…20 (the bots know the rule, not the point) */
    function popChance(k) { return k >= 8 && k <= 10 ? 1 / 18 : k >= 11 && k <= 17 ? 2 / 21 : k >= 18 && k <= 20 ? 1 / 18 : 0; }

    // ---- 🐑 a pick's 🌿 -----------------------------------------------------------------------------------------------------------
    /** rule 11: picks = a gate (0–2) per seat → 🌿 per seat. The non-empty gates are placed by their count, fewest first; equal counts
        share the higher place; place 1 = 🌿 3, place 2 = 🌿 1, place 3 = 0; an empty gate is not counted */
    function leaves(picks) {
        var cnt = [0, 0, 0]; picks.forEach(function (x) { cnt[x]++; });
        var gate = cnt.map(function (c) { if (!c) return null; var p = 0; cnt.forEach(function (d) { if (d && d < c) p++; }); return LEAF[p]; });
        return picks.map(function (x) { return gate[x]; });
    }

    // ---- a new night ----------------------------------------------------------------------------------------------------------------
    /** players = [{ id, name, bot, level }], 3–6 seats; seed = any whole number */
    function create(players, seed) {
        var n = players.length; if (n < MIN || n > MAX) throw new Error('3–6 seats');
        var g = { n: n, rs: (seed >>> 0) || 1, r: 0, pts: [], rounds: [], over: null };
        g.players = players.map(function (p) { return { id: p.id, name: p.name, bot: !!p.bot, level: p.level || 2 }; });
        g.pts = g.players.map(function () { return 0; });
        g.order = order(function () { return rand(g); });
        begin(g);
        return g;
    }
    function cur(g) { return g.rounds[g.r]; }
    function fill(g, v) { return g.players.map(function () { return v; }); }
    /** the round g.r starts: its hidden values are drawn now (the pop point) */
    function begin(g) {
        var k = g.order[g.r], R = { game: k, round: g.r + 1, done: false };
        if (k === 'b') { R.pop = popPoint(function () { return rand(g); }); R.size = fill(g, 0); R.popped = fill(g, false); R.stop = fill(g, false); }
        if (k === 'g') { R.k = 0; R.picks = []; R.now = fill(g, -1); R.leaf = fill(g, 0); R.got = []; }
        if (k === 't') { R.go = fill(g, false); R.time = fill(g, null); R.stop = fill(g, false); }
        if (k === 'p') { R.num = fill(g, null); R.out = fill(g, false); }
        g.rounds.push(R);
        return R;
    }
    function live(g, k) { var R = cur(g); return !!(R && !g.over && !R.done && R.game === k); }

    // 🎈 ---------------------------------------------------------------------------------------------------------------------------
    /** rule 7: +1 size; reaching the pop point pops it (size 0) */
    function pump(g, s) {
        if (!live(g, 'b')) return { ok: false }; var R = cur(g);
        if (R.popped[s] || R.stop[s]) return { ok: false };
        R.size[s]++;
        if (R.size[s] >= R.pop) { R.popped[s] = true; R.size[s] = 0; }
        return { ok: true, size: R.size[s], popped: R.popped[s] };
    }
    /** rule 8: ✋ Stop keeps the size (the time-out calls it for everyone still pumping) */
    function stop(g, s) { if (!live(g, 'b')) return { ok: false }; var R = cur(g); if (R.popped[s] || R.stop[s]) return { ok: false }; R.stop[s] = true; return { ok: true, size: R.size[s] }; }
    function bDone(R, s) { return R.popped[s] || R.stop[s]; }

    // 🐑 ---------------------------------------------------------------------------------------------------------------------------
    /** rule 10: a secret pick of gate 0–2 (it can be changed until the gate opens) */
    function pick(g, s, gate) { if (!live(g, 'g') || !(gate >= 0 && gate < GATES)) return { ok: false }; cur(g).now[s] = gate; return { ok: true }; }
    /** rule 12 + the gates open: everyone without a pick gets a random gate; the 🌿 of the pick are added; → the 🌿 per seat */
    function open(g) {
        if (!live(g, 'g')) return null; var R = cur(g);
        R.now = R.now.map(function (x) { return x >= 0 ? x : Math.floor(rand(g) * GATES); });
        var l = leaves(R.now); R.picks.push(R.now); R.got.push(l); R.leaf = R.leaf.map(function (x, s) { return x + l[s]; });
        R.now = fill(g, -1); R.k++;
        return l;
    }
    /** which seats picked at random (out of time) in pick k: the seats with no pick when open() was called (kept for the result) */
    function timedOut(g, s) { var R = cur(g); return !!(R && R.game === 'g' && R.now[s] < 0); }

    // ⏱ ---------------------------------------------------------------------------------------------------------------------------
    /** rule 14: ▶ Go (my own clock starts — the page keeps the time with performance.now()) */
    function go(g, s) { if (!live(g, 't')) return { ok: false }; var R = cur(g); if (R.go[s]) return { ok: false }; R.go[s] = true; return { ok: true }; }
    /** rule 15: ✋ Stop after sec seconds on my own clock */
    function clock(g, s, sec) { if (!live(g, 't')) return { ok: false }; var R = cur(g); if (!R.go[s] || R.stop[s] || !(sec >= 0)) return { ok: false }; R.stop[s] = true; R.time[s] = Math.round(sec * 100) / 100; return { ok: true, time: R.time[s], gap: gap(R.time[s]) }; }
    function gap(t) { return t == null ? null : Math.round((t - INFO.t.aim) * 100) / 100; }

    // 🎯 ---------------------------------------------------------------------------------------------------------------------------
    /** rule 26: a secret whole number 0–100 (it can be changed until the 15 s end) */
    function point(g, s, n) { if (!live(g, 'p') || !(n >= 0 && n <= INFO.p.top) || n !== Math.round(n)) return { ok: false }; cur(g).num[s] = n; return { ok: true }; }
    /** rule 27: 🎯 target = 0.8 × the average, 2 decimals */
    function target(nums) { var sum = nums.reduce(function (a, b) { return a + b; }, 0); return Math.round(INFO.p.mul * sum / nums.length * 100) / 100; }

    // ---- the round result ---------------------------------------------------------------------------------------------------------
    /** the round's values (higher = better, null = last): 🎈 kept size (popped null) · 🐑 🌿 · ⏱ −|gap| (no stop null) · 🎯 −|num − target| */
    function values(R) {
        if (R.game === 'b') return R.size.map(function (x, s) { return R.popped[s] ? null : x; });
        if (R.game === 'g') return R.leaf.slice();
        if (R.game === 'p') return R.num.map(function (x) { return -Math.abs(x - R.target); });
        return R.time.map(function (t, s) { return R.stop[s] && t != null ? -Math.abs(t - INFO.t.aim) : null; });
    }
    /** the round ends (out of time / everyone done): 🎈 everyone still pumping keeps the size (rule 8), ⏱ no stop = last (rule 16),
        🎯 no pick = a random number (rule 26), then the average and the 🎯 target are drawn (rule 27);
        places → points (×2 in round 5) → the night total; → R with place, gain */
    function finish(g) {
        var R = cur(g); if (!R || R.done || g.over) return null;
        if (R.game === 'b') R.stop = R.stop.map(function (x, s) { return x || !R.popped[s]; });
        if (R.game === 'g') while (R.k < INFO.g.picks) open(g);
        if (R.game === 'p') {
            R.out = R.num.map(function (x) { return x == null; });
            R.num = R.num.map(function (x) { return x == null ? Math.floor(rand(g) * (INFO.p.top + 1)) : x; });
            var sum = R.num.reduce(function (a, b) { return a + b; }, 0);
            R.avg = Math.round(sum / g.n * 100) / 100; R.target = target(R.num);
        }
        R.val = values(R); R.place = places(R.val);
        R.gain = R.place.map(function (p) { return points(p, R.round); });
        R.done = true;
        g.pts = g.pts.map(function (x, s) { return x + R.gain[s]; });
        g.r++;
        if (g.r >= ROUNDS) g.over = { win: leaders(g.pts) };
        return R;
    }
    /** the next round starts (after the result is shown) */
    function next(g) { if (g.over || (cur(g) && !cur(g).done) || g.rounds.length > g.r) return null; return begin(g); }

    /** what seat s may see: the night (rounds so far, points), the round in play without anything hidden — no pop point, no one
        else's size / pick / time until the result; finished rounds in full */
    function view(g, s) {
        var R = cur(g), hist = g.rounds.filter(function (x) { return x.done; }).map(function (x) { return JSON.parse(JSON.stringify(x)); });
        var v = { n: g.n, r: g.r, round: g.r + 1, rounds: ROUNDS, played: g.order.slice(0, Math.min(ROUNDS, g.r + 1)), pts: g.pts.slice(), hist: hist, over: g.over ? { win: g.over.win.slice() } : null, me: s, level: g.players[s].level };
        if (R && !R.done) {
            var p = { game: R.game, round: R.round };
            if (R.game === 'b') { p.size = R.size[s]; p.popped = R.popped[s]; p.stop = R.stop[s]; p.done = g.players.map(function (x, i) { return bDone(R, i); }); }
            if (R.game === 'g') { p.k = R.k; p.mine = R.now[s]; p.picks = R.picks.map(function (a) { return a.slice(); }); p.got = R.got.map(function (a) { return a.slice(); }); p.leaf = R.leaf.slice(); p.chose = R.now.map(function (x) { return x >= 0; }); }
            if (R.game === 't') { p.go = R.go.slice(); p.stop = R.stop.slice(); p.time = R.time[s]; }
            if (R.game === 'p') { p.mine = R.num[s]; p.chose = R.num.map(function (x) { return x != null; }); }
            v.play = p;
        }
        return v;
    }

    // ---- 🤖 the bots (rule 17): from a view only ------------------------------------------------------------------------------------
    /* tuned by scripts/party-rules-check.cjs (rule 18):
       🎈 Easy a random target 6–14 · Medium 10–13 (around 11) · Hard the target with the most expected points against the others'
          usual kept sizes (their earlier 🎈 rounds tonight; 11 until seen), knowing only the pop-point rule;
       🐑 Easy random · Medium 30 % of picks avoids the gate most crowded in the last pick, else random · Hard 70 % of picks reads each player's habit
          so far (how often they avoided the last crowded gate, which gates they like) and picks the gate with the most expected 🌿;
       ⏱ the stop lands 10 s ± spread (uniform): Easy 0.9 · Medium 0.4 · Hard 0.15. */
    var BOT = { spread: { 1: 0.9, 2: 0.4, 3: 0.15 }, easy: [6, 14], med: [10, 13], usual: 11, avoid: 0.3, read: 0.7,
        pt: { easy: [20, 80], one: 40, noise: 6, prior: 40, solve: 0.3 } };   // avoid / read: how often Medium / Hard use their 🐑 rule (else a random gate); pt: 🎯 Easy random 20–80 · Medium one step 40 ± noise · Hard's prior for an unseen player, solving on `solve` of its picks (else one step, as 🐑's read)
    /** 🎈 the size a bot stops at (it pumps until there or 💥) */
    function botTarget(v, lv, r) {
        if (lv <= 1) return BOT.easy[0] + Math.floor(r() * (BOT.easy[1] - BOT.easy[0] + 1));
        if (lv === 2) return BOT.med[0] + Math.floor(r() * (BOT.med[1] - BOT.med[0] + 1));
        // 🧠 the others' usual kept size: what they kept in the earlier 🎈 rounds (a pop = at least the pop point), else 11
        var seen = [];
        for (var s = 0; s < v.n; s++) {
            if (s === v.me) continue;
            var xs = []; v.hist.forEach(function (h) { if (h.game === 'b') xs.push(h.popped[s] ? h.pop : h.size[s]); });
            seen.push(xs.length ? xs.reduce(function (a, b) { return a + b; }, 0) / xs.length : BOT.usual);
        }
        var best = 0, bv = -1;
        for (var t = 6; t <= 19; t++) {
            var e = 0;
            for (var k = 8; k <= 20; k++) {
                var pk = popChance(k); if (!pk) continue;
                // each other player stops at its usual size, ±1 (⅓ each); popped when that reaches k
                var vals = [t < k ? t : null], pr = 1, combos = [[vals, 1]];
                seen.forEach(function (u) {
                    var nx = []; combos.forEach(function (c) { [-1, 0, 1].forEach(function (d) { var x = Math.max(1, Math.round(u) + d); nx.push([c[0].concat([x < k ? x : null]), c[1] / 3]); }); });
                    combos = nx.length > 729 ? nx.filter(function (c, i) { return i % 3 === 1; }).map(function (c) { return [c[0], c[1] * 3]; }) : nx;
                });
                combos.forEach(function (c) { e += pk * c[1] * (PTS[places(c[0])[0] - 1] || 0); });
            }
            if (e > bv + 1e-9) { bv = e; best = t; }
        }
        return best;
    }
    /** 🐑 the most crowded gate(s) of the last pick */
    function crowded(picks) { var c = [0, 0, 0]; picks.forEach(function (x) { c[x]++; }); var hi = Math.max.apply(null, c); return [0, 1, 2].filter(function (x) { return c[x] === hi; }); }
    /** every pick so far tonight, oldest first (earlier 🐑 rounds + this one) */
    function allPicks(v) { var a = []; v.hist.forEach(function (h) { if (h.game === 'g') h.picks.forEach(function (p) { a.push(p); }); }); if (v.play && v.play.game === 'g') v.play.picks.forEach(function (p) { a.push(p); }); return a; }
    /** 🐑 a bot's gate */
    function botGate(v, lv, r) {
        var past = allPicks(v), lastP = past.length ? past[past.length - 1] : null;
        if (lv <= 1 || !lastP) return Math.floor(r() * GATES);
        if (lv === 2 && r() >= BOT.avoid) return Math.floor(r() * GATES);
        if (lv === 3 && r() >= BOT.read) return Math.floor(r() * GATES);
        if (lv === 2) { var avoid = crowded(lastP), ok = [0, 1, 2].filter(function (x) { return avoid.indexOf(x) < 0; }); if (!ok.length) ok = [0, 1, 2]; return ok[Math.floor(r() * ok.length)]; }
        // 🧠 each other player's habit: a = how much they avoid the last crowded gate (0 random … 1 always), f = the gates they like
        var model = [];
        for (var s = 0; s < v.n; s++) {
            if (s === v.me) continue;
            var av = 0, tot = 0, f = [1, 1, 1];
            for (var i = 0; i < past.length; i++) { var x = past[i][s]; f[x]++; if (i > 0) { tot++; if (crowded(past[i - 1]).indexOf(x) < 0) av++; } }
            var rate = (av + 3) / (tot + 4), a = Math.max(0, Math.min(1, (rate - 2 / 3) * 3));   // prior: people lean away from a crowd (¾)
            var cw = crowded(lastP), med = [0, 1, 2].map(function (x) { return cw.indexOf(x) < 0 ? 1 / (3 - cw.length || 3) : (cw.length === 3 ? 1 / 3 : 0); });
            var fs = f[0] + f[1] + f[2], p = [0, 1, 2].map(function (x) { return a * med[x] + (1 - a) * (0.8 / 3 + 0.2 * f[x] / fs); });
            model.push(p);
        }
        // the expected 🌿 of each gate over every way the others can pick (≤ 3^5)
        var ev = [0, 0, 0];
        (function walk(i, picks, pr) {
            if (i === model.length) { [0, 1, 2].forEach(function (gt) { ev[gt] += pr * leaves([gt].concat(picks))[0]; }); return; }
            for (var x = 0; x < 3; x++) if (model[i][x] > 0) walk(i + 1, picks.concat([x]), pr * model[i][x]);
        })(0, [], 1);
        var hi = Math.max.apply(null, ev), best = [0, 1, 2].filter(function (x) { return ev[x] > hi - 1e-9; });
        return best[Math.floor(r() * best.length)];
    }
    /** ⏱ the time a bot stops at */
    function botTime(v, lv, r) { var sp = BOT.spread[lv] || BOT.spread[1]; return Math.round((INFO.t.aim + (2 * r() - 1) * sp) * 100) / 100; }
    /** 🎯 a bot's number: 🥄 a random 20–80 · 🥄🥄 one step (0.8 × 50 = 40 ± noise) · 🧠 models what each player picked in the
        earlier 🎯 rounds tonight (the prior until seen) and solves n = 0.8 × (n + Σothers) / seats — from the view only (rule 17) */
    function botPoint(v, lv, r) {
        var P = BOT.pt;
        if (lv <= 1) return P.easy[0] + Math.floor(r() * (P.easy[1] - P.easy[0] + 1));
        if (lv === 2 || r() >= P.solve) return clampN(P.one + Math.round((2 * r() - 1) * P.noise));
        var sum = 0;
        for (var s = 0; s < v.n; s++) {
            if (s === v.me) continue;
            var xs = []; v.hist.forEach(function (h) { if (h.game === 'p') xs.push(h.num[s]); });
            sum += xs.length ? xs.reduce(function (a, b) { return a + b; }, 0) / xs.length : P.prior;
        }
        return clampN(Math.round(INFO.p.mul * sum / (v.n - INFO.p.mul)));
    }
    function clampN(x) { return Math.max(0, Math.min(INFO.p.top, x)); }

    // ---- a whole night of bots (the check; the page plays the same steps on its clock) ----------------------------------------------
    /** play the round in play with bots for every seat in `who` (default all); others must have moved already */
    function botRound(g, who) {
        var R = cur(g); if (!R || R.done) return null;
        var bots = who || g.players.map(function (p, s) { return s; }), r = function () { return rand(g); };
        if (R.game === 'b') bots.forEach(function (s) { var t = botTarget(view(g, s), g.players[s].level, r); while (!R.popped[s] && !R.stop[s] && R.size[s] < t) pump(g, s); if (!R.popped[s]) stop(g, s); });
        if (R.game === 'g') while (R.k < INFO.g.picks) { var vs = bots.map(function (s) { return [s, view(g, s)]; }); vs.forEach(function (x) { pick(g, x[0], botGate(x[1], g.players[x[0]].level, r)); }); if (bots.length === g.n) open(g); else return R; }
        if (R.game === 't') bots.forEach(function (s) { go(g, s); clock(g, s, botTime(view(g, s), g.players[s].level, r)); });
        if (R.game === 'p') bots.forEach(function (s) { point(g, s, botPoint(view(g, s), g.players[s].level, r)); });
        return R;
    }
    function playNight(levels, seed) {
        var g = create(levels.map(function (l, i) { return { id: 'p' + i, name: 'P' + i, bot: true, level: l }; }), seed);
        while (!g.over) { botRound(g); finish(g); next(g); }
        return g;
    }

    return { create: create, order: order, places: places, points: points, leaders: leaders, popPoint: popPoint, popChance: popChance, leaves: leaves,
        pump: pump, stop: stop, pick: pick, open: open, timedOut: timedOut, go: go, clock: clock, gap: gap, point: point, target: target, finish: finish, next: next, view: view, values: values, cur: cur,
        botTarget: botTarget, botGate: botGate, botTime: botTime, botPoint: botPoint, botRound: botRound, playNight: playNight, crowded: crowded,
        BOT: BOT, INFO: INFO, GAMES: GAMES, ROUNDS: ROUNDS, MIN: MIN, MAX: MAX, PTS: PTS, DOUBLE: DOUBLE, rand: rand, rng: rng };
});
