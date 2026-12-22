// V101.487 🧠 Daily Quiz — replaces the daily 📰 article popup (owner 2026-12-08: "ปรับให้เป็น daily quiz แทน Articles ที่ขึ้นมารายวัน /
// Articles ไปหาอ่านเองใน History"; picks: questions from the quiz bank + sets made for it, 3 a day, +1 Beri for finishing). docs/features/daily-quiz.md
// • Once a Bangkok day the sheet opens (the slot the article popup had; it yields to the 🔔 "still to do" sheet, where it is a row).
// • 3 single-answer questions, one at a time: tap = locked, the key green, a wrong pick red, the explanation under it.
// • Everyone gets the same 3 on a day: the pool (R3) in a fixed hashed order, 3 per day in turn (R2 / R4).
// • State: users/{uid}.dailyQuiz.<YYYY-MM-DD> = { q: ['quizId#index' ×3], a: [choice|null ×3], ok, done, at } and dailyQuizPopDay.
//   Nothing goes into quiz attempts, pts or rankings. Finishing asks awardAct('dailyQuiz') (+1 Beri, once a day, checked on the server).
// • History: one 🧠 row per day (tap = the questions, your answers, the key, the explanations); today's unfinished row has ▶ Continue.
// V101.489 (owner): a 🇹🇭 / 🇺🇸 / 🇰🇷 capsule on the 1 / 3 row translates the question, its choices and the explanation ("Daily Quiz อยากให้มีปุ่มเปลี่ยนภาษาด้วยครับ");
//   the admin-made translation on the quiz first, else the quiz runner's translator (qtTranslateText), kept in this browser. Same choice as the quiz page (quizUiLang).
//   The score page has ‹ Review next to Done, and every answered question ‹ back ("แถวเดียวกับ done ควรจะมีย้อนไปดูข้อก่อนหน้าได้").
//   No "✓ Correct" / "✗ Not quite" line any more ("✓ Correct ไม่ต้องแสดง เนื่องจากสีบอกแล้ว") — the green key / red pick say it; screen readers still hear it.
// V101.514: the score page / History show each question's stem first (2 lines, tap = all), then You wrote / You chose / Answer on their own lines.
// V101.513 R13 (owner: "Daily Quiz 3 ข้อ ให้ตอบแบบ Open ก่อน ไม่เห็นตัวเลือก หลังครบ ให้ตอบอีกครั้งแบบมีตัวเลือก"): Round 1 = the 3 questions without choices,
//   a text box each (Skip / Next, ‹ back, nothing marked); then Round 2 = the choices as before. Only the choices count (score, Beri, History).
//   Typed answers stay in this browser (localStorage dqOpen_<uid>_<day>), never in Firestore; the score page / History show You wrote · You chose · Answer.
// V101.578 R14 (owner 2026-12-22: "Daily Quiz ให้ปิดการเปิด แบบ auto หากต้องการให้เปิด auto ต้องให้ user เปิดเองที่ setting"): the sheet no longer opens
//   by itself unless users/{uid}.dailyQuizAutoOpen === true (⚙ Settings in Info → "Open Daily Quiz automatically"; missing = off, so nobody gets it
//   on by default). Opening it by hand (History ▶ Continue, the 🔔 "still to do" row) works as before.
(function () {
    'use strict';
    var N = 3, TAG = 'daily-quiz', BKK = 7 * 3600e3;
    var S = { armed: false, tries: 0, cur: null };
    var T = {
        en: { title: 'Daily Quiz', of: function (i, n) { return i + ' / ' + n; }, next: 'Next', finish: 'See my score', done: 'Done', right: 'Correct', wrong: 'Not quite',
            score: function (k, n) { return k + ' of ' + n + ' correct'; }, beri: '🪙 +1 Beri', cont: '▶ Continue', yours: 'Your answer', key: 'Answer', gone: 'This question was removed',
            close: 'Close', hint: 'Back tomorrow with 3 new ones', back: '‹', backL: 'Previous question', review: '‹ Review', notyet: 'Not answered', row: function (k, n) { return k + '/' + n; },
            lang: 'Question language', orig: 'Original', trWait: '⏳ Translating…', trFail: '⚠️ Could not translate — original shown', r1: 'Round 1 · Your own answer', r2: 'Round 2 · Choices', ph: 'Type your answer — no choices yet', skip: 'Skip', toPick: 'Answer again with choices ▸', wrote: 'You wrote', chose: 'You chose', skipped: '(skipped)', box: 'Your answer' },
        th: { title: 'Daily Quiz', of: function (i, n) { return i + ' / ' + n; }, next: 'ข้อต่อไป', finish: 'ดูคะแนน', done: 'เสร็จแล้ว', right: 'ถูกต้อง', wrong: 'ยังไม่ใช่',
            score: function (k, n) { return 'ถูก ' + k + ' จาก ' + n + ' ข้อ'; }, beri: '🪙 +1 Beri', cont: '▶ ทำต่อ', yours: 'คุณตอบ', key: 'เฉลย', gone: 'ข้อนี้ถูกลบไปแล้ว',
            close: 'ปิด', hint: 'พรุ่งนี้มีชุดใหม่อีก 3 ข้อ', back: '‹', backL: 'ข้อก่อนหน้า', review: '‹ ดูเฉลย', notyet: 'ยังไม่ได้ตอบ', row: function (k, n) { return k + '/' + n; },
            lang: 'ภาษาของคำถาม', orig: 'ต้นฉบับ', trWait: '⏳ กำลังแปล…', trFail: '⚠️ แปลไม่ได้ — แสดงต้นฉบับ', r1: 'รอบ 1 · พิมพ์คำตอบเอง', r2: 'รอบ 2 · เลือกคำตอบ', ph: 'พิมพ์คำตอบของคุณ — ยังไม่มีตัวเลือก', skip: 'ข้าม', toPick: 'ตอบอีกครั้งแบบมีตัวเลือก ▸', wrote: 'คุณพิมพ์', chose: 'คุณเลือก', skipped: '(ข้าม)', box: 'คำตอบของคุณ' },
        ko: { title: 'Daily Quiz', of: function (i, n) { return i + ' / ' + n; }, next: '다음', finish: '점수 보기', done: '완료', right: '정답', wrong: '아쉬워요',
            score: function (k, n) { return n + '문제 중 ' + k + '개 정답'; }, beri: '🪙 +1 Beri', cont: '▶ 계속하기', yours: '내 답', key: '정답', gone: '삭제된 문제예요',
            close: '닫기', hint: '내일 새 3문제', back: '‹', backL: '이전 문제', review: '‹ 해설 보기', notyet: '답하지 않음', row: function (k, n) { return k + '/' + n; },
            lang: '문제 언어', orig: '원문', trWait: '⏳ 번역 중…', trFail: '⚠️ 번역 실패 — 원문 표시', r1: '1라운드 · 직접 답하기', r2: '2라운드 · 보기 선택', ph: '직접 답을 써 보세요 — 보기는 아직 없어요', skip: '건너뛰기', toPick: '보기를 보고 다시 답하기 ▸', wrote: '내가 쓴 답', chose: '내 선택', skipped: '(건너뜀)', box: '내 답' }
    };
    var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var msOf = function (t) { return t == null ? NaN : typeof t === 'number' ? t : t.toMillis ? t.toMillis() : t instanceof Date ? t.getTime() : typeof t.seconds === 'number' ? t.seconds * 1000 : (Date.parse(t) || NaN); };
    function bkkDay(ms) { return new Date(ms + BKK).toISOString().slice(0, 10); }
    function uiLang() { var b = document.body; return b && b.classList.contains('lang-th-on') ? 'th' : b && b.classList.contains('lang-kr-on') ? 'ko' : 'en'; }
    function L() { return T[uiLang()] || T.en; }

    // ---- pure part (also used by the test)
    function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
    function optText(o) { return o && typeof o === 'object' ? String(o.text || o.label || '') : String(o == null ? '' : o); }
    function keyOf(q) { var c = q && q.correct; if (Array.isArray(c)) { if (c.length !== 1) return -1; c = c[0]; } var n = Number(c); return c === '' || c == null || !Number.isInteger(n) ? -1 : n; }
    // the quiz bank keeps the stem in q.q (V101.488; question / text for older or hand-made sets) and an optional case text in q.content
    function qText(q) { return String((q && (q.q || q.question || q.text)) || '').trim(); }
    function stem(q) { var c = String((q && q.content) || '').trim(); return (c ? md(c) + '<br>' : '') + md(qText(q)); }
    // R3: single-answer multiple choice with an explanation
    function usable(q) {
        if (!q || (q.type && q.type !== 'choice')) return false;
        var o = Array.isArray(q.options) ? q.options : [];
        if (o.length < 2 || o.some(function (x) { return !optText(x).trim(); })) return false;
        var k = keyOf(q);
        return k >= 0 && k < o.length && !!qText(q) && !!String(q.explanation || '').trim();
    }
    function tagged(z) {
        var l = [].concat(Array.isArray(z.tagList) ? z.tagList : [], Array.isArray(z.tags) ? z.tags : typeof z.tags === 'string' ? z.tags.split(/[,\s]+/) : []);
        return l.some(function (t) { return String(t || '').toLowerCase().replace(/^#/, '') === TAG; });
    }
    // R3: a quiz that is NOT live now and either ended (its deadline passed) or is a set made for the Daily Quiz (tag daily-quiz)
    function eligible(z, now) {
        if (!z || !z.id || String(z.id).indexOf('--') === 0 || z.isActive === true || z.isPoll || z.quizType === 'read_only') return false;
        if (tagged(z)) return true;
        var dl = msOf(z.deadline);
        return Number.isFinite(dl) && dl < now;
    }
    function pool(quizzes, now) {
        var out = [];
        (quizzes || []).forEach(function (z) {
            if (!eligible(z, now)) return;
            (z.questions || []).forEach(function (q, i) { if (usable(q)) out.push(z.id + '#' + i); });
        });
        return out.sort(function (a, b) { return (hash(a) - hash(b)) || (a < b ? -1 : a > b ? 1 : 0); });
    }
    // R2 / R4: day d takes the next N keys of the hashed order, so a question comes back only after the whole pool went round
    function pickDay(keys, day) {
        if (!keys.length) return [];
        var d = Math.floor(Date.parse(day + 'T00:00:00Z') / 864e5), n = Math.min(N, keys.length), start = ((d * N) % keys.length + keys.length) % keys.length, out = [];
        for (var j = 0; j < n; j++) out.push(keys[(start + j) % keys.length]);
        return out;
    }
    function find(quizzes, key) {
        var p = String(key).split('#'), z = (quizzes || []).filter(function (x) { return x.id === p[0]; })[0];
        var q = z && (z.questions || [])[Number(p[1])];
        return q && usable(q) ? q : null;
    }
    function okCount(quizzes, e) {
        return (e.q || []).reduce(function (n, k, i) { var q = find(quizzes, k); return n + (q && e.a && e.a[i] === keyOf(q) ? 1 : 0); }, 0);
    }

    // ---- question language (V101.489, R9)
    var FLAG = { th: '🇹🇭', en: '🇺🇸', ko: '🇰🇷' }, TR = {}, PEND = {};
    function srcLang(q) { var t = qText(q) + ' ' + String((q && q.content) || ''); return /[\u0E00-\u0E7F]/.test(t) ? 'th' : /[\uAC00-\uD7AF]/.test(t) ? 'ko' : 'en'; }
    function qLang() { var l = ''; try { l = localStorage.getItem('quizUiLang') || ''; } catch (e) { /* private mode */ } return l === 'orig' || FLAG[l] ? l : 'th'; }   // V101.512 (owner: "Daily Quiz ให้ default เป็น ภาษาไทย ก่อน"): never chosen = Thai
    function canTr() { return typeof window.qtTranslateText === 'function'; }
    function sigOf(q) { return String(hash([qText(q), String(q.content || ''), (q.options || []).map(optText).join('\u0001'), String(q.explanation || '')].join('\u0002'))); }
    function trId(k, l) { return 'dq_tr_' + k + '_' + l; }
    function withTr(q, t) { return Object.assign({}, q, { q: t.q || qText(q), content: t.content != null ? t.content : q.content, options: t.options, explanation: t.explanation || q.explanation }); }
    // the question in language l: q itself (original / already in l), the translated copy, or null (not translated yet)
    function inLang(k, q, l) {
        if (l === 'orig' || l === srcLang(q)) return q;
        var id = trId(k, l), t = TR[id];
        if (!t) { try { t = JSON.parse(localStorage.getItem(id) || 'null'); } catch (e) { t = null; } }
        if (!t || t.sig !== sigOf(q) || !Array.isArray(t.options) || t.options.length !== q.options.length) return null;
        TR[id] = t; return withTr(q, t);
    }
    // the admin's translation stored on the quiz (quizzes/{id}.translations.<l>.questions[i]) while it still fits this question
    function prebuilt(k, q, l) {
        var p = String(k).split('#'), z = (quizzes() || []).filter(function (x) { return x.id === p[0]; })[0];
        var pre = z && z.translations && z.translations[l] && Array.isArray(z.translations[l].questions) ? z.translations[l].questions[Number(p[1])] : null;
        if (!pre || !pre.q || !Array.isArray(pre.options) || pre.options.length !== q.options.length) return null;
        if (pre.src && typeof window.qtSrcSig === 'function' && pre.src !== window.qtSrcSig(q)) return null;
        return pre;
    }
    function fetchTr(k, q, l) {
        var id = trId(k, l); if (PEND[id] || !canTr()) return;
        PEND[id] = 1; S.trFail = false;
        var pre = prebuilt(k, q, l), one = function (t) { return String(t || '').trim() ? Promise.resolve(window.qtTranslateText(String(t), l, 'intern_quiz_translate', String(k).split('#')[0])).then(function (r) { return (r && r.text) || t; }) : Promise.resolve(t || ''); };
        Promise.all([pre ? pre.q : one(qText(q)), pre && pre.content != null ? pre.content : one(q.content),
            Promise.all(q.options.map(function (o, j) { return pre && String(pre.options[j] || '').trim() ? pre.options[j] : one(optText(o)); })), one(q.explanation)])
            .then(function (r) {
                var t = { sig: sigOf(q), q: r[0], content: r[1], options: r[2], explanation: r[3] };
                TR[id] = t; try { localStorage.setItem(id, JSON.stringify(t)); } catch (e) { /* full: kept for this visit */ }
            }, function (e) { S.trFail = true; console.warn('dailyQuiz translate:', e && e.message); })
            .then(function () { delete PEND[id]; render(); });
    }
    function setLang(l) {
        try { localStorage.setItem('quizUiLang', FLAG[l] ? l : 'orig'); } catch (e) { /* private mode */ }
        S.trFail = false; render();
    }
    // the capsule: the original (its own flag) + the other two languages
    function langBar(q) {
        if (!canTr()) return '';
        var src = srcLang(q), now = qLang(), W = L();
        if (now === src) now = 'orig';
        return '<span class="dq-lang" role="group" aria-label="' + esc(W.lang) + '">' + ['orig'].concat(['th', 'en', 'ko'].filter(function (l) { return l !== src; })).map(function (l) {
            var on = now === l;
            return '<button type="button" data-l="' + l + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" title="' + esc(l === 'orig' ? W.orig : l.toUpperCase()) + '" onclick="dailyQuiz.lang(\'' + l + '\')">' + FLAG[l === 'orig' ? src : l] + '</button>';
        }).join('') + '</span>';
    }

    // ---- data
    function me() { return window.myUserDoc || {}; }
    function uid() { return typeof userId !== 'undefined' ? userId : ''; }
    function blocked() { var u = uid(); return !u || u === 'preview-admin' || (typeof isPreview !== 'undefined' && isPreview) || window.myRegistered === false; }
    function quizzes() { return window.quizzesLoaded && typeof quizzesCache !== 'undefined' && Array.isArray(quizzesCache) ? quizzesCache : null; }   // null until the first quizzes snapshot
    function today() { return bkkDay(Date.now()); }
    function entry(day) { var e = (me().dailyQuiz || {})[day]; return e && Array.isArray(e.q) && e.q.length ? e : null; }
    function write(fields) {
        if (blocked() || !window.db) return Promise.resolve();
        return window.db.collection('users').doc(uid()).set(fields, { merge: true }).catch(function (e) { console.warn('dailyQuiz write:', e && e.message); });
    }
    // R13: the open round's typed answers — this browser only, never written to Firestore
    var OPMAX = 300;
    function opKey(day) { return 'dqOpen_' + uid() + '_' + day; }
    function opGet(day) {
        var o = null; try { o = JSON.parse(localStorage.getItem(opKey(day)) || 'null'); } catch (e) { o = null; }
        return o && Array.isArray(o.o) ? o : null;
    }
    function opPut(day, o) { try { localStorage.setItem(opKey(day), JSON.stringify(o)); } catch (e) { /* private mode: kept for this visit only */ } }
    function opLine(o, i) { if (!o || !o.done) return null; var t = String(o.o[i] == null ? '' : o.o[i]).trim(); return t || null; }
    // local copy first (the sheet and History do not wait for the snapshot)
    function save(day, e) {
        var m = window.myUserDoc = window.myUserDoc || {};
        m.dailyQuiz = m.dailyQuiz || {}; m.dailyQuiz[day] = e;
        var w = { dailyQuiz: {} }; w.dailyQuiz[day] = { q: e.q, a: e.a, ok: e.ok, done: e.done, at: e.at };
        refreshHistory();
        return write(w);
    }
    // today's questions: the saved ones once picked (they stay even if the pool changes), else today's pick
    function todays() {
        var day = today(), e = entry(day);
        if (e) return { day: day, e: e };
        var qs = quizzes(); if (!qs) return null;
        var keys = pickDay(pool(qs, Date.now()), day);
        if (keys.length < N) return null;   // too few questions in the pool: no Daily Quiz today
        return { day: day, e: { q: keys, a: keys.map(function () { return null; }), ok: 0, done: false, at: Date.now() }, fresh: true };
    }
    // the 🔔 "still to do" sheet asks: null while the quizzes have not loaded, else whether today's quiz is still open
    function owed() {
        if (blocked()) return false;
        var t = todays(); if (t === null && !quizzes()) return null;
        return !!t && !t.e.done;
    }

    // ---- sheet
    function css() {
        if (document.getElementById('dq-css')) return;
        var s = document.createElement('style'); s.id = 'dq-css';
        s.textContent = '#dq-back{position:fixed;inset:0;z-index:10040;background:rgba(15,23,42,.5);animation:dqFade .15s ease-out}' +
            '#dq-sheet{position:fixed;left:0;right:0;bottom:0;z-index:10041;max-width:560px;max-height:88vh;overflow:auto;margin:0 auto;box-sizing:border-box;border-radius:22px 22px 0 0;padding:12px 16px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(180deg,#eef2ff 0%,#fff 55%);box-shadow:0 -10px 30px rgba(15,23,42,.2);color:#1e293b;font-family:Kanit,sans-serif;text-align:left;animation:dqUp .2s ease-out}' +
            '#dq-sheet button{margin:0;width:auto;min-height:0;font-family:inherit}' +
            '#dq-sheet .dq-head{display:flex;align-items:center;gap:8px;margin-bottom:10px}#dq-sheet .dq-head b{font-size:17px;color:#3730a3}#dq-sheet .dq-head .dq-ic{font-size:22px}' +
            '#dq-sheet .dq-dots{display:flex;gap:5px;margin-left:auto}#dq-sheet .dq-dots i{width:9px;height:9px;border-radius:50%;background:#c7d2fe}#dq-sheet .dq-dots i.ok{background:#22c55e}#dq-sheet .dq-dots i.no{background:#ef4444}#dq-sheet .dq-dots i.now{box-shadow:0 0 0 2px #6366f1}' +
            '#dq-sheet .dq-x{flex:none;width:36px;height:36px;border:0;border-radius:50%;background:#e0e7ff;color:#3730a3;font-size:16px;cursor:pointer}' +
            '#dq-sheet .dq-n{font-size:12px;font-weight:800;color:#6366f1}#dq-sheet .dq-q{margin:2px 0 10px;font-size:16px;line-height:1.55;font-weight:600;overflow-wrap:anywhere}' +
            '#dq-sheet .dq-o{display:flex;align-items:flex-start;justify-content:flex-start;gap:10px;width:100%;box-sizing:border-box;min-height:46px;margin:0 0 8px;padding:10px 12px;border:1.5px solid #c7d2fe;border-radius:14px;background:#fff;color:inherit;font-size:15px;line-height:1.45;text-align:left;cursor:pointer;overflow-wrap:anywhere}' +
            '#dq-sheet .dq-o b{flex:none;width:24px;height:24px;border-radius:50%;background:#eef2ff;color:#4338ca;font-size:13px;line-height:24px;text-align:center}' +
            '#dq-sheet .dq-o.key{border-color:#22c55e;background:#f0fdf4}#dq-sheet .dq-o.key b{background:#22c55e;color:#fff}' +
            '#dq-sheet .dq-o.bad{border-color:#ef4444;background:#fef2f2}#dq-sheet .dq-o.bad b{background:#ef4444;color:#fff}#dq-sheet .dq-o[disabled]{cursor:default;opacity:1}' +
            '#dq-sheet .dq-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}#dq-sheet .dq-o.key+.dq-sr,#dq-sheet .dq-why{margin-top:2px}' +
            '#dq-sheet .dq-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;min-height:30px}#dq-sheet .dq-ts{font-size:12px;color:#64748b}' +
            '#dq-sheet .dq-lang{display:inline-flex;margin-left:auto;padding:2px;border-radius:999px;background:#e0e7ff}#dq-sheet .dq-lang button{min-width:36px;height:28px;padding:0 6px;border:0;border-radius:999px;background:transparent;font-size:16px;line-height:28px;cursor:pointer;opacity:.55}' +
            '#dq-sheet .dq-lang button.on{background:#fff;opacity:1;box-shadow:0 1px 3px rgba(15,23,42,.15)}' +
            '#dq-sheet .dq-why,.dq-hx .dq-why{padding:9px 12px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;font-size:14px;line-height:1.6;overflow-wrap:anywhere}' +
            '#dq-sheet .dq-btns{display:flex;gap:8px;margin-top:12px}#dq-sheet .dq-btns .dq-go{flex:1;margin-top:0}' +
            '#dq-sheet .dq-back{flex:none;min-width:56px;min-height:46px;padding:0 14px;border:1.5px solid #c7d2fe;border-radius:14px;background:#fff;color:#4338ca;font-size:15px;font-weight:800;cursor:pointer}' +
            '#dq-sheet .dq-go{display:block;width:100%;min-height:46px;margin-top:12px;border:0;border-radius:14px;background:linear-gradient(135deg,#6366f1,#4f46e5);color:#fff;font-size:15px;font-weight:800;cursor:pointer}' +
            '#dq-sheet .dq-end{text-align:center;padding:10px 0 4px}#dq-sheet .dq-end .big{font-size:44px;line-height:1}#dq-sheet .dq-end b{display:block;margin-top:8px;font-size:19px;color:#3730a3}#dq-sheet .dq-end small{display:block;margin-top:4px;font-size:13px;color:#64748b}' +
            '#dq-sheet .dq-beri{display:inline-block;margin-top:8px;padding:3px 12px;border-radius:999px;background:#fef3c7;color:#92400e;font-weight:800}' +
            '.dq-hx{display:flex;flex-direction:column;gap:10px}.dq-hx .dq-hq{font-weight:600;line-height:1.5}.dq-hx .dq-ha{font-size:13px;margin:3px 0 5px}.dq-hx .dq-ha .ok{color:#15803d;font-weight:700}.dq-hx .dq-ha .no{color:#b91c1c;font-weight:700}' +
            '.dq-hx .dq-cont{align-self:flex-start;min-height:40px;padding:0 16px;border:0;border-radius:999px;background:#4f46e5;color:#fff;font:800 14px Kanit,sans-serif;cursor:pointer}' +
            '#dq-sheet .dq-rd{display:inline-block;padding:2px 9px;border-radius:999px;background:#e0e7ff;color:#3730a3;font-size:12px;font-weight:800;white-space:nowrap}#dq-sheet .dq-rd.r1{background:#fef3c7;color:#92400e}' +
            '#dq-sheet .dq-txt{display:block;width:100%;box-sizing:border-box;min-height:96px;margin:0;padding:10px 12px;border:1.5px solid #c7d2fe;border-radius:14px;background:#fff;color:inherit;font:16px/1.5 Kanit,sans-serif;resize:vertical}#dq-sheet .dq-txt:focus{outline:2px solid #6366f1;outline-offset:1px}' +
            '#dq-sheet .dq-cnt{display:block;text-align:right;font-size:11px;color:#94a3b8;margin-top:2px}' +
            '#dq-sheet .dq-sum{display:flex;flex-direction:column;gap:8px;margin-top:10px;text-align:left}#dq-sheet .dq-sum>div,.dq-hx .dq-ow{font-size:13px;line-height:1.5;overflow-wrap:anywhere}#dq-sheet .dq-sum>div{padding:8px 10px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0}' +
            '#dq-sheet .dq-sum .w,.dq-hx .dq-ow .w{color:#475569}#dq-sheet .dq-sum .ok{color:#15803d;font-weight:700}#dq-sheet .dq-sum .no{color:#b91c1c;font-weight:700}' +
            '#dq-sheet .dq-st,.dq-hx .dq-st{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;width:100%;box-sizing:border-box;margin:0 0 4px;padding:0;min-height:0;border:0;border-radius:0;box-shadow:none;background:none;color:#1e293b;font:700 14px/1.5 Kanit,sans-serif;text-align:left;cursor:pointer;overflow-wrap:anywhere}' +
            '#dq-sheet .dq-st.open,.dq-hx .dq-st.open{display:block;-webkit-line-clamp:unset}#dq-sheet .dq-l,.dq-hx .dq-l{display:block;font-size:13px;line-height:1.5;overflow-wrap:anywhere}.dq-hx .dq-l .w{color:#475569}' +
            '#dq-sheet button:focus{outline:none}#dq-sheet button:focus-visible{outline:2px solid #6366f1;outline-offset:2px}' +
            '@keyframes dqUp{from{transform:translateY(30px);opacity:0}to{transform:none;opacity:1}}@keyframes dqFade{from{opacity:0}to{opacity:1}}@media (prefers-reduced-motion: reduce){#dq-sheet,#dq-back{animation:none}}';
        document.head.appendChild(s);
    }
    // explanations / questions may carry markdown (the quiz runner renders them): marked + DOMPurify when the page has them
    function md(t) {
        t = String(t || '');
        if (window.marked && window.DOMPurify) { try { return DOMPurify.sanitize((marked.parse || marked)(t)); } catch (e) { /* plain below */ } }
        return esc(t).replace(/\n/g, '<br>');
    }
    var ABC = 'ABCDEFGH';
    function render() {
        var c = S.cur, sh = document.getElementById('dq-sheet'); if (!c || !sh) return;
        var W = L(), qs = quizzes() || [], e = c.e, n = e.q.length;
        var dots = e.q.map(function (k, i) { var q = find(qs, k), a = e.a[i], st = a == null ? '' : q && a === keyOf(q) ? 'ok' : 'no'; return '<i class="' + st + (i === c.i && !c.end ? ' now' : '') + '"></i>'; }).join('');
        var h = '<div class="dq-head"><span class="dq-ic" aria-hidden="true">🧠</span><b id="dq-title">' + esc(W.title) + '</b><span class="dq-dots" aria-hidden="true">' + dots + '</span>' +
            '<button type="button" class="dq-x" aria-label="' + esc(W.close) + '" onclick="dailyQuiz.close()">✕</button></div>';
        if (c.phase === 'open') { renderOpen(sh, h, W, qs, e, c); return; }
        var op = opGet(c.day);
        if (c.end) {
            var k = okCount(qs, e);
            h += '<div class="dq-end"><div class="big" aria-hidden="true">' + (k === n ? '🏆' : k ? '👍' : '📚') + '</div><b>' + esc(W.score(k, n)) + '</b>' +
                (c.paid ? '<span class="dq-beri">' + esc(W.beri) + '</span>' : '') + '<small>' + esc(W.hint) + '</small></div>' + sumHtml(qs, e, op, W) +
                '<div class="dq-btns"><button type="button" class="dq-back" onclick="dailyQuiz.prev()">' + esc(W.review) + '</button>' +
                '<button type="button" class="dq-go" onclick="dailyQuiz.close()">' + esc(W.done) + '</button></div>';
        } else {
            var q = find(qs, e.q[c.i]), a = e.a[c.i];
            if (!q) { h += '<p class="dq-q">' + esc(W.gone) + '</p><button type="button" class="dq-go" onclick="dailyQuiz.next()">' + esc(c.i + 1 < n ? W.next : W.finish) + '</button>'; }
            else {
                var key = keyOf(q), locked = a != null, l = qLang(), v = inLang(e.q[c.i], q, l) || q, wait = v === q && l !== 'orig' && l !== srcLang(q) && canTr();
                if (wait && !S.trFail) fetchTr(e.q[c.i], q, l);
                h += '<div class="dq-row">' + (op && op.done ? '<span class="dq-rd">' + esc(W.r2) + '</span>' : '') + '<span class="dq-n">' + esc(W.of(c.i + 1, n)) + '</span>' + (wait ? '<span class="dq-ts" role="status">' + esc(S.trFail ? W.trFail : W.trWait) + '</span>' : '') + langBar(q) + '</div>' +
                    '<div class="dq-q">' + stem(v) + '</div>' +
                    v.options.map(function (o, j) {
                        var cls = locked ? (j === key ? ' key' : j === a ? ' bad' : '') : '';
                        return '<button type="button" class="dq-o' + cls + '" data-j="' + j + '"' + (locked ? ' disabled' : ' onclick="dailyQuiz.answer(' + j + ')"') + '><b>' + ABC.charAt(j) + '</b><span>' + esc(optText(o)) + '</span></button>';
                    }).join('');
                if (locked) {
                    h += '<span class="dq-sr" role="status">' + (a === key ? '✓ ' + esc(W.right) : '✗ ' + esc(W.wrong)) + '</span><div class="dq-why md-render">' + md(v.explanation) + '</div>' +
                        '<div class="dq-btns">' + (c.i > 0 ? '<button type="button" class="dq-back" aria-label="' + esc(W.backL) + '" onclick="dailyQuiz.prev()">' + esc(W.back) + '</button>' : '') +
                        '<button type="button" class="dq-go" onclick="dailyQuiz.next()">' + esc(c.i + 1 < n ? W.next : W.finish) + '</button></div>';
                }
            }
        }
        sh.innerHTML = h;
        var f = sh.querySelector('.dq-go') || sh.querySelector('.dq-o:not([disabled])'); if (f) f.focus();
    }
    // R13 Round 1: the question without its choices + a text box; nothing is marked
    function renderOpen(sh, h, W, qs, e, c) {
        var n = e.q.length, q = find(qs, e.q[c.i]), op = opState(c), txt = String(op.o[c.i] || '');
        if (!q) h += '<div class="dq-row"><span class="dq-rd r1">' + esc(W.r1) + '</span><span class="dq-n">' + esc(W.of(c.i + 1, n)) + '</span></div><p class="dq-q">' + esc(W.gone) + '</p>';
        else {
            var l = qLang(), v = inLang(e.q[c.i], q, l) || q, wait = v === q && l !== 'orig' && l !== srcLang(q) && canTr();
            if (wait && !S.trFail) fetchTr(e.q[c.i], q, l);
            h += '<div class="dq-row"><span class="dq-rd r1">' + esc(W.r1) + '</span><span class="dq-n">' + esc(W.of(c.i + 1, n)) + '</span>' + (wait ? '<span class="dq-ts" role="status">' + esc(S.trFail ? W.trFail : W.trWait) + '</span>' : '') + langBar(q) + '</div>' +
                '<div class="dq-q">' + stem(v) + '</div>' +
                '<textarea class="dq-txt" id="dq-txt" maxlength="' + OPMAX + '" rows="3" aria-label="' + esc(W.box) + '" placeholder="' + esc(W.ph) + '" oninput="dailyQuiz.type(this.value)">' + esc(txt) + '</textarea>' +
                '<small class="dq-cnt" aria-hidden="true">' + txt.length + ' / ' + OPMAX + '</small>';
        }
        h += '<div class="dq-btns">' + (c.i > 0 ? '<button type="button" class="dq-back" aria-label="' + esc(W.backL) + '" onclick="dailyQuiz.openPrev()">' + esc(W.back) + '</button>' : '') +
            '<button type="button" class="dq-go dq-onext" onclick="dailyQuiz.openNext()">' + esc(openLabel(W, c.i, n, txt)) + '</button></div>';
        sh.innerHTML = h;
        var f = sh.querySelector('.dq-txt') || sh.querySelector('.dq-go'); if (f) { f.focus(); if (f.setSelectionRange) { try { f.setSelectionRange(txt.length, txt.length); } catch (x) { /* not a text box */ } } }
    }
    function openLabel(W, i, n, txt) { return i + 1 >= n ? W.toPick : String(txt || '').trim() ? W.next : W.skip; }
    // R13 score page: You wrote · You chose · Answer for each question (only when this browser has the open round)
    // V101.514 (owner: "ควรแสดงโจทย์ด้วย?"): each question = its stem first (bold, 2 lines, tap = all), then one line each: You wrote / You chose / Answer
    function plain(html) { var d = document.createElement('template'); d.innerHTML = html; return (d.content.textContent || '').replace(/\s+/g, ' ').trim(); }
    function stemBtn(i, v, cls) {
        return '<button type="button" class="dq-st' + (cls ? ' ' + cls : '') + '" aria-expanded="false" onclick="event.stopPropagation(); dailyQuiz.more(this)"><b>' + (i + 1) + '.</b> ' + esc(plain(stem(v))) + '</button>';
    }
    function more(el) { if (!el) return; var on = el.classList.toggle('open'); el.setAttribute('aria-expanded', String(on)); }
    function ansLines(v, key, a, op, i, W) {
        var t = opLine(op, i);
        return (op && op.done ? '<div class="dq-l dq-lw"><span class="w">' + esc(W.wrote) + ':</span> ' + (t ? esc(t) : '<i>' + esc(W.skipped) + '</i>') + '</div>' : '') +
            '<div class="dq-l dq-lc"><span class="w">' + esc(W.chose) + ':</span> <span class="' + (a === key ? 'ok">✓ ' : 'no">✗ ') + (a == null || a < 0 ? esc(W.notyet) : ABC.charAt(a) + '. ' + esc(optText(v.options[a]))) + '</span></div>' +
            '<div class="dq-l dq-lk"><span class="w">' + esc(W.key) + ':</span> <span class="ok">' + ABC.charAt(key) + '. ' + esc(optText(v.options[key])) + '</span></div>';
    }
    // R13 score page: every question (the "You wrote" line only when this browser has the open round)
    function sumHtml(qs, e, op, W) {
        return '<div class="dq-sum">' + e.q.map(function (k, i) {
            var q = find(qs, k); if (!q) return '<div>' + (i + 1) + '. ' + esc(W.gone) + '</div>';
            var v = inLang(k, q, qLang()) || q;
            return '<div>' + stemBtn(i, v) + ansLines(v, keyOf(q), e.a[i], op, i, W) + '</div>';
        }).join('') + '</div>';
    }
    function opState(c) { return opGet(c.day) || { o: c.e.q.map(function () { return null; }), done: false, i: 0 }; }
    function typed(v) {
        var c = S.cur; if (!c || c.phase !== 'open') return;
        var o = opState(c), t = String(v == null ? '' : v).slice(0, OPMAX);
        o.o = o.o.slice(); o.o[c.i] = t; o.i = c.i; opPut(c.day, o);
        var sh = document.getElementById('dq-sheet'), b = sh && sh.querySelector('.dq-onext'), k = sh && sh.querySelector('.dq-cnt');
        if (b) b.textContent = openLabel(L(), c.i, c.e.q.length, t);
        if (k) k.textContent = t.length + ' / ' + OPMAX;
    }
    function openNext() {
        var c = S.cur; if (!c || c.phase !== 'open') return;
        var o = opState(c), box = document.getElementById('dq-txt');
        if (box) { o.o = o.o.slice(); o.o[c.i] = String(box.value || '').slice(0, OPMAX); }
        if (c.i + 1 < c.e.q.length) { c.i++; o.i = c.i; opPut(c.day, o); render(); return; }
        o.done = true; o.i = 0; opPut(c.day, o);
        c.phase = 'pick'; c.i = 0; render();
    }
    function openPrev() {
        var c = S.cur; if (!c || c.phase !== 'open' || c.i <= 0) return;
        var o = opState(c); c.i--; o.i = c.i; opPut(c.day, o); render();
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    function show(t) {
        if (document.getElementById('dq-sheet')) return;
        css();
        var first = t.e.a.indexOf(null);
        S.cur = { day: t.day, e: t.e, i: first < 0 ? t.e.q.length - 1 : first, end: !!t.e.done, paid: false, phase: 'pick' };   // all answered but not finished = the last one, with its Finish button
        // R13: no choice picked yet on this day and the open round not finished in this browser = Round 1 first, where it stopped
        var op = opGet(t.day);
        if (!t.e.done && t.e.a.every(function (v) { return v == null; }) && !(op && op.done)) { S.cur.phase = 'open'; S.cur.i = op && op.i > 0 && op.i < t.e.q.length ? op.i : 0; }
        var back = document.createElement('div'); back.id = 'dq-back'; back.addEventListener('click', close);
        var sh = document.createElement('div'); sh.id = 'dq-sheet'; sh.className = 'lang-no-toggle'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-labelledby', 'dq-title');
        document.body.appendChild(back); document.body.appendChild(sh);
        document.addEventListener('keydown', onKey);
        if (t.fresh) save(t.day, t.e);
        render();
    }
    function close() {
        if (!S.cur) return;
        S.cur = null;
        ['dq-back', 'dq-sheet'].forEach(function (id) { var el = document.getElementById(id); if (el) el.remove(); });
        document.removeEventListener('keydown', onKey);
        refreshHistory();
        // the feedback reminder skipped its turn while this was open — give it the turn now (as the article popup did)
        setTimeout(function () { if (window.fbRemind && typeof fbRemind.check === 'function') fbRemind.check(); }, 400);
    }
    function answer(j) {
        var c = S.cur; if (!c || c.end || c.phase === 'open' || c.e.a[c.i] != null || c.day !== today()) return;   // R13: no choices in Round 1; R1: a day's quiz is answered on that day only
        var q = find(quizzes() || [], c.e.q[c.i]); if (!q || !(j >= 0 && j < q.options.length)) return;
        c.e.a = c.e.a.slice(); c.e.a[c.i] = j; c.e.ok = okCount(quizzes() || [], c.e);
        render(); save(c.day, c.e);
    }
    // R11: ‹ Review on the score page = the last question; ‹ on a question = the one before (answers stay locked)
    function prev() {
        var c = S.cur; if (!c || c.phase === 'open') return;
        if (c.end) { c.end = false; c.i = c.e.q.length - 1; } else if (c.i > 0) c.i--; else return;
        render();
    }
    function next() {
        var c = S.cur; if (!c || c.end || c.phase === 'open') return;
        if (c.e.done) { if (c.i + 1 < c.e.q.length) c.i++; else c.end = true; render(); return; }   // reviewing a finished day: no second save / award
        if (c.e.a[c.i] == null && find(quizzes() || [], c.e.q[c.i])) return;
        if (c.i + 1 < c.e.q.length) { c.i++; render(); return; }
        // a removed question counts as answered (null → -1) so the day can still finish
        c.e.a = c.e.a.map(function (v) { return v == null ? -1 : v; });
        c.e.done = true; c.e.ok = okCount(quizzes() || [], c.e); c.end = true;
        render(); save(c.day, c.e);
        if (typeof window.awardAct === 'function' && !blocked()) {
            window.awardAct('dailyQuiz', {}).then(function (r) {
                // R10 (V101.489, owner: "🪙 +1 Beri แสดงแค่จุดเดียว ที่ popup Daily Quiz"): the badge in the sheet only — a toast only when the sheet was already closed
                if (r && r.status === 'awarded') { if (S.cur) { S.cur.paid = true; render(); } else if (typeof showToast === 'function') { showToast('🪙 +1 Beri'); if (typeof toastCountdown === 'function') toastCountdown(7000); } }   // V101.491 owner: drains as a line, closes itself in 7 s, no seconds shown
            }).catch(function (e) { console.warn('dailyQuiz beri:', e && e.message); });
        }
    }
    function busy() {
        if (['dq-back', 'art-back', 'fbr-back', 'cm-back', 'kt-back', 'ord-back'].some(function (id) { return document.getElementById(id); })) return true;
        var g = document.getElementById('internGuideOverlay'); if (g && g.classList.contains('open')) return true;
        return Array.prototype.some.call(document.querySelectorAll('.modal'), function (m) { var d = m.style.display; return d === 'flex' || d === 'block' || m.classList.contains('open') || m.classList.contains('show'); });
    }
    // R14 (V101.578): auto-open is opt-in — a missing field or anything but true = off
    function autoOn() { return me().dailyQuizAutoOpen === true; }
    // R1: once a Bangkok day, when nothing else holds the slot
    function later() {
        if (blocked() || S.cur) return;
        if (!autoOn()) return;   // R14: only when the intern turned it on in ⚙ Settings
        if (!quizzes()) { if (S.tries++ < 30) setTimeout(later, 2000); return; }
        var day = today(); if (me().dailyQuizPopDay === day) return;
        var t = todays(); if (!t || t.e.done) return;
        if (window.owedRemind && owedRemind.holds()) return;   // the 'still to do' sheet has today's slot — the quiz is a row in it
        if (busy()) { if (S.tries++ < 30) setTimeout(later, 2000); return; }
        if (window.myUserDoc) window.myUserDoc.dailyQuizPopDay = day;
        write({ dailyQuizPopDay: day });
        show(t);
    }
    function open() { if (blocked()) return; var t = todays(); if (t) show(t); }

    // ---- History (R5): one row per day
    function stamp(ms) { return { toMillis: function () { return ms; }, toDate: function () { return new Date(ms); }, seconds: Math.floor(ms / 1000) }; }
    function historyItems() {
        var all = me().dailyQuiz || {}, qs = quizzes() || [], out = [];
        Object.keys(all).sort().forEach(function (day) {
            var e = all[day]; if (!e || !Array.isArray(e.q) || !e.q.length) return;
            var at = msOf(e.at); if (!Number.isFinite(at)) at = Date.parse(day + 'T05:00:00Z');
            out.push({ id: 'dq_' + day, submissionType: 'daily_quiz', title: 'Daily Quiz', status: 'daily_quiz', score: 0, noDelete: true, timestamp: stamp(at),
                metadata: { day: day, ok: okCount(qs, e), n: e.q.length, done: !!e.done } });
        });
        return out;
    }
    function pillHtml(s) {
        var m = s.metadata || {}, W = L();
        if (!m.done) return m.day === today() ? '<span class="hl-pill hl-warn">' + esc(W.cont) + '</span>' : '<span class="hl-pill">' + esc(W.row(m.ok, m.n)) + '</span>';
        return '<span class="hl-pill' + (m.ok === m.n ? ' art-ok' : '') + '">✓ ' + esc(W.row(m.ok, m.n)) + '</span>';
    }
    function detailHtml(s) {
        var m = s.metadata || {}, e = (me().dailyQuiz || {})[m.day], qs = quizzes() || [], W = L();
        if (!e) return '';
        var h = '<div class="dq-hx lang-no-toggle">', op = opGet(m.day);
        if (!e.done && m.day === today()) h += '<button type="button" class="dq-cont" onclick="event.stopPropagation(); dailyQuiz.open()">' + esc(W.cont) + '</button>';
        e.q.forEach(function (k, i) {
            var q = find(qs, k), a = e.a ? e.a[i] : null;
            if (!q) { h += '<div class="dq-hq">' + (i + 1) + '. ' + esc(W.gone) + '</div>'; return; }
            q = inLang(k, q, qLang()) || q;   // R9: the translation once made, else the original (History never starts one)
            h += '<div>' + stemBtn(i, q, 'dq-hq') + '<div class="dq-ha">' + ansLines(q, keyOf(q), a, op, i, W) + '</div>' +
                (a == null && m.day === today() ? '' : '<div class="dq-why md-render">' + md(q.explanation) + '</div>') + '</div>';
        });
        return h + '</div>';
    }
    var sig = '';
    function refreshHistory() {
        var s = JSON.stringify(historyItems().map(function (i) { return i.id + i.metadata.ok + i.metadata.done; }));
        if (s === sig) return; sig = s;
        if (typeof renderUnifiedHistory === 'function' && document.getElementById('unified-timeline')) { try { renderUnifiedHistory(); } catch (e) { /* history not ready yet */ } }
    }

    window.dailyQuiz = {
        // called from the users/{uid} snapshot in index.html
        onUserDoc: function () {
            if (!S.armed) { S.armed = true; if (!blocked()) setTimeout(later, 2500); }
            else refreshHistory();
        },
        open: open, close: close, more: more, answer: answer, next: next, prev: prev, type: typed, openNext: openNext, openPrev: openPrev, owed: owed, later: later, lang: setLang, autoOn: autoOn,
        historyItems: historyItems, pillHtml: pillHtml, detailHtml: detailHtml,
        // pure part for the test
        _pool: pool, _pickDay: pickDay, _usable: usable, _eligible: eligible, _keyOf: keyOf, _bkkDay: bkkDay, _okCount: okCount, _srcLang: srcLang, _S: S, N: N, TAG: TAG
    };
})();
