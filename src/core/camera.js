import * as THREE from 'three';
import { MOBILE_BUDGET } from '../config/budget.config.js';

export function createCameraController(targetObject) {
  const camera = new THREE.PerspectiveCamera(
    MOBILE_BUDGET.cameraFov,
    window.innerWidth / window.innerHeight,
    MOBILE_BUDGET.cameraNear,
    MOBILE_BUDGET.cameraFar
  );

  const state = {
    yaw: 0,
    pitch: 0.45,
    distance: 10,
    minDistance: 5,
    maxDistance: 24
  };

  function rotate(deltaX, deltaY) {
    state.yaw -= deltaX * 0.006;
    state.pitch = Math.max(0.15, Math.min(1.25, state.pitch + deltaY * 0.005));
  }

  function update() {
    const targetPos = targetObject.position;
    const offsetX = Math.sin(state.yaw) * Math.cos(state.pitch) * state.distance;
    const offsetY = Math.sin(state.pitch) * state.distance;
    const offsetZ = Math.cos(state.yaw) * Math.cos(state.pitch) * state.distance;

    camera.position.set(
      targetPos.x + offsetX,
      targetPos.y + offsetY + 1.2,
      targetPos.z + offsetZ
    );
    camera.lookAt(targetPos.x, targetPos.y + 1.2, targetPos.z);
  }

  return { camera, state, rotate, update };
}
