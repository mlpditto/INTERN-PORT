// V101.304: + 🫘 Kidney — who gets a microalbumin kit + the Thai-CKD Risk Score + the strip result; saved as `kidney` only when touched. Tiles show icons; the open one shows its short word.
// V101.257: Daily log AI (Typhoon, the only provider open to interns): ✨ splits the told case into the EMPTY case fields, 🔍 lists what Plan / Assessment miss. AI never writes Plan or Assessment; patient name + HN are masked before sending; the story itself is not saved.
// V101.256: + 📋 Daily log — the fields of the faculty reflective daily log table; saved as one `dailyLog` field with only what is filled in. Plan and Assessment are the intern's own writing.
// V101.204: + ⚠️ ADR / Naranjo — suspected drug + reaction, the 10 Naranjo questions as Yes / No / ? chips (? = 0), live score + category; saved as `adr` only when something was answered or typed.
// V101.132: Submit New → Case — optional details (all skippable): 💊 medications · 🧪 lab results · 🛡 treatment rights · 📅 appointment.
// The tiles fold a block open; only what is filled in is sent. submitUnifiedCase calls caseExtrasCollect() → window.caseExtras → spread into the
// cases doc + its submissions mirror (fields: medications, labResults, treatmentRights, appointment); caseExtrasReset() clears the form after a send.
(function () {
    'use strict';
    var MAX_ROWS = 10;
    var LIM = { a: 80, b: 60, place: 80, other: 60, drug: 80, rx: 60 };
    // Naranjo points per question [yes, no]; an unanswered question (?) is 0. Category by total: ≥ 9 definite · 5–8 probable · 1–4 possible · ≤ 0 doubtful.
    var NARANJO = [[1, 0], [2, -1], [1, 0], [2, -1], [-1, 2], [-1, 1], [1, 0], [1, 0], [1, 0], [1, 0]];
    var ADR_LEVELS = { definite: 'Definite · ใช่แน่ · 확실', probable: 'Probable · น่าจะใช่ · 가능성 높음', possible: 'Possible · อาจใช่ · 가능', doubtful: 'Doubtful · ไม่น่าใช่ · 의심' };   // EN · ไทย · 한국어 runs (the lang-toggle walker shows the ones switched on)
    // [key, label, placeholder EN, TH, KO, max length, rows]
    var DAILY_LOG = [
        ['pt', 'Pt', 'Sex, age', 'เพศ อายุ', '성별, 나이', 60, 1],
        ['cc', 'CC', 'Chief complaint', 'อาการสำคัญ', '주호소', 200, 1],
        ['hpi', 'HPI', 'Present illness', 'ประวัติปัจจุบัน', '현병력', 1000, 2],
        ['pmh', 'PMH', 'Past history', 'ประวัติในอดีต', '과거력', 400, 1],
        ['ud', 'U/D', 'Underlying disease', 'โรคประจำตัว', '기저질환', 200, 1],
        ['mh', 'MH', 'Current drugs', 'ยาที่ใช้อยู่', '복용 약물', 300, 1],
        ['all', 'ALL', 'Drug allergy', 'การแพ้ยา', '약물 알레르기', 200, 1],
        ['drps', 'DRPs', 'Problems / DRPs', 'ปัญหาหรือ DRPs', '문제 / DRPs', 400, 1],
        ['plan', 'Plan', 'Your plan', 'แผนของคุณ', '나의 계획', 2000, 3],
        ['assessment', 'Assessment', 'Your assessment', 'การประเมินของคุณ', '나의 평가', 2000, 4]
    ];
    var AI_PROXY = 'https://us-central1-intern-port-edfa7.cloudfunctions.net/callAIProxy', AI_MODEL = 'typhoon-v2.5-30b-a3b-instruct';
    var AI_KEYS = ['pt', 'cc', 'hpi', 'pmh', 'ud', 'mh', 'all', 'drps'];
    var adr = NARANJO.map(function () { return 'u'; });
    // 🫘 Thai-CKD Risk Score (Rama / Nephrology Society of Thailand): age 45–54 +2, ≥ 55 +4 · SBP <120 0 … ≥160 +5 · DM +3 · waist over +2.
    // A kit when any criterion chip is on, or the score is ≥ 7, or 3–6 with a modifier (KDIGO 2024 risk factors; CPA Thailand screening rule).
    var KD_PTS = { age: [0, 2, 4], sbp: [0, 1, 2, 3, 4, 5], waist: [0, 2] }, KD_CRIT = ['hr', 'dm', 'ht', 'nsaid', 'nephro'], KD_MODS = ['bmi', 'family', 'smoke', 'lipid', 'gout'], KD_RES = ['nd', 'neg', 'pos'];
    var kd = { crit: {}, mods: {}, age: -1, sbp: -1, waist: -1, result: '' };
    function kdScore() { var s = 0; ['age', 'sbp', 'waist'].forEach(function (k) { if (kd[k] >= 0) s += KD_PTS[k][kd[k]]; }); return s + (kd.crit.dm ? 3 : 0); }
    function kdRows() { return ['age', 'sbp', 'waist'].filter(function (k) { return kd[k] >= 0; }).length; }
    function kdBand(s) { return s <= 2 ? '<5%' : s <= 6 ? '5–10%' : s <= 9 ? '10–20%' : '>20%'; }
    function kdOn(o) { return Object.keys(o).filter(function (k) { return o[k]; }); }
    // true = a kit · false = no kit (all three rows answered) · null = not decided yet
    function kdKit() {
        var s = kdScore();
        if (kdOn(kd.crit).length || s >= 7 || (s >= 3 && kdOn(kd.mods).length)) return true;
        return kdRows() === 3 ? false : null;
    }
    function kdFilled() { return !!(kdOn(kd.crit).length || kdRows() || kd.result); }
    var KINDS = {
        meds: { box: 'u-opt-meds', a: ['Drug name', 'ชื่อยา'], b: ['Dose · frequency', 'ขนาด · ความถี่'], add: 'Add drug' },
        labs: { box: 'u-opt-labs', a: ['Test', 'รายการตรวจ'], b: ['Result', 'ผล'], add: 'Add result' }
    };
    var RIGHTS = ['ucs', 'sss', 'csmbs', 'private', 'other'];   // V101.155: + sss (Social Security / ประกันสังคม — it used to be typed under Other)
    var rights = '';
    function $(id) { return document.getElementById(id); }
    function trimTo(v, n) { return String(v || '').trim().slice(0, n); }

    function rowsOf(kind) { var box = $(KINDS[kind].box); return box ? Array.prototype.slice.call(box.querySelectorAll('.u-opt-row')) : []; }
    function addRow(kind) {
        var box = $(KINDS[kind].box), list = box && box.querySelector('.u-opt-rows');
        if (!list || list.children.length >= MAX_ROWS) return;
        var k = KINDS[kind], row = document.createElement('div');
        row.className = 'u-opt-row';
        row.innerHTML = '<input type="text" maxlength="' + LIM.a + '" placeholder="' + k.a[0] + '" data-th-placeholder="' + k.a[1] + '" aria-label="' + k.a[0] + '">'
            + '<input type="text" maxlength="' + LIM.b + '" placeholder="' + k.b[0] + '" data-th-placeholder="' + k.b[1] + '" aria-label="' + k.b[0] + '">'
            + '<button type="button" class="u-opt-x" aria-label="Remove">×</button>';
        row.querySelector('.u-opt-x').onclick = function () { row.remove(); paint(); };
        row.addEventListener('input', paint);
        list.appendChild(row);
        paint();
    }
    function filledRows(kind) {
        return rowsOf(kind).map(function (r) { var i = r.querySelectorAll('input'); return [trimTo(i[0].value, LIM.a), trimTo(i[1].value, LIM.b)]; })
            .filter(function (p) { return p[0] || p[1]; });
    }
    function apptFilled() { return !!(($('u-opt-appt-date') || {}).value || trimTo(($('u-opt-appt-place') || {}).value, LIM.place)); }
    function adrScore() { return adr.reduce(function (s, a, i) { return s + (a === 'y' ? NARANJO[i][0] : a === 'n' ? NARANJO[i][1] : 0); }, 0); }
    function adrLevel(s) { return s >= 9 ? 'definite' : s >= 5 ? 'probable' : s >= 1 ? 'possible' : 'doubtful'; }
    function dlValue(row) { return trimTo(($('u-dl-' + row[0]) || {}).value, row[5]); }
    function dlFilled() { return DAILY_LOG.some(dlValue); }
    function buildDailyLog() {
        var box = $('u-opt-log'); if (!box) return;
        var story = '<textarea id="u-dl-story" rows="3" maxlength="2000" aria-label="Tell the case" placeholder="Tell the case · no name or HN" data-th-placeholder="เล่าเคสสั้น ๆ · ไม่ต้องใส่ชื่อหรือ HN" data-kr-placeholder="케이스 설명 · 이름, HN 제외"></textarea>'
            + '<button type="button" id="u-dl-split" class="u-dl-ai" data-th="✨ แยกลงตาราง">✨ Split into the table 표로 나누기</button><div id="u-dl-msg" class="u-dl-msg" role="status" hidden></div>';
        var check = '<button type="button" id="u-dl-check" class="u-dl-chk" data-th="🔍 ตรวจว่าขาดอะไร">🔍 What am I missing? 빠진 내용 확인</button><div id="u-dl-hints" class="u-dl-hints" role="status" hidden></div>';
        box.innerHTML = story + DAILY_LOG.map(function (r) {
            var sep = r[0] === 'plan' ? '<div class="u-dl-sep" data-th="✍️ เขียนเอง">✍️ Write these yourself 직접 작성</div>' : '';
            return sep + '<label class="u-dl-row' + (r[6] > 2 ? ' wide' : '') + '"><span>' + r[1] + '</span><textarea id="u-dl-' + r[0] + '" rows="' + r[6] + '" maxlength="' + r[5] + '" placeholder="' + r[2] + '" data-th-placeholder="' + r[3] + '" data-kr-placeholder="' + r[4] + '"></textarea></label>';
        }).join('') + check;
        box.addEventListener('input', function (e) { if (e.target) e.target.classList.remove('ai'); paint(); });
        $('u-dl-split').addEventListener('click', dlSplit);
        $('u-dl-check').addEventListener('click', dlCheck);
    }
    // the story goes to an outside AI service: whatever the intern typed as HN / patient name never leaves in it
    function dlMask(text) {
        var out = String(text || ''), id = trimTo(($('u-case-id') || {}).value, 80), name = trimTo(($('u-case-customer') || {}).value, 120);
        [id].concat(name.split(/\s+/)).forEach(function (w) { if (w && w.length >= 2) out = out.split(w).join('[ผู้ป่วย]'); });
        return out;
    }
    // V101.549 🔒 stage 1: `task` + `input` — the server writes the prompt (functions/intern-ai-tasks.js); `prompt` stays for a server not yet updated
    function dlAsk(prompt, feature, input) {
        return ensureFirebaseAuthReady(10000).then(function (u) {
            if (!u) throw new Error('Firebase auth is required');
            return u.getIdToken();
        }).then(function (idToken) {
            return fetch(AI_PROXY, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + idToken },
                body: JSON.stringify({ provider: 'typhoon', model: AI_MODEL, prompt: prompt, isJson: false, feature: feature, task: feature, input: input }) });
        }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (d) {
            if (d.error) throw new Error(d.error);
            return String(d.text || '');
        });
    }
    function dlSplitPrompt(story) {
        return ['Read this community pharmacy case note and sort it into labelled lines.',
            'Use only what the note says. Add no diagnosis, advice or plan of your own. If the note does not say, leave that label empty.',
            'Keep the language of the note; keep drug names and medical terms in English. One line per label, no other text.',
            'PT: sex and age', 'CC: chief complaint', 'HPI: present illness', 'PMH: past history', 'UD: underlying disease', 'MH: current drugs', 'ALL: drug allergy', 'DRPS: the problem or drug-related problem the note states',
            '', 'Note:', story].join('\n');
    }
    // line-based reply, not JSON: Typhoon leaves unescaped quotes and newlines inside JSON strings
    function dlParseSplit(text) {
        var out = {};
        String(text || '').split(/\r?\n/).forEach(function (line) {
            var m = line.match(/^[\s*#-]*(PT|CC|HPI|PMH|U\/?D|MH|ALL|DRPS?)[\s*]*[:：]\s*(.*)$/i);
            if (!m) return;
            var key = m[1].toLowerCase().replace('/', ''), v = m[2].replace(/\*+/g, '').trim();
            if (key === 'drp') key = 'drps';
            if (v && !/^(-+|n\/?a|ไม่ระบุ)$/i.test(v)) out[key] = v;
        });
        return out;
    }
    function dlMsg(text, kind) { var m = $('u-dl-msg'); if (!m) return; m.hidden = !text; m.textContent = text || ''; m.dataset.kind = kind || ''; }
    function dlSplit() {
        var btn = $('u-dl-split'), story = trimTo(($('u-dl-story') || {}).value, 2000);
        if (!story) { dlMsg('Tell the case first · เล่าเคสก่อน', 'err'); $('u-dl-story').focus(); return Promise.resolve(); }
        btn.disabled = true; dlMsg('⏳ Splitting · กำลังแยก 처리 중', '');
        return dlAsk(dlSplitPrompt(dlMask(story)), 'intern_case_daily_log', { story: dlMask(story) }).then(function (text) {
            var got = dlParseSplit(text), n = 0;
            DAILY_LOG.forEach(function (r) {
                var e = $('u-dl-' + r[0]);
                if (AI_KEYS.indexOf(r[0]) < 0 || !e || e.value.trim() || !got[r[0]]) return;
                e.value = got[r[0]].slice(0, r[5]); e.classList.add('ai'); n++;
            });
            if (!n && !Object.keys(got).length) throw new Error('No labelled lines');
            dlMsg(n + ' filled · check every line · เติม ' + n + ' ช่อง ตรวจทุกช่องก่อนส่ง 모두 확인해주세요', 'ok');
            paint();
        }).catch(function (e) {
            console.warn('dailyLog split failed:', e);
            dlMsg('Could not split right now · please fill in yourself · แยกไม่ได้ตอนนี้ กรอกเองได้เลย 직접 입력해주세요', 'err');
        }).then(function () { btn.disabled = false; });
    }
    function dlCheck() {
        var btn = $('u-dl-check'), box = $('u-dl-hints'), plan = trimTo(($('u-dl-plan') || {}).value, 2000), asm = trimTo(($('u-dl-assessment') || {}).value, 2000);
        function show(lines, kind) { box.hidden = !lines.length; box.dataset.kind = kind; box.textContent = ''; lines.forEach(function (t) { var d = document.createElement('div'); d.textContent = t; box.appendChild(d); }); }
        if (!plan && !asm) { show(['Write your Plan or Assessment first · เขียน Plan หรือ Assessment ก่อน'], 'err'); return Promise.resolve(); }
        var facts = AI_KEYS.map(function (k) { var v = trimTo(($('u-dl-' + k) || {}).value, 1000); return v ? k.toUpperCase() + ': ' + v : ''; }).filter(Boolean).join('\n');
        var prompt = ['A pharmacy student wrote this Plan and Assessment for a community pharmacy case.',
            'List at most 4 short points they have NOT covered, such as follow-up, red flags, counselling or drug choice reasons.',
            'Name the missing point only. Never write the plan or assessment for them, and never give the answer.',
            'Keep the language of the student. One point per line, each starting with "- ". If nothing important is missing, reply OK.',
            '', 'Case:', facts, '', 'Plan:', plan, '', 'Assessment:', asm].join('\n');
        btn.disabled = true; show(['⏳'], '');
        return dlAsk(dlMask(prompt), 'intern_case_daily_log_check', { facts: dlMask(facts), plan: dlMask(plan), assessment: dlMask(asm) }).then(function (text) {
            var lines = String(text).split(/\r?\n/).map(function (l) { return l.replace(/^[\s*•-]+/, '').trim().slice(0, 140); }).filter(function (l) { return l && !/^ok\.?$/i.test(l); }).slice(0, 4);
            show(lines.length ? lines.map(function (l) { return '• ' + l; }) : ['✓ Nothing obvious missing · ไม่พบจุดที่ขาดชัดเจน'], lines.length ? 'warn' : 'ok');
        }).catch(function (e) {
            console.warn('dailyLog check failed:', e);
            show(['Could not check right now · ตรวจไม่ได้ตอนนี้ 지금은 확인할 수 없습니다'], 'err');
        }).then(function () { btn.disabled = false; });
    }
    function kdPaint() {
        var box = $('u-opt-kidney'); if (!box) return;
        var s = kdScore(), kit = kdKit();
        box.querySelectorAll('[data-c]').forEach(function (c) { c.setAttribute('aria-pressed', String(!!kd.crit[c.dataset.c])); });
        box.querySelectorAll('[data-m]').forEach(function (c) { c.setAttribute('aria-pressed', String(!!kd.mods[c.dataset.m])); });
        box.querySelectorAll('.u-kd-seg').forEach(function (g) { g.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.v === kd[g.dataset.s])); }); });
        box.querySelectorAll('[data-r]').forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.r === kd.result)); });
        box.querySelector('.u-kd-mod').hidden = !(s >= 3 && s <= 6);
        var v = $('u-kd-verdict'), shown = kdRows() || kd.crit.dm;
        v.dataset.kit = kit === true ? 'yes' : kit === false ? 'no' : '';
        v.querySelector('em').textContent = shown ? String(s) : '–';
        v.querySelector('.pct').textContent = shown ? kdBand(s) : '';
        v.querySelector('.kit').textContent = kit === true ? '✅ Kit' : kit === false ? '— No kit' : '';
    }
    function adrFilled() { return !!(trimTo(($('u-opt-adr-drug') || {}).value, LIM.drug) || trimTo(($('u-opt-adr-rx') || {}).value, LIM.rx) || adr.some(function (a) { return a !== 'u'; })); }

    // badges + "has data" look on each tile
    function paint() {
        var counts = { meds: filledRows('meds').length, labs: filledRows('labs').length, rights: rights ? 1 : 0, appt: apptFilled() ? 1 : 0, adr: adrFilled() ? 1 : 0, kidney: kdFilled() ? 1 : 0, log: dlFilled() ? 1 : 0 };
        var score = adrScore(), level = adrLevel(score);
        document.querySelectorAll('#u-case-opt .u-opt-tile, #u-foot-case [data-opt]').forEach(function (t) {
            var k = t.dataset.opt, n = counts[k] || 0, b = t.querySelector('.u-opt-n');
            t.classList.toggle('has', n > 0);
            if (b) { b.hidden = !n; b.textContent = k === 'meds' || k === 'labs' ? String(n) : k === 'adr' ? String(score) : k === 'kidney' && (kdRows() || kd.crit.dm) ? String(kdScore()) : '✓'; }
        });
        var other = $('u-opt-rights-other');
        if (other) other.hidden = rights !== 'other';
        document.querySelectorAll('#u-opt-rights .u-opt-chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.v === rights)); });
        // ADR: chips follow the answers, the bar shows the live score, the drug list offers what Medications already holds
        document.querySelectorAll('#u-opt-adr .u-nq button').forEach(function (c) { c.setAttribute('aria-pressed', String(adr[+c.dataset.q] === c.dataset.a)); });
        var bar = $('u-opt-adr-score');
        if (bar) { bar.dataset.lv = level; bar.querySelector('em').textContent = String(score); bar.querySelector('.lv').textContent = ADR_LEVELS[level]; }
        kdPaint();
        var dl = $('u-opt-adr-list');
        if (dl) dl.innerHTML = filledRows('meds').map(function (p) { return p[0]; }).filter(Boolean).map(function (n) { return '<option value="' + n.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"></option>'; }).join('');
    }

    // V101.260: 📄 PDF. The file's own name stays on this phone (it can hold a patient's name); the upload uses a random one.
    var PDF_MAX = 5 * 1024 * 1024, pdfFile = null;
    function pdfPaint() {
        var has = !!pdfFile;
        $('u-pdf-blk').hidden = !has;
        $('u-pdf-cond').hidden = has;
        $('u-pdf-btn').classList.toggle('has', has);
        $('u-pdf-name').textContent = has ? pdfFile.name : '';
        $('u-pdf-size').textContent = has ? (pdfFile.size / 1048576).toFixed(1) + ' MB' : '';
        $('u-pdf-idle').hidden = has;   // V101.261: attached = the button shows the size instead of the word
        $('u-pdf-mb').hidden = !has;
        $('u-pdf-mb').textContent = has ? (pdfFile.type === 'image/jpeg' ? '📷 ' : '📄 ') + $('u-pdf-size').textContent : '';
    }
    function pdfRefuse(msg) { window.showToast(msg); }
    // V101.391 (owner 2026-11-28): a PHOTO of the case note works too. It is shrunk here to a JPEG (long side ≤ 2200 px — iApp reads Thai
    // print best from 1,000 px up) so a phone photo fits the 5 MB slot; the phone's file name stays here like a PDF's.
    var PHOTO_SIDE = 2200;
    function shrinkPhoto(f) {
        return new Promise(function (ok, no) {
            var img = new Image(), u = URL.createObjectURL(f);
            img.onload = function () {
                var k = Math.min(1, PHOTO_SIDE / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
                cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
                cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u);
                var q = 0.86, out = function (b) { if (!b) return no(new Error('no jpeg')); if (b.size >= PDF_MAX && q > 0.5) { q -= 0.12; return cv.toBlob(out, 'image/jpeg', q); } ok(b); };
                cv.toBlob(out, 'image/jpeg', q);
            };
            img.onerror = function () { URL.revokeObjectURL(u); no(new Error('not an image')); };
            img.src = u;
        });
    }
    function pdfPicked(input) {
        var f = input.files && input.files[0];
        input.value = '';
        if (!f) return;
        if (/^image\//.test(f.type)) {
            return shrinkPhoto(f).then(function (b) {
                if (b.size >= PDF_MAX) return pdfRefuse('Photo must be under 5 MB · รูปต้องไม่เกิน 5 MB');
                pdfFile = { blob: b, name: f.name, size: b.size, type: 'image/jpeg' }; pdfPaint();
            }).catch(function () { pdfRefuse('Could not open this photo · เปิดรูปไม่ได้'); });
        }
        if (f.size >= PDF_MAX) return pdfRefuse('PDF must be under 5 MB · ไฟล์ต้องไม่เกิน 5 MB');
        f.slice(0, 5).text().then(function (head) {
            if (head !== '%PDF-') return pdfRefuse('This file is not a PDF · ไฟล์นี้ไม่ใช่ PDF');
            pdfFile = { blob: f, name: f.name, size: f.size, type: 'application/pdf' }; pdfPaint();
        }).catch(function () { pdfRefuse('Could not open this file · เปิดไฟล์ไม่ได้'); });
    }
    function pdfInit() {
        if (!$('u-pdf-btn')) return;
        $('u-pdf-btn').addEventListener('click', function () { $('u-pdf-input').click(); });
        $('u-pdf-input').addEventListener('change', function (e) { pdfPicked(e.target); });
        $('u-pdf-x').addEventListener('click', function () { pdfFile = null; pdfPaint(); });
    }
    window.caseFileUpload = async function () {
        if (!pdfFile) return null;
        var user = await ensureFirebaseAuthReady(10000);
        if (!user) throw new Error('Firebase auth is required');
        var photo = pdfFile.type === 'image/jpeg';
        var path = 'case-files/' + user.uid + '/' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10) + (photo ? '.jpg' : '.pdf');
        await firebase.storage().ref(path).put(pdfFile.blob, { contentType: pdfFile.type });
        return { path: path, size: pdfFile.size };
    };
    window.caseFileDiscard = function (file) {
        firebase.storage().ref(file.path).delete().catch(function (e) { console.warn('caseFile discard', e); });
    };

    function init() {
        var wrap = $('u-case-opt');
        if (!wrap || wrap.dataset.ready) return;
        wrap.dataset.ready = '1';
        buildDailyLog();
        document.querySelectorAll('#u-case-opt .u-opt-tile, #u-foot-case [data-opt]').forEach(function (t) {
            t.addEventListener('click', function () {
                var blk = $('u-opt-' + t.dataset.opt); if (!blk) return;
                blk.hidden = !blk.hidden;
                t.setAttribute('aria-pressed', String(!blk.hidden));
                if (!blk.hidden && KINDS[t.dataset.opt] && !rowsOf(t.dataset.opt).length) addRow(t.dataset.opt);
                if (!blk.hidden && t.closest('#u-foot-case')) blk.scrollIntoView({ block: 'center', behavior: 'smooth' });
            });
        });
        pdfInit();
        wrap.querySelectorAll('.u-opt-add').forEach(function (b) { b.addEventListener('click', function () { addRow(b.dataset.add); }); });
        wrap.querySelectorAll('#u-opt-rights .u-opt-chip').forEach(function (c) {
            c.addEventListener('click', function () { rights = rights === c.dataset.v ? '' : c.dataset.v; paint(); if (rights === 'other') { var o = $('u-opt-rights-other'); if (o) o.focus(); } });
        });
        ['u-opt-appt-date', 'u-opt-appt-place', 'u-opt-rights-other', 'u-opt-adr-drug', 'u-opt-adr-rx'].forEach(function (id) { var e = $(id); if (e) e.addEventListener('input', paint); });
        wrap.querySelectorAll('#u-opt-adr .u-nq button').forEach(function (c) { c.addEventListener('click', function () { adr[+c.dataset.q] = c.dataset.a; paint(); }); });
        // 🫘 a second tap clears a pick
        wrap.querySelectorAll('#u-opt-kidney [data-c]').forEach(function (c) { c.addEventListener('click', function () { kd.crit[c.dataset.c] = !kd.crit[c.dataset.c]; paint(); }); });
        wrap.querySelectorAll('#u-opt-kidney [data-m]').forEach(function (c) { c.addEventListener('click', function () { kd.mods[c.dataset.m] = !kd.mods[c.dataset.m]; paint(); }); });
        wrap.querySelectorAll('#u-opt-kidney .u-kd-seg button').forEach(function (b) { b.addEventListener('click', function () { var k = b.parentNode.dataset.s, v = +b.dataset.v; kd[k] = kd[k] === v ? -1 : v; paint(); }); });
        wrap.querySelectorAll('#u-opt-kidney [data-r]').forEach(function (c) { c.addEventListener('click', function () { kd.result = kd.result === c.dataset.r ? '' : c.dataset.r; paint(); }); });
        paint();
    }

    // only what is filled in; null when nothing is
    window.caseExtrasCollect = function () {
        var out = {}, m = filledRows('meds'), l = filledRows('labs');
        if (m.length) out.medications = m.map(function (p) { return { name: p[0], dose: p[1] }; });
        if (l.length) out.labResults = l.map(function (p) { return { test: p[0], value: p[1] }; });
        if (rights && RIGHTS.indexOf(rights) >= 0) {
            out.treatmentRights = { type: rights };
            var o = trimTo(($('u-opt-rights-other') || {}).value, LIM.other);
            if (rights === 'other' && o) out.treatmentRights.other = o;
        }
        if (apptFilled()) {
            var d = ($('u-opt-appt-date') || {}).value || '', place = trimTo(($('u-opt-appt-place') || {}).value, LIM.place);
            out.appointment = {};
            if (/^\d{4}-\d{2}-\d{2}$/.test(d)) out.appointment.date = d;
            if (place) out.appointment.place = place;
            if (!Object.keys(out.appointment).length) delete out.appointment;
        }
        if (adrFilled()) {
            var score = adrScore(), drug = trimTo(($('u-opt-adr-drug') || {}).value, LIM.drug), rx = trimTo(($('u-opt-adr-rx') || {}).value, LIM.rx);
            out.adr = {};
            if (drug) out.adr.drug = drug;
            if (rx) out.adr.reaction = rx;
            out.adr.answers = adr.slice();
            out.adr.score = score;
            out.adr.category = adrLevel(score);
        }
        if (kdFilled()) {
            var ks = kdScore(), kk = kdKit(), mods = kdOn(kd.mods), kv = { crit: KD_CRIT.filter(function (c) { return kd.crit[c]; }) };
            ['age', 'sbp', 'waist'].forEach(function (k) { if (kd[k] >= 0) kv[k] = kd[k]; });
            if (kdRows() || kd.crit.dm) { kv.score = ks; kv.band = kdBand(ks); }
            if (mods.length && ks >= 3 && ks <= 6) kv.mods = KD_MODS.filter(function (m) { return kd.mods[m]; });
            if (kk !== null) kv.kit = kk;
            if (KD_RES.indexOf(kd.result) >= 0) kv.result = kd.result;
            out.kidney = kv;
        }
        if (dlFilled()) {
            out.dailyLog = {};
            DAILY_LOG.forEach(function (r) { var v = dlValue(r); if (v) out.dailyLog[r[0]] = v; });
        }
        return Object.keys(out).length ? out : null;
    };
    // V101.259: how to use the form, in the form. Same sheet as Schedule's ⓘ (shielded from the language toggle, so the language is chosen when it opens)
    var CASE_HELP = {
        en: { title: '🩺 How to send a case', close: 'Close help', steps: [
            ['1 · Required', 'Case No. (HN) and at least one Disease System. Tap several systems if the case needs them: the first one you tap is the main system.'],
            ['2 · Optional', 'Patient name, symptoms and the six tiles (Medications, Lab results, Rights, Appointment, ADR, 🫘 Kidney screening). Open only what you have; skip the rest.'],
            ['3 · Daily log', 'For your instructor\'s table. Tell the case in your own words, without the name or HN → ✨ Split into the table fills the empty boxes → check every box, AI can be wrong.'],
            ['4 · Plan + Assessment', 'Write these yourself: they are your thinking. 🔍 What am I missing lists the gaps and never writes for you.'],
            ['5 · PDF', 'Optional. Cover the patient name, HN, ID number and address on every page first. Gemini reads the file for the admin after you send it.'],
            ['6 · Send', 'Then find the case in Work → Cases.']
        ], note: '🔒 Never put a patient name or HN in the story. Crop anything that identifies the patient from photos.' },
        th: { title: '🩺 วิธีส่งเคส', close: 'ปิดคำแนะนำ', steps: [
            ['1 · ต้องกรอก', 'Case No. (HN) และ Disease System อย่างน้อย 1 ระบบ เลือกได้หลายระบบถ้าเคสเกี่ยวข้อง ระบบแรกที่แตะคือระบบหลัก'],
            ['2 · ไม่บังคับ', 'ชื่อผู้ป่วย อาการ และ 6 ช่อง (ยา ผลแล็บ สิทธิการรักษา นัดหมาย ADR 🫘 คัดกรองไต) เปิดเฉพาะที่มีข้อมูล ที่เหลือข้ามได้'],
            ['3 · Daily log', 'สำหรับตารางส่งอาจารย์ เล่าเคสด้วยคำของตัวเอง ไม่ต้องใส่ชื่อหรือ HN → กด ✨ แยกลงตาราง ระบบจะเติมช่องที่ว่าง → ตรวจทุกช่อง เพราะ AI อาจผิดได้'],
            ['4 · Plan + Assessment', 'เขียนเอง เพราะเป็นความคิดของคุณ ปุ่ม 🔍 ตรวจว่าขาดอะไร จะบอกสิ่งที่ยังขาด แต่ไม่เขียนให้'],
            ['5 · PDF', 'ไม่บังคับ ปิดชื่อผู้ป่วย, HN, เลขบัตร และที่อยู่ทุกหน้าก่อนแนบ Gemini จะอ่านไฟล์ให้ admin หลังคุณส่ง'],
            ['6 · Send', 'จากนั้นดูเคสได้ที่ Work → Cases']
        ], note: '🔒 ห้ามใส่ชื่อหรือ HN ของผู้ป่วยในเรื่องเล่า และครอปส่วนที่ระบุตัวผู้ป่วยออกจากรูป' },
        ko: { title: '🩺 케이스 제출 방법', close: '도움말 닫기', steps: [
            ['1 · 필수', 'Case No. (HN)와 Disease System 1개 이상. 여러 계통을 선택할 수 있으며 처음 누른 계통이 주 계통입니다.'],
            ['2 · 선택', '환자 이름, 증상, 6개 항목(약물, 검사 결과, 권리, 예약, ADR, 🫘 신장 선별). 있는 내용만 열고 나머지는 건너뛰세요.'],
            ['3 · Daily log', '지도교수 제출용 표입니다. 이름이나 HN 없이 케이스를 직접 설명 → ✨ 표로 나누기가 빈칸을 채움 → AI가 틀릴 수 있으니 모든 칸을 확인하세요.'],
            ['4 · Plan + Assessment', '본인의 사고이므로 직접 작성하세요. 🔍 빠진 내용 확인은 부족한 점만 알려 주고 대신 쓰지 않습니다.'],
            ['5 · PDF', '선택 사항입니다. 먼저 모든 페이지의 환자 이름, HN, 신분증 번호, 주소를 가리세요. 제출 후 Gemini가 관리자를 위해 파일을 읽습니다.'],
            ['6 · Send', '제출 후 Work → Cases에서 확인하세요.']
        ], note: '🔒 설명에 환자 이름이나 HN을 쓰지 마세요. 사진에서 환자를 알아볼 수 있는 부분은 잘라 내세요.' }
    };
    window.caseHelp = function (trigger) {
        if ($('case-help-dialog')) return;
        var c = document.body.classList, h = CASE_HELP[c.contains('lang-th-on') ? 'th' : c.contains('lang-kr-on') ? 'ko' : 'en'];
        var d = document.createElement('dialog');
        d.id = 'case-help-dialog'; d.className = 'ip-share ip-help-dialog lang-no-toggle'; d.setAttribute('aria-labelledby', 'case-help-title');
        d.innerHTML = '<header><h3 id="case-help-title">' + h.title + '</h3><button type="button" class="ip-help-close" aria-label="' + h.close + '">×</button></header><section>'
            + h.steps.map(function (s) { return '<p><b>' + s[0] + '</b><br>' + s[1] + '</p>'; }).join('') + '<p>' + h.note + '</p></section>';
        d.querySelector('.ip-help-close').onclick = function () { d.close(); };
        d.addEventListener('close', function () { d.remove(); if (trigger) trigger.focus(); });
        document.body.append(d); d.showModal();
    };
    window.caseExtrasReset = function () {
        rights = '';
        adr = NARANJO.map(function () { return 'u'; });
        kd = { crit: {}, mods: {}, age: -1, sbp: -1, waist: -1, result: '' };
        Object.keys(KINDS).forEach(function (k) { var list = $(KINDS[k].box) && $(KINDS[k].box).querySelector('.u-opt-rows'); if (list) list.innerHTML = ''; });
        ['u-opt-appt-date', 'u-opt-appt-place', 'u-opt-rights-other', 'u-opt-adr-drug', 'u-opt-adr-rx'].forEach(function (id) { var e = $(id); if (e) e.value = ''; });
        DAILY_LOG.forEach(function (r) { var e = $('u-dl-' + r[0]); if (e) { e.value = ''; e.classList.remove('ai'); } });
        if ($('u-dl-story')) { $('u-dl-story').value = ''; dlMsg('', ''); $('u-dl-hints').hidden = true; }
        document.querySelectorAll('#u-case-opt .u-opt-blk').forEach(function (b) { b.hidden = true; });
        document.querySelectorAll('#u-case-opt .u-opt-tile, #u-foot-case [data-opt]').forEach(function (t) { t.setAttribute('aria-pressed', 'false'); });
        pdfFile = null;
        if ($('u-pdf-btn')) pdfPaint();
        paint();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
