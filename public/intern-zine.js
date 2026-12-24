// V101.615 📰 Intern Zine — intern side (docs/features/intern-zine.md; owner 2026-12-23 via PO "สร้างตัวอ่าน Zine ก่อน (Recommended)").
// The admin side (admin.html ▸ 📰 Zine, V102.x) already queues stories and publishes issues; this file is what an intern sees:
// • Home card #iz-card: the newest published issue of the intern's group (red "New" badge until it is opened), 📖 Read, ✍ Write my page,
//   and the intern's own stories of this month (pending / sent back with the admin's note / approved).
// • Reader #iz-reader: full screen, ✕ · page n / N · ☰ older issues; ‹ › and a swipe flip; dots; contents lines jump.
//   Pages: cover, contents, 📊 numbers (the frozen numbers{} of the issue), one page per story, ✅ We decided (only when set), back cover.
// • Write form #iz-form: category, title ≤ 60, body ≤ 600, quote ≤ 120, 3 learned lines ≤ 80, site; Send stays off until the
//   no-patient-data box is ticked. Writes zine_stories as `pending` (create) or, for a story the admin sent back, edits it back to `pending`.
//   At most 2 stories a month (the page keeps it; rules cannot count). No pictures (no Storage), no Beri, no AI, no LINE / push.
// Reads and writes only what the live firestore.rules already allow (scripts/rules-zine-reader.emu.cjs proves it with this file's payloads).
// V101.624 owner 2026-12-25 "Zine ให้เฉพาะ ADMIN ใช้ ยังไม่ต้องมี UI ให้ user": the Home card is OFF (ON = false). Nothing is shown and
// nothing is read on the intern page; the admin side (admin.html ▸ 📰 Zine) is unchanged. internZine.enable() is for the QA script only.
(function () {
    'use strict';
    var ON = false;
    var LIM = { title: 60, body: 600, quote: 120, learned: 3, line: 80, site: 60, perMonth: 2 };
    var CATS = ['case', 'counter', 'tip'];   // 'photo' is a valid rule category, but this version sends no pictures
    var T = {
        en: { zine: 'Intern Zine', fresh: 'New', none: 'No issue yet — be in the first one', read: '📖 Read', write: '✍ Write my page', issue: 'Issue', page: 'Page',
            mine: 'My stories this month', pending: 'Waiting for the admin', returned: 'Sent back', approved: 'Approved', fix: 'Edit and send again',
            contents: 'Contents', numbers: 'By the numbers', plays: 'Games played', members: 'Members who played', hard: 'Wins vs 🧠 Hard bots', top: 'Top games',
            vs: 'vs last month', stories: 'Stories', decided: 'We decided', back: 'Next issue', backLine: 'Write your page for next month’s issue.', closing: 'Closing date',
            writers: 'writers in this issue', checked: '✓ Checked: no patient name / HN', week: 'week', learned: 'What I learned',
            cat: { case: 'Case', counter: 'At the counter', tip: 'Tip' }, title: 'Title', body: 'Your story', quote: 'Pull quote (optional)', line: 'What I learned (optional)',
            site: 'Training site', forIssue: 'For the issue of', group: 'group', tick: 'I confirm there is no name, HN, phone number or anything that identifies a patient',
            send: 'Send', sending: 'Sending…', sent: 'Sent — the admin checks it before it goes in an issue', resent: 'Sent again for checking', full: 'You already sent 2 stories this month',
            noGroup: 'Ask an admin to put you in a group first', fail: 'Could not send. Check the connection and try again.', close: 'Close', list: 'All issues', prev: 'Previous page', next: 'Next page',
            note: 'Admin note', loadFail: 'Could not load the zine' },
        th: { zine: 'Intern Zine', fresh: 'ฉบับใหม่', none: 'ยังไม่มีฉบับ — มาอยู่ในฉบับแรกกัน', read: '📖 อ่าน', write: '✍ เขียนหน้าของฉัน', issue: 'ฉบับ', page: 'หน้า',
            mine: 'เรื่องของฉันเดือนนี้', pending: 'รอแอดมินตรวจ', returned: 'ส่งกลับมาแก้', approved: 'ผ่านแล้ว', fix: 'แก้แล้วส่งใหม่',
            contents: 'สารบัญ', numbers: 'ตัวเลขของรุ่น', plays: 'จำนวนเกมที่เล่น', members: 'คนที่เล่น', hard: 'ชนะบอท 🧠 Hard', top: 'เกมยอดนิยม',
            vs: 'เทียบเดือนก่อน', stories: 'เรื่องเล่า', decided: 'เราตัดสินใจ', back: 'ฉบับหน้า', backLine: 'เขียนหน้าของคุณสำหรับฉบับเดือนหน้า', closing: 'ปิดรับ',
            writers: 'คนเขียนในฉบับนี้', checked: '✓ ตรวจแล้ว: ไม่มีชื่อ/HN ผู้ป่วย', week: 'สัปดาห์ที่', learned: 'สิ่งที่ได้เรียนรู้',
            cat: { case: 'เคส', counter: 'หน้าเคาน์เตอร์', tip: 'เคล็ดลับ' }, title: 'ชื่อเรื่อง', body: 'เรื่องของคุณ', quote: 'ประโยคเด่น (ไม่บังคับ)', line: 'สิ่งที่ได้เรียนรู้ (ไม่บังคับ)',
            site: 'ที่ฝึกงาน', forIssue: 'สำหรับฉบับเดือน', group: 'รุ่น', tick: 'ฉันยืนยันว่าไม่มีชื่อ, HN, เบอร์โทร หรือข้อมูลที่ระบุตัวผู้ป่วยได้',
            send: 'ส่ง', sending: 'กำลังส่ง…', sent: 'ส่งแล้ว — แอดมินจะตรวจก่อนลงฉบับ', resent: 'ส่งใหม่ให้ตรวจแล้ว', full: 'เดือนนี้ส่งครบ 2 เรื่องแล้ว',
            noGroup: 'ให้แอดมินจัดรุ่นให้ก่อน', fail: 'ส่งไม่สำเร็จ ตรวจการเชื่อมต่อแล้วลองใหม่', close: 'ปิด', list: 'ทุกฉบับ', prev: 'หน้าก่อน', next: 'หน้าถัดไป',
            note: 'โน้ตจากแอดมิน', loadFail: 'เปิด Zine ไม่ได้' },
        ko: { zine: 'Intern Zine', fresh: '새 호', none: '아직 발행된 호가 없어요 — 첫 호에 참여하세요', read: '📖 읽기', write: '✍ 내 페이지 쓰기', issue: '호', page: '페이지',
            mine: '이번 달 내 이야기', pending: '관리자 확인 대기', returned: '수정 요청', approved: '승인됨', fix: '고쳐서 다시 보내기',
            contents: '목차', numbers: '숫자로 보기', plays: '플레이한 게임', members: '플레이한 멤버', hard: '🧠 Hard 봇 상대 승리', top: '인기 게임',
            vs: '지난달 대비', stories: '이야기', decided: '우리가 정한 것', back: '다음 호', backLine: '다음 달 호에 실을 내 페이지를 써 주세요.', closing: '마감일',
            writers: '이번 호 글쓴이', checked: '✓ 확인됨: 환자 이름/HN 없음', week: '주차', learned: '배운 점',
            cat: { case: '케이스', counter: '카운터에서', tip: '팁' }, title: '제목', body: '내 이야기', quote: '강조 문장 (선택)', line: '배운 점 (선택)',
            site: '실습 장소', forIssue: '발행 월', group: '기수', tick: '환자를 알아볼 수 있는 이름, HN, 전화번호 등이 없음을 확인합니다',
            send: '보내기', sending: '보내는 중…', sent: '보냈어요 — 관리자가 확인한 뒤 실려요', resent: '다시 보냈어요', full: '이번 달 2개를 이미 보냈어요',
            noGroup: '먼저 관리자에게 기수 배정을 요청하세요', fail: '보내지 못했어요. 연결을 확인하고 다시 시도하세요.', close: '닫기', list: '모든 호', prev: '이전 페이지', next: '다음 페이지',
            note: '관리자 메모', loadFail: 'Zine을 열 수 없어요' }
    };
    var MON = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        th: ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'],
        ko: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'] };

    var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    function uiLang() { var b = typeof document !== 'undefined' && document.body; return b && b.classList.contains('lang-th-on') ? 'th' : b && b.classList.contains('lang-kr-on') ? 'ko' : 'en'; }
    function t() { return T[uiLang()] || T.en; }
    function groupKey(g) { return String(g || 'Public').trim().toUpperCase(); }   // = admin.html zineGroupKey
    function bkkMonth(ts) { var d = new Date((ts || Date.now()) + 7 * 3600 * 1000); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'); }   // = admin.html zineBkkMonth
    function monthLabel(m, lang) { var p = String(m || '').split('-'); var L = MON[lang || uiLang()] || MON.en; return p.length === 2 ? L[(+p[1] - 1 + 12) % 12] + ' ' + p[0] : esc(m); }
    function weekOf(startDate, now) {
        var s = Date.parse(String(startDate || '') + 'T00:00:00+07:00'); if (!isFinite(s)) return 0;
        var w = Math.floor(((now || Date.now()) - s) / (7 * 864e5)) + 1; return Math.max(0, Math.min(60, w));
    }
    function cut(s, n) { return Array.from(String(s == null ? '' : s).trim()).slice(0, n).join(''); }
    function firstName(doc) { var n = String((doc && (doc.nickname || doc.displayName)) || '').trim(); return cut(n.split(/\s+/)[0] || '', 60); }

    // The exact story document the page sends. Fields and limits = firestore.rules zineStoryOk + the create keys().hasOnly list.
    function buildStory(input, ctx) {
        var learned = (input.learned || []).map(function (x) { return cut(x, LIM.line); }).filter(Boolean).slice(0, LIM.learned);
        return {
            userId: String(ctx.userId), authUid: String(ctx.authUid), group: groupKey(ctx.group), month: ctx.month || bkkMonth(ctx.now),
            category: CATS.indexOf(input.category) >= 0 ? input.category : 'case',
            title: cut(input.title, LIM.title), body: cut(input.body, LIM.body), quote: cut(input.quote, LIM.quote), learned: learned,
            tick: input.tick === true, displayName: cut(ctx.displayName, 60), site: cut(input.site, LIM.site), week: Math.floor(ctx.week || 0),
            status: 'pending'
        };
    }
    // A story the admin sent back: only the fields the rules let the writer change, back to `pending`.
    function buildResend(input, ctx) {
        var d = buildStory(input, ctx);
        return { category: d.category, title: d.title, body: d.body, quote: d.quote, learned: d.learned, tick: d.tick, site: d.site, week: d.week, status: 'pending' };
    }
    function storyReady(d) { return d.tick === true && d.title.length >= 1 && d.body.length >= 1; }
    function pctLine(cur, prev) {
        cur = +cur || 0; prev = +prev || 0;
        if (!prev) return cur ? '▲' : '—';
        var p = Math.round((cur - prev) / prev * 100); return (p > 0 ? '▲ ' : p < 0 ? '▼ ' : '') + Math.abs(p) + '%';
    }
    // The pages of one issue, in order. Only frozen issue fields are used (stories[] + numbers{} copied at Publish).
    function pagesOf(iss) {
        var P = [{ k: 'cover' }, { k: 'contents' }];
        if (iss && iss.numbers) P.push({ k: 'numbers' });
        ((iss && iss.stories) || []).slice(0, 8).forEach(function (s, i) { P.push({ k: 'story', i: i }); });
        var dc = iss && iss.decided; if (dc && (dc.title || (dc.pairs || []).length)) P.push({ k: 'decided' });
        P.push({ k: 'back' });
        return P;
    }

    var S = { issues: [], mine: [], cur: 0, page: 0, loaded: false, busy: false, err: '', editing: null, msg: '' };
    var api = { LIM: LIM, CATS: CATS, T: T, buildStory: buildStory, buildResend: buildResend, storyReady: storyReady, groupKey: groupKey, bkkMonth: bkkMonth, weekOf: weekOf, pagesOf: pagesOf, pctLine: pctLine, firstName: firstName, state: S };
    if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }   // node (the emulator check uses buildStory / buildResend)

    function db() { return api.db || window.db; }
    function me() { return window.myUserDoc || null; }
    function uid() { try { return (typeof userId !== 'undefined' && userId) || (me() && me().id) || ''; } catch (e) { return (me() && me().id) || ''; } }
    function authUid() { try { var u = api.auth ? api.auth() : (window.firebase && firebase.auth && firebase.auth().currentUser); return (u && u.uid) || ''; } catch (e) { return ''; } }
    function now() { try { return firebase.firestore.FieldValue.serverTimestamp(); } catch (e) { return new Date(); } }
    function seenKey() { return 'iz_seen_' + uid(); }
    function seen() { try { return JSON.parse(localStorage.getItem(seenKey()) || '[]'); } catch (e) { return []; } }
    function markSeen(id) { try { var a = seen(); if (a.indexOf(id) < 0) { a.push(id); localStorage.setItem(seenKey(), JSON.stringify(a.slice(-50))); } } catch (e) {} }
    function thisMonth() { return bkkMonth(Date.now()); }
    function myMonth() { var m = thisMonth(); return S.mine.filter(function (s) { return s.month === m; }); }
    function el(id) { return document.getElementById(id); }

    async function load() {
        var u = uid(), a = authUid(), d = db(); if (!u || !d) return;
        var issues = [], mine = [];
        try {
            var r = await Promise.all([
                d.collection('zine_issues').where('readers', 'array-contains', u).where('published', '==', true).get(),
                a ? d.collection('zine_stories').where('authUid', '==', a).get() : Promise.resolve({ docs: [] })
            ]);
            issues = r[0].docs.map(function (x) { return Object.assign({ id: x.id }, x.data()); });
            mine = r[1].docs.map(function (x) { return Object.assign({ id: x.id }, x.data()); });
            S.err = '';
        } catch (e) { S.err = (e && e.message) || 'error'; }
        issues.sort(function (x, y) { return String(y.month).localeCompare(String(x.month)) || ((+y.no || 0) - (+x.no || 0)); });
        mine.sort(function (x, y) { return String(y.month).localeCompare(String(x.month)); });
        S.issues = issues; S.mine = mine; S.loaded = true;
        paintCard();
    }

    function stChip(s) {
        var L = t(), c = s.status === 'approved' ? ['#dcfce7', '#166534', L.approved] : s.status === 'returned' ? ['#fee2e2', '#b91c1c', L.returned] : ['#fef9c3', '#854d0e', L.pending];
        return '<span class="iz-st" style="background:' + c[0] + ';color:' + c[1] + '">' + c[2] + '</span>';
    }
    function paintCard() {
        var box = el('section-zine'); if (!box) return;
        var u = uid(); if (!u) { box.hidden = true; return; }
        var L = t(), lang = uiLang(), iss = S.issues[0], isNew = iss && seen().indexOf(iss.id) < 0, grp = groupKey(me() && me().group);
        var h = '<div id="iz-card" class="iz-card lang-no-toggle">'
            + '<div class="iz-head"><b>📰 ' + L.zine + '</b>' + (isNew ? '<span class="iz-new" id="iz-new">' + L.fresh + '</span>' : '') + '</div>'
            + '<div class="iz-sub" id="iz-latest">' + (iss ? L.issue + ' ' + esc(iss.no == null ? '' : String(iss.no).padStart(2, '0')) + ' · ' + monthLabel(iss.month, lang) + ' · ' + esc(iss.group || grp) : (S.err ? L.loadFail : L.none)) + '</div>'
            + '<div class="iz-btns">'
            + (iss ? '<button type="button" class="iz-btn iz-main" id="iz-read" onclick="internZine.open(0)">' + L.read + '</button>' : '')
            + '<button type="button" class="iz-btn" id="iz-write" onclick="internZine.write()">' + L.write + '</button>'
            + '</div>';
        var mm = myMonth();
        if (mm.length) {
            h += '<div class="iz-mine"><small>' + L.mine + '</small>' + mm.map(function (s) {
                return '<div class="iz-row" data-id="' + esc(s.id) + '"><span class="iz-t">' + esc(s.title) + '</span>' + stChip(s)
                    + (s.status === 'returned' ? '<div class="iz-note"><b>' + L.note + ':</b> ' + esc(s.note || '') + '</div><button type="button" class="iz-btn iz-fix" onclick="internZine.write(\'' + esc(s.id) + '\')">' + L.fix + '</button>' : '')
                    + '</div>';
            }).join('') + '</div>';
        }
        if (S.msg) h += '<div class="iz-msg" id="iz-msg">' + esc(S.msg) + '</div>';
        h += '</div>';
        box.innerHTML = h; box.hidden = false;
    }

    // ── Reader ──
    function pageHtml(iss, p, lang) {
        var L = T[lang] || T.en, n = iss.numbers || {}, st = (iss.stories || [])[p.i];
        if (p.k === 'cover') {
            var chips = [];
            if (iss.numbers) chips.push('📊 ' + L.numbers);
            if ((iss.stories || []).length) chips.push('📖 ' + (iss.stories || []).length + ' ' + L.stories);
            if (pagesOf(iss).some(function (x) { return x.k === 'decided'; })) chips.push('✅ ' + L.decided);
            return '<div class="iz-pg iz-cover"><div class="iz-mast">INTERN ZINE</div><div class="iz-no">' + L.issue + ' ' + esc(iss.no == null ? '' : String(iss.no).padStart(2, '0')) + '</div>'
                + '<div class="iz-mon">' + monthLabel(iss.month, lang) + ' · ' + esc(iss.group || '') + '</div>'
                + (iss.headline ? '<h2 class="iz-hl">' + esc(iss.headline) + '</h2>' : '')
                + '<div class="iz-chips">' + chips.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div></div>';
        }
        if (p.k === 'contents') {
            var P = pagesOf(iss);
            return '<div class="iz-pg"><h3>' + L.contents + '</h3>' + P.map(function (x, j) {
                if (j < 2) return '';
                var title = x.k === 'numbers' ? '📊 ' + L.numbers : x.k === 'story' ? '📖 ' + esc((iss.stories[x.i] || {}).title) : x.k === 'decided' ? '✅ ' + L.decided : '✍ ' + L.back;
                var sub = x.k === 'story' ? esc((iss.stories[x.i] || {}).displayName) : '';
                return '<button type="button" class="iz-toc" data-go="' + j + '" onclick="internZine.go(' + j + ')"><b>' + (j + 1) + '</b><span>' + title + (sub ? '<small>' + sub + '</small>' : '') + '</span></button>';
            }).join('') + '</div>';
        }
        if (p.k === 'numbers') {
            var top = (n.top || []).slice(0, 4), mx = Math.max.apply(null, [1].concat(top.map(function (x) { return +x.n || 0; })));
            return '<div class="iz-pg"><h3>📊 ' + L.numbers + '</h3>'
                + '<div class="iz-num"><span>' + L.plays + '</span><b id="iz-n-plays">' + (+n.plays || 0) + '</b><em>' + pctLine(n.plays, n.prevPlays) + ' ' + L.vs + '</em></div>'
                + '<div class="iz-num"><span>' + L.members + '</span><b id="iz-n-members">' + (+n.members || 0) + ' / ' + (+n.membersTotal || 0) + '</b></div>'
                + '<div class="iz-num"><span>' + L.hard + '</span><b id="iz-n-hard">' + (+n.winsHard || 0) + '</b><em>' + pctLine(n.winsHard, n.prevWinsHard) + ' ' + L.vs + '</em></div>'
                + (top.length ? '<div class="iz-top"><small>' + L.top + '</small>' + top.map(function (x) {
                    return '<div class="iz-bar"><span>' + esc(String(x.g || '?')) + '</span><i style="width:' + Math.round((+x.n || 0) / mx * 100) + '%"></i><b>' + (+x.n || 0) + '</b></div>';
                }).join('') + '</div>' : '')
                + (iss.why ? '<p class="iz-why">' + esc(iss.why) + '</p>' : '') + '</div>';
        }
        if (p.k === 'story' && st) {
            return '<div class="iz-pg iz-story"><div class="iz-by">' + esc(st.displayName || '') + (st.site ? ' · ' + esc(st.site) : '') + (st.week ? ' · ' + L.week + ' ' + esc(st.week) : '') + '</div>'
                + '<span class="iz-cat">' + esc((L.cat || {})[st.category] || st.category || '') + '</span>'
                + '<h3>' + esc(st.title) + '</h3><p class="iz-bodytext">' + esc(st.body).replace(/\n/g, '<br>') + '</p>'
                + (st.quote ? '<blockquote>“' + esc(st.quote) + '”</blockquote>' : '')
                + ((st.learned || []).length ? '<div class="iz-learn"><small>' + L.learned + '</small><ul>' + st.learned.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '')
                + '<div class="iz-ok">' + L.checked + '</div></div>';
        }
        if (p.k === 'decided') {
            var dc = iss.decided || {};
            return '<div class="iz-pg"><h3>✅ ' + L.decided + '</h3>' + (dc.title ? '<h4>' + esc(dc.title) + '</h4>' : '')
                + (dc.pairs || []).slice(0, 2).map(function (x) { return '<div class="iz-pair"><span>' + esc(x.label) + '</span><b>' + esc(x.before) + ' → ' + esc(x.after) + '</b></div>'; }).join('')
                + (dc.note ? '<p>' + esc(dc.note) + '</p>' : '') + '</div>';
        }
        var writers = {}; (iss.stories || []).forEach(function (x) { writers[x.userId || x.displayName] = 1; });
        return '<div class="iz-pg iz-backcover"><h3>✍ ' + L.back + '</h3><p>' + L.backLine + '</p>'
            + (iss.deadline ? '<div class="iz-dl">' + L.closing + ': <b>' + esc(iss.deadline) + '</b></div>' : '')
            + '<div class="iz-cnt" id="iz-writers">' + Object.keys(writers).length + ' ' + L.writers + (n.membersTotal ? ' · ' + Object.keys(writers).length + ' / ' + (+n.membersTotal) : '') + '</div>'
            + '<button type="button" class="iz-btn iz-main" id="iz-back-write" onclick="internZine.write()">' + L.write + '</button></div>';
    }
    function paintReader() {
        var r = el('iz-reader'), iss = S.issues[S.cur]; if (!r || !iss) return;
        var L = t(), lang = uiLang(), P = pagesOf(iss); S.page = Math.max(0, Math.min(P.length - 1, S.page));
        r.innerHTML = '<div class="iz-top-bar"><button type="button" class="iz-ic" id="iz-x" onclick="internZine.close()" aria-label="' + L.close + '" title="' + L.close + '">✕</button>'
            + '<span id="iz-pn">' + L.page + ' ' + (S.page + 1) + ' / ' + P.length + '</span>'
            + '<button type="button" class="iz-ic" id="iz-list-btn" onclick="internZine.list()" aria-label="' + L.list + '" title="' + L.list + '">☰</button></div>'
            + '<div class="iz-stage" id="iz-stage">' + pageHtml(iss, P[S.page], lang) + '</div>'
            + '<div class="iz-foot"><button type="button" class="iz-ic" id="iz-prev" onclick="internZine.flip(-1)" aria-label="' + L.prev + '"' + (S.page === 0 ? ' disabled' : '') + '>‹</button>'
            + '<div class="iz-dots">' + P.map(function (x, j) { return '<i class="' + (j === S.page ? 'on' : '') + '"></i>'; }).join('') + '</div>'
            + '<button type="button" class="iz-ic" id="iz-next" onclick="internZine.flip(1)" aria-label="' + L.next + '"' + (S.page === P.length - 1 ? ' disabled' : '') + '>›</button></div>'
            + (S.listOpen ? '<div class="iz-list" id="iz-list">' + S.issues.map(function (x, j) {
                return '<button type="button" class="iz-toc" onclick="internZine.open(' + j + ')"><b>' + esc(x.no == null ? '' : String(x.no).padStart(2, '0')) + '</b><span>' + monthLabel(x.month, lang) + (x.headline ? '<small>' + esc(x.headline) + '</small>' : '') + '</span></button>';
            }).join('') + '</div>' : '');
    }
    function ensure(id, cls) {
        var r = el(id); if (r) return r;
        r = document.createElement('div'); r.id = id; r.className = cls + ' lang-no-toggle'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true');
        document.body.appendChild(r); return r;
    }
    function open(j) {
        if (!S.issues.length) return;
        S.cur = Math.max(0, Math.min(S.issues.length - 1, +j || 0)); S.page = 0; S.listOpen = false;
        var r = ensure('iz-reader', 'iz-reader'); r.hidden = false; document.body.classList.add('iz-open');
        markSeen(S.issues[S.cur].id); paintReader(); paintCard();
        if (!r.__sw) {
            r.__sw = 1; var x0 = null, y0 = null;
            r.addEventListener('touchstart', function (e) { var p = e.touches[0]; x0 = p.clientX; y0 = p.clientY; }, { passive: true });
            r.addEventListener('touchend', function (e) {
                if (x0 == null) return; var p = e.changedTouches[0], dx = p.clientX - x0, dy = p.clientY - y0; x0 = null;
                if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) flip(dx < 0 ? 1 : -1);
            }, { passive: true });
        }
    }
    function flip(d) { var P = pagesOf(S.issues[S.cur]); var n = S.page + d; if (n < 0 || n >= P.length) return; S.page = n; paintReader(); }
    function go(j) { S.page = +j || 0; paintReader(); }
    function list() { S.listOpen = !S.listOpen; paintReader(); }
    function close() { var r = el('iz-reader'); if (r) { r.hidden = true; r.innerHTML = ''; } var f = el('iz-form'); if (f) { f.hidden = true; f.innerHTML = ''; } document.body.classList.remove('iz-open'); }

    // ── Write form ──
    function write(editId) {
        var L = t(), m = me() || {}, grp = groupKey(m.group), r = ensure('iz-form', 'iz-reader iz-formwrap');
        var ed = editId ? S.mine.filter(function (s) { return s.id === editId && s.status === 'returned'; })[0] : null;
        S.editing = ed ? ed.id : null; S.msg = '';
        var rd = el('iz-reader'); if (rd) { rd.hidden = true; rd.innerHTML = ''; }
        r.hidden = false; document.body.classList.add('iz-open');
        var full = !ed && myMonth().length >= LIM.perMonth, noGroup = grp === 'PUBLIC';
        var v = ed || { category: 'case', title: '', body: '', quote: '', learned: [], site: m.institute || '' };
        var month = ed ? ed.month : thisMonth();
        var cnt = function (id, max) { return '<small class="iz-c" id="' + id + '-n">0 / ' + max + '</small>'; };
        r.innerHTML = '<div class="iz-top-bar"><button type="button" class="iz-ic" id="iz-fx" onclick="internZine.close()" aria-label="' + L.close + '" title="' + L.close + '">✕</button><span>' + L.write + '</span><span class="iz-ic-sp"></span></div>'
            + '<div class="iz-stage"><div class="iz-pg iz-form">'
            + '<div class="iz-for">' + L.forIssue + ' <b>' + monthLabel(month, uiLang()) + '</b> · ' + L.group + ' <b>' + esc(grp) + '</b></div>'
            + (ed && ed.note ? '<div class="iz-note" id="iz-f-note"><b>' + L.note + ':</b> ' + esc(ed.note) + '</div>' : '')
            + (noGroup ? '<div class="iz-warn" id="iz-f-block">' + L.noGroup + '</div>' : full ? '<div class="iz-warn" id="iz-f-block">' + L.full + '</div>' : '')
            + '<div class="iz-cats" role="radiogroup">' + CATS.map(function (c) { return '<button type="button" role="radio" class="iz-catb' + (v.category === c ? ' on' : '') + '" data-cat="' + c + '" aria-checked="' + (v.category === c) + '" onclick="internZine.cat(\'' + c + '\')">' + esc(L.cat[c]) + '</button>'; }).join('') + '</div>'
            + '<label>' + L.title + cnt('iz-f-title', LIM.title) + '<input id="iz-f-title" maxlength="' + LIM.title + '" value="' + esc(v.title) + '"></label>'
            + '<label>' + L.body + cnt('iz-f-body', LIM.body) + '<textarea id="iz-f-body" rows="6" maxlength="' + LIM.body + '">' + esc(v.body) + '</textarea></label>'
            + '<label>' + L.quote + cnt('iz-f-quote', LIM.quote) + '<input id="iz-f-quote" maxlength="' + LIM.quote + '" value="' + esc(v.quote) + '"></label>'
            + '<label>' + L.line + '</label>' + [0, 1, 2].map(function (i) { return '<input class="iz-f-learn" id="iz-f-learn' + i + '" maxlength="' + LIM.line + '" value="' + esc((v.learned || [])[i] || '') + '" aria-label="' + L.line + ' ' + (i + 1) + '">'; }).join('')
            + '<label>' + L.site + '<input id="iz-f-site" maxlength="' + LIM.site + '" value="' + esc(v.site) + '"></label>'
            + '<label class="iz-tick"><input type="checkbox" id="iz-f-tick"><span>' + L.tick + '</span></label>'
            + '<button type="button" class="iz-btn iz-main" id="iz-f-send" disabled onclick="internZine.send()">' + L.send + '</button>'
            + '<div class="iz-msg" id="iz-f-msg" role="status"></div>'
            + '</div></div>';
        r.__cat = v.category;
        r.querySelectorAll('input, textarea').forEach(function (i) { i.addEventListener('input', check); i.addEventListener('change', check); });
        if (noGroup || full) r.querySelectorAll('input, textarea, button.iz-catb').forEach(function (i) { i.disabled = true; });
        check();
    }
    function cat(c) { var r = el('iz-form'); if (!r) return; r.__cat = c; r.querySelectorAll('.iz-catb').forEach(function (b) { var on = b.dataset.cat === c; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }); }
    function formInput() {
        var r = el('iz-form'), v = function (id) { var x = el(id); return x ? x.value : ''; };
        return { category: r.__cat, title: v('iz-f-title'), body: v('iz-f-body'), quote: v('iz-f-quote'), learned: [v('iz-f-learn0'), v('iz-f-learn1'), v('iz-f-learn2')],
            site: v('iz-f-site'), tick: !!(el('iz-f-tick') && el('iz-f-tick').checked) };
    }
    function ctx() { var m = me() || {}; return { userId: uid(), authUid: authUid(), group: m.group, month: S.editing ? (S.mine.filter(function (s) { return s.id === S.editing; })[0] || {}).month : thisMonth(), displayName: firstName(m), week: weekOf(m.startDate, Date.now()) }; }
    function check() {
        var r = el('iz-form'); if (!r) return;
        ['title', 'body', 'quote'].forEach(function (k) { var x = el('iz-f-' + k), n = el('iz-f-' + k + '-n'); if (x && n) n.textContent = Array.from(x.value).length + ' / ' + LIM[k]; });
        var b = el('iz-f-send'), blocked = !!el('iz-f-block');
        if (b) b.disabled = S.busy || blocked || !storyReady(buildStory(formInput(), ctx()));
    }
    async function send() {
        var L = t(), d = db(), c = ctx(), inp = formInput(), msg = el('iz-f-msg'), b = el('iz-f-send');
        var doc = buildStory(inp, c); if (!storyReady(doc) || S.busy || !d || !c.userId || !c.authUid) return;
        S.busy = true; if (b) { b.disabled = true; b.textContent = L.sending; }
        try {
            if (S.editing) { var up = buildResend(inp, c); up.updatedAt = now(); await d.collection('zine_stories').doc(S.editing).update(up); S.msg = L.resent; }
            else { doc.createdAt = now(); doc.updatedAt = now(); await d.collection('zine_stories').add(doc); S.msg = L.sent; }
            S.busy = false; close(); await load();
        } catch (e) {
            S.busy = false; if (msg) msg.textContent = L.fail; if (b) { b.textContent = L.send; } check();
        }
    }

    var booted = false;
    function onUserDoc() {
        if (!ON) { var b = el('section-zine'); if (b) { b.hidden = true; b.innerHTML = ''; } return; }
        if (!booted) {
            booted = true;
            try { new MutationObserver(function () { if (S.loaded) paintCard(); if (el('iz-reader') && !el('iz-reader').hidden) paintReader(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
        }
        load();
    }
    Object.assign(api, { load: load, paintCard: paintCard, open: open, flip: flip, go: go, list: list, close: close, write: write, cat: cat, send: send, check: check, onUserDoc: onUserDoc, enable: function () { ON = true; } });
    window.internZine = api;
})();
