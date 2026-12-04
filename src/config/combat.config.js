export const COMBAT_CONFIG = Object.freeze({
  player: {
    maxHp: 100,
    maxStamina: 100,
    staminaRegen: 22,
    moveSpeed: 6.8,
    blockMoveSpeed: 3.4,
    attackDamage: 24,
    attackRange: 2.3,
    attackArcCos: 0.35, // ~70 grados frontales
    attackDuration: 0.36,
    attackCooldown: 0.45,
    attackStaminaCost: 16,
    blockDamageReduction: 0.85,
    blockStaminaCost: 14,
    dodgeSpeed: 15.5,
    dodgeDuration: 0.24,
    dodgeCooldown: 0.65,
    dodgeStaminaCost: 22
  },
  dummyEnemy: {
    maxHp: 90,
    moveSpeed: 4.2,
    attackDamage: 16,
    attackRange: 2.1,
    aggroRange: 14,
    windupDuration: 0.45,
    attackCooldown: 1.35,
    spawnOffset: { x: 0, z: -12 }
  }
});
