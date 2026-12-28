# Project memory

## Product intent & audience

- Mobile-first quiz/practice app: users pick a course, choose a mode, answer questions, run timed mock exams, and review results in a "debrief" screen.
- Key user flows: courses → modes → question practice, mock exam (timed), debrief/review.
- Audience uses phones heavily; small-screen usability is a priority.

## Brand personality & voice

- Not yet inferred.

## Visual design & UX direction

- App has distinct pages (courses, modes, question, mock, debrief), each scoped to its own identity/styles to avoid cross-page CSS leakage.
- Mobile responsiveness conventions adopted:
  - Larger, touch-friendly buttons on small phones.
  - Question counter pinned at top while scrolling long questions.
  - Screen title shrinks on question pages to save vertical space.
  - Careful text scaling across devices; avoid broken/overlapping small-screen rules.

## Decisions, constraints & rationale

- Git commit/push not possible in this environment; project is not connected to a git repo. Bolt Version History (clock icon) serves as the source of truth for change tracking; GitHub can be connected via Bolt's UI if traditional git is wanted. Rationale: rely on Bolt's automatic versioning unless the user connects a remote.
- Session state persistence decided:
  - Answer history already saved on-device; extended persistence so refreshing mid-practice or mid-mock resumes the exact session (same questions, same shuffled answer order, same position).
  - A running mock keeps its deadline ticking across reloads so reloading can't bypass the timer.
  - Last visited page is remembered so a refresh lands back on it (e.g., a course's mode screen) instead of the course list.
- Implementation detail: each answered question result stores its own option order (not a single shared shuffle order) so resume restores identical answer layouts; restore logic was updated to match after a broken edit was repaired.
- Session-saving auth/secrets, if any, belong in secure storage — never in code or memory.

## Progress sync & analysis

- Identity: name entered once on first launch, bound to a generated `deviceId` in `localStorage` (`cbt.identity.v1`). Same name on another device attaches to the same student; "SWITCH" on the courses screen flushes the outbox, clears local state, and re-prompts.
- Storage: Cloudflare D1 `cbt-progress` (binding `DB`), tables `students`, `devices`, `answers` (append-only event log with `event_id` UNIQUE for idempotency), `progress` (per student+question box/due, last-write-wins by `updated_at`).
- API: `functions/api/register.js`, `sync.js`, `state.js`. Frontend keeps `localStorage` + a localStorage outbox (`cbt.outbox.v1`) and flushes batches on debounce, `online`, `visibilitychange`, and `pagehide` (keepalive). Service worker skips `/api/*`.
- Schema lives in `schema.sql`; D1 binding also declared in `wrangler.toml` and set on the Pages project (production + preview). `schema.sql` is the source of truth for DB structure changes.

## Open questions & assumptions

- Resume-on-refresh behavior was verified syntactically but not clicked through live; assumes a mid-session refresh on a phone works as designed — user should confirm.
- Assumes no traditional git remote is desired unless the user connects one via Bolt's interface.