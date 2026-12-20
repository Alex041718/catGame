# Le Chat Chevalier

Jeu d'action isométrique dans le navigateur : un chat armé d'une épée explore une forêt
générée procéduralement et repousse des gobelins. Three.js, rendu pixel-art, sons 100 % synthétisés.

## Lancer le jeu

Prérequis : **Node.js ≥ 22** et une connexion internet (three.js est chargé depuis un CDN).

```bash
npm start
# puis ouvrir http://localhost:8000
```

Aucune installation (`npm install` inutile : zéro dépendance). Sans Node, n'importe quel serveur
statique fonctionne : `python3 -m http.server 8000`. Ouvrir `index.html` directement (`file://`) **ne marche pas**.

## Contrôles

| Touche | Action |
|---|---|
| ZQSD (AZERTY) / WASD (QWERTY) / flèches | Se déplacer (relatif à l'écran) |
| E / Espace | Attaquer |
| F | Boire une potion (+30 PV) |
| G | Épée suivante (débloquées aux niveaux 3, 5, 8) |
| K | Forger l'épée actuelle (50 or, +10 % dégâts) |
| 1 / 2 / 3 | Dépenser un point de compétence : vitesse / santé / dégâts |
| I | Inventaire |
| Échap / P | Pause |

## Contenu

- **Monde** 60×60 cases : forêt de sapins, marécage brumeux à l'ouest, montagnes enneigées au nord,
  rivière avec ponts (gelée dans la neige), bordure de montagnes.
- **Ennemis** : gobelin (corps à corps), archer (garde ses distances, lance des pierres), gobelin lourd (lent, frappe fort).
  Ils réapparaissent en continu et deviennent plus forts avec votre niveau.
- **Progression** : XP, niveaux, points de compétence, 4 épées, forge, armure (−30 % dégâts), potions, or.
- **Juice** : hit-stop, recul, flash, tremblement d'écran, particules, vent dans l'herbe et les sapins, eau animée.

## Développement

```bash
npm run check   # vérifications statiques (1 s)
npm run smoke   # lance le vrai jeu dans Chrome headless + autotest (~30 s)
npm test        # les deux
```

Options d'URL : `?debug=1` (FPS, position, draw calls), `?seed=42` (monde reproductible),
`?autostart=1`, `?autotest=1`.

## Documentation

- [`AGENTS.md`](AGENTS.md) — **point d'entrée pour les assistants IA** (règles, workflow, commandes)
- [`docs/`](docs/README.md) — architecture, carte du code, conventions, recettes, pièges, tests, game design
- [`roadmap.md`](roadmap.md) — fait / à faire

## Structure

```
index.html, style.css     UI (HUD, menus)
src/main.js               point d'entrée
src/config.js             tous les réglages
src/core/                 Game (boucle), Input, combat, loot, maths, RNG
src/engine/               Renderer, AudioManager, ParticleSystem, Assets
src/world/                World (données), WorldBuilder (meshes)
src/entities/             Player, Goblin (+ Archer, Heavy), Projectile, Item
src/shaders/              eau, vent
src/ui/Hud.js             tout le DOM
src/debug/autotest.js     auto-test en jeu
tools/                    serveur, check, smoke test (Node, sans dépendance)
```
