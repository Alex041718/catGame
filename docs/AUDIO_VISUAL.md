# Direction audio-visuelle

## Visuel

- **Vue** : caméra orthographique isométrique (décalage 20, 20, 20), 18 unités visibles en hauteur,
  qui suit le chat en douceur.
- **Pixel-art** : rendu à 1/3 de la résolution (`CONFIG.PIXEL_SCALE`) puis agrandi sans lissage
  (`image-rendering: pixelated`). Textures 16×16 en filtrage `Nearest`.
- **Low-poly** : modèles en boîtes et cônes, `flatShading` sur la végétation et la roche.
- **Lumière** : ciel hémisphérique + soleil chaud qui projette des ombres (carte 2048², suit le joueur).
- **Brouillard** par biome, fondu progressif.
- **Palette** : `CONFIG.COLORS`. Les tuniques des gobelins (rouille, bleu, gris) se détachent du vert de l'herbe.

### Shaders

| Fichier | Effet |
|---|---|
| `src/shaders/water.js` | Interférences de sinus en coordonnées monde (les cases se raccordent), lumière quantifiée en 6 niveaux pour rester « pixel ». |
| `src/shaders/wind.js` | Patch `onBeforeCompile` des matériaux Lambert : les sommets ondulent proportionnellement à leur hauteur, déphasés selon la position de l'instance. Lumières, ombres et brouillard restent ceux de three.js. |

### Feedback de combat

Hit-stop 0,05 s · flash blanc · recul · barre de vie au-dessus des ennemis touchés ·
particules (blanches à l'impact, couleur de l'ennemi à la mort, dorées au niveau supérieur,
vertes pour la potion, poussière en marchant) · tremblement d'écran (plus fort pour le gobelin lourd) ·
clignotement du chat pendant l'invulnérabilité.

## Audio

Tout est synthétisé par la Web Audio API (`src/engine/AudioManager.js`), aucun fichier.
Le son démarre au clic sur « JOUER » (exigence des navigateurs).

| Son | Synthèse |
|---|---|
| Vent (boucle) | bruit blanc → passe-bas 400 Hz modulé par un LFO 0,15 Hz |
| Coup d'épée | bruit passe-haut court |
| Impact | carré 220 → 80 Hz |
| Mort d'ennemi | triangle 300 → 60 Hz |
| Dégât reçu | dent de scie 160 → 70 Hz |
| Pierre lancée | triangle 600 → 300 Hz |
| Pas | bruit passe-bande très court |
| Ramassage | deux bips montants |
| Niveau / forge | arpège do-mi-sol-do |
| Potion | sinus montant |
| Action impossible | bip grave |

Volumes : `CONFIG.AUDIO`.
