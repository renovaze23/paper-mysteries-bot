// The 2.5D cut-out figures as model pieces: painted layers a little apart in depth, a card-thick edge, a turned wooden base.
//   ?mode=card : frame(i) shows figure i alone with its design-sheet label;  ?mode=orbit : frame(t) circles the whole cast
import * as THREE from 'three';
import { CAST, piece } from './cast.js';
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const Q = new URLSearchParams(location.search), MODE = Q.get('mode') || 'card';
const W = +(Q.get('w') || 540), H = +(Q.get('h') || 960);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#1b1714');
const camera = new THREE.PerspectiveCamera(30, W / H, .1, 200);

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
