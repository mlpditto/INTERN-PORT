// 💰 Sealed Bid with friends — the referee for game 'sealed' in the roomAct callable (owner 2026-11-30 "ห้องเล่นกับเพื่อน", step 3 of
// docs/NEXT-GAMES-PLAN.md; live rooms only, ⏱ 20 s a round as in practice). The rules are sealed-rules.js — the same file the 🤖
// practice runs on the page, copied next to this one (scripts/room-sealed-check.cjs checks the two match).
// 2–6 friends; 🤖 fill the table up to 3 (the rules need 3 seats). Bot level 🥄🥄.
// What nobody may read sits in rooms/{id}/secret/deal: the bids of the round in progress, the prizes still to come, the bots'
// moods and the dice. The room shows the prize and the next one, everyone's 💰 and ⭐, WHO has sealed (never how much), and after a
// round every bid. rooms/{id}/hand/{login} holds my seat and my own sealed bid this round.
// Bots bid inside the same call, on what everyone can see. Time out (anyone may `claim` after the deadline): every person who has
// not sealed bids 0; at the reveal the game goes on after 30 s if the host does not tap. 🏳 leaving turns that seat into a 🤖.
// Takes its I/O as `deps`.
const R = require('./sealed-rules.js');
const SEATS = 9, MIN_PEOPLE = 2, MIN_SEATS = 3, BID_MS = 20 * 1000, SHOW_MS = 30 * 1000, BOT_LEVEL = 2;   // owner 2026-12-26: up to 9
function code(rand) { let s = ''; for (let i = 0; i < 4; i++) s += Math.floor(rand() * 10); return s; }
const clone = (x) => JSON.parse(JSON.stringify(x));

/** what the game waits on; the clock restarts when this changes */
function waitKey(G) { return G.phase === 'bid' ? 'bid:' + G.round : G.phase === 'show' ? 'show:' + G.round : 'end'; }
/** every 🤖 that has not bid yet seals now (on what everyone can see; it never sees a bid) */
function advance(G) {
    if (G.phase !== 'bid') return;
    const todo = G.players.map((p, s) => s).filter((s) => G.players[s].bot && G.bids[s] === null);
    const v = todo.map((s) => R.botBid(G, s));   // all decide first, then seal: one bot's bid cannot reach another's choice
    todo.forEach((s, i) => { if (G.phase === 'bid') R.bid(G, s, v[i]); });
}
/** split the full game into what everyone sees and what nobody reads */
function split(G) {
    const pub = { n: G.n, rounds: G.order.length, round: G.round, pot: G.pot, phase: G.phase, chips0: G.chips0, bonusStars: G.bonusStars,
        prize: G.order[G.round - 1], next: G.round < G.order.length ? G.order[G.round] : 0,
        players: G.players.map((p) => ({ id: p.id, name: p.name, bot: !!p.bot, level: p.level || 1, chips: p.chips, stars: p.stars, bonus: p.bonus || 0 })),
        sealed: G.bids.map((b) => b !== null), hist: clone(G.hist), res: G.res ? clone(G.res) : null, final: G.final ? G.final.slice() : null };
    return { pub, secret: { rs: G.rs, order: G.order.slice(), bids: G.bids.slice(), mood: G.players.map((p) => p.mood) } };
}
/** the full game again, from the room and the secret */
function join(pub, secret) {
    const G = clone(pub);
    delete G.rounds; delete G.prize; delete G.next; delete G.sealed;
    G.rs = secret.rs; G.order = secret.order.slice(); G.bids = secret.bids.slice();
    G.players.forEach((p, s) => { p.mood = secret.mood[s]; });
    if (G.final == null) delete G.final;
    return G;
}
/** what one seat may see beyond the room: its own bid this round */
function handOf(G, s) { return { seat: s, round: G.round, bid: G.phase === 'bid' ? G.bids[s] : null }; }

async function handle(request, deps, me) {
    const { db, HttpsError } = deps;
    const authUid = request.auth.uid, d = request.data || {}, now = deps.now;
    const fail = (c, msg) => { throw new HttpsError('failed-precondition', msg, { code: c }); };
    const bad = (msg) => { throw new HttpsError('invalid-argument', msg); };
    const rooms = db.collection('rooms');

    if (d.action === 'create') {
        const p = await me();
        const open = await rooms.where('creatorAuth', '==', authUid).where('status', '==', 'lobby').limit(6).get();
        const mine = open.docs.filter((x) => x.data().game === 'sealed')[0];
        if (mine) return { roomId: mine.id, code: mine.data().code, name: p.name, existing: true };
        let c = null;
        for (let i = 0; i < 12 && !c; i++) { const t = code(deps.rand); if ((await rooms.where('code', '==', t).where('status', '==', 'lobby').limit(1).get()).empty) c = t; }
        if (!c) fail('code', 'Try again');
        const ref = rooms.doc();
        await ref.set({ game: 'sealed', code: c, status: 'lobby', live: true, creatorAuth: authUid, authUids: [authUid], players: { [authUid]: p }, order: [authUid],
            g: null, wait: null, result: null, createdAt: now, updatedAt: now, turnDeadline: null });
        return { roomId: ref.id, code: c, name: p.name };
    }
    if (d.action === 'join') {
        const c = String(d.code || '').replace(/\D/g, '');
        if (c.length !== 4) bad('code');
        const p = await me();
        const q = await rooms.where('code', '==', c).where('status', '==', 'lobby').limit(6).get();
        const doc = q.docs.filter((x) => x.data().game === 'sealed')[0];
        if (!doc) fail('no-room', 'No open room with that code');
        return db.runTransaction(async (tx) => {
            const g = (await tx.get(doc.ref)).data();
            if (g.status !== 'lobby') fail('started', 'Already started');
            if ((g.kicked || []).includes(authUid)) fail('kicked', 'The host removed you from this room');   // 👥 room-act.js kick
            if (g.authUids.includes(authUid)) return { roomId: doc.id, already: true };
            if (g.order.length >= SEATS) fail('full', 'The room is full');
            tx.update(doc.ref, { authUids: g.authUids.concat([authUid]), order: g.order.concat([authUid]), players: Object.assign({}, g.players, { [authUid]: p }), updatedAt: now });
            return { roomId: doc.id };
        });
    }

    const id = String(d.roomId || '');
    if (!/^[A-Za-z0-9]{6,40}$/.test(id)) bad('roomId');
    const ref = rooms.doc(id), sref = ref.collection('secret').doc('deal'), href = (u) => ref.collection('hand').doc(u);
    return db.runTransaction(async (tx) => {
        const gs = await tx.get(ref);
        if (!gs.exists) fail('no-room', 'No such room');
        const room = gs.data();
        if (room.game !== 'sealed') bad('game');
        if (!room.authUids.includes(authUid)) throw new HttpsError('permission-denied', 'Not your room');

        if (d.action === 'cancel') {
            if (room.status !== 'lobby' || room.creatorAuth !== authUid) fail('not-yours', 'Only the host closes a waiting room');
            tx.update(ref, { status: 'done', result: { rank: [], reason: 'cancelled' }, updatedAt: now });
            return { ok: true };
        }
        /** write the new state: the room, the secret, every person's hand, the clock, the end */
        function save(G, order, extra) {
            const k = waitKey(G), s = split(G), up = Object.assign({ g: s.pub, wait: k, updatedAt: now }, extra || {});
            up.turnDeadline = k === 'end' ? null : k === room.wait && room.turnDeadline ? room.turnDeadline : now + (G.phase === 'show' ? SHOW_MS : BID_MS);
            if (G.phase === 'end') Object.assign(up, { status: 'done', turnDeadline: null, result: { rank: R.ranking(G).map((x) => order[x]), win: R.winners(G).map((x) => order[x]), reason: 'score' } });
            tx.set(sref, s.secret);
            order.forEach((u, seat) => { if (!/^bot\d+$/.test(u)) tx.set(href(u), handOf(G, seat)); });
            tx.update(ref, up);
            return { ok: true, done: G.phase === 'end' };
        }
        if (d.action === 'start') {
            if (room.status !== 'lobby') fail('started', 'Already started');
            if (room.creatorAuth !== authUid) fail('not-host', 'Only the host starts');
            if (room.order.length < MIN_PEOPLE) fail('few', 'Wait for ' + MIN_PEOPLE + ' players');
            const order = room.order.slice(), players = Object.assign({}, room.players);
            for (let i = 1; order.length < MIN_SEATS; i++) { order.push('bot' + i); players['bot' + i] = { name: '🤖' + i, pic: '', bot: true }; }
            const G = R.create(order.map((u) => ({ id: u, name: players[u].name, bot: !!players[u].bot, level: BOT_LEVEL })), Math.floor(deps.rand() * 2147483646) + 1);
            advance(G);
            room.wait = null;
            return save(G, order, { status: 'playing', order, players });
        }
        if (room.status !== 'playing') fail('not-playing', 'The game is not on');
        const hs = await tx.get(sref);
        if (!hs.exists) fail('no-deal', 'The room has no game');
        const order = room.order, seat = order.indexOf(authUid), G = join(room.g, hs.data());

        if (d.action === 'bid') {   // 🔒 seal my bid: once a round, a whole number 0 … my 💰
            if (G.phase !== 'bid') fail('not-now', 'Not bidding now');
            if (G.players[seat].bot) fail('left', 'You left this game');
            if (G.bids[seat] !== null) fail('sealed', 'Your bid is sealed');
            const v = d.v;
            if (!Number.isInteger(v) || !R.canBid(G, seat, v)) fail('bad-bid', 'Bid 0 to your chips');
            R.bid(G, seat, v);
            return save(G, order);
        }
        if (d.action === 'next') {   // the reveal → the next prize, or the end: the host
            if (G.phase !== 'show') fail('not-now', 'Not at the reveal');
            if (room.creatorAuth !== authUid) fail('not-host', 'Only the host goes on');
            R.next(G); advance(G);
            return save(G, order);
        }
        if (d.action === 'claim') {   // the time ran out: everyone still to bid bids 0 / go on from the reveal
            if (!room.turnDeadline || now < room.turnDeadline) fail('early', 'They still have time');
            if (G.phase === 'bid') { const late = G.bids.map((b) => b === null); R.timeout(G); G.res.auto = late; }   // res is the last hist entry too: both say who was timed out
            else if (G.phase === 'show') { R.next(G); advance(G); }
            return save(G, order);
        }
        if (d.action === 'resign') {   // 🏳 my seat turns into a 🤖 and the game goes on; nobody left → it ends
            const players = Object.assign({}, room.players, { [authUid]: Object.assign({}, room.players[authUid], { left: true }) });
            G.players[seat].bot = true; G.players[seat].level = BOT_LEVEL;
            if (!G.players.some((p) => !p.bot)) {
                tx.update(ref, { status: 'done', turnDeadline: null, players, updatedAt: now, result: { rank: [], reason: 'left' } });
                return { ok: true, done: true };
            }
            advance(G);
            return save(G, order, { players });
        }
        bad('action');
    });
}

module.exports = { handle, advance, split, join, handOf, waitKey, BID_MS, SHOW_MS, SEATS, MIN_PEOPLE, MIN_SEATS };
