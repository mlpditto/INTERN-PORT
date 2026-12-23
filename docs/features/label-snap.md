# 💊 Label Snap · read a label piece, grab the right medicine card first (V101.534)

Thai name: **แยกฉลากไว** · game key `snap` · the **20th game**.

Status: **approved by the owner 2026-12-12 (via PO: "อนุมัติ Label Snap" — LV.1, the 24 cards, 10 s a card + 🔒 2 s), V101.534.** Owner 2026-12-12 after playing the prototype (`Shared/intern-port/new-game-draft/snap-prototype.html`): "เกมนี้น่าสนใจ นำมาพัฒนาได้เลย". PO picked concept **A** (drug labels); concept B (herbs) waits as a later mode (its zoomed plant pictures look too alike, see "Later").

**Originality line:** only the genre idea is borrowed (see a fragment → race to grab the matching card → a wrong grab costs). Every card picture, label, text, rule wording and screen is ours. No name, picture, card, rule text or app look from any boxed game.

**Fact gate:** every card is a health fact. Until every card has a source, passed the cross-model check (≥ 2 models from 2 companies) and was read by a pharmacist / the owner, the game shows **"ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ · Sample data, not yet checked"** on the lobby and on every card back (rule S14).

## How to get to it (user POV)

1. Games row (phone) / 🎮 Games (PC) → **💊 Label Snap** (opens at **LV.1**, a learning game for the start). Hover: EN · TH · KR + `👥 4` with a 🤖 badge, like the other games with bots.
2. The first open shows the one-page ❓ tour (silent until 🔈 Listen), then the lobby.
3. Lobby: 🏆 Top 5 of the picked level · the 4 seats (You + 🦊 Fox · 🦉 Owl · 🐱 Cat) · 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard · ▸ Start.
4. Play: a gilded frame at the top shows **a piece of a medicine label** (a pictogram and / or a warning or how-to line). The medicine cards lie face up below. **Tap the card that label belongs to, before the bots.**
5. Right first → you take the card (+1), its back opens for 3 s: **"บอกคนไข้"** (tell the patient) — one short line a pharmacist would say. Wrong → −1 and you are locked for 2 s.
6. The deck runs out → the end: places, your pile of cards (tap one to re-read its back), 🏆 Top 5 · ⬅ Games · ↻ Play again.

## Rules (each line checked by a script)

S1. **Seats:** you + 3 🤖 (Fox · Owl · Cat), always 4. A 🌐 friends room = later.
S2. **Deck (owner 2026-12-12 via PO: "เข้าเกม ที่เห็นตรงกัน ได้เลย"): the cards where the Grok and GPT checks agree.** 36 cards in the data (the list below): 24 basic + 12 special doses. **5 basic cards Grok and GPT did not agree on were ruled by Claude (owner 2026-12-12: "ให้ Claude ชี้ขาด"; `ruled: true`, ⚖ in the table)** and are dealt: 1 para-tab · 9 nasal-dec · 12 inh-rel · 16 abx-dry · 23 insulin. **Dealt:** Easy and Medium = all **24** basic cards · Hard = whole look-alike pairs: the 24 basic + the **12** special cards (25–36) = **36** (18 pairs; V101.594: 16 abx-dry pairs with ★ 36 metro, so no card sits Hard out; before that Hard dealt 32 without abx-dry). A `pending: true` card would be kept in the data and never dealt (none now). No card is added beyond this list. Each card has: a name (Thai + English), its own drawn picture (SVG), **one label clue** (pictogram 1–2 + one line), one **"Tell the patient"** back line, its source id, and a look-alike partner (for Hard).
S3. **Board:** Easy **8** cards · Medium **12** · Hard **12** face up (4 a row). A taken card is replaced from the deck until the deck is empty.
S3b. **The board stays full (V101.594, owner 2026-12-23 "ตัวเลือกไม่ควรลดลง?").** Once the deck is empty (Hard: also a slot waiting for its pair-mate), a freed slot gets a **decoy**: a card already taken this game and not on the board, picked on its own seeded stream (the bots and the card order stay as before). A decoy is never asked; tapping it is a wrong tap (−1 + 🔒). Hard: a decoy is the neighbour's look-alike if that one is taken, else a taken card whose look-alike is not on the board, so look-alikes still only sit side by side (S4). Result: 8 / 12 / 12 choices up to the last card.
S4. **The clue:** each round asks for one card **that is on the board**. Easy = pictogram + full line · Medium = the line only · Hard = the line only, and the card's look-alike partner is on the board next to it while the partner is still in play. *(Clarified while coding: Hard deals the deck in look-alike pairs side by side — slots 1-2, 3-4, … — and a freed slot waits until its pair-mate is taken too, then the next pair fills both. Once one card of a pair is taken, the other can no longer have its partner beside it.)*
S4a. **The cards move every card (V101.537, owner 2026-12-12 after playing Easy, card 7/24 "ยาเม็ดแก้ปวดอักเสบ: พร้อมอาหาร": "ตำแหน่งคำตอบควรเปลี่ยนทุกรอบ ผู้เล่นจำได้").** At the start of every round from the 2nd on (a new card, also after a ⏱ time-up) the cards on the board take new places, on every level: a **seeded shuffle**, and **never the same order as the round before** (if the shuffle lands on the same order, it moves one step). Empty places at the end of the deck move too. **Hard** shuffles whole look-alike pairs: a pair moves together and may swap sides, so the partner is still next to the asked card (S4). The order comes from **the game's seed** on its own random stream (so the 🤖 timing of a seed does not change): **the same seed gives the same order** every time. Today every game is you + 3 🤖 on one phone (S1), so the seed is the game's own; when the 🌐 friends room comes, the room shares one seed so **every player in a room sees the same order**. The 🤖 pick the card itself (its id), never a place on the board, so they still take the right card after a shuffle.
S5. **A clue points to exactly one card.** No two cards share a clue line or a pictogram pair (checked over the whole deck).
S6. **Round start:** the clue shows blurred for **0.5 s**, then sharp. Taps during the blur do nothing.
S7. **First right tap takes the card: +1**, the card goes to that seat's pile, the round ends. Its back shows for **3 s** (tap ▸ to go on sooner).
S8. **Wrong tap: −1** and that seat is **locked 2 s** (taps do nothing, 🔒 on the seat). A score can go below 0.
S9. **Only one tap counts per 300 ms per seat** (a phone double tap is one tap).
S10. **Nobody right in 10 s** → the card glows, nobody scores, its clue goes to the bottom of the round list (the card stays on the board). The 10 s count after the blur; then a 1.5 s ⏱ pause (tap ▸ to go on sooner).
S11. **The end:** when all cards of that level are taken (24 Easy / Medium · 36 Hard; the round counter shows x / 24 or x / 36). Places by points; tie → fewer wrong taps; still tied → the same place.
S12. **🤖 levels** (seeded random, so tests repeat): reaction after the blur Easy **3.5–6 s** · Medium **2.5–4.5 s** · Hard **1.6–3.2 s**; wrong-tap chance **20 / 12 / 6 %** (a wrong bot tap picks a card on the board, then the bot waits its 2 s lock and may still try the right card).
S13. **Logging and 🏆:** one `game_plays` doc per finished game (`game: 'snap'`, `mode: 'l1' | 'l2' | 'l3'`, score, rights, wrongs, place); 🏆 Top 5 = the best score **per level**. A game left early is not logged. No change to the app's quiz points.
S14. **Sample-data banner:** while `SNAP_CHECKED` is false in the card data, the lobby shows the orange banner and every card back ends with "ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ" (on the card back this line is now the badge row: `✓` + icons + "ยังไม่ผ่านการตรวจโดยเภสัชกร"). It turns true only after the owner's sign-off on the fact check. **Checked-by badge (owner 2026-12-12, same style as the Ranya Journey word-check badge):** each card back shows tiny icons of the models that checked it, in check order — Grok = rocket (K5), GPT = three dots (P1), and on the 5 ⚖ cards Claude = a cloud with a tick (C1, Claude ruled) — never a model or company name as text; a person icon closes the row once the owner or a pharmacist has read it. Until the person icon is there, "ยังไม่ผ่านการตรวจโดยเภสัชกร" stays. Grok and GPT are the two main checkers; the Claude check (HP-Claude-Seek) is kept as an extra layer. Badge spec (HP-GPT-RJ-Infographic, RJ's own marks, inline SVG viewBox 0 0 24 24, source `rj-marks/marks-grok.html` K5 small + `marks2.html` P1 and the person): `✓` then the icons left → right in check order, a space between, no divider, no names or codes; phone size 15 × 15 px, 5 px apart, colour #9aa3b8 (K5 takes the badge colour, not its sample white). Only real checkers show; no checker yet → no `✓` and no icons. **Shipped 2026-12-12:** every dealt card has `checked: ['grok', 'gpt']`, so its back shows `✓ 🚀 ⋰` (rocket, three dots) + "ยังไม่ผ่านการตรวจโดยเภสัชกร", on the play back and on the end screen's re-read back. The badge never shows a name (checked by `snap-qa`). **Pharmacist read, per card (V101.570, owner 2026-12-20):** the owner, a pharmacist, passed the 11 cards that Claude Duet, Grok.com and the first Grok/GPT round all passed and that the sources back ("ให้ตรวจเพิ่มด้วย Duet ส่วนที่ตรงกับ Duet ให้อนุมัติเลย"): cala, antacid, eye-drop, eye-oint, nasal-ster, vag-tab, abx-cap, cpm, nsaid, fung-cream, insulin. Each carries `reviewed: { by: 'owner', role: 'pharmacist', at: '2026-12-20', agree: 'Duet + Grok' }` in `snap-cards.js`; its back shows the person icon at the end of the badge and drops "ยังไม่ผ่านการตรวจโดยเภสัชกร". Their clue and back text did not change (`snap-cards-check` pins a hash of the 11 lines). The other 13 (fix: para-tab, nasal-dec, supp, ster-cream, lozenge · adjust: para-syr, ors, ear-drop, inh-ster, inh-rel, abx-dry, ntg, effer) and the 9 ★ keep the line and wait for the owner's pick from the v2 review PDF. **The lobby / end banner is for the whole set:** it follows `SNAP_CHECKED` and stays until every dealt card is read.
   **V101.593 (owner K39, a pharmacist, 2026-12-23: "K39-A = ตรวจครบแล้ว ผ่านทั้ง 24 ใบ"):** all 24 basic cards of data v7-2026-12-20 carry `reviewed` (11 on 2026-12-20 + 13 on 2026-12-23), so their backs show the person icon and no "ยังไม่ผ่านการตรวจโดยเภสัชกร". Text, answers and sources are unchanged (snap-cards-check holds a sha of the 24 names / labels / backs / sources). The banner now shows only when the picked level deals a card nobody has read: 🥄 Easy and 🥄🥄 Medium (the 24) show none; 🥄🥄🥄 Hard still shows it because the 9 ★ cards were not in that review. `SNAP_CHECKED` stays false until the 9 ★ are read too.
S15. **Phone first:** lobby, play and end fit **320 px** with no side scroll; cards ≥ 64 px wide; the clue frame and the board never cover each other; also 390 px and iPad.
S16. **Words:** English UI like the other games, hover titles EN · TH · KR; the clue lines and card backs are Thai (a drug name may stay English).
S17. **Look and sound:** **V101.595 (owner K83-A 2026-12-23, "ภาพลองให้ AI วาดให้สมจริงมากขึ้น" → realistic, an accent colour on each cap or band):** each card shows a realistic picture drawn by AI (Gemini, owner's plan, no extra cost) in one style, `public/snap-img/<id>.webp` 112 px ≤ 8 KB, white background removed; **no text, brand, logo or real package**; each keeps the old icon's colours, so a picture hints no more than the old icon; the alt text names the form only (never the drug); 36 pictures since the merge with #2760 (★ 34–36 drawn 2026-12-23 in the same style); the old flat SVG stays as the fallback (was: our own SVG pictures, flat, no brand, no real package copied); grab / wrong / lock / end cues from the kit's free set; 🎵 BGM from a free source via the music skill (owner picks).
S19. **English rounds (V101.594, owner 2026-12-23 "สุ่มให้มีโจทย์วิธีใช้ยาภาษาอังกฤษบ้าง").** About **25 %** of rounds (`EN_SHARE` in snap-rules.js, own seeded stream; 0 = off) show the label line in English (`clueEn`, from `EN_DRAFT` in snap-cards.js; the 24 basic cards only, the 9 special Hard cards stay Thai). The English lines are drafts **not yet checked by a pharmacist** (`EN_CHECKED: false`), so every English round shows the tag **"EN · คำแปลอังกฤษยังไม่ผ่านการตรวจ"**. The reviewed Thai card text is not changed; the card back stays Thai.
S19b. **English card names on English rounds (V101.594, owner 2026-12-23 "เพิ่มความท้าทาย โจทย์บางข้อ ตัวเลือกจะเปลี่ยนตามภาษาโจทย์ด้วย").** On **every** English round (`EN_OPT` = 1 in snap-rules.js, owner 2026-12-23 "โจทย์ภาษาอังกฤษ ตัวเลือกต้องภาษาอังกฤษด้วย"; 0 = off) the cards on the board show their English name (`en`, the name already in the card data) instead of the short Thai name, so an English line never comes with Thai choices. Thai rounds always show Thai names. The card back and the end-screen pile stay Thai.

## The cards (v8 — 24 basic + 12 special; ⚖ = Grok and GPT did not agree, Claude ruled 2026-12-12; still waiting for the pharmacist sign-off, S14)

**v7 (2026-12-20, `DATA_VER` v7-2026-12-20, V101.571; the owner, a pharmacist, OK'd shipping it via PO: "Merge ตามแนะนำ"):** 13 cards take the new clue and / or back line from the Claude Duet review, drafted by Gemini Enterprise (`K39-fix-13-gemini-neon.md`, shared folder). Must fix: para-tab (a swallowed tablet, 1–2 a dose, 3 days as in NHS, < 50 kg or liver disease ask first), nasal-dec (the clue names the spray; "ติดต่อกัน" kept), supp (rectal, apart from vag-tab), ster-cream (7 days, not on the face or genitals), lozenge (no numbing line: the source has no anaesthetic). Adjust: para-syr, ors, ear-drop, inh-ster, inh-rel, abx-dry, ntg, effer. No source link changed: the draft names no new confirmed link, and the links the review marks unconfirmed (NHS beclometasone side effects, MedlinePlus 000088) are not added. Still open for the owner (shipped unchanged, the card keeps its not-checked label): the lozenge "3–4 days" line was read on the Covonia leaflet (emc 9558), while the card still links Strepsils Original (emc 5638). These 13 carry no `reviewed` and keep "ยังไม่ผ่านการตรวจโดยเภสัชกร".

Look-alikes 2026-12-12: the 5 ⚖ cards are back, so the basic pairs are the first ones again (1↔2, 9↔10, 11↔12, 13↔23); 15 abx-cap ↔ 32 predni ("do not stop on your own") stays, so 16 abx-dry sat Hard out until V101.594 gave it ★ 36 metro (the antibiotic pair, S2). Claude's ruling: 1 and 12 unchanged (1 = the Thai household-remedy label, adult ≤ 8 tablets a day; card 2 covers the child dose by weight · 12 says nothing about shaking); 9 adds the drug name; 16 and 23 get a new clue.

| # | id | Card (TH · EN) | Clue on the label piece | Tell the patient (back) | Look-alike |
|---|---|---|---|---|---|
| 1 | para-tab | ⚖ ยาเม็ดพาราเซตามอล 500 มก. · Paracetamol tablet | 💊🚫 ยาเม็ดกลืน 500 มก. ผู้ใหญ่ไม่เกิน 8 เม็ด/วัน | กินครั้งละ 1–2 เม็ด ห่างกันอย่างน้อย 4 ชม. ไม่เกิน 8 เม็ด/24 ชม. ไม่ใช้เกิน 3 วัน หนัก <50 กก. หรือมีโรคตับ ถามเภสัชกรก่อน ห้ามกินซ้ำยาอื่นที่มีพาราฯ | 2 |
| 2 | para-syr | ยาน้ำพาราเซตามอลเด็ก · Paracetamol syrup (child) | 🥄⚖️ ยาน้ำลดไข้เด็ก: ขนาดตามน้ำหนัก | ดูความแรงบนขวดทุกครั้งเพราะยาน้ำพาราฯ มีหลายความแรง ให้ยาตามขนาดที่เภสัชกรแนะนำ ใช้ช้อนตวงหรือหลอดตวงยา ไม่ใช้ช้อนกินข้าว | 1 |
| 3 | ors | ผงเกลือแร่ ORS · Oral rehydration salts | 🥛🥄 ผสมน้ำสะอาดตามปริมาณที่ระบุบนซอง | จิบบ่อย ๆ ทีละน้อย ไม่ดื่มรวดเดียว ผสมกับน้ำเปล่าเท่านั้น ผสมแล้วเก็บได้ไม่เกิน 24 ชั่วโมง ที่เหลือให้ทิ้ง | 24 |
| 4 | cala | คาลาไมน์โลชั่น · Calamine lotion | 🖐️🔄 โลชั่นแก้คัน: เขย่าก่อนทา | ใช้ภายนอก ทาบาง ๆ เลี่ยงบริเวณรอบดวงตา ห้ามรับประทาน | 5 |
| 5 | antacid | ยาน้ำลดกรด · Antacid suspension | 🔄🥄 ยาน้ำลดกรด: เว้นห่างจากยาอื่น | เขย่าขวดก่อนริน เว้นห่างจากยาอื่น 2–4 ชม. หรือตามเภสัชกรแนะนำ | 4 |
| 6 | eye-drop | ยาหยอดตา · Eye drops | 👁️💧 หยอดตาตามจำนวนหยดที่ระบุ | อย่าให้ปลายขวดแตะตา จดวันเปิดขวด ตรวจอายุยาหลังเปิดตามฉลาก | 8 |
| 7 | eye-oint | ยาป้ายตา · Eye ointment | 👁️〰️ ป้ายยาด้านในเปลือกตาล่าง | ป้ายตามเวลาที่กำหนด ตาอาจมัวชั่วคราว รอให้มองเห็นชัดก่อนขับรถ | 19 |
| 8 | ear-drop | ยาหยอดหู · Ear drops | 👂💧 สำหรับหยอดหูเท่านั้น ห้ามหยอดตา | กำขวดไว้ในมือสองสามนาทีให้ยาอุ่น หยอดแล้วเอียงหูค้างไว้สองสามนาที | 6 |
| 9 | nasal-dec | ⚖ ยาพ่นจมูกลดอาการคัดจมูก (oxymetazoline) · Decongestant nasal spray | 👃💨 ยาพ่นจมูกแก้คัด: ไม่ใช้ติดต่อกันเกิน 3 วัน | ใช้นานเกินไปอาจทำให้คัดจมูกกลับมาหนักกว่าเดิม | 10 |
| 10 | nasal-ster | ยาพ่นจมูกสเตียรอยด์ · Steroid nasal spray | 👃📅 พ่นจมูกลดอักเสบทุกวันตามสั่ง | ใช้สม่ำเสมอตามที่แนะนำ ยาอาจใช้เวลาหลายวันจึงออกฤทธิ์เต็มที่ | 9 |
| 11 | inh-ster | ยาสูดพ่นสเตียรอยด์ · Steroid inhaler (preventer) | 😮‍💨🚰 บ้วนปากหลังใช้ยา | ใช้ทุกวันแม้ไม่มีอาการ ยานี้ไม่ใช้บรรเทาหอบเฉียบพลัน บ้วนปากด้วยน้ำเปล่าหลังใช้ช่วยลดเชื้อราในปาก | 12 |
| 12 | inh-rel | ⚖ ยาสูดพ่นขยายหลอดลม · Reliever inhaler | 😮‍💨⚡ สูดพ่นบรรเทาหอบเมื่อมีอาการ | ชนิดกดพ่นให้เขย่าก่อนพ่น พกติดตัว ถ้าต้องใช้เกิน 4 ครั้ง/24 ชม. หรือตั้งแต่ 3 วัน/สัปดาห์ ให้พบแพทย์ หอบรุนแรง พ่นแล้วไม่ดีขึ้นหรือแย่ลง โทร 1669 | 11 |
| 13 | supp | ยาเหน็บทวาร · Rectal suppository | 🚫👄 ยาเหน็บทวารหนัก ห้ามกิน | ถ้ายานิ่ม แช่เย็นสักครู่ก่อนแกะ | 23 |
| 14 | vag-tab | ยาสอดช่องคลอด · Vaginal tablet | 🌙↗️ สอดช่องคลอดก่อนนอน | ใช้ให้ครบตามจำนวนวันที่สั่ง แม้อาการดีขึ้น | 20 |
| 15 | abx-cap | ยาปฏิชีวนะชนิดแคปซูล · Antibiotic capsule | 💊📆 แคปซูล: กินให้ครบตามแพทย์สั่ง | แม้อาการดีขึ้น อย่าหยุดยาเอง ให้กินตามระยะที่แพทย์กำหนด ไม่แบ่งยาให้ผู้อื่น | 32 |
| 16 | abx-dry | ⚖ ยาปฏิชีวนะผงแห้งผสมน้ำ · Antibiotic dry syrup | 💧📏 ผงยาในขวด: ผสมน้ำตามฉลากก่อนใช้ | ผสมน้ำตามฉลาก เขียนวันที่ผสมข้างขวด เขย่าก่อนตวง เก็บตามฉลาก (อะม็อกซีฯ แช่ตู้เย็นดีที่สุด ห้ามแช่แข็ง) กินจนครบ ทิ้งเมื่อครบวันหลังผสม เช่น อะม็อกซีฯ 14 วัน | 36 |
| 17 | cpm | ยาแก้แพ้ชนิดง่วง · Sedating antihistamine | 😴🚗 อาจทำให้ง่วงซึม | หลีกเลี่ยงการขับรถ ทำงานกับเครื่องจักร และเครื่องดื่มแอลกอฮอล์ | 18 |
| 18 | nsaid | ยาแก้ปวดกลุ่ม NSAIDs · NSAID tablet | 🍚⏱️ ยาเม็ดแก้ปวดอักเสบ: พร้อมอาหาร | กินพร้อมหรือหลังอาหาร หากถ่ายดำคล้ายยางมะตอยหรืออาเจียนเป็นเลือด ให้หยุดยาไปโรงพยาบาลทันที | 17 |
| 19 | ster-cream | ครีมสเตียรอยด์ · Steroid cream | 🖐️🪶 ครีมลดอักเสบ: ทาบาง ๆ ตามสั่ง | ทาบาง ๆ เฉพาะบริเวณที่เป็น ไม่ใช้นานเกิน 7 วัน และไม่ทาใบหน้าหรืออวัยวะเพศ เว้นแต่แพทย์หรือเภสัชกรสั่ง | 7 |
| 20 | fung-cream | ครีมรักษาเชื้อรา · Antifungal cream | 🖐️📅 ครีมต้านเชื้อรา: ทาให้ครบตามสั่ง | ทาตามระยะที่ฉลากหรือเภสัชกรแนะนำ แม้ผื่นดีขึ้นแล้ว ไม่ควรหยุดยาเอง | 14 |
| 21 | lozenge | ยาอมแก้เจ็บคอ · Throat lozenge | 👄⏳ ยาอมแก้เจ็บคอ: อมให้ละลายช้า ๆ ในปาก | อมให้ละลายช้า ๆ ทีละเม็ด ไม่เกินจำนวนต่อวันบนฉลาก ถ้า 3–4 วันไม่ดีขึ้นหรือแย่ลง ให้พบแพทย์หรือเภสัชกร | 22 |
| 22 | ntg | ยาอมใต้ลิ้นแก้เจ็บหน้าอก · Sublingual nitroglycerin | 👅🫙 อมใต้ลิ้น เก็บในขวดเดิมปิดแน่น | นั่งพักก่อนวางใต้ลิ้น ห้ามเคี้ยวหรือกลืน หากผ่าน 5 นาทีหลังเม็ดแรกแล้วยังไม่ดีขึ้น หรืออาการแย่ลง ให้โทร 1669 ทันที | 21 |
| 23 | insulin | ⚖ ปากกาอินซูลิน · Insulin pen | ❄️🌡️ ปากกาที่ยังไม่เปิด: เก็บตู้เย็น ห้ามแช่แข็ง | หลังเริ่มใช้ให้เก็บตามอุณหภูมิและอายุที่ฉลากระบุ เลี่ยงแดดและความร้อน เปลี่ยนเข็มทุกครั้ง | 13 |
| 24 | effer | ยาเม็ดฟู่ · Effervescent tablet | 🥤🫧 ยาเม็ดฟู่: ละลายน้ำให้หมดก่อนดื่ม | ละลายในน้ำเต็มแก้ว รอให้เม็ดยาละลายหมดก่อนดื่ม | 3 |
| 25 | varen | ★ ยาเลิกบุหรี่ วาเรนิคลีน · Varenicline | 🚭📈 เลิกบุหรี่: เพิ่มขนาดวันที่ 4 และ 8 | วันที่ 1–3 กิน 0.5 มก. วันละครั้ง วันที่ 4–7 กิน 0.5 มก. วันละ 2 ครั้ง ตั้งแต่วันที่ 8 กิน 1 มก. วันละ 2 ครั้ง ให้ครบ 12 สัปดาห์ | 26 |
| 26 | nic-gum | ★ หมากฝรั่งนิโคติน · Nicotine gum | 🦷🚭 มวนแรก ≤30 นาทีหลังตื่น: เคี้ยว 4 มก. แล้วพัก | สูบมวนแรกภายใน 30 นาทีหลังตื่นใช้ 4 มก. ถ้าเกิน 30 นาทีใช้ 2 มก. เคี้ยวช้า ๆ จนรู้สึกซ่า แล้วพักไว้ที่กระพุ้งแก้ม ไม่เกิน 15 ชิ้น/วัน (ฉลากสหราชอาณาจักร) | 25 |
| 27 | lopera | ★ ยาแก้ท้องเสีย โลเพอราไมด์ · Loperamide | 🚽💧 ถ่ายเหลวครั้งแรก 2 เม็ด ครั้งต่อไป 1 เม็ด | ผู้ใหญ่ เม็ด 2 มก.: กิน 2 เม็ดหลังถ่ายเหลวครั้งแรก แล้ว 1 เม็ดหลังถ่ายเหลวแต่ละครั้ง ซื้อใช้เองไม่เกิน 4 เม็ด (8 มก.)/วัน (เอกสารกำกับยา อย. ไทย) ไม่ดีขึ้นใน 48 ชม. มีไข้ หรือถ่ายเป็นเลือด ให้พบแพทย์ | 28 |
| 28 | triptan | ★ ยาแก้ไมเกรน ซูมาทริปแทน · Sumatriptan tablet | 🤕⏱️ ไมเกรนทุเลาแล้วกลับมา: เว้น ≥2 ชม. | กินเมื่อเริ่มปวดไมเกรน ถ้าดีขึ้นแล้วปวดกลับมา กินซ้ำได้เมื่อผ่านไปอย่างน้อย 2 ชม. จากครั้งแรก ไม่เกิน 200 มก./24 ชม. (ฉลากสหรัฐฯ) ห้ามใช้เพื่อป้องกันไมเกรน | 27 |
| 29 | alendro | ★ ยากระดูกพรุน อะเลนโดรเนต · Alendronate (weekly) | 🦴🪑 ยากระดูก 70 มก.: นั่งตัวตรง 30 นาที | กิน 70 มก. สัปดาห์ละครั้งวันเดิม หลังตื่นตอนท้องว่างกับน้ำเปล่าเต็มแก้ว เว้นอาหาร เครื่องดื่มอื่น และยาอื่นอย่างน้อย 30 นาที นั่งหรือยืนตัวตรงอย่างน้อย 30 นาที | 30 |
| 30 | mtx | ★ ยาเมโธเทรกเซต (ข้ออักเสบ) · Methotrexate (weekly) | 📅⚠️ ยาข้ออักเสบ: 1 ครั้ง/สัปดาห์ วันเดิม | กินขนาดที่แพทย์สั่งสัปดาห์ละ 1 ครั้งในวันเดิม ห้ามกินทุกวัน ถ้าเผลอกินเกินที่สั่ง ให้รีบไปพบแพทย์ทันทีแม้ยังไม่มีอาการ | 29 |
| 31 | ec-pill | ★ ยาคุมกำเนิดฉุกเฉิน · Emergency contraception | ⏱️🛡️ ยาคุมหลังมีเพศสัมพันธ์ 72/120 ชม. | กินเร็วที่สุดหลังมีเพศสัมพันธ์โดยไม่ได้ป้องกัน levonorgestrel 1.5 มก. ภายใน 72 ชม. (ฉลากไทย) หรือ ulipristal 30 มก. ภายใน 120 ชม. (ฉลากสหรัฐฯ) เกิน 72 ชม. ให้ปรึกษาเภสัชกรทันที | 33 |
| 32 | predni | ★ ยาเพรดนิโซโลน (ลดขนาด) · Prednisolone taper | 📉📋 สเตียรอยด์กิน >3 สัปดาห์: ลดตามแผน | ถ้ากินต่อเนื่องเกิน 3 สัปดาห์ อย่าหยุดหรือปรับขนาดเอง กินตามตารางลดขนาดที่แพทย์ให้ ถ้าตารางไม่ชัด ให้นำยาและฉลากไปให้เภสัชกรช่วยทวน | 15 |
| 33 | colch | ★ ยาโคลชิซีน (เกาต์กำเริบ) · Colchicine (gout flare) | 🦶⏱️ เกาต์กำเริบ: 1.2 มก. + 0.6 มก. อีก 1 ชม. | เม็ด 0.6 มก. (ฉลาก COLCRYS สหรัฐฯ): เริ่มมีอาการกิน 1.2 มก. อีก 1 ชม. กิน 0.6 มก. รวมไม่เกิน 1.8 มก. ต่อชุด มีโรคไต โรคตับ หรือใช้ยาอื่น ให้ถามแพทย์หรือเภสัชกรก่อน | 31 |
| 34 | levo | ★ ยาไทรอยด์ เลโวไทรอกซีน · Levothyroxine | 🌅☕ ยาไทรอยด์: ท้องว่าง 30–60 นาทีก่อนมื้อแรก | มักกินวันละครั้ง ตอนท้องว่าง 30–60 นาทีก่อนอาหารมื้อแรกของวัน ก่อนชา กาแฟ หรือเครื่องดื่มที่มีคาเฟอีน และก่อนยาอื่น กินเวลาเดิมทุกวัน กลืนทั้งเม็ดกับน้ำ 1 แก้ว | 35 |
| 35 | simva | ★ ยาลดไขมัน ซิมวาสแตติน · Simvastatin | 🌙🍊 ยาลดไขมัน: มักกินตอนเย็น งดน้ำเกรปฟรุต | กินเวลาเดิมทุกวัน มักเป็นตอนเย็น พร้อมหรือไม่พร้อมอาหารก็ได้ กลืนทั้งเม็ดกับน้ำ ไม่ดื่มน้ำเกรปฟรุตระหว่างใช้ยา คำแนะนำเรื่องตอนเย็นเป็นของซิมวาสแตติน ยาลดไขมันตัวอื่นให้ดูฉลากของตัวเอง | 34 |
| 36 | metro | ★ ยาปฏิชีวนะ เมโทรนิดาโซล · Metronidazole | 🚫🍺 ยาปฏิชีวนะ: งดแอลกอฮอล์ ถึง 2 วันหลังหยุดยา | ชนิดเม็ด ยาน้ำ และยาเหน็บ: ห้ามดื่มแอลกอฮอล์ระหว่างใช้ยาและต่ออีก 2 วันหลังใช้ยาครบ อาจทำให้คลื่นไส้ อาเจียน ปวดท้อง ร้อนวูบวาบ ใจสั่น ปวดศีรษะ ครีมหรือเจลทาผิวเกิดได้น้อยกว่า ใช้ยาให้ครบแม้รู้สึกดีขึ้น | 16 |

★ = special doses, Hard only (25–28 the owner's drugs, 29–33 the proposals P1–P5, 34–36 the NHS topics of K82 below; drafts by GPT, Grok and GPT agree 9/9, Claude check as an extra layer). The back lines are the drafts made shorter for the card, the numbers unchanged except the caps below. **Daily caps that differ by country use the LOWER number for now and name the country beside it (`capCheck` in the data = check against the Thai label later):** 26 nicotine gum 15 pieces/day (UK; US 24) · 27 loperamide 8 mg/day self-use (Thai FDA leaflet) · 28 sumatriptan 200 mg/24 h (US; UK 300).

**V101.594 K82 (owner, a pharmacist, 2026-12-23 via PO):** (1) "B เพิ่ม 4 ใบ" = the NHS topics that clash with no card; alendronic acid is card 29 already, so "เพิ่ม 3 ใบพอ": 34 levo · 35 simva · 36 metro, every line from the NHS page in `src` (opened 2026-12-23: [levothyroxine](https://www.nhs.uk/medicines/levothyroxine/) · [simvastatin](https://www.nhs.uk/medicines/simvastatin/how-and-when-to-take-simvastatin/) · [metronidazole](https://www.nhs.uk/medicines/metronidazole/common-questions-about-metronidazole/)); the owner (a pharmacist) passed all 3 the same day via PO ("A ผ่าน ติดป้ายตรวจแล้ว"), so they carry `reviewed` (the person icon, no "ยังไม่ผ่านการตรวจโดยเภสัชกร"); text unchanged, snap-cards-check holds a sha of their name / label / back / source. 🥄🥄🥄 Hard still shows the banner for the 9 ★ 25–33. Paused: ferrous sulfate, ciprofloxacin, metformin, warfarin (their lines clash with antacid / NSAID or fit almost any drug). (2) "A เติม \"ผู้ใหญ่\"": card 1's clue says the cap is for adults (TH + EN), 500 mg and 8 unchanged. `DATA_VER` v8-2026-12-23. The game-log rule's 💊 cap follows Hard: 36.

Owner rule 2026-12-12: **GPT drafts, Claude checks**. 16 rows were redrafted by GPT (ChatGPT, owner's account) and checked by HP-Claude-Seek against the sources (evidence: Shared label-snap-claude-check.md): 14 pass; card 1 put back the 5-day line, card 12 put back "เขย่าก่อนพ่น" (1669 confirmed). Open for the pharmacist: card 1 (5 vs 3 days), card 6 (drop count), card 7 ("รอให้มองเห็นชัดก่อนขับรถ"), card 9 (3 vs 5 days). Look-alike pairs made mutual while coding (12 pairs: 1-2 · 3-24 · 4-5 · 6-8 · 7-19 · 9-10 · 11-12 · 13-23 · 14-20 · 15-16 · 17-18 · 21-22); pictograms of 13 and 23 cut to 2 (S2). v2 (HP-Claude-Seek, Claude + GPT, sources opened 2026-12-12, all links in [label-snap-facts.md](label-snap-facts.md)): **11 pass** (2 3 4 8 9 11 13 14 17 19 24) · **5 reworded** where both vendors agreed (5 15 18 21 22) · 5 clues made one-card-only for S5 (2 4 10 15 19) · **8 wait for the pharmacist / owner** (1 6 7 10 12 16 20 23 — wording detail, nothing dangerous) · none dropped.

Each line above is still a **draft**: wording may change after the fact check (e.g. day counts, "หลังอาหารทันที" vs "หลังอาหาร"). Numbers that differ by product (eye-drop shelf life after opening, insulin room-temperature days, dry-syrup days) are deliberately written as "ดูวันที่บนฉลาก" instead of a number.

## Special doses group (ขนาดยา/วิธีใช้พิเศษ) — in the game since 2026-12-12 (cards 25–33 above; this section is the history)

Owner: "เพิ่มยาที่มีขนาดยาพิเศษ จำยาก เช่น ยาเลิกบุหรี่ loperamide triptans".

- **The clue is a number or a small dose table** (e.g. "เม็ดแรก 2 เม็ด แล้ว 1 เม็ดหลังถ่ายเหลวแต่ละครั้ง"), not a pictogram rule. Pictograms stay 2 (S2) but the line carries the numbers.
- **Where:** Hard only. Easy and Medium keep the 24 basic cards; **Hard deals 24 + 4 = 28 cards** (14 look-alike pairs). S11 "all 24 taken" becomes "all cards of that level taken"; the round counter shows x / 24 or x / 28.
- **4 cards (the owner's 3 drugs; smoking cessation is 2 cards so Hard keeps whole pairs):**

| # | id | Card (TH · EN) | What the clue must carry (numbers from the label / official source) | Look-alike |
|---|---|---|---|---|
| 25 | varen | ยาเลิกบุหรี่ varenicline · Varenicline | the step-up: days 1–3 · days 4–7 · day 8 on | 26 |
| 26 | nic-gum | หมากฝรั่งนิโคติน · Nicotine gum | strength by first cigarette after waking, chew-and-park, max pieces/day | 25 |
| 27 | lopera | ยาแก้ท้องเสีย loperamide · Loperamide | first dose · after each loose stool · max a day | 28 |
| 28 | triptan | ยาแก้ไมเกรนกลุ่ม triptan · Triptan (e.g. sumatriptan) | when a 2nd dose is allowed (hours) · max a day | 27 |

  The pairs are look-alikes by clue shape: 25–26 both quit-smoking schedules; 27–28 both "one dose, then a repeat rule, then a daily cap".
- **Proposals for the owner to pick (NOT in the game until picked):** alendronate once weekly (empty stomach, full glass of water, stay upright 30 min) · methotrexate once **weekly** (not daily) · emergency contraception (how soon after) · prednisolone taper (step-down table) · colchicine for gout flare (first dose, next dose, daily cap). Hard needs whole pairs, so an even pick is simplest (alendronate–methotrexate = "weekly" pair; emergency contraception–colchicine = "time-limited dose" pair); an odd pick needs one more card.
- **Drafting and checking:** GPT drafts the clue + back line with a source for each number; HP-Claude-Seek checks every number against the label / Thai FDA / NHS / MedlinePlus (S14 gate, same as the 24). Budget: inside the ≤ $0.30 above, free first. The "ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ" line stays until a pharmacist / the owner signs off.
- **Checks that change:** `snap-cards-check` (28 cards, pairs mutual, S5 over all 28), `snap-rules-check` (Hard deck 28, Easy / Medium 24, end + counter per level), `snap-qa` (Hard round counter x / 28).

## Report a wrong card (S18) — owner request 2026-12-12 via PO ("ให้ user เล่นเกม ช่วยตรวจ หากคิดว่าผิด ให้ feedback ได้ใน Game")

Players help check the cards. A report is **an extra layer, not a pharmacist sign-off**: "ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ" stays (S14).

S18a. **Never mid-race.** The card back (3 s, during play) shows a small **🚩** button: one tap marks the card "to report" (🚩 → ✓ จดไว้ · กรอกตอนจบ) and nothing else — no form, no pause, the clock keeps running. Tap again = unmark.
S18b. **The form lives on the end screen only.** Re-reading a card from my pile shows **🚩 แจ้งข้อมูลผิด** under its back. Cards I marked during play but a bot took show in their own row **🚩 จดไว้ (n)** under my pile, so every marked card can be reported. Marked cards carry a 🚩 on their tile.
S18c. **The form (short):** pick the wrong part — **คำใบ้ฉลาก · ชื่อยา · ขนาดยา · สิ่งที่บอกคนไข้ · อื่น ๆ** (one, required) · **ผิดตรงไหน** text, 4–200 characters (required, a live counter) · **แหล่งอ้างอิง** 0–120 characters (optional) · a red line: **"ห้ามใส่ชื่อหรือข้อมูลคนไข้"** · ส่ง / ยกเลิก. ส่ง stays off until a part is picked and the text has 4+ characters.
S18d. **Saved to Firestore** in the existing `reports` collection (the one admins already read; no new collection): doc id `snap_<cardId>_<dataVer>_<uid>`, fields `type: 'snap_card'`, `game: 'snap'`, `cardId`, `dataVer` (the card-data version in `snap-cards.js`), `part`, `text`, `source`, `uid` (the signed-in auth uid), `userId` (the app user, for the admin list), `lv`, `appVer`, `status: 'รอดู'`, `at` (server time).
S18e. **Rules:** a player creates only their own report (`uid == auth uid`, the doc id must match), with exactly these fields and limits; **one report per card per person per card-data version** (create only — a second send of the same card is refused; when the card data gets a new `DATA_VER` after a fix, the card can be reported again; the screen then says "แจ้งการ์ดนี้ไปแล้ว"); players cannot read, edit or delete reports; only admins read and set `status` (**รอดู · แก้แล้ว · ไม่แก้**). Other report types (`access_request`) keep their old rule.
S18f. **After send:** "✓ ส่งแล้ว ขอบคุณ · แอดมินจะตรวจ"; the button on that card reads **✓ แจ้งแล้ว** (also remembered on this device). Offline / refused → "ส่งไม่ได้ ลองใหม่อีกครั้ง" and the text stays.
S18g. **Admin side (HP-Claude-INT-ADMIN, its own PR):** a per-card list from `reports` where `type == 'snap_card'` — count, the messages, status รอดู / แก้แล้ว / ไม่แก้ — next to the pending snap board.
S18h. **Heading:** the card back says **"บอกคนไข้:"** (Thai, like the 🗣 heading of the drug pages), on the play back and the end re-read.

Scripts: `snap-qa` (🚩 on the back does not stop the clock, the end form, the 5 parts, limits, the patient-data line, one doc with the right fields, the second send refused, 390 px fit) · `scripts/rules-snap-report.emu.cjs` (Firestore emulator, not in CI, run on this PC — 39 cases pass with the new rules, 17 fail with the production rules: own report ok, someone else's uid / wrong id / extra field / too long / second send / player read refused, admin read + status ok, `access_request` unchanged).

## Fact check (before code ships, gate for S14)

1. Each card gets a **source** (Thai FDA / a Thai pharmacy faculty drug-information page / NHS / MedlinePlus / the product leaflet class text), kept in `docs/features/label-snap-facts.md` with the card id.
2. **Cross-model check:** each clue + back line is asked of **≥ 2 models from 2 companies** with the source, using free models first (Gemini free quota, OpenRouter `:free` models). Any paid model = stop and ask the owner with the cost first.
3. A card passes only when every model agrees with the source. Failed cards → rewritten or dropped (the deck must still have 24; spare cards can come in).
4. A pharmacist / the owner reads **all failed items and a sample of the passed ones**, then signs off → `SNAP_CHECKED = true`.

## Screens

1. **Lobby:** banner (S14) · 🏆 Top 5 · seats · 🥄 · ▸ Start.
2. **Play:** seats row (score, 🔒) · round x / 24 + ⏱ bar · the gilded label frame · the board (4 a row) · a one-line toast (✗ −1 · locked 2 s / ⏱ time up).
3. **Card back** pop-up (3 s) after each catch.
4. **End:** places, my pile (tap = re-read), 🏆 Top 5 · ⬅ Games · ↻ Play again.

## Files

- `public/snap-cards.js` — the 24 cards as data (id, names, SVG key, clue pictograms + line, back line, source id, partner) + `SNAP_CHECKED`.
- `public/snap-rules.js` — the rules, pure (no DOM, no timers: every call gets the time), shared by the game and the checks.
- `public/snap.js` — the game on the 🧰 game kit (popup, 🔊 / ❓ / ✕, tour, end row, 🏆, GameLog), pictures as inline SVG.
- `game-lock.js` (LV.1, ORDER), the tiles in `index.html`, `firestore.rules` (`game_plays` list, deploy), `functions/game-top-rank.js` (deploy: `gameTop`), `game-top.js`, season quiet (`christmas.js`), patch notes.
- **Not in this PR:** the admin 🎮 chip (V102.x, HP-Claude-INT-ADMIN), the step tutorial + teacher voice (next PR, free Kore only, never mixed), 🌐 friends room.

## Scripts that drive it

- `scripts/snap-cards-check.cjs` — S2 S5: 24 cards, every field present, every clue line and pictogram pair unique, every partner exists and points back, every card has a source id.
- `scripts/snap-rules-check.cjs` — S3 S4 S4a S6–S12: board sizes, refill, the shuffle every card (the order differs from the round before, the same seed gives the same orders, Hard pairs stay side by side, the bots still take every card), blur, +1 / −1 / lock 2 s, 300 ms double-tap, 10 s time-up to the bottom, end + ties, bot timing and wrong rate per level (seeded, 2 000 games a level).
- `scripts/snap-qa.cjs` (kit harness) — S1 S4a S13–S16: lobby, a full game vs bots, the cards on screen in a new order on the next card (same seed = same order), card back, end screen, one `game_plays`, ✕ = no log, banner while unchecked, 320 / 390 / iPad with nothing covering anything.
- `scripts/rules-snap-report.emu.cjs` (Firestore emulator, not in CI) — S18e: the `reports` rule for 🚩 reports (39 cases).
- Plus the 20th tile in every QA script that counts the game tiles (`game-lock-qa`, `game-names-qa`, `games-row-qa`, `games-section-qa`, `game-patch-check`, …).

## What usually lies

- **"The facts are right."** A line can be right in general and wrong for one product (a decongestant spray vs a steroid spray). The fact gate (S14) is a gate, not a nice-to-have.
- **Two cards, one clue.** "เขย่าขวดก่อนใช้" fits a lotion, a suspension and an inhaler — so each clue uses the line that only its card has (S5), and the check script proves it.
- **A double tap on a phone** counted as two wrong taps (S9).
- **Hard bots that always beat a human** → people quit; tune the Hard range with real play before ship.
- **A tiny label on a 320 px phone.** The clue must be readable at 320 px; the frame keeps a minimum font size.

## Later (not in this PR)

- 🎬 step tutorial (game-tutor.js) + free teacher voice Kore (or edge-tts for the whole set, never mixed).
- 🌿 Herb Gallery mode (concept B) — only after the herb pictures are redrawn so no two look alike.
- 🌐 friends room (everyone grabs on the same server clock).
- More cards (data only).

## Decisions (owner, 2026-12-12 via PO)

1. LV.1 — open from the start.
2. The 24 cards above as checked; "ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ" stays until the owner signs off the drug data.
3. 10 s a card + 🔒 2 s.
4. Drug-data check budget ≤ $0.30 (spent so far: $0); any other cost asks first.
