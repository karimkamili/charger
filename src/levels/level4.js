import * as THREE from 'three';
import { h, wait, showScreen, storyCard, toast } from '../ui/dom.js';
import { Chat, splitScreen } from '../ui/chat.js';
import { playMusic, sfx } from '../core/audio.js';
import { engine } from '../core/engine.js';
import { loadModels, instance } from '../core/loader.js';
import { makeCharacter } from '../core/characters.js';
import { PRESETS, makeSky, makeLights } from '../scenes/env.js';
import { tileTexture, label, marker, Walker, FollowCam, anchor, dist2D } from '../scenes/world.js';
import './level4.css';

// Level 4 — "أول خرجة": a cold evening walk home from the café. Keep warm.
const BLOCKS = ['street_block', 'urban_block', 'mixed_facade', 'balcony_facade', 'balcony_dwelling', 'tiered_dwelling', 'stucco_facade'];
const MODELS = ['wiam', 'mehdi', 'storefronts', 'lantern', 'clay_cup', ...BLOCKS];
const END_Z = -104;
const FROZEN = ['تجمدتي! 🥶 رجعي للضو…', 'وليتي بحال الثلاجة 🧊 عاودي', 'الشعر ديالك ولا ستالاكتيت 😂'];

export async function level4() {
  playMusic('tender');
  await storyCard({ chapter: 'الفصل 2: الفرح', emoji: '🧣', title: 'أول خرجة', date: 'ليلة باردة فكازا', text: ['أول خرجة… وكانت الليلة باردة بزاف.', 'وئام راجعة للدار من القهوة. خليها سخونة!'] });
  await walkHome();
  await reveal();
}

async function walkHome() {
  const m = await loadModels(MODELS, { text: 'كازا فالليل…' });
  const p = PRESETS.night;
  const scene = new THREE.Scene();
  scene.add(makeSky(p)); makeLights(scene, p);

  // pavement + street
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(22, 150), new THREE.MeshStandardMaterial({ map: tileTexture({ a: '#8d8a92', b: '#7f7c85', line: '#5e5b63', repeat: 1 }), roughness: 0.85 }));
  pave.material.map.repeat.set(10, 70);
  pave.rotation.x = -Math.PI / 2; pave.position.z = -55; scene.add(pave);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(5, 150), new THREE.MeshStandardMaterial({ color: '#2b2a33', roughness: 0.6, metalness: 0.1 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -55); scene.add(road);

  // buildings on both sides
  let seed = 3; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (const side of [-1, 1]) {
    let z = 8, i = side > 0 ? 3 : 0;
    while (z > -125) {
      const isCafe = side < 0 && z === 8;
      const isBakery = side > 0 && z < -46 && z > -66 && !scene.userData.bakery;
      const key = isCafe || isBakery ? 'storefronts' : BLOCKS[i++ % BLOCKS.length];
      const b = instance(m[key], { height: 10 + rnd() * 5 });
      const len = b.userData.size.x, depth = b.userData.size.z;
      b.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      z -= len / 2;
      b.position.set(side * (7 + depth / 2), 0, z);
      scene.add(b);
      if (isBakery) scene.userData.bakery = { x: side * 6, z };
      z -= len / 2 + 0.3;
    }
  }
  const bakery = scene.userData.bakery || { x: 6, z: -55 };

  // café (start) with Mehdi at the door
  const cafeLight = new THREE.PointLight('#ffb15c', 14, 12, 1.5); cafeLight.position.set(-5.5, 3, 2); scene.add(cafeLight);
  const cafeSign = label('مقهى ☕', { size: 1.3, bg: 'rgba(120,60,30,.85)' }); cafeSign.position.set(-5.8, 4.2, 2); scene.add(cafeSign);
  const mehdi = makeCharacter(m.mehdi, 'mehdi'); mehdi.obj.position.set(-4.6, 0, 2.5); mehdi.obj.rotation.y = Math.PI / 2; scene.add(mehdi.obj);

  // bakery: a warm zone
  const bakeryLight = new THREE.PointLight('#ffa040', 18, 14, 1.4); bakeryLight.position.set(bakery.x, 3, bakery.z); scene.add(bakeryLight);
  const bakerySign = label('مخبزة 🥖', { size: 1.3, bg: 'rgba(150,80,20,.85)' }); bakerySign.position.set(bakery.x, 4.3, bakery.z); scene.add(bakerySign);
  const warmZones = [{ x: bakery.x * 0.75, z: bakery.z, r: 4.5, rate: 45 }, { x: -4, z: 2, r: 4, rate: 40 }];

  // lanterns = warm spots + checkpoints
  const checkpoints = [{ x: 0, z: 0 }];
  for (let z = -16; z > END_Z + 5; z -= 19) {
    const x = (Math.abs(z) / 19) % 2 < 1 ? -4.4 : 4.4;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.4, 6), new THREE.MeshStandardMaterial({ color: '#22222a' }));
    pole.position.set(x, 1.7, z); scene.add(pole);
    const l = instance(m.lantern, { height: 0.7 }); l.position.set(x, 3.35, z); scene.add(l);
    const glow = new THREE.PointLight('#ffb867', 10, 9, 1.5); glow.position.set(x, 3.3, z); scene.add(glow);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), new THREE.MeshBasicMaterial({ color: '#ffb867', transparent: true, opacity: 0.12, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.03, z); scene.add(pool);
    warmZones.push({ x, z, r: 2.6, rate: 30 });
    checkpoints.push({ x: x * 0.5, z });
  }

  // mint tea glasses
  const teas = [];
  for (let z = -9; z > END_Z + 4; z -= 11) {
    const x = ((z * 7) % 5) - 2;
    const tea = instance(m.clay_cup, { height: 0.35 });
    tea.position.set(x, 0.6, z); scene.add(tea);
    const steam = label('🍵', { size: 0.9, bg: 'rgba(0,0,0,0)' }); steam.position.set(x, 1.4, z); scene.add(steam);
    const ring = marker('#7ef29a', 0.6); ring.position.set(x, 0.04, z); scene.add(ring);
    teas.push({ obj: tea, steam, ring, x, z, taken: false });
  }

  // home
  const homeDoor = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.6, 0.3), new THREE.MeshStandardMaterial({ color: '#6b3d2a', emissive: '#ff9a40', emissiveIntensity: 0.25 }));
  homeDoor.position.set(0, 1.3, END_Z - 3); scene.add(homeDoor);
  const homeLight = new THREE.PointLight('#ffb867', 16, 12, 1.4); homeLight.position.set(0, 3, END_Z - 1.5); scene.add(homeLight);
  const homeSign = label('الدار 🏠', { size: 1.4, bg: 'rgba(30,90,60,.85)' }); homeSign.position.set(0, 3.6, END_Z - 3); scene.add(homeSign);
  const homeMark = marker('#ffd36e', 1.4); homeMark.position.set(0, 0.04, END_Z); scene.add(homeMark);

  // Wiam + frozen hair (icicles hang from the head bone)
  const wiam = makeCharacter(m.wiam, 'wiam'); scene.add(wiam.obj);
  const icicles = new THREE.Group();
  const iceMat = new THREE.MeshStandardMaterial({ color: '#d8f0ff', emissive: '#6fb6ff', emissiveIntensity: 0.4, roughness: 0.2, transparent: true, opacity: 0.9 });
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    const ice = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12 + (k % 3) * 0.05, 5), iceMat);
    ice.rotation.x = Math.PI; ice.position.set(Math.cos(a) * 0.1, 0.02, Math.sin(a) * 0.1 - 0.02);
    icicles.add(ice);
  }
  const head = wiam.rig.bones.head[0]?.bone;
  scene.add(icicles);
  const headPos = new THREE.Vector3();

  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 400);

  // HUD
  const fill = h('div.meter-fill');
  const meter = h('div.meter.cold', {}, h('span.meter-icon', {}, '🔥'), h('div.meter-bar', {}, fill));
  const objective = h('div.objective', {}, 'رجعي للدار 🏠 — بقاي سخونة');
  const vignette = h('div.frost-vignette');
  const breath = h('div.anchor', {});
  const hint = h('div.hint-bottom', {}, 'ضغطي فين بغيتي تمشي 👆 الضو والأتاي كيسخنو');
  const screen = h('div.screen.level3d', {}, vignette, h('div.hud-top', {}, objective, meter), breath, hint);
  await showScreen(screen);

  const walker = new Walker(wiam, camera, screen, { speed: 3.3, bounds: { minX: -5.5, maxX: 5.5, minZ: END_Z - 1.5, maxZ: 4 } });
  walker.onTap = () => hint.remove();
  const cam = new FollowCam(camera, new THREE.Vector3(0, 2.9, 6.2), 2.0);
  const pinBreath = anchor(breath, wiam.obj, camera, 1.75);

  let warmth = 100, lastCheck = 0, frozenCount = 0, done = false, freezing = false;
  wiam.obj.position.set(-2.5, 0, 1); wiam.obj.rotation.y = Math.PI;
  cam.snap(wiam.obj.position);
  let resolveDone; const finished = new Promise((r) => (resolveDone = r));
  let breathT = 0;
  if (import.meta.env.DEV) window.__lvl = { walker, get warmth() { return warmth; }, set warmth(v) { warmth = v; } };

  engine.run(scene, camera, (dt, t) => {
    walker.update(dt);
    cam.update(wiam.obj.position, dt);
    mehdi.face(wiam.obj.position.x - mehdi.obj.position.x, wiam.obj.position.z - mehdi.obj.position.z, dt, 3);
    mehdi.update(dt, 0);
    homeMark.userData.tick(t);

    if (!done && !freezing) {
      // cold drains, warm spots refill
      let rate = -4.6;
      for (const z of warmZones) if (dist2D(wiam.obj.position, z) < z.r) rate = Math.max(rate, z.rate);
      warmth = Math.max(0, Math.min(100, warmth + rate * dt));
      for (const tea of teas) {
        tea.ring.userData.tick(t); tea.steam.position.y = 1.4 + Math.sin(t * 3 + tea.z) * 0.08;
        if (!tea.taken && dist2D(wiam.obj.position, tea) < 1.1) {
          tea.taken = true; tea.obj.visible = tea.steam.visible = tea.ring.visible = false;
          warmth = Math.min(100, warmth + 35); sfx.good(); toast('أتاي بالنعناع 🍵 +35', 1100);
        }
      }
      for (let c = checkpoints.length - 1; c > lastCheck; c--) if (wiam.obj.position.z < checkpoints[c].z + 1) { lastCheck = c; break; }
      if (warmth <= 0) freeze();
      if (wiam.obj.position.z < END_Z + 1.4) { done = true; walker.enabled = false; walker.target = null; sfx.win(); objective.textContent = 'وصلتي للدار 🏠'; setTimeout(resolveDone, 1600); }
    }
    const cold = 1 - warmth / 100;
    fill.style.width = warmth.toFixed(1) + '%';
    meter.classList.toggle('low', warmth < 25);
    vignette.style.opacity = Math.max(0, (cold - 0.3) / 0.7).toFixed(3);
    // icicles grow as she gets colder
    if (head) {
      head.getWorldPosition(headPos);
      icicles.position.set(headPos.x, headPos.y + 0.12, headPos.z);
      icicles.rotation.y = wiam.obj.rotation.y;
      const k = Math.max(0, (cold - 0.45) / 0.55);
      icicles.visible = k > 0.02; icicles.scale.set(1, 0.3 + k * 1.4, 1);
    }
    // little breath clouds
    breathT -= dt;
    if (breathT <= 0) { breathT = 1.6; breath.innerHTML = ''; breath.append(h('div.breath', {}, '💨')); }
    pinBreath();
  });

  function freeze() {
    freezing = true; walker.enabled = false; walker.target = null;
    sfx.bad(); toast(FROZEN[frozenCount++ % FROZEN.length], 2000);
    setTimeout(() => {
      const c = checkpoints[lastCheck];
      wiam.obj.position.set(c.x, 0, c.z); warmth = 75;
      walker.enabled = true; freezing = false;
    }, 1600);
  }

  await finished;
  walker.dispose();
  engine.stop();
}

/** What she did not know that night: split screen, then his message. */
async function reveal() {
  playMusic('sad');
  // left: Wiam home, asleep. right: Mehdi still at the café, phone in hand.
  const clock = h('div.l4-clock', {}, '23:40');
  const left = h('div.l4-home', {}, h('div.l4-emoji', {}, '🛋️'), h('div.l4-zz', {}, '😴'), h('div.l4-cap', {}, 'وئام وصلات… ونعسات'));
  const phone = new Chat({ name: 'Wiam', avatar: '🌸', status: 'آخر ظهور 23:31', time: '23:40', compact: true });
  const right = h('div.l4-cafe', {}, clock, h('div.l4-phone', {}, phone.el), h('div.l4-cap', {}, 'ومهدي… باقي فالقهوة ☕'));
  const split = splitScreen(left, right);
  await showScreen(h('div.screen', {}, split));
  for (const tm of ['23:55', '00:10', '00:25', '00:40']) {
    await wait(1500);
    clock.textContent = tm; clock.classList.remove('tick'); void clock.offsetWidth; clock.classList.add('tick');
  }
  await wait(1500);
  phone.destroy();

  const chat = new Chat({ name: 'Mehdi', avatar: '🛵', time: '08:02' });
  await showScreen(h('div.screen', {}, chat.el));
  chat.day('الصباح');
  await wait(800);
  await chat.incoming('b9it f cafe kntsnak ta tgoli li bli Wslti', { typing: 2200 });
  await wait(1200);
  chat.note('هاديك الليلة، ماكانتش عارفة بلي كان كيتسناها 🤍');
  await wait(3200);
  chat.destroy();
}
