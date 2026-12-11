// Set: period interiors. A cottage kitchen (a black range, a wall clock, a table and chairs, an oil lamp, coat pegs by the door,
// a window) and a bedroom (three iron beds, unmade). From The Flannan Isles (1900). Each room is its own group, far apart.
import { THREE, P, C, mulberry, TAU, tex, mat, box, v, lerp, plankTex, whiteC, grainLite, frameM, brassM, spar, cardMesh } from '../core.js';
export const desc = 'Period interiors: a cottage kitchen (black iron range, wall clock, table and chairs, oil lamp, coats on pegs by the door, a window) and a bedroom with three iron beds, blankets thrown back.';
export const opts = { clock: 'the time the wall clock shows, as [hour, minute], e.g. [9, 0] (default [8, 43])', coat_peg: 'which coat peg (0-2) holds the oilskin coat', peg_names: 'names under the three coat pegs' };
export function build(E) {
const G = new THREE.Group(); E.scene.add(G); const scene = G;
const ironM = mat('#22262a', { metalness: .6, roughness: .5 });
// the director may write a list, one text ("A, B, C") or an object: take any of them
const asList = x => Array.isArray(x) ? x : typeof x === 'string' ? x.replace(/[\[\]"']/g, '').split(/\s*[,;\/|]\s*|\s+and\s+/) : x && typeof x === 'object' ? Object.values(x) : [];
const PEGS = [0, 1, 2].map(i => String(asList(E.opts.peg_names)[i] ?? '').trim().toUpperCase());
const CLOCK = (() => { const c = asList(E.opts.clock).map(Number); if (typeof E.opts.clock === 'string' && c.length < 2) c.splice(0, 9, ...E.opts.clock.split(':').map(Number));
  return c.length >= 2 && c.slice(0, 2).every(Number.isFinite) ? [c[0] % 24, c[1] % 60] : [8, 43]; })();
const PEG = [0, 1, 2].includes(+E.opts.coat_peg) ? +E.opts.coat_peg : 2;
const plasterC = (() => { const c = whiteC(17, 512, 512, 0), x = c.getContext('2d'); x.fillStyle = '#3e4a3c'; x.fillRect(0, 330, 512, 182); x.fillStyle = '#2a3228'; x.fillRect(0, 322, 512, 10); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 490, 512, 22); grainLite(x, 512, 512, 18); return c; })();
function room(pos, w, h, d, o = {}) {
  const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
  const wallM = new THREE.MeshStandardMaterial({ map: tex(plasterC, [w / 3, 1]), roughness: .9, side: THREE.DoubleSide });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex(plankTex(o.floor || '#6a5440', 33, 16), [2, 2]), roughness: .85 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallM); back.position.set(0, h / 2, -d / 2); back.receiveShadow = true; g.add(back);
  for (const s of [-1, 1]) {
    if (o.door && s < 0) { const [z0, z1, dh] = o.door, seg = (za, zb, y0, y1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(zb - za, y1 - y0), wallM); m.rotation.y = Math.PI / 2; m.position.set(-w / 2, (y0 + y1) / 2, (za + zb) / 2); m.receiveShadow = true; g.add(m); };
      seg(-d / 2, z0, 0, h); seg(z1, d / 2, 0, h); seg(z0, z1, dh, h); continue; }
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wallM); sw.rotation.y = -s * Math.PI / 2; sw.position.set(s * w / 2, h / 2, 0); sw.receiveShadow = true; g.add(sw); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat('#d8d2c4', { side: THREE.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.y = h; g.add(ceil);
  box(w, .16, .04, mat('#2a2018'), 0, .08, -d / 2 + .02, g, false);
  return { g, w, h, d };
}
// a window in a room wall: storm light through four panes, sash bars, a sill, curtains
function roomWindow(parent, p, ry, w = .9, h = 1.1) {
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: '#a8b4bc', emissive: '#a8b8c4', emissiveIntensity: .8, roughness: .3 })); gl.position.copy(p); gl.rotation.y = ry; parent.add(gl);
  const f = new THREE.Group(); f.position.copy(p); f.rotation.y = ry; parent.add(f);
  box(w + .12, .08, .08, frameM, 0, -h / 2, .03, f, false); box(w + .12, .08, .08, frameM, 0, h / 2, .03, f, false); box(.06, h, .06, frameM, 0, 0, .03, f, false); box(w, .06, .06, frameM, 0, 0, .03, f, false);
  for (const s of [-1, 1]) box(.08, h + .1, .08, frameM, s * (w / 2 + .03), 0, .03, f, false); box(w + .3, .06, .22, mat('#d8d2c4'), 0, -h / 2 - .06, .1, f);
  for (const s of [-1, 1]) box(.26, h + .3, .04, mat('#7a3a2e', { roughness: 1 }), s * (w / 2 + .2), .05, .12, f);
  return gl;
}
// the kitchen and living room: the range (cold), the stopped clock, the table, the coat pegs by the door
const KITCHEN = room(v(0, 0, 400), 5.4, 2.8, 4.6, { door: [-.2, .85, 2.05] });
{ const K = KITCHEN, S = K.g, bz = -K.d / 2;
  // chimney breast and the black range
  box(1.9, K.h, .5, new THREE.MeshStandardMaterial({ map: tex(plasterC, [1, 1]), roughness: .9 }), 1.0, K.h / 2, bz + .25, S);
  const rng = new THREE.Group(); rng.position.set(1.0, 0, bz + .5); S.add(rng);
  const blk = mat('#1a1a1c', { roughness: .45, metalness: .5 });
  box(1.5, .82, .55, blk, 0, .41, .12, rng); box(1.6, .06, .62, mat('#2a2a2c', { roughness: .3, metalness: .6 }), 0, .85, .12, rng);
  for (const dx of [-.42, .42]) { box(.4, .36, .03, mat('#24242a', { roughness: .4, metalness: .6 }), dx, .42, .41, rng); const kn = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), brassM); kn.position.set(dx + .15, .42, .44); rng.add(kn); }
  // the fire box: grey ash and dead coals; its embers glow only in the flashback (emissive k)
  const ashC = (() => { const c = P.cv(256, 128), x = c.getContext('2d'), R = mulberry(4); x.fillStyle = '#141414'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 90; i++) { { const gv = 105 + R() * 70 | 0; x.fillStyle = R() < .65 ? `rgb(${gv},${gv - 3},${gv - 7})` : '#2a2826'; } x.beginPath(); x.ellipse(R() * 256, 70 + R() * 58, 6 + R() * 16, 4 + R() * 9, R() * 3, 0, TAU); x.fill(); } for (let k = 0; k < 7; k++) { x.fillStyle = '#0a0a0a'; x.fillRect(10 + k * 36, 0, 10, 128); } return c; })();
  const emberC = (() => { const c = P.cv(256, 128), x = c.getContext('2d'), R = mulberry(4); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 90; i++) { x.fillStyle = R() < .6 ? `rgb(${200 + R() * 55 | 0},${70 + R() * 80 | 0},20)` : '#000'; x.beginPath(); x.ellipse(R() * 256, 70 + R() * 58, 6 + R() * 16, 4 + R() * 9, R() * 3, 0, TAU); x.fill(); } for (let k = 0; k < 7; k++) { x.fillStyle = '#000'; x.fillRect(10 + k * 36, 0, 10, 128); } return c; })();
  const fireM = new THREE.MeshStandardMaterial({ map: tex(ashC), emissive: '#ffffff', emissiveMap: tex(emberC), emissiveIntensity: 0, roughness: 1 });
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(.5, .25), fireM); fire.position.set(0, .62, .415); rng.add(fire);
  spar(v(0, .88, -.05), v(0, K.h, -.05), .09, .09, rng, blk);
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(.16, 16, 10), mat('#3a3a3c', { metalness: .6, roughness: .35 })); kettle.scale.y = .8; kettle.position.set(-.35, 1.0, .12); kettle.castShadow = true; rng.add(kettle);
  spar(v(-.35, 1.1, .2), v(-.35, 1.06, .38), .03, .02, rng, mat('#3a3a3c', { metalness: .6 }));
  box(2.1, .06, .3, mat('#4a3222'), 1.0, 1.55, bz + .62, S);
  for (const [dx, c2] of [[.3, '#8a2a22'], [.55, '#2a4a6a'], [1.5, '#c9a35a']]) { const tn = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .2, 12), mat(c2, { metalness: .4, roughness: .5 })); tn.position.set(dx, 1.68, bz + .62); S.add(tn); }
  const fireLight = new THREE.PointLight('#ff8a3a', 0, 5, 1.6); fireLight.position.set(1.0, .7, bz + 1.2); S.add(fireLight);
  // the wall clock: a wooden case, a cream dial, still hands; a pendulum behind glass
  const clock = new THREE.Group(); clock.position.set(-1.2, 1.75, bz + .06); S.add(clock);
  box(.52, .9, .12, mat('#5a3a24', { roughness: .5 }), 0, -.1, 0, clock);
  const dialC = (() => { const c = P.cv(256, 256), x = c.getContext('2d'); x.fillStyle = '#efe6cc'; x.beginPath(); x.arc(128, 128, 124, 0, TAU); x.fill(); x.lineWidth = 6; x.strokeStyle = '#2a2018'; x.stroke();
    x.font = '30px "IM Fell English"'; x.fillStyle = '#1e1812'; x.textAlign = 'center'; x.textBaseline = 'middle'; const N = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; N.forEach((n, i) => { const a = i / 12 * TAU; x.fillText(n, 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); });
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r0 = i % 5 ? 116 : 110; x.beginPath(); x.moveTo(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0); x.lineTo(128 + Math.sin(a) * 120, 128 - Math.cos(a) * 120); x.lineWidth = i % 5 ? 1.5 : 3; x.stroke(); } return c; })();
  const dial = new THREE.Mesh(new THREE.CircleGeometry(.22, 40), new THREE.MeshStandardMaterial({ map: tex(dialC), roughness: .6 })); dial.position.set(0, .12, .065); clock.add(dial);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(.225, .02, 8, 40), brassM); bezel.position.set(0, .12, .07); clock.add(bezel);
  const hand = (l, w2) => { const h2 = new THREE.Group(); h2.position.set(0, .12, .075); clock.add(h2); box(w2, l, .006, mat('#121212'), 0, l / 2 - .02, 0, h2, false); return h2; };
  const hH = hand(.12, .018), hM = hand(.18, .012);
  const pw = new THREE.Mesh(new THREE.PlaneGeometry(.3, .32), new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: .2, metalness: .3 })); pw.position.set(0, -.36, .062); clock.add(pw);
  const pend = new THREE.Group(); pend.position.set(0, -.2, .07); clock.add(pend); box(.012, .22, .006, brassM, 0, -.11, 0, pend, false); const bob = new THREE.Mesh(new THREE.CircleGeometry(.045, 20), brassM); bob.position.set(0, -.23, .004); pend.add(bob);
  // the table, three chairs pushed in, an unlit oil lamp
  const tbl = new THREE.Group(); tbl.position.set(-.5, 0, .5); S.add(tbl); box(1.5, .06, .85, mat('#7a5a3a', { roughness: .7 }), 0, .78, 0, tbl); for (const [dx, dz] of [[-.68, -.36], [.68, -.36], [-.68, .36], [.68, .36]]) box(.07, .76, .07, mat('#5a3e26'), dx, .38, dz, tbl);
  const chair = (cx, cz, ry) => { const c = new THREE.Group(); c.position.set(cx, 0, cz); c.rotation.y = ry; S.add(c); box(.44, .05, .42, mat('#6a4a2e'), 0, .46, 0, c); for (const [dx, dz] of [[-.19, -.18], [.19, -.18], [-.19, .18], [.19, .18]]) box(.04, .46, .04, mat('#5a3e26'), dx, .23, dz, c); box(.44, .5, .04, mat('#6a4a2e'), 0, .74, -.2, c); return c; };
  chair(-.9, -.05, 0); chair(-.1, -.05, 0); chair(-.5, 1.12, Math.PI);
  const oil = new THREE.Group(); oil.position.set(-.3, .81, .5); S.add(oil); const ob = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, .14, 14), brassM); ob.position.y = .07; oil.add(ob); const oc = new THREE.Mesh(new THREE.CylinderGeometry(.04, .055, .2, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#e8e4d8', transparent: true, opacity: .5, roughness: .1, emissive: '#ffb060', emissiveIntensity: 0 })); oc.position.y = .25; oil.add(oc);
  const oilLight = new THREE.PointLight('#ffb060', 0, 7, 1.5); oilLight.position.set(-.3, 1.1, .5); S.add(oilLight);
  roomWindow(S, v(K.w / 2 - .01, 1.55, .3), -Math.PI / 2);
  // the outside door (left wall, z -.2..85) on its hinge; the storm beyond it
  const door = new THREE.Group(); door.position.set(-K.w / 2 + .02, 0, -.2); S.add(door); box(.06, 2.02, 1.05, mat('#2c3a4a', { roughness: .6 }), 0, 1.01, .525, door); box(.1, .06, .06, brassM, .05, 1.0, .9, door, false);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: '#3a4a5c', fog: false })); outside.position.set(-K.w / 2 - 1.4, 1.2, .32); outside.rotation.y = Math.PI / 2; S.add(outside);
  // the coat pegs on the left wall, beside the door: a rail, three pegs, a name tag over each
  box(.04, .12, 1.3, mat('#5a3a24'), -K.w / 2 + .03, 1.72, -1.35, S, false);
  const tagC = n => { const c = P.cv(256, 64), x = c.getContext('2d'); x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, 256, 64); x.strokeStyle = '#2a2018'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 60); x.font = '34px "IM Fell English"'; x.fillStyle = '#1e1812'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 128, 34); return c; };
  const pegs = PEGS.map((n, i) => { const pz = -1.8 + i * .45; spar(v(-K.w / 2 + .04, 1.7, pz), v(-K.w / 2 + .2, 1.74, pz), .022, .018, S, mat('#4a2e1a')); if (n) { const tg = new THREE.Mesh(new THREE.PlaneGeometry(.36, .09), new THREE.MeshStandardMaterial({ map: tex(tagC(n)), roughness: .8 })); tg.position.set(-K.w / 2 + .05, 1.88, pz); tg.rotation.y = Math.PI / 2; S.add(tg); } return v(-K.w / 2 + .17, 1.73, pz); });
  K.fire = fireM; K.fireLight = fireLight; K.clock = clock; K.hands = [hH, hM]; K.pend = pend; K.door = door; K.outside = outside; K.oil = oc.material; K.oilLight = oilLight; K.pegs = pegs; K.range = rng;
  K.setClock = (hh, mm) => { hM.rotation.z = -mm / 60 * TAU; hH.rotation.z = -((hh % 12) + mm / 60) / 12 * TAU; };
  K.setClock(...CLOCK);
}
// the oilskin left on its peg: a yellow coat card hanging from its loop, swaying in the draught
const oilskinC = (() => { const W2 = 300, H2 = 560, c = P.cvHi(W2, H2, 2), x = c.getContext('2d'); P.begin(x, W2, H2);
  const coat = P.cutPoly([[150, 14], [176, 30], [212, 44], [246, 110], [262, 330], [250, 520], [190, 548], [110, 548], [50, 520], [38, 330], [54, 110], [88, 44], [124, 30]], 7, 4, 3);
  P.card(x, coat, '#d9a93a', { lw: 6 });
  x.save(); P.path(x, coat); x.clip(); x.strokeStyle = 'rgba(80,50,10,.35)'; x.lineWidth = 4; for (const fx of [92, 130, 178, 214]) { x.beginPath(); x.moveTo(fx, 120); x.quadraticCurveTo(fx - 8, 330, fx + 4, 548); x.stroke(); }
  x.fillStyle = 'rgba(255,250,220,.28)'; x.beginPath(); x.ellipse(110, 220, 18, 150, .05, 0, TAU); x.fill(); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(196, 0, 120, 560); x.restore();
  for (const s of [-1, 1]) { const sl = P.cutPoly([[150 + s * 58, 60], [150 + s * 98, 100], [150 + s * 110, 380], [150 + s * 80, 384], [150 + s * 62, 140]], 9 + s, 3, 2); P.card(x, sl, '#cf9e32', { lw: 5 }); }
  P.card(x, P.cutPoly([[112, 30], [188, 30], [178, 76], [122, 76]], 12, 2, 1.5), '#c08e2a', { lw: 4 });
  x.lineWidth = 4; x.strokeStyle = P.INK; x.beginPath(); x.moveTo(150, 70); x.lineTo(150, 548); x.stroke();
  for (const by of [130, 220, 310, 400]) { x.beginPath(); x.arc(164, by, 7, 0, TAU); x.fillStyle = '#2a2622'; x.fill(); }
  x.beginPath(); x.arc(150, 16, 10, Math.PI, 0); x.lineWidth = 5; x.strokeStyle = P.INK; x.stroke();
  P.grain(x, W2, H2, .6); return { c, info: { W: W2, H: H2, ax: 150, ay: 4 } }; })();
const OILSKIN = (() => { const m = cardMesh(oilskinC.c, oilskinC.info).mesh; const g = new THREE.Group(); g.add(m); KITCHEN.g.add(g); g.position.copy(KITCHEN.pegs[PEG]).add(v(.03, .02, 0)); g.rotation.y = Math.PI / 2; g.scale.setScalar(1.2); return g; })();
const BEDROOM = room(v(40, 0, 400), 4.8, 2.6, 4.2);
{ const B = BEDROOM, S = B.g, bz = -B.d / 2;
  const R = mulberry(31);
  [-1.5, 0, 1.5].forEach((bx, i) => {
    const bed = new THREE.Group(); bed.position.set(bx, 0, bz + 1.05); S.add(bed);
    for (const [dx, dz, hh] of [[-.42, -.98, 1.1], [.42, -.98, 1.1], [-.42, .98, .7], [.42, .98, .7]]) spar(v(dx, 0, dz), v(dx, hh, dz), .025, .025, bed, ironM);
    for (const [dz, hh] of [[-.98, 1.05], [-.98, .75], [.98, .66]]) spar(v(-.42, hh, dz), v(.42, hh, dz), .02, .02, bed, ironM);
    for (let k = 1; k < 5; k++) spar(v(-.42 + k * .168, .75, -.98), v(-.42 + k * .168, 1.05, -.98), .012, .012, bed, ironM);
    box(.82, .16, 1.9, mat('#d8d0bc', { roughness: 1 }), 0, .45, 0, bed);
    const pil = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 10), mat('#efebe0', { roughness: 1 })); pil.scale.set(1.2, .28, .55); pil.position.set(0, .59, -.72); pil.castShadow = true; bed.add(pil);
    const dent = new THREE.Mesh(new THREE.CircleGeometry(.12, 16), mat('#c8c2b2', { roughness: 1 })); dent.rotation.x = -Math.PI / 2; dent.position.set(.02, .675, -.72); bed.add(dent);
    // the blanket: a rumpled slab thrown back toward the foot
    const bg = new THREE.BoxGeometry(.9, .07, 1.25, 12, 1, 16), p = bg.attributes.position;
    for (let j = 0; j < p.count; j++) { const X = p.getX(j), Z = p.getZ(j); p.setY(j, p.getY(j) + Math.sin(Z * 9 + i) * .05 + Math.sin(X * 11 + Z * 4 + i * 2) * .03 + Math.max(0, -Z - .2) * .25 * (1 + Math.sin(X * 7) * .4)); }
    bg.computeVertexNormals(); const bl = new THREE.Mesh(bg, mat(['#7a2e26', '#4a5a6a', '#6a5a3a'][i], { roughness: 1 })); bl.position.set(0, .56, .32); bl.rotation.z = (R() - .5) * .08; bl.castShadow = bl.receiveShadow = true; bed.add(bl);
    const sht = new THREE.Mesh(new THREE.BoxGeometry(.86, .03, .35, 8, 1, 4), mat('#f2eee4', { roughness: 1 })); sht.position.set(0, .56, -.3); sht.rotation.x = .12; bed.add(sht);
  });
  roomWindow(S, v(B.w / 2 - .01, 1.5, -.2), -Math.PI / 2, .8, 1.0);
  box(.8, .5, .45, new THREE.MeshStandardMaterial({ map: tex(plankTex('#6a4a2e', 71, 6)), roughness: .9 }), -1.9, .25, bz + 2.6, S);
}

// the ghost outlines of coats that are gone: dashed paper outlines with a question mark, on the other pegs
const ghostC = (() => { const W2 = 300, H2 = 560, c = P.cv(W2 * 2, H2 * 2), x = c.getContext('2d'); x.scale(2, 2);
  const pts = [[150, 14], [176, 30], [212, 44], [246, 110], [262, 330], [250, 520], [190, 548], [110, 548], [50, 520], [38, 330], [54, 110], [88, 44], [124, 30]];
  x.setLineDash([22, 14]); x.lineWidth = 9; x.strokeStyle = '#f4efe2'; x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.stroke();
  x.setLineDash([]); x.font = '120px "Lilita One"'; x.fillStyle = 'rgba(244,239,226,.9)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 150, 290); return new THREE.CanvasTexture(c); })();
const ghosts = [0, 1, 2].filter(i => i !== PEG).map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.67, 1.26), new THREE.MeshBasicMaterial({ map: ghostC, transparent: true, depthWrite: false, opacity: 0 })); m.geometry.translate(0, -.6, 0); m.position.copy(KITCHEN.pegs[i]).add(v(.03, .02, 0)); m.rotation.y = Math.PI / 2; KITCHEN.g.add(m); return m; });
const K = KITCHEN, kz = 400, bz = 400;
const lampOn = (k) => { K.oil.emissiveIntensity = 2.2 * k; K.oilLight.intensity = 3.2 * k; K.fire.emissiveIntensity = 1.6 * k; K.fireLight.intensity = 2.2 * k; };
const views = {
  kitchen_wide: { desc: 'The whole kitchen from the far corner: the range, the table and chairs, the window. Room for 1-2 people standing.', mood: 'room',
    cam: u => [v(lerp(2.1, 1.9, u), 1.6, kz + lerp(2.0, 1.7, u)), v(-.6, 1.0, kz - .6), 50], spots: { a: [-.5, kz - .1], b: [.4, kz + .4], range: [.2, kz - .65] } },
  kitchen_range: { desc: 'At the black iron range: one person holding a hand out to the cold fire (or warm, if lit).', mood: 'room',
    cam: u => [v(lerp(1.5, 1.35, u), 1.3, kz + lerp(2.0, 1.6, u)), v(.45, .9, kz - 1.3), 46], spots: { a: [.2, kz - .65] } },
  kitchen_clock: { desc: 'Close on the wall clock (set its time with the clock option).', mood: 'room',
    cam: u => [v(-1.2 + lerp(.28, .18, u), 1.8, kz + lerp(-1.05, -1.4, u)), v(-1.2, 1.78, kz - 2.15), 34] },
  kitchen_table: { desc: 'The table set for a meal that was never finished, chairs pushed back; 1-3 people can sit or stand at it.', mood: 'room',
    cam: u => [v(lerp(.9, .7, u), 1.5, kz + lerp(2.3, 2.0, u)), v(-.5, .85, kz + .5), 44], spots: { a: [-.9, kz - .05], b: [-.1, kz - .05], c: [-.5, kz + 1.12] } },
  coat_pegs: { desc: 'The coat pegs by the door: one coat still hanging (the others gone, shown as dashed outlines when prop missing_coats is on).', mood: 'room',
    cam: u => { const pz = kz + lerp(-1.6, -.9, u); return [v(-.75, 1.5, pz + .55), v(-2.7, 1.45, pz), 40]; } },
  coat_closeup: { desc: 'A slow push in to the one coat swaying on its peg. A strong last shot.', mood: 'room',
    cam: u => [v(lerp(-.3, -1.65, u), lerp(1.45, 1.3, u), kz + lerp(.6, -.45, u)), v(-2.6, lerp(1.25, 1.2, u), kz + lerp(-.6, -.9, u)), lerp(44, 36, u)] },
  kitchen_door: { desc: 'Night, lamp and range lit: the outside door bangs open on the storm and one person runs out through it (flashback).', mood: 'flashback', lit: true,
    cam: u => [v(1.4, 1.45, kz + 2.1), v(-1.9, 1.1, kz - .1), 46], path: u => [lerp(-.5, -3.3, u), 0, kz + lerp(.55, .3, u)], spots: { a: [-.5, kz + .55] },
    frame(t, u) { K.door.rotation.y = -Math.min(1, u * 3) * 1.5 - Math.sin(t * 6) * .06; } },
  bedroom: { desc: 'The bedroom: three iron beds, blankets thrown back, pillows still dented, as if the sleepers left in a hurry.', mood: 'room',
    cam: u => [v(40 + lerp(1.1, .7, u), lerp(1.75, 1.6, u), bz + lerp(1.7, 1.2, u)), v(40 - .1, .6, bz - 1.7), 50], spots: { a: [41.4, bz + .6] } },
};
return { group: G, views, ground: () => 0, K,
  reset(t, sh) { lampOn(0); K.door.rotation.y = 0; K.pend.rotation.z = 0; ghosts.forEach(g => g.material.opacity = 0); OILSKIN.visible = true; OILSKIN.rotation.set(0, Math.PI / 2, 0); OILSKIN.rotation.z = Math.sin(t * 1.7) * .03; },
  lights(t, on) { if (on) { lampOn(1); K.pend.rotation.z = Math.sin(t * Math.PI) * .25; } },
  props: { missing_coats: (t, k) => ghosts.forEach(g => g.material.opacity = k), no_coat: () => { OILSKIN.visible = false; }, clock_running: t => { K.pend.rotation.z = Math.sin(t * Math.PI) * .25; } } };
}
