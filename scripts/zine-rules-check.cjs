// 📰 Intern Zine (docs/features/intern-zine.md): CI check of the rule text (no emulator). It keeps the limits in the rule equal
// to the limits the doc promises, and the safety parts in place: the no-patient-data tick, no self-approve, edit only after
// `returned`, issues admin-written and read through `readers`. The emulator test of the rules: scripts/rules-zine.emu.cjs.
const fs = require('fs'), assert = require('assert');
const rules = fs.readFileSync('firestore.rules', 'utf8').replace(/\r/g, '');
const doc = fs.readFileSync('docs/features/intern-zine.md', 'utf8').replace(/\r/g, '');
const fn = rules.match(/function zineStoryOk\(d\) \{([\s\S]*?)\n    \}/);
assert.ok(fn, 'zineStoryOk is defined');
const f = fn[1];
const st = rules.match(/match \/zine_stories\/\{storyId\} \{([\s\S]*?)\n    \}/), is = rules.match(/match \/zine_issues\/\{issueId\} \{([\s\S]*?)\n    \}/);
assert.ok(st && is, 'zine_stories + zine_issues rules');

// the box "no patient name / HN / photo of a face" must be ticked, and a story is sent as pending
assert.ok(/d\.tick == true/.test(f), 'a story needs the tick (tick == true)');
assert.ok(/d\.status == 'pending'/.test(f), 'an intern only ever writes status pending');
assert.ok(/d\.category in \['case', 'counter', 'tip', 'photo'\]/.test(f), 'the 4 categories');

// the limits in the rule = the limits in the doc
const max = (field) => { const m = f.match(new RegExp('d\\.' + field + '\\.size\\(\\) <= (\\d+)')); assert.ok(m, field + ' limit'); return +m[1]; };
const lim = { title: max('title'), body: max('body'), quote: max('quote') };
const learnedN = +f.match(/d\.learned\.size\(\) <= (\d+)/)[1], learnedLen = f.match(/d\.learned\[\d\]\.size\(\) <= (\d+)/g).map((x) => +x.match(/(\d+)$/)[1]);
assert.strictEqual(learnedLen.length, learnedN, 'every learned line (0..' + (learnedN - 1) + ') has a length check');
assert.ok(learnedLen.every((x) => x === learnedLen[0]), 'learned lines share one limit');
const line = 'A story is at most ' + lim.body + ' characters, title at most ' + lim.title + ', pull quote at most ' + lim.quote + ', ' + learnedN + ' learned lines of at most ' + learnedLen[0] + ' each.';
assert.ok(doc.includes(line), 'doc says the same limits as the rule: "' + line + '"');

// stories: own create, no admin fields from the intern, edit only when returned, no delete after approve
const s = st[1];
assert.ok(/request\.resource\.data\.authUid == request\.auth\.uid/.test(s) && /isSelfOrLinked\(request\.resource\.data\.userId\)/.test(s), 'create: own auth uid + own user id');
const ck = s.match(/keys\(\)\.hasOnly\(\[([^\]]*)\]\)/)[1];
for (const k of ['note', 'reviewedBy', 'reviewedAt']) assert.ok(!ck.includes("'" + k + "'"), 'create: an intern cannot set ' + k);
assert.ok(/resource\.data\.status == 'returned'/.test(s), 'update: the writer edits only a returned story');
const uk = s.match(/affectedKeys\(\)\.hasOnly\(\[([^\]]*)\]\)/)[1];
for (const k of ['note', 'group', 'month', 'userId', 'authUid', 'reviewedBy']) assert.ok(!uk.includes("'" + k + "'"), 'update: the writer cannot change ' + k);
assert.ok(/resource\.data\.status != 'approved'/.test(s), 'delete: not after approve');
assert.ok(!/allow (read|list)[^;]*true\s*;/.test(s), 'stories are not public');

// issues: admin writes, readers read once published
const i = is[1];
assert.ok(/allow write: if isAdmin\(\);/.test(i), 'issues: admins write');
assert.ok(/resource\.data\.published == true/.test(i), 'issues: an intern reads only a published issue');
assert.ok(/request\.auth\.uid in resource\.data\.readers/.test(i) && /effectiveUserId in resource\.data\.readers/.test(i), 'issues: read through readers (own uid or the LINE-linked user id)');
assert.ok(/`readers`/.test(doc), 'doc: issues carry readers');
// 👥 owner 2026-12-12: only an admin changes an intern's group — the users update rule locks the group fields outside the enrollment write
const uu = rules.match(/match \/users\/\{userId\} \{([\s\S]*?)\n    \}/)[1].match(/allow update:([\s\S]*?);/)[1];
assert.ok(/hasAny\(\['group', 'division', 'memberships', 'extraGroups'\]\)/.test(uu) && /linkedByEnrollmentAt', null\) == request\.time/.test(uu), 'users: an intern cannot change group / division / memberships / extraGroups except in the enrollment write');
assert.ok(/only an admin changes an intern's group/.test(doc), 'doc: the group decision is written down');
console.log('zine-rules-check: OK — tick + pending, limits title ' + lim.title + ' / story ' + lim.body + ' / quote ' + lim.quote + ' / ' + learnedN + ' learned ≤ ' + learnedLen[0] + ' match the doc; no self-approve; issues admin-written, read by readers; users.group admin-only');
