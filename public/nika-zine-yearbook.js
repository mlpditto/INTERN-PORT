// ===================================================================
// 🎓 INTERN ZINE — Yearbook (ทำเนียบรุ่นรายปี) Admin Builder + Preview + Export PDF A4 [V102.751]
// Phase 1: Admin Builder inside #tab-zine (mode switch alongside Monthly Zine),
// interactive Reader Preview, and print-ready A4 PDF export (native LINE <img> + vector Thai text,
// zero html2canvas CORS issues, zero firestore.rules changes — stored in zine_issues/yearbook_<year>).
// Privacy: strictly allowlisted fields only (no phone, email, birthday, address, licenseId, or socials).
// ===================================================================
(function () {
    'use strict';

    const GROUP_ORDER = ['INTERN', 'EXTERN', 'JUNIOR', 'PHARMACISTS', 'CONTENT CREATOR'];
    const GROUP_META = {
        INTERN:            { cls: 'intern', label: 'INTERN',          desc: 'นักศึกษาฝึกงานที่ร่วมเรียนรู้หน้าเคาน์เตอร์และกิจกรรมในระบบ', bg: '#edf2ff', ink: '#364fc7', bar: '#3b5bdb' },
        EXTERN:            { cls: 'extern', label: 'EXTERN',          desc: 'นักศึกษาฝึกปฏิบัติงานวิชาชีพเภสัชกรรม',                     bg: '#e6f7f4', ink: '#0f766e', bar: '#0d9488' },
        JUNIOR:            { cls: 'junior', label: 'JUNIOR',          desc: 'น้องรุ่นเล็กและสมาชิกเตรียมฝึกงาน',                           bg: '#fff3e6', ink: '#c2410c', bar: '#ea580c' },
        PHARMACISTS:       { cls: 'pharm',  label: 'PHARMACISTS',     desc: 'ทีมเภสัชกรพี่เลี้ยงและผู้ดูแลประจำรุ่น',                       bg: '#f3e8ff', ink: '#6d28d9', bar: '#7c3aed' },
        'CONTENT CREATOR': { cls: 'cc',     label: 'CONTENT CREATOR', desc: 'ทีมครีเอทีฟ คอนเทนต์ และสื่อสารความรู้',                       bg: '#fce7f3', ink: '#be185d', bar: '#db2777' }
    };
    const DEFAULT_GROUP_META = { cls: 'other', label: 'OTHER', desc: 'สมาชิกกลุ่มอื่นในระบบ INTERN-PORT', bg: '#f1f5f9', ink: '#475569', bar: '#64748b' };

    const THEMES = {
        nika: {
            id: 'nika', label: 'ส้ม-ม่วง Nika', dot: '#6d28d9',
            paper: '#faf7f2', coverBg: 'radial-gradient(circle at 92% 14%, rgba(249,115,22,0.16), transparent 36%), radial-gradient(circle at 76% 88%, rgba(109,40,217,0.13), transparent 38%), linear-gradient(125deg, #fffdf9 0%, #fff6ec 55%, #f7f2ff 100%)',
            coverBorder: '#eadfd1', eyebrowInk: '#ea580c', eyebrowBorder: '#f2d5be', accent: '#6d28d9'
        },
        warm: {
            id: 'warm', label: 'กระดาษอุ่น', dot: '#b45309',
            paper: '#fbf8f3', coverBg: 'radial-gradient(circle at 90% 18%, rgba(217,119,6,0.14), transparent 36%), linear-gradient(130deg, #fffdf8 0%, #fef5e7 55%, #f9efe1 100%)',
            coverBorder: '#e8d8c3', eyebrowInk: '#b45309', eyebrowBorder: '#ead2b0', accent: '#9a3412'
        },
        mint: {
            id: 'mint', label: 'มินต์เรียบ', dot: '#0f766e',
            paper: '#f6faf9', coverBg: 'radial-gradient(circle at 90% 16%, rgba(13,148,136,0.14), transparent 36%), radial-gradient(circle at 76% 86%, rgba(59,130,246,0.10), transparent 38%), linear-gradient(125deg, #ffffff 0%, #eefaf7 58%, #eef4ff 100%)',
            coverBorder: '#cfe8e3', eyebrowInk: '#0f766e', eyebrowBorder: '#b2dfd8', accent: '#0f766e'
        }
    };

    const THAI_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const BKK_OFFSET_MS = 7 * 3600 * 1000;

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function safeImageUrl(raw) {
        const s = String(raw || '').trim();
        if (!s) return '';
        if (/^https?:\/\//i.test(s)) return s;
        if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);/i.test(s)) return s;
        return '';
    }

    function normalizeGroup(g) {
        const key = String(g == null ? '' : g).trim().toUpperCase();
        return key || 'PUBLIC';
    }

    function groupMeta(g) {
        const k = normalizeGroup(g);
        if (GROUP_META[k]) return GROUP_META[k];
        return Object.assign({}, DEFAULT_GROUP_META, { label: k });
    }

    function orderGroups(groups) {
        const uniq = [...new Set((groups || []).map(normalizeGroup))];
        return uniq.sort((a, b) => {
            const ia = GROUP_ORDER.indexOf(a);
            const ib = GROUP_ORDER.indexOf(b);
            if (ia !== -1 && ib !== -1) return ia - ib;
            if (ia !== -1) return -1;
            if (ib !== -1) return 1;
            if (a === 'PUBLIC') return 1;
            if (b === 'PUBLIC') return -1;
            return a.localeCompare(b);
        });
    }

    // Parse timestamp/date string into CE year (Bangkok UTC+7 for epochs/timestamps)
    function toYearBkk(val) {
        if (val == null || val === '') return null;
        if (typeof val === 'object') {
            if (typeof val.toMillis === 'function') {
                const ms = val.toMillis();
                return Number.isFinite(ms) ? new Date(ms + BKK_OFFSET_MS).getUTCFullYear() : null;
            }
            if (typeof val.toDate === 'function') {
                const d = val.toDate();
                return d && Number.isFinite(d.getTime()) ? new Date(d.getTime() + BKK_OFFSET_MS).getUTCFullYear() : null;
            }
            if (typeof val.seconds === 'number') {
                return new Date(val.seconds * 1000 + BKK_OFFSET_MS).getUTCFullYear();
            }
            if (typeof val._seconds === 'number') {
                return new Date(val._seconds * 1000 + BKK_OFFSET_MS).getUTCFullYear();
            }
            if (val instanceof Date && Number.isFinite(val.getTime())) {
                return new Date(val.getTime() + BKK_OFFSET_MS).getUTCFullYear();
            }
            return null;
        }
        if (typeof val === 'number' && Number.isFinite(val)) {
            const ms = val > 1e11 ? val : (val > 1e8 ? val * 1000 : null);
            if (ms == null) {
                if (val >= 2000 && val <= 2100) return Math.trunc(val);
                if (val >= 2500 && val <= 2650) return Math.trunc(val - 543);
                return null;
            }
            return new Date(ms + BKK_OFFSET_MS).getUTCFullYear();
        }
        const s = String(val).trim();
        if (!s) return null;
        // ISO timestamp with time + timezone
        if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
            const ms = Date.parse(s);
            if (Number.isFinite(ms)) return new Date(ms + BKK_OFFSET_MS).getUTCFullYear();
        }
        const m = /^(\d{4})[-/]/.exec(s) || /^(\d{4})$/.exec(s);
        if (m) {
            let y = +m[1];
            if (y >= 2500 && y <= 2650) y -= 543;
            return y >= 2000 && y <= 2100 ? y : null;
        }
        return null;
    }

    function userMatchesYear(u, year) {
        const y = Number(year);
        if (!u || !Number.isFinite(y)) return false;
        const regFields = [u.createdAt, u.registeredAt, u.joinedAt, u.linkedByEnrollmentAt];
        for (let i = 0; i < regFields.length; i++) {
            if (toYearBkk(regFields[i]) === y) return true;
        }
        const sy = toYearBkk(u.startDate);
        const ey = toYearBkk(u.endDate);
        if (sy === y || ey === y) return true;
        if (sy && ey && sy <= y && ey >= y) return true;
        return false;
    }

    function extractInitials(name) {
        const clean = String(name || '')
            .replace(/^\s*(นางสาว|นาง|นาย|นศภ\.?|ภก\.?|ภญ\.?|ดร\.?|ผศ\.?|รศ\.?|ศ\.?|น้อง|พี่|Dr\.?|Mr\.?|Mrs\.?|Ms\.?|Miss)\s*/i, '')
            .trim();
        if (!clean) return 'ส';
        // Strip Thai leading vowels/marks that shouldn't stand alone as a 1-char initial if possible
        const chars = Array.from(clean.replace(/\s+/g, ''));
        for (let i = 0; i < chars.length; i++) {
            const code = chars[i].codePointAt(0);
            const isThaiCombine = (code >= 0x0E31 && code <= 0x0E3A) || (code >= 0x0E47 && code <= 0x0E4E);
            if (!isThaiCombine) return chars[i].toUpperCase();
        }
        return chars[0] ? chars[0].toUpperCase() : 'ส';
    }

    // Owner rule (15 Dec 2026): no real names. customName > displayName > nickname; fullName is never read. Nickname shown as supplement if distinct.
    function resolveMemberName(u, override) {
        const ov = override || {};
        const nick = String((u && (u.nickName || u.nickname)) || '').trim();
        const displayName = String(u && u.displayName || '').trim();
        const customName = String(ov.customName || '').trim();

        const primary = customName || displayName || nick || 'สมาชิก';
        const normPrimary = primary.toLowerCase().replace(/\s+/g, '');
        const normNick = nick.toLowerCase().replace(/\s+/g, '');
        const showNick = nick && normNick !== normPrimary && !normPrimary.includes('(' + normNick + ')') ? nick : '';
        return {
            primary: primary,
            nickname: showNick,
            initials: extractInitials(showNick || primary)
        };
    }

    function formatMonthStr(isoDate) {
        const m = /^(\d{4})-(\d{2})/.exec(String(isoDate || '').trim());
        if (!m) return null;
        const y = +m[1], mo = +m[2];
        if (mo < 1 || mo > 12) return null;
        return { y: y, mo: mo, label: THAI_MONTHS_SHORT[mo - 1] };
    }

    function formatPeriodLabel(u) {
        if (!u) return '';
        const s = formatMonthStr(u.startDate);
        const e = formatMonthStr(u.endDate);
        if (s && e) {
            if (s.y === e.y && s.mo === e.mo) return s.label + ' ' + s.y;
            if (s.y === e.y) return s.label + '–' + e.label + ' ' + s.y;
            return s.label + ' ' + s.y + '–' + e.label + ' ' + e.y;
        }
        if (s) return 'เริ่ม ' + s.label + ' ' + s.y;
        if (e) return 'ถึง ' + e.label + ' ' + e.y;
        return '';
    }

    // V102.772 "มิ.ย.–ส.ค. 2026" / "ธ.ค. 2025–ก.พ. 2026" / "เริ่ม มิ.ย. 2026" → "มิ.ย. 2026"; no start month → ''
    function startMonthLabel(periodLabel) {
        const p = String(periodLabel || '');
        if (!p || p.indexOf('ถึง ') === 0) return '';
        const first = p.replace(/^เริ่ม /, '').split('–')[0];
        return /\d{4}/.test(first) ? first : first + ' ' + p.slice(-4);
    }

    // Strictly allowlisted non-PII user projection
    function sanitizeUserForYearbook(u, override) {
        const ov = override || {};
        const names = resolveMemberName(u, ov);
        const institute = String((u && (u.institute || u.university)) || '').trim();
        const group = normalizeGroup(u && u.group);
        const badges = Array.isArray(ov.badges)
            ? ov.badges.map(b => String(b || '').trim()).filter(Boolean).slice(0, 4)
            : [];
        return {
            userId: String((u && u.id) || (u && u.userId) || ''),
            nickName: String((u && (u.nickName || u.nickname)) || '').trim(),
            displayName: String(u && u.displayName || '').trim(),
            primaryName: names.primary,
            subNickname: names.nickname,
            initials: names.initials,
            pictureUrl: safeImageUrl(u && u.pictureUrl),
            group: group,
            institute: institute,
            periodLabel: formatPeriodLabel(u),
            isIgnored: !!(u && u.isIgnored),
            included: typeof ov.included === 'boolean' ? ov.included : false,   // V102.769 opt-in: off until the admin has the member's OK
            customName: String(ov.customName || '').trim(),
            customQuote: String(ov.customQuote || '').trim().slice(0, 220),
            badges: badges
        };
    }

    function buildRoster(users, year, savedDoc) {
        const overrides = (savedDoc && savedDoc.memberOverrides && typeof savedDoc.memberOverrides === 'object')
            ? savedDoc.memberOverrides
            : {};
        // Also merge any frozen entries from a previously saved doc if overrides weren't separately populated
        const entryMap = {};
        if (savedDoc && Array.isArray(savedDoc.entries)) {
            savedDoc.entries.forEach(e => {
                if (e && e.userId) entryMap[e.userId] = e;
            });
        }
        const matched = (users || []).filter(u => userMatchesYear(u, year));
        const startKey = {};   // V102.769 userId → "YYYY-MM" of the training start, for the order only (not stored on the entry)
        const list = matched.map(u => {
            const id = String(u.id || u.userId || '');
            const sm = formatMonthStr(u.startDate);
            startKey[id] = sm ? sm.y + '-' + String(sm.mo).padStart(2, '0') : '9999-99';   // no start month → end of the chapter
            const prev = entryMap[id] || {};
            const ov = Object.assign(
                {
                    included: typeof prev.included === 'boolean' ? prev.included : false,
                    customName: prev.customName || '',
                    customQuote: prev.customQuote || '',
                    badges: Array.isArray(prev.badges) ? prev.badges : []
                },
                overrides[id] || {}
            );
            return sanitizeUserForYearbook(u, ov);
        });
        // Sort by chapter order, then the training start month (timeline, owner 2026-12-18), then Thai/EN alphabetical name
        list.sort((a, b) => {
            const ga = GROUP_ORDER.indexOf(a.group);
            const gb = GROUP_ORDER.indexOf(b.group);
            const oa = ga === -1 ? 99 : ga;
            const ob = gb === -1 ? 99 : gb;
            if (oa !== ob) return oa - ob;
            if (a.group !== b.group) return a.group.localeCompare(b.group);
            if (startKey[a.userId] !== startKey[b.userId]) return startKey[a.userId] < startKey[b.userId] ? -1 : 1;
            return a.primaryName.localeCompare(b.primaryName, 'th');
        });
        return list;
    }

    function computeYearbookStats(entries, monthlyZineCount) {
        const all = entries || [];
        const included = all.filter(e => e.included);
        const groupCounts = {};
        const institutes = new Set();
        let activeCount = 0;
        let finishedCount = 0;
        all.forEach(e => {
            if (e.isIgnored) finishedCount++;
            else activeCount++;
        });
        included.forEach(e => {
            groupCounts[e.group] = (groupCounts[e.group] || 0) + 1;
            if (e.institute) institutes.add(e.institute.trim());
        });
        const activeGroups = orderGroups(Object.keys(groupCounts));
        // Estimate A4 pages: 1 cover page + ~20 portrait tiles per page across chapters
        let memberPages = 0;
        activeGroups.forEach(g => {
            memberPages += Math.max(1, Math.ceil((groupCounts[g] || 0) / 20));
        });
        const estimatedPages = 1 + (included.length ? Math.max(1, Math.ceil(included.length / 20)) : 0);
        return {
            totalYearUsers: all.length,
            includedCount: included.length,
            activeCount: activeCount,
            finishedCount: finishedCount,
            groupCounts: groupCounts,
            activeGroups: activeGroups,
            groupCount: activeGroups.length,
            instituteCount: institutes.size,
            monthlyZineCount: Number(monthlyZineCount || 0),
            estimatedPages: Math.max(estimatedPages, Math.min(memberPages + 1, estimatedPages + 2))
        };
    }

    function resolveReaders(users, entries, scope) {
        const ids = new Set();
        if (scope === 'included_only') {
            (entries || []).forEach(e => { if (e.included && e.userId) ids.add(e.userId); });
        } else if (scope === 'all_users') {
            (users || []).forEach(u => { if (u && !u.isIgnored && u.id) ids.add(String(u.id)); });
            (entries || []).forEach(e => { if (e.included && e.userId) ids.add(e.userId); });
        } else {
            // default: year_all (all members in that year including finished/isIgnored)
            (entries || []).forEach(e => { if (e.userId) ids.add(e.userId); });
        }
        return [...ids];
    }

    function defaultHeadline(year) { return 'ทำเนียบรุ่น INTERN-PORT ' + year; }
    function defaultSubtitle(year) {
        const be = Number(year) + 543;
        return 'รวบรวมเรื่องราว รอยยิ้ม และก้าวสำคัญของสมาชิกทุกกลุ่มที่ร่วมเรียนรู้และเติบโตไปด้วยกันตลอดปี พ.ศ. ' + be;
    }

    // Build standalone, self-contained HTML document used for BOTH Reader Preview & A4 Print/PDF Export.
    // Uses native <img> tags (with automatic initials fallback on load error) so LINE CDN photos print cleanly without CORS tainting.
    function buildYearbookDocumentHtml(model, opts) {
        const o = opts || {};
        const year = Number(model.year || 2026);
        const beYear = year + 543;
        const theme = THEMES[model.theme] || THEMES.nika;
        const headline = String(model.headline || defaultHeadline(year)).trim() || defaultHeadline(year);
        const subtitle = String(model.subtitle || defaultSubtitle(year)).trim();
        const showStats = Object.assign({ members: true, groups: true, institutes: true, zines: true }, model.showStats || {});
        const entries = (model.entries || []).filter(e => e.included);
        const stats = model.stats || computeYearbookStats(model.entries || [], model.monthlyZineCount || 0);
        const chapters = orderGroups(entries.map(e => e.group));

        const statCards = [];
        if (showStats.members) {
            statCards.push({
                num: String(stats.includedCount),
                color: theme.accent,
                label: 'สมาชิกในทำเนียบรุ่น',
                sub: 'จากสมาชิกปี ' + year + ' ทั้งหมด ' + stats.totalYearUsers + ' คน'
            });
        }
        if (showStats.groups) {
            statCards.push({
                num: stats.groupCount + ' กลุ่ม',
                color: '#ea580c',
                label: 'บทบาทในคอมมูนิตี',
                sub: chapters.slice(0, 5).map(g => g === 'CONTENT CREATOR' ? 'CC' : (g === 'PHARMACISTS' ? 'Pharm' : g)).join(' · ') || '—'
            });
        }
        if (showStats.institutes) {
            statCards.push({
                num: stats.instituteCount + ' แห่ง',
                color: '#0f766e',
                label: 'สถาบันการศึกษา',
                sub: stats.instituteCount ? 'เครือข่ายนักศึกษาและเภสัชกร' : 'อัปเดตจากโปรไฟล์สมาชิก'
            });
        }
        if (showStats.zines) {
            statCards.push({
                num: stats.monthlyZineCount ? (stats.monthlyZineCount + ' ฉบับ') : ('รุ่น ' + beYear),
                color: '#364fc7',
                label: stats.monthlyZineCount ? 'Intern Zine รายเดือน' : 'ฉบับพิเศษประจำปี',
                sub: stats.monthlyZineCount ? 'ตีพิมพ์ร่วมกันตลอดปี ' + year : 'จัดหน้าพร้อมพิมพ์ A4'
            });
        }

        const tocHtml = chapters.map((g, idx) => {
            const gm = groupMeta(g);
            const cnt = entries.filter(e => e.group === g).length;
            return '<div class="yb-toc-item">' +
                '<span class="yb-toc-bar" style="background:' + gm.bar + ';"></span>' +
                '<div class="yb-toc-info"><div class="yb-toc-name">บทที่ ' + (idx + 1) + ' · ' + esc(gm.label) + '</div>' +
                '<div class="yb-toc-desc">' + esc(gm.desc) + '</div></div>' +
                '<span class="yb-toc-cnt" style="background:' + gm.bg + '; color:' + gm.ink + ';">' + cnt + ' คน</span>' +
            '</div>';
        }).join('');

        const filterPillsHtml =
            '<button type="button" class="yb-fpill active" data-group="ALL">ทั้งหมด <span class="yb-fcnt">' + entries.length + '</span></button>' +
            chapters.map(g => {
                const gm = groupMeta(g);
                const cnt = entries.filter(e => e.group === g).length;
                return '<button type="button" class="yb-fpill" data-group="' + esc(g) + '" style="--fp-bg:' + gm.bg + '; --fp-ink:' + gm.ink + ';">' +
                    esc(gm.label) + ' <span class="yb-fcnt">' + cnt + '</span></button>';
            }).join('');

        const chaptersHtml = chapters.length ? chapters.map((g, idx) => {
            const gm = groupMeta(g);
            const list = entries.filter(e => e.group === g);
            // a marker on the first tile of each start month when the chapter has more than one (the roster is already in that order)
            const months = list.map(m => startMonthLabel(m.periodLabel));
            const oneMonth = months.every(x => x === months[0]);
            const cardsHtml = list.map((m, i) => {
                const pic = safeImageUrl(m.pictureUrl);
                const searchKey = [m.primaryName, m.subNickname, m.displayName, m.group, m.institute, m.periodLabel, m.customQuote, (m.badges || []).join(' ')].join(' ').toLowerCase();
                const avatarHtml = pic
                    ? '<div class="yb-avatar" style="background:' + gm.bg + '; color:' + gm.ink + ';">' +
                          '<img src="' + esc(pic) + '" alt="" referrerpolicy="no-referrer" data-fallback="' + esc(m.initials) + '">' +
                          '<span class="yb-avatar-init" style="display:none;">' + esc(m.initials) + '</span>' +
                      '</div>'
                    : '<div class="yb-avatar" style="background:' + gm.bg + '; color:' + gm.ink + ';">' +
                          '<span class="yb-avatar-init">' + esc(m.initials) + '</span>' +
                      '</div>';
                const metaParts = [m.institute, m.periodLabel].filter(Boolean);
                const badges = Array.isArray(m.badges) ? m.badges.filter(Boolean) : [];
                return '<article class="yb-card" data-group="' + esc(g) + '" data-search="' + esc(searchKey) + '">' +
                    (oneMonth ? '' : '<div class="yb-mo">' + (months[i] !== months[i - 1] ? esc(months[i] || '—') : '') + '</div>') +
                    avatarHtml +
                    '<div class="yb-card-name">' + esc(m.primaryName) + '</div>' +
                    (m.subNickname ? '<div class="yb-card-nick">(' + esc(m.subNickname) + ')</div>' : '') +
                    (metaParts.length ? '<div class="yb-card-meta">' + metaParts.map(p => '<span>' + esc(p) + '</span>').join('<span class="yb-sep">·</span>') + '</div>' : '') +
                    (m.customQuote ? '<blockquote class="yb-card-quote">“' + esc(m.customQuote) + '”</blockquote>' : '') +
                    (badges.length ? '<div class="yb-card-chips">' + badges.map(b => '<span class="yb-chip">' + esc(b) + '</span>').join('') + '</div>' : '') +
                '</article>';
            }).join('');

            return '<section class="yb-chapter" data-chapter="' + esc(g) + '">' +
                '<div class="yb-ch-head">' +
                    '<div class="yb-ch-title-wrap">' +
                        '<span class="yb-ch-bar" style="background:' + gm.bar + ';"></span>' +
                        '<div>' +
                            '<h2>บทที่ ' + (idx + 1) + ' · ' + esc(gm.label) + ' <small>' + list.length + ' คน' + (oneMonth && months[0] ? ' · เริ่ม ' + esc(months[0]) : '') + '</small></h2>' +
                            '<p class="yb-ch-sub">' + esc(gm.desc) + '</p>' +
                        '</div>' +
                    '</div>' +
                    '<span class="yb-ch-tag" style="background:' + gm.bg + '; color:' + gm.ink + ';">CLASS OF ' + year + '</span>' +
                '</div>' +
                '<div class="yb-grid">' + cardsHtml + '</div>' +
            '</section>';
        }).join('') : '<div class="yb-empty">ยังไม่มีสมาชิกที่เลือกแสดงในทำเนียบรุ่นนี้</div>';

        // shortcut: the cover shows the first 40 photos, raise if a year ever needs more
        const collageHtml = entries.slice(0, 40).map(m => {
            const pic = safeImageUrl(m.pictureUrl);
            const gm = groupMeta(m.group);
            return '<div class="yb-avatar" style="background:' + gm.bg + '; color:' + gm.ink + ';">' +
                (pic ? '<img src="' + esc(pic) + '" alt="" referrerpolicy="no-referrer">' : '') +
                '<span class="yb-avatar-init"' + (pic ? ' style="display:none;"' : '') + '>' + esc(m.initials) + '</span></div>';
        }).join('');
        const perMonth = THAI_MONTHS_SHORT.map(lbl => entries.filter(m => startMonthLabel(m.periodLabel) === lbl + ' ' + year).length);
        const maxMonth = Math.max.apply(null, perMonth);
        const barsHtml = maxMonth
            ? '<div class="yb-bars-title">เดือนที่เริ่มฝึก</div>' +
              '<div class="yb-bars">' + perMonth.map(c => '<div style="height:' + Math.round(c / maxMonth * 100) + '%;">' + (c ? '<b>' + c + '</b>' : '') + '</div>').join('') + '</div>' +
              '<div class="yb-barl">' + THAI_MONTHS_SHORT.map(l => '<span>' + l + '</span>').join('') + '</div>'
            : '';

        const autoPrintScript = o.autoPrint
            ? 'window.__zybAutoPrint = true;'
            : 'window.__zybAutoPrint = false;';

        return '<!doctype html>\n<html lang="th">\n<head>\n' +
            '<meta charset="utf-8">\n' +
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
            '<title>' + esc(headline) + ' · Intern Zine Yearbook</title>\n' +
            '<style>\n' +
            ':root{--paper:' + theme.paper + ';--surface:#ffffff;--ink:#1e1b2e;--muted:#64607a;--line:#eae3d8;--accent:' + theme.accent + ';}\n' +
            '*,*::before,*::after{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}\n' +
            'html,body{margin:0;padding:0;background:var(--paper);color:var(--ink);font:14.5px/1.55 "Noto Sans Thai","Sarabun","Leelawadee UI","Segoe UI",Tahoma,system-ui,sans-serif;-webkit-font-smoothing:antialiased;}\n' +
            'h1,h2,h3,p,blockquote{margin:0;}\n' +
            '.yb-topbar{position:sticky;top:0;z-index:20;background:rgba(255,255,255,0.95);backdrop-filter:blur(8px);border-bottom:1px solid var(--line);padding:11px 24px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;}\n' +
            '.yb-brand{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}\n' +
            '.yb-mark{width:30px;height:30px;border-radius:10px;background:linear-gradient(135deg,#f97316,#ea580c);color:#fff;display:grid;place-items:center;font-weight:900;font-size:15px;}\n' +
            '.yb-brand-name{font-size:15.5px;font-weight:800;letter-spacing:-0.01em;}\n' +
            '.yb-ed-pill{padding:3px 10px;border-radius:999px;background:#f3e8ff;color:#6d28d9;font-size:12px;font-weight:800;}\n' +
            '.yb-top-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}\n' +
            '.yb-tbtn{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:10px;border:1px solid var(--line);background:#fff;color:var(--ink);font-size:13px;font-weight:800;cursor:pointer;font-family:inherit;}\n' +
            '.yb-tbtn-primary{border-color:transparent;background:linear-gradient(135deg,#6d28d9,#4f46e5);color:#fff;}\n' +
            '.yb-wrap{max-width:1320px;margin:0 auto;padding:24px 24px 44px;}\n' +
            '.yb-cover-page{display:flex;flex-direction:column;gap:18px;}\n' +
            '.yb-cover{position:relative;overflow:hidden;border-radius:24px;border:1px solid ' + theme.coverBorder + ';background:' + theme.coverBg + ';padding:30px 34px;display:grid;grid-template-columns:1.3fr 1fr;gap:26px;align-items:center;box-shadow:0 10px 28px rgba(30,27,46,0.06);}\n' +
            '.yb-eyebrow{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:999px;background:#fff;border:1px solid ' + theme.eyebrowBorder + ';color:' + theme.eyebrowInk + ';font-size:11.5px;font-weight:800;letter-spacing:0.07em;text-transform:uppercase;}\n' +
            '.yb-cover h1{margin-top:12px;font-size:36px;line-height:1.18;letter-spacing:-0.02em;color:var(--ink);}\n' +
            '.yb-cover-lead{margin-top:10px;font-size:15px;color:var(--muted);max-width:54ch;line-height:1.6;}\n' +
            '.yb-cover-chips{margin-top:16px;display:flex;flex-wrap:wrap;gap:8px;}\n' +
            '.yb-meta-chip{display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:10px;background:rgba(255,255,255,0.88);border:1px solid #ebe3d7;font-size:12.5px;font-weight:700;color:var(--ink);}\n' +
            '.yb-yr{margin-top:14px;font-size:112px;font-weight:900;line-height:0.9;letter-spacing:-0.04em;color:var(--accent);}\n' +
            '.yb-collage{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:7px;align-content:start;}\n' +
            '.yb-collage .yb-avatar{aspect-ratio:1;border-radius:50%;font-size:13px;}\n' +
            '.yb-closing{margin-top:32px;break-inside:avoid;page-break-inside:avoid;}\n' +
            '.yb-closing h2{font-size:19.5px;font-weight:800;margin-bottom:12px;}\n' +
            '.yb-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:11px;}\n' +
            '.yb-bars-title{margin-top:22px;font-size:12.5px;font-weight:800;color:var(--muted);}\n' +
            '.yb-bars,.yb-barl{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px;}\n' +
            '.yb-bars{align-items:end;height:110px;margin-top:22px;border-bottom:1px solid var(--line);}\n' +
            '.yb-bars div{position:relative;background:var(--accent);opacity:0.8;border-radius:4px 4px 0 0;}\n' +
            '.yb-bars b{position:absolute;top:-17px;left:0;right:0;text-align:center;font-size:10.5px;color:var(--ink);}\n' +
            '.yb-barl{margin-top:4px;font-size:10px;color:var(--muted);text-align:center;}\n' +
            '.yb-stat{background:rgba(255,255,255,0.93);border:1px solid #eae2d6;border-radius:16px;padding:14px 16px;box-shadow:0 2px 8px rgba(30,27,46,0.04);}\n' +
            '.yb-stat-num{font-size:26px;font-weight:900;line-height:1.15;}\n' +
            '.yb-stat-lbl{margin-top:4px;font-size:12.5px;font-weight:800;color:var(--ink);}\n' +
            '.yb-stat-sub{font-size:11.5px;color:var(--muted);margin-top:2px;}\n' +
            '.yb-toc{background:#fff;border:1px solid var(--line);border-radius:18px;padding:18px 20px;box-shadow:0 2px 10px rgba(30,27,46,0.04);}\n' +
            '.yb-toc-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid var(--line);}\n' +
            '.yb-toc-head h3{font-size:15px;font-weight:800;}\n' +
            '.yb-toc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;}\n' +
            '.yb-toc-item{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:#faf9f6;border:1px solid #efe9df;}\n' +
            '.yb-toc-bar{width:4px;height:30px;border-radius:999px;flex:none;}\n' +
            '.yb-toc-info{min-width:0;flex:1;}\n' +
            '.yb-toc-name{font-size:13px;font-weight:800;color:var(--ink);}\n' +
            '.yb-toc-desc{font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}\n' +
            '.yb-toc-cnt{padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:800;white-space:nowrap;flex:none;}\n' +
            '.yb-filterbar{margin-top:18px;padding:11px 15px;border-radius:15px;background:#fff;border:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;box-shadow:0 2px 10px rgba(30,27,46,0.04);}\n' +
            '.yb-fpills{display:flex;flex-wrap:wrap;gap:7px;align-items:center;}\n' +
            '.yb-fpill{display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border-radius:999px;border:1px solid transparent;background:var(--fp-bg,#f5f3ef);color:var(--fp-ink,var(--muted));font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;}\n' +
            '.yb-fpill .yb-fcnt{padding:1px 6px;border-radius:999px;background:rgba(255,255,255,0.72);font-size:11px;}\n' +
            '.yb-fpill.active{background:var(--ink);color:#fff;}\n' +
            '.yb-fpill.active .yb-fcnt{background:rgba(255,255,255,0.18);color:#fff;}\n' +
            '.yb-search-inp{width:260px;max-width:100%;padding:7px 12px;border-radius:10px;border:1px solid var(--line);background:#faf9f6;color:var(--ink);font-size:13px;font-family:inherit;}\n' +
            '.yb-chapters{margin-top:24px;}\n' +
            '.yb-chapter{margin-top:26px;}\n' +
            '.yb-chapter:first-child{margin-top:0;}\n' +
            '.yb-ch-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:14px;padding-bottom:9px;border-bottom:2px solid var(--line);break-after:avoid;page-break-after:avoid;}\n' +
            '.yb-ch-title-wrap{display:flex;align-items:center;gap:11px;}\n' +
            '.yb-ch-bar{width:6px;height:32px;border-radius:999px;flex:none;}\n' +
            '.yb-ch-head h2{font-size:19.5px;line-height:1.25;font-weight:800;}\n' +
            '.yb-ch-head h2 small{margin-left:8px;font-size:12.5px;font-weight:700;color:var(--muted);}\n' +
            '.yb-ch-sub{font-size:12.5px;color:var(--muted);margin-top:2px;}\n' +
            '.yb-ch-tag{padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:0.05em;white-space:nowrap;flex:none;}\n' +
            '.yb-mo{height:22px;border-top:2px solid var(--line);padding-top:2px;font-size:11.5px;font-weight:800;color:var(--muted);text-align:start;white-space:nowrap;}\n' +
            '.yb-mo:not(:empty){border-top-color:var(--accent);color:var(--ink);}\n' +
            '.yb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:16px 12px;align-items:start;}\n' +
            '.yb-card{display:flex;flex-direction:column;gap:4px;min-width:0;text-align:center;break-inside:avoid;page-break-inside:avoid;}\n' +
            '.yb-avatar{width:100%;aspect-ratio:4/5;border-radius:12px;overflow:hidden;display:grid;place-items:center;font-size:30px;font-weight:900;}\n' +
            '.yb-avatar img{width:100%;height:100%;object-fit:cover;display:block;}\n' +
            '.yb-card-name{margin-top:3px;font-size:13.5px;font-weight:800;line-height:1.25;color:var(--ink);word-break:break-word;}\n' +
            '.yb-card-nick{font-size:12px;font-weight:700;color:var(--muted);margin-top:1px;}\n' +
            '.yb-card-meta{font-size:11px;color:var(--muted);display:flex;flex-wrap:wrap;gap:0 5px;align-items:center;justify-content:center;line-height:1.35;}\n' +
            '.yb-sep{opacity:0.5;}\n' +
            '.yb-card-quote{margin-top:3px;padding:7px 9px;border-radius:10px;background:#faf8f4;border-inline-start:3px solid #dfd6c7;font-size:11.5px;line-height:1.45;color:#36324a;text-align:start;overflow-wrap:anywhere;}\n' +
            '.yb-card-chips{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;margin-top:2px;}\n' +
            '.yb-chip{padding:2px 8px;border-radius:999px;background:#f4f2ee;color:#4a465f;font-size:11px;font-weight:700;}\n' +
            '.yb-empty{padding:36px;text-align:center;color:var(--muted);background:#fff;border:1px dashed var(--line);border-radius:18px;}\n' +
            '.yb-colophon{margin-top:28px;padding-top:14px;border-top:1px dashed var(--line);text-align:center;font-size:12px;color:var(--muted);}\n' +
            '@media(max-width:960px){.yb-cover{grid-template-columns:1fr;padding:22px;}.yb-collage{grid-template-columns:repeat(10,minmax(0,1fr));}}\n' +
            '@media(max-width:560px){.yb-wrap{padding:14px 12px 28px;}.yb-cover h1{font-size:26px;}.yb-yr{font-size:76px;}.yb-grid{grid-template-columns:repeat(2,minmax(0,1fr));}.yb-search-inp{width:100%;}}\n' +
            '@page{size:A4 portrait;margin:12mm 12mm 14mm 12mm;@bottom-left{content:"ทำเนียบรุ่น ' + year + '";font-size:8pt;color:#8a8598;}@bottom-right{content:counter(page);font-size:8pt;color:#8a8598;}}\n' +
            '@media print{\n' +
            '  html,body{background:#ffffff!important;font-size:12.5px!important;}\n' +
            '  .no-print,.yb-topbar,.yb-filterbar{display:none!important;}\n' +
            '  .yb-wrap{max-width:none!important;padding:0!important;margin:0!important;}\n' +
            '  .yb-cover-page{break-after:page;page-break-after:always;}\n' +
            '  .yb-cover{display:flex!important;flex-direction:column;align-items:stretch!important;min-height:175mm;padding:30px 32px!important;box-shadow:none!important;border-radius:18px!important;}\n' +
            '  .yb-collage{margin-top:auto;grid-template-columns:repeat(10,minmax(0,1fr))!important;}\n' +
            '  .yb-stats{grid-template-columns:repeat(2,minmax(0,1fr))!important;}\n' +
            '  .yb-cover h1{font-size:28px!important;}\n' +
            '  .yb-stat{box-shadow:none!important;padding:12px 14px!important;}\n' +
            '  .yb-stat-num{font-size:22px!important;}\n' +
            '  .yb-toc{box-shadow:none!important;break-inside:avoid;page-break-inside:avoid;}\n' +
            '  .yb-toc-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;}\n' +
            '  .yb-chapters{margin-top:0!important;}\n' +
            '  .yb-chapter{margin-top:18px!important;}\n' +
            '  .yb-chapter:first-child{margin-top:0!important;}\n' +
            '  .yb-ch-head{break-after:avoid!important;page-break-after:avoid!important;margin-bottom:10px!important;}\n' +
            '  .yb-grid{grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:12px 10px!important;}\n' +
            '  .yb-card{break-inside:avoid!important;page-break-inside:avoid!important;}\n' +
            '  .yb-colophon{break-inside:avoid;page-break-inside:avoid;}\n' +
            '}\n' +
            '</style>\n</head>\n<body>\n' +
            '<header class="yb-topbar no-print">' +
                '<div class="yb-brand">' +
                    '<div class="yb-mark">📰</div>' +
                    '<span class="yb-brand-name">INTERN-PORT · Intern Zine</span>' +
                    '<span class="yb-ed-pill">YEARBOOK ' + year + ' · พ.ศ. ' + beYear + '</span>' +
                '</div>' +
                '<div class="yb-top-actions">' +
                    '<button type="button" class="yb-tbtn yb-tbtn-primary" id="yb-print-btn">🖨️ พิมพ์ / บันทึกเป็น PDF (A4)</button>' +
                '</div>' +
            '</header>\n' +
            '<main class="yb-wrap">' +
                '<div class="yb-cover-page">' +
                    '<section class="yb-cover">' +
                        '<div>' +
                            '<span class="yb-eyebrow">★ SPECIAL EDITION · CLASS OF ' + year + '</span>' +
                            '<div class="yb-yr">' + year + '</div>' +
                            '<h1>' + esc(headline) + '</h1>' +
                            (subtitle ? '<p class="yb-cover-lead">' + esc(subtitle) + '</p>' : '') +
                            '<div class="yb-cover-chips">' +
                                '<span class="yb-meta-chip">📅 ฉบับประจำปี ' + year + ' (พ.ศ. ' + beYear + ')</span>' +
                                '<span class="yb-meta-chip">👥 ' + stats.includedCount + ' สมาชิก · ' + stats.groupCount + ' กลุ่ม</span>' +
                                '<span class="yb-meta-chip">🖨️ จัดหน้าพิมพ์ A4 อัตโนมัติ</span>' +
                            '</div>' +
                        '</div>' +
                        '<div class="yb-collage">' + collageHtml + '</div>' +
                    '</section>' +
                    (chapters.length ? '<section class="yb-toc"><div class="yb-toc-head"><h3>สารบัญบททำเนียบรุ่น ' + year + '</h3><span style="font-size:12px;color:var(--muted);font-weight:700;">' + chapters.length + ' บท · ' + entries.length + ' การ์ดสมาชิก</span></div><div class="yb-toc-grid">' + tocHtml + '</div></section>' : '') +
                '</div>' +
                '<div class="yb-filterbar no-print">' +
                    '<div class="yb-fpills" id="yb-fpills">' + filterPillsHtml + '</div>' +
                    '<input type="search" id="yb-search" class="yb-search-inp" placeholder="🔍 ค้นหาชื่อที่แสดง, ชื่อเล่น, สถาบัน...">' +
                '</div>' +
                '<div class="yb-chapters" id="yb-chapters">' + chaptersHtml + '</div>' +
                (statCards.length || barsHtml ? '<section class="yb-closing">' +
                    '<h2>ปี ' + year + ' ของเรา</h2>' +
                    '<div class="yb-stats">' +
                        statCards.map(sc =>
                            '<div class="yb-stat">' +
                                '<div class="yb-stat-num" style="color:' + sc.color + ';">' + esc(sc.num) + '</div>' +
                                '<div class="yb-stat-lbl">' + esc(sc.label) + '</div>' +
                                '<div class="yb-stat-sub">' + esc(sc.sub) + '</div>' +
                            '</div>'
                        ).join('') +
                    '</div>' + barsHtml +
                '</section>' : '') +
                '<footer class="yb-colophon">INTERN-PORT Intern Zine · ทำเนียบรุ่นประจำปี ' + year + ' (พ.ศ. ' + beYear + ') · แสดงเฉพาะข้อมูลสาธารณะของรุ่น ไม่แสดงข้อมูลติดต่อส่วนบุคคล</footer>' +
            '</main>\n' +
            '<script>\n' +
            '(function(){\n' +
            autoPrintScript + '\n' +
            'function fallbackImg(img){\n' +
            '  if(!img||img.dataset.doneFallback)return;\n' +
            '  img.dataset.doneFallback="1";\n' +
            '  img.style.display="none";\n' +
            '  var sib=img.nextElementSibling;\n' +
            '  if(sib)sib.style.display="grid";\n' +
            '}\n' +
            'var imgs=[].slice.call(document.querySelectorAll(".yb-avatar img"));\n' +
            'var pending=0;\n' +
            'function checkReady(){\n' +
            '  if(window.__zybAutoPrint&&pending<=0&&!window.__zybPrinted){\n' +
            '    window.__zybPrinted=true;\n' +
            '    setTimeout(function(){try{window.focus();window.print();}catch(_){}},180);\n' +
            '  }\n' +
            '}\n' +
            'imgs.forEach(function(img){\n' +
            '  if(img.complete){\n' +
            '    if(!img.naturalWidth)fallbackImg(img);\n' +
            '  }else{\n' +
            '    pending++;\n' +
            '    img.addEventListener("load",function(){pending--;checkReady();});\n' +
            '    img.addEventListener("error",function(){fallbackImg(img);pending--;checkReady();});\n' +
            '  }\n' +
            '});\n' +
            'if(window.__zybAutoPrint){setTimeout(function(){pending=0;checkReady();},3500);checkReady();}\n' +
            'var pbtn=document.getElementById("yb-print-btn");\n' +
            'if(pbtn)pbtn.addEventListener("click",function(){window.print();});\n' +
            'var activeGroup="ALL", query="";\n' +
            'function applyFilter(){\n' +
            '  var chs=[].slice.call(document.querySelectorAll(".yb-chapter"));\n' +
            '  chs.forEach(function(ch){\n' +
            '    var cg=ch.getAttribute("data-chapter");\n' +
            '    var gOk=(activeGroup==="ALL"||cg===activeGroup);\n' +
            '    var vis=0;\n' +
            '    [].slice.call(ch.querySelectorAll(".yb-card")).forEach(function(c){\n' +
            '      var ok=gOk&&(!query||(c.getAttribute("data-search")||"").indexOf(query)!==-1);\n' +
            '      c.style.display=ok?"":"none";\n' +
            '      if(ok)vis++;\n' +
            '    });\n' +
            '    ch.style.display=vis?"":"none";\n' +
            '  });\n' +
            '}\n' +
            'var pills=document.getElementById("yb-fpills");\n' +
            'if(pills)pills.addEventListener("click",function(e){\n' +
            '  var b=e.target.closest(".yb-fpill"); if(!b)return;\n' +
            '  activeGroup=b.getAttribute("data-group")||"ALL";\n' +
            '  [].slice.call(pills.querySelectorAll(".yb-fpill")).forEach(function(x){x.classList.toggle("active",x===b);});\n' +
            '  applyFilter();\n' +
            '});\n' +
            'var sinp=document.getElementById("yb-search");\n' +
            'if(sinp)sinp.addEventListener("input",function(){query=sinp.value.trim().toLowerCase();applyFilter();});\n' +
            '})();\n' +
            '</script>\n</body>\n</html>';
    }

    // ── Stateful Admin Builder Controller ──
    const state = {
        year: 2026,
        docId: 'yearbook_2026',
        savedDoc: null,
        monthlyZineCount: 0,
        entries: [],
        groupFilter: 'ALL',
        search: '',
        editingId: null,
        headline: '',
        subtitle: '',
        theme: 'nika',
        showStats: { members: true, groups: true, institutes: true, zines: true },
        readerScope: 'included_only',   // V102.769 the narrowest readers by default
        published: false,
        readers: [],
        mount: null,
        ctx: null
    };

    function getUsers() {
        return typeof window.usersData !== 'undefined' && Array.isArray(window.usersData) ? window.usersData : [];
    }
    function toast(msg) {
        if (typeof window.showToast === 'function') window.showToast(msg);
        else alert(msg);
    }
    function adminEmail() {
        try { return (firebase.auth().currentUser || {}).email || ''; } catch (_) { return ''; }
    }
    function serverNow() {
        try { return firebase.firestore.FieldValue.serverTimestamp(); } catch (_) { return new Date().toISOString(); }
    }

    function availableYears() {
        const curBkk = new Date(Date.now() + BKK_OFFSET_MS).getUTCFullYear();
        const ys = new Set([2026, curBkk]);
        getUsers().forEach(u => {
            [u.createdAt, u.registeredAt, u.joinedAt, u.startDate, u.endDate].forEach(v => {
                const y = toYearBkk(v);
                if (y && y >= 2022 && y <= curBkk + 1) ys.add(y);
            });
        });
        return [...ys].sort((a, b) => b - a);
    }

    function applyDocToState(doc) {
        state.savedDoc = doc || null;
        state.entries = buildRoster(getUsers(), state.year, state.savedDoc);
        state.headline = (doc && doc.headline) || defaultHeadline(state.year);
        state.subtitle = (doc && doc.subtitle != null) ? doc.subtitle : defaultSubtitle(state.year);
        state.theme = (doc && THEMES[doc.theme]) ? doc.theme : 'nika';
        state.showStats = Object.assign({ members: true, groups: true, institutes: true, zines: true }, (doc && doc.showStats) || {});
        state.readerScope = (doc && doc.readerScope) || 'included_only';
        state.published = !!(doc && doc.published);
        state.readers = Array.isArray(doc && doc.readers) ? doc.readers.slice() : [];
        state.editingId = null;
    }

    async function loadYearbookData(year) {
        state.year = Number(year) || 2026;
        state.docId = 'yearbook_' + state.year;
        let docData = null;
        let monthlyCount = 0;

        if (typeof window.db !== 'undefined' && window.db && typeof window.db.collection === 'function') {
            const col = window.db.collection('zine_issues');
            if (typeof col.doc === 'function') {
                try {
                    const snap = await col.doc(state.docId).get();
                    if (snap && snap.exists && typeof snap.data === 'function') {
                        docData = snap.data();
                    }
                } catch (e) {
                    // Propagate permission errors cleanly to caller
                    if (e && /permission/i.test(String(e.message || e.code || ''))) throw e;
                }
            }
            // Optional count of published monthly zines for that year (best-effort, never blocks builder)
            try {
                if (typeof col.where === 'function') {
                    const mSnap = await col.where('published', '==', true).get();
                    if (mSnap && Array.isArray(mSnap.docs)) {
                        const prefix = state.year + '-';
                        monthlyCount = mSnap.docs.filter(d => {
                            const dd = typeof d.data === 'function' ? d.data() : {};
                            return dd.kind !== 'yearbook' && String(dd.month || '').startsWith(prefix);
                        }).length;
                    }
                }
            } catch (_) { /* optional stat */ }
        }
        state.monthlyZineCount = monthlyCount;
        applyDocToState(docData);
    }

    function currentModel() {
        const stats = computeYearbookStats(state.entries, state.monthlyZineCount);
        return {
            year: state.year,
            headline: state.headline,
            subtitle: state.subtitle,
            theme: state.theme,
            showStats: Object.assign({}, state.showStats),
            readerScope: state.readerScope,
            entries: state.entries.slice(),
            stats: stats,
            monthlyZineCount: state.monthlyZineCount,
            published: state.published,
            readers: state.readers.slice()
        };
    }

    function filteredEntries() {
        const q = String(state.search || '').trim().toLowerCase();
        return state.entries.filter(e => {
            if (state.groupFilter !== 'ALL' && e.group !== state.groupFilter) return false;
            if (!q) return true;
            const hay = [e.primaryName, e.subNickname, e.displayName, e.group, e.institute, e.periodLabel, e.customQuote].join(' ').toLowerCase();
            return hay.includes(q);
        });
    }

    function openPreviewModal() {
        const prev = document.getElementById('zyb-preview-backdrop');
        if (prev) prev.remove();

        const model = currentModel();
        const docHtml = buildYearbookDocumentHtml(model, { autoPrint: false });

        const backdrop = document.createElement('div');
        backdrop.id = 'zyb-preview-backdrop';
        backdrop.className = 'zyb-preview-backdrop lang-no-toggle';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');
        backdrop.setAttribute('aria-label', 'ตัวอย่างทำเนียบรุ่น ' + model.year);

        const modal = document.createElement('div');
        modal.className = 'zyb-preview-modal';

        const bar = document.createElement('div');
        bar.className = 'zyb-preview-bar';
        bar.innerHTML =
            '<div class="zyb-preview-bar-left">' +
                '<strong style="font-size:0.98em;">👁️ ตัวอย่างทำเนียบรุ่น ' + esc(model.year) + '</strong>' +
                '<span class="zyb-pill zyb-pill-purple" style="background:#f3e8ff;color:#6d28d9;padding:2px 9px;border-radius:999px;font-size:0.76em;font-weight:800;">' + model.stats.includedCount + ' การ์ด · ' + model.stats.groupCount + ' กลุ่ม</span>' +
            '</div>' +
            '<div class="zyb-preview-bar-actions">' +
                '<button type="button" id="zyb-modal-pdf" style="padding:7px 13px;border-radius:10px;border:1px solid #fed7aa;background:#fff2e8;color:#c2410c;font-weight:800;cursor:pointer;">📄 Export PDF (A4)</button>' +
                '<button type="button" id="zyb-modal-close" style="padding:7px 13px;border-radius:10px;border:1px solid #e2e8f0;background:#fff;color:#334155;font-weight:800;cursor:pointer;">✕ ปิดตัวอย่าง</button>' +
            '</div>';

        const iframe = document.createElement('iframe');
        iframe.className = 'zyb-preview-frame';
        iframe.title = 'ตัวอย่างทำเนียบรุ่น ' + model.year;
        iframe.srcdoc = docHtml;

        modal.appendChild(bar);
        modal.appendChild(iframe);
        backdrop.appendChild(modal);
        document.body.appendChild(backdrop);

        const close = () => {
            backdrop.remove();
            document.removeEventListener('keydown', onEsc);
        };
        const onEsc = e => { if (e.key === 'Escape') close(); };
        document.addEventListener('keydown', onEsc);
        backdrop.addEventListener('click', e => { if (e.target === backdrop) close(); });
        bar.querySelector('#zyb-modal-close').addEventListener('click', close);
        bar.querySelector('#zyb-modal-pdf').addEventListener('click', () => exportYearbookPdf());
    }

    function exportYearbookPdf(customModel) {
        const model = customModel || currentModel();
        if (!model.entries.filter(e => e.included).length) {
            toast('กรุณาเลือกสมาชิกอย่างน้อย 1 คนก่อนส่งออก PDF');
            return false;
        }
        const docHtml = buildYearbookDocumentHtml(model, { autoPrint: true });
        let win = null;
        try { win = window.open('', '_blank', 'width=1024,height=900'); } catch (_) { win = null; }
        if (win && win.document) {
            win.document.open();
            win.document.write(docHtml);
            win.document.close();
            return true;
        }
        // Popup blocked fallback: hidden print iframe
        const old = document.getElementById('zyb-print-iframe');
        if (old) old.remove();
        const iframe = document.createElement('iframe');
        iframe.id = 'zyb-print-iframe';
        iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
        document.body.appendChild(iframe);
        const doc = iframe.contentWindow && iframe.contentWindow.document;
        if (doc) {
            doc.open();
            doc.write(docHtml);
            doc.close();
            return true;
        }
        toast('เบราว์เซอร์บล็อกหน้าต่างพิมพ์ กรุณาอนุญาตป๊อปอัปแล้วลองอีกครั้ง');
        return false;
    }

    function buildPersistPayload(publish) {
        const model = currentModel();
        const overrides = {};
        state.entries.forEach(e => {
            overrides[e.userId] = {
                included: !!e.included,
                customName: e.customName || '',
                customQuote: e.customQuote || '',
                badges: Array.isArray(e.badges) ? e.badges.slice(0, 4) : []
            };
        });
        const cleanEntries = state.entries.map(e => ({
            userId: e.userId,
            nickName: e.nickName,
            displayName: e.displayName,
            primaryName: e.primaryName,
            subNickname: e.subNickname,
            initials: e.initials,
            pictureUrl: e.pictureUrl,
            group: e.group,
            institute: e.institute,
            periodLabel: e.periodLabel,
            isIgnored: !!e.isIgnored,
            included: !!e.included,
            customName: e.customName,
            customQuote: e.customQuote,
            badges: e.badges
        }));
        const payload = {
            kind: 'yearbook',
            year: state.year,
            group: 'YEARBOOK',
            month: state.year + '-YB',
            headline: state.headline.trim() || defaultHeadline(state.year),
            subtitle: state.subtitle.trim(),
            theme: THEMES[state.theme] ? state.theme : 'nika',
            showStats: Object.assign({}, state.showStats),
            readerScope: state.readerScope,
            memberOverrides: overrides,
            entries: cleanEntries,
            stats: model.stats,
            published: !!publish,
            updatedAt: serverNow(),
            updatedBy: adminEmail()
        };
        if (publish) {
            payload.readers = resolveReaders(getUsers(), state.entries, state.readerScope);
            payload.publishedAt = serverNow();
        }
        return payload;
    }

    async function saveYearbook(publish) {
        const stats = computeYearbookStats(state.entries, state.monthlyZineCount);
        if (publish) {
            if (!stats.includedCount) {
                toast('กรุณาเลือกสมาชิกอย่างน้อย 1 คนก่อน Publish');
                return;
            }
            if (!confirm('▶ Publish ทำเนียบรุ่น ' + state.year + ' (' + stats.includedCount + ' สมาชิก)?\nข้อมูลการ์ดทำเนียบและสิทธิ์ผู้อ่านจะถูกแช่แข็งในฉบับนี้')) return;
        }
        try {
            const payload = buildPersistPayload(publish);
            const ref = db.collection('zine_issues').doc(state.docId);
            await ref.set(payload, { merge: true });
            state.published = !!publish;
            if (publish) state.readers = payload.readers || [];
            toast(publish ? '▶ Publish ทำเนียบรุ่นแล้ว — แช่แข็งข้อมูล' : '💾 บันทึกร่างทำเนียบรุ่นแล้ว');
            paintBuilder();
        } catch (e) {
            toast('บันทึกไม่สำเร็จ: ' + (e && e.message));
        }
    }

    async function unpublishYearbook() {
        if (!confirm('⏸ Unpublish ทำเนียบรุ่น ' + state.year + '? สมาชิกจะมองไม่เห็นจนกว่าจะ Publish ใหม่')) return;
        try {
            await db.collection('zine_issues').doc(state.docId).set({
                published: false,
                updatedAt: serverNow(),
                updatedBy: adminEmail()
            }, { merge: true });
            state.published = false;
            toast('⏸ Unpublish ทำเนียบรุ่นแล้ว');
            paintBuilder();
        } catch (e) {
            toast('ไม่สำเร็จ: ' + (e && e.message));
        }
    }

    async function refreshYearbookReaders() {
        try {
            const r = resolveReaders(getUsers(), state.entries, state.readerScope);
            await db.collection('zine_issues').doc(state.docId).set({
                readers: r,
                updatedAt: serverNow(),
                updatedBy: adminEmail()
            }, { merge: true });
            state.readers = r;
            toast('🔄 อัปเดตสิทธิ์ผู้อ่าน ' + r.length + ' คนแล้ว');
            paintBuilder();
        } catch (e) {
            toast('ไม่สำเร็จ: ' + (e && e.message));
        }
    }

    function paintBuilder() {
        const box = state.mount;
        if (!box) return;
        const stats = computeYearbookStats(state.entries, state.monthlyZineCount);
        const allGroups = orderGroups(state.entries.map(e => e.group));
        const rows = filteredEntries();
        const pub = state.published;
        const years = availableYears();
        const beYear = state.year + 543;
        const readerCountPreview = resolveReaders(getUsers(), state.entries, state.readerScope).length;

        box.innerHTML =
            '<div class="zn-shell zyb-shell">' +
                // ── Top Subheader (matches Monthly Zine + mode switch) ──
                '<div class="zn-head">' +
                    '<div class="zyb-head-left">' +
                        '<b style="font-size:1.1em;">📰 Intern Zine</b>' +
                        '<div class="zn-mode-switch" role="tablist" aria-label="โหมด Intern Zine">' +
                            '<button type="button" class="zn-mode-btn" data-zyb-mode="monthly" role="tab" aria-selected="false">ฉบับรายเดือน</button>' +
                            '<button type="button" class="zn-mode-btn active" data-zyb-mode="yearbook" role="tab" aria-selected="true">🎓 ทำเนียบรุ่น (รายปี)</button>' +
                        '</div>' +
                        '<div class="zyb-group-strip">' +
                            '<button type="button" class="zyb-gchip' + (state.groupFilter === 'ALL' ? ' active' : '') + '" data-zyb-grp="ALL">ทั้งหมด (' + stats.totalYearUsers + ')</button>' +
                            allGroups.map(g => {
                                const cnt = state.entries.filter(e => e.group === g).length;
                                return '<button type="button" class="zyb-gchip' + (state.groupFilter === g ? ' active' : '') + '" data-zyb-grp="' + esc(g) + '">' + esc(g) + ' (' + cnt + ')</button>';
                            }).join('') +
                        '</div>' +
                    '</div>' +
                    '<div class="zyb-head-right">' +
                        '<select id="zyb-year-select" class="zyb-year-select" aria-label="เลือกปีทำเนียบรุ่น">' +
                            years.map(y => '<option value="' + y + '"' + (y === state.year ? ' selected' : '') + '>📅 ปี ' + y + ' (พ.ศ. ' + (y + 543) + ')</option>').join('') +
                        '</select>' +
                    '</div>' +
                '</div>' +

                // ── 2-column Builder Grid (1 col on mobile, 2 col >=1100px) ──
                '<div class="zn-grid">' +
                    // ── LEFT PANEL: Roster Management ──
                    '<div class="zn-card zyb-roster-card">' +
                        '<div class="zyb-panel-head">' +
                            '<div class="zyb-panel-title">' +
                                '<span>👥 รายชื่อสมาชิกปี ' + state.year + '</span>' +
                                '<span class="zyb-pill zyb-pill-muted">' + stats.totalYearUsers + ' บัญชีจากระบบ</span>' +
                            '</div>' +
                            '<button type="button" class="zyb-btn zyb-btn-soft zyb-btn-sm" id="zyb-refresh-roster">🔄 ดึงรายชื่อปี ' + state.year + '</button>' +
                        '</div>' +

                        '<div class="zyb-roster-tools">' +
                            '<div class="zyb-tool-group">' +
                                '<button type="button" class="zyb-btn zyb-btn-soft zyb-btn-sm" id="zyb-select-filtered"' + (pub ? ' disabled' : '') + '>✓ ติ๊กที่กรอง (' + rows.length + ')</button>' +
                                '<button type="button" class="zyb-btn zyb-btn-sm" id="zyb-clear-filtered"' + (pub ? ' disabled' : '') + '>ปิดที่กรอง</button>' +
                            '</div>' +
                            '<input type="search" id="zyb-search" class="zyb-search" value="' + esc(state.search) + '" placeholder="🔍 ค้นหาชื่อที่แสดง, ชื่อเล่น, สถาบัน...">' +
                        '</div>' +

                        '<div class="zyb-summary-bar">' +
                            '<div class="zyb-tool-group">' +
                                '<span class="zyb-pill zyb-pill-green">● Active ' + stats.activeCount + '</span>' +
                                '<span class="zyb-pill zyb-pill-amber">🎓 จบผลัด ' + stats.finishedCount + '</span>' +
                            '</div>' +
                            '<span class="zyb-selected-text">เลือกแสดงในเล่ม: ' + stats.includedCount + ' / ' + stats.totalYearUsers + ' คน</span>' +
                        '</div>' +

                        '<div class="zyb-roster-list" id="zyb-roster-list">' +
                            (rows.length ? rows.map(renderRosterRow).join('') : '<div style="text-align:center;color:#94a3b8;padding:28px 12px;">ไม่พบสมาชิกปี ' + state.year + ' ตามเงื่อนไขที่เลือก</div>') +
                        '</div>' +

                        '<div class="zyb-privacy-foot">' +
                            '🔒 <b>ความเป็นส่วนตัว:</b> เปิดสวิตช์เฉพาะคนที่ยินยอมให้ลงทำเนียบแล้ว (รวมไฟล์ PDF ที่ส่งต่อได้) · การ์ดทำเนียบแสดงเฉพาะรูป LINE, ชื่อที่แสดง (ไม่ใช้ชื่อจริง), ชื่อเล่น, กลุ่ม/สถาบัน/ช่วงเดือนที่ฝึก และคำโปรย — ไม่แสดงเบอร์โทร อีเมล วันเกิด ที่อยู่ หรือเลขใบอนุญาต' +
                        '</div>' +
                    '</div>' +

                    // ── RIGHT PANEL: Cover Settings & Export ──
                    '<div class="zn-card zyb-settings-card">' +
                        '<div class="zyb-panel-head">' +
                            '<div class="zyb-panel-title">' +
                                '<span>🎓 ฉบับทำเนียบรุ่น ' + state.year + ' (พ.ศ. ' + beYear + ')</span>' +
                                (pub ? '<span class="zyb-pill zyb-pill-green">▶ PUBLISHED · แช่แข็ง</span>' : '<span class="zyb-pill zyb-pill-muted">ร่าง</span>') +
                            '</div>' +
                        '</div>' +

                        '<div class="zyb-field">' +
                            '<label class="zyb-field-label" for="zyb-headline">พาดหัวปกทำเนียบรุ่น</label>' +
                            '<input id="zyb-headline" class="zyb-input" type="text" maxlength="90" value="' + esc(state.headline) + '"' + (pub ? ' disabled' : '') + '>' +
                        '</div>' +

                        '<div class="zyb-field">' +
                            '<label class="zyb-field-label" for="zyb-subtitle">คำนำ / คำโปรยรุ่น (1–2 บรรทัด)</label>' +
                            '<textarea id="zyb-subtitle" class="zyb-textarea" maxlength="260"' + (pub ? ' disabled' : '') + '>' + esc(state.subtitle) + '</textarea>' +
                        '</div>' +

                        '<div class="zyb-field">' +
                            '<span class="zyb-field-label">โทนสีหน้าปก</span>' +
                            '<div class="zyb-theme-grid">' +
                                Object.keys(THEMES).map(tk => {
                                    const th = THEMES[tk];
                                    return '<button type="button" class="zyb-theme-opt' + (state.theme === tk ? ' active' : '') + '" data-zyb-theme="' + tk + '"' + (pub ? ' disabled' : '') + '>' +
                                        '<span class="zyb-dot" style="background:' + th.dot + ';"></span>' + esc(th.label) +
                                    '</button>';
                                }).join('') +
                            '</div>' +
                        '</div>' +

                        '<div class="zyb-stats-box">' +
                            '<div style="font-weight:800;font-size:0.84em;color:#334155;">📊 ตัวเลขภาพรวมหน้าปิดเล่ม (คำนวณอัตโนมัติ)</div>' +
                            '<div class="zyb-stats-checks">' +
                                '<label class="zyb-check-item"><input type="checkbox" data-zyb-stat="members"' + (state.showStats.members ? ' checked' : '') + (pub ? ' disabled' : '') + '> สมาชิกในเล่ม (' + stats.includedCount + ' คน)</label>' +
                                '<label class="zyb-check-item"><input type="checkbox" data-zyb-stat="groups"' + (state.showStats.groups ? ' checked' : '') + (pub ? ' disabled' : '') + '> แยกตาม ' + stats.groupCount + ' กลุ่ม</label>' +
                                '<label class="zyb-check-item"><input type="checkbox" data-zyb-stat="institutes"' + (state.showStats.institutes ? ' checked' : '') + (pub ? ' disabled' : '') + '> สถาบัน (' + stats.instituteCount + ' แห่ง)</label>' +
                                '<label class="zyb-check-item"><input type="checkbox" data-zyb-stat="zines"' + (state.showStats.zines ? ' checked' : '') + (pub ? ' disabled' : '') + '> Zine รายเดือน (' + stats.monthlyZineCount + ' ฉบับ)</label>' +
                            '</div>' +
                        '</div>' +

                        '<div class="zyb-field">' +
                            '<span class="zyb-field-label">🔐 สิทธิ์ผู้เข้าอ่าน (Readers — แช่แข็งเมื่อ Publish)</span>' +
                            '<div class="zyb-scope-grid">' +
                                '<button type="button" class="zyb-scope-opt' + (state.readerScope === 'year_all' ? ' active' : '') + '" data-zyb-scope="year_all"' + (pub ? ' disabled' : '') + '>สมาชิกปี ' + state.year + ' ทั้งหมด (' + stats.totalYearUsers + ')</button>' +
                                '<button type="button" class="zyb-scope-opt' + (state.readerScope === 'included_only' ? ' active' : '') + '" data-zyb-scope="included_only"' + (pub ? ' disabled' : '') + '>เฉพาะผู้ที่อยู่ในเล่ม (' + stats.includedCount + ')</button>' +
                                '<button type="button" class="zyb-scope-opt' + (state.readerScope === 'all_users' ? ' active' : '') + '" data-zyb-scope="all_users"' + (pub ? ' disabled' : '') + '>ทุกคนในระบบ</button>' +
                            '</div>' +
                        '</div>' +

                        '<div class="zyb-book-strip">' +
                            '<div>' +
                                '<div class="zyb-book-title">★ ' + esc(state.headline || defaultHeadline(state.year)) + '</div>' +
                                '<div class="zyb-book-meta">' + stats.groupCount + ' บท · สิทธิ์อ่าน ' + readerCountPreview + ' คน · พร้อมพิมพ์ A4</div>' +
                            '</div>' +
                            '<div class="zyb-tool-group">' +
                                '<span class="zyb-pill zyb-pill-purple">' + stats.includedCount + ' การ์ด</span>' +
                                '<span class="zyb-pill zyb-pill-blue">~' + stats.estimatedPages + ' หน้า A4</span>' +
                            '</div>' +
                        '</div>' +

                        '<div class="zyb-actions">' +
                            '<button type="button" class="zyb-btn" id="zyb-btn-preview">👁️ Preview ทำเนียบรุ่น</button>' +
                            '<button type="button" class="zyb-btn zyb-btn-pdf" id="zyb-btn-pdf">📄 Export PDF (A4)</button>' +
                            (pub
                                ? '<button type="button" class="zyb-btn zyb-btn-danger" id="zyb-btn-unpub">⏸ Unpublish</button>' +
                                  '<button type="button" class="zyb-btn zyb-btn-soft" id="zyb-btn-readers">🔄 อัปเดตผู้อ่าน (' + state.readers.length + ')</button>'
                                : '<button type="button" class="zyb-btn zyb-btn-soft" id="zyb-btn-draft">💾 บันทึกร่าง</button>' +
                                  '<button type="button" class="zyb-btn zyb-btn-primary" id="zyb-btn-publish">▶ Publish ทำเนียบรุ่น</button>') +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</div>';

        bindBuilderEvents(box);
    }

    function renderRosterRow(m) {
        const gm = groupMeta(m.group);
        const editing = state.editingId === m.userId;
        const pub = state.published;
        const pic = safeImageUrl(m.pictureUrl);
        const subParts = [m.institute, m.periodLabel, m.customQuote ? '💬 มีคำโปรยแล้ว' : ''].filter(Boolean);

        const avatarHtml = pic
            ? '<div class="zyb-avatar" style="background:' + gm.bg + ';color:' + gm.ink + ';">' +
                  '<img src="' + esc(pic) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' +
                  '<span class="zyb-avatar-fallback" style="display:none;">' + esc(m.initials) + '</span>' +
              '</div>'
            : '<div class="zyb-avatar" style="background:' + gm.bg + ';color:' + gm.ink + ';">' +
                  '<span class="zyb-avatar-fallback">' + esc(m.initials) + '</span>' +
              '</div>';

        const editBox = editing
            ? '<div class="zyb-edit-box" data-zyb-edit-for="' + esc(m.userId) + '">' +
                  '<div class="zyb-edit-grid">' +
                      '<div><label class="zyb-field-label">ชื่อแสดงผลบนการ์ด (เว้นว่าง = ใช้ชื่อในระบบ)</label>' +
                          '<input type="text" class="zyb-input zyb-ed-name" maxlength="80" value="' + esc(m.customName) + '" placeholder="' + esc(m.displayName) + '"></div>' +
                      '<div><label class="zyb-field-label">ป้ายแท็กสั้น ๆ (คั่นด้วย , สูงสุด 4 ป้าย)</label>' +
                          '<input type="text" class="zyb-input zyb-ed-badges" maxlength="120" value="' + esc((m.badges || []).join(', ')) + '" placeholder="เช่น ส่งเรื่อง 2 ฉบับ, MVP รอบฝึก"></div>' +
                  '</div>' +
                  '<div><label class="zyb-field-label">คำโปรย / ความทรงจำสั้น ๆ บนการ์ด (ไม่บังคับ)</label>' +
                      '<textarea class="zyb-textarea zyb-ed-quote" maxlength="220" placeholder="ข้อความสั้น ๆ ที่อยากบันทึกในทำเนียบรุ่น...">' + esc(m.customQuote) + '</textarea></div>' +
                  '<div class="zyb-tool-group">' +
                      '<button type="button" class="zyb-btn zyb-btn-primary zyb-btn-sm" data-zyb-save-ed="' + esc(m.userId) + '">💾 บันทึกการ์ดนี้</button>' +
                      '<button type="button" class="zyb-btn zyb-btn-sm" data-zyb-cancel-ed="1">ยกเลิก</button>' +
                  '</div>' +
              '</div>'
            : '';

        return '<div class="zyb-row-wrap' + (m.included ? '' : ' is-off') + (editing ? ' is-editing' : '') + '" data-zyb-uid="' + esc(m.userId) + '">' +
            '<div class="zyb-row">' +
                '<label class="zyb-switch" title="เปิด/ปิดการแสดงในทำเนียบรุ่น">' +
                    '<input type="checkbox" class="zyb-inc-cb" data-zyb-inc="' + esc(m.userId) + '"' + (m.included ? ' checked' : '') + (pub ? ' disabled' : '') + '>' +
                    '<span class="zyb-switch-track"></span>' +
                '</label>' +
                avatarHtml +
                '<div class="zyb-person">' +
                    '<div class="zyb-name">' + esc(m.primaryName) + (m.subNickname ? '<span class="zyb-nick">(' + esc(m.subNickname) + ')</span>' : '') + '</div>' +
                    '<div class="zyb-sub">' + esc(subParts.join(' · ') || 'ไม่มีข้อมูลสถาบัน/ช่วงฝึก') + '</div>' +
                '</div>' +
                '<div class="zyb-row-meta-cell">' +
                    '<span class="zyb-grp zyb-grp-' + gm.cls + '">' + esc(gm.label) + '</span>' +
                '</div>' +
                '<div>' +
                    (m.isIgnored
                        ? '<span class="zyb-pill zyb-pill-amber">จบผลัด</span>'
                        : '<span class="zyb-pill zyb-pill-green">Active</span>') +
                '</div>' +
                '<div>' +
                    '<button type="button" class="zyb-btn zyb-btn-sm" data-zyb-edit="' + esc(m.userId) + '"' + (pub ? ' disabled' : '') + '>' + (editing ? 'ปิด' : '✏️ แก้') + '</button>' +
                '</div>' +
            '</div>' +
            editBox +
        '</div>';
    }

    function bindBuilderEvents(box) {
        // Avatar error fallback (zero inline onerror)
        box.querySelectorAll('.zyb-avatar img').forEach(img => {
            const onErr = () => {
                img.style.display = 'none';
                const fb = img.nextElementSibling;
                if (fb) fb.style.display = 'grid';
            };
            img.addEventListener('error', onErr);
            if (img.complete && !img.naturalWidth) onErr();
        });

        // Mode switch
        box.querySelectorAll('[data-zyb-mode]').forEach(btn => {
            btn.addEventListener('click', () => {
                const m = btn.getAttribute('data-zyb-mode');
                if (state.ctx && typeof state.ctx.onModeChange === 'function') state.ctx.onModeChange(m);
            });
        });

        // Group filter chips
        box.querySelectorAll('[data-zyb-grp]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.groupFilter = btn.getAttribute('data-zyb-grp') || 'ALL';
                paintBuilder();
            });
        });

        // Year select
        const ySel = box.querySelector('#zyb-year-select');
        if (ySel) {
            ySel.addEventListener('change', () => {
                const ny = Number(ySel.value);
                if (state.ctx && typeof state.ctx.onYearChange === 'function') state.ctx.onYearChange(ny);
                else render(state.mount, Object.assign({}, state.ctx, { year: ny }));
            });
        }

        // Refresh roster
        const refBtn = box.querySelector('#zyb-refresh-roster');
        if (refBtn) {
            refBtn.addEventListener('click', () => {
                const prevMap = {};
                state.entries.forEach(e => {
                    prevMap[e.userId] = { included: e.included, customName: e.customName, customQuote: e.customQuote, badges: e.badges };
                });
                state.entries = buildRoster(getUsers(), state.year, { memberOverrides: prevMap });
                toast('🔄 อัปเดตรายชื่อปี ' + state.year + ' แล้ว (' + state.entries.length + ' คน)');
                paintBuilder();
            });
        }

        // Search input (preserve focus + caret)
        const sInp = box.querySelector('#zyb-search');
        if (sInp) {
            sInp.addEventListener('input', () => {
                state.search = sInp.value;
                const pos = sInp.selectionStart;
                paintBuilder();
                const nextInp = box.querySelector('#zyb-search');
                if (nextInp) {
                    nextInp.focus();
                    try { nextInp.setSelectionRange(pos, pos); } catch (_) {}
                }
            });
        }

        // Bulk toggles
        const selBtn = box.querySelector('#zyb-select-filtered');
        if (selBtn) selBtn.addEventListener('click', () => {
            filteredEntries().forEach(e => { e.included = true; });
            paintBuilder();
        });
        const clrBtn = box.querySelector('#zyb-clear-filtered');
        if (clrBtn) clrBtn.addEventListener('click', () => {
            filteredEntries().forEach(e => { e.included = false; });
            paintBuilder();
        });

        // Individual include toggle
        box.querySelectorAll('[data-zyb-inc]').forEach(cb => {
            cb.addEventListener('change', () => {
                const id = cb.getAttribute('data-zyb-inc');
                const target = state.entries.find(e => e.userId === id);
                if (target) target.included = cb.checked;
                paintBuilder();
            });
        });

        // Edit member inline toggle
        box.querySelectorAll('[data-zyb-edit]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-zyb-edit');
                state.editingId = state.editingId === id ? null : id;
                paintBuilder();
            });
        });
        box.querySelectorAll('[data-zyb-cancel-ed]').forEach(btn => {
            btn.addEventListener('click', () => { state.editingId = null; paintBuilder(); });
        });
        box.querySelectorAll('[data-zyb-save-ed]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-zyb-save-ed');
                const panel = box.querySelector('[data-zyb-edit-for="' + CSS.escape(id) + '"]');
                const target = state.entries.find(e => e.userId === id);
                if (panel && target) {
                    const nm = (panel.querySelector('.zyb-ed-name') || {}).value || '';
                    const qt = (panel.querySelector('.zyb-ed-quote') || {}).value || '';
                    const bg = (panel.querySelector('.zyb-ed-badges') || {}).value || '';
                    target.customName = nm.trim();
                    target.customQuote = qt.trim().slice(0, 220);
                    target.badges = bg.split(',').map(x => x.trim()).filter(Boolean).slice(0, 4);
                    const resolved = resolveMemberName(target, { customName: target.customName });
                    target.primaryName = resolved.primary;
                    target.subNickname = resolved.nickname;
                    target.initials = resolved.initials;
                }
                state.editingId = null;
                paintBuilder();
            });
        });

        // Right panel form bindings
        const hInp = box.querySelector('#zyb-headline');
        if (hInp) hInp.addEventListener('input', () => {
            state.headline = hInp.value;
            const titleStrip = box.querySelector('.zyb-book-title');
            if (titleStrip) titleStrip.textContent = '★ ' + (state.headline.trim() || defaultHeadline(state.year));
        });
        const subInp = box.querySelector('#zyb-subtitle');
        if (subInp) subInp.addEventListener('input', () => { state.subtitle = subInp.value; });

        box.querySelectorAll('[data-zyb-theme]').forEach(btn => {
            btn.addEventListener('click', () => {
                const tk = btn.getAttribute('data-zyb-theme');
                if (THEMES[tk]) { state.theme = tk; paintBuilder(); }
            });
        });

        box.querySelectorAll('[data-zyb-stat]').forEach(cb => {
            cb.addEventListener('change', () => {
                const k = cb.getAttribute('data-zyb-stat');
                state.showStats[k] = cb.checked;
            });
        });

        box.querySelectorAll('[data-zyb-scope]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.readerScope = btn.getAttribute('data-zyb-scope') || 'included_only';
                paintBuilder();
            });
        });

        // Action buttons
        const pvBtn = box.querySelector('#zyb-btn-preview');
        if (pvBtn) pvBtn.addEventListener('click', openPreviewModal);
        const pdfBtn = box.querySelector('#zyb-btn-pdf');
        if (pdfBtn) pdfBtn.addEventListener('click', () => exportYearbookPdf());
        const drBtn = box.querySelector('#zyb-btn-draft');
        if (drBtn) drBtn.addEventListener('click', () => saveYearbook(false));
        const pbBtn = box.querySelector('#zyb-btn-publish');
        if (pbBtn) pbBtn.addEventListener('click', () => saveYearbook(true));
        const unBtn = box.querySelector('#zyb-btn-unpub');
        if (unBtn) unBtn.addEventListener('click', unpublishYearbook);
        const rdBtn = box.querySelector('#zyb-btn-readers');
        if (rdBtn) rdBtn.addEventListener('click', refreshYearbookReaders);
    }

    async function render(mountEl, ctx) {
        if (!mountEl) return;
        state.mount = mountEl;
        state.ctx = ctx || {};
        const targetYear = Number((ctx && ctx.year) || state.year || 2026);
        mountEl.innerHTML = '<div style="text-align:center;color:#64748b;padding:40px;">🎓 กำลังโหลดทำเนียบรุ่น ' + esc(targetYear) + '…</div>';
        try {
            await loadYearbookData(targetYear);
        } catch (e) {
            mountEl.innerHTML = '<div style="max-width:720px;margin:0 auto;background:#fff7ed;border:1px solid #fed7aa;border-radius:16px;padding:18px;color:#9a3412;font-weight:700;"><span class="lang-no-toggle">เปิดทำเนียบรุ่นไม่ได้ กรุณาตรวจสิทธิ์ของบัญชีและการเชื่อมต่อ แล้วลองอีกครั้ง</span><div style="font-weight:400;font-size:0.85em;margin-top:6px;user-select:text;">' + esc(e && e.message) + '</div></div>';
            return;
        }
        paintBuilder();
    }

    window.NikaZineYearbook = {
        THEMES: THEMES,
        GROUP_ORDER: GROUP_ORDER,
        toYearBkk: toYearBkk,
        userMatchesYear: userMatchesYear,
        normalizeGroup: normalizeGroup,
        orderGroups: orderGroups,
        resolveMemberName: resolveMemberName,
        formatPeriodLabel: formatPeriodLabel,
        sanitizeUserForYearbook: sanitizeUserForYearbook,
        buildRoster: buildRoster,
        computeYearbookStats: computeYearbookStats,
        resolveReaders: resolveReaders,
        buildYearbookDocumentHtml: buildYearbookDocumentHtml,
        getCurrentModel: currentModel,
        openPreviewModal: openPreviewModal,
        exportYearbookPdf: exportYearbookPdf,
        render: render
    };
})();
