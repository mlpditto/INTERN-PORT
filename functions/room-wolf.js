// 🐺 Werewolf with friends — the referee for game 'wolf' in the roomAct callable (owner 2026-12-02: every game gets 🌐 friends; Werewolf
// last). The rules are wolf-rules.js and the bots wolf-ai.js — the same files the 🤖 practice (public/wolf.js) and the Telegram bot run
// (functions/ copies, checked byte-for-byte by wolf-rules-check / room-wolf-check). The default deck only (🐺 🔮 🛡️ 🧪 👤), no 🎲 extras.
// 5–10 seats: the people in the room (2 or more) plus 🤖 the host adds at the start (🌆 / 🌙 / 🌕, the practice levels).
// A day: 🌙 night (🐺 vote a bite, 🔮 checks one, 🛡️ covers one) → 🧪 the witch sees the bite and may heal / poison → ☀️ day (each
// living player says one tag: 🤨 suspect · 👍 trust · 🔮 claim — the practice's chips, no free chat) → 🗳 vote (a tie = nobody) → night.
// What nobody may read sits in rooms/{id}/secret/deal: the roles, the night's picks, the bots' memory (checks, claims, what was said,
// votes) and the dice. The room shows the seats, who is dead (with their role), the tags, who has voted, the last night and the last
// vote; everyone's role at the end. rooms/{id}/hand/{login} holds my seat, my role, my wolf mates (and their bites tonight), my own 🔮
// checks, the bite when I am the 🧪 deciding. Bots act inside the same call. Out of time (anyone may `claim` after the deadline): a
// missing night pick = none, a missing vote = ⏭ skip, the day goes to the vote. 🏳 leaving turns that seat into a 🤖. Takes `deps`.
const W = require('./wolf-rules.js');
const AI = require('./wolf-ai.js');
const SEATS = 10, MIN_SEATS = 5, MIN_PEOPLE = 2;
const MS = { night: 60 * 1000, witch: 30 * 1000, day: 90 * 1000, vote: 45 * 1000 };
const TAGS = ['sus', 'trust', 'claim'];
function code(rand) { let s = ''; for (let i = 0; i < 4; i++) s += Math.floor(rand() * 10); return s; }
const clone = (x) => JSON.parse(JSON.stringify(x));
const sid = (s) => 's' + s, num = (id) => +String(id).slice(1);
/** a seeded generator kept in the secret (mulberry32): the game replays the same from the same seed */
function rngOf(G) { return function () { G.rs = (G.rs + 0x6D2B79F5) >>> 0; let t = G.rs; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** the bots' view of the game (wolf-ai.js reads these fields; g.bots lists the bot seats so the people are never played for) */
function aiView(G) {
    return { id: 'room' + G.seed, ids: G.ids, me: null, bots: G.ids.filter((id) => G.players[num(id)].bot), level: G.level, day: G.day, st: G.st,
        checks: G.checks, claims: G.claims, said: G.said, votes: G.votes };
}
const holder = (G, r) => W.withRole(G.st.roles, G.st.alive, r)[0] || null;
const isBot = (G, id) => !!G.players[num(id)].bot;
const people = (G) => G.ids.filter((id) => G.st.alive[id] && !isBot(G, id));

/** a new game: deal, then the first night */
function create(players, level, seed) {
    const n = players.length;
    if (n < MIN_SEATS || n > SEATS) throw new Error(MIN_SEATS + '–' + SEATS + ' seats');
    const G = { n, level, seed, rs: seed >>> 0, ids: players.map((p, s) => sid(s)), players: players.map((p) => ({ name: p.name, bot: !!p.bot })),
        day: 1, phase: 'night', st: null, checks: {}, claims: [], said: [], votes: [], picks: null, bite: null, tags: {}, ready: {}, voted: {}, ballot: {},
        deaths: [], lastNight: null, lastVote: null, winner: null };
    G.st = W.newState(W.deal(G.ids, W.defaultCounts(n), rngOf(G)));
    beginNight(G);
    return G;
}
function beginNight(G) {
    G.phase = 'night'; G.picks = { wolf: {} }; G.bite = null; G.tags = {}; G.ready = {}; G.voted = {}; G.ballot = {};
    botsNight(G); settle(G);
}
/** the bots' night picks that are still missing */
function botsNight(G) {
    const rng = rngOf(G), v = aiView(G), wv = AI.wolfVotes(v, rng);
    Object.keys(wv).forEach((b) => { if (!(b in G.picks.wolf)) G.picks.wolf[b] = wv[b]; });
    const seer = holder(G, 'seer'), guard = holder(G, 'guard');
    if (seer && isBot(G, seer) && !('seer' in G.picks)) { const t = AI.seerPick(v, seer, rng); G.picks.seer = t && !W.pickError(G.st, seer, 'seer', t) ? t : null; }
    if (guard && isBot(G, guard) && !('guard' in G.picks)) { const t = AI.guardPick(v, guard, rng); G.picks.guard = t && !W.pickError(G.st, guard, 'guard', t) ? t : null; }
}
/** who still has to act in this phase (people only; bots never wait) */
function waiting(G) {
    if (G.phase === 'night') {
        const out = [];
        people(G).forEach((id) => { const r = G.st.roles[id]; if ((r === 'wolf' && !(id in G.picks.wolf)) || (r === 'seer' && !('seer' in G.picks)) || (r === 'guard' && !('guard' in G.picks))) out.push(id); });
        return out;
    }
    if (G.phase === 'witch') { const w = holder(G, 'witch'); return w && !isBot(G, w) && !('heal' in G.picks) ? [w] : []; }
    if (G.phase === 'day') return people(G).filter((id) => !G.ready[num(id)]);
    if (G.phase === 'vote') return people(G).filter((id) => !G.voted[num(id)]);
    return [];
}
/** move on while nobody is waiting (bots act on the way) */
function settle(G) {
    for (let guard = 0; guard < 50 && G.phase !== 'end' && !waiting(G).length; guard++) step(G);
}
/** the phase is over (everyone acted, or the time ran out): the next one */
function step(G) {
    const rng = rngOf(G);
    if (G.phase === 'night') {
        G.bite = W.wolfTarget(G.picks.wolf, rng);
        const w = holder(G, 'witch');
        if (w && (G.st.witch.heal || G.st.witch.poison)) {
            if (isBot(G, w)) { const p = AI.witchPick(aiView(G), w, G.bite, rng); G.picks.heal = !!(p.heal && G.bite && !W.pickError(G.st, w, 'heal', G.bite)); G.picks.poison = p.poison && !W.pickError(G.st, w, 'poison', p.poison) ? p.poison : null; }
            else { G.phase = 'witch'; return; }
        }
        return endNight(G);
    }
    if (G.phase === 'witch') { if (!('heal' in G.picks)) { G.picks.heal = false; G.picks.poison = null; } return endNight(G); }
    if (G.phase === 'day') return toVote(G);
    if (G.phase === 'vote') return endVote(G);
}
function endNight(G) {
    const p = G.picks, seer = holder(G, 'seer'), guard = holder(G, 'guard');
    const picks = { bite: G.bite || null, guard: p.guard && guard && !W.pickError(G.st, guard, 'guard', p.guard) ? p.guard : null, seer: p.seer || null, heal: !!p.heal && !!G.bite, poison: p.poison || null };
    if (picks.seer && seer) { G.checks[seer] = G.checks[seer] || {}; G.checks[seer][picks.seer] = G.st.roles[picks.seer] === 'wolf'; }
    const r = W.resolveNight(G.st, picks);
    G.st = r.state;
    r.dead.forEach((id) => G.deaths.push({ s: num(id), day: G.day, how: 'night', role: G.st.roles[id] }));
    G.lastNight = r.dead.map(num);
    if (endIf(G)) return;
    G.phase = 'day'; G.tags = {}; G.ready = {};
    talk(G);
}
/** the bots say their tags (again after a person speaks: they re-read the table) */
function talk(G) {
    const t = AI.talk(aiView(G));
    t.claims.forEach((c) => G.claims.push(c));
    Object.keys(t.tags).forEach((b) => { G.tags[num(b)] = t.tags[b]; });
}
function toVote(G) {
    Object.keys(G.tags).forEach((s) => { const x = G.tags[s], b = sid(s); if (isBot(G, b) && x && (x.k === 'sus' || x.k === 'trust')) G.said.push({ day: G.day, by: b, k: x.k, t: x.t, soft: !!x.soft }); });
    G.phase = 'vote'; G.voted = {}; G.ballot = {};
    const bv = AI.votes(aiView(G));
    Object.keys(bv).forEach((b) => { G.ballot[b] = bv[b]; });
}
function endVote(G) {
    const v = Object.assign({}, G.ballot);
    people(G).forEach((id) => { if (!(id in v)) v[id] = 'skip'; });
    const r = W.tallyVotes(G.st, v);
    Object.keys(v).forEach((b) => G.votes.push({ day: G.day, by: b, t: v[b] }));
    const counts = {}; Object.keys(r.counts).forEach((k) => { counts[k === 'skip' ? 'skip' : num(k)] = r.counts[k]; });
    G.lastVote = { out: r.out ? num(r.out) : null, counts };
    if (r.out) { G.st = W.eliminate(G.st, r.out); G.deaths.push({ s: num(r.out), day: G.day, how: 'vote', role: G.st.roles[r.out] }); }
    if (endIf(G)) return;
    G.day++; beginNight(G);
}
function endIf(G) {
    const w = W.winner(G.st); if (!w) return false;
    G.phase = 'end'; G.winner = w; return true;
}
/** which seats won: the wolves, or everyone else */
function winners(G) { return G.ids.filter((id) => (G.st.roles[id] === 'wolf') === (G.winner === 'wolf')).map(num); }

/** what the game waits on; the clock restarts when this changes */
function waitKey(G) { return G.phase === 'end' ? 'end' : G.phase + ':' + G.day; }
/** split the full game into what everyone sees and what nobody reads */
function split(G) {
    const end = G.phase === 'end';
    const pub = { n: G.n, level: G.level, day: G.day, phase: G.phase, winner: G.winner,
        players: G.players.map((p, s) => { const id = sid(s), dead = !G.st.alive[id]; return { name: p.name, bot: !!p.bot, alive: !dead, role: dead || end ? G.st.roles[id] : null }; }),
        tags: clone(G.tags), ready: clone(G.ready), voted: clone(G.voted), deaths: clone(G.deaths), lastNight: G.lastNight ? G.lastNight.slice() : null, lastVote: G.lastVote ? clone(G.lastVote) : null,
        wins: end ? winners(G) : null, claims: G.claims.map((c) => ({ by: num(c.by), day: c.day, t: num(c.t), wolf: !!c.wolf })) };
    const secret = { seed: G.seed, rs: G.rs, ids: G.ids, st: clone(G.st), checks: clone(G.checks), claims: clone(G.claims), said: clone(G.said), votes: clone(G.votes),
        picks: clone(G.picks || {}), bite: G.bite || null, ballot: clone(G.ballot), bots: G.players.map((p) => !!p.bot) };
    return { pub, secret: JSON.parse(JSON.stringify(secret, (k, v) => (v === undefined ? null : v))) };
}
/** the full game again, from the room and the secret */
function join(pub, sec) {
    const G = { n: pub.n, level: pub.level, day: pub.day, phase: pub.phase, winner: pub.winner || null, seed: sec.seed, rs: sec.rs, ids: sec.ids.slice(),
        players: pub.players.map((p, s) => ({ name: p.name, bot: !!sec.bots[s] })), st: clone(sec.st), checks: clone(sec.checks || {}), claims: clone(sec.claims || []),
        said: clone(sec.said || []), votes: clone(sec.votes || []), picks: clone(sec.picks || { wolf: {} }), bite: sec.bite || null, ballot: clone(sec.ballot || {}),
        tags: clone(pub.tags || {}), ready: clone(pub.ready || {}), voted: clone(pub.voted || {}), deaths: clone(pub.deaths || []), lastNight: pub.lastNight, lastVote: pub.lastVote };
    G.picks.wolf = G.picks.wolf || {};
    ['seer', 'guard', 'heal', 'poison'].forEach((k) => { if (G.picks[k] === undefined) delete G.picks[k]; });
    return G;
}
/** what one seat may see beyond the room */
function handOf(G, s) {
    const id = sid(s), role = G.st.roles[id], out = { seat: s, role, day: G.day, phase: G.phase, alive: !!G.st.alive[id], mates: [], bites: null, checks: null, bite: null, potions: null, lastGuard: null, done: false };
    if (role === 'wolf') { out.mates = G.ids.filter((x) => x !== id && G.st.roles[x] === 'wolf').map(num); if (G.phase === 'night') { out.bites = {}; Object.keys(G.picks.wolf || {}).forEach((w) => { if (G.picks.wolf[w]) out.bites[num(w)] = num(G.picks.wolf[w]); }); } }
    if (role === 'seer') { out.checks = {}; Object.keys(G.checks[id] || {}).forEach((t) => { out.checks[num(t)] = G.checks[id][t]; }); }
    if (role === 'guard') out.lastGuard = G.st.lastGuard ? num(G.st.lastGuard) : null;
    if (role === 'witch') { out.potions = clone(G.st.witch); if (G.phase === 'witch') out.bite = G.bite ? num(G.bite) : null; }
    if (G.phase === 'night') out.done = role === 'wolf' ? id in (G.picks.wolf || {}) : role === 'seer' ? 'seer' in G.picks : role === 'guard' ? 'guard' in G.picks : true;
    if (G.phase === 'witch') out.done = role !== 'witch' || 'heal' in G.picks;
    if (G.phase === 'night' && role === 'seer' && G.picks.seer) out.seen = { t: num(G.picks.seer), wolf: G.st.roles[G.picks.seer] === 'wolf' };
    return out;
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
        const mine = open.docs.filter((x) => x.data().game === 'wolf')[0];
        if (mine) return { roomId: mine.id, code: mine.data().code, name: p.name, existing: true };
        let c = null;
        for (let i = 0; i < 12 && !c; i++) { const t = code(deps.rand); if ((await rooms.where('code', '==', t).where('status', '==', 'lobby').limit(1).get()).empty) c = t; }
        if (!c) fail('code', 'Try again');
        const ref = rooms.doc();
        await ref.set({ game: 'wolf', code: c, status: 'lobby', live: true, creatorAuth: authUid, authUids: [authUid], players: { [authUid]: p }, order: [authUid],
            g: null, wait: null, result: null, createdAt: now, updatedAt: now, turnDeadline: null });
        return { roomId: ref.id, code: c, name: p.name };
    }
    if (d.action === 'join') {
        const c = String(d.code || '').replace(/\D/g, '');
        if (c.length !== 4) bad('code');
        const p = await me();
        const q = await rooms.where('code', '==', c).where('status', '==', 'lobby').limit(6).get();
        const doc = q.docs.filter((x) => x.data().game === 'wolf')[0];
        if (!doc) fail('no-room', 'No open room with that code');
        return db.runTransaction(async (tx) => {
            const g = (await tx.get(doc.ref)).data();
            if (g.status !== 'lobby') fail('started', 'Already started');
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
        if (room.game !== 'wolf') bad('game');
        if (!room.authUids.includes(authUid)) throw new HttpsError('permission-denied', 'Not your room');

        if (d.action === 'cancel') {
            if (room.status !== 'lobby' || room.creatorAuth !== authUid) fail('not-yours', 'Only the host closes a waiting room');
            tx.update(ref, { status: 'done', result: { rank: [], reason: 'cancelled' }, updatedAt: now });
            return { ok: true };
        }
        /** write the new state: the room, the secret, every person's hand, the clock, the end */
        function save(G, order, extra) {
            const k = waitKey(G), s = split(G), up = Object.assign({ g: s.pub, wait: k, updatedAt: now }, extra || {});
            up.turnDeadline = k === 'end' ? null : k === room.wait && room.turnDeadline ? room.turnDeadline : now + MS[G.phase];
            if (G.phase === 'end') {
                const win = winners(G), rank = win.concat(G.ids.map(num).filter((s2) => win.indexOf(s2) < 0));
                Object.assign(up, { status: 'done', turnDeadline: null, result: { rank: rank.map((x) => order[x]), win: win.map((x) => order[x]), winner: G.winner, reason: 'score' } });
            }
            tx.set(sref, s.secret);
            order.forEach((u, seat) => { if (!/^bot\d+$/.test(u)) tx.set(href(u), handOf(G, seat)); });
            tx.update(ref, up);
            return { ok: true, done: G.phase === 'end' };
        }
        if (d.action === 'start') {   // the host fills the table to 5–10 seats with 🤖 at 🌆 1 / 🌙 2 / 🌕 3
            if (room.status !== 'lobby') fail('started', 'Already started');
            if (room.creatorAuth !== authUid) fail('not-host', 'Only the host starts');
            const level = d.level == null ? 2 : d.level, n = room.order.length, seats = d.seats == null ? Math.max(MIN_SEATS, n) : d.seats;
            if (![1, 2, 3].includes(level)) fail('bad-level', 'Bot level 1–3');
            if (n < MIN_PEOPLE) fail('few', 'Wait for ' + MIN_PEOPLE + ' players');
            if (!Number.isInteger(seats) || seats < Math.max(MIN_SEATS, n) || seats > SEATS) fail('bad-seats', MIN_SEATS + '–' + SEATS + ' seats');
            const order = room.order.slice(), players = Object.assign({}, room.players);
            for (let i = 1; order.length < seats; i++) { order.push('bot' + i); players['bot' + i] = { name: '🤖' + i, pic: '', bot: true }; }
            const G = create(order.map((u) => ({ name: players[u].name, bot: !!players[u].bot })), level, Math.floor(deps.rand() * 2147483646) + 1);
            room.wait = null;
            return save(G, order, { status: 'playing', order, players, botLevel: level });
        }
        if (room.status !== 'playing') fail('not-playing', 'The game is not on');
        const hs = await tx.get(sref);
        if (!hs.exists) fail('no-deal', 'The room has no game');
        const order = room.order, seat = order.indexOf(authUid), G = join(room.g, hs.data()), my = sid(seat);
        const mine = () => { if (G.players[seat].bot) fail('left', 'You left this game'); if (!G.st.alive[my]) fail('dead', 'You are out'); };
        const seatArg = (x) => { if (!Number.isInteger(x) || x < 0 || x >= G.n) bad('target'); return sid(x); };

        if (d.action === 'night') {   // 🐺 bite / 🔮 check / 🛡️ cover: { target: seat }
            mine();
            if (G.phase !== 'night') fail('not-now', 'Not at night');
            const role = G.st.roles[my], t = seatArg(d.target);
            if (role !== 'wolf' && role !== 'seer' && role !== 'guard') fail('no-power', 'Nothing to do tonight');
            const done = role === 'wolf' ? my in G.picks.wolf : role in G.picks;
            if (done) fail('done', 'Already chosen tonight');
            const e = W.pickError(G.st, my, role, t);
            if (e) fail('bad-pick', e);
            if (role === 'seer' && (G.checks[my] || {})[t] !== undefined) fail('bad-pick', 'checked');
            if (role === 'wolf') G.picks.wolf[my] = t; else G.picks[role] = t;
            settle(G);
            return save(G, order);
        }
        if (d.action === 'witch') {   // 🧪 { heal: bool, poison: seat|null }
            mine();
            if (G.phase !== 'witch' || G.st.roles[my] !== 'witch') fail('not-now', 'Not your turn');
            const heal = !!d.heal, poison = d.poison == null ? null : seatArg(d.poison);
            if (heal && (!G.bite || W.pickError(G.st, my, 'heal', G.bite))) fail('bad-pick', 'heal');
            if (poison && W.pickError(G.st, my, 'poison', poison)) fail('bad-pick', 'poison');
            G.picks.heal = heal; G.picks.poison = poison;
            settle(G);
            return save(G, order);
        }
        if (d.action === 'say') {   // ☀️ one tag a day (a new one replaces it): { k: sus|trust|claim, target, wolf }
            mine();
            if (G.phase !== 'day') fail('not-now', 'Not in the day');
            const k = d.k, t = seatArg(d.target);
            if (TAGS.indexOf(k) < 0) bad('k');
            if (t === my || !G.st.alive[t]) fail('bad-pick', 'target');
            G.said = G.said.filter((x) => !(x.by === my && x.day === G.day));
            G.claims = G.claims.filter((x) => !(x.by === my && x.day === G.day));
            if (k === 'claim') {
                const real = G.st.roles[my] === 'seer' && G.checks[my] && (t in G.checks[my]) && G.checks[my][t] === !!d.wolf;
                G.claims.push({ by: my, day: G.day, t, wolf: !!d.wolf, fake: !real });
                G.tags[seat] = { k: 'claim', t, wolf: !!d.wolf };
            } else { G.said.push({ day: G.day, by: my, k, t }); G.tags[seat] = { k, t }; }
            talk(G);
            return save(G, order);
        }
        if (d.action === 'ready') {   // ☀️ I am done talking (everyone ready = the vote; the host may move on any time)
            mine();
            if (G.phase !== 'day') fail('not-now', 'Not in the day');
            G.ready[seat] = true;
            settle(G);
            return save(G, order);
        }
        if (d.action === 'next') {   // the host: ☀️ → 🗳 now
            if (room.creatorAuth !== authUid) fail('not-host', 'Only the host goes on');
            if (G.phase !== 'day') fail('not-now', 'Only in the day');
            step(G); settle(G);
            return save(G, order);
        }
        if (d.action === 'vote') {   // 🗳 { target: seat | 'skip' }
            mine();
            if (G.phase !== 'vote') fail('not-now', 'Not voting now');
            if (G.voted[seat]) fail('done', 'Already voted');
            const t = d.target === 'skip' ? 'skip' : seatArg(d.target);
            if (t !== 'skip' && (t === my || !G.st.alive[t])) fail('bad-pick', 'target');
            G.ballot[my] = t; G.voted[seat] = true;
            settle(G);
            return save(G, order);
        }
        if (d.action === 'claim') {   // the time ran out: the phase ends without the missing picks / votes
            if (!room.turnDeadline || now < room.turnDeadline) fail('early', 'They still have time');
            if (G.phase === 'end') fail('not-now', 'Over');
            step(G); settle(G);
            return save(G, order);
        }
        if (d.action === 'resign') {   // 🏳 my seat turns into a 🤖 and the game goes on; nobody left → it ends
            const players = Object.assign({}, room.players, { [authUid]: Object.assign({}, room.players[authUid], { left: true }) });
            G.players[seat].bot = true;
            if (!G.players.some((p) => !p.bot)) {
                tx.update(ref, { status: 'done', turnDeadline: null, players, updatedAt: now, result: { rank: [], reason: 'left' } });
                return { ok: true, done: true };
            }
            if (G.phase === 'night') botsNight(G);
            if (G.phase === 'vote' && !(my in G.ballot) && G.st.alive[my]) { const bv = AI.votes(aiView(G)); if (bv[my]) G.ballot[my] = bv[my]; }
            if (G.phase === 'day') talk(G);
            settle(G);
            return save(G, order, { players });
        }
        bad('action');
    });
}

module.exports = { handle, create, step, settle, waiting, split, join, handOf, waitKey, winners, aiView, MS, SEATS, MIN_SEATS, MIN_PEOPLE };
