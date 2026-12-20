---
name: dev_cycle
description: Pick the next roadmap task, implement it in small verified steps, and only mark it done when npm run check and npm run smoke pass.
---

# Dev Cycle

Use this skill to move the project forward one task at a time.
Read `AGENTS.md` first if it is not already in your context.

## 1. Pick ONE task

- Open `roadmap.md`, take the **first unchecked** line of the "Prochaines tâches" section
  (or the task the user gave you).
- If the task is too big for one session, split it into smaller lines in `roadmap.md` and take the first.
- Write the task in one sentence before starting: "Goal: ...".

## 2. Plan (max 5 bullet points)

- Find the files with `docs/CODE_MAP.md` → "Where do I change...?".
- If a recipe exists (`docs/RECIPES.md`), follow it step by step.
- List the files you will touch. More than 4 files? Split the task.
- Decide how you will PROVE it works (an autotest step, an `--eval` check, a screenshot).

## 3. Code → Check loop

For each file:

1. Read the whole file.
2. Make the smallest change that moves towards the goal.
3. Run `npm run check`.
4. If it fails: read the message (it names the file and the problem), fix, run again.
   Do not continue with a failing check.

## 4. Verify in the real game

1. Add an autotest step in `src/debug/autotest.js` (see RECIPES §8).
2. Run `npm run smoke`.
3. Failure? Read the **first** `[AUTOTEST] FAIL` or `[EXCEPTION]` line, open the file:line,
   check `docs/PITFALLS.md`, fix the cause, run again.
4. Visual change? Run `node tools/smoke-test.mjs --no-autotest --screenshot --eval "<setup>"`
   and look at `smoke-screenshot.png` if you can read images; otherwise describe what the user
   should check.

## 5. Finish

- [ ] `npm run check` → `✓`
- [ ] `npm run smoke` → `✓ SMOKE PASSED`
- [ ] Check the box in `roadmap.md`
- [ ] Update `docs/CODE_MAP.md` (new file / new public method) and `docs/GAME_DESIGN.md` (new rule)
- [ ] Summarize to the user: what changed, which files, how it was verified

**Strict rules**
- Never start a second task while the first one fails a check.
- Never mark a task done without a passing smoke test.
- Never "fix" a test by deleting or weakening its assertion; fix the game.
- If you are stuck after 3 attempts on the same error, stop and explain the error to the user.
