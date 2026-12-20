/* 🐞 Report a bug — V101.563 (owner 2026-12-19 "ทำบอทแจ้งบั๊ก INTERN-PORT เปิด Issue ให้เอง", docs/features/bug-report.md).
   Opened by 🐞 in Settings (openBugReport('settings')) and in each GameKit game's ❓ page (openBugReport('game:<key>')).
   Slide-up sheet like 📍 lost-phone.js: English bold, Thai grey below and always shown (.lang-no-toggle), Korean in data-kr-*.
   The text is scrubbed here (bug-report-rules.js, the same file the server uses) and sent to the reportBug callable, which scrubs
   again, masks names / HN / phones with piiMask and opens the public GitHub Issue. The screenshot (shrunk to ≤ 1280 px JPEG) and the
   last 5 console errors go to the team only (Nika), never to the Issue. A failed send keeps the draft in sessionStorage.
   History: bug_status/{id} where authUid == me → 🐞 rows (Open · Received · Fixed ✓ · Closed), score 0, never pending. */
(function () {
    'use strict';
    var R = window.BugRules;
    var IMG_IN_MAX = 5 * 1024 * 1024, IMG_SIDE = 1280, DRAFT = 'bugDraft';
    var PAGE_NAMES = {
        hub: ['🏠', 'Home', 'หน้าหลัก'], settings: ['⚙️', 'Settings', 'การตั้งค่า'], history: ['🕘', 'History', 'ประวัติ'], profile: ['👤', 'Profile', 'โปรไฟล์'],
        schedule: ['📅', 'Schedule', 'ตาราง'], journal: ['😊', 'Journal', 'บันทึก'], case: ['🩺', 'Case', 'เคส'], quiz: ['🧠', 'Quiz', 'ควิซ'],
        article: ['📰', 'Article', 'บทความ'], checkin: ['📍', 'Check-in', 'เช็กอิน'], shop: ['🛒', 'Shop', 'ร้านค้า'], codex: ['💊', 'Codex', 'โคเด็กซ์'],
        games: ['🎮', 'Games', 'เกม'], other: ['❔', 'Other', 'อื่น ๆ']
    };
    // the GameLock names (game-lock.js GAMES); a game the list does not know is 'game:other'
    var GAME_NAMES = { count: ['🧊', 'Count Fast'], sn: ['🔢', 'Secret number'], bw: ['⚫', 'Shadow tiles'], snap: ['💊', 'Label Snap'], r13: ['🪨', 'Carry 13'],
        karaoke: ['🎤', 'KARA-O'], cereal: ['🥣', 'Cereal'], spot: ['🪞', 'Memory Fracture'], party: ['🎪', 'Party Night'], wolf: ['🐺', 'Werewolf'],
        mm: ['🌙', 'Midnight Market'], signal: ['📈', 'Signal Market'], sb: ['💰', 'Sealed Bid'], mosaic: ['◈', 'Mosaic Auction'], liar: ['🃏', "Liar's Ledger"],
        tide: ['⛵', 'Tide Vault'], fume: ['🧪', 'Fume Hall'], grid: ['♟', 'Blind Grid'], house: ['🎲', 'House Rule'], esc: ['🔦', 'Half-Lit Room'] };
    var ALIAS = { escape: 'esc', sealed: 'sb', blind: 'grid' };   // GameKit spec.game ids that differ from the GameLock key

    // ── the last 5 console errors (team only) ─────────────────────────────────────────────────────────────────────────────
    var errs = [];
    function keep(s) { if (!R) return; s = R.scrub(String(s || '')).replace(/\s+/g, ' ').trim(); if (!s) return; errs.push(s.slice(0, 200)); if (errs.length > 5) errs.shift(); }
    window.addEventListener('error', function (e) { keep((e && e.message ? e.message : 'error') + (e && e.filename ? ' @ ' + String(e.filename).split('/').pop() + ':' + (e.lineno || 0) : '')); });
    window.addEventListener('unhandledrejection', function (e) { var r = e && e.reason; keep('unhandled: ' + (r && r.message ? r.message : String(r))); });
    (function () {
        var orig = console.error;
        if (!orig || orig.__bug) return;
        var wrap = function () { try { keep(Array.prototype.map.call(arguments, function (a) { return a && a.message ? a.message : typeof a === 'string' ? a : (function () { try { return JSON.stringify(a); } catch (_) { return String(a); } })(); }).join(' ')); } catch (_) { /* never break logging */ } return orig.apply(console, arguments); };
        wrap.__bug = true; console.error = wrap;
    })();

    // ── helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────────
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function me() { try { return window.firebase && firebase.auth && firebase.auth().currentUser; } catch (_) { return null; } }
    function ver() { var m = /V10[12]\.\d{1,4}/.exec(document.title || ''); return m ? m[0] : '?'; }
    function lang() { var b = document.body.classList, th = b.contains('lang-th-on'), ko = b.contains('lang-kr-on'); return th && ko ? 'th+ko' : th ? 'th' : ko ? 'ko' : 'en'; }
    var LANG_NAME = { en: 'English', th: 'English + ไทย', ko: 'English + 한국어', 'th+ko': 'English + ไทย + 한국어' };
    function screenSize() { var d = Math.round((window.devicePixelRatio || 1) * 100) / 100; return Math.round(window.innerWidth) + '×' + Math.round(window.innerHeight) + ' @' + d + 'x'; }
    function uaShort() {
        var u = navigator.userAgent || '', app = '', os = '', m;
        if ((m = /\bLine\/([\d.]+)/i.exec(u))) app = 'LINE ' + m[1].split('.').slice(0, 2).join('.');
        else if ((m = /\bEdg\/(\d+)/.exec(u))) app = 'Edge ' + m[1];
        else if ((m = /\b(?:Chrome|CriOS)\/(\d+)/.exec(u))) app = 'Chrome ' + m[1];
        else if ((m = /\b(?:Firefox|FxiOS)\/(\d+)/.exec(u))) app = 'Firefox ' + m[1];
        else if ((m = /\bVersion\/(\d+)[\d.]* .*Safari/.exec(u))) app = 'Safari ' + m[1];
        if ((m = /\bOS (\d+)[_\d]* like Mac OS X/.exec(u))) os = (/iPad/.test(u) ? 'iPadOS ' : 'iOS ') + m[1];
        else if ((m = /\bAndroid (\d+)/.exec(u))) os = 'Android ' + m[1];
        else if (/Windows/.test(u)) os = 'Windows'; else if (/Mac OS X/.test(u)) os = 'macOS'; else if (/Linux/.test(u)) os = 'Linux';
        return [app, os].filter(Boolean).join(' · ') || 'Browser';
    }
    function norm(p) {
        p = String(p || '').toLowerCase();
        var m = /^game:([a-z0-9]+)$/.exec(p);
        if (m) { var k = ALIAS[m[1]] || m[1]; return GAME_NAMES[k] ? 'game:' + k : 'game:other'; }
        return PAGE_NAMES[p] ? p : 'other';
    }
    function pageName(p) { var m = /^game:(.+)$/.exec(p), n = m ? (GAME_NAMES[m[1]] || ['🎮', 'Other game']) : (PAGE_NAMES[p] || PAGE_NAMES.other); return n[0] + ' ' + n[1]; }
    function pageTh(p) { var m = /^game:(.+)$/.exec(p); return m ? 'เกม' : (PAGE_NAMES[p] || PAGE_NAMES.other)[2]; }
    function count(t) { return String(t || '').trim().length; }   // the same count as the server (String.length after trim)

    // ── the sheet ────────────────────────────────────────────────────────────────────────────────────────────────────────
    var css = '#bugOverlay{position:fixed;inset:0;z-index:150000;background:rgba(15,23,42,.55);display:none;align-items:flex-end;justify-content:center}' +
        '#bugOverlay.open{display:flex}' +
        '#bugOverlay .bg-box{background:var(--bg-card,#fff);color:var(--text-main,#1c2742);width:100%;max-width:520px;max-height:calc(100vh - 24px);display:flex;flex-direction:column;border-radius:22px 22px 0 0;box-shadow:0 -12px 50px rgba(15,23,42,.3);box-sizing:border-box;font-size:15px;line-height:1.38;animation:bgSheetUp .24s cubic-bezier(.2,.8,.2,1);overflow:hidden}' +
        '@keyframes bgSheetUp{from{transform:translateY(28px);opacity:.55}to{transform:none;opacity:1}}' +
        '@media (prefers-reduced-motion:reduce){#bugOverlay .bg-box{animation:none}}' +
        '@media (min-width:768px){#bugOverlay{align-items:center;padding:20px}#bugOverlay .bg-box{border-radius:22px;max-height:calc(100vh - 40px)}}' +
        '#bugOverlay .bg-head{flex:none;display:flex;align-items:center;gap:8px;padding:12px 14px 8px;border-bottom:1px solid var(--border-color,#e8ecf5)}' +
        '#bugOverlay h3{flex:1;margin:0;font-size:1.15em;font-weight:900;letter-spacing:-.01em}' +
        '#bugOverlay h3 small,#bugOverlay .th{display:block;color:var(--text-sub,#526178);font-size:12px;font-weight:500;letter-spacing:0}' +
        '#bugOverlay .bg-x{width:44px;height:44px;min-height:0;margin:0;padding:0;border:0;border-radius:50%;background:transparent;color:var(--text-sub,#526178);font-size:20px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex:none}' +
        '#bugOverlay .bg-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:10px 14px}' +
        '#bugOverlay .bg-f{margin:0 0 10px}' +
        '#bugOverlay .bg-lab{display:flex;align-items:flex-start;justify-content:space-between;gap:6px;margin-bottom:4px}' +
        '#bugOverlay .bg-lab label,#bugOverlay .bg-lab b{display:block;font-size:14px;font-weight:800}' +
        '#bugOverlay .bg-req{color:#a04540;padding-left:2px}#bugOverlay .bg-opt{color:var(--text-sub,#526178);font-size:11px;font-weight:600}' +
        '#bugOverlay .bg-count{white-space:nowrap;color:var(--text-sub,#526178);font-size:11px;border-radius:99px;background:#f0f3f9;padding:3px 7px;font-weight:800}' +
        '#bugOverlay .bg-count.met{color:#245e4a;background:#edf8f1}' +
        '#bugOverlay textarea,#bugOverlay select{width:100%;box-sizing:border-box;margin:0;border:1px solid #bdc9e2;border-radius:10px;background:#fafbff;padding:8px 9px;color:var(--text-main,#1c2742);font:inherit;font-size:15px;line-height:1.35}' +
        '#bugOverlay textarea{display:block;resize:vertical;min-height:46px}#bugOverlay #bg-text{min-height:72px}' +
        '#bugOverlay select{min-height:44px}' +
        '#bugOverlay textarea[aria-invalid="true"]{border-color:#ae4f4a;background:#fff8f7}' +
        '#bugOverlay .bg-err{margin:4px 0 0;color:#8e3735;font-size:12px;font-weight:750}#bugOverlay .bg-err .th{color:#7f4c47}' +
        '#bugOverlay .bg-row{display:flex;align-items:center;justify-content:space-between;gap:8px}' +
        '#bugOverlay .bg-add{flex:none;width:auto;min-height:44px;margin:0;border:1px solid #c4cdf4;border-radius:10px;background:#eef0ff;color:#273996;font:inherit;font-weight:800;font-size:13px;padding:4px 10px;cursor:pointer;white-space:nowrap}' +
        '#bugOverlay .bg-media{margin-top:6px;padding:5px 6px;display:flex;align-items:center;gap:8px;border:1px solid var(--border-color,#d9dfed);border-radius:10px;background:#f9faff}' +
        '#bugOverlay .bg-media img{height:46px;width:60px;object-fit:cover;border-radius:6px;flex:none;background:#e9edf8}' +
        '#bugOverlay .bg-media span{flex:1;min-width:0;font-size:13px;font-weight:700;overflow-wrap:anywhere}' +
        '#bugOverlay .bg-hint{margin:0 0 10px;font-size:12px;color:var(--text-sub,#526178);line-height:1.3}#bugOverlay .bg-hint b{color:var(--text-main,#1c2742)}' +
        '#bugOverlay details{border:1px solid var(--border-color,#d9dfed);border-radius:10px;background:#f7f8fd;margin:0 0 6px}' +
        '#bugOverlay summary{min-height:44px;padding:5px 9px;display:flex;align-items:center;justify-content:space-between;gap:6px;list-style:none;font-size:13px;font-weight:800;cursor:pointer}' +
        '#bugOverlay summary::-webkit-details-marker{display:none}#bugOverlay details[open] .bg-caret{transform:rotate(90deg)}' +
        '#bugOverlay dl{margin:0;padding:8px 9px;display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:4px 8px;font-size:12px;border-top:1px solid var(--border-color,#d9dfed)}' +
        '#bugOverlay dt{font-weight:750}#bugOverlay dd{margin:0;overflow-wrap:anywhere;color:#3f4e69}' +
        '#bugOverlay .bg-errs{margin:0 9px 9px;padding:6px 8px 6px 26px;border-radius:7px;background:#e9edf8;color:#30405e;font:11px/1.35 ui-monospace,Consolas,monospace}' +
        '#bugOverlay .bg-errs li{overflow-wrap:anywhere}' +
        '#bugOverlay .bg-team{display:block;margin:0 9px 8px;font-size:11px;color:var(--text-sub,#526178)}' +
        '#bugOverlay .bg-foot{flex:none;border-top:1px solid var(--border-color,#e8ecf5);padding:8px 14px calc(10px + env(safe-area-inset-bottom,0px));background:var(--bg-card,#fff)}' +
        '#bugOverlay .bg-priv{margin:0 0 7px;padding:7px 9px;border-radius:9px;background:#edf1fd;font-size:12px;color:#324675;line-height:1.27}#bugOverlay .bg-priv .th{color:#4d607f}' +
        '#bugOverlay .bg-note{margin:0 0 7px;border:1px solid #e9c7c3;border-radius:10px;background:#fff3f1;color:#783f39;padding:7px 9px;font-size:13px}#bugOverlay .bg-note b{font-size:14px}#bugOverlay .bg-note .th{color:#784d47}' +
        '#bugOverlay .bg-note.busy{border-color:#c4cdf4;background:#eef0ff;color:#273996}#bugOverlay .bg-note.busy .th{color:#3f4f99}' +
        '#bugOverlay #bg-send{width:100%;min-height:46px;margin:0;border:1px solid #3549b8;border-radius:12px;background:#3549b8;color:#fff;font:inherit;font-weight:850;font-size:15px;cursor:pointer;line-height:1.2;padding:5px 10px}' +
        '#bugOverlay #bg-send .th{color:#eef0ff}' +
        '#bugOverlay #bg-send:disabled{background:#e5e7f2;color:#515d77;border-color:#d5dbea;cursor:default}#bugOverlay #bg-send:disabled .th{color:#515d77}' +
        '#bugOverlay .bg-done{padding:14px 10px;border:1px solid #b8dcca;border-radius:14px;background:#edf8f2;text-align:center;color:#164731}' +
        '#bugOverlay .bg-done h4{margin:0;font-size:1.35em;font-weight:900}#bugOverlay .bg-done .th{color:#466a5a}' +
        '#bugOverlay .bg-done .bg-ic{display:grid;place-items:center;margin:0 auto 6px;width:38px;height:38px;border-radius:50%;background:#d6f0e2;font-size:19px;font-weight:900}' +
        '#bugOverlay .bg-done p{margin:8px 0 0;font-size:13px;color:#314f44}' +
        '#bugOverlay .bg-done button{margin-top:10px;width:100%;min-height:44px;border:1px solid var(--border-color,#d9dfed);border-radius:10px;background:#fff;color:#1c2742;font:inherit;font-weight:800;cursor:pointer}' +
        '#bugOverlay .bg-done button .th{color:#526178}' +
        // the 🐞 line under a GameKit ❓ page and in Settings
        '.bug-tour-btn{display:block;width:100%;margin:8px 0 0;min-height:44px;border:1px solid rgba(160,150,200,.5);border-radius:10px;background:rgba(255,255,255,.08);color:inherit;font:inherit;font-weight:800;font-size:13px;cursor:pointer;line-height:1.2;padding:4px 10px}' +
        '.bug-tour-btn small{display:block;font-weight:500;opacity:.8;font-size:11px}';
    (function () { var st = document.createElement('style'); st.id = 'bugReportStyle'; st.textContent = css; (document.head || document.documentElement).appendChild(st); })();

    var overlay = null, S = null;
    function fresh(page) { return { page: norm(page), from: page, text: '', steps: '', img: null, imgUrl: '', imgName: '', imgErr: false, state: 'ready', res: null, short: false }; }
    function saveDraft() { try { sessionStorage.setItem(DRAFT, JSON.stringify({ text: R.scrub(S.text), steps: R.scrub(S.steps), page: S.page })); } catch (_) { /* private mode */ } }   // scrubbed: a shared phone never keeps a phone number / id in the draft
    function dropDraft() { try { sessionStorage.removeItem(DRAFT); } catch (_) { } }
    function loadDraft() { try { return JSON.parse(sessionStorage.getItem(DRAFT) || 'null'); } catch (_) { return null; } }

    function options() {
        var h = '<optgroup label="Pages · หน้า">' + Object.keys(PAGE_NAMES).filter(function (k) { return k !== 'other'; }).map(function (k) { return opt(k); }).join('') + '</optgroup>';
        h += '<optgroup label="Games · เกม">' + Object.keys(GAME_NAMES).map(function (k) { return opt('game:' + k); }).join('') + opt('game:other') + '</optgroup>';
        return h + opt('other');
        function opt(v) { return '<option value="' + v + '"' + (v === S.page ? ' selected' : '') + '>' + esc(pageName(v)) + (v.indexOf('game:') === 0 ? '' : ' · ' + esc(pageTh(v))) + '</option>'; }
    }
    function meta() { return { ver: ver(), lang: lang(), screen: screenSize(), ua: uaShort(), errors: errs.slice(-5) }; }
    function noteHtml() {
        var st = S.state;
        if (st === 'sending') return '<div class="bg-note busy" role="status"><b>Sending your report…</b><span class="th">กำลังส่งรายงาน…</span></div>';
        if (st === 'limit') return '<div class="bg-note" role="alert" data-kr-title="오늘 신고 3건을 모두 보냈습니다."><b>You’ve sent 3 reports today.</b><span class="th">วันนี้ส่งครบ 3 รายงานแล้ว · พรุ่งนี้ส่งได้อีก</span></div>';
        if (st === 'offline') return '<div class="bg-note" role="alert" data-kr-title="오프라인 상태입니다. 연결한 뒤 다시 시도해 주세요."><b>You’re offline. Reconnect and retry.</b><span class="th">ออฟไลน์อยู่ ต่อเน็ตแล้วลองส่งอีกครั้ง</span></div>';
        if (st === 'failed') return '<div class="bg-note" role="alert" data-kr-title="보내지 못했습니다. 임시 신고 내용은 그대로 남아 있습니다."><b>Couldn’t send. Your draft is still here.</b><span class="th">ส่งไม่สำเร็จ ข้อความยังอยู่ในร่าง</span></div>';
        return '';
    }
    function sendLabel() {
        var st = S.state;
        if (st === 'sending') return 'Sending…<span class="th">กำลังส่ง…</span>';
        if (st === 'limit') return 'Daily limit reached<span class="th">ถึงจำนวนที่ส่งได้ต่อวัน</span>';
        if (st === 'offline' || st === 'failed') return '↻ Retry<span class="th">ลองส่งอีกครั้ง</span>';
        return 'Send<span class="th">ส่งรายงาน</span>';
    }
    function doneHtml() {
        var r = S.res || {}, n = r.issue ? '#' + r.issue : '', h, th, p, pth, kr;
        if (r.dup && n) { h = 'Added to ' + n; th = 'เพิ่มในรายงาน ' + n + ' แล้ว'; kr = n + '에 추가됨'; p = 'Someone reported this too. Your report was added to it.'; pth = 'มีคนแจ้งเรื่องนี้แล้ว ระบบเพิ่มรายงานของคุณเข้าไปในเรื่องเดิม'; }
        else if (n) { h = 'Sent · ' + n; th = 'ส่งรายงาน ' + n + ' แล้ว'; kr = '전송 완료 · ' + n; p = 'Follow this report in History.'; pth = 'ติดตามสถานะได้ในประวัติ'; }
        else { h = 'Received'; th = 'ได้รับรายงานแล้ว'; kr = '접수 완료'; p = r.dryRun ? 'Test mode: the team sees it, no public report was made.' : 'The team will check it first, then post it.'; pth = r.dryRun ? 'โหมดทดสอบ ทีมเห็นรายงาน ยังไม่ได้เปิดรายงานสาธารณะ' : 'ทีมจะตรวจก่อน แล้วเปิดรายงานให้'; }
        var inGame = /^game:/.test(S.from || '');
        return '<section class="bg-done" aria-live="polite"><div class="bg-ic" aria-hidden="true">✓</div>' +
            '<h4 id="bg-done-h" tabindex="-1" title="' + esc(h) + ' · ' + esc(kr) + '" data-kr-title="' + esc(kr) + '">' + esc(h) + '</h4><span class="th">' + esc(th) + '</span>' +
            '<p>' + esc(p) + '</p><span class="th">' + esc(pth) + '</span>' +
            (inGame ? '<button type="button" id="bg-back" title="Back to the game · 게임으로 돌아가기" data-kr-title="게임으로 돌아가기">Back to the game<span class="th">กลับไปเล่นต่อ</span></button>'
                : '<button type="button" id="bg-history" title="View in History · 기록 보기" data-kr-title="기록 보기">View in History<span class="th">ดูในประวัติ</span></button>') + '</section>';
    }
    function render() {
        var box = overlay.querySelector('.bg-box'), done = S.state === 'sent', n = count(S.text), m = meta(), busy = S.state === 'sending';
        var h = '<div class="bg-head"><h3 title="Report a bug · 버그 신고" data-kr-title="버그 신고">🐞 Report a bug<small>แจ้งปัญหา</small></h3>' +
            '<button type="button" class="bg-x" aria-label="Close" title="Close · 닫기" data-kr-title="닫기">✕</button></div><div class="bg-body">';
        if (done) h += doneHtml();
        else {
            h += '<div class="bg-f"><div class="bg-lab"><div><label for="bg-text" title="What happened? · 어떤 문제가 발생했나요?" data-kr-title="어떤 문제가 발생했나요?">What happened?<span class="bg-req" aria-hidden="true">*</span></label><span class="th">เกิดอะไรขึ้น</span></div>' +
                '<span class="bg-count' + (n >= R.MIN ? ' met' : '') + '" id="bg-count" title="Minimum ' + R.MIN + ' characters · 최소 ' + R.MIN + '자" data-kr-title="최소 ' + R.MIN + '자">' + (n >= R.MIN ? n + ' / ' + R.MAX : n + ' / ' + R.MIN + ' min') + '</span></div>' +
                '<textarea id="bg-text" rows="3" maxlength="' + R.MAX + '" placeholder="Tell us what you saw · เล่าสิ่งที่เห็น" data-kr-placeholder="어떤 문제를 보셨나요?" aria-describedby="bg-count' + (S.short ? ' bg-short' : '') + '"' + (S.short ? ' aria-invalid="true"' : '') + (busy ? ' disabled' : '') + '>' + esc(S.text) + '</textarea>' +
                (S.short ? '<p id="bg-short" class="bg-err" data-kr-title="' + R.MIN + '자 이상 입력해 주세요"><b>Use at least ' + R.MIN + ' characters.</b><span class="th">กรอกอย่างน้อย ' + R.MIN + ' ตัวอักษร</span></p>' : '') + '</div>';
            h += '<div class="bg-f"><div class="bg-lab"><div><label for="bg-steps" title="What did you do just before? · 문제가 생기기 직전에 무엇을 했나요?" data-kr-title="문제가 생기기 직전에 무엇을 했나요?">What did you do just before? <span class="bg-opt">Optional</span></label><span class="th">ก่อนเกิดปัญหา ทำอะไรอยู่ · ไม่บังคับ</span></div></div>' +
                '<textarea id="bg-steps" rows="2" maxlength="' + R.MAX + '" placeholder="For example, tapped Next · เช่น กด Next" data-kr-placeholder="예: 다음 버튼을 눌렀어요"' + (busy ? ' disabled' : '') + '>' + esc(S.steps) + '</textarea></div>';
            h += '<div class="bg-f"><div class="bg-lab"><div><label for="bg-page" title="Page or game · 페이지 또는 게임" data-kr-title="페이지 또는 게임">Page or game</label><span class="th">หน้าหรือเกมที่เกิดปัญหา</span></div></div>' +
                '<select id="bg-page"' + (busy ? ' disabled' : '') + '>' + options() + '</select></div>';
            h += '<div class="bg-f"><div class="bg-row"><div class="bg-lab" style="margin:0"><div><b title="One screenshot · 스크린샷 1장" data-kr-title="스크린샷 1장">Screenshot <span class="bg-opt">Optional · 1</span></b><span class="th">แนบภาพหน้าจอได้ 1 รูป · ทีมเห็นเท่านั้น</span></div></div>' +
                (S.img ? '' : '<button type="button" class="bg-add" id="bg-pick" title="Add an image · 이미지 추가" data-kr-title="이미지 추가"' + (busy ? ' disabled' : '') + '>＋ Add image</button>') +
                '<input id="bg-file" type="file" accept="image/jpeg,image/png,image/webp" hidden></div>' +
                (S.img ? '<div class="bg-media"><img id="bg-img" src="' + esc(S.imgUrl) + '" alt="Attached screenshot"><span>' + esc(S.imgName) + '<span class="th">รูปที่จะแนบ</span></span>' +
                    '<button type="button" class="bg-x" id="bg-rm" aria-label="Remove image" title="Remove image · 이미지 삭제" data-kr-title="이미지 삭제"' + (busy ? ' disabled' : '') + '>✕</button></div>' : '') +
                (S.imgErr ? '<p class="bg-err" role="status" data-kr-title="이미지를 열 수 없습니다"><b>Couldn’t open that image (JPEG, PNG or WebP, up to 5 MB).</b><span class="th">เปิดรูปนี้ไม่ได้ (JPEG PNG WebP ไม่เกิน 5 MB)</span></p>' : '') + '</div>';
            h += '<p class="bg-hint" data-kr-title="신고 내용이나 이미지에서 개인정보를 삭제해 주세요."><b>Remove personal details from your text or image.</b><span class="th">ลบข้อมูลส่วนตัวจากข้อความหรือรูปก่อนส่ง</span></p>';
            h += '<details id="bg-details"><summary title="Sent with your report · 신고와 함께 전송되는 정보" data-kr-title="신고와 함께 전송되는 정보"><div>Sent with your report<span class="th">ข้อมูลที่แนบอัตโนมัติ</span></div><span class="bg-caret" aria-hidden="true">›</span></summary>' +
                '<dl><dt>Version<span class="th">เวอร์ชัน</span></dt><dd id="bg-m-ver">' + esc(m.ver) + '</dd>' +
                '<dt>Page or game<span class="th">หน้าหรือเกม</span></dt><dd id="bg-m-page">' + esc(pageName(S.page)) + '</dd>' +
                '<dt>Language<span class="th">ภาษา</span></dt><dd id="bg-m-lang">' + esc(LANG_NAME[m.lang]) + '</dd>' +
                '<dt>Screen size<span class="th">ขนาดจอ</span></dt><dd id="bg-m-screen">' + esc(m.screen) + '</dd>' +
                '<dt>Browser / LINE<span class="th">เบราว์เซอร์ / LINE</span></dt><dd id="bg-m-ua">' + esc(m.ua) + '</dd></dl>' +
                '<span class="bg-team"><b>Last 5 error lines · team only</b><span class="th">ข้อผิดพลาด 5 บรรทัดล่าสุด · ทีมเห็นเท่านั้น ไม่ขึ้นรายงานสาธารณะ</span></span>' +
                (m.errors.length ? '<ol class="bg-errs" id="bg-m-errs">' + m.errors.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ol>' : '<span class="bg-team" id="bg-m-errs">— none · ไม่มี</span>') + '</details>';
        }
        h += '</div>';
        if (!done) h += '<div class="bg-foot">' + noteHtml() +
            '<p class="bg-priv" data-kr-title="공개 신고에는 이름, LINE ID, 이메일, 전화번호가 포함되지 않습니다."><b>No name, LINE ID, email or phone goes to the public report</b><span class="th">รายงานสาธารณะไม่ส่งชื่อ LINE ID อีเมล หรือเบอร์โทร</span></p>' +
            '<button type="button" id="bg-send"' + (busy || S.state === 'limit' || n < R.MIN ? ' disabled' : '') + ' title="Send · 보내기" data-kr-title="보내기">' + sendLabel() + '</button></div>';
        box.innerHTML = h;
        if (done) { var dh = box.querySelector('#bg-done-h'); if (dh) dh.focus({ preventScroll: true }); }
    }
    function onInput(e) {
        var t = e.target;
        if (t.id === 'bg-text') {
            S.text = t.value; var n = count(S.text), c = overlay.querySelector('#bg-count'), b = overlay.querySelector('#bg-send');
            if (c) { c.textContent = n >= R.MIN ? n + ' / ' + R.MAX : n + ' / ' + R.MIN + ' min'; c.classList.toggle('met', n >= R.MIN); }
            if (b) b.disabled = n < R.MIN || S.state === 'sending' || S.state === 'limit';
            if (S.short && n >= R.MIN) { S.short = false; var se = overlay.querySelector('#bg-short'); if (se) se.remove(); t.removeAttribute('aria-invalid'); t.setAttribute('aria-describedby', 'bg-count'); }
        } else if (t.id === 'bg-steps') S.steps = t.value;
        else if (t.id === 'bg-page') { S.page = norm(t.value); var mp = overlay.querySelector('#bg-m-page'); if (mp) mp.textContent = pageName(S.page); }
    }
    /** an image → ≤ 1280 px JPEG (EXIF and location are gone with the redraw) */
    function shrink(file) {
        return new Promise(function (ok, no) {
            if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > IMG_IN_MAX) return no(new Error('type'));
            var url = URL.createObjectURL(file), im = new Image();
            im.onload = function () {
                var k = Math.min(1, IMG_SIDE / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
                var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
                var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(im, 0, 0, w, h); URL.revokeObjectURL(url);
                var q = 0.82, tries = 0;
                (function go() {
                    var data = cv.toDataURL('image/jpeg', q), b64 = data.slice(data.indexOf(',') + 1);
                    if (b64.length * 0.75 > 1400000 && tries++ < 4) { q -= 0.15; return go(); }
                    ok({ b64: b64, url: data });
                })();
            };
            im.onerror = function () { URL.revokeObjectURL(url); no(new Error('decode')); };
            im.src = url;
        });
    }
    function pick(file) {
        S.imgErr = false;
        shrink(file).then(function (r) { S.img = r.b64; S.imgUrl = r.url; S.imgName = String(file.name || 'screenshot').replace(/[^\w .()-]/g, '').slice(0, 40) || 'screenshot'; render(); },
            function () { S.img = null; S.imgErr = true; render(); });
    }
    function callable() { return firebase.functions().httpsCallable('reportBug'); }
    function send() {
        if (S.state === 'sending' || S.state === 'limit') return;
        if (count(S.text) < R.MIN) { S.short = true; render(); var ta = overlay.querySelector('#bg-text'); if (ta) ta.focus(); return; }
        var d = { text: R.scrub(S.text), steps: R.scrub(S.steps), page: S.page, meta: meta() };
        if (S.img) d.image = S.img;
        S.state = 'sending'; render();
        if (navigator.onLine === false) { S.state = 'offline'; saveDraft(); render(); return; }
        var p;
        try { p = Promise.resolve(window.ensureAuthLink && ensureAuthLink()).then(function () { return callable()(d); }); } catch (e) { p = Promise.reject(e); }
        p.then(function (r) {
            S.res = (r && r.data) || {}; S.state = 'sent'; dropDraft(); render();
            if (window.bugReport) bugReport.onUserDoc();
        }, function (e) {
            var code = String((e && e.details && e.details.code) || (e && e.code) || '').replace(/^functions\//, '');
            if (code === 'limit' || code === 'resource-exhausted') S.state = 'limit';
            else if (code === 'short') { S.state = 'ready'; S.short = true; }
            else if (navigator.onLine === false || code === 'unavailable' || code === 'deadline-exceeded') S.state = 'offline';
            else S.state = 'failed';
            if (S.state !== 'limit') saveDraft();
            render();
        });
    }
    function toHistory() {
        close();
        var w = document.getElementById('work-section-content');
        if (w && w.style.display === 'none' && typeof toggleWorkSection === 'function') toggleWorkSection();
        if (typeof switchWorkTab === 'function') switchWorkTab('history');
        if (typeof filterUnifiedHistory === 'function') { try { filterUnifiedHistory('bug'); } catch (_) { } }
        var sec = document.getElementById('section-general-work'); if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function close() { if (overlay) overlay.classList.remove('open'); if (S && S.imgUrl && S.state === 'sent') S.imgUrl = ''; }
    function open(page) {
        if (!R) return;
        if (!overlay) {
            overlay = document.createElement('div'); overlay.id = 'bugOverlay'; overlay.className = 'lang-no-toggle';   // Thai always shown (like 📍 V101.561)
            overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', 'Report a bug');
            overlay.innerHTML = '<div class="bg-box"></div>';
            overlay.addEventListener('click', function (e) {
                var t = e.target;
                if (t === overlay || t.closest('.bg-head .bg-x') || t.closest('#bg-back')) close();
                else if (t.closest('#bg-history')) toHistory();
                else if (t.closest('#bg-send')) send();
                else if (t.closest('#bg-pick')) { var f = overlay.querySelector('#bg-file'); if (f) f.click(); }
                else if (t.closest('#bg-rm')) { S.img = null; S.imgUrl = ''; S.imgName = ''; S.imgErr = false; render(); }
            });
            overlay.addEventListener('input', onInput);
            // leaving "What happened?" with 1–9 characters shows the hint (no re-render: a click elsewhere must still land)
            overlay.addEventListener('focusout', function (e) {
                var t = e.target, n = count(S.text);
                if (t.id !== 'bg-text' || n === 0 || n >= R.MIN || S.short) return;
                S.short = true; t.setAttribute('aria-invalid', 'true'); t.setAttribute('aria-describedby', 'bg-count bg-short');
                t.insertAdjacentHTML('afterend', '<p id="bg-short" class="bg-err" data-kr-title="' + R.MIN + '자 이상 입력해 주세요"><b>Use at least ' + R.MIN + ' characters.</b><span class="th">กรอกอย่างน้อย ' + R.MIN + ' ตัวอักษร</span></p>');
            });
            overlay.addEventListener('change', function (e) { if (e.target.id === 'bg-file' && e.target.files && e.target.files[0]) pick(e.target.files[0]); else onInput(e); });
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay.classList.contains('open')) close(); });
            document.body.appendChild(overlay);
        }
        var keepLimit = S && S.state === 'limit' && S.day === R.day(Date.now());
        S = fresh(page); S.day = R.day(Date.now());
        if (keepLimit) S.state = 'limit';
        var dr = loadDraft(); if (dr && dr.text) { S.text = String(dr.text).slice(0, R.MAX); S.steps = String(dr.steps || '').slice(0, R.MAX); if (!page && dr.page) S.page = norm(dr.page); }
        render(); overlay.classList.add('open');
        var ta = overlay.querySelector('#bg-text'); if (ta && window.innerWidth >= 768) ta.focus();
    }
    /** the 🐞 line under a GameKit ❓ page; '' when logged out or the sheet is not loaded */
    /** one: 'en' | 'th' for a game whose ❓ page shows one language at a time (GameKit spec.langs); else EN + Thai + Korean hover */
    function tourButton(game, one) {
        if (!R || !me()) return '';
        var on = 'onclick="openBugReport(\'game:' + esc(String(game || '').replace(/[^a-z0-9]/g, '')) + '\')"';
        if (one === 'th') return '<button type="button" class="bug-tour-btn" ' + on + ' aria-label="แจ้งปัญหา">🐞 แจ้งปัญหา</button>';
        if (one === 'en') return '<button type="button" class="bug-tour-btn" ' + on + ' aria-label="Report a bug">🐞 Report a bug</button>';
        return '<button type="button" class="bug-tour-btn" ' + on + ' title="Report a bug · แจ้งปัญหา · 버그 신고" aria-label="Report a bug · แจ้งปัญหา · 버그 신고">🐞 Report a bug<small class="lang-no-toggle">แจ้งปัญหา</small></button>';
    }

    // ── History: bug_status where authUid == me ────────────────────────────────────────────────────────────────────────────
    var unsub = null, docs = [], sig = '', armed = false;
    function ms(t) { return (t && typeof t.toMillis === 'function') ? t.toMillis() : (typeof t === 'number' ? t : 0); }
    function stamp(n) { return { toMillis: function () { return n; }, toDate: function () { return new Date(n); }, seconds: Math.floor(n / 1000) }; }
    function historyItems() {
        return docs.map(function (d) {
            var at = d.createdAtMs || ms(d.createdAt) || Date.now(), st = d.status === 'closed' ? (d.fixed ? 'fixed' : 'closed') : d.status === 'held' || !d.issue ? 'received' : 'open';
            return {
                id: 'bug_' + d.id, submissionType: 'bug', title: (d.issue ? 'Bug #' + d.issue : 'Bug report') + ' · ' + pageName(norm(d.page)).replace(/^\S+ /, ''),
                status: st, score: 0, adminBonus: 0, noDelete: true, timestamp: stamp(d.closedAtMs || at),
                metadata: { page: norm(d.page), issue: d.issue || null, dup: !!d.dup, sentAt: at, closedAt: d.closedAtMs || 0 }
            };
        });
    }
    function pillHtml(s) {
        var U = window.uiText || function (en) { return String(en).split('|')[0]; };
        if (s.status === 'fixed') return '<span class="hl-pill hl-rep">✓ ' + U('Fixed|แก้แล้ว|수정 완료') + '</span>';
        if (s.status === 'closed') return '<span class="hl-pill">' + U('Closed|ปิดแล้ว|종료') + '</span>';
        if (s.status === 'received') return '<span class="hl-pill">' + U('Received|ได้รับแล้ว|접수') + '</span>';
        return '<span class="hl-pill">' + U('Open|รอแก้|처리 대기') + '</span>';
    }
    function detailHtml(s) {
        var m = s.metadata || {}, when = typeof formatThaiDate === 'function' ? formatThaiDate(stamp(m.sentAt), { time: true }) : new Date(m.sentAt).toLocaleString();
        var link = m.issue ? ' · <a href="https://github.com/mlpditto/INTERN-PORT/issues/' + Number(m.issue) + '" target="_blank" rel="noopener noreferrer">#' + Number(m.issue) + ' ↗</a>' : '';
        return '<div class="hl-msg"><div class="hl-msg-tx">🐞 ' + esc(pageName(m.page)) + (m.dup ? ' · ➕' : '') + link + '</div><small class="hl-msg-mt">' + esc(when) + '</small></div>';
    }
    function refresh() {
        var s = JSON.stringify(docs.map(function (d) { return d.id + ':' + d.status + ':' + d.issue + ':' + !!d.fixed; }));
        if (s === sig) return; sig = s;
        if (typeof renderUnifiedHistory === 'function' && document.getElementById('unified-timeline')) { try { renderUnifiedHistory(); } catch (e) { /* not ready */ } }
    }
    function listen() {
        if (unsub || !window.db) return;
        var ready = typeof ensureFirebaseAuthReady === 'function' ? ensureFirebaseAuthReady(10000) : Promise.resolve(me());
        Promise.resolve(ready).then(function (u) {
            if (!u || unsub) return;
            unsub = window.db.collection('bug_status').where('authUid', '==', u.uid).onSnapshot(function (snap) {
                docs = snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }); refresh();
            }, function (e) { console.warn('bug status:', e && e.message); });
        }).catch(function (e) { console.warn('bug status:', e && e.message); });
    }

    window.openBugReport = open;
    window.closeBugReport = close;
    window.bugReport = {
        open: open, close: close, tourButton: tourButton, historyItems: historyItems, pillHtml: pillHtml, detailHtml: detailHtml,
        onUserDoc: function () { if (!armed) { armed = true; setTimeout(listen, 1500); } },
        _errors: function () { return errs.slice(); }, _state: function () { return S; }
    };
})();
