# Architecture

This document describes the code **as it is**. If you change the architecture, update it.

## 1. Stack

- **Three.js 0.160** loaded from unpkg through the importmap in `index.html`.
  `import * as THREE from 'three'` works in every file thanks to that importmap.
- **Plain ES modules**, no bundler, no TypeScript, no npm dependency.
- **Web Audio API** for all sounds (synthesized, no audio file).
- Must be served over HTTP (`npm start`): ES modules and textures do not load from `file://`.

## 2. Boot sequence

```
index.html
  └─ src/main.js
       ├─ reads ?seed ?debug ?autostart ?autotest
       ├─ game = new Game({ seed, debug })
       │    ├─ Renderer, AudioManager, Input, Hud, ParticleSystem
       │    ├─ World(seed)                 → tile grid (data only)
       │    ├─ buildWorldMeshes(scene, world) → ~12 InstancedMeshes
       │    ├─ Player at world.spawnPoint
       │    └─ CONFIG.SPAWN.INITIAL_ENEMIES enemies
       ├─ game.start()   → start screen + requestAnimationFrame(loop)
       └─ (autotest)     → dynamic import of src/debug/autotest.js
```

The start screen exists because browsers only allow audio after a user gesture:
`Game.begin()` runs from the click / Enter key and calls `audio.unlock()`.

## 3. Game states

```
 START ──begin()──▶ PLAYING ◀──setPaused(false)── PAUSED
                       │  └──────setPaused(true)────▲
                       └── player.isDead ──▶ GAME_OVER ──restart()=reload──▶ START
```

`game.state` is a string. Only `PLAYING` runs the simulation. Rendering continues in every state.

## 4. Main loop (`Game.loop` → `Game.update(dt)`)

`dt` = seconds since the last frame, **clamped to 0.05 s**.

Order inside `update(dt)` when `state === 'PLAYING'`:

1. `handleGlobalKeys()`: Escape/P pause, I inventory, Enter start
2. hit-stop: after a successful hit, the simulation freezes for 0.05 s (game feel)
3. `handlePlayerActions()`: F potion, G sword, K forge, 1/2/3 skill points (one-shot keys)
4. `player.update(dt, input, world, audio, particles)`: movement + collision + animation
5. attack: `E`/`Space` held + `player.tryAttack()` (cooldown) → `resolvePlayerAttack()`
6. `updateEnemies(dt)`: AI, then removal of finished enemies with `filter`
7. `updateProjectiles(dt)`: flight, hit on player, removal
8. `updateItems(dt)`: bobbing, pickup, despawn
9. `updateSpawner(dt)`: one enemy every `RESPAWN_INTERVAL` seconds while below `MAX_ENEMIES`
10. particles, camera follow, atmosphere (fog per biome), HUD, death check

`loop()` wraps update+render in `try/catch`: an error is logged **once** (and stored in
`game.errors`) and the loop keeps running, so the smoke test can report it.

## 5. Who talks to whom

- `Game` owns everything and is the only module that knows all the others.
- Entities **never import `Game`**. They get what they need as parameters:
  - `player.update(dt, input, world, audio, particles)`
  - `enemy.update(dt, ctx)` with `ctx = { player, world, camera, spawnProjectile, onPlayerHit }`
- Entities **report** with return values, Game **decides**:
  - `enemy.takeHit()` returns `true` if it died → `Game.onEnemyKilled()` gives XP and loot.
  - `player.takeDamage()` returns the damage dealt → `Game.onPlayerHit()` plays sound/shake.
  - `player.collect(item)` returns a message → `Hud.toast()`.
- All DOM access goes through `Hud`.

## 6. Entity lifecycle

Every dynamic entity follows the same contract:

| Step | Enemy | Projectile | Item |
|---|---|---|---|
| create | `new Goblin(scene, x, z, level)` (adds itself to the scene) | `new Projectile(scene, from, to, dmg, speed)` | `new Item(scene, x, z, type)` |
| tick | `update(dt, ctx)` | `update(dt, world)` | `update(dt)` |
| finished flag | `removed` | `dead` | `collected` or `expired` |
| cleanup | `dispose()` | `dispose()` | `dispose()` |

`Game` keeps them in arrays and removes finished ones with `array = array.filter(...)`,
calling `dispose()` on the way out.

## 7. World

- `World` (data): `Uint8Array` of tiles and biomes, `WORLD_TILES × WORLD_TILES` (60×60).
  Tile types: `GRASS, WATER, BRIDGE, TREE, MOUNTAIN, ICE` (`TILE` enum).
  Walkable: `GRASS, BRIDGE, ICE`. Projectiles are stopped by `TREE, MOUNTAIN`.
- Generation (`World.generate`, seeded): biomes (snow north, swamp west, forest elsewhere)
  → mountain border → river with bridges (frozen in the snow) → ponds, trees, rocks → clear spawn.
- `WorldBuilder` (meshes): one `InstancedMesh` per object kind with per-instance color.
  ~12 draw calls for ~4 000 objects.
- Collision: `world.isWalkableCircle(x, z, radius)` checks 5 points. Movers test X and Z
  separately to slide along obstacles.

## 8. Rendering

- `OrthographicCamera` at `focus + (20, 20, 20)` looking at `focus`. Frustum height =
  `CONFIG.CAMERA.VIEW_HEIGHT`, width = height × aspect.
- Pixel-art: the canvas is rendered at `devicePixelRatio / PIXEL_SCALE` and upscaled by CSS
  (`image-rendering: pixelated`). Textures use `NearestFilter`.
- Lights: one `HemisphereLight` + one shadow-casting `DirectionalLight` that follows the camera focus.
- Fog color/distance blend towards `CONFIG.ATMOSPHERE[biome]` of the player's biome.
- Shaders: `water.js` (ShaderMaterial, instanced) and `wind.js` (`onBeforeCompile` patch of
  Lambert materials). Both read the shared `GLOBAL_UNIFORMS.uTime`, set once per frame.
- Screen shake is an offset recomputed every frame (the camera never drifts).

## 9. Combat

- Player swing: cooldown `ATTACK_COOLDOWN`, hits every living enemy inside
  `isInAttackArc(range = ATTACK_RANGE, halfArc = ATTACK_HALF_ARC)` once per swing.
- Damage = `sword.damage × FORGE.DAMAGE_MULT^forgeLevel + bonusDamage`.
- Enemies: knockback + white flash + health bar. Melee goblins hit on their own cooldown;
  archers throw `Projectile`s. Player gets `INVULNERABLE_TIME` seconds of immunity after a hit.
- Armor reduces damage taken by `ARMOR.DAMAGE_REDUCTION`.
- Enemy health/damage scale with the player level **at spawn time** (`CONFIG.SPAWN.*_SCALE_PER_LEVEL`).

## 10. Progression

- XP per kill (`ENEMIES.*.XP`). Level up: `maxHealth += 10`, full heal, `+1 skill point`.
- Skill points (keys 1/2/3): speed, max health, flat damage (`CONFIG.UPGRADES`).
- Swords unlock at levels 1/3/5/8 (`CONFIG.SWORDS[].unlockLevel`), G cycles unlocked swords.
- Forge (K): `FORGE.COST` gold → current sword ×1.1 damage. Stored in `player.forgeLevels`.
- Loot: `LOOT_CHANCE` per enemy type, then a weighted pick in `CONFIG.LOOT.TABLE`.
