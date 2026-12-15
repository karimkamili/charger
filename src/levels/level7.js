import { h, wait, showScreen, storyCard } from '../ui/dom.js';
import { Chat } from '../ui/chat.js';
import { playMusic, stopMusic, sfx } from '../core/audio.js';
import './chapter3.css';

// Level 7 — "تبادل الأدوار": now Wiam is the one waiting. She sends Mehdi her day,
// he is online, blue ticks… and no reply. She picks the phone up, puts it face down,
// picks it up again (just like him) while pride and longing fight. Then he answers
// with her own words. No accusation text: it lands on its own.
const DAY = [
  { emo: '🍫', cap: 'براونيز' },
  { emo: '🎭', cap: 'بروفة المسرح' },
  { emo: '🐈‍⬛', cap: 'ليليث' },
];
const PICKUPS = 5; // the reply comes on the pickup after this many

export async function level7() {
  playMusic('tender');
  await storyCard({ chapter: 'الفصل 3: الخصام', emoji: '🔄', title: 'تبادل الأدوار', date: 'نهار آخر', text: ['اليوم، وئام عندها بزاف ديال الحوايج باغا تحكيهم لمهدي…', 'دابا هي اللي غادي تسنى.'] });

  const chat = new Chat({ name: 'Mehdi', avatar: '🛵', status: 'آخر ظهور 17:40', time: '18:05' });
  const pride = h('div.l7-pride');
  const tug = h('div.l7-tug', {},
    h('span.l7-lab', {}, '👑 ', h('bdi', {}, 'الكبرياء')),
    h('div.l7-bar', {}, pride, h('div.l7-mid')),
    h('span.l7-lab', {}, h('bdi', {}, 'الشوق'), ' 💗'));
  const back = h('div.l7-back', {}, h('div.l6-cam'), h('div.l7-back-clock', { dir: 'ltr' }, '18:05'));
  const screen = h('div.screen.l7', {}, tug, h('div.l7-phone', {}, chat.el, back));
  await showScreen(screen);
  chat.day('اليوم');
  await wait(500);
  chat.note('عندها نهار كامل باغا تحكيه ليه ✨');

  // ── she sends her day ──
  const sendBtn = chat.sendBtn;
  const sent = [];
  for (const d of DAY) {
    sendBtn.innerHTML = ''; sendBtn.textContent = d.emo; sendBtn.classList.add('ready');
    await new Promise((r) => sendBtn.addEventListener('pointerdown', r, { once: true }));
    sendBtn.classList.remove('ready'); sfx.send();
    const m = chat.photo(true, h('div.l7-photo', {}, h('span', {}, d.emo), h('small', {}, d.cap)), { ticks: 1 });
    sent.push(m); chat.tick(1);
    setTimeout(() => m.setTicks(2), 500);
    await wait(500);
  }
  sendBtn.textContent = '';
  await wait(1500);
  // he comes online… and reads
  chat.setStatus('متصل'); sfx.tap();
  await wait(1200);
  sent.forEach((m) => m.setTicks(3));
  await wait(2500);
  chat.note('✓✓ زرقين… وحتى جواب');
  await wait(1000);
  tug.classList.add('show');

  // ── the wait: pride vs longing ──
  let v = 0.5; // 0 = pride wins, 1 = longing wins
  let down = false, pickups = 0, mins = 8, teased = false;
  const btn = h('button.btn.l7-btn', {}, '🙃 قلبي التليفون');
  const actions = h('div.l7-actions', {}, btn);
  screen.append(actions);
  const draw = () => { pride.style.width = ((1 - v) * 100).toFixed(1) + '%'; tug.classList.toggle('longing', v > 0.62); };
  draw();
  let running = true;
  (async () => { // while face down, longing slowly wins
    let last = performance.now();
    while (running) {
      await new Promise(requestAnimationFrame);
      const now = performance.now(), dt = (now - last) / 1000; last = now;
      if (down) v = Math.min(1, v + dt * 0.18); else v = Math.max(0, v - dt * 0.05);
      draw();
      btn.classList.toggle('pulse', down && v > 0.75);
    }
  })();
  const clockText = () => { const t = 18 * 60 + 5 + mins; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };

  await new Promise((resolve) => {
    btn.addEventListener('pointerdown', async () => {
      if (btn.disabled) return;
      sfx.tap();
      if (!down) { // put it face down
        down = true; sfx.whoosh();
        mins += 20; back.querySelector('.l7-back-clock').textContent = clockText();
        chat.setTime(clockText());
        screen.classList.add('down');
        v = Math.max(0, v - 0.15); // pride: "I won't look"
        btn.textContent = '📱 شوفي التليفون';
        return;
      }
      // pick it up again
      down = false; pickups++;
      screen.classList.remove('down');
      btn.textContent = '🙃 قلبي التليفون';
      v = Math.max(0, v - 0.3); // seen, online, no reply → pride flares
      if (pickups > PICKUPS) { btn.disabled = true; resolve(); return; }
      chat.setStatus(pickups % 2 ? 'متصل' : 'آخر ظهور ' + clockText());
      if (pickups === 3 && !teased) { // "typing…" then nothing
        teased = true; btn.disabled = true;
        await wait(700); chat.setStatus('كيكتب…');
        await wait(2200); chat.setStatus('متصل'); sfx.bad();
        btn.disabled = false;
      }
    });
  });

  // ── he answers, with her own words ──
  running = false; actions.remove(); tug.classList.remove('show');
  stopMusic(2);
  await wait(900);
  chat.setTime(clockText());
  const a = await chat.incoming('M sorry knt chada wahd l anime', { typing: 2600 });
  a.classList.add('echo');
  await wait(1400);
  const b = await chat.incoming('Nset rasi', { typing: 1100 });
  b.classList.add('echo');
  await wait(4200); // silence: let it land
  playMusic('sad');
  chat.frostTo(0.45, 4000);
  const r = await chat.playerSend('Okay as u want');
  await chat.deliver(r, { delivered: 600, read: 1400 });
  await wait(3500);
  chat.destroy();
}
