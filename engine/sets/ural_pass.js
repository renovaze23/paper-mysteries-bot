// Set: a bare snowy mountain slope in the northern Urals in winter (from the Dyatlov Pass incident, 1959). The hikers' ridge tent
// is dug into a shelf on the open slope; below it the snow runs down past rock outcrops to the edge of a dark conifer forest,
// where a tall Siberian pine stands with its lower branches broken off and a small fire burnt out at its foot. Beyond the pine
// a stream ravine cuts into the forest floor. Sock prints, single-shoe prints and bare footprints run from the tent down the slope.
// The tent has an API for the story: cut (a knife slashes the downhill wall from inside), open (the slit gapes), glow (a torch
// inside lights the canvas), found (the tent weeks later: sagging, half buried, three slits open), and an avalanche slab.
// World: the tent at the origin, downhill is +z; the forest edge at z ~ 88, the pine at (6, 95), the ravine along z ~ 116.
import { THREE, P, mulberry, TAU, tex, mat, box, v, lerp, noiseCanvas, grainLite, glowT, smokeT } from '../core.js';
export const desc = 'The Urals in winter, 1959: a bare snowy mountain slope with the hikers\' ridge tent dug into it, rock outcrops, footprint trails (socks, one shoe, bare feet) running down to the edge of a dark conifer forest, a tall Siberian pine with broken lower branches and a burnt-out fire, and a stream ravine in the woods. Night, dusk or grey day.';
export const opts = {};
export function build(E) {
const G = new THREE.Group(); E.scene.add(G); const scene = G;
const smooth = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const hsh = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hsh(ix, iz), hsh(ix + 1, iz), ux), lerp(hsh(ix, iz + 1), hsh(ix + 1, iz + 1), ux), uz); }
const RAV = { z: 116, w: 4.2, d: 3.2 };
// the mountain: an 18-degree slope falling to +z, steepening into a rounded summit above, easing out onto the forest floor below;
// a shelf dug flat for the tent; the stream ravine cut into the forest floor
function slopeY(z) { if (z < 70) return -.33 * z - smooth(-60, -260, z) * (z + 60) * .35; const k = Math.min(87, z - 70); return -.33 * 70 - .33 * k + .0019 * k * k; }
function groundH(x, z) {
  let y = slopeY(z) - .0016 * x * x * smooth(-40, 60, z);   // the slope rounds off to both sides
  y += (vnoise(x * .3, z * .3) - .5) * .35 + (vnoise(x * 1.2 + 9, z * 1.2) - .5) * .06;   // wind drifts
  const sh = smooth(5.2, 3.4, Math.abs(x)) * smooth(3.4, 1.8, Math.abs(z + .2)); y = lerp(y, -.05, sh);   // the tent's shelf
  const r = Math.abs(z - RAV.z); y -= RAV.d * smooth(RAV.w, RAV.w * .35, r) * smooth(-40, -10, x) * smooth(60, 30, x);   // the ravine
  return y;
}
const groundN = (x, z) => { const e = .05; return v(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize(); };
// ---------- materials ----------
function snowC(seed) {   // wind-packed snow: blue hollows, long sastrugi ripples running across the slope, sparkle
  const n = 1024, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#eef2f8'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 240; i++) { const px = R() * n, py = R() * n, r = 40 + R() * 160, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(140,160,205,${.05 + R() * .08})`); g.addColorStop(1, 'rgba(140,160,205,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  for (let i = 0; i < 160; i++) { const px = R() * n, py = R() * n, l = 80 + R() * 260; x.strokeStyle = `rgba(120,140,190,${.1 + R() * .12})`; x.lineWidth = 2 + R() * 4; x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + l * .3, py - 8 + R() * 16, px + l * .7, py - 8 + R() * 16, px + l, py + (R() - .5) * 10); x.stroke();
    x.strokeStyle = `rgba(255,255,255,${.5 + R() * .4})`; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, py - 3); x.bezierCurveTo(px + l * .3, py - 11, px + l * .7, py - 11, px + l, py - 3); x.stroke(); }
  for (let i = 0; i < 6000; i++) { x.fillStyle = R() < .7 ? `rgba(255,255,255,${R() * .9})` : `rgba(110,130,175,${R() * .25})`; x.fillRect(R() * n, R() * n, 1.5, 1.5); }
  return c;
}
const snowM = new THREE.MeshStandardMaterial({ map: tex(snowC(59), [40, 60]), color: '#ffffff', roughness: .85 });
function rockC(seed) { const c = noiseCanvas(256, seed, '#6e7076', ['#55585e', '#8a8c90', '#626468', '#7a7c7a'], .5, 1200, 16); const x = c.getContext('2d'), R = mulberry(seed); for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(20,20,24,.5)'; x.lineWidth = 2; x.beginPath(); const px = R() * 256; x.moveTo(px, 0); x.lineTo(px + (R() - .5) * 60, 256); x.stroke(); } return c; }
const rockM = new THREE.MeshStandardMaterial({ map: tex(rockC(12), [2, 2]), roughness: .95, flatShading: true });
function barkC(seed, base = '#4a3a2c') { const n = 256, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = base; x.fillRect(0, 0, n, n); for (let i = 0; i < 320; i++) { x.strokeStyle = `rgba(${R() < .5 ? '20,14,10' : '120,100,80'},${R() * .5})`; x.lineWidth = 1 + R() * 3; const px = R() * n; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + (R() - .5) * 10, n); x.stroke(); } grainLite(x, n, n, seed); return c; }
const barkM = new THREE.MeshStandardMaterial({ map: tex(barkC(13), [1, 4]), roughness: 1 });
const pineBarkM = new THREE.MeshStandardMaterial({ map: tex(barkC(14, '#6a4630'), [2, 6]), roughness: 1 });
function needleC(seed, base) { const c = noiseCanvas(256, seed, base, ['#0e1e16', '#2a4a34', '#18301e', '#3a5a40'], .55, 1600, 8); return c; }
const needleM = new THREE.MeshStandardMaterial({ map: tex(needleC(15, '#1c3424'), [2, 2]), roughness: 1, flatShading: true });
const pineNeedleM = new THREE.MeshStandardMaterial({ map: tex(needleC(16, '#22402c'), [3, 3]), roughness: 1, flatShading: true });
// ---------- land ----------
function landMesh(x0, x1, z0, z1, nx, nz) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundH(p.getX(i), p.getZ(i)));
  g.computeVertexNormals(); const m = new THREE.Mesh(g, snowM); m.receiveShadow = true; scene.add(m); return m;
}
const LAND = [landMesh(-90, 90, -40, 160, 300, 400), landMesh(-260, 260, -420, -40, 120, 110), landMesh(-260, -90, -40, 220, 40, 60), landMesh(90, 260, -40, 220, 40, 60)];
// far ridges of the range under snow, low and long against the sky
{ const R = mulberry(7); for (let k = 0; k < 9; k++) { const w = 120 + R() * 200, h = 18 + R() * 40, m = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 7, 1), snowM); m.scale.set(w, h, w * .6); const a = -1.2 + k * .3 + R() * .1; m.position.set(Math.sin(a) * 560, slopeY(70) - 60 + h * .5, 260 + Math.cos(a) * 380); scene.add(m); } }
// ---------- rocks: dark outcrops with snow caps (the stone ridge beside the trail) ----------
function rock(x, z, s = 1, seed = 1) { const R = mulberry(seed); const g = new THREE.DodecahedronGeometry(1, 1); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = .75 + R() * .45; p.setXYZ(i, p.getX(i) * k * 1.4, p.getY(i) * k * .8, p.getZ(i) * k); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, rockM); m.scale.setScalar(s); m.rotation.y = R() * TAU; m.position.set(x, groundH(x, z) - s * .1, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(s * 1.15, 10, 6, 0, TAU, 0, Math.PI * .4), snowM); cap.scale.set(1.25, .5, .9); cap.position.set(x, groundH(x, z) + s * .3, z); cap.rotation.y = m.rotation.y; scene.add(cap); return m; }
[[-9, 18, 1.4], [-11, 22, 1.0], [-8, 26, 1.8], [-10.5, 31, 1.2], [-7.5, 36, 1.5], [14, 8, 1.1], [17, 30, 1.6], [-22, -14, 2.0], [26, -20, 2.4], [-30, 44, 1.8], [8, 58, 1.2], [-4, 70, 1.0]].forEach(([x, z, s], i) => rock(x, z, s, 40 + i));
// ---------- the forest: conifers in tiers under snow; stunted firs higher up ----------
function fir(x, z, s = 1, seed = 1, nm = needleM) { const R = mulberry(seed), g = new THREE.Group(); g.position.set(x, groundH(x, z) - .2, z); scene.add(g);
  const h = 7 * s; const tr = new THREE.Mesh(new THREE.CylinderGeometry(.08 * s, .22 * s, h, 7), barkM); tr.position.y = h / 2; tr.castShadow = true; g.add(tr);
  const tiers = 5 + Math.floor(R() * 2); for (let k = 0; k < tiers; k++) { const u = k / tiers, r = (1.9 - u * 1.5) * s * (.9 + R() * .2), th = 1.7 * s;
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, th, 8, 1), nm); c.position.y = 1.4 * s + u * (h - 1.6 * s); c.rotation.y = R() * TAU; c.castShadow = true; g.add(c);
    const sn = new THREE.Mesh(new THREE.ConeGeometry(r * .82, th * .45, 8, 1), snowM); sn.position.y = c.position.y + th * .22; sn.rotation.y = c.rotation.y + .3; g.add(sn); }
  g.rotation.z = (R() - .5) * .05; return g; }
const FIRS = [];
for (let i = 0; i < 170; i++) { const R = mulberry(400 + i); const x = -80 + R() * 160, z = 86 + R() * 74; if (Math.hypot(x - 6, z - 95) < 7 || Math.abs(z - RAV.z) < RAV.w * .8 && x > -36 && x < 56) continue; FIRS.push(fir(x, z, .9 + R() * .7, 500 + i)); }
for (let i = 0; i < 26; i++) { const R = mulberry(700 + i); const x = -70 + R() * 140, z = 50 + R() * 34; if (Math.abs(x - 2) < 9) continue; FIRS.push(fir(x, z, .4 + R() * .35, 800 + i)); }
// ---------- the tall Siberian pine at the forest edge: a thick straight trunk, its crown high; the lower branches broken off ----------
const PINE = { x: 6, z: 95 }; PINE.y = groundH(PINE.x, PINE.z);
const pineG = new THREE.Group(); pineG.position.set(PINE.x, PINE.y - .3, PINE.z); scene.add(pineG);
{ const R = mulberry(77), H = 22; const tr = new THREE.Mesh(new THREE.CylinderGeometry(.28, .62, H, 12), pineBarkM); tr.position.y = H / 2; tr.castShadow = true; pineG.add(tr);
  for (let k = 0; k < 7; k++) { const y = 9 + k * 1.9, r = 3.6 - k * .38; const c = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 6), pineNeedleM); c.scale.set(1, .42, 1); c.position.set((R() - .5) * 1.2, y, (R() - .5) * 1.2); c.castShadow = true; pineG.add(c);
    const sn = new THREE.Mesh(new THREE.SphereGeometry(r * .9, 9, 5, 0, TAU, 0, Math.PI * .35), snowM); sn.scale.set(1, .35, 1); sn.position.copy(c.position).add(v(0, r * .12, 0)); pineG.add(sn);
    for (let b = 0; b < 4; b++) { const a = b / 4 * TAU + R(); const br = new THREE.Mesh(new THREE.CylinderGeometry(.04, .1, r * 1.1, 5), barkM); br.position.set(Math.cos(a) * r * .5, y - .3, Math.sin(a) * r * .5); br.rotation.set(Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3); pineG.add(br); } }
  // the broken stubs up to five metres: snapped ends showing pale wood
  const paleM = mat('#d8c098'); for (let k = 0; k < 9; k++) { const y = 1.6 + k * .45, a = k * 2.1 + R(); const st = new THREE.Mesh(new THREE.CylinderGeometry(.05, .09, .5 + R() * .4, 6), barkM); st.position.set(Math.cos(a) * .45, y, Math.sin(a) * .45); st.rotation.set(Math.sin(a) * 1.35, 0, -Math.cos(a) * 1.35); st.castShadow = true; pineG.add(st);
    const tip = new THREE.Mesh(new THREE.CircleGeometry(.05, 6), paleM); tip.position.set(Math.cos(a) * (.45 + st.geometry.parameters.height * .5), y + .02, Math.sin(a) * (.45 + st.geometry.parameters.height * .5)); tip.lookAt(pineG.localToWorld(v(Math.cos(a) * 3, y, Math.sin(a) * 3))); pineG.add(tip); }
  // fallen broken branches on the snow
  for (let k = 0; k < 6; k++) { const a = R() * TAU, d = 1.5 + R() * 2.5; const br = new THREE.Mesh(new THREE.CylinderGeometry(.04, .07, 1 + R() * 1.4, 5), barkM); br.position.set(Math.cos(a) * d, .35, Math.sin(a) * d); br.rotation.set(Math.PI / 2, 0, a); pineG.add(br); }
}
// the fire at its foot: a ring of charred sticks in a melted hollow, grey ash, embers that can glow, a thread of smoke
const FIRE = { g: new THREE.Group() }; FIRE.g.position.set(PINE.x + 1.6, PINE.y - .25, PINE.z + 1.4); scene.add(FIRE.g);
{ const R = mulberry(88), charM = mat('#1a1410'), ashM = mat('#8a8680'); const hol = new THREE.Mesh(new THREE.CircleGeometry(.75, 18), mat('#5a5048')); hol.rotation.x = -Math.PI / 2; hol.position.y = .05; FIRE.g.add(hol);
  const ash = new THREE.Mesh(new THREE.CircleGeometry(.45, 14), ashM); ash.rotation.x = -Math.PI / 2; ash.position.y = .06; FIRE.g.add(ash);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + R() * .3; const s = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, .8, 5), charM); s.position.set(Math.cos(a) * .22, .12, Math.sin(a) * .22); s.rotation.set(Math.PI / 2 - .25, 0, a + Math.PI / 2); s.rotation.order = 'YXZ'; s.rotation.y = -a; FIRE.g.add(s); }
  FIRE.ember = new THREE.PointLight('#ff7a30', 0, 6, 1.6); FIRE.ember.position.set(0, .4, 0); FIRE.g.add(FIRE.ember);
  FIRE.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ff8a40', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); FIRE.glow.scale.setScalar(1.4); FIRE.glow.position.y = .2; FIRE.g.add(FIRE.glow);
  FIRE.smoke = [...Array(6)].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false, color: '#c8ccd4', opacity: 0 })); FIRE.g.add(sp); return sp; }); }
function fireSet(t, ember = 0, smoke = 0) { FIRE.ember.intensity = ember * (2.4 + .6 * Math.sin(t * 13) + .4 * Math.sin(t * 31)); FIRE.glow.material.opacity = ember * .8;
  FIRE.smoke.forEach((sp, k) => { const ph = (t * .18 + k / 6) % 1; sp.position.set(Math.sin(ph * 6 + k) * .2 + ph * .6, .3 + ph * 3, Math.cos(ph * 5) * .15); sp.scale.setScalar(.3 + ph * 1.4); sp.material.opacity = smoke * .45 * Math.sin(ph * Math.PI); }); }
// ---------- the ravine: a stream under snow banks, black water showing in a few open holes ----------
{ const wm = new THREE.MeshStandardMaterial({ color: '#0e1418', roughness: .2, metalness: .1 }); const R = mulberry(91);
  for (let k = 0; k < 7; k++) { const x = -26 + k * 9 + R() * 3; const w = new THREE.Mesh(new THREE.CircleGeometry(1, 16), wm); w.rotation.x = -Math.PI / 2; w.scale.set(1.6 + R() * 2, .7 + R() * .3, 1); w.position.set(x, groundH(x, RAV.z) + .04, RAV.z + (R() - .5)); scene.add(w); }
  for (let k = 0; k < 12; k++) { const x = -30 + R() * 70, z = RAV.z + (R() < .5 ? -1 : 1) * (RAV.w * .7 + R()); rock(x, z, .5 + R() * .5, 120 + k); } }
// ---------- the tent: a long canvas ridge tent on skis, pitched in the shelf, the long side facing downhill (+z) ----------
const TENT = { L: 4.4, W: 2.1, H: 1.55, g: new THREE.Group() }; TENT.g.position.set(0, 0, 0); scene.add(TENT.g);
function canvasC(seed, w = 1024, h = 512) {   // heavy cotton canvas: warm grey-beige, seams, darned patches, stains
  const c = P.cv(w, h), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#b8ac90'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2400; i++) { x.fillStyle = `rgba(${R() < .5 ? '90,80,60' : '240,230,205'},${R() * .08})`; x.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
  for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(80,70,50,${R() * .12})`; x.lineWidth = 1; const yy = R() * h; x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy + (R() - .5) * 6); x.stroke(); }
  for (const sx of [.25, .5, .75]) { x.strokeStyle = 'rgba(70,60,44,.55)'; x.lineWidth = 4; x.beginPath(); x.moveTo(sx * w, 0); x.lineTo(sx * w + 4, h); x.stroke(); x.setLineDash([8, 8]); x.strokeStyle = 'rgba(250,240,220,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx * w + 7, 0); x.lineTo(sx * w + 11, h); x.stroke(); x.setLineDash([]); }
  for (let i = 0; i < 4; i++) { const px = R() * w * .8 + w * .1, py = R() * h * .6 + h * .2, pw = 50 + R() * 70, ph = 40 + R() * 50; x.fillStyle = '#a89a7c'; x.fillRect(px, py, pw, ph); x.setLineDash([6, 5]); x.strokeStyle = 'rgba(60,50,36,.7)'; x.lineWidth = 2; x.strokeRect(px + 3, py + 3, pw - 6, ph - 6); x.setLineDash([]); }
  for (let i = 0; i < 8; i++) { const g = x.createRadialGradient(R() * w, R() * h, 0, R() * w, R() * h, 60 + R() * 90); g.addColorStop(0, 'rgba(110,90,60,.16)'); g.addColorStop(1, 'rgba(110,90,60,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  x.fillStyle = 'rgba(60,50,40,.35)'; x.fillRect(0, h - 26, w, 26);   // the damp hem
  return c;
}
// the downhill wall carries the cuts: its colour map is redrawn when a cut changes (slits as dark lines; gaps as holes)
const CUTW = 1024, CUTH = 512, baseC = canvasC(19), frontC = P.cv(CUTW, CUTH), frontT = tex(frontC);
const alphaC = P.cv(256, 128), alphaT = new THREE.CanvasTexture(alphaC);
const canvasM = new THREE.MeshStandardMaterial({ map: tex(canvasC(17), [1, 1]), roughness: .95, side: THREE.DoubleSide, emissive: '#ffb860', emissiveMap: null, emissiveIntensity: 0 });
canvasM.emissiveMap = canvasM.map;
const frontM = new THREE.MeshStandardMaterial({ map: frontT, alphaMap: alphaT, alphaTest: .5, roughness: .95, side: THREE.DoubleSide, emissive: '#ffb860', emissiveMap: frontT, emissiveIntensity: 0 });
// one sloped wall of the ridge tent, sagging between the poles: side s = +1 the downhill (front) wall, -1 the uphill wall
function wall(s, m) { const { L, W, H } = TENT; const g = new THREE.PlaneGeometry(L, Math.hypot(W / 2, H), 24, 10); const p = g.attributes.position;
  const a = Math.atan2(H, W / 2);
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), u = X / (L / 2), q = (Y / Math.hypot(W / 2, H)) + .5; p.setZ(i, -.09 * (1 - u * u) * Math.sin(q * Math.PI) * (.8 + .2 * Math.sin(X * 3))); }
  g.computeVertexNormals(); const mm = new THREE.Mesh(g, m); mm.castShadow = mm.receiveShadow = true;
  const hold = new THREE.Group(); hold.position.set(0, H / 2, s * W / 4); hold.rotation.x = s * (Math.PI / 2 - a) * -1; if (s < 0) hold.rotation.y = Math.PI; hold.add(mm); TENT.g.add(hold); return { hold, mm }; }
const FRONT = wall(1, frontM), BACK = wall(-1, canvasM);
// the ends: triangular canvas panels; ski poles as the uprights; skis laid flat under the floor; guy lines to ski sticks in the snow
{ const { L, W, H } = TENT; const sh = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, H)]);
  for (const e of [-1, 1]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), canvasM); m.position.set(e * L / 2, 0, 0); m.rotation.y = Math.PI / 2; m.castShadow = true; TENT.g.add(m); }
  const poleM = mat('#2a2a2e', { metalness: .5, roughness: .5 }); for (const e of [-1, 1]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, H + .35, 6), poleM); pl.position.set(e * (L / 2 + .04), (H + .35) / 2, 0); TENT.g.add(pl);
    const gy = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 2.2, 4), mat('#d8d0bc')); gy.position.set(e * (L / 2 + .95), H * .6, 0); gy.rotation.z = e * 1.0; TENT.g.add(gy); }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, L + .1, 5), mat('#d8d0bc')); ridge.rotation.z = Math.PI / 2; ridge.position.y = H; TENT.g.add(ridge);
  const skiM = mat('#7a4a28'); for (let k = 0; k < 6; k++) box(L + .6, .03, .08, skiM, 0, .02, -W / 2 + .2 + k * .34, TENT.g, false);
  // a snow wall heaped on the uphill side, and snow banked along the hem
  const bank = new THREE.Mesh(new THREE.CylinderGeometry(.5, .7, L + 1.4, 10, 1, false, 0, Math.PI), snowM); bank.rotation.z = Math.PI / 2; bank.position.set(0, .05, -W / 2 - .55); TENT.g.add(bank); }
// inside: the torch light that makes the canvas glow, and a dark interior box seen through the gaps
const HALO = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffb060', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); HALO.scale.set(9, 5, 1); HALO.position.set(0, .8, .6); HALO.visible = false; TENT.g.add(HALO);
TENT.lamp = new THREE.PointLight('#ffc070', 0, 6, 1.5); TENT.lamp.position.set(-.6, .7, -.1); TENT.g.add(TENT.lamp);
const inner = new THREE.Mesh(new THREE.BoxGeometry(TENT.L - .1, TENT.H * .9, TENT.W * .4), new THREE.MeshStandardMaterial({ color: '#3a2a1a', emissive: '#ffb060', emissiveIntensity: 0, side: THREE.BackSide })); inner.position.set(0, TENT.H * .42, -.25); TENT.g.add(inner);
// the snow that buries it in the "found" state: drifts over the uphill wall and the ends
const DRIFT = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), snowM); DRIFT.scale.set(TENT.L * .62, .8, 1.4); DRIFT.position.set(0, 0, -.6); DRIFT.visible = false; TENT.g.add(DRIFT);
// cuts in front-wall uv (0..1 along the ridge, 0 hem .. 1 ridge): the hook's long slash, and two more found later
const CUTS = [{ x0: .42, y0: .86, x1: .47, y1: .14 }, { x0: .62, y0: .8, x1: .6, y1: .3 }, { x0: .27, y0: .74, x1: .3, y1: .36 }];
let cutKey = '';
function drawCuts(st, shd = 0) {
  const key = JSON.stringify(st) + shd; if (key === cutKey) return; cutKey = key;
  const x = frontC.getContext('2d'); x.drawImage(baseC, 0, 0, CUTW, CUTH); const a = alphaC.getContext('2d'); a.fillStyle = '#fff'; a.fillRect(0, 0, 256, 128);
  // the shadow of the one inside holding the knife, thrown on the lit canvas by the torch behind them: head, shoulders, the arm to the blade
  if (shd > 0 && st[0]) { const C0 = CUTS[0], k = Math.min(1, st[0].k), tx = lerp(C0.x0, C0.x1, k) * CUTW, ty = (1 - lerp(C0.y0, C0.y1, k)) * CUTH, hx = C0.x0 * CUTW + 190, hy = 150;
    x.save(); x.filter = 'blur(9px)'; x.fillStyle = `rgba(60,26,6,${.7 * shd})`; x.strokeStyle = x.fillStyle; x.lineCap = 'round';
    // a hooded head, shoulders, the arm reaching to the blade; the body sinks into the dark at the hem
    x.beginPath(); x.ellipse(hx, hy + 40, 36, 42, .1, 0, TAU); x.fill();
    x.beginPath(); x.moveTo(hx - 80, CUTH); x.lineTo(hx - 74, hy + 120); x.quadraticCurveTo(hx - 60, hy + 82, hx, hy + 80); x.quadraticCurveTo(hx + 62, hy + 82, hx + 74, hy + 120); x.lineTo(hx + 80, CUTH); x.closePath(); x.fill();
    x.lineWidth = 28; x.beginPath(); x.moveTo(hx - 56, hy + 110); x.quadraticCurveTo((hx + tx) / 2 + 10, (hy + ty) / 2 + 80, tx + 14, ty + 6); x.stroke(); x.restore(); }
  st.forEach((c, i) => { const C2 = CUTS[i]; if (!c || c.k <= 0) return; const k = Math.min(1, c.k), ex = lerp(C2.x0, C2.x1, k), ey = lerp(C2.y0, C2.y1, k);
    // the slit as a dark line (the hole is cut from the top down); frayed threads at the edges
    const X0 = C2.x0 * CUTW, Y0 = (1 - C2.y0) * CUTH, X1 = ex * CUTW, Y1 = (1 - ey) * CUTH;
    x.strokeStyle = '#120c08'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(X0, Y0); x.lineTo(X1, Y1); x.stroke();
    x.strokeStyle = 'rgba(240,228,200,.8)'; x.lineWidth = 1.5; const n = Math.floor(Math.hypot(X1 - X0, Y1 - Y0) / 10); for (let j = 0; j < n; j++) { const u = j / n, px = lerp(X0, X1, u), py = lerp(Y0, Y1, u), s = j % 2 ? 1 : -1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + s * 7, py + 2); x.stroke(); }
    // the gap: a lens-shaped hole that widens as the canvas is pulled apart
    const op = Math.max(c.open || 0, c.k < 1 ? .12 : 0); if (op > 0) { const ax = alphaC.width, ay = alphaC.height; a.fillStyle = '#000'; a.beginPath(); const mx = (C2.x0 + ex) / 2 * ax, my = (1 - (C2.y0 + ey) / 2) * ay, half = Math.hypot((ex - C2.x0) * ax, (ey - C2.y0) * ay) / 2, ang = Math.atan2(-(ey - C2.y0) * ay, (ex - C2.x0) * ax);
      a.save(); a.translate(mx, my); a.rotate(ang); a.beginPath(); a.moveTo(-half, 0); a.quadraticCurveTo(0, -op * 16, half, 0); a.quadraticCurveTo(0, op * 16, -half, 0); a.fill(); a.restore(); } });
  frontT.needsUpdate = true; alphaT.needsUpdate = true;
}
drawCuts([]);
// the knife: a steel blade (point out of the canvas) with a short wooden grip, riding the tip of cut 0
const knifeC = P.cv(256, 64), kx = knifeC.getContext('2d'); kx.lineJoin = 'round'; kx.strokeStyle = '#141414'; kx.lineWidth = 4; kx.fillStyle = '#c8ccd2'; kx.beginPath(); kx.moveTo(6, 30); kx.lineTo(170, 18); kx.lineTo(170, 44); kx.quadraticCurveTo(80, 44, 6, 30); kx.fill(); kx.stroke(); kx.fillStyle = '#eef2f6'; kx.fillRect(30, 26, 120, 4); kx.fillStyle = '#6a4024'; kx.fillRect(170, 16, 80, 32); kx.strokeRect(170, 16, 80, 32);
const KNIFE = new THREE.Mesh(new THREE.PlaneGeometry(.34, .085), new THREE.MeshStandardMaterial({ map: tex(knifeC), transparent: true, alphaTest: .1, side: THREE.DoubleSide, roughness: .35, metalness: .6 })); KNIFE.visible = false; FRONT.mm.add(KNIFE);
// hands pushing out through the gap (two mittened hands, as cards), for the moment after the slash
const handC = P.cv(128, 128), hx2 = handC.getContext('2d'); hx2.fillStyle = '#5a3a2a'; hx2.strokeStyle = '#141010'; hx2.lineWidth = 6; hx2.beginPath(); hx2.ellipse(64, 70, 40, 48, 0, 0, TAU); hx2.fill(); hx2.stroke(); hx2.beginPath(); hx2.ellipse(26, 52, 14, 22, -.5, 0, TAU); hx2.fill(); hx2.stroke();
const HANDS = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.18, .18), new THREE.MeshStandardMaterial({ map: tex(handC), transparent: true, alphaTest: .1, side: THREE.DoubleSide })); m.visible = false; FRONT.mm.add(m); return m; });
const uvToWall = (u, q) => { const { L, W, H } = TENT; return v((u - .5) * L, (q - .5) * Math.hypot(W / 2, H), .02); };
// tent state: cut = [{k, open}, ...] per slit; glow 0..1 (torch inside); knife = slit index the blade rides (or -1); hands 0..1; found 0..1
function tentSet(o = {}) {
  const st = o.cut || []; drawCuts(st.map(c => c && { k: +(+c.k).toFixed(3), open: +(+(c.open || 0)).toFixed(2) }), +(o.shadow || 0).toFixed(2));
  const gl = o.glow || 0; frontM.emissiveIntensity = canvasM.emissiveIntensity = gl * 1.7; HALO.visible = gl > 0; HALO.material.opacity = gl * .55; TENT.lamp.intensity = gl * 3.2; inner.material.emissiveIntensity = gl * 3.0; inner.material.color.set(gl > 0 ? '#ffd090' : '#3a2a1a');
  KNIFE.visible = o.knife != null && o.knife >= 0 && st[o.knife]?.k > 0 && st[o.knife].k < 1.02;
  if (KNIFE.visible) { const C2 = CUTS[o.knife], k = Math.min(1, st[o.knife].k), p = uvToWall(lerp(C2.x0, C2.x1, k), lerp(C2.y0, C2.y1, k)); KNIFE.position.copy(p).add(v(.12, .02, .05)); KNIFE.rotation.set(0, 0, -1.3 + (o.wob || 0)); KNIFE.scale.setScalar(1.7); }
  HANDS.forEach((h, i) => { h.visible = (o.hands || 0) > 0; if (h.visible) { const C2 = CUTS[0], p = uvToWall(lerp(C2.x0, C2.x1, .45 + i * .2), lerp(C2.y0, C2.y1, .45 + i * .2)); h.position.copy(p).add(v((i ? 1 : -1) * .1 * o.hands, 0, .05 + .2 * o.hands)); h.rotation.set(0, 0, i ? -.6 : .6); } });
  const f = o.found || 0; DRIFT.visible = f > 0; DRIFT.scale.set(TENT.L * .62, .2 + .7 * f, 1.4); FRONT.hold.scale.set(1, 1 - .28 * f, 1); BACK.hold.scale.set(1, 1 - .55 * f, 1);
  TENT.g.rotation.z = f * .03;
}
// ---------- the trails: each a line of prints down the slope (sock prints, a single boot, bare feet), pressed into the snow ----------
function printC(kind) {   // seen from above, toe up: a soft-edged hollow with a crisp rim; a sock is a blunt oval, a bare foot has toes, a boot a sole and heel
  const n = 256, c = P.cv(n, n), x = c.getContext('2d');
  const shape = () => { x.beginPath(); if (kind === 'boot') { x.roundRect(78, 28, 100, 130, 40); x.roundRect(86, 164, 84, 66, 26); } else if (kind === 'bare') { x.ellipse(128, 132, 44, 84, 0, 0, TAU); } else { x.ellipse(128, 128, 48, 98, 0, 0, TAU); } };
  x.filter = 'blur(7px)'; x.fillStyle = 'rgba(70,90,140,.35)'; shape(); x.fill(); x.filter = 'none';
  shape(); const g = x.createLinearGradient(0, 30, 0, 236); g.addColorStop(0, '#3a4672'); g.addColorStop(.6, '#566a9a'); g.addColorStop(1, '#7a8ebc'); x.fillStyle = g; x.fill();
  if (kind === 'bare') for (const [tx, ty, r] of [[96, 46, 15], [122, 36, 12], [144, 38, 10], [162, 46, 9], [176, 58, 8]]) { x.beginPath(); x.ellipse(tx, ty, r, r * 1.2, 0, 0, TAU); x.fill(); }
  if (kind === 'boot') { x.strokeStyle = 'rgba(30,36,60,.6)'; x.lineWidth = 4; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(86, 46 + k * 20); x.lineTo(170, 46 + k * 20); x.stroke(); } }
  x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, kind === 'bare' ? 88 : 100, -.4, .9); x.stroke();
  x.strokeStyle = 'rgba(20,24,40,.85)'; x.lineWidth = 4; shape(); x.stroke(); return c;
}
const PM = {}; for (const k of ['sock', 'bare', 'boot']) PM[k] = new THREE.MeshStandardMaterial({ map: tex(printC(k)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: .9 });
const PG = new THREE.PlaneGeometry(.15, .27);
const TRAILS = [];
// trail i: from the tent's front down to the forest edge near the pine, wandering a little; kinds cycle by the trail's own pattern
function trail(seed, x0, x1, kinds) {
  const R = mulberry(seed), T = { list: [], g: new THREE.Group() }; scene.add(T.g);
  const steps = 330; let x = x0, z = 1.6, side = 1;
  for (let k = 0; k < steps; k++) { const u = k / steps; const tx = lerp(x0, x1, u) + Math.sin(u * 9 + seed) * 1.2; x = lerp(x, tx, .2); z += .28 + R() * .04; if (z > 92) break;
    const kind = kinds[k % kinds.length], p = v(x + side * .11, groundH(x + side * .11, z) + .015, z), n = groundN(p.x, p.z);
    const m = new THREE.Mesh(PG, PM[kind]); m.renderOrder = 2; m.position.copy(p); m.quaternion.setFromUnitVectors(v(0, 0, 1), n); m.rotateZ(Math.PI + (R() - .5) * .25 + side * .08); m.scale.setScalar(.95 + R() * .1); T.g.add(m); T.list.push({ m, z }); side = -side; }
  T.show = (zmax = 999) => { T.g.visible = true; T.list.forEach(P2 => P2.m.visible = P2.z <= zmax); }; T.hide = () => { T.g.visible = false; };
  TRAILS.push(T); return T;
}
const K = [['sock'], ['sock', 'sock', 'bare', 'sock'], ['boot', 'sock'], ['bare'], ['sock'], ['sock', 'bare'], ['sock'], ['bare', 'sock'], ['sock']];
K.forEach((kinds, i) => trail(1959 + i * 11, -1.4 + i * .36, 2.4 + i * .5, kinds));
const TRIO = new THREE.Group(); scene.add(TRIO); TRIO.visible = false;
['sock', 'boot', 'bare'].forEach((k, i) => { const x = -2.65 + (i % 2) * .14, z = 20.55 + i * .5, p = v(x, groundH(x, z) + .016, z); const m = new THREE.Mesh(PG, PM[k]); m.renderOrder = 2; m.position.copy(p); m.quaternion.setFromUnitVectors(v(0, 0, 1), groundN(x, z)); m.rotateZ(Math.PI + (i - 1) * .12); m.scale.setScalar(1.25); TRIO.add(m); });
TRIO.at = i => { const x = -2.65 + (i % 2) * .14, z = 20.55 + i * .5; return v(x, groundH(x, z), z); };
// ---------- the avalanche: a slab of snow that breaks off above the tent and slides down over it (for "an avalanche") ----------
const SLAB = new THREE.Mesh(new THREE.BoxGeometry(14, .7, 6, 20, 1, 8), snowM); SLAB.castShadow = true; SLAB.visible = false; scene.add(SLAB);
const SLABP = [...Array(14)].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, color: '#f0f4fa', transparent: true, depthWrite: false, opacity: 0 })); sp.visible = false; scene.add(sp); return sp; });
function slabSet(k) { SLAB.visible = k > .45;   // the slab itself only once the powder cloud runs ahead of it
  SLABP.forEach(s => s.visible = false); if (k <= 0) return; const z = lerp(-16, -1.5, k), x = 0; SLAB.position.set(x, groundH(x, z) + .5, z); SLAB.rotation.x = Math.atan(.33);
  SLABP.forEach((s, i) => { const R = mulberry(i + 5); s.visible = true; s.position.set(x - 7 + R() * 14, groundH(x, z + 3) + .4 + R() * 1.2, z + 3 + R()); s.scale.setScalar(2 + R() * 3.5 * k); s.material.opacity = .85 * Math.min(1, k * 3); }); }
// ---------- the investigator's office in Ivdel, 1959 (far off in the world at x = 400): a desk under a green lamp, the case files ----------
const OFF = { g: new THREE.Group(), x: 400, z: 0 }; OFF.g.position.set(OFF.x, 0, OFF.z); scene.add(OFF.g);
{ const o = OFF.g, wallC = P.cv(512, 512), wx = wallC.getContext('2d'); wx.fillStyle = '#d8d0b4'; wx.fillRect(0, 0, 512, 512); wx.fillStyle = '#5a7a62'; wx.fillRect(0, 300, 512, 212); wx.fillStyle = '#3a5040'; wx.fillRect(0, 296, 512, 8); grainLite(wx, 512, 512, 3);
  const R = mulberry(5); for (let i = 0; i < 40; i++) { wx.fillStyle = `rgba(90,80,60,${R() * .06})`; wx.fillRect(R() * 512, R() * 512, 30 + R() * 80, 20 + R() * 60); }
  const wallM = new THREE.MeshStandardMaterial({ map: tex(wallC, [3, 1]), roughness: .95 });
  const floorM = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 31, '#5a3e28', ['#4a3220', '#6a4a30', '#3a2818'], .4, 900, 10), [6, 6]), roughness: .9 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), floorM); fl.rotation.x = -Math.PI / 2; o.add(fl);
  for (const [px, pz, ry] of [[0, -3, 0], [-4, 0, Math.PI / 2], [4, 0, -Math.PI / 2]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.2), wallM); w.position.set(px, 1.6, pz); w.rotation.y = ry; o.add(w); }
  // a window on the back wall: night, snow on the sill
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), new THREE.MeshBasicMaterial({ color: '#16213a' })); win.position.set(-1.8, 1.8, -2.99); o.add(win);
  for (const [w2, h2, px, py] of [[1.24, .08, -1.8, 2.45], [1.24, .08, -1.8, 1.15], [.08, 1.36, -2.4, 1.8], [.08, 1.36, -1.2, 1.8], [.05, 1.3, -1.8, 1.8], [1.1, .05, -1.8, 1.9]]) box(w2, h2, .06, mat('#e8e0cc'), px, py, -2.96, o, false);
  // a map of the northern Urals pinned to the wall
  const mapC = P.cv(512, 384), mx = mapC.getContext('2d'); mx.fillStyle = '#e8dcc0'; mx.fillRect(0, 0, 512, 384); mx.strokeStyle = 'rgba(120,90,60,.5)'; mx.lineWidth = 2; for (let k = 0; k < 14; k++) { mx.beginPath(); const R2 = mulberry(k + 60); let y = 20 + k * 26; mx.moveTo(0, y); for (let xx = 0; xx <= 512; xx += 32) mx.lineTo(xx, y + Math.sin(xx * .02 + k) * 14 + R2() * 6); mx.stroke(); }
  mx.strokeStyle = '#3a6a9a'; mx.lineWidth = 4; mx.beginPath(); mx.moveTo(60, 380); mx.bezierCurveTo(140, 260, 120, 160, 230, 90); mx.stroke(); mx.strokeStyle = '#b3261e'; mx.lineWidth = 5; mx.setLineDash([10, 8]); mx.beginPath(); mx.moveTo(420, 360); mx.bezierCurveTo(380, 260, 330, 230, 300, 150); mx.stroke(); mx.setLineDash([]);
  mx.fillStyle = '#b3261e'; mx.beginPath(); mx.arc(300, 150, 10, 0, TAU); mx.fill(); mx.strokeStyle = '#2a2018'; mx.lineWidth = 6; mx.strokeRect(3, 3, 506, 378);
  const mp = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.05), new THREE.MeshStandardMaterial({ map: tex(mapC), roughness: .9 })); mp.position.set(1.1, 1.95, -2.98); o.add(mp);
  // the desk
  const deskM = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 33, '#5a3a22', ['#4a2e1a', '#6a4428', '#3a2414'], .35, 600, 18), [2, 1]), roughness: .7 });
  box(2.4, .06, 1.2, deskM, 0, .78, -.6, o); for (const [px, pz] of [[-1.1, -.1], [1.1, -.1], [-1.1, -1.1], [1.1, -1.1]]) box(.07, .78, .07, deskM, px, .39, pz, o);
  const felt2 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .8), mat('#2e5a3a')); felt2.rotation.x = -Math.PI / 2; felt2.position.set(0, .815, -.55); o.add(felt2);
  // the green banker's lamp, lit
  const lampM = new THREE.MeshStandardMaterial({ color: '#1e6a3a', roughness: .3, metalness: .2, emissive: '#2a8a4a', emissiveIntensity: .15, side: THREE.DoubleSide });
  const sh2 = new THREE.Mesh(new THREE.CylinderGeometry(.08, .22, .14, 16, 1, true, 0, Math.PI), lampM); sh2.rotation.set(-Math.PI / 2, 0, Math.PI / 2); sh2.position.set(-.75, 1.22, -.85); o.add(sh2);
  box(.03, .4, .03, mat('#b89a5a', { metalness: .7, roughness: .3 }), -.75, 1.0, -.9, o); box(.22, .03, .14, mat('#b89a5a', { metalness: .7, roughness: .3 }), -.75, .82, -.9, o);
  OFF.lamp = new THREE.PointLight('#ffe0a8', 3.2, 4, 1.4); OFF.lamp.position.set(-.7, 1.12, -.75); o.add(OFF.lamp);
  const bulb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffe0a0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .6 })); bulb.scale.setScalar(.25); bulb.position.set(-.75, 1.14, -.8); o.add(bulb);
  // a black telephone, a typewriter, a pile of tied case files, an ashtray
  box(.22, .08, .18, mat('#141416', { roughness: .3 }), .85, .85, -.95, o); const hs = new THREE.Mesh(new THREE.CapsuleGeometry(.03, .2, 4, 8), mat('#141416', { roughness: .3 })); hs.rotation.z = Math.PI / 2; hs.position.set(.85, .93, -.95); o.add(hs);
  box(.42, .12, .3, mat('#1e2024', { roughness: .4, metalness: .3 }), .7, .87, -.45, o); box(.4, .05, .08, mat('#d8d0bc'), .7, .97, -.56, o);
  const fileM = mat('#b89a6a'); for (let k = 0; k < 4; k++) box(.38, .04, .27, fileM, -1.0 + (k % 2) * .02, .84 + k * .045, -.4, o);
}
// the case folder: kraft card with string ties, its cover lettered; opens to the forensic page
function pageC() { const c = P.cv(768, 1024), x = c.getContext('2d'), R = mulberry(9); x.fillStyle = '#f2ecdc'; x.fillRect(0, 0, 768, 1024); grainLite(x, 768, 1024, 4);
  x.fillStyle = '#1e1a16'; x.font = 'bold 34px "Courier New", monospace'; x.textAlign = 'center'; x.fillText('ACT OF FORENSIC EXAMINATION', 384, 80); x.font = '24px "Courier New", monospace'; x.fillText('Ivdel, May 1959', 384, 120);
  x.fillStyle = 'rgba(30,26,22,.55)'; for (let k = 0; k < 9; k++) x.fillRect(70, 160 + k * 26, 200 + R() * 420, 9);
  // a rib cage, outline only, red pencil marks where it was broken
  x.strokeStyle = '#2a2420'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(230, 430); x.lineTo(230, 720); x.stroke();
  for (let k = 0; k < 7; k++) for (const sg of [-1, 1]) { const y = 450 + k * 38; x.beginPath(); x.moveTo(230, y); x.bezierCurveTo(230 + sg * 110, y - 20, 230 + sg * 150, y + 30, 230 + sg * 120, y + 60); x.stroke(); }
  x.strokeStyle = '#c42a1e'; x.lineWidth = 7; for (const [cx, cy] of [[310, 500], [326, 540], [150, 580], [312, 620]]) { x.beginPath(); x.moveTo(cx - 18, cy - 14); x.lineTo(cx + 18, cy + 14); x.moveTo(cx + 18, cy - 14); x.lineTo(cx - 18, cy + 14); x.stroke(); }
  // a skull, side view outline, a red crack line
  x.strokeStyle = '#2a2420'; x.lineWidth = 6; x.beginPath(); x.ellipse(560, 540, 120, 105, 0, Math.PI * .95, Math.PI * 2.15); x.lineTo(640, 640); x.lineTo(600, 680); x.lineTo(520, 680); x.lineTo(470, 620); x.stroke();
  x.beginPath(); x.ellipse(600, 570, 26, 22, 0, 0, TAU); x.stroke();
  x.strokeStyle = '#c42a1e'; x.lineWidth = 7; x.beginPath(); x.moveTo(500, 450); x.lineTo(530, 490); x.lineTo(515, 520); x.lineTo(548, 560); x.lineTo(538, 590); x.stroke();
  x.fillStyle = 'rgba(30,26,22,.55)'; for (let k = 0; k < 8; k++) x.fillRect(70, 770 + k * 26, 220 + R() * 400, 9);
  x.fillStyle = '#1e1a16'; x.font = 'italic 30px serif'; x.textAlign = 'left'; x.fillText('B. Vozrozhdenny', 440, 990); return c; }
const PAGE = new THREE.Mesh(new THREE.PlaneGeometry(.42, .56), new THREE.MeshStandardMaterial({ map: tex(pageC()), roughness: .9 })); PAGE.rotation.set(-Math.PI / 2, 0, .06); PAGE.position.set(OFF.x + .1, .823, -.5); scene.add(PAGE);
function coverC() { const c = P.cv(768, 1024), x = c.getContext('2d'); x.fillStyle = '#c8a878'; x.fillRect(0, 0, 768, 1024); grainLite(x, 768, 1024, 6);
  x.strokeStyle = '#3a2a18'; x.lineWidth = 6; x.strokeRect(70, 120, 628, 300); x.fillStyle = '#2a1e12'; x.textAlign = 'center'; x.font = 'bold 96px "Courier New", monospace'; x.fillText('ДЕЛО', 384, 250); x.font = 'bold 44px "Courier New", monospace'; x.fillText('CASE FILE', 384, 320); x.font = '34px "Courier New", monospace'; x.fillText('Kholat Syakhl  1959', 384, 380);
  x.fillStyle = '#e8dcc0'; x.fillRect(370, 0, 28, 1024); return c; }
const COVER = new THREE.Mesh(new THREE.PlaneGeometry(.44, .58), new THREE.MeshStandardMaterial({ map: tex(coverC()), roughness: .9 })); COVER.rotation.set(-Math.PI / 2, 0, .06); COVER.position.set(OFF.x + .1, .826, -.5); scene.add(COVER);
// the sweater laid flat on the desk and the Geiger counter over it: a grey box with a dial, its needle, a probe on a cable
function sweaterC() { const c = P.cv(512, 512), x = c.getContext('2d'); x.fillStyle = '#5a6a7a'; x.beginPath(); x.moveTo(140, 60); x.lineTo(372, 60); x.lineTo(500, 200); x.lineTo(440, 250); x.lineTo(380, 200); x.lineTo(384, 500); x.lineTo(128, 500); x.lineTo(132, 200); x.lineTo(72, 250); x.lineTo(12, 200); x.closePath(); x.fill();
  x.save(); x.clip(); x.strokeStyle = 'rgba(0,0,0,.2)'; x.lineWidth = 4; for (let fx = 10; fx < 512; fx += 20) { x.beginPath(); for (let yy = 50; yy < 510; yy += 16) { x.moveTo(fx - 5, yy); x.lineTo(fx, yy + 8); x.lineTo(fx + 5, yy); } x.stroke(); }
  x.fillStyle = '#efe8d6'; x.fillRect(0, 150, 512, 60); x.fillStyle = '#7a1a1a'; for (let k = 0; k < 22; k++) { const cx = 12 + k * 24; x.beginPath(); x.moveTo(cx, 156); x.lineTo(cx + 10, 180); x.lineTo(cx, 204); x.lineTo(cx - 10, 180); x.closePath(); x.fill(); } x.restore();
  x.strokeStyle = '#141010'; x.lineWidth = 6; x.beginPath(); x.moveTo(140, 60); x.lineTo(372, 60); x.lineTo(500, 200); x.lineTo(440, 250); x.lineTo(380, 200); x.lineTo(384, 500); x.lineTo(128, 500); x.lineTo(132, 200); x.lineTo(72, 250); x.lineTo(12, 200); x.closePath(); x.stroke(); return c; }
const SWEATER = new THREE.Mesh(new THREE.PlaneGeometry(.7, .7), new THREE.MeshStandardMaterial({ map: tex(sweaterC()), transparent: true, alphaTest: .1, roughness: 1 })); SWEATER.rotation.set(-Math.PI / 2, 0, -.15); SWEATER.position.set(OFF.x - .25, .822, -.45); scene.add(SWEATER);
const GEIGER = new THREE.Group(); GEIGER.position.set(OFF.x + .3, .82, -.55); scene.add(GEIGER);
{ box(.3, .14, .2, mat('#6a6e64', { roughness: .5, metalness: .3 }), 0, .07, 0, GEIGER); const dialC = P.cv(256, 256), dx = dialC.getContext('2d'); dx.fillStyle = '#f0ead8'; dx.beginPath(); dx.arc(128, 150, 120, Math.PI, TAU); dx.fill(); dx.strokeStyle = '#1a1612'; dx.lineWidth = 4; for (let k = 0; k <= 10; k++) { const a = Math.PI + k / 10 * Math.PI; dx.beginPath(); dx.moveTo(128 + Math.cos(a) * 110, 150 + Math.sin(a) * 110); dx.lineTo(128 + Math.cos(a) * (k % 5 ? 96 : 86), 150 + Math.sin(a) * (k % 5 ? 96 : 86)); dx.stroke(); }
  dx.fillStyle = '#b3261e'; dx.beginPath(); dx.arc(128, 150, 112, Math.PI * 1.75, TAU); dx.arc(128, 150, 96, TAU, Math.PI * 1.75, true); dx.fill(); dx.fillStyle = '#1a1612'; dx.font = 'bold 26px sans-serif'; dx.textAlign = 'center'; dx.fillText('мР/ч', 128, 210);
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(.16, .16), new THREE.MeshStandardMaterial({ map: tex(dialC), roughness: .5 })); dial.rotation.x = -Math.PI / 2; dial.position.set(-.04, .142, 0); GEIGER.add(dial);
  GEIGER.needle = new THREE.Mesh(new THREE.PlaneGeometry(.075, .006), mat('#1a1612')); GEIGER.needle.geometry.translate(.0375, 0, 0); GEIGER.needle.rotation.x = -Math.PI / 2; GEIGER.needle.position.set(-.04, .145, .018); GEIGER.add(GEIGER.needle);
  const probe = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .26, 10), mat('#3a3a3e', { metalness: .5, roughness: .4 })); probe.rotation.z = Math.PI / 2; probe.position.set(-.42, .03, .14); GEIGER.add(probe); GEIGER.probe = probe;
  const cab = new THREE.Mesh(new THREE.TorusGeometry(.14, .008, 6, 20, Math.PI), mat('#141414')); cab.rotation.x = -Math.PI / 2; cab.position.set(-.2, .02, .08); GEIGER.add(cab); }
function officeSet(o = {}) { COVER.visible = !o.open; PAGE.visible = !!o.open; SWEATER.visible = GEIGER.visible = !!o.geiger; GEIGER.needle.rotation.y = -(Math.PI - (o.needle || 0) * Math.PI * .9); if (GEIGER.probe) GEIGER.probe.position.x = -.42 + (o.probe || 0) * .1; }
officeSet({});
// ---------- views (the film's hand script usually takes over the camera) ----------
const T0 = v(0, .8, 0);
const views = {
  tent_night: { desc: 'Night on the bare slope: the hikers\' tent close, its canvas lit from inside by a torch. A knife slashes the downhill wall from inside. A perfect hook.', mood: 'night', snow: .6,
    cam: u => [v(lerp(1.4, .9, u), 1.15, lerp(4.2, 3.6, u)), v(-.2, .8, 0), 44], frame(t, u) { tentSet({ cut: [{ k: u, open: 0 }], glow: 1, knife: 0 }); } },
  slope_night: { desc: 'High on the dark slope above the tent, looking down the mountain toward the black forest far below.', mood: 'night', snow: .5,
    cam: u => [v(-3, lerp(6, 6.6, u), -9), v(2, -14, 40), 50], frame(t, u) { tentSet({ glow: .4 }); } },
  slope_wide: { desc: 'The whole bare slope by day: the small tent, the trails of footprints running down to the forest edge.', mood: 'grey',
    cam: u => [v(lerp(-22, -18, u), lerp(10, 8, u), lerp(-14, -8, u)), v(4, -16, 50), 44], frame(t, u) { tentSet({ found: 1, cut: [{ k: 1, open: 1 }, { k: 1, open: .8 }, { k: 1, open: .7 }] }); TRAILS.forEach(T => T.show()); } },
  tent_found: { desc: 'Grey daylight, weeks later: the tent half buried in snow and sagging, its downhill wall slashed open in three places.', mood: 'grey',
    cam: u => [v(lerp(2.4, 1.8, u), 1.3, lerp(5.2, 4.4, u)), v(0, .5, 0), 44], spots: { a: [2.6, 2.6], b: [-2.2, 2.4] }, frame(t, u) { tentSet({ found: 1, cut: [{ k: 1, open: 1 }, { k: 1, open: .8 }, { k: 1, open: .7 }] }); } },
  prints: { desc: 'Low over the footprints in the snow running downhill: sock prints, a single boot, bare feet.', mood: 'grey',
    cam: u => [v(.6, groundH(.6, 12) + .9, lerp(9, 13, u)), v(1.2, groundH(1.2, 18) + .1, lerp(15, 19, u)), 44], frame(t, u) { TRAILS.forEach(T => T.show()); } },
  pine: { desc: 'The forest edge below: a tall pine, its lower branches broken off up to five metres, a burnt-out fire at its foot.', mood: 'grey',
    cam: u => [v(PINE.x + lerp(5, 4.2, u), PINE.y + 1.8, PINE.z - lerp(7, 6, u)), v(PINE.x, PINE.y + lerp(1.6, 3, u), PINE.z), 46], frame(t, u) { fireSet(t, 0, .5); } },
  ravine: { desc: 'Down in the forest: a stream ravine deep in snow, black water in open holes under the snow banks.', mood: 'grey',
    cam: u => [v(lerp(-8, -5, u), groundH(-6, RAV.z) + 2.6, RAV.z - 6), v(lerp(-2, 1, u), groundH(0, RAV.z) + .3, RAV.z), 46] },
  office: { desc: 'The investigator\'s office in 1959: a desk under a green lamp, the tied case file, a typewriter and a telephone, a map of the Urals on the wall.', mood: 'room', lit: true,
    cam: u => [v(OFF.x + lerp(.2, .1, u), 1.55, lerp(.5, .3, u)), v(OFF.x, .85, -.55), 44], frame(t, u) { officeSet({}); } },
  forest_edge: { desc: 'Night at the edge of the forest: dark firs, snow blowing, a faint glow of embers at the foot of the pine.', mood: 'night', snow: .8,
    cam: u => [v(PINE.x - 4, PINE.y + 1.6, PINE.z - lerp(9, 8, u)), v(PINE.x, PINE.y + 1.4, PINE.z), 46], frame(t, u) { fireSet(t, .8, .4); } },
};
return { group: G, views, ground: groundH, groundN, TENT, PINE, FIRE, RAV, TRAILS,
  TRIO, tent: tentSet, fire: fireSet, slab: slabSet, office: officeSet, OFF, GEIGER, PAGE, COVER,
  reset(t, sh) { tentSet({}); fireSet(t, 0, 0); slabSet(0); officeSet({}); TRAILS.forEach(T => T.hide()); TRIO.visible = false; },
  lights() {}, marks: {} };
}
