// 🏮 Question Lanterns (docs/features/question-lanterns.md; owner pick "B · big top" 2026-12-24) — one board of questions.
// Intern (index.html): a row on top of Mission ▸ Journal → ask (≤ 200 characters, no name unless they type one), vote / take the vote back, remove an own question.
// Admin (admin.html, ⋯ ▸ 🏮): the presenter view — big text, ✓ Answered, ↩ back, 🗑 remove. Same file, `present` = opened by the admin page.
// Data (firestore.rules keeps every line of it, scripts/rules-question-lanterns.emu.cjs proves it with the batches built here):
//   lantern_questions/{qid}      { text, name, status 'open' | 'done', votes, createdAt } — never who asked
//   lantern_askers/{qid}         { pid, createdAt } — who asked: the asker and admins only; no screen shows it
//   lantern_votes/{qid}_{pid}    { qid, pid, at } — one per person; each reads only their own (nobody else, not even an admin page)
(function () {
    'use strict';
    var MAX = 200, MIN = 5, NAME = 30, LIMIT = 100;
    var T = {
        en: { title: 'Question Lanterns', sub: 'Ask, vote, no name needed', open: 'Waiting', done: 'Answered', vote: 'Vote', voted: 'Voted', votes: 'votes', first: 'Answer this first', anon: 'No name',
            ask: '＋ Release a lantern', h: 'Ask anything', ph: 'e.g. Which case are you still unsure how to advise on?', noname: 'Ask without a name', name: 'Nickname (if you want)',
            privacy: 'Others will not see your name, but an admin can check who asked.', named: 'Others see only the nickname you type, but an admin can check who asked.', warn: 'Do not put a patient’s or customer’s name, phone number or other details in the question.',
            cancel: 'Cancel', send: 'Release', sending: 'Sending…', short: 'Write at least 5 characters.', digits: 'This looks like a phone, ID or HN number. Please take it out.',
            fail: 'Not saved. Check the connection and try again.', load: 'Could not open the board. Try again later.', loading: 'Loading…', none: 'No lanterns waiting. Release the first one.', noDone: 'No answered questions yet.',
            mark: '✓ Answered', back: '↩ Not yet', del: 'Remove', sure: 'Remove for good?', close: 'Close', moon: 'Release a lantern into the sky', view: 'Preview: nothing is saved.', lines: 'Questions' },
        th: { title: 'โคมคำถาม', sub: 'ถามได้ โหวตได้ ไม่ต้องบอกชื่อ', open: 'รอตอบ', done: 'ตอบแล้ว', vote: 'โหวต', voted: 'โหวตแล้ว', votes: 'คะแนน', first: 'ตอบข้อนี้ก่อน', anon: 'ไม่ระบุชื่อ',
            ask: '＋ ปล่อยโคมคำถาม', h: 'ถามอะไรก็ได้', ph: 'เช่น เคสไหนที่ยังไม่มั่นใจเรื่องการแนะนำยา', noname: 'ถามแบบไม่ระบุชื่อ', name: 'ชื่อเล่น (ถ้าอยากบอก)',
            privacy: 'คนอื่นจะไม่เห็นชื่อผู้ถาม แต่แอดมินตรวจสอบได้ว่าใครถาม', named: 'คนอื่นจะเห็นเฉพาะชื่อเล่นที่พิมพ์ แต่แอดมินตรวจสอบได้ว่าใครถาม', warn: 'อย่าใส่ชื่อ เบอร์โทร หรือข้อมูลของคนไข้และลูกค้าในคำถาม',
            cancel: 'ยกเลิก', send: 'ปล่อยโคม', sending: 'กำลังส่ง…', short: 'พิมพ์อย่างน้อย 5 ตัวอักษร', digits: 'มีตัวเลขคล้ายเบอร์โทร เลขบัตร หรือ HN กรุณาลบออก',
            fail: 'บันทึกไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่', load: 'เปิดกระดานไม่ได้ ลองใหม่ภายหลัง', loading: 'กำลังโหลด…', none: 'ยังไม่มีโคมรอตอบ ปล่อยโคมแรกได้เลย', noDone: 'ยังไม่มีคำถามที่ตอบแล้ว',
            mark: '✓ ตอบแล้ว', back: '↩ ยังไม่ตอบ', del: 'ลบ', sure: 'ลบถาวร?', close: 'ปิด', moon: 'ปล่อยโคมขึ้นฟ้า', view: 'โหมดดูตัวอย่าง: ไม่บันทึกอะไร', lines: 'คำถาม' },
        ko: { title: '질문 등불', sub: '이름 없이 질문하고 투표하기', open: '답변 대기', done: '답변 완료', vote: '투표', voted: '투표함', votes: '표', first: '먼저 답할 질문', anon: '이름 없음',
            ask: '＋ 질문 등불 띄우기', h: '무엇이든 물어보세요', ph: '예: 복약 지도가 아직 자신 없는 케이스는?', noname: '이름 없이 질문', name: '닉네임 (원하면)',
            privacy: '다른 사람에게는 이름이 보이지 않지만, 관리자는 누가 질문했는지 확인할 수 있어요.', named: '다른 사람에게는 입력한 닉네임만 보이지만, 관리자는 누가 질문했는지 확인할 수 있어요.', warn: '환자나 고객의 이름, 전화번호 등 개인 정보를 쓰지 마세요.',
            cancel: '취소', send: '띄우기', sending: '보내는 중…', short: '5자 이상 써 주세요.', digits: '전화번호, 신분증 번호 또는 HN 같은 숫자가 있어요. 지워 주세요.',
            fail: '저장하지 못했어요. 연결을 확인하고 다시 시도하세요.', load: '게시판을 열 수 없어요. 나중에 다시 시도하세요.', loading: '불러오는 중…', none: '대기 중인 등불이 없어요. 첫 등불을 띄워 보세요.', noDone: '아직 답변한 질문이 없어요.',
            mark: '✓ 답변 완료', back: '↩ 아직', del: '삭제', sure: '완전히 삭제할까요?', close: '닫기', moon: '하늘로 등불 띄우기', view: '미리보기: 저장되지 않아요.', lines: '질문' }
    };
    var api = {}, S = { present: false, tab: 'open', qs: null, votes: {}, mine: {}, busy: {}, sure: '', msg: '', off: null, run: 0 }, ov = null;

    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function lang() { var c = document.body.classList; return c.contains('lang-th-on') ? 'th' : c.contains('lang-kr-on') ? 'ko' : 'en'; }
    function t() { return T[lang()]; }
    function store() { return api.db || (typeof db !== 'undefined' && db) || window.db; }
    function person() { try { return (typeof userId !== 'undefined' && userId) || ''; } catch (e) { return ''; } }
    function viewOnly() { try { return typeof isPreview !== 'undefined' && isPreview === true; } catch (e) { return false; } }   // 📱 LIFF preview as an intern: the sign-in is the admin's
    function stamp() { return firebase.firestore.FieldValue.serverTimestamp(); }
    function plus(n) { return firebase.firestore.FieldValue.increment(n); }
    function $(sel) { return ov.querySelector(sel); }
    // a phone, ID or HN: 7 or more digits (Thai and full-width too), up to 3 spaces / dashes / dots / brackets between them. Not "/": blood pressures (120/80 130/85)
    function looksPersonal(s) { return /\d(?:[\s.\-()]{0,3}\d){6,}/.test(String(s).normalize('NFKC').replace(/[๐-๙]/g, function (c) { return c.charCodeAt(0) - 0x0E50; })); }
    // LINE on a slow network: the sign-in may not be linked to its user yet, and the rules would refuse everything (index.html; never rejects).
    // Not in a LIFF preview: there the sign-in is the admin's, and linking it would write to the real database
    function linked() { return Promise.resolve(!S.present && !viewOnly() && typeof window.ensureAuthLink === 'function' ? window.ensureAuthLink() : null); }
    function sorted(list, st) { return list.filter(function (q) { return q.status === st; }).sort(function (a, b) { return (b.votes || 0) - (a.votes || 0) || (a.ms || 0) - (b.ms || 0); }); }

    // ── the four writes: each is one batch, so the count and the vote docs never drift apart ──
    function refs(d, qid, pid) { return { q: d.collection('lantern_questions').doc(qid), a: d.collection('lantern_askers').doc(qid), v: d.collection('lantern_votes').doc(qid + '_' + pid) }; }
    function saveAsk(d, pid, text, name) {
        var id = d.collection('lantern_questions').doc().id, r = refs(d, id, pid), b = d.batch();
        b.set(r.q, { text: text, name: name, status: 'open', votes: 1, createdAt: stamp() });
        b.set(r.a, { pid: pid, createdAt: stamp() });
        b.set(r.v, { qid: id, pid: pid, at: stamp() });
        return b.commit().then(function () { return id; });
    }
    function saveVote(d, pid, qid, on) {
        var r = refs(d, qid, pid), b = d.batch();
        b.update(r.q, { votes: plus(on ? 1 : -1) });
        if (on) b.set(r.v, { qid: qid, pid: pid, at: stamp() }); else b.delete(r.v);
        return b.commit();
    }
    function saveStatus(d, qid, st) { return d.collection('lantern_questions').doc(qid).update({ status: st }); }
    function saveRemove(d, qid) { var r = refs(d, qid, ''), b = d.batch(); b.delete(r.q); b.delete(r.a); return b.commit(); }

    // ── data ──
    function load() {
        var run = ++S.run, d = store(), pid = person();
        Promise.resolve(typeof ensureFirebaseAuthReady === 'function' ? ensureFirebaseAuthReady(10000) : null).then(function () { return run === S.run ? linked() : null; }).then(function () {
            if (run !== S.run) return;
            if (!d || typeof d.collection !== 'function') throw new Error('no db');
            if (S.present || !pid || viewOnly()) return;
            return Promise.all(['lantern_votes', 'lantern_askers'].map(function (c) { return d.collection(c).where('pid', '==', pid).get(); })).then(function (r) {
                if (run !== S.run) return;
                r[0].docs.forEach(function (x) { S.votes[x.data().qid] = true; });
                r[1].docs.forEach(function (x) { S.mine[x.id] = true; });
            });
        }).then(function () {   // own votes first, then the board: a question never shows "Vote" when this person already voted
            if (run !== S.run) return;
            S.off = d.collection('lantern_questions').orderBy('createdAt', 'desc').limit(LIMIT).onSnapshot(function (snap) {
                S.qs = snap.docs.map(function (x) {
                    var q = x.data({ serverTimestamps: 'estimate' }) || {}, c = q.createdAt;
                    return { id: x.id, text: q.text, name: q.name, status: q.status, votes: Number(q.votes) || 0, ms: c && c.toMillis ? c.toMillis() : 0 };
                });
                paint();
            }, failed);
        }).catch(function (e) { if (run === S.run) failed(e); });
    }
    function failed(e) { console.warn('question lanterns:', e && (e.code || e.message)); S.msg = t().load; if (!S.qs) S.qs = []; paint(); }
    function stop() { S.run++; if (S.off) S.off(); S.off = null; }

    // ── screen ──
    function row(q, i) {
        var L = t(), open = q.status === 'open', top = open && i === 0 && q.votes > 0, mine = !!S.votes[q.id], canVote = open && !S.present;
        var n = q.votes + '<span>' + (canVote ? (mine ? L.voted : L.vote) : L.votes) + '</span>';
        var acts = (S.present ? '<button type="button" class="ql-act' + (open ? ' ok' : '') + '" data-st="' + (open ? 'done' : 'open') + '">' + (open ? L.mark : L.back) + '</button>' : '') +
            (S.present || S.mine[q.id] ? '<button type="button" class="ql-act' + (S.sure === q.id ? ' sure' : '') + '" data-del title="' + L.del + '" aria-label="' + (S.sure === q.id ? L.sure : L.del) + '">🗑' + (S.sure === q.id ? ' ' + L.sure : '') + '</button>' : '');
        return '<article class="ql-q' + (top ? ' top' : '') + '"' + (S.busy[q.id] ? ' aria-busy="true"' : '') + ' data-id="' + esc(q.id) + '">' +
            (canVote ? '<button type="button" class="ql-vote" data-vote aria-pressed="' + mine + '" aria-label="' + L.vote + ' · ' + q.votes + ' ' + L.votes + '">' + n + '</button>' : '<div class="ql-vote off">' + n + '</div>') +
            '<div class="ql-b"><p>' + esc(q.text) + '</p><div class="ql-meta"><span class="ql-who">' + esc(q.name || L.anon) + '</span>' + (top ? '<span>' + L.first + '</span>' : '') + acts + '</div></div></article>';
    }
    function paint() {
        if (!ov || !ov.open) return;
        var L = t(), qs = S.qs || [], open = sorted(qs, 'open'), done = sorted(qs, 'done'), show = S.tab === 'open' ? open : done;
        var f = document.activeElement, at = f && f.closest && f.closest('.ql-q'), keep = at && { id: at.dataset.id, key: ['vote', 'st', 'del'].filter(function (k) { return k in f.dataset; })[0] };
        $('[data-tab=open]').innerHTML = L.open + ' <b>' + open.length + '</b>'; $('[data-tab=done]').innerHTML = L.done + ' <b>' + done.length + '</b>';
        ov.querySelectorAll('[data-tab]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tab === S.tab)); });
        var msg = S.msg || (viewOnly() && !S.present ? L.view : ''); if ($('.ql-msg').textContent !== msg) $('.ql-msg').textContent = msg;
        $('.ql-list').innerHTML = show.length ? show.map(row).join('') : '<div class="ql-empty">' + (!S.qs ? L.loading : S.tab === 'open' ? L.none : L.noDone) + '</div>';
        if (keep && keep.key) { var a = [].filter.call(ov.querySelectorAll('.ql-q'), function (x) { return x.dataset.id === keep.id; })[0], b = a && a.querySelector('[data-' + keep.key + ']'); if (b) b.focus({ preventScroll: true }); }   // a live update must not drop the keyboard's place
    }
    function build() {
        var L = t(), flags = new Array(15).join('<i></i>');
        ov.setAttribute('aria-label', L.title); ov.classList.toggle('present', S.present);
        ov.innerHTML = '<div class="ql-awning" aria-hidden="true"></div><div class="ql-wrap"><div class="ql-flags" aria-hidden="true">' + flags + '</div>' +
            '<header><h1>' + L.title + '<small>' + L.sub + '</small></h1><button type="button" class="ql-moon" aria-label="' + L.moon + '" title="' + L.moon + '"></button>' +
            '<button type="button" class="ql-x" aria-label="' + L.close + '" title="' + L.close + '">✕</button></header>' +
            '<div class="ql-bar" role="group" aria-label="' + L.lines + '"><button type="button" class="ql-tab" data-tab="open"></button><button type="button" class="ql-tab" data-tab="done"></button></div>' +
            '<div class="ql-msg" role="status"></div><div class="ql-list"></div></div>' +
            (S.present ? '' : '<div class="ql-ask"><button type="button" class="ql-new">' + L.ask + '</button></div>' +
            '<dialog class="ql-dlg" aria-labelledby="ql-h"><h2 id="ql-h">' + L.h + '</h2><textarea maxlength="' + MAX + '" aria-label="' + L.h + '" placeholder="' + esc(L.ph) + '"></textarea><div class="ql-n">0/' + MAX + '</div>' +
            '<p class="ql-note warn">⚠️ ' + L.warn + '</p><label><input type="checkbox" checked> ' + L.noname + '</label><input type="text" maxlength="' + NAME + '" placeholder="' + L.name + '" aria-label="' + L.name + '" hidden>' +
            '<p class="ql-note who">' + L.privacy + '</p><p class="ql-err" role="alert"></p>' +
            '<div class="ql-row"><button type="button" class="no">' + L.cancel + '</button><button type="button" class="go">' + L.send + '</button></div></dialog>');
        if (!S.present) {
            var ta = $('textarea'), box = $('input[type=checkbox]'), nm = $('input[type=text]');
            ta.oninput = function () { $('.ql-n').textContent = ta.value.length + '/' + MAX; $('.ql-err').textContent = ''; };
            nm.oninput = function () { $('.ql-err').textContent = ''; };
            box.onchange = function () { nm.hidden = box.checked; $('.ql-note.who').textContent = box.checked ? L.privacy : L.named; $('.ql-err').textContent = ''; };
        }
    }
    function ask() {   // the draft text stays after Cancel, the nickname never does: each ask starts without a name
        var box = $('input[type=checkbox]'), nm = $('input[type=text]');
        box.checked = true; nm.value = ''; box.onchange(); S.msg = ''; paint();
        $('.ql-dlg').showModal(); $('textarea').focus();
    }
    function relang() {   // the language changed while the board is open: same board, same draft, new words
        card();
        if (!ov || !ov.open || S.sending) return;
        var dlg = $('.ql-dlg'), was = dlg && { open: dlg.open, text: $('textarea').value, anon: $('input[type=checkbox]').checked, name: $('input[type=text]').value,
            err: ['short', 'digits', 'fail'].filter(function (k) { return Object.keys(T).some(function (l) { return T[l][k] === $('.ql-err').textContent; }); })[0] };
        build();
        if (was) {
            var ta = $('textarea'), box = $('input[type=checkbox]');
            ta.value = was.text; ta.oninput(); $('input[type=text]').value = was.name; box.checked = was.anon; box.onchange(); if (was.err) $('.ql-err').textContent = t()[was.err];
            if (was.open) { $('.ql-dlg').showModal(); ta.focus(); }
        }
        paint();
    }
    function fly() { var f = document.createElement('div'); f.className = 'ql-fly'; f.style.left = (10 + Math.random() * 80) + 'vw'; ov.appendChild(f); setTimeout(function () { f.remove(); }, 5200); }

    // ── actions ──
    function canWrite() {
        if (viewOnly()) return false;
        if (typeof requireRegistered === 'function' && window.myRegistered === false) { close(); requireRegistered(); return false; }
        return !!person();
    }
    function run(key, job, undo) {   // one write at a time per question
        if (S.busy[key]) return Promise.resolve(false);
        S.busy[key] = true; S.msg = ''; paint();
        return linked().then(job).then(function () { return true; }, function (e) { console.warn('question lanterns:', e && (e.code || e.message)); if (undo) undo(); S.msg = t().fail; return false; })
            .then(function (ok) { delete S.busy[key]; paint(); return ok; });
    }
    function vote(qid) {
        if (S.busy[qid] || !canWrite()) return;
        var on = !S.votes[qid], set = function (v) { if (v) S.votes[qid] = true; else delete S.votes[qid]; };
        set(on);
        run(qid, function () { return saveVote(store(), person(), qid, on); }, function () { set(!on); });
    }
    function remove(qid) {
        if (S.sure !== qid) { S.sure = qid; paint(); return; }   // 1st tap asks, 2nd tap removes
        S.sure = ''; run(qid, function () { return saveRemove(store(), qid); });
    }
    function send() {
        var ta = $('textarea'), nm = $('input[type=text]'), go = $('.go'), err = $('.ql-err'), L = t();
        var text = ta.value.trim(), name = $('input[type=checkbox]').checked ? '' : nm.value.trim();
        if (text.length < MIN) { err.textContent = L.short; ta.focus(); return; }
        if (text.length > MAX || name.length > NAME) { var long = text.length > MAX; err.textContent = long ? text.length + '/' + MAX : name.length + '/' + NAME; (long ? ta : nm).focus(); return; }   // an IME can pass maxlength
        if (looksPersonal(text) || looksPersonal(name)) { err.textContent = L.digits; (looksPersonal(text) ? ta : nm).focus(); return; }
        if (go.disabled || !canWrite()) return;
        S.sending = go.disabled = true; go.textContent = L.sending;
        return linked().then(function () { return saveAsk(store(), person(), text, name); }).then(function (id) {
            S.votes[id] = S.mine[id] = true; if (!go.isConnected) { paint(); return; }   // closed and opened again while sending: the new sheet is not this one
            S.tab = 'open'; S.msg = ''; ta.value = ''; ta.oninput(); $('.ql-dlg').close(); paint(); fly();
        }).catch(function (e) { console.warn('question lanterns:', e && (e.code || e.message)); if (go.isConnected) err.textContent = t().fail; else { S.msg = t().fail; paint(); } })
            .then(function () { if (!go.isConnected) return; S.sending = go.disabled = false; go.textContent = t().send; if (L !== t()) relang(); });
    }
    function click(e) {
        var b = e.target.closest('button'), q = e.target.closest('.ql-q'), id = q && q.dataset.id;
        if (S.sure && !(b && 'del' in b.dataset)) { S.sure = ''; paint(); }
        if (!b) return;
        if (b.matches('.ql-x')) close();
        else if (b.matches('.ql-moon')) fly();   // Easter egg: tap the moon
        else if (b.dataset.tab) { S.tab = b.dataset.tab; S.msg = ''; paint(); }
        else if (b.matches('.ql-new')) { if (canWrite()) ask(); }
        else if (b.matches('.no')) $('.ql-dlg').close();
        else if (b.matches('.go')) send();
        else if ('vote' in b.dataset) vote(id);
        else if (b.dataset.st) run(id, function () { return saveStatus(store(), id, b.dataset.st); });
        else if ('del' in b.dataset) remove(id);
    }
    function close() { if (ov && ov.open) ov.close(); }
    function open(opts) {
        if (!ov) {
            ov = document.createElement('dialog'); ov.id = 'ql-ov'; ov.className = 'lang-no-toggle'; ov.tabIndex = -1;
            ov.addEventListener('click', click);
            ov.addEventListener('close', function (e) { if (e.target === ov) { stop(); document.documentElement.style.overflow = ''; } });
            document.body.appendChild(ov);
        }
        if (ov.open) return;
        Object.assign(S, { present: !!(opts && opts.present), tab: 'open', qs: null, votes: {}, mine: {}, busy: {}, sure: '', msg: '', sending: false });
        build(); ov.showModal(); ov.focus(); document.documentElement.style.overflow = 'hidden'; paint(); load();
    }
    function card() {
        var box = document.getElementById('section-lanterns'); if (!box) return;
        box.innerHTML = '<button type="button" class="ql-card lang-no-toggle"><span aria-hidden="true">🏮</span><b>' + t().title + '<small>' + t().sub + '</small></b></button>';
        box.firstChild.onclick = function () { open(); };
    }
    card();
    document.addEventListener('lang-changed', relang);

    window.QuestionLanterns = { open: open, close: close, api: api, saveAsk: saveAsk, saveVote: saveVote, saveStatus: saveStatus, saveRemove: saveRemove, looksPersonal: looksPersonal };
})();
