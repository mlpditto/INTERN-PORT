// 📰 Intern Zine — admin side (V102.745). The pure helpers are cut out of public/admin.html
// and run for real: the group key, the Bangkok month edges, and the numbers computation
// (docs/features/intern-zine.md: counts per month, ▲/▼, top 4, no per-person score).
// Plus presence checks: the tab, the switchTab hook, the publish snapshot + readers[],
// and the title ?v= pins.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8').replace(/\r\n/g, '\n');

function cut(name) {
    const start = html.indexOf('function ' + name + '(');
    assert.ok(start > 0, name + ' found');
    let depth = 0, k = html.indexOf('{', start);
    for (; k < html.length; k++) { if (html[k] === '{') depth++; else if (html[k] === '}') { depth--; if (!depth) break; } }
    return html.slice(start, k + 1);
}
const ctx = vm.createContext({});
vm.runInContext(cut('zineGroupKey') + '\n' + cut('zineMonthEdges') + '\n' + cut('zineComputeNumbers'), ctx);
const key = s => ctx.zineGroupKey(s);
const edges = m => JSON.parse(JSON.stringify(ctx.zineMonthEdges(m)));
const nums = (p, ids, m) => JSON.parse(JSON.stringify(ctx.zineComputeNumbers(p, ids, m)));

// 1 · group key = trim().toUpperCase(), 'Public' when empty — same as the User Hub counts
assert.equal(key(' รุ่น2569/2 '), 'รุ่น2569/2');
assert.equal(key('alpha team'), 'ALPHA TEAM');
assert.equal(key(null), 'PUBLIC');
assert.equal(key('  '), '');   // whitespace-only trims to empty, not PUBLIC — matches (u.group || 'Public') upstream

// 2 · month edges are Bangkok (UTC+7), in ms like game_plays.endedAt
const HOUR = 3600 * 1000;
const e = edges('2026-12');
assert.equal(e.start, Date.UTC(2026, 11, 1) - 7 * HOUR, 'Dec starts 1 Dec 00:00 BKK');
assert.equal(e.end, Date.UTC(2027, 0, 1) - 7 * HOUR, 'Dec ends 1 Jan 00:00 BKK');
assert.equal(e.prevStart, Date.UTC(2026, 10, 1) - 7 * HOUR);
assert.equal(e.prevEnd, e.start, 'prev month ends where this one starts');
const ja = edges('2027-01');
assert.equal(ja.prevStart, Date.UTC(2026, 11, 1) - 7 * HOUR, 'January looks back across the year edge');

// 3 · the doc's "what usually lies": a play after 17:00 UTC on the last day belongs to the NEXT Bangkok month
const nov30_1730utc = Date.UTC(2026, 10, 30, 17, 30);   // = 1 Dec 00:30 BKK → December
const nov30_1630utc = Date.UTC(2026, 10, 30, 16, 30);   // = 30 Nov 23:30 BKK → November
const members = ['u1', 'u2', 'u3'];
const plays = [
    { userId: 'u1', game: 'signal', mode: 'bot-hard', win: 'w', endedAt: nov30_1730utc },
    { userId: 'u1', game: 'signal', mode: 'bot-hard', win: 'l', endedAt: nov30_1730utc + HOUR },
    { userId: 'u2', game: 'house', mode: 'easy', win: 'w', endedAt: nov30_1730utc + 2 * HOUR },
    { userId: 'u2', game: 'signal', mode: 'HARD', win: 'w', endedAt: nov30_1730utc + 3 * HOUR },
    { userId: 'u9', game: 'signal', mode: 'bot-hard', win: 'w', endedAt: nov30_1730utc + 4 * HOUR },   // not a member: out
    { userId: 'u3', game: 'midnight', mode: 'bot-hard', win: 'w', endedAt: nov30_1630utc },            // November
    { userId: 'u3', game: 'midnight', mode: 'bot-hard', win: 'w', endedAt: nov30_1630utc - HOUR },     // November
    { userId: 'u1', game: 'house', mode: '', win: null, endedAt: 'bad' },                              // no endedAt number: out
];
const n = nums(plays, members, '2026-12');
assert.equal(n.plays, 4, 'December plays: members only, Bangkok edge (got ' + n.plays + ')');
assert.equal(n.prevPlays, 2, 'November plays');
assert.equal(n.members, 2, 'distinct members who played in December (u1, u2)');
assert.equal(n.membersTotal, 3);
assert.equal(n.winsHard, 2, 'hard wins: win===w AND /hard/i on mode (easy win and hard loss do not count)');
assert.equal(n.prevWinsHard, 2);
assert.deepEqual(n.top, [{ g: 'signal', n: 3 }, { g: 'house', n: 1 }], 'top games sorted by plays');
assert.ok(!JSON.stringify(n).includes('score'), 'no per-person score anywhere in numbers');

// top is capped at 4
const many = ['a', 'b', 'c', 'd', 'e', 'f'].map((g, i) => ({ userId: 'u1', game: g, mode: '', win: null, endedAt: e.start + i }));
assert.equal(nums(many, ['u1'], '2026-12').top.length, 4, 'top 4 games only');

// 4 · the page: tab button + badge, the content div, the switchTab hook
assert.ok(html.includes("switchTab('tab-zine')"), 'tab button wired');
assert.ok(html.includes('id="zine-pending-badge"'), 'pending badge span');
assert.ok(html.includes('id="tab-zine"'), 'tab content div');
assert.ok(/id === 'tab-zine'/.test(html), 'switchTab loads the zine tab');

// 5 · publish freezes: the snapshot block writes stories (with userId, not uid), numbers and readers[]
const pub = html.slice(html.indexOf('window.zineSaveIssue'), html.indexOf('window.zineUnpublish'));
assert.ok(pub.includes('data.stories ='), 'publish copies stories into the issue');
assert.ok(pub.includes('userId: s.userId'), 'story snapshot carries userId (rules change cf254781: no uid field)');
assert.ok(!/\buid: s\.uid\b/.test(pub), 'no stale uid field');
assert.ok(pub.includes('data.numbers = await fetchNumbers()'), 'publish freezes numbers');
assert.ok(pub.includes('data.readers = memberIdsOf'), 'publish writes readers[] for the rules');
assert.ok(html.includes('window.zineRefreshReaders'), 'refresh-readers exists for members who join after publish');
assert.ok(pub.includes("s.status === 'approved'"), 'only approved stories enter the issue');

// 6 · versions: the title and the three pinned scripts agree
const title = (html.match(/<title>[^<]*(V\d+\.\d+)[^<]*<\/title>/) || [])[1];
assert.ok(title, 'title has a version');
['game-admin.js', 'game-top-rank.js', 'profile-log-admin.js'].forEach(f => {
    const m = html.match(new RegExp(f.replace('.', '\\.') + '\\?v=(V\\d+\\.\\d+)'));
    assert.ok(m && m[1] === title, f + ' ?v= equals the title version (' + (m && m[1]) + ' vs ' + title + ')');
});

console.log('zine-admin-qa: all checks passed ·', title);
