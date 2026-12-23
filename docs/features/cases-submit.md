# Submit New, cases, events & the ＋ tab

The intern ＋ launcher (Submit New), case / product / event forms, My Cases rows, and the admin e-mail on a new case.

## How to get to it (user POV)

Intern: the ＋ sunset tab on the right edge ▸ Submit New. Home ▸ My Cases.

## Scripts that drive it

- `fab-edge-tab-qa` — the ＋ is a sunset tab on the right edge, above the Safari bar
- `submit-new-lean-qa` — Submit New lean: chips, pinned Submit, one-row Case form; 📄 takes a PDF or a phone photo (shrunk to a JPEG, long side 2200, uploaded as .jpg)
- `case-file-review-qa` — the Case file read (V102.794): nothing is read after Send; the server takes only the JPEG pages an admin covered (an intern's call, an old tab or a PDF does nothing) and never opens the stored file; iApp OCR → Gemini on the text, thin text or iApp down → Gemini on the covered pictures; admin Review card, Compare, Gemini / Opus / Sol through the same cover step; V102.799: iApp gets 150 s at most, then Gemini reads the pictures; the message says why nothing was read
- `case-cover-qa` — 🖍 the shared cover tool `case-cover.js` with an attached file: an 8-page PDF and a photo, every page covered or ticked, every finished picture looked at, bars kept when closed halfway, a close while loading, over 30 pages, a file that does not load; V102.799: 30 heavy pages near the 18 MB limit, a change after the look, a sideways phone photo; runs on a stand-in and on the real pdf.js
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
