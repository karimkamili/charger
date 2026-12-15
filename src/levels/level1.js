import { h, wait, showScreen, storyCard, showBadge } from '../ui/dom.js';
import { Chat } from '../ui/chat.js';
import { playMusic } from '../core/audio.js';
import { docsGame, KINDS, photoNode } from './docsGame.js';

// Level 1 — "47 صورة" (29 Oct, school)
export async function level1() {
  playMusic('joy');
  await storyCard({
    chapter: 'الفصل 1: الضحك',
    emoji: '😂',
    title: '47 صورة',
    date: '29 أكتوبر — المدرسة',
    text: ['وئام خاصها تصيفط تصاور الأنشطة ديال الدراري لمهدي.', 'ولكن الآيفون كيضغط التصاور… وكيولّيو مضبّبين.'],
  });

  const chat = new Chat({ name: 'Mehdi', avatar: '🛵', status: 'متصل', time: '14:20' });
  const screen = h('div.screen', {}, chat.el);
  await showScreen(screen);
  chat.day('29 أكتوبر');
  await wait(500);
  chat.note('وئام غادي تصيفط أول تصويرة…');
  await wait(600);

  // first try: a normal photo → it arrives compressed
  const sendBtn = chat.sendBtn;
  sendBtn.classList.add('ready');
  sendBtn.textContent = '🖼️';
  await new Promise((r) => sendBtn.addEventListener('pointerdown', r, { once: true }));
  sendBtn.classList.remove('ready');
  const pic = photoNode(KINDS[1], 0);
  pic.classList.add('compressed-preview');
  pic.style.cssText += ';width:100%;height:100%;border:0;border-radius:0;filter:blur(4px) saturate(.6);image-rendering:pixelated';
  const first = chat.photo(true, pic, { ticks: 1 });
  chat.deliver(first, { delivered: 400, read: null });
  await wait(900);
  chat.note('أوووف… تضغطات 😩');
  await wait(1100);
  chat.note('الحيلة: صيفطيهم كوثيقة، ماشي كصورة 📁');
  await wait(1600);

  // the mini-game
  const game = docsGame(47);
  screen.append(game.el);
  await game.done;
  game.el.remove();

  // back in the chat: documents arrive with full quality
  sendBtn.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const m = chat.document(true, `IMG_${4012 + i}.JPG`, (2.4 + ((i * 7) % 10) / 10).toFixed(1) + ' MB', { ticks: 1 });
    chat.deliver(m, { delivered: 300, read: 600 });
    await wait(260);
  }
  chat.note('+ 43 وثيقة أخرى 📄');
  await wait(1600);

  // the real exchange
  await chat.incoming('Merci 🙏', { typing: 1400 });
  await wait(500);
  const reply = await chat.playerSend('Je vous en prie ☺️');
  await chat.deliver(reply, { delivered: 400, read: 700 });
  await wait(900);

  await showBadge(h('span', { dir: 'rtl' }, 'من ', h('bdi', { dir: 'ltr' }, 'vous'), ' إلى ', h('bdi', { dir: 'ltr' }, 'hyati')), '💌');
  chat.destroy();
}
