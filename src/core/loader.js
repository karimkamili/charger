import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const BASE = import.meta.env.BASE_URL + 'models/';
const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

const cache = new Map(); // name -> Promise<gltf>

const el = () => document.getElementById('loader');

function showBar(show) { el().classList.toggle('hidden', !show); }
function setBar(p) {
  const pct = Math.round(p * 100);
  el().querySelector('.loader-fill').style.width = pct + '%';
  el().querySelector('.loader-pct').textContent = pct + '%';
}

function loadOne(name, onProgress) {
  if (cache.has(name)) { onProgress(1); return cache.get(name); }
  const p = new Promise((resolve, reject) => {
    gltfLoader.load(BASE + name + '.glb', (g) => { onProgress(1); resolve(g); },
      (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); },
      (err) => { cache.delete(name); reject(err); });
  });
  cache.set(name, p);
  return p;
}

/**
 * Load several models with one progress bar. Returns { name: gltf }.
 * Models already in cache count as done immediately, so the bar only shows when needed.
 */
export async function loadModels(names, { text = 'كيتشارجا…' } = {}) {
  const progress = Object.fromEntries(names.map((n) => [n, 0]));
  const needBar = names.some((n) => !cache.has(n));
  if (needBar) { el().querySelector('.loader-text').textContent = text; setBar(0); showBar(true); }
  const update = () => setBar(Object.values(progress).reduce((a, b) => a + b, 0) / names.length);
  try {
    const list = await Promise.all(names.map((n) => loadOne(n, (p) => { progress[n] = p; update(); })
      .catch((err) => { console.warn('model failed', n, err); return null; })));
    return Object.fromEntries(names.map((n, i) => [n, list[i]]));
  } finally {
    if (needBar) setTimeout(() => showBar(false), 250);
  }
}

/** Start downloading in the background (e.g. next level) without showing the bar. */
export function prefetch(names) { names.forEach((n) => loadOne(n, () => {}).catch(() => {})); }

/** Plain (non-skinned) clone of a loaded model, normalized so its bounding box fits the options. */
export function instance(gltf, { height, width, center = true, ground = true, strip } = {}) {
  const obj = gltf.scene.clone(true);
  if (strip) {
    const kill = [];
    obj.traverse((o) => { if (o.isMesh && strip.test(o.name)) kill.push(o); });
    kill.forEach((o) => o.removeFromParent());
  }
  return fit(obj, { height, width, center, ground });
}

export function fit(obj, { height, width, depth, center = true, ground = true } = {}) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj, true);
  const size = box.getSize(new THREE.Vector3());
  let s = 1;
  if (height) s = height / size.y;
  else if (width) s = width / Math.max(size.x, size.z);
  else if (depth) s = depth / size.z;
  obj.scale.multiplyScalar(s);
  obj.updateMatrixWorld(true);
  box.setFromObject(obj, true);
  const c = box.getCenter(new THREE.Vector3());
  const wrap = new THREE.Group();
  if (center) { obj.position.x -= c.x; obj.position.z -= c.z; }
  if (ground) obj.position.y -= box.min.y;
  wrap.add(obj);
  wrap.userData.size = box.getSize(new THREE.Vector3());
  return wrap;
}
