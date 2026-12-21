// Set: Point Pleasant, West Virginia, 1966-67 (the Mothman sightings and the Silver Bridge). Four places, each its own group,
// shown one at a time (zone(name)) so their practical lights never count against each other:
//  road:   a two-lane country road at night through bare November woods, past a fenced, derelict Second World War
//          explosives plant (a brick power house with a tall chimney, earth-covered bunkers, a water tower, a mercury lamp
//          over the gate); utility poles and wires; dry weeds on the shoulders.
//  town:   the main street at night: brick storefronts, streetlamps, the police station with its lit sign.
//  bridge: the Ohio River at dusk and the Silver Bridge (an eyebar-chain suspension bridge in aluminium paint), rush-hour
//          traffic on its deck; it can collapse (bridge(k)).
//  rooms:  a hangar where the bridge's broken eyebar lies under work lamps; a writer's room at night.
// Shared: a 1960s sedan with real headlights (shadow-casting spot, beams in the haze), taillights and a lit speedometer;
// the creature (a grey man-shaped figure with folding wings and glowing red eyes); a sandhill crane; the moon.
// Scale: metres. World: the road runs along x at z = 0 (the car drives toward +x, the plant on its left at -z).
import { THREE, P, mulberry, TAU, tex, mat, box, v, lerp, noiseCanvas, grainLite, glowT, smokeT, cardMesh, roundCard } from '../core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const desc = 'Point Pleasant, West Virginia, 1966-67: a night road through bare woods past a derelict WWII explosives plant (power house and chimney, bunkers, water tower, fence), a 1960s car with headlights, the town main street and police station at night, the Ohio River and the Silver Bridge at dusk (it can collapse), a hangar with the broken eyebar, a writer\'s room; the winged creature with red eyes.';
export const opts = {};
export function build(E) {
const ROOT = new THREE.Group(); E.scene.add(ROOT);
const ZONES = {};
const zone = (name, x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); ROOT.add(g); ZONES[name] = g; return g; };
const ZR = zone('road', 0, 0), ZT = zone('town', 0, 1400), ZB = zone('bridge', 0, -2400), ZL = zone('rooms', 1600, 0);
const smooth = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const hsh = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hsh(ix, iz), hsh(ix + 1, iz), ux), lerp(hsh(ix, iz + 1), hsh(ix + 1, iz + 1), ux), uz); }
const cv = (w, h) => P.cv(w, h);
const sprite = (col, s, op = 1, parent) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: op })); sp.scale.setScalar(s); if (parent) parent.add(sp); return sp; };
const glowM = (col, k = 2) => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: k, roughness: .4 });

// ================================================================ textures ================================================================
function asphaltC() {   // a worn two-lane blacktop: aggregate, tar-sealed cracks, an oil band down each lane, a dashed yellow centre line, faded white edges
  const n = 1024, c = cv(n, n), x = c.getContext('2d'), R = mulberry(3); x.fillStyle = '#3a3a3c'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 26000; i++) { const g = 40 + R() * 70 | 0; x.fillStyle = `rgba(${g},${g},${g + 2},${.25 + R() * .5})`; x.fillRect(R() * n, R() * n, 1 + R() * 2.5, 1 + R() * 2.5); }
  for (const vy of [.28, .72]) { const g = x.createLinearGradient(0, (vy - .1) * n, 0, (vy + .1) * n); g.addColorStop(0, 'rgba(10,10,10,0)'); g.addColorStop(.5, 'rgba(10,10,12,.35)'); g.addColorStop(1, 'rgba(10,10,10,0)'); x.fillStyle = g; x.fillRect(0, (vy - .1) * n, n, .2 * n); }
  for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(14,14,16,${.5 + R() * .4})`; x.lineWidth = 3 + R() * 5; x.beginPath(); let px = R() * n, py = R() * n; x.moveTo(px, py); for (let k = 0; k < 7; k++) { px += (R() - .5) * 120; py += (R() - .5) * 60; x.lineTo(px, py); } x.stroke(); }
  for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(24,24,26,${.4 + R() * .3})`; x.fillRect(R() * n, R() * n, 80 + R() * 200, 50 + R() * 100); }
  // the centre line: dashes, worn
  for (let k = 0; k < 2; k++) { x.fillStyle = '#c8a028'; x.fillRect(k * n / 2 + 20, n * .49, n * .22, n * .022); x.fillStyle = 'rgba(58,58,60,.5)'; for (let j = 0; j < 40; j++) x.fillRect(k * n / 2 + 20 + R() * n * .22, n * .49 + R() * n * .02, 2 + R() * 8, 2 + R() * 5); }
  for (const vy of [.045, .94]) { x.fillStyle = 'rgba(220,218,208,.55)'; x.fillRect(0, vy * n, n, n * .016); x.fillStyle = 'rgba(58,58,60,.55)'; for (let j = 0; j < 260; j++) x.fillRect(R() * n, vy * n + R() * n * .016, 3 + R() * 14, 2 + R() * 5); }
  return c; }
function groundC() {   // November ground: flattened tan grass, fallen oak leaves, bare dark earth
  const n = 1024, c = cv(n, n), x = c.getContext('2d'), R = mulberry(5); x.fillStyle = '#4e4030'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 300; i++) { const px = R() * n, py = R() * n, r = 30 + R() * 110, g = x.createRadialGradient(px, py, 0, px, py, r); const d = R() < .5; g.addColorStop(0, d ? 'rgba(30,24,16,.35)' : 'rgba(120,100,60,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
  for (let i = 0; i < 14000; i++) { const px = R() * n, py = R() * n, a = -Math.PI / 2 + (R() - .5) * 1.6, l = 6 + R() * 22; const t = R(); x.strokeStyle = t < .5 ? `rgba(${150 + R() * 50 | 0},${125 + R() * 40 | 0},${70 + R() * 30 | 0},${.35 + R() * .4})` : `rgba(${70 + R() * 30 | 0},${58 + R() * 20 | 0},${38},${.4})`; x.lineWidth = 1 + R() * 1.4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  for (let i = 0; i < 2600; i++) { const px = R() * n, py = R() * n, r = 3 + R() * 6; x.fillStyle = ['#7a4a22', '#8a5a2a', '#5a3a1e', '#9a6a30', '#6a4020'][R() * 5 | 0]; x.beginPath(); x.ellipse(px, py, r, r * .55, R() * TAU, 0, TAU); x.fill(); }
  return c; }
function barkC(seed, base = '#4a4640') { const n = 256, c = cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = base; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 400; i++) { x.strokeStyle = `rgba(${R() < .5 ? '18,16,14' : '120,116,108'},${R() * .45})`; x.lineWidth = 1 + R() * 3; const px = R() * n; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + (R() - .5) * 14, n); x.stroke(); }
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(110,120,90,${R() * .25})`; x.fillRect(R() * n, R() * n, 6 + R() * 18, 4 + R() * 10); } return c; }
function twigC(seed) {   // the fine twigs of a bare crown: a fan of branching dark lines, a few brown leaves still hanging
  const n = 512, c = cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.lineCap = 'round';
  function br(px, py, a, l, w, d) { const ex = px + Math.cos(a) * l, ey = py + Math.sin(a) * l; x.strokeStyle = `rgba(40,34,30,${.75 + d * .05})`; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo((px + ex) / 2 + (R() - .5) * l * .2, (py + ey) / 2 + (R() - .5) * l * .2, ex, ey); x.stroke();
    if (d > 0) { const k = 2 + (R() < .4); for (let i = 0; i < k; i++) br(ex, ey, a + (R() - .5) * 1.3, l * (.6 + R() * .2), w * .66, d - 1); }
    else if (R() < .12) { x.fillStyle = ['#7a4a22', '#8a5a2a', '#6a3e1e'][R() * 3 | 0]; x.beginPath(); x.ellipse(ex, ey + 4, 5, 8, R(), 0, TAU); x.fill(); } }
  for (let i = 0; i < 5; i++) br(n / 2 + (R() - .5) * 40, n - 4, -Math.PI / 2 + (R() - .5) * 1.1, 110 + R() * 40, 5, 5);
  return c; }
function weedC(seed) {   // dry roadside weeds and broom sedge: pale tan stalks, seed heads
  const w = 512, h = 256, c = cv(w, h), x = c.getContext('2d'), R = mulberry(seed); x.lineCap = 'round';
  for (let i = 0; i < 220; i++) { const px = R() * w, l = 60 + R() * 180, a = -Math.PI / 2 + (R() - .5) * .7, ex = px + Math.cos(a) * l, ey = h + Math.sin(a) * l;
    x.strokeStyle = R() < .7 ? `rgba(${170 + R() * 50 | 0},${140 + R() * 40 | 0},${90 + R() * 30 | 0},.95)` : 'rgba(90,74,50,.95)'; x.lineWidth = 1.2 + R() * 2; x.beginPath(); x.moveTo(px, h); x.quadraticCurveTo(px + (ex - px) * .3, h - l * .6, ex, ey); x.stroke();
    if (R() < .3) { x.fillStyle = 'rgba(190,170,130,.9)'; x.beginPath(); x.ellipse(ex, ey, 3, 9, a + Math.PI / 2, 0, TAU); x.fill(); } }
  return c; }
function brickC(seed, w = 512, h = 512, base = '#7a3a2a') { const c = cv(w, h), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#6a6258'; x.fillRect(0, 0, w, h);
  const bh = 16, bw = 46; for (let r = 0; r * bh < h; r++) for (let k = -1; k * bw < w; k++) { const ox = k * bw + (r % 2) * bw / 2; const s = .75 + R() * .4; const b = new THREE.Color(base).multiplyScalar(s); x.fillStyle = '#' + b.getHexString(); x.fillRect(ox + 2, r * bh + 2, bw - 3, bh - 3); }
  for (let i = 0; i < 40; i++) { const g = x.createLinearGradient(0, 0, 0, h); const px = R() * w; g.addColorStop(0, 'rgba(20,16,14,.0)'); g.addColorStop(.3, `rgba(20,16,14,${R() * .3})`); g.addColorStop(1, 'rgba(20,16,14,0)'); x.fillStyle = g; x.fillRect(px, 0, 6 + R() * 30, h); }
  grainLite(x, w, h, seed); return c; }
function concreteC(seed, base = '#8a8a84') { const c = noiseCanvas(512, seed, base, ['#6a6a66', '#9a9a94', '#5a5a54', '#7a7a70'], .35, 1400, 22); const x = c.getContext('2d'), R = mulberry(seed);
  for (let i = 0; i < 30; i++) { const g = x.createLinearGradient(0, 0, 0, 512); const px = R() * 512; g.addColorStop(0, 'rgba(30,26,20,.45)'); g.addColorStop(1, 'rgba(30,26,20,0)'); x.fillStyle = g; x.fillRect(px, 0, 3 + R() * 20, 200 + R() * 300); }
  for (let i = 0; i < 12; i++) { x.fillStyle = `rgba(90,60,30,${R() * .3})`; x.fillRect(R() * 512, R() * 512, 30 + R() * 80, 20 + R() * 40); } return c; }
function rustC(seed, base = '#6a4a36') { const c = noiseCanvas(256, seed, base, ['#8a4a22', '#4a3428', '#9a5a2a', '#5a5048'], .5, 1200, 14); return c; }
const asphaltT = tex(asphaltC(), [1, 1]), groundT = tex(groundC(), [1, 1]);
const asphaltM = new THREE.MeshStandardMaterial({ map: asphaltT, roughness: .82, metalness: 0 });
const groundM = new THREE.MeshStandardMaterial({ map: groundT, roughness: .97 });
const barkM = new THREE.MeshStandardMaterial({ map: tex(barkC(13), [1, 3]), roughness: 1 });
const twigTs = [tex(twigC(21)), tex(twigC(22)), tex(twigC(23))];
const twigMs = twigTs.map(t => new THREE.MeshStandardMaterial({ map: t, alphaTest: .35, side: THREE.DoubleSide, roughness: 1 }));
const weedM = new THREE.MeshStandardMaterial({ map: tex(weedC(31)), alphaTest: .4, side: THREE.DoubleSide, roughness: 1 });
const brickM = (rep = [4, 3], seed = 41, base) => new THREE.MeshStandardMaterial({ map: tex(brickC(seed, 512, 512, base), rep), roughness: .95 });
const concM = (rep = [2, 2], seed = 43) => new THREE.MeshStandardMaterial({ map: tex(concreteC(seed), rep), roughness: .95 });
const rustM = new THREE.MeshStandardMaterial({ map: tex(rustC(45), [2, 2]), roughness: .8, metalness: .35 });

// ================================================================ the road zone ================================================================
// the land: the road flat at 0, gravel shoulders, shallow ditches, then the woods rising and falling away on both sides
function gH(x, z) { const a = Math.abs(z); let y = -.32 * smooth(3.6, 4.8, a) * smooth(7.5, 5.2, a);
  y += smooth(6, 16, a) * ((vnoise(x * .03, z * .03) - .4) * 7 + (vnoise(x * .12 + 4, z * .12) - .5) * 1.2);
  if (z < -9 && z > -70 && x > -110 && x < 5) y = lerp(y, .1 + (vnoise(x * .2, z * .2) - .5) * .3, smooth(-9, -14, z) * smooth(5, -2, x) * smooth(-110, -100, x) * smooth(-70, -62, z));   // the plant's levelled yard
  return y; }
{ const g = new THREE.PlaneGeometry(760, 340, 380, 170); g.rotateX(-Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { p.setY(i, gH(p.getX(i), p.getZ(i))); uv.setXY(i, p.getX(i) / 9, p.getZ(i) / 9); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, groundM); m.receiveShadow = true; ZR.add(m); }
const ROADL = 760;
{ const g = new THREE.PlaneGeometry(ROADL, 6.6, 1, 1); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * ROADL / 12);
  const m = new THREE.Mesh(g, asphaltM); m.position.y = .03; m.receiveShadow = true; ZR.add(m);
  const grM = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 7, '#6a6258', ['#4a443c', '#8a8070', '#5a5248', '#9a9284'], .7, 2400, 4), [120, 1]), roughness: 1 });
  for (const s of [-1, 1]) { const sg = new THREE.PlaneGeometry(ROADL, 1.3, 1, 1); sg.rotateX(-Math.PI / 2); const sm = new THREE.Mesh(sg, grM); sm.position.set(0, .015, s * 3.9); sm.receiveShadow = true; ZR.add(sm); } }
// bare November trees: a few trunk-and-branch models, each instanced along both sides of the road; their crowns carry twig cards
const TREES = [];
function treeGeos(seed) { const R = mulberry(seed), wood = [], twig = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = v(0, 1, 0);
  function branch(p, dir, len, r, d) { const end = p.clone().addScaledVector(dir, len);
    const g = new THREE.CylinderGeometry(r * .62, r, len, d > 2 ? 7 : 4, 1); g.translate(0, len / 2, 0); Q.setFromUnitVectors(up, dir); M.compose(p, Q, v(1, 1, 1)); g.applyMatrix4(M); wood.push(g);
    if (d === 0 || r < .02) { for (let k = 0; k < 2; k++) { const tg = new THREE.PlaneGeometry(2.6, 2.6); tg.translate(0, 1.1, 0); tg.rotateY(k * Math.PI / 2 + R()); Q.setFromUnitVectors(up, dir.clone().lerp(up, .5).normalize()); M.compose(end, Q, v(1, 1, 1)); tg.applyMatrix4(M); twig.push(tg); } return; }
    const n = d >= 3 ? 3 : 2 + (R() < .5);
    for (let i = 0; i < n; i++) { const a = R() * TAU, tilt = .35 + R() * .45; const nd = dir.clone().applyAxisAngle(v(Math.cos(a), 0, Math.sin(a)), tilt).lerp(up, .15).normalize();
      branch(end.clone().addScaledVector(dir, -len * R() * .25), nd, len * (.62 + R() * .16), r * .62, d - 1); } }
  const H = 5 + R() * 3.5; branch(v(0, -.3, 0), v((R() - .5) * .1, 1, (R() - .5) * .1).normalize(), H, .26 + R() * .1, 4);
  return [mergeGeometries(wood), mergeGeometries(twig)]; }
{ const kinds = [101, 102, 103, 104, 105].map(treeGeos), spots = kinds.map(() => []);
  const R = mulberry(9);
  for (let i = 0; i < 1500; i++) { const x = -360 + R() * 720, s = R() < .5 ? -1 : 1, z = s * (7.5 + Math.pow(R(), .8) * 150);
    if (z < -9 && z > -70 && x > -110 && x < 5 && R() < .85) continue;   // the plant's yard is mostly clear
    spots[i % kinds.length].push([x, z, .8 + R() * .55, R() * TAU]); }
  kinds.forEach(([wg, tg], k) => { const n = spots[k].length, wi = new THREE.InstancedMesh(wg, barkM, n), ti = new THREE.InstancedMesh(tg, twigMs[k % 3], n), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
    spots[k].forEach(([x, z, s, a], i) => { Q.setFromAxisAngle(v(0, 1, 0), a); M.compose(v(x, gH(x, z), z), Q, v(s, s, s)); wi.setMatrixAt(i, M); ti.setMatrixAt(i, M); });
    wi.castShadow = true; wi.receiveShadow = true; ti.receiveShadow = true; ZR.add(wi, ti); TREES.push(wi, ti); }); }
// a few dark red cedars among the bare trees
{ const cm = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 61, '#1e2a1c', ['#14201a', '#2a3a26', '#1a2618'], .5, 1600, 8), [2, 2]), roughness: 1, flatShading: true });
  const g = mergeGeometries([0, 1, 2, 3].map(k => { const c = new THREE.ConeGeometry(1.5 - k * .3, 2.6, 7, 1); c.translate(0, 1.4 + k * 1.3, 0); return c; }).concat([new THREE.CylinderGeometry(.08, .14, 2, 5).translate(0, .6, 0)]));
  const R = mulberry(62), pts = []; for (let i = 0; i < 160; i++) { const x = -360 + R() * 720, z = (R() < .5 ? -1 : 1) * (8 + R() * 120); if (z < -9 && z > -70 && x > -110 && x < 5) continue; pts.push([x, z, .8 + R() * .7]); }
  const im = new THREE.InstancedMesh(g, cm, pts.length), M = new THREE.Matrix4(); pts.forEach(([x, z, s], i) => { M.compose(v(x, gH(x, z), z), new THREE.Quaternion(), v(s, s * (1 + (i % 3) * .15), s)); im.setMatrixAt(i, M); }); im.castShadow = true; ZR.add(im); }
// dry weeds along both ditches (crossed cards), thick enough to catch the headlights
{ const g = mergeGeometries([0, 1].map(k => { const q = new THREE.PlaneGeometry(1.6, .8); q.translate(0, .38, 0); q.rotateY(k * Math.PI / 2); return q; }));
  const R = mulberry(71), pts = []; for (let i = 0; i < 2400; i++) { const x = -370 + R() * 740, s = R() < .5 ? -1 : 1, z = s * (4.6 + R() * 4.5); if (s < 0 && x > -24 && x < -15 && Math.abs(z) < 8) continue; pts.push([x, z]); }
  const im = new THREE.InstancedMesh(g, weedM, pts.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  pts.forEach(([x, z], i) => { Q.setFromAxisAngle(v(0, 1, 0), R() * TAU); const s = .7 + R() * .8; M.compose(v(x, gH(x, z) - .05, z), Q, v(s, s * (.8 + R() * .6), s)); im.setMatrixAt(i, M); }); ZR.add(im); }
// utility poles down the left side, three sagging wires
{ const poleM = new THREE.MeshStandardMaterial({ map: tex(barkC(19, '#4a3a2a'), [1, 4]), roughness: 1 }), wireM = mat('#141414', { roughness: .6 }), insM = mat('#3a5a6a', { roughness: .3 });
  const R = mulberry(81), tops = [];
  for (let x = -360; x <= 360; x += 38) { const z = -5.6, y0 = gH(x, z), h = 9 + R() * .6, lean = (R() - .5) * .04;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.11, .15, h, 8), poleM); p.position.set(x, y0 + h / 2 - .4, z); p.rotation.z = lean; p.castShadow = true; ZR.add(p);
    const arm = box(.12, .12, 2.2, poleM, x + lean * -h, y0 + h - 1.2, z, ZR); for (const dz of [-.95, 0, .95]) { const ins = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .16, 8), insM); ins.position.set(x + lean * -h, y0 + h - 1.06, z + dz); ZR.add(ins); }
    tops.push([x + lean * -h, y0 + h - .98, z]); }
  for (let i = 0; i + 1 < tops.length; i++) for (const dz of [-.95, 0, .95]) { const a = tops[i], b = tops[i + 1], N = 8;
    for (let k = 0; k < N; k++) { const u0 = k / N, u1 = (k + 1) / N, sag = u => -1.1 * 4 * u * (1 - u);
      const p0 = v(lerp(a[0], b[0], u0), lerp(a[1], b[1], u0) + sag(u0), a[2] + dz), p1 = v(lerp(a[0], b[0], u1), lerp(a[1], b[1], u1) + sag(u1), a[2] + dz);
      const w = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, p0.distanceTo(p1), 3), wireM); w.position.copy(p0).lerp(p1, .5); w.quaternion.setFromUnitVectors(v(0, 1, 0), p1.clone().sub(p0).normalize()); ZR.add(w); } } }
// ---------- the plant: a derelict wartime explosives works behind a chain-link fence ----------
const PLANT = {};
function chainC() { const n = 128, c = cv(n, n), x = c.getContext('2d'); x.strokeStyle = '#b8bcbc'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, n / 2); x.lineTo(n / 2, 0); x.lineTo(n, n / 2); x.lineTo(n / 2, n); x.closePath(); x.stroke(); return c; }
const chainM = new THREE.MeshStandardMaterial({ map: tex(chainC(), [1, 1]), alphaTest: .4, side: THREE.DoubleSide, metalness: .6, roughness: .45, color: '#9aa0a0' });
{ const postM = mat('#6a6e70', { metalness: .6, roughness: .5 }), wireM = mat('#5a5e60', { metalness: .6 });
  const run = (x0, x1, z) => { const L = x1 - x0, g = new THREE.PlaneGeometry(L, 2.2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / .12, uv.getY(i) * 2.2 / .12);
    const m = new THREE.Mesh(g, chainM); m.position.set((x0 + x1) / 2, gH((x0 + x1) / 2, z) + 1.15, z); ZR.add(m);
    for (let x = x0; x <= x1 + .01; x += 3) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 2.7, 6), postM); p.position.set(x, gH(x, z) + 1.3, z); p.castShadow = true; ZR.add(p);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .5, 4), postM); arm.position.set(x, gH(x, z) + 2.75, z + .15); arm.rotation.x = .8; ZR.add(arm); }
    for (let k = 0; k < 3; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, L, 3), wireM); w.rotation.z = Math.PI / 2; w.position.set((x0 + x1) / 2, gH(x0, z) + 2.5 + k * .12, z + .05 + k * .1); ZR.add(w); } };
  run(-110, -24, -9); run(-15, 4, -9);
  // the gate: one leaf swung half open, sagging
  const gate = new THREE.Group(); gate.position.set(-24, gH(-24, -9), -9); ZR.add(gate); const gm = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2), chainM); gm.position.set(2.1, 1.05, 0); gate.add(gm); gate.rotation.y = .7; gate.rotation.z = -.03;
  for (const [x, y, w, h] of [[2.1, .08, 4.2, .05], [2.1, 2.02, 4.2, .05], [.02, 1.05, .05, 2], [4.18, 1.05, .05, 2]]) box(w, h, .05, postM, x, y, 0, gate); }
// the sign on the fence by the gate
function signC() { const w = 768, h = 512, c = cv(w, h), x = c.getContext('2d'), R = mulberry(4); x.fillStyle = '#e8e2d2'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#a82a1e'; x.fillRect(0, 0, w, 150); x.fillStyle = '#f4efe2'; x.font = 'bold 92px "Courier New", monospace'; x.textAlign = 'center'; x.fillText('DANGER', w / 2, 110);
  x.fillStyle = '#1e1a16'; x.font = 'bold 54px "Courier New", monospace'; x.fillText('U.S. GOVERNMENT', w / 2, 230); x.fillText('PROPERTY', w / 2, 290); x.font = 'bold 46px "Courier New", monospace'; x.fillText('EXPLOSIVES AREA', w / 2, 380); x.fillText('KEEP OUT', w / 2, 440);
  for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(R() * w, R() * h, 0, R() * w, R() * h, 20 + R() * 70); g.addColorStop(0, `rgba(120,70,30,${.2 + R() * .3})`); g.addColorStop(1, 'rgba(120,70,30,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  for (let i = 0; i < 7; i++) { const px = R() * w, py = R() * h; x.fillStyle = '#2a2018'; x.beginPath(); x.arc(px, py, 6, 0, TAU); x.fill(); x.fillStyle = 'rgba(140,80,40,.6)'; x.beginPath(); x.arc(px + 2, py + 8, 7, 0, Math.PI); x.fill(); }
  grainLite(x, w, h, 9); return c; }
PLANT.sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1), new THREE.MeshStandardMaterial({ map: tex(signC()), roughness: .8 })); PLANT.sign.position.set(-12.5, gH(-12.5, -8.9) + 1.35, -8.86); ZR.add(PLANT.sign);
// the power house: a big brick hall with rows of tall steel-sash windows, most panes broken, a flat roof; the chimney behind it
function facadeC(w = 1536, h = 1024) { const c = brickC(51, w, h, '#6e3426'), x = c.getContext('2d'), R = mulberry(52);
  for (let k = 0; k < 6; k++) { const wx = 80 + k * 240, wy = 220, ww = 150, wh = 560; x.fillStyle = '#8a8a84'; x.fillRect(wx - 12, wy - 16, ww + 24, wh + 30);
    for (let r = 0; r < 10; r++) for (let q = 0; q < 4; q++) { const px = wx + q * ww / 4, py = wy + r * wh / 10, br = R(); x.fillStyle = br < .45 ? '#050608' : br < .75 ? `rgba(${30 + R() * 30 | 0},${38 + R() * 30 | 0},${48 + R() * 30 | 0},1)` : `rgba(${90 + R() * 60 | 0},${100 + R() * 50 | 0},${110 + R() * 40 | 0},1)`; x.fillRect(px + 3, py + 3, ww / 4 - 6, wh / 10 - 6);
      if (br > .45 && br < .55) { x.fillStyle = '#050608'; x.beginPath(); x.moveTo(px + 3, py + 3); x.lineTo(px + ww / 4 - 3, py + 3); x.lineTo(px + 10, py + wh / 10 - 8); x.fill(); } }
    x.fillStyle = '#3a3a38'; for (let r = 0; r <= 10; r++) x.fillRect(wx, wy + r * wh / 10 - 2, ww, 4); for (let q = 0; q <= 4; q++) x.fillRect(wx + q * ww / 4 - 2, wy, 4, wh); }
  x.fillStyle = '#8a8a84'; x.fillRect(0, 0, w, 40); x.fillRect(0, h - 60, w, 60);
  for (let i = 0; i < 30; i++) { const g = x.createLinearGradient(0, 0, 0, h); const px = R() * w; g.addColorStop(0, 'rgba(10,8,6,.5)'); g.addColorStop(1, 'rgba(10,8,6,0)'); x.fillStyle = g; x.fillRect(px, 40, 4 + R() * 16, 300 + R() * 500); }
  return c; }
{ const PH = new THREE.Group(); PH.position.set(-46, gH(-46, -32), -32); ZR.add(PH); PLANT.house = PH;
  const W = 34, D = 18, H = 15, side = brickM([8, 4], 53, '#6e3426'), fac = new THREE.MeshStandardMaterial({ map: tex(facadeC()), roughness: .92 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [side, side, mat('#3a3834'), side, fac, side]); b.position.y = H / 2; b.castShadow = b.receiveShadow = true; PH.add(b);
  box(W + .6, .6, D + .6, concM([6, 1], 44), 0, H + .3, 0, PH); box(W + .3, .8, D + .3, concM([6, 1], 47), 0, .4, 0, PH);
  // a dark doorway and a loading dock
  box(4.2, 5, .3, mat('#060606'), 9, 2.5, D / 2 + .02, PH); box(9, 1.2, 3, concM([2, 1], 48), 9, .6, D / 2 + 1.5, PH);
  // the chimney: tall brick stack with iron bands, its top blackened
  const ch = new THREE.Group(); ch.position.set(-46 + 22, gH(-24, -42), -42); ZR.add(ch); PLANT.chimney = ch; PLANT.chimneyTop = 46;
  const cm = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.6, 46, 18, 1, true), brickM([6, 26], 55, '#7a3a2a')); cm.position.y = 23; cm.castShadow = true; ch.add(cm);
  const capM = mat('#1a1614'); const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.6, 1.4, 18), capM); cap.position.y = 45.6; ch.add(cap);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(1.4, 18), mat('#030303')); inner.rotation.x = -Math.PI / 2; inner.position.y = 46.31; ch.add(inner);
  for (let k = 0; k < 9; k++) { const y = 4 + k * 4.6, r = lerp(2.6, 1.5, y / 46) + .03; const bd = new THREE.Mesh(new THREE.TorusGeometry(r, .07, 5, 24), rustM); bd.rotation.x = Math.PI / 2; bd.position.y = y; ch.add(bd); }
  box(6.4, 2.4, 6.4, concM([2, 1], 49), 0, 1.2, 0, ch); }
// earth-covered bunkers: grassy mounds with a concrete headwall and a rusted steel door facing the yard road
{ const moundM = new THREE.MeshStandardMaterial({ map: groundT, roughness: 1, color: '#8a8a80' }), hw = concM([2, 1], 57), doorM = rustM;
  for (const [x, z, ry] of [[-88, -26, .1], [-74, -52, -.2], [-12, -46, .3], [-100, -55, 0]]) { const g = new THREE.Group(); g.position.set(x, gH(x, z) - .2, z); g.rotation.y = ry; ZR.add(g);
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2), moundM); m.scale.set(6, 4.4, 9); m.receiveShadow = true; m.castShadow = true; g.add(m);
    const wall = box(6.4, 4.2, .6, hw, 0, 2.1, 8.2, g); wall.castShadow = true; box(1.8, 2.3, .1, doorM, 0, 1.15, 8.55, g); box(.12, .12, .2, mat('#1a1614'), .6, 1.2, 8.62, g); }
}
// the water tower: a riveted tank on four braced legs
{ const g = new THREE.Group(); g.position.set(-70, gH(-70, -16), -16); ZR.add(g); PLANT.tower = g; const legM = mat('#4a4846', { metalness: .5, roughness: .6 });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.14, .18, 18, 6), legM); l.position.set(a * 2.6, 9, b * 2.6); l.rotation.set(-b * .06, 0, a * .06); l.castShadow = true; g.add(l); }
  for (let k = 0; k < 3; k++) for (const s of [[1, 0], [0, 1]]) { const y = 4 + k * 5; const br = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 7.6, 4), legM); br.position.set(s[1] ? 2.5 : 0, y, s[0] ? 2.5 : 0); br.rotation.set(s[0] ? 0 : 0, s[0] ? 0 : Math.PI / 2, Math.PI / 2 - .55); g.add(br);
    const br2 = br.clone(); br2.position.set(s[1] ? -2.5 : 0, y, s[0] ? -2.5 : 0); g.add(br2); }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 5.5, 24), rustM); tank.position.y = 20.5; tank.castShadow = true; g.add(tank);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.2, 24), mat('#3a3634', { metalness: .4 })); roof.position.y = 24.3; g.add(roof); }
// the mercury lamp over the gate: a cobra-head on a pole, its cold blue-white pool on the road
PLANT.lampPos = v(-20.5, 7.6, -6.2);
{ const pm = mat('#5a5e60', { metalness: .6, roughness: .5 }); const p = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, 8, 8), pm); p.position.set(-20.5, gH(-20.5, -7.6) + 4, -7.6); p.castShadow = true; ZR.add(p);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.6, 6), pm); arm.rotation.x = Math.PI / 2; arm.position.set(-20.5, 7.85, -6.9); ZR.add(arm);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.32, 12, 6, 0, TAU, 0, Math.PI / 2), pm); head.scale.set(1, .45, 1.5); head.position.copy(PLANT.lampPos).add(v(0, .1, 0)); ZR.add(head);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(.26, 16), glowM('#dfe8ff', 3)); lens.rotation.x = Math.PI / 2; lens.scale.set(1, 1.4, 1); lens.position.copy(PLANT.lampPos); ZR.add(lens);
  PLANT.lampGlow = sprite('#cfe0ff', 2.6, .7, ZR); PLANT.lampGlow.position.copy(PLANT.lampPos).add(v(0, -.15, 0));
  PLANT.lamp = new THREE.SpotLight('#cfdcff', 0, 30, .95, .6, 1.5); PLANT.lamp.position.copy(PLANT.lampPos); PLANT.lamp.target.position.set(-20.5, 0, -3); ZR.add(PLANT.lamp, PLANT.lamp.target); }
// a speed-limit sign and a mile post: small things the headlights pick out
function smallSignC() { const c = cv(256, 320), x = c.getContext('2d'); x.fillStyle = '#f0ece0'; x.fillRect(0, 0, 256, 320); x.strokeStyle = '#1a1a1a'; x.lineWidth = 10; x.strokeRect(12, 12, 232, 296);
  x.fillStyle = '#1a1a1a'; x.textAlign = 'center'; x.font = 'bold 46px "Courier New", monospace'; x.fillText('SPEED', 128, 80); x.fillText('LIMIT', 128, 130); x.font = 'bold 120px "Courier New", monospace'; x.fillText('45', 128, 260); return c; }
{ const sm = new THREE.MeshStandardMaterial({ map: tex(smallSignC()), roughness: .4, metalness: .1 }); for (const x of [-60, 70]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(.6, .75), sm); s.position.set(x, 1.9, 4.6); s.rotation.y = -Math.PI / 2 + .3; ZR.add(s); const p = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.1, 5), mat('#6a6a6a', { metalness: .5 })); p.position.set(x, .95, 4.62); ZR.add(p); } }

// ================================================================ the car ================================================================
// A four-door 1960s sedan, built along +x: a curved body with wheel arches and small tail fins, a glass cabin, chrome
// bumpers, grille, side trim and hubcaps, whitewall tyres, quad headlamps, red tail lamps. Inside: two bench seats, a dash
// with a lit speedometer and a steering wheel. car.set() drives it; car.lights() switches it on.
function makeCar(o = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.scale.set(1.33, 1.24, 1.3);
  const paint = new THREE.MeshPhysicalMaterial({ color: o.paint || '#7a1e22', roughness: .32, metalness: .35, clearcoat: 1, clearcoatRoughness: .12 });
  const paint2 = new THREE.MeshPhysicalMaterial({ color: o.top || '#e8e2d2', roughness: .35, metalness: .2, clearcoat: 1, clearcoatRoughness: .15 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#e0e4ea', metalness: 1, roughness: .14 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#1a2228', transparent: true, opacity: .26, roughness: .04, metalness: .2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2 });
  const tyre = mat('#141414', { roughness: .85 }), wall = mat('#e8e4da', { roughness: .7 }), dark = mat('#141210'), seatM = new THREE.MeshStandardMaterial({ color: o.seat || '#6a2a24', roughness: .7 });
  // the body: a side profile extruded across the car, with arches cut for the wheels; rounded by the bevel
  const sh = new THREE.Shape(); sh.moveTo(-1.95, .3); sh.lineTo(-1.64, .3); sh.absarc(-1.22, .3, .42, Math.PI, 0, true); sh.lineTo(.8, .3); sh.absarc(1.22, .3, .42, Math.PI, 0, true); sh.lineTo(1.97, .3);
  sh.lineTo(1.99, .5); sh.quadraticCurveTo(1.98, .66, 1.86, .7); sh.lineTo(.82, .76); sh.lineTo(-1.25, .77); sh.lineTo(-1.82, .8); sh.lineTo(-1.97, .78); sh.lineTo(-1.98, .5); sh.closePath();
  const bg = new THREE.ExtrudeGeometry(sh, { depth: 1.42, bevelEnabled: true, bevelThickness: .05, bevelSize: .04, bevelSegments: 4, curveSegments: 18 }); bg.translate(0, 0, -.71);
  const bm = new THREE.Mesh(bg, paint); bm.castShadow = true; bm.receiveShadow = true; body.add(bm);
  // the cabin: glass all round, a painted roof, pillars
  const cs = new THREE.Shape(); cs.moveTo(-1.2, .76); cs.lineTo(-.84, 1.19); cs.lineTo(.26, 1.2); cs.lineTo(.82, .77); cs.closePath();
  const cg = new THREE.ExtrudeGeometry(cs, { depth: 1.3, bevelEnabled: false }); cg.translate(0, 0, -.65); const cab = new THREE.Mesh(cg, glass); cab.renderOrder = 2; body.add(cab);
  const rs = new THREE.Shape(); rs.moveTo(-.88, 1.18); rs.lineTo(.3, 1.19); rs.quadraticCurveTo(.26, 1.24, .16, 1.245); rs.lineTo(-.76, 1.24); rs.quadraticCurveTo(-.84, 1.23, -.88, 1.18);
  const rg = new THREE.ExtrudeGeometry(rs, { depth: 1.34, bevelEnabled: true, bevelThickness: .03, bevelSize: .02, bevelSegments: 3 }); rg.translate(0, 0, -.67); const roof = new THREE.Mesh(rg, paint2); roof.castShadow = true; body.add(roof);
  const pil = (x0, y0, x1, y1, z, w = .05) => { const a = v(x0, y0, z), b = v(x1, y1, z), m = new THREE.Mesh(new THREE.BoxGeometry(w, a.distanceTo(b), .05), paint2); m.position.copy(a).lerp(b, .5); m.rotation.z = Math.atan2(-(x1 - x0), y1 - y0); m.castShadow = true; body.add(m); };
  for (const z of [-.66, .66]) { pil(.8, .77, .27, 1.2, z); pil(-.32, .77, -.32, 1.2, z, .07); pil(-1.18, .77, -.84, 1.2, z, .14); }
  // chrome: bumpers (wrapping round), a grille of bars, headlamp bezels, a side spear, window trim, hubcaps
  for (const s of [-1, 1]) { const bp = new THREE.Mesh(new THREE.CapsuleGeometry(.075, 1.5, 4, 10), chrome); bp.rotation.x = Math.PI / 2; bp.position.set(s * 2.03, .36, 0); body.add(bp);
    for (const zs of [-1, 1]) { const c2 = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .3, 4, 8), chrome); c2.rotation.z = Math.PI / 2; c2.position.set(s * 1.9, .36, zs * .82); body.add(c2); } }
  { const gc = cv(512, 128), x = gc.getContext('2d'); x.fillStyle = '#0a0a0c'; x.fillRect(0, 0, 512, 128); for (let k = 0; k < 7; k++) { const gg = x.createLinearGradient(0, k * 18 + 6, 0, k * 18 + 16); gg.addColorStop(0, '#f4f6fa'); gg.addColorStop(1, '#5a5e66'); x.fillStyle = gg; x.fillRect(0, k * 18 + 6, 512, 7); } for (let k = 0; k < 12; k++) { x.fillStyle = '#c8ccd4'; x.fillRect(k * 44 + 20, 0, 4, 128); }
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .22), new THREE.MeshStandardMaterial({ map: tex(gc), metalness: .9, roughness: .2 })); gm.rotation.y = Math.PI / 2; gm.position.set(2.0, .52, 0); body.add(gm); }
  const LAMPS = [];
  for (const z of [-.6, -.38, .38, .6]) { const bz = new THREE.Mesh(new THREE.TorusGeometry(.085, .018, 6, 16), chrome); bz.rotation.y = Math.PI / 2; bz.position.set(2.0, .55, z); body.add(bz);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.08, 16), new THREE.MeshStandardMaterial({ color: '#f8f4e8', emissive: '#fff4dc', emissiveIntensity: 0, roughness: .1, metalness: .3 })); lens.rotation.y = Math.PI / 2; lens.position.set(2.012, .55, z); body.add(lens); LAMPS.push(lens); }
  const spear = new THREE.Mesh(new THREE.BoxGeometry(3.4, .022, .02), chrome); for (const z of [-.76, .76]) { const s2 = spear.clone(); s2.position.set(-.1, .58, z); body.add(s2); const s3 = new THREE.Mesh(new THREE.BoxGeometry(2.1, .016, .02), chrome); s3.position.set(-.2, .775, z * .99); body.add(s3); }
  const TAILS = [];
  for (const z of [-.62, .62]) { const tl = new THREE.Mesh(new THREE.CircleGeometry(.075, 14), new THREE.MeshStandardMaterial({ color: '#7a0a08', emissive: '#ff1a10', emissiveIntensity: 0, roughness: .2 })); tl.rotation.y = -Math.PI / 2; tl.position.set(-2.0, .66, z); body.add(tl); TAILS.push(tl);
    const bz = new THREE.Mesh(new THREE.TorusGeometry(.08, .014, 6, 14), chrome); bz.rotation.y = Math.PI / 2; bz.position.set(-2.0, .66, z); body.add(bz); }
  { const pc = cv(256, 128), x = pc.getContext('2d'); x.fillStyle = '#e8c44a'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#1a2a5a'; x.font = 'bold 60px "Courier New", monospace'; x.textAlign = 'center'; x.fillText(o.plate || '7K-418', 128, 82); x.font = 'bold 20px "Courier New", monospace'; x.fillText('W. VA. 1966', 128, 116);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(.3, .15), new THREE.MeshStandardMaterial({ map: tex(pc), roughness: .5 })); pl.rotation.y = -Math.PI / 2; pl.position.set(-2.04, .46, 0); body.add(pl); }
  const WHEELS = [];
  for (const [x, z] of [[1.22, -.7], [1.22, .7], [-1.22, -.7], [-1.22, .7]]) { const w = new THREE.Group(); w.position.set(x, .34, z); body.add(w);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .22, 24), tyre); t.rotation.x = Math.PI / 2; t.castShadow = true; w.add(t);
    const ww = new THREE.Mesh(new THREE.RingGeometry(.17, .27, 24), wall); ww.position.z = Math.sign(z) * .112; if (z < 0) ww.rotation.y = Math.PI; w.add(ww);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .03, 20), chrome); hub.rotation.x = Math.PI / 2; hub.position.z = Math.sign(z) * .115; w.add(hub);
    const nut = new THREE.Mesh(new THREE.BoxGeometry(.24, .03, .02), dark); nut.position.z = Math.sign(z) * .13; w.add(nut); WHEELS.push(w); }
  // inside: the bench seats, the dash, the wheel, the speedometer
  for (const [x, h] of [[-.02, .4], [-.86, .36]]) { box(.5, .14, 1.24, seatM, x + .14, .52, 0, body); const back = box(.14, h, 1.24, seatM, x - .06, .62 + h / 2, 0, body); back.rotation.z = -.12; }
  box(.22, .16, 1.34, mat(o.dash || '#4a1a18', { roughness: .5 }), .78, .78, 0, body); box(.04, .03, 1.34, chrome, .68, .855, 0, body);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.17, .014, 6, 28), mat('#e8e0cc', { roughness: .4 })); wheel.position.set(.5, .9, -.33); wheel.rotation.y = Math.PI / 2; wheel.rotation.x = 0; wheel.rotation.z = 0; const wh = new THREE.Group(); wh.add(wheel); wh.position.set(0, 0, 0); body.add(wh);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .3, 6), chrome); col.rotation.z = Math.PI / 2 - .5; col.position.set(.63, .84, -.33); body.add(col);
  const SPEEDO = (() => { const c = cv(512, 512), x = c.getContext('2d'); x.fillStyle = '#0a0c0c'; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#c8ccd0'; x.lineWidth = 14; x.beginPath(); x.arc(256, 256, 240, 0, TAU); x.stroke();
    x.fillStyle = '#d8f0e0'; x.strokeStyle = '#d8f0e0'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let k = 0; k <= 12; k++) { const a = Math.PI * (.75 + k / 12 * 1.5); x.lineWidth = 6; x.beginPath(); x.moveTo(256 + Math.cos(a) * 214, 256 + Math.sin(a) * 214); x.lineTo(256 + Math.cos(a) * (k % 2 ? 196 : 180), 256 + Math.sin(a) * (k % 2 ? 196 : 180)); x.stroke();
      if (k % 2 === 0) { x.font = 'bold 44px "Courier New", monospace'; x.fillText(String(k * 10), 256 + Math.cos(a) * 146, 256 + Math.sin(a) * 146); } }
    for (let k = 0; k <= 60; k++) { const a = Math.PI * (.75 + k / 60 * 1.5); x.lineWidth = 2; x.beginPath(); x.moveTo(256 + Math.cos(a) * 214, 256 + Math.sin(a) * 214); x.lineTo(256 + Math.cos(a) * 204, 256 + Math.sin(a) * 204); x.stroke(); }
    x.fillStyle = '#ff5a3a'; x.font = 'bold 30px "Courier New", monospace'; x.fillText('MPH', 256, 352); return c; })();
  const st = tex(SPEEDO), dial = new THREE.Mesh(new THREE.CircleGeometry(.075, 32), new THREE.MeshStandardMaterial({ map: st, emissive: '#ffffff', emissiveMap: st, emissiveIntensity: 0, roughness: .3 }));
  const dg = new THREE.Group(); dg.position.set(.67, .9, -.33); dg.rotation.y = -Math.PI / 2; dg.rotation.order = 'YXZ'; dg.rotation.x = -.35; body.add(dg); dg.add(dial);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.078, .008, 6, 32), chrome); dg.add(ring);
  const needle = new THREE.Mesh(new THREE.PlaneGeometry(.064, .005), new THREE.MeshStandardMaterial({ color: '#ff4a2a', emissive: '#ff3a1a', emissiveIntensity: 0 })); needle.geometry.translate(.028, 0, 0); needle.position.z = .004; dg.add(needle);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(.01, 10), chrome); cap.position.z = .006; dg.add(cap);
  const glassD = new THREE.Mesh(new THREE.CircleGeometry(.078, 32), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .08, roughness: .02, depthWrite: false })); glassD.position.z = .009; dg.add(glassD);
  const dashL = new THREE.PointLight('#bfe8d0', 0, .9, 2); dashL.position.set(.6, .95, -.33); body.add(dashL);
  // a police car: a red dome light on the roof, POLICE on the doors
  let DOME = null; if (o.police) { DOME = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c01010', emissive: '#ff2010', emissiveIntensity: 1.5, transparent: true, opacity: .9 })); DOME.position.set(-.3, 1.24, 0); body.add(DOME);
    const dc = cv(512, 128), x = dc.getContext('2d'); x.fillStyle = '#f4f0e4'; x.font = 'bold 84px "Courier New", monospace'; x.textAlign = 'center'; x.fillText('POLICE', 256, 96); const dt = tex(dc);
    for (const z of [-1, 1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(.7, .17), new THREE.MeshStandardMaterial({ map: dt, transparent: true, roughness: .4 })); d.position.set(.0, .62, z * .755); if (z < 0) d.rotation.y = Math.PI; body.add(d); } }
  // the real lights: one shadow-casting spot from the headlamps' centre (its pool and the long shadows), a wide unshadowed
  // fill for the spill, the beams themselves faintly visible in the night haze; the tail lamps' red on the road behind
  const spot = new THREE.SpotLight('#fff0d8', 0, 90, .38, .5, 1.25); spot.position.set(2.75, .72, 0); spot.target.position.set(40, -.6, 0); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = .3; spot.shadow.camera.far = 90; spot.shadow.bias = -.0004; spot.shadow.normalBias = .02; g.add(spot, spot.target);
  const spill = new THREE.SpotLight('#ffecd0', 0, 30, .9, .9, 1.6); spill.position.set(2.7, .8, 0); spill.target.position.set(12, 0, 0); g.add(spill, spill.target);
  const beamT = (() => { const c = cv(64, 256), x = c.getContext('2d'), gg = x.createLinearGradient(0, 0, 0, 256); gg.addColorStop(0, 'rgba(255,244,220,0)'); gg.addColorStop(.15, 'rgba(255,244,220,.9)'); gg.addColorStop(1, 'rgba(255,244,220,0)'); x.fillStyle = gg; x.fillRect(0, 0, 64, 256);
    const hh = x.createLinearGradient(0, 0, 64, 0); hh.addColorStop(0, 'rgba(0,0,0,1)'); hh.addColorStop(.5, 'rgba(0,0,0,0)'); hh.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = hh; x.fillRect(0, 0, 64, 256); return new THREE.CanvasTexture(c); })();
  const BEAMS = [-.5, .5].map(z => { const b = new THREE.Mesh(new THREE.ConeGeometry(2.6, 22, 24, 1, true), new THREE.MeshBasicMaterial({ map: beamT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    b.geometry.translate(0, -11, 0); b.rotation.z = Math.PI / 2 + .05; b.position.set(2.7, .72, z * 1.3); g.add(b); return b; });
  const HG = [-.5, -.3, .3, .5].map(z => { const s = sprite('#fff2d8', .9, 0, g); s.position.set(2.78, .7, z * 1.3); return s; });
  const TG = [-.62, .62].map(z => { const s = sprite('#ff2010', .5, 0, g); s.position.set(-2.72, .84, z * 1.3); return s; });
  const tailL = new THREE.PointLight('#ff2010', 0, 7, 2); tailL.position.set(-3, .8, 0); g.add(tailL);
  const R0 = { g, body, WHEELS, LAMPS, TAILS, spot, spill, BEAMS, HG, TG, tailL, needle, dial, dashL, DOME, wheel: wh, dist: 0,
    // seats in the car's own frame (x forward, z right): driver front left, passenger front right, two in the back
    seats: { fl: v(.1, -.08, -.42), fr: v(.1, -.08, .42), rl: v(-1.0, -.12, -.42), rr: v(-1.0, -.12, .42) },
    speedoCam: v(.55, 1.2, -.43), speedo: dg };
  R0.lights = (on = 1, beam = 1, brake = 0) => { LAMPS.forEach(l => l.material.emissiveIntensity = 3 * on); spot.intensity = 260 * on; spill.intensity = 40 * on; BEAMS.forEach(b => b.material.opacity = .03 * on * beam);
    HG.forEach(s => s.material.opacity = .9 * on); TAILS.forEach(t => t.material.emissiveIntensity = (1.4 + brake * 2) * Math.max(on, brake)); TG.forEach(s => s.material.opacity = (.5 + brake * .5) * Math.max(on, brake)); tailL.intensity = (1.5 + brake * 3) * Math.max(on, brake);
    dial.material.emissiveIntensity = .14 * on; needle.material.emissiveIntensity = .5 * on; dashL.intensity = 0; spot.visible = spill.visible = on > 0; };
  // drive: place it at (x, z) heading a (radians, 0 = +x), wheels turned by the distance, a little body roll with the road
  R0.set = (p, a = 0, dist = 0, sp = 1) => { g.position.copy(p); g.rotation.y = -a; for (const w of WHEELS) w.rotation.z = -dist / .44; body.position.y = Math.sin(dist * 1.7) * .006 * sp; body.rotation.x = Math.sin(dist * .9) * .004 * sp; body.rotation.z = Math.sin(dist * .6 + 1) * .003 * sp; };
  R0.speed = mph => { needle.rotation.z = -(Math.PI * .75 + mph / 120 * Math.PI * 1.5); };
  R0.lights(0); R0.speed(0);
  return R0; }
const CAR = makeCar({ paint: '#6a1a1e', top: '#e6dfcc' }); ROOT.add(CAR.g); CAR.g.visible = false;
const COP = makeCar({ paint: '#14161a', top: '#e8e4da', police: 1, plate: 'MC-12', seat: '#2a2a2a', dash: '#1a1a1c' }); ROOT.add(COP.g); COP.g.visible = false;

// ================================================================ the creature ================================================================
// A man-shaped grey figure about seven feet tall: broad shoulders, no neck, two red eyes set high; its wings hinge at the
// shoulders, fold down its back or open wide (about ten feet across) and beat. A paper cut-out like everything else, turned to
// the camera by the hand script. Eyes: emissive discs, additive glow, a little red light that catches the wings and the road.
function mothBodyC(x) { const W = 420, H = 1300; x.clearRect(0, 0, W, H); const R = mulberry(7);
  const P0 = [[210, 70], [262, 84], [300, 130], [356, 178], [392, 240], [384, 330], [356, 420], [330, 560], [318, 690], [292, 760], [300, 880], [296, 1010], [312, 1150], [340, 1240], [350, 1282], [262, 1286], [254, 1240], [250, 1100], [236, 960], [222, 820], [212, 790],
    [198, 820], [184, 960], [170, 1100], [166, 1240], [158, 1286], [70, 1282], [80, 1240], [108, 1150], [124, 1010], [120, 880], [128, 760], [102, 690], [90, 560], [64, 420], [36, 330], [28, 240], [64, 178], [120, 130], [158, 84]];
  const path = () => { x.beginPath(); x.moveTo(P0[0][0], P0[0][1]); for (let i = 1; i < P0.length; i++) { const a = P0[i - 1], b = P0[i]; x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } x.closePath(); };
  path(); const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#2e2c2a'); g.addColorStop(.35, '#5a5650'); g.addColorStop(.6, '#4e4a46'); g.addColorStop(1, '#262422'); x.fillStyle = g; x.fill();
  x.save(); path(); x.clip();
  // shaggy fur: short strokes running down, paler on the chest, darker in the legs
  for (let i = 0; i < 5200; i++) { const px = R() * W, py = 60 + R() * 1220, l = 10 + R() * 26, a = Math.PI / 2 + (R() - .5) * .7; const lt = R() < .45; x.strokeStyle = lt ? `rgba(${150 + R() * 40 | 0},${140 + R() * 30 | 0},${125 + R() * 20 | 0},${.12 + R() * .2})` : `rgba(10,9,8,${.2 + R() * .3})`; x.lineWidth = 1 + R() * 1.6;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  const ch = x.createRadialGradient(210, 420, 10, 210, 420, 190); ch.addColorStop(0, 'rgba(160,150,135,.35)'); ch.addColorStop(1, 'rgba(160,150,135,0)'); x.fillStyle = ch; x.fillRect(0, 200, W, 500);
  const hd = x.createRadialGradient(210, 160, 10, 210, 170, 120); hd.addColorStop(0, 'rgba(0,0,0,.0)'); hd.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = hd; x.fillRect(80, 60, 260, 220);
  // the brow over the eyes, the muscle lines
  x.strokeStyle = 'rgba(8,7,6,.7)'; x.lineWidth = 6; x.beginPath(); x.moveTo(140, 150); x.quadraticCurveTo(210, 128, 280, 150); x.stroke();
  x.lineWidth = 3.5; x.strokeStyle = 'rgba(8,7,6,.5)'; for (const [a, b, c, d, e, f] of [[120, 330, 160, 420, 150, 520], [300, 330, 260, 420, 270, 520], [210, 300, 214, 420, 210, 560], [140, 900, 150, 1000, 140, 1100], [280, 900, 270, 1000, 280, 1100]]) { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(c, d, e, f); x.stroke(); }
  for (const ex of [168, 252]) { x.fillStyle = '#120808'; x.beginPath(); x.ellipse(ex, 180, 30, 22, 0, 0, TAU); x.fill(); }   // the sockets the eyes sit in
  x.restore(); path(); x.lineWidth = 5; x.strokeStyle = '#141210'; x.lineJoin = 'round'; x.stroke();
  return { W, H, ax: 210, ay: 1284 }; }
function mothWingC(x) { const W = 1100, H = 820; x.clearRect(0, 0, W, H); const R = mulberry(17);
  // the right wing, root at the left: a strong leading edge rising out to a hooked tip, the trailing edge in long ragged scallops
  const top = [[20, 300], [180, 190], [400, 110], [640, 60], [860, 40], [1040, 52], [1080, 90]];
  const tips = [[1030, 180], [900, 300], [960, 360], [800, 440], [850, 520], [660, 560], [690, 660], [500, 640], [490, 760], [330, 650], [260, 720], [150, 560], [40, 470]];
  const shape = () => { x.beginPath(); x.moveTo(top[0][0], top[0][1]); for (const p of top.slice(1)) x.lineTo(p[0], p[1]); for (let i = 0; i < tips.length; i++) { const p = tips[i], q = i ? tips[i - 1] : top[top.length - 1]; const mx = (p[0] + q[0]) / 2 - 30, my = (p[1] + q[1]) / 2 - 40; x.quadraticCurveTo(mx, my, p[0], p[1]); } x.closePath(); };
  shape(); const g = x.createLinearGradient(0, 0, W, H * .6); g.addColorStop(0, '#3a3632'); g.addColorStop(.5, '#4e4842'); g.addColorStop(1, '#2a2622'); x.fillStyle = g; x.fill();
  x.save(); shape(); x.clip();
  // feathery bands and veins fanning out from the root; a pale fringe along the scalloped edge; a dark eye-spot like a moth's
  for (let i = 0; i < 9; i++) { const a = -.55 + i * .12; x.strokeStyle = 'rgba(14,12,10,.55)'; x.lineWidth = 6 - i * .4; x.beginPath(); x.moveTo(30, 300); x.quadraticCurveTo(30 + Math.cos(a) * 500, 300 + Math.sin(a) * 500 - 60, 30 + Math.cos(a) * 1100, 300 + Math.sin(a) * 1100); x.stroke(); }
  for (let i = 0; i < 4000; i++) { const px = R() * W, py = R() * H, a = Math.atan2(py - 300, px - 30), l = 10 + R() * 30; x.strokeStyle = R() < .5 ? `rgba(150,140,124,${.08 + R() * .14})` : `rgba(8,7,6,${.15 + R() * .2})`; x.lineWidth = 1 + R() * 1.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  for (const [cx, cy, r] of [[520, 300, 70], [760, 220, 46]]) { const eg = x.createRadialGradient(cx, cy, 0, cx, cy, r); eg.addColorStop(0, 'rgba(20,16,12,.0)'); eg.addColorStop(.6, 'rgba(20,16,12,.55)'); eg.addColorStop(.75, 'rgba(160,150,130,.35)'); eg.addColorStop(1, 'rgba(20,16,12,0)'); x.fillStyle = eg; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
  x.lineWidth = 26; x.strokeStyle = 'rgba(176,166,148,.35)'; x.beginPath(); x.moveTo(top[top.length - 1][0], top[top.length - 1][1]); for (let i = 0; i < tips.length; i++) { const p = tips[i], q = i ? tips[i - 1] : top[top.length - 1]; x.quadraticCurveTo((p[0] + q[0]) / 2 - 30, (p[1] + q[1]) / 2 - 40, p[0], p[1]); } x.stroke();
  const lg = x.createLinearGradient(0, 0, 0, 220); lg.addColorStop(0, 'rgba(20,18,16,.9)'); lg.addColorStop(1, 'rgba(20,18,16,0)'); x.fillStyle = lg; x.beginPath(); x.moveTo(20, 300); for (const p of top) x.lineTo(p[0], p[1] + 2); for (const p of top.slice().reverse()) x.lineTo(p[0], p[1] + 70); x.fill();
  x.restore(); shape(); x.lineWidth = 6; x.strokeStyle = '#141210'; x.lineJoin = 'round'; x.stroke();
  return { W, H, ax: 20, ay: 300 }; }
const MOTH = { g: new THREE.Group() }; MOTH.g.visible = false; ROOT.add(MOTH.g);
{ const bc = P.cvHi(420, 1300, 2), bi = mothBodyC((() => { const x = bc.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); return x; })());
  const body = cardMesh(bc, bi, 600); MOTH.body = body.mesh; MOTH.g.add(body.mesh);
  const wc = P.cvHi(1100, 820, 2), wi = mothWingC((() => { const x = wc.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); return x; })());
  MOTH.wings = [1, -1].map(s => { const hinge = new THREE.Group(); hinge.position.set(s * .17, 1.78, -.03); MOTH.g.add(hinge); const w = cardMesh(wc, wi, 640); if (s < 0) w.mesh.scale.x = -1; hinge.add(w.mesh); return hinge; });
  // the eyes: small hot discs in the sockets, a bloom round each, a red light
  MOTH.eyeM = new THREE.MeshStandardMaterial({ color: '#ff2a10', emissive: '#ff2a10', emissiveIntensity: 0, roughness: .2 });
  MOTH.eyes = [-.07, .07].map(x => { const e = new THREE.Mesh(new THREE.CircleGeometry(.036, 16), MOTH.eyeM); e.scale.set(1.25, .85, 1); e.position.set(x, 1.86, .012); MOTH.g.add(e); return e; });
  MOTH.glows = [-.07, .07].map(x => { const s = sprite('#ff2a14', .55, 0, MOTH.g); s.position.set(x, 1.86, .05); return s; });
  MOTH.halo = sprite('#ff3a1a', 1.8, 0, MOTH.g); MOTH.halo.position.set(0, 1.86, .06);
  MOTH.light = new THREE.PointLight('#ff2a14', 0, 5, 2); MOTH.light.position.set(0, 1.86, .4); MOTH.g.add(MOTH.light); }
// moth(o): p (feet), face (a world point it turns toward, usually the camera), k (scale), spread 0 folded .. 1 open, flap (phase,
// radians; amplitude by beat 0..1), eyes 0..1 (the glow; >1 when the headlights catch them), lean (forward tilt in flight)
function moth(o) { const g = MOTH.g; g.visible = o.on !== false; if (!g.visible) { MOTH.light.intensity = 0; return; }
  g.position.copy(o.p); g.scale.setScalar(o.k || 1); const f = o.face; g.rotation.set(0, f ? Math.atan2(f.x - o.p.x, f.z - o.p.z) : 0, 0); g.rotateZ(o.roll || 0); g.rotateX(o.lean || 0);
  const sp = o.spread ?? 1, fl = Math.sin(o.flap || 0) * (o.beat ?? 0);
  MOTH.wings.forEach((h, i) => { const s = i ? -1 : 1; h.rotation.order = 'XYZ';
    h.rotation.set(-(1 - sp) * 1.2, s * (1 - sp) * 1.6, s * (.12 * sp + fl * .55)); h.position.y = 1.78 - (1 - sp) * .05; h.position.z = -.03 - (1 - sp) * .06; });
  const e = o.eyes ?? 1; MOTH.eyeM.emissiveIntensity = 4 * e; MOTH.glows.forEach(s => { s.material.opacity = Math.min(1, .8 * e); s.scale.setScalar(.34 + .26 * e); }); MOTH.halo.material.opacity = Math.min(.6, .25 * e); MOTH.light.intensity = 1.2 * e; }
// a sandhill crane: tall grey bird, long neck and legs, a red crown; stands on the road in the headlights
const CRANE = (() => { const c = P.cvHi(500, 760, 2), x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); x.lineJoin = 'round';
  x.fillStyle = '#8a8884'; x.strokeStyle = '#141210'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(90, 430); x.quadraticCurveTo(130, 330, 260, 340); x.quadraticCurveTo(360, 350, 420, 420); x.quadraticCurveTo(440, 470, 380, 470); x.lineTo(470, 520); x.quadraticCurveTo(350, 520, 300, 500); x.quadraticCurveTo(160, 500, 90, 430); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#9a9894'; x.beginPath(); x.moveTo(120, 400); x.quadraticCurveTo(100, 260, 120, 150); x.quadraticCurveTo(130, 100, 160, 90); x.lineTo(176, 112); x.quadraticCurveTo(150, 140, 152, 220); x.quadraticCurveTo(156, 330, 170, 360); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.ellipse(150, 96, 32, 24, -.2, 0, TAU); x.fillStyle = '#9a9894'; x.fill(); x.stroke(); x.fillStyle = '#e8e4da'; x.beginPath(); x.ellipse(144, 108, 18, 10, -.2, 0, TAU); x.fill();
  x.fillStyle = '#c42a1a'; x.beginPath(); x.ellipse(146, 80, 20, 12, -.2, 0, TAU); x.fill(); x.fillStyle = '#2a1a10'; x.beginPath(); x.moveTo(122, 96); x.lineTo(40, 112); x.lineTo(122, 106); x.fill(); x.fillStyle = '#e8b030'; x.beginPath(); x.arc(156, 92, 5, 0, TAU); x.fill();
  x.strokeStyle = '#2a2420'; x.lineWidth = 8; for (const lx of [250, 290]) { x.beginPath(); x.moveTo(lx, 490); x.lineTo(lx - 10, 610); x.lineTo(lx + 4, 740); x.stroke(); x.beginPath(); x.moveTo(lx + 4, 740); x.lineTo(lx - 30, 752); x.moveTo(lx + 4, 740); x.lineTo(lx + 36, 750); x.stroke(); }
  for (let i = 0; i < 300; i++) { const R = mulberry(i); x.strokeStyle = `rgba(${R() < .5 ? '40,36,30' : '200,196,186'},.25)`; x.lineWidth = 1.5; const px = 140 + R() * 300, py = 350 + R() * 150; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 18, py + 6); x.stroke(); }
  const m = cardMesh(c, { W: 500, H: 760, ax: 270, ay: 752 }, 600).mesh; m.visible = false; ROOT.add(m); return m; })();
// the moon: a pale disc with its seas, a soft halo; placed far off along a direction by the hand script
const MOON = new THREE.Group(); MOON.visible = false; ROOT.add(MOON);
{ const c = cv(256, 256), x = c.getContext('2d'), R = mulberry(3); x.fillStyle = '#f4f0e0'; x.beginPath(); x.arc(128, 128, 120, 0, TAU); x.fill(); for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(150,150,150,${.15 + R() * .2})`; x.beginPath(); x.arc(70 + R() * 120, 70 + R() * 120, 10 + R() * 30, 0, TAU); x.fill(); }
  const d = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, fog: false, toneMapped: false, color: '#fff8e8' })); MOON.add(d); const h = sprite('#c8d4ff', 7, .5, MOON); h.material.fog = false; MOON.disc = d; }
function moon(on, p, s = 30, face) { MOON.visible = on; if (!on) return; MOON.position.copy(p); MOON.scale.setScalar(s); if (face) MOON.lookAt(face); }

// ================================================================ the town ================================================================
// Main Street at night: brick storefronts both sides with their windows lit, awnings, signs; cobra-head streetlamps; the police
// station (two storeys of brick, POLICE lit over the doors, two globe lamps); a few cars parked at the kerb. Street along x.
const TOWN = {};
function frontC(seed, o) { const w = 640, h = 640, c = brickC(seed, w, h, o.brick), x = c.getContext('2d'), R = mulberry(seed);
  // upper floor: sash windows, some lit warm behind blinds
  const nWin = o.wide ? 4 : 3; for (let k = 0; k < nWin; k++) { const wx = 60 + k * (520 / nWin), ww = 520 / nWin - 60, wy = 70, wh = 150; x.fillStyle = '#d8d0c0'; x.fillRect(wx - 8, wy - 10, ww + 16, wh + 22);
    const lit = R() < o.lit; const g = x.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, lit ? '#ffd890' : '#141820'); g.addColorStop(1, lit ? '#e8a050' : '#0a0c12'); x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
    if (lit && R() < .6) { x.fillStyle = 'rgba(230,200,140,.85)'; x.fillRect(wx, wy, ww, wh * (.3 + R() * .4)); }
    x.fillStyle = '#d8d0c0'; x.fillRect(wx, wy + wh / 2 - 3, ww, 6); x.fillRect(wx + ww / 2 - 3, wy, 6, wh); }
  x.fillStyle = shadeC(o.trim, 1); x.fillRect(0, 250, w, 26);
  // the shopfront: a sign board, big plate windows, a recessed door
  x.fillStyle = o.trim; x.fillRect(0, 290, w, 70); x.fillStyle = '#f0e8d4'; x.font = `bold ${o.sign.length > 9 ? 44 : 54}px "Courier New", monospace`; x.textAlign = 'center'; x.fillText(o.sign, w / 2, 342);
  const lit = o.shop; const g2 = x.createLinearGradient(0, 380, 0, 600); g2.addColorStop(0, lit ? '#ffe2a8' : '#1a1e26'); g2.addColorStop(1, lit ? '#d08a44' : '#0c0e14'); x.fillStyle = g2; x.fillRect(30, 380, 240, 220); x.fillRect(370, 380, 240, 220);
  if (lit) { x.fillStyle = 'rgba(60,40,20,.55)'; for (let k = 0; k < 6; k++) x.fillRect(50 + k * 36, 520 - R() * 60, 22, 80 + R() * 40); for (let k = 0; k < 6; k++) x.fillRect(390 + k * 36, 520 - R() * 60, 22, 80 + R() * 40); }
  x.fillStyle = '#2a2a2e'; for (const xx of [30, 370]) { x.fillRect(xx, 376, 240, 6); x.fillRect(xx, 596, 240, 8); x.fillRect(xx + 118, 380, 5, 220); }
  x.fillStyle = '#1a140e'; x.fillRect(290, 400, 60, 200); x.fillStyle = lit ? 'rgba(255,210,140,.5)' : 'rgba(40,50,60,.5)'; x.fillRect(298, 410, 44, 90);
  return c; }
const shadeC = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
function building(x0, side, w, h, o) { const g = new THREE.Group(); g.position.set(x0, 0, side * (9 + 5)); ZT.add(g); if (side > 0) g.rotation.y = Math.PI;
  const fm = new THREE.MeshStandardMaterial({ map: tex(frontC(o.seed, o)), roughness: .9, emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0 });
  // the lit windows glow: an emissive copy of the facade masked to its bright parts (luma)
  fm.emissiveMap = fm.map; fm.emissive.set('#ffc890'); fm.emissiveIntensity = .0;
  fm.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#ifdef USE_EMISSIVEMAP\n vec4 emC = texture2D( emissiveMap, vEmissiveMapUv ); float lw = smoothstep(.62, .85, dot(emC.rgb, vec3(.3,.5,.2))) * step(.5, emC.r - emC.b + .5) * step(.08, emC.r - emC.b); totalEmissiveRadiance *= emC.rgb * lw * 6.;\n#endif'); };
  const side2 = brickM([2, 2], o.seed + 3, o.brick);
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 10), [side2, side2, mat('#2a2622'), side2, fm, side2]); b.position.set(0, h / 2, 0); b.castShadow = b.receiveShadow = true; g.add(b);
  box(w + .3, .5, 10.3, mat(shadeC(o.trim, .8)), 0, h + .25, 0, g);
  if (o.awning) { const aw = new THREE.Mesh(new THREE.BoxGeometry(w * .9, .08, 1.6), new THREE.MeshStandardMaterial({ color: o.awning, roughness: .8 })); aw.position.set(0, 3.1, 5.7); aw.rotation.x = .28; aw.castShadow = true; g.add(aw); }
  return g; }
{ const R = mulberry(11), signs = ['HARDWARE', 'DRUGS', 'CAFE', 'BARBER', 'HOTEL', 'FIVE & DIME', 'BAKERY', 'SHOES', 'JEWELER', 'TAVERN', 'RADIO-TV', 'FURNITURE', 'BANK', 'DINER'];
  const bricks = ['#7a3a2a', '#8a4a32', '#6a3226', '#9a5a3a', '#7a4a3a', '#5a2a22'], trims = ['#2a3a2a', '#3a2a22', '#2a2a3a', '#4a3a22', '#1e2a32'], awn = ['#2a5a3a', '#8a2a24', null, '#3a4a6a', null];
  let k = 0; for (const side of [-1, 1]) { let x = -110; while (x < 110) { const w = 9 + R() * 6; if (side < 0 && Math.abs(x + w / 2) < 12) { x = 12; continue; }
    building(x + w / 2, side, w, 7.5 + R() * 5, { seed: 200 + k, brick: bricks[k % 6], trim: trims[k % 5], sign: signs[k % signs.length], lit: .45, shop: R() < .5, awning: awn[k % 5], wide: w > 12 }); x += w + .2; k++; } } }
// the police station, set back a little behind a few steps, facing the street
function stationC() { const w = 1024, h = 640, c = brickC(91, w, h, '#7a3a2a'), x = c.getContext('2d');
  x.fillStyle = '#d8d0c0'; x.fillRect(0, 300, w, 20); x.fillRect(0, h - 40, w, 40);
  for (let k = 0; k < 6; k++) { const wx = 50 + k * 160, lit = k !== 1 && k !== 4; for (const wy of [70, 380]) { if (wy === 380 && (k === 2 || k === 3)) continue; x.fillStyle = '#d8d0c0'; x.fillRect(wx - 8, wy - 10, 116, 190);
    const g = x.createLinearGradient(0, wy, 0, wy + 170); g.addColorStop(0, lit ? '#fff0c8' : '#141820'); g.addColorStop(1, lit ? '#e8c080' : '#0a0c12'); x.fillStyle = g; x.fillRect(wx, wy, 100, 170); x.fillStyle = '#d8d0c0'; x.fillRect(wx, wy + 82, 100, 6); x.fillRect(wx + 47, wy, 6, 170);
    if (lit) { x.fillStyle = 'rgba(80,70,50,.5)'; x.fillRect(wx, wy, 100, 30); } } }
  // the doors in the middle, lit glass, a stone surround
  x.fillStyle = '#c8c0b0'; x.fillRect(370, 330, 284, 280); x.fillStyle = '#2a1e14'; x.fillRect(400, 380, 224, 230); x.fillStyle = '#ffe8b0'; x.fillRect(416, 396, 90, 150); x.fillRect(518, 396, 90, 150);
  return c; }
{ const g = new THREE.Group(); g.position.set(0, 0, -17); ZT.add(g); TOWN.station = g;
  const fm = new THREE.MeshStandardMaterial({ map: tex(stationC()), roughness: .9, emissive: '#ffd8a0', emissiveIntensity: 0 }); fm.emissiveMap = fm.map;
  fm.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#ifdef USE_EMISSIVEMAP\n vec4 emC = texture2D( emissiveMap, vEmissiveMapUv ); float lw = smoothstep(.7, .88, dot(emC.rgb, vec3(.3,.5,.2))); totalEmissiveRadiance *= emC.rgb * lw * 6.;\n#endif'); };
  TOWN.stationM = fm; const sm = brickM([3, 2], 92);
  const b = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 12), [sm, sm, mat('#2a2622'), sm, fm, sm]); b.position.set(0, 5, 0); b.castShadow = b.receiveShadow = true; g.add(b);
  box(20.4, .6, 12.4, mat('#c8c0b0'), 0, 10.3, 0, g);
  for (let k = 0; k < 4; k++) box(7 - k * .2, .18, 1.2 - k * .3, concM([2, 1], 93), 0, .09 + k * .18, 6 + 1.2 - k * .3, g);
  // POLICE in lit letters on a dark board over the doors
  const pc = cv(1024, 192), px = pc.getContext('2d'); px.fillStyle = '#141414'; px.fillRect(0, 0, 1024, 192); px.fillStyle = '#ffffff'; px.font = 'bold 150px "Courier New", monospace'; px.textAlign = 'center'; px.fillText('POLICE', 512, 150);
  const pt = tex(pc); TOWN.signM = new THREE.MeshStandardMaterial({ map: pt, emissive: '#e8f0ff', emissiveMap: pt, emissiveIntensity: 0, roughness: .5 }); const sg = new THREE.Mesh(new THREE.PlaneGeometry(5, .95), TOWN.signM); sg.position.set(0, 5.1, 6.03); g.add(sg);
  TOWN.globes = [-3.4, 3.4].map(x => { const gl = new THREE.Mesh(new THREE.SphereGeometry(.28, 16, 10), glowM('#fff0d0', 2)); gl.position.set(x, 3.2, 6.4); g.add(gl); box(.08, .6, .08, mat('#1a1a1a', { metalness: .6 }), x, 2.75, 6.25, g); const s = sprite('#ffe0b0', 2.2, .8, g); s.position.set(x, 3.2, 6.5); return gl; });
  TOWN.doorL = new THREE.PointLight('#ffd8a0', 0, 16, 1.6); TOWN.doorL.position.set(0, 3.6, 8.4); g.add(TOWN.doorL);
  // a flagpole
  const fp = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, 11, 8), mat('#d8d8d8', { metalness: .7, roughness: .3 })); fp.position.set(8.5, 5.5, 7); g.add(fp); }
// the street, the kerbs and sidewalks; the cobra-head streetlamps
{ const g = new THREE.PlaneGeometry(320, 12, 1, 1); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * 320 / 12); uv.setY(i, uv.getY(i)); }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: asphaltT, roughness: .42, metalness: .05, color: '#8a8a8c' })); m.receiveShadow = true; ZT.add(m);
  const swM = concM([60, 2], 95); for (const s of [-1, 1]) { const sw = box(320, .16, 3.2, swM, 0, .08, s * 7.6, ZT); sw.castShadow = false; box(320, .18, .22, mat('#a8a49c'), 0, .09, s * 6.05, ZT); box(320, .02, 30, mat('#2a2826'), 0, -.01, s * 24, ZT); }
  TOWN.lamps = []; const pm = mat('#5a5e60', { metalness: .6, roughness: .45 });
  for (const s of [-1, 1]) for (let x = -100; x <= 100; x += 25) { const xx = x + (s > 0 ? 12 : 0), z = s * 6.6; const p = new THREE.Mesh(new THREE.CylinderGeometry(.08, .12, 7.5, 8), pm); p.position.set(xx, 3.75, z); ZT.add(p);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.8, 6), pm); arm.rotation.x = Math.PI / 2; arm.position.set(xx, 7.4, z - s * .9); ZT.add(arm);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 6, 0, TAU, 0, Math.PI / 2), pm); hd.scale.set(1, .4, 1.5); hd.position.set(xx, 7.45, z - s * 1.8); ZT.add(hd);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.24, 14), glowM('#ffe8c0', 3)); lens.rotation.x = Math.PI / 2; lens.scale.set(1, 1.4, 1); lens.position.set(xx, 7.38, z - s * 1.8); ZT.add(lens);
    const sp = sprite('#ffe0b0', 3, .75, ZT); sp.position.set(xx, 7.2, z - s * 1.8); TOWN.lamps.push(v(xx, 7.3, z - s * 1.8)); } }
// real light from the four lamps nearest the station; the rest glow only
TOWN.lights = [[-25, -5], [0, -5], [12, 5], [37, 5], [-13, 5]].map(([x, z]) => { const l = new THREE.PointLight('#ffd8a8', 0, 26, 1.5); l.position.set(x, 7.1, z); ZT.add(l); return l; });
TOWN.parked = [[-32, 4.6, 0, '#2a4a6a', '#e8e4da'], [22, -4.6, Math.PI, '#5a5a4a', '#d8d4c4'], [46, 4.6, 0, '#e8e0cc', '#2a6a5a']].map(([x, z, a, c1, c2], i) => { const c = makeCar({ paint: c1, top: c2, plate: 'PP-' + (31 + i * 7) }); ZT.add(c.g); c.set(v(x, 0, z), a); c.lights(0); c.spot.visible = c.spill.visible = c.tailL.visible = c.dashL.visible = false; return c; });
// a cluster of lit houses on the hill behind (the town going on), seen above the rooftops
{ const R = mulberry(77); for (let i = 0; i < 60; i++) { const s = sprite(R() < .7 ? '#ffd090' : '#cfe0ff', .6 + R() * .6, .6, ZT); s.position.set(-150 + R() * 300, 14 + R() * 18, (R() < .5 ? -1 : 1) * (60 + R() * 80)); } }

// ================================================================ the Ohio River and the Silver Bridge ================================================================
// The river runs along x; the bridge crosses it along z: Point Pleasant (West Virginia) at +z, the Ohio shore at -z. An
// eyebar-chain suspension bridge in aluminium paint: two rocker towers (each two legs, cross-braced), chains of long paired
// eyebars hung from them in catenaries, the chain dipping to the deck at mid-span where it becomes the top of the stiffening
// truss, hangers and diagonals between chain and deck; rush-hour cars on the deck with their lights on at dusk.
const BR = { segs: [], links: [], towers: [], cars: [], splash: [] };
const DECK_Y = 31, TOW_Z = 107, ANC_Z = 223, TOP_Y = 66, HALF = 5.2, SEG = 6.2;
const aluM = new THREE.MeshStandardMaterial({ color: '#b4b8bc', metalness: .72, roughness: .38 }), aluD = new THREE.MeshStandardMaterial({ color: '#8a8e92', metalness: .7, roughness: .45 });
// the water: a mirror with ripples (it shows the bridge, the sky and the lights)
let WATER = null;
{ const nc = cv(512, 512), nx = nc.getContext('2d'), img = nx.createImageData(512, 512), d = img.data, H = new Float32Array(512 * 512), R = mulberry(5);
  const waves = [...Array(40)].map(() => [R() * TAU, 4 + R() * 30, R() * TAU, .3 + R()]);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { let h = 0; for (const [a, f, ph, amp] of waves) h += Math.sin((Math.cos(a) * x + Math.sin(a) * y) / 512 * TAU * Math.round(f) + ph) * amp / f; H[y * 512 + x] = h; }
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const i = y * 512 + x, dx = H[y * 512 + (x + 1) % 512] - H[y * 512 + (x + 511) % 512], dy = H[((y + 1) % 512) * 512 + x] - H[((y + 511) % 512) * 512 + x];
    const n = v(-dx * 14, -dy * 14, 1).normalize(); d[i * 4] = (n.x * .5 + .5) * 255; d[i * 4 + 1] = (n.y * .5 + .5) * 255; d[i * 4 + 2] = (n.z * .5 + .5) * 255; d[i * 4 + 3] = 255; }
  nx.putImageData(img, 0, 0); const nt = new THREE.CanvasTexture(nc); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; BR.normalT = nt; }
BR.waterReady = import('three/addons/objects/Water.js').then(({ Water }) => {
  WATER = new Water(new THREE.PlaneGeometry(4000, 900), { textureWidth: 1024, textureHeight: 1024, waterNormals: BR.normalT, sunDirection: v(-.3, .25, -1).normalize(), sunColor: '#ffb070', waterColor: '#1e2c34', distortionScale: .9, fog: true, alpha: 1 });
  WATER.rotation.x = -Math.PI / 2; WATER.position.y = 0; ZB.add(WATER); WATER.material.uniforms.size.value = 2.5; BR.water = WATER; });
// the banks: low hills under bare woods (dark), the towns' lights along the shore
function bankH(x, z) { const a = Math.abs(z); return smooth(150, 190, a) * 6 + smooth(260, 600, a) * (24 + (vnoise(x * .006, z * .006) - .5) * 60) + (vnoise(x * .03, z * .03) - .5) * 3 * smooth(150, 200, a) - 3 * (1 - smooth(140, 160, a)); }
{ const gm = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 66, '#2e2a22', ['#3a3428', '#26221c', '#4a4030', '#1e1c18'], .6, 1600, 12), [40, 20]), roughness: 1 });
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(4000, 700, 300, 70); g.rotateX(-Math.PI / 2); g.translate(0, 0, s * (140 + 350)); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, bankH(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const m = new THREE.Mesh(g, gm); m.receiveShadow = true; ZB.add(m); }
  // the woods on the hills: dark bumps
  const tm = new THREE.MeshStandardMaterial({ color: '#2a2620', roughness: 1, flatShading: true }), tg = new THREE.IcosahedronGeometry(1, 1), R = mulberry(8), pts = [];
  for (let i = 0; i < 2600; i++) { const x = -1800 + R() * 3600, z = (R() < .5 ? -1 : 1) * (190 + R() * 500); pts.push([x, z, 4 + R() * 5]); }
  const im = new THREE.InstancedMesh(tg, tm, pts.length), M = new THREE.Matrix4(); pts.forEach(([x, z, s], i) => { M.compose(v(x, bankH(x, z) + s * .5, z), new THREE.Quaternion(), v(s, s * 1.3, s)); im.setMatrixAt(i, M); }); ZB.add(im);
  // town lights on both shores (Point Pleasant +z, Kanauga and Gallipolis -z), houses as small boxes with a lit window
  const hm = mat('#3a342c'), wm = glowM('#ffc880', 2.2);
  for (let i = 0; i < 240; i++) { const s = R() < .6 ? 1 : -1, x = (s > 0 ? -500 : -300) + R() * 900, z = s * (175 + R() * 110), y = bankH(x, z);
    const h = box(6 + R() * 6, 4 + R() * 4, 6 + R() * 4, hm, x, y + 2.5, z, ZB, false); if (R() < .7) { const w = box(1.2, 1, .1, wm, x + (R() - .5) * 3, y + 2.6 + R() * 2, z - s * 3.6, ZB, false); }
    if (R() < .35) { const sp = sprite('#ffc880', 4, .7, ZB); sp.position.set(x, y + 4, z - s * 4); } } }
// piers in the river and on the banks
{ const pm = concM([2, 4], 101); for (const z of [-TOW_Z, TOW_Z]) { const p = box(16, 12, 7, pm, 0, 3, z, ZB); p.castShadow = true; }
  for (const z of [-ANC_Z, ANC_Z]) { const a = box(18, DECK_Y + 4 - bankH(0, z), 14, pm, 0, (DECK_Y + 4 + bankH(0, z)) / 2, z, ZB); a.castShadow = true; }
  for (const s of [-1, 1]) for (let z = ANC_Z + 30; z < 420; z += 34) { const y0 = bankH(0, s * z), top = DECK_Y - (z - ANC_Z) * .07; if (top - y0 < 1) continue; box(5, top - y0, 3, pm, 0, (top + y0) / 2, s * z, ZB); } }
// the towers: two legs each, braced, a portal above the deck, a cap; they stand on rockers on the piers (so they can fall)
for (const s of [-1, 1]) { const T = new THREE.Group(); T.position.set(0, 9, s * TOW_Z); ZB.add(T); BR.towers.push(T); const h = TOP_Y - 9;
  for (const x of [-HALF, HALF]) { const leg = box(1.3, h, 2.2, aluM, x, h / 2, 0, T); leg.castShadow = true; }
  for (let k = 0; k < 6; k++) { const y0 = 2 + k * 9.5, y1 = y0 + 9.5; if (y0 > DECK_Y - 9 - 2 && y0 < DECK_Y - 9 + 4) continue;
    for (const d of [-1, 1]) { const a = v(-HALF, y0, 0), b = v(HALF, y1, 0); if (d < 0) { a.x = HALF; b.x = -HALF; } const m = new THREE.Mesh(new THREE.BoxGeometry(.35, a.distanceTo(b), .5), aluD); m.position.copy(a).lerp(b, .5); m.rotation.z = Math.atan2(-(b.x - a.x), b.y - a.y); T.add(m); } }
  box(HALF * 2 + 1.5, 1.6, 2.4, aluM, 0, h - .8, 0, T); box(HALF * 2 + 1, 1.2, 2, aluM, 0, DECK_Y - 9 + 7, 0, T);
  for (const x of [-HALF, HALF]) { const cap = new THREE.Mesh(new THREE.ConeGeometry(.9, 1.6, 4), aluM); cap.position.set(x, h + .8, 0); cap.rotation.y = Math.PI / 4; T.add(cap); } }
// the chain's line: from the anchorage up over the tower, the main-span catenary dipping to the truss at mid-span, and back
function chainY(z) { const a = Math.abs(z); if (a >= TOW_Z) return lerp(TOP_Y - 2, DECK_Y + 3, (a - TOW_Z) / (ANC_Z - TOW_Z)) - 4 * Math.sin((a - TOW_Z) / (ANC_Z - TOW_Z) * Math.PI);
  const u = a / TOW_Z; return DECK_Y + 2.6 + (TOP_Y - 2 - DECK_Y - 2.6) * u * u; }
BR.chainY = chainY;
// the deck: segments along z, each a group (slab, curbs, railing, the lower chord, the hangers and diagonals hanging from the chain above it)
const roadT = (() => { const t = asphaltT.clone(); t.needsUpdate = true; t.center.set(.5, .5); t.rotation = Math.PI / 2; t.repeat.set(1, .6); return t; })();
const deckM = new THREE.MeshStandardMaterial({ map: roadT, roughness: .7 }), steelGrid = mat('#6a6e72', { metalness: .6, roughness: .5 });
for (let z = -ANC_Z; z < ANC_Z - .01; z += SEG) { const S = new THREE.Group(); S.position.set(0, DECK_Y, z + SEG / 2); ZB.add(S); S.userData = { z: z + SEG / 2, main: Math.abs(z + SEG / 2) < TOW_Z };
  const slab = box(9.4, .5, SEG + .02, deckM, 0, 0, 0, S); slab.castShadow = true; slab.receiveShadow = true;
  box(9.8, 1.0, SEG + .02, steelGrid, 0, -.95, 0, S);
  for (const x of [-HALF, HALF]) { box(.5, .7, SEG + .02, aluM, x, -.5, 0, S); box(.08, .9, SEG, aluM, x * 1.04, .7, 0, S); for (let k = 0; k < 3; k++) box(.06, .9, .06, aluM, x * 1.04, .55, -SEG / 2 + k * SEG / 3, S); }
  // hangers up to the chain and a diagonal across the panel (the stiffening truss)
  const y1 = chainY(z + SEG / 2) - DECK_Y;
  if (y1 > 1.6) for (const x of [-HALF, HALF]) { const hg = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, y1, 5), aluM); hg.position.set(x, y1 / 2, -SEG / 2 + .1); S.add(hg);
    const d0 = v(x, 0, -SEG / 2), d1 = v(x, chainY(z + SEG) - DECK_Y, SEG / 2), dg = new THREE.Mesh(new THREE.BoxGeometry(.22, d0.distanceTo(d1), .22), aluD); dg.position.copy(d0).lerp(d1, .5); dg.quaternion.setFromUnitVectors(v(0, 1, 0), d1.clone().sub(d0).normalize()); if (Math.abs(z) < TOW_Z + 30) S.add(dg); }
  // a sodium lamp every fifth panel
  if (Math.round((z + ANC_Z) / SEG) % 5 === 0) { const lp = box(.12, 4, .12, aluM, -HALF - .3, 2, 0, S); const sp = sprite('#ffb060', 2.4, .9, S); sp.position.set(-HALF + .3, 4.1, 0); }
  BR.segs.push(S); }
// the eyebar chains: links between joints every ~15 m, each a pair of long flat bars, pinned at the joints
{ const zs = []; for (let z = -ANC_Z; z <= ANC_Z + .01; z += 14.8) zs.push(z); zs.push(-TOW_Z, TOW_Z); zs.sort((a, b) => a - b);
  for (const x of [-HALF, HALF]) for (let i = 0; i + 1 < zs.length; i++) { const z0 = zs[i], z1 = zs[i + 1]; if (z1 - z0 < 1) continue; const a = v(x, chainY(z0), z0), b = v(x, chainY(z1), z1);
    const L = new THREE.Group(); L.position.copy(a).lerp(b, .5); ZB.add(L); L.quaternion.setFromUnitVectors(v(0, 0, 1), b.clone().sub(a).normalize()); const len = a.distanceTo(b);
    for (const dx of [-.22, .22]) { const bar = box(.12, .9, len, aluM, dx, 0, 0, L); bar.castShadow = true; }
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .7, 14), aluM); pin.rotation.z = Math.PI / 2; pin.position.z = len / 2; L.add(pin);
    L.userData = { z: (z0 + z1) / 2, x, a, b }; BR.links.push(L); } }
// rush-hour traffic: cars nose to tail in both lanes, headlights and tail lamps lit; each rides its deck segment
{ const R = mulberry(31), cols = ['#6a1a1e', '#2a4a6a', '#e8e0cc', '#3a5a3a', '#14161a', '#8a7a5a', '#5a2a4a', '#c8a03a', '#4a4a52'];
  const hl = new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#fff6e0', emissiveIntensity: 3 }), tl = new THREE.MeshStandardMaterial({ color: '#ff1a10', emissive: '#ff1a10', emissiveIntensity: 2.5 }), gl = new THREE.MeshStandardMaterial({ color: '#2a3238', roughness: .1, metalness: .4 });
  for (const lane of [-1, 1]) for (let z = -ANC_Z - 40; z < ANC_Z + 40; z += 7.5 + R() * 3) { if (R() < .14) continue; const truck = R() < .08, c = new THREE.Group(), L = truck ? 8 : 5.2, H = truck ? 3 : 1.4;
    const pm = new THREE.MeshPhysicalMaterial({ color: cols[R() * cols.length | 0], roughness: .35, metalness: .3, clearcoat: 1 });
    box(1.9, H * .55, L, pm, 0, .4 + H * .27, 0, c); if (!truck) { box(1.7, .5, L * .45, gl, 0, 1.25, -.2 * lane, c); box(1.72, .06, L * .45, pm, 0, 1.52, -.2 * lane, c); } else box(2.1, 2.2, L * .7, mat('#c8c4b8'), 0, 1.9, -lane * L * .12, c);
    for (const dx of [-.65, .65]) { const h = box(.22, .16, .05, hl, dx, .7, lane * L / 2, c, false); const t = box(.2, .14, .05, tl, dx, .8, -lane * L / 2, c, false); }
    const hs = sprite('#fff2d8', 1.6, .8, c); hs.position.set(0, .75, lane * (L / 2 + .3)); const ts = sprite('#ff2010', 1.1, .7, c); ts.position.set(0, .8, -lane * (L / 2 + .3));
    const seg = BR.segs.find(S => Math.abs(S.userData.z - z) <= SEG / 2 + .001);
    if (seg) { seg.add(c); c.position.set(lane * -2.1, .25, z - seg.userData.z); c.userData = { lane, z }; BR.cars.push(c); } else { const ay = Math.abs(z) > ANC_Z ? DECK_Y - (Math.abs(z) - ANC_Z) * .07 : DECK_Y; c.position.set(lane * -2.1, ay + .25, z); ZB.add(c); } } }
// splash and spray where a piece hits the river
for (let i = 0; i < 48; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, color: '#dfe6ea', transparent: true, depthWrite: false, opacity: 0 })); sp.visible = false; ZB.add(sp); BR.splash.push(sp); }
// the collapse: k = seconds since the eyebar let go (on the Ohio side of the main span, its north chain). The main span twists
// toward the broken chain and drops in a wave from the break; the Ohio tower falls inward, then the West Virginia tower; the
// side spans follow. Pieces that reach the river throw spray and sink a little. bridge(-1) is the bridge standing.
const BRK = { z: -TOW_Z + 8, x: HALF }, Gv = 9.8 * 1.7;
function fallOf(z, main) { return main ? .18 + Math.abs(z - BRK.z) / 160 : 1.35 + (ANC_Z - Math.abs(z)) / 220 + (z > 0 ? .5 : 0); }
function bridge(k, crawl = 0) {
  const intact = k < 0; let si = 0;
  for (const S of BR.segs) { const { z, main } = S.userData, d = fallOf(z, main), t = Math.max(0, k - d);
    const drop = intact ? 0 : Math.min(DECK_Y + 2.5, .5 * Gv * t * t), roll = intact ? 0 : Math.min(1.1, t * 1.6) * (main ? 1 : .4), pitch = intact ? 0 : Math.sin(z * .7) * Math.min(.35, t * .4);
    S.position.set(intact ? 0 : roll * 2.5, DECK_Y - drop, z); S.rotation.set(pitch, 0, -roll);
    for (const c of S.children) if (c.userData && c.userData.lane) c.position.z = c.userData.z - z + c.userData.lane * crawl;
    // spray when it reaches the water
    if (!intact && drop >= DECK_Y - 1) { const ti = t - Math.sqrt(2 * (DECK_Y - 1) / Gv); for (let q = 0; q < 2; q++) { const sp = BR.splash[(si++) % BR.splash.length]; if (ti > 2.2) continue; sp.visible = true; const e = Math.min(1, ti / 1.6);
      sp.position.set((q ? 1 : -1) * 4 + roll * 2.5, 2 + e * (8 + q * 5), z + (q - .5) * 3); sp.scale.setScalar(6 + e * (16 + q * 8)); sp.material.opacity = .85 * (1 - e) * (1 - Math.max(0, ti - 1.4) / .8); } } }
  for (const L of BR.links) { const { z, x, a, b } = L.userData, main = Math.abs(z) < TOW_Z, d = Math.max(0, fallOf(z, main) - .12), t = Math.max(0, k - d);
    const drop = intact ? 0 : Math.min(chainY(z) + 1, .5 * Gv * t * t); L.position.copy(a).lerp(b, .5); L.position.y -= drop; if (!intact) L.position.x += Math.min(1.2, t * 1.8) * 4;
    L.quaternion.setFromUnitVectors(v(0, 0, 1), b.clone().sub(a).normalize()); if (!intact) L.rotateX(Math.min(.9, t * 1.2) * (z > BRK.z ? 1 : -1) * .6); }
  BR.towers.forEach((T, i) => { const s = i ? 1 : -1, d = i ? 1.6 : .55, t = intact ? 0 : Math.max(0, k - d); const a = Math.min(1.45, .5 * 1.1 * t * t); T.rotation.x = s * -a * 1.0; T.rotation.z = a * .25; T.position.y = 9 - Math.max(0, a - 1.2) * 6; });
  if (intact) for (const sp of BR.splash) sp.visible = false; }
BR.set = bridge; bridge(-1);

// ================================================================ the rooms ================================================================
// a hangar where the investigators laid the bridge's pieces out: concrete floor, corrugated walls, work lamps; the eyebar from
// the north chain lies on timber blocks, its eye cracked through beside the pin hole, chalked and tagged.
const LAB = {};
{ const g = new THREE.Group(); ZL.add(g); LAB.g = g;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ map: tex(concreteC(121, '#7a7a74'), [6, 4]), roughness: .75 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const corr = (() => { const c = cv(512, 512), x = c.getContext('2d'); for (let i = 0; i < 512; i += 16) { const gg = x.createLinearGradient(i, 0, i + 16, 0); gg.addColorStop(0, '#5a5e5a'); gg.addColorStop(.5, '#8a8e88'); gg.addColorStop(1, '#4a4e4a'); x.fillStyle = gg; x.fillRect(i, 0, 16, 512); } const R = mulberry(3); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(110,70,40,${R() * .3})`; x.fillRect(R() * 512, R() * 512, 10 + R() * 40, 30 + R() * 160); } return c; })();
  const wm = new THREE.MeshStandardMaterial({ map: tex(corr, [8, 2]), roughness: .6, metalness: .4, side: THREE.DoubleSide });
  for (const [x, z, ry, w] of [[0, -14, 0, 60], [-22, 0, Math.PI / 2, 40], [22, 0, -Math.PI / 2, 40]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 12), wm); m.position.set(x, 6, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m); }
  // other salvaged pieces in the gloom: twisted members, a pile of eyebars, a hanger
  const R = mulberry(9); for (let i = 0; i < 14; i++) { const p = box(.4 + R() * .4, .3 + R() * .3, 3 + R() * 6, aluD, -16 + R() * 32, .3, -10 + R() * 6, g); p.rotation.set((R() - .5) * .3, R() * TAU, (R() - .5) * .4); p.castShadow = true; }
  // the eyebar: a long flat bar with a round eye at the end, the pin hole; rusted under flaking aluminium paint
  const eb = (() => { const c = cv(1024, 256), x = c.getContext('2d'), R = mulberry(4); x.fillStyle = '#7e807c'; x.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${80 + R() * 40 | 0},${44 + R() * 20 | 0},${24},${R() * .55})`; x.beginPath(); x.ellipse(R() * 1024, R() * 256, 4 + R() * 30, 2 + R() * 12, R() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 2000; i++) { x.fillStyle = `rgba(${R() < .5 ? '40,30,24' : '200,200,196'},${R() * .3})`; x.fillRect(R() * 1024, R() * 256, 2, 2); } return c; })();
  const ebT = tex(eb); ebT.wrapS = ebT.wrapT = THREE.RepeatWrapping; ebT.repeat.set(.5, 1.5); const ebM = new THREE.MeshStandardMaterial({ map: ebT, metalness: .55, roughness: .55 });
  const sh = new THREE.Shape(); sh.moveTo(-3.2, -.16); sh.lineTo(0, -.16); sh.quadraticCurveTo(.12, -.17, .2, -.3); sh.absarc(.55, 0, .45, Math.PI * 1.08, Math.PI * .92, false); sh.quadraticCurveTo(.12, .17, 0, .16); sh.lineTo(-3.2, .16); sh.closePath();
  const hole = new THREE.Path(); hole.absarc(.55, 0, .17, 0, TAU, true); sh.holes.push(hole);
  const eg = new THREE.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2, curveSegments: 40 });
  const EB = new THREE.Mesh(eg, ebM); EB.rotation.x = -Math.PI / 2; EB.position.set(0, .36, 0); EB.castShadow = EB.receiveShadow = true; g.add(EB); LAB.eyebar = EB;
  for (const x of [-2.4, .1]) box(.3, .28, .8, new THREE.MeshStandardMaterial({ map: tex(barkC(5, '#6a5038'), [1, 1]), roughness: 1 }), x, .14, 0, g);
  // the crack: a dark jagged split from the pin hole out through the eye's rim (both faces of the rim), chalk round it, a tag
  const crC = (() => { const c = cv(512, 512), x = c.getContext('2d'); x.strokeStyle = '#0a0806'; x.lineWidth = 7; x.lineJoin = 'miter'; x.beginPath(); let px = 40, py = 256; x.moveTo(px, py); const R = mulberry(12); while (px < 480) { px += 18 + R() * 20; py += (R() - .5) * 30; x.lineTo(px, py); } x.stroke();
    x.strokeStyle = 'rgba(120,60,20,.7)'; x.lineWidth = 16; x.stroke(); x.strokeStyle = '#0a0806'; x.lineWidth = 6; x.stroke(); return c; })();
  LAB.crack = new THREE.Mesh(new THREE.PlaneGeometry(.3, .3), new THREE.MeshStandardMaterial({ map: tex(crC), transparent: true, alphaTest: .05, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 })); LAB.crack.rotation.x = -Math.PI / 2; LAB.crack.rotation.z = -1.2; LAB.crack.position.set(.66, .446, -.2); g.add(LAB.crack);
  const chalk = new THREE.Mesh(new THREE.RingGeometry(.3, .325, 40), new THREE.MeshStandardMaterial({ color: '#f0e070', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); chalk.rotation.x = -Math.PI / 2; chalk.scale.set(1, .8, 1); chalk.position.set(.68, .447, -.2); g.add(chalk);
  const tg = cv(256, 160), tx = tg.getContext('2d'); tx.fillStyle = '#e8dcb8'; tx.fillRect(0, 0, 256, 160); tx.fillStyle = '#1e1a16'; tx.font = 'bold 34px "Courier New", monospace'; tx.textAlign = 'center'; tx.fillText('EYEBAR', 128, 60); tx.fillText('No. 330', 128, 105); tx.font = '20px "Courier New", monospace'; tx.fillText('N. CHAIN', 128, 140);
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(.18, .11), new THREE.MeshStandardMaterial({ map: tex(tg), roughness: .9, side: THREE.DoubleSide })); tag.rotation.set(-Math.PI / 2 + .25, 0, .4); tag.position.set(-.2, .45, .32); g.add(tag); LAB.tag = tag;
  // the work lamps: two warm cones from high above, one throwing shadows; a dim cold fill from the far doorway
  LAB.lamp = new THREE.SpotLight('#ffe2b8', 0, 30, .55, .6, 1.4); LAB.lamp.position.set(-1.5, 7, 3); LAB.lamp.target.position.set(.2, 0, 0); LAB.lamp.castShadow = true; LAB.lamp.shadow.mapSize.set(1024, 1024); g.add(LAB.lamp, LAB.lamp.target);
  LAB.lamp2 = new THREE.SpotLight('#cfe0ff', 0, 40, .7, .8, 1.4); LAB.lamp2.position.set(10, 5, -12); LAB.lamp2.target.position.set(0, 0, 0); g.add(LAB.lamp2, LAB.lamp2.target);
  for (const p of [LAB.lamp.position]) { const sh2 = new THREE.Mesh(new THREE.ConeGeometry(.35, .4, 14, 1, true), mat('#2a3a2a', { side: THREE.DoubleSide, metalness: .4 })); sh2.position.copy(p).add(v(0, .2, 0)); g.add(sh2); const bl = sprite('#ffe8c0', 1.2, .9, g); bl.position.copy(p); }
}
// the writer's room at night: a desk under a lamp, a typewriter with a page in it, papers, a window behind with the dark outside
const WR = {};
{ const g = new THREE.Group(); g.position.set(40, 0, 0); ZL.add(g); WR.g = g;
  const wall = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 140, '#5a4e40', ['#4a4034', '#6a5c4a', '#544838'], .3, 800, 20), [3, 2]), roughness: .95 });
  for (const [x0, x1, y0, y1] of [[-4, .17, 0, 4], [1.63, 4, 0, 4], [.17, 1.63, 0, 1.05], [.17, 1.63, 2.85, 4]]) { const pw = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), wall); pw.position.set((x0 + x1) / 2, (y0 + y1) / 2, -2.2); g.add(pw); }
  // the window: black night, faint branches; the glass in front reflects a little
  const wc = cv(512, 640), wx = wc.getContext('2d'), wg = wx.createLinearGradient(0, 0, 0, 640); wg.addColorStop(0, '#0e1626'); wg.addColorStop(1, '#04060a'); wx.fillStyle = wg; wx.fillRect(0, 0, 512, 640);
  wx.strokeStyle = 'rgba(30,30,34,.9)'; wx.lineWidth = 4; const R = mulberry(5); for (let i = 0; i < 18; i++) { wx.beginPath(); let px = R() * 512, py = 640; wx.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (R() - .5) * 90; py -= 60 + R() * 60; wx.lineTo(px, py); } wx.stroke(); }
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.75), new THREE.MeshBasicMaterial({ map: tex(wc) })); outside.scale.set(6, 4, 1); outside.position.set(.9, 1.95, -9); g.add(outside); WR.outside = outside;
  const frm = mat('#d8d0bc'); for (const [x, y, w, h] of [[.9, 2.85, 1.55, .1], [.9, 1.05, 1.55, .12], [.17, 1.95, .1, 1.85], [1.63, 1.95, .1, 1.85], [.9, 1.95, .05, 1.75], [.9, 1.95, 1.45, .05]]) box(w, h, .08, frm, x, y, -2.18, g);
  const deskM = new THREE.MeshStandardMaterial({ map: tex(plankC(), [1, 1]), roughness: .6 }); box(1.9, .06, .9, deskM, 0, .78, -.6, g); for (const [x, z] of [[-.88, -.18], [.88, -.18], [-.88, -1.0], [.88, -1.0]]) box(.06, .78, .06, deskM, x, .39, z, g);
  // the typewriter: a dark body, the platen with a white sheet rising from it, the keys
  const tw = new THREE.Group(); tw.position.set(0, .81, -.45); g.add(tw); box(.46, .1, .34, mat('#1e2024', { roughness: .35, metalness: .3 }), 0, .05, 0, tw); box(.5, .07, .08, mat('#141414'), 0, .15, -.12, tw);
  const sheetC = cv(256, 320), sx = sheetC.getContext('2d'); sx.fillStyle = '#f4efe2'; sx.fillRect(0, 0, 256, 320); sx.fillStyle = 'rgba(20,18,16,.7)'; for (let k = 0; k < 9; k++) sx.fillRect(20, 30 + k * 24, 140 + R() * 80, 6);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(.24, .3), new THREE.MeshStandardMaterial({ map: tex(sheetC), roughness: .9, side: THREE.DoubleSide })); sheet.position.set(0, .3, -.15); sheet.rotation.x = -.2; tw.add(sheet);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 10; k++) { const key = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, .012, 8), mat('#e8e0cc')); key.position.set(-.18 + k * .04 + r * .01, .11 + r * .012, .06 + r * .03); tw.add(key); }
  for (let k = 0; k < 7; k++) box(.3, .005, .4, mat(k % 2 ? '#e8e0cc' : '#f4ecd8'), -.65 + (k % 3) * .01, .815 + k * .006, -.5, g);
  // the lamp: a green-shaded banker's lamp, the warm light on the page and the writer's face
  const lb = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .04, 16), mat('#b89a4a', { metalness: .8, roughness: .3 })); lb.position.set(-.6, .83, -.75); g.add(lb);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(.08, .2, .14, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#1e5a3a', roughness: .3, side: THREE.DoubleSide, emissive: '#2a6a40', emissiveIntensity: .3 })); shade.position.set(-.55, 1.12, -.65); shade.rotation.z = -.2; g.add(shade);
  WR.lamp = new THREE.PointLight('#ffd8a0', 0, 6, 1.6); WR.lamp.position.set(-.5, 1.02, -.55); g.add(WR.lamp); const lg = sprite('#ffd8a0', .7, .7, g); lg.position.set(-.52, 1.05, -.6);
  WR.moonL = new THREE.SpotLight('#9ab0e0', 0, 12, .5, .8, 1.5); WR.moonL.position.set(1.5, 3, -5); WR.moonL.target.position.set(0, 1, 0); g.add(WR.moonL, WR.moonL.target);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({ map: tex(plankC(), [4, 3]), roughness: .7 })); fl.rotation.x = -Math.PI / 2; fl.position.z = 0; g.add(fl);
  WR.windowAt = v(40 + .9, 1.95, -2.6); }
function plankC() { const c = cv(512, 512), x = c.getContext('2d'), R = mulberry(8); for (let k = 0; k < 8; k++) { x.fillStyle = `hsl(28, 40%, ${20 + R() * 10}%)`; x.fillRect(0, k * 64, 512, 62); for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(20,12,6,${R() * .3})`; x.lineWidth = 1; x.beginPath(); const y = k * 64 + R() * 62; x.moveTo(0, y); x.bezierCurveTo(170, y + (R() - .5) * 8, 340, y + (R() - .5) * 8, 512, y); x.stroke(); } } return c; }

// ================================================================ zones, views ================================================================
function zoneOn(name) { for (const [k, g] of Object.entries(ZONES)) g.visible = k === name; }
const views = {
  road_night: { desc: 'Night on a two-lane country road through bare November woods, a derelict WWII explosives plant behind a fence on the left, a mercury lamp over its gate.', mood: 'night',
    cam: u => [v(lerp(-6, -2, u), 1.4, 6), v(-20, 1.5, -8), 46], frame() { zoneOn('road'); } },
  plant: { desc: 'The old wartime explosives plant at night: brick power house with broken windows, a tall chimney, earth-covered bunkers, a water tower, a chain-link fence.', mood: 'night',
    cam: u => [v(-8, 2, 6), v(-40, 10, -34), 44], frame() { zoneOn('road'); } },
  town_night: { desc: 'Point Pleasant\'s main street at night in 1966: brick storefronts, streetlamps, the police station with its lit sign.', mood: 'night', lit: true,
    cam: u => [v(-14, 2, 1400 + 8), v(0, 3, 1400 - 15), 46], frame() { zoneOn('town'); } },
  bridge_dusk: { desc: 'Dusk over the Ohio River: the Silver Bridge, an eyebar-chain suspension bridge in aluminium paint, rush-hour traffic with lights on.', mood: 'dusk',
    cam: u => [v(-260, 30, -2400 + 260), v(0, 40, -2400), 40], frame() { zoneOn('bridge'); } },
  hangar: { desc: 'A hangar where the bridge\'s pieces were laid out: the broken eyebar on timber blocks under a work lamp.', mood: 'room',
    cam: u => [v(1600 + 1.5, 1.6, 2.5), v(1600 + .4, .4, 0), 40], frame() { zoneOn('rooms'); } },
  writer: { desc: 'A writer\'s room at night: a desk lamp, a typewriter, the dark window behind.', mood: 'candle',
    cam: u => [v(1640, 1.4, 1.6), v(1640, 1.2, -1), 44], frame() { zoneOn('rooms'); } },
};
return { group: ROOT, views, ground: gH, ZONES, zone: zoneOn, CAR, COP, makeCar, moth, MOTH, CRANE, moon, MOON, PLANT, TOWN, BR, bridge, LAB, WR, DECK_Y, TOW_Z, ANC_Z, chainY,
  reset(t) { zoneOn('road'); CAR.g.visible = false; COP.g.visible = false; CAR.lights(0); COP.lights(0); moth({ on: false }); CRANE.visible = false; moon(false); bridge(-1);
    PLANT.lamp.intensity = 0; for (const l of TOWN.lights) l.intensity = 0; TOWN.doorL.intensity = 0; LAB.lamp.intensity = LAB.lamp2.intensity = 0; WR.lamp.intensity = 0; WR.moonL.intensity = 0;
    if (WATER) WATER.material.uniforms.time.value = t * .6; },
  lights() {}, marks: {} };
}
