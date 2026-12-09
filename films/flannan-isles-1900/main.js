// The Flannan Isles (December 1900): engine. Paper cut-out characters in lit 3D sets (vertical 1080x1920): Eilean Mor on its
// cliffs in a storm sea, the lighthouse and the keepers' compound, the east landing stair and the wrecked west landing, the two
// steamers (Archtor, Hesperus), a rowing boat, a flare, and the interiors (the kitchen with its pegs and clock, the bedroom).
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { mulberry, TAU } from '/core/lib.js';
import * as P from './paper.js';
import * as C from './cast.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const W = innerWidth || 1080, H = innerHeight || 1920;
for (const id of ['stage', 'ov']) { const e = document.getElementById(id); e.style.width = W + 'px'; e.style.height = H + 'px'; }
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const ox = ov.getContext('2d');
const Q = new URLSearchParams(location.search);
const SS = +(Q.get('ss') || 2);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H);
renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, .05, 2600);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SS, ao: false });

const tex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
const shadeHex = (hex, l) => { const c = new THREE.Color(hex); c.multiplyScalar(l); return '#' + c.getHexString(); };
const v = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- paper cards ----------
function cardMesh(c, info, ppm = P.PPM, ppmY = ppm) {
  const t = tex(c), w = info.W / ppm, h = info.H / ppmY;
  const g = new THREE.PlaneGeometry(w, h); g.translate(w / 2 - info.ax / ppm, h / 2 - (info.H - info.ay) / ppmY, 0);
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, alphaToCoverage: true, roughness: .93, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5 });
  mesh.customDistanceMaterial = new THREE.MeshDistanceMaterial({ map: t, alphaTest: .5 });
  return { mesh, t, c };
}
const card2 = (w, h, draw, res, ppm, ppmY) => { const c = P.cvHi(w, h, res); return cardMesh(c, draw(c.getContext('2d')), ppm, ppmY); };

// ---------- the character rig (paper cards on pivots) ----------
const PROPS = { flag: [200, 360], bowler: [300, 200], pitchfork: [110, 420], umbrella: [420, 800], hatoff: [300, 150], binoculars: [180, 120], whip: [40, 300], shovel: [80, 400] };
const PROP_POSE = { flag: [0, .02, .02, 0], bowler: [0, -.05, .03, 0], pitchfork: [0, .05, .02, .35], umbrella: [0, .05, .03, 0], hatoff: [0, .02, .02, 0], binoculars: [0, 0, .02, 0], whip: [0, .02, .02, .3], shovel: [0, .06, .02, .5] };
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
  let hat = null; const hatY = who.hat === 'coif' || who.hat === 'cloche' ? .5 : .55;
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
const lerp = (a, b, u) => a + (b - a) * u;
// ---------- procedural textures ----------
function noiseCanvas(n, seed, base, spots, a = .25, blobs = 900, rmax = 30) {
  const c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = base; x.fillRect(0, 0, n, n);
  for (let i = 0; i < blobs; i++) {
    const px = R() * n, py = R() * n, r = 2 + R() * rmax, col = spots[Math.floor(R() * spots.length)];
    x.globalAlpha = a * R(); x.fillStyle = col;
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { x.beginPath(); x.arc(px + dx, py + dy, r, 0, TAU); x.fill(); }
  }
  x.globalAlpha = 1; return c;
}
function grassTex(seed, base = '#5f8a3a', stripes = true) {
  // mown turf: broad light/dark mower stripes, clover and blade flecks, a few hoof divots
  const n = 1024, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = base; x.fillRect(0, 0, n, n);
  if (stripes) for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,220,.07)' : 'rgba(0,30,0,.08)'; x.fillRect(i * n / 4, 0, n / 4, n); }
  for (let i = 0; i < 9000; i++) { const px = R() * n, py = R() * n, l = R(); x.strokeStyle = l < .5 ? `rgba(30,60,15,${.35 * R()})` : `rgba(190,220,120,${.3 * R()})`; x.lineWidth = 1 + R() * 1.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - .5) * 4, py - 4 - R() * 8); x.stroke(); }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(90,60,30,${.25 + R() * .3})`; x.beginPath(); x.ellipse(R() * n, R() * n, 5 + R() * 8, 3 + R() * 4, R() * 3, 0, TAU); x.fill(); }
  return c;
}
function plankTex(base, seed, n = 16) {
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
function strawTex(seed) {
  const n = 512, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = '#b8924a'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 3500; i++) { const px = R() * n, py = R() * n, a = R() * TAU, l = 8 + R() * 22; x.strokeStyle = R() < .5 ? `rgba(240,210,130,${.6 * R()})` : `rgba(120,80,30,${.5 * R()})`; x.lineWidth = 1 + R() * 1.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  return c;
}
const glowT = (() => {
  const c = P.cv(256, 256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,240,210,1)'); g.addColorStop(.15, 'rgba(255,200,120,.55)'); g.addColorStop(.45, 'rgba(255,150,60,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
})();
const flameT = (() => {
  const c = P.cv(128, 256), x = c.getContext('2d');
  const blob = (col, s) => { x.beginPath(); x.moveTo(64, 250); x.bezierCurveTo(64 - 52 * s, 240, 64 - 40 * s, 140, 64, 20 + (1 - s) * 90); x.bezierCurveTo(64 + 40 * s, 140, 64 + 52 * s, 240, 64, 250); x.fillStyle = col; x.fill(); };
  blob('#e8541c', 1); blob('#ffa02c', .72); blob('#ffe08a', .42); blob('#fff8e0', .2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const box = (w, h, d, mat, px, py, pz, parent, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(px, py, pz); m.castShadow = cast; m.receiveShadow = true; (parent || scene).add(m); return m; };
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .9, ...o });
function cardFlat(c, wM, hM, pos, parent = scene, opts = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshStandardMaterial({ map: tex(c), alphaTest: .5, roughness: 1, side: THREE.DoubleSide, ...opts }));
  m.geometry.translate(0, hM / 2, 0); m.position.copy(pos); m.castShadow = !!opts.cast; parent.add(m); return m;
}
// lamps
const lamps = [];
function lamp(p, parent = scene, li = 6, shadow = false) {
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
const shafts = [];
function shaft(p, w, len, rx, rz, col = '#ffe2b0', op = .35, parent = scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshBasicMaterial({ map: shaftT, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.geometry.translate(0, -len / 2, 0); m.position.copy(p); m.rotation.set(rx, 0, rz, 'YXZ'); parent.add(m); m.userData.op = op; shafts.push(m); return m;
}
function grainLite(x, w, h, seed) { const R = mulberry(seed + 999); for (let i = 0; i < w * h / 90; i++) { x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,250,240'},${R() * .05})`; x.fillRect(R() * w, R() * h, 2, 2); } }
const ironM2 = mat('#22282a', { metalness: .5, roughness: .45 });
const woodM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#7a5a3a', 81, 8)), roughness: .95 });
function barrel(p, parent = scene) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.32, .28, .9, 14), woodM); m.position.copy(p).add(v(0, .45, 0)); m.castShadow = true; m.receiveShadow = true; parent.add(m); for (const yy of [-.3, .3]) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(.315, .02, 4, 18), ironM2); hoop.rotation.x = Math.PI / 2; hoop.position.y = yy; m.add(hoop); } return m; }
function crate(p, s = .7, parent = scene) { return box(s, s, s, woodM, p.x, p.y + s / 2, p.z, parent); }
// ---------- the sea: one big plane, a Gerstner swell on the GPU, the same sum on the CPU for anything that floats ----------
export const SEA = { amp: 1, speed: .85, t: 0, y: 0 };
const WAVES = [[.35, .62, 38, .55], [1.15, .34, 22, .5], [-.55, .24, 13.5, .45], [2.3, .12, 7.8, .4], [-1.8, .07, 4.8, .3]];
const WV = WAVES.map(([a, A, L, Q]) => { const k = TAU / L; return { dx: Math.cos(a), dz: Math.sin(a), A, k, om: Math.sqrt(9.8 * k), Q }; });
const AMP_SUM = WV.reduce((s, w) => s + w.A, 0);
export function seaH(x, z, t = SEA.t) { let y = 0; for (const w of WV) y += w.A * SEA.amp * Math.sin(w.k * (w.dx * x + w.dz * z) - w.om * SEA.speed * t); return y; }
// the slope of the sea at a point: d(height)/dx, d(height)/dz (for pitching and rolling)
export function seaSlope(x, z, t = SEA.t) { let gx = 0, gz = 0; for (const w of WV) { const c = Math.cos(w.k * (w.dx * x + w.dz * z) - w.om * SEA.speed * t) * w.A * SEA.amp * w.k; gx += c * w.dx; gz += c * w.dz; } return [gx, gz]; }
const seaU = { uT: { value: 0 }, uAmp: { value: 1 }, uOff: { value: new THREE.Vector3() }, uW: { value: WV.map(w => new THREE.Vector4(w.dx, w.dz, w.A, w.k)) }, uW2: { value: WV.map(w => new THREE.Vector2(w.om, w.Q)) }, uAmpSum: { value: AMP_SUM }, uFoam: { value: 1 }, uDeep: { value: new THREE.Color('#0e2226') } };
export const seaM = new THREE.MeshPhysicalMaterial({ color: '#2a4a4c', roughness: .24, metalness: 0, clearcoat: .25, clearcoatRoughness: .35, envMapIntensity: .55 });
seaM.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, seaU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
    uniform float uT, uAmp; uniform vec3 uOff; uniform vec4 uW[5]; uniform vec2 uW2[5]; varying float vH; varying vec3 vSeaP;`)
    .replace('#include <beginnormal_vertex>', `vec3 seaD = vec3(0.); vec3 objectNormal = vec3(0., 1., 0.);
      { vec3 wp = position + uOff;
        for (int i = 0; i < 5; i++) { vec2 D = uW[i].xy; float A = uW[i].z * uAmp, k = uW[i].w, f = k * dot(D, wp.xz) - uW2[i].x * uT, Q = uW2[i].y, c = cos(f), s = sin(f);
          seaD.x += Q * A * D.x * c; seaD.z += Q * A * D.y * c; seaD.y += A * s;
          objectNormal.x -= D.x * k * A * c; objectNormal.z -= D.y * k * A * c; objectNormal.y -= Q * k * A * s; }
        objectNormal = normalize(objectNormal); vH = seaD.y; vSeaP = wp + seaD; }`)
    .replace('#include <begin_vertex>', 'vec3 transformed = position + seaD;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    uniform float uAmp, uAmpSum, uFoam, uT; uniform vec3 uDeep; varying float vH; varying vec3 vSeaP;
    float sh1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float sn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sh1(i), sh1(i + vec2(1, 0)), f.x), mix(sh1(i + vec2(0, 1)), sh1(i + vec2(1, 1)), f.x), f.y); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      { float hn = vH / max(uAmpSum * uAmp, .01);
        diffuseColor.rgb = mix(uDeep, diffuseColor.rgb, smoothstep(-.7, .6, hn));            // troughs deep and dark, crests lit through
        float n = sn(vSeaP.xz * .45 + uT * .05) * .6 + sn(vSeaP.xz * 1.7 - uT * .08) * .4;
        float foam = smoothstep(.42, .9, hn + (n - .5) * .5) * uFoam;                        // white caps on the crests, broken by noise
        float streak = smoothstep(.72, .95, sn(vec2(vSeaP.x * .25, vSeaP.z * 1.6))) * .25 * uFoam;   // wind streaks
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .88), clamp(foam * .85 + streak * smoothstep(-.2, .4, hn), 0., 1.)); }`)
    .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      { vec2 q = vSeaP.xz; float e = .3; float a = sn(q * 2.1 + uT * .4), b = sn(q * 2.1 + vec2(e, 0.) + uT * .4), c2 = sn(q * 2.1 + vec2(0., e) + uT * .4);
        normal = normalize(normal + (viewMatrix * vec4(a - b, 0., a - c2, 0.)).xyz * .28); }`);
};
const seaG = new THREE.PlaneGeometry(460, 460, 320, 320); seaG.rotateX(-Math.PI / 2);
export const SEAMESH = new THREE.Mesh(seaG, seaM); SEAMESH.frustumCulled = false; SEAMESH.receiveShadow = true; scene.add(SEAMESH);
export function seaSet(t, o = {}) {
  SEA.t = t; SEA.amp = o.amp ?? 1; SEAMESH.visible = o.on ?? true;
  seaU.uT.value = t * SEA.speed; seaU.uAmp.value = SEA.amp; seaU.uFoam.value = o.foam ?? 1;
  // the plane follows the camera in whole grid steps, so the swell never slides
  const step = 460 / 320, cx = Math.round(camera.position.x / step) * step, cz = Math.round((camera.position.z - 120 * Math.sign(1)) / step) * step;
  SEAMESH.position.set(cx, SEA.y || 0, cz); seaU.uOff.value.set(cx, 0, cz);
}


// ---------- Eilean Mor, the Flannan Isles, December 1900 ----------
// The island lies along x (east +x, west -x): a grassy dome about 170 m by 70 m on sheer cliffs; the sea is at y = -40.
// The lighthouse and the keepers' building stand in a walled compound near the top (around x = -4, z = 0).
// The east landing stair runs down a rock rib along +x at z = -14; the west landing is a shelf at y = -22 on the west cliff.
SEA.y = -40;
const smooth = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const hsh = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hsh(ix, iz), hsh(ix + 1, iz), ux), lerp(hsh(ix, iz + 1), hsh(ix + 1, iz + 1), ux), uz); }
const ISL = { a: 84, b: 34 };
function rawH(x, z) {
  let rr = (x / ISL.a) ** 2 + (z / ISL.b) ** 2;
  rr += (vnoise(x * .022 + 3, z * .022) - .5) * .55 + (vnoise(x * .06, z * .06 + 5) - .5) * .28 + (vnoise(x * .16, z * .16 + 2) - .5) * .1;   // a ragged coast: bays, points
  const q = smooth(.8, 1.0, rr), inside = 1 - q;
  const dome = 10 * Math.pow(Math.max(0, 1 - Math.min(1, rr)), .6) + (vnoise(x * .05, z * .05 + 9) - .5) * 3 + (vnoise(x * .4, z * .4) - .5) * .3;
  // the cliff: a convex brow, a near-vertical face, a talus apron of fallen blocks at the foot
  const face = 1 - Math.pow(q, .55), foot = SEA.y - 6 - vnoise(x * .1, z * .1) * 4;
  let y = lerp(foot, dome, face);
  const band = Math.sin(Math.PI * Math.min(1, q * 1.05));
  y += band * ((vnoise(x * .22, z * .22) - .5) * 9 + (vnoise(x * .7, z * .7 + 3) - .5) * 3 + (vnoise(x * 2.1, z * 2.1) - .5) * .8);   // buttresses, gullies, ledges
  return y;
}
export const CMP = { x: -4, z: 0 }; CMP.y = rawH(CMP.x, CMP.z);
export const STAIR = { z: -14, x0: 54, x1: 94, w: 1.7 }; STAIR.y0 = rawH(STAIR.x0, STAIR.z) - .1; STAIR.y1 = SEA.y + 1.3;
export const stairY = x => lerp(STAIR.y0, STAIR.y1, Math.max(0, Math.min(1, (x - STAIR.x0) / (STAIR.x1 - STAIR.x0))));
export const WEST = { x: -79, z: 6, y: -22, r: 4.5 }; for (let xx = -110; xx < 0; xx += .1) if (rawH(xx, WEST.z) > WEST.y) { WEST.x = xx + 2.5; break; }
export function groundH(x, z) {
  let y = rawH(x, z);
  const fl = 1 - smooth(15, 22, Math.hypot(x - CMP.x, (z - CMP.z) * 1.25)); y = lerp(y, CMP.y, fl);                 // the compound terrace
  if (x > STAIR.x0 - 4 && x < STAIR.x1 + 6) {                                                                         // the stair's rock rib
    const dz = Math.abs(z - STAIR.z), crest = stairY(x) - .32 - Math.max(0, dz - STAIR.w / 2 - .5) * 1.1;   // a promontory: its crest carries the steps, its flanks fall at about 48 degrees
    const m = (1 - smooth(STAIR.w / 2 + 6, STAIR.w / 2 + 16, dz)) * smooth(STAIR.x0 - 4, STAIR.x0, x) * (1 - smooth(STAIR.x1 + 3, STAIR.x1 + 6, x));
    y = dz < STAIR.w / 2 + .5 ? lerp(y, crest, m) : lerp(y, Math.max(y, crest), m);   // a cutting at the top, a rib of rock out over the sea
  }
  const dw = Math.hypot(x - WEST.x, z - WEST.z); if (dw < WEST.r + 2 && y > WEST.y) y = lerp(y, WEST.y, 1 - smooth(WEST.r, WEST.r + 1.6, dw));   // the west landing: a flat cut into the cliff
  return y;
}
export const groundN = (x, z) => { const e = .05; return v(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize(); };
// ---------- materials ----------
function rockC(seed) {   // Lewisian gneiss: dark grey, pale streaky bands, cracks, lichen and bird-lime
  const n = 512, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#56524c'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 70; i++) { const y0 = R() * n, a = (R() - .5) * .5; x.strokeStyle = R() < .6 ? `rgba(150,146,138,${.2 + R() * .25})` : `rgba(30,28,26,${.25 + R() * .25})`; x.lineWidth = 2 + R() * 10; x.beginPath(); x.moveTo(-20, y0); for (let k = 1; k <= 8; k++) x.lineTo(k * n / 8 + 20, y0 + Math.tan(a) * k * 64 + (R() - .5) * 20); x.stroke(); }
  for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${R() < .5 ? '20,18,16' : '200,196,186'},${R() * .15})`; x.beginPath(); x.ellipse(R() * n, R() * n, 4 + R() * 30, 3 + R() * 16, R() * 3, 0, TAU); x.fill(); }
  for (let i = 0; i < 12; i++) { x.strokeStyle = "rgba(14,12,10,.45)"; x.lineWidth = 1 + R() * 1.5; let px = R() * n, py = R() * n; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (R() - .5) * 40; py += 10 + R() * 30; x.lineTo(px, py); } x.stroke(); }
  for (let i = 0; i < 60; i++) { x.fillStyle = R() < .5 ? `rgba(200,170,70,${.3 + R() * .3})` : `rgba(230,228,215,${.25 + R() * .3})`; x.beginPath(); x.arc(R() * n, R() * n, 1 + R() * 5, 0, TAU); x.fill(); }
  return c;
}
const landU = { uRock: { value: tex(rockC(3)) }, uGrass: { value: tex(grassTex(4, '#5f6e3c', false)) }, uSeaY: { value: SEA.y } };
landU.uRock.value.wrapS = landU.uRock.value.wrapT = landU.uGrass.value.wrapS = landU.uGrass.value.wrapT = THREE.RepeatWrapping;
export const landM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .95 });
landM.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, landU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform sampler2D uRock, uGrass; uniform float uSeaY;')
    .replace('#include <map_fragment>', `
      vec3 bw = pow(abs(vWN), vec3(4.)); bw /= (bw.x + bw.y + bw.z);
      vec3 rk = texture2D(uRock, vWP.zy * vec2(.045, .03)).rgb * bw.x + texture2D(uRock, vWP.xz * .05).rgb * bw.y + texture2D(uRock, vWP.xy * vec2(.045, .03)).rgb * bw.z;
      rk *= mix(.6, 1.25, texture2D(uRock, vWP.zy * .009 + vWP.xz * .006).r * 1.6);   // big tonal patches across the face
      vec3 gr = texture2D(uGrass, vWP.xz * .1).rgb * mix(.85, 1.1, texture2D(uGrass, vWP.xz * .013).g);
      float g = smoothstep(.6, .82, vWN.y) * smoothstep(uSeaY + 26., uSeaY + 34., vWP.y);
      vec3 col = mix(rk, gr, g);
      col *= mix(.45, 1., smoothstep(uSeaY + .3, uSeaY + 6., vWP.y));
      diffuseColor.rgb *= col;`);
};
function landMesh(x0, x1, z0, z1, nx, nz) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundH(p.getX(i), p.getZ(i)));
  g.computeVertexNormals(); const m = new THREE.Mesh(g, landM); m.receiveShadow = true; m.castShadow = true; scene.add(m); return m;
}
export const LAND = landMesh(-108, 112, -52, 52, 330, 156);
// surf where the swell breaks on the rock: a foam band traced round the coast at sea level, drifting
const foamC = (() => { const c = P.cv(512, 128), x = c.getContext('2d'), R = mulberry(41); x.clearRect(0, 0, 512, 128);
  for (let i = 0; i < 700; i++) { const px = R() * 512, py = 20 + Math.pow(R(), 1.6) * 100, r = 3 + R() * 14; x.fillStyle = `rgba(240,246,248,${.25 + R() * .5})`; x.beginPath(); x.ellipse(px, 128 - py, r * 1.6, r * .7, 0, 0, TAU); x.fill(); }
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.35, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, 512, 128); return c; })();
export const SURF = (() => { const N = 360, pos = [], uv = [], idx = []; let acc = 0, prev = null;
  for (let i = 0; i <= N; i++) { const a = i / N * TAU, dx = Math.cos(a), dz = Math.sin(a); let r = 10; for (; r < 140; r += .25) if (groundH(dx * r, dz * r) < SEA.y + .4) break;
    const cx = dx * r, cz = dz * r; if (prev) acc += Math.hypot(cx - prev[0], cz - prev[1]); prev = [cx, cz];
    pos.push(cx - dx * 1.2, SEA.y + .35, cz - dz * 1.2, cx + dx * 7, SEA.y + .35, cz + dz * 7); uv.push(acc / 30, 1, acc / 30, 0); }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const t = tex(foamC); t.wrapS = THREE.RepeatWrapping; const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: '#e8eef0' })); scene.add(m);
  return { m, set(t2, k = 1) { m.visible = k > 0; m.material.opacity = k * (.75 + .25 * Math.sin(t2 * 1.3)); t.offset.x = t2 * .03; m.scale.setScalar(1 + .012 * Math.sin(t2 * .9)); } }; })();
// the other Flannan isles on the horizon: rock domes in the haze
const islet = (x, z, s, h, seed) => { const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, R = mulberry(seed);
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 + (vnoise(X * 2 + seed, Z * 2) - .5) * .5; p.setXYZ(i, X * s * k, Math.max(Y, -.2) * h * (1 + (R() - .5) * .1), Z * s * .7 * k); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, landM); m.position.set(x, SEA.y - 2, z); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
export const ISLETS = [islet(-260, -330, 40, 30, 3), islet(120, -380, 55, 24, 7), islet(-420, 60, 30, 18, 11), islet(330, 180, 26, 16, 13)];

function whiteC(seed, w = 512, h = 512, courses = 0) {   // lime-washed rubble stone: warm white, faint courses, rain streaks
  const c = P.cv(w, h), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#ebe6da'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${R() < .5 ? '150,140,120' : '255,255,250'},${R() * .1})`; x.beginPath(); x.ellipse(R() * w, R() * h, 10 + R() * 40, 6 + R() * 20, R() * 3, 0, TAU); x.fill(); }
  if (courses) { x.strokeStyle = 'rgba(120,110,95,.18)'; x.lineWidth = 2; for (let y = 0; y < h; y += h / courses) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); for (let k = 0; k < 6; k++) { const bx = R() * w; x.beginPath(); x.moveTo(bx, y); x.lineTo(bx, y + h / courses); x.stroke(); } } }
  for (let i = 0; i < 50; i++) { const sx = R() * w, l = 30 + R() * 160, g = x.createLinearGradient(0, 0, 0, l); g.addColorStop(0, 'rgba(110,100,85,.16)'); g.addColorStop(1, 'rgba(110,100,85,0)'); x.fillStyle = g; x.fillRect(sx, R() * h * .3, 2 + R() * 4, l); }
  const g = x.createLinearGradient(0, h * .8, 0, h); g.addColorStop(0, 'rgba(90,85,70,0)'); g.addColorStop(1, 'rgba(90,85,70,.4)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  grainLite(x, w, h, seed); return c;
}
function slateC(seed) { const n = 512, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#3e434a'; x.fillRect(0, 0, n, n); for (let r = 0; r < 16; r++) for (let k = 0; k < 10; k++) { x.fillStyle = shadeHex('#4a5058', .75 + R() * .4); x.fillRect(k * 51.2 + (r % 2) * 25 + 1, r * 32 + 1, 49, 30); } return c; }
function gravelC(seed) { return noiseCanvas(256, seed, '#6e6a60', ['#4a4640', '#8a867a', '#5a564e', '#9a968a'], .5, 2500, 4); }
const whiteM = new THREE.MeshStandardMaterial({ map: tex(whiteC(3, 512, 512, 0), [3, 1]), roughness: .92 });
const towerM = new THREE.MeshStandardMaterial({ map: tex(whiteC(5, 1024, 512, 18), [2, 1]), roughness: .9 });
const slateM = new THREE.MeshStandardMaterial({ map: tex(slateC(6), [3, 1]), roughness: .7 });
const darkM = mat('#1e1f22', { roughness: .6, metalness: .3 }), ironM = mat('#22262a', { metalness: .6, roughness: .5 }), frameM = mat('#f0ebe0');
const ropeM = mat('#2a2218', { roughness: .8 }), mastM = mat('#8a6a42', { roughness: .7 }), brassM = mat('#c9a35a', { metalness: .8, roughness: .3 });
function rope(a, b, r, parent, m = ropeM) { const d = b.clone().sub(a), l = d.length(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 5, 1, true), m); c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize()); parent.add(c); return c; }
function spar(a, b, r0, r1, parent, m = mastM) { const d = b.clone().sub(a), l = d.length(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, l, 12), m); c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize()); c.castShadow = true; parent.add(c); return c; }
const stoneStepM = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 21, '#6a6660', ['#4a4640', '#8a8478', '#3a3632'], .4, 900, 14)), roughness: .95 });
const gravelM = new THREE.MeshStandardMaterial({ map: tex(gravelC(8), [1, 12]), roughness: 1 });
// window glass: warm lamplight from inside (the hook, the flashback), dead grey otherwise
const winM = new THREE.MeshStandardMaterial({ color: '#2a2a2a', emissive: '#ffb860', emissiveIntensity: 0, roughness: .25, metalness: .2 });
export function windowsGlow(k) { winM.emissiveIntensity = 1.5 * k; winM.color.set(k > .1 ? '#3a2a1a' : '#4a525a'); }
const ribbon = (pts, w, m, lift = .04) => {   // a flat strip laid on the ground along a curve (the path)
  const cur = new THREE.CatmullRomCurve3(pts.map(([x, z]) => v(x, 0, z))), N = 160, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const u = i / N, p = cur.getPointAt(u), tg = cur.getTangentAt(u), nx = -tg.z, nz = tg.x;
    for (const s of [-1, 1]) { const x = p.x + nx * s * w / 2, z = p.z + nz * s * w / 2; pos.push(x, groundH(x, z) + lift, z); uv.push(s < 0 ? 0 : 1, u * 30); } }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mm = new THREE.Mesh(g, m); mm.receiveShadow = true; scene.add(mm); return mm; };

// ---------- the lighthouse: a white tower, the gallery, the lantern with its lens; the beam sweeps when lit ----------
export const LH = (() => {
  const x = CMP.x - 9, z = CMP.z - .5, y0 = CMP.y, g = new THREE.Group(); g.position.set(x, y0, z); scene.add(g);
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.2, 18, 48), towerM); tw.position.y = 9; tw.castShadow = tw.receiveShadow = true; g.add(tw);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.55, .6, 48), whiteM); plinth.position.y = .3; plinth.castShadow = plinth.receiveShadow = true; g.add(plinth);
  for (const [yy, a] of [[4.5, .6], [9.5, 2.4], [14.2, .9]]) { const wn = new THREE.Mesh(new THREE.PlaneGeometry(.42, .7), winM); const r = 2.2 - (yy / 18) * .45 + .015; wn.position.set(Math.sin(a) * r, yy, Math.cos(a) * r); wn.rotation.y = a; g.add(wn); }
  const corb = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 1.8, .7, 48), towerM); corb.position.y = 18.35; corb.castShadow = true; g.add(corb);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, .14, 48), darkM); deck.position.y = 18.75; g.add(deck);
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; box(.05, 1.0, .05, darkM, Math.sin(a) * 2.52, 19.3, Math.cos(a) * 2.52, g, false); }
  for (const yy of [19.8, 19.35]) { const rg = new THREE.Mesh(new THREE.TorusGeometry(2.52, .035, 6, 64), darkM); rg.rotation.x = Math.PI / 2; rg.position.y = yy; g.add(rg); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, .9, 32), towerM); base.position.y = 19.25; g.add(base);
  const glassM = new THREE.MeshStandardMaterial({ color: '#7a8a90', roughness: .1, metalness: .4, transparent: true, opacity: .55, emissive: '#ffe6a8', emissiveIntensity: 0, side: THREE.DoubleSide, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 2.3, 16, 1, true), glassM); glass.position.y = 20.85; g.add(glass);
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU; box(.05, 2.3, .05, darkM, Math.sin(a) * 1.5, 20.85, Math.cos(a) * 1.5, g, false); }
  for (const yy of [19.7, 21.98]) { const rg = new THREE.Mesh(new THREE.TorusGeometry(1.5, .05, 6, 48), darkM); rg.rotation.x = Math.PI / 2; rg.position.y = yy; g.add(rg); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.62, 32, 12, 0, TAU, 0, Math.PI / 2), mat('#2c3634', { roughness: .45, metalness: .3 })); dome.scale.y = .62; dome.position.y = 22.0; dome.castShadow = true; g.add(dome);
  const vent = new THREE.Mesh(new THREE.SphereGeometry(.26, 16, 10), darkM); vent.position.y = 23.1; g.add(vent); spar(v(0, 23.2, 0), v(0, 24.4, 0), .03, .02, g, darkM);
  // the lens: a brass-ringed glass drum; lit, a hot core, a glow, two beams turning
  const lensM = new THREE.MeshStandardMaterial({ color: '#c8c0a0', emissive: '#fff0c0', emissiveIntensity: 0, roughness: .2, metalness: .4 });
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 1.3, 20), lensM); lens.position.y = 20.8; g.add(lens);
  for (const yy of [20.2, 20.55, 20.9, 21.25]) { const rg = new THREE.Mesh(new THREE.TorusGeometry(.56, .025, 6, 32), brassM); rg.rotation.x = Math.PI / 2; rg.position.y = yy; g.add(rg); }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffe2a0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 })); glow.scale.setScalar(9); glow.position.y = 20.8; g.add(glow);
  const beamC = (() => { const c = P.cv(64, 256), q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(.6, 'rgba(255,240,200,.3)'); gr.addColorStop(1, 'rgba(255,245,215,1)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 256); return new THREE.CanvasTexture(c); })();
  const beamM = new THREE.MeshBasicMaterial({ map: beamC, color: '#fff0c8', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const rot = new THREE.Group(); rot.position.y = 20.8; g.add(rot);
  for (const s of [0, Math.PI]) { const cg = new THREE.ConeGeometry(9, 140, 24, 1, true); cg.translate(0, -70, 0); cg.rotateZ(Math.PI / 2); const m = new THREE.Mesh(cg, beamM); m.rotation.y = s; rot.add(m); }
  const pl = new THREE.PointLight('#ffe0a0', 0, 40, 1.5); pl.position.y = 20.8; g.add(pl);
  return { g, x, z, y0, top: y0 + 20.8, rot, glow, glassM, lensM, beamM, pl,
    on(k, t, spin = .9) { lensM.emissiveIntensity = 3 * k; glassM.emissiveIntensity = .35 * k; glow.material.opacity = .9 * k; beamM.opacity = .16 * k; pl.intensity = 30 * k; rot.rotation.y = t * spin; rot.visible = k > .01; } };
})();

// ---------- the keepers' building: one storey, lime-washed, slate roof; four sash windows and the door on the south front ----------
export const HOUSE = (() => {
  const x0 = CMP.x - 7.2, x1 = CMP.x + 9, z0 = CMP.z - 3.2, z1 = CMP.z + 3.2, h = 3.3, y0 = CMP.y, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2;
  const g = new THREE.Group(); g.position.set(cx, y0, CMP.z); scene.add(g);
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), whiteM); walls.position.y = h / 2; walls.castShadow = walls.receiveShadow = true; g.add(walls);
  const rise = 1.5, ov = .3, L = Math.hypot(d / 2 + ov, rise + ov * rise / (d / 2)), ang = Math.atan2(rise, d / 2);
  const gs = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
  for (const s of [-1, 1]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gs), whiteM); gm.rotation.y = s * Math.PI / 2; gm.position.set(s * w / 2, h, 0); g.add(gm); }
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w + ov * 2, .1, L), slateM); m.castShadow = m.receiveShadow = true; m.position.set(0, h + rise / 2 - .05, s * (d / 2 + ov) / 2); m.rotation.x = s * ang; g.add(m); }
  box(w + ov * 2, .12, .2, mat('#2e3238'), 0, h + rise + .02, 0, g);
  const chims = [];
  for (const cxx of [-w / 2 + 1.2, w / 2 - .5, 1.5]) { box(.7, 1.6, .9, whiteM, cxx, h + rise + .3, 0, g); for (const px of [-.15, .15]) { const pot = new THREE.Mesh(new THREE.CylinderGeometry(.09, .11, .35, 10), mat('#7a4a34')); pot.position.set(cxx + px, h + rise + 1.25, 0); pot.castShadow = true; g.add(pot); } chims.push(v(cx + cxx, y0 + h + rise + 1.4, CMP.z)); }
  const wins = [-6.2, -3.6, 2.6, 5.4];
  for (const wx of wins) { const wy = 1.75, ww = .9, wh = 1.3; const gl = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), winM); gl.position.set(wx, wy, d / 2 + .012); g.add(gl);
    box(ww + .16, .1, .08, frameM, wx, wy - wh / 2, d / 2 + .04, g, false); box(ww + .16, .1, .08, frameM, wx, wy + wh / 2, d / 2 + .04, g, false); box(.06, wh, .06, frameM, wx, wy, d / 2 + .04, g, false); box(ww, .06, .06, frameM, wx, wy, d / 2 + .04, g, false);
    for (const sx of [-1, 1]) box(.07, wh + .1, .07, frameM, wx + sx * (ww / 2 + .04), wy, d / 2 + .04, g, false); box(ww + .3, .08, .2, mat('#c8c2b4'), wx, wy - wh / 2 - .08, d / 2 + .08, g); }
  const dx = -.5, dw = 1.0, dh = 2.1;
  const doorway = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), new THREE.MeshStandardMaterial({ color: '#0e0c0a', emissive: '#ffb060', emissiveIntensity: 0 })); doorway.position.set(dx, dh / 2, d / 2 + .006); g.add(doorway);
  const doorG = new THREE.Group(); doorG.position.set(dx - dw / 2, 0, d / 2 + .03); g.add(doorG);
  box(dw, dh, .07, mat('#2c3a4a', { roughness: .6 }), dw / 2, dh / 2, 0, doorG); box(.06, .06, .1, brassM, dw * .86, dh * .5, .03, doorG, false);
  for (const yy of [.55, 1.55]) box(dw * .8, .5, .02, mat('#263342', { roughness: .6 }), dw / 2, yy, .045, doorG, false);
  box(dw + .3, .14, .14, frameM, dx, dh + .07, d / 2 + .06, g, false); for (const sx of [-1, 1]) box(.14, dh, .14, frameM, dx + sx * (dw / 2 + .07), dh / 2, d / 2 + .06, g, false);
  box(dw + .5, .12, .6, mat('#8a867c'), dx, .06, d / 2 + .3, g);
  const doorW = v(cx + dx, y0, CMP.z + d / 2 + .05);
  return { g, doorG, doorway, chims, doorW, x0, x1, z0, z1, h, y0, cx };
})();
// the compound wall with its gate; the flagstaff outside; the gravel path down to the east landing
export const COMPOUND = (() => {
  const xa = CMP.x - 14, xb = CMP.x + 13, za = CMP.z - 8, zb = CMP.z + 9.5, h = 1.6, t = .45, y0 = CMP.y, gx = HOUSE.doorW.x, gw = 1.7;
  const wall = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), m = box(l + t, h, t, whiteM, (x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); const cp = box(l + t + .1, .12, t + .12, mat('#b8b2a4'), (x0 + x1) / 2, y0 + h + .06, (z0 + z1) / 2); cp.rotation.y = m.rotation.y; };
  wall(xa, za, xb, za); wall(xa, za, xa, zb); wall(xb, za, xb, zb); wall(xa, zb, gx - gw / 2 - .3, zb); wall(gx + gw / 2 + .3, zb, xb, zb);
  for (const s of [-1, 1]) { box(.6, h + .5, .6, whiteM, gx + s * (gw / 2 + .3), y0 + (h + .5) / 2, zb); box(.72, .14, .72, mat('#b8b2a4'), gx + s * (gw / 2 + .3), y0 + h + .57, zb); }
  // the gate: two iron leaves, bars and rails, each on its hinge
  const leaves = [-1, 1].map(s => { const L = new THREE.Group(); L.position.set(gx + s * gw / 2, y0, zb); scene.add(L); const lw = gw / 2 - .02;
    for (const yy of [.15, .75, 1.35]) box(lw, .05, .05, ironM, -s * lw / 2, yy, 0, L, true);
    for (let k = 0; k <= 6; k++) box(.03, 1.3, .03, ironM, -s * (k / 6) * lw, .78, 0, L, true);
    for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.035, .12, 6), ironM); sp.position.set(-s * (k + .5) / 6 * lw, 1.48, 0); L.add(sp); }
    return L; });
  const flag = new THREE.Group(); flag.position.set(gx + 7.5, groundH(gx + 7.5, zb + 4), zb + 4); scene.add(flag);
  box(.6, .4, .6, whiteM, 0, .2, 0, flag); spar(v(0, .3, 0), v(0, 9.5, 0), .08, .05, flag, mat('#ece6d8', { roughness: .6 })); spar(v(-.8, 7.4, 0), v(.8, 7.4, 0), .04, .03, flag, mat('#ece6d8'));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 8), mat('#e8c45a', { metalness: .5, roughness: .4 })); ball.position.y = 9.55; flag.add(ball);
  const halyard = new THREE.Mesh(new THREE.BufferGeometry(), ropeM); halyard.frustumCulled = false; flag.add(halyard);
  const halyardSet = t => { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(v(.1 + Math.sin(t * 6 + u * 7) * .25 * u * (1 - u) * 2 + u * .3 * Math.sin(t * 2.3), 9.4 - u * 8.6, Math.cos(t * 5 + u * 5) * .2 * u * (1 - u) * 2)); } halyard.geometry.dispose(); halyard.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .012, 4, false); };
  return { leaves, flag, halyardSet, gx, zb, y0, xa, xb, za };
})();
export const PATH = ribbon([[COMPOUND.gx, COMPOUND.zb + .6], [COMPOUND.gx + 2, COMPOUND.zb + 5], [16, 13], [30, 8], [42, -2], [50, -11], [STAIR.x0 + .6, STAIR.z]], 1.7, gravelM, .05);

// ---------- the east landing: steps cut in the rock rib down the cliff, an iron handrail, the concrete landing at the foot ----------
export const LANDING = (() => {
  const geos = [], rise = .3, n = Math.round((STAIR.y0 - STAIR.y1) / rise), run = (STAIR.x1 - STAIR.x0) / n;
  for (let i = 0; i < n; i++) { const xx = STAIR.x0 + (i + .5) * run, yTop = STAIR.y0 - i * rise; const b = new THREE.BoxGeometry(run + .04, .5, STAIR.w); b.translate(xx, yTop - .25, STAIR.z); geos.push(b); }
  const steps = new THREE.Mesh(mergeGeometries(geos), stoneStepM); steps.castShadow = steps.receiveShadow = true; scene.add(steps);
  const rz = STAIR.z + STAIR.w / 2 + .05, pts = [];
  for (let xx = STAIR.x0; xx <= STAIR.x1 + .01; xx += 2) { const yy = stairY(xx); spar(v(xx, yy - .1, rz), v(xx, yy + 1.0, rz), .025, .025, scene, ironM); pts.push(v(xx, yy + 1.0, rz)); }
  const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, .03, 6, false), ironM); rail.castShadow = true; scene.add(rail);
  const pad = box(6, 9, 5.5, mat('#8a867e', { roughness: .95 }), STAIR.x1 + 3, STAIR.y1 - 4.5, STAIR.z, scene); pad.castShadow = pad.receiveShadow = true;
  for (const dz of [-2.2, 2.2]) { const bol = new THREE.Mesh(new THREE.CylinderGeometry(.14, .18, .5, 10), ironM); bol.position.set(STAIR.x1 + 5.4, STAIR.y1 + .25, STAIR.z + dz); scene.add(bol); }
  // the walker's feet on step k (0 = top): tread centre
  return { steps, n, run, rise, pt: k => v(STAIR.x0 + (Math.floor(k) + .5) * run + (k % 1) * run, STAIR.y0 - Math.floor(k) * rise, STAIR.z) };
})();
// ---------- the west landing: a shelf high on the west cliff with a crane, its railings bent and torn; the crevice above, empty ----------
export const WESTL = (() => {
  const g = new THREE.Group(); scene.add(g);
  // the platform: a concrete slab built out from the cut in the cliff, on a rough buttress
  const sx0 = WEST.x - 5.0, sx1 = WEST.x + 3.0, sz0 = WEST.z - 3.6, sz1 = WEST.z + 3.6, sy = WEST.y;
  const slab = box(sx1 - sx0, .5, sz1 - sz0, mat('#8a867e', { roughness: .95 }), (sx0 + sx1) / 2, sy - .25, WEST.z, g); slab.castShadow = slab.receiveShadow = true;
  const pier = box(sx1 - sx0 - .6, sy - SEA.y + 6, sz1 - sz0 - 1, stoneStepM, (sx0 + sx1) / 2 + .3, (sy + SEA.y - 6) / 2 - .5, WEST.z, g); pier.material = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 23, '#3a3836', ['#2a2826', '#4a4642', '#1e1c1a'], .35, 900, 18), [2, 4]), roughness: .95 });
  const cr = v(sx0 + 2.4, sy, WEST.z - 2.2);
  spar(cr, cr.clone().add(v(0, 4.2, 0)), .16, .12, g, ironM); spar(cr.clone().add(v(0, 1.0, 0)), cr.clone().add(v(-4.0, 3.8, .8)), .09, .06, g, ironM); rope(cr.clone().add(v(0, 4.1, 0)), cr.clone().add(v(-4.0, 3.8, .8)), .025, g, ironM);
  rope(cr.clone().add(v(-4.0, 3.8, .8)), cr.clone().add(v(-4.0, 1.4, .8)), .015, g, ironM);
  // railings along the slab's three open edges; on the sea edge the posts are bent outward and down, the rails buckled and snapped
  const edge = [];
  for (let k = 0; k <= 4; k++) edge.push([sx1 - .3 - k * (sx1 - sx0 - .6) / 4, sz0 + .2, 0]);
  for (let k = 1; k <= 6; k++) edge.push([sx0 + .2, sz0 + .2 + k * (sz1 - sz0 - .4) / 6, 1]);
  for (let k = 1; k <= 4; k++) edge.push([sx0 + .3 + k * (sx1 - sx0 - .6) / 4, sz1 - .2, 0]);
  const posts = [], tops = [], mids = [];
  edge.forEach(([px, pz, sea], i) => { const bend = sea ? .7 + .6 * hsh(i, 3) : (i === 4 || i === 11 ? .4 : 0), out = v(-1, 0, (hsh(i, 9) - .5) * .8).normalize();
    const p0 = v(px, sy, pz), pts = []; for (let k = 0; k <= 6; k++) { const u = k / 6; pts.push(p0.clone().add(out.clone().multiplyScalar(bend * u * u * 1.4)).add(v(0, 1.1 * u - bend * u * u * .6, 0))); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, .045, 6, false), ironM); m.castShadow = true; g.add(m); posts.push(pts); tops.push(pts[6]); mids.push(pts[3]); });
  for (const rp of [tops, mids]) for (const [a, b] of [[0, 5], [6, 8], [9, 14]]) { const pp = rp.slice(a, b + 1).map((p, k) => p.clone().add(v(0, a === 6 ? 0 : Math.sin(k * 2.1 + a) * .1, 0))); if (pp.length < 2) continue; const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pp), 40, .035, 6, false), ironM); m.castShadow = true; g.add(m); }
  // a torn-off rail end hanging down the slab's face
  { const a = tops[9], pts = [a.clone(), a.clone().add(v(-.3, -.6, .1)), a.clone().add(v(-.4, -1.6, .3)), a.clone().add(v(-.35, -2.4, .2))]; const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, .035, 6, false), ironM); g.add(m); }
  // the crevice on the cliff face 110 ft (34 m) above the sea: a dark slot in the rock where the box was wedged
  const cz = WEST.z + 7, cy = SEA.y + 34; let cx = WEST.x + 9; for (let xx = WEST.x - 8; xx < WEST.x + 14; xx += .05) if (groundH(xx, cz) > cy) { cx = xx; break; }
  const slotC = (() => { const c = P.cv(256, 256), q = c.getContext('2d'); const sh = P.cutPoly([[40, 60], [210, 50], [230, 200], [30, 210]], 5, 3, 6); q.fillStyle = '#0c0b0a'; P.path(q, sh); q.fill(); q.strokeStyle = 'rgba(160,150,140,.5)'; q.lineWidth = 6; q.stroke(); return c; })();
  const crev = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.6), new THREE.MeshStandardMaterial({ map: tex(slotC), transparent: true, alphaTest: .1, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
  crev.position.set(cx - .3, cy, cz); crev.lookAt(cx - 10, cy, cz); g.add(crev);
  return { g, crev, crane: cr, posts, cliffX: cx, cy, cz, slab: { x0: sx0, x1: sx1, z0: sz0, z1: sz1, y: sy } };
})();

// ---------- the ships: steamers built on the same hull sections (bow +z): the Archtor passing at night, the tender Hesperus ----------
function hullPaintC(o) {   // v 0 = rail cap .. .5 = waterline .. 1 = keel; u = along the hull (plates)
  const w = 1024, h = 512, c = P.cv(w, h), x = c.getContext('2d'), R = mulberry(o.seed || 3);
  const band = (v0, v1, col) => { x.fillStyle = col; x.fillRect(0, v0 * h, w, (v1 - v0) * h + 1); };
  band(0, .045, o.rail || '#2a2a2a'); band(.045, .5, o.hull || '#1c1a1a'); band(.5, 1, o.bottom || '#8a3324'); band(.47, .5, o.boot || '#e8e2d2');
  if (o.stripe) band(.07, .085, o.stripe);
  x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2; for (let r = 0; r < 12; r++) { const y = .05 * h + r * h * .075; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); for (let k = 0; k < 10; k++) { const bx = (k * 103 + r * 51) % w; x.beginPath(); x.moveTo(bx, y); x.lineTo(bx, y + h * .075); x.stroke(); } }
  x.fillStyle = 'rgba(200,200,190,.35)'; for (let r = 0; r < 12; r++) for (let k = 0; k < 40; k++) { x.beginPath(); x.arc((k * 26 + r * 13) % w, .05 * h + r * h * .075 + 3, 1.4, 0, TAU); x.fill(); }   // rivets
  for (let i = 0; i < 70; i++) { const sx = R() * w, l = 20 + R() * 120, g = x.createLinearGradient(0, .05 * h, 0, .05 * h + l); g.addColorStop(0, 'rgba(150,80,40,.35)'); g.addColorStop(1, 'rgba(150,80,40,0)'); x.fillStyle = g; x.fillRect(sx, .05 * h, 2 + R() * 3, l); }   // rust weeping
  if (o.ports) for (let k = 0; k < 18; k++) { const px = 60 + k * 52; x.fillStyle = '#c9a35a'; x.beginPath(); x.arc(px, h * .16, 9, 0, TAU); x.fill(); x.fillStyle = '#20262a'; x.beginPath(); x.arc(px, h * .16, 6, 0, TAU); x.fill(); }
  grainLite(x, w, h, o.seed || 3); return c;
}
function portsC() { const w = 1024, h = 512, c = P.cv(w, h), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let k = 0; k < 18; k++) { if (k % 3 === 1) continue; x.fillStyle = '#ffc070'; x.beginPath(); x.arc(60 + k * 52, h * .16, 6, 0, TAU); x.fill(); } return c; }
function hullParts(L, B, D, o = {}) {
  const NS = 56, NG = 26, keel = -(o.draft ?? 2.6), bul = o.bulwark ?? .95;
  const half = s => { const bow = s > .5 ? Math.pow(Math.max(0, Math.cos((s - .5) / .5 * Math.PI / 2)), .75) : 1; const stern = s < .14 ? .74 + .26 * Math.sin(s / .14 * Math.PI / 2) : 1; return Math.max(.04, B / 2 * bow * stern); };
  const deckY = s => D + .5 * Math.pow(Math.abs(2 * s - 1), 2.2) * (s > .5 ? 1.3 : .8);
  const shapeX = (s, q) => { const e = lerp(2.6, 1.25, Math.min(1, Math.max(0, (s - .55) / .45))); return 1 - Math.pow(1 - q, e); };
  const top = s => deckY(s) + bul;
  const P3 = (s, q, side) => { const tp = top(s), y = keel + (tp - keel) * q; return v(side * half(s) * shapeX(s, q), y, (s - .5) * L); };
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= NS; i++) { const s = i / NS, tp = top(s);
    for (let j = 0; j <= NG; j++) { const g = j / NG, side = g < .5 ? -1 : 1, q = Math.abs(g - .5) * 2, p = P3(s, q, side); pos.push(p.x, p.y, p.z);
      const vv = p.y > 0 ? .5 * (tp - p.y) / tp : .5 + .5 * (-p.y) / (-keel); uv.push(s * L / 12, 1 - vv); } }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NG; j++) { const a = i * (NG + 1) + j, b = a + NG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const outer = new THREE.BufferGeometry(); outer.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); outer.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); outer.setIndex(idx); outer.computeVertexNormals();
  const tpos = [P3(0, .5, 0).setY((keel + top(0)) / 2).setX(0)], tuv = [[.5, .5]], tidx = [];
  for (let j = 0; j <= NG; j++) { const g = j / NG, side = g < .5 ? -1 : 1, q = Math.abs(g - .5) * 2, p = P3(0, q, side); tpos.push(p); tuv.push([.5 - p.x / B, (p.y - keel) / (top(0) - keel)]); if (j) tidx.push(0, j + 1, j); }
  const transom = new THREE.BufferGeometry(); transom.setFromPoints(tpos); transom.setAttribute('uv', new THREE.Float32BufferAttribute(tuv.flat(), 2)); transom.setIndex(tidx); transom.computeVertexNormals();
  const ip = [], iu = [], rp = [], ru = [], dp = [], du = [];
  for (let i = 0; i <= NS; i++) { const s = i / NS, dy = deckY(s), tp = top(s), qd = (dy - keel) / (tp - keel), hw = half(s);
    const xd = hw * shapeX(s, qd) - .1, xt = hw - .1, z = (s - .5) * L;
    for (const side of [-1, 1]) { ip.push(side * xd, dy, z, side * xt, tp, z); iu.push(s * L / 6, 0, s * L / 6, 1); rp.push(side * xt, tp, z, side * (hw + .03), tp + .02, z); ru.push(s * L / 6, 0, s * L / 6, 1); }
    dp.push(-xd, dy, z, xd, dy, z); du.push(0, s * L / 5, 1.6, s * L / 5); }
  const strips = (p, u, stride) => { const g = new THREE.BufferGeometry(), id = []; for (let i = 0; i < NS; i++) for (let k = 0; k < stride; k++) { const a = (i * stride + k) * 2, b = ((i + 1) * stride + k) * 2; id.push(a, b, a + 1, b, b + 1, a + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals(); return g; };
  return { outer, transom, inner: strips(ip, iu, 2), rail: strips(rp, ru, 2), deck: strips(dp, du, 1), half, deckY, top, L, B, keel };
}
function nameC(name, w = 1024, h = 200, col = '#efe6d0') { const c = P.cv(w, h), x = c.getContext('2d'); x.font = `${h * .55}px "Lilita One"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(name, w / 2, h * .5); return c; }
const smokeT = (() => { const c = P.cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.6, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const houseC = (w, h, win, seed, col) => { const S = 100, c = P.cv(w * S, h * S), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, w * S, h * S); for (let i = 0; i < w * S; i += 22) { x.fillStyle = 'rgba(0,0,0,.07)'; x.fillRect(i, 0, 2, h * S); } x.fillStyle = '#5a4a3a'; x.fillRect(0, h * S - 12, w * S, 12);
  for (let k = 0; k < win; k++) { const cx = (k + .5) * w * S / win; x.fillStyle = '#c9a35a'; x.fillRect(cx - 24, h * S * .28 - 4, 48, h * S * .36 + 8); x.fillStyle = '#26303a'; x.fillRect(cx - 19, h * S * .28, 38, h * S * .36); } grainLite(x, w * S, h * S, seed); return c; };
export function makeSteamer(o = {}) {
  const G = new THREE.Group(), body = new THREE.Group(); G.add(body);
  const L = o.L || 38, B = o.B || 6.6, D = o.D || 2.0, H = hullParts(L, B, D, { draft: 2.8, bulwark: 1.0 });
  const hullM = new THREE.MeshStandardMaterial({ map: tex(hullPaintC(o)), roughness: .7, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: o.ports ? tex(portsC()) : null, emissiveIntensity: 0 });
  const outer = new THREE.Mesh(H.outer, hullM); outer.castShadow = outer.receiveShadow = true; body.add(outer);
  body.add(new THREE.Mesh(H.transom, mat(o.hull || '#1c1a1a', { side: THREE.DoubleSide })));
  body.add(new THREE.Mesh(H.inner, mat('#4a4a46', { side: THREE.DoubleSide })), new THREE.Mesh(H.rail, mat(o.rail || '#2a2a2a', { side: THREE.DoubleSide })));
  const deckM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#9a805a', (o.seed || 3) + 9, 22)), roughness: .85, side: THREE.DoubleSide }); deckM.map.wrapS = deckM.map.wrapT = THREE.RepeatWrapping;
  const deck = new THREE.Mesh(H.deck, deckM); deck.receiveShadow = true; body.add(deck);
  const dyz = z => H.deckY(z / L + .5);
  for (const side of [-1, 1]) { const s = .86, z = (s - .5) * L, nb = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .62), new THREE.MeshStandardMaterial({ map: tex(nameC(o.name || 'HESPERUS')), transparent: true, roughness: .6, depthWrite: false })); nb.position.set(side * (H.half(s) + .07), H.deckY(s) + .4, z); nb.rotation.y = side * Math.PI / 2 + side * -.22; body.add(nb); }
  // the deckhouse amidships, the bridge on top of it, the funnel behind the bridge
  const hc = o.house || '#e8e0cc', y1 = dyz(-1);
  const dhSide = new THREE.MeshStandardMaterial({ map: tex(houseC(10, 2.2, 5, 61, hc)), roughness: .8 }), dhEnd = new THREE.MeshStandardMaterial({ map: tex(houseC(4, 2.2, 2, 62, hc)), roughness: .8 });
  const dh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 10), [dhSide, dhSide, mat('#6a6458'), mat('#6a6458'), dhEnd, dhEnd]); dh.position.set(0, y1 + 1.1, -1); dh.castShadow = dh.receiveShadow = true; body.add(dh);
  const brSide = new THREE.MeshStandardMaterial({ map: tex(houseC(3, 1.6, 3, 63, hc)), roughness: .8 }), brEnd = new THREE.MeshStandardMaterial({ map: tex(houseC(5.6, 1.6, 4, 64, hc)), roughness: .8 });
  const br = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.6, 3), [brSide, brSide, mat('#5a544a'), mat('#5a544a'), brEnd, brEnd]); br.position.set(0, y1 + 3.0, 2.2); br.castShadow = true; body.add(br);
  box(6.2, .1, 3.4, mat('#4a4438'), 0, y1 + 3.85, 2.2, body);
  const fz = -2.6, fy = y1 + 2.2, fr = .85;
  const fun = new THREE.Mesh(new THREE.CylinderGeometry(fr, fr, 5.2, 24), mat(o.funnel || '#c89a4a', { roughness: .55 })); fun.position.set(0, fy + 2.6, fz); fun.rotation.x = -.1; fun.castShadow = true; body.add(fun);
  const ftop = new THREE.Mesh(new THREE.CylinderGeometry(fr + .02, fr + .02, 1.1, 24), mat('#141414', { roughness: .5 })); ftop.position.set(0, 2.05, 0); fun.add(ftop);
  if (o.band) { const bnd = new THREE.Mesh(new THREE.CylinderGeometry(fr + .015, fr + .015, .5, 24), mat(o.band)); bnd.position.y = .9; fun.add(bnd); }
  const whistleP = v(0, fy + 4.6, fz + fr + .05), funTop = v(0, fy + 5.4, fz - .5);
  // masts and stays; lifeboats on davits; navigation lights
  const fm = 11, mz = -12.5, mh = 13; spar(v(0, dyz(fm), fm), v(0, dyz(fm) + 14, fm), .2, .1, body, mastM); spar(v(0, dyz(mz), mz), v(0, dyz(mz) + mh, mz), .18, .09, body, mastM);
  rope(v(0, dyz(fm) + 13.5, fm), v(0, H.top(.995), L / 2 - .2), .025, body); rope(v(0, dyz(fm) + 13, fm), v(0, dyz(mz) + mh - .3, mz), .02, body); rope(v(0, dyz(mz) + mh - .3, mz), v(0, H.top(.01), -L / 2 + .3), .025, body);
  for (const side of [-1, 1]) { rope(v(0, dyz(fm) + 10, fm), v(side * (H.half(.79) + .05), H.top(.79), fm - 1), .02, body); rope(v(0, dyz(mz) + 9, mz), v(side * (H.half(.17) + .05), H.top(.17), mz - 1), .02, body); }
  for (const side of [-1, 1]) { const b = makeBoat({ seed: (o.seed || 3) + side + 7 }); b.G.scale.setScalar(.85); b.G.position.set(side * 2.9, y1 + 2.35, -7.5); body.add(b.G);
    for (const dz of [-1.6, 1.6]) { const a = v(side * 2.3, y1 + 1, -7.5 + dz); spar(a, a.clone().add(v(side * .2, 2.4, 0)), .05, .05, body, ironM); spar(a.clone().add(v(side * .2, 2.4, 0)), a.clone().add(v(side * .8, 2.6, 0)), .045, .045, body, ironM); } }
  const navM = c => new THREE.MeshBasicMaterial({ color: c, fog: false });
  const navs = [['#ffffff', v(0, dyz(fm) + 9, fm + .25)], ['#ff3a2a', v(2.85, y1 + 3.3, 2.4)], ['#3aff7a', v(-2.85, y1 + 3.3, 2.4)]].map(([c, p]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), navM(c)); m.position.copy(p); body.add(m);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.scale.setScalar(2.2); sp.position.copy(p); body.add(sp); return [m, sp]; });
  const smoke = [...Array(14)].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, color: '#3a3836', transparent: true, depthWrite: false, opacity: 0 })); scene.add(sp); return sp; });
  const steam = [...Array(10)].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, color: '#f4f4f0', transparent: true, depthWrite: false, opacity: 0 })); scene.add(sp); return sp; });
  const ship = { G, body, H, L, B, hullM, navs, smoke, steam, whistleP, funTop, deckY: dyz,
    float(t, o2 = {}) {
      const p = G.position; p.y = SEA.y; const yaw = G.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
      const hm = (seaH(p.x, p.z, t) * .6 + seaH(p.x + s * 10, p.z + c * 10, t) * .2 + seaH(p.x - s * 10, p.z - c * 10, t) * .2);
      const [gx, gz] = seaSlope(p.x, p.z, t), fwd = gx * s + gz * c, side = gx * c - gz * s;
      body.position.y = hm * .75 - .1; body.rotation.x = -fwd * .4 * (o2.pitch ?? 1); body.rotation.z = side * .6 * (o2.roll ?? 1) + Math.sin(t * .7) * .02;
    },
    lights(k) { hullM.emissiveIntensity = 1.4 * k; navs.forEach(([m, sp]) => { m.visible = k > .01; sp.visible = k > .01; sp.material.opacity = k; }); },
    // funnel smoke streaming aft with the wind; whistle steam: wh = seconds since the whistle blew (-1 = none)
    fx(t, smokeK = 1, wh = -1) { G.updateMatrixWorld(true);
      smoke.forEach((sp, i) => { const ph = (t * .35 + i / smoke.length) % 1, b = body.localToWorld(funTop.clone()); sp.visible = smokeK > 0; sp.position.copy(b).add(v(Math.sin(i * 3.1) * ph * 2, ph * 6, -ph * 16).applyAxisAngle(v(0, 1, 0), G.rotation.y)); sp.scale.setScalar(1.6 + ph * 7); sp.material.opacity = smokeK * .5 * Math.sin(Math.PI * ph) ** .7; });
      steam.forEach((sp, i) => { const q = wh < 0 ? -1 : wh - i * .04; sp.visible = q > 0 && q < 1.4; if (!sp.visible) return; const b = body.localToWorld(whistleP.clone()); sp.position.copy(b).add(v((i % 3 - 1) * .3, q * 3.2 + i * .12, -q * 1.5 + .4).applyAxisAngle(v(0, 1, 0), G.rotation.y)); sp.scale.setScalar(.8 + q * 3); sp.material.opacity = .9 * Math.min(1, q * 6) * Math.max(0, 1 - q / 1.4); }); },
    hide() { G.visible = false; smoke.forEach(s => s.visible = false); steam.forEach(s => s.visible = false); },
  };
  return ship;
}
export function makeBoat(o = {}) {
  const G = new THREE.Group(), body = new THREE.Group(); G.add(body);
  const H = hullParts(4.6, 1.7, .25, { draft: .5, bulwark: .25 });
  const m = new THREE.MeshStandardMaterial({ map: tex(hullPaintC({ hull: '#e8e0cc', rail: '#6a4a2e', bottom: '#5a6a5a', boot: '#3a5a7a', seed: o.seed || 9 })), roughness: .8, side: THREE.DoubleSide });
  const out = new THREE.Mesh(H.outer, m); out.castShadow = true; body.add(out); body.add(new THREE.Mesh(H.transom, m));
  body.add(new THREE.Mesh(H.deck, new THREE.MeshStandardMaterial({ map: tex(plankTex('#9a7a52', 21, 8)), roughness: .9, side: THREE.DoubleSide })));
  body.add(new THREE.Mesh(H.rail, mat('#6a4a2e', { side: THREE.DoubleSide })));
  for (const z of [-1.1, 0, 1.0]) box(1.4, .06, .28, mat('#8a6a46'), 0, .38, z, body);
  return { G, body, H, float(t, x, z, k = 1) { G.position.set(x, SEA.y, z); const [gx, gz] = seaSlope(x, z, t); body.position.y = seaH(x, z, t) * k - .1; body.rotation.x = -gz * .6 * k; body.rotation.z = gx * .8 * k; } };
}
export const ARCHTOR = makeSteamer({ name: 'ARCHTOR', hull: '#1a1a1c', bottom: '#7a2a1e', house: '#e6dcc4', funnel: '#1a1a1a', band: '#b3261e', ports: true, seed: 5, L: 44 }); scene.add(ARCHTOR.G);
export const HESP = makeSteamer({ name: 'HESPERUS', hull: '#16181a', bottom: '#6a2a1e', house: '#efe8d8', funnel: '#d4a85a', stripe: '#d9b04a', seed: 11 }); scene.add(HESP.G);
export const BOAT = makeBoat({ seed: 19 }); scene.add(BOAT.G);
// the flare: a red rocket climbing on a smoke trail, bursting into a slow red star (q: 0..1+ over its life)
export const FLARE = (() => { const g = new THREE.Group(); scene.add(g);
  const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ff3a1e', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.add(star);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffd0b0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.add(core);
  const trail = [...Array(22)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, color: '#d8d0cc', transparent: true, depthWrite: false })); g.add(s); return s; });
  const light = new THREE.PointLight('#ff4020', 0, 160, 1.2); g.add(light);
  return { g, star, core, trail, light, set(q, from, to) { g.visible = q > 0; if (q <= 0) { light.intensity = 0; return; }
    const climb = Math.min(1, q / .45), p = from.clone().lerp(to, 1 - (1 - climb) ** 2); p.y -= Math.max(0, q - .45) * 2.2;
    const burst = q > .45, fadeK = Math.max(0, Math.min(1, 1.6 - q * .6));
    star.position.copy(p); core.position.copy(p); star.scale.setScalar(burst ? 9 : 2.4); core.scale.setScalar(burst ? 2.6 : 1.1); star.material.opacity = core.material.opacity = fadeK;
    light.position.copy(p); light.intensity = (burst ? 260 : 80) * fadeK * (g.userData.lk ?? 1);
    trail.forEach((s, i) => { const u = i / trail.length * climb, tp = from.clone().lerp(to, 1 - (1 - u) ** 2); s.position.copy(tp).add(v(Math.sin(i) * .3 * (climb - u), 0, 0)); s.scale.setScalar(.6 + (climb - u) * 4); s.material.opacity = .45 * (1 - (climb - u) * .8) * fadeK; }); } };
})();

// ---------- interiors (far off the island, each in its own group) ----------
const plasterC = (() => { const c = whiteC(17, 512, 512, 0), x = c.getContext('2d'); x.fillStyle = '#3e4a3c'; x.fillRect(0, 330, 512, 182); x.fillStyle = '#2a3228'; x.fillRect(0, 322, 512, 10); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 490, 512, 22); grainLite(x, 512, 512, 18); return c; })();
function room(pos, w, h, d, o = {}) {
  const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
  const wallM = new THREE.MeshStandardMaterial({ map: tex(plasterC, [w / 3, 1]), roughness: .9, side: THREE.DoubleSide });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex(plankTex(o.floor || '#6a5440', 33, 16), [2, 2]), roughness: .85 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallM); back.position.set(0, h / 2, -d / 2); back.receiveShadow = true; g.add(back);
  for (const s of [-1, 1]) {
    if (o.door && s < 0) { const [z0, z1, dh] = o.door, seg = (za, zb, y0, y1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(zb - za, y1 - y0), wallM); m.rotation.y = Math.PI / 2; m.position.set(-w / 2, (y0 + y1) / 2, (za + zb) / 2); m.receiveShadow = true; g.add(m); };
      seg(-d / 2, z0, 0, h); seg(z1, d / 2, 0, h); seg(z0, z1, dh, h); continue; }
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wallM); sw.rotation.y = -s * Math.PI / 2; sw.position.set(s * w / 2, h / 2, 0); sw.receiveShadow = true; g.add(sw); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat('#d8d2c4', { side: THREE.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.y = h; g.add(ceil);
  box(w, .16, .04, mat('#2a2018'), 0, .08, -d / 2 + .02, g, false);
  return { g, w, h, d };
}
// a window in a room wall: storm light through four panes, sash bars, a sill, curtains
function roomWindow(parent, p, ry, w = .9, h = 1.1) {
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: '#a8b4bc', emissive: '#a8b8c4', emissiveIntensity: .8, roughness: .3 })); gl.position.copy(p); gl.rotation.y = ry; parent.add(gl);
  const f = new THREE.Group(); f.position.copy(p); f.rotation.y = ry; parent.add(f);
  box(w + .12, .08, .08, frameM, 0, -h / 2, .03, f, false); box(w + .12, .08, .08, frameM, 0, h / 2, .03, f, false); box(.06, h, .06, frameM, 0, 0, .03, f, false); box(w, .06, .06, frameM, 0, 0, .03, f, false);
  for (const s of [-1, 1]) box(.08, h + .1, .08, frameM, s * (w / 2 + .03), 0, .03, f, false); box(w + .3, .06, .22, mat('#d8d2c4'), 0, -h / 2 - .06, .1, f);
  for (const s of [-1, 1]) box(.26, h + .3, .04, mat('#7a3a2e', { roughness: 1 }), s * (w / 2 + .2), .05, .12, f);
  return gl;
}
// the kitchen and living room: the range (cold), the stopped clock, the table, the coat pegs by the door
export const KITCHEN = room(v(0, 0, 400), 5.4, 2.8, 4.6, { door: [-.2, .85, 2.05] });
{ const K = KITCHEN, S = K.g, bz = -K.d / 2;
  // chimney breast and the black range
  box(1.9, K.h, .5, new THREE.MeshStandardMaterial({ map: tex(plasterC, [1, 1]), roughness: .9 }), 1.0, K.h / 2, bz + .25, S);
  const rng = new THREE.Group(); rng.position.set(1.0, 0, bz + .5); S.add(rng);
  const blk = mat('#1a1a1c', { roughness: .45, metalness: .5 });
  box(1.5, .82, .55, blk, 0, .41, .12, rng); box(1.6, .06, .62, mat('#2a2a2c', { roughness: .3, metalness: .6 }), 0, .85, .12, rng);
  for (const dx of [-.42, .42]) { box(.4, .36, .03, mat('#24242a', { roughness: .4, metalness: .6 }), dx, .42, .41, rng); const kn = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), brassM); kn.position.set(dx + .15, .42, .44); rng.add(kn); }
  // the fire box: grey ash and dead coals; its embers glow only in the flashback (emissive k)
  const ashC = (() => { const c = P.cv(256, 128), x = c.getContext('2d'), R = mulberry(4); x.fillStyle = '#141414'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 90; i++) { { const gv = 105 + R() * 70 | 0; x.fillStyle = R() < .65 ? `rgb(${gv},${gv - 3},${gv - 7})` : '#2a2826'; } x.beginPath(); x.ellipse(R() * 256, 70 + R() * 58, 6 + R() * 16, 4 + R() * 9, R() * 3, 0, TAU); x.fill(); } for (let k = 0; k < 7; k++) { x.fillStyle = '#0a0a0a'; x.fillRect(10 + k * 36, 0, 10, 128); } return c; })();
  const emberC = (() => { const c = P.cv(256, 128), x = c.getContext('2d'), R = mulberry(4); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 90; i++) { x.fillStyle = R() < .6 ? `rgb(${200 + R() * 55 | 0},${70 + R() * 80 | 0},20)` : '#000'; x.beginPath(); x.ellipse(R() * 256, 70 + R() * 58, 6 + R() * 16, 4 + R() * 9, R() * 3, 0, TAU); x.fill(); } for (let k = 0; k < 7; k++) { x.fillStyle = '#000'; x.fillRect(10 + k * 36, 0, 10, 128); } return c; })();
  const fireM = new THREE.MeshStandardMaterial({ map: tex(ashC), emissive: '#ffffff', emissiveMap: tex(emberC), emissiveIntensity: 0, roughness: 1 });
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(.5, .25), fireM); fire.position.set(0, .62, .415); rng.add(fire);
  spar(v(0, .88, -.05), v(0, K.h, -.05), .09, .09, rng, blk);
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(.16, 16, 10), mat('#3a3a3c', { metalness: .6, roughness: .35 })); kettle.scale.y = .8; kettle.position.set(-.35, 1.0, .12); kettle.castShadow = true; rng.add(kettle);
  spar(v(-.35, 1.1, .2), v(-.35, 1.06, .38), .03, .02, rng, mat('#3a3a3c', { metalness: .6 }));
  box(2.1, .06, .3, mat('#4a3222'), 1.0, 1.55, bz + .62, S);
  for (const [dx, c2] of [[.3, '#8a2a22'], [.55, '#2a4a6a'], [1.5, '#c9a35a']]) { const tn = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .2, 12), mat(c2, { metalness: .4, roughness: .5 })); tn.position.set(dx, 1.68, bz + .62); S.add(tn); }
  const fireLight = new THREE.PointLight('#ff8a3a', 0, 5, 1.6); fireLight.position.set(1.0, .7, bz + 1.2); S.add(fireLight);
  // the wall clock: a wooden case, a cream dial, still hands; a pendulum behind glass
  const clock = new THREE.Group(); clock.position.set(-1.2, 1.75, bz + .06); S.add(clock);
  box(.52, .9, .12, mat('#5a3a24', { roughness: .5 }), 0, -.1, 0, clock);
  const dialC = (() => { const c = P.cv(256, 256), x = c.getContext('2d'); x.fillStyle = '#efe6cc'; x.beginPath(); x.arc(128, 128, 124, 0, TAU); x.fill(); x.lineWidth = 6; x.strokeStyle = '#2a2018'; x.stroke();
    x.font = '30px "IM Fell English"'; x.fillStyle = '#1e1812'; x.textAlign = 'center'; x.textBaseline = 'middle'; const N = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; N.forEach((n, i) => { const a = i / 12 * TAU; x.fillText(n, 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); });
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r0 = i % 5 ? 116 : 110; x.beginPath(); x.moveTo(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0); x.lineTo(128 + Math.sin(a) * 120, 128 - Math.cos(a) * 120); x.lineWidth = i % 5 ? 1.5 : 3; x.stroke(); } return c; })();
  const dial = new THREE.Mesh(new THREE.CircleGeometry(.22, 40), new THREE.MeshStandardMaterial({ map: tex(dialC), roughness: .6 })); dial.position.set(0, .12, .065); clock.add(dial);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(.225, .02, 8, 40), brassM); bezel.position.set(0, .12, .07); clock.add(bezel);
  const hand = (l, w2) => { const h2 = new THREE.Group(); h2.position.set(0, .12, .075); clock.add(h2); box(w2, l, .006, mat('#121212'), 0, l / 2 - .02, 0, h2, false); return h2; };
  const hH = hand(.12, .018), hM = hand(.18, .012);
  const pw = new THREE.Mesh(new THREE.PlaneGeometry(.3, .32), new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: .2, metalness: .3 })); pw.position.set(0, -.36, .062); clock.add(pw);
  const pend = new THREE.Group(); pend.position.set(0, -.2, .07); clock.add(pend); box(.012, .22, .006, brassM, 0, -.11, 0, pend, false); const bob = new THREE.Mesh(new THREE.CircleGeometry(.045, 20), brassM); bob.position.set(0, -.23, .004); pend.add(bob);
  // the table, three chairs pushed in, an unlit oil lamp
  const tbl = new THREE.Group(); tbl.position.set(-.5, 0, .5); S.add(tbl); box(1.5, .06, .85, mat('#7a5a3a', { roughness: .7 }), 0, .78, 0, tbl); for (const [dx, dz] of [[-.68, -.36], [.68, -.36], [-.68, .36], [.68, .36]]) box(.07, .76, .07, mat('#5a3e26'), dx, .38, dz, tbl);
  const chair = (cx, cz, ry) => { const c = new THREE.Group(); c.position.set(cx, 0, cz); c.rotation.y = ry; S.add(c); box(.44, .05, .42, mat('#6a4a2e'), 0, .46, 0, c); for (const [dx, dz] of [[-.19, -.18], [.19, -.18], [-.19, .18], [.19, .18]]) box(.04, .46, .04, mat('#5a3e26'), dx, .23, dz, c); box(.44, .5, .04, mat('#6a4a2e'), 0, .74, -.2, c); return c; };
  chair(-.9, -.05, 0); chair(-.1, -.05, 0); chair(-.5, 1.12, Math.PI);
  const oil = new THREE.Group(); oil.position.set(-.3, .81, .5); S.add(oil); const ob = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, .14, 14), brassM); ob.position.y = .07; oil.add(ob); const oc = new THREE.Mesh(new THREE.CylinderGeometry(.04, .055, .2, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#e8e4d8', transparent: true, opacity: .5, roughness: .1, emissive: '#ffb060', emissiveIntensity: 0 })); oc.position.y = .25; oil.add(oc);
  const oilLight = new THREE.PointLight('#ffb060', 0, 7, 1.5); oilLight.position.set(-.3, 1.1, .5); S.add(oilLight);
  roomWindow(S, v(K.w / 2 - .01, 1.55, .3), -Math.PI / 2);
  // the outside door (left wall, z -.2..85) on its hinge; the storm beyond it
  const door = new THREE.Group(); door.position.set(-K.w / 2 + .02, 0, -.2); S.add(door); box(.06, 2.02, 1.05, mat('#2c3a4a', { roughness: .6 }), 0, 1.01, .525, door); box(.1, .06, .06, brassM, .05, 1.0, .9, door, false);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: '#3a4a5c', fog: false })); outside.position.set(-K.w / 2 - 1.4, 1.2, .32); outside.rotation.y = Math.PI / 2; S.add(outside);
  // the coat pegs on the left wall, beside the door: a rail, three pegs, a name tag over each
  box(.04, .12, 1.3, mat('#5a3a24'), -K.w / 2 + .03, 1.72, -1.35, S, false);
  const tagC = n => { const c = P.cv(256, 64), x = c.getContext('2d'); x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, 256, 64); x.strokeStyle = '#2a2018'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 60); x.font = '34px "IM Fell English"'; x.fillStyle = '#1e1812'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 128, 34); return c; };
  const pegs = ['DUCAT', 'MARSHALL', 'MACARTHUR'].map((n, i) => { const pz = -1.8 + i * .45; spar(v(-K.w / 2 + .04, 1.7, pz), v(-K.w / 2 + .2, 1.74, pz), .022, .018, S, mat('#4a2e1a')); const tg = new THREE.Mesh(new THREE.PlaneGeometry(.36, .09), new THREE.MeshStandardMaterial({ map: tex(tagC(n)), roughness: .8 })); tg.position.set(-K.w / 2 + .05, 1.88, pz); tg.rotation.y = Math.PI / 2; S.add(tg); return v(-K.w / 2 + .17, 1.73, pz); });
  K.fire = fireM; K.fireLight = fireLight; K.clock = clock; K.hands = [hH, hM]; K.pend = pend; K.door = door; K.outside = outside; K.oil = oc.material; K.oilLight = oilLight; K.pegs = pegs; K.range = rng;
  K.setClock = (hh, mm) => { hM.rotation.z = -mm / 60 * TAU; hH.rotation.z = -((hh % 12) + mm / 60) / 12 * TAU; };
  K.setClock(8, 43);
}
// the oilskin left on its peg: a yellow coat card hanging from its loop, swaying in the draught
const oilskinC = (() => { const W2 = 300, H2 = 560, c = P.cvHi(W2, H2, 2), x = c.getContext('2d'); P.begin(x, W2, H2);
  const coat = P.cutPoly([[150, 14], [176, 30], [212, 44], [246, 110], [262, 330], [250, 520], [190, 548], [110, 548], [50, 520], [38, 330], [54, 110], [88, 44], [124, 30]], 7, 4, 3);
  P.card(x, coat, '#d9a93a', { lw: 6 });
  x.save(); P.path(x, coat); x.clip(); x.strokeStyle = 'rgba(80,50,10,.35)'; x.lineWidth = 4; for (const fx of [92, 130, 178, 214]) { x.beginPath(); x.moveTo(fx, 120); x.quadraticCurveTo(fx - 8, 330, fx + 4, 548); x.stroke(); }
  x.fillStyle = 'rgba(255,250,220,.28)'; x.beginPath(); x.ellipse(110, 220, 18, 150, .05, 0, TAU); x.fill(); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(196, 0, 120, 560); x.restore();
  for (const s of [-1, 1]) { const sl = P.cutPoly([[150 + s * 58, 60], [150 + s * 98, 100], [150 + s * 110, 380], [150 + s * 80, 384], [150 + s * 62, 140]], 9 + s, 3, 2); P.card(x, sl, '#cf9e32', { lw: 5 }); }
  P.card(x, P.cutPoly([[112, 30], [188, 30], [178, 76], [122, 76]], 12, 2, 1.5), '#c08e2a', { lw: 4 });
  x.lineWidth = 4; x.strokeStyle = P.INK; x.beginPath(); x.moveTo(150, 70); x.lineTo(150, 548); x.stroke();
  for (const by of [130, 220, 310, 400]) { x.beginPath(); x.arc(164, by, 7, 0, TAU); x.fillStyle = '#2a2622'; x.fill(); }
  x.beginPath(); x.arc(150, 16, 10, Math.PI, 0); x.lineWidth = 5; x.strokeStyle = P.INK; x.stroke();
  P.grain(x, W2, H2, .6); return { c, info: { W: W2, H: H2, ax: 150, ay: 4 } }; })();
export const OILSKIN = (() => { const m = cardMesh(oilskinC.c, oilskinC.info).mesh; const g = new THREE.Group(); g.add(m); KITCHEN.g.add(g); g.position.copy(KITCHEN.pegs[2]).add(v(.03, .02, 0)); g.rotation.y = Math.PI / 2; g.scale.setScalar(1.2); return g; })();
// the bedroom: three iron bedsteads, blankets thrown back, the pillows still dented
export const BEDROOM = room(v(40, 0, 400), 4.8, 2.6, 4.2);
{ const B = BEDROOM, S = B.g, bz = -B.d / 2;
  const R = mulberry(31);
  [-1.5, 0, 1.5].forEach((bx, i) => {
    const bed = new THREE.Group(); bed.position.set(bx, 0, bz + 1.05); S.add(bed);
    for (const [dx, dz, hh] of [[-.42, -.98, 1.1], [.42, -.98, 1.1], [-.42, .98, .7], [.42, .98, .7]]) spar(v(dx, 0, dz), v(dx, hh, dz), .025, .025, bed, ironM);
    for (const [dz, hh] of [[-.98, 1.05], [-.98, .75], [.98, .66]]) spar(v(-.42, hh, dz), v(.42, hh, dz), .02, .02, bed, ironM);
    for (let k = 1; k < 5; k++) spar(v(-.42 + k * .168, .75, -.98), v(-.42 + k * .168, 1.05, -.98), .012, .012, bed, ironM);
    box(.82, .16, 1.9, mat('#d8d0bc', { roughness: 1 }), 0, .45, 0, bed);
    const pil = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 10), mat('#efebe0', { roughness: 1 })); pil.scale.set(1.2, .28, .55); pil.position.set(0, .59, -.72); pil.castShadow = true; bed.add(pil);
    const dent = new THREE.Mesh(new THREE.CircleGeometry(.12, 16), mat('#c8c2b2', { roughness: 1 })); dent.rotation.x = -Math.PI / 2; dent.position.set(.02, .675, -.72); bed.add(dent);
    // the blanket: a rumpled slab thrown back toward the foot
    const bg = new THREE.BoxGeometry(.9, .07, 1.25, 12, 1, 16), p = bg.attributes.position;
    for (let j = 0; j < p.count; j++) { const X = p.getX(j), Z = p.getZ(j); p.setY(j, p.getY(j) + Math.sin(Z * 9 + i) * .05 + Math.sin(X * 11 + Z * 4 + i * 2) * .03 + Math.max(0, -Z - .2) * .25 * (1 + Math.sin(X * 7) * .4)); }
    bg.computeVertexNormals(); const bl = new THREE.Mesh(bg, mat(['#7a2e26', '#4a5a6a', '#6a5a3a'][i], { roughness: 1 })); bl.position.set(0, .56, .32); bl.rotation.z = (R() - .5) * .08; bl.castShadow = bl.receiveShadow = true; bed.add(bl);
    const sht = new THREE.Mesh(new THREE.BoxGeometry(.86, .03, .35, 8, 1, 4), mat('#f2eee4', { roughness: 1 })); sht.position.set(0, .56, -.3); sht.rotation.x = .12; bed.add(sht);
  });
  roomWindow(S, v(B.w / 2 - .01, 1.5, -.2), -Math.PI / 2, .8, 1.0);
  box(.8, .5, .45, new THREE.MeshStandardMaterial({ map: tex(plankTex('#6a4a2e', 71, 6)), roughness: .9 }), -1.9, .25, bz + 2.6, S);
}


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
const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), skyMat); scene.add(sky);
// the sea reflects the sky: a PMREM of the sky alone, made once per mood and cached
const PMG = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), skyMat));
const envCache = {};
function skyEnv(key) { if (!envCache[key]) envCache[key] = PMG.fromScene(envScene, 0, .1, 100).texture; return envCache[key]; }
const hemi = new THREE.HemisphereLight('#bcd3ff', '#3a3324', 1); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff', 3); key.castShadow = true;
key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 220 });
key.shadow.bias = -.0005; key.shadow.normalBias = .03; key.shadow.radius = 2;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#9ab0d0', 0); fill.position.set(-2, 3, 8); scene.add(fill);
const MOODS = {
  // night storm at sea: near-black sky, a cold rim light, the sea dark slate with white crests
  storm: { top: '#04070d', hor: '#1a2532', glow: '#9ab0d0', clouds: .7, cdark: .8, key: '#a8bcd8', ki: 1.7, kp: [6, 7, 8], hemi: '#4a5a78', hg: '#10141c', hi: 1.0, fog: '#121a24', fogD: .0045, fill: .25, vig: .55, warm: -.06, bloom: .45, sat: .85, con: .16, sh: .4, sea: '#1c2a36', deep: '#03070c' },
  // the night of the hook, the keepers at their door: the same storm, the key swung round onto the house front
  door:  { top: '#04070d', hor: '#1a2532', glow: '#9ab0d0', clouds: .7, cdark: .8, key: '#a8bcd8', ki: 1.5, kp: [2, 6, 9], hemi: '#4a5a78', hg: '#10141c', hi: 1.0, fog: '#121a24', fogD: .006, fill: .3, vig: .55, warm: -.04, bloom: .5, sat: .88, con: .16, sh: .4, sea: '#1c2a36', deep: '#03070c' },
  // a grey storm day (the relief, 26 December): low cloud, flat cold light, a heavy grey-green sea
  grey:  { top: '#4e5a66', hor: '#a4aeb4', glow: '#eef2f4', clouds: .9, cdark: .55, key: '#e8ecf0', ki: 2.0, kp: [5, 8, 7], hemi: '#b8c4cc', hg: '#4a4a46', hi: 1.15, fog: '#98a2a8', fogD: .0032, fill: .3, vig: .4, warm: -.02, bloom: .15, sat: .82, con: .12, sh: .5, sea: '#3a4c50', deep: '#0e1a1c' },
  // the same day seen looking east (key from the other side, so cards facing west are lit)
  grey2: { top: '#4e5a66', hor: '#a4aeb4', glow: '#eef2f4', clouds: .9, cdark: .55, key: '#e8ecf0', ki: 2.0, kp: [-6, 8, 6], hemi: '#b8c4cc', hg: '#4a4a46', hi: 1.15, fog: '#98a2a8', fogD: .0032, fill: .3, vig: .4, warm: -.02, bloom: .15, sat: .82, con: .12, sh: .5, sea: '#3a4c50', deep: '#0e1a1c' },
  // inside the empty station: cold window light from the right, no fire, no lamp
  room:  { top: '#2a3038', hor: '#3a424a', glow: '#e8ecf0', clouds: 0, cdark: 0, key: '#c8d4e0', ki: 1.2, kp: [5, 4, 6], hemi: '#b4c0cc', hg: '#3a342c', hi: .85, fog: '#2a3036', fogD: .02, fill: .25, vig: .5, warm: -.05, bloom: .2, sat: .85, con: .14, sh: .5, sea: '#1a2a40', deep: '#04080e' },
  // the flashback: the same room at night, the oil lamp and the range lit, the storm at the open door
  flash: { top: '#100c08', hor: '#1e1610', glow: '#ffd0a0', clouds: 0, cdark: 0, key: '#ffc890', ki: .5, kp: [3, 5, 6], hemi: '#c8a080', hg: '#2a1a10', hi: .5, fog: '#1a120c', fogD: .02, fill: .1, vig: .6, warm: .1, bloom: .5, sat: .9, con: .16, sh: .4, sea: '#1a2a40', deep: '#04080e' },
  // dusk over the empty island: a last bruised light low in the west
  dusk:  { top: '#1e2638', hor: '#7a6a72', glow: '#f0b890', clouds: .8, cdark: .6, key: '#f0c0a0', ki: 1.6, kp: [-8, 4, 6], hemi: '#6a7088', hg: '#20222a', hi: 1.0, fog: '#4a4a58', fogD: .0035, fill: .25, vig: .5, warm: .04, bloom: .3, sat: .85, con: .14, sh: .45, sea: '#2a3442', deep: '#080c14' },
};
const cA = new THREE.Color(), cB = new THREE.Color();
const mixC = (a, b, u, out) => out.set(cA.set(a).lerp(cB.set(b), u));
scene.fog = new THREE.FogExp2('#fff', .01);
export function mood(a, b = a, u = 0, focus = v(0, 0, 0)) {
  const A = MOODS[a], B = MOODS[b];
  mixC(A.top, B.top, u, skyU.top.value); mixC(A.hor, B.hor, u, skyU.hor.value); mixC(A.glow, B.glow, u, skyU.glow.value); skyU.clouds.value = lerp(A.clouds, B.clouds, u); skyU.cdark.value = lerp(A.cdark, B.cdark, u);
  mixC(A.key, B.key, u, key.color); key.intensity = lerp(A.ki, B.ki, u);
  const kp = v(...A.kp).lerp(v(...B.kp), u); key.position.copy(focus).add(kp.multiplyScalar(4)); key.target.position.copy(focus); key.target.updateMatrixWorld();
  skyU.sunDir.value.copy(kp).normalize();
  mixC(A.hemi, B.hemi, u, hemi.color); mixC(A.hg, B.hg, u, hemi.groundColor); hemi.intensity = lerp(A.hi, B.hi, u);
  mixC(A.fog, B.fog, u, scene.fog.color); scene.fog.density = lerp(A.fogD, B.fogD, u);
  fill.intensity = lerp(A.fill, B.fill, u);
  const vg = post.vig.uniforms; vg.amt.value = lerp(A.vig, B.vig, u); vg.warm.value = lerp(A.warm, B.warm, u); vg.sat.value = lerp(A.sat, B.sat, u); vg.contrast.value = lerp(A.con, B.con, u);
  post.bloom.strength = lerp(A.bloom, B.bloom, u);
  mixC(A.sea, B.sea, u, seaM.color); mixC(A.deep, B.deep, u, seaU.uDeep.value);
  seaM.envMap = skyEnv(u < .5 ? a : b);
}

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


import { CAST } from './cast-specs.js';
export { CAST };
export const ENG = { CAST, THREE, scene, camera, post, W, H, makeChar, walk, run, mood, caption, lampsSet, shafts, v, card2, cardMesh, cardFlat, box, mat, C, P, ox, tex, mulberry,
  SEA, seaH, seaSet, seaSlope, SEAMESH, SURF, groundH, groundN, windowsGlow, CMP, STAIR, stairY, WEST, LH, HOUSE, COMPOUND, LANDING, WESTL, ARCHTOR, HESP, BOAT, FLARE, KITCHEN, BEDROOM, OILSKIN, ISLETS, LAND, glowT, lamp };
Promise.all([document.fonts.load('96px "Lilita One"'), document.fonts.load('32px "IM Fell English"')]).then(() => document.fonts.ready).then(async () => {
  const [film, words] = await Promise.all([import('./film.js'), fetch('voice/words.json').then(r => r.json())]);
  const r = film.setup(ENG, words);
  window.render = r.render; window.DUR = r.DUR; window.EV = r.EV; window.T = r.T; r.render(+(Q.get('t0') || 0)); window.READY = true;
});
