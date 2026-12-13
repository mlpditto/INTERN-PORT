/* V101.529 📈 Signal Market · 👀 Watch bots + 🎙️ the commentary team (owner 2026-12-12 "เพิ่ม Version ดูบอต แข่งแล้วมีทีมบรรยายให้ฟัง",
   docs/features/signal-watch.md). Pure — no DOM, no Firestore, no awardAct: event detection + line picking for the booth, so
   scripts/signal-commentary-check.cjs can run whole watch nights in node. The text never waits for a voice (V101.531 the voiced booth: clipFor / voiceQueue below).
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
            pbp: [['Welcome to the Signal Market floor — {k} bots, {R} rounds, 7 stocks at 100 🪙 each!', 'ยินดีต้อนรับสู่ตลาดซิกแนลครับ บอท {k} ตัว {R} รอบ หุ้นเจ็ดตัวเริ่มที่ 100 🪙', '시그널 마켓에 오신 걸 환영합니다 — 봇 {k}명, {R}라운드, 7종목 모두 100 🪙!'],
                ['And we are live! {k} bots, 500 🪙 each, {R} rounds to get rich.', 'เริ่มแล้วครับ! บอท {k} ตัว คนละ 500 🪙 มี {R} รอบให้รวย', '생방송 시작! 봇 {k}명, 각자 500 🪙, {R}라운드 승부!'],
                ['The bell rings — {k} bots hit the floor with 500 🪙 apiece.', 'ระฆังดังแล้วครับ บอท {k} ตัวลงสนามพร้อมเงินคนละ 500 🪙', '종이 울렸습니다 — 봇 {k}명이 500 🪙씩 들고 입장!']],
            ana: [['Every stock hides one rule. Whoever reads the board first wins this.', 'หุ้นทุกตัวซ่อนกฎไว้หนึ่งข้อ ใครอ่านกระดานออกก่อนได้เปรียบค่ะ', '종목마다 숨은 규칙이 하나. 보드를 먼저 읽는 쪽이 이깁니다.'],
                ['Remember: prices only move at the close. Watch the trades, not the clock.', 'อย่าลืมนะคะ ราคาขยับตอนปิดรอบเท่านั้น ดูการซื้อขายให้ดีค่ะ', '가격은 마감 때만 움직여요. 시계보다 거래를 보세요.'],
                ['Hints open at 25, 50 and 75 percent — the early readers get the edge.', 'คำใบ้เปิดที่ 25, 50 และ 75 เปอร์เซ็นต์ ใครอ่านเร็วได้เปรียบค่ะ', '힌트는 25·50·75%에 열려요. 빨리 읽는 쪽이 유리합니다.']]
        },
        up: {
            pbp: [['Round {r} closes — {s} rockets up {p}%!', 'ปิดรอบ {r} — {s} พุ่งขึ้น {p}% ครับ!', '{r}라운드 마감 — {s} {p}% 급등!'],
                ['Big green on the board: {s} +{p}% this close!', 'กระดานเขียวเลยครับ {s} ขึ้น {p}% รอบนี้!', '보드가 초록빛! {s} 이번 마감 +{p}%!'],
                ['{s} leads the close, up {p}% to {f} 🪙.', '{s} นำตลาดรอบนี้ ขึ้น {p}% ไปที่ {f} 🪙 ครับ', '{s} 이번 마감 선두, {p}% 올라 {f} 🪙.']],
            ana: [['Whoever holds {s} is smiling right now.', 'ใครถือ {s} อยู่ตอนนี้ยิ้มแก้มปริเลยค่ะ', '{s} 보유자는 지금 웃고 있겠네요.'],
                ['A {p}% jump does not come from nowhere — that is the hidden rule at work.', 'ขึ้น {p}% ไม่ได้มาลอยๆ นะคะ นั่นคือกฎลับกำลังทำงาน', '{p}% 상승은 우연이 아니죠. 숨은 규칙이 작동한 거예요.'],
                ['Keep an eye on {s} — the pattern may repeat.', 'จับตา {s} ไว้นะคะ รูปแบบอาจเกิดซ้ำ', '{s}를 주목하세요. 패턴이 반복될 수 있어요.']]
        },
        down: {
            pbp: [['Ouch! {s} drops {p}% at the round {r} close.', 'โอ้ย! {s} ร่วง {p}% ตอนปิดรอบ {r} ครับ', '아이고! {r}라운드 마감에 {s} {p}% 하락.'],
                ['Red on the board — {s} slides {p}% to {f} 🪙.', 'กระดานแดงครับ {s} ไหลลง {p}% เหลือ {f} 🪙', '보드에 빨간불 — {s} {p}% 미끄러져 {f} 🪙.'],
                ['{s} takes the hit this close, down {p}%.', '{s} โดนหนักสุดรอบนี้ ลง {p}% ครับ', '이번 마감 최대 피해 {s}, {p}% 하락.']],
            ana: [['Anyone still holding {s} will want to rethink.', 'ใครยังถือ {s} อยู่ ควรคิดใหม่แล้วค่ะ', '{s}를 들고 있다면 다시 생각해 볼 때예요.'],
                ['That drop was written in the rule — the question is who saw it coming.', 'การร่วงนี้อยู่ในกฎตั้งแต่แรกค่ะ คำถามคือใครมองออก', '이 하락은 규칙에 있었어요. 누가 예상했느냐가 문제죠.'],
                ['{s} is cheaper now — a bargain, or a trap?', '{s} ถูกลงแล้ว ของดีราคาถูก หรือกับดักคะ?', '싸진 {s}, 기회일까요 함정일까요?']]
        },
        calm: {
            pbp: [['A quiet close in round {r} — the biggest move is just {p}%.', 'ปิดรอบ {r} แบบเงียบๆ ตัวที่ขยับมากสุดแค่ {p}% ครับ', '{r}라운드 조용한 마감 — 가장 큰 변동이 {p}%뿐.'],
                ['Calm waters in round {r} — nothing moved more than {p}%.', 'รอบ {r} ตลาดสงบครับ ไม่มีตัวไหนขยับเกิน {p}%', '{r}라운드는 잔잔 — {p}% 넘게 움직인 종목이 없네요.'],
                ['Barely a ripple at the round {r} close.', 'ปิดรอบ {r} แทบไม่มีคลื่นเลยครับ', '{r}라운드 마감, 거의 물결도 없네요.']],
            ana: [['Quiet rounds are clues too — some rules only wake up on trades.', 'รอบเงียบก็เป็นเบาะแสนะคะ บางกฎตื่นเมื่อมีการซื้อขาย', '조용한 라운드도 단서예요. 거래가 있어야 깨어나는 규칙도 있죠.'],
                ['Patience. The rules have not shown their hand yet.', 'ใจเย็นค่ะ กฎยังไม่เปิดไพ่', '인내심을 가지세요. 규칙이 아직 패를 안 보였어요.'],
                ['When nothing moves, the smart bots start positioning.', 'ตอนที่ไม่มีอะไรขยับ บอทเก่งๆ จะเริ่มวางหมากค่ะ', '아무것도 안 움직일 때 똑똑한 봇은 자리를 잡죠.']]
        },
        hint: {
            pbp: [['Ding! The {h}% hint sheet is open — more words of every rule are showing.', 'ติ๊ง! ใบคำใบ้ {h}% เปิดแล้ว กฎทุกตัวเผยคำเพิ่มครับ', '딩! {h}% 힌트 시트 공개 — 모든 규칙의 단어가 더 보입니다.'],
                ['We are {h}% through — new hint words hit the sheet!', 'ผ่านมา {h}% แล้ว คำใบ้ใหม่มาแล้วครับ!', '{h}% 지점 — 새 힌트 단어 등장!'],
                ['Hint time at the {h}% mark. Let us see who uses it.', 'ถึงเวลาคำใบ้ที่ {h}% ดูซิว่าใครจะใช้เป็นครับ', '{h}% 힌트 타임. 누가 활용할지 봅시다.']],
            ana: [['This is where the readers pull away — watch the next trades closely.', 'ตรงนี้แหละที่คนอ่านเกมเก่งจะทิ้งห่างค่ะ ดูการซื้อขายถัดไปให้ดี', '여기서 잘 읽는 쪽이 치고 나가요. 다음 거래를 보세요.'],
                ['More words, fewer secrets. The edge is shrinking.', 'คำมากขึ้น ความลับน้อยลง ความได้เปรียบเริ่มแคบลงค่ะ', '단어는 늘고 비밀은 줄고, 격차가 좁아집니다.'],
                ['A good bot changes its plan right after a hint.', 'บอทที่ดีจะเปลี่ยนแผนทันทีหลังคำใบ้ค่ะ', '좋은 봇은 힌트 직후 계획을 바꾸죠.']]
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
            pbp: [['{b} dumps {q} shares of {s} — {v} 🪙 back in cash!', '{b} เทขาย {s} {q} หุ้น ได้เงินคืน {v} 🪙 ครับ!', '{b}, {s} {q}주 매도 — {v} 🪙 현금화!'],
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
            ana: [['{b2} has {k} rounds to answer.', '{b2} มีอีก {k} รอบให้ทวงคืนค่ะ', '{b2}에게 남은 라운드는 {k}개.'],
                ['Leads in this market are fragile — one close can flip it.', 'ผู้นำในตลาดนี้ไม่มั่นคงค่ะ ปิดรอบเดียวพลิกได้', '이 시장의 선두는 깨지기 쉬워요. 마감 한 번에 뒤집히죠.'],
                ['{b} is reading this market better than anyone right now.', 'ตอนนี้ {b} อ่านตลาดได้ดีที่สุดค่ะ', '지금은 {b}가 시장을 가장 잘 읽고 있어요.']]
        },
        leadNew: {
            pbp: [['{b} breaks away from the pack — first in front with {w} 🪙!', '{b} หลุดออกจากกลุ่ม ขึ้นนำด้วย {w} 🪙 ครับ!', '{b}가 무리에서 빠져나와 {w} 🪙로 선두!'],
                ['{b} edges in front at {w} 🪙.', '{b} ขยับขึ้นนำที่ {w} 🪙 ครับ', '{b}, {w} 🪙로 살짝 앞서갑니다.'],
                ['We have a leader: {b}!', 'เรามีผู้นำแล้วครับ {b}!', '선두가 나왔습니다: {b}!']],
            ana: [['A lead is a lead — now {b} has to keep it.', 'นำแล้วก็ต้องรักษาไว้ให้ได้นะคะ {b}', '선두는 선두죠. 이제 {b}는 지켜야 해요.'],
                ['Everyone else is now chasing {b}.', 'ตอนนี้ทุกคนต้องไล่ตาม {b} แล้วค่ะ', '이제 모두가 {b}를 쫓습니다.'],
                ['{k} rounds to go — plenty of time for this to change.', 'เหลืออีก {k} รอบ ยังพลิกได้อีกเยอะค่ะ', '{k}라운드 남았어요. 바뀔 시간은 충분해요.']]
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
        return { rnd: mulberry(seed != null ? seed : Math.floor(Math.random() * 2147483647) + 1), last: {},
            round: g.players.map(function () { return zeros(g.hist[0].length); }), moves: g.players.map(function () { return zeros(g.hist[0].length); }), bigAt: -1, lead: -1, reads: 0 };
    }

    // ---- C3 / C4: fill a template, pick one without repeating the last of that pool -----------------------------------------------
    function fill(t, d, lang) {
        return t.replace(/\{(\w+)\}/g, function (m, k) { var x = d[k]; if (x == null) return m; return typeof x === 'object' ? x[lang] : String(x); });
    }
    function pick(booth, key, who, d) {
        var pool = T[key][who], last = booth.last[key + '.' + who], idx = [];
        for (var i = 0; i < pool.length; i++) if (i !== last) idx.push(i);
        var i2 = idx[Math.floor(booth.rnd() * idx.length)];
        booth.last[key + '.' + who] = i2;
        var t = pool[i2];
        return { who: who, key: key, i: i2, en: fill(t[0], d, 'en'), th: fill(t[1], d, 'th'), ko: fill(t[2], d, 'ko') };
    }
    /** the stock label in each language: emoji + the sector word */
    function stockLabel(R, j) { var st = R.STOCKS[j]; return { en: st.icon + ' ' + st.name, th: st.icon + ' ' + st.th, ko: st.icon + ' ' + KO[j] }; }
    function botName(g, s) { return g.players[s].name; }
    function soleLeader(w) { var hi = Math.max.apply(null, w), who = []; w.forEach(function (x, s) { if (x === hi) who.push(s); }); return who.length === 1 ? who[0] : -1; }

    // ---- the events ------------------------------------------------------------------------------------------------------------------
    /** C2 the opening: one line from each voice */
    function startLines(booth, g) {
        var d = { k: g.n, R: g.R };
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
        ev.push(Math.abs(pcb) < MOVE ? { type: 'calm', p: Math.abs(pcb) } : { type: pcb > 0 ? 'up' : 'down', j: big, p: Math.abs(pcb), f: out.to[big] });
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
            if (e.type === 'hint') { lines.push(pick(booth, 'hint', 'pbp', { h: e.h }), pick(booth, 'hint', 'ana', { h: e.h })); return; }
            if (e.type === 'read') {
                booth.reads++;
                var d = { b: botName(g, e.s), s: stockLabel(R, e.j), q: Math.abs(e.q), p: Math.abs(e.pct) };
                lines.push(pick(booth, e.q > 0 ? 'readUp' : 'readDn', 'pbp', d), pick(booth, e.knows ? 'readKnow' : 'readLuck', 'ana', d));
                return;
            }
            if (e.type === 'lead' || e.type === 'leadNew') {
                booth.lead = e.s;
                var d2 = { b: botName(g, e.s), b2: e.prev >= 0 ? botName(g, e.prev) : '', w: e.w, k: e.left };
                lines.push(pick(booth, e.type, 'pbp', d2), pick(booth, e.type, 'ana', d2));
                return;
            }
            var d3 = { r: r, p: e.p, s: e.j != null ? stockLabel(R, e.j) : '', f: e.f };
            lines.push(pick(booth, e.type, 'pbp', d3), pick(booth, e.type, 'ana', d3));
        });
        booth.moves = booth.round.map(function (a) { return a.slice(); });
        booth.round = booth.round.map(function (a) { return a.map(function () { return 0; }); });
        booth.bigAt = -1;
        return lines;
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

    // ---- V101.531 🔊 the voiced booth (docs/features/signal-watch.md V2–V5): a booth line → one short fixed Thai clip ----------
    // V2 a clip is a reaction, not the line read aloud (no number, no bot name); the files live in public/signal-booth-voice/.
    // V3 the event → clips table (🎙️ Max = M01–M18, 📊 Mai = F01–F16); read: M14 a buy read · M15 a sell read, F14 a cracked rule ·
    // F15 good read or luck; first leader = M13 only ("เรามีผู้นำคนใหม่แล้วครับ!").
    var VOICE_DIR = 'signal-booth-voice/';
    var VOICE = {
        start: { pbp: ['M01', 'M02'], ana: ['F01', 'F02'] }, up: { pbp: ['M03', 'M04'], ana: ['F03', 'F04'] },
        down: { pbp: ['M05', 'M06'], ana: ['F05', 'F06'] }, calm: { pbp: ['M07'], ana: ['F07', 'F08'] },
        hint: { pbp: ['M08'], ana: ['F09'] }, buy: { pbp: ['M09', 'M10'], ana: ['F10', 'F11'] }, sell: { pbp: ['M11'], ana: ['F12'] },
        lead: { pbp: ['M12', 'M13'], ana: ['F13'] }, leadNew: { pbp: ['M13'], ana: ['F13'] },
        readUp: { pbp: ['M14'] }, readDn: { pbp: ['M15'] }, readKnow: { ana: ['F14'] }, readLuck: { ana: ['F15'] },
        end: { pbp: ['M16', 'M17'], ana: ['F16'] }, endTie: { pbp: ['M18'], ana: ['F16'] },
        moves: { pbp: ['M19', 'M20'] }   // V101.535 M2 the moves line, only with ≥ 3 bots trading, 1x only
    };
    var VOICE_END = { end: 1, endTie: 1 }, VOICE_4X = { start: 1, lead: 1, leadNew: 1, end: 1, endTie: 1 }, VOICE_Q = 2;
    /** every clip id of the table (the 36 files) */
    function voiceIds() { var a = []; for (var i = 1; i <= 20; i++) a.push('M' + (i < 10 ? '0' : '') + i); for (var k = 1; k <= 16; k++) a.push('F' + (k < 10 ? '0' : '') + k); return a; }
    /** V5 is this event voiced at this speed? 1x all · 2x no big buy / sell / moves · 4x only the opening, lead changes and the end */
    function voiced(key, speed) { return speed >= 4 ? !!VOICE_4X[key] : speed >= 2 ? key !== 'buy' && key !== 'sell' && key !== 'moves' : true; }
    /** V3 the clip for a booth line → { id, who, key, end } or null (not voiced at this speed / no clip / the only clip = the
     *  voice's last one). last = { pbp, ana } the last clip of each voice (updated); rnd = any () → [0, 1) */
    function clipFor(last, line, speed, rnd) {
        var key = line && (line.vkey || line.key);   // V101.543 D4 a big trade's D1 line borrows the big buy / sell clip; trade + recap lines have none
        if (!line || !voiced(key, speed || 1)) return null;
        if (key === 'moves' && !(line.k >= 3)) return null;   // M2 the moves clip needs ≥ 3 bots trading
        var pool = VOICE[key] && VOICE[key][line.who];
        if (!pool || !pool.length) return null;
        var ok = pool.filter(function (c) { return c !== last[line.who]; });
        if (!ok.length) { if (!VOICE_END[key]) return null; ok = pool; }   // the end never goes silent
        var id = ok[Math.floor((rnd || Math.random)() * ok.length)];
        last[line.who] = id;
        return { id: id, who: line.who, key: key, end: !!VOICE_END[key] };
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
        endLines: endLines, mixLevels: mixLevels, soleLeader: soleLeader, mulberry: mulberry, stockLabel: stockLabel,
        VOICE: VOICE, VOICE_DIR: VOICE_DIR, VOICE_Q: VOICE_Q, voiceIds: voiceIds, voiced: voiced, clipFor: clipFor, voiceQueue: voiceQueue,
        T: T, CAST: CAST, KO: KO, BIG: BIG, MOVE: MOVE, READ_Q: READ_Q, READ_P: READ_P, MAX_CLOSE: MAX_CLOSE };
});
