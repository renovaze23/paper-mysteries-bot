// Set: a farm or coaching-inn yard of any age before cars. Inside a timber stable (stalls, hay, a lantern, a dug-up patch of the
// floor where something was found), and outside at night: the big barn with its doors, a wooden outhouse with a crescent moon
// cut in its door, the farmyard with a fence, a hay cart and the dark trees behind.
import { THREE, P, mulberry, TAU, tex, v, lerp, box, mat, cardFlat, noiseCanvas, plankTex, strawTex, lamp, glowT } from '../core.js';
export const desc = 'A farm or coaching-inn yard (any age before cars): inside a timber stable with stalls, hay and a lantern; a dug-up patch of the stable floor (bones or a body found under it); outside at night the barn and its big doors, a wooden outhouse (privy), the farmyard with a fence and a hay cart.';
export const opts = {};

function boardC(seed, base) {   // weathered vertical boards
  const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) { x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,230,200'},${.04 + R() * .1})`; x.fillRect(i * 32, 0, 32, 512); x.fillStyle = 'rgba(20,12,6,.55)'; x.fillRect(i * 32, 0, 3, 512);
    for (let k = 0; k < 3; k++) { x.fillStyle = 'rgba(20,12,6,.18)'; x.beginPath(); x.ellipse(i * 32 + 16, R() * 512, 4, 9, 0, 0, TAU); x.fill(); } }
  return c;
}
function hayC(seed) {
  const c = P.cv(256, 256), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#c8a24a'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) { x.strokeStyle = ['#e0bc5a', '#a8822e', '#d8b050', '#8a6a24'][Math.floor(R() * 4)]; x.lineWidth = 2; const a = R() * 256, b = R() * 256, an = (R() - .5) * .8; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(an) * 26, b + Math.sin(an) * 26); x.stroke(); }
  return c;
}
function treeC(seed) {
  const c = P.cv(400, 800), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = '#2a1e16'; x.fillRect(190, 380, 22, 420);
  for (let i = 0; i < 7; i++) { const cx = 200 + (R() - .5) * 180, cy = 170 + R() * 300, r = 70 + R() * 60; P.card(x, P.cutEllipse(cx, cy, r, r * .85, seed + i, 24, .05), ['#2e4a2a', '#385a30', '#26402a'][i % 3], { lw: 5 }); }
  return c;
}
function moonDoorC() {
  const c = P.cv(256, 512), x = c.getContext('2d'); x.drawImage(boardC(41, '#6a4a2e'), 0, 0, 256, 512);
  x.fillStyle = '#120c08'; x.beginPath(); x.arc(128, 110, 34, 0, TAU); x.fill(); x.fillStyle = '#6a4a2e'; x.beginPath(); x.arc(146, 100, 30, 0, TAU); x.fill();
  x.fillStyle = '#2a1e14'; x.fillRect(196, 270, 18, 30); x.strokeStyle = '#1e140c'; x.lineWidth = 8; x.strokeRect(4, 4, 248, 504); return c;
}

export function build(E) {
const G = new THREE.Group(); E.scene.add(G);
const boardM = new THREE.MeshStandardMaterial({ map: tex(boardC(3, '#5a3e26'), [3, 1]), roughness: .95, side: THREE.BackSide });
const boardO = new THREE.MeshStandardMaterial({ map: tex(boardC(5, '#6e2a1e'), [3, 1]), roughness: .95 });
const strawM = new THREE.MeshStandardMaterial({ map: tex(strawTex(7), [4, 4]), roughness: 1 });
const hayM = new THREE.MeshStandardMaterial({ map: tex(hayC(9)), roughness: 1 });
const beamM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#3a2616', 11, 4)), roughness: .8 });
const dirtM = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 13, '#4a3a2a', ['#3a2c1e', '#5a4a36', '#2a2018'], .35, 600, 18), [6, 6]), roughness: 1 });
const roofM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#2e241e', 15, 10), [2, 2]), roughness: .9, side: THREE.DoubleSide });
const lantern = (p, g) => { box(.18, .26, .18, mat('#2a2a2a'), p.x, p.y, p.z, g, false); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffb866', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .8 })); gl.scale.setScalar(.7); gl.position.copy(p); g.add(gl); box(.12, .16, .12, mat('#ffd27a', { emissive: '#ffb040', emissiveIntensity: 2 }), p.x, p.y, p.z, g, false); lamp(p.clone().add(v(0, -.05, .2)), g, 5); };
const bale = (x0, y0, z0, g, r = 0) => { const b = box(1.0, .5, .6, hayM, x0, y0 + .25, z0, g); b.rotation.y = r; return b; };

// ---------- A. inside the stable (x = 0) ----------
const S1 = new THREE.Group(); G.add(S1);
{ const g = S1, w = 11, d = 14, h = 4.2, zc = 2.5;   // the back wall at z = -4.5, room to step back at the front
  const shell = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [boardM, boardM, boardM, strawM, boardM, boardM]); shell.position.set(0, h / 2, zc); shell.receiveShadow = true; g.add(shell);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), strawM); fl.rotation.x = -Math.PI / 2; fl.position.set(0, .005, zc); fl.receiveShadow = true; g.add(fl);
  for (const x0 of [-4, -1.5, 1, 3.5]) box(.2, .2, d, beamM, x0, h - .3, zc, g, false);
  for (const z0 of [-4.3, 4.3, 9.2]) for (const x0 of [-5.3, 5.3]) box(.22, h, .22, beamM, x0, h / 2, z0, g, false);
  // three stalls along the back wall: partitions, a top rail, hay racks, a feed trough
  for (const x0 of [-3.6, -1.2, 1.2, 3.6]) { box(.12, 1.4, 2.2, beamM, x0, .7, -3.3, g); box(.16, 1.9, .16, beamM, x0, .95, -2.2, g); }
  box(7.4, .12, .14, beamM, 0, 1.4, -2.2, g, false);
  for (const x0 of [-2.4, 0, 2.4]) { box(1.6, .3, .4, beamM, x0, .5, -4.15, g); box(1.4, .5, .3, hayM, x0, 1.5, -4.2, g, false); }
  // hay bales stacked on the right, a pitchfork leaning, a ladder to the loft, the lantern on a post
  bale(3.4, 0, 1.2, g, .1); bale(3.6, 0, 2.2, g, -.08); bale(3.5, .5, 1.7, g, .2); bale(-3.8, 0, 2.6, g, 1.4);
  const pf = box(.05, 1.7, .05, beamM, 2.6, .85, 2.9, g); pf.rotation.z = .25;
  for (const s of [-1, 1]) box(.08, 3.4, .08, beamM, -4.3 + s * .25, 1.7, -.6, g, false); for (let k = 0; k < 8; k++) box(.5, .05, .05, beamM, -4.3, .3 + k * .42, -.6, g, false);
  box(.16, 2.6, .16, beamM, -1.8, 1.3, .6, g); lantern(v(-1.8, 2.1, .76), g); lantern(v(2.4, 2.6, -2.0), g);
  // the dug-up patch near the front: a dark pit, a mound of earth, a spade stuck in it, a few planks pulled up
  const pit = new THREE.Mesh(new THREE.CircleGeometry(.75, 24), mat('#120c08')); pit.rotation.x = -Math.PI / 2; pit.scale.set(1.4, 1, 1); pit.position.set(1.2, .012, 2.0); g.add(pit);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(.7, 16, 8, 0, TAU, 0, Math.PI / 2), dirtM); mound.scale.set(1.1, .45, .8); mound.position.set(2.6, 0, 2.3); mound.castShadow = true; g.add(mound);
  const sp = box(.05, 1.1, .05, beamM, 2.5, .75, 2.2, g); sp.rotation.z = -.35; box(.22, .3, .03, mat('#6a6e72', { metalness: .6 }), 2.68, .26, 2.2, g);
  for (const [px, pr] of [[-.2, .4], [.0, .7]]) { const pl = box(1.4, .05, .22, beamM, px, .04, 3.0, g); pl.rotation.y = pr; }
  // a skull and bones in the pit (only seen close)
  const bone = mat('#e8e0cc'); const sk = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), bone); sk.position.set(1.0, .09, 1.9); g.add(sk);
  for (const [bx, br] of [[1.35, .3], [1.6, -.5], [.8, 1.2]]) { const b = box(.42, .05, .05, bone, bx, .05, 2.1 + br * .1, g, false); b.rotation.y = br; }
}
// ---------- B. the farmyard outside at night (x = 60) ----------
const S2 = new THREE.Group(); S2.position.x = 60; G.add(S2);
{ const g = S2;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), dirtM); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; g.add(gr);
  // the barn: plank walls, a gable roof, big double doors (one ajar with lantern light inside), a hay loft door
  const bw = 9, bd = 7, bh = 4;
  box(bw, bh, bd, boardO, 0, bh / 2, -8, g);
  const gab = new THREE.Shape([new THREE.Vector2(-bw / 2, 0), new THREE.Vector2(bw / 2, 0), new THREE.Vector2(0, 2.6)]);
  for (const z0 of [-8 + bd / 2 + .01, -8 - bd / 2 - .01]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(gab), boardO); m.position.set(0, bh, z0); g.add(m); }
  for (const s of [-1, 1]) { const r = box(Math.hypot(bw / 2, 2.6) + .4, .12, bd + .6, roofM, s * bw / 4, bh + 1.3, -8, g); r.rotation.z = -s * Math.atan2(2.6, bw / 2); }
  box(1.4, 3, .08, beamM, -.72, 1.5, -4.46, g); const dr = box(1.4, 3, .08, beamM, .9, 1.5, -4.2, g); dr.rotation.y = -.6;
  box(1.2, 2.9, .05, mat('#ffb05a', { emissive: '#ff9a3a', emissiveIntensity: 1.1 }), .4, 1.45, -4.5, g, false); lamp(v(.4, 1.6, -4.0), g, 4);
  box(1.1, 1.0, .08, beamM, 0, bh + .6, -4.46, g);
  for (const [x0, y0] of [[-.72, 1.5], [.9, 1.5]]) box(.1, 2.9, .1, mat('#2a1a10'), x0, y0, -4.4, g, false);
  // the outhouse: a narrow plank privy with a sloping roof and a crescent moon in the door
  const oh = new THREE.Group(); oh.position.set(7, 0, -3); oh.rotation.y = -.5; g.add(oh);
  box(1.2, 2.3, 1.2, boardO, 0, 1.15, 0, oh); const ro = box(1.5, .1, 1.5, roofM, 0, 2.4, 0, oh); ro.rotation.x = .18;
  cardFlat(moonDoorC(), .9, 1.9, v(0, 1.0, .61), oh);
  lantern(v(.75, 1.9, .7), oh);
  // the fence, a hay cart, a water trough, a few bales, trees behind
  for (let i = 0; i < 12; i++) { const x0 = -14 + i * 2.2; box(.14, 1.2, .14, beamM, x0, .6, 2.5, g); }
  box(26, .1, .08, beamM, -2, .95, 2.5, g, false); box(26, .1, .08, beamM, -2, .5, 2.5, g, false);
  const cart = new THREE.Group(); cart.position.set(-6, 0, -3); cart.rotation.y = .4; g.add(cart);
  box(2.4, .12, 1.3, beamM, 0, .8, 0, cart); box(2.2, .6, 1.1, hayM, 0, 1.15, 0, cart);
  for (const [wx, wz] of [[-.8, .7], [-.8, -.7], [.8, .7], [.8, -.7]]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(.42, .06, 6, 16), beamM); wh.position.set(wx, .45, wz); cart.add(wh); }
  const sh = box(1.6, .08, .08, beamM, 1.9, .55, .3, cart); sh.rotation.z = -.2; box(1.6, .08, .08, beamM, 1.9, .55, -.3, cart).rotation.z = -.2;
  box(1.6, .5, .6, beamM, 3, .25, -1, g); bale(-3.5, 0, -4.2, g, .3); bale(-3.4, .5, -4.1, g, .1);
  lantern(v(-2.2, 2.2, -4.3), g); box(.14, 2.4, .14, beamM, -2.2, 1.2, -4.45, g);
  const tc = [treeC(31), treeC(32), treeC(33)];
  for (let i = 0; i < 14; i++) { const x0 = -26 + i * 4 + Math.sin(i * 7) * 1.2, z0 = -22 - Math.cos(i * 3) * 3; cardFlat(tc[i % 3], 5, 10, v(x0, 5, z0), g); }
}
// ---------- views ----------
const views = {
  stable: { desc: 'Inside a timber stable by lantern light: stalls, hay racks, bales, a ladder to the loft, the floor dug up near the front. 1-3 people (spots a, b, c); someone can dig (spot dig) or lie in the straw (spot floor).', mood: 'candle', lit: true,
    cam: u => [v(lerp(-2.6, -2.1, u), 1.7, lerp(4.0, 3.5, u)), v(.6, 1.0, -1.2), 46], spots: { a: [-.6, -.6], b: [1.6, -1.0], c: [-2.6, .4], dig: [2.0, 1.6], floor: [-2.6, 2.4] } },
  stable_floor: { desc: 'Close on the dug-up stable floor: a dark pit with a skull and bones in it, a mound of earth, a spade, planks pulled up; someone kneels or stares down (spot a).', mood: 'candle', lit: true,
    cam: u => [v(lerp(-.4, -.2, u), lerp(1.9, 1.6, u), lerp(4.3, 3.9, u)), v(1.2, .1, 1.9), 40], spots: { a: [2.4, 1.2] } },
  barn: { desc: 'Outside a big plank barn at night: the double doors, one ajar with lantern light inside, a hay cart, bales, a fence. People in the yard (spots a, b, c), one at the barn door (spot door).', mood: 'night', lit: true,
    cam: u => [v(lerp(-3.2, -2.4, u), 1.8, lerp(6.4, 5.6, u)), v(.4, 1.6, -4.5), 48], spots: { a: [-1.2, -.6], b: [1.4, -1.2], c: [-3.0, .4], door: [.4, -3.8] } },
  outhouse: { desc: 'A wooden outhouse (privy) in the yard at night, a crescent moon cut in its door, a lantern beside it. Someone by it (spot a), another (spot b).', mood: 'night', lit: true,
    cam: u => [v(lerp(3.6, 3.9, u), 1.6, lerp(2.2, 1.6, u)), v(7, 1.2, -3), 42], spots: { a: [5.9, -2.0], b: [7.8, -1.2] } },
  farmyard: { desc: 'The whole farmyard at night: the barn, the outhouse, the hay cart, the fence and the dark trees behind. People small in the yard (spots a, b, c).', mood: 'night', lit: true,
    cam: u => [v(lerp(-1, 1, u), lerp(4.4, 4.0, u), 12), v(0, 1.4, -5), 50], spots: { a: [-1, 0], b: [1.5, -.6], c: [3.5, -1.2] } },
};
const RX = { stable: 0, stable_floor: 0, barn: 60, outhouse: 60, farmyard: 60 };
for (const [k, vw] of Object.entries(views)) { const dx = RX[k]; const c0 = vw.cam; vw.cam = u => { const [p, t2, f] = c0(u); return [p.clone().add(v(dx, 0, 0)), t2.clone().add(v(dx, 0, 0)), f]; };
  for (const sk of Object.keys(vw.spots || {})) { const sp = vw.spots[sk]; vw.spots[sk] = sp.length === 3 ? [sp[0] + dx, sp[1], sp[2]] : [sp[0] + dx, sp[1]]; } }
return { group: G, views, ground: () => 0, reset() {}, frame() {}, lights() {}, marks: {} };
}
