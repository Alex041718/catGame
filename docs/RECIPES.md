# Recipes

Step-by-step guides for the most common changes. Follow every step, in order.
After the last step always run `npm run check` then `npm run smoke`.

---

## 1. Add a new enemy type

Example: a **shaman** goblin that heals nearby goblins.

**Step 1 — stats** in `src/config.js`, inside `ENEMIES`. Copy an existing block; every key is required:

```js
shaman: {
    NAME: 'Gobelin chaman', HEALTH: 40, SPEED: 2.6, DAMAGE: 6,
    AGGRO_RADIUS: 12, ATTACK_RANGE: 1.4, ATTACK_COOLDOWN: 1.2,
    XP: 25, COLOR: 0x9ccc65, TUNIC: 0x7b1fa2, SCALE: 1.0, SHAKE: 0.2,
    LOOT_CHANCE: 0.6,
    HEAL_AMOUNT: 10, HEAL_RADIUS: 5, HEAL_COOLDOWN: 3,   // custom keys are fine
},
```

**Step 2 — spawn weight** in `CONFIG.SPAWN.WEIGHTS`: `shaman: 0.1`.

**Step 3 — class** `src/entities/ShamanGoblin.js`:

```js
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Goblin } from './Goblin.js';

const STAFF_GEO = new THREE.CylinderGeometry(0.04, 0.04, 1.4, 5).translate(0, 0.7, 0);
const STAFF_MAT = new THREE.MeshLambertMaterial({ color: 0x6d4c41 });

export class ShamanGoblin extends Goblin {
    constructor(scene, x, z, playerLevel = 1) {
        super(scene, x, z, playerLevel, CONFIG.ENEMIES.shaman);
        this.type = 'shaman';
        this.healCooldown = 0;
    }

    // Called by the Goblin constructor: do NOT rely on fields set after super().
    decorate(model) {
        const staff = new THREE.Mesh(STAFF_GEO, STAFF_MAT);
        staff.position.set(0.35, 0, 0.1);
        model.add(staff);
        this.weapon.visible = false;
    }

    combat(dt, ctx, dist) {
        super.combat(dt, ctx, dist); // keep the default melee behavior
        // custom behavior here, using ctx (see Goblin.js header)
    }
}
```

**Step 4 — register it** in `src/core/Game.js`:

```js
import { ShamanGoblin } from '../entities/ShamanGoblin.js';
export const ENEMY_CLASSES = { goblin: Goblin, archer: ArcherGoblin, heavy: HeavyGoblin, shaman: ShamanGoblin };
```

**Step 5 — test**: in `src/debug/autotest.js` add a step that spawns it with
`game.spawnEnemy('shaman', x, z)` and checks its behavior.

**Step 6 — docs**: add the file to `docs/CODE_MAP.md`, the enemy to `docs/GAME_DESIGN.md`.

> If the enemy needs something new from the game (e.g. the list of other enemies),
> add it to `this.enemyContext` in `Game` constructor — never import `Game` in an entity.

---

## 2. Add a new item type

Example: a **steak** that heals 15 HP on pickup.

1. `src/entities/Item.js` → add a look to `ITEM_LOOKS`:
   ```js
   steak: {
       geometry: new THREE.BoxGeometry(0.3, 0.12, 0.22),
       material: new THREE.MeshLambertMaterial({ color: 0xa0522d, emissive: 0x220000 }),
   },
   ```
2. `src/config.js` → add `{ type: 'steak', weight: 15 }` to `CONFIG.LOOT.TABLE`.
3. `src/entities/Player.js` → in `collect(item)`, add a `case 'steak':` that changes the
   player and **returns a French message** for the HUD:
   ```js
   case 'steak':
       this.health = Math.min(this.maxHealth, this.health + 15);
       return '+15 PV';
   ```
4. Autotest: copy the step `items are picked up` with `'steak'`.

---

## 3. Add a sword

Only `src/config.js`, add an entry at the end of `CONFIG.SWORDS`:

```js
{ id: 'ice', name: 'Épée de Glace', damage: 95, color: 0x80deea, length: 1.6, width: 0.17, unlockLevel: 11 },
```

`id` must be unique. Swords must stay sorted by `unlockLevel`.
Special visuals per sword: `Player._refreshSword()` (see the `fire` emissive example).

---

## 4. Add a key / action

1. Choose a physical key code (`KeyX`, `Digit4`, `ShiftLeft`...). List: https://developer.mozilla.org/docs/Web/API/UI_Events/Keyboard_event_code_values
2. One-shot action → `Game.handlePlayerActions()`:
   ```js
   if (input.wasPressed('KeyR')) {
       if (player.doSomething()) this.hud.toast('Fait !');
       else this.audio.playError();
   }
   ```
   Held action → use `input.isDown('KeyR')` and a cooldown in seconds.
3. Put the logic in the entity (`Player.doSomething()` returning `true/false`), not in Game.
4. Add the key to the help bar `#controls` in `index.html` and to `README.md`.
5. Autotest: `await tap(game, 'KeyR');` then assert the effect.

---

## 5. Add a sound

In `src/engine/AudioManager.js`, compose `_tone` and `_noise`:

```js
playCoin() { this._tone({ type: 'square', from: 988, to: 1319, duration: 0.1, volume: 0.1 }); }
```

- `_tone({ type, from, to, duration, volume, delay })` — oscillator with pitch glide.
- `_noise({ duration, frequency, volume, filter })` — filtered noise burst.
- Methods must be safe before `unlock()`: `_tone`/`_noise` already return early if `!this.ctx`.

Then call it from `Game` (e.g. in `updateItems`).

---

## 6. Add a HUD element

1. `index.html`: `<div id="kills-display">Ennemis : 0</div>` inside `#hud`.
2. `style.css`: style it if needed.
3. `src/ui/Hud.js`: register it in the constructor `this.el = { ..., kills: $('kills-display') }`
   and update it in `update(player)` with `setText(e.kills, \`Ennemis : ${player.kills}\`)`.
4. `npm run check` verifies the id exists.

---

## 7. Add a decoration to the world (rocks, flowers, bushes...)

1. If it blocks movement, add a tile type to `TILE` in `src/world/World.js` and decide if it
   belongs in `WALKABLE` / `BLOCKS_PROJECTILES`. Place it in `World.generate()` (use `rng()`,
   never `Math.random()`, so seeds stay reproducible).
2. In `src/world/WorldBuilder.js`: create a geometry translated so y=0 is the ground, an
   `InstanceBatch`, call `batch.add(x, 0, z, rot, scale, color)` in the tile loop, and add the
   batch to the final `for (const batch of [...])` list.
3. Purely decorative and walkable (like grass blades)? Skip step 1: only scatter instances.

---

## 8. Add an autotest step

In `src/debug/autotest.js`, before the `death -> game over` step:

```js
await step('my feature', async () => {
    // arrange: put the game in a known state
    player.gold = 0;
    // act: simulated input, then wait for frames
    await tap(game, 'KeyR');
    // assert: a clear message tells what is wrong
    assert(player.gold === 10, `gold = ${player.gold}`);
});
```

Helpers: `tap(game, code)`, `hold(game, code, ms)`, `waitFrames(game, n)`,
`waitUntil(() => cond, timeoutMs, label)`, `assert(cond, message)`.
Never use a fixed `sleep()` to wait for the game: headless Chrome may run at 5 FPS.

---

## 9. Change balance

Everything is in `src/config.js`. Typical knobs:

| Feeling | Knob |
|---|---|
| Game too hard | lower `ENEMIES.*.DAMAGE`, raise `PLAYER.INVULNERABLE_TIME`, lower `SPAWN.MAX_ENEMIES` |
| Combat too slow | lower `ENEMIES.*.HEALTH` or `PLAYER.ATTACK_COOLDOWN` |
| Levels too slow | lower `LEVELING.BASE_XP` / `XP_GROWTH` |
| Not enough loot | raise `ENEMIES.*.LOOT_CHANCE` |
| Camera too far | lower `CAMERA.VIEW_HEIGHT` |
| Pixels too big | lower `PIXEL_SCALE` |
