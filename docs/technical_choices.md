# Technical Choices & Rationale

## 1. Choice of Three.js over Game Engines (Unity/Unreal)
- **Rationale**: Accessibility and Web Delivery. By using Three.js, we eliminate the need for a plugin or a heavy executable, allowing users to play directly in the browser.
- **Trade-off**: We sacrifice high-level physics and lighting systems, but for a 2D-style pixel art game, the overhead of Unity is unnecessary. We implement only what is needed.

## 2. Orthographic Projection vs Perspective
- **Rationale**: To achieve the "Isometric" look. Perspective causes objects in the distance to shrink, which breaks the pixel-art aesthetic and makes it harder for players to judge distances in a 2D-style layout.
- **Technical Detail**: We use a 45-degree rotation on the X and Y axes to create the classic isometric view.

## 3. Pixel-Perfect Rendering Pipeline
- **Rationale**: Prevents "pixel shimmering" (sub-pixel movement) and maintains the retro look.
- **Implementation**: We render the scene to a low-resolution `WebGLRenderTarget` (e.g., 480x270) and then upscale it to fill the screen using `Nearest过滤` (Nearest Neighbor filtering).

## 4. Procedural Texture Generation (Python + Pillow)
- **Rationale**: Allows for rapid iteration on the "Art Direction". Instead of drawing 100 different pine tree textures, we generate variations of a single base texture using noise and color shifts in Python.
- **Workflow**: Artist creates "Base Textures" -> Python Script applies "Variations" -> Game loads "Randomized Assets".

## 5. Web Audio API for Procedural Sounds
- **Rationale**: Dynamic feedback. By using the Web Audio API, we can change the pitch and volume of footstep sounds in real-time based on the surface type (Grass vs. Wood) and the speed of the player.
- **Advantage**: Reduces the total memory footprint by using fewer high-quality audio files and synthesizing variations.

## 6. Performance Optimization
- **Instanced Rendering**: Used for grass and pine trees to render thousands of blades/branches in a single draw call.
- **Object Pooling**: Goblins and projectiles are reused from a pool rather than being destroyed and recreated, preventing "Garbage Collection" stutters.
