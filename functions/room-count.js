// 🧊 Count Fast with friends — the referee for game 'count' in the roomAct callable (owner 2026-12-02: every game gets 🌐 friends,
// order Liar → Count Fast → Werewolf). Everyone races on the SAME 5 pictures at the same time: the referee picks a seed per question,
// every phone draws the picture from it with count-rules.js (the same file the solo game runs, copied next to this one;
// scripts/room-count-check.cjs checks the two match). 2–9 people, no bots (a race needs people). Owner 2026-12-26: a friends room holds up to 9. The host picks 🟥 / 🧊 and 🥄 1–3.
// A question: ⏱ 30 s by the server clock. My answer goes to rooms/{id}/secret/answers (nobody reads it) and rooms/{id}/hand/{login}
// (only me); the room shows only WHO has answered. When everyone still in has answered, or the time is up (anyone may `claim`), the
// answers go public (the reveal): each one, ✓ / ✗, and the points — right = 100 + 5 a second left (as solo), wrong / none = 0.
// The host goes on, or anyone 10 s later. After 5 questions: the ranking (points, then the less time spent on right answers).
// 🏳 leaving: that seat is no longer waited for; nobody left → the room ends. Takes its I/O as `deps`.
const C = require('./count-rules.js');
const SEATS = 9, MIN_PEOPLE = 2, ASK_MS = C.SEC * 1000, SHOW_MS = 10 * 1000, MODES = ['rect', 'cube'];
function code(rand) { let s = ''; for (let i = 0; i < 4; i++) s += Math.floor(rand() * 10); return s; }
const seedOf = (rand) => Math.floor(rand() * 2147483646) + 1;
/** the right answer of the question in play */
function truth(G) { return C.count(C.picture(G.mode, C.LV[G.lv][G.q], G.seeds[G.q])); }
/** the seats still in */
function active(G) { return G.left.map((l, s) => (l ? -1 : s)).filter((s) => s >= 0); }
/** the answers go public: each one, ✓ / ✗, the points */
function reveal(G, answers) {
    const want = truth(G);
    G.res = G.left.map((l, s) => {
        const e = answers[s];
        if (!e) return { a: null, ok: false, ms: null, pts: 0 };
        const ms = Math.max(0, e.at - G.askedAt), ok = e.a === want, pts = C.points(ok, C.SEC - Math.floor(ms / 1000));
        return { a: e.a, ok, ms, pts };
    });
    G.res.forEach((r, s) => { G.pts[s] += r.pts; if (r.ok) { G.right[s]++; G.time[s] += r.ms; } });
    G.answer = want; G.phase = 'show'; G.hist.push({ r: G.res.map((r) => ({ a: r.a, ok: r.ok, pts: r.pts })) });   // one object a question (Firestore refuses an array in an array)
}
/** the ranking: points, then less time on right answers, then the seat */
function ranking(G) { return G.pts.map((p, s) => s).sort((a, b) => G.pts[b] - G.pts[a] || G.time[a] - G.time[b] || a - b); }
function ask(G, now, rand) { G.q++; G.seeds.push(seedOf(rand)); G.phase = 'ask'; G.askedAt = now; G.sent = {}; G.res = null; G.answer = null; }
function waitKey(G) { return G.phase === 'end' ? 'end' : G.phase + ':' + G.q; }

async function handle(request, deps, me) {
    const { db, HttpsError } = deps;
    const authUid = request.auth.uid, d = request.data || {}, now = deps.now;
    const fail = (c, msg) => { throw new HttpsError('failed-precondition', msg, { code: c }); };
    const bad = (msg) => { throw new HttpsError('invalid-argument', msg); };
    const rooms = db.collection('rooms');

    if (d.action === 'create') {
        const p = await me();
        const open = await rooms.where('creatorAuth', '==', authUid).where('status', '==', 'lobby').limit(6).get();
        const mine = open.docs.filter((x) => x.data().game === 'count')[0];
        if (mine) return { roomId: mine.id, code: mine.data().code, name: p.name, existing: true };
        let c = null;
        for (let i = 0; i < 12 && !c; i++) { const t = code(deps.rand); if ((await rooms.where('code', '==', t).where('status', '==', 'lobby').limit(1).get()).empty) c = t; }
        if (!c) fail('code', 'Try again');
        const ref = rooms.doc();
        await ref.set({ game: 'count', code: c, status: 'lobby', live: true, creatorAuth: authUid, authUids: [authUid], players: { [authUid]: p }, order: [authUid],
            g: null, wait: null, result: null, createdAt: now, updatedAt: now, turnDeadline: null });
        return { roomId: ref.id, code: c, name: p.name };
    }
    if (d.action === 'join') {
        const c = String(d.code || '').replace(/\D/g, '');
        if (c.length !== 4) bad('code');
        const p = await me();
        const q = await rooms.where('code', '==', c).where('status', '==', 'lobby').limit(6).get();
        const doc = q.docs.filter((x) => x.data().game === 'count')[0];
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
    const ref = rooms.doc(id), sref = ref.collection('secret').doc('answers'), href = (u) => ref.collection('hand').doc(u);
    return db.runTransaction(async (tx) => {
        const gs = await tx.get(ref);
        if (!gs.exists) fail('no-room', 'No such room');
        const room = gs.data();
        if (room.game !== 'count') bad('game');
        if (!room.authUids.includes(authUid)) throw new HttpsError('permission-denied', 'Not your room');

        if (d.action === 'cancel') {
            if (room.status !== 'lobby' || room.creatorAuth !== authUid) fail('not-yours', 'Only the host closes a waiting room');
            tx.update(ref, { status: 'done', result: { rank: [], reason: 'cancelled' }, updatedAt: now });
            return { ok: true };
        }
        /** write the new state: the room (+ the clock and the end) and, on a new question, an empty secret */
        function save(G, order, answers, extra) {
            const k = waitKey(G), up = Object.assign({ g: G, wait: k, updatedAt: now }, extra || {});
            up.turnDeadline = k === 'end' ? null : k === room.wait && room.turnDeadline ? room.turnDeadline : now + (G.phase === 'show' ? SHOW_MS : ASK_MS);
            if (G.phase === 'end') {
                const rank = ranking(G);
                Object.assign(up, { status: 'done', turnDeadline: null, result: { rank: rank.map((s) => order[s]), win: [order[rank[0]]], reason: 'score' } });
            }
            tx.set(sref, answers);
            tx.update(ref, up);
            return { ok: true, done: G.phase === 'end' };
        }
        if (d.action === 'start') {   // the host picks 🟥 rect / 🧊 cube and 🥄 1–3
            if (room.status !== 'lobby') fail('started', 'Already started');
            if (room.creatorAuth !== authUid) fail('not-host', 'Only the host starts');
            const mode = d.mode == null ? 'rect' : d.mode, lv = d.level == null ? 2 : d.level;
            if (!MODES.includes(mode)) fail('bad-mode', 'rect or cube');
            if (![1, 2, 3].includes(lv)) fail('bad-level', 'Level 1–3');
            if (room.order.length < MIN_PEOPLE) fail('few', 'Wait for ' + MIN_PEOPLE + ' players');
            const n = room.order.length, zero = () => Array.from({ length: n }, () => 0);
            const G = { mode, lv, n, q: -1, seeds: [], phase: 'ask', askedAt: now, sent: {}, res: null, answer: null, pts: zero(), right: zero(), time: zero(),
                left: Array.from({ length: n }, () => false), hist: [] };
            ask(G, now, deps.rand);
            room.wait = null;
            return save(G, room.order, { q: G.q, a: {} }, { status: 'playing' });
        }
        if (room.status !== 'playing') fail('not-playing', 'The game is not on');
        const hs = await tx.get(sref);
        if (!hs.exists) fail('no-deal', 'The room has no game');
        const order = room.order, seat = order.indexOf(authUid), G = JSON.parse(JSON.stringify(room.g)), sec = hs.data(), answers = sec.q === G.q ? Object.assign({}, sec.a) : {};
        const allIn = () => active(G).every((s) => answers[s]);
        /** the reveal → the next question, or the end */
        function goOn() { if (G.q + 1 < C.Q) { ask(G, now, deps.rand); return { q: G.q, a: {} }; } G.phase = 'end'; return { q: G.q, a: answers }; }

        if (d.action === 'answer') {   // my number for the question in play, once
            if (G.phase !== 'ask') fail('not-now', 'Not now');
            if (G.left[seat]) fail('left', 'You left this game');
            if (d.q !== G.q) fail('not-now', 'That question is over');
            if (answers[seat]) fail('sent', 'Already answered');
            if (room.turnDeadline && now > room.turnDeadline) fail('late', 'Time is up');
            const a = d.a;
            if (!Number.isInteger(a) || a < 0 || a > 99) fail('bad-answer', 'A number 0–99');
            answers[seat] = { a, at: now }; G.sent[seat] = true;
            tx.set(href(authUid), { q: G.q, a });
            if (allIn()) reveal(G, answers);
            return save(G, order, { q: G.q, a: answers });
        }
        if (d.action === 'next') {   // the reveal → the next question / the end: the host
            if (G.phase !== 'show') fail('not-now', 'Not at the reveal');
            if (room.creatorAuth !== authUid) fail('not-host', 'Only the host goes on');
            return save(G, order, goOn());
        }
        if (d.action === 'claim') {   // the time ran out: the answers go public / go on from the reveal
            if (!room.turnDeadline || now < room.turnDeadline) fail('early', 'They still have time');
            if (G.phase === 'ask') { reveal(G, answers); return save(G, order, { q: G.q, a: answers }); }
            if (G.phase === 'show') return save(G, order, goOn());
            fail('not-now', 'Not now');
        }
        if (d.action === 'resign') {   // 🏳 my seat is no longer waited for; nobody left → the room ends
            const players = Object.assign({}, room.players, { [authUid]: Object.assign({}, room.players[authUid], { left: true }) });
            G.left[seat] = true;
            if (!active(G).length) {
                tx.update(ref, { status: 'done', turnDeadline: null, players, updatedAt: now, result: { rank: [], reason: 'left' } });
                return { ok: true, done: true };
            }
            if (G.phase === 'ask' && allIn()) reveal(G, answers);
            return save(G, order, { q: G.q, a: answers }, { players });
        }
        bad('action');
    });
}

module.exports = { handle, reveal, ranking, truth, active, waitKey, ASK_MS, SHOW_MS, SEATS, MIN_PEOPLE };
