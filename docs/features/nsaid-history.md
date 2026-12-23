# 🩺 NSAID history-taking helper (intern Drug Codex)

V101.590 · owner pick Q1-A · V101.591 follow-up (owner Q1-A: AI icons, no snow over the popup, practice moved to 🎮 Games) · V101.592 (owner: "ขอ version ภาษาไทยด้วย"): TH / EN / KR switch in the window, ⚪ not fully assessed until every step is answered (Option A placement, EN / TH / KR) · mockup `intern-port-mockups/nsaid-history-helper-ux-v2.html`
(reviewed by HP-GPT-UXUI, Claude Duet, Gemini Carbon). Status: **Draft — the clinical rules need a pharmacist's sign-off before merge.**

**V101.614 owner decision on the topical term (2026-12-23 via PO, #2762 item 5: "ยาทาเฉพาะที่ (topical NSAID) (Recommended)").** In Thai the first mention on a screen reads "ยาทาเฉพาะที่ (topical NSAID)": the safer-option line is now "Paracetamol (ขนาดเหมาะสม) หรือยาทาเฉพาะที่ (topical NSAID) (ยังระวังในผู้แพ้ข้ามกลุ่ม / ครรภ์ ≥ 30 สัปดาห์)" (the only Thai line with the term; the SOAP note copies the same line). EN "a topical NSAID" and KR "외용 NSAID" already match, unchanged. The step 4 chip "เจล / แผ่นแปะ (ทา)" · "Gel / patch (topical)" · "겔·패치 (외용)" names the form, not this term, unchanged. Number moved from V101.606 to V101.614 (production reached V101.611; 612 / 613 are taken).

**V101.606 K84 3-language review (OB-MAC: macOS OCR + Claude on the Mac checked 5 pictures; language only; Draft PR #2762, number moved from V101.596 because production is on V101.602).** Thai wording only, numbers and drug meaning unchanged: "wk" → "สัปดาห์" in every Thai line (step 2 pregnancy chips, result titles, avoid / caution / safer-option lines, case 2 label and answer); "Aspirin ขนาดต่ำ" → "แอสไพรินขนาดต่ำ" (and "Aspirin ชนิดไม่เคลือบ" → "แอสไพรินชนิดไม่เคลือบ" in the same sentence); the ≥ 30 wk avoid line reads "ห้ามใช้ NSAIDs เมื่ออายุครรภ์ ≥ 30 สัปดาห์ (เสี่ยงที่ ductus arteriosus ของทารกจะปิดก่อนกำหนด)". Header note, one meaning in 3 languages and true to the helper (it saves nothing: no device storage, no database, no network; text leaves only when the user taps copy): "ไม่บันทึกข้อมูลผู้ป่วย" · "no patient data saved" · "환자 정보 저장 안 함". Korean: the card uses `word-break: keep-all` (+ `overflow-wrap: break-word`), so lines break between words; `nsaid-history-qa` checks no Korean word is split on step 2 and the ≥ 30 wk result at 320 / 390. Not changed: "ค่าเตือน" and "ชั้น" were OCR misreads, the code already says "คำเตือน" and "ขั้น"; "ยาทาเฉพาะที่" (EN / KR say topical NSAID) is drug content with no checked source for the wording, left for the owner; the short chip second line "ห้ามใช้ เสี่ยง ductus ปิดก่อนกำหนด" and other lone "Aspirin" words are unchanged.

**K84 v3 (owner 2026-12-23 via PO; Draft PR #2762).** (1) The language chip goes back to ONE cycling chip, **flag only**, like the app's toggle: a tap goes EN → KR → TH → EN, the language name stays in aria-label / title; the list menu of K84 point (1) below is gone. (2) The step-2 bar reads **2 · ข้อห้าม/ข้อควรระวัง** / 2 · Contraindications & cautions / 2 · 금기·주의, to match its question. (3) "Asthma only" second line and its warning say **NSAIDs หรือแอสไพริน** / an NSAID or aspirin / NSAID 또는 아스피린 instead of "painkiller". (4) The 🔴 result title is split: **ตั้งครรภ์ ≥ 30 wk** (Pregnant ≥ 30 weeks / 임신 30주 이상) and **ตั้งครรภ์ 20–29 wk** (Pregnant 20–29 weeks / 임신 20–29주); before, both ranges read "≥ 20 wk". Rules, levels, numbers and the other result / SOAP lines are unchanged.

**V101.596 K84 (owner, a pharmacist, 2026-12-23 via PO: "A แก้ตามนี้ทั้งหมด" + "A แก้ 3 จุดตามคำนี้"; Draft PR #2762).** (1) The header has ONE language chip: flag + **TH / EN / KR** + ▾; a tap opens a list **ไทย / English / 한국어** (✓ on the one in use, rows ≥ 44 px); a pick switches this window and closes the list, Esc or a tap elsewhere closes it, focus goes back to the chip. (2) Step 2: 7 picture chips (Gemini art, no text); the 3 pregnancy chips share **one** picture with their weeks on it (<20 · 20–29 · ≥30, HTML text); every second line is always shown; chips in a row share one height and the ✓ takes no room, so a pick moves nothing; "ริดสีดวงจมูก" never breaks. (3) Step 3: the 9 chips sit under 5 organ icons (Gemini art, no text): GI · kidney (eGFR < 30, eGFR 30–59, dehydration) · heart and vessels (MI / stroke / CABG, CHF, BP) · liver · age ≥ 65. Step 4 has no pictures. (4) Three wording edits, TH / EN / KR, rules and numbers unchanged: step 2 question "มีข้อห้ามหรือข้อควรระวังหรือไม่?" · Any contraindication or caution? · 금기 또는 주의 사항이 있나요?; < 20 wk second line "อายุครรภ์ก่อน 20 สัปดาห์" · Before 20 weeks of pregnancy · 임신 20주 전; NSAID-reaction second line "เคยผื่น / หอบ / บวม หลังใช้ NSAIDs หรือแอสไพริน" · Rash, wheeze or swelling after an NSAID or aspirin · NSAID 또는 아스피린 사용 후 발진·천명·부종. Left for the owner (same words elsewhere): the step bar "2 · ข้อห้ามเด็ดขาด", the asthma-only line "ยังไม่เคยหอบจากยาแก้ปวด", and ≥ 30 wk showing the result title "ตั้งครรภ์ ≥ 20 wk" (one title for both ranges).

## How to get to it (user POV)

- Intern: home ▸ DD Codex ▸ **🩺 History / ซักประวัติ / 문진** next to 🧪 in the search row.
  On a phone where the 🧠 PK-deck button is also in the row, 🩺 shows as an icon (its name stays in the tooltip and screen-reader label).
- On any NSAID page (the 7 EAACI groups): **🩺 NSAID history before dispensing →** at the bottom of the ⚠️ NSAID allergy section opens the helper with that drug ticked.

## What it does

A 5-step popup (bottom sheet on phones, centred card from 600 px):

1. Indication (incl. fever / suspected dengue) and duration. V101.591: the 5 indication chips carry the owner's AI icons
   (`public/assets/nsaid-history/*.webp`, 128 px, ~1 kB each, shown at 40 px in a 10 px rounded frame, 2 columns; decorative, `alt=""`)
2. Contraindications: past NSAID reaction, asthma + nasal polyps, asthma only, pregnancy < 20 / 20–29 / ≥ 30 wk (one choice), breastfeeding.
   **↗ ⚠️ NSAID allergy?** opens the existing EAACI card (`nsaid-check.js`) in a sheet over the helper; the answers stay.
3. Comorbidities: past GI ulcer / bleed, age ≥ 65, eGFR < 30 or 30–59 (one choice), dehydration, MI / stroke / CABG, CHF, uncontrolled BP, cirrhosis / ascites
4. Co-medicines (warfarin / DOAC, antiplatelet / low-dose aspirin, steroid / SSRI, ACEi / ARB, diuretic, methotrexate / lithium, TDF / ciclosporin / tacrolimus) and the NSAIDs taken or asked for (oral vs topical kept apart; "unlabelled mix / unknown" = red at once)
5. Traffic-light result (🔴 / 🟡 / 🟢) with ⛔ avoid · ⚠️ caution · ✅ safer options · 🏥 refer, 🚨 red flags, and a full SOAP note (📋 copy, "Copied ✓", LINE WebView fallback: the note box is selected for a long-press copy)

A live triage bar under steps 1–4 shows the current colour and reason; tapping it jumps to step 5.

**V101.592 language switch.** The helper header has **TH | EN | KR** (each ≥ 44 px, `aria-pressed`, `lang` th / en / ko). It changes this window
only (live helper and 🎮 NSAID Triage), keeps the step and every answer, and repaints the result and the SOAP note. The choice is kept in memory
for the visit and never stored (the helper still saves nothing). Switching the whole site's language later wins again. The ⚠️ EAACI card
(nsaid-check.js) is Thai-only as before. In TH mode every step, the result, the SOAP note and the practice game are Thai; drug names and
international abbreviations (NSAID, SOAP, GI, eGFR, ACEi / ARB, DOAC, SSRI, COX, PPI, FDA, ACG, KDIGO, EAACI, wk …) stay Latin.

**V101.592 ⚪ not fully assessed.** `compute()` and every clinical rule are unchanged. `progress()` counts answered steps: 1 = indication +
duration · 2 = a contraindication chip or *None* · 3 = a comorbidity chip or *None* · 4 = a co-medicine chip or *None*, plus at least one NSAID.
- 🔴 / 🟡 findings show **at once**, even half-way, with "not all steps answered yet".
- When nothing red or amber is found but a step is unanswered, the bar, the step-5 card and the SOAP *A* line show **⚪ Not fully assessed** and
  name the missing steps (step 5 has a jump button for each). No "safer options" block. 🟢 Low risk appears only when every step is answered.
- 🎮 practice: a case is judged (✓ / ✗, ✓ n / 5) only when every step is answered; before that it says "answer every step first". The 5 cases'
  intended answers now tick *None* on their empty steps (levels unchanged).
The bar counts every answer, also those ticked on a later step. V101.591 fix (owner screenshot on V101.590: muscle pain + > 7 days showed
🔴 unknown mix): when later-step answers are still ticked, the current step names them in an amber note with **↻ Clear and start over**.
Cause: answers stay in the helper after going back, reopening, or (V101.590 only) switching practice mode off after a case. The triage rules
were right: muscle pain + > 7 days alone is 🟡 (> 7 days). Practice now has its own state, so a case never reaches the live helper.
**🩺 NSAID Triage (🎮 Games, game 23, LV.1, solo 👤 1, after 🫘 Kidney Rescue)** — V101.591 moved the 5 made-up practice cases out of the
Drug Codex helper (it stays fast and clean for real screening). The Games door (`nsaidPracticeOpen()`: phone row, PC section, PC 🎮 menu) opens
the same wizard as **🎓 NSAID triage practice** on its own state: pick a case → vignette → tick the chips → live bar → step 5 shows the answer,
whether the colour matches, "Next case →", and ✓ n / 5 matched for the session (not saved).

The Christmas snow and the 🎵 hint bubble (christmas.css, z-index 2147483000+, above every overlay) hide while the helper, its ⚠️ allergy
sheet or the 🧪 7-group map is open (CSS at once + christmas.js's game list).

Nothing is saved or sent: no patient name or ID, no Firestore, no local storage. Dark mode follows the phone setting (the intern page has no app-wide dark switch) or `body.dark-mode`.

## Rules (public/nsaid-history.js `compute`)

| Finding | Level |
|---|---|
| Unlabelled mix / unknown drug · suspected dengue · ≥ 2 oral NSAIDs | 🔴 |
| Pregnant 20–29 wk (avoid; only if prescribed, lowest dose, shortest time, > 48 h ultrasound) · ≥ 30 wk (contraindicated) | 🔴 |
| Pregnant < 20 wk | 🟡 |
| Past NSAID reaction · asthma + nasal polyps | 🔴 (+ EAACI card) |
| Asthma only | 🟡 |
| Breastfeeding | not raised (short-term ibuprofen suggested) |
| eGFR < 30 · dehydration · cirrhosis | 🔴 |
| eGFR 30–59 | 🟡 |
| ACEi/ARB + diuretic (triple whammy) | 🔴 |
| ACEi/ARB or diuretic alone (double whammy) | 🟡 |
| MI / stroke / CABG · CHF · uncontrolled BP | 🔴 |
| Past GI ulcer / bleed · warfarin / DOAC · age ≥ 65 + steroid / SSRI | 🔴 |
| Age ≥ 65 or steroid / SSRI alone | 🟡 (PPI) |
| Methotrexate / lithium · TDF / ciclosporin / tacrolimus | 🔴 |
| Low-dose aspirin | 🟡 (ibuprofen ≥ 30 min after IR aspirin or ≥ 8 h before; PPI) |
| > 7 days / regular use, nothing else | 🟡 |

## Reference check (22 Dec 2026)

| Point | Source | Result |
|---|---|---|
| Pregnancy: avoid from 20 wk (fetal renal dysfunction / oligohydramnios); if needed 20–30 wk lowest dose, shortest time, ultrasound if > 48 h; avoid ≥ 30 wk (ductus arteriosus); low-dose 81 mg aspirin exempt | FDA Drug Safety Communication, 15 Oct 2020 | ✓ matches |
| Ibuprofen + low-dose aspirin: ibuprofen ≥ 30 min after IR (non-enteric-coated) aspirin or ≥ 8 h before; no advice possible for enteric-coated aspirin; occasional use unlikely to matter | FDA, Sept 2006 | ✓ matches (wording says "immediate-release") |
| CKD: avoid NSAIDs with GFR < 30; prolonged use not advised with GFR < 60; avoid with lithium; avoid with RAAS blockers | KDIGO 2012 CKD guideline (via NKF / KDIGO-derived tables; primary PDF not opened) | ✓ thresholds match · ⚠️ see note 2 |
| GI risk tiers: high = past complicated ulcer or > 2 risk factors; moderate = 1–2 of age > 65, high-dose NSAID, past uncomplicated ulcer, aspirin / corticosteroid / anticoagulant | ACG 2009 (Lanza et al., Am J Gastroenterol 104:728) — full text paywalled, tiers taken from secondary summaries | ⚠️ unverified against full text · see note 1 |
| Dengue: no aspirin / NSAIDs, paracetamol for fever | CDC clinical care page, MSF guideline, WHO 2009 dengue guideline (title page) | ✓ matches |
| NSAID allergy phenotypes | EAACI 2013 (existing `nsaid-check.js`, V101.324) | unchanged |

### Points for the pharmacist / owner

1. **GI rules are stricter than ACG 2009.** The prototype makes a past *uncomplicated* ulcer, warfarin / DOAC alone, and age ≥ 65 + steroid (2 factors) 🔴; ACG calls those moderate (high = complicated ulcer or *more than 2* factors). Kept as the approved prototype (safer for a screening aid); the result text does not claim "ACG high risk". SSRI is not an ACG factor (it is grouped with steroids here).
2. **KDIGO says avoid NSAIDs with RAAS blockers in CKD.** Here eGFR 30–59 + ACEi/ARB stays 🟡 unless a diuretic is added. A rule "CKD + ACEi/ARB → 🔴" may be wanted.
3. **Low-dose methotrexate** (e.g. RA) is often given with an NSAID under monitoring; here any methotrexate is 🔴.
4. **Added beyond the prototype (text only):** an ⛔ line for a past NSAID reaction (the prototype had only a caution), the FDA 81 mg aspirin note on every pregnancy choice, the > 48 h ultrasound note, "immediate-release" on the aspirin spacing, the antiplatelet line now also says "adds GI-bleed risk, consider a PPI", and WHO-style warning signs on the dengue referral.
5. The ⚠️ EAACI card opened from step 2 is Thai-only (as it is on drug pages since V101.324).
6. The Korean and English clinical wording was written for this PR; a native check of the Korean is still open.

## Scripts that drive it

- `nsaid-history-qa` — 136 checks (V101.592: TH / EN / KR switch keeps step + answers, this window only, TH / KR text with no leftover English, ⚪ pending on an empty or half form, 🔴 / 🟡 at once, SOAP pending line, practice judged only when complete; V101.591: icons, practice state and the 3 Games doors, Next case, no snow over the helper / allergy sheet / map): every rule above (triple / double whammy, unknown mix, duplicates, topical apart, GI, pregnancy 20 / 30 wk, lactation, low-dose aspirin, dengue, eGFR, CV, MTX / lithium), the 5 practice cases, a complete SOAP note in TH / EN / KR, TH / EN / KR text for every key, nothing saved or sent; on the real page at 320 / 390 / 768 px: toolbar on one row, popup fits, every tap target ≥ 44 px, live bar, EAACI sheet keeps the answers, copy + LINE fallback, language switch while open, practice mode, Esc, the NSAID-page link, dark and light mode
- game lists (`games-section-qa`, `games-row-qa`, `game-lock-qa`, `game-names-qa`, `christmas-snow-music-qa`, …) — 🩺 NSAID Triage is game 23
- `pk-deck-qa` — the search row with 🧪, 🩺 and 🧠 (🩺 as an icon chip when 🧠 is shown)
- `nsaid-check-qa` — the EAACI card still works on drug pages
