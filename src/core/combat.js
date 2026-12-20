// Combat geometry helpers. Pure functions, no THREE.

// Is `target` inside the attacker's sword swing?
//   attackerPos, targetPos : {x, z}
//   facing   : attacker rotation.y in radians (models face +z, so the
//              forward vector is (sin(facing), cos(facing)))
//   range    : max distance (world units)
//   halfArc  : max angle (radians) between forward and the target direction
export function isInAttackArc(attackerPos, facing, targetPos, range, halfArc) {
    const dx = targetPos.x - attackerPos.x;
    const dz = targetPos.z - attackerPos.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist > range) return false;
    if (dist < 0.5) return true; // overlapping: always a hit

    // Compare the angle with a dot product instead of atan2: no wrap-around issues.
    const forwardX = Math.sin(facing);
    const forwardZ = Math.cos(facing);
    const cosAngle = (dx * forwardX + dz * forwardZ) / dist;
    return cosAngle >= Math.cos(halfArc);
}
