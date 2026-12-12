# Content Creator (CAFE) division

The social-content division: intern post form, admin content board, separate CAFE points.

## How to get to it (user POV)

Intern (CAFE users): the ＋ opens the content form. Admin: Dashboard ▸ 📸 Content Creator.

Users with both an intern group and a CAFE group (e.g. extra group Audit) get one round switch in the profile card (🎓 Intern ⇄ 🎬 Content). (V101.525)
- No remembered choice in this browser/domain → opens in **Intern** (intern score in the header). เปิดเบราว์เซอร์/โดเมนใหม่ครั้งแรก = หน้า intern
- A tap is remembered per user in this browser; the remembered choice always wins.
- CAFE-only users (no intern group) stay in the Content UI with no switch.

## Scripts that drive it

- `cafe-content-qa` — cafe-content.js: other users see nothing new; post form
- `cafe-content-admin-qa` — admin board: month filter, totals, like / reach numbers
- `cafe-points-admin-qa` — scoring a social post adds to cafePts; 🌸 chip only when > 0

## What usually lies

- CAFE visibility is per user (`myUserDoc.division`); the shared harness user is not CAFE, so flip the fixture before expecting the form.
