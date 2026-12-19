# Biomes Guide: The Pine Forest

## 1. Core Biome: The Whispering Pines
The primary environment where the majority of the game takes place. It is designed to feel vast yet intimate.

### 1.1 Visual Identity
- **Color Palette**: Deep Forest Green (#1B3022), Pine Needle Gold (#D4A373), Misty Grey (#A9A9A9).
- **Lighting**: "Golden Hour" - Long shadows and warm highlights hitting the side of the trees.
- **Atmosphere**: A light "God Ray" effect in dense forest areas.

### 1.2 Flora & Vegetation
| Type | Behavior | Distribution |
| :--- | :--- | :--- |
| **Great Pines** | Swaying branches, static trunks | High density in forest interior |
| **Tall Grass** | Dynamic wind animation, reacts to player | Covers 60% of the ground |
| **Mossy Rocks** | Static, provides visual break | Scattered near rivers |
| **Wild Berries** | Interactable (Future) | Hidden in dense clusters |

### 1.3 Fauna & Enemies
- **Goblin Scouts**: Common enemies. Move in pairs. Attack with stones from a distance.
- **Goblin Warriors**: Rare, more aggressive. Move towards the player and use melee attacks.
- **Forest Birds**: Ambient NPCs. Fly across the screen, providing life to the environment.

### 1.4 Hydro-Systems (Rivers & Lakes)
- **River Flow**: Procedural rivers with "Flow Maps" to determine water direction.
- **Water Surface**: Shader-based ripple effect.
- **Bridges**: 
    - *Stone Arch*: Found in rocky areas.
    - *Wooden Plank*: Found in dense forest.
    - *Function*: Bridges are the primary "Highways" for the player.

## 2. Environmental Hazards
- **Deep Water**: Slows the player movement speed by 50%.
- **Dense Thickets** : Reduces visibility and slows movement.

## 3. Biome Transitions
The transition between "Open Meadow" and "Dense Forest" is managed by a **Density Gradient**. As the player moves into the forest, the grass becomes taller and the trees more frequent.
