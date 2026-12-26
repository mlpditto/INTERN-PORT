// V101.393 (owner 2026-11-28: "ปรับชื่อเกมเป็นภาษาอังกฤษ แล้ว hover เป็นภาษาไทย กับ เกาหลี") on the REAL index.html.
// The game names show in English — phone row (short): Cereal · Wolf · Count · Shadow · Secret · Carry 13 · Memory · Midnight · Sealed; PC 🎮 menu (full): Werewolf ·
// Count Fast · Shadow tiles · Secret number; the popup titles the same. Hover (title) = a Thai line + a Korean line, whatever the
// language button says (no data-th-title / data-kr-title on them, so lang-toggle.js does not rewrite it). All six names fit 320 px.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const TIPS = [
  'นับไว · นับสี่เหลี่ยม นับลูกบาศก์\n빨리 세기 · 사각형과 큐브\n👥 1 · 🌐 2–6',   // V101.500 + the 🌐 room (2–6)
  'เลขลับ · ทายเลขของบอท 1–100\n비밀 숫자 · 봇의 1–100 맞히기\n👥 🤖 2 · 🌐 2–6',
  'ไพ่เงา · ดวลเลขลับกับบอท\n그림자 패 · 봇과 숫자 대결\n👥 🤖 2 · 🌐 2',
  'Carry 13 · ห้ามแบกถึง 13\n돌 나르기 13 · 13을 넘기지 마세요\n👥 🤖 3–7 · 🌐 2–7',
  'Cereal Killer · เกมนักสืบ 2–3 คน\nCereal Killer · 2–3인 추리 게임\n👥 🤖 2–3 · 🌐 2–3',
  'Memory Fracture · จำชั้นยา หาจุดที่เปลี่ยน\nMemory Fracture · 선반을 기억하고 바뀐 곳 찾기\n👥 1 · 🌐 2–7',
  'มนุษย์หมาป่า · บทบาทลับ · เล่นกับบอทหรือเพื่อน\n늑대인간 · 숨겨진 역할 · 봇이나 친구와 대결\n👥 🤖 5–12 · 🌐 2–12',
  'Midnight Market · สลับไพ่คว่ำให้ตรงใจนายหน้า\n미드나잇 마켓 · 카드를 바꿔 장물아비와 맞추기\n👥 🤖 4–7 · 🌐 3–7',
  'Sealed Bid · ประมูลลับ ใครให้สูงสุดได้รางวัล\n실드 비드 · 비밀 입찰, 최고가가 상품을 가져가요\n👥 🤖 3–6 · 🌐 2–6',
  "Liar's Ledger · บลัฟยอดรวมไพ่ลับ จับโกหกให้ทัน\n라이어스 레저 · 숨긴 카드 합으로 블러핑, 거짓말을 잡아요\n👥 🤖 2–6 · 🌐 2–6",
  'Blind Grid · เลือกช่องลับพร้อมกัน ต่อกลุ่มให้ใหญ่ที่สุด\n블라인드 그리드 · 동시에 비밀로 칸을 골라 가장 큰 무리를 만들어요\n👥 🤖 2 · 🌐 2',   // V101.454 ♟ · V101.507 🌐 2
  'House Rule · กฎลับของบ้าน วางไพ่ให้เข้ากฎแล้วทายให้ถูก\n하우스 룰 · 숨은 규칙에 맞게 카드를 내고 규칙을 맞혀요\n👥 🤖 2–9',   // V101.453 🎲 · owner 2026-12-26 up to 9
  'Half-Lit Room · ห้องครึ่งแสง หนีออกจากห้องด้วยกัน แต่ละเครื่องเห็นคำใบ้แค่ครึ่งเดียว\n반쯤 밝은 방 · 함께 방을 탈출해요, 휴대폰마다 단서의 절반만 보여요\n👥 🤖 1 · 🌐 2–4',   // V101.455 🔦,
  'Party Night · ปาร์ตี้มินิเกม ทุกคนเล่นพร้อมกัน\n파티 나이트 · 모두 동시에 하는 미니게임\n👥 🤖 3–6 · 🌐 2–6',   // V101.509 🌐 Friends
  'Signal Market · ตลาดหุ้นกฎลับ เผยกฎทีละคำ\n시그널 마켓 · 숨은 규칙 주식 시장\n👥 🤖 4–10',   // V101.500 a table of 4–10 seats (was 1–10)
  'Mosaic Auction · โมเสกประมูล ประมูลปิดซองเรียงแผ่นให้ได้เส้น\n모자이크 옥션 · 비밀 입찰로 타일을 모아 줄 만들기\n👥 🤖 6–9',   // V101.477 ◈ · owner 2026-12-26 up to 9
  'Tide Vault · ห้องนิรภัยน้ำขึ้น ดำน้ำเก็บไข่มุกก่อนน้ำท่วมถ้ำ\n타이드 볼트 · 물이 차기 전에 진주를 모아 나오기\n👥 🤖 3–9',   // V101.478 ⛵ · owner 2026-12-26 up to 9
  'Fume Hall · ห้องแล็บแก๊สรั่ว อ่านแถบตรวจ เลือกใส่หน้ากาก เก็บตัวอย่าง\n퓸 홀 · 검사지를 읽고 마스크를 고르고 샘플 모으기\n👥 🤖 3–9',   // V101.496 🧪 · owner 2026-12-26 up to 9
  'KARA-O · คาราโอเกะยา เติมคำในเพลงให้ทันจังหวะ\nKARA-O 노래방 · 박자에 맞춰 빈칸 채우기\n👥 1',   // V101.519 🎤 solo
  'Label Snap · แยกฉลากไว อ่านชิ้นส่วนฉลาก แตะการ์ดยาให้ไวกว่าบอท\n라벨 스냅 · 라벨 조각을 보고 약 카드를 먼저 누르기\n👥 🤖 4–9',   // V101.534 💊 · owner 2026-12-26 up to 9, default still 4
  'CODE ICH · กล่องฉุกเฉิน CODE ICH เปิดกล่องยาฉุกเฉินให้ทันเวลา\n코드 ICH · 응급 키트 빠르게 열기\n👥 1',   // V101.572 🚨 solo
  'Kidney Rescue · ไตกู้ภัย เลือกทางของยาเมทฟอร์มินจากค่า eGFR\n신장 구조대 · eGFR 보고 메트포르민 결정하기\n👥 1',   // V101.574 🫘 solo
  'NSAID Triage · ฝึกคัดกรอง NSAIDs 5 เคสสมมติ ซักประวัติแล้วดูเฉลย\nNSAID 선별 연습 · 가상 사례 5개로 문진하고 정답 확인\n👥 1',   // V101.591 🩺 solo
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    for (const k of ['bwAnimSeen', 'spotAnimSeen', 'gamesRowOpen', 'internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'bwTourSeen', 'countTourSeen', 'countAnimSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'r13AnimSeen', 'sgTourSeen', 'sgAnimSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all'); localStorage.setItem('cerealCoachSeen', 'all');
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });

  const read = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].map((b) => {
    const s = b.querySelector('small');
    return { name: b.innerText.replace(/\s+/g, ' ').trim(), tip: b.title, aria: b.getAttribute('aria-label'), swap: b.hasAttribute('data-th-title') || b.hasAttribute('data-kr-title'), cut: s.scrollWidth > s.clientWidth, h: Math.round(b.getBoundingClientRect().height) };
  }), sel);

  // phone row: short English names, Thai + Korean on hover
  let r = await read('#u-games-row .u-game');
  assert.deepEqual(r.map((x) => x.name), ['🧊 Count', '🔢 Secret', '⚫ Shadow', '🪨 Carry 13', '🥣 Cereal', '🪞 Memory', '🐺 Wolf', '🌙 Midnight', '💰 Sealed', '🃏 Liar', '♟ Grid', '🎲 House', '🔦 Half-Lit', '🎪 Party', '📈 Signal', '◈ Mosaic', '⛵ Tide', '🧪 Fume', '🎤 KARA-O', '💊 Snap', '🚨 ICH', '🫘 Kidney', '🩺 NSAID'], 'phone row: English names');
  assert.deepEqual(r.map((x) => x.tip), TIPS, 'phone row: hover = a Thai line + a Korean line + 👥 players');
  assert.deepEqual(r.map((x) => x.aria), ['Count Fast game · with friends', 'Secret number game · with friends', 'Shadow tiles game · with friends', 'Carry 13 game · with friends', 'Cereal Killer game · with friends', 'Memory Fracture game · with friends', 'Werewolf game · with friends', 'Midnight Market game · with friends', 'Sealed Bid game · with friends', "Liar's Ledger game · with friends", 'Blind Grid game · with friends', 'House Rule game', 'Half-Lit Room game · with friends', 'Party Night game · with friends', 'Signal Market game', 'Mosaic Auction game', 'Tide Vault game', 'Fume Hall game', 'KARA-O game', 'Label Snap game', 'CODE ICH game', 'Kidney Rescue game', 'NSAID Triage practice game'], 'the English name stays for screen readers');
  assert.ok(r.every((x) => !x.swap), 'no data-th-title / data-kr-title: the language button cannot rewrite the hover');
  for (const w of [390, 360, 320]) {
    await page.setViewportSize({ width: w, height: 800 });
    assert.deepEqual((await read('#u-games-row .u-game')).filter((x) => x.cut).map((x) => x.name), [], w + ' px: no name is cut');
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // the language button (EN → KR → TH → K·T) leaves the names and the hover alone
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => window.cycleLang());
    r = await read('#u-games-row .u-game');
    assert.deepEqual(r.map((x) => x.tip), TIPS, 'language state ' + (i + 1) + ': the hover is the same');
    assert.deepEqual(r.map((x) => x.name), ['🧊 Count', '🔢 Secret', '⚫ Shadow', '🪨 Carry 13', '🥣 Cereal', '🪞 Memory', '🐺 Wolf', '🌙 Midnight', '💰 Sealed', '🃏 Liar', '♟ Grid', '🎲 House', '🔦 Half-Lit', '🎪 Party', '📈 Signal', '◈ Mosaic', '⛵ Tide', '🧪 Fume', '🎤 KARA-O', '💊 Snap', '🚨 ICH', '🫘 Kidney', '🩺 NSAID']);
  }
  await page.evaluate(() => window.cycleLang());   // back to EN

  // popup titles: English, the Thai · Korean name on hover
  for (const [id, modal, name, tip] of [['sch-wolf-btn', 'wolfModal', '🐺 Werewolf', 'มนุษย์หมาป่า · 늑대인간'], ['sch-count-btn', 'countModal', '🧊 Count Fast', 'นับไว · 빨리 세기'], ['sch-bw-btn', 'bwModal', '⚫⚪ Shadow tiles', 'ไพ่เงา · 그림자 패'], ['sch-sn-btn', 'snModal', '🔢 Secret number', 'เลขลับ · 비밀 숫자']]) {
    await page.click('#' + id);
    const t = await page.$eval('#' + modal + ' h3', (h) => ({ name: h.innerText.trim(), tip: h.title || (h.querySelector('[title]') || {}).title || '' }));
    assert.deepEqual(t, { name, tip }, modal + ': English title, Thai · Korean on hover');
    await page.evaluate((m) => { document.getElementById(m).style.display = 'none'; }, modal);
  }

  // PC 🎮 menu: full English names, one line each
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.click('#u-games-chip');
  r = await read('#u-games-menu button');
  assert.deepEqual(r.map((x) => x.name), ['🧊 Count Fast count shapes', '🔢 Secret number guess 1–100', '⚫ Shadow tiles number duel', '🪨 Carry 13 stay under 13', '🥣 Cereal 2–3 player detective', '🪞 Memory Fracture spot changes', '🐺 Werewolf hidden roles', '🌙 Midnight Market swap & match', '💰 Sealed Bid bid in secret', "🃏 Liar's Ledger bluff the total", '♟ Blind Grid secret squares', '🎲 House Rule guess the rule', '🔦 Half-Lit Room escape together', '🎪 Party Night mini-game night', '📈 Signal Market hidden-rule market', '◈ Mosaic Auction sealed tile auction', '⛵ Tide Vault dive & bank pearls', '🧪 Fume Hall masks & test strips', '🎤 KARA-O fill the drug song', '💊 Label Snap read the label fast', '🚨 CODE ICH fast-track drug box', '🫘 Kidney Rescue metformin & eGFR', '🩺 NSAID Triage 5 practice cases'], 'PC menu: English names and English subtitles (V101.394)');
  assert.deepEqual(r.map((x) => x.tip), TIPS, 'PC menu: hover = a Thai line + a Korean line + 👥 players');
  assert.ok(r.every((x) => x.h <= 44 && x.h === r[0].h && !x.swap), 'PC menu: every row stays one line (40 px, 44 px on a touch screen) ' + JSON.stringify(r.map((x) => x.h)));

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('game-names-qa: OK — phone row Cereal · Wolf · Count · Shadow · Secret · Carry 13 · Memory · Midnight · Sealed (none cut at 320 px); PC menu Werewolf · Count Fast · Shadow tiles · Secret number on one line each; popup titles in English; hover = Thai + Korean in every language state');
})().catch((e) => { console.error(e); process.exit(1); });
