import { h, wait, showScreen, storyCard, toast } from '../ui/dom.js';
import { Chat } from '../ui/chat.js';
import { playMusic, sfx } from '../core/audio.js';
import './level3.css';

// Level 3 — "ليليث، وحش الليل": tap Lilith away from the food and the pillow
// while answering Mehdi in time. Only stickers are exchanged during the challenge;
// the one real line arrives at the end.
const NEED = 6;
const STICKERS_IN = ['😂', '🥰', '👀', '🤭', '😘', '🙈', '😂'];
const REPLIES = ['❤️', '😂', '🥰', '🙈'];
const MEOW = ['مياو!! 😾', 'ممنوع! 🙅‍♀️', 'سيري تنعسي فبلاصتك!', 'ليليث!!! 😤'];
const STOLE_FOOD = ['ليليث كلات طرف 🍝😼', 'الماكلة ديالي!! 😩', 'وحش الليل ضرب ضربتو 😹'];
const STOLE_BED = ['ليليث خدات البلاصة ديالك 😼💤', 'ناعسة فالمخدة… كالعادة 😹'];

export async function level3() {
  playMusic('tender');
  await storyCard({ chapter: 'الفصل 2: الفرح', emoji: '🥰', title: 'ليليث، وحش الليل', date: 'الليل — بيت وئام', text: ['وئام كتهضر مع مهدي…', 'وليليث باغا الماكلة ديالها… والبلاصة ديالها.'] });

  const chat = new Chat({ name: 'Mehdi', avatar: '🛵', time: '23:12', compact: true });
  const lilith = h('div.l3-cat', {}, h('span.l3-cat-face', {}, '🐈‍⬛'));
  const bubble = h('div.l3-bubble');
  const plate = h('div.l3-plate', {}, '🍝');
  const pillow = h('div.l3-pillow');
  const score = h('div.l3-score', {}, `💬 0 / ${NEED}`);
  const room = h('div.l3-room', {},
    h('div.l3-window', {}, h('span.l3-moon', {}, '🌙'), h('i.s1'), h('i.s2'), h('i.s3')),
    h('div.l3-lamp'),
    h('div.l3-table', {}, plate),
    h('div.l3-bed', {}, pillow, h('div.l3-blanket')),
    h('div.l3-wiam', {}, '📱'),
    lilith, bubble, score);
  const screen = h('div.screen.l3', {}, room, h('div.l3-chat', {}, chat.el));
  await showScreen(screen);
  chat.day('اليوم');

  // ── Lilith AI ──
  const R = () => room.getBoundingClientRect();
  const cat = { x: 0, y: 0, tx: 0, ty: 0, target: null, sleeping: 0, eating: 0, speed: 36, cooldown: 1.5 };
  const home = () => { const r = R(); cat.x = r.width * 0.5; cat.y = r.height * 0.86; };
  home();
  const spots = () => {
    const r = R(), pr = plate.getBoundingClientRect(), pi = pillow.getBoundingClientRect();
    return {
      food: { x: pr.left - r.left + pr.width / 2, y: pr.top - r.top + pr.height / 2 },
      bed: { x: pi.left - r.left + pi.width / 2, y: pi.top - r.top + pi.height / 2 },
    };
  };
  const say = (text) => {
    bubble.textContent = text; bubble.style.left = cat.x + 'px'; bubble.style.top = (cat.y - 70) + 'px';
    bubble.classList.remove('show'); void bubble.offsetWidth; bubble.classList.add('show');
  };
  let shoo = 0;
  lilith.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (cat.sleeping > 0) { cat.sleeping--; lilith.classList.add('shake'); setTimeout(() => lilith.classList.remove('shake'), 300); sfx.tap(); if (cat.sleeping > 0) { say('💤…'); return; } }
    sfx.squish();
    say(MEOW[shoo++ % MEOW.length]);
    cat.target = null; cat.eating = 0; cat.cooldown = 1.2 + Math.random();
    lilith.classList.remove('asleep');
    // jump back towards the floor, away from the spots
    const r = R(); cat.x = r.width * (0.3 + Math.random() * 0.4); cat.y = r.height * 0.88;
    lilith.classList.add('jump'); setTimeout(() => lilith.classList.remove('jump'), 400);
  });

  let running = true, last = performance.now();
  let stolen = 0;
  const loop = (t) => {
    if (!running) return;
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (cat.sleeping > 0) { /* stays until tapped */ }
    else if (cat.eating > 0) {
      cat.eating -= dt;
      if (cat.eating <= 0) { cat.target = null; cat.cooldown = 1; }
    } else if (!cat.target) {
      cat.cooldown -= dt;
      if (cat.cooldown <= 0) { cat.target = Math.random() < 0.55 ? 'food' : 'bed'; cat.speed = 34 + Math.random() * 22; }
    } else {
      const s = spots()[cat.target];
      const dx = s.x - cat.x, dy = s.y - cat.y, d = Math.hypot(dx, dy);
      lilith.classList.toggle('flip', dx > 0);
      if (d < 8) {
        stolen++;
        if (cat.target === 'food') { cat.eating = 2.2; plate.classList.add('nom'); setTimeout(() => plate.classList.remove('nom'), 600); toast(STOLE_FOOD[stolen % STOLE_FOOD.length], 1500); sfx.bad(); }
        else { cat.sleeping = 3; lilith.classList.add('asleep'); toast(STOLE_BED[stolen % STOLE_BED.length], 1500); sfx.bad(); }
        cat.target = null;
      } else { const st = Math.min(d, cat.speed * dt); cat.x += dx / d * st; cat.y += dy / d * st; }
    }
    lilith.style.transform = `translate(${cat.x}px, ${cat.y}px) translate(-50%, -80%)`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // ── conversation: answer each sticker in time ──
  await wait(1500);
  let answered = 0, i = 0;
  while (answered < NEED) {
    await chat.incoming(STICKERS_IN[i++ % STICKERS_IN.length], { typing: 700 + Math.random() * 700, sticker: true });
    const timer = h('div.l3-timer', {}, h('div'));
    chat.tray.before(timer);
    const limit = 7000;
    const pick = chat.choose(REPLIES);
    const timeout = wait(limit).then(() => -1);
    timer.firstChild.style.animationDuration = limit + 'ms';
    const choice = await Promise.race([pick, timeout]);
    timer.remove();
    if (choice >= 0) {
      const m = chat.sticker(true, REPLIES[choice], { ticks: 1 });
      sfx.send(); chat.deliver(m, { delivered: 300, read: 500 });
      answered++; score.textContent = `💬 ${answered} / ${NEED}`;
      score.classList.remove('pop'); void score.offsetWidth; score.classList.add('pop');
      chat.tick(1);
    } else {
      chat.tray.innerHTML = '';
      toast('مهدي باقي كيتسنى… 👀 جاوبيه!', 1600);
    }
    await wait(1600 + Math.random() * 1500);
  }
  running = false;
  sfx.win();
  chat.note('وئام صوّرات ليليث 📸');
  await wait(700);

  // she sends a photo of Lilith
  const sendBtn = chat.sendBtn; sendBtn.textContent = '📸'; sendBtn.classList.add('ready');
  await new Promise((r) => sendBtn.addEventListener('pointerdown', r, { once: true }));
  sendBtn.classList.remove('ready'); sendBtn.textContent = '';
  sfx.send();
  const photo = chat.photo(true, h('div.l3-photo', {}, h('span', {}, '🐈‍⬛'), h('span.l3-photo-eyes', {}, '✨')), { ticks: 1 });
  chat.deliver(photo, { delivered: 400, read: 800 });
  await wait(1200);
  await chat.incoming('Katban drayfa galak monster', { typing: 2000 });
  await wait(2500);
  chat.destroy();
}
