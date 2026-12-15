# Internship hours

Hours from the MLP time clock: pairing, sync writes, the User Hub bar, the intern Period card goal.

## How to get to it (user POV)

Admin: User Hub row ▸ ⏱ (⏳ pending name ▸ ✅ Approve name). Intern: Personal Info ▸ 📅 Period.

## Name approval (V102.754, owner 2026-12-16)

- Hours count only for the time-clock name an admin approved (`users.timeNameApproved`). The intern can still set or change `timeName`; until an admin approves it, the sync writes `internHours.status = 'pending'` and keeps the hours already counted.
- Migration: on the first sync after deploy, a user whose link already works (`status: 'ok'`, no `timeNameApproved`) is approved as-is. Nobody loses hours.
- Rules: `internHours`, `decayLastDate` and `timeNameApproved` are written only by the server (scheduled jobs, admin SDK) or an admin.

## Scripts that drive it

- `intern-hours-qa` — pairing, name link, sync writes, hours bar, ⏱ setter
- `intern-hours-goal-qa` — Period card: goal states grey → ⏳ waiting for admin approval / pending → amber → n / goal h
- `rules-intern-hours-lock.emu` — emulator only (not in CI): the three locked fields on users

## What usually lies

- Hours sync only when `internHoursTarget > 0`; a fixture without the target proves nothing about the sync.
- A fixture without `timeNameApproved` (and no `status: 'ok'`) syncs to 'pending', not to hours.
