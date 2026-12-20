# Testing and debugging

## 1. Static check — `npm run check` (1 second)

`tools/check.mjs` verifies, without a browser:

- syntax of every `.js` / `.mjs` file
- every relative import points to an existing file and every imported name is exported
- files using `THREE.` import three
- every `new SomeClass(` is imported or declared
- every `getElementById('x')` / `$('x')` id exists in `index.html`
- no dead file in `src/` (every module is reachable from `main.js`)

Run it after **every** edit. It catches most of the bugs a model makes when editing a file
it cannot see entirely.

## 2. Smoke test — `npm run smoke` (~30 seconds)

`tools/smoke-test.mjs` starts a local server, opens `index.html?autotest=1&seed=42&debug=1`
in **headless Chrome**, and prints every console message, exception and failed request.
`src/debug/autotest.js` then plays the game with simulated keys and checks ~17 behaviors.

Output to look for:

```
[AUTOTEST] ok   - player moves
[AUTOTEST] FAIL: sword did not change      ← first failing step
[EXCEPTION] TypeError: ... (http://.../src/entities/Player.js:123)   ← file + line
✓ SMOKE PASSED / ✗ SMOKE FAILED
```

Requirements: Node ≥ 22, Google Chrome / Chromium / Brave installed (or `CHROME_PATH=...`),
internet access (three.js comes from unpkg).

### Options

```bash
node tools/smoke-test.mjs --screenshot          # saves smoke-screenshot.png at the end
node tools/smoke-test.mjs --no-autotest --screenshot      # plain game (autostart) for 6 s
node tools/smoke-test.mjs --no-autotest --screenshot \
  --eval "game.spawnEnemy('heavy', game.player.position.x + 3, game.player.position.z)"
```

`--eval` runs any JavaScript in the page after 3 s (the `game` object is global) and prints
the result, then takes the screenshot 2 s later. Use it to look at a specific situation:

```bash
# teleport to the swamp
--eval "const t = game.world.tileToWorld(10, 40); game.player.position.set(t.x, 0, t.z); game.renderer.follow(game.player.position, 0, true)"
# read state
--eval "JSON.stringify({ hp: game.player.health, enemies: game.enemies.length, tiles: game.world.stats() })"
```

If you are a model that can read images, open `smoke-screenshot.png` to check visuals.

## 3. In the browser

`npm start`, then:

| URL | Use |
|---|---|
| `http://localhost:8000/` | normal game |
| `/?debug=1` | overlay: FPS, state, seed, position, tile, biome, counts, draw calls |
| `/?seed=42` | same world every time (reproduce a bug) |
| `/?autostart=1` | skip the start screen |
| `/?autotest=1&seed=42` | watch the autotest play |

The console exposes `game`:

```js
game.player.gold = 999
game.player.gainXp(500)
game.spawnEnemy('archer', game.player.position.x + 4, game.player.position.z)
game.world.stats()
game.enemies.length
```

## 4. Manual checklist (before a release)

- [ ] Start screen → click JOUER → sound starts (wind)
- [ ] ZQSD / arrows move in the screen direction; cat cannot cross trees, water, mountains
- [ ] E / Space swings the sword; goblins flash, get knocked back, die, drop loot
- [ ] Archers keep their distance and throw stones
- [ ] F potion, G sword (after level 3), K forge, 1/2/3 skill points, I inventory
- [ ] Escape pauses (time stops) and resumes
- [ ] Swamp is foggier; snow has a frozen river; bridges cross the river
- [ ] Death → GAME OVER → RECOMMENCER reloads
- [ ] `?debug=1` shows ≥ 50 FPS and < 100 draw calls

## 5. Debugging method (for models)

1. Reproduce with a fixed seed: `?seed=42`.
2. Read the **first** error only; later errors are often consequences.
3. The error gives `file:line`. Open that file and read the whole function.
4. Check `docs/PITFALLS.md` for the symptom.
5. Fix the cause, not the symptom (no `if (x) ` guards around a value that should never be null).
6. `npm run check && npm run smoke`.
