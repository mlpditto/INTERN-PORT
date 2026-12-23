/* V102.758 — Nika Dashboard Hybrid V2 (public/nika-dashboard-v2.js)
   Renders the approved Hybrid V2 Dashboard inside #nika-dash-v2 (top of #tab-sidequest), wired to real
   INTERN-PORT data: quizzesData + quiz_feedback (Up next), profile_change_logs + _meta/profile_log_reviews
   (Profile edits review), game_plays 21-day analytics, game-patch-notes.json, zine_issues, and
   line_usage/{YYYY-MM} (LINE quota).
   Zero innerHTML with untrusted data (DOM API / textContent only), zero inline event handlers,
   >= 44px touch targets, Esc + backdrop/outside close with focus return. */
(function () {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var BKK_MS = 7 * 3600e3;
  var DAY_MS = 864e5;
  var TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var TH_D = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  var LS_DRAFTS = 'nika_v2_quiz_drafts';
  var LS_REVIEWS = 'nika_v2_profile_reviews';

  // Real game catalog (matches game-admin.js + snap from game-patch-notes.json)
  var GAMES_META = [
    { id: 'count', icon: '🧊', name: 'Count Fast', th: 'นับไว', noteKey: 'count' },
    { id: 'secret', icon: '🔢', name: 'Secret number', th: 'เลขลับ', noteKey: 'sn' },
    { id: 'secretOn', icon: '🔢🌐', name: 'Secret number online', th: 'เลขลับ หลายคน', noteKey: null },
    { id: 'bw', icon: '⚫', name: 'Shadow tiles', th: 'ไพ่เงา', noteKey: 'bw' },
    { id: 'rock13', icon: '🪨', name: 'Carry 13', th: 'Carry 13', noteKey: 'r13' },
    { id: 'cereal', icon: '🥣', name: 'Cereal', th: 'Cereal', noteKey: 'cereal' },
    { id: 'spot', icon: '🪞', name: 'Memory Fracture', th: 'Memory Fracture', noteKey: 'spot' },
    { id: 'wolf', icon: '🐺', name: 'Werewolf', th: 'มนุษย์หมาป่า', noteKey: 'wolf' },
    { id: 'midnight', icon: '🌙', name: 'Midnight Market', th: 'ตลาดเที่ยงคืน', noteKey: 'mm' },
    { id: 'sealed', icon: '💰', name: 'Sealed Bid', th: 'ประมูลลับ', noteKey: 'sb' },
    { id: 'liar', icon: '🃏', name: "Liar's Ledger", th: 'ไลเออร์ เลดเจอร์', noteKey: 'liar' },
    { id: 'grid', icon: '♟', name: 'Blind Grid', th: 'ตารางลับ', noteKey: 'grid' },
    { id: 'house', icon: '🎲', name: 'House Rule', th: 'กฎบ้าน', noteKey: 'house' },
    { id: 'escape', icon: '🔦', name: 'Half-Lit Room', th: 'ห้องครึ่งแสง', noteKey: 'esc' },
    { id: 'party', icon: '🎪', name: 'Party Night', th: 'ปาร์ตี้ไนท์', noteKey: 'party' },
    { id: 'signal', icon: '📈', name: 'Signal Market', th: 'ตลาดหุ้นกฎลับ', noteKey: 'signal' },
    { id: 'mosaic', icon: '◈', name: 'Mosaic Auction', th: 'โมเสกประมูล', noteKey: 'mosaic' },
    { id: 'tide', icon: '⛵', name: 'Tide Vault', th: 'ห้องนิรภัยน้ำขึ้น', noteKey: 'tide' },
    { id: 'fume', icon: '🧪', name: 'Fume Hall', th: 'ห้องแล็บแก๊สรั่ว', noteKey: 'fume' },
    { id: 'karaoke', icon: '🎤', name: 'KARA-O', th: 'คาราโอเกะยา', noteKey: 'karaoke' },
    { id: 'snap', icon: '💊', name: 'Label Snap', th: 'Label Snap', noteKey: 'snap' }
  ];

  var NOTE_KEY_TO_GAME = {};
  GAMES_META.forEach(function (g) { if (g.noteKey) NOTE_KEY_TO_GAME[g.noteKey] = g.id; });

  var ST = {
    create: { label: 'ยังไม่มีควิซ', cls: 'c-create', act: 'สร้าง', ic: 'plus' },
    draft: { label: 'ร่าง (ในเครื่อง)', cls: 'c-draft', act: 'เปิดฟอร์มสร้าง', ic: 'pen' },
    ready: { label: 'พร้อมเปิด', cls: 'c-ready', act: 'เปิดควิซ', ic: 'play' },
    live: { label: 'เปิดอยู่', cls: 'c-live', act: 'ดูควิซ', ic: 'eye' }
  };

  var ACTOR = {
    human: { label: 'แอดมินยืนยันแล้ว', cls: 'c-human', ic: 'user' },
    system: { label: 'ระบบยืนยันแล้ว', cls: 'c-system', ic: 'bot' },
    owner: { label: 'เจ้าของบัญชียืนยันแล้ว', cls: 'c-owner', ic: 'check' },
    unknown: { label: 'ยังไม่ทราบผู้แก้', cls: 'c-unknown', ic: 'help' }
  };

  var LINE_TAG_TH = {
    notifyQuizDigest: 'สรุปควิซรายวัน (Digest)',
    notifyQuizDigestManual: 'ส่งสรุปด้วยมือ (Manual)',
    notifyQuizSubmitted: 'แจ้งเตือนส่งควิซ (Milestone)',
    notifyAdminOnNewCase: 'แจ้งเคสใหม่ถึงแอดมิน',
    notifyQuizReminder: 'เตือนทำควิซ',
    quizDeadlineGroup: 'เตือนใกล้ปิดควิซ (กลุ่ม)',
    quizDeadlineDM: 'เตือนใกล้ปิดควิซ (1:1)',
    floodAlert: 'แจ้งเตือนน้ำท่วม'
  };

  /* ---------- pure helpers ---------- */
  function tsMs(v) {
    if (!v) return 0;
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (typeof v.toMillis === 'function') return v.toMillis();
    if (typeof v.seconds === 'number') return v.seconds * 1000;
    var parsed = Date.parse(v);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFC').replace(/\s+/g, ' ').trim();
  }

  function bkkParts(msVal) {
    var d = new Date(msVal + BKK_MS);
    var y = d.getUTCFullYear();
    var m = d.getUTCMonth();
    var day = d.getUTCDate();
    var dow = d.getUTCDay();
    var hh = String(d.getUTCHours()).padStart(2, '0');
    var mm = String(d.getUTCMinutes()).padStart(2, '0');
    var ss = String(d.getUTCSeconds()).padStart(2, '0');
    var key = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
    return { y: y, m: m, d: day, dow: dow, key: key, hhmm: hh + ':' + mm, hhmmss: hh + ':' + mm + ':' + ss };
  }

  function bkkMidnightMs(msVal) {
    var p = bkkParts(msVal);
    return Date.UTC(p.y, p.m, p.d) - BKK_MS;
  }

  function bkkDaysAgo(n, nowMs) {
    var mid = bkkMidnightMs(nowMs);
    return bkkParts(mid - n * DAY_MS);
  }

  function fmtParts(p) {
    return p.d + ' ' + TH_M[p.m] + ' ' + String(p.y + 543).slice(-2);
  }

  function fmtDateStr(str) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ''));
    if (!m) return String(str || '');
    var y = Number(m[1]), mo = Number(m[2]) - 1, day = Number(m[3]);
    if (mo < 0 || mo > 11) return String(str);
    return day + ' ' + TH_M[mo] + ' ' + String(y + 543).slice(-2) + ' (พ.ศ. ' + (y + 543) + ')';
  }

  function fmtMin(v) {
    if (!v || v <= 0) return '0';
    if (v < 10) return (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '');
    return Math.round(v).toLocaleString('th-TH');
  }

  function readLS(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) { return fallback; }
  }

  function writeLS(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) { /* ignore private mode */ }
  }

  function el(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = String(v);
        else n.setAttribute(k, v === true ? '' : String(v));
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var kid = arguments[i];
      if (Array.isArray(kid)) {
        kid.forEach(function (x) { if (x != null && x !== false) n.append(typeof x === 'object' ? x : document.createTextNode(String(x))); });
      } else if (kid != null && kid !== false) {
        n.append(typeof kid === 'object' ? kid : document.createTextNode(String(kid)));
      }
    }
    return n;
  }

  function icon(name, cls) {
    var s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('class', 'ndv2-icon' + (cls ? ' ' + cls : ''));
    s.setAttribute('aria-hidden', 'true');
    var u = document.createElementNS(SVGNS, 'use');
    u.setAttribute('href', '#ndv2-i-' + name);
    s.append(u);
    return s;
  }

  function chip(cls, text, ic) {
    return el('span', { class: 'ndv2-chip' + (cls ? ' ' + cls : '') }, ic ? icon(ic) : null, text);
  }

  /* ---------- pure data builders (exported for unit + browser QA) ---------- */
  /** Build unified Up next queue items from real quizzesData, upNextBuild output, and local drafts.
      Preserves every requested topic/quiz, fixes "ยังไม่เคยเปิด" so it never excludes requested never-opened quizzes,
      and sorts ready-to-open quizzes first. */
  function buildUpNextItems(quizzesData, feedback, ai, drafts) {
    var quizzes = Array.isArray(quizzesData) ? quizzesData : [];
    var titled = quizzes.filter(function (q) { return q && q.isPoll !== true && q.isTemplate !== true && q.isHistoryRevision !== true && norm(q.title); });
    var byId = {};
    titled.forEach(function (q) { byId[q.id] = q; });

    var built = typeof window.upNextBuild === 'function'
      ? window.upNextBuild(titled, feedback, ai)
      : { asked: [], fresh: titled.filter(function (q) { return q.isActive !== true; }).map(function (q) { return { kind: 'fresh', id: q.id, title: q.title, n: 0, cap: '' }; }), all: [] };

    var items = [];
    var seenQuizIds = {};
    var seenNormTitles = {};

    var draftList = Array.isArray(drafts) ? drafts : [];
    var draftByNorm = {};
    draftList.forEach(function (d) {
      if (d && norm(d.title)) draftByNorm[norm(d.title)] = d;
    });

    // 1. All intern-requested items (req = inactive quiz, topic = no quiz yet, live = active quiz)
    (built.asked || []).forEach(function (x, idx) {
      if (x.kind === 'topic') {
        var nk = norm(x.title);
        var matchedDraft = draftByNorm[nk];
        seenNormTitles[nk] = true;
        items.push({
          id: matchedDraft ? matchedDraft.id : ('topic-' + idx + '-' + nk.slice(0, 16)),
          quizId: null,
          title: x.title,
          group: matchedDraft ? (matchedDraft.group || 'ร่างในเครื่อง') : 'คำขออินเทิร์น',
          requests: Number(x.n) || 0,
          status: matchedDraft ? 'draft' : 'create',
          opened: false,
          cap: x.cap || '',
          rel: Array.isArray(x.rel) ? x.rel : [],
          also: []
        });
        return;
      }
      var q = byId[x.id];
      if (!q || seenQuizIds[q.id]) return;
      seenQuizIds[q.id] = true;
      seenNormTitles[norm(q.title)] = true;
      var isLive = q.isActive === true;
      var opened = isLive || tsMs(q.lastLiveAt) > 0;
      items.push({
        id: 'q-' + q.id,
        quizId: q.id,
        title: q.title,
        group: q.system || q.targetGroup || 'Public',
        requests: Number(x.n) || 0,
        status: isLive ? 'live' : 'ready',
        opened: opened,
        cap: x.cap || '',
        rel: [],
        also: Array.isArray(x.also) ? x.also : []
      });
    });

    // 2. Local drafts that did not bind to an existing topic or real quiz
    draftList.forEach(function (d) {
      if (!d || !norm(d.title)) return;
      var nk = norm(d.title);
      if (seenNormTitles[nk]) return;
      // Auto-reconcile if a real quiz with same title already exists
      var real = titled.find(function (q) { return norm(q.title) === nk; });
      if (real) return;
      seenNormTitles[nk] = true;
      items.push({
        id: d.id,
        quizId: null,
        title: d.title,
        group: d.group || 'ร่างใหม่',
        requests: 0,
        status: 'draft',
        opened: false,
        cap: '',
        rel: [],
        also: []
      });
    });

    // 3. Inactive never-opened quizzes not yet listed (cap at 10 fresh so queue stays focused; ready-to-open)
    var freshPool = (built.fresh || []).filter(function (x) { return x && x.id && !seenQuizIds[x.id]; });
    var freshAdded = 0;
    freshPool.forEach(function (x) {
      if (freshAdded >= 10) return;
      var q = byId[x.id];
      if (!q) return;
      var opened = q.isActive === true || tsMs(q.lastLiveAt) > 0;
      // Prioritize truly never-opened quizzes, plus fill up to 5 total ready if needed
      if (opened && items.filter(function (it) { return it.status === 'ready'; }).length >= 5) return;
      seenQuizIds[q.id] = true;
      seenNormTitles[norm(q.title)] = true;
      freshAdded++;
      items.push({
        id: 'q-' + q.id,
        quizId: q.id,
        title: q.title,
        group: q.system || q.targetGroup || 'Public',
        requests: 0,
        status: 'ready',
        opened: opened,
        cap: '',
        rel: [],
        also: []
      });
    });

    return items;
  }

  function needsCreation(q) {
    return q.status === 'create' || q.status === 'draft';
  }

  function filterUpNext(items, filterKey) {
    var byReqTitle = function (a, b) { return (b.requests - a.requests) || a.title.localeCompare(b.title, 'th'); };
    if (filterKey === 'create') return items.filter(needsCreation).sort(byReqTitle);
    if (filterKey === 'asked') {
      return items.filter(function (q) { return q.requests > 0; }).sort(byReqTitle);
    }
    if (filterKey === 'new') {
      // Never-opened quizzes & drafts regardless of whether they have requests!
      return items.filter(function (q) { return q.status !== 'create' && !q.opened; })
        .sort(function (a, b) {
          return (a.status === 'ready' ? 0 : 1) - (b.status === 'ready' ? 0 : 1) || byReqTitle(a, b);
        });
    }
    var ready = items.filter(function (q) { return q.status === 'ready'; }).sort(byReqTitle);
    var rest = items.filter(function (q) { return q.status !== 'ready'; }).sort(byReqTitle);
    return ready.concat(rest);
  }

  /** Classify a profile_change_logs doc into Hybrid V2 actor groups.
      A Google service-account editorUid is a scheduled job (applyCheckinDecay / syncInternHours):
      logs written before functions/profile-log.js learned this kept editorType 'unknown'. */
  var SA_RE = /^[a-z0-9-]+@[a-z0-9-]+(\.iam)?\.gserviceaccount\.com$/i;
  function classifyActor(doc) {
    if (SA_RE.test(String((doc && doc.editorUid) || ''))) return 'system';
    var et = String((doc && doc.editorType) || 'unknown');
    var sus = !!(doc && doc.suspicious);
    var verified = !!(doc && doc.editorVerified);
    if (sus || et === 'unknown' || (et === 'anonymous' && !verified)) return 'unknown';
    if (et === 'admin') return 'human';
    if (et === 'server') return 'system';
    return 'owner';
  }

  function valShort(v) {
    if (v == null || v === '') return '—';
    var s = String(v);
    return s.length > 80 ? s.slice(0, 79) + '…' : s;
  }

  function isReviewedEntry(entry) {
    if (!entry) return false;
    if (entry === true) return true;
    if (typeof entry === 'object') return entry.reviewed !== false;
    return false;
  }

  /** Group repeated profile edits of the same person on the same Bangkok day + same actor category. */
  function buildProfileGroups(rawLogs, reviewedMap, nowMs) {
    var logs = Array.isArray(rawLogs) ? rawLogs : [];
    var rev = reviewedMap || {};
    var todayMid = bkkMidnightMs(nowMs);

    // Sort oldest -> newest so first.before -> last.after is accurate
    var sorted = logs.slice().sort(function (a, b) { return tsMs(a.at) - tsMs(b.at); });
    var map = new Map();

    sorted.forEach(function (r, idx) {
      if (!r) return;
      var id = String(r.id || ('log-' + idx + '-' + tsMs(r.at)));
      var atMs = tsMs(r.at);
      var p = bkkParts(atMs || nowMs);
      var actorType = classifyActor(r);
      var uid = String(r.userId || r.targetName || 'unknown');
      var key = uid + '|' + p.key + '|' + actorType;
      var dayDiff = Math.max(0, Math.round((todayMid - bkkMidnightMs(atMs || nowMs)) / DAY_MS));

      var g = map.get(key);
      if (!g) {
        g = {
          id: key.replace(/[^a-zA-Z0-9_-]/g, '_'),
          userId: uid,
          target: String(r.targetName || r.userId || '(ไม่ระบุชื่อ)'),
          actorType: actorType,
          actor: String(r.editorName || r.editorUid || (actorType === 'system' ? 'ระบบอัตโนมัติ' : 'ไม่มีข้อมูลผู้แก้')),
          day: dayDiff,
          dayParts: p,
          time: p.hhmm,
          latestAt: atMs,
          count: 0,
          logIds: [],
          fieldsMap: {},
          fieldOrder: [],
          evidence: [],
          reasons: []
        };
        map.set(key, g);
      }

      g.count++;
      g.logIds.push(id);
      if (atMs >= g.latestAt) {
        g.latestAt = atMs;
        g.time = p.hhmm;
        if (r.targetName) g.target = String(r.targetName);
        if (r.editorName) g.actor = String(r.editorName);
      }

      var chs = Array.isArray(r.changes) ? r.changes : [];
      var chText = chs.map(function (c) {
        var f = String((c && c.field) || '?');
        if (!g.fieldsMap[f]) {
          g.fieldsMap[f] = { field: f, from: valShort(c.before), to: valShort(c.after) };
          g.fieldOrder.push(f);
        } else {
          g.fieldsMap[f].to = valShort(c.after);
        }
        return f + ': ' + valShort(c.before) + ' → ' + valShort(c.after);
      }).join('; ');

      (Array.isArray(r.reasons) ? r.reasons : []).forEach(function (rs) {
        if (rs && g.reasons.indexOf(rs) < 0) g.reasons.push(rs);
      });

      var evParts = [
        p.hhmmss,
        'type=' + String(r.editorType || 'unknown'),
        'editor=' + String(r.editorName || r.editorUid || 'none')
      ];
      if (r.editorUid) evParts.push('uid=' + String(r.editorUid));
      if (r.editorLinkUserId) evParts.push('link=' + String(r.editorLinkUserId));
      if (Array.isArray(r.reasons) && r.reasons.length) evParts.push('เหตุผล: ' + r.reasons.join(', '));
      if (chText) evParts.push(chText);
      g.evidence.push(evParts.join(' · '));
    });

    var groups = [];
    map.forEach(function (g) {
      g.reviewed = g.logIds.length > 0 && g.logIds.every(function (lid) { return isReviewedEntry(rev[lid]); });
      g.fields = g.fieldOrder.map(function (f) { return g.fieldsMap[f]; });
      g.fieldSummary = g.fieldOrder.length ? g.fieldOrder.join(', ') : 'ข้อมูลโปรไฟล์';
      g.fromSummary = g.fields.map(function (f) { return (g.fields.length > 1 ? f.field + ': ' : '') + f.from; }).join(' · ') || '—';
      g.toSummary = g.fields.map(function (f) { return (g.fields.length > 1 ? f.field + ': ' : '') + f.to; }).join(' · ') || '—';
      groups.push(g);
    });

    groups.sort(function (a, b) { return b.latestAt - a.latestAt; });
    return groups;
  }

  /** Aggregate 21-day game_plays into per-game ranking + 21 daily minute buckets (Bangkok calendar). */
  function buildGameAnalytics(rawPlays, usersData, nowMs) {
    var plays = Array.isArray(rawPlays) ? rawPlays : [];
    var us = Array.isArray(usersData) ? usersData : [];
    if (us.length) {
      var validIds = {};
      us.forEach(function (u) { if (u && u.id) validIds[u.id] = true; });
      plays = plays.filter(function (p) { return p && validIds[p.userId]; });
    }

    var todayMid = bkkMidnightMs(nowMs);
    var startMid = todayMid - 20 * DAY_MS;

    var byGame = {};
    var gamesOut = GAMES_META.map(function (m) {
      var obj = {
        id: m.id,
        icon: m.icon,
        name: m.name,
        displayName: m.icon + ' ' + m.name,
        th: m.th,
        rounds: 0,
        playersSet: {},
        players: 0,
        dailySec: new Array(21).fill(0),
        daily: new Array(21).fill(0),
        totalSec: 0,
        minutes: 0
      };
      byGame[m.id] = obj;
      return obj;
    });

    var allPlayers = {};
    plays.forEach(function (p) {
      if (!p || !p.game) return;
      var ended = tsMs(p.endedAt);
      if (!ended || ended < startMid) return;
      var idx = Math.floor((bkkMidnightMs(ended) - startMid) / DAY_MS);
      if (idx < 0 || idx > 20) return;

      var gid = p.game;
      if (gid === 'secret' && (p.mode === 'online' || p.mode === 'live')) gid = 'secretOn';
      var g = byGame[gid];
      if (!g) return;

      var sec = Number(p.sec);
      if (!Number.isFinite(sec) || sec <= 0) {
        sec = Array.isArray(p.rounds) ? p.rounds.reduce(function (a, b) { return a + (Number(b) || 0); }, 0) : 0;
      }
      g.rounds++;
      g.totalSec += sec;
      g.dailySec[idx] += sec;
      if (p.userId) {
        g.playersSet[p.userId] = true;
        allPlayers[p.userId] = true;
      }
    });

    var todaySec = 0;
    gamesOut.forEach(function (g) {
      g.players = Object.keys(g.playersSet).length;
      g.daily = g.dailySec.map(function (s) { return s / 60; });
      g.minutes = g.totalSec / 60;
      todaySec += g.dailySec[20];
      delete g.playersSet;
    });

    return {
      games: gamesOut,
      uniquePlayers: Object.keys(allPlayers).length,
      todayMinutes: todaySec / 60
    };
  }

  function rankGames(gamesList, sortKey) {
    var other = sortKey === 'minutes' ? 'rounds' : 'minutes';
    return gamesList.slice().sort(function (a, b) {
      return (b[sortKey] - a[sortKey]) || (b[other] - a[other]) || a.name.localeCompare(b.name, 'th');
    });
  }

  /** Flatten game-patch-notes.json into searchable/filterable list sorted newest first. */
  function buildPatchList(notesJson) {
    if (!notesJson || typeof notesJson !== 'object') return [];
    var out = [];
    Object.keys(notesJson).forEach(function (nk) {
      var gId = NOTE_KEY_TO_GAME[nk] || nk;
      var meta = GAMES_META.find(function (m) { return m.id === gId; });
      var gameName = meta ? (meta.icon + ' ' + meta.name) : gId;
      var entry = notesJson[nk];
      var list = entry && Array.isArray(entry.notes) ? entry.notes : [];
      list.slice(0, 20).forEach(function (n, idx) {
        var pr = Number.isInteger(n.pr) && n.pr > 0 ? n.pr : 0;
        out.push({
          id: nk + '-' + idx + '-' + String(n.v || idx).replace(/[^a-zA-Z0-9_-]/g, ''),
          game: gId,
          gameName: gameName,
          version: String(n.v || ''),
          dateStr: String(n.date || ''),
          dateMs: Date.parse(String(n.date || '') + 'T00:00:00Z') || 0,
          title: String(n.title || ''),
          body: String(n.th || n.title || ''),
          pr: pr
        });
      });
    });
    out.sort(function (a, b) { return (b.dateMs - a.dateMs) || b.version.localeCompare(a.version); });
    return out;
  }

  /* ---------- runtime state ---------- */
  var state = {
    mounted: false,
    nowMs: function () { return Date.now(); },
    queueFilter: 'all',
    moreOpen: false,
    upnextOpen: false,   // V102.775 (owner): Up next starts folded — the head keeps the four counts; a filter, a metric jump or the fold button opens it
    drafts: readLS(LS_DRAFTS, []),
    reviewedMap: readLS(LS_REVIEWS, {}),
    rawProfileLogs: [],
    profileLoaded: false,
    profileError: null,
    expanded: new Set(),
    reviewStack: [],
    noticeHidden: true,
    pendingOpenItem: null,
    rawPlays: [],
    playsLoadedAt: 0,
    profileLoadedAt: 0,
    sortKey: 'minutes',
    selectedGame: 'count',
    gamesMoreOpen: false,
    reviewOpen: false,   // V102.782 (owner): profile edits start folded — the fold button, the period select, the metric jump or a search hit opens them
    gamesOpen: false,   // V102.778 (owner): game stats start folded — the fold button, the metric jump, a sort tap or a search hit opens them
    showLegacyGt: false,
    notesJson: null,
    notesFetched: false,
    patchFilter: 'all',
    pendingQuizzes: null,
    cases: [],
    coverOpen: false,
    zineIssues: [],
    zineLoadedAt: 0,
    zineError: null,
    lineQuota: { shown: 0, cap: 300, total: 0, apiFresh: false, api: null, byTag: {}, month: '', loaded: false }
  };

  var els = {};
  var openers = new WeakMap();
  var skipReturnFocus = false;
  var toastTimer = 0;
  var smallMQ = typeof matchMedia === 'function' ? matchMedia('(max-width: 649px)') : { matches: false };

  function showToastV2(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.hidden = true; }, 3200);
  }

  function scrollFocus(node) {
    if (!node) return;
    var reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { node.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); } catch (_) {}
    try { node.focus({ preventScroll: true }); } catch (_) {}
  }

  function flashEl(id) {
    var n = document.getElementById(id);
    if (!n) return;
    n.classList.remove('flash');
    void n.offsetWidth;
    n.classList.add('flash');
    try { n.scrollIntoView({ block: 'center' }); } catch (_) {}
  }

  /* ---------- SVG sprite (pure SVG DOM API, zero innerHTML) ---------- */
  function buildSprite() {
    var defs = [
      ['search', [['circle', { cx: '11', cy: '11', r: '7' }], ['path', { d: 'm20 20-3.5-3.5' }]]],
      ['plus', [['path', { d: 'M12 5v14M5 12h14' }]]],
      ['play', [['path', { d: 'M8 5v14l11-7z' }]]],
      ['eye', [['path', { d: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z' }], ['circle', { cx: '12', cy: '12', r: '3' }]]],
      ['chev', [['path', { d: 'm6 9 6 6 6-6' }]]],
      ['check', [['path', { d: 'm5 12 5 5 9-10' }]]],
      ['undo', [['path', { d: 'M9 14 4 9l5-5' }], ['path', { d: 'M4 9h10a6 6 0 0 1 0 12h-3' }]]],
      ['x', [['path', { d: 'M6 6l12 12M18 6 6 18' }]]],
      ['menu', [['path', { d: 'M4 7h16M4 12h16M4 17h16' }]]],
      ['alert', [['path', { d: 'M12 3 2 20h20z' }], ['path', { d: 'M12 10v4M12 17v.5' }]]],
      ['chart', [['path', { d: 'M4 20V10M10 20V4M16 20v-7M22 20H2' }]]],
      ['book', [['path', { d: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z' }], ['path', { d: 'M4 19V5' }]]],
      ['msg', [['path', { d: 'M4 5h16v11H9l-5 4z' }]]],
      ['user', [['circle', { cx: '12', cy: '8', r: '4' }], ['path', { d: 'M4 21a8 8 0 0 1 16 0' }]]],
      ['bot', [['rect', { x: '4', y: '8', width: '16', height: '11', rx: '3' }], ['path', { d: 'M12 4v4M9 13h.01M15 13h.01' }]]],
      ['help', [['circle', { cx: '12', cy: '12', r: '9' }], ['path', { d: 'M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17v.5' }]]],
      ['rocket', [['path', { d: 'M5 15c-1 1-2 4-2 6 2 0 5-1 6-2' }], ['path', { d: 'M9 15 6 12c2-5 6-9 13-9 0 7-4 11-9 13z' }], ['circle', { cx: '14.5', cy: '9.5', r: '1.5' }]]],
      ['flag', [['path', { d: 'M5 21V4h11l-1.5 4L16 12H5' }]]],
      ['clock', [['circle', { cx: '12', cy: '12', r: '9' }], ['path', { d: 'M12 7v5l3 2' }]]],
      ['pen', [['path', { d: 'M4 20h4L19 9l-4-4L4 16z' }]]]
    ];
    var svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('style', 'position:absolute');
    svg.setAttribute('aria-hidden', 'true');
    defs.forEach(function (d) {
      var sym = document.createElementNS(SVGNS, 'symbol');
      sym.setAttribute('id', 'ndv2-i-' + d[0]);
      sym.setAttribute('viewBox', '0 0 24 24');
      d[1].forEach(function (sh) {
        var node = document.createElementNS(SVGNS, sh[0]);
        Object.keys(sh[1]).forEach(function (k) { node.setAttribute(k, sh[1][k]); });
        sym.append(node);
      });
      svg.append(sym);
    });
    return svg;
  }

  /* ---------- DOM scaffold (built once safely with DOM API) ---------- */
  function mount() {
    var host = document.getElementById('nika-dash-v2');
    if (!host || state.mounted) return;
    state.mounted = true;

    var tab = document.getElementById('tab-sidequest');
    if (tab) tab.classList.add('ndv2-on');

    host.replaceChildren();
    host.append(buildSprite());

    els.tools = document.getElementById('nika-tools');
    els.searchBtn = document.getElementById('ndv2-search-btn');
    els.createBtn = document.getElementById('ndv2-create-btn');
    els.menuBadge = document.getElementById('ndv2-menu-badge');
    els.navBadge = document.getElementById('ndv2-nav-badge');
    els.patchJump = el('button', { type: 'button', class: 'ndv2-btn small soft', text: 'Patch notes' });

    // Hero + Metrics
    els.todayLabel = el('p', { class: 'ndv2-eyebrow', id: 'ndv2-today-label' });
    els.metrics = el('div', { class: 'ndv2-metrics', id: 'ndv2-metrics' });
    var hero = el('section', { class: 'ndv2-hero', 'aria-label': 'ภาพรวมวันนี้' },
      el('div', { class: 'ndv2-hello' },
        els.todayLabel,
        el('h1', { text: 'ภาพรวม Nika วันนี้' }),
        el('p', { class: 'ndv2-sub', text: 'กดตัวเลขเพื่อไปยังงานนั้นได้ทันที' })
      ),
      els.metrics
    );

    // Panel 1: Up next
    els.upnextH = el('h2', { id: 'ndv2-upnext-h', tabindex: '-1' }, el('span', { class: 'ndv2-h-ic' }, icon('rocket')), 'Up next');
    els.queueFilters = el('div', { class: 'ndv2-seg', role: 'group', 'aria-label': 'กรองหัวข้อ', id: 'ndv2-queue-filters' },
      el('button', { type: 'button', 'data-filter': 'all', 'aria-pressed': 'true' }, 'ทั้งหมด', el('span', { class: 'n', 'data-count': 'all' })),
      el('button', { type: 'button', 'data-filter': 'create', 'aria-pressed': 'false' }, 'รอสร้าง', el('span', { class: 'n', 'data-count': 'create' })),
      el('button', { type: 'button', 'data-filter': 'asked', 'aria-pressed': 'false' }, 'มีคนขอ', el('span', { class: 'n', 'data-count': 'asked' })),
      el('button', { type: 'button', 'data-filter': 'new', 'aria-pressed': 'false' }, 'ยังไม่เคยเปิด', el('span', { class: 'n', 'data-count': 'new' }))
    );
    els.queueHint = el('p', { class: 'ndv2-hint', id: 'ndv2-queue-hint' });
    els.queueList = el('ul', { class: 'ndv2-queue', id: 'ndv2-queue' });
    els.queueMore = el('button', { type: 'button', class: 'ndv2-btn soft small', id: 'ndv2-queue-more', 'aria-expanded': 'false', hidden: true });
    els.upnextFold = el('button', { type: 'button', class: 'ndv2-btn soft small', id: 'ndv2-upnext-fold', 'aria-expanded': 'false', 'aria-controls': 'ndv2-upnext-body' });
    els.upnextBody = el('div', { class: 'ndv2-p-body', id: 'ndv2-upnext-body', hidden: true }, els.queueHint, els.queueList, el('div', { class: 'ndv2-more-row' }, els.queueMore));
    var upnextPanel = el('section', { class: 'ndv2-panel orange', id: 'ndv2-upnext', 'aria-labelledby': 'ndv2-upnext-h' },
      el('div', { class: 'ndv2-p-head' }, els.upnextH, els.queueFilters, els.upnextFold),
      els.upnextBody
    );

    // Panel 0: quizzes interns sent for grading (quiz_attempts pending / requesting) — shown above the board
    els.quizCount = el('span', { class: 'ndv2-chip c-pending', id: 'ndv2-quizrev-count', text: '0' });
    els.quizH = el('h2', { id: 'ndv2-quizrev-h', tabindex: '-1' }, el('span', { class: 'ndv2-h-ic' }, icon('check')), 'ควิซรอตรวจ ', els.quizCount);
    els.quizAll = el('button', { type: 'button', class: 'ndv2-btn small soft', id: 'ndv2-quizrev-all' }, icon('eye'), 'เปิดตารางตรวจทั้งหมด');
    els.quizList = el('ul', { class: 'ndv2-queue', id: 'ndv2-quizrev-list' });
    els.quizPanel = el('section', { class: 'ndv2-panel orange ndv2-quizrev', id: 'ndv2-quizrev', 'aria-labelledby': 'ndv2-quizrev-h', hidden: true },
      el('div', { class: 'ndv2-p-head' }, els.quizH, els.quizAll),
      el('div', { class: 'ndv2-p-body' }, els.quizList)
    );

    // V102.794: files interns attached to a Case, waiting for the admin to cover private details before AI reads them
    els.coverCount = el('span', { class: 'ndv2-chip c-pending', id: 'ndv2-cover-count', text: '0' });
    els.coverList = el('ul', { class: 'ndv2-queue', id: 'ndv2-cover-list' });
    els.coverPanel = el('section', { class: 'ndv2-panel orange ndv2-quizrev', id: 'ndv2-cover', 'aria-labelledby': 'ndv2-cover-h', hidden: true },
      el('div', { class: 'ndv2-p-head' },
        el('h2', { id: 'ndv2-cover-h', title: 'ไฟล์จะยังไม่ถูกส่งให้ AI จนกว่าจะขีดทับชื่อ HN และข้อมูลส่วนตัว' }, el('span', { class: 'ndv2-h-ic' }, icon('pen')), 'ไฟล์เคสรอขีดทับ ', els.coverCount)),
      el('div', { class: 'ndv2-p-body' }, els.coverList)
    );

    // Panel 2: Profile edits review
    els.reviewH = el('h2', { id: 'ndv2-review-h', tabindex: '-1' }, el('span', { class: 'ndv2-h-ic' }, icon('user')), 'ตรวจการแก้โปรไฟล์');
    els.period = el('select', { id: 'ndv2-period' },
      el('option', { value: '0', text: 'วันนี้' }),
      el('option', { value: '7', selected: true, text: '7 วันล่าสุด' }),
      el('option', { value: '30', text: '30 วันล่าสุด' }),
      el('option', { value: 'all', text: 'ทุกวัน' })
    );
    els.countBox = el('div', { class: 'ndv2-count-box', id: 'ndv2-count-box', tabindex: '-1' });
    els.noticeText = el('span', { id: 'ndv2-notice-text' });
    els.undoLast = el('button', { type: 'button', class: 'ndv2-btn small green', id: 'ndv2-undo-last' }, icon('undo'), 'ย้อนกลับล่าสุด');
    els.noticeClose = el('button', { type: 'button', class: 'ndv2-btn small', id: 'ndv2-notice-close' }, icon('x'), el('span', { class: 'ndv2-sr', text: 'ปิดแถบแจ้ง' }));
    els.reviewNotice = el('div', { class: 'ndv2-notice', id: 'ndv2-review-notice', role: 'status', hidden: true },
      icon('check'), els.noticeText, els.undoLast, els.noticeClose);
    els.pendingChip = el('span', { class: 'ndv2-chip c-pending', id: 'ndv2-pending-chip', text: '0' });
    els.reviewedChip = el('span', { class: 'ndv2-chip c-reviewed', id: 'ndv2-reviewed-chip', text: '0' });
    els.listPending = el('div', { id: 'ndv2-list-pending' });
    els.listReviewed = el('div', { id: 'ndv2-list-reviewed' });
    els.verifiedLabel = el('span', { id: 'ndv2-verified-label' });
    els.listVerified = el('div', { id: 'ndv2-list-verified' });
    els.verifiedBox = el('details', { class: 'ndv2-verified', id: 'ndv2-verified-box' },
      el('summary', null, icon('chev', 'ndv2-chev'), els.verifiedLabel),
      els.listVerified
    );
    els.reviewFold = el('button', { type: 'button', class: 'ndv2-btn soft small', id: 'ndv2-review-fold', 'aria-expanded': 'false', 'aria-controls': 'ndv2-review-body' });
    els.reviewPanel = el('section', { class: 'ndv2-panel', id: 'ndv2-review', 'aria-labelledby': 'ndv2-review-h' },
      el('div', { class: 'ndv2-p-head' },
        els.reviewH,
        el('div', { class: 'ndv2-review-tools' }, el('label', { class: 'ndv2-sr', for: 'ndv2-period', text: 'ช่วงเวลา' }), els.period, els.reviewFold)
      ),
      els.reviewBody = el('div', { class: 'ndv2-p-body', id: 'ndv2-review-body', hidden: true },
        els.countBox,
        els.reviewNotice,
        el('h3', { class: 'ndv2-sub-h' }, 'รอตรวจ ', els.pendingChip),
        els.listPending,
        el('h3', { class: 'ndv2-sub-h' }, 'ตรวจแล้วในช่วงนี้ ', els.reviewedChip),
        els.listReviewed,
        els.verifiedBox
      )
    );

    // Panel 3: Game Analytics (21 days + toggle for legacy per-person/rank detail)
    els.anH = el('h2', { id: 'ndv2-an-h', tabindex: '-1' },
      el('span', { class: 'ndv2-h-ic' }, icon('chart')), 'สถิติเกม ', el('span', { class: 'ndv2-chip', text: '21 วันล่าสุด' }));
    els.sortBtns = el('div', { class: 'ndv2-seg', role: 'group', 'aria-label': 'เรียงตาม', id: 'ndv2-sort-btns' },
      el('button', { type: 'button', 'data-sort': 'minutes', 'aria-pressed': 'true', text: 'นาทีรวม' }),
      el('button', { type: 'button', 'data-sort': 'rounds', 'aria-pressed': 'false', text: 'จำนวนรอบ' })
    );
    els.gtDetailToggle = el('button', { type: 'button', class: 'ndv2-btn small soft', id: 'ndv2-gt-detail-btn', 'aria-pressed': 'false', text: '⏱ รายคน / 🏆 อันดับ' });
    els.anFold = el('button', { type: 'button', class: 'ndv2-btn soft small', id: 'ndv2-an-fold', 'aria-expanded': 'false', 'aria-controls': 'ndv2-an-body' });
    els.gameRows = el('tbody', { id: 'ndv2-game-rows' });
    els.gamesMore = el('button', { type: 'button', class: 'ndv2-btn soft small', id: 'ndv2-games-more', 'aria-expanded': 'false', hidden: true });
    els.tRounds = el('td', { id: 'ndv2-t-rounds', text: '0' });
    els.tMin = el('td', { id: 'ndv2-t-min', text: '0' });
    els.tPlayers = el('td', { id: 'ndv2-t-players', text: '0' });
    els.chartCard = el('figure', { class: 'ndv2-chart-card', id: 'ndv2-chart', tabindex: '-1' });
    els.chartTitle = el('b', { id: 'ndv2-chart-title' });
    els.bars = el('div', { class: 'ndv2-bars', id: 'ndv2-bars', role: 'img' });
    els.xlabels = el('div', { class: 'ndv2-xlabels', id: 'ndv2-xlabels', 'aria-hidden': 'true' });
    els.chartNote = el('figcaption', { class: 'ndv2-chart-note', id: 'ndv2-chart-note' });
    els.chartCard.append(
      el('div', { class: 'ndv2-chart-head' },
        els.chartTitle,
        el('span', { class: 'ndv2-legend' },
          el('span', null, el('i', { class: 'ndv2-sw', style: 'background:#ef7a34' }), 'วันนี้'),
          el('span', null, el('i', { class: 'ndv2-sw', style: 'background:#b79cf0' }), 'วันก่อนหน้า'),
          el('span', { text: 'หน่วย: นาที/วัน' })
        )
      ),
      els.bars,
      els.xlabels,
      els.chartNote
    );
    var analyticsPanel = el('section', { class: 'ndv2-panel green', id: 'ndv2-analytics', 'aria-labelledby': 'ndv2-an-h' },
      el('div', { class: 'ndv2-p-head' }, els.anH, el('div', { class: 'ndv2-an-tools' }, els.sortBtns, els.patchJump, els.gtDetailToggle, els.anFold)),
      els.anBody = el('div', { class: 'ndv2-p-body ndv2-an-grid', id: 'ndv2-an-body', hidden: true },
        el('div', { class: 'ndv2-an-table-wrap' },
          el('table', { class: 'ndv2-table' },
            el('caption', { class: 'ndv2-sr', text: 'อันดับเกม กดชื่อเกมเพื่อดูกราฟ' }),
            el('thead', null, el('tr', null,
              el('th', { scope: 'col', text: 'เกม' }),
              el('th', { scope: 'col', text: 'รอบ' }),
              el('th', { scope: 'col', text: 'นาที' }),
              el('th', { scope: 'col', text: 'ผู้เล่น' })
            )),
            els.gameRows,
            el('tfoot', null, el('tr', null, el('td', { text: 'รวมทุกเกม' }), els.tRounds, els.tMin, els.tPlayers))
          ),
          el('div', { class: 'ndv2-more-row' }, els.gamesMore),
          el('p', { class: 'ndv2-hint', style: 'margin-top:6px', text: 'เรียงเท่ากันจะใช้อีกค่าหนึ่ง แล้วตามชื่อเกม · ผู้เล่นรวมนับไม่ซ้ำคน' })
        ),
        els.chartCard
      )
    );

    // Panel 4: Patch notes
    els.patchH = el('h2', { id: 'ndv2-patch-h', tabindex: '-1' }, el('span', { class: 'ndv2-h-ic' }, icon('flag')), 'Patch notes');
    els.patchGame = el('select', { id: 'ndv2-patch-game' });
    els.patchList = el('div', { class: 'ndv2-p-body', id: 'ndv2-patch-list' });
    var patchPanel = el('section', { class: 'ndv2-panel', id: 'ndv2-patches', 'aria-labelledby': 'ndv2-patch-h' },
      el('div', { class: 'ndv2-p-head' },
        els.patchH,
        el('div', { class: 'ndv2-filter-row' }, el('label', { class: 'ndv2-sr', for: 'ndv2-patch-game', text: 'เลือกเกม' }), els.patchGame)
      ),
      els.patchList
    );

    // Panel 5: Zine
    els.zineH = el('h2', { id: 'ndv2-zine-h', tabindex: '-1' }, el('span', { class: 'ndv2-h-ic' }, icon('book')), 'Zine');
    els.zineList = el('div', { class: 'ndv2-p-body', id: 'ndv2-zine-list' });
    var zinePanel = el('section', { class: 'ndv2-panel orange', id: 'ndv2-zine', 'aria-labelledby': 'ndv2-zine-h' },
      el('div', { class: 'ndv2-p-head' }, els.zineH),
      els.zineList
    );

    // Panel 6: LINE Quota
    els.quotaH = el('h2', { id: 'ndv2-quota-h', tabindex: '-1' }, el('span', { class: 'ndv2-h-ic' }, icon('msg')), 'โควตาข้อความ LINE');
    els.quotaReset = el('span', { class: 'ndv2-chip', id: 'ndv2-quota-reset' });
    els.quotaStatus = el('div', { class: 'ndv2-q-status', id: 'ndv2-quota-status' });
    els.quotaFill = el('i', { id: 'ndv2-quota-fill' });
    els.quotaMeter = el('div', { class: 'ndv2-meter', id: 'ndv2-quota-meter', role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': 'สัดส่วนโควตาที่ใช้' }, els.quotaFill);
    els.quotaNote = el('p', { class: 'ndv2-hint', id: 'ndv2-quota-note', text: 'เตือนเมื่อใช้ถึง 80% · กดปุ่มด้านล่างเพื่อเปิดพรีวิว/ส่ง Digest LINE' });
    els.quotaBreakdown = el('ul', { class: 'ndv2-breakdown', id: 'ndv2-quota-breakdown' });
    els.quotaDigestBtn = el('button', { type: 'button', class: 'ndv2-btn small soft', id: 'ndv2-quota-digest-btn' }, icon('eye'), 'พรีวิว / ส่ง Digest LINE');
    var quotaPanel = el('section', { class: 'ndv2-panel green', id: 'ndv2-quota', 'aria-labelledby': 'ndv2-quota-h' },
      el('div', { class: 'ndv2-p-head' }, els.quotaH, els.quotaReset),
      el('div', { class: 'ndv2-p-body' },
        els.quotaStatus,
        els.quotaMeter,
        els.quotaNote,
        els.quotaBreakdown,
        el('div', { class: 'ndv2-quota-actions' }, els.quotaDigestBtn)
      )
    );

    var main = el('div', { class: 'ndv2-shell ndv2-main' },
      hero,
      els.quizPanel,
      els.coverPanel,
      el('div', { class: 'ndv2-board' },
        upnextPanel,
        els.reviewPanel,
        analyticsPanel,
        patchPanel,
        zinePanel,
        quotaPanel
      )
    );

    // Dialog 1: Search
    els.searchInput = el('input', { id: 'ndv2-search-input', type: 'search', autocomplete: 'off', placeholder: 'เช่น ยาเย็น, โปรไฟล์, บันทึกอัปเดต, ร่าง, Zine' });
    els.searchCount = el('p', { class: 'ndv2-hint', id: 'ndv2-search-count', role: 'status' });
    els.searchResults = el('ul', { class: 'ndv2-results', id: 'ndv2-search-results' });
    els.dlgSearch = el('dialog', { class: 'ndv2-dlg lang-no-toggle', id: 'ndv2-dlg-search', 'aria-labelledby': 'ndv2-dlg-search-h' },
      el('div', { class: 'ndv2-d-head' },
        el('h2', { id: 'ndv2-dlg-search-h', text: 'ค้นหาทั้งหน้า' }),
        el('button', { type: 'button', class: 'ndv2-btn small', 'data-close': '1' }, icon('x'), el('span', { class: 'ndv2-sr', text: 'ปิด' }))
      ),
      el('div', { class: 'ndv2-d-body' },
        el('div', { class: 'ndv2-field' }, el('label', { for: 'ndv2-search-input', text: 'พิมพ์คำค้น' }), els.searchInput),
        els.searchCount,
        els.searchResults
      )
    );

    // Dialog 2: Create quiz / link with Up next
    els.createTitle = el('input', { id: 'ndv2-create-title', list: 'ndv2-create-list', autocomplete: 'off', required: true, maxlength: '120' });
    els.createList = el('datalist', { id: 'ndv2-create-list' });
    els.createErr = el('p', { class: 'ndv2-err', id: 'ndv2-create-err', role: 'alert' });
    els.createFullBtn = el('button', { type: 'button', class: 'ndv2-btn soft', id: 'ndv2-create-full', text: 'เปิดฟอร์มสร้างควิซเต็ม' });
    els.createForm = el('form', { id: 'ndv2-create-form', method: 'dialog' },
      el('div', { class: 'ndv2-d-head' },
        el('h2', { id: 'ndv2-dlg-create-h', text: 'สร้างควิซ / ผูกคิว Up next' }),
        el('button', { type: 'button', class: 'ndv2-btn small', 'data-close': '1' }, icon('x'), el('span', { class: 'ndv2-sr', text: 'ปิด' }))
      ),
      el('div', { class: 'ndv2-d-body' },
        el('div', { class: 'ndv2-field' }, el('label', { for: 'ndv2-create-title', text: 'ชื่อหัวข้อ' }), els.createTitle, els.createList),
        el('p', { class: 'ndv2-hint', text: 'ถ้าชื่อตรงกับหัวข้อที่รอสร้างใน Up next ร่างจะผูกกับหัวข้อนั้น ชื่อซ้ำกับควิซที่มีอยู่แล้วจะบันทึกไม่ได้' }),
        els.createErr
      ),
      el('div', { class: 'ndv2-d-foot' },
        el('button', { type: 'button', class: 'ndv2-btn', 'data-close': '1', text: 'ยกเลิก' }),
        els.createFullBtn,
        el('button', { type: 'submit', class: 'ndv2-btn primary', text: 'บันทึกร่างในคิว' })
      )
    );
    els.dlgCreate = el('dialog', { class: 'ndv2-dlg lang-no-toggle', id: 'ndv2-dlg-create', 'aria-labelledby': 'ndv2-dlg-create-h' }, els.createForm);

    // Dialog 3: Open quiz confirmation
    els.openText = el('p', { id: 'ndv2-open-text' });
    els.openQuota = el('p', { class: 'ndv2-hint', id: 'ndv2-open-quota', style: 'margin-top:8px' });
    els.openConfirm = el('button', { type: 'button', class: 'ndv2-btn violet', id: 'ndv2-open-confirm' }, icon('play'), 'ยืนยันเปิดควิซ');
    els.dlgOpen = el('dialog', { class: 'ndv2-dlg lang-no-toggle', id: 'ndv2-dlg-open', 'aria-labelledby': 'ndv2-dlg-open-h' },
      el('div', { class: 'ndv2-d-head' },
        el('h2', { id: 'ndv2-dlg-open-h', text: 'เปิดควิซใช้งานจริง' }),
        el('button', { type: 'button', class: 'ndv2-btn small', 'data-close': '1' }, icon('x'), el('span', { class: 'ndv2-sr', text: 'ปิด' }))
      ),
      el('div', { class: 'ndv2-d-body' }, els.openText, els.openQuota),
      el('div', { class: 'ndv2-d-foot' },
        el('button', { type: 'button', class: 'ndv2-btn', 'data-close': '1', text: 'ยกเลิก' }),
        els.openConfirm
      )
    );

    els.toast = el('div', { class: 'ndv2-toast lang-no-toggle', id: 'ndv2-toast', role: 'status', 'aria-live': 'polite', hidden: true });

    host.append(main, els.dlgSearch, els.dlgCreate, els.dlgOpen, els.toast);
    bindEvents();
  }

  /* ---------- current computed views ---------- */
  function getUpNextItems() {
    var st = window.upNext && typeof window.upNext.getState === 'function' ? window.upNext.getState() : { feedback: null, ai: null };
    return buildUpNextItems(window.quizzesData, st.feedback, st.ai, state.drafts);
  }

  function getProfileGroups() {
    return buildProfileGroups(state.rawProfileLogs, state.reviewedMap, state.nowMs());
  }

  function getAnalytics() {
    return buildGameAnalytics(state.rawPlays, window.usersData, state.nowMs());
  }

  function getPatches() {
    return buildPatchList(state.notesJson);
  }

  /** quiz_attempts with status pending/requesting, oldest first (fed by admin.html onSnapshot). */
  function getPendingQuizzes() {
    var list = Array.isArray(state.pendingQuizzes) ? state.pendingQuizzes
      : (Array.isArray(window.pendingQuizzesCache) ? window.pendingQuizzesCache : []);
    return list.slice().sort(function (a, b) { return tsMs(a && a.timestamp) - tsMs(b && b.timestamp); });
  }

  function quizOfAttempt(att) {
    var all = Array.isArray(window.quizzesData) ? window.quizzesData : [];
    var base = all.find(function (x) { return x && x.id === att.quizId; });
    var q = typeof window.quizForAttempt === 'function' ? window.quizForAttempt(base, att, all) : base;
    return q || {};
  }

  function senderName(att) {
    var n = String(att.displayName || '').trim();
    if (n) return n;
    var users = Array.isArray(window.usersData) ? window.usersData : [];
    var u = users.find(function (x) { return x && x.id === att.userId; });
    return (u && String(u.displayName || '').trim()) || 'ไม่ทราบชื่อ';
  }

  function goQuizTable() {
    if (typeof window.openQuickReview === 'function') window.openQuickReview('quiz');
  }

  function quotaPct() {
    var q = state.lineQuota;
    var cap = Number(q.cap) > 0 ? Number(q.cap) : 300;
    return Math.round((Number(q.shown || 0) / cap) * 1000) / 10;
  }

  function isPendingGroup(g) {
    return g.actorType === 'unknown' && !g.reviewed;
  }

  function inPeriod(g) {
    var v = els.period ? els.period.value : '7';
    return v === 'all' || g.day <= Number(v);
  }

  /* ---------- renderers ---------- */
  function renderMetrics() {
    if (!els.metrics) return;
    var now = state.nowMs();
    var tp = bkkParts(now);
    els.todayLabel.textContent = TH_D[tp.dow] + ' ' + fmtParts(tp);

    var qItems = getUpNextItems();
    var ready = qItems.filter(function (q) { return q.status === 'ready'; }).length;
    var toCreate = qItems.filter(needsCreation).length;
    var pendAll = getProfileGroups().filter(isPendingGroup).length;
    var an = getAnalytics();
    var pct = quotaPct();
    var q = state.lineQuota;
    var qt = pct >= 100 || (q.apiFresh && q.api && q.api.tier === 'full')
      ? 't-red'
      : (pct >= 80 || (q.apiFresh && q.api && (q.api.tier === 'critical' || q.api.tier === 'watch')))
        ? 't-amber'
        : 't-green';

    var quizPend = getPendingQuizzes().length;

    var items = [
      { cls: quizPend ? 't-red' : 't-green', ic: 'check', label: 'ควิซรอตรวจ', val: String(quizPend), note: 'ที่ผู้ใช้ส่งมาให้ตรวจ',
        go: function () { if (quizPend) scrollFocus(els.quizH); else goQuizTable(); } },
      { cls: 't-green', ic: 'play', label: 'พร้อมเปิด', val: String(ready), note: 'ควิซที่กดเปิดได้เลย',
        go: function () { state.queueFilter = 'all'; state.upnextOpen = true; renderQueue(); scrollFocus(els.upnextH); } },
      { cls: 't-orange', ic: 'plus', label: 'รอสร้าง', val: String(toCreate), note: 'คำขอและร่างในคิว',
        go: function () { state.queueFilter = 'create'; state.upnextOpen = true; renderQueue(); scrollFocus(els.upnextH); } },
      { cls: pendAll ? 't-amber' : 't-green', ic: 'alert', label: 'แก้โปรไฟล์รอตรวจ', val: String(pendAll), note: 'ยังไม่ทราบผู้แก้ (ทุกวัน)',
        go: function () { els.period.value = 'all'; onPeriodChange(); scrollFocus(els.reviewH); } },
      { cls: 't-violet', ic: 'clock', label: 'นาทีเล่นวันนี้', val: fmtMin(an.todayMinutes), note: 'ทุกเกมรวมกัน',
        go: function () { state.gamesOpen = true; renderAnalytics(); scrollFocus(els.anH); } },
      { cls: qt, ic: 'msg', label: 'โควตา LINE', val: (q.loaded ? pct + '%' : '–'), note: (q.loaded ? (q.shown + '/' + q.cap + ' ข้อความ') : 'กำลังโหลด…'),
        go: function () { scrollFocus(els.quotaH); } }
    ];

    els.metrics.replaceChildren();
    items.forEach(function (m) {
      var b = el('button', { type: 'button', class: 'ndv2-metric ' + m.cls },
        el('span', { class: 'm-top' }, icon(m.ic), m.label),
        el('span', { class: 'm-val', text: m.val }),
        el('span', { class: 'm-note', text: m.note })
      );
      b.addEventListener('click', m.go);
      els.metrics.append(b);
    });
  }

  var QUIZREV_LIMIT = 5;
  function renderQuizReview() {
    if (!els.quizList) return;
    var list = getPendingQuizzes();
    els.quizPanel.hidden = list.length === 0;
    els.quizCount.textContent = String(list.length);
    els.quizList.replaceChildren();
    list.slice(0, QUIZREV_LIMIT).forEach(function (att) {
      var q = quizOfAttempt(att);
      var title = q.shortTitle || q.title || 'ไม่พบชื่อควิซ';
      var who = senderName(att);
      var isReq = att.status === 'requesting';
      var ms = tsMs(att.timestamp);
      var when = ms ? (function (p) { return fmtParts(p) + ' ' + p.hhmm; })(bkkParts(ms)) : '';
      var canReview = !isReq && q.isPoll !== true && typeof window.reviewQuiz === 'function';
      var btn = el('button', { type: 'button', class: 'ndv2-btn small ' + (canReview ? 'primary' : 'soft'), 'data-attempt': att.id },
        icon(canReview ? 'pen' : 'eye'), canReview ? 'ตรวจ' : 'ดูคำขอ',
        el('span', { class: 'ndv2-sr', text: ': ' + title + ' — ' + who }));
      btn.addEventListener('click', function () {
        if (canReview) window.reviewQuiz(att.id); else goQuizTable();
      });
      els.quizList.append(el('li', { class: 'ndv2-q' },
        el('div', null,
          el('div', { class: 'ndv2-q-title', text: title }),
          el('div', { class: 'ndv2-q-meta' },
            chip('c-req', who, 'user'),
            isReq ? chip('c-create', att.isPractice ? 'ขอสอบจริง' : 'ขอสิทธิ์สอบ') : chip('c-pending', 'รอให้คะแนน'),
            when ? chip('', when, 'clock') : null)
        ),
        el('div', { class: 'ndv2-q-acts' }, btn)
      ));
    });
    if (list.length > QUIZREV_LIMIT) {
      var more = el('button', { type: 'button', class: 'ndv2-btn soft small' }, icon('chev', 'ndv2-chev'), 'ดูอีก ' + (list.length - QUIZREV_LIMIT) + ' รายการในตารางตรวจ');
      more.addEventListener('click', goQuizTable);
      els.quizList.append(el('li', { class: 'ndv2-more-row' }, more));
    }
  }

  /** Open cases whose attached file no reader has seen yet, or whose read failed or stopped. One row per file (split cards share one), oldest first. */
  function buildCoverQueue(cases, now) {
    var seen = {};
    return (Array.isArray(cases) ? cases : []).filter(function (c) {
      var path = c && c.caseFile && c.caseFile.path, read = c && c.caseFileRead;
      if (!path || (c.status || 'pending') !== 'pending' || seen[path]) return false;
      if (read && read.status === 'done') return false;
      if (read && read.status === 'reading' && now - tsMs(read.at) < 5 * 60e3) return false;
      seen[path] = true;
      return true;
    }).sort(function (a, b) { return tsMs(a.timestamp) - tsMs(b.timestamp); });
  }

  function renderCover() {
    if (!els.coverList) return;
    var list = buildCoverQueue(state.cases, state.nowMs());
    els.coverPanel.hidden = list.length === 0;
    els.coverCount.textContent = String(list.length);
    els.coverList.replaceChildren();
    list.slice(0, state.coverOpen ? list.length : QUIZREV_LIMIT).forEach(function (c) {
      var name = 'เคส ' + ((c.caseGroup && c.caseGroup.base) || c.caseId || 'ไม่มีเลข');
      var who = senderName(c), ms = tsMs(c.timestamp), p = ms ? bkkParts(ms) : null;
      var btn = el('button', { type: 'button', class: 'ndv2-btn small primary', 'data-cover': c.id }, icon('pen'), 'ขีดทับ',
        el('span', { class: 'ndv2-sr', text: ': ' + name + ' — ' + who }));
      btn.addEventListener('click', function () { if (window.caseFileReview && window.caseFileReview.cover) window.caseFileReview.cover(c); });
      els.coverList.append(el('li', { class: 'ndv2-q' },
        el('div', null,
          el('div', { class: 'ndv2-q-title', text: name }),
          el('div', { class: 'ndv2-q-meta' },
            chip('c-req', who, 'user'),
            chip('', (/\.pdf$/.test(c.caseFile.path) ? 'PDF ' : 'รูป ') + (Number(c.caseFile.size || 0) / 1048576).toFixed(1) + ' MB'),
            c.caseFileRead ? chip('c-create', 'อ่านไม่สำเร็จ') : null,
            p ? chip('', fmtParts(p) + ' ' + p.hhmm, 'clock') : null)
        ),
        el('div', { class: 'ndv2-q-acts' }, btn)
      ));
    });
    if (!state.coverOpen && list.length > QUIZREV_LIMIT) {
      var more = el('button', { type: 'button', class: 'ndv2-btn soft small' }, icon('chev', 'ndv2-chev'), 'ดูอีก ' + (list.length - QUIZREV_LIMIT) + ' ไฟล์');
      more.addEventListener('click', function () { state.coverOpen = true; renderCover(); });
      els.coverList.append(el('li', { class: 'ndv2-more-row' }, more));
    }
  }

  function renderQueue() {
    if (!els.queueList) return;
    var allItems = getUpNextItems();
    els.upnextBody.hidden = !state.upnextOpen;
    els.upnextFold.setAttribute('aria-expanded', String(state.upnextOpen));
    els.upnextFold.replaceChildren(icon('chev', 'ndv2-chev'), state.upnextOpen ? 'พับ' : 'เปิด', el('span', { class: 'ndv2-sr', text: ' Up next' }));

    Array.prototype.forEach.call(els.queueFilters.querySelectorAll('button'), function (b) {
      var fk = b.dataset.filter;
      b.setAttribute('aria-pressed', String(fk === state.queueFilter));
      var nEl = b.querySelector('.n');
      if (nEl) nEl.textContent = String(filterUpNext(allItems, fk).length);
    });

    var list = filterUpNext(allItems, state.queueFilter);
    var shown = list;
    var restTotal = 0;
    var hiddenCount = 0;

    if (state.queueFilter === 'all') {
      var ready = list.filter(function (q) { return q.status === 'ready'; });
      var rest = list.filter(function (q) { return q.status !== 'ready'; });
      var limitRest = smallMQ.matches ? 2 : 6;
      restTotal = rest.length;
      if (restTotal > limitRest) {
        var keep = state.moreOpen ? rest : rest.slice(0, limitRest);
        hiddenCount = state.moreOpen ? 0 : (restTotal - keep.length);
        shown = ready.concat(keep);
      }
    }

    var hints = {
      all: 'ควิซพร้อมเปิดอยู่บนสุดเสมอ ตามด้วยหัวข้อที่มีคนขอมากที่สุด',
      create: 'เฉพาะคำขอที่ยังไม่มีควิซและร่างในเครื่อง เรียงตามจำนวนคนขอ',
      asked: 'เรียงตามจำนวนคนขอ มากไปน้อย',
      new: 'ควิซที่มีแล้วแต่ยังไม่เคยเปิดเลย ไม่ขึ้นกับจำนวนคำขอ'
    };
    els.queueHint.textContent = hints[state.queueFilter] || '';

    els.queueList.replaceChildren();
    if (!shown.length) {
      els.queueList.append(el('li', { class: 'ndv2-empty', text: state.queueFilter === 'create' ? 'ไม่มีหัวข้อรอสร้าง' : 'ไม่มีหัวข้อในตัวกรองนี้' }));
    } else {
      shown.forEach(function (q) {
        var s = ST[q.status] || ST.ready;
        var meta = el('div', { class: 'ndv2-q-meta' },
          chip(s.cls, s.label),
          q.requests > 0 ? chip('c-req', 'มีคนขอ ' + q.requests + ' คน', 'user') : chip('', 'ยังไม่มีคำขอ'),
          (q.status !== 'create' && !q.opened) ? chip('c-new', 'ยังไม่เคยเปิด') : null,
          q.group ? chip('', q.group) : null,
          (q.status === 'live' && q.also && q.also.length) ? chip('c-live', 'เปิดอยู่แล้วอีก +' + q.also.length) : null
        );

        var left = el('div', null,
          el('div', { class: 'ndv2-q-title', text: q.title }),
          q.cap && q.cap !== 'none' ? el('div', { class: 'ndv2-q-cap', text: 'คำขอเดิม: «' + q.cap + '»' }) : null,
          meta
        );

        if (q.rel && q.rel.length) {
          var relBox = el('div', { class: 'ndv2-rels' }, el('span', { class: 'ndv2-hint', text: '≈ ใกล้เคียง:' }));
          q.rel.forEach(function (r) {
            relBox.append(el('button', { type: 'button', class: 'ndv2-rel-btn', 'data-rel-id': r.id },
              (r.live ? '🟢 ' : '⏸ ') + r.title));
          });
          left.append(relBox);
        }

        var actBtn = el('button', {
          type: 'button',
          class: 'ndv2-btn small ' + (q.status === 'ready' ? 'violet' : q.status === 'create' ? 'primary' : 'soft'),
          'data-act': q.status,
          'data-id': q.id
        }, icon(s.ic), s.act, el('span', { class: 'ndv2-sr', text: ': ' + q.title }));

        var row = el('li', { class: 'ndv2-q' + (q.status === 'ready' ? ' is-ready' : ''), id: 'ndv2-quiz-' + q.id },
          left,
          el('div', { class: 'ndv2-q-acts' }, actBtn)
        );
        els.queueList.append(row);
      });
    }

    var threshold = smallMQ.matches ? 2 : 6;
    if (state.queueFilter === 'all' && restTotal > threshold) {
      els.queueMore.hidden = false;
      els.queueMore.setAttribute('aria-expanded', String(state.moreOpen));
      els.queueMore.replaceChildren(icon('chev', 'ndv2-chev'), state.moreOpen ? 'ย่อรายการ' : ('ดูอีก ' + hiddenCount + ' หัวข้อ'));
    } else {
      els.queueMore.hidden = true;
    }
  }

  function changeCard(g) {
    var a = ACTOR[g.actorType] || ACTOR.unknown;
    var d = el('details', { class: 'ndv2-change' + (g.reviewed ? ' is-reviewed' : ''), id: 'ndv2-chg-' + g.id });
    var badges = el('div', { class: 'ndv2-ch-badges' },
      chip(a.cls, a.label, a.ic),
      g.actorType === 'unknown'
        ? (g.reviewed ? chip('c-reviewed', 'ตรวจแล้ว', 'check') : chip('c-pending', 'รอตรวจ', 'alert'))
        : null,
      g.count > 1 ? chip('', 'แก้ซ้ำ ' + g.count + ' ครั้ง') : null
    );
    var sum = el('summary', null,
      badges,
      el('div', { class: 'ndv2-ch-title', text: g.fieldSummary + ': ' + g.target }),
      el('div', { class: 'ndv2-ch-meta', text: 'ผู้แก้: ' + g.actor + ' · ' + TH_D[g.dayParts.dow] + ' ' + fmtParts(g.dayParts) + ' ' + g.time }),
      icon('chev', 'ndv2-chev')
    );
    var kv = el('dl', { class: 'ndv2-kv' },
      el('dt', { text: 'ผู้แก้' }), el('dd', { text: g.actor + ' (' + a.label + ')' }),
      el('dt', { text: 'ผู้ถูกแก้' }), el('dd', { text: g.target }),
      el('dt', { text: 'ช่องที่แก้' }), el('dd', { text: g.fieldSummary }),
      el('dt', { text: 'ค่าเดิม → ใหม่' }), el('dd', { text: g.fromSummary + ' → ' + g.toSummary })
    );
    if (g.reasons.length) {
      kv.append(el('dt', { text: 'เหตุผลแจ้งเตือน' }), el('dd', { text: g.reasons.join(' · ') }));
    }
    var ev = el('ul', { class: 'ndv2-evidence', 'aria-label': 'หลักฐานการแก้' },
      g.evidence.map(function (line) { return el('li', { text: line }); })
    );
    var actions = el('div', { class: 'ndv2-ch-actions' });
    if (isPendingGroup(g)) {
      actions.append(el('button', { type: 'button', class: 'ndv2-btn small green', 'data-review': g.id },
        icon('check'), 'ตรวจแล้ว', el('span', { class: 'ndv2-sr', text: ': ' + g.target })));
    } else if (g.actorType === 'unknown' && g.reviewed) {
      actions.append(el('button', { type: 'button', class: 'ndv2-btn small', 'data-undo': g.id },
        icon('undo'), 'ย้อนกลับเป็นรอตรวจ', el('span', { class: 'ndv2-sr', text: ': ' + g.target })));
    }
    d.append(sum, el('div', { class: 'ndv2-ch-body' },
      kv,
      el('p', { class: 'ndv2-hint', text: 'หลักฐาน Audit Log (profile_change_logs)' }),
      ev,
      actions
    ));
    d.open = state.expanded.has(g.id);
    d.addEventListener('toggle', function () {
      if (d.open) state.expanded.add(g.id);
      else state.expanded.delete(g.id);
    });
    return d;
  }

  function fillCards(box, list, emptyText) {
    box.replaceChildren();
    if (!list.length) {
      box.append(el('p', { class: 'ndv2-empty', text: emptyText }));
      return;
    }
    list.forEach(function (g) { box.append(changeCard(g)); });
  }

  function renderReview() {
    if (!els.countBox) return;
    els.reviewBody.hidden = !state.reviewOpen;
    els.reviewFold.setAttribute('aria-expanded', String(state.reviewOpen));
    els.reviewFold.replaceChildren(icon('chev', 'ndv2-chev'), state.reviewOpen ? 'พับ' : 'เปิด', el('span', { class: 'ndv2-sr', text: ' ตรวจการแก้โปรไฟล์' }));
    if (state.profileError) {
      els.countBox.classList.remove('ok');
      els.countBox.replaceChildren(el('span', { text: 'อ่าน profile_change_logs ไม่สำเร็จ: ' + state.profileError }));
      return;
    }

    var groups = getProfileGroups();
    var pendAll = groups.filter(isPendingGroup);
    var pend = pendAll.filter(inPeriod);
    var reviewed = groups.filter(function (g) { return g.actorType === 'unknown' && g.reviewed && inPeriod(g); });
    var verified = groups.filter(function (g) { return g.actorType !== 'unknown' && inPeriod(g); });

    var pVal = els.period.value;
    var label = els.period.selectedOptions[0] ? els.period.selectedOptions[0].textContent : '';
    var pPrefix = (pVal === '0' || pVal === 'all') ? 'รอตรวจ' : 'รอตรวจใน ';

    els.countBox.replaceChildren();
    els.countBox.classList.toggle('ok', pendAll.length === 0);
    els.countBox.append(
      el('span', null, pPrefix, label, ' ', el('b', { text: String(pend.length) }), ' รายการ'),
      el('span', null, '· ค้างทั้งหมดทุกวัน ', el('b', { text: String(pendAll.length) }), ' รายการ')
    );
    if (pendAll.length > pend.length) {
      var allBtn = el('button', { type: 'button', class: 'ndv2-btn small link', text: 'ดูทุกวัน' });
      allBtn.addEventListener('click', function () {
        els.period.value = 'all';
        onPeriodChange();
        els.countBox.focus();
      });
      els.countBox.append(allBtn);
    }

    els.pendingChip.textContent = String(pend.length);
    els.reviewedChip.textContent = String(reviewed.length);
    fillCards(els.listPending, pend, pendAll.length ? 'ไม่มีรายการรอตรวจในช่วงนี้ (ยังค้างในวันอื่น)' : 'ไม่มีรายการรอตรวจ เยี่ยมมาก');
    fillCards(els.listReviewed, reviewed, 'ยังไม่มีรายการที่ตรวจแล้วในช่วงนี้');

    els.verifiedLabel.textContent = 'แอดมิน ระบบ หรือเจ้าของบัญชียืนยันผู้แก้แล้วในช่วงนี้ (' + verified.length + ') ไม่ต้องตรวจ';
    fillCards(els.listVerified, verified, 'ไม่มีรายการในช่วงนี้');

    if (state.noticeHidden || !state.reviewStack.length) {
      els.reviewNotice.hidden = true;
    } else {
      els.reviewNotice.hidden = false;
      els.noticeText.textContent = 'ตรวจแล้ว ' + state.reviewStack.length + ' รายการในรอบนี้ ย้อนกลับทีละรายการได้';
    }
  }

  function persistReviews() {
    writeLS(LS_REVIEWS, state.reviewedMap);
    if (typeof window.db === 'undefined' || !window.db) return;
    try {
      window.db.collection('_meta').doc('profile_log_reviews').set({
        reviewed: state.reviewedMap,
        updatedAt: Date.now()
      }, { merge: true }).catch(function (e) {
        console.warn('[nika-dash-v2] save profile reviews failed (kept in localStorage):', e && e.message);
      });
    } catch (_) { /* ignore */ }
  }

  function doReview(groupId) {
    var groups = getProfileGroups();
    var g = groups.find(function (x) { return x.id === groupId; });
    if (!g) return;
    var who = '';
    try { who = (window.firebase && firebase.auth && firebase.auth().currentUser && firebase.auth().currentUser.email) || 'admin'; } catch (_) { who = 'admin'; }
    g.logIds.forEach(function (lid) { state.reviewedMap[lid] = { reviewed: true, at: state.nowMs(), by: who }; });
    state.expanded.delete(groupId);
    state.reviewStack.push({ id: groupId, logIds: g.logIds.slice(), target: g.target });
    state.noticeHidden = false;
    persistReviews();
    renderMetrics();
    renderReview();
    var next = els.listPending.querySelector('details > summary');
    (next || els.countBox).focus();
  }

  function doUndo(groupId) {
    var groups = getProfileGroups();
    var g = groups.find(function (x) { return x.id === groupId; });
    var logIds = g ? g.logIds : null;
    var target = g ? g.target : '';
    for (var i = state.reviewStack.length - 1; i >= 0; i--) {
      if (state.reviewStack[i].id === groupId) {
        if (!logIds) logIds = state.reviewStack[i].logIds;
        if (!target) target = state.reviewStack[i].target;
        state.reviewStack.splice(i, 1);
        break;
      }
    }
    if (!logIds) return;
    logIds.forEach(function (lid) { state.reviewedMap[lid] = { reviewed: false, at: state.nowMs() }; });
    persistReviews();
    renderMetrics();
    renderReview();
    var back = document.querySelector('#ndv2-chg-' + groupId + ' > summary');
    if (back) back.focus();
    else els.countBox.focus();
    showToastV2('ย้อนกลับ «' + target + '» เป็นรอตรวจแล้ว');
  }

  function onPeriodChange() {
    state.noticeHidden = true;
    state.reviewOpen = true;
    renderReview();
  }

  function renderAnalytics() {
    if (!els.gameRows) return;
    els.anBody.hidden = !state.gamesOpen;
    els.anFold.setAttribute('aria-expanded', String(state.gamesOpen));
    els.anFold.replaceChildren(icon('chev', 'ndv2-chev'), state.gamesOpen ? 'พับ' : 'เปิด', el('span', { class: 'ndv2-sr', text: ' สถิติเกม' }));
    Array.prototype.forEach.call(els.sortBtns.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.sort === state.sortKey));
    });

    var an = getAnalytics();
    var ranked = rankGames(an.games, state.sortKey);
    if (!ranked.some(function (g) { return g.id === state.selectedGame; }) && ranked.length) {
      state.selectedGame = ranked[0].id;
    }

    els.gameRows.replaceChildren();
    var totalRounds = 0, totalMin = 0;
    ranked.forEach(function (g) { totalRounds += g.rounds; totalMin += g.minutes; });

    var playedCount = ranked.filter(function (g) { return g.rounds > 0; }).length;
    var defaultLimit = Math.max(5, playedCount + 2);
    var visible = state.gamesMoreOpen ? ranked : ranked.slice(0, defaultLimit);
    var hiddenGames = ranked.length - visible.length;

    visible.forEach(function (g, idx) {
      var btn = el('button', { type: 'button', class: 'ndv2-g-btn', 'data-game': g.id },
        el('span', { class: 'ndv2-rank', text: String(idx + 1) }), g.displayName);
      els.gameRows.append(el('tr', { 'aria-current': g.id === state.selectedGame ? 'true' : null },
        el('td', null, btn),
        el('td', { text: g.rounds.toLocaleString('th-TH') }),
        el('td', { text: fmtMin(g.minutes) }),
        el('td', { text: String(g.players) })
      ));
    });

    if (els.gamesMore) {
      if (ranked.length > defaultLimit) {
        els.gamesMore.hidden = false;
        els.gamesMore.setAttribute('aria-expanded', String(state.gamesMoreOpen));
        els.gamesMore.replaceChildren(icon('chev', 'ndv2-chev'), state.gamesMoreOpen ? 'ย่อเกมที่ยังไม่เล่น' : ('ดูเกมทั้งหมด (+' + hiddenGames + ')'));
      } else {
        els.gamesMore.hidden = true;
      }
    }
    els.tRounds.textContent = totalRounds.toLocaleString('th-TH');
    els.tMin.textContent = fmtMin(totalMin);
    els.tPlayers.textContent = String(an.uniquePlayers);
    renderChart(an.games);
  }

  function renderChart(gamesList) {
    if (!els.bars) return;
    var list = gamesList || getAnalytics().games;
    var g = list.find(function (x) { return x.id === state.selectedGame; }) || list[0];
    if (!g) return;

    var now = state.nowMs();
    var maxVal = Math.max.apply(null, [1].concat(g.daily));
    els.bars.replaceChildren();
    els.xlabels.replaceChildren();

    var narrow = typeof matchMedia === 'function' && matchMedia('(max-width: 420px)').matches;
    var step = narrow ? 7 : 3;

    g.daily.forEach(function (v, i) {
      var p = bkkDaysAgo(20 - i, now);
      var isToday = i === 20;
      var bar = el('span', {
        class: 'ndv2-bar' + (isToday ? ' today' : ''),
        title: fmtParts(p) + ' · ' + fmtMin(v) + ' นาที'
      });
      var h = v <= 0 ? 0 : Math.max(3, (v / maxVal) * 100);
      bar.style.height = (Number.isFinite(h) ? h : 0) + '%';
      els.bars.append(bar);

      var prev = i > 0 ? bkkDaysAgo(21 - i, now) : null;
      var monthStart = !prev || prev.m !== p.m;
      var txt = '';
      if (isToday) txt = 'วันนี้';
      else if (i === 0 || (monthStart && i >= 3 && i <= 17)) txt = p.d + ' ' + TH_M[p.m];
      else if (i % step === 0 && i < 18) txt = String(p.d);
      els.xlabels.append(el('span', { text: txt }));
    });

    var first = bkkDaysAgo(20, now);
    var todayP = bkkDaysAgo(0, now);
    var sum = g.minutes;
    var maxPlay = Math.max.apply(null, g.daily);
    els.chartTitle.textContent = g.displayName + ' · ' + fmtParts(first) + ' – ' + fmtParts(todayP);
    els.bars.setAttribute('aria-label',
      'กราฟนาทีเล่นต่อวันของ ' + g.name + ' รวม ' + fmtMin(sum) + ' นาที วันนี้ ' + fmtMin(g.daily[20]) + ' นาที สูงสุด ' + fmtMin(maxPlay) + ' นาที');
    els.chartNote.textContent = sum <= 0
      ? 'ยังไม่มีการเล่นในช่วงนี้ กราฟจึงว่าง'
      : 'รวม ' + fmtMin(sum) + ' นาที · เฉลี่ย ' + (sum / 21).toFixed(1) + ' นาที/วัน · วันนี้ ' + fmtMin(g.daily[20]) + ' นาที';
  }

  function renderPatchFilter() {
    if (!els.patchGame) return;
    var ranked = rankGames(getAnalytics().games, state.sortKey);
    els.patchGame.replaceChildren(el('option', { value: 'all', text: 'ทุกเกม' }));
    ranked.forEach(function (g) {
      if (g.id === 'secretOn') return;
      els.patchGame.append(el('option', { value: g.id, text: g.displayName }));
    });
    els.patchGame.value = state.patchFilter;
    if (!els.patchGame.value) { state.patchFilter = 'all'; els.patchGame.value = 'all'; }
  }

  function renderPatches(openId) {
    if (!els.patchList) return;
    els.patchList.replaceChildren();
    var allP = getPatches();
    var list = allP.filter(function (p) { return state.patchFilter === 'all' || p.game === state.patchFilter; }).slice(0, 20);
    if (!list.length) {
      els.patchList.append(el('p', { class: 'ndv2-empty', text: state.notesJson ? 'ยังไม่มีบันทึกอัปเดตของเกมนี้' : 'กำลังโหลดบันทึกอัปเดต…' }));
      return;
    }
    list.forEach(function (p, idx) {
      var bodyKids = [el('p', { text: p.body })];
      if (p.pr > 0) {
        bodyKids.push(el('a', {
          class: 'ndv2-pr-link',
          href: 'https://github.com/mlpditto/INTERN-PORT/pull/' + p.pr,
          target: '_blank',
          rel: 'noopener noreferrer',
          text: 'ดู Pull Request #' + p.pr
        }));
      }
      var d = el('details', { class: 'ndv2-patch', id: 'ndv2-patch-' + p.id },
        el('summary', null,
          el('span', { class: 'ndv2-ps-main' },
            el('b', { text: p.title }),
            el('span', { class: 'ndv2-ps-meta', text: p.gameName + ' · ' + p.version + ' · ' + fmtDateStr(p.dateStr) })
          ),
          icon('chev', 'ndv2-chev')
        ),
        el('div', { class: 'ndv2-pb' }, bodyKids)
      );
      d.open = openId ? (p.id === openId) : (idx === 0);
      els.patchList.append(d);
    });
  }

  function openPatch(id) {
    state.patchFilter = 'all';
    if (els.patchGame) els.patchGame.value = 'all';
    renderPatches(id);
    var d = document.getElementById('ndv2-patch-' + id);
    if (d) {
      flashEl('ndv2-patch-' + id);
      var s = d.querySelector('summary');
      if (s) s.focus();
    }
  }

  function renderZine() {
    if (!els.zineList) return;
    els.zineList.replaceChildren();
    if (state.zineError) {
      els.zineList.append(
        el('div', { class: 'ndv2-empty' },
          el('p', { text: 'เปิด Zine ไม่ได้ กรุณาตรวจสิทธิ์ของบัญชีและการเชื่อมต่อ แล้วลองอีกครั้ง' }),
          el('div', { class: 'ndv2-ch-actions', style: 'margin-top:8px' },
            el('button', { type: 'button', class: 'ndv2-btn small soft', 'data-zine-tab': '1', text: 'เปิดแท็บ 📰 Zine' })
          )
        )
      );
      return;
    }
    if (!state.zineIssues.length) {
      els.zineList.append(
        el('div', { class: 'ndv2-empty' },
          el('p', { text: 'ยังไม่มีฉบับ Zine ที่บันทึกไว้' }),
          el('div', { class: 'ndv2-ch-actions', style: 'margin-top:8px' },
            el('button', { type: 'button', class: 'ndv2-btn small primary', 'data-zine-tab': '1' }, icon('pen'), 'สร้างฉบับแรกในแท็บ Zine')
          )
        )
      );
      return;
    }

    state.zineIssues.forEach(function (z) {
      var pub = !!z.published;
      var readerCount = Array.isArray(z.readers) ? z.readers.length : 0;
      var updatedMs = tsMs(z.publishedAt || z.updatedAt);
      var dateText = updatedMs ? fmtParts(bkkParts(updatedMs)) : (z.month || '');
      var titleText = (z.no != null && z.no !== '' ? ('ฉบับที่ ' + z.no + ' · ') : '') + (z.headline || (z.group + ' ' + z.month));
      var metaText = (z.group ? z.group + ' · ' : '') + (pub ? 'เผยแพร่ ' : 'อัปเดต ') + dateText + (pub ? (' · ผู้มีสิทธิ์อ่าน ' + readerCount + ' คน') : '');

      var btn = el('button', {
        type: 'button',
        class: 'ndv2-btn small ' + (pub ? 'soft' : 'primary'),
        'data-zine-group': z.group || '',
        'data-zine-month': z.month || ''
      }, icon(pub ? 'eye' : 'pen'), pub ? 'เปิดดูในแท็บ Zine' : 'แก้ร่างต่อในแท็บ Zine');

      els.zineList.append(
        el('details', { class: 'ndv2-zine-i', id: 'ndv2-zine-' + z.id },
          el('summary', null,
            el('span', { class: 'ndv2-ps-main' },
              el('b', { text: titleText }),
              el('span', { class: 'ndv2-ps-meta', text: metaText })
            ),
            chip(pub ? 'c-ready' : 'c-draft', pub ? 'เผยแพร่แล้ว' : 'ร่าง'),
            icon('chev', 'ndv2-chev')
          ),
          el('div', { class: 'ndv2-pb' },
            z.why ? el('p', { text: z.why }) : el('p', { class: 'ndv2-hint', text: 'เดือน ' + (z.month || '—') + ' · กลุ่ม ' + (z.group || '—') }),
            el('div', { class: 'ndv2-ch-actions', style: 'margin-top:8px' }, btn)
          )
        )
      );
    });
  }

  function renderQuota() {
    if (!els.quotaStatus) return;
    var q = state.lineQuota;
    var now = state.nowMs();
    var tp = bkkParts(now);
    var nextY = tp.m === 11 ? tp.y + 1 : tp.y;
    var nextM = (tp.m + 1) % 12;
    var resetMs = Date.UTC(nextY, nextM, 1) - BKK_MS;
    var daysLeft = Math.max(1, Math.round((resetMs - bkkMidnightMs(now)) / DAY_MS));
    els.quotaReset.textContent = 'รีเซ็ต 1 ' + TH_M[nextM] + ' ' + String(nextY + 543).slice(-2) + ' (อีก ' + daysLeft + ' วัน)';

    var used = Number(q.shown || 0);
    var cap = Number(q.cap) > 0 ? Number(q.cap) : 300;
    var pct = quotaPct();
    var level = pct >= 100 || (q.apiFresh && q.api && q.api.tier === 'full')
      ? 'full'
      : (pct >= 80 || (q.apiFresh && q.api && (q.api.tier === 'critical' || q.api.tier === 'watch')))
        ? 'warn'
        : '';

    els.quotaStatus.className = 'ndv2-q-status ' + level;
    var statusMsg = 'ใช้ไป ' + used + ' จาก ' + cap + ' ข้อความ (' + pct + '%)';
    if (level === 'full') statusMsg += ' · เต็มแล้ว งดส่งแจ้งเตือน';
    else if (level === 'warn') statusMsg += ' · ใกล้เต็ม ควรลดการแจ้งเตือน';
    if (q.apiFresh && q.api && Number(q.api.projected) > 0 && (q.api.tier === 'watch' || q.api.tier === 'critical')) {
      statusMsg += ' · คาดสิ้นเดือน ~' + q.api.projected + (q.api.runOutDay ? (' (เต็มวันที่ ' + q.api.runOutDay + ')') : '');
    }
    els.quotaStatus.textContent = statusMsg;

    els.quotaMeter.className = 'ndv2-meter ' + level;
    els.quotaMeter.setAttribute('aria-valuenow', String(Math.min(100, pct)));
    els.quotaFill.style.width = Math.min(100, pct) + '%';

    els.quotaBreakdown.replaceChildren();
    var byTag = q.byTag || {};
    var keys = Object.keys(byTag).filter(function (k) { return Number(byTag[k]) > 0; })
      .sort(function (a, b) { return Number(byTag[b]) - Number(byTag[a]); });
    keys.forEach(function (k) {
      els.quotaBreakdown.append(el('li', null,
        el('span', { text: LINE_TAG_TH[k] || k }),
        el('b', { text: String(byTag[k]) })
      ));
    });
    if (q.apiFresh && used > Number(q.total || 0)) {
      els.quotaBreakdown.append(el('li', { class: 'drift' },
        el('span', { text: 'ส่งนอกระบบ / OA Manager (ส่วนต่าง)' }),
        el('b', { text: String(used - Number(q.total || 0)) })
      ));
    }
    if (!els.quotaBreakdown.children.length) {
      els.quotaBreakdown.append(el('li', null, el('span', { text: 'ยังไม่มีรายการส่งในเดือนนี้' }), el('b', { text: '0' })));
    }

    var warnBadge = pct >= 80 || level === 'full' || (q.apiFresh && q.api && q.api.tier === 'critical');
    els.menuBadge.hidden = !warnBadge;
    els.navBadge.hidden = !warnBadge;
    els.tools.querySelector('summary').setAttribute('aria-label', warnBadge ? 'More · LINE ≥ 80%' : 'More · เครื่องมือ · 더보기');
  }

  /* ---------- Search ---------- */
  function searchIndex() {
    var idx = [];
    getUpNextItems().forEach(function (q) {
      var st = ST[q.status] || ST.ready;
      idx.push({
        type: q.status === 'draft' ? 'ร่างควิซ' : 'Up next',
        ic: 'rocket',
        title: q.title,
        sub: st.label + (q.requests ? (' · มีคนขอ ' + q.requests + ' คน') : ' · ยังไม่มีคำขอ'),
        text: [q.title, q.group, q.cap, st.label, q.status === 'draft' ? 'ร่าง draft' : '', 'up next ควิซ quiz'].join(' '),
        go: function () {
          state.queueFilter = 'all';
          state.upnextOpen = true;
          state.moreOpen = true;
          renderQueue();
          flashEl('ndv2-quiz-' + q.id);
          var b = document.querySelector('#ndv2-quiz-' + q.id + ' button');
          if (b) b.focus();
        }
      });
    });

    getProfileGroups().forEach(function (g) {
      var a = ACTOR[g.actorType] || ACTOR.unknown;
      idx.push({
        type: 'ตรวจโปรไฟล์',
        ic: 'user',
        title: g.fieldSummary + ': ' + g.target,
        sub: a.label + (g.actorType === 'unknown' ? (g.reviewed ? ' · ตรวจแล้ว' : ' · รอตรวจ') : '') + ' · ' + fmtParts(g.dayParts),
        text: [g.fieldSummary, g.target, g.actor, g.fromSummary, g.toSummary, a.label, g.evidence.join(' '), 'โปรไฟล์ profile บัญชี การแก้ไข', isPendingGroup(g) ? 'รอตรวจ' : 'ตรวจแล้ว'].join(' '),
        go: function () {
          els.period.value = 'all';
          state.noticeHidden = true;
          state.expanded.add(g.id);
          state.reviewOpen = true;
          if (g.actorType !== 'unknown') els.verifiedBox.open = true;
          renderReview();
          var s = document.querySelector('#ndv2-chg-' + g.id + ' > summary');
          if (s) {
            try { s.scrollIntoView({ block: 'center' }); } catch (_) {}
            s.focus();
          }
        }
      });
    });

    getPatches().forEach(function (p) {
      idx.push({
        type: 'Patch notes',
        ic: 'flag',
        title: p.title,
        sub: p.gameName + ' · ' + p.version + ' · ' + fmtDateStr(p.dateStr),
        text: [p.title, p.body, p.version, p.gameName, 'patch notes บันทึกอัปเดต อัปเดต'].join(' '),
        go: function () { openPatch(p.id); }
      });
    });

    state.zineIssues.forEach(function (z) {
      var pub = !!z.published;
      var t = (z.no != null && z.no !== '' ? ('ฉบับที่ ' + z.no + ' · ') : '') + (z.headline || (z.group + ' ' + z.month));
      idx.push({
        type: 'Zine',
        ic: 'book',
        title: t,
        sub: (pub ? 'เผยแพร่แล้ว ' : 'ร่าง ') + (z.group || '') + ' · ' + (z.month || ''),
        text: [t, z.group, z.month, z.why, 'zine ซีน ฉบับ', pub ? 'เผยแพร่' : 'ร่าง draft'].join(' '),
        go: function () {
          var d = document.getElementById('ndv2-zine-' + z.id);
          if (d) {
            d.open = true;
            try { d.scrollIntoView({ block: 'center' }); } catch (_) {}
            var s = d.querySelector('summary');
            if (s) s.focus();
          }
        }
      });
    });

    getAnalytics().games.forEach(function (g) {
      idx.push({
        type: 'สถิติเกม',
        ic: 'chart',
        title: g.displayName,
        sub: g.rounds + ' รอบ · ' + fmtMin(g.minutes) + ' นาที',
        text: [g.name, g.th, 'สถิติ เกม analytics นาที รอบ'].join(' '),
        go: function () {
          state.selectedGame = g.id;
          state.gamesMoreOpen = true;
          state.gamesOpen = true;
          renderAnalytics();
          scrollFocus(els.chartCard);
        }
      });
    });

    idx.push({
      type: 'โควตา',
      ic: 'msg',
      title: 'โควตาข้อความ LINE',
      sub: state.lineQuota.shown + '/' + state.lineQuota.cap + ' ข้อความ (' + quotaPct() + '%)',
      text: 'โควตา line quota ข้อความ แจ้งเตือน digest',
      go: function () { scrollFocus(els.quotaH); }
    });

    return idx;
  }

  function runSearch() {
    var q = norm(els.searchInput.value);
    els.searchResults.replaceChildren();
    if (!q) {
      els.searchCount.textContent = 'ค้นได้ทั้งควิซ ร่าง การแก้โปรไฟล์ Patch notes Zine เกม และโควตา';
      return;
    }
    var terms = q.split(' ');
    var hits = searchIndex().filter(function (it) {
      var t = norm(it.title + ' ' + it.sub + ' ' + it.text);
      return terms.every(function (w) { return t.indexOf(w) >= 0; });
    });
    els.searchCount.textContent = hits.length
      ? ('พบ ' + hits.length + ' รายการ กดเพื่อไปยังรายการนั้น')
      : ('ไม่พบ «' + els.searchInput.value.trim() + '»');
    hits.slice(0, 30).forEach(function (h) {
      var b = el('button', { type: 'button' },
        el('span', { class: 'r-type' }, chip('', h.type, h.ic)),
        el('span', { class: 'r-title', text: h.title }),
        el('span', { class: 'r-sub', text: h.sub })
      );
      b.addEventListener('click', function () {
        skipReturnFocus = true;
        els.dlgSearch.close();
        h.go();
      });
      els.searchResults.append(el('li', null, b));
    });
  }

  /* ---------- Dialogs & Menu ---------- */
  function closeMenu(returnFocus) {
    if (!els.tools.open) return;
    els.tools.open = false;
    if (returnFocus) els.tools.querySelector('summary').focus();
  }

  function ensureDashboard() {
    var tab = document.getElementById('tab-sidequest');
    if (tab && !tab.classList.contains('active') && typeof window.switchTab === 'function') {
      window.switchTab('tab-sidequest');
    }
  }

  function showDialog(dlg, opener) {
    openers.set(dlg, opener || document.activeElement);
    closeMenu(false);
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  function openCreateDialog(prefill, opener) {
    els.createTitle.value = prefill || '';
    els.createErr.textContent = '';
    els.createList.replaceChildren();
    getUpNextItems().filter(function (x) { return x.status === 'create'; }).forEach(function (q) {
      els.createList.append(el('option', { value: q.title }));
    });
    showDialog(els.dlgCreate, opener);
    els.createTitle.focus();
  }

  function openFullQuizEditor(title) {
    if (typeof window.openQuizModal === 'function') {
      var ret = window.openQuizModal();
      Promise.resolve(ret).then(function () {
        var inp = document.getElementById('quiz-title');
        if (inp && title) inp.value = title;
      });
    } else {
      showToastV2('กำลังเปิดฟอร์มสร้างควิซ: ' + (title || ''));
    }
  }

  function openQuizConfirm(item, opener) {
    state.pendingOpenItem = item;
    els.openText.textContent = 'เปิดควิซ «' + item.title + '» ให้ผู้เล่นทุกคน';
    els.openQuota.textContent = 'โควตา LINE เดือนนี้: ' + state.lineQuota.shown + '/' + state.lineQuota.cap + ' ข้อความ (' + quotaPct() + '%) · การเปิดควิซไม่ได้ส่งข้อความ LINE ทันที';
    showDialog(els.dlgOpen, opener);
  }

  function bindEvents() {
    els.quizAll.addEventListener('click', goQuizTable);

    els.queueFilters.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-filter]');
      if (!b) return;
      state.queueFilter = b.dataset.filter;
      state.upnextOpen = true;
      renderQueue();
    });

    els.upnextFold.addEventListener('click', function () {
      state.upnextOpen = !state.upnextOpen;
      renderQueue();
    });

    els.queueMore.addEventListener('click', function () {
      state.moreOpen = !state.moreOpen;
      renderQueue();
      els.queueMore.focus();
    });

    els.queueList.addEventListener('click', function (e) {
      var relBtn = e.target.closest('button[data-rel-id]');
      if (relBtn) {
        if (typeof window.openQuizModal === 'function') window.openQuizModal(relBtn.dataset.relId);
        return;
      }
      var b = e.target.closest('button[data-act]');
      if (!b) return;
      var item = getUpNextItems().find(function (x) { return x.id === b.dataset.id; });
      if (!item) return;
      if (item.status === 'create') {
        openCreateDialog(item.title, b);
      } else if (item.status === 'draft') {
        openFullQuizEditor(item.title);
      } else if (item.status === 'ready') {
        openQuizConfirm(item, b);
      } else if (item.quizId && typeof window.openQuizModal === 'function') {
        window.openQuizModal(item.quizId);
      }
    });

    els.openConfirm.addEventListener('click', function () {
      var item = state.pendingOpenItem;
      els.dlgOpen.close();
      if (!item || !item.quizId) return;
      if (typeof window.toggleQuizStatus === 'function') {
        window.toggleQuizStatus(item.quizId, false);
        showToastV2('สั่งเปิดควิซ «' + item.title + '» แล้ว');
      }
    });

    els.createBtn.addEventListener('click', function () {
      window.createMenuPick(function () {
        ensureDashboard();
        openCreateDialog('', document.getElementById('btn-create'));
      });
    });
    els.createFullBtn.addEventListener('click', function () {
      var title = els.createTitle.value.trim().replace(/\s+/g, ' ');
      skipReturnFocus = true;
      els.dlgCreate.close();
      openFullQuizEditor(title);
    });

    els.createForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var title = els.createTitle.value.trim().replace(/\s+/g, ' ');
      if (!title) { els.createErr.textContent = 'กรุณาพิมพ์ชื่อหัวข้อ'; return; }
      var nk = norm(title);

      // Check existing real quizzes + current Up next items
      var allReal = Array.isArray(window.quizzesData) ? window.quizzesData : [];
      var dupReal = allReal.find(function (q) { return q && q.isPoll !== true && norm(q.title) === nk; });
      if (dupReal) {
        els.createErr.textContent = 'มีควิซชื่อนี้อยู่แล้ว สถานะ: ' + (dupReal.isActive ? 'เปิดอยู่' : 'พร้อมเปิด');
        return;
      }
      var curItems = getUpNextItems();
      var dupItem = curItems.find(function (x) { return norm(x.title) === nk; });
      if (dupItem && dupItem.status !== 'create') {
        els.createErr.textContent = 'มีหัวข้อนี้แล้ว สถานะ: ' + (ST[dupItem.status] ? ST[dupItem.status].label : dupItem.status);
        return;
      }

      var newDraft = {
        id: 'd-' + Date.now().toString(36) + '-' + state.drafts.length,
        title: title,
        group: dupItem ? 'ร่างจากคำขอ' : 'ร่างใหม่',
        createdAt: state.nowMs()
      };
      state.drafts.push(newDraft);
      writeLS(LS_DRAFTS, state.drafts);

      els.dlgCreate.close();
      if (state.queueFilter !== 'create') {
        state.queueFilter = 'all';
        state.upnextOpen = true;
        state.moreOpen = true;
      }
      renderMetrics();
      renderQueue();
      flashEl('ndv2-quiz-' + newDraft.id);
      showToastV2(dupItem ? 'ผูกร่างกับหัวข้อใน Up next แล้ว' : 'บันทึกร่างใหม่ลงคิว Up next แล้ว');
    });

    els.reviewPanel.addEventListener('click', function (e) {
      var r = e.target.closest('[data-review]');
      if (r) { doReview(r.dataset.review); return; }
      var u = e.target.closest('[data-undo]');
      if (u) doUndo(u.dataset.undo);
    });
    els.undoLast.addEventListener('click', function () {
      var top = state.reviewStack[state.reviewStack.length - 1];
      if (top) doUndo(top.id);
    });
    els.noticeClose.addEventListener('click', function () {
      state.noticeHidden = true;
      renderReview();
      els.countBox.focus();
    });
    els.period.addEventListener('change', onPeriodChange);
    els.reviewFold.addEventListener('click', function () {
      state.reviewOpen = !state.reviewOpen;
      renderReview();
    });

    els.sortBtns.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-sort]');
      if (!b) return;
      state.sortKey = b.dataset.sort;
      state.gamesOpen = true;
      renderAnalytics();
      renderPatchFilter();
    });

    els.anFold.addEventListener('click', function () {
      state.gamesOpen = !state.gamesOpen;
      renderAnalytics();
    });

    els.gamesMore.addEventListener('click', function () {
      state.gamesMoreOpen = !state.gamesMoreOpen;
      renderAnalytics();
      els.gamesMore.focus();
    });

    els.gtDetailToggle.addEventListener('click', function () {
      state.showLegacyGt = !state.showLegacyGt;
      els.gtDetailToggle.setAttribute('aria-pressed', String(state.showLegacyGt));
      var tab = document.getElementById('tab-sidequest');
      if (tab) tab.classList.toggle('ndv2-show-gt-detail', state.showLegacyGt);
      if (state.showLegacyGt) {
        if (window.gameAdmin && typeof window.gameAdmin.refresh === 'function') window.gameAdmin.refresh();
        var gt = document.getElementById('gt-admin');
        if (gt && !gt.hidden) scrollFocus(gt);
      }
    });

    els.gameRows.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-game]');
      if (!b) return;
      state.selectedGame = b.dataset.game;
      renderAnalytics();
      var again = els.gameRows.querySelector('[data-game="' + state.selectedGame + '"]');
      if (typeof matchMedia === 'function' && matchMedia('(max-width: 920px)').matches) scrollFocus(els.chartCard);
      else if (again) again.focus();
    });

    els.patchGame.addEventListener('change', function () {
      state.patchFilter = els.patchGame.value;
      renderPatches();
    });

    els.zineList.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-zine-group], button[data-zine-tab]');
      if (!b) return;
      if (typeof window.switchTab === 'function') window.switchTab('tab-zine');
      if (b.dataset.zineGroup && typeof window.zineSetGroup === 'function') window.zineSetGroup(b.dataset.zineGroup);
      if (b.dataset.zineMonth && typeof window.zineSetMonth === 'function') window.zineSetMonth(b.dataset.zineMonth);
    });

    els.quotaDigestBtn.addEventListener('click', function () {
      if (typeof window.toggleLineUsagePop === 'function') {
        var pop = document.getElementById('line-usage-pop');
        if (pop && pop.hidden) window.toggleLineUsagePop();
        if (pop) scrollFocus(pop);
      }
    });

    els.searchInput.addEventListener('input', runSearch);
    els.searchBtn.addEventListener('click', function (e) {
      ensureDashboard();
      els.searchInput.value = '';
      runSearch();
      showDialog(els.dlgSearch, e.currentTarget);
      els.searchInput.focus();
    });

    [els.dlgSearch, els.dlgCreate, els.dlgOpen].forEach(function (dlg) {
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg) {
          var r = dlg.getBoundingClientRect();
          var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
          if (!inside) dlg.close();
        }
        if (e.target.closest('[data-close]')) dlg.close();
      });
      dlg.addEventListener('close', function () {
        var op = openers.get(dlg);
        if (skipReturnFocus) { skipReturnFocus = false; return; }
        if (op && op.isConnected) op.focus();
        else els.upnextH.focus();
      });
    });

    els.patchJump.addEventListener('click', function () { scrollFocus(els.patchH); });
    document.getElementById('nika-line').addEventListener('click', function () {
      ensureDashboard();
      scrollFocus(els.quotaH);
    });
    document.addEventListener('click', function (e) {
      if (!els.tools.contains(e.target)) closeMenu(false);
      else if (e.target.closest('button')) closeMenu(els.tools.contains(document.activeElement));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && els.tools.open) {
        e.preventDefault();
        closeMenu(true);
      }
    });
    document.addEventListener('focusin', function (e) {
      if (!els.tools.contains(e.target)) closeMenu(false);
    });

    if (smallMQ && typeof smallMQ.addEventListener === 'function') {
      smallMQ.addEventListener('change', renderQueue);
    }

    var rzTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rzTimer);
      rzTimer = setTimeout(function () { renderChart(); }, 150);
    });
  }

  /* ---------- Data loaders (real Firestore + game-patch-notes.json) ---------- */
  function loadProfileLogs(force) {
    if (typeof window.db === 'undefined' || !window.db) return;
    var now = state.nowMs();
    if (!force && now - state.profileLoadedAt < 5 * 60000) return;
    state.profileLoadedAt = now;

    var pRecent = window.db.collection('profile_change_logs').orderBy('at', 'desc').limit(200).get();
    var pSusAll = window.db.collection('profile_change_logs').where('suspicious', '==', true).orderBy('at', 'desc').limit(200).get();
    var pMeta = window.db.collection('_meta').doc('profile_log_reviews').get().catch(function () { return null; });

    Promise.all([pRecent, pSusAll, pMeta]).then(function (res) {
      var byId = {};
      [res[0], res[1]].forEach(function (snap) {
        if (!snap || !snap.docs) return;
        snap.docs.forEach(function (d) {
          byId[d.id] = Object.assign({ id: d.id }, d.data());
        });
      });
      state.rawProfileLogs = Object.keys(byId).map(function (k) { return byId[k]; });
      var metaDoc = res[2];
      if (metaDoc && metaDoc.exists) {
        var md = metaDoc.data() || {};
        if (md.reviewed && typeof md.reviewed === 'object') {
          var merged = Object.assign({}, md.reviewed);
          Object.keys(state.reviewedMap).forEach(function (k) {
            var local = state.reviewedMap[k], remote = merged[k];
            var lAt = (local && local.at) || 0, rAt = (remote && remote.at) || 0;
            if (!remote || lAt >= rAt) merged[k] = local;
          });
          state.reviewedMap = merged;
          writeLS(LS_REVIEWS, state.reviewedMap);
        }
      }
      state.profileLoaded = true;
      state.profileError = null;
      renderMetrics();
      renderReview();
    }).catch(function (e) {
      state.profileError = (e && e.message) || 'read failed';
      renderReview();
    });
  }

  function loadGamePlays21d(force) {
    if (typeof window.db === 'undefined' || !window.db) return;
    var now = state.nowMs();
    if (!force && now - state.playsLoadedAt < 5 * 60000) return;
    state.playsLoadedAt = now;

    var since = bkkMidnightMs(now) - 20 * DAY_MS;
    window.db.collection('game_plays').where('endedAt', '>=', since).get()
      .then(function (snap) {
        state.rawPlays = snap.docs.map(function (d) { return d.data(); });
        renderMetrics();
        renderAnalytics();
        renderPatchFilter();
      })
      .catch(function (e) {
        console.warn('[nika-dash-v2] game_plays 21d read failed:', e && e.message);
      });
  }

  function loadPatchNotes() {
    if (state.notesFetched || typeof fetch !== 'function') return;
    state.notesFetched = true;
    var v = (/V\d+\.\d+/.exec(document.title || '') || [''])[0];
    fetch('game-patch-notes.json?v=' + encodeURIComponent(v))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && typeof j === 'object' && !Array.isArray(j)) {
          state.notesJson = j;
          renderPatchFilter();
          renderPatches();
        }
      })
      .catch(function () { /* keep empty state */ });
  }

  function loadZineIssues(force) {
    if (typeof window.db === 'undefined' || !window.db) return;
    var now = state.nowMs();
    if (!force && now - state.zineLoadedAt < 5 * 60000) return;
    state.zineLoadedAt = now;

    window.db.collection('zine_issues').limit(20).get()
      .then(function (snap) {
        state.zineIssues = snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); })
          .sort(function (a, b) {
            return String(b.month || '').localeCompare(String(a.month || '')) || (tsMs(b.updatedAt) - tsMs(a.updatedAt));
          })
          .slice(0, 10);
        state.zineError = null;
        renderZine();
      })
      .catch(function (e) {
        state.zineError = (e && e.message) || 'permission-denied';
        renderZine();
      });
  }

  function renderAll() {
    mount();
    if (!state.mounted) return;
    renderMetrics();
    renderQuizReview();
    renderCover();
    renderQueue();
    renderReview();
    renderAnalytics();
    renderPatchFilter();
    renderPatches();
    renderZine();
    renderQuota();
  }

  function refresh(force) {
    mount();
    if (!state.mounted) return;
    if (window._nikaLineUsageState) {
      state.lineQuota = Object.assign({ loaded: true }, window._nikaLineUsageState);
    }
    renderAll();
    loadProfileLogs(force);
    loadGamePlays21d(force);
    loadPatchNotes();
    loadZineIssues(force);
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (document.getElementById('nika-dash-v2')) renderAll();
  });

  window.nikaDashV2 = {
    refresh: refresh,
    renderAll: renderAll,
    onUpNext: function () { if (state.mounted) { renderMetrics(); renderQueue(); } },
    onPendingQuizzes: function (list) {
      state.pendingQuizzes = Array.isArray(list) ? list : [];
      if (state.mounted) { renderMetrics(); renderQuizReview(); }
    },
    onCases: function (list) {
      state.cases = Array.isArray(list) ? list : [];
      if (state.mounted) renderCover();
    },
    onLineQuota: function (q) {
      if (!q) return;
      state.lineQuota = Object.assign({ loaded: true }, q);
      if (state.mounted) { renderMetrics(); renderQuota(); }
    },
    // Pure exports + test setters for automated QA
    _buildUpNext: buildUpNextItems,
    _filterUpNext: filterUpNext,
    _buildProfileGroups: buildProfileGroups,
    _buildGameAnalytics: buildGameAnalytics,
    _rankGames: rankGames,
    _buildPatchList: buildPatchList,
    _setTestClock: function (ms) { state.nowMs = function () { return ms; }; },
    _setTestData: function (o) {
      mount();
      if (!o) return;
      if ('drafts' in o) state.drafts = o.drafts || [];
      if ('reviewedMap' in o) state.reviewedMap = o.reviewedMap || {};
      if ('profileLogs' in o) { state.rawProfileLogs = o.profileLogs || []; state.profileLoaded = true; state.profileError = null; }
      if ('plays' in o) state.rawPlays = o.plays || [];
      if ('notesJson' in o) { state.notesJson = o.notesJson; state.notesFetched = true; }
      if ('zineIssues' in o) { state.zineIssues = o.zineIssues || []; state.zineError = null; }
      if ('zineError' in o) state.zineError = o.zineError;
      if ('lineQuota' in o) state.lineQuota = Object.assign({ loaded: true }, o.lineQuota);
      if ('pendingQuizzes' in o) state.pendingQuizzes = o.pendingQuizzes;
      if ('cases' in o) state.cases = o.cases;
      renderAll();
    }
  };
})();
