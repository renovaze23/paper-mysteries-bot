// The 2.5D cut-out figures as model pieces: painted layers a little apart in depth, a card-thick edge, a turned wooden base.
//   ?mode=card : frame(i) shows figure i alone with its design-sheet label;  ?mode=orbit : frame(t) circles the whole cast
import * as THREE from 'three';
import { figure, CW, CH } from './draw.js';
const Q = new URLSearchParams(location.search), MODE = Q.get('mode') || 'card';
const W = +(Q.get('w') || 540), H = +(Q.get('h') || 960);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#1b1714');
const camera = new THREE.PerspectiveCamera(30, W / H, .1, 200);

const CAST = [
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
function piece(spec) {
  const g = new THREE.Group(), L = figure(spec), y = FH / 2 - FH * (CH - 962) / CH + .14;
  for (const [k, c] of Object.entries(L)) {
    const t = tex(c), geo = new THREE.PlaneGeometry(FW, FH);
    const front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .8 }));
    front.position.set(0, y, DEPTH[k]); front.castShadow = true; front.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5 }); g.add(front);
    // the card's thickness: a few slices of its cut edge, then a plain painted back
    for (let i = 1; i <= 4; i++) { const e = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, color: '#a8957a', roughness: 1 })); e.position.set(0, y, DEPTH[k] - i * .005); g.add(e); }
    const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, color: '#4a3a2c', roughness: 1 })); back.rotation.y = Math.PI; back.position.set(0, y, DEPTH[k] - .025); g.add(back); }
  // the turned wooden base
  const wood = new THREE.MeshStandardMaterial({ color: '#4a2c1a', roughness: .35 });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.52, .58, .14, 48), wood); b.position.y = .07; b.castShadow = b.receiveShadow = true; g.add(b);
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(.47, .52, .05, 48), new THREE.MeshStandardMaterial({ color: '#eef2f7', roughness: .9 })); b2.position.y = .16; b2.receiveShadow = true; g.add(b2);   // a little snow on top
  return g; }

// ---------- the set: a table and a backdrop like a photographer's sweep ----------
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#3a2a20', roughness: .6 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
{ const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d'); const gr = g.createRadialGradient(256, 380, 40, 256, 420, 640);
  gr.addColorStop(0, '#5d5249'); gr.addColorStop(1, '#17130f'); g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 20000; i++) { g.fillStyle = Math.random() > .5 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.04)'; g.fillRect(Math.random() * 512, Math.random() * 1024, 2, 2); }
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ map: tex(c) })); bd.position.set(0, 5, -5); scene.add(bd); }
scene.add(new THREE.HemisphereLight('#c8d4ee', '#2a2018', .7));
const key = new THREE.SpotLight('#ffe0b8', 90, 0, .5, .8, 1.4); key.position.set(-4, 6, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0005; scene.add(key, key.target);
const rim = new THREE.DirectionalLight('#9fb8ff', 1.6); rim.position.set(4, 4, -5); scene.add(rim);
const fill = new THREE.DirectionalLight('#ffd9b0', .5); fill.position.set(3, 2, 6); scene.add(fill);

const pieces = CAST.map(piece); pieces.forEach(p => scene.add(p));

// ---------- labels ----------
const out = document.createElement('canvas'); out.width = W; out.height = H; const ox = out.getContext('2d');
function label(c) {
  const u = W / 540;
  const gr = ox.createLinearGradient(0, H * .79, 0, H * .84); gr.addColorStop(0, 'rgba(20,15,12,0)'); gr.addColorStop(1, 'rgba(20,15,12,.94)'); ox.fillStyle = gr; ox.fillRect(0, H * .79, W, H * .21);
  ox.textAlign = 'left'; ox.fillStyle = '#c9a86a'; ox.font = `600 ${13 * u}px Georgia, serif`; ox.letterSpacing = `${3 * u}px`; ox.fillText('HINTERKAIFECK · 1922', 28 * u, H * .855);
  ox.letterSpacing = '0px'; ox.fillStyle = '#f4efe6'; ox.font = `700 ${30 * u}px Georgia, serif`; ox.fillText(c.name, 28 * u, H * .895);
  ox.fillStyle = '#d8cdb8'; ox.font = `italic ${17 * u}px Georgia, serif`; ox.fillText(c.role, 28 * u, H * .925);
  ox.fillStyle = '#a89c88'; ox.font = `${14 * u}px Georgia, serif`;
  const words = c.note.split(' '); let row = '', y = H * .953; for (const w of words) { if (ox.measureText(row + w).width > W - 56 * u) { ox.fillText(row, 28 * u, y); row = ''; y += 18 * u; } row += w + ' '; } ox.fillText(row, 28 * u, y); }

window.DUR = 8;
window.frame = t => {
  if (MODE === 'card') {
    const i = Math.round(t) % CAST.length; pieces.forEach((p, k) => { p.visible = k === i; p.position.set(0, 0, 0); p.rotation.y = -.42; });
    camera.position.set(.95, 1.35, 4.7); camera.lookAt(0, .86, 0); key.target.position.set(0, 1, 0);
  } else {
    // the cast in two staggered rows on the table, the camera drifting round them
    pieces.forEach((p, k) => { p.visible = true; const row = k < 3 ? 0 : 1, col = row ? k - 3 : k; p.position.set((col - 1) * 1.35 + (row ? .67 : 0), 0, row ? -1.2 : 0); p.rotation.y = (col - 1) * -.12; });
    pieces[5].position.set(0, 0, -2.6); pieces[5].rotation.y = 0;   // the stranger stands behind them all
    const a = -.55 + t / window.DUR * 1.1; camera.position.set(Math.sin(a) * 9, 2.6 + Math.sin(t * .4) * .2, Math.cos(a) * 9); camera.lookAt(0, 1.0, -1); key.target.position.set(0, 1, -1);
  }
  renderer.render(scene, camera);
  ox.clearRect(0, 0, W, H); ox.drawImage(renderer.domElement, 0, 0); if (MODE === 'card') label(CAST[Math.round(t) % CAST.length]);
  return out.toDataURL('image/jpeg', .93).split(',')[1];
};
window.READY = true;
