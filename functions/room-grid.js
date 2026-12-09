// ♟ Blind Grid with a friend — the referee for game 'grid' in the roomAct callable (docs/features/blind-grid-room.md, owner approved
// 2026-12-09). 2 people, no bots: the 5 × 5 board, 12 rounds, 🛡 2 each and 20 s a round of the solo game, run by grid-rules.js — the
// same file the page runs, copied next to this one (scripts/room-grid-check.cjs checks the two match). Seat 0 = the host, seat 1 = the
// friend; the board keeps 1 = seat 0, 2 = seat 1 and every phone paints itself 🔵.
//   rooms/{id}              what both may see: the board decided so far, 🛡 counts, the round, the phase (pick / show), the deadline,
//                           who has sealed (never where), the last round's flip, and at the end `result`.
//   rooms/{id}/secret/grid  { rs, picks, backup } — the random state, the sealed picks, the backup (last tapped) squares. No client reads it.
//   rooms/{id}/hand/{login} { seat, round, pick, backup } — my own sealed pick and backup square only.
// One server clock: a round closes when both sealed or at the deadline (then a seat that did not seal gets its backup square, else a
// random empty one, never with 🛡 — rule 8); the flip shows 1.7 s, then the next round's 20 s start from the flip's end. Every call
// first catches the room up along those deadlines (rule 10), so a room both phones left goes on from the same times when one comes back.
// 🏳 resign while playing = the leaver loses, the other wins ('left'). Takes its I/O as `deps` (cereal-act pattern).
const GR = require('./grid-rules.js');
const SEATS = 2, TURN_MS = GR.TURN * 1000, SHOW_MS = 1700, STEPS = 2 * GR.ROUNDS + 2;
function code(rand) { let s = ''; for (let i = 0; i < 4; i++) s += Math.floor(rand() * 10); return s; }
const clone = (x) => JSON.parse(JSON.stringify(x));

/** the rules' game object from the public part + the secret random state */
function rulesOf(G, S) { return { n: G.n, rounds: G.rounds, round: G.round, board: G.board.slice(), shields: G.shields.slice(), rs: S.rs, hist: clone(G.hist), over: false, plan: [] }; }
/** what one seat may read of its own: its seal and its backup square for the round on the board */
function handOf(G, S, s) { const p = S.picks[s], b = S.backup[s]; return { seat: s, round: G.round, pick: p ? { sq: p.sq, sh: !!p.sh } : null, backup: b ? b.sq : null }; }
/** settle the round at time `at` (rule 8, 11): a seat that did not seal gets its backup square or a random empty one, never 🛡 */
function settle(G, S, at) {
    const g = rulesOf(G, S);
    const ps = [0, 1].map((s) => (S.picks[s] ? { sq: S.picks[s].sq, sh: !!S.picks[s].sh, auto: false } : GR.autoPick(g, S.backup[s] ? S.backup[s].sq : null)));
    const rec = GR.play(g, ps[0], ps[1]);
    if (!rec) throw new Error('grid: a round could not be settled');
    G.board = g.board; G.shields = g.shields; G.hist = g.hist; G.round = g.round; S.rs = g.rs;
    S.picks = [null, null]; S.backup = [null, null];
    G.sealed = [false, false]; G.last = rec; G.phase = 'show'; G.showUntil = at + SHOW_MS; G.deadline = 0;
    return g.over;
}
/** catch the room up to `now` along its own deadlines (rule 10, 12); { changed, over } */
function advance(G, S, now) {
    let changed = false;
    for (let i = 0; i < STEPS; i++) {
        if (G.phase === 'pick' && now >= G.deadline) { changed = true; if (settle(G, S, G.deadline)) return { changed, over: true }; }
        else if (G.phase === 'show' && now >= G.showUntil) { changed = true; G.phase = 'pick'; G.deadline = G.showUntil + TURN_MS; G.showUntil = 0; }
        else break;
    }
    return { changed, over: false };
}
/** the result after round 12 (rule 13) */
function scoreResult(G, order) {
    const r = GR.result({ board: G.board });
    return { reason: 'score', win: r.win, winner: r.win === -1 ? null : order[r.win], score: r.score, total: r.total, rounds: G.hist.length };
}

async function handle(request, deps, me) {
    const { db, HttpsError } = deps;
    const authUid = request.auth.uid, d = request.data || {}, now = deps.now;
    const fail = (c, msg) => { throw new HttpsError('failed-precondition', msg, { code: c }); };
    const bad = (msg) => { throw new HttpsError('invalid-argument', msg); };
    const rooms = db.collection('rooms');

    if (d.action === 'create') {   // one open room per host
        const p = await me();
        const open = await rooms.where('creatorAuth', '==', authUid).where('status', '==', 'lobby').limit(6).get();
        const mine = open.docs.filter((x) => x.data().game === 'grid')[0];
        if (mine) return { roomId: mine.id, code: mine.data().code, name: p.name, existing: true, now };
        let c = null;
        for (let i = 0; i < 12 && !c; i++) { const t = code(deps.rand); if ((await rooms.where('code', '==', t).where('status', '==', 'lobby').limit(1).get()).empty) c = t; }
        if (!c) fail('code', 'Try again');
        const ref = rooms.doc();
        await ref.set({ game: 'grid', code: c, status: 'lobby', live: true, creatorAuth: authUid, authUids: [authUid], players: { [authUid]: p }, order: [authUid],
            g: null, result: null, createdAt: now, updatedAt: now });
        return { roomId: ref.id, code: c, name: p.name, now };
    }
    if (d.action === 'join') {   // rule 1–2: a 4-digit string (leading 0 kept), grid rooms only, the 2nd seat, once per login
        const c = String(d.code || '').replace(/\D/g, '');
        if (c.length !== 4) bad('code');
        const p = await me();
        const q = await rooms.where('code', '==', c).where('status', '==', 'lobby').limit(6).get();
        const doc = q.docs.filter((x) => x.data().game === 'grid')[0];
        if (!doc) {   // no joining after the start — but a player of that room gets it back
            const on = (await rooms.where('code', '==', c).where('status', '==', 'playing').limit(6).get()).docs.filter((x) => x.data().game === 'grid' && (x.data().authUids || []).includes(authUid))[0];
            if (on) return { roomId: on.id, already: true, now };
            fail('no-room', 'No open room with that code');
        }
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
    const ref = rooms.doc(id), sref = ref.collection('secret').doc('grid'), href = (u) => ref.collection('hand').doc(u);
    return db.runTransaction(async (tx) => {
        const gs = await tx.get(ref);
        if (!gs.exists) fail('no-room', 'No such room');
        const room = gs.data();
        if (room.game !== 'grid') bad('game');
        if (!room.authUids.includes(authUid)) throw new HttpsError('permission-denied', 'Not your room');

        if (d.action === 'cancel') {   // rule 3 (owner 2026-12-09): the host leaving the waiting room closes it, as every other room
            if (room.status !== 'lobby' || room.creatorAuth !== authUid) fail('not-yours', 'Only the host closes a waiting room');
            tx.update(ref, { status: 'done', result: { win: null, reason: 'cancelled' }, updatedAt: now });
            return { ok: true, now };
        }
        if (d.action === 'start') {   // rule 3: the host, with 2 people
            if (room.status !== 'lobby') fail('started', 'Already started');
            if (room.creatorAuth !== authUid) fail('not-host', 'Only the host starts');
            if (room.order.length < SEATS) fail('few', 'Wait for a friend');
            const g = GR.create(Math.floor(deps.rand() * 2147483646) + 1);
            const G = { n: g.n, rounds: g.rounds, round: 1, board: g.board, shields: g.shields, hist: [], sealed: [false, false], phase: 'pick',
                deadline: now + TURN_MS, showUntil: 0, last: null, startedAt: now };
            const S = { rs: g.rs, picks: [null, null], backup: [null, null] };
            tx.set(sref, S);
            room.order.forEach((u, s) => tx.set(href(u), handOf(G, S, s)));
            tx.update(ref, { status: 'playing', g: G, updatedAt: now });
            return { ok: true, now };
        }
        if (room.status !== 'playing') {
            if (d.action === 'resign') return { ok: true, over: true, now };   // rule 14: a result already decided stays
            fail('not-playing', 'The game is over');
        }
        const ss = await tx.get(sref);
        if (!ss.exists) fail('no-room', 'The room has no game');
        const G = clone(room.g), S = clone(ss.data()), seat = room.order.indexOf(authUid);
        if (seat < 0 || seat > 1) throw new HttpsError('permission-denied', 'Not your seat');
        const round0 = G.round, a = advance(G, S, now);
        const writeHands = () => room.order.forEach((u, s) => tx.set(href(u), handOf(G, S, s)));
        /** write what changed: the room (and on a new round both hands); the end = status done + the result */
        function save(over, extra) {
            const up = { g: G, updatedAt: now };
            if (over) Object.assign(up, { status: 'done', result: scoreResult(G, room.order) });
            tx.update(ref, up); tx.set(sref, S);
            if (G.round !== round0 || over) writeHands();
            return Object.assign({ ok: true, now }, over ? { over: true } : {}, extra || {});
        }
        if (a.over) {   // the deadlines already finished the game (rule 13); a late seal / draft / resign changes nothing
            const out = save(true);
            if (d.action === 'resign' || d.action === 'claim') return out;
            return Object.assign(out, { ok: false, code: 'not-playing' });
        }
        const sqOf = (v) => (Number.isInteger(v) && v >= 0 && v < G.board.length ? v : null);

        if (d.action === 'claim') {   // rule 6: past the deadline (or the flip's end) the room moves on; before it, refused
            if (!a.changed) fail('early', 'There is still time');
            return save(false);
        }
        if (d.action === 'resign') {   // rule 14: the leaver loses at once; the round in progress is never shown
            G.phase = 'end'; G.deadline = 0; G.showUntil = 0; G.sealed = [false, false];
            tx.set(sref, S);
            const other = room.order[1 - seat];
            tx.update(ref, { g: G, status: 'done', updatedAt: now, result: { reason: 'left', win: 1 - seat, winner: other, left: authUid, rounds: G.hist.length } });
            return { ok: true, over: true, now };
        }
        if (d.action === 'draft') {   // rule 8: the last tapped square, kept as the backup; an older message arriving later is ignored
            const sq = sqOf(d.sq), seq = d.seq;
            if (sq == null || !Number.isFinite(seq) || seq < 0) bad('sq');
            if (d.round !== G.round || G.phase !== 'pick') { if (a.changed) return save(false, { ok: false, code: 'moved' }); fail('moved', 'The round already moved on'); }
            if (G.sealed[seat]) return a.changed ? save(false, { stale: true }) : { ok: true, stale: true, now };
            if (G.board[sq] !== GR.EMPTY) bad('sq');
            const b = S.backup[seat];
            if (b && b.seq >= seq) return a.changed ? save(false, { stale: true }) : { ok: true, stale: true, now };
            S.backup[seat] = { sq, seq };
            tx.set(sref, S); tx.set(href(authUid), handOf(G, S, seat));
            if (a.changed) return save(false);
            return { ok: true, now };
        }
        if (d.action === 'seal') {   // rule 7: once a seat a round, before the deadline; the same seal again = the same answer
            const sq = sqOf(d.sq), sh = d.sh === true;
            if (sq == null) bad('sq');
            if (d.round !== G.round || G.phase !== 'pick') { if (a.changed) return save(false, { ok: false, code: 'moved' }); fail('moved', 'The round already moved on'); }
            const p = S.picks[seat];
            if (p) { if (p.sq === sq && !!p.sh === sh) return { ok: true, dup: true, now }; fail('sealed', 'Already sealed'); }
            if (!GR.canPick(rulesOf(G, S), seat, sq, sh)) fail('bad-pick', 'That square is taken or no 🛡 left');
            S.picks[seat] = { sq, sh }; G.sealed[seat] = true;
            tx.set(href(authUid), handOf(G, S, seat));
            if (G.sealed[0] && G.sealed[1]) { const over = settle(G, S, now); return save(over); }   // rule 11: both in → the flip, once
            return save(false);
        }
        bad('action');
    });
}

module.exports = { handle, advance, settle, handOf, rulesOf, SEATS, TURN_MS, SHOW_MS };
