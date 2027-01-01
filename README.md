# Pattern-Driven CBT Practice

Turn theory past papers into mastery-focused CBT practice — AI generates the questions once, and the lean app drills them with pattern notes and spaced repetition (no AI at runtime).

[Live prototype](https://cbt-summer.pages.dev) · [GitHub](https://github.com/Lycan-Xx/cbt-summer)

---

## What this project is

Pattern-Driven CBT Practice is a lightweight study tool for a chemistry student preparing for computer-based tests (CBTs). It turns past theory papers and course materials into a bank of objective questions, then drills those questions using immediate feedback, pattern-recognition notes and a simple spaced-repetition system.

The project has two halves:

1. **A preparation workflow (mostly outside the app):** an AI coding agent reads a course's past papers and notes, converts the recurring theory patterns into objective questions, verifies them where possible, and writes a JSON question bank.
2. **A tiny quiz app:** plain HTML, CSS and JavaScript hosted on Cloudflare Pages. It loads the JSON banks, quizzes you, explains every answer, tracks what you have mastered and syncs progress between your phone and PC.

There is no AI inside the running app, no API key, no login screen and no framework. All questions and explanations are generated in advance and stored as static files.

---

## Why it exists

Most of the available past papers are theory-based, but the exams are now being delivered as CBTs. The working assumption behind this project is:

- examiners will keep reusing the same past questions and patterns;
- theory questions will be converted into objective ones;
- values, wording or the direction of a question may be changed;
- the past papers themselves reveal the topics, depth, weighting and wording style that matter.

So instead of reading notes passively, the plan is to:

1. extract every past question and see which topics repeat;
2. turn those questions into a large set of plausible objective questions;
3. practise them repeatedly until the patterns are recognised instantly;
4. track failures and resurface them using spaced repetition.

Pattern-Driven CBT Practice is the app side of that plan. The question-generation side lives in [`PROMPT.md`](PROMPT.md) and is run once per course with an AI agent such as OpenCode.

---

## What it is not

- It is **not** an official university product or an official exam simulator.
- The questions are **AI-generated**, not leaked or guaranteed exam questions.
- It does **not** predict what will appear in the real exam. It is a drill tool based on past-paper patterns.
- It is **not** a multi-tenant learning platform. Sync exists for personal continuity across devices, keyed by name and device id, with no password or authentication.

The app displays this disclaimer in the interface, along with a warning that AI-generated answers can be wrong. Questions marked with `"check": true` show a **VERIFY THIS** tag and should be checked against the original material.

---

## Design philosophy

### 1. The past papers are the standard, not just a source of facts

The question bank is driven by the shape of the past papers:

- topics must come from the papers, not from extra reading;
- repeated questions deserve more variants;
- long theory/essay questions are split into several small objective questions;
- direct conversions come first, then changed values, then reversed or reworded versions;
- other notes and textbooks are used to find and verify answers, not to expand the syllabus.

This keeps the question banks aligned with how the course has actually been examined.

### 2. Convert theory patterns into testable decisions

Each question is designed to test a specific decision: a definition, a reason, a comparison, a sequence of steps, an odd-one-out or a calculation. Options are plausible mistakes rather than filler, and each question carries a `pattern` note explaining how to recognise and solve that family of questions.

The goal is not memorising a sentence. It is recognising the pattern quickly under exam conditions.

### 3. Retrieval and spaced repetition over passive review

Practice gives immediate feedback and brings missed questions back a few questions later. Longer term, every answered question moves through review boxes:

| Box | Meaning | Next review after a correct answer |
| --- | --- | --- |
| 0 | Missed / new | Due now |
| 1 | Learning | 1 day |
| 2 | Reviewing | 2 days |
| 3 | Mastered | 4 days |

A correct answer moves a question up one box. A wrong answer resets it to box 0, due immediately. A question is considered **mastered** at box 3, which requires three correct answers in separate reviews. Both practice and mock exams update this progress. Practice and mock are deliberately different: practice teaches, mock tests.

### 4. Generate with AI, run without AI

All generation happens before deployment. The running app only fetches JSON files. That means:

- no API keys or per-answer costs;
- no network dependency during a practice session;
- fast, predictable behaviour on a phone;
- easy review of questions before committing them.

### 5. Lean by default

- One static site under `public/`.
- No framework, no bundler, no build step.
- Adding a course means adding a JSON file and one line in `public/data/index.json`. No code changes.
- Raw materials stay out of git; only the generated banks are committed.
- Manual, reviewable imports beat a complex admin panel for a personal project.

### 6. Cap, don't force, the question count

The target is **up to 100** questions per course, not exactly 100. If the material only supports 45 good questions, generating 45 is better than padding with repeats or invented content. Every bank is a snapshot of the papers that existed when it was generated and can be regenerated later.

### 7. Be honest about uncertainty

When an answer is supported by the supplied materials, it is marked `"check": false`. When materials are missing or vague and the answer relies on general knowledge, it is marked `"check": true`. The question's `source` points back to the past paper question that inspired it. Missing citations are never invented.

### 8. Local-first, with optional sync

Progress is saved in the browser first. When online, answer events are queued and pushed to Cloudflare D1 so that using the same student name on a phone and a PC merges progress. The app still works if the backend is unavailable or the device is offline after its first load.

---

## How it works

### 1. From materials to question bank

Raw papers and notes live in:

```
materials/<CODE>/
```

This folder is ignored by git, so private or copyrighted material is never committed.

For each course, an AI agent is pointed at that folder and given Prompt 2 from [`PROMPT.md`](PROMPT.md). The agent:

1. **Reads everything** — PDFs, scans, images and notes — using OCR or vision when text extraction fails. Unreadable pages are reported instead of guessed.
2. **Maps the papers** — writes `materials/<CODE>/analysis.md` listing every past question, its topic, repeat frequency and the objective questions it could become, then waits for approval.
3. **Generates up to 100 questions**, weighted by the analysis:
   - direct conversions of past questions and their sub-parts;
   - the same calculations with changed values;
   - reworded, reversed or comparison versions;
   - mostly `mcq`, some `fill` and True/False.
4. **Writes answers and explanations** — four options for most MCQs, one correct answer, a reason each wrong option is wrong, a recognition pattern and a past-paper source.
5. **Verifies the answers** — checks each MCQ has exactly one correct option, recomputes calculations by running code, and fixes or removes failures.
6. **Saves** `public/data/<CODE>.json` and updates `public/data/index.json`.

Generated banks are reviewed, then committed and pushed. Cloudflare Pages redeploys automatically.

### 2. App startup

On first launch the app asks for the student's name and stores it with a generated device id in `localStorage` (`cbt.identity.v1`). The name is also registered with the backend if available.

The app then:

1. fetches `public/data/index.json`;
2. fetches each course JSON listed there;
3. validates and normalises every question;
4. restores progress, any in-progress session, the last viewed course and the recent-course list from `localStorage`;
5. pulls any newer progress from the server and merges it;
6. shows the **Courses** screen.

Every course card shows a colour accent and icon derived from its code, a status chip (`NOT STARTED`, `IN PROGRESS`, `REVIEW DUE`, `RETRY MISSED`, `MASTERED`, `ERROR`), how many questions have been seen, how many are mastered, how many are due, and a progress meter. The most recently opened course is pinned to the top.

### 3. Course screen and modes

Opening a course shows its progress card (review-box breakdown) and three modes:

- **Practice** — up to 20 questions (`PRACTICE_COUNT`). Due questions come first, then unseen questions, then upcoming ones if the round is still short. Questions and options are shuffled every attempt.
- **Missed Only** — every question currently in box 0 (last answer wrong, or never recovered). This mode is disabled when there are no missed questions.
- **Mock Exam** — up to 40 random questions (`MOCK_QUESTION_COUNT`) with a 30-minute timer (`MOCK_TIMER_MINUTES`). You can jump between questions, flag/change answers, and submit with confirmation. Time expiry submits automatically. No feedback is shown during the exam. Unanswered questions count as missed in the score; only answered questions update spaced-repetition progress.

### 4. Answering a question

Each question is prepared with shuffled options where applicable.

- **MCQ:** choose an option by tap/click or keys `1`–`4`.
- **Fill-in:** type an answer. Matching ignores case and extra spaces and checks against the `accept` list.

In **Practice** and **Missed Only**, feedback appears immediately after answering:

- the selected answer and the correct answer are marked;
- the explanation for the correct answer is shown, plus the reason the selected wrong option was wrong;
- the `pattern` note is shown under **HOW TO SOLVE**;
- the source line cites the past paper question;
- the review-box tracker shows the current box and when the question returns;
- a **VERIFY THIS** tag appears if the question is marked `check: true`;
- `Enter` moves to the next question.

If the answer is wrong, the question is reinserted into the current round about five questions later (`REQUEUE_GAP`), giving you a second attempt before the round ends.

### 5. Results

When a round ends, the results screen shows:

- correct answers out of total and percentage;
- **Weakest Topics** — up to five topics sorted by accuracy, with per-topic meters;
- **Missed Questions** — each with your answer, the correct answer, why it was wrong, how to solve it and its source;
- a note when a previously missed question was answered correctly later in the same round;
- actions to practise again, start another mock or retry missed questions, return to modes or go back to courses.

Mock results also state how many questions were unanswered or timed out.

### 6. Progress and sync

All progress is keyed by question id:

```json
{ "CHM415-001": { "box": 1, "due": 1767030400000, "updatedAt": 1766944000000 } }
```

It is stored locally under `cbt.progress.v1`, and every answer is appended to an outbox (`cbt.outbox.v1`) as an event with:

- a unique event id;
- question id and course code;
- correctness, mode and review box;
- due timestamp and update timestamp.

When online, the app syncs with these Cloudflare Pages Functions:

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/register` | `POST` | Find or create a student by name (case-insensitive), bind the device, return current progress. |
| `/api/state?deviceId=...` | `GET` | Pull current progress for a known device. |
| `/api/sync` | `POST` | Push a batch of answer events; updates progress and appends to the answer log. |

The D1 schema (`schema.sql`) has four tables:

- `students` — student names;
- `devices` — device ids mapped to students;
- `answers` — append-only answer log, deduplicated by event id, useful for later analysis;
- `progress` — latest box and due time per student and question.

Merge rules are simple: the newer `updatedAt` wins. Local records that the server has not seen are queued as snapshot events. The outbox retries on reconnect, on tab focus, and on page hide using `keepalive`.

Because progress is tied to the name, opening the app on a phone and entering the same name as on the PC merges the two devices' progress. **CHANGE STUDENT** on the courses screen flushes pending events, clears local student state, and lets another person use the device.

`localStorage` keys used:

| Key | Contents |
| --- | --- |
| `cbt.identity.v1` | Device id, student name, server student id |
| `cbt.progress.v1` | Review boxes and due times by question id |
| `cbt.session.v1` | In-progress practice or mock session (so a refresh does not lose it) |
| `cbt.view.v1` | Last opened course and recently accessed courses |
| `cbt.outbox.v1` | Answer events waiting to sync |

If the API is unavailable, the app keeps working locally and retries later.

### 7. Offline and PWA behaviour

The site is an installable PWA (`manifest.json`, icons, standalone display, fixed dark theme). A service worker caches the app shell and question-bank JSON. Requests are network-first with cache fallback, so a new deployment is picked up when online, while an installed copy still loads offline afterwards. `/api/*` requests bypass the service worker cache. The app also persists an active session and a running mock timer deadline, so refreshing or briefly losing the connection does not discard a session; active sessions and mock exams ask for confirmation before navigating away.

---

## Screens at a glance

1. **Name** — first-run name entry.
2. **Courses** — course cards with accent colour, icon, status chip, seen/mastered/due stats, recent badge, progress meter and mode telemetry.
3. **Modes** — per-course progress card with box counts, plus Practice, Missed Only and Mock Exam.
4. **Question** — question, options, immediate feedback (practice/missed), explanation, pattern, source, review-box tracker.
5. **Mock Exam** — timer, question palette, answer navigation, submit confirmation.
6. **Results** — score, weakest topics, missed-question review and follow-up actions.

Mobile first, large tap targets, fixed dark theme. On a keyboard, `1`–`4` select answers, `Enter` advances, and `Esc` cancels the mock submit confirmation.

---

## Question bank format

`public/data/index.json` is the catalog:

```json
[
  {
    "code": "CHM415",
    "title": "Inorganic Chemistry — Test Drill",
    "file": "CHM415.json"
  }
]
```

Each `public/data/<CODE>.json` is an array of questions. An MCQ looks like:

```json
{
  "id": "CHM214-001",
  "topic": "molecular geometry and bonding",
  "type": "mcq",
  "question": "What is meant by the term 'bond strength'?",
  "options": [
    {
      "text": "The energy required to break one mole of a specific covalent bond in the gas phase into neutral fragments",
      "correct": true,
      "why": "Bond strength is quantified by homolytic bond dissociation energy for gas-phase molecules."
    },
    {
      "text": "The distance between the nuclei of two bonded atoms at equilibrium",
      "correct": false,
      "why": "This defines bond length, not bond strength."
    }
  ],
  "accept": [],
  "pattern": "Bond strength = energy required to cleave 1 mole of bonds in the gas phase.",
  "source": "CHM 214 Exam Q1(a)",
  "check": false
}
```

A fill-in question has `"type": "fill"`, an empty `options` array, an `accept` list of acceptable strings, and a top-level `why` explanation:

```json
{
  "id": "CHM214-027",
  "topic": "molecular geometry and bonding",
  "type": "fill",
  "question": "What is the approximate experimental bond angle (in degrees) between the two Sn-Cl bonds in tin(II) chloride, SnCl2?",
  "options": [],
  "accept": ["95", "95 degrees", "95°"],
  "why": "In SnCl2, the bond angle is approximately 95°.",
  "pattern": "SnCl2 bond angle is 95°.",
  "source": "CHM 214 Exam Q1(b)",
  "check": false
}
```

Rules for banks:

- `mcq` has 2 to 4 options and exactly one `correct: true` (True/False uses 2 options).
- `fill` has an `accept` array and a top-level `why`; matching is case- and whitespace-insensitive.
- `id` is unique across all banks (convention: `CODE-NNN`), because progress is keyed by it.
- `topic` groups questions for the weakest-topics report.
- `pattern` explains how to recognise and solve the question.
- `source` references the past-paper question it came from.
- `check: true` shows the **VERIFY THIS** tag in the UI.

---

## Current catalog

At the time of writing, `public/data/index.json` contains eight courses. Counts are a snapshot; the catalog file is authoritative and more courses can be added at any time.

| Code | Title | Questions |
| --- | --- | --- |
| CHM415 | Inorganic Chemistry — Test Drill | 84 |
| CHM421 | Heterocyclic Chemistry — Test Drill | 107 |
| CHM423 | Organometallic Chemistry — Test Drill | 72 |
| PHY202 | Electric Circuit and Electronics — Test Drill | 70 |
| CHM422 | Physical Organic Chemistry — Test Drill | 60 |
| CHM406 | Reaction Kinetics — Test Drill | 50 |
| CHM214 | Structure and Bonding — Test Drill | 45 |
| CHM419 | Organic Synthesis — Test Drill | 94 |

Each bank also includes questions flagged `check: true` where the source materials were ambiguous; those should be spot-checked before relying on them.

---

## Adding or updating a course

1. Put the course's past papers and notes in `materials/<CODE>/` (already ignored by git).
2. Open the repo with OpenCode and run **Prompt 2** from [`PROMPT.md`](PROMPT.md), replacing `CODE`.
3. Review `materials/<CODE>/analysis.md`, especially unreadable pages and flagged answers.
4. Let the agent save `public/data/<CODE>.json` and update `public/data/index.json`.
5. Validate the JSON, spot-check a few answers (especially calculations), commit and push.

To add a course manually, create the JSON file in `public/data/`, add its entry to `index.json`, and deploy. No application code changes are needed. Regenerating an existing bank works the same way: replace or add its JSON and commit.

---

## Running locally

The app is static files. Serve `public/` with any HTTP server, for example:

```powershell
python -m http.server 8080 --directory public
```

Then open `http://localhost:8080`.

Under a plain static server the `/api/*` Functions are not available, so the app runs in local-only mode (progress stays in `localStorage`). To exercise the Functions and D1 locally, use Wrangler:

```powershell
npx wrangler pages dev public
```

Useful checks:

```powershell
node --check public/app.js
node -e "const i=require('./public/data/index.json'); for (const c of i) { const q=require('./public/data/'+c.file); console.log(c.code, q.length); }"
```

---

## Deploying

The project is designed for [Cloudflare Pages](https://pages.cloudflare.com/):

1. Push the repository to GitHub.
2. In Cloudflare Pages, connect the repository.
3. Framework preset: **None**. Build command: empty. Output directory: `public`.
4. Everything under `public/` is deployed statically, and `functions/api/*` becomes Pages Functions automatically.
5. The Functions use the D1 binding `DB` defined in `wrangler.toml`.

The D1 database is created from `schema.sql`. For a fresh database:

```powershell
npx wrangler d1 create cbt-progress
npx wrangler d1 execute cbt-progress --remote --file=schema.sql
```

Update `database_id` in `wrangler.toml` to match the new database. No API keys or secrets are required.

Pushing to `main` redeploys the site. When changing shell assets, bump the `?v=` query strings in `public/index.html` and the `CACHE_NAME` in `public/service-worker.js` so browsers fetch the new versions promptly. Question-bank JSON is fetched network-first and can be updated without touching app code.

---

## Project structure

```
cbt-summer/
  README.md               # this file
  SPEC.md                 # lean spec for the app
  PROMPT.md               # prompts for building the app and generating banks
  schema.sql              # D1 schema
  wrangler.toml           # Cloudflare Pages + D1 config
  functions/
    api/
      register.js         # find/create student, bind device, return progress
      state.js            # pull progress for a device
      sync.js             # ingest answer events, update progress
  public/                 # the deployed site
    index.html
    app.js                # main frontend logic
    style.css
    theme.js
    manifest.json
    service-worker.js
    offline.html
    icon-*.png
    pages/
      practice-page.js    # practice-mode metadata and helpers
      mock-page.js        # mock-mode helpers
    data/
      index.json          # catalog of courses
      <CODE>.json         # one question bank per course
  materials/              # raw papers and notes (ignored by git)
  material/               # additional local material (ignored by git)
```

---

## Privacy and data

- Raw papers and notes are excluded from git by `.gitignore`.
- Only generated question banks and app code are published.
- Progress is stored locally per device; synced progress and the answer log live in the project's D1 database.
- Name-based sync has no authentication. Use it as a personal convenience, not as a secure account system.
- Clearing browser storage or using a different student name starts fresh locally; using the same name pulls merged server progress when online.

---

## Limitations and caveats

- **AI answers can be wrong.** The verification step reduces errors, but ambiguous calculations, terminology or formula transcription can still slip through. Check flagged questions (`VERIFY THIS`) and trust the original past papers when something looks off.
- **Generated questions are interpretations.** Converting a theory question into an MCQ can change its depth or introduce ambiguity. The `pattern` and `why` text is there to make the reasoning visible.
- **Pattern assumptions are not guarantees.** The project bets on past-paper reuse because of how these courses have historically been examined; that is a study strategy, not certainty about the real exam.
- **`check: true` is self-reported.** It means the agent was not confident from the supplied materials, not that the answer is definitely wrong.
- **Mock scores are not exam predictions.** The question mix is random and only mirrors the available bank.
- **Sync is best-effort.** Concurrent edits on two devices resolve by newest `updatedAt`; offline changes sync when the connection returns. An in-progress mock is stored locally and is not synced mid-exam.
- **Browser storage matters.** Private browsing or cleared site data removes local progress; server sync requires the same student name and an online visit.

---

## Related documents

- [`SPEC.md`](SPEC.md) — the lean functional spec for the quiz app and data format.
- [`PROMPT.md`](PROMPT.md) — Prompt 1 (build the app) and Prompt 2 (generate one course bank).
- [`schema.sql`](schema.sql) — D1 tables for students, devices, answers and progress.

---

## Disclaimer

Pattern-Driven CBT Practice is an unofficial, independent student study project. It is not affiliated with, endorsed by or connected to Modibbo Adama University Yola or any examiner. Questions are AI-generated from past papers and study materials and do not predict, leak or represent actual examination content. Use the app as a practice aid, verify uncertain answers against your source materials, and rely on your official course materials and exam instructions above everything here.
