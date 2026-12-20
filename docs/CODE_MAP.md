# Code map

One line per file, plus the public API you are most likely to call.
Keep this file up to date when you add, remove or rename something.

## Root

| File | Role |
|---|---|
| `index.html` | DOM of the HUD and menus + importmap for three.js. **Every id is used by `src/ui/Hud.js`.** |
| `style.css` | All styles (no inline style in the HTML). |
| `package.json` | npm scripts only (`start`, `check`, `smoke`, `test`). No dependencies. |
| `textures/*.png` | 16×16 pixel textures (`wood.png`, `stone.png`, `grass.png`). |
| `generate_textures.py` | Optional: regenerates the PNGs (needs `pip install pillow numpy`). |

## src/

| File | Role | Public API |
|---|---|---|
| `main.js` | Entry point: reads URL options, creates `Game` | `?seed=` `?debug=1` `?autostart=1` `?autotest=1`, `window.game` |
| `config.js` | **All tuning values** (plain data) | `CONFIG` |

### src/core/ — game logic, no rendering details

| File | Role | Public API |
|---|---|---|
| `Game.js` | Owns every system, main loop, states, combat resolution, spawning, loot | `Game`, `ENEMY_CLASSES`, `game.spawnEnemy(type?, x?, z?)`, `game.begin()`, `game.setPaused(bool)`, `game.state` |
| `Input.js` | Keyboard state | `isDown(...codes)`, `wasPressed(...codes)`, `getMoveVector()`, `press(code)`/`release(code)` (simulation) |
| `combat.js` | Pure geometry | `isInAttackArc(attackerPos, facing, targetPos, range, halfArc)` |
| `loot.js` | Pure loot rules | `pickWeighted(table, random)`, `rollLoot(enemyStats, random)` |
| `math.js` | Pure helpers | `clamp`, `lerp`, `damp`, `lerpAngle`, `distanceXZ`, `headingFromDirection` |
| `rng.js` | Seeded random | `createRng(seed)`, `randomSeed()`, `randRange(rng,a,b)`, `randInt(rng,a,b)` |

### src/engine/ — rendering, sound, effects

| File | Role | Public API |
|---|---|---|
| `Renderer.js` | Scene, orthographic camera, lights, fog, shake | `scene`, `camera`, `follow(pos, dt, snap)`, `shake(amount)`, `setAtmosphere(biome, dt)`, `render(t)` |
| `AudioManager.js` | Procedural sounds (Web Audio) | `unlock()`, `pause()`, `resume()`, `playSwing/Hit/Hurt/EnemyDeath/Shoot/Step/Potion/Pickup/LevelUp/Error()` |
| `ParticleSystem.js` | Cube particles | `burst(x, y, z, color, count, {speed, life, gravity})`, `dust(x, z)`, `update(dt)` |
| `Assets.js` | Cached, pixelated textures | `loadTexture(path)`, `getNoiseTexture()` |

### src/world/

| File | Role | Public API |
|---|---|---|
| `World.js` | The map as data (tiles + biomes), generation, collision queries. **No THREE.** | `TILE`, `BIOME`, `BIOME_NAMES`, `World`: `getTile`, `tileToWorld`, `worldToTile`, `tileAtWorld`, `isWalkable`, `isWalkableCircle`, `isProjectilePassable`, `biomeNameAt`, `randomWalkablePosition(accept)`, `spawnPoint`, `stats()` |
| `WorldBuilder.js` | Builds InstancedMeshes from `World` data | `buildWorldMeshes(scene, world)` → array of meshes |

### src/entities/

| File | Role | Public API |
|---|---|---|
| `Player.js` | The cat: model, movement, stats, inventory, progression | `update(dt, input, world, audio, particles)`, `tryAttack()`, `takeDamage(n)`, `usePotion()`, `gainXp(n)`, `spendSkillPoint(type)`, `cycleSword()`, `forgeSword()`, `collect(item)`, getters `position`, `facing`, `attackDamage`, `sword`, `isDead` |
| `Goblin.js` | Base enemy (melee). Hooks for subclasses | `update(dt, ctx)`, `takeHit(dmg, fromPos)` → killed?, `die()`, `dispose()`, hooks `decorate(model)`, `combat(dt, ctx, dist)`, helpers `moveTowards`, `faceTowards`, `tryMove` |
| `ArcherGoblin.js` | Ranged enemy: keeps distance, throws stones | overrides `decorate`, `combat` |
| `HeavyGoblin.js` | Slow, tough melee enemy | overrides `decorate` |
| `Projectile.js` | Stone in flight | `update(dt, world)`, `dead`, `damage`, `dispose()` |
| `Item.js` | Loot on the ground (`gold`, `potion`, `armor`) | `update(dt)`, `expired`, `collected`, `dispose()`, `ITEM_LOOKS` (internal) |

### src/shaders/

| File | Role | Public API |
|---|---|---|
| `uniforms.js` | Shared `uTime` uniform (set by `Renderer.render`) | `GLOBAL_UNIFORMS` |
| `water.js` | Animated water ShaderMaterial (works instanced) | `createWaterMaterial(color)` |
| `wind.js` | Patches a standard material so vertices sway | `applyWind(material, strength)` |

### src/ui/ and src/debug/

| File | Role | Public API |
|---|---|---|
| `ui/Hud.js` | **Only** place that touches the DOM | `update(player)`, `showStart`, `showPause`, `showGameOver`, `toggleInventory`, `toast(msg, s)`, `fade(opacity, s)`, `setDebug(text)`, `el.*` |
| `debug/autotest.js` | Scripted self-test, loaded only with `?autotest=1` | `runAutotest(game)` |

## tools/ (Node, not loaded by the game)

| File | Role |
|---|---|
| `serve.mjs` | Static server (`npm start`) |
| `check.mjs` | Static checks (`npm run check`) |
| `smoke-test.mjs` | Headless Chrome run + autotest (`npm run smoke`), options `--screenshot`, `--no-autotest`, `--eval "<js>"` |

## Where do I change...?

| I want to change... | Go to |
|---|---|
| A number (speed, damage, XP, spawn rate, colors) | `src/config.js` |
| What a key does | `Game.handlePlayerActions()` / `Game.handleGlobalKeys()` in `src/core/Game.js` |
| How the cat moves / looks | `src/entities/Player.js` (`update`, `_buildModel`) |
| Enemy AI | `combat()` in `Goblin.js` or the subclass |
| What enemies drop | `CONFIG.LOOT` + `src/core/loot.js` |
| Map shape | `World.generate()` in `src/world/World.js` |
| How the map looks | `src/world/WorldBuilder.js` |
| Text on screen | `index.html` + `src/ui/Hud.js` |
| Camera, light, fog | `src/engine/Renderer.js` + `CONFIG.CAMERA` / `CONFIG.ATMOSPHERE` |
