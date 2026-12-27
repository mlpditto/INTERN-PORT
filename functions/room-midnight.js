// 🌙 Midnight Market with friends — the referee for game 'midnight' in the roomAct callable (owner 2026-11-30 "ห้องเล่นกับเพื่อนของ
// Midnight Market (3–7 คน เติมบอทให้ครบ 4)", PR 2 of docs/VAULT-SWAP-PLAN.md; live rooms only, ⏱ 45 s a swap as in practice).
// The rules are midnight-rules.js — the same file the 🤖 practice runs on the page, copied next to this one
// (scripts/room-midnight-check.cjs checks the two match). 3–7 friends; 🤖 fill the table up to 4 so the ring of buddies stays a secret.
// What nobody may read sits in rooms/{id}/secret/deal: every card, what each seat knows, the ring of buddies and the dice.
// rooms/{id}/hand/{login} holds what that player may see: their seat, their card, the cards they know (held or 👁) and their buddy.
// The room itself shows the queue, who swapped with what (never a face), the totals — and, at 📊, every card; at the end the buddies.
// Bots swap inside the same call. Time out (anyone may `claim` after the deadline): the seat in turn swaps with the 🗑 Bin — holding
// a 📡 (players only) with a player at random; the reveal goes on after 30 s if the host does not tap. 🏳 leaving turns that seat
// into a 🤖. Takes its I/O as `deps`.
const R = require('./midnight-rules.js');
const SEATS = 9, MIN_PEOPLE = 3, MIN_SEATS = 4, SWAP_MS = 45 * 1000, SHOW_MS = 30 * 1000, BOT_LEVEL = 2;   // owner 2026-12-26: up to 9
function code(rand) { let s = ''; for (let i = 0; i < 4; i++) s += Math.floor(rand() * 10); return s; }
const clone = (x) => JSON.parse(JSON.stringify(x));
const pk = (s) => 'p' + s;

/** what the game waits on; the clock restarts when this changes */
function waitKey(G) { return G.phase === 'swap' ? 'swap:' + G.heist + ':' + G.pass + ':' + G.ti : G.phase === 'show' ? 'show:' + G.heist : 'end'; }
/** let every 🤖 swap until a person has to */
function advance(G) {
    for (let guard = 0; guard < 200 && G.phase === 'swap'; guard++) {
        const t = R.turn(G);
        if (t < 0 || !G.players[t].bot) return;
        const m = R.botMove(G, t);
        if (m.peek) R.peek(G, t, m.peek);
        R.swap(G, t, m.to);
    }
}
/** the swap made for a person whose time ran out: the Bin; holding a 📡 (players only) a player at random */
function autoTarget(G, s, rand) { const T = R.targets(G, s); return T.indexOf('b') >= 0 ? 'b' : T[Math.floor(rand() * T.length)]; }
/** split the full game into what everyone sees and what nobody reads */
function split(G) {
    const open = G.phase === 'show' || G.phase === 'end', end = G.phase === 'end';
    const pub = { n: G.n, heists: G.heists, heist: G.heist, phase: G.phase, pass: G.pass, ti: G.ti, first: G.first, next: open && G.next != null ? G.next : null,
        players: G.players.map((p) => ({ id: p.id, name: p.name, bot: !!p.bot, level: p.level || 1, total: p.total, peek: p.peek })),
        log: clone(G.log), bonus: G.bonus.slice(), res: open && G.res ? clone(G.res) : null, at: open ? clone(G.at) : null,
        partner: end ? G.partner.slice() : null, final: end && G.final ? G.final.slice() : null };
    return { pub, secret: { rs: G.rs, at: clone(G.at), know: clone(G.know), partner: G.partner.slice() } };
}
/** the full game again, from the room and the secret */
function join(pub, secret) {
    const G = clone(pub);
    G.rs = secret.rs; G.at = clone(secret.at); G.know = clone(secret.know); G.partner = secret.partner.slice();
    if (G.final == null) delete G.final; if (G.next == null) delete G.next;
    return G;
}
/** what one seat may see */
function handOf(G, s) { return { seat: s, heist: G.heist, card: G.at[pk(s)], know: clone(G.know[s] || {}), partner: G.partner[s], peek: G.players[s].peek }; }

async function handle(request, deps, me) {
    const { db, HttpsError } = deps;
    const authUid = request.auth.uid, d = request.data || {}, now = deps.now;
    const fail = (c, msg) => { throw new HttpsError('failed-precondition', msg, { code: c }); };
    const bad = (msg) => { throw new HttpsError('invalid-argument', msg); };
    const rooms = db.collection('rooms');

    if (d.action === 'create') {
        const p = await me();
        const open = await rooms.where('creatorAuth', '==', authUid).where('status', '==', 'lobby').limit(6).get();
        const mine = open.docs.filter((x) => x.data().game === 'midnight')[0];
        if (mine) return { roomId: mine.id, code: mine.data().code, name: p.name, existing: true };
        let c = null;
        for (let i = 0; i < 12 && !c; i++) { const t = code(deps.rand); if ((await rooms.where('code', '==', t).where('status', '==', 'lobby').limit(1).get()).empty) c = t; }
        if (!c) fail('code', 'Try again');
        const ref = rooms.doc();
        await ref.set({ game: 'midnight', code: c, status: 'lobby', live: true, creatorAuth: authUid, authUids: [authUid], players: { [authUid]: p }, order: [authUid],
            g: null, wait: null, result: null, createdAt: now, updatedAt: now, turnDeadline: null });
        return { roomId: ref.id, code: c, name: p.name };
    }
    if (d.action === 'join') {
        const c = String(d.code || '').replace(/\D/g, '');
        if (c.length !== 4) bad('code');
        const p = await me();
        const q = await rooms.where('code', '==', c).where('status', '==', 'lobby').limit(6).get();
        const doc = q.docs.filter((x) => x.data().game === 'midnight')[0];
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
        if (room.game !== 'midnight') bad('game');
        if (!room.authUids.includes(authUid)) throw new HttpsError('permission-denied', 'Not your room');

        if (d.action === 'cancel') {
            if (room.status !== 'lobby' || room.creatorAuth !== authUid) fail('not-yours', 'Only the host closes a waiting room');
            tx.update(ref, { status: 'done', result: { rank: [], reason: 'cancelled' }, updatedAt: now });
            return { ok: true };
        }
        /** write the new state: the room, the secret, every person's hand, the clock, the end */
        function save(G, order, extra) {
            const k = waitKey(G), s = split(G), up = Object.assign({ g: s.pub, wait: k, updatedAt: now }, extra || {});
            up.turnDeadline = k === 'end' ? null : k === room.wait && room.turnDeadline ? room.turnDeadline : now + (G.phase === 'show' ? SHOW_MS : SWAP_MS);
            if (G.phase === 'end') Object.assign(up, { status: 'done', turnDeadline: null, result: { rank: R.ranking(G).map((x) => order[x]), reason: 'score' } });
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
        if (!hs.exists) fail('no-deal', 'The room has no cards');
        const order = room.order, seat = order.indexOf(authUid), G = join(room.g, hs.data());

        if (d.action === 'peek') {   // 👁 once a game, on my turn: a Buyer slot or the Bin; only my hand doc learns the card
            if (G.phase !== 'swap' || R.turn(G) !== seat) fail('not-your-turn', 'Not your turn');
            if (!R.canPeek(G, seat, String(d.key || ''))) fail('no-peek', 'You cannot look at that');
            R.peek(G, seat, String(d.key));
            return save(G, order);
        }
        if (d.action === 'swap') {
            if (G.phase !== 'swap' || R.turn(G) !== seat) fail('not-your-turn', 'Not your turn');
            if (!R.swap(G, seat, String(d.to || ''))) fail('bad-swap', 'You cannot swap with that');
            advance(G);
            return save(G, order);
        }
        if (d.action === 'next') {   // 📊 → the next heist, or the end: the host
            if (G.phase !== 'show') fail('not-now', 'Not at the reveal');
            if (room.creatorAuth !== authUid) fail('not-host', 'Only the host goes on');
            R.next(G); advance(G);
            return save(G, order);
        }
        if (d.action === 'claim') {   // the time ran out: swap for the seat in turn / go on from the reveal
            if (!room.turnDeadline || now < room.turnDeadline) fail('early', 'They still have time');
            if (G.phase === 'swap') { const t = R.turn(G); R.swap(G, t, autoTarget(G, t, deps.rand)); G.log[G.log.length - 1].auto = true; }
            else if (G.phase === 'show') R.next(G);
            advance(G);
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

module.exports = { handle, advance, split, join, handOf, waitKey, autoTarget, SWAP_MS, SHOW_MS, SEATS, MIN_PEOPLE, MIN_SEATS };
