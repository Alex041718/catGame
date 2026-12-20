# Game Design — Le Chat Chevalier

> Ce document décrit le jeu **tel qu'il est implémenté**. Les valeurs chiffrées viennent de
> `src/config.js` (source de vérité). Les idées non implémentées sont dans la dernière section
> et dans `roadmap.md`.

## 1. Concept

Mochi, un chat de village, s'est aventuré dans la forêt. Armé d'une épée en bois, il doit
repousser les gobelins qui l'ont envahie. Ambiance « cozy » (lumière douce, vent dans l'herbe)
et combat nerveux (hit-stop, recul, tremblements).

## 2. Contrôles

Déplacement relatif à l'écran (haut = vers le haut de l'écran), 8 directions, sans inertie.
Voir le tableau du `README.md`. Les touches sont physiques : ZQSD sur AZERTY = WASD sur QWERTY.

## 3. Le chat

| Stat | Valeur de départ | Évolution |
|---|---|---|
| PV max | 100 | +10 par niveau, +20 par point « santé » |
| Vitesse | 6 u/s | +0,6 par point « vitesse » |
| Dégâts | ceux de l'épée | ×1,1 par niveau de forge, +5 par point « dégâts » |
| Invulnérabilité après un coup | 0,6 s | — |
| Potions | 1 | soignent 30 PV |

## 4. Combat

- **Attaque** : balayage horizontal devant le chat. Portée 2,3 u, arc ±63°, recharge 0,45 s.
  Touche tous les ennemis dans l'arc, une fois par coup.
- **Impact** : hit-stop 0,05 s, flash blanc, recul de l'ennemi, particules, léger tremblement.
- **Armure** (butin rare) : −30 % de dégâts subis, visible sur le dos du chat.

### Épées

| Épée | Dégâts | Débloquée au niveau |
|---|---|---|
| Épée en bois | 20 | 1 |
| Épée en fer | 35 | 3 |
| Épée en or | 50 | 5 |
| Épée de Feu | 75 | 8 |

G passe à l'épée débloquée suivante. La forge (K, 50 or) améliore l'épée en main, chaque épée
a son propre niveau de forge.

## 5. Ennemis

| Type | PV | Vitesse | Dégâts | Comportement | XP | Butin |
|---|---|---|---|---|---|---|
| Gobelin (tunique rouille) | 50 | 3,0 | 10 | Fonce et frappe au corps à corps (1/s) | 15 | 45 % |
| Archer (tunique bleue, capuche) | 35 | 3,2 | 8 | Reste à ~6 u, recule si on approche, lance une pierre toutes les 1,8 s (portée 9) | 20 | 50 % |
| Lourd (gris, casque à cornes) | 120 | 1,8 | 22 | Lent, gros tremblement d'écran à l'impact | 40 | 80 % |

- **Détection** : un ennemi erre au hasard tant que le chat est hors de son rayon d'aggro (9 à 14 u).
- **Difficulté** : à l'apparition, PV +15 % et dégâts +10 % par niveau du joueur au-dessus de 1.
- **Apparition** : 10 au départ, puis 1 toutes les 4 s tant qu'il y en a moins de 14, jamais à moins de 16 u du joueur.
- Les pierres sont arrêtées par les arbres et les montagnes.

## 6. Progression

- XP nécessaire : 50 pour le niveau 2, puis ×1,5 à chaque niveau.
- Chaque niveau : PV max +10, soin complet, +1 point de compétence (touches 1/2/3).

## 7. Butin

Quand un ennemi lâche quelque chose (chance selon le type) :

| Objet | Poids | Effet |
|---|---|---|
| Or | 70 | +10 or |
| Potion | 25 | +1 potion |
| Armure | 5 | équipe l'armure (si déjà portée : +30 or) |

Les objets flottent, tournent et disparaissent après 60 s (clignotent les 5 dernières).

## 8. Idées futures (non implémentées)

Voir `roadmap.md` pour la liste priorisée. Pistes : quêtes, sauvegarde, menu d'options,
compétences actives (dash, charge), boss de zone, PNJ et village, météo, pathfinding des gobelins
autour des obstacles, terrain à plusieurs hauteurs.
