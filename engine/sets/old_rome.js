// Set: Rome at night, 897 (from The Corpse on Trial): a marble basilica with a gilded throne on a dais, candles and window shafts;
// a graveyard at night (an open grave, a coffin with a lid, tombstones, cypresses, a lantern); a river with a stone bridge and
// the city skyline; a stone prison cell with bars and a high barred window. Each place sits far from the others.
import { THREE, P, C, mulberry, TAU, tex, v, lerp, shadeHex, camera, W, H } from '../core.js';
export const desc = 'Old Rome or any medieval city: a candlelit marble basilica (church interior) with a gilded throne on a dais; a graveyard at night with an open grave, a coffin and tombstones; a river with a stone bridge under the moon and a city skyline; a stone prison cell with iron bars and moonlight through a high window.';
export const opts = {};
export function build(E) {
const G = new THREE.Group(); E.scene.add(G); const scene = G;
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

// ---------- shared materials and helpers ----------
const WIND = { value: 0 };
const lathe = (pts, mat, seg = 20) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), mat); m.castShadow = m.receiveShadow = true; return m; };
const ironM = new THREE.MeshStandardMaterial({ color: '#25221f', roughness: .5, metalness: .5 });
const woodM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#7a5634', 12), [1, 1]), roughness: .9 }); woodM.bumpMap = woodM.map; woodM.bumpScale = 2;
const goldM = new THREE.MeshStandardMaterial({ color: '#d9a93a', metalness: .75, roughness: .35 });
const brassM = new THREE.MeshStandardMaterial({ color: '#b08a3a', metalness: .7, roughness: .35 });
function marbleTex(base, vein, seed, n = 512) {
  const c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = base; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 26; i++) { x.strokeStyle = vein; x.globalAlpha = .12 + R() * .3; x.lineWidth = .8 + R() * 2.5; x.beginPath(); let px = R() * n, py = R() * n; x.moveTo(px, py); for (let k = 0; k < 8; k++) { px += (R() - .3) * 90; py += (R() - .5) * 70; x.lineTo(px, py); } x.stroke(); }
  x.globalAlpha = 1; return c;
}
const box = (w, h, d, mat, px, py, pz, parent, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(px, py, pz); m.castShadow = cast; m.receiveShadow = true; (parent || scene).add(m); return m; };
// candles: wax stick + flame card + glow + point light; the first few throw shadows
const candles = [];
function candle(p, h = .3, parent = scene, shadow = false, li = 5) {
  const g = new THREE.Group(); g.position.copy(p); parent.add(g);
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(.035, .04, h, 10), new THREE.MeshStandardMaterial({ color: '#f2e8d0', roughness: .6, emissive: '#ffb060', emissiveIntensity: .08 })); wax.position.y = h / 2; g.add(wax);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(.08, .17), new THREE.MeshBasicMaterial({ map: flameT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); fl.position.y = h + .08; g.add(fl);
  const fl2 = fl.clone(); fl2.rotation.y = Math.PI / 2; g.add(fl2);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffb066', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.y = h + .07; glow.scale.setScalar(.7); g.add(glow);
  const light = new THREE.PointLight('#ffa050', 0, 9, 1.8); light.position.y = h + .12;
  if (shadow) { light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -.004; light.shadow.normalBias = .04; light.shadow.radius = 3; }
  g.add(light);
  const T = { g, fl, fl2, glow, light, on: 1, li, seed: candles.length * 1.37 }; candles.push(T); return T;
}
function candlesSet(t, on, list = candles) {
  for (const T of list) {
    const f = .82 + .1 * Math.sin(t * 19 + T.seed) + .06 * Math.sin(t * 47 + T.seed * 3) + .04 * Math.sin(t * 7.3 + T.seed);
    const k = (T.on ?? 1) * on;
    T.light.intensity = T.li * k * f; T.glow.material.opacity = .85 * k * f; T.fl.visible = T.fl2.visible = k > .02;
    T.fl.scale.set(1 + .08 * Math.sin(t * 29 + T.seed), f * Math.max(k, .001), 1); T.fl2.scale.copy(T.fl.scale);
  }
}
// torches carried or on brackets: bigger flames
const torches = [];
function torchFlame(parent, y = .5, li = 8) {
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(.22, .44), new THREE.MeshBasicMaterial({ map: flameT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); fl.position.y = y; parent.add(fl);
  const fl2 = fl.clone(); fl2.rotation.y = Math.PI / 2; parent.add(fl2);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffae5c', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.y = y - .05; glow.scale.setScalar(1.3); parent.add(glow);
  const light = new THREE.PointLight('#ff9a48', 0, 14, 1.8); light.position.y = y; parent.add(light);
  const T = { fl, fl2, glow, light, on: 1, li, seed: torches.length * 2.1 }; torches.push(T); return T;
}
function torchesSet(t, on, list = torches) { candlesSet(t, on, list); }
// light shafts: additive planes falling from a window
const shaftT = (() => { const c = P.cv(64, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,236,190,.55)'); g.addColorStop(1, 'rgba(255,236,190,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256); const h = x.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(.25, 'rgba(0,0,0,0)'); h.addColorStop(.75, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 64, 256); return new THREE.CanvasTexture(c); })();
const shafts = [];
function shaft(p, w, len, rx, rz, col = '#ffe2b0', op = .35) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshBasicMaterial({ map: shaftT, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.geometry.translate(0, -len / 2, 0); m.position.copy(p); m.rotation.set(rx, 0, rz, 'YXZ'); scene.add(m); m.userData.op = op; shafts.push(m); return m;
}
// paper card trees, silhouettes and signs
function cardFlat(c, wM, hM, pos, parent = scene, opts = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshStandardMaterial({ map: tex(c), alphaTest: .5, roughness: 1, side: THREE.DoubleSide, ...opts }));
  m.geometry.translate(0, hM / 2, 0); m.position.copy(pos); parent.add(m); return m;
}
function cypressC(seed) {
  const c = P.cv(200, 800), x = c.getContext('2d');
  x.fillStyle = '#3a2a1e'; x.fillRect(90, 700, 20, 100);
  const pts = []; const R = mulberry(seed); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, y = 400 - Math.cos(a) * 360, w = Math.sin(a) * (60 + Math.sin(i) * 6) * (1 - Math.max(0, (400 - y) / 400) * .5); pts.push([100 + w + (R() - .5) * 8, y + 20]); }
  P.card(x, P.cutPoly(pts, seed, 2, 3), '#22402c', { lw: 4 });
  x.strokeStyle = 'rgba(120,170,110,.35)'; x.lineWidth = 3; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(100 + (R() - .5) * 60, 120 + i * 40); x.quadraticCurveTo(100, 130 + i * 40, 100 + (R() - .5) * 70, 150 + i * 40); x.stroke(); }
  return c;
}
function skylineC(seed, col, lit) {
  // Rome in 897: the Colosseum, an aqueduct, basilica roofs, bell towers, the round Castel Sant'Angelo
  const c = P.cv(2048, 512), x = c.getContext('2d'), R = mulberry(seed);
  const sh = (pts) => P.card(x, P.cutPoly(pts, seed + pts.length, 2, 2), col, { lw: 5 });
  sh([[0, 512], [0, 400], [180, 400], [180, 330], [260, 300], [340, 330], [340, 400], [520, 400], [520, 512]]);
  // Colosseum: an oval drum with arched tiers, one broken edge
  sh([[560, 512], [560, 230], [620, 205], [760, 190], [900, 200], [980, 250], [990, 300], [1000, 512]]);
  x.fillStyle = lit; for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { x.beginPath(); const ax = 590 + i * 44, ay = 260 + r * 70; x.moveTo(ax, ay + 40); x.lineTo(ax, ay + 14); x.arc(ax + 12, ay + 14, 12, Math.PI, 0); x.lineTo(ax + 24, ay + 40); x.fill(); }
  // aqueduct arches
  sh([[1000, 512], [1000, 360], [1400, 360], [1400, 512]]);
  x.fillStyle = 'rgba(0,0,0,0)'; x.save(); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 8; i++) { x.beginPath(); const ax = 1012 + i * 50; x.moveTo(ax, 512); x.lineTo(ax, 410); x.arc(ax + 18, 410, 18, Math.PI, 0); x.lineTo(ax + 36, 512); x.fill(); } x.restore();
  // basilica with a bell tower, Castel Sant'Angelo drum
  sh([[1400, 512], [1400, 330], [1520, 270], [1640, 330], [1640, 512]]);
  sh([[1650, 512], [1650, 150], [1700, 120], [1750, 150], [1750, 512]]);
  x.fillStyle = lit; for (let i = 0; i < 3; i++) x.fillRect(1688, 180 + i * 70, 22, 34);
  sh([[1770, 512], [1770, 260], [1800, 240], [1960, 240], [1990, 260], [1990, 512]]);
  sh([[1840, 240], [1840, 200], [1920, 200], [1920, 240]]);
  sh([[1990, 512], [1990, 420], [2048, 410], [2048, 512]]);
  return c;
}

// ---------- A. the Lateran basilica (origin): marble nave, colonnades, gold apse, the throne on its dais ----------
const BASILICA = new THREE.Group(); scene.add(BASILICA);
const THRONE = v(0, .5, -13.0);
const throneG = new THREE.Group();
{
  const B = BASILICA;
  // cosmatesque floor: cream marble slabs, porphyry and serpentine roundels, borders of small triangles
  const fc = P.cv(1024, 1024), fx = fc.getContext('2d');
  fx.drawImage(marbleTex('#e8dcc4', '#9a8a70', 3, 1024), 0, 0);
  const R = mulberry(5);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const cx = 256 + i * 512, cy = 256 + j * 512;
    fx.strokeStyle = 'rgba(60,40,30,.6)'; fx.lineWidth = 6; fx.strokeRect(cx - 256, cy - 256, 512, 512);
    for (let k = 0; k < 32; k++) { const tri = (x0, y0, s, up) => { fx.beginPath(); fx.moveTo(x0, y0); fx.lineTo(x0 + s, y0); fx.lineTo(x0 + s / 2, y0 + (up ? -s : s)); fx.closePath(); fx.fill(); }; fx.fillStyle = k % 2 ? '#8a2a24' : '#2f5a40'; tri(cx - 256 + k * 16, cy - 236, 16, k % 2); tri(cx - 256 + k * 16, cy + 236, 16, k % 2); }
    fx.beginPath(); fx.arc(cx, cy, 170, 0, TAU); fx.fillStyle = '#7a2420'; fx.fill(); fx.lineWidth = 8; fx.strokeStyle = '#3a1a14'; fx.stroke();
    fx.beginPath(); fx.arc(cx, cy, 120, 0, TAU); fx.fillStyle = '#e8dcc4'; fx.fill();
    fx.beginPath(); fx.arc(cx, cy, 80, 0, TAU); fx.fillStyle = '#2f5a40'; fx.fill(); fx.stroke();
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; fx.beginPath(); fx.arc(cx + Math.cos(a) * 210, cy + Math.sin(a) * 210, 34, 0, TAU); fx.fillStyle = k % 2 ? '#7a2420' : '#2f5a40'; fx.fill(); fx.lineWidth = 5; fx.stroke(); }
  }
  for (let i = 0; i < 3000; i++) { fx.fillStyle = `rgba(${R() < .5 ? '40,30,20' : '255,250,240'},${.05 * R()})`; fx.fillRect(R() * 1024, R() * 1024, 2 + R() * 4, 2 + R() * 4); }
  const floorM = new THREE.MeshStandardMaterial({ map: tex(fc, [9, 18]), roughness: .35, metalness: .05 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 36), floorM); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -6); floor.receiveShadow = true; B.add(floor);
  // colonnades: marble columns with gilded capitals, an architrave and a frescoed wall with clerestory windows
  const colM = new THREE.MeshStandardMaterial({ map: tex(marbleTex('#d8d0c4', '#7a7068', 8), [1, 3]), roughness: .4 });
  const plasterM = new THREE.MeshStandardMaterial({ map: tex(plasterTex('#d8c8a8', 9)), roughness: 1 });
  const winM = new THREE.MeshStandardMaterial({ color: '#2a2a34', emissive: '#ffe4b0', emissiveIntensity: 1.4 });
  for (const s of [-1, 1]) {
    for (let z = -16; z <= 6; z += 2.75) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(.3, .34, 6, 18), colM); col.position.set(s * 4.6, 3.25, z); col.castShadow = col.receiveShadow = true; B.add(col);
      box(.9, .25, .9, colM, s * 4.6, .125, z, B); box(.85, .45, .85, goldM, s * 4.6, 6.45, z, B);
    }
    box(.7, .6, 23.5, colM, s * 4.6, 6.98, -5, B, false);
    // the wall above the colonnade: frescoed panels, clerestory windows
    const wc = P.cv(2048, 512), wx = wc.getContext('2d'); wx.drawImage(plasterTex('#d8c8a8', 19, 512), 0, 0, 2048, 512);
    for (let i = 0; i < 8; i++) { const px = 40 + i * 252; wx.fillStyle = ['#7a3a2a', '#3a5a6a', '#6a5a2a', '#4a3a5a'][i % 4]; wx.fillRect(px, 280, 200, 190); wx.strokeStyle = '#d9a93a'; wx.lineWidth = 10; wx.strokeRect(px, 280, 200, 190);
      wx.fillStyle = 'rgba(240,220,180,.55)'; wx.beginPath(); wx.arc(px + 100, 340, 26, 0, TAU); wx.fill(); wx.fillRect(px + 80, 366, 40, 80); }
    wx.fillStyle = '#5a2a20'; wx.fillRect(0, 230, 2048, 30);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(.5, 5.4, 23.5), [plasterM, plasterM, plasterM, plasterM, new THREE.MeshStandardMaterial({ map: tex(wc), roughness: 1 }), plasterM]);
    wall.material = new THREE.MeshStandardMaterial({ map: tex(wc), roughness: 1 }); wall.geometry = new THREE.PlaneGeometry(23.5, 5.4); wall.rotation.y = -s * Math.PI / 2; wall.position.set(s * 4.6, 10, -5); B.add(wall);
    const wallB = new THREE.Mesh(new THREE.PlaneGeometry(23.5, 5.4), plasterM); wallB.rotation.y = s * Math.PI / 2; wallB.position.set(s * 4.62, 10, -5); B.add(wallB);
    for (let z = -14.6; z <= 5; z += 2.75) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.6), winM); w.rotation.y = -s * Math.PI / 2; w.position.set(s * 4.58, 11.3, z); B.add(w); const a = new THREE.Mesh(new THREE.CircleGeometry(.45, 12, 0, Math.PI), winM); a.rotation.y = -s * Math.PI / 2; a.position.set(s * 4.58, 12.1, z); B.add(a); }
    // aisle walls beyond the columns, darker
    const aw = new THREE.Mesh(new THREE.PlaneGeometry(26, 7.2), new THREE.MeshStandardMaterial({ map: tex(wc), color: '#9a8a78', roughness: 1 })); aw.rotation.y = -s * Math.PI / 2; aw.position.set(s * 8.4, 3.6, -5); B.add(aw);
  }
  // coffered ceiling, dark wood and gold stars
  const cc = P.cv(512, 512), cx2 = cc.getContext('2d'); cx2.drawImage(plankTex('#4a2e1e', 31, 8), 0, 0);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { cx2.fillStyle = '#2a3a6a'; cx2.fillRect(i * 128 + 18, j * 128 + 18, 92, 92); cx2.strokeStyle = '#d9a93a'; cx2.lineWidth = 6; cx2.strokeRect(i * 128 + 18, j * 128 + 18, 92, 92); cx2.fillStyle = '#e8c45a'; cx2.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, r = k % 2 ? 12 : 28; cx2.lineTo(i * 128 + 64 + Math.cos(a) * r, j * 128 + 64 + Math.sin(a) * r); } cx2.fill(); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(18, 36), new THREE.MeshStandardMaterial({ map: tex(cc, [4, 8]), roughness: .9 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 12.7, -6); B.add(ceil);
  // the apse: a half drum of gold mosaic with a jewelled cross and a starry blue band; a semi-dome above
  const ac = P.cv(2048, 1024), ax = ac.getContext('2d'); ax.fillStyle = '#c9952e'; ax.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 9000; i++) { ax.fillStyle = `rgba(${R() < .5 ? '255,230,150' : '120,80,20'},${.25 * R()})`; ax.fillRect((i * 37) % 2048, Math.floor(i * 37 / 2048) * 6 % 1024, 6, 5); }
  ax.fillStyle = '#1f3a6a'; ax.fillRect(0, 760, 2048, 120); ax.fillStyle = '#f4e6bf'; for (let i = 0; i < 40; i++) { ax.beginPath(); ax.arc(30 + i * 52, 820, 7, 0, TAU); ax.fill(); }
  ax.fillStyle = '#e8dcc4'; for (let i = 0; i < 11; i++) { const px = 120 + i * 180; if (Math.abs(px - 1024) < 200) continue; ax.fillRect(px, 470, 70, 280); ax.beginPath(); ax.arc(px + 35, 440, 34, 0, TAU); ax.fill(); ax.fillStyle = '#d9a93a'; ax.beginPath(); ax.arc(px + 35, 440, 52, Math.PI, 0); ax.lineWidth = 8; ax.strokeStyle = '#f4dc8a'; ax.stroke(); ax.fillStyle = '#e8dcc4'; }
  const crossP = [[984, 80], [1064, 80], [1064, 260], [1200, 260], [1200, 330], [1064, 330], [1064, 720], [984, 720], [984, 330], [848, 330], [848, 260], [984, 260]];
  P.card(ax, crossP, '#f4e6bf', { lw: 10 }); for (const [jx, jy, jc] of [[1024, 295, '#b3261e'], [1024, 150, '#2f6a8a'], [1024, 460, '#2f8a5a'], [900, 295, '#2f6a8a'], [1150, 295, '#2f8a5a'], [1024, 620, '#b3261e']]) { ax.beginPath(); ax.arc(jx, jy, 24, 0, TAU); ax.fillStyle = jc; ax.fill(); ax.lineWidth = 5; ax.strokeStyle = P.INK; ax.stroke(); }
  const apseM = new THREE.MeshStandardMaterial({ map: tex(ac), roughness: .35, metalness: .45, side: THREE.BackSide, emissive: '#5a3a10', emissiveIntensity: .12 });
  const apse = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 8, 32, 1, true, Math.PI / 2, Math.PI), apseM); apse.position.set(0, 4, -17.8); B.add(apse);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4.4, 32, 12, Math.PI / 2, Math.PI, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c9952e', roughness: .35, metalness: .5, side: THREE.BackSide, emissive: '#5a3a10', emissiveIntensity: .3 })); dome.position.set(0, 8, -17.8); B.add(dome);
  // the triumphal arch wall around the apse opening
  const sh = new THREE.Shape(); sh.moveTo(-9, 0); sh.lineTo(9, 0); sh.lineTo(9, 13); sh.lineTo(-9, 13); sh.closePath();
  const hole = new THREE.Path(); hole.moveTo(-4.4, 0); hole.lineTo(-4.4, 8); hole.absarc(0, 8, 4.4, Math.PI, 0, true); hole.lineTo(4.4, 0); hole.closePath(); sh.holes.push(hole);
  const arcWall = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24), plasterM); arcWall.position.set(0, 0, -17.8); B.add(arcWall);
  const archTrim = new THREE.Mesh(new THREE.TorusGeometry(4.5, .18, 6, 32, Math.PI), goldM); archTrim.position.set(0, 8, -17.75); B.add(archTrim);
  // the back wall behind the camera (door end)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(18, 13), plasterM); back.rotation.y = Math.PI; back.position.set(0, 6.5, 9); B.add(back);
  // the dais: two porphyry steps
  const porM = new THREE.MeshStandardMaterial({ map: tex(marbleTex('#7a2a24', '#c08070', 12), [2, 1]), roughness: .35 });
  box(7.6, .25, 4.2, porM, 0, .125, -13.2, B); box(6.2, .25, 3.2, porM, 0, .375, -13.6, B);
  // red curtains behind the throne
  const cuc = P.cv(512, 512), cux = cuc.getContext('2d'); cux.fillStyle = '#1e2a52'; cux.fillRect(0, 0, 512, 512); for (let i = 0; i < 16; i++) { cux.fillStyle = `rgba(0,0,0,${.12 + (i % 2) * .16})`; cux.fillRect(i * 32, 0, 18, 512); } cux.fillStyle = '#d9a93a'; for (let i = 0; i < 40; i++) { const sx0 = (i * 97) % 512, sy0 = (i * 61) % 440; cux.beginPath(); cux.arc(sx0, sy0, 5, 0, TAU); cux.fill(); } cux.fillRect(0, 470, 512, 24);
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.4, 40, 1), new THREE.MeshStandardMaterial({ map: tex(cuc), roughness: 1, side: THREE.DoubleSide }));
  { const pa = curtain.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 7) * .07); curtain.geometry.computeVertexNormals(); }
  curtain.position.set(0, 2.7, -14.9); curtain.receiveShadow = true; B.add(curtain);
  // the throne: gilded wood, tall rounded back, lion-paw arms, a red cushion
  throneG.position.copy(THRONE); B.add(throneG);
  const gw = new THREE.MeshStandardMaterial({ color: '#c9952e', metalness: .55, roughness: .4 });
  const bk = new THREE.Shape(); bk.moveTo(-.62, 0); bk.lineTo(.62, 0); bk.lineTo(.62, 1.55); bk.absarc(0, 1.55, .62, 0, Math.PI, false); bk.closePath();
  const back2 = new THREE.Mesh(new THREE.ExtrudeGeometry(bk, { depth: .12, bevelEnabled: true, bevelSize: .03, bevelThickness: .03 }), gw); back2.position.set(0, 0, -.42); back2.castShadow = back2.receiveShadow = true; throneG.add(back2);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(.95, 1.7), new THREE.MeshStandardMaterial({ color: '#2a3460', roughness: 1 })); pad.position.set(0, 1.25, -.2); throneG.add(pad);
  box(1.3, .14, .8, gw, 0, .5, -.05, throneG); box(1.1, .1, .7, new THREE.MeshStandardMaterial({ color: '#2a3460', roughness: 1 }), 0, .6, -.05, throneG);
  for (const s of [-1, 1]) { box(.12, .5, .8, gw, s * .62, .82, -.05, throneG); box(.16, .1, .9, gw, s * .62, 1.1, -.03, throneG); const knob = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), gw); knob.position.set(s * .62, 1.18, .42); throneG.add(knob); box(.12, .5, .12, gw, s * .58, .25, .3, throneG); box(.12, .5, .12, gw, s * .58, .25, -.38, throneG); }
  const finial = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 8), gw); finial.position.set(0, 2.22, -.36); throneG.add(finial);
  // tall brass candlesticks on the dais, more along the nave
  const stick = (px, pz, h, shadow, li) => { const g = new THREE.Group(); g.position.set(px, 0, pz); B.add(g); const foot = lathe([[0, 0], [.22, 0], [.18, .08], [.05, .14], [.04, h], [.1, h + .02], [.12, h + .08], [0, h + .08]], brassM, 14); g.add(foot); return candle(v(0, h + .08, 0), .34, g, shadow, li); };
  stick(-1.7, -12.6, 1.5, true, 7); stick(1.7, -12.6, 1.5, false, 7); stick(-3.2, -11.6, 1.2, false, 5); stick(3.2, -11.6, 1.2, false, 5);
  for (const z of [-8.5, -4, .5]) { stick(-3.8, z, 1.2, false, 4); stick(3.8, z, 1.2, false, 4); }
  // hanging lamps: bronze rings of oil cups
  for (const z of [-9, -4.5, 0]) { const g = new THREE.Group(); g.position.set(0, 6.2, z); B.add(g); const ring = new THREE.Mesh(new THREE.TorusGeometry(.6, .03, 6, 24), brassM); ring.rotation.x = Math.PI / 2; g.add(ring); const ch = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 6.5), ironM); ch.position.y = 3.25; g.add(ch); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffb066', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); gl.position.set(Math.cos(a) * .6, .08, Math.sin(a) * .6); gl.scale.setScalar(.45); g.add(gl); } }
  // window light: shafts from the left clerestory across the nave
  for (let z = -9.1; z <= 2; z += 2.75) shaft(v(-4.5, 11.5, z), 1.4, 13, 0, .62, '#ffe2b0', .22);
  B.traverse(o => { if (o.isMesh && o !== floor && !o.geometry.type.startsWith('Cylinder')) { if (o.parent !== throneG) o.castShadow = false; } });
}

// ---------- B. the graveyard at night (x = 300) ----------
const GRAVE = v(300, 0, 0);
const graveG = new THREE.Group(); graveG.position.copy(GRAVE); scene.add(graveG);
const coffin = new THREE.Group(), coffinLid = new THREE.Group(), dirtPile = new THREE.Group();
let graveTorch;
{
  const g = graveG;
  const gc = noiseCanvas(1024, 41, '#3e4a2a', ['#2e3a20', '#4e5a32', '#5a4a32', '#3a3024'], .4, 5000, 26);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshStandardMaterial({ map: tex(gc, [6, 6]), roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  // the open grave: a dark pit, a heap of earth beside it
  const dirtM = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 43, '#4a3624', ['#3a2a1a', '#5a4430', '#2a1e14'], .5, 600, 16), [2, 2]), roughness: 1 });
  const pit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 1.1), new THREE.MeshStandardMaterial({ color: '#120c08', roughness: 1, side: THREE.BackSide })); pit.position.set(0, -.59, -4); g.add(pit);
  const pitTop = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.1), new THREE.MeshStandardMaterial({ color: '#0e0a06', roughness: 1 })); pitTop.rotation.x = -Math.PI / 2; pitTop.position.set(0, -.9, -4); g.add(pitTop);
  ground.geometry = new THREE.PlaneGeometry(70, 70); // a hole: cover the ground around the pit with four strips instead
  g.remove(ground);
  for (const [w0, d0, x0, z0] of [[70, 34.45, 0, -4.55 - 17.225], [70, 34.45, 0, -3.45 + 17.225], [33.8, 1.1, -1.2 - 16.9, -4], [33.8, 1.1, 1.2 + 16.9, -4]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(w0, d0), ground.material); s.rotation.x = -Math.PI / 2; s.position.set(x0, 0, z0); s.receiveShadow = true; g.add(s); }
  dirtPile.position.set(1.9, 0, -4.4); g.add(dirtPile);
  for (const [px, pz, r] of [[0, 0, .7], [.5, .3, .5], [-.4, .2, .45], [.2, -.4, .5]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8), dirtM); m.scale.y = .55; m.position.set(px, 0, pz); m.castShadow = m.receiveShadow = true; dirtPile.add(m); }
  // the coffin: plain planks, a lid that comes off
  coffin.position.set(0, -.9, -4); g.add(coffin);
  const cw = new THREE.MeshStandardMaterial({ map: tex(plankTex('#5a3a22', 51, 10), [1, 1]), roughness: .95 });
  box(2.0, .45, .62, cw, 0, .225, 0, coffin); box(1.9, .02, .52, new THREE.MeshStandardMaterial({ color: '#2a1a10' }), 0, .45, 0, coffin);
  coffinLid.position.set(0, .48, 0); coffin.add(coffinLid); box(2.04, .06, .66, cw, 0, 0, 0, coffinLid);
  const crossLid = box(.9, .02, .08, new THREE.MeshStandardMaterial({ color: '#c9a35a', metalness: .5, roughness: .4 }), 0, .04, 0, coffinLid); box(.08, .02, .4, crossLid.material, -.15, .04, 0, coffinLid);
  // tombstones and crosses; the pope's own slab behind the grave
  const stoneM2 = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 63, '#8a867c', ['#7a766c', '#9a968a', '#6a6a5a', '#5a6a4a'], .35, 500, 18), [1, 1]), roughness: .95 });
  const tomb = (px, pz, w, h, ry, label) => {
    const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h - w / 2); sh.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); sh.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, curveSegments: 12 }), stoneM2); m.position.set(px, 0, pz); m.rotation.set(-.05, ry, (px % 2) * .03); m.castShadow = m.receiveShadow = true; g.add(m);
    if (label) { const lc = P.cv(512, 512); const pl = new THREE.Mesh(new THREE.PlaneGeometry(w * .86, w * .86), new THREE.MeshStandardMaterial({ map: tex(lc), transparent: true, roughness: 1 })); graveG.userData.label = () => { const lx = lc.getContext('2d'); lx.clearRect(0, 0, 512, 512); lx.font = '84px "Lilita One"'; lx.textAlign = 'center'; lx.fillStyle = 'rgba(30,24,20,.85)'; lx.fillText('FORMOSVS', 256, 210); lx.font = '60px "Lilita One"'; lx.fillText('PAPA', 256, 300); lx.font = '90px "Lilita One"'; lx.fillText('†', 256, 395); pl.material.map.needsUpdate = true; }; pl.position.set(0, h * .5, .2); m.add(pl); }
    return m;
  };
  tomb(0, -5.1, 1.0, 1.5, 0, true);
  const RRg = mulberry(70);
  for (let i = 0; i < 16; i++) { const px = (RRg() - .5) * 18, pz = -6 - RRg() * 12; if (Math.abs(px) < 1.6 && pz > -7) continue; if (RRg() < .6) tomb(px, pz, .5 + RRg() * .4, .7 + RRg() * .6, (RRg() - .5) * .5); else { const cg = new THREE.Group(); cg.position.set(px, 0, pz); cg.rotation.set(0, (RRg() - .5) * .6, (RRg() - .5) * .25); box(.1, 1.1, .1, woodM, 0, .55, 0, cg); box(.6, .1, .1, woodM, 0, .8, 0, cg); g.add(cg); } }
  // cypresses, a low wall, Rome far off under the moon
  for (let i = 0; i < 9; i++) { const side = i % 2 ? 1 : -1, px = side * (3.5 + RRg() * 8), pz = -8 - RRg() * 14; const m = cardFlat(cypressC(200 + i), 1.6, 6.4 + RRg() * 2, v(px, 0, pz), g); m.castShadow = true; }
  const wallM = new THREE.MeshStandardMaterial({ map: tex(stoneTex('#7a7064', 65), [10, 1]), roughness: 1 });
  box(40, 1.1, .5, wallM, 0, .55, -22, g);
  const sk = cardFlat(skylineC(301, '#20283e', '#ffcf7a'), 90, 22, v(0, -2, -60), g, { fog: false }); sk.material.emissive = new THREE.Color('#0a0e1a');
  // a lantern on a post by the grave: warm light for the diggers
  const lg = new THREE.Group(); lg.position.set(-2.2, 0, -3.4); g.add(lg); box(.08, 1.6, .08, woodM, 0, .8, 0, lg);
  const lamp = new THREE.Group(); lamp.position.set(0, 1.62, 0); lg.add(lamp); box(.22, .3, .22, new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: .7, emissive: '#ff9a40', emissiveIntensity: .6, transparent: true, opacity: .85 }), 0, 0, 0, lamp, false);
  graveTorch = torchFlame(lamp, 0, 18); graveTorch.fl.scale.setScalar(.5); graveTorch.light.castShadow = true; graveTorch.light.shadow.mapSize.set(1024, 1024); graveTorch.light.shadow.bias = -.004; graveTorch.light.shadow.normalBias = .04;
}

// ---------- C. the Tiber and its bridge (x = -300) ----------
const RIVER = v(-300, 0, 0);
const riverG = new THREE.Group(); riverG.position.copy(RIVER); scene.add(riverG);
const waterU = { time: { value: 0 }, deep: { value: new THREE.Color('#0e1a2e') }, light: { value: new THREE.Color('#3a5a7a') }, moon: { value: new THREE.Color('#cfe0ff') }, moonX: { value: 0 }, fogC: { value: new THREE.Color() } };
const splashG = new THREE.Group();
{
  const g = riverG;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(240, 80, 1, 1), new THREE.ShaderMaterial({ uniforms: waterU, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vW; uniform float time, moonX; uniform vec3 deep, light, moon;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){ vec2 p = vW.xz; float d = clamp((-p.y + 6.) / 40., 0., 1.);
        vec3 c = mix(light, deep, pow(d, .6));
        float band = sin(p.y * 3.1 + sin(p.x * .7 + time * .8) * .6 + time * 1.4);
        float band2 = sin(p.y * 5.3 + p.x * .2 - time * 1.1);
        c += vec3(.08, .1, .12) * smoothstep(.85, 1., band) + vec3(.05) * smoothstep(.9, 1., band2);
        float streak = exp(-pow((p.x - moonX) * .35, 2.)) * smoothstep(.6, 1., sin(p.y * 4.5 + time * 2. + sin(p.x * 3.) * .5)) * .7;
        c += moon * streak * (1. - d * .4);
        gl_FragColor = vec4(c, 1.); }` }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, -.35, -20); g.add(water);
  // the near embankment: big travertine blocks, a muddy shelf, reeds
  const tv = new THREE.MeshStandardMaterial({ map: tex(stoneTex('#b8ac94', 81), [12, 1]), roughness: .95 });
  const bank = new THREE.Mesh(new THREE.PlaneGeometry(240, 30), new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(512, 83, '#5a5038', ['#4a4030', '#6a6048', '#3a3424'], .4, 1500, 20), [20, 3]), roughness: 1 })); bank.rotation.x = -Math.PI / 2; bank.position.set(0, .25, 18.2); bank.receiveShadow = true; g.add(bank);
  const shelf = new THREE.Mesh(new THREE.PlaneGeometry(240, 2.2), new THREE.MeshStandardMaterial({ color: '#3a3024', roughness: 1 })); shelf.rotation.x = -Math.PI / 2 - .2; shelf.position.set(0, -.08, 2.0); shelf.scale.y = 1.0; shelf.receiveShadow = true; g.add(shelf);
  const reedC = (seed) => { const c = P.cv(200, 400), x = c.getContext('2d'), R = mulberry(seed); for (let i = 0; i < 14; i++) { const bx = 20 + R() * 160, top = 40 + R() * 200, bend = (R() - .5) * 60; x.strokeStyle = i % 3 ? '#4a5a2a' : '#6a7a3a'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(bx, 400); x.quadraticCurveTo(bx, top + 80, bx + bend, top); x.stroke(); if (R() < .4) { x.fillStyle = '#5a3a20'; x.beginPath(); x.ellipse(bx + bend, top + 20, 7, 24, 0, 0, TAU); x.fill(); } } return c; };
  for (let i = 0; i < 26; i++) { const m = cardFlat(reedC(400 + i), 1.3, 1.6, v(-30 + i * 2.4 + Math.sin(i) * .8, -.35, 1.2 + (i % 3) * .3), g); m.rotation.y = (i % 2 - .5) * .3; }
  // the bridge: three arches spanning the river along z, a parapet on top
  const brM = new THREE.MeshStandardMaterial({ map: tex(stoneTex('#a89a80', 85), [6, 2]), roughness: .95 });
  const sh = new THREE.Shape(); sh.moveTo(2.4, -1); sh.lineTo(-30, -1); sh.lineTo(-30, 4.4); sh.lineTo(2.4, 4.4); sh.closePath();
  for (const zc of [-5, -14, -23]) { const hp = new THREE.Path(); hp.moveTo(zc + 3.4, -1); hp.lineTo(zc + 3.4, 1.4); hp.absarc(zc, 1.4, 3.4, 0, Math.PI, false); hp.lineTo(zc - 3.4, -1); hp.closePath(); sh.holes.push(hp); }
  const br = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false, curveSegments: 16 }), brM); br.rotation.y = -Math.PI / 2; br.position.set(1.5, 0, 0); br.castShadow = br.receiveShadow = true;
  const brG = new THREE.Group(); brG.position.set(6, 0, 0); g.add(brG); brG.add(br);
  for (const s of [-1, 1]) box(.3, .9, 32.4, brM, s * 1.35, 4.85, -13.8, brG);
  // Rome on the far bank: the skyline card, a dark strip of houses
  const sk = cardFlat(skylineC(311, '#1c2236', '#ffcf7a'), 110, 26, v(0, -2, -48), g, { fog: false }); sk.material.emissive = new THREE.Color('#0a0e1a'); g.userData.sky = sk;
  const farBank = new THREE.Mesh(new THREE.PlaneGeometry(240, 6), new THREE.MeshStandardMaterial({ color: '#2a2a2e', roughness: 1 })); farBank.rotation.x = -Math.PI / 2; farBank.position.set(0, -.3, -38); g.add(farBank);
  // splash: paper drops and a ring, shown when the body hits the water
  splashG.visible = false; g.add(splashG);
  const dropC = P.cv(128, 128), dx = dropC.getContext('2d'); P.card(dx, P.cutEllipse(64, 64, 40, 52, 3, 16, .08), '#e8f2ff', { lw: 5 });
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.22, .22), new THREE.MeshStandardMaterial({ map: tex(dropC), alphaTest: .5, roughness: .4, side: THREE.DoubleSide, emissive: '#3a4a6a' })); m.userData.dir = v(Math.cos(i * 2.4) * (.6 + (i % 3) * .3), 2.6 + (i % 4) * .9, Math.sin(i * 2.4) * .3); splashG.add(m); }
  const ringC = P.cv(512, 512), rx2 = ringC.getContext('2d'); rx2.lineWidth = 26; rx2.strokeStyle = '#d8e8ff'; rx2.beginPath(); rx2.arc(256, 256, 200, 0, TAU); rx2.stroke(); rx2.lineWidth = 6; rx2.strokeStyle = P.INK; rx2.beginPath(); rx2.arc(256, 256, 214, 0, TAU); rx2.stroke(); rx2.beginPath(); rx2.arc(256, 256, 187, 0, TAU); rx2.stroke();
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex(ringC), transparent: true, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; splashG.add(ring); splashG.userData.ring = ring;
}
function splash(u, p) {
  splashG.visible = u > 0 && u < 1; if (!splashG.visible) return; splashG.position.copy(p);
  splashG.children.forEach(m => { if (m === splashG.userData.ring) return; const d = m.userData.dir, tt = u * 1.1; m.position.set(d.x * tt, d.y * tt - 5 * tt * tt, d.z * tt); m.visible = m.position.y > -.1; m.rotation.z = tt * 6; m.lookAt(camera.position); });
  const r = splashG.userData.ring; r.scale.setScalar(.4 + u * 3.2); r.material.opacity = 1 - u;
}

// ---------- D. the prison cell (z = 300) ----------
const CELL = v(0, 0, 300);
const cellG = new THREE.Group(); cellG.position.copy(CELL); scene.add(cellG);
let cellCandle, guardShadow, cellBeam;
{
  const g = cellG;
  const stM = new THREE.MeshStandardMaterial({ map: tex(stoneTex('#6a6258', 91), [3, 2]), roughness: 1 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(512, 93, '#4a4234', ['#5a5040', '#3a3228', '#8a7a4a'], .5, 1500, 18), [2, 2]), roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  for (const [w, px, pz, ry] of [[6, 0, -2.5, 0], [6, -2.5, 0, Math.PI / 2], [6, 2.5, 0, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 4.5), stM); m.position.set(px, 2.25, pz); m.rotation.y = ry; m.receiveShadow = true; g.add(m); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), stM); ceil.rotation.x = Math.PI / 2; ceil.position.y = 4.5; g.add(ceil);
  // a small barred window high on the back wall, moonlight through it
  const win = new THREE.Mesh(new THREE.PlaneGeometry(.7, .55), new THREE.MeshBasicMaterial({ color: '#9ab4e8' })); win.position.set(.8, 3.4, -2.49); g.add(win);
  for (let i = 0; i < 4; i++) box(.04, .6, .04, ironM, .8 - .26 + i * .17, 3.4, -2.46, g, false);
  cellBeam = new THREE.Mesh(new THREE.PlaneGeometry(.8, 4.6), new THREE.MeshBasicMaterial({ map: shaftT, color: '#9ab8ff', transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  cellBeam.geometry.translate(0, -2.3, 0); cellBeam.position.set(.8, 3.4, -2.4); cellBeam.rotation.x = -.62; g.add(cellBeam);
  // straw, a stool, chains on the wall
  const strawC = P.cv(256, 128), sx = strawC.getContext('2d'), R = mulberry(95); for (let i = 0; i < 220; i++) { sx.strokeStyle = ['#c8a85a', '#a88a3a', '#e0c070'][i % 3]; sx.lineWidth = 3; const x0 = R() * 256, y0 = 40 + R() * 80; sx.beginPath(); sx.moveTo(x0, y0); sx.lineTo(x0 + (R() - .5) * 60, y0 - R() * 30); sx.stroke(); }
  const straw = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), new THREE.MeshStandardMaterial({ map: tex(strawC), alphaTest: .4, roughness: 1 })); straw.rotation.x = -Math.PI / 2; straw.position.set(-1.2, .01, -1.6); g.add(straw);
  const stool = new THREE.Group(); stool.position.set(1.3, 0, -1.2); g.add(stool); box(.5, .06, .5, woodM, 0, .45, 0, stool); for (const [a, b] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) box(.05, .45, .05, woodM, a, .22, b, stool);
  for (let i = 0; i < 6; i++) { const lk = new THREE.Mesh(new THREE.TorusGeometry(.05, .014, 6, 12), ironM); lk.position.set(-1.6, 2.4 - i * .09, -2.46); lk.rotation.y = i % 2 ? Math.PI / 2 : 0; g.add(lk); }
  cellCandle = candle(v(1.3, .48, -1.2), .18, g, true, 9);
  // the bars at the front of the cell, between the camera and the prisoner
  for (let i = -6; i <= 6; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 4.5, 8), ironM); b.position.set(i * .38, 2.25, 2.4); b.castShadow = true; g.add(b); }
  box(5, .08, .08, ironM, 0, 2.6, 2.4, g); box(5, .08, .08, ironM, 0, .3, 2.4, g);
  // a looming shadow on the wall: the guard coming
  const gc = P.cv(400, 800), gx = gc.getContext('2d'); gx.fillStyle = 'rgba(0,0,0,.82)'; gx.beginPath(); gx.ellipse(200, 140, 90, 110, 0, 0, TAU); gx.fill(); gx.beginPath(); gx.moveTo(60, 800); gx.lineTo(70, 330); gx.quadraticCurveTo(200, 220, 330, 330); gx.lineTo(340, 800); gx.fill(); gx.fillRect(310, 330, 60, 300);
  guardShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3), new THREE.MeshBasicMaterial({ map: tex(gc), transparent: true, depthWrite: false })); guardShadow.position.set(-1.6, 1.5, -2.47); g.add(guardShadow);
}
const dirtM2 = new THREE.MeshStandardMaterial({ color: '#4a3624', roughness: 1 });
const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), dirtM2); mound.scale.set(1.25, .22, .6); mound.position.copy(GRAVE).add(v(0, 0, -4)); mound.castShadow = mound.receiveShadow = true; scene.add(mound);
const R0 = (x, y, z) => RIVER.clone().add(v(x, y, z)), G0 = (x, y, z) => GRAVE.clone().add(v(x, y, z)), C0 = (x, y, z) => CELL.clone().add(v(x, y, z));
const views = {
  throne: { desc: 'The camera drives in on a gilded throne on a dais in a candlelit basilica. Someone can sit/stand on the throne (spot throne) with a figure beside it (spot a).', mood: 'candle', lit: true,
    cam: u => [v(lerp(-.45, -.25, u), lerp(2.1, 2.0, u), lerp(-6.2, -7.9, u)), v(-.3, 1.55, -12.3), 42], spots: { throne: [0, .62, -12.75], a: [-1.7, -11.6], b: [1.6, -11.6] } },
  basilica_nave: { desc: 'The whole marble nave from the doors: columns, candles, light shafts, the throne far away. A crowd or court can stand in the nave (spots a-d).', mood: 'candle', lit: true,
    cam: u => [v(0, lerp(4.4, 3.6, u), lerp(4.5, 2.6, u)), v(0, 1.6, -12), 42], spots: { a: [-1.0, -6.5], b: [1.0, -6.2], c: [-.5, -4.5], d: [.6, -4.2], throne: [0, .62, -12.75] } },
  dais_side: { desc: 'Close at the side of the throne: a person standing beside it, shouting or pointing (spot a), a second at the throne (spot throne).', mood: 'candle', lit: true,
    cam: u => [v(-1.15, lerp(1.95, 1.9, u), lerp(-8.5, -8.9, u)), v(-1.7, 1.62, -11.6), 34], spots: { a: [-1.7, -11.6], throne: [0, .62, -12.75] } },
  graveyard_night: { desc: 'A graveyard at night: a tombstone over a grave, cypress trees, the moon, the city far off.', mood: 'night', lit: true,
    cam: u => [G0(lerp(1.4, .6, u), lerp(.7, .95, u), lerp(-.6, -2.0, u)), G0(0, .75, -5.1), 36], spots: { a: [G0(-.75, 0, 0).x, G0(0, 0, -3.9).z], b: [G0(.9, 0, 0).x, G0(0, 0, -3.4).z] } },
  grave_open: { desc: 'From above, an open grave at night with a heap of earth and a lantern; the coffin is hauled up and its lid comes off (props coffin_up: true). Diggers stand on spots a and b.', mood: 'night', lit: true,
    cam: u => [G0(lerp(.5, .3, u), lerp(2.9, 2.7, u), lerp(1.6, 1.1, u)), G0(0, .3, -4.4), 48], spots: { a: [G0(-1.0, 0, 0).x, G0(0, 0, -3.0).z], b: [G0(1.0, 0, 0).x, G0(0, 0, -2.9).z] },
    frame(t, u, sh) { mound.visible = false; if (sh.props?.coffin_up) { coffin.position.y = lerp(-.9, .02, Math.min(1, u * 1.6)); const lid = Math.max(0, Math.min(1, (u - .65) * 4)); coffinLid.position.set(lerp(0, .3, lid), .48 + lid * .3, lerp(0, .5, lid)); coffinLid.rotation.x = lid * .9; } } },
  bridge_night: { desc: 'Night: a stone bridge over a dark river, the city skyline beyond, torchlight on the parapet (no people: use riverbank_dawn for people).', mood: 'night', lit: true,
    cam: u => [R0(lerp(-8.4, -7.8, u), 2.4, 7.0), R0(4.8, lerp(3.6, 2.6, u), -5), 40] },
  river_surface: { desc: 'Low over the dark river at night: ripples, bubbles, something under the water.', mood: 'night',
    cam: u => [R0(.6, .9, lerp(2.2, 1.8, u)), R0(2.6, -.1, -4.2), 34], frame(t) { waterU.time.value = t; } },
  riverbank_dawn: { desc: 'Dawn on the muddy riverbank with reeds; people gather at the water\'s edge (spots a-c).', mood: 'dawn',
    cam: u => [R0(lerp(2.2, 1.6, u), 1.45, 6.4), R0(0, .3, .8), 38], spots: { a: [R0(-.4, 0, 0).x, R0(0, 0, 1.6).z], b: [R0(.7, 0, 0).x, R0(0, 0, 1.9).z], c: [R0(1.5, 0, 0).x, R0(0, 0, 2.4).z] }, frame(t) { waterU.time.value = t; } },
  prison_cell: { desc: 'Through iron bars into a stone prison cell lit by moonlight from a high window and one candle; a prisoner inside (spot a); a guard\'s shadow can grow on the wall (props guard: true).', mood: 'cell', lit: true,
    cam: u => [C0(.15, lerp(1.7, 1.75, u), lerp(5.2, 3.4, u)), C0(0, 1.45, -.6), 38], spots: { a: [0, C0(0, 0, -.6).z] },
    frame(t, u, sh) { guardShadow.visible = !!sh.props?.guard; if (sh.props?.guard) guardShadow.scale.setScalar(.6 + u * .9); } },
};
return { group: G, views, ground: () => 0,
  reset(t, sh) { mound.visible = true; coffin.position.y = -.9; coffinLid.position.set(0, .48, 0); coffinLid.rotation.set(0, 0, 0); if (splashG) splashG.visible = false; guardShadow.visible = false; },
  lights(t, on) { candlesSet(t, on ? 1 : 0, candles); candlesSet(t, on ? 1 : 0, torches); shafts.forEach(s => s.visible = true); },
  marks: {} };
}
