/* V101.534 💊 Label Snap — the 24 cards as data (docs/features/label-snap.md S2 S5 S14, the card table; sources and the check in
   docs/features/label-snap-facts.md). Wording: GPT drafted 16 rows, HP-Claude-Seek checked them against the sources 2026-12-12
   (14 pass, 1 and 12 put back a line the sources need). Each card: id · th / en name · short (the card face) · art [shape, colour, colour 2]
   · pic (the label pictograms, 1–2) · clue (the label line, Thai) · back ("Tell the patient", Thai) · src (the source the check used) ·
   partner (the look-alike card for 🥄🥄🥄 Hard; mutual). SNAP_CHECKED stays false until the owner signs off the fact check (S14):
   the lobby shows the orange banner and every card back ends with "ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ". window.SnapCards. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.SnapCards = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var NHS = 'https://www.nhs.uk/medicines/', MP = 'https://medlineplus.gov/druginfo/meds/', EMC = 'https://www.medicines.org.uk/emc/product/';
    var list = [
        { id: 'para-tab', th: 'ยาเม็ดพาราเซตามอล 500 มก.', en: 'Paracetamol tablet', short: 'พาราฯ เม็ด', art: ['tab', '#f8fafc', '#60a5fa'], pic: '💊🚫', clue: 'เม็ด 500 มก. ไม่เกิน 8 เม็ด/วัน',
            back: 'กินเมื่อปวดหรือมีไข้ ห่างกันอย่างน้อย 4 ชม. ไม่กินซ้ำกับยาอื่นที่มีพาราฯ ไม่ควรใช้ติดต่อกันเกิน 5 วันโดยไม่ปรึกษาเภสัชกร', src: NHS + 'paracetamol-for-adults/', partner: 'para-syr' },
        { id: 'para-syr', th: 'ยาน้ำพาราเซตามอลเด็ก', en: 'Paracetamol syrup (child)', short: 'พาราฯ น้ำเด็ก', art: ['bottle', '#fb923c', '#fff7ed'], pic: '🥄⚖️', clue: 'ยาน้ำลดไข้เด็ก: ขนาดตามน้ำหนัก',
            back: 'ให้ยาตามขนาดที่เภสัชกรแนะนำ ใช้ช้อนตวงหรือหลอดตวงยา ไม่ใช้ช้อนกินข้าว', src: NHS + 'paracetamol-for-children/', partner: 'para-tab' },
        { id: 'ors', th: 'ผงเกลือแร่ ORS', en: 'Oral rehydration salts', short: 'ผงเกลือแร่', art: ['sachet', '#38bdf8', '#e0f2fe'], pic: '🥛🥄', clue: 'ผสมน้ำสะอาดตามปริมาณที่ระบุบนซอง',
            back: 'จิบบ่อย ๆ ทีละน้อย ผสมแล้วใช้ให้หมดภายใน 24 ชั่วโมง', src: 'https://pharmacy.mahidol.ac.th/knowledge/files/0529.pdf', partner: 'effer' },
        { id: 'cala', th: 'คาลาไมน์โลชั่น', en: 'Calamine lotion', short: 'คาลาไมน์', art: ['bottle', '#f9a8d4', '#fdf2f8'], pic: '🖐️🔄', clue: 'โลชั่นแก้คัน: เขย่าก่อนทา',
            back: 'ใช้ภายนอก ทาบาง ๆ เลี่ยงบริเวณรอบดวงตา ห้ามรับประทาน', src: EMC + '1580/smpc', partner: 'antacid' },
        { id: 'antacid', th: 'ยาน้ำลดกรด', en: 'Antacid suspension', short: 'ยาลดกรด', art: ['bottle', '#e2e8f0', '#94a3b8'], pic: '🔄🥄', clue: 'ยาน้ำลดกรด: เว้นห่างจากยาอื่น',
            back: 'เขย่าขวดก่อนริน เว้นห่างจากยาอื่น 2–4 ชม. หรือตามเภสัชกรแนะนำ', src: NHS + 'antacids/', partner: 'cala' },
        { id: 'eye-drop', th: 'ยาหยอดตา', en: 'Eye drops', short: 'ยาหยอดตา', art: ['dropper', '#60a5fa', '#dbeafe'], pic: '👁️💧', clue: 'หยอดตาตามจำนวนหยดที่ระบุ',
            back: 'อย่าให้ปลายขวดแตะตา จดวันเปิดขวด ตรวจอายุยาหลังเปิดตามฉลาก', src: 'https://www.moorfields.nhs.uk/for-patients/information-hub/how-to-use-your-eye-drops', partner: 'ear-drop' },
        { id: 'eye-oint', th: 'ยาป้ายตา', en: 'Eye ointment', short: 'ยาป้ายตา', art: ['tube', '#60a5fa', '#eff6ff'], pic: '👁️〰️', clue: 'ป้ายยาด้านในเปลือกตาล่าง',
            back: 'ป้ายตามเวลาที่กำหนด ตาอาจมัวชั่วคราว รอให้มองเห็นชัดก่อนขับรถ', src: MP + 'a613018.html', partner: 'ster-cream' },
        { id: 'ear-drop', th: 'ยาหยอดหู', en: 'Ear drops', short: 'ยาหยอดหู', art: ['dropper', '#f59e0b', '#fef3c7'], pic: '👂💧', clue: 'หยอดหู',
            back: 'อุ่นขวดในมือก่อนหยอด เอียงศีรษะค้างไว้สักครู่', src: MP + 'a601169.html', partner: 'eye-drop' },
        { id: 'nasal-dec', th: 'ยาพ่นจมูกลดอาการคัดจมูก', en: 'Decongestant nasal spray', short: 'พ่นจมูก ลดคัด', art: ['spray', '#22d3ee', '#ecfeff'], pic: '👃💨', clue: 'ไม่ควรใช้ติดต่อกันเกิน 3 วัน',
            back: 'ใช้นานเกินไปอาจทำให้คัดจมูกกลับมาหนักกว่าเดิม', src: MP + 'a608026.html', partner: 'nasal-ster' },
        { id: 'nasal-ster', th: 'ยาพ่นจมูกสเตียรอยด์', en: 'Steroid nasal spray', short: 'พ่นจมูก สเตียรอยด์', art: ['spray', '#a78bfa', '#f5f3ff'], pic: '👃📅', clue: 'พ่นจมูกลดอักเสบทุกวันตามสั่ง',
            back: 'ใช้สม่ำเสมอตามที่แนะนำ ยาอาจใช้เวลาหลายวันจึงออกฤทธิ์เต็มที่', src: NHS + 'fluticasone-nasal-spray-and-drops/', partner: 'nasal-dec' },
        { id: 'inh-ster', th: 'ยาสูดพ่นสเตียรอยด์', en: 'Steroid inhaler (preventer)', short: 'สูดพ่น ป้องกัน', art: ['inhaler', '#b45309', '#fde68a'], pic: '😮‍💨🚰', clue: 'บ้วนปากหลังใช้ยา',
            back: 'ใช้ทุกวันแม้ไม่มีอาการ บ้วนปากช่วยลดเชื้อราในปาก', src: NHS + 'beclometasone-inhalers/how-and-when-to-use-beclometasone-inhalers', partner: 'inh-rel' },
        { id: 'inh-rel', th: 'ยาสูดพ่นขยายหลอดลม', en: 'Reliever inhaler', short: 'สูดพ่น บรรเทา', art: ['inhaler', '#2563eb', '#bfdbfe'], pic: '😮‍💨⚡', clue: 'สูดพ่นบรรเทาหอบเมื่อมีอาการ',
            back: 'เขย่าก่อนพ่น พกติดตัว ถ้าใช้บ่อยขึ้นพบแพทย์ หอบรุนแรงหรือพ่นแล้วไม่ดีขึ้น โทร 1669', src: NHS + 'salbutamol-inhaler/how-and-when-to-use-salbutamol-inhalers/', partner: 'inh-ster' },
        { id: 'supp', th: 'ยาเหน็บทวาร', en: 'Rectal suppository', short: 'ยาเหน็บ', art: ['bullet', '#fef9c3', '#eab308'], pic: '🚫👄', clue: 'ยาเหน็บ ห้ามรับประทาน',
            back: 'ถ้ายานิ่ม แช่เย็นสักครู่ก่อนแกะ', src: MP + 'a601174.html', partner: 'insulin' },
        { id: 'vag-tab', th: 'ยาสอดช่องคลอด', en: 'Vaginal tablet', short: 'ยาสอด', art: ['oval', '#fbcfe8', '#db2777'], pic: '🌙↗️', clue: 'สอดช่องคลอดก่อนนอน',
            back: 'ใช้ให้ครบตามจำนวนวันที่สั่ง แม้อาการดีขึ้น', src: NHS + 'clotrimazole/', partner: 'fung-cream' },
        { id: 'abx-cap', th: 'ยาปฏิชีวนะชนิดแคปซูล', en: 'Antibiotic capsule', short: 'แคปซูล ฆ่าเชื้อ', art: ['cap', '#dc2626', '#fde047'], pic: '💊📆', clue: 'แคปซูล: กินให้ครบตามแพทย์สั่ง',
            back: 'แม้อาการดีขึ้น อย่าหยุดยาเอง ให้กินตามระยะที่แพทย์กำหนด ไม่แบ่งยาให้ผู้อื่น', src: NHS + 'amoxicillin/how-and-when-to-take-amoxicillin/', partner: 'abx-dry' },
        { id: 'abx-dry', th: 'ยาปฏิชีวนะผงแห้งผสมน้ำ', en: 'Antibiotic dry syrup', short: 'ผงยา ฆ่าเชื้อ', art: ['dry', '#f8fafc', '#dc2626'], pic: '💧📏', clue: 'ผงยาในขวด: เติมน้ำถึงขีด',
            back: 'ผสมน้ำตามฉลาก เขย่าก่อนตวงทุกครั้ง กินตามจำนวนวันที่สั่ง ทิ้งยาที่เหลือเมื่อหมดอายุหลังผสม', src: MP + 'a685001.html', partner: 'abx-cap' },
        { id: 'cpm', th: 'ยาแก้แพ้ชนิดง่วง', en: 'Sedating antihistamine', short: 'แก้แพ้ ง่วง', art: ['tab', '#fde047', '#a16207'], pic: '😴🚗', clue: 'อาจทำให้ง่วงซึม',
            back: 'หลีกเลี่ยงการขับรถ ทำงานกับเครื่องจักร และเครื่องดื่มแอลกอฮอล์', src: NHS + 'chlorphenamine-including-piriton/about-chlorphenamine/', partner: 'nsaid' },
        { id: 'nsaid', th: 'ยาแก้ปวดกลุ่ม NSAIDs', en: 'NSAID tablet', short: 'NSAIDs', art: ['oblong', '#f472b6', '#9d174d'], pic: '🍚⏱️', clue: 'ยาเม็ดแก้ปวดอักเสบ: พร้อมอาหาร',
            back: 'กินพร้อมหรือหลังอาหาร หากถ่ายดำคล้ายยางมะตอยหรืออาเจียนเป็นเลือด ให้หยุดยาไปโรงพยาบาลทันที', src: NHS + 'ibuprofen-for-adults/', partner: 'cpm' },
        { id: 'ster-cream', th: 'ครีมสเตียรอยด์', en: 'Steroid cream', short: 'ครีม สเตียรอยด์', art: ['tube', '#a78bfa', '#ede9fe'], pic: '🖐️🪶', clue: 'ครีมลดอักเสบ: ทาบาง ๆ ตามสั่ง',
            back: 'ไม่ทานานหรือทากว้างเกินที่แนะนำ โดยเฉพาะบริเวณใบหน้า', src: NHS + 'hydrocortisone-for-skin/how-and-when-to-use-hydrocortisone-for-skin', partner: 'eye-oint' },
        { id: 'fung-cream', th: 'ครีมรักษาเชื้อรา', en: 'Antifungal cream', short: 'ครีม เชื้อรา', art: ['tube', '#34d399', '#d1fae5'], pic: '🖐️📅', clue: 'ครีมต้านเชื้อรา: ทาให้ครบตามสั่ง',
            back: 'ทาตามระยะที่ฉลากหรือเภสัชกรแนะนำ แม้ผื่นดีขึ้นแล้ว ไม่ควรหยุดยาเอง', src: NHS + 'clotrimazole/how-and-when-to-use-clotrimazole-cream-spray-and-solution', partner: 'vag-tab' },
        { id: 'lozenge', th: 'ยาอมแก้เจ็บคอ', en: 'Throat lozenge', short: 'ยาอม เจ็บคอ', art: ['loz', '#f87171', '#fee2e2'], pic: '👄⏳', clue: 'ยาอมแก้เจ็บคอ: อมช้า ๆ ไม่เคี้ยว',
            back: 'อมให้ละลายในปาก หากปากหรือคอชา ให้รอจนหายชาก่อนเคี้ยวอาหาร', src: EMC + '5638/smpc', partner: 'ntg' },
        { id: 'ntg', th: 'ยาอมใต้ลิ้นแก้เจ็บหน้าอก', en: 'Sublingual nitroglycerin', short: 'อมใต้ลิ้น', art: ['jar', '#b45309', '#fef3c7'], pic: '👅🫙', clue: 'อมใต้ลิ้น เก็บในขวดเดิมปิดแน่น',
            back: 'นั่งพักก่อนอม หากผ่าน 5 นาทีหลังเม็ดแรกแล้วยังไม่ดีขึ้น หรืออาการแย่ลง ให้โทร 1669 ทันที', src: MP + 'a601086.html', partner: 'lozenge' },
        { id: 'insulin', th: 'ปากกาอินซูลิน', en: 'Insulin pen', short: 'อินซูลิน', art: ['pen', '#0ea5e9', '#e0f2fe'], pic: '❄️🌡️', clue: 'ปากกาฉีด: ก่อนใช้แช่เย็น ไม่แช่แข็ง',
            back: 'หลังเริ่มใช้ให้เก็บตามอุณหภูมิและอายุที่ฉลากระบุ เลี่ยงแดดและความร้อน เปลี่ยนเข็มทุกครั้ง', src: MP + 'a682611.html', partner: 'supp' },
        { id: 'effer', th: 'ยาเม็ดฟู่', en: 'Effervescent tablet', short: 'ยาเม็ดฟู่', art: ['fizz', '#38bdf8', '#f0f9ff'], pic: '🥤🫧', clue: 'ละลายน้ำก่อนดื่ม ห้ามกลืนทั้งเม็ด',
            back: 'รอให้เม็ดยาละลายหมดก่อนดื่ม', src: EMC + '10240/smpc', partner: 'ors' }
    ];
    var by = {}; list.forEach(function (c) { by[c.id] = c; });
    return { SNAP_CHECKED: false, DATA_VER: 'v4-2026-12-12', NOTE: 'ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ', NOTE_EN: 'Sample data, not yet checked', list: list, get: function (id) { return by[id] || null; } };
});
