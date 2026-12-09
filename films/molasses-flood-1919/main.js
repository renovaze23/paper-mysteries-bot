// The Molasses Flood (Boston, 15 January 1919): engine. Paper cut-out characters in lit 3D sets (vertical 1080x1920):
// the waterfront street (origin): Commercial Street along z, brick tenements, the elevated railway and its train, the firehouse,
// the giant riveted tank in the yard, and the molasses wave (a glossy swept mesh with a curling crest, droplets and the flood sheet);
// the courtroom (COURT). The street also plays at night (the rescue) and today (summer: no el, no tank).
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { mulberry, TAU } from '/core/lib.js';
import * as P from './paper.js';
import * as C from './cast.js';
import * as HS from './horse.js';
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

// ---------- the horse rig: body, neck+head on a pivot, a tail, four legs in two segments (knee/hock) ----------
// world scale: HP px per metre (the horse is drawn a little smaller than the people, so their big heads read as cartoon)
const HP = 460, LEGX = HP / 1.05, LEGY = HP / .82, HEADP = HP / 1.05;
function legPart(hw, idx, part) {
  const c = P.cvHi(140, 420, 2), x = c.getContext('2d');
  const info = HS.drawHorseLeg(x, hw, idx);
  // keep only the upper (0..232) or lower (212..420) part: the knee/hock joint sits at y 222
  x.save(); x.setTransform(2, 0, 0, 2, 0, 0); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000';
  if (part === 'upper') x.fillRect(0, 234, 140, 200); else x.fillRect(0, 0, 140, 212);
  x.restore();
  return cardMesh(c, part === 'upper' ? info : { ...info, ay: 222 }, LEGX, LEGY);
}
export function makeHorse(hw) {
  const root = new THREE.Group(), bodyG = new THREE.Group(); root.add(bodyG);
  const S = HS.HORSE_SOCK, loc = ([px, py], z) => v((px - 450) / HP, -(py - 120) / HP, z);
  const legFeet = (290 + (412 - 14) / LEGY * HP) ;   // body px y of the hoof soles at rest
  const backY = (legFeet - 120) / HP;                    // height of the back anchor above the ground
  bodyG.position.y = backY;
  const body = card2(900, 460, x => HS.drawHorseBody(x, hw), 2, HP); bodyG.add(body.mesh);
  const hc = P.cvHi(560, 600, 2), head = cardMesh(hc, HS.drawHorseHead(hc.getContext('2d'), hw, { rein: true }), HEADP);
  const neckG = new THREE.Group(); neckG.position.copy(loc(S.neck, .035)); neckG.add(head.mesh); bodyG.add(neckG);
  const tail = card2(260, 420, x => HS.drawHorseTail(x, hw), 2, HP);
  const tailG = new THREE.Group(); tailG.position.copy(loc(S.tail, -.03)); tailG.add(tail.mesh); bodyG.add(tailG);
  const legs = [0, 1, 2, 3].map(i => {
    const hip = new THREE.Group(), knee = new THREE.Group();
    const up = legPart(hw, i, 'upper'), lo = legPart(hw, i, 'lower');
    hip.add(up.mesh); knee.position.set(0, -(222 - 14) / LEGY, i % 2 ? .004 : -.004); knee.add(lo.mesh); hip.add(knee);
    hip.position.copy(loc(S.legs[i], i % 2 ? .07 : -.07)); bodyG.add(hip);
    return { hip, knee };
  });
  const seat = new THREE.Group(); seat.position.copy(loc([600, 92], .12)); bodyG.add(seat);
  const horse = {
    hw, root, bodyG, neckG, tailG, legs, seat, backY, head,
    face(o) { const kk = JSON.stringify(o); if (kk === this._f) return; this._f = kk; HS.drawHorseHead(hc.getContext('2d'), hw, { rein: true, ...o }); head.t.needsUpdate = true; },
    rest() { bodyG.rotation.set(0, 0, 0); bodyG.position.y = backY; neckG.rotation.set(0, 0, 0); tailG.rotation.set(0, 0, -.35); legs.forEach(l => { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); }); },
    // the racing gallop: p = stride phase (strides), en 0..1 (0 = standing), jump 0..1 = arc over a fence
    gallop(p, en = 1, jump = -1) {
      this.rest();
      const off = [.52, .62, 0, .1];   // front far, front near, hind far, hind near: the hinds land first, then the fronts
      legs.forEach((l, i) => {
        const front = i < 2, q = ((p - off[i]) % 1 + 1) % 1;
        let a, k;
        if (q < .42) { const u = q / .42; a = lerp(.5, -.55, u); k = front ? -Math.sin(u * Math.PI) * .12 : Math.sin(u * Math.PI) * .1; }
        else { const u = (q - .42) / .58, e = u * u * (3 - 2 * u); a = lerp(-.55, .5, e); k = front ? -Math.sin(u * Math.PI) * 1.7 : Math.sin(u * Math.PI) * 1.15; }
        l.hip.rotation.z = a * en; l.knee.rotation.z = k * en;
      });
      const s = Math.sin(p * TAU);
      bodyG.position.y = backY + (Math.abs(Math.sin(p * TAU)) * .05 - .02) * en;
      bodyG.rotation.z = s * .05 * en;
      neckG.rotation.z = (-Math.sin(p * TAU + .7) * .1 - .12) * en;
      tailG.rotation.z = -.35 - (.5 + Math.sin(p * TAU * 2) * .08) * en;
      if (jump >= 0 && jump <= 1) {   // tuck all four legs, rise and pitch over the fence
        const arc = Math.sin(jump * Math.PI), tuck = Math.sin(Math.min(1, jump * 1.3) * Math.PI);
        bodyG.position.y = backY + arc * .75; bodyG.rotation.z = lerp(.28, -.24, jump);
        legs.forEach((l, i) => { const front = i < 2; l.hip.rotation.z = front ? lerp(l.hip.rotation.z, .9, tuck) : lerp(l.hip.rotation.z, -.8, tuck); l.knee.rotation.z = front ? lerp(l.knee.rotation.z, -2.0, tuck) : lerp(l.knee.rotation.z, 1.3, tuck); });
        neckG.rotation.z = lerp(-.1, .12, jump);
      }
    },
    stand(t, look = 0) { this.rest(); neckG.rotation.z = Math.sin(t * 1.3) * .03 + look; tailG.rotation.z = -.35 + Math.sin(t * 2.1) * .06; },
  };
  return horse;
}
const lerp = (a, b, u) => a + (b - a) * u;
// a rider on a horse: the body pivots at the seat; legs forward along the shoulder, hands on the reins
export function mount(r, h, o = {}) {
  if (!r._lean) { r._lean = new THREE.Group(); r._lean.add(r.root); }
  if (r._lean.parent !== h.seat) h.seat.add(r._lean);
  r.rest(); r.root.scale.setScalar(.8); r.root.position.set(0, -.32, 0);
  const lean = o.lean ?? .6, pump = o.pump ?? 0, dead = o.dead ?? 0;
  r._lean.rotation.z = -lean - (o.counter || 0); r._lean.position.y = o.bob || 0;
  r.hipL.rotation.z = .95 + lean; r.hipR.rotation.z = 1.05 + lean;
  r.hipL.position.z = .02; r.hipR.position.z = -.02;
  const arm = lerp(1.5, lean - .05, dead);
  r.shR.rotation.z = arm + pump * .18; r.shL.rotation.z = arm - .1 + pump * .14;
  r.headG.rotation.z = lerp(lean * .7, lean * .25 - .25, dead) + (o.loll || 0);
  r.root.visible = true;
}
export function dismount(r) { if (r._lean && r._lean.parent) r._lean.parent.remove(r._lean); r._lean = null; if (r.root.parent !== scene) scene.add(r.root); }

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
// ---------- Boston 1919: textures ----------
function brickC(seed, base = '#8a3a2a', w = 512, h = 512, mortar = '#b4a48c') {
  const c = P.cv(w, h), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = mortar; x.fillRect(0, 0, w, h);
  const bw = 32, bh = 12;
  for (let r = 0; r * bh < h; r++) for (let k = -1; k * bw < w; k++) { const o = k * bw + (r % 2 ? bw / 2 : 0); x.fillStyle = shadeHex(base, .76 + R() * .42); x.fillRect(o + 1.5, r * bh + 1.5, bw - 3, bh - 3); }
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(30,20,15,${R() * .09})`; x.beginPath(); x.ellipse(R() * w, R() * h, 10 + R() * 60, 6 + R() * 40, 0, 0, TAU); x.fill(); }
  return c;
}
function cobbleC(seed) {
  const n = 1024, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = '#4a4440'; x.fillRect(0, 0, n, n);
  const sw = 34, sh = 22;
  for (let r = 0; r * sh < n + sh; r++) for (let k = -1; k * sw < n + sw; k++) {
    const cx = k * sw + (r % 2 ? sw / 2 : 0) + (R() - .5) * 4, cy = r * sh + (R() - .5) * 3, l = .7 + R() * .45;
    x.fillStyle = shadeHex(['#8a8278', '#7a7268', '#948a7c', '#6e6a64'][Math.floor(R() * 4)], l);
    x.beginPath(); x.ellipse(cx, cy, sw * .44, sh * .4, 0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,250,240,.12)'; x.beginPath(); x.ellipse(cx - 3, cy - 3, sw * .25, sh * .18, 0, 0, TAU); x.fill();
  }
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(30,22,16,${R() * .25})`; x.beginPath(); x.ellipse(R() * n, R() * n, 10 + R() * 50, 6 + R() * 30, R() * 3, 0, TAU); x.fill(); }
  // tram/cart ruts and horse droppings of a working street
  x.strokeStyle = 'rgba(40,30,22,.25)'; x.lineWidth = 18; for (const rx of [300, 420, 640, 760]) { x.beginPath(); x.moveTo(rx, 0); x.lineTo(rx, n); x.stroke(); }
  return c;
}
function slabC(seed) {   // granite sidewalk slabs
  const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(seed);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) { x.fillStyle = shadeHex('#9a948a', .82 + R() * .3); x.fillRect(k * 256 + 2, r * 128 + 2, 252, 124); }
  for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .08})`; x.fillRect(R() * 512, R() * 512, 2, 2); }
  return c;
}
// a tenement facade: brick, stone lintels, sash windows on every floor, a shopfront with an awning and a painted sign at street level
const FACADES = [];
function facadeC(wM, hM, seed, o = {}) {
  const S = 56, w = Math.round(wM * S), h = Math.round(hM * S), c = P.cv(w, h), x = c.getContext('2d'), R = mulberry(seed);
  const lit = P.cv(w, h), lx = lit.getContext('2d'); lx.fillStyle = '#000'; lx.fillRect(0, 0, w, h);
  x.drawImage(brickC(seed, o.brick || '#8a3a2a', w, h), 0, 0);
  const trim = o.trim || '#d8ccb0', floors = Math.floor((hM - 4) / 3.1), nwin = Math.max(2, Math.round(wM / 2.6));
  // cornice
  P.card(x, P.cutPoly([[0, 0], [w, 0], [w, S * .7], [0, S * .7]], seed + 1, 6, 1.5), o.cornice || '#3e3430', { lw: 5 });
  for (let i = 0; i < w; i += 22) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(i, S * .7, 10, 10); }
  for (let f = 0; f < floors; f++) {
    const y0 = S * 1.2 + f * S * 3.1;
    for (let k = 0; k < nwin; k++) {
      const cx = (k + .5) * w / nwin, ww = S * 1.05, wh = S * 1.8;
      P.card(x, P.cutPoly([[cx - ww / 2 - 8, y0 - 14], [cx + ww / 2 + 8, y0 - 14], [cx + ww / 2 + 8, y0], [cx - ww / 2 - 8, y0]], seed + f * 9 + k, 2, 1), trim, { lw: 3 });
      P.card(x, P.cutPoly([[cx - ww / 2, y0], [cx + ww / 2, y0], [cx + ww / 2, y0 + wh], [cx - ww / 2, y0 + wh]], seed + f * 13 + k, 2, 1), '#f0e6d0', { lw: 4 });
      const gl = R() < .5 ? '#2a3442' : '#34404e'; x.fillStyle = gl; x.fillRect(cx - ww / 2 + 7, y0 + 7, ww - 14, wh - 14);
      x.fillStyle = 'rgba(200,220,240,.18)'; x.beginPath(); x.moveTo(cx - ww / 2 + 7, y0 + 7); x.lineTo(cx, y0 + 7); x.lineTo(cx - ww / 2 + 7, y0 + wh * .5); x.fill();
      if (R() < .45) { x.fillStyle = ['#e8dcc0', '#c8a878', '#d8c0c0'][Math.floor(R() * 3)]; x.fillRect(cx - ww / 2 + 7, y0 + 7, ww * .3, wh - 14); x.fillRect(cx + ww / 2 - 7 - ww * .3, y0 + 7, ww * .3, wh - 14); }
      x.fillStyle = '#f0e6d0'; x.fillRect(cx - ww / 2, y0 + wh / 2 - 3, ww, 6); x.fillRect(cx - 3, y0, 6, wh);
      P.card(x, P.cutPoly([[cx - ww / 2 - 10, y0 + wh], [cx + ww / 2 + 10, y0 + wh], [cx + ww / 2 + 10, y0 + wh + 12], [cx - ww / 2 - 10, y0 + wh + 12]], seed + f * 17 + k, 2, 1), trim, { lw: 3 });
      if (R() < .38) { lx.fillStyle = ['#ffcf7a', '#ffb860', '#ffe0a0'][Math.floor(R() * 3)]; lx.fillRect(cx - ww / 2 + 7, y0 + 7, ww - 14, wh - 14); }
      if (o.icicles) for (let i = 0; i < 6; i++) { const ix = cx - ww / 2 + R() * ww, il = 8 + R() * 22; x.fillStyle = 'rgba(230,240,250,.9)'; x.beginPath(); x.moveTo(ix - 3, y0 + wh + 12); x.lineTo(ix + 3, y0 + wh + 12); x.lineTo(ix, y0 + wh + 12 + il); x.fill(); }
    }
  }
  // the shopfront
  const sy = h - S * 3.6;
  P.card(x, P.cutPoly([[0, sy], [w, sy], [w, h], [0, h]], seed + 50, 6, 1.5), o.shop || '#2e4a3a', { lw: 5 });
  P.card(x, P.cutPoly([[S * .4, sy + S * .2], [w - S * .4, sy + S * .2], [w - S * .4, sy + S * 1.0], [S * .4, sy + S * 1.0]], seed + 51, 4, 1), o.signBg || '#1e1a16', { lw: 4 });
  x.font = `${Math.round(S * .62)}px "Lilita One"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = o.signCol || '#e8c45a'; x.fillText(o.sign || 'GROCERY', w / 2, sy + S * .62);
  const gw = w - S * 2.2;
  x.fillStyle = '#28323c'; x.fillRect(S * .5, sy + S * 1.3, gw * .55, S * 2.1); x.fillRect(S * .5 + gw * .6, sy + S * 1.3, gw * .4, S * 2.1);
  x.fillStyle = 'rgba(200,220,240,.16)'; x.beginPath(); x.moveTo(S * .5, sy + S * 1.3); x.lineTo(S * .5 + gw * .3, sy + S * 1.3); x.lineTo(S * .5, sy + S * 2.6); x.fill();
  if (R() < .7) { const goods = ['#c84a2a', '#e8b84a', '#7a9a3a', '#d8d0c0', '#8a5a3a']; for (let i = 0; i < 14; i++) { x.fillStyle = goods[Math.floor(R() * 5)]; x.beginPath(); x.arc(S * .7 + R() * gw * .5, sy + S * 3.1 - R() * S * .5, 6 + R() * 6, 0, TAU); x.fill(); } }
  lx.fillStyle = '#ffd890'; lx.fillRect(S * .5, sy + S * 1.3, gw * .55, S * 2.1);
  const dx = w - S * 1.5; P.card(x, P.cutPoly([[dx, sy + S * 1.2], [dx + S * 1.1, sy + S * 1.2], [dx + S * 1.1, h], [dx, h]], seed + 52, 3, 1), o.door || '#5a2a1e', { lw: 4 });
  grainLite(x, w, h, seed);
  return { c, lit };
}
function grainLite(x, w, h, seed) { const R = mulberry(seed + 999); for (let i = 0; i < w * h / 90; i++) { x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,250,240'},${R() * .05})`; x.fillRect(R() * w, R() * h, 2, 2); } }

// ---------- the street (origin): Commercial Street runs along z; the wave comes from -z toward +z ----------
const STREET = new THREE.Group(); scene.add(STREET);
const SW_ = 7, WALK = 9.2;   // street half-width, building line
const cobM = new THREE.MeshStandardMaterial({ map: tex(cobbleC(5), [5, 40]), roughness: .85 });
const street = new THREE.Mesh(new THREE.PlaneGeometry(SW_ * 2, 200), cobM); street.rotation.x = -Math.PI / 2; street.position.set(0, 0, -30); street.receiveShadow = true; STREET.add(street);
const slabM = new THREE.MeshStandardMaterial({ map: tex(slabC(6), [1, 50]), roughness: .9 });
for (const s of [-1, 1]) { const wk = box(WALK - SW_, .14, 200, slabM, s * (SW_ + WALK) / 2, .07, -30, STREET, false); wk.castShadow = false; box(.18, .16, 200, mat('#8a847a'), s * (SW_ + .09), .08, -30, STREET, false); }
const yardM = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(512, 31, '#6a6258', ['#4a443c', '#8a8070', '#d8d8d8', '#5a4a3a'], .25, 1500, 24), [30, 30]), roughness: 1 });
const yard = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), yardM); yard.rotation.x = -Math.PI / 2; yard.position.set(0, -.02, -30); yard.receiveShadow = true; STREET.add(yard);
// buildings: the left row (x < -9), the right row (x > 11) with a gap for the tank yard
const nightLit = [];
function building(side, z0, wz, hM, d, seed, o) {
  const F = facadeC(wz, hM, seed, o);
  const fm = new THREE.MeshStandardMaterial({ map: tex(F.c), emissiveMap: tex(F.lit), emissive: '#ffffff', emissiveIntensity: 0, roughness: .92 });
  nightLit.push(fm);
  const sideM = new THREE.MeshStandardMaterial({ map: tex(brickC(seed + 3, o.brick || '#8a3a2a'), [wz / 8, hM / 8]), roughness: .95 });
  const roofM2 = mat('#3a3430');
  const mats = side < 0 ? [fm, sideM, roofM2, sideM, sideM, sideM] : [sideM, fm, roofM2, sideM, sideM, sideM];
  const g = new THREE.Mesh(new THREE.BoxGeometry(d, hM, wz), mats);
  g.position.set(side * (WALK + (side < 0 ? 0 : 1.8) + d / 2), hM / 2, z0 + wz / 2); g.castShadow = true; g.receiveShadow = true; STREET.add(g);
  // awning over the shopfront
  if (o.awning) { const aw = P.cv(256, 64), ax = aw.getContext('2d'); for (let i = 0; i < 8; i++) { ax.fillStyle = i % 2 ? '#f0e6d0' : o.awning; ax.fillRect(i * 32, 0, 32, 64); } ax.fillStyle = 'rgba(0,0,0,.25)'; ax.fillRect(0, 48, 256, 16);
    const am = new THREE.Mesh(new THREE.PlaneGeometry(1.6, wz * .7), new THREE.MeshStandardMaterial({ map: tex(aw), roughness: .9, side: THREE.DoubleSide }));
    am.rotation.set(-Math.PI / 2, 0, 0); am.rotation.order = 'ZXY'; am.rotation.z = Math.PI / 2; am.position.set(side * (WALK + (side < 0 ? 0 : 1.8)) - side * .8, 3.6, z0 + wz / 2); am.rotation.y = side * .35; am.castShadow = true; STREET.add(am); }
  return g;
}
const SIGNS = ['GROCERY', 'BAKERY', 'TAILOR', 'SALOON', 'CAFE', 'BARBER', 'MEATS', 'PASTA', 'FISH', 'HARDWARE', 'DRY GOODS', 'SHOES'];
const BRICKS = ['#8a3a2a', '#7a4a32', '#9a4a34', '#6a3a2e', '#8a5a40', '#a85a3a'];
const SHOPS = ['#2e4a3a', '#3a2e4a', '#4a2a22', '#22384a', '#4a4228', '#2a2a2a'];
const AWN = ['#b3261e', '#2a5a3a', '#2a4a7a', '#c8a050', null];
{ let z = -96, i = 0; while (z < 40) { const wz = 8 + (i * 37 % 4); if (!(z > -26 && z < -12)) building(-1, z, wz, 10 + (i * 53 % 5), 10, 100 + i, { brick: BRICKS[i % 6], shop: SHOPS[(i * 5) % 6], sign: SIGNS[i % SIGNS.length], awning: AWN[i % 5], icicles: true }); z += wz; i++; } }
{ let z = -96, i = 0; while (z < 40) { const wz = 9 + (i * 29 % 4); if (z + wz < -70 || z > -26) building(1, z, wz, 6 + (i * 41 % 3), 12, 300 + i, { brick: BRICKS[(i + 3) % 6], shop: SHOPS[(i * 7 + 2) % 6], sign: ['WAREHOUSE', 'SHIP CHANDLER', 'ROPE & SAIL', 'FREIGHT', 'COAL', 'OYSTERS'][i % 6], awning: AWN[(i + 2) % 5], icicles: true }); z += wz; i++; } }
// gas lamps along both curbs, barrels and crates, dirty snow banks along the curb (winter only)
const ironM2 = mat('#22282a', { metalness: .5, roughness: .45 });
const WINTER = [], SUMMER = [];
for (let z = -84; z < 36; z += 14) for (const s of [-1, 1]) {
  const g = new THREE.Group(); g.position.set(s * (SW_ + .6), 0, z + (s > 0 ? 7 : 0)); STREET.add(g);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, 3.6, 8), ironM2); pole.position.y = 1.8; pole.castShadow = true; g.add(pole);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(.22, .12, .5, 6), new THREE.MeshStandardMaterial({ color: '#ffe8b0', emissive: '#ffb050', emissiveIntensity: 0, roughness: .4 })); head.position.y = 3.85; g.add(head); g.userData.head = head;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(.28, .3, 6), ironM2); cap.position.y = 4.2; g.add(cap);
  STREET.userData.lamps = (STREET.userData.lamps || []).concat([head]);
}
const snowM = mat('#e8ecf0', { roughness: 1 }), snowD = mat('#b8b4ac', { roughness: 1 });
{ const R = mulberry(71); for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), R() < .6 ? snowM : snowD); m.scale.set(.5 + R() * .5, .25 + R() * .25, 1 + R() * 2); m.position.set(s * (SW_ - .3 - R() * .3), 0, -90 + i * 2.8 + R() * 2); m.castShadow = true; m.receiveShadow = true; STREET.add(m); WINTER.push(m); } }
const woodM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#7a5a3a', 81, 8)), roughness: .95 });
function barrel(p, parent = STREET) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.32, .28, .9, 14), woodM); m.position.copy(p).add(v(0, .45, 0)); m.castShadow = true; m.receiveShadow = true; parent.add(m); for (const yy of [-.3, .3]) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(.315, .02, 4, 18), ironM2); hoop.rotation.x = Math.PI / 2; hoop.position.y = yy; m.add(hoop); } return m; }
function crate(p, s = .7, parent = STREET) { return box(s, s, s, woodM, p.x, p.y + s / 2, p.z, parent); }
[[-8.2, -4], [-8.0, -3.2], [-8.4, 8], [8.4, 2], [8.1, 2.8], [-8.3, -40], [8.3, -30]].forEach(([x, z]) => barrel(v(x, .14, z)));
[[-8.3, 6.6], [8.5, 4.2], [-8.4, -30]].forEach(([x, z]) => crate(v(x, .14, z)));
// summer only: street trees and a cafe table with an umbrella
const leafC = (() => { const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(13); for (let i = 0; i < 40; i++) { const cx = 256 + (R() - .5) * 320, cy = 220 + (R() - .5) * 260, r = 50 + R() * 70; P.card(x, P.cutEllipse(cx, cy, r, r * .85, 13 + i, 20, .06), ['#3e7a34', '#4a8a3a', '#2e6a2e', '#5a9a40'][i % 4], { lw: 3 }); } P.card(x, P.cutPoly([[240, 512], [272, 512], [266, 300], [246, 300]], 5, 2, 2), '#4a3424', { lw: 3 }); return c; })();
for (let z = -60; z < 30; z += 11) for (const s of [-1, 1]) { const m = cardFlat(leafC, 4.2, 5.2, v(s * (SW_ + 1.1), .14, z + (s > 0 ? 5 : 0)), STREET, { cast: true }); m.rotation.y = s * .4; SUMMER.push(m); }
const umbC = (() => { const c = P.cv(512, 512), x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f4efe0' : '#c8302a'; x.beginPath(); x.moveTo(256, 60); x.arc(256, 260, 220, Math.PI + i * Math.PI / 8, Math.PI + (i + 1) * Math.PI / 8); x.fill(); } x.lineWidth = 6; x.strokeStyle = P.INK; x.beginPath(); x.moveTo(256, 60); x.lineTo(256, 512); x.stroke(); return c; })();
for (const z of [-2, 4]) { const m = cardFlat(umbC, 2.6, 2.6, v(-8.2, .14, z), STREET, { cast: true }); m.rotation.y = Math.PI / 2 - .3; SUMMER.push(m); }
// the far end: a band of harbour cranes and masts above the rooftops, and Copp's Hill beyond
const farC = (() => { const c = P.cv(2048, 512), x = c.getContext('2d'), R = mulberry(23); for (let i = 0; i < 16; i++) { const cx = i * 130 + R() * 60, h = 120 + R() * 200; P.card(x, P.cutPoly([[cx, 512], [cx, 512 - h], [cx + 50 + R() * 80, 512 - h - R() * 30], [cx + 140, 512 - h + 20], [cx + 140, 512]], 23 + i, 3, 2), ['#7a8088', '#6a7078', '#8a9098'][i % 3], { lw: 3 }); } x.strokeStyle = '#5a6068'; x.lineWidth = 5; for (let i = 0; i < 9; i++) { const mx = 120 + i * 220 + R() * 60; x.beginPath(); x.moveTo(mx, 512); x.lineTo(mx, 120 + R() * 80); x.stroke(); x.beginPath(); x.moveTo(mx - 40, 220); x.lineTo(mx + 40, 220); x.stroke(); } return c; })();
{ const m = cardFlat(farC, 90, 22, v(0, 0, -120), STREET, { fog: true }); m.material.emissive = new THREE.Color('#202428'); }

// ---------- the elevated railway: steel columns every 9 m, a lattice-girder deck at 5.6 m over the right half of the street ----------
const EL = new THREE.Group(); STREET.add(EL);
const EL_Y = 5.6, EL_X0 = 1.0, EL_X1 = 7.0, EL_SPAN = 9;
const latC = (() => { const c = P.cv(512, 128), x = c.getContext('2d'); x.fillStyle = '#3a4640'; x.fillRect(0, 0, 512, 128); x.strokeStyle = '#26302c'; x.lineWidth = 10; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 64, 14); x.lineTo(i * 64 + 64, 114); x.moveTo(i * 64 + 64, 14); x.lineTo(i * 64, 114); x.stroke(); } x.fillStyle = '#4a5852'; x.fillRect(0, 0, 512, 16); x.fillRect(0, 112, 512, 16); x.fillStyle = '#1e2420'; for (let i = 0; i < 64; i++) { x.beginPath(); x.arc(i * 8 + 4, 8, 2.2, 0, TAU); x.arc(i * 8 + 4, 120, 2.2, 0, TAU); x.fill(); } return c; })();
const girderM = new THREE.MeshStandardMaterial({ map: tex(latC, [1, 1]), roughness: .6, metalness: .3 });
const steelM = mat('#3a4640', { metalness: .35, roughness: .55 });
const tieM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#4a3a2a', 91, 24), [1, 3]), roughness: 1 });
const railM = mat('#8a8a88', { metalness: .8, roughness: .35 });
const elCols = [], elSpans = [];
for (let z = -96; z < 44; z += EL_SPAN) {
  const cg = new THREE.Group(); cg.position.set(0, 0, z); EL.add(cg);
  for (const cx of [EL_X0 + .25, EL_X1 - .25]) { box(.36, EL_Y - .5, .36, steelM, cx, (EL_Y - .5) / 2, 0, cg); box(.6, .2, .6, steelM, cx, .1, 0, cg); for (const s of [-1, 1]) { const br = box(.12, 1.6, .12, steelM, cx, EL_Y - 1.1, s * .55, cg); br.rotation.x = s * .7; } }
  box(EL_X1 - EL_X0 + .3, .5, .45, steelM, (EL_X0 + EL_X1) / 2, EL_Y - .25, 0, cg);
  elCols.push(cg);
  const sg = new THREE.Group(); sg.position.set(0, EL_Y, z); EL.add(sg);
  for (const gx of [EL_X0, EL_X1]) { const g = new THREE.Mesh(new THREE.BoxGeometry(.28, 1.1, EL_SPAN), [steelM, steelM, steelM, steelM, girderM, girderM]); g.position.set(gx, .55, EL_SPAN / 2); g.castShadow = true; sg.add(g); const side = new THREE.Mesh(new THREE.PlaneGeometry(EL_SPAN, 1.1), girderM); side.rotation.y = gx < 3 ? -Math.PI / 2 : Math.PI / 2; side.position.set(gx + (gx < 3 ? -.15 : .15), .55, EL_SPAN / 2); sg.add(side); }
  box(EL_X1 - EL_X0, .16, EL_SPAN, tieM, (EL_X0 + EL_X1) / 2, 1.0, EL_SPAN / 2, sg);
  for (const rx of [3.3, 4.7]) box(.08, .12, EL_SPAN, railM, rx, 1.14, EL_SPAN / 2, sg, false);
  elSpans.push(sg);
}
export function elReset() { elCols.forEach(c => { c.rotation.set(0, 0, 0); c.position.y = 0; }); elSpans.forEach(s => { s.rotation.set(0, 0, 0); s.position.y = EL_Y; }); }
// the bend: columns near zc lean away from the wave, the deck sags (amt 0..1)
export function elBend(zc, amt) {
  elReset();
  elCols.forEach(c => { const d = c.position.z - zc; const k = Math.exp(-d * d / 60) * amt; c.rotation.x = k * .45; c.rotation.z = -k * .18; c.position.y = -k * .5; });
  elSpans.forEach(s => { const d = s.position.z + EL_SPAN / 2 - zc; const k = Math.exp(-d * d / 70) * amt; s.position.y = EL_Y - k * 1.8; s.rotation.x = (d < 0 ? -1 : 1) * k * .22; s.rotation.z = -k * .08; });
}
// the train: two wooden-and-steel el cars, olive green, windows with passengers
const carC = (() => { const c = P.cv(1024, 256), x = c.getContext('2d'), R = mulberry(41); x.fillStyle = '#3e5a3a'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#2e4a2e'; x.fillRect(0, 190, 1024, 66); x.fillStyle = '#d9b04a'; x.fillRect(0, 186, 1024, 6);
  for (let i = 0; i < 9; i++) { const wx = 40 + i * 108; x.fillStyle = '#f0e6d0'; x.fillRect(wx - 6, 50, 82, 110); x.fillStyle = '#2a3440'; x.fillRect(wx, 56, 70, 98); if (R() < .8) { const sk = ['#f2d0ae', '#e8b890', '#c99470'][Math.floor(R() * 3)]; x.fillStyle = sk; x.beginPath(); x.arc(wx + 35, 112, 20, 0, TAU); x.fill(); x.fillStyle = ['#3a3028', '#2a2a30', '#5a4a38'][Math.floor(R() * 3)]; x.fillRect(wx + 12, 84, 46, 14); x.fillRect(wx + 20, 70, 30, 16); x.fillRect(wx + 10, 132, 50, 22); } x.fillStyle = 'rgba(200,220,240,.2)'; x.beginPath(); x.moveTo(wx, 56); x.lineTo(wx + 34, 56); x.lineTo(wx, 110); x.fill(); }
  x.font = '34px "Lilita One"'; x.textAlign = 'center'; x.fillStyle = '#d9b04a'; x.fillText('BOSTON ELEVATED RAILWAY', 512, 226); return c; })();
const TRAIN = new THREE.Group(); EL.add(TRAIN);
{ const carM = new THREE.MeshStandardMaterial({ map: tex(carC), roughness: .7 }), endM = mat('#34503a'), roofCar = mat('#2a2a28');
  for (let k = 0; k < 2; k++) { const cg = new THREE.Group(); cg.position.set(4.0, EL_Y + 1.25, -k * 13.6); TRAIN.add(cg);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 13), [carM, carM, roofCar, roofCar, endM, endM]); body.position.y = 1.5; body.castShadow = true; cg.add(body);
    const rf = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 13, 16, 1, false, -Math.PI / 2, Math.PI), roofCar); rf.rotation.x = Math.PI / 2; rf.scale.set(1, 1, .3); rf.position.y = 2.8; rf.rotation.z = 0; cg.add(rf);
    for (const z of [-4.5, 4.5]) box(2.2, .5, 2.2, ironM2, 0, .2, z, cg);
    if (k === 0) { const hl = new THREE.Mesh(new THREE.CircleGeometry(.2, 16), new THREE.MeshStandardMaterial({ color: '#fff4d0', emissive: '#ffe0a0', emissiveIntensity: 1.5 })); hl.position.set(0, 2.2, 6.52); cg.add(hl); }
  } }

// ---------- the firehouse (left side, z -24..-14): brick, an arched engine door, ENGINE 31; it pivots on its back edge to be knocked off its foundation ----------
const FIRE = new THREE.Group(); FIRE.position.set(-WALK - 8, 0, -19); STREET.add(FIRE);
let fireSignC;
{ const fw = 10, fh = 9, fd = 8, S = 56, c = P.cv(fw * S, fh * S), x = c.getContext('2d');
  x.drawImage(brickC(611, '#9a3a2a', fw * S, fh * S), 0, 0);
  P.card(x, P.cutPoly([[0, 0], [fw * S, 0], [fw * S, S * .8], [0, S * .8]], 612, 6, 1.5), '#e8dcc0', { lw: 5 });
  x.font = `${S * 1.0}px "Lilita One"`; x.textAlign = 'center'; x.textBaseline = 'middle';
  P.card(x, P.cutPoly([[S * 1.5, S * 1.3], [fw * S - S * 1.5, S * 1.3], [fw * S - S * 1.5, S * 2.6], [S * 1.5, S * 2.6]], 613, 4, 1), '#e8dcc0', { lw: 5 });
  x.fillStyle = '#8a1e18'; x.fillText('ENGINE 31', fw * S / 2, S * 1.98);
  for (const wx of [S * 1.6, fw * S - S * 2.8]) { P.card(x, P.cutPoly([[wx, S * 3.0], [wx + S * 1.2, S * 3.0], [wx + S * 1.2, S * 4.8], [wx, S * 4.8]], 614 + wx, 2, 1), '#f0e6d0', { lw: 4 }); x.fillStyle = '#2a3442'; x.fillRect(wx + 7, S * 3.0 + 7, S * 1.2 - 14, S * 1.8 - 14); }
  const dw = S * 4.4, dx = fw * S / 2 - dw / 2, dy = S * 4.0;
  x.fillStyle = '#e8dcc0'; x.beginPath(); x.moveTo(dx - 14, fh * S); x.lineTo(dx - 14, dy + dw / 2); x.arc(fw * S / 2, dy + dw / 2, dw / 2 + 14, Math.PI, 0); x.lineTo(dx + dw + 14, fh * S); x.fill();
  x.fillStyle = '#8a1e18'; x.beginPath(); x.moveTo(dx, fh * S); x.lineTo(dx, dy + dw / 2); x.arc(fw * S / 2, dy + dw / 2, dw / 2, Math.PI, 0); x.lineTo(dx + dw, fh * S); x.fill();
  x.strokeStyle = P.INK; x.lineWidth = 6; x.stroke(); x.beginPath(); x.moveTo(fw * S / 2, dy); x.lineTo(fw * S / 2, fh * S); x.stroke();
  x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 4; for (const k of [.25, .75]) { x.strokeRect(dx + dw * k - S * .7, dy + S * 1.6, S * 1.4, S * 2.2); }
  x.fillStyle = '#d9b04a'; for (const k of [.4, .6]) { x.beginPath(); x.arc(dx + dw * k, dy + S * 3.0, 8, 0, TAU); x.fill(); }
  fireSignC = c;
  const fm = new THREE.MeshStandardMaterial({ map: tex(c), roughness: .9 }), sideM = new THREE.MeshStandardMaterial({ map: tex(brickC(615, '#9a3a2a'), [1, 1]), roughness: .95 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(fd, fh, fw), [fm, sideM, mat('#3a3430'), sideM, sideM, sideM]); b.position.set(fd / 2, fh / 2, 0); b.castShadow = true; b.receiveShadow = true; FIRE.add(b);
  // the bell tower on the roof
  const bt = box(1.6, 2.2, 1.6, mat('#e8dcc0'), fd - 1.2, fh + 1.1, 0, FIRE); const bell = new THREE.Mesh(new THREE.CylinderGeometry(.25, .45, .6, 12, 1, true), mat('#c9a35a', { metalness: .8, roughness: .3, side: THREE.DoubleSide })); bell.position.set(fd - 1.2, fh + 1.0, 0); FIRE.add(bell); box(2, .2, 2, mat('#3a3430'), fd - 1.2, fh + 2.3, 0, FIRE);
  // the foundation (stays put) shows a gap when the building slides
  const fnd = box(fd + .2, .5, fw + .2, mat('#8a847a'), -WALK - 8 + fd / 2, .25, -19, STREET); FIRE.userData.found = fnd;
}
export function fireKnock(amt) { FIRE.position.set(-WALK - 8 - amt * 2.2, -amt * .3, -19); FIRE.rotation.set(0, amt * .1, amt * .36); }

// the thermometer on the barber's wall (left side, z 0): an enamel sign, °F scale, the red column rises with the warm day
let thermoC, thermoT;
{ thermoC = P.cv(256, 768); thermoT = tex(thermoC);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.55, 1.65), new THREE.MeshStandardMaterial({ map: thermoT, roughness: .6, alphaTest: .5 })); m.rotation.y = Math.PI / 2; m.position.set(-WALK + .03, 1.75, 1.2); m.castShadow = true; STREET.add(m); STREET.userData.thermo = m; }
export function thermo(F) {
  const x = thermoC.getContext('2d'); x.clearRect(0, 0, 256, 768);
  P.card(x, P.cutPoly([[20, 20], [236, 20], [236, 748], [20, 748]], 9, 4, 1.5), '#f2ead6', { lw: 8 });
  x.fillStyle = '#1e4a7a'; x.fillRect(36, 36, 184, 70); x.font = '44px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f2ead6'; x.fillText('°F', 128, 72);
  const y0 = 650, y1 = 140, val = y => y0 - (y + 10) / 60 * (y0 - y1);
  x.fillStyle = '#e8e4dc'; x.fillRect(110, y1 - 10, 36, y0 - y1 + 30); x.strokeStyle = P.INK; x.lineWidth = 5; x.strokeRect(110, y1 - 10, 36, y0 - y1 + 30);
  x.fillStyle = '#d42a1e'; const yy = val(F); x.fillRect(116, yy, 24, y0 - yy + 20); x.beginPath(); x.arc(128, 690, 40, 0, TAU); x.fill(); x.lineWidth = 6; x.stroke();
  x.font = '30px "Lilita One"'; x.fillStyle = P.INK; x.textAlign = 'right';
  for (let d = -10; d <= 50; d += 10) { const y = val(d); x.fillRect(150, y - 2, 24, 4); x.fillText(String(d), 100, y); }
  thermoT.needsUpdate = true;
}

// ---------- the tank (right, in the yard): 27 m across, 15 m tall, riveted steel panels painted brown, streaked with leaks ----------
const TANK = new THREE.Group(); TANK.position.set(24, 0, -48); STREET.add(TANK);
const TR = 13.5, TH = 15, NP = 16;
function tankPanelC(seed) {
  const w = 512, h = 1024, c = P.cv(w, h), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = '#5e3e26'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${R() < .5 ? '30,18,10' : '140,100,70'},${R() * .12})`; x.beginPath(); x.ellipse(R() * w, R() * h, 8 + R() * 50, 6 + R() * 30, 0, 0, TAU); x.fill(); }
  // fresh brown paint slapped over old leaks (slightly different brown, brush edges)
  for (let i = 0; i < 5; i++) { const px = R() * w, py = R() * h, pw = 60 + R() * 120, ph = 80 + R() * 200; x.fillStyle = shadeHex('#6a4428', .9 + R() * .2); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 10; k++) x.lineTo(px + (k % 2 ? pw : pw * .9) * (k / 9), py + (R() - .5) * 14); x.lineTo(px + pw, py + ph); x.lineTo(px, py + ph); x.fill(); }
  // leak streaks: dark glossy runs from the seams
  const seams = []; for (let k = 1; k < 8; k++) seams.push(k * h / 8);
  for (let i = 0; i < 9; i++) { const sx = R() * w, sy = seams[Math.floor(R() * seams.length)], l = 40 + R() * 260; const g = x.createLinearGradient(0, sy, 0, sy + l); g.addColorStop(0, 'rgba(26,12,4,.9)'); g.addColorStop(1, 'rgba(26,12,4,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(sx - 5, sy); x.quadraticCurveTo(sx - 8, sy + l * .6, sx, sy + l); x.quadraticCurveTo(sx + 8, sy + l * .6, sx + 5, sy); x.fill(); x.fillStyle = 'rgba(255,220,180,.25)'; x.fillRect(sx - 1, sy + 4, 2, l * .5); }
  // horizontal seams with a double row of rivets, vertical seams at both edges
  for (const sy of seams) { x.fillStyle = 'rgba(20,12,6,.6)'; x.fillRect(0, sy - 2, w, 4); x.fillStyle = 'rgba(255,220,180,.15)'; x.fillRect(0, sy + 2, w, 2); for (let i = 0; i < w; i += 14) for (const dy of [-9, 9]) { x.fillStyle = '#3a2416'; x.beginPath(); x.arc(i + 7, sy + dy, 3.4, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,220,180,.35)'; x.beginPath(); x.arc(i + 6, sy + dy - 1, 1.4, 0, TAU); x.fill(); } }
  for (const sx of [6, w - 6]) { x.fillStyle = 'rgba(20,12,6,.6)'; x.fillRect(sx - 2, 0, 4, h); for (let i = 0; i < h; i += 14) { x.fillStyle = '#3a2416'; x.beginPath(); x.arc(sx + (sx < 20 ? 8 : -8), i + 7, 3.4, 0, TAU); x.fill(); } }
  return c;
}
const panelMs = [0, 1, 2, 3].map(i => new THREE.MeshStandardMaterial({ map: tex(tankPanelC(500 + i)), roughness: .62, metalness: .15, side: THREE.DoubleSide }));
const tankPanels = [];
for (let i = 0; i < NP; i++) {
  const mid = (i + .5) / NP * TAU, half = TAU / NP / 2;
  const g = new THREE.CylinderGeometry(TR, TR, TH, 8, 6, true, mid - half, half * 2);
  g.rotateY(-mid); g.translate(0, TH / 2, -TR);
  const m = new THREE.Mesh(g, panelMs[i % 4]); m.castShadow = true; m.receiveShadow = true;
  const pv = new THREE.Group(); pv.position.set(TR * Math.sin(mid), 0, TR * Math.cos(mid)); pv.rotation.order = 'YXZ'; pv.rotation.y = mid; pv.add(m); TANK.add(pv);
  tankPanels.push({ pv, mid });
}
const tankRoof = new THREE.Group(); TANK.add(tankRoof);
{ const r = new THREE.Mesh(new THREE.ConeGeometry(TR + .15, 2.4, 64, 1, true), new THREE.MeshStandardMaterial({ color: '#4a3020', roughness: .7, side: THREE.FrontSide })); r.position.y = TH + 1.2; r.castShadow = true; tankRoof.add(r);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(TR + .05, .12, 6, 64), mat('#3a2416')); rim.rotation.x = Math.PI / 2; rim.position.y = TH; tankRoof.add(rim);
  const hatch = box(1.2, .5, 1.2, mat('#3a2416'), 0, TH + 2.5, 0, tankRoof);
  const ribM = mat('#2a1a10'); for (let k = 0; k < 8; k++) { const rb = box(TR * 2, .12, .25, ribM, 0, TH + .1, 0, tankRoof); rb.rotation.y = k * Math.PI / 8; } }
// the company's name in white letters across the street side
{ const c = P.cv(1024, 160), x = c.getContext('2d'); x.font = '120px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(240,232,214,.85)'; x.fillText('PURITY DISTILLING CO.', 512, 84);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(TR + .03, TR + .03, 2, 48, 1, true, -Math.PI / 2 - .5, 1.0), new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, roughness: .7, side: THREE.FrontSide, depthWrite: false }));
  m.position.y = TH - 2.2; TANK.add(m); TANK.userData.name = m; }
// the molasses inside (seen when the panels fly open)
const PM = new THREE.PMREMGenerator(renderer); const ENV = PM.fromScene(new RoomEnvironment(), .04).texture;
export const molM = new THREE.MeshPhysicalMaterial({ color: '#240e03', roughness: .2, metalness: 0, clearcoat: .9, clearcoatRoughness: .12, envMap: ENV, envMapIntensity: .32, side: THREE.DoubleSide, sheen: .3, sheenRoughness: .5, sheenColor: new THREE.Color('#8a3a0c') });
const under = new THREE.Mesh(new THREE.CircleGeometry(TR + .1, 64), new THREE.MeshStandardMaterial({ color: "#2a1206", roughness: .3, side: THREE.DoubleSide })); under.rotation.x = Math.PI / 2; under.position.y = TH + .02; tankRoof.add(under);   // the underside, coated in molasses: a dripping lid, not a clean grey disc
const tankCore = new THREE.Mesh(new THREE.CylinderGeometry(TR - .1, TR - .1, TH - .3, 48), molM); tankCore.position.y = (TH - .3) / 2; TANK.add(tankCore); tankCore.visible = false;
// the hero seam facing the street (panels 11|12 meet at theta = 3pi/2, the point (10.5, y, -48) in street space): 3D rivets that can pop
const SEAM = v(24 - TR, 0, -48);
const rivG = new THREE.SphereGeometry(.045, 10, 6, 0, TAU, 0, Math.PI / 2); rivG.rotateZ(Math.PI / 2);
const rivM = mat('#3a2416', { roughness: .35, metalness: .5 });
export const RIVETS = [];
for (let i = 0; i < 46; i++) for (const dz of [-.11, .11]) { const m = new THREE.Mesh(rivG, rivM); m.position.set(SEAM.x - .01, .5 + i * .14, SEAM.z + dz); m.castShadow = true; STREET.add(m); RIVETS.push({ m, base: m.position.clone(), i }); }
// the hero leak decal and the paint patch that covers it (panel 11, beside the seam, 1.2..3.4 m up)
const leakC = (() => {   // weeping molasses: several runs of different widths from the seam, wobbly edges, a teardrop bead at each tip, soft broken sheen
  const c = P.cv(256, 512), x = c.getContext('2d'), R = mulberry(31);
  for (const bx of [70, 96, 128, 168, 196]) { const g = x.createRadialGradient(bx, 18, 1, bx, 18, 30); g.addColorStop(0, 'rgba(30,11,3,.9)'); g.addColorStop(1, 'rgba(30,11,3,0)'); x.fillStyle = g; x.fillRect(bx - 32, 0, 64, 52); }   // wet blotches where it seeps out
  for (const [cx, w, len, dr] of [[128, 26, 470, 10], [96, 12, 300, -6], [168, 15, 380, 8], [70, 7, 170, -3], [196, 8, 230, 5]]) {
    const pts = []; for (let k = 0; k <= 24; k++) { const yy = k / 24 * len; pts.push([cx + dr * (yy / len) ** 2 + Math.sin(yy * .03 + cx) * 3, yy, w * (.75 + .25 * Math.sin(yy * .05 + cx)) * (1 - .35 * yy / len)]); }
    x.fillStyle = 'rgba(36,13,3,.97)'; x.beginPath(); pts.forEach(([px, py, pw], k) => k ? x.lineTo(px - pw / 2, py) : x.moveTo(px - pw / 2, py));
    for (let k = pts.length - 1; k >= 0; k--) x.lineTo(pts[k][0] + pts[k][2] / 2, pts[k][1]); x.fill();
    const [tx, ty, tw] = pts[pts.length - 1], br = tw * .85 + 3;   // the bead at the tip, heavy and round
    x.beginPath(); x.ellipse(tx, ty + br * .4, br, br * 1.25, 0, 0, TAU); x.fill();
    x.lineCap = 'round';   // soft sheen down the left of each run, broken into wet glints
    for (let k = 1; k < pts.length - 1; k++) { if (R() < .35) continue; const [px, py, pw] = pts[k], [qx, qy] = pts[k + 1]; x.strokeStyle = `rgba(190,95,35,${.25 + R() * .25})`; x.lineWidth = Math.max(1.5, pw * .28); x.beginPath(); x.moveTo(px - pw * .18, py); x.lineTo(qx - pw * .18, qy); x.stroke(); }
    const rg = x.createRadialGradient(tx - br * .35, ty, 1, tx, ty + br * .4, br); rg.addColorStop(0, 'rgba(255,215,165,.8)'); rg.addColorStop(.3, 'rgba(140,60,16,.6)'); rg.addColorStop(1, 'rgba(36,13,3,0)'); x.fillStyle = rg; x.beginPath(); x.arc(tx, ty + br * .4, br, 0, TAU); x.fill();
  }
  x.globalCompositeOperation = 'destination-in'; const fm = x.createLinearGradient(0, 0, 0, 44); fm.addColorStop(0, 'rgba(0,0,0,0)'); fm.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = fm; x.fillRect(0, 0, 256, 512); x.globalCompositeOperation = 'source-over';   // feather the top: no hard edge
  return c; })();
export const leak = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.9), new THREE.MeshPhysicalMaterial({ map: tex(leakC), transparent: true, roughness: .12, clearcoat: 1, envMap: ENV, envMapIntensity: 1, depthWrite: false }));
leak.rotation.y = -Math.PI / 2; leak.position.set(SEAM.x - .03, 1.8, SEAM.z - .8); STREET.add(leak);
const patchC = (() => { const c = P.cv(256, 512), x = c.getContext('2d'), R = mulberry(4); x.fillStyle = '#5a3820'; x.beginPath(); x.moveTo(10, 30); for (let k = 0; k <= 12; k++) x.lineTo(10 + k * 19.5, 20 + R() * 20); x.lineTo(250, 490); for (let k = 12; k >= 0; k--) x.lineTo(10 + k * 19.5, 470 + R() * 30); x.fill(); x.strokeStyle = 'rgba(40,24,12,.14)'; x.lineWidth = 3; for (let i = 0; i < 30; i++) { const yy = 30 + i * 15; x.beginPath(); x.moveTo(14, yy); x.lineTo(244, yy + (R() - .5) * 8); x.stroke(); } return c; })();
export const patchPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.1), new THREE.MeshStandardMaterial({ map: tex(patchC), transparent: true, roughness: .35, depthWrite: false }));
patchPlane.rotation.y = -Math.PI / 2; patchPlane.position.set(SEAM.x - .04, 1.75, SEAM.z - .8); STREET.add(patchPlane);
patchPlane.userData.reveal = { value: 1 };
patchPlane.material.onBeforeCompile = sh => { sh.uniforms.reveal = patchPlane.userData.reveal; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float reveal;\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\n if (vMapUv.y < 1.0 - reveal) discard;'); };
export function tankReset() { tankPanels.forEach(p => { p.pv.rotation.x = 0; p.pv.rotation.z = 0; p.pv.visible = true; }); tankRoof.position.set(0, 0, 0); tankRoof.rotation.set(0, 0, 0); tankCore.visible = false; TANK.userData.name.visible = true; RIVETS.forEach(r => { r.m.position.copy(r.base); r.m.rotation.set(0, 0, 0); r.m.visible = true; }); }
// the burst: panels peel outward from the street-facing side first, the roof lifts and drops in, the molasses inside shows
export function tankBurst(u) {
  tankReset(); if (u <= 0) return;
  tankCore.visible = true; TANK.userData.name.visible = u < .2;
  tankPanels.forEach((p, i) => { const facing = Math.cos(p.mid - Math.PI * 1.5), d = Math.max(0, u * 1.6 - (1 - facing) * .5); p.pv.rotation.x = Math.min(1.45, d * d * 1.6); p.pv.rotation.z = (i % 2 ? 1 : -1) * Math.min(.3, d * .3); });
  { const e = Math.min(1, u * 1.6), tum = e * e * (3 - 2 * e);   // the lid blows off and tumbles about its own centre (pivot at the cone's middle), then falls in
    tankRoof.rotation.set(tum * 1.15, tum * .5, -tum * .75); const P0 = new THREE.Vector3(0, TH + 1.2, 0), off = P0.clone().sub(P0.clone().applyEuler(tankRoof.rotation));
    tankRoof.position.set(off.x + tum * 3, off.y + Math.sin(e * Math.PI) * 5 - (u < .5 ? 0 : ((u - .5) / .5) ** 1.5) * 18, off.z + tum * 2); }
  tankCore.scale.set(1 + u * .25, Math.max(.05, 1 - u * 1.1), 1 + u * .25); tankCore.position.y = (TH - .3) / 2 * tankCore.scale.y;
  RIVETS.forEach(r => r.m.visible = false);
}

// ---------- the molasses wave: a glossy rolling front with a curling crest, swept across the street, lumps animated ----------
const PROF = new THREE.CatmullRomCurve3([[.9, 0], [.15, 1.4], [-.25, 3.2], [.05, 5.0], [.9, 6.1], [1.8, 6.5], [2.5, 6.3], [2.75, 5.6], [2.6, 6.9], [1.6, 7.7], [-.5, 7.6], [-3.5, 6.8], [-8, 5.6], [-15, 4.4], [-28, 3.4], [-50, 2.7], [-90, 2.3]].map(([z, y]) => v(0, y, z)), false, 'catmullrom', .5);
const NU = 72, NS = 120, PS = PROF.getSpacedPoints(NS - 1);
const PN = PS.map((p, i) => { const a = PS[Math.max(0, i - 1)], b = PS[Math.min(NS - 1, i + 1)], tz = b.z - a.z, ty = b.y - a.y, l = Math.hypot(tz, ty) || 1; return [ty / l, -tz / l]; });
const waveG = new THREE.BufferGeometry();
{ const pos = new Float32Array(NU * NS * 3), idx = []; for (let u = 0; u < NU - 1; u++) for (let s = 0; s < NS - 1; s++) { const a = u * NS + s, b = a + NS; idx.push(a, b, a + 1, b, b + 1, a + 1); } waveG.setAttribute('position', new THREE.BufferAttribute(pos, 3)); waveG.setIndex(idx); }
export const WAVE = new THREE.Mesh(waveG, molM); WAVE.castShadow = true; WAVE.receiveShadow = true; WAVE.frustumCulled = false; scene.add(WAVE);
// o: { h: height scale (1 = 7.6 m crest), w: half width (m), curl: crest strength, rough }
export function waveSet(t, o = {}) {
  const h = o.h ?? 1, hw = o.w ?? 12, rough = o.rough ?? 1, pos = waveG.attributes.position.array;
  for (let u = 0; u < NU; u++) {
    const xu = -1 + 2 * u / (NU - 1), x = xu * hw, ax = Math.abs(xu), taper = ax < .62 ? 1 : Math.sqrt(Math.max(0, 1 - ((ax - .62) / .38) ** 2)), hx = h * (1 - .18 * xu * xu) * (1 + .07 * Math.sin(x * .45 + t * 1.7)) * taper;
    const lead = 1.6 * Math.cos(xu * 1.4) + .5 * Math.sin(x * .7 + t * 2.3) - 1.2 * xu * xu;
    for (let s = 0; s < NS; s++) {
      const p = PS[s], n = PN[s], k = (u * NS + s) * 3, front = s < 50 ? 1 : Math.exp(-(s - 50) / 18);
      const lump = rough * (.3 * Math.sin(x * .55 + s * .22 + t * 3.1) * Math.sin(x * .23 - s * .11 + t * 1.3) + .16 * Math.sin(x * 1.45 - s * .5 - t * 4.7) + .07 * Math.sin(x * 3.7 + s * 1.1 + t * 7.9)) * (.35 + front);
      pos[k] = x; pos[k + 1] = Math.max(0, p.y * hx + n[1] * lump * hx); pos[k + 2] = p.z * (o.len ?? 1) + lead * front + n[0] * lump;
    }
  }
  waveG.attributes.position.needsUpdate = true; waveG.computeVertexNormals(); waveG.computeBoundingSphere();
}
// splash: glossy droplets thrown forward off the crest (instanced)
const DROPS = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 10, 8), molM, 260); DROPS.frustumCulled = false; scene.add(DROPS);
const dm4 = new THREE.Matrix4(), dq = new THREE.Quaternion(), dsv = new THREE.Vector3(), dpv = new THREE.Vector3();
export function dropsSet(t, on = 1, o = {}) {
  DROPS.visible = on > 0; if (!on) return; const hw = o.w ?? 12, h = o.h ?? 1, R = mulberry(5);
  for (let i = 0; i < 260; i++) {
    const per = .9 + R() * .7, ph = R(), xu = R() * 2 - 1, sp = 4 + R() * 6, up = 3 + R() * 5, sz = .4 + R() * 1.6, sd = R();
    const k = ((t / per + ph) % 1), tt = k * per;
    const x0 = xu * hw, y0 = 6.4 * h * (1 - .22 * xu * xu) + (sd - .5) * 1.5, z0 = 2.2;
    dpv.set(x0 + (R() - .5) * 2 * tt, Math.max(0, y0 + up * tt - 9.8 * tt * tt), z0 + sp * tt);
    const st = (1 - k * .5) * sz * on; dsv.set(st, st * (1 + tt * 1.5), st);
    dq.setFromEuler(new THREE.Euler(tt * 3, 0, 0));
    WAVE.updateMatrixWorld(); dpv.applyMatrix4(WAVE.matrixWorld);
    dm4.compose(dpv, dq, dsv); DROPS.setMatrixAt(i, dm4);
  }
  DROPS.instanceMatrix.needsUpdate = true;
}
// the flood left behind: a glossy sheet over the street behind the wave (or the whole street at night, waist-deep)
const floodG = new THREE.PlaneGeometry(40, 160, 60, 160); floodG.rotateX(-Math.PI / 2); floodG.translate(0, 0, -80);
const floodBase = floodG.attributes.position.array.slice();
export const FLOOD = new THREE.Mesh(floodG, molM); FLOOD.receiveShadow = true; FLOOD.frustumCulled = false; scene.add(FLOOD);
export function floodSet(t, y, amp = .05, speed = 1) {
  FLOOD.position.y = y; const p = floodG.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) { const x = floodBase[i], z = floodBase[i + 2]; p[i + 1] = amp * (Math.sin(x * .9 + t * 1.3 * speed + z * .3) + .6 * Math.sin(x * 2.3 - z * 1.1 + t * 2.1 * speed) + .3 * Math.sin(z * 3.1 + t * 3 * speed)); }
  floodG.attributes.position.needsUpdate = true; floodG.computeVertexNormals();
}

// ---------- the courtroom (COURT): panelled walls, the bench, the flag, a tall window ----------
const COURT = v(0, 0, 400), courtG = new THREE.Group(); courtG.position.copy(COURT); scene.add(courtG);
{ const panelC = (() => { const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(7); x.fillStyle = '#5a3420'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) { const px = 24 + i * 256, py = 24 + k * 256; x.fillStyle = '#6a3e26'; x.fillRect(px, py, 208, 208); x.strokeStyle = 'rgba(20,10,4,.6)'; x.lineWidth = 6; x.strokeRect(px, py, 208, 208); x.strokeStyle = 'rgba(255,220,180,.18)'; x.lineWidth = 3; x.strokeRect(px + 10, py + 10, 188, 188); for (let g = 0; g < 14; g++) { x.strokeStyle = `rgba(30,15,6,${R() * .25})`; x.beginPath(); x.moveTo(px + 10, py + 14 + g * 14); x.bezierCurveTo(px + 80, py + 10 + g * 14 + R() * 8, px + 140, py + 18 + g * 14, px + 198, py + 14 + g * 14); x.stroke(); } } return c; })();
  const wallM = new THREE.MeshStandardMaterial({ map: tex(panelC, [6, 2]), roughness: .8 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 7), wallM); wall.position.set(0, 3.5, -4); wall.receiveShadow = true; courtG.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ map: tex(plankTex('#6a4a30', 17, 20), [3, 2]), roughness: .85 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; courtG.add(floor);
  const benchC = (() => { const c = P.cv(1024, 320), x = c.getContext('2d'); x.drawImage(panelC, 0, 0, 512, 320); x.drawImage(panelC, 512, 0, 512, 320); P.card(x, P.cutPoly([[0, 0], [1024, 0], [1024, 40], [0, 40]], 3, 6, 1), '#3a2214', { lw: 5 }); return c; })();
  const bench = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.5, 1.2), [mat('#4a2a18'), mat('#4a2a18'), mat('#3a2214'), mat('#3a2214'), new THREE.MeshStandardMaterial({ map: tex(benchC), roughness: .7 }), mat('#4a2a18')]); bench.position.set(0, .75, -2.2); bench.castShadow = true; bench.receiveShadow = true; courtG.add(bench);
  box(5, .25, 2.2, mat('#3a2214'), 0, .12, -2.9, courtG);
  // the seal of the Commonwealth on the wall, and a 48-star flag on a pole
  const sealC = (() => { const c = P.cv(512, 512), x = c.getContext('2d'); P.card(x, P.cutEllipse(256, 256, 236, 236, 4, 60, .004), '#c9a35a', { lw: 8 }); P.card(x, P.cutEllipse(256, 256, 190, 190, 5, 60, .004), '#1e3a6a', { lw: 6 }); x.font = '60px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#c9a35a'; x.fillText('SUPERIOR', 256, 210); x.fillText('COURT', 256, 280); x.font = '34px "Lilita One"'; x.fillText('MASSACHUSETTS', 256, 340); return c; })();
  const seal = cardFlat(sealC, 1.6, 1.6, v(0, 4.3, -3.95), courtG);
  const flagC = (() => { const c = P.cv(380, 240), x = c.getContext('2d'); for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#f4f0e4' : '#b3261e'; x.fillRect(0, i * 240 / 13, 380, 240 / 13 + 1); } x.fillStyle = '#1e2a52'; x.fillRect(0, 0, 160, 130); x.fillStyle = '#f4f0e4'; for (let r = 0; r < 6; r++) for (let k = 0; k < 8; k++) { x.beginPath(); x.arc(12 + k * 19, 12 + r * 21, 3.5, 0, TAU); x.fill(); } return c; })();
  const fl = cardFlat(flagC, 1.5, .95, v(2.9, 2.2, -3.6), courtG); fl.rotation.y = -.3; const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 3.4, 8), mat('#c9a35a', { metalness: .8, roughness: .3 })); pole.position.set(2.15, 1.7, -3.4); courtG.add(pole);
  // a tall window with a shaft of light
  const winC = (() => { const c = P.cv(256, 512), x = c.getContext('2d'); x.fillStyle = '#f0e6d0'; x.fillRect(0, 0, 256, 512); x.fillStyle = '#c8dcf0'; for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) x.fillRect(14 + k * 120, 14 + r * 122, 108, 108); return c; })();
  const win = cardFlat(winC, 1.3, 2.6, v(-4.2, 2.2, -3.95), courtG); win.material.emissive = new THREE.Color('#c8dcf0'); win.material.emissiveIntensity = .5;
  shaft(COURT.clone().add(v(-4.2, 4.8, -3.6)), 1.4, 7, .65, -.35, '#ffe8c0', .22, scene);
  lamp(v(-2.4, 3.0, -3.6), courtG, 3); lamp(v(2.4, 3.0, -3.6), courtG, 3);
}

// ---------- sky and moods ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, clouds: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `varying vec3 vD; uniform vec3 top, hor, glow, sunDir; uniform float clouds;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    void main(){ float y = max(vD.y, 0.); vec3 c = mix(hor, top, pow(y, .55));
      float s = max(dot(vD, normalize(sunDir)), 0.); c += glow * pow(s, 8.) * .6 + glow * pow(s, 300.) * 1.2;
      if (clouds > 0.) { vec2 q = vD.xz / max(vD.y + .12, .05) * 1.4; float cl = n(q) * .6 + n(q * 2.3) * .3 + n(q * 5.1) * .1; cl = smoothstep(.52, .75, cl) * smoothstep(0., .25, vD.y); c = mix(c, mix(vec3(1.), hor, .25), cl * clouds); }
      gl_FragColor = vec4(c, 1.); }`
}));
scene.add(sky);
const hemi = new THREE.HemisphereLight('#bcd3ff', '#3a3324', 1); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff', 3); key.castShadow = true;
key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 220 });
key.shadow.bias = -.0005; key.shadow.normalBias = .03; key.shadow.radius = 2;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#9ab0d0', 0); fill.position.set(-2, 3, 8); scene.add(fill);
const MOODS = {
  // a clear January noon on the waterfront: low winter sun, cold blue shadows
  winter: { top: '#6a96c8', hor: '#e2e8ee', glow: '#fff2dc', clouds: .7, key: '#fff2e2', ki: 3.0, kp: [-9, 9, 11], hemi: '#d0dcf0', hg: '#6a6460', hi: 1.15, fog: '#d8dee6', fogD: .006, fill: .25, vig: .3, warm: .02, bloom: .12, sat: 1.0, con: .1, sh: .5 },
  // the strangely warm day: golden haze, the same sun higher
  warm:   { top: '#6a9ad0', hor: '#f2e6cc', glow: '#fff0c8', clouds: .5, key: '#ffeac4', ki: 3.5, kp: [-8, 12, 10], hemi: '#e0dcd0', hg: '#7a6a50', hi: 1.2, fog: '#ece0cc', fogD: .006, fill: .25, vig: .3, warm: .28, bloom: .16, sat: 1.06, con: .1, sh: .5 },
  // the disaster: the same noon, hard and contrasty
  chaos:  { top: '#5a7aa8', hor: '#d8d0c0', glow: '#fff0d0', clouds: .8, key: '#fff0dc', ki: 3.6, kp: [-8, 12, 10], hemi: '#c8ccd8', hg: '#5a4a3a', hi: 1.0, fog: '#cfc6b8', fogD: .008, fill: .2, vig: .42, warm: .15, bloom: .14, sat: 1.05, con: .16, sh: .5 },
  // trapped: drained of colour, heavy vignette
  hush:   { top: '#5a6a80', hor: '#b8b4ac', glow: '#e8e4dc', clouds: .8, key: '#e8e8f0', ki: 2.6, kp: [-8, 12, 10], hemi: '#a8b0c0', hg: '#3a3028', hi: .95, fog: '#a8a49c', fogD: .01, fill: .2, vig: .6, warm: .05, bloom: .1, sat: .72, con: .16, sh: .5 },
  // the rescue at night: moonlight, lanterns, the molasses gleaming
  night:  { top: '#0e1830', hor: '#34405e', glow: '#b8c8f0', clouds: .25, key: '#9ab2ec', ki: 2.4, kp: [8, 14, 6], hemi: '#6a7ab0', hg: '#3a2e20', hi: 1.25, fog: '#18213a', fogD: .022, fill: .15, vig: .55, warm: 0, bloom: .4, sat: .9, con: .14, sh: .35 },
  court:  { top: '#3a2a1a', hor: '#6a4a2a', glow: '#ffd8a0', clouds: 0, key: '#ffe0b0', ki: 2.4, kp: [6, 10, 7], hemi: '#d8c0a0', hg: '#4a3424', hi: 1.1, fog: '#2a1e14', fogD: .02, fill: .25, vig: .45, warm: .3, bloom: .2, sat: 1.0, con: .12, sh: .5 },
  // today, a hot July afternoon in the North End
  summer: { top: '#3a7ad8', hor: '#f2e8cc', glow: '#fff0c0', clouds: .45, key: '#fff2d4', ki: 4.0, kp: [-5, 16, 8], hemi: '#d8e4ff', hg: '#7a6a4a', hi: 1.3, fog: '#f2e4c4', fogD: .004, fill: .3, vig: .3, warm: .32, bloom: .22, sat: 1.12, con: .1, sh: .5 },
};
const cA = new THREE.Color(), cB = new THREE.Color();
const mixC = (a, b, u, out) => out.set(cA.set(a).lerp(cB.set(b), u));
scene.fog = new THREE.FogExp2('#fff', .01);
export function mood(a, b = a, u = 0, focus = v(0, 0, 0)) {
  const A = MOODS[a], B = MOODS[b];
  mixC(A.top, B.top, u, skyU.top.value); mixC(A.hor, B.hor, u, skyU.hor.value); mixC(A.glow, B.glow, u, skyU.glow.value); skyU.clouds.value = lerp(A.clouds, B.clouds, u);
  mixC(A.key, B.key, u, key.color); key.intensity = lerp(A.ki, B.ki, u);
  const kp = v(...A.kp).lerp(v(...B.kp), u); key.position.copy(focus).add(kp.multiplyScalar(4)); key.target.position.copy(focus); key.target.updateMatrixWorld();
  skyU.sunDir.value.copy(kp).normalize();
  mixC(A.hemi, B.hemi, u, hemi.color); mixC(A.hg, B.hg, u, hemi.groundColor); hemi.intensity = lerp(A.hi, B.hi, u);
  mixC(A.fog, B.fog, u, scene.fog.color); scene.fog.density = lerp(A.fogD, B.fogD, u);
  fill.intensity = lerp(A.fill, B.fill, u);
  const vg = post.vig.uniforms; vg.amt.value = lerp(A.vig, B.vig, u); vg.warm.value = lerp(A.warm, B.warm, u); vg.sat.value = lerp(A.sat, B.sat, u); vg.contrast.value = lerp(A.con, B.con, u);
  post.bloom.strength = lerp(A.bloom, B.bloom, u);
  const night = (a === 'night' ? 1 - u : 0) + (b === 'night' ? u : 0);
  nightLit.forEach(m => m.emissiveIntensity = night * .9);
  (STREET.userData.lamps || []).forEach(h => h.material.emissiveIntensity = night * 2.2);
  molM.envMapIntensity = lerp(.32, .1, night); molM.sheen = lerp(.3, .06, night);   // at night the white studio env would turn the grazing sheet milky: keep it black-glossy, lit only by moon and lanterns
}
// which era: 1919 (the el, the tank, snow) or today (summer trees, no el, no tank)
export function era(today, winter = true) { EL.visible = !today; TANK.visible = !today; WINTER.forEach(m => m.visible = !today && winter); SUMMER.forEach(m => m.visible = today); RIVETS.forEach(r => r.m.visible = !today); leak.visible = patchPlane.visible = !today; FIRE.visible = !today; FIRE.userData.found.visible = !today; STREET.userData.thermo.visible = !today; }

// ---------- captions: 1-3 words, key words in gold, chunky outlined type ----------
export function caption(words, keyIdx, y, times, t, cx = W / 2, maxW = .86, clear = true) {
  if (clear) ox.clearRect(0, 0, W, H);
  if (!words) return;
  let fs = Math.round(W * .105); ox.font = `${fs}px "Lilita One"`; ox.textBaseline = 'middle';
  let sp = fs * .28, ws = words.map(w => ox.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  if (tot > W * maxW) { const f = W * maxW / tot; fs = Math.floor(fs * f); ox.font = `${fs}px "Lilita One"`; sp = fs * .28; ws = words.map(w => ox.measureText(w).width); tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1); }
  let x = cx - tot / 2;
  words.forEach((w, i) => {
    const age = t - times[i];
    if (age >= 0) {
      const k = age < .08 ? .55 + age / .08 * .57 : 1 + .12 * Math.exp(-(age - .08) * 18) * Math.cos((age - .08) * 30);
      ox.save(); ox.translate(x + ws[i] / 2, y); ox.scale(k, k); ox.rotate((i % 2 ? 1 : -1) * .05 * Math.exp(-age * 12));
      ox.lineJoin = 'round'; ox.lineWidth = fs * .24; ox.strokeStyle = '#120d0a'; ox.strokeText(w, -ws[i] / 2, fs * .06);
      ox.lineWidth = fs * .17; ox.strokeText(w, -ws[i] / 2, 0);
      ox.fillStyle = (Array.isArray(keyIdx) ? keyIdx.includes(i) : i === keyIdx) ? '#ffcf3a' : '#fffaf0'; ox.fillText(w, -ws[i] / 2, 0);
      ox.restore();
    }
    x += ws[i] + sp;
  });
}

// ---------- the cast and the crowd ----------
import { CAST, HORSES } from './cast-specs.js';
export { CAST, HORSES };
// North End townsfolk of 1919, built from palettes (mostly working men; a few women in long coats and cloches)
export function crowdSpec(i, kind) {
  const Rr = mulberry(3000 + i * 17), pick = a => a[Math.floor(Rr() * a.length)];
  const skins = ['#f2d0ae', '#efc4a0', '#e8bd96', '#d8a880', '#f4d8bc', '#c99470', '#a8704a'];
  const hairs = ['#3a2a1e', '#5b3b22', '#2a1e18', '#8a8a88', '#1e1814', '#9a5226'];
  const k = kind || pick(['man', 'man', 'man', 'lady']);
  const s = { skin: pick(skins), hair: pick(hairs), seed: 400 + i * 7 };
  if (k === 'man') Object.assign(s, { kind: 'suit', main: pick(['#3e4c5a', '#6a5e50', '#5a4a3a', '#2a2a30', '#4a4038', '#4a5a4a', '#5a5048']), accent: pick(['#8a1e18', '#2a4a7a', '#3a5a3a', '#c8a050']), leg: 'trouser', shoe: '#1e1a16', hat: pick(['flatcap', 'flatcap', 'bowler']), hatCol: pick(['#5a5048', '#3a3a40', '#2a2622', '#6a5a48']), hairStyle: 'tufts', face: { moustache: Rr() < .45, freckles: Rr() < .2, wrinkles: Rr() < .3, bigNose: Rr() < .25, headW: .94 + Rr() * .1 } });
  else Object.assign(s, { kind: 'flapper', main: pick(['#5a3a4a', '#3a4a6a', '#4a3a2a', '#3a5a4a', '#6a4a3a']), skirt: pick(['#3a2a2a', '#2a2a3a', '#3a3a2a']), accent: pick(['#1e1a2a', '#3a1e2a', '#2a3a1e']), accent2: pick(['#f2e6d0', '#e8d8b8']), hairStyle: 'bob', hat: 'cloche', hatCol: pick(['#5a2a3a', '#2a3a52', '#4a3a2a', '#3a3a3a']), band: pick(['#e8d8b8', '#1e1a2a', '#c9a35a']), flower: pick(['#f2e6d0', '#e86a6a']), bareArm: false, leg: 'stocking', hose: '#4a3a32', shoe: '#1e1612', face: { lashes: true, headW: .94 + Rr() * .06 } });
  if (s.kind === 'suit') s.trouser = s.hose = shadeHex(s.main, .8);
  s.sleeve = s.main; s.dark = shadeHex(s.main, .7);
  return s;
}
export const ENG = { THREE, scene, camera, post, W, H, makeChar, makeHorse, walk, run, mood, era, caption, CAST, HORSES, crowdSpec, lampsSet, shafts, STREET, EL, EL_Y, TRAIN, elBend, elReset, FIRE, fireKnock, thermo, TANK, TR, TH, SEAM, tankBurst, tankReset, RIVETS, leak, patchPlane, WAVE, waveSet, dropsSet, FLOOD, floodSet, molM, COURT, courtG, v, card2, cardMesh, cardFlat, box, mat, barrel, crate, C, P, ox, tex, woodM, ironM2, mulberry };
document.fonts.load('96px "Lilita One"').then(() => document.fonts.ready).then(async () => {
  thermo(4);
  const [film, words] = await Promise.all([import('./film.js'), fetch('voice/words.json').then(r => r.json())]);
  const r = film.setup(ENG, words);
  window.render = r.render; window.DUR = r.DUR; window.EV = r.EV; r.render(+(Q.get('t0') || 0)); window.READY = true;
});
