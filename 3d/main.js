// Third Impact 3D — GeoFront, flooded sector.
// World renders to an HDR target -> ASCII glyph post-process. The pilot renders to its own target and is
// composited crisp on top with a depth test against the world, so pillars still hide him.
import * as THREE from 'three';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const dampAngle = (a, b, rate, dt) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * (1 - Math.exp(-rate * dt)); };
const hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------- renderer ----------------
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const BG = new THREE.Color(0x05080a);
scene.background = BG;
scene.fog = new THREE.Fog(0x07131a, 42, 70); // depth haze: lower = farther from the camera

// orthographic: real 3D lighting and depth, but it reads flat like a 2D isometric game
const VIEW_H = 15;
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 140);
const CHAR = 1; // layer for the pilot

// ---------------- materials ----------------
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...o });
const stone = M(0x8695a3), stone2 = M(0x6e7d8a), stoneDark = M(0x4b5864), stoneLight = M(0x9fadb8), bone = M(0xd8d4c8, { roughness: 0.55 }), black = M(0x000000, { roughness: 1 });

const walkables = [], solids = [];
function add(m, o = {}) { m.castShadow = m.receiveShadow = true; scene.add(m); if (o.walk) walkables.push(m); if (o.solid) solids.push(m); return m; }
function box(w, h, d, x, y, z, mat = stone, o = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z);
  if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; if (o.rx) m.rotation.x = o.rx; return add(m, o);
}
// instancing: one draw call per part type, so the temple can be dense
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function inst(geo, mat, list, o = {}) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((t, i) => { _p.set(t[0], t[1], t[2]); _q.setFromEuler(_e.set(t[4] || 0, t[3] || 0, t[5] || 0)); _s.set(t[6] ?? 1, t[7] ?? 1, t[8] ?? 1); im.setMatrixAt(i, _m.compose(_p, _q, _s)); if (o.tint) im.setColorAt(i, new THREE.Color().setScalar(1 - hash(i, t[0]) * o.tint)); });
  return add(im, o);
}
function rock(r, x, y, z, mat = stoneDark, solid = true) {
  const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.75 + hash(i, r * 10 + x) * 0.45; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.y = hash(x, z) * 6; return add(m, { solid });
}
// fluted shaft: 12 flutes carved into the radius
function flutedShaft(r, h) {
  const g = new THREE.CylinderGeometry(r, r * 1.06, h, 36, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - 0.07 * Math.pow(0.5 + 0.5 * Math.cos(a * 12), 2); p.setX(i, x * k); p.setZ(i, z * k); }
  g.computeVertexNormals(); return g;
}

// ---------------- the flooded nave ----------------
const TOP = 4.3, COLH = 5.2;
// landing at the waterline
box(5.4, 2.4, 5.4, 4.3, 0.3 - 1.2, 0, stone, { walk: true });
// the great stair, with a darker nosing on every tread
for (let i = 0; i < 16; i++) { const top = 0.3 + (i + 1) * 0.25, x = 1.6 - i * 0.6 - 0.3; box(0.6, top + 2, 5, x, top / 2 - 1, 0, i % 2 ? stone : stone2, { walk: true }); box(0.08, 0.06, 5, x + 0.28, top - 0.03, 0, stoneDark); }
for (const s of [-1, 1]) for (let i = 0; i < 16; i++) if (hash(i, s) > 0.3) { const top = 0.3 + (i + 1) * 0.25, h = 0.3 + hash(i, s + 3) * 0.6; box(0.56, h, 0.35, 1.6 - i * 0.6 - 0.3, top + h / 2, s * 2.65, stoneDark, { solid: true }); }
// the nave floor: one walkable slab + instanced flagstones with jitter
box(27, TOP + 2, 19, -21.1, TOP / 2 - 1, 0, stoneDark, { walk: true });
{
  const tiles = []; for (let x = -34.2; x < -7.8; x += 1.2) for (let z = -9.2; z < 9.4; z += 1.2) if (hash(x, z) > 0.04) tiles.push([x + 0.6, TOP + 0.02 + hash(z, x) * 0.03, z + 0.6, (hash(x * 3, z) - 0.5) * 0.06]);
  inst(new THREE.BoxGeometry(1.14, 0.06, 1.14), stone, tiles, { tint: 0.35 });
}
// colonnades: two rows of fluted columns carrying arcades
{
  const cols = [], plinths = [], caps = [], arches = [], frieze = [];
  for (const z of [-4.2, 4.2]) for (let k = 0; k < 9; k++) {
    const x = -9.5 - k * 3, broken = hash(k, z) > 0.84, h = broken ? 1.5 + hash(z, k) * 2 : COLH;
    plinths.push([x, TOP + 0.25, z]); cols.push([x, TOP + 0.5 + h / 2, z, hash(k, z * 2) * 3, 0, 0, 1, h / COLH, 1]);
    if (!broken) caps.push([x, TOP + 0.5 + COLH + 0.2, z]);
    if (k < 8 && !broken && hash(k + 1, z) <= 0.84) { arches.push([x - 1.5, TOP + 0.9 + COLH, z]); frieze.push([x - 1.5, TOP + COLH + 2.9, z]); }
  }
  inst(flutedShaft(0.46, COLH), stoneLight, cols, { solid: true, tint: 0.15 });
  inst(new THREE.BoxGeometry(1.3, 0.5, 1.3), stone2, plinths, { solid: true });
  inst(new THREE.BoxGeometry(1.35, 0.42, 1.35), stone, caps);
  inst(new THREE.TorusGeometry(1.5, 0.3, 10, 24, Math.PI), stone, arches);
  inst(new THREE.BoxGeometry(3, 1.6, 0.7), stone2, frieze, { tint: 0.2 });
}
// outer walls with pilasters and dark niches
{
  const pil = [], niche = [];
  for (const z of [-9.6, 9.6]) { box(27, 10, 0.8, -21.1, TOP + 5, z, stone2, { solid: true }); for (let k = 0; k < 9; k++) { const x = -9.5 - k * 3; pil.push([x, TOP + 4.5, z - Math.sign(z) * 0.5]); niche.push([x - 1.5, TOP + 2.2, z - Math.sign(z) * 0.38]); } }
  inst(new THREE.BoxGeometry(0.8, 9, 0.5), stone, pil, { solid: true });
  inst(new THREE.BoxGeometry(1.3, 3.2, 0.12), black, niche);
}
// the apse: sealed door at the far end of the nave
box(1.2, 11, 7, -34.8, TOP + 5.5, -6.3, stone2, { solid: true }); box(1.2, 11, 7, -34.8, TOP + 5.5, 6.3, stone2, { solid: true });
box(1.2, 4, 5.6, -34.8, TOP + 9, 0, stone2); box(4, 12, 9, -37.5, TOP + 6, 0, black, { solid: true });
for (let i = 0; i < 3; i++) box(1, 0.2, 6 - i, -33.6 + i * 0.5, TOP + 0.1 + i * 0.2, 0, stone, { walk: true });
// columns standing in the lake beside the stair, some snapped
{
  const lc = [], lp = [];
  for (const z of [-4.2, 4.2]) for (let k = 0; k < 4; k++) { const x = 1.5 - k * 3, h = hash(k, z + 7) > 0.5 ? COLH + 3 : 1.5 + hash(z, k + 2) * 3; lc.push([x, h / 2 - 0.4, z, hash(k, z) * 3, 0, 0, 1, h / COLH, 1]); lp.push([x, 0.15, z]); }
  inst(flutedShaft(0.46, COLH), stoneLight, lc, { solid: true, tint: 0.2 });
  inst(new THREE.BoxGeometry(1.3, 0.6, 1.3), stone2, lp, { solid: true });
  inst(new THREE.TorusGeometry(1.5, 0.3, 10, 24, Math.PI), stone, [[-6, 6.3, 4.2], [0, 7, -4.2]]);
}
// half-sunk arcades out in the lake
inst(new THREE.TorusGeometry(2.2, 0.4, 10, 24, Math.PI), stone2, [[9, -0.3, 5, 0.6], [13, -0.6, -1, 1.2], [-3, -0.5, 10, 0.2], [6, -0.4, -12, 0.9]]);
// fallen drums and rubble in the nave
inst(new THREE.CylinderGeometry(0.46, 0.46, 0.9, 20), stoneLight, [[-15, TOP + 0.46, 1.4, 0.4, 0, Math.PI / 2], [-22, TOP + 0.46, -1.8, 1.1, 0, Math.PI / 2], [-26.5, TOP + 0.46, 2.2, 2, 0, Math.PI / 2]], { solid: true });
[[3, -3.6, 0.9], [6.8, 3.2, 0.7], [-2, 3.6, 1.1], [0.5, -3.9, 0.8], [7.4, -2.8, 0.6], [12, 2, 1.2], [-5.5, -3.2, 1.0], [-6.5, 3.4, 1.0]].forEach(([x, z, r]) => rock(r, x, 0.1, z));
[[-12, 2.6, 0.3], [-18, -2.9, 0.4], [-24, 3.1, 0.35], [-29, -2.2, 0.3], [-11, -7.5, 0.5], [-20, 7.6, 0.45]].forEach(([x, z, r]) => rock(r, x, TOP + 0.1, z, stone2));
// broken pier east of the landing
[[8.3, 1.6], [9.9, 1.2], [11.8, 1.5]].forEach(([x, w]) => box(w, 2.4, 1.3, x, 0.35 - 1.2, 0, stone2, { walk: true }));
// enclose the lake: tall arcaded walls rise out of the water on the far sides, so every frame is full of architecture
{
  const wallBays = [], wpil = [], warch = [], wdark = [];
  for (let x = -7; x <= 22; x += 3.2) { wallBays.push([x, 5, -14.5]); wpil.push([x - 1.6, 5.5, -13.9]); warch.push([x, 7.2, -13.85]); wdark.push([x, 3.6, -14.05]); }
  for (let z = -13; z <= 14; z += 3.2) { wallBays.push([23, 5, z, Math.PI / 2]); wpil.push([22.4, 5.5, z - 1.6]); warch.push([22.35, 7.2, z, Math.PI / 2]); wdark.push([22.55, 3.6, z, Math.PI / 2]); }
  inst(new THREE.BoxGeometry(3.2, 14, 1), stone2, wallBays, { tint: 0.25 });
  inst(new THREE.BoxGeometry(0.9, 15, 0.6), stone, wpil, { tint: 0.15 });
  inst(new THREE.TorusGeometry(1.15, 0.22, 8, 20, Math.PI), stoneLight, warch);
  inst(new THREE.BoxGeometry(2.3, 7.2, 0.2), black, wdark);
  const rowC = []; for (let x = 4; x <= 20; x += 4) for (const z of [-9, 9]) rowC.push([x, (COLH + 2) / 2 - 0.6, z, hash(x, z) * 3, 0, 0, 1, (COLH + 2) / COLH, 1]);
  inst(flutedShaft(0.5, COLH), stoneLight, rowC, { solid: true, tint: 0.2 });
}
// braziers at the apse
const braziers = [];
for (const z of [-3.2, 3.2]) {
  box(0.7, 1.1, 0.7, -31.5, TOP + 0.55, z, stoneDark, { solid: true });
  const ember = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.6, 0.5) })); ember.position.set(-31.5, TOP + 1.25, z); scene.add(ember);
  const L = new THREE.PointLight(0xff8a3a, 22, 11, 1.6); L.position.set(-31.5, TOP + 1.7, z); scene.add(L); braziers.push(L);
}

// the Angel: a dead one, half-sunk in the lake. White mask, red core, ribs like a wreck.
const angel = new THREE.Group(); angel.position.set(10, -0.2, -10); angel.rotation.set(-1.05, -0.6, 0.15); scene.add(angel);
{
  const mask = new THREE.Mesh(new THREE.SphereGeometry(1.5, 28, 20), bone); mask.scale.set(1, 1.3, 0.55); angel.add(mask);
  for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), black); eye.scale.set(0.55, 0.85, 0.3); eye.position.set(s * 0.52, 0.35, 0.72); eye.rotation.z = s * 0.35; angel.add(eye); }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.2, 10), bone); beak.position.set(0, -0.55, 0.62); beak.rotation.x = Math.PI + 0.35; angel.add(beak);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 16), new THREE.MeshStandardMaterial({ color: 0x400404, emissive: 0xff1a10, emissiveIntensity: 2.2, roughness: 0.2 })); core.position.set(0, -2.4, 0.5); angel.add(core);
  for (let i = 0; i < 6; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(2.1 - i * 0.12, 0.11, 8, 28, Math.PI * 1.05), bone); rib.position.set(0, -1.6 - i * 0.62, -0.2); rib.rotation.set(0, Math.PI / 2, 0); angel.add(rib); }
  angel.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const L = new THREE.PointLight(0xff2a18, 14, 9, 1.8); L.position.set(9.5, 1.2, -8); scene.add(L);
}

// the lake: analytic waves; writes alpha 0 so the composite keeps it a smooth haze (no glyphs)
const timeU = { value: 0 };
{
  const g = new THREE.PlaneGeometry(160, 160, 160, 160);
  const mat = new THREE.MeshStandardMaterial({ color: 0x0a252c, roughness: 0.25, metalness: 0.0, emissive: 0x041d23, emissiveIntensity: 1 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = timeU;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `
        vec2 wp = position.xy;
        float a1 = wp.x * .55 + uTime * 1.1, a2 = (wp.x * .3 + wp.y * .7) * .8 - uTime * 1.4, a3 = wp.y * 1.3 + uTime * .7;
        float hz = sin(a1) * .05 + sin(a2) * .04 + sin(a3) * .02;
        float dx = cos(a1) * .55 * .05 + cos(a2) * .3 * .8 * .04;
        float dy = cos(a2) * .7 * .8 * .04 + cos(a3) * 1.3 * .02;
        vec3 objectNormal = normalize(vec3(-dx, -dy, 1.));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.xy, hz);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor = vec4(outgoingLight, 0.0);');
  };
  const w = new THREE.Mesh(g, mat); w.rotation.x = -Math.PI / 2; w.receiveShadow = true; scene.add(w);
}
// drifting dust
const dust = (() => {
  const n = 600, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = (hash(i, 1) - 0.5) * 50 - 8; p[i * 3 + 1] = hash(i, 2) * 10; p[i * 3 + 2] = (hash(i, 3) - 0.5) * 30; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xa6cdd2, size: 0.035, transparent: true, opacity: 0.22, depthWrite: false })); scene.add(pts); return pts;
})();

// ---------------- light ----------------
const hemi = new THREE.HemisphereLight(0x93abbd, 0x141d22, 1.05); scene.add(hemi);
const moon = new THREE.DirectionalLight(0xbcd4e0, 1.0); moon.position.set(-6, 14, 8); moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 60 }); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.03;
scene.add(moon, moon.target);
const doorGlow = new THREE.PointLight(0x5fd4e0, 8, 10, 1.5); doorGlow.position.set(-33, TOP + 2.5, 0); scene.add(doorGlow);
const carry = new THREE.PointLight(0xe6d890, 7, 6, 1.8); scene.add(carry); // warm light the pilot carries
scene.traverse(o => { if (o.isLight) { o.layers.enableAll(); if (o.shadow) o.shadow.camera.layers.enableAll(); } });

// ---------------- the pilot: procedural rig ----------------
function makePilot() {
  const skin = M(0xf0c6a4, { roughness: 0.7 }), shirt = M(0xe9edf0, { roughness: 0.8 }), pants = M(0x15171c, { roughness: 0.85 }), hair = M(0x2b211c, { roughness: 0.75 }), shoe = M(0xdfe4e8, { roughness: 0.6 }), dark = M(0x0a0a0c);
  const mats = [skin, shirt, pants, hair, shoe, dark];
  const mesh = (g, m, y = 0, x = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.layers.set(CHAR); o.layers.enable(0); return o; };
  const limb = (len, r, m) => { const p = new THREE.Group(); p.add(mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 4, 10), m, -len / 2)); return p; };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hips = new THREE.Group(); hips.position.y = 0.92; body.add(hips);
  hips.add(mesh(new THREE.BoxGeometry(0.3, 0.17, 0.19), pants, 0.02));
  const spine = new THREE.Group(); spine.position.y = 0.08; hips.add(spine);
  const torso = mesh(new THREE.CapsuleGeometry(0.15, 0.26, 4, 12), shirt, 0.22); torso.scale.set(1.2, 1, 0.75); spine.add(torso);
  const neck = new THREE.Group(); neck.position.y = 0.47; spine.add(neck);
  neck.add(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 8), skin, 0.02));
  const head = new THREE.Group(); head.position.y = 0.06; neck.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.115, 18, 14), skin, 0.1); skull.scale.set(0.95, 1.08, 1); head.add(skull);
  const cap = mesh(new THREE.SphereGeometry(0.128, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hair, 0.115, 0, -0.012); cap.rotation.x = -0.4; head.add(cap);
  for (let i = -2; i <= 2; i++) { const b = mesh(new THREE.ConeGeometry(0.03, 0.09, 5), hair, 0.15, i * 0.04, 0.095); b.rotation.x = Math.PI - 0.5; head.add(b); }
  for (const s of [-1, 1]) head.add(mesh(new THREE.BoxGeometry(0.026, 0.03, 0.01), dark, 0.095, s * 0.042, 0.11));
  // SDAT earphone wire: the thing he hides behind
  head.add(mesh(new THREE.SphereGeometry(0.018, 6, 6), dark, 0.08, 0.11, 0));
  const P = { root, body, hips, spine, neck, head, mats };
  for (const s of [1, -1]) { // +x is his left
    const sh = new THREE.Group(); sh.position.set(s * 0.2, 0.4, 0); spine.add(sh);
    const ua = limb(0.29, 0.042, skin); sh.add(ua); ua.add(mesh(new THREE.CylinderGeometry(0.062, 0.058, 0.15, 10), shirt, -0.06));
    const fa = limb(0.27, 0.038, skin); fa.position.y = -0.29; ua.add(fa); fa.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), skin, -0.29));
    const th = limb(0.44, 0.068, pants); th.position.set(s * 0.09, -0.04, 0); hips.add(th);
    const sn = limb(0.42, 0.055, pants); sn.position.y = -0.44; th.add(sn);
    const ft = new THREE.Group(); ft.position.y = -0.42; sn.add(ft); ft.add(mesh(new THREE.BoxGeometry(0.1, 0.07, 0.24), shoe, -0.025, 0, 0.045));
    P[s > 0 ? 'L' : 'R'] = { sh, ua, fa, th, sn, ft };
  }
  return P;
}
const pilot = makePilot(); scene.add(pilot.root);
const pilotMats = pilot.mats;

// ---------------- input ----------------
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'KeyF') comp.uniforms.uAscii.value = 1 - comp.uniforms.uAscii.value; });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

// ---------------- movement + collision ----------------
const S = { pos: new THREE.Vector3(-9.2, 4.3, 0.4), vel: new THREE.Vector2(), yaw: -Math.PI / 2, phase: 0, w: 0, run: 0, lean: 0, look: 0 };
const ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0), tmpO = new THREE.Vector3(), tmpD = new THREE.Vector3();
function groundAt(x, z, y) { tmpO.set(x, y + 0.9, z); ray.set(tmpO, DOWN); ray.far = 3; const h = ray.intersectObjects(walkables, false)[0]; return h ? h.point.y : null; }
function blocked(x, z, dx, dz) {
  const len = Math.hypot(dx, dz); if (len < 1e-6) return false;
  tmpD.set(dx / len, 0, dz / len); ray.far = 0.3 + len;
  for (const hy of [0.35, 1.1]) { tmpO.set(x, S.pos.y + hy, z); ray.set(tmpO, tmpD); if (ray.intersectObjects(solids, false).length) return true; }
  return false;
}
function tryMove(dx, dz) {
  const nx = S.pos.x + dx, nz = S.pos.z + dz, g = groundAt(nx, nz, S.pos.y);
  if (g === null || g - S.pos.y > 0.42 || S.pos.y - g > 1.2 || blocked(S.pos.x, S.pos.z, dx, dz)) return false;
  S.pos.x = nx; S.pos.z = nz; S.gy = g; return true;
}
const camYaw = Math.PI / 4;
function updatePilot(dt, t) {
  const ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  const il = Math.hypot(ix, iz), running = keys.ShiftLeft || keys.ShiftRight;
  // camera-relative input
  const c = Math.cos(camYaw), s = Math.sin(camYaw);
  const tx = il ? (ix * c + iz * s) / il : 0, tz = il ? (-ix * s + iz * c) / il : 0, spd = il ? (running ? 4.6 : 2.0) : 0;
  const acc = il ? 9 : 11;
  S.vel.x = damp(S.vel.x, tx * spd, acc, dt); S.vel.y = damp(S.vel.y, tz * spd, acc, dt);
  const ox = S.pos.x, oz = S.pos.z, mx = S.vel.x * dt, mz = S.vel.y * dt;
  if (!tryMove(mx, mz)) { if (!tryMove(mx, 0)) S.vel.x *= 0.5; if (!tryMove(0, mz)) S.vel.y *= 0.5; }
  const moved = Math.hypot(S.pos.x - ox, S.pos.z - oz), speed = moved / Math.max(dt, 1e-4);
  if (S.gy === undefined) S.gy = groundAt(S.pos.x, S.pos.z, S.pos.y) ?? S.pos.y;
  S.pos.y = damp(S.pos.y, S.gy, S.gy > S.pos.y ? 22 : 14, dt);
  // facing + turn lean
  if (Math.hypot(S.vel.x, S.vel.y) > 0.15) { const ty = Math.atan2(S.vel.x, S.vel.y), prev = S.yaw; S.yaw = dampAngle(S.yaw, ty, 10, dt); const av = ((S.yaw - prev + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; S.lean = damp(S.lean, clamp(-av / dt * 0.05 * (speed / 3), -0.25, 0.25), 8, dt); }
  else S.lean = damp(S.lean, 0, 6, dt);
  // gait weights; phase is driven by distance so feet don't skate
  S.w = damp(S.w, clamp(speed / 1.6, 0, 1), 10, dt); S.run = damp(S.run, clamp((speed - 2.2) / 2, 0, 1), 6, dt);
  const stride = THREE.MathUtils.lerp(1.3, 2.3, S.run); S.phase += moved / stride * Math.PI * 2;
  pose(t);
}
function pose(t) {
  const P = pilot, w = S.w, r = S.run, ph = S.phase, idle = 1 - w, br = Math.sin(t * 1.7);
  const legA = THREE.MathUtils.lerp(0.42, 0.72, r) * w, kneeA = THREE.MathUtils.lerp(0.75, 1.35, r) * w, armA = THREE.MathUtils.lerp(0.32, 0.95, r) * w;
  for (const [side, off] of [['L', 0], ['R', Math.PI]]) {
    const L = P[side], p = ph + off, sg = side === 'L' ? 1 : -1;
    L.th.rotation.x = Math.sin(p) * legA - 0.04 * idle;
    L.sn.rotation.x = -Math.max(0, Math.cos(p)) * kneeA - 0.12 * w - 0.06 * idle;
    L.ft.rotation.x = -(L.th.rotation.x + L.sn.rotation.x) * 0.7;
    L.th.rotation.z = sg * 0.03;
    // arms swing against the legs; Shinji's hang close to his body when he stands
    L.ua.rotation.x = -Math.sin(p) * armA + idle * (0.04 + Math.sin(t * 0.9 + off) * 0.02);
    L.ua.rotation.z = sg * (0.06 + 0.06 * r + idle * 0.02);
    L.fa.rotation.x = 0.18 + THREE.MathUtils.lerp(0.12, 1.25, r) * w + Math.max(0, -Math.sin(p)) * 0.25 * w;
  }
  P.hips.position.y = 0.92 - w * (0.03 + 0.045 * r) * (0.5 - 0.5 * Math.cos(2 * ph)) - idle * 0.01 * (1 + br) * 0.5;
  P.hips.rotation.y = Math.sin(ph) * 0.13 * w; P.hips.rotation.z = Math.cos(ph) * 0.04 * w;
  P.spine.rotation.y = -Math.sin(ph) * 0.2 * w; P.spine.rotation.x = 0.07 + 0.2 * r + br * 0.012 * idle;
  P.spine.scale.set(1 + br * 0.008 * idle, 1, 1 + br * 0.012 * idle);
  // he looks at the floor; now and then, at the gate
  S.look = damp(S.look, idle * Math.sin(t * 0.31) * 0.45, 2, 1 / 60);
  P.head.rotation.x = 0.14 - 0.1 * r + Math.sin(ph * 2) * 0.02 * w; P.head.rotation.y = S.look - P.spine.rotation.y * 0.6;
  P.body.rotation.z = S.lean;
  P.root.position.copy(S.pos); P.root.rotation.y = S.yaw;
}

// ---------------- camera ----------------
const camState = { t: new THREE.Vector3().copy(S.pos), dist: 50, pitch: 0.92 };
function updateCamera(dt) {
  const look = tmpO.set(S.pos.x + S.vel.x * 0.35, S.pos.y + 0.9, S.pos.z + S.vel.y * 0.35);
  camState.t.x = damp(camState.t.x, look.x, 3.2, dt); camState.t.y = damp(camState.t.y, look.y, 2.4, dt); camState.t.z = damp(camState.t.z, look.z, 3.2, dt);
  const d = camState.dist, p = camState.pitch;
  camera.position.set(camState.t.x + Math.sin(camYaw) * Math.cos(p) * d, camState.t.y + Math.sin(p) * d, camState.t.z + Math.cos(camYaw) * Math.cos(p) * d);
  camera.lookAt(camState.t);
  moon.position.set(camState.t.x - 6, camState.t.y + 14, camState.t.z + 8); moon.target.position.copy(camState.t);
}

// ---------------- render targets + ASCII composite ----------------
let rtEnv, rtChar;
// big mixed charset: cells of similar brightness pick different glyphs, so surfaces read as text, not stripes
const CHARS = ` .'\`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$`;
const atlasCanvas = document.createElement('canvas'), atlas = new THREE.CanvasTexture(atlasCanvas);
atlas.minFilter = atlas.magFilter = THREE.NearestFilter; atlas.generateMipmaps = false;
function buildAtlas(cw, ch) {
  const font = `500 ${Math.floor(ch * 0.95)}px Menlo, Consolas, "DejaVu Sans Mono", monospace`;
  const t = document.createElement('canvas'); t.width = cw; t.height = ch; const tx = t.getContext('2d', { willReadFrequently: true });
  tx.font = font; tx.textAlign = 'center'; tx.textBaseline = 'middle'; tx.fillStyle = '#fff';
  const cov = [...CHARS].map(c => { tx.clearRect(0, 0, cw, ch); tx.fillText(c, cw / 2, ch / 2 + 1); const d = tx.getImageData(0, 0, cw, ch).data; let s = 0; for (let i = 3; i < d.length; i += 4) s += d[i]; return { c, s }; }).sort((a, b) => a.s - b.s);
  atlasCanvas.width = cw * cov.length; atlasCanvas.height = ch; const ax = atlasCanvas.getContext('2d');
  ax.font = font; ax.textAlign = 'center'; ax.textBaseline = 'middle'; ax.fillStyle = '#fff';
  cov.forEach((g, i) => ax.fillText(g.c, i * cw + cw / 2, ch / 2 + 1));
  atlas.image = atlasCanvas; atlas.needsUpdate = true; return cov.length;
}
const comp = new THREE.ShaderMaterial({
  uniforms: { tEnv: { value: null }, tEnvD: { value: null }, tChar: { value: null }, tCharD: { value: null }, tAtlas: { value: atlas }, uRes: { value: new THREE.Vector2() }, uCell: { value: new THREE.Vector2(8, 13) }, uN: { value: 20 }, uTime: { value: 0 }, uAscii: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
    uniform sampler2D tEnv, tEnvD, tChar, tCharD, tAtlas; uniform vec2 uRes, uCell; uniform float uN, uTime, uAscii; varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
    float bayer(vec2 a){ a = floor(mod(a, 4.)); return mod(a.x*8. + a.y*4. + a.x*a.y*2., 16.) / 16.; }
    float luma(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
    void main(){
      vec2 fc = gl_FragCoord.xy, uv = fc / uRes;
      vec2 c = floor(fc / uCell), ip = (fc - c * uCell) / uCell, cu = (c + .5) * uCell / uRes, d = uCell / uRes * .32;
      vec3 col = aces((texture2D(tEnv, cu).rgb * 2. + texture2D(tEnv, cu + d).rgb + texture2D(tEnv, cu - d).rgb + texture2D(tEnv, cu + vec2(d.x, -d.y)).rgb + texture2D(tEnv, cu + vec2(-d.x, d.y)).rgb) / 6. * 1.8);
      float l = luma(col);
      float flow = sin(c.x * .21 + c.y * .13 + uTime * 1.3) * sin(c.y * .17 - c.x * .07 - uTime * .9);
      float lv = clamp(pow(clamp(l * 2.6, 0., 1.), .55) + (bayer(c) - .5) * .05 + flow * .045, 0., .999);
      float rnd = fract(sin(dot(c + floor(uTime * 3. + fract(sin(dot(c, vec2(7.1, 3.7))) * 91.) * 6.), vec2(12.9898, 78.233))) * 43758.5453);
      float gi = lv < .05 ? 0. : clamp(floor(lv * (uN - 1.) + (rnd - .5) * 9.), 1., uN - 1.);
      float m = texture2D(tAtlas, vec2((gi + ip.x) / uN, ip.y)).a;
      vec3 px = aces(texture2D(tEnv, uv).rgb * 1.8);
      vec3 base = mix(col, px, .45);
      float water = 1. - texture2D(tEnv, uv).a; // the lake writes alpha 0: keep it a smooth glowing haze
      vec3 o = mix(px, mix(base * .035 + col * m * (1.7 + 2.2 * l), px * 1.1 + px * m * .3, water), uAscii);
      // soft bloom from the HDR mip chain: lamps and the core bleed through the glyph grid
      vec3 bl = textureLod(tEnv, uv, 3.).rgb * .5 + textureLod(tEnv, uv, 5.).rgb * .8;
      o += aces(max(bl - .7, 0.)) * .35;
      // the pilot: crisp, depth-tested against the world, with a thin dark outline
      vec4 ch = texture2D(tChar, uv); float cd = texture2D(tCharD, uv).r, ed = texture2D(tEnvD, uv).r;
      float vis = ch.a * step(cd, ed + 2e-5);
      vec2 px1 = 1.5 / uRes; float na = 0.;
      for (int k = 0; k < 4; k++) { vec2 o2 = k == 0 ? vec2(px1.x, 0.) : k == 1 ? vec2(-px1.x, 0.) : k == 2 ? vec2(0., px1.y) : vec2(0., -px1.y);
        na = max(na, texture2D(tChar, uv + o2).a * step(texture2D(tCharD, uv + o2).r, texture2D(tEnvD, uv + o2).r + 2e-5)); }
      o *= 1. - .75 * na * (1. - vis);
      // the pilot is glyphs too: half-size cells sampled from his own layer, over a faint fill so the silhouette holds
      vec2 cell2 = uCell * .5, c2 = floor(fc / cell2), ip2 = (fc - c2 * cell2) / cell2;
      vec3 pc = aces(texture2D(tChar, (c2 + .5) * cell2 / uRes).rgb * 1.5); float pl = luma(pc);
      float r2 = fract(sin(dot(c2 + floor(uTime * 5.), vec2(12.9898, 78.233))) * 43758.5453);
      float g2 = clamp(floor(pow(clamp(pl * 2.2, 0., 1.), .6) * (uN - 1.) + (r2 - .5) * 6.), 1., uN - 1.);
      float m2 = texture2D(tAtlas, vec2((g2 + ip2.x) / uN, ip2.y)).a;
      o = mix(o, pc * (.3 + m2 * 1.6), vis);
      vec2 q = uv - .5; o *= 1. - .65 * pow(length(q * vec2(1., .9)) * 1.35, 2.4);
      o += (fract(sin(dot(fc, vec2(12.9898, 78.233)) + uTime) * 43758.5453) - .5) * .008;
      gl_FragColor = vec4(pow(max(o, 0.), vec3(1. / 2.2)), 1.);
    }`,
  depthTest: false, depthWrite: false,
});
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), comp), quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quadScene.add(quad);

function makeRT(w, h, mips) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter });
  rt.depthTexture = new THREE.DepthTexture(w, h); return rt;
}
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  const W = renderer.domElement.width, H = renderer.domElement.height;
  const asp = W / H; Object.assign(camera, { left: -VIEW_H * asp / 2, right: VIEW_H * asp / 2, top: VIEW_H / 2, bottom: -VIEW_H / 2 }); camera.updateProjectionMatrix();
  rtEnv?.dispose(); rtChar?.dispose();
  rtEnv = makeRT(Math.ceil(W / 2), Math.ceil(H / 2), true); rtChar = makeRT(W, H, false);
  const ch = Math.max(8, Math.round(H / 118)), cw = Math.max(5, Math.round(ch * 0.62));
  comp.uniforms.uN.value = buildAtlas(cw, ch); comp.uniforms.uCell.value.set(cw, ch); comp.uniforms.uRes.value.set(W, H);
  Object.assign(comp.uniforms, { tEnv: { value: rtEnv.texture }, tEnvD: { value: rtEnv.depthTexture }, tChar: { value: rtChar.texture }, tCharD: { value: rtChar.depthTexture } });
}
addEventListener('resize', resize); resize();

// ---------------- loop ----------------
const clock = new THREE.Clock(); let t = 0, fpsAcc = 0, fpsN = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 1 / 20); t += dt; timeU.value = t; comp.uniforms.uTime.value = t;
  updatePilot(dt, t); updateCamera(dt);
  carry.position.set(S.pos.x + Math.sin(S.yaw) * 0.5, S.pos.y + 1.0, S.pos.z + Math.cos(S.yaw) * 0.5);
  braziers.forEach((L, i) => L.intensity = 22 * (0.82 + 0.1 * Math.sin(t * 11 + i * 3) + 0.08 * Math.sin(t * 23.7 + i)));
  dust.rotation.y = t * 0.01; dust.position.y = Math.sin(t * 0.2) * 0.2;

  // pass 1: the world (pilot casts shadows but writes no colour/depth)
  pilotMats.forEach(m => { m.colorWrite = false; m.depthWrite = false; });
  camera.layers.set(0); renderer.shadowMap.needsUpdate = true;
  renderer.setRenderTarget(rtEnv); renderer.render(scene, camera);
  // pass 2: the pilot alone, on transparent black
  pilotMats.forEach(m => { m.colorWrite = true; m.depthWrite = true; });
  camera.layers.set(CHAR); scene.background = null; renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(rtChar); renderer.render(scene, camera);
  scene.background = BG;
  // pass 3: ASCII composite to screen
  renderer.setRenderTarget(null); renderer.render(quadScene, quadCam);

  fpsAcc += dt; fpsN++; if (fpsAcc > 0.5) { $('fps').textContent = Math.round(fpsN / fpsAcc) + ' fps'; fpsAcc = 0; fpsN = 0; }
  requestAnimationFrame(frame);
}
S.gy = groundAt(S.pos.x, S.pos.z, S.pos.y); updateCamera(1); camState.t.copy(S.pos).y += 0.9; updateCamera(1);
requestAnimationFrame(frame);
setTimeout(() => $('title').style.opacity = 1, 700); setTimeout(() => $('title').style.opacity = 0, 5200); setTimeout(() => $('hint').style.opacity = 0, 12000);
window.__S = S;
