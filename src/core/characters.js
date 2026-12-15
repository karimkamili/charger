import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { fit } from './loader.js';

// Both source models are skinned but ship no usable animation (Mehdi's only clip is a
// one-frame static pose). So we keep their skeletons as they are and drive a few bones
// procedurally: arms down out of T-pose, idle breathing, a simple walk cycle.

export const HEIGHTS = { wiam: 1.66, mehdi: 1.80 }; // Mehdi a bit taller than Wiam

const BONES = {
  upperArm: /(_L_Upperarm_|_R_Upperarm_|^LeftArm_|^RightArm_)/,
  foreArm: /(_L_Forearm_|_R_Forearm_|^LeftForeArm_|^RightForeArm_)/,
  thigh: /(_L_Thigh_|_R_Thigh_|^LeftUpLeg_|^RightUpLeg_)/,
  calf: /(_L_Calf_|_R_Calf_|^LeftLeg_|^RightLeg_)/,
  spine: /(_Spine01_|^Spine1_)/,
  head: /(_Head_|^Head_)/,
};

const _q = new THREE.Quaternion();
const _qa = new THREE.Quaternion();
const _qd = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };

export function makeCharacter(gltf, who) {
  const raw = SkeletonUtils.clone(gltf.scene);
  raw.traverse((o) => {
    if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; }
  });
  const rig = new Rig(raw);
  rig.restPose();
  const wrap = fit(raw, { height: HEIGHTS[who] });
  wrap.name = who;
  const ch = new Character(wrap, rig);
  return ch;
}

class Rig {
  constructor(root) {
    this.root = root;
    this.bones = {};
    root.updateMatrixWorld(true);
    const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const all = [];
    root.traverse((o) => { if (o.isBone) all.push(o); });
    for (const [key, re] of Object.entries(BONES)) {
      this.bones[key] = all.filter((b) => re.test(b.name)).map((b) => {
        // parent orientation & bone position in model space (at rest)
        const pm = new THREE.Matrix4().multiplyMatrices(rootInv, b.parent.matrixWorld);
        const parentQ = new THREE.Quaternion(); pm.decompose(new THREE.Vector3(), parentQ, new THREE.Vector3());
        const pos = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(rootInv, b.matrixWorld));
        const e = { bone: b, rest: b.quaternion.clone(), parentQ, parentQi: parentQ.clone().invert(), side: Math.sign(pos.x) || 1 };
        // rest direction of the bone (towards its first child), in model space
        const child = b.children.find((c) => c.isBone);
        if (child) {
          const cp = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(rootInv, child.matrixWorld));
          e.dir = cp.sub(pos).normalize();
        }
        return e;
      });
    }
    this.found = Object.fromEntries(Object.entries(this.bones).map(([k, v]) => [k, v.length]));
  }
  /** rotate a bone by `angle` around a model-space axis, on top of its rest rotation */
  set(entry, axis, angle, extra) {
    _qa.setFromAxisAngle(AX[axis], angle);
    _q.copy(entry.parentQi).multiply(_qa).multiply(entry.parentQ);
    if (extra) _q.multiply(extra);
    entry.bone.quaternion.copy(_q).multiply(entry.rest);
  }
  restPose() { this.pose(0, 0, 0); }
  pose(walk, phase, t, hug = 0, lift = 0) {
    // arms: down from T-pose (rotate around forward axis), plus a swing when walking
    for (const e of this.bones.upperArm) {
      // hang the arm down along the body (a little outwards), whatever its rest pose (T or A)
      const target = _v.set(e.side * (0.17 + Math.sin(t * 1.1) * 0.01), -1, 0.04).normalize();
      if (hug > 0) target.lerp(_v2.set(e.side * 0.6, lift, 0.8).normalize(), hug).normalize(); // arms forward
      _qd.setFromUnitVectors(e.dir || _v2.set(e.side, 0, 0), target);
      _qa.setFromAxisAngle(AX.x, Math.sin(phase + (e.side > 0 ? 0 : Math.PI)) * 0.35 * walk + Math.sin(t * 1.3) * 0.02);
      _qa.multiply(_qd); // swing on top of the hang
      e.bone.quaternion.copy(e.parentQi).multiply(_qa).multiply(e.parentQ).multiply(e.rest);
    }
    for (const e of this.bones.foreArm) {
      if (hug > 0) { // wrap inwards
        _qa.setFromAxisAngle(AX.x, -0.15); _qd.setFromAxisAngle(AX.y, -e.side * 1.7 * hug).multiply(_qa);
        e.bone.quaternion.copy(e.parentQi).multiply(_qd).multiply(e.parentQ).multiply(e.rest);
      }
      else this.set(e, 'x', -0.15 - 0.2 * walk);
    }
    for (const e of this.bones.thigh) this.set(e, 'x', Math.sin(phase + (e.side > 0 ? Math.PI : 0)) * 0.45 * walk);
    for (const e of this.bones.calf) this.set(e, 'x', Math.max(0, Math.sin(phase + (e.side > 0 ? Math.PI : 0) - 1.2)) * 0.7 * walk);
    for (const e of this.bones.spine) this.set(e, 'x', Math.sin(t * 1.6) * 0.015);
  }
}

export class Character {
  constructor(obj, rig) {
    this.obj = obj; this.rig = rig;
    this.walk = 0; this.phase = 0; this.t = Math.random() * 10;
    this.speed = 0; this.blush = 0; this.hug = 0; this.hugLift = 0;
  }
  /** call every frame. moving: current speed in m/s */
  update(dt, moving = 0) {
    this.t += dt;
    this.walk += ((moving > 0.05 ? 1 : 0) - this.walk) * Math.min(1, dt * 6);
    this.phase += dt * (2 + moving * 3.2);
    this.rig.pose(this.walk, this.phase, this.t, this.hug, this.hugLift);
    const inner = this.obj.children[0];
    inner.position.y = inner.userData.baseY ?? (inner.userData.baseY = inner.position.y);
    inner.position.y += Math.abs(Math.sin(this.phase)) * 0.035 * this.walk + Math.sin(this.t * 1.6) * 0.004;
  }
  /** turn smoothly towards a world direction */
  face(dx, dz, dt, rate = 8) {
    if (Math.abs(dx) + Math.abs(dz) < 1e-4) return;
    const target = Math.atan2(dx, dz);
    let d = target - this.obj.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.obj.rotation.y += d * Math.min(1, dt * rate);
  }
}

/** Swap every material for flat black (sunset silhouette) and back. */
export function silhouette(ch, on) {
  ch.obj.traverse((o) => {
    if (!o.isMesh) return;
    if (on) { if (!o.userData.mat) o.userData.mat = o.material; o.material = SIL; }
    else if (o.userData.mat) { o.material = o.userData.mat; }
  });
}
const SIL = new THREE.MeshBasicMaterial({ color: '#120a14', fog: false });
