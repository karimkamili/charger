import { sfx } from '../core/audio.js';

export const ui = document.getElementById('ui');

/** tiny hyperscript: h('div.a.b', {attrs}, children...) */
export function h(tag, attrs = {}, ...kids) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return el;
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Replace whatever screen is shown by a new one (with a short cross-fade). */
export async function showScreen(el) {
  const old = [...ui.children];
  old.forEach((o) => o.classList.add('leaving'));
  if (old.length) await wait(300);
  old.forEach((o) => o.remove());
  ui.append(el);
  return el;
}

let toastTimer = 0;
export function toast(text, ms = 1800) {
  const box = document.getElementById('toast');
  box.innerHTML = '';
  const m = h('div.toast-msg', {}, text);
  box.append(m);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { m.classList.add('out'); setTimeout(() => m.remove(), 300); }, ms);
}

/** Full-screen narration card; resolves on tap. */
export function storyCard({ chapter, emoji, title, date, text, hint = 'اضغطي باش تكمّلي' }) {
  return new Promise((resolve) => {
    const el = h('div.screen.card-screen', {},
      chapter && h('div.card-chapter', {}, chapter),
      emoji && h('div.card-emoji', {}, emoji),
      title && h('div.card-title', {}, title),
      date && h('div.card-date', {}, date),
      text && h('div.card-text', {}, ...[].concat(text).map((t) => h('div', {}, t))),
      h('div.card-hint', {}, hint));
    let ready = false;
    setTimeout(() => (ready = true), 700);
    el.addEventListener('pointerup', () => { if (!ready) return; sfx.tap(); resolve(); });
    showScreen(el);
  });
}

/** Badge popup layered over the current screen. `name` may be a Node for mixed-script text. */
export function showBadge(name, medal = '🏅') {
  return new Promise((resolve) => {
    sfx.badge();
    const pop = h('div.badge-pop', {},
      h('div.badge-card', {},
        h('div.badge-medal', {}, medal),
        h('div.badge-label', {}, 'وسام جديد'),
        h('div.badge-name', {}, name),
        h('button.btn', { onClick: () => { sfx.tap(); pop.remove(); resolve(); } }, 'زوين!')));
    ui.append(pop);
  });
}
