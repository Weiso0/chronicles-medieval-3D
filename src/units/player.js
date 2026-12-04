import * as THREE from 'three';
import { COMBAT_CONFIG } from '../config/combat.config.js';
import { WORLD_CONFIG } from '../config/world.config.js';
import { getTerrainHeight } from '../world/terrain.js';
import { isTargetInFrontArc, resolveMeleeHit } from '../combat/melee.js';

export function createPlayer(scene, assets) {
  const cfg = COMBAT_CONFIG.player;
  const root = new THREE.Group();

  const armorMat = assets.getSharedMaterial('player-armor', { color: 0x3b82f6, roughness: 0.45, metalness: 0.35 });
  const skinMat = assets.getSharedMaterial('unit-skin', { color: 0xe2b89b, roughness: 0.7 });
  const steelMat = assets.getSharedMaterial('weapon-steel', { color: 0xd1d5db, roughness: 0.25, metalness: 0.8 });
  const shieldMat = assets.getSharedMaterial('shield-wood', { color: 0x92400e, roughness: 0.65 });

  // Torso y cabeza
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.05, 0.42), armorMat);
  torso.position.y = 1.05;
  torso.castShadow = true;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.44), skinMat);
  head.position.y = 1.82;
  head.castShadow = true;
  root.add(head);

  // Brazo derecho + Espada
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0.52, 1.38, 0);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.16), steelMat);
  blade.position.set(0, 0.42, 0.32);
  blade.rotation.x = Math.PI * 0.28;
  blade.castShadow = true;
  swordPivot.add(blade);
  root.add(swordPivot);

  // Brazo izquierdo + Escudo
  const shieldPivot = new THREE.Group();
  shieldPivot.position.set(-0.52, 1.22, 0.12);
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.62), shieldMat);
  shield.position.set(-0.08, 0, 0.18);
  shield.rotation.y = Math.PI * 0.35;
  shield.castShadow = true;
  shieldPivot.add(shield);
  root.add(shieldPivot);

  const { x: sx, z: sz } = WORLD_CONFIG.playerSpawn;
  root.position.set(sx, getTerrainHeight(sx, sz), sz);
  scene.add(root);

  const state = {
    mesh: root,
    position: root.position,
    yaw: Math.PI,
    hp: cfg.maxHp,
    maxHp: cfg.maxHp,
    stamina: cfg.maxStamina,
    maxStamina: cfg.maxStamina,
    isBlocking: false,
    isDodging: false,
    attackTimer: 0,
    attackCooldown: 0,
    dodgeTimer: 0,
    dodgeCooldown: 0,
    dodgeDir: new THREE.Vector3(),
    hasDealtHitThisSwing: false
  };

  function update(dt, moveInput, actions, cameraYaw, castle, enemy) {
    if (state.hp <= 0) return 'Derrotado';

    state.attackCooldown = Math.max(0, state.attackCooldown - dt);
    state.dodgeCooldown = Math.max(0, state.dodgeCooldown - dt);

    // Iniciar esquiva
    if (actions.dodge && !state.isDodging && state.dodgeCooldown <= 0 && state.stamina >= cfg.dodgeStaminaCost) {
      state.isDodging = true;
      state.dodgeTimer = cfg.dodgeDuration;
      state.dodgeCooldown = cfg.dodgeCooldown;
      state.stamina -= cfg.dodgeStaminaCost;
      state.dodgeDir.set(Math.sin(state.yaw), 0, Math.cos(state.yaw));
    }

    // Iniciar ataque
    if (actions.attack && state.attackTimer <= 0 && state.attackCooldown <= 0 && !state.isDodging && state.stamina >= cfg.attackStaminaCost) {
      state.attackTimer = cfg.attackDuration;
      state.attackCooldown = cfg.attackCooldown;
      state.stamina -= cfg.attackStaminaCost;
      state.hasDealtHitThisSwing = false;
    }

    state.isBlocking = Boolean(actions.block) && state.attackTimer <= 0 && !state.isDodging && state.stamina > 4;

    // Movimiento
    if (state.isDodging) {
      state.dodgeTimer -= dt;
      state.position.addScaledVector(state.dodgeDir, cfg.dodgeSpeed * dt);
      if (state.dodgeTimer <= 0) state.isDodging = false;
    } else if (moveInput.x !== 0 || moveInput.z !== 0) {
      const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
      const right = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
      const moveDir = new THREE.Vector3().addScaledVector(forward, -moveInput.z).addScaledVector(right, moveInput.x).normalize();
      const speed = state.isBlocking ? cfg.blockMoveSpeed : cfg.moveSpeed;
      state.position.addScaledVector(moveDir, speed * dt);
      state.yaw = Math.atan2(moveDir.x, moveDir.z);
    }

    // Límites y colisión con castillo
    const halfLimit = WORLD_CONFIG.terrainSize * 0.47;
    state.position.x = THREE.MathUtils.clamp(state.position.x, -halfLimit, halfLimit);
    state.position.z = THREE.MathUtils.clamp(state.position.z, -halfLimit, halfLimit);
    castle.resolveCollision(state.position, 0.55);
    state.position.y = getTerrainHeight(state.position.x, state.position.z);
    root.rotation.y = state.yaw;

    // Animación y golpe de espada
    if (state.attackTimer > 0) {
      state.attackTimer -= dt;
      const progress = 1 - state.attackTimer / cfg.attackDuration;
      swordPivot.rotation.x = Math.sin(progress * Math.PI) * 1.65;
      if (!state.hasDealtHitThisSwing && progress >= 0.4 && enemy && enemy.hp > 0) {
        if (isTargetInFrontArc(state.position, state.yaw, enemy.position, cfg.attackRange, cfg.attackArcCos)) {
          resolveMeleeHit({ attacker: state, defender: enemy, damage: cfg.attackDamage });
          state.hasDealtHitThisSwing = true;
        }
      }
    } else {
      swordPivot.rotation.x = 0;
    }

    // Posición visual del escudo y regeneración de estamina
    shieldPivot.position.z = state.isBlocking ? 0.36 : 0.12;
    shieldPivot.rotation.y = state.isBlocking ? -0.45 : 0;

    if (!state.isBlocking && state.attackTimer <= 0 && !state.isDodging) {
      state.stamina = Math.min(cfg.maxStamina, state.stamina + cfg.staminaRegen * dt);
    }

    if (state.isDodging) return 'Esquivando';
    if (state.attackTimer > 0) return 'Atacando';
    if (state.isBlocking) return 'Bloqueando';
    return 'En guardia';
  }

  return Object.assign(state, { update });
}
