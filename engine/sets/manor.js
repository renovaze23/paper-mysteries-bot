// Set: a grand old house inside, 1600s-1920s. Four rooms, each its own box far from the others: a study (fireplace, desk, books,
// a portrait, a tall window), the entrance hall (a staircase, a chandelier, the front door, a grandfather clock), a dining room
// (a long table laid with candles) and a bedroom (a four-poster bed, a wardrobe). Lit by candles, lamps and the fire at night.
import { THREE, P, mulberry, TAU, tex, v, lerp, box, mat, cardFlat, noiseCanvas, plankTex, lamp, flameT, glowT } from '../core.js';
export const desc = 'Inside a grand old house or manor (1600s-1920s): a study with a fireplace, desk and bookshelves; the entrance hall with a staircase, chandelier and front door; a dining room with a long table and candles; a bedroom with a four-poster bed. For locked-room deaths, poisonings, ghosts, family secrets, a body found in the house.';
export const opts = { portrait: 'name on the portrait over the fireplace (optional)', wall: 'wallpaper colour (default deep green)' };

function wallpaperC(seed, base) {
  const c = P.cv(512, 512), x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = 'rgba(255,230,170,.16)'; x.lineWidth = 4;
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const cx = i * 128 + 64, cy = k * 128 + 64 + (i % 2) * 64; x.beginPath(); x.moveTo(cx, cy - 40); x.bezierCurveTo(cx + 34, cy - 20, cx + 34, cy + 20, cx, cy + 40); x.bezierCurveTo(cx - 34, cy + 20, cx - 34, cy - 20, cx, cy - 40); x.stroke(); }
  for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(255,230,170,.08)'; x.fillRect(i * 64, 0, 3, 512); }
  return c;
}
function booksC(seed) {
  const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#2a1a10'; x.fillRect(0, 0, 512, 512);
  for (let s = 0; s < 4; s++) { let bx = 6; const y0 = s * 128; x.fillStyle = '#4a2e1c'; x.fillRect(0, y0 + 116, 512, 12);
    while (bx < 500) { const w = 10 + R() * 18, h = 70 + R() * 40; x.fillStyle = ['#6a1e1a', '#1e3a2a', '#2a2a4a', '#6a4a1a', '#3a2418', '#5a1a3a'][Math.floor(R() * 6)]; x.fillRect(bx, y0 + 116 - h, w, h);
      x.fillStyle = 'rgba(232,196,90,.6)'; x.fillRect(bx + 2, y0 + 116 - h + 10, w - 4, 3); x.fillRect(bx + 2, y0 + 106, w - 4, 3); bx += w + 1.5; } }
  return c;
}
function portraitC(name) {
  const c = P.cv(400, 520), x = c.getContext('2d'); x.fillStyle = '#c9a35a'; x.fillRect(0, 0, 400, 520); x.fillStyle = '#8a6a2a'; x.fillRect(16, 16, 368, 488);
  x.fillStyle = '#2a2018'; x.fillRect(34, 34, 332, 452);
  P.card(x, P.cutPoly([[110, 486], [120, 330], [200, 300], [280, 330], [290, 486]], 3, 3, 2), '#1e1a24', { lw: 4 }); P.card(x, P.cutEllipse(200, 220, 70, 84, 4, 24, .02), '#e8c8a8', { lw: 4 });
  x.fillStyle = '#1e1915'; for (const ex of [176, 224]) { x.beginPath(); x.arc(ex, 214, 7, 0, TAU); x.fill(); } x.lineWidth = 4; x.strokeStyle = '#1e1915'; x.beginPath(); x.moveTo(178, 262); x.lineTo(222, 262); x.stroke();
  if (name) { x.fillStyle = '#c9a35a'; x.fillRect(120, 470, 160, 30); x.fillStyle = '#1e1915'; x.font = '20px "IM Fell English"'; x.textAlign = 'center'; x.fillText(String(name).slice(0, 18), 200, 492); }
  return c;
}

export function build(E) {
const G = new THREE.Group(); E.scene.add(G);
const O = E.opts || {}, R = mulberry(17);
const wallM = new THREE.MeshStandardMaterial({ map: tex(wallpaperC(3, O.wall || '#24402e'), [4, 2]), roughness: .95, side: THREE.BackSide });
const floorM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#5a3a22', 71, 12), [4, 4]), roughness: .8 });
const ceilM = mat('#d8ccb0', { side: THREE.BackSide });
const woodD = new THREE.MeshStandardMaterial({ map: tex(plankTex('#3a2418', 73, 6)), roughness: .7 });
const brassM = mat('#c9a35a', { metalness: .7, roughness: .35 });
const rugM = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 77, '#6a1e1a', ['#8a2a20', '#4a1410', '#c9a35a'], .3, 300, 20)), roughness: 1 });
const room = (cx, w, d, h) => { const g = new THREE.Group(); g.position.set(cx, 0, 0); G.add(g);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [wallM, wallM, ceilM, floorM, wallM, wallM]); shell.position.y = h / 2; shell.receiveShadow = true; g.add(shell);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorM); fl.rotation.x = -Math.PI / 2; fl.position.y = .005; fl.receiveShadow = true; g.add(fl);
  box(w, .25, .06, woodD, 0, .125, -d / 2 + .04, g, false); return g; };
const candle = (p, parent) => { const g = new THREE.Group(); g.position.copy(p); parent.add(g); box(.05, .22, .05, mat('#efe8d6'), 0, .11, 0, g, false);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(.05, .1), new THREE.MeshBasicMaterial({ map: flameT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); fl.position.y = .27; g.add(fl);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffb066', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .7 })); gl.scale.setScalar(.35); gl.position.y = .27; g.add(gl); return g; };

// ---------- A. the study (x = 0) ----------
const S1 = room(0, 8, 8, 3.6);
{ const g = S1;
  // fireplace on the back wall with a fire and the portrait above
  box(2.2, 1.4, .5, mat('#8a8478'), 0, .7, -3.8, g); box(1.2, .9, .4, mat('#0e0a08'), 0, .45, -3.6, g, false); box(2.5, .12, .6, mat('#6a6458'), 0, 1.44, -3.75, g);
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(.8, .6), new THREE.MeshBasicMaterial({ map: flameT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fire.position.set(0, .32, -3.4); g.add(fire); g.userData.fire = fire;
  lamp(v(0, .5, -3.2), g, 4);
  const pt = cardFlat(portraitC(O.portrait), .9, 1.17, v(0, 1.75, -3.94), g);
  // bookshelves on the left wall, a tall window on the right wall
  const bk = new THREE.MeshStandardMaterial({ map: tex(booksC(5)), roughness: .9 });
  for (const z of [-2.2, 0, 2.2]) { box(.45, 3.0, 2.0, woodD, -3.75, 1.5, z, g); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.8), bk); f.rotation.y = Math.PI / 2; f.position.set(-3.51, 1.5, z); g.add(f); }
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.2), new THREE.MeshStandardMaterial({ color: '#1a2438', emissive: '#2a3a5a', emissiveIntensity: .6 })); win.rotation.y = -Math.PI / 2; win.position.set(3.97, 1.7, -.5); g.add(win);
  for (const dz of [-.95, .95]) box(.08, 2.6, .5, mat('#5a1a1e'), 3.9, 1.7, -.5 + dz, g);
  // the desk, a chair, a lamp, papers; a rug
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.6), rugM); rug.rotation.x = -Math.PI / 2; rug.position.set(0, .01, .2); g.add(rug);
  box(1.8, .08, .9, woodD, .6, .78, .6, g); for (const [dx, dz] of [[-.8, -.38], [.8, -.38], [-.8, .38], [.8, .38]]) box(.08, .76, .08, woodD, .6 + dx, .38, .6 + dz, g);
  box(.6, .06, .5, woodD, .6, .48, 1.4, g); box(.6, .7, .06, woodD, .6, .85, 1.65, g);
  for (let i = 0; i < 3; i++) { const p = box(.3, .005, .22, mat('#efe6cc'), .2 + i * .18, .825 + i * .002, .5 + i * .05, g, false); p.rotation.y = i * .3; }
  candle(v(1.25, .82, .35), g); lamp(v(1.25, 1.1, .35), g, 3);
}
// ---------- B. the entrance hall (x = 40) ----------
const S2 = room(40, 12, 12, 6.5);
{ const g = S2;
  // the staircase rising along the left wall to a landing
  for (let i = 0; i < 14; i++) box(1.6, .3, .42, woodD, -4.8, .15 + i * .3, 4 - i * .42, g);
  box(1.6, .3, 3, woodD, -4.8, 4.2, -3.6, g);
  for (let i = 0; i < 14; i += 2) box(.05, .9, .05, woodD, -4.05, .3 + i * .3 + .45, 4 - i * .42, g);
  const rail = box(.08, .08, 6.2, woodD, -4.05, 2.6, 1.3, g); rail.rotation.x = .62;
  // the front door at the back, a clock, a chandelier
  box(1.6, 2.8, .2, new THREE.MeshStandardMaterial({ map: tex(plankTex('#4a2a18', 79, 6)), roughness: .8 }), 1, 1.4, -5.9, g); box(.08, .08, .1, brassM, 1.6, 1.3, -5.78, g);
  box(.6, 2.3, .4, woodD, 4.8, 1.15, -4.6, g); const face = new THREE.Mesh(new THREE.CircleGeometry(.22, 24), mat('#efe6cc')); face.position.set(4.8, 1.85, -4.39); g.add(face);
  const hand = box(.02, .18, .01, mat('#1e1915'), 4.8, 1.93, -4.37, g, false); g.userData.hand = hand;
  const ch = new THREE.Group(); ch.position.set(0, 5.2, 0); g.add(ch); box(.04, 1.2, .04, brassM, 0, .6, 0, ch); const ring = new THREE.Mesh(new THREE.TorusGeometry(.8, .04, 6, 24), brassM); ring.rotation.x = Math.PI / 2; ch.add(ring);
  for (let i = 0; i < 6; i++) candle(v(Math.cos(i / 6 * TAU) * .8, 0, Math.sin(i / 6 * TAU) * .8), ch);
  lamp(v(0, 4.9, 0), g, 9);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3, 7), rugM); rug.rotation.x = -Math.PI / 2; rug.position.set(1, .01, -1); g.add(rug);
  const p2 = cardFlat(portraitC(''), 1.0, 1.3, v(5.95, 2.4, 0), g); p2.rotation.y = -Math.PI / 2;
}
// ---------- C. the dining room (x = 80) ----------
const S3 = room(80, 10, 8, 3.8);
{ const g = S3;
  box(5, .1, 1.4, woodD, 0, .78, -.4, g); for (const dx of [-2.2, 2.2]) for (const dz of [-.95, .15]) box(.1, .76, .1, woodD, dx, .38, -.4 + dz, g);
  const cloth = box(5.1, .02, 1.5, mat('#efe8d6'), 0, .84, -.4, g, false);
  for (let i = 0; i < 6; i++) { const x = -2 + i * .8; for (const s of [-1, 1]) { const cz = -.4 + s * 1.0; box(.5, .06, .5, woodD, x, .48, cz, g); box(.5, .8, .06, woodD, x, .9, cz + s * .25, g); }
    box(.2, .01, .2, mat('#f4f0e6'), x, .86, -.4 - .45, g, false); box(.2, .01, .2, mat('#f4f0e6'), x, .86, -.4 + .45, g, false); }
  for (const x of [-1.6, 0, 1.6]) { candle(v(x, .85, -.4), g); }
  lamp(v(0, 1.3, -.4), g, 5);
  box(2.4, 1.0, .5, woodD, 0, .5, -3.7, g); for (const x of [-.8, .8]) candle(v(x, 1.0, -3.7), g);
  const pt = cardFlat(portraitC(''), .9, 1.17, v(0, 1.7, -3.94), g);
}
// ---------- D. the bedroom (x = 120) ----------
const S4 = room(120, 8, 8, 3.6);
{ const g = S4;
  box(2.0, .5, 2.4, woodD, 0, .45, -2.4, g); box(1.9, .2, 2.3, mat('#efe8d6'), 0, .8, -2.4, g); box(1.95, .12, 1.4, mat('#6a1e2a'), 0, .9, -1.95, g);
  box(.5, .18, .5, mat('#f4f0e6'), -.5, .95, -3.3, g); box(.5, .18, .5, mat('#f4f0e6'), .5, .95, -3.3, g);
  for (const [dx, dz] of [[-1, -3.6], [1, -3.6], [-1, -1.2], [1, -1.2]]) box(.1, 2.6, .1, woodD, dx, 1.3, dz, g);
  box(2.1, .1, 2.5, mat('#5a1a2a'), 0, 2.6, -2.4, g);
  for (const s of [-1, 1]) box(.04, 2.2, 2.4, mat('#6a1e2a', { side: THREE.DoubleSide }), s * 1.02, 1.5, -2.4, g);
  box(1.4, 2.4, .7, woodD, -3.3, 1.2, -2.6, g);
  box(.6, .6, .5, woodD, 1.7, .3, -3.4, g); candle(v(1.7, .6, -3.4), g); lamp(v(1.7, .95, -3.4), g, 3);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.8), new THREE.MeshStandardMaterial({ color: '#1a2438', emissive: '#2a3a5a', emissiveIntensity: .6 })); win.rotation.y = -Math.PI / 2; win.position.set(3.97, 1.6, -1); g.add(win);
}
// ---------- views ----------
const views = {
  study: { desc: 'The study at night: the fireplace and a portrait, the desk with papers and a candle, bookshelves. 1-3 people (spots a, b, c; someone can sit/slump at the desk on spot desk, or lie on the rug on spot floor).', mood: 'candle', lit: true,
    cam: u => [v(lerp(2.6, 2.2, u), 1.6, lerp(3.4, 2.9, u)), v(-.4, 1.2, -1.6), 44], spots: { a: [-1.0, -1.2], b: [1.4, -1.6], c: [-.2, -.6], desk: [.6, 1.25], floor: [-1.5, -.9] } },
  study_desk: { desc: 'Close at the desk: papers, a letter, the candle; one person at it (spot a) or slumped over it.', mood: 'candle', lit: true,
    cam: u => [v(lerp(-.6, -.4, u), 1.5, lerp(-.9, -.6, u)), v(.7, .95, .7), 40], spots: { a: [.6, 1.3] } },
  fireplace: { desc: 'At the fireplace under the portrait: someone stands warming their hands or staring at the fire (spot a).', mood: 'candle', lit: true,
    cam: u => [v(lerp(1.4, 1.1, u), 1.5, lerp(-.4, -.9, u)), v(-.2, 1.3, -3.6), 40], spots: { a: [-.8, -2.6] } },
  hall: { desc: 'The grand entrance hall: the staircase up to a landing, a chandelier, the front door, a grandfather clock. People in the hall (spots a-c), one on the stairs (spot stairs), the landing (spot landing).', mood: 'candle', lit: true,
    cam: u => [v(lerp(3.4, 2.8, u), lerp(1.9, 2.2, u), lerp(5.4, 4.8, u)), v(-2.2, 1.9, -1.2), 46], spots: { a: [.4, -.6], b: [1.8, -1.6], c: [-.8, 1.2], stairs: [-4.8, 2.1, 1.48], landing: [-4.8, 4.35, -3.6] } },
  front_door: { desc: 'At the front door from inside the hall: someone at the door, opening it or arriving (spot a).', mood: 'candle', lit: true,
    cam: u => [v(lerp(2.4, 2.0, u), 1.6, lerp(-1.6, -2.2, u)), v(.8, 1.4, -5.8), 40], spots: { a: [1, -5.0], b: [2, -4.4] } },
  dining: { desc: 'The dining room: a long table laid for dinner with candles, chairs on both sides. Guests stand or sit round it (spots a-d); one can collapse (lie on spot floor).', mood: 'candle', lit: true,
    cam: u => [v(lerp(3.8, 3.2, u), 2.0, lerp(3.0, 2.4, u)), v(-.6, .9, -1), 44], spots: { a: [-1.6, .9], b: [.4, .9], c: [-.8, -1.6], d: [1.2, -1.6], floor: [3.0, -1.7] } },
  bedroom: { desc: 'A bedroom at night: a four-poster bed with curtains, a candle by the bed, a wardrobe. Someone in or by the bed (spot bed: lying), people standing (spots a, b).', mood: 'candle', lit: true,
    cam: u => [v(lerp(2.4, 1.9, u), 1.7, lerp(2.4, 1.8, u)), v(-.2, 1.0, -2.4), 44], spots: { a: [1.6, -.8], b: [-1.6, -.4], bed: [0, .95, -2.6] } },
};
// the views in each room are in the room's own frame: shift them by the room's x
const RX = { study: 0, study_desk: 0, fireplace: 0, hall: 40, front_door: 40, dining: 80, bedroom: 120 };
for (const [k, vw] of Object.entries(views)) { const dx = RX[k]; const c0 = vw.cam; vw.cam = u => { const [p, t2, f] = c0(u); return [p.clone().add(v(dx, 0, 0)), t2.clone().add(v(dx, 0, 0)), f]; };
  for (const sk of Object.keys(vw.spots || {})) { const sp = vw.spots[sk]; vw.spots[sk] = sp.length === 3 ? [sp[0] + dx, sp[1], sp[2]] : [sp[0] + dx, sp[1]]; } }
return { group: G, views, ground: () => 0,
  reset() {},
  frame() {},
  lights(t) { const f = S1.userData.fire; if (f) { f.scale.set(1 + Math.sin(t * 13) * .08, 1 + Math.sin(t * 17) * .12, 1); } const h = S2.userData.hand; if (h) h.rotation.z = -t * .2; },
  marks: {} };
}
