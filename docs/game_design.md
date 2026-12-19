# Game Design Document - "Cat & Sword: Forest Chronicles"

## 1. Vision Globale
### 1.1 Concept
Un jeu d'aventure isométrique en pixel-art où le joueur incarne un chat guerrier. Le jeu mise sur le contraste entre une atmosphère visuelle "cozy" (forêt paisible, lumière douce) et une mécanique de combat dynamique et exigeante.

### 1.2 Public Cible
- Fans de jeux "Cozy" (Stardew Valley, Animal Crossing).
- Amateurs de jeux d'action-RPG pixel-art.
- Joueurs recherchant une expérience relaxante mais avec des défis de combat.

### 1.3 Unique Selling Points (USP)
- **Échelle Unique** : Jouer un petit chat dans un monde de grands sapins change la perception de l'espace.
- **Esthétique "Beau Temps"** : Un focus sur la qualité de la lumière et le mouvement de la nature (vent, herbe).
- **Combinaison Isométrique/Pixel** : Un rendu propre qui respecte la grille pixel tout en utilisant la puissance des shaders 3D.

## 2. Mécaniques de Gameplay
### 2.1 Contrôles et Mouvement
- **ZQSD / WASD** : Déplacement fluide en 8 directions.
- **Accélération** : Le chat a une inertie légère pour donner une sensation de "poids".
- **Animations** : Transitions fluides entre *Idle* (miaou léger, mouvement des oreilles), *Walk* (balancement de la queue), et *Attack*.

### 2.2 Système de Combat
#### 2.2.1 Combat au Corps à Corps
- **Attaque de Fente** : Le chat effectue un mouvement de fente avec son épée.
- **Hitbox** : Une zone de collision elliptique devant le joueur calculée sur la base de la position de la pointe de l'épée.
- **Cooldown** : 0.5s entre deux attaques pour éviter le spam.
- **Impact** : Effet de "hit-stop" (micro-pause de 0.05s) lors d'un impact réussi pour renforcer la sensation de poids.

#### 2.2.2 Système d'Épées (Progression)
Les épées sont des objets équippables avec les stats suivantes :
| Épée | Dégâts | Vitesse | Portée | Effet Visuel |
| :--- | :--- | :--- | :--- | :--- |
| **Fer** | 25 | 0.8s | 2.5u | Gris mat, reflets ternes |
| **Bronze** | 15 | 0.6s | 2.0u | Brun cuivré, éclat moyen |
| **Cristal** | 10 | 0.4s | 1.8u | Bleu clair, scintillement |

#### 2.2.3 Santé et Récupération
- **Points de Vie (HP)** : Maximum de 100 pour le joueur, 30-50 pour les gobelins.
- **Récupération** : Régénération passive de 1 HP/sec quand aucun ennemi n'est dans un rayon de 8 unités.

### 2.3 Intelligence Artificielle (IA) des Gobelins
Les gobelins utilisent une machine à états finis (FSM) :
1. **STATE_IDLE** : Le gobelin erre au hasard dans un rayon de 5 unités.
2. **STATE_ALERT** : Si le joueur est détecté à < 15 unités, il s'arrête et "observe" (animation de tête qui pivote).
3. **STATE_ATTACK_Ranged** : Si le joueur est à < 10 unités et hors portée de corps à corps, le gobelin lance un caillou.
4. **STATE_ATTACK_Melee** : Si le joueur est à < 4 unités, le gobelin charge et attaque.
5. **STATE_RETREAT** : Si la santé est < 20%, il fuit vers le point de spawn initial.

**Mécanique des Projectiles (Cailloux)** :
- Trajectoire : Parabolique simple ($y = x \cdot \tan(\theta) - \frac{g \cdot x^2}{2 \cdot v^2 \cdot \cos^2(\theta)}$).
- Vitesse initiale ($v$) : Ajustée pour atteindre la distance maximale de 8 unités.

## 3. Monde et Environnement
### 3.1 Génération Procédurale
- **Algorithme de Forêt** : Utilisation de bruit de Perlin pour déterminer la densité des arbres. Les arbres sont placés sur une grille irrégulière pour éviter l'aspect "aligné".
- **Rivières** : Générées comme des courbes de niveau de bruit fluide traversant la carte.
- **Ponts** : Placés automatiquement là où une rivière coupe un chemin principal, avec des variations de design (bois, pierre).

### 3.2 Système de Vent et Météo
- **Herbe dynamique** : Chaque brin d'herbe possède un "offset" de rotation basé sur une fonction sinus temporelle : $Rotation = \sin(Time \cdot Frequency + Offset)$.
- **Feuillage** : Les branches des sapins oscillent avec une fréquence plus basse pour simuler la résistance de l'air.

## 4. Narration et Progression
### 4.1 Contexte
Le joueur incarne "Mochi", un chat de village qui s'est aventuré trop loin dans la Forêt des Murmures. Pour rentrer, il doit repousser les gobelins qui ont colonisé les ponts de rivière.

### 4.2 Boucle de Gameplay
1. **Exploration** : Parcourir la forêt pour trouver des ressources (baies, bois).
2. **Combat** : Affronter des vagues de gobelins pour gagner en expérience.
3. **Forge** : Utiliser les ressources pour améliorer les épées à des postes de forge fixes.
4. **Quêtes** : Accomplir des objectifs pour débloquer de nouvelles zones de la forêt.
