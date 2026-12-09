// The Dead Jockey (Belmont Park, 1923): engine. Paper cut-out characters and horses in lit 3D sets (vertical 1080x1920):
// A. the racecourse (origin): turf straight, white rails, brush fences, the finish post, the grandstand and its crowd
// B. the stable (STABLE): plank stalls, hay, a window shaft, the weighing scale
// C. the paddock at dusk (PADDOCK): post-and-rail fence, an oak, the stall door with its nameplate
// D. the funeral in the rain (FUNERAL): a hillside of headstones, the coffin with his cap on it, umbrellas
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { mulberry, TAU } from '/core/lib.js';
import * as P from './paper.js';
import * as C from './cast.js';
import * as HS from './horse.js';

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

// ---------- A. the racecourse (origin). Horses run toward +x; the grandstand is behind the outer rail (z < 0) ----------
const TRACK = new THREE.Group(); scene.add(TRACK);
const RAIL_OUT = -6.5, RAIL_IN = 6.5, FINISH_X = 0;
const turfM = new THREE.MeshStandardMaterial({ map: tex(grassTex(11), [60, 6]), roughness: 1 });
{ const g = new THREE.Mesh(new THREE.PlaneGeometry(420, 60), turfM); g.rotation.x = -Math.PI / 2; g.position.set(0, 0, 0); g.receiveShadow = true; TRACK.add(g); }
// the infield beyond the inner rail and the lawn in front of the stands: unstriped
const lawnM = new THREE.MeshStandardMaterial({ map: tex(grassTex(12, '#6a9440', false), [40, 30]), roughness: 1 });
for (const [z, d] of [[RAIL_IN + 60, 120], [RAIL_OUT - 30.01, 48]]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(420, d), lawnM); g.rotation.x = -Math.PI / 2; g.position.set(0, .005, z - (z > 0 ? 0 : 0)); g.position.z = z > 0 ? RAIL_IN + .5 + d / 2 : RAIL_OUT - .5 - d / 2; g.receiveShadow = true; TRACK.add(g); }
// white rails: posts every 2.5 m and a rounded top rail, both sides, instanced
const whiteM = mat('#f4f1e8', { roughness: .6 });
for (const z of [RAIL_OUT, RAIL_IN]) {
  const n = 170, posts = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, 1.05, .1), whiteM, n), m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { m4.makeTranslation(-210 + i * 2.5, .525, z); posts.setMatrixAt(i, m4); }
  posts.castShadow = posts.receiveShadow = true; TRACK.add(posts);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 420, 10), whiteM); rail.rotation.z = Math.PI / 2; rail.position.set(0, 1.04, z + (z < 0 ? .04 : -.04)); rail.castShadow = true; TRACK.add(rail);
  const rail2 = new THREE.Mesh(new THREE.BoxGeometry(420, .08, .04), whiteM); rail2.position.set(0, .6, z); TRACK.add(rail2);
  if (z > 0) TRACK.userData.inner = [posts, rail, rail2];
}
// the finish post on the outer rail: a tall white pole with a red-and-white disc, a little judges' box opposite on the inner side
const FINISH = new THREE.Group(); FINISH.position.set(FINISH_X, 0, RAIL_OUT + .35); TRACK.add(FINISH);
{ const pole = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 4.6, 12), whiteM); pole.position.y = 2.3; pole.castShadow = true; FINISH.add(pole);
  const dc = P.cv(256, 256), dx = dc.getContext('2d'); dx.fillStyle = '#f4f1e8'; dx.beginPath(); dx.arc(128, 128, 124, 0, TAU); dx.fill(); dx.fillStyle = '#b3261e'; for (let i = 0; i < 4; i++) { dx.beginPath(); dx.moveTo(128, 128); dx.arc(128, 128, 120, i * Math.PI / 2, i * Math.PI / 2 + Math.PI / 4); dx.fill(); } dx.lineWidth = 8; dx.strokeStyle = P.INK; dx.beginPath(); dx.arc(128, 128, 120, 0, TAU); dx.stroke();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(.55, 32), new THREE.MeshStandardMaterial({ map: tex(dc), side: THREE.DoubleSide, roughness: .7 })); disc.position.set(0, 4.3, .12); disc.castShadow = true; FINISH.add(disc);
  // a finish line of whitewash across the turf
  const line = new THREE.Mesh(new THREE.PlaneGeometry(.18, RAIL_IN - RAIL_OUT), new THREE.MeshStandardMaterial({ color: '#f4f1e8', roughness: 1, transparent: true, opacity: .85 })); line.rotation.x = -Math.PI / 2; line.position.set(FINISH_X, .012, 0); TRACK.add(line);
  const jb = new THREE.Group(); jb.position.set(FINISH_X, 0, RAIL_IN + 1.6); TRACK.add(jb); TRACK.userData.inner.push(jb);
  box(1.6, 2.6, 1.6, mat('#e8dcc0'), 0, 1.3, 0, jb); box(2.0, .14, 2.0, mat('#2f5a3a'), 0, 2.67, 0, jb); box(1.2, .7, .05, mat('#2a2622'), 0, 2.0, -.81, jb);
}
// brush fences across the track: a green hedge of birch brush on a frame, white wings at both ends
const FENCES = [-26, -58];
const brushC = (() => { const c = P.cv(1024, 256), x = c.getContext('2d'), R = mulberry(77); x.fillStyle = '#3e5a2a'; x.fillRect(0, 40, 1024, 216); for (let i = 0; i < 2600; i++) { const px = R() * 1024, py = 256 - R() * 230, l = 18 + R() * 50; x.strokeStyle = R() < .3 ? `rgba(140,110,70,${.7 * R()})` : R() < .6 ? `rgba(30,50,20,${.8 * R()})` : `rgba(110,150,70,${.7 * R()})`; x.lineWidth = 1.5 + R() * 2.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - .5) * 14, py - l); x.stroke(); } x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 160; i++) { x.beginPath(); x.arc(R() * 1024, R() * 40, 6 + R() * 20, 0, TAU); x.fill(); } return c; })();
const brushM = new THREE.MeshStandardMaterial({ map: tex(brushC, [3, 1]), alphaTest: .4, roughness: 1, side: THREE.DoubleSide });
for (const fx of FENCES) {
  const g = new THREE.Group(); g.position.set(fx, 0, 0); TRACK.add(g);
  box(.7, .5, RAIL_IN - RAIL_OUT, mat('#5a4228'), 0, .25, 0, g);
  for (const dz of [-.18, 0, .18]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(RAIL_IN - RAIL_OUT, 1.45), brushM); m.rotation.y = Math.PI / 2; m.position.set(dz, .72, 0); m.castShadow = true; g.add(m); }
  for (const z of [RAIL_OUT + .2, RAIL_IN - .2]) { const wg = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, .08), whiteM); wg.position.set(0, .8, z); wg.castShadow = true; g.add(wg); }
}
// the grandstand: a long covered stand of the 1920s, tiers of spectators, a roof on iron columns, flags
const STAND = new THREE.Group(); STAND.position.set(-6, 0, -16); TRACK.add(STAND);
const standM = mat('#d9ccb0'), roofM = mat('#3e5a46'), ironM = mat('#2a2826', { metalness: .4, roughness: .5 });
box(80, 1.4, 1, standM, 0, .7, 4.6, STAND);                         // the front wall to the lawn
for (let r = 0; r < 9; r++) box(80, .55, 1.2, mat(shadeHex('#b8aa90', .9 + (r % 2) * .08)), 0, 1.2 + r * .55, 4.0 - r * 1.15, STAND);  // the tiers
box(80, 9, .6, standM, 0, 4.5, -6.6, STAND);                         // the back wall
const roof = new THREE.Mesh(new THREE.BoxGeometry(82, .3, 13), roofM); roof.position.set(0, 9.4, -.6); roof.rotation.x = -.12; roof.castShadow = true; STAND.add(roof);
// the roof fascia: a striped valance and the name board
{ const fc = P.cv(4096, 128), fx = fc.getContext('2d'); for (let i = 0; i < 64; i++) { fx.fillStyle = i % 2 ? '#f4f1e8' : '#2f6a4a'; fx.fillRect(i * 64, 0, 64, 90); fx.beginPath(); fx.arc(i * 64 + 32, 90, 32, 0, Math.PI); fx.fill(); }
  const val = new THREE.Mesh(new THREE.PlaneGeometry(82, 2.4), new THREE.MeshStandardMaterial({ map: tex(fc), alphaTest: .5, side: THREE.DoubleSide, roughness: .9 })); val.position.set(0, 8.35, 5.75); STAND.add(val);
  const nc = P.cv(2048, 256), nx = nc.getContext('2d'); nx.fillStyle = '#1e3a2a'; nx.fillRect(0, 0, 2048, 256); nx.strokeStyle = '#d9b04a'; nx.lineWidth = 10; nx.strokeRect(14, 14, 2020, 228); nx.font = '150px "Lilita One"'; nx.textAlign = 'center'; nx.textBaseline = 'middle'; nx.fillStyle = '#f4e6c0'; nx.fillText('BELMONT PARK', 1024, 136);
  STAND.userData.nameBoard = () => { nx.fillStyle = '#1e3a2a'; nx.fillRect(20, 20, 2008, 216); nx.font = '150px "Lilita One"'; nx.textAlign = 'center'; nx.textBaseline = 'middle'; nx.fillStyle = '#f4e6c0'; nx.fillText('BELMONT PARK', 1024, 136); nb.material.map.needsUpdate = true; };
  const nb = new THREE.Mesh(new THREE.PlaneGeometry(16, 2), new THREE.MeshStandardMaterial({ map: tex(nc), roughness: .8 })); nb.position.set(6, 10.6, 5.6); STAND.add(nb);
  box(16.4, 2.3, .2, mat('#2a2622'), 6, 10.6, 5.45, STAND); }
for (let i = -6; i <= 6; i++) { const c2 = new THREE.Mesh(new THREE.CylinderGeometry(.12, .14, 8.6, 10), ironM); c2.position.set(i * 6.5, 4.6, 5.2); c2.castShadow = true; STAND.add(c2); }
// flags on the roof (animated cards)
const flags = [];
{ for (let i = -5; i <= 5; i++) { const fc = P.cv(256, 160), fx = fc.getContext('2d'); const cols = [['#b3261e', '#f4f1e8'], ['#2f6a4a', '#f4f1e8'], ['#1e2a52', '#f2c230']][(i + 6) % 3]; fx.fillStyle = cols[0]; fx.fillRect(0, 0, 256, 160); fx.fillStyle = cols[1]; fx.fillRect(0, 60, 256, 40);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 3, 6), ironM); pole.position.set(i * 7, 11.2, 4); STAND.add(pole);
    const geo = new THREE.PlaneGeometry(1.8, 1.1, 12, 1); geo.translate(.9, 0, 0); const fl = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex(fc), side: THREE.DoubleSide, roughness: .9 })); fl.position.set(i * 7, 12.1, 4); STAND.add(fl); flags.push(fl); } }
// the crowd in the stand: rows of paper spectators (hats, faces, shoulders), two poses each: watching / cheering
const CROWD_ROWS = [];
function crowdRowC(seed, cheer) {
  const c = P.cv(2048, 300), x = c.getContext('2d'), R = mulberry(seed);
  const skins = ['#f2d0ae', '#efc4a0', '#e8bd96', '#d8a880', '#f4d8bc', '#c99470', '#a8704a'];
  const coats = ['#3e4c5a', '#6a5e50', '#8a7a5a', '#2a2a30', '#5a3a2a', '#4a5a4a', '#7a2e3a', '#3a5a8a', '#a84a5a', '#d8ccb0'];
  for (let i = 0; i < 26; i++) {
    const cx = 40 + i * 77 + (R() - .5) * 20, base = 300, sk = skins[Math.floor(R() * skins.length)], co = coats[Math.floor(R() * coats.length)], lady = R() < .38, up = cheer && R() < .75, hy = 120 + (R() - .5) * 16 - (up ? 18 : 0);
    if (up) for (const s of [-1, 1]) if (R() < .8) { P.card(x, P.cutPoly([[cx + s * 30, base - 120], [cx + s * 46, base - 120], [cx + s * 58, hy - 60], [cx + s * 40, hy - 64]], seed + i * 3 + s, 2, 1.5), co, { lw: 3 }); P.card(x, P.cutEllipse(cx + s * 50, hy - 70, 13, 13, seed + i + s * 7, 10, .05), sk, { lw: 3 }); }
    P.card(x, P.cutPoly([[cx - 42, base], [cx - 38, base - 120], [cx + 38, base - 120], [cx + 42, base]], seed + i, 2, 1.5), co, { lw: 3.5 });
    P.card(x, P.cutPoly([[cx - 12, base - 120], [cx + 12, base - 120], [cx, base - 92]], seed + i + 5, 1, .5), lady ? sk : '#f4f1e8', { lw: 2 });
    P.card(x, P.cutEllipse(cx, hy, 40, 36, seed + i * 9, 18, .02), sk, { lw: 3.5 });
    x.fillStyle = P.INK; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 13, hy - 2, 6, up ? 8 : 6.5, 0, 0, TAU); x.fillStyle = '#fbf8f1'; x.fill(); x.lineWidth = 2; x.strokeStyle = P.INK; x.stroke(); x.beginPath(); x.arc(cx + s * 13 + (R() - .5) * 3, hy, 2.6, 0, TAU); x.fillStyle = P.INK; x.fill(); }
    if (up) { x.beginPath(); x.ellipse(cx, hy + 18, 10, 9, 0, 0, TAU); x.fillStyle = '#4a1716'; x.fill(); x.stroke(); } else { x.beginPath(); x.moveTo(cx - 8, hy + 16); x.quadraticCurveTo(cx, hy + 20, cx + 8, hy + 16); x.lineWidth = 2.5; x.stroke(); }
    const hat = R(); const hc = ['#e2c47e', '#2a2622', '#5a5048', '#7a2e3a', '#2a3a62', '#3a2a1e'][Math.floor(R() * 6)];
    if (lady) { P.card(x, P.cutPoly([[cx - 46, hy - 6], [cx - 40, hy - 34], [cx - 16, hy - 50], [cx + 16, hy - 50], [cx + 40, hy - 34], [cx + 46, hy - 6], [cx, hy - 14]], seed + i * 11, 2, 1.5), ['#7a2e3a', '#2a3a62', '#5a3a6a', '#3a5a4a', '#8a6a4a'][i % 5], { lw: 3 }); }
    else if (hat < .55) { P.card(x, P.cutEllipse(cx, hy - 26, 52, 8, seed + i * 13, 16, .02), '#e2c47e', { lw: 3 }); P.card(x, P.cutPoly([[cx - 32, hy - 28], [cx - 30, hy - 52], [cx + 30, hy - 52], [cx + 32, hy - 28]], seed + i * 17, 2, 1), '#e2c47e', { lw: 3 }); x.fillStyle = '#1e2a52'; x.fillRect(cx - 31, hy - 40, 62, 8); }
    else if (hat < .8) { P.card(x, P.cutEllipse(cx + 4, hy - 26, 46, 14, seed + i * 19, 16, .02), hc, { lw: 3 }); }
    else { P.card(x, P.cutPoly([[cx - 30, hy - 26], [cx - 26, hy - 52], [cx, hy - 62], [cx + 26, hy - 52], [cx + 30, hy - 26]], seed + i * 23, 2, 1), '#2a2622', { lw: 3 }); P.card(x, P.cutEllipse(cx, hy - 26, 46, 6, seed + i * 29, 14, .02), '#2a2622', { lw: 3 }); }
  }
  return c;
}
{ const tA = [0, 1, 2].map(k => tex(crowdRowC(500 + k * 31, false))), tB = [0, 1, 2].map(k => tex(crowdRowC(500 + k * 31, true)));
  for (let r = 0; r < 9; r++) for (let s = 0; s < 3; s++) {
    const k = (r + s) % 3, m = new THREE.Mesh(new THREE.PlaneGeometry(26, 26 * 300 / 2048), new THREE.MeshStandardMaterial({ map: tA[k], alphaTest: .5, roughness: .95, side: THREE.DoubleSide }));
    m.geometry.translate(0, 26 * 300 / 2048 / 2, 0); m.position.set(-26 + s * 26, 1.45 + r * .55, 4.0 - r * 1.15 - .2); STAND.add(m);
    CROWD_ROWS.push({ m, tA: tA[k], tB: tB[k], ph: r * 1.7 + s * 2.3, y0: m.position.y });
  }
}
export function crowdCheer(t, amt) {
  for (const c of CROWD_ROWS) { const cheer = amt > .5; c.m.material.map = cheer ? c.tB : c.tA; c.m.position.y = c.y0 + (cheer ? Math.max(0, Math.sin(t * 9 + c.ph)) * .12 * amt : 0); }
}
// background: a line of Long Island trees and a low clubhouse beyond the stand, a tote board in the infield
const treeLineC = (() => { const c = P.cv(2048, 400), x = c.getContext('2d'), R = mulberry(91); for (let i = 0; i < 46; i++) { const cx = i * 46 + R() * 20, h = 160 + R() * 180, w = 50 + R() * 60, col = ['#3e5e34', '#4a6a3a', '#35502e', '#56763e'][i % 4]; const pts = []; for (let k = 0; k <= 14; k++) { const a = Math.PI + k / 14 * Math.PI; pts.push([cx + Math.cos(a) * w * (1 + (R() - .5) * .2), 400 - h + 60 + Math.sin(a) * 60 * (1 + (R() - .5) * .3)]); } pts.push([cx + w, 400], [cx - w, 400]); P.card(x, P.cutPoly(pts, 91 + i, 2, 3), col, { lw: 4 }); } return c; })();
for (const [px, pz, w] of [[0, -46, 260], [0, 80, 300]]) { const m = cardFlat(treeLineC, w, w * 400 / 2048, v(px, 0, pz), TRACK); if (pz > 0) m.rotation.y = Math.PI; }
// ---------- B. the stable (STABLE) ----------
const STABLE = v(300, 0, 0), stableG = new THREE.Group(); stableG.position.copy(STABLE); scene.add(stableG);
let stallDoor, scaleNeedle, chalkTex, chalkC;
{
  const g = stableG, woodM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#7a5634', 21, 14), [3, 1]), roughness: .9 }), darkWoodM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#5a3c24', 23, 10), [2, 1]), roughness: .9 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ map: tex(strawTex(31), [6, 4]), roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(16, 5), woodM); back.position.set(0, 2.5, -3.2); back.receiveShadow = true; g.add(back);
  for (const sx of [-1, 1]) { const sw2 = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), woodM); sw2.position.set(sx * 6, 2.5, 1.5); sw2.rotation.y = -sx * Math.PI / 2; sw2.receiveShadow = true; g.add(sw2); }
  box(16, .3, .3, darkWoodM, 0, 4.2, -3.0, g); for (const bx of [-4.5, -1.5, 1.5, 4.5]) box(.3, 4.2, .3, darkWoodM, bx, 2.1, -3.0, g);
  for (let i = -3; i <= 3; i++) box(.22, .26, 10, darkWoodM, i * 2.2, 4.2, 1, g);
  // the stall: half door in the back wall (the horse's head comes over it), dark opening behind
  box(2.6, 2.6, .1, mat('#120c08'), 0, 1.3, -3.15, g, false);
  stallDoor = box(2.4, 1.35, .14, darkWoodM, 0, .68, -2.9, g);
  for (const dy of [.2, 1.15]) box(2.4, .1, .18, mat('#3a2616'), 0, dy, -2.86, g);
  { const xb = new THREE.Mesh(new THREE.BoxGeometry(2.6, .12, .16), mat('#3a2616')); xb.rotation.z = .5; xb.position.set(0, .68, -2.84); g.add(xb); }
  // a second stall to the left, door shut; harness and a horseshoe on the wall
  box(2.4, 1.35, .14, darkWoodM, -3.6, .68, -2.9, g); box(2.6, 2.6, .1, mat('#120c08'), -3.6, 1.3, -3.15, g, false);
  const shoe = new THREE.Mesh(new THREE.TorusGeometry(.12, .025, 6, 16, Math.PI * 1.4), mat('#5a5a60', { metalness: .6, roughness: .4 })); shoe.position.set(4.0, 3.0, -3.15); shoe.rotation.z = -Math.PI * .2 - Math.PI / 2; g.add(shoe);
  // hay bales, a bucket, a saddle on a rack
  const hayM = new THREE.MeshStandardMaterial({ map: tex(strawTex(33), [1, 1]), roughness: 1 });
  for (const [hx, hy, hz, ry] of [[-5, .3, -2.2, .1], [-4.1, .3, -2.4, -.05], [-4.6, .9, -2.3, .2], [4.6, .3, -1.8, -.2]]) { const b = box(1.1, .6, .6, hayM, hx, hy, hz, g); b.rotation.y = ry; }
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(.2, .16, .34, 14, 1, true), mat('#6a6a70', { metalness: .5, roughness: .45, side: THREE.DoubleSide })); bucket.position.set(1.6, .17, -2.3); bucket.castShadow = true; g.add(bucket);
  box(.8, .08, .5, mat('#5a3420'), 3.4, 1.15, -2.9, g); box(.08, 1.1, .08, mat('#3a2616'), 3.4, .55, -2.9, g);
  const saddle = new THREE.Mesh(new THREE.SphereGeometry(.4, 16, 8, 0, TAU, 0, Math.PI / 2), mat('#6a3a1e', { roughness: .6 })); saddle.scale.set(1.1, .45, .7); saddle.position.set(3.4, 1.2, -2.9); saddle.castShadow = true; g.add(saddle);
  // the chalkboard of wins, nailed by the stall
  chalkC = P.cv(512, 360); chalkTex = tex(chalkC);
  const cb = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), new THREE.MeshStandardMaterial({ map: chalkTex, roughness: .95 })); cb.position.set(2.7, 2.05, -3.12); g.add(cb); box(1.5, 1.1, .04, mat('#5a3c24'), 2.7, 2.05, -3.15, g);
  // the weighing scale: iron platform, a column, a big round dial with a needle
  const sc = new THREE.Group(); sc.position.set(-3.0, 0, -.6); g.add(sc);
  box(1.0, .12, .8, mat('#3a3836', { metalness: .5, roughness: .5 }), 0, .06, 0, sc); box(.12, 1.7, .12, mat('#3a3836', { metalness: .5, roughness: .5 }), -.38, .9, -.3, sc);
  const dc = P.cv(512, 512), dx = dc.getContext('2d'); dx.fillStyle = '#f4ecd8'; dx.beginPath(); dx.arc(256, 256, 250, 0, TAU); dx.fill(); dx.lineWidth = 16; dx.strokeStyle = '#b08a3a'; dx.stroke(); dx.strokeStyle = P.INK; dx.fillStyle = P.INK; dx.font = '44px "Lilita One"'; dx.textAlign = 'center'; dx.textBaseline = 'middle';
  for (let i = 0; i <= 20; i++) { const a = -Math.PI * 1.2 + i / 20 * Math.PI * 1.4; dx.lineWidth = i % 5 ? 3 : 7; dx.beginPath(); dx.moveTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); dx.lineTo(256 + Math.cos(a) * (i % 5 ? 222 : 236), 256 + Math.sin(a) * (i % 5 ? 222 : 236)); dx.stroke(); }
  sc.userData.dialDraw = () => { dx.font = '44px "Lilita One"'; for (let i = 0; i <= 20; i += 5) { const a = -Math.PI * 1.2 + i / 20 * Math.PI * 1.4; dx.fillText(String(100 + i * 4), 256 + Math.cos(a) * 160, 256 + Math.sin(a) * 160); } dx.font = '34px "Lilita One"'; dx.fillText('LBS', 256, 360); dial.material.map.needsUpdate = true; };
  const dial = new THREE.Mesh(new THREE.CircleGeometry(.42, 40), new THREE.MeshStandardMaterial({ map: tex(dc), roughness: .6 })); dial.position.set(-.38, 1.95, -.22); sc.add(dial);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.43, .035, 8, 40), mat('#b08a3a', { metalness: .7, roughness: .35 })); rim.position.copy(dial.position); sc.add(rim);
  scaleNeedle = new THREE.Group(); scaleNeedle.position.set(-.38, 1.95, -.2); sc.add(scaleNeedle);
  const nd = new THREE.Mesh(new THREE.BoxGeometry(.02, .36, .01), mat('#b3261e')); nd.position.y = .16; scaleNeedle.add(nd);
  stableG.userData.scale = sc;
  // window high on the right wall: a slanted shaft of morning light, dust in it
  shaft(v(5.6, 4.2, -1.6), 1.6, 6.5, 0, -.75, '#ffe2b0', .3, g);
  shaft(v(5.6, 4.2, .4), 1.3, 6.5, 0, -.75, '#ffe2b0', .22, g);
  lamp(v(-1.0, 3.2, -2.9), g, 4, true);
}
export function chalkboard(txt2) {
  const x = chalkC.getContext('2d'); x.fillStyle = '#2a3430'; x.fillRect(0, 0, 512, 360); x.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 30; i++) x.fillRect(Math.random() * 512, Math.random() * 360, 80, 6);
  x.font = '64px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(244,240,228,.92)'; x.fillText('F. HAYES', 256, 90); x.font = '84px "Lilita One"'; x.fillText(txt2, 256, 220);
  x.strokeStyle = 'rgba(244,240,228,.8)'; x.lineWidth = 5; x.beginPath(); x.moveTo(110, 140); x.lineTo(400, 140); x.stroke(); chalkTex.needsUpdate = true;
}
// ---------- C. the paddock at dusk (PADDOCK): fence, an old oak, the barn wall with Sweet Kiss's stall and nameplate ----------
const PADDOCK = v(-300, 0, 0), paddockG = new THREE.Group(); paddockG.position.copy(PADDOCK); scene.add(paddockG);
let plateC, plateTex;
{
  const g = paddockG;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: tex(grassTex(41, '#4a6a34', false), [40, 40]), roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; g.add(gr);
  const woodM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#6a4a30', 43, 10), [1, 1]), roughness: .95 });
  for (let i = -8; i <= 8; i++) { const p = box(.16, 1.4, .16, woodM, i * 2.2, .7, 1.2, g); p.rotation.z = (i % 3 - 1) * .03; }
  for (const y of [.55, 1.15]) box(36, .1, .08, woodM, 0, y, 1.2, g);
  // the barn behind: red planks, a big stall door with a brass nameplate
  const barnM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#7a2e24', 47, 18), [4, 1]), roughness: .9 });
  const barn = new THREE.Mesh(new THREE.PlaneGeometry(24, 7), barnM); barn.position.set(-2, 3.5, -4.5); barn.receiveShadow = true; g.add(barn);
  const roofP = new THREE.Mesh(new THREE.BoxGeometry(25, .3, 4), mat('#3a3030')); roofP.position.set(-2, 7.2, -3.4); roofP.rotation.x = .4; g.add(roofP);
  box(2.6, 2.8, .1, mat('#1a0e0a'), 1.5, 1.4, -4.45, g, false); box(2.4, 1.3, .14, woodM, 1.5, .65, -4.3, g);
  for (const xx of [-4.5, -9]) { box(2.6, 2.8, .1, mat('#1a0e0a'), xx, 1.4, -4.45, g, false); box(2.4, 1.3, .14, woodM, xx, .65, -4.3, g); }
  plateC = P.cv(512, 200); plateTex = tex(plateC);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(.9, .35), new THREE.MeshStandardMaterial({ map: plateTex, roughness: .4, metalness: .5 })); plate.position.set(1.5, 3.05, -4.42); g.add(plate);
  lamp(v(3.2, 3.0, -4.3), g, 5, false);
  // the old oak (a big paper card) and distant hills
  const oak = P.cv(1024, 1024), ox2 = oak.getContext('2d'), R = mulberry(49);
  P.card(ox2, P.cutPoly([[470, 1024], [490, 640], [380, 480], [420, 470], [500, 580], [520, 420], [560, 420], [560, 600], [660, 470], [690, 490], [580, 660], [570, 1024]], 49, 3, 3), '#3a2a1e', { lw: 6 });
  for (let i = 0; i < 26; i++) { const cx = 512 + (R() - .5) * 760, cy = 300 + (R() - .5) * 380; P.card(ox2, P.cutEllipse(cx, cy, 90 + R() * 80, 70 + R() * 60, 49 + i, 20, .04), ['#2e4026', '#3a5030', '#26361f'][i % 3], { lw: 5 }); }
  const oakM = cardFlat(oak, 11, 11, v(-9, 0, -1.5), g); oakM.castShadow = false;
  const hills = P.cv(2048, 300), hx = hills.getContext('2d'); P.card(hx, P.cutPoly([[0, 300], [0, 180], [300, 120], [700, 170], [1100, 90], [1500, 160], [2048, 110], [2048, 300]], 51, 4, 4), '#5a5070', { lw: 5 });
  cardFlat(hills, 200, 30, v(0, 0, -60), g);
}
export function nameplate(scratch = 0) {
  const x = plateC.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, '#e8c868'); g.addColorStop(.5, '#b08a3a'); g.addColorStop(1, '#8a6a2a'); x.fillStyle = g; x.fillRect(0, 0, 512, 200);
  x.strokeStyle = '#5a4018'; x.lineWidth = 10; x.strokeRect(8, 8, 496, 184); for (const [a, b] of [[30, 30], [482, 30], [30, 170], [482, 170]]) { x.beginPath(); x.arc(a, b, 8, 0, TAU); x.fillStyle = '#6a5020'; x.fill(); }
  x.font = '92px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#3a2810'; x.fillText('SWEET KISS', 256, scratch > 0 ? 74 : 104);
  if (scratch > 0) { x.save(); x.beginPath(); x.rect(0, 0, 60 + scratch * 400, 200); x.clip(); x.font = '64px "Lilita One"'; x.fillStyle = '#f4e8d0'; x.strokeStyle = '#2a1a0a'; x.lineWidth = 3; x.save(); x.translate(256, 150); x.rotate(-.04); x.fillText('OF DEATH', 0, 0); x.strokeText('OF DEATH', 0, 0); x.restore(); x.restore(); }
  plateTex.needsUpdate = true;
}
// ---------- D. the funeral in the rain (FUNERAL) ----------
const FUNERAL = v(0, 0, 300), funeralG = new THREE.Group(); funeralG.position.copy(FUNERAL); scene.add(funeralG);
let rain;
{
  const g = funeralG;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: tex(grassTex(61, '#3e5a34', false), [40, 40]), roughness: .7 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; g.add(gr);
  const stoneC = (seed, cross) => { const c = P.cv(256, 400), x = c.getContext('2d'); const pts = cross ? [[100, 400], [100, 150], [40, 150], [40, 100], [100, 100], [100, 20], [156, 20], [156, 100], [216, 100], [216, 150], [156, 150], [156, 400]] : [[30, 400], [30, 130], [60, 60], [128, 30], [196, 60], [226, 130], [226, 400]]; P.card(x, P.cutPoly(pts, seed, 3, 2), '#8a8a86', { lw: 5 }); x.fillStyle = 'rgba(40,60,30,.3)'; for (let i = 0; i < 20; i++) { x.beginPath(); x.arc(40 + Math.random() * 180, 250 + Math.random() * 150, 4 + Math.random() * 10, 0, TAU); x.fill(); } return c; };
  [[-4, -6, 0], [-1.5, -7.5, 1], [2.2, -6.5, 0], [5, -8, 1], [-6.5, -9, 0], [7, -5.5, 0], [0.5, -10, 0], [-3, -11, 1]].forEach(([sx, sz, cr], i) => { const m = cardFlat(stoneC(70 + i, cr), 1.0, 1.55, v(sx, 0, sz), g, { cast: true }); m.rotation.y = (i % 3 - 1) * .15; });
  // the open grave and the coffin on its straps, his cap and whip on the lid, a wreath of white flowers
  const pit = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.4), mat('#1e140c')); pit.rotation.x = -Math.PI / 2; pit.position.set(0, .01, -2.2); g.add(pit);
  const coffinG = new THREE.Group(); coffinG.position.set(0, .45, -2.2); g.add(coffinG);
  box(.75, .45, 2.1, new THREE.MeshStandardMaterial({ map: tex(plankTex('#4a2a18', 63, 6), [1, 1]), roughness: .4 }), 0, 0, 0, coffinG); box(.8, .07, 2.15, mat('#3a2010', { roughness: .35 }), 0, .25, 0, coffinG);
  for (const zz of [-.6, .6]) box(1.6, .02, .1, mat('#2a2018'), 0, -.2, zz, coffinG);
  const wc = P.cv(400, 400), wx = wc.getContext('2d'); const R = mulberry(65); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, r = 140 + (R() - .5) * 20; P.card(wx, P.cutEllipse(200 + Math.cos(a) * r, 200 + Math.sin(a) * r, 34, 30, 65 + i, 10, .08), i % 3 ? '#2e5a2a' : '#f4f1e8', { lw: 3 }); } for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; P.card(wx, P.cutEllipse(200 + Math.cos(a) * 140, 200 + Math.sin(a) * 140, 22, 22, 80 + i, 10, .05), '#f8f4ec', { lw: 3 }); }
  const wreath = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshStandardMaterial({ map: tex(wc), alphaTest: .5, side: THREE.DoubleSide })); wreath.rotation.x = -Math.PI / 2; wreath.position.set(0, .3, .45); coffinG.add(wreath);
  funeralG.userData.coffinG = coffinG;
  // rain: thin streaks over the whole set, falling every frame
  const n = 2600, pos = new Float32Array(n * 6), Rr = mulberry(67);
  for (let i = 0; i < n; i++) { const x0 = (Rr() - .5) * 24, y0 = Rr() * 10, z0 = -12 + Rr() * 18; pos.set([x0, y0, z0, x0 + .03, y0 - .45, z0], i * 6); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#c8d4e4', transparent: true, opacity: .45 })); g.add(rain); rain.userData.base = pos.slice();
}
export function rainSet(t) { const p = rain.geometry.attributes.position.array, b = rain.userData.base; for (let i = 0; i < p.length; i += 3) { const yy = ((b[i + 1] - t * 14) % 10 + 10) % 10; p[i] = b[i] + (i % 6 ? .03 : 0); p[i + 1] = yy - (i % 6 ? .45 : 0); } rain.geometry.attributes.position.needsUpdate = true; }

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
key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 160 });
key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 2;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#9ab0d0', 0); fill.position.set(-2, 3, 8); scene.add(fill);
const MOODS = {
  // bright June afternoon at the track: high sun from behind the camera's left, fair-weather clouds
  day:    { top: '#4f8ad0', hor: '#d8e6f0', glow: '#fff4d8', clouds: .9, key: '#fff0d8', ki: 3.4, kp: [-8, 14, 9], hemi: '#cfe0ff', hg: '#6a7a48', hi: 1.2, fog: '#d4e0e8', fogD: .004, fill: .25, vig: .26, warm: .2, bloom: .12, sat: 1.08, con: .1 },
  // the stable: warm low light from the window, dust, dark corners
  stable: { top: '#3a3020', hor: '#6a5030', glow: '#ffd8a0', clouds: 0, key: '#ffe0b0', ki: 2.6, kp: [10, 12, 6], hemi: '#d8c4a8', hg: '#5a4430', hi: 1.15, fog: '#2a2018', fogD: .02, fill: .2, vig: .45, warm: .3, bloom: .2, sat: 1.0, con: .12 },
  // the slow lap after the finish: the same afternoon, cooler and hushed
  hush:   { top: '#5a7aa0', hor: '#c8d0d4', glow: '#f0f0e8', clouds: .9, key: '#f0f0ff', ki: 2.4, kp: [-8, 14, 9], hemi: '#b8c8e0', hg: '#5a6448', hi: 1.0, fog: '#c0c8d0', fogD: .008, fill: .2, vig: .4, warm: 0, bloom: .1, sat: .8, con: .12 },
  dusk:   { top: '#2c3060', hor: '#f08a5a', glow: '#ffa060', clouds: .5, key: '#ffa468', ki: 2.4, kp: [-12, 5, 10], hemi: '#a8a0c8', hg: '#4a3a3a', hi: 1.1, fog: '#9a7080', fogD: .028, fill: .6, vig: .5, warm: .15, bloom: .3, sat: .95, con: .12 },
  rain:   { top: '#5a6068', hor: '#9aa0a4', glow: '#c0c4c8', clouds: 0, key: '#c8d0dc', ki: 1.3, kp: [-6, 14, 6], hemi: '#9aa4b0', hg: '#2a2e2a', hi: 1.0, fog: '#7a8288', fogD: .04, fill: .3, vig: .5, warm: 0, bloom: .1, sat: .55, con: .14 },
  replay: { top: '#8a7a60', hor: '#d8c8a8', glow: '#fff0d0', clouds: .6, key: '#fff0d8', ki: 3.0, kp: [-8, 14, 9], hemi: '#d8c8b0', hg: '#6a5a40', hi: 1.1, fog: '#d8c8a8', fogD: .006, fill: .2, vig: .55, warm: .5, bloom: .1, sat: .3, con: .16 },
};
const cA = new THREE.Color(), cB = new THREE.Color();
const mixC = (a, b, u, out) => out.set(cA.set(a).lerp(cB.set(b), u));
scene.fog = new THREE.FogExp2('#fff', .01);
export function mood(a, b = a, u = 0, focus = v(0, 0, 0)) {
  const A = MOODS[a], B = MOODS[b];
  mixC(A.top, B.top, u, skyU.top.value); mixC(A.hor, B.hor, u, skyU.hor.value); mixC(A.glow, B.glow, u, skyU.glow.value); skyU.clouds.value = lerp(A.clouds, B.clouds, u);
  mixC(A.key, B.key, u, key.color); key.intensity = lerp(A.ki, B.ki, u);
  const kp = v(...A.kp).lerp(v(...B.kp), u); key.position.copy(focus).add(kp.multiplyScalar(3)); key.target.position.copy(focus); key.target.updateMatrixWorld();
  skyU.sunDir.value.copy(kp).normalize();
  mixC(A.hemi, B.hemi, u, hemi.color); mixC(A.hg, B.hg, u, hemi.groundColor); hemi.intensity = lerp(A.hi, B.hi, u);
  mixC(A.fog, B.fog, u, scene.fog.color); scene.fog.density = lerp(A.fogD, B.fogD, u);
  fill.intensity = lerp(A.fill, B.fill, u);
  const vg = post.vig.uniforms; vg.amt.value = lerp(A.vig, B.vig, u); vg.warm.value = lerp(A.warm, B.warm, u); vg.sat.value = lerp(A.sat, B.sat, u); vg.contrast.value = lerp(A.con, B.con, u);
  post.bloom.strength = lerp(A.bloom, B.bloom, u);
}
export function flagsSet(t) { for (const f of flags) { const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const xx = p.getX(i); p.setZ(i, Math.sin(xx * 3 - t * 7 + f.position.x) * .12 * (xx / 1.8)); } p.needsUpdate = true; } }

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
// 1923 racegoers and mourners, built from palettes
export function crowdSpec(i, kind) {
  const Rr = mulberry(3000 + i * 17), pick = a => a[Math.floor(Rr() * a.length)];
  const skins = ['#f2d0ae', '#efc4a0', '#e8bd96', '#d8a880', '#f4d8bc', '#c99470', '#a8704a'];
  const hairs = ['#3a2a1e', '#5b3b22', '#2a1e18', '#8a8a88', '#1e1814', '#9a5226'];
  const k = kind || pick(['man', 'man', 'lady']);
  const s = { skin: pick(skins), hair: pick(hairs), seed: 400 + i * 7 };
  if (k === 'man' || k === 'mourner') Object.assign(s, { kind: 'suit', main: k === 'mourner' ? pick(['#1e1c20', '#2a2a2e', '#24201e']) : pick(['#3e4c5a', '#6a5e50', '#8a7a5a', '#2a2a30', '#5a4a3a', '#4a5a4a', '#7a6a50']), accent: k === 'mourner' ? '#101012' : pick(['#8a1e18', '#2a4a7a', '#b3261e', '#3a5a3a']), leg: 'trouser', shoe: '#1e1a16', hat: k === 'mourner' ? 'bowler' : pick(['boater', 'boater', 'flatcap', 'bowler']), band: pick(['#1e2a52', '#7a1e18', '#1e1a16']), hatCol: k === 'mourner' ? '#16141a' : pick(['#5a5048', '#3a3a40', '#2a2622']), hairStyle: 'tufts', face: { moustache: Rr() < .4, freckles: Rr() < .2, wrinkles: Rr() < .3, bigNose: Rr() < .25, headW: .94 + Rr() * .1 } });
  else Object.assign(s, { kind: 'flapper', main: k === 'mourner-lady' ? '#1e1c22' : pick(['#a84a5a', '#3a5a8a', '#5a3a6a', '#3a6a5a', '#c8a060', '#8a4a2a']), accent: pick(['#1e1a2a', '#3a1e2a', '#2a3a1e']), accent2: pick(['#f2e6d0', '#e8d8b8']), hairStyle: 'bob', hat: 'cloche', hatCol: k === 'mourner-lady' ? '#121014' : pick(['#7a2e3a', '#2a3a62', '#5a3a6a', '#3a5a4a', '#8a6a4a']), band: pick(['#e8d8b8', '#1e1a2a', '#c9a35a']), flower: pick(['#f2e6d0', '#f2c230', '#e86a6a']), bareArm: k !== 'mourner-lady', leg: 'stocking', hose: '#d8b898', shoe: '#1e1612', face: { lashes: true, headW: .94 + Rr() * .06 } });
  if (k === 'mourner') s.trouser = s.hose = '#1a181c';
  else if (s.kind === 'suit') s.trouser = s.hose = shadeHex(s.main, .8);
  s.sleeve = s.main; s.dark = shadeHex(s.main, .7);
  return s;
}
export const ENG = { THREE, scene, camera, post, W, H, makeChar, makeHorse, mount, dismount, walk, run, mood, caption, CAST, HORSES, crowdSpec, crowdCheer, flagsSet, lampsSet, shafts, TRACK, STAND, FINISH_X, RAIL_OUT, RAIL_IN, FENCES, STABLE, stableG, stallDoor: () => stallDoor, scaleNeedle: () => scaleNeedle, chalkboard, PADDOCK, paddockG, nameplate, FUNERAL, funeralG, rainSet, v, card2, cardMesh, C, P, ox, tex };
document.fonts.load('96px "Lilita One"').then(() => document.fonts.ready).then(async () => {
  STAND.userData.nameBoard(); stableG.userData.scale.userData.dialDraw(); chalkboard('WINS: 0'); nameplate(0);
  const [film, words] = await Promise.all([import('./film.js'), fetch('voice/words.json').then(r => r.json())]);
  const r = film.setup(ENG, words);
  window.render = r.render; window.DUR = r.DUR; window.EV = r.EV; r.render(+(Q.get('t0') || 0)); window.READY = true;
});
