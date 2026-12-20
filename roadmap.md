# Roadmap

Règle : une case n'est cochée que si la fonctionnalité marche **et** qu'une étape de
`src/debug/autotest.js` le prouve (`npm run smoke` passe). Une tâche = une ligne, assez petite
pour être faite en une session par un LLM local. Recette associée entre crochets quand elle existe.

## ✅ Fait (v1.0)

- [x] Boucle de jeu à delta-time, états START / PLAYING / PAUSED / GAME_OVER
- [x] Monde 60×60 généré avec seed : forêt, marécage, neige, rivière, ponts, glace, bordure
- [x] Collisions avec arbres, eau, montagnes (glissement le long des obstacles)
- [x] Chat modélisé et animé (pattes, queue, épée, armure, collier)
- [x] Attaque en arc avec recharge, hit-stop, recul, flash, barres de vie
- [x] 3 ennemis : gobelin, archer (projectiles), lourd ; errance, poursuite ; réapparition
- [x] XP, niveaux, points de compétence (vitesse / santé / dégâts)
- [x] 4 épées débloquées par niveau, forge par épée
- [x] Butin pondéré : or, potions, armure ; disparition après 60 s
- [x] HUD, inventaire (I), pause, game over, écran titre, fondu
- [x] Sons procéduraux, vent, eau animée, herbe et sapins au vent, brouillard par biome
- [x] Rendu instancié (~50 draw calls), pixel-art par sous-résolution, ombres
- [x] Outils : `npm run check`, `npm run smoke`, autotest, `?debug=1`

## 🔜 Prochaines tâches (par ordre de priorité)

### Gameplay
- [ ] Les ennemis contournent les obstacles (pathfinding simple sur la grille : BFS ou A*)
- [ ] Les ennemis s'écartent les uns des autres (séparation) au lieu de se superposer
- [ ] Nouvel ennemi : chaman qui soigne les gobelins proches [RECIPES §1]
- [ ] Nouvel objet : viande (+15 PV au ramassage) [RECIPES §2]
- [ ] Compétence active : dash (Shift, recharge 2 s, invulnérable pendant le dash) [RECIPES §4]
- [ ] Boss de zone dans chaque biome (apparaît au niveau 5)
- [ ] Régénération lente quand aucun ennemi n'est à moins de 8 u

### Quêtes
- [ ] Journal de quêtes (panneau HUD, touche J) [RECIPES §6]
- [ ] Quête de chasse : « Vaincre 10 gobelins » avec récompense en or
- [ ] Marqueur de direction vers l'objectif

### Infrastructure
- [ ] Sauvegarde / chargement dans `localStorage` (niveau, XP, or, potions, épées, forge, seed)
- [ ] Menu d'options : volumes musique / effets, taille des pixels, zoom caméra
- [ ] Tutoriel au premier lancement (3 bulles : bouger, attaquer, ramasser)
- [ ] Copier three.js dans `vendor/` pour jouer hors ligne

### Polish
- [ ] Sons de pas différents selon la case (herbe, bois, glace)
- [ ] Son d'eau proche de la rivière (volume selon la distance)
- [ ] Feuilles / flocons qui tombent selon le biome (ParticleSystem)
- [ ] Animation de mort du chat avant l'écran Game Over
- [ ] Mini-carte (canvas 2D dessiné depuis `world.tiles`)
