/* 📍 Find a lost phone guide — V101.560 (owner 2026-12-19 "Find a lost phone" in Settings next to 📌).
   Opened by the 📍 button in Settings (openLostPhone). Slide-up sheet; iPhone / iPad show 🍎 iPhone, Android shows 🤖 Android,
   a computer starts on 🍎 iPhone and the chips switch by hand. Text is only the owner-approved lost-phone-article-draft.md (v3, 19 Dec 2026):
   English bold on top, Thai grey below, Korean in data-kr-* attributes. The green button opens the finder page (inside LINE through
   liff.openWindow external, like home-tip.js); 📋 copies the same address. No Firestore, no network call of its own.
   V101.561 (owner 2026-12-19 "ไทยขึ้นตลอด"): the overlay carries .lang-no-toggle, so lang-toggle.js leaves its Thai alone and the
   Thai line shows under the English in EN mode too (the app starts in EN and hides wrapped .lang-th). Korean stays in data-kr-*. */
(function () {
    'use strict';
    var LINK = {
        ios: 'https://www.icloud.com/find',
        android: 'https://www.google.com/android/find'
    };
    var OPEN = {
        ios: { label: 'Open icloud.com/find ↗', th: 'เปิด icloud.com/find', kr: 'icloud.com/find 접속' },
        android: { label: 'Open google.com/android/find ↗', th: 'เปิด google.com/android/find', kr: 'google.com/android/find 접속' }
    };
    var CHIP = { ios: '🍎 iPhone', android: '🤖 Android' };
    var STEPS = {
        ios: [
            {
                en: "On another device, go to <b>icloud.com/find</b>. Sign in with the lost phone's Apple Account. Tap <b>Find Devices</b> to skip the 2-step code.",
                th: 'ใช้เครื่องอื่นเข้า <b>icloud.com/find</b> ล็อกอิน Apple Account เครื่องที่หาย กด <b>Find Devices</b> เพื่อข้ามรหัส 2 ชั้น',
                ko: '다른 기기에서 icloud.com/find 접속. 분실한 폰의 Apple 계정으로 로그인. Find Devices를 누르면 2단계 인증 코드를 건너뛸 수 있음'
            },
            {
                en: 'Pick the phone and see where it is on the map.',
                th: 'เลือกเครื่อง ดูพิกัดบนแผนที่',
                ko: '기기를 골라 지도에서 위치 확인'
            },
            {
                en: 'Tap <b>Mark As Lost</b>. It locks with the passcode. Your message and number show on the Lock Screen. Apple Pay is paused.',
                th: 'กด <b>Mark As Lost</b> เครื่องล็อกด้วยรหัสผ่าน ข้อความ + เบอร์ขึ้นบนจอล็อก Apple Pay หยุดใช้ชั่วคราว',
                ko: 'Mark As Lost 누르기. 암호로 잠기고, 메시지와 전화번호가 잠금 화면에 표시. Apple Pay 사용 일시 중지'
            },
            {
                en: 'When you are close, tap <b>Play Sound</b>. It rings for about 2 minutes, even on silent. If the phone is offline, it rings when it reconnects.',
                th: 'พออยู่ใกล้เครื่อง กด <b>Play Sound</b> ดังราว 2 นาที แม้ปิดเสียงไว้ ถ้าออฟไลน์ จะดังเมื่อกลับมาต่อเน็ต',
                ko: '가까이 가면 Play Sound 누르기. 무음이어도 약 2분간 울림. 오프라인이면 다시 연결될 때 울림'
            }
        ],
        android: [
            {
                en: "Go to <b>google.com/android/find</b>. Sign in with the lost phone's Google Account.",
                th: 'เข้า <b>google.com/android/find</b> ล็อกอินบัญชี Google ของเครื่องที่หาย',
                ko: 'google.com/android/find 접속. 분실한 폰의 Google 계정으로 로그인'
            },
            {
                en: 'See where it is (or its last known place).',
                th: 'ดูพิกัด (หรือตำแหน่งล่าสุด)',
                ko: '위치(또는 마지막 위치) 확인'
            },
            {
                en: 'Tap <b>Mark as lost</b>. It locks with your PIN.',
                th: 'กด <b>Mark as lost</b> เครื่องจะล็อกด้วย PIN',
                ko: 'Mark as lost 누르기 — PIN으로 잠김'
            },
            {
                en: 'Tap <b>Play sound</b>. It rings at full volume for 5 minutes, even on silent. The phone must be on and online.',
                th: 'กด <b>Play sound</b> ดังเต็มที่ 5 นาที แม้ตั้งเงียบหรือสั่น เครื่องต้องเปิดอยู่และต่อเน็ต',
                ko: 'Play sound 누르기. 무음·진동 모드여도 5분간 최대 음량으로 울림. 폰이 켜져 있고 인터넷에 연결돼야 함'
            }
        ]
    };
    var NOW = {
        ios: [
            { en: 'iPhone: turn on Find My and <b>Send Last Location</b>.', th: 'iPhone: เปิด Find My + <b>Send Last Location</b>', ko: 'iPhone: 나의 찾기와 Send Last Location 켜기' },
            { en: 'Android: check that Find Hub is on.', th: 'Android: เช็กว่าเปิด Find Hub ไว้', ko: 'Android: Find Hub가 켜져 있는지 확인' },
            { en: 'Remember your Apple / Google password.', th: 'จำรหัสผ่าน Apple / Google ให้ได้', ko: 'Apple / Google 비밀번호 기억해 두기' }
        ],
        android: [
            { en: 'iPhone: turn on Find My and <b>Send Last Location</b>.', th: 'iPhone: เปิด Find My + <b>Send Last Location</b>', ko: 'iPhone: 나의 찾기와 Send Last Location 켜기' },
            { en: 'Android: check that Find Hub is on.', th: 'Android: เช็กว่าเปิด Find Hub ไว้', ko: 'Android: Find Hub가 켜져 있는지 확인' },
            { en: 'Remember your Apple / Google password.', th: 'จำรหัสผ่าน Apple / Google ให้ได้', ko: 'Apple / Google 비밀번호 기억해 두기' }
        ]
    };
    var SOURCES = [
        ['https://support.apple.com/guide/icloud/play-a-sound-on-a-device-mmfc0f19b5/icloud', 'Apple — Play a sound on a device (iCloud.com)'],
        ['https://support.apple.com/guide/icloud/use-lost-mode-mmfc0f0165/icloud', 'Apple — Use Lost Mode (iCloud.com)'],
        ['https://support.apple.com/guide/icloud/locate-a-device-mmfc0f2442/icloud', 'Apple — Locate a device (iCloud.com)'],
        ['https://support.apple.com/en-us/104978', 'Apple — Use Find My to locate your lost Apple device or AirTag'],
        ['https://support.google.com/android/answer/6160491', 'Google — Find, secure, or erase a lost Android device']
    ];

    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function plain(s) { return String(s).replace(/<[^>]+>/g, ''); }
    function ua() { return navigator.userAgent || ''; }
    function isIOS() { return /iPhone|iPad|iPod/.test(ua()) || (/Macintosh/.test(ua()) && navigator.maxTouchPoints > 1); }   // iPadOS reports a Mac
    function isAndroid() { return /Android/.test(ua()); }
    function device() { return isAndroid() ? 'android' : 'ios'; }   // iPhone and a computer both start on 🍎 iPhone

    var css = '#lostPhoneOverlay{position:fixed;inset:0;z-index:150000;background:rgba(15,23,42,.55);display:none;align-items:flex-end;justify-content:center}' +
        '#lostPhoneOverlay.open{display:flex}' +
        '#lostPhoneOverlay .lp-box{background:var(--bg-card,#fff);color:var(--text-main,#1e293b);width:100%;max-width:520px;max-height:calc(100vh - 24px);overflow-y:auto;border-radius:22px 22px 0 0;box-shadow:0 -12px 50px rgba(15,23,42,.3);padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));box-sizing:border-box;font-size:15px;line-height:1.45;animation:lpSheetUp .24s cubic-bezier(.2,.8,.2,1)}' +
        '@keyframes lpSheetUp{from{transform:translateY(28px);opacity:.55}to{transform:none;opacity:1}}' +
        '@media (prefers-reduced-motion:reduce){#lostPhoneOverlay .lp-box{animation:none}}' +
        '@media (min-width:768px){#lostPhoneOverlay{align-items:center;padding:20px}#lostPhoneOverlay .lp-box{border-radius:22px;max-height:calc(100vh - 40px)}}' +
        '#lostPhoneOverlay .lp-head{display:flex;align-items:center;gap:8px}' +
        '#lostPhoneOverlay h3{flex:1;margin:0;font-size:1.12em;font-weight:900;letter-spacing:-.01em}' +
        '#lostPhoneOverlay .lp-x{width:36px;height:36px;min-height:0;margin:0;padding:0;border:0;border-radius:50%;background:transparent;color:var(--text-sub,#64748b);font-size:20px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}' +
        '#lostPhoneOverlay .lp-sub{margin:2px 0 12px;color:var(--text-sub,#64748b);font-size:.86em}' +
        '#lostPhoneOverlay .lp-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}' +
        '#lostPhoneOverlay .lp-chip{width:auto;min-height:36px;margin:0;border:1px solid var(--border-color,#e2e8f0);background:transparent;color:var(--text-sub,#64748b);border-radius:999px;padding:6px 13px;font-family:inherit;font-weight:800;font-size:.84em;cursor:pointer;white-space:nowrap}' +
        '#lostPhoneOverlay .lp-chip[aria-pressed="true"]{background:var(--primary,#4361ee);border-color:var(--primary,#4361ee);color:#fff}' +
        '#lostPhoneOverlay ol#lp-steps{margin:0;padding:0;list-style:none;counter-reset:lp}' +
        '#lostPhoneOverlay #lp-steps li{counter-increment:lp;position:relative;padding:8px 0 8px 36px;border-bottom:1px dashed var(--border-color,#e2e8f0);font-size:.92em;line-height:1.42}' +
        '#lostPhoneOverlay #lp-steps li::before{content:counter(lp);position:absolute;left:0;top:8px;width:26px;height:26px;border-radius:50%;background:var(--primary,#4361ee);color:#fff;font-weight:900;display:flex;align-items:center;justify-content:center;font-size:.85em}' +
        '#lostPhoneOverlay .lp-en{font-weight:700;color:var(--text-main,#1e293b)}' +
        '#lostPhoneOverlay .lp-en b{font-weight:900}' +
        '#lostPhoneOverlay li small{display:block;color:var(--text-sub,#64748b);font-size:.92em;margin-top:2px;font-weight:500}' +
        '#lostPhoneOverlay .lp-now{margin-top:12px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:14px;padding:10px 12px;color:#065f46;font-size:.9em}' +
        '#lostPhoneOverlay .lp-now-h{display:block;font-weight:900}' +
        '#lostPhoneOverlay .lp-now-th{display:block;color:#047857;font-size:.92em;font-weight:600;margin-bottom:4px}' +
        '#lostPhoneOverlay .lp-now ul{margin:4px 0 0;padding-left:18px}' +
        '#lostPhoneOverlay .lp-now li{margin:4px 0;line-height:1.4}' +
        '#lostPhoneOverlay .lp-now .lp-en{color:#065f46}' +
        '#lostPhoneOverlay .lp-now li small{color:#047857}' +
        '#lostPhoneOverlay .lp-acts{display:flex;gap:8px;margin-top:12px;align-items:stretch}' +
        '#lostPhoneOverlay #lp-open{flex:1;min-width:0;min-height:46px;margin:0;border:0;border-radius:12px;background:#06c755;color:#fff;font-family:inherit;font-weight:900;font-size:.95em;padding:8px 12px;cursor:pointer;white-space:normal;overflow-wrap:anywhere;line-height:1.25}' +
        '#lostPhoneOverlay #lp-open:active{background:#05a948}' +
        '#lostPhoneOverlay #lp-copy{flex:0 0 46px;width:46px;height:46px;min-height:46px;margin:0;padding:0;border:1px solid var(--border-color,#e2e8f0);border-radius:12px;background:#f8fafc;color:var(--text-main,#1e293b);font-size:1.15em;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}' +
        '#lostPhoneOverlay .lp-src{margin:11px 0 0;font-size:.74em;line-height:1.55;color:var(--text-sub,#64748b);border-top:1px solid var(--border-color,#e2e8f0);padding-top:8px}' +
        '#lostPhoneOverlay .lp-src a{color:#4361ee;text-decoration:underline;text-underline-offset:2px}';

    var overlay = null, cur = device();
    function render() {
        var box = overlay.querySelector('.lp-box'), op = OPEN[cur];
        var h = '<div class="lp-head"><h3 title="Find a lost phone" data-th-title="ตามหามือถือหาย" data-kr-title="분실 휴대폰 찾기">📍 Find a lost phone</h3>' +
            '<button type="button" class="lp-x" aria-label="Close" title="Close" data-th-title="ปิด" data-kr-title="닫기">✕</button></div>' +
            '<p class="lp-sub" title="Lost your phone? Make it ring, even on silent" data-kr-title="휴대폰 분실? 무음이어도 울리게">มือถือหาย? สั่งดังได้แม้ปิดเสียง</p>' +
            '<div class="lp-chips" role="group" aria-label="Phone system">' +
            ['ios', 'android'].map(function (k) {
                return '<button type="button" class="lp-chip" data-k="' + k + '" aria-pressed="' + (k === cur) + '">' + CHIP[k] + '</button>';
            }).join('') + '</div>';
        h += '<ol id="lp-steps">' + STEPS[cur].map(function (s) {
            return '<li title="' + esc(plain(s.en)) + '" data-kr-title="' + esc(s.ko) + '"><span class="lp-en">' + s.en + '</span><small>' + s.th + '</small></li>';
        }).join('') + '</ol>';
        h += '<div class="lp-now" title="Do it now, before you lose it" data-th-title="ทำไว้ตอนนี้ ก่อนเครื่องหาย" data-kr-title="잃어버리기 전에 지금 하기">' +
            '<b class="lp-now-h">✅ Do it now, before you lose it</b><span class="lp-now-th">ทำไว้ตอนนี้ ก่อนเครื่องหาย</span><ul>' +
            NOW[cur].map(function (s) {
                return '<li title="' + esc(plain(s.en)) + '" data-kr-title="' + esc(s.ko) + '"><span class="lp-en">' + s.en + '</span><small>' + s.th + '</small></li>';
            }).join('') + '</ul></div>';
        h += '<div class="lp-acts"><button type="button" id="lp-open" title="' + esc(op.label) + '" data-th-title="' + esc(op.th) + '" data-kr-title="' + esc(op.kr) + '">' + esc(op.label) + '</button>' +
            '<button type="button" id="lp-copy" title="Copy link" data-th-title="คัดลอกลิงก์" data-kr-title="링크 복사" aria-label="Copy link">📋</button></div>';
        h += '<p class="lp-src" title="Sources: Apple Support · Google Android Help" data-kr-title="출처: Apple Support · Google Android Help"><span>Sources:</span> ' +
            '<a href="' + SOURCES[0][0] + '" target="_blank" rel="noopener noreferrer" title="' + SOURCES[0][1] + '">Apple Support</a> (Play a sound · ' +
            '<a href="' + SOURCES[1][0] + '" target="_blank" rel="noopener noreferrer" title="' + SOURCES[1][1] + '">Lost Mode</a> · ' +
            '<a href="' + SOURCES[2][0] + '" target="_blank" rel="noopener noreferrer" title="' + SOURCES[2][1] + '">Locate a device</a> · ' +
            '<a href="' + SOURCES[3][0] + '" target="_blank" rel="noopener noreferrer" title="' + SOURCES[3][1] + '">Find My (lost device)</a>) · ' +
            '<a href="' + SOURCES[4][0] + '" target="_blank" rel="noopener noreferrer" title="' + SOURCES[4][1] + '">Google Android Help</a></p>';
        box.innerHTML = h;
    }
    function copy() {
        var btn = overlay.querySelector('#lp-copy'), val = LINK[cur];
        var ok = function () {
            if (!btn.isConnected) return;
            btn.textContent = '✓';
            setTimeout(function () { if (btn.isConnected) btn.textContent = '📋'; }, 1800);
        };
        var fallback = function () {
            var ta = document.createElement('textarea');
            ta.value = val; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select();
            try { document.execCommand('copy'); ok(); } catch (_) { /* user copies by hand */ }
            ta.remove();
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(val).then(ok, fallback);
        else fallback();
    }
    function openOut() {
        var url = LINK[cur];
        try {
            if (window.liff && liff.isInClient && liff.isInClient()) { liff.openWindow({ url: url, external: true }); return; }
        } catch (_) { /* fall through */ }
        window.open(url, '_blank', 'noopener');
    }
    function close() { if (overlay) overlay.classList.remove('open'); }
    function open() {
        if (!overlay) {
            var st = document.createElement('style'); st.id = 'lostPhoneStyle'; st.textContent = css; document.head.appendChild(st);
            overlay = document.createElement('div'); overlay.id = 'lostPhoneOverlay'; overlay.className = 'lang-no-toggle';   // V101.561 Thai always shown
            overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', 'Find a lost phone');
            overlay.innerHTML = '<div class="lp-box"></div>';
            overlay.addEventListener('click', function (e) {
                var t = e.target;
                if (t === overlay || t.closest('.lp-x')) close();
                else if (t.closest('.lp-chip')) { cur = t.closest('.lp-chip').dataset.k; render(); }
                else if (t.closest('#lp-open')) openOut();
                else if (t.closest('#lp-copy')) copy();
            });
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay.classList.contains('open')) close(); });
            document.body.appendChild(overlay);
        }
        cur = device(); render(); overlay.classList.add('open');
    }
    window.openLostPhone = open;
    window.closeLostPhone = close;
})();
