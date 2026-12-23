# AI reads a picture only after "no patient data" is ticked (V101.601)

Owner 2026-12-23 via PO: "A เพิ่มขั้นยืนยัน" — stop sending the picture on pick; the intern sees it first, ticks "this picture has no
patient data", and only then can tap the AI button. Draft PR, not live yet.

## How to get to it (user POV)
1. Submit New → ⋯ → 💊 Drug or 🩺 Disease → **📷 Fill from image**, or Submit New → ⋯ → 🛒 Product → **📷 Take or choose a photo**.
2. Pick a picture. It shows as a thumbnail. **Nothing is sent to AI yet.**
3. Under it: a red box **☐ This picture has no patient data: no name, HN, face, ID number or address** and a greyed **🔍 Read with AI**.
4. Tick the box → it turns green and **🔍 Read with AI** works. Tap it → AI fills the empty fields as before; you check them.
5. Change or remove the picture → the tick clears and the button greys again.

## Rules (each line checked by `scripts/ai-photo-confirm-qa.cjs`)
- R1. Picking a picture sends nothing to AI (Drug, Disease, Product).
- R2. The AI button starts disabled; the tick turns it on; tick + tap = one AI call (`intern_drug_vision` / `intern_disease_vision` / `intern_product_vision`) with the picture.
- R3. Without the tick nothing is sent: a tap on the disabled button or a direct call of the reader does nothing (the reader checks the tick itself, and says "Tick 'no patient data' first").
- R4. A new picture or ✕ Remove clears the tick (Drug / Disease also hide the row).
- R5. One language on the tick and the button: the one in use (TH when TH + KR are both on; EN when neither).
- R6. Phone: the tick is a ≥ 44 px target; no side scroll at 320 / 390 px.
- Not changed: the picture is still attached to the Drug / Disease draft for the admin (Storage `codex-sources/<uid>/`), as before; no server change, no rules change.

## Scripts that drive it
- `scripts/ai-photo-confirm-qa.cjs` — R1–R6 on the real page (fetch recorded, nothing leaves the page). `SHOT=<dir>` writes PNGs.
- `scripts/codex-image-fill-check.cjs`, `scripts/drug-submit-lean-qa.cjs`, `scripts/suggest-edit-all-fields-qa.cjs` — the forms around it, unchanged.

## What usually lies
- The tick is a promise by the intern, not a check of the picture: AI still sees what is in it. The server (`callAIProxy`) does not know about the tick.
- The Korean gap counter counts each `aiOkSay(EN, KR, TH)` Thai string as "no Korean" (separate literals); the baseline was raised by 3 for that.
- Other picture-to-AI paths are not photos an intern picks: `quiz-cover.js` sends existing quiz cover art as a style reference; `quiz-qimage.js` and `articles-admin.js` load on the admin page only. Not part of this change.
