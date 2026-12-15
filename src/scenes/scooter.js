import * as THREE from 'three';

// Mehdi's scooter: a small low-poly model built in code (not in the asset pack).
// Faces +X. Length ≈ 1.8 m. `rider` adds a simple stylized rider silhouette.
export function makeScooter({ color = '#d94a3a', rider = true, helmet: helmetColor = '#f2f2f2', shirt = '#2b2140' } = {}) {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.2, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.8, flatShading: true });
  const chrome = new THREE.MeshStandardMaterial({ color: '#ddd', roughness: 0.2, metalness: 0.9, flatShading: true });
  const seat = new THREE.MeshStandardMaterial({ color: '#3b2a24', roughness: 0.9, flatShading: true });
  const light = new THREE.MeshBasicMaterial({ color: '#fff6c8' });

  const wheelGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.12, 14); wheelGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.14, 8); hubGeo.rotateX(Math.PI / 2);
  const wheels = [];
  for (const x of [-0.62, 0.66]) {
    const w = new THREE.Group();
    w.add(new THREE.Mesh(wheelGeo, dark), new THREE.Mesh(hubGeo, chrome));
    w.position.set(x, 0.27, 0); g.add(w); wheels.push(w);
  }
  // rear body (rounded "vespa" bump)
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), paint);
  body.scale.set(1.35, 0.85, 0.75); body.position.set(-0.45, 0.42, 0); g.add(body);
  // floorboard
  const floor = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.38), dark); floor.position.set(0.12, 0.36, 0); g.add(floor);
  // leg shield
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 0.44), paint); shield.position.set(0.5, 0.68, 0); shield.rotation.z = -0.25; g.add(shield);
  // front mudguard
  const guard = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), paint);
  guard.scale.set(1, 0.55, 0.5); guard.position.set(0.66, 0.5, 0); g.add(guard);
  // steering column + handlebar + headlight
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), chrome); col.position.set(0.58, 0.95, 0); col.rotation.z = -0.25; g.add(col);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 6), dark); bar.rotation.x = Math.PI / 2; bar.position.set(0.5, 1.28, 0); g.add(bar);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.12, 10), paint); head.rotation.z = Math.PI / 2; head.position.set(0.6, 1.2, 0); g.add(head);
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.075, 10), light); lamp.rotation.y = Math.PI / 2; lamp.position.set(0.665, 1.2, 0); g.add(lamp);
  // seat
  const s = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.3), seat); s.position.set(-0.4, 0.82, 0); g.add(s);
  // tail light
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.14), new THREE.MeshBasicMaterial({ color: '#ff3030' })); tail.position.set(-1.02, 0.62, 0); g.add(tail);

  if (rider) {
    const skin = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.9, flatShading: true });
    const helmet = new THREE.MeshStandardMaterial({ color: helmetColor, roughness: 0.35, flatShading: true });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.45, 3, 8), skin); torso.position.set(-0.3, 1.28, 0); torso.rotation.z = -0.25; g.add(torso);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), helmet); hd.position.set(-0.18, 1.75, 0); g.add(hd);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.5, 2, 6), skin); arm.position.set(0.1, 1.38, 0.16); arm.rotation.z = -1.15; g.add(arm);
    const arm2 = arm.clone(); arm2.position.z = -0.16; g.add(arm2);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.45, 2, 6), skin); leg.position.set(0.0, 0.85, 0.13); leg.rotation.z = 1.2; g.add(leg);
    const leg2 = leg.clone(); leg2.position.z = -0.13; g.add(leg2);
  }
  g.userData.wheels = wheels;
  g.userData.spin = (dist) => wheels.forEach((w) => (w.rotation.z = -dist / 0.27));
  return g;
}
