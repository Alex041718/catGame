# Audio & Visual Guide - "The Sensory Experience"

## 1. Visual Direction (Art Style)
### 1.1 Pixel Art Philosophy
- **Resolution**: 1:1 Pixel Mapping. No blurring. Every pixel must have a purpose.
- **Color Theory**: Use of "Atmospheric Perspective" - colors become slightly desaturated and cooler as objects get further from the camera.
- **Shadows**: 
    - *Static Shadows*: For large trees.
    - *Dynamic Shadows*: For the Player and Goblins (using simplified shadow maps).

### 1.2 Shader Specifications
- **Wind Shader (Vertex)**: 
    - Applied to all grass and pine needles.
    - Uses a sine wave for horizontal oscillation and a noise function for vertical "flutter".
- **Water Shader (Fragment)**:
    - Normal map scrolling to simulate current.
    - Transparency based on depth (Darker in the middle of the river).
- **Bloom Effect**: Very subtle. Only for the "Sunlight" hitting the edges of the trees.

## 2. Audio Landscape
### 2.1 Ambient Layers
- **Wind Loop**: A 30-second high-quality loop of soft wind in a pine forest. Volume scales based on the density of trees.
- **River Loop**: A constant "white noise" of flowing water, panned based on the player's proximity to the nearest river segment.

### 2.2 SFX Library (Target Sounds)
- **Footsteps**:
    - *Grass*: Soft "crunch" (organic, high-frequency).
    - *Wood/Stone*: Solid "thud" (low-frequency, resonant).
- **Combat**:
    - *Sword Swing*: A "whoosh" sound that changes pitch based on the speed of the swing.
    - *Impact*: A "thump" or "clink" depending on whether it hits a goblin or a tree.
    - *Goblin Grunt*: Short, high-pitched groans.
- **UI Sounds**: Soft "pop" and "chime" for menu navigation.

### 2.3 Audio Balancing
- **Dynamic Mixing**: Combat sounds will duck (lower volume) the ambient wind slightly to ensure clarity.
- **Spatial Audio**: Sounds will be panned (Left/Right) based on the source's position relative to the isometric camera.
