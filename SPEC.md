# CBT Practice App: Spec

## Goal
A tiny personal quiz web app for phone and PC.

## Stack
- Plain HTML, CSS and JavaScript. No framework, build step, login or AI calls.
- Hosted on Cloudflare Pages from GitHub, with Pages Functions + D1 (`schema.sql`, `functions/api/`) for student progress sync and analysis.

## Layout
```
cbt/
  SPEC.md
  PROMPT.md
  .gitignore          # contains: materials/
  materials/<CODE>/   # papers and notes, never committed
  public/             # the deployed site
    index.html
    app.js
    style.css
    data/
      index.json      # list of courses
      <CODE>.json     # one question bank per course
```

## Data
`index.json`
```json
[{"code": "CHM301", "title": "Course title", "file": "CHM301.json"}]
```
`<CODE>.json` is an array of:
```json
{
  "id": "CHM301-001",
  "topic": "string",
  "type": "mcq",
  "question": "string",
  "options": [{"text": "string", "correct": true, "why": "string"}],
  "accept": [],
  "pattern": "how to spot and solve this kind of question",
  "source": "paper and question number",
  "check": false
}
```
- `mcq`: 2 to 4 options, exactly one correct (True/False uses 2).
- `fill`: `options` is empty, `accept` lists accepted answers, plus a top-level `why`.
- `check: true`: the answer is not confirmed by the materials.

To add a course: put its JSON in `data/`, add a line to `index.json`, commit and push.

## Screens
1. **Courses:** each with question count, mastered count and due count.
2. **Modes:** Practice, Missed only, Mock.
3. **Question:** answer, see right or wrong, why, and the pattern, then Next.
4. **Result:** score, weakest topics, missed questions.

## Rules
- Shuffle questions and options.
- **Practice:** 20 questions, due ones first, then new ones.
- A missed question returns about 5 questions later.
- Boxes: correct moves up one (due in 1, 2, then 4 days); wrong resets to box 0, due now. Box 3 counts as mastered.
- **Mock:** 40 random questions, 30-minute timer (both editable constants), feedback only at the end.
- Show a "verify this" tag when `check` is true.
- `fill` answers ignore case and extra spaces.
- On first launch ask for the student's name; bind it to a generated device id in `localStorage` (`cbt.identity.v1`).
- Save progress in `localStorage` keyed by question id, queue each answer in an outbox, and sync to D1 (`/api/register`, `/api/sync`, `/api/state`) when online. Same name on phone and PC merges progress; the server keeps an append-only `answers` log for later analysis.
- "SWITCH" on the courses screen clears local state (after flushing the outbox) so another student can use the same device.

## UI
Mobile first, large tap targets, dark mode from system setting. Keys 1 to 4 and Enter work on PC.

## Done when
- A new course appears with no code changes.
- Practice, Missed and Mock work on a phone.
- Progress survives a refresh.

## Deploy
Cloudflare Pages, connect the GitHub repo. Framework preset: None. Build command: empty. Output directory: `public`.
