/* V101.529 📈 Signal Market · 👀 Watch bots + 🎙️ the commentary team (owner 2026-12-12 "เพิ่ม Version ดูบอต แข่งแล้วมีทีมบรรยายให้ฟัง",
   docs/features/signal-watch.md). Pure — no DOM, no Firestore, no awardAct: event detection + line picking for the booth, so
   scripts/signal-commentary-check.cjs can run whole watch nights in node. V101.569 every line is read aloud (speech / clipFor below).
   Two voices: 🎙️ Max (pbp, play-by-play) · 📊 Mai (ana, analyst). Each line = { who, key, i, en, th, ko } — English first, the Thai
   line under it, Korean on hover (signal.js draws it).
   Doc rule → code: C2 events (startLines · botAct big trade · closeLines move/calm · hint · lead · read · endLines) · C3 the
   placeholders filled from the game · V101.531 🔊 V3–V5 clipFor() / voiceQueue() / voiced() (signal.js plays the clips) · C4 pick() (≥ 3 templates a voice, never the same template twice in a row for a voice) ·
   C5 one big-trade line a round (booth.bigAt), ≤ 4 lines a close (two events × two voices) · C6 no rule name / text ever in a line
   (only stocks, bots, numbers) · W2 mixLevels() (🎲 Mixed: Easy + Medium + Hard at every table of ≥ 3 seats).
   The booth never touches g's random stream (its own rng) and never changes g — the market is the play mode's (W3).
   window.SignalCommentary (module.exports for the checks). */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.SignalCommentary = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var BIG = 400, MOVE = 5, READ_Q = 2, READ_P = 8, MAX_CLOSE = 4, QCAP = 8;   // V101.543 C5 ≤ 8 lines wait (trade lines drop first)
    var CAST = { pbp: { icon: '🎙️', name: 'Max', role: 'play-by-play', th: 'ผู้บรรยาย', ko: '캐스터' },
        ana: { icon: '📊', name: 'Mai', role: 'analyst', th: 'นักวิเคราะห์', ko: '해설' } };
    // the stock words in Thai / Korean (signal-rules.js STOCKS keeps the English name + the Thai hover word)
    var KO = ['에너지', '테크', '헬스', '리테일', '푸드', '여행', '미디어'];

    /* the template pools: key → { pbp: [[en, th, ko]…], ana: […] } — C4: at least 3 a voice.
       {b} bot · {b2} the other bot · {s} stock · {p} % · {v} 🪙 value · {q} shares · {r} round · {R} rounds · {h} hint % ·
       {w} wealth · {m} margin · {k} a count · {f} a price */
    var T = {
        start: {
            pbp: [
                ['{b} step onto the floor: {R} rounds, 500 🪙 each!', '{b} ลงสนามแล้วครับ {R} รอบ ทุนคนละ 500 🪙!', '{b} 입장! {R}라운드, 각자 500 🪙!'],
                ['This game it is {b}. {k} bots, {R} rounds!', 'เกมนี้พบกับ {b} ครับ {k} บอท {R} รอบ!', '이번 게임 선수: {b}. 봇 {k}명, {R}라운드!'],
                ['The bell rings for {b}!', 'ระฆังดังแล้วครับ สำหรับ {b}!', '개장 종이 울립니다: {b}!']
            ],
            ana: [
                ['{k} bots, one hidden rule set. First to decode it takes control.', 'บอท {k} ตัว กฎลับชุดเดียวกัน ใครถอดได้ก่อน คนนั้นคุมเกมค่ะ', '봇 {k}명, 숨은 규칙은 하나. 먼저 푸는 쪽이 주도합니다.'],
                ['All {k} start level. Watch who buys first.', 'ทั้ง {k} ตัวเริ่มเท่ากันหมด จับตาว่าใครซื้อก่อนค่ะ', '{k}명 모두 같은 출발선. 누가 먼저 사는지 보세요.'],
                ['All 7 stocks open at 100 🪙. Let us see where the {k} bots go.', 'หุ้นทั้ง 7 ตัวเปิดที่ 100 🪙 มาดูกันว่าบอท {k} ตัวจะไปทางไหนค่ะ', '7개 종목 모두 100 🪙에서 시작. 봇 {k}명의 선택을 봅시다.']
            ]
        },
        up: {
            pbp: [
                ['Round {r} closes: {s} rockets up {p}% to {f} 🪙!', 'ปิดรอบ {r} {s} พุ่ง {p}% เป็น {f} 🪙 ครับ!', '{r}라운드 마감: {s} {p}% 급등, {f} 🪙!'],
                ['Big green on the board: {s} +{p}%!', 'เขียวเต็มกระดานครับ {s} +{p}%!', '전광판이 초록빛: {s} +{p}%!'],
                ['{b} holds {q} of {s}, and it just jumped {p}%!', '{b} ถือ {s} อยู่ {q} หุ้น แล้วมันพุ่ง {p}% ครับ!', '{b} 보유 {s} {q}주, 방금 {p}% 뛰었습니다!'],
                ['{s} leads the close, up {p}% to {f} 🪙.', '{s} นำตลาดรอบนี้ ขึ้น {p}% เป็น {f} 🪙 ครับ', '{s} 이번 마감 1위, {p}% 올라 {f} 🪙.']
            ],
            ana: [
                ['{b} is smiling: {q} of {s} in the bag.', '{b} ยิ้มแล้วค่ะ มี {s} ในมือ {q} หุ้น', '{b} 웃고 있어요. {s} {q}주 보유.'],
                ['A {p}% jump on {s} is its hidden rule at work.', '{s} ขึ้น {p}% นี่คือกฎลับของมันทำงานค่ะ', '{s} {p}% 상승은 숨은 규칙의 힘이에요.'],
                ['Look at what happened just before {s} moved. It may repeat.', 'ลองย้อนดูว่าก่อน {s} ขยับเกิดอะไรขึ้น อาจเกิดซ้ำได้ค่ะ', '{s} 움직임 직전 상황을 보세요. 반복될 수 있어요.'],
                ['{s} now costs {f} 🪙. Chase it, or wait?', '{s} ราคา {f} 🪙 แล้ว จะไล่ซื้อหรือรอดีคะ', '{s} 이제 {f} 🪙. 따라 살까요, 기다릴까요?']
            ]
        },
        down: {
            pbp: [
                ['Ouch! {s} drops {p}% at the round {r} close.', 'โอ๊ย! {s} ร่วง {p}% ตอนปิดรอบ {r} ครับ', '아이고! {r}라운드 마감, {s} {p}% 하락.'],
                ['Red on the board: {s} slides {p}% to {f} 🪙.', 'แดงเต็มกระดานครับ {s} ไหลลง {p}% เหลือ {f} 🪙', '전광판이 빨간빛: {s} {p}% 내려 {f} 🪙.'],
                ['{b} is caught holding {q} of {s}, down {p}%!', '{b} ติด {s} อยู่ {q} หุ้น ลง {p}% ครับ!', '{b} 물렸습니다! {s} {q}주, {p}% 하락!'],
                ['{s} takes the hit this close, down {p}%.', '{s} โดนหนักสุดรอบนี้ ลง {p}% ครับ', '{s} 이번 마감 최대 타격, {p}% 하락.']
            ],
            ana: [
                ['{b} has to decide: hold those {q} of {s}, or sell.', '{b} ต้องเลือกแล้วค่ะ จะถือ {s} {q} หุ้นต่อ หรือขาย', '{b} 선택의 시간: {s} {q}주, 버틸까 팔까.'],
                ['The {p}% drop on {s} was written in its rule. Who saw it coming?', '{s} ลง {p}% ตามกฎของมัน ใครเห็นล่วงหน้าบ้างคะ', '{s} {p}% 하락은 규칙대로예요. 누가 예상했을까요?'],
                ['{s} is down to {f} 🪙. Bargain, or trap?', '{s} เหลือ {f} 🪙 ของถูกหรือกับดักคะ', '{s} {f} 🪙. 기회일까요, 함정일까요?'],
                ['Note what set {s} off. That is the clue.', 'จดไว้ว่าอะไรทำให้ {s} ลง นั่นคือเบาะแสค่ะ', '{s} 하락의 계기를 기억하세요. 그게 단서예요.']
            ]
        },
        calm: {
            pbp: [
                ['Round {r} is quiet: {s} moves only {p}%.', 'รอบ {r} เงียบครับ {s} ขยับแรงสุดแค่ {p}%', '{r}라운드는 조용: {s} 고작 {p}% 움직임.'],
                ['Calm waters: even {s} shifts just {p}%, now {f} 🪙.', 'ตลาดนิ่งครับ ขนาด {s} ยังขยับแค่ {p}% อยู่ที่ {f} 🪙', '잔잔합니다: {s} 마저 {p}%, 현재 {f} 🪙.'],
                ['Barely a ripple. {s} sits at {f} 🪙.', 'แทบไม่กระเพื่อมครับ {s} อยู่ที่ {f} 🪙', '거의 잠잠. {s} {f} 🪙.']
            ],
            ana: [
                ['{b} leads this quiet stretch. Who will move first?', 'ช่วงเงียบแบบนี้ {b} นำอยู่ ใครจะขยับก่อนคะ', '조용한 구간의 선두는 {b}. 누가 먼저 움직일까요?'],
                ['A flat {s} is a clue too. Its rule has not woken up.', '{s} นิ่งก็เป็นเบาะแสค่ะ กฎของมันยังไม่ทำงาน', '{s} 의 정체도 단서예요. 규칙이 아직 잠잠해요.'],
                ['Nothing on {s} yet. Good time to set up before it moves.', '{s} ยังเงียบ เป็นจังหวะวางตัวก่อนมันขยับค่ะ', '{s} 아직 조용. 움직이기 전에 자리 잡을 때예요.']
            ]
        },
        hint: {
            pbp: [
                ['Ding! {h}% hint sheet is open, with {b} in front.', 'ติ๊ง! ใบ้ {h}% เปิดแล้วครับ ตอนนี้ {b} นำอยู่', '딩! {h}% 힌트 공개, 선두는 {b}.'],
                ['New hint words at {h}%! All eyes on {s}.', 'ใบ้รอบ {h}% มาแล้วครับ จับตา {s} ให้ดี!', '{h}% 새 힌트! {s} 에 시선 집중.'],
                ['Ding! {h}% hint time.', 'ติ๊ง! เปิดใบ้ {h}% แล้วครับ', '딩! {h}% 힌트 시간.']
            ],
            ana: [
                ['{b} holds mostly {s}. Does the new hint back that up?', '{b} ถือ {s} เป็นหลัก ใบ้ใหม่จะเข้าทางไหมคะ', '{b} 주력은 {s}. 새 힌트가 힘을 실어줄까요?'],
                ['With {h}% of the sheet open, {b} has to protect the lead.', 'ใบ้เปิดถึง {h}% แล้ว {b} ต้องรักษาที่หนึ่งให้ได้ค่ะ', '힌트 {h}% 공개. {b} 는 선두를 지켜야 해요.'],
                ['At {h}%, the rules get easier to read. Watch the next trades.', 'ถึง {h}% กฎเริ่มอ่านออกแล้ว จับตาการซื้อขายรอบหน้าค่ะ', '{h}% 부터 규칙이 읽히기 시작해요. 다음 거래를 보세요.']
            ]
        },
        buy: {
            pbp: [['{b} goes big — {q} shares of {s} for {v} 🪙!', '{b} จัดหนักครับ ซื้อ {s} {q} หุ้น {v} 🪙!', '{b} 크게 갑니다 — {s} {q}주, {v} 🪙!'],
                ['Whoa, {b} puts {v} 🪙 on {s}!', 'ว้าว {b} ทุ่ม {v} 🪙 ลง {s} ครับ!', '와, {b}가 {s}에 {v} 🪙 투입!'],
                ['Big buy from {b}: {q} × {s}.', '{b} ซื้อก้อนใหญ่ {s} {q} หุ้นครับ', '{b}의 대량 매수: {s} {q}주.']],
            ana: [['That is a confident buy. {b} must know something.', 'ซื้อแบบมั่นใจมากค่ะ {b} ต้องรู้อะไรแน่ๆ', '자신감 있는 매수네요. {b}가 뭔가 아는 듯.'],
                ['{v} 🪙 in one stock — bold or reckless, {b}?', 'เทเงิน {v} 🪙 ลงตัวเดียว กล้าหรือบ้าบิ่นคะ {b}?', '한 종목에 {v} 🪙 — 대담함일까 무모함일까, {b}?'],
                ['Watch {s} at the close. {b} could cash in big.', 'ดู {s} ตอนปิดรอบนะคะ {b} อาจได้กำไรก้อนโต', '마감 때 {s}를 보세요. {b}가 크게 벌 수도.']]
        },
        sell: {
            pbp: [['{b} dumps {q} shares of {s} — {v} 🪙 back in cash!', '{b} เทขาย {s} {q} หุ้น ได้เงินกลับมา {v} 🪙 ครับ!', '{b}, {s} {q}주 매도 — {v} 🪙 현금화!'],
                ['Big sell! {b} walks away from {s}.', 'ขายก้อนใหญ่! {b} ถอนตัวจาก {s} ครับ', '대량 매도! {b}가 {s}에서 손 뗍니다.'],
                ['{b} cashes out {v} 🪙 of {s}.', '{b} ขาย {s} ออกไป {v} 🪙 ครับ', '{b}, {s} {v} 🪙어치 정리.']],
            ana: [['Selling before the close — does {b} expect {s} to drop?', 'ขายก่อนปิดรอบ {b} คาดว่า {s} จะร่วงหรือเปล่าคะ?', '마감 전 매도 — {b}는 {s} 하락을 예상하나요?'],
                ['Taking profit is never a bad move, {b}.', 'ขายทำกำไรไม่เคยเป็นเรื่องผิดค่ะ {b}', '차익 실현은 나쁜 선택이 아니죠, {b}.'],
                ['Cash is safe, {b} — but it will not grow.', 'เงินสดปลอดภัยค่ะ {b} แต่มันไม่งอกเงยนะคะ', '현금은 안전하지만 불어나진 않죠, {b}.']]
        },
        lead: {
            pbp: [['Lead change! {b} passes {b2} with {w} 🪙!', 'เปลี่ยนผู้นำครับ! {b} แซง {b2} ด้วย {w} 🪙!', '선두 교체! {b}가 {w} 🪙로 {b2}를 추월!'],
                ['{b} takes the top spot from {b2}!', '{b} ขึ้นที่หนึ่ง แย่งจาก {b2} ครับ!', '{b}가 {b2}에게서 1위를 빼앗습니다!'],
                ['New leader on the board: {b}, {w} 🪙.', 'ผู้นำคนใหม่ครับ {b} {w} 🪙', '새 선두: {b}, {w} 🪙.']],
            ana: [
                ['{b2} has {k} rounds to answer {b}.', '{b2} มีอีก {k} รอบไว้แซง {b} กลับขึ้นมาค่ะ', '{b2}, {b} 를 잡을 라운드가 {k}번 남았어요.'],
                ['{b} leans on {s}. One close on it can flip the lead.', '{b} พึ่ง {s} เป็นหลัก ถ้ามันพลิก ผู้นำก็เปลี่ยนค่ะ', '{b} 의 버팀목은 {s}. 한 번에 뒤집힐 수 있어요.'],
                ['{b} is reading this market better than {b2} right now.', 'ตอนนี้ {b} อ่านตลาดขาดกว่า {b2} ค่ะ', '지금은 {b} 가 {b2} 보다 시장을 잘 읽어요.']
            ]
        },
        leadNew: {
            pbp: [['{b} breaks away from the pack — first in front with {w} 🪙!', '{b} หลุดออกจากกลุ่ม ขึ้นนำด้วย {w} 🪙 ครับ!', '{b}가 무리에서 빠져나와 {w} 🪙로 선두!'],
                ['{b} edges in front at {w} 🪙.', '{b} ขยับขึ้นนำที่ {w} 🪙 ครับ', '{b}, {w} 🪙로 살짝 앞서갑니다.'],
                ['We have a leader: {b}!', 'เรามีผู้นำแล้วครับ {b}!', '선두가 나왔습니다: {b}!']],
            ana: [
                ['A lead is a lead. Now {b} has to keep it.', 'นำแล้วก็คือนำ ทีนี้ {b} ต้องรักษาไว้ให้ได้ค่ะ', '선두는 선두. 이제 {b} 가 지켜야 해요.'],
                ['{b} gets there on {s}. Everyone else is now chasing.', '{b} ขึ้นนำด้วย {s} ที่เหลือต้องไล่ตามค่ะ', '{b} 의 무기는 {s}. 나머지는 추격전이에요.'],
                ['{k} rounds to go. Plenty of time to catch {b}.', 'เหลืออีก {k} รอบ ยังมีเวลาตาม {b} ทันค่ะ', '{k}라운드 남음. {b} 를 잡을 시간은 충분해요.']
            ]
        },
        readUp: {
            pbp: [['{b} loaded up on {s} right before its {p}% jump — perfect timing!', '{b} ช้อน {s} ไว้ก่อนพุ่ง {p}% พอดีเป๊ะครับ!', '{b}, {p}% 급등 직전에 {s} 매수 — 완벽한 타이밍!'],
                ['Called it! {b} bought {q} shares of {s} into a {p}% rise.', 'ทายถูกครับ! {b} ซื้อ {s} {q} หุ้นก่อนขึ้น {p}%', '적중! {b}가 {s} {q}주를 사고 {p}% 상승.'],
                ['{b} reads {s} like a book — in early, up {p}%.', '{b} อ่าน {s} ขาดเลยครับ เข้าก่อน ขึ้น {p}%', '{b}는 {s}를 꿰뚫고 있네요 — 선매수, {p}% 상승.']]
        },
        readDn: {
            pbp: [['{b} sold {s} just before it fell {p}% — what a dodge!', '{b} ขาย {s} ก่อนมันร่วง {p}% หลบได้สวยครับ!', '{b}, {s} {p}% 하락 직전 매도 — 멋진 회피!'],
                ['Out at the top! {b} sold {q} shares of {s} before the {p}% drop.', 'ออกที่ยอดพอดีครับ! {b} ขาย {s} {q} หุ้นก่อนร่วง {p}%', '꼭지에서 탈출! {b}, {p}% 하락 전 {s} {q}주 매도.'],
                ['{b} saw the {s} drop coming and stepped aside.', '{b} เห็นว่า {s} จะร่วงเลยหลบทันครับ', '{b}는 {s} 하락을 내다보고 비켜섰네요.']]
        },
        readKnow: {
            ana: [['That is no luck — {b} plays {s} like someone who has cracked its rule.', 'ไม่ใช่โชคค่ะ {b} เล่น {s} เหมือนถอดกฎได้แล้ว', '운이 아니에요. {b}는 {s}의 규칙을 푼 것처럼 움직여요.'],
                ['{b} keeps getting {s} right. That looks like a rule cracked.', '{b} เล่น {s} ถูกจังหวะตลอด ดูเหมือนถอดกฎได้แล้วค่ะ', '{b}는 {s}를 계속 맞히네요. 규칙을 푼 것 같아요.'],
                ['Watch {b} on {s} — that bot knows how this stock thinks.', 'จับตา {b} กับ {s} ไว้ค่ะ บอทตัวนี้รู้ใจหุ้นตัวนี้', '{s}에서 {b}를 보세요. 이 종목의 생각을 아는 봇이에요.']]
        },
        readLuck: {
            ana: [['Good read or good luck? We will know if {b} does it again.', 'อ่านเกมออกหรือดวงดีคะ? ถ้า {b} ทำได้อีกก็รู้กัน', '실력일까 운일까? {b}가 또 해내면 알겠죠.'],
                ['Momentum paid off for {b} this time.', 'รอบนี้การตามกระแสได้ผลสำหรับ {b} ค่ะ', '이번엔 {b}의 모멘텀 전략이 통했네요.'],
                ['The rule fired, and {b} was on the right side of {s}.', 'กฎทำงาน และ {b} อยู่ฝั่งที่ถูกของ {s} พอดีค่ะ', '규칙이 발동했고, {b}는 {s}의 맞는 쪽에 있었죠.']]
        },
        end: {
            pbp: [['That is the bell! {b} wins the market with {w} 🪙!', 'หมดเวลาครับ! {b} ชนะด้วย {w} 🪙!', '종료! {b}가 {w} 🪙로 우승!'],
                ['Final close: {b} on top at {w} 🪙, {m} 🪙 ahead of {b2}.', 'ปิดตลาดครับ {b} อันดับหนึ่ง {w} 🪙 นำ {b2} อยู่ {m} 🪙', '최종 마감: {b} 1위 {w} 🪙, {b2}보다 {m} 🪙 앞섬.'],
                ['And it is over — {b} takes it with {w} 🪙!', 'จบแล้วครับ {b} คว้าชัยด้วย {w} 🪙!', '끝났습니다 — {b} 우승, {w} 🪙!']],
            ana: [['{b} beat {b2} by {m} 🪙. Stock of the game: {s}, closing at {f} 🪙.', '{b} ชนะ {b2} ไป {m} 🪙 หุ้นเด่นของเกมคือ {s} ปิดที่ {f} 🪙 ค่ะ', '{b}가 {b2}를 {m} 🪙 차로 이겼어요. 최고 종목은 {s}, 종가 {f} 🪙.'],
                ['{k} good reads of the hidden rules this game — and {s} at {f} 🪙 was the stock to own.', 'เกมนี้อ่านกฎลับถูก {k} ครั้ง และหุ้นที่ควรถือคือ {s} ปิด {f} 🪙 ค่ะ', '이번 게임 숨은 규칙 적중 {k}번, 보유할 종목은 {f} 🪙의 {s}였죠.'],
                ['A {m} 🪙 margin. {s} finished at {f} 🪙 — whoever held it early did well.', 'ห่างกัน {m} 🪙 ค่ะ {s} จบที่ {f} 🪙 ใครถือไว้แต่แรกได้กำไรงาม', '격차 {m} 🪙. {s}가 {f} 🪙로 마감 — 일찍 산 쪽이 웃었죠.']]
        },
        endTie: {
            pbp: [['A dead heat! {b} share the win at {w} 🪙!', 'เสมอกันครับ! {b} ชนะร่วมที่ {w} 🪙', '동률! {b} 공동 우승, {w} 🪙!'],
                ['Nobody could split them — {b} tie for first!', 'แยกกันไม่ออกเลยครับ {b} เสมอที่หนึ่ง!', '가를 수 없었습니다 — {b} 공동 1위!'],
                ['Photo finish: {b}, {w} 🪙 each!', 'เข้าเส้นพร้อมกันครับ {b} คนละ {w} 🪙!', '사진 판정: {b}, 각 {w} 🪙!']],
            ana: [['Same wealth to the coin. {s} at {f} 🪙 was the stock of the game.', 'ทรัพย์สินเท่ากันเป๊ะค่ะ หุ้นเด่นของเกมคือ {s} ที่ {f} 🪙', '재산이 동전 하나까지 같아요. 최고 종목은 {f} 🪙의 {s}.'],
                ['{k} good reads this game, and still nobody could pull ahead.', 'เกมนี้อ่านกฎถูก {k} ครั้ง แต่ก็ไม่มีใครหนีออกไปได้ค่ะ', '이번 게임 적중 {k}번, 그래도 아무도 앞서지 못했어요.'],
                ['A shared win — the market paid them exactly the same.', 'ชนะร่วมกันค่ะ ตลาดจ่ายให้เท่ากันพอดี', '공동 우승 — 시장이 똑같이 보상했네요.']]
        }
    };

    // ---- the booth's own random stream (never g.rs — W3: the market is untouched) ------------------------------------------------
    function mulberry(seed) { var s = (seed >>> 0) || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function zeros(n) { var a = []; for (var i = 0; i < n; i++) a.push(0); return a; }

    /** a new booth for game g; seed = any whole number (default: Math.random) */
    function create(g, seed) {
        return { rnd: mulberry(seed != null ? seed : Math.floor(Math.random() * 2147483647) + 1), last: {}, used: {},
            round: g.players.map(function () { return zeros(g.hist[0].length); }), moves: g.players.map(function () { return zeros(g.hist[0].length); }), bigAt: -1, lead: -1, reads: 0 };
    }

    // ---- C3 / C4: fill a template, pick one without repeating the last of that pool -----------------------------------------------
    function fill(t, d, lang) {
        return t.replace(/\{(\w+)\}/g, function (m, k) { var x = d[k]; if (x == null) return m; return typeof x === 'object' ? x[lang] : String(x); });
    }
    function pick(booth, key, who, d) {
        var pool = T[key][who], id = key + '.' + who, last = booth.last[id], used = booth.used[id] || [];
        // a line must be able to name everything it mentions (no holder, no leader: skip that wording)
        var can = [];
        pool.forEach(function (t, i) { if ((t[0].match(/\{\w+\}/g) || []).every(function (m) { var x = d[m.slice(1, -1)]; return x != null && x !== ''; })) can.push(i); });
        var idx = can.filter(function (i) { return i !== last && used.indexOf(i) < 0; });
        if (!idx.length) { used = []; idx = can.filter(function (i) { return i !== last; }); }
        if (!idx.length) idx = can;
        var i2 = idx[Math.floor(booth.rnd() * idx.length)];
        booth.used[id] = used.concat(i2);
        booth.last[key + '.' + who] = i2;
        var t = pool[i2];
        return { who: who, key: key, i: i2, en: fill(t[0], d, 'en'), th: fill(t[1], d, 'th'), ko: fill(t[2], d, 'ko') };
    }
    /** the stock label in each language: emoji + the sector word */
    function stockLabel(R, j) { var st = R.STOCKS[j]; return { en: st.icon + ' ' + st.name, th: st.icon + ' ' + st.th, ko: st.icon + ' ' + KO[j] }; }
    function botName(g, s) { return g.players[s].name; }
    function soleLeader(w) { var hi = Math.max.apply(null, w), who = []; w.forEach(function (x, s) { if (x === hi) who.push(s); }); return who.length === 1 ? who[0] : -1; }

    /** the stock worth most in seat s's hands ('' when it holds none) */
    function topStock(g, s, R) {
        var p = g.hist[g.hist.length - 1], best = -1;
        if (s >= 0) g.hold[s].forEach(function (h, j) { if (h > 0 && (best < 0 || h * p[j] > g.hold[s][best] * p[best])) best = j; });
        return best < 0 ? '' : stockLabel(R, best);
    }

    // ---- the events ------------------------------------------------------------------------------------------------------------------
    /** C2 the opening: one line from each voice */
    function startLines(booth, g) {
        var d = { k: g.n, R: g.R, b: g.players.filter(function (p) { return p.bot; }).map(function (p) { return p.name; }).join(' · ') };
        return [pick(booth, 'start', 'pbp', d), pick(booth, 'start', 'ana', d)];
    }
    /* V101.543 D2 the why of a bot's trade — read from the board BEFORE it acts (the last close's movers, its level, the one stock
       a 🧠 Hard bot has worked out via signal-rules.js predict(), which is pure); never the rule itself (C6) */
    var WHY = {
        chase: ['chasing last round’s top riser', 'ตามตัวที่ขึ้นแรงสุดรอบก่อน', '지난 라운드 최고 상승주 추격'],
        cut: ['cutting a stock that just fell', 'ตัดขายตัวที่เพิ่งร่วง', '방금 떨어진 종목 정리'],
        sure: ['sure it has read this stock', 'มั่นใจว่าอ่านหุ้นตัวนี้ออก', '이 종목을 읽었다는 확신'],
        drop: ['expects it to drop', 'คาดว่าจะร่วง', '하락 예상'],
        first: ['an opening bet', 'วางเดิมพันเปิดเกม', '개장 베팅'],
        hunch: ['on a hunch', 'ตามดวง', '감으로']
    };
    /** D2 → function (j, dq) → a WHY key, built from the pre-trade board of seat s */
    function whyOf(g, s, R) {
        var lv = g.players[s].level, k = g.hist.length - 1, p = g.hist[k], edge = (R.BOT && R.BOT.edge) || 4, pr = null, d = null, up = -1;
        if (lv === 3 && R.predict) { try { pr = R.predict(g, s); } catch (e) { pr = null; } }
        if (k >= 1) { d = p.map(function (x, j) { return x - g.hist[k - 1][j]; }); d.forEach(function (x, j) { if (up < 0 || x > d[up]) up = j; }); }
        return function (j, dq) {
            if (lv <= 1) return 'hunch';
            if (pr && pr.stock === j && (dq > 0 ? pr.pct >= edge : pr.pct <= -edge)) return dq > 0 ? 'sure' : 'drop';
            if (!d) return 'first';
            if (dq > 0 && j === up && d[j] > 0) return 'chase';
            if (dq < 0 && d[j] < 0) return 'cut';
            return 'hunch';
        };
    }
    /** D1 one Max line for one bot action: every stock it bought / sold, how many, why (EN · TH · KO) */
    function tradeLine(g, s, ch, R) {
        var nm = botName(g, s), en = [], th = [], ko = [];
        ch.forEach(function (c) {
            var st = stockLabel(R, c.j), q = Math.abs(c.dq), w = WHY[c.why];
            en.push((c.dq > 0 ? 'buys ' : 'sells ') + q + ' ' + st.en + ' (' + w[0] + ')');
            th.push((c.dq > 0 ? 'ซื้อ ' : 'ขาย ') + st.th + ' ' + q + ' หุ้น (' + w[1] + ')');
            ko.push(st.ko + ' ' + q + '주 ' + (c.dq > 0 ? '매수' : '매도') + ' (' + w[2] + ')');
        });
        return { who: 'pbp', key: 'trade', s: s, why: ch.map(function (c) { return c.why; }), en: nm + ' ' + en.join(' · '), th: nm + ' ' + th.join(' · ') + ' ครับ', ko: nm + ': ' + ko.join(' · ') };
    }
    /** C2 + C5 a bot's trade: act() runs the bot (signal-rules.js botTrades); the booth books its net shares per stock for this
     *  round (the "read" check at the close) and returns ONE line when a single stock trade is worth ≥ BIG 🪙 — at most one a round.
     *  V101.543 live = true (the watch page): D1 a Max `trade` line for EVERY action first (with D2 the why); the big-trade line
     *  is then Mai's, and the trade line carries vkey buy / sell so Max's big-trade clip still plays (D4) */
    function botAct(booth, g, s, act, R, live) {
        R = R || (typeof window !== 'undefined' && window.SignalRules);
        var h0 = g.hold[s].slice(), why = live ? whyOf(g, s, R) : null;
        act();
        var p = g.hist[g.hist.length - 1], best = -1, bv = 0, ch = [];
        h0.forEach(function (x, j) { var dq = g.hold[s][j] - x; if (!dq) return; booth.round[s][j] += dq; if (why) ch.push({ j: j, dq: dq, why: why(j, dq) }); var v = Math.abs(dq) * p[j]; if (v > bv) { bv = v; best = j; } });
        var out = live && ch.length && !g.over ? [tradeLine(g, s, ch, R)] : [];
        if (best < 0 || bv < BIG || booth.bigAt === g.r || g.over) return out;
        booth.bigAt = g.r;
        var dq2 = g.hold[s][best] - h0[best], d = { b: botName(g, s), s: stockLabel(R, best), q: Math.abs(dq2), v: bv };
        if (out.length) out[0].vkey = dq2 > 0 ? 'buy' : 'sell';
        var who = live ? 'ana' : booth.rnd() < 0.7 ? 'pbp' : 'ana';
        return out.concat([pick(booth, dq2 > 0 ? 'buy' : 'sell', who, d)]);
    }
    /** the events of one close (out = signal-rules.js close()), most interesting first: hint · read · lead · move.
     *  hintPct = 25 / 50 / 75 when this close opened the next hint piece, else 0 */
    function closeEvents(booth, g, out, hintPct) {
        var ev = [], left = g.R - g.r;
        if (hintPct) ev.push({ type: 'hint', h: hintPct });
        // a read: net ≥ READ_Q shares bought just before a rise ≥ READ_P %, or sold just before a fall ≤ −READ_P % (the move
        // of THIS close, by the stock's hidden rule); the strongest one at this close
        var rd = null;
        g.players.forEach(function (pl, s) {
            if (!pl.bot) return;
            booth.round[s].forEach(function (q, j) {
                var pc = out.pct[j];
                if (!((q >= READ_Q && pc >= READ_P) || (q <= -READ_Q && pc <= -READ_P))) return;
                var sc = Math.abs(q) * Math.abs(pc);
                if (!rd || sc > rd.sc) rd = { type: 'read', s: s, j: j, q: q, pct: pc, sc: sc, knows: g.know && g.know[s] === j };
            });
        });
        if (rd) ev.push(rd);
        var w = R0(g), ld = soleLeader(w);
        if (ld >= 0 && ld !== booth.lead && !g.over) ev.push({ type: booth.lead >= 0 ? 'lead' : 'leadNew', s: ld, prev: booth.lead, w: w[ld], left: left });
        var big = 0;
        out.to.forEach(function (x, j) { if (Math.abs(x - out.from[j]) > Math.abs(out.to[big] - out.from[big])) big = j; });
        var pcb = Math.round((out.to[big] - out.from[big]) / out.from[big] * 100);
        ev.push(Math.abs(pcb) < MOVE ? { type: 'calm', j: big, p: Math.abs(pcb), f: out.to[big] } : { type: pcb > 0 ? 'up' : 'down', j: big, p: Math.abs(pcb), f: out.to[big] });
        return ev;
    }
    function R0(g) { var p = g.hist[g.hist.length - 1]; return g.players.map(function (x, s) { return g.cash[s] + g.hold[s].reduce(function (a, h, j) { return a + h * p[j]; }, 0); }); }
    /** V101.535 M1 / M3 one bot's net trades of the round per stock → ['+2✈️', '−1⚡'] (bought − sold; [] = it holds) */
    function moveBits(row, R) { var a = []; (row || []).forEach(function (q, j) { if (q) a.push((q > 0 ? '+' : '\u2212') + Math.abs(q) + R.STOCKS[j].icon); }); return a; }
    /** V101.535 M1 the moves line: ONE Max line with every bot's net trades this round ("Owl holds"; nobody traded → all held).
     *  k = how many bots traded (M2: the clip plays only when k ≥ 3) */
    function movesLine(booth, g, R) {
        R = R || (typeof window !== 'undefined' && window.SignalRules);
        var en = [], th = [], ko = [], k = 0;
        g.players.forEach(function (p, s) {
            var b = moveBits(booth.round[s], R), nm = botName(g, s);
            if (b.length) { k++; var t = nm + ' ' + b.join(' '); en.push(t); th.push(t); ko.push(t); }
            else { en.push(nm + ' holds'); th.push(nm + ' ถือรอ'); ko.push(nm + ' 관망'); }
        });
        if (!k) return { who: 'pbp', key: 'moves', k: 0, en: 'All bots held this round.', th: 'รอบนี้ทุกบอทถือรอครับ', ko: '이번 라운드는 모든 봇이 관망.' };
        return { who: 'pbp', key: 'moves', k: k, en: 'This round: ' + en.join(' · '), th: 'รอบนี้: ' + th.join(' · '), ko: '이번 라운드: ' + ko.join(' · ') };
    }
    function ordEn(n) { var t = n % 100; return n + (t >= 11 && t <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'); }
    function places0(w) { return w.map(function (x) { return 1 + w.filter(function (y) { return y > x; }).length; }); }
    /** V101.543 D3 the recap line (Mai, after the moves line): this close's biggest gainer + biggest loser — Δ🪙, the stock that did
     *  it (shares × %), the place now with ▲▼ — then up to 3 other bots whose place changed; nobody moved → the no-change line.
     *  Holdings do not change at the close, so wealth before = the same holdings at out.from, after = at out.to */
    function recapLine(booth, g, out, R) {
        var P = (R && R.places) || places0, from = out.from, to = out.to, M = '−';
        var dw = g.players.map(function (x, s) { return g.hold[s].reduce(function (a, h, j) { return a + h * (to[j] - from[j]); }, 0); });
        var w1 = g.players.map(function (x, s) { return g.cash[s] + g.hold[s].reduce(function (a, h, j) { return a + h * to[j]; }, 0); });
        var w0 = w1.map(function (x, s) { return x - dw[s]; }), pl0 = P(w0), pl1 = P(w1);
        if (dw.every(function (x) { return !x; })) return { who: 'ana', key: 'recap', en: 'Recap: no bot’s wealth moved this close.', th: 'สรุปรอบ: ปิดรอบนี้ไม่มีบอทตัวไหนทรัพย์สินขยับค่ะ', ko: '정리: 이번 마감엔 재산이 움직인 봇이 없어요.' };
        var gi = -1, lo = -1;
        dw.forEach(function (x, s) { if (x > 0 && (gi < 0 || x > dw[gi])) gi = s; if (x < 0 && (lo < 0 || x < dw[lo])) lo = s; });
        var mvTxt = function (s) { var m = pl0[s] - pl1[s]; return m > 0 ? ' ▲' + m : m < 0 ? ' ▼' + -m : ''; };
        var place = function (s) { return { en: ' → ' + ordEn(pl1[s]) + mvTxt(s), th: ' → อันดับ ' + pl1[s] + mvTxt(s), ko: ' → ' + pl1[s] + '위' + mvTxt(s) }; };
        var part = function (s, icon) {
            var j = -1, bv = 0;
            g.hold[s].forEach(function (h, k) { var v = h * (to[k] - from[k]); if (v * dw[s] > 0 && Math.abs(v) > bv) { bv = Math.abs(v); j = k; } });
            var st = stockLabel(R, j), pc = Math.round((to[j] - from[j]) / from[j] * 100), ps = (pc >= 0 ? '+' : M) + Math.abs(pc) + '%';
            var dv = (dw[s] > 0 ? '+' : M) + Math.abs(dw[s]) + ' 🪙', nm = botName(g, s), q = g.hold[s][j], pl = place(s);
            return { en: icon + ' ' + nm + ' ' + dv + ' (' + q + ' × ' + st.en + ' ' + ps + ')' + pl.en, th: icon + ' ' + nm + ' ' + dv + ' (' + st.th + ' ' + q + ' หุ้น ' + ps + ')' + pl.th, ko: icon + ' ' + nm + ' ' + dv + ' (' + st.ko + ' ' + q + '주 ' + ps + ')' + pl.ko };
        };
        var bits = [];
        if (gi >= 0) bits.push(part(gi, '📈'));
        if (lo >= 0) bits.push(part(lo, '📉'));
        g.players.map(function (x, s) { return s; }).filter(function (s) { return s !== gi && s !== lo && pl0[s] !== pl1[s]; })
            .sort(function (a, b) { return pl1[a] - pl1[b]; }).slice(0, 3)
            .forEach(function (s) { var pl = place(s), nm = botName(g, s); bits.push({ en: nm + pl.en, th: nm + pl.th, ko: nm + pl.ko }); });
        var j3 = function (l) { return bits.map(function (b) { return b[l]; }).join(' · '); };
        return { who: 'ana', key: 'recap', gain: gi, loss: lo, en: 'Recap: ' + j3('en'), th: 'สรุปรอบ: ' + j3('th') + ' ค่ะ', ko: '정리: ' + j3('ko') };
    }
    /** C2 + C5 the lines of one close: M1 the moves line first, V101.543 D3 the recap line, then the first two events, each with
     *  both voices (≤ 4 event lines); the round's trade book is kept as booth.moves (M3 the row chips through the close + break) and resets */
    function closeLines(booth, g, out, hintPct, R) {
        R = R || (typeof window !== 'undefined' && window.SignalRules);
        var all = closeEvents(booth, g, out, hintPct), ev = all.slice(0, MAX_CLOSE / 2), lines = [movesLine(booth, g, R), recapLine(booth, g, out, R)];
        // a read the line budget drops still counts for the end summary
        if (all.some(function (e) { return e.type === 'read'; }) && !ev.some(function (e) { return e.type === 'read'; })) booth.reads++;
        ev.forEach(function (e) {
            var r = out.round;
            if (e.type === 'hint') {
                var top = soleLeader(R0(g)), h = { h: e.h, b: top >= 0 ? botName(g, top) : '', s: topStock(g, top, R) };
                lines.push(pick(booth, 'hint', 'pbp', h), pick(booth, 'hint', 'ana', h)); return;
            }
            if (e.type === 'read') {
                booth.reads++;
                var d = { b: botName(g, e.s), s: stockLabel(R, e.j), q: Math.abs(e.q), p: Math.abs(e.pct) };
                lines.push(pick(booth, e.q > 0 ? 'readUp' : 'readDn', 'pbp', d), pick(booth, e.knows ? 'readKnow' : 'readLuck', 'ana', d));
                return;
            }
            if (e.type === 'lead' || e.type === 'leadNew') {
                booth.lead = e.s;
                var d2 = { b: botName(g, e.s), b2: e.prev >= 0 ? botName(g, e.prev) : '', w: e.w, k: e.left, s: topStock(g, e.s, R) };
                lines.push(pick(booth, e.type, 'pbp', d2), pick(booth, e.type, 'ana', d2));
                return;
            }
            var d3 = { r: r, p: e.p, s: stockLabel(R, e.j), f: e.f };
            // who the move matters to: its biggest holder, or in a quiet round the leader
            var own = -1;
            if (e.type === 'calm') own = soleLeader(R0(g));
            else g.hold.forEach(function (row, s) { if (row[e.j] > 0 && (own < 0 || row[e.j] > g.hold[own][e.j])) own = s; });
            d3.b = own >= 0 ? botName(g, own) : ''; d3.q = own >= 0 && e.type !== 'calm' ? g.hold[own][e.j] : '';
            lines.push(pick(booth, e.type, 'pbp', d3), pick(booth, e.type, 'ana', d3));
        });
        if (hintPct) lines.push(checkLine(g, hintPct, R));
        booth.moves = booth.round.map(function (a) { return a.slice(); });
        booth.round = booth.round.map(function (a) { return a.map(function () { return 0; }); });
        booth.bigAt = -1;
        return lines;
    }
    /** best and worst stock since the open, in whole percent */
    function swings(g) {
        var a = g.hist[0], p = g.hist[g.hist.length - 1];
        var pc = p.map(function (x, j) { return Math.round((x - a[j]) * 100 / a[j]); }), hi = 0, lo = 0;
        pc.forEach(function (x, j) { if (x > pc[hi]) hi = j; if (x < pc[lo]) lo = j; });
        return { pc: pc, hi: hi, lo: lo };
    }
    function pctTxt(x) { return (x > 0 ? '+' : x < 0 ? '\u2212' : '\u00b1') + Math.abs(x) + '%'; }
    /** the checkpoint analysis at a new clue (25 / 50 / 75 %): the movers since the open + the public part of the leader's rule */
    function checkLine(g, pct, R) {
        var w = swings(g), hi = stockLabel(R, w.hi), lo = stockLabel(R, w.lo), a = pctTxt(w.pc[w.hi]), b = pctTxt(w.pc[w.lo]);
        var clue = R.hintText(g, 0, w.hi, R.revealLevel(g));
        return { who: 'ana', key: 'check',
            en: '📍 ' + pct + '% check: ' + hi.en + ' ' + a + ' since the open, ' + lo.en + ' ' + b + '. Its clue so far: “' + clue + '”',
            th: '📍 วิเคราะห์ช่วง ' + pct + '%: ' + hi.th + ' ' + a + ' จากตอนเปิด · ' + lo.th + ' ' + b + ' · คำใบ้กฎ (อังกฤษ): “' + clue + '”',
            ko: '📍 ' + pct + '% 점검: ' + hi.ko + ' ' + a + ', ' + lo.ko + ' ' + b + ' (시작 대비) · 단서: “' + clue + '”' };
    }
    /** the end-of-match analysis: what the winner held, the market's best and worst, what the last bot held */
    function analysis(g, R) {
        R = R || (typeof window !== 'undefined' && window.SignalRules);
        var w = R0(g), sw = swings(g), max = Math.max.apply(null, w), min = Math.min.apply(null, w), last = w.indexOf(min);
        var held = function (s) { return g.hold[s].map(function (q, j) { return q ? R.STOCKS[j].icon + q + ' (' + pctTxt(sw.pc[j]) + ')' : ''; }).filter(Boolean).join(' '); };
        var out = w.map(function (x, s) { return s; }).filter(function (s) { return w[s] === max; }).map(function (s) {
            var h = held(s), n = botName(g, s), c = g.cash[s];
            return { icon: '🏆', en: n + ' finished with ' + (h ? h + ' and ' : 'no shares, ') + c + ' 🪙 cash.',
                th: n + ' จบเกมโดย' + (h ? 'ถือ ' + h + ' และ' : 'ไม่ถือหุ้น เหลือ') + 'เงินสด ' + c + ' 🪙',
                ko: n + ': ' + (h ? h + ', ' : '주식 없음, ') + '현금 ' + c + ' 🪙' };
        });
        var hi = stockLabel(R, sw.hi), lo = stockLabel(R, sw.lo), a = pctTxt(sw.pc[sw.hi]), b = pctTxt(sw.pc[sw.lo]);
        out.push({ icon: '📈', en: 'Since the open: best ' + hi.en + ' ' + a + ', worst ' + lo.en + ' ' + b + '.',
            th: 'ตั้งแต่เปิดตลาด: ดีสุด ' + hi.th + ' ' + a + ' · แย่สุด ' + lo.th + ' ' + b,
            ko: '시작 대비: 최고 ' + hi.ko + ' ' + a + ', 최저 ' + lo.ko + ' ' + b });
        if (min < max) {
            var h = held(last), n = botName(g, last), gap = max - min;
            out.push({ icon: '🐢', en: n + ' came last, ' + gap + ' 🪙 behind, ' + (h ? 'holding ' + h : 'all in cash') + '.',
                th: n + ' ได้ที่สุดท้าย ตามหลัง ' + gap + ' 🪙 ' + (h ? 'โดยถือ ' + h : 'โดยถือแต่เงินสด'),
                ko: n + ' 최하위, ' + gap + ' 🪙 차이, ' + (h ? h + ' 보유' : '전액 현금') });
        }
        return out;
    }
    /** C2 the end-of-game summary: the winner (or the shared win), the margin, the stock of the game, the reads */
    function endLines(booth, g, R) {
        R = R || (typeof window !== 'undefined' && window.SignalRules);
        var w = R0(g), ord = w.map(function (x, s) { return s; }).sort(function (a, b) { return w[b] - w[a] || a - b; });
        var win = ord.filter(function (s) { return w[s] === w[ord[0]]; }), p = g.hist[g.hist.length - 1], best = 0;
        p.forEach(function (x, j) { if (x > p[best]) best = j; });
        var d = { b: win.map(function (s) { return botName(g, s); }).join(' · '), w: w[ord[0]], s: stockLabel(R, best), f: p[best], k: booth.reads };
        if (win.length > 1) return [pick(booth, 'endTie', 'pbp', d), pick(booth, 'endTie', 'ana', d)];
        d.b2 = botName(g, ord[1]); d.m = w[ord[0]] - w[ord[1]];
        return [pick(booth, 'end', 'pbp', d), pick(booth, 'end', 'ana', d)];
    }

    // ---- V101.569 🔊 the whole booth read aloud (owner 2026-12-20 "ยังพากย์ไม่เต็มระบบ", docs/features/signal-watch.md V2–V5) ----
    // Every booth line is spoken as it reads: names, stocks and numbers too. The Thai line is cut into short pieces — a phrase of
    // fixed words, a bot name, a stock word, a number (หมื่น · พัน · ร้อย · 1–99) — and the pieces play back to back in the one
    // reused <audio> (the owner picked "ต่อเป็นวลี", 2026-12-12). Same two Microsoft voices as before (no other system mixed in):
    // 🎙️ Max = Niwat (+10 %) → public/signal-booth-voice/M/<id>.mp3 · 📊 Mai = Premwadee → …/F/<id>.mp3, <id> = pieceId(text).
    // scripts/signal-booth-voice-build.cjs records the pieces; pieces.json lists them (the checks prove every line can be spoken).
    var VOICE_DIR = 'signal-booth-voice/', VOICE_OF = { pbp: 'M', ana: 'F' };
    // the bot names as a Thai voice says them (signal.js bots); any other name is read as "บอท"
    var NAME_TH = { Fox: 'ฟ็อกซ์', Owl: 'อาวล์', Cat: 'แคท', Bear: 'แบร์', Duck: 'ดั๊ก', Hen: 'เฮน', Frog: 'ฟร็อก', Mole: 'โมล', Swan: 'สวอน', Yak: 'แยค' };   // Yak = the 10th seat (signal.js WATCH_BOTS)
    var ICONS = ['⚡', '💻', '💊', '🛒', '🍜', '✈️', '🎬'], STOCK_TH = ['พลังงาน', 'เทคโนโลยี', 'สุขภาพ', 'ค้าปลีก', 'อาหาร', 'ท่องเที่ยว', 'สื่อบันเทิง'];
    var CLUE = { pbp: 'ดูคำใบ้กฎบนจอครับ', ana: 'ดูคำใบ้กฎบนจอค่ะ' };   // a quoted rule clue → this line (Max and Mai each have one)
    /** the file id of a piece: FNV-1a 32-bit of its Thai text, 8 hex digits */
    function pieceId(t) { var h = 0x811c9dc5; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
    var DIG = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
    /** 1–99 in Thai words (21 = ยี่สิบเอ็ด); one = เอ็ด after tens or a higher place (101 = หนึ่งร้อยเอ็ด) */
    function upto99(n, after) {
        var t = Math.floor(n / 10), u = n % 10, s = t === 0 ? '' : t === 1 ? 'สิบ' : t === 2 ? 'ยี่สิบ' : DIG[t] + 'สิบ';
        return s + (u === 1 && (t > 0 || after) ? 'เอ็ด' : DIG[u]);
    }
    /** a whole number → its spoken pieces: [แสน] [หมื่น] [พัน] [ร้อย] [1–99] (each piece one file) */
    function thaiNum(n) {
        n = Math.abs(Math.round(n)); if (!n) return ['ศูนย์'];
        var out = [], places = [[100000, 'แสน'], [10000, 'หมื่น'], [1000, 'พัน'], [100, 'ร้อย']];
        if (n >= 1000000) { out = out.concat(thaiNum(Math.floor(n / 1000000)), ['ล้าน']); n %= 1000000; }
        places.forEach(function (p) { var d = Math.floor(n / p[0]); if (d) { out.push(DIG[d] + p[1]); n %= p[0]; } });
        if (n) out.push(upto99(n, out.length > 0));
        return out;
    }
    /** C3 + V2 a Thai booth line → the Thai texts of its pieces, in order. Stock words, names, numbers and signs are pieces of
     *  their own; the Thai words between them stay one phrase. A moves chip (+2✈️) reads "ซื้อ ท่องเที่ยว สอง". The English rule
     *  clue of the 📍 check line is not read (a Thai voice) — Mai says "ดูคำใบ้กฎบนจอค่ะ" instead. */
    function speech(th, who) {
        var s = String(th || '').replace(/\s*·?\s*คำใบ้กฎ \(อังกฤษ\):\s*“[^”]*”/g, ' \u0001 ').replace(/“[^”]*”/g, ' \u0001 '), out = [], buf = '', i = 0;
        var flush = function () { var t = buf.replace(/\s+/g, ' ').trim(); if (t) out.push(t); buf = ''; };
        var put = function (a) { flush(); out = out.concat(a); };
        var stockAt = function (k) {
            for (var j = 0; j < ICONS.length; j++) {
                if (s.substr(k, ICONS[j].length + 1 + STOCK_TH[j].length) === ICONS[j] + ' ' + STOCK_TH[j]) return { j: j, n: ICONS[j].length + 1 + STOCK_TH[j].length };
                if (s.substr(k, ICONS[j].length) === ICONS[j]) return { j: j, n: ICONS[j].length };
                if (s.substr(k, ICONS[j].length - 1) === ICONS[j].replace('\uFE0F', '') && ICONS[j].indexOf('\uFE0F') > 0) return { j: j, n: ICONS[j].length - 1 };
            }
            return null;
        };
        while (i < s.length) {
            var ch = s.charAt(i), rest = s.slice(i), m, st = stockAt(i);
            if (st) { put([STOCK_TH[st.j]]); i += st.n; continue; }
            if (ch === '\u0001') { put([CLUE[who] || CLUE.ana]); i++; continue; }
            if ((m = /^([+\u2212\-±]?)(\d[\d,]*)(\.\d+)?/.exec(rest)) && !(m[1] === '' && /[A-Za-z]/.test(s.charAt(i - 1) || ''))) {
                var n = +m[2].replace(/,/g, ''), st2 = stockAt(i + m[0].length);
                if (st2 && m[1]) { put([m[1] === '+' ? 'ซื้อ' : 'ขาย', STOCK_TH[st2.j]].concat(thaiNum(n))); i += m[0].length + st2.n; continue; }
                var dec = m[3] ? ['จุด'].concat(m[3].slice(1).split('').map(function (d) { return +d ? DIG[+d] : 'ศูนย์'; })) : [];   // 12.5 → สิบสอง · จุด · ห้า
                if (m[1] === '±' || (m[1] && !n && !dec.length)) put(['ทรงตัว']); else put((m[1] === '+' ? ['บวก'] : m[1] ? ['ลบ'] : []).concat(thaiNum(n), dec));
                i += m[0].length;
                if (s.charAt(i) === '%') { if (n || dec.length || !m[1]) put(['เปอร์เซ็นต์']); i++; }
                continue;
            }
            if ((m = /^[A-Za-z]+/.exec(rest))) { put([NAME_TH[m[0]] || 'บอท']); i += m[0].length; continue; }
            if (rest.indexOf('🪙') === 0) { put(['เหรียญ']); i += 2; continue; }
            if (ch === '▲' || ch === '▼') { put([ch === '▲' ? 'ขึ้น' : 'ลง']); i++; continue; }
            if (/[\u0E00-\u0E7F ]/.test(ch)) { buf += ch; i++; continue; }
            flush(); i += (ch.charCodeAt(0) >= 0xD800 && ch.charCodeAt(0) < 0xDC00) ? 2 : 1;   // punctuation / other emoji = a phrase break
        }
        flush();
        // the polite ending once a line: Max ครับ, Mai ค่ะ — unless the line already has one
        var all = out.join(' ');
        if (who === 'pbp' && !/ครับ/.test(all)) out.push('ครับ');
        if (who === 'ana' && !/(ค่ะ|คะ)/.test(all)) out.push('ค่ะ');
        return out;
    }
    var VOICE_END = { end: 1, endTie: 1 }, VOICE_4X = { start: 1, lead: 1, leadNew: 1, end: 1, endTie: 1 }, VOICE_2X_OFF = { buy: 1, sell: 1, moves: 1, trade: 1, recap: 1, check: 1 }, VOICE_Q = 2;
    /** V5 is this line voiced at this speed? 1x every line · 2x not the trade lines (big buy / sell, trade, moves) nor the recap /
     *  check · 4x only the opening, lead changes and the end */
    function voiced(key, speed) { return speed >= 4 ? !!VOICE_4X[key] : speed >= 2 ? !VOICE_2X_OFF[key] : true; }
    /** V3 the clip of a booth line → { id: 'key.who', who, key, v: 'M' | 'F', parts: [file ids], say: [Thai pieces], end } or
     *  null when the line is not voiced at this speed. (last / rnd / heard: kept for the callers, unused — every line is read.) */
    function clipFor(last, line, speed, rnd, heard) {
        var key = line && line.key;
        if (!line || !line.th || !VOICE_OF[line.who] || !voiced(key, speed || 1)) return null;
        var say = speech(line.th, line.who);
        if (!say.length) return null;
        return { id: key + '.' + line.who, who: line.who, key: key, v: VOICE_OF[line.who], say: say, parts: say.map(pieceId), end: !!VOICE_END[key] };
    }
    /** V101.543 C5 the booth's waiting lines: ≤ QCAP; when more arrive the oldest D1 trade line drops first, then the oldest line */
    function sayQueue(q, lines) {
        q = q.concat(lines || []);
        while (q.length > QCAP) {
            var k = 0; for (var i = 0; i < q.length; i++) if (q[i].key === 'trade') { k = i; break; }
            q.splice(k, 1);
        }
        return q;
    }
    /** V4 a clip joins the waiting queue: ≤ VOICE_Q wait, the oldest non-end clip drops first (the end clips never drop) */
    function voiceQueue(q, clip) {
        if (!clip) return q;
        q = q.concat([clip]);
        while (q.length > VOICE_Q) {
            var k = -1; for (var i = 0; i < q.length; i++) if (!q[i].end) { k = i; break; }
            if (k < 0) break; q.splice(k, 1);
        }
        return q;
    }

    /** W2 🎲 Mixed: bot levels for n seats — Easy, Medium and Hard all at the table when n ≥ 3, shuffled by rnd() */
    function mixLevels(n, rnd) {
        var a = []; for (var i = 0; i < n; i++) a.push(3 - (i % 3));
        for (var k = a.length - 1; k > 0; k--) { var j = Math.floor(rnd() * (k + 1)), t = a[k]; a[k] = a[j]; a[j] = t; }
        return a;
    }

    return { create: create, pick: pick, fill: fill, startLines: startLines, botAct: botAct, closeEvents: closeEvents, closeLines: closeLines, movesLine: movesLine, moveBits: moveBits,
        recapLine: recapLine, whyOf: whyOf, tradeLine: tradeLine, sayQueue: sayQueue, WHY: WHY, QCAP: QCAP,
        endLines: endLines, analysis: analysis, mixLevels: mixLevels, soleLeader: soleLeader, mulberry: mulberry, stockLabel: stockLabel,
        VOICE_DIR: VOICE_DIR, VOICE_OF: VOICE_OF, VOICE_Q: VOICE_Q, NAME_TH: NAME_TH, STOCK_TH: STOCK_TH, voiced: voiced, clipFor: clipFor, voiceQueue: voiceQueue,
        speech: speech, thaiNum: thaiNum, pieceId: pieceId,
        T: T, CAST: CAST, KO: KO, BIG: BIG, MOVE: MOVE, READ_Q: READ_Q, READ_P: READ_P, MAX_CLOSE: MAX_CLOSE };
});
