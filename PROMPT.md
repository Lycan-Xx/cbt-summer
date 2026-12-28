# Prompt 1: build the app (run once)

```
Read SPEC.md and build the app exactly as written. Add nothing extra.
Include a 5-question sample course to test with. Run it locally and
check every "Done when" item. Initialise git, confirm materials/ is
ignored, and commit.
```

# Prompt 2: question bank (new session per course, replace CODE)

```
Build a CBT question bank for course CODE from materials/CODE/.
Follow the data format in SPEC.md.

Context: this course was always examined as theory and is now CBT for
the first time. I expect the examiners to reuse past questions, often
converted to objective form or with values changed. The PAST QUESTION
PAPERS are the standard. They decide the topics, depth, wording style,
weighting and question patterns. Other materials are only for finding
and checking answers. Do not add topics the papers don't cover.

STEP 1: Read every paper and material, including scanned pages (render
pages to images if text extraction fails). Never guess unreadable text,
numbers or formulas: list them for me.

STEP 2: Write materials/CODE/analysis.md listing every past question
(paper, number), its topic, how often it repeats, and the objective
questions it could become. Show me a short summary and wait for my OK.

STEP 3: Generate up to 100 questions in this priority:
  a) direct conversions of every past question and sub-part
  b) the same calculations with changed values
  c) reworded and reversed versions (definition to term, reason,
     comparison, next step, odd one out)
Split long essay questions into several small ones. Repeated past
questions get more variants. Use mostly mcq, some True/False and fill.
Wrong options must be plausible mistakes. No near-duplicates. If 100
good ones aren't possible, stop earlier.

ANSWERS: Use the materials first. If they are missing or vague, use
your own knowledge and set "check": true. Never invent a citation.
"source" is the past paper question it came from.

STEP 4: Verify every answer. Recompute each calculation by running
code. Confirm each mcq has exactly one correct option.

STEP 5: Save public/data/CODE.json, update public/data/index.json,
validate both with a script, then report: total, count per topic,
count marked check, and anything unreadable. Do not push.
```
