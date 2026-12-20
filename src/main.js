// Entry point. Reads URL options, creates the Game and starts it.
//
// URL options:
//   ?seed=123     reproducible world
//   ?debug=1      FPS / position / draw calls overlay
//   ?autostart=1  skips the start screen
//   ?autotest=1   runs the scripted self-test (used by `npm run smoke`)
import { CONFIG } from './config.js';
import { Game } from './core/Game.js';
import { randomSeed } from './core/rng.js';

const params = new URLSearchParams(window.location.search);
const seed = params.has('seed') ? Number(params.get('seed')) : (CONFIG.SEED ?? randomSeed());
const debug = params.has('debug');

const game = new Game({ seed, debug });
window.game = game; // handy in the browser console: game.player.gold = 999
game.start();
console.log(`[main] Game started (seed ${seed})`);
if (params.has('autostart')) game.begin();

if (params.has('autotest')) {
    // Loaded on demand: the test code is not part of normal play.
    import('./debug/autotest.js').then(({ runAutotest }) => runAutotest(game));
}
