// Small math helpers shared by every module. Pure functions, no THREE.

export function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
    return a + (b - a) * t;
}

// Frame-rate independent smoothing: moves `current` towards `target`.
// `speed` ~ how many "e-foldings" per second (6 = fast, 1 = slow).
export function damp(current, target, speed, dt) {
    return lerp(current, target, 1 - Math.exp(-speed * dt));
}

// Interpolates between two angles (radians) along the shortest path.
export function lerpAngle(a, b, t) {
    let diff = (b - a) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
}

// Distance on the ground plane (ignores y). a and b are {x, z} objects.
export function distanceXZ(a, b) {
    const dx = a.x - b.x;
    const dz = a.z - b.z;
    return Math.sqrt(dx * dx + dz * dz);
}

// Angle a THREE object must have on rotation.y to face direction (dx, dz).
// Models are built facing +z, so this is atan2(dx, dz).
export function headingFromDirection(dx, dz) {
    return Math.atan2(dx, dz);
}
