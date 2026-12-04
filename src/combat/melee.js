export function isTargetInFrontArc(attackerPos, attackerYaw, targetPos, range, minCos) {
  const dx = targetPos.x - attackerPos.x;
  const dz = targetPos.z - attackerPos.z;
  const dist = Math.hypot(dx, dz);
  if (dist === 0 || dist > range) return false;

  const forwardX = Math.sin(attackerYaw);
  const forwardZ = Math.cos(attackerYaw);
  const dot = (dx / dist) * forwardX + (dz / dist) * forwardZ;
  return dot >= minCos;
}

export function resolveMeleeHit({ attacker, defender, damage, blockReduction = 0.85, blockStaminaCost = 14 }) {
  if (!defender || defender.hp <= 0) {
    return { hit: false, blocked: false, dodged: false, damageDealt: 0 };
  }

  // Esquiva otorga invulnerabilidad breve
  if (defender.isDodging) {
    return { hit: false, blocked: false, dodged: true, damageDealt: 0 };
  }

  // Bloqueo frontal si el defensor tiene estamina
  if (defender.isBlocking && defender.stamina >= blockStaminaCost) {
    const facingAttacker = isTargetInFrontArc(
      defender.position,
      defender.yaw,
      attacker.position,
      10,
      0.15
    );
    if (facingAttacker) {
      defender.stamina = Math.max(0, defender.stamina - blockStaminaCost);
      const reducedDamage = Math.max(1, Math.round(damage * (1 - blockReduction)));
      defender.hp = Math.max(0, defender.hp - reducedDamage);
      return { hit: true, blocked: true, dodged: false, damageDealt: reducedDamage };
    }
  }

  defender.hp = Math.max(0, defender.hp - damage);
  return { hit: true, blocked: false, dodged: false, damageDealt: damage };
}
