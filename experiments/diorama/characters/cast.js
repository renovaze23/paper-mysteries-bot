// The Hinterkaifeck cast and the model piece each figure becomes: painted layers a little apart in depth, a card-thick edge,
// optionally a turned wooden base. Shared by the design sheet and the teaser.
import * as THREE from 'three';
import { figure, PIVOT, CW, CH } from './draw.js';
export const CAST = [
  { name: 'Andreas Gruber', role: 'The farmer · 63', note: 'Found the footprints. Searched the farm with a lantern and a gun, and found no one.', seed: 3,
    hat: 'felt', hatCol: '#4a3a2c', band: '#241a12', hair: '#a29c92', beard: '#b9b3a8', browCol: '#8a847a', age: 63, skin: '#e2b28e', eyes: '#3d4a52',
    patch: true, pockets: true, watch: true, coat: '#3f3b34', waistcoat: '#5a4632', shirt: '#e6dcc6', trousers: '#4a4036', boots: '#2a1d14', coatLen: 610, pose: 'raise', prop: 'lantern' },
  { name: 'Cäzilia Gruber', role: 'His wife · 72', note: 'Ran the house and the dairy.', seed: 5,
    scarf: '#3b4a5e', age: 72, skin: '#e8bfa0', eyes: '#4a3a2a', hair: '#bdb6aa', skirt: true, coat: '#2e2a33', coatLen: 905, apron: '#d9d0ba', shawl: '#6b4c3a', boots: '#2a1d14', pose: 'hold', prop: 'pail' },
  { name: 'Viktoria Gabriel', role: 'Their daughter · 35', note: 'A widow. Sang in the church choir.', seed: 9,
    hair: '#4e3220', bun: true, age: 35, skin: '#eec4a4', eyes: '#3a5a6a', smile: 2, skirt: true, coat: '#3b2f3a', coatLen: 905, lace: true, collar: '#efe8da', belt: '#2a1f22', boots: '#2a1d14', pose: 'book', prop: 'book' },
  { name: 'Maria Baumgartner', role: 'The new maid · 44', note: 'Arrived at the farm on the last day.', seed: 13,
    hat: 'cloche', hatCol: '#6a3b3b', band: '#2e1e1e', hair: '#6a4a30', age: 44, skin: '#e9c0a0', eyes: '#4a3a2a', skirt: true, coat: '#6b5a46', coatLen: 905, buttons: true, pockets: true, collar: '#8a7458', boots: '#2a1d14', pose: 'hold', prop: 'case' },
  { name: 'Georg Reingruber', role: 'Inspector, Munich police', note: 'Led the investigation in April 1922.', seed: 17,
    hat: 'bowler', hatCol: '#1f1b19', hair: '#3a2a20', mustache: '#3a2a20', browCol: '#2a1e16', brow: 2, age: 45, skin: '#e2b494', eyes: '#3a3a3a',
    coat: '#3a3d44', coatLen: 790, lapels: true, buttons: true, pockets: true, pocketSquare: true, watch: true, shirt: '#ece6da', trousers: '#2e2f33', boots: '#15100c', gloves: '#2a2420', pose: 'book', prop: 'notebook' },
  { name: 'The Stranger', role: 'Never identified', note: 'Footprints in, none out. Seen by no one.', seed: 21,
    hat: 'stranger', hatCol: '#1a1816', band: '#0c0b0a', faceless: true, snow: true, upCollar: true, skin: '#2a2622', coat: '#1d1c22', coatLen: 880, buttons: true, trousers: '#1a1a1e', boots: '#0e0c0a', gloves: '#141214', pose: 'down' },
];

// ---------- the puppet: each painted layer on a joint ----------
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const FH = 2.0, FW = FH * CW / CH, Y0 = FH / 2 - FH * (CH - 962) / CH;   // the plane's centre height, feet on y = 0
const Z = { backArm: -.07, legL: -.045, legR: -.03, body: 0, head: .035, frontArm: .07, prop: .1 };
const at = ([x, y]) => new THREE.Vector3((x / CW - .5) * FW, Y0 + (.5 - y / CH) * FH, 0);
function card(t, z, off, mats) {   // a painted card with a cut edge and a plain back, offset from its joint
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(FW, FH);
  const front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .8 }));
  front.castShadow = true; front.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5 });
  front.position.set(off.x, off.y, z); g.add(front); mats.push(front.material);
  for (let i = 1; i <= 4; i++) { const e = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, color: '#a8957a', roughness: 1 })); e.position.set(off.x, off.y, z - i * .005); g.add(e); mats.push(e.material); }
  const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, color: '#4a3a2c', roughness: 1 })); back.rotation.y = Math.PI; back.position.set(off.x, off.y, z - .025); g.add(back); mats.push(back.material);
  return { g, front }; }
export function puppet(spec) {
  const L = figure(spec), mats = [], root = new THREE.Group(), C = at([CW / 2, CH / 2]);
  const joint = (k, parent, parentPivot, layers) => { const j = new THREE.Group(); j.position.copy(at(PIVOT[k]).sub(parentPivot ? at(parentPivot) : new THREE.Vector3())); parent.add(j);
    const cards = layers.map(n => card(tex(L[n]), Z[n], C.clone().sub(at(PIVOT[k])), mats)); cards.forEach(c => j.add(c.g)); return { j, cards }; };
  const legL = joint('legL', root, null, ['legL']), legR = joint('legR', root, null, ['legR']);
  const body = joint('body', root, null, ['body']);
  const head = joint('head', body.j, PIVOT.body, ['head']);
  const backArm = joint('backArm', body.j, PIVOT.body, ['backArm']);
  const frontArm = joint('frontArm', body.j, PIVOT.body, ['frontArm', 'prop']);
  const lantern = new THREE.Object3D(); lantern.position.copy(at(PIVOT.lantern).sub(at(PIVOT.frontArm))).setZ(Z.prop + .04); frontArm.j.add(lantern);
  const headTex = head.cards[0].front.material.map, blinkTex = tex(L.headBlink);
  const P0 = { body: body.j.position.clone(), head: head.j.position.clone(), root: new THREE.Vector3() };
  const seed = (spec.seed || 1) * 1.37;
  // pose: walk {amp, ph}, headTurn, headTilt, lean, armF, armB, raise, blink, t
  function pose(p) {
    const t = p.t || 0, w = p.walk || { amp: 0, ph: 0 }, s = Math.sin(w.ph), c = Math.cos(w.ph);
    legL.j.rotation.z = .34 * s * w.amp; legR.j.rotation.z = -.34 * s * w.amp;
    const bob = w.amp * .03 * Math.abs(c), breathe = 1 + .007 * Math.sin(t * 2.1 + seed);
    body.j.position.set(P0.body.x, P0.body.y + bob, P0.body.z); legL.j.position.y = at(PIVOT.legL).y + bob; legR.j.position.y = at(PIVOT.legR).y + bob;
    body.j.scale.set(1, breathe, 1);
    body.j.rotation.z = (p.lean || 0) + w.amp * .03 * s + (1 - w.amp) * .014 * Math.sin(t * .63 + seed);
    head.j.rotation.z = (p.headTilt || 0) + .025 * Math.sin(t * .9 + seed * 2) + w.amp * .02 * c;
    head.j.rotation.y = (p.headTurn || 0) * .55; head.j.position.x = P0.head.x + (p.headTurn || 0) * .02;
    backArm.j.rotation.z = (p.armB || 0) - .26 * s * w.amp + (1 - w.amp) * .03 * Math.sin(t * 1.1 + seed);
    frontArm.j.rotation.z = (p.armF || 0) + (p.raise || 0) + .2 * s * w.amp * (p.raise ? .3 : 1) + (1 - w.amp) * .03 * Math.sin(t * 1.3 + seed + 1);
    head.cards[0].front.material.map = p.blink ? blinkTex : headTex; }
  // a blink every few seconds, at its own rhythm
  const blinkAt = t => { const period = 3.1 + (seed % 1.7); const k = (t + seed) % period; return k < .13; };
  root.userData.mats = mats;
  return { root, pose, lantern, blinkAt, parts: { legL, legR, body, head, backArm, frontArm } }; }

// the design sheet's model piece: the puppet at rest on a turned wooden base
export function piece(spec, { base = true } = {}) {
  const r = puppet(spec); r.pose({ t: 0 }); const g = new THREE.Group(); r.root.position.y = base ? .14 : 0; g.add(r.root); g.userData.mats = r.root.userData.mats; g.userData.rig = r;
  if (!base) return g;
  const wood = new THREE.MeshStandardMaterial({ color: '#4a2c1a', roughness: .35 });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.52, .58, .14, 48), wood); b.position.y = .07; b.castShadow = b.receiveShadow = true; g.add(b);
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(.47, .52, .05, 48), new THREE.MeshStandardMaterial({ color: '#eef2f7', roughness: .9 })); b2.position.y = .16; b2.receiveShadow = true; g.add(b2);
  return g; }
