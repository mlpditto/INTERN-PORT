// 🔔 Intern notifications on Telegram (owner 2026-12-04, docs/features/telegram-notify.md). A NEW bot (@MLPint_bot), not the
// admin-alerts bot (telegram.js) and not the Werewolf bot. An intern opts in from the app; from then on their personal
// notifications (review reply, admin edit, quiz reminder, quiz deadline) go to Telegram INSTEAD of LINE, and to LINE again when
// the Telegram send fails. Unlinked interns: LINE exactly as before.
//
//   tgLinkCode (callable)  → a one-time code, 10 min, in tg_link_codes/{code} (server only)
//   the app opens          https://t.me/<bot>?start=<code>
//   tgNotifyBot (webhook)  /start <code> → tg_links/{lineUserId} = { chatId, linkedAtMs, userId } (server only)
//                          + users/{userId}.tgLinked = true (the app's ✓; the rules keep it server-written)
//                          /stop → unlink · a send that Telegram refuses with 403 (bot blocked) → unlink
//   tgUnlink (callable)    the app's Unlink button
//   notifyIntern()         the one sender the 4 notifications use
//
// Never stores a Telegram username or phone: only the numeric chat id. Telegram text is a headline + the app link and goes
// through scrub() — no HN, ID card or phone number; callers leave out patient text and scores (same rule as telegram.js).
// No dependencies: Firestore, the clock and the HTTP post come in `d`, so scripts/tg-notify-check.cjs runs this offline.
'use strict';

const APP_URL = 'https://liff.line.me/2008959998-yjcNpaGt';
const CODE_TTL_MS = 10 * 60 * 1000;
const CODE_LEN = 10;
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0/O, 1/I: the code is never typed, but it shows in the t.me link
const CODE_RE = /^[A-Z2-9]{10}$/;
const TG_NOTIFY_SECRETS = ['TELEGRAM_NOTIFY_TOKEN'];                       // senders
const TG_HOOK_SECRETS = ['TELEGRAM_NOTIFY_TOKEN', 'TELEGRAM_NOTIFY_HOOK_SECRET'];   // the webhook

const T = {
    linked:   { en: 'Linked ✓ Your INTERN-PORT notifications now come here instead of LINE. Send /stop to switch back.',
                th: 'เชื่อมแล้ว ✓ การแจ้งเตือนของ INTERN-PORT จะมาที่นี่แทน LINE · พิมพ์ /stop เพื่อกลับไปใช้ LINE',
                kr: '연결됨 ✓ INTERN-PORT 알림이 이제 LINE 대신 여기로 옵니다. LINE으로 돌아가려면 /stop 을 보내세요.' },
    badCode:  { en: 'This code cannot be used (wrong, expired or already used). Open the app ▸ Info ▸ ⚙ ▸ Telegram alerts and tap Link again.',
                th: 'ใช้รหัสนี้ไม่ได้ (ผิด หมดอายุ หรือใช้ไปแล้ว) · เปิดแอป ▸ Info ▸ ⚙ ▸ Telegram แล้วกด Link ใหม่',
                kr: '이 코드는 사용할 수 없습니다 (잘못됨, 만료됨 또는 이미 사용됨). 앱 ▸ Info ▸ ⚙ ▸ Telegram 에서 Link 를 다시 누르세요.' },
    stopped:  { en: 'Unlinked. Your notifications go to LINE again.',
                th: 'ยกเลิกการเชื่อมแล้ว · การแจ้งเตือนจะกลับไปที่ LINE',
                kr: '연결이 해제되었습니다. 알림은 다시 LINE으로 갑니다.' },
    help:     { en: 'This bot sends your INTERN-PORT notifications. To link: open the app ▸ Info ▸ ⚙ ▸ Telegram alerts ▸ Link.',
                th: 'บอทนี้ส่งการแจ้งเตือนของ INTERN-PORT · เชื่อมได้ที่แอป ▸ Info ▸ ⚙ ▸ Telegram ▸ Link',
                kr: '이 봇은 INTERN-PORT 알림을 보냅니다. 연결: 앱 ▸ Info ▸ ⚙ ▸ Telegram ▸ Link.' }
};
const LANGS = ['en', 'th', 'kr'];
const tr = (key, lang) => (T[key] && (T[key][lang] || T[key].en)) || '';
const langOf = (v) => (LANGS.includes(v) ? v : 'en');
// Telegram's own language_code, used only when we do not know who is writing (a bad code): th → th, ko → kr, else en
const tgLang = (code) => (/^th/i.test(code || '') ? 'th' : /^ko/i.test(code || '') ? 'kr' : 'en');

// HN / Thai ID / phone / any long number → ***. The callers already leave patient text and scores out; this is the net under it.
function scrub(text) {
    return String(text || '')
        .replace(/\bHN\s*[:.#-]?\s*\d[\d\/-]*/gi, 'HN ***')
        .replace(/\b\d{1}[- ]?\d{4}[- ]?\d{5}[- ]?\d{2}[- ]?\d{1}\b/g, '***')     // 13-digit ID, with or without dashes
        .replace(/\b0\d{1,2}[- ]?\d{3}[- ]?\d{3,4}\b/g, '***')                     // 0x-xxx-xxxx, 08x-xxx-xxxx
        .replace(/\d{6,}/g, '***');
}
function tgText(text, url) {
    const body = scrub(text).replace(/\n{3,}/g, '\n\n').trim().slice(0, 3500);
    return body ? body + '\n' + (url || APP_URL) : '';
}

function newCode(rand) {
    const bytes = rand ? rand(CODE_LEN) : require('crypto').randomBytes(CODE_LEN);
    let s = '';
    for (let i = 0; i < CODE_LEN; i++) s += CODE_ABC[bytes[i] % CODE_ABC.length];
    return s;
}

// one Bot API call; never throws, never logs the token (it is in the URL)
async function tgCall(method, body, d) {
    const token = d.token;
    if (!token) return { ok: false, status: null, code: 'not-set' };
    try {
        const post = d.post || require('axios').post;
        const r = await post(`https://api.telegram.org/bot${token}/${method}`, body, { timeout: 8000 });
        return { ok: true, data: r && r.data };
    } catch (e) {
        const status = e && e.response ? e.response.status : null;
        const desc = String((e && e.response && e.response.data && e.response.data.description) || (status ? 'http error' : 'network')).slice(0, 200);
        return { ok: false, status, desc, code: status || 'network' };
    }
}
const sendTo = (chatId, text, d) => tgCall('sendMessage', { chat_id: chatId, text, disable_web_page_preview: true }, d);

// the caller's ids: users/{effectiveUserId} carries the flag; notifications may address either id (rawLiffUserId for the
// review reply and admin edit, the users doc id for the reminder and the deadline), so the link is stored under both.
async function callerIds(request, d) {
    const { db, HttpsError } = d;
    if (!request.auth) throw new HttpsError('unauthenticated', 'Login required');
    const snap = await db.collection('user_auth_links').doc(request.auth.uid).get();
    const L = snap.exists ? require('./trusted-link').trustedLink(snap.data(), request) : {};   // 🔐 stage A: verified or Google links only
    const userId = typeof L.effectiveUserId === 'string' && L.effectiveUserId ? L.effectiveUserId : (L.rawLiffUserId || '');
    if (!userId) throw new HttpsError('permission-denied', 'Open the app from LINE first');
    const ids = [userId];
    if (typeof L.rawLiffUserId === 'string' && L.rawLiffUserId && L.rawLiffUserId !== userId) ids.push(L.rawLiffUserId);
    return { userId, ids };
}

// callable tgLinkCode → { code, expiresAtMs }
async function issueCode(request, d) {
    const { db, HttpsError, now } = d;
    const { userId, ids } = await callerIds(request, d);
    const user = await db.collection('users').doc(userId).get();
    if (!user.exists) throw new HttpsError('failed-precondition', 'No account yet', { code: 'no-account' });
    const code = newCode(d.rand);
    await db.collection('tg_link_codes').doc(code).set({ userId, ids, authUid: request.auth.uid, createdAtMs: now, expiresAtMs: now + CODE_TTL_MS, used: false });
    return { code, expiresAtMs: now + CODE_TTL_MS };
}

async function setFlag(db, userId, on, now) {
    try { await db.collection('users').doc(userId).update(on ? { tgLinked: true, tgLinkedAtMs: now } : { tgLinked: false }); }
    catch (e) { console.warn('[tgNotify] users flag', on, e && e.message); }   // the users doc is gone — nothing to flag
}

// every link of one chat → gone, and the owner's ✓ off. Returns how many links went.
async function unlinkChat(chatId, d) {
    const { db, now } = d;
    const snap = await db.collection('tg_links').where('chatId', '==', String(chatId)).get();
    const owners = new Set();
    for (const doc of snap.docs) { owners.add((doc.data() || {}).userId || doc.id); await db.collection('tg_links').doc(doc.id).delete(); }
    for (const u of owners) await setFlag(db, u, false, now);
    return snap.docs.length;
}

// callable tgUnlink → { ok, removed }
async function unlinkUser(request, d) {
    const { db, now } = d;
    const { userId, ids } = await callerIds(request, d);
    let chatId = null, removed = 0;
    for (const id of ids) {
        const ref = db.collection('tg_links').doc(id), s = await ref.get();
        if (s.exists) { chatId = chatId || (s.data() || {}).chatId; await ref.delete(); removed++; }
    }
    await setFlag(db, userId, false, now);
    if (chatId) {
        const u = await db.collection('users').doc(userId).get();
        await sendTo(chatId, tr('stopped', langOf(u.exists ? (u.data() || {}).preferredLanguage : '')), d);
    }
    return { ok: true, removed };
}

// webhook body → what was done ({ action }); replies through the Bot API
async function handleUpdate(update, d) {
    const { db, now } = d;
    const msg = update && (update.message || update.edited_message);
    if (!msg || !msg.chat || msg.chat.type !== 'private' || typeof msg.text !== 'string') return { action: 'ignored' };
    const chatId = String(msg.chat.id);
    const text = msg.text.trim();
    const fromLang = tgLang(msg.from && msg.from.language_code);

    const start = /^\/start(?:@\w+)?(?:\s+(\S+))?$/i.exec(text);
    if (start) {
        const code = String(start[1] || '').trim().toUpperCase();
        if (!code) { await sendTo(chatId, tr('help', fromLang), d); return { action: 'help' }; }
        let claim = null;
        if (CODE_RE.test(code)) {
            const ref = db.collection('tg_link_codes').doc(code);
            claim = await db.runTransaction(async (tx) => {
                const s = await tx.get(ref);
                const c = s.exists ? s.data() || {} : null;
                if (!c || c.used === true || !(c.expiresAtMs > now) || !c.userId) return null;
                tx.update(ref, { used: true, usedAtMs: now });
                return c;
            });
        }
        if (!claim) { await sendTo(chatId, tr('badCode', fromLang), d); return { action: 'bad-code' }; }
        // one chat ↔ one intern: whatever this chat was linked to before goes first
        await unlinkChat(chatId, d);
        const ids = Array.isArray(claim.ids) && claim.ids.length ? claim.ids : [claim.userId];
        for (const id of ids) {
            const old = await db.collection('tg_links').doc(id).get();   // this intern's previous chat, if any, is replaced
            await db.collection('tg_links').doc(id).set({ chatId, userId: claim.userId, linkedAtMs: now });
            if (old.exists && (old.data() || {}).chatId !== chatId) console.log('[tgNotifyBot] relinked to a new chat');
        }
        await setFlag(db, claim.userId, true, now);
        const u = await db.collection('users').doc(claim.userId).get();
        await sendTo(chatId, tr('linked', langOf(u.exists ? (u.data() || {}).preferredLanguage : fromLang)), d);
        return { action: 'linked', userId: claim.userId };
    }
    if (/^\/stop(?:@\w+)?$/i.test(text)) {
        const n = await unlinkChat(chatId, d);
        await sendTo(chatId, tr('stopped', fromLang), d);
        return { action: 'stopped', removed: n };
    }
    await sendTo(chatId, tr('help', fromLang), d);
    return { action: 'help' };
}

// The one sender for the intern notifications.
//   opts.text = the headline in the intern's language (no patient text, no score) · opts.url = where the app opens
//   opts.line = async () => <the LINE push exactly as before, its own result>, or null when LINE may not be used now
//   opts.lineOptOut = true (or an async () => boolean, asked only when needed): the intern ticked "Opt out of LINE notifications".
//     Owner 2026-12-04 (V101.461): that box blocks LINE only — a linked intern still gets Telegram, and when Telegram fails
//     there is NO LINE fallback (logged only). It never changes the unlinked path: there the caller decides, as before.
// → { channel: 'telegram', ok: true } | { channel: 'line', result, fallback? } | { channel: 'none', lineOptOut? }
async function notifyIntern(lineUserId, opts, d) {
    const o = opts || {}, tag = o.tag || 'notifyIntern';
    const viaLine = async (extra) => (o.line ? Object.assign({ channel: 'line', result: await o.line() }, extra || {}) : Object.assign({ channel: 'none' }, extra || {}));
    let link = null;
    if (lineUserId && d.token) {
        try {
            const s = await d.db.collection('tg_links').doc(String(lineUserId)).get();
            link = s.exists ? s.data() || null : null;
        } catch (e) { console.warn(`[${tag}] tg_links read failed:`, e && e.message); }
    }
    if (!link || !link.chatId) return viaLine();
    const text = tgText(o.text, o.url);
    if (!text) return viaLine({ tgCode: 'empty' });
    const r = await sendTo(link.chatId, text, d);
    if (r.ok) { console.log(`[${tag}] TG_SENT  lineUserId=${lineUserId}`); return { channel: 'telegram', ok: true }; }
    let optOut = false;
    try { optOut = typeof o.lineOptOut === 'function' ? !!(await o.lineOptOut()) : o.lineOptOut === true; }
    catch (e) { console.warn(`[${tag}] opt-out lookup failed:`, e && e.message); }
    console.error(`[${tag}] TG_FAILED  status=${r.status || 'no-response'}  lineUserId=${lineUserId}  ${JSON.stringify(r.desc || r.code)} → ${optOut ? 'no LINE (opted out of LINE)' : 'LINE'}`);
    if (r.status === 403 || (r.status === 400 && /chat not found/i.test(r.desc || ''))) {
        try { await unlinkChat(link.chatId, d); console.log(`[${tag}] TG_UNLINKED (bot blocked)  lineUserId=${lineUserId}`); }
        catch (e) { console.warn(`[${tag}] unlink after 403 failed:`, e && e.message); }
    }
    if (optOut) return { channel: 'none', lineOptOut: true, tgCode: r.code };
    return viaLine({ fallback: true, tgCode: r.code });
}

// true when this id would get Telegram now (bot token set + a link) — lets a caller skip its LINE opt-out stop for linked interns
async function isLinked(lineUserId, d) {
    if (!lineUserId || !d.token) return false;
    try { const s = await d.db.collection('tg_links').doc(String(lineUserId)).get(); return !!(s.exists && (s.data() || {}).chatId); }
    catch (e) { console.warn('[tgNotify] tg_links read failed:', e && e.message); return false; }
}
// every linked id (for the hourly deadline run: one read instead of one per intern)
async function linkedIds(d) {
    if (!d.token) return new Set();
    try { const s = await d.db.collection('tg_links').get(); return new Set(s.docs.filter(x => (x.data() || {}).chatId).map(x => x.id)); }
    catch (e) { console.warn('[tgNotify] tg_links list failed:', e && e.message); return new Set(); }
}

module.exports = {
    APP_URL, CODE_TTL_MS, CODE_RE, TG_NOTIFY_SECRETS, TG_HOOK_SECRETS, T,
    scrub, tgText, newCode, issueCode, unlinkUser, unlinkChat, handleUpdate, notifyIntern, isLinked, linkedIds
};
