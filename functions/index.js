
const admin = require("firebase-admin");
const { registry: aiModelRegistry, imagePart, runModernAI, extractJson } = require("./modern-ai");
const piiMask = require("./pii-mask");   // 🔒 PDPA: names → placeholders before ✨ AI (docs/features/pdpa-mask.md)
admin.initializeApp();

// Import migration function (wrapped in try-catch to prevent timeout)
let migrateLegacyData;
try {
  migrateLegacyData = require("./migrate-legacy-data").migrateLegacyData;
  exports.migrateLegacyData = migrateLegacyData;
} catch (err) {
  console.error('Failed to load migration function:', err.message);
}

// === V92.13: All functions migrated v1 → v2 syntax ===
// All v1-syntax functions (functionsV1.https.*) were already deployed as GCF Gen 2 in
// cloud (auto-promoted by an earlier firebase-tools version). Current firebase-tools 15.x
// classifies v1 syntax as Gen 1 from local source and refuses to "downgrade" the cloud
// functions, failing every redeploy with "Cannot set CPU on the functions … because they
// are GCF gen 1". Migrating to v2 syntax aligns local spec with cloud (gcfv2).
// See memory `feedback_firebase_functions_v1_v2_gen_mismatch.md`.
const { onRequest, onCall, HttpsError } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");

// ============================================================
// Phase 3.3 (intern V94.59 + this functions deploy): per-recipient
// LINE message language. Intern app writes users/{lineUserId}.preferredLanguage
// on load + on KR/TH toggle. Read here to switch Flex Message strings
// between EN / TH / KR. Defaults 'en' when field missing or invalid.
// Used by notifyOnReviewMessage + notifyOnAdminEdit (both user-facing).
// notifyAdminOnNewCase stays EN-only (admin-bound — message goes to
// the admin LINE account, not a user).
// ============================================================
const LINE_LANGS = ['en', 'th', 'kr'];

async function resolvePreferredLanguage(lineUserId) {
    if (!lineUserId) return 'en';
    try {
        const doc = await admin.firestore().collection('users').doc(lineUserId).get();
        if (!doc.exists) return 'en';
        const lang = (doc.data() || {}).preferredLanguage;
        return LINE_LANGS.includes(lang) ? lang : 'en';
    } catch (err) {
        console.warn(`[i18n] resolvePreferredLanguage failed for ${lineUserId}:`, err.message);
        return 'en';
    }
}

// γ.4b.5 — per-user opt-out for admin → student LINE pushes. Intern flips
// users/{lineUserId}.lineNotifyOptOut from the Settings modal in index.html.
// Returns true only when the field is explicitly true so missing/legacy docs
// (16+ existing users without the field) continue to receive notifications.
// Lookup failures are treated as opted-in to avoid silently dropping pushes
// on a permissions glitch.
async function isLineNotifyOptedOut(lineUserId) {
    if (!lineUserId) return false;
    try {
        const doc = await admin.firestore().collection('users').doc(lineUserId).get();
        return !!(doc.exists && doc.data() && doc.data().lineNotifyOptOut === true);
    } catch (err) {
        console.warn(`[line-notify] opt-out lookup failed for ${lineUserId}:`, err.message);
        return false;
    }
}

const LINE_I18N = {
    reviewReply: {
        title:     { en: '💬 Admin Review Reply', th: '💬 แอดมินตอบรีวิว',  kr: '💬 관리자 리뷰 답변' },
        altPrefix: { en: 'Admin replied: ',       th: 'แอดมินตอบ: ',         kr: '관리자 답변: ' },
        button:    { en: 'Open in LIFF →',        th: 'เปิดใน LIFF →',       kr: 'LIFF에서 열기 →' },
        featured:  { en: 'Featured',              th: 'แนะนำ',               kr: '추천' },
        escalated: { en: 'Escalated',             th: 'ส่งต่อ',              kr: '에스컬레이션' },
        revision:  { en: 'Revision',              th: 'แก้ไข',               kr: '수정 요청' },
        pts:       { en: 'pts',                   th: 'คะแนน',               kr: '점' },
        noContent: { en: '(no content)',          th: '(ไม่มีเนื้อหา)',     kr: '(내용 없음)' },
        tgOpen:    { en: 'Open the app to read it.', th: 'เปิดแอปเพื่ออ่านข้อความ', kr: '앱에서 확인하세요.' }   // 🔔 Telegram line (no review text there)
    },
    // V93.80 — Quiz Insight reminder push (closes pending items #3 + #5).
    // Used by notifyQuizReminder. Body text passes through verbatim from
    // the admin's edited message — only chrome is i18n'd.
    quizReminder: {
        title:            { en: '🎯 Quiz reminder from admin', th: '🎯 แอดมินส่งโจทย์มาให้ฝึก', kr: '🎯 관리자가 보낸 퀴즈 알림' },
        altPrefix:        { en: 'Admin reminder: ',            th: 'แอดมินเตือน: ',              kr: '관리자 알림: ' },
        button:           { en: 'Open quiz in LIFF →',         th: 'เปิดในแอป →',                kr: 'LIFF에서 열기 →' },
        subtitleFallback: { en: 'Practice suggestion',         th: 'คำแนะนำสำหรับฝึก',           kr: '연습 추천' }
    },
    // The intern's own score, pushed 1-on-1 the moment they submit. Nothing here
    // names or ranks anyone else: the same privacy split the digest keeps (scores
    // are admin-only in the group copy) is what makes this channel the right place
    // for a score in the first place.
    quizScore: {
        title:     { en: '🎯 Your score',      th: '🎯 คะแนนของคุณ',        kr: '🎯 내 점수' },
        altPrefix: { en: 'Your score: ',       th: 'คะแนนของคุณ: ',         kr: '내 점수: ' },
        // ?tab=history opens Work > History, whose unified timeline carries quiz
        // attempts since V95.16 — it lists the attempt and its score, it is NOT a
        // per-question answer review, so the label must not promise one.
        //
        // One word, unlike adminEdit.btnHistory which lands on the same view: this
        // button shares a line with the title instead of owning a footer, so it has
        // roughly half the width to fit into.
        button:    { en: 'History →',          th: 'ประวัติ →',             kr: '기록 →' },
        materials: { en: '📎 Related materials', th: '📎 เอกสารประกอบ',       kr: '📎 관련 자료' }
    },
    adminEdit: {
        headerDelete:  { en: '🗑️ Admin Deleted Your Note',  th: '🗑️ แอดมินลบโน้ตของคุณ',   kr: '🗑️ 관리자가 노트를 삭제했습니다' },
        headerRestore: { en: '↩️ Admin Restored Your Note', th: '↩️ แอดมินกู้คืนโน้ต',      kr: '↩️ 관리자가 노트를 복원했습니다' },
        headerRevert:  { en: '↩️ Admin Reverted Your Note', th: '↩️ แอดมินย้อนกลับโน้ต',    kr: '↩️ 관리자가 노트를 되돌렸습니다' },
        headerEdit:    { en: '✏️ Admin Edited Your Note',   th: '✏️ แอดมินแก้ไขโน้ต',        kr: '✏️ 관리자가 노트를 수정했습니다' },
        deleteBody:    { en: 'Hidden from your view. The admin can restore it from Trash.', th: 'ซ่อนจากมุมมองของคุณ แอดมินสามารถกู้คืนได้จากถังขยะ', kr: '내 보기에서 숨김. 관리자가 휴지통에서 복원할 수 있음.' },
        restoreBody:   { en: 'Now visible in your view again.',                              th: 'กลับมาแสดงในมุมมองของคุณแล้ว',                        kr: '이제 다시 보입니다.' },
        noReason:      { en: '(no reason)',           th: '(ไม่มีเหตุผล)',          kr: '(사유 없음)' },
        fieldTitle:    { en: 'title',                 th: 'หัวข้อ',                kr: '제목' },
        fieldDate:     { en: 'date',                  th: 'วันที่',                 kr: '날짜' },
        fieldNextRev:  { en: 'next review',           th: 'รอบทบทวนถัดไป',          kr: '다음 복습일' },
        fieldTags:     { en: 'tags',                  th: 'แท็ก',                   kr: '태그' },
        fieldContent:  { en: 'content',               th: 'เนื้อหา',                kr: '내용' },
        btnHistory:    { en: 'View History →',        th: 'ดูประวัติ →',           kr: '기록 보기 →' },
        btnNote:       { en: 'View Note →',           th: 'ดูโน้ต →',               kr: '노트 보기 →' },
        btnEdit:       { en: 'View Edit →',           th: 'ดูการแก้ไข →',           kr: '수정 보기 →' }
    },
    // V93.20 / Phase B Trash series: weekly digest to admin about entries
    // approaching TTL purge. Per-doc strings used by notifyPurgeDigest below.
    purgeDigest: {
        title:  { en: '🗑️ Weekly Purge Digest',   th: '🗑️ สรุปการลบรายสัปดาห์',         kr: '🗑️ 주간 삭제 요약' },
        cta:    { en: 'Open Trash in admin to restore any you want to keep.',
                  th: 'เปิด Trash ในแอดมินเพื่อกู้คืนรายการที่ต้องการ',
                  kr: '관리자 Trash에서 보관할 항목을 복원하세요.' },
        button: { en: 'Open Admin →',             th: 'เปิดแอดมิน →',                kr: '관리자 열기 →' }
    }
};

function lineT(catKey, key, lang) {
    const cat = LINE_I18N[catKey];
    if (!cat) return '';
    const entry = cat[key];
    if (!entry) return '';
    return entry[lang] || entry.en || '';
}

// Phase 3.3: plural-aware "N field(s) changed" formatter — EN uses
// English pluralization; TH/KR have no plural marker so they format
// without an "s" toggle. Kept inline so the LINE_I18N constant stays
// pure string data.
function lineFmtChanged(lang, n, asAltSuffix) {
    if (lang === 'th') return asAltSuffix ? ` — แก้ไข ${n} ฟิลด์` : `แก้ไข ${n} ฟิลด์:`;
    if (lang === 'kr') return asAltSuffix ? ` — ${n}개 필드 변경` : `${n}개 필드 변경:`;
    const plural = n === 1 ? '' : 's';
    return asAltSuffix ? ` — ${n} field${plural} changed` : `${n} field${plural} changed:`;
}

// V93.20 — same plural-aware inline pattern for the purge digest.
function lineFmtPurgeIntro(lang, n) {
    if (lang === 'th') return `${n} โน้ตกำลังจะถูกลบถาวรใน 7 วันข้างหน้า:`;
    if (lang === 'kr') return `향후 7일 이내 영구 삭제 예정 노트 ${n}개:`;
    return `${n} note${n === 1 ? '' : 's'} scheduled for permanent deletion in the next 7 days:`;
}
function lineFmtMoreCount(lang, n) {
    if (lang === 'th') return `…และอีก ${n} รายการ`;
    if (lang === 'kr') return `…외 ${n}개 더`;
    return `…and ${n} more`;
}

// === Admin Security: Custom Claims Bootstrap (one-time) ===
exports.setAdminClaim = onCall(async (request) => {
    if (!request.auth || request.auth.token.email !== 'medlifeplus@gmail.com' || request.auth.token.email_verified !== true) {
        throw new HttpsError('permission-denied', 'Admin only');
    }
    await admin.auth().setCustomUserClaims(request.auth.uid, { admin: true });
    return { success: true };
});

// === Admin Security: Generate Preview Token for cross-user LIFF preview ===
exports.generatePreviewToken = onCall(async (request) => {
    requireAdminCallable(request);
    const token = await admin.auth().createCustomToken(request.auth.uid, {
        admin: true,
        previewMode: true
    });
    return { token };
});

// === Explore link logos: find a shop's logo from its page (og:image / touch icon) ===
// Admin-only. Returns the image as a data URL so the admin can PREVIEW it and approve; nothing is
// stored here — the admin page resizes it and uploads to Storage (link-logos/). The fetch of an
// admin-typed URL is SSRF-guarded in link-logo.js. Lazy require keeps cold start / discovery light.
// V102.244: the logo for a shop whose page has none — web search (cheap model + OpenRouter web plugin) finds its Facebook / Wongnai page, then the
// guarded fetcher above reads the picture. Admin-only; the admin confirms the picture before anything is stored. See functions/shop-logo-search.js.
exports.findShopLogo = onCall({ secrets: ['OPENROUTER_API_KEY'], timeoutSeconds: 120, memory: '512MiB' }, async (request) => {
    requireAdminCallable(request);
    const title = String((request.data && request.data.title) || '').trim();
    if (!title) throw new HttpsError('invalid-argument', 'title is required');
    const search = require('./shop-logo-search');
    try {
        const out = await search.findShopLogo(title, { apiKey: process.env.OPENROUTER_API_KEY, fetch: (u, o) => fetch(u, o), findLogo: require('./link-logo').findLinkLogo });
        recordAiUsage('openrouter', search.SEARCH_MODEL, out.tokens, true, 'shop_logo_search', {});
        return out;
    } catch (e) {
        console.warn('[findShopLogo]', title.slice(0, 60), e && e.message);
        throw new HttpsError('failed-precondition', (e && e.message) || 'Search failed');
    }
});

// V102.245: Jev suggests the category of Explore shops that have none (admin Categories button). One Choice question per shop (~$0.00002), the shop's own page title
// + description are added when readable; suggest-only - the admin ticks what to save. Honors the same kill switch as jevCompare (quiz_dup_scores/_config).
exports.jevClassifyShops = onCall({ secrets: ['OPENROUTER_API_KEY', 'JEV_AI_API_KEY'], timeoutSeconds: 120, memory: '512MiB' }, async (request) => {
    requireAdminCallable(request);
    const db = admin.firestore();
    const cfg = await db.collection('quiz_dup_scores').doc('_config').get();
    if (cfg.exists && cfg.data().enabled === false) return { enabled: false, results: [] };
    const jevMod = require('./jev');
    const provider = jevMod.providerOf(cfg.exists ? cfg.data().provider : null);   // V102.449: Jev AI's own API by default; quiz_dup_scores/_config.provider = 'openrouter' goes back
    const shops = request.data && request.data.shops;
    const sc = require('./shop-category');
    if (!Array.isArray(shops) || !shops.length || shops.length > sc.MAX_SHOPS) throw new HttpsError('invalid-argument', '1-' + sc.MAX_SHOPS + ' shops');
    const out = await sc.classifyShops(shops.map(x => ({ id: String((x && x.id) || ''), title: String((x && x.title) || ''), url: String((x && x.url) || '') })), {
        apiKey: jevApiKey(provider), fetch: (u, o) => fetch(u, o), provider, readIdentity: require('./link-logo').readPageIdentity,
    });
    recordAiUsage(provider, jevMod.JEV_MODEL, out.inputTokens, true, 'jev_shop_category', { inputTokens: out.inputTokens, outputTokens: 0 });
    return { enabled: true, results: out.results };
});

exports.fetchLinkLogo = onCall({ timeoutSeconds: 60, memory: '512MiB' }, async (request) => {
    requireAdminCallable(request);
    const url = String((request.data && request.data.url) || '').trim();
    if (!url) throw new HttpsError('invalid-argument', 'url is required');
    try {
        return await require('./link-logo').findLinkLogo(url);
    } catch (e) {
        console.warn('[fetchLinkLogo]', url.slice(0, 120), e && e.message);
        throw new HttpsError('failed-precondition', (e && e.message) || 'Could not read that page');
    }
});

// === V97.10: intern leaderboard projection ===
// The intern page used to run `db.collection("users").orderBy("score","desc")`
// straight from the client. Since the `users` read rule was scoped to your own
// doc (c713c77, 2026-04-23) that query has been permission-denied for every
// non-admin — Firestore rules are not filters, so a collection query is refused
// unless the rule provably holds for every matched document.
//
// This returns ONLY what the leaderboard actually renders. No displayName, no
// pictureUrl, no fullName, no personality: the board is anonymous by design
// ("Blind Logic V77.17" — everyone except you shows as "Intern #N"), and your
// own name and avatar already come from your own doc on the client. That is why
// this is a projection rather than a loosened read rule: `users` docs carry real
// names and Big Five results, and no intern should be able to read another's.
// V101.131: the admin's extra (division, group) pairs, strings only — no identity, so the intern can rank a member on that division's board too.
function publicMemberships(u) {
    const list = Array.isArray(u && u.memberships) ? u.memberships : [];
    const pairs = list.filter((m) => m && typeof m.division === 'string' && m.division && typeof m.group === 'string').slice(0, 6).map((m) => ({ division: m.division, group: m.group }));
    return pairs.length ? { memberships: pairs } : {};
}

// V101.134: headlines from the Mahidol Pharmacy Drug Information Center "ข่าวยา" list (pharmacy.mahidol.ac.th/dic/news_week_list.php) for the History rail.
// The site has no CORS and answers 403 to a bare client, so the intern asks this callable; it identifies itself honestly (robots.txt allows /), keeps ONE
// list in memory for 30 minutes and returns only {id, title, week, url} — the headline and a link back to the DIC page, nothing else of the article.
const DIC_NEWS_LIST = 'https://pharmacy.mahidol.ac.th/dic/news_week_list.php';
function parseDrugNews(html, limit) {
    const decode = (t) => String(t || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
    const out = [], seen = new Set();
    const re = /<h5[^>]*>\s*<a\s+href="news_week_full\.php\?id=(\d{1,7})"[^>]*>([\s\S]*?)<\/a>\s*<\/h5>\s*<div[^>]*>([\s\S]*?)<\/div>/g;
    let m;
    while ((m = re.exec(html)) && out.length < (limit || 8)) {
        if (seen.has(m[1])) continue;
        seen.add(m[1]);
        const title = decode(m[2]).slice(0, 200);
        if (!title) continue;
        out.push({ id: Number(m[1]), title, week: decode(String(m[3]).replace(/<em>[\s\S]*?<\/em>/g, '')).slice(0, 60), url: 'https://pharmacy.mahidol.ac.th/dic/news_week_full.php?id=' + m[1] });
    }
    return out;
}
let drugNewsCache = { at: 0, items: [] };
exports.getDrugNews = onCall({ timeoutSeconds: 30, memory: '256MiB' }, async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Login required');
    if (Date.now() - drugNewsCache.at < 30 * 60 * 1000 && drugNewsCache.items.length) return { items: drugNewsCache.items, cached: true };
    let html;
    try {
        const r = await fetch(DIC_NEWS_LIST, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; INTERN-PORT-news/1.0; +https://mlpditto.github.io/INTERN-PORT/)', 'Accept-Language': 'th,en;q=0.8' }, signal: AbortSignal.timeout(20000) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        html = await r.text();
    } catch (e) {
        if (drugNewsCache.items.length) return { items: drugNewsCache.items, cached: true, stale: true };   // an old list beats an empty card
        throw new HttpsError('unavailable', 'DIC news is not reachable right now');
    }
    const items = parseDrugNews(html, 8);
    if (!items.length) throw new HttpsError('unavailable', 'DIC news list was empty');
    drugNewsCache = { at: Date.now(), items };
    return { items };
});

// V101.253: same rule as the admin's hwIsActiveUser — not a camp user, and either outside the internship scheme or inside today's start–end dates (Bangkok).
function isActiveMember(u, today) {
    if (!u || u.isIgnored) return false;
    if (u.notAnInternship === true) return true;
    const start = String(u.startDate || '').slice(0, 10), end = String(u.endDate || '').slice(0, 10);
    return !!(start && end && start <= today && today <= end);
}

exports.getLeaderboard = onCall(async (request) => {
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Login required');
    }
    const db = admin.firestore();
    const snap = await db.collection('users')
        .orderBy('score', 'desc')
        .limit(500)   // bounds cost; the board only ever shows a division's top rows
        .get();
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date());
    const rows = snap.docs.map((d) => {
        const u = d.data() || {};
        return {
            id: d.id,
            score: Number(u.score) || 0,
            group: u.group || 'Public',
            // V101.116: the admin-set division (users.division; '' = none). Omitted when the doc has none, so the client falls back to the group's division.
            ...(typeof u.division === 'string' ? { division: u.division } : {}),
            ...publicMemberships(u),
            reflectiveTotalLogs: Number(u.reflectiveTotalLogs) || 0,
            reflectiveBestStreak: Number(u.reflectiveBestStreak) || 0,
            // Team Player (intern V101.25) leaves camp users out of the group total.
            // A boolean only — still no identity in the projection.
            ignored: u.isIgnored === true,
            // V101.253: a boolean only — the Start popup shows photos of active members only.
            active: isActiveMember(u, today)
        };
    });
    return { rows, count: rows.length };
});

// V101.295 (owner 2026-11-08): 🎂 today's and in-3-days birthdays for every signed-in intern — nickname + month-day only (no year,
// no age), active members who have not hidden theirs (users.birthdayHidden). The intern page turns the snow into confetti for
// everyone on a birthday and toasts "🎂 อีก 3 วัน (DD MONTH) วันเกิด USER" / "🎉 วันนี้วันเกิด USER". See functions/birthdays.js.
exports.getBirthdays = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Login required');
    const bd = require('./birthdays');
    const snap = await admin.firestore().collection('users')
        .select('birthday', 'birthdayHidden', 'nickName', 'firstName', 'isIgnored', 'notAnInternship', 'startDate', 'endDate').get();
    const today = bd.bangkokToday();
    return { today, items: bd.birthdaysAround(snap.docs.map((d) => Object.assign({ id: d.id }, d.data())), today, isActiveMember) };
});

// V101.375 (owner 2026-11-26): 🏆 Top 3 per game for every signed-in intern — nickname + LINE photo of the top 3, this week and all
// time, and the caller's own place (by the userId they send: a place is no secret, the Top 3 is shown to all). Ranked from game_plays
// by functions/game-top-rank.js (the same file the admin page uses); the ranking is kept 2 minutes per instance.
let gameTopCache = null;
exports.gameTop = onCall({ timeoutSeconds: 30 }, async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Login required');
    const gt = require('./game-top-rank');
    const now = Date.now();
    if (!gameTopCache || now - gameTopCache.at > 120000) {
        const db = admin.firestore();
        const [ps, us] = await Promise.all([
            db.collection('game_plays').select('userId', 'game', 'mode', 'win', 'score', 'sec', 'endedAt').get(),   // V101.414 + mode: 🧊 🔢 🔢🌐 💰 rank by it (without it those boards were empty)
            db.collection('users').select('nickName', 'firstName', 'displayName', 'pictureUrl', 'pixel', 'isIgnored').get(),
        ]);
        const users = new Map(us.docs.map((d) => [d.id, d.data()]));
        const ranked = gt.rank(ps.docs.map((d) => d.data()), now, (id) => { const u = users.get(id); return !u || u.isIgnored === true; });
        gameTopCache = { at: now, ranked, users };
    }
    const { ranked, users } = gameTopCache;
    const who = (id) => {
        const u = users.get(id) || {};
        return { name: String(u.nickName || u.firstName || u.displayName || '…').trim().slice(0, 40), pic: /^https:\/\//.test(u.pictureUrl || '') ? String(u.pictureUrl).slice(0, 500) : '', px: /^\d{7}$/.test(u.pixel || '') ? u.pixel : '' };   // V101.392 🧑‍🎨
    };
    return { week: ranked.week, games: gt.forIntern(ranked, String((request.data && request.data.userId) || ''), who) };
});

// V101.524 🛡️ (owner 2026-12-12): Cloudflare Turnstile → Firebase App Check token, monitor mode only (nothing is enforced).
// A plain HTTPS endpoint, not onCall: the Functions SDK asks App Check for a token before every callable, so a callable here
// would wait on itself. The Turnstile secret lives only in Secret Manager (TURNSTILE_SECRET). docs/features/app-check.md.
exports.appCheckTurnstile = onRequest({ secrets: ['TURNSTILE_SECRET'], cors: require('./app-check-turnstile').ORIGINS, timeoutSeconds: 20, memory: '256MiB', maxInstances: 5 }, async (req, res) => {
    if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }
    const act = require('./app-check-turnstile');
    const out = await act.exchange({
        token: req.body && req.body.token,
        ip: req.ip,
        secret: process.env.TURNSTILE_SECRET,
        fetchFn: (u, o) => fetch(u, o),
        mintFn: (appId, o) => admin.appCheck().createToken(appId, o),
    });
    if (out.status !== 200) console.warn('appCheckTurnstile', out.status, out.body.error, (out.body.codes || []).join(','));
    res.status(out.status).json(out.body);
});

// V101.297 (owner pick C + 1, 2026-11-09): the intern's 🎓✓ → ⬇️ PDF. The PDF stays admin-only in Storage; this hands back a
// download URL for the caller's OWN issued certificate only. Identity = the LINE ID token (verified with LINE), because the
// anonymous Firebase uid can be linked to any userId by the client. See functions/cert-download.js.
exports.getMyCertificate = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Login required');
    const cd = require('./cert-download');
    const userId = String((request.data && request.data.userId) || '');
    const sub = await cd.verifyLineIdToken(axios, request.data && request.data.idToken);
    if (!sub) throw new HttpsError('unauthenticated', 'LINE login expired');
    const db = admin.firestore();
    const userSnap = userId ? await db.collection('users').doc(userId).get() : null;
    const user = userSnap && userSnap.exists ? userSnap.data() : null;
    if (!cd.ownsUserDoc(userId, sub, user)) throw new HttpsError('permission-denied', 'Not your account');
    const no = String(user.certNo || '');
    const [certSnap, filesSnap] = no ? await Promise.all([db.collection('certificates').doc(no).get(), db.collection('certificate_files').doc(no).get()]) : [null, null];
    const files = filesSnap && filesSnap.exists ? filesSnap.data() : null;
    const problem = cd.certProblem(userId, user, certSnap && certSnap.exists ? certSnap.data() : null, files);
    if (problem) throw new HttpsError('failed-precondition', problem);
    const { getDownloadURL } = require('firebase-admin/storage');
    const url = await getDownloadURL(admin.storage().bucket('intern-port-edfa7.firebasestorage.app').file(cd.filePath(files)));
    return { no, url };
});

// === V94.68: server-side quiz deadline auto-shrink (capped at 50%) ===
// Each non-practice quiz submission pulls the quiz `deadline` in by 10% of the
// time still remaining — but never past 50% of the original window. This used
// to run on the intern client, which silently permission-denied every time
// (the `quizzes` collection is admin-write-only). asia-southeast3 Firestore
// blocks Eventarc triggers (see memory feedback_firestore_trigger_region_limitation),
// so the intern calls this onCall directly, best-effort, after a successful submit.
exports.adjustQuizDeadline = onCall(async (request) => {
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Login required');
    }
    const quizId = (request.data && request.data.quizId) || '';
    if (!quizId) {
        throw new HttpsError('invalid-argument', 'quizId required');
    }
    const db = admin.firestore();
    const ref = db.collection('quizzes').doc(quizId);
    const tsToMs = (t) => (t && typeof t.toMillis === 'function') ? t.toMillis() : null;

    return db.runTransaction(async (tx) => {
        const doc = await tx.get(ref);
        if (!doc.exists) return { ok: false, skipped: 'not-found' };
        const q = doc.data() || {};

        const deadMs = tsToMs(q.deadline);
        if (deadMs == null) return { ok: true, skipped: 'no-deadline' };
        const now = Date.now();
        if (deadMs <= now) return { ok: true, skipped: 'already-expired' };

        // Floor = midpoint of the original window. The deadline can be pulled in
        // by repeated submissions but never past 50% of the admin-set duration.
        // Computed once (first run, while `deadline` is still the original value)
        // and stored as `deadlineFloor` so every later run shares the same floor.
        const storedFloorMs = tsToMs(q.deadlineFloor);
        let floorMs = storedFloorMs;
        if (floorMs == null) {
            const startMs = tsToMs(q.startTime) ?? tsToMs(q.createdAt) ?? now;
            floorMs = startMs + (deadMs - startMs) * 0.5;
        }

        const reducedMs = deadMs - (deadMs - now) * 0.1;
        const newDeadMs = Math.max(reducedMs, floorMs);

        const update = {};
        if (newDeadMs < deadMs) {
            update.deadline = admin.firestore.Timestamp.fromMillis(newDeadMs);
        }
        if (storedFloorMs == null) {
            update.deadlineFloor = admin.firestore.Timestamp.fromMillis(floorMs);
        }
        if (Object.keys(update).length > 0) tx.update(ref, update);

        return { ok: true, shrunk: !!update.deadline, atFloor: newDeadMs <= floorMs + 1 };
    });
});
const { GoogleAuth } = require("google-auth-library");
const axios = require("axios");
const { sendTelegram, TG_SECRETS } = require('./telegram');   // 2026-11-07: admin alerts also go to Telegram
// 🔔 2026-12-04: interns who linked @MLPint_bot get their 4 personal notifications on Telegram instead of LINE (LINE when it fails).
// See functions/tg-notify.js and docs/features/telegram-notify.md. Unlinked interns: the LINE push below each one, unchanged.
const tgNotify = require('./tg-notify');
const { TG_NOTIFY_SECRETS } = tgNotify;
const tgNotifyDeps = () => ({ db: admin.firestore(), now: Date.now(), HttpsError, token: process.env.TELEGRAM_NOTIFY_TOKEN, post: (...a) => axios.post(...a) });
function notifyIntern(lineUserId, opts) { return tgNotify.notifyIntern(lineUserId, opts, tgNotifyDeps()); }
function tgLinkedIds() { return tgNotify.linkedIds(tgNotifyDeps()); }
const { PLAIN, plainBody } = require("./plain-http");   // no Brotli for admin-typed URLs (CVE-2026-111497)


// Configuration
const PROJECT_ID = "intern-port-edfa7";
const REGION = "us-central1"; // Primary for Imagen
// V101.60: the model a `gemini` provider request resolves to — moved out of the Vertex branch so
// callAIProxy can decide the route before reaching it. Legacy aliases map to current Flash ids.
function resolveGoogleGeminiModel(model) {
    let actualModelName = model || "gemini-3.6-flash";

    // V93.95: Normalize only legacy/alias model names; pass current ids straight
    //   through. The previous block (V89.90) rewrote EVERY `gemini-*` request to a
    //   `gemini-3*` family that did not exist on Vertex AI then — every gemini
    //   proxy call returned 404 "Publisher Model not found".
    // V94.12: Flash chips refreshed to gemini-3.5-flash (Google I/O 2026 GA).
    //   Removed the `gemini-3` substring catch from V93.95 — it would have
    //   rewritten the new 3.5-flash chip back to 2.5. Pro alias still maps to
    //   2.5-pro because gemini-3.5-pro is not GA yet (Google: June 2026).
    // V96.85: Google discontinues Gemini 2.5 Flash/Flash-Lite/Pro on Vertex AI
    //   2026-10-20 (email 2026-07-29). Pro chips migrated to gemini-3.6-flash
    //   (GA 2026-07-21); treat any straggler gemini-2.5-pro request as a legacy
    //   alias so it rewrites to 3.6 and takes the fast-fail → AI Studio
    //   fallback below instead of hitting the dying Vertex model.
    const reqModel = (model || '').toLowerCase();
    const isLegacyAlias = !reqModel
        || reqModel === 'multimodal'
        || reqModel === 'gemini-flash'
        || reqModel === 'gemini-pro'
        || reqModel === 'gemini-2.5-pro'
        || reqModel.includes('1.5')
        || reqModel.includes('2.0');
    if (isLegacyAlias) {
        actualModelName = "gemini-3.6-flash";   // V102.151: Flash and Pro aliases both land on 3.6 (Google retired 3.5 Flash and redirects it to 3.6 Flash, 2026-10-10)
    }
    // V94.16 HOTFIX: Vertex AI in this project's region does not currently
    //   host the Gemini 3.x family — proxy calls just hang because axios has
    //   no default timeout and Vertex never returns. V93.95 originally kept
    //   the `gemini-3` substring catch specifically because of this; V94.12
    //   removed that catch when refreshing the frontend Flash chips to
    //   gemini-3.5-flash so legitimate AI-Studio-hosted 3.5 calls weren't
    //   blocked. Surface the fix on the proxy side instead: fast-fail any
    //   gemini-3.x request so callUniversalAI's catch path in admin.html
    //   falls back to the local @google/generative-ai SDK, which targets
    //   generativelanguage.googleapis.com — where 3.5 IS GA. Remove this
    //   guard once Vertex AI catches up to Gemini 3.5.
    // V101.60: callAIProxy now serves 3.x through the Gemini API itself instead of the 404 + client fallback.
    return actualModelName;
}
// V95.95: AI proxy + NDI lookup authenticate via Firebase ID token instead of a
// shared secret that shipped inside the client bundle (anyone could read it from
// DevTools and run up provider bills). Verify `Authorization: Bearer <idToken>`;
// callers then gate on isAdminToken — admin = full access, non-admin = Typhoon only.
async function verifyIdTokenFromHeader(req, res) {
    const authz = req.headers.authorization || req.headers.Authorization || "";
    const m = /^Bearer\s+(.+)$/i.exec(String(authz).trim());
    if (!m) {
        res.status(401).json({ error: "Missing Authorization bearer token" });
        return null;
    }
    try {
        return await admin.auth().verifyIdToken(m[1]);
    } catch (e) {
        res.status(401).json({ error: "Invalid or expired ID token" });
        return null;
    }
}
function isAdminToken(decoded) {
    // email_verified: an unverified email/password sign-up with this address is not the admin
    return !!decoded && (decoded.admin === true || (decoded.email === "medlifeplus@gmail.com" && decoded.email_verified === true));
}
// Callable-side gate. The custom claim stays the primary check, but it is set
// once per uid by setAdminClaim and nothing in the admin UI ever calls that, so
// an admin uid without the claim silently loses EVERY admin callable at once —
// preview/send digest, quiz reminder, review-message notify, admin-edit notify,
// preview token. That is what happened on 2026-08-18: signed in as the admin
// with a valid token, no `admin` claim on it, and all six answered
// "Admin required". The HTTP endpoints have always accepted the admin email via
// isAdminToken; use the same rule here so one missing claim cannot take the
// whole admin surface down again.
const internAiTasks = require('./intern-ai-tasks');   // 🔒 2026-12-16: the intern page's AI calls as named tasks, prompt written here
const metaModel = require('./meta-model');   // ♾️ V102.776: Muse Image 2 / Muse Video 2, Meta Model API called directly
const aiInternCap = require('./ai-intern-cap');   // 🔒 2026-12-16: callAIProxy — registered interns only, a daily count each
const notifyOnce = require('./notify-once');   // 🔒 2026-12-16: owner check + one notification per doc for the intern-called notify callables
function requireAdminCallable(request) {
    if (!request || !request.auth || !isAdminToken(request.auth.token)) {
        throw new HttpsError('permission-denied', 'Admin required');
    }
}

// V95.96: observability — per-day AI token aggregation. One doc per Bangkok day in
// ai_usage/{YYYY-MM-DD}; atomic FieldValue.increment makes each call a cheap merge
// (no read), split by provider and caller role (admin / intern). Best-effort:
// a usage-write failure must never affect the AI response. Tokens only (no $ cost).
async function recordAiUsage(provider, model, tokens, isAdmin, feature, usage = {}) {
    try {
        const day = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" }); // YYYY-MM-DD
        const inc = (n) => admin.firestore.FieldValue.increment(n);
        const t = Number(tokens) || 0;
        const role = isAdmin ? "admin" : "intern";
        const prov = provider || "unknown";
        // V96.14: per-feature cost attribution. Slug sanitized (no dots — Firestore
        // map-key path safety) and length-capped, mirroring recordAiEval's clean().
        // Callers that don't tag fall into "untagged" — itself a signal to tag more.
        const feat = String(feature || "untagged").replace(/[~*/\[\].]/g, "_").slice(0, 60) || "untagged";
        // V102.443: the real cost (USD) when the provider reported one (OpenRouter's usage.cost) — never a guess, and a missing value adds nothing
        const cost = usage && typeof usage.costUsd === "number" && Number.isFinite(usage.costUsd) && usage.costUsd >= 0 ? usage.costUsd : null;
        const costInc = cost === null ? {} : { costUsd: inc(cost) };
        // Clips Phase 5: a provider that reports no cost (Gemini Omni video) is booked as an ESTIMATE in its own field — never mixed into the real costUsd
        const est = usage && typeof usage.estCostUsd === "number" && Number.isFinite(usage.estCostUsd) && usage.estCostUsd >= 0 ? usage.estCostUsd : null;
        const estInc = est === null ? {} : { estCostUsd: inc(est) };
        // 🔒 PDPA (docs/features/pdpa-mask.md): how many names / HN / ID / phone numbers were hidden from the AI — counts only, never the text
        const p = usage && usage.pii;
        const piiInc = p ? { pii: { calls: inc(1), ...Object.fromEntries(["names", "hn", "id", "phone"].map(k => [k, inc(Number(p[k]) || 0)])) } } : {};
        await admin.firestore().collection("ai_usage").doc(day).set({
            date: day,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            totalTokens: inc(t),
            totalCount: inc(1),
            ...(cost === null ? {} : { totalCostUsd: inc(cost) }),
            ...(est === null ? {} : { totalEstCostUsd: inc(est) }),
            hours: { [new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', hourCycle: 'h23' })]: {
                tokens: inc(t), count: inc(1),
                models: { [Buffer.from(prov + ':' + (model || 'unknown')).toString('base64url')]: { model: model || 'unknown', tokens: inc(t), count: inc(1) } },
                features: { [feat]: { tokens: inc(t), count: inc(1), ...costInc, ...estInc } }
            } },
            models: { [Buffer.from(prov + ':' + (model || 'unknown')).toString('base64url')]: {
                model: model || 'unknown', provider: prov, tokens: inc(t), count: inc(1), ...costInc, ...estInc,
                ...(Number.isFinite(usage.inputTokens) && Number.isFinite(usage.outputTokens) ? {
                    inputTokens: inc(usage.inputTokens), outputTokens: inc(usage.outputTokens), detailedCount: inc(1)
                } : {})
            } },
            providers: { [prov]: { tokens: inc(t), count: inc(1), ...costInc, ...estInc } },
            roles: { [role]: { tokens: inc(t), count: inc(1) } },
            features: { [feat]: { tokens: inc(t), count: inc(1), ...costInc, ...estInc, ...piiInc } },
            ...piiInc
        }, { merge: true });
    } catch (e) {
        console.warn("recordAiUsage failed:", e && e.message);
    }
}

// V95.97: centralized retry + backoff for AI provider calls (orchestration). ONLY
// callAIProxy's provider axios.post calls use this — deliberately NOT the LINE push
// notifies, which aren't idempotent (a retry would double-send a message). Retries
// transient failures only (no response / 429 / 5xx) with exponential backoff +
// jitter, honoring a Retry-After header (capped). A per-attempt timeout (default
// 80s) stops one hung provider from eating the whole 300s function budget; 2 retries
// keeps the worst case (~3×80s + backoff) safely under 300s.
async function postWithRetry(url, data, config = {}) {
    // V101.09: 2 retries in general, but a provider that fails FAST (503 "high
    // demand" from AI Studio comes back in ~1s and hit Gemini 3.8 Flash five times
    // on 2026-09-22/23) gets up to 4 — cheap to retry and usually clears within
    // seconds. Slow failures keep the old budget so the function timeout is safe.
    const retries = 2;
    const quickRetries = 4;
    const quickMs = 15000;
    const baseDelayMs = 700;
    // 2026-08-18: was 80000, which is shorter than a legitimate full-quiz audit.
    // A 10-question analysis asks for up to 32768 output tokens and routinely runs
    // past 80s, so axios aborted it, the abort was retried as if it were a network
    // blip, and the model restarted from scratch — three times, none of which could
    // beat the same clock. The ceiling sits under this function's own timeoutSeconds
    // so a real upstream stall still surfaces as an error instead of a killed
    // container. Fast providers are unaffected; this only moves the ceiling.
    // V101.09: 240s -> 500s (function 300s -> 540s, quiz analyzer client 280s -> 520s).
    //   AI Curate writes 15-25k bilingual tokens per run; a 27-question run on
    //   GPT 6 Astra died at the 300s Cloud Run cap on 2026-09-22 23:56 (log:
    //   "reached the maximum request timeout"). Chain stays axios < client < function.
    const cfg = { timeout: 500000, ...config };
    let lastErr;
    const started = Date.now();
    for (let attempt = 0; attempt <= quickRetries; attempt++) {
        try {
            return await axios.post(url, data, cfg);
        } catch (err) {
            lastErr = err;
            const status = err && err.response && err.response.status;
            const budget = (Date.now() - started) < quickMs ? quickRetries : retries;
            // Our own timeout is not a transient failure — the next attempt starts
            // the same generation from zero against the same deadline, so it burns
            // another full run of tokens and wall-clock to fail identically.
            const ownTimeout = err && (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT');
            const providerError = err?.response?.data?.error;
            const quotaExhausted = providerError?.type === 'insufficient_quota'
                || ['insufficient_quota', 'credit_balance_exhausted'].includes(providerError?.code);
            const retryable = !ownTimeout && !quotaExhausted && (!status || status === 429 || (status >= 500 && status <= 599));
            if (!retryable || attempt >= budget) throw err;
            const retryAfter = Number(err && err.response && err.response.headers && err.response.headers["retry-after"]);
            const backoff = (retryAfter > 0 ? Math.min(retryAfter * 1000, 10000) : baseDelayMs * Math.pow(2, attempt)) + Math.floor(Math.random() * 250);
            // V101.09: AI Studio URLs carry the API key as ?key= — never log it.
            const safeUrl = String(url).replace(/([?&]key=)[^&]+/i, '$1[redacted]');
            console.warn(`[AI retry] ${safeUrl} attempt ${attempt + 1} failed (${status || (err && err.code) || "network"}); retrying in ${backoff}ms`);
            await new Promise((r) => setTimeout(r, backoff));
        }
    }
    throw lastErr;
}

function getAudioMimeType(audioEncoding) {
    const normalized = String(audioEncoding || "").toUpperCase();
    if (normalized === "MP3") return "audio/mpeg";
    if (normalized === "OGG_OPUS") return "audio/ogg";
    if (normalized === "PCM") return "audio/l16";
    if (normalized === "MULAW" || normalized === "ALAW") return "audio/basic";
    return "audio/wav";
}

function sanitizeProxyErrorMessage(err) {
    const status = err?.response?.status;
    const providerError = err?.response?.data?.error;
    // V101.21: Typhoon / FastAPI-style bodies use `detail`, not `error.message` — without
    // this a 400 reached the client as the bare axios "Request failed with status code 400".
    const detail = err?.response?.data?.detail ?? err?.response?.data?.message;
    const detailText = detail == null ? "" : (typeof detail === "string" ? detail : JSON.stringify(detail)).slice(0, 300);
    const rawMessage = providerError?.message || (detailText ? `${err?.message || "Provider error"}: ${detailText}` : "") || err?.message || "AI proxy request failed.";

    if (status === 401 && /api key|incorrect|invalid|unauthorized/i.test(rawMessage)) {
        return "OpenAI API key was rejected. Please rotate and redeploy the OPENAI_API_KEY Firebase secret.";
    }

    return String(rawMessage)
        .replace(/sk-[A-Za-z0-9_-]+/g, "sk-REDACTED")
        .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer REDACTED")
        // Provider error messages can embed a dashboard URL that carries a key
        // identifier — e.g. OpenRouter's credit/limit error links to
        // https://openrouter.ai/workspaces/default/keys/<64-hex> ("…adjust the
        // key's monthly limit"). Strip ALL URLs so no key-bearing link reaches the
        // client (or our logs), then redact any leftover long hex token that could
        // be a key id. The human-useful text (e.g. "requires more credits") stays.
        .replace(/https?:\/\/\S+/gi, "[link redacted]")
        .replace(/\b[A-Fa-f0-9]{24,}\b/g, "[redacted]");
}

function getSafeProviderError(err) {
    return {
        status: err?.response?.status || 500,
        type: err?.response?.data?.error?.type || undefined,
        code: err?.response?.data?.error?.code || undefined
    };
}

// ============================================================
// 🏥 Thai FDA (NDI) Brand Lookup — V94.70 / Drug Codex (approach D)
// Admin clicks "ค้น อย." in the Drug Codex form → this fetches the public
// NDI search page for a generic (active-ingredient) name and returns the
// Thai-registered trade names (ชื่อทางการค้า) for admin to pick from.
// Why server-side: NDI has no JSON API and sends no CORS headers, so the
// browser cannot fetch it directly — we fetch + parse here.
// Parsing: each result card is a <div class="top-mainsearch2f"> holding a
// <table> with 6 `font-size: 16px` spans in fixed order
// [activeIngredient, tradeName, form, strength, licenseHolder, regNo].
// We take span[1] (trade name) per card, dedupe case-insensitively.
// Page is TIS-620 / windows-874 encoded — decode via TextDecoder so any
// Thai-script trade names survive (most are Latin script and decode fine).
// ============================================================
exports.ndiBrandLookup = onRequest({ cors: true, timeoutSeconds: 60, memory: "256MiB" }, async (req, res) => {
    try {
        const decoded = await verifyIdTokenFromHeader(req, res);
        if (!decoded) return; // 401 already sent
        if (!isAdminToken(decoded)) {
            return res.status(403).json({ error: "Admin only." });
        }
        const generic = String((req.body && req.body.name) || req.query.name || "").trim();
        if (!generic) {
            return res.status(400).json({ error: "Missing generic name" });
        }
        if (generic.length > 80) {
            return res.status(400).json({ error: "Generic name too long" });
        }

        const url = `https://ndi.fda.moph.go.th/drug_info?brand=&name=${encodeURIComponent(generic)}&rctype=`;
        const resp = await axios.get(url, {
            responseType: "arraybuffer",
            timeout: 20000,
            headers: { "User-Agent": "Mozilla/5.0 (compatible; INTERN-PORT DrugCodex/1.0)" }
        });
        const html = new TextDecoder("windows-874").decode(resp.data);

        // One card per registered product; the 2nd 16px span is the trade name.
        const cards = html.match(/top-mainsearch2f[\s\S]*?<\/table>/g) || [];
        const seen = new Set();
        const brands = [];
        for (const card of cards) {
            const spans = [...card.matchAll(/font-size:\s*16px;?\s*">\s*([\s\S]*?)\s*<\/span>/g)]
                .map(m => m[1].replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim());
            const tradeName = spans[1];
            if (!tradeName) continue;
            const key = tradeName.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            brands.push(tradeName);
            if (brands.length >= 40) break;
        }

        return res.json({ brands, count: brands.length, source: "ndi.fda.moph.go.th" });
    } catch (err) {
        console.error("[ndiBrandLookup] failed:", err.message);
        return res.status(502).json({ error: "ค้นฐานข้อมูล อย. ไม่สำเร็จ" });
    }
});

// ============================================================
// 🔗 Link reader — V101.77 / Expand Quiz ✏️ Custom
// Admin pastes a link into the Custom box → the client calls this, gets the
// page's readable text and puts it in the prompt as SOURCE PAGE. The AI
// providers never open links themselves.
// SSRF guard: http/https on the default ports only; every address the host
// resolves to is checked AT CONNECT TIME (agent `lookup`), so redirects and
// DNS rebinding go through the same check; IP-literal hosts are checked
// before the request and on every redirect. Private, loopback, link-local
// (incl. 169.254.169.254 metadata), CGNAT, multicast and reserved ranges are
// refused. Web pages and plain text only, 3 MB / 15 s / 3 redirects.
// ============================================================
const LINK_BLOCK = (() => {
    const net = require("net");
    const bl = new net.BlockList();
    [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
     ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
     ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4]]
        .forEach(([a, p]) => bl.addSubnet(a, p, "ipv4"));
    [["::", 128], ["::1", 128], ["64:ff9b::", 96], ["100::", 64], ["2001:db8::", 32], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8]]
        .forEach(([a, p]) => bl.addSubnet(a, p, "ipv6"));
    return bl;
})();
function linkAddressBlocked(address) {
    const net = require("net");
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
    if (mapped) address = mapped[1];
    const family = net.isIP(address);
    if (!family) return true;
    return LINK_BLOCK.check(address, family === 4 ? "ipv4" : "ipv6");
}
function linkHostCheck(protocol, hostname, port) {
    const net = require("net");
    if (protocol !== "http:" && protocol !== "https:") return "Only http and https links can be read.";
    if (port && port !== "80" && port !== "443") return "Links on non-standard ports can't be read.";
    const host = String(hostname || "").replace(/^\[|\]$/g, "").toLowerCase();
    if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal") || host.endsWith(".local")) return "That address is not allowed.";
    if (net.isIP(host) && linkAddressBlocked(host)) return "That address is not allowed.";
    return "";
}
function linkSafeLookup(hostname, options, callback) {
    const dns = require("dns");
    if (typeof options === "function") { callback = options; options = {}; }
    dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
        if (err) return callback(err);
        if (!addresses.length || addresses.some(a => linkAddressBlocked(a.address))) {
            const e = new Error("That address is not allowed.");
            e.code = "LINK_BLOCKED";
            return callback(e);
        }
        if (options.all) return callback(null, addresses);
        return callback(null, addresses[0].address, addresses[0].family);
    });
}
function linkDecodeEntities(s) {
    const named = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", deg: "°", micro: "µ", plusmn: "±", times: "×" };
    return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
        if (e[0] === "#") {
            const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
            return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
        }
        return named[e.toLowerCase()] ?? m;
    });
}
function linkTextFromHtml(html) {
    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
    const title = titleMatch ? linkDecodeEntities(titleMatch[1].replace(/\s+/g, " ").trim()) : "";
    let body = html
        .replace(/<!--[\s\S]*?-->/g, " ")
        .replace(/<(script|style|noscript|svg|template|iframe|head|nav|header|footer|aside|form)\b[\s\S]*?<\/\1\s*>/gi, " ");
    // Prefer the main content when the page marks it; else the whole body.
    const articles = body.match(/<article\b[\s\S]*?<\/article\s*>/gi) || [];
    const main = /<main\b[\s\S]*?<\/main\s*>/i.exec(body);
    if (articles.length) body = articles.sort((a, b) => b.length - a.length)[0];
    else if (main) body = main[0];
    const text = linkDecodeEntities(body
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/?(p|div|section|article|main|li|ul|ol|tr|table|h[1-6]|blockquote|pre|dd|dt|dl|figure|figcaption)\b[^>]*>/gi, "\n")
        .replace(/<\/t[dh]\s*>/gi, " \t ")
        .replace(/<[^>]+>/g, " "))
        .replace(/[ \t ]+/g, " ")
        .replace(/ *\n */g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    return { title, text };
}
function linkCharset(contentType, bytes) {
    const fromHeader = /charset=["']?([\w-]+)/i.exec(contentType || "");
    if (fromHeader) return fromHeader[1];
    const head = Buffer.from(bytes.subarray(0, 4096)).toString("latin1");
    const fromMeta = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head);
    return fromMeta ? fromMeta[1] : "utf-8";
}
const LINK_TEXT_MAX = 15000;

exports.fetchLinkText = onRequest({ cors: true, timeoutSeconds: 60, memory: "256MiB" }, async (req, res) => {
    let target = "";
    try {
        const decoded = await verifyIdTokenFromHeader(req, res);
        if (!decoded) return; // 401 already sent
        if (!isAdminToken(decoded)) return res.status(403).json({ error: "Admin only." });

        const raw = String((req.body && req.body.url) || "").trim();
        if (!raw || raw.length > 2000) return res.status(400).json({ error: "Missing or too long link." });
        if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) && !/^https?:\/\//i.test(raw)) return res.status(403).json({ error: "Only http and https links can be read." });
        let u;
        try { u = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw); } catch (e) { return res.status(400).json({ error: "That isn't a valid link." }); }
        target = u.href;
        const bad = linkHostCheck(u.protocol, u.hostname, u.port);
        if (bad) return res.status(403).json({ error: bad });

        const http = require("http");
        const https = require("https");
        const resp = await axios.get(u.href, {
            responseType: "arraybuffer",
            timeout: 15000,
            maxContentLength: 3 * 1024 * 1024,
            maxRedirects: 3,
            validateStatus: () => true,
            decompress: PLAIN.decompress,   // never hand the body to the Brotli decoder (plain-http.js)
            httpAgent: new http.Agent({ lookup: linkSafeLookup }),
            httpsAgent: new https.Agent({ lookup: linkSafeLookup }),
            beforeRedirect: (opts) => {
                const why = linkHostCheck(opts.protocol, opts.hostname, opts.port ? String(opts.port) : "");
                if (why) { const e = new Error(why); e.code = "LINK_BLOCKED"; throw e; }
            },
            headers: {
                "User-Agent": "Mozilla/5.0 (compatible; INTERN-PORT LinkReader/1.0)",
                "Accept": "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1",
                ...PLAIN.headers
            }
        });
        if (resp.status >= 400) return res.status(502).json({ error: `The site answered HTTP ${resp.status}.` });
        const type = String(resp.headers["content-type"] || "").toLowerCase();
        const isHtml = /text\/html|application\/xhtml/.test(type);
        if (!isHtml && !/^text\/plain/.test(type)) {
            return res.status(415).json({ error: `Only web pages can be read (this link is ${type.split(";")[0] || "an unknown type"}).` });
        }
        const bytes = new Uint8Array(plainBody(resp, 3 * 1024 * 1024));   // gzip / deflate unpacked here, br refused
        let decoder;
        try { decoder = new TextDecoder(linkCharset(type, bytes)); } catch (e) { decoder = new TextDecoder("utf-8"); }
        const body = decoder.decode(bytes);
        const { title, text } = isHtml ? linkTextFromHtml(body) : { title: "", text: body.trim() };
        if (text.length < 40) return res.status(422).json({ error: "The page has almost no readable text (it may need JavaScript or a login)." });
        const finalUrl = (resp.request && resp.request.res && resp.request.res.responseUrl) || u.href;
        return res.json({
            url: finalUrl,
            title: title.slice(0, 200),
            text: text.slice(0, LINK_TEXT_MAX),
            chars: text.length,
            truncated: text.length > LINK_TEXT_MAX
        });
    } catch (err) {
        const blocked = err.code === "LINK_BLOCKED" || (err.cause && err.cause.code === "LINK_BLOCKED") || /not allowed/.test(err.message || ""); // redirects wrap the guard's error
        console.error("[fetchLinkText] failed:", target, err.code || "", err.message);
        if (blocked) return res.status(403).json({ error: "That address is not allowed." });
        if (err.code === "ECONNABORTED" || /timeout/i.test(err.message)) return res.status(504).json({ error: "The site took too long to answer." });
        if (/maxContentLength/i.test(err.message) || err.code === "ERR_BUFFER_TOO_LARGE") return res.status(413).json({ error: "The page is too large (over 3 MB)." });
        if (err.code === "ENCODING_REFUSED") return res.status(415).json({ error: err.message });
        if (err.code === "ENOTFOUND") return res.status(502).json({ error: "That site could not be found." });
        return res.status(502).json({ error: "Couldn't read the link: " + (err.message || "unknown error") });
    }
});

// === Grand Line Clips (admin V102.288): Gemini Omni Flash video through the Interactions API ===
// One 9:16 teaching clip per call. Helpers are top-level so scripts/grand-line-clips-qa.cjs can
// slice and run them without the functions' node_modules. Docs: ai.google.dev/gemini-api/docs/omni
// (POST /v1beta/interactions, response_format {type:"video", aspect_ratio, resolution, delivery};
// the MP4 comes back inline as base64 or, with delivery "uri", as a files/{id}:download URL).
const OMNI_VIDEO_MODEL = "gemini-omni-1.2-flash";   // admin V102.774: Google shut 1.1 on 2026-12-10 and routes it here
const OMNI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const OMNI_USD_PER_SECOND = 0.10;   // Clips Phase 5 · documented 720p price; the API reports no cost, so ai_usage books seconds × this as estCostUsd (admin.html's glcUsd uses the same figure)
function omniVideoBody(prompt, video) {
    const v = video || {};
    const aspect = v.aspectRatio === "16:9" ? "16:9" : "9:16";
    const resolution = ["360p", "720p", "1080p"].includes(v.resolution) ? v.resolution : "720p";
    const seconds = Math.min(10, Math.max(4, Math.round(Number(v.seconds) || 8)));
    return {
        model: OMNI_VIDEO_MODEL,
        input: String(prompt || "").trim() + "\n\nLength: about " + seconds + " seconds. Vertical " + aspect + " video for a phone screen.",
        response_format: { type: "video", aspect_ratio: aspect, resolution, delivery: "uri" },
        generation_config: { video_config: { task: "text_to_video" } },
        // background → the call returns at once with an id; the client polls (one 540 s request would
        // die at peak latency). store must stay on for GET /interactions/{id} to find it.
        background: !!v.background,
        store: true
    };
}
// Finds the first video part anywhere in an Interactions reply: {type:"video", data|uri, mime_type}
// inside steps[].content[] / outputs[], or the SDK-style output_video {data|uri}.
function omniFindVideo(node, depth) {
    depth = depth || 0;
    if (!node || typeof node !== "object" || depth > 8) return null;
    if (Array.isArray(node)) {
        for (const item of node) { const hit = omniFindVideo(item, depth + 1); if (hit) return hit; }
        return null;
    }
    const mime = node.mime_type || node.mimeType || "";
    const isVideo = node.type === "video" || mime.startsWith("video/");
    if (isVideo && ((typeof node.data === "string" && node.data.length > 100) || typeof node.uri === "string")) {
        return { data: typeof node.data === "string" ? node.data : "", uri: node.uri || "", mime: mime || "video/mp4" };
    }
    if (node.output_video && typeof node.output_video === "object") {
        const ov = node.output_video;
        if (ov.data || ov.uri) return { data: ov.data || "", uri: ov.uri || "", mime: ov.mime_type || ov.mimeType || "video/mp4" };
    }
    for (const key of Object.keys(node)) {
        if (key === "usage") continue;
        const hit = omniFindVideo(node[key], depth + 1);
        if (hit) return hit;
    }
    return null;
}
// files/{id} out of "…/v1beta/files/abc123:download?alt=media" or a bare "files/abc123".
function omniFileId(uri) {
    const m = String(uri || "").match(/files\/([A-Za-z0-9_-]+)/);
    return m ? m[1] : "";
}
function omniStatus(data) {
    return String((data && (data.status || data.state)) || "").toLowerCase();
}
// === Grand Line Clips (admin V102.306): the same clip through OpenRouter's video API ===
// POST /api/v1/videos → 202 { id, polling_url, status } · GET /api/v1/videos/{id} → { status, unsigned_urls[], usage.cost }
// · GET /api/v1/videos/{id}/content?index=0 (Authorization) → the MP4. Only the four models the admin can pick.
const OR_VIDEO_BASE = "https://openrouter.ai/api/v1/videos";
const OR_VIDEO_MODELS = { "google/veo-3.1-lite": 8, "kwaivgi/kling-v3.0-std": 15, "heygen/heygen-video-1": 15, "bytedance/seedance-2.5": 15 };
// Per-model limits from the OpenRouter model pages (checked 2026-10-21): HeyGen Video 1 renders 480p / 768p / 2K only — no
// 720p, which it rejected — and 5–15 s. Everyone else keeps 480p / 720p / 1080p and a 4 s floor.
const OR_VIDEO_RES = { "heygen/heygen-video-1": ["480p", "768p", "2K"] };
const OR_VIDEO_MIN = { "heygen/heygen-video-1": 5 };
function orVideoBody(model, prompt, video) {
    const v = video || {};
    const max = OR_VIDEO_MODELS[model] || 8, min = OR_VIDEO_MIN[model] || 4;
    const seconds = Math.min(max, Math.max(min, Math.round(Number(v.seconds) || 8)));
    const res = OR_VIDEO_RES[model] || ["480p", "720p", "1080p"];
    return {
        model,
        prompt: String(prompt || "").trim(),
        duration: seconds,
        resolution: res.includes(v.resolution) ? v.resolution : (res.includes("720p") ? "720p" : "768p"),
        aspect_ratio: v.aspectRatio === "16:9" ? "16:9" : "9:16",
        generate_audio: true
    };
}
function orVideoStatus(data) { return String((data && data.status) || "").toLowerCase(); }
function orVideoUrl(data, id) {
    const u = data && Array.isArray(data.unsigned_urls) && data.unsigned_urls[0];
    return u || (id ? `${OR_VIDEO_BASE}/${encodeURIComponent(id)}/content?index=0` : "");
}

/**
 * 🤖 AI Proxy Function (V89.19)
 * Handles: Gemini, OpenAI, Anthropic, OpenRouter, AI Studio, ThaiLLM, Typhoon, Cloud TTS, iApp Chinda TTS
 */
// V102.788: META_MODEL_API_KEY unbound until set in Secret Manager (docs/OWNER_ACTIONS.md MUSE-KEY); provider "meta" returns 503 while absent.
exports.callAIProxy = onRequest({ cors: true, secrets: ["ANTHROPIC_API_KEY", "OPENAI_API_KEY", "OPENROUTER_API_KEY", "GEMINI_API_KEY", "TYPHOON_API_KEY", "THAILLM_API_KEY", "JEV_AI_API_KEY", "IAPP_API_KEY", "PAXA_API_KEY", "PII_MASK_KEY"], timeoutSeconds: 540, memory: "512MiB" }, async (req, res) => { // V101.09: 300 -> 540, see postWithRetry
    try {
        // 1. Auth: Firebase ID token (replaces the public x-mlp-secret gate).
        const decoded = await verifyIdTokenFromHeader(req, res);
        if (!decoded) return; // 401 already sent
        const callerIsAdmin = isAdminToken(decoded);

        // 🔒 2026-12-16: an intern-page task — the server writes the prompt, model and reply size (intern-ai-tasks.js).
        // Stage 2: a non-admin can ONLY call a task; its own prompt is never served.
        if (req.body && typeof req.body.task === "string") {
            // stage 3: a translate task takes only text that is in the quiz / drug / disease document it names
            const notInDoc = await internAiTasks.fromDoc(admin.firestore(), req.body.task, req.body.input);
            if (notInDoc) return res.status(400).json({ error: notInDoc });
            const t = internAiTasks.build(req.body.task, req.body.input, req.body.visionData);
            if (t.error) return res.status(400).json({ error: t.error });
            req.body = t.body;
        } else if (!callerIsAdmin) {
            return res.status(403).json({ error: "This AI request is restricted to admins." });   // 403 as before for a non-admin naming another provider
        }

        const { provider, isJson, visionData, generationOptions = {}, feature, state, questions } = req.body;
        let { model } = req.body;
        // V100.51: accept stale clients without calling retired Google models.
        if (provider === "gemini" || provider === "gemini-aistudio") {
            const googleModelAliases = {
                'gemini-2.5-flash': 'gemini-3.6-flash',
                'gemini-3.5-flash': 'gemini-3.6-flash',
                'gemini-2.5-flash-lite': 'gemini-3.6-flash',
                'gemini-2.5-flash-image': 'gemini-nano-banana-3',
                'gemini-2.5-flash-image-preview': 'gemini-nano-banana-3',
                'gemini-3.1-flash-image-preview': 'gemini-nano-banana-3',
                'gemini-3.1-flash-image': 'gemini-nano-banana-3',   // V102.293: Nano Banana 2 deprecated 2026-10-06 → 2.1
                'gemini-nano-banana-2.1': 'gemini-nano-banana-3'    // V102.762: owner 15 Dec 2026 — the whole project on Nano Banana 3
            };
            model = googleModelAliases[model] || model;
        }
        let { prompt } = req.body;   // becomes the masked text for a 🔒 PDPA tag (below)
        if (!provider || (provider !== "cloud_tts" && provider !== "iapp_tts" && provider !== "iapp_ocr" && provider !== "paxa_tts" && provider !== "jev" && !prompt)) {
            return res.status(400).json({ error: "Missing provider or prompt" });
        }

        // 2. Role gate: non-admin (intern / anonymous LIFF) may only use Typhoon
        // translation — the single intern AI path (qtTranslateText). Blocks a
        // signed-in non-admin from running up GPT / Gemini / image-gen / TTS bills.
        if (!callerIsAdmin && provider !== "typhoon") {
            return res.status(403).json({ error: "This AI provider is restricted to admins." });
        }
        // 🔒 2026-12-16: a non-admin must be a registered intern (trusted link) and has a daily count — ai-intern-cap.js
        if (!callerIsAdmin) {
            const cap = await aiInternCap.take(admin.firestore(), decoded, new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" }));
            if (!cap.ok) return res.status(cap.status).json({ error: cap.error });
        }

        // V95.96: observability — record token usage on every SUCCESSFUL response via a
        // single interception of res.json (so we don't touch each provider branch).
        // Skips error payloads. Best-effort fire-and-forget — never blocks/breaks the reply.
        const _sendJson = res.json.bind(res);
        let usageProvider = provider; // V101.60: `gemini` 3.x is served by the Gemini API branch and recorded as such
        // 🔒 PDPA: a masked call gets the real text back here, on the server; its counts (never the names) ride on the reply and the usage record.
        let pii = null;
        res.json = (payload) => {
            if (pii) payload = piiMask.restoreReply(payload, pii, !!isJson, feature);   // shared case outputs keep the placeholders
            if (payload && !payload.error) {
                recordAiUsage(usageProvider, payload.model || model, payload.tokens, callerIsAdmin, feature, pii ? { ...(payload.usage || {}), pii: pii.counts } : (payload.usage || {}));
            }
            return _sendJson(payload);
        };

        // 🔒 PDPA name mask before AI (docs/features/pdpa-mask.md): for the listed feature tags, names, HN, ID card and phone numbers
        // become [ชื่อ1] / [HN1] / [เลขบัตร1] / [โทร1] before the provider sees the prompt. Fail closed: piiMask down or slower
        // than 10 s = no provider call, a 503 with the offline message.
        if (piiMask.FEATURES.includes(feature)) {
            if (typeof prompt !== "string" || !prompt.trim()) return res.status(400).json({ error: "Expected a text prompt" });
            try {
                pii = await piiMask.mask(prompt, { feature, key: process.env.PII_MASK_KEY, post: axios.post });
            } catch (e) {
                console.warn("piiMask failed, AI not sent:", e && e.message);
                return res.status(503).json({ error: piiMask.OFFLINE, piiOffline: true });
            }
            prompt = pii.text;
        }

        // Stale Nika tabs use the same Messages adapter as the current picker.
        if (callerIsAdmin && provider === 'anthropic') {
            if (typeof model !== 'string' || !model) return res.status(400).json({ error: 'Missing model' });
            const aliases = aiModelRegistry.adminClaudeAliases || {};
            if (Object.hasOwn(aliases, model)) model = aliases[model];
        }
        // V102.789: stale Nika tabs still holding retired Astra IDs route straight to gpt-6.3-astra.
        if (callerIsAdmin && provider === 'openai' && (model === 'gpt-6.2-astra' || model === 'gpt-6-astra')) {
            model = 'gpt-6.3-astra';
        }
        let registeredModel = aiModelRegistry.models.find(m => m.id === model);
        if (!registeredModel && provider === 'anthropic' && callerIsAdmin && !model.includes('haiku')) {
            if (!/opus|sonnet|^claude$/.test(model)) return res.status(400).json({ error: 'Unknown Claude model' });
            // The old unregistered path chose Opus for an Opus alias and Sonnet otherwise.
            // Keep that family choice, but never send 5.6 through the temperature-based Haiku path.
            model = model.includes('opus') ? 'claude-opus-5-6' : 'claude-sonnet-5-6';
            registeredModel = aiModelRegistry.models.find(m => m.id === model);
            if (!registeredModel) return res.status(400).json({ error: 'Claude registry unavailable' });
        }
        if (registeredModel && ['responses', 'messages'].includes(registeredModel.adapter)) {
            if (provider !== registeredModel.provider) return res.status(400).json({ error: 'Model/provider mismatch' });
            const result = await runModernAI({ model, prompt, isJson, visionData, generationOptions }, postWithRetry, process.env);
            return res.status(result.error ? 502 : 200).json(result);
        }

        // --- Google Cloud Text-to-Speech (Gemini TTS) ---
        if (provider === "cloud_tts") {
            const auth = new GoogleAuth({
                scopes: "https://www.googleapis.com/auth/cloud-platform",
            });
            const client = await auth.getClient();
            const token = await client.getAccessToken();

            const { ttsConfig = {} } = req.body;
            if (!ttsConfig.input || !ttsConfig.voice || !ttsConfig.audioConfig) {
                return res.status(400).json({ error: "Missing input, voice, or audioConfig for cloud_tts" });
            }

            const response = await postWithRetry("https://texttospeech.googleapis.com/v1/text:synthesize", ttsConfig, {
                headers: {
                    "Authorization": `Bearer ${token.token}`,
                    "x-goog-user-project": PROJECT_ID,
                    "Content-Type": "application/json"
                }
            });

            return res.json({
                audioContent: response.data.audioContent,
                mimeType: getAudioMimeType(ttsConfig.audioConfig.audioEncoding),
                model: ttsConfig.voice.modelName || model || "cloud_tts",
                provider: "cloud_tts"
            });
        }

        // --- V102.636: iApp Chinda TTS — the Thai voice of the 🎬 article clip (admin-only like every route but Typhoon).
        // The key lives only here (secret IAPP_API_KEY); the reply is MP3, sent back as base64 like cloud_tts. 0.02 IC per 100 characters.
        if (provider === "iapp_tts") {
            const t = String(req.body.text || "").trim();
            const voice = String(req.body.voice || "kaitom"), style = String(req.body.style || "neutral");
            if (!t || t.length > 1200) return res.status(400).json({ error: "Chinda text must be 1-1200 characters" });
            if (!["kaitom", "kaimook", "kaidang"].includes(voice)) return res.status(400).json({ error: "Unknown Chinda voice" });
            if (!["neutral", "friendly", "cheerful", "calm", "serious", "sad", "excited", "empathetic"].includes(style)) return res.status(400).json({ error: "Unknown Chinda style" });
            if (!process.env.IAPP_API_KEY) return res.status(500).json({ error: "iApp key unavailable" });
            const response = await postWithRetry("https://api.iapp.co.th/v3/store/audio/tts", { text: t, voice, style, format: "mp3" }, {
                headers: { apikey: process.env.IAPP_API_KEY, "Content-Type": "application/json" },
                responseType: "arraybuffer", timeout: 60000
            });
            return res.json({ audioContent: Buffer.from(response.data).toString("base64"), mimeType: "audio/mpeg", model: "chinda-tts", provider: "iapp_tts", usage: { characters: t.length } });
        }

        // --- V102.712: iApp OpenThai OCR Markdown — the admin reads a drug leaflet (PDF or a photo) in the Drug Codex editor.
        // Admin-only like every route but Typhoon; the key stays here (IAPP_API_KEY). A leaflet has no patient data. 0.15 IC per page.
        // The file comes as base64 (≤ 7 MB) and goes on as multipart "file"; only the Markdown text comes back, nothing is stored.
        if (provider === "iapp_ocr") {
            const b64 = String(req.body.fileBase64 || ""), mime = String(req.body.mimeType || "");
            const ext = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[mime];
            if (!ext) return res.status(400).json({ error: "OCR reads a PDF, JPEG, PNG or WebP file" });
            if (!b64 || b64.length > 9600000) return res.status(400).json({ error: "The file must be under 7 MB" });
            if (!process.env.IAPP_API_KEY) return res.status(500).json({ error: "iApp key unavailable" });
            const form = new FormData();
            form.append("file", new Blob([Buffer.from(b64, "base64")], { type: mime }), "leaflet." + ext);
            let r;
            try {
                r = await axios.post("https://api.iapp.co.th/v3/store/ocr/document/markdown", form, { headers: { apikey: process.env.IAPP_API_KEY }, timeout: 150000, maxBodyLength: Infinity, maxContentLength: Infinity });
            } catch (e) {
                const st = e.response && e.response.status, msg = { 413: "The file is over iApp's limit (50 MB / 100 pages)", 415: "iApp cannot read this file type", 422: "iApp could not read any page of this file", 401: "iApp key rejected", 503: "iApp is busy — try again in a minute" }[st];
                return res.status(st && st < 500 ? 400 : 502).json({ error: msg || ("iApp OCR failed" + (st ? " (" + st + ")" : "")) });
            }
            const d = r.data || {}, pages = (d.iapp && Number(d.iapp.page)) || (Array.isArray(d.pages) ? d.pages.length : 0);
            return res.json({ markdown: String(d.markdown || ""), pages, version: String(d.version || ""), model: "openthai-ocr-markdown", provider: "iapp_ocr", usage: { pages } });
        }

        // --- V102.674: Paxa Labs TTS — an optional third voice of the 🎬 Watch first story (admin-only like every route but Typhoon).
        // The key lives only here (secret PAXA_API_KEY, sent as a Bearer header); the reply is MP3, sent back as base64 like iapp_tts.
        // The model is fixed (paxa-tts-flash-v2: Thai / English / Mandarin); the voice id comes from Paxa's public GET /v1/voices list.
        // Story lines only — no personal data may be sent here (Paxa may keep inputs).
        if (provider === "paxa_tts") {
            const t = String(req.body.text || "").trim();
            const voice = String(req.body.voice || "").trim().toLowerCase();
            if (!t || t.length > 1200) return res.status(400).json({ error: "Paxa text must be 1-1200 characters" });
            if (!/^[a-z0-9_]{1,60}$/.test(voice)) return res.status(400).json({ error: "Unknown Paxa voice" });
            if (!process.env.PAXA_API_KEY) return res.status(500).json({ error: "Paxa key unavailable" });
            const response = await postWithRetry("https://api.paxalabs.com/v1/tts", { text: t, voice, model: "paxa-tts-flash-v2", format: "mp3" }, {
                headers: { Authorization: "Bearer " + process.env.PAXA_API_KEY, "Content-Type": "application/json" },
                responseType: "arraybuffer", timeout: 60000
            });
            const credits = Number((response.headers || {})["x-credits-charged"]);
            return res.json({ audioContent: Buffer.from(response.data).toString("base64"), mimeType: "audio/mpeg", model: "paxa-tts-flash-v2", provider: "paxa_tts", usage: { characters: t.length, credits: Number.isFinite(credits) ? credits : null } });
        }

        // Image models use the Images API, never the chat completion fallback.
        if (provider === "openai" && /^gpt-image-/.test(model)) {
            if (!['gpt-image-2.6-flare', 'gpt-image-2.6-sunburst', 'gpt-image-2.5-flare', 'gpt-image-2.5-sunburst'].includes(model)) {   // 2026-11-06: + 2.6 (released 11-04); 2.5 kept for old saved picks
                return res.status(400).json({ error: 'Unsupported image model' });
            }
            if (!process.env.OPENAI_API_KEY) return res.status(500).json({ error: 'OpenAI key unavailable' });
            if (visionData) return res.status(400).json({ error: 'This image route supports generation only' });
            const response = await axios.post('https://api.openai.com/v1/images/generations', {
                model, prompt, n: 1, size: '1024x1024', quality: 'medium'
            }, { headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, timeout: 240000 });
            const image = response.data.data?.[0]?.b64_json;
            if (!image) return res.status(502).json({ error: 'No image returned' });
            return res.json({ imageDataUrl: `data:image/png;base64,${image}`, model,
                usage: response.data.usage || null, tokens: response.data.usage?.total_tokens || 0 });
        }

        if (provider === "openai") {
            const apiKey = process.env.OPENAI_API_KEY;
            if (!apiKey) {
                return res.status(500).json({ error: "OPENAI_API_KEY is not configured on server." });
            }

            const actualModel = model.includes('gpt-5') ? model : (model.includes('gpt-4') ? 'gpt-5.4-mini' : model);

            // Ensure 'json' is in prompt for OpenAI if isJson is true (V89.15)
            let tailoredPrompt = prompt;
            if (isJson && !prompt.toLowerCase().includes("json") && !actualModel.includes('o1')) {
                tailoredPrompt += "\n\n(Respond in strictly valid JSON format)";
            }

            // 2026-08-13: this was hardcoded to 4096 regardless of isJson or the caller's
            // generationOptions.maxOutputTokens — every other provider branch (Gemini,
            // Anthropic, OpenRouter) honors it, this one silently didn't. A large structured
            // job (e.g. quiz_analyzer's 32768 request for a full-quiz Specialist/Audit run)
            // got cut off mid-JSON by OpenAI itself at 4096, which the client then mislabeled
            // as "Model returned prose instead of JSON" — same failure mode as the Claude/
            // Gemini truncation bugs already fixed, just never patched for GPT. 32768 cap
            // matches Gemini's (both cover the same quiz-analysis use case).
            const openaiMaxTokens = Math.min(
                Math.max(Number(generationOptions && generationOptions.maxOutputTokens) || 4096, 1024),
                32768
            );
            const body = {
                model: actualModel,
                messages: [{ role: "user", content: tailoredPrompt }],
                response_format: (isJson && !actualModel.includes('o1')) ? { type: "json_object" } : undefined,
                temperature: (actualModel.includes('o1') || actualModel.includes('gpt-5.4')) ? undefined : 0.7,
                // 2026-05-25: GPT-5.x family also requires `max_completion_tokens` (same as o1/o3).
                // The proxy rewrites legacy `gpt-4*` → `gpt-5.4-mini` at line ~336, so anything
                // gpt-4 from the client lands here as gpt-5.x and would 400 with `max_tokens`.
                [(actualModel.includes('o1') || actualModel.includes('gpt-5')) ? 'max_completion_tokens' : 'max_tokens']: openaiMaxTokens
            };

            const response = await postWithRetry("https://api.openai.com/v1/chat/completions", body, {
                headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" }
            });

            return res.json({ text: response.data.choices[0].message.content, tokens: response.data.usage.total_tokens, model: response.data.model || actualModel, requestedModel: model });
        }

        // V101.60: Vertex AI in this project's region does not host Gemini 3.x (see the V94.16 note in
        // resolveGoogleGeminiModel), and every current chip is 3.x. The proxy used to answer 404 so the
        // browser re-sent the prompt to generativelanguage.googleapis.com with a key from localStorage —
        // billed, but never recorded in ai_usage. Serve those here through the Gemini API branch below
        // with GEMINI_API_KEY instead, recorded as `gemini-aistudio`. Vertex keeps any non-3.x model.
        const geminiApiModel = provider === "gemini" && model !== "gemini-3.8-flash" && resolveGoogleGeminiModel(model).startsWith("gemini-3.")
            ? resolveGoogleGeminiModel(model) : null;
        if (geminiApiModel) usageProvider = "gemini-aistudio";

        // --- 🟣 Google Vertex AI (Gemini Multimodal / Vision) ---
        if (provider === "gemini" && model !== "gemini-3.8-flash" && !geminiApiModel) {
            const auth = new GoogleAuth({ scopes: "https://www.googleapis.com/auth/cloud-platform" });
            const client = await auth.getClient();
            const token = await client.getAccessToken();

            const actualModelName = resolveGoogleGeminiModel(model);

            // V93.95: Gemini on Vertex AI must use the :generateContent endpoint. The
            // :predict / :rawPredict API rejects Gemini models with HTTP 400 ("Gemini
            // cannot be accessed through Vertex Predict/RawPredict API"). The request
            // body and response shape differ accordingly: contents/generationConfig at
            // the top level (not wrapped in instances/parameters), and candidates are
            // returned directly on the response (not under a predictions[] array).
            const endpoint = `https://${REGION}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${REGION}/publishers/google/models/${actualModelName}:generateContent`;

            const parts = [{ text: prompt }];
            if (visionData) {
                const b64 = visionData.image_base64.includes('base64,') ? visionData.image_base64.split('base64,')[1] : visionData.image_base64;
                parts.push({
                    inlineData: {
                        mimeType: visionData.image_mimetype || "image/png",
                        data: b64
                    }
                });
            }

            const response = await postWithRetry(endpoint, {
                contents: [{ role: "user", parts: parts }],
                generationConfig: {
                    temperature: 0.2,
                    // 2048 starved structured JSON outputs (e.g. grammar analysis) into
                    // mid-string truncation — gemini-2.5 thinking tokens count against
                    // this budget. 8192 is an ample default, but a large job (e.g. a
                    // 25-question Quiz Analysis with full Thai rewrites) still overruns
                    // it and truncates mid-JSON, which the client mislabels as "prose
                    // instead of JSON". Honor an explicit generationOptions.maxOutputTokens
                    // (capped for cost), mirroring the anthropic branch.
                    maxOutputTokens: Math.min(
                        Math.max(Number(generationOptions && generationOptions.maxOutputTokens) || 8192, 1024),
                        32768
                    ),
                    // Disable thinking for flash — these are structured extraction tasks,
                    // not reasoning-heavy, and thinking tokens otherwise eat the output
                    // budget. thinkingBudget:0 is flash-only; gemini-2.5-pro cannot
                    // disable thinking (it has a floor), so pro is left untouched.
                    ...(actualModelName.includes('flash') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
                    ...(isJson ? { responseMimeType: "application/json" } : {})
                }
            }, {
                headers: { "Authorization": `Bearer ${token.token}`, "Content-Type": "application/json" }
            });

            const text = response.data.candidates[0].content.parts[0].text;
            const tokens = response.data.usageMetadata?.totalTokenCount || 0;
            return res.json({ text: text, tokens: tokens, model: actualModelName });
        }

        // --- 🔵 Typhoon Vision + Text Support (V87.24.1 / V93.04 split) ---
        if (provider === "typhoon") {
            const apiKey = process.env.TYPHOON_API_KEY;
            if (!apiKey) return res.status(500).json({ error: "TYPHOON_API_KEY is not configured on server. Set with `firebase functions:secrets:set TYPHOON_API_KEY` then redeploy callAIProxy." });
            // Ensure 'json' is in prompt for Typhoon if isJson is true (V89.15)
            let tailoredPromptT = prompt;
            if (isJson && !prompt.toLowerCase().includes("json")) {
                tailoredPromptT += "\n\n(Respond in strictly valid JSON format)";
            }

            // V93.04: split model + content shape on visionData presence.
            // The previous unconditional vision shape — model `typhoon-v2.5-vision-instruct`
            // + `content: [{type:"text",text}]` array — was rejected by api.opentyphoon.ai
            // with HTTP 400 when no image was attached (V93.x quiz translation + admin
            // pre-translate Phase 1 both hit this). Text path now uses the 30B text model
            // with a plain string content field; vision path keeps the array shape.
            // V101.21: api.opentyphoon.ai no longer lists typhoon-v2.5-vision-instruct
            // (GET /v1/models on 2026-09-23 returns typhoon-v2.5-30b-a3b-instruct,
            // typhoon-ocr / typhoon-ocr-v1.5 / typhoon-ocr-preview and the ASR models),
            // so every visionData call 400'd — the first real "Fill from image" hit it.
            // Vision is now two steps: Typhoon OCR (a document VLM, strong on Thai)
            // reads the image into text, then the text model answers the caller's
            // prompt over that text. Same response shape, plus ocrModel / ocrText.
            const isVision = !!visionData;
            const textModel = (model && !model.includes('vision') && !model.includes('ocr')) ? model : "typhoon-v2.5-30b-a3b-instruct";
            const ocrModel = (model && model.includes('ocr')) ? model : "typhoon-ocr-v1.5";
            const typhoonHeaders = { headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" } };
            let promptForText = tailoredPromptT;
            let ocrText = null;
            let ocrTokens = 0;
            if (isVision) {
                const ocr = await postWithRetry('https://api.opentyphoon.ai/v1/chat/completions', {
                    model: ocrModel,
                    messages: [{
                        role: "user",
                        content: [
                            { type: "text", text: "Below is an image of a document page. Return the plain text representation of this document as if you were reading it naturally, as markdown. Keep every Thai and English word exactly as printed, keep tables as markdown tables, and do not summarise, translate or add anything." },
                            { type: "image_url", image_url: { url: `data:${visionData.image_mimetype};base64,${visionData.image_base64}` } }
                        ]
                    }],
                    max_tokens: 8192,
                    temperature: 0.1
                }, typhoonHeaders);
                ocrText = String(ocr.data?.choices?.[0]?.message?.content || "").trim();
                ocrTokens = ocr.data?.usage?.total_tokens || 0;
                if (!ocrText) return res.status(502).json({ error: `Typhoon OCR (${ocrModel}) returned no text for the image.`, ocrModel });
                promptForText = tailoredPromptT + "\n\n=== TEXT READ FROM THE IMAGE (OCR) ===\n" + ocrText.slice(0, 20000) + "\n=== END OF IMAGE TEXT ===";
            }

            const body = {
                model: textModel,
                messages: [{ role: "user", content: promptForText }],
                response_format: isJson ? { type: "json_object" } : undefined,
                // No explicit cap previously → api.opentyphoon.ai's low default truncated
                // long JSON (e.g. a 29-question quiz translation), which the client then
                // reported as "JSON parse failed". Honor generationOptions.maxOutputTokens
                // (capped for cost), mirroring the anthropic/gemini branches.
                max_tokens: Math.min(
                    Math.max(Number(generationOptions && generationOptions.maxOutputTokens) || 8192, 1024),
                    16384
                ),
                temperature: 0.2
            };

            const response = await postWithRetry('https://api.opentyphoon.ai/v1/chat/completions', body, typhoonHeaders);

            return res.json({
                text: response.data.choices[0].message.content,
                tokens: (response.data.usage?.total_tokens || 0) + ocrTokens,
                model: textModel,
                ...(isVision ? { ocrModel, ocrText } : {})
            });
        }

        // --- 🟤 ThaiLLM OpenThaiGPT (Phase 1: Intelligence Translate) ---
        if (provider === "thaillm") {
            const apiKey = process.env.THAILLM_API_KEY;
            if (!apiKey) return res.status(500).json({ error: "ThaiLLM API Key not configured on server." });

            let tailoredPrompt = prompt;
            if (isJson && !prompt.toLowerCase().includes("json")) {
                tailoredPrompt += "\n\n(Respond in strictly valid JSON format)";
            }

            const modelName = model && model.startsWith("thaillm") ? "/model" : (model || "/model");
            const response = await postWithRetry("https://thaillm.or.th/api/openthaigpt/v1/chat/completions", {
                model: modelName,
                messages: [{ role: "user", content: tailoredPrompt }],
                max_tokens: isJson ? 4096 : 2048,
                temperature: 0.3
            }, {
                headers: { "apikey": apiKey, "Content-Type": "application/json" }
            });

            return res.json({
                text: response.data?.choices?.[0]?.message?.content || "",
                tokens: response.data?.usage?.total_tokens || 0,
                model: modelName
            });
        }

        // --- 🔴 Anthropic (legacy Haiku) (V87.54) ---
        if (provider === "anthropic") {
            const apiKey = process.env.ANTHROPIC_API_KEY;
            if (!apiKey) return res.status(500).json({ error: "Anthropic API Key not configured on server." });

            // Only legacy Haiku aliases reach this endpoint from Nika.
            const actualModel = "claude-haiku-4-5";

            // If isJson is true, we must NOT use response_format for Claude. 
            // Instead, we ensure the prompt includes JSON instructions.
            let tailoredPrompt = prompt;
            if (isJson && !prompt.toLowerCase().includes("json")) {
                tailoredPrompt += "\n\nIMPORTANT: Respond strictly in valid JSON format.";
            }

            // Claude's hardcoded 4096 truncated long JSON responses (e.g. the Thai
            // quiz analysis with multiple rewritten questions), producing invalid
            // JSON the client then surfaced as "prose instead of JSON". Gemini
            // already gets 8192 — match that as the floor and honor an explicit
            // generationOptions.maxOutputTokens (capped for cost safety). Claude 4.x
            // supports far more, so 8192 default / 16384 cap is well within limits.
            const anthropicMaxTokens = Math.min(
                Math.max(Number(generationOptions && generationOptions.maxOutputTokens) || 8192, 1024),
                16384
            );
            const response = await postWithRetry('https://api.anthropic.com/v1/messages', {
                model: actualModel,
                max_tokens: anthropicMaxTokens,
                messages: [{ role: "user", content: visionData ? [
                    { type: 'text', text: tailoredPrompt },
                    { type: 'image', source: { type: 'base64', media_type: visionData.image_mimetype || visionData.mimeType || 'image/png', data: (visionData.image_base64 || visionData.base64).replace(/^data:[^;]+;base64,/, '') } }
                ] : tailoredPrompt }],
                temperature: 0.7
            }, {
                headers: { 
                    "x-api-key": apiKey, 
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json" 
                }
            });

            return res.json({ 
                text: response.data.content[0].text, 
                tokens: (response.data.usage.input_tokens + response.data.usage.output_tokens) || 0,
                model: actualModel
            });
        }

        // --- ♾️ Meta Model API, direct (admin V102.776): Muse Image 2 · Muse Video 2 — admin-only by the role gate above ---
        if (provider === "meta") {
            const out = await metaModel.handle({ axios, apiKey: process.env.META_MODEL_API_KEY, model, prompt, visionData, generationOptions });
            return out.pending ? _sendJson(out.json) : res.status(out.status).json(out.json);   // a poll tick writes no usage row
        }

        // --- 🎬 Grand Line Clips: OpenRouter video (admin V102.306) — Veo 3.1 Lite · Kling 3.0 Std · HeyGen Video 1 · Seedance 2.5 ---
        // Same two calls as Omni below: submit → { pending, interactionId } · poll → { pending } or the clip. Submit is a plain
        // axios.post (a retried submit would be a second paid render); the MP4 is fetched here because the content URL needs the key.
        if (provider === "openrouter" && generationOptions && generationOptions.video && OR_VIDEO_MODELS[String(model || "")]) {
            const apiKey = process.env.OPENROUTER_API_KEY;
            if (!apiKey) return res.status(500).json({ error: "OPENROUTER_API_KEY is not configured on server." });
            const video = generationOptions.video || {};
            const orHeaders = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };
            const startedAt = Date.now();
            let data;
            try {
                if (video.state === "poll") {
                    if (!video.interactionId) return res.status(400).json({ error: "Missing interactionId for the clip poll." });
                    data = (await axios.get(`${OR_VIDEO_BASE}/${encodeURIComponent(video.interactionId)}`, { headers: orHeaders, timeout: 30000 })).data;
                } else {
                    data = (await axios.post(OR_VIDEO_BASE, orVideoBody(model, prompt, video), { headers: orHeaders, timeout: 60000 })).data;
                }
            } catch (err) {
                const head = JSON.stringify(err.response?.data || err.message || "").slice(0, 300);
                return res.status(err.response?.status === 400 ? 400 : 502).json({ error: `OpenRouter video ${video.state === "poll" ? "poll" : "submit"} failed (${err.response?.status || "no response"}): ${head}`, model });
            }
            const status = orVideoStatus(data);
            if (status !== "completed") {
                if (/fail|cancel|expire|error/.test(status) || data?.error) {
                    return res.status(502).json({ error: `OpenRouter video ${status || "error"}: ${JSON.stringify(data?.error || data).slice(0, 300)}`, model, interactionId: data?.id || video.interactionId || null });
                }
                return _sendJson({ pending: true, status: status || "pending", interactionId: data?.id || video.interactionId || null, model });
            }
            const bin = await axios.get(orVideoUrl(data, data.id || video.interactionId), { headers: { Authorization: `Bearer ${apiKey}` }, responseType: "arraybuffer", timeout: 120000, maxContentLength: 60 * 1024 * 1024 });
            const mime = String(bin.headers["content-type"] || "video/mp4").split(";")[0];
            const cost = Number(data.usage && data.usage.cost);
            return res.json({
                videoDataUrl: `data:${mime};base64,${Buffer.from(bin.data).toString("base64")}`,
                seconds: Math.min(OR_VIDEO_MODELS[model] || 8, Math.max(4, Math.round(Number(video.seconds) || 8))),
                costUsd: Number.isFinite(cost) ? cost : null,
                tokens: 0,
                usage: { inputTokens: null, outputTokens: null, totalTokens: null, costUsd: Number.isFinite(cost) ? cost : null },   // Clips Phase 5
                latencyMs: Date.now() - startedAt,
                interactionId: data.id || video.interactionId || null,
                model
            });
        }

        // --- 🎬 Grand Line Clips: Gemini Omni Flash video (admin V102.288) ---
        // Admin-only by the role gate above. Two short calls instead of one long one:
        //   generationOptions.video = { aspectRatio, resolution, seconds, state: "submit" }  → { pending, interactionId } or the clip
        //   generationOptions.video = { state: "poll", interactionId }                       → { pending } or the clip
        // The submit is a plain axios.post, NOT postWithRetry: a retried submit would be a second paid render.
        if (provider === "gemini-aistudio" && /^gemini-omni/.test(String(model || ""))) {
            const apiKey = process.env.GEMINI_API_KEY;
            if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY is not configured on server." });
            const video = (generationOptions && generationOptions.video) || {};
            const omniHeaders = { "x-goog-api-key": apiKey, "Content-Type": "application/json" };
            const startedAt = Date.now();
            let data;
            try {
                if (video.state === "poll") {
                    if (!video.interactionId) return res.status(400).json({ error: "Missing interactionId for the clip poll." });
                    data = (await axios.get(`${OMNI_API_BASE}/interactions/${encodeURIComponent(video.interactionId)}`, { headers: omniHeaders, timeout: 30000 })).data;
                } else {
                    data = (await axios.post(`${OMNI_API_BASE}/interactions`, omniVideoBody(prompt, { ...video, background: true }), { headers: omniHeaders, timeout: 120000 })).data;
                }
            } catch (err) {
                const head = JSON.stringify(err.response?.data || err.message || "").slice(0, 300);
                return res.status(err.response?.status === 400 ? 400 : 502).json({ error: `Omni video ${video.state === "poll" ? "poll" : "submit"} failed (${err.response?.status || "no response"}): ${head}`, model: OMNI_VIDEO_MODEL });
            }
            const status = omniStatus(data);
            const found = omniFindVideo(data);
            if (!found) {
                if (/fail|cancel|error|reject|block/.test(status) || data?.error) {
                    return res.status(502).json({ error: `Omni video ${status || "error"}: ${JSON.stringify(data?.error || data).slice(0, 300)}`, model: OMNI_VIDEO_MODEL, interactionId: data?.id || video.interactionId || null });
                }
                // Not done yet — no usage row for a poll tick (bypass the res.json interception).
                return _sendJson({ pending: true, status: status || "in_progress", interactionId: data?.id || video.interactionId || null, model: OMNI_VIDEO_MODEL });
            }
            let b64 = found.data || "";
            let mime = found.mime || "video/mp4";
            if (!b64 && found.uri) {
                const fileId = omniFileId(found.uri);
                if (!fileId) return res.status(502).json({ error: `Omni video returned an unreadable file uri: ${String(found.uri).slice(0, 200)}`, model: OMNI_VIDEO_MODEL });
                // Files API: wait for ACTIVE (bounded), then download the MP4 and hand it over as base64 —
                // the browser cannot fetch it itself because the download needs the API key.
                let fileState = "";
                for (let i = 0; i < 30; i++) {
                    const meta = (await axios.get(`${OMNI_API_BASE}/files/${fileId}`, { headers: { "x-goog-api-key": apiKey }, timeout: 20000 })).data || {};
                    fileState = String(meta.state || "ACTIVE").toUpperCase();
                    if (fileState === "ACTIVE") { mime = meta.mimeType || mime; break; }
                    if (fileState === "FAILED") return res.status(502).json({ error: "Omni video file processing FAILED.", model: OMNI_VIDEO_MODEL });
                    await new Promise(r => setTimeout(r, 5000));
                }
                if (fileState !== "ACTIVE") return _sendJson({ pending: true, status: "file_" + fileState.toLowerCase(), interactionId: data?.id || video.interactionId || null, model: OMNI_VIDEO_MODEL });
                const bin = await axios.get(`${OMNI_API_BASE}/files/${fileId}:download?alt=media`, { headers: { "x-goog-api-key": apiKey }, responseType: "arraybuffer", timeout: 120000, maxContentLength: 40 * 1024 * 1024 });
                b64 = Buffer.from(bin.data).toString("base64");
            }
            const u = data.usage || {};
            const totalTokens = Number(u.total_tokens ?? u.totalTokens ?? u.total_token_count) || 0;
            const omniSeconds = Math.min(10, Math.max(4, Math.round(Number(video.seconds) || 8)));
            return res.json({
                videoDataUrl: `data:${mime};base64,${b64}`,
                seconds: omniSeconds,
                tokens: totalTokens,
                usage: { inputTokens: Number(u.input_tokens ?? u.inputTokens) || null, outputTokens: Number(u.output_tokens ?? u.outputTokens) || null, totalTokens: totalTokens || null, estCostUsd: Math.round(omniSeconds * OMNI_USD_PER_SECOND * 10000) / 10000 },   // Clips Phase 5
                latencyMs: Date.now() - startedAt,
                interactionId: data.id || video.interactionId || null,
                model: OMNI_VIDEO_MODEL
            });
        }

        // --- 🟡 Google AI Studio (Gemini Generative Language API — image gen via Nano Banana) ---
        // V92.70: New default for Case Card + Goldenweek after OpenRouter started returning 500.
        // Uses GEMINI_API_KEY from https://aistudio.google.com/api-keys (project-bound to intern-port-edfa7).
        if (provider === "gemini-aistudio" || (provider === "gemini" && model === "gemini-3.8-flash") || geminiApiModel) {
            const apiKey = process.env.GEMINI_API_KEY;
            if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY is not configured on server." });

            const asModel = geminiApiModel || model || "gemini-nano-banana-3";   // V102.762: default Nano Banana 3
            const isImageRequest = /image|nano-banana/i.test(asModel);   // V102.293: the 2.1 id has no "image" in it
            const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${asModel}:generateContent?key=${apiKey}`;

            // V96.01: image-to-image editing — when visionData carries a base image,
            // attach it as an inlineData part so the model EDITS the supplied image
            // instead of generating from text alone (Drug Codex PK Visual "Refine").
            // Tolerate both visionData shapes used in this proxy: {image_base64,
            // image_mimetype} (Vertex branch convention) and {base64,mimeType}.
            const asParts = [{ text: prompt }];
            const asRawB64 = visionData && (visionData.image_base64 || visionData.base64);
            if (asRawB64) {
                const asB64 = asRawB64.includes("base64,") ? asRawB64.split("base64,")[1] : asRawB64;
                asParts.push({
                    inlineData: {
                        mimeType: (visionData.image_mimetype || visionData.mimeType || "image/png"),
                        data: asB64
                    }
                });
            } else if (visionData && visionData.imageUrl) {
                // V102.56: manga 8-bit avatar — the admin page sends the intern's LINE
                // pictureUrl and the picture is fetched HERE, because a browser cannot read
                // profile.line-scdn.net pixels (no CORS). Admin only, LINE hosts only, no
                // redirects, 5 MB cap: the proxy must never fetch an arbitrary URL.
                let pic = null;
                try { pic = new URL(String(visionData.imageUrl)); } catch (e) { pic = null; }
                if (!callerIsAdmin || !pic || pic.protocol !== "https:" || !/^(profile|obs|sprofile)\.line-scdn\.net$/.test(pic.hostname)) {
                    return res.status(400).json({ error: "imageUrl is accepted only for a LINE profile picture, from an admin." });
                }
                const picRes = await axios.get(pic.href, { responseType: "arraybuffer", timeout: 15000, maxRedirects: 0, maxContentLength: 5 * 1024 * 1024 });
                asParts.push({
                    inlineData: {
                        mimeType: String(picRes.headers["content-type"] || "image/jpeg").split(";")[0],
                        data: Buffer.from(picRes.data).toString("base64")
                    }
                });
            }
            const textConfig = {
                ...(isJson ? { responseMimeType: "application/json" } : {}),
                maxOutputTokens: Math.min(32768, Math.max(1, Number(generationOptions?.maxOutputTokens) || 8192)),
                ...((asModel === "gemini-3.8-flash" || asModel === "gemini-4-argon" || asModel === "gemini-4-carbon" || asModel === "gemini-4-neon" || asModel === "gemini-helium" || asModel === "gemini-4-hydrogen") ? { thinkingConfig: { thinkingLevel: "low" } } : {})   // V102.365: Argon defaults to medium — keep the same low effort · V102.689: + Carbon
            };
            const body = {
                contents: [{ parts: asParts }],
                generationConfig: isImageRequest ? { responseModalities: ["IMAGE", "TEXT"] } : textConfig
            };
            const startedAt = Date.now();

            const response = await postWithRetry(endpoint, body, {
                headers: { "Content-Type": "application/json" }
            });

            if (isImageRequest) {
                const parts = response.data?.candidates?.[0]?.content?.parts || [];
                const inline = parts.find(p => p?.inlineData?.data);
                if (!inline) {
                    return res.status(502).json({
                        error: `AI Studio ${asModel} returned no image data.`,
                        details: { partsCount: parts.length, candidatesCount: response.data?.candidates?.length || 0 }
                    });
                }
                const mime = inline.inlineData.mimeType || "image/png";
                return res.json({
                    imageDataUrl: `data:${mime};base64,${inline.inlineData.data}`,
                    text: parts.find(p => p?.text)?.text || "",
                    tokens: response.data?.usageMetadata?.totalTokenCount || 0,
                    model: asModel
                });
            }

            const candidate = response.data?.candidates?.[0];
            const textOut = (candidate?.content?.parts || []).filter(p => p?.text && !p.thought).map(p => p.text).join("");
            const finishReason = candidate?.finishReason || null;
            const usage = response.data?.usageMetadata || {};
            let jsonValid = null;
            if (isJson) {
                try { JSON.parse(textOut); jsonValid = true; } catch (_) { jsonValid = false; }
            }
            const metrics = {
                model: response.data?.modelVersion || asModel,
                tokens: usage.totalTokenCount ?? null,
                usage: {
                    inputTokens: usage.promptTokenCount ?? null,
                    outputTokens: usage.candidatesTokenCount ?? null,
                    thinkingTokens: usage.thoughtsTokenCount ?? null,
                    totalTokens: usage.totalTokenCount ?? null
                },
                latencyMs: Date.now() - startedAt,
                finishReason,
                jsonValid
            };
            if (!textOut || (finishReason && finishReason !== "STOP") || jsonValid === false) {
                return res.status(502).json({
                    error: `AI Studio response incomplete or invalid (${finishReason || "no output"}).`,
                    ...metrics
                });
            }
            return res.json({ text: textOut, ...metrics });
        }

        // --- 🟢 OpenRouter (multi-model aggregator) ---
        if (provider === "openrouter") {
            const apiKey = process.env.OPENROUTER_API_KEY;
            if (!apiKey) return res.status(500).json({ error: "OPENROUTER_API_KEY is not configured on server." });

            let tailoredPrompt = prompt;
            if (isJson && !prompt.toLowerCase().includes("json")) {
                tailoredPrompt += "\n\n(Respond in strictly valid JSON format)";
            }

            // Normalize Together-format Llama names to OpenRouter format
            let orModel = model || "openai/gpt-4o-mini";
            if (orModel.includes('Llama-3.3') || orModel.includes('llama-3.3')) orModel = "meta-llama/llama-3.3-70b-instruct";
            else if (orModel.includes('Llama-3.1') || orModel.includes('llama-3.1')) orModel = "meta-llama/llama-3.1-70b-instruct";

            // V101.53: OpenRouter's Image API (POST /api/v1/images — synchronous, data[].b64_json,
            // takes aspect_ratio; docs: openrouter.ai/docs/features/multimodal/image-generation).
            // Used when the caller opts in with generationOptions.imageApi — image-only models such as
            // bytedance-seed/seedream-5-0-lite and meta/muse-image. The chat/completions image path
            // below stays as it was for the existing image models.
            if (generationOptions && generationOptions.imageApi) {
                const aspect = String(generationOptions.aspectRatio || "");
                const imgBody = { model: orModel, prompt, n: 1, ...(/^\d{1,2}:\d{1,2}$/.test(aspect) ? { aspect_ratio: aspect } : {}) };
                const imgResp = await postWithRetry("https://openrouter.ai/api/v1/images", imgBody, {
                    headers: {
                        "Authorization": `Bearer ${apiKey}`,
                        "Content-Type": "application/json",
                        "HTTP-Referer": "https://mlpditto.github.io",
                        "X-Title": "INTERN-PORT"
                    }
                });
                const first = Array.isArray(imgResp.data?.data) ? imgResp.data.data[0] : null;
                if (!first || !first.b64_json) {
                    return res.status(502).json({
                        error: `OpenRouter ${orModel} returned no image data.`,
                        details: { count: Array.isArray(imgResp.data?.data) ? imgResp.data.data.length : 0 }
                    });
                }
                return res.json({
                    imageDataUrl: `data:${first.media_type || "image/png"};base64,${first.b64_json}`,
                    text: "",
                    tokens: imgResp.data.usage?.total_tokens || 0,
                    model: orModel,
                    usage: { costUsd: imgResp.data.usage?.cost ?? null, totalTokens: imgResp.data.usage?.total_tokens ?? null }
                });
            }

            // V92.46: detect image-generation models (e.g. openai/gpt-5.4-image-2,
            // google/gemini-2.5-flash-image-preview). Image models accept the same
            // chat.completions endpoint but require modalities:["image","text"] and
            // return base64 data URLs in choices[0].message.images[].image_url.url
            const requestedModalities = Array.isArray(req.body?.generationOptions?.modalities)
                ? req.body.generationOptions.modalities
                : null;
            const isImageRequest = (requestedModalities && requestedModalities.includes("image"))
                || /(^|\/|-)image(-|\d|$)/i.test(orModel);

            // V96.47: honor generationOptions.maxOutputTokens (default 8192),
            // matching the Gemini + Anthropic branches. The old hard 4096 truncated large
            // JSON outputs (e.g. a whole-quiz Analyze/Audit) mid-object → the client
            // surfaced it as "prose instead of JSON". Applies to every OpenRouter model
            // (Llama, Xiaomi MiMo, …).
            // V101.05: cap raised 16384 → 32768 to match the OpenAI/Gemini branches —
            // AI Curate asks for 32768 (27 questions × bilingual reasons + evidence) and
            // the old cap cut the JSON mid-object for the new Qwen/DeepSeek chips.
            const orMaxTokens = Math.min(
                Math.max(Number(generationOptions && generationOptions.maxOutputTokens) || 8192, 1024),
                32768
            );
            // V101.28: DeepSeek V4.x / Qwen 3.8 are hybrid-thinking models and OpenRouter
            // lets them reason at will when no `reasoning` is sent. Reasoning tokens count
            // against max_tokens, so Quiz Compare (answer ≈ 10 tokens) burned the whole
            // 8192 cap thinking and came back `finish_reason: length` with empty content —
            // twice, ~60s each (functions:log 2026-09-23 17:18/17:19). effort "low" = ~20%
            // of max_tokens for thinking, same setting modern-ai.js gives OpenAI/Anthropic.
            // V101.31: effort "low" did nothing for Qwen — Alibaba's endpoint lists `reasoning`
            // but not `reasoning_effort` (openrouter.ai/api/v1/models/qwen/qwen3.8-flash/endpoints),
            // and the very next Compare logged "8192 output tokens (8192 reasoning)". Qwen thinking
            // models take `reasoning.max_tokens` → thinking_budget, so send a token budget there
            // (20% of the cap, floor 1024); DeepSeek keeps effort "low". The two fields are
            // mutually exclusive on OpenRouter, so it is one or the other per vendor.
            // V101.51: xAI Grok (x-ai/grok-4.7) reasons by default at "high" and OpenRouter marks
            // reasoning `mandatory: true` (openrouter.ai/api/v1/models/x-ai/grok-4.7/endpoints lists
            // both `reasoning` and `reasoning_effort`) — without a budget it would spend max_tokens
            // thinking like DeepSeek did in V101.28. It takes the same `effort: "low"` as DeepSeek.
            // V102.432: Moonshot Kimi K3.1 Pro is a reasoning model too (OpenRouter lists `reasoning` + `reasoning_effort`) — same effort "low" as DeepSeek / Grok.
            const orIsQwen = /^qwen\//i.test(orModel);
            // V102.642: Thinking Machines Inkling 2 Small reasons too (endpoints list `reasoning` + `reasoning_effort`) — effort "low" probed 2026-11-15.
            const orReasoningCapable = !isImageRequest && (orIsQwen || /^(deepseek|x-ai|moonshotai|thinkingmachines)\//i.test(orModel));
            const orReasoning = orIsQwen
                ? { max_tokens: Math.max(1024, Math.floor(orMaxTokens * 0.2)), exclude: true }
                : { effort: "low", exclude: true };
            // V101.70: attach the caller's image. This branch used to send the prompt only, so every
            // OpenRouter text model (Qwen, DeepSeek, Grok) answered about an image it never saw — Qwen
            // 3.8 Flash replied "No image was provided in this request."; the rest invented Thai text
            // (vision smoke 2026-09-25). A text-only model (DeepSeek V4) now fails loudly on
            // OpenRouter instead. Image-generation requests keep the prompt-only shape.
            const orImage = !isImageRequest ? imagePart(visionData) : null;
            const orContent = orImage
                ? [{ type: "text", text: tailoredPrompt }, { type: "image_url", image_url: { url: `data:${orImage.mime};base64,${orImage.data}` } }]
                : tailoredPrompt;
            const body = {
                model: orModel,
                messages: [{ role: "user", content: orContent }],
                ...(isJson ? { response_format: { type: "json_object" } } : {}),
                ...(isImageRequest ? { modalities: ["image", "text"] } : {}),
                ...(orReasoningCapable ? { reasoning: orReasoning } : {}),
                temperature: 0.7,
                max_tokens: orMaxTokens
            };

            const response = await postWithRetry("https://openrouter.ai/api/v1/chat/completions", body, {
                headers: {
                    "Authorization": `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                    "HTTP-Referer": "https://mlpditto.github.io",
                    "X-Title": "INTERN-PORT"
                }
            });

            if (isImageRequest) {
                const message = response.data?.choices?.[0]?.message || {};
                const firstImage = Array.isArray(message.images) ? message.images[0] : null;
                const imageDataUrl = firstImage?.image_url?.url || "";
                if (!imageDataUrl) {
                    return res.status(502).json({
                        error: `OpenRouter ${orModel} returned no image data.`,
                        details: { hasImages: Array.isArray(message.images), choicesCount: response.data?.choices?.length || 0 }
                    });
                }
                return res.json({
                    imageDataUrl,
                    text: message.content || "",
                    tokens: response.data.usage?.total_tokens || 0,
                    model: orModel,
                    usage: { costUsd: response.data.usage?.cost ?? null, totalTokens: response.data.usage?.total_tokens ?? null }   // V102.443
                });
            }

            // V101.17: same diagnostics as modern-ai.js for the OpenRouter text path
            // (Qwen / DeepSeek chips). A JSON request whose reply is cut off
            // (finish_reason "length") or is not JSON used to reach the client as bare
            // text, where every caller failed with its own vague message ("AI must
            // assess every original question"). Tolerate fences / preamble the way the
            // client would, and otherwise say WHY: model, finish reason, output tokens
            // against the cap, first 200 chars — and log it.
            const orChoice = response.data.choices?.[0] || {};
            let orText = orChoice.message?.content || "";
            const orFinish = orChoice.finish_reason || null;
            const orOut = response.data.usage?.completion_tokens ?? null;
            const orThink = response.data.usage?.completion_tokens_details?.reasoning_tokens ?? null;
            let orJsonValid = null;
            if (isJson) {
                const cleaned = extractJson(orText);
                orJsonValid = cleaned !== null;
                if (orJsonValid) orText = cleaned;
            }
            if ((isJson && !orJsonValid) || orFinish === "length" || orFinish === "content_filter" || !String(orText).trim()) {
                const why = orFinish === "length" ? `stopped with length (output cap ${orMaxTokens})`
                    : orFinish === "content_filter" ? "stopped by the provider's content filter"
                    : !String(orText).trim() ? "empty text" : "text is not valid JSON";
                const head = String(orText || "").replace(/\s+/g, " ").slice(0, 200);
                const error = `Model returned incomplete or invalid output. ${orModel}: ${why}; ${orOut ?? "?"} output tokens${orThink !== null ? ` (${orThink} reasoning)` : ""}.${head ? ` Starts: ${head}` : ""}`;
                console.error(`[openrouter] ${error}`);
                return res.status(502).json({ error, finishReason: orFinish, jsonValid: orJsonValid, requestedModel: orModel });
            }
            // V101.31: one line per successful call so the thinking budget can be checked from
            // functions:log without waiting for a failure.
            if (orReasoningCapable) console.log(`[openrouter] ${orModel}: ${orOut ?? "?"} output tokens (${orThink ?? "?"} reasoning), finish ${orFinish}, budget ${JSON.stringify(orReasoning)}`);
            return res.json({
                text: orText,
                tokens: response.data.usage?.total_tokens || 0,
                model: orModel,
                finishReason: orFinish,
                jsonValid: orJsonValid,
                // V101.28: same shape as modern-ai.js so ai_usage gets in/out split for OpenRouter too.
                usage: { inputTokens: response.data.usage?.prompt_tokens ?? null, outputTokens: orOut,
                    thinkingTokens: orThink, totalTokens: response.data.usage?.total_tokens ?? null, costUsd: response.data.usage?.cost ?? null }
            });
        }

        // --- 🟢 Jev AI (TypeSafe System One) — structured guardrail/classifier checks ---
        // Not a text-generation provider: takes `state` (text to classify) + `questions`
        // (yes/no "noul" / choice / score) instead of `prompt`, returns calibrated
        // probabilities instead of free text. First use: writing_analysis guardrail
        // (prompt-injection check on intern-authored reflective log text).
        if (provider === "jev") {
            const apiKey = process.env.JEV_AI_API_KEY;
            if (!apiKey) return res.status(500).json({ error: "JEV_AI_API_KEY is not configured on server. Set with `firebase functions:secrets:set JEV_AI_API_KEY` then redeploy callAIProxy." });
            if (!state || !questions) {
                return res.status(400).json({ error: "Missing state or questions for jev provider" });
            }

            const response = await postWithRetry("https://jev-ai.pro/api/v1/systemone", {
                state,
                model: model || "jev-latest",
                questions
            }, {
                headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" }
            });

            return res.json({
                answers: response.data.answers,
                tokens: (response.data.usage?.input_tokens || 0) + (response.data.usage?.output_tokens || 0),
                model: response.data.model || "jev-latest"
            });
        }

        return res.status(400).json({ error: "Unsupported provider" });

    } catch (err) {
        // V101.21: log a redacted slice of the provider body so a 4xx can be diagnosed from functions:log.
        const providerBody = sanitizeProxyErrorMessage({ message: String(JSON.stringify(err?.response?.data ?? "")).slice(0, 300) });
        // V101.30: `provider` / `model` are declared inside the try — reading them here threw
        // ReferenceError, the handler died unhandled, and the client got a non-JSON 500 that it
        // surfaced as "JSON.parse: unexpected character at line 1 column 1" instead of the real
        // upstream failure (Gemini 3.8 Flash 503 ×3, functions:log 2026-09-23 17:47).
        const reqProvider = req.body?.provider, reqModel = req.body?.model;
        console.error("AI Proxy Error:", { message: sanitizeProxyErrorMessage(err), ...getSafeProviderError(err), provider: reqProvider, model: reqModel, body: providerBody });
        return res.status(500).json({
            error: sanitizeProxyErrorMessage(err),
            details: getSafeProviderError(err)
        });
    }
});

// ============================================================
// V91.78 PR γ.4b.3: Wire LINE_CHANNEL_ACCESS_TOKEN secret via .runWith({ secrets }) —
// still log-only. Function now verifies the secret is loaded into process.env at
// runtime; γ.4b.4 will replace WOULD-NOTIFY log with the actual axios POST.
//
// V91.77 PR γ.4b.2.1: Refactor LINE notify trigger from onDocumentCreated → onCall.
// Why: deploying v2 Firestore triggers requires Eventarc + region config that conflicts
// with the existing v1 onCall pattern in this file. HTTP callables are region-agnostic
// and deploy cleanly alongside setAdminClaim/generatePreviewToken. Admin-side
// lnrSendMessage now invokes this callable AFTER its Firestore .add() commits.
//
// Originally V91.76 PR γ.4b.2 (skeleton). Phase progression: γ.4b.4 replaces the log
// with the actual axios POST to api.line.me/v2/bot/message/push using
// process.env.LINE_CHANNEL_ACCESS_TOKEN.
//
// Resolution path (unchanged from γ.4b.1):
//   submissions/{id}/messages/{msgId}.authorRole === 'admin'
//     -> read submissions/{id}.authUid (student's Firebase auth uid)
//     -> read user_auth_links/{authUid}.rawLiffUserId (LINE userId, format Uxxxx...)
//     -> verify LINE_CHANNEL_ACCESS_TOKEN loaded
//     -> would push to LINE
// ============================================================
exports.notifyOnReviewMessage = onCall(
    { secrets: ['LINE_CHANNEL_ACCESS_TOKEN', ...TG_NOTIFY_SECRETS] },
    async (request) => {
    requireAdminCallable(request);

    const data = request.data || {};
    const submissionId = data.submissionId || '';
    const messageId = data.messageId || '';
    if (!submissionId || !messageId) {
        throw new HttpsError('invalid-argument', 'submissionId and messageId required');
    }

    let msg;
    try {
        const msgDoc = await admin.firestore()
            .collection('submissions').doc(submissionId)
            .collection('messages').doc(messageId).get();
        if (!msgDoc.exists) {
            console.warn(`[notifyOnReviewMessage] message ${submissionId}/${messageId} not found`);
            return { skipped: true, reason: 'message-not-found' };
        }
        msg = msgDoc.data() || {};
    } catch (err) {
        console.error(`[notifyOnReviewMessage] failed to read message ${submissionId}/${messageId}:`, err.message);
        throw new HttpsError('internal', 'failed to read message');
    }

    const role = msg.authorRole || '(none)';
    if (role !== 'admin') {
        console.log(`[notifyOnReviewMessage] skip — author role=${role} (only admin triggers notify)`);
        return { skipped: true, reason: 'not-admin-author' };
    }

    let submission;
    try {
        const submissionDoc = await admin.firestore()
            .collection('submissions').doc(submissionId).get();
        if (!submissionDoc.exists) {
            console.warn(`[notifyOnReviewMessage] submission ${submissionId} not found`);
            return { skipped: true, reason: 'submission-not-found' };
        }
        submission = submissionDoc.data();
    } catch (err) {
        console.error(`[notifyOnReviewMessage] failed to read submission ${submissionId}:`, err.message);
        throw new HttpsError('internal', 'failed to read submission');
    }

    const studentAuthUid = submission.authUid;
    if (!studentAuthUid) {
        console.warn(`[notifyOnReviewMessage] submission ${submissionId} has no authUid field`);
        return { skipped: true, reason: 'no-student-authUid' };
    }

    let lineUserId = null;
    try {
        const linkDoc = await admin.firestore()
            .collection('user_auth_links').doc(studentAuthUid).get();
        if (!linkDoc.exists) {
            console.warn(`[notifyOnReviewMessage] no user_auth_links doc for authUid=${studentAuthUid}`);
            return { skipped: true, reason: 'no-auth-link' };
        }
        const link = linkDoc.data() || {};
        lineUserId = link.rawLiffUserId;
    } catch (err) {
        console.error(`[notifyOnReviewMessage] failed to read user_auth_links/${studentAuthUid}:`, err.message);
        throw new HttpsError('internal', 'failed to read user_auth_links');
    }

    if (!lineUserId || typeof lineUserId !== 'string' || !lineUserId.startsWith('U')) {
        console.warn(`[notifyOnReviewMessage] invalid rawLiffUserId for authUid=${studentAuthUid}: ${lineUserId}`);
        return { skipped: true, reason: 'invalid-lineUserId' };
    }

    // 🔔 V101.461 (owner 2026-12-04): the LINE opt-out blocks LINE only — a Telegram-linked intern still gets this on Telegram
    // (and no LINE fallback). Unlinked + opted out: skipped exactly as before.
    const lineOptedOut = await isLineNotifyOptedOut(lineUserId);
    if (lineOptedOut && !(await tgNotify.isLinked(lineUserId, tgNotifyDeps()))) {
        console.log(`[notifyOnReviewMessage] skip — user-opt-out lineUserId=${lineUserId}`);
        return { skipped: true, reason: 'user-opt-out' };
    }

    const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
    if (!accessToken) {
        console.warn(`[notifyOnReviewMessage] LINE_CHANNEL_ACCESS_TOKEN secret missing — skipping push for lineUserId=${lineUserId}`);
        return { skipped: true, reason: 'token-missing' };
    }

    // Phase 3.3: pick TH/KR/EN strings per recipient's preferredLanguage.
    const lang = await resolvePreferredLanguage(lineUserId);

    // γ.4b.4 — build Flex Message and push to LINE. Best-effort: log + return structured error code, no retry.
    const adminName = (typeof msg.authorName === 'string' && msg.authorName.trim()) ? msg.authorName.trim() : 'Admin';
    const bonus = Number(submission.adminBonus) || 0;
    const stars = Math.max(0, Math.min(5, Number(submission.adminQualityStars) || 0));
    const reviewState = submission.reviewState || '';

    const subtitleParts = [];
    if (reviewState === 'featured') subtitleParts.push(`⭐ ${lineT('reviewReply', 'featured', lang)}`);
    else if (reviewState === 'escalated') subtitleParts.push(`🚀 ${lineT('reviewReply', 'escalated', lang)}`);
    else if (reviewState === 'revision_requested') subtitleParts.push(`🔄 ${lineT('reviewReply', 'revision', lang)}`);
    if (bonus > 0) subtitleParts.push(`+${bonus} ${lineT('reviewReply', 'pts', lang)}`);
    if (stars > 0) subtitleParts.push('⭐'.repeat(stars));
    const subtitle = subtitleParts.length ? `${adminName} · ${subtitleParts.join(' · ')}` : adminName;

    const rawBody = String(msg.body || '').replace(/\s+/g, ' ').trim();
    const bodyText = rawBody.length > 280 ? rawBody.slice(0, 277) + '…' : (rawBody || lineT('reviewReply', 'noContent', lang));
    const altText = `${lineT('reviewReply', 'altPrefix', lang)}${rawBody.slice(0, 100)}`.slice(0, 400);
    const liffUri = 'https://liff.line.me/2008959998-yjcNpaGt?tab=history';

    const flex = {
        type: 'flex',
        altText: altText,
        contents: {
            type: 'bubble',
            size: 'kilo',
            header: {
                type: 'box',
                layout: 'vertical',
                backgroundColor: '#7c3aed',
                paddingAll: '12px',
                contents: [
                    { type: 'text', text: lineT('reviewReply', 'title', lang), weight: 'bold', size: 'sm', color: '#ffffff' },
                    { type: 'text', text: subtitle, size: 'xs', color: '#e9d5ff', margin: 'xs', wrap: true }
                ]
            },
            body: {
                type: 'box',
                layout: 'vertical',
                paddingAll: '16px',
                contents: [
                    { type: 'text', text: bodyText, wrap: true, size: 'sm', color: '#1f2937' }
                ]
            },
            footer: {
                type: 'box',
                layout: 'vertical',
                paddingAll: '12px',
                contents: [
                    {
                        type: 'button',
                        style: 'primary',
                        color: '#7c3aed',
                        height: 'sm',
                        action: { type: 'uri', label: lineT('reviewReply', 'button', lang), uri: liffUri }
                    }
                ]
            }
        }
    };

    // 🔔 Telegram (2026-12-04): a linked intern gets the headline there instead — admin name + state, never the review text
    // (it is about a case) nor the bonus / stars. linePush is the LINE push exactly as before; it runs when not linked or on failure.
    const tgState = reviewState === 'featured' ? `⭐ ${lineT('reviewReply', 'featured', lang)}` : reviewState === 'escalated' ? `🚀 ${lineT('reviewReply', 'escalated', lang)}`
        : reviewState === 'revision_requested' ? `🔄 ${lineT('reviewReply', 'revision', lang)}` : '';
    const tgLines = [lineT('reviewReply', 'title', lang), adminName + (tgState ? ' · ' + tgState : ''), lineT('reviewReply', 'tgOpen', lang)];
    const linePush = async () => {
    try {
        await axios.post('https://api.line.me/v2/bot/message/push', {
            to: lineUserId,
            messages: [flex]
        }, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            timeout: 8000
        });

        console.log(`[notifyOnReviewMessage] PUSHED  lineUserId=${lineUserId}  submission=${submissionId}  msg=${messageId}  bonus=${bonus}  stars=${stars}  state=${reviewState || '(none)'}`);
        return { ok: true, pushed: true, lineUserId, submissionId, messageId };
    } catch (err) {
        const status = err && err.response ? err.response.status : null;
        const lineMessage = (err && err.response && err.response.data && err.response.data.message) || (err && err.message) || 'unknown';
        let code;
        if (status === 400) code = 'invalid';
        else if (status === 401) code = 'token';
        else if (status === 403) code = 'no-friend';
        else if (status === 404) code = 'invalid-user';
        else if (status === 429) code = 'rate-limit';
        else if (status >= 500 && status < 600) code = 'transient';
        else code = 'network';

        console.error(`[notifyOnReviewMessage] PUSH_FAILED  code=${code}  status=${status || 'no-response'}  lineUserId=${lineUserId}  submission=${submissionId}  msg=${messageId}  message=${JSON.stringify(lineMessage)}`);
        return { ok: false, code, status: status || null, lineUserId, submissionId, messageId };
    }
    };
    const sent = await notifyIntern(lineUserId, { tag: 'notifyOnReviewMessage', text: tgLines.join('\n'), url: liffUri, line: lineOptedOut ? null : linePush, lineOptOut: lineOptedOut });
    if (sent.channel === 'telegram') return { ok: true, pushed: true, channel: 'telegram', lineUserId, submissionId, messageId };
    if (sent.channel === 'none') return { ok: false, code: 'telegram-failed', channel: 'none', lineOptOut: true, lineUserId, submissionId, messageId };
    return sent.result;
});

// ============================================================
// notifyQuizReminder (V93.80 — closes pending items #3 + #5)
// ------------------------------------------------------------
// Pushes a LINE Flex Message to a single intern with an admin-authored
// reminder, typically launched from the Quiz Insight tag drill-down
// modal (wrong-question cards + suggested quiz cards). Caller-side
// invocation pattern (no Eventarc, per asia-southeast3 region limit —
// see `feedback_firestore_trigger_region_limitation.md`).
//
// Caller: public/admin.html  sendQuizLineReminder()
//
// Input:  { userId: string, message: string, quizTitle?: string }
//         - userId  = users/{id} doc ID = LINE rawLiffUserId (same
//           pattern as learning_path_entries.userId, V92.11).
//         - message = admin-edited body (1-1000 chars, plain text).
//         - quizTitle = optional, surfaced in subtitle if present.
// Auth:   admin custom claim required.
// Output: { ok, pushed?, code?, status?, lineUserId }
//
// Language: per-recipient TH/KR/EN via LINE_I18N.quizReminder (added
// below) + resolvePreferredLanguage(lineUserId). Admin's edited body
// passes through verbatim — the i18n strings only cover chrome.
// ============================================================
exports.notifyQuizReminder = onCall(
    { secrets: ['LINE_CHANNEL_ACCESS_TOKEN', ...TG_NOTIFY_SECRETS] },
    async (request) => {
    requireAdminCallable(request);

    const data = request.data || {};
    const userId = typeof data.userId === 'string' ? data.userId.trim() : '';
    const messageRaw = typeof data.message === 'string' ? data.message.trim() : '';
    const quizTitle = typeof data.quizTitle === 'string' ? data.quizTitle.trim() : '';

    if (!userId || !userId.startsWith('U')) {
        throw new HttpsError('invalid-argument', 'userId must be a LINE rawLiffUserId starting with U');
    }
    if (!messageRaw) {
        throw new HttpsError('invalid-argument', 'message required');
    }
    if (messageRaw.length > 1000) {
        throw new HttpsError('invalid-argument', 'message too long (max 1000 chars)');
    }

    const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
    if (!accessToken) {
        console.warn(`[notifyQuizReminder] LINE_CHANNEL_ACCESS_TOKEN secret missing — skipping push for userId=${userId}`);
        return { skipped: true, reason: 'token-missing' };
    }

    const lang = await resolvePreferredLanguage(userId);
    const bodyText = messageRaw.length > 800 ? messageRaw.slice(0, 797) + '…' : messageRaw;
    const altText = `${lineT('quizReminder', 'altPrefix', lang)}${messageRaw.slice(0, 100)}`.slice(0, 400);
    const liffUri = 'https://liff.line.me/2008959998-yjcNpaGt?tab=quiz';

    const subtitleParts = [];
    if (quizTitle) subtitleParts.push(`📚 ${quizTitle.slice(0, 60)}`);
    const subtitle = subtitleParts.join(' · ') || lineT('quizReminder', 'subtitleFallback', lang);

    const flex = {
        type: 'flex',
        altText: altText,
        contents: {
            type: 'bubble',
            size: 'kilo',
            header: {
                type: 'box',
                layout: 'vertical',
                backgroundColor: '#6366f1',
                paddingAll: '12px',
                contents: [
                    { type: 'text', text: lineT('quizReminder', 'title', lang), weight: 'bold', size: 'sm', color: '#ffffff' },
                    { type: 'text', text: subtitle, size: 'xs', color: '#e0e7ff', margin: 'xs', wrap: true }
                ]
            },
            body: {
                type: 'box',
                layout: 'vertical',
                paddingAll: '16px',
                contents: [
                    { type: 'text', text: bodyText, wrap: true, size: 'sm', color: '#1f2937' }
                ]
            },
            footer: {
                type: 'box',
                layout: 'vertical',
                paddingAll: '12px',
                contents: [
                    {
                        type: 'button',
                        style: 'primary',
                        color: '#6366f1',
                        height: 'sm',
                        action: { type: 'uri', label: lineT('quizReminder', 'button', lang), uri: liffUri }
                    }
                ]
            }
        }
    };

    // 🔔 Telegram (2026-12-04): title · quiz · the admin's text (tg-notify scrubs any HN / ID / phone) — LINE as before otherwise
    const tgLines = [lineT('quizReminder', 'title', lang), subtitle, bodyText];
    const linePush = async () => {
    try {
        await axios.post('https://api.line.me/v2/bot/message/push', {
            to: userId,
            messages: [flex]
        }, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            timeout: 8000
        });
        console.log(`[notifyQuizReminder] PUSHED  lineUserId=${userId}  quizTitle=${quizTitle || '(none)'}  bodyLen=${messageRaw.length}`);
        return { ok: true, pushed: true, lineUserId: userId };
    } catch (err) {
        const status = err && err.response ? err.response.status : null;
        const lineMessage = (err && err.response && err.response.data && err.response.data.message) || (err && err.message) || 'unknown';
        let code;
        if (status === 400) code = 'invalid';
        else if (status === 401) code = 'token';
        else if (status === 403) code = 'no-friend';
        else if (status === 404) code = 'invalid-user';
        else if (status === 429) code = 'rate-limit';
        else if (status >= 500 && status < 600) code = 'transient';
        else code = 'network';
        console.error(`[notifyQuizReminder] PUSH_FAILED  code=${code}  status=${status || 'no-response'}  lineUserId=${userId}  message=${JSON.stringify(lineMessage)}`);
        return { ok: false, code, status: status || null, lineUserId: userId };
    }
    };
    // V101.461: opted out of LINE + linked + Telegram failed → no LINE (asked only then; the unlinked path is as before)
    const sent = await notifyIntern(userId, { tag: 'notifyQuizReminder', text: tgLines.join('\n'), url: liffUri, line: linePush, lineOptOut: () => isLineNotifyOptedOut(userId) });
    if (sent.channel === 'telegram') return { ok: true, pushed: true, channel: 'telegram', lineUserId: userId };
    if (sent.channel === 'none') return { ok: false, code: 'telegram-failed', channel: 'none', lineOptOut: true, lineUserId: userId };
    return sent.result;
});

// ============================================================
// notifyOnAdminEdit (V92.11 / Phase 3.2 of admin-edits-intern-work)
// ------------------------------------------------------------
// Pushes a LINE Flex Message to the entry owner whenever an admin
// edits or reverts their LP entry. Caller-side invocation (not an
// Eventarc trigger — asia-southeast3 doesn't support those, see
// memory `feedback_firestore_trigger_region_limitation.md`).
//
// Caller: public/admin.html  lpAdminSaveEdit() / lpAdminRevert()
//
// Input:  { entryId: string }
// Auth:   admin custom claim required
// Body:   reads learning_path_entries/{entryId}.userId (LINE userId,
//         intern app stores rawLiffUserId here directly — see
//         index.html:4289 `userId = rawLiffUserId`) and
//         lastAdminEdit{} + editHistory[last] for message contents.
// Output: { ok, pushed?, code?, status?, ... }  (best-effort,
//         no retry; admin UI shows toast on non-ok)
//
// Language: V94.59 — Phase 3.3 shipped. Reads
// users/{lineUserId}.preferredLanguage (intern writes on load + on
// KR/TH toggle) and picks TH/KR/EN strings via LINE_I18N + lineT().
// Falls back to 'en' when field missing or invalid.
// ============================================================
exports.notifyOnAdminEdit = onCall(
    { secrets: ['LINE_CHANNEL_ACCESS_TOKEN', ...TG_NOTIFY_SECRETS] },
    async (request) => {
    requireAdminCallable(request);

    const data = request.data || {};
    const entryId = data.entryId || '';
    if (!entryId) {
        throw new HttpsError('invalid-argument', 'entryId required');
    }

    let entry;
    try {
        const entryDoc = await admin.firestore().collection('learning_path_entries').doc(entryId).get();
        if (!entryDoc.exists) {
            console.warn(`[notifyOnAdminEdit] entry ${entryId} not found`);
            return { skipped: true, reason: 'entry-not-found' };
        }
        entry = entryDoc.data() || {};
    } catch (err) {
        console.error(`[notifyOnAdminEdit] failed to read entry ${entryId}:`, err.message);
        throw new HttpsError('internal', 'failed to read entry');
    }

    const lineUserId = entry.userId;
    if (!lineUserId || typeof lineUserId !== 'string' || !lineUserId.startsWith('U')) {
        console.warn(`[notifyOnAdminEdit] entry ${entryId} userId is not a LINE userId: ${lineUserId}`);
        return { skipped: true, reason: 'invalid-lineUserId' };
    }

    const history = Array.isArray(entry.editHistory) ? entry.editHistory : [];
    const lastEdit = history[history.length - 1] || null;
    const lastAdminEdit = entry.lastAdminEdit || {};
    if (!lastEdit) {
        console.warn(`[notifyOnAdminEdit] entry ${entryId} has empty editHistory — nothing to notify`);
        return { skipped: true, reason: 'no-history' };
    }

    const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
    if (!accessToken) {
        console.warn(`[notifyOnAdminEdit] LINE_CHANNEL_ACCESS_TOKEN secret missing — skipping push`);
        return { skipped: true, reason: 'token-missing' };
    }

    // Phase 3.3: pick TH/KR/EN strings per recipient's preferredLanguage.
    const lang = await resolvePreferredLanguage(lineUserId);

    // Compute changed-field summary
    const FIELD_KEYS = { title: 'fieldTitle', date: 'fieldDate', nextReviewDate: 'fieldNextRev', tags: 'fieldTags', contentMarkdown: 'fieldContent' };
    const before = lastEdit.fieldsBefore || {};
    const after = lastEdit.fieldsAfter || {};
    const changedFields = Object.keys(FIELD_KEYS).filter(k => {
        const a = before[k];
        const b = after[k];
        if (Array.isArray(a) && Array.isArray(b)) return JSON.stringify(a) !== JSON.stringify(b);
        return a !== b;
    });
    const changedCount = changedFields.length;
    const changedLabel = changedFields.map(k => lineT('adminEdit', FIELD_KEYS[k], lang)).join(', ') || '(none)';
    const isRevert = lastEdit.type === 'revert';
    const isDelete = lastEdit.type === 'delete';
    const isRestore = lastEdit.type === 'restore';

    const title = (entry.title || '').slice(0, 80) || 'Untitled';
    const reasonRaw = (lastAdminEdit.reason || lastEdit.reason || '').replace(/\s+/g, ' ').trim();
    const reason = reasonRaw.length > 200 ? reasonRaw.slice(0, 197) + '…' : (reasonRaw || lineT('adminEdit', 'noReason', lang));
    const editorEmail = (lastAdminEdit.editorEmail || lastEdit.editorEmail || 'admin').replace(/\s+/g, ' ').trim();

    // V92.16: extend headers for soft-delete + restore types
    let headerText, headerColor, subFooterColor;
    if (isDelete)        { headerText = lineT('adminEdit', 'headerDelete',  lang); headerColor = '#dc2626'; subFooterColor = '#fecaca'; }
    else if (isRestore)  { headerText = lineT('adminEdit', 'headerRestore', lang); headerColor = '#16a34a'; subFooterColor = '#bbf7d0'; }
    else if (isRevert)   { headerText = lineT('adminEdit', 'headerRevert',  lang); headerColor = '#d97706'; subFooterColor = '#fde68a'; }
    else                 { headerText = lineT('adminEdit', 'headerEdit',    lang); headerColor = '#7c3aed'; subFooterColor = '#e9d5ff'; }
    const altText = `${headerText}: "${title.slice(0, 60)}"` + (isDelete || isRestore ? '' : lineFmtChanged(lang, changedCount, true));
    const liffUri = `https://liff.line.me/2008959998-yjcNpaGt?entryId=${encodeURIComponent(entryId)}&showHistory=1`;

    const flex = {
        type: 'flex',
        altText: altText.slice(0, 400),
        contents: {
            type: 'bubble',
            size: 'kilo',
            header: {
                type: 'box',
                layout: 'vertical',
                backgroundColor: headerColor,
                paddingAll: '12px',
                contents: [
                    { type: 'text', text: headerText, weight: 'bold', size: 'sm', color: '#ffffff' },
                    { type: 'text', text: editorEmail, size: 'xs', color: subFooterColor, margin: 'xs', wrap: true }
                ]
            },
            body: {
                type: 'box',
                layout: 'vertical',
                paddingAll: '16px',
                spacing: 'sm',
                // V92.16: for delete/restore the "fields changed" box is meaningless — drop it.
                contents: (isDelete || isRestore)
                    ? [
                        { type: 'text', text: title, weight: 'bold', size: 'sm', color: '#1f2937', wrap: true, decoration: isDelete ? 'line-through' : 'none' },
                        { type: 'text', text: `"${reason}"`, size: 'xs', color: '#475569', style: 'italic', wrap: true },
                        { type: 'text', text: isDelete ? lineT('adminEdit', 'deleteBody', lang) : lineT('adminEdit', 'restoreBody', lang), size: 'xs', color: headerColor, weight: 'bold', wrap: true, margin: 'sm' }
                    ]
                    : [
                        { type: 'text', text: title, weight: 'bold', size: 'sm', color: '#1f2937', wrap: true },
                        { type: 'text', text: `"${reason}"`, size: 'xs', color: '#475569', style: 'italic', wrap: true },
                        {
                            type: 'box',
                            layout: 'horizontal',
                            backgroundColor: '#f8fafc',
                            cornerRadius: '6px',
                            paddingAll: '8px',
                            margin: 'sm',
                            contents: [
                                { type: 'text', text: lineFmtChanged(lang, changedCount, false), size: 'xs', color: '#64748b', weight: 'bold', flex: 0 },
                                { type: 'text', text: changedLabel, size: 'xs', color: '#0f172a', margin: 'sm', wrap: true }
                            ]
                        }
                    ]
            },
            footer: {
                type: 'box',
                layout: 'vertical',
                paddingAll: '12px',
                contents: [
                    {
                        type: 'button',
                        style: 'primary',
                        color: headerColor,
                        height: 'sm',
                        action: { type: 'uri', label: isDelete ? lineT('adminEdit', 'btnHistory', lang) : (isRestore ? lineT('adminEdit', 'btnNote', lang) : lineT('adminEdit', 'btnEdit', lang)), uri: liffUri }
                    }
                ]
            }
        }
    };

    // 🔔 Telegram (2026-12-04): the LINE altText (header + note title + n fields changed) — not the reason or the note text
    const linePush = async () => {
    try {
        await axios.post('https://api.line.me/v2/bot/message/push', {
            to: lineUserId,
            messages: [flex]
        }, {
            headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
            timeout: 8000
        });
        const typeLabel = isDelete ? 'delete' : isRestore ? 'restore' : isRevert ? 'revert' : 'edit';
        console.log(`[notifyOnAdminEdit] PUSHED  lineUserId=${lineUserId}  entry=${entryId}  type=${typeLabel}  changed=${changedCount}`);
        return { ok: true, pushed: true, lineUserId, entryId, type: typeLabel, changedCount };
    } catch (err) {
        const status = err && err.response ? err.response.status : null;
        const lineMessage = (err && err.response && err.response.data && err.response.data.message) || (err && err.message) || 'unknown';
        let code;
        if (status === 400) code = 'invalid';
        else if (status === 401) code = 'token';
        else if (status === 403) code = 'no-friend';
        else if (status === 404) code = 'invalid-user';
        else if (status === 429) code = 'rate-limit';
        else if (status >= 500 && status < 600) code = 'transient';
        else code = 'network';
        console.error(`[notifyOnAdminEdit] PUSH_FAILED  code=${code}  status=${status || 'no-response'}  lineUserId=${lineUserId}  entry=${entryId}  message=${JSON.stringify(lineMessage)}`);
        return { ok: false, code, status: status || null, lineUserId, entryId };
    }
    };
    const sent = await notifyIntern(lineUserId, { tag: 'notifyOnAdminEdit', text: altText.slice(0, 400), url: liffUri, line: linePush, lineOptOut: () => isLineNotifyOptedOut(lineUserId) });   // V101.461
    if (sent.channel === 'none') return { ok: false, code: 'telegram-failed', channel: 'none', lineOptOut: true, lineUserId, entryId };
    if (sent.channel === 'telegram') return { ok: true, pushed: true, channel: 'telegram', lineUserId, entryId, type: isDelete ? 'delete' : isRestore ? 'restore' : isRevert ? 'revert' : 'edit', changedCount };
    return sent.result;
});

// ============================================================
// notifyAdminOnNewCase (V94.40 / Alabasta Phase 2b)
// ------------------------------------------------------------
// Pushes a LINE Flex Message to the admin LINE userId whenever a
// user submits a new case via LIFF. Caller-side invocation (called
// from index.html submitCase() AFTER cases.add() succeeds) — the
// project's Firestore region (asia-southeast3) doesn't support
// Eventarc triggers, so callable wraps the push. See memory
// `feedback_firestore_trigger_region_limitation.md`.
//
// Caller: public/index.html  submitCase()
//
// Input:  { caseDocId: string }
// Auth:   signed-in (the user submitting the case is non-admin)
// Body:   reads cases/{caseDocId} for displayName/caseId/disease/
//         customer/diseaseSystemLabel/note → builds Flex Message →
//         pushes to ADMIN_LINE_USER_ID via LINE Push API.
// Output: { ok, pushed?, code?, status?, ... }  (best-effort,
//         no retry; LIFF logs warning on non-ok and silently
//         continues — case submission must not fail because of
//         a LINE notify issue.)
//
// Required secrets (set via `firebase functions:secrets:set`):
//   - LINE_CHANNEL_ACCESS_TOKEN  (already set; same one used by
//     notifyOnReviewMessage and notifyOnAdminEdit)
//   - ADMIN_LINE_USER_ID  (NEW — single LINE userId starting with
//     'U'; the recipient of every new-case Flex Message)
//   - ADMIN_LINE_GROUP_ID  (V95.66 track — LINE groupId 'C…' or
//     roomId 'R…'; the OA must be a member of that group. Same Flex
//     is pushed there IN ADDITION to the 1:1 admin push. Discover the
//     id via the intern LIFF's ?lgid=1 screen.)
// ============================================================
// V102.496: one "New Case Submitted" push per case is retired — the same case already arrives by e-mail. true brings the LINE bubbles back (admin 1:1 + group).
const CASE_LINE_PUSH = false;
// 2026-11-07 (owner, Telegram table): the per-event admin pings leave LINE (a group push costs one message per member) and go to
// Telegram only. true brings each LINE push back; the digest stays on the LINE group + Telegram.
const PRODUCT_LINE_PUSH = false;       // 🛒 new product (admin 1:1 + group)
const QUIZ_SUBMIT_LINE_PUSH = false;   // ✅ quiz submitted (the 🔔 EVERY opt-in)
const PURGE_LINE_PUSH = false;         // 🗑 notes about to be purged (admin 1:1, Mondays)
// V102.547: Gemini reads the PDF on a Case right after Send (a callable from the page: Firestore triggers cannot deploy in this region).
// The intern's call reads once; the admin's retry reads again. A failure leaves the case as it is and says so on it.
// V102.550: the admin's retry may name another reader; the intern's call cannot.
// V102.560: Import PDF in Alabasta. Covered JPEGs in, text out; nothing is stored here (case-import.js).
exports.importCaseRead = onCall({ secrets: ['GEMINI_API_KEY'], timeoutSeconds: 150, memory: '512MiB' }, async (request) => {
    if (!request.auth || !isAdminToken(request.auth.token)) throw new HttpsError('permission-denied', 'Admin only');
    const reader = require('./case-import');
    const images = (request.data || {}).images;
    if (!reader.validImages(images)) throw new HttpsError('invalid-argument', 'JPEG pages only');
    const out = await reader.readImages(images, process.env.GEMINI_API_KEY);
    recordAiUsage('gemini-aistudio', reader.MODEL, out.tokens, true, 'case_import_read', { inputTokens: out.inputTokens, outputTokens: out.outputTokens });
    return { read: out.read };
});

// V102.793: ⏸ no attached case file goes to an AI service until names and HN can be covered first. To read again: false, then deploy readCaseFile.
const CASE_FILE_READ_PAUSED = true;
// V102.713: the read after Send = iApp OCR → Gemini on the text (names hidden); a case file may be a photo (JPEG / PNG / WebP)
exports.readCaseFile = onCall({ secrets: ['GEMINI_API_KEY', 'ANTHROPIC_API_KEY', 'OPENAI_API_KEY', 'IAPP_API_KEY'], timeoutSeconds: 300, memory: '512MiB' }, async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Login required');
    const { caseDocId, retry } = request.data || {};
    if (!caseDocId || typeof caseDocId !== 'string') throw new HttpsError('invalid-argument', 'caseDocId required');
    const callerAdmin = isAdminToken(request.auth.token);
    const ref = admin.firestore().collection('cases').doc(caseDocId);
    const snap = await ref.get();
    if (!snap.exists) return { skipped: true, reason: 'case-not-found' };
    const c = snap.data() || {};
    if (!callerAdmin && c.authUid !== request.auth.uid) throw new HttpsError('permission-denied', 'Not your case');
    if (CASE_FILE_READ_PAUSED) return { skipped: true, reason: 'paused' };   // before the file is opened and before any write
    const file = c.caseFile || {};
    const reader = require('./case-file-read');
    if (!reader.allowedPath(file.path, c.authUid)) return { skipped: true, reason: 'no-file' };
    if (c.caseFileRead && !(callerAdmin && retry)) return { skipped: true, reason: 'already-read' };
    const stamp = () => admin.firestore.FieldValue.serverTimestamp();
    const requested = aiModelRegistry.adminClaudeAliases[request.data.model] || request.data.model;
    const model = callerAdmin && retry && Object.hasOwn(reader.READERS, requested) ? requested : reader.IAPP;
    await ref.update({ caseFileRead: { status: 'reading', model, at: stamp() } });
    try {
        const obj = admin.storage().bucket('intern-port-edfa7.firebasestorage.app').file(file.path);
        const [meta] = await obj.getMetadata();
        if (Number(meta.size) > reader.MAX_BYTES || !reader.TYPES[meta.contentType]) throw new Error('not a PDF or photo under the limit');
        const [buf] = await obj.download();
        const out = await reader.readFile(buf, { gemini: process.env.GEMINI_API_KEY, anthropic: process.env.ANTHROPIC_API_KEY, openai: process.env.OPENAI_API_KEY, iapp: process.env.IAPP_API_KEY }, model, meta.contentType);
        const used = out.model || model;   // iApp → Gemini, or Gemini on the page when iApp gave too little text
        if (used === reader.IAPP) recordAiUsage('iapp_ocr', 'openthai-ocr-markdown', 0, callerAdmin, 'case_file_read', { pages: out.iappPages || 0 });
        recordAiUsage(used === reader.IAPP ? 'gemini-aistudio' : reader.READERS[used], used === reader.IAPP ? reader.MODEL : used, out.tokens, callerAdmin, 'case_file_read', { inputTokens: out.inputTokens, outputTokens: out.outputTokens });
        if (!out.read) throw new Error('unusable answer');
        const { parts, ...rest } = out.read, read = { ...rest, model: used };
        if (c.caseGroup) {   // a retry on one card of a split file: only its own pages
            await ref.update({ caseFileRead: { status: 'done', model: used, at: stamp(), ...reader.partRead(read, c.caseGroup) } });
            return { ok: true, pages: read.pages };
        }
        if (parts.length) {
            await reader.applySplit(admin.firestore(), ref, c, parts, read, admin.firestore.FieldValue);
            return { ok: true, pages: read.pages, cases: parts.length };
        }
        await ref.update({ caseFileRead: { status: 'done', at: stamp(), ...read } });
        return { ok: true, pages: read.pages };
    } catch (err) {
        console.warn(`[readCaseFile] ${caseDocId}:`, err.message);
        await ref.update({ caseFileRead: { status: 'failed', model, at: stamp() } }).catch(() => {});
        return { ok: false };
    }
});

// V102.548: Fix the split. The admin's page ranges for one file; the lines read are reused, nothing goes to Gemini again.
exports.applyCaseSplit = onCall(async (request) => {
    requireAdminCallable(request);
    const { caseDocId, parts } = request.data || {};
    const reader = require('./case-file-read'), db = admin.firestore();
    const ref = db.collection('cases').doc(String(caseDocId || 'x')), snap = await ref.get();
    if (!snap.exists) throw new HttpsError('not-found', 'Case not found');
    const c = snap.data() || {};
    const group = c.caseGroup ? (await db.collection('cases').where('caseGroup.id', '==', c.caseGroup.id).get()).docs.map(d => d.data()) : [c];
    const pages = (c.caseGroup && c.caseGroup.filePages) || (c.caseFileRead && c.caseFileRead.pages) || 0;
    const clean = (Array.isArray(parts) ? parts : []).map(p => ({ title: String((p && p.title) || '').trim().slice(0, 60), from: Number(p && p.from), to: Number(p && p.to) }));
    if (!c.caseFile || !reader.validParts(clean, pages)) throw new HttpsError('invalid-argument', 'Cases must run in order with no page left out');
    const read = { pages, model: c.caseFileRead && c.caseFileRead.model, rows: group.flatMap(d => (d.caseFileRead && d.caseFileRead.rows) || []), identifiers: group.flatMap(d => (d.caseFileRead && d.caseFileRead.identifiers) || []) };
    try { return { cases: await reader.applySplit(db, ref, c, clean, read, admin.firestore.FieldValue) }; } catch (e) {
        if (e.message === 'reviewed card') throw new HttpsError('failed-precondition', 'A reviewed card cannot be removed');
        throw e;
    }
});

exports.notifyAdminOnNewCase = onCall(
    { secrets: ['LINE_CHANNEL_ACCESS_TOKEN', 'ADMIN_LINE_USER_ID', 'ADMIN_LINE_GROUP_ID', 'GMAIL_APP_PASSWORD', ...TG_SECRETS] },   // 2026-10-22: + the mail
    async (request) => {
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Login required');
    }

    const data = request.data || {};
    const caseDocId = data.caseDocId || '';
    if (!caseDocId) {
        throw new HttpsError('invalid-argument', 'caseDocId required');
    }

    let caseData;
    try {
        const caseDoc = await admin.firestore()
            .collection('cases').doc(caseDocId).get();
        if (!caseDoc.exists) {
            console.warn(`[notifyAdminOnNewCase] case ${caseDocId} not found`);
            return { skipped: true, reason: 'case-not-found' };
        }
        caseData = caseDoc.data() || {};
    } catch (err) {
        console.error(`[notifyAdminOnNewCase] failed to read case ${caseDocId}:`, err.message);
        throw new HttpsError('internal', 'failed to read case');
    }

    // 🔒 2026-12-16: only the sign-in that wrote the case (cases.authUid, pinned by the rules) or an admin announces it, once
    if (caseData.authUid !== request.auth.uid && !isAdminToken(request.auth.token)) return { skipped: true, reason: 'not-owner' };
    if (!(await notifyOnce.firstTime(admin.firestore(), 'case_' + caseDocId))) return { skipped: true, reason: 'already-notified' };

    const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
    const adminLineId = process.env.ADMIN_LINE_USER_ID;
    const adminGroupId = process.env.ADMIN_LINE_GROUP_ID;

    // 2026-10-22: the mail below does not need LINE — a missing token or target only drops the LINE push.
    if (!accessToken) console.warn(`[notifyAdminOnNewCase] LINE_CHANNEL_ACCESS_TOKEN secret missing — no LINE push for case=${caseDocId} (mail still goes)`);
    // V95.66 track: push to the admin 1:1 AND the team group when configured.
    const targets = [];
    if (accessToken && adminLineId && typeof adminLineId === 'string' && adminLineId.startsWith('U')) {
        targets.push({ to: adminLineId, label: 'admin-1on1' });
    } else {
        console.warn(`[notifyAdminOnNewCase] ADMIN_LINE_USER_ID missing or invalid — no 1:1 push for case=${caseDocId}`);
    }
    if (accessToken && adminGroupId && typeof adminGroupId === 'string' && /^[CR]/.test(adminGroupId)) {
        targets.push({ to: adminGroupId, label: 'group' });
    }
    if (!targets.length) console.warn(`[notifyAdminOnNewCase] no valid LINE push target for case=${caseDocId} — mail only`);

    // Sanitize + truncate fields for the Flex Message.
    const displayName = String(caseData.displayName || 'Unknown').slice(0, 60);
    const caseRef = String(caseData.caseId || '').slice(0, 30);
    const customer = String(caseData.customer || '').slice(0, 60);
    const disease = String(caseData.disease || '').slice(0, 80);
    const systemLabel = String(caseData.diseaseSystemLabel || '').slice(0, 60);
    const noteRaw = String(caseData.note || '').replace(/\s+/g, ' ').trim();
    const noteText = noteRaw.length > 200 ? noteRaw.slice(0, 197) + '…' : (noteRaw || '(no note)');

    const altText = `🩺 New case: ${disease || caseRef || 'Untitled'} from ${displayName}`.slice(0, 400);
    const adminUri = 'https://mlpditto.github.io/INTERN-PORT/admin.html';

    const subtitleParts = [];
    if (caseRef) subtitleParts.push(`HN ${caseRef}`);
    if (customer) subtitleParts.push(customer);
    const subtitle = subtitleParts.length ? subtitleParts.join(' · ') : 'New submission';

    const detailRows = [];
    if (disease) detailRows.push({ type: 'text', text: `🏥 ${disease}`, size: 'sm', color: '#7c2d12', weight: 'bold', wrap: true });
    if (systemLabel) detailRows.push({ type: 'text', text: systemLabel, size: 'xs', color: '#94a3b8', wrap: true });
    if (detailRows.length) detailRows.push({ type: 'separator', margin: 'sm' });
    detailRows.push({ type: 'text', text: noteText, wrap: true, size: 'sm', color: '#1f2937', margin: detailRows.length ? 'sm' : 'none' });

    const flex = {
        type: 'flex',
        altText: altText,
        contents: {
            type: 'bubble',
            size: 'kilo',
            header: {
                type: 'box',
                layout: 'vertical',
                backgroundColor: '#0ea5e9',
                paddingAll: '12px',
                contents: [
                    { type: 'text', text: '🩺 New Case Submitted', weight: 'bold', size: 'sm', color: '#ffffff' },
                    { type: 'text', text: `${displayName} · ${subtitle}`, size: 'xs', color: '#e0f2fe', margin: 'xs', wrap: true }
                ]
            },
            body: {
                type: 'box',
                layout: 'vertical',
                paddingAll: '16px',
                spacing: 'sm',
                contents: detailRows
            },
            footer: {
                type: 'box',
                layout: 'vertical',
                paddingAll: '12px',
                contents: [
                    {
                        type: 'button',
                        style: 'primary',
                        color: '#0ea5e9',
                        height: 'sm',
                        action: { type: 'uri', label: 'Review in Admin →', uri: adminUri }
                    }
                ]
            }
        }
    };

    // Push each target independently — a group failure (e.g. OA kicked from
    // the group) must not block the 1:1 admin push, and vice versa.
    // V102.496 (owner): a single case is e-mailed (below), so it no longer spends the LINE push quota — see CASE_LINE_PUSH.
    const results = [];
    for (const target of (CASE_LINE_PUSH ? targets : [])) {
        try {
            await axios.post('https://api.line.me/v2/bot/message/push', {
                to: target.to,
                messages: [flex]
            }, {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
                timeout: 8000
            });

            console.log(`[notifyAdminOnNewCase] PUSHED  target=${target.label}  case=${caseDocId}  user=${displayName}  hn=${caseRef || '(none)'}`);
            results.push({ target: target.label, ok: true });
        } catch (err) {
            const status = err && err.response ? err.response.status : null;
            const lineMessage = (err && err.response && err.response.data && err.response.data.message) || (err && err.message) || 'unknown';
            let code;
            if (status === 400) code = 'invalid';
            else if (status === 401) code = 'token';
            else if (status === 403) code = 'no-friend';
            else if (status === 404) code = 'invalid-user';
            else if (status === 429) code = 'rate-limit';
            else if (status >= 500 && status < 600) code = 'transient';
            else code = 'network';

            console.error(`[notifyAdminOnNewCase] PUSH_FAILED  target=${target.label}  code=${code}  status=${status || 'no-response'}  case=${caseDocId}  message=${JSON.stringify(lineMessage)}`);
            results.push({ target: target.label, ok: false, code, status: status || null });
        }
    }

    // 2026-10-22 (owner): the same case lands in the admin mailbox at once — plain text, the same fields as the LINE bubble, the admin
    // link; sent through the Gmail transport the flood alert uses. Best effort: a mail failure never undoes a LINE push.
    let mailed = false;
    try {
        const lines = [`${displayName} ส่ง Case ใหม่`, ''];
        if (caseRef) lines.push(`HN / Ref: ${caseRef}`);
        if (customer) lines.push(`ผู้ป่วย: ${customer}`);
        if (disease) lines.push(`โรค: ${disease}`);
        if (systemLabel) lines.push(`ระบบ: ${systemLabel}`);
        lines.push(`Note: ${noteText}`, '', `เปิดหน้า admin: ${adminUri}`, '', 'ส่งอัตโนมัติจาก INTERN-PORT เมื่อ intern ส่ง Case');
        // HTML part: the long admin URL becomes a short "เปิดหน้า admin" link; the plain-text part keeps the full URL as a fallback.
        const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const html = '<div style="white-space:pre-wrap;font-family:sans-serif">' +
            lines.map(l => l.startsWith('เปิดหน้า admin:') ? `<a href="${adminUri}">เปิดหน้า admin</a>` : esc(l)).join('\n') + '</div>';
        await sendAdminMail('INTERN-PORT Cases', `🩺 Case ใหม่ · ${displayName} · ${caseRef || disease || 'Untitled'}`.slice(0, 200), lines.join('\n'), html);
        mailed = true;
        console.log(`[notifyAdminOnNewCase] MAILED  case=${caseDocId}  user=${displayName}`);
    } catch (err) {
        console.error(`[notifyAdminOnNewCase] MAIL_FAILED  case=${caseDocId}  message=${JSON.stringify((err && err.message) || 'unknown')}`);
    }
    results.push({ target: 'mail', ok: mailed });
    // Telegram (2026-11-07): the headline only — no HN, no patient (the chat is not end-to-end encrypted).
    await sendTelegram('notifyAdminOnNewCase', `🩺 New case · ${displayName}${disease ? ' · ' + disease : ''}`);

    const pushedCount = results.filter(r => r.ok && r.target !== 'mail').length;
    return { ok: pushedCount > 0 || mailed, pushed: pushedCount > 0, pushedCount, mailed, results, caseDocId };
});

// ============================================================
// notifyAdminOnNewProduct  (Product Listing instant notify)
// ------------------------------------------------------------
// The Case sibling of this function shipped with Alabasta Phase 2b;
// Product Listing (V96.36-V96.40) never got one, so a submitted
// listing was invisible until the 16:00 digest. Same caller-side
// shape as notifyAdminOnNewCase — asia-southeast3 has no Eventarc,
// so no Firestore trigger is possible. See memory
// `feedback_firestore_trigger_region_limitation`.
//
// Caller: public/index.html  submitProduct()
//
// Input:  { productDocId: string }
// Auth:   signed-in, and the caller must own the listing.
// Output: { ok, pushed, pushedCount, results, productDocId } — or
//         { skipped, reason }. Best-effort: the listing is already
//         written when this runs, so the LIFF side logs and moves on.
//
// Unlike notifyAdminOnNewCase this routes through resolveLineTargets
// + pushLineFlex (both hoisted declarations further down the file),
// which the Case function predates. That buys the line_usage quota
// counter for free — Case pushes are still uncounted.
//
// Both targets get the SAME bubble. Nothing here is a score or a
// ranking, so the #862 rule about not naming people in the group
// does not apply: a new listing is the intern's own work, exactly
// like the Case notify that already names them.
//
// Secrets: LINE_CHANNEL_ACCESS_TOKEN, ADMIN_LINE_USER_ID,
//          ADMIN_LINE_GROUP_ID  (all already provisioned)
// ============================================================
exports.notifyAdminOnNewProduct = onCall(
    { secrets: ['LINE_CHANNEL_ACCESS_TOKEN', 'ADMIN_LINE_USER_ID', 'ADMIN_LINE_GROUP_ID', ...TG_SECRETS] },
    async (request) => {
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Login required');
    }

    const productDocId = (request.data || {}).productDocId || '';
    if (!productDocId) {
        throw new HttpsError('invalid-argument', 'productDocId required');
    }

    let p;
    try {
        const doc = await admin.firestore()
            .collection('product_listings').doc(productDocId).get();
        if (!doc.exists) {
            console.warn(`[notifyAdminOnNewProduct] product ${productDocId} not found`);
            return { skipped: true, reason: 'product-not-found' };
        }
        p = doc.data() || {};
    } catch (err) {
        console.error(`[notifyAdminOnNewProduct] failed to read product ${productDocId}:`, err.message);
        throw new HttpsError('internal', 'failed to read product');
    }

    // Ownership check (the Case function has no equivalent). Every push spends
    // one of the OA's 300 monthly messages, so a signed-in client must not be
    // able to announce a listing that is not theirs.
    if (p.authUid && p.authUid !== request.auth.uid) {
        console.warn(`[notifyAdminOnNewProduct] caller ${request.auth.uid} does not own product ${productDocId}`);
        return { skipped: true, reason: 'not-owner' };
    }
    if (!(await notifyOnce.firstTime(admin.firestore(), 'product_' + productDocId))) return { skipped: true, reason: 'already-notified' };   // 🔒 2026-12-16

    if (!process.env.LINE_CHANNEL_ACCESS_TOKEN) {
        console.warn(`[notifyAdminOnNewProduct] LINE_CHANNEL_ACCESS_TOKEN missing — skipping push for product=${productDocId}`);
        return { skipped: true, reason: 'token-missing' };
    }
    const targets = resolveLineTargets('notifyAdminOnNewProduct');
    if (!targets.length) return { skipped: true, reason: 'admin-id-missing' };

    // Sanitize + truncate everything that reaches the bubble. `price` is a
    // number in the doc but is rendered from the raw value the intern typed,
    // so the message and the intern's success card cannot disagree.
    const displayName = String(p.displayName || 'Unknown').slice(0, 60);
    const name = String(p.name || 'Untitled').slice(0, 80);
    const category = String(p.categoryLabel || p.categoryKey || '').slice(0, 40);
    const packSize = String(p.packSize || '').slice(0, 40);
    const platforms = Array.isArray(p.platforms) ? p.platforms.map(x => String(x).slice(0, 20)).slice(0, 4) : [];
    const priceText = Number.isFinite(Number(p.price)) ? `฿${Number(p.price).toLocaleString('en-US')}` : '';
    const promoText = (p.promoPrice !== null && p.promoPrice !== undefined && Number.isFinite(Number(p.promoPrice)))
        ? ` → ฿${Number(p.promoPrice).toLocaleString('en-US')}` : '';
    const descRaw = String(p.description || '').replace(/\s+/g, ' ').trim();
    const descText = descRaw.length > 200 ? descRaw.slice(0, 197) + '…' : (descRaw || '(no description)');
    // Only an https URL can be a Flex hero; anything else renders as a broken box.
    const photoUrl = /^https:\/\//.test(String(p.photoUrl || '')) ? String(p.photoUrl) : '';

    const altText = `🛒 New product: ${name} from ${displayName}`.slice(0, 400);
    const adminUri = 'https://mlpditto.github.io/INTERN-PORT/admin.html';

    const subtitleParts = [];
    if (category) subtitleParts.push(category);
    if (packSize) subtitleParts.push(packSize);
    const subtitle = subtitleParts.length ? subtitleParts.join(' · ') : 'New submission';

    const detailRows = [
        { type: 'text', text: name, size: 'sm', color: '#14532d', weight: 'bold', wrap: true }
    ];
    if (priceText) {
        detailRows.push({ type: 'text', text: `💰 ${priceText}${promoText}`, size: 'sm', color: '#166534', wrap: true });
    }
    if (platforms.length) {
        detailRows.push({ type: 'text', text: `📲 ${platforms.join(', ')}`, size: 'xs', color: '#94a3b8', wrap: true });
    }
    detailRows.push({ type: 'separator', margin: 'sm' });
    detailRows.push({ type: 'text', text: descText, wrap: true, size: 'sm', color: '#1f2937', margin: 'sm' });

    const bubble = {
        type: 'bubble',
        size: 'kilo',
        header: {
            type: 'box',
            layout: 'vertical',
            backgroundColor: '#16a34a',
            paddingAll: '12px',
            contents: [
                { type: 'text', text: '🛒 New Product Listing', weight: 'bold', size: 'sm', color: '#ffffff' },
                { type: 'text', text: `${displayName} · ${subtitle}`, size: 'xs', color: '#dcfce7', margin: 'xs', wrap: true }
            ]
        },
        body: {
            type: 'box',
            layout: 'vertical',
            paddingAll: '16px',
            spacing: 'sm',
            contents: detailRows
        },
        footer: {
            type: 'box',
            layout: 'vertical',
            paddingAll: '12px',
            contents: [
                {
                    type: 'button',
                    style: 'primary',
                    color: '#16a34a',
                    height: 'sm',
                    action: { type: 'uri', label: 'Review in Admin →', uri: adminUri }
                }
            ]
        }
    };
    if (photoUrl) {
        bubble.hero = { type: 'image', url: photoUrl, size: 'full', aspectRatio: '20:13', aspectMode: 'cover' };
    }

    const flex = { type: 'flex', altText: altText, contents: bubble };
    if (!PRODUCT_LINE_PUSH) {
        const tg = await sendTelegram('notifyAdminOnNewProduct', altText);
        return { ok: tg.ok, pushed: false, pushedCount: 0, telegram: tg.ok, results: [], productDocId };
    }
    const results = await pushLineFlex(
        'notifyAdminOnNewProduct',
        targets,
        () => flex,
        `product=${productDocId}  user=${displayName}  name=${name}`
    );

    const pushedCount = results.filter(r => r.ok).length;
    return { ok: pushedCount > 0, pushed: pushedCount > 0, pushedCount, results, productDocId };
});

// ============================================================
// notifyPurgeDigest (V93.20 / Phase B of V92.16 Trash series)
// ------------------------------------------------------------
// Weekly Cloud Scheduler job that scans `learning_path_entries`
// for entries whose `deleteAt` falls within the next 7 days, then
// pushes a single Flex Message digest to ADMIN_LINE_USER_ID. The
// admin already has the Trash UI with countdown badges; this is
// supplementary — gives an out-of-band heads-up so soft-deleted
// notes that are still useful can be restored before TTL purges
// them permanently.
//
// Schedule: every Monday 09:00 Asia/Bangkok.
// Window:   `deleteAt > now AND deleteAt < now + 7 days`.
// Skip:     no entries in window → no LINE push (no spam).
// Region:   us-central1 to match the rest of the codebase. The
//           Firestore read crosses regions (db is asia-southeast3)
//           — adds latency but no functional issue for a weekly job.
//
// Note: actual Firestore TTL purges only happen if the Console
// policy is enabled (item #20 in pending_optional). Until then,
// this digest is informational — the docs are flagged for delete
// but never actually purged. After Console TTL setup, the digest
// becomes a real "last chance to restore" alert.
//
// Required secrets (already provisioned for the v94.40 admin
// new-case notification — re-used here):
//   - LINE_CHANNEL_ACCESS_TOKEN
//   - ADMIN_LINE_USER_ID  (single LINE userId starting with 'U')
// ============================================================
// 🌞 Nika: published Codex + Articles into the search store, every night (nika-sync.js). Nothing from users, cases or quizzes.
exports.syncNikaContent = onSchedule({
    schedule: '30 3 * * *',
    timeZone: 'Asia/Bangkok',
    region: 'us-central1',
    timeoutSeconds: 540,
    memory: '512MiB'
}, async () => {
    const auth = new GoogleAuth({ scopes: 'https://www.googleapis.com/auth/cloud-platform' });
    const token = await (await auth.getClient()).getAccessToken();
    const out = await require('./nika-sync').syncAll(admin.firestore(), axios, token.token || token);
    console.log('[syncNikaContent]', out);
});

// 🌞 Nika: an intern asks, the search store answers (nika-ask.js). Callable, so the count and the quiz pause live on the server.
// 🥣 Cereal Killer Phase 2 (owner 2026-11-22): the online referee — clients never write cereal_games; the killer's path lives in
// cereal_games/{id}/secret/killer (no client access). See functions/cereal-act.js and scripts/cereal-act-check.cjs.
exports.cerealAct = onCall({ timeoutSeconds: 30 }, async (request) => {
    return require('./cereal-act').handle(request, { db: admin.firestore(), FieldValue: admin.firestore.FieldValue, HttpsError, isAdmin: isAdminToken, now: Date.now(), rand: Math.random });
});

// 🌐 Rooms for 2-player games (owner 2026-11-26, ไพ่เงา B 🌐 with a friend + C 🔢 live room): the referee, see functions/room-act.js.
exports.roomAct = onCall({ timeoutSeconds: 30 }, async (request) => {
    return require('./room-act').handle(request, { db: admin.firestore(), HttpsError, now: Date.now(), rand: Math.random });
});

// 📝 Profile change log (owner 2026-12-12): every users/{userId} update that changes a profile field → profile_change_logs, with the
// editor (auth context) and `suspicious` when the editor is not a proven owner. Admin-read-only. See functions/profile-log.js.
// The database is in asia-southeast3, where Cloud Functions refuses Firestore triggers ("Trigger region 'asia-southeast3' is not supported").
// So this is NOT deployed by `firebase deploy`: it runs as the Cloud Run service `profile-change-log-run` (asia-southeast1) behind a
// hand-made Eventarc trigger in asia-southeast3 — `bash scripts/deploy-profile-log-run.sh`. The export only exists inside that service
// (PROFILE_LOG_RUN=1), so a full `firebase deploy --only functions` neither fails on it nor tries to create it.
if (process.env.PROFILE_LOG_RUN === "1") exports.logProfileChange = require("firebase-functions/v2/firestore").onDocumentUpdatedWithAuthContext(
    { document: "users/{userId}", region: "asia-southeast1", timeoutSeconds: 30, memory: "256MiB", maxInstances: 10 },
    async (event) => {
        const db = admin.firestore();
        const one = async (col, id) => { const s = await db.collection(col).doc(id).get(); return s.exists ? s.data() : null; };
        try {
            await require("./profile-log").handle(event, {
                getUser: async (uid) => { try { return await admin.auth().getUser(uid); } catch (_) { return null; } },
                getVerification: (uid) => one("auth_link_verifications", uid),
                getLink: (uid) => one("user_auth_links", uid),
                ownerEmail: "medlifeplus@gmail.com",
                now: () => require("firebase-admin/firestore").FieldValue.serverTimestamp(),
                write: (doc) => db.collection("profile_change_logs").add(doc),
            });
        } catch (e) { console.error("logProfileChange", event.params && event.params.userId, e && e.message); }
    });

// 🔔 owner 2026-12-12 ("ส่งเข้า Telegram"): suspicious profile edits → the ADMIN Telegram chat, one digest message per edited user
// every 10 minutes (functions/profile-log.js digest). Minimal content: time, nickname, field names, reasons + admin link. No LINE.
exports.profileAlertDigest = onSchedule({ schedule: "every 10 minutes", timeZone: "Asia/Bangkok", region: "asia-southeast1", timeoutSeconds: 60, memory: "256MiB", secrets: [...TG_SECRETS] }, async () => {
    const db = admin.firestore(), stateRef = db.collection("system_state").doc("profileAlertDigest");
    try {
        const r = await require("./profile-log").digest({
            nowMs: Date.now(),
            getState: async () => { const s = await stateRef.get(); return s.exists ? s.data() : null; },
            setState: (v) => stateRef.set(v, { merge: true }),
            listSuspicious: async (sinceMs) => (await db.collection("profile_change_logs").where("suspicious", "==", true)
                .where("at", ">", admin.firestore.Timestamp.fromMillis(sinceMs)).orderBy("at", "desc").limit(200).get()).docs
                .map((d) => { const x = d.data(); return { userId: x.userId, atMs: x.at && x.at.toMillis ? x.at.toMillis() : 0, changes: x.changes || [], reasons: x.reasons || [] }; }),
            getUser: async (id) => { const s = await db.collection("users").doc(id).get(); return s.exists ? s.data() : null; },
            send: (text) => sendTelegram("profileAlertDigest", text),
        });
        if (r.sent) console.log("profileAlertDigest sent", r.sent, "of", r.of);
    } catch (e) { console.error("profileAlertDigest", e && e.message); }
});

// 🪙 Point awards on the server (owner 2026-11-30, round 1): the intern page asks, this decides the amount / caps / Bangkok date and writes
// users.score / .beri with its ledger doc. One callable, `awardAct({ kind, ...ids })` — see functions/award-act.js, docs/features/award-server.md.
// 🔐 Stage A (owner 2026-12-12): prove the LINE account behind an anonymous sign-in with the LIFF ID token and record it
// (auth_link_verifications + user_auth_links.verified + claim lineUid). Dual-write: the page still writes its own link. See functions/link-line.js.
exports.linkLine = onCall({ timeoutSeconds: 20 }, async (request) => {
    const cd = require('./cert-download');
    return require('./link-line').handle(request, { db: admin.firestore(), auth: admin.auth(), verify: (t) => cd.verifyLineIdToken(axios, t), HttpsError, FieldValue: admin.firestore.FieldValue });
});

exports.awardAct = onCall({ timeoutSeconds: 30 }, async (request) => {
    return require('./award-act').handle(request, { db: admin.firestore(), HttpsError, now: Date.now(), FieldValue: admin.firestore.FieldValue, Timestamp: admin.firestore.Timestamp });
});

// 🧪 Tester codes (owner 2026-11-27, pick B + C): a group code / LINE link → a minimal tester account, see functions/tester-claim.js.
exports.claimTester = onCall({ timeoutSeconds: 30 }, async (request) => {
    return require('./tester-claim').handle(request, { db: admin.firestore(), HttpsError, now: Date.now(), FieldValue: admin.firestore.FieldValue });
});

// 🐞 Report a bug → GitHub Issue (owner 2026-12-19, docs/features/bug-report.md, functions/bug-report.js). The repo is public:
// text is scrubbed + piiMasked before posting; screenshot + console errors stay in bug_reports / bug-shots for the team (Nika).
// GITHUB_ISSUES_TOKEN = the owner's fine-grained token (this repo only, Issues read/write). All three secrets must exist BEFORE any
// functions deploy. DRY RUN IS THE DEFAULT (owner 2026-12-19 "ดูใน Nika ก่อน 1 สัปดาห์"): nothing goes to GitHub until an admin sets
// app_settings/bug_report { public: true } (no redeploy); BUG_ISSUE_DRY_RUN=1 forces dry run whatever the setting says.
const BUG_SECRETS = ['GITHUB_ISSUES_TOKEN', 'PII_MASK_KEY', 'BUG_HASH_SALT'];
async function bugDeps() {
    const bug = require('./bug-report'), db = admin.firestore();
    return {
        db, HttpsError, now: Date.now(), FieldValue: admin.firestore.FieldValue, isAdmin: isAdminToken,
        salt: process.env.BUG_HASH_SALT || '', dryRun: await bug.isDryRun(db, process.env),
        mask: async (t) => (await piiMask.mask(t, { key: process.env.PII_MASK_KEY, post: axios.post })).text,
        github: bug.github(process.env.GITHUB_ISSUES_TOKEN || '', axios.post, axios.get),
        saveImage: (p, buf) => admin.storage().bucket('intern-port-edfa7.firebasestorage.app').file(p).save(buf, { contentType: 'image/jpeg', resumable: false })
    };
}
exports.reportBug = onCall({ secrets: BUG_SECRETS, timeoutSeconds: 60, memory: '256MiB', maxInstances: 5 }, async (request) => {
    return require('./bug-report').handle(request, await bugDeps());
});
exports.bugPublish = onCall({ secrets: BUG_SECRETS, timeoutSeconds: 60, memory: '256MiB', maxInstances: 2 }, async (request) => {
    return require('./bug-report').publish(request, await bugDeps());
});
exports.bugIssueSync = onSchedule({ schedule: "every 30 minutes", timeZone: "Asia/Bangkok", region: "asia-southeast1", timeoutSeconds: 120, memory: "256MiB", secrets: BUG_SECRETS }, async () => {
    const out = await require('./bug-report').sync(await bugDeps());
    if (out.closed) console.log('bugIssueSync', out);
});

// 🔔 Intern notifications on Telegram (owner 2026-12-04, docs/features/telegram-notify.md) — bot @MLPint_bot, its own two secrets.
// tgLinkCode: a signed-in intern with a users doc gets a one-time code (10 min) for https://t.me/MLPint_bot?start=<code>.
exports.tgLinkCode = onCall({ timeoutSeconds: 30 }, async (request) => {
    return tgNotify.issueCode(request, tgNotifyDeps());
});
// tgUnlink: the app's Unlink button (tells the chat when the token is there).
exports.tgUnlink = onCall({ secrets: TG_NOTIFY_SECRETS, timeoutSeconds: 30 }, async (request) => {
    return tgNotify.unlinkUser(request, tgNotifyDeps());
});
// tgNotifyBot: the bot's webhook, same pattern as wolfBot — 403 without the secret_token set in setWebhook, 200 after it (so
// Telegram never retries a bad update forever), the token never logged. /start <code> links, /stop unlinks.
exports.tgNotifyBot = onRequest({ secrets: tgNotify.TG_HOOK_SECRETS, timeoutSeconds: 60 }, async (req, res) => {
    const want = process.env.TELEGRAM_NOTIFY_HOOK_SECRET;
    if (req.method !== 'POST' || !want || req.get('X-Telegram-Bot-Api-Secret-Token') !== want) return res.status(403).send('forbidden');
    try {
        const r = await tgNotify.handleUpdate(req.body, tgNotifyDeps());
        console.log('[tgNotifyBot] ' + r.action);
    } catch (e) {
        console.error('[tgNotifyBot] ' + (e && e.message));
    }
    res.status(200).send('ok');
});

// 🐺 Werewolf Phase 1 (owner 2026-11-23, docs/WEREWOLF-PLAN.md): the Telegram game bot's webhook — a NEW bot, not the admin
// alerts bot. Telegram sends each update with the secret_token set in setWebhook; anything without it gets 403. Always 200
// after that, so Telegram does not retry a bad update forever. Errors never log the token (it is in the request URL).
let wolfBotName = null;
async function wolfTg(method, body) {
    try {
        return (await axios.post('https://api.telegram.org/bot' + process.env.TELEGRAM_WOLF_TOKEN + '/' + method, body, { timeout: 8000 })).data.result;
    } catch (e) {
        const desc = (e && e.response && e.response.data && e.response.data.description) || 'network';
        throw new Error(method + ' ' + (e && e.response ? e.response.status : 'no-response') + ' ' + String(desc).slice(0, 200));
    }
}
// 🐺 Clock C1 (owner 2026-11-26): a live ⏳ per phase. At each phase start wolf-bot enqueues one Cloud Task per 30 s and one at
// the deadline into queue wolf-phase (us-central1); each POSTs to wolfPhase with the hook secret in X-Wolf-Task-Secret, which
// edits the phase message or ends the phase on the second. Owner setup, once: enable cloudtasks.googleapis.com and
// `gcloud tasks queues create wolf-phase --location=us-central1` (the runtime service account needs roles/cloudtasks.enqueuer;
// the default compute account has it). Until then every enqueue fails quietly and wolfTick (1 min) runs the game as before.
const WOLF_QUEUE = 'wolf-phase', WOLF_LOC = 'us-central1';
async function wolfEnqueue(name, delaySec, body) {
    const project = process.env.GCLOUD_PROJECT || JSON.parse(process.env.FIREBASE_CONFIG || '{}').projectId;
    const parent = `projects/${project}/locations/${WOLF_LOC}/queues/${WOLF_QUEUE}`;
    const client = await new GoogleAuth({ scopes: 'https://www.googleapis.com/auth/cloud-platform' }).getClient();
    try {
        await client.request({ url: `https://cloudtasks.googleapis.com/v2/${parent}/tasks`, method: 'POST', data: { task: {
            name: `${parent}/tasks/${name}`,
            scheduleTime: new Date(Date.now() + delaySec * 1000).toISOString(),
            httpRequest: { httpMethod: 'POST', url: `https://${WOLF_LOC}-${project}.cloudfunctions.net/wolfPhase`,
                headers: { 'Content-Type': 'application/json', 'X-Wolf-Task-Secret': process.env.TELEGRAM_WOLF_HOOK_SECRET || '' },
                body: Buffer.from(JSON.stringify(body)).toString('base64') } } } });
    } catch (e) {
        if (e && e.response && e.response.status === 409) return;   // that step is queued already (two presses at once, a retry)
        throw new Error('tasks ' + (e && e.response ? e.response.status : 'network') + ' ' + String((e && e.message) || '').slice(0, 200));
    }
}
const wolfDeps = () => ({
    db: admin.firestore(), tg: wolfTg, now: Date.now(), rng: Math.random, tasks: wolfEnqueue,
    botName: async () => wolfBotName || (wolfBotName = (await wolfTg('getMe', {})).username)
});
exports.wolfBot = onRequest({ secrets: ['TELEGRAM_WOLF_TOKEN', 'TELEGRAM_WOLF_HOOK_SECRET'], timeoutSeconds: 60 }, async (req, res) => {
    const want = process.env.TELEGRAM_WOLF_HOOK_SECRET;
    if (req.method !== 'POST' || !want || req.get('X-Telegram-Bot-Api-Secret-Token') !== want) return res.status(403).send('forbidden');
    try {
        await require('./wolf-bot').handle(req.body, wolfDeps());
    } catch (e) {
        console.error('[wolfBot] ' + (e && e.message));
    }
    res.status(200).send('ok');
});
// 🐺 Clock C1: the Cloud Task target. Always 200 after the secret check — a failed task would be retried, and a stale step must not be.
exports.wolfPhase = onRequest({ secrets: ['TELEGRAM_WOLF_TOKEN', 'TELEGRAM_WOLF_HOOK_SECRET'], timeoutSeconds: 60 }, async (req, res) => {
    const want = process.env.TELEGRAM_WOLF_HOOK_SECRET;
    if (req.method !== 'POST' || !want || req.get('X-Wolf-Task-Secret') !== want) return res.status(403).send('forbidden');
    try {
        await require('./wolf-bot').phase(req.body, wolfDeps());
    } catch (e) {
        console.error('[wolfPhase] ' + (e && e.message));
    }
    res.status(200).send('ok');
});
// 🐺 Werewolf Phase 2 (owner pick Q6: a 1-minute clock, nothing new to enable): ends every night / talk / vote whose deadline
// has passed. A phase where everyone already pressed moves on at once from wolfBot; with Clock C1 the Cloud Task ends it on
// the second, so this only catches a room whose tasks never ran (queue missing, enqueue failed).
exports.wolfTick = onSchedule({
    schedule: 'every 1 minutes',
    timeZone: 'Asia/Bangkok',
    region: 'us-central1',
    secrets: ['TELEGRAM_WOLF_TOKEN', 'TELEGRAM_WOLF_HOOK_SECRET']
}, async () => {
    try {
        await require('./wolf-bot').tick(wolfDeps());
    } catch (e) {
        console.error('[wolfTick] ' + (e && e.message));
    }
});

exports.askNika = onCall({ timeoutSeconds: 60 }, async (request) => {
    const auth = new GoogleAuth({ scopes: 'https://www.googleapis.com/auth/cloud-platform' });
    return require('./nika-ask').handle(request, {
        db: admin.firestore(), FieldValue: admin.firestore.FieldValue, HttpsError, isAdmin: isAdminToken, dayKey: digestDayKey(), now: Date.now(),
        token: async () => { const t = await (await auth.getClient()).getAccessToken(); return t.token || t; },
        post: async (url, body, token) => (await axios.post(url, body, { headers: { Authorization: 'Bearer ' + token, 'x-goog-user-project': 'intern-port-edfa7' }, timeout: 45000 })).data
    });
});

exports.notifyPurgeDigest = onSchedule({
    schedule: 'every monday 09:00',
    timeZone: 'Asia/Bangkok',
    region: 'us-central1',
    secrets: ['LINE_CHANNEL_ACCESS_TOKEN', 'ADMIN_LINE_USER_ID', ...TG_SECRETS]
}, async (event) => {
    const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
    const adminLineId = process.env.ADMIN_LINE_USER_ID;
    if (!accessToken) {
        console.warn('[notifyPurgeDigest] LINE_CHANNEL_ACCESS_TOKEN missing — skipping');
        return;
    }
    if (!adminLineId || typeof adminLineId !== 'string' || !adminLineId.startsWith('U')) {
        console.warn(`[notifyPurgeDigest] ADMIN_LINE_USER_ID missing or invalid — skipping`);
        return;
    }

    const now = admin.firestore.Timestamp.now();
    const sevenDaysLater = admin.firestore.Timestamp.fromMillis(now.toMillis() + 7 * 24 * 60 * 60 * 1000);

    let snap;
    try {
        snap = await admin.firestore()
            .collection('learning_path_entries')
            .where('deleteAt', '>', now)
            .where('deleteAt', '<', sevenDaysLater)
            .orderBy('deleteAt', 'asc')
            .get();
    } catch (err) {
        console.error('[notifyPurgeDigest] Firestore query failed:', err.message);
        return;
    }

    if (snap.empty) {
        console.log('[notifyPurgeDigest] no entries in 7-day window — skipping push');
        return;
    }

    const lang = await resolvePreferredLanguage(adminLineId);
    const total = snap.size;
    const SHOW_MAX = 5;
    const shown = snap.docs.slice(0, SHOW_MAX);
    const overflow = Math.max(0, total - SHOW_MAX);

    const titleLines = shown.map(doc => {
        const data = doc.data() || {};
        const t = String(data.title || 'Untitled').replace(/\s+/g, ' ').trim().slice(0, 60);
        return `• ${t || 'Untitled'}`;
    });

    const headerText = lineT('purgeDigest', 'title', lang);
    const introText = lineFmtPurgeIntro(lang, total);
    const ctaText = lineT('purgeDigest', 'cta', lang);
    const buttonText = lineT('purgeDigest', 'button', lang);
    const overflowText = overflow > 0 ? lineFmtMoreCount(lang, overflow) : '';
    const altText = `${headerText} (${total})`.slice(0, 400);
    const adminUri = 'https://mlpditto.github.io/INTERN-PORT/admin.html';

    const bodyContents = [
        { type: 'text', text: introText, size: 'sm', color: '#1f2937', wrap: true, weight: 'bold' },
        { type: 'separator', margin: 'sm' },
        ...titleLines.map(line => ({ type: 'text', text: line, size: 'xs', color: '#475569', wrap: true, margin: 'xs' }))
    ];
    if (overflowText) {
        bodyContents.push({ type: 'text', text: overflowText, size: 'xs', color: '#94a3b8', style: 'italic', margin: 'sm' });
    }
    bodyContents.push({ type: 'separator', margin: 'sm' });
    bodyContents.push({ type: 'text', text: ctaText, size: 'xs', color: '#dc2626', wrap: true, weight: 'bold', margin: 'sm' });

    const flex = {
        type: 'flex',
        altText: altText,
        contents: {
            type: 'bubble',
            size: 'kilo',
            header: {
                type: 'box',
                layout: 'vertical',
                backgroundColor: '#dc2626',
                paddingAll: '12px',
                contents: [{ type: 'text', text: headerText, weight: 'bold', size: 'sm', color: '#ffffff' }]
            },
            body: {
                type: 'box',
                layout: 'vertical',
                paddingAll: '16px',
                spacing: 'none',
                contents: bodyContents
            },
            footer: {
                type: 'box',
                layout: 'vertical',
                paddingAll: '12px',
                contents: [{
                    type: 'button', style: 'primary', color: '#dc2626', height: 'sm',
                    action: { type: 'uri', label: buttonText, uri: adminUri }
                }]
            }
        }
    };

    if (PURGE_LINE_PUSH) try {
        await axios.post('https://api.line.me/v2/bot/message/push', {
            to: adminLineId,
            messages: [flex]
        }, {
            headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
            timeout: 8000
        });
        console.log(`[notifyPurgeDigest] PUSHED  count=${total}  shown=${shown.length}  overflow=${overflow}  lang=${lang}`);
    } catch (err) {
        const status = err && err.response ? err.response.status : null;
        const lineMessage = (err && err.response && err.response.data && err.response.data.message) || (err && err.message) || 'unknown';
        console.error(`[notifyPurgeDigest] PUSH_FAILED  status=${status || 'no-response'}  count=${total}  message=${JSON.stringify(lineMessage)}`);
    }
    await sendTelegram('notifyPurgeDigest', altText);
});

// pingRestrictedGeminiModels (V96.85: RETIRED) — bimonthly keep-alive that
// preserved 90-day access to gemini-2.5-flash / gemini-2.5-flash-lite on
// Vertex AI. Google discontinues the whole Gemini 2.5 family on Vertex on
// 2026-10-20 (email 2026-07-29), so there is nothing left to keep alive.
// Deployed function removed via `firebase functions:delete
// pingRestrictedGeminiModels --region us-central1`.

// ============================================================
// LINE group quiz visibility (2026-08-14)
// ------------------------------------------------------------
// Two functions, both pushing to the same targets as
// notifyAdminOnNewCase (ADMIN_LINE_USER_ID 1:1 + optional
// ADMIN_LINE_GROUP_ID group):
//
//   notifyQuizDigest    — scheduled 16:00 Asia/Bangkok (was 20:00 until
//                         2026-08-15). "What went live today" + "who did a
//                         quiz today" + "who still hasn't" for active
//                         quizzes whose deadline hasn't passed. The window
//                         is a rolling 24h, not midnight-to-now, so moving
//                         the hour shifts the frame without leaving a gap
//                         or double-reporting anyone.
//   notifyQuizSubmitted — callable, fires per submission but ONLY for
//                         quizzes the admin flagged `notifyGroup:true`
//                         (Quiz Engine checkbox). Keeping the instant
//                         channel opt-in is what stops the OA's shared
//                         monthly message quota being spent on routine
//                         submissions.
//
// Privacy split (user decision 2026-08-14): the GROUP copy never shows
// a score — only "name · quiz". The admin 1:1 copy carries the score.
// Both come from one builder switched by `target.withScores`.
//
// No Firestore trigger — asia-southeast3 has no Eventarc support, see
// memory feedback_firestore_trigger_region_limitation.
// ============================================================
const QUIZ_SUBMITTED_STATUSES = ['pending', 'completed', 'graded', 'approved'];

// Why a target was rejected, in a form that never prints the id itself. A LINE
// id that fails its prefix test is nearly always a copy-paste artefact — a
// leading space or newline, or a value pasted into the wrong secret — so the
// shape alone (length, first character, stray whitespace) separates those
// cases. The value must stay out of Cloud Logging: see memory
// feedback_firebase_secrets_access.
// Note this only sees ids that fail the PREFIX test. A trailing newline still
// starts with 'U'/'C', so it passes here and instead surfaces at push time as
// PUSH_FAILED code=invalid status=400 — already loud, so it is left alone.
function describeRejectedLineTarget(envName, raw, expected) {
    if (raw === undefined || raw === null || raw === '') return `${envName} is not set`;
    if (typeof raw !== 'string') return `${envName} is a ${typeof raw}, expected a string`;
    const stray = raw.trim().length !== raw.length ? ', has surrounding whitespace' : '';
    return `${envName} does not start with ${expected} (len=${raw.length}, first=${JSON.stringify(raw.charAt(0))}${stray})`;
}

// Push targets shared by both functions. Empty = nothing configured,
// caller no-ops (so the deploy is safe before the group secret exists).
function resolveLineTargets(tag) {
    const adminLineId = process.env.ADMIN_LINE_USER_ID;
    const adminGroupId = process.env.ADMIN_LINE_GROUP_ID;
    const targets = [];
    // One warn per REJECTED target. This used to warn only when every target was
    // rejected, so losing one of the two logged nothing at all — pushLineFlex
    // only ever logs the targets it is handed, and a target dropped here never
    // reaches it. That blind spot got worse when V98.09 made the digest
    // group-only (see the .filter in runQuizDigest): ADMIN_LINE_GROUP_ID alone
    // going bad now takes the entire digest down, and nothing else in the
    // pipeline would say so.
    if (adminLineId && typeof adminLineId === 'string' && adminLineId.startsWith('U')) {
        targets.push({ to: adminLineId, label: 'admin-1on1', withScores: true });
    } else {
        console.warn(`[${tag}] admin-1on1 target unavailable — ${describeRejectedLineTarget('ADMIN_LINE_USER_ID', adminLineId, "'U'")}`);
    }
    if (adminGroupId && typeof adminGroupId === 'string' && /^[CR]/.test(adminGroupId)) {
        targets.push({ to: adminGroupId, label: 'group', withScores: false });
    } else {
        console.warn(`[${tag}] group target unavailable — ${describeRejectedLineTarget('ADMIN_LINE_GROUP_ID', adminGroupId, "'C' or 'R'")}`);
    }
    if (!targets.length) console.warn(`[${tag}] no valid push target — skipping`);
    return targets;
}

// Attempt doc ids are `${quizId}_${userId}` and quiz ids never contain
// "_" (Firestore auto-ids are alphanumeric) — same assumption the admin
// UI already makes with `attemptId.split('_')[0]`.
function splitAttemptId(attemptId) {
    const sep = String(attemptId || '').indexOf('_');
    if (sep <= 0) return { quizId: '', userId: '' };
    return { quizId: attemptId.slice(0, sep), userId: attemptId.slice(sep + 1) };
}

// Push one Flex per target, each built independently so the group copy
// can differ from the 1:1 copy. A failure on one target never blocks
// the other (e.g. OA kicked from the group).
// V97.53: observability — LINE push quota counter. Until now every push was
// recorded ONLY as a console.log line, which the admin browser cannot read
// (Cloud Logging needs a service account + the Logging API), so there was no way
// to answer "how many digests went out this month" or "how close are we to the
// OA's 300-messages/month free-tier cap" — the cap this whole
// push channel stays opt-in to respect. One doc per Bangkok MONTH in line_usage/{YYYY-MM}; atomic
// FieldValue.increment keeps it a cheap read-free merge, same shape as
// recordAiUsage's ai_usage/{YYYY-MM-DD}.
//
// Counts SUCCESSFUL pushes only — a failed push never reaches LINE and so never
// bills against the quota. Counts PER TARGET, because a run that pushes to both
// the group and the admin 1:1 spends two messages, not one.
// Best-effort: a counter write must never break the notification itself.
async function recordLinePush(tag, okCount) {
    if (!okCount) return;
    try {
        const now = new Date();
        const month = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' }).slice(0, 7); // YYYY-MM
        const day = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });               // YYYY-MM-DD
        const inc = (n) => admin.firestore.FieldValue.increment(n);
        // Firestore map keys can't contain . ~ * / [ ] — sanitize like recordAiUsage.
        const safeTag = String(tag || 'unknown').replace(/[~*/\[\].]/g, '_').slice(0, 60) || 'unknown';
        await admin.firestore().collection('line_usage').doc(month).set({
            month: month,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            total: inc(okCount),
            byTag: { [safeTag]: inc(okCount) },
            byDay: { [day]: inc(okCount) }
        }, { merge: true });
    } catch (e) {
        console.warn('recordLinePush failed:', e && e.message);
    }
}

async function pushLineFlex(tag, targets, buildFlex, logSuffix, telegramExtra) {
    const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
    const results = [];
    for (const target of targets) {
        try {
            await axios.post('https://api.line.me/v2/bot/message/push', {
                to: target.to,
                messages: [buildFlex(target)]
            }, {
                headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
                timeout: 8000
            });
            console.log(`[${tag}] PUSHED  target=${target.label}  ${logSuffix}`);
            results.push({ target: target.label, ok: true });
        } catch (err) {
            const status = err && err.response ? err.response.status : null;
            const lineMessage = (err && err.response && err.response.data && err.response.data.message) || (err && err.message) || 'unknown';
            let code;
            if (status === 400) code = 'invalid';
            else if (status === 401) code = 'token';
            else if (status === 403) code = 'no-friend';
            else if (status === 404) code = 'invalid-user';
            else if (status === 429) code = 'rate-limit';
            else if (status >= 500 && status < 600) code = 'transient';
            else code = 'network';
            console.error(`[${tag}] PUSH_FAILED  target=${target.label}  code=${code}  status=${status || 'no-response'}  ${logSuffix}  message=${JSON.stringify(lineMessage)}`);
            results.push({ target: target.label, ok: false, code, status: status || null });
        }
    }
    // Telegram (2026-11-07): one copy per admin / group run — the group's line when there is one (it carries no score),
    // sent even when LINE refused (quota), when the copy matters most. Flood sends its own from sendFloodMail.
    const tgTarget = targets.find(t => t.label === 'group') || targets.find(t => t.label === 'admin-1on1');
    if (tgTarget && !/^flood|^notifyQuizSubmitted$/.test(tag)) {   // these send their own line
        // telegramExtra (2026-11-18): admin-only lines that must never reach LINE, e.g. the digest's 👀 Last seen list.
        try { const f = buildFlex(tgTarget) || {}; await sendTelegram(tag, (f.altText || f.text || '') + (telegramExtra || '')); }
        catch (e) { console.warn(`[telegram] ${tag} skipped:`, e && e.message); }
    }
    // One counter write per run, not per target — the increment carries the count.
    await recordLinePush(tag, results.filter(r => r.ok).length);
    return results;
}

// ============================================================
// watchLineQuota — a daily look at the Noti OA's OWN quota numbers (V102.479)
// ------------------------------------------------------------
// The line_usage/{month} counter above only sees pushes made through pushLineFlex; anything sent from OA Manager or another tool
// never reaches it (scripts/owner-status.cjs says as much), and the OA's free plan stops at 300 a month (cap hit 2026-08-27).
// LINE's Messaging API reports the number that is actually enforced: GET /v2/bot/message/quota ({type:'limited'|'none', value})
// and /quota/consumption ({totalUsage}) — the same figures the line-bot MCP's get_message_quota shows.
//   - writes them under line_usage/{month}.api (limit, used, tier, projected, runOutDay, checkedAt) for the dashboard chip + owner-status
//   - mails the owner when the tier goes UP for the month (watch → critical → full), once per tier (alert.lastMailedTier)
//   - NEVER pushes to LINE: the alert must not spend the quota it guards, and the digest is not a reliable daily message anyway
//     (group only since V98.09, silent on quiet days)
// Never throws: an API failure is recorded as api.error and nothing is mailed; a mail failure leaves lastMailedTier alone so the next
// day tries again.
async function runWatchLineQuota(deps) {
    const d = deps || {};
    const http = d.axios || axios, token = d.token !== undefined ? d.token : process.env.LINE_CHANNEL_ACCESS_TOKEN;
    const db = d.db || admin.firestore(), FV = d.FieldValue || admin.firestore.FieldValue, mail = d.sendMail || sendAdminMail;
    const { month, day, daysInMonth } = lineQuota.bangkokDayInfo(d.now || new Date());
    const ref = db.collection('line_usage').doc(month);
    let limit, used;
    try {
        if (!token) throw new Error('LINE_CHANNEL_ACCESS_TOKEN not set');
        const opts = { headers: { Authorization: 'Bearer ' + token }, timeout: 8000 };
        const [q, c] = await Promise.all([
            http.get('https://api.line.me/v2/bot/message/quota', opts),
            http.get('https://api.line.me/v2/bot/message/quota/consumption', opts)
        ]);
        limit = q && q.data && q.data.type === 'limited' ? Number(q.data.value) : null;
        used = Number(c && c.data && c.data.totalUsage);
        if (!isFinite(used)) throw new Error('quota consumption missing in the reply');
    } catch (e) {
        const msg = String((e && e.response && e.response.data && e.response.data.message) || (e && e.message) || 'unknown').slice(0, 200);
        console.warn('[watchLineQuota] LINE quota API failed:', msg);
        try { await ref.set({ api: { error: msg, errorAt: FV.serverTimestamp() } }, { merge: true }); } catch (_) { /* observability only */ }
        return { ok: false, error: msg };
    }
    const info = lineQuota.quotaTier({ limit, used, dayOfMonth: day, daysInMonth });
    let counter = null, byTag = {}, lastMailed = 'ok';
    try {
        const snap = await ref.get();
        const cd = snap && snap.exists ? (snap.data() || {}) : {};
        if (cd.total != null) counter = Number(cd.total) || 0;
        byTag = cd.byTag || {};
        lastMailed = (cd.alert && cd.alert.lastMailedTier) || 'ok';
    } catch (e) { console.warn('[watchLineQuota] counter read failed:', e && e.message); }
    await ref.set({ month, api: { limit, used, pct: info.pct, perDay: info.perDay, projected: info.projected, runOutDay: info.runOutDay, tier: info.tier, checkedAt: FV.serverTimestamp(), error: null } }, { merge: true });
    let mailed = false;
    if (lineQuota.tierRank(info.tier) > lineQuota.tierRank(lastMailed)) {
        try {
            const m = lineQuota.quotaMail({ month, day, limit, used, counter, byTag, pct: info.pct, perDay: info.perDay, projected: info.projected, runOutDay: info.runOutDay, tier: info.tier });
            await mail('INTERN-PORT LINE', m.subject, m.text);
            await (d.sendTelegram || sendTelegram)('watchLineQuota', m.subject);
            await ref.set({ alert: { lastMailedTier: info.tier, lastMailedAt: FV.serverTimestamp() } }, { merge: true });
            mailed = true;
        } catch (e) { console.error('[watchLineQuota] mail failed — will try again tomorrow:', e && e.message); }
    }
    console.log(`[watchLineQuota] ${month} LINE ${used}/${limit == null ? 'unlimited' : limit} tier=${info.tier} counter=${counter}${mailed ? ' MAILED' : ''}`);
    return { ok: true, tier: info.tier, used, limit, counter, mailed };
}

exports.watchLineQuota = onSchedule({
    schedule: '0 7 * * *',
    timeZone: 'Asia/Bangkok',
    region: 'us-central1',
    secrets: ['LINE_CHANNEL_ACCESS_TOKEN', 'GMAIL_APP_PASSWORD', ...TG_SECRETS]
}, async (event) => {
    await runWatchLineQuota();
});

// ============================================================
// notifyQuizSubmitted  (opt-in per-submission admin/group push)
// ------------------------------------------------------------
// Caller: public/index.html submitQuiz(), fire-and-forget after the
// attempt write, for every non-practice submission. Everything
// announced is re-read server-side — the client only says WHICH
// attempt to look at.
//
// Input:  { attemptId: string }   (`${quizId}_${userId}`)
// Auth:   any signed-in user (the intern submitting)
//
// Two independent halves:
//   1. pushQuizScoreToIntern — the submitter's own score, 1-on-1, on
//      EVERY non-practice submission. Always runs.
//   2. the admin + group announce below — fires ONLY when the admin set
//      quizzes.notifyGroup === true on that quiz. The OA's plan carries
//      300 messages/month shared across every push, so this stays opt-in
//      per quiz; the 16:00 digest already carries done-vs-pending for
//      everything else.
//
// V98.09: the automatic first-submitter / everyone-complete milestone
// push was removed (LINE quota cut). The quiz_notify_state collection it
// claimed against is no longer written.
// ============================================================

// ---- shared "active cohort" definition (V97.51 digest) ----
// `users` accumulates every account that ever opened the app, including admin
// and staff logins, test accounts and one-time visitors. Counting those makes
// the digest's done/total and its nag list wrong, so it narrows to the cohort
// through the helpers below.
// `users/{uid}.lastSeen` is written on every intern LIFF open
// (public/index.html), so it is an already-populated activity signal. No
// lastSeen at all = treated as inactive.
const NOTIFY_ACTIVE_DAYS = 30;
// Not the audience being chased on Public quizzes. Non-Public quizzes are
// already scoped by targetGroup, so this only bites on Public.
const NOTIFY_EXCLUDE_GROUPS = ['staff', 'preceptor'];
// Groups that are never NAMED in the group copy of the digest. The intern chat
// is where the roster is read out loud, and Pharmacists / Public are not part
// of that audience — a pharmacist's name in the intern group is noise to every
// reader and exposure to the one named. They stay in the cohort: still counted
// in done/total, still chased in the admin 1-on-1 copy, just not named in the
// group. Compared lowercase because users.group is admin-typed free text.
const DIGEST_UNNAMED_IN_GROUP = ['pharmacists', 'public'];
function unnamedInGroupCopy(group) {
    return DIGEST_UNNAMED_IN_GROUP.includes(String(group || '').trim().toLowerCase());
}

function userLastSeenMs(u) {
    if (u && u.lastSeen && typeof u.lastSeen.toMillis === 'function') return u.lastSeen.toMillis();
    if (u && u.lastSeen) return Date.parse(u.lastSeen);
    return NaN;
}

// Expects `active` and `ignored` already computed (the digest's own reader
// sets them) so this stays a pure, cheap filter.
//
// `ignored` is the admin's own call, made in User Hub (toggleIgnoreUser writes
// users.isIgnored). Until 2026-08-15 the notify paths never read it, so the
// only thing keeping anyone out was a stale lastSeen — which meant accounts the
// admin uses daily (their own admin login, phone-number test users) could never
// be excluded, while genuinely retired interns would silently reappear the
// moment they opened the app once. Recency and intent are different questions;
// this filter now asks both.
function activeCohort(users) {
    return (users || []).filter(u => u.active && !u.ignored && !NOTIFY_EXCLUDE_GROUPS.includes(u.group));
}

// Eligibility mirrors the intern app: assignedUsers when set, else
// everyone whose group matches targetGroup ("Public" = everyone).
function eligibleForQuiz(quizData, users) {
    const assigned = Array.isArray(quizData.assignedUsers) ? quizData.assignedUsers.filter(Boolean) : [];
    if (assigned.length) return users.filter(u => assigned.includes(u.id));
    const targetGroup = quizData.targetGroup || 'Public';
    return users.filter(u => targetGroup === 'Public' || u.group === targetGroup);
}

// Who still owes a quiz. Shared by the digest and the deadline alerts so the two
// can never disagree about "pending". Attempt ids are prefixed with the quiz id,
// so a documentId range read returns exactly this quiz's attempts. The upper
// bound is the quiz id + ` (0x60), the character right after _ (0x5F), so every
// quizId_* doc id sorts inside the range. Practice runs and non-submitted
// statuses do not count as done. No eligible users = no attempt read at all.
async function scanQuizPending(db, quizId, quizData, activeUsers) {
    const eligible = eligibleForQuiz(quizData, activeUsers);
    if (!eligible.length) return { eligible: eligible, doneIds: new Set(), missing: [] };
    const attemptSnap = await db.collection('quiz_attempts')
        .where(admin.firestore.FieldPath.documentId(), '>=', `${quizId}_`)
        .where(admin.firestore.FieldPath.documentId(), '<', quizId + '`')
        .get();
    const doneIds = new Set();
    attemptSnap.forEach(aDoc => {
        const a = aDoc.data() || {};
        if (a.isPractice === true) return;
        if (!QUIZ_SUBMITTED_STATUSES.includes(a.status)) return;
        doneIds.add(splitAttemptId(aDoc.id).userId);
    });
    return { eligible: eligible, doneIds: doneIds, missing: eligible.filter(u => !doneIds.has(u.id)) };
}

// ============================================================
// pushQuizScoreToIntern  (the 1-on-1 half of notifyQuizSubmitted)
// ------------------------------------------------------------
// Sends the submitter their OWN score, to their OWN chat, the moment they
// submit. This is the answer to "should the digest show scores": no — the
// group copy deliberately carries none, because a six-person cohort can
// identify everyone in it and a ranked score list there is a public callout.
// A 1-on-1 push gives the intern the number without giving it to the room.
//
// Nothing in this bubble names, ranks or counts anybody else. Keep it that
// way: the moment it says "3rd of 6" it becomes the thing the split exists
// to prevent.
//
// Runs FIRST in notifyQuizSubmitted, before the opt-in notifyGroup:true
// admin/group announce and independent of it: every submission is news to
// the person who made it, even when it is news to nobody else.
//
// `users/{lineUserId}` is keyed by the LINE user id (see
// isLineNotifyOptedOut), so the submitter's userId IS the push target and no
// extra lookup is needed.
//
// Best-effort by contract: the attempt is already written and graded when this
// runs, so every failure path returns a reason instead of throwing. A push to
// someone who never added the OA as a friend comes back 403 and pushLineFlex
// records it as `no-friend` — normal, not an error to chase.
// ============================================================
async function pushQuizScoreToIntern(opts) {
    const { attemptId, userId, quizTitle, correct, totalQ, isPoll, materials } = opts;

    // The quiz's own reference links, if the admin attached any in the editor
    // (quizzes/{id}.materials, "Name | URL" lines) — the same list the app shows
    // on the results screen, surfaced here so the intern gets them without
    // opening the app. http/https only, capped at 3 so the bubble stays a card.
    const mats = (Array.isArray(materials) ? materials : [])
        .filter(m => m && typeof m.url === 'string' && /^https?:\/\//i.test(m.url))
        .slice(0, 3);

    // A poll has no right answer and an ungraded attempt has no number yet;
    // "🎯 Your score — awaiting grading" is a notification that says nothing.
    if (isPoll) return { pushed: false, reason: 'poll' };
    if (!(totalQ > 0)) return { pushed: false, reason: 'ungraded' };
    if (await isLineNotifyOptedOut(userId)) return { pushed: false, reason: 'opted-out' };

    const lang = await resolvePreferredLanguage(userId);
    // Halves score to one decimal the same way the digest and the admin bubble
    // do — partial credit exists, and 6.5/10 must not render as 6.5000000001.
    const scoreText = `${Math.round(correct * 10) / 10}/${totalQ}`;
    const pct = Math.round((correct / totalQ) * 100);

    // Three bands, and deliberately no red and no "fail": this is private
    // feedback on work just finished, not a verdict. Amber is the floor.
    const band = pct >= 80 ? '#0f766e' : (pct >= 50 ? '#6366f1' : '#b45309');

    const buildFlex = () => ({
        type: 'flex',
        altText: `${lineT('quizScore', 'altPrefix', lang)}${scoreText} — ${quizTitle}`.slice(0, 400),
        contents: {
            type: 'bubble',
            size: 'kilo',
            // Title and button share the top line, and the whole bubble is three
            // lines because of it. The button used to own a footer, which on a
            // message this short meant a third of the height went to one link.
            //
            // `secondary` rather than `primary`: a primary button takes `color` as
            // its FILL, so on a coloured header it would be the same colour as the
            // header and disappear. Secondary is LINE's own light pill, which reads
            // as tappable against all three bands.
            header: {
                type: 'box', layout: 'vertical', backgroundColor: band, paddingAll: '12px',
                contents: [
                    {
                        type: 'box', layout: 'horizontal',
                        contents: [
                            {
                                type: 'text', text: lineT('quizScore', 'title', lang),
                                weight: 'bold', size: 'sm', color: '#ffffff',
                                // Centred against a 40px button so the title does not
                                // sit at the top of a row taller than itself.
                                gravity: 'center', flex: 3
                            },
                            {
                                type: 'button', style: 'secondary', height: 'sm', flex: 2,
                                action: {
                                    type: 'uri',
                                    label: lineT('quizScore', 'button', lang),
                                    uri: 'https://liff.line.me/2008959998-yjcNpaGt?tab=history'
                                }
                            }
                        ]
                    },
                    { type: 'text', text: quizTitle, size: 'xs', color: '#ffffff', margin: 'sm', wrap: true }
                ]
            },
            // Score and percent on one line via spans, so the two keep their
            // different weights without costing a second line. The percent is
            // parenthesised rather than labelled: a "correct" suffix reads badly in
            // TH and KR, where the word does not follow the number.
            body: {
                type: 'box', layout: 'vertical', paddingAll: '16px',
                contents: [{
                    type: 'text', wrap: true,
                    contents: [
                        { type: 'span', text: scoreText, size: 'xxl', weight: 'bold', color: band },
                        { type: 'span', text: `  (${pct}%)`, size: 'md', color: '#64748b' }
                    ]
                }]
            },
            // Reference links ride a footer, not the body — it only renders when
            // the quiz has materials, so a plain score bubble is unchanged.
            ...(mats.length ? {
                footer: {
                    type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '12px',
                    contents: [
                        { type: 'text', text: lineT('quizScore', 'materials', lang), size: 'xs', color: '#64748b' },
                        ...mats.map((m, i) => ({
                            type: 'button', style: 'link', height: 'sm',
                            action: {
                                type: 'uri',
                                label: (m.name || `📎 ${i + 1}`).slice(0, 20),
                                uri: m.url
                            }
                        }))
                    ]
                }
            } : {})
        }
    });

    // Its own tag so the dashboard's LINE usage panel can tell intern score
    // pushes apart from the admin/group announcements they ride along with —
    // one submission can now cost two pushes and the counter must show that.
    const results = await pushLineFlex(
        'notifyQuizScore',
        [{ to: userId, label: 'intern-1on1' }],
        buildFlex,
        `attempt=${attemptId}  score=${scoreText}`
    );
    const ok = results.filter(r => r.ok).length > 0;
    return { pushed: ok, reason: ok ? null : ((results[0] && results[0].code) || 'push-failed'), score: scoreText };
}

exports.notifyQuizSubmitted = onCall(
    { secrets: ['LINE_CHANNEL_ACCESS_TOKEN', 'ADMIN_LINE_USER_ID', 'ADMIN_LINE_GROUP_ID', ...TG_SECRETS] },
    async (request) => {
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Login required');
    }
    const attemptId = String((request.data || {}).attemptId || '').trim();
    const { quizId, userId } = splitAttemptId(attemptId);
    if (!quizId || !userId) {
        throw new HttpsError('invalid-argument', 'attemptId must look like quizId_userId');
    }
    if (!process.env.LINE_CHANNEL_ACCESS_TOKEN) {
        console.warn(`[notifyQuizSubmitted] LINE_CHANNEL_ACCESS_TOKEN missing — skipping attempt=${attemptId}`);
        return { skipped: true, reason: 'token-missing' };
    }

    const db = admin.firestore();
    let quizData, attemptData;
    try {
        const [quizDoc, attemptDoc] = await Promise.all([
            db.collection('quizzes').doc(quizId).get(),
            db.collection('quiz_attempts').doc(attemptId).get()
        ]);
        if (!quizDoc.exists) return { skipped: true, reason: 'quiz-not-found' };
        if (!attemptDoc.exists) return { skipped: true, reason: 'attempt-not-found' };
        quizData = quizDoc.data() || {};
        attemptData = attemptDoc.data() || {};
    } catch (err) {
        console.error(`[notifyQuizSubmitted] Firestore read failed for ${attemptId}:`, err.message);
        throw new HttpsError('internal', 'failed to read quiz/attempt');
    }

    if (attemptData.isPractice === true) return { skipped: true, reason: 'practice' };

    // 🔒 2026-12-16: any sign-in could name any attempt and repeat the call — each one a LINE push to that intern and a Telegram
    // line to the admin. Only the attempt's own user (or an admin) announces it, and once per submission (its timestamp).
    if (!isAdminToken(request.auth.token) && !(await notifyOnce.callerIs(db, request, userId))) return { skipped: true, reason: 'not-owner' };
    const submittedAt = attemptData.timestamp && attemptData.timestamp.toMillis ? attemptData.timestamp.toMillis() : 0;
    if (!(await notifyOnce.firstTime(db, `quiz_${attemptId}_${submittedAt}`))) return { skipped: true, reason: 'already-notified' };

    // Hoisted above the admin gates below because the intern's own push needs
    // the title and the score too, and one definition is what stops the two
    // bubbles from ever quoting different numbers for the same attempt.
    const quizTitle = String(quizData.title || quizData.shortTitle || 'Quiz').slice(0, 80);
    const totalQ = Number(attemptData.totalQuestions || 0);
    const correct = Number(attemptData.correctCount || 0);
    const scoreText = attemptData.isPoll === true
        ? 'Poll submitted'
        : (totalQ > 0 ? `${Math.round(correct * 10) / 10}/${totalQ}` : 'awaiting grading');

    // The intern's own score, before anything that can early-return. Every
    // submission is news to the person who made it, even when it is news to
    // nobody else — see pushQuizScoreToIntern for why the gates below must not
    // apply to it. Never throws, so the admin half is unaffected either way.
    let personal;
    try {
        personal = await pushQuizScoreToIntern({
            attemptId, userId, quizTitle, correct, totalQ, isPoll: attemptData.isPoll === true,
            materials: quizData.materials
        });
    } catch (err) {
        console.error(`[notifyQuizScore] unexpected failure for ${attemptId}:`, err.message);
        personal = { pushed: false, reason: 'error' };
    }

    // V98.09: the admin + group announce is opt-in per quiz now. The
    // automatic first-submitter / everyone-complete milestone push is gone
    // (LINE quota — the 16:00 digest already reports done-vs-pending).
    // pushQuizScoreToIntern above still fires on every submission regardless.
    // notifyGroup:true stays usable on a quiz the admin has already closed.
    let displayName = 'Unknown';
    try {
        const userDoc = await db.collection('users').doc(userId).get();
        if (userDoc.exists) displayName = String((userDoc.data() || {}).displayName || 'Unknown');
    } catch (err) {
        console.warn(`[notifyQuizSubmitted] user read failed for ${userId}:`, err.message);
    }
    displayName = displayName.slice(0, 60);

    // 2026-11-07 (owner): every real submission reaches the admin on Telegram (no quota) — name + quiz, never the score.
    const telegram = (await sendTelegram('notifyQuizSubmitted', `✅ ${displayName} · ${quizTitle}`)).ok;
    if (!QUIZ_SUBMIT_LINE_PUSH || quizData.notifyGroup !== true) {
        return { skipped: true, reason: QUIZ_SUBMIT_LINE_PUSH ? 'not-opted-in' : 'line-off', telegram, personal };
    }

    const targets = resolveLineTargets('notifyQuizSubmitted');
    if (!targets.length) return { skipped: true, reason: 'no-target', personal };

    const headline = '✅ Quiz Submitted';

    // Group copy carries no score — a small named cohort makes a score list a
    // public callout (same privacy split the digest keeps). The admin 1-on-1
    // copy does.
    const buildFlex = (target) => {
        const rows = [
            { type: 'text', text: `📚 ${quizTitle}`, size: 'sm', weight: 'bold', color: '#1f2937', wrap: true }
        ];
        if (target.withScores) {
            rows.push({ type: 'text', text: `🎯 ${scoreText}`, size: 'sm', color: '#4338ca', margin: 'sm', wrap: true });
        }
        return {
            type: 'flex',
            altText: `${headline} — ${quizTitle}`.slice(0, 400),
            contents: {
                type: 'bubble',
                size: 'kilo',
                header: {
                    type: 'box', layout: 'vertical', backgroundColor: '#6366f1', paddingAll: '12px',
                    contents: [
                        { type: 'text', text: headline, weight: 'bold', size: 'sm', color: '#ffffff' },
                        { type: 'text', text: displayName, size: 'xs', color: '#e0e7ff', margin: 'xs', wrap: true }
                    ]
                },
                body: { type: 'box', layout: 'vertical', paddingAll: '16px', contents: rows }
            }
        };
    };

    const results = await pushLineFlex('notifyQuizSubmitted', targets, buildFlex, `attempt=${attemptId}  opt-in  user=${displayName}`);
    const pushedCount = results.filter(r => r.ok).length;
    return { ok: pushedCount > 0, pushedCount, results, attemptId, personal };
});

// ============================================================
// notifyQuizDigest  (the default channel)
// ------------------------------------------------------------
// 16:00 Asia/Bangkok daily. One Flex per target:
//   · "Went live today" — quizzes that became available inside the same 24h
//     window, so the group learns about a new quiz from the digest instead
//     of only from the app. Uses `lastLiveAt` (stamped at every go-live
//     path in admin.html since V95.62) and falls back to `createdAt`,
//     because a freshly created quiz is born isActive:true without ever
//     passing through the toggle that writes lastLiveAt. Editing an old
//     quiz bumps `updatedAt` only, so edits deliberately do NOT show here.
//   · "Done today" — non-practice attempts from the last 24h, folded to
//     ONE line per intern (V97.51: was one line per attempt, so a person
//     who did 2 quizzes appeared twice). Group copy omits the score.
//   · "Not done yet" — for each ACTIVE quiz whose deadline is still in
//     the future, the eligible interns with no attempt. Eligibility
//     mirrors the intern app: `assignedUsers` when set, otherwise
//     everyone whose `group` matches `targetGroup` (Public = everyone) —
//     BUT V97.51 narrows that pool to the active cohort first, see
//     NOTIFY_ACTIVE_DAYS. Sorted soonest-deadline-first; only quizzes due
//     within DIGEST_URGENT_DAYS list names, the rest collapse to one line.
// Both sections empty = no push at all (no daily noise, no quota burn).
//
// Region us-central1 like the rest of the codebase; the Firestore reads
// cross regions (db is asia-southeast3), which only costs latency here.
// ============================================================
const DIGEST_MAX_ROWS = 12;

// V97.51 (A): the "not done yet" denominator used to be EVERY doc in `users`,
// because most quizzes are targetGroup:'Public' and eligibleForQuiz() returns
// everyone for those. That swept in admin/test accounts, phone-number-named
// throwaways and one-time visitors — reported as "/29" when the real cohort is
// far smaller. The cohort rule now lives in NOTIFY_ACTIVE_DAYS / activeCohort()
// near eligibleForQuiz. The footer always prints how many were hidden, so the
// filter can never silently shrink the cohort unnoticed.
// (B) Only quizzes due within this many days get a full name list; everything
// else collapses to one summary line so the message stays skimmable.
const DIGEST_URGENT_DAYS = 4;   // the longest gap between rounds
// V97.76: cap for the who-COMPLETED roster. Deliberately tighter than
// DIGEST_MAX_ROWS (12): that cap sized a list of who was MISSING, which
// shrinks toward zero as a deadline nears. This list runs the other way —
// it grows to the whole cohort — so it needs to stop sooner.
const DIGEST_DONE_NAMES = 6;

// (C) LINE display names often carry a trailing decoration run ("ชัญญาญ์ญา ❤️❤️💠🍀🦋✨").
// Strip it for the digest only — the stored profile is untouched. \u escapes on
// purpose: a literal emoji/invisible char inside a regex literal has broken this
// codebase before (V91.95 SyntaxError incident).
const DIGEST_NAME_TAIL_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}\u{200D}\s]+$/u;
// V97.84: one place that decides what a quiz is CALLED in the digest. Prefers
// `shortTitle`, the same `shortTitle || title` display rule index.html already uses
// for quiz cards and push notifications — the full titles are long Thai sentences
// that wrap to three lines each and pushed the rest of the bubble off screen.
//
// Applied to every quiz name in the message, not just the newly-live rows: a quiz
// that goes live WITH a deadline appears in both that section and the deadline
// roster, so naming it two different ways in one bubble would read as two quizzes.
// `max` of 0 means no truncation (the deadline roster wraps its own line by design).
// Each candidate is trimmed BEFORE the choice, not after. A whitespace-only
// shortTitle is truthy, so picking first and trimming second collapsed it to ''
// and printed the fallback "Quiz" — losing a title that was sitting right there.
//
// EXCEPT when the shortTitle is a course code. A handful of quizzes name that
// field "CPA01-2026-MELATONIN & SEA" while the title reads "A Pharmacist's Guide
// to Prolonged-Release Melatonin" — the code is for the admin's own lists and
// export filenames, and preferring it published a catalogue number to the intern
// chat instead of the readable name sitting right beside it. Three E4/DRSP
// quizzes were also reduced to CPA09/CPA10/CPA13-2025-E4/DRSP, which differ only
// by a module number and read as the same quiz listed three times.
//
// Matched on the whole `PREFIX##-YYYY-` shape, not on a bare year, because the
// year alone would also strike a legitimate name like "GOLD 2025 Guidelines".
// Every short name that is NOT this shape stays preferred — "UTI-1", "NAC-2",
// "Antiplatelet-1", "Chest Pain Evaluation" are exactly what this function is for.
// (9 of 157 quizzes carry the code shape today, 6 of them active.)
const DIGEST_COURSE_CODE_RE = /^[A-Za-z]{2,}\d{1,3}-(19|20)\d{2}-/;
function digestQuizName(q, max) {
    const short = String((q && q.shortTitle) || '').trim();
    const full = String((q && q.title) || '').trim();
    // The title only wins if there IS one — a quiz carrying nothing but a course
    // code still gets the code rather than falling through to "Quiz".
    const preferFull = full && DIGEST_COURSE_CODE_RE.test(short);
    const raw = (preferFull ? full : (short || full)) || 'Quiz';
    return max > 0 ? raw.slice(0, max) : raw;
}

function digestCleanName(raw) {
    const cleaned = String(raw || '').replace(DIGEST_NAME_TAIL_RE, '').trim();
    return cleaned || String(raw || '').trim();
}

// When a quiz became available. lastLiveAt is written by every go-live path
// (toggleQuizStatus, bulk activate, force-active); createdAt covers quizzes
// born active from the editor, which never touch those paths. Docs that went
// live before V95.62 have neither backfilled — they are not "new today"
// anyway, so returning NaN is the right answer for them.
function digestWentLiveMs(q) {
    for (const v of [q && q.lastLiveAt, q && q.createdAt]) {
        if (v && typeof v.toMillis === 'function') return v.toMillis();
        if (v) {
            const parsed = Date.parse(v);
            if (!isNaN(parsed)) return parsed;
        }
    }
    return NaN;
}

// Two paths send this digest: the 23:00 schedule, and the admin "Send digest
// now" button in the dashboard LINE panel. They share this one body so they can
// never drift apart — `kind` picks the usage-counter bucket and the duplicate
// marker's label, and changes nothing about the message itself.
const DIGEST_TAGS = { scheduled: 'notifyQuizDigest', manual: 'notifyQuizDigestManual' };

// Bangkok calendar day, same convention as recordLinePush's byDay key. Used for
// the duplicate-send marker, which has to roll over at Bangkok midnight or the
// 23:00 digest and the guard would disagree about which day it is.
function digestDayKey() {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
}

// Same key for an arbitrary instant rather than "now", so a deadline can be
// bucketed into the same Bangkok calendar days the rest of the digest counts in.
function bkkDayKey(ms) {
    return new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
}

// Whole Bangkok calendar days between two YYYY-MM-DD keys. Anchoring both at
// noon UTC is the trick shiftDayKey() already uses: it keeps the subtraction
// away from any midnight boundary, so the result is an exact integer count of
// day flips rather than a rounded elapsed-hours figure.
function bkkDayGap(fromKey, toKey) {
    return Math.round((Date.parse(toKey + 'T12:00:00Z') - Date.parse(fromKey + 'T12:00:00Z')) / 86400000);
}

// 👀 Last seen (2026-11-18, owner pick B): the admin picks users in Admin ▸ LINE card (_meta/digest_seen.uids).
// The group bubble names only the ones not seen for DIGEST_SEEN_AWAY_DAYS or more; the Telegram copy (admin) lists all of them.
const DIGEST_SEEN_AWAY_DAYS = 3;
function digestSeenLabel(ms, nowMs) {
    if (!Number.isFinite(ms)) return 'never';
    const days = bkkDayGap(bkkDayKey(ms), bkkDayKey(nowMs));
    const clock = new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' });
    if (days <= 0) return 'today ' + clock;
    if (days === 1) return 'yesterday ' + clock;
    return days + ' d (' + digestSeenDate(ms) + ')';
}
function digestSeenDate(ms) {
    return Number.isFinite(ms) ? new Date(ms).toLocaleDateString('en-GB', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short' }) : 'never';
}

// How a deadline is phrased in the digest.
//
// Deadlines are real timestamps — the editor's field is `datetime-local`, and
// the "open for N hours" paths set a genuine clock time — but the digest only
// ever printed the DATE, so "23 Aug" gave no way to tell 09:00 from 23:59.
//
// The relative half is deliberately day-granular. A bubble is pushed once at
// 16:00 and then sits in the chat unchanged forever: LINE never re-renders it,
// so anything finer ("4h left") is already wrong for whoever opens the chat
// that evening, and wrong in the direction that makes people relax. "today
// 23:59" is still true at 22:00, and the clock time is the part that can be
// acted on anyway.
//
// `gap` can only go negative for a deadline that passed between the Firestore
// read and this call — pendingBlocks filters those out — but treating it as
// "today" keeps the fallback honest rather than printing "in -1 days".
function digestDueLabel(deadlineMs, nowMs) {
    const gap = bkkDayGap(bkkDayKey(nowMs), bkkDayKey(deadlineMs));
    const clock = new Date(deadlineMs).toLocaleTimeString('en-GB', {
        timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit'
    });
    if (gap <= 0) return { text: `today ${clock}`, short: `today ${clock}`, gap: 0 };
    if (gap === 1) return { text: `tomorrow ${clock}`, short: `tomorrow ${clock}`, gap: 1 };
    const date = new Date(deadlineMs).toLocaleDateString('en-GB', {
        timeZone: 'Asia/Bangkok', day: '2-digit', month: 'short'
    });
    // `short` drops the countdown for callers that print the deadline inline with
    // a title, where "· in 4 days · 28 Aug 23:59" is three separators of meta
    // hanging off one quiz name. Under two days the two forms are identical:
    // "today"/"tomorrow" IS the short way to say it.
    return { text: `in ${gap} days · ${date} ${clock}`, short: `${date} ${clock}`, gap: gap };
}

// One colour ramp for deadline pressure, shared by every row that prints a
// due label so two sections can never disagree about what counts as urgent.
function digestDueColor(gap) {
    if (gap <= 0) return '#dc2626';
    if (gap === 1) return '#b45309';
    return '#64748b';
}

// Returns a result object rather than nothing, because the manual path has a UI
// waiting on an answer: every early exit has to name its reason so the button
// can say "nothing to report" instead of a bare failure.
async function runQuizDigest(kind, options) {
    const tag = DIGEST_TAGS[kind] || DIGEST_TAGS.scheduled;
    if (!process.env.LINE_CHANNEL_ACCESS_TOKEN) {
        console.warn('[notifyQuizDigest] LINE_CHANNEL_ACCESS_TOKEN missing — skipping');
        return { sent: false, reason: 'token-missing' };
    }
    // Deliberately still the scheduled tag: this resolves WHERE to push, which
    // must be identical for both paths.
    // V98.09: drop the scored admin 1-on-1 copy — the admin has the live
    // dashboard (Preview digest, kanban, review sections) and the 16:00 LINE
    // copy was ~30 pushes/month of the shared quota. The group copy stays.
    const targets = resolveLineTargets('notifyQuizDigest').filter(t => !t.withScores);
    if (!targets.length) {
        // The digest's only remaining target is the group, so this return is the
        // whole feature going dark. It used to be silent; the reason is in the
        // resolveLineTargets warn immediately above this line.
        console.warn('[notifyQuizDigest] no group target — digest not sent');
        return { sent: false, reason: 'no-targets' };
    }

    const db = admin.firestore();
    const now = admin.firestore.Timestamp.now();
    // Activity window: back to the last round, so each submission is reported
    // once. Manual and preview keep 24h, an explicit "what happened today" ask.
    const windowHours = Number(options && options.windowHours) || 24;
    const doneWhen = String((options && options.doneWhen) || 'today');
    const cutoff = admin.firestore.Timestamp.fromMillis(now.toMillis() - windowHours * 60 * 60 * 1000);

    // --- users: name lookup + eligibility source ---
    // V97.51 (A): `users` (all docs) still backs the name lookup, but only
    // `activeUsers` feeds the "not done yet" denominator. Split deliberately —
    // someone who submitted today must still render by name even if their
    // lastSeen never got written.
    const userNames = new Map();
    const users = [];
    let activeUsers = [];
    try {
        const activeCutoffMs = now.toMillis() - NOTIFY_ACTIVE_DAYS * 24 * 60 * 60 * 1000;
        const snap = await db.collection('users').get();
        snap.forEach(doc => {
            const u = doc.data() || {};
            const rawName = String(u.displayName || '').trim() || doc.id.slice(0, 8);
            const name = digestCleanName(rawName).slice(0, 40);
            userNames.set(doc.id, name);
            const lastSeenMs = userLastSeenMs(u);
            users.push({
                id: doc.id,
                name: name,
                group: u.group || 'Public',
                active: Number.isFinite(lastSeenMs) && lastSeenMs >= activeCutoffMs,
                ignored: u.isIgnored === true,
                lastSeenMs: Number.isFinite(lastSeenMs) ? lastSeenMs : null
            });
        });
        activeUsers = activeCohort(users);
    } catch (err) {
        console.error('[notifyQuizDigest] users read failed:', err.message);
        return { sent: false, reason: 'users-read-failed', error: err.message };
    }
    const hiddenUserCount = users.length - activeUsers.length;
    // Break the hidden count down by reason — "hidden 21" alone can't tell you
    // whether to retune NOTIFY_ACTIVE_DAYS or to go flip someone in User Hub.
    const hiddenStale = users.filter(u => !u.active).length;
    const hiddenIgnored = users.filter(u => u.active && u.ignored).length;
    const hiddenGroup = users.filter(u => u.active && !u.ignored && NOTIFY_EXCLUDE_GROUPS.includes(u.group)).length;
    console.log(`[notifyQuizDigest] cohort: ${activeUsers.length} active / ${users.length} total (hidden ${hiddenUserCount} = ${hiddenStale} stale + ${hiddenIgnored} ignored + ${hiddenGroup} excluded-group, window ${NOTIFY_ACTIVE_DAYS}d)`);

    // --- section 1: submitted in the last 24h ---
    // The window is `now - 24h`, so a 16:00 run reports 16:00 yesterday through
    // 16:00 today — exactly the day boundary the admin thinks in.
    const activeIds = new Set(activeUsers.map(u => u.id));
    const unnamedIds = new Set(users.filter(u => unnamedInGroupCopy(u.group)).map(u => u.id));
    const doneRows = [];
    try {
        const snap = await db.collection('quiz_attempts')
            .where('timestamp', '>=', cutoff)
            .orderBy('timestamp', 'asc')
            .get();
        const quizTitleCache = new Map();
        for (const doc of snap.docs) {
            const a = doc.data() || {};
            if (a.isPractice === true) continue;
            if (!QUIZ_SUBMITTED_STATUSES.includes(a.status)) continue;
            const { quizId, userId } = splitAttemptId(doc.id);
            if (!quizId || !userId) continue;
            if (!quizTitleCache.has(quizId)) {
                try {
                    const qDoc = await db.collection('quizzes').doc(quizId).get();
                    quizTitleCache.set(quizId, qDoc.exists ? digestQuizName(qDoc.data(), 60) : 'Quiz');
                } catch (err) {
                    quizTitleCache.set(quizId, 'Quiz');
                }
            }
            const totalQ = Number(a.totalQuestions || 0);
            const correct = Number(a.correctCount || 0);
            doneRows.push({
                quizId: quizId,
                name: userNames.get(userId) || userId.slice(0, 8),
                quiz: quizTitleCache.get(quizId),
                inCohort: activeIds.has(userId),
                unnamed: unnamedIds.has(userId),
                score: a.isPoll === true ? 'poll' : (totalQ > 0 ? `${Math.round(correct * 10) / 10}/${totalQ}` : '—')
            });
        }
    } catch (err) {
        console.error('[notifyQuizDigest] quiz_attempts read failed:', err.message);
        return { sent: false, reason: 'attempts-read-failed', error: err.message };
    }

    // V97.51 (C) folded one entry per ATTEMPT into one per PERSON. 2026-08-15
    // pivots again, to one entry per QUIZ (user request): the rest of the digest
    // is quiz-shaped — what went live, what is due — so "who did what" reads
    // better in the same shape, and a quiz worked on by three people is one line
    // instead of three. The person count is kept in the header so productivity
    // is still visible at a glance.
    //
    // Non-cohort submitters (stale or hidden in User Hub) are counted as
    // "+N others" rather than dropped: the cohort filter decides who gets
    // CHASED, but real activity must never silently vanish from the report.
    const doneQuizzes = [];
    {
        const byQuiz = new Map();
        doneRows.forEach(r => {
            if (!byQuiz.has(r.quizId)) {
                const entry = { quiz: r.quiz, people: [], others: 0 };
                byQuiz.set(r.quizId, entry);
                doneQuizzes.push(entry);
            }
            const e = byQuiz.get(r.quizId);
            if (r.inCohort) e.people.push({ name: r.name, score: r.score, unnamed: r.unnamed });
            else e.others++;
        });
    }
    const donePeopleCount = new Set(doneRows.filter(r => r.inCohort).map(r => r.name)).size;

    // --- section 2: still pending on deadline-bound active quizzes ---
    // newlyLive is collected in the same pass but BEFORE the filters below —
    // a quiz that just went live may have no deadline, or already be finished
    // by everyone, and it should still be announced in both cases.
    const pendingBlocks = [];
    const newlyLive = [];
    try {
        const quizSnap = await db.collection('quizzes').where('isActive', '==', true).get();
        for (const qDoc of quizSnap.docs) {
            const q = qDoc.data() || {};
            const deadlineMs = q.deadline && typeof q.deadline.toMillis === 'function'
                ? q.deadline.toMillis()
                : (q.deadline ? Date.parse(q.deadline) : NaN);

            const wentLiveMs = digestWentLiveMs(q);
            if (!isNaN(wentLiveMs) && wentLiveMs >= cutoff.toMillis()) {
                const dueSoon = deadlineMs && !isNaN(deadlineMs) && deadlineMs > now.toMillis();
                // Same phrasing as the pending roster below — a quiz that goes
                // live WITH a deadline appears in both sections, and printing
                // "28 Aug" here next to "in 4 days · 28 Aug 23:59" there read as
                // two different facts about the same quiz.
                const newDue = dueSoon ? digestDueLabel(deadlineMs, now.toMillis()) : null;
                newlyLive.push({
                    quiz: digestQuizName(q, 60),
                    deadline: newDue ? newDue.short : ''
                });
            }

            if (!deadlineMs || isNaN(deadlineMs) || deadlineMs <= now.toMillis()) continue;

            // V97.51 (A): active cohort only — see NOTIFY_ACTIVE_DAYS.
            const scan = await scanQuizPending(db, qDoc.id, q, activeUsers);
            const eligible = scan.eligible;
            if (!eligible.length) continue;
            const doneIds = scan.doneIds;

            const missing = scan.missing;
            if (!missing.length) continue;
            // doneIds counts every submitter; intersect with the active cohort so
            // "done/total" can't read like 9/6 once the denominator is narrowed.
            // Kept as a name list, not a count: the group copy names who is DONE
            // where the admin copy names who is behind — see buildFlex.
            const doneNames = eligible.filter(u => doneIds.has(u.id)).map(u => u.name);
            pendingBlocks.push({
                // V97.76: full title, no truncation. slice(0,60) cut Thai titles
                // mid-word ("...ภาวะตกเลือดหลังคลอ") which is unreadable; the title
                // now owns its own wrapped line so it has the room.
                quiz: digestQuizName(q, 0),
                deadlineMs: deadlineMs,
                deadline: new Date(deadlineMs).toLocaleDateString('en-GB', { timeZone: 'Asia/Bangkok', day: '2-digit', month: 'short' }),
                names: missing.map(u => u.name),
                // Who is done, minus the groups the intern chat does not name.
                // doneCount below stays the FULL figure, so both copies print the
                // same done/total and only the roster differs.
                doneNames: doneNames,
                doneNamesGroup: eligible.filter(u => doneIds.has(u.id) && !unnamedInGroupCopy(u.group)).map(u => u.name),
                doneCount: doneNames.length,
                totalCount: eligible.length
            });
        }
        // (B) Soonest deadline first — the old order was whatever Firestore
        // returned, so a quiz due in 2 days could sit below one due in 5.
        pendingBlocks.sort((a, b) => a.deadlineMs - b.deadlineMs);
    } catch (err) {
        // Non-fatal — still send the "done today" half.
        console.error('[notifyQuizDigest] pending scan failed:', err.message);
    }

    // --- section 4: product listings submitted in the same 24h window ---
    // Product Listing Phase 7. Storefront work is the second thing interns do
    // besides quizzes and it was invisible here. Same `timestamp >= cutoff`
    // window as the quiz half, so both halves mean the same "today".
    // Single-field range + orderBy on that field → auto-indexed, no composite.
    // Non-fatal on purpose: a product read failing must not cost the quiz half.
    const productRows = [];
    let productPendingCount = 0;
    try {
        const snap = await db.collection('product_listings')
            .where('timestamp', '>=', cutoff)
            .orderBy('timestamp', 'asc')
            .get();
        snap.forEach(doc => {
            const p = doc.data() || {};
            const reviewed = p.status === 'reviewed' || p.isArchived === true;
            if (!reviewed) productPendingCount++;
            productRows.push({
                name: String(p.name || 'Product').slice(0, 40),
                who: userNames.get(p.userId) || String(p.userId || '').slice(0, 8),
                reviewed: reviewed
            });
        });
    } catch (err) {
        console.error('[notifyQuizDigest] product_listings read failed:', err.message);
    }

    // --- section 5: queues waiting on the ADMIN (1-on-1 copy only) ---
    // Everything above reports what the interns did. These three are the reverse:
    // work sitting on the admin, invisible until someone opens the right tab.
    // A late-quiz request in particular blocks a student from starting at all —
    // see feedback_quiz_interrupted_started_invisible.
    // Each read is independent and non-fatal: a broken queue must not cost the
    // rest of the digest, same rule as the product read above.
    // All three are single-field queries (equality, or one range on one field) so
    // Firestore auto-indexes them — no composite index to deploy.
    const adminQueue = [];
    const queueCounts = { requests: 0, escalated: 0, followUp: 0 };
    try {
        const snap = await db.collection('quiz_attempts').where('status', '==', 'requesting').get();
        queueCounts.requests = snap.size;
        const titleCache = new Map();
        for (const doc of snap.docs.slice(0, DIGEST_MAX_ROWS)) {
            const { quizId, userId } = splitAttemptId(doc.id);
            if (!titleCache.has(quizId)) {
                try {
                    const q = await db.collection('quizzes').doc(quizId).get();
                    titleCache.set(quizId, q.exists ? digestQuizName(q.data(), 40) : 'Quiz');
                } catch (e) { titleCache.set(quizId, 'Quiz'); }
            }
            adminQueue.push({ text: `🕐 ${titleCache.get(quizId)} · ${userNames.get(userId) || String(userId).slice(0, 8)}` });
        }
    } catch (err) {
        console.error('[notifyQuizDigest] requesting-attempts read failed:', err.message);
    }
    try {
        const snap = await db.collection('submissions').where('reviewState', '==', 'escalated').get();
        queueCounts.escalated = snap.size;
        const rows = [];
        snap.forEach(doc => {
            const s = doc.data() || {};
            const ms = (s.escalatedAt && s.escalatedAt.toMillis) ? s.escalatedAt.toMillis()
                : (s.timestamp && s.timestamp.toMillis ? s.timestamp.toMillis() : 0);
            rows.push({ ms: ms, text: `🚀 ${String(s.title || 'Learning note').slice(0, 40)} · ${digestCleanName(String(s.displayName || 'student')).slice(0, 20)}` });
        });
        // Oldest first — an escalated note that has sat for a week is the one that
        // needs the admin, not the one flagged an hour ago.
        rows.sort((a, b) => a.ms - b.ms);
        adminQueue.push(...rows.slice(0, DIGEST_MAX_ROWS));
    } catch (err) {
        console.error('[notifyQuizDigest] escalated-notes read failed:', err.message);
    }
    try {
        // followUpAt is deliberately never cleared (the kanban badge resurfaces a
        // check-in even after a note is Done), so "<= now" would grow forever.
        // Bound it to the Bangkok calendar day the digest is reporting on.
        const bkkDay = digestDayKey();
        const snap = await db.collection('submissions')
            .where('followUpAt', '>=', new Date(`${bkkDay}T00:00:00+07:00`))
            .where('followUpAt', '<=', new Date(`${bkkDay}T23:59:59.999+07:00`))
            .get();
        queueCounts.followUp = snap.size;
        snap.docs.slice(0, DIGEST_MAX_ROWS).forEach(doc => {
            const s = doc.data() || {};
            adminQueue.push({ text: `⏰ ${String(s.title || 'Learning note').slice(0, 40)} · ${digestCleanName(String(s.displayName || 'student')).slice(0, 20)}` });
        });
    } catch (err) {
        console.error('[notifyQuizDigest] follow-up read failed:', err.message);
    }
    const adminQueueTotal = queueCounts.requests + queueCounts.escalated + queueCounts.followUp;

    if (!doneRows.length && !pendingBlocks.length && !newlyLive.length && !productRows.length && !adminQueue.length) {
        console.log('[notifyQuizDigest] nothing to report — no push');
        return { sent: false, reason: 'nothing-to-report' };
    }

    // (B) Only the near-deadline quizzes get a full name list; the rest collapse
    // to a single line. Previously all 8+ blocks rendered in full, so the nag
    // list was ~80% of the message and the urgent items had no visual priority.
    const urgentCutoffMs = now.toMillis() + DIGEST_URGENT_DAYS * 24 * 60 * 60 * 1000;
    const urgentBlocks = pendingBlocks.filter(b => b.deadlineMs <= urgentCutoffMs);
    const laterBlocks = pendingBlocks.filter(b => b.deadlineMs > urgentCutoffMs);

    // V97.76: one consolidated "Behind" tally replacing the per-quiz missing lists.
    // Counted across EVERY pending quiz, not just the urgent ones rendered above —
    // otherwise the quizzes folded into "N more due …" would silently drop out of
    // the chase list. The header says "across N pending" so the total can never
    // look inconsistent with the handful of quizzes printed above it.
    // Sorted desc: the person who owes the most is the one worth a nudge.
    const behindTally = [];
    {
        const perPerson = new Map();
        pendingBlocks.forEach(blk => blk.names.forEach(n => perPerson.set(n, (perPerson.get(n) || 0) + 1)));
        behindTally.push(...[...perPerson.entries()]
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
            .map(([name, count]) => ({ name, count })));
    }

    // 👀 tracked users (see DIGEST_SEEN_AWAY_DAYS). A failed read only drops this section.
    const seenRows = [];
    try {
        const cfg = await db.collection('_meta').doc('digest_seen').get();
        const uids = (cfg.exists && Array.isArray((cfg.data() || {}).uids)) ? cfg.data().uids : [];
        uids.forEach(uid => { const u = users.find(x => x.id === uid); if (u) seenRows.push({ name: u.name, ms: u.lastSeenMs }); });
    } catch (err) {
        console.warn('[notifyQuizDigest] digest_seen read failed:', err.message);
    }
    const awayCutoffMs = now.toMillis() - DIGEST_SEEN_AWAY_DAYS * 24 * 60 * 60 * 1000;
    seenRows.forEach(r => { r.away = !Number.isFinite(r.ms) || r.ms < awayCutoffMs; });
    seenRows.sort((a, b) => (a.ms || 0) - (b.ms || 0));   // longest away first
    const awayRows = seenRows.filter(r => r.away);
    const seenTelegram = seenRows.length
        ? '\n\n👀 Last seen\n' + seenRows.map(r => `• ${r.away ? '💤 ' : ''}${r.name} — ${digestSeenLabel(r.ms, now.toMillis())}`).join('\n')
        : '';

    const buildFlex = (target) => {
        const body = [];

        // Terms are dropped when they are zero rather than printed as "0 new", so
        // the line stays short on a quiet day. "done" is the exception: it is the
        // number the group is being asked about, and hiding a 0 there would read
        // as the section being missing rather than empty. Products are admin-only
        // downstream (V97.84), so the term is too — the group copy must not
        // advertise a count its body does not contain.
        const summaryParts = [];
        if (newlyLive.length) summaryParts.push(`${newlyLive.length} new`);
        summaryParts.push(`${doneQuizzes.length} done`);
        if (pendingBlocks.length) summaryParts.push(`${pendingBlocks.length} pending`);
        if (target.withScores && productRows.length) summaryParts.push(`${productRows.length} products`);
        const headerSummary = summaryParts.join(' · ');

        // Admin 1-on-1 only, and first: this is the one block the admin has to DO
        // something about. The group chat has no business seeing who asked for a
        // late attempt or which note was escalated.
        const showQueue = target.withScores && adminQueue.length > 0;
        if (showQueue) {
            const parts = [];
            if (queueCounts.requests) parts.push(`${queueCounts.requests} request${queueCounts.requests === 1 ? '' : 's'}`);
            if (queueCounts.escalated) parts.push(`${queueCounts.escalated} escalated`);
            if (queueCounts.followUp) parts.push(`${queueCounts.followUp} follow-up`);
            body.push({ type: 'text', text: `🔔 Waiting on you · ${parts.join(' · ')}`, size: 'xs', weight: 'bold', color: '#dc2626' });
            adminQueue.slice(0, DIGEST_MAX_ROWS).forEach(r => {
                body.push({ type: 'text', text: r.text, size: 'sm', color: '#1f2937', wrap: true, margin: 'xs' });
            });
            // The counts above are unbounded; the rows are not. Say so rather than
            // letting a 30-item queue look like a 12-item one.
            if (adminQueueTotal > adminQueue.slice(0, DIGEST_MAX_ROWS).length) {
                body.push({ type: 'text', text: `+${adminQueueTotal - adminQueue.slice(0, DIGEST_MAX_ROWS).length} more · open the app`, size: 'xs', color: '#94a3b8', margin: 'xs' });
            }
            body.push({ type: 'separator', margin: 'md' });
        }

        // Leads the message: a quiz opening is the one item here that needs
        // action rather than review, and it is short enough not to push the
        // roster down. Same for both targets — no scores involved.
        if (newlyLive.length) {
            body.push({ type: 'text', text: `🆕 Went live ${doneWhen} · ${newlyLive.length}`, size: 'xs', weight: 'bold', color: '#4338ca' });
            newlyLive.slice(0, DIGEST_MAX_ROWS).forEach(n => {
                body.push({
                    type: 'text',
                    text: n.deadline ? `${n.quiz} · due ${n.deadline}` : n.quiz,
                    size: 'sm', color: '#1f2937', wrap: true, margin: 'xs'
                });
            });
            if (newlyLive.length > DIGEST_MAX_ROWS) {
                body.push({ type: 'text', text: `+${newlyLive.length - DIGEST_MAX_ROWS} more`, size: 'xs', color: '#94a3b8', margin: 'xs' });
            }
            body.push({ type: 'separator', margin: 'md' });
        }

        const doneHeader = doneQuizzes.length
            ? `✅ Done ${doneWhen} · ${doneQuizzes.length} ${doneQuizzes.length === 1 ? 'quiz' : 'quizzes'} · ${donePeopleCount} ${donePeopleCount === 1 ? 'person' : 'people'}`
            : `✅ Done ${doneWhen} · 0`;
        body.push({ type: 'text', text: doneHeader, size: 'xs', weight: 'bold', color: '#059669', margin: (newlyLive.length || showQueue) ? 'md' : 'none' });
        if (doneQuizzes.length) {
            doneQuizzes.slice(0, DIGEST_MAX_ROWS).forEach(q => {
                // The group copy drops Pharmacists / Public names and folds them
                // into the same "+N others" tail the non-cohort submitters use,
                // so the line still accounts for everyone who worked today.
                const named = target.withScores ? q.people : q.people.filter(p => !p.unnamed);
                const who = named.map(p => target.withScores ? `${p.name} ${p.score}` : p.name);
                const others = q.others + (q.people.length - named.length);
                if (others) who.push(`+${others} ${others === 1 ? 'other' : 'others'}`);
                // `who` can only be empty if a quiz had no rows at all, which can't
                // happen — but an empty text node is a hard LINE API error, so the
                // title alone is the fallback rather than a dangling separator.
                body.push({
                    type: 'text',
                    text: who.length ? `${q.quiz} · ${who.join(', ')}` : q.quiz,
                    size: 'sm', color: '#1f2937', wrap: true, margin: 'xs'
                });
            });
            if (doneQuizzes.length > DIGEST_MAX_ROWS) {
                body.push({ type: 'text', text: `+${doneQuizzes.length - DIGEST_MAX_ROWS} more`, size: 'xs', color: '#94a3b8', margin: 'xs' });
            }
        } else {
            body.push({ type: 'text', text: `No submissions ${doneWhen}`, size: 'sm', color: '#94a3b8', margin: 'xs' });
        }

        // Sits with "Done today" — both are "what happened in the last 24h" —
        // and above the deadline nags, which are about what still has to happen.
        // V97.84: admin copy only. "1 awaiting review" is a queue the interns cannot
        // act on, and the listing itself is shop back-office work rather than
        // coursework, so in the group chat it was noise between two things that
        // actually concern them.
        if (target.withScores && productRows.length) {
            body.push({ type: 'separator', margin: 'md' });
            body.push({
                type: 'text',
                text: `🛒 Products today · ${productRows.length}${productPendingCount ? ` · ${productPendingCount} awaiting review` : ''}`,
                size: 'xs', weight: 'bold', color: '#b45309', margin: 'md', wrap: true
            });
            productRows.slice(0, DIGEST_MAX_ROWS).forEach(p => {
                body.push({
                    type: 'text',
                    // `who` is empty when the doc carries no userId — drop the
                    // separator with it rather than printing a dangling " · ".
                    text: `${p.reviewed ? '✅' : '⏳'} ${p.name}${p.who ? ` · ${p.who}` : ''}`,
                    size: 'sm', color: '#1f2937', wrap: true, margin: 'xs'
                });
            });
            if (productRows.length > DIGEST_MAX_ROWS) {
                body.push({ type: 'text', text: `+${productRows.length - DIGEST_MAX_ROWS} more`, size: 'xs', color: '#94a3b8', margin: 'xs' });
            }
        }

        // The roster under each deadline flips by target. The admin 1-on-1 copy
        // lists who is BEHIND, which is what chasing needs. The group copy goes
        // to the chat every intern reads, so naming the laggards there is a
        // public callout — it lists who is DONE instead. The names trail the
        // deadline with no "done:" label (user's call); under the ⏳ header they
        // lean on the row's completion bar for context.
        // V97.76: BOTH copies now name who has COMPLETED the quiz. The admin copy
        // used to name who was behind; that list is gone from here and survives as
        // the single Behind tally below, which is a better chase tool anyway (one
        // line, sorted by who owes most, spanning every pending quiz rather than
        // repeating names under each one).
        //
        // "2/8" was replaced by "done: <names>" on the user's call: the bare ratio
        // read as unexplained. It briefly carried a "· N left" suffix too, but
        // that was dropped on a later call — the bar already carries the ratio,
        // so spelling out the remaining count was redundant. The "done: " label
        // was then dropped as well: the names now trail the deadline bare
        // ("due 09:04 · aimmy"), again on the user's call, to save the characters.
        //
        // The section used to render one separator and one amber title PER quiz,
        // so five pending quizzes came out as five equal-weight blocks and there
        // was no way to see which was due tonight and which was due Friday — the
        // whole thing read as undifferentiated nagging. It is now one header plus
        // a compact three-line row per quiz: urgency lives in the due label's
        // colour, completion in a bar, so the rows rank themselves before they
        // are read.
        if (urgentBlocks.length) {
            body.push({ type: 'separator', margin: 'md' });
            body.push({
                type: 'text',
                text: `⏳ Due soon · ${urgentBlocks.length}`,
                size: 'xs', weight: 'bold', color: '#b45309', margin: 'md'
            });
        }
        urgentBlocks.forEach(blk => {
            const due = digestDueLabel(blk.deadlineMs, now.toMillis());
            // Title owns its own line now that it is untruncated — a full Thai
            // title plus the meta on one line wrapped into an unreadable block.
            body.push({ type: 'text', text: blk.quiz, size: 'sm', color: '#1f2937', wrap: true, margin: 'md' });

            // totalCount is the active cohort and can't be 0 here — pendingBlocks
            // skips a quiz with no eligible users — but the guard keeps a NaN out
            // of the width string even if that ever stops being true.
            const pct = blk.totalCount > 0
                ? Math.min(100, Math.round((blk.doneCount / blk.totalCount) * 100))
                : 0;
            body.push({
                type: 'box', layout: 'horizontal', height: '6px', margin: 'sm',
                backgroundColor: '#e5e7eb', cornerRadius: '3px',
                // An empty `contents` array is a hard LINE API error and a
                // zero-width child is not worth asking it to render, so the
                // nobody-has-done-it bar carries a filler instead of a 0% fill.
                contents: pct > 0
                    ? [{
                        type: 'box', layout: 'vertical', width: `${pct}%`,
                        backgroundColor: '#0f766e', cornerRadius: '3px',
                        contents: [{ type: 'filler' }]
                    }]
                    : [{ type: 'filler' }]
            });

            const roster = target.withScores ? blk.doneNames : blk.doneNamesGroup;
            // Deadline first: it is the half that carries the row's colour, so
            // leading with it puts the coloured words where the eye lands.
            const parts = [`due ${due.text}`];
            if (roster.length) {
                const shown = roster.slice(0, DIGEST_DONE_NAMES).join(', ');
                // This list GROWS as completion rises (the old missing-list shrank),
                // so it needs a tighter cap than DIGEST_MAX_ROWS.
                parts.push(roster.length > DIGEST_DONE_NAMES
                    ? `${shown} +${roster.length - DIGEST_DONE_NAMES}`
                    : shown);
            }
            // The old "done: no one yet", the group copy's "N so far", and "N left"
            // are all gone: the bar already says what they said, and printing them
            // cost a full line on every brand-new quiz. `parts` always has at least
            // `due ...`, so this can never be the empty string that LINE rejects.
            body.push({
                type: 'text',
                text: parts.join(' · '),
                size: 'xs', color: digestDueColor(due.gap), wrap: true, margin: 'xs'
            });
        });

        if (laterBlocks.length) {
            // Collapse on the DATES being equal, not on there being one block:
            // two quizzes that share a deadline printed "28 Aug-28 Aug", because
            // the old guard only caught a list of length 1.
            const first = laterBlocks[0].deadline;
            const last = laterBlocks[laterBlocks.length - 1].deadline;
            const span = first === last ? first : `${first}-${last}`;
            body.push({ type: 'separator', margin: 'md' });
            body.push({
                type: 'text',
                // "see the app" dropped — the footer button below is the app link
                // now, and it is tappable where this line never was.
                text: `📌 ${laterBlocks.length} more due ${span}`,
                size: 'xs', color: '#64748b', margin: 'md', wrap: true
            });
        }

        // 💤 Only tracked users away DIGEST_SEEN_AWAY_DAYS+ are named here; no one away = no section.
        if (awayRows.length) {
            body.push({ type: 'separator', margin: 'md' });
            body.push({ type: 'text', text: `💤 Not seen ${DIGEST_SEEN_AWAY_DAYS} d+ · ${awayRows.length}`, size: 'xs', weight: 'bold', color: '#64748b', margin: 'md' });
            body.push({
                type: 'text',
                text: awayRows.slice(0, DIGEST_MAX_ROWS).map(r => `${r.name} · last ${digestSeenDate(r.ms)}`).join(' · ')
                    + (awayRows.length > DIGEST_MAX_ROWS ? ` +${awayRows.length - DIGEST_MAX_ROWS} more` : ''),
                size: 'sm', color: '#1f2937', wrap: true, margin: 'xs'
            });
        }

        // V97.76: the Behind tally. ADMIN COPY ONLY, and that is the whole point of
        // the privacy split this file has carried since the group push shipped —
        // the group chat is read by every intern, so a ranked list of who is
        // furthest behind is a public callout. `target.withScores` is the existing
        // admin-only flag; keeping the tally behind the same gate means the two
        // copies cannot drift apart the next time either is touched.
        if (target.withScores && behindTally.length) {
            body.push({ type: 'separator', margin: 'md' });
            body.push({
                type: 'text',
                text: `Behind · across ${pendingBlocks.length} pending`,
                size: 'xs', weight: 'bold', color: '#b45309', margin: 'md', wrap: true
            });
            const shown = behindTally.slice(0, DIGEST_MAX_ROWS).map(b => `${b.name} ${b.count}`).join(' · ');
            const overflow = behindTally.length > DIGEST_MAX_ROWS
                ? ` +${behindTally.length - DIGEST_MAX_ROWS} more`
                : '';
            body.push({
                type: 'text',
                text: `${shown}${overflow}`,
                size: 'sm', color: '#1f2937', wrap: true, margin: 'xs'
            });
        }

        // Never let the active-cohort filter shrink things silently — if this
        // number looks wrong, that's the signal to retune NOTIFY_ACTIVE_DAYS.
        // V97.84: admin copy only. It is a tripwire for whoever tunes that constant,
        // and it stays for them — but in the intern group "6/29 people · 23 hidden"
        // reads as "23 of you were left out", which is not what it means.
        if (target.withScores && hiddenUserCount > 0) {
            body.push({ type: 'separator', margin: 'md' });
            body.push({
                type: 'text',
                text: `Active in ${NOTIFY_ACTIVE_DAYS}d and not hidden · ${activeUsers.length}/${users.length} people · ${hiddenUserCount} hidden`,
                size: 'xxs', color: '#94a3b8', margin: 'md', wrap: true
            });
        }

        return {
            type: 'flex',
            // V97.84: the group's altText must not advertise a products count its
            // bubble no longer contains — altText is what shows in the chat list and
            // on the lock screen, so a mismatch is visible before the bubble is opened.
            altText: `📊 Quiz digest — ${newlyLive.length ? `${newlyLive.length} new · ` : ''}${doneQuizzes.length} done ${doneWhen}${(target.withScores && productRows.length) ? ` · ${productRows.length} products` : ''}`.slice(0, 400),
            contents: {
                type: 'bubble',
                size: 'kilo',
                header: {
                    type: 'box', layout: 'vertical', backgroundColor: '#0f766e', paddingAll: '12px',
                    contents: [
                        { type: 'text', text: '📊 Daily Quiz Digest', weight: 'bold', size: 'sm', color: '#ffffff' },
                        { type: 'text', text: new Date(now.toMillis()).toLocaleDateString('en-GB', { timeZone: 'Asia/Bangkok', weekday: 'short', day: '2-digit', month: 'short' }), size: 'xs', color: '#ccfbf1', margin: 'xs' },
                        // The whole state in one line, so the bubble answers "is
                        // there anything for me today" before it is scrolled. Every
                        // figure here is one the body already prints, so the two can
                        // only disagree if a section is added without a term.
                        // Deliberately a text line rather than the pill row this was
                        // mocked as: pills mean three nested boxes per pill, and a
                        // malformed header costs the whole push, not just its looks.
                        { type: 'text', text: headerSummary, size: 'xs', color: '#99f6e4', margin: 'sm', wrap: true }
                    ]
                },
                body: { type: 'box', layout: 'vertical', paddingAll: '16px', spacing: 'none', contents: body },
                // The bubble's whole job is to move people into the app, and until
                // now it ended on the words "see the app" set in unfollowable grey
                // text. The destination splits by target for the same reason every
                // other section does: the admin copy is a chase tool and belongs on
                // the dashboard, the group copy belongs on the intern quiz tab.
                footer: {
                    type: 'box', layout: 'vertical', paddingAll: '12px',
                    contents: [{
                        type: 'button', style: 'primary', color: '#0f766e', height: 'sm',
                        action: target.withScores
                            ? { type: 'uri', label: 'Open dashboard', uri: 'https://mlpditto.github.io/INTERN-PORT/admin.html' }
                            : { type: 'uri', label: 'Open quizzes', uri: 'https://liff.line.me/2008959998-yjcNpaGt?tab=quiz' }
                    }]
                }
            }
        };
    };

    // V97.84: products and the admin queue are admin-only sections, so a day
    // whose ONLY content is one of those still passes the nothing-to-report
    // guard above. Since V98.09 the digest goes to the group only, so skip it
    // entirely on such a day rather than push a bubble reading nothing but
    // "✅ Done today · 0 / No submissions today".
    //
    // The 23:00 schedule also stays quiet when nobody submitted anything
    // ("Done today · 0"): a bubble that only repeats the pending list is noise
    // in the intern chat and spends a push of the monthly quota. The manual
    // "Send digest now" button is an explicit ask, so it still goes out.
    // 2026-11-01: a quiz closing before the next run is not quiet: this bubble is
    // the group's only notice of it.
    const closingSoon = pendingBlocks.some(b => b.deadlineMs <= now.toMillis() + windowHours * 60 * 60 * 1000);
    const groupHasContent = newlyLive.length > 0 || doneQuizzes.length > 0 || pendingBlocks.length > 0;
    const quietDay = kind !== 'manual' && doneQuizzes.length === 0 && !closingSoon;
    const sendTargets = groupHasContent && !quietDay ? targets : [];
    if (!sendTargets.length) {
        console.log('[notifyQuizDigest] nothing for the group today — no push');
        return { sent: false, reason: 'nothing-for-group' };
    }

    const counts = {
        newlyLive: newlyLive.length,
        doneQuizzes: doneQuizzes.length,
        donePeople: donePeopleCount,
        products: productRows.length,
        urgent: urgentBlocks.length,
        later: laterBlocks.length,
        waitingOnAdmin: adminQueueTotal
    };

    // Preview stops here: build exactly what WOULD be pushed, for every target,
    // and return it. Not touching pushLineFlex is what makes a preview free —
    // no recordLinePush, no digest_runs marker, no quota, no LINE call. The UI
    // walks these bodies instead of re-rendering them, so what the admin reads
    // can never drift from what the interns would receive.
    if (options && options.preview === true) {
        return {
            sent: false,
            preview: true,
            builtAt: Date.now(),
            targets: sendTargets.map(t => ({
                label: t.label,
                withScores: t.withScores === true,
                body: buildFlex(t).contents.body.contents
            })),
            telegram: seenTelegram,
            counts: counts
        };
    }

    const results = await pushLineFlex(tag, sendTargets, buildFlex, `kind=${kind}  newlyLive=${newlyLive.length}  doneQuizzes=${doneQuizzes.length} donePeople=${donePeopleCount} (attempts=${doneRows.length})  products=${productRows.length} (pending=${productPendingCount})  urgent=${urgentBlocks.length}  later=${laterBlocks.length}  waitingOnAdmin=${adminQueueTotal} (req=${queueCounts.requests} esc=${queueCounts.escalated} fu=${queueCounts.followUp})  cohort=${activeUsers.length}/${users.length}`, seenTelegram);
    const pushed = results.filter(r => r.ok).length;

    // Marks the day as sent so the manual button can warn about a duplicate.
    // Written by BOTH paths from this single place, so the schedule and the
    // button can never disagree about whether today's digest already went out.
    // Only on a real push — a failed send must not block a retry. Non-fatal:
    // losing the marker costs a warning, never the digest.
    if (pushed) {
        try {
            await admin.firestore().collection('digest_runs').doc(digestDayKey()).set({
                count: admin.firestore.FieldValue.increment(1),
                lastAt: admin.firestore.FieldValue.serverTimestamp(),
                lastKind: kind === 'manual' ? 'manual' : 'scheduled'
            }, { merge: true });
        } catch (e) {
            console.warn('[notifyQuizDigest] digest_runs marker write failed:', e && e.message);
        }
    }

    return {
        sent: pushed > 0,
        reason: pushed ? null : 'push-failed',
        pushed: pushed,
        failed: results.length - pushed,
        results: results,
        counts: counts
    };
}

// 2026-11-01 (owner): Sunday and Thursday. LINE charges a group push per member, so
// two rounds a week fit the 300 a month, and the digest carries the group's deadline
// notice. Sunday looks back 72 h to Thursday, Thursday 96 h to Sunday.
exports.notifyQuizDigest = onSchedule({
    schedule: '0 23 * * 0,4',
    timeZone: 'Asia/Bangkok',
    region: 'us-central1',
    secrets: ['LINE_CHANNEL_ACCESS_TOKEN', 'ADMIN_LINE_USER_ID', 'ADMIN_LINE_GROUP_ID', ...TG_SECRETS]
}, async (event) => {
    const sunday = new Date().toLocaleDateString('en-GB', { timeZone: 'Asia/Bangkok', weekday: 'short' }) === 'Sun';
    await runQuizDigest('scheduled', sunday ? { windowHours: 72, doneWhen: 'since Thu' } : { windowHours: 96, doneWhen: 'since Sun' });
});

// ============================================================
// notifyQuizDeadlines  (hourly — quizzes closing within 24 h)
// ------------------------------------------------------------
// Last hour: one personal bubble to each intern who still has NOT submitted, their other quizzes closing within 6 h in it.
// The T-24 h group bubble is off (DEADLINE_GROUP_PUSH): the digest carries it.
// Timing, copy and bubble validation are pure and live in quiz-deadline.js.
//
// Defaults (owner decision 2026-10-24): on for every active quiz that has a
// deadline; opt out per quiz with quizzes.notifyDeadline === false. Personal
// pushes are capped per Bangkok day and skipped once the month's LINE quota is
// critical. Nothing goes out 22:00–07:00.
//
// Idempotency: quiz_deadline_alerts/{quizId_deadlineSec} — the deadline is in the
// id, so moving a deadline re-arms the alert. Markers are written only AFTER a
// successful push, so a transient failure retries on the next hourly run until
// the quiz closes. quiz_deadline_alerts/_cap_{YYYY-MM-DD} counts the day's
// personal pushes.
// ============================================================
const quizDeadline = require('./quiz-deadline');
// 2026-11-01 (owner): the digest's Due soon says the same thing for two pushes a week. true brings the T-24 h group bubble back.
const DEADLINE_GROUP_PUSH = false;
const DEADLINE_LINE_MONTHLY_QUOTA = 300;
const DEADLINE_QUOTA_CRITICAL = 0.9;      // personal pushes stop at 90 % of the month
const DEADLINE_DAILY_PERSONAL_CAP = 15;   // hard cap per Bangkok day
// Permanent per-user failures — the marker is written anyway so it is not retried hourly.
const DEADLINE_FINAL_CODES = ['no-friend', 'invalid-user', 'invalid'];

function deadlineMsOf(q) {
    if (q.deadline && typeof q.deadline.toMillis === 'function') return q.deadline.toMillis();
    return q.deadline ? Date.parse(q.deadline) : NaN;
}

async function runQuizDeadlines(nowMs) {
    if (!process.env.LINE_CHANNEL_ACCESS_TOKEN) {
        console.warn('[notifyQuizDeadlines] LINE_CHANNEL_ACCESS_TOKEN missing — skipping');
        return { reason: 'token-missing' };
    }
    const db = admin.firestore();
    const alerts = db.collection('quiz_deadline_alerts');
    const FV = admin.firestore.FieldValue;

    // 1. which quizzes are due for what
    const quizSnap = await db.collection('quizzes').where('isActive', '==', true).get();
    const due = [];
    for (const qDoc of quizSnap.docs) {
        const q = qDoc.data() || {};
        if (q.notifyDeadline === false || q.isPoll === true) continue;
        const deadlineMs = deadlineMsOf(q);
        const plan = quizDeadline.planDeadline(nowMs, deadlineMs);
        if (!plan.group && !plan.personal) continue;
        const mid = quizDeadline.markerId(qDoc.id, deadlineMs);
        const mDoc = await alerts.doc(mid).get();
        const marker = mDoc.exists ? (mDoc.data() || {}) : {};
        due.push({ id: qDoc.id, q: q, deadlineMs: deadlineMs, plan: plan, mid: mid, marker: marker });
    }
    const wantGroup = DEADLINE_GROUP_PUSH ? due.filter(d => d.plan.group && !d.marker.groupAt) : [];
    const wantPersonal = due.filter(d => d.plan.personal), rideAlong = due.filter(d => d.plan.bundle);
    if (!wantGroup.length && !wantPersonal.length) return { due: 0 };

    // 2. quota
    const month = new Date(nowMs).toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' }).slice(0, 7);
    const day = new Date(nowMs).toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
    let used = 0;
    try {
        const u = await db.collection('line_usage').doc(month).get();
        used = u.exists ? Number((u.data() || {}).total) || 0 : 0;
    } catch (e) { console.warn('[notifyQuizDeadlines] quota read failed:', e.message); }
    const quotaFull = used >= DEADLINE_LINE_MONTHLY_QUOTA;
    const quotaCritical = used >= DEADLINE_LINE_MONTHLY_QUOTA * DEADLINE_QUOTA_CRITICAL;

    // 3. cohort (same definition as the digest) + per-user language / opt-out
    const activeCutoffMs = nowMs - NOTIFY_ACTIVE_DAYS * 24 * 60 * 60 * 1000;
    const users = [];
    const userMeta = new Map();
    (await db.collection('users').get()).forEach(doc => {
        const u = doc.data() || {};
        const lastSeenMs = userLastSeenMs(u);
        users.push({
            id: doc.id,
            name: digestCleanName(String(u.displayName || '').trim() || doc.id.slice(0, 8)).slice(0, 40),
            group: u.group || 'Public',
            active: Number.isFinite(lastSeenMs) && lastSeenMs >= activeCutoffMs,
            ignored: u.isIgnored === true
        });
        userMeta.set(doc.id, {
            lang: LINE_LANGS.includes(u.preferredLanguage) ? u.preferredLanguage : 'en',
            optOut: u.lineNotifyOptOut === true
        });
    });
    const cohort = activeCohort(users);
    const summary = { group: 0, personal: 0, skipped: '' };

    // 4. group bubble — one per run
    if (wantGroup.length) {
        const items = [];
        for (const d of wantGroup) {
            const scan = await scanQuizPending(db, d.id, d.q, cohort);
            if (!scan.missing.length) continue;           // everyone is done — nothing to chase
            items.push({
                quizId: d.id, mid: d.mid, name: digestQuizName(d.q, 60), deadlineMs: d.deadlineMs,
                done: scan.eligible.length - scan.missing.length, total: scan.eligible.length,
                deadlineBeriMax: typeof d.q.deadlineBeriMax === 'number' ? d.q.deadlineBeriMax : null
            });
        }
        items.sort((x, y) => x.deadlineMs - y.deadlineMs);
        const targets = resolveLineTargets('notifyQuizDeadlines').filter(t => !t.withScores);
        if (items.length && targets.length && !quotaFull) {
            const flex = quizDeadline.buildGroupFlex(items, nowMs);
            const problems = quizDeadline.validateFlex(flex);
            if (problems.length) {
                console.error('[notifyQuizDeadlines] group bubble invalid, not sent: ' + problems.join('; '));
            } else {
                const res = await pushLineFlex('quizDeadlineGroup', targets, () => flex, `quizzes=${items.length}`);
                if (res.some(r => r.ok)) {
                    summary.group = items.length;
                    for (const it of items) await alerts.doc(it.mid).set({ quizId: it.quizId, deadlineMs: it.deadlineMs, groupAt: FV.serverTimestamp() }, { merge: true });
                }
            }
        }
    }

    // 5. personal bubbles — only to interns who still owe the quiz
    // 🔔 2026-12-04: an intern who linked Telegram gets it there (tg-notify) — no LINE quota, so the quota / daily cap / rate-limit
    // stops below only stop LINE (lineStop); Telegram keeps going. Unlinked interns: exactly the LINE pushes as before.
    if (wantPersonal.length) {
        if (quotaCritical) {
            summary.skipped = 'quota-critical';
            console.warn(`[notifyQuizDeadlines] LINE quota ${used}/${DEADLINE_LINE_MONTHLY_QUOTA} — personal LINE pushes skipped (Telegram still sent)`);
        }
        {
            const capRef = alerts.doc('_cap_' + day);
            const capDoc = await capRef.get();
            let left = DEADLINE_DAILY_PERSONAL_CAP - (capDoc.exists ? Number((capDoc.data() || {}).personal) || 0 : 0);
            const byUser = new Map();                      // uid -> [{ item, mid }]
            // V101.461 (owner 2026-12-04): "Opt out of LINE" blocks LINE only — a Telegram-linked intern is still chased, on Telegram
            const tgLinked = await tgLinkedIds();
            for (const d of wantPersonal) {
                const scan = await scanQuizPending(db, d.id, d.q, cohort);
                const sent = new Set(Array.isArray(d.marker.personalSent) ? d.marker.personalSent : []);
                const item = {
                    quizId: d.id, name: digestQuizName(d.q, 60), deadlineMs: d.deadlineMs,
                    deadlineBeriMax: typeof d.q.deadlineBeriMax === 'number' ? d.q.deadlineBeriMax : null
                };
                for (const u of scan.missing) {
                    if (sent.has(u.id) || !u.id.startsWith('U')) continue;
                    const meta = userMeta.get(u.id) || {};
                    if (meta.optOut && !tgLinked.has(u.id)) continue;
                    if (!byUser.has(u.id)) byUser.set(u.id, []);
                    byUser.get(u.id).push({ item: item, mid: d.mid });
                }
            }
            // 2026-11-01 (owner): one bubble, not one per quiz. Another quiz closing soon joins a bubble that is going anyway and is marked sent, so it is not pushed again.
            for (const d of byUser.size ? rideAlong : []) {
                const scan = await scanQuizPending(db, d.id, d.q, cohort);
                const sent = new Set(Array.isArray(d.marker.personalSent) ? d.marker.personalSent : []);
                const item = {
                    quizId: d.id, name: digestQuizName(d.q, 60), deadlineMs: d.deadlineMs,
                    deadlineBeriMax: typeof d.q.deadlineBeriMax === 'number' ? d.q.deadlineBeriMax : null
                };
                for (const u of scan.missing) if (!sent.has(u.id) && byUser.has(u.id)) byUser.get(u.id).push({ item: item, mid: d.mid });
            }
            // soonest-closing first, so the cap never drops the most urgent
            const queue = [...byUser.entries()].sort((a, b) =>
                Math.min(...a[1].map(x => x.item.deadlineMs)) - Math.min(...b[1].map(x => x.item.deadlineMs)));
            let pushed = 0, tgSent = 0, lineStop = quotaCritical;
            for (const [uid, rows] of queue) {
                if (!lineStop && left <= 0) { summary.skipped = 'daily-cap'; lineStop = true; }
                rows.sort((a, b) => a.item.deadlineMs - b.item.deadlineMs);
                const lang = (userMeta.get(uid) || {}).lang || 'en';
                const flex = quizDeadline.buildPersonalFlex(rows.map(r => r.item), nowMs, lang);
                const problems = quizDeadline.validateFlex(flex);
                if (problems.length) { console.error('[notifyQuizDeadlines] personal bubble invalid: ' + problems.join('; ')); continue; }
                const optOut = (userMeta.get(uid) || {}).optOut === true;
                const linePush = (lineStop || optOut) ? null : () => pushLineFlex('quizDeadlineDM', [{ to: uid, label: 'intern', withScores: false }], () => flex, `quizzes=${rows.length}`);
                const sent = await notifyIntern(uid, { tag: 'quizDeadlineDM', text: quizDeadline.buildPersonalText(rows.map(r => r.item), nowMs, lang),
                    url: quizDeadline.liffUri(rows.length === 1 ? rows[0].item.quizId : null), line: linePush, lineOptOut: optOut });
                if (sent.channel === 'none') continue;   // not linked and LINE is stopped for this run — retried next hour, as before
                const r = sent.channel === 'telegram' ? { ok: true } : ((sent.result || [])[0] || {});
                if (r.ok) { if (sent.channel === 'telegram') tgSent++; else { left--; pushed++; } }
                if (r.ok || DEADLINE_FINAL_CODES.includes(r.code)) {
                    for (const row of rows) {
                        await alerts.doc(row.mid).set({ quizId: row.item.quizId, deadlineMs: row.item.deadlineMs, personalSent: FV.arrayUnion(uid), personalAt: FV.serverTimestamp() }, { merge: true });
                    }
                }
                if (sent.channel === 'line' && (r.code === 'rate-limit' || r.code === 'token')) { summary.skipped = r.code; lineStop = true; }
            }
            summary.personal = pushed;
            summary.telegram = tgSent;
            if (pushed) await capRef.set({ day: day, personal: FV.increment(pushed) }, { merge: true });
        }
    }
    console.log(`[notifyQuizDeadlines] group=${summary.group} personal=${summary.personal} telegram=${summary.telegram || 0} skipped=${summary.skipped || '-'} quota=${used}/${DEADLINE_LINE_MONTHLY_QUOTA}`);
    return summary;
}

exports.notifyQuizDeadlines = onSchedule({
    schedule: '0 * * * *',
    timeZone: 'Asia/Bangkok',
    region: 'us-central1',
    timeoutSeconds: 300,
    secrets: ['LINE_CHANNEL_ACCESS_TOKEN', 'ADMIN_LINE_USER_ID', 'ADMIN_LINE_GROUP_ID', ...TG_NOTIFY_SECRETS]
}, async (event) => {
    await runQuizDeadlines(Date.now());
});

// Preview for the admin send flow. A separate endpoint rather than a flag on
// sendQuizDigestNow on purpose: this one holds no code path that can push, so a
// preview cannot turn into a send through a mistyped argument. Costs Firestore
// reads only — no LINE call, no quota, no duplicate marker.
exports.previewQuizDigest = onCall({
    secrets: ['LINE_CHANNEL_ACCESS_TOKEN', 'ADMIN_LINE_USER_ID', 'ADMIN_LINE_GROUP_ID'],
    timeoutSeconds: 120
}, async (request) => {
    requireAdminCallable(request);
    return await runQuizDigest('manual', { preview: true });
});

// Admin "Send digest now" button — public/admin.html, the LINE usage panel.
// Identical body to the schedule; the only thing recipients can tell is that it
// arrived off-cycle. Exists because the digest is assembled from live data, so
// there is no way to reproduce it by hand.
exports.sendQuizDigestNow = onCall({
    secrets: ['LINE_CHANNEL_ACCESS_TOKEN', 'ADMIN_LINE_USER_ID', 'ADMIN_LINE_GROUP_ID', ...TG_SECRETS],
    timeoutSeconds: 120
}, async (request) => {
    requireAdminCallable(request);
    // One click costs one push PER TARGET (admin chat + group) against a 300/mo
    // plan, and the content is the same all day — so a second send is far more
    // likely a mis-click than an intent. Report it and let the UI confirm before
    // forcing, rather than silently spending quota.
    if ((request.data || {}).force !== true) {
        try {
            const snap = await admin.firestore().collection('digest_runs').doc(digestDayKey()).get();
            if (snap.exists) {
                const d = snap.data() || {};
                return {
                    sent: false,
                    reason: 'already-sent-today',
                    count: Number(d.count || 0),
                    lastKind: d.lastKind || null
                };
            }
        } catch (e) {
            // A marker read failure must never block a send the admin asked for.
            console.warn('[sendQuizDigestNow] digest_runs read failed:', e && e.message);
        }
    }
    return await runQuizDigest('manual');
});

// ============================================================
// V97.73: Daily check-in decay.
//
// Rule: an intern who did not "show up" yesterday loses CHECKIN_DECAY_AMOUNT.
// "Showed up" is read off users/{id}.checkinLastDate alone — the intern app
// stamps that field both when the ✅ Check in chip is tapped AND after any
// reflective log / learning note / case submission (tryDailyCheckin('activity')),
// so submitting work counts as a check-in without this function having to scan
// four more collections per user per day.
//
// Exempt: isIgnored === true only. `status` is deliberately NOT consulted —
// isIgnored is the one flag the admin actually toggles (User Hub status button)
// and the one every leaderboard/stat filter already agrees on.
//
// Deliberate limits, so a bad day cannot wipe the board:
//   - charges for YESTERDAY only, never backfills. Someone last seen 30 days ago
//     loses 0.1, not 3.0. Re-runs are free: the decayLastDate guard plus the
//     deterministic log id daily_decay_{uid}_{dateKey} make a second run a no-op.
//   - never takes a score below 0, and skips anyone already at/below 0.
//   - never starts before the intern's first check-in (no checkinLastDate = the
//     clock has not started), so a fresh signup does not go negative unused.
// ============================================================
const CHECKIN_DECAY_AMOUNT = 0.1;

// Calendar arithmetic on a Bangkok YYYY-MM-DD key. Noon UTC dodges tz/DST drift —
// same trick as _shiftDateKey in public/index.html, which produces these keys.
function shiftDayKey(key, deltaDays) {
    const d = new Date(key + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + deltaDays);
    return d.toISOString().slice(0, 10);
}

// Shared by the schedule, the preview and the admin "apply now" button, so a
// preview cannot disagree with what the run actually charges. `apply=false`
// performs zero writes.
async function runCheckinDecay(mode, opts = {}) {
    const apply = opts.apply === true;
    const db = admin.firestore();
    const missedKey = shiftDayKey(digestDayKey(), -1); // the day being charged for

    const snap = await db.collection('users').get();
    const targets = [];
    let exemptIgnored = 0;
    let notStarted = 0;

    snap.forEach(doc => {
        const u = doc.data() || {};
        if (u.isIgnored === true) { exemptIgnored++; return; }
        if (!u.checkinLastDate) { notStarted++; return; }
        // String compare is safe: every key is a zero-padded YYYY-MM-DD.
        if (u.checkinLastDate >= missedKey) return;   // showed up that day (or later)
        if (u.decayLastDate === missedKey) return;    // already charged for that day
        const score = Number(u.score || 0);
        if (!(score > 0)) return;                     // floor at 0
        targets.push({
            id: doc.id,
            displayName: u.displayName || '(no name)',
            score: score,
            lastCheckin: u.checkinLastDate,
            amount: Math.min(CHECKIN_DECAY_AMOUNT, score) // partial charge rather than negative
        });
    });

    const summary = {
        missedKey,
        amount: CHECKIN_DECAY_AMOUNT,
        scanned: snap.size,
        charged: targets.length,
        totalDeducted: Number(targets.reduce((s, t) => s + t.amount, 0).toFixed(2)),
        exemptIgnored,
        notStarted,
        applied: apply,
        users: targets.map(t => ({
            id: t.id,
            displayName: t.displayName,
            lastCheckin: t.lastCheckin,
            amount: Number(t.amount.toFixed(2)),
            scoreBefore: Number(t.score.toFixed(2))
        }))
    };

    if (!apply || targets.length === 0) {
        console.log(`[checkinDecay:${mode}] preview for ${missedKey}: ${summary.charged}/${summary.scanned} would lose ${summary.totalDeducted}`);
        return summary;
    }

    // 2 writes per user; 200 users per batch keeps every commit under the 500 cap.
    for (let i = 0; i < targets.length; i += 200) {
        const batch = db.batch();
        targets.slice(i, i + 200).forEach(t => {
            batch.set(db.collection('users').doc(t.id), {
                score: admin.firestore.FieldValue.increment(-t.amount),
                decayLastDate: missedKey
            }, { merge: true });
            // Deterministic id = the idempotency key. Same trick the intern app
            // uses for daily_checkin_{uid}_{dateKey}.
            batch.set(db.collection('checkin_logs').doc(`daily_decay_${t.id}_${missedKey}`), {
                userId: t.id,
                displayName: t.displayName,
                type: 'daily_decay',
                dateKey: missedKey,
                amount: -t.amount,
                note: `No check-in on ${missedKey}`,
                mode,
                timestamp: admin.firestore.FieldValue.serverTimestamp()
            });
        });
        await batch.commit();
    }

    console.log(`[checkinDecay:${mode}] charged ${summary.charged} users ${summary.totalDeducted} for ${missedKey}`);
    return summary;
}

// 00:05 Bangkok — just past midnight, so "yesterday" is a closed day and an
// intern who checks in at 23:59 is safe. us-central1 matches the other two
// schedules; the Firestore read crosses into asia-southeast3, which costs
// latency only (see notifyQuizDigest).
exports.applyCheckinDecay = onSchedule({
    schedule: '5 0 * * *',
    timeZone: 'Asia/Bangkok',
    region: 'us-central1',
    timeoutSeconds: 300,
    memory: '256MiB'
}, async (event) => {
    await runCheckinDecay('scheduled', { apply: true });
});

// Admin "⏳ Decay" panel — preview holds no write path at all, so a mistyped
// argument cannot turn a look into a charge.
exports.previewCheckinDecay = onCall({ timeoutSeconds: 120 }, async (request) => {
    requireAdminCallable(request);
    return await runCheckinDecay('manual', { apply: false });
});

// Recovers a day the schedule missed. Safe to double-tap: the same-day guard
// means the second press charges nobody.
exports.runCheckinDecayNow = onCall({ timeoutSeconds: 300 }, async (request) => {
    requireAdminCallable(request);
    return await runCheckinDecay('manual', { apply: true });
});

// V102.49: internship hours from the MLP time clock (see intern-hours.js). Reads the
// in-out-dashboard project's Firestore with this project's runtime service account,
// which needs Cloud Datastore Viewer there (docs/OWNER_ACTIONS.md, HOURS).
const { syncInternHours } = require('./intern-hours');
let _timeDb = null;
function timeClockDb() {
    if (!_timeDb) _timeDb = admin.initializeApp({ projectId: 'in-out-dashboard' }, 'time-clock').firestore();
    return _timeDb;
}

// 00:15 Bangkok — after the day's last clock-out, and clear of the 00:05 decay run.
exports.syncInternHours = onSchedule({
    schedule: '15 0 * * *',
    timeZone: 'Asia/Bangkok',
    region: 'us-central1',
    timeoutSeconds: 300,
    memory: '256MiB'
}, async (event) => {
    await syncInternHours(admin.firestore(), timeClockDb(), admin.firestore.FieldValue);
});

// Admin "⏱ Internship hours" — runs right after a goal or a name is saved.
exports.syncInternHoursNow = onCall({ timeoutSeconds: 120 }, async (request) => {
    requireAdminCallable(request);
    const uid = request.data && typeof request.data.uid === 'string' ? request.data.uid.slice(0, 128) : '';
    return await syncInternHours(admin.firestore(), timeClockDb(), admin.firestore.FieldValue, uid || undefined);
});

// ============================================================
// Flood watch — nearby flood risk for the training site and each intern's home
// ------------------------------------------------------------
// Data: BKK FloodWatch 2026 (https://flood.autobahn.bot, source
// github.com/bejranonda/flood2026, MIT). Its /api/point answers "how risky is
// it around this lat/lon" from the nearest BMA/HII canal gauges, rain forecast
// and Traffy reports. It sends no CORS headers, so the intern page cannot call
// it directly; floodPointCheck is the pass-through.
// Road depth/closures come from Floodboard (see fetchFloodboardRoads); the risk
// used everywhere is the worse of canal and road.
//
// risk: high | moderate | low | info (info = no gauge close enough, i.e.
// outside Bangkok/BMR — shown, never alerted on).
//
// LINE quota (300/month, shared): push ONLY when a place goes UP to `high`,
// at most once per place per Bangkok day. The site alert goes to the group
// (one message for everyone); a home alert goes to that intern alone.
// State for that rule lives in flood_status/{userId} and flood_status/_site
// (Admin SDK only; admin-read in rules).
// ============================================================
const FLOOD_API = 'https://flood.autobahn.bot/api/point';
// Keep in sync with FLOOD_SITE in public/index.html.
const FLOOD_SITE = { lat: 13.8099, lon: 100.6223, label: 'MedLife Plus @Bangkapi' };
const FLOOD_RISKS = ['high', 'moderate', 'low', 'info'];

function validFloodCoord(lat, lon) {
    // Thailand's bounding box — anything else is a typo or a spoofed call.
    return Number.isFinite(lat) && Number.isFinite(lon)
        && lat >= 5.5 && lat <= 20.5 && lon >= 97.3 && lon <= 105.7;
}

// The API answer is ~20 KB; keep the few fields the card and the alert read.
function floodSummary(d) {
    const f = d.forecast || {};
    const nc = d.nearest_canal || null;
    const st = nc && nc.station;
    return {
        risk: FLOOD_RISKS.includes(f.risk) ? f.risk : 'info',
        title: String(f.title || '').slice(0, 200),
        desc: String(f.desc || '').slice(0, 400),
        canal: st ? {
            name: st.name_th || st.name_en || st.code || '',
            status: st.status || null,
            km: typeof nc.distance_km === 'number' ? nc.distance_km : null,
            freeboardM: typeof st.freeboard_m === 'number' ? st.freeboard_m : null,
            change24cm: st.observed24 && typeof st.observed24.change_cm === 'number' ? st.observed24.change_cm : null,
            stale: st.stale === true
        } : null,
        traffy6h: (d.evidence && Number(d.evidence.traffy_flood_reports_1km_6h)) || 0,
        rain24mm: typeof d.rain_next24_mm === 'number' ? d.rain_next24_mm : null
    };
}

// ---- Floodboard roads (https://floodboard.org, CC BY 4.0) ----
// FloodWatch measures canals; Floodboard measures ROADS: depth in cm, closures and
// a per-vehicle verdict per road segment, merged from BMA road sensors, iTIC/Longdo,
// Traffy, news and crowd reports. One GeoJSON (~3 MB, refreshed every 30 s) covers
// Bangkok; only the still-flooded segments are kept, cached per instance for 60 s.
const FLOODBOARD_ROADS = 'https://floodboard.org/api/export/roads.geojson';
const FLOODBOARD_BOX = { s: 13.45, w: 100.25, n: 14.15, e: 100.95 };
const FB_TRUSTED = ['bma_sensor', 'longdo'];   // sensors / agencies, not single reports
let fbRoadsCache = { at: 0, segs: null };

async function fetchFloodboardRoads() {
    if (fbRoadsCache.segs && Date.now() - fbRoadsCache.at < 60000) return fbRoadsCache.segs;
    const res = await axios.get(FLOODBOARD_ROADS, {
        headers: { 'User-Agent': 'INTERN-PORT flood-watch (github.com/mlpditto/INTERN-PORT)' },
        timeout: 20000
    });
    const segs = ((res.data && res.data.features) || [])
        .filter(f => f.properties && !f.properties.cleared && f.geometry && f.geometry.type === 'MultiLineString')
        .map(f => ({ p: f.properties, lines: f.geometry.coordinates }));
    fbRoadsCache = { at: Date.now(), segs };
    return segs;
}

// Flooded roads around a point: the nearest one within 500 m and a road risk.
// High only with a closure or ≥ 30 cm within 300 m that a sensor/agency backs or
// that Floodboard rates conf ≥ 0.4 — one unconfirmed report never sends LINE.
function roadsNear(segs, lat, lon) {
    const b = FLOODBOARD_BOX;
    if (lat < b.s || lat > b.n || lon < b.w || lon > b.e) return null;   // outside coverage
    const kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110540;
    const distTo = (lines) => {
        let best = Infinity;
        for (const line of lines) for (let i = 0; i < line.length; i++) {
            const ax = (line[i][0] - lon) * kx, ay = (line[i][1] - lat) * ky;
            const q = line[i + 1] || line[i];
            const bx = (q[0] - lon) * kx, by = (q[1] - lat) * ky;
            const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
            const t = len2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
            best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
        }
        return best;
    };
    const near = [];
    for (const s of segs) {
        const m = distTo(s.lines);
        if (m <= 500) near.push({ m, p: s.p });
    }
    near.sort((x, y) => x.m - y.m);
    const trusted = (p) => (p.sources || []).some(x => FB_TRUSTED.includes(x)) || p.conf >= 0.4;
    let risk = 'low';
    if (near.some(({ m, p }) => m <= 300 && trusted(p) && (p.closedAll || (p.depthCm || 0) >= 30))) risk = 'high';
    else if (near.length) risk = 'moderate';
    const n0 = near[0];
    return {
        risk,
        n: near.length,
        maxDepthCm: near.reduce((mx, { p }) => Math.max(mx, p.depthCm || 0), 0) || null,
        nearest: n0 ? {
            name: n0.p.name || n0.p.nameEn || '',
            m: Math.round(n0.m),
            depthCm: n0.p.depthCm == null ? null : n0.p.depthCm,
            closed: !!n0.p.closedAll,
            motorbike: (n0.p.verdict || {}).motorbike || null,
            sedan: (n0.p.verdict || {}).sedan || null,
            sensor: (n0.p.sources || []).includes('bma_sensor')
        } : null
    };
}

// ---- POPNIX Flood (https://flood.pop.in.th) ----
// BMA Drainage Dept. gauges re-served by POPNIX: canal levels with a 24 h trend, road
// flood sensors and rain gauges, refreshed every 5-10 min. Free incl. commercial use; the
// credit line below is required and the data is "not official". Its docs promise CORS *
// but no Access-Control header is sent (checked 2026-10-02), so it goes through here too.
// 300 req/min/IP; the three lists (~230 KB) are cached per instance for 60 s.
const POPNIX = 'https://flood.pop.in.th';
const POPNIX_CREDIT = 'ข้อมูล: สำนักการระบายน้ำ กรุงเทพมหานคร ผ่าน POPNIX Flood';
let popnixCache = { at: 0, data: null };

async function fetchPopnixAll() {
    if (popnixCache.data && Date.now() - popnixCache.at < 60000) return popnixCache.data;
    const get = (p) => axios.get(POPNIX + p, {
        headers: { 'User-Agent': 'INTERN-PORT flood-watch (github.com/mlpditto/INTERN-PORT)' },
        timeout: 15000
    }).then(r => r.data);
    const [overview, rain, roads] = await Promise.all([get('/api_overview.php'), get('/api_rain.php'), get('/api_roads.php')]);
    popnixCache = { at: Date.now(), data: { overview, rain, roads } };
    return popnixCache.data;
}

function kmBetween(lat1, lon1, lat2, lon2) {
    const t = x => x * Math.PI / 180, dl = t(lat2 - lat1), dn = t(lon2 - lon1);
    const h = Math.sin(dl / 2) ** 2 + Math.cos(t(lat1)) * Math.cos(t(lat2)) * Math.sin(dn / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// The few fields the popup reads: 3 nearest canal gauges (the first with its 24 h spark),
// 2 nearest rain gauges + the city-wide rain count, 2 nearest road sensors within 3 km.
function popnixNear(all, lat, lon) {
    const num = v => (typeof v === 'number' && isFinite(v) ? v : null);
    const nearest = (list, n, maxKm) => (list || [])
        .filter(s => num(s.lat) != null && num(s.lng) != null)
        .map(s => ({ s, km: kmBetween(lat, lon, s.lat, s.lng) }))
        .filter(x => maxKm == null || x.km <= maxKm)
        .sort((x, y) => x.km - y.km).slice(0, n);
    const canals = nearest(all.overview.stations, 3, 6).filter(x => x.s.online !== false).map(({ s, km }, i) => ({
        name: String(s.name || '').slice(0, 80), km: Math.round(km * 10) / 10,
        wl: num(s.wl), warn: num(s.warn), crit: num(s.crit),
        level: ['ok', 'warn', 'crit'].includes(s.level) ? s.level : 'unk',   // POPNIX: ok | warn | crit | unk
        trend: ['up', 'down', 'flat'].includes(s.trend) ? s.trend : 'flat',
        deltaCm: num(s.delta) == null ? null : Math.round(s.delta * 100),
        dayCm: num(s.delta_day) == null ? null : Math.round(s.delta_day * 100),
        maxYday: num(s.max_yday),
        spark: i === 0 && Array.isArray(s.spark) ? s.spark.map(num).filter(v => v != null).slice(-24) : null
    }));
    const rainSum = all.rain.summary || {};
    const rains = nearest(all.rain.stations, 2, 8).map(({ s, km }) => ({
        name: String(s.name || '').slice(0, 80), km: Math.round(km * 10) / 10, r1h: num(s.r1h), r3h: num(s.r3h), r24h: num(s.r24h)
    }));
    const roads = nearest(all.roads.roads, 2, 3).map(({ s, km }) => ({
        name: String(s.name || '').slice(0, 80), km: Math.round(km * 10) / 10, depthCm: num(s.depth), level: String(s.level || '')
    }));
    // V101.148: everything within 10 km (the page shows one summary row only when something there needs attention).
    const within = list => nearest(list, 1000, 10);
    const c10 = within(all.overview.stations).filter(x => x.s.online !== false);
    const cBad = c10.filter(x => x.s.level === 'warn' || x.s.level === 'crit');
    const rd10 = within(all.roads.roads).filter(x => x.s.level !== 'off');
    const rdWet = rd10.filter(x => x.s.level === 'slight' || x.s.level === 'flood');
    const rn10 = within(all.rain.stations).filter(x => num(x.s.r1h) != null);
    const rnHeavy = rn10.filter(x => x.s.r1h >= 10);   // mm in the last hour: a downpour, not drizzle
    const r10 = {
        canals: { n: c10.length, bad: cBad.length }, roads: { n: rd10.length, wet: rdWet.length }, rains: { n: rn10.length, heavy: rnHeavy.length },
        items: [].concat(
            cBad.map(x => ({ k: 'canal', name: String(x.s.name || '').slice(0, 60), km: Math.round(x.km * 10) / 10, level: x.s.level, wl: num(x.s.wl) })),
            rdWet.map(x => ({ k: 'road', name: String(x.s.name || '').slice(0, 60), km: Math.round(x.km * 10) / 10, depthCm: num(x.s.depth) })),
            rnHeavy.map(x => ({ k: 'rain', name: String(x.s.name || '').slice(0, 60), km: Math.round(x.km * 10) / 10, r1h: num(x.s.r1h) }))
        ).sort((x, y) => x.km - y.km).slice(0, 8)
    };
    return {
        canals, rains, roads, r10,
        city: {
            raining: num(rainSum.raining),
            max1h: rainSum.max1h ? { name: String(rainSum.max1h.name || '').slice(0, 60), v: num(rainSum.max1h.v) } : null,
            floodedRoads: num((all.roads.summary || {}).flood)
        },
        ageMin: num((all.overview.summary || {}).age_min),
        stale: !!((all.overview.summary || {}).stale),
        credit: POPNIX_CREDIT
    };
}

// Canal (FloodWatch) + road (Floodboard), fetched in parallel. Risk is the worse of
// the two; either source alone still answers when the other is down.
async function fetchFloodPoint(lat, lon) {
    const [fw, fb, pn] = await Promise.allSettled([
        axios.get(FLOOD_API, {
            params: { lat: lat.toFixed(4), lon: lon.toFixed(4) },
            headers: { 'User-Agent': 'INTERN-PORT flood-watch (github.com/mlpditto/INTERN-PORT)' },
            timeout: 15000
        }),
        fetchFloodboardRoads(),
        fetchPopnixAll()
    ]);
    const road = fb.status === 'fulfilled' ? roadsNear(fb.value, lat, lon) : null;
    let pop = null;
    if (pn.status === 'fulfilled') {
        try { pop = popnixNear(pn.value, lat, lon); } catch (e) { console.warn('[popnix] parse failed:', e && e.message); }
    }
    if (fw.status !== 'fulfilled' && !road && !pop) throw (fw.reason || fb.reason || pn.reason);
    const s = fw.status === 'fulfilled'
        ? floodSummary(fw.value.data || {})
        : { risk: 'info', title: '', desc: '', canal: null, traffy6h: 0, rain24mm: null };
    const rank = { info: 0, low: 1, moderate: 2, high: 3 };
    s.canalRisk = s.risk;
    s.road = road;
    s.pop = pop;
    s.src = { fw: fw.status === 'fulfilled', fb: fb.status === 'fulfilled', pop: !!pop };
    // FloodWatch down: POPNIX stands in for the canal risk, but never above Moderate —
    // LINE (High only) is still driven by FloodWatch + Floodboard alone.
    if (fw.status !== 'fulfilled' && pop && pop.canals.length) {
        const c = pop.canals[0];
        s.canalRisk = s.risk = c.km <= 3 && c.level === 'crit' ? 'moderate' : 'low';
        s.title = c.level === 'crit' ? `${c.name} เกินระดับวิกฤต`
            : c.level === 'warn' ? `${c.name} เกินระดับเฝ้าระวัง` : 'ระดับน้ำคลองรอบจุดนี้ปกติ';
    }
    if (road && rank[road.risk] > rank[s.risk]) s.risk = road.risk;
    if (!s.title && road) {
        s.title = road.n ? `มีถนนน้ำท่วม ${road.n} ช่วงในรัศมี 500 ม.` : 'ถนนรอบจุดนี้ไม่มีรายงานน้ำท่วม';
    }
    return s;
}

function floodMapUrl(lat, lon) {
    return `https://flood.autobahn.bot/#p=${lat.toFixed(4)},${lon.toFixed(4)}`;
}

function floodAlertText(where, s, lat, lon) {
    const lines = [`🌊 เตือนน้ำท่วม: ${where} ความเสี่ยงสูง`, s.title];
    if (s.canal) {
        const c = s.canal;
        const bank = c.freeboardM == null ? ''
            : c.freeboardM >= 0 ? ` · ต่ำกว่าตลิ่ง ${Math.round(c.freeboardM * 100)} ซม.`
            : ` · เกินตลิ่ง ${Math.round(-c.freeboardM * 100)} ซม.`;
        lines.push(`${c.name}${c.km != null ? ` (${c.km} กม.)` : ''}${bank}`);
        if (c.change24cm != null) lines.push(`24 ชม. ที่ผ่านมา: ${c.change24cm > 0 ? '+' : ''}${c.change24cm} ซม.`);
    }
    const r = s.road && s.road.nearest;
    if (r) {
        const depth = r.closed ? 'ปิดการจราจร' : r.depthCm != null ? `ลึก ~${r.depthCm} ซม.` : 'มีน้ำท่วม';
        lines.push(`ถนน: ${r.name || 'ไม่ทราบชื่อ'} ${depth} (${r.m} ม.)${r.sensor ? ' · เซนเซอร์ กทม.' : ''}`);
    }
    if (s.traffy6h) lines.push(`Traffy รายงานน้ำท่วม ${s.traffy6h} จุดในรัศมี 1 กม. (6 ชม.)`);
    lines.push(`แผนที่: ${floodMapUrl(lat, lon)}`, `ข้อมูล: BKK FloodWatch${s.road ? ' · Floodboard (CC BY 4.0)' : ''}`);
    return lines.filter(Boolean).join('\n');
}

// ---- Tiered early warning for the training site (functions/flood-tier.js) ----
// Four steps planned around a ~6 h lead time: 1 heads-up (gauge reaches its watch mark in <= 12 h at the current rate) ->
// 2 prepare (<= 6 h) -> 3 watch (at the watch mark) -> 4 act (critical mark / road cut / FloodWatch High). The hourly job
// emails the owner when the tier goes UP (once per tier per day) and also LINEs the admin group from tier 3. Gmail SMTP with
// an App Password kept in the GMAIL_APP_PASSWORD secret (the account is also the sender).
const FLOOD_MAIL = 'medlifeplus@gmail.com';
const { floodTier, pushReading } = require('./flood-tier');
const lineQuota = require('./line-quota');   // V102.479: watchLineQuota (the Noti OA's monthly push quota)
const FLOOD_TIER_ICON = { 1: '🟡', 2: '🟠', 3: '🔴', 4: '🚨' };
const FLOOD_TIER_HEAD = {
    1: 'ระดับ 1 แจ้งเตือน — น้ำอาจถึงเกณฑ์เฝ้าระวังภายใน ~12 ชม. ติดตามต่อ',
    2: 'ระดับ 2 เตรียมตัว — น้ำอาจถึงเกณฑ์เฝ้าระวังภายใน ~6 ชม. ย้ายของขึ้นที่สูง เช็กเส้นทางออก',
    3: 'ระดับ 3 เฝ้าระวัง — น้ำถึงเกณฑ์เฝ้าระวังแล้ว เตรียมพร้อมเคลื่อนย้าย',
    4: 'ระดับ 4 ตัดสินใจ — ถึงเกณฑ์วิกฤต / ถนนรอบจุดท่วม / ความเสี่ยงสูง พิจารณาอพยพ'
};

function floodEarlyMail(w, s, lat, lon, river, wx) {
    const { c, leftCm, tier, rate, basis, etaH } = w;
    const f = (v) => (Math.round(v * 100) / 100).toFixed(2);
    const lines = [`${FLOOD_TIER_ICON[tier]} ที่ฝึกงาน (${FLOOD_SITE.label}): ${FLOOD_TIER_HEAD[tier]}`, ''];
    if (c) {
        const state = leftCm > 0 ? `เหลืออีก ${leftCm} ซม. ถึงเกณฑ์เฝ้าระวัง` : leftCm === 0 ? 'ถึงเกณฑ์เฝ้าระวังแล้ว' : `เกินเกณฑ์เฝ้าระวังแล้ว ${-leftCm} ซม.`;
        lines.push(`${c.name} (${c.km} กม.)`,
            `ระดับน้ำ ${f(c.wl)} ม.รทก. · เกณฑ์เฝ้าระวัง ${f(c.warn)}${c.crit != null ? ` · วิกฤต ${f(c.crit)}` : ''}`,
            `${rate == null ? 'อัตราการขึ้นยังไม่ทราบ' : `${rate > 0 ? 'ขึ้น +' : 'ระดับ '}${rate} ซม./ชม. (เฉลี่ย ${basis})`} · ${state}`);
        if (etaH != null) lines.push(`ถ้าขึ้นในอัตรานี้ต่อไป จะถึงเกณฑ์เฝ้าระวังในอีก ~${etaH} ชม.`);
    }
    if (c && c.maxYday != null) lines.push(`เมื่อวานสูงสุด ${f(c.maxYday)} ม.`);
    const arrow = (cm) => cm == null ? '' : cm > 0 ? '▲' : cm < 0 ? '▼' : '▬';
    const others = ((s.pop && s.pop.canals) || []).slice(1);
    if (others.length) {
        lines.push('', 'คลองใกล้เคียง:');
        others.forEach(o => lines.push(`• ${o.name} (${o.km} กม.) ${o.wl == null ? '—' : f(o.wl) + ' ม.รทก.'}${o.deltaCm == null ? '' : ` ${arrow(o.deltaCm)} ${o.deltaCm > 0 ? '+' : ''}${o.deltaCm} ซม./ชม.`}${o.level === 'crit' ? ' · เกินวิกฤต' : o.level === 'warn' ? ' · เกินเฝ้าระวัง' : ''}`));
    }
    const r = s.pop && s.pop.rains && s.pop.rains[0];
    if (r) lines.push(`ฝนที่ตกจริง (${r.name} ${r.km} กม.): 1 ชม. ${r.r1h == null ? '—' : r.r1h} · 3 ชม. ${r.r3h == null ? '—' : r.r3h} · 24 ชม. ${r.r24h == null ? '—' : r.r24h} มม.`);
    if (s.pop && s.pop.city && s.pop.city.raining) lines.push(`ทั่ว กทม. ฝนตกอยู่ ${s.pop.city.raining} สถานี`);
    const rd = s.road && s.road.nearest;
    lines.push(rd ? `ถนนใกล้สุดที่ท่วม: ${rd.name} ${rd.closed ? 'ปิดการจราจร' : rd.depthCm != null ? `ลึก ~${rd.depthCm} ซม.` : ''} (${rd.m} ม.)` : 'ถนนรอบจุดยังไม่มีรายงานน้ำท่วม');
    if (wx) {
        const sky = wx.code >= 95 ? '⛈️ พายุฝนฟ้าคะนอง' : (wx.code >= 51 && wx.code <= 67) || (wx.code >= 80 && wx.code <= 82) ? '🌧️ ฝนตก'
            : wx.code === 45 || wx.code === 48 ? '🌫️ หมอก' : wx.code >= 2 ? '☁️ มีเมฆ' : '☀️ แจ่มใส';
        lines.push('', `สภาพอากาศ: ${sky} ${wx.temp}° (รู้สึก ${wx.feels}°) · โอกาสฝน ${wx.pop}%${wx.pop >= 30 && wx.popAt ? ` ช่วง ${wx.popAt} น.` : ''} ใน 6 ชม.${wx.aqi != null ? ` · AQI ${wx.aqi}` : ''}`);
    }
    const stations = river && Array.isArray(river.stations) ? river.stations.filter(x => x.q != null) : [];
    if (stations.length) {
        lines.push('', 'แม่น้ำเจ้าพระยา (ปริมาณน้ำ ม³/วิ):');
        stations.forEach(x => lines.push(`• ${x.code} ${x.place}: ${Math.round(x.q).toLocaleString('en-US')}${x.pct != null ? ` (${x.pct}% ของความจุ ${x.cap.toLocaleString('en-US')})` : ''}${x.d24 == null ? '' : ` ${arrow(x.d24)} ${x.d24 > 0 ? '+' : ''}${x.d24} ใน 24 ชม.`}${x.src === 'est' ? ' · ประมาณจากระดับน้ำ' : ''}`));
    }
    lines.push('', `แผนที่: ${floodMapUrl(lat, lon)}`, '', ((s.pop && s.pop.credit) || POPNIX_CREDIT) + (wx ? ' · Open-Meteo (CC BY 4.0)' : '') + ' (ไม่ใช่ประกาศทางการ)',
        'ส่งเมื่อระดับเตือนเพิ่มขึ้น (วันละครั้งต่อระดับ) และเจ้าพระยาเกิน 70% ของความจุครบทั้ง 3 สถานี');
    return {
        subject: `${FLOOD_TIER_ICON[tier]} น้ำระดับ ${tier}${c ? `: ${c.name} ${f(c.wl)} ม.` : ''}${etaH != null ? ` · ถึงเฝ้าระวังใน ~${etaH} ชม.` : ''}`,
        text: lines.join('\n')
    };
}

// 2026-10-22: admin mail for other notices (the new-case mail) — the same Gmail App Password transport, the account is both the
// sender and the recipient. The flood mail below keeps its own copy so that path stays untouched.
async function sendAdminMail(fromName, subject, text, html) {
    const pass = process.env.GMAIL_APP_PASSWORD;
    if (!pass) throw new Error('GMAIL_APP_PASSWORD not set');
    const nodemailer = require('nodemailer');
    const tx = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: FLOOD_MAIL, pass } });
    await tx.sendMail({ from: `"${fromName}" <${FLOOD_MAIL}>`, to: FLOOD_MAIL, subject, text, ...(html ? { html } : {}) });
}

async function sendFloodMail(subject, text) {
    const pass = process.env.GMAIL_APP_PASSWORD;
    if (!pass) throw new Error('GMAIL_APP_PASSWORD not set');
    const nodemailer = require('nodemailer');   // lazy: only the hourly job needs it
    const tx = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: FLOOD_MAIL, pass } });
    await tx.sendMail({ from: `"INTERN-PORT Flood" <${FLOOD_MAIL}>`, to: FLOOD_MAIL, subject, text });
    await sendTelegram('floodTier', subject);   // 2026-11-07: the subject line only
}

// Weather + air quality at the point (Open-Meteo, keyless, CC BY 4.0), same fields as the popup card. Never throws.
async function fetchFloodWeather(lat, lon) {
    const ll = `latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&timezone=Asia%2FBangkok`;
    const get = (u) => axios.get(u, { timeout: 10000 }).then(r => r.data).catch(() => null);
    const [w, q] = await Promise.all([
        get(`https://api.open-meteo.com/v1/forecast?${ll}&current=temperature_2m,apparent_temperature,weather_code&hourly=precipitation_probability&forecast_hours=7`),
        get(`https://air-quality-api.open-meteo.com/v1/air-quality?${ll}&current=us_aqi`)
    ]);
    if (!w || !w.current) return null;
    const h = w.hourly || {};
    let pop = 0, popAt = '';
    (h.precipitation_probability || []).forEach((v, i) => { if (v > pop) { pop = v; popAt = String((h.time || [])[i] || '').slice(11, 16); } });
    return {
        code: w.current.weather_code, temp: Math.round(w.current.temperature_2m), feels: Math.round(w.current.apparent_temperature), pop, popAt,
        aqi: q && q.current && q.current.us_aqi != null ? Math.round(q.current.us_aqi) : null
    };
}

// Chao Phraya discharge at C.2 / C.13 / C.29B (ThaiWater → RID PDF → AI → rating curve, see
// river-discharge.js), refreshed hourly into flood_status/_discharge; floodPointCheck hands it out.
const { refreshRiverDischarge, readRiverDischarge } = require('./river-discharge');
// District + its 2554 / 2569 flood level for the popup line "เขต… · 2554 · 2569" (flood-district.js, Nominatim, cached).
const { resolveDistrict, districtHistory } = require('./flood-district');
exports.refreshRiverDischarge = onSchedule({
    schedule: '20 * * * *',
    timeZone: 'Asia/Bangkok',
    region: 'us-central1',
    timeoutSeconds: 180,
    memory: '256MiB',
    secrets: ['GEMINI_API_KEY']
}, async () => {
    const r = await refreshRiverDischarge(admin.firestore(), admin.firestore.FieldValue, { geminiKey: process.env.GEMINI_API_KEY });
    console.log(`[refreshRiverDischarge] ${r.stations.map(s => `${s.code}=${s.q}(${s.src})`).join(' ')} ok=${JSON.stringify(r.ok)}${r.log.length ? ' ' + r.log.join(' | ') : ''}`);
});

// Intern "near me" / site / home check. Any signed-in user (the intern page
// signs in anonymously); coordinates are not stored.
exports.floodPointCheck = onCall({ timeoutSeconds: 30 }, async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Login required');
    const lat = Number(request.data && request.data.lat);
    const lon = Number(request.data && request.data.lon);
    if (!validFloodCoord(lat, lon)) throw new HttpsError('invalid-argument', 'lat/lon outside Thailand');
    try {
        const [point, river, district] = await Promise.all([fetchFloodPoint(lat, lon), readRiverDischarge(admin.firestore()), resolveDistrict(lat, lon)]);
        return { ...point, river, district, history: district ? districtHistory(district) : null, checkedAt: Date.now() };
    } catch (e) {
        console.warn('[floodPointCheck] upstream failed:', e && e.message);
        throw new HttpsError('unavailable', 'Flood data unavailable');
    }
});

// V102.496: flood alerts no longer go out on LINE (the training-site early warning is e-mailed; the 300 / month push quota is better spent elsewhere).
// Set true to bring the LINE pushes back (site group, tier 3+ group, opted-in homes). E-mail, flood_status and the in-app popup are unaffected.
const FLOOD_LINE_PUSH = false;

// 2026-12-06 (owner): the tier mail goes out only when the Chao Phraya itself is high — discharge above 70%
// of capacity at ALL THREE stations (C.2 /3,735 · C.13 /2,720 · C.29B /3,600 m³/s), to cut mail frequency.
// A missing or stale station reading counts as "not high" (no mail). Everything else — flood_status,
// the in-app popup, the hourly calibration log — is untouched; only sendFloodMail is held back.
const FLOOD_RIVER_GATE_PCT = 70;
function riverGateOpen(river) {
    const st = (river && Array.isArray(river.stations)) ? river.stations : [];
    return ['C.2', 'C.13', 'C.29B'].every(code => {
        const x = st.find(s => s && s.code === code);
        return !!(x && x.q != null && x.cap > 0 && (x.q / x.cap) * 100 > FLOOD_RIVER_GATE_PCT);
    });
}

// Hourly: training site + every opted-in home (users/{id}.floodWatch
// = { optIn: true, home: { lat, lon } }, written by the intern page).
exports.checkFloodAlerts = onSchedule({
    schedule: '0 * * * *',   // on the hour, so the 08:00 / 16:00 early-warning emails go out at 08:00 / 16:00
    timeZone: 'Asia/Bangkok',
    region: 'us-central1',
    timeoutSeconds: 300,
    memory: '256MiB',
    secrets: ['LINE_CHANNEL_ACCESS_TOKEN', 'ADMIN_LINE_GROUP_ID', 'GMAIL_APP_PASSWORD', ...TG_SECRETS]
}, async (event) => {
    const db = admin.firestore();
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
    const hourBkk = Number(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', hour12: false })) % 24;
    const cache = new Map();   // homes a few metres apart share one upstream call
    const check = (lat, lon) => {
        const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
        if (!cache.has(key)) cache.set(key, fetchFloodPoint(lat, lon));
        return cache.get(key);
    };

    // One place: fetch, compare with the stored state, push on a rise to high.
    async function run(docId, lat, lon, where, target) {
        const ref = db.collection('flood_status').doc(docId);
        const prev = (await ref.get()).data() || {};
        let s;
        try {
            s = await check(lat, lon);
        } catch (e) {
            await ref.set({ error: String((e && e.message) || e).slice(0, 200), errorAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
            return 'error';
        }
        const now = Date.now();
        const c0 = s.pop && s.pop.canals && s.pop.canals[0];
        const gauge = pushReading(prev.gauge, now, c0 && c0.km <= 3 ? c0.wl : null);   // hourly readings -> rate of rise over ~3 h
        const w = floodTier(s, prev.gauge, now);
        const update = { risk: s.risk, summary: s, checkedAt: admin.firestore.FieldValue.serverTimestamp(), error: null, gauge, tier: w.tier };
        let rosePushed = false;   // the High message already went out this run: skip the tier LINE below, it would say the same thing
        const rose = s.risk === 'high' && prev.risk !== 'high' && prev.lastAlertDay !== today;
        if (FLOOD_LINE_PUSH && rose && target && target.to) {
            const [r] = await pushLineFlex('floodAlert', [target],
                () => ({ type: 'text', text: floodAlertText(where, s, lat, lon) }), `doc=${docId}`);
            if (r && r.ok) { update.lastAlertDay = today; rosePushed = true; }
        }
        // Tiered early warning: the training site only. Fires when the tier goes UP, once per tier per day (a dip and re-climb
        // the same day stays quiet). Email from tier 1; LINE to the admin group from tier 3 (300 messages / month quota).
        if (docId === '_site') {
            const base = prev.tierDay === today ? (prev.tierSent || 0) : 0;
            if (w.tier > base) {
                let sent = false;
                try {
                    const river = await readRiverDischarge(db);
                    if (riverGateOpen(river)) {
                        const m = floodEarlyMail(w, s, lat, lon, river, await fetchFloodWeather(lat, lon));
                        await sendFloodMail(m.subject, m.text);
                        sent = true;
                        if (FLOOD_LINE_PUSH && w.tier >= 3 && !rosePushed && target && target.to) {
                            await pushLineFlex('floodTier', [target], () => ({ type: 'text', text: m.subject + '\n' + floodAlertText(where, s, lat, lon) }), `tier=${w.tier}`);
                        }
                    } else {
                        // tierSent stays as-is, so the mail still fires later the same day the moment the river crosses 70% everywhere.
                        console.log(`[checkFloodAlerts] tier ${w.tier} mail held: Chao Phraya under ${FLOOD_RIVER_GATE_PCT}% of capacity at some station`);
                    }
                } catch (e) {
                    console.warn('[checkFloodAlerts] tier alert failed:', e && e.message);   // retried next hour
                }
                if (sent) { update.tierSent = w.tier; update.tierDay = today; }
            }
            // Calibration log (admin SDK only, no client rule): one doc a day, one field an hour, so the real lead time can be checked after a flood.
            const hh = String(hourBkk).padStart(2, '0');
            await db.collection('flood_gauge_log').doc(today).set({ ['h' + hh]: {
                tier: w.tier, wl: w.c ? w.c.wl : null, warn: w.c ? w.c.warn : null, rate: w.rate, etaH: w.etaH,
                road: s.road && s.road.nearest ? { depthCm: s.road.nearest.depthCm == null ? null : s.road.nearest.depthCm, m: s.road.nearest.m } : null, risk: s.risk
            } }, { merge: true }).catch(e => console.warn('[checkFloodAlerts] gauge log failed:', e && e.message));
        }
        await ref.set(update, { merge: true });
        return s.risk;
    }

    const counts = { high: 0, moderate: 0, low: 0, info: 0, error: 0 };
    const groupId = process.env.ADMIN_LINE_GROUP_ID;
    const siteRisk = await run('_site', FLOOD_SITE.lat, FLOOD_SITE.lon, 'ที่ฝึกงาน',
        groupId ? { to: groupId, label: 'group' } : null);

    const snap = await db.collection('users').where('floodWatch.optIn', '==', true).get();
    for (const doc of snap.docs) {
        const home = (doc.data().floodWatch || {}).home || {};
        const lat = Number(home.lat), lon = Number(home.lon);
        if (!validFloodCoord(lat, lon)) continue;
        // users/{id} is keyed by the Noti OA's LINE userId, so it is the push target.
        const risk = await run(doc.id, lat, lon, 'ใกล้บ้าน',
            doc.id.startsWith('U') ? { to: doc.id, label: 'intern' } : null);
        counts[risk] = (counts[risk] || 0) + 1;
    }
    console.log(`[checkFloodAlerts] site=${siteRisk} homes=${JSON.stringify(counts)} upstreamCalls=${cache.size}`);
});

// ============================================================
// Quiz feedback triage — label every quiz_feedback comment so the
// few that need fixing (an app bug, a wrong/duplicated question) do not
// sit unseen among the praise.
// ------------------------------------------------------------
// Pattern from BKK FloodWatch (github.com/bejranonda/flood2026, ai.py, MIT):
//   - keyword rules first: instant, no AI, and they only ever ADD urgency;
//   - the AI refines the category; it may add urgency, never remove it;
//   - off the request path (hourly), stops at the first AI failure and
//     retries next run (the cursor only moves past labelled docs).
// Writes quiz_feedback/{id}.triage = { category, urgent, by, at, issueId? }; urgent
// reports are then grouped into feedback_issues (see groupUrgentFeedback), which the
// admin resolves once per issue ("fixed in V…") instead of ✓ per comment.
// Cursor: _meta/feedback_triage.lastTs (timestamp of the last labelled doc).
// ============================================================
const FB_CATEGORIES = ['bug', 'content', 'difficulty', 'request', 'praise', 'noise'];
const FB_URGENT = ['bug', 'content'];
const FB_MODEL = 'gpt-6-luna';
const FB_RULES = [
    ['bug', /กด\s*(next|ถัดไป|ต่อ|ส่ง)\s*ไม่ได้|ค้างอยู่|เด้งออก|บั๊?[คก]|\bbug\b|\berror\b|รีเฟรช|refresh|โหลดไม่|ไม่ยอม(โหลด|ขึ้น)|\bcrash/i],
    ['content', /(เฉลย|คำตอบ|โจทย์)[^\n]{0,12}(ผิด|ไม่ถูก|ซ้ำ)|ข้อ(สอบ)?\S{0,12}(ซ้ำ|ใกล้เคียงกัน)|พิมพ์ผิด|\btypo\b|wrong answer|ไม่มีข้อ(ที่)?ถูก/i]
];
const FB_PROMPT = `Classify ONE learner comment left after a quiz in a pharmacy internship app. The comment may be in Thai or English.
Categories:
- bug: the app or website misbehaves (buttons, timer, loading, display, saving).
- content: a question, answer key, choice or explanation is wrong, unclear, duplicated or has a typo.
- difficulty: the quiz is too hard, too easy or too long, or its language is hard to understand.
- request: asks for other topics, formats, languages or features.
- praise: a positive or neutral reflection on the quiz or on what was learned.
- noise: no real content (emoji only, one filler word).
If several apply, pick the one an admin must act on first: bug > content > difficulty > request > praise.
urgent = true only when an admin must fix something (bug or content).
Reply with JSON only: {"category": "<one of the six>", "urgent": true|false}`;

function triageFeedbackRules(comment) {
    const t = String(comment || '').trim();
    if (!/[\p{L}\p{N}]/u.test(t)) return { category: 'noise', urgent: false };
    for (const [category, re] of FB_RULES) if (re.test(t)) return { category, urgent: true };
    return null;   // undecided: the AI labels it
}

function parseTriageLabel(text) {
    const m = String(text || '').match(/\{[\s\S]*\}/);
    if (!m) return null;
    let d;
    try { d = JSON.parse(m[0]); } catch (_) { return null; }
    if (!FB_CATEGORIES.includes(d.category) || typeof d.urgent !== 'boolean') return null;
    return { category: d.category, urgent: d.urgent };
}

// Returns a label, or throws when the AI is unavailable (the caller stops the run).
async function triageOneFeedback(f) {
    const rules = triageFeedbackRules(f.comment);
    if (rules && rules.category === 'noise') return { ...rules, by: 'rules' };
    const prompt = `${FB_PROMPT}\n\nRating given: ${typeof f.rating === 'number' ? f.rating + '/10' : 'none'}\nComment:\n"""${String(f.comment).slice(0, 1500)}"""`;
    const result = await runModernAI({ model: FB_MODEL, prompt, isJson: true, generationOptions: { maxOutputTokens: 1024 } }, postWithRetry, process.env);
    if (result.error) throw new Error(result.error);
    recordAiUsage('openai', result.model || FB_MODEL, result.tokens, true, 'feedback_triage', result.usage || {});
    const ai = parseTriageLabel(result.text);
    if (!ai) return rules ? { ...rules, by: 'rules' } : { category: 'praise', urgent: false, by: 'unparsed' };
    // The AI may add urgency, never remove it: a rules hit keeps its category.
    if (rules && !FB_URGENT.includes(ai.category)) return { ...rules, by: 'rules+' + FB_MODEL };
    return { category: ai.category, urgent: ai.urgent || FB_URGENT.includes(ai.category), by: FB_MODEL };
}

exports.triageQuizFeedback = onSchedule({
    schedule: 'every 60 minutes',
    timeZone: 'Asia/Bangkok',
    region: 'us-central1',
    timeoutSeconds: 300,
    memory: '256MiB',
    secrets: ['OPENAI_API_KEY']
}, async (event) => {
    const db = admin.firestore();
    const cursorRef = db.collection('_meta').doc('feedback_triage');
    const lastTs = ((await cursorRef.get()).data() || {}).lastTs || null;
    let q = db.collection('quiz_feedback').orderBy('timestamp', 'asc');
    if (lastTs) q = q.where('timestamp', '>', lastTs);
    const snap = await q.limit(40).get();

    const counts = {};
    let cursor = null, stopped = null;
    for (const doc of snap.docs) {
        const f = doc.data();
        if (!f.triage && String(f.comment || '').trim()) {
            let label;
            try {
                label = await triageOneFeedback(f);
            } catch (e) {
                stopped = String((e && e.message) || e).slice(0, 200);
                break;   // AI unavailable: keep the cursor here and retry next run
            }
            await doc.ref.update({ triage: { ...label, at: admin.firestore.FieldValue.serverTimestamp() } });
            counts[label.category] = (counts[label.category] || 0) + 1;
        }
        if (f.timestamp) cursor = f.timestamp;
    }
    if (cursor) await cursorRef.set({ lastTs: cursor, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    const grouped = stopped ? { skipped: 'ai-down' } : await groupUrgentFeedback(db);
    console.log(`[triageQuizFeedback] scanned=${snap.size} labelled=${JSON.stringify(counts)} issues=${JSON.stringify(grouped)}${stopped ? ` stopped: ${stopped}` : ''}`);
});

// ---- Issues: urgent reports grouped by underlying problem (admin V102.48) ----
// feedback_issues/{id} = { category, title, keywords[], reportIds[], quizIds[], count,
//   firstReportAt, lastReportAt, status: open|resolved|dismissed, resolvedVersion,
//   resolvedVersionAt, resolvedOn, resolvedBy }. Server writes the grouping; the admin
//   only sets status/resolved*. "Back again" is not stored: an issue resolved at
//   resolvedVersionAt with a report after it is shown as reopened (admin.html).
const FB_GROUP_PROMPT = `You group learner reports from a pharmacy internship quiz app into ISSUES. An issue is one underlying problem an admin fixes once.
- bug: same symptom = same issue, even when worded differently or seen on different quizzes (e.g. "the Next button does nothing" and "I must wait for the timer before Next works" are one issue).
- content: only the same problem in the same quiz is one issue.
Reply with JSON only: {"issue": "<an existing issue id, or new>", "title": "<for a new issue: a short Thai title of the problem, max 60 characters>", "keywords": ["<3-6 lowercase English words a developer's commit message fixing it would contain>"]}`;

async function groupUrgentFeedback(db) {
    const issuesSnap = await db.collection('feedback_issues').get();
    const issues = issuesSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const pending = (await db.collection('quiz_feedback').where('triage.urgent', '==', true).get()).docs
        .filter(d => !(d.data().triage || {}).issueId && d.data().timestamp)
        .sort((a, b) => a.data().timestamp.toMillis() - b.data().timestamp.toMillis())
        .slice(0, 30);
    const out = { joined: 0, created: 0 };
    for (const doc of pending) {
        const f = doc.data(), cat = f.triage.category;
        const cands = issues.filter(i => i.category === cat).map(i => ({ id: i.id, title: i.title, quizIds: i.quizIds, sample: i.sample }));
        const prompt = `${FB_GROUP_PROMPT}\n\nExisting ${cat} issues: ${cands.length ? JSON.stringify(cands) : 'none'}\n\nNew ${cat} report — quiz ${f.quizId}:\n"""${String(f.comment).slice(0, 800)}"""`;
        let result;
        try {
            result = await runModernAI({ model: FB_MODEL, prompt, isJson: true, generationOptions: { maxOutputTokens: 1024 } }, postWithRetry, process.env);
        } catch (e) { out.stopped = String(e.message || e).slice(0, 120); break; }
        if (result.error) { out.stopped = String(result.error).slice(0, 120); break; }
        recordAiUsage('openai', result.model || FB_MODEL, result.tokens, true, 'feedback_issue_group', result.usage || {});
        let g = {};
        try { g = JSON.parse((String(result.text).match(/\{[\s\S]*\}/) || ['{}'])[0]); } catch (_) { }
        const ts = f.timestamp;
        const hit = issues.find(i => i.id === g.issue && i.category === cat);
        if (hit) {
            await db.collection('feedback_issues').doc(hit.id).update({
                reportIds: admin.firestore.FieldValue.arrayUnion(doc.id),
                quizIds: admin.firestore.FieldValue.arrayUnion(f.quizId || '?'),
                count: admin.firestore.FieldValue.increment(1),
                firstReportAt: hit.firstReportAt && hit.firstReportAt.toMillis() < ts.toMillis() ? hit.firstReportAt : ts,
                lastReportAt: hit.lastReportAt && hit.lastReportAt.toMillis() > ts.toMillis() ? hit.lastReportAt : ts,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
            if (!hit.lastReportAt || hit.lastReportAt.toMillis() < ts.toMillis()) hit.lastReportAt = ts;
            if (!hit.firstReportAt || hit.firstReportAt.toMillis() > ts.toMillis()) hit.firstReportAt = ts;
            hit.quizIds = [...new Set([...(hit.quizIds || []), f.quizId || '?'])];
            await doc.ref.update({ 'triage.issueId': hit.id });
            out.joined++;
        } else {
            const ref = db.collection('feedback_issues').doc();
            const issue = {
                category: cat,
                title: String(g.title || f.comment || '').replace(/\s+/g, ' ').slice(0, 60),
                keywords: (Array.isArray(g.keywords) ? g.keywords : []).map(k => String(k).toLowerCase().slice(0, 30)).slice(0, 6),
                sample: String(f.comment || '').replace(/\s+/g, ' ').slice(0, 160),
                reportIds: [doc.id], quizIds: [f.quizId || '?'], count: 1,
                firstReportAt: ts, lastReportAt: ts, status: 'open',
                createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp()
            };
            await ref.set(issue);
            await doc.ref.update({ 'triage.issueId': ref.id });
            issues.push({ id: ref.id, ...issue });
            out.created++;
        }
    }
    return out;
}

// Jev reads a saved quiz for the admin (jev-quiz-check.js): same kill switch, same client-closed cache collection, nothing written to the quiz.
// V102.638 (owner pick: AI Review + Jev in the Drug Codex verify gate): Jev's two yes/no checks on the drug form as it is on screen —
// is each tab about THIS drug, and does the Thai Education text say what the English says. Admin-only, suggest-only, nothing written to the drug;
// answers cached in quiz_dup_scores (same keyed cache as the quiz check). Thresholds not calibrated on drug text yet (the reply says so).
exports.jevCheckDrug = onCall({ secrets: ["OPENROUTER_API_KEY", "JEV_AI_API_KEY"], timeoutSeconds: 120, memory: "256MiB" }, async (request) => {
    requireAdminCallable(request);
    const db = admin.firestore();
    const cfg = await db.collection("quiz_dup_scores").doc("_config").get();
    if (cfg.exists && cfg.data().enabled === false) return { enabled: false };
    const provider = jev.providerOf(cfg.exists ? cfg.data().provider : null);
    const apiKey = jevApiKey(provider);
    if (!apiKey) throw new HttpsError("failed-precondition", "No API key configured for provider " + provider);
    const data = request.data || {};
    if (!String(data.name || "").trim()) throw new HttpsError("invalid-argument", "name required");
    const out = await require("./jev-drug-check").checkDrug(data, {
        apiKey, provider, fetch: (url, opts) => fetch(url, opts),
        readCache: async (keys) => {
            const m = {};
            for (let i = 0; i < keys.length; i += 30) {
                const snaps = await db.getAll(...keys.slice(i, i + 30).map(k => db.collection("quiz_dup_scores").doc(k)));
                snaps.forEach(sn => { if (sn.exists && typeof sn.data().score === "number") m[sn.id] = sn.data().score; });
            }
            return m;
        },
        writeCache: async (entries) => {
            const batch = db.batch();
            entries.forEach(e => batch.set(db.collection("quiz_dup_scores").doc(e.key), { score: e.score, at: admin.firestore.FieldValue.serverTimestamp() }));
            await batch.commit();
        },
    });
    if (out.calls) recordAiUsage(provider, jev.JEV_MODEL, out.inputTokens, true, "jev_drug_check", { inputTokens: out.inputTokens, outputTokens: 0 });
    return { enabled: true, ...out };
});

exports.jevCheckQuiz = onCall({ secrets: ["OPENROUTER_API_KEY", "JEV_AI_API_KEY"], timeoutSeconds: 120, memory: "256MiB" }, async (request) => {
    requireAdminCallable(request);
    const db = admin.firestore();
    const cfg = await db.collection("quiz_dup_scores").doc("_config").get();
    if (cfg.exists && cfg.data().enabled === false) return { enabled: false };
    const provider = jev.providerOf(cfg.exists ? cfg.data().provider : null);
    const apiKey = jevApiKey(provider);
    if (!apiKey) throw new HttpsError("failed-precondition", "No API key configured for provider " + provider);
    const quizId = String((request.data || {}).quizId || "");
    const onScreen = (request.data || {}).questions;   // the editor's questions, unsaved edits included; the translations still come from the saved quiz
    const shown = Array.isArray(onScreen) ? onScreen.filter(q => q && typeof q === "object").slice(0, 200) : null;
    // V102.619 (owner): a quiz never saved is checked too — its questions on screen, no translations yet (the page says "🌐 after Save")
    if (!quizId && !shown) throw new HttpsError("invalid-argument", "questions required");
    let quiz = { questions: shown };
    if (quizId) {
        const snap = await db.collection("quizzes").doc(quizId).get();
        if (!snap.exists) throw new HttpsError("not-found", "Quiz not found");
        quiz = shown ? { ...snap.data(), questions: shown } : snap.data();
    }
    const out = await require("./jev-quiz-check").checkQuiz(quiz, {
        apiKey, provider, fetch: (url, opts) => fetch(url, opts),
        readCache: async (keys) => {
            const m = {};
            for (let i = 0; i < keys.length; i += 30) {
                const snaps = await db.getAll(...keys.slice(i, i + 30).map(k => db.collection("quiz_dup_scores").doc(k)));
                snaps.forEach(sn => { if (sn.exists && typeof sn.data().score === "number") m[sn.id] = sn.data().score; });
            }
            return m;
        },
        writeCache: async (entries) => {
            const batch = db.batch();
            entries.forEach(e => batch.set(db.collection("quiz_dup_scores").doc(e.key), { score: e.score, at: admin.firestore.FieldValue.serverTimestamp() }));
            await batch.commit();
        },
    });
    // V102.561: the same fact in another quiz. Backups and hidden versions do not count; a failure here leaves the check above intact.
    try {
        const all = await db.collection("quizzes").select("title", "shortTitle", "questions", "isHistoryRevision", "curationBackup").get();
        const others = all.docs.filter(d => d.id !== quizId && !d.data().isHistoryRevision && !d.data().curationBackup).map(d => ({ id: d.id, title: d.data().shortTitle || d.data().title || "Quiz", questions: d.data().questions }));
        const found = await require("./jev-quiz-check").findRepeats(quiz.questions, others, pairs => jev.compareBatch(pairs, {
            apiKey, provider, fetch: (url, opts) => fetch(url, opts),
            readCache: async (keys) => {
                const m = {};
                for (let i = 0; i < keys.length; i += 30) {
                    const snaps = await db.getAll(...keys.slice(i, i + 30).map(k => db.collection("quiz_dup_scores").doc(k)));
                    snaps.forEach(sn => { if (sn.exists && typeof sn.data().sameFact === "number") m[sn.id] = sn.data(); });
                }
                return m;
            },
            writeCache: async (entries) => {
                const batch = db.batch();
                entries.forEach(e => batch.set(db.collection("quiz_dup_scores").doc(e.key), { sameFact: e.sameFact, sameTopic: e.sameTopic, model: e.model, at: admin.firestore.FieldValue.serverTimestamp() }, { merge: true }));
                await batch.commit();
            },
        }));
        out.repeats = found.repeats; out.compared = found.compared;
    } catch (e) { console.warn("[jevCheckQuiz] repeats:", e.message); out.repeatsFailed = true; }
    if (out.calls) recordAiUsage(provider, jev.JEV_MODEL, out.inputTokens, true, "jev_quiz_check", { inputTokens: out.inputTokens, outputTokens: 0 });
    return { enabled: true, ...out };
});

// V102.563: Jev looks for the same content under different terms across a quiz's Read first notes. Quiz content only; admin only, on a button; answers share the Compare cache.
exports.jevPrimerRepeats = onCall({ secrets: ["OPENROUTER_API_KEY", "JEV_AI_API_KEY"], timeoutSeconds: 300, memory: "256MiB" }, async (request) => {
    requireAdminCallable(request);
    const db = admin.firestore();
    const cfg = await db.collection("quiz_dup_scores").doc("_config").get();
    if (cfg.exists && cfg.data().enabled === false) return { enabled: false };
    const provider = jev.providerOf(cfg.exists ? cfg.data().provider : null);
    const apiKey = jevApiKey(provider);
    if (!apiKey) throw new HttpsError("failed-precondition", "No API key configured for provider " + provider);
    const primers = (request.data || {}).primers, pr = require("./jev-primer-repeats");
    if (!Array.isArray(primers) || !primers.length || primers.length > pr.MAX_PRIMERS) throw new HttpsError("invalid-argument", "1-" + pr.MAX_PRIMERS + " notes");
    const out = await pr.findRepeats(primers.map(p => String(p || "").slice(0, 6000)), pairs => jev.compareBatch(pairs, {
        apiKey, provider, fetch: (url, opts) => fetch(url, opts),
        readCache: async (keys) => {
            const m = {};
            for (let i = 0; i < keys.length; i += 30) {
                const snaps = await db.getAll(...keys.slice(i, i + 30).map(k => db.collection("quiz_dup_scores").doc(k)));
                snaps.forEach(sn => { if (sn.exists && typeof sn.data().sameFact === "number") m[sn.id] = sn.data(); });
            }
            return m;
        },
        writeCache: async (entries) => {
            const batch = db.batch();
            entries.forEach(e => batch.set(db.collection("quiz_dup_scores").doc(e.key), { sameFact: e.sameFact, sameTopic: e.sameTopic, model: e.model, at: admin.firestore.FieldValue.serverTimestamp() }, { merge: true }));
            await batch.commit();
        },
    }));
    if (out.calls) recordAiUsage(provider, jev.JEV_MODEL, out.inputTokens, true, "jev_primer_repeats", { inputTokens: out.inputTokens, outputTokens: 0 });
    return { enabled: true, repeats: out.repeats, compared: out.compared, left: out.left, errors: out.errors };
});

// V102.562: Jev suggests the system of waiting cases. Admin only, on a button; the server reads the cases and scrubs each note, so nothing but the scrubbed note leaves. Nothing is cached.
exports.jevSuggestCaseSystems = onCall({ secrets: ["JEV_AI_API_KEY"], timeoutSeconds: 120, memory: "256MiB" }, async (request) => {
    requireAdminCallable(request);
    const db = admin.firestore();
    const cfg = await db.collection("quiz_dup_scores").doc("_config").get();
    if (cfg.exists && cfg.data().enabled === false) return { enabled: false };
    const apiKey = process.env.JEV_AI_API_KEY;
    if (!apiKey) throw new HttpsError("failed-precondition", "No API key configured for Jev");
    const sys = require("./case-system-suggest");
    const data = request.data || {}, ids = [...new Set(Array.isArray(data.caseIds) ? data.caseIds.map(String).filter(Boolean) : [])];
    if (!ids.length || ids.length > sys.MAX_CASES) throw new HttpsError("invalid-argument", "1-" + sys.MAX_CASES + " cases");
    const snaps = await db.getAll(...ids.map(id => db.collection("cases").doc(id)));
    const cases = snaps.filter(s => s.exists && !s.data().isArchived && (s.data().status || "pending") === "pending").map(s => ({ id: s.id, ...s.data() }));
    const out = await sys.suggestSystems(cases, data.systems, { apiKey, fetch: (url, opts) => fetch(url, opts) });
    if (out.inputTokens) recordAiUsage("jev", jev.JEV_MODEL, out.inputTokens, true, "jev_case_system", { inputTokens: out.inputTokens, outputTokens: 0 });
    return { enabled: true, suggestions: out.suggestions, checked: out.checked, skipped: out.skipped, errors: out.errors };
});

// V102.569: Jev marks the words of a merged note that only repeat the other note. Admin only, on a button; the server reads both cases and only scrubbed phrases leave. Nothing is cached.
exports.jevMergeRepeats = onCall({ secrets: ["JEV_AI_API_KEY"], timeoutSeconds: 60, memory: "256MiB" }, async (request) => {
    requireAdminCallable(request);
    const db = admin.firestore();
    const cfg = await db.collection("quiz_dup_scores").doc("_config").get();
    if (cfg.exists && cfg.data().enabled === false) return { enabled: false };
    const apiKey = process.env.JEV_AI_API_KEY;
    if (!apiKey) throw new HttpsError("failed-precondition", "No API key configured for Jev");
    const { baseId, otherId, at } = request.data || {};
    if (!baseId || !otherId || baseId === otherId || !Array.isArray(at)) throw new HttpsError("invalid-argument", "Two cases and the words to check");
    const [baseSnap, otherSnap] = await db.getAll(db.collection("cases").doc(String(baseId)), db.collection("cases").doc(String(otherId)));
    const pending = s => s.exists && !s.data().isArchived && (s.data().status || "pending") === "pending";
    if (!pending(baseSnap) || !pending(otherSnap) || baseSnap.data().userId !== otherSnap.data().userId) throw new HttpsError("failed-precondition", "Both cases must be waiting and from one intern");
    const out = await require("./case-merge-repeats").matchRepeats(baseSnap.data(), otherSnap.data(), at, { apiKey, fetch: (url, opts) => fetch(url, opts) });
    if (out.inputTokens) recordAiUsage("jev", jev.JEV_MODEL, out.inputTokens, true, "jev_merge_repeats", { inputTokens: out.inputTokens, outputTokens: 0 });
    return { enabled: true, ranges: out.ranges };
});

// ---- Jev: "same fact?" verdicts for the Compare modal (Phase 0 + use #1 of the Jev plan) ----
// Admin-only, suggest-only (the page shows a chip next to the n-gram %, nothing is written because of it).
// Answers are cached by content hash in quiz_dup_scores (client-closed: no rule = no access), so re-opening a
// comparison costs nothing. Config doc quiz_dup_scores/_config: { enabled: false } = kill switch; { provider: 'typesafe' } = go straight
// to TypeSafe instead — that needs a JEV_API_KEY secret added to this function's list and a redeploy. Default (V102.449): Jev AI's own API
// (JEV_AI_API_KEY); { provider: 'openrouter' } is the way back, no deploy.
const jev = require("./jev");
function jevApiKey(provider) { return provider === "typesafe" ? process.env.JEV_API_KEY : provider === "jev" ? process.env.JEV_AI_API_KEY : process.env.OPENROUTER_API_KEY; }
exports.jevCompare = onCall({ secrets: ["OPENROUTER_API_KEY", "JEV_AI_API_KEY"], timeoutSeconds: 120, memory: "256MiB" }, async (request) => {
    requireAdminCallable(request);
    const db = admin.firestore();
    const cfg = await db.collection("quiz_dup_scores").doc("_config").get();
    if (cfg.exists && cfg.data().enabled === false) return { enabled: false, results: [] };
    const provider = jev.providerOf(cfg.exists ? cfg.data().provider : null);
    const apiKey = jevApiKey(provider);
    if (!apiKey) throw new HttpsError("failed-precondition", "No API key configured for provider " + provider);
    const pairs = request.data && request.data.pairs;
    if (!Array.isArray(pairs) || !pairs.length || pairs.length > jev.MAX_PAIRS) throw new HttpsError("invalid-argument", "1-" + jev.MAX_PAIRS + " pairs");
    const out = await jev.compareBatch(pairs, {
        apiKey, provider,
        fetch: (url, opts) => fetch(url, opts),
        readCache: async (keys) => {
            const m = {};
            for (let i = 0; i < keys.length; i += 30) {
                const snaps = await db.getAll(...keys.slice(i, i + 30).map(k => db.collection("quiz_dup_scores").doc(k)));
                snaps.forEach(sn => { if (sn.exists && typeof sn.data().sameFact === "number") m[sn.id] = sn.data(); });
            }
            return m;
        },
        writeCache: async (entries) => {
            const batch = db.batch();
            entries.forEach(e => batch.set(db.collection("quiz_dup_scores").doc(e.key), { sameFact: e.sameFact, sameTopic: e.sameTopic, model: e.model, at: admin.firestore.FieldValue.serverTimestamp() }));
            await batch.commit();
        },
    });
    if (out.calls) recordAiUsage(provider, jev.JEV_MODEL, out.inputTokens, true, "jev_dup", { inputTokens: out.inputTokens, outputTokens: 0 });
    return { enabled: true, results: out.results };
});
