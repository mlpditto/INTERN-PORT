// 🔦 Half-Lit Room with friends — the referee for game 'escape' in the roomAct callable (docs/features/escape.md, stage 3; owner approved
// 2026-12-03, "start stage 3" 2026-12-04). 2–4 people, no bots: one co-op room of 4–5 locks made by escape-gen.js — the same file the
// solo game runs on the page, copied next to this one (scripts/room-escape-check.cjs checks the two match) — with n = the people at
// the start. Every phone sees only its own share of the ACTIVE lock; answers are checked only here.
//   rooms/{id}            what everyone may see: the lock strip, the active lock's shared part (lamps / pads / start + target …),
//                         the hints given, the clock (deadline), penalties, hints left, the 3 s rest, pings, who was seen when, who
//                         holds which seats (never a clue), the last event; at the end `result` (the answer of the lock in progress
//                         only on lights out).
//   rooms/{id}/secret/puzzle  { seed, lv, n } — the whole room is made again from it on every call (escape-gen is seeded); no client reads it.
//   rooms/{id}/hand/{login}   my seat(s), my share of the active lock only, my 🔑 tokens.
// One server clock that never pauses: deadline = start + limit − penalties (🥄 10:00 · 🥄🥄 12:00 · 🥄🥄🥄 14:00). Every action first
// checks it: past the deadline the room ends as lights out. 💡 3 a game, ≤ 2 a lock, −1:00 (the same hint twice costs once); a wrong
// answer −0:30 and a 3 s rest for the whole team. A player quiet ≥ 45 s (no beat / ping / move) can have their clues copied (`take`);
// 🏳 `resign` copies the leaver's clues to the one holding the fewest seats (then the host); the last one out ends the room.
// Takes its I/O as `deps` (cereal-act pattern).
const E = require('./escape-gen.js');
const SEATS = 4, MIN_PEOPLE = 2, HINTS = 3, PEN_X = 30, PEN_H = 60, REST_MS = 3000, AWAY_MS = 45000, PING_MS = 2000, PINGS = ['look', 'ok', 'stuck'];
function code(rand) { let s = ''; for (let i = 0; i < 4; i++) s += Math.floor(rand() * 10); return s; }
const clone = (x) => JSON.parse(JSON.stringify(x));

const made = new Map();   // the rooms of this instance, made again from the seed only when not here
function make(S) {
    const k = S.seed + ':' + S.lv + ':' + S.n;
    if (!made.has(k)) { if (made.size > 40) made.delete(made.keys().next().value); made.set(k, E.generate(S.seed, S.lv, S.n, {})); }
    return made.get(k);
}
/** a clue as its holder may see it: no `entry` (T4: which key glyph it is), no `id` (T7), no `need` */
function clean(c) { const o = {}; Object.keys(c).forEach((k) => { if (k !== 'need' && k !== 'entry' && k !== 'id') o[k] = c[k]; }); return clone(o); }
/** the shared part of lock k: what every phone sees */
function curOf(R, k) { const l = R.locks[k]; return { t: l.t, shared: clone(l.shared), hints: [], tried: null }; }
/** what the person `u` may read: their seats, their share of the active lock, their 🔑 tokens */
function handOf(R, G, u) {
    if (G.gone[u]) return { seats: [], at: G.at, t: null, clues: [], lines: [], tokens: [], gone: true };
    const seats = (G.own[u] || []).slice().sort((a, b) => a - b), l = R.locks[G.at];
    const tokens = [];
    R.locks.forEach((x, k) => { if (k < G.at && x.token && seats.includes(x.token.seat)) tokens.push({ lock: k, colour: x.token.colour, digit: x.token.digit, seat: x.token.seat }); });
    return { seats, at: G.at, t: l.t, clues: l.clues.filter((c) => seats.includes(c.seat)).map(clean), lines: seats.map((s) => ({ seat: s, lines: l.seats[s].lines.slice() })), tokens };
}
/** the T5 pattern a wrong ▸ Try made (shown on every phone, as in solo) */
function tried(l, ans) { let p = l.shared.start; l.clues.forEach((c) => { if (String(ans).charAt(c.sw) === '1') p ^= c.mask; }); return p; }

async function handle(request, deps, me) {
    const { db, HttpsError } = deps;
    const authUid = request.auth.uid, d = request.data || {}, now = deps.now;
    const fail = (c, msg) => { throw new HttpsError('failed-precondition', msg, { code: c }); };
    const bad = (msg) => { throw new HttpsError('invalid-argument', msg); };
    const rooms = db.collection('rooms');
    const lvOf = (x) => (x === 1 || x === 2 || x === 3 ? x : 2);

    if (d.action === 'create') {   // one open room per host; the host's 🥄 pick is the room's level
        const p = await me(), lv = lvOf(d.level);
        const open = await rooms.where('creatorAuth', '==', authUid).where('status', '==', 'lobby').limit(6).get();
        const mine = open.docs.filter((x) => x.data().game === 'escape')[0];
        if (mine) { if (mine.data().lv !== lv) await mine.ref.update({ lv, updatedAt: now }); return { roomId: mine.id, code: mine.data().code, name: p.name, existing: true, now }; }
        let c = null;
        for (let i = 0; i < 12 && !c; i++) { const t = code(deps.rand); if ((await rooms.where('code', '==', t).where('status', '==', 'lobby').limit(1).get()).empty) c = t; }
        if (!c) fail('code', 'Try again');
        const ref = rooms.doc();
        await ref.set({ game: 'escape', code: c, status: 'lobby', live: true, lv, creatorAuth: authUid, authUids: [authUid], players: { [authUid]: p }, order: [authUid],
            g: null, result: null, createdAt: now, updatedAt: now });
        return { roomId: ref.id, code: c, name: p.name, now };
    }
    if (d.action === 'join') {
        const c = String(d.code || '').replace(/\D/g, '');
        if (c.length !== 4) bad('code');
        const p = await me();
        const q = await rooms.where('code', '==', c).where('status', '==', 'lobby').limit(6).get();
        const doc = q.docs.filter((x) => x.data().game === 'escape')[0];
        if (!doc) {   // no joining after the start — but a player of that room gets it back (rule 23)
            const on = (await rooms.where('code', '==', c).where('status', '==', 'playing').limit(6).get()).docs.filter((x) => x.data().game === 'escape' && (x.data().authUids || []).includes(authUid))[0];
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
    const ref = rooms.doc(id), sref = ref.collection('secret').doc('puzzle'), href = (u) => ref.collection('hand').doc(u);
    return db.runTransaction(async (tx) => {
        const gs = await tx.get(ref);
        if (!gs.exists) fail('no-room', 'No such room');
        const room = gs.data();
        if (room.game !== 'escape') bad('game');
        if (!room.authUids.includes(authUid)) throw new HttpsError('permission-denied', 'Not your room');

        if (d.action === 'cancel') {
            if (room.status !== 'lobby' || room.creatorAuth !== authUid) fail('not-yours', 'Only the host closes a waiting room');
            tx.update(ref, { status: 'done', result: { win: null, reason: 'cancelled' }, updatedAt: now });
            return { ok: true, now };
        }
        if (d.action === 'start') {   // the whole room is made now, for n = the people in the room
            if (room.status !== 'lobby') fail('started', 'Already started');
            if (room.creatorAuth !== authUid) fail('not-host', 'Only the host starts');
            if (room.order.length < MIN_PEOPLE) fail('few', 'Wait for a friend');
            const n = room.order.length, S = { seed: Math.floor(deps.rand() * 2147483646) + 1, lv: lvOf(room.lv), n }, R = make(S);
            const seat = {}, own = {}, seen = {};
            room.order.forEach((u, s) => { seat[u] = s; own[u] = [s]; seen[u] = now; });
            const G = { lv: S.lv, n, limit: R.limit, startedAt: now, deadline: now + R.limit * 1000, pen: 0, at: 0, since: now, hintsLeft: HINTS, restUntil: 0,
                locks: R.locks.map((l) => ({ t: l.t, code: l.code, name: l.name, icon: l.icon, open: false, sec: 0, x: 0, h: 0, bang: false })),
                cur: curOf(R, 0), seat, own, seen, pings: {}, gone: {}, msg: null };
            tx.set(sref, S);
            room.order.forEach((u) => tx.set(href(u), handOf(R, G, u)));
            tx.update(ref, { status: 'playing', g: G, updatedAt: now });
            return { ok: true, now };
        }
        if (room.status !== 'playing') fail('not-playing', 'The game is over');
        const hs = await tx.get(sref);
        if (!hs.exists) fail('no-room', 'The room has no game');
        const R = make(hs.data()), G = clone(room.g), last = R.locks.length - 1;
        if (G.gone[authUid]) fail('left', 'You left this game');
        const team = () => room.order.filter((u) => !G.gone[u]);
        const writeHands = (who) => (who || room.order).forEach((u) => tx.set(href(u), handOf(R, G, u)));
        /** the clock ran out (also by a penalty): lights out, only the lock in progress shows its answer */
        function lightsOut() {
            const l = R.locks[G.at];
            G.locks[G.at].bang = true;
            tx.update(ref, { g: G, status: 'done', updatedAt: now, result: { win: 'l', reason: 'time', used: G.limit, team: team(), reveal: { lock: G.at, name: l.name, icon: l.icon, text: l.answerText } } });
            return { ok: true, over: true, win: 'l', now };
        }
        const save = (extra) => { tx.update(ref, { g: G, updatedAt: now }); return Object.assign({ ok: true, now }, extra || {}); };
        if (now >= G.deadline) return lightsOut();   // every action checks the room clock first
        G.seen[authUid] = now;

        if (d.action === 'beat') return save();
        if (d.action === 'claim') fail('early', 'There is still time');
        if (d.action === 'ping') {   // 👀 look at mine · ✅ got it · ❓ stuck — one a player per 2 s
            if (!PINGS.includes(d.k)) bad('k');
            const prev = G.pings[authUid];
            if (prev && now - prev.at < PING_MS) return { ok: true, slow: true, now };
            G.pings[authUid] = { k: d.k, at: now };
            return save();
        }
        if (d.action === 'try') {
            if (d.lock !== G.at) fail('moved', 'The lock already moved on');
            if (now < G.restUntil) fail('rest', 'Wait a moment');
            const ans = typeof d.answer === 'string' || typeof d.answer === 'number' ? String(d.answer).slice(0, 16) : '';
            if (!ans) bad('answer');
            const l = R.locks[G.at], row = G.locks[G.at];
            if (!E.check(l, ans)) {   // −0:30, a 3 s rest for the whole team; the answer is never said
                row.x++; G.pen += PEN_X; G.deadline -= PEN_X * 1000; G.restUntil = now + REST_MS;
                if (l.t === 'T5') G.cur.tried = tried(l, ans);
                G.msg = { k: 'x', by: authUid, lock: G.at, t: now };
                if (now >= G.deadline) return lightsOut();
                return save({ right: false });
            }
            row.open = true; row.sec = Math.max(0, Math.round((now - G.since) / 1000));
            if (G.at === last) {   // 🚪 the door: escaped — every player still in the room gets the team's time
                const used = Math.max(1, Math.round((now - G.startedAt) / 1000) + G.pen);
                G.msg = { k: 'door', by: authUid, lock: G.at, t: now };
                tx.update(ref, { g: G, status: 'done', updatedAt: now, result: { win: 'w', reason: 'door', used, team: team() } });
                return { ok: true, right: true, over: true, win: 'w', used, now };
            }
            const tok = l.token;
            G.msg = { k: 'open', by: authUid, lock: G.at, t: now, colour: tok ? tok.colour : null, tokSeat: tok ? tok.seat : null };
            G.at++; G.cur = curOf(R, G.at); G.since = now; G.restUntil = 0;
            writeHands();   // only the next lock's shares + the new 🔑
            return save({ right: true });
        }
        if (d.action === 'hint') {   // k = 1 or 2 on the active lock; the same k twice is a no-op (two taps cost once)
            if (d.lock !== G.at) fail('moved', 'The lock already moved on');
            const k = d.k, given = G.cur.hints.length;
            if (k !== 1 && k !== 2) bad('k');
            if (k <= given) return { ok: true, dup: true, now };
            if (k !== given + 1) bad('k');
            if (G.hintsLeft <= 0) fail('no-hints', 'No hints left');
            if (G.deadline - now < PEN_H * 1000) fail('late', 'Under 1:00 left');
            const h = R.locks[G.at].hints[given];
            G.cur.hints.push(clone({ k: h.k, text: h.text, tpl: h.tpl || null, seat: h.seat == null ? null : h.seat, reveal: h.reveal || null }));
            G.hintsLeft--; G.locks[G.at].h++; G.pen += PEN_H; G.deadline -= PEN_H * 1000;
            G.msg = { k: 'hint', by: authUid, lock: G.at, t: now };
            if (now >= G.deadline) return lightsOut();
            return save();
        }
        if (d.action === 'take') {   // ⤵ copy a quiet player's clues (≥ 45 s without a beat, ping or move); they keep them too
            const to = String(d.target || '');
            if (to === authUid || !room.order.includes(to)) bad('target');
            if (G.gone[to]) fail('left', 'That player left');
            if (now - (G.seen[to] || 0) < AWAY_MS) fail('early', 'They were here a moment ago');
            G.own[authUid] = [...new Set((G.own[authUid] || []).concat(G.own[to] || []))].sort((a, b) => a - b);
            G.msg = { k: 'take', by: authUid, of: to, lock: G.at, t: now };
            writeHands([authUid]);
            return save();
        }
        if (d.action === 'resign') {   // 🏳 my clues go to the one holding the fewest seats (then the host); the last one out ends it
            G.gone[authUid] = true;
            const mine = G.own[authUid] || [], left = team();
            G.own[authUid] = [];
            if (!left.length) {
                tx.update(ref, { g: G, status: 'done', updatedAt: now, result: { win: 'l', reason: 'left', used: G.limit, team: [] } });
                writeHands([authUid]);
                return { ok: true, over: true, now };
            }
            const fewest = Math.min(...left.map((u) => (G.own[u] || []).length));
            const cand = left.filter((u) => (G.own[u] || []).length === fewest), to = cand.includes(room.creatorAuth) ? room.creatorAuth : cand[0];
            G.own[to] = [...new Set((G.own[to] || []).concat(mine))].sort((a, b) => a - b);
            G.msg = { k: 'left', by: authUid, to, lock: G.at, t: now };
            writeHands([authUid, to]);
            return save();
        }
        bad('action');
    });
}

module.exports = { handle, handOf, clean, curOf, make, SEATS, MIN_PEOPLE, HINTS, PEN_X, PEN_H, REST_MS, AWAY_MS, PING_MS };
