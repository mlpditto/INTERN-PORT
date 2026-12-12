# 💊 Label Snap — ผลตรวจข้อเท็จจริงการ์ด 24 ใบ (draft v1)

ตรวจเมื่อ 12 ธ.ค. 2026 · ผู้ตรวจ 2 ค่าย: **Claude** (ตรวจเทียบแหล่งทางการที่เปิดอ่านจริงทุกลิงก์) + **GPT** (ChatGPT บัญชีเจ้าของ, โหมด Chat) · ทุกลิงก์ด้านล่างเปิดอ่านจริงเมื่อวันที่ตรวจ · ไม่มีใบใดต้อง **ตัด** — สำรับยังครบ 24

**สรุป: ผ่านทั้งสองค่าย 11 ใบ · แก้ถ้อยคำ (สองค่ายเห็นตรงกัน) 5 ใบ · สองค่ายเห็นไม่ตรงกัน → เภสัชกร/เจ้าของชี้ขาด 8 ใบ**

- ผ่าน: 2, 3, 4, 8, 9, 11, 13, 14, 17, 19, 24
- แก้ (เห็นตรงกัน): 5, 15, 18, 21, 22
- ชี้ขาดโดยเภสัชกร: 1, 6, 7, 10, 12, 16, 20, 23 (ส่วนใหญ่เป็นความละเอียดของถ้อยคำ ไม่ใช่ข้อมูลผิดอันตราย)

## ตารางรายใบ

| id | ข้อความเดิม (ฉลาก / บอกคนไข้) | ผล | ถ้อยคำที่เสนอ | แหล่งอ้างอิง (เปิดอ่านจริง) | โมเดลที่ตรวจและผล |
|---|---|---|---|---|---|
| 1 para-tab | ห้ามใช้เกิน 8 เม็ด/วัน · กินเมื่อไข้/ปวด ห่าง 4–6 ชม. ไม่เกิน 5 วัน | ชี้ขาด | คงเดิมได้ตามฉลากไทย หรือเพิ่มท้าย "ไม่กินซ้ำกับยาอื่นที่มีพาราเซตามอล" | [NHS paracetamol](https://www.nhs.uk/medicines/paracetamol-for-adults/) — "do not take more than 8 tablets…in 24 hours"; [ข่าวประกาศ สธ. ฉลากพาราฯ](https://mgronline.com/qol/detail/9550000141855) — "ไม่ควรใช้ยานี้ติดต่อกันเกิน 5 วัน" | Claude: ผ่าน (5 วันตรงฉลาก อย.; NHS เข้มกว่า = 3 วัน) · GPT: แก้ (เพิ่มเตือนยาซ้ำซ้อน + ไข้ไม่ลด 3 วันพบแพทย์) |
| 2 para-syr | ขนาดตามน้ำหนักเด็ก · ใช้อุปกรณ์ตวงที่ให้มา | ผ่าน | — (ดูข้อ S5: เสนอเติม "ยาน้ำลดไข้" กันกำกวมกับใบ 16) | [NHS paracetamol for children](https://www.nhs.uk/medicines/paracetamol-for-children/) — "always use the syringe or spoon that comes with it" | Claude: ผ่าน · GPT: ผ่าน |
| 3 ors | ผสมน้ำตามซอง · จิบบ่อย ใช้หมดใน 24 ชม. | ผ่าน | — | [บทความ ORS คณะเภสัชฯ มหิดล (PDF)](https://pharmacy.mahidol.ac.th/knowledge/files/0529.pdf) — "ไม่ควรเก็บน้ำเกลือแร่ที่ดื่มไม่หมดไว้เกิน 24 ชั่วโมง" | Claude: ผ่าน · GPT: ผ่าน |
| 4 cala | ใช้ภายนอก ห้ามรับประทาน · เขย่า ทาบาง เลี่ยงตา | ผ่าน | เนื้อหาถูก แต่ฉลากกำกวม (ดู S5): เสนอ "โลชั่นทาแก้คัน เขย่าขวดก่อนทา" | [SmPC Calamine Lotion BP (EMC)](https://www.medicines.org.uk/emc/product/1580/smpc) — "Shake the bottle thoroughly before use… For external use only… Avoid contact with eyes" | Claude: ผ่าน · GPT: ผ่าน (แต่ชี้ฉลากซ้ำกับใบ 13/19/20) |
| 5 antacid | เขย่าก่อนริน · เว้นห่างยาอื่นราว 2 ชม. | แก้ | "เว้นห่างจากยาอื่นประมาณ 2–4 ชั่วโมง เพราะลดการดูดซึมยาบางชนิด" | [NHS antacids](https://www.nhs.uk/medicines/antacids/) — "do not take other medicines within 2 to 4 hours of taking an antacid" | Claude: แก้ (2→2–4 ชม.) · GPT: แก้ (เหมือนกัน) |
| 6 eye-drop | หยอด 1–2 หยด · ปลายขวดอย่าแตะตา อายุจำกัดหลังเปิด | ชี้ขาด | ทางเลือก: "หยอดครั้งละ 1 หยด หรือตามสั่ง" + "จดวันที่เปิดใช้" (ทั่วไป 28 วัน) | [Moorfields NHS: how to use your eye drops](https://www.moorfields.nhs.uk/for-patients/information-hub/how-to-use-your-eye-drops) — "usually 28 days once the bottle is open…always check" | Claude: ผ่าน · GPT: แก้ (1 หยดพอ; วันหมดอายุบนขวด ≠ หลังเปิด) |
| 7 eye-oint | ป้ายตา · ตามัวชั่วคราว มักป้ายก่อนนอน | ชี้ขาด | ทางเลือก: เติม "รอจนมองชัดก่อนขับรถ" | [MedlinePlus eye ointment](https://medlineplus.gov/druginfo/meds/a613018.html) — "vision may be blurry for a short amount of time"; [NHS chloramphenicol](https://www.nhs.uk/medicines/chloramphenicol/how-and-when-to-use-chloramphenicol/) — "using eye ointment at bedtime" | Claude: ผ่าน (การ์ดใช้คำว่า "มัก" อยู่แล้ว) · GPT: แก้ (ไม่ใช่ทุกชนิดป้ายก่อนนอน) |
| 8 ear-drop | หยอดหู · อุ่นขวดในมือ เอียงศีรษะค้าง | ผ่าน | — | [MedlinePlus ear drops](https://medlineplus.gov/druginfo/meds/a601169.html) — "holding the container in the palm of your hand"; "Keep your ear tilted up for a few minutes" (หน้าปี 2010 — แหล่งเดียว) | Claude: ผ่าน · GPT: ผ่าน |
| 9 nasal-dec | ไม่เกิน 3 วันติด · ใช้นานคัดจมูกกลับหนักกว่าเดิม | ผ่าน | — (3 วัน = ฝั่งเข้มกว่า; NHS ให้ไม่เกิน 5 วัน — บันทึกให้เภสัชกรทราบ) | [MedlinePlus oxymetazoline](https://medlineplus.gov/druginfo/meds/a608026.html) — "Do not use…for longer than 3 days"; [NHS decongestants](https://www.nhs.uk/conditions/decongestants/) — "not…more than 5 days…make your blocked nose worse" | Claude: ผ่าน · GPT: ผ่าน |
| 10 nasal-ster | พ่นทุกวันต่อเนื่อง · ออกฤทธิ์เต็มที่หลังหลายวัน | ชี้ขาด | ทางเลือก: "หลายวันถึงหลายสัปดาห์" + ฉลากแก้กำกวมเป็น "พ่นจมูกทุกวันต่อเนื่อง" (S5) | [NHS fluticasone nasal](https://www.nhs.uk/medicines/fluticasone-nasal-spray-and-drops/) — "can take a few days to work, so keep using it" | Claude: ผ่าน (NHS ว่า "a few days") · GPT: แก้ (บางรายหลายสัปดาห์) |
| 11 inh-ster | บ้วนปากหลังใช้ · ใช้ทุกวันแม้ไม่มีอาการ | ผ่าน | — | [NHS beclometasone inhaler](https://www.nhs.uk/medicines/beclometasone-inhalers/how-and-when-to-use-beclometasone-inhalers) — "rinse your mouth with water after using your inhaler"; ผลข้างเคียง "oral thrush" | Claude: ผ่าน · GPT: ผ่าน (เสริม "บ้วนทิ้ง") |
| 12 inh-rel | พ่นเมื่อหอบ · เขย่า พกติดตัว ใช้บ่อยขึ้นพบแพทย์ | ชี้ขาด | ทางเลือก: เติม "ถ้าหอบรุนแรง/พ่นแล้วไม่ดีขึ้น ไปโรงพยาบาลทันที" | [NHS salbutamol](https://www.nhs.uk/medicines/salbutamol-inhaler/how-and-when-to-use-salbutamol-inhalers/) — "always shake the inhaler"; "always have your salbutamol inhaler with you" | Claude: ผ่าน · GPT: แก้ (เพิ่มกรณีฉุกเฉิน) |
| 13 supp | ยาเหน็บ ห้ามรับประทาน · ถ้านิ่มแช่เย็นก่อนแกะ | ผ่าน | — | [MedlinePlus rectal suppositories](https://medlineplus.gov/druginfo/meds/a601174.html) — "If the suppository is soft…place it in the refrigerator for a few minutes" | Claude: ผ่าน · GPT: ผ่าน |
| 14 vag-tab | สอดก่อนนอน · ใช้ครบตามวันแม้ดีขึ้น | ผ่าน | (เสริมได้: "ถ้า 7 วันไม่ดีขึ้นพบแพทย์") | [NHS clotrimazole](https://www.nhs.uk/medicines/clotrimazole/) — "use them at bedtime"; [MedlinePlus clotrimazole vaginal](https://medlineplus.gov/druginfo/meds/a682753.html) | Claude: ผ่าน · GPT: ผ่าน |
| 15 abx-cap | รับประทานติดต่อกันจนหมด · ไม่หยุดเอง ไม่แบ่งคนอื่น | แก้ | ฉลาก: "รับประทานติดต่อกันให้ครบตามที่แพทย์/เภสัชกรสั่ง" (NHS ปัจจุบันเน้น "ตามที่สั่ง" ไม่ใช่ "จนหมด") | [NHS amoxicillin](https://www.nhs.uk/medicines/amoxicillin/how-and-when-to-take-amoxicillin/) — "keep taking your medicine for as long as has been prescribed, even if you start to feel better" | Claude: แก้ถ้อยคำ · GPT: แก้ (ทิศเดียวกัน) |
| 16 abx-dry | เติมน้ำถึงขีด · เขย่าทุกครั้ง ใช้หมดภายในวันที่ระบุ | ชี้ขาด | ทางเลือก: "ใช้ให้ครบตามระยะรักษา และทิ้งยาที่เหลือเมื่อครบกำหนดหลังผสม (เช่น 14 วัน)" | [MedlinePlus amoxicillin](https://medlineplus.gov/druginfo/meds/a685001.html) — "Shake the suspension well before each use"; "Dispose of any unused liquid medication after 14 days" | Claude: ผ่าน · GPT: แก้ (คำว่า "ใช้ให้หมด" อาจเข้าใจผิดว่าต้องกินจนหมดขวด) |
| 17 cpm | อาจง่วงซึม · เลี่ยงขับรถ เครื่องจักร แอลกอฮอล์ | ผ่าน | — | [NHS chlorphenamine](https://www.nhs.uk/medicines/chlorphenamine-including-piriton/about-chlorphenamine/) — "drowsy antihistamine"; "Do not drink alcohol" | Claude: ผ่าน · GPT: ผ่าน |
| 18 nsaid | หลังอาหารทันที · ลดระคายกระเพาะ อุจจาระดำหยุดยาพบแพทย์ | แก้ | ฉลาก: "รับประทานพร้อมอาหารหรือหลังอาหาร" · บอกคนไข้: เพิ่ม "อาเจียนเป็นเลือด" เป็นสัญญาณอันตราย | [NHS ibuprofen](https://www.nhs.uk/medicines/ibuprofen-for-adults/) — "ideally with or after food"; "poo that's black, sticky and tar-like" | Claude: แก้เล็กน้อย ("ทันที" เข้มกว่าแหล่ง) · GPT: แก้ (ทิศเดียวกัน) |
| 19 ster-cream | ทาบางเฉพาะที่ · ไม่นาน/กว้างเกิน โดยเฉพาะหน้า | ผ่าน | (S5: เสนอฉลากใหม่ "ทาบาง ๆ ไม่เกิน 7 วันติดต่อกัน" กันกำกวมกับใบ 20) | [NHS hydrocortisone for skin](https://www.nhs.uk/medicines/hydrocortisone-for-skin/how-and-when-to-use-hydrocortisone-for-skin) — "thin layer"; "not…more than 7 days"; "do not use it on your face…without talking to a pharmacist" | Claude: ผ่าน · GPT: ผ่าน |
| 20 fung-cream | ทาต่อหลังผื่นหาย · หยุดเร็วเชื้อรากลับ | ชี้ขาด | ทางเลือก: "ทาต่ออย่างน้อย 2 สัปดาห์หลังผื่นหาย (ตามชนิดยา)" | [NHS clotrimazole cream](https://www.nhs.uk/medicines/clotrimazole/how-and-when-to-use-clotrimazole-cream-spray-and-solution) — "for at least 2 weeks after the fungal infection has cleared up" | Claude: ผ่าน (ตรง NHS clotrimazole) · GPT: แก้ (ยาต้านเชื้อราบางชนิดนับตามคอร์ส ไม่ใช่หลังผื่นหาย) |
| 21 lozenge | อมช้า ๆ ห้ามเคี้ยว · ไม่ดื่มน้ำ/กินทันทีหลังอม | แก้ | บอกคนไข้: "อมจนละลายหมด ถ้าเป็นชนิดมียาชา เลี่ยงเคี้ยวอาหารจนกว่าอาการชาจะหาย" (ข้อห้ามดื่มน้ำ ไม่มีแหล่งรองรับ) | [SmPC Strepsils (EMC)](https://www.medicines.org.uk/emc/product/5638/smpc) — "To be dissolved slowly in the mouth"; [Cleveland Clinic benzocaine lozenges](https://my.clevelandclinic.org/health/drugs/20593-benzocaine-lozenges) — "do not chew gum or food until the numbness wears off" | Claude: แก้ · GPT: แก้ (เหมือนกัน) |
| 22 ntg | อมใต้ลิ้น ขวดสีชาเดิม · ปิดฝาแน่น ไม่ดีขึ้นโทร 1669 | แก้ | บอกคนไข้: "ปิดฝาแน่น นั่งพักก่อนอม ถ้าอมเม็ดแรกแล้ว 5 นาทีไม่ดีขึ้นหรือแย่ลง โทร 1669 ทันที" (คำว่า "สีชา" แหล่งที่เปิดระบุแค่ "ภาชนะเดิม ปิดแน่น") | [MedlinePlus nitroglycerin sublingual](https://medlineplus.gov/druginfo/meds/a601086.html) — "Keep this medication in the container it came in, tightly closed"; "Call for emergency medical help right away if your chest pain has not gone away completely" | Claude: แก้ (เพิ่มจังหวะ 5 นาที) · GPT: แก้ (เหมือนกัน + ไม่ต้องรอครบ 3 เม็ด) |
| 23 insulin | ก่อนเปิดเก็บตู้เย็น ห้ามแช่แข็ง · เปิดแล้วอุณหภูมิห้องตามวันที่ เปลี่ยนเข็มทุกครั้ง | ชี้ขาด | ทางเลือก: เติม "เลี่ยงความร้อนและแสงแดด" (อากาศไทยร้อนกว่าช่วง "room temp" ของฉลากฝรั่ง) | [MedlinePlus human insulin](https://medlineplus.gov/druginfo/meds/a682611.html) — "Store unopened…in the refrigerator"; "Never allow…to freeze"; "Never reuse needles" | Claude: ผ่าน · GPT: แก้ (เตือนความร้อนเมืองไทย) |
| 24 effer | ละลายน้ำก่อนดื่ม ห้ามกลืนทั้งเม็ด · รอละลายหมด | ผ่าน | — | [SmPC Paracetamol effervescent (EMC)](https://www.medicines.org.uk/emc/product/10240/smpc) — "allow to dissolve completely before swallowing" | Claude: ผ่าน · GPT: ผ่าน |

## การตรวจความกำกวมของฉลาก (กฎ S5 — หนึ่งฉลากชี้การ์ดเดียว)

ข้อความฉลากตามตัวอักษรไม่มีใบไหนซ้ำกันตรง ๆ แต่เมื่อเล่นจริง (ผู้เล่นเห็นเฉพาะข้อความฉลาก) มี 5 จุดที่ฉลากหนึ่งอาจ "ใช้ได้" กับการ์ดอื่นบนกระดาน — ทั้งสองค่ายเห็นตรงกันว่าควรแก้:

1. **ใบ 4** "ยาใช้ภายนอก ห้ามรับประทาน" ใช้ได้กับใบ 19, 20 ด้วย → เสนอ "โลชั่นทาแก้คัน เขย่าขวดก่อนทา"
2. **ใบ 10** "พ่นทุกวันต่อเนื่อง" ใช้ได้กับใบ 11 ด้วย → เสนอ "พ่นจมูกทุกวันต่อเนื่อง"
3. **ใบ 15** "รับประทานติดต่อกันจนหมด" ใช้ได้กับใบ 16 ด้วย → เสนอ "แคปซูล: รับประทานติดต่อกันให้ครบตามสั่ง"
4. **ใบ 2** "ขนาดยาตามน้ำหนักตัวเด็ก" ใช้ได้กับใบ 16 (ยาน้ำปฏิชีวนะเด็กก็คิดตามน้ำหนัก) → เสนอ "ยาน้ำลดไข้เด็ก: ขนาดตามน้ำหนักตัว"
5. **ใบ 19** "ทาบาง ๆ เฉพาะบริเวณที่เป็น" ใช้ได้กับใบ 20 ด้วย (คู่ Hard อยู่ติดกัน) → เสนอ "ทาบาง ๆ ไม่เกิน 7 วันติดต่อกัน"

ข้อเสนอเชิงกลไกจากผู้ตรวจค่ายที่สอง: ถ้าแก้ฉลากไม่หมด ไม่ควรหักคะแนนผู้เล่นที่จับคู่ "ถูกทางเภสัชกรรมแต่ไม่ตรงเฉลย" — ทางที่ง่ายกว่าคือแก้ฉลากให้จำเพาะ (ตามข้อ 1–5)

## รายการที่ต้องให้เภสัชกร/เจ้าของชี้ขาด

| ประเด็น | ทางเลือก |
|---|---|
| ใบ 1: ระยะใช้ต่อเนื่องพาราฯ | ฉลาก อย. ไทย = 5 วัน vs NHS = 3 วัน (การ์ดใช้ 5 วัน ถูกตามบริบทไทย) |
| ใบ 6: จำนวนหยด | "1–2 หยด" (ปฏิบัติทั่วไป) vs "1 หยดพอ" (GPT อ้างแนวทางโรงพยาบาลตา) |
| ใบ 7, 10, 12, 16, 20, 23 | สองค่ายเห็นไม่ตรงกันเรื่องความละเอียดของถ้อยคำ (ดูตาราง — ไม่มีข้อไหนเป็นข้อมูลผิดอันตราย) |
| ใบ 9: 3 วัน vs 5 วัน | การ์ดใช้ 3 วัน (ฝั่งเข้ม ปลอดภัยกว่า) — ยืนยันตามนี้ได้ |
| ใบ 21, 22: ถ้อยคำสุดท้าย | เสนอไว้ในตารางแล้ว ขอเภสัชกรเคาะ |

## หมายเหตุวิธีตรวจ

- แหล่งทุกลิงก์ถูกเปิดอ่านจริงเมื่อ 12 ธ.ค. 2026 โดยฝั่ง Claude; คำในเครื่องหมายคำพูดคัดตรงจากหน้า
- ใบ 8 อ้างแหล่งเดียว (MedlinePlus ปี 2010) — เนื้อหายังเป็นหน้า live ปัจจุบัน
- ความเห็น GPT มาจากความรู้ของโมเดล ไม่ใช่แหล่งอ้างอิง ใช้เป็นตัวชี้จุดที่ควรตรวจ/ปรับเท่านั้น ข้อที่ GPT เห็นต่าง ได้จัดเป็น "ชี้ขาด" ทั้งหมด
- ไม่ใช้ API เสียเงิน (ค้นเว็บ + ChatGPT บัญชีเจ้าของในเบราว์เซอร์เท่านั้น) · ไม่มีข้อมูลผู้ป่วย/ร้านในงานนี้
