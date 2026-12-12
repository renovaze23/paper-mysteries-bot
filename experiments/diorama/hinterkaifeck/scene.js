// Hinterkaifeck (1922) teaser: a snowy farmstead model on a detective's desk, one continuous camera move, narration captions.
// window.frame(t) draws the frame at time t and returns it as a JPEG (base64), the same on every run.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TexturePass } from 'three/addons/postprocessing/TexturePass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { CAST, puppet } from '../characters/cast.js';
import { build as buildInterior, FLOOR2 } from './interior.js';

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 1080), H = +(Q.get('h') || 1920);
// stills for artwork: ?clean (no titles or captions) and ?cam=px,py,pz,lx,ly,lz (a fixed camera instead of the move)
const CLEAN = Q.has('clean'), CAM = Q.get('cam') && Q.get('cam').split(',').map(Number);
const TL = await (await fetch('./timeline.json')).json();
const L = Object.fromEntries(TL.lines.map(l => [l.id, l])), DUR = TL.dur, E = TL.ev;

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
// hollow: { inM, gapW, gapE } builds back and side walls (a side wall can have a doorway [z0, z1, height]) and a front
// wall on its own hinge at the foot of the facade, so it can fold down onto the snow like the front of a doll's house.
function sideWall(x, z0, z1, h, m, gap) { const t = .2;
  if (!gap) { add(new THREE.BoxGeometry(t, h, z1 - z0), m, x, h / 2, (z0 + z1) / 2, farm); return; }
  const [a, b, dh] = gap; add(new THREE.BoxGeometry(t, h, a - z0), m, x, h / 2, (z0 + a) / 2, farm); add(new THREE.BoxGeometry(t, h, z1 - b), m, x, h / 2, (b + z1) / 2, farm);
  add(new THREE.BoxGeometry(t, h - dh, b - a), m, x, dh + (h - dh) / 2, (a + b) / 2, farm); }
function block(x0, x1, z0, z1, h, wallM, roofH, alongX = true, hollow = null) {
  let panel = null;
  if (!hollow) add(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), wallM, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, farm);
  else { const I = hollow.inM, O = wallM;
    add(new THREE.BoxGeometry(x1 - x0, h, .2), [O, O, O, O, I, O], (x0 + x1) / 2, h / 2, z0 + .1, farm);
    sideWall(x0 + .1, z0, z1, h, [I, O, O, O, O, O], hollow.gapW); sideWall(x1 - .1, z0, z1, h, [O, I, O, O, O, O], hollow.gapE);
    panel = new THREE.Group(); panel.position.set((x0 + x1) / 2, 0, z1); farm.add(panel);
    const fm = [O, O, O, O, O, I], hl = hollow.hole;   // hole: a doorway through the front [xa, xb, height]
    if (!hl) add(new THREE.BoxGeometry(x1 - x0, h, .2), fm, 0, h / 2, -.1, panel);
    else { const cx = (x0 + x1) / 2, [a, b, dh] = hl;
      add(new THREE.BoxGeometry(a - x0, h, .2), fm, (x0 + a) / 2 - cx, h / 2, -.1, panel); add(new THREE.BoxGeometry(x1 - b, h, .2), fm, (b + x1) / 2 - cx, h / 2, -.1, panel);
      add(new THREE.BoxGeometry(b - a, h - dh, .2), fm, (a + b) / 2 - cx, dh + (h - dh) / 2, -.1, panel); } }
  const len = alongX ? x1 - x0 : z1 - z0, wid = alongX ? z1 - z0 : x1 - x0;
  // the gable wall itself (flush with the walls, so the attic window sits on it), then two snow-covered roof slabs over it
  const g0 = gable(len, wid - .02, roofH, wallM); g0.position.set((x0 + x1) / 2, h, (z0 + z1) / 2); if (!alongX) g0.rotation.y = Math.PI / 2; g0.castShadow = g0.receiveShadow = true; farm.add(g0);
  const grp = new THREE.Group(); grp.position.copy(g0.position); grp.rotation.y = g0.rotation.y; farm.add(grp);
  const w2 = wid / 2 + .45, rh = roofH * w2 / (wid / 2), sl = Math.hypot(w2, rh), ang = Math.atan2(rh, w2), dark = mat('#3a302a'), snowM = mat('#e9eef5');
  for (const sd of [-1, 1]) { const slab = add(new THREE.BoxGeometry(len + .7, .32, sl), [dark, dark, snowM, dark, dark, dark], 0, roofH - rh / 2 + .16, sd * w2 / 2, grp); slab.rotation.x = sd * ang; }
  return panel; }
const plaster = mat('#d9d3c4'), boards = mat('#4b3626');
const HP = block(-5, 4, 1, 7, 5.6, plaster, 3.6, true, { inM: mat('#cdbfa4'), gapE: [4, 5.2, 2.2] });   // the house, open-fronted, a door through to the barn
const BP = block(4, 16, 1, 7, 6.2, boards, 3.4, true, { inM: mat('#5a4330'), gapW: [4, 5.2, 2.2], hole: [8.3, 11.7, 4.2] });     // the barn, under the same line of roofs
block(10, 16, -9, 1, 5.8, boards, 3.2, false); // the stable wing
// barn board lines
for (let x = 4.6; x < 16; x += .8) { const door = x > 8.2 && x < 11.8, y0 = door ? 4.2 : 0;   // over the doorway only above it
  add(new THREE.BoxGeometry(.08, 6.2 - y0, .05), mat('#2e2118'), x - 10, (6.2 + y0) / 2, .03, BP).castShadow = false; }
const barnDoor = new THREE.Group(); barnDoor.position.set(8.3 - 10, 0, .06); BP.add(barnDoor);                   // the barn door, on its hinge
add(new THREE.BoxGeometry(3.4, 4.2, .1), mat('#2a1d14'), 1.7, 2.1, 0, barnDoor);
// the house front: door and windows (their glow is lit and put out by the story)
// the front door hangs on a hinge, so it can open onto the dark hallway behind it
const doorHinge = new THREE.Group(); doorHinge.position.set(-1.65 + .5, 0, .06); HP.add(doorHinge);
add(new THREE.BoxGeometry(1.3, 2.4, .1), mat('#3b2a1e'), .65, 1.2, 0, doorHinge);
add(new THREE.BoxGeometry(.07, .07, .1), mat('#b08a4a'), 1.1, 1.15, .07, doorHinge);   // latch
add(new THREE.PlaneGeometry(1.24, 2.36), new THREE.MeshStandardMaterial({ color: '#0d0907', emissive: '#2a170b', emissiveIntensity: .6, roughness: 1 }), -1 + .5, 1.18, .008, HP);
const winMats = [];
function win(x, y, z) { const m = new THREE.MeshStandardMaterial({ color: '#20242c', emissive: '#ffb45e', emissiveIntensity: 0, roughness: .4 }); winMats.push(m);
  const o = add(new THREE.BoxGeometry(1, 1.2, .1), m, x + .5, y, z - 7, HP); o.castShadow = false;
  const fr = add(new THREE.BoxGeometry(1.25, 1.45, .08), mat('#efe9dc'), x + .5, y, z - 7 - .03, HP); fr.castShadow = false; return m; }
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
  grp.position.set(...[[11.25, .04, 4.55], [10.45, .04, 4.95], [9.6, .04, 5.15], [8.85, .04, 5.4], [1.6, FLOOR2, 3.4], [-1.6, FLOOR2, 2.9]][i]); grp.rotation.y = -.12 + (i % 3) * .08; grp.visible = false; markers.push(grp); }
const wordAt = (lid, w) => L[lid].words.find(x => x.w.toLowerCase().startsWith(w)).t0;
const markerAt = [0, 1, 2, 3].map(i => wordAt('l13', 'found') + .2 + i * .25).concat([E.maidKilled + 1.8, L.c2.t1 + .2]);
const IN = buildInterior({ add, mat, farm, scene });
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
for (const [x, z] of [[19, -2], [20, 14], [-19, 16], [18.5, 8], [19.5, 21]]) fir(x, z, .9);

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
// the killer's mattock (the police took the weapon to be a mattock, found in the house later): held at the end of the arm
const mattock = new THREE.Group(); P.stranger.lantern.add(mattock);
{ const wd = new THREE.MeshStandardMaterial({ color: '#5b4127', roughness: .8 }), ir = new THREE.MeshStandardMaterial({ color: '#34322f', metalness: .7, roughness: .4 });
  add(new THREE.BoxGeometry(.055, 1.1, .045), wd, 0, -.33, 0, mattock);
  add(new THREE.BoxGeometry(.5, .085, .06), ir, -.1, -.86, 0, mattock); add(new THREE.BoxGeometry(.06, .2, .055), ir, -.34, -.93, 0, mattock).rotation.z = -.35; }
const bladeBlood = add(new THREE.BoxGeometry(.3, .095, .07), new THREE.MeshStandardMaterial({ color: '#4a0306', roughness: .25 }), -.2, -.86, 0, mattock); bladeBlood.visible = false;
// Andreas's lantern, dropped where he fell, still burning on the floor
const floorLantern = new THREE.Group(); scene.add(floorLantern); floorLantern.visible = false;
{ const ir = new THREE.MeshStandardMaterial({ color: '#2b2a2a', metalness: .6, roughness: .5 });
  add(new THREE.CylinderGeometry(.09, .09, .24, 10), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb45e', emissiveIntensity: 2.4 }), 0, 0, 0, floorLantern);
  add(new THREE.ConeGeometry(.13, .12, 10), ir, 0, .17, 0, floorLantern); add(new THREE.CylinderGeometry(.1, .1, .03, 10), ir, 0, -.13, 0, floorLantern);
  floorLantern.position.set(9.55, .1, 4.75); floorLantern.rotation.set(0, .4, 1.45); }
// blood thrown at each blow: drops on arcs that land on the floor and stay there
const HIT_FROM = [[10.25, 1.3, 4.3, -1, 1], [9.3, .3, 4.3, 0, .6], [9.25, 1.3, 4.5, -1, 1], [5.5, 1.25, 4.6, -1, 1], [2.35, FLOOR2 + 1.25, 3.25, 1, .8, FLOOR2]];   // where, which way, how hard
const NDROP = 110, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshStandardMaterial({ color: '#560306', roughness: .18, metalness: .1 }), NDROP * HIT_FROM.length);
drops.frustumCulled = false; drops.castShadow = false; scene.add(drops);
const drop0 = HIT_FROM.flatMap(([x, y, z, dir, pow, fy = 0]) => Array.from({ length: NDROP }, () => { const a = rnd(), b = rnd(), c = rnd(), d = rnd();
  const vx = dir ? dir * (1.0 + 3.6 * a) * pow : (a - .5) * 3.4, vy = (.3 + 3.0 * b) * pow, vz = (c - .5) * 3.0 * pow, r = .006 + .022 * d * d * d;
  const tl = (vy + Math.sqrt(vy * vy + 2 * 9.8 * (y - fy - .05))) / 9.8; return { x, y, z, vx, vy, vz, r, tl, fy }; }));
const dropO = new THREE.Object3D();
function blood(t) { E.hits.forEach((h, i) => { for (let j = 0; j < NDROP; j++) { const d = drop0[i * NDROP + j], dt = Math.min(t - h, d.tl), k = i * NDROP + j;
  if (t < h) dropO.scale.setScalar(0); else { dropO.position.set(d.x + d.vx * dt, Math.max(d.fy + .05, d.y + d.vy * dt - 4.9 * dt * dt), d.z + d.vz * dt);
    const landed = t - h >= d.tl; dropO.scale.set(d.r * (landed ? 1.9 : 1), d.r * (landed ? .22 : 1.3), d.r * (landed ? 1.9 : 1)); }
  dropO.updateMatrix(); drops.setMatrixAt(k, dropO.matrix); } }); drops.instanceMatrix.needsUpdate = true; }
function walkAt(w, t) { const k = clamp((t - w.t0) / (w.t1 - w.t0)), seg = w.pts.slice(1).map((q, i) => Math.hypot(q[0] - w.pts[i][0], q[1] - w.pts[i][1]));
  const tot = seg.reduce((x, y) => x + y, 0); let d = tot * k, i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
  const a = w.pts[i], b = w.pts[i + 1], f = seg[i] ? Math.min(1, d / seg[i]) : 0, dx = b[0] - a[0], dz = b[1] - a[1];
  return { x: a[0] + dx * f, z: a[1] + dz * f, dx, dz, dir: Math.atan2(dx, dz),
    walk: { amp: ss(w.t0 - .05, w.t0 + .35, t) * (1 - ss(w.t1 - .35, w.t1 + .05, t)), ph: Math.PI * tot * k / w.stride } }; }
const yawTo = (x, z, px, pz) => Math.atan2(px - x, pz - z);
const turnAng = (a, b, k) => { let d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * k; };
// A paper figure always shows its painted front to the lens (never edge-on); which way it faces, left or right, is a mirrored
// card. side(t) says which way a figure should face at time t; it is averaged over half a second, so a change of side
// is the card turning over, like a puppet turning round. turn: up to .6 rad of real rotation toward something it looks at.
const camAt = t => { const u = uAt(clamp(t, 0, DUR)); return [camC.getPoint(u), lookC.getPoint(u)]; };
const screenSide = (t, dx, dz) => { const [c, l] = camAt(t), fx = l.x - c.x, fz = l.z - c.z; return Math.sign(-fz * dx + fx * dz) || 1; };
const smoothSide = (side, t) => { let s = 0; for (let k = -4; k <= 4; k++) s += side(t + k * .06); return s / 9; };
const wrapA = a => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
// fall: struck down, the card tips over backwards and drops out of sight (behind the hay, the bed); inside: hidden by walls
// lie: struck down in the open, the card topples about its feet and lies flat on the floor, face up (lieDir 1: head to -x)
const qUp = new THREE.Quaternion(), qDown = new THREE.Quaternion(), eDown = new THREE.Euler();
function place(name, on, x, z, side, pose, t, { turn = 0, back = false, y = 0, fall = 0, inside = false, lie = 0, lieDir = 1 } = {}) { const r = P[name];
  r.root.userData.inside = inside; r.root.visible = on; if (!on) return;
  const sx = smoothSide(side, t), face = yawTo(x, z, camera.position.x, camera.position.z) + (back ? Math.PI : 0), f2 = fall * fall;
  r.root.position.set(x, y - .45 * f2, z); r.root.rotation.set(0, face + turn, 1.35 * f2 * Math.sign(sx || 1));
  if (lie > 0) { const k = lie * lie * (3 - 2 * lie); qUp.copy(r.root.quaternion); qDown.setFromEuler(eDown.set(-Math.PI / 2 + .62, 0, lieDir * Math.PI / 2));   // not quite flat: tipped a little toward the lens
    r.root.quaternion.slerpQuaternions(qUp, qDown, k); r.root.position.y = y + .27 * k; }
  r.root.scale.set(FS_ * (Math.abs(sx) < .04 ? .04 * Math.sign(sx || 1) : sx), FS_, FS_);
  r.pose({ t, blink: name !== 'stranger' && fall === 0 && r.blinkAt(t), ...pose }); }
// walkers leave their own prints, one per footfall (the same instants as the crunches in sfx.py)
const ownPrints = TL.walks.filter(w => w.prints).map(w => { const half = w.stride / w.speed / 2;
  const at = w.steps.map(t => t + half).filter(t => t <= w.t1), inst = new THREE.InstancedMesh(printGeo, printMat, at.length), o = new THREE.Object3D();
  at.forEach((t, i) => { const p = walkAt(w, t), d = Math.hypot(p.dx, p.dz), side = i % 2 ? 1 : -1;
    printAt(o, p.x - p.dz / d * .1 * side, p.z + p.dx / d * .1 * side, p.dx / d, p.dz / d); inst.setMatrixAt(i, o.matrix); });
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
// ambient occlusion: the soft dark where things meet (corners, under the beds, round the hay), as in a real photo of a model.
// Cut-out cards, glass, blood and snowflakes are left out of its depth pass: there they would be solid rectangles.
composer.addPass(new TexturePass(base.texture));
const gtao = new GTAOPass(scene, camera, W, H);
gtao.overrideVisibility = function () { scene.traverse(o => { this._visibilityCache.set(o, o.visible); const m = o.material;
  if (o.isPoints || o.isLine || (m && !Array.isArray(m) && (m.transparent || m.alphaTest > 0))) o.visible = false; }); };
gtao.updateGtaoMaterial({ radius: .45, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: 16, distanceFallOff: 1 });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 16 }); gtao.blendIntensity = .95;
composer.addPass(gtao);
const dofH = new ShaderPass(DOF(0, [1, 0])), dofV = new ShaderPass(DOF(0, [0, 1]));
for (const p of [dofH, dofV]) { p.uniforms.tColor.value = base.texture; p.uniforms.tDepth.value = base.depthTexture; composer.addPass(p); }
// a little glow round the flames, the lamps and the lit windows (only what is brighter than white)
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), .55, .55, 1.4); composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, fade: { value: 1 } }, vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float t, fade; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + t * 17.) * 43758.5453); }
    void main(){ vec2 q = vUv - .5; float ca = .0022 * dot(q, q) * 4.;                       // a real lens: colours part a little towards the edges
      vec4 c = texture2D(tDiffuse, vUv); c.r = texture2D(tDiffuse, vUv - q * ca).r; c.b = texture2D(tDiffuse, vUv + q * ca).b;
      float l = dot(c.rgb, vec3(.299,.587,.114));
      c.rgb = mix(vec3(l), c.rgb, .92); c.rgb = mix(c.rgb, c.rgb * vec3(.94, 1., 1.07), .5);   // a little cooler
      c.rgb *= mix(vec3(.93, .98, 1.08), vec3(1.05, 1., .94), smoothstep(.12, .7, l));          // cold shadows, warm light, as on film
      c.rgb = mix(c.rgb, c.rgb * c.rgb * (3. - 2. * c.rgb), .18);                              // a soft film curve
      float d = distance(vUv, vec2(.5)); c.rgb *= 1. - .45 * smoothstep(.3, .85, d);
      c.rgb += (h(vUv * 900.) - .5) * .035; c.rgb *= fade; gl_FragColor = c; }` });
composer.addPass(grade);

// ---------- the one continuous camera move, keyed to the narration ----------
const B = E.blows, Wd = (lid, w) => L[lid].words.find(x => x.w.toLowerCase().startsWith(w)).t0;
const K = [
  [0, v(-46, 5, 60), v(-33, -2.7, 34)],                 // the case file on the desk
  [2.4, v(-44, 8, 58), v(-31, -2.3, 33)],
  [6.2, v(-30, 21, 45), v(-4, 0, 6)],                   // up: the model farm in the snow
  [L.l2.t0 - .3, v(-9, 6.5, 22), v(-.5, 1.2, 8.6)],              // down to the house
  [L.l2.t0 + 2.0, v(-1.2, 3.6, 16.6), v(-.3, .75, 8.7)],        // the family at the door
  [L.l2.t1 - .2, v(-1.5, 3.5, 16.2), v(-.6, .75, 8.6)],
  [L.l3.t0 + 1.2, v(-5, 3.3, 16.6), v(-3.6, .8, 9.6)],          // with Andreas, along the trail
  [L.l3.t0 + 3.6, v(-8.2, 3.2, 16.4), v(-6.6, .8, 10.4)],
  [L.l3.t1 - .2, v(-8.6, 4.2, 12.8), v(-12.5, .5, .5)],         // up behind him: the prints run back toward the trees
  [L.l4.t0 + .7, v(-12.8, 3.4, -3.4), v(-17.6, .2, -12.6)],      // the edge of the forest, where they begin: none going back
  [L.l4.t1 + .5, v(-10.6, 3.0, -2.0), v(-14.8, .2, -6.5)],       // and along them, every step of the way...
  [L.l4.t1 + 1.5, v(-7.2, 3.0, 4.5), v(-11.2, .2, 1.5)],
  [L.l4.t1 + 2.5, v(-4.0, 3.3, 13.0), v(-7.2, .3, 8.6)],
  [E.trail[1], v(-.8, 3.6, 15.5), v(-1.6, 1.0, 8.0)],            // ...to the door of the house
  [E.houseOpen1[0] + .3, v(-3, 7.5, 20), v(-.5, 2.4, 5)],   // the whole house: its front folds down
  [E.houseOpen1[1] - .1, v(-2, 5.6, 16.5), v(-1, 2, 5)],
  [L.l5.t0 + .3, v(.4, 2.1, 9.6), v(-1.4, 1.35, 6.1)],  // in the hall: the key board, one hook bare
  [L.l5.t1 + .3, v(.2, 2.0, 9.2), v(-1.45, 1.35, 6.1)],
  [E.keySearch[1] - .6, v(-1.6, 2.4, 11.0), v(-2.2, 1.2, 5.6)],  // they search for them
  [L.l6.t0 + .2, v(-3.0, 3.6, 13.2), v(-2.0, 2.6, 4.6)],  // they look up: footsteps overhead
  [E.atticSteps[0] - .2, v(-10.5, 6.4, 12.4), v(-5, 6.4, 4.2)],   // round the gable to the attic window: we wait there
  [E.atticSteps[0] + 2.2, v(-11.4, 6.8, 10.0), v(-5, 6.6, 4.1)],
  [E.atticSteps[1], v(-12.0, 7.0, 8.6), v(-5, 6.8, 4)],
  [E.atticSteps[1] + .9, v(-6, 5.0, 19.5), v(-3.2, 1.2, 13.5)],   // then down to the gate
  [L.l7.t0 + 1.1, v(4.6, 3.5, 17.6), v(-2.4, 1.1, 12.4)],   // the new maid comes through the gate
  [L.l7.t1, v(3.6, 3.3, 15.6), v(-2.2, 1.1, 10.4)],
  [E.maidDoor[1] - .6, v(2.4, 3.6, 16.2), v(-.8, 1.3, 8.0)],   // in she goes; the door shuts
  [E.nightOpen[1] + .2, v(2.5, 6.2, 24), v(3, 2.8, 4)],      // that night: the house and the barn open
  [L.l8.t0 + .8, v(2.6, 3.8, 15.5), v(2.6, 1.7, 4.4)],      // the family in the living room
  [WALK.andreas_barn.t1 - 1.5, v(7.6, 3.0, 13.6), v(8.4, 1.3, 4.4)],      // Andreas goes through to the barn, lantern up
  [WALK.andreas_barn.t1 + .5, v(10.0, 2.4, 11.0), v(11.0, 1.15, 4.0)],    // he looks round; something moves in the dark behind him
  [E.hits[0] - .4, v(10.3, 2.2, 10.0), v(10.7, 1.2, 4.2)],
  [E.hits[1] + .25, v(10.0, 3.3, 9.8), v(10.1, .45, 4.2)],               // on the floor, the second blow
  [(E.drags[0][0] + E.drags[0][1]) / 2, v(11.2, 3.2, 10.6), v(11.6, .5, 3.6)],   // dragged to the hay
  [WALK.cazilia_barn.t1 - .3, v(9.6, 2.5, 11.0), v(9.5, 1.05, 4.4)],      // his wife comes looking: the lantern on the floor, the blood
  [E.hits[2] - .3, v(9.8, 2.4, 10.2), v(9.7, 1.1, 4.4)],
  [WALK.viktoria_barn.t1, v(7.2, 2.5, 10.8), v(7.0, 1.0, 4.5)],          // her daughter, at the door, sees her mother
  [E.hits[3] - .1, v(5.8, 2.5, 10.6), v(5.3, .9, 4.6)],                 // runs; is caught
  [(E.drags[1][0] + E.drags[1][1]) / 2, v(8.4, 3.4, 11.4), v(8.6, .6, 4.0)],
  [E.hayCover[1], v(11.4, 4.0, 10.6), v(11.6, .4, 3.4)],                  // and hay over them
  [L.k4.t0 + 1.2, v(8.8, 2.6, 12.0), v(6.0, 1.0, 4.6)],                 // a small shadow in the doorway from the house; he turns to it
  [E.barnDark - .2, v(7.4, 2.4, 11.2), v(5.0, 1.0, 4.6)],
  [L.l9.t1 + .3, v(9.0, 3.6, 12.6), v(9.5, .6, 3.8)],                   // the barn in the dark
  [L.m1.t0 + .4, v(2.6, 4.5, 10.6), v(2.4, 3.7, 3.6)],                  // up to the maid's room, her candle
  [E.maidKilled - .7, v(2.0, 4.4, 10.2), v(1.7, 3.6, 3.0)],             // he comes up the stairs behind her
  [E.maidKilled + .9, v(2.2, 4.6, 10.0), v(2.4, 3.3, 3.4)],
  [L.c1.t0 + .9, v(.5, 4.5, 15.5), v(.1, 3.4, 3.2)],                    // back out of the open front, past the partition
  [L.c1.t0 + 2.3, v(-2.0, 4.3, 9.0), v(-2.1, 3.3, 2.6)],               // the next room: the cot
  [WALK.killer_cot.t1 + .4, v(-2.1, 4.2, 8.8), v(-1.8, 3.4, 2.5)],     // he stands there, by it
  [L.c2.t1 + .6, v(-1.5, 4.2, 9.0), v(-2.0, 3.35, 2.8)],
  [L.l11.t0 + .4, v(-3.4, 2.4, 9.0), v(-3.9, .9, 2.6)],     // the days after: the stove kept burning
  [Wd('l11', 'ate') - .1, v(-2.8, 2.3, 8.8), v(-3.25, .95, 4.2)],  // bread eaten from
  [Wd('l11', 'kitchen') + .2, v(-2.6, 2.6, 10.6), v(-3.2, 1.0, 4.2)],
  [Wd('l11', 'fed') - .05, v(1.6, 3.4, 16.0), v(2.2, 1.3, 4.0)],      // out of the kitchen, along the open front
  [Wd('l11', 'animals') + .5, v(6.4, 3.0, 12.6), v(6.8, .9, 3.6)],      // the cows fed
  [L.l12.t0 + .4, v(7.6, 2.7, 10.6), v(7.8, 1.4, 4.2)],     // he was still there
  [L.l12.t1 + .2, v(7.7, 2.5, 9.6), v(7.85, 1.5, 4.25)],
  [E.allClose[0] - .1, v(7.5, 5, 16.5), v(7, 2, 4)],
  [E.allClose[1] + .2, v(8, 6.4, 25), v(6, 2.4, 4)],                 // morning: it is all shut again
  [E.barnDoor - .6, v(10.0, 3.0, 18.4), v(10.1, 2, 7)],   // the neighbours break in
  [L.l13.t1 + .2, v(10.4, 2.4, 12.6), v(10.2, .4, 4.3)],    // and find them
  [E.houseOpen2[1] - .4, v(4.4, 3.4, 13.4), v(2.6, 1.4, 5.2)],
  [L.l14.t1 + .4, v(3.3, 1.5, 8.4), v(2.9, .6, 6.1)],       // the money, still there
  [L.l15.t0 - .6, v(1.8, 3.0, 20.4), v(1.2, 1.6, 8)],       // the inspector looks at it all
  [L.l15.t1, v(2.2, 3.6, 22.4), v(1, 1.8, 8)],
  [DUR, v(-50, 40, 62), v(0, 0, 4)],                    // pull away into the dark
];
K.forEach((k, i) => { if (i && k[0] <= K[i - 1][0]) console.warn('camera keys out of order at', i, k[0]); });
const camC = new THREE.CatmullRomCurve3(K.map(k => k[1]), false, 'centripetal'), lookC = new THREE.CatmullRomCurve3(K.map(k => k[2]), false, 'centripetal');
const idxAt = t => { if (t <= K[0][0]) return 0; for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) return i + (t - K[i][0]) / (K[i + 1][0] - K[i][0]); return K.length - 1; };
const uAt = t => { let s = 0, n = 0; for (let k = -8; k <= 8; k++) { s += idxAt(clamp(t + k * .09, 0, DUR)); n++; } return s / n / (K.length - 1); };   // smoothed: no jolts between keys

// ---------- captions ----------
const out = document.createElement('canvas'); out.width = W; out.height = H; const ox = out.getContext('2d');
const FS = Math.round(W * .084), CFONT = fs => `700 ${fs}px Georgia, "DejaVu Serif", serif`;
// short chunks, as in Paper Mysteries: one line of two or three words, broken at punctuation first; each word pops in as it is said
function chunkLine(words, fits) {     // phrases end at punctuation; each phrase is cut into the cheapest run of 2-3 word pieces
  const phrases = []; let cur = []; words.forEach(w => { cur.push(w); if (/[,.;:!?…]$/.test(w.w)) { phrases.push(cur); cur = []; } }); if (cur.length) phrases.push(cur);
  const cost = c => (c.length === 1 ? 4 : c.length === 2 ? .4 : c.length === 3 ? 0 : 20) + (fits(c) ? 0 : 30);
  return phrases.flatMap(p => { const best = [[0, []]];
    for (let i = 1; i <= p.length; i++) { best[i] = [1e9, []];
      for (let k = 1; k <= Math.min(4, i); k++) { const c = p.slice(i - k, i), v = best[i - k][0] + cost(c) + (p.length === 1 ? -4 : 0);
        if (v < best[i][0]) best[i] = [v, [...best[i - k][1], c]]; } }
    return best[p.length][1]; }); }
ox.font = CFONT(FS);
const CHUNKS = TL.lines.flatMap(l => { const out = chunkLine(l.words, c => ox.measureText(c.map(x => x.w).join(' ')).width <= W * .84);
  return out.map((ws, k) => ({ ws, t0: ws[0].t0 - .04, t1: k + 1 < out.length ? out[k + 1][0].t0 - .04 : ws[ws.length - 1].t1 + .45 })); });
function captions(t) {
  const c = CHUNKS.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  let fs = FS; ox.font = CFONT(fs); const full = c.ws.map(w => w.w).join(' ');
  if (ox.measureText(full).width > W * .86) { fs = Math.floor(fs * W * .86 / ox.measureText(full).width); ox.font = CFONT(fs); }
  const sp = ox.measureText(' ').width, ws = c.ws.map(w => ox.measureText(w.w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  const y = H * .76, fade = 1 - ss(c.t1 - .12, c.t1, t); let x = (W - tot) / 2;
  ox.textBaseline = 'middle'; ox.lineJoin = 'round';
  c.ws.forEach((w, i) => { const age = t - w.t0 + .04;
    if (age >= 0) { const k = age < .07 ? .6 + age / .07 * .5 : 1 + .1 * Math.exp(-(age - .07) * 16) * Math.cos((age - .07) * 28);
      const now = t < w.t1 + .05;
      ox.save(); ox.globalAlpha = fade * Math.min(1, age / .05 + .3); ox.translate(x + ws[i] / 2, y); ox.scale(k, k);
      ox.lineWidth = fs * .2; ox.strokeStyle = 'rgba(10,7,5,.92)'; ox.strokeText(w.w, -ws[i] / 2, fs * .05);
      ox.lineWidth = fs * .14; ox.strokeText(w.w, -ws[i] / 2, 0);
      ox.fillStyle = now ? '#ffcf5a' : '#fbf5ea'; ox.fillText(w.w, -ws[i] / 2, 0); ox.restore(); }
    x += ws[i] + sp; });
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

// ---------- one frame: staging (camera, model, people, lights) then drawing ----------
const SR = (r, t) => ss(r[0], r[1], t);
const housePanel = t => SR(E.houseOpen1, t) * (1 - SR(E.houseClose1, t)) + SR(E.nightOpen, t) * (1 - SR(E.allClose, t)) + SR(E.houseOpen2, t) * (1 - SR(E.houseClose2, t));
const barnPanel = t => SR(E.nightOpen, t) * (1 - SR(E.allClose, t));
const outBack = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
const fallAt = (t, t0) => clamp((t - t0) / .32);
const sideOf = (w, side0) => tt => tt < w.t0 - .15 ? side0 : (p => screenSide(tt, p.dx, p.dz))(walkAt(w, Math.min(tt, w.t1 - .01)));
const EVE = [L.l4.t0, E.nightOpen[0] - 6];
const VIC = E.victims, KW = TL.walks.filter(w => w.who.startsWith('killer'));
const girl = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff';
  g.beginPath(); g.arc(64, 46, 25, 0, Math.PI * 2); g.fill();                                    // head, two plaits
  g.fillRect(36, 40, 8, 40); g.fillRect(84, 40, 8, 40);
  g.beginPath(); g.moveTo(50, 72); g.lineTo(78, 72); g.lineTo(100, 196); g.lineTo(28, 196); g.closePath(); g.fill();   // a little dress
  g.fillRect(48, 190, 11, 60); g.fillRect(70, 190, 11, 60);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, 1.0), new THREE.MeshBasicMaterial({ color: '#070504', alphaMap: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.position.set(4.12, .5, 4.6); scene.add(m); m.visible = false; return m; })();
function killerAt(t) { let w = KW[0]; for (const k of KW) if (t >= k.t0) w = k; return { ...walkAt(w, t), moving: t >= w.t0 && t <= w.t1 }; }
function dragDir(t) { const k = killerAt(t), d = Math.hypot(k.dx, k.dz) || 1; return [k.dx / d, k.dz / d]; }
// the killer's arm: the mattock lifted high behind the head, brought down on each blow (the second time onto the floor)
function swingAt(t) { let a = .14;
  E.hits.forEach((h, i) => { if (t < h - .65 || t > h + 1) return; const lo = i === 1 ? .75 : 1.65;
    a = lerp(lerp(.14, 3.05, ss(h - .65, h - .2, t)), lo, ss(h - .2, h, t)); a = lerp(a, lo - .4, ss(h, h + .15, t)); a = lerp(a, .14, ss(h + .3, h + 1, t)); });
  return a; }     // the evening scenes inside (keys, footsteps): from when we leave the door till before the maid

// where they fell: pools by their heads; smears along the floor where they were dragged, laid as the body passes
const POOLS = [[1.5, .95, 8.9, .052, 4.35, .3, VIC.andreas + .4, 3], [.8, .5, 9.5, .054, 4.25, 1.2, E.hits[1] + .2, 1.6],
  [1.4, .9, 7.9, .052, 4.55, -.2, VIC.cazilia + .5, 3.5], [1.2, .8, 4.7, .052, 4.6, .5, VIC.viktoria + .4, 2.4]].map(([w, d, x, y, z, ry, t0, du]) => ({ p: IN.stain(w, d, x, y, z, ry), t0, du }));
const SMEARS = E.drags.flatMap(d => Array.from({ length: 9 }, (_, j) => { const tj = d[0] + .25 + (j + .5) / 9 * (d[1] - d[0] - .25), k = killerAt(tj), u = dragDir(tj);
  const w = .35 + .4 * ((j * 7) % 5) / 4, sd = .12 * Math.sin(j * 2.3);
  return { p: IN.stain(w, .18 + .14 * ((j * 3) % 4) / 3, k.x - u[0] * 1.55 - u[1] * sd, .056 + j * .0005, k.z - u[1] * 1.55 + u[0] * sd, -Math.atan2(u[1], u[0]) + .25 * Math.sin(j * 1.7)), t0: tj, du: .5 }; }));
function stage(t) {
  const u = uAt(t), look = lookC.getPoint(u);
  camera.position.copy(camC.getPoint(u)); if (CAM) { camera.position.set(CAM[0], CAM[1], CAM[2]); look.set(CAM[3], CAM[4], CAM[5]); }
  camera.lookAt(look); camera.updateMatrixWorld();
  const fd = camera.position.distanceTo(look); for (const p of [dofH, dofV]) { p.uniforms.focus.value = fd; p.uniforms.maxR.value = 4 + 4 * ss(4, 9, t); }
  // the model: its fronts fold down onto the snow and back; doors
  const hp = housePanel(t), bp = barnPanel(t), shutH = hp < .03;
  HP.rotation.x = hp * Math.PI / 2; BP.rotation.x = bp * Math.PI / 2;
  doorHinge.rotation.y = 1.35 * ss(E.maidDoor[0], E.maidDoor[0] + .7, t) * (1 - ss(E.maidDoor[1] - .7, E.maidDoor[1], t));   // inward
  barnDoor.rotation.y = -1.5 * outBack(clamp((t - E.barnDoor) / .45));

  // Andreas: at the door; out along the trail with his lantern; he stops and lifts it to the forest.
  // That night: in the living room, then the first to go through to the barn, lantern in hand.
  const wa = WALK.andreas, A = walkAt(wa, t), ab = WALK.andreas_barn;
  if (t < L.l5.t0 + 1.2) {
    const stop = ss(wa.t1, wa.t1 + .9, t), forestYaw = yawTo(A.x, A.z, -16, -8), camYaw = yawTo(A.x, A.z, camera.position.x, camera.position.z);
    place('andreas', true, A.x, A.z, sideOf(wa, 1), {
      walk: A.walk, raise: t < wa.t0 ? .18 * ss(L.l2.t0, L.l2.t0 + .6, t) : .26 + .42 * stop, lean: -.07 * stop,
      headTurn: t < wa.t0 ? .35 * ss(L.l2.t0 + 1, L.l2.t0 + 1.6, t) * (1 - ss(L.l2.t1 - 1, L.l2.t1, t)) : stop * .3 * Math.sin((t - wa.t1) * 1.1),
      headTilt: -.06 * stop }, t, { turn: clamp(wrapA(forestYaw - camYaw), -.6, .6) * stop });
  } else { const lookC = ss(ab.t1 + .15, ab.t1 + .7, t);
    victim('andreas', ab, VIC.andreas, tt => tt < ab.t1 + .3 ? sideOf(ab, -1)(tt) : screenSide(tt, -1, 0),
      { raise: .3 + .45 * lookC, headTurn: .3 * lookC * Math.sin((t - ab.t1) * 1.4), lean: -.05 * lookC }, t, E.drags[0]); }
  P.andreas.parts.frontArm.cards[1].g.visible = t < VIC.andreas;            // the lantern drops from his hand
  floorLantern.visible = t >= VIC.andreas && t < E.allClose[1];
  { const k = ss(VIC.andreas, VIC.andreas + .3, t); floorLantern.position.set(9.55 + .05 * (1 - k), lerp(.95, .1, k * k), 4.75); floorLantern.rotation.set(0, .4, 1.45 * k); }   // dropped
  for (const op of ownPrints) op.inst.count = op.at.filter(x => x <= t).length;
  P.andreas.lantern.getWorldPosition(lanternLight.position);
  lanternLight.intensity = P.andreas.root.visible && P.andreas.root.position.y > -.3 ? (t < wa.t0 ? 3 : 7) * (.85 + .1 * Math.sin(t * 11) + .05 * Math.sin(t * 23.7)) : 0;
  if (t >= VIC.andreas) { lanternLight.position.copy(floorLantern.position); lanternLight.position.y += .25;      // on the floor now: it gutters, and slowly dies down
    lanternLight.intensity = floorLantern.visible ? (1 - ss(E.barnDark, E.barnDark + .7, t)) * (5.5 - 3 * ss(VIC.andreas, VIC.andreas + 14, t)) * (.7 + .18 * Math.sin(t * 17) + .12 * Math.sin(t * 31.3)) : 0; }

  // his wife and daughter: at the door; inside that evening (keys, footsteps overhead); in the living room that night, then the barn
  const look5 = ss(L.l5.t0 - .3, L.l5.t0 + .4, t) * (1 - ss(L.l5.t1 + .4, L.l5.t1 + 1, t)), up6 = ss(L.l6.t0 + .3, L.l6.t0 + 1, t) * (1 - ss(L.l6.t1 + 1, L.l6.t1 + 1.8, t));
  const talk = ss(L.l2.t0 + 2, L.l2.t0 + 2.6, t) * (1 - ss(L.l2.t1, L.l2.t1 + .6, t));
  if (t < EVE[0]) {
    place('cazilia', true, -.2, 9.3, () => 1, { headTurn: .5 * talk, armF: .04 }, t);
    place('viktoria', true, 1.0, 8.6, () => -1, { headTurn: -.45 * talk, armF: .16 * talk * (.6 + .4 * Math.sin(t * 2.6)) }, t);
  } else if (t < EVE[1]) {
    const KS = E.keySearch, reach = ss(KS[0], KS[0] + .5, t) * (1 - ss(L.l5.t0 + 1.0, L.l5.t0 + 1.5, t));     // up to the hook: nothing there
    const hunt = ss(L.l5.t0 + 1.0, L.l5.t0 + 1.6, t) * (1 - ss(KS[1] - .4, KS[1] + .2, t));                // then looking everywhere
    place('cazilia', true, -.75, 6.3, tt => tt > L.l5.t0 + 1.2 && tt < KS[1] && Math.sin((tt - L.l5.t0) * 2.1) > 0 ? 1 : -1,
      { headTurn: .35 * look5 * (1 - hunt) + .55 * hunt * Math.sin((t - L.l5.t0) * 3.1), armF: 1.75 * reach + .32 * look5 * (1 - reach) + .5 * hunt,
        armB: .35 * hunt, lean: -.04 * look5 + .1 * hunt * (.5 + .5 * Math.sin((t - L.l5.t0) * 2.3)), headTilt: .14 * up6 + .18 * hunt }, t, { inside: shutH });
    const vs = WALK.viktoria_search, VS = walkAt(vs, t), bend = ss(vs.t1, vs.t1 + .4, t) * (1 - ss(KS[1] - .3, KS[1] + .3, t));   // her daughter: at the table, moving things
    place('viktoria', true, VS.x, VS.z, tt => tt < vs.t0 - .1 ? 1 : tt < vs.t1 ? sideOf(vs, 1)(tt) : 1,
      { walk: VS.walk, headTurn: -.3 * look5 * Math.sin((t - L.l5.t0) * 1.3) * (1 - bend) + .4 * bend * Math.sin(t * 2.6), headTilt: .16 * up6 + .25 * bend,
        lean: .03 * up6 + .2 * bend, armF: (1.1 + .25 * Math.sin(t * 5.3)) * bend, armB: .3 * bend }, t, { inside: shutH });
  } else {
    const wc = WALK.cazilia_barn, k4 = WALK.killer_4, sees = ss(k4.t0 + .2, k4.t0 + .8, t);          // she sees him coming: an arm up
    victim('cazilia', wc, VIC.cazilia, tt => tt < wc.t1 + .2 ? sideOf(wc, 1)(tt) : screenSide(tt, 1, 0),
      { armF: 2.1 * sees, armB: .5 * sees, lean: -.1 * sees, headTilt: .1 * sees }, t);
    const wv = WALK.viktoria_barn, wf = WALK.viktoria_flee, sv = ss(wv.t1 - .1, wv.t1 + .35, t) * (1 - ss(wf.t0 - .1, wf.t0 + .25, t));   // hands to her face
    victim('viktoria', t < wf.t0 ? wv : wf, VIC.viktoria, tt => tt < wf.t0 - .15 ? sideOf(wv, -1)(tt) : sideOf(wf, 1)(tt),
      { armF: 2.5 * sv + .5 * ss(wf.t0, wf.t0 + .2, t), armB: -.4 * sv, lean: -.12 * sv, headTilt: .12 * sv }, t, E.drags[1]);
    P.viktoria.parts.frontArm.cards[1].g.visible = false; P.cazilia.parts.frontArm.cards[1].g.visible = t < VIC.cazilia;
  }
  // in the living room, then through to the barn; struck down, falls to the floor; dragged by the feet to the hay and covered
  function victim(name, w, hit, side, pose, t, drag) {
    const p = walkAt(w, t), lie = clamp((t - hit) / .45), chat = name === 'andreas' ? .25 * Math.sin(t * .9) : name === 'cazilia' ? -.2 * Math.sin(t * .7 + 1) : .3 * Math.sin(t * .8 + 2);
    let x = p.x, z = p.z;
    if (drag && t > drag[0]) { const td = Math.min(t, drag[1] - .01), k = killerAt(td), u = dragDir(td), g = ss(drag[0], drag[0] + .3, t); x = lerp(x, k.x - u[0] * .35, g); z = lerp(z, k.z - u[1] * .35, g); }
    const under = drag ? t > E.hayCover[0] + .5 : t > L.l10.t0 + 1.2;      // under the hay; or out of sight once we are upstairs
    place(name, t >= E.maidDoor[0] && !under, x, z, side, { ...pose, walk: t < hit ? p.walk : { amp: 0, ph: 0 }, headTurn: (pose.headTurn || 0) + (t < WALK.andreas_barn.t0 ? chat * ss(E.nightOpen[0], E.nightOpen[1], t) : 0) }, t,
      { lie, lieDir: 1, inside: shutH || (drag ? t > E.hayCover[0] : false) }); }

  // the maid: through the gate, to the door, in; that night in her room upstairs by her candle, until the candle goes out
  const wm = WALK.maria, M = walkAt(wm, t), mi = WALK.maria_in, G = walkAt(mi, t), r = P.maria;
  const kIn = clamp((t - mi.t0) / (mi.t1 - mi.t0)), indoors = t >= E.maidDoor[1];
  if (t < mi.t0) place('maria', t > L.l6.t1 + .5, M.x, M.z, sideOf(wm, 1),
    { walk: M.walk, armF: -.04, headTurn: -.3 * ss(wm.t1 + .2, wm.t1 + 1, t), headTilt: .05 * ss(wm.t1 + .2, wm.t1 + 1, t) }, t);
  else if (!indoors) place('maria', true, G.x, G.z, sideOf(mi, 1), { walk: G.walk, armF: -.04 }, t);
  else { const ku = WALK.killer_up, turnTo = ss(ku.t1 - .6, ku.t1, t), lie = clamp((t - E.maidKilled) / .45);
    place('maria', t < L.l11.t0, 2.3, 3.25, tt => tt < ku.t1 - .4 ? 1 : screenSide(tt, -1, 0),
      { armF: .05 + 2.0 * turnTo * (1 - ss(E.maidKilled, E.maidKilled + .2, t)), armB: .4 * turnTo, lean: -.1 * turnTo,
        headTurn: .25 * Math.sin(t * .6) * (1 - turnTo), headTilt: .05 }, t, { y: FLOOR2, lie, lieDir: -1, inside: shutH }); }
  r.root.scale.z = FS_ * (indoors ? 1 : 1 - .85 * ss(.75, 1, kIn));
  const dark = indoors ? 0 : ss(.6, 1, kIn);
  for (const m of r.root.userData.mats) { m.userData.base ??= m.color.clone(); m.color.copy(m.userData.base).multiplyScalar(1 - .9 * dark); }
  if (t >= mi.t0 && !indoors) r.root.userData.inside = t > E.maidDoor[1] - .3;

  // the killer that night: waiting in the dark corner of the barn; then the mattock, three times; dragging; back into the dark
  mattock.visible = t < E.strangerIn; bladeBlood.visible = t > E.hits[0];
  if (t >= E.nightOpen[0] && t < E.strangerIn) { const k = killerAt(t), dragging = E.drags.some(d => t >= d[0] && d[1] >= t);
    const ku = WALK.killer_up, kl = WALK.killer_leave, house = t >= ku.t0, gone = (t > E.barnDark + .2 && t < ku.t0) || t > kl.t1;
    const holdDir = tt => tt > ku.t0 && tt < WALK.killer_cot.t0 ? 1 : -1;
    const side = tt => { const q = killerAt(tt), dr = E.drags.some(d => tt >= d[0] && tt <= d[1]); return q.moving && !dr ? screenSide(tt, q.dx, q.dz) : screenSide(tt, holdDir(tt), 0); };
    const y = house ? FLOOR2 - 2.4 * (1 - ss(ku.t0, ku.t0 + 1.3, t)) : 0, still = ss(WALK.killer_cot.t1, WALK.killer_cot.t1 + .5, t) * (1 - ss(kl.t0 - .2, kl.t0, t));
    place('stranger', !gone, k.x, k.z, side, { walk: k.walk, armF: dragging ? .7 : swingAt(t), lean: dragging ? -.16 : .06 * ss(E.hits[0] - .6, E.hits[0] - .2, t), headTilt: .1 + .22 * still }, t,
      { y, inside: barnPanel(t) < .03 || t > E.barnDark - .1 && t < ku.t0 || (house && (y < FLOOR2 - .7 || t > kl.t1 - .3)) }); }
  girl.visible = t > E.girl[0] && t < E.girl[1] + .3; girl.material.opacity = ss(E.girl[0], E.girl[0] + .6, t) * (1 - ss(E.girl[1], E.girl[1] + .3, t));
  girl.rotation.y = yawTo(girl.position.x, girl.position.z, camera.position.x, camera.position.z);
  // the stranger: in the barn by the cows, while someone was living there; shut away with the model in the morning
  const stOn = t > E.strangerIn && t < E.allClose[1];
  if (t >= E.strangerIn || t < E.nightOpen[0]) place('stranger', stOn, 7.9, 4.25, () => -1, { headTilt: .08 * ss(L.l12.t0, L.l12.t1 + 1, t), armF: .03 }, t, { inside: barnPanel(t) < .03 });
  strangerRim.intensity = stOn ? 26 : 0; strangerRim.position.set(10.5, 4.6, 9.5); strangerRim.target.position.set(7.9, 1, 4.25);
  // the inspector, at the end, looking at the open house
  place('georg', t > L.l14.t0, 1.4, 14.0, () => 1,
    { armF: .05 * Math.sin(t * 9) * (1 - ss(L.l15.t0 + 1, L.l15.t0 + 1.4, t)), headTilt: -.07 * (1 - ss(L.l15.t0 + 1, L.l15.t0 + 1.6, t)) }, t, { back: true });
  return look; }

const moonIn = new THREE.PointLight('#9fb4e8', 0, 10, 1.2); moonIn.position.set(.4, FLOOR2 + 2.2, 6.4); scene.add(moonIn);
// moonlight through the west window of the upstairs bedroom (the boy's cot), casting the killer's shadow on the wall
const moonW = new THREE.SpotLight('#a9bfef', 0, 9, .62, .7, 1.4); moonW.position.set(-4.7, FLOOR2 + 2.5, 2.0); moonW.target.position.set(-1.4, FLOOR2 + .2, 2.7);
moonW.castShadow = true; moonW.shadow.mapSize.set(1024, 1024); moonW.shadow.bias = -.0006; scene.add(moonW, moonW.target);
// dust hanging in the light: round the barn lantern, and in the moonbeam upstairs
function motes(n, box, color, size) { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), ph = [];
  for (let i = 0; i < n; i++) { p.set([box[0] + rnd() * (box[3] - box[0]), box[1] + rnd() * (box[4] - box[1]), box[2] + rnd() * (box[5] - box[2])], i * 3); ph.push(rnd() * 6.28); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color, size, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.userData = { p0: p.slice(), ph, box }; scene.add(m); return m; }
const barnDust = motes(260, [7.6, .2, 3.2, 12.4, 3.4, 6.2], '#ffcf8a', .035), moonDust = motes(90, [-3.4, FLOOR2 + .3, 1.8, -.6, FLOOR2 + 2.6, 4.2], '#c9d8ff', .018);
function drift(m, t, a) { m.material.opacity = a; m.visible = a > .01; if (!m.visible) return; const P = m.geometry.attributes.position, { p0, ph, box } = m.userData;
  for (let i = 0; i < ph.length; i++) { const k = ph[i]; P.array[i * 3] = p0[i * 3] + .18 * Math.sin(t * .23 + k);
    P.array[i * 3 + 1] = box[1] + ((p0[i * 3 + 1] - box[1] - t * .03 * (1 + (k % 1))) % (box[4] - box[1]) + (box[4] - box[1])) % (box[4] - box[1]);
    P.array[i * 3 + 2] = p0[i * 3 + 2] + .14 * Math.cos(t * .19 + k * 1.7); } P.needsUpdate = true; }
const flick = (t, k = 1) => .86 + .08 * Math.sin(t * 11 * k) + .06 * Math.sin(t * 23.7 * k + 1);
const BG = [new THREE.Color('#141a24'), new THREE.Color('#7d8896')], hemi = scene.children.find(o => o.isHemisphereLight);
function scenery(t) {
  const night = ss(E.nightOpen[0], E.nightOpen[1], t) * (1 - SR(E.dawn, t)), day = SR(E.dawn, t);
  // night deepens once the model opens, so the rooms are lit by their own lamps; then a grey April morning
  hemi.intensity = .75 - .35 * night + .55 * day; moon.intensity = 1.5 - .5 * night + .2 * day; moon.color.set('#b9c9f2').lerp(new THREE.Color('#e6ebf2'), day);
  scene.background.copy(BG[0]).lerp(BG[1], day); scene.fog.color.copy(scene.background);
  // rooms: lamps in the evening; the living room and the maid's candle that night; the stove kept burning afterwards
  const eve = ss(EVE[0], EVE[0] + .5, t) * (1 - ss(E.nightOpen[0] - .5, E.nightOpen[0], t));
  const nightLamp = ss(E.maidDoor[0], E.nightOpen[0], t) * (1 - ss(E.lightsOut, E.lightsOut + .3, t));
  const burning = ss(L.l11.t0 - 1.5, L.l11.t0, t) * (1 - SR(E.dawn, t));
  IN.kitchenL.intensity = 2.6 * eve * flick(t, .3) + .9 * burning; IN.hallL.intensity = 1.6 * eve;
  const after = ss(E.lightsOut, E.lightsOut + .6, t) * (1 - ss(E.allClose[0], E.allClose[1], t)), dayIn = ss(E.houseOpen2[0], E.houseOpen2[1], t);
  IN.stubeL.intensity = 3.2 * nightLamp * flick(t, .4) + 1.6 * dayIn; IN.upWL.intensity = 1.2 * nightLamp; moonIn.intensity = 4 * after;
  const candle = ss(E.maidDoor[1], E.maidDoor[1] + .4, t) * (1 - ss(E.maidKilled, E.maidKilled + .12, t));
  IN.candleL.intensity = 2.4 * candle * flick(t, 1.6); IN.flameM.emissiveIntensity = 3 * candle; IN.flame.visible = candle > .02;
  const fire = (.45 * (eve + night * (1 - burning)) + 2.6 * burning) * (1 - day) * flick(t, 2);
  IN.fireL.intensity = 2.2 * fire; IN.fireM.emissiveIntensity = .3 + 1.6 * fire;
  const dark = 1 - ss(E.barnDark, E.barnDark + .7, t) + ss(E.strangerIn - .6, E.strangerIn, t);   // the lantern goes out after the girl
  const barn = dark * night * flick(t, 1.3) * (1 - .6 * E.blows.reduce((a, b) => a + Math.exp(-((t - b[0]) ** 2) / .02), 0));   // it shudders at each blow
  IN.barnL.intensity = 5.5 * barn + 3.5 * ss(E.barnDoor, E.barnDoor + .8, t); IN.lanternGlass.emissiveIntensity = 2.2 * barn;
  drift(barnDust, t, .55 * Math.min(1, barn) + .3 * ss(E.barnDoor, E.barnDoor + .8, t) * (1 - day * .5));
  moonW.intensity = 26 * after; drift(moonDust, t, .22 * after);
  // windows: lit while the family is up; dark after; only the kitchen glows in the days the stove is kept burning
  const lit = 1 - ss(E.lightsOut, E.lightsOut + .3, t);
  W1.forEach((m, i) => { m.emissiveIntensity = (1.6 * lit + (i === 0 ? .9 * burning : 0)) * (1 - day) * (.93 + .07 * Math.sin(t * 9 + i * 2)); });
  glowA.intensity = 30 * lit * (1 - day) * (1 - housePanel(t));
  // what the night left: blood from under the hay, one stain after each blow; in the maid's room; the eaten bread; hay in the trough
  IN.blood.barn.forEach((p, i) => { const k = ss(E.hayCover[1] + i * .5, E.hayCover[1] + 2.5 + i * .5, t); p.visible = k > 0; p.scale.setScalar(Math.max(.001, k)); });
  for (const b of POOLS.concat(SMEARS)) { const k = ss(b.t0, b.t0 + b.du, t); b.p.visible = k > 0; b.p.scale.setScalar(Math.max(.001, k)); }
  blood(t);
  const hc = SR(E.hayCover, t); IN.hay.scale.setScalar(.82 + .3 * hc); IN.hay.position.z = 1.8 + .55 * hc;   // hay heaped over them
  IN.blood.maid.forEach((p, i) => { const k = ss(E.maidKilled + .3 + i * .3, E.maidKilled + 1.8 + i * .3, t); p.visible = k > 0; p.scale.setScalar(Math.max(.001, k)); });
  IN.loafWhole.visible = t < E.maidKilled + 2; IN.loafCut.visible = !IN.loafWhole.visible;
  IN.troughHay.visible = t > E.strangerIn;
  IN.cows.forEach((c, i) => { const eat = ss(L.l11.t0, L.l11.t0 + 1, t); c.rotation.z = eat * .03 * Math.sin(t * 2.2 + i * 1.7); c.position.y = .5 - eat * .02 * (1 + Math.sin(t * 2.2 + i * 1.7)); });
  // the markers stand up one by one, with a little overshoot, like something set down by hand
  markers.forEach((m, i) => { const k = clamp((t - markerAt[i]) / .32); m.visible = k > 0;
    m.scale.set(1, k <= 0 ? .001 : k < 1 ? Math.sin(k * Math.PI * .5) * (1 + .25 * Math.sin(k * Math.PI)) : 1, 1); });
  // the night of the footsteps: a dim light behind the attic window, and a shadow crossing it in time with the thumps
  const a6 = ss(L.l6.t0 - .4, L.l6.t0 + .6, t) * (1 - ss(E.atticSteps[1] + .3, E.atticSteps[1] + 1.2, t)), walkS = SR([E.atticSteps[0], E.atticSteps[1]], t);
  atticM.emissiveIntensity = 1.3 * a6 * (.85 + .15 * Math.sin(t * 11)) + .8 * burning; glowB.intensity = 5 * a6 + 3 * burning;
  // a few steps, a stop, back the other way, a longer stop, then across: someone pacing, not passing
  const pace = walkS < .3 ? walkS / .3 * .55 : walkS < .42 ? .55 : walkS < .6 ? .55 - (walkS - .42) / .18 * .3 : walkS < .74 ? .25 : .25 + (walkS - .74) / .26 * .75;
  drawAttic(a6 > 0 && walkS > 0 && walkS < 1 ? -50 + pace * 240 : null);
  // smoke from the chimney while someone keeps the stove burning
  puffs.forEach((p, i) => { const age = ((t * .42 + i / puffs.length) % 1); p.position.set(1.5 + age * 2.6 + Math.sin(age * 6 + i) * .3, 9.7 + age * 7, 3.2 - age * 1.2);
    p.scale.setScalar(.6 + age * 2.2); p.material.opacity = burning * .55 * Math.sin(age * Math.PI); p.visible = burning > 0; });
  for (let i = 0; i < NS; i++) { const [x, y, z, ph] = snow0[i]; snowPos[i * 3] = x + Math.sin(t * .7 + ph) * .6; snowPos[i * 3 + 1] = ((y - t * 1.6) % 34 + 34) % 34; snowPos[i * 3 + 2] = z + Math.cos(t * .5 + ph) * .6;
    const sx = snowPos[i * 3], sy = snowPos[i * 3 + 1], sz = snowPos[i * 3 + 2];        // none indoors, and none right in front of the lens
    if ((sx > -5.6 && sx < 16.6 && sz > -.2 && sz < 7.6 && sy < 10) || (sx - camera.position.x) ** 2 + (sy - camera.position.y) ** 2 + (sz - camera.position.z) ** 2 < 6) snowPos[i * 3 + 1] = -60; }
  snowG.attributes.position.needsUpdate = true; }

// the lamps inside throw real shadows (a cube map each), worked out only on frames where the lamp is lit
const SHADOW_LAMPS = [IN.candleL, IN.barnL, IN.stubeL, IN.kitchenL, lanternLight];
for (const l of SHADOW_LAMPS) { l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.bias = -.003; l.shadow.camera.near = .05; l.shadow.autoUpdate = false; }
// cut-out cards cast the shadow of their painted shape, not of their rectangle, in every kind of light
scene.traverse(o => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || !(m.alphaTest > 0) || !m.map) return;
  o.customDistanceMaterial ||= new THREE.MeshDistanceMaterial({ map: m.map, alphaTest: m.alphaTest });
  o.customDepthMaterial ||= new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m.map, alphaTest: m.alphaTest }); });
window.DUR = DUR;
window.frame = t => {
  stage(t); scenery(t); for (const l of SHADOW_LAMPS) l.shadow.needsUpdate = l.intensity > .01;
  grade.uniforms.t.value = t; grade.uniforms.fade.value = CLEAN ? 1 : ss(0, .8, t) * (1 - .55 * ss(DUR - 2.8, DUR - .2, t));
  renderer.setRenderTarget(base); renderer.render(scene, camera); renderer.setRenderTarget(null); composer.render();
  ox.clearRect(0, 0, W, H); ox.drawImage(renderer.domElement, 0, 0); if (!CLEAN) { titles(t); captions(t); }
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
