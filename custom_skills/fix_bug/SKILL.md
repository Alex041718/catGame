---
name: fix_bug
description: Reproduce, locate and fix a bug in Le Chat Chevalier, then prove the fix with the autotest.
---

# Fix a bug

## 1. Reproduce

- Run `npm run smoke`. Does it already show the error? Keep the **first** error line.
- If not, reproduce it in the page:
  `node tools/smoke-test.mjs --no-autotest --eval "<code that triggers the bug>"`.
  The `game` object is global (`game.player`, `game.enemies`, `game.world`, `game.spawnEnemy(...)`).
- Use a fixed seed (`?seed=42`, the smoke test already does).

## 2. Locate

- An error with `file:line` → open that file, read the **whole function**.
- `X is not defined` / `X is not a function` → missing import or method that does not exist.
  Search the class for the method; never invent one silently.
- `Cannot read properties of null/undefined` → find where the value should have been set.
- Wrong behavior, no error → search `docs/PITFALLS.md` for the symptom, then read
  `docs/ARCHITECTURE.md` §4 (frame order) to see which system runs when.

## 3. Fix the cause

- Change as little code as possible.
- Do not hide the problem with `if (x)` / `try {}` around a value that should never be missing.
- Respect the golden rules of `AGENTS.md` (dt in seconds, imports, filter not splice, Hud for DOM...).

## 4. Prove it

1. Add an autotest step that would have FAILED before the fix (`src/debug/autotest.js`).
2. `npm run check` → `✓`, `npm run smoke` → `✓ SMOKE PASSED`.
3. If the bug was a new kind of mistake, add a line to `docs/PITFALLS.md`
   (symptom → cause → fix).
