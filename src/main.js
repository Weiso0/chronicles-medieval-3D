import { createEngine } from './core/engine.js';
import { createCameraController } from './core/camera.js';
import { createAssetManager } from './core/assets.js';
import { createTouchControls } from './controls/touch.js';
import { createKeyboardControls } from './controls/keyboard.js';
import { createHUD } from './ui/hud.js';
import { createTerrain } from './world/terrain.js';
import { createEnvironment } from './world/environment.js';
import { createCastle } from './world/castle.js';
import { createPlayer } from './units/player.js';
import { createDummyEnemy } from './units/dummyEnemy.js';

const canvas = document.getElementById('game-canvas');
const { renderer, scene, handleResize } = createEngine(canvas);
const assets = createAssetManager();

// Mundo 3D
createTerrain(scene);
createEnvironment(scene, assets);
const castle = createCastle(scene, assets);

// Personaje jugable y enemigo de prueba (Etapa 3)
const player = createPlayer(scene, assets);
const enemy = createDummyEnemy(scene, assets);

const camCtrl = createCameraController(player.mesh);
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

  const moveInput = {
    x: touchInput.moveX || keyInput.moveX,
    z: touchInput.moveZ || keyInput.moveZ
  };

  const actions = {
    attack: touchInput.actions.attack || keyInput.actions.attack,
    block: touchInput.actions.block || keyInput.actions.block,
    dodge: touchInput.actions.dodge || keyInput.actions.dodge
  };

  const activeAction = player.update(dt, moveInput, actions, camCtrl.state.yaw, castle, enemy);
  enemy.update(dt, player, castle);

  camCtrl.update();
  renderer.render(scene, camCtrl.camera);
  hud.update(renderer, activeAction, player, enemy);
}

requestAnimationFrame(animate);
