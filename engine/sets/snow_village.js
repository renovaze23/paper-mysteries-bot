// Set: a snowbound English village by an estuary at night or dawn (from The Devil's Footprints, Devon 1855): cob cottages under
// snow with lit windows and chimney smoke, a church tower, a high garden wall, a drain bank with an iron pipe, hedges, fences,
// bare trees and a wood, the water and the far shore. Footprint trails press into the snow one step at a time. Two hounds.
import { THREE, P, C, mulberry, TAU, tex, mat, box, v, lerp, noiseCanvas, card2, cardMesh, lamp, grainLite, camera, shadeHex, plankTex, grassTex, strawTex, glowT, smokeT as smokeT0, cardFlat, spar, rope } from '../core.js';
import { SEA } from './sea_kit.js';
export const desc = 'A snowbound village at night or dawn: cob cottages under thick snow with lit windows and chimney smoke, a lane, a church tower, a high garden wall, a drain bank with a pipe, hedges and fences, bare trees and a wood, an estuary. Strange footprints (hoofprints) can appear in the snow one step at a time. Two hunting hounds.';
export const opts = { prints: '"hoof" (cloven hoofprints, default) or "boot"' };
export function build(E) {
const G = new THREE.Group(); E.scene.add(G); const scene = G;
const smooth = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const hsh = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hsh(ix, iz), hsh(ix + 1, iz), ux), lerp(hsh(ix, iz + 1), hsh(ix + 1, iz + 1), ux), uz); }
// the snow surface height everywhere on land (also used to seat the prints, the people and the props)
function groundH(x, z) {
  let y = (vnoise(x * .35, z * .35) - .5) * .12 + (vnoise(x * 1.3 + 7, z * 1.3) - .5) * .03;   // soft drifts
  y += smooth(40, 120, z) * (14 + 10 * vnoise(x * .02, z * .02)) * smooth(40, 120, z);         // the hills behind the village
  y -= smooth(-33, -40, z) * 1.5;                                                              // the bank down to the water
  y += smooth(-108, -116, z) * 1.5 + smooth(-118, -170, z) * 22 * (.6 + .4 * vnoise(x * .03, 3));   // the far shore and its hills
  return y;
}
const groundN = (x, z) => { const e = .05; return v(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize(); };
function snowC(seed, base = '#eef1f6') {
  const n = 1024, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = base; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) { const px = R() * n, py = R() * n, r = 30 + R() * 140; const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(150,170,205,${.05 + R() * .07})`); g.addColorStop(1, 'rgba(150,170,205,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
  for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(140,160,200,${.08 + R() * .08})`; x.lineWidth = 2 + R() * 5; x.beginPath(); const px = R() * n, py = R() * n; x.moveTo(px, py); x.bezierCurveTo(px + 80, py - 20 + R() * 40, px + 160, py + R() * 40, px + 240 + R() * 80, py + R() * 30); x.stroke(); }
  for (let i = 0; i < 5000; i++) { x.fillStyle = R() < .7 ? `rgba(255,255,255,${R() * .9})` : `rgba(120,140,180,${R() * .25})`; x.fillRect(R() * n, R() * n, 1.5, 1.5); }
  return c;
}
const snowM = new THREE.MeshStandardMaterial({ map: tex(snowC(5), [26, 18]), color: '#ffffff', roughness: .82, metalness: 0 });
const SNOWCOL = new THREE.Color('#ffffff'), THAWCOL = new THREE.Color('#9aa088');
// land: the village bank (z -44..150) and the far shore (z -190..-104), both cut to the same height function
function landMesh(x0, x1, z0, z1, nx, nz, m = snowM) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundH(p.getX(i), p.getZ(i)));
  g.computeVertexNormals(); const mm = new THREE.Mesh(g, m); mm.receiveShadow = true; scene.add(mm); return mm;
}
const LAND = [landMesh(-160, 160, -46, 150, 320, 196), landMesh(-200, 200, -200, -104, 120, 48)];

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
function windowsGlow(k) { winM.emissiveIntensity = 1.6 * k; winM.color.set(k > .1 ? '#3a2a1a' : '#5a6470'); }

// a snow cap: a rounded slab that sags over the edges (two-sided, so it reads from below too)
function snowSlab(w, d, th, parent, px, py, pz, ry = 0, rx = 0) {
  const g = new THREE.BoxGeometry(w, th, d, 6, 1, 4); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i) / (w / 2), Z = p.getZ(i) / (d / 2); if (p.getY(i) > 0) p.setY(i, p.getY(i) * (1 - .55 * Math.max(Math.abs(X), Math.abs(Z)) ** 4)); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, snowM); m.position.set(px, py, pz); m.rotation.set(rx, ry, 0, 'YXZ'); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
// ---------- the cottage: cob walls, a gable roof (thatch or slate) under a thick snow cap, small lit windows, a door, chimneys ----------
// local frame: walls w (x) by d (z), eaves at h, ridge along x at h + rise, the front (door side) faces +z
const COTTAGES = [];
const SNOWS = [];   // every snow surface a print can sit on (raycast targets)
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
function smokeSet(t, on = 1) { for (const S of SMOKES) S.sm.forEach((sp, k) => { const ph = ((t * .22 + k / S.sm.length + S.seed * .37) % 1); sp.position.copy(S.base).add(v(Math.sin(ph * 5 + S.seed) * .3 + ph * .9, ph * 3.2, Math.cos(ph * 4 + S.seed) * .2)); sp.scale.setScalar(.35 + ph * 1.6); sp.material.opacity = on * .55 * Math.sin(Math.PI * ph); }); }

// the terrace that faces the lane (the roofs of the hook), the row across the lane, scattered cottages
const TERRACE = [-6.75, -2.25, 2.25, 6.75].map((x, i) => cottage({ x, z: 0, roof: i % 3 === 1 ? 'slate' : 'thatch', seed: i + 1, chim: i === 0 ? [-1, 1] : [1], wins: [-1, 1], door: i % 2 ? -.15 : .15 }));
const ACROSS = [-8, -1, 6.5, 13].map((x, i) => cottage({ x, z: 11.5, ry: Math.PI, roof: i % 2 ? 'thatch' : 'slate', seed: i + 6, w: 5, chim: [i % 2 ? 1 : -1] }));
[[-20, -6, .4], [17, -4, -.3], [24, 14, 1.9], [-14, 24, 2.6], [30, -12, .2], [-30, -10, -.2]].forEach(([x, z, ry], i) => cottage({ x, z, ry, roof: i % 2 ? 'slate' : 'thatch', seed: i + 11, w: 5 + (i % 3) * .5 }));
// the church: a squat Devon tower with battlements and a nave, behind the terrace
const CHURCH = new THREE.Group(); CHURCH.position.set(-4, groundH(-4, -16), -16); scene.add(CHURCH);
{ const T = box(4.2, 12, 4.2, churchM, 0, 6, 0, CHURCH); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { box(.7, .8, .5, churchM, -1.6 + i * 1.07, 12.4, s * 1.85, CHURCH); box(.5, .8, .7, churchM, s * 1.85, 12.4, -1.6 + i * 1.07, CHURCH); }
  snowSlab(4.3, 4.3, .18, CHURCH, 0, 12.05, 0); box(.9, 1.5, .1, darkM, 0, 9, 2.12, CHURCH, false);
  const clk = new THREE.Mesh(new THREE.CircleGeometry(.6, 24), mat('#e8e0cc')); clk.position.set(0, 7.2, 2.12); CHURCH.add(clk);
  box(5.5, 5, 12, churchM, 0, 2.5, -8, CHURCH); const nr = new THREE.Mesh(new THREE.CylinderGeometry(.01, 3.6, 12.4, 4, 1), slateM); nr.rotation.set(Math.PI / 2, 0, Math.PI / 4); nr.scale.set(1, 1, .55); nr.position.set(0, 6.2, -8); CHURCH.add(nr); }
// ---------- walls, the drain bank, hedges, fences, trees ----------
const WALL = { x0: -31, x1: -15, z: 9.6, h: 2.3, t: .55 };
{ const W2 = WALL, len = W2.x1 - W2.x0, y0 = groundH((W2.x0 + W2.x1) / 2, W2.z);
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, W2.h + .4, W2.t), new THREE.MeshStandardMaterial({ map: tex(stoneC(12), [len / 2.2, 1.2]), roughness: .95 })); m.position.set((W2.x0 + W2.x1) / 2, y0 + W2.h / 2 - .2, W2.z); m.castShadow = m.receiveShadow = true; scene.add(m);
  W2.top = y0 + W2.h; W2.snow = snowSlab(len + .1, W2.t + .14, .2, scene, (W2.x0 + W2.x1) / 2, W2.top + .02, W2.z);
}
// the drain bank: a raised earth path, and the 4-inch iron pipe that runs under it (mouths on both faces)
const DRAIN = { x: -38, z0: 23.0, z1: 27.0, h: .62 };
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
const FENCE = [];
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
const WOOD = { x: 54, z: 56 };
for (let i = 0; i < 46; i++) { const R = mulberry(200 + i); const x = 40 + R() * 34, z = 50 + R() * 22; if (Math.abs(x - 52) < 1.6 && z < 60) continue; tree(x, z, 1.4 + R() * .6, 300 + i); }
// the far shore: a line of low cottages and a church spire as dark shapes, and hills (from the land mesh)
[[-30, -120], [-10, -121], [20, -119], [44, -122], [-50, -123]].forEach(([x, z], i) => cottage({ x, z, ry: Math.PI + (i - 2) * .1, roof: 'slate', seed: 20 + i, w: 5, chim: [1] }));
// a lantern standing on a post at the lane's corner, and a pump
const POSTLAMP = lamp(v(9.2, groundH(9.2, 7.5) + 2.2, 7.5), scene, 5, false);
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
const hoofM = new THREE.MeshStandardMaterial({ map: hoofT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: .9 });
const hoofG = new THREE.PlaneGeometry(.17, .2);
const puffT = (() => { const c = P.cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.5, 'rgba(240,244,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const TRAILS = {};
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
function makeHound(seed = 1, coat = '#e8dcc4') {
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
const HOUNDS = [makeHound(3, '#ece2cc'), makeHound(7, '#d8c4a0')];


function snowThaw(k) { snowM.color.copy(SNOWCOL).lerp(THAWCOL, k); snowM.roughness = .82 - .35 * k; hoofM.opacity = 1 - k; }
const ROOF = TRAILS.roof, LANE = TRAILS.lane, FIELDS = TRAILS.fields, WA = TRAILS.wallA, WB = TRAILS.wallB, DA = TRAILS.drainA, DB = TRAILS.drainB, RA = TRAILS.riverA, RB = TRAILS.riverB, WD = TRAILS.wood, END = TRAILS.end;
const hideTrails = () => Object.values(TRAILS).forEach(T => T.hide());
// prints: in a view, sh.props.prints = "walk" presses them in step by step over the shot; "all" shows the whole trail; "none" hides it
const walkT = (T, u, sh, sc = 1.3) => { const m = sh.props?.prints || 'walk'; if (m === 'none') return; T.show(m === 'all' ? T.count : lerp(T.count * .25, T.count, u), { noPuff: m === 'all', scale: sc }); };
const allT = (T, sh, sc = 1.3) => { if ((sh.props?.prints || 'all') !== 'none') T.show(T.count, { noPuff: true, scale: sc }); };
let headP = v(0, 0, 0);
const views = {
  roofs_night: { desc: 'Night, moonlight on a row of snowy cottage roofs: footprints walk along the roofs by themselves, step by step, the camera tracking the invisible walker. A perfect hook.', mood: 'night', lit: true,
    cam: u => { const h = ROOF.pt(lerp(ROOF.count * .3, ROOF.count - 1, u)); headP = h; return [v(h.x - 3.4, h.y + 1.7, h.z + 7.2), v(h.x - .5, h.y - .9, h.z), 46]; },
    frame(t, u, sh) { const m = sh.props?.prints || 'walk'; if (m !== 'none') ROOF.show(m === 'all' ? ROOF.count : lerp(ROOF.count * .3, ROOF.count, u), { scale: 1.2 }); } },
  village_dawn: { desc: 'Dawn over the whole snowbound village from above: roofs, the church tower, chimney smoke, the estuary beyond. Good for the date and place.', mood: 'dawn',
    cam: u => [v(lerp(26, 20, u), lerp(16, 12, u), lerp(34, 27, u)), v(lerp(-2, -3, u), 2, lerp(-4, -2, u)), 44], frame(t, u, sh) { allT(LANE, sh); } },
  cottage_door: { desc: 'At a cottage front door at dawn: one person steps out into the snow (put them on spot a); prints in the lane.', mood: 'dawn',
    cam: u => [v(lerp(.6, .2, u), 1.45, lerp(6.6, 6.0, u)), v(-2.3, 1.15, 2.6), 44], spots: { a: [-2.44, 2.9], b: [-1.5, 3.4] }, frame(t, u, sh) { allT(LANE, sh); } },
  prints_lane: { desc: 'A low glide along a single line of strange footprints in the snowy lane. Good for "a single line of prints".', mood: 'dawn',
    cam: u => [v(lerp(-7.5, -4.5, u), 1.35, 8.2), v(lerp(-4, -1, u), .1, 5.0), 44], spots: { a: [-2.44, 2.9] }, frame(t, u, sh) { allT(LANE, sh); } },
  fields_high: { desc: 'High over gardens and snowy fields: the trail of prints running on and on toward a wood. Good for "mile after mile".', mood: 'dawn',
    cam: u => [v(lerp(30, 34, u), lerp(30, 36, u), lerp(40, 46, u)), v(0, 0, -6), 44], frame(t, u, sh) { allT(LANE, sh, 2.4); allT(FIELDS, sh, 2.4); } },
  garden_rise: { desc: 'From the garden gate the camera rises high over the cabbage rows and the fields, following the trail.', mood: 'dawn',
    cam: u => { const e = u * u * (3 - 2 * u); return [v(lerp(17.5, 8, e), lerp(1.6, 34, e), lerp(13.5, 4, e)), v(lerp(20.5, 34, u), lerp(.2, 0, u), lerp(20, 40, u)), lerp(48, 50, u)]; }, frame(t, u, sh) { allT(LANE, sh, lerp(1.3, 3, u)); allT(FIELDS, sh, lerp(1.3, 3.2, u)); } },
  wall_foot: { desc: 'At the foot of a high garden wall: prints walk right up to it and stop. One person (spot a) looks up at it.', mood: 'dawn',
    cam: u => [v(lerp(-23.4, -23.7, u), lerp(1.9, 1.6, u), lerp(18.6, 17.8, u)), v(-25.4, lerp(.5, 1.5, u), 10.8), 46], spots: { a: [-24.5, 12.5] }, frame(t, u, sh) { walkT(WA, u, sh, 1.4); } },
  wall_top: { desc: 'The camera rises over the top of the high wall: the prints carry on along the snow on top of the wall. Impossible.', mood: 'dawn',
    cam: u => [v(lerp(-24.2, -21.5, u), lerp(2.6, 4.1, u), lerp(12.8, 12.6, u)), v(lerp(-23.8, -18, u), WALL.top + .1, WALL.z), 46], spots: { a: [-24.5, 12.5] }, frame(t, u, sh) { allT(WA, sh, 1.4); walkT(WB, u, sh, 1.4); } },
  drain_mouth: { desc: 'A tiny iron drainpipe in a bank: prints go right up to its mouth and stop. One person (spot a, small) points at it.', mood: 'dawn',
    cam: u => [v(DRAIN.x + lerp(2.4, 1.9, u), lerp(1.7, 1.4, u), DRAIN.z1 + lerp(4.6, 3.8, u)), v(DRAIN.x + .1, DRAIN.y + .15, DRAIN.z1 + .3), 44], spots: { a: [DRAIN.x - .5, DRAIN.z1 + .25] }, frame(t, u, sh) { allT(DA, sh, 1.2); } },
  drain_far: { desc: 'The other side of the bank: prints step out of the far end of the pipe and walk away.', mood: 'dawn',
    cam: u => [v(DRAIN.x - lerp(1.6, 2.4, u), lerp(1.5, 1.8, u), DRAIN.z0 - lerp(3.0, 3.6, u)), v(DRAIN.x - .4, DRAIN.y + .2, DRAIN.z0 - .6), 44], frame(t, u, sh) { walkT(DB, u, sh, 1.2); } },
  river_cross: { desc: 'Prints go down to the edge of a wide river; the camera flies across the water to the far shore where they come out again.', mood: 'grey', sea: { amp: .1, foam: 0 },
    cam: u => { const e = u * u * (3 - 2 * u); return [v(lerp(5.2, 4.2, e), lerp(2.6, 3.2, e) + Math.sin(Math.PI * e) * 6, lerp(-29, -104.5, e)), v(lerp(3.3, 1.7, e), lerp(-1, -.2, e), lerp(-40, -114, e)), 48]; }, frame(t, u, sh) { allT(RA, sh, 1.6); allT(RB, sh, 1.6); } },
  lane_night: { desc: 'Night in the lane: lit windows, a lantern post, the prints in the snow. Villagers can huddle at a door (spots a, b).', mood: 'night', lit: true,
    cam: u => [v(lerp(-6, -5.4, u), 1.8, lerp(9.5, 9.1, u)), v(-1, 1.2, 2), 46], spots: { a: [-2.4, 3.4], b: [-1.3, 3.8], c: [-.4, 3.3] }, frame(t, u, sh) { allT(LANE, sh); } },
  door_huddle: { desc: 'Night, close at a cottage door: two or three villagers huddle in lantern light (spots a, b, c), frightened.', mood: 'night', lit: true,
    cam: u => [v(lerp(3.5, 3.2, u), 1.2, lerp(7.2, 6.5, u)), v(1.6, 1.5, 2.1), 46], spots: { a: [2.5, 2.95], b: [1.8, 3.3], c: [3.2, 3.2] } },
  wood_edge: { desc: 'The edge of a dark wood in the snow: two hounds sniff along the prints, hunters with a lantern behind them (spots a, b).', mood: 'dusk',
    cam: u => [v(lerp(49.0, 49.3, u), lerp(1.45, 1.4, u), lerp(44.6, 45.6, u)), v(52.4, .75, lerp(50.0, 51.0, u)), 48], spots: { a: [52.4, 51.8], b: [54.6, 54.0] },
    frame(t, u, sh) { allT(WD, sh, 1.5); HOUNDS.forEach((d, i) => { d.root.visible = true; d.root.scale.setScalar(1.6); const z = lerp(48.6, 49.6, u) + i * 1.5, x = 51.9 + i * 1.3; d.root.position.set(x, groundH(x, z), z); d.root.rotation.y = -Math.PI / 2 - .5; if (sh.props?.dogs === 'flee') { d.run(t * 14 + i); d.cower(t); } else d.sniff(t + i * .7); }); } },
  thaw_lane: { desc: 'Grey thaw: the snow in the lane turns to slush and the prints melt away. Good for "then the snow melted".', mood: 'grey',
    cam: u => [v(lerp(-7, -5, u), lerp(1.4, 1.2, u), lerp(7.6, 7.2, u)), v(lerp(-2, 1, u), .4, 4.2), 46], frame(t, u, sh) { snowThaw(u * .85); LANE.show(LANE.count, { noPuff: true, scale: 1.3 }); } },
  prints_at_lens: { desc: 'Night: the prints come down the lane straight at the camera, the last one landing right under the lens. A perfect last shot.', mood: 'night', lit: true,
    cam: u => [v(8.3, lerp(.75, .55, u), 5.0), v(lerp(1, 4, u), .05, 5.0), 44], frame(t, u, sh) { END.show(lerp(END.count * .2, END.count, u), { scale: 1.3 }); } },
  church: { desc: 'The squat church tower under snow at dawn, from the lane.', mood: 'dawn',
    cam: u => [v(lerp(7, 6, u), lerp(9, 9.6, u), lerp(16, 14.5, u)), v(-4, lerp(5.5, 6.5, u), -16), 34] },
};
return { group: G, views, ground: groundH, seaY: -.95,
  reset(t, sh) { hideTrails(); snowThaw(0); windowsGlow(.25); smokeSet(t, 1); HOUNDS.forEach(d => d.root.visible = false); },
  lights(t, on) { windowsGlow(on ? 1 : .25); },
  marks: {} };
}
