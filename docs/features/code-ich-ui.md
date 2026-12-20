# 🚨 CODE ICH: UI rev 2 (look like the real ER, less to read)

Status: **draft PR #2749, V101.572 (provisional), no merge, no deploy.** Owner 2026-12-20 20:20 via PO approved the HP-GPT-UXUI mockup
(Shared `intern-port/code-ich-ui/CODE-ICH-before-after.html`) with these five choices:

1. **Start-page disclaimer: short.** A three-line box, then "ⓘ full notes (4)" opens the four disclaimer lines word for word.
2. **BP trend graphs in the station 1 choices: neutral blue before answering** (no hint). After answering, the graph of the right choice turns green and the others red.
3. **Station 4 prep tray on phones: 2 × 3** (two columns, three rows; three columns from tablet width up).
4. **Mixed pictures.** The start page (Lobby) uses the Free AI picture of the open fast-track kit, shrunk to WebP
   (`public/code-ich-kit.webp`, 840 px wide, about 18 KB, no text or brand on it). Everything in play (stations, the bedside monitor with
   ECG / ART, the Smart Card, the tray, the debrief bars) is inline SVG + HTML, so taps and the 320 px screen stay exact.
5. **Languages: TH and EN this round.** The KO button is hidden; a Korean site opens the game in EN. The KO text stays in the content block
   unchanged (the sha256 lock does not move), ready for a native check later.

## What changed on screen (UI only)

The medical content block (`/*CONTENT-BEGIN*/ … /*CONTENT-END*/`) is **not touched**: same drugs, numbers, answers and references [1]–[8].
Every number the new screens show is read from that block (or is already in it); the long texts are still there, folded under a tap.

- **Top bar:** TH · EN, 📋 Smart Card, a chip with the station (#n/7) and ★ score.
- **Lobby:** the kit picture with a "CODE ICH · FAST TRACK KIT · SEALED" badge, ▶ Open the box, four rule tiles (+10 / +5 speed / 40 s /
  📋 card), one line for case 3's random sub-case, the HUD clock (four door-to targets, the BP treatment target line, the Code ICH system
  metric with the Mayo note folded), the short disclaimer + full four lines, references.
- **Station:** case pill + seven progress dots, a bedside monitor (ECG II / ART, fictional case number, the station's HUD target chips,
  four vitals tiles taken from the scenario), the scenario text (folded for case 1, where the tiles say it; open for cases 2 and 3), the
  question with a 40 s ring timer, the choices, a "📋 Smart Card any time" hint.
  - Station 1: each choice has a bold headline, a time chip and a small BP trend graph (neutral before answering); the full choice text
    stays under the headline.
  - Station 4: a stainless prep tray, six tiles with an icon (all neutral until ✓ Check the tray); after checking, ✓ for the right ones,
    dashed for a missed one, ✗ for the trap.
  - Other stations: lettered choices (A–D).
- **Smart Card:** a clipboard: the drug selection algorithm as four rows (drug → reversal, with vial icons), the two rows that have a
  checked criterion (INR-based dosing, infusion rate and titration) as cards, the six unchecked rows as yellow sticky tags with their
  `[รอตรวจ…]` placeholder. All nine rows, all seven placeholders, the banner and the status lines stay.
- **Debrief:** a score ring (✓ right / total), one chip per station, a before / after bar chart from [4] and [5] (with "PDF check
  pending"), small chips for Mayo [3], reversal and NZ [8], case 2 as two columns (AHA/ASA 2026 [1] vs NCS/SCCM 2016 [6]), ▶ Play again,
  then "details" (all five evidence lines + the full-text note, the HUD list, the disclaimer) and references, folded.

## Tutorial (owner 2026-12-20 20:49 via PO: "มี tutorial สอนเล่นด้วย")

- Four visual steps, a picture each and one short line, TH · EN: 1 open the Fast-Track box (the kit picture) · 2 read the bedside
  monitor, tap 📋 Smart Card any time · 3 answer within 40 s, right +10 / speed up to +5, station 4: tap the 5 tray items then ✓ Check
  (the tray drawing shows blank tiles, so it gives no answer away) · 4 the Debrief (score, ✓ / ✗, evidence, sources).
- It opens by itself before the **first ▶ Open the box of a visit** (Skip goes straight into the game; the last step's button is
  ▶ Start). After that, ▶ starts at once, also after closing and opening the sheet again. Nothing is saved: the "seen" flag lives on the
  game page and the parent page only, so a new visit shows it once more.
- **📖 How to play** under ▶ on the Lobby opens it any time (the last button is ✓ Got it, focus goes back to 📖).
- ◀ Back / Next ▶, ← / → keys, Tab stays inside, Esc closes it before the sheet. It never touches the content block.
- Debrief fix from the 320 px screen: the [4] / [5] bar headers wrap as one line of text ("· เภสัชกร ER" no longer breaks letter by letter).

## Tests

`scripts/code-ich-qa.cjs` keeps I1–I7 with the same content lock. Changes: I3 checks that the Korean site opens the game in EN with
only TH · EN buttons; I6 fits TH and EN; new I8 checks the Lobby picture (local WebP, loaded, small), the neutral station 1 graphs before
answering, and the two-column tray at phone widths; new I9 checks the tutorial (first ▶ Start, 📖, Next / Back / Skip, Esc, no second
showing in the same visit, fit at 320 / 390 × TH / EN with buttons ≥ 44 px).

## Open before merge

- Pharmacist review of the content (unchanged by this round).
- Native Korean check before the KO button comes back.
- The Lobby picture is AI-made; the owner may want a photo or a drawing later.
