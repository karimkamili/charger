import { h, wait, showScreen, storyCard, toast } from '../ui/dom.js';
import { Chat } from '../ui/chat.js';
import { playMusic, sfx } from '../core/audio.js';
import { prefetch } from '../core/loader.js';
import './chapter4.css';

// Level 10 — "A7a malk": fear and longing rise and fall. She sends the first message
// when longing is ahead. Then the real exchange (his scooter got impounded 😄).
const TOO_SCARED = ['الخوف غلب هاد المرة… تسناي الشوق 💗', 'لا لا… مازال الخوف كبير 😬', 'شوية ديال الصبر… الشوق طالع 💗'];

export async function level10() {
  playMusic('tender');
  await storyCard({ chapter: 'الفصل 4: الرجوع', emoji: '🤍', title: 'A7a malk', date: 'من بعد شي أيام', text: ['التليفون فيدها…', 'الخوف والشوق كيتصارعو. شكون غادي يغلب؟'] });

  prefetch(['wiam', 'lantern', 'storefronts', 'city_gate', 'couscous', 'bowl', 'clay_cup', 'incense_burner', 'street_block', 'urban_block', 'mixed_facade', 'balcony_facade', 'balcony_dwelling', 'tiered_dwelling', 'stucco_facade']);
  const chat = new Chat({ name: 'Mehdi', avatar: '🛵', status: 'آخر ظهور 21:02', time: '21:30' });
  chat.setFrost(0.6);
  const fearFill = h('div.l10-fill.fear'), longFill = h('div.l10-fill.long');
  const meters = h('div.l10-meters', {},
    h('div.l10-col', {}, h('div.l10-bar', {}, fearFill), h('div.l10-lab', {}, '😨 الخوف')),
    h('div.l10-col', {}, h('div.l10-bar', {}, longFill), h('div.l10-lab', {}, '💗 الشوق')));
  const btn = h('button.btn.l10-btn', {}, 'صيفطي دابا 💌');
  const panel = h('div.l10-panel', {}, meters, btn);
  const screen = h('div.screen.l10', {}, chat.el, panel);
  await showScreen(screen);
  chat.day('اليوم');
  await wait(400);
  chat.note('ضغطي ملي يكون الشوق 💗 فوق الخوف 😨');

  // the two meters breathe at different speeds; longing slowly gets stronger
  let fear = 0.6, long = 0.3, t = 0, tries = 0, running = true;
  (async () => {
    let last = performance.now();
    while (running) {
      await new Promise(requestAnimationFrame);
      const now = performance.now(); t += (now - last) / 1000; last = now;
      const boost = Math.min(0.25, tries * 0.06); // easier after each miss
      fear = 0.55 + Math.sin(t * 1.3) * 0.3 - boost * 0.5;
      long = 0.45 + Math.sin(t * 0.9 + 2) * 0.3 + boost;
      fearFill.style.height = (Math.max(0.05, Math.min(1, fear)) * 100).toFixed(1) + '%';
      longFill.style.height = (Math.max(0.05, Math.min(1, long)) * 100).toFixed(1) + '%';
      btn.classList.toggle('go', long > fear);
    }
  })();
  await new Promise((resolve) => {
    btn.addEventListener('pointerdown', () => {
      if (long > fear) { resolve(); return; }
      sfx.bad(); toast(TOO_SCARED[tries++ % TOO_SCARED.length], 1600);
      panel.classList.remove('shake'); void panel.offsetWidth; panel.classList.add('shake');
    });
  });
  running = false;
  sfx.good();
  panel.classList.add('out');
  await wait(400);
  panel.remove();

  const first = chat.text(true, 'A7a malk', { ticks: 1 }); sfx.send();
  await chat.deliver(first, { delivered: 700, read: 1600 });
  chat.setStatus('متصل');
  chat.frostTo(0.3, 2500);
  await wait(600);
  await chat.incoming('Chdoni 3la lmotor galo lia mbdl fih lmakina', { typing: 2600, minutes: 1 });
  await wait(500);
  await chat.incoming('O ghaychdoh 15 j 🙂', { typing: 1200 });
  await wait(500);
  await chat.incoming('Hania nit forsa fin ndwz permis', { typing: 1600 });
  await wait(700);
  chat.melt(3000);
  const r = await chat.playerSend('Hhhhhhhhh lah yshel 3lik u yfuk hadshe ❤️');
  await chat.deliver(r, { delivered: 400, read: 700 });
  await wait(900);
  chat.note('الموتور محجوز 15 يوم 😄🛵');
  await wait(2600);
  chat.destroy();
}
