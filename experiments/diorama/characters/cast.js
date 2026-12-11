// The Hinterkaifeck cast and the model piece each figure becomes: painted layers a little apart in depth, a card-thick edge,
// optionally a turned wooden base. Shared by the design sheet and the teaser.
import * as THREE from 'three';
import { figure, CW, CH } from './draw.js';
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

// ---------- one model piece ----------
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const FH = 2.0, FW = FH * CW / CH, DEPTH = { backArm: -.07, legs: -.035, body: 0, head: .035, frontArm: .07, prop: .1 };
export function piece(spec, { base = true } = {}) {
  const g = new THREE.Group(), L = figure(spec), y = FH / 2 - FH * (CH - 962) / CH + .14;
  for (const [k, c] of Object.entries(L)) {
    const t = tex(c), geo = new THREE.PlaneGeometry(FW, FH);
    const front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .8 }));
    front.position.set(0, y, DEPTH[k]); front.castShadow = true; front.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5 }); g.add(front);
    // the card's thickness: a few slices of its cut edge, then a plain painted back
    for (let i = 1; i <= 4; i++) { const e = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, color: '#a8957a', roughness: 1 })); e.position.set(0, y, DEPTH[k] - i * .005); g.add(e); }
    const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, color: '#4a3a2c', roughness: 1 })); back.rotation.y = Math.PI; back.position.set(0, y, DEPTH[k] - .025); g.add(back); }
  g.userData.mats = []; g.traverse(o => { if (o.material) g.userData.mats.push(o.material); });
  if (!base) return g;
  // the turned wooden base
  const wood = new THREE.MeshStandardMaterial({ color: '#4a2c1a', roughness: .35 });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.52, .58, .14, 48), wood); b.position.y = .07; b.castShadow = b.receiveShadow = true; g.add(b);
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(.47, .52, .05, 48), new THREE.MeshStandardMaterial({ color: '#eef2f7', roughness: .9 })); b2.position.y = .16; b2.receiveShadow = true; g.add(b2);   // a little snow on top
  return g; }

