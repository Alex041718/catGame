# Choix techniques

## Three.js sans moteur ni build

Jouable dans un navigateur, aucun outil à installer. Le prix : pas de physique ni d'éditeur,
on code seulement ce qui sert. Three.js est chargé via une importmap depuis unpkg ; pas de
bundler, donc pas de configuration qui casse, et un code qu'un petit LLM peut lire en entier.

## Caméra orthographique

La perspective rapetisse les objets lointains et casse la lecture des distances en vue
isométrique. Une caméra orthographique placée en (+20, +20, +20) donne la vue isométrique
**sans incliner le monde** : le sol reste dans le plan XZ, la logique de jeu reste en 2D (x, z).

## Pixel-art par sous-résolution

Plutôt qu'un `WebGLRenderTarget` intermédiaire, le canvas est rendu avec un `pixelRatio`
réduit (`devicePixelRatio / PIXEL_SCALE`) et agrandi par le CSS `image-rendering: pixelated`.
Même résultat visuel, zéro passe supplémentaire, une seule ligne à régler.

## Monde en grille de données séparée du rendu

`World` ne connaît pas Three.js : c'est un `Uint8Array` de cases. Les collisions, l'apparition
des ennemis et la génération se testent sans GPU. `WorldBuilder` traduit ces données en meshes.

## Instancing

~4 000 objets statiques rendus avec ~12 `InstancedMesh` (une par type). La première version
créait un mesh et chargeait une texture par arbre (~7 000 meshes) : injouable.

## Shaders « patchés » plutôt qu'écrits de zéro

Le vent modifie les matériaux Lambert de three.js via `onBeforeCompile` : on garde lumières,
ombres et brouillard gratuitement. Seule l'eau a un `ShaderMaterial` complet (sans éclairage).

## Sons synthétisés

Web Audio API : aucun fichier à charger, variations faciles. Le contexte audio n'est créé
qu'après un geste de l'utilisateur (règle des navigateurs).

## Pas de framework de test, mais deux outils maison sans dépendance

- `tools/check.mjs` : vérifications statiques ciblées sur les erreurs typiques des LLM
  (imports, exports, `THREE` global, ids HTML).
- `tools/smoke-test.mjs` : pilote Chrome headless via le protocole DevTools (WebSocket natif de
  Node 22) et lance `src/debug/autotest.js` dans le vrai jeu.

Un modèle qui ne voit pas l'écran obtient ainsi un retour précis (fichier, ligne, étape).

## Seed déterministe

`createRng(seed)` (mulberry32) pour la génération du monde : un bug sur une carte se reproduit
avec `?seed=N`. Le gameplay (apparitions, butin) utilise `Math.random`.
