// V101.534 💊 Label Snap — the pure rules (public/snap-rules.js) against docs/features/label-snap.md S3 S4 S4a S6–S12 (no browser).
// V101.537 S4a: the cards on the board take new places every card (seeded, never the order of the round before, Hard pairs move whole).
// Seeded: 2 000 bot games a level, the same every run. node scripts/snap-rules-check.cjs
'use strict';
const path = require('path');
const R = require(path.join(__dirname, '..', 'public', 'snap-rules.js'));
const SC = require(path.join(__dirname, '..', 'public', 'snap-cards.js')), DECK = lv => SC.deck(lv), CARDS = DECK(2);   // S2: 24 / 24 / 32
let fails = 0, n = 0;
function ok(c, m) { n++; if (!c) { fails++; console.error('FAIL ' + m); } }
const LV0 = ['Easy', 'Medium', 'Hard'];
const once = {}; function ok1(c, m) { if (c) { n++; return; } if (once[m]) return; once[m] = 1; ok(false, m); }

// ---- S3 the board ---------------------------------------------------------------------------------------------------------------
[[1, 8], [2, 12], [3, 12]].forEach(([lv, size]) => {
    const g = R.create(DECK(lv), lv, 7, 4), N = lv === 3 ? 32 : 24;
    ok(g.board.length === size && g.board.every(Boolean), 'S3 level ' + lv + ' board has ' + size + ' cards face up');
    ok(g.total === N && g.deck.length === N - size, 'S3 level ' + lv + ' the rest (' + (N - size) + ' of ' + N + ') wait in the deck');
});
ok(R.ROW === 4, 'S3 4 cards a row');
ok(R.create(CARDS, 2, 7, 4).seats.length === 4 && R.create(CARDS, 2, 7, 4).seats.filter(s => s.bot).length === 3, 'S1 4 seats: you + 3 bots');
ok(R.BLUR === 500 && R.ROUND === 10000 && R.LOCK === 2000 && R.GUARD === 300 && R.BACK === 3000 && R.MISS === 1500, 'S6–S10 timings 0.5 s · 10 s · 2 s · 300 ms · 3 s · 1.5 s');

// ---- S6 S7 S8 S9 one round by hand --------------------------------------------------------------------------------------------
{
    const g = R.start(R.create(CARDS, 2, 11, 4), 0), card = g.round.card, wrong = g.board.find(x => x !== card);
    ok(g.phase === 'clue' && g.board.includes(card), 'S4 the round asks for a card that is on the board');
    ok(R.tap(g, 0, card, 499) === 'blur' && g.seats[0].score === 0, 'S6 a tap during the 0.5 s blur does nothing');
    ok(R.tap(g, 0, wrong, 500) === 'wrong' && g.seats[0].score === -1 && g.seats[0].wrongs === 1, 'S8 a wrong tap = −1 (a score can go below 0)');
    ok(g.seats[0].lock === 2500, 'S8 the seat is locked 2 s');
    ok(R.tap(g, 0, card, 2499) === 'lock' && g.seats[0].score === -1, 'S8 taps while locked do nothing');
    g.seats[0].lock = 0;   // S9 on its own: the 300 ms guard (normally hidden behind the 2 s lock)
    ok(R.tap(g, 0, card, 700) === 'guard', 'S9 a second tap inside 300 ms does not count');
    const i = g.board.indexOf(card);
    ok(R.tap(g, 0, card, 900) === 'take', 'S7 the first right tap takes the card');
    ok(g.seats[0].score === 0 && g.seats[0].rights === 1 && g.seats[0].pile[0] === card, 'S7 +1 and the card goes to that seat\'s pile');
    ok(g.phase === 'back' && g.until === 3900, 'S7 the round ends; its back shows for 3 s');
    ok(R.tap(g, 1, card, 950) === 'none', 'S7 a later tap on the same card counts for nobody');
    ok(g.board[i] && g.board[i] !== card && g.deck.length === 24 - 12 - 1, 'S3 the taken card is replaced from the deck');
    ok(g.queue[g.queue.length - 1] === g.board[i], 'S4 the new card joins the round list at the bottom');
    ok(R.next(g, 1200) && g.phase === 'clue' && g.round.t0 === 1200, 'S7 ▸ goes on to the next card sooner');
    const g2 = R.start(R.create(CARDS, 2, 11, 4), 0); R.tap(g2, 0, g2.round.card, 600);
    R.step(g2, 3599); ok(g2.phase === 'back', 'S7 the back stays up until 3 s');
    R.step(g2, 3600); ok(g2.phase === 'clue' && g2.k === 2, 'S7 after 3 s the next card');
}
// ---- S10 time up ------------------------------------------------------------------------------------------------------------------
{
    const g = R.start(R.create(CARDS, 1, 5, 4), 0);
    g.seats.forEach(s => { s.plan = null; });   // bots asleep
    for (let s = 1; s < 4; s++) g.seats[s].bot = false;
    const card = g.round.card, q0 = g.queue.slice();
    const ev = R.step(g, 10499);
    ok(!ev.length && g.phase === 'clue', 'S10 the card is still up just before 10 s after the blur');
    const ev2 = R.step(g, 10500);
    ok(ev2[0] && ev2[0].type === 'miss' && ev2[0].t === 10500, 'S10 nobody right 10 s after the blur → time up');
    ok(g.seats.every(s => s.score === 0), 'S10 nobody scores');
    ok(g.queue[g.queue.length - 1] === card && g.queue[0] === q0[1], 'S10 its clue goes to the bottom of the round list');
    ok(g.board.includes(card), 'S10 the card stays on the board');
    R.step(g, 11999); ok(g.phase === 'miss', 'S10 a 1.5 s pause');
    R.step(g, 12000); ok(g.phase === 'clue' && g.round.card === q0[1], 'S10 then the next card');
}
// ---- S4a the cards move every card (seeded; the same seed = the same orders; Hard moves whole pairs) -----------------------------
function orders(lv, seed) {   // a perfect player: [the board just before the next card, the board when it starts] for every round
    const g = R.start(R.create(DECK(lv), lv, seed, 4), 0), out = [{ pre: null, post: g.board.slice() }];
    for (let s = 1; s < 4; s++) g.seats[s].bot = false;
    for (let guard = 0; guard < 500 && g.phase !== 'over'; guard++) {
        g.seats.forEach(S => { S.plan = null; });
        const t = g.round.sharp; R.tap(g, 0, g.round.card, t);
        const pre = g.board.slice();
        if (!R.next(g, t + 1) || g.phase === 'over') break;
        out.push({ pre, post: g.board.slice(), card: g.round.card, mates: lv === 3 ? g.board.every((id, i) => !id || !g.board.includes(g.by[id].partner) || g.board[i ^ 1] === g.by[id].partner) : true });
    }
    return out;
}
for (let lv = 1; lv <= 3; lv++) {
    let rounds = 0, same = 0, moved = 0, kept = 0, pairs = true, asked = true;
    for (let seed = 1; seed <= 200; seed++) {
        orders(lv, seed * 31 + lv).slice(1).forEach(o => {
            rounds++;
            if (JSON.stringify(o.pre) === JSON.stringify(o.post)) same++;
            o.pre.forEach((id, i) => { if (id && o.post.includes(id)) { kept++; if (o.post[i] !== id) moved++; } });
            if (!o.mates) pairs = false;
            if (!o.post.includes(o.card)) asked = false;
        });
    }
    ok(rounds > 200 * 20 && same === 0, 'S4a ' + LV0[lv - 1] + ': every new card starts with the board in a new order (' + same + ' of ' + rounds + ' kept the old order)');
    ok(moved / kept > 0.6, 'S4a ' + LV0[lv - 1] + ': most cards change place every card (' + (100 * moved / kept).toFixed(0) + ' % moved)');
    ok(asked, 'S4a ' + LV0[lv - 1] + ': the asked card is still on the board after the shuffle (S4)');
    if (lv === 3) ok(pairs, 'S4a Hard: look-alike pairs move whole, still side by side (S4)');
    ok(JSON.stringify(orders(lv, 42)) === JSON.stringify(orders(lv, 42)), 'S4a ' + LV0[lv - 1] + ': the same seed gives the same order every card (one shared seed = one order for everyone)');
    ok(JSON.stringify(orders(lv, 42)) !== JSON.stringify(orders(lv, 43)), 'S4a ' + LV0[lv - 1] + ': another seed gives other orders');
}
{   // the shuffle has its own random stream: the board order of round 2 differs, the bots' times of a seed stay as before the shuffle
    const g = R.start(R.create(CARDS, 2, 9, 4), 0), first = g.seats.slice(1).map(s => s.plan.at);
    const h = R.create(CARDS, 2, 9, 4); R.start(h, 0);
    ok(JSON.stringify(first) === JSON.stringify(h.seats.slice(1).map(s => s.plan.at)), 'S4a + S12: seeded bot times are the same for the same seed');
}
// ---- S11 places --------------------------------------------------------------------------------------------------------------
{
    const g = R.create(CARDS, 1, 1, 4);
    [[5, 1], [5, 0], [3, 2], [5, 0]].forEach(([sc, w], s) => { g.seats[s].score = sc; g.seats[s].wrongs = w; });
    const p = R.places(g);
    ok(p.join() === '3,1,4,1', 'S11 places by points, tie → fewer wrong taps, still tied → the same place (got ' + p + ')');
}

// ---- whole games: bots only, and a perfect player -----------------------------------------------------------------------------
function play(lv, seed, me) {   // me(g, t) → tap at the round's sharp moment or not
    const g = R.start(R.create(DECK(lv), lv, seed, 4), 0), rec = { firsts: [], hardOk: true, onBoard: true, size: true };
    let round = 0, seen = 0;
    // step one due moment at a time (the next 🤖 try, the time-up or the end of a back), so each round is seen from its start
    const due = () => g.phase === 'clue' ? Math.min(g.round.end, ...g.seats.filter(s => s.plan).map(s => s.plan.at)) : g.until;
    for (let guard = 0; guard < 5000 && g.phase !== 'over'; guard++) {
        if (g.phase === 'clue' && g.k !== round) {
            round = g.k;
            const R0 = g.round, i = g.board.indexOf(R0.card);
            if (i < 0) rec.onBoard = false;
            if (lv !== 3 && g.deck.length && g.board.filter(Boolean).length !== R.BOARD[lv - 1]) rec.size = false;
            if (lv === 3) {
                const c = g.by[R0.card], gone = g.seats.some(s => s.pile.includes(c.partner));
                if (!gone && g.board[R.mate(g, i)] !== c.partner) rec.hardOk = false;
            }
            if (me && me(g)) R.tap(g, 0, R0.card, R0.sharp);
        }
        const k = g.k, sharp = g.round && g.round.sharp, ev = R.step(g, due());
        const b = ev.find(e => e.type === 'bot');
        // the first 🤖 try of a round from a fresh plan (not a retry after a lock carried over from the round before)
        if (b && seen !== k && b.res !== 'lock' && b.res !== 'guard') { seen = k; rec.firsts.push({ dt: b.t - sharp, res: b.res }); }
        else if (b) seen = k;
    }
    rec.g = g;
    return rec;
}
const LV = LV0;
for (let lv = 1; lv <= 3; lv++) {
    const T = R.BOT_T[lv - 1], P = R.BOT_WRONG[lv - 1];
    let firsts = 0, wrongs = 0, lo = 1e9, hi = 0;
    for (let seed = 1; seed <= 2000; seed++) {
        const r = play(lv, seed * 7919 + lv, null), g = r.g, N = DECK(lv).length;
        ok1(g.phase === 'over', 'S11 ' + LV[lv - 1] + ': every game ends');
        ok1(g.taken === N && g.seats.reduce((a, s) => a + s.pile.length, 0) === N, 'S11 ' + LV[lv - 1] + ': the end comes when all ' + N + ' cards of the level are taken');
        ok1(new Set([].concat(...g.seats.map(s => s.pile))).size === N && [].concat(...g.seats.map(s => s.pile)).every(id => !SC.get(id).pending), 'S7 ' + LV[lv - 1] + ': each card is taken once, never a pending card');
        ok1(r.onBoard, 'S4 ' + LV[lv - 1] + ': every round asks for a card on the board');
        ok1(r.size, 'S3 ' + LV[lv - 1] + ': the board stays full while the deck has cards');
        if (lv === 3) ok1(r.hardOk, 'S4 Hard: the asked card\'s look-alike partner is next to it while the partner is still in play');
        r.firsts.forEach(f => { firsts++; if (f.res === 'wrong') wrongs++; lo = Math.min(lo, f.dt); hi = Math.max(hi, f.dt); });
        ok1(g.seats.every(s => s.score === s.rights - s.wrongs), 'S7 S8 ' + LV[lv - 1] + ': points = rights − wrongs');
    }
    ok(lo >= T[0] && hi <= T[1], 'S12 ' + LV[lv - 1] + ' bot reaction after the blur ' + T[0] / 1000 + '–' + T[1] / 1000 + ' s (seen ' + (lo / 1000).toFixed(2) + '–' + (hi / 1000).toFixed(2) + ')');
    ok(lo < T[0] + 150 && hi > T[1] - 150, 'S12 ' + LV[lv - 1] + ' bots use the whole range');
    const rate = wrongs / firsts;
    ok(Math.abs(rate - P) < 0.015, 'S12 ' + LV[lv - 1] + ' bot wrong-tap chance ' + P * 100 + ' % (seen ' + (rate * 100).toFixed(1) + ' % of ' + firsts + ')');
}
// S4a: the 🤖 pick by the card's id, not its place — with the shuffle, bots-only games still end with every card taken by a bot, and
// every 🤖 'take' is the asked card
for (let lv = 1; lv <= 3; lv++) {
    let allTaken = true, rightId = true, botRights = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const g = R.start(R.create(DECK(lv), lv, seed * 13 + lv, 4), 0), N = DECK(lv).length;
        for (let guard = 0; guard < 5000 && g.phase !== 'over'; guard++) {
            const due = g.phase === 'clue' ? Math.min(g.round.end, ...g.seats.filter(s => s.plan).map(s => s.plan.at)) : g.until;
            const card = g.round && g.round.card;
            R.step(g, due).forEach(e => { if (e.type === 'bot' && e.res === 'take') { botRights++; if (e.id !== card) rightId = false; } });
        }
        if (g.taken !== N || g.seats.slice(1).reduce((a, s) => a + s.rights, 0) !== N) allTaken = false;
    }
    ok(allTaken && botRights === 200 * DECK(lv).length, 'S4a ' + LV0[lv - 1] + ': with the shuffle the bots still take every card (bots-only, 200 games)');
    ok(rightId, 'S4a ' + LV0[lv - 1] + ': every 🤖 take is the asked card (picked by id, not by place)');
}
// a player who always taps the right card at the sharp moment takes them all (bots are never faster than 1.6 s)
for (let lv = 1; lv <= 3; lv++) {
    const g = play(lv, 99, () => true).g;
    const N = lv === 3 ? 32 : 24;
    ok(g.seats[0].score === N && R.places(g)[0] === 1, 'S7 ' + LV[lv - 1] + ': the fastest right taps win all ' + N + ' cards');
}
// seeded: the same seed plays the same game
ok(JSON.stringify(play(2, 42).g.takers) === JSON.stringify(play(2, 42).g.takers), 'S12 seeded random: the same seed repeats the same game');
ok(JSON.stringify(play(2, 42).g.takers) !== JSON.stringify(play(2, 43).g.takers), 'S12 a new seed deals a new game');

// ---- S3b the board stays full · S19 English rounds (V101.594) ------------------------------------------------------------------
for (let lv = 1; lv <= 3; lv++) {
    const size = [8, 12, 12][lv - 1];
    let enR = 0, allR = 0, enNoText = 0, optR = 0, optBad = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const g = R.start(R.create(DECK(lv), lv, seed, 4), 0); g.seats.forEach(x => { x.plan = null; });
        let t = 0, guard = 0;
        while (g.phase !== 'over' && guard++ < 500) {
            ok1(g.board.filter(Boolean).length === size, 'S3b ' + LV0[lv - 1] + ': ' + size + ' cards on the board to the last card');
            ok1(!g.decoy[g.round.card] || g.board.filter(x => x === g.round.card).length === 1, 'S3b ' + LV0[lv - 1] + ': each card sits once on the board');
            ok1(new Set(g.board.filter(Boolean)).size === g.board.filter(Boolean).length, 'S3b ' + LV0[lv - 1] + ': no card twice on the board');
            ok1(g.gone.indexOf(g.round.card) < 0, 'S3b ' + LV0[lv - 1] + ': a decoy (a taken card) is never asked');
            if (lv === 3) ok1(g.board.every((id, i) => !id || !g.board.includes(g.by[id].partner) || g.board[i ^ 1] === g.by[id].partner), 'S3b + S4 Hard: decoys keep look-alikes side by side');
            allR++; if (g.round.en) { enR++; if (!g.by[g.round.card].clueEn) enNoText++; if (g.round.enOpt) optR++; } else if (g.round.enOpt) optBad++;
            const d = g.board.findIndex(x => x && g.gone.indexOf(x) >= 0);
            if (d >= 0) { const sc = g.seats[0].score; t = Math.max(t + 600, g.round.sharp, g.seats[0].lock, g.seats[0].tap + R.GUARD); ok1(R.tap(g, 0, g.board[d], t) === 'wrong' && g.seats[0].score === sc - 1, 'S3b ' + LV0[lv - 1] + ': tapping a decoy is a wrong tap (−1)'); }
            t = Math.max(t + 600, g.round.sharp, g.seats[0].lock, g.seats[0].tap + R.GUARD); R.tap(g, 0, g.round.card, t); t += R.BACK + 100; R.step(g, t);
        }
        ok1(g.phase === 'over' && g.taken === g.total, 'S3b ' + LV0[lv - 1] + ': every card is still taken once');
    }
    ok(enNoText === 0, 'S19 ' + LV0[lv - 1] + ': an English round only for a card with an English line');
    ok(optBad === 0, 'S19b ' + LV0[lv - 1] + ': English card names only on an English round');
    ok(optR / enR > 0.4 && optR / enR < 0.6, 'S19b ' + LV0[lv - 1] + ': about half the English rounds show English card names (' + (optR / enR * 100).toFixed(1) + ' %)');
    const share = enR / allR;
    ok(lv === 3 ? share > 0.12 && share < 0.25 : share > 0.2 && share < 0.3, 'S19 ' + LV0[lv - 1] + ': about ' + Math.round(R.EN_SHARE * 100) + ' % English rounds (' + (share * 100).toFixed(1) + ' %)');
}
ok(SC.list.every(c => c.en && c.en.length <= 28), 'S19b every card has an English name (short enough for a card)');
ok(R.EN_OPT === 0.5 && R.EN_SHARE === 0.25 && SC.EN_CHECKED === false, 'S19 EN_SHARE 0.25 and the English lines are marked not yet checked');
ok(SC.list.filter(c => c.clueEn).length === 24 && SC.list.filter(c => c.clueEn).every(c => !c.special), 'S19 English lines for the 24 basic cards only');

console.log((fails ? 'FAILED ' + fails : 'ALL PASS') + ' · ' + n + ' checks');
process.exit(fails ? 1 : 0);
