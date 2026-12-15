import * as THREE from 'three';
import { engine } from '../core/engine.js';
import { loadModels, instance, prefetch } from '../core/loader.js';
import { PRESETS, makeSky, makeSea, makeLights } from './env.js';
import { makeScooter } from './scooter.js';
import { playVoice } from '../core/audio.js';

const MODELS = ['mosque', 'street_block', 'urban_block', 'mixed_facade', 'balcony_facade', 'storefronts', 'taxi', 'lantern'];

/** Casablanca at sunset: sea + Hassan II mosque far away (establishing shot only), a street, a passing scooter. */
export async function startTitleScene() {
  const m = await loadModels(MODELS, { text: 'كازا كتوجد…' });
  prefetch(['wiam', 'mehdi']);
  const p = PRESETS.golden;
  const scene = new THREE.Scene();
  scene.add(makeSky(p));
  const sea = makeSea(p); sea.position.set(0, -0.3, -400); scene.add(sea);
  makeLights(scene, p);

  // ground + a street running towards the sea (along -Z), crossed by a road in front
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 260), new THREE.MeshStandardMaterial({ color: '#c49a74', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -110); scene.add(ground);
  const asphalt = new THREE.MeshStandardMaterial({ color: '#4a3f48', roughness: 0.9 });
  const street = new THREE.Mesh(new THREE.PlaneGeometry(7, 240), asphalt);
  street.rotation.x = -Math.PI / 2; street.position.set(0, 0.02, -110); scene.add(street);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(300, 7), asphalt);
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.021, 2.5); scene.add(road);
  const dashMat = new THREE.MeshBasicMaterial({ color: '#f4e6c8' });
  for (let z = -2; z > -220; z -= 6) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 2.2), dashMat); d.rotation.x = -Math.PI / 2; d.position.set(0, 0.03, z); scene.add(d); }

  // mosque: small, far on the horizon by the sea at the end of the street — background only
  if (m.mosque) {
    const mosque = instance(m.mosque, { height: 70 });
    mosque.position.set(14, 0, -430); mosque.rotation.y = -0.4;
    scene.add(mosque);
  }

  // two rows of Moroccan blocks lining the street, façades facing the street
  const blocks = ['street_block', 'urban_block', 'mixed_facade', 'balcony_facade', 'storefronts'].filter((k) => m[k]);
  const rnd = mulberry(7);
  for (const side of [-1, 1]) {
    let z = 4;
    for (let i = 0; i < 9; i++) {
      const key = blocks[(i + (side > 0 ? 2 : 0)) % blocks.length];
      const b = instance(m[key], { height: 10 + rnd() * 6 });
      const len = b.userData.size.x, depth = b.userData.size.z;
      b.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      z -= len / 2;
      b.position.set(side * (6.5 + depth / 2), 0, z);
      z -= len / 2 + 0.2;
      scene.add(b);
      if (z < -150) break;
    }
  }
  // parked taxi
  if (m.taxi) { const taxi = instance(m.taxi, { width: 4.6, strip: /sand/i }); taxi.position.set(3.2, 0, -9); scene.add(taxi); }
  // lanterns on poles
  if (m.lantern) {
    for (const [lx, lz] of [[-4.6, -4], [4.6, -16], [-4.6, -28]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 6), new THREE.MeshStandardMaterial({ color: '#2b2230' }));
      pole.position.set(lx, 1.7, lz); scene.add(pole);
      const l = instance(m.lantern, { height: 0.7 }); l.position.set(lx, 3.4, lz); scene.add(l);
      const glow = new THREE.PointLight('#ffb15c', 8, 10, 1.6); glow.position.set(lx, 3.5, lz); scene.add(glow);
    }
  }

  // the scooter crossing in front
  const scooter = makeScooter();
  scooter.position.set(-40, 0, 3.4);
  scene.add(scooter);

  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 2000);
  const look = new THREE.Vector3();
  let sx = -40;
  const update = (dt, t) => {
    sea.userData.tick(t);
    // gentle drift; portrait screens get a wider framing
    const portrait = innerHeight > innerWidth;
    camera.fov = portrait ? 60 : 45; camera.updateProjectionMatrix();
    camera.position.set(Math.sin(t * 0.08) * 0.8, 2.2 + Math.sin(t * 0.13) * 0.15, 12);
    look.set(0, 9, -100);
    camera.lookAt(look);
    const before = sx;
    sx += dt * 7; if (sx > 14) sx = -14 - Math.random() * 20;
    if (before < -3 && sx >= -3) playVoice('faaah'); // the scooter zooms past the camera
    scooter.position.x = sx;
    scooter.position.y = Math.abs(Math.sin(t * 14)) * 0.02;
    scooter.userData.spin(sx);
  };
  update(0, 0);
  if (import.meta.env.DEV) window.__scene = scene;
  engine.run(scene, camera, update);
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
