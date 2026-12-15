import './styles/main.css';
import { h, ui, showScreen, storyCard } from './ui/dom.js';
import { engine } from './core/engine.js';
import { unlockAudio, playMusic, sfx, isMuted, setMuted, preloadVoices, playVoice } from './core/audio.js';
import { loadSave, getSave, completeLevel, resetSave, writeSave } from './core/save.js';
import { startTitleScene } from './scenes/title.js';
import credits from './data/credits.json';
import { level1 } from './levels/level1.js';
import { level2 } from './levels/level2.js';
import { level3 } from './levels/level3.js';
import { level4 } from './levels/level4.js';
import { level5 } from './levels/level5.js';
import { level6 } from './levels/level6.js';
import { level7 } from './levels/level7.js';
import { level8 } from './levels/level8.js';
import { level9 } from './levels/level9.js';
import { level10 } from './levels/level10.js';
import { level11 } from './levels/level11.js';
import { finale } from './levels/finale.js';

// Level list. More are added in later phases.
const LEVELS = [
  { id: 'l1', run: level1 },
  { id: 'l2', run: level2 },
  { id: 'l3', run: level3 },
  { id: 'l4', run: level4 },
  { id: 'l5', run: level5 },
  { id: 'l6', run: level6 },
  { id: 'l7', run: level7 },
  { id: 'l8', run: level8 },
  { id: 'l9', run: level9 },
  { id: 'l10', run: level10 },
  { id: 'l11', run: level11 },
  { id: 'end', run: finale },
];

// mute button (always on top)
const muteBtn = h('button.icon-btn.mute', { 'aria-label': 'sound', onClick: () => { setMuted(!isMuted()); muteBtn.textContent = isMuted() ? '🔇' : '🔊'; } }, isMuted() ? '🔇' : '🔊');
document.getElementById('app').append(muteBtn);
document.addEventListener('pointerdown', unlockAudio, { once: false, passive: true });

async function title() {
  const save = loadSave();
  const canContinue = !!save && save.level > 0 && save.level < LEVELS.length;
  const el = h('div.screen.title-screen', {},
    h('div.title-top', {},
      h('h1.title-logo', {}, 'الشاحن ', h('span.title-plug', {}, '🔌')),
      h('div.title-sub', {}, 'من مهدي، لوئام 🤍')),
    h('div.title-menu', {},
      h('button.btn', { onClick: () => { unlockAudio(); sfx.tap(); playVoice('merhba'); resetSave(); play(0); } }, 'ابدئي'),
      h('button.btn.ghost', { disabled: !canContinue, onClick: () => { unlockAudio(); sfx.tap(); play(save.level); } }, 'كمّلي'),
      h('button.btn.ghost', { onClick: () => { unlockAudio(); sfx.tap(); showCredits(); } }, 'الاعتمادات')));
  await showScreen(el);
  playMusic('golden');
  startTitleScene().catch((e) => console.error(e));
}

async function play(from) {
  engine.stop();
  for (let i = from; i < LEVELS.length; i++) {
    const s = getSave(); s.level = i; writeSave(s);
    await LEVELS[i].run();
    completeLevel(i);
  }
  showCredits();
}

function showCredits() {
  engine.stop();
  const list = credits.map((c) => h('div.credit', {},
    h('b', {}, c.title),
    h('div', {}, 'by ', h('a', { href: c.authorUrl, target: '_blank', rel: 'noopener' }, c.author)),
    h('div', {}, h('a', { href: c.source, target: '_blank', rel: 'noopener' }, c.source)),
    h('div.lic', {}, 'License: ', c.licenseUrl ? h('a', { href: c.licenseUrl, target: '_blank', rel: 'noopener' }, c.license) : c.license,
      /NC-SA/.test(c.license) ? ' — optimized (resized & compressed) version, shared under the same license, non-commercial' : ''),
  ));
  const el = h('div.screen.credits', {},
    h('button.icon-btn', { style: { left: 'auto', right: '10px' }, onClick: () => { sfx.tap(); title(); } }, '→'),
    h('h2', {}, 'الاعتمادات'),
    h('p.lead', {}, 'شكراً لكل الفنانين اللي خدامهم دار هاد اللعبة ممكنة'),
    ...list,
    h('div.credit', {}, h('b', {}, 'Code & libraries'),
      h('div', {}, 'three.js — MIT License'),
      h('div', {}, 'glTF Transform & meshoptimizer — MIT License'),
      h('div', {}, 'Cairo font — SIL Open Font License 1.1'),
      h('div', {}, 'Music & sounds: generated in the browser (Web Audio)')),
    h('p.lead', { style: { marginTop: '24px' } }, 'صُنعت بالحب، من مهدي لوئام 🤍'));
  showScreen(el);
}

const devPlay = import.meta.env.DEV ? new URLSearchParams(location.search).get('play') : null;
if (import.meta.env.DEV && location.search.includes('chars')) import('./scenes/charTest.js').then((m) => m.charTest());
else if (devPlay != null) play(Number(devPlay)); else soundGate();

/** First screen on every visit: ask her to turn the sound on; the tap also unlocks audio on phones. */
function soundGate() {
  preloadVoices(['salam', 'faaah', 'merhba', 'lsh', 'wathqa']);
  const el = h('div.screen.sound-gate', {},
    h('div.sound-gate-icon', {}, '🔊'),
    h('div.sound-gate-title', {}, 'شعلي الصوت قبل ما تبداي'),
    h('div.sound-gate-text', {}, 'اللعبة فيها موسيقى وأصوات 🎶', h('br'), 'تأكدي بلي التليفون ماشي على الصامت، وطلعي الصوت شوية.'),
    h('button.btn', { onClick: () => {
      unlockAudio();
      if (isMuted()) { setMuted(false); muteBtn.textContent = '🔊'; }
      sfx.good();
      playVoice('salam'); // plays while the title scene loads
      title();
    } }, 'واخا، شعلتو 🎧'));
  showScreen(el);
}
