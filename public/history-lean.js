/* Work ▸ History — lean timeline (V101.55). Renders the header summary, the chip rail and the rows.
   V101.280: a quiz without feedback says so — the 💬 is a labelled amber pill ("No feedback yet"), not an icon-only circle.
   V101.281 (owner pick A): a Learning Note shows its NAME first — a note the intern did not name carries the first line of its
   content as the title (index.html finalTitle), shown faint and one line; the content + tag chips appear only when tapped, and the
   sourceType / sourceId dump is gone.
   State, filters and data stay in index.html (getFilteredUnifiedItems, unifiedCurrentFilter, …). */
window.historyLean = (() => {
    const T = {
        case: { e: '🩺', n: 'Case' }, work: { e: '📝', n: 'Work' }, quiz: { e: '🧠', n: 'Quiz' }, quest: { e: '⭐', n: 'Quest' },
        reflective: { e: '😊', n: 'Journal' }, learning_note: { e: '🎓', n: 'Note' }, product: { e: '🛒', n: 'Product' }, explore_link: { e: '🔗', n: 'Link' }, content_review: { e: 'Ⓐ', n: 'Review' },
        article: { e: '📰', n: 'Article' },   // V101.176: articles.js historyItems()
        daily_quiz: { e: '🧠', n: 'Daily' },   // V101.487: daily-quiz.js historyItems() — one row per day
        message: { e: '✉️', n: 'To admin' },   // V101.247: intern-messages.js historyItems() — the intern's own copy of a Journal message to admin (+ the reply)
        bug: { e: '🐞', n: 'Bug' }   // V101.589: bug-report.js historyItems() — my 🐞 reports (bug_status): Open · Received · Fixed ✓ · Closed
    };
    const ORDER = ['case', 'quiz', 'explore_link', 'work', 'reflective', 'learning_note', 'product', 'quest', 'content_review', 'article', 'daily_quiz', 'message', 'bug'];
    const esc = s => escapeUnifiedHtml(s);
    // V101.189: lang-toggle.js announces a change; the list's dates / bucket labels / pills are plain text, so redraw them
    if (typeof document.addEventListener === 'function') document.addEventListener('lang-changed', () => { const tl = document.getElementById('unified-timeline'); if (tl && tl.querySelector('.hl-row') && typeof renderUnifiedHistory === 'function') { try { renderUnifiedHistory(); } catch (e) { /* mid-load */ } } });   // only once rows exist (applyState fires at page load too)
    const hueOf = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.codePointAt(0)) >>> 0; return h % 360; };
    const pending = s => s.status === 'pending' || s.status === 'รอตรวจ';
    const https = u => /^https:\/\//i.test(String(u || '').trim());
    const tsOf = s => (s.timestamp && s.timestamp.toMillis) ? s.timestamp.toMillis() : 0;
    const beri = id => (window.activityRewards && window.activityRewards.beriFor) ? window.activityRewards.beriFor(id) : 0;

    // ── per-render lookups ────────────────────────────────────────────────
    function context() {
        const quizzes = new Map(((typeof quizzesCache !== 'undefined' && quizzesCache) || []).map(q => [q.id, q]));
        const links = (typeof reviewLinksCache !== 'undefined' && reviewLinksCache) || [];
        // nth case of its system, oldest = 1 (counted over ALL cases, not only the page that is loaded)
        const nth = new Map(), seen = {};
        getUnifiedAllItems().filter(s => s.submissionType === 'case').sort((a, b) => tsOf(a) - tsOf(b)).forEach(s => {
            const k = caseKey(s); seen[k] = (seen[k] || 0) + 1; nth.set(s.id, seen[k]);
        });
        return { quizzes, links, nth };
    }
    function caseKey(s) {
        const m = s.metadata || {};
        if (m.diseaseSystemKey) return m.diseaseSystemKey;
        const label = String(m.disease || '').toLowerCase();
        const hit = (typeof caseTaxonomyCatalog !== 'undefined' ? caseTaxonomyCatalog : []).find(c => label && label.indexOf(String(c.label || '').toLowerCase()) === 0);
        return hit ? hit.key : 'other';
    }
    const sysEmoji = k => (typeof CASE_SYSTEM_EMOJI !== 'undefined' && CASE_SYSTEM_EMOJI[k]) || '📋';
    const sysName = k => { const c = (typeof caseTaxonomyCatalog !== 'undefined' ? caseTaxonomyCatalog : []).find(x => x.key === k); return c ? c.label : 'Other'; };

    // ── row pieces ────────────────────────────────────────────────────────
    function titleOf(s) {
        const m = s.metadata || {};
        switch (s.submissionType) {
            case 'case': return 'Case ' + (m.caseId || 'N/A');   // V101.597: the intern's own case no., not an HN
            case 'reflective': return 'Reflective Log - ' + (m.mood || 'Unknown');
            case 'learning_note': return s.title || 'Untitled Note';
            case 'article': { const t = String(s.title || ''); const bare = t.replace(/^[\s\p{Extended_Pictographic}\uFE0F]+|[\s\p{Extended_Pictographic}\uFE0F]+$/gu, '').trim(); return bare || t || 'Article'; }   // V101.189
            default: return s.title || 'Untitled';
        }
    }
    // V101.281: the intern did not name this note — its title is the first line of its content (or the fallback), so the row
    // shows it faint, one line, and never lets it grow on tap: the content lives in the expanded part.
    function noteAutoTitled(s) {
        if (s.submissionType !== 'learning_note') return false;
        const t = String(s.title || '').trim(), c = String(s.description || (s.metadata && s.metadata.content) || '').trim();
        return !t || t === 'Untitled Note' || (!!c && t === c.split('\n')[0].slice(0, 80).trim());
    }
    function noteTags(s) { const m = s.metadata || {}; return s.submissionType === 'learning_note' && Array.isArray(m.tags) ? m.tags.filter(Boolean) : []; }
    function noteTagsMeta(s) { const t = noteTags(s); return t.length ? '<span class="hl-tg" title="' + esc(t.map(x => '#' + x).join(' · ')) + '"> · 🏷 ' + t.length + '</span>' : ''; }
    function noteDetailHtml(s) {
        const text = String(s.description || (s.metadata && s.metadata.content) || '').trim(), tags = noteTags(s);
        const md = typeof window.renderMd === 'function' ? window.renderMd(text) : esc(text).replace(/\n/g, '<br>');
        return (text ? '<div class="hl-note">' + md + '</div>' : '') + (tags.length ? '<div class="hl-ntags">' + tags.map(t => '<span class="hl-ntag">#' + esc(t) + '</span>').join('') + '</div>' : '');
    }
    // V101.84: a quiz that has a short title (admin Quiz editor → Short title) shows it; the full title is the hover / tapped-row text
    function shortOf(s, ctx) {
        if (s.submissionType !== 'quiz') return '';
        const q = ctx.quizzes.get(s.quizId), st = q && String(q.shortTitle || '').trim();
        return st && st !== titleOf(s) ? st : '';
    }
    function leadHtml(s, ctx) {
        const type = s.submissionType, t = T[type] || { e: '📄' };
        if (type === 'quiz') {
            const q = ctx.quizzes.get(s.quizId);
            if (q && https(q.coverUrl)) return '<span class="hl-lead"><img class="hl-cover" alt="" loading="lazy" referrerpolicy="no-referrer" src="' + esc(q.coverUrl) + '"></span>';
        }
        if (type === 'explore_link') {
            const url = (s.metadata && s.metadata.url) || '';
            const link = url ? ctx.links.find(l => l.url === url) : null;
            if (typeof explLogoHtml === 'function') return '<span class="hl-lead">' + explLogoHtml({ title: s.title, type: 'line_man', logoUrl: link && link.logoUrl }, 36) + '</span>';
        }
        if (type === 'case') {
            const k = caseKey(s), h = hueOf(k);
            return '<span class="hl-lead"><span class="hl-disc" role="img" aria-label="' + esc(sysName(k)) + ' · case ' + ctx.nth.get(s.id) + '" title="' + esc(sysName(k)) + ' · case ' + ctx.nth.get(s.id) + '" style="background:hsl(' + h + ',85%,92%);border:1px solid hsl(' + h + ',60%,82%)">' + sysEmoji(k) + '<b class="hl-nb">' + ctx.nth.get(s.id) + '</b></span></span>';
        }
        if (type === 'article') return (window.internArticles && internArticles.discHtml ? internArticles.discHtml(s) : '') || '<span class="hl-lead"><span class="hl-disc" style="background:#e0e7ff;border:1px solid #c7d2fe">' + esc((s.metadata && s.metadata.emoji) || '📰') + '</span></span>';   // V101.176: the article's cover emoji
        const emoji = type === 'reflective' && s.metadata && s.metadata.moodEmoji ? s.metadata.moodEmoji : (type === 'content_review' && s.metadata ? (s.metadata.verdict === 'approve' ? 'Ⓐ' : '↩') : t.e);   // V101.124: a filed review shows its verdict
        const h = hueOf(type);
        return '<span class="hl-lead"><span class="hl-disc" style="background:hsl(' + h + ',85%,93%);border:1px solid hsl(' + h + ',60%,84%)">' + esc(emoji) + '</span></span>';
    }
    // V101.215: a mentor's bonus on a Journal row is the intern's to collect — until then it waits as a 🎁 pill (tap = claim here) and is NOT in the pt
    function bonusWaiting(s) {
        const id = s.submissionType === 'reflective' && s.metadata && s.metadata.sourceId;
        const log = id && (window.myReflectiveLogsCache || []).find(l => l.id === id);
        return log && Number(log.adminBonus) > 0 && log.adminComment && log.pointsClaimed !== true ? Math.round(Number(log.adminBonus) * 100) / 100 : 0;
    }
    const ptOf = s => (parseFloat(s.score) || 0) + Math.max(0, (parseFloat(s.adminBonus) || 0) - bonusWaiting(s));
    function valuesHtml(s) {
        const pts = ptOf(s);
        const waiting = bonusWaiting(s);
        const showPt = s.submissionType === 'quiz' ? Number.isFinite(pts) : pts !== 0;
        const b = beri(s.id);
        const U = window.uiText || (en => en);
        const claim = waiting ? '<button type="button" class="hl-claim" onclick="event.stopPropagation(); this.disabled = true; claimReflectivePoints(\'' + esc(s.metadata.sourceId) + '\')" title="' + U('Claim +' + waiting + '|รับโบนัส +' + waiting + '|보너스 +' + waiting + ' 받기') + '" aria-label="' + U('Claim bonus|รับโบนัส|보너스 받기') + '">🎁 +' + waiting.toFixed(2) + '</button>' : '';
        if (!showPt && !b && !claim) return '<span class="hl-val" aria-hidden="true"></span>';   // V101.113: keeps the column
        const sign = n => (n < 0 ? '−' : '+') + Math.abs(n).toFixed(2);
        return '<span class="hl-val">' +
            claim + (showPt ? '<span class="hl-pt" title="Points">' + sign(pts) + '<small>pt</small></span>' : '') +
            (b ? '<span class="hl-br" title="Beri">🪙 <b>' + (b > 0 ? '+' : '−') + Math.abs(b) + '</b></span>' : '') + '</span>';
    }
    function pillHtml(s) {
        if (s.submissionType === 'bug') return window.bugReport ? bugReport.pillHtml(s) : '';   // V101.589 🐞 Open · Received · ✓ Fixed · Closed
        if (s.submissionType === 'message') return window.internMessages ? internMessages.pillHtml(s) : '';   // V101.247: ↩ Replied once the admin answered, nothing while sent
        if (s.submissionType === 'daily_quiz') return window.dailyQuiz ? dailyQuiz.pillHtml(s) : '';   // V101.487: ✓ 2/3 · ▶ Continue today
        if (s.submissionType === 'article') return window.internArticles && !internArticles.discHtml ? internArticles.pillHtml(s) : '';   // V101.206: the icon disc carries read / listen — no pill   // V101.176: ✓ Read · 👁 Closed · 📰 New
        if (s.submissionType === 'content_review') { const m = s.metadata || {}; return m.verdict === 'approve' ? '<span class="hl-pill">Ⓐ OK' + (Number(m.suggested) ? ' · +' + Number(m.suggested) : '') + '</span>' : '<span class="hl-pill hl-warn">↩ Changes</span>'; }   // V101.124
        const U = window.uiText || (en => en);   // V101.189
        if (pending(s)) return '<span class="hl-pill hl-warn">⏳ ' + U('Pending|รอตรวจ|검토 대기') + '</span>';
        if (s.status === 'rejected') return '<span class="hl-pill hl-bad">✕ ' + U('Rejected|ไม่ผ่าน|반려') + '</span>';
        return '';
    }
    function materials(ctx, s) {
        const q = ctx.quizzes.get(s.quizId);
        const mats = (q && Array.isArray(q.materials) ? q.materials : []).filter(m => m && /^https?:\/\//i.test(String(m.url || '').trim()));
        return { q, mats };
    }
    function matLink(m, i, q, cls) {
        const url = esc(String(m.url).trim()), k = materialKind(m.url), name = esc(materialDisplayName(m, i));
        return '<a class="' + cls + '" style="--mk:' + k.color + '" href="' + url + '" target="_blank" rel="noopener noreferrer" data-quiz-id="' + esc(q.id) + '" data-mat-url="' + url + '" data-mat-name="' + name +
            '" onclick="event.stopPropagation(); qzLogMaterialClick(this)" title="' + esc(k.label) + ': ' + name + '" aria-label="Download ' + name + '">';
    }
    // One file → a direct download link; several → a count that opens the list.
    // V101.114: a file the intern already opened on this device (qzLogMaterialClick remembers the url) shows as a solid tile with a ✓;
    // 2–4 files show a dot per file in its kind colour instead of a bare count (the count stays for 5+). Both read-only for the data.
    const SEEN_KEY = 'qzMatSeen';
    function seenMap() { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {}; } catch (_) { return {}; } }
    function matSeen(url) { return !!seenMap()[String(url || '').trim()]; }
    function kindDots(mats) { return '<span class="hl-kd" aria-hidden="true">' + mats.map(m => '<b style="background:' + materialKind(m.url).color + '"></b>').join('') + '</span>'; }
    function matHtml(ctx, s, big) {
        if (s.submissionType !== 'quiz') return '';
        const { q, mats } = materials(ctx, s);
        if (!q || !mats.length) return '';
        const k = materialKind(mats[0].url), cls = big ? 'hl-ib hl-mat' : 'hl-mat-s';
        if (mats.length === 1) {
            const seen = matSeen(mats[0].url);
            return matLink(mats[0], 0, q, cls + (seen ? ' hl-seen' : '')) + '📎' + (big ? '' : '<i>' + (seen ? '✓' : '↓') + '</i>') + '</a>';
        }
        const list = mats.map((m, i) => matLink(m, i, q, 'hl-matitem' + (matSeen(m.url) ? ' hl-seen' : '')) + '<span style="color:' + materialKind(m.url).color + '">●</span> ' + esc(materialDisplayName(m, i)) + (matSeen(m.url) ? ' <small>✓</small>' : '') + '</a>').join('');
        const allSeen = mats.every(m => matSeen(m.url));
        const badge = mats.length <= 4 && !big ? kindDots(mats) : '<i>' + mats.length + '</i>';
        return '<details class="hl-matpick" onclick="event.stopPropagation()"><summary class="' + cls + (allSeen ? ' hl-seen' : '') + '" style="--mk:' + k.color + '" aria-label="' + mats.length + ' files' + (allSeen ? ', downloaded' : ' to download') + '" title="' + mats.length + ' files' + (allSeen ? ' · all opened' : '') + '">📎' + badge + '</summary><div class="hl-matlist">' + list + '</div></details>';
    }
    function actionsHtml(s, ctx) {
        const m = s.metadata || {};
        let a = '';
        if (s.submissionType === 'quiz') {
            if (!pending(s) && s.canViewAnswers && s.quizId) {
                const t = Number(s.score) > 0 ? 'View answers' : 'Review mistakes';
                a += '<button type="button" class="hl-ib hl-p" onclick="viewQuizAnswers(\'' + esc(s.quizId) + '\')" title="' + t + '" aria-label="' + t + '">📊</button>';
                const fq = ctx.quizzes.get(s.quizId);
                if (!m.feedbackGiven && fq && (fq.quizType === 'standard' || !fq.quizType)) a += '<button type="button" class="hl-ib hl-fb" onclick="openFeedbackForPastAttempt(\'' + esc(s.quizId) + '\')" title="You have not given feedback on this quiz yet — tap to give it · ยังไม่ได้ให้ feedback ควิซนี้" aria-label="No feedback yet — give feedback">💬 <span>No feedback yet <i>ยังไม่ได้ให้ feedback</i></span></button>';   // V101.280: say it, not just an icon
            }
            a += matHtml(ctx, s, true);
        } else if (s.submissionType === 'explore_link' || s.submissionType === 'work' || s.submissionType === 'content_review') {
            const url = (m.url || m.link || '').trim();
            if (/^https?:\/\//i.test(url)) a += '<a class="hl-ib hl-go" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" title="Open" aria-label="Open link">↗</a>';
            else if (m.fileDoc && m.fileDoc.docId) a += '<span class="hl-ib" title="File · held by admin · ไฟล์อยู่กับแอดมิน" aria-label="File held by admin">📎</span>';   // V101.166: logged by admin with a file
        }
        return '<div class="hl-acts">' + a + '</div>';
    }
    // V101.597 owner "A แต่ admin เห็นปกติ": the same rule as index.html caseInitials (titles dropped, leading Thai vowels skipped)
    function initials(name) {
        const t = String(name || '').trim().replace(/^(นางสาว|นาง|นาย|น\.ส\.|ด\.ช\.|ด\.ญ\.|เด็กชาย|เด็กหญิง|(mr|mrs|ms|miss|dr)\.?\s)\s*/i, '');
        return t.split(/\s+/).filter(Boolean).slice(0, 2).map(w => { const core = w.replace(/^[เแโใไ]+/, '') || w; return Array.from(core)[0] + '.'; }).join('');
    }
    function detailHtml(s, ctx) {
        const type = s.submissionType, m = s.metadata || {};
        let body = '';
        if (type === 'case') {
            const rows = [['Patient', initials(m.customer)], ['Symptoms', m.symptoms], ['Notes', m.notes]].filter(r => r[1]);   // V101.597: an old case's name as initials only
            if (rows.length) body = '<div class="hl-facts">' + rows.map(r => '<span>' + r[0] + '</span><span>' + esc(r[1]) + '</span>').join('') + '</div>';
        } else if (type === 'bug') {
            body = window.bugReport ? bugReport.detailHtml(s) : '';   // V101.589 🐞 the page / game + the public Issue link
        } else if (type === 'message') {
            body = window.internMessages ? internMessages.detailHtml(s) : '';   // V101.247: the message itself; the admin's reply is the 💬 line below (adminComment)
        } else if (type === 'daily_quiz') {
            body = window.dailyQuiz ? dailyQuiz.detailHtml(s) : '';   // V101.487: the 3 questions, your answers, the key, the explanations
        } else if (type === 'article') {
            body = window.internArticles ? internArticles.detailHtml(s) : '';   // V101.176: the article itself, read in place
        } else if (type === 'learning_note') {
            body = noteDetailHtml(s);   // V101.281: the note itself + its tags (the generic key/value dump showed only internal ids)
        } else if (type !== 'quiz' && type !== 'work' && type !== 'explore_link' && type !== 'content_review' && type !== 'daily_quiz') {
            body = renderTypeDetailHtml(s);   // journal / quest / product keep their own detail
        }
        if (s.adminComment) body += '<div class="hl-comment">💬 ' + esc(s.adminComment).replace(/^[ \t]*\[\s*GENERAL\s*\][ \t]*(\r?\n)?/gim, '').replace(/^[ \t]*\[\s*REFERENCES\s*\][ \t]*/gim, '📚 ').replace(/^[ \t]*\[\s*Q\s*(\d+(?:\s*,\s*Q?\s*\d+)*)\s*\][ \t]*/gim, (_, n) => '📌 Q' + n.replace(/\s*,\s*Q?\s*/gi, ', Q') + ' ')   // V101.558: [Qn] tags → 📌 Qn
            .replace(/\*\*([^*\n]{1,200}?)\*\*/g, '<strong class="adm-key">$1</strong>') + '</div>';   // V101.245: **…** = the must-get-right phrase
        if (type === 'learning_note' && window.lnPlan) body += lnPlan.html(s);   // V101.298 🔎 the admin's search plan (ln-plan.js)
        return body + actionsHtml(s, ctx);
    }
    function rowHtml(s, ctx) {
        // V101.113: the year shows only on rows outside the current year ("20 มิ.ย. 68"); this year's rows stay short.
        const _d = s.timestamp && s.timestamp.toDate ? s.timestamp.toDate() : null, _sameYear = !_d || _d.getFullYear() === new Date().getFullYear();
        const fmt = window.formatUiDate || formatThaiDate;   // V101.189: EN "20 Oct" · TH "20 ต.ค." · KR "10월 20일"
        const date = fmt(s.timestamp, _sameYear ? {} : { year: '2-digit' }), full = fmt(s.timestamp, { time: true });
        const time = full.split(' ').pop();
        const m = s.metadata || {};
        const extra = s.submissionType === 'quiz' && m.correctCount != null && m.totalQuestions ? ' · ' + (typeof formatQuizCount === 'function' ? formatQuizCount(m.correctCount) : m.correctCount) + '/' + m.totalQuestions : '';
        // V101.113: the 📎 slot and the value column exist on every row (empty when there is nothing), so pt lines up down the list.
        const mat = (s.submissionType === 'quiz' ? matHtml(ctx, s, false) : '') || '<span class="hl-mat-x" aria-hidden="true"></span>';
        const fresh = isRecentlyReviewed(s) ? '<i class="hl-new" title="New"></i>' : '';
        const short = shortOf(s, ctx);
        return '<div class="unified-history-card hl-row" data-delete-item="' + esc(s.id) + '" data-delete-type="' + esc(s.submissionType) + '" onclick="toggleUnifiedCard(this, event)" ' +
            'onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault(); toggleUnifiedCard(this, event);}" role="listitem" tabindex="0" aria-expanded="false">' +
            '<div class="hl-main">' + leadHtml(s, ctx) +
            '<div class="hl-tx lang-no-toggle"><div class="hl-tt' + (noteAutoTitled(s) ? ' hl-tt-auto' : '') + '" title="' + esc(titleOf(s)) + '">' + (short ? '<span class="hl-st">' + esc(short) + '</span><span class="hl-ft">' + esc(titleOf(s)) + '</span>' : esc(titleOf(s))) + fresh + (s.submissionType === 'article' && window.internArticles && internArticles.flagHtml ? internArticles.flagHtml(s) : '') + '</div>' +
            '<div class="hl-mt"><span>' + date + '</span><span class="hl-more-t"> · ' + time + extra + '</span>' + noteTagsMeta(s) + pillHtml(s) + '</div></div>' +
            mat + valuesHtml(s) + '</div>' +
            '<div class="card-detail" style="display:none">' + detailHtml(s, ctx) + '</div></div>';
    }

    // ── timeline ──────────────────────────────────────────────────────────
    function render(filtered) {
        const container = document.getElementById('unified-timeline');
        const ctx = context();
        const visible = filtered.slice(0, unifiedRenderedCount);
        const buckets = groupByDateBucket(visible);
        let html = '';
        ['today', 'yesterday', 'last7', 'last30', 'older'].forEach(k => {
            const b = buckets[k];
            if (!b.items.length) return;
            html += '<div class="hl-lbl lang-no-toggle">' + b.label + '</div><div class="hl-tl" role="list">' + b.items.map(s => rowHtml(s, ctx)).join('') + '</div>';
        });
        const remaining = filtered.length - unifiedRenderedCount;
        if (remaining > 0) html += '<button type="button" class="hl-loadmore" onclick="loadMoreUnifiedHistory()">' + Math.min(remaining, UNIFIED_PAGE_SIZE) + ' more</button>';
        container.innerHTML = html;
        window.mountDeleteMenus?.();
    }

    // ── header summary, chip rail, case sub-rail ──────────────────────────
    function renderChrome() {
        const root = document.getElementById('work-pane-history');
        if (!root) return;
        try { window.activityRewards?.start?.(); } catch (e) { /* rewards are optional here */ }
        const all = getUnifiedAllItems(), filtered = getFilteredUnifiedItems();
        const pts = filtered.reduce((n, s) => n + ptOf(s), 0);
        // V101.165: the month's "Other adjustments" (admin corrections, out-of-hours ×0.95 …) are folded into the pill —
        // the number shown is entries + adjustments; the pill is a button that opens the adjustment list (activity-rewards.js).
        const adj = (window.activityRewards && window.activityRewards.adjustmentsPoints) ? window.activityRewards.adjustmentsPoints() : null;
        const net = pts + (adj || 0);
        const open = !!document.querySelector('#history-adjustment-records:not([hidden])');
        const ptTitle = pts.toFixed(2) + ' pt on these entries' + (adj === null ? '' : ' · ⚖️ ' + (adj >= 0 ? '+' : '') + adj.toFixed(2) + ' adjustments this month') + ' · tap for the list · แตะดูรายการปรับยอด · 조정 내역 보기';
        const rvOnly = filtered.length > 0 && filtered.every(s => s.submissionType === 'content_review');   // V101.124: a list of filed reviews carries no points / beri
        const b = filtered.reduce((n, s) => n + beri(s.id), 0);
        const summary = root.querySelector('.hc-summary');
        if (summary) {
            const values = getPointsSparkline();
            // V101.58: the streak is a 🔥 N pill right after "History" (was a banner with two lines of text)
            const st = typeof getReflectiveStreak === 'function' ? getReflectiveStreak() : { current: 0, longest: 0 };
            summary.innerHTML = (st.current > 0 && !(window.isContentCreator && window.isContentCreator()) ? '<span class="hl-ts" title="' + st.current + '-day streak · best ' + st.longest + '">🔥 <b>' + st.current + '</b></span>' : '') +
                (rvOnly ? '' : '<button type="button" class="hl-tp" onclick="activityRewards.toggleAdjustments()" aria-expanded="' + open + '" title="' + ptTitle + '" aria-label="Points, with this month\'s adjustments">' + net.toFixed(1) + '<small>pt</small>' + (adj ? '<i class="hl-adj" aria-hidden="true">⚖️</i>' : '') + '</button>') +
                (rvOnly ? '' : '<span class="hl-tb" title="Beri earned on these entries">🪙 <b>' + b + '</b></span>') +
                (values.some(v => v > 0) ? '<span class="hl-spark" title="30-day trend">' + renderSparkline(values, 40, 16) + '</span>' : '');
            const head = document.getElementById('work-section-sum');   // V101.92: the home accordion header shows the same totals, also while it is folded
            // V101.165: the home header shows the same pill; there it must not fold the accordion when tapped (the pane hides .hc-summary while open, so this copy is the one you tap)
            if (head) head.innerHTML = summary.innerHTML.replace('onclick="activityRewards.toggleAdjustments()"', 'onclick="event.stopPropagation(); activityRewards.toggleAdjustments()"');
        }
        const counts = getUnifiedTypeCounts(), rail = document.getElementById('unified-type-filters');
        if (rail) {
            const chip = (key, inner, label, on, click) => '<button type="button" class="hl-chip' + (on ? ' on' : '') + '" data-filter="' + key + '" aria-pressed="' + on + '" title="' + label + '" onclick="' + click + '">' + inner + '</button>';
            let html = chip('all', '<b>All</b> ' + counts.all, 'All', unifiedCurrentFilter === 'all', "filterUnifiedHistory('all')");
            ORDER.forEach(k => {
                if (!counts[k] && unifiedCurrentFilter !== k) return;
                // V101.189: the chosen type shows its name beside the emoji (the others stay emoji + count)
                const onK = unifiedCurrentFilter === k;
                html += chip(k, T[k].e + (onK ? ' ' + T[k].n : '') + ' <b>' + (counts[k] || 0) + '</b>', T[k].n, onK, "filterUnifiedHistory('" + k + "')");
            });
            // V101.233: the ⏳ count follows the chosen type (and disease system) — it said 1 under 📰 Article while "Nothing pending review!" showed, because the pending one was a different type
            const scope = all.filter(s => (unifiedCurrentFilter === 'all' || s.submissionType === unifiedCurrentFilter) && !(unifiedCurrentFilter === 'case' && window.unifiedCaseSystem && caseKey(s) !== window.unifiedCaseSystem));
            const pend = scope.filter(pending).length;
            if (pend || unifiedCurrentStatus === 'pending') {
                const on = unifiedCurrentStatus === 'pending';
                html += '<button type="button" class="hl-chip hl-warn' + (on ? ' on' : '') + '" aria-pressed="' + on + '" title="Pending review" onclick="filterUnifiedStatus(\'' + (on ? 'all' : 'pending') + '\')">⏳ <b>' + pend + '</b></button>';
            }
            rail.innerHTML = html;
        }
        const sub = document.getElementById('unified-case-systems');
        if (sub) {
            if (unifiedCurrentFilter !== 'case') { sub.hidden = true; sub.innerHTML = ''; return; }
            const per = {};
            all.filter(s => s.submissionType === 'case').forEach(s => { const k = caseKey(s); per[k] = (per[k] || 0) + 1; });
            sub.hidden = false;
            sub.innerHTML = Object.keys(per).sort((x, y) => per[y] - per[x]).map(k => {
                const on = window.unifiedCaseSystem === k, h = hueOf(k);
                return '<button type="button" class="hl-chip hl-sys' + (on ? ' on' : '') + '" aria-pressed="' + on + '" title="' + esc(sysName(k)) + '" style="--sh:' + h + '" onclick="filterCaseSystem(\'' + esc(k) + '\')">' + sysEmoji(k) + ' ' + esc(sysName(k)) + ' <b>' + per[k] + '</b></button>';   // V101.189: name beside the emoji (owner: the expanded row needs words)
            }).join('') + '<button type="button" class="hl-chip" title="Case stats" aria-label="Case stats" onclick="openCaseInsights()">📊 Stats</button>';
        }
    }

    window.filterCaseSystem = key => {
        window.unifiedCaseSystem = window.unifiedCaseSystem === key ? '' : key;
        unifiedRenderedCount = UNIFIED_PAGE_SIZE;
        renderUnifiedHistory();
    };
    window.openCaseInsights = () => switchCaseTab('systems');
    // beri_ledger arrives after the first paint — repaint once when it lands (debounced)
    let timer;
    // V101.215: the Journal logs arrive / change (a claim flips pointsClaimed) → the 🎁 pills follow
    window.addEventListener('reflective-logs-updated', () => { clearTimeout(timer); timer = setTimeout(() => { if (document.getElementById('unified-timeline')) renderUnifiedHistory(); }, 150); });
    window.addEventListener('rewards-updated', () => { clearTimeout(timer); timer = setTimeout(() => { if (document.getElementById('unified-timeline')) renderUnifiedHistory(); }, 150); });

    return { render, renderChrome, rowHtml, caseKey, titleOf };
})();
