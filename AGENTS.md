# AGENTS.md — read this first

Instructions for AI coding assistants (local LLMs, Claude, Codex, Aider, Continue...).
Humans: see `README.md`.

## The project in 5 lines

- **Le Chat Chevalier**: isometric action game in the browser. A cat with a sword fights goblins.
- **Stack**: plain JavaScript ES modules + Three.js 0.160 (from a CDN via the importmap in `index.html`).
- **No build step, no npm dependency.** Node is only used for the dev server and the tests.
- **Entry point**: `index.html` → `src/main.js` → `src/core/Game.js` (owns everything).
- **All tuning values** are in `src/config.js`.

## Commands

| Command | What it does | When |
|---|---|---|
| `npm start` | Dev server on http://localhost:8000 | To play |
| `npm run check` | Static checks: syntax, imports/exports, HTML ids, `new X` without import | **After EVERY edit** |
| `npm run smoke` | Runs the real game in headless Chrome + the autotest (~30 s) | Before saying "done" |
| `npm test` | check + smoke | Before a commit |

Both must print `✓`. If a command fails, fix it before doing anything else.
Never claim a feature works without `npm run smoke` passing.

## How to work (small-model workflow)

1. **Find the right file** with `docs/CODE_MAP.md`. Do not read the whole repo.
2. **Read the whole file** you will change (all files are < 400 lines).
3. **Make one small change at a time.** Prefer editing a function over rewriting a file.
4. Run `npm run check`. Fix. Repeat.
5. Run `npm run smoke`. If it fails, read the `[AUTOTEST]` / `[EXCEPTION]` lines: they give the file and line.
6. If you added a feature, add a step to `src/debug/autotest.js` that proves it works.
7. Update `docs/CODE_MAP.md` if you added/removed/renamed a file or a public method.

For step-by-step guides (new enemy, new item, new sword, new sound, new HUD element...)
read `docs/RECIPES.md`.

## Golden rules (each one fixes a bug this project really had)

1. **Every file that uses `THREE.` starts with** `import * as THREE from 'three';`
   There is no global `THREE` in ES modules.
2. **Import every class you use.** `new Projectile(...)` needs `import { Projectile } from './Projectile.js';`
3. **Never call a method that does not exist.** Before calling `obj.foo()`, open the class and check `foo` is defined.
4. **Time is in seconds.** `update(dt)` receives `dt` in seconds. Speeds are units/second: `pos.x += speed * dt`.
   Never move things by a fixed amount per frame.
5. **Every DOM id used in JS exists in `index.html`.** All DOM access goes through `src/ui/Hud.js`.
6. **Do not mutate `CONFIG` at runtime.** Store game state on objects (`player.forgeLevels`), not in `CONFIG`.
7. **Never `splice` an array inside `forEach`.** Use `array = array.filter(...)` (see `Game.updateEnemies`).
8. **Remove what you add.** An object added with `scene.add()` must be removed with `scene.remove()` in its `dispose()`.
9. **One-shot keys use `input.wasPressed(code)`**, held keys use `input.isDown(code)`.
   Key codes are physical (`KeyW` = Z on AZERTY). Never use `e.key`.
10. **World is flat.** Ground is the XZ plane, y is up. Never rotate the ground: the camera makes the isometric view.
11. **Load textures only through `src/engine/Assets.js`** (`loadTexture`). Never `new THREE.TextureLoader()` in an entity.
12. **Many identical objects → `InstancedMesh`** (see `src/world/WorldBuilder.js`). Never one Mesh per tree.
13. **No new npm dependency, no bundler, no TypeScript.** Keep it runnable by opening a static server.
14. **Do not invent features in the docs.** Docs describe what the code does today. Ideas go to `roadmap.md`.

## Coordinates cheat-sheet

```
world units: the map is centered on (0, 0), spans [-60, +60] on x and z
tile coords: integers 0..59.  world.tileToWorld(tx, tz) / world.worldToTile(x, z)
y = 0 is the ground top. Entities stand at y = 0.
Models face +z.  rotation.y = Math.atan2(dx, dz) makes them face (dx, dz).
Screen "up" = world (-1, 0, -1) (camera sits at +x +y +z).
```

## Architecture in one picture

```
main.js ─▶ Game ─┬─ Renderer (scene, camera, lights)      engine/
                 ├─ AudioManager, ParticleSystem           engine/
                 ├─ Input                                  core/
                 ├─ Hud (all DOM)                          ui/
                 ├─ World (grid data) + buildWorldMeshes   world/
                 ├─ Player                                 entities/
                 ├─ enemies[]     Goblin ◀─ ArcherGoblin, HeavyGoblin
                 ├─ projectiles[] Projectile
                 └─ items[]       Item
```

Dependencies go **downwards only**: entities never import `Game`. They receive what they
need as arguments (`update(dt, ctx)`). Details: `docs/ARCHITECTURE.md`.

## Docs index

| File | Read it when |
|---|---|
| `docs/CODE_MAP.md` | You need to find where something is |
| `docs/ARCHITECTURE.md` | You change the game loop, states or how systems talk |
| `docs/CONVENTIONS.md` | You write new code (style, naming, patterns with examples) |
| `docs/RECIPES.md` | You add content (enemy, item, sword, sound, biome, HUD, key) |
| `docs/PITFALLS.md` | Something breaks and you do not know why |
| `docs/TESTING.md` | You need to test or debug in the browser |
| `docs/GAME_DESIGN.md` | You change gameplay rules or balance |
| `roadmap.md` | You look for the next task |

## Definition of done

- [ ] `npm run check` prints `✓ check passed`
- [ ] `npm run smoke` prints `✓ SMOKE PASSED`
- [ ] A new feature has an autotest step
- [ ] `docs/CODE_MAP.md` and `roadmap.md` are up to date
- [ ] No `console.log` left except the existing `[main]` / `[AUTOTEST]` ones
