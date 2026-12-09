// The Devil's Footprints (Devon, February 1855): engine. Paper cut-out characters in lit 3D sets (vertical 1080x1920):
// a snowbound village on the Exe estuary (cob cottages under snow, a church, a high wall, a drain bank, gardens, fields, a wood,
// the water and the far shore), the hoofprint trails that press into the snow one step at a time, the vicar's study, and the hounds.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { mulberry, TAU } from '/core/lib.js';
import * as P from './paper.js';
import * as C from './cast.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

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
const camera = new THREE.PerspectiveCamera(50, W / H, .05, 900);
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


// ---------- Devon, February 1855: a snowbound village on the Exe estuary ----------
// The village sits on the south bank (z > -36). The lane runs along x at z≈5; the terrace faces it from z=0. The estuary
// runs along x for z < -38, the far shore rises from z = -112. Gardens and fields lie east, the wood north-east,
// the high garden wall and the drain bank west.
const smooth = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const hsh = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hsh(ix, iz), hsh(ix + 1, iz), ux), lerp(hsh(ix, iz + 1), hsh(ix + 1, iz + 1), ux), uz); }
// the snow surface height everywhere on land (also used to seat the prints, the people and the props)
export function groundH(x, z) {
  let y = (vnoise(x * .35, z * .35) - .5) * .12 + (vnoise(x * 1.3 + 7, z * 1.3) - .5) * .03;   // soft drifts
  y += smooth(40, 120, z) * (14 + 10 * vnoise(x * .02, z * .02)) * smooth(40, 120, z);         // the hills behind the village
  y -= smooth(-33, -40, z) * 1.5;                                                              // the bank down to the water
  y += smooth(-108, -116, z) * 1.5 + smooth(-118, -170, z) * 22 * (.6 + .4 * vnoise(x * .03, 3));   // the far shore and its hills
  return y;
}
export const groundN = (x, z) => { const e = .05; return v(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize(); };
function snowC(seed, base = '#eef1f6') {
  const n = 1024, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = base; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) { const px = R() * n, py = R() * n, r = 30 + R() * 140; const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(150,170,205,${.05 + R() * .07})`); g.addColorStop(1, 'rgba(150,170,205,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
  for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(140,160,200,${.08 + R() * .08})`; x.lineWidth = 2 + R() * 5; x.beginPath(); const px = R() * n, py = R() * n; x.moveTo(px, py); x.bezierCurveTo(px + 80, py - 20 + R() * 40, px + 160, py + R() * 40, px + 240 + R() * 80, py + R() * 30); x.stroke(); }
  for (let i = 0; i < 5000; i++) { x.fillStyle = R() < .7 ? `rgba(255,255,255,${R() * .9})` : `rgba(120,140,180,${R() * .25})`; x.fillRect(R() * n, R() * n, 1.5, 1.5); }
  return c;
}
export const snowM = new THREE.MeshStandardMaterial({ map: tex(snowC(5), [26, 18]), color: '#ffffff', roughness: .82, metalness: 0 });
const SNOWCOL = new THREE.Color('#ffffff'), THAWCOL = new THREE.Color('#9aa088');
// land: the village bank (z -44..150) and the far shore (z -190..-104), both cut to the same height function
function landMesh(x0, x1, z0, z1, nx, nz, m = snowM) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundH(p.getX(i), p.getZ(i)));
  g.computeVertexNormals(); const mm = new THREE.Mesh(g, m); mm.receiveShadow = true; scene.add(mm); return mm;
}
export const LAND = [landMesh(-160, 160, -46, 150, 320, 196), landMesh(-200, 200, -200, -104, 120, 48)];
SEA.y = -.95;

// ---------- materials ----------
function cobC(seed) {   // lime-washed cob: warm white, damp stains at the foot, soft patches
  const n = 512, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#e6dcc6'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${R() < .5 ? '160,140,110' : '255,250,235'},${R() * .12})`; x.beginPath(); x.ellipse(R() * n, R() * n, 10 + R() * 50, 8 + R() * 30, R() * 3, 0, TAU); x.fill(); }
  const g = x.createLinearGradient(0, n * .75, 0, n); g.addColorStop(0, 'rgba(110,100,80,0)'); g.addColorStop(1, 'rgba(110,100,80,.45)'); x.fillStyle = g; x.fillRect(0, 0, n, n);
  grainLite(x, n, n, seed); return c;
}
function thatchC(seed) {
  const n = 512, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#8a6a3a'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 4000; i++) { const px = R() * n, py = R() * n, l = 10 + R() * 26; x.strokeStyle = R() < .5 ? `rgba(200,160,90,${.6 * R()})` : `rgba(60,40,20,${.5 * R()})`; x.lineWidth = 1 + R() * 1.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - .5) * 4, py + l); x.stroke(); }
  return c;
}
function slateC(seed) {
  const n = 512, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#4a5058'; x.fillRect(0, 0, n, n);
  for (let r = 0; r < 16; r++) for (let k = 0; k < 10; k++) { x.fillStyle = shadeHex('#4a5058', .8 + R() * .4); x.fillRect(k * 51.2 + (r % 2) * 25 + 1, r * 32 + 1, 49, 30); }
  return c;
}
function stoneC(seed, base = '#7a7468') {   // dry-stone: irregular stones, dark gaps
  const n = 512, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#2a2622'; x.fillRect(0, 0, n, n);
  let y = 0; while (y < n) { const h = 26 + R() * 30; let px = -R() * 40; while (px < n) { const w = 40 + R() * 70; x.fillStyle = shadeHex(base, .7 + R() * .5); x.beginPath(); x.ellipse(px + w / 2, y + h / 2, w / 2 - 2, h / 2 - 2, (R() - .5) * .2, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.08)'; x.beginPath(); x.ellipse(px + w / 2 - 4, y + h / 2 - 4, w / 3, h / 4, 0, 0, TAU); x.fill(); px += w; } y += h; }
  return c;
}
function hedgeC(seed) { const c = noiseCanvas(256, seed, '#2e3a26', ['#1e2a1a', '#4a5a36', '#3a2a1e', '#5a6a46'], .5, 1400, 10); return c; }
function barkC(seed) { const n = 256, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#3a3028'; x.fillRect(0, 0, n, n); for (let i = 0; i < 300; i++) { x.strokeStyle = `rgba(${R() < .5 ? '20,16,12' : '110,96,80'},${R() * .5})`; x.lineWidth = 1 + R() * 3; const px = R() * n; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + (R() - .5) * 20, n); x.stroke(); } return c; }
const cobM = new THREE.MeshStandardMaterial({ map: tex(cobC(3), [1, 1]), roughness: .95 });
const thatchM = new THREE.MeshStandardMaterial({ map: tex(thatchC(4), [2, 1]), roughness: 1 });
const slateM = new THREE.MeshStandardMaterial({ map: tex(slateC(6), [2, 1]), roughness: .7 });
const stoneM = new THREE.MeshStandardMaterial({ map: tex(stoneC(7), [3, 1]), roughness: .95 });
const churchM = new THREE.MeshStandardMaterial({ map: tex(stoneC(8, '#8a8476'), [2, 4]), roughness: .95 });
const hedgeM = new THREE.MeshStandardMaterial({ map: tex(hedgeC(9), [6, 1]), roughness: 1 });
const barkM = new THREE.MeshStandardMaterial({ map: tex(barkC(10), [1, 3]), roughness: 1 });
const doorM = [mat('#3a4a3a'), mat('#5a2e22'), mat('#2e3a4a'), mat('#4a3a26')];
const frameM = mat('#f0ebe0'), darkM = mat('#1e1a16'), ironM = mat('#2a2c2e', { metalness: .6, roughness: .5 });
// window glass: warm lamplight from inside at night, dark grey by day
const winM = new THREE.MeshStandardMaterial({ color: '#2a2a2a', emissive: '#ffb860', emissiveIntensity: 0, roughness: .3 });
export function windowsGlow(k) { winM.emissiveIntensity = 1.6 * k; winM.color.set(k > .1 ? '#3a2a1a' : '#5a6470'); }

// a snow cap: a rounded slab that sags over the edges (two-sided, so it reads from below too)
function snowSlab(w, d, th, parent, px, py, pz, ry = 0, rx = 0) {
  const g = new THREE.BoxGeometry(w, th, d, 6, 1, 4); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i) / (w / 2), Z = p.getZ(i) / (d / 2); if (p.getY(i) > 0) p.setY(i, p.getY(i) * (1 - .55 * Math.max(Math.abs(X), Math.abs(Z)) ** 4)); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, snowM); m.position.set(px, py, pz); m.rotation.set(rx, ry, 0, 'YXZ'); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
// ---------- the cottage: cob walls, a gable roof (thatch or slate) under a thick snow cap, small lit windows, a door, chimneys ----------
// local frame: walls w (x) by d (z), eaves at h, ridge along x at h + rise, the front (door side) faces +z
export const COTTAGES = [];
export const SNOWS = [];   // every snow surface a print can sit on (raycast targets)
const SMOKES = [];
const smokeT = (() => { const c = P.cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(220,224,232,.55)'); g.addColorStop(1, 'rgba(220,224,232,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
function cottage(o) {
  const { x, z, w = 4.5, d = 4.2, h = 2.6, rise = 2.0, ry = 0, roof = 'thatch', seed = 1, chim = [1], door = 0, wins = [-1, 1], terraceL = false } = o;
  const g = new THREE.Group(); g.position.set(x, groundH(x, z) - .05, z); g.rotation.y = ry; scene.add(g);
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cobM); walls.position.y = h / 2; walls.castShadow = walls.receiveShadow = true; g.add(walls);
  // gable triangles
  const gs = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
  for (const s of [-1, 1]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gs), cobM); gm.rotation.y = s * Math.PI / 2; gm.position.set(s * w / 2, h, 0); gm.receiveShadow = true; g.add(gm); }
  const ov = roof === 'thatch' ? .45 : .3, th = roof === 'thatch' ? .32 : .08, L = Math.hypot(d / 2 + ov, rise + ov * rise / (d / 2)), ang = Math.atan2(rise, d / 2);
  const rm = roof === 'thatch' ? thatchM : slateM;
  const SL = [];
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w + ov * 2, th, L), rm); m.castShadow = m.receiveShadow = true;
    const midZ = s * (d / 2 + ov) / 2, midY = h + rise - (rise + ov * Math.tan(ang)) / 2;
    m.position.set(0, midY + th / 2, midZ); m.rotation.x = s * ang; g.add(m);
    // the snow on it: a thick cap following the slope, a little shorter at the ridge so the two caps meet in a soft crest
    const sn = snowSlab(w + ov * 2 + .06, L + .04, .22, g, 0, midY + th + .08, midZ, 0, s * ang);
    SL.push({ s, m, sn }); SNOWS.push(sn);
  }
  // a ridge roll of snow
  const rr = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, w + ov * 2 + .05, 10), snowM); rr.rotation.z = Math.PI / 2; rr.position.set(0, h + rise + th + .08, 0); rr.castShadow = true; g.add(rr); SNOWS.push(rr);
  // windows and door on the front, a back window
  wins.forEach((wx, i) => {
    const wy = h * .58, ww = .62, wh = .72;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), winM); gl.position.set(wx * w * .28, wy, d / 2 + .012); g.add(gl);
    box(ww + .12, .08, .06, frameM, wx * w * .28, wy - wh / 2, d / 2 + .03, g, false); box(ww + .12, .08, .06, frameM, wx * w * .28, wy + wh / 2, d / 2 + .03, g, false);
    box(.05, wh, .05, frameM, wx * w * .28, wy, d / 2 + .03, g, false); box(ww, .05, .05, frameM, wx * w * .28, wy, d / 2 + .03, g, false);
    for (const sx of [-1, 1]) box(.05, wh + .1, .05, frameM, wx * w * .28 + sx * (ww / 2 + .03), wy, d / 2 + .03, g, false);
    snowSlab(ww + .2, .16, .07, g, wx * w * .28, wy - wh / 2 + .05, d / 2 + .08);
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), winM); bg.position.set(wx * w * .28, wy, -d / 2 - .012); bg.rotation.y = Math.PI; g.add(bg);
  });
  const dm = doorM[seed % doorM.length], dw = .86, dh = 1.85;
  const doorG = new THREE.Group(); doorG.position.set(door * w * .28 - dw / 2, 0, d / 2 + .02); g.add(doorG);
  const dr = box(dw, dh, .07, dm, dw / 2, dh / 2, 0, doorG); box(.05, .05, .09, ironM, dw * .85, dh * .5, .02, doorG, false);
  for (const yy of [.4, 1.4]) box(dw * .9, .05, .02, mat('#2a2016'), dw / 2, yy, .045, doorG, false);
  const doorway = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), new THREE.MeshStandardMaterial({ color: '#1a1008', emissive: '#ffb060', emissiveIntensity: 0 })); doorway.position.set(door * w * .28, dh / 2, d / 2 + .005); g.add(doorway);
  snowSlab(dw + .5, .5, .1, g, door * w * .28, 0, d / 2 + .3);
  // chimneys on the gable ends: stone stacks with snow caps and smoke
  chim.forEach(cs => {
    const cx = cs * (w / 2 - .25), ch = h + rise + .9;
    const c = box(.6, ch - h + .2, .7, stoneM, cx, h + (ch - h) / 2 - .1, 0, g); snowSlab(.72, .82, .14, g, cx, ch + .02, 0);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.1, .12, .3, 10), mat('#8a4a32')); pot.position.set(cx, ch + .18, 0); g.add(pot);
    const sm = []; for (let k = 0; k < 7; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false, color: '#d8dce4' })); g.add(sp); sm.push(sp); }
    SMOKES.push({ g, base: v(cx, ch + .35, 0), sm, seed: seed * 3 + cs });
  });
  const C = { g, x, z, w, d, h, rise, ry, ov, th, ang, doorG, doorway, seed };
  // a point on the front (s=+1) or back slope's snow surface: u along the ridge (-.5..5 of w), q from eave (0) to ridge (1)
  // a world (x, z) over the roof: u along the ridge (-.5..5 of the roof's length), q from the eave (0) to the ridge (1)
  C.roofXZ = (u, q, s = 1) => { g.updateMatrixWorld(true); const p = g.localToWorld(v(u * (w + ov * 2), 0, s * (d / 2 + ov) * (1 - q))); return [p.x, p.z]; };
  COTTAGES.push(C); return C;
}
export function smokeSet(t, on = 1) { for (const S of SMOKES) S.sm.forEach((sp, k) => { const ph = ((t * .22 + k / S.sm.length + S.seed * .37) % 1); sp.position.copy(S.base).add(v(Math.sin(ph * 5 + S.seed) * .3 + ph * .9, ph * 3.2, Math.cos(ph * 4 + S.seed) * .2)); sp.scale.setScalar(.35 + ph * 1.6); sp.material.opacity = on * .55 * Math.sin(Math.PI * ph); }); }

// the terrace that faces the lane (the roofs of the hook), the row across the lane, scattered cottages
export const TERRACE = [-6.75, -2.25, 2.25, 6.75].map((x, i) => cottage({ x, z: 0, roof: i % 3 === 1 ? 'slate' : 'thatch', seed: i + 1, chim: i === 0 ? [-1, 1] : [1], wins: [-1, 1], door: i % 2 ? -.15 : .15 }));
export const ACROSS = [-8, -1, 6.5, 13].map((x, i) => cottage({ x, z: 11.5, ry: Math.PI, roof: i % 2 ? 'thatch' : 'slate', seed: i + 6, w: 5, chim: [i % 2 ? 1 : -1] }));
[[-20, -6, .4], [17, -4, -.3], [24, 14, 1.9], [-14, 24, 2.6], [30, -12, .2], [-30, -10, -.2]].forEach(([x, z, ry], i) => cottage({ x, z, ry, roof: i % 2 ? 'slate' : 'thatch', seed: i + 11, w: 5 + (i % 3) * .5 }));
// the church: a squat Devon tower with battlements and a nave, behind the terrace
export const CHURCH = new THREE.Group(); CHURCH.position.set(-4, groundH(-4, -16), -16); scene.add(CHURCH);
{ const T = box(4.2, 12, 4.2, churchM, 0, 6, 0, CHURCH); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { box(.7, .8, .5, churchM, -1.6 + i * 1.07, 12.4, s * 1.85, CHURCH); box(.5, .8, .7, churchM, s * 1.85, 12.4, -1.6 + i * 1.07, CHURCH); }
  snowSlab(4.3, 4.3, .18, CHURCH, 0, 12.05, 0); box(.9, 1.5, .1, darkM, 0, 9, 2.12, CHURCH, false);
  const clk = new THREE.Mesh(new THREE.CircleGeometry(.6, 24), mat('#e8e0cc')); clk.position.set(0, 7.2, 2.12); CHURCH.add(clk);
  box(5.5, 5, 12, churchM, 0, 2.5, -8, CHURCH); const nr = new THREE.Mesh(new THREE.CylinderGeometry(.01, 3.6, 12.4, 4, 1), slateM); nr.rotation.set(Math.PI / 2, 0, Math.PI / 4); nr.scale.set(1, 1, .55); nr.position.set(0, 6.2, -8); CHURCH.add(nr); }
// ---------- walls, the drain bank, hedges, fences, trees ----------
export const WALL = { x0: -31, x1: -15, z: 9.6, h: 2.3, t: .55 };
{ const W2 = WALL, len = W2.x1 - W2.x0, y0 = groundH((W2.x0 + W2.x1) / 2, W2.z);
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, W2.h + .4, W2.t), new THREE.MeshStandardMaterial({ map: tex(stoneC(12), [len / 2.2, 1.2]), roughness: .95 })); m.position.set((W2.x0 + W2.x1) / 2, y0 + W2.h / 2 - .2, W2.z); m.castShadow = m.receiveShadow = true; scene.add(m);
  W2.top = y0 + W2.h; W2.snow = snowSlab(len + .1, W2.t + .14, .2, scene, (W2.x0 + W2.x1) / 2, W2.top + .02, W2.z);
}
// the drain bank: a raised earth path, and the 4-inch iron pipe that runs under it (mouths on both faces)
export const DRAIN = { x: -38, z0: 23.0, z1: 27.0, h: .62 };
{ const D = DRAIN, len = 16, y0 = groundH(D.x, 25);
  const sh = new THREE.Shape([new THREE.Vector2(-1.8, 0), new THREE.Vector2(-1.1, D.h), new THREE.Vector2(1.1, D.h), new THREE.Vector2(1.8, 0)]);
  const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(D.x - len / 2, y0 - .05, 25);
  const bk = new THREE.Mesh(g, snowM); bk.castShadow = bk.receiveShadow = true; scene.add(bk); D.bank = bk;
  D.y = y0 + .2;
  const ringM = mat('#5a4636', { roughness: .55, metalness: .3 }), headM = new THREE.MeshStandardMaterial({ map: tex(stoneC(13), [1, .6]), roughness: .95 });
  // a stone headwall at each end of the 4-inch iron pipe, its round black mouth on the face
  for (const s2 of [-1, 1]) { const zc = 25 + s2 * 1.72, zf = 25 + s2 * 1.97;
    box(1.0, .56, .5, headM, D.x, y0 + .26, zc, scene); snowSlab(1.08, .58, .12, scene, D.x, y0 + .55, zc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.095, .025, 8, 24), ringM); ring.position.set(D.x, D.y, zf + s2 * .005); scene.add(ring);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(.093, 24), new THREE.MeshBasicMaterial({ color: '#000000', fog: false })); hole.position.set(D.x, D.y, zf + s2 * .02); hole.rotation.y = s2 > 0 ? 0 : Math.PI; scene.add(hole); }
}
// hedgerows between the fields, a fenced garden with a gate, bare trees and the wood
function hedge(x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0), m = new THREE.Mesh(new THREE.BoxGeometry(l, 1.3, 1.1), hedgeM); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; m.position.set(cx, groundH(cx, cz) + .55, cz); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.castShadow = m.receiveShadow = true; scene.add(m); const s = snowSlab(l + .1, 1.0, .22, scene, cx, groundH(cx, cz) + 1.22, cz); s.rotation.y = m.rotation.y; }
[[20, 22, 70, 22], [20, 22, 20, 70], [45, 22, 46.5, 43], [20, 46, 70, 44], [70, 22, 72, 70], [-60, 30, -20, 32], [-60, 30, -62, 70], [-40, 31, -42, 70]].forEach(h => hedge(...h));
export const FENCE = [];
{ const fm = mat('#5a4a36'); for (let i = 0; i <= 12; i++) { const x = 14 + i * 1.0, z = 17; const y = groundH(x, z); if (i !== 6) { box(.1, 1.1, .1, fm, x, y + .55, z); } }
  for (const yy of [.45, .9]) { box(5.6, .08, .06, fm, 16.9, groundH(17, 17) + yy, 17); box(5.6, .08, .06, fm, 23.1, groundH(23, 17) + yy, 17); }
  for (let i = 0; i <= 10; i++) { const z = 17 + i, y = groundH(14, z); box(.1, 1.1, .1, fm, 14, y + .55, z); box(.1, 1.1, .1, fm, 26, y + .55, z); }
  // rows of snow-covered cabbages in the garden
  const cab = new THREE.SphereGeometry(.22, 10, 8); for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) { const x = 15.2 + k * 1.2, z = 19 + r * 1.8; const m = new THREE.Mesh(cab, snowM); m.scale.set(1, .6, 1); m.position.set(x, groundH(x, z) + .08, z); m.castShadow = true; scene.add(m); } }
function tree(x, z, s = 1, seed = 1) {
  const R = mulberry(seed), g = new THREE.Group(); g.position.set(x, groundH(x, z) - .1, z); scene.add(g);
  const br = (p, dir, len, r, depth) => { const e = p.clone().add(dir.clone().multiplyScalar(len)); const c = new THREE.Mesh(new THREE.CylinderGeometry(r * .65, r, len, 6), barkM); c.position.copy(p).add(e).multiplyScalar(.5); c.quaternion.setFromUnitVectors(v(0, 1, 0), dir.clone().normalize()); c.castShadow = true; g.add(c);
    if (depth > 0) for (let k = 0; k < 2 + (depth > 1 ? 1 : 0); k++) { const nd = dir.clone().add(v((R() - .5) * 1.4, .25 + R() * .3, (R() - .5) * 1.4)).normalize(); br(e, nd, len * (.6 + R() * .15), r * .6, depth - 1); }
    else if (R() < .6) { const sn = new THREE.Mesh(new THREE.SphereGeometry(r * 2.2, 6, 4), snowM); sn.scale.set(1, .4, 1); sn.position.copy(e); g.add(sn); } };
  br(v(0, 0, 0), v(0, 1, 0), 2.2 * s, .22 * s, 3); return g;
}
[[-12, 18], [9, 20], [33, 8], [-24, -2], [12, -9], [-36, 14], [28, 30]].forEach(([x, z], i) => tree(x, z, 1 + (i % 3) * .2, 30 + i));
export const WOOD = { x: 54, z: 56 };
for (let i = 0; i < 46; i++) { const R = mulberry(200 + i); const x = 40 + R() * 34, z = 50 + R() * 22; if (Math.abs(x - 52) < 1.6 && z < 60) continue; tree(x, z, 1.4 + R() * .6, 300 + i); }
// the far shore: a line of low cottages and a church spire as dark shapes, and hills (from the land mesh)
[[-30, -120], [-10, -121], [20, -119], [44, -122], [-50, -123]].forEach(([x, z], i) => cottage({ x, z, ry: Math.PI + (i - 2) * .1, roof: 'slate', seed: 20 + i, w: 5, chim: [1] }));
// a lantern standing on a post at the lane's corner, and a pump
export const POSTLAMP = lamp(v(9.2, groundH(9.2, 7.5) + 2.2, 7.5), scene, 5, false);
box(.1, 2.1, .1, ironM, 9.2, groundH(9.2, 7.5) + 1.05, 7.5);

// ---------- the hoofprints: each print a small decal pressed into the snow surface, revealed one step at a time ----------
const hoofC = (() => {   // a cloven hoof, seen from above: two lobes of shadowed snow with a crisp, raised rim
  const n = 256, c = P.cv(n, n), x = c.getContext('2d');
  const lobe = (sx) => { x.beginPath(); x.moveTo(128 + sx * 10, 36); x.bezierCurveTo(128 + sx * 86, 40, 128 + sx * 96, 150, 128 + sx * 70, 214); x.bezierCurveTo(128 + sx * 52, 236, 128 + sx * 18, 236, 128 + sx * 10, 214); x.closePath(); };
  // soft outer shadow (the rim casts it), the depression, a darker inner core
  x.filter = 'blur(6px)'; x.fillStyle = 'rgba(70,90,140,.35)'; for (const s of [-1, 1]) { lobe(s); x.fill(); } x.filter = 'none';
  for (const s of [-1, 1]) { lobe(s); const g = x.createLinearGradient(0, 30, 0, 236); g.addColorStop(0, '#34406a'); g.addColorStop(.6, '#4c5e90'); g.addColorStop(1, '#7084b4'); x.fillStyle = g; x.fill(); }
  x.filter = 'blur(3px)'; for (const s of [-1, 1]) { x.fillStyle = 'rgba(30,40,70,.55)'; x.beginPath(); x.ellipse(128 + s * 44, 110, 22, 50, s * .2, 0, TAU); x.fill(); } x.filter = 'none';
  x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 7; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(128 + s * 86, 70); x.bezierCurveTo(128 + s * 98, 140, 128 + s * 80, 200, 128 + s * 66, 222); x.stroke(); }
  x.strokeStyle = 'rgba(20,24,40,.85)'; x.lineWidth = 4; for (const s of [-1, 1]) { lobe(s); x.stroke(); }
  return c;
})();
const hoofT = tex(hoofC);
export const hoofM = new THREE.MeshStandardMaterial({ map: hoofT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: .9 });
const hoofG = new THREE.PlaneGeometry(.17, .2);
const puffT = (() => { const c = P.cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.5, 'rgba(240,244,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
export const TRAILS = {};
// seat a point on the snow: cast straight down at (x, z) onto the given surfaces; return the hit point and its normal
const RC = new THREE.Raycaster();
function seat(x, z, targets) {
  RC.set(v(x, 80, z), v(0, -1, 0)); const h = RC.intersectObjects(targets, false)[0];
  if (!h) return { p: v(x, groundH(x, z), z), n: groundN(x, z) };
  const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.y < 0) n.negate(); return { p: h.point.clone(), n };
}
// a trail through (x, z) control points, seated on `targets`; resampled every `step` metres along the ground, alternating a little left/right
function trail(name, ctrl, targets, step = .3, zig = .035) {
  scene.updateMatrixWorld(true);
  const xz = []; for (let i = 0; i < ctrl.length - 1; i++) { const [x0, z0] = ctrl[i], [x1, z1] = ctrl[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / .05)); for (let k = 0; k < n; k++) xz.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]); }
  xz.push(ctrl[ctrl.length - 1]);
  const dense = xz.map(([x, z]) => seat(x, z, targets));
  const pts = []; let acc = 0, last = dense[0].p;
  pts.push({ ...dense[0], i: 0 });
  for (let i = 1; i < dense.length; i++) { acc += dense[i].p.distanceTo(last); last = dense[i].p; if (acc >= step) { pts.push({ ...dense[i], i }); acc = 0; } }
  pts.forEach((q, k) => { const a = pts[Math.max(0, k - 1)].p, b = pts[Math.min(pts.length - 1, k + 1)].p; q.f = b.clone().sub(a); q.f.addScaledVector(q.n, -q.f.dot(q.n)).normalize(); });
  const T = { name, list: [], g: new THREE.Group() }; scene.add(T.g);
  pts.forEach((q, i) => {
    const right = new THREE.Vector3().crossVectors(q.f, q.n).normalize(), fw = new THREE.Vector3().crossVectors(q.n, right).normalize();
    const m = new THREE.Mesh(hoofG, hoofM); m.matrixAutoUpdate = false; m.renderOrder = 2;
    const pos = q.p.clone().add(right.clone().multiplyScalar(i % 2 ? zig : -zig)).add(q.n.clone().multiplyScalar(.012));
    const R = mulberry(i * 7 + name.length), rot = (R() - .5) * .22;
    const r2 = right.clone().applyAxisAngle(q.n, rot), f2 = fw.clone().applyAxisAngle(q.n, rot);
    m.userData = { pos, basis: new THREE.Matrix4().makeBasis(r2, f2, q.n) };
    m.matrix.copy(m.userData.basis).setPosition(pos); T.g.add(m);
    const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, opacity: 0 })); puff.visible = false; T.g.add(puff);
    T.list.push({ m, puff, pos, n: q.n.clone() });
  });
  // show prints 0..k (k fractional: the newest one presses in and throws a little puff of snow)
  T.show = (k, o = {}) => { T.g.visible = true; const sc = o.scale || 1;
    T.list.forEach((P2, i) => { const a = k - i; P2.m.visible = a > 0; P2.puff.visible = false;
      if (a > 0) { const e = Math.min(1, a / .35), s = (.4 + .6 * e) * sc; P2.m.matrix.copy(P2.m.userData.basis).scale(v(s, s, 1)).setPosition(P2.pos); }
      if (a > 0 && a < 1.2 && !o.noPuff) { const q = a / 1.2; P2.puff.visible = true; P2.puff.position.copy(P2.pos).add(P2.n.clone().multiplyScalar(.05 + q * .18)); P2.puff.scale.setScalar((.12 + q * .3) * sc); P2.puff.material.opacity = (1 - q) * .8; } }); };
  T.hide = () => { T.g.visible = false; };
  T.count = pts.length; T.pt = i => T.list[Math.max(0, Math.min(T.list.length - 1, Math.floor(i)))].pos;
  TRAILS[name] = T; return T;
}
SNOWS.push(...LAND, WALL.snow, DRAIN.bank);
const LANDS = [...LAND];
// the hook: up the front slope of the first cottage, along all four roofs just below the ridge, over the last ridge
{ const A = TERRACE[0], D2 = TERRACE[3], roofs = SNOWS.filter(m => TERRACE.some(C => m.parent === C.g));
  const pts = [A.roofXZ(-.44, .05), A.roofXZ(-.25, .55)];
  for (const C of TERRACE) { if (C === A) pts.push(C.roofXZ(.1, .62)); pts.push(C.roofXZ(.5, .62)); }   // no point at each roof's start: the overhangs overlap, and the path would step back and pile prints on top of each other
  pts.push(D2.roofXZ(.46, .99), D2.roofXZ(.46, .6, -1));
  trail('roof', pts, roofs, .34, .03); }
// the lane: a single line along the lane in front of the terrace, past the baker's door, out to the garden gate
trail('lane', [[-14, 5.6], [-8, 5.2], [-3, 4.6], [2, 5.0], [8, 5.6], [12, 5.3], [14, 8], [17, 12], [20, 16.4]], LANDS, .32);
// the garden and the fields: through the gate, between the cabbage rows, across two fields toward the wood
trail('fields', [[20, 16.4], [20, 19.8], [20.4, 26], [24, 32], [32, 40], [44, 45], [50.4, 49], [51.5, 52], [52.4, 60], [52.8, 68]], LANDS, .34);
// the high wall: up to its foot... then on along the top
trail('wallA', [[-25.5, 16], [-25.2, 13], [-25, WALL.z + WALL.t / 2 + .2]], LANDS, .32);
trail('wallB', [[-25, WALL.z], [-15.4, WALL.z]], [WALL.snow], .32, .02);
// the drain: up to the mouth on the near side; out of the far mouth and away
{ const D = DRAIN; trail('drainA', [[D.x + 2.6, 30.5], [D.x + 1.0, 28.4], [D.x, D.z1 + .14]], LANDS, .3);
  trail('drainB', [[D.x, D.z0 - .14], [D.x - .5, 21.6], [D.x - 2.0, 18.5], [D.x - 3.5, 15.5]], LANDS, .3); }
// the river: down the bank to the water's edge; up out of the water on the far shore
trail('riverA', [[3, -30], [3.2, -35], [3.3, -38.6]], LANDS, .32);
trail('riverB', [[2.0, -110.6], [1.8, -113], [1.5, -117], [1.0, -121]], LANDS, .32);
// the wood: from the fields into the trees (for the hunt)
trail('wood', [[51.5, 38], [52, 46], [52.4, 54], [52.6, 62]], LANDS, .34);
// the end: straight down the lane toward the lens
trail('end', [[-12, 5.0], [-6, 5.1], [0, 5.0], [4, 5.05], [7.4, 5.0]], LANDS, .34, .03);

// ---------- the vicar's study (far off the map): panelled walls, a desk, a candle, a frosted window ----------
const panelC = (() => { const c = plankTex('#5a3e28', 51, 6), x = c.getContext('2d'); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 6; for (let i = 0; i < 3; i++) x.strokeRect(20 + i * 168, 40, 140, 200); x.strokeRect(20, 300, 472, 180); return c; })();
function room(pos, w, h, d) {
  const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
  const wallM = new THREE.MeshStandardMaterial({ map: tex(panelC, [w / 3, 1]), roughness: .8, side: THREE.DoubleSide });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex(plankTex('#5a4030', 33, 16), [2, 2]), roughness: .85 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallM); back.position.set(0, h / 2, -d / 2); back.receiveShadow = true; g.add(back);
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wallM); sw.rotation.y = -s * Math.PI / 2; sw.position.set(s * w / 2, h / 2, 0); sw.receiveShadow = true; g.add(sw); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat('#3a2a1e', { side: THREE.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.y = h; g.add(ceil);
  return { g, w, h, d };
}
export const STUDY = room(v(0, 0, 400), 5.2, 2.8, 4.6);
{ const S = STUDY.g;
  const desk = box(1.9, .08, .9, mat('#4a2e1c', { roughness: .6 }), 0, .82, -1.2, S); for (const [dx, dz] of [[-.85, -.4], [.85, -.4], [-.85, .4], [.85, .4]]) box(.08, .8, .08, mat('#3a2216'), dx, .4, -1.2 + dz, S);
  const paperM = new THREE.MeshStandardMaterial({ map: tex((() => { const c = P.cv(256, 320), x = c.getContext('2d'); x.fillStyle = '#efe6d0'; x.fillRect(0, 0, 256, 320); x.strokeStyle = 'rgba(40,30,30,.7)'; x.lineWidth = 2; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(24, 40 + i * 22); for (let k = 0; k < 10; k++) x.lineTo(24 + k * 21, 40 + i * 22 + Math.sin(k * 3 + i) * 3); x.stroke(); } return c; })()), roughness: .9 });
  const pap = new THREE.Mesh(new THREE.PlaneGeometry(.32, .42), paperM); pap.rotation.x = -Math.PI / 2; pap.rotation.z = .15; pap.position.set(.1, .865, -1.05); S.add(pap);
  const quill = new THREE.Mesh(new THREE.ConeGeometry(.02, .32, 6), mat('#f4f0e6')); quill.rotation.set(.3, 0, -.9); quill.position.set(.38, .95, -1.0); S.add(quill);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) box(.12, .3 + (k % 3) * .04, .22, mat(['#6a2a22', '#2a3a5a', '#3a4a2a', '#6a5a3a'][(i + k) % 4]), -2.2 + k * .14, .62 + i * .5, -2.12, S, false);
  for (let i = 0; i < 5; i++) box(1.5, .04, .3, mat('#3a2216'), -1.6, .45 + i * .5, -2.12, S, false);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.2), new THREE.MeshStandardMaterial({ color: '#8ea4d0', emissive: '#6a84c0', emissiveIntensity: 1.1 })); win.position.set(1.4, 1.7, -2.29); S.add(win);
  box(.06, 1.3, .06, frameM, 1.4, 1.7, -2.26, S, false); box(1.0, .06, .06, frameM, 1.4, 1.7, -2.26, S, false);
  STUDY.candle = lamp(v(-.55, 1.05, -1.25), S, 4, true);
  STUDY.key = new THREE.PointLight('#ffc890', 0, 9, 1.6); STUDY.key.position.set(1.2, 2.3, 1.2); S.add(STUDY.key);
}

// ---------- the hunt's dogs: paper-card hounds (body, head on a pivot, ears, tail, four legs) ----------
function houndCards(seed, coat) {
  const R = mulberry(seed);
  const part = (w, h, draw) => card2(w, h, x => { P.begin(x, w, h); draw(x); return { W: w, H: h, ax: w / 2, ay: h / 2 }; }, 2);
  const spots = (x, w, h) => { x.fillStyle = '#4a2e1c'; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(w * (.25 + R() * .5), h * (.3 + R() * .4), w * .12, h * .2, R(), 0, TAU); x.fill(); } };
  const body = part(560, 260, x => { const bp = P.cutPoly([[30, 120], [70, 80], [190, 70], [330, 66], [450, 52], [520, 78], [545, 140], [515, 215], [440, 236], [360, 200], [240, 190], [140, 206], [70, 196], [36, 160]], seed, 3, 2); P.card(x, bp, coat, { lw: 6 }); x.save(); P.path(x, bp); x.clip(); spots(x, 560, 260); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(440, 200, 70, 30, 0, 0, TAU); x.fill(); x.restore(); x.lineWidth = 6; x.strokeStyle = '#16141a'; P.path(x, bp); x.stroke(); });
  const head = part(300, 260, x => { P.card(x, P.cutPoly([[40, 90], [150, 40], [230, 70], [290, 150], [270, 196], [170, 190], [90, 210], [40, 150]], seed + 1, 3, 2), coat, { lw: 6 }); x.fillStyle = '#16141a'; x.beginPath(); x.ellipse(270, 160, 18, 14, 0, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(190, 100, 16, 0, TAU); x.fill(); x.fillStyle = '#16141a'; x.beginPath(); x.arc(194, 102, 8, 0, TAU); x.fill();
    P.card(x, P.cutPoly([[90, 70], [140, 60], [150, 170], [110, 200], [80, 150]], seed + 2, 3, 2), '#4a2e1c', { lw: 5 }); });
  const leg = () => part(70, 260, x => { P.card(x, P.cutPoly([[12, 6], [58, 6], [50, 140], [46, 226], [66, 240], [64, 254], [10, 254], [18, 232], [22, 140]], seed + 3, 2, 1), coat, { lw: 5 }); });
  const tail = part(220, 80, x => { P.card(x, P.cutPoly([[10, 40], [120, 30], [210, 10], [200, 30], [120, 56], [14, 56]], seed + 4, 2, 1), coat, { lw: 5 }); });
  return { body, head, legs: [leg(), leg(), leg(), leg()], tail };
}
export function makeHound(seed = 1, coat = '#e8dcc4') {
  const k = houndCards(seed, coat), root = new THREE.Group(), g = new THREE.Group(); root.add(g);
  const S = .0011;   // card px -> metres (a hound about .62 m long)
  const sc = m => { m.mesh.scale.setScalar(S / (1 / P.PPM)); return m.mesh; };
  const body = sc(k.body); body.position.set(0, .42, 0); g.add(body);
  const headP = new THREE.Group(); headP.position.set(.26, .52, .01); g.add(headP); const head = sc(k.head); head.position.set(.1, .04, 0); headP.add(head);
  const tailP = new THREE.Group(); tailP.position.set(-.26, .48, -.01); g.add(tailP); const tl = sc(k.tail); tl.position.set(-.11, .03, 0); tl.rotation.z = Math.PI + .5; tailP.add(tl);
  const legs = k.legs.map((L, i) => { const pv = new THREE.Group(); pv.position.set(i < 2 ? .19 : -.19, .34, i % 2 ? .02 : -.02); g.add(pv); const m = sc(L); m.position.set(0, -.15, 0); pv.add(m); return pv; });
  const H = { root, g, headP, tailP, legs,
    run(ph, en = 1) { legs.forEach((l, i) => l.rotation.z = Math.sin(ph + (i < 2 ? 0 : Math.PI) + (i % 2) * .5) * .7 * en); g.position.y = Math.abs(Math.sin(ph)) * .05 * en; g.rotation.z = Math.sin(ph) * .06 * en; tailP.rotation.z = -.3 + Math.sin(ph * 2) * .2; },
    sniff(t) { legs.forEach((l, i) => l.rotation.z = Math.sin(t * 6 + i) * .15); headP.rotation.z = -.45 + Math.sin(t * 9) * .08; tailP.rotation.z = .4 + Math.sin(t * 12) * .5; g.position.y = 0; g.rotation.z = 0; },
    cower(t) { legs.forEach(l => l.rotation.z = 0); headP.rotation.z = -.3; tailP.rotation.z = -1.4; g.position.y = -.08; g.rotation.z = .05 + Math.sin(t * 40) * .015; },
  };
  scene.add(root); return H;
}
export const HOUNDS = [makeHound(3, '#ece2cc'), makeHound(7, '#d8c4a0')];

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
  // moonlit snow: deep blue sky, a cold bright moon, warm windows; the snow glows pale blue
  night: { top: '#081024', hor: '#24355a', glow: '#dfe8ff', clouds: .25, cdark: .6, key: '#a8c0ff', ki: 2.0, kp: [-7, 9, 6], hemi: '#6a80b8', hg: '#1a2238', hi: 1.15, fog: '#16223c', fogD: .012, fill: .2, vig: .5, warm: -.06, bloom: .4, sat: .9, con: .14, sh: .4, sea: '#1a2a40', deep: '#04080e' },
  // dawn: a low pink-gold sun, long blue shadows on the snow
  dawn:  { top: '#4a6a9a', hor: '#f0c0a0', glow: '#ffd2a0', clouds: .5, cdark: .25, key: '#ffcfa0', ki: 2.6, kp: [9, 2.6, -6], hemi: '#a8b8e0', hg: '#5a5060', hi: 1.15, fog: '#d8c0c0', fogD: .006, fill: .25, vig: .38, warm: .08, bloom: .25, sat: 1.0, con: .1, sh: .5, sea: '#4a5a78', deep: '#18202e' },
  // a grey winter morning over the estuary
  grey:  { top: '#7a8aa0', hor: '#d4d8dc', glow: '#fff4e4', clouds: .8, cdark: .3, key: '#f2eee8', ki: 2.2, kp: [-6, 8, 7], hemi: '#d0d8e4', hg: '#5a5a60', hi: 1.2, fog: '#c8ccd2', fogD: .007, fill: .25, vig: .34, warm: 0, bloom: .14, sat: .92, con: .1, sh: .5, sea: '#4a5a64', deep: '#1a242a' },
  // the thaw: wet, flat light, dripping eaves
  thaw:  { top: '#6a7480', hor: '#b8bcbc', glow: '#e8e4dc', clouds: .9, cdark: .45, key: '#e4e4dc', ki: 1.6, kp: [-5, 9, 6], hemi: '#b8c0c4', hg: '#4a4a40', hi: 1.15, fog: '#a8aca8', fogD: .01, fill: .25, vig: .4, warm: 0, bloom: .12, sat: .85, con: .12, sh: .5, sea: '#3a4a50', deep: '#141c20' },
  // the vicar's study by candlelight
  study: { top: '#2a2018', hor: '#3a2a1e', glow: '#e8e4dc', clouds: 0, cdark: 0, key: '#9ab0e8', ki: .35, kp: [3, 6, -6], hemi: '#c8a880', hg: '#2a1a10', hi: .45, fog: '#1e1610', fogD: .02, fill: .1, vig: .55, warm: .14, bloom: .35, sat: .95, con: .14, sh: .5, sea: '#1a2a40', deep: '#04080e' },
  // the edge of the wood at night: darker, foggier
  wood:  { top: '#060a16', hor: '#1a2440', glow: '#c8d4f8', clouds: .4, cdark: .7, key: '#8aa2e4', ki: 1.4, kp: [-8, 9, -5], hemi: '#4a5a88', hg: '#10141e', hi: .9, fog: '#121a2c', fogD: .03, fill: .15, vig: .6, warm: -.05, bloom: .45, sat: .85, con: .15, sh: .4, sea: '#1a2a40', deep: '#04080e' },
  // the hounds' flight (9b): same wood, key swung round to face their cards as they cross on the 3/4 diagonal
  wood2: { top: '#060a16', hor: '#1a2440', glow: '#c8d4f8', clouds: .4, cdark: .7, key: '#8aa2e4', ki: 1.7, kp: [5, 14, -7], hemi: '#4a5a88', hg: '#10141e', hi: .9, fog: '#121a2c', fogD: .03, fill: .15, vig: .6, warm: -.05, bloom: .45, sat: .85, con: .15, sh: .4, sea: '#1a2a40', deep: '#04080e' },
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


export function snowThaw(k) { snowM.color.copy(SNOWCOL).lerp(THAWCOL, k); snowM.roughness = .82 - .35 * k; hoofM.opacity = 1 - k; }
import { CAST } from './cast-specs.js';
export { CAST };
export const ENG = { CAST, THREE, scene, camera, post, W, H, makeChar, walk, run, mood, caption, lampsSet, shafts, v, card2, cardMesh, cardFlat, box, mat, C, P, ox, tex, mulberry,
  SEA, seaH, seaSet, SEAMESH, groundH, groundN, snowM, snowThaw, windowsGlow, smokeSet, COTTAGES, TERRACE, ACROSS, CHURCH, WALL, DRAIN, TRAILS, STUDY, HOUNDS, POSTLAMP, WOOD, lamp };
Promise.all([document.fonts.load('96px "Lilita One"'), document.fonts.load('32px "IM Fell English"')]).then(() => document.fonts.ready).then(async () => {
  const [film, words] = await Promise.all([import('./film.js'), fetch('voice/words.json').then(r => r.json())]);
  const r = film.setup(ENG, words);
  window.render = r.render; window.DUR = r.DUR; window.EV = r.EV; r.render(+(Q.get('t0') || 0)); window.READY = true;
});
