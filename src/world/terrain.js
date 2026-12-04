import * as THREE from 'three';
import { WORLD_CONFIG } from '../config/world.config.js';

export function getRoadCenterX(z) {
  return Math.sin(z * 0.045) * 9;
}

export function getTerrainHeight(x, z) {
  const distCastle = Math.hypot(x - WORLD_CONFIG.castle.x, z - WORLD_CONFIG.castle.z);
  const castleFlatten = THREE.MathUtils.smoothstep(distCastle, 18, 34);

  const distSpawn = Math.hypot(x - WORLD_CONFIG.playerSpawn.x, z - WORLD_CONFIG.playerSpawn.z);
  const spawnFlatten = THREE.MathUtils.smoothstep(distSpawn, 8, 20);

  const roadDist = Math.abs(x - getRoadCenterX(z));
  const roadFlatten = THREE.MathUtils.smoothstep(roadDist, WORLD_CONFIG.roadHalfWidth, 10);

  const rawHeight =
    Math.sin(x * 0.05) * Math.cos(z * 0.05) * 3.2 +
    Math.sin(x * 0.12 + z * 0.09) * 1.1;

  return rawHeight * castleFlatten * spawnFlatten * (0.25 + 0.75 * roadFlatten);
}

export function createTerrain(scene) {
  const { terrainSize, terrainSegments, roadHalfWidth } = WORLD_CONFIG;
  const geo = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSegments, terrainSegments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const grassColor = new THREE.Color(0x3f5736);
  const hillColor = new THREE.Color(0x526344);
  const roadColor = new THREE.Color(0x7c684d);
  const tempColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const roadDist = Math.abs(x - getRoadCenterX(z));
    if (roadDist < roadHalfWidth && z > WORLD_CONFIG.castle.z + 8 && z < 55) {
      tempColor.copy(roadColor);
    } else {
      const blend = THREE.MathUtils.clamp((y + 1) / 4.5, 0, 1);
      tempColor.copy(grassColor).lerp(hillColor, blend);
    }

    colors[i * 3] = tempColor.r;
    colors[i * 3 + 1] = tempColor.g;
    colors[i * 3 + 2] = tempColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  scene.add(mesh);

  return { mesh, getHeightAt: getTerrainHeight };
}
