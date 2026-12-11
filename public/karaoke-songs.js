/* 🎤 Rx Karaoke · the songs as data (docs/features/karaoke.md K2–K5). Our own songs: our own words and our own music, no real
   song, melody, artist, lyric or karaoke brand. Lyrics: GM-Reviewer v2 (2026-12-11) + the owner's fact-check picks (F1-5 ยาน้ำแขวนตะกอน,
   F2-6 เป็นซ้ำ, F2-7 the 1669 note). Every line is a drug fact (K3, multi-model check with sources); f = its fact id.
   A line: t = the words, '/' splits syllable chunks with no space, ' ' = a space, [x] = the blank (one button, even for two words).
   e = Easy's 2 wrong choices (only on the 4 Easy blanks) · m = Medium's 3 · h = Hard's 3 (one detail off, K5) · one: 1 = a one-word
   blank (K4 counts two-word ones) · note = a safety note under the right word on the 📜 Missed words layer (K11).
   Timing comes from the beat, not from stored ms: KarSongs.build(song) → every word's time (ms) from the BPM, the intro bars and
   the bars a line (a word every (line beats − 2) / words, on a half beat). The backing track follows the same grid.
   More songs later = one more object here (K2), no code change. */
(function () {
    'use strict';
    var SONGS = [
        {
            id: 'label', title: 'อ่านก่อนทุกครั้ง', en: 'Read It First', ko: '먼저 읽어요', topic: ['Read the drug label', 'อ่านฉลากยาก่อนใช้', '약 라벨 먼저 읽기'],
            bpm: 96, intro: 2, bars: 4, outro: 0, src: 'karaoke/label.mp3',
            lines: [
                { t: 'หยิบ/ซอง/ยา/มา/แล้ว [อ่านฉลาก] ก่อน/ใช้', f: 'F1-1', e: 'ทิ้งซอง|อ่านราคา', m: 'ทิ้งซอง|ถามเพื่อน|อ่านราคา', h: 'อ่านราคา|อ่านใบเสร็จ|ฉีกฉลาก' },
                { t: 'ชื่อ/คน/บน/ซอง/ยา ต้อง/ตรง [ชื่อเรา] ใช่/ไหม', f: 'F1-2', m: 'ชื่อร้าน|ชื่อดารา|ชื่อครู', h: 'ชื่อหมอ|ชื่อพ่อ|ชื่อเพื่อน' },
                { t: 'ก่อน/หลัง/อา/หาร กิน [ตามฉลาก] ทุก/ครั้ง', f: 'F1-3', m: 'ตอนหิว|ตามใจ|ตอนว่าง', h: 'ตามสะดวก|ตามเพื่อน|ตามโฆษณา' },
                { t: 'ฉลาก/เตือน/ว่า/ง่วง [ห้ามขับ] รถ/ระวัง', f: 'F1-4', e: 'ขับเร็ว|ขับเล่น', m: 'ขับเร็ว|ขับเล่น|ไปล้าง', h: 'รีบขับ|ค่อยขับ|ลองขับ' },
                { t: 'ยา/น้ำ/แขวน/ตะกอน [เขย่าขวด] ก่อน/ริน', f: 'F1-5', m: 'อุ่นขวด|กรองยา|ต้มยา', h: 'อุ่นขวด|ล้างขวด|แช่ขวด' },
                { t: 'ยา/ที่/เขียน/ว่า [ใช้ภายนอก] ห้าม/เอา/มา/กิน', f: 'F1-6', e: 'แก้ไอ|ลดไข้', m: 'แก้ไอ|ลดไข้|ใช้ภายใน', h: 'ใช้ภายใน|ใช้ก่อนนอน|ใช้หลังอาหาร' },
                { t: 'อย่า/ลืม/ดู [วันหมดอายุ] เลย/แล้ว/ห้าม/ใช้/ต่อ', f: 'F1-7', one: 1, e: 'ราคายา|ชื่อร้าน', m: 'วันผลิต|ราคายา|ชื่อร้าน', h: 'วันผลิต|วันที่ซื้อ|วันนัดหมอ' },
                { t: 'เก็บ/ยา/ไว้ [พ้นมือ] เด็ก ไม่/แน่/ใจ/ถาม/หมอ', f: 'F1-8', m: 'ใกล้มือ|ข้างเตียง|ในมือ', h: 'ใกล้มือ|ถึงมือ|ติดมือ' }
            ]
        },
        {
            id: 'course', title: 'กินให้จบ หายให้ชัวร์', en: 'Finish the Course', ko: '끝까지 먹어요', topic: ['Antibiotics: finish the course', 'ยาปฏิชีวนะ กินให้ครบตามสั่ง', '항생제는 처방대로 끝까지'],
            bpm: 112, intro: 4, bars: 4, outro: 2, src: 'karaoke/course.mp3',
            lines: [
                { t: 'ยา/ปฏิ/ชีว/นะ กิน [ให้ครบ] อย่า/วาง', f: 'F2-1', e: 'บางมื้อ|ตามใจ', m: 'ให้หาย|บางมื้อ|ตามใจ', h: 'ให้หาย|ให้พอ|ให้ไว' },
                { t: 'ดี/ขึ้น/แล้ว/ก็/อย่า/เพิ่ง [หยุดเอง] กลาง/ทาง', f: 'F2-2', m: 'กินต่อ|กินครบ|ถามหมอ', h: 'กินต่อ|กินครบ|ถามก่อน' },
                { t: 'ทุก/มื้อ/กิน [ตรงเวลา] ตาม/ที่/หมอ/สั่ง/มา', f: 'F2-3', e: 'ตอนว่าง|ตามสะดวก', m: 'ตอนว่าง|ตามสะดวก|ตอนนึกได้', h: 'ก่อนเวลา|เลยเวลา|ผิดเวลา' },
                { t: 'ยา/เหลือ/อยู่ [ห้ามเก็บ] ไว้ กิน/เอง/ใน/คราว/หน้า', f: 'F2-4', m: 'ควรเก็บ|ใส่ตู้|แบ่งใส่', h: 'ควรเก็บ|ต้องเก็บ|ลองเก็บ' },
                { t: 'แม้/อา/การ/เหมือน/กัน ก็ [ห้ามแบ่ง] ให้/ใคร', f: 'F2-5', e: 'ควรแบ่ง|ขายต่อ', m: 'ควรแบ่ง|ขายต่อ|ฝากยา', h: 'ควรแบ่ง|ต้องแบ่ง|ลองแบ่ง' },
                { t: 'ถ้า/หยุด/ยา/ก่อน/จบ โรค/อาจ [เป็นซ้ำ] ได้', f: 'F2-6', m: 'หายไว|ติดยา|แพ้ยา', h: 'เป็นเบา|เป็นน้อย|เป็นปกติ' },
                { t: 'ผื่น/ขึ้น/หน้า/บวม [หยุดยา] พบ/หมอ/อย่า/มัว', f: 'F2-7', e: 'กินต่อ|นอนพัก', m: 'กินต่อ|นอนพัก|เพิ่มยา', h: 'เพิ่มยา|ลดยา|แบ่งยา',
                    note: ['หน้า ปาก ลิ้น หรือคอบวมขึ้นเฉียบพลัน หรือหายใจลำบาก = ฉุกเฉิน โทร 1669 ทันที', 'Sudden swelling of the face, lips, tongue or throat, or trouble breathing = an emergency: call 1669 now', '얼굴·입술·혀·목이 갑자기 붓거나 숨쉬기 힘들면 응급 상황: 즉시 1669'] },
                { t: 'ยา/นี้/ไม่/ใช่ [ยาแก้อักเสบ] จำ/ให้/ชัวร์', f: 'F2-8', one: 1, m: 'ยาฆ่าเชื้อ|ยาต้านแบคทีเรีย|ยาที่หมอสั่ง', h: 'ยาฆ่าเชื้อ|ยาต้านแบคทีเรีย|ยาต้านจุลชีพ' }
            ]
        },
        {
            id: 'ask', title: 'ถามก่อนคู่กัน', en: 'Ask Before You Mix', ko: '같이 먹기 전에 물어봐요', topic: ['Tell what you take before a new drug', 'บอกยาที่กินอยู่ก่อนรับยาใหม่', '새 약 전에 먹는 약 알리기'],
            bpm: 84, intro: 2, bars: 3, outro: 1, src: 'karaoke/ask.mp3',
            lines: [
                { t: 'จะ/รับ/ยา/ใหม่ [บอกก่อน] ว่า/กิน/อะไร/อยู่', f: 'F3-1', e: 'ไม่บอก|ปิดไว้', m: 'ไม่บอก|ปิดไว้|บอกทีหลัง', h: 'บอกทีหลัง|บอกบางอย่าง|ไม่บอก' },
                { t: 'อา/หาร/เสริม/สมุน/ไพร ก็ [ต้องบอก] ให้/รู้', f: 'F3-2', m: 'ไม่ต้องบอก|ซ่อนไว้|ลืมไป', h: 'ไม่ต้องบอก|ห้ามบอก|ค่อยบอก' },
                { t: 'ยา/บาง/คู่ อาจ [ตีกัน] จน/อัน/ตราย', f: 'F3-3', e: 'หายไป|ละลาย', m: 'เข้ากัน|หายไป|ละลาย', h: 'เข้ากัน|ถูกกัน|แทนกัน' },
                { t: 'เคย/แพ้/ยา/ตัว/ไหน บอก [ชื่อยา] ไว้/ก่อน/สาย', f: 'F3-4', m: 'ราคายา|ร้านยา|เบอร์ร้าน', h: 'ราคายา|ร้านยา|วันซื้อยา' },
                { t: 'ซื้อ/ยา/กิน/เพิ่ม [ถามเภสัช] ก่อน/ทุก/ที', f: 'F3-5', m: 'ถามเพื่อน|ถามเน็ต|ดูรีวิว', h: 'ถามเพื่อน|ถามเน็ต|ถามญาติ' },
                { t: 'หา/หมอ/คราว/หน้า พก [ถุงยาเดิม] ไป/ให้/ดี', f: 'F3-6', e: 'ถุงขนม|ถุงผ้า', m: 'ถุงขนม|ถุงผ้า|ถุงยาใหม่', h: 'ถุงยาใหม่|ถุงยาเปล่า|ถุงขนมเดิม' },
                { t: 'ชื่อ/ต่าง/ตัว/ยา/เดียว กิน/คู่ [เกินขนาด] ได้', f: 'F3-7', one: 1, m: 'ได้ผลดี|หายไว|ขาดยา', h: 'ไม่ถึงขนาด|พอดีขนาด|ลดขนาด' },
                { t: 'ไม่/แน่/ใจ/เมื่อ/ไร [ถามก่อน] ค่อย/กิน/ค่อย/ใช้', f: 'F3-8', e: 'เดาเอา|ลองก่อน', m: 'ลองก่อน|กินก่อน|เดาเอา', h: 'ลองก่อน|กินก่อน|ใช้ก่อน' }
            ]
        }
    ];
    var FILLER = ['ดู', 'ให้', 'กัน'];   // K4: never a blank

    /** the words of one line: [{ w, sp (a space before it), blank }] */
    function words(t) {
        var out = [], re = /(\s*)(\[[^\]]+\]|[^\s\/\[\]]+)\/?/g, m;
        while ((m = re.exec(t))) { var b = m[2].charAt(0) === '['; out.push({ w: b ? m[2].slice(1, -1) : m[2], sp: !!m[1] && out.length > 0, blank: b }); }
        return out;
    }
    /** a song with every time in ms: { beat, dur, lines: [{ i, start, end, toks: [{ w, sp, t, blank }], blank: { ans, t, k, e, m, h, two, note } }] } */
    function build(s) {
        var beat = 60000 / s.bpm, lb = s.bars * 4, half = function (x) { return Math.round(x * 2) / 2; };
        var lines = s.lines.map(function (L, i) {
            var toks = words(L.t), st = (s.intro * 4 + i * lb) * beat, step = (lb - 2) / toks.length, bl = null;
            toks.forEach(function (x, k) {
                x.t = Math.round(st + half(k * step) * beat);
                if (x.blank) bl = { ans: x.w, t: x.t, k: k, beats: half(k * step), two: !L.one, e: L.e ? L.e.split('|') : null, m: L.m.split('|'), h: L.h.split('|'), note: L.note || null, f: L.f };
            });
            return { i: i, start: Math.round(st), end: Math.round(st + lb * beat), toks: toks, blank: bl, easy: !!L.e, text: toks.map(function (x) { return (x.sp ? ' ' : '') + x.w; }).join('') };
        });
        return { id: s.id, beat: beat, dur: Math.round((s.intro * 4 + s.lines.length * lb + s.outro * 4) * beat), lines: lines };
    }
    /** the blanks a level plays (K4): Easy = the 4 lines with e, Medium / Hard = all 8 */
    function blanks(b, lv) { return b.lines.filter(function (L) { return L.blank && (lv > 1 || L.easy); }); }
    /** the wrong choices a level shows next to the answer (K5): Easy 2 · Medium 3 · Hard 3 */
    function wrong(bl, lv) { return lv === 1 ? bl.e : lv === 2 ? bl.m : bl.h; }
    function get(id) { for (var i = 0; i < SONGS.length; i++) if (SONGS[i].id === id) return SONGS[i]; return null; }
    window.KarSongs = { list: SONGS, get: get, build: build, words: words, blanks: blanks, wrong: wrong, FILLER: FILLER };
})();
