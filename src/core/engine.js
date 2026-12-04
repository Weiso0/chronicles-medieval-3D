import * as THREE from 'three';
import { MOBILE_BUDGET } from '../config/budget.config.js';

export function createEngine(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance'
  });

  const pixelRatio = Math.min(window.devicePixelRatio || 1, MOBILE_BUDGET.maxPixelRatio);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a222d);
  scene.fog = new THREE.FogExp2(0x1a222d, 0.012);

  const hemiLight = new THREE.HemisphereLight(0xdce8f5, 0x2c3327, 0.85);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff1d6, 1.4);
  dirLight.position.set(25, 40, 20);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(MOBILE_BUDGET.shadowMapSize, MOBILE_BUDGET.shadowMapSize);
  dirLight.shadow.camera.near = 5;
  dirLight.shadow.camera.far = 110;
  const d = 30;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  scene.add(dirLight);

  function handleResize(camera) {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  return { renderer, scene, handleResize };
}
