import * as THREE from 'three';
import { COMBAT_CONFIG } from '../config/combat.config.js';
import { WORLD_CONFIG } from '../config/world.config.js';
import { getTerrainHeight } from '../world/terrain.js';
import { isTargetInFrontArc, resolveMeleeHit } from '../combat/melee.js';

export function createDummyEnemy(scene, assets) {
  const cfg = COMBAT_CONFIG.dummyEnemy;
  const root = new THREE.Group();

  const armorMat = assets.getSharedMaterial('enemy-armor', { color: 0xb91c1c, roughness: 0.5, metalness: 0.3 });
  const skinMat = assets.getSharedMaterial('unit-skin', { color: 0xe2b89b, roughness: 0.7 });
  const steelMat = assets.getSharedMaterial('weapon-steel', { color: 0xd1d5db, roughness: 0.25, metalness: 0.8 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.08, 0.44), armorMat);
  torso.position.y = 1.05;
  torso.castShadow = true;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.44), skinMat);
  head.position.y = 1.84;
  head.castShadow = true;
  root.add(head);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.54, 1.38, 0);
  const axe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.28), steelMat);
  axe.position.set(0, 0.4, 0.28);
  axe.rotation.x = Math.PI * 0.25;
  axe.castShadow = true;
  weaponPivot.add(axe);
  root.add(weaponPivot);

  const sx = WORLD_CONFIG.playerSpawn.x + cfg.spawnOffset.x;
  const sz = WORLD_CONFIG.playerSpawn.z + cfg.spawnOffset.z;
  root.position.set(sx, getTerrainHeight(sx, sz), sz);
  scene.add(root);

  const state = {
    mesh: root,
    position: root.position,
    yaw: 0,
    hp: cfg.maxHp,
    maxHp: cfg.maxHp,
    isBlocking: false,
    isDodging: false,
    stamina: 100,
    windupTimer: 0,
    cooldownTimer: 0,
    respawnTimer: 0
  };

  function update(dt, player, castle) {
    // Reaparece tras 3 segundos si es derrotado para seguir practicando
    if (state.hp <= 0) {
      root.visible = false;
      state.respawnTimer += dt;
      if (state.respawnTimer >= 3.0) {
        state.hp = cfg.maxHp;
        state.respawnTimer = 0;
        state.windupTimer = 0;
        state.cooldownTimer = 0;
        root.position.set(sx, getTerrainHeight(sx, sz), sz);
        root.visible = true;
      }
      return;
    }

    state.cooldownTimer = Math.max(0, state.cooldownTimer - dt);

    const dx = player.position.x - state.position.x;
    const dz = player.position.z - state.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.01 && dist <= cfg.aggroRange) {
      state.yaw = Math.atan2(dx, dz);
      root.rotation.y = state.yaw;

      if (state.windupTimer > 0) {
        state.windupTimer -= dt;
        weaponPivot.rotation.x = -0.8; // Levanta el arma (telegrafiado)
        if (state.windupTimer <= 0) {
          weaponPivot.rotation.x = 1.45;
          state.cooldownTimer = cfg.attackCooldown;
          if (isTargetInFrontArc(state.position, state.yaw, player.position, cfg.attackRange, 0.35)) {
            resolveMeleeHit({ attacker: state, defender: player, damage: cfg.attackDamage });
          }
        }
      } else if (dist > cfg.attackRange * 0.85) {
        weaponPivot.rotation.x = THREE.MathUtils.lerp(weaponPivot.rotation.x, 0, 10 * dt);
        state.position.x += (dx / dist) * cfg.moveSpeed * dt;
        state.position.z += (dz / dist) * cfg.moveSpeed * dt;
      } else if (state.cooldownTimer <= 0) {
        weaponPivot.rotation.x = THREE.MathUtils.lerp(weaponPivot.rotation.x, 0, 10 * dt);
        state.windupTimer = cfg.windupDuration;
      }
    }

    castle.resolveCollision(state.position, 0.55);
    state.position.y = getTerrainHeight(state.position.x, state.position.z);
  }

  return Object.assign(state, { update });
}
