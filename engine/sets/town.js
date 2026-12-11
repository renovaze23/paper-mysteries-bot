// Set: a town of any period before cars, from the Middle Ages to the 1900s. A cobbled street between two rows of houses
// (half-timbered plaster, or brick with opts.era = 'victorian'), a narrow alley off it, a house door and a lit upstairs window,
// a market square with a well, the rooftops; past the last houses a dirt road runs out between fields and fences to the edge
// of a dark wood, with a path into the trees. Lanterns on posts and on walls light it at night.
import { THREE, P, mulberry, TAU, tex, v, lerp, box, mat, cardFlat, noiseCanvas, plankTex, lamp, winM, windowsGlow } from '../core.js';
export const desc = 'A town or village street of any age before cars (medieval to 1900s): cobbled street between rows of houses, a dark narrow alley, a house front door, a lit upstairs window, a market square with a well, rooftops; outside town a dirt road through fields to the edge of a dark forest and a path into the trees. For murders in streets and alleys, chases, riders on the road, searches in the woods.';
export const opts = { era: '"medieval" (half-timbered, default) or "victorian" (brick, gas lamps)', sign: 'text on an inn sign (optional)' };

// ---------- textures ----------
function plasterC(seed, base, timber) {
  const c = noiseCanvas(512, seed, base, ['#d8ccb0', '#b8aa8a', '#e8dcc0', '#a89a7a'], .25, 700, 22), x = c.getContext('2d'), R = mulberry(seed + 1);
  if (timber) { x.fillStyle = timber; x.strokeStyle = '#1e1915'; x.lineWidth = 3;
    const beam = (x0, y0, x1, y1, w = 22) => { const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0); x.save(); x.translate(x0, y0); x.rotate(a); x.fillRect(0, -w / 2, l, w); x.strokeRect(0, -w / 2, l, w); x.restore(); };
    for (const y of [10, 250, 500]) beam(0, y, 512, y); for (const xx of [10, 256, 500]) beam(xx, 0, xx, 512);
    beam(20, 250, 246, 20); beam(266, 20, 492, 250); beam(20, 500, 246, 262); beam(266, 262, 492, 500); }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(60,50,40,${.08 * R()})`; x.fillRect(R() * 512, R() * 512, 2 + R() * 3, 30 + R() * 90); }
  return c;
}
function brickC(seed, base) {
  const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#4a3a30'; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 24; r++) for (let k = -1; k < 9; k++) { const bx = k * 64 + (r % 2) * 32, by = r * 21.3; x.fillStyle = base; x.globalAlpha = .75 + R() * .25; x.fillRect(bx + 2, by + 2, 60, 17); }
  x.globalAlpha = 1; for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(20,15,10,${.12 * R()})`; x.fillRect(R() * 512, R() * 512, 3, 40 + R() * 120); } return c;
}
function cobbleC(seed) {
  const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#3a3630'; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) for (let k = 0; k < 12; k++) { const cx = k * 44 + (r % 2) * 22 + (R() - .5) * 6, cy = r * 32 + 16; x.fillStyle = ['#6a645a', '#5a554c', '#7a7468', '#4e4a44'][Math.floor(R() * 4)];
    x.beginPath(); x.ellipse(cx, cy, 19 + R() * 3, 13 + R() * 2, (R() - .5) * .3, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,240,.12)'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx - 2, cy - 3, 12, 6, 0, 3.4, 5.6); x.stroke(); }
  return c;
}
function roofC(seed, base) {
  const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 18; r++) for (let k = -1; k < 14; k++) { const bx = k * 40 + (r % 2) * 20, by = r * 28.4; x.fillStyle = `rgba(0,0,0,${.15 + R() * .2})`; x.fillRect(bx, by + 22, 38, 6); x.fillStyle = `rgba(255,230,200,${.05 * R()})`; x.fillRect(bx + 2, by, 34, 10); }
  return c;
}
function treeC(seed, pine) {
  const c = P.cv(400, 800), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = '#2a1e16'; x.beginPath(); x.moveTo(186, 800); x.lineTo(194, 380); x.lineTo(206, 380); x.lineTo(216, 800); x.fill(); x.strokeStyle = '#120e0a'; x.lineWidth = 4; x.stroke();
  if (pine) { for (let i = 0; i < 6; i++) { const y = 120 + i * 95, w = 70 + i * 26; P.card(x, P.cutPoly([[200, y - 110], [200 + w, y + 40], [200 - w, y + 40]], seed + i, 3, 3), ['#1e3a2a', '#24442e', '#1a3224'][i % 3], { lw: 5 }); } }
  else { for (let i = 0; i < 7; i++) { const cx = 200 + (R() - .5) * 180, cy = 170 + R() * 300, r = 70 + R() * 60; P.card(x, P.cutEllipse(cx, cy, r, r * .85, seed + i, 24, .05), ['#2e4a2a', '#385a30', '#26402a'][i % 3], { lw: 5 }); } }
  return c;
}
function wellC() {
  const c = P.cv(300, 300), x = c.getContext('2d'); P.card(x, P.cutPoly([[30, 300], [30, 150], [270, 150], [270, 300]], 3, 3, 2), '#7a7266', { lw: 6 });
  x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3; for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) x.strokeRect(30 + k * 48 + (r % 2) * 24, 150 + r * 30, 48, 30);
  P.card(x, P.cutPoly([[40, 150], [50, 20], [62, 20], [56, 150]], 4, 2, 1), '#4a3424', { lw: 4 }); P.card(x, P.cutPoly([[244, 150], [238, 20], [250, 20], [260, 150]], 5, 2, 1), '#4a3424', { lw: 4 });
  P.card(x, P.cutPoly([[20, 30], [150, -10], [280, 30], [270, 50], [150, 14], [30, 50]], 6, 3, 1), '#5a2a22', { lw: 4 }); return c;
}

export function build(E) {
const G = new THREE.Group(); E.scene.add(G);
const O = E.opts || {}, vic = O.era === 'victorian', R = mulberry(7);
const cobM = new THREE.MeshStandardMaterial({ map: tex(cobbleC(11), [8, 60]), roughness: .9 });
const grassM = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(512, 21, '#3e5228', ['#2e4020', '#4e6232', '#5a5a30', '#344a24'], .4, 2500, 18), [30, 30]), roughness: 1 });
const dirtM = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(512, 23, '#6a5a40', ['#5a4a32', '#7a6a4c', '#4a3c2a'], .45, 1800, 14), [2, 30]), roughness: 1 });
const ground = (w, d, x, z, m) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); g.rotation.x = -Math.PI / 2; g.position.set(x, 0, z); g.receiveShadow = true; G.add(g); return g; };
ground(80, 110, 0, -42, cobM);                  // the town, z +12 .. -97
ground(200, 200, 0, -197, grassM);              // fields and wood beyond
ground(3.2, 120, 0, -157, dirtM).position.y = .01;   // the road out
// ---------- houses ----------
const walls = vic ? ['#9a4a3a', '#8a5a44', '#7a4232'].map((b, i) => new THREE.MeshStandardMaterial({ map: tex(brickC(31 + i, b), [2, 2]), roughness: .95 }))
  : ['#e0d4b6', '#d8c49c', '#cfc2a8', '#e4d8c0'].map((b, i) => new THREE.MeshStandardMaterial({ map: tex(plasterC(31 + i, b, i % 2 ? '#3a2a1e' : '#4a3424'), [1, 1]), roughness: .95 }));
const roofs = ['#5a3a2e', '#4a4a50', '#6a4030'].map((b, i) => new THREE.MeshStandardMaterial({ map: tex(roofC(41 + i, b), [2, 2]), roughness: .9 }));
const doorM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#4a2e1c', 51, 5)), roughness: .9 });
const frameM2 = mat('#2a1e16');
function house(x, z, w, h, d, side, i) {   // side: +1 = on the right of the street (its front faces -x), -1 = on the left
  const g = new THREE.Group(); g.position.set(x, 0, z); G.add(g);
  box(d, h, w, walls[i % walls.length], 0, h / 2, 0, g);
  // pitched roof along z
  const sh = new THREE.Shape(); sh.moveTo(-d / 2 - .3, 0); sh.lineTo(0, 1.6 + d * .12); sh.lineTo(d / 2 + .3, 0); sh.closePath();
  const rf = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: w + .3, bevelEnabled: false }), roofs[i % roofs.length]); rf.position.set(0, h, -w / 2 - .15); rf.castShadow = rf.receiveShadow = true; g.add(rf);
  box(.5, 1.4, .5, walls[(i + 1) % walls.length], d * .2 * side, h + 1.3, w * .25, g);
  const fx = -side * (d / 2 + .02);   // the street face
  // door, windows (glow at night)
  box(.08, 2.0, 1.0, doorM, fx, 1.0, -w * .2, g); box(.1, .12, 1.2, frameM2, fx, 2.06, -w * .2, g);
  for (const [wy, wz] of [[1.5, w * .22], [h - 1.3, -w * .22], [h - 1.3, w * .22]]) { box(.06, .9, .7, winM, fx, wy, wz, g, false); box(.1, 1.0, .1, frameM2, fx, wy, wz, g, false); box(.1, .1, .8, frameM2, fx, wy, wz, g, false); }
  return g;
}
const SW = 2.6;   // half the street's width
const HOUSES = [];
for (const side of [-1, 1]) { let z = 8; let i = side > 0 ? 0 : 2;
  while (z > -60) { const w = 5 + R() * 2.5, h = 5.2 + R() * 2.4, d = 6;
    if (side < 0 && z - w < -11 && z > -17) { z = -17.2; continue; }   // leave the alley mouth open
    HOUSES.push(house(side * (SW + d / 2), z - w / 2, w, h, d, side, i++)); z -= w + .05; } }
// the alley: two high walls running off to the left at z = -14
const alleyM = walls[1];
box(14, 6.5, .4, alleyM, -SW - 7, 3.25, -12.6, G); box(14, 6.5, .4, alleyM, -SW - 7, 3.25, -15.6, G); box(.4, 6.5, 3.4, alleyM, -SW - 14, 3.25, -14.1, G);
for (let k = 0; k < 6; k++) { const c = box(.5 + R() * .3, .5 + R() * .3, .5, new THREE.MeshStandardMaterial({ map: tex(plankTex('#6a4a2a', 60 + k, 4)), roughness: .95 }), -SW - 3 - k * 1.9, .3, k % 2 ? -12.95 : -15.25, G); c.rotation.y = R(); }
// the square: houses round three sides, a well in the middle
for (const [x, z, ry, i] of [[-14, -86, 0, 0], [14, -86, 0, 1], [0, -96, Math.PI / 2, 2], [-8, -96, Math.PI / 2, 3], [8, -96, Math.PI / 2, 1]]) { const hg = house(x, z, 7, 6.5, 6, 1, i); hg.rotation.y = ry; }
const well = cardFlat(wellC(), 2.2, 2.2, v(0, 0, -82), G); well.castShadow = true;
const wellB = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, .9, 18), new THREE.MeshStandardMaterial({ color: '#7a7266', roughness: 1 })); wellB.position.set(0, .45, -82.3); wellB.castShadow = true; G.add(wellB);
// market stalls (day)
const awnM = ['#b3261e', '#e8dcc0', '#2a5a7a'].map(c => mat(c));
for (const [x, z, k] of [[-6, -78, 0], [6, -80, 1], [-5, -88, 2]]) { const sg = new THREE.Group(); sg.position.set(x, 0, z); G.add(sg); box(2.2, .9, 1, doorM, 0, .45, 0, sg); for (const sx of [-1, 1]) box(.08, 2.2, .08, frameM2, sx * 1.05, 1.1, .45, sg); const aw = box(2.4, .06, 1.4, awnM[k], 0, 2.2, .1, sg); aw.rotation.x = -.15; }
if (O.sign) { const c = P.cv(512, 200), x = c.getContext('2d'); P.card(x, P.cutPoly([[10, 10], [502, 10], [502, 190], [10, 190]], 9, 3, 2), '#5a3a22', { lw: 6 }); x.fillStyle = '#e8c45a'; x.font = '70px "IM Fell English"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(O.sign).slice(0, 18), 256, 104);
  const sg = cardFlat(c, 1.6, .62, v(SW + .1, 3.0, -6), G); sg.rotation.y = -Math.PI / 2; }
// ---------- lights: lantern posts along the street, one on the alley wall, round the square, at the wood ----------
const post = (x, z, h = 2.8) => { box(.12, h, .12, frameM2, x, h / 2, z, G); box(.6, .08, .08, frameM2, x + Math.sign(-x || 1) * .25, h - .1, z, G); lamp(v(x + Math.sign(-x || 1) * .5, h - .35, z), G, vic ? 9 : 6); };
post(SW - .3, -3); post(-SW + .3, -9.5); post(SW - .3, -22); post(-SW + .3, -36); post(SW - .3, -50);
lamp(v(-SW - 5.5, 2.4, -12.95), G, 5, true);
post(-3.5, -74); post(3.5, -90);
// ---------- outside town: fences, fields, the wood ----------
for (let z = -100; z > -150; z -= 2.4) for (const sx of [-1, 1]) { box(.1, 1.0, .1, frameM2, sx * 2.4, .5, z, G); box(.06, .08, 2.4, frameM2, sx * 2.4, .8, z - 1.2, G); box(.06, .08, 2.4, frameM2, sx * 2.4, .45, z - 1.2, G); }
const TC = [0, 1, 2, 3, 4, 5].map(i => treeC(300 + i, i % 2 === 0));
for (let i = 0; i < 140; i++) { const z = -150 - R() * 90, x = (R() - .5) * 90; if (Math.abs(x) < 2.2 && z > -232) continue; const hgt = 7 + R() * 5; const m = cardFlat(TC[i % TC.length], hgt * .5, hgt, v(x, 0, z), G); m.rotation.y = (R() - .5) * .6; m.castShadow = true; }
for (let i = 0; i < 30; i++) { const z = -105 - R() * 40, x = (R() < .5 ? -1 : 1) * (6 + R() * 30); const hgt = 5 + R() * 3; cardFlat(TC[(i + 1) % TC.length], hgt * .5, hgt, v(x, 0, z), G).rotation.y = (R() - .5) * .6; }
post(-1.8, -147, 2.4);
// a horse-drawn carriage waiting at the side of the street (a closed coach: black body, red wheels, brass lamps, the shafts down)
const coach = new THREE.Group(); coach.position.set(1.45, 0, -10.2); G.add(coach);
{ const bodyM = mat('#1a1a22', { roughness: .5 }), trimM = mat('#c9a35a', { metalness: .6, roughness: .4 }), wheelM = mat('#7a1e18', { roughness: .7 }), winC = mat('#e8c878', { emissive: '#ffb050', emissiveIntensity: .7 });
  box(1.3, 1.25, 2.0, bodyM, 0, 1.35, 0, coach); box(1.42, .1, 2.12, trimM, 0, 2.0, 0, coach); box(1.2, .12, 1.7, bodyM, 0, 2.1, 0, coach);
  box(1.1, .35, .5, bodyM, 0, .95, 1.25, coach); box(.9, .5, .5, bodyM, 0, 1.35, 1.25, coach);   // the driver's box at the front
  for (const sx of [-1, 1]) { box(.02, .5, .6, winC, sx * .66, 1.6, -.15, coach, false); box(.03, .9, .08, trimM, sx * .66, 1.4, .45, coach, false);
    for (const [wz, wr] of [[-.75, .55], [.8, .42]]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(wr, .055, 6, 20), wheelM); wh.rotation.y = Math.PI / 2; wh.position.set(sx * .78, wr, wz); wh.castShadow = true; coach.add(wh);
      for (let k = 0; k < 6; k++) { const sp = box(.03, wr * 2, .03, wheelM, sx * .78, wr, wz, coach, false); sp.rotation.x = k * Math.PI / 6; } } }
  for (const sx of [-1, 1]) { const sh = box(.06, .06, 2.4, mat('#3a2616'), sx * .4, .55, 2.6, coach); sh.rotation.x = .18; lamp(v(sx * .7, 1.9, .95), coach, 3); box(.12, .2, .12, trimM, sx * .7, 1.9, .95, coach, false); }
}
// the town seen from the road: the houses stand at the end of it
// ---------- views ----------
const views = {
  street_night: { desc: 'Night in a cobbled street between old houses, lanterns lit, windows glowing, a closed carriage (coach) waiting at the side. People stand in the street (spots a-c); someone can walk or run down it (spot path, or spot a with "to": "c").', mood: 'night', lit: true,
    cam: u => [v(lerp(1.3, 1.0, u), 1.7, lerp(4.2, 2.6, u)), v(-.2, 1.35, -12), 42], spots: { a: [-.7, -3.2], b: [.9, -4.4], c: [-.2, -7.5], far: [0, -14] },
    path: u => [lerp(.4, -.3, u), 0, lerp(-13, -2.6, u)] },
  carriage: { desc: 'Close by the carriage (a closed horse-drawn coach) waiting in the street at night: someone beside it or walking round it (spot a, or spot a with "to": "b"), a driver or a second person (spot b).', mood: 'night', lit: true,
    cam: u => [v(lerp(-2.0, -1.6, u), 1.9, lerp(-3.4, -4.2, u)), v(1.0, 1.2, -10.4), 42], spots: { a: [-.2, -8.6], b: [.3, -11.6] },
    path: u => [lerp(.25, .3, u), 0, lerp(-8.6, -12.0, u)] },
  street_day: { desc: 'Daytime in the same cobbled street: people going about (spots a-c), a crowd can gather.', mood: 'day',
    cam: u => [v(lerp(-1.2, -.9, u), 1.75, lerp(4.4, 2.8, u)), v(.3, 1.5, -14), 44], spots: { a: [-.6, -3.6], b: [1.0, -4.6], c: [0, -7.8], far: [.2, -14] },
    path: u => [lerp(-.4, .4, u), 0, lerp(-14, -2.8, u)] },
  alley_night: { desc: 'A dark narrow alley at night, one lantern on the wall, crates: the place for an ambush or a body found at dawn. People at spots a, b (a victim can lie on spot a).', mood: 'night', lit: true,
    cam: u => [v(lerp(-2.6, -3.2, u), 1.6, lerp(-14.4, -14.2, u)), v(-11, 1.05, -14.1), 44], spots: { a: [-6.6, -14.4], b: [-8.2, -13.7], c: [-5.2, -13.6] },
    path: u => [lerp(-11.5, -4.2, u), 0, -14.1] },
  doorway: { desc: 'At a house front door on the street: one or two people at the door (knocking, arriving, leaving). Day or night.', mood: 'night', lit: true,
    cam: u => [v(lerp(-.6, -.2, u), 1.6, lerp(-6.0, -6.4, u)), v(SW + .2, 1.3, -8.6), 40], spots: { a: [SW - .6, -8.0], b: [SW - 1.3, -7.0] } },
  window_night: { desc: 'Night: looking up at a lit upstairs window from the street; someone watches from below (spot a). Good for "a light in the window" or "seen through the window".', mood: 'night', lit: true,
    cam: u => [v(-1.6, lerp(1.0, 1.25, u), lerp(-19.5, -20.4, u)), v(SW + .1, lerp(3.6, 3.9, u), -24.5), 46], spots: { a: [.6, -22.5] } },
  rooftops: { desc: 'High over the rooftops and chimneys of the town at dusk: the establishing shot for a town or a city.', mood: 'dusk', lit: true,
    cam: u => [v(lerp(9, 7, u), lerp(16, 14.5, u), lerp(10, 6, u)), v(0, 2, -34), 44] },
  square_day: { desc: 'The market square by day: a stone well, market stalls, people gathered (spots a-d). For crowds, rumours, public announcements.', mood: 'day',
    cam: u => [v(lerp(3.4, 2.8, u), 2.3, lerp(-69.5, -71, u)), v(-.4, 1.2, -83), 44], spots: { a: [-1.4, -78.6], b: [1.2, -78.2], c: [-.2, -77.2], d: [2.0, -79.4] } },
  square_night: { desc: 'The same square at night, lanterns lit, empty or with a few figures (spots a-c).', mood: 'night', lit: true,
    cam: u => [v(lerp(3.4, 2.8, u), 2.3, lerp(-69.5, -71, u)), v(-.4, 1.2, -83), 44], spots: { a: [-1.4, -78.6], b: [1.2, -78.2], c: [-.2, -77.2] } },
  road_out: { desc: 'A dirt road out of town between fences and fields, the wood ahead. A rider gallops or a traveller walks along it (spot path), or people stand by the road (spots a, b).', mood: 'dusk',
    cam: u => [v(lerp(1.5, 1.2, u), 1.5, lerp(-108, -111, u)), v(-.4, 1.3, -135), 42], spots: { a: [-.7, -118], b: [.9, -120] },
    path: u => [lerp(-.3, .4, u), 0, lerp(-138, -116, u)] },
  forest_edge: { desc: 'Night at the edge of a dark wood, one lantern on a post: searchers with lanterns (spots a, b), or something waiting in the trees.', mood: 'night', lit: true,
    cam: u => [v(lerp(2.2, 1.6, u), 1.6, lerp(-135, -137, u)), v(-.2, 1.6, -152), 44], spots: { a: [-.9, -144.5], b: [.9, -145.5], c: [0, -148] } },
  forest_path: { desc: 'A path deep in the wood among tall dark trees, fog between the trunks: someone walks or runs along it (spot path) or stands on it (spot a).', mood: 'fog',
    cam: u => [v(lerp(.6, .3, u), 1.6, lerp(-161, -163, u)), v(0, 1.4, -180), 44], spots: { a: [0, -169], b: [.8, -171] },
    path: u => [lerp(.3, -.2, u), 0, lerp(-178, -166, u)] },
};
return { group: G, views, ground: () => 0, coach,
  reset() {},
  lights(t, on) { windowsGlow(on ? 1 : 0); },
  marks: {} };
}
