# 4-week community pharmacy goal template (phase 1 of the faculty handbook plan)

Owner, 2026-12-23: phase 1 includes "แม่แบบเป้าหมาย 4 สัปดาห์" (a 4-week goal template). It reuses the existing **assigned goals** system (`public/assigned-goals.js`, collection `assigned_goals`). No new system and no change to the Firestore data shape.

Source: Siam University Faculty of Pharmacy professional practice handbook (community pharmacy), December 2026 edition. The faculty handbook comes first.

## What an assigned goal can hold today
- title (≤ 120 characters), group, recipients, start / end date (Bangkok)
- targets: only counts of 📚 Quiz, 📝 Journal (submitted daily journals) and 🩺 Case in the date range

So a week's topic goes in the **title**. The only countable targets are Journal and Case.

## The template: 5 goals for one group, from the rotation's first day D

| # | Title (TH · EN) | Dates | Targets |
|---|---|---|---|
| 1 | ส.1 ปฐมนิเทศ + กระบวนการคัดเลือกยา + บริการ · W1 orientation + drug selection + service | D to D+6 | 📝 Journal 5 |
| 2 | ส.2 บริหารจัดการยา (จัดซื้อ เก็บรักษา) + บริการ · W2 drug management (purchasing, storage) + service | D+7 to D+13 | 📝 Journal 5 |
| 3 | ส.3 บริการ + ข้อมูลยา / ส่งเสริมสุขภาพ · W3 service + drug information / health promotion | D+14 to D+20 | 📝 Journal 5 |
| 4 | ส.4 นำเสนอแนวคิดหรือสื่อพัฒนาระบบยา + ประเมิน + สรุป · W4 presentation + evaluation + wrap-up | D+21 to D+27 | 📝 Journal 5 |
| 5 | ปส.9 กรณีศึกษาอย่างน้อย 6 เคส · ปส.9 at least 6 case studies | D to D+27 | 🩺 Case 6 |

- Journal 5 a week = a daily log on each of 5 working days (handbook: 8 h a day, 40 h a week). **The owner must confirm this number**; the handbook does not state a weekly journal count.
- Case 6 = the handbook's "at least 6 cases" over the rotation.

## Who builds it
Creating goals is admin work (admin.html ▸ Create ▸ 🎯 Assigned goals). The "use the 4-week template" button belongs to HP-Claude-INT-ADMIN (admin PR, V102.x). The intern side needs no change: interns already see assigned goals in Schedule ▸ Goals.
