/* V101.534 💊 Label Snap — the cards as data (36: 24 basic + 12 special ★ 25–36, Hard only; 5 basic `ruled: true` = Grok and
   GPT did not agree, Claude ruled (owner 2026-12-12) → dealt, badge + Claude; `pending: true` = never dealt (none now); deck(lv) = what
   a level deals: 24 Easy / Medium, 36 Hard (whole pairs; V101.594: 3 more ★ 34–36, abx-dry pairs with ★ 36 metro); `checked` = the models that agree,
   shown as the icon badge on the back; `capCheck` = a daily cap that differs by country, the lower one used, to check on the Thai label.
   docs/features/label-snap.md S2 S5 S14, the card table; sources and the check in
   docs/features/label-snap-facts.md). Wording: GPT drafted 16 rows, HP-Claude-Seek checked them against the sources 2026-12-12
   (14 pass, 1 and 12 put back a line the sources need). Each card: id · th / en name · short (the card face) · art [shape, colour, colour 2]
   · pic (the label pictograms, 1–2) · clue (the label line, Thai) · back ("Tell the patient", Thai) · src (the source the check used) ·
   partner (the look-alike card for 🥄🥄🥄 Hard; mutual) · reviewed (a pharmacist read the card, S14). SNAP_CHECKED stays false until the owner signs off the fact check (S14):
   the lobby shows the orange banner and every card back ends with "ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ". window.SnapCards. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.SnapCards = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    // V101.570 S14 (owner, a pharmacist, 2026-12-20: "ให้ตรวจเพิ่มด้วย Duet ส่วนที่ตรงกับ Duet ให้อนุมัติเลย"): the 11 cards Duet, Grok.com and
    // the first Grok/GPT round all passed and the sources back (K39-review-duet-grok.md) carry `reviewed` = the person icon on the back
    // instead of "ยังไม่ผ่านการตรวจโดยเภสัชกร". Their text is unchanged. The other 13 wait for the owner's pick from the v2 PDF.
    var REV = { by: 'owner', role: 'pharmacist', at: '2026-12-20', agree: 'Duet + Grok' };
    // V101.593 K39 (owner, a pharmacist, 2026-12-23: "K39-A = ตรวจครบแล้ว ผ่านทั้ง 24 ใบ"): the other 13 basic cards of data v7-2026-12-20 pass too,
    // so all 24 basic cards carry `reviewed` (the person icon, no "ยังไม่ผ่านการตรวจโดยเภสัชกร"). Text, answers and sources unchanged. The 9 ★ cards were
    // not in that review and keep the line; the sample banner now shows only for a deck that still has an unread card (🥄🥄🥄 Hard).
    var REV2 = { by: 'owner', role: 'pharmacist', at: '2026-12-23', agree: 'all 24 basic cards' };
    // V101.594 K82 (owner, a pharmacist, 2026-12-23 via PO: "A ผ่าน ติดป้ายตรวจแล้ว"): ★ 34 levo · 35 simva · 36 metro pass; text unchanged.
    var REV3 = { by: 'owner', role: 'pharmacist', at: '2026-12-23', agree: 'NHS cards 34-36' };
    // V101.594 K82 (owner, a pharmacist, 2026-12-23 via PO: "A เติม \"ผู้ใหญ่\""): para-tab's label line says the cap is for adults, TH + EN; 500 mg and 8 unchanged.
    var NHS = 'https://www.nhs.uk/medicines/', MP = 'https://medlineplus.gov/druginfo/meds/', EMC = 'https://www.medicines.org.uk/emc/product/';
    var list = [
        { id: 'para-tab', reviewed: REV2, ruled: true, th: 'ยาเม็ดพาราเซตามอล 500 มก.', en: 'Paracetamol tablet', short: 'พาราฯ เม็ด', art: ['tab', '#f8fafc', '#60a5fa'], pic: '💊🚫', clue: 'ยาเม็ดกลืน 500 มก. ผู้ใหญ่ไม่เกิน 8 เม็ด/วัน',
            back: 'กินครั้งละ 1–2 เม็ด ห่างกันอย่างน้อย 4 ชม. ไม่เกิน 8 เม็ด/24 ชม. ไม่ใช้เกิน 3 วัน หนัก <50 กก. หรือมีโรคตับ ถามเภสัชกรก่อน ห้ามกินซ้ำยาอื่นที่มีพาราฯ', src: NHS + 'paracetamol-for-adults/', partner: 'para-syr' },
        { id: 'para-syr', reviewed: REV2, th: 'ยาน้ำพาราเซตามอลเด็ก', en: 'Paracetamol syrup (child)', short: 'พาราฯ น้ำเด็ก', art: ['bottle', '#fb923c', '#fff7ed'], pic: '🥄⚖️', clue: 'ยาน้ำลดไข้เด็ก: ขนาดตามน้ำหนัก',
            back: 'ดูความแรงบนขวดทุกครั้งเพราะยาน้ำพาราฯ มีหลายความแรง ให้ยาตามขนาดที่เภสัชกรแนะนำ ใช้ช้อนตวงหรือหลอดตวงยา ไม่ใช้ช้อนกินข้าว', src: NHS + 'paracetamol-for-children/', partner: 'para-tab' },
        { id: 'ors', reviewed: REV2, th: 'ผงเกลือแร่ ORS', en: 'Oral rehydration salts', short: 'ผงเกลือแร่', art: ['sachet', '#38bdf8', '#e0f2fe'], pic: '🥛🥄', clue: 'ผสมน้ำสะอาดตามปริมาณที่ระบุบนซอง',
            back: 'จิบบ่อย ๆ ทีละน้อย ไม่ดื่มรวดเดียว ผสมกับน้ำเปล่าเท่านั้น ผสมแล้วเก็บได้ไม่เกิน 24 ชั่วโมง ที่เหลือให้ทิ้ง', src: 'https://pharmacy.mahidol.ac.th/knowledge/files/0529.pdf', partner: 'effer' },
        { id: 'cala', reviewed: REV, th: 'คาลาไมน์โลชั่น', en: 'Calamine lotion', short: 'คาลาไมน์', art: ['bottle', '#f9a8d4', '#fdf2f8'], pic: '🖐️🔄', clue: 'โลชั่นแก้คัน: เขย่าก่อนทา',
            back: 'ใช้ภายนอก ทาบาง ๆ เลี่ยงบริเวณรอบดวงตา ห้ามรับประทาน', src: EMC + '1580/smpc', partner: 'antacid' },
        { id: 'antacid', reviewed: REV, th: 'ยาน้ำลดกรด', en: 'Antacid suspension', short: 'ยาลดกรด', art: ['bottle', '#e2e8f0', '#94a3b8'], pic: '🔄🥄', clue: 'ยาน้ำลดกรด: เว้นห่างจากยาอื่น',
            back: 'เขย่าขวดก่อนริน เว้นห่างจากยาอื่น 2–4 ชม. หรือตามเภสัชกรแนะนำ', src: NHS + 'antacids/', partner: 'cala' },
        { id: 'eye-drop', reviewed: REV, th: 'ยาหยอดตา', en: 'Eye drops', short: 'ยาหยอดตา', art: ['dropper', '#60a5fa', '#dbeafe'], pic: '👁️💧', clue: 'หยอดตาตามจำนวนหยดที่ระบุ',
            back: 'อย่าให้ปลายขวดแตะตา จดวันเปิดขวด ตรวจอายุยาหลังเปิดตามฉลาก', src: 'https://www.moorfields.nhs.uk/for-patients/information-hub/how-to-use-your-eye-drops', partner: 'ear-drop' },
        { id: 'eye-oint', reviewed: REV, th: 'ยาป้ายตา', en: 'Eye ointment', short: 'ยาป้ายตา', art: ['tube', '#60a5fa', '#eff6ff'], pic: '👁️〰️', clue: 'ป้ายยาด้านในเปลือกตาล่าง',
            back: 'ป้ายตามเวลาที่กำหนด ตาอาจมัวชั่วคราว รอให้มองเห็นชัดก่อนขับรถ', src: MP + 'a613018.html', partner: 'ster-cream' },
        { id: 'ear-drop', reviewed: REV2, th: 'ยาหยอดหู', en: 'Ear drops', short: 'ยาหยอดหู', art: ['dropper', '#f59e0b', '#fef3c7'], pic: '👂💧', clue: 'สำหรับหยอดหูเท่านั้น ห้ามหยอดตา',
            back: 'กำขวดไว้ในมือสองสามนาทีให้ยาอุ่น หยอดแล้วเอียงหูค้างไว้สองสามนาที', src: MP + 'a601169.html', partner: 'eye-drop' },
        { id: 'nasal-dec', reviewed: REV2, ruled: true, th: 'ยาพ่นจมูกลดอาการคัดจมูก (oxymetazoline)', en: 'Decongestant nasal spray', short: 'พ่นจมูก ลดคัด', art: ['spray', '#22d3ee', '#ecfeff'], pic: '👃💨', clue: 'ยาพ่นจมูกแก้คัด: ไม่ใช้ติดต่อกันเกิน 3 วัน',
            back: 'ใช้นานเกินไปอาจทำให้คัดจมูกกลับมาหนักกว่าเดิม', src: MP + 'a608026.html', partner: 'nasal-ster' },
        { id: 'nasal-ster', reviewed: REV, th: 'ยาพ่นจมูกสเตียรอยด์', en: 'Steroid nasal spray', short: 'พ่นจมูก สเตียรอยด์', art: ['spray', '#a78bfa', '#f5f3ff'], pic: '👃📅', clue: 'พ่นจมูกลดอักเสบทุกวันตามสั่ง',
            back: 'ใช้สม่ำเสมอตามที่แนะนำ ยาอาจใช้เวลาหลายวันจึงออกฤทธิ์เต็มที่', src: NHS + 'fluticasone-nasal-spray-and-drops/', partner: 'nasal-dec' },
        { id: 'inh-ster', reviewed: REV2, th: 'ยาสูดพ่นสเตียรอยด์', en: 'Steroid inhaler (preventer)', enShort: 'Steroid inhaler', short: 'สูดพ่น ป้องกัน', art: ['inhaler', '#b45309', '#fde68a'], pic: '😮‍💨🚰', clue: 'บ้วนปากหลังใช้ยา',
            back: 'ใช้ทุกวันแม้ไม่มีอาการ ยานี้ไม่ใช้บรรเทาหอบเฉียบพลัน บ้วนปากด้วยน้ำเปล่าหลังใช้ช่วยลดเชื้อราในปาก', src: NHS + 'beclometasone-inhalers/how-and-when-to-use-beclometasone-inhalers', partner: 'inh-rel' },
        { id: 'inh-rel', reviewed: REV2, ruled: true, th: 'ยาสูดพ่นขยายหลอดลม', en: 'Reliever inhaler', short: 'สูดพ่น บรรเทา', art: ['inhaler', '#2563eb', '#bfdbfe'], pic: '😮‍💨⚡', clue: 'สูดพ่นบรรเทาหอบเมื่อมีอาการ',
            back: 'ชนิดกดพ่นให้เขย่าก่อนพ่น พกติดตัว ถ้าต้องใช้เกิน 4 ครั้ง/24 ชม. หรือตั้งแต่ 3 วัน/สัปดาห์ ให้พบแพทย์ หอบรุนแรง พ่นแล้วไม่ดีขึ้นหรือแย่ลง โทร 1669', src: NHS + 'salbutamol-inhaler/how-and-when-to-use-salbutamol-inhalers/', partner: 'inh-ster' },
        { id: 'supp', reviewed: REV2, th: 'ยาเหน็บทวาร', en: 'Rectal suppository', short: 'ยาเหน็บ', art: ['bullet', '#fef9c3', '#eab308'], pic: '🚫👄', clue: 'ยาเหน็บทวารหนัก ห้ามกิน',
            back: 'ถ้ายานิ่ม แช่เย็นสักครู่ก่อนแกะ', src: MP + 'a601174.html', partner: 'insulin' },
        { id: 'vag-tab', reviewed: REV, th: 'ยาสอดช่องคลอด', en: 'Vaginal tablet', short: 'ยาสอด', art: ['oval', '#fbcfe8', '#db2777'], pic: '🌙↗️', clue: 'สอดช่องคลอดก่อนนอน',
            back: 'ใช้ให้ครบตามจำนวนวันที่สั่ง แม้อาการดีขึ้น', src: NHS + 'clotrimazole/', partner: 'fung-cream' },
        { id: 'abx-cap', reviewed: REV, th: 'ยาปฏิชีวนะชนิดแคปซูล', en: 'Antibiotic capsule', short: 'แคปซูล ฆ่าเชื้อ', art: ['cap', '#dc2626', '#fde047'], pic: '💊📆', clue: 'แคปซูล: กินให้ครบตามแพทย์สั่ง',
            back: 'แม้อาการดีขึ้น อย่าหยุดยาเอง ให้กินตามระยะที่แพทย์กำหนด ไม่แบ่งยาให้ผู้อื่น', src: NHS + 'amoxicillin/how-and-when-to-take-amoxicillin/', partner: 'predni' },
        { id: 'abx-dry', reviewed: REV2, ruled: true, th: 'ยาปฏิชีวนะผงแห้งผสมน้ำ', en: 'Antibiotic dry syrup', short: 'ผงยา ฆ่าเชื้อ', art: ['dry', '#f8fafc', '#dc2626'], pic: '💧📏', clue: 'ผงยาในขวด: ผสมน้ำตามฉลากก่อนใช้',
            back: 'ผสมน้ำตามฉลาก เขียนวันที่ผสมข้างขวด เขย่าก่อนตวง เก็บตามฉลาก (อะม็อกซีฯ แช่ตู้เย็นดีที่สุด ห้ามแช่แข็ง) กินจนครบ ทิ้งเมื่อครบวันหลังผสม เช่น อะม็อกซีฯ 14 วัน', src: MP + 'a685001.html', partner: 'metro' },
        { id: 'cpm', reviewed: REV, th: 'ยาแก้แพ้ชนิดง่วง', en: 'Sedating antihistamine', enShort: 'Drowsy antihistamine', short: 'แก้แพ้ ง่วง', art: ['tab', '#fde047', '#a16207'], pic: '😴🚗', clue: 'อาจทำให้ง่วงซึม',
            back: 'หลีกเลี่ยงการขับรถ ทำงานกับเครื่องจักร และเครื่องดื่มแอลกอฮอล์', src: NHS + 'chlorphenamine-including-piriton/about-chlorphenamine/', partner: 'nsaid' },
        { id: 'nsaid', reviewed: REV, th: 'ยาแก้ปวดกลุ่ม NSAIDs', en: 'NSAID tablet', short: 'NSAIDs', art: ['oblong', '#f472b6', '#9d174d'], pic: '🍚⏱️', clue: 'ยาเม็ดแก้ปวดอักเสบ: พร้อมอาหาร',
            back: 'กินพร้อมหรือหลังอาหาร หากถ่ายดำคล้ายยางมะตอยหรืออาเจียนเป็นเลือด ให้หยุดยาไปโรงพยาบาลทันที', src: NHS + 'ibuprofen-for-adults/', partner: 'cpm' },
        { id: 'ster-cream', reviewed: REV2, th: 'ครีมสเตียรอยด์', en: 'Steroid cream', short: 'ครีม สเตียรอยด์', art: ['tube', '#a78bfa', '#ede9fe'], pic: '🖐️🪶', clue: 'ครีมลดอักเสบ: ทาบาง ๆ ตามสั่ง',
            back: 'ทาบาง ๆ เฉพาะบริเวณที่เป็น ไม่ใช้นานเกิน 7 วัน และไม่ทาใบหน้าหรืออวัยวะเพศ เว้นแต่แพทย์หรือเภสัชกรสั่ง', src: NHS + 'hydrocortisone-for-skin/how-and-when-to-use-hydrocortisone-for-skin', partner: 'eye-oint' },
        { id: 'fung-cream', reviewed: REV, th: 'ครีมรักษาเชื้อรา', en: 'Antifungal cream', short: 'ครีม เชื้อรา', art: ['tube', '#34d399', '#d1fae5'], pic: '🖐️📅', clue: 'ครีมต้านเชื้อรา: ทาให้ครบตามสั่ง',
            back: 'ทาตามระยะที่ฉลากหรือเภสัชกรแนะนำ แม้ผื่นดีขึ้นแล้ว ไม่ควรหยุดยาเอง', src: NHS + 'clotrimazole/how-and-when-to-use-clotrimazole-cream-spray-and-solution', partner: 'vag-tab' },
        { id: 'lozenge', reviewed: REV2, th: 'ยาอมแก้เจ็บคอ', en: 'Throat lozenge', short: 'ยาอม เจ็บคอ', art: ['loz', '#f87171', '#fee2e2'], pic: '👄⏳', clue: 'ยาอมแก้เจ็บคอ: อมให้ละลายช้า ๆ ในปาก',
            back: 'อมให้ละลายช้า ๆ ทีละเม็ด ไม่เกินจำนวนต่อวันบนฉลาก ถ้า 3–4 วันไม่ดีขึ้นหรือแย่ลง ให้พบแพทย์หรือเภสัชกร', src: EMC + '5638/smpc', partner: 'ntg' },
        { id: 'ntg', reviewed: REV2, th: 'ยาอมใต้ลิ้นแก้เจ็บหน้าอก', en: 'Sublingual nitroglycerin', enShort: 'Sublingual GTN', short: 'อมใต้ลิ้น', art: ['jar', '#b45309', '#fef3c7'], pic: '👅🫙', clue: 'อมใต้ลิ้น เก็บในขวดเดิมปิดแน่น',
            back: 'นั่งพักก่อนวางใต้ลิ้น ห้ามเคี้ยวหรือกลืน หากผ่าน 5 นาทีหลังเม็ดแรกแล้วยังไม่ดีขึ้น หรืออาการแย่ลง ให้โทร 1669 ทันที', src: MP + 'a601086.html', partner: 'lozenge' },
        { id: 'insulin', reviewed: REV, ruled: true, th: 'ปากกาอินซูลิน', en: 'Insulin pen', short: 'อินซูลิน', art: ['pen', '#0ea5e9', '#e0f2fe'], pic: '❄️🌡️', clue: 'ปากกาที่ยังไม่เปิด: เก็บตู้เย็น ห้ามแช่แข็ง',
            back: 'หลังเริ่มใช้ให้เก็บตามอุณหภูมิและอายุที่ฉลากระบุ เลี่ยงแดดและความร้อน เปลี่ยนเข็มทุกครั้ง', src: MP + 'a682611.html', partner: 'supp' },
        { id: 'effer', reviewed: REV2, th: 'ยาเม็ดฟู่', en: 'Effervescent tablet', short: 'ยาเม็ดฟู่', art: ['fizz', '#38bdf8', '#f0f9ff'], pic: '🥤🫧', clue: 'ยาเม็ดฟู่: ละลายน้ำให้หมดก่อนดื่ม',
            back: 'ละลายในน้ำเต็มแก้ว รอให้เม็ดยาละลายหมดก่อนดื่ม', src: EMC + '10240/smpc', partner: 'ors' },
        { id: 'varen', th: 'ยาเลิกบุหรี่ วาเรนิคลีน', en: 'Varenicline', short: 'วาเรนิคลีน', art: ['tab', '#f8fafc', '#2563eb'], pic: '🚭📈', clue: 'เลิกบุหรี่: เพิ่มขนาดวันที่ 4 และ 8',
            back: 'วันที่ 1–3 กิน 0.5 มก. วันละครั้ง วันที่ 4–7 กิน 0.5 มก. วันละ 2 ครั้ง ตั้งแต่วันที่ 8 กิน 1 มก. วันละ 2 ครั้ง ให้ครบ 12 สัปดาห์', src: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f0ff4f27-5185-4881-a749-c6b7a0ca5696', partner: 'nic-gum', special: true },
        { id: 'nic-gum', th: 'หมากฝรั่งนิโคติน', en: 'Nicotine gum', short: 'หมากฝรั่งนิโคติน', art: ['loz', '#e2e8f0', '#475569'], pic: '🦷🚭', clue: 'มวนแรก ≤30 นาทีหลังตื่น: เคี้ยว 4 มก. แล้วพัก',
            back: 'สูบมวนแรกภายใน 30 นาทีหลังตื่นใช้ 4 มก. ถ้าเกิน 30 นาทีใช้ 2 มก. เคี้ยวช้า ๆ จนรู้สึกซ่า แล้วพักไว้ที่กระพุ้งแก้ม ไม่เกิน 15 ชิ้น/วัน (ฉลากสหราชอาณาจักร)', src: 'https://www.medicines.org.uk/emc/product/1323/smpc', partner: 'varen', special: true, capCheck: '15 ชิ้น/วัน = ฉลากสหราชอาณาจักร (สหรัฐฯ 24) · รอเทียบฉลากไทย' },
        { id: 'lopera', th: 'ยาแก้ท้องเสีย โลเพอราไมด์', en: 'Loperamide', short: 'โลเพอราไมด์', art: ['cap', '#16a34a', '#bbf7d0'], pic: '🚽💧', clue: 'ถ่ายเหลวครั้งแรก 2 เม็ด ครั้งต่อไป 1 เม็ด',
            back: 'ผู้ใหญ่ เม็ด 2 มก.: กิน 2 เม็ดหลังถ่ายเหลวครั้งแรก แล้ว 1 เม็ดหลังถ่ายเหลวแต่ละครั้ง ซื้อใช้เองไม่เกิน 4 เม็ด (8 มก.)/วัน (เอกสารกำกับยา อย. ไทย) ไม่ดีขึ้นใน 48 ชม. มีไข้ หรือถ่ายเป็นเลือด ให้พบแพทย์', src: 'https://ndi.fda.moph.go.th/uploads/drug_doc/loperamide_SPC_final.pdf', partner: 'triptan', special: true, capCheck: '8 มก./วัน (ซื้อใช้เอง) = เลขที่ต่ำกว่า · รอเทียบฉลากผลิตภัณฑ์ไทย' },
        { id: 'triptan', th: 'ยาแก้ไมเกรน ซูมาทริปแทน', en: 'Sumatriptan tablet', short: 'ซูมาทริปแทน', art: ['oblong', '#fda4af', '#be123c'], pic: '🤕⏱️', clue: 'ไมเกรนทุเลาแล้วกลับมา: เว้น ≥2 ชม.',
            back: 'กินเมื่อเริ่มปวดไมเกรน ถ้าดีขึ้นแล้วปวดกลับมา กินซ้ำได้เมื่อผ่านไปอย่างน้อย 2 ชม. จากครั้งแรก ไม่เกิน 200 มก./24 ชม. (ฉลากสหรัฐฯ) ห้ามใช้เพื่อป้องกันไมเกรน', src: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e90b0eea-c424-4f00-98da-6ed6e80de1f6', partner: 'lopera', special: true, capCheck: '200 มก./24 ชม. = ฉลากสหรัฐฯ (สหราชอาณาจักร 300) · รอเทียบฉลากไทย' },
        { id: 'alendro', th: 'ยากระดูกพรุน อะเลนโดรเนต', en: 'Alendronate (weekly)', short: 'อะเลนโดรเนต', art: ['tab', '#ffffff', '#64748b'], pic: '🦴🪑', clue: 'ยากระดูก 70 มก.: นั่งตัวตรง 30 นาที',
            back: 'กิน 70 มก. สัปดาห์ละครั้งวันเดิม หลังตื่นตอนท้องว่างกับน้ำเปล่าเต็มแก้ว เว้นอาหาร เครื่องดื่มอื่น และยาอื่นอย่างน้อย 30 นาที นั่งหรือยืนตัวตรงอย่างน้อย 30 นาที', src: 'https://www.nhs.uk/medicines/alendronic-acid/how-and-when-to-take-alendronic-acid/', partner: 'mtx', special: true },
        { id: 'mtx', th: 'ยาเมโธเทรกเซต (ข้ออักเสบ)', en: 'Methotrexate (weekly)', short: 'เมโธเทรกเซต', art: ['tab', '#fde047', '#ca8a04'], pic: '📅⚠️', clue: 'ยาข้ออักเสบ: 1 ครั้ง/สัปดาห์ วันเดิม',
            back: 'กินขนาดที่แพทย์สั่งสัปดาห์ละ 1 ครั้งในวันเดิม ห้ามกินทุกวัน ถ้าเผลอกินเกินที่สั่ง ให้รีบไปพบแพทย์ทันทีแม้ยังไม่มีอาการ', src: 'https://www.nhs.uk/medicines/methotrexate/', partner: 'alendro', special: true },
        { id: 'ec-pill', th: 'ยาคุมกำเนิดฉุกเฉิน', en: 'Emergency contraception', enShort: 'Morning-after pill', short: 'ยาคุมฉุกเฉิน', art: ['tab', '#f5d0fe', '#a21caf'], pic: '⏱️🛡️', clue: 'ยาคุมหลังมีเพศสัมพันธ์ 72/120 ชม.',
            back: 'กินเร็วที่สุดหลังมีเพศสัมพันธ์โดยไม่ได้ป้องกัน levonorgestrel 1.5 มก. ภายใน 72 ชม. (ฉลากไทย) หรือ ulipristal 30 มก. ภายใน 120 ชม. (ฉลากสหรัฐฯ) เกิน 72 ชม. ให้ปรึกษาเภสัชกรทันที', src: 'https://ndi.fda.moph.go.th/uploads/drug_detail_corporation/doc/word/1297/4f9f9f5dc5f3a813a98d471d5a3513c7-a1.pdf', partner: 'colch', special: true },
        { id: 'predni', th: 'ยาเพรดนิโซโลน (ลดขนาด)', en: 'Prednisolone taper', short: 'เพรดนิโซโลน', art: ['tab', '#fed7aa', '#c2410c'], pic: '📉📋', clue: 'สเตียรอยด์กิน >3 สัปดาห์: ลดตามแผน',
            back: 'ถ้ากินต่อเนื่องเกิน 3 สัปดาห์ อย่าหยุดหรือปรับขนาดเอง กินตามตารางลดขนาดที่แพทย์ให้ ถ้าตารางไม่ชัด ให้นำยาและฉลากไปให้เภสัชกรช่วยทวน', src: 'https://www.nhs.uk/medicines/prednisolone-tablets-and-liquid/', partner: 'abx-cap', special: true },
        { id: 'colch', th: 'ยาโคลชิซีน (เกาต์กำเริบ)', en: 'Colchicine (gout flare)', short: 'โคลชิซีน', art: ['tab', '#e9d5ff', '#7c3aed'], pic: '🦶⏱️', clue: 'เกาต์กำเริบ: 1.2 มก. + 0.6 มก. อีก 1 ชม.',
            back: 'เม็ด 0.6 มก. (ฉลาก COLCRYS สหรัฐฯ): เริ่มมีอาการกิน 1.2 มก. อีก 1 ชม. กิน 0.6 มก. รวมไม่เกิน 1.8 มก. ต่อชุด มีโรคไต โรคตับ หรือใช้ยาอื่น ให้ถามแพทย์หรือเภสัชกรก่อน', src: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=a80036fe-3016-4541-aa42-6c06cf37ae55', partner: 'ec-pill', special: true },
        // V101.594 K82 (owner 2026-12-23 via PO "B เพิ่ม 4 ใบ" = the NHS topics that clash with no card; alendronic acid is card 29 already, so
        // the owner picked "เพิ่ม 3 ใบพอ"): 3 more ★ cards, Hard only; the owner passed them the same day (`reviewed` REV3). Every line from the NHS page in src,
        // opened 2026-12-23. 34 levo ↔ 35 simva = "the same time each day" pair; 36 metro ↔ 16 abx-dry = the antibiotic pair, so Hard deals all 36.
        { id: 'levo', reviewed: REV3, th: 'ยาไทรอยด์ เลโวไทรอกซีน', en: 'Levothyroxine', short: 'เลโวไทรอกซีน', art: ['tab', '#ffffff', '#7c3aed'], pic: '🌅☕', clue: 'ยาไทรอยด์: ท้องว่าง 30–60 นาทีก่อนมื้อแรก',
            back: 'มักกินวันละครั้ง ตอนท้องว่าง 30–60 นาทีก่อนอาหารมื้อแรกของวัน ก่อนชา กาแฟ หรือเครื่องดื่มที่มีคาเฟอีน และก่อนยาอื่น กินเวลาเดิมทุกวัน กลืนทั้งเม็ดกับน้ำ 1 แก้ว', src: NHS + 'levothyroxine/', partner: 'simva', special: true },
        { id: 'simva', reviewed: REV3, th: 'ยาลดไขมัน ซิมวาสแตติน', en: 'Simvastatin', short: 'ซิมวาสแตติน', art: ['oblong', '#fecaca', '#b91c1c'], pic: '🌙🍊', clue: 'ยาลดไขมัน: มักกินตอนเย็น งดน้ำเกรปฟรุต',
            back: 'กินเวลาเดิมทุกวัน มักเป็นตอนเย็น พร้อมหรือไม่พร้อมอาหารก็ได้ กลืนทั้งเม็ดกับน้ำ ไม่ดื่มน้ำเกรปฟรุตระหว่างใช้ยา คำแนะนำเรื่องตอนเย็นเป็นของซิมวาสแตติน ยาลดไขมันตัวอื่นให้ดูฉลากของตัวเอง', src: NHS + 'simvastatin/how-and-when-to-take-simvastatin/', partner: 'levo', special: true },
        { id: 'metro', reviewed: REV3, th: 'ยาปฏิชีวนะ เมโทรนิดาโซล', en: 'Metronidazole', short: 'เมโทรนิดาโซล', art: ['tab', '#f8fafc', '#0f766e'], pic: '🚫🍺', clue: 'ยาปฏิชีวนะ: งดแอลกอฮอล์ ถึง 2 วันหลังหยุดยา',
            back: 'ชนิดเม็ด ยาน้ำ และยาเหน็บ: ห้ามดื่มแอลกอฮอล์ระหว่างใช้ยาและต่ออีก 2 วันหลังใช้ยาครบ อาจทำให้คลื่นไส้ อาเจียน ปวดท้อง ร้อนวูบวาบ ใจสั่น ปวดศีรษะ ครีมหรือเจลทาผิวเกิดได้น้อยกว่า ใช้ยาให้ครบแม้รู้สึกดีขึ้น', src: NHS + 'metronidazole/common-questions-about-metronidazole/', partner: 'abx-dry', special: true }
    ];
    // V101.594 S19 (owner 2026-12-23 "สุ่มให้มีโจทย์วิธีใช้ยาภาษาอังกฤษบ้าง"): an English draft of each basic card's label line (`clue`), a
    // close translation made by Claude, NOT checked by a pharmacist (EN_CHECKED false → an English round carries "ยังไม่ผ่านการตรวจ").
    // It sits apart from the card objects, so the 24 pharmacist-read Thai texts are untouched; the ★ cards have none yet.
    var EN_DRAFT = {
        'para-tab': '500 mg tablet to swallow: adults, no more than 8 tablets a day',
        'para-syr': 'Children\'s fever syrup: dose by body weight',
        'ors': 'Mix with the amount of clean water stated on the sachet',
        'cala': 'Anti-itch lotion: shake before applying',
        'antacid': 'Antacid liquid: leave a gap between this and other medicines',
        'eye-drop': 'Put the stated number of drops into the eye',
        'eye-oint': 'Apply inside the lower eyelid',
        'ear-drop': 'For ear use only. Do not use in the eyes',
        'nasal-dec': 'Decongestant nasal spray: do not use for more than 3 days in a row',
        'nasal-ster': 'Anti-inflammatory nasal spray: use every day as directed',
        'inh-ster': 'Rinse your mouth after use',
        'inh-rel': 'Inhale when needed to relieve wheezing or breathlessness',
        'supp': 'Rectal suppository: do not swallow',
        'vag-tab': 'Insert into the vagina at bedtime',
        'abx-cap': 'Capsule: finish the full course as prescribed',
        'abx-dry': 'Powder in the bottle: mix with water as directed on the label before use',
        'cpm': 'May cause drowsiness',
        'nsaid': 'Anti-inflammatory painkiller tablet: take with food',
        'ster-cream': 'Anti-inflammatory cream: apply thinly as directed',
        'fung-cream': 'Antifungal cream: use for the full course as directed',
        'lozenge': 'Sore-throat lozenge: let it dissolve slowly in the mouth',
        'ntg': 'Place under the tongue to dissolve; keep in the original bottle, tightly closed',
        'insulin': 'Unopened pen: keep in the fridge, do not freeze',
        'effer': 'Effervescent tablet: dissolve fully in water before drinking'
    };
    Object.freeze(REV); Object.freeze(REV2); Object.freeze(REV3);
    var by = {}; list.forEach(function (c) { by[c.id] = c; if (!c.pending) c.checked = c.ruled ? ['grok', 'gpt', 'claude'] : ['grok', 'gpt']; if (EN_DRAFT[c.id]) c.clueEn = EN_DRAFT[c.id]; });
    /** the cards dealt at level lv: never a pending card; the special cards on 🥄🥄🥄 Hard only; Hard deals whole look-alike pairs, so a
        card whose partner points elsewhere would sit Hard out (none since V101.594: abx-dry ↔ metro) (S2) */
    function mutual(c) { var p = by[c.partner]; return !!p && !p.pending && p.partner === c.id; }
    function deck(lv) { return list.filter(function (c) { return !c.pending && (lv === 3 ? mutual(c) : !c.special); }); }
    return { EN_CHECKED: false, EN_NOTE: 'คำแปลอังกฤษยังไม่ผ่านการตรวจ', SNAP_CHECKED: false, DATA_VER: 'v8-2026-12-23', NOTE: 'ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ', NOTE_EN: 'Sample data, not yet checked',
        PHARM: 'ยังไม่ผ่านการตรวจโดยเภสัชกร', list: list, deck: deck, get: function (id) { return by[id] || null; },
        /** V101.593 true when every card a level deals has been read by a pharmacist (Easy / Medium: the 24 basic cards) */
        reviewedDeck: function (lv) { var d = deck(lv); return d.length > 0 && d.every(function (c) { return !!c.reviewed; }); } };
});
