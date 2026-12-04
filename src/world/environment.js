import * as THREE from 'three';
import { WORLD_CONFIG } from '../config/world.config.js';
import { getRoadCenterX, getTerrainHeight } from './terrain.js';

function seededRandom(seed) {
  let s = seed % 2147483647;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createEnvironment(scene, assets) {
  const rand = seededRandom(202612);
  const { treeCount, rockCount, maxSpawnRadius } = WORLD_CONFIG.vegetation;

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.35, 2.2, 6);
  const crownGeo = new THREE.ConeGeometry(1.5, 3.6, 7);
  const rockGeo = new THREE.DodecahedronGeometry(0.85, 0);

  const trunkMat = assets.getSharedMaterial('tree-trunk', { color: 0x4a3525, roughness: 0.9 });
  const crownMat = assets.getSharedMaterial('tree-crown', { color: 0x284226, roughness: 0.85 });
  const rockMat = assets.getSharedMaterial('rock-mat', { color: 0x646b73, roughness: 0.88 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);

  trunks.castShadow = true;
  crowns.castShadow = true;
  rocks.castShadow = true;
  rocks.receiveShadow = true;

  const dummy = new THREE.Object3D();
  let placedTrees = 0;

  while (placedTrees < treeCount) {
    const x = (rand() * 2 - 1) * maxSpawnRadius;
    const z = (rand() * 2 - 1) * maxSpawnRadius;
    const roadDist = Math.abs(x - getRoadCenterX(z));
    const castleDist = Math.hypot(x - WORLD_CONFIG.castle.x, z - WORLD_CONFIG.castle.z);
    const spawnDist = Math.hypot(x - WORLD_CONFIG.playerSpawn.x, z - WORLD_CONFIG.playerSpawn.z);

    if (roadDist < 5.5 || castleDist < 22 || spawnDist < 8) continue;

    const y = getTerrainHeight(x, z);
    const scale = 0.8 + rand() * 0.65;
    const rotY = rand() * Math.PI * 2;

    dummy.position.set(x, y + 1.1 * scale, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(placedTrees, dummy.matrix);

    dummy.position.set(x, y + 3.4 * scale, z);
    dummy.updateMatrix();
    crowns.setMatrixAt(placedTrees, dummy.matrix);
    placedTrees++;
  }

  for (let i = 0; i < rockCount; i++) {
    const x = (rand() * 2 - 1) * maxSpawnRadius;
    const z = (rand() * 2 - 1) * maxSpawnRadius;
    const y = getTerrainHeight(x, z);
    dummy.position.set(x, y + 0.3, z);
    dummy.rotation.set(rand() * 3, rand() * 3, 0);
    dummy.scale.set(0.6 + rand() * 1.1, 0.5 + rand() * 0.8, 0.6 + rand() * 1.1);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }

  scene.add(trunks, crowns, rocks);
}
