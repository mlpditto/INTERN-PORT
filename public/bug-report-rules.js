/* 🐞 Report a bug — the shared rules (V101.563, docs/features/bug-report.md). The SAME file is functions/bug-report-rules.js
   (bug-report-check.cjs compares them): the page scrubs before sending, the server scrubs again, validates and builds the Issue.
   The repo is public: nothing here may put a name, an id, an email, a phone number or a token into the Issue. */
(function (root, make) {
    'use strict';
    var M = make();
    if (typeof module === 'object' && module.exports) module.exports = M;
    else root.BugRules = M;
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var UA = /^(?:(?:LINE \d{1,3}(?:\.\d{1,3})?|(?:Edge|Chrome|Firefox|Safari) \d{1,4})(?: · (?:(?:iOS|iPadOS|Android) \d{1,3}|Windows|macOS|Linux))?|(?:(?:iOS|iPadOS|Android) \d{1,3}|Windows|macOS|Linux)|Browser)$/;
    var MIN = 10, MAX = 1000, PER_DAY = 3, DUP_HOURS = 24, DUP_SIM = 0.6, ERR_LINES = 5, ERR_LEN = 200;
    // hub pages + the games (GameLock keys); anything else is 'other'
    var PAGES = ['hub', 'settings', 'history', 'profile', 'schedule', 'journal', 'case', 'quiz', 'article', 'checkin', 'shop', 'codex', 'games', 'other'];
    var GAMES = ['count', 'sn', 'bw', 'snap', 'r13', 'karaoke', 'cereal', 'spot', 'party', 'wolf', 'mm', 'signal', 'sb', 'mosaic', 'liar', 'tide', 'fume', 'grid', 'house', 'esc'];

    /** a page id the server accepts: 'hub' … or 'game:<key>'; else 'other' */
    function page(p) {
        p = String(p || '').trim().toLowerCase();
        var m = /^game:([a-z0-9]{1,12})$/.exec(p);
        if (m) return GAMES.indexOf(m[1]) >= 0 ? p : 'game:other';
        return PAGES.indexOf(p) >= 0 ? p : 'other';
    }
    /** the Issue label for a page */
    function label(p) { p = page(p); return p.indexOf('game:') === 0 ? p : 'page:' + p; }

    /** digits and letters that only look different: zero-width marks out, full-width ASCII → ASCII, Thai digits → 0–9
     *  (not NFKC: it would split the Thai vowel ำ). Run first, so the rules below see "081" in every spelling. */
    function plain(s) {
        return String(s == null ? '' : s).replace(/[\u200b-\u200f\u2060-\u2064\ufeff\u00ad\u034f\u180e]/g, '')
            .replace(/[\uff01-\uff5e]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xfee0); }).replace(/\u3000/g, ' ')
            .replace(/[\u0e50-\u0e59]/g, function (c) { return String(c.charCodeAt(0) - 0x0e50); });
    }
    /** remove what must never leave the phone / reach the public Issue: URL query + hash, tokens, emails, phones, LINE ids,
     *  ID-card / HN / long numbers (V101.563 review: Thai / full-width digits, spaces, dots, brackets and slashes between digits) */
    function scrub(s) {
        s = plain(s).replace(/\r/g, '');
        s = s.replace(/\b(https?:\/\/[^\s?#"'<>]+)[?#][^\s"'<>]*/gi, '$1');                       // URL ?query / #hash
        s = s.replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]+)?/g, '[token]');   // JWT
        s = s.replace(/\b(?:ya29\.[A-Za-z0-9_-]{10,}|AIza[0-9A-Za-z_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{16,}|xox[baprs]-[A-Za-z0-9-]{10,})/g, '[token]');
        s = s.replace(/\bU[0-9a-f]{32}\b/g, '[line-id]');                                          // LINE userId
        s = s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]');
        // (no look-behind: iOS Safari before 16.4 cannot parse it and the whole file would fail)
        s = s.replace(/(^|[^\d.])(?:\+\s?66|\(?0)(?:[\s.()\/-]{0,2}\d){8,9}(?!\d)/g, '$1[phone]');      // Thai phone numbers, any separator
        s = s.replace(/(^|[^\d.])\d(?:[\s.\/-]?\d){11,}(?!\d)/g, '$1[number]');                     // ID-card-like runs (13 digits, spaced or dashed)
        s = s.replace(/\b(H\.?\s?N|เลข\s?HN|เลขที่ผู้ป่วย)\s*[:#.\-]?\s*\d[\d\s-]{2,}\d/gi, '$1 [number]');   // HN 1234567, HN: 12-345
        s = s.replace(/(^|[^\d.])\d{6,}(?!\d)/g, '$1[number]');                                      // any other 6+ digit number (HN, card, account)
        s = s.replace(/\b[A-Za-z0-9_-]{32,}\b/g, function (x) { return /\d/.test(x) && /[A-Za-z]/.test(x) ? '[token]' : x; });   // long random strings
        return s;
    }
    function clip(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) : s; }

    /** the page's report → a clean report, or { error: code } */
    function validate(d) {
        d = d || {};
        var text = scrub(d.text).trim(), steps = scrub(d.steps || '').trim(), m = d.meta || {};
        if (text.length < MIN) return { error: 'short' };
        if (text.length > MAX || steps.length > MAX) return { error: 'long' };
        var errors = Array.isArray(m.errors) ? m.errors.slice(-ERR_LINES).map(function (e) { return clip(scrub(e), ERR_LEN); }) : [];
        return {
            text: text, steps: steps, page: page(d.page),
            meta: {
                ver: /^V10[12]\.\d{1,4}$/.test(m.ver) ? m.ver : '?',
                lang: ['en', 'th', 'ko', 'th+ko'].indexOf(m.lang) >= 0 ? m.lang : 'en',
                screen: /^\d{2,5}×\d{2,5}( @\d(\.\d+)?x)?$/.test(m.screen) ? m.screen : '?',
                ua: UA.test(m.ua) ? m.ua : '?'   // only what the page's uaShort() makes (app · system), never free text
            },
            errors: errors
        };
    }

    /** a short trigram similarity 0…1 of two texts (for the 24 h duplicate check) */
    function grams(s) {
        s = ' ' + String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
        var g = {}; for (var i = 0; i + 3 <= s.length; i++) g[s.slice(i, i + 3)] = 1;
        return g;
    }
    function similar(a, b) {
        var A = grams(a), B = grams(b), n = 0, u = 0, k;
        for (k in A) { u++; if (B[k]) n++; }
        for (k in B) if (!A[k]) u++;
        return u ? n / u : 0;
    }

    /** user text that cannot ping anyone, link anywhere or break out of the fence */
    function safe(s) {
        return String(s || '').replace(/`/g, 'ˋ').replace(/@/g, '@\u200b').replace(/:\/\//g, ':/\u200b/').replace(/\[/g, '［').replace(/\]/g, '］').replace(/</g, '‹').replace(/>/g, '›');
    }
    function oneLine(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }

    /** the public Issue: fixed template, masked text inside fences, no reporter identity beyond a salted short hash */
    function issue(r, reporter) {
        var p = page(r.page), b = [
            '**Reported from the app** · `' + r.meta.ver + '` · ' + p + ' · ' + r.meta.lang + ' · ' + r.meta.screen + ' · ' + safe(r.meta.ua),
            '', '**What happened**', '```text', safe(r.text), '```'];
        if (r.steps) b.push('', '**Just before**', '```text', safe(r.steps), '```');
        b.push('', '<sub>reporter ' + String(reporter).replace(/[^a-z0-9-]/g, '') + ' · names, ids, emails and phone numbers are removed before posting · screenshot and console errors are kept for the team only</sub>');
        // only the two labels the owner creates first (a label GitHub does not know can make the whole request fail); the page is in the title
        return { title: '🐞 [' + p + '] ' + safe(oneLine(r.text, 60)), body: b.join('\n'), labels: ['bug', 'from-app'] };
    }
    function comment(r) {
        return '➕ **Another report** · `' + r.meta.ver + '` · ' + r.meta.lang + ' · ' + r.meta.screen + ' · ' + safe(r.meta.ua) + '\n```text\n' + safe(r.text) + '\n```';
    }
    /** the Bangkok day key of a time in ms */
    function day(ms) { return new Date(ms + 7 * 3600e3).toISOString().slice(0, 10); }

    return { MIN: MIN, MAX: MAX, PER_DAY: PER_DAY, DUP_HOURS: DUP_HOURS, DUP_SIM: DUP_SIM, ERR_LINES: ERR_LINES, PAGES: PAGES, GAMES: GAMES,
        page: page, label: label, plain: plain, UA: UA, scrub: scrub, validate: validate, similar: similar, safe: safe, issue: issue, comment: comment, day: day };
});
