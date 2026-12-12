// 👥 Friends rooms: guests + the host's ✕ (docs/features/room-guest-kick.md). Shared by every scripts/room-*-check.cjs: run against
// the same roomAct handler and in-memory Firestore that check already uses. Proves, for one game:
//   · a LINE user with a user_auth_links doc but no users doc creates and joins as a guest (name from the link, trimmed, ≤ 20,
//     'Guest' when empty; https pictures only; px ''; guest: true) · no link at all → permission-denied
//   · kick: only the host, only in the waiting room, never the host, only someone in the room; the player leaves authUids / order /
//     players and goes into kicked · a kicked uid cannot join again ('kicked') nor act on the room
// Not a test by itself (CI runs *-qa.cjs and *-check.cjs only).
const assert = require('node:assert/strict');

/** opts: { R, db, HttpsError, game, now, rand, start(callAs, roomId) → Promise (the host starts the game; optional), tag,
    seats: 2 (♟ a 2-seat duel room: the third person is refused 'full', P joins only after the guest is removed) } */
async function kickChecks(o) {
  const tag = o.tag || o.game, A = (x) => 'kk' + tag + x;   // auth uids of the people made here
  const deps = { db: o.db, HttpsError: o.HttpsError, now: o.now, rand: o.rand };
  const callAs = (x, data) => o.R.handle({ auth: { uid: A(x) }, data: Object.assign({ game: o.game }, data) }, deps);
  const refused = async (p, c) => { try { await p; } catch (e) { assert.equal((e.details && e.details.code) || e.code, c); return; } assert.fail('expected ' + c); };
  const pub = (id) => o.db.store.get('rooms/' + id);
  // H host, P R players (registered) · G guest (link only, long padded name, http picture) · Q guest with no name · N no link at all
  for (const x of ['H', 'P', 'R']) { o.db.store.set('user_auth_links/' + A(x), { effectiveUserId: 'U' + A(x), verified: true, verifiedUserId: 'U' + A(x) }); o.db.store.set('users/U' + A(x), { nickName: 'N' + x }); }
  o.db.store.set('user_auth_links/' + A('G'), { effectiveUserId: 'U' + A('G'), verified: true, verifiedUserId: 'U' + A('G'), displayName: '   Guestina Longname The Third  ', pictureUrl: 'http://not-https/x.png' });
  o.db.store.set('user_auth_links/' + A('Q'), { effectiveUserId: 'U' + A('Q'), verified: true, verifiedUserId: 'U' + A('Q'), displayName: '  ', pictureUrl: 'https://ok/q.png' });

  // no link → permission-denied (create and join)
  await refused(callAs('N', { action: 'create' }), 'permission-denied');
  await refused(callAs('N', { action: 'join', code: '1234' }), 'permission-denied');

  // a guest creates a room
  const gr = await callAs('Q', { action: 'create' });
  let g = pub(gr.roomId), me = o.game === 'bw' ? g.players.a : g.players[A('Q')];
  assert.equal(me.guest, true); assert.equal(me.name, 'Guest'); assert.equal(me.pic, 'https://ok/q.png'); assert.equal(me.px, '');
  assert.equal(g.creatorAuth, A('Q'));
  await callAs('Q', { action: 'cancel', roomId: gr.roomId });

  // the host's room; a guest joins
  const c = await callAs('H', { action: 'create' });
  await callAs('G', { action: 'join', code: c.code });
  g = pub(c.roomId);
  const gp = o.game === 'bw' ? g.players.b : g.players[A('G')];
  assert.equal(gp.guest, true, 'joined as a guest'); assert.equal(gp.name, 'Guestina Longname Th'); assert.equal(gp.name.length, 20); assert.equal(gp.pic, '', 'http picture dropped'); assert.equal(gp.px, '');
  assert.ok(g.authUids.includes(A('G')));
  if (o.game === 'bw') {   // ⚫⚪ the second player starts the game at once: there is never anyone to remove in the waiting room
    assert.equal(g.status, 'playing');
    await refused(callAs('H', { action: 'kick', roomId: c.roomId, target: A('G') }), 'started');
    const c2 = await callAs('P', { action: 'create' });
    await refused(callAs('P', { action: 'kick', roomId: c2.roomId, target: A('P') }), 'host');
    await refused(callAs('P', { action: 'kick', roomId: c2.roomId, target: A('G') }), 'not-in-room');
    await refused(callAs('G', { action: 'kick', roomId: c2.roomId, target: A('P') }), 'permission-denied');
    o.db.store.set('rooms/' + c2.roomId, Object.assign(pub(c2.roomId), { kicked: [A('G')] }));   // as if removed
    await refused(callAs('G', { action: 'join', code: c2.code }), 'kicked');
    await callAs('P', { action: 'cancel', roomId: c2.roomId });
    return;
  }
  const two = o.seats === 2;
  if (two) { await refused(callAs('P', { action: 'join', code: c.code }), 'full'); assert.equal(pub(c.roomId).order.length, 2); }
  else {
    await callAs('P', { action: 'join', code: c.code }); await callAs('R', { action: 'join', code: c.code });   // R: 🌙 needs 3 people to start
    assert.equal(pub(c.roomId).order.length, 4);
  }

  // refusals in the waiting room
  if (!two) await refused(callAs('P', { action: 'kick', roomId: c.roomId, target: A('G') }), 'not-host');
  await refused(callAs('G', { action: 'kick', roomId: c.roomId, target: A('H') }), 'not-host');
  await refused(callAs('H', { action: 'kick', roomId: c.roomId, target: A('H') }), 'host');
  await refused(callAs('H', { action: 'kick', roomId: c.roomId, target: A('N') }), 'not-in-room');
  await refused(callAs('N', { action: 'kick', roomId: c.roomId, target: A('G') }), 'permission-denied');
  await refused(o.R.handle({ auth: { uid: A('H') }, data: { game: o.game === 'secret' ? 'count' : 'secret', action: 'kick', roomId: c.roomId, target: A('G') } }, deps), 'invalid-argument');
  await refused(callAs('H', { action: 'kick', roomId: c.roomId }), 'invalid-argument');

  // the host removes the guest
  await callAs('H', { action: 'kick', roomId: c.roomId, target: A('G') });
  g = pub(c.roomId);
  assert.equal(g.status, 'lobby');
  const rest = two ? [A('H')] : [A('H'), A('P'), A('R')];
  assert.deepEqual(g.authUids, rest); assert.deepEqual(g.order, rest);
  assert.equal(g.players[A('G')], undefined); assert.deepEqual(g.kicked, [A('G')]);
  if (two) await callAs('P', { action: 'join', code: c.code });   // the freed seat
  assert.ok(pub(c.roomId).players[A('P')]);
  await refused(callAs('G', { action: 'join', code: c.code }), 'kicked');
  await refused(callAs('G', { action: 'cancel', roomId: c.roomId }), 'permission-denied');
  await refused(callAs('H', { action: 'kick', roomId: c.roomId, target: A('G') }), 'not-in-room');

  // after the start: nobody can be removed
  if (o.start) {
    await o.start((x, data) => callAs(x, data), c.roomId, 'H');
    assert.equal(pub(c.roomId).status, 'playing');
    await refused(callAs('H', { action: 'kick', roomId: c.roomId, target: A('P') }), 'started');
    await refused(callAs('G', { action: 'join', code: c.code }), 'no-room');
  } else {
    await callAs('H', { action: 'cancel', roomId: c.roomId });
  }
}

module.exports = { kickChecks };
