// Hinterkaifeck (1922) teaser: a snowy farmstead model on a detective's desk, one continuous camera move, narration captions.
// window.frame(t) draws the frame at time t and returns it as a JPEG (base64), the same on every run.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CAST, puppet } from '../characters/cast.js';

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 1080), H = +(Q.get('h') || 1920);
const TL = await (await fetch('./timeline.json')).json();
const L = Object.fromEntries(TL.lines.map(l => [l.id, l])), DUR = TL.dur;

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#141a24'); scene.fog = new THREE.Fog('#141a24', 90, 220);
const camera = new THREE.PerspectiveCamera(38, W / H, .5, 600);

let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// a speckled texture on every surface: hand-painted model look
function speckle(n = 256, lo = .86) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
  const d = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const k = lo + rnd() * (1 - lo); d.data.set([255 * k, 255 * k, 255 * k, 255], i * 4); }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
const SPK = speckle();
const MC = {}; const mat = (c, o = {}) => { const k = c + JSON.stringify(o); return MC[k] ||= new THREE.MeshStandardMaterial({ color: c, roughness: .85, map: SPK, bumpMap: SPK, bumpScale: .4, ...o }); };
function add(geo, m, x = 0, y = 0, z = 0, parent = scene) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }

// ---------- light: cold moonlight, a warm desk lamp ----------
scene.add(new THREE.HemisphereLight('#8fa6cc', '#231d18', .75));
const moon = new THREE.DirectionalLight('#b9c9f2', 1.5); moon.position.set(-40, 60, 15); moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -.0004; moon.shadow.radius = 3;
Object.assign(moon.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 }); scene.add(moon);
const lamp = new THREE.SpotLight('#ffc98f', 2600, 0, .42, 1, 1.6); lamp.position.set(46, 58, 40); lamp.target.position.set(-4, 0, 6);
lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -.0004; scene.add(lamp, lamp.target);

// ---------- the desk ----------
function woodTex(base, n = 1024) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 300; i++) { const y = rnd() * n; g.strokeStyle = `rgba(20,10,4,${.08 + rnd() * .2})`; g.lineWidth = 1 + rnd() * 3;
    g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= n; x += 48) g.lineTo(x, y + Math.sin(x / 120 + i) * 5); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const deskT = woodTex('#4a2f1e'); deskT.repeat.set(5, 5);
const desk = add(new THREE.PlaneGeometry(420, 420), new THREE.MeshStandardMaterial({ map: deskT, roughness: .5 }), 0, -3, 0); desk.rotation.x = -Math.PI / 2;

// the case file and a magnifying glass, lying by the model
{ const c = document.createElement('canvas'); c.width = 880; c.height = 1200; const g = c.getContext('2d');
  g.fillStyle = '#d8bd86'; g.fillRect(0, 0, 880, 1200); g.fillStyle = 'rgba(90,60,20,.12)'; for (let i = 0; i < 4000; i++) g.fillRect(rnd() * 880, rnd() * 1200, 2, 2);
  g.fillStyle = '#efe6cf'; g.fillRect(140, 150, 600, 300); g.strokeStyle = '#6b5434'; g.lineWidth = 4; g.strokeRect(140, 150, 600, 300);
  g.fillStyle = '#2b2118'; g.font = 'bold 44px "Courier New", monospace'; g.textAlign = 'center';
  g.fillText('CASE FILE  No. 1922/31', 440, 225); g.font = 'bold 70px "Courier New", monospace'; g.fillText('HINTERKAIFECK', 440, 320);
  g.font = '40px "Courier New", monospace'; g.fillText('31 . III . 1922', 440, 400);
  g.save(); g.translate(470, 700); g.rotate(-.18); g.strokeStyle = '#a3241c'; g.lineWidth = 10; g.strokeRect(-250, -70, 500, 140);
  g.fillStyle = '#a3241c'; g.font = 'bold 92px "Courier New", monospace'; g.fillText('UNSOLVED', 0, 32); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const plain = new THREE.MeshStandardMaterial({ color: '#cdb07a', roughness: .9 });
  const f = add(new THREE.BoxGeometry(22, .35, 30), [plain, plain, new THREE.MeshStandardMaterial({ map: t, roughness: .9 }), plain, plain, plain], -36, -2.8, 30); f.rotation.y = .32;
  const paper = add(new THREE.BoxGeometry(20, .1, 28), new THREE.MeshStandardMaterial({ color: '#f1ead8', roughness: .95 }), -35, -2.95, 31.5); paper.rotation.y = .45;
  const mg = new THREE.Group(); mg.position.set(-24, -2.4, 44); mg.rotation.y = -.7; scene.add(mg);
  add(new THREE.TorusGeometry(4, .45, 12, 40), new THREE.MeshStandardMaterial({ color: '#b08d3c', metalness: .8, roughness: .3 }), 0, 0, 0, mg).rotation.x = Math.PI / 2;
  const lens = add(new THREE.CircleGeometry(3.9, 40), new THREE.MeshStandardMaterial({ color: '#dfe9f0', roughness: .05, metalness: .2, transparent: true, opacity: .25 }), 0, 0, 0, mg); lens.rotation.x = -Math.PI / 2;
  add(new THREE.CylinderGeometry(.55, .65, 9, 12), mat('#2a1a10', { roughness: .4 }), 0, 0, 8.6, mg).rotation.x = Math.PI / 2; }

// ---------- the model board: snow-covered, in a walnut frame ----------
const S = 44;
add(new THREE.BoxGeometry(S, 3, S), [mat('#3b2a1c'), mat('#3b2a1c'), mat('#eef2f7'), mat('#3b2a1c'), mat('#3b2a1c'), mat('#3b2a1c')], 0, -1.5, 0);
for (const [x, z, w, d] of [[0, S / 2 + .6, S + 2.4, 1.2], [0, -S / 2 - .6, S + 2.4, 1.2], [S / 2 + .6, 0, 1.2, S], [-S / 2 - .6, 0, 1.2, S]])
  add(new THREE.BoxGeometry(w, 3.8, d), new THREE.MeshStandardMaterial({ map: woodTex('#5a3520', 512), roughness: .45 }), x, -1.1, z);
// a brass plate on the front of the frame
{ const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#b8954a'; g.fillRect(0, 0, 512, 96);
  g.fillStyle = '#3a2a10'; g.font = 'bold 34px Georgia, serif'; g.textAlign = 'center'; g.fillText('HINTERKAIFECK  ·  1922', 256, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  add(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshStandardMaterial({ map: t, metalness: .6, roughness: .35 }), 0, -1, S / 2 + 1.21); }
// soft snow drifts
const drifts = [];
for (let i = 0; i < 14; i++) { const r = 3 + rnd() * 3, d = add(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat('#f2f5fa'), (rnd() - .5) * 40, -.6, (rnd() - .5) * 40); d.scale.y = .12; drifts.push([d.position.x, d.position.z, r]); }
// height of the snow surface at (x, z): the flat board, or a drift over it
const snowH = (x, z) => drifts.reduce((h, [dx, dz, r]) => { const q = r * r - (x - dx) ** 2 - (z - dz) ** 2; return q > 0 ? Math.max(h, -.6 + .12 * Math.sqrt(q)) : h; }, 0);

// ---------- the farmstead: house and barn joined in an L, a stable wing behind ----------
function gable(len, wid, ht, m) { const s = new THREE.Shape(); s.moveTo(-wid / 2 - .5, 0); s.lineTo(wid / 2 + .5, 0); s.lineTo(0, ht); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); g.rotateY(Math.PI / 2); return new THREE.Mesh(g, m); }
const farm = new THREE.Group(); scene.add(farm);
function block(x0, x1, z0, z1, h, wallM, roofH, alongX = true) {
  add(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), wallM, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, farm);
  const len = alongX ? x1 - x0 : z1 - z0, wid = alongX ? z1 - z0 : x1 - x0;
  // the gable wall itself (flush with the walls, so the attic window sits on it), then two snow-covered roof slabs over it
  const g0 = gable(len, wid - .02, roofH, wallM); g0.position.set((x0 + x1) / 2, h, (z0 + z1) / 2); if (!alongX) g0.rotation.y = Math.PI / 2; g0.castShadow = g0.receiveShadow = true; farm.add(g0);
  const grp = new THREE.Group(); grp.position.copy(g0.position); grp.rotation.y = g0.rotation.y; farm.add(grp);
  const w2 = wid / 2 + .45, rh = roofH * w2 / (wid / 2), sl = Math.hypot(w2, rh), ang = Math.atan2(rh, w2), dark = mat('#3a302a'), snowM = mat('#e9eef5');
  for (const sd of [-1, 1]) { const slab = add(new THREE.BoxGeometry(len + .7, .32, sl), [dark, dark, snowM, dark, dark, dark], 0, roofH - rh / 2 + .16, sd * w2 / 2, grp); slab.rotation.x = sd * ang; } }
const plaster = mat('#d9d3c4'), boards = mat('#4b3626');
block(-5, 4, 1, 7, 5.6, plaster, 3.6);         // the house
block(4, 16, 1, 7, 6.2, boards, 3.4);          // the barn, under the same line of roofs
block(10, 16, -9, 1, 5.8, boards, 3.2, false); // the stable wing
// barn board lines
for (let x = 4.6; x < 16; x += .8) add(new THREE.BoxGeometry(.08, 6.2, .05), mat('#2e2118'), x, 3.1, 7.03, farm).castShadow = false;
add(new THREE.BoxGeometry(3.4, 4.2, .1), mat('#2a1d14'), 10, 2.1, 7.06, farm);   // barn door
// the house front: door and windows (their glow is lit and put out by the story)
// the front door hangs on a hinge, so it can open onto the dark hallway behind it
const doorHinge = new THREE.Group(); doorHinge.position.set(-1.65, 0, 7.06); farm.add(doorHinge);
add(new THREE.BoxGeometry(1.3, 2.4, .1), mat('#3b2a1e'), .65, 1.2, 0, doorHinge);
add(new THREE.BoxGeometry(.07, .07, .1), mat('#b08a4a'), 1.1, 1.15, .07, doorHinge);   // latch
add(new THREE.PlaneGeometry(1.24, 2.36), new THREE.MeshStandardMaterial({ color: '#0d0907', emissive: '#2a170b', emissiveIntensity: .6, roughness: 1 }), -1, 1.18, 7.008, farm);
// the key board by the door: three keys on their hooks, and one hook bare, the board paler where that key used to hang
{ const c = document.createElement('canvas'); c.width = 512; c.height = 224; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 224); gr.addColorStop(0, '#6b4a30'); gr.addColorStop(1, '#4f3420'); g.fillStyle = gr; g.fillRect(0, 0, 512, 224);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(30,18,10,${.08 + .1 * Math.random()})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const y = Math.random() * 224; g.moveTo(0, y); g.bezierCurveTo(170, y + 6, 340, y - 6, 512, y + 3); g.stroke(); }
  // the outline a key has left behind: sun- and smoke-darkened wood all round, paler where it hung
  g.save(); g.translate(318, 52); g.fillStyle = 'rgba(160,120,80,.5)'; g.filter = 'blur(1.5px)';
  g.beginPath(); g.arc(0, 26, 22, 0, Math.PI * 2); g.fill(); g.fillRect(-7, 40, 14, 108); g.fillRect(-7, 128, 30, 12); g.fillRect(-7, 108, 24, 10); g.restore();
  g.strokeStyle = '#2b1a10'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 218);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const KB = new THREE.Group(); KB.position.set(-2.45, 1.5, 7.0); farm.add(KB);
  add(new THREE.BoxGeometry(.84, .37, .04), [mat('#3b2616'), mat('#3b2616'), mat('#3b2616'), mat('#3b2616'), new THREE.MeshStandardMaterial({ map: t, roughness: .8 }), mat('#3b2616')], 0, 0, .02, KB);
  const brass = new THREE.MeshStandardMaterial({ color: '#b8893e', metalness: .8, roughness: .35 }), iron = new THREE.MeshStandardMaterial({ color: '#3a3532', metalness: .7, roughness: .5 });
  [-.3, -.1, .1, .3].forEach((x, i) => { const hook = add(new THREE.CylinderGeometry(.012, .012, .07, 8), iron, x, .1, .075, KB); hook.rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(.016, 8, 6), iron, x, .1, .11, KB);
    if (i === 2) return;                                              // the bare hook: the house key is gone
    const k = new THREE.Group(); k.position.set(x, .1, .09); k.rotation.z = (i - 1) * .05; KB.add(k);
    const m = i === 0 ? iron : brass, s = i === 3 ? .8 : 1;
    add(new THREE.TorusGeometry(.03 * s, .008, 6, 16), m, 0, -.035 * s, 0, k);
    add(new THREE.BoxGeometry(.012, .13 * s, .01), m, 0, -.13 * s, 0, k);
    add(new THREE.BoxGeometry(.03 * s, .014, .01), m, .014 * s, -.18 * s, 0, k); add(new THREE.BoxGeometry(.024 * s, .012, .01), m, .012 * s, -.155 * s, 0, k); }); }
const winMats = [];
function win(x, y, z, face = 'z') { const m = new THREE.MeshStandardMaterial({ color: '#20242c', emissive: '#ffb45e', emissiveIntensity: 0, roughness: .4 }); winMats.push(m);
  const o = add(new THREE.BoxGeometry(face === 'z' ? 1 : .1, 1.2, face === 'z' ? .1 : 1), m, x, y, z, farm); o.castShadow = false;
  const fr = add(new THREE.BoxGeometry(face === 'z' ? 1.25 : .08, 1.45, face === 'z' ? .08 : 1.25), mat('#efe9dc'), x - (face === 'x' ? .03 : 0), y, z - (face === 'z' ? .03 : 0), farm); fr.castShadow = false; return m; }
const W1 = [win(-3.6, 1.7, 7.06), win(1.6, 1.7, 7.06), win(-3.6, 4.2, 7.06), win(-1, 4.2, 7.06), win(1.6, 4.2, 7.06)];
// the attic window in the west gable, and the chimney
// the attic window glows from inside; its light is drawn on a little canvas so a shadow can cross it (someone walking up there)
const atticC = document.createElement('canvas'); atticC.width = 140; atticC.height = 180; const atticG = atticC.getContext('2d'), atticTex = new THREE.CanvasTexture(atticC);
atticTex.colorSpace = THREE.SRGBColorSpace;
function drawAttic(sx) { const g = atticG; const gr = g.createRadialGradient(70, 110, 10, 70, 100, 120); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#8a6a4a');
  g.fillStyle = gr; g.fillRect(0, 0, 140, 180); g.fillStyle = '#3a2c22'; g.fillRect(66, 0, 8, 180); g.fillRect(0, 86, 140, 8);   // glazing bars
  if (sx !== null) { g.save(); g.filter = 'blur(6px)'; g.fillStyle = 'rgba(0,0,0,.92)'; g.beginPath(); g.ellipse(sx, 52, 17, 21, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(sx - 42, 180); g.quadraticCurveTo(sx - 38, 78, sx, 74); g.quadraticCurveTo(sx + 38, 78, sx + 42, 180); g.fill(); g.restore(); }
  atticTex.needsUpdate = true; }
drawAttic(null);
const atticM = new THREE.MeshStandardMaterial({ color: '#15181e', emissive: '#ff9c48', emissiveMap: atticTex, emissiveIntensity: 0, roughness: .4 });
add(new THREE.BoxGeometry(.12, .9, .7), atticM, -5.08, 6.9, 4, farm).castShadow = false;
add(new THREE.BoxGeometry(.08, 1.1, .9), mat('#efe9dc'), -5.03, 6.9, 4, farm).castShadow = false;
const chim = add(new THREE.BoxGeometry(.9, 2.6, .9), mat('#7b6f66'), 1.5, 8.2, 3.2, farm);
add(new THREE.BoxGeometry(1.05, .3, 1.05), mat('#eef2f7'), 1.5, 9.55, 3.2, farm);
// evidence markers: one for each of the six people, standing up out of the snow before the door
const markers = [];
for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#f2c230'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1b1712'; g.font = 'bold 92px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 64, 70);
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 5; g.strokeRect(3, 3, 122, 122);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const face = new THREE.MeshStandardMaterial({ map: t, roughness: .6 }), side = mat('#d9a922'), grp = new THREE.Group(); scene.add(grp);
  for (const sd of [-1, 1]) { const pl = add(new THREE.BoxGeometry(.26, .26, .012), [side, side, side, side, sd > 0 ? face : side, sd > 0 ? side : face], 0, .12, sd * .045, grp); pl.rotation.x = sd * .36; }
  grp.position.set(-2.25 + i * .46, 0, 8.3 + (i % 2) * .28); grp.rotation.y = -.12 + (i % 3) * .08; grp.visible = false; markers.push(grp); }
const markerAt = (() => { const w = L.l8.words.find(w => w.w.startsWith('six')); return markers.map((_, i) => w.t0 + i * .2); })();
const glowA = new THREE.PointLight('#ffae5c', 0, 16, 2); glowA.position.set(-1, 2.5, 9); scene.add(glowA);
const glowB = new THREE.PointLight('#ffae5c', 0, 10, 2); glowB.position.set(-6.2, 6.9, 4); scene.add(glowB);

// yard things: a well, a woodpile, a cart, fences
add(new THREE.CylinderGeometry(1, 1.1, 1.2, 14), mat('#8a8279'), 5, .6, 12); add(new THREE.CylinderGeometry(1.05, 1.05, .15, 14), mat('#eef2f7'), 5, 1.25, 12);
for (const s of [-1, 1]) add(new THREE.BoxGeometry(.15, 2.4, .15), mat('#4b3626'), 5 + s * .9, 1.8, 12); add(new THREE.BoxGeometry(2.2, .2, .2), mat('#4b3626'), 5, 3, 12);
for (let i = 0; i < 14; i++) add(new THREE.CylinderGeometry(.28, .28, 2.2, 8), mat('#8b6748'), 17.5, .3 + Math.floor(i / 5) * .5, -6 + (i % 5) * .58).rotation.z = Math.PI / 2;
{ const cart = new THREE.Group(); cart.position.set(18, 0, 10); cart.rotation.y = .5; scene.add(cart);
  add(new THREE.BoxGeometry(2.4, .8, 4), mat('#5c4330'), 0, 1.2, 0, cart); for (const s of [-1, 1]) add(new THREE.TorusGeometry(.8, .12, 8, 18), mat('#3a2a1e'), s * 1.3, .8, .6, cart).rotation.y = Math.PI / 2; }
for (let i = 0; i < 24; i++) { const x = -20 + i * 1.75; if (Math.abs(x + 5) < 3) continue; add(new THREE.BoxGeometry(.18, 1.3, .18), mat('#4b3626'), x, .65, 18); }
add(new THREE.BoxGeometry(40, .12, .1), mat('#4b3626'), 0, 1.0, 18); add(new THREE.BoxGeometry(40, .12, .1), mat('#4b3626'), 0, .55, 18);

// ---------- the footprints: from the forest to the house, none going back ----------
const trail = new THREE.CatmullRomCurve3([v(-19, 0, -15), v(-15, 0, -7), v(-11.5, 0, 1), v(-8, 0, 8.5), v(-4, 0, 9.8), v(-1, 0, 7.9)]);
const printTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  g.filter = 'blur(2.5px)'; g.fillStyle = '#ffffff';
  g.beginPath(); g.ellipse(32, 40, 17, 30, 0, 0, Math.PI * 2); g.fill();          // the sole, toe at the top
  g.beginPath(); g.ellipse(32, 98, 13, 16, 0, 0, Math.PI * 2); g.fill();          // the heel
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const printMat = new THREE.MeshStandardMaterial({ color: '#7488a8', roughness: 1, alphaMap: printTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const printGeo = new THREE.PlaneGeometry(.15, .31);
function printAt(o, x, z, tx, tz) { o.position.set(x, snowH(x, z) + .02, z); o.rotation.set(-Math.PI / 2, 0, Math.atan2(-tx, -tz)); o.updateMatrix(); }
{ const len = trail.getLength(), N = Math.floor(len / .5), inst = new THREE.InstancedMesh(printGeo, printMat, N), o = new THREE.Object3D();
  for (let i = 0; i < N; i++) { const u = (i + .5) / N, p = trail.getPointAt(u), tg = trail.getTangentAt(u), side = i % 2 ? 1 : -1, j = Math.sin(i * 12.9898) * .12;
    const tx = tg.x * Math.cos(j) - tg.z * Math.sin(j), tz = tg.x * Math.sin(j) + tg.z * Math.cos(j);
    printAt(o, p.x - tg.z * .11 * side, p.z + tg.x * .11 * side, tx, tz); inst.setMatrixAt(i, o.matrix); }
  inst.receiveShadow = true; scene.add(inst); }

// ---------- the forest: dark firs with snow on them ----------
function fir(x, z, s) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
  add(new THREE.CylinderGeometry(.18, .25, 1.2, 6), mat('#3a2a1e'), 0, .6, 0, g);
  for (let k = 0; k < 3; k++) { add(new THREE.ConeGeometry(1.5 - k * .38, 1.9, 8), mat('#1f3a2c', { flatShading: true }), 0, 1.5 + k * 1.05, 0, g);
    add(new THREE.ConeGeometry(1.0 - k * .26, .8, 8), mat('#eef2f7', { flatShading: true }), 0, 2.15 + k * 1.05, 0, g); } }
for (let i = 0; i < 140; i++) { const x = -21 + rnd() * 42, z = -21 + rnd() * 42;
  const inForest = (x < -10 && z < 8 - (x + 21) * .4) || z < -14;
  if (!inForest) continue;
  let near = false; for (let k = 0; k <= 40; k++) if (trail.getPointAt(k / 40).distanceTo(v(x, 0, z)) < 1.8) near = true;
  if (x > -6 && z > -11) near = true; if (x > 8 && z > -11) near = true;
  if (!near) fir(x, z, .8 + rnd() * .7); }
for (const [x, z] of [[19, -2], [20, 14], [-19, 16], [7, 15], [14, 16]]) fir(x, z, .9);

// ---------- falling snow ----------
const NS = 1800, snowPos = new Float32Array(NS * 3), snow0 = [];
for (let i = 0; i < NS; i++) snow0.push([(rnd() - .5) * 60, rnd() * 34, (rnd() - .5) * 60, rnd() * 6]);
const snowG = new THREE.BufferGeometry(); snowG.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
{ const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  scene.add(new THREE.Points(snowG, new THREE.PointsMaterial({ size: .32, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, color: '#ffffff', opacity: .9 }))); }

// ---------- the people: 2.5D cut-out puppets standing in the snow ----------
const FS_ = .82, NAMES = ['andreas', 'cazilia', 'viktoria', 'maria', 'georg', 'stranger'], P = {};
CAST.forEach((c, i) => { const r = puppet(c); r.root.scale.setScalar(FS_); r.root.visible = false; scene.add(r.root); P[NAMES[i]] = r; });
const WALK = Object.fromEntries(TL.walks.map(w => [w.who, w]));
function walkAt(w, t) { const k = clamp((t - w.t0) / (w.t1 - w.t0)), d = Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]) * k;
  return { x: lerp(w.from[0], w.to[0], k), z: lerp(w.from[1], w.to[1], k), dir: Math.atan2(w.to[0] - w.from[0], w.to[1] - w.from[1]),
    walk: { amp: ss(w.t0 - .05, w.t0 + .35, t) * (1 - ss(w.t1 - .35, w.t1 + .05, t)), ph: Math.PI * d / w.stride } }; }
const yawTo = (x, z, px, pz) => Math.atan2(px - x, pz - z);
const turnAng = (a, b, k) => { let d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * k; };
// A paper figure always shows its painted front to the lens (never edge-on); which way it faces, left or right, is a mirrored
// card. side(t) says which way a figure should face at time t; it is averaged over half a second, so a change of side
// is the card turning over, like a puppet turning round. turn: up to .6 rad of real rotation toward something it looks at.
const camAt = t => { const u = uAt(clamp(t, 0, DUR)); return [camC.getPoint(u), lookC.getPoint(u)]; };
const screenSide = (t, dx, dz) => { const [c, l] = camAt(t), fx = l.x - c.x, fz = l.z - c.z; return Math.sign(-fz * dx + fx * dz) || 1; };
const smoothSide = (side, t) => { let s = 0; for (let k = -4; k <= 4; k++) s += side(t + k * .06); return s / 9; };
const wrapA = a => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
function place(name, on, x, z, side, pose, t, { turn = 0, back = false } = {}) { const r = P[name]; r.root.visible = on; if (!on) return;
  const sx = smoothSide(side, t), face = yawTo(x, z, camera.position.x, camera.position.z) + (back ? Math.PI : 0);
  r.root.position.set(x, 0, z); r.root.rotation.y = face + turn; r.root.scale.set(FS_ * (Math.abs(sx) < .04 ? .04 * Math.sign(sx || 1) : sx), FS_, FS_);
  r.pose({ t, blink: name !== 'stranger' && r.blinkAt(t), ...pose }); }
// walkers leave their own prints, one per footfall (the same instants as the crunches in sfx.py)
const ownPrints = TL.walks.map(w => { const half = w.stride / w.speed / 2, dx = w.to[0] - w.from[0], dz = w.to[1] - w.from[1], d = Math.hypot(dx, dz);
  const at = w.steps.map(t => t + half).filter(t => t <= w.t1), inst = new THREE.InstancedMesh(printGeo, printMat, at.length), o = new THREE.Object3D();
  at.forEach((t, i) => { const k = (t - w.t0) / (w.t1 - w.t0), side = i % 2 ? 1 : -1;
    printAt(o, lerp(w.from[0], w.to[0], k) - dz / d * .1 * side, lerp(w.from[1], w.to[1], k) + dx / d * .1 * side, dx / d, dz / d); inst.setMatrixAt(i, o.matrix); });
  inst.count = 0; inst.frustumCulled = false; scene.add(inst); return { inst, at }; });
const lanternLight = new THREE.PointLight('#ffb25c', 0, 9, 1.6); scene.add(lanternLight);
const strangerRim = new THREE.SpotLight('#9fb4e8', 0, 14, .35, .8, 1.5); scene.add(strangerRim, strangerRim.target);

// ---------- chimney smoke ----------
const puffs = []; for (let i = 0; i < 14; i++) { const m = new THREE.MeshStandardMaterial({ color: '#c9cdd4', transparent: true, opacity: 0, depthWrite: false, roughness: 1 });
  const p = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 1), m); scene.add(p); puffs.push(p); }

// ---------- post: macro-lens depth of field, colour, vignette, grain ----------
const base = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
base.depthTexture = new THREE.DepthTexture(W, H); base.depthTexture.type = THREE.FloatType;
const composer = new EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(W, H);
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }';
const DOF = (first, dir) => ({ uniforms: { tDiffuse: { value: null }, tColor: { value: null }, tDepth: { value: null }, first: { value: first },
    dir: { value: new THREE.Vector2(...dir) }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 20 }, maxR: { value: 6 }, near: { value: camera.near }, far: { value: camera.far } },
  vertexShader: VS, fragmentShader: `#include <packing>
    uniform sampler2D tDiffuse, tColor, tDepth; uniform float first, focus, maxR, near, far; uniform vec2 dir, res; varying vec2 vUv;
    vec4 src(vec2 u){ return first > .5 ? texture2D(tColor, u) : texture2D(tDiffuse, u); }
    float coc(vec2 u){ float z = -perspectiveDepthToViewZ(texture2D(tDepth, u).x, near, far); return maxR * smoothstep(.07, .5, abs(z - focus) / focus); }
    void main(){ float r = coc(vUv); if (r < .3) { gl_FragColor = src(vUv); return; }
      vec4 s = vec4(0.); float tw = 0.;
      for (int i = -7; i <= 7; i++) { float f = float(i); vec2 o = dir * f * r / 7. / res; float w = exp(-f*f/24.);
        w *= clamp(coc(vUv + o) / max(r, .01) + .1, 0., 1.); s += src(vUv + o) * w; tw += w; }
      gl_FragColor = s / tw; }` });
const dofH = new ShaderPass(DOF(1, [1, 0]), 'tUnused'), dofV = new ShaderPass(DOF(0, [0, 1]));
for (const p of [dofH, dofV]) { p.uniforms.tColor.value = base.texture; p.uniforms.tDepth.value = base.depthTexture; composer.addPass(p); }
composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, fade: { value: 1 } }, vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float t, fade; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + t * 17.) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(.299,.587,.114));
      c.rgb = mix(vec3(l), c.rgb, .92); c.rgb = mix(c.rgb, c.rgb * vec3(.94, 1., 1.07), .5);   // a little cooler
      float d = distance(vUv, vec2(.5)); c.rgb *= 1. - .45 * smoothstep(.3, .85, d);
      c.rgb += (h(vUv * 900.) - .5) * .035; c.rgb *= fade; gl_FragColor = c; }` });
composer.addPass(grade);

// ---------- the one continuous camera move, keyed to the narration ----------
const K = [
  [0, v(-46, 5, 60), v(-33, -2.7, 34)],                 // the case file on the desk
  [2.4, v(-44, 8, 58), v(-31, -2.3, 33)],
  [6.2, v(-30, 21, 45), v(-4, 0, 6)],                   // up: the model farm in the snow
  [9.2, v(-9, 6.5, 22), v(-.5, 1.2, 8.6)],              // down to the house
  [11.6, v(-1.2, 3.6, 16.6), v(-.3, .75, 8.7)],        // the family at the door
  [15.0, v(-1.5, 3.5, 16.2), v(-.6, .75, 8.6)],
  [17.6, v(-5, 3.3, 16.6), v(-3.6, .8, 9.6)],          // with Andreas, along the trail
  [20.6, v(-8.6, 3.2, 17), v(-6.4, .8, 10.6)],
  [23.2, v(-6.0, 3.0, 15.2), v(-8.0, .8, 6.4)],        // he stops, lifts the lantern to the forest
  [26.4, v(-9.0, 3.6, 9.4), v(-16, .5, -7)],              // past him: the snow, no prints leading away
  [27.2, v(-5.6, 2.8, 12.0), v(-3.0, 1.4, 7.4)],
  [28.3, v(-2.3, 1.75, 9.2), v(-2.45, 1.42, 7.0)],      // close on the key board: one hook is bare
  [29.7, v(-2.2, 1.85, 9.4), v(-2.45, 1.45, 7.0)],
  [32.0, v(-11, 6, 12.5), v(-5, 5.8, 4.2)],              // up to the attic window: a light, and a shadow crossing it
  [35.0, v(-12.6, 7.2, 7.8), v(-5, 6.9, 4)],
  [37.8, v(5.5, 3.6, 18.5), v(-2.6, 1, 14.6)],           // the new maid comes through the gate
  [41.0, v(3.6, 3.3, 15.6), v(-2.2, 1.1, 10.4)],
  [43.6, v(2.4, 3.6, 16.2), v(-.8, 1.3, 8.0)],           // that night they go in, one by one; the door shuts
  [46.2, v(1.6, 5.0, 21.5), v(-.2, 3.4, 7)],             // the whole house; its lights go out
  [47.6, v(1.2, 5.2, 21.8), v(-.4, 3.0, 7)],
  [50.2, v(-.9, 2.6, 13.4), v(-1.1, .45, 8.4)],           // down to the door: six markers in the snow
  [52.6, v(-.7, 2.5, 13.0), v(-1.0, .45, 8.4)],
  [54.4, v(-3.4, 4.6, 10.4), v(3.6, -.2, 8.1)],            // days later: prints appear, from the house to the barn
  [56.8, v(-1.8, 4.8, 10.8), v(5.6, -.2, 8.1)],
  [58.8, v(6.5, 8.6, 19.5), v(2.6, 8.2, 4)],             // smoke from the chimney
  [60.4, v(-5, 7.6, 19), v(-3, 4.4, 6)],
  [62.0, v(-16.5, 6.6, 12.4), v(-6.5, 3.6, 3.5)],        // the attic light, and who stands below it
  [64.2, v(-12.6, 4.4, 8.6), v(-6.9, 2.8, 3.1)],
  [66.6, v(-4, 3.2, 26.6), v(-1.2, .9, 19.2)],           // the inspector at the fence
  [69.0, v(-4.8, 3.7, 28), v(-1.2, 1, 19)],
  [DUR, v(-50, 40, 62), v(0, 0, 4)],                    // pull away into the dark
];
const camC = new THREE.CatmullRomCurve3(K.map(k => k[1]), false, 'centripetal'), lookC = new THREE.CatmullRomCurve3(K.map(k => k[2]), false, 'centripetal');
const idxAt = t => { if (t <= K[0][0]) return 0; for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) return i + (t - K[i][0]) / (K[i + 1][0] - K[i][0]); return K.length - 1; };
const uAt = t => { let s = 0, n = 0; for (let k = -8; k <= 8; k++) { s += idxAt(clamp(t + k * .09, 0, DUR)); n++; } return s / n / (K.length - 1); };   // smoothed: no jolts between keys

// ---------- captions ----------
const out = document.createElement('canvas'); out.width = W; out.height = H; const ox = out.getContext('2d');
const FS = Math.round(W * .056);
function wrap(words, maxW) { const rows = [[]]; ox.font = `700 ${FS}px Georgia, "DejaVu Serif", serif`;
  for (const w of words) { const row = rows[rows.length - 1], test = [...row, w].map(x => x.w).join(' '); if (row.length && ox.measureText(test).width > maxW) rows.push([w]); else row.push(w); } return rows; }
function captions(t) {
  const l = TL.lines.find(l => t >= l.t0 - .15 && t < l.t1 + .35); if (!l) return;
  const a = ss(l.t0 - .15, l.t0 + .1, t) * (1 - ss(l.t1 + .15, l.t1 + .35, t));
  const rows = wrap(l.words, W * .82), lh = FS * 1.3, y0 = H * .785 - (rows.length - 1) * lh / 2;
  ox.textBaseline = 'middle'; ox.lineJoin = 'round';
  rows.forEach((row, ri) => { const full = row.map(x => x.w).join(' '); let x = (W - ox.measureText(full).width) / 2; const y = y0 + ri * lh;
    for (const w of row) { const said = t >= w.t0, now = t >= w.t0 && t < w.t1 + .05;
      ox.globalAlpha = a; ox.lineWidth = FS * .16; ox.strokeStyle = 'rgba(0,0,0,.85)'; ox.strokeText(w.w, x, y);
      ox.fillStyle = now ? '#ffd27a' : '#f4efe6'; ox.fillText(w.w, x, y); x += ox.measureText(w.w + ' ').width; } });
  ox.globalAlpha = 1; }
function titles(t) {
  const a = ss(.3, 1.2, t) * (1 - ss(4.2, 5.2, t)), b = ss(DUR - 2.6, DUR - 1.8, t);
  ox.textAlign = 'left'; ox.textBaseline = 'middle';
  if (a > 0) { ox.globalAlpha = a; ox.font = `600 ${Math.round(W * .03)}px Georgia, serif`; ox.fillStyle = '#e9dcc0'; ox.letterSpacing = `${W * .012}px`;
    const s = 'UNSOLVED  ·  CASE 01'; ox.fillText(s, (W - ox.measureText(s).width) / 2, H * .11);
    ox.font = `700 ${Math.round(W * .075)}px Georgia, serif`; ox.letterSpacing = `${W * .004}px`; const s2 = 'HINTERKAIFECK';
    ox.lineWidth = W * .01; ox.strokeStyle = 'rgba(0,0,0,.7)'; ox.strokeText(s2, (W - ox.measureText(s2).width) / 2, H * .16); ox.fillStyle = '#f4efe6'; ox.fillText(s2, (W - ox.measureText(s2).width) / 2, H * .16); }
  if (b > 0) { ox.globalAlpha = b; ox.font = `700 ${Math.round(W * .07)}px Georgia, serif`; ox.letterSpacing = `${W * .006}px`; const s = 'Who was in the attic?';
    ox.lineWidth = W * .01; ox.strokeStyle = 'rgba(0,0,0,.7)'; ox.strokeText(s, (W - ox.measureText(s).width) / 2, H * .5); ox.fillStyle = '#f4efe6'; ox.fillText(s, (W - ox.measureText(s).width) / 2, H * .5); }
  ox.globalAlpha = 1; ox.letterSpacing = '0px'; }

// ---------- one frame: staging (camera, people, lights) then drawing ----------
const CAMF = [-1.3, 16.4];   // where the camera stands when it meets the family
const NIGHT = TL.night, offAt = [5.3, 5.7, 6.1, 6.5, 6.9].map(d => NIGHT + d);
function stage(t) {
  const u = uAt(t), look = lookC.getPoint(u);
  camera.position.copy(camC.getPoint(u)); camera.lookAt(look); camera.updateMatrixWorld();
  const fd = camera.position.distanceTo(look); for (const p of [dofH, dofV]) { p.uniforms.focus.value = fd; p.uniforms.maxR.value = 4 + 4 * ss(4, 9, t); }
  // Andreas: at the door; then out along the trail with his lantern; he stops, peers toward the forest and lifts the lantern
  const wa = WALK.andreas, A = walkAt(wa, t), wdx = wa.to[0] - wa.from[0], wdz = wa.to[1] - wa.from[1];
  const aSide = tt => tt < wa.t0 - .15 ? 1 : screenSide(tt, wdx, wdz);
  const stop = ss(wa.t1, wa.t1 + .9, t), forestYaw = yawTo(A.x, A.z, -16, -8), camYaw = yawTo(A.x, A.z, camera.position.x, camera.position.z);
  place('andreas', t < L.l5.t0 + 1.2, A.x, A.z, aSide, {
      walk: A.walk, raise: t < wa.t0 ? .18 * ss(L.l2.t0, L.l2.t0 + .6, t) : .26 + .42 * stop, lean: -.07 * stop,
      headTurn: t < wa.t0 ? .35 * ss(L.l2.t0 + 1, L.l2.t0 + 1.6, t) * (1 - ss(L.l2.t1 - 1, L.l2.t1, t)) : stop * .3 * Math.sin((t - wa.t1) * 1.1),
      headTilt: -.06 * stop }, t, { turn: clamp(wrapA(forestYaw - camYaw), -.6, .6) * stop });
  for (const op of ownPrints) op.inst.count = op.at.filter(x => x <= t).length;
  P.andreas.lantern.getWorldPosition(lanternLight.position);
  lanternLight.intensity = P.andreas.root.visible ? (t < wa.t0 ? 3 : 7) * (.85 + .1 * Math.sin(t * 11) + .05 * Math.sin(t * 23.7)) : 0;
  // that night they go in, one after another: the door opens, each walks into the dark hallway and is lost in it, the door shuts
  const doorOpen = ss(NIGHT, NIGHT + .7, t) * (1 - ss(NIGHT + 4.4, NIGHT + 5.1, t));
  doorHinge.rotation.y = 1.35 * doorOpen;   // inward, into the hallway
  const shut = t > NIGHT + 5.1;
  function goIn(name, home, side0, pose) { const w = WALK[name + '_in'], G = walkAt(w, t), k = clamp((t - w.t0) / (w.t1 - w.t0));
    const dark = ss(.6, 1, k), r = P[name];
    place(name, !shut, t < w.t0 ? home[0] : G.x, t < w.t0 ? home[1] : G.z,
      tt => tt < w.t0 - .15 ? side0 : screenSide(tt, w.to[0] - w.from[0], w.to[1] - w.from[1]), { ...pose, walk: G.walk }, t);
    r.root.scale.z = FS_ * (1 - .85 * ss(.75, 1, k));
    for (const m of r.root.userData.mats) { m.userData.base ??= m.color.clone(); m.color.copy(m.userData.base).multiplyScalar(1 - .9 * dark); }
    r.root.userData.inside = shut; }
  // his wife and daughter at the door, turned toward each other: talking, then searching for the keys
  const look5 = ss(L.l5.t0 - .3, L.l5.t0 + .4, t) * (1 - ss(L.l6.t0, L.l6.t0 + .6, t));
  goIn('cazilia', [-.2, 9.3], 1,
    { headTurn: .5 * ss(L.l2.t0 + 2, L.l2.t0 + 2.6, t) * (1 - ss(L.l2.t1, L.l2.t1 + .6, t)) + look5 * .55 * Math.sin((t - L.l5.t0) * 1.5), armF: .04, lean: -look5 * .04 });
  goIn('viktoria', [1.0, 8.6], -1,
    { headTurn: -.45 * ss(L.l2.t0 + 2.2, L.l2.t0 + 2.8, t) * (1 - ss(L.l2.t1, L.l2.t1 + .6, t)) - look5 * .5 * Math.sin((t - L.l5.t0) * 1.2 + 1),
      armF: .16 * ss(L.l2.t0 + 2.4, L.l2.t0 + 3, t) * (1 - ss(L.l2.t1, L.l2.t1 + .6, t)) * (.6 + .4 * Math.sin(t * 2.6)), lean: -look5 * .05 });
  // the maid: through the gate with her suitcase, to the door, where they meet her; then she goes in last
  const wm = WALK.maria, M = walkAt(wm, t), mi = WALK.maria_in;
  if (t < mi.t0) place('maria', t > L.l6.t0, M.x, M.z, tt => screenSide(tt, wm.to[0] - wm.from[0], wm.to[1] - wm.from[1]),
    { walk: M.walk, armF: -.04, headTurn: -.3 * ss(wm.t1 + .2, wm.t1 + 1, t), headTilt: .05 * ss(wm.t1 + .2, wm.t1 + 1, t) }, t,
    { turn: -.45 * ss(wm.t1, wm.t1 + .9, t) * (1 - ss(mi.t0 - .5, mi.t0, t)) });
  else goIn('maria', [M.x, M.z], 1, { armF: -.04 });
  // the stranger under the attic window
  const stOn = t > L.l9.t0;
  place('stranger', stOn, -7.4, 2.8, () => 1, { headTilt: .09 * ss(L.l10.t0, L.l10.t1 + 1, t) }, t);
  strangerRim.intensity = stOn ? 60 : 0; strangerRim.position.set(-14, 9, -6); strangerRim.target.position.set(-7.4, 1, 2.8);
  // the inspector at the fence, his back to us, writing
  place('georg', t > L.l10.t0, -1.2, 20.2, () => 1,
    { armF: .05 * Math.sin(t * 9) * (1 - ss(L.l11.t0 + 1, L.l11.t0 + 1.4, t)), headTilt: -.07 * (1 - ss(L.l11.t0 + 1, L.l11.t0 + 1.6, t)) }, t, { back: true });
  return look; }

function scenery(t) {
  // the house lights, put out one by one on the night of the murders
  W1.forEach((m, i) => { m.emissiveIntensity = 1.6 * (1 - ss(offAt[i], offAt[i] + .15, t)) * (.93 + .07 * Math.sin(t * 9 + i * 2)); });
  glowA.intensity = 30 * (1 - ss(offAt[1], offAt[4] + .2, t));
  // the markers stand up out of the snow one by one, with a little overshoot, like something set down by hand
  markers.forEach((m, i) => { const k = clamp((t - markerAt[i]) / .32); m.visible = k > 0;
    m.scale.set(1, k <= 0 ? .001 : k < 1 ? Math.sin(k * Math.PI * .5) * (1 + .25 * Math.sin(k * Math.PI)) : 1, 1); });
  // the night of the footsteps: a dim light behind the attic window, and a shadow crossing it in time with the thumps
  const fw = L.l6.words.find(w => w.w.startsWith('footsteps')).t0, a6 = ss(L.l6.t0 - .4, L.l6.t0 + .6, t) * (1 - ss(L.l7.t0 - 1.5, L.l7.t0 - .5, t));
  const walkS = clamp((t - fw) / 2.6);
  // after: a faint light in the attic, flickering like a candle
  const att = ss(L.l9.t1 - .5, L.l10.t0 + .3, t) * (.75 + .25 * Math.sin(t * 13) * Math.sin(t * 7.3 + 1));
  atticM.emissiveIntensity = 2.2 * att + 1.3 * a6 * (.85 + .15 * Math.sin(t * 11)); glowB.intensity = 14 * att + 5 * a6;
  drawAttic(a6 > 0 && walkS > 0 && walkS < 1 ? -50 + walkS * 240 : null);
  // smoke from the chimney in the days after
  const sm = ss(L.l9.t0 - .3, L.l9.t0 + 1.2, t);
  puffs.forEach((p, i) => { const age = ((t * .42 + i / puffs.length) % 1); p.position.set(1.5 + age * 2.6 + Math.sin(age * 6 + i) * .3, 9.7 + age * 7, 3.2 - age * 1.2);
    p.scale.setScalar(.6 + age * 2.2); p.material.opacity = sm * .55 * Math.sin(age * Math.PI); p.visible = sm > 0; });
  for (let i = 0; i < NS; i++) { const [x, y, z, ph] = snow0[i]; snowPos[i * 3] = x + Math.sin(t * .7 + ph) * .6; snowPos[i * 3 + 1] = ((y - t * 1.6) % 34 + 34) % 34; snowPos[i * 3 + 2] = z + Math.cos(t * .5 + ph) * .6; }
  snowG.attributes.position.needsUpdate = true; }

window.DUR = DUR;
window.frame = t => {
  stage(t); scenery(t);
  grade.uniforms.t.value = t; grade.uniforms.fade.value = ss(0, .8, t) * (1 - .55 * ss(DUR - 2.8, DUR - .2, t));
  renderer.setRenderTarget(base); renderer.render(scene, camera); renderer.setRenderTarget(null); composer.render();
  ox.clearRect(0, 0, W, H); ox.drawImage(renderer.domElement, 0, 0); titles(t); captions(t);
  return out.toDataURL('image/jpeg', .92).split(',')[1];
};
// the continuity check: a person may appear, vanish or jump only while the camera cannot see them
window.audit = () => {
  const fr = new THREE.Frustum(), m = new THREE.Matrix4(), sp = new THREE.Sphere(), prev = {}, issues = [];
  for (let f = 0; f <= DUR * 24; f++) { const t = f / 24; stage(t);
    m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(m);
    for (const n of NAMES) { const r = P[n].root, cur = { vis: r.visible, p: r.position.clone() }, pv = prev[n];
      if (pv && !P[n].root.userData.inside && (pv.vis !== cur.vis || (cur.vis && pv.p.distanceTo(cur.p) > .3))) {
        const at = (cur.vis ? cur.p : pv.p).clone(); sp.set(at.add(new THREE.Vector3(0, .75, 0)), .85);
        if (fr.intersectsSphere(sp)) issues.push(`${t.toFixed(2)}s ${n} ${pv.vis !== cur.vis ? (cur.vis ? 'appears' : 'vanishes') : 'jumps'} in view`); }
      prev[n] = cur; } }
  return issues; };
window.READY = true;
