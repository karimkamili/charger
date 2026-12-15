import * as THREE from 'three';

export const PRESETS = {
  // golden hour (happy scenes)
  golden: { top: '#3b2a63', mid: '#e8708a', horizon: '#ffb86b', sun: '#fff0c0', fog: '#e9907a', hemiSky: '#ffd2a1', hemiGround: '#5a3a5e', sunLight: '#ffc58a', sunDir: [0.22, 0.07, -1], exposure: 1.05 },
  // cold blue night (sad scenes)
  // cold Casablanca night (first date walk)
  night: { top: '#050817', mid: '#101a36', horizon: '#2b3b62', sun: '#e6eeff', fog: '#141d36', hemiSky: '#7d97c8', hemiGround: '#0d1120', sunLight: '#9fb8ff', sunDir: [-0.35, 0.32, -1], hemiI: 1.35, sunI: 1.0, fogNear: 25, fogFar: 140 },
  cold: { top: '#0b1428', mid: '#1f3556', horizon: '#4c6c8f', sun: '#bcd4ff', fog: '#33496a', hemiSky: '#8fb0d8', hemiGround: '#141b2b', sunLight: '#9fb8e6', sunDir: [-0.4, 0.5, -1], exposure: 0.9 },
};

/** Big gradient sky dome with a soft sun glow. */
export function makeSky(p) {
  const sunDir = new THREE.Vector3(...p.sunDir).normalize();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(p.top) }, mid: { value: new THREE.Color(p.mid) },
      horizon: { value: new THREE.Color(p.horizon) }, sunCol: { value: new THREE.Color(p.sun) },
      sunDir: { value: sunDir },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform vec3 top, mid, horizon, sunCol, sunDir; varying vec3 vDir;
      void main(){
        float y = vDir.y;
        vec3 c = mix(horizon, mid, smoothstep(0.0, 0.18, y));
        c = mix(c, top, smoothstep(0.15, 0.6, y));
        c = mix(c, horizon*0.7, smoothstep(0.0, -0.2, y));
        float d = max(dot(normalize(vDir), sunDir), 0.0);
        c += sunCol * (pow(d, 600.0)*1.6 + pow(d, 24.0)*0.45 + pow(d, 4.0)*0.12);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), mat);
  sky.renderOrder = -1;
  return sky;
}

/** Calm sea with a sun glitter path. */
export function makeSea(p, size = 2000) {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    uniforms: { time: { value: 0 }, deep: { value: new THREE.Color(p.top).lerp(new THREE.Color('#203a5a'), 0.5) }, shine: { value: new THREE.Color(p.horizon) }, sunDir: { value: new THREE.Vector3(...p.sunDir).normalize() } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float time; uniform vec3 deep, shine, sunDir; varying vec3 vW;
      void main(){
        vec3 v = normalize(vW - cameraPosition);
        float wave = sin(vW.x*0.15 + time*1.2)*0.5 + sin(vW.z*0.23 - time*0.9)*0.5 + sin((vW.x+vW.z)*0.6+time*2.)*0.3;
        vec3 r = reflect(v, normalize(vec3(wave*0.04, 1.0, wave*0.03)));
        float s = pow(max(dot(r, sunDir), 0.0), 60.0);
        float fres = pow(1.0 - max(-v.y, 0.0), 4.0);
        vec3 c = mix(deep, shine, fres*0.8) + shine*s*1.6;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  sea.rotation.x = -Math.PI / 2;
  sea.userData.tick = (t) => (mat.uniforms.time.value = t);
  return sea;
}

export function makeLights(scene, p) {
  scene.add(new THREE.HemisphereLight(p.hemiSky, p.hemiGround, p.hemiI ?? 1.6));
  const sun = new THREE.DirectionalLight(p.sunLight, p.sunI ?? 2.2);
  // light comes from where the sun is in the sky, a bit higher so façades get some light
  sun.position.set(p.sunDir[0] * 80, Math.max(25, p.sunDir[1] * 80), p.sunDir[2] * 80);
  scene.add(sun);
  scene.fog = new THREE.Fog(p.fog, p.fogNear ?? 60, p.fogFar ?? 750);
  return sun;
}
