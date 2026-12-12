// Set: a Tokyo suburb in December 2000, and the rooms of one house. Outside: a narrow lane with no pavement, concrete utility
// poles hung with sagging wires, a glowing drinks vending machine, a grey block wall with a gate and a letterbox; a two-storey
// family house in cream siding with a dark tiled roof, a small balcony, a New Year rope wreath on the door, and a little
// frosted bathroom window high on the side that faces a dark park; the grandmother's house right next door. Inside, each room
// its own group far from the street: the living room (a beige computer with a CRT, a wall clock, a framed family photo, a
// calendar on December 2000), the kitchen (a fridge with its freezer drawer), the upstairs bathroom with the window, and a
// police evidence room. Made for the Setagaya case (2000). The family is never shown: only the photo frame of four paper silhouettes.
import { THREE, P, mulberry, TAU, tex, v, lerp, box, mat, cardFlat, noiseCanvas, plankTex, winM, windowsGlow, glowT } from '../core.js';
export const desc = 'A Tokyo suburb in 2000 and the rooms of a family house: the lane at night with utility poles, wires, a vending machine and a block wall; the cream two-storey house with a New Year wreath and a small upstairs bathroom window over a dark park; the grandmother\'s house next door; inside, the living room with a beige computer, the kitchen fridge and freezer, the small bathroom, and a police evidence room.';
export const opts = { clock: 'the living-room wall clock as [hour, minute] (default [1, 18])', screen: 'text on the computer screen (default a dial-up connect box)' };

// ---------- canvases ----------
function sidingC(seed, base) {   // horizontal siding boards with a faint grain and grime under each lap
  const c = noiseCanvas(512, seed, base, ['#ffffff', '#d8d0c0', '#c8c0b0'], .12, 300, 10), x = c.getContext('2d');
  for (let y = 0; y < 512; y += 32) { x.fillStyle = 'rgba(40,30,20,.16)'; x.fillRect(0, y + 26, 512, 6); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, y, 512, 3); }
  const R = mulberry(seed + 5); for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(60,55,45,${.06 * R()})`; x.fillRect(R() * 512, R() * 512, 2 + R() * 3, 40 + R() * 120); }
  return c;
}
function tileC(seed) {   // dark grey kawara roof tiles, rounded rows
  const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#2e3236'; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) for (let k = -1; k < 12; k++) { const bx = k * 46 + (r % 2) * 23, by = r * 32;
    const g = x.createLinearGradient(bx, 0, bx + 44, 0); g.addColorStop(0, '#22262a'); g.addColorStop(.5, `rgb(${70 + R() * 14},${76 + R() * 14},${84 + R() * 12})`); g.addColorStop(1, '#22262a');
    x.fillStyle = g; x.fillRect(bx, by, 44, 30); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(bx, by + 26, 44, 5); }
  return c;
}
function blockC(seed) {   // a concrete block wall: grey blocks, a pattern row with holes
  const c = noiseCanvas(512, seed, '#8a8a84', ['#6e6e68', '#a2a29a', '#7a7a74'], .3, 600, 8), x = c.getContext('2d');
  x.strokeStyle = 'rgba(40,40,36,.55)'; x.lineWidth = 4;
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) x.strokeRect(k * 128 + (r % 2) * 64 - 64, r * 128, 128, 128);
  x.fillStyle = '#2a2a26'; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(k * 128 + 64, 192, 26, 0, TAU); x.fill(); }   // the decorative holed blocks
  return c;
}
function asphaltC(seed) {
  const c = noiseCanvas(512, seed, '#3a3a3c', ['#2a2a2c', '#4a4a4c', '#323234'], .4, 2400, 3), x = c.getContext('2d');
  x.fillStyle = 'rgba(235,235,225,.85)'; x.fillRect(0, 40, 512, 10); x.fillRect(0, 462, 512, 10);   // the white edge lines of a lane
  return c;
}
function vendC() {   // the face of a drinks vending machine: three rows of cans behind glass, price buttons, the coin slot
  const c = P.cv(256, 512), x = c.getContext('2d'); x.fillStyle = '#e8eef4'; x.fillRect(0, 0, 256, 512);
  x.fillStyle = '#2a6ac8'; x.fillRect(0, 0, 256, 40); x.fillStyle = '#fff'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.fillText('DRINK', 128, 30);
  const cols = ['#d83a2a', '#2a8a4a', '#e8b02a', '#3a5ad8', '#8a4a2a', '#e8e8e8', '#2ab0c8', '#c82a6a'];
  for (let r = 0; r < 3; r++) { x.fillStyle = '#f8fbff'; x.fillRect(12, 56 + r * 96, 232, 80);
    for (let k = 0; k < 6; k++) { x.fillStyle = cols[(r * 3 + k) % cols.length]; x.fillRect(22 + k * 37, 64 + r * 96, 26, 50); x.fillStyle = 'rgba(255,255,255,.45)'; x.fillRect(25 + k * 37, 66 + r * 96, 5, 46);
      x.fillStyle = '#1a1a1a'; x.fillRect(22 + k * 37, 120 + r * 96, 26, 10); x.fillStyle = '#4af07a'; x.fillRect(26 + k * 37, 122 + r * 96, 6, 6); } }
  x.fillStyle = '#c8ccd2'; x.fillRect(12, 352, 232, 150); x.fillStyle = '#1a1a1a'; x.fillRect(40, 440, 176, 40); x.fillRect(180, 370, 40, 50);
  return c;
}
function wreathC() {   // shimekazari: a twisted straw rope, white paper zigzags, a small orange and fern
  const c = P.cv(256, 300), x = c.getContext('2d');
  x.strokeStyle = '#c8a050'; x.lineWidth = 22; x.lineCap = 'round'; x.beginPath(); x.arc(128, 120, 70, Math.PI * .1, Math.PI * .9, true); x.stroke();
  x.strokeStyle = '#8a6a30'; x.lineWidth = 3; for (let a = 0; a < 18; a++) { const t = Math.PI * (.1 + a * .045); x.beginPath(); x.moveTo(128 + Math.cos(t) * 60, 120 - Math.sin(t) * 60); x.lineTo(128 + Math.cos(t + .1) * 80, 120 - Math.sin(t + .1) * 80); x.stroke(); }
  x.fillStyle = '#2a7a3a'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(128 + s * 40, 190, 34, 14, s * .5, 0, TAU); x.fill(); }
  x.fillStyle = '#f4f4f0'; x.strokeStyle = '#555'; x.lineWidth = 2; for (const s of [-1, 1]) { x.beginPath(); let px = 128 + s * 22, py = 170; x.moveTo(px, py);
    for (let k = 0; k < 4; k++) { px += s * 14; py += 22; x.lineTo(px, py); px -= s * 14; py += 8; x.lineTo(px, py); } x.lineTo(px - s * 10, py); x.closePath(); x.fill(); x.stroke(); }
  x.fillStyle = '#ff8a1a'; x.beginPath(); x.arc(128, 175, 26, 0, TAU); x.fill(); x.fillStyle = '#2a6a2a'; x.fillRect(122, 144, 12, 10);
  return c;
}
function curtainC(col) { const c = P.cv(128, 256), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 128, 256); for (let k = 0; k < 8; k++) { x.fillStyle = `rgba(0,0,0,${k % 2 ? .12 : .02})`; x.fillRect(k * 16, 0, 16, 256); } return c; }
function photoC() {   // the framed family photo: four paper silhouettes, two tall and two small, in front of a warm sky
  const c = P.cv(300, 240), x = c.getContext('2d'); x.fillStyle = '#5a3a24'; x.fillRect(0, 0, 300, 240); x.fillStyle = '#f0e4c8'; x.fillRect(16, 16, 268, 208);
  const g = x.createLinearGradient(0, 24, 0, 216); g.addColorStop(0, '#f6c88a'); g.addColorStop(1, '#e89a6a'); x.fillStyle = g; x.fillRect(26, 26, 248, 188);
  x.fillStyle = '#3a2a24'; for (const [cx, h] of [[82, 120], [130, 112], [180, 74], [222, 64]]) { x.beginPath(); x.arc(cx, 214 - h, h * .17, 0, TAU); x.fill(); x.beginPath(); x.ellipse(cx, 214 - h * .38, h * .22, h * .44, 0, 0, TAU); x.fill(); }
  return c;
}
function calendarC() {   // December 2000: the 30th ringed
  const c = P.cv(256, 320), x = c.getContext('2d'); x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, 256, 320); x.fillStyle = '#c83a2a'; x.fillRect(0, 0, 256, 70);
  x.fillStyle = '#fff'; x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.fillText('12', 128, 34); x.font = '18px sans-serif'; x.fillText('DECEMBER 2000', 128, 60);
  x.fillStyle = '#333'; x.font = '15px sans-serif'; let d = 1;
  for (let r = 0; r < 6; r++) for (let k = 0; k < 7; k++) { const i = r * 7 + k - 5; if (i < 0 || i > 30) continue; x.fillStyle = k === 0 ? '#c83a2a' : '#333'; x.fillText(String(i + 1), 22 + k * 35, 100 + r * 36); }
  x.strokeStyle = '#c83a2a'; x.lineWidth = 3; x.beginPath(); x.arc(22 + 6 * 35, 100 + 4 * 36 - 5, 15, 0, TAU); x.stroke();   // the 30th (a Saturday)
  return c;
}
function screenC(txt) {   // a 2000 desktop: teal background, a grey dial-up box, the clock in the taskbar
  const c = P.cv(400, 300), x = c.getContext('2d'); x.fillStyle = '#2a8a8a'; x.fillRect(0, 0, 400, 300);
  x.fillStyle = '#c0c0c0'; x.fillRect(0, 276, 400, 24); x.fillStyle = '#fff'; x.fillRect(0, 276, 400, 2); x.fillStyle = '#d8d8d8'; x.fillRect(4, 279, 54, 18);
  x.fillStyle = '#000'; x.font = 'bold 12px sans-serif'; x.fillText('Start', 14, 292); x.fillStyle = '#d8d8d8'; x.fillRect(336, 279, 60, 18); x.fillStyle = '#000'; x.font = '13px sans-serif'; x.fillText('1:18 AM', 342, 292);
  x.fillStyle = '#c0c0c0'; x.fillRect(70, 80, 260, 130); x.fillStyle = '#0a246a'; x.fillRect(70, 80, 260, 22); x.fillStyle = '#fff'; x.font = 'bold 13px sans-serif'; x.fillText(txt || 'Connecting...', 78, 96);
  x.fillStyle = '#000'; x.font = '13px sans-serif'; x.fillText('Dialing...', 90, 132); x.fillText('Verifying user name and password', 90, 152);
  x.fillStyle = '#fff'; x.fillRect(90, 166, 220, 14); x.fillStyle = '#0a246a'; for (let k = 0; k < 9; k++) x.fillRect(92 + k * 14, 168, 11, 10);
  for (let k = 0; k < 4; k++) { x.fillStyle = '#f4f4f4'; x.fillRect(14, 14 + k * 58, 34, 30); x.fillStyle = '#fff'; x.font = '10px sans-serif'; x.fillText(['My Computer', 'Documents', 'Internet', 'Recycle'][k], 6, 58 + k * 58); }
  return c;
}
function firstAidC() {   // the lid of a white first-aid box, red cross
  const c = P.cv(256, 180), x = c.getContext('2d'); x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, 256, 180); x.strokeStyle = '#999'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 176);
  x.fillStyle = '#d83030'; x.fillRect(108, 40, 40, 100); x.fillRect(78, 70, 100, 40); return c;
}
// evidence on the table, each a flat paper cut-out with a yellow numbered tent beside it
function itemC(kind) {
  const c = P.cv(320, 320), x = c.getContext('2d'); x.lineJoin = 'round'; x.strokeStyle = '#141414'; x.lineWidth = 6;
  const sh = (pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); x.stroke(); };
  if (kind === 'jacket') { sh([[110, 30], [210, 30], [290, 80], [270, 160], [240, 140], [240, 300], [80, 300], [80, 140], [50, 160], [30, 80]], '#26304a'); x.strokeStyle = '#4a5878'; x.lineWidth = 3; x.beginPath(); x.moveTo(160, 40); x.lineTo(160, 296); x.stroke(); for (let k = 0; k < 6; k++) { x.fillStyle = '#8a8a8a'; x.fillRect(156, 70 + k * 36, 8, 4); } }
  if (kind === 'hat') { x.fillStyle = '#1e1e22'; x.beginPath(); x.ellipse(160, 210, 130, 40, 0, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.ellipse(160, 160, 80, 80, 0, Math.PI, 0); x.lineTo(240, 200); x.lineTo(80, 200); x.closePath(); x.fill(); x.stroke(); }
  if (kind === 'bag') { x.fillStyle = '#3a4a3a'; x.beginPath(); x.roundRect(60, 110, 200, 120, 30); x.fill(); x.stroke(); x.strokeStyle = '#141414'; x.lineWidth = 12; x.beginPath(); x.moveTo(20, 140); x.lineTo(60, 150); x.moveTo(260, 150); x.lineTo(300, 140); x.stroke(); x.lineWidth = 3; x.strokeStyle = '#aab'; x.beginPath(); x.moveTo(80, 150); x.lineTo(240, 150); x.stroke(); }
  if (kind === 'gloves') { for (const s of [0, 1]) { x.save(); x.translate(110 + s * 100, 170); x.rotate((s ? 1 : -1) * .2); sh([[-40, 90], [-40, -10], [-50, -60], [-30, -62], [-22, -20], [-18, -90], [0, -92], [4, -30], [10, -96], [28, -94], [26, -24], [36, -84], [52, -80], [44, 0], [40, 90]], '#2a2a2a'); x.restore(); } }
  if (kind === 'cloth') { sh([[60, 80], [260, 60], [270, 250], [70, 270]], '#e8e4d8'); x.strokeStyle = '#8a9ab8'; x.lineWidth = 4; x.strokeRect(84, 92, 160, 150); }
  if (kind === 'print') { x.fillStyle = '#fbfaf4'; x.fillRect(20, 20, 280, 280); x.strokeStyle = '#999'; x.lineWidth = 2; x.strokeRect(20, 20, 280, 280);
    x.strokeStyle = '#1a1a1a'; x.lineWidth = 4; for (let k = 0; k < 11; k++) { x.beginPath(); x.ellipse(160, 170, 20 + k * 9, 30 + k * 11, .1, Math.PI * (1.05 - k * .01), Math.PI * (2.0 + k * .02)); x.stroke(); }
    x.fillStyle = '#1a1a1a'; x.font = '20px monospace'; x.fillText('LATENT PRINT', 70, 290); }
  return c;
}
function tentC(n) { const c = P.cv(96, 96), x = c.getContext('2d'); x.fillStyle = '#f2c42a'; x.fillRect(0, 0, 96, 96); x.strokeStyle = '#1a1a1a'; x.lineWidth = 5; x.strokeRect(3, 3, 90, 90); x.fillStyle = '#1a1a1a'; x.font = 'bold 60px sans-serif'; x.textAlign = 'center'; x.fillText(String(n), 48, 70); return c; }
// the police poster: a black silhouette, the items, and NAME: ?
function posterC() {
  const c = P.cv(360, 500), x = c.getContext('2d'); x.fillStyle = '#f8f6ee'; x.fillRect(0, 0, 360, 500); x.fillStyle = '#c82a2a'; x.fillRect(0, 0, 360, 70);
  x.fillStyle = '#fff'; x.font = 'bold 36px sans-serif'; x.textAlign = 'center'; x.fillText('WANTED', 180, 48);
  x.fillStyle = '#d8d4c8'; x.fillRect(60, 90, 240, 250); x.fillStyle = '#121212'; x.beginPath(); x.arc(180, 170, 50, 0, TAU); x.fill(); x.beginPath(); x.ellipse(180, 330, 100, 110, 0, Math.PI, 0); x.fill();
  x.fillStyle = '#f8f6ee'; x.font = 'bold 70px sans-serif'; x.fillText('?', 180, 196);
  x.fillStyle = '#1a1a1a'; x.font = 'bold 30px sans-serif'; x.fillText('NAME:  ?', 180, 390); x.font = '18px sans-serif'; x.fillText('Setagaya, Tokyo  -  Dec. 2000', 180, 425); x.fillText('Fingerprints  •  DNA  •  Clothes', 180, 455);
  return c;
}

export function build(E) {
const G = new THREE.Group(); E.scene.add(G);
const O = E.opts || {}, R = mulberry(2000);
const CLOCK = Array.isArray(O.clock) && O.clock.length >= 2 ? [+O.clock[0] % 12, +O.clock[1] % 60] : [1, 18];
const roadM = new THREE.MeshStandardMaterial({ map: tex(asphaltC(3), [1, 6]), roughness: .8 });
const sidM = new THREE.MeshStandardMaterial({ map: tex(sidingC(11, '#e6dcc4'), [2, 2]), roughness: .9 });
const sid2M = new THREE.MeshStandardMaterial({ map: tex(sidingC(13, '#c8ccc8'), [2, 2]), roughness: .9 });
const tileM = new THREE.MeshStandardMaterial({ map: tex(tileC(5), [3, 2]), roughness: .7 });
const blockM = new THREE.MeshStandardMaterial({ map: tex(blockC(7), [3, 1]), roughness: .95 });
const frameM = mat('#2a2622'), alumM = mat('#9aa0a6', { metalness: .6, roughness: .4 }), concM = mat('#9a9a94'), darkM = mat('#0a0a0c');
const doorM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#5a3e2a', 31, 4)), roughness: .8 });

// ---------- the street ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat('#2e2e2a')); ground.rotation.x = -Math.PI / 2; ground.position.y = -.01; ground.receiveShadow = true; G.add(ground);
const lane = new THREE.Mesh(new THREE.PlaneGeometry(60, 4.2), roadM); lane.rotation.x = -Math.PI / 2; lane.position.set(4, 0, 4.2); lane.receiveShadow = true; G.add(lane);
const yard = new THREE.Mesh(new THREE.PlaneGeometry(22, 2), mat('#5a5a50')); yard.rotation.x = -Math.PI / 2; yard.position.set(3, .005, 1.0); G.add(yard);
// the block wall along the front, a gap for the gate; a letterbox on a post
for (const [x0, x1] of [[-3.8, .9], [2.3, 7.0], [7.6, 12.0]]) box(x1 - x0, 1.2, .16, blockM, (x0 + x1) / 2, .6, 1.95, G);
for (const x of [.9, 2.3, 7.0, 7.6]) box(.24, 1.35, .24, concM, x, .67, 1.95, G);
const gate = new THREE.Group(); gate.position.set(.95, 0, 1.95); G.add(gate); for (let k = 0; k < 8; k++) box(.03, 1.0, .03, alumM, .1 + k * .17, .55, 0, gate, false); box(1.3, .04, .04, alumM, .65, 1.02, 0, gate, false); box(1.3, .04, .04, alumM, .65, .1, 0, gate, false);
box(.3, .36, .2, mat('#c8322a'), 2.6, 1.0, 2.15, G);   // a red letterbox on the wall
// the family house: front face at z = 0, x from -3.5 to 3.5, two floors of 2.7 m
const H = new THREE.Group(); G.add(H);
box(7, 5.4, 6, sidM, 0, 2.7, -3, H);
const gable = (cx, cz, w, d, y, m, parent) => { const sh = new THREE.Shape(); sh.moveTo(-d / 2 - .5, 0); sh.lineTo(0, 1.5); sh.lineTo(d / 2 + .5, 0); sh.closePath();
  const r = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: w + .8, bevelEnabled: false }), m); r.rotation.y = Math.PI / 2; r.position.set(cx - (w + .8) / 2, y, cz); r.castShadow = r.receiveShadow = true; parent.add(r);
  const end = new THREE.Shape(); end.moveTo(-d / 2, 0); end.lineTo(0, 1.4); end.lineTo(d / 2, 0); end.closePath();
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ShapeGeometry(end), sidM); e.rotation.y = s * Math.PI / 2; e.position.set(cx + s * w / 2, y, cz); parent.add(e); } };
gable(0, -3, 7, 6, 5.4, tileM, H);
box(7.4, .12, .5, mat('#e8e4dc'), 0, 2.75, .2, H);   // the band between the floors
// windows: aluminium frames, frosted or lit; curtains inside the upstairs ones
const winG = (x, y, z, ry, w, h, lit = true, parent = H) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const gl = box(w, h, .04, lit ? winM : mat('#20262c', { roughness: .2, metalness: .3 }), 0, 0, 0, g, false);
  box(w + .08, .06, .08, alumM, 0, h / 2, .02, g, false); box(w + .08, .06, .08, alumM, 0, -h / 2, .02, g, false); box(.05, h, .07, alumM, 0, 0, .02, g, false);
  for (const s of [-1, 1]) box(.06, h + .06, .08, alumM, s * (w / 2 + .02), 0, .02, g, false); return { g, gl }; };
winG(-1.6, 1.3, .03, 0, 1.6, 1.3, false);   // the living-room window downstairs (dark)
const LR = winG(-1.6, 1.3, .02, 0, 1.6, 1.3, false); LR.gl.material = new THREE.MeshStandardMaterial({ color: '#0a1418', emissive: '#4aa0ff', emissiveIntensity: 0, roughness: .3 });   // the computer's blue glow can show here
const upL = winG(-1.4, 4.1, .03, 0, 1.3, 1.1, true); const upR = winG(1.5, 4.1, .03, 0, 1.3, 1.1, true);
// the lit upstairs window has a warm curtain drawn: a shadow can cross it
const curtain = cardFlat(curtainC('#f0c890'), 1.2, 1.0, v(-1.4, 3.6, .06), H, { emissive: '#ffcf8a', emissiveIntensity: .9 });
// the balcony on the upper floor, over the door
const bal = new THREE.Group(); bal.position.set(1.5, 2.8, .45); H.add(bal); box(2.4, .1, .9, concM, 0, 0, 0, bal); for (let k = 0; k < 12; k++) box(.03, .9, .03, alumM, -1.15 + k * .21, .5, .42, bal, false); box(2.4, .05, .05, alumM, 0, .95, .42, bal, false);
// the front door: dark wood with a glass slit, a porch lamp, the New Year wreath
box(1.0, 2.1, .08, doorM, 1.5, 1.05, .05, H); box(.12, 1.4, .02, winM, 1.85, 1.2, .1, H, false); box(1.3, .08, .6, concM, 1.5, 2.2, .3, H);
const wreath = cardFlat(wreathC(), .5, .58, v(1.5, 1.35, .11), H);
const porch = new THREE.PointLight('#ffd8a0', 1.2, 5, 1.5); porch.position.set(1.5, 2.0, .7); H.add(porch); box(.16, .2, .12, mat('#fff4d8', { emissive: '#ffe4b0', emissiveIntensity: 1.2 }), 2.15, 1.9, .08, H, false);
// an outdoor air-conditioner unit and a bicycle by the wall
box(.8, .6, .3, mat('#e8e8e4'), -3.0, .32, .2, H); { const f = new THREE.Mesh(new THREE.CircleGeometry(.22, 16), mat('#3a3a3a')); f.position.set(-3.1, .32, .36); H.add(f); }
{ const b = new THREE.Group(); b.position.set(3.0, 0, .55); H.add(b); for (const z of [-.45, .45]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.3, .03, 6, 18), mat('#1a1a1a')); w.rotation.y = Math.PI / 2; w.position.set(0, .32, z); b.add(w); }
  box(.04, .04, .9, mat('#b82a2a'), 0, .55, 0, b, false); box(.04, .5, .04, mat('#b82a2a'), 0, .55, -.2, b, false); box(.3, .2, .25, alumM, 0, .75, .5, b, false); }
// the side that faces the park (x = -3.5): the small frosted bathroom window high up, open, its screen gone
const bathWin = new THREE.Group(); bathWin.position.set(-3.52, 4.3, -3.6); bathWin.rotation.y = -Math.PI / 2; H.add(bathWin);
box(.62, .5, .04, mat('#d8dce0', { emissive: '#c8d0d8', emissiveIntensity: .25, roughness: .3 }), .14, 0, 0, bathWin, false);   // the frosted pane, slid half open
box(.3, .48, .02, darkM, -.16, 0, -.03, bathWin, false);   // the open gap, dark
for (const s of [-1, 1]) { box(.66, .05, .06, alumM, 0, s * .27, .02, bathWin, false); box(.05, .58, .06, alumM, s * .33, 0, .02, bathWin, false); }
// the grandmother's house, next door to the right, joined at the wall line
const H2 = new THREE.Group(); H2.position.set(8.6, 0, -.4); G.add(H2); box(6.4, 5.2, 6, sid2M, 0, 2.6, -3, H2); gable(0, -3, 6.4, 6, 5.2, tileM, H2);
box(.95, 2.05, .08, doorM, -1.6, 1.03, .05, H2); box(1.2, .08, .55, concM, -1.6, 2.15, .28, H2);
winG(1.2, 1.3, .03, 0, 1.6, 1.2, false, H2); winG(-1.4, 4.0, .03, 0, 1.3, 1.0, false, H2); winG(1.4, 4.0, .03, 0, 1.3, 1.0, false, H2);
// the park on the left: a green mesh fence and dark trees
for (let k = 0; k < 14; k++) box(.05, 1.6, .05, mat('#2a4a2a'), -4.4, .8, 2 - k * 1.2, G, false);
const fence = new THREE.Mesh(new THREE.PlaneGeometry(16, 1.5), new THREE.MeshStandardMaterial({ color: '#2a4a2a', transparent: true, opacity: .35, side: THREE.DoubleSide })); fence.rotation.y = Math.PI / 2; fence.position.set(-4.4, .8, -5.8); G.add(fence);
const trees = []; for (let k = 0; k < 18; k++) { const x = -6 - R() * 9, z = 3 - R() * 16, h = 4 + R() * 4, t = new THREE.Group(); t.position.set(x, 0, z); G.add(t);
  box(.25, h * .5, .25, mat('#2a2018'), 0, h * .25, 0, t); const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(h * .32, 0), mat(['#1e3424', '#24402a', '#18301e'][k % 3], { flatShading: true })); cr.position.y = h * .62; cr.scale.y = 1.2; cr.castShadow = true; t.add(cr); trees.push(cr); }
// the utility poles along the lane, hung with sagging wires
const poleXs = [-5, 3.2, 11.5, 19];
for (const x of poleXs) { box(.26, 8.6, .26, concM, x, 4.3, 6.4, G); box(1.8, .1, .1, concM, x, 7.6, 6.4, G); box(1.4, .1, .1, concM, x, 7.1, 6.4, G);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .7, 10), mat('#7a8288', { metalness: .4 })); tr.position.set(x + .35, 6.4, 6.4); G.add(tr);
  for (const s of [-1, 1]) box(.06, .14, .06, mat('#e8e4dc'), x + s * .8, 7.7, 6.4, G, false); }
const wireM = new THREE.LineBasicMaterial({ color: '#0e0e10' });
for (let i = 0; i < poleXs.length - 1; i++) for (const [dy, dz] of [[7.7, -.0], [7.2, .1], [7.75, .2]]) for (const s of [-1, 1]) {
  const a = poleXs[i] + s * .8, b = poleXs[i + 1] + s * .8, pts = []; for (let k = 0; k <= 16; k++) { const u = k / 16; pts.push(v(lerp(a, b, u), dy - Math.sin(Math.PI * u) * .55, 6.4 + dz)); }
  G.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireM)); }
{ const pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(v(lerp(3.2, 2.6, u), 7.1 - Math.sin(Math.PI * u) * .4 - u * 1.6, lerp(6.4, .1, u))); } G.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireM)); }   // the service drop to the house
// the street lamp: a cold white fluorescent on the near pole
box(.7, .08, .14, mat('#e8f0f4', { emissive: '#e8f4ff', emissiveIntensity: 1.6 }), 3.2 - .45, 5.2, 6.2, G, false);
const streetL = new THREE.PointLight('#d8ecff', 6, 16, 1.4); streetL.position.set(2.7, 5.0, 6.0); streetL.castShadow = true; streetL.shadow.mapSize.set(1024, 1024); G.add(streetL);
// the vending machine down the lane, the brightest thing in the street
const vend = new THREE.Group(); vend.position.set(12.6, 0, 2.6); G.add(vend); box(1.0, 1.85, .75, mat('#2a6ac8'), 0, .93, 0, vend);
cardFlat(vendC(), .9, 1.75, v(0, .05, .38), vend, { emissive: '#ffffff', emissiveIntensity: .9, side: THREE.FrontSide });
const vendL = new THREE.PointLight('#e8f4ff', 3, 7, 1.6); vendL.position.set(12.6, 1.2, 3.4); G.add(vendL);

// ---------- the rooms, each far from the street ----------
const plaster = (col) => new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 31, col, ['#ffffff', '#d8d4cc'], .08, 200, 10), [2, 1]), roughness: .95, side: THREE.DoubleSide });
function room(pos, w, h, d, wallCol = '#ece6da', floorCol = '#b89068') {
  const g = new THREE.Group(); g.position.copy(pos); G.add(g); const wm = plaster(wallCol);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex(plankTex(floorCol, 41, 14), [2, 2]), roughness: .6 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const bk = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wm); bk.position.set(0, h / 2, -d / 2); bk.receiveShadow = true; g.add(bk);
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wm); sw.rotation.y = -s * Math.PI / 2; sw.position.set(s * w / 2, h / 2, 0); sw.receiveShadow = true; g.add(sw); }
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat('#f4f2ec', { side: THREE.DoubleSide })); ce.rotation.x = Math.PI / 2; ce.position.y = h; g.add(ce);
  box(w, .08, .02, mat('#8a6a4a'), 0, .04, -d / 2 + .01, g, false);
  return g; }

// the living room (+x = right wall, back wall = -z). At night: only the computer screen and a little street light through the curtains
const LV = room(v(120, 0, 0), 5.2, 2.45, 4.4);
{ const S = LV;
  // the computer desk against the back wall, right: a beige CRT monitor, the tower, a keyboard and mouse
  box(1.3, .05, .65, mat('#a88a6a'), 1.4, .72, -1.85, S); for (const sx of [-1, 1]) box(.05, .72, .6, mat('#8a6a4a'), 1.4 + sx * .6, .36, -1.85, S);
  const beige = mat('#d8d0bc', { roughness: .6 });
  box(.46, .42, .44, beige, 1.4, 1.0, -1.95, S); box(.36, .28, .3, beige, 1.4, 1.0, -2.2, S); box(.2, .05, .2, beige, 1.4, .77, -1.95, S);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.38, .3), new THREE.MeshStandardMaterial({ map: tex(screenC(O.screen)), emissive: '#ffffff', emissiveMap: tex(screenC(O.screen)), emissiveIntensity: 1.1, roughness: .2 }));
  scr.position.set(1.4, 1.01, -1.725); S.add(scr);
  box(.2, .44, .45, beige, 1.92, .97, -1.9, S); box(.08, .02, .06, mat('#4af07a', { emissive: '#4af07a', emissiveIntensity: 2 }), 1.92, 1.1, -1.67, S, false);
  box(.46, .025, .16, beige, 1.35, .76, -1.62, S); box(.06, .02, .1, beige, 1.7, .76, -1.62, S);
  const glow = new THREE.PointLight('#8ac8ff', 0, 4.5, 1.6); glow.position.set(1.4, 1.05, -1.4); S.add(glow); S.userData.glow = glow; S.userData.screen = scr;
  // the chair in front of the desk
  box(.48, .06, .48, mat('#3a3a40'), 1.4, .48, -1.3, S); box(.48, .55, .06, mat('#3a3a40'), 1.4, .8, -1.06, S); box(.06, .46, .06, mat('#555'), 1.4, .23, -1.3, S);
  // the sofa on the left, a low table, a TV cabinet
  box(2.0, .42, .85, mat('#6a5a7a'), -1.2, .21, -1.6, S); box(2.0, .5, .2, mat('#6a5a7a'), -1.2, .6, -1.95, S); for (const sx of [-1, 1]) box(.2, .55, .85, mat('#5a4a6a'), -1.2 + sx * 1.0, .3, -1.6, S);
  box(1.0, .35, .55, mat('#8a6a4a'), -1.2, .18, -.6, S);
  // the wall clock over the sofa: its hands are moved by frame()
  const clk = new THREE.Group(); clk.position.set(-1.2, 1.85, -2.19); S.add(clk); { const f = new THREE.Mesh(new THREE.CircleGeometry(.2, 32), mat('#fbfaf4')); clk.add(f); const rim = new THREE.Mesh(new THREE.TorusGeometry(.2, .02, 6, 32), mat('#4a3a2a')); clk.add(rim);
    for (let k = 0; k < 12; k++) { const tk = box(.012, .04, .01, mat('#222'), Math.sin(k * TAU / 12) * .16, Math.cos(k * TAU / 12) * .16, .01, clk, false); tk.rotation.z = -k * TAU / 12; } }
  const hh = new THREE.Group(), mh = new THREE.Group(); clk.add(hh, mh); hh.position.z = mh.position.z = .02; box(.02, .1, .01, mat('#111'), 0, .05, 0, hh, false); box(.012, .15, .01, mat('#111'), 0, .075, 0, mh, false);
  S.userData.clock = { hh, mh };
  // the calendar and the framed photo on the shelf by the desk
  cardFlat(calendarC(), .34, .42, v(.35, 1.35, -2.18), S);
  box(.9, .03, .25, mat('#8a6a4a'), -.2, 1.25, -2.08, S);
  const photo = cardFlat(photoC(), .34, .27, v(-.25, 1.27, -2.02), S); photo.rotation.x = -.15; S.userData.photo = photo;
  // the window on the left wall, curtains drawn, street light leaking round them
  const wl = box(.03, 1.2, 1.5, new THREE.MeshStandardMaterial({ color: '#0a1218', emissive: '#6a8aa8', emissiveIntensity: .35 }), -2.58, 1.3, .2, S, false);
  for (const s of [-1, 1]) { const cu = cardFlat(curtainC('#c8b490'), .8, 1.5, v(-2.54, .55, .2 + s * .42), S); cu.rotation.y = Math.PI / 2; }
  const moon = new THREE.PointLight('#8aa8d0', .5, 6, 1.5); moon.position.set(-2.2, 1.6, .2); S.add(moon);
  // the first-aid box on the floor by the sofa, lid open, a bandage roll unrolled
  const fa = new THREE.Group(); fa.position.set(-.1, 0, -.95); S.add(fa); box(.36, .12, .26, mat('#f4f2ee'), 0, .06, 0, fa);
  const lid = cardFlat(firstAidC(), .36, .26, v(0, .12, -.13), fa); lid.rotation.x = -1.9;
  { const roll = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .07, 14), mat('#fbfbf8')); roll.rotation.z = Math.PI / 2; roll.position.set(.32, .04, .1); fa.add(roll); const strip = box(.4, .004, .05, mat('#fbfbf8'), .1, .003, .16, fa, false); strip.rotation.y = .3; }
  S.userData.firstAid = fa;
}
// the kitchen: a white fridge with a freezer drawer, a counter, the dining table with ice-cream cups left on it
const KT = room(v(160, 0, 0), 4.4, 2.45, 3.8, '#f0ece2', '#c8b08a');
{ const S = KT, wM = mat('#f2f2ee', { roughness: .4 });
  box(.7, 1.9, .65, wM, 1.6, .95, -1.55, S); box(.02, .02, .5, mat('#999'), 1.24, 1.3, -1.55, S, false); box(.7, .02, .02, mat('#aaa'), 1.6, .62, -1.22, S, false);
  const fz = new THREE.Group(); fz.position.set(1.6, 0, -1.22); S.add(fz); box(.68, .55, .06, wM, 0, .32, 0, fz); box(.4, .03, .04, mat('#bbb'), 0, .5, .05, fz, false);
  box(.62, .45, .6, mat('#d8e8f4', { emissive: '#e8f4ff', emissiveIntensity: .6 }), 0, .3, -.32, fz);   // the drawer box, lit inside
  for (let k = 0; k < 5; k++) box(.1, .12, .1, mat(['#f4e4c8', '#e8c8d8', '#f4f0e8', '#c8a888', '#e8d8b8'][k]), -.22 + k * .11, .42, -.32, fz, false);
  const fzL = new THREE.PointLight('#e8f4ff', 0, 2.5, 1.5); fzL.position.set(0, .7, .3); fz.add(fzL); S.userData.freezer = fz; S.userData.freezerLight = fzL;
  box(2.2, .9, .6, mat('#d8d0c0'), -.6, .45, -1.6, S); box(2.2, .04, .62, mat('#a8a8a4'), -.6, .91, -1.6, S); box(.6, .3, .45, mat('#c8ccd0', { metalness: .6 }), -.9, .78, -1.6, S);
  box(2.2, .6, .35, mat('#ece4d4'), -.6, 1.75, -1.72, S);
  // the dining table, two chairs, the cups with wooden spoons
  box(1.2, .04, .8, mat('#a88060'), -.4, .72, -.1, S); for (const [x, z] of [[-.95, -.45], [.15, -.45], [-.95, .25], [.15, .25]]) box(.05, .72, .05, mat('#8a6a4a'), x, .36, z, S);
  const cups = new THREE.Group(); S.add(cups);
  for (const [x, z, o] of [[-.6, -.15, 0], [-.35, .05, 1], [-.15, -.2, 1], [-.5, .15, 0]]) { const cp = new THREE.Mesh(new THREE.CylinderGeometry(.05, .04, .08, 16, 1, true), mat('#f4ece0', { side: THREE.DoubleSide })); cp.position.set(x, .78, z); cups.add(cp);
    const in_ = new THREE.Mesh(new THREE.CircleGeometry(.045, 16), mat(o ? '#e8dcc8' : '#d8b890')); in_.rotation.x = -Math.PI / 2; in_.position.set(x, .8, z); cups.add(in_);
    const sp = box(.012, .003, .1, mat('#d8b878'), x + .03, .825, z, cups, false); sp.rotation.set(.5, R(), 0); }
  { const l1 = new THREE.Mesh(new THREE.CircleGeometry(.055, 16), mat('#e8c8d8', { side: THREE.DoubleSide })); l1.rotation.x = -Math.PI / 2; l1.position.set(-.05, .745, .1); cups.add(l1); }   // a lid left on the table
  S.userData.cups = cups;
}
// the upstairs bathroom: tiled, a deep square tub, the small high window open onto the park at night
const BT = room(v(200, 0, 0), 2.4, 2.3, 2.2, '#dfe8ec', '#9aa4aa');
{ const S = BT; const tileW = new THREE.MeshStandardMaterial({ map: tex((() => { const c = P.cv(256, 256), x = c.getContext('2d'); x.fillStyle = '#e4ecf0'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#9aaab4'; x.lineWidth = 3; for (let k = 0; k <= 8; k++) { x.beginPath(); x.moveTo(k * 32, 0); x.lineTo(k * 32, 256); x.moveTo(0, k * 32); x.lineTo(256, k * 32); x.stroke(); } return c; })(), [3, 3]), roughness: .3, side: THREE.DoubleSide });
  const bw = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.3), tileW); bw.position.set(0, 1.15, -1.09); S.add(bw);
  box(1.1, .6, .75, mat('#e8eef0', { roughness: .3 }), -.55, .3, -.7, S); box(.95, .02, .6, mat('#6a8a9a', { roughness: .1, metalness: .2 }), -.55, .52, -.7, S, false);   // the tub, water still in it
  // the window high in the back wall: half of it slid open onto the night, frame aluminium, the screen missing
  const wg = new THREE.Group(); wg.position.set(.35, 1.75, -1.07); S.add(wg);
  box(.36, .44, .02, mat('#cfd8de', { emissive: '#a8b8c8', emissiveIntensity: .3, roughness: .2 }), .15, 0, .01, wg, false);
  const gap = box(.32, .42, .02, new THREE.MeshBasicMaterial({ color: '#0c1a24' }), -.17, 0, -.01, wg, false);
  for (const s of [-1, 1]) { box(.7, .04, .05, alumM, 0, s * .23, .02, wg, false); box(.04, .5, .05, alumM, s * .34, 0, .02, wg, false); }
  const branch = box(.5, .03, .02, mat('#0a0e0c'), -.2, -.05, -.06, wg, false); branch.rotation.z = .4;   // a tree branch outside, in the dark
  const cold = new THREE.PointLight('#8aa8c8', .8, 3, 1.5); cold.position.set(.2, 1.6, -.6); S.add(cold);
  S.userData.window = wg; }
// the police evidence room: grey walls, a long table under strip lights, the items laid out with numbered tents, a poster
const EV = room(v(240, 0, 0), 5.0, 2.7, 4.0, '#c8ccc8', '#7a7a76');
{ const S = EV; box(3.2, .05, 1.1, mat('#f4f4f2'), 0, .76, -.6, S); for (const [x, z] of [[-1.5, -1.05], [1.5, -1.05], [-1.5, -.15], [1.5, -.15]]) box(.05, .76, .05, mat('#888'), x, .38, z, S);
  const items = {}; [['jacket', -1.15, -.65, .6], ['hat', -.35, -.85, .34], ['bag', .35, -.6, .44], ['gloves', 1.1, -.8, .42], ['cloth', .5, -.25, .3], ['print', -.55, -.3, .3]].forEach(([k, x, z, s], i) => {
    const m = cardFlat(itemC(k), s, s, v(x, .79, z + s / 2), S); m.rotation.x = -Math.PI / 2; items[k] = m;
    const t = new THREE.Group(); t.position.set(x + s / 2 + .04, .79, z + .02); S.add(t); for (const sgn of [-1, 1]) { const tc = cardFlat(tentC(i + 1), .08, .08, v(0, 0, 0), t); tc.rotation.x = sgn * .5; tc.rotation.y = sgn < 0 ? Math.PI : 0; } });
  for (const x of [-1.2, 1.2]) { box(1.2, .05, .12, mat('#f4f8ff', { emissive: '#f4f8ff', emissiveIntensity: 2.2 }), x, 2.66, -.6, S, false); const L = new THREE.PointLight('#f0f6ff', 3.5, 6, 1.5); L.position.set(x, 2.5, -.6); S.add(L); }
  const poster = cardFlat(posterC(), .72, 1.0, v(0, 1.05, -1.98), S); S.userData.items = items; S.userData.poster = poster; }

// ---------- small things that make the rooms lived in (and dated: New Year's Eve, 2000) ----------
const cyl = (r0, r1, h, m, x, y, z, parent, seg = 18) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = c.receiveShadow = true; parent.add(c); return c; };
const flatCard = (c, w, h, x, y, z, parent, ry = 0) => { const m = cardFlat(c, w, h, v(x, y, z + h / 2), parent); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, y, z); m.geometry.translate(0, -h / 2, 0); return m; };
const drawC = (w, h, f) => { const c = P.cv(w, h), x = c.getContext('2d'); x.lineJoin = 'round'; f(x, w, h); return c; };
{ const S = LV, wM = mat('#f6f4ec');
  // kagami mochi on the shelf: two white rice cakes and a bitter orange, on a red-and-white paper square
  const km = new THREE.Group(); km.position.set(-.58, 1.265, -2.05); S.add(km);
  box(.16, .012, .16, mat('#f4f0e8'), 0, .006, 0, km); box(.13, .014, .13, mat('#c8322a'), 0, .013, 0, km, false).rotation.y = Math.PI / 4;
  cyl(.06, .065, .035, wM, 0, .04, 0, km); cyl(.045, .05, .03, wM, 0, .072, 0, km);
  const dd = new THREE.Mesh(new THREE.SphereGeometry(.025, 14, 10), mat('#f0901a', { roughness: .6 })); dd.position.set(0, .105, 0); km.add(dd); box(.04, .004, .015, mat('#2a6a2a'), .01, .128, 0, km, false);
  // the low table: a bowl of mandarins, the TV remote, a folded newspaper
  cyl(.12, .08, .05, mat('#8a2a20', { roughness: .4 }), -1.35, .38, -.6, S);
  for (const [dx, dz, dy] of [[-.04, -.03, 0], [.04, -.02, 0], [0, .04, 0], [0, 0, .04]]) { const o = new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 9), mat('#f08a1a', { roughness: .7 })); o.scale.y = .8; o.position.set(-1.35 + dx, .42 + dy, -.6 + dz); o.castShadow = true; S.add(o); }
  box(.05, .02, .18, mat('#2a2a2e'), -.95, .365, -.5, S); for (let k = 0; k < 4; k++) box(.012, .006, .012, mat('#c83a2a'), -.95 + (k % 2 ? .01 : -.01), .377, -.56 + k * .025, S, false);
  flatCard(drawC(256, 180, (x, w, h) => { x.fillStyle = '#ece8dc'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a2a2a'; x.fillRect(12, 12, 150, 26); for (let k = 0; k < 9; k++) { x.fillStyle = 'rgba(40,40,40,.5)'; x.fillRect(12 + (k % 2) * 120, 50 + (k >> 1) * 24, 108, 8); } x.fillStyle = '#9aa0a8'; x.fillRect(150, 52, 92, 70); }), .3, .21, -1.05, .358, -.72, S, .2);
  // a patterned rug under the table
  const rug = flatCard(drawC(512, 384, (x, w, h) => { x.fillStyle = '#6a3a3a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d8b878'; x.lineWidth = 10; x.strokeRect(24, 24, w - 48, h - 48); x.lineWidth = 3; x.strokeRect(48, 48, w - 96, h - 96);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#8a4a3a' : '#5a3030'; x.beginPath(); x.moveTo(90 + i * 66, 80 + j * 72); x.lineTo(120 + i * 66, 110 + j * 72); x.lineTo(90 + i * 66, 140 + j * 72); x.lineTo(60 + i * 66, 110 + j * 72); x.fill(); } }), 1.9, 1.4, -1.2, .004, -.55, S);
  rug.receiveShadow = true;
  // the TV on its cabinet by the right wall, dark
  box(.5, .45, 1.1, mat('#5a4030'), 2.3, .225, .5, S); box(.48, .42, .5, mat('#2a2a2c', { roughness: .5 }), 2.3, .66, .5, S); box(.01, .32, .4, mat('#1a2024', { roughness: .15, metalness: .4 }), 2.05, .67, .5, S, false);
  for (const z of [.25, .75]) box(.3, .02, .02, mat('#8a7a6a'), 2.12, .33, z, S, false);
  // the ceiling lamp, off: a round shade on a cord
  cyl(.25, .3, .12, mat('#f0ece0', { roughness: .8 }), 0, 2.2, -.4, S, 24); box(.01, .2, .01, mat('#333'), 0, 2.35, -.4, S, false);
  // a cushion on the sofa, a coat over its arm
  box(.38, .32, .14, mat('#c8a050'), -1.75, .58, -1.75, S).rotation.z = .2; box(.3, .45, .06, mat('#3a3a4a'), -.2, .5, -1.6, S).rotation.set(.3, 0, -.2);
  // the first-aid things spread on the floor: gauze pads, scissors, torn packets, a tape roll
  const fa = S.userData.firstAid;
  for (const [x, z, r] of [[-.32, .1, .3], [-.25, .25, -.2], [.25, .3, .6]]) flatCard(drawC(128, 128, (x2, w, h) => { x2.fillStyle = '#fbfbf6'; x2.fillRect(8, 8, 112, 112); x2.strokeStyle = '#c8c8c0'; x2.lineWidth = 3; for (let k = 1; k < 6; k++) { x2.beginPath(); x2.moveTo(8, 8 + k * 19); x2.lineTo(120, 8 + k * 19); x2.stroke(); } }), .09, .09, x, .003, z, fa, r);
  for (const [x, z, r] of [[-.4, -.1, .8], [.4, .05, -.4]]) flatCard(drawC(160, 100, (x2, w, h) => { x2.fillStyle = '#f4f2ea'; x2.beginPath(); x2.moveTo(6, 10); x2.lineTo(150, 6); x2.lineTo(156, 90); x2.lineTo(60, 94); x2.lineTo(40, 70); x2.lineTo(10, 92); x2.closePath(); x2.fill(); x2.strokeStyle = '#1a1a1a'; x2.lineWidth = 3; x2.stroke(); x2.fillStyle = '#2a7ac8'; x2.fillRect(20, 20, 70, 14); x2.fillStyle = '#c8322a'; x2.fillRect(110, 20, 26, 26); }), .12, .075, x, .004, z, fa, r);
  flatCard(drawC(200, 80, (x2) => { x2.strokeStyle = '#1a1a1a'; x2.lineWidth = 6; x2.fillStyle = '#c8322a'; x2.beginPath(); x2.ellipse(30, 25, 22, 16, 0, 0, TAU); x2.fill(); x2.stroke(); x2.beginPath(); x2.ellipse(30, 58, 22, 16, 0, 0, TAU); x2.fill(); x2.stroke(); x2.fillStyle = '#c8ccd0'; x2.beginPath(); x2.moveTo(50, 32); x2.lineTo(190, 40); x2.lineTo(50, 50); x2.closePath(); x2.fill(); x2.stroke(); }), .13, .052, -.05, .004, .32, fa, -.5);
  { const tp = new THREE.Mesh(new THREE.TorusGeometry(.028, .012, 8, 18), mat('#f0ece0')); tp.rotation.x = Math.PI / 2; tp.position.set(.3, .012, -.18); fa.add(tp); }
}
{ const S = KT;
  // the dining table in wood, placemats; the kettle and the rice cooker on the counter; magnets on the fridge
  const tw = new THREE.MeshStandardMaterial({ map: tex(plankTex('#9a6a44', 77, 6)), roughness: .6 });
  S.traverse(o => { const g = o.geometry?.parameters; if (o.isMesh && g && Math.abs(g.width - 1.2) < .01 && Math.abs(g.depth - .8) < .01) o.material = tw; });
  for (const [x, z] of [[-.62, -.12], [-.2, -.12], [-.62, .18], [-.2, .18]]) box(.3, .004, .22, mat('#d8c8a0'), x, .742, z, S, false);
  cyl(.14, .15, .2, mat('#f4f4f0', { roughness: .4 }), -1.3, 1.03, -1.6, S); box(.16, .05, .05, mat('#888'), -1.3, 1.16, -1.6, S, false); box(.04, .02, .02, mat('#4af07a', { emissive: '#4af07a', emissiveIntensity: 1.5 }), -1.3, 1.0, -1.45, S, false);
  cyl(.08, .1, .16, mat('#b8bcc0', { metalness: .7, roughness: .3 }), .1, 1.01, -1.6, S); box(.1, .02, .02, mat('#222'), .2, 1.06, -1.6, S, false);
  for (const [y, z, c] of [[1.5, -1.4, '#e84a3a'], [1.35, -1.7, '#3a8ad8'], [1.62, -1.6, '#f0c82a']]) box(.01, .05, .05, mat(c), 1.245, y, z, S, false);
  flatCard(drawC(200, 260, (x) => { x.fillStyle = '#fbfaf4'; x.fillRect(0, 0, 200, 260); x.fillStyle = '#2a2a2a'; x.font = 'bold 22px sans-serif'; x.fillText('12', 80, 34); x.strokeStyle = '#999'; for (let i = 0; i <= 7; i++) { x.beginPath(); x.moveTo(10 + i * 25.7, 50); x.lineTo(10 + i * 25.7, 250); x.stroke(); } for (let j = 0; j <= 5; j++) { x.beginPath(); x.moveTo(10, 50 + j * 40); x.lineTo(190, 50 + j * 40); x.stroke(); } }), .24, .3, -1.6, 1.4, -1.89, S).rotation.set(0, 0, 0);
}
{ const S = BT;
  // the tub's edge: shampoo, a basin and a low bath stool; a towel on its bar
  for (const [x, c, h] of [[-.95, '#f0f0f0', .2], [-.85, '#e86a9a', .17], [-.76, '#5ab8e8', .15]]) cyl(.035, .035, h, mat(c, { roughness: .4 }), x, .6 + h / 2, -1.0, S, 12);
  cyl(.15, .12, .1, mat('#e8c84a', { roughness: .5 }), .4, .05, -.4, S); box(.3, .2, .22, mat('#5ab8c8'), .65, .1, -.2, S);
  box(.5, .02, .02, mat('#aaa', { metalness: .6 }), .7, 1.25, -1.06, S, false); box(.36, .42, .02, mat('#e89aa0'), .7, 1.05, -1.04, S, false);
}
{ const S = EV;
  // the table in steel; each thing on its own sheet of brown evidence paper with a scale ruler; green walls, files, a cork board
  S.traverse(o => { const g = o.geometry?.parameters; if (o.isMesh && g && Math.abs(g.width - 3.2) < .01 && Math.abs(g.depth - 1.1) < .01) o.material = mat('#8a9298', { metalness: .5, roughness: .45 }); });
  S.traverse(o => { if (o.isMesh && o.geometry.type === 'PlaneGeometry' && o.material.map && o.position.y > .5 && o.position.y < 2 && Math.abs(o.rotation.x) < .01 && !o.userData.keep) { const g = o.geometry.parameters; if (g.height > 2) o.material = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 41, '#a8b8a4', ['#ffffff', '#8a9a88'], .08, 200, 10), [2, 1]), roughness: .95, side: THREE.DoubleSide }); } });
  const kraft = tex(noiseCanvas(256, 52, '#c8a070', ['#e0b888', '#a88050', '#d8b080'], .18, 400, 6));
  const it = S.userData.items, sz = { jacket: .6, hat: .34, bag: .44, gloves: .42, cloth: .3, print: .3 };
  for (const k in it) { const m = it[k], p = m.position, s = sz[k] + .08; const sh = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshStandardMaterial({ map: kraft, roughness: 1 })); sh.rotation.x = -Math.PI / 2; sh.position.set(p.x, .787, p.z - sz[k] / 2); sh.receiveShadow = true; S.add(sh);
    const ru = flatCard(drawC(256, 24, (x) => { x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, 256, 24); x.fillStyle = '#1a1a1a'; for (let i = 0; i <= 25; i++) x.fillRect(i * 10, 0, 2, i % 5 ? 8 : 14); }), s * .7, .025, p.x, .789, p.z - sz[k] / 2 + s / 2 - .02, S); }
  box(.5, 1.3, .55, mat('#7a8288', { metalness: .4, roughness: .5 }), -2.1, .65, -1.65, S); for (let k = 0; k < 4; k++) box(.2, .02, .02, mat('#ccc'), -2.1, .25 + k * .32, -1.37, S, false);
  for (let k = 0; k < 6; k++) { const bx = box(.38, .26, .3, mat(k % 2 ? '#d8c8a0' : '#c8b890'), 1.9 + (k % 2) * .05, .13 + Math.floor(k / 2) * .26, -1.7 + (k % 3) * .02, S); bx.rotation.y = (k % 3 - 1) * .05; }
  const cork = flatCard(drawC(512, 320, (x) => { x.fillStyle = '#b88a58'; x.fillRect(0, 0, 512, 320); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${i % 2 ? 90 : 220},${i % 2 ? 60 : 180},40,.25)`; x.fillRect(Math.random() * 512, Math.random() * 320, 3, 3); }
      x.strokeStyle = '#5a3a1a'; x.lineWidth = 14; x.strokeRect(0, 0, 512, 320);
      [[40, 40, 110, 80], [170, 30, 90, 120], [290, 50, 100, 70], [400, 30, 80, 100], [60, 170, 120, 100], [230, 190, 90, 90], [360, 170, 110, 110]].forEach(([a, b, w, h], i) => { x.fillStyle = i % 3 ? '#f4f2ea' : '#d8dcd0'; x.fillRect(a, b, w, h); x.fillStyle = 'rgba(30,30,30,.55)'; for (let k = 0; k < 5; k++) x.fillRect(a + 8, b + 12 + k * 12, w - 16, 4); x.fillStyle = '#c82a2a'; x.beginPath(); x.arc(a + w / 2, b + 6, 6, 0, TAU); x.fill(); });
      x.strokeStyle = '#c82a2a'; x.lineWidth = 3; x.beginPath(); x.moveTo(95, 46); x.lineTo(215, 36); x.lineTo(340, 56); x.moveTo(215, 36); x.lineTo(275, 196); x.stroke(); }), 1.3, .8, 1.15, 1.0, -1.98, S);
  cork.rotation.set(0, 0, 0); cork.userData.keep = true;
}
// ---------- paper: every solid gets a paper grain, and the small ones a cut edge (an ink outline) ----------
{ const gc = P.cv(256, 256), gx = gc.getContext('2d'), R2 = mulberry(77); gx.fillStyle = '#ffffff'; gx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) { const s = 215 + R2() * 40 | 0; gx.fillStyle = `rgba(${s},${s - 4},${s - 12},.35)`; gx.fillRect(R2() * 256, R2() * 256, 1 + R2() * 2, 3 + R2() * 10); }
  for (let i = 0; i < 400; i++) { gx.fillStyle = `rgba(120,100,80,${.05 * R2()})`; gx.fillRect(R2() * 256, R2() * 256, 2, 2); }
  const grain = tex(gc); const inkM = new THREE.MeshBasicMaterial({ color: '#16120e', side: THREE.BackSide });
  const solids = []; G.traverse(o => { if (o.isMesh && (o.geometry.type === 'BoxGeometry' || o.geometry.type === 'CylinderGeometry')) solids.push(o); });
  for (const o of solids) {
    const m = o.material; if (m.isMeshStandardMaterial && !m.map && !(m.emissiveIntensity > 0 && m.emissive.getHex())) { o.material = m.clone(); o.material.map = grain; }
    if (o.geometry.type !== 'BoxGeometry' || (m.emissiveIntensity > 0 && m.emissive?.getHex()) || m.isMeshBasicMaterial) continue;
    const g = o.geometry.parameters, dims = [g.width, g.height, g.depth], mx = Math.max(...dims); if (mx > 8) continue;
    const th = Math.min(.03, Math.max(.004, mx * .01)), sc = dims.map(d => 1 + 2 * Math.min(th, d * .5) / d);
    const ol = new THREE.Mesh(o.geometry, inkM); ol.scale.set(...sc); ol.castShadow = ol.receiveShadow = false; ol.userData.outline = true; o.add(ol);
  }
}

// ---------- views ----------
const views = {
  house_night: { desc: 'Across the lane at night, looking up at the family house: the lit upstairs window with its curtain, the door with its New Year wreath, the block wall, wires overhead.', mood: 'night', lit: true,
    cam: u => [v(lerp(.6, .3, u), lerp(1.5, 1.6, u), lerp(10.5, 9.6, u)), v(-.2, 3.0, -1), 42], spots: { a: [1.5, 3.0], b: [0, 3.4] } },
  lane_wide: { desc: 'Down the narrow lane at night: utility poles and wires, the street lamp, the glowing vending machine, the house behind its block wall.', mood: 'night', lit: true,
    cam: u => [v(lerp(-3.4, -3.0, u), 1.6, lerp(5.6, 5.2, u)), v(4.6, 2.2, 1.2), 50], spots: { a: [2.0, 3.6], b: [5, 4] } },
  window_up: { desc: 'Close on the lit upstairs window with its warm curtain drawn (a shadow can pass behind it).', mood: 'night', lit: true,
    cam: u => [v(lerp(-1.0, -1.2, u), lerp(3.0, 3.15, u), lerp(4.6, 4.0, u)), v(-1.4, 4.1, 0), 34], spots: {} },
  park_side: { desc: 'From the dark park, up at the side of the house: the small frosted bathroom window high in the wall, open, its screen gone.', mood: 'night', lit: true,
    cam: u => [v(lerp(-8.2, -7.8, u), 1.4, lerp(-1.6, -2.2, u)), v(-3.5, 4.1, -3.6), 40], spots: { a: [-5.5, -2.5] } },
  gate_morning: { desc: 'The lane in the morning: the grandmother\'s house next door and the family\'s gate and door, the wreath; someone walks from one door to the other (spot a to b).', mood: 'day', lit: false,
    cam: u => [v(lerp(5.4, 5.0, u), 1.5, lerp(8.8, 8.2, u)), v(3.6, 1.3, .4), 44], spots: { a: [4.7, 2.9], b: [2.1, 2.7] } },
  living_pc: { desc: 'The living room at night, dark but for the beige computer\'s screen glowing on its desk.', mood: 'night', lit: true,
    cam: u => [v(lerp(120.2, 120.5, u), 1.5, lerp(1.4, .9, u)), v(121.4, 1.0, -1.9), 44], spots: { chair: [121.4, -1.15] } },
  screen: { desc: 'Close on the computer screen: a dial-up box connecting, the clock in the corner reading 1:18 AM.', mood: 'night', lit: true,
    cam: u => [v(121.4, 1.02, lerp(-1.18, -1.32, u)), v(121.4, 1.0, -1.73), 40], spots: {} },
  living_clock: { desc: 'The wall clock over the sofa in the dark living room.', mood: 'night', lit: true,
    cam: u => [v(lerp(119.0, 118.9, u), 1.7, lerp(-.6, -.9, u)), v(118.8, 1.85, -2.19), 40], spots: {} },
  photo: { desc: 'The framed family photo on the shelf: four paper silhouettes.', mood: 'night', lit: true,
    cam: u => [v(lerp(119.85, 119.8, u), 1.38, lerp(-1.25, -1.45, u)), v(119.75, 1.38, -2.02), 38], spots: {} },
  first_aid: { desc: 'Low on the living-room floor: the white first-aid box open, a bandage roll unwound.', mood: 'night', lit: true,
    cam: u => [v(lerp(120.35, 120.3, u), .7, lerp(-.15, -.3, u)), v(119.9, .05, -.95), 44], spots: {} },
  living_wide: { desc: 'The whole living room in the dark, a little street light round the curtains, the computer glowing.', mood: 'night', lit: true,
    cam: u => [v(lerp(121.6, 121.3, u), 2.0, lerp(2.0, 1.6, u)), v(119.6, .7, -1.4), 50], spots: {} },
  freezer: { desc: 'The kitchen in the dark: the freezer drawer pulled open, its light spilling out.', mood: 'night', lit: true,
    cam: u => [v(lerp(160.4, 160.6, u), 1.1, lerp(.6, .3, u)), v(161.6, .4, -1.3), 46], spots: {} },
  cups: { desc: 'Close on the kitchen table: ice-cream cups left open, wooden spoons, a lid.', mood: 'night', lit: true,
    cam: u => [v(lerp(159.75, 159.7, u), lerp(1.25, 1.18, u), lerp(.65, .5, u)), v(159.65, .78, -.05), 40], spots: {} },
  bath_window: { desc: 'Inside the small upstairs bathroom: the high window slid open onto the night, the screen gone.', mood: 'night', lit: true,
    cam: u => [v(lerp(200.05, 200.15, u), 1.35, lerp(.7, .5, u)), v(200.3, 1.75, -1.07), 44], spots: {} },
  evidence: { desc: 'A police evidence room: the killer\'s things laid out on a white table under strip lights, numbered tents.', mood: 'room', lit: true,
    cam: u => [v(lerp(240.0, 240.0, u), lerp(2.3, 2.2, u), lerp(1.0, .7, u)), v(240, .7, -.6), 48], spots: { a: [241.8, .5], b: [238.2, .5] } },
  poster: { desc: 'The police poster on the evidence-room wall: a black silhouette and NAME: ?', mood: 'room', lit: true,
    cam: u => [v(240, 1.12, lerp(.3, -.1, u)), v(240, 1.1, -1.98), 40], spots: {} },
};
return { group: G, views, ground: () => 0, seaY: null, H, H2, curtain, LR, bathWin, wreath, gate, vend, streetL, LV, KT, BT, EV, trees, CLOCK,
  reset() {},
  frame(t) {
    const c = LV.userData.clock; const mins = CLOCK[0] * 60 + CLOCK[1]; c.mh.rotation.z = -mins / 60 * TAU; c.hh.rotation.z = -mins / 720 * TAU;
    LV.userData.glow.intensity = 2.2 + Math.sin(t * 50) * .08;   // the CRT flicker
    LR.gl.material.emissiveIntensity = .5 + Math.sin(t * 50) * .03;
    trees.forEach((cr, i) => { cr.rotation.z = Math.sin(t * .8 + i) * .02; });
  },
  lights(t, on) { windowsGlow(on ? 1 : 0); porch.intensity = on ? 1.2 : 0; streetL.intensity = on ? 6 : 0; vendL.intensity = on ? 3 : .6; },
  marks: {} };
}
