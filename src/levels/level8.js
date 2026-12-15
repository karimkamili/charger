import { h, wait, showScreen, storyCard } from '../ui/dom.js';
import { playMusic, sfx, startRain, stopRain } from '../core/audio.js';
import './chapter3.css';

// Level 8 — "Okay as u want": no challenge. Rain on a Casablanca rooftop, letters falling
// off the keyboard, then five short, quiet days.
const KEYS = ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ئ', 'ء', 'ؤ', 'ر', 'ى', 'ة', 'و', 'ز', 'ظ', 'د'];
const DAYS = [
  { scene: 'gate', cap: 'باب المدرسة… بلا موتور' },
  { scene: 'hall', cap: 'الكولوار… طويل كتر من العادة' },
  { scene: 'away', cap: 'تلاقاو… وكل واحد شاف لجهة' },
  { scene: 'cups', cap: 'جوج كيسان… بعاد على بعضياتهم' },
  { scene: 'phone', cap: 'والتليفون… ساكت' },
];

export async function level8() {
  playMusic('sad');
  await storyCard({ chapter: 'الفصل 3: الخصام', emoji: '🌧️', title: 'Okay as u want', date: 'الليل — فوق السطح', text: ['كازا كتشتي.'] });
  startRain(0.2);
  const canvas = h('canvas.l8-rain');
  const screen = h('div.screen.l8', {}, canvas);
  await showScreen(screen);
  const stopRoof = rooftop(canvas);
  await wait(3500);

  // ── she tries to type; the letters fall off ──
  const draft = h('div.l8-draft', {}, h('span.l8-caret'));
  const kb = h('div.l8-kb', {}, draft, h('div.l8-keys', {}, ...KEYS.map((k) => h('button.l8-key', {}, k))));
  const hint = h('div.l8-hint', {}, 'كتبي ليه…');
  screen.append(hint, kb);
  requestAnimationFrame(() => kb.classList.add('up'));
  let fallen = 0;
  await new Promise((resolve) => {
    const fall = (key) => {
      if (key.classList.contains('gone')) return;
      key.classList.add('gone');
      key.style.setProperty('--dx', ((Math.random() - 0.5) * 120).toFixed(0) + 'px');
      key.style.setProperty('--rot', ((Math.random() - 0.5) * 540).toFixed(0) + 'deg');
      sfx.drop(); fallen++;
      if (fallen === 4) hint.textContent = 'الحروف ما بغاوش يتكتبو…';
      if (fallen >= 9) resolve();
    };
    kb.addEventListener('pointerdown', (e) => { const k = e.target.closest('.l8-key'); if (k) fall(k); });
    // a non-gamer who doesn't tap still moves on: letters slip off by themselves
    const auto = setInterval(() => {
      if (fallen >= 9) { clearInterval(auto); return; }
      const left = [...kb.querySelectorAll('.l8-key:not(.gone)')];
      if (left.length) fall(left[Math.floor(Math.random() * left.length)]);
    }, 1400);
  });
  // the rest slide off too
  for (const k of kb.querySelectorAll('.l8-key:not(.gone)')) { k.classList.add('gone'); k.style.setProperty('--dx', ((Math.random() - 0.5) * 120) + 'px'); k.style.setProperty('--rot', ((Math.random() - 0.5) * 540) + 'deg'); await wait(40); }
  await wait(1600);
  kb.classList.remove('up'); hint.remove();
  await wait(2200);
  stopRoof();

  // ── five quiet days ──
  for (let i = 0; i < DAYS.length; i++) await dayScene(i + 1, DAYS[i]);
  stopRain(2.5);
  await wait(800);
}

function dayScene(n, { scene, cap }) {
  return new Promise((resolve) => {
    const art = {
      gate: () => [h('div.l8-arch'), h('div.l8-spot', {}, h('span', {}, '🛵'))],
      hall: () => [h('div.l8-hall', {}, h('i.cl'), h('i.fl'), h('i.lw'), h('i.rw'), h('i.end')), h('div.l8-fig.a', {}, '🧍‍♀️'), h('div.l8-fig.b', {}, '🧍‍♂️')],
      away: () => [h('div.l8-away', {}, h('span.flip', {}, '🙎‍♀️'), h('span', {}, '🙎‍♂️'))],
      cups: () => [h('div.l8-table'), h('div.l8-cup.a', {}, '☕'), h('div.l8-cup.b', {}, '☕')],
      phone: () => [h('div.l8-phone', {}, h('div.l8-phone-t', {}, 'لا رسائل جديدة'))],
    }[scene]();
    const el = h('div.screen.l8-day', {}, h('div.l8-dayn', {}, `النهار ${n}`), h('div.l8-art', {}, ...art), h('div.l8-cap', {}, cap), h('div.l8-drizzle'));
    showScreen(el);
    let done = false;
    const go = () => { if (done) return; done = true; resolve(); };
    setTimeout(() => el.addEventListener('pointerup', go), 900);
    setTimeout(go, 3800);
  });
}

/** Painted night rooftop: Casablanca roofs (water tanks, dishes), rain, ripples, her silhouette. */
function rooftop(canvas) {
  const g = canvas.getContext('2d');
  let w = 0, hh = 0, raf = 0, alive = true;
  const drops = [], ripples = [];
  let roofs = [];
  const build = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; hh = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = hh * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    roofs = []; let x = -10, s = 7;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    while (x < w + 10) { const bw = 40 + rnd() * 70; roofs.push({ x, w: bw, h: hh * (0.12 + rnd() * 0.18), tank: rnd() < 0.5, dish: rnd() < 0.4, win: rnd() }); x += bw; }
  };
  build();
  const onResize = () => build();
  addEventListener('resize', onResize);
  const draw = (t) => {
    if (!alive) return;
    raf = requestAnimationFrame(draw);
    const ground = hh * 0.72;
    // sky
    const sky = g.createLinearGradient(0, 0, 0, ground);
    sky.addColorStop(0, '#070b18'); sky.addColorStop(0.7, '#17233f'); sky.addColorStop(1, '#2b3c5e');
    g.fillStyle = sky; g.fillRect(0, 0, w, hh);
    // far roofs
    for (const r of roofs) {
      const top = ground - r.h;
      g.fillStyle = '#121a2e'; g.fillRect(r.x, top, r.w + 1, r.h);
      if (r.tank) { g.fillRect(r.x + r.w * 0.2, top - 14, 16, 14); g.fillRect(r.x + r.w * 0.2 + 3, top - 18, 10, 4); }
      if (r.dish) { g.beginPath(); g.arc(r.x + r.w * 0.7, top - 6, 7, Math.PI * 0.9, Math.PI * 1.9); g.fill(); }
      g.fillStyle = 'rgba(255,200,120,.55)';
      for (let k = 0; k < 3; k++) if ((r.win * 10 + k * 3.7) % 3 < 1) g.fillRect(r.x + 8 + k * 14, top + 12 + (k % 2) * 16, 6, 8);
    }
    // her rooftop + parapet
    g.fillStyle = '#1d2740'; g.fillRect(0, ground, w, hh - ground);
    g.fillStyle = '#26324f'; g.fillRect(0, ground - 18, w, 18);
    // puddle sheen
    g.fillStyle = 'rgba(140,170,220,.12)'; g.beginPath(); g.ellipse(w * 0.35, hh * 0.86, w * 0.25, 10, 0, 0, 6.3); g.fill();
    // her: seated silhouette with a phone glow
    const cx = w * 0.62, cy = ground + 4;
    const glow = g.createRadialGradient(cx - 12, cy - 22, 2, cx - 12, cy - 22, 40);
    glow.addColorStop(0, 'rgba(160,200,255,.45)'); glow.addColorStop(1, 'rgba(160,200,255,0)');
    g.fillStyle = glow; g.fillRect(cx - 60, cy - 70, 100, 100);
    g.fillStyle = '#0a0e1a';
    g.beginPath(); g.arc(cx, cy - 52, 10, 0, 6.3); g.fill(); // head
    g.beginPath(); g.moveTo(cx - 9, cy - 46); g.quadraticCurveTo(cx + 14, cy - 40, cx + 6, cy - 20); g.lineTo(cx + 2, cy - 4); g.lineTo(cx - 14, cy - 4); g.quadraticCurveTo(cx - 18, cy - 30, cx - 9, cy - 46); g.fill(); // body
    g.fillRect(cx - 30, cy - 8, 30, 8); // legs
    g.fillStyle = '#bcd6ff'; g.fillRect(cx - 16, cy - 26, 4, 7); // phone
    // rain
    while (drops.length < 140) drops.push({ x: Math.random() * w * 1.2, y: Math.random() * -hh, v: 520 + Math.random() * 260, l: 10 + Math.random() * 12 });
    g.strokeStyle = 'rgba(190,210,255,.35)'; g.lineWidth = 1; g.beginPath();
    for (const d of drops) {
      d.y += d.v / 60; d.x -= d.v / 60 * 0.12;
      g.moveTo(d.x, d.y); g.lineTo(d.x + d.l * 0.12, d.y - d.l);
      if (d.y > ground + Math.random() * (hh - ground)) {
        if (ripples.length < 30 && d.y > ground) ripples.push({ x: d.x, y: d.y, r: 1, a: 0.5 });
        d.y = -10 - Math.random() * 60; d.x = Math.random() * w * 1.2;
      }
    }
    g.stroke();
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]; r.r += 0.6; r.a -= 0.015;
      if (r.a <= 0) { ripples.splice(i, 1); continue; }
      g.strokeStyle = `rgba(180,200,240,${r.a})`; g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, 6.3); g.stroke();
    }
  };
  raf = requestAnimationFrame(draw);
  return () => { alive = false; cancelAnimationFrame(raf); removeEventListener('resize', onResize); };
}
