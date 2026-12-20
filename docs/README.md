# Documentation

Start with [`../AGENTS.md`](../AGENTS.md) (rules + workflow), then open only what you need.

## For coding (English, short, precise)

| File | Content |
|---|---|
| [CODE_MAP.md](CODE_MAP.md) | Every file, its role and public API. "Where do I change X?" table |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Boot, states, main loop order, entity lifecycle, world, rendering, combat |
| [CONVENTIONS.md](CONVENTIONS.md) | Coding rules with good/bad examples |
| [RECIPES.md](RECIPES.md) | Step-by-step: new enemy, item, sword, key, sound, HUD element, decoration, autotest step |
| [PITFALLS.md](PITFALLS.md) | Symptom → cause → fix, from real bugs of this project |
| [TESTING.md](TESTING.md) | `npm run check`, `npm run smoke`, URL options, browser console, debugging method |

## Game (français)

| Fichier | Contenu |
|---|---|
| [GAME_DESIGN.md](GAME_DESIGN.md) | Règles du jeu telles qu'implémentées + idées futures |
| [WORLD.md](WORLD.md) | Biomes, génération, tuiles |
| [AUDIO_VISUAL.md](AUDIO_VISUAL.md) | Direction artistique, shaders, sons |
| [TECHNICAL_CHOICES.md](TECHNICAL_CHOICES.md) | Pourquoi ces choix techniques |
| [SETUP.md](SETUP.md) | Installation, lancement, configuration d'un LLM local |

Why two languages? Coding docs are in English because it is denser in tokens and small
models code better with it; player-facing text and design docs stay in French.
