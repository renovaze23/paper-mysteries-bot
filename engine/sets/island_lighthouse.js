// Set: a rocky island with a lighthouse, the keepers' house in a walled compound, a cliff stair to an east landing and a wrecked
// west landing high on the cliff; the storm sea all round. From The Flannan Isles (1900). Coordinates: the sea at y = -40.
import { THREE, P, mulberry, TAU, tex, mat, box, v, lerp, noiseCanvas, grassTex, whiteC, slateC, gravelC, whiteM, towerM, slateM, darkM, ironM, frameM, ropeM, mastM, brassM, rope, spar, stoneStepM, gravelM, winM, windowsGlow, glowT, camera } from '../core.js';
import { SEA, seaSet, makeSteamer, makeShip, makeBoat, FLARE } from './sea_kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const desc = 'A small rocky island in a storm sea: a white lighthouse, the keepers\' stone house inside a walled compound with an iron gate and a flagstaff, a stair cut down the cliff to a landing, and a wrecked landing with bent railings high on the west cliff.';
export function build(E) {
const G = new THREE.Group(); E.scene.add(G); const scene = G;
const SEAY = -40;
const smooth = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const hsh = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hsh(ix, iz), hsh(ix + 1, iz), ux), lerp(hsh(ix, iz + 1), hsh(ix + 1, iz + 1), ux), uz); }
const ISL = { a: 84, b: 34 };
function rawH(x, z) {
  let rr = (x / ISL.a) ** 2 + (z / ISL.b) ** 2;
  rr += (vnoise(x * .022 + 3, z * .022) - .5) * .55 + (vnoise(x * .06, z * .06 + 5) - .5) * .28 + (vnoise(x * .16, z * .16 + 2) - .5) * .1;   // a ragged coast: bays, points
  const q = smooth(.8, 1.0, rr), inside = 1 - q;
  const dome = 10 * Math.pow(Math.max(0, 1 - Math.min(1, rr)), .6) + (vnoise(x * .05, z * .05 + 9) - .5) * 3 + (vnoise(x * .4, z * .4) - .5) * .3;
  // the cliff: a convex brow, a near-vertical face, a talus apron of fallen blocks at the foot
  const face = 1 - Math.pow(q, .55), foot = SEAY - 6 - vnoise(x * .1, z * .1) * 4;
  let y = lerp(foot, dome, face);
  const band = Math.sin(Math.PI * Math.min(1, q * 1.05));
  y += band * ((vnoise(x * .22, z * .22) - .5) * 9 + (vnoise(x * .7, z * .7 + 3) - .5) * 3 + (vnoise(x * 2.1, z * 2.1) - .5) * .8);   // buttresses, gullies, ledges
  return y;
}
const CMP = { x: -4, z: 0 }; CMP.y = rawH(CMP.x, CMP.z);
const STAIR = { z: -14, x0: 54, x1: 94, w: 1.7 }; STAIR.y0 = rawH(STAIR.x0, STAIR.z) - .1; STAIR.y1 = SEAY + 1.3;
const stairY = x => lerp(STAIR.y0, STAIR.y1, Math.max(0, Math.min(1, (x - STAIR.x0) / (STAIR.x1 - STAIR.x0))));
const WEST = { x: -79, z: 6, y: -22, r: 4.5 }; for (let xx = -110; xx < 0; xx += .1) if (rawH(xx, WEST.z) > WEST.y) { WEST.x = xx + 2.5; break; }
function groundH(x, z) {
  let y = rawH(x, z);
  const fl = 1 - smooth(15, 22, Math.hypot(x - CMP.x, (z - CMP.z) * 1.25)); y = lerp(y, CMP.y, fl);                 // the compound terrace
  if (x > STAIR.x0 - 4 && x < STAIR.x1 + 6) {                                                                         // the stair's rock rib
    const dz = Math.abs(z - STAIR.z), crest = stairY(x) - .32 - Math.max(0, dz - STAIR.w / 2 - .5) * 1.1;   // a promontory: its crest carries the steps, its flanks fall at about 48 degrees
    const m = (1 - smooth(STAIR.w / 2 + 6, STAIR.w / 2 + 16, dz)) * smooth(STAIR.x0 - 4, STAIR.x0, x) * (1 - smooth(STAIR.x1 + 3, STAIR.x1 + 6, x));
    y = dz < STAIR.w / 2 + .5 ? lerp(y, crest, m) : lerp(y, Math.max(y, crest), m);   // a cutting at the top, a rib of rock out over the sea
  }
  const dw = Math.hypot(x - WEST.x, z - WEST.z); if (dw < WEST.r + 2 && y > WEST.y) y = lerp(y, WEST.y, 1 - smooth(WEST.r, WEST.r + 1.6, dw));   // the west landing: a flat cut into the cliff
  return y;
}
const groundN = (x, z) => { const e = .05; return v(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize(); };
function rockC(seed) {   // Lewisian gneiss: dark grey, pale streaky bands, cracks, lichen and bird-lime
  const n = 512, c = P.cv(n, n), x = c.getContext('2d'), R = mulberry(seed); x.fillStyle = '#56524c'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 70; i++) { const y0 = R() * n, a = (R() - .5) * .5; x.strokeStyle = R() < .6 ? `rgba(150,146,138,${.2 + R() * .25})` : `rgba(30,28,26,${.25 + R() * .25})`; x.lineWidth = 2 + R() * 10; x.beginPath(); x.moveTo(-20, y0); for (let k = 1; k <= 8; k++) x.lineTo(k * n / 8 + 20, y0 + Math.tan(a) * k * 64 + (R() - .5) * 20); x.stroke(); }
  for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${R() < .5 ? '20,18,16' : '200,196,186'},${R() * .15})`; x.beginPath(); x.ellipse(R() * n, R() * n, 4 + R() * 30, 3 + R() * 16, R() * 3, 0, TAU); x.fill(); }
  for (let i = 0; i < 12; i++) { x.strokeStyle = "rgba(14,12,10,.45)"; x.lineWidth = 1 + R() * 1.5; let px = R() * n, py = R() * n; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (R() - .5) * 40; py += 10 + R() * 30; x.lineTo(px, py); } x.stroke(); }
  for (let i = 0; i < 60; i++) { x.fillStyle = R() < .5 ? `rgba(200,170,70,${.3 + R() * .3})` : `rgba(230,228,215,${.25 + R() * .3})`; x.beginPath(); x.arc(R() * n, R() * n, 1 + R() * 5, 0, TAU); x.fill(); }
  return c;
}
const landU = { uRock: { value: tex(rockC(3)) }, uGrass: { value: tex(grassTex(4, '#5f6e3c', false)) }, uSeaY: { value: SEAY } };
landU.uRock.value.wrapS = landU.uRock.value.wrapT = landU.uGrass.value.wrapS = landU.uGrass.value.wrapT = THREE.RepeatWrapping;
const landM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .95 });
landM.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, landU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform sampler2D uRock, uGrass; uniform float uSeaY;')
    .replace('#include <map_fragment>', `
      vec3 bw = pow(abs(vWN), vec3(4.)); bw /= (bw.x + bw.y + bw.z);
      vec3 rk = texture2D(uRock, vWP.zy * vec2(.045, .03)).rgb * bw.x + texture2D(uRock, vWP.xz * .05).rgb * bw.y + texture2D(uRock, vWP.xy * vec2(.045, .03)).rgb * bw.z;
      rk *= mix(.6, 1.25, texture2D(uRock, vWP.zy * .009 + vWP.xz * .006).r * 1.6);   // big tonal patches across the face
      vec3 gr = texture2D(uGrass, vWP.xz * .1).rgb * mix(.85, 1.1, texture2D(uGrass, vWP.xz * .013).g);
      float g = smoothstep(.6, .82, vWN.y) * smoothstep(uSeaY + 26., uSeaY + 34., vWP.y);
      vec3 col = mix(rk, gr, g);
      col *= mix(.45, 1., smoothstep(uSeaY + .3, uSeaY + 6., vWP.y));
      diffuseColor.rgb *= col;`);
};
function landMesh(x0, x1, z0, z1, nx, nz) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundH(p.getX(i), p.getZ(i)));
  g.computeVertexNormals(); const m = new THREE.Mesh(g, landM); m.receiveShadow = true; m.castShadow = true; scene.add(m); return m;
}
const LAND = landMesh(-108, 112, -52, 52, 330, 156);
// surf where the swell breaks on the rock: a foam band traced round the coast at sea level, drifting
const foamC = (() => { const c = P.cv(512, 128), x = c.getContext('2d'), R = mulberry(41); x.clearRect(0, 0, 512, 128);
  for (let i = 0; i < 700; i++) { const px = R() * 512, py = 20 + Math.pow(R(), 1.6) * 100, r = 3 + R() * 14; x.fillStyle = `rgba(240,246,248,${.25 + R() * .5})`; x.beginPath(); x.ellipse(px, 128 - py, r * 1.6, r * .7, 0, 0, TAU); x.fill(); }
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.35, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, 512, 128); return c; })();
const SURF = (() => { const N = 360, pos = [], uv = [], idx = []; let acc = 0, prev = null;
  for (let i = 0; i <= N; i++) { const a = i / N * TAU, dx = Math.cos(a), dz = Math.sin(a); let r = 10; for (; r < 140; r += .25) if (groundH(dx * r, dz * r) < SEAY + .4) break;
    const cx = dx * r, cz = dz * r; if (prev) acc += Math.hypot(cx - prev[0], cz - prev[1]); prev = [cx, cz];
    pos.push(cx - dx * 1.2, SEAY + .35, cz - dz * 1.2, cx + dx * 7, SEAY + .35, cz + dz * 7); uv.push(acc / 30, 1, acc / 30, 0); }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const t = tex(foamC); t.wrapS = THREE.RepeatWrapping; const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: '#e8eef0' })); scene.add(m);
  return { m, set(t2, k = 1) { m.visible = k > 0; m.material.opacity = k * (.75 + .25 * Math.sin(t2 * 1.3)); t.offset.x = t2 * .03; m.scale.setScalar(1 + .012 * Math.sin(t2 * .9)); } }; })();
// the other Flannan isles on the horizon: rock domes in the haze
const islet = (x, z, s, h, seed) => { const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, R = mulberry(seed);
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 + (vnoise(X * 2 + seed, Z * 2) - .5) * .5; p.setXYZ(i, X * s * k, Math.max(Y, -.2) * h * (1 + (R() - .5) * .1), Z * s * .7 * k); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, landM); m.position.set(x, SEAY - 2, z); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
const ISLETS = [islet(-260, -330, 40, 30, 3), islet(120, -380, 55, 24, 7), islet(-420, 60, 30, 18, 11), islet(330, 180, 26, 16, 13)];
const ribbon = (pts, w, m, lift = .04) => {   // a flat strip laid on the ground along a curve (the path)
  const cur = new THREE.CatmullRomCurve3(pts.map(([x, z]) => v(x, 0, z))), N = 160, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const u = i / N, p = cur.getPointAt(u), tg = cur.getTangentAt(u), nx = -tg.z, nz = tg.x;
    for (const s of [-1, 1]) { const x = p.x + nx * s * w / 2, z = p.z + nz * s * w / 2; pos.push(x, groundH(x, z) + lift, z); uv.push(s < 0 ? 0 : 1, u * 30); } }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mm = new THREE.Mesh(g, m); mm.receiveShadow = true; scene.add(mm); return mm; };
// ---------- the lighthouse: a white tower, the gallery, the lantern with its lens; the beam sweeps when lit ----------
const LH = (() => {
  const x = CMP.x - 9, z = CMP.z - .5, y0 = CMP.y, g = new THREE.Group(); g.position.set(x, y0, z); scene.add(g);
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.2, 18, 48), towerM); tw.position.y = 9; tw.castShadow = tw.receiveShadow = true; g.add(tw);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.55, .6, 48), whiteM); plinth.position.y = .3; plinth.castShadow = plinth.receiveShadow = true; g.add(plinth);
  for (const [yy, a] of [[4.5, .6], [9.5, 2.4], [14.2, .9]]) { const wn = new THREE.Mesh(new THREE.PlaneGeometry(.42, .7), winM); const r = 2.2 - (yy / 18) * .45 + .015; wn.position.set(Math.sin(a) * r, yy, Math.cos(a) * r); wn.rotation.y = a; g.add(wn); }
  const corb = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 1.8, .7, 48), towerM); corb.position.y = 18.35; corb.castShadow = true; g.add(corb);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, .14, 48), darkM); deck.position.y = 18.75; g.add(deck);
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; box(.05, 1.0, .05, darkM, Math.sin(a) * 2.52, 19.3, Math.cos(a) * 2.52, g, false); }
  for (const yy of [19.8, 19.35]) { const rg = new THREE.Mesh(new THREE.TorusGeometry(2.52, .035, 6, 64), darkM); rg.rotation.x = Math.PI / 2; rg.position.y = yy; g.add(rg); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, .9, 32), towerM); base.position.y = 19.25; g.add(base);
  const glassM = new THREE.MeshStandardMaterial({ color: '#7a8a90', roughness: .1, metalness: .4, transparent: true, opacity: .55, emissive: '#ffe6a8', emissiveIntensity: 0, side: THREE.DoubleSide, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 2.3, 16, 1, true), glassM); glass.position.y = 20.85; g.add(glass);
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU; box(.05, 2.3, .05, darkM, Math.sin(a) * 1.5, 20.85, Math.cos(a) * 1.5, g, false); }
  for (const yy of [19.7, 21.98]) { const rg = new THREE.Mesh(new THREE.TorusGeometry(1.5, .05, 6, 48), darkM); rg.rotation.x = Math.PI / 2; rg.position.y = yy; g.add(rg); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.62, 32, 12, 0, TAU, 0, Math.PI / 2), mat('#2c3634', { roughness: .45, metalness: .3 })); dome.scale.y = .62; dome.position.y = 22.0; dome.castShadow = true; g.add(dome);
  const vent = new THREE.Mesh(new THREE.SphereGeometry(.26, 16, 10), darkM); vent.position.y = 23.1; g.add(vent); spar(v(0, 23.2, 0), v(0, 24.4, 0), .03, .02, g, darkM);
  // the lens: a brass-ringed glass drum; lit, a hot core, a glow, two beams turning
  const lensM = new THREE.MeshStandardMaterial({ color: '#c8c0a0', emissive: '#fff0c0', emissiveIntensity: 0, roughness: .2, metalness: .4 });
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 1.3, 20), lensM); lens.position.y = 20.8; g.add(lens);
  for (const yy of [20.2, 20.55, 20.9, 21.25]) { const rg = new THREE.Mesh(new THREE.TorusGeometry(.56, .025, 6, 32), brassM); rg.rotation.x = Math.PI / 2; rg.position.y = yy; g.add(rg); }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffe2a0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 })); glow.scale.setScalar(9); glow.position.y = 20.8; g.add(glow);
  const beamC = (() => { const c = P.cv(64, 256), q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(.6, 'rgba(255,240,200,.3)'); gr.addColorStop(1, 'rgba(255,245,215,1)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 256); return new THREE.CanvasTexture(c); })();
  const beamM = new THREE.MeshBasicMaterial({ map: beamC, color: '#fff0c8', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const rot = new THREE.Group(); rot.position.y = 20.8; g.add(rot);
  for (const s of [0, Math.PI]) { const cg = new THREE.ConeGeometry(9, 140, 24, 1, true); cg.translate(0, -70, 0); cg.rotateZ(Math.PI / 2); const m = new THREE.Mesh(cg, beamM); m.rotation.y = s; rot.add(m); }
  const pl = new THREE.PointLight('#ffe0a0', 0, 40, 1.5); pl.position.y = 20.8; g.add(pl);
  return { g, x, z, y0, top: y0 + 20.8, rot, glow, glassM, lensM, beamM, pl,
    on(k, t, spin = .9) { lensM.emissiveIntensity = 3 * k; glassM.emissiveIntensity = .35 * k; glow.material.opacity = .9 * k; beamM.opacity = .16 * k; pl.intensity = 30 * k; rot.rotation.y = t * spin; rot.visible = k > .01; } };
})();

// ---------- the keepers' building: one storey, lime-washed, slate roof; four sash windows and the door on the south front ----------
const HOUSE = (() => {
  const x0 = CMP.x - 7.2, x1 = CMP.x + 9, z0 = CMP.z - 3.2, z1 = CMP.z + 3.2, h = 3.3, y0 = CMP.y, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2;
  const g = new THREE.Group(); g.position.set(cx, y0, CMP.z); scene.add(g);
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), whiteM); walls.position.y = h / 2; walls.castShadow = walls.receiveShadow = true; g.add(walls);
  const rise = 1.5, ov = .3, L = Math.hypot(d / 2 + ov, rise + ov * rise / (d / 2)), ang = Math.atan2(rise, d / 2);
  const gs = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
  for (const s of [-1, 1]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gs), whiteM); gm.rotation.y = s * Math.PI / 2; gm.position.set(s * w / 2, h, 0); g.add(gm); }
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w + ov * 2, .1, L), slateM); m.castShadow = m.receiveShadow = true; m.position.set(0, h + rise / 2 - .05, s * (d / 2 + ov) / 2); m.rotation.x = s * ang; g.add(m); }
  box(w + ov * 2, .12, .2, mat('#2e3238'), 0, h + rise + .02, 0, g);
  const chims = [];
  for (const cxx of [-w / 2 + 1.2, w / 2 - .5, 1.5]) { box(.7, 1.6, .9, whiteM, cxx, h + rise + .3, 0, g); for (const px of [-.15, .15]) { const pot = new THREE.Mesh(new THREE.CylinderGeometry(.09, .11, .35, 10), mat('#7a4a34')); pot.position.set(cxx + px, h + rise + 1.25, 0); pot.castShadow = true; g.add(pot); } chims.push(v(cx + cxx, y0 + h + rise + 1.4, CMP.z)); }
  const wins = [-6.2, -3.6, 2.6, 5.4];
  for (const wx of wins) { const wy = 1.75, ww = .9, wh = 1.3; const gl = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), winM); gl.position.set(wx, wy, d / 2 + .012); g.add(gl);
    box(ww + .16, .1, .08, frameM, wx, wy - wh / 2, d / 2 + .04, g, false); box(ww + .16, .1, .08, frameM, wx, wy + wh / 2, d / 2 + .04, g, false); box(.06, wh, .06, frameM, wx, wy, d / 2 + .04, g, false); box(ww, .06, .06, frameM, wx, wy, d / 2 + .04, g, false);
    for (const sx of [-1, 1]) box(.07, wh + .1, .07, frameM, wx + sx * (ww / 2 + .04), wy, d / 2 + .04, g, false); box(ww + .3, .08, .2, mat('#c8c2b4'), wx, wy - wh / 2 - .08, d / 2 + .08, g); }
  const dx = -.5, dw = 1.0, dh = 2.1;
  const doorway = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), new THREE.MeshStandardMaterial({ color: '#0e0c0a', emissive: '#ffb060', emissiveIntensity: 0 })); doorway.position.set(dx, dh / 2, d / 2 + .006); g.add(doorway);
  const doorG = new THREE.Group(); doorG.position.set(dx - dw / 2, 0, d / 2 + .03); g.add(doorG);
  box(dw, dh, .07, mat('#2c3a4a', { roughness: .6 }), dw / 2, dh / 2, 0, doorG); box(.06, .06, .1, brassM, dw * .86, dh * .5, .03, doorG, false);
  for (const yy of [.55, 1.55]) box(dw * .8, .5, .02, mat('#263342', { roughness: .6 }), dw / 2, yy, .045, doorG, false);
  box(dw + .3, .14, .14, frameM, dx, dh + .07, d / 2 + .06, g, false); for (const sx of [-1, 1]) box(.14, dh, .14, frameM, dx + sx * (dw / 2 + .07), dh / 2, d / 2 + .06, g, false);
  box(dw + .5, .12, .6, mat('#8a867c'), dx, .06, d / 2 + .3, g);
  const doorW = v(cx + dx, y0, CMP.z + d / 2 + .05);
  return { g, doorG, doorway, chims, doorW, x0, x1, z0, z1, h, y0, cx };
})();
// the compound wall with its gate; the flagstaff outside; the gravel path down to the east landing
const COMPOUND = (() => {
  const xa = CMP.x - 14, xb = CMP.x + 13, za = CMP.z - 8, zb = CMP.z + 9.5, h = 1.6, t = .45, y0 = CMP.y, gx = HOUSE.doorW.x, gw = 1.7;
  const wall = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), m = box(l + t, h, t, whiteM, (x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); const cp = box(l + t + .1, .12, t + .12, mat('#b8b2a4'), (x0 + x1) / 2, y0 + h + .06, (z0 + z1) / 2); cp.rotation.y = m.rotation.y; };
  wall(xa, za, xb, za); wall(xa, za, xa, zb); wall(xb, za, xb, zb); wall(xa, zb, gx - gw / 2 - .3, zb); wall(gx + gw / 2 + .3, zb, xb, zb);
  for (const s of [-1, 1]) { box(.6, h + .5, .6, whiteM, gx + s * (gw / 2 + .3), y0 + (h + .5) / 2, zb); box(.72, .14, .72, mat('#b8b2a4'), gx + s * (gw / 2 + .3), y0 + h + .57, zb); }
  // the gate: two iron leaves, bars and rails, each on its hinge
  const leaves = [-1, 1].map(s => { const L = new THREE.Group(); L.position.set(gx + s * gw / 2, y0, zb); G.add(L); const lw = gw / 2 - .02;
    for (const yy of [.15, .75, 1.35]) box(lw, .05, .05, ironM, -s * lw / 2, yy, 0, L, true);
    for (let k = 0; k <= 6; k++) box(.03, 1.3, .03, ironM, -s * (k / 6) * lw, .78, 0, L, true);
    for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.035, .12, 6), ironM); sp.position.set(-s * (k + .5) / 6 * lw, 1.48, 0); L.add(sp); }
    return L; });
  const flag = new THREE.Group(); flag.position.set(gx + 7.5, groundH(gx + 7.5, zb + 4), zb + 4); G.add(flag);
  box(.6, .4, .6, whiteM, 0, .2, 0, flag); spar(v(0, .3, 0), v(0, 9.5, 0), .08, .05, flag, mat('#ece6d8', { roughness: .6 })); spar(v(-.8, 7.4, 0), v(.8, 7.4, 0), .04, .03, flag, mat('#ece6d8'));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 8), mat('#e8c45a', { metalness: .5, roughness: .4 })); ball.position.y = 9.55; flag.add(ball);
  const halyard = new THREE.Mesh(new THREE.BufferGeometry(), ropeM); halyard.frustumCulled = false; flag.add(halyard);
  const halyardSet = t => { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(v(.1 + Math.sin(t * 6 + u * 7) * .25 * u * (1 - u) * 2 + u * .3 * Math.sin(t * 2.3), 9.4 - u * 8.6, Math.cos(t * 5 + u * 5) * .2 * u * (1 - u) * 2)); } halyard.geometry.dispose(); halyard.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .012, 4, false); };
  return { leaves, flag, halyardSet, gx, zb, y0, xa, xb, za };
})();
const PATH = ribbon([[COMPOUND.gx, COMPOUND.zb + .6], [COMPOUND.gx + 2, COMPOUND.zb + 5], [16, 13], [30, 8], [42, -2], [50, -11], [STAIR.x0 + .6, STAIR.z]], 1.7, gravelM, .05);

// ---------- the east landing: steps cut in the rock rib down the cliff, an iron handrail, the concrete landing at the foot ----------
const LANDING = (() => {
  const geos = [], rise = .3, n = Math.round((STAIR.y0 - STAIR.y1) / rise), run = (STAIR.x1 - STAIR.x0) / n;
  for (let i = 0; i < n; i++) { const xx = STAIR.x0 + (i + .5) * run, yTop = STAIR.y0 - i * rise; const b = new THREE.BoxGeometry(run + .04, .5, STAIR.w); b.translate(xx, yTop - .25, STAIR.z); geos.push(b); }
  const steps = new THREE.Mesh(mergeGeometries(geos), stoneStepM); steps.castShadow = steps.receiveShadow = true; scene.add(steps);
  const rz = STAIR.z + STAIR.w / 2 + .05, pts = [];
  for (let xx = STAIR.x0; xx <= STAIR.x1 + .01; xx += 2) { const yy = stairY(xx); spar(v(xx, yy - .1, rz), v(xx, yy + 1.0, rz), .025, .025, scene, ironM); pts.push(v(xx, yy + 1.0, rz)); }
  const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, .03, 6, false), ironM); rail.castShadow = true; scene.add(rail);
  const pad = box(6, 9, 5.5, mat('#8a867e', { roughness: .95 }), STAIR.x1 + 3, STAIR.y1 - 4.5, STAIR.z, scene); pad.castShadow = pad.receiveShadow = true;
  for (const dz of [-2.2, 2.2]) { const bol = new THREE.Mesh(new THREE.CylinderGeometry(.14, .18, .5, 10), ironM); bol.position.set(STAIR.x1 + 5.4, STAIR.y1 + .25, STAIR.z + dz); scene.add(bol); }
  // the walker's feet on step k (0 = top): tread centre
  return { steps, n, run, rise, pt: k => v(STAIR.x0 + (Math.floor(k) + .5) * run + (k % 1) * run, STAIR.y0 - Math.floor(k) * rise, STAIR.z) };
})();
// ---------- the west landing: a shelf high on the west cliff with a crane, its railings bent and torn; the crevice above, empty ----------
const WESTL = (() => {
  const g = new THREE.Group(); scene.add(g);
  // the platform: a concrete slab built out from the cut in the cliff, on a rough buttress
  const sx0 = WEST.x - 5.0, sx1 = WEST.x + 3.0, sz0 = WEST.z - 3.6, sz1 = WEST.z + 3.6, sy = WEST.y;
  const slab = box(sx1 - sx0, .5, sz1 - sz0, mat('#8a867e', { roughness: .95 }), (sx0 + sx1) / 2, sy - .25, WEST.z, g); slab.castShadow = slab.receiveShadow = true;
  const pier = box(sx1 - sx0 - .6, sy - SEAY + 6, sz1 - sz0 - 1, stoneStepM, (sx0 + sx1) / 2 + .3, (sy + SEAY - 6) / 2 - .5, WEST.z, g); pier.material = new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 23, '#3a3836', ['#2a2826', '#4a4642', '#1e1c1a'], .35, 900, 18), [2, 4]), roughness: .95 });
  const cr = v(sx0 + 2.4, sy, WEST.z - 2.2);
  spar(cr, cr.clone().add(v(0, 4.2, 0)), .16, .12, g, ironM); spar(cr.clone().add(v(0, 1.0, 0)), cr.clone().add(v(-4.0, 3.8, .8)), .09, .06, g, ironM); rope(cr.clone().add(v(0, 4.1, 0)), cr.clone().add(v(-4.0, 3.8, .8)), .025, g, ironM);
  rope(cr.clone().add(v(-4.0, 3.8, .8)), cr.clone().add(v(-4.0, 1.4, .8)), .015, g, ironM);
  // railings along the slab's three open edges; on the sea edge the posts are bent outward and down, the rails buckled and snapped
  const edge = [];
  for (let k = 0; k <= 4; k++) edge.push([sx1 - .3 - k * (sx1 - sx0 - .6) / 4, sz0 + .2, 0]);
  for (let k = 1; k <= 6; k++) edge.push([sx0 + .2, sz0 + .2 + k * (sz1 - sz0 - .4) / 6, 1]);
  for (let k = 1; k <= 4; k++) edge.push([sx0 + .3 + k * (sx1 - sx0 - .6) / 4, sz1 - .2, 0]);
  const posts = [], tops = [], mids = [];
  edge.forEach(([px, pz, sea], i) => { const bend = sea ? .7 + .6 * hsh(i, 3) : (i === 4 || i === 11 ? .4 : 0), out = v(-1, 0, (hsh(i, 9) - .5) * .8).normalize();
    const p0 = v(px, sy, pz), pts = []; for (let k = 0; k <= 6; k++) { const u = k / 6; pts.push(p0.clone().add(out.clone().multiplyScalar(bend * u * u * 1.4)).add(v(0, 1.1 * u - bend * u * u * .6, 0))); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, .045, 6, false), ironM); m.castShadow = true; g.add(m); posts.push(pts); tops.push(pts[6]); mids.push(pts[3]); });
  for (const rp of [tops, mids]) for (const [a, b] of [[0, 5], [6, 8], [9, 14]]) { const pp = rp.slice(a, b + 1).map((p, k) => p.clone().add(v(0, a === 6 ? 0 : Math.sin(k * 2.1 + a) * .1, 0))); if (pp.length < 2) continue; const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pp), 40, .035, 6, false), ironM); m.castShadow = true; g.add(m); }
  // a torn-off rail end hanging down the slab's face
  { const a = tops[9], pts = [a.clone(), a.clone().add(v(-.3, -.6, .1)), a.clone().add(v(-.4, -1.6, .3)), a.clone().add(v(-.35, -2.4, .2))]; const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, .035, 6, false), ironM); g.add(m); }
  // the crevice on the cliff face 110 ft (34 m) above the sea: a dark slot in the rock where the box was wedged
  const cz = WEST.z + 7, cy = SEAY + 34; let cx = WEST.x + 9; for (let xx = WEST.x - 8; xx < WEST.x + 14; xx += .05) if (groundH(xx, cz) > cy) { cx = xx; break; }
  const slotC = (() => { const c = P.cv(256, 256), q = c.getContext('2d'); const sh = P.cutPoly([[40, 60], [210, 50], [230, 200], [30, 210]], 5, 3, 6); q.fillStyle = '#0c0b0a'; P.path(q, sh); q.fill(); q.strokeStyle = 'rgba(160,150,140,.5)'; q.lineWidth = 6; q.stroke(); return c; })();
  const crev = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.6), new THREE.MeshStandardMaterial({ map: tex(slotC), transparent: true, alphaTest: .1, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
  crev.position.set(cx - .3, cy, cz); crev.lookAt(cx - 10, cy, cz); g.add(crev);
  return { g, crev, crane: cr, posts, cliffX: cx, cy, cz, slab: { x0: sx0, x1: sx1, z0: sz0, z1: sz1, y: sy } };
})();

// ---------- the ship that comes to the island, and the views ----------
const SHIP = makeSteamer({ name: String(E.opts.ship_name || 'HESPERUS').toUpperCase(), hull: '#16181a', bottom: '#6a2a1e', house: '#efe8d8', funnel: '#d4a85a', stripe: '#d9b04a', seed: 11 }); G.add(SHIP.G);
const heading = (Gr, dx, dz) => { Gr.rotation.y = Math.atan2(dx, dz); };
const d = HOUSE.doorW, gx = COMPOUND.gx, zb = COMPOUND.zb, fl = COMPOUND.flag.position, s = WESTL.slab;
const shipAt = (t, x, z, hx, hz, k = 1, lit = 0, wh = -1) => { SHIP.G.visible = true; SHIP.G.position.set(x, SEAY, z); heading(SHIP.G, hx, hz); SHIP.float(t, { pitch: k, roll: k }); SHIP.lights(lit); SHIP.fx(t, .8, wh); };
// a view: desc (for the director), mood, cam(u) → [pos, target, fov] (u runs 0 → 1 over the shot), spots where people stand
// ([x, z] on the ground, or [x, y, z]), a path for walking or running, the sea's state, and frame(t, u, sh) for the set's own motion
const views = {
  door_night: { desc: 'Night, storm: the lit doorway of the keepers\' house, up to 3 people standing at the door in lantern light. Good for a hook.', mood: 'storm', rain: 1, lit: true,
    cam: u => [v(d.x + lerp(1.3, .9, u), d.y + 1.55, lerp(9.0, 8.2, u)), v(d.x - .1, d.y + 1.25, 4.0), 42], spots: { a: [d.x - .1, 4.55], b: [d.x - .78, 4.15], c: [d.x + .62, 4.2] }, handheld: 1.2,
    frame(t) { HOUSE.doorway.material.emissiveIntensity = 1.4; HOUSE.doorG.rotation.y = .9; } },
  island_aerial: { desc: 'High over the whole island in a black storm, the lighthouse and house small on top, surf all round.', mood: 'storm', rain: .6,
    cam: u => [v(lerp(95, 80, u), lerp(70, 64, u), lerp(110, 120, u)), v(-6, -8, 0), 40] },
  island_far: { desc: 'From the sea: the whole island black against the storm, telephoto. Good under theory cards or a map.', mood: 'storm', rain: .5,
    cam: u => [v(lerp(140, 130, u), -28, lerp(90, 84, u)), v(-6, 0, 0), 36], bob: .4 },
  island_dusk: { desc: 'Dusk: the lighthouse burning over an empty sea, the island small. Good for "never found" endings.', mood: 'dusk', lit: true,
    cam: u => [v(lerp(110, 130, u), lerp(-22, -18, u), lerp(150, 175, u)), v(-8, 4, 0), 34] },
  station_far: { desc: 'Telephoto from the sea: the lighthouse and the house on the clifftop, silent.', mood: 'grey',
    cam: u => [v(150, -6, 40), v(-6, lerp(15, 16, u), 0), lerp(13, 11.5, u)] },
  ship_passing_night: { desc: 'Night: a steamer with lit portholes steams past, the island dark beyond it.', mood: 'storm', rain: .5, bob: .6,
    cam: u => [v(lerp(14, 8, u), -36.2, 205), v(lerp(2, -2, u), -24, 60), 46], frame(t, u) { shipAt(t, lerp(30, 6, u), 168, -1, 0, .6, 1); } },
  ship_storm: { desc: 'A steamer slamming into huge grey waves, spray bursting over the bow. Good for "storms kept them away".', mood: 'grey', rain: .8, sea: { amp: 2.6, foam: 1.4 }, bob: 1.2,
    cam: u => [v(318, -35.5, 318), v(298, -33, 303), 44], frame(t) { shipAt(t, 300, 300, .3, 1, 1.4); } },
  ship_arrives: { desc: 'A steamer off the island by day, smoke from her funnel (she can blow her whistle).', mood: 'grey', rain: .25, bob: .4,
    cam: u => [v(lerp(186, 182, u), -33.5, lerp(42, 40, u)), v(148, -30, 4), 40], frame(t, u, sh) { shipAt(t, 150, 5, 25, -40, .5, 0, sh.whistle != null ? t - sh.whistle : -1); } },
  flare: { desc: 'A red distress flare climbs from the ship over the cliffs and bursts.', mood: 'grey', rain: .2, bob: .35,
    cam: u => [v(176, -37, 30), v(lerp(135, 120, u), lerp(-22, -8, u), 0), 48], frame(t, u, sh) { shipAt(t, 150, 5, 25, -40, .5); FLARE.g.userData.lk = 1; FLARE.set((t - sh.t0 - .05) / 1.1, G.localToWorld(v(147, -34, 6)), G.localToWorld(v(105, 18, -6))); } },
  flagstaff: { desc: 'Close on the bare flagstaff against the clouds, its rope whipping in the wind.', mood: 'grey', rain: .3,
    cam: u => [v(fl.x + 2.6, fl.y + .8, fl.z + 3.6), v(fl.x - .2, fl.y + lerp(7.2, 8.2, u), fl.z), 46], frame(t) { COMPOUND.halyardSet(t); } },
  cliff_stair: { desc: 'One person climbing the steep stair cut in the cliff, the sea far below.', mood: 'grey', rain: .3,
    cam: u => { const p = LANDING.pt(lerp(44, 34, u)); return [v(p.x + 3.4, p.y + 1.6, STAIR.z + 6.8), v(p.x - 1.2, p.y + 1.6, STAIR.z), 46]; },
    path: u => { const p = LANDING.pt(lerp(44, 34, u)); return [p.x, p.y - .02, STAIR.z - .1]; } },
  gate: { desc: 'At the iron gate of the compound wall, the dark house beyond. One person stands at the gate.', mood: 'grey', rain: .2,
    cam: u => [v(gx + lerp(2.9, 2.6, u), CMP.y + 1.6, zb + lerp(5.4, 5.0, u)), v(gx - .2, CMP.y + 1.3, zb), 42], spots: { a: [gx + .55, zb + 1.0], b: [gx + 1.3, zb + 1.4] }, frame(t, u, sh) { if (sh.props?.gate_open) COMPOUND.leaves[1].rotation.y = -u * .5; } },
  house_door: { desc: 'At the house\'s front door by day, one or two people knocking or waiting.', mood: 'grey', rain: .15,
    cam: u => [v(d.x + lerp(2.4, 2.1, u), d.y + 1.55, d.z + lerp(4.4, 3.9, u)), v(d.x - .1, d.y + 1.2, d.z), 42], spots: { a: [d.x + .85, d.z + .85], b: [d.x + 1.6, d.z + 1.3] }, frame(t, u, sh) { if (sh.props?.door_open) HOUSE.doorG.rotation.y = u * .25; } },
  storm_run: { desc: 'Night storm outside the lit house: one person running through the rain past the windows.', mood: 'storm', rain: 1.2, wind: .7, lit: true,
    cam: u => { const gy = groundH(-4, 11); return [v(lerp(1.6, .6, u), gy + 1.35, 16.5), v(lerp(-4.2, -6.2, u), gy + 1.9, 8.5), 46]; }, path: u => [lerp(-3.2, -7.6, u), null, lerp(10.3, 11.0, u)] },
  west_landing: { desc: 'From the sea: the wrecked concrete landing with its crane high on the west cliff, the surf below.', mood: 'grey', rain: .2, sea: { amp: 1.6, foam: 1.2 }, bob: .3,
    cam: u => [v(lerp(-140, -134, u), lerp(-12, -13, u), lerp(46, 42, u)), v(WEST.x - 2, -25, WEST.z), 40] },
  railings: { desc: 'Close along the landing\'s iron railings, bent and torn as if by a huge force, the sea far below.', mood: 'grey', rain: .2, sea: { amp: 1.6, foam: 1.2 },
    cam: u => [v(s.x0 - 2.3, s.y + 1.7, lerp(s.z0 + 1.0, s.z0 + 2.4, u)), v(s.x0 + .3, s.y + .5, lerp(s.z0 + 3.2, s.z0 + 4.6, u)), 46] },
  cliff_face: { desc: 'The camera rises up the sheer west cliff from the sea to an empty crevice high above. Good with a height counter.', mood: 'grey', rain: .2, sea: { amp: 1.6, foam: 1.2 },
    cam: u => [v(-118, lerp(-30, -18, u), 36), v(lerp(-80, -73, u), lerp(-28, -14, u), lerp(8, 12, u)), 42] },
  cliff_wave: { desc: 'From the sea, the west cliff and its landing: good under a giant paper wave or a "freak wave" line.', mood: 'grey', rain: .3, sea: { amp: 2.0, foam: 1.3 }, bob: .5,
    cam: u => [v(-150, -32, 46), v(-82, -20, 7), 40] },
};
return { group: G, views, ground: groundH, seaY: SEAY,
  // the set's state each frame, before the view's own frame(): lights off, ship hidden, doors shut
  reset(t, sh) { LH.on(0, 0); windowsGlow(0); HOUSE.doorway.material.emissiveIntensity = 0; HOUSE.doorG.rotation.y = 0; COMPOUND.leaves.forEach(l => l.rotation.y = 0); SHIP.hide(); FLARE.set(0); SURF.set(t, 1); },
  lights(t, on, view) { if (on) { LH.on(1, t, view === 'island_dusk' ? .7 : .9); windowsGlow(1); } },
  // where a wave crest or a ruler lands, for overlays that point at the set
  marks: { crevice: v(WESTL.cliffX - .3, WESTL.cy, WESTL.cz), sea_below_crevice: v(WESTL.cliffX - 4, SEAY, WESTL.cz), landing: v(s.x0, s.y, WEST.z) } };
}
