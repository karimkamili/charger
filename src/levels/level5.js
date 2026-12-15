import * as THREE from 'three';
import { h, wait, showScreen, storyCard, toast } from '../ui/dom.js';
import { playMusic, sfx } from '../core/audio.js';
import { engine } from '../core/engine.js';
import { loadModels, instance } from '../core/loader.js';
import { makeCharacter } from '../core/characters.js';
import { PRESETS, makeSky, makeLights } from '../scenes/env.js';
import { makeScooter } from '../scenes/scooter.js';
import { tileTexture } from '../scenes/world.js';

// Level 5 — "الموتور": scooters pass in front of the school gate. Tap only Mehdi's.
const NEED = 5;
const MEHDI = { color: '#d94a3a', helmet: '#f2f2f2', shirt: '#c8792a' };
const DECOYS = [
  { color: '#2f6fd6', helmet: '#f2f2f2', shirt: '#334' },
  { color: '#d94a3a', helmet: '#1d1d1d', shirt: '#2f3f2f' }, // red but black helmet
  { color: '#3fae63', helmet: '#ffd23f', shirt: '#553' },
  { color: '#f2c23a', helmet: '#f2f2f2', shirt: '#335' },
  { color: '#222222', helmet: '#d94a3a', shirt: '#444' },
  { color: '#f4f4f4', helmet: '#f2f2f2', shirt: '#c8792a' }, // white scooter, same shirt colour
  { color: '#8e44ad', helmet: '#1d1d1d', shirt: '#2b2140' },
];
const WRONG = ['هادا ماشي هو 😅', 'لا لا… هادا واحد آخر 🙈', 'شوفي مزيان: أحمر + كاسك بيض!', 'هادا عمو الحارس 😂'];

export async function level5() {
  playMusic('joy');
  await storyCard({ chapter: 'الفصل 2: الفرح', emoji: '🛵', title: 'الموتور', date: 'العشية — باب المدرسة', text: ['وئام كتسنى قدام باب المدرسة…', 'بزاف ديال الموطورات كيدوزو. واش غادي تعرفي ديال مهدي؟'] });

  const m = await loadModels(['wiam', 'city_gate', 'stucco_facade', 'mixed_facade', 'balcony_facade', 'taxi'], { text: 'باب المدرسة…' });
  const p = { ...PRESETS.golden, sunDir: [0.7, 0.35, -0.6] };
  const scene = new THREE.Scene();
  scene.add(makeSky(p)); makeLights(scene, p);
  scene.fog = new THREE.Fog(p.fog, 40, 200);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), new THREE.MeshStandardMaterial({ map: tileTexture({ a: '#c9b08e', b: '#bfa37f', line: '#a08463', repeat: 1 }) }));
  ground.material.map.repeat.set(60, 36);
  ground.rotation.x = -Math.PI / 2; ground.position.z = -20; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 9), new THREE.MeshStandardMaterial({ color: '#45404a', roughness: 0.9 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, -5); scene.add(road);
  const dash = new THREE.MeshBasicMaterial({ color: '#f4e6c8' });
  for (let x = -60; x < 60; x += 4) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.14), dash); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.03, -5); scene.add(d); }

  if (m.city_gate) { const gate = instance(m.city_gate, { height: 10 }); gate.position.set(0, 0, -17); scene.add(gate); }
  const side = [['stucco_facade', -16], ['mixed_facade', 16], ['balcony_facade', -30], ['stucco_facade', 30]];
  for (const [k, x] of side) if (m[k]) { const b = instance(m[k], { height: 12 }); b.position.set(x, 0, -18); scene.add(b); }
  if (m.taxi) { const taxi = instance(m.taxi, { width: 4.4, strip: /sand/i }); taxi.position.set(-9, 0, -11); scene.add(taxi); }

  const wiam = makeCharacter(m.wiam, 'wiam'); wiam.obj.position.set(2.2, 0, 3.5); wiam.obj.rotation.y = Math.PI + 0.5; scene.add(wiam.obj);

  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 500);
  const placeCam = () => {
    const portrait = innerHeight > innerWidth;
    camera.fov = portrait ? 64 : 50; camera.updateProjectionMatrix();
    camera.position.set(0, portrait ? 3.4 : 2.6, portrait ? 13 : 9);
    camera.lookAt(0, portrait ? 2.2 : 1.6, -5);
  };
  placeCam();

  // HUD + intro card
  const score = h('div.objective', { dir: 'ltr' }, `🛵 0 / ${NEED}`);
  const screen = h('div.screen.level3d', {}, h('div.hud-top', {}, score));
  const intro = h('div.dg-help', { style: { background: 'rgba(30,20,45,.88)', color: '#fff' } },
    h('div', { style: { fontSize: '44px' } }, '🛵'),
    h('div', {}, 'ضغطي غير على الموتور ديال مهدي:'),
    h('div', { style: { fontSize: '24px', color: '#ff8a7a' } }, 'موتور أحمر 🔴'),
    h('div', { style: { fontSize: '24px' } }, 'وكاسك أبيض ⚪'),
    h('button.btn', { onClick: () => { sfx.tap(); intro.remove(); running = true; } }, 'فهمت!'));
  screen.append(intro);
  await showScreen(screen);

  // scooters enter just outside the visible width (portrait screens see much less)
  const EDGE = () => (innerHeight > innerWidth ? 9 : 16);
  const list = [];
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  let spawnT = 0.5, sinceMehdi = 0, caught = 0, wrong = 0, running = false;
  const spawn = () => {
    const isMehdi = sinceMehdi >= 2 + Math.floor(Math.random() * 3);
    const look = isMehdi ? MEHDI : DECOYS[Math.floor(Math.random() * DECOYS.length)];
    sinceMehdi = isMehdi ? 0 : sinceMehdi + 1;
    const s = makeScooter(look);
    const lane = [-2.6, -5, -7.4][Math.floor(Math.random() * 3)];
    const dir = lane === -2.6 ? 1 : lane === -7.4 ? -1 : Math.random() < 0.5 ? 1 : -1;
    s.rotation.y = dir > 0 ? 0 : Math.PI;
    s.position.set(-dir * EDGE(), 0, lane);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.6, 1.6), hitMat); hit.position.y = 1.1; s.add(hit);
    scene.add(s);
    const sp = (isMehdi ? 3.6 : 3 + Math.random() * 2.2) + caught * 0.3;
    list.push({ s, hit, dir, speed: sp, isMehdi, tapped: false, dist: 0 });
  };

  // taps
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  screen.addEventListener('pointerdown', (e) => {
    if (!running || e.target.closest('button')) return;
    const r = screen.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(list.filter((x) => !x.tapped).map((x) => x.hit), false);
    if (!hits.length) return;
    const it = list.find((x) => x.hit === hits[0].object);
    it.tapped = true;
    if (it.isMehdi) {
      caught++; sfx.win(); score.textContent = `🛵 ${caught} / ${NEED}`;
      burst(e.clientX, e.clientY, '❤️');
      it.speed *= 0.5; // he slows down and waves
      it.s.userData.wave = true;
      if (caught >= NEED) win();
    } else {
      sfx.bad(); burst(e.clientX, e.clientY, '❌');
      toast(WRONG[wrong++ % WRONG.length], 1400);
      it.tapped = false; // can still be tapped, nothing lost
    }
  });
  const burst = (x, y, emo) => {
    for (let k = 0; k < 6; k++) {
      const el = h('div', { style: { position: 'absolute', left: x + 'px', top: y + 'px', fontSize: '26px', pointerEvents: 'none', zIndex: 9, transition: 'transform .8s ease-out, opacity .8s', transform: 'translate(-50%,-50%)' } }, emo);
      screen.append(el);
      requestAnimationFrame(() => { el.style.transform = `translate(${(Math.random() - 0.5) * 140 - 50}%, ${-80 - Math.random() * 120}px) scale(1.4)`; el.style.opacity = '0'; });
      setTimeout(() => el.remove(), 900);
    }
  };
  let bubble = null;
  const missed = async () => {
    if (bubble) return;
    sfx.receive();
    bubble = h('div.pop-bubble', {}, 'mabanlesh motor dyalk', h('small', {}, '✓✓'));
    screen.append(bubble);
    await wait(2200);
    bubble.remove(); bubble = null;
  };

  if (import.meta.env.DEV) window.__lvl = {
    // dispatch a real pointer event at the projected screen position of a scooter
    tap(which = 'mehdi') {
      const it = list.find((x) => !x.tapped && Math.abs(x.s.position.x) < 8 && (which === 'mehdi' ? x.isMehdi : !x.isMehdi));
      if (!it) return false;
      const v = it.hit.getWorldPosition(new THREE.Vector3()).project(camera);
      screen.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: (v.x * 0.5 + 0.5) * innerWidth, clientY: (-v.y * 0.5 + 0.5) * innerHeight }));
      return true;
    },
  };
  let resolveDone; const done = new Promise((r) => (resolveDone = r));
  async function win() {
    running = false;
    await wait(900);
    toast('من بعيد… ديما كتعرفيه 🛵❤️', 2400);
    await wait(2600);
    resolveDone();
  }

  engine.run(scene, camera, (dt, t) => {
    placeCam();
    wiam.update(dt, 0);
    if (running) {
      spawnT -= dt;
      if (spawnT <= 0) { spawn(); spawnT = 1 + Math.random() * 1.2; }
    }
    for (let i = list.length - 1; i >= 0; i--) {
      const it = list[i];
      it.s.position.x += it.dir * it.speed * dt; it.dist += it.speed * dt;
      it.s.userData.spin(it.dist);
      it.s.position.y = Math.abs(Math.sin(t * 13 + i)) * 0.02;
      if (Math.abs(it.s.position.x) > EDGE() + 1.5) {
        if (it.isMehdi && !it.tapped && running) missed();
        scene.remove(it.s); list.splice(i, 1);
      }
    }
  });

  await done;
  engine.stop();
}
