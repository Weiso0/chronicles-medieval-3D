import * as THREE from 'three';
import { SQUAD_CONFIG, SQUAD_ORDERS } from '../config/squad.config.js';
import { WORLD_CONFIG } from '../config/world.config.js';
import { getTerrainHeight } from '../world/terrain.js';
import { resolveMeleeHit } from '../combat/melee.js';

export function createAllySquad(scene, assets) {
  const allyMat = assets.getSharedMaterial('ally-armor', { color: 0x059669, roughness: 0.5, metalness: 0.25 });
  const skinMat = assets.getSharedMaterial('unit-skin', { color: 0xe2b89b, roughness: 0.7 });
  const steelMat = assets.getSharedMaterial('weapon-steel', { color: 0xd1d5db, roughness: 0.25, metalness: 0.8 });

  const state = {
    gold: SQUAD_CONFIG.startingGold,
    order: SQUAD_ORDERS.FOLLOW,
    holdAnchor: new THREE.Vector3(),
    troops: []
  };

  function buildTroopMesh() {
    const root = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.96, 0.38), allyMat);
    torso.position.y = 0.96;
    torso.castShadow = true;
    root.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), skinMat);
    head.position.y = 1.66;
    head.castShadow = true;
    root.add(head);

    const swordPivot = new THREE.Group();
    swordPivot.position.set(0.45, 1.25, 0);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.0, 0.14), steelMat);
    blade.position.set(0, 0.36, 0.26);
    blade.rotation.x = Math.PI * 0.28;
    blade.castShadow = true;
    swordPivot.add(blade);
    root.add(swordPivot);

    return { root, swordPivot };
  }

  function recruit(player) {
    if (state.troops.length >= SQUAD_CONFIG.maxTroops) return false;
    if (state.gold < SQUAD_CONFIG.recruitCost) return false;

    state.gold -= SQUAD_CONFIG.recruitCost;
    const slotIndex = state.troops.length;
    const offset = SQUAD_CONFIG.formationOffsets[slotIndex] || { x: 0, z: 2.5 };

    const { root, swordPivot } = buildTroopMesh();
    const spawnX = player.position.x + offset.x;
    const spawnZ = player.position.z + offset.z;
    root.position.set(spawnX, getTerrainHeight(spawnX, spawnZ), spawnZ);
    scene.add(root);

    state.troops.push({
      mesh: root,
      swordPivot,
      position: root.position,
      yaw: player.yaw,
      hp: SQUAD_CONFIG.troopStats.maxHp,
      maxHp: SQUAD_CONFIG.troopStats.maxHp,
      isBlocking: false,
      isDodging: false,
      stamina: 100,
      cooldownTimer: 0,
      swingTimer: 0,
      slotOffset: offset
    });
    return true;
  }

  function setOrder(newOrder, playerPosition) {
    state.order = newOrder;
    if (newOrder === SQUAD_ORDERS.HOLD && playerPosition) {
      state.holdAnchor.copy(playerPosition);
    }
  }

  function rewardKill() {
    state.gold += SQUAD_CONFIG.killRewardGold;
  }

  function update(dt, player, enemy, castle) {
    const stats = SQUAD_CONFIG.troopStats;
    const halfLimit = WORLD_CONFIG.terrainSize * 0.47;

    for (let i = state.troops.length - 1; i >= 0; i--) {
      const troop = state.troops[i];
      if (troop.hp <= 0) {
        scene.remove(troop.mesh);
        state.troops.splice(i, 1);
        continue;
      }

      troop.cooldownTimer = Math.max(0, troop.cooldownTimer - dt);
      if (troop.swingTimer > 0) {
        troop.swingTimer -= dt;
        troop.swordPivot.rotation.x = Math.sin((1 - troop.swingTimer / 0.3) * Math.PI) * 1.5;
      } else {
        troop.swordPivot.rotation.x = 0;
      }

      const enemyAlive = enemy && enemy.hp > 0;
      const distToEnemy = enemyAlive
        ? Math.hypot(enemy.position.x - troop.position.x, enemy.position.z - troop.position.z)
        : Infinity;

      // Decidir objetivo según orden táctica
      let targetX = troop.position.x;
      let targetZ = troop.position.z;
      let engagingEnemy = false;

      if (state.order === SQUAD_ORDERS.CHARGE && enemyAlive) {
        targetX = enemy.position.x;
        targetZ = enemy.position.z;
        engagingEnemy = true;
      } else if (state.order === SQUAD_ORDERS.HOLD) {
        if (enemyAlive && distToEnemy <= 7.5) {
          targetX = enemy.position.x;
          targetZ = enemy.position.z;
          engagingEnemy = true;
        } else {
          targetX = state.holdAnchor.x + troop.slotOffset.x;
          targetZ = state.holdAnchor.z + troop.slotOffset.z;
        }
      } else {
        // FOLLOW: ataca si el enemigo está cerca o mantiene formación junto al jugador
        if (enemyAlive && distToEnemy <= 9.0) {
          targetX = enemy.position.x;
          targetZ = enemy.position.z;
          engagingEnemy = true;
        } else {
          const sin = Math.sin(player.yaw);
          const cos = Math.cos(player.yaw);
          targetX = player.position.x + troop.slotOffset.x * cos - troop.slotOffset.z * sin;
          targetZ = player.position.z - troop.slotOffset.x * sin - troop.slotOffset.z * cos;
        }
      }

      // Separación suave entre aliados para no apilarse
      for (let j = 0; j < state.troops.length; j++) {
        if (i === j) continue;
        const other = state.troops[j];
        const sdx = troop.position.x - other.position.x;
        const sdz = troop.position.z - other.position.z;
        const sdist = Math.hypot(sdx, sdz);
        if (sdist > 0.001 && sdist < 1.15) {
          troop.position.x += (sdx / sdist) * 2.5 * dt;
          troop.position.z += (sdz / sdist) * 2.5 * dt;
        }
      }

      const dx = targetX - troop.position.x;
      const dz = targetZ - troop.position.z;
      const dist = Math.hypot(dx, dz);
      const stopDist = engagingEnemy ? stats.attackRange * 0.85 : 0.45;

      if (dist > stopDist) {
        troop.yaw = Math.atan2(dx, dz);
        troop.mesh.rotation.y = troop.yaw;
        troop.position.x += (dx / dist) * stats.moveSpeed * dt;
        troop.position.z += (dz / dist) * stats.moveSpeed * dt;
      } else if (engagingEnemy && enemyAlive) {
        troop.yaw = Math.atan2(enemy.position.x - troop.position.x, enemy.position.z - troop.position.z);
        troop.mesh.rotation.y = troop.yaw;
        if (troop.cooldownTimer <= 0) {
          troop.cooldownTimer = stats.attackCooldown;
          troop.swingTimer = 0.3;
          resolveMeleeHit({ attacker: troop, defender: enemy, damage: stats.attackDamage });
        }
      }

      troop.position.x = THREE.MathUtils.clamp(troop.position.x, -halfLimit, halfLimit);
      troop.position.z = THREE.MathUtils.clamp(troop.position.z, -halfLimit, halfLimit);
      castle.resolveCollision(troop.position, 0.48);
      troop.position.y = getTerrainHeight(troop.position.x, troop.position.z);
    }
  }

  return {
    state,
    recruit,
    setOrder,
    rewardKill,
    update
  };
}
