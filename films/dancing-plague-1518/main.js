// The Dancing Plague of 1518: engine. Paper cut-out characters in a lit 3D Strasbourg (vertical 1080x1920).
// Builds the renderer, the cast rigs, the square, the stage, the hill shrine, moods and captions, then hands them to
// film.js (?m=film, default) or draws the model sheet (?m=sheet).
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { mulberry, TAU } from '/core/lib.js';
import * as P from './paper.js';
import * as C from './cast.js';

const W = innerWidth || 1080, H = innerHeight || 1920;
for (const id of ['stage', 'ov']) { const e = document.getElementById(id); e.style.width = W + 'px'; e.style.height = H + 'px'; }
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const ox = ov.getContext('2d');
const Q = new URLSearchParams(location.search);
const SS = +(Q.get('ss') || 2);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, .05, 500);
// no GTAO: its override material ignores alphaTest, so paper cards show as ghost rectangles
const post = makePost(renderer, scene, camera, W, H, { ssaa: SS, ao: false });

const tex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
const shadeHex = (hex, l) => { const c = new THREE.Color(hex); c.multiplyScalar(l); return '#' + c.getHexString(); };
const v = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- paper cards and rigs ----------
function cardMesh(c, info, ppm = P.PPM) {
  const t = tex(c), w = info.W / ppm, h = info.H / ppm;
  const g = new THREE.PlaneGeometry(w, h); g.translate(w / 2 - info.ax / ppm, h / 2 - (info.H - info.ay) / ppm, 0);
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, alphaToCoverage: true, roughness: .93, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5 });
  mesh.customDistanceMaterial = new THREE.MeshDistanceMaterial({ map: t, alphaTest: .5 });
  return { mesh, t, c };
}
const card2 = (w, h, draw, res) => { const c = P.cvHi(w, h, res); return cardMesh(c, draw(c.getContext('2d'))); };
const PROP_POSE = { drum: [-.04, .1, .03, 0], stick: [0, 0, .01, -.5], pipe: [0, .02, .02, 1.25], book: [0, .05, .02, 0], torch: [0, 0, .01, 0], shoe: [0, 0, .01, 0] };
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
  let hat = null, hatY = who.hat === 'coif' ? .5 : (who.hat === 'doctor' ? .5 : .55);
  if (who.hat && who.hat !== 'none') { hat = card2(600, C.hatH(who), x => C.drawHat(x, who), res).mesh; hat.position.set(0, hatY, .012); headG.add(hat); }
  const sw = who.kind === 'robe' ? .215 : .2;
  const shL = new THREE.Group(); shL.position.set(-sw, 1.02, .03); shL.add(armL.mesh);
  const shR = new THREE.Group(); shR.position.set(sw, 1.02, .03); shR.add(armR.mesh);
  const handL = new THREE.Group(); handL.position.set(0, -.625, -.014); shL.add(handL);
  const handR = new THREE.Group(); handR.position.set(0, -.625, -.014); shR.add(handR);
  bodyG.add(body.mesh, headG, shL, shR, hipL, hipR);
  const props = {};
  const rig = {
    who, root, bodyG, headG, shL, shR, hipL, hipR, handL, handR, hat, hatY, head, hipY, legLen: .287,
    face(o) { const kk = JSON.stringify(o); if (kk === this._f) return; this._f = kk; C.drawHead(hc.getContext('2d'), who, o); head.t.needsUpdate = true; },
    // a prop card in a hand: placed inside the fist, a few mm behind the arm card
    hold(kind, side = 1, res2 = res) {
      if (!props[kind]) { const p = card2(...{ drum: [220, 200], stick: [60, 180], pipe: [40, 240], book: [200, 150], torch: [80, 300], shoe: [140, 90] }[kind], x => C.drawProp(x, kind), res2); props[kind] = p.mesh; }
      const m = props[kind], pp = PROP_POSE[kind]; (side > 0 ? handR : handL).add(m); m.position.set(pp[0] * side, pp[1], -pp[2]); m.rotation.z = pp[3] * side; m.visible = true; return m;
    },
    props,
    rest() {
      for (const g of [hipL, hipR, shL, shR, headG, bodyG, root]) g.rotation.set(0, 0, 0);
      bodyG.position.set(0, 0, 0); bodyG.scale.set(1, 1, 1); headG.scale.setScalar(1); headG.position.set(0, 1.075, .018);
      if (hat) { hat.position.y = hatY; hat.rotation.z = 0; }
      root.scale.set(1, 1, 1);
    },
  };
  return rig;
}

// ---------- dance: a 1500s peasant jig on twos, with ground contact ----------
// ph: phase in radians (one step = PI), en: energy 0..1. Styles: jig (hops, kicks, arms up), stomp (heavy, low),
// sway (tired rocking, feet planted), exhausted (staggering, head down), spin (paper turn: card flips via scale.x)
export function dance(r, ph, style = 'jig', en = 1, lean = 0) {
  r.rest();
  const s = Math.sin(ph), c = Math.cos(ph), s2 = Math.sin(ph * 2);
  if (style === 'jig' || style === 'spin' || style === 'stomp') {
    const heavy = style === 'stomp';
    const air = Math.max(0, s2) * (heavy ? .035 : .09) * en;             // airborne half of every step; feet planted when 0
    r.bodyG.position.y = air;
    const land = Math.max(0, -s2);                                        // squash on the plant
    r.bodyG.scale.y = 1 - land * .035 * en; r.bodyG.scale.x = 1 + land * .02 * en;
    const kick = s * (heavy ? .35 : .55) * en;
    // the leg that kicks swings out; the other stays under the hip so the planted foot meets the ground
    r.hipL.rotation.z = Math.min(0, -kick) * 1.0 - .03; r.hipR.rotation.z = Math.max(0, -kick) * -1.0 + .03;
    r.hipL.rotation.z = kick < 0 ? kick : -.03; r.hipR.rotation.z = kick > 0 ? kick : .03;
    r.bodyG.rotation.z = -s * .08 * en + lean;
    const up = heavy ? 1.2 : 2.35;
    r.shL.rotation.z = -(up + c * .35) * en - .1; r.shR.rotation.z = (up - c * .35) * en + .1;
    r.headG.rotation.z = s * .12 * en; r.headG.position.y = 1.075 - land * .01;
    if (r.hat) { r.hat.position.y = r.hatY + Math.max(0, -s2) * .012 * en; r.hat.rotation.z = -s * .05; }
    if (style === 'spin') { const cs = Math.cos(ph * .25); r.root.scale.x = Math.sign(cs || 1) * Math.max(.1, Math.pow(Math.abs(cs), .3)); }   // quick paper flip, never lingering edge-on
  } else if (style === 'sway') {
    r.bodyG.rotation.z = s * .1 * en + lean; r.bodyG.position.y = -Math.abs(s) * .01;
    r.hipL.rotation.z = -s * .1 * en; r.hipR.rotation.z = -s * .1 * en;
    r.shL.rotation.z = -.6 - c * .5 * en; r.shR.rotation.z = .6 - c * .5 * en;
    r.headG.rotation.z = s * .16 * en;
  } else if (style === 'exhausted') {
    const st = Math.sin(ph * .5);
    r.bodyG.rotation.z = st * .14 + lean; r.bodyG.position.y = -.02 - Math.abs(s) * .02;
    r.bodyG.scale.y = .975;
    r.hipL.rotation.z = -st * .12 - Math.max(0, s) * .18 * en; r.hipR.rotation.z = -st * .12 + Math.max(0, -s) * .18 * en;
    r.shL.rotation.z = -.25 - Math.max(0, s) * .6 * en; r.shR.rotation.z = .25 + Math.max(0, -s) * .6 * en;
    r.headG.rotation.z = st * .2 - .05; r.headG.position.y = 1.055;
  }
}
// sink to the cobbles: u 0..1 over the fall. Knees first, then over sideways onto the ground (a card on its edge, lying flat to camera)
export function collapse(r, u) {
  r.rest();
  const k = Math.min(1, u / .4), f = Math.max(0, (u - .3) / .7), fe = f * f * (3 - 2 * f);
  r.bodyG.position.y = -k * .11 + fe * .22;
  r.hipL.rotation.z = -k * .5; r.hipR.rotation.z = k * .5;
  r.bodyG.rotation.z = fe * 1.5;
  r.bodyG.position.x = -fe * .1;
  r.shL.rotation.z = -.2 - fe * .4; r.shR.rotation.z = .3 + fe * 2.2;
  r.headG.rotation.z = -fe * .25;
}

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
function cobbleTex() {
  // 2 m x 2 m of worn setts in loose rows: rounded-square stones of grey sandstone and granite, dusty joints
  const n = 1024, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(101);
  x.fillStyle = '#6e6252'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${R() < .5 ? '60,50,40' : '140,126,104'},${.35 * R()})`; x.beginPath(); x.arc(R() * n, R() * n, 1 + R() * 3, 0, TAU); x.fill(); }
  const rows = 20, rh = n / rows;
  const rr = (px, py, w, h, r) => { x.beginPath(); x.roundRect(px - w / 2, py - h / 2, w, h, r); };
  for (let r = 0; r < rows; r++) {
    let px = (r % 2) * rh * .5 - rh;
    while (px < n + rh) {
      const w = rh * (.8 + R() * .45), h = rh * (.82 + R() * .1), cx = px + w / 2, cy = r * rh + rh / 2 + (R() - .5) * 3;
      const l = .82 + R() * .3, hue = R();
      const base = hue < .6 ? [146, 138, 124] : hue < .85 ? [150, 124, 106] : [132, 130, 126];
      const col = base.map(v0 => Math.min(255, v0 * l | 0)), rot = (R() - .5) * .12, rad = w * (.22 + R() * .15);
      for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
        const ex = cx + dx, ey = cy + dy;
        if (ex < -rh || ex > n + rh || ey < -rh || ey > n + rh) continue;
        x.save(); x.translate(ex, ey); x.rotate(rot);
        rr(1.5, 2.5, w - 3, h - 3, rad); x.fillStyle = 'rgba(40,32,24,.45)'; x.fill();
        rr(0, 0, w - 4, h - 4, rad); x.fillStyle = `rgb(${col})`; x.fill();
        const g = x.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, 'rgba(255,248,230,.2)'); g.addColorStop(.5, 'rgba(255,248,230,0)'); g.addColorStop(1, 'rgba(0,0,0,.14)');
        x.fillStyle = g; rr(0, 0, w - 4, h - 4, rad); x.fill();
        for (let k = 0; k < 6; k++) { x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,250,240'},${.08 * R()})`; x.beginPath(); x.arc((R() - .5) * w * .7, (R() - .5) * h * .7, 1 + R() * 3, 0, TAU); x.fill(); }
        x.restore();
      }
      px += w + 1 + R() * 3;
    }
  }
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
function tileTex(base, seed) {
  // beaver-tail roof tiles ("Biberschwanz"): staggered rows of round-ended tiles, each row's shadow under the next
  const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = shadeHex(base, .55); x.fillRect(0, 0, 512, 512);
  const rows = 16, rh = 512 / rows, cols = 12, cw = 512 / cols;
  for (let r = 0; r < rows; r++) for (let k = -1; k <= cols; k++) {
    const cx = k * cw + (r % 2) * cw / 2 + cw / 2, top = r * rh - rh * .6, l = .78 + R() * .4 - (R() < .05 ? .25 : 0);
    x.fillStyle = shadeHex(base, l);
    x.beginPath(); x.moveTo(cx - cw * .46, top); x.lineTo(cx + cw * .46, top); x.lineTo(cx + cw * .46, top + rh * 1.2); x.arc(cx, top + rh * 1.2, cw * .46, 0, Math.PI); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(30,10,5,.55)'; x.lineWidth = 1.5; x.stroke();
    x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(cx - cw * .46, top + rh * 1.55, cw * .92, 4);
    if (R() < .25) { x.fillStyle = `rgba(70,80,40,${.25 * R()})`; x.beginPath(); x.arc(cx + (R() - .5) * 10, top + rh, 4 + R() * 6, 0, TAU); x.fill(); }   // lichen
  }
  return c;
}
function plasterTex(base, seed, n = 512) { return noiseCanvas(n, seed, base, [shadeHex(base, .9), shadeHex(base, 1.06), '#9a8f78'], .18, 700, 26); }
function stoneTex(base, seed) {
  // dressed sandstone blocks
  const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = shadeHex(base, .6); x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { const bw = 128, bx = k * bw + (r % 2) * 64, by = r * 64; x.fillStyle = shadeHex(base, .82 + R() * .3); x.fillRect(bx + 3, by + 3, bw - 6, 58); x.fillStyle = 'rgba(255,240,220,.12)'; x.fillRect(bx + 3, by + 3, bw - 6, 6); }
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

// ---------- the square ----------
const WIND = { value: 0 };
const R = mulberry(77);
const groundM = new THREE.MeshStandardMaterial({ map: tex(cobbleTex(), [24, 24]), roughness: .92 });
groundM.bumpMap = groundM.map; groundM.bumpScale = 1.6;
{
  // macro variation: dirt and dust patches over the repeating cobbles, so the tiling never reads
  const mc = noiseCanvas(512, 7, '#808080', ['#6a6a6a', '#9a9a9a', '#8a7a68'], .35, 500, 60), mt = new THREE.CanvasTexture(mc); mt.wrapS = mt.wrapT = THREE.RepeatWrapping;
  groundM.onBeforeCompile = sh => {
    sh.uniforms.macro = { value: mt };
    sh.fragmentShader = 'uniform sampler2D macro;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 m1 = texture2D(macro, vMapUv * .07).rgb, m2 = texture2D(macro, vMapUv * .23 + .4).rgb;
      diffuseColor.rgb *= mix(vec3(1.), m1 * 2., .6) * mix(vec3(1.), m2 * 2., .3);`);
  };
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(48, 48), groundM); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const far = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: '#5b5040', roughness: 1 }));
far.rotation.x = -Math.PI / 2; far.position.y = -.03; far.receiveShadow = true; scene.add(far);

// houses: gable-fronted, half-timbered, jettied upper floor, beaver-tail roofs. Facade drawn on a canvas at 110 px/m
const FPX = 110;
const windowsLit = [];
function facade(w, h, gable, seed, o) {
  const cw = Math.round(w * FPX), ch = Math.round((h + gable) * FPX), c = P.cv(cw, ch), x = c.getContext('2d'), Rr = mulberry(seed);
  const e = P.cv(cw, ch), ex = e.getContext('2d');                       // emissive: lit windows at night
  const gy = gable * FPX, m = v0 => v0 * FPX;
  x.save(); x.beginPath();
  if (gable > 0) { x.moveTo(0, ch); x.lineTo(0, gy); x.lineTo(cw / 2, 0); x.lineTo(cw, gy); x.lineTo(cw, ch); } else x.rect(0, 0, cw, ch);
  x.closePath(); x.clip();
  x.drawImage(plasterTex(o.plaster, seed, 512), 0, 0, cw, ch);
  const T = o.timber, beam = (x0, y0, x1, y1, wd = .16) => { x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.lineWidth = m(wd); x.strokeStyle = T; x.lineCap = 'butt'; x.stroke(); x.lineWidth = 2; x.strokeStyle = 'rgba(0,0,0,.45)'; x.stroke(); };
  // floors
  const floors = o.floors, fh = h / floors;
  for (let f = 0; f <= floors; f++) beam(0, gy + m(f * fh), cw, gy + m(f * fh), .2);
  const bays = Math.max(2, Math.round(w / 1.3));
  for (let f = 0; f < floors; f++) {
    const y0 = gy + m(f * fh), y1 = y0 + m(fh);
    for (let b = 0; b <= bays; b++) beam(cw * b / bays, y0, cw * b / bays, y1, .16);
    beam(0, y0 + m(fh * .62), cw, y0 + m(fh * .62), .1);                                         // sill rail
    for (let b = 0; b < bays; b++) {
      const bx0 = cw * b / bays, bx1 = cw * (b + 1) / bays, mid = (bx0 + bx1) / 2;
      if ((b + f) % 2 === 0 || b === 0 || b === bays - 1) {   // braces: the "man" figure / cross under the sill
        beam(bx0, y1, mid, y0 + m(fh * .62), .1); beam(bx1, y1, mid, y0 + m(fh * .62), .1);
      }
      if (b > 0 && b < bays - 1 || bays === 2) {
        // window: leaded bullseye glass, frame, shutters
        const wx0 = bx0 + m(.18), wx1 = bx1 - m(.18), wy0 = y0 + m(fh * .2), wy1 = y0 + m(fh * .58);
        x.fillStyle = '#2a2a30'; x.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
        const gr = x.createLinearGradient(wx0, wy0, wx1, wy1); gr.addColorStop(0, 'rgba(170,190,200,.55)'); gr.addColorStop(1, 'rgba(60,70,80,.3)'); x.fillStyle = gr; x.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
        ex.fillStyle = '#ffb860'; ex.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
        x.strokeStyle = 'rgba(30,30,30,.6)'; x.lineWidth = 1; ex.strokeStyle = '#3a2410'; ex.lineWidth = 1.5;
        for (let yy = wy0 + 5; yy < wy1; yy += 9) for (let xx = wx0 + 5; xx < wx1; xx += 9) { for (const k of [x, ex]) { k.beginPath(); k.arc(xx, yy, 4, 0, TAU); k.stroke(); } }
        for (const k of [x, ex]) { k.fillStyle = T; k.fillRect((wx0 + wx1) / 2 - 3, wy0, 6, wy1 - wy0); k.fillRect(wx0, (wy0 + wy1) / 2 - 3, wx1 - wx0, 6); }
        x.lineWidth = m(.07); x.strokeStyle = T; x.strokeRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
        if (o.shutter) for (const s of [-1, 1]) { const sx = s < 0 ? wx0 - m(.36) : wx1 + m(.02); x.fillStyle = o.shutter; x.fillRect(sx, wy0, m(.34), wy1 - wy0); x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 2; x.strokeRect(sx, wy0, m(.34), wy1 - wy0); for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(sx + m(.085) * k, wy0); x.lineTo(sx + m(.085) * k, wy1); x.stroke(); } }
        if (o.flowers && f === floors - 1) { x.fillStyle = '#5a3a22'; x.fillRect(wx0 - 4, wy1 + 2, wx1 - wx0 + 8, m(.14)); for (let k = 0; k < 9; k++) { x.fillStyle = Rr() < .5 ? '#c0392b' : '#3d6a2c'; x.beginPath(); x.arc(wx0 + Rr() * (wx1 - wx0), wy1 - 2, 4 + Rr() * 4, 0, TAU); x.fill(); } }
      }
    }
  }
  // gable: posts converging on the ridge, a collar beam, a small attic window
  if (gable > 0) {
    beam(0, gy, cw / 2, 0, .2); beam(cw, gy, cw / 2, 0, .2);
    beam(cw * .25, gy * .5, cw * .75, gy * .5, .12);
    beam(cw / 2, 0, cw / 2, gy, .14); beam(cw * .25, gy, cw * .25, gy * .5, .12); beam(cw * .75, gy, cw * .75, gy * .5, .12);
    const aw = m(.5), ah = m(.6), ax = cw / 2 + m(.3), ay = gy * .45;
    x.fillStyle = '#2a2a30'; x.fillRect(ax, ay, aw, ah); ex.fillStyle = '#ffb860'; if (Rr() < .5) ex.fillRect(ax, ay, aw, ah);
    x.lineWidth = m(.06); x.strokeStyle = T; x.strokeRect(ax, ay, aw, ah);
    beam(cw * .3, gy * .9, cw * .45, gy * .6, .1);
  }
  // ground floor: plank door with iron strap hinges, maybe a shop counter window
  if (o.door != null) {
    const dw = m(1.05), dh = m(2.05), dx = cw * o.door - dw / 2, dy = ch - dh;
    x.fillStyle = '#1a120c'; x.fillRect(dx - 6, dy - 6, dw + 12, dh + 6);
    x.drawImage(plankTex(o.doorCol || '#6b4a2e', seed + 5, 8), dx, dy, dw, dh);
    x.strokeStyle = '#2a2420'; x.lineWidth = m(.05); for (const hy of [.2, .8]) { x.beginPath(); x.moveTo(dx, dy + dh * hy); x.lineTo(dx + dw * .75, dy + dh * hy); x.stroke(); }
    x.fillStyle = '#2a2420'; x.beginPath(); x.arc(dx + dw * .85, dy + dh * .52, 5, 0, TAU); x.fill();
    x.lineWidth = m(.14); x.strokeStyle = T; x.strokeRect(dx - 4, dy - 4, dw + 8, dh + 8);
  }
  if (o.shop != null) {
    const sw = m(1.6), sh = m(1.1), sx = cw * o.shop - sw / 2, sy = ch - m(.9) - sh;
    x.fillStyle = '#1e1610'; x.fillRect(sx, sy, sw, sh); ex.fillStyle = '#ff9a40'; ex.fillRect(sx, sy, sw, sh);
    for (let k = 0; k < 6; k++) { x.fillStyle = '#c99a5a'; x.beginPath(); x.ellipse(sx + m(.2) + k * m(.24), sy + sh - m(.18), m(.1), m(.07), 0, 0, TAU); x.fill(); x.strokeStyle = '#6b4520'; x.lineWidth = 1.5; x.stroke(); }   // loaves
    x.drawImage(plankTex('#7a5634', seed + 9, 6), sx - m(.1), sy + sh, sw + m(.2), m(.16));
    x.lineWidth = m(.12); x.strokeStyle = T; x.strokeRect(sx, sy, sw, sh);
  }
  // weathering: damp at the foot, soot under the eaves
  const dg = x.createLinearGradient(0, ch - m(.8), 0, ch); dg.addColorStop(0, 'rgba(60,50,35,0)'); dg.addColorStop(1, 'rgba(60,50,35,.5)'); x.fillStyle = dg; x.fillRect(0, ch - m(.8), cw, m(.8));
  x.restore();
  // paper rim
  x.beginPath(); if (gable > 0) { x.moveTo(1, ch); x.lineTo(1, gy); x.lineTo(cw / 2, 1); x.lineTo(cw - 1, gy); x.lineTo(cw - 1, ch); } else x.rect(1, 1, cw - 2, ch - 2);
  x.lineWidth = 3; x.strokeStyle = P.INK; x.stroke();
  return { c, e };
}
const houseGroups = [];
function house(px, pz, rotY, w, h, gable, d, seed, o) {
  const g = new THREE.Group(); g.position.set(px, 0, pz); g.rotation.y = rotY;
  const jet = .32, h1 = h * (o.h1 || .36), h2 = h - h1;
  const plaster = new THREE.MeshStandardMaterial({ map: tex(plasterTex(o.plaster, seed + 1, 256), [2, 2]), roughness: 1 });
  // lower storey: facade plane + body box
  const fl = facade(w, h1, 0, seed, { ...o, floors: 1, flowers: false, shutter: null });
  const fu = facade(w, h2, gable, seed + 50, { ...o, floors: o.floors - 1 || 1, door: null, shop: null });
  const mk = (f, fw, fh, y, z) => {
    const t = tex(f.c), em = new THREE.CanvasTexture(f.e); em.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .95, emissive: '#ffffff', emissiveMap: em, emissiveIntensity: 0 });
    mat.bumpMap = t; mat.bumpScale = 1.2;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), mat); m.position.set(0, y + fh / 2, z); m.castShadow = true; m.receiveShadow = true;
    m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5 });
    g.add(m); windowsLit.push(mat); return m;
  };
  mk(fl, w, h1, 0, .002); mk(fu, w, h2 + gable, h1, jet + .002);
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(w, h1, d), plaster); b1.position.set(0, h1 / 2, -d / 2); b1.castShadow = b1.receiveShadow = true; g.add(b1);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(w, h2, d + jet), plaster); b2.position.set(0, h1 + h2 / 2, -(d + jet) / 2 + jet); b2.castShadow = b2.receiveShadow = true; g.add(b2);
  // jetty: the floor joists' ends under the overhang
  const jm = new THREE.MeshStandardMaterial({ color: o.timber, roughness: .9 });
  for (let k = 0; k < Math.round(w / .45); k++) { const j = new THREE.Mesh(new THREE.BoxGeometry(.12, .14, jet + .06), jm); j.position.set(-w / 2 + .22 + k * .45, h1 - .07, jet / 2); j.castShadow = true; g.add(j); }
  // gable roof back over the depth (the gable wall is the front facade's alpha-cut triangle)
  const tile = tex(tileTex(o.roof, seed + 3), [w * .6, d * .45]);
  const slope = Math.hypot(w / 2, gable), ang = Math.atan2(gable, w / 2);
  const roofM = new THREE.MeshStandardMaterial({ map: tile, roughness: .85, side: THREE.DoubleSide }); roofM.bumpMap = tile; roofM.bumpScale = 2;
  for (const s of [-1, 1]) {
    const rf = new THREE.Mesh(new THREE.PlaneGeometry(slope + .3, d + jet + .5), roofM);
    rf.rotation.order = 'ZXY'; rf.rotation.set(-Math.PI / 2, 0, 0);
    const pg = new THREE.Group(); pg.position.set(s * w / 4, h + gable / 2 + .06, -(d + jet) / 2 + jet + .15); pg.rotation.z = -s * ang; pg.add(rf); rf.castShadow = rf.receiveShadow = true; g.add(pg);
  }
  // gable infill behind the facade so the roof never shows sky through
  const tri = new THREE.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, gable); tri.closePath();
  const tg = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: d + jet - .05, bevelEnabled: false }), plaster); tg.position.set(0, h, -d + .0); tg.castShadow = true; g.add(tg);
  // barge boards along the gable edge
  for (const s of [-1, 1]) { const bb = new THREE.Mesh(new THREE.BoxGeometry(slope + .25, .12, .1), jm); bb.position.set(s * w / 4, h + gable / 2 + .02, jet + .06); bb.rotation.z = -s * ang; bb.castShadow = true; g.add(bb); }
  scene.add(g); houseGroups.push(g);
  return g;
}
const PL = ['#e9dcc0', '#e6c98e', '#e3b9a4', '#d7d2c0', '#ecd9a8', '#cfd6d0', '#e8c6a0'];
const TM = ['#4a2e1e', '#5a2a1e', '#3a2a20', '#6a3a24'];
const RF = ['#a6472c', '#94402a', '#b5583a', '#8a3a28'];
const SH = ['#3f6a5a', '#7a2f28', '#3f5a7a', '#5a6a3a', null];
// back row (z = -9, facing the square), with the street to the cathedral at x -5..-3
const backRow = [[-13.2, 5.2, 11, 4.4], [-8.4, 4.4, 9.5, 3.8], [-1.0, 4.6, 10.5, 4.2, 'troffea'], [3.9, 5.2, 11.5, 4.6], [9.0, 5.0, 10, 4.2], [14.2, 5.4, 11, 4.6]];
backRow.forEach(([x0, w, h, gab, tag], i) => house(x0, -9, 0, w, h, gab, 7, 200 + i * 7, { plaster: PL[i % 7], timber: TM[i % 4], roof: RF[i % 4], shutter: SH[i % 5], floors: 3, door: tag === 'troffea' ? .4 : (i % 2 ? .3 : .7), doorCol: tag === 'troffea' ? '#3f5a7a' : null, flowers: i % 2 === 0 }));
// the cathedral street: two houses either side going back, shaping a narrow view
house(-6.15, -16, Math.PI / 2, 6, 10, 3.6, 5, 260, { plaster: PL[3], timber: TM[0], roof: RF[1], shutter: SH[2], floors: 3, door: .5 });
house(-3.35, -16, -Math.PI / 2, 6, 11, 3.8, 5, 267, { plaster: PL[1], timber: TM[3], roof: RF[2], shutter: SH[0], floors: 3, door: .5 });
// left row (x = -9.5, facing +x), right row with the bakery (x = 9.5, facing -x)
[[-6.0, 5.0, 10, 4.0], [-0.8, 5.4, 11, 4.4], [4.6, 5.4, 9.5, 4.0], [10, 5.4, 10, 4.2]].forEach(([z0, w, h, gab], i) => house(-9.6, z0, Math.PI / 2, w, h, gab, 7, 300 + i * 7, { plaster: PL[(i + 3) % 7], timber: TM[(i + 1) % 4], roof: RF[(i + 2) % 4], shutter: SH[(i + 1) % 5], floors: 3, door: .5, flowers: i % 2 }));
[[-6.0, 5.0, 10.5, 4.2], [-0.6, 5.6, 10, 4.4, 'bakery'], [4.8, 5.0, 11, 4.2], [10, 5.4, 10, 4.0]].forEach(([z0, w, h, gab, tag], i) => house(9.6, z0, -Math.PI / 2, w, h, gab, 7, 400 + i * 7, { plaster: PL[(i + 5) % 7], timber: TM[(i + 2) % 4], roof: RF[(i + 1) % 4], shutter: SH[(i + 3) % 5], floors: 3, door: tag === 'bakery' ? .25 : .5, shop: tag === 'bakery' ? .68 : null, flowers: (i + 1) % 2 }));
// front row behind the camera's usual position (seen in reverse and high shots)
[[-11, 5.6, 10, 4.2], [-5.4, 5.6, 11, 4.4], [.2, 5.6, 10, 4.2], [5.8, 5.6, 10.5, 4.2], [11.4, 5.6, 10, 4.2]].forEach(([x0, w, h, gab], i) => house(x0, 13, Math.PI, w, h, gab, 7, 500 + i * 7, { plaster: PL[(i + 2) % 7], timber: TM[i % 4], roof: RF[(i + 3) % 4], shutter: SH[(i + 2) % 5], floors: 3, door: .5 }));

// the pretzel sign over the bakery door: iron bracket and a gilded pretzel card
{
  const g = new THREE.Group(); g.position.set(9.58, 2.9, -.8); g.rotation.y = -Math.PI / 2;
  const iron = new THREE.MeshStandardMaterial({ color: '#1e1c1a', roughness: .5, metalness: .6 });
  const arm = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, 1.1), iron); arm.position.set(0, 0, .55); g.add(arm);
  const brace = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .8), iron); brace.position.set(0, -.25, .3); brace.rotation.x = .6; g.add(brace);
  const pc = P.cv(400, 360), x = pc.getContext('2d');
  x.lineCap = 'round'; x.lineJoin = 'round';
  const pr = () => { x.beginPath(); x.moveTo(110, 330); x.bezierCurveTo(60, 200, 40, 40, 200, 40); x.bezierCurveTo(360, 40, 340, 200, 290, 330); x.moveTo(110, 330); x.bezierCurveTo(180, 230, 260, 160, 230, 110); x.moveTo(290, 330); x.bezierCurveTo(220, 230, 140, 160, 170, 110); };
  pr(); x.lineWidth = 64; x.strokeStyle = P.INK; x.stroke(); pr(); x.lineWidth = 52; x.strokeStyle = '#c98a3a'; x.stroke(); pr(); x.lineWidth = 18; x.strokeStyle = 'rgba(255,230,160,.45)'; x.stroke();
  const RS = mulberry(55); for (let k = 0; k < 40; k++) { x.fillStyle = '#fff8ea'; x.fillRect(60 + RS() * 280, 50 + RS() * 270, 6, 4); }
  const pm = cardMesh(pc, { W: 400, H: 360, ax: 200, ay: 0 }, 700); pm.mesh.position.set(0, -.04, 1.0); pm.mesh.rotation.y = Math.PI / 2; g.add(pm.mesh);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .06), iron); chain.position.set(0, -.03, 1.0); g.add(chain);
  scene.add(g);
}
// well, barrels, a cart, crates
const lathe = (pts, mat, seg = 20) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), mat); m.castShadow = m.receiveShadow = true; return m; };
const stoneM = new THREE.MeshStandardMaterial({ map: tex(stoneTex('#b98a6e', 6), [3, 1]), roughness: .95 }); stoneM.bumpMap = stoneM.map; stoneM.bumpScale = 3;
const woodM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#7a5634', 12), [1, 1]), roughness: .9 }); woodM.bumpMap = woodM.map; woodM.bumpScale = 2;
const ironM = new THREE.MeshStandardMaterial({ color: '#25221f', roughness: .5, metalness: .5 });
const WELL = v(3.6, 0, -3.2);
{
  const g = new THREE.Group(); g.position.copy(WELL);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(.85, .9, .85, 28, 1, true), stoneM); ring.position.y = .425; ring.castShadow = ring.receiveShadow = true; g.add(ring);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(.68, .68, .85, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#3a3028', side: THREE.BackSide })); inner.position.y = .425; g.add(inner);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(.78, .11, 8, 32), stoneM); lip.rotation.x = Math.PI / 2; lip.position.y = .86; lip.castShadow = true; g.add(lip);
  const water = new THREE.Mesh(new THREE.CircleGeometry(.68, 24), new THREE.MeshStandardMaterial({ color: '#1a2228', roughness: .1 })); water.rotation.x = -Math.PI / 2; water.position.y = .45; g.add(water);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.13, 2.0, .13), woodM); p.position.set(s * .8, 1.0, 0); p.castShadow = true; g.add(p); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.8), woodM); bar.rotation.z = Math.PI / 2; bar.position.y = 1.75; bar.castShadow = true; g.add(bar);
  const roofW = new THREE.Mesh(new THREE.ConeGeometry(1.25, .7, 4, 1), new THREE.MeshStandardMaterial({ map: tex(tileTex('#9a4a2c', 9), [3, 1]), roughness: .85 })); roofW.rotation.y = Math.PI / 4; roofW.position.y = 2.33; roofW.castShadow = true; g.add(roofW);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .7), new THREE.MeshStandardMaterial({ color: '#b8a070' })); rope.position.set(.15, 1.4, 0); g.add(rope);
  const bucket = lathe([[0, 0], [.13, 0], [.16, .24], [0, .24]], woodM, 14); bucket.position.set(.15, .86, 0); g.add(bucket);
  scene.add(g);
}
function barrel(x0, z0, ry = 0) {
  const g = new THREE.Group(); g.position.set(x0, 0, z0); g.rotation.y = ry;
  const pts = []; for (let i = 0; i <= 10; i++) { const y = i / 10 * .9; pts.push([.3 + Math.sin(i / 10 * Math.PI) * .06, y]); }
  const b = lathe(pts, woodM); g.add(b);
  for (const y of [.12, .78]) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(.335, .014, 6, 28), ironM); hoop.rotation.x = Math.PI / 2; hoop.position.y = y; g.add(hoop); }
  const lid = new THREE.Mesh(new THREE.CircleGeometry(.3, 20), woodM); lid.rotation.x = -Math.PI / 2; lid.position.y = .9; g.add(lid);
  scene.add(g);
}
barrel(7.9, -2.4); barrel(8.4, -1.6, 1); barrel(-7.8, -7.4); barrel(-7.2, -7.9, 2); barrel(8.6, 3.4, .3);
for (const [cx, cz, s, ry] of [[7.6, -3.3, .5, .2], [-8.2, 2.5, .6, .5], [-7.6, 2.0, .45, -.3]]) { const cr = new THREE.Mesh(new THREE.BoxGeometry(s, s * .8, s), woodM); cr.position.set(cx, s * .4, cz); cr.rotation.y = ry; cr.castShadow = cr.receiveShadow = true; scene.add(cr); }
{ // a hand cart, shafts resting on the cobbles
  const g = new THREE.Group(); g.position.set(-7.2, 0, -3.6); g.rotation.y = .6;
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.2, .08, .9), woodM); bed.position.set(0, .55, 0); bed.rotation.z = -.12; g.add(bed);
  for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(1.2, .25, .05), woodM); side.position.set(0, .68, s * .43); side.rotation.z = -.12; g.add(side); const w = new THREE.Mesh(new THREE.TorusGeometry(.42, .05, 6, 18), woodM); w.position.set(.15, .42, s * .52); g.add(w); for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.03, .8, .03), woodM); sp.position.copy(w.position); sp.rotation.z = k * Math.PI / 6; g.add(sp); } const sh = new THREE.Mesh(new THREE.BoxGeometry(1.4, .06, .06), woodM); sh.position.set(-1.1, .3, s * .35); sh.rotation.z = -.3; g.add(sh); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); scene.add(g);
}
// the stage (built for beat 8): plank deck on posts, steps, a striped cloth hung behind
const stage = new THREE.Group(); stage.position.set(5.4, 0, -6.4); stage.visible = false;
{
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, .12, 2.4), new THREE.MeshStandardMaterial({ map: tex(plankTex('#8a6440', 31), [3, 1]), roughness: .9 })); deck.position.y = .9; deck.material.bumpMap = deck.material.map; deck.material.bumpScale = 2; stage.add(deck);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(4.2, .9, .04), new THREE.MeshStandardMaterial({ map: tex(plankTex('#6e4e30', 33, 20), [1, 1]), roughness: .9 })); skirt.position.set(0, .45, 1.18); stage.add(skirt);
  for (const [px, pz] of [[-2, -1.1], [2, -1.1], [-2, 1.1], [2, 1.1]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.14, 3.0, .14), woodM); p.position.set(px, 1.5, pz); stage.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(4.3, .12, .12), woodM); top.position.set(0, 2.95, -1.1); stage.add(top);
  for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(.9, .3 * (k + 1), .32), woodM); st.position.set(2.6, .15 * (k + 1), .6 - k * .32); stage.add(st); }
  const cc = P.cv(512, 256), x = cc.getContext('2d'); for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#e8d8b0' : '#b3261e'; x.fillRect(k * 64, 0, 64, 256); } x.fillStyle = 'rgba(0,0,0,.2)'; for (let k = 0; k < 16; k++) x.fillRect(k * 32 + 28, 0, 4, 256);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 1.8, 24, 1), new THREE.MeshStandardMaterial({ map: tex(cc), roughness: 1, side: THREE.DoubleSide }));
  const pa = cloth.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 6) * .05); cloth.geometry.computeVertexNormals();
  cloth.position.set(0, 2.0, -1.12); stage.add(cloth);
  stage.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
}
scene.add(stage);
// torches on wall brackets: flame card + glow + point light (first one throws shadows)
const torches = [];
function torch(p, shadow = false) {
  const g = new THREE.Group(); g.position.copy(p);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(.03, .025, .55), woodM); stick.rotation.x = .35; stick.castShadow = true; g.add(stick);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(.05, .035, .14, 8), new THREE.MeshStandardMaterial({ color: '#2a1e14', roughness: 1 })); head.position.set(0, .27, .1); head.rotation.x = .35; g.add(head);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(.22, .44), new THREE.MeshBasicMaterial({ map: flameT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); fl.position.set(0, .5, .12); g.add(fl);
  const fl2 = fl.clone(); fl2.rotation.y = Math.PI / 2; g.add(fl2);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffae5c', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.set(0, .44, .12); glow.scale.setScalar(1.3); g.add(glow);
  const light = new THREE.PointLight('#ff9a48', 0, 16, 1.8); light.position.set(0, .5, .3);
  if (shadow) { light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -.004; light.shadow.normalBias = .04; light.shadow.radius = 3; }
  g.add(light); scene.add(g);
  const T = { g, fl, fl2, glow, light, on: 0, seed: torches.length * 1.7 }; torches.push(T); return T;
}
torch(v(-.2, 2.4, -8.62), true); torch(v(6.4, 2.5, -8.62)); torch(v(9.2, 2.5, 1.7)).g.rotation.y = -Math.PI / 2; torch(v(-9.2, 2.5, -2.6)).g.rotation.y = Math.PI / 2;
const stageTorch = torch(v(3.0, 2.6, -6.6)); stageTorch.g.visible = false;
// one torch in a stand on the square (beat 13): the last light
const lastTorch = torch(v(1.2, 1.55, -1.0), false); lastTorch.g.visible = false;
{ const st = new THREE.Mesh(new THREE.CylinderGeometry(.04, .06, 1.55), ironM); st.position.set(0, -.78, 0); lastTorch.g.add(st); const foot = new THREE.Mesh(new THREE.CylinderGeometry(.2, .24, .06, 12), ironM); foot.position.set(0, -1.52, 0); lastTorch.g.add(foot); }
export function torchesSet(t, on, list = torches) {
  for (const T of list) {
    const f = .8 + .12 * Math.sin(t * 23 + T.seed) + .07 * Math.sin(t * 57 + T.seed * 3) + .05 * Math.sin(t * 9.3 + T.seed);
    const k = (T.on ?? on) * on;
    T.light.intensity = 9 * k * f; T.glow.material.opacity = .9 * k * f; T.fl.visible = T.fl2.visible = k > .02;
    T.fl.scale.set(1 + .06 * Math.sin(t * 31 + T.seed), f * k, 1); T.fl2.scale.copy(T.fl.scale);
  }
}

// the cathedral: red sandstone west front with one spire (seen down the street, far behind the roofs)
{
  const g = new THREE.Group(); g.scale.setScalar(.62); g.position.set(-4.75 + 6.2 * .62, 0, -46);   // spire on the axis of the street off the square
  const red = new THREE.MeshStandardMaterial({ map: tex(stoneTex('#c08a74', 41), [4, 10]), roughness: .95, color: '#d8b0a0' });
  const front = new THREE.Mesh(new THREE.BoxGeometry(20, 42, 8), red); front.position.set(0, 21, 0); g.add(front);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(7.5, 22, 7.5), red); tower.position.set(-6.2, 53, 0); g.add(tower);
  const oct = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 12, 8), red); oct.position.set(-6.2, 70, 0); g.add(oct);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.2, 26, 8), red); spire.position.set(-6.2, 89, 0); g.add(spire);
  for (let k = 0; k < 4; k++) { const tur = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 14, 6), red); tur.position.set(-6.2 + (k % 2 ? 3.6 : -3.6), 70, k < 2 ? 3.6 : -3.6); g.add(tur); }
  const slitM = new THREE.MeshStandardMaterial({ color: '#1e161a', roughness: 1 });
  for (const [sx, sy, sh] of [[-7.4, 48, 9], [-5.0, 48, 9], [-7.4, 58, 6], [-5.0, 58, 6], [-6.2, 70, 8]]) { const sl = new THREE.Mesh(new THREE.BoxGeometry(.9, sh, .3), slitM); sl.position.set(sx, sy, 3.85 + (sy === 70 ? -.7 : 0)); g.add(sl); }
  for (let k = 0; k < 8; k++) { const pin = new THREE.Mesh(new THREE.ConeGeometry(.5, 4, 6), red); pin.position.set(-6.2 + Math.cos(k * Math.PI / 4) * 4.2, 66, Math.sin(k * Math.PI / 4) * 4.2); g.add(pin); }
  for (let k = 0; k < 6; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(2.8 - k * .42, .18, 4, 8), red); ring.rotation.x = Math.PI / 2; ring.position.set(-6.2, 79 + k * 3.4, 0); g.add(ring); }
  const rose = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24), new THREE.MeshStandardMaterial({ color: '#3a2a30', roughness: .4 })); rose.position.set(0, 26, 4.02); g.add(rose);
  for (let k = 0; k < 12; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.25, 8, .2), red); sp.position.set(0, 26, 4.05); sp.rotation.z = k * Math.PI / 12; g.add(sp); }
  for (let k = -2; k <= 2; k++) { const arch = new THREE.Mesh(new THREE.BoxGeometry(2.2, 9, .4), new THREE.MeshStandardMaterial({ color: '#2a2024' })); arch.position.set(k * 3.6, 4.5, 4.1); g.add(arch); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  scene.add(g);
}

// ---------- the hill shrine (beat 11), far away at x = 300 ----------
const SHRINE = v(300, 0, 0);
{
  const g = new THREE.Group(); g.position.copy(SHRINE);
  const hc = noiseCanvas(1024, 61, '#5f7a3a', ['#4a6230', '#79904a', '#8a8a4a', '#6a5a3a'], .35, 4000, 30), hx = hc.getContext('2d');
  hx.strokeStyle = '#8a7556'; hx.lineWidth = 60; hx.lineCap = 'round'; hx.globalAlpha = .9; hx.beginPath(); hx.moveTo(512, 1024); hx.bezierCurveTo(420, 800, 640, 640, 520, 470); hx.stroke(); hx.globalAlpha = 1;
  const hill = new THREE.Mesh(new THREE.PlaneGeometry(80, 80, 80, 80), new THREE.MeshStandardMaterial({ map: tex(hc), roughness: 1 }));
  const pa = hill.geometry.attributes.position;
  for (let i = 0; i < pa.count; i++) { const x0 = pa.getX(i), y0 = pa.getY(i); pa.setZ(i, Math.max(0, (y0 - 0) * .18) + Math.sin(x0 * .2) * .4 + Math.sin(y0 * .33 + 1) * .3); }
  hill.geometry.computeVertexNormals(); hill.rotation.x = -Math.PI / 2; hill.receiveShadow = true; g.add(hill);
  // chapel at the top of the path
  const cp = new THREE.Group(); cp.position.set(.6, 1.9, -11); g.add(cp);
  const wallM = new THREE.MeshStandardMaterial({ map: tex(plasterTex('#ece4d2', 71, 256), [2, 2]), roughness: 1 });
  const nave = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.6, 6.5), wallM); nave.position.y = 1.8; cp.add(nave);
  const roofT = tex(tileTex('#a9442a', 73), [3, 3]);
  for (const s of [-1, 1]) { const pg = new THREE.Group(); pg.position.set(s * 1.1, 4.68, 0); pg.rotation.z = -s * .76; const rf = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 7.1), new THREE.MeshStandardMaterial({ map: roofT, roughness: .85, side: THREE.DoubleSide })); rf.rotation.x = -Math.PI / 2; pg.add(rf); cp.add(pg); }
  const gab = new THREE.Shape(); gab.moveTo(-2.2, 0); gab.lineTo(2.2, 0); gab.lineTo(0, 2.1); gab.closePath();
  const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(gab, { depth: 6.5, bevelEnabled: false }), wallM); gm.position.set(0, 3.6, -3.25); cp.add(gm);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.1), new THREE.MeshStandardMaterial({ map: tex(plankTex('#5a3a22', 75, 8)), roughness: .9 })); door.position.set(0, 1.05, 3.26); cp.add(door);
  const arch = new THREE.Mesh(new THREE.CircleGeometry(.6, 16, 0, Math.PI), door.material); arch.position.set(0, 2.1, 3.26); cp.add(arch);
  const bell = new THREE.Mesh(new THREE.BoxGeometry(.9, 1.4, .5), wallM); bell.position.set(0, 6.3, 3.0); cp.add(bell);
  const bh = new THREE.Mesh(new THREE.BoxGeometry(.5, .6, .52), new THREE.MeshStandardMaterial({ color: '#2a2420' })); bh.position.set(0, 6.4, 3.0); cp.add(bh);
  const bl = lathe([[0, 0], [.2, 0], [.16, .1], [.1, .3], [0, .32]], new THREE.MeshStandardMaterial({ color: '#b08a3a', metalness: .7, roughness: .35 }), 14); bl.position.set(0, 6.2, 3.0); cp.add(bl);
  const cross = new THREE.Group(); cross.position.set(0, 7.25, 3.0); cp.add(cross);
  for (const [w0, h0, y0] of [[.1, .7, 0], [.42, .1, .12]]) { const cb = new THREE.Mesh(new THREE.BoxGeometry(w0, h0, .1), ironM); cb.position.y = y0; cross.add(cb); }
  const winM = new THREE.MeshStandardMaterial({ color: '#2a2a34', emissive: '#ffcf8a', emissiveIntensity: .4 }); for (const z0 of [-1.5, 1]) { const wn = new THREE.Mesh(new THREE.PlaneGeometry(.5, 1), winM); wn.position.set(2.21, 2.2, z0); wn.rotation.y = Math.PI / 2; cp.add(wn); }
  cp.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  // trees: paper card firs and beeches either side of the path
  const treeC = (kind, seed) => {
    const c = P.cv(400, 800), x = c.getContext('2d'), Rr = mulberry(seed);
    x.fillStyle = '#4a3222'; x.fillRect(185, 560, 30, 240); x.strokeStyle = P.INK; x.lineWidth = 4; x.strokeRect(185, 560, 30, 240);
    if (kind === 'fir') for (let k = 0; k < 6; k++) { const y = 80 + k * 90, w0 = 50 + k * 28; const pts = P.cutPoly([[200, y - 60], [200 + w0, y + 70], [200 - w0, y + 70]], seed + k, 5, 4); P.card(x, pts, k % 2 ? '#2e5a34' : '#356a3c', { lw: 4 }); }
    else for (let k = 0; k < 7; k++) { const cx = 200 + (Rr() - .5) * 160, cy = 160 + Rr() * 360, r = 90 + Rr() * 50; P.card(x, P.cutEllipse(cx, cy, r, r * .85, seed + k, 26, .06), ['#5a8a3a', '#4f7a34', '#6a9a44'][k % 3], { lw: 4 }); }
    return c;
  };
  const RR = mulberry(81);
  for (let k = 0; k < 26; k++) {
    const side = k % 2 ? 1 : -1, z0 = -18 + RR() * 30, x0 = side * (3 + RR() * 9) + Math.sin(z0 * .2) * 1.5;
    const tm = cardMesh(treeC(RR() < .5 ? 'fir' : 'beech', 90 + k), { W: 400, H: 800, ax: 200, ay: 800 }, 120 + RR() * 60);
    tm.mesh.position.set(x0, Math.max(0, -z0 * .18) + Math.sin(x0 * .2) * .4 - .1, z0); tm.mesh.rotation.y = (RR() - .5) * .5; g.add(tm.mesh);
  }
  // mountains: layered paper ridges in the distance
  for (let k = 0; k < 3; k++) {
    const c = P.cv(2048, 512), x = c.getContext('2d'), Rr = mulberry(120 + k), pts = [[0, 512]];
    for (let i = 0; i <= 20; i++) pts.push([i * 102.4, 120 + k * 60 + Rr() * 180 - (i % 4 === 1 ? 90 : 0)]);
    pts.push([2048, 512]);
    P.card(x, pts, ['#6a7f9a', '#56708a', '#4a5f6e'][k], { lw: 4 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(220 - k * 40, 55 - k * 10), new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, alphaTest: .5, roughness: 1, fog: true }));
    m.position.set(0, 18 - k * 3, -140 + k * 30); g.add(m);
  }
  scene.add(g);
}

// ---------- sky and moods ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, stars: { value: 0 }, moon: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `varying vec3 vD; uniform vec3 top, hor, glow, sunDir; uniform float stars, moon;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
    void main(){ float y = max(vD.y, 0.); vec3 c = mix(hor, top, pow(y, .55));
      float s = max(dot(vD, normalize(sunDir)), 0.); c += glow * pow(s, 8.) * .6 + glow * pow(s, 400.) * (1. + moon * 3.);
      if (stars > 0.) { vec3 q = floor(vD * 420.); float st = step(.9965, h(q)) * smoothstep(.05, .35, vD.y); c += vec3(st) * stars * (.5 + .5 * h(q + 1.)); }
      gl_FragColor = vec4(c, 1.); }`
}));
scene.add(sky);
const hemi = new THREE.HemisphereLight('#bcd3ff', '#3a3324', 1); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff', 3); key.castShadow = true;
key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 140 });
key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 2;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#7f9ccc', 0); fill.position.set(-2, 3, 8); scene.add(fill);
const MOODS = {
  // hot gold afternoon: low western sun raking across the square
  day:   { top: '#5f9ad8', hor: '#f2dcb0', glow: '#fff0c8', stars: 0, moon: 0, key: '#ffdca8', ki: 3.6, kp: [-9, 16, 8], hemi: '#c4d8ff', hg: '#7a6648', hi: 1.15, fog: '#e8d6b4', fogD: .006, win: 0, torch: 0, fill: 0, vig: .28, warm: .45, bloom: .14, sat: 1.06, con: .1 },
  dusk:  { top: '#2c3a6a', hor: '#f49a5e', glow: '#ffa060', stars: .2, moon: 0, key: '#ff9a5c', ki: 2.0, kp: [16, 5, 8], hemi: '#8a8ab8', hg: '#4a3a2a', hi: .85, fog: '#8a6070', fogD: .014, win: 1.2, torch: .6, fill: .5, vig: .42, warm: .2, bloom: .26, sat: 1.0, con: .12 },
  night: { top: '#060a18', hor: '#24345a', glow: '#cfe0ff', stars: 1, moon: 1, key: '#9ab8ff', ki: 1.0, kp: [-6, 16, 10], hemi: '#3a5288', hg: '#1a1416', hi: .6, fog: '#18223a', fogD: .018, win: 2.0, torch: 1, fill: .45, vig: .55, warm: 0, bloom: .34, sat: .9, con: .16 },
  dawn:  { top: '#6a86b8', hor: '#f6c49a', glow: '#ffd8a8', stars: 0, moon: 0, key: '#ffc690', ki: 2.0, kp: [-14, 6, 14], hemi: '#a8b8d8', hg: '#4a4030', hi: .8, fog: '#d8c0b4', fogD: .012, win: 0, torch: 0, fill: .2, vig: .3, warm: .3, bloom: .2, sat: 1.0, con: .08 },
  black: { top: '#000000', hor: '#020306', glow: '#000000', stars: .2, moon: 0, key: '#8fb0ff', ki: .1, kp: [-8, 16, -20], hemi: '#101828', hg: '#000000', hi: .12, fog: '#04060a', fogD: .05, win: 0, torch: 1, fill: .1, vig: .7, warm: 0, bloom: .4, sat: .8, con: .2 },
};
const cA = new THREE.Color(), cB = new THREE.Color();
const mixC = (a, b, u, out) => out.set(cA.set(a).lerp(cB.set(b), u));
const lin = (a, b, u) => a + (b - a) * u;
scene.fog = new THREE.FogExp2('#fff', .01);
export function mood(a, b = a, u = 0, focus = v(0, 0, 0)) {
  const A = MOODS[a], B = MOODS[b];
  mixC(A.top, B.top, u, skyU.top.value); mixC(A.hor, B.hor, u, skyU.hor.value); mixC(A.glow, B.glow, u, skyU.glow.value);
  skyU.stars.value = lin(A.stars, B.stars, u); skyU.moon.value = lin(A.moon, B.moon, u);
  mixC(A.key, B.key, u, key.color); key.intensity = lin(A.ki, B.ki, u);
  const kp = v(...A.kp).lerp(v(...B.kp), u); key.position.copy(focus).add(kp.multiplyScalar(3)); key.target.position.copy(focus); key.target.updateMatrixWorld();
  skyU.sunDir.value.copy(kp).normalize();
  mixC(A.hemi, B.hemi, u, hemi.color); mixC(A.hg, B.hg, u, hemi.groundColor); hemi.intensity = lin(A.hi, B.hi, u);
  mixC(A.fog, B.fog, u, scene.fog.color); scene.fog.density = lin(A.fogD, B.fogD, u);
  const win = lin(A.win, B.win, u); windowsLit.forEach((m, i) => m.emissiveIntensity = win * [1, .6, 0, 1.2, .4, 0, .9][i % 7]);
  fill.intensity = lin(A.fill, B.fill, u);
  const vg = post.vig.uniforms; vg.amt.value = lin(A.vig, B.vig, u); vg.warm.value = lin(A.warm, B.warm, u); vg.sat.value = lin(A.sat, B.sat, u); vg.contrast.value = lin(A.con, B.con, u);
  post.bloom.strength = lin(A.bloom, B.bloom, u);
  return lin(A.torch, B.torch, u);
}

// ---------- captions: 2-3 words, key word in gold, chunky outlined type ----------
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

// ---------- the cast ----------
export const CAST = {
  troffea: { kind: 'dress', main: '#9a4a32', dark: '#6e3020', accent: '#3f5a8a', apron: '#efe8d6', skin: '#f2d0ae', hair: '#7a4a28', hairStyle: 'none', hat: 'coif', face: { lashes: true, freckles: true, iris: '#4a6a8a' }, hose: '#d9d0ba', shoe: '#3a2a1e', seed: 11 },
  baker: { kind: 'tunic', main: '#8a7a5a', dark: '#5e5240', apron: '#f2ece0', skin: '#efc4a0', hair: '#3a2a1e', hairStyle: 'bald', hat: 'flatcap', hatCol: '#e8e0d0', face: { moustache: true, bigNose: true, headW: 1.06 }, hose: '#5a4a3a', shoe: '#2e241c', seed: 21 },
  doc1: { kind: 'robe', main: '#1e1a1c', skin: '#f0cfae', hair: '#d4d0c8', hairStyle: 'bald', hat: 'doctor', face: { beard: true, wrinkles: true, iris: '#5a6a5a' }, hose: '#1a1a1a', shoe: '#1a1410', seed: 31 },
  doc2: { kind: 'robe', main: '#2a1e24', skin: '#e8c09a', hair: '#4a3020', hairStyle: 'tufts', hat: 'doctor', hatCol: '#2a1e24', face: { moustache: true, iris: '#4a3a2a' }, hose: '#1a1a1a', shoe: '#1a1410', seed: 37 },
  drummer: { kind: 'jerkin', main: '#b3261e', dark: '#7a1a14', accent: '#e8c45a', slash: '#e8c45a', skin: '#f2d0ae', hair: '#c88a3a', hairStyle: 'tufts', hat: 'feather', hatCol: '#2a3a5a', face: { freckles: true }, hose: '#e8c45a', shoe: '#2e241c', garter: '#b3261e', seed: 41 },
  piper: { kind: 'jerkin', main: '#2f5a8a', dark: '#1e3a5a', accent: '#d8d0c0', slash: '#d8d0c0', skin: '#d8a880', hair: '#2a1e18', hairStyle: 'tufts', hat: 'feather', hatCol: '#7a1a14', face: { stubble: true }, hose: '#b3261e', shoe: '#2e241c', garter: '#2f5a8a', seed: 47 },
};
// crowd: varied townsfolk built from palettes
export function crowdSpec(i) {
  const Rr = mulberry(1000 + i * 13), pick = a => a[Math.floor(Rr() * a.length)];
  const woman = Rr() < .5;
  const skins = ['#f2d0ae', '#efc4a0', '#e8bd96', '#d8a880', '#f4d8bc', '#c99470'];
  const hairs = ['#3a2a1e', '#5b3b22', '#7a4a28', '#c88a3a', '#2a1e18', '#8a8a88', '#a86a3a'];
  const cloth = ['#8a4a32', '#5a6a3a', '#4a5a7a', '#7a6a4a', '#9a7a3a', '#6a3a4a', '#5a4a3a', '#3f6a5a', '#a8643a', '#7a2f28'];
  const s = { kind: woman ? 'dress' : 'tunic', main: pick(cloth), skin: pick(skins), hair: pick(hairs), seed: 60 + i * 3, hose: pick(['#5a4a3a', '#7a6a58', '#d9d0ba', '#4a4a52', '#6a3a2a']), shoe: pick(['#2e241c', '#3a2a1e', '#4a3020', '#1e1a16']) };
  s.dark = shadeHex(s.main, .7);
  if (woman) { s.accent = pick(['#3f5a8a', '#2a3a2a', '#6a2a2a', '#5a4a6a', '#3a2a20']); s.apron = Rr() < .7 ? pick(['#efe8d6', '#e0d8c0', '#d8ccb0']) : null; s.hat = Rr() < .8 ? 'coif' : 'none'; s.hairStyle = s.hat === 'coif' ? 'none' : 'long'; s.face = { lashes: true, freckles: Rr() < .3, wrinkles: Rr() < .2, headW: .94 + Rr() * .1 }; }
  else { s.hat = pick(['flatcap', 'flatcap', 'feather', 'none']); s.hatCol = pick(['#3a3048', '#4a3a2a', '#2a3a2a', '#6a2a2a', '#5a5040']); s.hairStyle = pick(['tufts', 'tufts', 'bald', 'fringe']); s.face = { moustache: Rr() < .35, beard: Rr() < .25, stubble: Rr() < .3, wrinkles: Rr() < .25, bigNose: Rr() < .3, headW: .95 + Rr() * .14 }; if (Rr() < .3) s.scarf = pick(['#b5432f', '#e8c45a', '#3f5a8a']); }
  return s;
}

// ---------- model sheet ----------
function sheet(t) {
  mood('day', 'day', 0, v(0, 0, 3));
  const page = Math.floor(t);
  for (const r of window.SHEET_RIGS || []) r.root.visible = false;
  if (!window.SHEET_RIGS) {
    window.SHEET_RIGS = [];
    for (const k of Object.keys(CAST)) { const r = makeChar(CAST[k], 2); scene.add(r.root); window.SHEET_RIGS.push(r); }
    for (const i of [201, 204, 206, 0, 1, 2]) { const r = makeChar(i === 206 ? { ...crowdSpec(206), kind: 'dress', hat: 'coif', hairStyle: 'none', apron: '#e0d8c0', accent: '#5a4a6a', face: { lashes: true, freckles: false } } : crowdSpec(i), i > 200 ? 2 : 1); scene.add(r.root); window.SHEET_RIGS.push(r); }
  }
  const rigs = window.SHEET_RIGS;
  if (page === 0) {   // lineup: six leads in front, six townsfolk behind
    rigs.forEach((r, i) => { r.root.visible = true; r.rest(); const row = i < 6 ? 0 : 1, k = i % 6; r.root.position.set(-2.6 + k * 1.04 + row * .5, 0, 3.4 - row * 1.3); r.root.rotation.y = 0; r.face({ emo: ['proud', 'happy', 'smug', 'curious', 'giddy', 'calm'][k], look: [0, 0] }); });
    houseGroups.slice(-5).forEach(g => g.visible = false);
    rigs[4].hold('drum', -1); rigs[4].hold('stick', 1); rigs[5].hold('pipe', 1); rigs[2].hold('book', -1);
    camera.fov = 40; camera.position.set(0, 1.5, 18); camera.lookAt(0, 1.6, 2.6);
  } else if (page === 1) {   // Troffea's expressions
    const r = rigs[0]; r.root.visible = true; r.rest(); r.root.position.set(0, 0, 3); r.root.rotation.y = 0;
    const emo = C.EMOTIONS[Math.floor((t - 1) * C.EMOTIONS.length) % C.EMOTIONS.length]; r.face({ emo, look: [0, 0], k: 3 });
    camera.fov = 30; camera.position.set(0, 1.55, 6.2); camera.lookAt(0, 1.45, 3);
    caption([emo.toUpperCase()], 0, H * .88, [-1], t); post.dof.focus = 3.2; post.dof.aper = 20; post.composer.render(); return;
  } else if (page >= 3) {   // one character per frame, full body, named: the approval sheet
    houseGroups.slice(-5).forEach(g => g.visible = false);
    const i = Math.min(11, Math.floor((t - 3) * 12 + 1e-6)), r = rigs[i];
    const NAMES = ['FRAU TROFFEA', 'THE BAKER', 'OLD DOCTOR', 'YOUNG DOCTOR', 'THE DRUMMER', 'THE PIPER', 'NEIGHBOUR (MAN)', 'NEIGHBOUR (WOMAN)', 'THE DANCER WHO FALLS', 'TOWNSFOLK', 'TOWNSFOLK', 'TOWNSFOLK'];
    r.root.visible = true; r.rest(); r.root.position.set(0, 0, 3); r.root.rotation.y = 0;
    r.face({ emo: ['proud', 'happy', 'smug', 'curious', 'happy', 'calm', 'giddy', 'curious', 'calm', 'happy', 'calm', 'proud'][i], look: [0, 0] });
    if (i === 4) { r.hold('stick', 1); if (!r._drum) { r._drum = card2(220, 200, x => C.drawProp(x, 'drum'), 2).mesh; r._drum.position.set(-.06, .62, .05); r.bodyG.add(r._drum); } } if (i === 5) r.hold('pipe', 1); if (i === 2) r.hold('book', -1);
    camera.fov = 30; camera.position.set(0, 1.25, 7.4); camera.lookAt(0, 1.05, 3); camera.updateProjectionMatrix();
    post.dof.focus = 4.4; post.dof.aper = 30; post.dof.maxCoc = 10; post.vig.uniforms.fade.value = 1; torchesSet(t, 0);
    caption([NAMES[i]], NAMES[i].split(' ').length > 1 ? -1 : 0, H * .9, [-1], t, W / 2, .8);
    scene.updateMatrixWorld(true); post.composer.render(); return;
  } else {   // dance styles, phase from t
    const st = ['jig', 'stomp', 'sway', 'exhausted', 'spin', 'collapse'];
    rigs.slice(0, 6).forEach((r, i) => { r.root.visible = true; r.root.position.set(-2.6 + i * 1.04, 0, 3); if (st[i] === 'collapse') collapse(r, (t % 1)); else dance(r, (t % 1) * TAU * 2, st[i], 1); r.face({ emo: ['giddy', 'happy', 'dazed', 'exhausted', 'giddy', 'exhausted'][i], look: [0, 0], k: 3 }); });
    camera.fov = 42; camera.position.set(0, 1.4, 10); camera.lookAt(0, 1.0, 3);
  }
  camera.updateProjectionMatrix(); post.dof.focus = camera.position.distanceTo(v(0, 1, 3)); post.dof.aper = 10; post.dof.maxCoc = 6; post.vig.uniforms.fade.value = 1;
  torchesSet(t, 0); caption(null);
  scene.updateMatrixWorld(true); post.composer.render();
}

export const ENG = { THREE, scene, camera, post, W, H, makeChar, dance, collapse, mood, caption, CAST, crowdSpec, torches, torchesSet, stage, stageTorch, lastTorch, SHRINE, WELL, WIND, v, card2, cardMesh, C, P, ox };
document.fonts.load('96px "Lilita One"').then(() => document.fonts.ready).then(async () => {
  const mode = Q.get('m') || 'film';
  if (mode === 'sheet') { window.render = sheet; window.DUR = 4; window.EV = []; sheet(0); window.READY = true; return; }
  const [film, words] = await Promise.all([import('./film.js'), fetch('voice/words.json').then(r => r.json())]);
  const r = film.setup(ENG, words);
  window.render = r.render; window.DUR = r.DUR; window.EV = r.EV; r.render(+(Q.get('t0') || 0)); window.READY = true;
});
