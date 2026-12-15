import * as THREE from 'three';
import { h, wait, showScreen, storyCard, toast } from '../ui/dom.js';
import { Chat } from '../ui/chat.js';
import { playMusic, sfx } from '../core/audio.js';
import { engine } from '../core/engine.js';
import { loadModels, instance, prefetch } from '../core/loader.js';
import { makeCharacter } from '../core/characters.js';
import { PRESETS, makeSky, makeLights } from '../scenes/env.js';
import { tileTexture, label, marker, Walker, FollowCam, dist2D, guideArrow } from '../scenes/world.js';
import './chapter4.css';

// Level 11 — "الطريق إليه": walk through Casablanca at sunset to the school gate,
// picking up memory cards on the way. (No scooter: it's impounded 😄)
const BLOCKS = ['street_block', 'urban_block', 'mixed_facade', 'balcony_facade', 'balcony_dwelling', 'tiered_dwelling', 'stucco_facade'];
const MODELS = ['wiam', 'lantern', 'storefronts', 'city_gate', 'couscous', 'bowl', 'clay_cup', 'incense_burner', ...BLOCKS];
export const FINALE_MODELS = ['wiam', 'mehdi', 'city_gate', 'stucco_facade', 'mixed_facade', 'balcony_facade', 'lantern'];
const END_Z = -84;
const MEMORIES = [
  { emo: '📸', title: '47 صورة', cap: 'كوثيقة… باش ما يتضغطوش 📁', z: -14, x: -2 },
  { emo: '🐈‍⬛', title: 'ليليث', cap: 'وحش الليل… اللي ديما كتاخد البلاصة 😼', z: -32, x: 2 },
  { emo: '🍫', title: 'البراونيز', cap: 'ريحتهم كانت كتوصل حتى للشات 🍫', z: -50, x: -1.5 },
  { emo: '🧥', title: 'الجاكيت ديال مهدي', cap: 'اللي كانت كتشم فيه الريحة ديالو 🤍', z: -67, x: 1.8 },
];

export async function level11() {
  playMusic('golden');
  await storyCard({ chapter: 'الفصل 4: الرجوع', emoji: '🌅', title: 'الطريق إليه', date: 'العشية — كازا', text: ['اليوم ماشي مهدي اللي غادي يجي…', 'وئام هي اللي غادي تمشي ليه.'] });
  await roleFlip();
  await walk();
}

/** Roles flip: this time she is the one asking for a charger. */
async function roleFlip() {
  const chat = new Chat({ name: 'Mehdi', avatar: '🛵', status: 'متصل', time: '17:20' });
  await showScreen(h('div.screen', {}, chat.el));
  prefetch(MODELS);
  chat.day('اليوم');
  await wait(500);
  chat.note('هاد المرة… الأدوار تبدلات 🔌');
  await wait(900);
  let m = await chat.playerSend('Mehdi');
  chat.deliver(m, { delivered: 300, read: 500 });
  await wait(500);
  m = await chat.playerSend('Khasni chargeur');
  await chat.deliver(m, { delivered: 400, read: 700 });
  await wait(900);
  chat.note('مهدي كيتسناها حدا باب المدرسة 🏫');
  await wait(2200);
  chat.destroy();
}

async function walk() {
  const m = await loadModels(MODELS, { text: 'كازا مع الغروب…' });
  prefetch(FINALE_MODELS);
  const p = { ...PRESETS.golden, sunDir: [0.15, 0.1, -1] };
  const scene = new THREE.Scene();
  scene.add(makeSky(p)); makeLights(scene, p);
  scene.fog = new THREE.Fog(p.fog, 40, 220);

  const pave = new THREE.Mesh(new THREE.PlaneGeometry(22, 130), new THREE.MeshStandardMaterial({ map: tileTexture({ a: '#d9b68e', b: '#cfa87e', line: '#a8825e', repeat: 1 }), roughness: 0.9 }));
  pave.material.map.repeat.set(10, 60);
  pave.rotation.x = -Math.PI / 2; pave.position.z = -45; scene.add(pave);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(5, 130), new THREE.MeshStandardMaterial({ color: '#5a4a52', roughness: 0.85 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -45); scene.add(road);

  let seed = 11; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (const side of [-1, 1]) {
    let z = 8, i = side > 0 ? 2 : 0;
    while (z > END_Z - 12 && i < 200) {
      const key = i % 5 === 3 ? 'storefronts' : BLOCKS[i % BLOCKS.length]; i++;
      if (!m[key]) continue;
      const b = instance(m[key], { height: 10 + rnd() * 5 });
      const len = b.userData.size.x, depth = b.userData.size.z;
      b.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      z -= len / 2; b.position.set(side * (7 + depth / 2), 0, z); scene.add(b);
      z -= len / 2 + 0.3;
    }
  }
  // lanterns (already lit, the sun is setting)
  if (m.lantern) for (let z = -10; z > END_Z; z -= 18) {
    const x = (Math.abs(z) / 18) % 2 < 1 ? -4.4 : 4.4;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.4, 6), new THREE.MeshStandardMaterial({ color: '#2b2230' }));
    pole.position.set(x, 1.7, z); scene.add(pole);
    const l = instance(m.lantern, { height: 0.7 }); l.position.set(x, 3.35, z); scene.add(l);
    const glow = new THREE.PointLight('#ffb867', 6, 8, 1.5); glow.position.set(x, 3.3, z); scene.add(glow);
  }
  // little café terraces on the pavement: couscous, a bowl, mint tea, incense
  const wood = new THREE.MeshStandardMaterial({ color: '#7a4e32', roughness: 0.8 });
  const cloth = new THREE.MeshStandardMaterial({ color: '#c8443c', roughness: 0.9 });
  const terrace = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 20), cloth); top.position.y = 0.72; g.add(top);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.7, 8), wood); leg.position.y = 0.35; g.add(leg);
    for (const a of [0.4, 0.4 + Math.PI]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.45, 12), wood); st.position.set(Math.cos(a) * 0.95, 0.225, Math.sin(a) * 0.95); g.add(st); }
    const put = (key, opts, px, pz) => { if (!m[key]) return; const o = instance(m[key], opts); o.position.set(px, 0.75, pz); g.add(o); };
    put('couscous', { width: 0.42 }, 0, 0);
    put('bowl', { width: 0.2 }, 0.32, 0.2);
    put('clay_cup', { height: 0.14 }, -0.3, 0.22);
    put('clay_cup', { height: 0.14 }, -0.2, -0.32);
    put('incense_burner', { height: 0.3 }, 0.25, -0.28);
    scene.add(g);
  };
  terrace(-4.9, -5.5); terrace(4.9, -41); terrace(-4.9, -58);

  // the school gate at the end of the street
  if (m.city_gate) { const gate = instance(m.city_gate, { height: 9 }); gate.position.set(0, 0, END_Z - 6); scene.add(gate); }
  const schoolSign = label('المدرسة 🏫', { size: 1.4, bg: 'rgba(30,90,60,.85)' }); schoolSign.position.set(0, 6.2, END_Z - 5); scene.add(schoolSign);
  const goal = marker('#ffd36e', 1.4); goal.position.set(0, 0.04, END_Z); scene.add(goal);

  // memory cards: floating emoji + ring
  const cards = MEMORIES.map((c) => {
    const s = label(c.emo, { size: 1.6, bg: 'rgba(255,255,255,.85)' }); s.position.set(c.x, 1.4, c.z); scene.add(s);
    const ring = marker('#ff8fb1', 0.8); ring.position.set(c.x, 0.04, c.z); scene.add(ring);
    return { ...c, sprite: s, ring, got: false };
  });

  const wiam = makeCharacter(m.wiam, 'wiam'); scene.add(wiam.obj);
  wiam.obj.position.set(0, 0, 2); wiam.obj.rotation.y = Math.PI;
  const arrow = guideArrow(); scene.add(arrow);
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 500);

  const counter = h('div.objective', { dir: 'ltr' }, `🤍 0 / ${MEMORIES.length}`);
  const objective = h('div.objective', {}, 'مشي للمدرسة… وجمعي الذكريات');
  const hint = h('div.hint-bottom', {}, 'ضغطي فين بغيتي تمشي 👆');
  const screen = h('div.screen.level3d', {}, h('div.hud-top', {}, objective, counter), hint);
  await showScreen(screen);

  const walker = new Walker(wiam, camera, screen, { speed: 3.4, bounds: { minX: -5.5, maxX: 5.5, minZ: END_Z - 1, maxZ: 4 } });
  walker.onTap = () => hint.remove();
  const cam = new FollowCam(camera, new THREE.Vector3(0, 2.9, 6.2), 2.0);
  cam.snap(wiam.obj.position);

  let got = 0, paused = false, done = false;
  let resolveDone; const finished = new Promise((r) => (resolveDone = r));
  if (import.meta.env.DEV) window.__lvl = { walker, wiam, cards };

  const showMemory = async (c) => {
    paused = true; walker.enabled = false; walker.target = null; sfx.badge();
    const card = h('div.l11-mem', {}, h('div.l11-mem-card', {}, h('div.l11-mem-emo', {}, c.emo), h('div.l11-mem-t', {}, c.title), h('div.l11-mem-c', {}, c.cap)));
    screen.append(card);
    await wait(900);
    await new Promise((r) => card.addEventListener('pointerdown', r, { once: true }));
    sfx.tap(); card.classList.add('out'); await wait(300); card.remove();
    walker.enabled = true; paused = false;
  };

  engine.run(scene, camera, (dt, t) => {
    walker.update(dt);
    cam.update(wiam.obj.position, dt);
    goal.userData.tick(t);
    const next = cards.find((c) => !c.got);
    arrow.userData.point(wiam.obj.position, next || { x: 0, z: END_Z }, t);
    for (const c of cards) {
      if (c.got) continue;
      c.ring.userData.tick(t); c.sprite.position.y = 1.4 + Math.sin(t * 2.5 + c.z) * 0.12;
      if (!paused && dist2D(wiam.obj.position, c) < 1.3) {
        c.got = true; c.sprite.visible = c.ring.visible = false; got++;
        counter.textContent = `🤍 ${got} / ${MEMORIES.length}`;
        showMemory(c);
      }
    }
    if (!done && !paused && wiam.obj.position.z < END_Z + 1.5) {
      if (got < MEMORIES.length) {
        if (!walker._nag) { walker._nag = true; toast('باقي شي ذكريات فالطريق 🤍', 1600); setTimeout(() => (walker._nag = false), 2500); }
        return;
      }
      done = true; walker.enabled = false; walker.target = null; sfx.win();
      objective.textContent = 'وصلتي 🏫';
      toast('حتى موتور ما كاين… محجوز 😄🛵', 2200);
      setTimeout(resolveDone, 2400);
    }
  });
  await finished;
  walker.dispose();
  engine.stop();
}
