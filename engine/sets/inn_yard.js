// Set: a coaching inn's yard at night (any age of horse travel, 1600s-1890s). Cobbles; the inn itself on the right with lit
// windows, its door and a painted sign; the stable block across the back with big plank doors and a hayloft; a woodshed and
// an outhouse on the left; the arched gateway to the street; a closed coach turned across the yard with a team of two horses
// in the shafts, their breath steaming; lantern posts and a wall lamp. Made for Benjamin Bathurst (Perleberg, 1809).
import { THREE, P, mulberry, TAU, tex, v, lerp, box, mat, cardFlat, cardMesh, noiseCanvas, plankTex, lamp, winM, windowsGlow } from '../core.js';
import { makeAnimal } from '../animals.js';
export const desc = 'A coaching inn yard at night: cobbles, the inn with lit windows, its door and painted sign, the stable block with plank doors and a hayloft, a woodshed and an outhouse, an arched gateway, a closed coach with two horses in harness, steaming breath, lanterns.';
export const opts = { sign: 'the inn name on its sign (default "The White Swan")', team: 'false to leave the horses out' };

function plasterC(seed, base, timber) {
  const c = noiseCanvas(512, seed, base, ['#d8ccb0', '#b8aa8a', '#e8dcc0', '#a89a7a'], .25, 700, 22), x = c.getContext('2d'), R = mulberry(seed + 1);
  x.fillStyle = timber; x.strokeStyle = '#1e1915'; x.lineWidth = 3;
  const beam = (x0, y0, x1, y1, w = 22) => { const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0); x.save(); x.translate(x0, y0); x.rotate(a); x.fillRect(0, -w / 2, l, w); x.strokeRect(0, -w / 2, l, w); x.restore(); };
  for (const y of [10, 250, 500]) beam(0, y, 512, y); for (const xx of [10, 256, 500]) beam(xx, 0, xx, 512);
  beam(20, 250, 246, 20); beam(266, 20, 492, 250); beam(20, 500, 246, 262); beam(266, 262, 492, 500);
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(60,50,40,${.08 * R()})`; x.fillRect(R() * 512, R() * 512, 2 + R() * 3, 30 + R() * 90); }
  return c;
}
function cobbleC(seed) {
  const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#34302a'; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) for (let k = 0; k < 12; k++) { const cx = k * 44 + (r % 2) * 22 + (R() - .5) * 6, cy = r * 32 + 16; x.fillStyle = ['#6a645a', '#5a554c', '#7a7468', '#4e4a44'][Math.floor(R() * 4)];
    x.beginPath(); x.ellipse(cx, cy, 19 + R() * 3, 13 + R() * 2, (R() - .5) * .3, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,240,.12)'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx - 2, cy - 3, 12, 6, 0, 3.4, 5.6); x.stroke(); }
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(40,30,20,${.25 * R()})`; x.beginPath(); x.ellipse(R() * 512, R() * 512, 6 + R() * 30, 4 + R() * 14, R() * 3, 0, TAU); x.fill(); }   // straw and muck
  return c;
}
function roofC(seed, base) {
  const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 18; r++) for (let k = -1; k < 14; k++) { const bx = k * 40 + (r % 2) * 20, by = r * 28.4; x.fillStyle = `rgba(0,0,0,${.15 + R() * .2})`; x.fillRect(bx, by + 22, 38, 6); x.fillStyle = `rgba(255,230,200,${.05 * R()})`; x.fillRect(bx + 2, by, 34, 10); }
  return c;
}
// the inn sign: a white swan on a dark green board, the name in gold
function signC(name) {
  const c = P.cv(512, 400), x = c.getContext('2d');
  P.card(x, P.cutPoly([[12, 12], [500, 12], [500, 388], [12, 388]], 21, 3, 2), '#1e3a2c', { lw: 7 });
  x.strokeStyle = '#c9a35a'; x.lineWidth = 6; x.strokeRect(34, 34, 444, 332);
  // the swan: body, neck curve, head and orange bill
  x.fillStyle = '#f4f0e4'; x.strokeStyle = '#1a1410'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(150, 250); x.bezierCurveTo(170, 300, 330, 310, 370, 250); x.bezierCurveTo(390, 220, 360, 200, 330, 215); x.bezierCurveTo(300, 230, 260, 225, 240, 215);
  x.bezierCurveTo(225, 170, 225, 120, 250, 100); x.bezierCurveTo(265, 88, 285, 95, 282, 112); x.bezierCurveTo(262, 115, 250, 150, 262, 205); x.bezierCurveTo(230, 200, 175, 205, 150, 250); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#e8862a'; x.beginPath(); x.moveTo(280, 104); x.lineTo(310, 114); x.lineTo(281, 118); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#1a1410'; x.beginPath(); x.arc(266, 106, 4, 0, TAU); x.fill();
  x.fillStyle = '#e8c45a'; x.font = '54px "IM Fell English"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(name).slice(0, 16), 256, 340);
  return c;
}
function firewoodC(seed) {   // the end of a stack of split logs
  const c = P.cv(512, 300), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#1e140c'; x.fillRect(0, 0, 512, 300);
  for (let r = 0; r < 7; r++) for (let k = 0; k < 12; k++) { const cx = k * 44 + (r % 2) * 22 + (R() - .5) * 8, cy = 280 - r * 40, rr = 17 + R() * 6;
    x.fillStyle = ['#b88a5a', '#a87a4a', '#c89a6a'][Math.floor(R() * 3)]; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, rr, R() * 6, R() * 6 + 4.5); x.closePath(); x.fill();
    x.strokeStyle = '#5a3a20'; x.lineWidth = 2; x.stroke(); x.beginPath(); x.arc(cx, cy, rr * .5, 0, TAU); x.stroke(); }
  return c;
}

export function build(E) {
const G = new THREE.Group(); E.scene.add(G);
const O = E.opts || {}, R = mulberry(17);
const cobM = new THREE.MeshStandardMaterial({ map: tex(cobbleC(13), [10, 10]), roughness: .88 });
const g0 = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), cobM); g0.rotation.x = -Math.PI / 2; g0.position.set(0, 0, -6); g0.receiveShadow = true; G.add(g0);
const walls = ['#e0d4b6', '#d8c49c', '#cfc2a8'].map((b, i) => new THREE.MeshStandardMaterial({ map: tex(plasterC(61 + i, b, i % 2 ? '#3a2a1e' : '#4a3424'), [1, 1]), roughness: .95 }));
const roofM = new THREE.MeshStandardMaterial({ map: tex(roofC(71, '#5a3a2e'), [3, 3]), roughness: .9 });
const doorM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#4a2e1c', 51, 5)), roughness: .9 });
const stableDoorM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#3a2618', 53, 7)), roughness: .95 });
const frameM = mat('#2a1e16'), darkM = mat('#0c0907');
const roof = (x, z, w, d, h, alongX, parent = G) => {   // a pitched roof; ridge along x (alongX) or along z
  const sh = new THREE.Shape(); const s = alongX ? d : w; sh.moveTo(-s / 2 - .35, 0); sh.lineTo(0, 1.4 + s * .14); sh.lineTo(s / 2 + .35, 0); sh.closePath();
  const L = (alongX ? w : d) + .4, m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false }), roofM); m.castShadow = m.receiveShadow = true;
  if (alongX) { m.rotation.y = Math.PI / 2; m.position.set(x - L / 2, h, z); } else m.position.set(x, h, z - L / 2); parent.add(m); return m; };
const win = (x, y, z, ry, w = .7, h = .9) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g); box(w, h, .06, winM, 0, 0, 0, g, false); box(w + .1, .1, .1, frameM, 0, 0, .02, g, false); box(.1, h + .1, .1, frameM, 0, 0, .02, g, false); box(w + .2, .08, .14, frameM, 0, -h / 2 - .05, .04, g, false); return g; };

// ---------- the inn: the right side of the yard, its face at x = 5, facing the yard (-x) ----------
box(6, 6.4, 16, walls[0], 8, 3.2, -6, G); roof(8, -6, 6, 16, 6.4, false);
box(.5, 1.6, .5, walls[1], 9.2, 7.6, -9, G);   // chimney
box(.1, 2.1, 1.1, doorM, 4.98, 1.05, -1, G); box(.14, .14, 1.4, frameM, 4.96, 2.15, -1, G); box(.14, .12, 1.5, frameM, 4.96, .06, -1, G);   // the inn door
for (const z of [-3.6, -7.5, -11.2]) win(4.97, 1.6, z, -Math.PI / 2);
for (const z of [1.2, -1, -3.6, -7.5, -11.2]) win(4.97, 4.4, z, -Math.PI / 2, .7, 1.0);
// the sign on an iron bracket over the door
box(1.3, .06, .06, mat('#1a1410', { metalness: .4 }), 4.4, 3.35, .2, G);
const sign = new THREE.Group(); sign.position.set(3.95, 3.3, .2); G.add(sign);
{ const sc = signC(O.sign || 'White Swan'); cardFlat(sc, 1.1, .86, v(0, -.45, .012), sign, { side: THREE.FrontSide }); const bk = cardFlat(sc, 1.1, .86, v(0, -.45, -.012), sign, { side: THREE.FrontSide }); bk.rotation.y = Math.PI; }   // painted both sides
const lampDoor = lamp(v(4.6, 2.55, -2.1), G, 6, true);

// ---------- the stable block across the back, face at z = -14, facing the yard (+z) ----------
box(18, 4.6, 5, walls[1], -2, 2.3, -16.5, G); roof(-2, -16.5, 18, 5, 4.6, true);
for (const x of [-6.5, -2.2, 2.1]) { box(2.2, 2.7, .1, stableDoorM, x, 1.35, -13.96, G); box(2.4, .14, .16, frameM, x, 2.75, -13.92, G); box(.12, 2.7, .14, frameM, x - 1.12, 1.35, -13.92, G); box(.12, 2.7, .14, frameM, x + 1.12, 1.35, -13.92, G);
  const zz = box(.08, 2.6, .06, frameM, x, 1.35, -13.9, G); zz.rotation.z = .9; }
box(1.2, 1.0, .1, stableDoorM, -2.2, 3.6, -13.96, G);   // hayloft door
box(.14, .14, 1.4, frameM, -2.2, 4.25, -13.3, G);   // hoist beam
// a stable door left ajar, a dark gap: where a man could be dragged
const ajar = new THREE.Group(); ajar.position.set(-7.6, 0, -13.9); G.add(ajar); box(1.1, 2.6, .08, stableDoorM, .55, 1.3, 0, ajar).position.x = .55; ajar.rotation.y = .75;
box(1.1, 2.6, .1, darkM, -6.5 + .55, 1.3, -14.0, G);

// ---------- the left side: the arched gateway, the woodshed, the outhouse ----------
box(5, 5.6, 9, walls[2], -11.5, 2.8, -6, G); roof(-11.5, -6, 5, 9, 5.6, false);   // the house on the gate side
// the gateway at the back-left corner, an arch through to the dark street
const arch = new THREE.Group(); arch.position.set(-9.4, 0, -12.6); G.add(arch);
box(.7, 4.2, .8, walls[1], -1.7, 2.1, 0, arch); box(.7, 4.2, .8, walls[1], 1.7, 2.1, 0, arch); box(4.1, 1.0, .8, walls[1], 0, 4.4, 0, arch);
{ const a = new THREE.Mesh(new THREE.TorusGeometry(1.35, .2, 6, 18, Math.PI), frameM); a.position.set(0, 3.1, .42); arch.add(a); }
box(3.0, 3.1, .1, darkM, 0, 1.55, -.5, arch);
// the woodshed: an open lean-to with split logs stacked inside
const shed = new THREE.Group(); shed.position.set(-7.2, 0, -6.2); G.add(shed);
box(.12, 2.6, .12, frameM, 1.4, 1.3, 1.4, shed); box(.12, 2.6, .12, frameM, 1.4, 1.3, -1.4, shed); box(.1, 3.0, 3.0, doorM, -1.4, 1.5, 0, shed);
{ const rf = box(3.2, .1, 3.2, roofM, 0, 2.75, 0, shed); rf.rotation.z = -.18; }
{ const fw = cardFlat(firewoodC(9), 2.4, 1.4, v(0, 0, 0), shed); fw.rotation.y = Math.PI / 2; fw.position.set(-.6, 0, 0); box(1.4, 1.4, 2.6, mat('#3a2614'), -1.0, .7, 0, shed); }
// the outhouse: a plank privy, a crescent moon in the door
const privy = new THREE.Group(); privy.position.set(-7.4, 0, -1.6); G.add(privy);
box(1.3, 2.3, 1.3, doorM, 0, 1.15, 0, privy); { const rf = box(1.6, .1, 1.6, roofM, 0, 2.38, 0, privy); rf.rotation.z = -.15; }
const privyDoor = new THREE.Group(); privyDoor.position.set(.66, 0, .55); privy.add(privyDoor);
box(.06, 2.0, 1.05, stableDoorM, 0, 1.05, -.52, privyDoor);
{ const mc = P.cv(128, 128), x = mc.getContext('2d'); x.fillStyle = '#0a0806'; x.beginPath(); x.arc(64, 64, 40, 0, TAU); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(84, 54, 36, 0, TAU); x.fill();
  const m = cardFlat(mc, .32, .32, v(.04, 1.65, -.52), privyDoor); m.rotation.y = Math.PI / 2; }
// odds and ends: a water trough, barrels, a hay heap
box(1.8, .6, .6, doorM, 3.6, .3, -12.6, G);
for (const [x, z] of [[4.4, -4.4], [4.3, -5.2]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.32, .28, .9, 14), doorM); b.position.set(x, .45, z); b.castShadow = true; G.add(b); }
{ const hay = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, TAU, 0, Math.PI / 2), mat('#b8944a')); hay.scale.set(1.3, .7, 1.0); hay.position.set(-4.6, 0, -12.6); hay.castShadow = true; G.add(hay); }

// ---------- the coach, turned across the yard (heading -x), and its team ----------
const coach = new THREE.Group(); coach.position.set(1.2, 0, -6.6); coach.rotation.y = -Math.PI / 2; G.add(coach);
{ const bodyM = mat('#c8962e', { roughness: .5 }), topM = mat('#1a1a1e', { roughness: .5 }), trimM = mat('#c9a35a', { metalness: .6, roughness: .4 }), wheelM = mat('#7a1e18', { roughness: .7 }), winC = mat('#e8c878', { emissive: '#ffb050', emissiveIntensity: .5 });
  box(1.3, 1.25, 2.0, bodyM, 0, 1.35, 0, coach); box(1.42, .1, 2.12, topM, 0, 2.0, 0, coach); box(1.2, .12, 1.7, topM, 0, 2.1, 0, coach); box(1.34, .06, 2.04, topM, 0, .74, 0, coach);
  box(1.1, .35, .5, bodyM, 0, .95, 1.25, coach); box(.9, .5, .5, bodyM, 0, 1.35, 1.25, coach);
  box(.9, .3, .5, mat('#3a2a1a'), 0, 2.3, -.4, coach);   // luggage on the roof
  for (const sx of [-1, 1]) { box(.02, .5, .6, winC, sx * .66, 1.6, -.15, coach, false); box(.03, .9, .08, trimM, sx * .66, 1.4, .45, coach, false);
    for (const [wz, wr] of [[-.75, .55], [.8, .42]]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(wr, .055, 6, 20), wheelM); wh.rotation.y = Math.PI / 2; wh.position.set(sx * .78, wr, wz); wh.castShadow = true; coach.add(wh);
      for (let k = 0; k < 6; k++) { const sp = box(.03, wr * 2, .03, wheelM, sx * .78, wr, wz, coach, false); sp.rotation.x = k * Math.PI / 6; } } }
  for (const sx of [-1, 1]) { const sh = box(.06, .06, 2.6, mat('#3a2616'), sx * .4, .85, 2.7, coach); sh.rotation.x = .05; box(.12, .2, .12, trimM, sx * .7, 1.9, .95, coach, false); }
  lamp(v(.7, 1.9, .95), coach, 3); }
const team = O.team === false ? [] : [['#a8a296', '#4a4640', 3, -6.15], ['#7a4a28', '#1a120c', 9, -7.05]].map(([col, mane, seed, z]) => {
  const r = makeAnimal(THREE, cardMesh, P, { kind: 'horse', col, mane, seed, saddle: false }); r.root.position.set(-1.95, 0, z); r.root.rotation.y = Math.PI; G.add(r.root); r.z0 = z; return r; });
// breath in the cold
const puffT = (() => { const c = P.cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const breath = team.length ? [...Array(10)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, opacity: 0, color: '#dfe6ee' })); G.add(s); return s; }) : [];
const HEAD = { x: -3.35, y: 1.45 };   // about where the horses' muzzles are

// ---------- lights ----------
const post = (x, z) => { box(.12, 2.8, .12, frameM, x, 1.4, z, G); box(.6, .08, .08, frameM, x + .25, 2.7, z, G); return lamp(v(x + .5, 2.45, z), G, 7, true); };
post(-5.2, -4.4); post(2.8, -11.6);
lamp(v(-9.4, 3.4, -12.0), G, 4);   // over the gateway

// ---------- views ----------
const views = {
  yard_wide: { desc: 'The whole inn yard at night from a high corner: the coach and team, the inn door, the stable, the woodshed and outhouse, the gateway.', mood: 'night', lit: true,
    cam: u => [v(lerp(6.6, 5.8, u), lerp(5.4, 5.0, u), lerp(5.4, 4.6, u)), v(-1.6, .8, -7.2), 46], spots: { a: [3.6, -1.2], b: [0, -3.2], c: [-3.2, -4.6], door: [4.4, -1.0] } },
  yard_front: { desc: 'Low in the yard facing the coach and team side-on: someone walks toward the horses (spot a to b).', mood: 'night', lit: true,
    cam: u => [v(lerp(-.6, -.9, u), 1.55, lerp(1.6, 1.0, u)), v(-1.8, 1.2, -6.2), 40], spots: { a: [1.6, -2.6], b: [-3.2, -5.4], heads: [-3.9, -5.4], behind: [-3.2, -8.0] } },
  far_side: { desc: 'The far side of the coach and team, by the stable: the gap at the horses\' heads where someone should come round.', mood: 'night', lit: true,
    cam: u => [v(lerp(-.9, -1.1, u), 1.5, lerp(-11.4, -11.0, u)), v(-3.4, 1.15, -6.0), 38], spots: { a: [-3.4, -8.0] } },
  inn_door: { desc: 'At the inn door from the yard: the door, the wall lamp and the swan sign. Someone comes out (spot a) or stands guard (a, b).', mood: 'night', lit: true,
    cam: u => [v(lerp(1.4, 1.7, u), 1.55, lerp(2.6, 2.2, u)), v(4.6, 1.6, -.8), 40], spots: { a: [4.2, -1.0], b: [4.1, .6] } },
  sign: { desc: 'Close under the swinging inn sign at night.', mood: 'night', lit: true,
    cam: u => [v(lerp(2.2, 2.4, u), lerp(2.3, 2.45, u), lerp(2.4, 2.1, u)), v(3.95, 2.9, .2), 34], spots: {} },
  woodshed: { desc: 'The woodshed and the outhouse at night: a lantern, the stacked logs, the privy door with its moon.', mood: 'night', lit: true,
    cam: u => [v(lerp(-3.4, -3.7, u), 1.5, lerp(-1.0, -1.6, u)), v(-7.4, 1.0, -4.0), 42], spots: { a: [-5.6, -3.6] } },
  stable_doors: { desc: 'The stable block across the back of the yard: plank doors, one ajar onto darkness.', mood: 'night', lit: true,
    cam: u => [v(lerp(-3.2, -3.6, u), 1.6, lerp(-6.6, -7.4, u)), v(-6.6, 1.3, -14), 42], spots: { a: [-5.4, -11.6] } },
};
return { group: G, views, ground: () => 0, coach, team, sign, privyDoor, ajar, HEAD,
  reset() {},
  frame(t) {
    team.forEach((H, k) => { H.rest(); H.gait(t * 2, 0, Math.floor((t + k * .37) * 12) / 12); H.root.position.set(-1.95 + k * .25, 0, H.z0); });
    breath.forEach((b, i) => { const k = i % 2, ph = ((t * .5 + i * .21) % 1); b.position.set(HEAD.x - .2 + k * .25 - ph * .5, HEAD.y + ph * .35, team[k].z0 + .05); b.scale.setScalar(.16 + ph * .5); b.material.opacity = .32 * Math.sin(Math.PI * ph); });
    sign.rotation.x = Math.sin(t * 1.3) * .06;
  },
  lights(t, on) { windowsGlow(on ? 1 : 0); },
  marks: {} };
}
