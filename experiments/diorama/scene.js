// Miniature diorama style test: a tiny town on a wooden table, one continuous camera move (no cuts), tilt-shift blur.
// window.render(t) draws the frame at time t (seconds), so every frame is the same on every run.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 720), H = +(Q.get('h') || 1280);
export const DUR = 10;

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#d9cbb8');
scene.fog = new THREE.Fog('#d9cbb8', 120, 260);
const camera = new THREE.PerspectiveCamera(38, W / H, .5, 600);

let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .75, metalness: 0, ...o });
function add(geo, m, x = 0, y = 0, z = 0, parent = scene) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }

// ---------- light: a warm desk lamp feel ----------
scene.add(new THREE.HemisphereLight('#fff3e0', '#7a6650', 1.1));
const sun = new THREE.DirectionalLight('#ffe2b8', 2.6); sun.position.set(-40, 70, 30);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.bias = -.0004;
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 200 }); scene.add(sun);

// ---------- the wooden table ----------
function woodTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#9a6a3f'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) { const y = rnd() * 1024; g.strokeStyle = `rgba(${60 + rnd() * 40},${35 + rnd() * 20},15,${.08 + rnd() * .15})`;
    g.lineWidth = 1 + rnd() * 4; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x / 140 + i) * 6); g.stroke(); }
  for (let k = 1; k < 4; k++) { g.fillStyle = 'rgba(40,22,10,.5)'; g.fillRect(0, k * 256 - 2, 1024, 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t; }
const table = add(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: .55 }), 0, -3, 0);
table.rotation.x = -Math.PI / 2; table.castShadow = false;

// ---------- the diorama base: green top, soil sides, like a model board ----------
const S = 44;
add(new THREE.BoxGeometry(S, 3, S), [mat('#6b4a2e'), mat('#6b4a2e'), mat('#7cb342'), mat('#6b4a2e'), mat('#5d3f27'), mat('#5d3f27')], 0, -1.5, 0);
// a grassy hill for the windmill
const hill = add(new THREE.SphereGeometry(9, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat('#8bc34a', { flatShading: true }), 12, -1.2, -12);
hill.scale.y = .45;

// the river, running across the board, and a bridge
const river = add(new THREE.PlaneGeometry(5.5, S), mat('#4fa3d9', { roughness: .2, metalness: .1 }), -6, .03, 0);
river.rotation.x = -Math.PI / 2; river.rotation.z = .35;
for (const s of [-1, 1]) { const bank = add(new THREE.BoxGeometry(.5, .3, S + 4), mat('#c8b88a'), -6 + s * 2.9, .1, 0); bank.rotation.y = .35; }

// the road: a closed loop ribbon
const roadCurve = new THREE.CatmullRomCurve3([v(-16, 0, 14), v(2, 0, 16), v(16, 0, 10), v(17, 0, 0), v(4, 0, -3), v(-4, 0, -8), v(-16, 0, -14), v(-18, 0, 0)], true, 'catmullrom', .5);
{ const N = 300, pos = [], idx = []; for (let i = 0; i <= N; i++) { const u = i / N, p = roadCurve.getPointAt(u), tg = roadCurve.getTangentAt(u), n = v(-tg.z, 0, tg.x).multiplyScalar(1.4);
    pos.push(p.x + n.x, .06, p.z + n.z, p.x - n.x, .06, p.z - n.z); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  add(g, mat('#8d8a86', { roughness: .9 }));
  // dashed centre line
  for (let i = 0; i < 60; i++) { const u = i / 60, p = roadCurve.getPointAt(u), tg = roadCurve.getTangentAt(u);
    const d = add(new THREE.BoxGeometry(.12, .02, .6), mat('#f5f0e0'), p.x, .08, p.z); d.rotation.y = Math.atan2(tg.x, tg.z); d.castShadow = false; } }
// the bridge where the road meets the river
{ const u = .87, p = roadCurve.getPointAt(u); const b = add(new THREE.BoxGeometry(3.6, .5, 4.4), mat('#b0a090'), -6.6, .25, p.z); b.rotation.y = .35;
  for (const s of [-1, 1]) { const r = add(new THREE.BoxGeometry(.25, .6, 4.4), mat('#e8dcc8'), -6.6 + s * 1.7, .7, p.z); r.rotation.y = .35; } }

// ---------- houses ----------
const walls = ['#f4e1c1', '#f7c9a9', '#e9eef2', '#fde7a6', '#cfe3d4', '#f2c6c6'], roofs = ['#c0392b', '#d35400', '#2c5f8a', '#8e44ad', '#a0522d'];
function house(x, z, rot = 0, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.scale.setScalar(s); scene.add(g);
  const w = 2 + rnd() * 1.2, d = 2 + rnd(), h = 1.6 + rnd() * 1.4;
  add(new THREE.BoxGeometry(w, h, d), mat(walls[Math.floor(rnd() * walls.length)]), 0, h / 2, 0, g);
  const roof = add(new THREE.CylinderGeometry(.01, w * .78, 1.3, 4, 1), mat(roofs[Math.floor(rnd() * roofs.length)], { flatShading: true }), 0, h + .65, 0, g);
  roof.rotation.y = Math.PI / 4; roof.scale.z = d / w;
  const win = mat('#3a4a5c', { roughness: .3 });
  for (const sx of [-.5, .5]) add(new THREE.BoxGeometry(.4, .45, .05), win, sx * w * .55, h * .6, d / 2 + .01, g).castShadow = false;
  add(new THREE.BoxGeometry(.45, .8, .05), mat('#6d4c41'), 0, .4, d / 2 + .02, g).castShadow = false;
  if (rnd() > .5) add(new THREE.BoxGeometry(.35, .9, .35), mat('#8d6e63'), w * .25, h + .9, 0, g);   // chimney
  return g; }
const town = [[-13, 8, .2], [-10, 9.5, -.1], [-14, 4, 1.6], [6, 12, 3.1], [9, 13.5, 2.9], [12, 6.5, -1.6], [-1, 11, .1], [2, 7, 3.3], [-12, -9, .7], [-9, -12, .4], [8, -6, 2.8], [-18, -6, 1.5], [14, 16, 3]];
for (const [x, z, r] of town) house(x, z, r);
// a church with a tower in the square
{ const g = new THREE.Group(); g.position.set(5, 0, 2.5); g.rotation.y = -.4; scene.add(g);
  add(new THREE.BoxGeometry(2.4, 2.6, 4), mat('#efe6d8'), 0, 1.3, 0, g);
  add(new THREE.BoxGeometry(1.4, 5.5, 1.4), mat('#efe6d8'), 0, 2.75, 2.5, g);
  add(new THREE.ConeGeometry(1.1, 2.4, 4), mat('#2c5f8a', { flatShading: true }), 0, 6.7, 2.5, g).rotation.y = Math.PI / 4;
  const roof = add(new THREE.CylinderGeometry(.01, 1.75, 1.3, 4), mat('#2c5f8a', { flatShading: true }), 0, 3.25, -.3, g); roof.rotation.y = Math.PI / 4; roof.scale.z = 1.9; }

// ---------- trees: lollipop trees like model-railway trees ----------
const greens = ['#4caf50', '#689f38', '#2e7d32', '#7cb342', '#558b2f'];
function tree(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s * (.8 + rnd() * .5)); scene.add(g);
  add(new THREE.CylinderGeometry(.12, .16, 1.2, 6), mat('#6d4c41'), 0, .6, 0, g);
  const c = mat(greens[Math.floor(rnd() * greens.length)], { flatShading: true });
  if (rnd() > .45) add(new THREE.IcosahedronGeometry(.9, 1), c, 0, 1.7, 0, g);
  else { add(new THREE.ConeGeometry(.9, 1.6, 7), c, 0, 1.6, 0, g); add(new THREE.ConeGeometry(.7, 1.3, 7), c, 0, 2.3, 0, g); } }
for (let i = 0; i < 70; i++) { const x = (rnd() - .5) * (S - 3), z = (rnd() - .5) * (S - 3);
  const p = v(x, 0, z); let near = false;
  for (let k = 0; k < 80; k++) if (roadCurve.getPointAt(k / 80).distanceTo(p) < 2.6) { near = true; break; }
  if (!near && Math.abs((x + 6) * Math.cos(.35) - z * Math.sin(.35)) < 3.6) near = true;
  for (const [hx, hz] of town) if (Math.hypot(hx - x, hz - z) < 2.6) near = true;
  if (Math.hypot(x - 5, z - 2.5) < 4 || Math.hypot(x - 12, z - 12) < 3.5 || Math.hypot(x - 12, z + 12) < 5) near = true;
  if (!near) tree(x, z); }

// ---------- the windmill on the hill ----------
const mill = new THREE.Group(); mill.position.set(12, 3.2, -12); scene.add(mill);
add(new THREE.CylinderGeometry(1.1, 1.6, 5, 8), mat('#f5f0e6', { flatShading: true }), 0, 2.5, 0, mill);
add(new THREE.ConeGeometry(1.4, 1.6, 8), mat('#a0522d', { flatShading: true }), 0, 5.8, 0, mill);
const blades = new THREE.Group(); blades.position.set(0, 4.6, 1.5); mill.add(blades);
add(new THREE.CylinderGeometry(.2, .2, .5, 8), mat('#5d4037'), 0, 0, 0, blades).rotation.x = Math.PI / 2;
for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; blades.add(arm);
  add(new THREE.BoxGeometry(.18, 3.6, .08), mat('#5d4037'), 0, 1.9, 0, arm); add(new THREE.BoxGeometry(.9, 2.8, .04), mat('#fffaf0'), .5, 2.2, .04, arm); }
mill.rotation.y = .05;

// ---------- cars on the road, little people in the square ----------
function car(col) { const g = new THREE.Group(); scene.add(g);
  add(new THREE.BoxGeometry(1, .5, 1.9), mat(col, { roughness: .35 }), 0, .45, 0, g);
  add(new THREE.BoxGeometry(.85, .4, 1), mat('#e3f2fd', { roughness: .1 }), 0, .9, -.1, g);
  for (const [x, z] of [[-.5, .6], [.5, .6], [-.5, -.6], [.5, -.6]]) add(new THREE.CylinderGeometry(.22, .22, .15, 10), mat('#222'), x, .22, z, g).rotation.z = Math.PI / 2;
  return g; }
const cars = [[car('#e53935'), .0, .045], [car('#1e88e5'), .5, .035], [car('#fdd835'), .72, .04]];
const people = []; for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.position.set(2 + rnd() * 6, 0, 5 + rnd() * 3); scene.add(g);
  add(new THREE.CapsuleGeometry(.14, .35, 4, 8), mat(walls[i % 6]), 0, .33, 0, g); add(new THREE.SphereGeometry(.12, 8, 8), mat('#f1c27d'), 0, .72, 0, g); people.push([g, rnd() * 6]); }

// ---------- post: depth of field like a macro lens (blur grows with distance from the focus point, so the whole subject
// stays sharp wherever it sits on screen), a little extra colour, a light vignette ----------
const base = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
base.depthTexture = new THREE.DepthTexture(W, H); base.depthTexture.type = THREE.FloatType;
const composer = new EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(W, H);
const DOF = (first, dir) => ({ uniforms: { tDiffuse: { value: null }, tColor: { value: base.texture }, tDepth: { value: base.depthTexture }, first: { value: first },
    dir: { value: new THREE.Vector2(...dir) }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 20 }, maxR: { value: 5 }, near: { value: camera.near }, far: { value: camera.far } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `#include <packing>
    uniform sampler2D tDiffuse, tColor, tDepth; uniform float first, focus, maxR, near, far; uniform vec2 dir, res; varying vec2 vUv;
    vec4 src(vec2 u){ return first > .5 ? texture2D(tColor, u) : texture2D(tDiffuse, u); }
    float coc(vec2 u){ float z = -perspectiveDepthToViewZ(texture2D(tDepth, u).x, near, far); return maxR * smoothstep(.06, .45, abs(z - focus) / focus); }
    void main(){ float r = coc(vUv); if (r < .3) { gl_FragColor = src(vUv); return; }
      vec4 s = vec4(0.); float tw = 0.;
      for (int i = -6; i <= 6; i++) { float f = float(i); vec2 o = dir * f * r / 6. / res; float w = exp(-f*f/18.);
        w *= clamp(coc(vUv + o) / max(r, .01) + .15, 0., 1.);   // a sharp subject does not bleed into its blurred surroundings
        s += src(vUv + o) * w; tw += w; }
      gl_FragColor = s / tw; }` });
const dofH = new ShaderPass(DOF(1, [1, 0]), 'tUnused'), dofV = new ShaderPass(DOF(0, [0, 1]));
for (const p of [dofH, dofV]) { p.uniforms.tColor.value = base.texture; p.uniforms.tDepth.value = base.depthTexture; }   // ShaderPass cannot copy these
composer.addPass(dofH); composer.addPass(dofV);
composer.addPass(new OutputPass());
composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv);
    float l = dot(c.rgb, vec3(.299,.587,.114)); c.rgb = mix(vec3(l), c.rgb, 1.2);
    float d = distance(vUv, vec2(.5)); c.rgb *= 1. - .2 * smoothstep(.45, .9, d); gl_FragColor = c; }` }));

// ---------- the one continuous camera move ----------
// high above the table (it is a model on a desk) -> down over the river and bridge -> along the road into the square -> up to the windmill
const camPath = new THREE.CatmullRomCurve3([v(-55, 70, 75), v(-34, 40, 48), v(-24, 22, 32), v(-8, 19, 30), v(8, 19, 25), v(13, 16, 11)], false, 'centripetal');
const lookPath = new THREE.CatmullRomCurve3([v(0, 0, 0), v(-4, 0, 4), v(-6, 0, 6), v(3, 1, 6), v(7, 2, 0), v(12, 4.5, -12)], false, 'centripetal');
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const smooth = x => x * x * (3 - 2 * x);

window.DUR = DUR;
window.render = t => {
  const u = .08 * (t / DUR) + .92 * ease(t / DUR);
  camera.position.copy(camPath.getPoint(u)); camera.lookAt(lookPath.getPoint(u)); camera.updateMatrixWorld();
  // focus on what the camera looks at; a little more blur when close in (a macro lens has less depth of field)
  const look = lookPath.getPoint(u), fd = camera.position.distanceTo(look);
  for (const p of [dofH, dofV]) { p.uniforms.focus.value = fd; p.uniforms.maxR.value = 4 + 3 * smooth(Math.min(1, t / 4)); }
  for (const [g, u0, sp] of cars) { const a = (u0 + t * sp) % 1, p = roadCurve.getPointAt(a), tg = roadCurve.getTangentAt(a), n = v(-tg.z, 0, tg.x).multiplyScalar(.65);
    g.position.set(p.x + n.x, 0, p.z + n.z); g.rotation.y = Math.atan2(tg.x, tg.z); }
  blades.rotation.z = -t * 1.3;
  for (const [g, ph] of people) { g.position.y = Math.abs(Math.sin(t * 6 + ph)) * .06; }
  renderer.setRenderTarget(base); renderer.render(scene, camera); renderer.setRenderTarget(null);
  composer.render();
};
window.READY = true;
