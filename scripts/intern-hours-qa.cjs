// V102.49: internship hours from the MLP time clock — pairing, name link, sync writes,
// the User Hub hours bar and the ⏱ setter.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { sumInternHours, timeIdsByName, syncInternHours } = require('../functions/intern-hours.js');

const t = s => new Date(s + '+07:00');
const logs = [
    { type: 'เข้างาน', timestamp: t('2026-09-30T08:59:39') },
    { type: 'ออกงาน', timestamp: t('2026-09-30T18:38:31') }, // 9.65 h, as the time dashboard shows
    { type: 'เข้างาน', timestamp: t('2026-09-29T09:00:00') }, // never clocked out → 0
    { type: 'ออกงาน', timestamp: t('2026-09-28T17:00:00') }, // lone clock-out → 0
    { type: 'เข้างาน', timestamp: t('2026-09-01T00:30:00') }, // Bangkok 09-01 = UTC 08-31
    { type: 'ออกงาน', timestamp: t('2026-09-01T02:30:00') }
];
const totals = (...a) => { const { total, days } = sumInternHours(logs, ...a); return { total, days }; };
// V102.190: total = CREDITED hours — per day (clock span − 1 h break) capped at 8 h; onSite = the raw span
assert.deepEqual(totals('', ''), { total: 9, days: 2 }, '9.65 h day → 8 (capped), 2 h day → 1 (break), open day → 0');
assert.deepEqual(totals('2026-09-02', '2026-09-30'), { total: 8, days: 1 });
assert.deepEqual(totals('2026-09-01', '2026-09-01'), { total: 1, days: 1 });
assert.equal(sumInternHours(logs, '', '').onSite, 11.65, 'onSite keeps the raw clock span (9.65 + 2)');

// V102.117: the day-by-day list behind the admin popup — newest first, Bangkok clock times,
// an unclosed clock-in shows as a null clock-out (0 h), a lone clock-out leaves no row.
assert.deepEqual(sumInternHours(logs, '', '').daily, [
    { d: '2026-09-30', h: 9.65, c: 8, s: [{ i: '08:59', o: '18:38' }] },
    { d: '2026-09-29', h: 0, c: 0, s: [{ i: '09:00', o: null }] },
    { d: '2026-09-01', h: 2, c: 1, s: [{ i: '00:30', o: '02:30' }] }
]);
assert.deepEqual(sumInternHours([
    { type: 'เข้างาน', timestamp: t('2026-10-01T09:10:00') }, { type: 'ออกงาน', timestamp: t('2026-10-01T12:00:00') },
    { type: 'เข้างาน', timestamp: t('2026-10-01T13:00:00') }, { type: 'ออกงาน', timestamp: t('2026-10-01T17:05:00') },
    { type: 'เข้างาน', timestamp: t('2026-10-02T08:00:00') }, { type: 'เข้างาน', timestamp: t('2026-10-02T09:00:00') }
], '', '').daily, [
    { d: '2026-10-02', h: 0, c: 0, s: [{ i: '08:00', o: null }, { i: '09:00', o: null }] },
    { d: '2026-10-01', h: 6.92, c: 5.92, s: [{ i: '09:10', o: '12:00' }, { i: '13:00', o: '17:05' }] }
], 'lunch break = two segments; a repeated clock-in leaves the first one open');

// V102.186: Firestore refuses an array directly inside an array. V102.117 stored daily[].s as [['08:59','18:38']] and every
// sync failed with "3 INVALID_ARGUMENT: Property internHours contains an invalid nested entity" (admin toast "Sync failed: INTERNAL").
const hasNestedArray = v => Array.isArray(v) ? v.some(x => Array.isArray(x) || hasNestedArray(x)) : (v && typeof v === 'object' ? Object.values(v).some(hasNestedArray) : false);
assert.equal(hasNestedArray(sumInternHours(logs, '', '')), false, 'the stored daily list contains no array inside an array');
assert.equal(hasNestedArray([[1]]), true, 'the guard itself catches a nested array');

// V102.190 credit rule: span − 1 h break, floored at 0, capped at 8
const day = (a, b) => sumInternHours([{ type: 'เข้างาน', timestamp: t('2026-10-05T' + a + ':00') }, { type: 'ออกงาน', timestamp: t('2026-10-05T' + b + ':00') }], '', '').daily[0];
assert.equal(day('09:00', '18:00').c, 8, '9 h on site → 8 counted');
assert.equal(day('08:58', '19:03').c, 8, '10.1 h on site → capped at 8');
assert.equal(day('09:00', '17:00').c, 7, '8 h on site → 7 counted (the 1 h break is taken off)');
assert.equal(day('09:00', '09:40').c, 0, 'under the break → 0, never negative');
assert.equal(day('09:00', '13:00').c, 3, 'a half day: 4 h − 1 h break');
assert.equal(require('../functions/intern-hours.js').BREAK_H, 1); assert.equal(require('../functions/intern-hours.js').DAY_H, 8);

const doc = (id, d) => ({ id, data: () => d });
const ids = timeIdsByName([doc('a', { name: 'ณัชชา  โคตรบุปผา', lineUserId: 'U1' }), doc('b', { name: 'X' }), doc('c', { name: 'X' })]);
assert.equal(ids.get('ณัชชา โคตรบุปผา'), 'U1', 'whitespace-insensitive name link');
assert.equal(ids.get('X'), null, 'a shared name links nobody');

const writes = {};
const mkDb = cols => ({ collection: c => ({
    where: (f, op, v) => ({ get: async () => ({ docs: cols[c].filter(x => op === '>' ? x.d[f] > v : x.d[f] === v)
        .map(x => ({ id: x.id, data: () => x.d, ref: { update: async u => { writes[x.id] = u; } } })) }) }),
    get: async () => ({ docs: cols[c].map(x => ({ id: x.id, data: () => x.d })) })
}) });
const db = mkDb({ users: [
    { id: 'bua', d: { internHoursTarget: 280, fullName: 'ณัชชา โคตรบุปผา', timeNameApproved: 'ณัชชา  โคตรบุปผา', startDate: '2026-09-02', endDate: '2026-10-15' } },
    { id: 'nt', d: { internHoursTarget: 280, fullName: 'อชิมา ห้องหิรัญ', timeName: 'ไม่มีคนนี้', timeNameApproved: 'ไม่มีคนนี้' } },
    // V102.754 approval (made-up people): a link that already works is approved as-is on the first run (migration) …
    { id: 'old', d: { internHoursTarget: 100, fullName: 'ณัชชา โคตรบุปผา', internHours: { status: 'ok', total: 40, timeUserId: 'U1' } } },
    // … but not a name changed between deploy and that first run (it now points at another clock person than the hours it counted)
    { id: 'mid', d: { internHoursTarget: 100, fullName: 'Test Intern C', timeName: 'ณัชชา โคตรบุปผา', internHours: { status: 'ok', total: 24, timeUserId: 'U7' } } },
    // … a new name nobody approved yet, and a name changed after approval, wait ('pending') and keep their hours
    { id: 'new', d: { internHoursTarget: 100, fullName: 'Test Intern A' } },
    { id: 'chg', d: { internHoursTarget: 100, fullName: 'Test Intern B', timeName: 'ณัชชา โคตรบุปผา', timeNameApproved: 'Test Intern B', internHours: { status: 'ok', total: 32 } } },
    { id: 'joey', d: { fullName: 'ไม่ได้ตั้งเป้า' } }
] });
const timeDb = mkDb({
    users: [{ id: 'd1', d: { name: 'ณัชชา โคตรบุปผา', lineUserId: 'U1' } }],
    attendance: logs.map((l, i) => ({ id: 'a' + i, d: { userId: 'U1', type: l.type, timestamp: { toDate: () => l.timestamp } } }))
        .concat([{ id: 'pending', d: { userId: 'U1', type: 'เข้างาน', timestamp: null } }])
});

(async () => {
    const res = await syncInternHours(db, timeDb, { serverTimestamp: () => 'NOW' });
    assert.equal(res.synced, 2);
    assert.deepEqual(writes.bua, { internHours: { status: 'ok', total: 8, onSite: 9.65, days: 1, daily: [
        { d: '2026-09-30', h: 9.65, c: 8, s: [{ i: '08:59', o: '18:38' }] }, { d: '2026-09-29', h: 0, c: 0, s: [{ i: '09:00', o: null }] }
    ], timeUserId: 'U1', syncedAt: 'NOW' } }, 'only days inside the period count; the list rides along');

    assert.deepEqual(writes.nt, { 'internHours.status': 'no-match', 'internHours.syncedAt': 'NOW' });
    assert.equal(writes.joey, undefined, 'no goal → not synced');
    // V102.754 (owner 2026-12-16): hours count only for the name an admin approved
    assert.equal(writes.old.timeNameApproved, 'ณัชชา โคตรบุปผา', 'migration: a working link (status ok, never approved) is approved as-is');
    assert.equal(writes.old.internHours.status, 'ok', '… and keeps counting — nobody loses hours on the switch');
    assert.deepEqual(writes.mid, { 'internHours.status': 'pending', 'internHours.syncedAt': 'NOW' }, 'migration does not approve a name changed before the first run');
    assert.deepEqual(writes.new, { 'internHours.status': 'pending', 'internHours.syncedAt': 'NOW' }, 'a new name waits for an admin, nothing counted');
    assert.deepEqual(writes.chg, { 'internHours.status': 'pending', 'internHours.syncedAt': 'NOW' }, 'a name changed after approval (to someone else\'s clock) counts nothing; total is not overwritten');
    assert.equal(res.results.find(r => r.id === 'chg').status, 'pending');
    assert.equal(writes.bua.timeNameApproved, undefined, 'an approved user gets no extra write');

    // 🔄 in the popup: one user only, and the reply carries that user's day list.
    Object.keys(writes).forEach(k => delete writes[k]);
    const one = await syncInternHours(db, timeDb, { serverTimestamp: () => 'NOW' }, 'bua');
    assert.equal(one.results.length, 1);
    assert.equal(one.results[0].id, 'bua');
    assert.equal(one.results[0].daily.length, 2);
    assert.equal(writes.nt, undefined, 'other interns untouched by a single-user sync');
    assert.equal(res.results.find(r => r.id === 'bua').daily, undefined, 'full sync replies stay small');

    // V102.754 rules: an intern can no longer write internHours / decayLastDate / timeNameApproved (create or update); admins still can
    const rules = fs.readFileSync('firestore.rules', 'utf8').replace(/\r/g, '');
    const usersRule = rules.slice(rules.indexOf('    match /users/{userId} {'), rules.indexOf('    // 2. Works'));
    const createKeys = usersRule.match(/allow create: if isAdmin\(\) \|\| \(isSelfOrLinked\(userId\)\s*&& !request\.resource\.data\.keys\(\)\.hasAny\(\[([^\]]+)\]/)[1];
    const updateKeys = usersRule.match(/allow update: if isAdmin\(\) \|\| \(isSelfOrLinked\(userId\)\s*&& !request\.resource\.data\.diff\(resource\.data\)\.affectedKeys\(\)\.hasAny\(\[([^\]]+)\]/)[1];
    for (const k of ['internHours', 'decayLastDate', 'timeNameApproved']) {
        assert.ok(createKeys.includes(`'${k}'`), k + ' blocked on create');
        assert.ok(updateKeys.includes(`'${k}'`), k + ' blocked on update');
    }
    assert.ok(!/'timeName'|'internHoursTarget'/.test(updateKeys), 'the intern still sets the goal once and the time-clock name');
    // nothing on the intern page writes the locked fields (its writes would fail)
    const idx = fs.readFileSync('public/index.html', 'utf8');
    assert.ok(!/(internHours|decayLastDate|timeNameApproved)\s*[:=][^=]/.test(idx.replace(/me\.internHours \|\| \{\}|ih = me\.internHours/g, '').replace(/^\s*\/\/.*$/gm, '').replace(/upd\.internHoursTarget = goal|window\.myUserDoc\.internHoursTarget = upd\.internHoursTarget|upd\.internHoursTarget/g, '')), 'the intern page writes no locked field');

    const html = fs.readFileSync('public/admin.html', 'utf8');
    assert.match(html, /\['⏱', 'Internship hours…', \(\) => setInternHours\(uid\)\]/, '⋯ menu item');
    const block = html.slice(html.indexOf("                    let daysRemainingHtml = '', _tl = null;"), html.indexOf('                    const userCode = d.enrollmentCode'))   // V102.181: from the days block — hoursHtml folds into it when dates exist;
    const bar = d => { const c = { d, escapeHtml: s => String(s) }; vm.createContext(c); vm.runInContext(block + '\nthis.out = hoursHtml;', c); return c.out; };
    assert.equal(bar({ id: 'j' }), '', 'no goal → no bar');
    const ok = bar({ id: 'bua', internHoursTarget: 280, internHours: { status: 'ok', total: 151.13, days: 17 } });
    assert.match(ok, /<b style="color:#2563eb;">151\.1<\/b> \/ 280 h/);
    assert.match(ok, /width:54%/);
    assert.match(bar({ id: 'x', internHoursTarget: 100, internHours: { status: 'ok', total: 120, days: 14 } }), /width:100%.*#16a34a/s, 'goal reached → full green');
    const broken = bar({ id: 'nt', internHoursTarget: 280, internHours: { status: 'no-match', total: 50 } });
    assert.match(broken, /title="Name not found in the time clock/);
    assert.match(broken, /⚠ <b[^>]*>0\.0<\/b>/, 'stale total hidden when the link breaks');

    // V102.117: the day-by-day popup renders from internHours.daily.
    const pfn = html.slice(html.indexOf('        function closeInternHoursPopup()'), html.indexOf('        function openInternHoursDetail('));
    const pop = { innerHTML: '', remove() {}, querySelector: () => ({}) };
    const pc = { usersData: [{ id: 'bua', internHoursTarget: 280, internHours: { status: 'ok', total: 9.65, days: 1,
        daily: [{ d: '2026-09-30', h: 9.65, s: [{ i: '08:59', o: '18:38' }] }, { d: '2026-09-29', h: 0, s: [{ i: '09:00', o: null }] }] } }],
        document: { getElementById: () => pop }, window: {}, escapeHtml: x => String(x) };
    vm.createContext(pc); vm.runInContext(pfn, pc); pc.renderInternHoursPopup('bua');
    assert.match(pop.innerHTML, /9\.7 \/ 280 h · 1 days/);
    assert.match(pop.innerHTML, /08:59 – 18:38/);
    assert.match(pop.innerHTML, /09:00 – ⚠/, 'unclosed clock-in is flagged');
    assert.match(pop.innerHTML, /no clock-out = 0 h/);
    // V102.190: credited / on-site per day, the count rule under the head, legacy rows (no `c`) keep the single number
    pc.usersData[0].internHours = { status: 'ok', total: 16, onSite: 19.1, days: 2, daily: [
        { d: '2026-09-30', h: 9.65, c: 8, s: [{ i: '08:59', o: '18:38' }] }, { d: '2026-09-29', h: 5.5, c: 4.5, s: [{ i: '09:00', o: '14:30' }] }, { d: '2026-09-28', h: 9.2, s: [{ i: '09:00', o: '18:12' }] }] };
    pc.renderInternHoursPopup('bua');
    assert.match(pop.innerHTML, /16\.0 \/ 280 h · 2 days/, 'the head shows the CREDITED total');
    assert.match(pop.innerHTML, /counted: clock span − 1 h break, max 8 h\/day · 19\.1 h on site/, 'the rule + the on-site total sit under the head');
    assert.match(pop.innerHTML, /color:#16a34a;[^>]*>8<\/span><span[^>]*> \/ 9\.7<\/span>/, 'a full day: 8 (green) / 9.7 on site');
    assert.match(pop.innerHTML, /color:#ea580c;[^>]*>4\.5<\/span><span[^>]*> \/ 5\.5<\/span>/, 'a short day: 4.5 (orange) / 5.5');
    assert.ok(/>9\.2<\/span><\/div>/.test(pop.innerHTML) && !/ \/ 9\.2</.test(pop.innerHTML), 'a row synced before V102.190 keeps the single number');
    pc.usersData[0].internHours.daily = undefined;
    pc.renderInternHoursPopup('bua');
    assert.match(pop.innerHTML, /No day-by-day list yet/, 'before the first new-style sync');
    // V102.754: pending → the name + ✅ Approve; the hours already synced still show; the row tip asks to approve
    pc.usersData[0] = { id: 'bua', internHoursTarget: 280, fullName: 'Test  Intern A', internHours: { status: 'pending', total: 32, days: 4 } };
    pc.renderInternHoursPopup('bua');
    assert.match(pop.innerHTML, /⏳ Time-clock name waiting for approval/);
    assert.match(pop.innerHTML, />Test Intern A<\/div><button type="button" id="ih-approve"[^>]*>✅ Approve name<\/button>/, 'normalised name + approve button');
    assert.match(pop.innerHTML, /32\.0 \/ 280 h · 4 days/, 'hours kept while pending');
    pc.usersData[0].internHours.status = 'ok'; pc.renderInternHoursPopup('bua');
    assert.ok(!/ih-approve/.test(pop.innerHTML), 'no approve button once approved');
    const pend = bar({ id: 'p', internHoursTarget: 100, internHours: { status: 'pending', total: 32 } });
    assert.match(pend, /title="Time-clock name waiting for your approval — tap to approve"/);
    assert.match(pend, /⚠ <b[^>]*>32\.0<\/b>/, 'pending keeps the synced hours visible, with ⚠');
    // approve click: writes timeNameApproved = the shown name, then syncs this one user
    {
        const upd = [], calls = [], pop2 = { innerHTML: '', remove() {}, _h: {}, querySelector(sel) { return this._h[sel] || (this._h[sel] = {}); } };
        const c2 = { usersData: [{ id: 'bua', internHoursTarget: 280, fullName: 'Test Intern A', internHours: { status: 'pending', total: 32, days: 4 } }],
            document: { getElementById: () => pop2 }, window: { _ihPopupUid: 'bua' }, escapeHtml: x => String(x), showToast: () => {},
            db: { collection: () => ({ doc: () => ({ update: async u => upd.push(u) }) }) },
            adminApp: { functions: () => ({ httpsCallable: n => async a => { calls.push([n, a]); return { data: { results: [{ id: 'bua', status: 'ok', total: 40, days: 5, daily: [] }] } }; } }) } };
        vm.createContext(c2); vm.runInContext(pfn, c2); c2.renderInternHoursPopup('bua');
        await pop2._h['#ih-approve'].onclick({ currentTarget: {} });
        assert.deepEqual(JSON.parse(JSON.stringify(upd)), [{ timeNameApproved: 'Test Intern A' }], 'approve writes the approved name');
        assert.deepEqual(JSON.parse(JSON.stringify(calls)), [['syncInternHoursNow', { uid: 'bua' }]], 'then syncs just this intern');
        assert.match(pop2.innerHTML, /40\.0 \/ 280 h · 5 days/, 'popup redraws with the counted hours');
    }

    // ⏱ setter: goal + name; the name is only stored when it differs from fullName.
    const fn = html.slice(html.indexOf('        async function setInternHours('), html.indexOf('        // V98.57: log a Work submission'));
    const run = async (answers, user, callRes) => {
        const updates = [], toasts = [], alerts = [];
        const c = {
            usersData: [user], prompt: () => answers.shift(), alert: m => alerts.push(m), showToast: m => toasts.push(m),
            firebase: { firestore: { FieldValue: { delete: () => 'DEL' } } },
            db: { collection: () => ({ doc: () => ({ update: async u => updates.push(u) }) }) },
            adminApp: { functions: () => ({ httpsCallable: () => async () => { if (callRes instanceof Error) throw callRes; return { data: callRes }; } }) }
        };
        vm.createContext(c); vm.runInContext(fn, c); await c.setInternHours(user.id);
        return { updates: JSON.parse(JSON.stringify(updates)), toasts, alerts };
    };
    const u = { id: 'bua', displayName: 'Bua', fullName: 'ณัชชา โคตรบุปผา' };
    let r = await run(['280', 'ณัชชา  โคตรบุปผา'], u, { results: [{ id: 'bua', status: 'ok', total: 151.13, days: 17 }] });
    assert.deepEqual(r.updates, [{ internHoursTarget: 280, timeName: 'DEL', timeNameApproved: 'ณัชชา โคตรบุปผา' }], 'a name the admin types is approved');
    assert.equal(r.toasts.at(-1), '⏱ 151.1 h over 17 days');
    r = await run(['280', 'ณัชชา ค.'], u, { results: [{ id: 'bua', status: 'no-match', name: 'ณัชชา ค.' }] });
    assert.deepEqual(r.updates, [{ internHoursTarget: 280, timeName: 'ณัชชา ค.', timeNameApproved: 'ณัชชา ค.' }]);
    assert.match(r.alerts[0], /not found in the time clock/);
    r = await run(['0'], u, null);
    assert.deepEqual(r.updates, [{ internHoursTarget: 0 }]);
    r = await run(['abc'], u, null);
    assert.equal(r.updates.length, 0);
    r = await run(['280', 'ณัชชา โคตรบุปผา'], u, new Error('not-found'));
    assert.match(r.alerts[0], /nightly sync/);
    r = await run([null], u, null);
    assert.equal(r.updates.length, 0, 'cancel saves nothing');
    console.log('PASS: internship hours sync, User Hub bar and ⏱ setter, time-clock name approval + locked fields (V102.754)');
})().catch(e => { console.error(e); process.exit(1); });
