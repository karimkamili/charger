import { h, wait, showScreen, storyCard, toast, showBadge } from '../ui/dom.js';
import { Chat, splitScreen } from '../ui/chat.js';
import { playMusic, sfx } from '../core/audio.js';
import './chapter3.css';

// Level 9 — "قولي ليا": cards from her day; before each one starts (5 s) she tells Mehdi.
// Sent → he answers warmly, a heart lights up. Not sent → split screen, Mehdi waiting,
// snow in the chat, the card repeats. Win: 10 in a row. Then the 4 December message
// and the promise she signs with her finger.
const NEED = 10;
const COUNT_MS = 5000;
const CARDS = [
  { emo: '👨‍👩‍👧', t: 'خرجة مع العائلة', best: 0 },
  { emo: '📺', t: 'حلقة ديال المسلسل', best: 2 },
  { emo: '🎮', t: 'طرح ديال فري فاير', best: 2 },
  { emo: '🍫', t: 'كتوجد البراونيز', best: 2 },
  { emo: '😴', t: 'وقت النعاس', best: 1 },
  { emo: '🎭', t: 'بروفة المسرح مع الدراري', best: 2 },
  { emo: '🍲', t: 'كتطيب', best: 2 },
  { emo: '🚿', t: 'دوش', best: 2 },
  { emo: '🧱', t: 'طرح ديال روبلوكس', best: 2 },
];
const PICKS = ['خارجة مع العائلة، نرجع ليك ❤️', 'غادي نعس، تصبح على خير 💋', 'كنلعب شوية، 30 دقيقة ونرجع'];
const MISSED = ['مهدي باقي كيتسنى… ❄️', 'تلجات الشات شوية 🥶 عاودي!', 'كلمة وحدة كافية 🙏'];
const SIG_KEY = 'charger-signature';

export async function level9() {
  playMusic('tender');
  await storyCard({ chapter: 'الفصل 3: الخصام', emoji: '💬', title: 'قولي ليا', date: 'نهار عادي… بحال كل نهار', text: ['قبل ما تبداي شي حاجة، قولي ليه.', 'حتى لو كلمة وحدة.'] });

  const chat = new Chat({ name: 'Mehdi', avatar: '🛵', status: 'متصل', time: '10:00', compact: true });
  chat.setFrost(0.35);
  const hearts = h('div.l9-hearts', {}, ...Array.from({ length: NEED }, () => h('span', {}, '🤍')));
  const ring = h('div.l9-ring', {}, h('span', {}, '5'));
  const cardEmo = h('div.l9-emo'), cardT = h('div.l9-t');
  const card = h('div.l9-card', {}, cardEmo, cardT, h('div.l9-sub', {}, 'غادي تبدا من دابا…'), ring);
  const input = h('input.l9-input', { type: 'text', dir: 'auto', maxlength: '80', placeholder: 'ولا كتبي بيديك…', enterkeyhint: 'send' });
  const sendBtn = h('button.l9-send', { 'aria-label': 'send' }, '➤');
  const screen = h('div.screen.l9', {}, h('div.l9-top', {}, hearts, card), h('div.l9-chat', {}, chat.el), h('div.l9-type', {}, input, sendBtn));
  await showScreen(screen);
  chat.day('اليوم');

  let streak = 0, idx = 0, missed = 0;
  const paintHearts = () => [...hearts.children].forEach((s, i) => { s.textContent = i < streak ? '❤️' : '🤍'; s.classList.toggle('lit', i === streak - 1); });

  while (streak < NEED) {
    const c = CARDS[idx % CARDS.length];
    cardEmo.textContent = c.emo; cardT.textContent = c.t;
    card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
    const order = [c.best, ...[0, 1, 2].filter((i) => i !== c.best)];
    const result = await round(chat, ring, input, sendBtn, order.map((i) => PICKS[i]));
    if (result) {
      const m = chat.text(true, result, { ticks: 1 }); sfx.send();
      chat.deliver(m, { delivered: 250, read: 350 });
      chat.tick(1);
      await wait(500);
      await chat.incoming(c.emo === '😴' ? 'Rtahi 3winati ❤️' : 'Enjoy hbiba 🥰', { typing: 600 });
      streak++; idx++; paintHearts(); sfx.heart();
      chat.frostTo(Math.max(0, chat.frost - 0.12), 600);
      chat.tick(30 + Math.floor(Math.random() * 60));
      await wait(900);
    } else {
      streak = 0; paintHearts();
      chat.frostTo(Math.min(1, chat.frost + 0.3), 800);
      await mehdiWaiting(screen, c);
      toast(MISSED[missed++ % MISSED.length], 1700);
      await wait(900);
    }
  }
  sfx.win();
  await chat.melt(2500);
  await wait(600);
  chat.destroy();
  await theRule();
  await promise();
}

/** One card: resolves with the text she sent, or null if the 5 s ran out. */
function round(chat, ring, input, sendBtn, picks) {
  return new Promise((resolve) => {
    let done = false, left = COUNT_MS, last = performance.now();
    const finish = (val) => {
      if (done) return; done = true;
      chat.tray.innerHTML = ''; input.value = ''; input.blur();
      sendBtn.removeEventListener('pointerdown', onSend); input.removeEventListener('keydown', onKey);
      resolve(val);
    };
    chat.choose(picks).then((i) => finish(picks[i]));
    const onSend = (e) => { e.preventDefault(); const v = input.value.trim(); if (v) finish(v); else input.focus(); };
    const onKey = (e) => { if (e.key === 'Enter') onSend(e); };
    sendBtn.addEventListener('pointerdown', onSend); input.addEventListener('keydown', onKey);
    const tick = () => {
      if (done) return;
      const now = performance.now(), dt = now - last; last = now;
      if (!input.value) left -= dt; // the clock waits while she is typing
      const p = Math.max(0, left / COUNT_MS);
      ring.style.setProperty('--p', p.toFixed(3));
      ring.firstChild.textContent = Math.ceil(left / 1000);
      ring.classList.toggle('hot', left < 2000);
      if (left <= 0) { sfx.bad(); finish(null); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/** Split screen for a moment: she started without a word; he waits. */
async function mehdiWaiting(screen, c) {
  const clock = h('div.l4-clock', { dir: 'ltr' }, '…');
  const left = h('div.l9-sl', {}, h('div.l4-emoji', {}, c.emo), h('div.l4-cap', {}, c.t));
  const right = h('div.l9-sr', {}, clock, h('div.l4-emoji', {}, '📱'), h('div.l4-cap', {}, 'مهدي كيتسنى…'), h('div.l9-snow'));
  const ov = h('div.l9-split', {}, splitScreen(left, right));
  screen.append(ov);
  const times = ['+5 د', '+15 د', '+30 د'];
  for (const t of times) { clock.textContent = t; await wait(800); }
  ov.classList.add('out');
  await wait(400);
  ov.remove();
}

/** Her own message from 4 December, then the rule. */
async function theRule() {
  playMusic('golden');
  const chat = new Chat({ name: 'Mehdi', avatar: '🛵', status: 'متصل', time: '21:14' });
  await showScreen(h('div.screen', {}, chat.el));
  chat.day('4 دجنبر');
  await wait(700);
  chat.text(true, '9ul li maghatjesh', { ticks: 3 });
  await wait(1200);
  chat.note('الميساج ديالك، نهار 4 دجنبر 🤍');
  await wait(3000);
  chat.destroy();
  await storyCard({ emoji: '🤍', text: ['هادي القاعدة اللي طلبتيها مني…', 'وأنا كنطلبها منك.'] });
}

/** The promise: Mehdi already signed; she signs with her finger. */
function promise() {
  return new Promise(async (resolve) => {
    const mine = h('canvas.l9-sig');
    const his = h('canvas.l9-sig.his');
    const ok = h('button.btn', { disabled: true }, 'وقّعت ✍️');
    const clear = h('button.l9-clear', {}, 'مسحي');
    const el = h('div.screen.l9-promise', {},
      h('div.l9-paper', {},
        h('div.l9-ptitle', {}, '📜 وعد'),
        h('div.l9-ptext', {}, 'من اليوم: ملي نكونو غاديين ندير شي حاجة، نقولو لبعضياتنا. حتى لو كلمة وحدة.'),
        h('div.l9-sigs', {},
          h('div.l9-sigbox', {}, h('div.l9-who', {}, 'مهدي'), his),
          h('div.l9-sigbox', {}, h('div.l9-who', {}, 'وئام ', clear), mine, h('div.l9-sighint', {}, 'وقّعي بصبعك هنا 👆')))),
      ok);
    await showScreen(el);

    // his signature, already there
    const sizeCanvas = (cv) => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); cv.width = r.width * d; cv.height = r.height * d; const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return { g, w: r.width, h: r.height }; };
    {
      const { g, w, h: hh } = sizeCanvas(his);
      g.fillStyle = '#1d3a8a'; g.strokeStyle = '#1d3a8a';
      g.font = `italic 700 ${Math.round(hh * 0.42)}px "Segoe Script", "Brush Script MT", "Snell Roundhand", cursive`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr';
      g.fillText('Mehdi', w / 2, hh * 0.45);
      g.lineWidth = 2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(w * 0.18, hh * 0.75); g.bezierCurveTo(w * 0.4, hh * 0.62, w * 0.6, hh * 0.9, w * 0.85, hh * 0.68); g.stroke();
    }
    // her pad
    const { g } = sizeCanvas(mine);
    g.strokeStyle = '#8a1d4a'; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
    let ink = 0, drawing = false, px = 0, py = 0;
    const pos = (e) => { const r = mine.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    mine.addEventListener('pointerdown', (e) => { e.preventDefault(); mine.setPointerCapture(e.pointerId); drawing = true; [px, py] = pos(e); el.querySelector('.l9-sighint')?.remove(); });
    mine.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const [x, y] = pos(e);
      g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
      ink += Math.hypot(x - px, y - py); px = x; py = y;
      if (ink > 120) ok.disabled = false;
    });
    const up = () => { drawing = false; };
    mine.addEventListener('pointerup', up); mine.addEventListener('pointercancel', up);
    clear.addEventListener('pointerdown', () => { g.clearRect(0, 0, mine.width, mine.height); ink = 0; ok.disabled = true; sfx.tap(); });
    ok.addEventListener('click', async () => {
      sfx.win();
      try { localStorage.setItem(SIG_KEY, mine.toDataURL('image/png')); } catch {}
      el.querySelector('.l9-paper').classList.add('sealed');
      ok.remove();
      await wait(1200);
      await showBadge('الوعد ✍️', '🤝');
      resolve();
    }, { once: true });
  });
}
