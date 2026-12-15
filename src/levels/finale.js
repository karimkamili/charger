import * as THREE from 'three';
import { h, wait, showScreen, storyCard } from '../ui/dom.js';
import { Chat } from '../ui/chat.js';
import { playMusic, sfx } from '../core/audio.js';
import { engine } from '../core/engine.js';
import { loadModels, instance } from '../core/loader.js';
import { makeCharacter, silhouette } from '../core/characters.js';
import { PRESETS, makeSky, makeLights } from '../scenes/env.js';
import { tileTexture, label, anchor } from '../scenes/world.js';
import { KINDS, photoNode } from './docsGame.js';
import { FINALE_MODELS } from './level11.js';
import { PHONE_NUMBER, FINAL_MESSAGE } from '../config.js';
import './chapter4.css';

// Final scene — the school gate at sunset (no mosque in this shot).
// Jacket, his line, hold-to-hug, a kiss to choose, then 👍 → ❤️ and "جاوبي مهدي".
const STAMMER = ['أ… أ… أنا…', 'ش… شنو كنت غادي نقول؟ 😳', 'ك… كنتلف 🙈'];

export async function finale() {
  playMusic('golden');
  await storyCard({ emoji: '🏫', title: 'باب المدرسة', date: 'مع الغروب', text: ['مهدي كيتسناها… على رجليه.'] });
  await gateScene();
  await lastChat();
  await answerButton();
}

async function gateScene() {
  const m = await loadModels(FINALE_MODELS, { text: 'باب المدرسة…' });
  const p = { ...PRESETS.golden, sunDir: [0.04, 0.07, -1] };
  const scene = new THREE.Scene();
  scene.add(makeSky(p));
  const sun = makeLights(scene, p);
  let hemi; scene.traverse((o) => { if (o.isHemisphereLight) hemi = o; });
  scene.fog = new THREE.Fog(p.fog, 30, 160);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), new THREE.MeshStandardMaterial({ map: tileTexture({ a: '#d6b28a', b: '#caa47b', line: '#a5805c', repeat: 1 }), roughness: 0.9 }));
  ground.material.map.repeat.set(50, 34);
  ground.rotation.x = -Math.PI / 2; ground.position.z = -20; scene.add(ground);
  // the school wall, with its gate; low enough that the sun still sets above it
  const WALL_Z = -18, GATE_X = -5.5;
  let gw = 7;
  if (m.city_gate) { const g = instance(m.city_gate, { height: 8 }); gw = g.userData.size.x; g.position.set(GATE_X, 0, WALL_Z); scene.add(g); }
  const wallMat = new THREE.MeshStandardMaterial({ color: '#efdcc4', roughness: 1 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#2f7a64', roughness: 0.8 });
  for (const [a, b] of [[-60, GATE_X - gw / 2 + 0.3], [GATE_X + gw / 2 - 0.3, 60]]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(b - a, 2.4, 0.5), wallMat); w.position.set((a + b) / 2, 1.2, WALL_Z); scene.add(w);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.18, 0.7), capMat); cap.position.set((a + b) / 2, 2.45, WALL_Z); scene.add(cap);
  }
  const side = [['stucco_facade', -16, -26, 0.15], ['mixed_facade', 15, -27, -0.2], ['balcony_facade', 27, -30, -0.3]];
  for (const [k, x, z, r] of side) if (m[k]) { const b = instance(m[k], { height: 12 }); b.position.set(x, 0, z); b.rotation.y = r; scene.add(b); }
  if (m.lantern) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.4, 6), new THREE.MeshStandardMaterial({ color: '#2b2230' }));
    pole.position.set(-2.6, 1.7, -4.5); scene.add(pole);
    const l = instance(m.lantern, { height: 0.7 }); l.position.set(-2.6, 3.35, -4.5); scene.add(l);
  }

  const mehdi = makeCharacter(m.mehdi, 'mehdi'); mehdi.obj.position.set(-0.75, 0, 0); mehdi.obj.rotation.y = Math.PI / 2; scene.add(mehdi.obj);
  const wiam = makeCharacter(m.wiam, 'wiam'); wiam.obj.position.set(4.2, 0, 0.3); wiam.obj.rotation.y = -Math.PI / 2; scene.add(wiam.obj);
  wiam.hugLift = 0.35; mehdi.hugLift = -0.3; // her arms around his shoulders, his around her waist

  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 1200);
  const camPos = new THREE.Vector3(0, 1.6, 6.2), camLook = new THREE.Vector3(0, 1.35, 0);
  const camTarget = { pos: camPos.clone(), look: camLook.clone() };
  const look = new THREE.Vector3();
  const frame = () => {
    const portrait = innerHeight > innerWidth;
    camera.fov = portrait ? 58 : 42; camera.updateProjectionMatrix();
  };

  const bubble = h('div.anchor', {});
  const pin = anchor(bubble, mehdi.obj, camera, 1.95);
  const say = h('div.fin-say');
  const screen = h('div.screen.level3d.fin', {}, bubble, say);
  await showScreen(screen);

  let wiamTarget = 0.78, walkSpeed = 0, hugP = 0;
  const half = () => 0.78 - hugP * 0.62; // half the gap between them
  engine.run(scene, camera, (dt) => {
    frame();
    camPos.lerp(camTarget.pos, Math.min(1, dt * 1.5)); camLook.lerp(camTarget.look, Math.min(1, dt * 1.5));
    camera.position.copy(camPos); look.copy(camLook); camera.lookAt(look);
    // Wiam walks in, then the hug brings them together
    const wx = wiamTarget != null ? wiamTarget : half();
    const dx = wx - wiam.obj.position.x;
    walkSpeed = Math.abs(dx) > 0.03 ? Math.min(2.2, Math.abs(dx) * 3) : 0;
    wiam.obj.position.x += Math.sign(dx) * Math.min(Math.abs(dx), walkSpeed * dt);
    if (wiamTarget == null) mehdi.obj.position.x = -half() - 0.02;
    const hugW = Math.max(0, (hugP - 0.55) / 0.45);
    wiam.hug = mehdi.hug = hugW;
    wiam.update(dt, walkSpeed); mehdi.update(dt, 0);
    pin();
  });

  const speak = async (lines, ms = 3200) => {
    say.innerHTML = '';
    say.append(...[].concat(lines).map((l) => h('div', { dir: /[A-Za-z]/.test(l) && !/[؀-ۿ]/.test(l) ? 'ltr' : 'rtl' }, l)));
    say.classList.add('on');
    await wait(ms);
    say.classList.remove('on');
    await wait(400);
  };
  const tapToGo = async () => {
    const hint = h('div.fin-tap', {}, 'اضغطي باش تكمّلي');
    screen.append(hint);
    await new Promise((r) => screen.addEventListener('pointerdown', r, { once: true }));
    sfx.tap(); hint.remove();
  };

  await wait(3200); // she arrives
  // the jacket
  await speak(['🧥', 'باش ما تبرديش… وباش تبقى ريحتي معاك.'], 3800);
  const jacket = h('div.fin-jacket', {}, '🧥');
  screen.append(jacket);
  sfx.whoosh();
  await wait(1300);
  jacket.remove();
  // his one line (Arabic and Latin on separate lines)
  await speak(['حتى أنا كنت كنبرد ملي كنتقلق… سمحي ليا.', 'You are my details.'], 4600);
  await tapToGo();

  // ── hold to hug ──
  playMusic('tender');
  wiamTarget = null;
  const fill = h('div.fin-hold-fill');
  const holdBtn = h('button.fin-hold', {}, h('div.fin-hold-ring', {}, fill), h('span', {}, '🤗'), h('small', {}, 'بقاي ضاغطة باش تعنقيه'));
  screen.append(holdBtn);
  let holding = false;
  const on = (e) => { e.preventDefault(); holding = true; holdBtn.classList.add('held'); };
  const off = () => { holding = false; holdBtn.classList.remove('held'); };
  holdBtn.addEventListener('pointerdown', on);
  holdBtn.addEventListener('pointerup', off); holdBtn.addEventListener('pointerleave', off); holdBtn.addEventListener('pointercancel', off);
  if (import.meta.env.DEV) window.__lvl = { hold: (v = true) => (holding = v), get hug() { return hugP; } };
  await new Promise((resolve) => {
    let last = performance.now(), beat = 0;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      hugP = Math.max(0, Math.min(1, hugP + (holding ? dt * 0.33 : -dt * 0.12)));
      fill.style.setProperty('--p', hugP.toFixed(3));
      beat -= dt; if (holding && beat <= 0) { beat = 0.5 - hugP * 0.25; sfx.heart(); }
      camTarget.pos.set(0, 1.6 - hugP * 0.1, 6.2 - hugP * 2.2); camTarget.look.set(0, 1.35, 0);
      if (hugP >= 1) { resolve(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  holdBtn.remove();
  sfx.win();
  confetti(screen);
  await wait(4200);

  // ── the kiss ──
  const pick = h('div.fin-kiss', {},
    h('div.fin-kiss-q', {}, 'اختاري…'),
    h('div.fin-kiss-row', {},
      h('button.fin-heart', { 'data-k': '0' }, h('span', {}, '💛'), h('small', {}, 'قبلة الأمان')),
      h('button.fin-heart', { 'data-k': '1' }, h('span', {}, '💗'), h('small', {}, 'قبلة الخجل 😳')),
      h('button.fin-heart', { 'data-k': '2' }, h('span', {}, '💋'), h('small', {}, ' '))));
  screen.append(pick);
  const k = await new Promise((r) => pick.addEventListener('click', (e) => { const b = e.target.closest('.fin-heart'); if (b) r(Number(b.dataset.k)); }));
  sfx.heart(); pick.remove();

  const heartAt = (y) => { const s = label('❤️', { size: 0.9, bg: 'rgba(0,0,0,0)' }); s.position.set((wiam.obj.position.x + mehdi.obj.position.x) / 2, y, 0.2); scene.add(s); return s; };
  if (k === 0) { // forehead
    camTarget.pos.set(0, 1.65, 3.2); camTarget.look.set(0, 1.55, 0);
    await wait(1200); const s = heartAt(1.75); await wait(2400); scene.remove(s);
  } else if (k === 1) { // cheek
    camTarget.pos.set(0.4, 1.6, 3.0); camTarget.look.set(0, 1.5, 0);
    await wait(1200); const s = heartAt(1.55); await wait(2400); scene.remove(s);
  } else { // 💋 — the camera moves in, the light fades to silhouettes against the sunset
    camTarget.pos.set(0, 1.62, 2.4); camTarget.look.set(0, 1.58, -2);
    const veil = h('div.fin-veil'); screen.append(veil);
    await wait(1400);
    silhouette(wiam, true); silhouette(mehdi, true);
    const sun0 = sun.intensity, hemi0 = hemi?.intensity ?? 1;
    for (let i = 0; i <= 30; i++) { sun.intensity = sun0 * (1 - i / 30); if (hemi) hemi.intensity = hemi0 * (1 - i / 36); await wait(40); }
    const s = heartAt(1.72);
    await wait(4200);
    veil.classList.add('on'); await wait(1400);
    scene.remove(s); silhouette(wiam, false); silhouette(mehdi, false);
    sun.intensity = sun0; if (hemi) hemi.intensity = hemi0;
    camTarget.pos.set(0, 1.6, 4.2); camTarget.look.set(0, 1.35, 0);
    veil.classList.remove('on'); await wait(1200); veil.remove();
  }
  // whatever she picked: Mehdi blushes and stammers
  camTarget.pos.set(-0.6, 1.65, 3.4); camTarget.look.set(-0.4, 1.5, 0);
  for (const line of STAMMER) {
    bubble.innerHTML = ''; bubble.append(h('div.speech.fin-blush', {}, line)); sfx.tap();
    await wait(1500);
  }
  bubble.innerHTML = '';
  await wait(600);
  engine.stop();
}

/** 47 photos and little hearts fly around like confetti. */
function confetti(host) {
  const box = h('div.fin-confetti'); host.append(box);
  for (let i = 0; i < 47; i++) {
    const ph = photoNode(KINDS[i % KINDS.length], i);
    ph.classList.add('fin-photo');
    const sx = Math.random() * 100, dx = (Math.random() - 0.5) * 60;
    ph.style.cssText += `;left:${sx}%;--dx:${dx}vw;--r:${(Math.random() - 0.5) * 720}deg;animation-delay:${Math.random() * 1.6}s;animation-duration:${2.6 + Math.random() * 1.8}s`;
    box.append(ph);
  }
  for (let i = 0; i < 24; i++) {
    const ht = h('div.fin-heart-c', {}, ['❤️', '💗', '🤍'][i % 3]);
    ht.style.cssText = `left:${Math.random() * 100}%;--dx:${(Math.random() - 0.5) * 30}vw;animation-delay:${Math.random() * 2}s;animation-duration:${3 + Math.random() * 2}s`;
    box.append(ht);
  }
  setTimeout(() => box.remove(), 6500);
}

/** Their real last exchange; the 👍 slowly turns into ❤️ and the snow melts. */
async function lastChat() {
  const chat = new Chat({ name: 'Mehdi', avatar: '🛵', status: 'متصل', time: '23:58' });
  chat.setFrost(1);
  await showScreen(h('div.screen', {}, chat.el));
  chat.day('آخر ميساج');
  await wait(900);
  chat.text(true, 'Okay as u want', { ticks: 3 });
  await wait(1100);
  const thumb = chat.sticker(false, '👍');
  await wait(2200);
  const st = thumb.querySelector('.chat-sticker');
  st.classList.add('fin-morph');
  setTimeout(() => { st.textContent = '❤️'; sfx.heart(); }, 1400);
  await chat.melt(4000);
  await wait(1800);
  chat.destroy();
}

/** The big button: opens WhatsApp to Mehdi. Resolves when she goes to the credits. */
function answerButton() {
  return new Promise(async (resolve) => {
    playMusic('golden');
    // two short questions; whatever she writes goes into the WhatsApp message (she can still edit it there)
    const q1 = h('textarea.fin-q', { rows: '2', dir: 'auto', placeholder: 'كيف جاتك اللعبة اللي صاوب ليك؟ 🎮' });
    const q2 = h('textarea.fin-q', { rows: '2', dir: 'auto', placeholder: 'شنو أكثر حاجة عجباتك؟ 💗' });
    const link = h('a.btn.fin-answer', { target: '_blank', rel: 'noopener', onClick: () => sfx.send() }, 'جاوبي مهدي');
    const update = () => {
      const parts = [FINAL_MESSAGE];
      if (q1.value.trim()) parts.push('🎮 ' + q1.value.trim());
      if (q2.value.trim()) parts.push('💗 ' + q2.value.trim());
      link.href = `https://wa.me/${PHONE_NUMBER}?text=${encodeURIComponent(parts.join('\n\n'))}`;
    };
    q1.addEventListener('input', update); q2.addEventListener('input', update); update();
    const el = h('div.screen.fin-end', {},
      h('div.fin-end-heart', {}, '❤️'),
      h('div.fin-ask', {}, 'عبّري لمهدي…'),
      q1, q2,
      link,
      h('button.btn.ghost.fin-credits', { onClick: () => { sfx.tap(); resolve(); } }, 'الاعتمادات'));
    await showScreen(el);
  });
}
