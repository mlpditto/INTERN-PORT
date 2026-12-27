// 🎪 Party Night with friends — the referee for game 'party' in the roomAct callable (V101.509, owner approved 2026-12-09,
// docs/features/party-room.md R1–R13). The rules are party-rules.js — the same file the 🤖 practice runs on the page, copied next to
// this one (scripts/room-party-check.cjs checks the two match).
// R1 2–9 people (owner 2026-12-26); 🤖 🥄🥄 fill the table to 3 seats, the host may ask for up to 9 seats in all (`seats`); the 10th person is refused.
// R3 every phase has a server deadline (title card 5 s · 🎈 25 s · 🐑 3 × 11 s with a 2.5 s look at each opened pick · ⏱ 20 s ·
//    🎯 25 s · round result 5 s); anyone may `claim` after it, the server checks now >= deadline. 🎈 and ⏱ close at once when every
//    seat is done. R11: no tap-to-skip in a room.
// R4 what nobody may read sits in rooms/{id}/secret/party (the whole night as one JSON string: the pop point, the picks and numbers
//    of the pick in progress, the dice). The room shows each seat's ⏳ / ✋ / ✅ (`st`), the opened 🐑 picks, the points and every
//    finished round. rooms/{id}/hand/{login} holds my own size / pick / number / Go.
// R5 one call per 🎈 Pump; pumps after a 💥, a ✋ or the deadline are refused or ignored, in order (a transaction each).
// R6 ⏱ the phone sends its own Go → Stop time; the server stamps both calls; more than 0.5 s apart → the server's time is used.
// R9 a seat that never moved in a mini-game is placed last with 0 points (never a random answer): 🐑 an empty pick joins no gate,
//    🎯 no number is left out of the average.
// R10 🏳 resign: the seat becomes a 🤖 🥄🥄 and the night goes on; the last person leaving ends it. The host closes a waiting room.
// Bots decide inside the same call, on PartyRules.view (what that seat may see) only. Takes its I/O as `deps`.
const P = require('./party-rules.js');
const SEATS = 9, MIN_PEOPLE = 2, MIN_SEATS = 3, BOT_LEVEL = 2, GAP = 0.5;
const MS = { card: 5000, result: 5000, reveal: 2500, b: P.INFO.b.sec * 1000, g: P.INFO.g.sec * 1000, t: P.INFO.t.sec * 1000, p: P.INFO.p.sec * 1000 };
function code(rand) { let s = ''; for (let i = 0; i < 4; i++) s += Math.floor(rand() * 10); return s; }
const clone = (x) => JSON.parse(JSON.stringify(x));
const fill = (G, v) => G.players.map(() => v);

/** what the night waits on; the clock restarts when this changes */
function waitKey(G) { const R = P.cur(G); return G.phase === 'end' ? 'end' : G.phase + ':' + G.r + ':' + ((R && R.k) || 0); }
function msFor(G) { return G.phase === 'play' ? MS[P.cur(G).game] : MS[G.phase] || MS.card; }

/** 🐑 the pick opens: a seat with no pick joins no gate and gets 🌿 0 (R9, never a random gate) */
function openPick(G) {
    const R = P.cur(G), who = R.now.map((x, s) => (x >= 0 ? s : -1)).filter((s) => s >= 0), l = fill(G, 0);
    if (who.length) { const lv = P.leaves(who.map((s) => R.now[s])); who.forEach((s, i) => { l[s] = lv[i]; }); }
    R.picks.push(R.now.slice()); R.got.push(l); R.leaf = R.leaf.map((x, s) => x + l[s]);
    R.now = fill(G, -1); R.k++;
}
/** every 🤖 that has not moved in this phase moves now, on its own view (all decide first, then act) */
function bots(G) {
    if (G.phase !== 'play') return;
    const R = P.cur(G), r = () => P.rand(G);
    const todo = G.players.map((p, s) => s).filter((s) => G.players[s].bot && (R.game === 'b' ? !R.popped[s] && !R.stop[s] : R.game === 'g' ? R.now[s] < 0 : R.game === 't' ? !R.stop[s] : R.num[s] == null));
    const plan = todo.map((s) => { const v = P.view(G, s), lv = G.players[s].level; return R.game === 'b' ? P.botTarget(v, lv, r) : R.game === 'g' ? P.botGate(v, lv, r) : R.game === 't' ? P.botTime(v, lv, r) : P.botPoint(v, lv, r); });
    todo.forEach((s, i) => {
        const x = plan[i]; G.mv[s] = true;
        if (R.game === 'b') { while (!R.popped[s] && R.size[s] < x) P.pump(G, s); if (!R.popped[s]) P.stop(G, s); }
        if (R.game === 'g') P.pick(G, s, x);
        if (R.game === 't') { if (!R.go[s]) P.go(G, s); P.clock(G, s, x); }
        if (R.game === 'p') P.point(G, s, x);
    });
}
/** 🎈 / ⏱: everyone is done → no need to wait for the clock */
function allDone(G) {
    const R = P.cur(G);
    if (R.game === 'b') return R.size.every((x, s) => R.popped[s] || R.stop[s]);
    if (R.game === 't') return R.stop.every(Boolean);
    return false;
}
/** the round ends (as PartyRules.finish, but R9: a seat that never moved is last with 0 points and gives no random answer) */
function settle(G) {
    const R = P.cur(G), idle = G.mv.map((m) => !m);
    if (R.game === 'b') R.stop = R.stop.map((x, s) => x || !R.popped[s]);
    if (R.game === 'g') while (R.k < P.INFO.g.picks) openPick(G);
    if (R.game === 'p') {
        R.out = idle.slice();
        const nums = R.num.filter((x, s) => !idle[s] && x != null), sum = nums.reduce((a, b) => a + b, 0);
        R.avg = nums.length ? Math.round(sum / nums.length * 100) / 100 : 0; R.target = nums.length ? P.target(nums) : 0;
    }
    R.val = P.values(R).map((v, s) => (idle[s] ? null : v)); R.place = P.places(R.val);
    R.gain = R.place.map((p, s) => (idle[s] ? 0 : P.points(p, R.round)));
    R.idle = idle; R.done = true;
    G.pts = G.pts.map((x, s) => x + R.gain[s]);
    G.r++;
    if (G.r >= P.ROUNDS) G.over = { win: P.leaders(G.pts) };
    G.phase = 'result';
}
/** the deadline passed: the server moves everyone on */
function step(G) {
    if (G.phase === 'card') { G.phase = 'play'; G.mv = fill(G, false); G.goAt = fill(G, 0); bots(G); if (allDone(G)) settle(G); return; }
    if (G.phase === 'play') {
        if (P.cur(G).game === 'g') { openPick(G); if (P.cur(G).k < P.INFO.g.picks) { G.phase = 'reveal'; return; } }
        settle(G); return;
    }
    if (G.phase === 'reveal') { G.phase = 'play'; bots(G); return; }
    if (G.phase === 'result') { if (G.over) { G.phase = 'end'; return; } P.next(G); G.phase = 'card'; }
}

/** a finished round as the room shows it (🐑 picks as objects: Firestore takes no array inside an array) */
function pubRound(R) {
    const o = { game: R.game, round: R.round, val: R.val, place: R.place, gain: R.gain, idle: R.idle || R.place.map(() => false) };
    if (R.game === 'b') Object.assign(o, { pop: R.pop, size: R.size, popped: R.popped, stop: R.stop });
    if (R.game === 'g') Object.assign(o, { opens: R.picks.map((x, i) => ({ g: x, l: R.got[i] })), leaf: R.leaf, k: R.k });
    if (R.game === 't') Object.assign(o, { go: R.go, time: R.time, stop: R.stop });
    if (R.game === 'p') Object.assign(o, { num: R.num, out: R.out, avg: R.avg, target: R.target });
    return clone(o);
}
/** what everyone sees: who has moved (⏳ 0 · ✋ 1 · ✅ 2), never what (R4) */
function split(G) {
    const R = P.cur(G), live = R && !R.done ? R : null;
    const st = G.players.map((p, s) => {
        if (!live || G.phase !== 'play' && G.phase !== 'reveal') return 0;
        if (live.game === 'b') return live.popped[s] || live.stop[s] ? 2 : live.size[s] > 0 ? 1 : 0;
        if (live.game === 'g') return live.now[s] >= 0 ? 2 : 0;
        if (live.game === 't') return live.stop[s] ? 2 : live.go[s] ? 1 : 0;
        return live.num[s] != null ? 2 : 0;
    });
    const pub = { n: G.n, r: G.r, round: Math.min(P.ROUNDS, G.r + (G.phase === 'result' || G.phase === 'end' ? 0 : 1)), rounds: P.ROUNDS, phase: G.phase,
        game: live ? live.game : null, played: G.order.slice(0, Math.min(P.ROUNDS, G.r + (live ? 1 : 0))), pts: G.pts.slice(),
        players: G.players.map((p) => ({ name: p.name, bot: !!p.bot, level: p.level })), st,
        k: live && live.game === 'g' ? live.k : 0, opens: live && live.game === 'g' ? live.picks.map((x, i) => ({ g: x.slice(), l: live.got[i].slice() })) : [],
        leaf: live && live.game === 'g' ? live.leaf.slice() : [],
        hist: G.rounds.filter((x) => x.done).map(pubRound), over: G.over ? { win: G.over.win.slice() } : null };
    return { pub, secret: { s: JSON.stringify(G) } };
}
/** what one seat may see beyond the room: its own move this round */
function handOf(G, s) {
    const R = P.cur(G), live = R && !R.done ? R : null, h = { seat: s, r: G.r, phase: G.phase, game: live ? live.game : null };
    if (!live) return h;
    if (live.game === 'b') Object.assign(h, { size: live.size[s], popped: live.popped[s], stop: live.stop[s] });
    if (live.game === 'g') Object.assign(h, { k: live.k, mine: live.now[s] });
    if (live.game === 't') Object.assign(h, { go: live.go[s], stop: live.stop[s], time: live.time[s] });
    if (live.game === 'p') Object.assign(h, { mine: live.num[s] });
    return h;
}

async function handle(request, deps, me) {
    const { db, HttpsError } = deps;
    const authUid = request.auth.uid, d = request.data || {}, now = deps.now;
    const fail = (c, msg) => { throw new HttpsError('failed-precondition', msg, { code: c }); };
    const bad = (msg) => { throw new HttpsError('invalid-argument', msg); };
    const rooms = db.collection('rooms');

    if (d.action === 'create') {
        const p = await me();
        const open = await rooms.where('creatorAuth', '==', authUid).where('status', '==', 'lobby').limit(6).get();
        const mine = open.docs.filter((x) => x.data().game === 'party')[0];
        if (mine) return { roomId: mine.id, code: mine.data().code, name: p.name, existing: true, now };
        let c = null;
        for (let i = 0; i < 12 && !c; i++) { const t = code(deps.rand); if ((await rooms.where('code', '==', t).where('status', '==', 'lobby').limit(1).get()).empty) c = t; }
        if (!c) fail('code', 'Try again');
        const ref = rooms.doc();
        await ref.set({ game: 'party', code: c, status: 'lobby', live: true, creatorAuth: authUid, authUids: [authUid], players: { [authUid]: p }, order: [authUid],
            g: null, wait: null, result: null, createdAt: now, updatedAt: now, turnDeadline: null });
        return { roomId: ref.id, code: c, name: p.name, now };
    }
    if (d.action === 'join') {
        const c = String(d.code || '').replace(/\D/g, '');
        if (c.length !== 4) bad('code');
        const p = await me();
        const q = await rooms.where('code', '==', c).where('status', '==', 'lobby').limit(6).get();
        const doc = q.docs.filter((x) => x.data().game === 'party')[0];
        if (!doc) fail('no-room', 'No open room with that code');
        return db.runTransaction(async (tx) => {
            const g = (await tx.get(doc.ref)).data();
            if (g.status !== 'lobby') fail('started', 'Already started');
            if ((g.kicked || []).includes(authUid)) fail('kicked', 'The host removed you from this room');   // 👥 room-act.js kick
            if (g.authUids.includes(authUid)) return { roomId: doc.id, already: true, now };
            if (g.order.length >= SEATS) fail('full', 'The room is full');
            tx.update(doc.ref, { authUids: g.authUids.concat([authUid]), order: g.order.concat([authUid]), players: Object.assign({}, g.players, { [authUid]: p }), updatedAt: now });
            return { roomId: doc.id, now };
        });
    }

    const id = String(d.roomId || '');
    if (!/^[A-Za-z0-9]{6,40}$/.test(id)) bad('roomId');
    const ref = rooms.doc(id), sref = ref.collection('secret').doc('party'), href = (u) => ref.collection('hand').doc(u);
    return db.runTransaction(async (tx) => {
        const gs = await tx.get(ref);
        if (!gs.exists) fail('no-room', 'No such room');
        const room = gs.data();
        if (room.game !== 'party') bad('game');
        if (!room.authUids.includes(authUid)) throw new HttpsError('permission-denied', 'Not your room');

        if (d.action === 'cancel') {
            if (room.status !== 'lobby' || room.creatorAuth !== authUid) fail('not-yours', 'Only the host closes a waiting room');
            tx.update(ref, { status: 'done', result: { rank: [], reason: 'cancelled' }, updatedAt: now });
            return { ok: true, now };
        }
        /** write the new state: the room, the secret, every person's hand, the clock, the end */
        function save(G, order, extra, out) {
            const k = waitKey(G), s = split(G), up = Object.assign({ g: s.pub, wait: k, updatedAt: now }, extra || {});
            up.turnDeadline = k === 'end' ? null : k === room.wait && room.turnDeadline ? room.turnDeadline : now + msFor(G);
            if (G.phase === 'end') {
                const rank = G.players.map((p, x) => x).sort((a, b) => G.pts[b] - G.pts[a] || a - b);
                Object.assign(up, { status: 'done', turnDeadline: null, result: { rank: rank.map((x) => order[x]), win: G.over.win.map((x) => order[x]), pts: G.pts.slice(), reason: 'score' } });
            }
            tx.set(sref, s.secret);
            order.forEach((u, seat) => { if (!/^bot\d+$/.test(u)) tx.set(href(u), handOf(G, seat)); });
            tx.update(ref, up);
            return Object.assign({ ok: true, done: G.phase === 'end', now }, out || {});
        }
        if (d.action === 'start') {   // R1: 2–6 people; 🤖 fill to `seats` (3–6, at least the people, default the fewest that play)
            if (room.status !== 'lobby') fail('started', 'Already started');
            if (room.creatorAuth !== authUid) fail('not-host', 'Only the host starts');
            if (room.order.length < MIN_PEOPLE) fail('few', 'Wait for ' + MIN_PEOPLE + ' players');
            const seats = d.seats == null ? Math.max(MIN_SEATS, room.order.length) : d.seats;
            if (!Number.isInteger(seats) || seats < MIN_SEATS || seats > SEATS || seats < room.order.length) fail('bad-seats', '3–9 seats');
            const order = room.order.slice(), players = Object.assign({}, room.players);
            for (let i = 1; order.length < seats; i++) { order.push('bot' + i); players['bot' + i] = { name: '🤖' + i, pic: '', bot: true }; }
            const G = P.create(order.map((u) => ({ id: u, name: players[u].name, bot: !!players[u].bot, level: BOT_LEVEL })), Math.floor(deps.rand() * 2147483646) + 1);
            G.phase = 'card'; G.mv = fill(G, false); G.goAt = fill(G, 0);
            room.wait = null;
            return save(G, order, { status: 'playing', order, players });
        }
        if (room.status !== 'playing') fail('not-playing', 'The game is not on');
        const hs = await tx.get(sref);
        if (!hs.exists) fail('no-deal', 'The room has no game');
        const order = room.order, seat = order.indexOf(authUid), G = JSON.parse(hs.data().s);

        if (d.action === 'claim') {   // R3: only after the deadline, the server decides
            if (!room.turnDeadline || now < room.turnDeadline) fail('early', 'They still have time');
            step(G);
            return save(G, order);
        }
        if (d.action === 'resign') {   // R10 🏳 my seat turns into a 🤖 and the night goes on; nobody left → it ends
            const players = Object.assign({}, room.players, { [authUid]: Object.assign({}, room.players[authUid], { left: true }) });
            G.players[seat].bot = true; G.players[seat].level = BOT_LEVEL;
            if (!G.players.some((p) => !p.bot)) {
                tx.update(ref, { status: 'done', turnDeadline: null, players, updatedAt: now, result: { rank: [], reason: 'left' } });
                return { ok: true, done: true, now };
            }
            bots(G); if (G.phase === 'play' && allDone(G)) settle(G);
            return save(G, order, { players });
        }
        // my moves: only while the mini-game is on and before its deadline (R3)
        const moves = { pump: 'b', stop: 'b', pick: 'g', point: 'p', go: 't', clock: 't' };
        if (!moves[d.action]) bad('action');
        if (G.players[seat].bot) fail('left', 'You left this game');
        const R = P.cur(G);
        if (G.phase !== 'play' || !R || R.done || R.game !== moves[d.action]) fail('not-now', 'Not now');
        if (now >= room.turnDeadline) fail('late', 'Out of time');
        let out = {};
        if (d.action === 'pump') {   // R5: one pump a call; after a 💥 / ✋ it does nothing and says where I am
            const x = P.pump(G, seat); if (x.ok) G.mv[seat] = true;
            out = { size: R.size[seat], popped: R.popped[seat], stop: R.stop[seat] };
            if (!x.ok) return Object.assign({ ok: false, now }, out);
        }
        if (d.action === 'stop') { const x = P.stop(G, seat); if (!x.ok) return { ok: false, size: R.size[seat], popped: R.popped[seat], now }; G.mv[seat] = true; out = { size: R.size[seat] }; }
        if (d.action === 'pick') { if (!Number.isInteger(d.gate) || !P.pick(G, seat, d.gate).ok) fail('bad-move', 'Gate 0–2'); G.mv[seat] = true; }
        if (d.action === 'point') { if (!Number.isInteger(d.n) || !P.point(G, seat, d.n).ok) fail('bad-move', '0–100'); G.mv[seat] = true; }
        if (d.action === 'go') { if (!P.go(G, seat).ok) return { ok: false, now }; G.goAt[seat] = now; G.mv[seat] = true; }
        if (d.action === 'clock') {   // R6: the phone's time unless it is more than 0.5 s off the server's two stamps
            const sec = d.sec;
            if (typeof sec !== 'number' || !isFinite(sec) || sec < 0) fail('bad-move', 'A time');
            if (!R.go[seat] || R.stop[seat]) return { ok: false, now };
            const srv = Math.round((now - G.goAt[seat]) / 10) / 100, use = Math.abs(sec - srv) > GAP ? srv : sec;
            P.clock(G, seat, use); out = { time: R.time[seat], server: use !== sec };
        }
        if (allDone(G)) settle(G);
        return save(G, order, null, out);
    });
}

module.exports = { handle, split, handOf, waitKey, settle, step, bots, openPick, MS, SEATS, MIN_PEOPLE, MIN_SEATS, GAP };
