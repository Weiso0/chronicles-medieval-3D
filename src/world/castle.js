import * as THREE from 'three';
import { WORLD_CONFIG } from '../config/world.config.js';
import { getTerrainHeight } from './terrain.js';

export function createCastle(scene, assets) {
  const { x: cx, z: cz, width, depth, wallHeight, wallThickness, gateWidth } = WORLD_CONFIG.castle;
  const baseY = getTerrainHeight(cx, cz);

  const stoneMat = assets.getSharedMaterial('castle-stone', { color: 0x7b8087, roughness: 0.85 });
  const darkStoneMat = assets.getSharedMaterial('castle-trim', { color: 0x4f545c, roughness: 0.9 });
  const bannerMat = assets.getSharedMaterial('castle-banner', { color: 0x991b1b, roughness: 0.6 });

  const group = new THREE.Group();
  group.position.set(cx, baseY, cz);

  const colliders = [];

  function addBox(w, h, d, lx, ly, lz, mat, solid = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(lx, ly, lz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    if (solid) {
      colliders.push({
        minX: cx + lx - w / 2,
        maxX: cx + lx + w / 2,
        minZ: cz + lz - d / 2,
        maxZ: cz + lz + d / 2
      });
    }
  }

  const halfW = width / 2;
  const halfD = depth / 2;

  // Muralla norte, oeste y este
  addBox(width, wallHeight, wallThickness, 0, wallHeight / 2, -halfD, stoneMat);
  addBox(wallThickness, wallHeight, depth, -halfW, wallHeight / 2, 0, stoneMat);
  addBox(wallThickness, wallHeight, depth, halfW, wallHeight / 2, 0, stoneMat);

  // Muralla sur dividida por la puerta abierta
  const sideSegW = (width - gateWidth) / 2;
  addBox(sideSegW, wallHeight, wallThickness, -(gateWidth / 2 + sideSegW / 2), wallHeight / 2, halfD, stoneMat);
  addBox(sideSegW, wallHeight, wallThickness, gateWidth / 2 + sideSegW / 2, wallHeight / 2, halfD, stoneMat);
  addBox(gateWidth, 1.4, wallThickness + 0.3, 0, wallHeight - 0.7, halfD, darkStoneMat, false);

  // 4 Torres de esquina
  const towerCorners = [
    [-halfW, -halfD],
    [halfW, -halfD],
    [-halfW, halfD],
    [halfW, halfD]
  ];
  for (const [tx, tz] of towerCorners) {
    addBox(3.4, wallHeight + 2.2, 3.4, tx, (wallHeight + 2.2) / 2, tz, darkStoneMat);
  }

  // Torre del homenaje (Keep interior) y estandarte
  addBox(8, 9.5, 7, 0, 4.75, -2.5, stoneMat);
  addBox(8.6, 0.8, 7.6, 0, 9.6, -2.5, darkStoneMat, false);
  addBox(0.9, 2.6, 0.1, 0, 7.2, 1.1, bannerMat, false);

  scene.add(group);

  function resolveCollision(pos, radius = 0.5) {
    for (const box of colliders) {
      const closestX = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
      const closestZ = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = radius - dist;
        pos.x += (dx / dist) * overlap;
        pos.z += (dz / dist) * overlap;
      }
    }
  }

  return { group, resolveCollision, gatePosition: new THREE.Vector3(cx, baseY, cz + halfD) };
}
