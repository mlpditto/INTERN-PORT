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
5. Right first → you take the card (+1), its back opens for 3 s: **"Tell the patient"** — one short line a pharmacist would say. Wrong → −1 and you are locked for 2 s.
6. The deck runs out → the end: places, your pile of cards (tap one to re-read its back), 🏆 Top 5 · ⬅ Games · ↻ Play again.

## Rules (each line checked by a script)

S1. **Seats:** you + 3 🤖 (Fox · Owl · Cat), always 4. A 🌐 friends room = later.
S2. **Deck: 24 cards** (the list below). Each card has: a name (Thai + English), its own drawn picture (SVG), **one label clue** (pictogram 1–2 + one line), one **"Tell the patient"** back line, its source id, and a look-alike partner (for Hard).
S3. **Board:** Easy **8** cards · Medium **12** · Hard **12** face up (4 a row). A taken card is replaced from the deck until the deck is empty.
S4. **The clue:** each round asks for one card **that is on the board**. Easy = pictogram + full line · Medium = the line only · Hard = the line only, and the card's look-alike partner is on the board next to it while the partner is still in play. *(Clarified while coding: Hard deals the deck in look-alike pairs side by side — slots 1-2, 3-4, … — and a freed slot waits until its pair-mate is taken too, then the next pair fills both. Once one card of a pair is taken, the other can no longer have its partner beside it.)*
S5. **A clue points to exactly one card.** No two cards share a clue line or a pictogram pair (checked over the whole deck).
S6. **Round start:** the clue shows blurred for **0.5 s**, then sharp. Taps during the blur do nothing.
S7. **First right tap takes the card: +1**, the card goes to that seat's pile, the round ends. Its back shows for **3 s** (tap ▸ to go on sooner).
S8. **Wrong tap: −1** and that seat is **locked 2 s** (taps do nothing, 🔒 on the seat). A score can go below 0.
S9. **Only one tap counts per 300 ms per seat** (a phone double tap is one tap).
S10. **Nobody right in 10 s** → the card glows, nobody scores, its clue goes to the bottom of the round list (the card stays on the board). The 10 s count after the blur; then a 1.5 s ⏱ pause (tap ▸ to go on sooner).
S11. **The end:** when all 24 cards are taken. Places by points; tie → fewer wrong taps; still tied → the same place.
S12. **🤖 levels** (seeded random, so tests repeat): reaction after the blur Easy **3.5–6 s** · Medium **2.5–4.5 s** · Hard **1.6–3.2 s**; wrong-tap chance **20 / 12 / 6 %** (a wrong bot tap picks a card on the board, then the bot waits its 2 s lock and may still try the right card).
S13. **Logging and 🏆:** one `game_plays` doc per finished game (`game: 'snap'`, `mode: 'l1' | 'l2' | 'l3'`, score, rights, wrongs, place); 🏆 Top 5 = the best score **per level**. A game left early is not logged. No change to the app's quiz points.
S14. **Sample-data banner:** while `SNAP_CHECKED` is false in the card data, the lobby shows the orange banner and every card back ends with "ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ". It turns true only after the owner's sign-off on the fact check.
S15. **Phone first:** lobby, play and end fit **320 px** with no side scroll; cards ≥ 64 px wide; the clue frame and the board never cover each other; also 390 px and iPad.
S16. **Words:** English UI like the other games, hover titles EN · TH · KR; the clue lines and card backs are Thai (a drug name may stay English).
S17. **Look and sound:** our own SVG pictures (flat, no brand, no real package copied); grab / wrong / lock / end cues from the kit's free set; 🎵 BGM from a free source via the music skill (owner picks).

## The 24 cards (v4 — checked by HP-Claude-Seek 2026-12-12: of the 16 GPT rows 14 pass, 2 fixed (1, 12); still waiting for the pharmacist sign-off, S14)

| # | id | Card (TH · EN) | Clue on the label piece | Tell the patient (back) | Look-alike |
|---|---|---|---|---|---|
| 1 | para-tab | ยาเม็ดพาราเซตามอล 500 มก. · Paracetamol tablet | 💊🚫 เม็ด 500 มก. ไม่เกิน 8 เม็ด/วัน | กินเมื่อปวดหรือมีไข้ ห่างกันอย่างน้อย 4 ชม. ไม่กินซ้ำกับยาอื่นที่มีพาราฯ ไม่ควรใช้ติดต่อกันเกิน 5 วันโดยไม่ปรึกษาเภสัชกร | 2 |
| 2 | para-syr | ยาน้ำพาราเซตามอลเด็ก · Paracetamol syrup (child) | 🥄⚖️ ยาน้ำลดไข้เด็ก: ขนาดตามน้ำหนัก | ให้ยาตามขนาดที่เภสัชกรแนะนำ ใช้ช้อนตวงหรือหลอดตวงยา ไม่ใช้ช้อนกินข้าว | 1 |
| 3 | ors | ผงเกลือแร่ ORS · Oral rehydration salts | 🥛🥄 ผสมน้ำสะอาดตามปริมาณที่ระบุบนซอง | จิบบ่อย ๆ ทีละน้อย ผสมแล้วใช้ให้หมดภายใน 24 ชั่วโมง | 24 |
| 4 | cala | คาลาไมน์โลชั่น · Calamine lotion | 🖐️🔄 โลชั่นแก้คัน: เขย่าก่อนทา | ใช้ภายนอก ทาบาง ๆ เลี่ยงบริเวณรอบดวงตา ห้ามรับประทาน | 5 |
| 5 | antacid | ยาน้ำลดกรด · Antacid suspension | 🔄🥄 ยาน้ำลดกรด: เว้นห่างจากยาอื่น | เขย่าขวดก่อนริน เว้นห่างจากยาอื่น 2–4 ชม. หรือตามเภสัชกรแนะนำ | 4 |
| 6 | eye-drop | ยาหยอดตา · Eye drops | 👁️💧 หยอดตาตามจำนวนหยดที่ระบุ | อย่าให้ปลายขวดแตะตา จดวันเปิดขวด ตรวจอายุยาหลังเปิดตามฉลาก | 8 |
| 7 | eye-oint | ยาป้ายตา · Eye ointment | 👁️〰️ ป้ายยาด้านในเปลือกตาล่าง | ป้ายตามเวลาที่กำหนด ตาอาจมัวชั่วคราว รอให้มองเห็นชัดก่อนขับรถ | 19 |
| 8 | ear-drop | ยาหยอดหู · Ear drops | 👂💧 หยอดหู | อุ่นขวดในมือก่อนหยอด เอียงศีรษะค้างไว้สักครู่ | 6 |
| 9 | nasal-dec | ยาพ่นจมูกลดอาการคัดจมูก · Decongestant nasal spray | 👃💨 ไม่ควรใช้ติดต่อกันเกิน 3 วัน | ใช้นานเกินไปอาจทำให้คัดจมูกกลับมาหนักกว่าเดิม | 10 |
| 10 | nasal-ster | ยาพ่นจมูกสเตียรอยด์ · Steroid nasal spray | 👃📅 พ่นจมูกลดอักเสบทุกวันตามสั่ง | ใช้สม่ำเสมอตามที่แนะนำ ยาอาจใช้เวลาหลายวันจึงออกฤทธิ์เต็มที่ | 9 |
| 11 | inh-ster | ยาสูดพ่นสเตียรอยด์ · Steroid inhaler (preventer) | 😮‍💨🚰 บ้วนปากหลังใช้ยา | ใช้ทุกวันแม้ไม่มีอาการ บ้วนปากช่วยลดเชื้อราในปาก | 12 |
| 12 | inh-rel | ยาสูดพ่นขยายหลอดลม · Reliever inhaler | 😮‍💨⚡ สูดพ่นบรรเทาหอบเมื่อมีอาการ | เขย่าก่อนพ่น พกติดตัว ถ้าใช้บ่อยขึ้นพบแพทย์ หอบรุนแรงหรือพ่นแล้วไม่ดีขึ้น โทร 1669 | 11 |
| 13 | supp | ยาเหน็บทวาร · Rectal suppository | 🚫👄 ยาเหน็บ ห้ามรับประทาน | ถ้ายานิ่ม แช่เย็นสักครู่ก่อนแกะ | 23 |
| 14 | vag-tab | ยาสอดช่องคลอด · Vaginal tablet | 🌙↗️ สอดช่องคลอดก่อนนอน | ใช้ให้ครบตามจำนวนวันที่สั่ง แม้อาการดีขึ้น | 20 |
| 15 | abx-cap | ยาปฏิชีวนะชนิดแคปซูล · Antibiotic capsule | 💊📆 แคปซูล: กินให้ครบตามแพทย์สั่ง | แม้อาการดีขึ้น อย่าหยุดยาเอง ให้กินตามระยะที่แพทย์กำหนด ไม่แบ่งยาให้ผู้อื่น | 16 |
| 16 | abx-dry | ยาปฏิชีวนะผงแห้งผสมน้ำ · Antibiotic dry syrup | 💧📏 ผงยาในขวด: เติมน้ำถึงขีด | ผสมน้ำตามฉลาก เขย่าก่อนตวงทุกครั้ง กินตามจำนวนวันที่สั่ง ทิ้งยาที่เหลือเมื่อหมดอายุหลังผสม | 15 |
| 17 | cpm | ยาแก้แพ้ชนิดง่วง · Sedating antihistamine | 😴🚗 อาจทำให้ง่วงซึม | หลีกเลี่ยงการขับรถ ทำงานกับเครื่องจักร และเครื่องดื่มแอลกอฮอล์ | 18 |
| 18 | nsaid | ยาแก้ปวดกลุ่ม NSAIDs · NSAID tablet | 🍚⏱️ ยาเม็ดแก้ปวดอักเสบ: พร้อมอาหาร | กินพร้อมหรือหลังอาหาร หากถ่ายดำคล้ายยางมะตอยหรืออาเจียนเป็นเลือด ให้หยุดยาไปโรงพยาบาลทันที | 17 |
| 19 | ster-cream | ครีมสเตียรอยด์ · Steroid cream | 🖐️🪶 ครีมลดอักเสบ: ทาบาง ๆ ตามสั่ง | ไม่ทานานหรือทากว้างเกินที่แนะนำ โดยเฉพาะบริเวณใบหน้า | 7 |
| 20 | fung-cream | ครีมรักษาเชื้อรา · Antifungal cream | 🖐️📅 ครีมต้านเชื้อรา: ทาให้ครบตามสั่ง | ทาตามระยะที่ฉลากหรือเภสัชกรแนะนำ แม้ผื่นดีขึ้นแล้ว ไม่ควรหยุดยาเอง | 14 |
| 21 | lozenge | ยาอมแก้เจ็บคอ · Throat lozenge | 👄⏳ ยาอมแก้เจ็บคอ: อมช้า ๆ ไม่เคี้ยว | อมให้ละลายในปาก หากปากหรือคอชา ให้รอจนหายชาก่อนเคี้ยวอาหาร | 22 |
| 22 | ntg | ยาอมใต้ลิ้นแก้เจ็บหน้าอก · Sublingual nitroglycerin | 👅🫙 อมใต้ลิ้น เก็บในขวดเดิมปิดแน่น | นั่งพักก่อนอม หากผ่าน 5 นาทีหลังเม็ดแรกแล้วยังไม่ดีขึ้น หรืออาการแย่ลง ให้โทร 1669 ทันที | 21 |
| 23 | insulin | ปากกาอินซูลิน · Insulin pen | ❄️🌡️ ปากกาฉีด: ก่อนใช้แช่เย็น ไม่แช่แข็ง | หลังเริ่มใช้ให้เก็บตามอุณหภูมิและอายุที่ฉลากระบุ เลี่ยงแดดและความร้อน เปลี่ยนเข็มทุกครั้ง | 13 |
| 24 | effer | ยาเม็ดฟู่ · Effervescent tablet | 🥤🫧 ละลายน้ำก่อนดื่ม ห้ามกลืนทั้งเม็ด | รอให้เม็ดยาละลายหมดก่อนดื่ม | 3 |

Owner rule 2026-12-12: **GPT drafts, Claude checks**. 16 rows were redrafted by GPT (ChatGPT, owner's account) and checked by HP-Claude-Seek against the sources (evidence: Shared label-snap-claude-check.md): 14 pass; card 1 put back the 5-day line, card 12 put back "เขย่าก่อนพ่น" (1669 confirmed). Open for the pharmacist: card 1 (5 vs 3 days), card 6 (drop count), card 7 ("รอให้มองเห็นชัดก่อนขับรถ"), card 9 (3 vs 5 days). Look-alike pairs made mutual while coding (12 pairs: 1-2 · 3-24 · 4-5 · 6-8 · 7-19 · 9-10 · 11-12 · 13-23 · 14-20 · 15-16 · 17-18 · 21-22); pictograms of 13 and 23 cut to 2 (S2). v2 (HP-Claude-Seek, Claude + GPT, sources opened 2026-12-12, all links in [label-snap-facts.md](label-snap-facts.md)): **11 pass** (2 3 4 8 9 11 13 14 17 19 24) · **5 reworded** where both vendors agreed (5 15 18 21 22) · 5 clues made one-card-only for S5 (2 4 10 15 19) · **8 wait for the pharmacist / owner** (1 6 7 10 12 16 20 23 — wording detail, nothing dangerous) · none dropped.

Each line above is still a **draft**: wording may change after the fact check (e.g. day counts, "หลังอาหารทันที" vs "หลังอาหาร"). Numbers that differ by product (eye-drop shelf life after opening, insulin room-temperature days, dry-syrup days) are deliberately written as "ดูวันที่บนฉลาก" instead of a number.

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
- `scripts/snap-rules-check.cjs` — S3 S4 S6–S12: board sizes, refill, blur, +1 / −1 / lock 2 s, 300 ms double-tap, 10 s time-up to the bottom, end + ties, bot timing and wrong rate per level (seeded, 2 000 games a level).
- `scripts/snap-qa.cjs` (kit harness) — S1 S13–S16: lobby, a full game vs bots, card back, end screen, one `game_plays`, ✕ = no log, banner while unchecked, 320 / 390 / iPad with nothing covering anything.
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
