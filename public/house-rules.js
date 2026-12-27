/* 🎲 House Rule — the rules, pure (owner 2026-12-02/03, docs/features/house-rule.md; our own rules, not a commercial game's).
   A hidden house rule decides which cards may join the row. 4 colours (🔴 🟡 🟢 🔵) × 1–9, two copies = 72 cards; 2–9 seats,
   7 cards each; one card from the deck starts the row (always ✓). A turn: ▶ play a card — it fits → it joins the row ✓; it does
   not → it lies ✗ under the last ✓ card and you draw 1 (none from an empty deck) — or 💡 name the rule from 8 rule cards (the
   secret + the 7 other rules of the level, shuffled, the same for everyone): right = you win, wrong = ❤ −1 (2 each) and that card
   is crossed out for everyone. ❤ 0 = no more guesses. An empty hand wins. After 40 turns in all (6–9 seats: 8 a seat), fewest cards wins (a tie is
   shared). "The last card" is always the last ✓ card in the row; ✗ cards never count. Out of time = the tapped card, else a
   random card. No pts, no beri. The bots see only what a person sees (view(): the row, the 8 rule cards, the crossed ones, their
   own hand) — never g.secret. The same file can later run in functions/ for a room.
   Stage 1 (scripts/house-rules-check.cjs, 2026-12-03, 2000 games a cell, 4 seats, the three rule levels in turn):
   · rule 13: every rule fits ≥ 4 and ≤ 32 of the 36 faces for every last card (tightest: 🥄🥄🥄 "cycle + within 3" 4–7, "🔵 odd,
     others lower" 5–29); rule 14: every two rules of a level differ on some (last, card). All 24 drafted rules kept, none replaced,
     no rule renumbered.
   · The drafted bots (rule 17: everyone keeps the whole row in mind; Medium guesses at ≤ 2) ended games in 5.6 turns, 💡 99.9 %,
     and Hard (waiting for 1) won only 14 % against 3 Medium: 8 rules fall to 1–2 after 3–4 cards. So the bots now keep only the
     newest ✓ / ✗ in mind (🥄 1, 🥄🥄 3, 🧠 all, BOT below) and Medium guesses only when 1 is left to it.
   · Now: Hard vs 3 Medium 51 % (≥ 35) · Easy vs 3 Medium 5.3 % (≤ 15) · Medium vs 3 Medium 23.9 % (fair 25);
     same-level tables 13.4 turns (≤ 24; 🥄 17 · 🥄🥄 13.5 · 🧠 9.8), the cap ends 1.3 % (< 3), 💡 ends 93 % and an empty hand 7 %
     (the drafted 40/60…80/20 cannot happen with 7 cards: an empty hand needs 7 ✓ of your own, turn 25+ at 4 seats). */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.HouseRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var HAND = 7, HEARTS = 2, CAP = 40, MIN = 2, MAX = 9;   // owner 2026-12-26: a bot table holds up to 9 (72 cards, 7 each)
    /** the turn cap of an n-seat table: 40 up to 5 seats (as before), then 8 turns a seat (6 → 48 … 9 → 72), so every seat can still empty its 7 cards */
    function capFor(n) { return Math.max(CAP, 8 * n); }
    var COLORS = ['🔴', '🟡', '🟢', '🔵'], CNAME = ['red', 'yellow', 'green', 'blue'];
    // V101.492 colour-blind (docs/features/house-rule.md rule 29): one fixed shape a colour, next to every colour on screen
    var SHAPES = ['●', '▲', '■', '◆'], THC = ['แดง', 'เหลือง', 'เขียว', 'น้ำเงิน'];
    /** colour c as it is shown: the dot + its shape (🔴●) */
    function dot(c) { return COLORS[c] + SHAPES[c]; }
    /** a text with every colour mention given its shape: 🔴 → 🔴●, and the Thai words แดง → แดง● (rule texts, captions, hovers) */
    function tag(t) {
        var s = String(t);
        COLORS.forEach(function (e, c) { s = s.split(e).join(dot(c)); });
        THC.forEach(function (w, c) { s = s.split(w).join(w + SHAPES[c]); });
        return s;
    }
    function rand(g) {   // mulberry32; the state is one number in g.rs, so a game can be stored and go on
        g.rs = (g.rs + 0x6D2B79F5) >>> 0; var t = g.rs;
        t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function shuffle(g, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand(g) * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    /** card k (0–71) → its face { c: 0–3, n: 1–9 }; k and k + 36 are the two copies */
    function face(k) { var f = k % 36; return { c: Math.floor(f / 9), n: f % 9 + 1 }; }
    function label(k) { var f = face(k); return dot(f.c) + f.n; }   // V101.492 🔴●7
    function odd(n) { return n % 2 === 1; }
    function d(a, b) { return Math.abs(a.n - b.n); }

    // ---- the library: 8 rules a level; f(card, last) with faces { c, n } ------------------------------------------------------
    var LIB = [[
        { id: 'a1', en: 'A different colour from the last', th: 'สีต่างจากใบล่าสุด', f: function (x, l) { return x.c !== l.c; } },
        { id: 'a2', en: 'The same colour as the last', th: 'สีเดียวกับใบล่าสุด', f: function (x, l) { return x.c === l.c; } },
        { id: 'a3', en: 'Odd and even take turns', th: 'คี่กับคู่สลับกัน', f: function (x, l) { return odd(x.n) !== odd(l.n); } },
        { id: 'a4', en: 'Number within 2 of the last (not equal)', th: 'เลขห่างจากใบล่าสุดไม่เกิน 2 (ห้ามเท่า)', f: function (x, l) { var k = d(x, l); return k >= 1 && k <= 2; } },
        { id: 'a5', en: 'Number 5 or more', th: 'เลข 5 ขึ้นไป', f: function (x) { return x.n >= 5; } },
        { id: 'a6', en: 'Colour is 🔴 or 🔵', th: 'สีแดงหรือสีน้ำเงิน', f: function (x) { return x.c === 0 || x.c === 3; } },
        { id: 'a7', en: 'Not the same number as the last', th: 'เลขไม่ซ้ำกับใบล่าสุด', f: function (x, l) { return x.n !== l.n; } },
        { id: 'a8', en: 'Colours go in order 🔴→🟡→🟢→🔵→🔴', th: 'สีเรียงตามลำดับ แดง→เหลือง→เขียว→น้ำเงิน→แดง', f: function (x, l) { return x.c === (l.c + 1) % 4; } }
    ], [
        { id: 'b1', en: 'Same colour or same number as the last', th: 'สีเดียวกันหรือเลขเดียวกับใบล่าสุด', f: function (x, l) { return x.c === l.c || x.n === l.n; } },
        { id: 'b2', en: 'Different colour and number differs by 2 or more', th: 'สีต่าง และเลขห่างกันตั้งแต่ 2', f: function (x, l) { return x.c !== l.c && d(x, l) >= 2; } },
        { id: 'b3', en: 'Odd/even take turns and a new colour', th: 'คี่คู่สลับกัน และเปลี่ยนสี', f: function (x, l) { return odd(x.n) !== odd(l.n) && x.c !== l.c; } },
        { id: 'b4', en: 'Number 1–5 or the same colour', th: 'เลข 1–5 หรือสีเดียวกับใบล่าสุด', f: function (x, l) { return x.n <= 5 || x.c === l.c; } },
        { id: 'b5', en: 'Not the same number and not the same colour', th: 'ไม่ซ้ำเลข และไม่ซ้ำสี', f: function (x, l) { return x.n !== l.n && x.c !== l.c; } },
        { id: 'b6', en: 'Sum with the last is 6–12 or same colour', th: 'ผลบวกกับใบล่าสุด 6–12 หรือสีเดียวกัน', f: function (x, l) { var s = x.n + l.n; return (s >= 6 && s <= 12) || x.c === l.c; } },
        { id: 'b7', en: 'Number within 3 and a different colour', th: 'เลขห่างไม่เกิน 3 และสีต่าง', f: function (x, l) { return d(x, l) <= 3 && x.c !== l.c; } },
        { id: 'b8', en: 'Odd numbers only or colour 🟢', th: 'เลขคี่เท่านั้น หรือสีเขียว', f: function (x) { return odd(x.n) || x.c === 2; } }
    ], [
        { id: 'c1', en: '🔴 🟡 must be odd, 🟢 🔵 must be even', th: 'แดง เหลือง ต้องเป็นเลขคี่ · เขียว น้ำเงิน ต้องเป็นเลขคู่', f: function (x) { return x.c <= 1 ? odd(x.n) : !odd(x.n); } },
        { id: 'c2', en: 'Same colour → higher number; new colour → lower number', th: 'สีเดิม → เลขสูงขึ้น · เปลี่ยนสี → เลขต่ำลง', f: function (x, l) { return x.c === l.c ? x.n > l.n : x.n < l.n; } },
        { id: 'c3', en: 'Colours go 🔴→🟡→🟢→🔵→🔴, number within 3 of the last', th: 'สีเรียง แดง→เหลือง→เขียว→น้ำเงิน และเลขห่างไม่เกิน 3', f: function (x, l) { return x.c === (l.c + 1) % 4 && d(x, l) <= 3; } },
        { id: 'c4', en: '🔴 🟢 → number 5 or more; 🟡 🔵 → number 5 or less', th: 'แดง เขียว → เลข 5 ขึ้นไป · เหลือง น้ำเงิน → เลข 5 ลงมา', f: function (x) { return x.c === 0 || x.c === 2 ? x.n >= 5 : x.n <= 5; } },
        { id: 'c5', en: 'Higher than the last → a new colour; otherwise the same colour', th: 'สูงกว่าใบล่าสุด → เปลี่ยนสี · ไม่สูงกว่า → สีเดิม', f: function (x, l) { return x.n > l.n ? x.c !== l.c : x.c === l.c; } },
        { id: 'c6', en: 'Even numbers keep the colour, odd numbers change it', th: 'เลขคู่ใช้สีเดิม · เลขคี่ต้องเปลี่ยนสี', f: function (x, l) { return odd(x.n) ? x.c !== l.c : x.c === l.c; } },
        { id: 'c7', en: '🔵 odd numbers only; other colours lower than the last', th: 'น้ำเงินต้องเป็นเลขคี่ · สีอื่นต้องต่ำกว่าใบล่าสุด', f: function (x, l) { return x.c === 3 ? odd(x.n) : x.n < l.n; } },
        { id: 'c8', en: '🟢 any number; other colours odd numbers only', th: 'เขียวเลขอะไรก็ได้ · สีอื่นต้องเป็นเลขคี่', f: function (x) { return x.c === 2 || odd(x.n); } }
    ]];
    var BY = {}; LIB.forEach(function (lv) { lv.forEach(function (r) { BY[r.id] = r; }); });
    /** does card k fit rule id after the last ✓ card lk? */
    function fits(id, k, lk) { return !!BY[id].f(face(k), face(lk)); }

    /** a new game: players = [{ id, name, bot, level }], 2–9 seats; level 1–3 = the rule level (and the bots'); seed = any whole number */
    function create(players, seed, level) {
        var n = players.length; if (n < MIN || n > MAX) throw new Error('2–9 seats');
        var lv = level >= 1 && level <= 3 ? level : 1;
        var g = { n: n, rs: (seed >>> 0) || 1, level: lv, turn: 0, turns: 0, over: null, last: null, hist: [] };
        var deck = []; for (var k = 0; k < 72; k++) deck.push(k);
        g.deck = shuffle(g, deck);
        g.cards = shuffle(g, LIB[lv - 1].map(function (r) { return r.id; }));   // the 8 rule cards, fixed for the game
        g.secret = g.cards[Math.floor(rand(g) * g.cards.length)];               // the house picks 1 (never in view())
        g.crossed = g.cards.map(function () { return false; });
        g.players = players.map(function (p) { return { id: p.id, name: p.name, bot: !!p.bot, level: p.level || lv, hand: [], hearts: HEARTS }; });
        for (var r = 0; r < HAND; r++) g.players.forEach(function (p) { p.hand.push(g.deck.pop()); });
        g.row = [{ k: g.deck.pop(), x: [] }];   // the starter: always ✓
        return g;
    }
    function lastK(row) { return row[row.length - 1].k; }
    function end(g, win, how) { g.over = { win: win, how: how }; }
    function next(g) {
        g.turns++;
        if (g.over) return;
        if (g.turns >= capFor(g.n)) {   // ❓ the cap: fewest cards in hand wins, a tie is shared
            var lo = Math.min.apply(null, g.players.map(function (p) { return p.hand.length; }));
            end(g, g.players.map(function (p, s) { return p.hand.length === lo ? s : -1; }).filter(function (s) { return s >= 0; }), 'cap');
            return;
        }
        g.turn = (g.turn + 1) % g.n;
    }
    /** ▶ seat plays hand[i]; → { ok, fit, k, drew } */
    function play(g, s, i, why) {
        var p = g.players[s]; if (g.over || s !== g.turn || !p || i < 0 || i >= p.hand.length) return { ok: false };
        var k = p.hand.splice(i, 1)[0], lk = lastK(g.row), fit = fits(g.secret, k, lk), drew = null;
        if (fit) g.row.push({ k: k, x: [] });
        else { g.row[g.row.length - 1].x.push(k); if (g.deck.length) { drew = g.deck.pop(); p.hand.push(drew); }
            else if (!p.hand.length) p.hand.push(k); }   // no cards left to draw: the last card comes back, a hand empties only on a ✓ (else a 6–9 seat game could stop)
        g.last = { s: s, act: 'play', k: k, fit: fit, drew: drew !== null, why: why || '' };
        g.hist.push(g.last);
        if (fit && !p.hand.length) end(g, [s], 'empty');
        next(g);
        return { ok: true, fit: fit, k: k, drew: drew };
    }
    /** 💡 seat names rule card j (0–7); → { ok, right } */
    function guess(g, s, j) {
        var p = g.players[s]; if (g.over || s !== g.turn || !p || p.hearts <= 0 || !(j >= 0 && j < g.cards.length) || g.crossed[j]) return { ok: false };
        var right = g.cards[j] === g.secret;
        if (right) end(g, [s], 'guess'); else { p.hearts--; g.crossed[j] = true; }
        g.last = { s: s, act: 'guess', j: j, right: right };
        g.hist.push(g.last);
        next(g);
        return { ok: true, right: right };
    }
    /** ⏱ out of time: the tapped card (hand index), else a random card from the hand; the clock never guesses */
    function timeout(g, s, tapped) {
        var p = g.players[s]; if (g.over || s !== g.turn || !p) return { ok: false };
        var i = tapped >= 0 && tapped < p.hand.length ? tapped : Math.floor(rand(g) * p.hand.length);
        return play(g, s, i, 'time');
    }
    /** what seat s may see: the row, the rule cards and the crossed ones, its own hand, everyone's count and ❤ — no secret */
    function view(g, s) {
        return { row: JSON.parse(JSON.stringify(g.row)), cards: g.cards.slice(), crossed: g.crossed.slice(), hand: g.players[s].hand.slice(), hearts: g.players[s].hearts,
            counts: g.players.map(function (p) { return p.hand.length; }), deck: g.deck.length, turn: g.turn, turns: g.turns, level: g.level };
    }
    /** every (last, card, fit) the row shows: ✓ cards after their last ✓, ✗ cards under theirs */
    function seen(row) {
        var out = [];
        row.forEach(function (r, i) { if (i > 0) out.push([row[i - 1].k, r.k, true]); r.x.forEach(function (k) { out.push([r.k, k, false]); }); });
        return out;
    }
    /** the rule cards (positions) still possible from a view: not crossed and true to every ✓ / ✗ so far (mem: only the newest
        mem of them, as a bot that does not keep the whole row in its head) */
    function possible(v, mem) {
        var obs = seen(v.row); if (mem) obs = obs.slice(-mem);
        return v.cards.map(function (id, j) { return j; }).filter(function (j) { return !v.crossed[j] && obs.every(function (o) { return fits(v.cards[j], o[1], o[0]) === o[2]; }); });
    }
    /* 🤖 the levels (tuned by scripts/house-rules-check.cjs): mem = how many of the newest ✓ / ✗ it keeps in mind (0 = all);
       at = it 💡 guesses when this many rules or fewer are still possible to it, p = the chance it does so on a turn;
       play: 'rand' a random card · 'safe' a card that fits every rule still possible to it, else random · 'info' the same safe card,
       else the card that best splits the rules still possible (the most to learn) */
    var BOT = {
        1: { mem: 1, at: 3, p: 0.4, play: 'rand' },
        2: { mem: 3, at: 1, p: 1, play: 'safe' },
        3: { mem: 0, at: 1, p: 1, play: 'info' }
    };
    /** 🤖 a bot's move from what it sees (view) only: { act: 'play', i } | { act: 'guess', j }; r() = a random number 0–1 */
    function botMove(v, lv, r) {
        var B = BOT[lv] || BOT[1], ps = possible(v, B.mem), lk = lastK(v.row), ids = ps.map(function (j) { return v.cards[j]; });
        function pick(a) { return a[Math.floor(r() * a.length)]; }
        var yes = v.hand.map(function (k) { return ids.filter(function (id) { return fits(id, k, lk); }).length; });
        var safe = v.hand.map(function (k, i) { return i; }).filter(function (i) { return ids.length && yes[i] === ids.length; });
        if (v.hearts > 0 && ps.length && ps.length <= B.at && (B.p >= 1 || r() < B.p)) return { act: 'guess', j: pick(ps) };
        if (B.play === 'rand') return { act: 'play', i: Math.floor(r() * v.hand.length) };
        if (safe.length || B.play === 'safe') return { act: 'play', i: safe.length ? pick(safe) : Math.floor(r() * v.hand.length) };
        var best = [], bs = Infinity, m = ids.length || 1;
        v.hand.forEach(function (k, i) {
            var a = yes[i], b = m - a, sc = (a * a + b * b) / m - a / m * 0.5;   // expected rules left; a little for a likely ✓
            if (sc < bs - 1e-9) { bs = sc; best = [i]; } else if (Math.abs(sc - bs) < 1e-9) best.push(i);
        });
        return { act: 'play', i: pick(best) };
    }
    /** one bot turn on g (the page and the check both use it) */
    function botTurn(g, s) {
        var m = botMove(view(g, s), g.players[s].level, function () { return rand(g); });
        return m.act === 'guess' ? guess(g, s, m.j) : play(g, s, m.i);
    }
    function rule(id) { return BY[id]; }
    return { create: create, play: play, guess: guess, timeout: timeout, view: view, possible: possible, botMove: botMove, botTurn: botTurn, fits: fits, face: face, label: label,
        rule: rule, LIB: LIB, BOT: BOT, COLORS: COLORS, CNAME: CNAME, SHAPES: SHAPES, dot: dot, tag: tag, HAND: HAND, HEARTS: HEARTS, CAP: CAP, capFor: capFor, MIN: MIN, MAX: MAX, rand: rand, seen: seen };
});
