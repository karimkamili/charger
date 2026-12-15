// Music and most sounds are synthesized with WebAudio; a few recorded voice clips live in public/sfx.
let ctx = null;
let master, musicBus, sfxBus;
let muted = false;
try { muted = localStorage.getItem('charger-muted') === '1'; } catch {}

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.32; musicBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.6; sfxBus.connect(master);
  return ctx;
}

/** Call from a user gesture (first tap) so mobile browsers allow sound. */
export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume();
}
export function isMuted() { return muted; }
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('charger-muted', m ? '1' : '0'); } catch {}
  if (master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05);
}

function tone({ freq = 440, type = 'sine', dur = 0.15, vol = 0.3, attack = 0.005, slideTo = null, delay = 0, bus = null }) {
  const c = ensure(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus || sfxBus);
  o.start(t); o.stop(t + dur + 0.02);
}
function noise({ dur = 0.05, vol = 0.1, freq = 3000, q = 1, delay = 0 }) {
  const c = ensure(); if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource(); s.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t);
}

export const sfx = {
  send() { tone({ freq: 520, slideTo: 980, dur: 0.12, vol: 0.18, type: 'triangle' }); },
  receive() { tone({ freq: 880, dur: 0.18, vol: 0.16 }); tone({ freq: 1320, dur: 0.25, vol: 0.12, delay: 0.09 }); },
  type() { noise({ dur: 0.03, vol: 0.12, freq: 2500 + Math.random() * 1500, q: 2 }); },
  tap() { tone({ freq: 660, dur: 0.06, vol: 0.12, type: 'triangle' }); },
  good() { [660, 830, 990].forEach((f, i) => tone({ freq: f, dur: 0.2, vol: 0.12, delay: i * 0.07, type: 'triangle' })); },
  bad() { tone({ freq: 300, slideTo: 140, dur: 0.3, vol: 0.14, type: 'sawtooth' }); },
  squish() { tone({ freq: 200, slideTo: 90, dur: 0.18, vol: 0.2, type: 'square' }); noise({ dur: 0.1, vol: 0.08, freq: 800 }); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone({ freq: f, dur: 0.35, vol: 0.12, delay: i * 0.09, type: 'triangle' })); },
  badge() { [784, 988, 1175, 1568].forEach((f, i) => tone({ freq: f, dur: 0.5, vol: 0.1, delay: i * 0.12 })); },
  whoosh() { noise({ dur: 0.35, vol: 0.12, freq: 900, q: 0.6 }); },
  drop() { tone({ freq: 900 + Math.random() * 300, slideTo: 180, dur: 0.35, vol: 0.08, type: 'sine' }); },
  buzz() { noise({ dur: 0.12, vol: 0.14, freq: 160, q: 3 }); noise({ dur: 0.12, vol: 0.14, freq: 160, q: 3, delay: 0.18 }); },
  heart() { tone({ freq: 784, dur: 0.25, vol: 0.12 }); tone({ freq: 1175, dur: 0.4, vol: 0.1, delay: 0.08 }); },
};

// ───────── rain ambience (filtered noise loop) ─────────
let rain = null;
export function startRain(vol = 0.22) {
  const c = ensure(); if (!c || rain) return;
  const len = c.sampleRate * 2;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 350;
  const g = c.createGain(); g.gain.value = 0;
  g.gain.linearRampToValueAtTime(vol, c.currentTime + 2);
  src.connect(lp); lp.connect(hp); hp.connect(g); g.connect(master);
  src.start();
  rain = { src, g };
}
export function stopRain(fade = 1.5) {
  if (!rain || !ctx) return;
  const r = rain; rain = null;
  r.g.gain.cancelScheduledValues(ctx.currentTime);
  r.g.gain.setValueAtTime(r.g.gain.value, ctx.currentTime);
  r.g.gain.linearRampToValueAtTime(0, ctx.currentTime + fade);
  setTimeout(() => { try { r.src.stop(); } catch {} r.g.disconnect(); }, fade * 1000 + 200);
}

// ───────── generative background music ─────────
const MOODS = {
  // root midi notes of a 4-chord loop, chord quality, tempo (s per chord), timbre brightness
  golden: { chords: [[57, 'M7'], [62, 'M7'], [64, 'm7'], [55, 'M7']], beat: 3.2, bright: 1800, arp: true },
  joy:    { chords: [[60, 'M'], [67, 'M'], [69, 'm'], [65, 'M']], beat: 2.4, bright: 2400, arp: true },
  sad:    { chords: [[57, 'm'], [53, 'M7'], [60, 'M'], [55, 'M']], beat: 4.5, bright: 900, arp: false },
  tender: { chords: [[62, 'M7'], [59, 'm7'], [55, 'M7'], [57, 'sus']], beat: 3.6, bright: 1400, arp: true },
};
const QUAL = { M: [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], sus: [0, 5, 7] };
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

let music = null; // { mood, gain, timer, step }

export function playMusic(moodName) {
  const c = ensure(); if (!c) return;
  if (music && music.mood === moodName) return;
  stopMusic();
  const mood = MOODS[moodName] || MOODS.golden;
  const g = c.createGain(); g.gain.value = 0; g.connect(musicBus);
  const filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = mood.bright; filt.connect(g);
  g.gain.linearRampToValueAtTime(1, c.currentTime + 2.5);
  const m = { mood: moodName, gain: g, filt, step: 0, next: c.currentTime + 0.1, timer: null };
  const schedule = () => {
    while (m.next < c.currentTime + 1.5) {
      const [root, q] = mood.chords[m.step % mood.chords.length];
      const notes = QUAL[q].map((i) => root + i);
      const t = m.next;
      // pad
      notes.forEach((n, i) => {
        const o = c.createOscillator(); const og = c.createGain();
        o.type = i === 0 ? 'triangle' : 'sine';
        o.frequency.value = mtof(n - (i === 0 ? 12 : 0));
        o.detune.value = (Math.random() - 0.5) * 8;
        og.gain.setValueAtTime(0, t);
        og.gain.linearRampToValueAtTime(0.07, t + mood.beat * 0.35);
        og.gain.linearRampToValueAtTime(0.0001, t + mood.beat * 1.15);
        o.connect(og); og.connect(filt); o.start(t); o.stop(t + mood.beat * 1.2);
      });
      // soft plucked arpeggio
      if (mood.arp) {
        const steps = 6;
        for (let k = 0; k < steps; k++) {
          if (Math.random() < 0.25) continue;
          const n = notes[(k * 2 + m.step) % notes.length] + 12 + (k > 3 ? 12 : 0);
          const tt = t + (k * mood.beat) / steps;
          const o = c.createOscillator(); const og = c.createGain();
          o.type = 'sine'; o.frequency.value = mtof(n);
          og.gain.setValueAtTime(0, tt);
          og.gain.linearRampToValueAtTime(0.05, tt + 0.01);
          og.gain.exponentialRampToValueAtTime(0.0001, tt + 0.9);
          o.connect(og); og.connect(filt); o.start(tt); o.stop(tt + 1);
        }
      }
      m.step++; m.next += mood.beat;
    }
  };
  schedule();
  m.timer = setInterval(schedule, 400);
  music = m;
}

export function stopMusic(fade = 1.2) {
  if (!music || !ctx) return;
  const m = music; music = null;
  clearInterval(m.timer);
  m.gain.gain.cancelScheduledValues(ctx.currentTime);
  m.gain.gain.setValueAtTime(m.gain.gain.value, ctx.currentTime);
  m.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + fade);
  setTimeout(() => m.gain.disconnect(), fade * 1000 + 2000);
}

// ── recorded voice clips (public/sfx) ──
const voiceBufs = {};
const voicePlaying = {};
const voiceSrcs = new Set();
/** Cut every recorded clip that is still playing. */
export function stopVoices() { for (const s of voiceSrcs) { try { s.stop(); } catch {} } voiceSrcs.clear(); }
/** Start downloading and decoding the clips early so they play on time. */
export function preloadVoices(names) {
  for (const n of names) {
    if (voiceBufs[n]) continue;
    voiceBufs[n] = fetch(`${import.meta.env.BASE_URL}sfx/${n}.mp3`)
      .then((r) => r.arrayBuffer())
      .then((b) => new Promise((res, rej) => ensure().decodeAudioData(b, res, rej)))
      .catch(() => null);
  }
}
/** Play a clip through the sfx bus (so mute works). With noOverlap it is skipped while already playing. */
export async function playVoice(name, { volume = 1.4, noOverlap = false } = {}) {
  if (noOverlap && voicePlaying[name]) return;
  preloadVoices([name]);
  const c = ensure(); const buf = await voiceBufs[name];
  if (!c || !buf) return;
  if (noOverlap && voicePlaying[name]) return;
  const src = c.createBufferSource(); src.buffer = buf;
  const g = c.createGain(); g.gain.value = volume;
  src.connect(g); g.connect(sfxBus);
  voicePlaying[name] = true; voiceSrcs.add(src);
  src.onended = () => { voicePlaying[name] = false; voiceSrcs.delete(src); };
  src.start();
}
