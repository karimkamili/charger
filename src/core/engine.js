import * as THREE from 'three';

// One shared WebGL renderer for every 3D scene. Scenes call engine.run(scene, camera, update).
const canvas = document.getElementById('gl');
let renderer = null;
let current = null; // { scene, camera, update }
let last = 0;
let raf = 0;

function init() {
  if (renderer) return renderer;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else if (current) { last = performance.now(); raf = requestAnimationFrame(loop); }
  });
  return renderer;
}

function resize() {
  if (!renderer) return;
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  if (current?.camera?.isPerspectiveCamera) {
    current.camera.aspect = w / h;
    current.camera.updateProjectionMatrix();
  }
  current?.onResize?.(w, h);
}

function loop(t) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
  last = t;
  if (!current) return;
  current.update?.(dt, t / 1000);
  renderer.render(current.scene, current.camera);
}

export const engine = {
  get renderer() { return init(); },
  THREE,
  run(scene, camera, update, onResize) {
    init();
    current = { scene, camera, update, onResize };
    canvas.classList.add('on');
    resize();
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(loop);
  },
  stop() {
    cancelAnimationFrame(raf);
    canvas.classList.remove('on');
    if (current) disposeScene(current.scene);
    current = null;
  },
};

/** Free GPU memory of a scene we are leaving (geometry & textures are re-created on next load). */
export function disposeScene(scene) {
  scene.traverse((o) => {
    if (o.userData.keep) return;
    if (o.geometry && !o.geometry.userData?.cached) o.geometry.dispose?.();
  });
}
