# 🚨 CODE ICH: Open the Box · กล่องฉุกเฉิน CODE ICH · 코드 ICH

Status: **draft PR #2749, V101.572 (provisional).** Owner 2026-12-20 via PO: "Ok" to build the prototype as a draft PR only, no merge, no deploy. Same day, owner "Ok" to apply the Claude Duet + Gemini Enterprise review (rev 1, below). Game 21 (LV.1, after 💊 Label Snap), solo (👤 1), opened in a full-screen sheet like 🫘 Kidney Rescue (#2738). Nothing is saved, no score is sent, no Firestore rule or Cloud Function is touched.

**Not yet pharmacist-reviewed.** Every screen (start, each station, the Smart Card, the debrief) shows `ร่างเพื่อการเรียนรู้ · ยังไม่ผ่านการตรวจโดยเภสัชกร · ห้ามใช้กับผู้ป่วยจริง` (EN `Educational draft · Not yet pharmacist-reviewed · Do not use for patient care`, KO `학습용 초안 · 약사 검수 전 · 실제 환자 적용 금지`), and the start and debrief pages show the disclaimer below. All patients are fictional.

## How it plays

- **Start:** title + tagline, rules, ▶ Open the box, the disclaimer (3 lines from the draft + "fictional patients"), the HUD time targets, references [1]–[8] (links open outside; [8] has no DOI).
- **7 stations a game**, 40 s each (time up = wrong), +10 for a right answer and up to +5 for speed. Each station shows its case, the HUD target(s) it belongs to, the scenario and the question; the choices are shuffled. After answering: ✓ / ✗ beside each choice, the explanation and its source line.
  1. Case 1 · BP Control (1 of 3, [1])
  2. Case 1 · Anticoagulant Reversal (1 of 4, [1])
  3. Case 1 · Rapid Access System (1 of 3; the 5 questions are an idea adapted from the ASHP ER pharmacist framework [7], not a list from it)
  4. Case 1 · Drug Prep & Admin: tick the 5 items, then ✓ Check (a 6th item is the "diluent without compatibility check" trap; the feedback names the trap: forgot Drug labels / unchecked diluent)
  5. Case 2 · Reversal & Thai Context (1 of 4, [1, 6])
  6. Case 3 · one of 3A Dabigatran / 3B Apixaban · Rivaroxaban · Edoxaban / 3C UFH · LMWH, picked at random each game (the same 4 reversal choices; source line = the Smart Card algorithm row, "full-page check with [1, 6] pending")
  7. Case 3 · Rapid Access when the drug is out of stock (source line: [7] · adapted from the ASHP framework)
- **📋 Smart Card** (top bar, any time; the clock keeps running): the 9 rows of the draft table with their status line. Rows without a checked number show the draft's placeholder (`[รอตรวจจากฉลากยา …]`) in amber. Esc or ✕ closes it (Esc closes the card first, then the sheet).
- **Debrief:** score, ✓ / ✗ per station, the evidence lines [2] [3] [4] [5] [8] with the note that [3] [4] [5] numbers still wait for the full-text check, the case 2 focus (AHA/ASA 2026 vs NCS/SCCM 2016), the HUD targets, the disclaimer again, references.
- **Languages:** TH (the draft, word for word) · EN · KO (translations, same numbers; KO shows "not yet checked by a native speaker"). The sheet opens in the site language; the page's TH · EN · KO buttons switch it. **UI rev 2:** only TH · EN are shown this round; a Korean site opens the game in EN; the KO text stays in the content block for later.
- **UI rev 2 (owner via PO, 2026-12-20 evening):** the screens look like the real ER and need less reading (kit picture on the start page, bedside monitor, neutral BP graphs, prep tray, clipboard Smart Card, debrief bars). Same content block, same lock. Details: [code-ich-ui.md](code-ich-ui.md).

## Content rules (from PO's message, 2026-12-20)

- The 3 cases, the 9-topic Smart Card, the debrief and references [1]–[8] come from the two attached files only (the draft is kept below word for word; the source table is [code-ich-sources.md](code-ich-sources.md)).
- BP target = AHA/ASA 2026 [1]: **SBP 130–140 mmHg within 30–60 min after starting the antihypertensive** (station 1: rapid, smooth and sustained). The HUD has it as its own line, apart from the Code ICH system metric (≤30 min after treatment starts). Mayo Clinic Arizona [3] appears only in the HUD note and the debrief, as its internal pilot: SBP >150 mmHg → time to START the drug ≤30 min after ICH is seen on CT (not the time to reach the target), target SBP 130–150 mmHg.
- No dose, rate, concentration or compatibility number that is not in the draft: those Smart Card rows keep the draft's `[รอตรวจ…]` text.
- Andexanet alfa is not named (the draft says to check Thai FDA registration and access first).
- Wrong choices not written in the draft were built only from the draft's own words: station 3 = incomplete subsets of the 5 questions; station 7 = "wait quietly" (the opposite of "ไม่รอเงียบ") and "cancel the reversal, wait for the drug the next day" (case 2's distractor); station 4's trap item = the draft's trap. Stations 4 and 7 show the source line "[7] · adapted from the ASHP framework"; the draft itself gives no reference for them.

## Files and tests

- `public/code-ich.html` — the game; the medical content sits between `/*CONTENT-BEGIN*/` and `/*CONTENT-END*/`.
- `public/code-ich-open.js` — the sheet (✕ Back bar, iframe, inert page behind, Esc, focus back); `christmas.js` lists `ichModal` (music pauses, no snow).
- `public/game-lock.js` (LV.1, after 💊, `SOLO`), `public/index.html` (3 doors: phone row `#sch-ich-btn`, PC section `#gs-ich`, PC 🎮 menu `#u-ich-chip`), `public/game-patch.json`, the intern guide LV table (+ PDFs rebuilt).
- `scripts/code-ich-qa.cjs` — I1 content lock (sha256 of the content block) + every number in it is in this file or the source table + the SBP / Mayo lines + the placeholders; I2 the doors; I3 the sheet in EN / TH / KO, ✕ / Esc / focus back; I4 a whole game (right / wrong / time-up / multi-select trap / all 3 sub-cases) and the debrief; I5 the Smart Card; I6 fit at 320 / 390 / 768 / 1024 × TH / EN / KO; I7 no network, no page error. `ICH_SHOTS=<dir>` saves screens.
- The game counts in the shared tests move from 20 to 21 (same edits as #2738; whichever of #2738 / this PR merges second moves them to 22).

## Rev 1 (2026-12-20, Claude Duet + Gemini Enterprise review, owner "Ok")

1. Case 2: the right answer says what to do now (bring in the multidisciplinary team, follow the hospital-approved pathway, no automatic swap or one-to-one dose); [6] = recommends 3F- or 4F-PCC over FFP and suggests 4F-PCC over 3F-PCC (the old "often given with FFP" line is gone).
2. Mayo [3]: time to START the drug ≤30 min after ICH on CT (not time to target), target SBP 130–150 mmHg, apart from AHA/ASA [1] 130–140 mmHg.
3. Station 1: "mild-to-moderate sICH within 6 h" in the scenario; "rapid, smooth and sustained"; new distractor "210 → 125 mmHg within 15 min".
4. HUD: two lines, the BP treatment target [1] and the Code ICH system metric.
5. Station 3: the 5 questions are an idea adapted from ASHP [7].
6. Disclaimer: [5] studied an ER pharmacist on duty, not a drug box; andexanet = check Thai FDA registration; [2] authors Li Q, Yakhkind A, Alexandrov AW, et al. (correction published later).
7. Banner + Thai name: `กล่องฉุกเฉิน CODE ICH`, the 3-language banner above.

## Open points for the owner

- Pharmacist review of the whole content and of the EN / KO wording; a native Korean check.
- Smart Card numbers (dosing by weight / INR, concentrations, rates, max dose, compatibility) wait for the label / hospital guideline check.
- PO's message asks for `[รอตรวจจากฉลากยา / แนวทาง รพ.]` in the dose / rate / compatibility rows; the game keeps the draft table's own wording per row (e.g. weight-based dosing `[รอตรวจจากฉลากยา / AHA/ASA 2026]`, infusion rate `[รอตรวจจากฉลากยา]`). Say if every row should read the same.
- The [3] [4] [5] numbers wait for the full-text (PDF) check (source table checklist).
- Score is not saved (no Top board); a later version could add one through the server like the other games.

---

## The draft (PO, 2026-12-20, rev 1, Shared Transfers code-ich-draft-cases.md), word for word

# CODE ICH: Open the Box — Draft 3 Cases & Smart Card (MVP)

> **สถานะ:** ร่างสำหรับออกแบบเกม `INTERN-PORT` (Standalone Sheet แบบเดียวกับ K64 Kidney Rescue)
> **ป้ายบังคับบนหน้าจอ:** `ร่างเพื่อการเรียนรู้ · ยังไม่ผ่านการตรวจโดยเภสัชกร · ห้ามใช้กับผู้ป่วยจริง`
> **ข้อมูลคนไข้:** ข้อมูลสมมติทั้งหมด (ไม่มีข้อมูลผู้ป่วยจริง)

## Disclaimer บังคับแสดงในหน้าเริ่มต้นและหน้าสรุป
- กล่อง CODE ICH Fast Track Medication Kit ในเกมนี้เป็นภาพจำลองและแนวคิดเพื่อการศึกษา มิใช่ชุดยามาตรฐานที่ AHA/ASA หรือ ASHP กำหนด
- รายการยา การจัดเก็บ และแนวทางทดแทน (เช่น 3F-PCC) ให้ปรับตามบริบท บัญชียา ข้อกำหนด และสิทธิการเบิกจ่ายของแต่ละโรงพยาบาล
- หลักฐานด้านระบบเร่งด่วน/เภสัชกร ER สนับสนุนการลดเวลาเข้าถึงยา [4, 5] *(งาน [5] ศึกษาการมีเภสัชกร ER ประจำ ไม่ใช่กล่องยาโดยตรง)* ยังไม่สามารถสรุปผลของการใช้กล่องยาเพียงอย่างเดียวต่ออัตราการเสียชีวิตหรือความพิการได้

---

## ตัวชี้วัดเวลา (HUD) ในเกม
- Door-to-Neuroimaging: **≤25 นาที** [1]
- Door-to-First Antihypertensive: **≤60 นาที** [1]
- Door-to-Anticoagulation Reversal: **≤60 นาที** [1]
- Door-to-Neurosurgical Consultation: **≤60 นาที** [1]
- เป้าหมายการรักษา BP (AHA/ASA 2026 [1]): **SBP 130–140 mmHg ภายใน 30–60 นาทีหลังเริ่มยาลดความดัน** *(mild-to-moderate sICH ที่มาภายใน 6 ชม., initial SBP 140–220 mmHg)*
- ตัวชี้วัดระบบ Code ICH: **≤30 นาทีหลังเริ่มรักษา** *(คนละช่วงเวลากับโปรโตคอลนำร่องภายในของ Mayo Clinic Arizona [3] ซึ่งนับเวลาเริ่มให้ยาหลังเห็น ICH บน CT และตั้งเป้า SBP 130–150 mmHg)*

---

## โครงสร้าง 3 เคส (ข้อมูลสมมติ)

### เคส 1: มาตรฐาน — Warfarin-associated ICH (ระดับเริ่มต้น)
- **สถานการณ์จำลอง:** ผู้ป่วย **mild-to-moderate sICH มาถึง ER ภายใน 6 ชม. หลังเริ่มมีอาการ**, ความดันโลหิตแรกรับ SBP อยู่ช่วง 140–220 mmHg, มีประวัติใช้ **Warfarin** และค่า **INR ≥ 2**
- **สถานีที่ 1 (BP Control):**
  - คำถาม: เป้าหมายการควบคุมความดันโลหิตในผู้ป่วยที่เหมาะสมคือข้อใด?
  - คำตอบถูก: **ลดเร็ว ราบเรียบ และคงที่ (rapid, smooth and sustained) ให้อยู่ช่วง SBP 130–140 mmHg ภายใน 30–60 นาทีหลังเริ่มยา หลีกเลี่ยงการลดความดันมากเกินไป** [1]
  - ตัวลวง: เร่งดริปลด SBP จาก 210 เหลือ 125 mmHg ภายใน 15 นาที / รอจนกว่าจะครบ 2 ชม. ค่อยเริ่มยา
  - ยาที่เตรียมในกล่อง: เลือก **Nicardipine IV** หรือ **Labetalol IV** โดยตรวจข้อห้ามใช้และโรคร่วมก่อนเลือก [1] *(เงื่อนไขข้อห้ามใช้รายตัวรอเติมหลังตรวจฉลากยา)*
- **สถานีที่ 2 (Anticoagulant Reversal):**
  - คำถาม: ยาแก้ฤทธิ์หลักสำหรับ Warfarin-associated ICH (INR ≥ 2) คือชุดใด?
  - คำตอบถูก: **4F-PCC ตามเกณฑ์ INR ร่วมกับ Vitamin K₁ 10 mg IV หลังให้ coagulation factor replacement** [1]
  - ตัวลวง: ให้ 4F-PCC อย่างเดียวไม่ให้ Vitamin K₁ / ให้ Protamine sulfate / ให้ Idarucizumab
- **สถานีที่ 3 (Rapid Access System — แนวคิดประยุกต์จากกรอบ ASHP [7]):**
  - คำถาม: ระบบ Rapid Access *(แนวคิดประยุกต์จากกรอบบทบาทเภสัชกร ER ของ ASHP [7])* ควรตอบคำถามสำคัญ 5 ข้อใดได้ทันที?
  - คำตอบถูก: ครบทั้ง 5 ข้อ — **ยาอยู่ที่ไหน, ติดต่อใคร, ต้องใช้เอกสารอะไร, เบิกด่วน 24 ชม. อย่างไร, ใช้เวลากี่นาทีถึงเตียงผู้ป่วย**
- **สถานีที่ 4 (Drug Prep & Admin):**
  - ภารกิจ: จัดอุปกรณ์ให้ครบ 5 รายการ — **IV infusion set, Syringes, Diluent ที่เข้ากันได้ตามผลิตภัณฑ์, Drug labels, Infusion pump ที่พร้อมใช้งาน**
  - กับดัก: ลืมติดฉลากยา (Drug labels) หรือเลือก Diluent โดยไม่ตรวจความเข้ากันได้

### เคส 2: บริบทโรงพยาบาลไทย — ไม่มี 4F-PCC พร้อมใช้ทันที (ระดับกลาง)
- **สถานการณ์จำลอง:** ผู้ป่วย Warfarin-associated ICH (INR ≥ 2) แต่ใน รพ. สมมติ **ไม่สามารถเข้าถึง 4F-PCC ได้ทันเวลา** มี **3F-PCC** อยู่ในคลัง
- **คำถามหลัก (Reversal & Thai Context):** ข้อใดคือแนวทางการจัดการที่ถูกต้องและปลอดภัยที่สุดเมื่อไม่มี 4F-PCC พร้อมใช้ทันที?
  - คำตอบถูก: **ประสานทีมสหสาขาวิชาชีพทันทีเพื่อดำเนินการตามแนวทางที่ รพ. อนุมัติ** (เช่น พิจารณา 3F-PCC ตามเกณฑ์/บัญชียา/ทะเบียนตำรับ/สิทธิเบิกจ่าย และวางแผนประสาน รพ. เครือข่าย) **โดยไม่ใช้ 3F-PCC ทดแทน 4F-PCC โดยอัตโนมัติหรือเทียบขนาดยากันโดยตรง** เพราะ 3F-PCC มี Factor VII ต่ำ [1, 6]
  - ตัวลวง:
    - ใช้ 3F-PCC แทน 4F-PCC ได้ทันทีในขนาดเดียวกันเป๊ะ
    - ยกเลิกการแก้ฤทธิ์ รอจนกว่าจะมี 4F-PCC ส่งมาในวันถัดไป
    - สลับไปใช้ Idarucizumab แทน 4F-PCC
- **จุดเน้น Debrief:** **AHA/ASA 2026 [1]** แนะนำ 4F-PCC เป็นหลัก ส่วน **NCS/SCCM 2016 [6]** แนะนำ 3F-PCC หรือ 4F-PCC เหนือ FFP และ *suggest* 4F-PCC เหนือ 3F-PCC

### เคส 3: ยาต้านการแข็งตัวของเลือดชนิดอื่น + ข้อจำกัดเวลา (ระดับท้าทาย)
- **รูปแบบ:** สุ่ม 1 ใน 3 สถานการณ์ย่อยต่อรอบ (เพื่อให้เล่นซ้ำได้ไม่จำเจ)
  - **3A (Dabigatran):** เลือก **Idarucizumab**
  - **3B (Apixaban / Rivaroxaban / Edoxaban):** พิจารณา **4F-PCC หรือ activated PCC (aPCC)** *(หมายเหตุ: ตัวเลือกจำเพาะรายประเทศเช่น andexanet alfa หากจะกล่าวถึง ให้เช็กทะเบียน อย. ไทยและการเข้าถึง)*
  - **3C (UFH / LMWH):** เลือก **Protamine sulfate** พร้อมระลึกว่า **แก้ฤทธิ์ LMWH ได้เพียงบางส่วน**
- **โจทย์เสริม Rapid Access:** กรณียาขาดคลัง ต้องเรียกใช้แผนสำรอง/ประสานโรงพยาบาลเครือข่ายทันที ไม่รอเงียบ

---

## โครงแม่แบบ Smart Card (ในกล่องยา)

ใช้ปุ่ม `📋 Smart Card` ให้ผู้เล่นกดเปิดตรวจระหว่างเล่นได้ 9 หัวข้อ (ตามโพสต์ต้นทาง):

| หัวข้อบน Smart Card | ข้อมูลร่างใน MVP | สถานะ |
|---|---|---|
| Drug selection algorithm | Warfarin → 4F-PCC + Vit K₁ 10 mg IV / Dabigatran → Idarucizumab / FXa-i → 4F-PCC หรือ aPCC / UFH·LMWH → Protamine (LMWH บางส่วน) | ยืนยันโครงสร้างจากโพสต์; รอตรวจเต็มหน้ากับ [1, 6] |
| Drug preparation & reconstitution | `[รอตรวจจากฉลากยา / Smart Card ของ รพ.]` | ยังไม่ใส่ตัวเลข |
| Standard concentration | `[รอตรวจจากฉลากยา / Smart Card ของ รพ.]` | ยังไม่ใส่ตัวเลข |
| Weight-based dosing | `[รอตรวจจากฉลากยา / AHA/ASA 2026]` | ยังไม่ใส่ตัวเลข |
| INR-based dosing (Warfarin) | เกณฑ์ใช้ 4F-PCC: INR ≥ 2 [1]; ตารางขนาดยา `[รอตรวจจากฉลากยา / แนวทาง รพ.]` | ยังไม่ใส่ตารางขนาดยา |
| Infusion rate & titration chart | เป้าหมาย SBP 130–140 mmHg (initial 140–220 mmHg) [1]; อัตราหยด `[รอตรวจจากฉลากยา]` | ยังไม่ใส่อัตราหยด |
| Maximum dose | `[รอตรวจจากฉลากยา]` | ยังไม่ใส่ตัวเลข |
| Stability & compatibility | ใช้ Diluent ตามความเข้ากันได้ของแต่ละผลิตภัณฑ์ `[รอตรวจจากฉลากยา]` | ยังไม่ใส่ตัวเลข |
| Monitoring & precautions | Smooth & sustained BP control, หลีกเลี่ยงการลดความดันมากเกินไป [1]; ติดตามอาการแทรกซ้อน | รอขยายรายละเอียด |

---

## ข้อความ Debrief หลังจบเกม (เชื่อมหลักฐานจริง)
- **Mayo Clinic Arizona (2026) [3]:** โปรโตคอลนำร่องภายใน (SBP >150 mmHg → **เวลาเริ่มให้ยา ≤30 นาทีหลังเห็น ICH บน CT** [ไม่ใช่เวลาถึงเป้า], เป้า SBP 130–150 mmHg) ทำได้ 92% (11/12) และ 100% (3/3); reversal ≤45 นาทีได้ 100% (2/2) *(จำนวนผู้ป่วยน้อย)*
- **Corio et al. (2018) [4]:** วาง 4F-PCC ใน ADC ที่ ED + เภสัชกรขับเคลื่อน → median time ลดจาก **70 → 35 นาที** (−50%, p=0.034)
- **Hutcheson et al. (2024) [5]:** มีเภสัชกร ER ร่วมดูแล → median time สู่ reversal agent ลดจาก **85 → 50 นาที** (−41%, p<0.01) *(ยังไม่พบความต่างมีนัยสำคัญด้าน hematoma expansion, LOS, mortality)*
- **Dunedin Hospital, NZ (2025) [8]:** ตัวอย่าง Fast-track PCC Kit สำหรับ ED และเฮลิคอปเตอร์ เข้าถึงได้ 24 ชม.
