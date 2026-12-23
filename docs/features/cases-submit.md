# Submit New, cases, events & the ＋ tab

The intern ＋ launcher (Submit New), case / product / event forms, My Cases rows, and the admin e-mail on a new case.

## How to get to it (user POV)

Intern: the ＋ sunset tab on the right edge ▸ Submit New. Home ▸ My Cases.

## Scripts that drive it

- `fab-edge-tab-qa` — the ＋ is a sunset tab on the right edge, above the Safari bar
- `submit-new-lean-qa` — Submit New lean: chips, pinned Submit, one-row Case form; 📄 takes a PDF or a phone photo (shrunk to a JPEG, long side 2200, uploaded as .jpg)
- `case-file-review-qa` — the Case file read (V102.713): iApp OCR → Gemini on the text only (names / HN hidden), thin text or iApp down → Gemini reads the page; admin Review card, Compare, retry with iApp / Gemini / Opus / Sol
- `case-file-pause-check` — ⏸ (V102.793) while `CASE_FILE_READ_PAUSED` in functions/index.js is true, `readCaseFile` opens no attached file, writes nothing and calls no AI: the intern's call and every admin retry
- `case-kidney-qa` — 🫘 Kidney tile (V101.304): icons-only tiles (short word when open), Thai-CKD score (age · SBP · waist · DM +3), kit rules (criterion / ≥7 / 3–6 + modifier), strip result, saved as `kidney` only when touched
- `submit-product-launcher-qa` — the Product launcher opens the in-modal Product pane
- `submit-event-qa` — new invites start private (invite-ticket.js)
- `case-studio-ui-check` — Case studio UI (Playwright)
- `my-cases-rows-qa` — My Cases as timeline rows on desktop (≥ 701 px)
- `case-mail-notify-check` — notifyAdminOnNewCase mails the admin; LINE + mail independent; someone else's case or a repeat sends nothing
- `notify-once-check` — the intern-called notify callables (quiz submitted, new case, new product) send for the doc's own user or an admin only, once per doc / quiz submission
- `mic-probe-qa` — 🎤 Case by voice step 0 (temporary `public/mic-probe.html`): environment report, 5 s recording with a fake microphone, 📋 copy, refused / missing microphone say FAIL, no network request
- `case-daily-log-export-qa` — Case daily log export: one inline line, file icons, rows of one height
- `csv-formula-guard-intern-qa` — the intern My Cases CSV export neutralises formula-looking cells
- `event-stamp-ack-qa` — Event Stamp: CONTINUE acknowledges the stamp for good (own doc + this device), an admin preview writes nothing
- `event-stamps-zip-qa` — admin: "⬇ All (ZIP)" on an event's stamp list is a valid ZIP with unique names
- `rules-event-stamp-join.emu` (emulator, not CI) — `event_stamps` auto-claim: whoever tapped Join on or before the event day gets the stamp, no code

## What usually lies

- `[hidden]` loses to `display:flex` on the preview row — assert computed display, not the attribute.
- Phone vs desktop rows differ at 701 px; the phone harness (390 px) cannot see the desktop rows.
