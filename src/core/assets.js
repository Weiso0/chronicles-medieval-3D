import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function createAssetManager() {
  const loader = new GLTFLoader();
  const modelCache = new Map();
  const materialCache = new Map();

  function getSharedMaterial(key, options) {
    if (!materialCache.has(key)) {
      materialCache.set(key, new THREE.MeshStandardMaterial(options));
    }
    return materialCache.get(key);
  }

  async function loadGLTF(url) {
    if (modelCache.has(url)) {
      return modelCache.get(url).clone();
    }
    const gltf = await loader.loadAsync(url);
    gltf.scene.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    modelCache.set(url, gltf.scene);
    return gltf.scene.clone();
  }

  return { getSharedMaterial, loadGLTF };
}
