// V102.760 — AI "💡 ควรทบทวน" box under each wrong choice in the per-student review dialog and the Incorrect-Questions PDF.
// docs/features/quiz-review-feedback.md. One feedback per (question + wrong option), keyed by a content hash so every student,
// every revision and every shuffle shares it. Stored on the quiz doc: quizzes/{id}.reviewFeedback[key] =
// { text, status: 'draft'|'approved', model, at, by }. The dialog shows drafts (marked 📝); the PDF prints approved only.
// OFF by default: ?rvfb=1 (Haiku) or ?rvfb=sonnet turns it on for this browser, ?rvfb=0 turns it off.
// Privacy: the prompt holds only the quiz title, stem, options, correct answer, the wrong option and the material names —
// never the student, their score or cheat data.
(function () {
    const FLAG = 'rv_fb_on', MODEL_KEY = 'ai_review_feedback_model', USAGE_KEY = 'rv_fb_usage';
    const MODELS = { 'claude-haiku-5-5': [0.10, 0.50], 'claude-sonnet-5-6': [2, 10] };   // USD per 1M tokens (input, output), platform.claude.com pricing
    const DEFAULT_MODEL = 'claude-haiku-5-5';
    try {
        const p = new URLSearchParams(location.search).get('rvfb');
        if (p === '0') localStorage.removeItem(FLAG);
        else if (p === '1' || p === 'haiku' || p === 'sonnet') {
            localStorage.setItem(FLAG, '1');
            if (p !== '1') localStorage.setItem(MODEL_KEY, p === 'sonnet' ? 'claude-sonnet-5-6' : DEFAULT_MODEL);
        }
    } catch (e) { /* no storage: stays off */ }

    const on = () => { try { return localStorage.getItem(FLAG) === '1'; } catch (e) { return false; } };
    const model = () => { const m = localStorage.getItem(MODEL_KEY); return MODELS[m] ? m : DEFAULT_MODEL; };
    const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const plain = (v, n) => { v = String(v == null ? '' : v).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); return n && v.length > n ? v.slice(0, n) + '…' : v; };
    const letter = p => String(p + 1);   // same numbering as the dialog and the PDF ("Choice 1")
    function key(q, p) {
        const s = plain(q && q.q) + '\u0001' + plain(q && q.options && q.options[p]);
        let h = 5381;
        for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
        return 'f' + h.toString(36);
    }
    const correctOf = q => (Array.isArray(q.correct) ? q.correct : [q.correct]).map(Number).filter(n => Number.isFinite(n));
    const isChoice = q => (q.type || 'choice') === 'choice' && Array.isArray(q.options);
    const wrongPicks = (q, picked) => isChoice(q) ? (picked || []).map(Number).filter(p => Number.isFinite(p) && q.options[p] != null && !correctOf(q).includes(p)) : [];
    const rawQuiz = id => (Array.isArray(window.quizzesData) ? window.quizzesData : []).find(x => x && x.id === id) || null;
    const entry = (quizId, k) => { const r = rawQuiz(quizId); return (r && r.reviewFeedback && r.reviewFeedback[k]) || null; };

    // card registry so a button only needs data-* attributes
    const reg = {};   // quizId|key -> { q, p }
    const quizReg = {};   // quizId -> rendered quiz (may be a revision)

    function usage() { try { return JSON.parse(localStorage.getItem(USAGE_KEY)) || { n: 0, usd: 0 }; } catch (e) { return { n: 0, usd: 0 }; } }
    function addUsage(m, prompt, resp, text) {
        const u = (resp && resp.raw && (resp.raw.usage || resp.raw.tokenUsage)) || {};
        const inTok = u.input_tokens || u.inputTokens || u.prompt_tokens || u.promptTokens || Math.ceil(prompt.length / 2.5);
        const outTok = u.output_tokens || u.outputTokens || u.completion_tokens || u.completionTokens || Math.ceil(text.length / 2.5);
        const pr = MODELS[m] || MODELS[DEFAULT_MODEL], cur = usage();
        cur.n += 1; cur.usd = +(cur.usd + (inTok * pr[0] + outTok * pr[1]) / 1e6).toFixed(6);
        localStorage.setItem(USAGE_KEY, JSON.stringify(cur));
        document.querySelectorAll('.rvfb-use').forEach(el => { el.textContent = useLabel(); });
    }
    const useLabel = () => { const u = usage(); return u.n ? u.n + ' · ≈$' + u.usd.toFixed(u.usd < 0.1 ? 3 : 2) : ''; };

    function prompt(quiz, q, p) {
        const th = /[฀-๿]/.test(plain(q.q) + plain((q.options || []).join(' ')));
        const lang = th ? 'Thai' : 'English';
        const opts = (q.options || []).map((o, i) => letter(i) + '. ' + plain(o, 300)).join('\n');
        const ok = correctOf(q).map(i => letter(i) + '. ' + plain(q.options[i], 300)).join(' | ');
        const mats = ((quiz && quiz.materials) || []).map(m => plain(m && m.name, 120)).filter(Boolean).slice(0, 8);
        return `You write a short review note in ${lang} for a pharmacy intern who picked a WRONG option on one quiz question.
Write exactly 4 short lines, plain text, each starting with its emoji label:
🎯 ${th ? 'แนวคิดหลัก' : 'Key concept'}: the one principle this question tests.
❌ ${th ? 'ทำไมข้อ' : 'Why'} ${letter(p)} ${th ? 'ผิด' : 'is wrong'}: why the picked option is tempting and why it is wrong.
📖 ${th ? 'ทบทวน' : 'Review'}: the topic to revisit${mats.length ? ', naming one of the quiz materials below when it fits' : ''}.
🧠 ${th ? 'จำง่าย' : 'Memory tip'}: one short memory aid that does not bend the fact.
Accuracy: use only facts in the question, its options and the correct answer, or facts that are well established. Invent no number, dose, percentage, study, trial result or guideline. If a line would need a fact you are unsure of, write that the reader should check the quiz material instead.
Keep drug names, drug classes, trial names and technical terms in English (Latin script). No greeting, no names, no blame, no gendered particles such as ครับ / ค่ะ. Each line under 160 characters.

QUIZ: ${plain(quiz && quiz.title, 120)}
QUESTION: ${plain(q.q, 800)}
OPTIONS:
${opts}
CORRECT: ${ok}
PICKED (wrong): ${letter(p)}. ${plain(q.options[p], 300)}${mats.length ? '\nQUIZ MATERIALS: ' + mats.join('; ') : ''}`;
    }

    async function save(quizId, k, val) {
        const r = rawQuiz(quizId);
        await db.collection('quizzes').doc(quizId).update({ ['reviewFeedback.' + k]: val });
        if (r) r.reviewFeedback = Object.assign({}, r.reviewFeedback, { [k]: val });
    }
    const who = () => { try { const u = firebase.auth().currentUser; return (u && (u.email || u.uid)) || ''; } catch (e) { return ''; } };

    async function generate(quizId, k) {
        const it = reg[quizId + '|' + k];
        if (!it) throw new Error('question not found');
        const m = model(), pr = prompt(quizReg[quizId] || rawQuiz(quizId), it.q, it.p);
        const resp = await window.callUniversalAI(m, pr, false, null, '', { feature: 'review_feedback' });
        const text = String(resp && typeof resp === 'object' ? (resp.text || resp.outputText || resp.response || '') : (resp || '')).trim();
        if (!text) throw new Error('the model sent back nothing');
        addUsage(m, pr, resp, text);
        await save(quizId, k, { text, status: 'draft', model: m, at: new Date().toISOString(), by: who() });
    }

    function boxHtml(quizId, k, p) {
        const e = entry(quizId, k), a = `data-q="${esc(quizId)}" data-k="${k}"`;
        const head = `<span style="font-weight:700;">💡 ควรทบทวน</span><span style="color:#888;">· ${letter(p)}</span>`;
        if (!e) return `<div class="rvfb" ${a} data-p="${p}" style="margin-top:8px; display:flex; align-items:center; gap:6px; font-size:12px;">${head}
            <button type="button" class="rvfb-b" onclick="rvFb.gen(this)" title="ร่าง feedback ด้วย ${esc(model())}">✨ สร้าง feedback</button></div>`;
        const draft = e.status !== 'approved';
        return `<div class="rvfb" ${a} data-p="${p}" style="margin-top:8px; padding:8px 10px; border-radius:10px; font-size:12.5px; line-height:1.55;
                background:${draft ? '#fffbeb' : '#f0fdf4'}; border:1px ${draft ? 'dashed #f59e0b' : 'solid #86efac'};">
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">${head}${draft ? '<span title="ร่าง: นักเรียนยังไม่เห็น และไม่ลง PDF">📝 ร่าง</span>' : '<span title="อนุมัติแล้ว: ลง PDF">✅</span>'}
                <span style="flex:1;"></span>
                ${draft ? '<button type="button" class="rvfb-b" onclick="rvFb.approve(this)" title="อนุมัติ">✅</button>' : ''}
                <button type="button" class="rvfb-b" onclick="rvFb.edit(this)" title="แก้ไข">✏️</button>
                <button type="button" class="rvfb-b" onclick="rvFb.gen(this)" title="ร่างใหม่ (ทับของเดิม)">↻</button></div>
            <div class="rvfb-t" style="white-space:pre-wrap;">${esc(e.text)}</div></div>`;
    }
    function refresh(quizId, k) {
        document.querySelectorAll(`.rvfb[data-k="${k}"]`).forEach(el => {
            if (el.dataset.q !== quizId) return;
            el.outerHTML = boxHtml(quizId, k, +el.dataset.p);
        });
    }
    const btnCtx = btn => { const el = btn.closest('.rvfb'); return { el, quizId: el.dataset.q, k: el.dataset.k }; };

    window.rvFb = {
        on, key,
        // dialog card: one box per wrong picked option ('' when the flag is off or nothing was picked wrong)
        card(quizId, q, picked) {
            if (!on() || !q) return '';
            return wrongPicks(q, picked).map(p => { const k = key(q, p); reg[quizId + '|' + k] = { q, p }; return boxHtml(quizId, k, p); }).join('');
        },
        // header ✨: drafts every wrong option of every choice question that has none yet
        headBtn(quizId, quiz, btnStyle) {
            if (!on() || !quiz) return '';
            quizReg[quizId] = quiz;
            (quiz.questions || []).forEach(q => { if (isChoice(q)) q.options.forEach((o, p) => { if (!correctOf(q).includes(p)) reg[quizId + '|' + key(q, p)] = { q, p }; }); });
            return `<button type="button" class="rv-ib" style="${btnStyle || ''}" onclick="rvFb.genAll(this,'${esc(quizId)}')" title="💡 ร่าง feedback ทุกตัวเลือกผิดของ quiz นี้ (${esc(model())})">💡</button><span class="rvfb-use" style="font-size:11px; color:#888;" title="AI calls ในเครื่องนี้ · ค่าใช้จ่ายโดยประมาณ">${useLabel()}</span>`;
        },
        // PDF: approved texts for the wrong picks, in order
        approvedFor(quizId, q, picked) {
            if (!on() || !q) return [];
            return wrongPicks(q, picked).map(p => ({ p: letter(p), e: entry(quizId, key(q, p)) })).filter(x => x.e && x.e.status === 'approved').map(x => ({ opt: x.p, text: x.e.text }));
        },
        async gen(btn) {
            const { quizId, k } = btnCtx(btn);
            if (entry(quizId, k) && !confirm('ร่างใหม่ทับ feedback เดิม?')) return;
            btn.disabled = true; btn.textContent = '⏳';
            try { await generate(quizId, k); refresh(quizId, k); }
            catch (e) { btn.disabled = false; btn.textContent = '⚠️'; btn.title = (e && e.message) || 'AI failed'; }
        },
        async genAll(btn, quizId) {
            const todo = Object.keys(reg).filter(id => id.startsWith(quizId + '|')).map(id => id.slice(quizId.length + 1)).filter(k => !entry(quizId, k));
            if (!todo.length) { if (typeof showToast === 'function') showToast('ทุกตัวเลือกผิดมี feedback แล้ว'); return; }
            const pr = MODELS[model()], est = todo.length * (900 * pr[0] + 450 * pr[1]) / 1e6;
            if (!confirm(`ร่าง feedback ${todo.length} ตัวเลือกผิด ด้วย ${model()}\nประมาณ ≤ $${est.toFixed(est < 0.1 ? 3 : 2)} · เป็นร่าง ต้องอนุมัติก่อนลง PDF`)) return;
            btn.disabled = true;
            let done = 0, fail = 0;
            for (const k of todo) {
                btn.textContent = `${done + fail + 1}/${todo.length}`;
                try { await generate(quizId, k); refresh(quizId, k); done++; } catch (e) { fail++; }
            }
            btn.disabled = false; btn.textContent = '💡';
            if (typeof showToast === 'function') showToast(`💡 ร่างแล้ว ${done}${fail ? ` · ⚠️ ล้ม ${fail}` : ''}`);
        },
        async approve(btn) {
            const { quizId, k } = btnCtx(btn), e = entry(quizId, k);
            if (!e) return;
            btn.disabled = true;
            try { await save(quizId, k, Object.assign({}, e, { status: 'approved', by: who(), at: new Date().toISOString() })); refresh(quizId, k); }
            catch (err) { btn.disabled = false; alert('บันทึกไม่ได้: ' + ((err && err.message) || err)); }
        },
        edit(btn) {
            const { el } = btnCtx(btn), t = el.querySelector('.rvfb-t');
            if (!t || el.querySelector('textarea')) return;
            t.outerHTML = `<textarea class="rvfb-ta" rows="5" style="width:100%; box-sizing:border-box; font:inherit; padding:6px; border-radius:8px; border:1px solid #cbd5e1;">${esc(t.textContent)}</textarea>
                <div style="display:flex; gap:6px; justify-content:flex-end; margin-top:4px;"><button type="button" class="rvfb-b" onclick="rvFb.saveEdit(this, true)" title="บันทึกและอนุมัติ">💾 ✅</button><button type="button" class="rvfb-b" onclick="rvFb.saveEdit(this, false)" title="บันทึกเป็นร่าง">💾</button><button type="button" class="rvfb-b" onclick="rvFb.cancel(this)" title="ยกเลิก">✖</button></div>`;
            el.querySelector('textarea').focus();
        },
        cancel(btn) { const { quizId, k } = btnCtx(btn); refresh(quizId, k); },
        async saveEdit(btn, approve) {
            const { el, quizId, k } = btnCtx(btn), e = entry(quizId, k) || {};
            const text = el.querySelector('textarea').value.trim();
            if (!text) return;
            btn.disabled = true;
            try { await save(quizId, k, Object.assign({}, e, { text, status: approve ? 'approved' : 'draft', edited: true, by: who(), at: new Date().toISOString() })); refresh(quizId, k); }
            catch (err) { btn.disabled = false; alert('บันทึกไม่ได้: ' + ((err && err.message) || err)); }
        },
        style: '.rvfb-b{border:1px solid #e2e8f0; background:#fff; border-radius:999px; padding:2px 8px; font-size:12px; cursor:pointer;} .rvfb-b:disabled{opacity:.6; cursor:default;}',
    };
})();
