# Drug & Disease Codex (admin)

The admin Codex forms (lean heads, emoji-first drug form), published list, Incomplete view, AI auto-draft, batch draft, files, seeds, paediatric dosing.

## How to get to it (user POV)

Admin: Dashboard ▸ Drug Codex / Disease Codex.

## Scripts that drive it

- `drug-form-head-qa` — drug form one-row header (drug-toolbar.js)
- `drug-form-ui-qa` — emoji-first drug form: tab pill colour = % filled
- `disease-form-head-qa` — disease form header as lean as the drug form
- `dxa-autodraft-inline-qa` — Disease Codex list: 🤖 turns the toolbar row into Auto-Draft (name input · ▸ Generate · model chip · ✕), no yellow panel or second model rail; Enter / Esc / ✕; empty name and a failure keep the row ready
- `drug-list-ui-qa` — published list least-complete-first, three fixed tiers
- `drug-codex-incomplete-view-qa` — Incomplete view: < 90 % only, chip rail narrows
- `drug-autodraft-chip-qa` — 🤖 AI Auto-Draft panel as one line
- `drug-codex-batch-qa` — multi-select AI draft never writes; a throwing fake Firestore
- `drug-codex-review-sheet-qa` — V102.640 owner pick 2 (mockup-codex-batch-review): after 🤖 batch drafts, 📋 Review n opens one sheet — ⚡ Short fields (ATC / Class / Brands for drugs that had them empty, ticked, bad ATC shape unticked + amber, editable, one batch write) and 🩺 Clinical (🔍 AI Review on another provider + Jev per drug, 2 at a time; clean = no safety / factual / consistency finding + Jev ok, ticked; ⚠ n opens the full form); only empty fields are written, aiDrafted kept; "One by one" keeps the old path
- `admet-visual-lean-qa` — V102.641 / intern V101.311 owner pick A + B (mockup-admet-visual-lean): 🎨 ADMET Visual is one header row (model ▾ — Nano Banana or GPT Image 2.6 via the Image API), one chip row (📊 🫀 🔀 · +MoA +Class +Ind · 🔤 · 🇹🇭/EN · ✏️), A D M E T dots with "n empty · 🤖 Fill", Generate in the picture, 🔁 ⬇ 💾 after; 🔤 (default) asks for a picture with no text and lays the PK words over it (quick words, then AI ≤55 chars), tap to edit, saved as `pkVisual.labels` + `labelLang`, reopened with them; the intern drug page draws them in the same slots
- `admet-steps-qa` — V102.676: the step strip 🧠 Card lines › 🎨 Visual › 💾 above Card lines (the next step's real button pulses; still ring under reduce-motion; gone when all are done), the picture's words = the Card lines (no second AI call), and the "Saved ADMET Visual" thumbnail draws `pkVisual.labels` over the picture.
- `drug-one-save-qa` — V102.696 (owner 2026-11-20, mockup-drug-fda-save/): 🇹🇭 / 🚩 labels are icons only (words in the placeholder, nothing reaches into the box); ONE 💾 — 🧠 Card lines have no 💾 / "✓ saved", a change puts an amber dot on 💾 Save Drug which writes pkCard in the same update (unchanged lines are not rewritten); the strip's last step is 🖼 Picture on the page; the ADMET words sit in a strip UNDER the picture (admin thumbnail; index.html checked statically).
- `drug-leaflet-ocr-qa` — V102.712 (owner pick B, mockup-iapp-ocr-drug/): 📄 inside the 🇹🇭 box reads a leaflet (PDF / photo) through aiProxy `iapp_ocr` (iApp OpenThai OCR, 0.15 IC a page); CODE finds the ข้อบ่งใช้ / สรรพคุณ / Indications heading (6 leaflet styles, a word inside a sentence is not a heading) and fills the box green; source line · ↶ คืนค่าเดิม · ดูทั้งเอกสาร; 💾 Save Drug writes it; no heading / failed read / over 7 MB say so; another drug starts clean. The proxy route itself is not run offline — deploy `callAIProxy` first. · V102.721 (owner pick A, mockup-leaflet-fields/): ✨ in that line fills the EMPTY fields with AI fill, the leaflet as its only source (`drug_leaflet_fill`), green until typed in, ↶ empties them again
- `drug-codex-files-qa` — 📎 download files on both sides
- `bronchodilator-seed-qa` — inhaled bronchodilators → pending drafts, names only
- `peds-dosing-qa` — peds-dosing.js data, calculator, intern markup, admin import
- `drug-codex-lean-b-qa` — V102.637 owner pick B (mockup-codex-lean): one line per drug (name + thin % bar · ATC / Cls / Brd dots — ○ = add at that field · 🤖 ✏️ ⋯ with who / when / 📰 inside), column heads filter in Incomplete first (ATC / Class / Brands chips gone), no avg line, 👶 / 🫁 imports under 📥, drafts grouped by source (note once, % per row, ✓ Approve amber + "⚠️ Only n% filled" under 80 %, no "new entry")
- `drafts-approve-group-qa` — V102.710 owner pick A (mockup-drafts-approve-group/lean-ABC.png): "✓ n" on an import / articles drafts group head (n = drafts ≥ 80 %, shown when n ≥ 2, never on 🙋 Interns); tap 1 arms in place ("✓ n ยืนยัน" + ↩, skipped rows dim), tap 2 publishes those with bonus 0
- `codex-bonus-blank-qa` — V102.651: the approve "🎁 Award points" box opens empty (no default score); OK = 0 points, chips fill it, an AI-suggested score is the first chip.
- `pk-card-lines-qa` — V102.652: 📊 tab ▸ 🧠 Card lines on a published drug (five one-line A D M E T facts for the intern PK flash cards): 🤖 Shorten = one AI call, 💾 writes only `pkCard`, hidden on drafts / Add.
- `pk-card-batch-qa` — V102.654: 📥 ▸ 🧠 Card lines sheet (`pk-card-batch.js`) — drugs with PK text and no `pkCard`, ten at a time; 🤖 Shorten = one AI call per empty row, ✓ per row, 💾 writes only ticked rows.
- `drug-verify-gate-check-qa` — V102.638 owner pick AI Review + Jev: the "tabs unverified" gate's 🔍 Check — AI Review (another model than the drafter) gives the reason, Jev (jevCheckDrug) flags a tab that may be about another drug and Thai ≠ English in Education; each tab ✓ / ⚠️ + one line, "✓ n clear" ticks only clear tabs; advice only
- `jev-drug-check-check` — functions/jev-drug-check.js: on_topic per known tab, same_meaning per Education field with EN + TH, cached, ok / look / bad (quiz thresholds, not calibrated on drug text), admin-only, writes nothing to the drug
- `ai-capsule-qa` — the AI capsule on the Drug + Disease Codex forms
- `codex-gallery-poneglyph-qa` — the Codex Gallery lives in PONEGLYPH (🖼️ Gallery on the rail), not in the Grand Line Deck
- `rj-gallery-qa` — 📰 Ranya Journal posts in the Gallery (V102.779): ＋ RJ uploads one picture (Storage `rj-posts/<sha256>`, list in `_meta/rj_gallery`, `public/rj-gallery.js`), status pill ร่าง · รอตรวจข้าม · รอเจ้าของ · เผยแพร่แล้ว saves on change, 🗑 asks in the tile; board cards (ink border, hard shadow, a colour mat per kind). Lies: the status is typed by the admin, nothing checks it against the real post; a PDF is refused (pictures only)
- `codex-make-quiz-qa` — 🧪 Make a quiz on a published Disease Codex row: AI writes 5 single-best-answer questions
- `codex-write-article-qa` — 📰 Write article on a published Disease Codex row: AI condenses the monograph into a short article
- `dca-ai-trail-qa` — Drug Codex form: which model filled the entry (🤖) and which checked it (🔍), kept on the saved entry
- `dxa-ai-trail-qa` — Disease Codex form: the same 🤖 / 🔍 model trail
- `drug-add-btn-line-qa` — Drug Codex list toolbar: "+ Add Drug" stays on the same line at ~1000 px

## What usually lies

- Pending drafts carry `submittedBy = admin uid` so the existing rules accept them; a fixture with another uid "fails" on rules, not on the feature.
- The batch draft must never write: the fake Firestore in `drug-codex-batch-qa` throws on touch — keep it that way when extending.
