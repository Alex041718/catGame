# Le monde

> Code : `src/world/World.js` (données + génération) et `src/world/WorldBuilder.js` (rendu).
> Réglages : `CONFIG.WORLD_GEN`, `CONFIG.ATMOSPHERE`, `CONFIG.COLORS`.

## Grille

- 60 × 60 cases de 2 unités : le monde va de −60 à +60 sur x et z, centré sur l'origine.
- Génération déterministe : même `seed` → même carte (`?seed=42`).
- Le chat apparaît au centre, dans une clairière de rayon 4 cases toujours dégagée.

## Types de case (`TILE`)

| Case | Marchable | Arrête les pierres | Rendu |
|---|---|---|---|
| GRASS | oui | non | sol coloré selon le biome + brins d'herbe |
| WATER | non | non | shader d'eau animée |
| BRIDGE | oui | non | planches de bois au-dessus de l'eau |
| TREE | non | oui | sapin, sapin enneigé ou arbre de marais |
| MOUNTAIN | non | oui | rocher conique à sommet enneigé |
| ICE | oui | non | rivière gelée (biome neige) |

## Biomes

| Biome | Où | Particularités | Ambiance |
|---|---|---|---|
| Forêt | centre / est | sapins (14 % des cases), beaucoup d'herbe | brouillard léger vert clair |
| Marécage | ouest (22 % de la largeur) | arbres ronds sombres, mares (6 %) | brouillard dense, vert-gris |
| Neige | nord (25 % de la hauteur) | sapins givrés, rochers (4 %), rivière gelée, peu d'herbe | brouillard blanc |

Les frontières sont ondulées (sinus). Le brouillard et la couleur du ciel se fondent
progressivement vers ceux du biome où se trouve le chat.

## Étapes de génération (`World.generate`)

1. Biome de chaque case.
2. Bordure de montagnes : 1 anneau plein + 1 anneau à 50 %.
3. Rivière nord → sud, largeur 2, tracé sinueux vers 72 % de la largeur. Un pont toutes les
   9 lignes (hors neige, où elle est gelée et donc traversable). Les deux bouts d'un pont sont dégagés.
4. Mares, rochers et arbres sur l'herbe restante.
5. Clairière de départ.

## Rendu

Une `InstancedMesh` par type d'objet (sol, eau, eau de marais, ponts, troncs, deux étages de
feuillage, arbres de marais, montagnes, neige des sommets, herbe), avec une couleur légèrement
variée par instance. Environ 12 draw calls pour ~4 000 objets. Le feuillage et l'herbe ondulent
grâce au shader de vent.
