// Uniforms shared by every custom shader.
// Renderer.render() updates uTime once per frame: no scene traversal needed.
// Shaders must reference THESE objects (not copies) to receive updates.
export const GLOBAL_UNIFORMS = {
    uTime: { value: 0 },
};
