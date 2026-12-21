// Paper Mysteries film engine: core. Renderer, paper cards, the character rig, procedural textures, lamps, sky and moods,
// captions. Lifted from the hand-made films (Flannan Isles, 1900) and made generic. Everything a set or a shot needs is exported.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { mulberry, TAU } from '/core/lib.js';
import * as P from './paper.js';
import * as C from './cast.js';
export { THREE, P, C, mulberry, TAU };
export const W = innerWidth || 1080, H = innerHeight || 1920;
for (const id of ['stage', 'ov']) { const e = document.getElementById(id); e.style.width = W + 'px'; e.style.height = H + 'px'; }
export const ov = document.getElementById('ov'); ov.width = W; ov.height = H; export const ox = ov.getContext('2d');
export const Q = new URLSearchParams(location.search);
export const SS = +(Q.get('ss') || 2);
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H);
renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
document.getElementById('stage').appendChild(renderer.domElement);
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(50, W / H, .05, 2600);
export const post = makePost(renderer, scene, camera, W, H, { ssaa: SS, ao: true, aoRadius: .35, aoScale: 1.6, aoAmt: 0 });

export const tex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
export const shadeHex = (hex, l) => { const c = new THREE.Color(hex); c.multiplyScalar(l); return '#' + c.getHexString(); };
export const v = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- paper cards ----------
export function cardMesh(c, info, ppm = P.PPM, ppmY = ppm) {
  const t = tex(c), w = info.W / ppm, h = info.H / ppmY;
  const g = new THREE.PlaneGeometry(w, h); g.translate(w / 2 - info.ax / ppm, h / 2 - (info.H - info.ay) / ppmY, 0);
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, alphaToCoverage: true, roughness: .93, side: THREE.DoubleSide });
  roundCard(m);
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5 });
  mesh.customDistanceMaterial = new THREE.MeshDistanceMaterial({ map: t, alphaTest: .5 });
  return { mesh, t, c };
}
// a paper card shaded as if gently rounded (the realistic look only): its normal leans out toward its own edges, so a light
// from one side falls off across a figure the way it does across a body, and an edge light catches the far side
export function roundCard(m, k = .85) {
  m.onBeforeCompile = sh => { if (!LOOK.real) return;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRT; varying vec3 vUT; varying vec2 vRU;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvRU = uv; vRT = normalize(normalMatrix * vec3(1., 0., 0.)); vUT = normalize(normalMatrix * vec3(0., 1., 0.));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRT; varying vec3 vUT; varying vec2 vRU;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ float fs = gl_FrontFacing ? 1. : -1.; vec2 q = (vRU - .5) * 2.; normal = normalize(normal + vRT * q.x * ${k.toFixed(2)} * fs + vUT * q.y * ${(k * .35).toFixed(2)}); }`); };
  m.customProgramCacheKey = () => 'round' + (LOOK.real ? 1 : 0); return m; }
export const card2 = (w, h, draw, res, ppm, ppmY) => { const c = P.cvHi(w, h, res); return cardMesh(c, draw(c.getContext('2d')), ppm, ppmY); };

// ---------- the character rig (paper cards on pivots) ----------
const PROPS = C.PROP_SIZE;
const PROP_POSE = { dagger: [0, 0, .02, 0], sword: [0, 0, .02, 0], lantern: [0, -.02, .03, 0], letter: [0, .02, .03, 0], purse: [0, -.02, .03, 0], cup: [0, .02, .03, 0], book: [0, .02, .03, 0], torch: [0, .02, .02, 0], stick: [0, .02, .02, 0], pipe: [0, .02, .02, 0], shoe: [0, .02, .03, 0], drum: [0, .02, .03, 0], flag: [0, .02, .02, 0], bowler: [0, -.05, .03, 0], pitchfork: [0, .05, .02, .35], umbrella: [0, .05, .03, 0], hatoff: [0, .02, .02, 0], binoculars: [0, 0, .02, 0], whip: [0, .02, .02, .3], shovel: [0, .06, .02, .5] };
export function makeChar(who, res = 2) {
  const root = new THREE.Group(), bodyG = new THREE.Group(); root.add(bodyG);
  const body = card2(420, 720, x => C.drawBody(x, who), res);
  const hc = P.cvHi(520, 440, res), head = cardMesh(hc, C.drawHead(hc.getContext('2d'), who, who.emo0 || {}));
  const armL = card2(160, 440, x => C.drawArm(x, 1, who), res), armR = card2(160, 440, x => C.drawArm(x, -1, who), res);
  const legL = card2(130, 180, x => C.drawLeg(x, 0, who), res), legR = card2(130, 180, x => C.drawLeg(x, 1, who), res);
  const hipY = .277;
  const hipL = new THREE.Group(); hipL.position.set(-.063, hipY, -.006); hipL.add(legL.mesh);
  const hipR = new THREE.Group(); hipR.position.set(.067, hipY, -.004); hipR.add(legR.mesh);
  const headG = new THREE.Group(); headG.position.set(0, 1.075, .018); headG.add(head.mesh);
  let hat = null; const hatY = who.hat === 'coif' || who.hat === 'hood' || who.hat === 'cloche' ? .5 : .55;
  if (who.hat && who.hat !== 'none') { hat = card2(600, C.hatH(who), x => C.drawHat(x, who), res).mesh; hat.position.set(0, hatY, .012); headG.add(hat); }
  const sw = .2;
  const shL = new THREE.Group(); shL.position.set(-sw, 1.02, .03); shL.add(armL.mesh);
  const shR = new THREE.Group(); shR.position.set(sw, 1.02, .03); shR.add(armR.mesh);
  const handL = new THREE.Group(); handL.position.set(0, -.625, -.014); shL.add(handL);
  const handR = new THREE.Group(); handR.position.set(0, -.625, -.014); shR.add(handR);
  bodyG.add(body.mesh, headG, shL, shR, hipL, hipR);
  const props = {};
  const rig = {
    who, root, bodyG, headG, shL, shR, hipL, hipR, handL, handR, hat, hatY, head, hipY,
    face(o) { const kk = JSON.stringify(o); if (kk === this._f) return; this._f = kk; C.drawHead(hc.getContext('2d'), who, o); head.t.needsUpdate = true; },
    hold(kind, side = 1) {
      if (!props[kind]) { const p = card2(...PROPS[kind], x => C.drawProp(x, kind), res); props[kind] = p.mesh; }
      const m = props[kind], pp = PROP_POSE[kind]; (side > 0 ? handR : handL).add(m); m.position.set(pp[0] * side, pp[1], -pp[2]); m.rotation.z = pp[3] * side; m.visible = true; return m;
    },
    drop(kind) { if (props[kind]) props[kind].visible = false; },
    props,
    rest() {
      for (const g of [hipL, hipR, shL, shR, headG, bodyG, root]) g.rotation.set(0, 0, 0);
      bodyG.position.set(0, 0, 0); bodyG.scale.set(1, 1, 1); headG.scale.setScalar(1); headG.position.set(0, 1.075, .018);
      if (hat) { hat.position.set(0, hatY, .012); hat.rotation.set(0, 0, 0); hat.visible = true; }
      root.scale.set(1, 1, 1);
    },
  };
  return rig;
}
export function walk(r, ph, en = 1) { r.rest(); const s = Math.sin(ph); r.hipL.rotation.z = s * .42 * en; r.hipR.rotation.z = -s * .42 * en; r.bodyG.position.y = Math.abs(Math.cos(ph)) * .025 * en; r.shL.rotation.z = -s * .25 * en - .06; r.shR.rotation.z = -s * .25 * en + .06; r.headG.rotation.z = s * .03; }
export function run(r, ph, en = 1) { r.rest(); const s = Math.sin(ph); r.hipL.rotation.z = s * .7 * en; r.hipR.rotation.z = -s * .7 * en; r.bodyG.position.y = Math.abs(Math.cos(ph)) * .06 * en; r.bodyG.rotation.z = -.08 * en; r.shL.rotation.z = -s * .8 * en - .2; r.shR.rotation.z = -s * .8 * en + .2; r.headG.rotation.z = s * .05; }
export const lerp = (a, b, u) => a + (b - a) * u;
// ---------- procedural textures ----------
export function noiseCanvas(n, seed, base, spots, a = .25, blobs = 900, rmax = 30) {
  const c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = base; x.fillRect(0, 0, n, n);
  for (let i = 0; i < blobs; i++) {
    const px = R() * n, py = R() * n, r = 2 + R() * rmax, col = spots[Math.floor(R() * spots.length)];
    x.globalAlpha = a * R(); x.fillStyle = col;
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { x.beginPath(); x.arc(px + dx, py + dy, r, 0, TAU); x.fill(); }
  }
  x.globalAlpha = 1; return c;
}
export function grassTex(seed, base = '#5f8a3a', stripes = true) {
  // mown turf: broad light/dark mower stripes, clover and blade flecks, a few hoof divots
  const n = 1024, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = base; x.fillRect(0, 0, n, n);
  if (stripes) for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,220,.07)' : 'rgba(0,30,0,.08)'; x.fillRect(i * n / 4, 0, n / 4, n); }
  for (let i = 0; i < 9000; i++) { const px = R() * n, py = R() * n, l = R(); x.strokeStyle = l < .5 ? `rgba(30,60,15,${.35 * R()})` : `rgba(190,220,120,${.3 * R()})`; x.lineWidth = 1 + R() * 1.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - .5) * 4, py - 4 - R() * 8); x.stroke(); }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(90,60,30,${.25 + R() * .3})`; x.beginPath(); x.ellipse(R() * n, R() * n, 5 + R() * 8, 3 + R() * 4, R() * 3, 0, TAU); x.fill(); }
  return c;
}
export function plankTex(base, seed, n = 16) {
  const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(seed), pw = 512 / n;
  for (let i = 0; i < n; i++) {
    const l = .8 + R() * .35; x.fillStyle = shadeHex(base, l); x.fillRect(i * pw, 0, pw, 512);
    x.strokeStyle = 'rgba(20,12,6,.6)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(i * pw + 1, 0); x.lineTo(i * pw + 1, 512); x.stroke();
    for (let k = 0; k < 10; k++) { x.strokeStyle = `rgba(30,18,8,${.14 * R()})`; x.lineWidth = 1; const px = i * pw + 4 + R() * (pw - 8); x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + R() * 6 - 3, 170, px + R() * 6 - 3, 340, px, 512); x.stroke(); }
    if (R() < .4) { x.fillStyle = 'rgba(30,18,8,.5)'; x.beginPath(); x.ellipse(i * pw + pw / 2, R() * 512, 4, 7, 0, 0, TAU); x.fill(); }
    for (const ny of [40, 470]) { x.fillStyle = '#2a2018'; x.beginPath(); x.arc(i * pw + pw / 2, ny, 3, 0, TAU); x.fill(); }
  }
  return c;
}
export function strawTex(seed) {
  const n = 512, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = '#b8924a'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 3500; i++) { const px = R() * n, py = R() * n, a = R() * TAU, l = 8 + R() * 22; x.strokeStyle = R() < .5 ? `rgba(240,210,130,${.6 * R()})` : `rgba(120,80,30,${.5 * R()})`; x.lineWidth = 1 + R() * 1.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  return c;
}
export const glowT = (() => {
  const c = P.cv(256, 256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,240,210,1)'); g.addColorStop(.15, 'rgba(255,200,120,.55)'); g.addColorStop(.45, 'rgba(255,150,60,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
})();
export const flameT = (() => {
  const c = P.cv(128, 256), x = c.getContext('2d');
  const blob = (col, s) => { x.beginPath(); x.moveTo(64, 250); x.bezierCurveTo(64 - 52 * s, 240, 64 - 40 * s, 140, 64, 20 + (1 - s) * 90); x.bezierCurveTo(64 + 40 * s, 140, 64 + 52 * s, 240, 64, 250); x.fillStyle = col; x.fill(); };
  blob('#e8541c', 1); blob('#ffa02c', .72); blob('#ffe08a', .42); blob('#fff8e0', .2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
export const box = (w, h, d, mat, px, py, pz, parent, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(px, py, pz); m.castShadow = cast; m.receiveShadow = true; (parent || scene).add(m); return m; };
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .9, ...o });
export function cardFlat(c, wM, hM, pos, parent = scene, opts = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshStandardMaterial({ map: tex(c), alphaTest: .5, roughness: 1, side: THREE.DoubleSide, ...opts }));
  m.geometry.translate(0, hM / 2, 0); m.position.copy(pos); m.castShadow = !!opts.cast; parent.add(m); return m;
}
// lamps
export const lamps = [];
export function lamp(p, parent = scene, li = 6, shadow = false) {
  const g = new THREE.Group(); g.position.copy(p); parent.add(g);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, .2, 10), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb050', emissiveIntensity: 1.2, transparent: true, opacity: .85 })); g.add(glass);
  box(.2, .03, .2, mat('#2a2622', { metalness: .5 }), 0, .12, 0, g, false); box(.2, .03, .2, mat('#2a2622', { metalness: .5 }), 0, -.12, 0, g, false);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(.05, .1), new THREE.MeshBasicMaterial({ map: flameT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); g.add(fl);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffb066', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(.8); g.add(glow);
  const light = new THREE.PointLight('#ffa050', 0, 10, 1.8); g.add(light);
  if (shadow) { light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -.004; light.shadow.normalBias = .04; }
  const T = { g, fl, glow, light, li, seed: lamps.length * 1.7 }; lamps.push(T); return T;
}
export function lampsSet(t, on) { for (const T of lamps) { const f = .85 + .08 * Math.sin(t * 17 + T.seed) + .05 * Math.sin(t * 41 + T.seed); T.light.intensity = T.li * on * f; T.glow.material.opacity = .8 * on * f; T.fl.visible = on > .02; } }
// light shafts: additive planes falling from a window
const shaftT = (() => { const c = P.cv(64, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,236,190,.55)'); g.addColorStop(1, 'rgba(255,236,190,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256); const h = x.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(.25, 'rgba(0,0,0,0)'); h.addColorStop(.75, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 64, 256); return new THREE.CanvasTexture(c); })();
export const shafts = [];
export function shaft(p, w, len, rx, rz, col = '#ffe2b0', op = .35, parent = scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshBasicMaterial({ map: shaftT, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.geometry.translate(0, -len / 2, 0); m.position.copy(p); m.rotation.set(rx, 0, rz, 'YXZ'); parent.add(m); m.userData.op = op; shafts.push(m); return m;
}
export function grainLite(x, w, h, seed) { const R = mulberry(seed + 999); for (let i = 0; i < w * h / 90; i++) { x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,250,240'},${R() * .05})`; x.fillRect(R() * w, R() * h, 2, 2); } }
export const ironM2 = mat('#22282a', { metalness: .5, roughness: .45 });
export const woodM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#7a5a3a', 81, 8)), roughness: .95 });
export function barrel(p, parent = scene) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.32, .28, .9, 14), woodM); m.position.copy(p).add(v(0, .45, 0)); m.castShadow = true; m.receiveShadow = true; parent.add(m); for (const yy of [-.3, .3]) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(.315, .02, 4, 18), ironM2); hoop.rotation.x = Math.PI / 2; hoop.position.y = yy; m.add(hoop); } return m; }
export function crate(p, s = .7, parent = scene) { return box(s, s, s, woodM, p.x, p.y + s / 2, p.z, parent); }

// ---------- shared materials and builders (stone, slate, rope, spars, smoke) ----------
export function whiteC(seed, w = 512, h = 512, courses = 0) {   // lime-washed rubble stone: warm white, faint courses, rain streaks
  const c = P.cv(w, h), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#ebe6da'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${R() < .5 ? '150,140,120' : '255,255,250'},${R() * .1})`; x.beginPath(); x.ellipse(R() * w, R() * h, 10 + R() * 40, 6 + R() * 20, R() * 3, 0, TAU); x.fill(); }
  if (courses) { x.strokeStyle = 'rgba(120,110,95,.18)'; x.lineWidth = 2; for (let y = 0; y < h; y += h / courses) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); for (let k = 0; k < 6; k++) { const bx = R() * w; x.beginPath(); x.moveTo(bx, y); x.lineTo(bx, y + h / courses); x.stroke(); } } }
  for (let i = 0; i < 50; i++) { const sx = R() * w, l = 30 + R() * 160, g = x.createLinearGradient(0, 0, 0, l); g.addColorStop(0, 'rgba(110,100,85,.16)'); g.addColorStop(1, 'rgba(110,100,85,0)'); x.fillStyle = g; x.fillRect(sx, R() * h * .3, 2 + R() * 4, l); }
  const g = x.createLinearGradient(0, h * .8, 0, h); g.addColorStop(0, 'rgba(90,85,70,0)'); g.addColorStop(1, 'rgba(90,85,70,.4)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  grainLite(x, w, h, seed); return c;
}
export function slateC(seed) { const n = 512, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#3e434a'; x.fillRect(0, 0, n, n); for (let r = 0; r < 16; r++) for (let k = 0; k < 10; k++) { x.fillStyle = shadeHex('#4a5058', .75 + R() * .4); x.fillRect(k * 51.2 + (r % 2) * 25 + 1, r * 32 + 1, 49, 30); } return c; }
export function gravelC(seed) { return noiseCanvas(256, seed, '#6e6a60', ['#4a4640', '#8a867a', '#5a564e', '#9a968a'], .5, 2500, 4); }
export const whiteM = new THREE.MeshStandardMaterial({ map: tex(whiteC(3, 512, 512, 0), [3, 1]), roughness: .92 });
export const towerM = new THREE.MeshStandardMaterial({ map: tex(whiteC(5, 1024, 512, 18), [2, 1]), roughness: .9 });
export const slateM = new THREE.MeshStandardMaterial({ map: tex(slateC(6), [3, 1]), roughness: .7 });
export const darkM = mat('#1e1f22', { roughness: .6, metalness: .3 }); export const ironM = mat('#22262a', { metalness: .6, roughness: .5 }); export const frameM = mat('#f0ebe0');
export const ropeM = mat('#2a2218', { roughness: .8 }); export const mastM = mat('#8a6a42', { roughness: .7 }); export const brassM = mat('#c9a35a', { metalness: .8, roughness: .3 });
export function rope(a, b, r, parent, m = ropeM) { const d = b.clone().sub(a), l = d.length(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 5, 1, true), m); c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize()); parent.add(c); return c; }
export function spar(a, b, r0, r1, parent, m = mastM) { const d = b.clone().sub(a), l = d.length(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, l, 12), m); c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize()); c.castShadow = true; parent.add(c); return c; }
export const stoneStepM = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 21, '#6a6660', ['#4a4640', '#8a8478', '#3a3632'], .4, 900, 14)), roughness: .95 });
export const gravelM = new THREE.MeshStandardMaterial({ map: tex(gravelC(8), [1, 12]), roughness: 1 });
export const smokeT = (() => { const c = P.cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.6, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
// the vanishing puff: a cut-paper cloud (cream card, ink outline, a few swirl lines), not a soft glow that blooms into a white ball
export const puffT = (() => { const c = P.cv(256, 256), x = c.getContext('2d'), R = [[128, 150, 62], [78, 140, 44], [178, 138, 46], [104, 96, 46], [160, 94, 44], [128, 70, 34], [58, 178, 30], [200, 178, 30], [128, 196, 40]];
  const blob = () => { x.beginPath(); for (const [a, b, r] of R) { x.moveTo(a + r, b); x.arc(a, b, r, 0, Math.PI * 2); } };
  x.lineJoin = 'round'; blob(); x.lineWidth = 14; x.strokeStyle = '#2a2018'; x.stroke(); blob(); x.fillStyle = '#efe6d2'; x.fill();
  x.fillStyle = 'rgba(120,100,80,.22)'; for (const [a, b, r] of R) { x.beginPath(); x.arc(a + r * .25, b + r * .3, r * .6, 0, Math.PI * 2); x.fill(); }
  x.strokeStyle = 'rgba(60,45,30,.55)'; x.lineWidth = 5; x.lineCap = 'round';
  for (const [a, b, r] of [[110, 130, 20], [158, 118, 18], [130, 170, 16]]) { x.beginPath(); x.arc(a, b, r, .4, 4.2); x.stroke(); }
  return new THREE.CanvasTexture(c); })();
// window glass shared by every building: warm lamplight from inside, or dead grey
export const winM = new THREE.MeshStandardMaterial({ color: '#2a2a2a', emissive: '#ffb860', emissiveIntensity: 0, roughness: .25, metalness: .2 });
export function windowsGlow(k) { winM.emissiveIntensity = 1.5 * k; winM.color.set(k > .1 ? '#3a2a1a' : '#4a525a'); }

// ---------- sky and moods ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, clouds: { value: 0 }, cdark: { value: 0 } };
const skyMat = new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `varying vec3 vD; uniform vec3 top, hor, glow, sunDir; uniform float clouds, cdark;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    void main(){ float y = max(vD.y, 0.); vec3 c = mix(hor, top, pow(y, .55));
      float s = max(dot(vD, normalize(sunDir)), 0.); c += glow * pow(s, 8.) * .6 + glow * pow(s, 300.) * 1.2;
      if (clouds > 0.) { vec2 q = vD.xz / max(vD.y + .12, .05) * 1.4; float cl = n(q) * .6 + n(q * 2.3) * .3 + n(q * 5.1) * .1; float m = smoothstep(.45, .75, cl) * smoothstep(0., .2, vD.y);
        vec3 cc = mix(mix(vec3(1.), hor, .25), hor * .45, cdark * smoothstep(.5, .8, cl)); c = mix(c, cc, m * clouds); }
      if (vD.y < 0.) c = hor;
      gl_FragColor = vec4(c, 1.); }`
});
export const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), skyMat); scene.add(sky);
// the sea reflects the sky: a PMREM of the sky alone, made once per mood and cached
const PMG = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), skyMat));
const envCache = {};
export function skyEnv(key) { if (!envCache[key]) envCache[key] = PMG.fromScene(envScene, 0, .1, 100).texture; return envCache[key]; }
export const hemi = new THREE.HemisphereLight('#bcd3ff', '#3a3324', 1); scene.add(hemi);
export const key = new THREE.DirectionalLight('#fff', 3); key.castShadow = true;
key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 220 });
key.shadow.bias = -.0005; key.shadow.normalBias = .03; key.shadow.radius = 2;
scene.add(key, key.target);
export const fill = new THREE.DirectionalLight('#9ab0d0', 0); fill.position.set(-2, 3, 8); scene.add(fill);
// Moods. kp, the key light's direction, is given in CAMERA space (x right, y up, z toward the camera), so whatever way a shot
// looks, the key comes from the same side of the frame: a 3/4 light from upper left by default, and the subject is never in
// silhouette by accident (a lesson of the hand-made films: a fixed world-space key left half the shots back-lit).
export const MOODS = {
  night:     { top: '#081024', hor: '#24355a', glow: '#dfe8ff', clouds: .25, cdark: .6, key: '#a8c0ff', ki: 2.0, kp: [-6, 8, 6], hemi: '#6a80b8', hg: '#1a2238', hi: 1.15, fog: '#16223c', fogD: .012, fill: .2, vig: .5, warm: -.06, bloom: .4, sat: .9, con: .14, sea: '#1a2a40', deep: '#04080e', snow: '#c8d4f0' },
  storm:     { top: '#04070d', hor: '#1a2532', glow: '#9ab0d0', clouds: .7, cdark: .8, key: '#a8bcd8', ki: 1.7, kp: [-6, 7, 7], hemi: '#4a5a78', hg: '#10141c', hi: 1.0, fog: '#121a24', fogD: .0045, fill: .25, vig: .55, warm: -.06, bloom: .45, sat: .85, con: .16, sea: '#1c2a36', deep: '#03070c', snow: '#b8c4d4' },
  grey:      { top: '#4e5a66', hor: '#a4aeb4', glow: '#eef2f4', clouds: .9, cdark: .55, key: '#e8ecf0', ki: 2.0, kp: [-5, 8, 7], hemi: '#b8c4cc', hg: '#4a4a46', hi: 1.15, fog: '#98a2a8', fogD: .0032, fill: .3, vig: .4, warm: -.02, bloom: .15, sat: .82, con: .12, sea: '#3a4c50', deep: '#0e1a1c', snow: '#e4e8ec' },
  fog:       { top: '#566a72', hor: '#a3b0ae', glow: '#f0ecd8', clouds: .8, cdark: .5, key: '#f0ece0', ki: 2.4, kp: [-6, 9, 8], hemi: '#c0ccd0', hg: '#2a3a3a', hi: 1.2, fog: '#9aa7a6', fogD: .011, fill: .25, vig: .45, warm: -.02, bloom: .14, sat: .9, con: .16, sea: '#2e4a4a', deep: '#0e1e20', snow: '#e8ece8' },
  day:       { top: '#6a8aa4', hor: '#d0d8d6', glow: '#fff4dc', clouds: .75, cdark: .35, key: '#fff2e2', ki: 2.8, kp: [-8, 11, 6], hemi: '#d0dce6', hg: '#3a4444', hi: 1.2, fog: '#c4ccce', fogD: .005, fill: .25, vig: .32, warm: .02, bloom: .14, sat: .95, con: .1, sea: '#2e5256', deep: '#0e2428', snow: '#f4f6f8' },
  dusk:      { top: '#2e3446', hor: '#c88a5a', glow: '#ffb070', clouds: .9, cdark: .8, key: '#ffc28a', ki: 2.4, kp: [-10, 4, 6], hemi: '#8a90a8', hg: '#2a2420', hi: 1.0, fog: '#7a6a62', fogD: .012, fill: .15, vig: .5, warm: .18, bloom: .3, sat: 1.0, con: .16, sea: '#24363e', deep: '#0a141a', snow: '#e8d0c0' },
  dawn:      { top: '#4a6a9a', hor: '#f0c0a0', glow: '#ffd2a0', clouds: .5, cdark: .25, key: '#ffcfa0', ki: 2.6, kp: [9, 3, 6], hemi: '#a8b8e0', hg: '#5a5060', hi: 1.15, fog: '#d8c0c0', fogD: .006, fill: .25, vig: .38, warm: .08, bloom: .25, sat: 1.0, con: .1, sea: '#4a5a78', deep: '#18202e', snow: '#f4e4e0' },
  // interiors
  room:      { top: '#2a3038', hor: '#3a424a', glow: '#e8ecf0', clouds: 0, cdark: 0, key: '#c8d4e0', ki: 1.2, kp: [5, 4, 6], hemi: '#b4c0cc', hg: '#3a342c', hi: .85, fog: '#2a3036', fogD: .02, fill: .25, vig: .5, warm: -.05, bloom: .2, sat: .85, con: .14, sea: '#1a2a40', deep: '#04080e', snow: '#ffffff' },
  candle:    { top: '#2a2018', hor: '#3a2a1e', glow: '#e8e4dc', clouds: 0, cdark: 0, key: '#ffdcb8', ki: .7, kp: [3, 6, 6], hemi: '#d0c0a8', hg: '#2a1a10', hi: .55, fog: '#1e1610', fogD: .02, fill: .14, vig: .55, warm: .07, bloom: .35, sat: .95, con: .14, sea: '#1a2a40', deep: '#04080e', snow: '#ffffff' },
  warm:      { top: '#3a2a1a', hor: '#6a4a2a', glow: '#ffd8a0', clouds: 0, cdark: 0, key: '#ffe0b0', ki: 2.4, kp: [6, 10, 7], hemi: '#d8c0a0', hg: '#4a3424', hi: 1.1, fog: '#2a1e14', fogD: .02, fill: .25, vig: .45, warm: .3, bloom: .2, sat: 1.0, con: .12, sea: '#1a2a40', deep: '#04080e', snow: '#ffffff' },
  cell:      { top: '#000000', hor: '#020306', glow: '#000000', clouds: 0, cdark: 0, key: '#9ab8ff', ki: 1.4, kp: [-3, 12, 9], hemi: '#5a6890', hg: '#2a2018', hi: .85, fog: '#0a0e18', fogD: .03, fill: .12, vig: .6, warm: 0, bloom: .36, sat: .9, con: .16, sea: '#1a2a40', deep: '#04080e', snow: '#ffffff' },
  // the flashback: night, lamp and fire lit, warm
  flashback: { top: '#100c08', hor: '#1e1610', glow: '#ffd0a0', clouds: 0, cdark: 0, key: '#ffc890', ki: .5, kp: [3, 5, 6], hemi: '#c8a080', hg: '#2a1a10', hi: .5, fog: '#1a120c', fogD: .02, fill: .1, vig: .6, warm: .1, bloom: .5, sat: .9, con: .16, sea: '#1a2a40', deep: '#04080e', snow: '#ffffff' },
};
export const MOOD_NAMES = Object.keys(MOODS);
const cA = new THREE.Color(), cB = new THREE.Color();
const mixC = (a, b, u, out) => out.set(cA.set(a).lerp(cB.set(b), u));
scene.fog = new THREE.FogExp2('#fff', .01);
export const moodHooks = [];   // sets register (A, B, u, nameA, nameB) => void to tint their own materials (the sea, snow)
export function mood(a, b = a, u = 0, focus = v(0, 0, 0)) {
  const A = MOODS[a] || MOODS.night, B = MOODS[b] || A;
  mixC(A.top, B.top, u, skyU.top.value); mixC(A.hor, B.hor, u, skyU.hor.value); mixC(A.glow, B.glow, u, skyU.glow.value); skyU.clouds.value = lerp(A.clouds, B.clouds, u); skyU.cdark.value = lerp(A.cdark, B.cdark, u);
  mixC(A.key, B.key, u, key.color); key.intensity = lerp(A.ki, B.ki, u);
  // the key's direction in camera space, turned into the world
  camera.updateMatrixWorld(); const kc = v(...A.kp).lerp(v(...B.kp), u), m = camera.matrixWorld.elements;
  const right = v(m[0], 0, m[2]).normalize(), back = v(m[8], 0, m[10]).normalize(), kp = right.multiplyScalar(kc.x).add(v(0, kc.y, 0)).add(back.multiplyScalar(kc.z));
  key.position.copy(focus).add(kp.clone().multiplyScalar(4)); key.target.position.copy(focus); key.target.updateMatrixWorld();
  skyU.sunDir.value.copy(kp).normalize();
  mixC(A.hemi, B.hemi, u, hemi.color); mixC(A.hg, B.hg, u, hemi.groundColor); hemi.intensity = lerp(A.hi, B.hi, u);
  mixC(A.fog, B.fog, u, scene.fog.color); scene.fog.density = lerp(A.fogD, B.fogD, u);
  fill.intensity = lerp(A.fill, B.fill, u);
  const vg = post.vig.uniforms; vg.amt.value = lerp(A.vig, B.vig, u); vg.warm.value = lerp(A.warm, B.warm, u); vg.sat.value = lerp(A.sat, B.sat, u); vg.contrast.value = lerp(A.con, B.con, u);
  post.bloom.strength = lerp(A.bloom, B.bloom, u);
  lookReal(A, B, u, a, b, focus, kc);
  for (const h of moodHooks) h(A, B, u, a, b);
}
// ---------- the realistic look (film.json "look": "real"): sky light, ambient occlusion, a rim, a film grade ----------
// Off by default so older films re-render exactly as delivered. With it on:
//  - the sky itself lights the scene (image-based light from the mood's sky) in place of most of the flat hemisphere light,
//    so what faces the sky is lit by the sky's colour and what faces the ground falls darker;
//  - ground-contact and crevice shadows (GTAO) under feet, props, eaves and folds, computed from the paper cut-outs' real
//    shapes (the pass below honours each card's alpha, so no rectangular halos round a figure);
//  - a back light from the sky's bright side that catches the top of the ground and the edges of solid things;
//  - a film grade: cool shadows, warm highlights from the mood's own colours, and a fine grain that moves.
export const LOOK = { real: false };
export const rim = new THREE.DirectionalLight('#fff', 0); scene.add(rim, rim.target);
const NIGHTY = { night: 1, storm: 1, cell: 1, flashback: .7, candle: .7 };   // how much the practical lights should rule
const RIM = { night: .9, storm: .7, grey: .3, fog: .25, day: .55, dusk: 1.3, dawn: 1.1, room: .35, candle: .45, warm: .45, cell: .5, flashback: .45 };
{ // GTAO's normal pass with alpha: each material gets a normal material that discards where its texture is cut away
  const ao = post.dof.ao, NM = new WeakMap();
  const nmFor = m => { let n = NM.get(m); if (n) return n;
    const src = m.alphaMap ? m.alphaMap : (m.map && m.alphaTest > 0 ? m.map : null), ch = m.alphaMap ? 'g' : 'a', thr = Math.max(m.alphaTest || 0, .5);
    n = new THREE.MeshNormalMaterial({ side: m.side ?? THREE.FrontSide }); n.blending = THREE.NoBlending;
    if (src) { n.defines = { USE_UV: '' }; n.onBeforeCompile = sh => { sh.uniforms.aoCut = { value: src };
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', `uniform sampler2D aoCut;\nvoid main() {\n if (texture2D(aoCut, vUv).${ch} < ${thr.toFixed(3)}) discard;`); };
      n.customProgramCacheKey = () => 'aocut' + ch + thr; }
    NM.set(m, n); return n; };
  ao.renderOverride = function (r, overrideMaterial, rt, clearColor, clearAlpha) {
    const hid = [], sw = [];
    this.scene.traverse(o => { if (!o.visible) return;
      if (o.isSprite || o.isPoints || o.isLine) { o.visible = false; hid.push(o); return; }
      if (!o.isMesh || Array.isArray(o.material)) return; const m = o.material;
      if (m.isShaderMaterial || m.depthWrite === false || (m.transparent && !(m.alphaTest > 0)) || m.blending === THREE.AdditiveBlending) { o.visible = false; hid.push(o); return; }
      sw.push([o, m]); o.material = nmFor(m); });
    const oc = r.getClearColor(new THREE.Color()), oa = r.getClearAlpha(), oac = r.autoClear;
    r.setRenderTarget(rt); r.autoClear = false; r.setClearColor(clearColor, clearAlpha); r.clear();
    const bg = this.scene.background; this.scene.background = null; r.render(this.scene, this.camera); this.scene.background = bg;
    r.autoClear = oac; r.setClearColor(oc, oa);
    for (const [o, m] of sw) o.material = m; for (const o of hid) o.visible = true; };
}
const gradeShader = {
  uniforms: { tDiffuse: { value: null }, on: { value: 0 }, sh: { value: new THREE.Color('#203050') }, hi: { value: new THREE.Color('#ffe0b0') }, amt: { value: .12 }, grain: { value: .018 }, seed: { value: 0 }, res: { value: new THREE.Vector2(W, H) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float on, amt, grain, seed; uniform vec3 sh, hi; uniform vec2 res;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); if (on < .5) { gl_FragColor = c; return; }
      float l = dot(c.rgb, vec3(.2126, .7152, .0722));
      vec3 shN = sh / max(dot(sh, vec3(.2126, .7152, .0722)), .001), hiN = hi / max(dot(hi, vec3(.2126, .7152, .0722)), .001);
      c.rgb = mix(c.rgb, c.rgb * shN, amt * (1. - smoothstep(.0, .3, l)));
      c.rgb = mix(c.rgb, c.rgb * hiN, amt * .8 * smoothstep(.35, 1.1, l));
      vec2 q = floor(vUv * res * .5); float g = (h(q + seed * 37.1) + h(q * 1.7 + seed * 11.3) - 1.) * grain;
      c.rgb += g * (.35 + .65 * (1. - smoothstep(.0, .6, l))) * max(l, .04) * 4.;
      gl_FragColor = c; }`
};
post.grade = new ShaderPass(gradeShader); post.composer.insertPass(post.grade, post.composer.passes.length - 1);
function lookReal(A, B, u, a, b, focus, kc) {
  const g = post.grade.uniforms;
  if (!LOOK.real) { scene.environment = null; rim.intensity = 0; post.dof.aoAmt = 0; g.on.value = 0; return; }
  const hiA = lerp(A.hi, B.hi, u), dark = lerp(NIGHTY[a] ?? 0, NIGHTY[b] ?? 0, u); hemi.intensity = hiA * lerp(.5, .3, dark);
  scene.environment = skyEnv(u < .5 ? a : b); scene.environmentIntensity = hiA * lerp(.65, .4, dark); key.intensity *= lerp(1, .8, dark);
  camera.updateMatrixWorld(); const m = camera.matrixWorld.elements, right = v(m[0], 0, m[2]).normalize(), back = v(m[8], 0, m[10]).normalize();
  const rp = right.multiplyScalar(-Math.sign(kc.x || -1) * 7).add(v(0, Math.max(3, kc.y * .7), 0)).add(back.multiplyScalar(-2));
  rim.position.copy(focus).add(rp.multiplyScalar(4)); rim.target.position.copy(focus); rim.target.updateMatrixWorld();
  mixC(A.glow, B.glow, u, rim.color); rim.intensity = lerp(RIM[a] ?? .5, RIM[b] ?? .5, u) * lerp(A.ki, B.ki, u) * .8;
  post.dof.aoAmt = .9; g.on.value = 1; mixC(A.fog, B.fog, u, g.sh.value); mixC(A.key, B.key, u, g.hi.value);
}
// the shadow box follows the subject, sized to the shot (a wide shot needs a bigger box than a close-up)
export function shadowBox(size) { Object.assign(key.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: size * 10 + 200 }); key.shadow.camera.updateProjectionMatrix(); }
// ---------- captions: 1-3 words, key words in gold, chunky outlined type ----------
export function caption(words, keyIdx, y, times, t, cx = W / 2, maxW = .72, clear = true) {
  // Words never overlap and never reach the edges: the layout reserves each word's outline, the gap is wider than the outline,
  // the pop grows a word from .7 to exactly 1 (no overshoot, so it never covers a neighbour), and the whole line stays inside
  // the central 72% that phone players and the Shorts UI leave visible.
  if (clear) ox.clearRect(0, 0, W, H);
  if (!words) return;
  const lay = fs => { ox.font = `${fs}px "Lilita One"`; const sp = fs * .38, ws = words.map(w => ox.measureText(w).width + fs * .24); return { sp, ws, tot: ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1) }; };
  let fs = Math.round(W * .1), L = lay(fs);
  if (L.tot > W * maxW) { fs = Math.floor(fs * W * maxW / L.tot); L = lay(fs); }
  ox.textBaseline = 'middle'; ox.textAlign = 'center';
  let x = cx - L.tot / 2;
  words.forEach((w, i) => {
    const age = t - times[i], c = x + L.ws[i] / 2;
    if (age >= 0) {
      const u = Math.min(1, age / .1), k = .7 + .3 * (1 - (1 - u) ** 3);
      ox.save(); ox.translate(c, y); ox.scale(k, k); ox.globalAlpha = Math.min(1, age / .05);
      ox.lineJoin = 'round'; ox.lineWidth = fs * .24; ox.strokeStyle = '#120d0a'; ox.strokeText(w, 0, fs * .06);
      ox.lineWidth = fs * .17; ox.strokeText(w, 0, 0);
      ox.fillStyle = (Array.isArray(keyIdx) ? keyIdx.includes(i) : i === keyIdx) ? '#ffcf3a' : '#fffaf0'; ox.fillText(w, 0, 0);
      ox.restore();
    }
    x += L.ws[i] + L.sp;
  });
  ox.textAlign = 'start';
}
