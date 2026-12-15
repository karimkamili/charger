import { h, wait, toast } from '../ui/dom.js';
import { sfx, playVoice, stopVoices } from '../core/audio.js';
import './docsGame.css';

// Photos fall from the top. Drag each into the "Document" box before it reaches the
// "compressed" box at the bottom. Missed photos get squished and come back later: no fail.

const KINDS = [
  { id: 'paint', scene: ['🎨', '👧'], bg: ['#ffd36e', '#ff8a65'] },
  { id: 'blurry', scene: ['🧒', '🖍️'], bg: ['#a5d6a7', '#4db6ac'], blur: true, label: 'مضبّبة… ولكن زوينة' },
  { id: 'finger', scene: ['👦', '✂️'], bg: ['#90caf9', '#7986cb'], finger: true, label: 'صبع شي واحد فالكاميرا 👆' },
  { id: 'glue', scene: ['🧴', '👧'], bg: ['#f8bbd0', '#ce93d8'], glue: true, label: 'لصاق فكل بلاصة' },
  { id: 'video', scene: ['🎬'], bg: ['#37474f', '#263238'], video: true },
  { id: 'teddy', scene: ['🧸', '🧒'], bg: ['#ffe0b2', '#ffab91'] },
  { id: 'leaves', scene: ['🍂', '👦'], bg: ['#ffcc80', '#a1887f'] },
  { id: 'clay', scene: ['🟣', '👧'], bg: ['#e1bee7', '#9575cd'], label: 'عجينة على الطاولة… وعلى الحيط' },
];
const SQUISH = [
  'تضغطات! ولّات قد الطابع 😅',
  'الآيفون كلاها… غادي ترجع، ما تخافيش',
  'ولات غير مربعات 🟫🟫',
  'هادي ضاعت فيها الجودة… كتعاود تطيح',
];

function photoNode(kind, i) {
  const el = h('div.dg-photo' + (kind.blur ? '.blur' : ''), { style: { background: `linear-gradient(135deg, ${kind.bg[0]}, ${kind.bg[1]})` } },
    h('div.dg-scene', {}, ...kind.scene.map((e) => h('span', {}, e))));
  if (kind.finger) el.append(h('div.dg-finger'));
  if (kind.glue) el.append(h('div.dg-glue'), h('div.dg-glue.b'), h('div.dg-glue.c'));
  if (kind.video) el.append(h('div.dg-play', {}, '▶'), h('div.dg-dur', {}, '0:' + String(5 + (i * 7) % 50).padStart(2, '0')));
  return el;
}
export { KINDS, photoNode };

/** returns { el, done } — mount `el`, await `done` */
export function docsGame(total = 47) {
  let resolve;
  const done = new Promise((r) => (resolve = r));
  {
    const counter = h('div.dg-count', {}, h('span', {}, '📄'), h('b', {}, '0'), h('span', {}, ' / ' + total));
    const docBox = h('div.dg-doc', {}, h('div.dg-doc-icon', {}, '📁'), h('div.dg-doc-label.latin', {}, 'Document'));
    const crush = h('div.dg-crush', {}, h('span', {}, '🗜️ مضغوطة'));
    const field = h('div.dg-field');
    const help = h('div.dg-help', {},
      h('div', {}, 'جرّي كل تصويرة للصندوق'),
      h('div.latin', {}, 'Document 📁'),
      h('div', {}, 'قبل ما توصل للتحت وتتضغط 🗜️'),
      h('button.btn', { onClick: () => { sfx.tap(); help.remove(); start(); } }, 'يلاه!'));
    const root = h('div.dg', {}, h('div.dg-top', {}, counter), field, docBox, crush, help);

    let saved = 0, missed = 0, spawned = 0, running = false, last = 0, spawnT = 0;
    const queue = Array.from({ length: total }, (_, i) => i);
    const items = new Set();

    const spawn = () => {
      if (!queue.length) return;
      const idx = queue.shift();
      const kind = KINDS[(idx * 5 + 3) % KINDS.length];
      const W = field.clientWidth, docW = docBox.offsetWidth;
      const el = photoNode(kind, idx);
      el.classList.add('dg-item');
      const it = { el, kind, idx, x: 10 + Math.random() * Math.max(10, W - docW - 110), y: -100, vy: 0, drag: null, rot: (Math.random() - 0.5) * 20 };
      const speed = 70 + Math.min(70, spawned * 2.2);
      it.vy = speed * (0.85 + Math.random() * 0.3);
      el.addEventListener('pointerdown', (e) => {
        if (it.gone) return;
        e.preventDefault();
        try { el.setPointerCapture(e.pointerId); } catch {}
        const r = field.getBoundingClientRect();
        it.drag = { dx: e.clientX - r.left - it.x, dy: e.clientY - r.top - it.y };
        el.classList.add('held'); sfx.tap();
      });
      el.addEventListener('pointermove', (e) => {
        if (!it.drag) return;
        const r = field.getBoundingClientRect();
        it.x = e.clientX - r.left - it.drag.dx; it.y = e.clientY - r.top - it.drag.dy;
        docBox.classList.toggle('hot', overDoc(it));
      });
      const drop = () => {
        if (!it.drag) return;
        it.drag = null; el.classList.remove('held'); docBox.classList.remove('hot');
        if (overDoc(it)) save(it);
      };
      el.addEventListener('pointerup', drop);
      el.addEventListener('pointercancel', drop);
      field.append(el); items.add(it); spawned++;
    };

    const overDoc = (it) => {
      // use the tracked position (the DOM transform lags one frame behind the finger)
      const f = field.getBoundingClientRect(), b = docBox.getBoundingClientRect();
      const half = it.el.offsetWidth / 2;
      const cx = f.left + it.x + half, cy = f.top + it.y + half;
      return cx > b.left - 20 && cx < b.right + 20 && cy > b.top - 20 && cy < b.bottom + 20;
    };

    const save = (it) => {
      it.gone = true; items.delete(it);
      it.el.classList.add('saved');
      sfx.good();
      saved++;
      counter.querySelector('b').textContent = saved;
      docBox.classList.remove('pop'); void docBox.offsetWidth; docBox.classList.add('pop');
      if (it.kind.label && Math.random() < 0.6) floatLabel(it.kind.label, it);
      setTimeout(() => it.el.remove(), 400);
      if (saved >= total) finish();
    };

    const squish = (it) => {
      it.gone = true; items.delete(it);
      it.el.classList.add('squished');
      sfx.squish();
      playVoice('lsh', { noOverlap: true });
      toast(SQUISH[missed++ % SQUISH.length], 1400);
      queue.push(it.idx); // comes back later
      setTimeout(() => it.el.remove(), 600);
    };

    const floatLabel = (text, it) => {
      const l = h('div.dg-float', { dir: 'rtl', style: { top: it.y + 'px' } }, text);
      field.append(l);
      l.style.left = Math.max(8, Math.min(it.x, field.clientWidth - l.offsetWidth - 8)) + 'px'; setTimeout(() => l.remove(), 1300);
    };

    const loop = (t) => {
      if (!running) return;
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      spawnT -= dt;
      const onScreen = items.size;
      if (spawnT <= 0 && queue.length && onScreen < 4) {
        spawn();
        spawnT = Math.max(0.55, 1.25 - spawned * 0.018);
      }
      const floor = field.clientHeight - crush.offsetHeight - 70;
      for (const it of items) {
        if (!it.drag) it.y += it.vy * dt;
        if (!it.drag && it.y > floor) { squish(it); continue; }
        it.el.style.transform = `translate(${it.x}px, ${it.y}px) rotate(${it.drag ? 0 : it.rot}deg)`;
      }
      requestAnimationFrame(loop);
    };
    const start = () => { running = true; last = performance.now(); spawnT = 0.3; requestAnimationFrame(loop); };
    const finish = async () => {
      running = false;
      sfx.win();
      stopVoices(); playVoice('wathqa'); // she made it: all 47 photos saved
      root.append(h('div.dg-done', {}, h('div', {}, '47 / 47 📄'), h('div', {}, 'وصلو كاملين بالجودة ديالهم ✨')));
      await wait(1800);
      resolve({ missed });
    };
    return { el: root, done };
  }
}
