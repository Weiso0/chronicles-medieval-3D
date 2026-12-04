import * as THREE from 'three';
import { createEngine } from './core/engine.js';
import { createCameraController } from './core/camera.js';
import { createAssetManager } from './core/assets.js';
import { createTouchControls } from './controls/touch.js';
import { createKeyboardControls } from './controls/keyboard.js';
import { createHUD } from './ui/hud.js';
import { WORLD_CONFIG } from './config/world.config.js';
import { createTerrain, getTerrainHeight } from './world/terrain.js';
import { createEnvironment } from './world/environment.js';
import { createCastle } from './world/castle.js';

const canvas = document.getElementById('game-canvas');
const { renderer, scene, handleResize } = createEngine(canvas);
const assets = createAssetManager();

// Mundo 3D mínimo (Etapa 2)
createTerrain(scene);
createEnvironment(scene, assets);
const castle = createCastle(scene, assets);

// Marcador provisional del jugador (se reemplaza en Etapa 3)
const markerGeo = new THREE.CapsuleGeometry(0.4, 1.0, 4, 8);
const markerMat = assets.getSharedMaterial('player-marker', { color: 0xd97706, roughness: 0.4 });
const playerMarker = new THREE.Mesh(markerGeo, markerMat);
const { x: spawnX, z: spawnZ } = WORLD_CONFIG.playerSpawn;
playerMarker.position.set(spawnX, getTerrainHeight(spawnX, spawnZ) + 0.9, spawnZ);
playerMarker.castShadow = true;
scene.add(playerMarker);

const camCtrl = createCameraController(playerMarker);
const camZone = document.getElementById('camera-touch-zone');
camZone.onCameraDrag = (dx, dy) => camCtrl.rotate(dx, dy);

const touchInput = createTouchControls(
  document.getElementById('joystick-zone'),
  camZone,
  {
    attack: document.getElementById('btn-attack'),
    block: document.getElementById('btn-block'),
    dodge: document.getElementById('btn-dodge')
  }
);

const keyInput = createKeyboardControls(canvas, (dx, dy) => camCtrl.rotate(dx, dy));
const hud = createHUD();

window.addEventListener('resize', () => handleResize(camCtrl.camera));

let lastFrame = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;

  const mx = touchInput.moveX || keyInput.moveX;
  const mz = touchInput.moveZ || keyInput.moveZ;

  if (mx !== 0 || mz !== 0) {
    const forward = new THREE.Vector3(-Math.sin(camCtrl.state.yaw), 0, -Math.cos(camCtrl.state.yaw));
    const right = new THREE.Vector3(Math.cos(camCtrl.state.yaw), 0, -Math.sin(camCtrl.state.yaw));
    const moveDir = new THREE.Vector3()
      .addScaledVector(forward, -mz)
      .addScaledVector(right, mx)
      .normalize();

    playerMarker.position.addScaledVector(moveDir, 7 * dt);
    playerMarker.rotation.y = Math.atan2(moveDir.x, moveDir.z);
  }

  // Límites del mapa, colisión con castillo y ajuste al relieve
  const halfLimit = WORLD_CONFIG.terrainSize * 0.47;
  playerMarker.position.x = THREE.MathUtils.clamp(playerMarker.position.x, -halfLimit, halfLimit);
  playerMarker.position.z = THREE.MathUtils.clamp(playerMarker.position.z, -halfLimit, halfLimit);
  castle.resolveCollision(playerMarker.position, 0.5);
  playerMarker.position.y = getTerrainHeight(playerMarker.position.x, playerMarker.position.z) + 0.9;

  let activeAction = 'Explorando valle';
  if (touchInput.actions.attack || keyInput.actions.attack) activeAction = 'Acción: Atacar';
  else if (touchInput.actions.block || keyInput.actions.block) activeAction = 'Acción: Bloquear';
  else if (touchInput.actions.dodge || keyInput.actions.dodge) activeAction = 'Acción: Esquivar';

  camCtrl.update();
  renderer.render(scene, camCtrl.camera);
  hud.update(renderer, activeAction);
}

requestAnimationFrame(animate);
