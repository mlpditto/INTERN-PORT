// 🃏 Liar's Ledger with friends — the referee for game 'liar' in the roomAct callable (owner 2026-12-02: every game gets 🌐 friends,
// order Liar → Count Fast → Werewolf; live rooms only, ⏱ 30 s a turn as in practice). The rules are liar-rules.js — the same file the
// 🤖 practice runs on the page, copied next to this one (scripts/room-liar-check.cjs checks the two match).
// 2–9 seats (owner 2026-12-26): the people in the room, plus 0–7 🤖 the host adds at the start (🥄 / 🥄🥄 / 🧠, the practice levels).
// What nobody may read sits in rooms/{id}/secret/deal: every hand of the round in progress, the dice and the bots' nerve. The room shows
// the seats, ❤, whose turn it is, the claim and what everyone said this round; when 🤥 Liar is called the rules' result (every hand,
// the total, who lost a ❤) goes public — that is the reveal. rooms/{id}/hand/{login} holds my seat and my own cards this round.
// Bots move inside the same call, on what they may see (their own cards + the talk). Time out (anyone may `claim` after the deadline):
// the seat to move says one more than the last claim (R.timeout); at the reveal the game goes on after 30 s if the host does not tap.
// 🏳 leaving turns that seat into a 🤖. Takes its I/O as `deps`.
const R = require('./liar-rules.js');
const SEATS = 9, MIN_PEOPLE = 2, MAX_BOTS = 7, TURN_MS = 30 * 1000, SHOW_MS = 30 * 1000;
function code(rand) { let s = ''; for (let i = 0; i < 4; i++) s += Math.floor(rand() * 10); return s; }
const clone = (x) => JSON.parse(JSON.stringify(x));

/** what the game waits on; the clock restarts when this changes */
function waitKey(G) { return G.phase === 'talk' ? 'talk:' + G.round + ':' + G.talk.length : G.phase === 'show' ? 'show:' + G.round : 'end'; }
/** while it is a 🤖's turn, it moves (it sees its own cards and the talk, like a person) */
function advance(G) {
    for (let guard = 0; G.phase === 'talk' && G.players[G.turn].bot && guard < 200; guard++) {
        const s = G.turn, m = R.botMove(G, s);
        if (m.call) R.call(G, s); else if (!R.say(G, s, m.say)) R.timeout(G);
    }
}
/** split the full game into what everyone sees and what nobody reads */
function split(G) {
    const pub = { n: G.n, cards: G.cards, max: G.max, lives: G.lives, round: G.round, phase: G.phase, turn: G.turn, starter: G.starter,
        claim: G.claim ? clone(G.claim) : null, talk: clone(G.talk), hist: clone(G.hist), res: G.res ? clone(G.res) : null, winner: G.winner == null ? null : G.winner,
        players: G.players.map((p) => ({ id: p.id, name: p.name, bot: !!p.bot, level: p.level || 1, lives: p.lives, outAt: p.outAt == null ? null : p.outAt, cards: p.hand.length })) };
    // res.hands is an array of arrays (Firestore refuses that): stored as one object per seat
    if (pub.res) pub.res.hands = G.res.hands.map((h) => ({ c: h.slice() }));
    return { pub, secret: { rs: G.rs, hands: G.players.map((p) => ({ c: p.hand.slice() })), mood: G.players.map((p) => p.mood) } };
}
/** the full game again, from the room and the secret */
function join(pub, secret) {
    const G = clone(pub);
    G.rs = secret.rs;
    G.players.forEach((p, s) => { p.hand = secret.hands[s].c.slice(); p.mood = secret.mood[s]; if (p.outAt == null) delete p.outAt; delete p.cards; });
    if (G.res) G.res.hands = G.res.hands.map((h) => h.c.slice());
    if (G.winner == null) delete G.winner;
    return G;
}
/** what one seat may see beyond the room: its own cards this round */
function handOf(G, s) { return { seat: s, round: G.round, cards: G.players[s].hand.slice() }; }

async function handle(request, deps, me) {
    const { db, HttpsError } = deps;
    const authUid = request.auth.uid, d = request.data || {}, now = deps.now;
    const fail = (c, msg) => { throw new HttpsError('failed-precondition', msg, { code: c }); };
    const bad = (msg) => { throw new HttpsError('invalid-argument', msg); };
    const rooms = db.collection('rooms');

    if (d.action === 'create') {
        const p = await me();
        const open = await rooms.where('creatorAuth', '==', authUid).where('status', '==', 'lobby').limit(6).get();
        const mine = open.docs.filter((x) => x.data().game === 'liar')[0];
        if (mine) return { roomId: mine.id, code: mine.data().code, name: p.name, existing: true };
        let c = null;
        for (let i = 0; i < 12 && !c; i++) { const t = code(deps.rand); if ((await rooms.where('code', '==', t).where('status', '==', 'lobby').limit(1).get()).empty) c = t; }
        if (!c) fail('code', 'Try again');
        const ref = rooms.doc();
        await ref.set({ game: 'liar', code: c, status: 'lobby', live: true, creatorAuth: authUid, authUids: [authUid], players: { [authUid]: p }, order: [authUid],
            g: null, wait: null, result: null, createdAt: now, updatedAt: now, turnDeadline: null });
        return { roomId: ref.id, code: c, name: p.name };
    }
    if (d.action === 'join') {
        const c = String(d.code || '').replace(/\D/g, '');
        if (c.length !== 4) bad('code');
        const p = await me();
        const q = await rooms.where('code', '==', c).where('status', '==', 'lobby').limit(6).get();
        const doc = q.docs.filter((x) => x.data().game === 'liar')[0];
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
        if (room.game !== 'liar') bad('game');
        if (!room.authUids.includes(authUid)) throw new HttpsError('permission-denied', 'Not your room');

        if (d.action === 'cancel') {
            if (room.status !== 'lobby' || room.creatorAuth !== authUid) fail('not-yours', 'Only the host closes a waiting room');
            tx.update(ref, { status: 'done', result: { rank: [], reason: 'cancelled' }, updatedAt: now });
            return { ok: true };
        }
        /** write the new state: the room, the secret, every person's hand, the clock, the end */
        function save(G, order, extra) {
            const k = waitKey(G), s = split(G), up = Object.assign({ g: s.pub, wait: k, updatedAt: now }, extra || {});
            up.turnDeadline = k === 'end' ? null : k === room.wait && room.turnDeadline ? room.turnDeadline : now + (G.phase === 'show' ? SHOW_MS : TURN_MS);
            if (G.phase === 'end') Object.assign(up, { status: 'done', turnDeadline: null, result: { rank: R.ranking(G).map((x) => order[x]), win: [order[G.winner]], reason: 'score' } });
            tx.set(sref, s.secret);
            order.forEach((u, seat) => { if (!/^bot\d+$/.test(u)) tx.set(href(u), handOf(G, seat)); });
            tx.update(ref, up);
            return { ok: true, done: G.phase === 'end' };
        }
        if (d.action === 'start') {   // the host adds 0–7 🤖 (2–9 seats in all) at 🥄 1 / 🥄🥄 2 / 🧠 3
            if (room.status !== 'lobby') fail('started', 'Already started');
            if (room.creatorAuth !== authUid) fail('not-host', 'Only the host starts');
            const bots = d.bots == null ? 0 : d.bots, level = d.level == null ? 2 : d.level;
            if (!Number.isInteger(bots) || bots < 0 || bots > MAX_BOTS || room.order.length + bots > SEATS) fail('bad-bots', 'Up to 9 seats');
            if (![1, 2, 3].includes(level)) fail('bad-level', 'Bot level 1–3');
            if (room.order.length < MIN_PEOPLE) fail('few', 'Wait for ' + MIN_PEOPLE + ' players');
            const order = room.order.slice(), players = Object.assign({}, room.players);
            for (let i = 1; i <= bots; i++) { order.push('bot' + i); players['bot' + i] = { name: '🤖' + i, pic: '', bot: true }; }
            const G = R.create(order.map((u) => ({ id: u, name: players[u].name, bot: !!players[u].bot, level })), Math.floor(deps.rand() * 2147483646) + 1);
            advance(G);
            room.wait = null;
            return save(G, order, { status: 'playing', order, players, botLevel: level });
        }
        if (room.status !== 'playing') fail('not-playing', 'The game is not on');
        const hs = await tx.get(sref);
        if (!hs.exists) fail('no-deal', 'The room has no game');
        const order = room.order, seat = order.indexOf(authUid), G = join(room.g, hs.data());

        if (d.action === 'say' || d.action === 'call') {   // my turn: say "at least n" (higher than the last), or 🤥 Liar on the last claim
            if (G.phase !== 'talk') fail('not-now', 'Not now');
            if (G.players[seat].bot) fail('left', 'You left this game');
            if (G.turn !== seat) fail('not-your-turn', 'Not your turn');
            if (d.action === 'say') {
                const n = d.n;
                if (!Number.isInteger(n) || !R.canSay(G, seat, n)) fail('bad-say', 'Say more than the last claim');
                R.say(G, seat, n);
            } else {
                if (!R.canCall(G, seat)) fail('no-claim', 'Nobody has said a number yet');
                R.call(G, seat);
            }
            advance(G);
            return save(G, order);
        }
        if (d.action === 'next') {   // the reveal → the next round, or the end: the host
            if (G.phase !== 'show') fail('not-now', 'Not at the reveal');
            if (room.creatorAuth !== authUid) fail('not-host', 'Only the host goes on');
            R.next(G); advance(G);
            return save(G, order);
        }
        if (d.action === 'claim') {   // the time ran out: the seat to move says one more (R.timeout) / go on from the reveal
            if (!room.turnDeadline || now < room.turnDeadline) fail('early', 'They still have time');
            if (G.phase === 'talk') R.timeout(G); else if (G.phase === 'show') R.next(G);
            advance(G);
            return save(G, order);
        }
        if (d.action === 'resign') {   // 🏳 my seat turns into a 🤖 and the game goes on; nobody left → it ends
            const players = Object.assign({}, room.players, { [authUid]: Object.assign({}, room.players[authUid], { left: true }) });
            G.players[seat].bot = true; G.players[seat].level = room.botLevel || 2;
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

module.exports = { handle, advance, split, join, handOf, waitKey, TURN_MS, SHOW_MS, SEATS, MIN_PEOPLE, MAX_BOTS };
