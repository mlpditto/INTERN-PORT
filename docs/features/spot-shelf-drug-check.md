# ผลตรวจข้อเท็จจริงข้อมูลยา — เกม 🪞 Spot หมวด 💊 Shelf (spot-scene.js บรรทัด 16–40)
ตรวจโดย CC-Seek 2026-12-07 · 2 โมเดล 2 บริษัท: Claude (Anthropic, ตรวจกับ ISMP PDF จริง + EMC/dm+d/PubMed) × GPT-6.2 (OpenAI, ผ่านบัญชี ChatGPT เจ้าของ อ้าง DailyMed/EMC/อย.) · **ผลสองโมเดลตรงกันทุกข้อ ไม่มีข้อขัดแย้งที่ต้องส่งเจ้าของชี้ขาด**

## แหล่งหลัก
- ISMP List of Confused Drug Names (PDF 2023/2024, โหลดตรวจจริง): https://www.ismp.org/system/files/resources/2023-07/ISMP_ConfusedDrugNames_2023.pdf และสำเนา ECRI: https://online.ecri.org/hubfs/ISMP/Resources/ISMP_ConfusedDrugNames.pdf · Tall Man: https://online.ecri.org/hubfs/ISMP/Resources/ISMP_Look-Alike_Tallman_Letters.pdf
- DailyMed (ฉลากสหรัฐ): https://dailymed.nlm.nih.gov · EMC อังกฤษ: https://www.medicines.org.uk/emc · ทะเบียนยาไทย: https://pertento.fda.moph.go.th/FDA_SEARCH_DRUG/SEARCH_DRUG/frm_search_drug.aspx

## 1) ความแรงต่อเม็ด (26 รายการ)
| ยา | ความแรงในเกม | ผล | หมายเหตุ/ค่าที่ควรแก้ |
|---|---|---|---|
| Amlodipine | 5/10 | ผ่าน | มาตรฐานสากล+ไทย |
| Losartan | 50/100 | ผ่าน | |
| Simvastatin | 10/20/40 | ผ่าน | |
| Atorvastatin | 10/20/40 | ผ่าน | |
| Omeprazole | 20/40 | ผ่าน* | จริงเป็น "แคปซูล" ไม่ใช่เม็ด — ถ้าเกมแสดงคำว่า tablet ควรแก้ |
| Paracetamol | 325/500 | ผ่าน | 325 มีจริงสหรัฐ+ทะเบียนไทย (ndi.fda.moph.go.th); อังกฤษใช้ 500 |
| Ibuprofen | 200/400 | ผ่าน | |
| Warfarin | 2/3/5 | ผ่าน | ครบทั้งสามในสหรัฐ; ไทยมี 2/3/5 ใช้จริง (เอกสารจัดซื้อยืนยัน 2,3) |
| Enalapril | 5/20 | ผ่าน | |
| Atenolol | 25/50/100 | ผ่าน | |
| Cetirizine | 10 | ผ่าน | |
| Amoxicillin | 250/500 | ผ่าน* | จริงเป็นแคปซูล |
| hydrALAZINE | 25/50 | ผ่าน | |
| hydrOXYzine | 10/25 | ผ่าน | |
| glipiZIDE | 5/10 | ผ่าน* | 10 mg มีในสหรัฐ; ไทย/อังกฤษทั่วไปคือ 5 mg |
| glyBURIDE | 2.5/5 | ผ่าน | (ไทย/อังกฤษใช้ชื่อ glibenclamide) |
| predniSONE | 5/20 | ผ่าน | สหรัฐ |
| prednisoLONE | 5/20 | ผ่าน* | 20 mg มีจริงอังกฤษ/ยุโรป (dm+d: openprescribing.net/dmd/amp/39888311000001108); ไทยมาตรฐานคือ 5 mg |
| traMADol | 50 | ผ่าน | |
| traZODone | 50/100 | ผ่าน | |
| ALPRAZolam | 0.25/0.5 | ผ่าน | |
| LORazepam | 0.5/1 | ผ่าน | |
| risperiDONE | 1/2 | ผ่าน | |
| rOPINIRole | 0.25/1 | ผ่าน | |
| metFORMIN | 500/850 | ผ่าน | |
| metroNIDAZOLE | 200/500 | ผ่าน* | 200 = อังกฤษ (EMC SmPC) + ไทย; 500 = สหรัฐ/อังกฤษ; **เม็ด 500 ของไทยยืนยันไม่ได้** — ถ้าอิงชั้นยาไทยล้วน ชุด 200/400 จะสมจริงกว่า |
สรุป: ไม่มีความแรงที่ "ไม่มีขายจริง" แต่ 5 รายการ (*) ควรให้เภสัชกรเลือกว่าจะอิงบริบทไทยหรือสากล

## 2) วิธีใช้บนฉลาก
ผ่านตามแนวทางทั่วไป 23/26: amlodipine 1×, losartan 1×, simvastatin 1× hs, omeprazole 1× ac, paracetamol q6h prn, ibuprofen 3× pc, warfarin 1× hs (หลักจริงคือ "เวลาเดิมทุกวัน มักเลือกเย็น"), enalapril 2×, atenolol 1×, cetirizine 1× hs, amoxicillin 3× pc (จริง ๆ อาหารไม่จำเป็น แต่ไม่ผิด), hydralazine 3×, hydroxyzine 3× prn, glipizide 1× ac เช้า (ตรงฉลาก IR: 30 นาทีก่อนอาหาร), prednisone/prednisolone 1× pc เช้า, tramadol 3× prn, trazodone 1× hs, lorazepam 1× hs, risperidone 1× hs, ropinirole 1× hs (ตรงฉลาก RLS: 1–3 ชม.ก่อนนอน), metformin 2× pc (IR), metronidazole 3× pc

ควรปรับ 3 รายการ:
| ยา | ในเกม | ประเด็น | ข้อเสนอ |
|---|---|---|---|
| Atorvastatin | 1× hs | ฉลากให้กินเวลาใดก็ได้ของวัน (ต่างจาก simvastatin) — hs ไม่ผิดแต่สอนให้เข้าใจผิดว่า "ต้อง" ก่อนนอน | เปลี่ยนเป็น "วันละ 1 ครั้ง เวลาเดิมทุกวัน" |
| glyBURIDE | 1× ac | ฉลากสหรัฐ (DiaBeta/glyburide): "ให้**พร้อม**อาหารเช้าหรือมื้อหลักมื้อแรก" ไม่ใช่ก่อนอาหาร (ต่างจาก glipizide IR ที่ ac ถูก) | เปลี่ยนเป็น "พร้อมอาหารเช้า" และปรับกฎ hazard ข้อ sulfonylurea ให้สอดคล้อง |
| ALPRAZolam | 1× hs | ฉลากสหรัฐเริ่มแบบ 3×/วัน (anxiety/panic); 1× hs เป็นการสั่งเฉพาะราย | ยอมรับได้ในเกม แต่ถ้าจะเคร่งฉลากใช้ "ตามแพทย์สั่ง" หรือสลับเป็น 3× |

## 3) LASA + Tall Man — **ผ่าน 7/7 เป๊ะ**
ทุกคู่อยู่ใน ISMP List of Confused Drug Names จริง และตัวพิมพ์ Tall Man ตรงกับไฟล์ ISMP ทุกตัวอักษร: hydrALAZINE↔hydrOXYzine · glipiZIDE↔glyBURIDE · predniSONE↔prednisoLONE · traMADol↔traZODone · ALPRAZolam↔LORazepam · risperiDONE↔rOPINIRole · metFORMIN↔metroNIDAZOLE (ตรวจจาก PDF จริงทั้งสองไฟล์ + GPT ยืนยันอิสระ 7/7)

## 4) กลุ่มอันตราย ⚠️
- เพิ่มความถี่ยาเสี่ยงสูง (warfarin, glipizide, glyburide, alprazolam, lorazepam, tramadol) = อันตราย → **ผ่าน** สมเหตุสมผล
- ยาง่วงย้ายไปเช้า (hydroxyzine, trazodone, alprazolam, lorazepam, risperidone) = อันตราย → **ผ่าน** และ risperidone นับว่าง่วงถูกแล้ว (ฉลาก RISPERDAL ระบุ somnolence)
- sulfonylurea ออกจาก ac = อันตราย → **ผ่านสำหรับ glipizide**; สำหรับ glyburide ดูข้อ 2 (ฉลากจริงคือพร้อมมื้อแรก)
- **ไม่ผ่าน 1 จุด — คู่ LASA "ต่างกลุ่มยา":** เกมยกเว้นเฉพาะ prednisone/prednisolone และ alprazolam/lorazepam แต่ **glipiZIDE↔glyBURIDE เป็น sulfonylurea กลุ่มเดียวกัน** ต้องเพิ่มเข้าข้อยกเว้นด้วย (คู่ต่างกลุ่มจริงมี 4 คู่: hydralazine/hydroxyzine, tramadol/trazodone, risperidone/ropinirole, metformin/metronidazole)
- ควรเพิ่ม (ข้อเสนอทั้งสองโมเดล): rOPINIRole เข้ากลุ่มง่วง — ฉลากเตือน somnolence/หลับกะทันหัน (sudden sleep onset) และเป็นยา hs ตามข้อบ่งใช้ RLS อยู่แล้ว · (เสริม) hydroxyzine มีประเด็น QT ใช้เป็นเนื้อหาสอนเพิ่มได้

## รายการให้เภสัชกร (เจ้าของ) ดูด้วยตา
ไม่ผ่าน/มีเงื่อนไข: glipiZIDE↔glyBURIDE ในกฎต่างกลุ่ม (ต้องแก้) · glyburide ac · atorvastatin hs · alprazolam 1× hs · metronidazole 500 (บริบทไทย) · prednisolone 20 (บริบทไทย) · glipizide 10 (บริบทไทย)
สุ่มจากที่ผ่านเพื่อ QC: warfarin 2/3/5 + hs · ropinirole 0.25/1 hs · omeprazole ac · tramadol 3× prn

## ขีดจำกัดการตรวจ
- ทะเบียน อย. ไทยรายตำรับยังไม่ได้เปิดตรวจทีละตัว (ระบบ pertento ค้นรายตัวช้า) — ความแรง "บริบทไทย" อิงฐานความรู้+เอกสารจัดซื้อที่ GPT พบ ควรให้เภสัชกรยืนยันขั้นสุดท้ายตามหมายเหตุในโค้ด
- ตรวจ 2 บริษัทโมเดล (Anthropic+OpenAI) ตามกติกา; ไม่มีข้อที่สองโมเดลเห็นไม่ตรงกัน จึงไม่มีประเด็นต้องส่งชี้ขาด
