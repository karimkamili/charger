import { h, wait, showScreen, storyCard, toast } from '../ui/dom.js';
import { Chat, splitScreen } from '../ui/chat.js';
import { playMusic, sfx } from '../core/audio.js';
import './chapter3.css';

// Level 6 — "الشاشة المقسومة": left, Wiam watching episodes on Do Not Disturb (she taps
// "next episode"); right, Mehdi at the same moment, picking his phone up and putting it
// down, typing and deleting. Then a short dialogue and a fake "feelings update".
const HIS_LINES = [
  'nhar kaml mamsalich o knfkr fik',
  'kola chwia knbghi ndkhol nchofk wach chfti message',
  'ta nhar kidoz 3andi t9il mli mknchofkch',
];
const EP_MS = 6500;

export async function level6() {
  playMusic('tender');
  await storyCard({ chapter: 'الفصل 3: الخصام', emoji: '🌧️', title: 'الشاشة المقسومة', date: 'نفس العشية… جوج ديال الشاشات', text: ['وئام كتفرج فواحد المسلسل، والتليفون على "عدم الإزعاج" 🌙', 'ومهدي… فنفس اللحظة.'] });

  // ── left: Wiam's evening ──
  const tvShow = h('div.l6-show', {}, h('span.l6-hero', {}, '🗡️'), h('span.l6-fx', {}, '✨'), h('span.l6-villain', {}, '👹'));
  const tvBar = h('div.l6-tvbar', {}, h('div'));
  const epLabel = h('div.l6-ep', { dir: 'ltr' }, 'EP 1');
  const tv = h('div.l6-tv', {}, tvShow, epLabel, tvBar);
  const leftClock = h('div.l6-clock', { dir: 'ltr' }, '20:10');
  const dnd = h('div.l6-dnd', {}, '🌙 عدم الإزعاج');
  const wiamPhone = h('div.l6-wphone', {}, '📱', h('span.l6-badge.hidden', {}, '3'));
  const left = h('div.l6-left', {}, leftClock, tv, h('div.l6-sofa', {}, h('span.l6-wiam', {}, '😊'), h('span.l6-pop', {}, '🍿')), h('div.l6-side', {}, wiamPhone, dnd));

  // ── right: Mehdi's phone ──
  const phone = new Chat({ name: 'Wiam', avatar: '🌸', status: 'آخر ظهور 20:02', time: '20:10', compact: true });
  const rightClock = h('div.l6-clock', { dir: 'ltr' }, '20:10');
  const back = h('div.l6-back', {}, h('div.l6-cam'), h('div.l6-back-t', {}, '⏱️ 20 ثانية…'));
  const phoneBox = h('div.l6-mphone', {}, phone.el, back);
  const mCap = h('div.l4-cap', {}, 'مهدي 📱');
  const right = h('div.l6-right', {}, rightClock, phoneBox, mCap);

  const screen = h('div.screen.l6', {}, splitScreen(left, right));
  await showScreen(screen);
  phone.day('اليوم');

  let minutes = 10;
  const setClock = (add) => {
    minutes += add;
    const t = `${String(20 + Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    leftClock.textContent = rightClock.textContent = t;
    phone.setTime(t);
  };
  const faceDown = (down) => { phoneBox.classList.toggle('down', down); if (down) sfx.whoosh(); };

  // one episode on the left
  const playEpisode = async (n) => {
    epLabel.textContent = 'EP ' + n;
    tv.classList.add('on'); tvBar.firstChild.style.transition = 'none'; tvBar.firstChild.style.width = '0%';
    void tvBar.offsetWidth;
    tvBar.firstChild.style.transition = `width ${EP_MS}ms linear`; tvBar.firstChild.style.width = '100%';
    await wait(EP_MS);
    tv.classList.remove('on');
  };
  // one "beat" of Mehdi on the right, ending with a real line sent (delivered, never read)
  const mehdiBeat = async (i) => {
    const line = HIS_LINES[i];
    faceDown(false); mCap.textContent = 'كيحل التليفون…';
    await wait(500);
    await phone.ghostType(line.slice(0, 6 + i * 3), { pause: 500 });
    mCap.textContent = 'كيكتب… وكيمسح';
    faceDown(true); await wait(1400); setClock(1);
    faceDown(false); mCap.textContent = 'كيرجع يشوف…';
    await wait(400);
    await phone.ghostType(line, { erase: false, speed: 55 });
    await wait(300);
    phone.clearDraft();
    const m = phone.text(true, line, { ticks: 1 }); sfx.send();
    phone.deliver(m, { delivered: 500, read: null }); // ✓✓ grey: delivered, not seen
    mCap.textContent = '✓✓ … ماشافتهاش';
    await wait(1200);
    faceDown(true); mCap.textContent = 'التليفون مقلوب… 20 ثانية';
  };

  for (let i = 0; i < 3; i++) {
    await Promise.all([playEpisode(i + 1), mehdiBeat(i)]);
    wiamPhone.querySelector('.l6-badge').textContent = String(i + 1);
    wiamPhone.querySelector('.l6-badge').classList.remove('hidden');
    if (i < 2) {
      // "Next episode" — the player taps it, like we all do
      const next = h('button.l6-next', {}, 'الحلقة الجاية ▶');
      tv.append(next);
      await new Promise((r) => next.addEventListener('pointerdown', () => { sfx.tap(); next.remove(); r(); }, { once: true }));
      setClock(19);
    }
  }
  setClock(20);
  await wait(600);
  toast('سالا الموسم! 🎉', 1600);
  left.querySelector('.l6-wiam').textContent = '🥱';
  await wait(1500);
  dnd.classList.add('off'); dnd.textContent = 'عدم الإزعاج: طافي';
  wiamPhone.classList.add('ring'); sfx.buzz();
  const pick = h('div.l6-pick', {}, 'شوفي التليفون 📱');
  left.append(pick);
  await new Promise((r) => left.addEventListener('pointerdown', r, { once: true }));
  sfx.tap();
  phone.destroy();
  await dialogue(minutes);
}

async function dialogue(minutes) {
  playMusic('sad');
  const t = `${String(20 + Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  const chat = new Chat({ name: 'Mehdi', avatar: '🛵', status: 'متصل', time: t });
  await showScreen(h('div.screen', {}, chat.el));
  chat.day('اليوم');
  for (const l of HIS_LINES) { chat.text(false, l); await wait(350); }
  chat.note('3 رسائل… وهي كانت كتفرج 📺');
  await wait(1200);

  // she picks her replies (a lazy 👍 is not an option tonight 😅)
  const pickLine = async (line) => {
    while (true) {
      const i = await chat.choose([line, '👍']);
      if (i === 0) break;
      sfx.bad(); toast('👍 ؟ لا… ماشي وقتها 😅', 1500);
      await wait(600);
    }
    const m = chat.text(true, line, { ticks: 1 }); sfx.send();
    await chat.deliver(m, { delivered: 400, read: 600 });
    chat.tick(1);
  };
  await chat.incoming('Chno ana timtal?', { typing: 1800, minutes: 1 });
  await wait(900);
  await chat.incoming('Ihsas 3andk khaso update', { typing: 2200, minutes: 1 });
  await wait(900);
  await pickLine('Derli update');
  await wait(700);
  await feelingsUpdate(chat.el);
  await chat.frostTo(0.25, 1500);
  await wait(800);
  chat.destroy();
}

/** A fake software-update screen over the chat. */
async function feelingsUpdate(host) {
  const fill = h('div.l6-upd-fill');
  const pct = h('div.l6-upd-pct', { dir: 'ltr' }, '0%');
  const msg = h('div.l6-upd-sub', {}, 'ما تطفيش التليفون');
  const box = h('div.l6-upd', {},
    h('div.l6-gear', {}, '⚙️'),
    h('div.l6-upd-title', {}, 'جاري تحديث الإحساس…'),
    h('div.l6-upd-bar', {}, fill), pct, msg);
  host.append(box);
  const steps = [[12, 700], [31, 900], [37, 1400], [64, 700], [88, 900], [99, 600]];
  for (const [p, ms] of steps) { fill.style.width = p + '%'; pct.textContent = p + '%'; sfx.tap(); await wait(ms); }
  await wait(1200);
  msg.textContent = '99%… من شحال هادي 😅';
  await wait(2200);
  msg.textContent = 'التحديث غادي يكمل… من بعد';
  await wait(2000);
  box.classList.add('out');
  await wait(500);
  box.remove();
}
