import { h, wait } from './dom.js';
import { sfx } from '../core/audio.js';
import './chat.css';

const TICK1 = '<svg viewBox="0 0 16 11" width="16" height="11"><path d="M11.07.65 4.8 7.03 2.4 4.6 1.3 5.7l3.5 3.55 7.36-7.5z" fill="currentColor"/></svg>';
const TICK2 = '<svg viewBox="0 0 16 11" width="16" height="11"><path d="M11.07.65 4.8 7.03 2.4 4.6 1.3 5.7l3.5 3.55 7.36-7.5zM15.1.65 8.83 7.03l-.9-.9-1.1 1.1 2 2.02 7.37-7.5z" fill="currentColor"/></svg>';
const SEND = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M2 21 23 12 2 3v7l15 2-15 2z" fill="currentColor"/></svg>';
const MIC = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 15a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v7a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V22h2v-3.1A7 7 0 0 0 19 12z" fill="currentColor"/></svg>';
const DOC = '<svg viewBox="0 0 34 40" width="30" height="36"><path d="M4 0h18l12 12v24a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4z" fill="#f2f2f2"/><path d="M22 0v8a4 4 0 0 0 4 4h8z" fill="#c9c9c9"/><text x="17" y="31" font-size="9" font-family="sans-serif" font-weight="700" text-anchor="middle" fill="#e6533c">JPG</text></svg>';

const isLatin = (s) => /[A-Za-z]/.test(s) && !/[؀-ۿ]/.test(s);

/**
 * WhatsApp-like chat screen.
 * Every "real" line passed to it is shown exactly as given (no translation, no correction).
 */
export class Chat {
  constructor({ name = 'Mehdi', avatar = '🛵', status = 'متصل', time = '09:00', compact = false } = {}) {
    this.clock = time;
    this.frost = 0;
    this.statusEl = h('div.chat-status', {}, status);
    this.list = h('div.chat-list');
    this.tray = h('div.chat-tray');
    this.field = h('div.chat-field', {}, h('span.chat-emoji-btn', {}, '🙂'), h('span.chat-draft'), h('span.chat-placeholder', {}, 'رسالة'));
    this.sendBtn = h('button.chat-send', { html: MIC, 'aria-label': 'send' });
    this.snow = h('canvas.chat-snow');
    this.frostEl = h('div.chat-frost');
    this.el = h('div.chat' + (compact ? '.compact' : ''), {},
      h('div.chat-header', {},
        h('div.chat-back', {}, '‹'),
        h('div.chat-avatar', {}, avatar),
        h('div.chat-who', {}, h('div.chat-name', {}, name), this.statusEl),
        h('div.chat-icons', {}, '📞  ⋮')),
      h('div.chat-body', {}, this.list, this.snow, this.frostEl),
      this.tray,
      h('div.chat-input', {}, this.field, this.sendBtn));
    this._snowLoop();
  }

  // ───────── header & time ─────────
  setStatus(text) { this.statusEl.textContent = text; this.statusEl.classList.toggle('typing', /كيكتب|typing/.test(text)); }
  setTime(t) { this.clock = t; }
  tick(minutes = 1) {
    const [hh, mm] = this.clock.split(':').map(Number);
    const total = (hh * 60 + mm + minutes) % 1440;
    this.clock = String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
  }

  // ───────── messages ─────────
  _push(el) {
    this.list.append(el);
    requestAnimationFrame(() => this.list.scrollTo({ top: this.list.scrollHeight, behavior: 'smooth' }));
    return el;
  }
  day(label) { return this._push(h('div.chat-day', {}, h('span', {}, label))); }
  /** narration (yellow centered note) — Arabic narration only, never a "real" message */
  note(text) { return this._push(h('div.chat-note', {}, text)); }

  _meta(out, ticks) {
    const meta = h('span.chat-meta', {}, h('span.chat-time', {}, this.clock));
    if (out) meta.append(h('span.chat-ticks', { html: ticks >= 2 ? TICK2 : TICK1, class: 'chat-ticks' + (ticks >= 3 ? ' read' : '') }));
    return meta;
  }
  _bubble(out, content, { ticks = 3, cls = '' } = {}) {
    const b = h('div.chat-msg.' + (out ? 'out' : 'in') + (cls ? '.' + cls : ''), {}, content, this._meta(out, ticks));
    const msg = this._push(h('div.chat-row.' + (out ? 'out' : 'in'), {}, b));
    msg.setTicks = (n) => {
      const t = b.querySelector('.chat-ticks'); if (!t) return;
      t.innerHTML = n >= 2 ? TICK2 : TICK1; t.classList.toggle('read', n >= 3);
    };
    return msg;
  }
  text(out, str, opts = {}) {
    const t = h('span.chat-text', { dir: isLatin(str) ? 'ltr' : 'auto' }, str);
    if (!out) sfx.receive();
    return this._bubble(out, t, opts);
  }
  sticker(out, emoji, opts = {}) {
    if (!out) sfx.receive();
    return this._bubble(out, h('span.chat-sticker', {}, emoji), { ...opts, cls: 'sticker' });
  }
  document(out, name, size, opts = {}) {
    return this._bubble(out, h('div.chat-doc', {}, h('span', { html: DOC }),
      h('div.chat-doc-info', { dir: 'ltr' }, h('div.chat-doc-name', {}, name), h('div.chat-doc-size', {}, size + ' • JPG'))), { ...opts, cls: 'doc' });
  }
  photo(out, node, opts = {}) { return this._bubble(out, h('div.chat-photo', {}, node), { ...opts, cls: 'photo' }); }

  /** Mehdi (or the contact) types, then the message arrives. */
  async incoming(str, { typing = 1200, sticker = false, minutes = 0 } = {}) {
    this.setStatus('كيكتب…');
    const dots = this._push(h('div.chat-row.in', {}, h('div.chat-msg.in.typing-dots', {}, h('i'), h('i'), h('i'))));
    const end = performance.now() + typing;
    while (performance.now() < end) { if (Math.random() < 0.5) sfx.type(); await wait(140); }
    dots.remove();
    this.setStatus('متصل');
    if (minutes) this.tick(minutes);
    return sticker ? this.sticker(false, str) : this.text(false, str);
  }

  /**
   * The player sends `str`: tapping the input "types" it (a few letters per tap, or auto-type
   * after a while for anyone stuck), then the send button sends it. Resolves with the message row.
   */
  playerSend(str, { autoType = true } = {}) {
    return new Promise((resolve) => {
      const draft = this.field.querySelector('.chat-draft');
      const ph = this.field.querySelector('.chat-placeholder');
      draft.dir = isLatin(str) ? 'ltr' : 'auto';
      const chars = [...str];
      let n = 0, done = false;
      this.field.classList.add('wants');
      const typeSome = (k) => {
        if (n >= chars.length) return;
        n = Math.min(chars.length, n + k);
        draft.textContent = chars.slice(0, n).join('');
        ph.style.display = 'none';
        sfx.type();
        if (n >= chars.length) {
          this.field.classList.remove('wants');
          this.sendBtn.innerHTML = SEND; this.sendBtn.classList.add('ready');
        }
      };
      let autoT = null;
      const onField = () => { typeSome(Math.max(2, Math.ceil(chars.length / 5))); };
      const onSend = () => {
        if (done) return;
        if (n < chars.length) { typeSome(chars.length); return; }
        done = true; clearInterval(autoT);
        this.field.removeEventListener('pointerdown', onField);
        this.sendBtn.removeEventListener('pointerdown', onSend);
        draft.textContent = ''; ph.style.display = '';
        this.sendBtn.innerHTML = MIC; this.sendBtn.classList.remove('ready');
        sfx.send();
        const isEmojiOnly = !/[\p{L}\p{N}]/u.test(str);
        resolve(isEmojiOnly ? this.sticker(true, str, { ticks: 1 }) : this.text(true, str, { ticks: 1 }));
      };
      this.field.addEventListener('pointerdown', onField);
      this.sendBtn.addEventListener('pointerdown', onSend);
      if (autoType) setTimeout(() => { if (!done && n === 0) autoT = setInterval(() => typeSome(1), 90); }, 4000);
    });
  }

  /**
   * The phone's owner (an NPC) types into the input field by himself, then erases it
   * (hesitating) or leaves it. Only used with prefixes of real lines.
   */
  async ghostType(str, { speed = 85, erase = true, pause = 600 } = {}) {
    const draft = this.field.querySelector('.chat-draft');
    const ph = this.field.querySelector('.chat-placeholder');
    draft.dir = isLatin(str) ? 'ltr' : 'auto';
    ph.style.display = 'none';
    const chars = [...str];
    for (let i = 1; i <= chars.length; i++) {
      draft.textContent = chars.slice(0, i).join('');
      if (i % 2) sfx.type();
      await wait(speed + Math.random() * 50);
    }
    if (!erase) return;
    await wait(pause);
    for (let i = chars.length - 1; i >= 0; i--) { draft.textContent = chars.slice(0, i).join(''); await wait(28); }
    ph.style.display = '';
  }
  clearDraft() {
    this.field.querySelector('.chat-draft').textContent = '';
    this.field.querySelector('.chat-placeholder').style.display = '';
  }

  /** Reply chips above the input. Resolves with the chosen index. */
  choose(options) {
    return new Promise((resolve) => {
      this.tray.innerHTML = '';
      options.forEach((o, i) => {
        this.tray.append(h('button.chat-chip', { dir: isLatin(o) ? 'ltr' : 'auto', onClick: () => { sfx.tap(); this.tray.innerHTML = ''; resolve(i); } }, o));
      });
    });
  }

  /** advance ticks on a sent message: 1 → 2 → 3 (blue) */
  async deliver(msg, { delivered = 500, read = 900 } = {}) {
    await wait(delivered); msg.setTicks(2);
    if (read != null) { await wait(read); msg.setTicks(3); }
  }

  // ───────── frost & snow ─────────
  setFrost(v) {
    this.frost = Math.max(0, Math.min(1, v));
    this.el.style.setProperty('--frost', this.frost.toFixed(3));
  }
  /** animate frost to a target over `ms` */
  async frostTo(target, ms = 1500) {
    const from = this.frost, t0 = performance.now();
    while (true) {
      const k = Math.min(1, (performance.now() - t0) / ms);
      this.setFrost(from + (target - from) * k);
      if (k >= 1) break;
      await new Promise(requestAnimationFrame);
    }
  }
  async melt(ms = 2500) { this.melting = true; await this.frostTo(0, ms); this.melting = false; }

  _snowLoop() {
    const c = this.snow, ctx = c.getContext('2d');
    const flakes = [];
    const loop = () => {
      if (!this.el.isConnected) { this._raf = requestAnimationFrame(loop); if (this._dead) cancelAnimationFrame(this._raf); return; }
      const w = c.clientWidth, hgt = c.clientHeight;
      if (c.width !== w || c.height !== hgt) { c.width = w; c.height = hgt; }
      ctx.clearRect(0, 0, w, hgt);
      const want = Math.floor(this.frost * 70);
      if (flakes.length < want && Math.random() < 0.5) flakes.push({ x: Math.random() * w, y: -8, r: 1.5 + Math.random() * 2.8, s: 20 + Math.random() * 40, ph: Math.random() * 6 });
      const dt = 1 / 60;
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.y += f.s * dt * (this.melting ? 3 : 1); f.ph += dt * 1.5; f.x += Math.sin(f.ph) * 0.4;
        if (f.y > hgt + 10 || (flakes.length > want + 5 && Math.random() < 0.03)) { flakes.splice(i, 1); continue; }
        ctx.beginPath();
        ctx.fillStyle = this.melting ? 'rgba(150,200,255,.7)' : 'rgba(255,255,255,.9)';
        if (this.melting) ctx.ellipse(f.x, f.y, f.r * 0.6, f.r * 1.4, 0, 0, 6.3);
        else ctx.arc(f.x, f.y, f.r, 0, 6.3);
        ctx.fill();
      }
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }
  destroy() { this._dead = true; cancelAnimationFrame(this._raf); this.el.remove(); }
}

/** Split screen: left = Wiam's world, right = Mehdi's screen at the same moment. */
export function splitScreen(left, right, { leftLabel = 'وئام', rightLabel = 'مهدي' } = {}) {
  return h('div.split', {},
    h('div.split-pane.left', {}, h('div.split-label', {}, leftLabel), left),
    h('div.split-pane.right', {}, h('div.split-label', {}, rightLabel), right));
}
