# 🔒 PDPA name mask before AI (admin V102.792)

Before an admin's ✨ AI button sends a case, a Learning Note or a Journal entry out to an outside AI model, the server swaps people's names and ID-like numbers for placeholders. The AI never sees them. The reply comes back with the real names put back, so the admin reads it as before. Thai names are found by OpenThai 2.0 NLP Core Lite (OpenThai × iApp, CC BY-SA 4.0), which runs on our own Firebase server; the text is not sent anywhere else to be checked.

## How to get to it (user POV)

Nothing new to press. It works inside the ✨ AI buttons that already exist.

1. Admin opens, for example, Learning Note Review ▸ ✨ AI, Reflective Review ▸ Writing Analysis, a case's ✨ AI review or a case note's Translate, and runs it as today.
2. While it runs, the button shows "🔒 ⏳ model reading…": the lock says names are being hidden in the same step. Masking and the AI call are one server request, so there are not two separate stages to show.
3. The result reads as before, with the real names in it. A small grey line under the result says `🔒 3 names · 1 HN hidden from the AI`. Hover shows the Thai version: `ปิดชื่อ 3 จุด · HN 1 จุด ก่อนส่ง AI`.
4. If nothing needed hiding, the line does not show.
5. If the mask service is down, the AI does not run. The admin sees `🔒 Name check is offline · AI not sent · try again in a minute` with ↻ Retry. The text never goes out unmasked.

Interns see nothing new: their AI path is translation only, and that is not touched.

## Rules

- **Which AI calls:** only ✨ AI calls that carry intern-written case, note or journal text. Each one is marked by its feature tag:
  - Case Note: `case_review_ai` (✨ AI review), `case_note_translate` (Translate), `case_card_ask` and `case_article`.
  - Learning Note: `lnr_ai_review`.
  - Journal / Reflective: `reflective_feedback`, `writing_analysis`, `learning_entry` and `learning_summary`.
  - `laboon_brief` (case coaching), `casecard_translate`, `casecard_prompt` and `casecard_image` (text prompt only).
  - `case_to_quiz`, when a case is turned into quiz questions.
  
  The Drug and Disease Codex reviews (`ai_review`, `disease_ai_review`), quiz tools (including `review_writeup`), other images and voice are not touched.
- **No way around it:** for these tags the browser's direct-to-provider fallback (`callUniversalAI` with keys stored in the browser) is turned off, so a failed proxy call fails closed instead of sending unmasked text.
- **Before the request:** Case tools replace known patient names, current / previous case references and split-file base references in text locally, even on the local model path. Laboon uses Case A instead of the stored identifiers. Its editable draft and the handoff to speech use the same local filter. Server counts cover only additional matches by the server. A browser-only edit or a new name in free text can escape literal matching. Review the script before speaking it.
- **What is hidden:**
  - every PERSON the model finds, including nicknames and titles (นาง, คุณ, ป้า, น้อง, ภก.), becomes `[ชื่อ1]`, `[ชื่อ2]` and so on;
  - an HN (`HN` followed by digits), a 13-digit Thai ID card number (with or without dashes) and a phone number (0x-xxx-xxxx and variants) become `[HN1]`, `[เลขบัตร1]` and `[โทร1]`, numbered so that two different HNs come back correctly.
- **What is kept:** age, dates, drug names, disease names, places and hospital or shop names. They matter to the review and do not name a person.
- **Same name, same placeholder:** the same person gets the same placeholder everywhere in one request, so the AI can follow the story.
- **Names come back:** placeholders in the AI's reply are swapped back to the real text on our server before it reaches the admin's browser. A placeholder the AI changed, such as `[ชื่อ 1]`, is still matched. `case_article`, `case_card_ask`, `case_to_quiz`, Laboon briefs and Case Card outputs keep placeholders such as `[ชื่อ1]` and `[HN1]` for reuse in teaching, image prompts or speech.
- **Fail closed:** if the mask service fails or takes longer than 10 s, no text goes to the AI, and the admin gets the offline message.
- **What is logged:** only counts per kind (names, HN, ID, phone), stored beside the usage record. Never the names.
- **Credit:** AI API Settings ▸ Usage shows the line "Thai name finder: OpenThai 2.0 NLP Core Lite by OpenThai × iApp (CC BY-SA 4.0)" with a link to the model page.

## How it is built

- A new Python Cloud Function, `piiMask`, in its own codebase (`functions-py/`, next to the Node `functions/`). It loads the model once per instance (under 1 s) and takes about 30 ms per sentence.
- Only `callAIProxy` may call it: it uses a server-only secret and is not reachable from browsers.
- `callAIProxy` (Node) calls `piiMask` for the listed feature tags, sends the masked prompt to the provider, then restores the reply.

## Scripts that drive it

- `pii-mask-check` (Python, new; `scripts/pii-mask-check.py`, run by `node scripts/pii-mask-check.cjs` with the `functions-py/venv` model — local only, it skips on CI, which has no Python model) — the four sample sentences: every name hidden; HN, ID and phone hidden; age, dates, drugs and places kept; the same name gets the same placeholder.
- `pii-restore-check` (Node, new) — placeholders put back, including the AI's variants; a reply with no placeholders comes back unchanged.
- `ai-proxy-mask-check` (Node, new) — a listed feature tag is masked before the fake provider sees it; an unlisted tag is untouched; mask down means no provider call and the offline error.
- `pii-mask-ui-qa` (new) — the grey 🔒 line with counts; the offline message with ↻ Retry.

## What usually lies

- The model misses some names, for example a name written without a title in the middle of English text. The mask lowers the risk; it is not a guarantee. Admins should still not paste ID card photos or full records.
- Only text going to Case Card image generation is masked. Pixels, document readers / OCR, local image stamps and voice synthesis are separate paths.
- A cold start of the Python function adds a few seconds to the first ✨ AI press after a quiet period.
