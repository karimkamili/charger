import * as THREE from 'three';

// Shared helpers for the walkable 3D levels: tiled ground, text labels,
// hold-to-walk controller with simple collisions, follow camera, screen anchors.

/** Canvas-made tile texture (zellige-ish or plain pavement). */
export function tileTexture({ a = '#d9c3a0', b = '#cdb38c', line = '#a88d68', size = 256, star = false, repeat = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = a; g.fillRect(0, 0, size, size);
  g.fillStyle = b; g.fillRect(0, 0, size / 2, size / 2); g.fillRect(size / 2, size / 2, size / 2, size / 2);
  if (star) {
    g.fillStyle = 'rgba(40,110,140,.55)';
    for (const [x, y] of [[size / 4, size / 4], [size * 3 / 4, size * 3 / 4]]) {
      g.save(); g.translate(x, y);
      for (let i = 0; i < 2; i++) { g.rotate(Math.PI / 4); g.fillRect(-size / 10, -size / 10, size / 5, size / 5); }
      g.restore();
    }
  }
  g.strokeStyle = line; g.lineWidth = 3; g.strokeRect(0, 0, size, size);
  g.beginPath(); g.moveTo(size / 2, 0); g.lineTo(size / 2, size); g.moveTo(0, size / 2); g.lineTo(size, size / 2); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** Floating text label (sprite). Works with Arabic since the canvas shapes the text. */
export function label(text, { color = '#fff', bg = 'rgba(30,20,45,.8)', size = 1, font = 800 } = {}) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const px = 56;
  g.font = `${font} ${px}px Cairo, sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + 50;
  c.width = w; c.height = px + 40;
  g.font = `${font} ${px}px Cairo, sans-serif`;
  g.direction = 'rtl';
  g.fillStyle = bg; roundRect(g, 0, 0, w, c.height, 30); g.fill();
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, c.height / 2 + 4);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.renderOrder = 10;
  const hgt = 0.55 * size;
  s.scale.set(hgt * (w / c.height), hgt, 1);
  return s;
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/** Soft glowing marker ring on the ground. */
export function marker(color = '#ffd36e', r = 1) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.7, r, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.04;
  m.userData.tick = (t) => { const k = 1 + Math.sin(t * 4) * 0.08; m.scale.set(k, k, k); m.material.opacity = 0.6 + Math.sin(t * 4) * 0.25; };
  return m;
}

/**
 * Hold (or tap) anywhere on `surface` to walk towards that point on the ground.
 * bounds: {minX,maxX,minZ,maxZ}; obstacles: [{x,z,r}] circles.
 */
export class Walker {
  constructor(character, camera, surface, { speed = 3, bounds, obstacles = [] } = {}) {
    this.ch = character; this.camera = camera; this.speed = speed;
    this.bounds = bounds; this.obstacles = obstacles;
    this.target = null; this.enabled = true; this.moving = 0;
    const ray = new THREE.Raycaster(); const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const ndc = new THREE.Vector2(); const hit = new THREE.Vector3();
    let held = false;
    const pick = (e) => {
      const r = surface.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, this.camera);
      if (ray.ray.intersectPlane(plane, hit)) this.target = hit.clone();
    };
    this._down = (e) => { if (!this.enabled || e.target.closest('button, .no-walk')) return; held = true; pick(e); this.onTap?.(this.target); };
    this._move = (e) => { if (held && this.enabled) pick(e); };
    this._up = () => { held = false; };
    surface.addEventListener('pointerdown', this._down);
    surface.addEventListener('pointermove', this._move);
    window.addEventListener('pointerup', this._up);
    this._surface = surface;
  }
  get pos() { return this.ch.obj.position; }
  update(dt) {
    let speed = 0;
    if (this.target && this.enabled) {
      const dx = this.target.x - this.pos.x, dz = this.target.z - this.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.15) {
        const step = Math.min(d, this.speed * dt);
        this.pos.x += (dx / d) * step; this.pos.z += (dz / d) * step;
        this.ch.face(dx, dz, dt);
        speed = this.speed;
      } else this.target = null;
    }
    this.collide();
    this.moving = speed;
    this.ch.update(dt, speed / 2.2);
  }
  collide() {
    const p = this.pos;
    for (const o of this.obstacles) {
      const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), min = o.r + 0.3;
      if (d < min && d > 1e-4) { p.x = o.x + (dx / d) * min; p.z = o.z + (dz / d) * min; }
    }
    if (this.bounds) {
      const b = this.bounds;
      p.x = Math.max(b.minX, Math.min(b.maxX, p.x)); p.z = Math.max(b.minZ, Math.min(b.maxZ, p.z));
    }
  }
  dispose() {
    this._surface.removeEventListener('pointerdown', this._down);
    this._surface.removeEventListener('pointermove', this._move);
    window.removeEventListener('pointerup', this._up);
  }
}

/** Smooth third-person camera that looks at a target from a fixed offset. */
export class FollowCam {
  constructor(camera, offset = new THREE.Vector3(0, 7.5, 8.5), lookUp = 1) {
    this.cam = camera; this.offset = offset; this.lookUp = lookUp; this.focus = new THREE.Vector3();
  }
  snap(p) { this.focus.copy(p); this.apply(); }
  update(p, dt) { this.focus.lerp(p, Math.min(1, dt * 4)); this.apply(); }
  apply() {
    const portrait = innerHeight > innerWidth;
    const k = portrait ? 1.2 : 1;
    this.cam.position.set(this.focus.x + this.offset.x * k, this.focus.y + this.offset.y * k, this.focus.z + this.offset.z * k);
    this.cam.lookAt(this.focus.x, this.focus.y + this.lookUp, this.focus.z);
  }
}

/** Keep an HTML element pinned over a 3D point. Returns an update() to call each frame. */
export function anchor(el, obj, camera, offsetY = 2.2) {
  const v = new THREE.Vector3();
  return () => {
    obj.getWorldPosition(v); v.y += offsetY; v.project(camera);
    const vis = v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
    el.style.display = vis ? '' : 'none';
    el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px)`;
  };
}

/** Flat arrow on the ground around the player, pointing at the current goal. */
export function guideArrow(color = '#ffd36e') {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.55); shape.lineTo(0.32, 0.1); shape.lineTo(0.12, 0.1); shape.lineTo(0.12, -0.3);
  shape.lineTo(-0.12, -0.3); shape.lineTo(-0.12, 0.1); shape.lineTo(-0.32, 0.1); shape.closePath();
  const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }));
  const g = new THREE.Group(); mesh.position.z = -1.3; g.add(mesh);
  g.userData.point = (from, to, t) => {
    if (!to) { g.visible = false; return; }
    const dx = to.x - from.x, dz = to.z - from.z;
    g.visible = Math.hypot(dx, dz) > 3;
    g.position.set(from.x, 0.06, from.z);
    g.rotation.y = Math.atan2(-dx, -dz);
    mesh.position.z = -1.3 - Math.sin(t * 5) * 0.15;
  };
  return g;
}

export const dist2D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
