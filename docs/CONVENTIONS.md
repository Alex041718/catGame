# Coding conventions

Short rules with ✅ good / ❌ bad examples. Follow the style of the surrounding code.

## Files and modules

- One class per file, file name = class name (`Player.js` → `export class Player`).
  Pure helper modules are lowercase (`math.js`, `loot.js`).
- Named exports only (`export class X`), no `export default`.
- Imports use relative paths **with the `.js` extension**.

```js
// ✅
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Goblin } from './Goblin.js';

// ❌ missing extension, default import, global THREE
import Goblin from './Goblin';
const geo = new THREE.BoxGeometry(); // without importing THREE
```

## Language

- Code, comments, identifiers: **English**.
- Text shown to the player (HUD, toasts, menus): **French**.

## Numbers live in CONFIG

```js
// ✅
this.speed = CONFIG.PLAYER.SPEED;
// ❌ magic number in an entity
this.speed = 6;
```

Exception: purely visual constants of a model (mesh sizes, offsets) stay next to the model code.

## Time and movement

```js
// ✅ units per second × seconds
this.position.x += this.speed * dt;
this.cooldown = Math.max(0, this.cooldown - dt);

// ❌ per frame: speed depends on the monitor (60 Hz vs 144 Hz)
this.position.x += 0.1;
this.cooldown--;
```

Smoothing: use `damp(current, target, speed, dt)` from `core/math.js`, not `lerp(a, b, 0.1)`.

## Updating lists of entities

```js
// ✅
for (const enemy of this.enemies) enemy.update(dt, ctx);
this.enemies = this.enemies.filter((e) => {
    if (!e.removed) return true;
    e.dispose();
    return false;
});

// ❌ splice inside forEach skips the next element
this.enemies.forEach((e, i) => { if (e.removed) this.enemies.splice(i, 1); });
```

## Return values instead of hidden side effects

Entities report, `Game` reacts.

```js
// ✅ in Game
const killed = enemy.takeHit(player.attackDamage, player.position);
if (killed) this.onEnemyKilled(enemy);

// ❌ in Goblin: entity reaching into the game
die() { window.game.player.xp += 10; }
```

## Three.js

- Share geometries and materials between identical objects: declare them **at module level**
  (see `GEO` in `Goblin.js`). Do not dispose shared ones.
- Per-instance materials (needed for a hit flash) are created in the constructor and
  disposed in `dispose()`.
- Build models facing **+z**, with **y = 0 at the feet**. Use `geometry.translate(0, h/2, 0)`
  so the object stands on the ground.
- Many identical static objects → `InstancedMesh` (see `WorldBuilder.js`).
- Textures → `loadTexture('textures/x.png')` from `engine/Assets.js`.

## DOM

- Only `src/ui/Hud.js` touches the DOM. Other modules call Hud methods.
- New element: add it to `index.html` with an `id`, style it in `style.css`, register it in `Hud.el`.
- No inline `style=""` and no `onclick=""` in HTML.

## Errors and logs

- Unknown type / impossible case → `throw new Error('[ClassName] explanation')`.
- Recoverable problem → `console.warn('[ClassName] ...')`.
- No debugging `console.log` left in committed code.

## Comments

- Every file starts with a short header saying what it does.
- Comment **why**, not what. Document units (`// seconds`, `// units/second`).
- Public methods with non-obvious return values get a one-line comment
  (`// Returns true if this hit killed the goblin.`).
