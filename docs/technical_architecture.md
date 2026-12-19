# Technical Architecture - "Cat & Sword"

## 1. Tech Stack & Core Engine
- **Renderer**: Three.js (WebGL 2.0).
- **Camera**: `OrthographicCamera` with a projection matrix adjusted for a 1:1 pixel aspect ratio.
- **Language**: JavaScript / TypeScript.
- **Texture Pipeline**: Procedural Generation via Python (Pillow) + GPU-based shaders.

## 2. Scene Graph & Entity Management
### 2.1 Entity Component System (ECS) Lite
Chaque entité (Joueur, Gobelin, Arbre, Pont) est un objet possédant :
- **Transform Component** : Position, Rotation, Scale.
- **Mesh Component** : Référence au matériel et à la géométrie (BufferGeometry).
- **Behavior Component** : Logique spécifique (IA, Mouvement).
- **Health Component** : Gestion des PV et des états de mort.

### 2.2 Animation System
- **State Machine** : Gestion des états (Idle -> Walk -> Attack).
- **Blending** : Interpolation linéaire entre les rotations des membres pour assurer la fluidité du pixel-art en 3D.
- **Hit-Stop** : Suspension temporaire de l'animation du joueur et de l'ennemi lors d'un impact (0.05s) pour renforcer l'impact physique.

## 3. Procédural World Generation
### 3.1 Terrain & Biome
- **Noise Map** : Utilisation d'un bruit de Perlin 2D pour générer une carte de densité.
- **Tree Placement** : Placement basé sur la densité du bruit, avec un système de "Poisson Disk Sampling" pour éviter les superpositions d'arbres.
- **River System** : Algorithme de "Flow Field" pour simuler le cours des rivières à travers les zones de faible élévation.

### 3.2 Bridge & Pathfinding
- **Bridge Spawning** : Détection des intersections entre les chemins de navigation et les rivières.
- **Navigation Mesh** : Génération d'une grille de navigation dynamique pour permettre aux gobelins de contourner les obstacles.

## 4. Graphics & Shaders
### 4.1 Pixel Art Pipeline
- **Render Target** : Utilisation d'un `WebGLRenderTarget` pour forcer une résolution fixe (ex: 320x180) avant le redimensionnement par le canvas, garantissant un rendu "pixel perfect".
- **Shadow Mapping** : Ombres portées simplifiées pour les entités principales, utilisant une map d'ombre avec un flou léger.

### 4.2 Custom Shaders (GLSL)
- **Wind Shader** : Modifie les vertex de l'herbe et des branches des sapins :
  `newPosition = position + normal * sin(time * frequency + position.x * scale) * amplitude;`
- **Water Shader** : Animation de texture simple sur le plan d'eau avec une variation de couleur pour simuler la profondeur.

## 5. Audio Engine
- **Web Audio API** : Utilisation de `AudioBufferSourceNode` pour les sons déclenchés (coups d'épée, pas).
- **Procedural Ambience** : Superposition de trois couches sonores :
  1. Vent de basse fréquence (loop constant).
  2. Bruit d'eau (volume lié à la proximité des rivières).
  3. Cris de gobelins (spawnés aléatoirement).
