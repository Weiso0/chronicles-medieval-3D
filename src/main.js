import * as THREE from 'three';
import { createEngine } from './core/engine.js';
import { createCameraController } from './core/camera.js';
import { createAssetManager } from './core/assets.js';
import { createTouchControls } from './controls/touch.js';
import { createKeyboardControls } from './controls/keyboard.js';
import { createHUD } from './ui/hud.js';

const canvas = document.getElementById('game-canvas');
const { renderer, scene, handleResize } = createEngine(canvas);
const assets = createAssetManager();

// Suelo base de calibración
const groundGeo = new THREE.PlaneGeometry(80, 80);
const groundMat = assets.getSharedMaterial('ground-base', { color: 0x3b4d34, roughness: 0.9 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(80, 40, 0x1e293b, 0x2d3a27);
grid.position.y = 0.02;
scene.add(grid);

// Marcador provisional del jugador (se reemplaza en Etapa 3)
const markerGeo = new THREE.CapsuleGeometry(0.4, 1.0, 4, 8);
const markerMat = assets.getSharedMaterial('player-marker', { color: 0xd97706, roughness: 0.4 });
const playerMarker = new THREE.Mesh(markerGeo, markerMat);
playerMarker.position.set(0, 0.9, 0);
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

    playerMarker.position.addScaledVector(moveDir, 6 * dt);
    playerMarker.rotation.y = Math.atan2(moveDir.x, moveDir.z);
  }

  let activeAction = 'Explorando';
  if (touchInput.actions.attack || keyInput.actions.attack) activeAction = 'Acción: Atacar';
  else if (touchInput.actions.block || keyInput.actions.block) activeAction = 'Acción: Bloquear';
  else if (touchInput.actions.dodge || keyInput.actions.dodge) activeAction = 'Acción: Esquivar';

  camCtrl.update();
  renderer.render(scene, camCtrl.camera);
  hud.update(renderer, activeAction);
}

requestAnimationFrame(animate);
