export const SQUAD_ORDERS = Object.freeze({
  FOLLOW: 'FOLLOW',
  HOLD: 'HOLD',
  CHARGE: 'CHARGE'
});

export const SQUAD_CONFIG = Object.freeze({
  startingGold: 120,
  recruitCost: 30,
  killRewardGold: 25,
  maxTroops: 6,
  troopStats: {
    maxHp: 75,
    moveSpeed: 5.8,
    attackDamage: 15,
    attackRange: 2.0,
    attackCooldown: 1.05,
    aggroRange: 16
  },
  formationOffsets: [
    { x: -1.8, z: 1.6 },
    { x: 1.8, z: 1.6 },
    { x: -3.2, z: 2.8 },
    { x: 3.2, z: 2.8 },
    { x: -1.5, z: 3.8 },
    { x: 1.5, z: 3.8 }
  ]
});
