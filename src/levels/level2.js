import * as THREE from 'three';
import { h, wait, showScreen, storyCard, toast } from '../ui/dom.js';
import { Chat } from '../ui/chat.js';
import { playMusic, sfx } from '../core/audio.js';
import { engine } from '../core/engine.js';
import { loadModels, instance, prefetch } from '../core/loader.js';
import { makeCharacter } from '../core/characters.js';
import { PRESETS, makeSky, makeLights } from '../scenes/env.js';
import { tileTexture, label, marker, Walker, FollowCam, anchor, dist2D, guideArrow } from '../scenes/world.js';
import { getSave, writeSave } from '../core/save.js';

// Level 2 — "جايبة معاك الشاحن؟" (next morning, 9:05)
export async function level2() {
  playMusic('joy');
  await storyCard({ chapter: 'الفصل 1: الضحك', emoji: '🔌', title: 'جايبة معاك الشاحن؟', date: '30 أكتوبر — 09:05' });

  const chat = new Chat({ name: 'Mehdi', avatar: '🛵', time: '09:05' });
  await showScreen(h('div.screen', {}, chat.el));
  prefetch(['wiam', 'mehdi', 'stucco_facade', 'balcony_dwelling', 'tiered_dwelling', 'urban_block', 'fountain_tiles', 'fountain_zellij', 'lantern']);
  chat.day('30 أكتوبر');
  await wait(600);
  await chat.incoming('Jayba m3ak chargeur', { typing: 1300 });
  await wait(400);
  const r = await chat.playerSend('Hhhh lyuma majbtosh 🤦🏻‍♀️');
  await chat.deliver(r);
  await wait(900);
  chat.note('من بعد شوية…');
  chat.tick(25);
  await wait(900);
  await chat.incoming('Bghit nswlk 3la chargeur o mal9itkch', { typing: 1700 });
  await wait(1000);
  chat.note('وئام لقات شاحن فالقسم ديالها 🔌');
  await wait(1100);
  chat.note('مهدي فالابتدائي… وصّليه ليه لقسم مريم قبل ما يعيا!');
  await wait(2200);
  chat.destroy();

  await courtyard();
}

async function courtyard() {
  const m = await loadModels(['wiam', 'mehdi', 'stucco_facade', 'balcony_dwelling', 'tiered_dwelling', 'urban_block', 'fountain_tiles', 'fountain_zellij', 'lantern'], { text: 'كنمشيو للمدرسة…' });
  const p = { ...PRESETS.golden, sunDir: [0.5, 0.6, -0.4], fog: '#f2d3b0', mid: '#9cc7e8', top: '#5d8fd0', horizon: '#ffe2b8' };
  const scene = new THREE.Scene();
  scene.add(makeSky(p)); makeLights(scene, p);
  scene.fog = new THREE.Fog(p.fog, 40, 160);

  // yard
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 42), new THREE.MeshStandardMaterial({ map: tileTexture({ star: true, repeat: 1 }), roughness: 0.9 }));
  floor.material.map.repeat.set(20, 28);
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#c9a882' }));
  outside.rotation.x = -Math.PI / 2; outside.position.y = -0.02; scene.add(outside);
  // a painted line splitting maternelle / primaire
  const line = new THREE.Mesh(new THREE.PlaneGeometry(30, 0.25), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  line.rotation.x = -Math.PI / 2; line.position.set(0, 0.03, 2); scene.add(line);

  // school buildings around the yard
  const place = (key, x, z, rotY, height) => { if (!m[key]) return; const b = instance(m[key], { height }); b.position.set(x, 0, z); b.rotation.y = rotY; scene.add(b); return b; };
  place('stucco_facade', -21, 10, Math.PI / 2, 11);
  place('balcony_dwelling', -21, -10, Math.PI / 2, 12);
  place('tiered_dwelling', 21, -10, -Math.PI / 2, 12);
  place('stucco_facade', 21, 10, -Math.PI / 2, 11);
  place('urban_block', 0, -30, 0, 13);
  if (m.fountain_tiles) { const f = instance(m.fountain_tiles, { height: 2.8 }); f.position.set(-5, 0, -20.4); scene.add(f); }
  if (m.fountain_zellij) { const f = instance(m.fountain_zellij, { width: 3 }); scene.add(f); }

  // little potted trees and benches
  const pot = new THREE.MeshStandardMaterial({ color: '#b5653c', flatShading: true });
  const leaf = new THREE.MeshStandardMaterial({ color: '#4f9a52', flatShading: true });
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5a3b', flatShading: true });
  const obstacles = [{ x: 0, z: 0, r: 1.7 }];
  for (const [x, z] of [[-12, 4], [12, 4], [-12, -8], [12, -8]]) {
    const g = new THREE.Group();
    const pt = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.6, 8), pot); pt.position.y = 0.3;
    const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), leaf); tr.position.y = 1.4;
    g.add(pt, tr); g.position.set(x, 0, z); scene.add(g); obstacles.push({ x, z, r: 0.6 });
  }
  for (const [x, z, ry] of [[-6, 9, 0], [6, -12, 0], [-6, -14, 0]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.6), wood); b.position.set(x, 0.45, z); b.rotation.y = ry; scene.add(b);
    obstacles.push({ x: x - 0.8, z, r: 0.5 }, { x: x + 0.8, z, r: 0.5 });
  }
  // a ball the kids left
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshStandardMaterial({ color: '#e64a5a' }));
  ball.position.set(3, 0.22, 6); scene.add(ball);

  // yard walls (white stucco with a zellige band) and classroom doors set in them
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f1e6d6', roughness: 0.95 });
  const bandMat = new THREE.MeshStandardMaterial({ map: tileTexture({ a: '#2f7f8f', b: '#e8d9b5', line: '#1f5560', star: true, repeat: 1 }) });
  const wall = (x, z, len, rotY) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(len, 3.2, 0.4), wallMat); w.position.set(x, 1.6, z); w.rotation.y = rotY; scene.add(w);
    const b = new THREE.Mesh(new THREE.BoxGeometry(len, 0.6, 0.42), bandMat); b.material.map.repeat.set(len / 0.6, 1); b.position.set(x, 0.5, z); b.rotation.y = rotY; scene.add(b);
  };
  wall(-15.2, 0, 42, Math.PI / 2); wall(15.2, 0, 42, Math.PI / 2); wall(0, -21.2, 30.8, 0);
  const door = (x, z, rotY, text, color) => {
    const d = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.5, 0.5), new THREE.MeshStandardMaterial({ color }));
    d.position.set(x, 1.25, z); d.rotation.y = rotY; scene.add(d);
    const l = label(text, { size: 1.1 }); l.position.set(x * 0.97, 3.6, z * 0.97); scene.add(l);
  };
  door(-15, 9, Math.PI / 2, 'الروض 🧸', '#3a8fb7');
  door(10, -21, 0, 'قسم مريم 📚', '#c0563b');
  const z1 = label('الروض', { size: 1.6, bg: 'rgba(58,143,183,.7)' }); z1.position.set(0, 0.5, 8); scene.add(z1);
  const z2 = label('الابتدائي', { size: 1.6, bg: 'rgba(192,86,59,.7)' }); z2.position.set(0, 0.5, -4); scene.add(z2);

  // the charger
  const charger = new THREE.Group();
  const brick = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.18), new THREE.MeshStandardMaterial({ color: '#f5f5f5', emissive: '#555' }));
  const cable = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 6, 16), new THREE.MeshStandardMaterial({ color: '#f5f5f5' }));
  cable.rotation.x = Math.PI / 2; cable.position.y = -0.12;
  charger.add(brick, cable); charger.position.set(-13.4, 0.6, 9); scene.add(charger);
  const chargerMark = marker('#7ef29a', 0.9); chargerMark.position.set(-13.4, 0.04, 9); scene.add(chargerMark);
  const doorMark = marker('#ffd36e', 1.3); doorMark.position.set(10, 0.04, -19.6); doorMark.visible = false; scene.add(doorMark);

  // characters
  const wiam = makeCharacter(m.wiam, 'wiam'); scene.add(wiam.obj);
  const mehdi = makeCharacter(m.mehdi, 'mehdi'); scene.add(mehdi.obj);
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 600);

  // HUD
  const objective = h('div.objective', {}, 'خودي الشاحن 🔌');
  const fill = h('div.meter-fill');
  const meter = h('div.meter', {}, h('span.meter-icon', {}, '⏳'), h('div.meter-bar', {}, fill));
  const meterLabel = h('div', { style: { fontSize: '12px', textAlign: 'center', opacity: '.85', marginTop: '-4px' } }, 'صبر مهدي');
  const phoneBtn = h('button.phone-tap.anchor', {}, '📱');
  const speech = h('div.anchor', {});
  const hint = h('div.hint-bottom', {}, 'ضغطي فين بغيتي تمشي 👆');
  const screen = h('div.screen.level3d', {}, h('div.hud-top', {}, objective, meter, meterLabel), phoneBtn, speech, hint);
  await showScreen(screen);

  const walker = new Walker(wiam, camera, screen, { speed: 3.4, bounds: { minX: -14.4, maxX: 14.4, minZ: -20.4, maxZ: 19 }, obstacles });
  walker.onTap = () => hint.remove();
  const cam = new FollowCam(camera, new THREE.Vector3(0, 4.8, 8.5), 1.6);
  const arrow = guideArrow(); scene.add(arrow);
  const pinPhone = anchor(phoneBtn, mehdi.obj, camera, 2.15);
  const pinSpeech = anchor(speech, wiam.obj, camera, 2.1);

  // battery joke
  let batteryShown = false;
  phoneBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); sfx.tap();
    phoneBtn.textContent = '🔋 100%';
    if (!batteryShown) { batteryShown = true; toast('ديما 100%… علاش بغا الشاحن؟ 🤔', 2600); const s = getSave(); if (!s.badges.includes('battery')) { s.badges.push('battery'); writeSave(s); } }
    setTimeout(() => (phoneBtn.textContent = '📱'), 2200);
  });

  // Mehdi wanders in the primaire half, looking for her
  const waypoints = [[8, -14], [-8, -10], [4, -6], [10, -16], [-10, -16], [0, -12]];
  const PATIENCE = 75;
  let state, wp, pause, patience;
  const reset = () => {
    wiam.obj.position.set(-3, 0, 15); wiam.obj.rotation.y = Math.PI;
    mehdi.obj.position.set(6, 0, -12);
    walker.target = null;
    charger.visible = true; chargerMark.visible = true; doorMark.visible = false;
    objective.textContent = 'خودي الشاحن 🔌';
    state = 'find'; wp = 0; pause = 0; patience = PATIENCE;
    cam.snap(wiam.obj.position);
  };
  reset();
  if (import.meta.env.DEV) window.__lvl = { walker, charger, doorMark, mehdi, get state() { return state; } };

  let resolveDone; const done = new Promise((r) => (resolveDone = r));
  const say = (text, ms = 1600) => { speech.innerHTML = ''; speech.append(h('div.speech', {}, text)); setTimeout(() => (speech.innerHTML = ''), ms); };

  engine.run(scene, camera, (dt, t) => {
    walker.update(dt);
    cam.update(wiam.obj.position, dt);
    chargerMark.userData.tick(t); doorMark.userData.tick(t);
    charger.rotation.y += dt * 2; charger.position.y = 0.6 + Math.sin(t * 3) * 0.1;
    ball.rotation.z -= dt; ball.position.x = 3 + Math.sin(t * 0.5) * 2;

    // Mehdi
    let ms = 0;
    if (state === 'find' || state === 'bring') {
      patience -= dt;
      if (pause > 0) { pause -= dt; mehdi.face(wiam.obj.position.x - mehdi.obj.position.x, 1, dt, 2); }
      else {
        const [tx, tz] = waypoints[wp];
        const dx = tx - mehdi.obj.position.x, dz = tz - mehdi.obj.position.z, d = Math.hypot(dx, dz);
        if (d < 0.2) { wp = (wp + 1) % waypoints.length; pause = 1.5 + Math.random() * 2; }
        else { const st = Math.min(d, 1.6 * dt); mehdi.obj.position.x += dx / d * st; mehdi.obj.position.z += dz / d * st; mehdi.face(dx, dz, dt); ms = 0.8; }
      }
      const k = Math.max(0, patience / PATIENCE);
      fill.style.width = (k * 100).toFixed(1) + '%';
      meter.classList.toggle('low', k < 0.25);
      if (patience <= 0) {
        sfx.bad();
        toast('مهدي عيا ورجع للقسم 😅 عاودي!', 2200);
        reset();
      }
    }
    if (state === 'meet') {
      const dx = wiam.obj.position.x - mehdi.obj.position.x, dz = wiam.obj.position.z - mehdi.obj.position.z, d = Math.hypot(dx, dz);
      if (d > 1.1) { const st = Math.min(d - 1.1, 2.4 * dt); mehdi.obj.position.x += dx / d * st; mehdi.obj.position.z += dz / d * st; ms = 1.2; }
      mehdi.face(dx, dz, dt);
      if (d <= 1.15) { state = 'met'; finish(); }
    }
    if (state === 'met') { mehdi.face(wiam.obj.position.x - mehdi.obj.position.x, wiam.obj.position.z - mehdi.obj.position.z, dt); wiam.face(mehdi.obj.position.x - wiam.obj.position.x, mehdi.obj.position.z - wiam.obj.position.z, dt, 4); }
    mehdi.update(dt, ms);

    // pick up the charger / reach the door
    if (state === 'find' && dist2D(wiam.obj.position, charger.position) < 1.2) {
      state = 'bring'; charger.visible = false; chargerMark.visible = false; doorMark.visible = true;
      sfx.good(); say('🔌✨');
      objective.textContent = 'سيري لقسم مريم 🚪';
    }
    if (state === 'bring' && dist2D(wiam.obj.position, doorMark.position) < 1.6) {
      state = 'meet'; walker.enabled = false; walker.target = null;
      objective.textContent = 'وصلتي! 🎉'; meter.style.display = meterLabel.style.display = 'none'; hint.remove();
      sfx.win();
    }
    arrow.userData.point(wiam.obj.position, state === 'find' ? charger.position : state === 'bring' ? doorMark.position : null, t);
    pinPhone(); pinSpeech();
  });

  async function finish() {
    say('🔌🤝', 2500);
    await wait(1600);
    const next = h('button.btn', { style: { position: 'absolute', left: '50%', bottom: 'calc(40px + var(--safe-bottom))', transform: 'translateX(-50%)', zIndex: 9 } }, 'كمّلي');
    const tip = h('div.hint-bottom', { style: { bottom: 'calc(110px + var(--safe-bottom))' } }, 'جربي تضغطي على تيليفون مهدي 📱');
    screen.append(tip, next);
    next.addEventListener('click', () => { sfx.tap(); resolveDone(); });
  }

  await done;
  walker.dispose();
  engine.stop();
}
