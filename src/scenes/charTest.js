// Dev-only viewer (?chars): both characters side by side, idle and walking, to check rig & scale.
import * as THREE from 'three';
import { engine } from '../core/engine.js';
import { loadModels } from '../core/loader.js';
import { makeCharacter } from '../core/characters.js';
import { PRESETS, makeSky, makeLights } from './env.js';

export async function charTest() {
  const m = await loadModels(['wiam', 'mehdi']);
  const scene = new THREE.Scene();
  const p = PRESETS.golden;
  scene.add(makeSky(p)); makeLights(scene, p);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 32), new THREE.MeshStandardMaterial({ color: '#c9a27e' }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const wiam = makeCharacter(m.wiam, 'wiam'); wiam.obj.position.x = -0.55; scene.add(wiam.obj);
  const mehdi = makeCharacter(m.mehdi, 'mehdi'); mehdi.obj.position.x = 0.55; scene.add(mehdi.obj);
  const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 2000);
  cam.position.set(0, 1.3, 5.2); cam.lookAt(0, 0.95, 0);
  const info = document.createElement('pre');
  info.style.cssText = 'position:absolute;bottom:8px;left:8px;z-index:99;background:#0008;color:#fff;font-size:11px;padding:6px;direction:ltr';
  info.textContent = JSON.stringify({ wiamBones: wiam.rig.found, mehdiBones: mehdi.rig.found, wiamH: wiam.obj.userData.size.y.toFixed(2), mehdiH: mehdi.obj.userData.size.y.toFixed(2) });
  document.body.append(info);
  window.__chars = { wiam, mehdi };
  engine.run(scene, cam, (dt, t) => {
    const walking = Math.floor(t / 4) % 2 === 1;
    wiam.update(dt, walking ? 1.2 : 0); mehdi.update(dt, walking ? 1.2 : 0);
    wiam.obj.rotation.y = mehdi.obj.rotation.y = walking ? Math.PI / 2 * Math.sin(t * 0.0) + 0.6 : 0;
  });
}
