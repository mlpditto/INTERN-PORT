// V101.590 (owner pick Q1-A, mockup intern-port-mockups/nsaid-history-helper-ux-v2.html): 🩺 NSAID history-taking helper in the intern Drug Codex.
//  A 5-step popup (indication + duration → contraindications → comorbidities → co-medicines + the NSAIDs taken / asked for → traffic-light triage),
//  a live triage bar under every step, 4 result blocks (avoid · caution · safer options · refer), red flags, and a copyable SOAP note.
//  EN / TH / KR. Nothing is saved or sent: no patient name or ID, no Firestore, no storage. A teaching / screening aid, not a diagnosis.
//  Sources checked for this PR (see docs/features/nsaid-history.md): FDA DSC 15 Oct 2020 (pregnancy 20 / 30 wk), FDA 2006 (ibuprofen + low-dose
//  aspirin spacing), KDIGO 2012 CKD (eGFR < 30 avoid · < 60 no prolonged use · lithium · RAAS), ACG 2009 (Lanza, GI risk), WHO / CDC dengue,
//  EAACI 2013 (the ⚠️ NSAID allergy card in nsaid-check.js, opened from step 2). Every rule still needs a pharmacist's check before interns rely on it.
//  V101.591 (owner Q1-A follow-up): AI icons on the step-1 indication chips (assets/nsaid-history/*.webp, 128 px), the Christmas snow hides while
//  the helper is open (christmas.js), and the 5 practice cases left the helper for a 🎮 Games door: NsaidHistory.openPractice() runs the same
//  wizard on a separate practice state (live screening answers are never mixed with a case).
//  V101.592: a TH / EN / KR switch in the helper header (this window only, kept in memory for the visit, never stored), and
//  "⚪ not fully assessed" until every step is answered: an empty or half-done form no longer shows 🟢 low risk. A 🔴 / 🟡 finding still
//  shows at once (with "not all steps answered yet"). compute() and every clinical rule are unchanged; progress() only counts answered steps.
//  UMD: the QA loads the pure parts (compute, progress, soap) in Node.
(function (root, factory) {
    const m = factory();
    if (typeof module === 'object' && module.exports) module.exports = m; else root.NsaidHistory = m;
})(typeof self !== 'undefined' ? self : this, function () {
    const LANGS = ['th', 'en', 'kr'];
    // every text is [th, en, kr]
    const t3 = (a, lang) => a[Math.max(0, LANGS.indexOf(lang))] || a[1];

    // ---- options: [key, label, lay hint, tone] ----
    const IND = [
        ['muscle', ['ปวดกล้ามเนื้อ', 'Muscle pain', '근육통']],
        ['joint', ['ปวดข้อ / เกาต์', 'Joint pain / gout', '관절통 / 통풍']],
        ['dysmen', ['ปวดประจำเดือน', 'Period pain', '생리통']],
        ['headtooth', ['ปวดหัว / ปวดฟัน', 'Headache / toothache', '두통 / 치통']],
        ['fever', ['ไข้ / สงสัยไข้เลือดออก', 'Fever / suspected dengue', '발열 / 뎅기열 의심'], 'red']
    ];
    // step-1 icons (owner-supplied AI art, no text; 128 px WebP)
    const ICON = { muscle: 'muscle-pain', joint: 'joint-gout', dysmen: 'period-cramps', headtooth: 'headache-toothache', fever: 'fever-dengue' };
    // V101.596 sample (owner 2026-12-23 "ใช้ AI สร้างภาพ ช่วยลด text"): step 2 chips get a picture (Gemini, no text); the second line shows once the chip is picked
    // V101.596 K84 (owner 2026-12-23 via PO "A แก้ตามนี้ทั้งหมด"): the 3 pregnancy chips share ONE picture and show their weeks on it (WK, HTML text,
    // not in the picture); every second line is always shown; step 3 groups its 9 chips under 5 organ icons (ORGAN); step 4 has no pictures.
    const PIC = { contra: { allergy_cross: 'allergy-rash', asthma_polyp: 'asthma-polyp', asthma_only: 'asthma-only', preg_u20: 'pregnant', preg_20_29: 'pregnant', preg_30: 'pregnant', lactation: 'breastfeeding' } };
    const WK = { preg_u20: '<20', preg_20_29: '20–29', preg_30: '≥30' };
    const ORGAN = [
        ['gi', 'organ-gi', ['ทางเดินอาหาร', 'Stomach & gut', '위장관'], ['gi_ulcer']],
        ['kidney', 'organ-kidney', ['ไต', 'Kidney', '신장'], ['egfr_u30', 'egfr_30_59', 'dehyd']],
        ['cv', 'organ-heart', ['หัวใจและหลอดเลือด', 'Heart & blood vessels', '심혈관'], ['cv_major', 'chf', 'htn_unc']],
        ['liver', 'organ-liver', ['ตับ', 'Liver', '간'], ['cirrhosis']],
        ['age', 'organ-age', ['อายุ', 'Age', '나이'], ['age65']]
    ];
    const ICON_DIR = 'assets/nsaid-history/';
    const DUR = [
        ['lt3', ['< 3 วัน', '< 3 days', '3일 미만']],
        ['d3_7', ['3–7 วัน', '3–7 days', '3–7일']],
        ['gt7', ['> 7 วัน', '> 7 days', '7일 초과']],
        ['regular', ['ใช้ประจำ', 'Regular use', '상시 복용']]
    ];
    const CONTRA = [
        ['allergy_cross', ['เคยแพ้ NSAIDs', 'Past NSAID reaction', 'NSAID 과민반응 병력'], ['เคยผื่น / หอบ / บวม หลังใช้ NSAIDs หรือแอสไพริน', 'Rash, wheeze or swelling after an NSAID or aspirin', 'NSAID 또는 아스피린 사용 후 발진·천명·부종'], 'red'],
        ['asthma_polyp', ['หอบหืด + ริดสีดวงจมูก', 'Asthma + nasal polyps', '천식 + 비용종'], ['คัดจมูก มีติ่งเนื้อในจมูก และหอบ', 'Blocked nose, nasal polyps and asthma', '코막힘·비용종과 천식'], 'red'],
        ['asthma_only', ['หอบหืดอย่างเดียว', 'Asthma only', '천식만 있음'], ['ยังไม่เคยหอบจากยาแก้ปวด', 'Never wheezy after a painkiller', '진통제로 천명이 생긴 적 없음'], 'amber'],
        ['preg_u20', ['ตั้งครรภ์ < 20 wk', 'Pregnant < 20 wk', '임신 20주 미만'], ['อายุครรภ์ก่อน 20 สัปดาห์', 'Before 20 weeks of pregnancy', '임신 20주 전'], 'amber'],
        ['preg_20_29', ['ตั้งครรภ์ 20–29 wk', 'Pregnant 20–29 wk', '임신 20–29주'], ['เสี่ยงไตทารก / น้ำคร่ำน้อย', 'Fetal kidney / low amniotic fluid', '태아 신장·양수과소증 위험'], 'red'],
        ['preg_30', ['ตั้งครรภ์ ≥ 30 wk', 'Pregnant ≥ 30 wk', '임신 30주 이상'], ['ห้ามใช้ เสี่ยง ductus ปิดก่อนกำหนด', 'Contraindicated: early ductus closure', '금기: 동맥관 조기 폐쇄'], 'red'],
        ['lactation', ['ให้นมบุตร', 'Breastfeeding', '수유 중'], ['ยังใช้ ibuprofen ระยะสั้นได้', 'Short-term ibuprofen is still fine', '단기 이부프로펜은 가능'], 'green']
    ];
    const COMORBID = [
        ['gi_ulcer', ['เคยแผล / เลือดออก GI', 'Past GI ulcer / bleed', '위장관 궤양·출혈 병력'], ['เคยถ่ายดำ อาเจียนเป็นเลือด แผลกระเพาะ', 'Black stools, vomited blood, stomach ulcer', '흑색변·토혈·위궤양'], 'red'],
        ['age65', ['อายุ ≥ 65 ปี', 'Age ≥ 65', '65세 이상'], ['เสี่ยงแผล GI และไตมากขึ้น', 'Higher GI and kidney risk', '위장관·신장 위험 증가'], 'amber'],
        ['egfr_u30', ['CKD / eGFR < 30', 'CKD / eGFR < 30', 'CKD / eGFR < 30'], ['ไตเสื่อมรุนแรง', 'Severe kidney disease', '중증 신질환'], 'red'],
        ['egfr_30_59', ['CKD / eGFR 30–59', 'CKD / eGFR 30–59', 'CKD / eGFR 30–59'], ['หมอเคยบอกว่าไตเสื่อมปานกลาง', 'Told of moderate kidney disease', '중등도 신질환 진단'], 'amber'],
        ['dehyd', ['ขาดน้ำ / ท้องเสีย / อาเจียน', 'Dehydrated / diarrhoea / vomiting', '탈수·설사·구토'], ['ดื่มน้ำได้น้อย', 'Drinking little', '수분 섭취 부족'], 'red'],
        ['cv_major', ['เคย MI / Stroke / CABG', 'Past MI / stroke / CABG', 'MI·뇌졸중·CABG 병력'], ['กล้ามเนื้อหัวใจตาย อัมพฤกษ์ ผ่าตัดบายพาส', 'Heart attack, stroke, bypass surgery', '심근경색·뇌졸중·우회술'], 'red'],
        ['chf', ['หัวใจล้มเหลว (CHF)', 'Heart failure (CHF)', '심부전 (CHF)'], ['บวม เหนื่อยง่ายจากโรคหัวใจ', 'Swelling, breathless from the heart', '심장성 부종·호흡곤란'], 'red'],
        ['htn_unc', ['ความดันคุมไม่ได้', 'Uncontrolled BP', '조절 안 되는 고혈압'], ['ความดันสูงต่อเนื่อง', 'BP stays high', '혈압이 계속 높음'], 'red'],
        ['cirrhosis', ['ตับแข็ง / ท้องมาน', 'Cirrhosis / ascites', '간경변 / 복수'], ['เสี่ยงไตวายและเลือดออก', 'Kidney failure and bleeding risk', '신부전·출혈 위험'], 'red']
    ];
    const COMEDS = [
        ['warfarin', ['Warfarin / DOAC', 'Warfarin / DOAC', '와파린 / DOAC'], null, 'red'],
        ['antiplatelet', ['ต้านเกล็ดเลือด / Aspirin ขนาดต่ำ', 'Antiplatelet / low-dose aspirin', '항혈소판제 / 저용량 아스피린'], null, 'amber'],
        ['steroid_ssri', ['สเตียรอยด์กิน / SSRI', 'Oral steroid / SSRI', '경구 스테로이드 / SSRI'], null, 'amber'],
        ['acei', ['ACEi / ARB', 'ACEi / ARB', 'ACEi / ARB'], null, 'amber'],
        ['diuretic', ['ยาขับปัสสาวะ', 'Diuretic', '이뇨제'], null, 'amber'],
        ['mtx_li', ['Methotrexate / Lithium', 'Methotrexate / lithium', '메토트렉세이트 / 리튬'], null, 'red'],
        ['tdf_calc', ['TDF / Cyclosporine / Tacrolimus', 'TDF / ciclosporin / tacrolimus', 'TDF / 사이클로스포린 / 타크로리무스'], null, 'red']
    ];
    // `drug` = the NsaidCheck name (nsaid-check.js groups) so a Codex page can pre-tick its chip
    const NSAIDS = [
        ['ibuprofen', ['Ibuprofen', 'Ibuprofen', 'Ibuprofen'], 'Ibuprofen'],
        ['naproxen', ['Naproxen', 'Naproxen', 'Naproxen'], 'Naproxen'],
        ['diclofenac', ['Diclofenac', 'Diclofenac', 'Diclofenac'], 'Diclofenac'],
        ['mefenamic', ['Mefenamic', 'Mefenamic', 'Mefenamic'], 'Mefenamic acid'],
        ['meloxicam', ['Meloxicam', 'Meloxicam', 'Meloxicam'], 'Meloxicam'],
        ['piroxicam', ['Piroxicam', 'Piroxicam', 'Piroxicam'], 'Piroxicam'],
        ['etoricoxib', ['Etoricoxib', 'Etoricoxib', 'Etoricoxib'], 'Etoricoxib'],
        ['celecoxib', ['Celecoxib', 'Celecoxib', 'Celecoxib'], 'Celecoxib'],
        ['aspirin_pain', ['Aspirin (แก้ปวด)', 'Aspirin (for pain)', '아스피린 (진통용)'], 'Aspirin'],
        ['topical', ['เจล / แผ่นแปะ (ทา)', 'Gel / patch (topical)', '겔·패치 (외용)'], ''],
        ['mystery', ['ยาชุด / ไม่ทราบชื่อ', 'Unlabelled mix / unknown', '혼합약 / 이름 모름'], '']
    ];
    const EXCLUSIVE = { contra: [['preg_u20', 'preg_20_29', 'preg_30']], comorbid: [['egfr_u30', 'egfr_30_59']] };

    // ---- messages ----
    const M = {
        // avoid / stop
        av_mystery: ['หยุดยาชุด / ยาไม่ทราบชื่อทันที (เสี่ยง NSAIDs ซ้ำและสเตียรอยด์แฝง)', 'Stop the unlabelled mix / unknown drug now (risk of duplicate NSAIDs and hidden steroids)', '혼합약·이름 모를 약은 즉시 중단 (NSAID 중복·숨은 스테로이드 위험)'],
        av_dengue: ['ห้ามใช้ NSAIDs และ Aspirin เมื่อสงสัยไข้เลือดออก (เสี่ยงเลือดออก)', 'No NSAIDs or aspirin while dengue is suspected (bleeding risk)', '뎅기열 의심 시 NSAID·아스피린 금지 (출혈 위험)'],
        av_dup: ['หยุด NSAIDs ซ้ำซ้อน (รูปแบบกินไม่เกิน 1 ชนิด)', 'Stop duplicate NSAIDs (one oral NSAID at most)', 'NSAID 중복 중단 (경구 NSAID는 1종 이하)'],
        av_preg30: ['ห้ามใช้ NSAIDs เมื่ออายุครรภ์ ≥ 30 wk (เสี่ยง ductus arteriosus ของทารกปิดก่อนกำหนด)', 'No NSAIDs at ≥ 30 weeks (premature closure of the fetal ductus arteriosus)', '임신 30주 이상 NSAID 금기 (태아 동맥관 조기 폐쇄 위험)'],
        av_preg20: ['เลี่ยง NSAIDs ช่วงอายุครรภ์ 20–29 wk (ไตทารกทำงานผิดปกติ / น้ำคร่ำน้อย)', 'Avoid NSAIDs at 20–29 weeks (fetal kidney dysfunction / low amniotic fluid)', '임신 20–29주 NSAID 피하기 (태아 신기능 이상·양수과소증)'],
        av_allergy: ['เลี่ยง NSAID ที่เคยแพ้ และกลุ่มที่อาจแพ้ข้ามได้ จนกว่าจะจำแนกชนิดการแพ้', 'Avoid the NSAID that caused the reaction, and possible cross-reacting NSAIDs, until the reaction type is classified', '반응을 일으킨 NSAID와 교차반응 가능 NSAID는 반응 유형 분류 전까지 피하기'],
        av_renal: ['ห้ามใช้ NSAIDs รูปแบบกิน (ไตเสื่อมรุนแรง / ขาดน้ำ / ตับแข็ง)', 'No oral NSAIDs (severe CKD / dehydration / cirrhosis)', '경구 NSAID 금지 (중증 CKD·탈수·간경변)'],
        av_triple: ['พบ Triple Whammy (ACEi/ARB + ยาขับปัสสาวะ + NSAID) เสี่ยงไตวายเฉียบพลัน', 'Triple whammy (ACEi/ARB + diuretic + NSAID): acute kidney injury risk', '트리플 위미 (ACEi/ARB + 이뇨제 + NSAID): 급성 신손상 위험'],
        av_cv: ['เลี่ยง NSAIDs ชนิดกินทุกตัว เมื่อมี MI / Stroke / CABG / หัวใจล้มเหลว / ความดันคุมไม่ได้', 'Avoid all systemic NSAIDs with MI / stroke / CABG / heart failure / uncontrolled BP', 'MI·뇌졸중·CABG·심부전·조절 안 되는 고혈압: 전신 NSAID 모두 피하기'],
        av_gi: ['เสี่ยงเลือดออก GI สูง (เคยแผล / เลือดออก GI · Warfarin / DOAC · อายุ ≥ 65 + สเตียรอยด์ / SSRI) เลี่ยงยากิน', 'High GI-bleed risk (past ulcer / bleed · warfarin / DOAC · age ≥ 65 + steroid / SSRI): avoid oral NSAIDs', '위장관 출혈 고위험 (궤양·출혈 병력 · 와파린/DOAC · 65세 이상 + 스테로이드/SSRI): 경구 NSAID 피하기'],
        av_tox: ['เลี่ยง NSAIDs ร่วม Methotrexate / Lithium / TDF / Cyclosporine / Tacrolimus (พิษต่อไต หรือระดับยาสูงขึ้น)', 'Avoid NSAIDs with methotrexate / lithium / TDF / ciclosporin / tacrolimus (kidney toxicity or raised drug levels)', '메토트렉세이트·리튬·TDF·사이클로스포린·타크로리무스와 NSAID 병용 피하기 (신독성·약물 농도 상승)'],
        // caution
        wa_preg_u20: ['ตั้งครรภ์ < 20 wk: เลี่ยงถ้าไม่จำเป็น และปรึกษาแพทย์ก่อน', 'Pregnant < 20 weeks: avoid unless needed, ask the doctor first', '임신 20주 미만: 꼭 필요할 때만, 먼저 의사와 상담'],
        wa_preg_asa: ['คำเตือนเรื่องครรภ์ไม่รวม Aspirin ขนาดต่ำ (81 มก.) ที่แพทย์สั่งสำหรับภาวะในครรภ์ (FDA 2020)', 'The pregnancy warning does not cover low-dose aspirin (81 mg) prescribed for a pregnancy condition (FDA 2020)', '임신 경고는 임신 관련 질환으로 처방된 저용량 아스피린(81 mg)에는 해당하지 않음 (FDA 2020)'],
        wa_eaaci: ['แตะ "⚠️ แพ้ NSAIDs?" เพื่อจำแนกแพ้ข้ามกลุ่ม vs แพ้เฉพาะตัว (EAACI 2013)', 'Tap "⚠️ NSAID allergy?" to tell cross-reactive from single-drug allergy (EAACI 2013)', '"⚠️ NSAID 알레르기?"를 눌러 교차반응형과 단일약물형 구분 (EAACI 2013)'],
        wa_asthma: ['หอบหืดอย่างเดียว: ถามประวัติหอบหลังยาแก้ปวด และเฝ้าระวังอาการหอบ', 'Asthma alone: ask about wheeze after painkillers and watch for bronchospasm', '천식만 있음: 진통제 후 천명 병력 확인, 기관지 경련 주의'],
        wa_egfr: ['eGFR 30–59: เลี่ยงยากินระยะยาว ถ้าจำเป็นใช้สั้นที่สุดและติดตามการทำงานไต', 'eGFR 30–59: no prolonged oral NSAIDs; if needed, shortest course and check kidney function', 'eGFR 30–59: 경구 NSAID 장기 사용 피하기, 필요 시 최단기 사용 후 신기능 확인'],
        wa_double: ['Double Whammy (NSAID + ACEi/ARB หรือยาขับปัสสาวะ): เฝ้าระวังไต โดยเฉพาะผู้สูงอายุ / ขาดน้ำ', 'Double whammy (NSAID + ACEi/ARB or diuretic): watch the kidneys, especially if old or dehydrated', '더블 위미 (NSAID + ACEi/ARB 또는 이뇨제): 고령·탈수 시 특히 신기능 주의'],
        wa_gi: ['เสี่ยง GI ปานกลาง: พิจารณา PPI ร่วม (กินพร้อมอาหารแค่ลดระคายเคือง ไม่ได้กันแผล GI)', 'Moderate GI risk: consider a PPI (taking it with food only eases irritation, it does not prevent ulcers)', '위장관 중등도 위험: PPI 병용 고려 (식후 복용은 자극만 줄이고 궤양은 예방하지 못함)'],
        wa_asa: ['ใช้ร่วม Aspirin ขนาดต่ำ: ถ้าจำเป็นใช้ Ibuprofen ให้กินหลัง Aspirin ชนิดไม่เคลือบ ≥ 30 นาที หรือก่อน ≥ 8 ชม. · เพิ่มเสี่ยงเลือดออก GI พิจารณา PPI', 'With low-dose aspirin: if ibuprofen is needed, take it ≥ 30 min after immediate-release aspirin or ≥ 8 h before it · adds GI-bleed risk, consider a PPI', '저용량 아스피린 병용: 이부프로펜이 필요하면 속방형 아스피린 30분 이상 후 또는 8시간 이상 전에 · 위장관 출혈 위험 증가, PPI 고려'],
        wa_long: ['ใช้ติดต่อกันเกิน 7 วัน / ใช้ประจำ: ประเมินสาเหตุ และพิจารณาทางเลือกที่ไม่ใช้ยา', 'Over 7 days / regular use: look for the cause and consider non-drug options', '7일 초과·상시 복용: 원인 평가, 비약물 요법 고려'],
        // safer options
        ok_lact: ['ให้นมบุตร: เลือก Ibuprofen ระยะสั้นได้ (เลี่ยง Naproxen / Piroxicam ระยะยาว และ Aspirin ขนาดสูง)', 'Breastfeeding: short-term ibuprofen is preferred (avoid long-term naproxen / piroxicam and high-dose aspirin)', '수유 중: 단기 이부프로펜 우선 (나프록센·피록시캄 장기 사용, 고용량 아스피린 피하기)'],
        ok_dengue: ['Paracetamol ตามน้ำหนักตัว + ดื่มน้ำให้พอ', 'Paracetamol by body weight + enough fluids', '체중에 맞춘 파라세타몰 + 충분한 수분'],
        ok_gout: ['เกาต์เฉียบพลันที่ห้าม NSAIDs: ปรึกษาแพทย์เรื่อง Colchicine / สเตียรอยด์ แทน Paracetamol เดี่ยว', 'Acute gout with an NSAID contraindication: ask the doctor about colchicine / a steroid rather than paracetamol alone', 'NSAID 금기인 급성 통풍: 파라세타몰 단독 대신 콜히친·스테로이드를 의사와 상담'],
        ok_default: ['Paracetamol (ขนาดเหมาะสม) หรือยาทาเฉพาะที่ (ยังระวังในผู้แพ้ข้ามกลุ่ม / ครรภ์ ≥ 30 wk)', 'Paracetamol (right dose) or a topical NSAID (still careful with cross-reactive allergy / pregnancy ≥ 30 wk)', '파라세타몰 (적정 용량) 또는 외용 NSAID (교차반응 알레르기·임신 30주 이상은 주의)'],
        // refer / follow-up
        rf_mystery: ['ตรวจรายการยาเดิมให้ครบก่อนจ่ายยาใหม่', 'Check every current medicine before giving a new one', '새 약을 주기 전에 복용 중인 약을 모두 확인'],
        rf_dengue: ['ส่งพบแพทย์ถ้าไข้เกิน 2–3 วัน หรือมีสัญญาณเตือน: ปวดท้องมาก อาเจียนไม่หยุด เลือดออก ซึม', 'See a doctor if fever lasts over 2–3 days or with warning signs: severe belly pain, persistent vomiting, bleeding, drowsiness', '발열 2–3일 초과 또는 경고 징후(심한 복통·지속 구토·출혈·처짐) 시 진료'],
        rf_preg30: ['ปรึกษาสูตินรีแพทย์', 'Refer to the obstetrician', '산부인과 상담'],
        rf_preg20: ['ใช้เฉพาะเมื่อแพทย์สั่ง ขนาดต่ำสุด สั้นที่สุด (เกิน 48 ชม. พิจารณาอัลตราซาวด์ดูน้ำคร่ำ)', 'Only if a doctor prescribes: lowest dose, shortest time (over 48 h: consider an amniotic-fluid ultrasound)', '의사 처방 시에만 최저 용량·최단 기간 (48시간 초과 시 양수 초음파 고려)'],
        rf_allergy: ['ให้แพทย์ / เภสัชกรประเมินก่อนใช้ NSAIDs กลุ่มใดก็ตาม', 'Have a doctor / pharmacist assess before any NSAID', '어떤 NSAID든 사용 전 의사·약사 평가'],
        rf_renal: ['ส่งแพทย์พิจารณายาแก้ปวดอื่น', 'Refer to a doctor for another painkiller', '다른 진통제를 위해 의사에게 의뢰'],
        rf_triple: ['เลี่ยง NSAIDs และปรึกษาแพทย์', 'Avoid NSAIDs and ask the doctor', 'NSAID 피하고 의사와 상담'],
        rf_cv: ['ปรึกษาแพทย์ (ถ้าจำเป็นระยะสั้น เลี่ยง COX-2 และ Diclofenac)', 'Ask the doctor (if a short course is unavoidable, avoid COX-2 inhibitors and diclofenac)', '의사와 상담 (단기 사용이 불가피하면 COX-2 억제제·디클로페낙 피하기)'],
        rf_gi: ['ถ้าจำเป็น ให้แพทย์พิจารณา Celecoxib + PPI', 'If unavoidable, a doctor may consider celecoxib + a PPI', '불가피하면 의사가 셀레콕시브 + PPI 고려'],
        rf_tox: ['ปรึกษาแพทย์', 'Ask the doctor', '의사와 상담'],
        // titles
        t_mystery: ['ยาชุด / ยาไม่ทราบชื่อ', 'Unlabelled mix / unknown drug', '혼합약 / 이름 모를 약'],
        t_dengue: ['สงสัยไข้เลือดออก', 'Suspected dengue', '뎅기열 의심'],
        t_preg: ['ตั้งครรภ์ ≥ 20 wk', 'Pregnant ≥ 20 weeks', '임신 20주 이상'],
        t_allergy: ['เคยแพ้ NSAIDs / หอบหืด + ริดสีดวงจมูก', 'Past NSAID reaction / asthma + nasal polyps', 'NSAID 과민반응 / 천식 + 비용종'],
        t_triple: ['Triple Whammy เสี่ยงไตวายเฉียบพลัน', 'Triple whammy: acute kidney injury risk', '트리플 위미: 급성 신손상 위험'],
        t_dup: ['ใช้ NSAIDs ซ้ำซ้อน', 'Duplicate NSAIDs', 'NSAID 중복'],
        t_gi: ['เสี่ยงเลือดออก GI สูง', 'High GI-bleed risk', '위장관 출혈 고위험'],
        t_renal: ['ไตเสื่อมรุนแรง / ขาดน้ำ / ตับแข็ง', 'Severe CKD / dehydration / cirrhosis', '중증 CKD / 탈수 / 간경변'],
        t_cv: ['โรคหัวใจและหลอดเลือด', 'Heart and vascular disease', '심혈관 질환'],
        t_tox: ['อันตรกิริยารุนแรง', 'Serious interaction', '심각한 상호작용'],
        t_red: ['มีข้อห้ามหรือความเสี่ยงสูง', 'Contraindication or high risk', '금기 또는 고위험'],
        t_amber: ['เฝ้าระวัง GI / ไต / อันตรกิริยา และใช้สั้นที่สุด', 'Watch GI / kidney / interactions, shortest course', '위장관·신장·상호작용 주의, 최단기 사용'],
        t_green: ['ใช้ขนาดต่ำสุด ระยะสั้นที่สุดได้', 'Lowest dose, shortest time is fine', '최저 용량·최단 기간 사용 가능'],
        b_red: ['🔴 เสี่ยงสูง · เลี่ยง / ส่งต่อ', '🔴 High risk · avoid / refer', '🔴 고위험 · 피하기 / 의뢰'],
        b_amber: ['🟡 ปานกลาง · จ่ายแบบมีเงื่อนไข', '🟡 Moderate · give with conditions', '🟡 중등도 · 조건부 투약'],
        b_green: ['🟢 ความเสี่ยงต่ำ', '🟢 Low risk', '🟢 저위험'],
        b_pending: ['⚪ ยังประเมินไม่ครบ', '⚪ Not fully assessed', '⚪ 아직 평가 미완료'],
        t_pending: ['ตอบให้ครบทุกขั้นก่อน จึงจะบอกได้ว่าเสี่ยงต่ำ', 'Answer every step before calling it low risk', '모든 단계를 답해야 저위험으로 판단 가능']
    };

    const UI = {
        title: ['ซักประวัติ NSAIDs', 'NSAID history helper', 'NSAID 복약력 문진'],
        sub: ['ถามทีละข้อ 5 ขั้น · ไม่เก็บชื่อผู้ป่วย', '5 short steps · no patient ID stored', '5단계 질문 · 개인정보 저장 안 함'],
        steps: [['1 · อาการและระยะเวลา', '1 · Symptoms & duration', '1 · 증상 및 기간'], ['2 · ข้อห้ามเด็ดขาด', '2 · Contraindications', '2 · 금기 확인'], ['3 · โรคประจำตัว', '3 · Comorbidities', '3 · 기저질환'], ['4 · ยาที่ใช้ร่วม / ซ้ำ', '4 · Co-medicines / duplicates', '4 · 병용·중복 약물'], ['5 · ผลคัดกรองและ SOAP', '5 · Triage & SOAP note', '5 · 위험도 및 SOAP']],
        q: [['อาการที่ต้องการแก้ปวด และระยะเวลา?', 'What is the pain for, and for how long?', '어떤 통증이며, 얼마나 되었나요?'], ['มีข้อห้ามหรือข้อควรระวังหรือไม่?', 'Any contraindication or caution?', '금기 또는 주의 사항이 있나요?'], ['มีโรคประจำตัวเหล่านี้หรือไม่?', 'Any of these conditions?', '다음 질환이 있나요?'], ['กินยาอะไรอยู่ และจะใช้ NSAID ตัวไหน?', 'Which medicines now, and which NSAID?', '복용 중인 약과 사용할 NSAID는?']],
        hint: [['ถามอาการก่อน เพื่อเลือกทางเลือกที่ปลอดภัยให้ตรงโรค', 'Ask the symptom first, so the safer option fits the problem', '증상을 먼저 물어야 알맞은 대안을 고를 수 있음'], ['แพ้ยา · หอบหืด / ริดสีดวงจมูก · ตั้งครรภ์ · ให้นมบุตร', 'Allergy · asthma / nasal polyps · pregnancy · breastfeeding', '알레르기 · 천식/비용종 · 임신 · 수유'], ['กระเพาะ (GI) · ไต (eGFR) · หัวใจ (CV) · ตับ', 'Stomach (GI) · kidney (eGFR) · heart (CV) · liver', '위장관 · 신장(eGFR) · 심장 · 간'], ['รวมยาประจำ เพื่อเช็ก Triple Whammy / อันตรกิริยา / ยาซ้ำ', 'Include regular medicines to catch triple whammy, interactions and duplicates', '상시 복용약 포함: 트리플 위미·상호작용·중복 확인']],
        indH: ['1ก · ข้อบ่งใช้ (เลือก 1)', '1a · Indication (pick 1)', '1a · 적응증 (1개)'],
        durH: ['1ข · ปวด / ใช้ยามานาน (เลือก 1)', '1b · Duration (pick 1)', '1b · 기간 (1개)'],
        medH: ['4ก · ยาที่ใช้ประจำ', '4a · Regular medicines', '4a · 상시 복용약'],
        nsH: ['4ข · NSAIDs ที่กินอยู่ / จะซื้อเพิ่ม', '4b · NSAIDs taken now / asked for', '4b · 복용 중·구매 희망 NSAID'],
        none: ['ไม่มี / ปฏิเสธทั้งหมด', 'None / denies all', '없음 / 모두 부정'],
        prev: ['← ย้อนกลับ', '← Back', '← 이전'], next: ['ถัดไป →', 'Next →', '다음 →'], seeRes: ['ดูผลคัดกรอง →', 'See triage →', '결과 보기 →'],
        restart: ['เริ่มใหม่', 'Start over', '처음부터'], close: ['ปิด', 'Close', '닫기'], view: ['ดูผล ▾', 'View ▾', '보기 ▾'],
        copy: ['📋 คัดลอกโน้ต SOAP', '📋 Copy SOAP note', '📋 SOAP 복사'], copied: ['คัดลอกแล้ว ✓', 'Copied ✓', '복사됨 ✓'],
        copyFail: ['คัดลอกอัตโนมัติไม่ได้ · กดค้างในกล่องเพื่อคัดลอก', 'Could not copy · long-press the box to copy', '자동 복사 실패 · 상자를 길게 눌러 복사'],
        dup: ['⚠️ พบ NSAIDs รูปแบบกินซ้ำซ้อน', '⚠️ Duplicate oral NSAIDs', '⚠️ 경구 NSAID 중복'],
        mysteryNow: ['⚠️ ยาชุด / ไม่ทราบชื่อ = แดงทันที', '⚠️ Unlabelled mix / unknown = red at once', '⚠️ 혼합약·이름 모름 = 즉시 빨강'],
        eaaci: ['↗ ⚠️ แพ้ NSAIDs?', '↗ ⚠️ NSAID allergy?', '↗ ⚠️ NSAID 알레르기?'],
        eaaciH: ['⚠️ แพ้ NSAIDs? (EAACI 2013)', '⚠️ NSAID allergy? (EAACI 2013)', '⚠️ NSAID 알레르기? (EAACI 2013)'],
        eaaciDrug: ['ยาที่เคยแพ้', 'Drug that caused it', '반응을 일으킨 약'],
        eaaciBack: ['← กลับไปซักประวัติ (คำตอบยังอยู่)', '← Back to the history (answers kept)', '← 문진으로 돌아가기 (답변 유지)'],
        blkAv: ['⛔ เลี่ยง / หยุด', '⛔ Avoid / stop', '⛔ 피하기 / 중단'], blkWa: ['⚠️ ระวัง', '⚠️ Caution', '⚠️ 주의'],
        blkOk: ['✅ ทางเลือกที่ปลอดภัยกว่า', '✅ Safer options', '✅ 더 안전한 대안'], blkRf: ['🏥 ส่งต่อ / ติดตาม', '🏥 Refer / follow up', '🏥 의뢰 / 추적'],
        flagsH: ['🚨 ส่งต่อฉุกเฉินทันทีถ้ามี', '🚨 Send to emergency at once if', '🚨 즉시 응급 의뢰'],
        flags: ['ถ่ายดำ / อาเจียนเป็นเลือด · ปัสสาวะลดลง / บวม · แน่นหน้าอก / แขนขาอ่อนแรงครึ่งซีก · หายใจลำบาก / หน้าปากบวม / ลมพิษทั้งตัว', 'black stools / vomiting blood · passing little urine / swelling · chest pain / one-sided weakness · trouble breathing / swollen face or lips / hives all over', '흑색변·토혈 · 소변 감소·부종 · 흉통·편측 마비 · 호흡곤란·얼굴/입술 부종·전신 두드러기'],
        practice: ['🎓 โหมดฝึก (5 เคสสมมติ)', '🎓 Practice (5 made-up cases)', '🎓 연습 모드 (가상 사례 5개)'],
        pTitle: ['ฝึกคัดกรอง NSAIDs', 'NSAID triage practice', 'NSAID 선별 연습'],
        pSub: ['5 เคสสมมติ · ไม่มีผู้ป่วยจริง', '5 made-up cases · no real patients', '가상 사례 5개 · 실제 환자 없음'],
        pPick: ['👆 เลือกเคสก่อนเริ่ม', '👆 Pick a case to start', '👆 먼저 사례를 고르세요'],
        nextCase: ['เคสถัดไป →', 'Next case →', '다음 사례 →'],
        carried: ['⚠️ ยังมีคำตอบจากขั้นถัดไปค้างอยู่ และนับรวมในผลด้านล่าง:', '⚠️ Answers from later steps are still ticked and count in the result below:', '⚠️ 다음 단계의 답이 남아 있으며 아래 결과에 포함됩니다:'],
        carriedClear: ['↻ ล้างแล้วเริ่มใหม่', '↻ Clear and start over', '↻ 지우고 다시 시작'],
        solved: ['ตอบตรง', 'matched', '일치'],
        practiceHint: ['เลือกเคส แล้วกดชิปเองทีละขั้น ก่อนดูเฉลยที่ขั้น 5', 'Pick a case, tick the chips yourself, then compare at step 5', '사례를 고르고 직접 선택한 뒤 5단계에서 정답과 비교'],
        caseTag: ['🧪 เคสสมมติ', '🧪 Made-up case', '🧪 가상 사례'],
        answer: ['เฉลย', 'Answer', '정답'], yours: ['ผลของคุณ', 'Your result', '내 결과'],
        match: ['✓ ตรงกับเฉลย', '✓ Matches', '✓ 일치'], miss: ['✗ ยังไม่ตรง ลองย้อนดูอีกครั้ง', '✗ Not yet, go back and check', '✗ 불일치, 다시 확인'],
        note: ['ช่วยคัดกรองเพื่อการเรียน ไม่ใช่การวินิจฉัย · ไม่บันทึก ไม่ส่งออก ไม่มีชื่อผู้ป่วย', 'A teaching / screening aid, not a diagnosis · nothing saved or sent · no patient name', '교육·선별용, 진단 아님 · 저장·전송 없음 · 환자 이름 없음'],
        soapHead: ['[คัดกรอง NSAIDs · ไม่ระบุตัวผู้ป่วย]', '[NSAID screening · no patient ID]', '[NSAID 선별 · 환자 식별정보 없음]'],
        sS: ['S: อาการ', 'S: Complaint', 'S: 주호소'], sHx: ['ประวัติ', 'History', '병력'], sO: ['O: ยาที่ใช้ร่วม', 'O: Co-medicines', 'O: 병용약'],
        sNs: ['NSAIDs', 'NSAIDs', 'NSAIDs'], sDupT: ['ซ้ำซ้อน', 'duplicate', '중복'], sA: ['A: ผลคัดกรอง', 'A: Triage', 'A: 평가'], sP: ['P', 'P', 'P'],
        sAv: ['เลี่ยง / หยุด', 'Avoid / stop', '피하기 / 중단'], sWa: ['ระวัง', 'Caution', '주의'], sOk: ['ทางเลือก', 'Options', '대안'], sRf: ['ส่งต่อ', 'Refer', '의뢰'],
        sFoot: ['ช่วยคัดกรอง ไม่ใช่การวินิจฉัย · FDA 2020 · ACG 2009 · KDIGO 2012 · EAACI 2013', 'Screening aid, not a diagnosis · FDA 2020 · ACG 2009 · KDIGO 2012 · EAACI 2013', '선별 보조, 진단 아님 · FDA 2020 · ACG 2009 · KDIGO 2012 · EAACI 2013'],
        dash: ['-', '-', '-'],
        langH: ['ภาษา', 'Language', '언어'],
        langTap: ['แตะเพื่อเลือกภาษา', 'tap to pick a language', '눌러서 언어 선택'],
        missing: ['ยังไม่ได้ตอบขั้น', 'Not answered yet: step', '미응답 단계'],
        partial: ['ยังตอบไม่ครบทุกขั้น', 'not all steps answered yet', '아직 모든 단계 미응답'],
        goStep: ['ไปขั้น', 'Go to step', '단계로 이동'],
        judgeLater: ['⚪ ตอบให้ครบทุกขั้นก่อน จึงจะเปิดเฉลยและเทียบผลได้', '⚪ Answer every step first, then the answer opens and is compared', '⚪ 모든 단계를 답하면 정답이 열리고 비교됩니다'],
        sPend: ['ยังประเมินไม่ครบ', 'not fully assessed', '평가 미완료']
    };

    // 5 made-up practice cases (no real patients). `level` = the expected triage colour.
    const CASES = [
        { id: 'C1', level: 'red', label: ['เคส 1 · ปวดเข่า 68 ปี', 'Case 1 · Knee pain, 68', '사례 1 · 무릎 통증 68세'],
          text: ['ชาย 68 ปี ปวดเข่า 10 วัน กิน Enalapril + HCTZ อยู่ ขอซื้อ Ibuprofen กินเพิ่มกับ Diclofenac ที่มีที่บ้าน', 'Man, 68, knee pain for 10 days, takes enalapril + HCTZ, wants ibuprofen on top of the diclofenac he has at home', '68세 남성, 무릎 통증 10일, 에날라프릴 + HCTZ 복용 중, 집에 있는 디클로페낙에 이부프로펜을 추가로 원함'],
          answer: ['🔴 แดง: Triple Whammy (ACEi/ARB + ยาขับปัสสาวะ + NSAID) + NSAIDs ซ้ำซ้อน + อายุ ≥ 65 ปี', '🔴 Red: triple whammy (ACEi/ARB + diuretic + NSAID) + duplicate NSAIDs + age ≥ 65', '🔴 빨강: 트리플 위미 + NSAID 중복 + 65세 이상'],
          pick: { ind: 'joint', dur: 'gt7', comorbid: ['age65'], coMeds: ['acei', 'diuretic'], nsaids: ['ibuprofen', 'diclofenac'], none: { contra: true } } },
        { id: 'C2', level: 'red', label: ['เคส 2 · ครรภ์ 24 wk', 'Case 2 · Pregnant 24 wk', '사례 2 · 임신 24주'],
          text: ['หญิงตั้งครรภ์ 24 สัปดาห์ ปวดหลังช่วงเอว 2 วัน ขอซื้อ Naproxen', 'Woman 24 weeks pregnant, low back pain for 2 days, asks for naproxen', '임신 24주 여성, 허리 통증 2일, 나프록센 구매 희망'],
          answer: ['🔴 แดง: ตั้งครรภ์ 20–29 wk เลี่ยง NSAIDs (ไตทารก / น้ำคร่ำน้อย · FDA 2020)', '🔴 Red: 20–29 weeks pregnant, avoid NSAIDs (fetal kidney / low amniotic fluid · FDA 2020)', '🔴 빨강: 임신 20–29주 NSAID 피하기 (태아 신장·양수과소증 · FDA 2020)'],
          pick: { ind: 'muscle', dur: 'lt3', contra: ['preg_20_29'], nsaids: ['naproxen'], none: { comorbid: true, coMeds: true } } },
        { id: 'C3', level: 'red', label: ['เคส 3 · ยาชุด', 'Case 3 · Unlabelled mix', '사례 3 · 혼합약'],
          text: ['ปวดข้อเรื้อรัง กินยาชุดเป็นซองไม่รู้ชื่อจากร้านชำทุกวัน มาขอซื้อยาแก้ปวดเพิ่ม', 'Chronic joint pain, takes an unlabelled sachet mix from a corner shop every day, wants another painkiller', '만성 관절통, 동네 가게의 이름 모를 혼합약 봉지를 매일 복용, 진통제 추가 구매 희망'],
          answer: ['🔴 แดง: ยาชุด / ไม่ทราบชื่อ เสี่ยง NSAIDs ซ้ำและสเตียรอยด์แฝง', '🔴 Red: an unlabelled mix may hide duplicate NSAIDs and steroids', '🔴 빨강: 혼합약은 NSAID 중복·숨은 스테로이드 위험'],
          pick: { ind: 'joint', dur: 'regular', nsaids: ['mystery'], none: { contra: true, comorbid: true, coMeds: true } } },
        { id: 'C4', level: 'amber', label: ['เคส 4 · Aspirin ขนาดต่ำ', 'Case 4 · Low-dose aspirin', '사례 4 · 저용량 아스피린'],
          text: ['ชาย 60 ปี กิน Aspirin 81 มก. ทุกเช้า ปวดฟัน 2 วัน จะซื้อ Ibuprofen', 'Man, 60, takes aspirin 81 mg every morning, toothache for 2 days, wants ibuprofen', '60세 남성, 매일 아침 아스피린 81 mg 복용, 치통 2일, 이부프로펜 구매 희망'],
          answer: ['🟡 เหลือง: Ibuprofen แย่งจับ COX-1 ลดฤทธิ์ Aspirin (กินหลัง ≥ 30 นาที หรือก่อน ≥ 8 ชม.) หรือเลือก Paracetamol', '🟡 Amber: ibuprofen blocks aspirin\'s COX-1 effect (take ≥ 30 min after or ≥ 8 h before) or choose paracetamol', '🟡 노랑: 이부프로펜이 아스피린의 COX-1 작용을 방해 (30분 이상 후 또는 8시간 이상 전) 또는 파라세타몰'],
          pick: { ind: 'headtooth', dur: 'lt3', coMeds: ['antiplatelet'], nsaids: ['ibuprofen'], none: { contra: true, comorbid: true } } },
        { id: 'C5', level: 'red', label: ['เคส 5 · ไข้สูง', 'Case 5 · High fever', '사례 5 · 고열'],
          text: ['วัยรุ่นไข้สูง 3 วัน ปวดเมื่อยตัว ไม่แน่ใจว่าเป็นไข้เลือดออกไหม ขอซื้อ Ibuprofen', 'Teenager, high fever for 3 days, body aches, not sure if it is dengue, asks for ibuprofen', '10대, 고열 3일, 몸살, 뎅기열인지 불확실, 이부프로펜 구매 희망'],
          answer: ['🔴 แดง: ห้าม NSAIDs / Aspirin เมื่อสงสัยไข้เลือดออก ใช้ Paracetamol และส่งตรวจ', '🔴 Red: no NSAIDs / aspirin when dengue is suspected; paracetamol and refer for testing', '🔴 빨강: 뎅기열 의심 시 NSAID·아스피린 금지, 파라세타몰 후 검사 의뢰'],
          pick: { ind: 'fever', dur: 'd3_7', nsaids: ['ibuprofen'], none: { contra: true, comorbid: true, coMeds: true } } }
    ];

    const asSet = v => v instanceof Set ? v : new Set(v || []);
    // s = { ind, dur, contra, comorbid, coMeds, nsaids } (arrays or Sets of keys) → result with message KEYS (language-free)
    function compute(s) {
        s = s || {};
        const contra = asSet(s.contra), com = asSet(s.comorbid), med = asSet(s.coMeds), ns = asSet(s.nsaids);
        const oral = [...ns].filter(k => k !== 'topical');
        const dup = oral.length >= 2, mystery = ns.has('mystery'), dengue = s.ind === 'fever';
        const triple = med.has('acei') && med.has('diuretic'), double = (med.has('acei') || med.has('diuretic')) && !triple;
        const preg20 = contra.has('preg_20_29'), preg30 = contra.has('preg_30'), allergy = contra.has('allergy_cross') || contra.has('asthma_polyp');
        const renal = com.has('egfr_u30') || com.has('dehyd') || com.has('cirrhosis'), cv = com.has('cv_major') || com.has('chf') || com.has('htn_unc');
        const giHigh = com.has('gi_ulcer') || med.has('warfarin') || (com.has('age65') && med.has('steroid_ssri'));
        const giMod = !giHigh && (com.has('age65') || med.has('steroid_ssri'));
        const tox = med.has('mtx_li') || med.has('tdf_calc');
        const avoids = [], warns = [], oks = [], refers = [];
        let red = false, amber = false;
        const R = (a, r) => { red = true; if (a) avoids.push(a); if (r) refers.push(r); };
        if (mystery) R('av_mystery', 'rf_mystery');
        if (dengue) { R('av_dengue', 'rf_dengue'); oks.push('ok_dengue'); }
        if (dup) R('av_dup');
        if (preg30) R('av_preg30', 'rf_preg30');
        else if (preg20) R('av_preg20', 'rf_preg20');
        else if (contra.has('preg_u20')) { amber = true; warns.push('wa_preg_u20'); }
        if (preg30 || preg20 || contra.has('preg_u20')) warns.push('wa_preg_asa');
        if (allergy) { R('av_allergy', 'rf_allergy'); warns.push('wa_eaaci'); }
        else if (contra.has('asthma_only')) { amber = true; warns.push('wa_asthma'); }
        if (contra.has('lactation')) oks.push('ok_lact');
        if (renal) R('av_renal', 'rf_renal');
        else if (com.has('egfr_30_59')) { amber = true; warns.push('wa_egfr'); }
        if (triple) R('av_triple', 'rf_triple');
        else if (double) { amber = true; warns.push('wa_double'); }
        if (cv) R('av_cv', 'rf_cv');
        if (giHigh) R('av_gi', 'rf_gi');
        else if (giMod) { amber = true; warns.push('wa_gi'); }
        if (tox) R('av_tox', 'rf_tox');
        if (med.has('antiplatelet')) { amber = true; warns.push('wa_asa'); }
        if ((s.dur === 'gt7' || s.dur === 'regular') && !red && !amber) { amber = true; warns.push('wa_long'); }
        if (s.ind === 'joint' && red) oks.push('ok_gout');
        else if (!oks.length || (oks.length === 1 && oks[0] === 'ok_lact')) oks.push('ok_default');
        const level = red ? 'red' : amber ? 'amber' : 'green';
        const title = !red ? 't_' + level : mystery ? 't_mystery' : dengue ? 't_dengue' : (preg30 || preg20) ? 't_preg' : allergy ? 't_allergy'
            : triple ? 't_triple' : dup ? 't_dup' : giHigh ? 't_gi' : renal ? 't_renal' : cv ? 't_cv' : tox ? 't_tox' : 't_red';
        return { level, badge: 'b_' + level, title, avoids, warns, oks, refers, dup, triple, double, mystery, dengue, oralCount: oral.length };
    }
    // V101.592: which of steps 1–4 are answered (a step counts when a chip or "None" is ticked). Not a clinical rule.
    function progress(s) {
        s = s || {}; const none = s.none || {}, has = v => asSet(v).size > 0;
        const done = [!!(s.ind && s.dur), has(s.contra) || !!none.contra, has(s.comorbid) || !!none.comorbid, (has(s.coMeds) || !!none.coMeds) && has(s.nsaids)];
        const missing = done.map((d, i) => d ? 0 : i + 1).filter(Boolean);
        return { done, missing, complete: missing.length === 0 };
    }
    // what the screen shows: 🔴 / 🟡 at once; 🟢 only when every step is answered, else ⚪ pending
    function shown(r, p) { return r.level === 'green' && !p.complete ? 'pending' : r.level; }
    const msg = (k, lang) => M[k] ? t3(M[k], lang) : k;
    const ui = (k, lang) => t3(UI[k], lang);
    const labelOf = (list, k, lang) => { const o = list.find(x => x[0] === k); return o ? t3(o[1], lang) : k; };

    // the full SOAP note: every avoid / caution / option / referral joined, never only the first
    function soap(s, lang, r) {
        r = r || compute(s); s = s || {};
        const L = k => ui(k, lang), J = (keys) => keys.map(k => msg(k, lang)).join(' / ');
        const p = progress(s), lv = shown(r, p), miss = p.missing.length ? ` (${L('partial')}: ${L('missing')} ${p.missing.join(', ')})` : '';
        const list = (arr, src) => [...asSet(arr)].map(k => labelOf(src, k, lang)).join(', ');
        const hx = [list(s.contra, CONTRA), list(s.comorbid, COMORBID)].filter(Boolean).join(', ');
        const date = new Date().toLocaleDateString(lang === 'th' ? 'th-TH' : lang === 'kr' ? 'ko-KR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        return [
            L('soapHead'),
            `${L('sS')}: ${s.ind ? labelOf(IND, s.ind, lang) : '-'} · ${s.dur ? labelOf(DUR, s.dur, lang) : '-'}`,
            `${L('sHx')}: ${hx || '-'}`,
            `${L('sO')}: ${list(s.coMeds, COMEDS) || '-'} · ${L('sNs')}: ${list(s.nsaids, NSAIDS) || '-'}${r.dup ? ' (' + L('sDupT') + ')' : ''}`,
            lv === 'pending' ? `${L('sA')}: ${L('sPend')} — ${L('missing')} ${p.missing.join(', ')}` : `${L('sA')}: ${msg(r.badge, lang).replace(/^\S+\s*/, '')} — ${msg(r.title, lang)}${miss}`,
            r.avoids.length ? `${L('sP')} · ${L('sAv')}: ${J(r.avoids)}` : '',
            r.warns.length ? `${L('sP')} · ${L('sWa')}: ${J(r.warns)}` : '',
            lv === 'pending' ? '' : `${L('sP')} · ${L('sOk')}: ${J(r.oks)}`,
            r.refers.length ? `${L('sP')} · ${L('sRf')}: ${J(r.refers)}` : '',
            `${L('sFoot')} · ${date}`
        ].filter(Boolean).join('\n');
    }

    // ---- view (strings only; the DOM part is below) ----
    const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fresh = () => ({ step: 0, ind: '', dur: '', contra: new Set(), comorbid: new Set(), coMeds: new Set(), nsaids: new Set(), none: { contra: false, comorbid: false, coMeds: false }, practice: false, caseId: '', copied: '' });
    const state = fresh();   // live screening (Drug Codex 🩺)
    const pstate = Object.assign(fresh(), { practice: true, solved: {} });   // 🎮 practice game: its own answers
    let cur = state;

    function chip(act, group, key, label, on, tone, lay) {
        return `<button type="button" class="nh-chip${tone ? ' ' + tone : ''}${lay ? ' col' : ''}" data-act="${act}" data-g="${group}" data-k="${esc(key)}" aria-pressed="${on ? 'true' : 'false'}">` +
            `<span>${on ? '✓ ' : ''}${esc(label)}</span>${lay ? `<span class="lay">${esc(lay)}</span>` : ''}</button>`;
    }
    const keep = h => h.replace(/(&lt;|&gt;|≤|≥) (\d)/g, '$1\u00a0$2').replace(/(\d) (wk)/g, '$1\u00a0$2').replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2').replace(/ริดสีดวงจมูก/g, '<span class="nw">ริดสีดวงจมูก</span>');
    function picChip(group, key, label, on, tone, lay) {   // V101.596: picture + name + the second line (K84: always shown); a pregnancy chip shows its weeks on the picture
        const wk = group === 'contra' && WK[key];
        return `<button type="button" class="nh-chip ic pic${tone ? ' ' + tone : ''}" data-act="multi" data-g="${group}" data-k="${esc(key)}" aria-pressed="${on ? 'true' : 'false'}">` +
            `<span class="nh-pi"><img src="${ICON_DIR}${PIC[group][key]}.webp" width="40" height="40" alt="" aria-hidden="true" decoding="async">${wk ? `<b class="wk" aria-hidden="true">${esc(wk)}</b>` : ''}</span>` +
            `<span class="pt"><span>${on ? '<span class="ck">✓ </span>' : ''}${keep(esc(label))}</span>${lay ? `<span class="lay">${keep(esc(lay))}</span>` : ''}</span></button>`;
    }
    function iconChip(key, label, on, tone) {
        return `<button type="button" class="nh-chip ic${tone ? ' ' + tone : ''}" data-act="one" data-g="ind" data-k="${esc(key)}" aria-pressed="${on ? 'true' : 'false'}">` +
            `<img src="${ICON_DIR}${ICON[key]}.webp" width="40" height="40" alt="" aria-hidden="true" decoding="async"><span>${on ? '✓ ' : ''}${esc(label)}</span></button>`;
    }
    // V101.591: answers ticked on a later step stay in the result (e.g. after going back, or reopening the helper).
    // Name them on the earlier step so the bar is never a surprise (owner screenshot: muscle + > 7 d showed 🔴 unknown mix).
    function carried(S, lang) {
        const out = [], add = (st, set, list) => { if (S.step < st) set.forEach(k => out.push(labelOf(list, k, lang))); };
        add(1, S.contra, CONTRA); add(2, S.comorbid, COMORBID); add(3, S.coMeds, COMEDS); add(3, S.nsaids, NSAIDS);
        return out;
    }
    function bodyHtml(S, lang) {
        const L = k => ui(k, lang), c = S.caseId && CASES.find(x => x.id === S.caseId), r = compute(S), p = progress(S), lv = shown(r, p);
        const jump = () => p.missing.map(n => `<button type="button" class="nh-chip sm" data-act="go" data-k="${n - 1}">${esc(L('goStep'))} ${n}</button>`).join('');
        let h = c ? `<div class="nh-vig"><b>${esc(L('caseTag'))} (${c.id})</b>${esc(t3(c.text, lang))}</div>` : '';
        const multi = (g, list) => PIC[g] ? `<div class="nh-chips">${chip('none', g, 'none', L('none'), S.none[g])}</div><div class="nh-chips ic2 pics">${list.map(([k, l, lay, tone]) => picChip(g, k, t3(l, lang), S[g].has(k), tone, lay && t3(lay, lang))).join('')}</div>`
            : `<div class="nh-chips">${chip('none', g, 'none', L('none'), S.none[g])}${list.map(([k, l, lay, tone]) => chip('multi', g, k, t3(l, lang), S[g].has(k), tone, lay && t3(lay, lang))).join('')}</div>`;
        if (S.step < 4) h += `<div class="nh-q" id="nh-q">${esc(t3(UI.q[S.step], lang))}</div><div class="nh-hint">${esc(t3(UI.hint[S.step], lang))}` +
            (S.step === 1 ? ` <button type="button" class="nh-eaaci" data-act="eaaci">${esc(L('eaaci'))}</button>` : '') + `</div>`;
        const left = S.step < 4 ? carried(S, lang) : [];
        if (left.length) h += `<div class="nh-carry" role="note">${esc(L('carried'))} <b>${esc(left.slice(0, 4).join(', '))}${left.length > 4 ? ' +' + (left.length - 4) : ''}</b> <button type="button" class="nh-chip sm" data-act="reset">${esc(L('carriedClear'))}</button></div>`;
        if (S.step === 0) {
            if (S.practice) h = `<div class="nh-cases"><div class="nh-hint">${esc(S.caseId ? L('practiceHint') : L('pPick'))}</div>${CASES.map(x => `<button type="button" class="nh-chip sm${S.solved && S.solved[x.id] ? ' green' : ''}" data-act="case" data-k="${x.id}" aria-pressed="${S.caseId === x.id}">${S.caseId === x.id || (S.solved && S.solved[x.id]) ? '✓ ' : ''}${esc(t3(x.label, lang))}</button>`).join('')}</div>` + h;
            h += `<div class="nh-sh">${esc(L('indH'))}</div><div class="nh-chips ic2">${IND.map(([k, l, tone]) => iconChip(k, t3(l, lang), S.ind === k, tone)).join('')}</div>` +
                `<div class="nh-sh">${esc(L('durH'))}</div><div class="nh-chips">${DUR.map(([k, l]) => chip('one', 'dur', k, t3(l, lang), S.dur === k)).join('')}</div>`;
        } else if (S.step === 1) h += multi('contra', CONTRA);
        else if (S.step === 2) h += `<div class="nh-chips">${chip('none', 'comorbid', 'none', L('none'), S.none.comorbid)}</div>` + ORGAN.map(([gk, icon, name, keys]) =>
            `<div class="nh-og" data-og="${gk}"><div class="nh-ogh"><img src="${ICON_DIR}${icon}.webp" width="32" height="32" alt="" aria-hidden="true" decoding="async"><span>${esc(t3(name, lang))}</span></div>` +
            `<div class="nh-chips">${keys.map(k => COMORBID.find(x => x[0] === k)).map(([k, l, lay, tone]) => chip('multi', 'comorbid', k, t3(l, lang), S.comorbid.has(k), tone, lay && t3(lay, lang))).join('')}</div></div>`).join('');
        else if (S.step === 3) {
            h += `<div class="nh-sh">${esc(L('medH'))}</div>${multi('coMeds', COMEDS)}<div class="nh-sh">${esc(L('nsH'))}</div>` +
                `<div class="nh-chips">${NSAIDS.map(([k, l]) => chip('multi', 'nsaids', k, t3(l, lang), S.nsaids.has(k), k === 'mystery' ? 'red' : k === 'topical' ? 'green' : '')).join('')}</div>` +
                (r.dup ? `<div class="nh-alert" role="status">${esc(L('dup'))} (${r.oralCount})</div>` : '') + (r.mystery ? `<div class="nh-alert" role="status">${esc(L('mysteryNow'))}</div>` : '');
        } else {
            const blk = (cls, head, keys) => keys.length ? `<div class="nh-blk ${cls}"><b>${esc(L(head))}</b><ul>${keys.map(k => `<li>${esc(msg(k, lang))}</li>`).join('')}</ul></div>` : '';
            const miss = p.missing.length ? `<div class="nh-miss" role="note"><b>${esc(lv === 'pending' ? L('missing') : '⚠️ ' + L('partial') + ' · ' + L('missing'))} ${p.missing.join(', ')}</b><div class="nh-chips">${jump()}</div></div>` : '';
            h += (lv === 'pending'
                ? `<div class="nh-res pending" data-level="pending"><span class="nh-badge">${esc(msg('b_pending', lang))}</span><div class="nh-rt" id="nh-q">${esc(msg('t_pending', lang))}</div>${miss}</div>`
                : `<div class="nh-res ${r.level}" data-level="${r.level}"><span class="nh-badge">${esc(msg(r.badge, lang))}</span><div class="nh-rt" id="nh-q">${esc(msg(r.title, lang))}</div>${miss}` +
                blk('av', 'blkAv', r.avoids) + blk('wa', 'blkWa', r.warns) + blk('ok', 'blkOk', r.oks) + blk('rf', 'blkRf', r.refers) + `</div>`) +
                `<div class="nh-flags" role="note"><b>${esc(L('flagsH'))}</b> ${esc(L('flags'))}</div>` +
                // V101.592 (owner K80-D): the case answer (colour + reason) stays hidden until every step is answered
                (c ? (p.complete
                    ? `<div class="nh-vig ans" data-answer="shown"><b>${esc(L('answer'))} ${c.id}:</b> ${esc(t3(c.answer, lang))}<div class="nh-cmp ${c.level === r.level ? 'hit' : 'miss'}">${esc(L('yours'))}: ${esc(msg(r.badge, lang))} · ${esc(c.level === r.level ? L('match') : L('miss'))}</div></div>`
                    : `<div class="nh-vig ans" data-answer="hidden"><b>${esc(L('answer'))} ${c.id}: 🔒</b><div class="nh-cmp pend">${esc(L('judgeLater'))}</div></div>`) : '') +
                `<textarea class="nh-soap" readonly rows="9" aria-label="SOAP">${esc(soap(S, lang, r))}</textarea>` +
                `<div class="nh-copyrow"><button type="button" class="nh-nav next" data-act="copy">${esc(L('copy'))}</button><span class="nh-toast" role="status" aria-live="polite">${S.copied === 'ok' ? esc(L('copied')) : S.copied === 'fail' ? esc(L('copyFail')) : ''}</span></div>` +
                `<div class="nh-note">${esc(L('note'))}</div>`;
        }
        return h;
    }
    // V101.596 (owner 2026-12-23 "ภาษาปรับเป็น one single chip + country emoticon flag"): one chip shows the flag of the language in use;
    // a tap goes to the next one in the app's order 🇺🇸 EN → 🇰🇷 KR → 🇹🇭 TH (lang-toggle.js). The letters stay in aria-label / title.
    // Drawn here as small SVG flags (the same picture as the emoji): Windows has no flag emoji and draws letters instead, and this page loads no twemoji.
    const FLAG = {
        en: '<svg viewBox="0 0 30 20" width="30" height="20" aria-hidden="true" focusable="false"><clipPath id="nhf-en"><rect width="30" height="20" rx="3"/></clipPath><g clip-path="url(#nhf-en)"><rect width="30" height="20" fill="#fff"/><rect y="0.000" width="30" height="1.538" fill="#b22234"/><rect y="3.077" width="30" height="1.538" fill="#b22234"/><rect y="6.154" width="30" height="1.538" fill="#b22234"/><rect y="9.231" width="30" height="1.538" fill="#b22234"/><rect y="12.308" width="30" height="1.538" fill="#b22234"/><rect y="15.385" width="30" height="1.538" fill="#b22234"/><rect y="18.462" width="30" height="1.538" fill="#b22234"/><rect width="13" height="10.77" fill="#3c3b6e"/><circle cx="2" cy="2.0" r=".55" fill="#fff"/><circle cx="5" cy="2.0" r=".55" fill="#fff"/><circle cx="8" cy="2.0" r=".55" fill="#fff"/><circle cx="11" cy="2.0" r=".55" fill="#fff"/><circle cx="2" cy="4.3" r=".55" fill="#fff"/><circle cx="5" cy="4.3" r=".55" fill="#fff"/><circle cx="8" cy="4.3" r=".55" fill="#fff"/><circle cx="11" cy="4.3" r=".55" fill="#fff"/><circle cx="2" cy="6.6" r=".55" fill="#fff"/><circle cx="5" cy="6.6" r=".55" fill="#fff"/><circle cx="8" cy="6.6" r=".55" fill="#fff"/><circle cx="11" cy="6.6" r=".55" fill="#fff"/><circle cx="2" cy="8.9" r=".55" fill="#fff"/><circle cx="5" cy="8.9" r=".55" fill="#fff"/><circle cx="8" cy="8.9" r=".55" fill="#fff"/><circle cx="11" cy="8.9" r=".55" fill="#fff"/></g><rect x=".5" y=".5" width="29" height="19" rx="2.5" fill="none" stroke="rgba(0,0,0,.25)"/></svg>',
        kr: '<svg viewBox="0 0 30 20" width="30" height="20" aria-hidden="true" focusable="false"><clipPath id="nhf-kr"><rect width="30" height="20" rx="3"/></clipPath><g clip-path="url(#nhf-kr)"><rect width="30" height="20" fill="#fff"/><g transform="rotate(33.7 15 10)"><path d="M10 10a5 5 0 0 1 10 0z" fill="#cd2e3a"/><path d="M10 10a5 5 0 0 0 10 0z" fill="#0047a0"/><circle cx="12.5" cy="10" r="2.5" fill="#cd2e3a"/><circle cx="17.5" cy="10" r="2.5" fill="#0047a0"/></g><g transform="rotate(-56.3 6 4.4)" fill="#000"><rect x="3.8" y="2.5" width="4.4" height=".8"/><rect x="3.8" y="3.9" width="4.4" height=".8"/><rect x="3.8" y="5.3" width="4.4" height=".8"/></g><g transform="rotate(-56.3 24 15.6)" fill="#000"><rect x="21.8" y="13.7" width="4.4" height=".8"/><rect x="21.8" y="15.1" width="4.4" height=".8"/><rect x="21.8" y="16.5" width="4.4" height=".8"/></g><g transform="rotate(56.3 24 4.4)" fill="#000"><rect x="21.8" y="2.5" width="4.4" height=".8"/><rect x="21.8" y="3.9" width="4.4" height=".8"/><rect x="21.8" y="5.3" width="4.4" height=".8"/></g><g transform="rotate(56.3 6 15.6)" fill="#000"><rect x="3.8" y="13.7" width="4.4" height=".8"/><rect x="3.8" y="15.1" width="4.4" height=".8"/><rect x="3.8" y="16.5" width="4.4" height=".8"/></g></g><rect x=".5" y=".5" width="29" height="19" rx="2.5" fill="none" stroke="rgba(0,0,0,.25)"/></svg>',
        th: '<svg viewBox="0 0 30 20" width="30" height="20" aria-hidden="true" focusable="false"><clipPath id="nhf-th"><rect width="30" height="20" rx="3"/></clipPath><g clip-path="url(#nhf-th)"><rect width="30" height="20" fill="#a51931"/><rect y="3.33" width="30" height="13.34" fill="#f4f5f8"/><rect y="6.67" width="30" height="6.66" fill="#2d2a4a"/></g><rect x=".5" y=".5" width="29" height="19" rx="2.5" fill="none" stroke="rgba(0,0,0,.25)"/></svg>'
    };
    // V101.596 K84 (owner 2026-12-23 via PO "A แก้ตามนี้ทั้งหมด"): the chip reads flag + TH / EN / KR + ▾ and opens a list ไทย / English / 한국어 to pick from.
    const LANG_BTN = { en: ['🇺🇸', 'en', 'English', 'EN'], kr: ['🇰🇷', 'ko', '한국어', 'KR'], th: ['🇹🇭', 'th', 'ไทย', 'TH'] }, LANG_LIST = ['th', 'en', 'kr'];
    let langMenu = false;
    function html(S, lang) {
        S = S || state; const L = k => ui(k, lang), r = compute(S), p = progress(S), lv = shown(r, p);
        const [flag, hl, name, ab] = LANG_BTN[lang] || LANG_BTN.en, tip = `${L('langH')}: ${name} · ${L('langTap')}`;
        const sw = `<div class="nh-lang"><button type="button" class="nh-lb" data-act="langmenu" data-cur="${lang}" lang="${hl}" aria-haspopup="true" aria-expanded="${langMenu ? 'true' : 'false'}" aria-controls="nh-lmenu" aria-label="${esc(tip)}" title="${esc(tip)}"><span class="nh-flag" data-emoji="${flag}" aria-hidden="true">${FLAG[lang] || FLAG.en}</span><span class="nh-lc" aria-hidden="true">${ab}</span><span class="nh-caret" aria-hidden="true">▾</span></button>` +
            (langMenu ? `<div class="nh-lmenu" id="nh-lmenu" role="menu" aria-label="${esc(L('langH'))}">${LANG_LIST.map(k => `<button type="button" role="menuitemradio" aria-checked="${k === lang}" data-act="lang" data-k="${k}" lang="${LANG_BTN[k][1]}"><span class="nh-flag" aria-hidden="true">${FLAG[k]}</span><span>${esc(LANG_BTN[k][2])}</span>${k === lang ? '<span class="nh-on" aria-hidden="true">✓</span>' : ''}</button>`).join('')}</div>` : '') + `</div>`;
        const barTxt = lv === 'pending' ? `${msg('b_pending', lang)} · ${L('missing')} ${p.missing.join(', ')}` : `${msg(r.badge, lang)} · ${msg(r.title, lang)}${p.complete ? '' : ` (${L('partial')})`}`;
        const prog = [0, 1, 2, 3, 4].map(i => `<button type="button" class="nh-seg${i === S.step ? ' cur' : i < S.step ? ' done' : ''}" data-act="go" data-k="${i}" aria-label="${esc(t3(UI.steps[i], lang))}"${i === S.step ? ' aria-current="step"' : ''}></button>`).join('');
        return `<div class="nh-card" data-lang="${lang}">
            <div class="nh-head"><div class="nh-top"><b id="nh-title">${S.practice ? '🎓 ' + esc(L('pTitle')) : '🩺 ' + esc(L('title'))}</b>
                <button type="button" class="nh-ib" data-act="reset" title="${esc(L('restart'))}" aria-label="${esc(L('restart'))}">↻</button>
                <button type="button" class="nh-ib" data-act="close" aria-label="${esc(L('close'))}">✕</button></div>
                <div class="nh-subrow"><div class="nh-sub">${esc(S.practice ? L('pSub') + (S.solved ? ` · ✓ ${Object.values(S.solved).filter(Boolean).length} / ${CASES.length} ${L('solved')}` : '') : L('sub'))}</div>${sw}</div><div class="nh-prog">${prog}</div>
                <div class="nh-meta"><span>${esc(t3(UI.steps[S.step], lang))}</span><span>${S.step + 1} / 5</span></div></div>
            <div class="nh-body">${bodyHtml(S, lang)}</div>
            ${S.step < 4 ? `<button type="button" class="nh-bar ${lv}" data-act="go" data-k="4" aria-live="polite"><span>${esc(barTxt)}</span><span>${esc(L('view'))}</span></button>` : ''}
            <div class="nh-foot">${S.step > 0 ? `<button type="button" class="nh-nav" data-act="go" data-k="${S.step - 1}">${esc(L('prev'))}</button>` : ''}
                ${S.step < 4 ? `<button type="button" class="nh-nav next" data-act="go" data-k="${S.step + 1}">${esc(S.step === 3 ? L('seeRes') : L('next'))}</button>` : (S.practice ? `<button type="button" class="nh-nav next" data-act="nextcase">${esc(L('nextCase'))}</button>` : `<button type="button" class="nh-nav next" data-act="reset">${esc(L('restart'))}</button>`)}</div>
        </div>`;
    }

    // ---- state changes (pure on the given state) ----
    function act(S, a, g, k) {
        S.copied = '';
        if (a === 'go') {
            S.step = Math.max(0, Math.min(4, +k || 0));
            const c = S.practice && S.step === 4 && S.caseId && CASES.find(x => x.id === S.caseId);
            if (c && S.solved && progress(S).complete) S.solved[c.id] = compute(S).level === c.level;   // this session only, never saved; V101.592 only a complete answer is judged
        }
        else if (a === 'one') S[g] = S[g] === k ? '' : k;
        else if (a === 'multi') {
            S.none[g] = false;
            if (S[g].has(k)) S[g].delete(k);
            else { (EXCLUSIVE[g] || []).forEach(grp => { if (grp.includes(k)) grp.forEach(x => S[g].delete(x)); }); S[g].add(k); }
        } else if (a === 'none') { S.none[g] = !S.none[g]; if (S.none[g]) S[g].clear(); }
        else if (a === 'case' || a === 'nextcase') {
            const i = CASES.findIndex(x => x.id === S.caseId), id = a === 'nextcase' ? CASES[(i + 1) % CASES.length].id : (S.caseId === k ? '' : k);
            Object.assign(S, fresh(), { practice: S.practice, solved: S.solved, caseId: id });
        } else if (a === 'reset') Object.assign(S, fresh(), { practice: S.practice, solved: S.solved, caseId: S.practice ? S.caseId : '' });
        return S;
    }
    // pre-tick the NSAID of the Codex page the helper was opened from (adds; never wipes earlier answers)
    function preselect(S, genericName) {
        const hit = typeof NsaidCheck !== 'undefined' && NsaidCheck.groupOf ? NsaidCheck.groupOf(genericName) : null;
        const name = hit ? hit.drug : String(genericName || '');
        const o = NSAIDS.find(x => x[2] && x[2].toLowerCase() === name.toLowerCase());
        if (o) S.nsaids.add(o[0]);
        return o ? o[0] : '';
    }

    // ---- DOM controller (browser only) ----
    const ALLERGY_DRUGS = ['Ibuprofen', 'Diclofenac', 'Mefenamic acid', 'Naproxen', 'Piroxicam', 'Aspirin', 'Celecoxib'];
    let lastFocus = null, observer = null, eaaciDrug = '';
    const siteLang = () => { try { return window.uiLang ? window.uiLang() : 'en'; } catch (e) { return 'en'; } };
    // V101.592: TH / EN / KR in the helper header changes this window only. Kept in memory for the visit (never stored);
    // a later switch of the whole site's language wins again.
    let langOverride = '', lastSite = '';
    const docLang = () => langOverride || siteLang();
    function setLang(l) { langOverride = LANGS.includes(l) ? l : ''; lastSite = siteLang(); paint(); paintEaaci(); }
    function el() { return typeof document !== 'undefined' && document.getElementById('nh-sheet'); }
    function paint(focusQ) {
        const m = el(); if (!m) return;
        const scroller = m.querySelector('.nh-body'), y = scroller ? scroller.scrollTop : 0;
        m.innerHTML = html(cur, docLang());
        const b = m.querySelector('.nh-body'); if (b && !focusQ) b.scrollTop = y;
        if (focusQ) { const q = m.querySelector('#nh-q'); if (q) { q.setAttribute('tabindex', '-1'); q.focus({ preventScroll: true }); } }
    }
    function copy() {
        const box = el() && el().querySelector('.nh-soap'), text = soap(cur, docLang());
        const done = ok => { cur.copied = ok ? 'ok' : 'fail'; paint(); if (!ok) { const t = el() && el().querySelector('.nh-soap'); if (t) { t.focus(); t.select(); } } };
        const legacy = () => { try { const ta = box || document.createElement('textarea'); if (!box) { ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); } ta.focus(); ta.select(); const ok = document.execCommand('copy'); if (!box) ta.remove(); return ok; } catch (e) { return false; } };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => done(true), () => done(legacy()));
        else done(legacy());   // LINE / old WebViews: no async clipboard
    }
    function openEaaci() {
        let s = document.getElementById('nh-eaaci');
        if (!s) {
            s = document.createElement('div'); s.id = 'nh-eaaci'; s.className = 'lang-no-toggle'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', 'NSAID allergy (EAACI 2013)');
            s.addEventListener('click', e => {
                const b = e.target.closest('[data-ea]'); if (!b) return;
                if (b.dataset.ea === 'back') closeEaaci(); else { eaaciDrug = b.dataset.k; paintEaaci(); }
            });
            document.body.appendChild(s);
        }
        if (!eaaciDrug) { const first = NSAIDS.find(x => x[2] && cur.nsaids.has(x[0])); eaaciDrug = first ? first[2] : 'Ibuprofen'; }
        paintEaaci(); s.hidden = false; const back = s.querySelector('[data-ea="back"]'); if (back) back.focus();
    }
    function paintEaaci() {
        const s = document.getElementById('nh-eaaci'); if (!s) return; const lang = docLang();
        const card = (typeof NsaidCheck !== 'undefined' && NsaidCheck.cardHtml) ? NsaidCheck.cardHtml({ genericName: eaaciDrug }) : '';
        s.innerHTML = `<div class="nh-ea-in"><div class="nh-ea-h"><b>${esc(ui('eaaciH', lang))}</b><button type="button" class="nh-ib" data-ea="back" aria-label="${esc(ui('close', lang))}">✕</button></div>` +
            `<div class="nh-sh">${esc(ui('eaaciDrug', lang))}</div><div class="nh-chips">${ALLERGY_DRUGS.map(d => `<button type="button" class="nh-chip sm" data-ea="drug" data-k="${esc(d)}" aria-pressed="${d === eaaciDrug}">${d === eaaciDrug ? '✓ ' : ''}${esc(d)}</button>`).join('')}</div>` +
            `<div class="nh-ea-card">${card}</div><button type="button" class="nh-nav" data-ea="back">${esc(ui('eaaciBack', lang))}</button></div>`;
    }
    function closeEaaci() { const s = document.getElementById('nh-eaaci'); if (s) s.hidden = true; const b = el() && el().querySelector('[data-act="eaaci"]'); if (b) b.focus(); }
    function onClick(e) {
        const m = el(); if (!m) return;
        if (e.target === m) { close(); return; }   // tap on the dim backdrop
        const b = e.target.closest('[data-act]');
        if (langMenu && !(b && /^lang/.test(b.dataset.act))) { langMenu = false; if (!b || !m.contains(b)) { paint(); return; } }   // K84: a tap anywhere else closes the language list
        if (!b || !m.contains(b)) return;
        const a = b.dataset.act;
        if (a === 'close') return close();
        if (a === 'eaaci') return openEaaci();
        if (a === 'copy') return copy();
        if (a === 'langmenu') { langMenu = !langMenu; paint(); const f = el().querySelector(langMenu ? '.nh-lmenu [aria-checked="true"]' : '[data-act="langmenu"]'); if (f) f.focus({ preventScroll: true }); return; }   // K84: the chip opens / closes the list
        if (a === 'lang') { langMenu = false; setLang(b.dataset.k); const x = el().querySelector('[data-act="langmenu"]'); if (x) x.focus({ preventScroll: true }); return; }   // a pick closes the list; focus back on the chip
        const was = cur.step, g = b.dataset.g || '', k = b.dataset.k || ''; act(cur, a, g, k);
        const moved = a === 'go' && cur.step !== was || a === 'reset' || a === 'case' || a === 'nextcase';
        paint(moved);
        if (!moved) {   // keep keyboard focus on the chip that was pressed (the card is repainted)
            const same = [...m.querySelectorAll(`[data-act="${a}"]`)].find(x => (x.dataset.g || '') === g && (x.dataset.k || '') === k);
            if (same) same.focus({ preventScroll: true });
        }
    }
    function onKey(e) {
        if (e.key !== 'Escape') return;
        if (langMenu && el() && !el().hidden) { langMenu = false; paint(); const x = el().querySelector('[data-act="langmenu"]'); if (x) x.focus({ preventScroll: true }); return; }   // K84: Esc closes the language list first
        const ea = document.getElementById('nh-eaaci'), map = document.getElementById('nx-map');
        if (map && !map.hidden) return;   // the 7-group map closes first (its own ✕)
        if (ea && !ea.hidden) closeEaaci(); else if (el() && !el().hidden) close();
    }
    function open(genericName, practice) {
        if (typeof document === 'undefined') return;
        cur = practice === true ? pstate : state;
        let m = el();
        if (!m) {
            m = document.createElement('div'); m.id = 'nh-sheet'; m.className = 'lang-no-toggle'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'nh-title');
            m.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
            document.body.appendChild(m);
            if (typeof MutationObserver !== 'undefined') { observer = new MutationObserver(() => { const sl = siteLang(); if (sl !== lastSite) { lastSite = sl; langOverride = ''; } if (!m.hidden) { paint(); paintEaaci(); } }); observer.observe(document.body, { attributes: true, attributeFilter: ['class'] }); }
            // a drug on the 7-group map opens its Codex page: close the helper first (answers stay for next time)
            if (typeof NsaidCheck !== 'undefined' && typeof NsaidCheck.go === 'function' && !NsaidCheck.go._nh) {
                const go = NsaidCheck.go; NsaidCheck.go = function (id) { close(); closeEaaci(); return go.apply(this, arguments); }; NsaidCheck.go._nh = true;
            }
        }
        if (genericName && cur === state) preselect(state, genericName);
        m.classList.toggle('practice', cur === pstate);
        lastFocus = document.activeElement;
        m.hidden = false; document.body.classList.add('nh-open'); paint(true);
        const x = m.querySelector('[data-act="close"]'); if (x && !genericName) x.focus();
    }
    function close() {
        const m = el(); if (!m) return; m.hidden = true; langMenu = false; document.body.classList.remove('nh-open');
        const ea = document.getElementById('nh-eaaci'); if (ea) ea.hidden = true;
        if (lastFocus && lastFocus.focus && lastFocus.isConnected) lastFocus.focus();
    }

    // 🎮 Games door: the 5 practice cases (V101.591 — they left the Drug Codex helper)
    function openPractice() { open('', true); }
    if (typeof window !== 'undefined') { window.nsaidPracticeOpen = openPractice; window.nsaidPracticeClose = close; }
    return { PIC, WK, ORGAN, LANG_LIST, pstate, openPractice, get mode() { return cur === pstate ? 'practice' : 'live'; }, get lang() { return docLang(); }, setLang, progress, shown, LANGS, IND, DUR, CONTRA, COMORBID, COMEDS, NSAIDS, CASES, M, UI, compute, soap, html, act, preselect, fresh, state, msg, open, close, openEaaci, closeEaaci };
});
