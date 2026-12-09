// Style frame: paper cut-out characters in a lit 3D world (vertical 1080x1920).
// t in [0,1): day setup, wide.  [1,2): night, low angle, lantern.  [2,3): night close-up + caption.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { mulberry, TAU } from '/core/lib.js';
import * as P from './paper.js';

const W = innerWidth || 1080, H = innerHeight || 1920;
for (const id of ['stage', 'ov']) { const e = document.getElementById(id); e.style.width = W + 'px'; e.style.height = H + 'px'; }
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const ox = ov.getContext('2d');

// SS: supersampling. 2 = every frame drawn at 2160x3840 and scaled down (clean paper edges, fine lines hold). ?ss=1 for quick previews
const SS = +(new URLSearchParams(location.search).get('ss') || 2);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, .05, 400);
// no GTAO: it draws depth/normals with an override material that ignores alphaTest, so every paper card (and the mist
// planes) shows up as a full rectangle: faint boxes round the lantern and hands. Contact shade comes from the shadow maps.
const post = makePost(renderer, scene, camera, W, H, { ssaa: SS, ao: false });

const bumpOf = (t, k = 2.5) => ({ bumpMap: t, bumpScale: k });   // wood/thatch relief from the colour texture itself
const tex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };

// ---------- paper cards ----------
function cardMesh(c, info, ppm = P.PPM) {
  const t = tex(c), w = info.W / ppm, h = info.H / ppm;
  const g = new THREE.PlaneGeometry(w, h); g.translate(w / 2 - info.ax / ppm, h / 2 - (info.H - info.ay) / ppm, 0);
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, alphaToCoverage: true, roughness: .93, side: THREE.DoubleSide });   // alpha-to-coverage: the MSAA target smooths the scissor edges
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5 });
  mesh.customDistanceMaterial = new THREE.MeshDistanceMaterial({ map: t, alphaTest: .5 });
  return { mesh, t, c };
}
function makeSettler() {
  const root = new THREE.Group(), bodyG = new THREE.Group(); root.add(bodyG);
  const bc = P.cvHi(420, 720), body = cardMesh(bc, P.drawBody(bc.getContext('2d'), 3, false));
  const hc = P.cvHi(520, 440), headInfo = P.drawHead(hc.getContext('2d')), head = cardMesh(hc, headInfo);
  const tc = P.cvHi(600, 300), hat = cardMesh(tc, P.drawHat(tc.getContext('2d')));
  const a1 = P.cvHi(160, 440), armL = cardMesh(a1, P.drawArm(a1.getContext('2d'), 51, 1));
  const a2 = P.cvHi(160, 440), armR = cardMesh(a2, P.drawArm(a2.getContext('2d'), 57, -1));
  const l1 = P.cvHi(130, 180), legL = cardMesh(l1, P.drawLeg(l1.getContext('2d'), 0));
  const l2 = P.cvHi(130, 180), legR = cardMesh(l2, P.drawLeg(l2.getContext('2d'), 1));
  const lc = P.cvHi(200, 320), lant = cardMesh(lc, P.drawLantern(lc.getContext('2d')));
  // layers a few millimetres apart: real light throws shadows between them
  const hipY = .277;
  const hipL = new THREE.Group(); hipL.position.set(-.063, hipY, -.006); hipL.add(legL.mesh);
  const hipR = new THREE.Group(); hipR.position.set(.067, hipY, -.004); hipR.add(legR.mesh);
  const headG = new THREE.Group(); headG.position.set(0, 1.075, .018); headG.add(head.mesh);
  hat.mesh.position.set(0, .56, .012); headG.add(hat.mesh);
  const shL = new THREE.Group(); shL.position.set(-.2, 1.02, .03); shL.add(armL.mesh);
  const shR = new THREE.Group(); shR.position.set(.2, 1.02, .03); shR.add(armR.mesh);
  const hand = new THREE.Group(); hand.position.set(0, -.625, -.014); shR.add(hand);   // inside the fist, just behind the arm card: the fingers close over the ring
  // the lantern is the light source: its card shows its own colours (unlit), so the light inside never blows it out
  lant.mesh.material = new THREE.MeshBasicMaterial({ map: lant.t, alphaTest: .5, side: THREE.DoubleSide, color: '#d8cfc0' });
  const lantG = new THREE.Group(); lant.mesh.castShadow = false; lantG.add(lant.mesh); lant.mesh.scale.setScalar(.85);
  const lanternRoot = new THREE.Group(); lanternRoot.add(lantG);
  const light = new THREE.PointLight('#ffb35c', 0, 14, 2); light.position.set(0, -.24, .11); light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048); light.shadow.bias = -.006; light.shadow.normalBias = .04; light.shadow.radius = 4; lantG.add(light);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffbe6e', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.set(0, -.24, .07); glow.scale.setScalar(.2); lantG.add(glow);
  bodyG.add(body.mesh, headG, shL, shR, hipL, hipR);
  return {
    root, bodyG, headG, shL, shR, hipL, hipR, hand, lantG, lanternRoot, light, glow, head, hc, hipY, legLen: .287,
    held: true,
    face(o) { const kk = JSON.stringify(o); if (kk === this._f) return; this._f = kk; P.drawHead(hc.getContext('2d'), o); head.t.needsUpdate = true; },
    hat: hat.mesh,
    lantern(on) { lantG.visible = on; light.intensity = on ? 4.5 : 0; },
    // a held lantern follows the hand; a dropped one is placed by the shot
    sync() { if (!this.held) return; hand.getWorldPosition(lanternRoot.position); hand.getWorldQuaternion(lanternRoot.quaternion); lanternRoot.updateMatrixWorld(true); },
    rest() { for (const g of [hipL, hipR, shL, shR, headG, bodyG]) g.rotation.set(0, 0, 0); bodyG.position.set(0, 0, 0); bodyG.scale.set(1, 1, 1); headG.scale.setScalar(1); hat.mesh.position.y = .56; hat.mesh.rotation.z = 0; lantG.rotation.set(0, 0, 0); this.held = true; },
  };
}
function glowTex() {
  const c = P.cv(256, 256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,240,210,1)'); g.addColorStop(.15, 'rgba(255,200,120,.55)'); g.addColorStop(.45, 'rgba(255,150,60,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
}

// ---------- procedural textures ----------
function noiseCanvas(n, seed, base, spots, a = .25, blobs = 900, rmax = 30) {
  const c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed);
  x.fillStyle = base; x.fillRect(0, 0, n, n);
  for (let i = 0; i < blobs; i++) {
    const px = R() * n, py = R() * n, r = 2 + R() * rmax, col = spots[Math.floor(R() * spots.length)];
    x.globalAlpha = a * R(); x.fillStyle = col;
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { x.beginPath(); x.arc(px + dx, py + dy, r, 0, TAU); x.fill(); }
  }
  x.globalAlpha = 1; return c;
}
function groundTex() {
  // 60 x 60 m around the village: grass, a worn dirt track, a trampled square
  const n = 2048, c = noiseCanvas(n, 5, '#4f6b34', ['#3d5627', '#66803f', '#5a5a32', '#748a48'], .35, 5000, 40), x = c.getContext('2d'), R = mulberry(9);
  const m = v => (v + 30) / 60 * n;
  x.globalAlpha = .9; x.fillStyle = '#7b6648';
  x.beginPath(); x.ellipse(m(0), m(0), m(6) - m(0), m(5) - m(0), 0, 0, TAU); x.fill();
  x.lineCap = 'round'; x.strokeStyle = '#7b6648'; x.lineWidth = m(2.4) - m(0);
  x.beginPath(); x.moveTo(m(0), m(0)); x.bezierCurveTo(m(1), m(10), m(-3), m(20), m(-1), m(30)); x.stroke();
  x.beginPath(); x.moveTo(m(0), m(0)); x.bezierCurveTo(m(-4), m(-8), m(-2), m(-16), m(4), m(-30)); x.stroke();
  for (let i = 0; i < 4000; i++) { const px = m(-8 + R() * 16), py = m(-7 + R() * 14); x.globalAlpha = .25 * R(); x.fillStyle = R() < .5 ? '#5f4c34' : '#97805e'; x.beginPath(); x.arc(px, py, 1 + R() * 6, 0, TAU); x.fill(); }
  x.globalAlpha = 1; return tex(c);
}
function plankTex(base, seed) {
  const c = P.cv(512, 512), x = c.getContext('2d'), R = mulberry(seed);
  for (let i = 0; i < 16; i++) {
    const l = .8 + R() * .35; x.fillStyle = shade(base, l); x.fillRect(i * 32, 0, 32, 512);
    x.strokeStyle = 'rgba(20,12,6,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(i * 32 + 1, 0); x.lineTo(i * 32 + 1, 512); x.stroke();
    for (let k = 0; k < 10; k++) { x.strokeStyle = `rgba(30,18,8,${.12 * R()})`; x.lineWidth = 1; const px = i * 32 + 4 + R() * 24; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + R() * 6 - 3, 170, px + R() * 6 - 3, 340, px, 512); x.stroke(); }
    if (R() < .4) { x.fillStyle = 'rgba(30,18,8,.5)'; x.beginPath(); x.ellipse(i * 32 + 16, R() * 512, 4, 7, 0, 0, TAU); x.fill(); }
  }
  return c;
}
function thatchTex(seed) {
  const c = noiseCanvas(512, seed, '#8a7146', ['#6d5634', '#a88b58', '#5e4a2c'], .3, 300, 20), x = c.getContext('2d'), R = mulberry(seed + 1);
  for (let i = 0; i < 2600; i++) { const px = R() * 512, py = R() * 512; x.strokeStyle = `rgba(${R() < .5 ? '50,36,18' : '200,170,110'},${.35 * R()})`; x.lineWidth = 1 + R(); x.beginPath(); x.moveTo(px, py); x.lineTo(px + R() * 4 - 2, py + 14 + R() * 20); x.stroke(); }
  for (let r = 0; r < 8; r++) { x.fillStyle = 'rgba(40,28,14,.35)'; x.fillRect(0, r * 64 + 58, 512, 6); }
  return c;
}
function shade(hex, l) { const c = new THREE.Color(hex); c.multiplyScalar(l); return '#' + c.getHexString(); }

// ---------- the world ----------
const R = mulberry(77);
const WIND = { value: 0 };
function detailTex() {
  // grey around 128: multiplies the ground colour (x2) so the mean stays the same
  const n = 1024, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(17);
  x.fillStyle = '#808080'; x.fillRect(0, 0, n, n);
  const wrap = (f, px, py) => { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) f(px + dx, py + dy); };
  for (let i = 0; i < 9000; i++) { const px = R() * n, py = R() * n, r = .8 + R() * 3.5, l = 90 + R() * 80; x.fillStyle = `rgba(${l},${l},${l},.5)`; wrap((a, b) => { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }, px, py); }   // soil crumbs
  for (let i = 0; i < 260; i++) {   // pebbles: a dark contact edge below, a light top
    const px = R() * n, py = R() * n, rx = 3 + R() * 9, ry = rx * (.55 + R() * .3), a = R() * 3;
    wrap((p, q) => {
      x.beginPath(); x.ellipse(p + 1.5, q + 2, rx, ry, a, 0, TAU); x.fillStyle = 'rgba(40,40,40,.55)'; x.fill();
      x.beginPath(); x.ellipse(p, q, rx, ry, a, 0, TAU); x.fillStyle = `rgb(${150 + R() * 50 | 0},${150 + R() * 45 | 0},${145 + R() * 40 | 0})`; x.fill();
      x.beginPath(); x.ellipse(p - rx * .25, q - ry * .3, rx * .45, ry * .35, a, 0, TAU); x.fillStyle = 'rgba(230,230,230,.5)'; x.fill();
    }, px, py);
  }
  x.lineCap = 'round';
  for (let i = 0; i < 40; i++) {   // hairline cracks in the dry dirt
    let px = R() * n, py = R() * n; x.strokeStyle = 'rgba(50,50,50,.4)'; x.lineWidth = .8 + R(); x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 6; k++) { px += R() * 30 - 15; py += R() * 30 - 15; x.lineTo(px, py); } x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const groundM = new THREE.MeshStandardMaterial({ map: groundTex(), roughness: 1 });
{
  const dt = detailTex();
  groundM.onBeforeCompile = sh => {
    sh.uniforms.detailMap = { value: dt };
    sh.fragmentShader = 'uniform sampler2D detailMap;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 d1 = texture2D(detailMap, vMapUv * 60.).rgb, d2 = texture2D(detailMap, vMapUv * 143. + .37).rgb;
      diffuseColor.rgb *= mix(vec3(1.), d1 * 2., .85) * mix(vec3(1.), d2 * 2., .45);`);
  };
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), groundM);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const far = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: '#465f2f', roughness: 1 }));
far.rotation.x = -Math.PI / 2; far.position.y = -.02; far.receiveShadow = true; scene.add(far);
// sea to the west
const sea = new THREE.Mesh(new THREE.PlaneGeometry(300, 600), new THREE.MeshStandardMaterial({ color: '#1f3e4f', roughness: .18, metalness: .1 }));
sea.rotation.x = -Math.PI / 2; sea.position.set(-182, .01, 0); scene.add(sea);

// grass blades (instanced), thick around the camera paths, kept off the track and the square
{
  const N = 42000, g = new THREE.BufferGeometry();
  const pos = [0, 0, 0, .035, 0, 0, .006, .2, 0, .03, .2, 0, .018, .34, 0];
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .85, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => { sh.uniforms.uTime = WIND; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
    `#include <begin_vertex>
     vec2 wp = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
     float gust = sin(uTime * 1.7 + wp.x * .35 + wp.y * .2) * .6 + sin(uTime * 3.1 + wp.x * 1.3) * .25;
     transformed.x += gust * position.y * position.y * 2.2; transformed.z += gust * position.y * position.y * .8;`); };
  const im = new THREE.InstancedMesh(g, m, N); im.receiveShadow = true; im.castShadow = false;
  const d = new THREE.Object3D(), col = new THREE.Color(), RR = mulberry(31); let k = 0;
  for (let i = 0; i < N * 3 && k < N; i++) {
    const a = RR() * TAU, r = 1.5 + Math.sqrt(RR()) * 13, px = Math.cos(a) * r + 2, pz = Math.sin(a) * r + 2;
    const track = Math.abs(px - (pz > 0 ? pz * .05 : -pz * .1)) < 1.3;
    if ((px * px) / 36 + (pz * pz) / 25 < 1 || track) continue;
    d.position.set(px, 0, pz); d.rotation.set((RR() - .5) * .5, RR() * TAU, (RR() - .5) * .5); const s = .6 + RR() * 1.1; d.scale.set(s, s * (.7 + RR() * .8), s);
    d.updateMatrix(); im.setMatrixAt(k, d.matrix);
    col.setHSL(.22 + RR() * .06, .45 + RR() * .2, .2 + RR() * .14); im.setColorAt(k, col); k++;
  }
  im.count = k; scene.add(im);
}

// pebbles and twigs scattered on the square and the track: real 3D bits that catch the low lantern light
{
  const RR = mulberry(23), d = new THREE.Object3D(), col = new THREE.Color();
  const pg = new THREE.DodecahedronGeometry(1, 1), pm = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .95 });   // smooth-ish pebbles: no glinting facets
  const N = 900, peb = new THREE.InstancedMesh(pg, pm, N); let k = 0;
  for (let i = 0; i < N * 4 && k < N; i++) {
    const px = -8 + RR() * 16, pz = -7 + RR() * 14;
    if ((px * px) / 36 + (pz * pz) / 25 > 1 && Math.abs(px - (pz > 0 ? pz * .05 : -pz * .1)) > 1.3) continue;   // only on the dirt
    const r = .008 + Math.pow(RR(), 3.5) * .028; d.position.set(px, r * .25, pz); d.rotation.set(RR() * 3, RR() * 3, RR() * 3); d.scale.set(r, r * (.45 + RR() * .3), r * (.8 + RR() * .4)); d.updateMatrix();
    peb.setMatrixAt(k, d.matrix); col.setHSL(.07 + RR() * .04, .12 + RR() * .1, .22 + RR() * .18); peb.setColorAt(k, col); k++;
  }
  peb.count = k; peb.castShadow = true; peb.receiveShadow = true; scene.add(peb);
  const tg = new THREE.CylinderGeometry(.006, .009, 1, 5); tg.rotateZ(Math.PI / 2);
  const tw = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: '#8a6b4c', roughness: 1 }), 90); k = 0;
  for (let i = 0; i < 2000 && k < 90; i++) {
    const px = -8 + RR() * 16, pz = -7 + RR() * 14;
    if ((px * px) / 36 + (pz * pz) / 25 > 1.3) continue;
    d.position.set(px, .006, pz); d.rotation.set(0, RR() * TAU, (RR() - .5) * .1); d.scale.set(.06 + RR() * .16, .7, .7); d.updateMatrix(); tw.setMatrixAt(k++, d.matrix);
  }
  tw.count = k; tw.castShadow = true; tw.receiveShadow = true; scene.add(tw);
}

// houses: timber walls, thatched roofs, one lit window each
const windows = [];
function house(x, z, w, d, h, rot, seed) {
  const g = new THREE.Group();
  const wt = tex(plankTex('#7a5a3c', seed), [w / 2, h / 2]);
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: wt, roughness: .9, ...bumpOf(wt) }));
  walls.position.y = h / 2; walls.castShadow = walls.receiveShadow = true; g.add(walls);
  const sh = new THREE.Shape(); sh.moveTo(-w / 2 - .35, 0); sh.lineTo(0, h * .9); sh.lineTo(w / 2 + .35, 0); sh.closePath();
  const rg = new THREE.ExtrudeGeometry(sh, { depth: d + .7, bevelEnabled: false }); rg.translate(0, h, -d / 2 - .35);
  const tt = tex(thatchTex(seed + 3), [w / 3, 1]);
  const roof = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: tt, roughness: 1, ...bumpOf(tt, 4) })); roof.castShadow = roof.receiveShadow = true; g.add(roof);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(.7, .8), new THREE.MeshStandardMaterial({ color: '#201812', emissive: '#ffb050', emissiveIntensity: 0 }));
  win.position.set(-w * .22, h * .55, d / 2 + .01); g.add(win); windows.push(win);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.8), new THREE.MeshStandardMaterial({ map: tex(plankTex('#4b3424', seed + 9), [1, 1]), roughness: .9 }));
  door.position.set(w * .2, .9, d / 2 + .012); g.add(door);
  const trimM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#4a3423', seed + 40), [.3, 1]), roughness: .9 });
  const bx = (sx, sy, sz, px, py, pz, m = trimM) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(px, py, pz); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  for (const cx of [-1, 1]) for (const cz of [-1, 1]) bx(.16, h, .16, cx * w / 2, h / 2, cz * d / 2);                  // corner posts
  bx(w + .2, .18, d + .2, 0, .09, 0);                                                                                     // sill beam
  bx(w + .1, .12, .12, 0, h - .06, d / 2 + .02);                                                                          // wall plate under the eaves
  const dx = w * .2, wx = -w * .22, wy = h * .55;
  bx(.1, 1.95, .08, dx - .5, .975, d / 2 + .04); bx(.1, 1.95, .08, dx + .5, .975, d / 2 + .04); bx(1.1, .12, .1, dx, 1.9, d / 2 + .04);   // door frame
  const latch = bx(.03, .12, .04, dx - .3, 1.0, d / 2 + .05, new THREE.MeshStandardMaterial({ color: '#3a3836', metalness: .6, roughness: .45 }));
  bx(.9, .08, .1, wx, wy - .44, d / 2 + .05); bx(.9, .08, .08, wx, wy + .44, d / 2 + .04);                              // window sill + lintel
  bx(.06, .88, .06, wx - .38, wy, d / 2 + .04); bx(.06, .88, .06, wx + .38, wy, d / 2 + .04);
  bx(.04, .8, .04, wx, wy, d / 2 + .05); bx(.72, .04, .04, wx, wy, d / 2 + .05);                                         // mullions (silhouette against the warm glass)
  const shM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#5b4330', seed + 50), [.4, .6]), roughness: .9 });
  const shut = bx(.4, .82, .04, wx - .62, wy, d / 2 + .06, shM); shut.rotation.y = -.5; shut.position.x -= .04; shut.position.z += .1;
  // barge boards along the roof edges (front + back gables)
  for (const zz of [d / 2 + .36, -d / 2 - .36]) for (const s2 of [-1, 1]) {
    const L = Math.hypot(w / 2 + .35, h * .9), b = bx(L + .1, .14, .06, s2 * (w / 2 + .35) / 2, h + h * .45, zz);
    b.rotation.z = -s2 * Math.atan2(h * .9, w / 2 + .35);
  }
  g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g); return g;
}
house(-5.5, -6, 4.2, 3.4, 2.4, .35, 1);
house(1.5, -9, 5, 3.6, 2.6, -.05, 2);
house(8, -6.5, 4, 3.2, 2.3, -.45, 3);
house(-10, -12, 4.4, 3.4, 2.5, .2, 4);
house(11, -14, 4.6, 3.6, 2.5, -.3, 5);

// palisade of pointed logs behind the village
{
  const logT = tex(plankTex('#6a4f36', 12), [1, 2]);
  const lg = new THREE.CylinderGeometry(.16, .17, 3.2, 7); lg.translate(0, 1.6, 0);
  const tg = new THREE.ConeGeometry(.17, .45, 7); tg.translate(0, 3.42, 0);
  const lm = new THREE.MeshStandardMaterial({ map: logT, roughness: .95 });
  const N = 150, a = new THREE.InstancedMesh(lg, lm, N), b = new THREE.InstancedMesh(tg, lm, N), d = new THREE.Object3D();
  for (let i = 0; i < N; i++) { const u = i / (N - 1), ang = -2.6 + u * 2.2 + Math.PI, r = 21; d.position.set(Math.cos(ang) * r * 1.1, 0, Math.sin(ang) * r - 4); d.rotation.set(0, R() * 3, (R() - .5) * .04); const s = .9 + R() * .2; d.scale.set(1, s, 1); d.updateMatrix(); a.setMatrixAt(i, d.matrix); b.setMatrixAt(i, d.matrix); }
  a.castShadow = b.castShadow = true; a.receiveShadow = true; scene.add(a, b);
}

// pine forest
{
  const cones = [], trunkG = new THREE.CylinderGeometry(.18, .25, 2, 6); trunkG.translate(0, 1, 0);
  const fol = new THREE.MeshStandardMaterial({ color: '#23402c', roughness: 1, flatShading: true });
  const trunkM = new THREE.MeshStandardMaterial({ color: '#3b2a1e', roughness: 1 });
  for (let i = 0; i < 140; i++) {
    const a = R() * TAU, r = 26 + R() * 60, x = Math.cos(a) * r + 10, z = Math.sin(a) * r - 25;
    if (x < -30 || Math.hypot(x, z + 4) < 24) continue;
    const s = 1.4 + R() * 1.8, t = new THREE.Group();
    const tr = new THREE.Mesh(trunkG, trunkM); tr.scale.setScalar(s); t.add(tr);
    for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry((2.1 - k * .4) * s, 2.6 * s, 7), fol); c.position.y = (2.2 + k * 1.5) * s; c.rotation.y = R() * 3; c.castShadow = true; t.add(c); }
    t.position.set(x, 0, z); scene.add(t);
  }
}

// the carved post (the mystery prop)
const postC = (() => {
  const c = plankTex('#6e5034', 20), x = c.getContext('2d');
  x.save(); x.translate(256, 256); x.rotate(-Math.PI / 2);
  x.font = 'bold 96px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(255,230,190,.35)'; x.fillText('CROATOAN', 3, 4);
  x.fillStyle = '#1d120a'; x.fillText('CROATOAN', 0, 0); x.restore(); return c;
})();
const postMesh = new THREE.Mesh(new THREE.BoxGeometry(.32, 2.1, .32), [0, 1, 2, 3, 4, 5].map(i => new THREE.MeshStandardMaterial({ map: i === 4 ? tex(postC) : tex(plankTex('#6e5034', 21 + i)), roughness: .9 })));
postMesh.position.set(1.25, 1.05, .2); postMesh.rotation.y = -.25; postMesh.castShadow = postMesh.receiveShadow = true; scene.add(postMesh);

// barrels and a cart wheel near the square: things for light to land on
{
  const bt = tex(plankTex('#7d5a37', 30), [2.5, 1]), bm = new THREE.MeshStandardMaterial({ map: bt, roughness: .85, ...bumpOf(bt, 2) });
  const ironM = new THREE.MeshStandardMaterial({ color: '#2e2a26', metalness: .55, roughness: .5 });
  const lidT = tex(plankTex('#6e4f31', 33)), lidM = new THREE.MeshStandardMaterial({ map: lidT, roughness: .9, ...bumpOf(lidT, 2) });
  const prof = [], rAt = y => .3 + .045 * Math.sin(Math.PI * y / .9);   // staves bulge at the middle
  for (let i = 0; i <= 12; i++) { const y = i / 12 * .9; prof.push(new THREE.Vector2(rAt(y), y)); }
  const bg = new THREE.LatheGeometry(prof, 28);
  for (const [x, z, s, ry] of [[-2.4, -1.8, 1, .3], [-1.8, -2.3, .9, 1.7], [3.2, -2.6, 1, 2.4]]) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(bg, bm); b.castShadow = b.receiveShadow = true; g.add(b);
    for (const hy of [.1, .27, .63, .8]) { const h = new THREE.Mesh(new THREE.TorusGeometry(rAt(hy) + .004, .012, 6, 40), ironM); h.rotation.x = Math.PI / 2; h.position.y = hy; h.castShadow = true; g.add(h); }
    const lid = new THREE.Mesh(new THREE.CircleGeometry(.285, 28), lidM); lid.rotation.x = -Math.PI / 2; lid.position.y = .875; lid.receiveShadow = true; g.add(lid);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.295, .014, 6, 40), bm); rim.rotation.x = Math.PI / 2; rim.position.y = .9; g.add(rim);
    g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = ry; scene.add(g);
  }
  const wm = new THREE.MeshStandardMaterial({ color: '#4a3424', roughness: .9 }), wheel = new THREE.Group();
  const tyre = new THREE.Mesh(new THREE.TorusGeometry(.55, .045, 8, 40), wm); tyre.castShadow = true; wheel.add(tyre);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.595, .012, 6, 48), ironM); wheel.add(band);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.09, .1, .2, 14), wm); hub.rotation.x = Math.PI / 2; hub.castShadow = true; wheel.add(hub);
  for (let i = 0; i < 10; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.035, .48, .03), wm); const a = i / 10 * TAU; sp.position.set(Math.sin(a) * .3, Math.cos(a) * .3, 0); sp.rotation.z = -a; sp.castShadow = true; wheel.add(sp); }
  wheel.position.set(-3, .55, -2.6); wheel.rotation.y = .6; scene.add(wheel);
}

// sky dome
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, stars: { value: 0 }, moon: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `varying vec3 vD; uniform vec3 top, hor, glow, sunDir; uniform float stars, moon;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
    void main(){ float y = max(vD.y, 0.); vec3 c = mix(hor, top, pow(y, .55));
      float s = max(dot(vD, normalize(sunDir)), 0.); c += glow * pow(s, 8.) * .6 + glow * pow(s, 400.) * (1. + moon * 3.);
      if (stars > 0.) { vec3 q = floor(vD * 420.); float st = step(.9965, h(q)) * smoothstep(.05, .35, vD.y); c += vec3(st) * stars * (.5 + .5 * h(q + 1.)); }
      gl_FragColor = vec4(c, 1.); }`
}));
scene.add(sky);

// low mist cards (night)
const mist = [];
{
  const c = P.cv(512, 256), x = c.getContext('2d'), RR = mulberry(4);
  for (let i = 0; i < 90; i++) { const px = 40 + RR() * 432, py = 90 + RR() * 90, r = 20 + RR() * 70; const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 256); }
  const t = new THREE.CanvasTexture(c);
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2), new THREE.MeshBasicMaterial({ map: t, color: '#9fb4cc', transparent: true, opacity: .55, depthWrite: false }));
    m.position.set(-8 + R() * 18, .9 + R() * .6, -2 - i * 1.6); m.userData.x0 = m.position.x; m.userData.v = .25 + R() * .35; scene.add(m); mist.push(m);
  }
}

// lights
const hemi = new THREE.HemisphereLight('#bcd3ff', '#3a3324', 1); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff', 3); key.castShadow = true;
key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 120 });
key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 2;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#7f9ccc', 0); fill.position.set(-2, 3, 8); scene.add(fill);

const settler = makeSettler(); scene.add(settler.root, settler.lanternRoot);

function setMood(night) {
  if (night === 'dusk') {
    skyU.top.value.set('#1a2140'); skyU.hor.value.set('#e0895a'); skyU.glow.value.set('#ffb070'); skyU.stars.value = .35; skyU.moon.value = 0;
    key.color.set('#ff9a5c'); key.intensity = 1.3; key.position.set(-22, 5, -10); skyU.sunDir.value.set(-.9, .08, -.42).normalize();
    hemi.color.set('#6f78a8'); hemi.groundColor.set('#2a2018'); hemi.intensity = .6;
    scene.fog = new THREE.FogExp2('#5d4f63', .028);
    windows.forEach((w, i) => w.material.emissiveIntensity = [1.4, 2.6, 0, 1.8, 1.2][i] || 0); mist.forEach(m => { m.visible = true; m.material.color.set('#8a7a92'); m.material.opacity = .35; });
    settler.lantern(true); fill.intensity = .75; fill.color.set('#8d9ccc');
    sea.material.color.set('#1d2a3c');
    post.vig.uniforms.amt.value = .45; post.vig.uniforms.warm.value = .15; post.bloom.strength = .3;
    if (post.vig.uniforms.sat) post.vig.uniforms.sat.value = 1; if (post.vig.uniforms.contrast) post.vig.uniforms.contrast.value = .12;
    return;
  }
  if (!night) {
    skyU.top.value.set('#4f8fd6'); skyU.hor.value.set('#cfe2ee'); skyU.glow.value.set('#fff2d6'); skyU.stars.value = 0; skyU.moon.value = 0;
    key.color.set('#ffe7c2'); key.intensity = 3.2; key.position.set(-18, 16, 14); skyU.sunDir.value.copy(key.position).normalize();
    hemi.color.set('#bcd6ff'); hemi.groundColor.set('#4a4330'); hemi.intensity = 1.1;
    scene.fog = new THREE.Fog('#c9dbe6', 30, 160);
    windows.forEach(w => w.material.emissiveIntensity = 0); mist.forEach(m => m.visible = false);
    settler.lantern(false); fill.intensity = 0;
    sea.material.color.set('#2f6a86');
    Object.assign(post.vig.uniforms, {}); post.vig.uniforms.amt.value = .25; post.vig.uniforms.warm.value = .25;
    post.bloom.strength = .12;
  } else {
    skyU.top.value.set('#03060f'); skyU.hor.value.set('#1b2a44'); skyU.glow.value.set('#cfe0ff'); skyU.stars.value = 1; skyU.moon.value = 1;
    key.color.set('#8fb0ff'); key.intensity = .55; key.position.set(-6, 14, -22); skyU.sunDir.value.set(-.3, .45, -1).normalize();
    hemi.color.set('#30466e'); hemi.groundColor.set('#0d0c10'); hemi.intensity = .35;
    scene.fog = new THREE.FogExp2('#16233a', .045);
    windows.forEach((w, i) => w.material.emissiveIntensity = i === 1 ? 3 : (i === 3 ? 1.6 : 0)); mist.forEach(m => m.visible = true);
    settler.lantern(true); fill.intensity = .7;
    sea.material.color.set('#0a1724');
    post.vig.uniforms.amt.value = .55; post.vig.uniforms.warm.value = 0;
    post.bloom.strength = .32;
  }
  for (const k of ['contrast', 'sat']) if (post.vig.uniforms[k]) post.vig.uniforms[k].value = night ? (k === 'sat' ? .9 : .15) : (k === 'sat' ? 1.05 : .08);
}

// ---------- captions: 2-3 words, key word in gold, chunky outlined type ----------
function caption(words, keyIdx, y, times, t, cx = W / 2, maxW = .86) {   // cx/maxW: place a caption beside a subject
  ox.clearRect(0, 0, W, H);
  if (!words) return;
  let fs = Math.round(W * .105); ox.font = `${fs}px "Lilita One"`; ox.textBaseline = 'middle';
  let sp = fs * .28, ws = words.map(w => ox.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  if (tot > W * maxW) { const f = W * maxW / tot; fs = Math.floor(fs * f); ox.font = `${fs}px "Lilita One"`; sp = fs * .28; ws = words.map(w => ox.measureText(w).width); tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1); }
  let x = cx - tot / 2;
  words.forEach((w, i) => {
    const age = t - times[i];
    if (age >= 0) {
      // pop: 0.55 -> 1.12 -> 1.0 over ~0.2 s, slight tilt that settles
      const k = age < .08 ? .55 + age / .08 * .57 : 1 + .12 * Math.exp(-(age - .08) * 18) * Math.cos((age - .08) * 30);
      ox.save(); ox.translate(x + ws[i] / 2, y); ox.scale(k, k); ox.rotate((i % 2 ? 1 : -1) * .05 * Math.exp(-age * 12));
      ox.lineJoin = 'round'; ox.lineWidth = fs * .24; ox.strokeStyle = '#120d0a'; ox.strokeText(w, -ws[i] / 2, fs * .06);
      ox.lineWidth = fs * .17; ox.strokeText(w, -ws[i] / 2, 0);
      ox.fillStyle = (Array.isArray(keyIdx) ? keyIdx.includes(i) : i === keyIdx) ? '#ffcf3a' : '#fffaf0'; ox.fillText(w, -ws[i] / 2, 0);
      ox.restore();
    }
    x += ws[i] + sp;
  });
}

// ---------- shots ----------
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, u) => a.clone().lerp(b, u);
const ease = u => u * u * (3 - 2 * u);
const CUT = 1.6;
const twos = t => Math.floor(t * 12) / 12;           // characters on twos, camera every frame
const flick = t => .82 + .1 * Math.sin(t * 23) + .06 * Math.sin(t * 57 + 1) + .05 * Math.sin(t * 9.3);
function render(t) {
  WIND.value = t;
  if (t >= 10) return faceSheet(t);
  const night = t >= CUT; setMood(night);
  const s = settler, tc = twos(t);
  if (!night) {
    const u = ease(Math.min(1, t / CUT));
    s.root.position.set(-.2, 0, 1.6); s.root.rotation.y = .32;
    s.shL.rotation.z = -.08 + Math.sin(tc * 5) * .02; s.shR.rotation.z = .1 - Math.sin(tc * 5) * .02;
    s.headG.rotation.z = Math.sin(tc * 3) * .03;
    const look = tc < .7 ? [-.6, -.1] : [.6, -.2];
    s.hat.position.y = .56; s.headG.scale.setScalar(1);
    s.face({ emo: tc < .7 ? 'proud' : 'happy', look, blink: (tc > 1.0 && tc < 1.1) ? 1 : 0 });
    camera.fov = 52; camera.position.copy(lerpV(v(2.5, 1.12, 6.3), v(1.9, 1.24, 5.2), u)); camera.lookAt(lerpV(v(-.5, 1.4, -1), v(-.35, 1.5, -1), u)); camera.updateProjectionMatrix();
    post.dof.focus = camera.position.distanceTo(v(-.2, 1.2, 1.6)); post.dof.aper = 30; post.dof.maxCoc = 8;
    post.vig.uniforms.fade.value = 1 - .9 * Math.max(0, (t - (CUT - .06)) / .06);   // 2-frame dip into the cut
    caption(['1587.'], 0, H * .70, [.14], t);
  } else {
    const tt = t - CUT, u = ease(Math.min(1, tt / (window.DUR - CUT)));
    s.root.position.set(0, 0, 1.2); s.root.rotation.y = .1;
    s.shL.rotation.z = -.1; s.shR.rotation.z = .5;
    // lantern swings from the cut and settles; light follows it every frame
    const sw = Math.sin(tt * 6.5) * .22 * Math.exp(-tt * 1.3);
    s.lantG.rotation.z = -.5 + sw;
    s.light.intensity = 4.5 * flick(t); s.glow.material.opacity = .85 + .15 * flick(t + .3);
    const SN = 2.42, snap = tc >= SN, ts = t - SN;
    s.headG.rotation.z = snap ? -.06 : .02 + Math.sin(tc * 9) * .012;
    // shock: head pops 1.1x for two frames, hat jumps off the head and drops back
    s.headG.scale.setScalar(snap && ts < .09 ? 1.1 : 1);
    s.hat.position.y = .56 + (snap ? Math.max(0, .16 * Math.sin(Math.min(Math.PI, ts * 7))) : 0);
    s.hat.rotation.z = snap ? .12 * Math.sin(Math.min(Math.PI, ts * 7)) : 0;
    s.face(snap ? { emo: 'shock', look: [1, -.3], k: Math.floor(t * 12) } : { emo: tc < 2.0 ? 'worried' : 'scared', look: tc < 2.0 ? [-.8, -.1] : [.3, -.2], drip: Math.floor((tc - 1.6) * 6) / 6 * 3, k: Math.floor(t * 12) });
    // low angle creeping in, slight arc toward the post
    camera.fov = 58; camera.position.copy(lerpV(v(-1.35, .38, 4.9), v(-.85, .5, 3.95), u)); camera.lookAt(lerpV(v(.4, 1.5, .2), v(.6, 1.45, .3), u)); camera.updateProjectionMatrix();
    camera.position.x += Math.sin(t * 2.1) * .006; camera.position.y += Math.sin(t * 1.7 + 1) * .005;   // handheld breath
    post.dof.focus = camera.position.distanceTo(v(.3, 1.3, 1.2)); post.dof.aper = 60; post.dof.maxCoc = 14;
    post.vig.uniforms.fade.value = Math.min(1, .25 + tt / .12 * .75);                  // rise out of the dark
    mist.forEach(m => m.position.x = m.userData.x0 + t * m.userData.v);
    caption(['THEN...', 'NOBODY.'], 1, H * .70, [1.86, 2.42], t);
  }
  scene.updateMatrixWorld(true); settler.sync();
  post.composer.render();
}
function faceSheet(t) {
  const emo = ['proud', 'happy', 'worried', 'scared', 'shock'][Math.min(4, Math.floor(t - 10))];
  setMood(false); const s = settler;
  s.root.position.set(0, 0, 1.2); s.root.rotation.y = 0; s.headG.scale.setScalar(1); s.hat.position.y = .56; s.hat.rotation.z = 0; s.headG.rotation.z = 0;
  s.shL.rotation.z = -.1; s.shR.rotation.z = .1;
  s.face({ emo, look: [0, 0], k: 3 });
  camera.fov = 40; camera.position.set(0, 1.35, 4.2); camera.lookAt(0, 1.3, 1); camera.updateProjectionMatrix();
  post.dof.focus = 3; post.dof.aper = 30; post.dof.maxCoc = 10; post.vig.uniforms.fade.value = 1;
  caption([emo.toUpperCase()], 0, H * .88, [-1], t);
  scene.updateMatrixWorld(true); settler.sync(); post.composer.render();
}
window.EV = [
  { t: 0, type: 'day' }, { t: .05, type: 'voice', id: 'a' }, { t: .14, type: 'pop' },
  { t: CUT - .32, type: 'whoosh' }, { t: CUT, type: 'hit' }, { t: CUT, type: 'night' },
  { t: 1.82, type: 'voice', id: 'b' }, { t: 1.86, type: 'pop' }, { t: 2.42, type: 'pop' }, { t: 2.42, type: 'sting' },
];
window.render = render; window.DUR = 3.2;
document.fonts.load('96px "Lilita One"').then(() => document.fonts.ready).then(() => {
  // the carved post uses the font: redraw its texture once the font is in
  const c = postMesh.material[4].map.image, x = c.getContext('2d'); x.drawImage(plankTex('#6e5034', 20), 0, 0);
  // upright letters stacked down the post. The face is 0.32 m x 2.1 m on a square texture, so each letter is
  // stretched 6.56x across to come out with true proportions on the wood
  x.font = 'bold 54px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle';
  [...'CROATOAN'].forEach((ch, i) => {
    x.save(); x.translate(256, 46 + i * 60); x.scale(6.56, 1);
    x.fillStyle = 'rgba(255,230,190,.35)'; x.fillText(ch, .5, 3); x.fillStyle = '#1d120a'; x.fillText(ch, 0, 0); x.restore();
  });
  postMesh.material[4].map.needsUpdate = true;
  postMesh.material[4].bumpMap = postMesh.material[4].map; postMesh.material[4].bumpScale = 4; postMesh.material[4].needsUpdate = true;   // letters cut into the wood
  const mode = new URLSearchParams(location.search).get('m');
  if (mode === 'move') return Promise.all([import('./move.js'), fetch('voice_n/words.json').then(r => r.json())]).then(([m, words]) => {
    const r = m.setup({ words, THREE, scene, camera, post, settler, setMood, caption, mist, WIND, postMesh, H, W, flick: t => .82 + .1 * Math.sin(t * 23) + .06 * Math.sin(t * 57 + 1) + .05 * Math.sin(t * 9.3) });
    window.render = r.render; window.DUR = r.DUR; window.EV = r.EV; r.render(0); window.READY = true;
  });
  render(0); window.READY = true;
});
