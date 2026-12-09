// ---------- the sea: one big plane, a Gerstner swell on the GPU, the same sum on the CPU for anything that floats ----------
export const SEA = { amp: 1, speed: .85, t: 0 };
const WAVES = [[.35, .62, 38, .55], [1.15, .34, 22, .5], [-.55, .24, 13.5, .45], [2.3, .12, 7.8, .4], [-1.8, .07, 4.8, .3]];
const WV = WAVES.map(([a, A, L, Q]) => { const k = TAU / L; return { dx: Math.cos(a), dz: Math.sin(a), A, k, om: Math.sqrt(9.8 * k), Q }; });
const AMP_SUM = WV.reduce((s, w) => s + w.A, 0);
export function seaH(x, z, t = SEA.t) { let y = 0; for (const w of WV) y += w.A * SEA.amp * Math.sin(w.k * (w.dx * x + w.dz * z) - w.om * SEA.speed * t); return y; }
// the slope of the sea at a point: d(height)/dx, d(height)/dz (for pitching and rolling)
export function seaSlope(x, z, t = SEA.t) { let gx = 0, gz = 0; for (const w of WV) { const c = Math.cos(w.k * (w.dx * x + w.dz * z) - w.om * SEA.speed * t) * w.A * SEA.amp * w.k; gx += c * w.dx; gz += c * w.dz; } return [gx, gz]; }
const seaU = { uT: { value: 0 }, uAmp: { value: 1 }, uOff: { value: new THREE.Vector3() }, uW: { value: WV.map(w => new THREE.Vector4(w.dx, w.dz, w.A, w.k)) }, uW2: { value: WV.map(w => new THREE.Vector2(w.om, w.Q)) }, uAmpSum: { value: AMP_SUM }, uFoam: { value: 1 }, uDeep: { value: new THREE.Color('#0e2226') } };
export const seaM = new THREE.MeshPhysicalMaterial({ color: '#2a4a4c', roughness: .16, metalness: 0, clearcoat: .4, clearcoatRoughness: .3, envMapIntensity: 1 });
seaM.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, seaU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
    uniform float uT, uAmp; uniform vec3 uOff; uniform vec4 uW[5]; uniform vec2 uW2[5]; varying float vH; varying vec3 vSeaP;`)
    .replace('#include <beginnormal_vertex>', `vec3 seaD = vec3(0.); vec3 objectNormal = vec3(0., 1., 0.);
      { vec3 wp = position + uOff;
        for (int i = 0; i < 5; i++) { vec2 D = uW[i].xy; float A = uW[i].z * uAmp, k = uW[i].w, f = k * dot(D, wp.xz) - uW2[i].x * uT, Q = uW2[i].y, c = cos(f), s = sin(f);
          seaD.x += Q * A * D.x * c; seaD.z += Q * A * D.y * c; seaD.y += A * s;
          objectNormal.x -= D.x * k * A * c; objectNormal.z -= D.y * k * A * c; objectNormal.y -= Q * k * A * s; }
        objectNormal = normalize(objectNormal); vH = seaD.y; vSeaP = wp + seaD; }`)
    .replace('#include <begin_vertex>', 'vec3 transformed = position + seaD;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    uniform float uAmp, uAmpSum, uFoam, uT; uniform vec3 uDeep; varying float vH; varying vec3 vSeaP;
    float sh1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float sn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sh1(i), sh1(i + vec2(1, 0)), f.x), mix(sh1(i + vec2(0, 1)), sh1(i + vec2(1, 1)), f.x), f.y); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      { float hn = vH / max(uAmpSum * uAmp, .01);
        diffuseColor.rgb = mix(uDeep, diffuseColor.rgb, smoothstep(-.7, .6, hn));            // troughs deep and dark, crests lit through
        float n = sn(vSeaP.xz * .45 + uT * .05) * .6 + sn(vSeaP.xz * 1.7 - uT * .08) * .4;
        float foam = smoothstep(.42, .9, hn + (n - .5) * .5) * uFoam;                        // white caps on the crests, broken by noise
        float streak = smoothstep(.72, .95, sn(vec2(vSeaP.x * .25, vSeaP.z * 1.6))) * .25 * uFoam;   // wind streaks
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .88), clamp(foam * .85 + streak * smoothstep(-.2, .4, hn), 0., 1.)); }`)
    .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      { vec2 q = vSeaP.xz; float e = .3; float a = sn(q * 2.1 + uT * .4), b = sn(q * 2.1 + vec2(e, 0.) + uT * .4), c2 = sn(q * 2.1 + vec2(0., e) + uT * .4);
        normal = normalize(normal + (viewMatrix * vec4(a - b, 0., a - c2, 0.)).xyz * .6); }`);
};
const seaG = new THREE.PlaneGeometry(460, 460, 320, 320); seaG.rotateX(-Math.PI / 2);
export const SEAMESH = new THREE.Mesh(seaG, seaM); SEAMESH.frustumCulled = false; SEAMESH.receiveShadow = true; scene.add(SEAMESH);
export function seaSet(t, o = {}) {
  SEA.t = t; SEA.amp = o.amp ?? 1; SEAMESH.visible = o.on ?? true;
  seaU.uT.value = t * SEA.speed; seaU.uAmp.value = SEA.amp; seaU.uFoam.value = o.foam ?? 1;
  // the plane follows the camera in whole grid steps, so the swell never slides
  const step = 460 / 320, cx = Math.round(camera.position.x / step) * step, cz = Math.round((camera.position.z - 120 * Math.sign(1)) / step) * step;
  SEAMESH.position.set(cx, 0, cz); seaU.uOff.value.set(cx, 0, cz);
}

// ---------- the ships: a brigantine built from cross-sections (stern s=0 .. bow s=1), deck, bulwarks, deckhouses, masts, sails, rigging ----------
function hullPaintC(o) {   // the girth texture: v 0 = rail cap .. .5 = waterline .. 1 = keel; u = along the hull (planks)
  const w = 1024, h = 512, c = P.cv(w, h), x = c.getContext('2d'), R = mulberry(o.seed || 3);
  const band = (v0, v1, col) => { x.fillStyle = col; x.fillRect(0, v0 * h, w, (v1 - v0) * h + 1); };
  band(0, .045, o.rail || '#6a4a2e'); band(.045, .5, o.hull || '#1c1a1a'); band(.5, 1, o.bottom || '#8a3324');
  band(.12, .145, o.stripe || '#efe6d0'); band(.49, .51, '#efe6d0');
  for (let r = 0; r < 26; r++) { const y = .05 * h + r * h * .036; x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.05)'; x.beginPath(); x.moveTo(0, y + 2); x.lineTo(w, y + 2); x.stroke();
    for (let k = 0; k < 4; k++) { const bx = (R() * w) | 0; x.strokeStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.moveTo(bx, y); x.lineTo(bx, y + h * .036); x.stroke(); } }
  for (let i = 0; i < 220; i++) { x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,250,235'},${R() * .07})`; x.beginPath(); x.ellipse(R() * w, R() * h, 6 + R() * 40, 2 + R() * 6, 0, 0, TAU); x.fill(); }
  // weathering: salt streaks running down from the scuppers, rust weeping from the chain plates
  for (let i = 0; i < 40; i++) { const sx = R() * w, l = 20 + R() * 90, g = x.createLinearGradient(0, .05 * h, 0, .05 * h + l); g.addColorStop(0, o.dirty || 'rgba(200,190,170,.35)'); g.addColorStop(1, 'rgba(200,190,170,0)'); x.fillStyle = g; x.fillRect(sx, .05 * h, 2 + R() * 3, l); }
  // copper sheathing seams below the waterline
  x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1.5; for (let i = 0; i < w; i += 22) for (let r = 0; r < 8; r++) { const y = .52 * h + r * 30; x.strokeRect(i + (r % 2) * 11, y, 22, 30); }
  grainLite(x, w, h, o.seed || 3); return c;
}
function deckC(seed) { const c = plankTex('#a8865a', seed, 22); const x = c.getContext('2d'), R = mulberry(seed + 5); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(60,40,20,${R() * .12})`; x.beginPath(); x.ellipse(R() * 512, R() * 512, 10 + R() * 40, 30 + R() * 80, 0, 0, TAU); x.fill(); } return c; }
function sailC(o = {}) {   // canvas cloth: vertical panels, a bolt rope, reef points, patches; torn: ragged holes and a missing corner
  const w = 512, h = 512, c = P.cv(w, h), x = c.getContext('2d'), R = mulberry(o.seed || 7);
  const base = o.col || '#e6dcc4';
  const edge = []; const N = 40; for (let i = 0; i <= N; i++) edge.push([8 + i / N * (w - 16), 8 + (R() - .5) * 4]); for (let i = 0; i <= N; i++) edge.push([w - 8 + (R() - .5) * 4, 8 + i / N * (h - 16)]); for (let i = N; i >= 0; i--) edge.push([8 + i / N * (w - 16), h - 8 + (R() - .5) * 4]); for (let i = N; i >= 0; i--) edge.push([8 + (R() - .5) * 4, 8 + i / N * (h - 16)]);
  P.card(x, edge, base, { lw: 6 });
  x.save(); P.path(x, edge); x.clip();
  for (let i = 0; i < 9; i++) { const px = i * w / 9; x.fillStyle = `rgba(${R() < .5 ? '120,100,70' : '255,250,235'},${.04 + R() * .05})`; x.fillRect(px, 0, w / 9, h); x.strokeStyle = 'rgba(110,90,60,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, h); x.stroke(); }
  for (const ry of o.reefs || [.22, .34]) { x.fillStyle = 'rgba(110,90,60,.35)'; x.fillRect(0, ry * h - 1, w, 2); for (let i = 0; i < 16; i++) { x.fillStyle = '#efe8d6'; x.fillRect(16 + i * 31, ry * h - 8, 3, 16); } }
  for (let i = 0; i < 3; i++) { const px = R() * w * .8, py = R() * h * .8; P.card(x, P.cutPoly([[px, py], [px + 40 + R() * 40, py], [px + 40 + R() * 40, py + 30 + R() * 40], [px, py + 30 + R() * 40]], (o.seed || 7) + i, 2, 1), '#d8ccb0', { lw: 2 }); }
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(70,60,40,.22)'); x.fillStyle = g; x.fillRect(0, 0, w, h);   // grime at the foot
  x.restore();
  if (o.torn) {   // rips: jagged holes cut out, a ragged lower edge, a corner gone
    x.globalCompositeOperation = 'destination-out';
    const rip = (cx, cy, rx, ry) => { x.beginPath(); for (let k = 0; k <= 22; k++) { const a = k / 22 * TAU, rr = .55 + R() * .6; k ? x.lineTo(cx + Math.cos(a) * rx * rr, cy + Math.sin(a) * ry * rr) : x.moveTo(cx + Math.cos(a) * rx * rr, cy + Math.sin(a) * ry * rr); } x.fill(); };
    rip(w * .62, h * .45, 70, 110); rip(w * .3, h * .7, 50, 40); rip(w * .82, h * .82, 90, 70);
    x.beginPath(); x.moveTo(w, h * .55); for (let k = 0; k <= 12; k++) x.lineTo(w - k * w * .045 - R() * 10, h * .55 + k * h * .04 + R() * 14); x.lineTo(w, h); x.fill();
    x.beginPath(); x.moveTo(0, h); for (let k = 0; k <= 30; k++) x.lineTo(k / 30 * w, h - 20 - R() * 60); x.lineTo(w, h); x.fill();
    x.globalCompositeOperation = 'source-over';
  }
  grainLite(x, w, h, o.seed || 7); return c;
}
const ropeM = mat('#2a2218', { roughness: .8 }), mastM = mat('#8a6a42', { roughness: .7 }), blackM = mat('#1e1a18', { roughness: .6 }), whiteM = mat('#e8e0cc', { roughness: .8 }), brassM = mat('#c9a35a', { metalness: .8, roughness: .3 });
function rope(a, b, r, parent, m = ropeM) { const d = b.clone().sub(a), l = d.length(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 5, 1, true), m); c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize()); parent.add(c); return c; }
function spar(a, b, r0, r1, parent, m = mastM) { const d = b.clone().sub(a), l = d.length(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, l, 12), m); c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize()); c.castShadow = true; parent.add(c); return c; }
// a sail: a patch between four corners (a triangle repeats a corner), billowed along `wind` each frame
const SAILS = [];
function sail(parent, a, b, c, d, o = {}) {
  const NU = 16, NV = 16, g = new THREE.PlaneGeometry(1, 1, NU, NV), base = [];
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const u = pos.getX(i) + .5, vv = .5 - pos.getY(i); const top = a.clone().lerp(b, u), bot = d.clone().lerp(c, u), p = top.lerp(bot, vv); base.push([p, u, vv]); pos.setXYZ(i, p.x, p.y, p.z); }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex(sailC(o)), side: THREE.DoubleSide, alphaTest: .5, roughness: .95 }));
  m.castShadow = true; m.receiveShadow = true; parent.add(m);
  const S = { m, base, wind: o.wind || v(0, 0, 1), depth: o.depth ?? 1.2, flap: o.flap ?? .1, seed: SAILS.length * 2.3, set: 1, furl: 0 };
  SAILS.push(S); return S;
}
function sailsSet(t, list) {
  for (const S of list) {
    const pos = S.m.geometry.attributes.position, w = S.wind;
    for (let i = 0; i < pos.count; i++) {
      const [p, u, vv] = S.base[i], bell = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, vv * 1.15));
      const fl = S.flap * (Math.sin(t * 7.3 + u * 6 + vv * 4 + S.seed) + .6 * Math.sin(t * 13.1 - u * 9 + vv * 7 + S.seed * 2)) * (.3 + vv);
      const k = S.depth * bell * S.set + fl;
      pos.setXYZ(i, p.x + w.x * k, p.y + w.y * k - S.furl * vv * (p.y - (S.base[0][0].y)) * 0, p.z + w.z * k);
    }
    pos.needsUpdate = true; S.m.geometry.computeVertexNormals();
  }
}
// the hull geometry: outer skin (DoubleSide), inner bulwark, rail cap and deck, sharing the same sections
function hullParts(L, B, D, o = {}) {
  const NS = 56, NG = 26, keel = -(o.draft ?? 2.6), bul = o.bulwark ?? .95;
  const half = s => { const bow = s > .5 ? Math.pow(Math.max(0, Math.cos((s - .5) / .5 * Math.PI / 2)), .75) : 1; const stern = s < .14 ? .74 + .26 * Math.sin(s / .14 * Math.PI / 2) : 1; return Math.max(.04, B / 2 * bow * stern); };
  const deckY = s => D + .62 * Math.pow(Math.abs(2 * s - 1), 2.2) * (s > .5 ? 1.25 : .9);
  const shapeX = (s, q) => { const e = lerp(2.6, 1.25, Math.min(1, Math.max(0, (s - .55) / .45))); return 1 - Math.pow(1 - q, e); };
  const top = s => deckY(s) + bul;
  const P3 = (s, q, side) => { const tp = top(s), y = keel + (tp - keel) * q; return v(side * half(s) * shapeX(s, q), y, (s - .5) * L); };
  // outer skin
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= NS; i++) { const s = i / NS, tp = top(s);
    for (let j = 0; j <= NG; j++) { const g = j / NG, side = g < .5 ? -1 : 1, q = Math.abs(g - .5) * 2, p = P3(s, q, side); pos.push(p.x, p.y, p.z);
      const vv = p.y > 0 ? .5 * (tp - p.y) / tp : .5 + .5 * (-p.y) / (-keel); uv.push(s * L / 8, 1 - vv); } }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NG; j++) { const a = i * (NG + 1) + j, b = a + NG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const outer = new THREE.BufferGeometry(); outer.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); outer.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); outer.setIndex(idx); outer.computeVertexNormals();
  // the transom (flat stern face), a fan of the s=0 ring
  const tpos = [P3(0, .5, 0).setY((keel + top(0)) / 2).setX(0)], tuv = [[.5, .5]], tidx = [];
  for (let j = 0; j <= NG; j++) { const g = j / NG, side = g < .5 ? -1 : 1, q = Math.abs(g - .5) * 2, p = P3(0, q, side); tpos.push(p); tuv.push([.5 + p.x / B, (p.y - keel) / (top(0) - keel)]); if (j) tidx.push(0, j + 1, j); }
  const transom = new THREE.BufferGeometry(); transom.setFromPoints(tpos); transom.setAttribute('uv', new THREE.Float32BufferAttribute(tuv.flat(), 2)); transom.setIndex(tidx); transom.computeVertexNormals();
  // inner bulwark, rail cap, deck
  const ip = [], iu = [], ii = [], rp = [], ru = [], dp = [], du = [];
  for (let i = 0; i <= NS; i++) { const s = i / NS, dy = deckY(s), tp = top(s), qd = (dy - keel) / (tp - keel), hw = half(s);
    const xd = hw * shapeX(s, qd) - .1, xt = hw - .1, z = (s - .5) * L;
    for (const side of [-1, 1]) { ip.push(side * xd, dy, z, side * xt, tp, z); iu.push(s * L / 6, 0, s * L / 6, 1); rp.push(side * xt, tp, z, side * (hw + .03), tp + .02, z); ru.push(s * L / 6, 0, s * L / 6, 1); }
    dp.push(-xd, dy, z, xd, dy, z); du.push(0, s * L / 5, 1.6, s * L / 5); }
  const strips = (p, u, stride, pairOff) => { const g = new THREE.BufferGeometry(), id = []; for (let i = 0; i < NS; i++) for (let k = 0; k < stride; k++) { const a = (i * stride + k) * 2, b = ((i + 1) * stride + k) * 2; id.push(a, b, a + 1, b, b + 1, a + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals(); return g; };
  return { outer, transom, inner: strips(ip, iu, 2), rail: strips(rp, ru, 2), deck: strips(dp, du, 1), half, deckY, top, L, B, keel };
}
function nameC(name, port, w = 1024, h = 256, col = '#e8c45a', bg = null) { const c = P.cv(w, h), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.font = `${h * .42}px "Lilita One"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(name, w / 2, h * .38); if (port) { x.font = `${h * .2}px "Lilita One"`; x.fillText(port, w / 2, h * .76); } return c; }
// the whole ship. o: { hull, stripe, bottom, rail, seed, name, port, set: 'ghost' | 'full' }
export function makeShip(o = {}) {
  const G = new THREE.Group(), body = new THREE.Group(); G.add(body);   // G sits on the sea; body rolls and pitches
  const L = o.L || 31, B = o.B || 7.8, D = o.D || 1.7, H = hullParts(L, B, D, o);
  const hullM = new THREE.MeshStandardMaterial({ map: tex(hullPaintC(o)), roughness: .75, side: THREE.DoubleSide });
  const outer = new THREE.Mesh(H.outer, hullM); outer.castShadow = true; outer.receiveShadow = true; body.add(outer);
  const trC = (() => { const c = P.cv(1024, 512), x = c.getContext('2d'); x.fillStyle = o.hull || '#1c1a1a'; x.fillRect(0, 0, 1024, 512); x.fillStyle = o.bottom || '#8a3324'; x.fillRect(0, 300, 1024, 212); x.fillStyle = o.stripe || '#efe6d0'; x.fillRect(0, 60, 1024, 14);
    // stern windows and the carved name board
    for (const wx of [330, 694]) { P.card(x, P.cutPoly([[wx - 52, 92], [wx + 52, 92], [wx + 52, 168], [wx - 52, 168]], wx, 2, 1), '#e8dcc0', { lw: 4 }); x.fillStyle = '#2a3442'; x.fillRect(wx - 42, 100, 84, 60); }
    x.font = '74px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#e8c45a'; x.fillText(o.name || 'MARY CELESTE', 512, 222); x.font = '40px "Lilita One"'; x.fillText(o.port || 'NEW YORK', 512, 272); grainLite(x, 1024, 512, 4); return c; })();
  const transom = new THREE.Mesh(H.transom, new THREE.MeshStandardMaterial({ map: tex(trC), roughness: .75, side: THREE.DoubleSide })); body.add(transom);
  const inM = new THREE.MeshStandardMaterial({ map: tex(plankTex(o.inner || '#d8ceb4', (o.seed || 3) + 40, 10)), roughness: .85, side: THREE.DoubleSide });
  const inner = new THREE.Mesh(H.inner, inM); inner.receiveShadow = true; body.add(inner);
  const rail = new THREE.Mesh(H.rail, new THREE.MeshStandardMaterial({ color: o.rail || '#6a4a2e', roughness: .6, side: THREE.DoubleSide })); body.add(rail);
  const deckM = new THREE.MeshStandardMaterial({ map: tex(deckC((o.seed || 3) + 9)), roughness: .85, side: THREE.DoubleSide }); deckM.map.wrapS = deckM.map.wrapT = THREE.RepeatWrapping;
  const deck = new THREE.Mesh(H.deck, deckM); deck.receiveShadow = true; body.add(deck);
  const zs = s => (s - .5) * L, dyz = z => H.deckY(z / L + .5);
  // bow name boards
  for (const side of [-1, 1]) { const s = .86, z = zs(s), nb = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .5), new THREE.MeshStandardMaterial({ map: tex(nameC(o.name || 'MARY CELESTE', null, 1024, 200)), transparent: true, roughness: .6, depthWrite: false })); nb.position.set(side * (H.half(s) + .06), H.deckY(s) + .45, z); nb.rotation.y = side * Math.PI / 2 + side * -.28; body.add(nb); }
  // deckhouses: the after cabin (with skylight and companion) and the forward house (galley and crew)
  const houseC = (w, h, win, seed) => { const S = 100, c = P.cv(w * S, h * S), x = c.getContext('2d'); x.fillStyle = o.house || '#e6dcc6'; x.fillRect(0, 0, w * S, h * S); for (let i = 0; i < w * S; i += 18) { x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(i, 0, 2, h * S); } x.fillStyle = o.houseTrim || '#4a3a2a'; x.fillRect(0, 0, w * S, 12); x.fillRect(0, h * S - 14, w * S, 14);
    for (let k = 0; k < win; k++) { const cx = (k + .5) * w * S / win; P.card(x, P.cutPoly([[cx - 22, h * S * .3], [cx + 22, h * S * .3], [cx + 22, h * S * .62], [cx - 22, h * S * .62]], seed + k, 2, 1), '#3a2a1e', { lw: 3 }); x.fillStyle = '#2a3440'; x.fillRect(cx - 15, h * S * .3 + 7, 30, h * S * .32 - 14); }
    grainLite(x, w * S, h * S, seed); return c; };
  const house = (z0, z1, w, h, seed) => { const yb = dyz((z0 + z1) / 2), sideM = new THREE.MeshStandardMaterial({ map: tex(houseC(Math.abs(z1 - z0), h, 3, seed)), roughness: .85 }), endM = new THREE.MeshStandardMaterial({ map: tex(houseC(w, h, 1, seed + 9)), roughness: .85 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, Math.abs(z1 - z0)), [sideM, sideM, mat('#7a6a52'), mat('#7a6a52'), endM, endM]); b.position.set(0, yb + h / 2, (z0 + z1) / 2); b.castShadow = true; b.receiveShadow = true; body.add(b);
    box(w + .25, .1, Math.abs(z1 - z0) + .25, mat('#5a4a36'), 0, yb + h + .05, (z0 + z1) / 2, body); return b; };
  const cabin = house(-13.6, -9.4, 4.6, 1.5, 61); house(2.2, 5.4, 3.4, 1.7, 71);
  { const yb = dyz(-11.5) + 1.6; const sk = box(1.2, .45, 1.6, mat('#6a4a2e'), 0, yb + .22, -11.2, body); const gl = box(1.0, .05, 1.4, mat('#9ab0b8', { roughness: .15, metalness: .2 }), 0, yb + .47, -11.2, body, false); }
  // hatches, the lifeboat chocks (empty in the ghost ship), the pumps, the windlass at the bow, the capstan
  const hatch = (z, w, l) => { const yb = dyz(z); box(w + .2, .35, l + .2, mat('#5a4430'), 0, yb + .17, z, body); box(w, .08, l, new THREE.MeshStandardMaterial({ map: tex(plankTex('#8a6a46', 77, 6)), roughness: .9 }), 0, yb + .38, z, body); };
  hatch(.6, 2.4, 2.6); hatch(6.6, 1.6, 1.4);
  const chocks = new THREE.Group(); body.add(chocks); for (const z of [-7.9, -6.3]) { const yb = dyz(z); box(1.8, .28, .25, mat('#6a5038'), 0, yb + .14, z, chocks); for (const s of [-1, 1]) box(.25, .45, .25, mat('#6a5038'), s * .8, yb + .3, z, chocks); }
  const boat = makeBoat({ seed: (o.seed || 3) + 5 }); boat.G.position.set(0, dyz(-7.1) + .42, -7.1); body.add(boat.G);   // the yawl in her chocks (hidden on the ghost ship)
  for (const s of [-1, 1]) { const yb = dyz(-1.8); spar(v(s * .7, yb, -1.8), v(s * .7, yb + 1.0, -1.8), .07, .07, body, blackM); const hd = box(.5, .12, .12, blackM, s * .7, yb + 1.05, -1.8, body); }
  { const yb = dyz(13); const wl = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 2.2, 12), mat('#5a4430')); wl.rotation.z = Math.PI / 2; wl.position.set(0, yb + .5, 12.6); wl.castShadow = true; body.add(wl); for (const s of [-1, 1]) box(.2, 1, .5, mat('#4a3826'), s * 1.2, yb + .5, 12.6, body); }
  // the wheel at the stern, on its box, facing forward; and the binnacle
  const wheel = new THREE.Group(); { const yb = dyz(-14.4); box(.5, .9, .5, mat('#5a4430'), 0, yb + .45, -14.6, body); wheel.position.set(0, yb + 1.15, -14.3); body.add(wheel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.5, .04, 8, 32), mat('#7a5a36', { roughness: .5 })); wheel.add(rim); const hub = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .14, 12), brassM); hub.rotation.x = Math.PI / 2; wheel.add(hub);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, sp = spar(v(0, 0, 0), v(Math.cos(a) * .68, Math.sin(a) * .68, 0), .025, .03, wheel, mat('#7a5a36', { roughness: .5 })); }
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(.18, .22, .9, 12), mat('#6a4a2e')); bin.position.set(0, yb + .45, -12.9); body.add(bin); const dome = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8, 0, TAU, 0, Math.PI / 2), brassM); dome.position.set(0, yb + .9, -12.9); body.add(dome); }
  // masts: the fore (square-rigged) and the main (fore-and-aft), the bowsprit and jib boom
  const FZ = 7.6, MZ = -3.4, fy0 = dyz(FZ), my0 = dyz(MZ), FH = 27, MH = 28;
  spar(v(0, fy0 - .5, FZ), v(0, fy0 + FH * .55, FZ), .3, .24, body); spar(v(0, fy0 + FH * .5, FZ + .05), v(0, fy0 + FH * .82, FZ + .05), .18, .13, body); spar(v(0, fy0 + FH * .8, FZ + .05), v(0, fy0 + FH, FZ + .05), .1, .06, body);
  spar(v(0, my0 - .5, MZ), v(0, my0 + MH * .62, MZ), .3, .24, body); spar(v(0, my0 + MH * .6, MZ + .05), v(0, my0 + MH, MZ + .05), .16, .07, body);
  for (const [z, y] of [[FZ, fy0 + FH * .52], [FZ, fy0 + FH * .82], [MZ, my0 + MH * .6]]) box(1.6, .12, 1.0, mat('#6a5038'), 0, y, z, body);   // tops and crosstrees
  const bsTip = v(0, dyz(15.5) + 3.4, 15.5 + 10);
  spar(v(0, dyz(14.5) + .5, 14.5), bsTip, .25, .1, body);
  // the fore yards: course, lower and upper topsail, topgallant, royal
  const yards = [[.32, 16], [.5, 14], [.64, 12.4], [.78, 10], [.92, 7.6]].map(([k, w]) => ({ y: fy0 + FH * k, w }));
  yards.forEach(Y => spar(v(-Y.w / 2, Y.y, FZ + .45), v(Y.w / 2, Y.y, FZ + .45), .11, .11, body));
  // the main boom and gaff
  const boomA = v(0, my0 + 1.6, MZ - .35), boomB = v(0, my0 + 2.2, MZ - 12.6), gaffA = v(0, my0 + MH * .55, MZ - .35), gaffB = v(0, my0 + MH * .55 + 4.2, MZ - 9.4);
  spar(boomA, boomB, .14, .1, body); spar(gaffA, gaffB, .11, .08, body);
  // standing rigging: shrouds to the channels with ratlines, stays, backstays
  for (const [z, y0, top] of [[FZ, fy0, fy0 + FH * .52], [MZ, my0, my0 + MH * .6]]) for (const side of [-1, 1]) for (const dz of [-.9, 0, .9]) {
    const s = (z + dz) / L + .5, a = v(side * (H.half(s) + .15), H.top(s) - .3, z + dz), b = v(side * .3, top, z); rope(a, b, .03, body);
    if (dz === 0) for (let k = 1; k < 14; k++) { const u = k / 15; const p0 = a.clone().lerp(b, u), p1 = v(side * (H.half(s - .03) + .15), H.top(s) - .3, z - .9).lerp(b, u), p2 = v(side * (H.half(s + .03) + .15), H.top(s) - .3, z + .9).lerp(b, u); rope(p1, p2, .012, body); }
  }
  rope(v(0, fy0 + FH * .52, FZ), v(0, dyz(14.5) + .6, 14.3), .04, body); rope(v(0, fy0 + FH * .82, FZ + .05), bsTip.clone().lerp(v(0, dyz(15.5) + .5, 14.5), .45), .03, body); rope(v(0, fy0 + FH, FZ), bsTip, .025, body);
  rope(v(0, my0 + MH * .6, MZ), v(0, fy0 + FH * .5, FZ), .035, body); rope(v(0, my0 + MH, MZ), v(0, fy0 + FH * .82, FZ), .025, body);
  for (const side of [-1, 1]) { rope(v(0, my0 + MH * .95, MZ), v(side * (H.half(.06) + .1), H.top(.06) - .2, zs(.06)), .025, body); rope(v(0, fy0 + FH * .95, FZ), v(side * (H.half(.55) + .1), H.top(.55) - .2, zs(.55)), .025, body); }
  // sails. The wind blows from astern (-z), so square sails belly toward +z; fore-and-aft sails belly to port (+x)
  const S = {}, sq = (i, o2 = {}) => { const A = yards[i], Bv = yards[i + 1] || { y: A.y + 2.4, w: A.w * .8 }; const top = Bv.y - .25, bot = A.y + .1;
    return sail(body, v(-Bv.w / 2 + .15, top, FZ + .5), v(Bv.w / 2 - .15, top, FZ + .5), v(A.w / 2 - .1, bot, FZ + .5), v(-A.w / 2 + .1, bot, FZ + .5), { wind: v(0, 0, 1), depth: 1.4, seed: 30 + i, ...o2 }); };
  const ghost = o.set === 'ghost';
  S.course = sq(0, ghost ? { torn: true, flap: .5, depth: .3, seed: 31 } : {});
  S.ltop = sq(1, ghost ? { torn: true, flap: .35, depth: .9, seed: 32 } : {});
  if (!ghost) { S.utop = sq(2); S.tgal = sq(3); }
  else S.utop = sq(2, { torn: true, flap: .7, depth: .2, seed: 33 });
  S.jib = sail(body, v(0, fy0 + FH * .8, FZ + .4), v(0, fy0 + FH * .8, FZ + .4), bsTip.clone().add(v(0, -.2, -.4)), v(0, dyz(15) + 2.4, 17), { wind: v(1, 0, .15).normalize(), depth: 1.1, seed: 41 });
  S.fstay = sail(body, v(0, fy0 + FH * .5, FZ + .4), v(0, fy0 + FH * .5, FZ + .4), v(0, dyz(14.5) + 1.2, 14.0), v(0, fy0 + 1.6, FZ + 1.2), { wind: v(1, 0, .15).normalize(), depth: .9, seed: 42 });
  if (!ghost) S.main = sail(body, gaffA.clone().add(v(0, -.2, -.3)), gaffB.clone().add(v(0, -.2, -.1)), boomB.clone().add(v(0, .2, .2)), boomA.clone().add(v(0, .25, -.3)), { wind: v(1, 0, .1).normalize(), depth: 1.5, seed: 43 });
  else { const fm = new THREE.Mesh(new THREE.CylinderGeometry(.32, .22, boomA.distanceTo(boomB) - .6, 10), new THREE.MeshStandardMaterial({ map: tex(sailC({ seed: 44 })), roughness: .95 })); fm.position.copy(boomA).lerp(boomB, .5).add(v(0, .35, 0)); fm.quaternion.setFromUnitVectors(v(0, 1, 0), boomB.clone().sub(boomA).normalize()); fm.castShadow = true; body.add(fm); }   // the mainsail furled on the boom
  // a few loose lines streaming from the torn yards (ghost only)
  const loose = []; if (ghost) for (let i = 0; i < 4; i++) { const g = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 3 + i, 4), ropeM); g.geometry.translate(0, -(3 + i) / 2, 0); g.position.set(-5 + i * 3.2, yards[i % 3].y, FZ + .5); body.add(g); loose.push(g); }
  const sails = Object.values(S);
  const ship = {
    G, body, H, S, sails, wheel, chocks, boat, cabin, loose, L, B, deckY: z => dyz(z), FZ, MZ, ghost,
    // float on the sea: heave with the height under the hull, pitch and roll with the slope; o.drift = forward speed (m/s), o.yaw
    float(t, o2 = {}) {
      const p = G.position, yaw = G.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
      const hm = (seaH(p.x, p.z, t) * .6 + seaH(p.x + s * 9, p.z + c * 9, t) * .2 + seaH(p.x - s * 9, p.z - c * 9, t) * .2);
      const [gx, gz] = seaSlope(p.x, p.z, t), fwd = gx * s + gz * c, side = gx * c - gz * s;
      body.position.y = hm * .7 - .05; body.rotation.x = -fwd * .35 * (o2.pitch ?? 1); body.rotation.z = side * .55 * (o2.roll ?? 1) + Math.sin(t * .7) * .015;
      sailsSet(t, sails); loose.forEach((g, i) => { g.rotation.z = Math.sin(t * 3.1 + i) * .35; g.rotation.x = .5 + Math.sin(t * 2.3 + i * 2) * .3; });
    },
  };
  boat.G.visible = !ghost;
  return ship;
}
// the yawl (ship's boat): a small open hull, thwarts, oars; people can sit in it
export function makeBoat(o = {}) {
  const G = new THREE.Group(), body = new THREE.Group(); G.add(body);
  const H = hullParts(4.6, 1.7, .25, { draft: .5, bulwark: .25, seed: o.seed });
  const m = new THREE.MeshStandardMaterial({ map: tex(hullPaintC({ hull: '#e8e0cc', stripe: '#3a5a7a', rail: '#6a4a2e', bottom: '#5a6a5a', seed: o.seed || 9, dirty: 'rgba(80,70,50,.3)' })), roughness: .8, side: THREE.DoubleSide });
  const out = new THREE.Mesh(H.outer, m); out.castShadow = true; body.add(out); body.add(new THREE.Mesh(H.transom, m));
  const inside = new THREE.Mesh(H.deck, new THREE.MeshStandardMaterial({ map: tex(plankTex('#9a7a52', 21, 8)), roughness: .9, side: THREE.DoubleSide })); body.add(inside);
  body.add(new THREE.Mesh(H.rail, mat('#6a4a2e', { side: THREE.DoubleSide })));
  for (const z of [-1.1, 0, 1.0]) box(1.4, .06, .28, mat('#8a6a46'), 0, .38, z, body);
  const oars = []; for (const s of [-1, 1]) { const oar = new THREE.Group(); oar.position.set(s * .8, .55, -.1); body.add(oar); const sh = spar(v(0, 0, 0), v(s * 2.6, -.6, 0), .03, .03, oar, mat('#c8a878')); const bl = box(.5, .03, .16, mat('#c8a878'), s * 2.7, -.62, 0, oar); oars.push(oar); }
  return { G, body, H, oars, float(t, x, z, k = 1) { G.position.set(x, 0, z); const [gx, gz] = seaSlope(x, z, t); body.position.y = seaH(x, z, t) * k - .1; body.rotation.x = -gz * .6 * k; body.rotation.z = gx * .8 * k; } };
}
export const SHIP = makeShip({ name: 'MARY CELESTE', port: 'NEW YORK', set: 'ghost', seed: 3 }); scene.add(SHIP.G);
export const DEI = makeShip({ name: 'DEI GRATIA', port: 'NOVA SCOTIA', set: 'full', hull: '#2a3a30', stripe: '#d9b04a', bottom: '#6a3a24', rail: '#5a4a32', house: '#e2d6b8', seed: 11 }); scene.add(DEI.G);
export const YAWL = makeBoat({ seed: 15 }); scene.add(YAWL.G);
// the tow rope from the yawl's bow to the ship's stern: a sagging tube rebuilt each frame; when it parts, two whipping ends
const ropeTubeM = mat('#8a7a5a', { roughness: .9 });
export const TOW = new THREE.Mesh(new THREE.BufferGeometry(), ropeTubeM); TOW.castShadow = true; TOW.frustumCulled = false; scene.add(TOW);
export const TOW2 = new THREE.Mesh(new THREE.BufferGeometry(), ropeTubeM); TOW2.castShadow = true; TOW2.frustumCulled = false; scene.add(TOW2);
export function towSet(a, b, sag = 1, snap = -1, t = 0) {
  const mk = (p0, p1, sg, whip, mesh) => { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, p = p0.clone().lerp(p1, u); p.y -= Math.sin(u * Math.PI) * sg; if (whip) { const k = u * u; p.x += Math.sin(t * 22 + u * 9) * .25 * k * whip; p.y += Math.cos(t * 17 + u * 7) * .2 * k * whip; } pts.push(p); } mesh.geometry.dispose(); mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .045, 6, false); mesh.visible = true; };
  if (snap < 0) { mk(a, b, sag, 0, TOW); TOW2.visible = false; return; }
  // parted: each end recoils toward its own vessel and drops into the sea
  const mid = a.clone().lerp(b, .5), r = Math.min(1, snap * 1.6), e1 = mid.clone().lerp(a, .15 + r * .6), e2 = mid.clone().lerp(b, .15 + r * .6);
  e1.y = Math.min(e1.y, lerp(mid.y, -.3, Math.min(1, snap * 1.2))); e2.y = Math.min(e2.y, lerp(mid.y, -.3, Math.min(1, snap * 1.2)));
  mk(a, e1, sag * .3, 1 - r * .5, TOW); mk(b, e2, sag * .3, 1 - r * .5, TOW2);
}

// ---------- interiors (far off the sea, each in its own group; they sway gently with the ship) ----------
const cabinWallC = (() => { const c = plankTex('#8a6644', 51, 14), x = c.getContext('2d'); x.fillStyle = 'rgba(255,220,170,.06)'; x.fillRect(0, 0, 512, 512); return c; })();
function room(pos, w, h, d, o = {}) {
  const g = new THREE.Group(); g.position.copy(pos); scene.add(g); const inner = new THREE.Group(); g.add(inner);
  const wallM = new THREE.MeshStandardMaterial({ map: tex(o.wall || cabinWallC, [w / 3, 1]), roughness: .8, side: THREE.DoubleSide });
  const flM = new THREE.MeshStandardMaterial({ map: tex(plankTex(o.floor || '#6a4e34', 33, 16), [2, 2]), roughness: .85 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), flM); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; inner.add(fl);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallM); back.position.set(0, h / 2, -d / 2); back.receiveShadow = true; inner.add(back);
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wallM); sw.rotation.y = -s * Math.PI / 2; sw.position.set(s * w / 2, h / 2, 0); sw.receiveShadow = true; inner.add(sw); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat('#5a4430', { side: THREE.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.y = h; inner.add(ceil);
  for (let z = -d / 2 + .5; z < d / 2; z += 1.1) box(w, .18, .2, mat('#4a3424'), 0, h - .09, z, inner);   // deck beams
  return { g, inner, w, h, d };
}
// a porthole/stern window: grey sea light through glass, a faint shaft
function windowPane(parent, p, ry, w = .6, h = .5, col = '#c8d4dc') { const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .9, roughness: .3 })); gl.position.copy(p); gl.rotation.y = ry; parent.add(gl); const fr = new THREE.Mesh(new THREE.TorusGeometry(Math.max(w, h) * .55, .04, 6, 4), brassM); fr.rotation.set(0, ry, Math.PI / 4); fr.position.copy(p); fr.scale.set(w / Math.max(w, h), h / Math.max(w, h), 1); parent.add(fr); return gl; }
// the captain's cabin: the table with the open logbook and the chart, a hanging lamp, the family portrait, a bunk, a sea chest
export const CABIN = room(v(0, 0, 320), 5.2, 2.3, 4.4);
const logC = P.cv(1024, 640); export const logT = tex(logC);
export function drawLog(lines = 1) {   // an open ledger: ruled pages, a dated entry in ink; `lines` reveals the last entry
  const x = logC.getContext('2d'); x.clearRect(0, 0, 1024, 640);
  P.card(x, P.cutPoly([[10, 30], [1014, 30], [1014, 620], [10, 620]], 5, 4, 1.5), '#4a2a1e', { lw: 6 });
  for (const [x0, rot] of [[34, -.004], [520, .004]]) { x.save(); x.translate(x0 + 235, 330); x.rotate(rot); P.card(x, P.cutPoly([[-235, -280], [235, -280], [235, 280], [-235, 280]], x0, 3, 1), '#efe4c6', { lw: 3 }); x.restore(); }
  x.strokeStyle = 'rgba(80,110,150,.35)'; x.lineWidth = 2; for (let i = 0; i < 15; i++) for (const x0 of [50, 536]) { x.beginPath(); x.moveTo(x0, 96 + i * 34); x.lineTo(x0 + 440, 96 + i * 34); x.stroke(); }
  x.strokeStyle = 'rgba(180,40,30,.4)'; for (const x0 of [120, 606]) { x.beginPath(); x.moveTo(x0, 70); x.lineTo(x0, 600); x.stroke(); }
  x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(506, 50, 12, 560);
  x.font = '30px "Caveat", "Comic Neue", cursive'; x.fillStyle = '#2a1e3a'; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  const L1 = ['Nov 21  Wind SW, fresh', '   heavy sea, all well', 'Nov 22  Light airs', '   shortened sail', 'Nov 23  Wind S, rain', 'Nov 24  Squalls at night', '   one reef in the topsails'];
  L1.forEach((s, i) => x.fillText(s, 60, 126 + i * 34));
  const L2 = ['Nov 25', 'At 8 a.m. made the island', 'of St. Mary, bearing SSW', 'distant 6 miles.'];
  L2.forEach((s, i) => { if (i < lines * L2.length) { x.fillStyle = i === 0 ? '#8a1e18' : '#2a1e3a'; x.font = i === 0 ? '38px "Lilita One"' : '32px "Caveat", "Comic Neue", cursive'; x.fillText(s, 552, 130 + i * 40); } });
  x.fillStyle = 'rgba(42,30,58,.12)'; x.beginPath(); x.ellipse(700, 330, 30, 18, .3, 0, TAU); x.fill();   // an ink blot
  logT.needsUpdate = true;
}
drawLog(1);
const portraitC = P.cv(512, 640); export const portraitT = tex(portraitC);
// the family portrait (a painted card in an oval frame): a = [captain, wife, daughter] alphas, so they can vanish one by one
export function drawPortrait(a = [1, 1, 1], C2) {
  const x = portraitC.getContext('2d'); x.clearRect(0, 0, 512, 640);
  P.card(x, P.cutEllipse(256, 320, 240, 300, 3, 60, .004), '#8a6a2a', { lw: 6 });
  P.card(x, P.cutEllipse(256, 320, 206, 264, 4, 60, .004), '#d8c8a0', { lw: 5 });
  const g = x.createRadialGradient(256, 300, 30, 256, 320, 260); g.addColorStop(0, 'rgba(255,250,230,.4)'); g.addColorStop(1, 'rgba(80,60,30,.35)'); x.fillStyle = g; x.beginPath(); x.ellipse(256, 320, 200, 258, 0, 0, TAU); x.fill();
  if (C2) C2(x, a);
  x.strokeStyle = 'rgba(255,240,200,.3)'; x.lineWidth = 6; x.beginPath(); x.ellipse(256, 320, 206, 264, 0, -2.4, -1.6); x.stroke();
  portraitT.needsUpdate = true;
}
{
  const R0 = CABIN.inner, T0 = .78;
  const table = new THREE.Group(); table.position.set(0, 0, -.2); R0.add(table);
  box(1.8, .08, 1.1, mat('#6a4428', { roughness: .5 }), 0, T0, 0, table); for (const [px, pz] of [[-.8, -.45], [.8, -.45], [-.8, .45], [.8, .45]]) box(.08, T0, .08, mat('#4a2e1a'), px, T0 / 2, pz, table);
  const book = new THREE.Mesh(new THREE.PlaneGeometry(.78, .49), new THREE.MeshStandardMaterial({ map: logT, transparent: true, alphaTest: .4, roughness: .8 })); book.rotation.x = -Math.PI / 2; book.position.set(.1, T0 + .05, .12); table.add(book); CABIN.book = book;
  const chartC = (() => { const c = P.cv(512, 384), x = c.getContext('2d'); x.fillStyle = '#e8dcb8'; x.fillRect(0, 0, 512, 384); x.strokeStyle = 'rgba(80,110,140,.4)'; x.lineWidth = 1.5; for (let i = 0; i < 512; i += 48) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 384); x.stroke(); } for (let i = 0; i < 384; i += 48) { x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); } x.fillStyle = '#b8a878'; for (const [cx, cy, r] of [[380, 120, 30], [330, 160, 14], [420, 200, 18]]) { x.beginPath(); x.ellipse(cx, cy, r * 1.4, r, .4, 0, TAU); x.fill(); } x.setLineDash([8, 8]); x.strokeStyle = '#8a1e18'; x.lineWidth = 3; x.beginPath(); x.moveTo(20, 300); x.quadraticCurveTo(200, 240, 360, 150); x.stroke(); x.setLineDash([]); grainLite(x, 512, 384, 9); return c; })();
  const chart = new THREE.Mesh(new THREE.PlaneGeometry(.9, .66), new THREE.MeshStandardMaterial({ map: tex(chartC), roughness: .9 })); chart.rotation.set(-Math.PI / 2, 0, .2); chart.position.set(-.45, T0 + .045, -.1); table.add(chart);
  const ink = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .07, 10), mat('#1e1a2a', { roughness: .2 })); ink.position.set(.55, T0 + .08, -.3); table.add(ink);
  const quill = new THREE.Mesh(new THREE.ConeGeometry(.012, .3, 5), whiteM); quill.position.set(.6, T0 + .2, -.28); quill.rotation.z = -.4; table.add(quill);
  for (const px of [-.4, .45]) { const ch = new THREE.Group(); ch.position.set(px, 0, .85); R0.add(ch); box(.45, .06, .45, mat('#5a3a22'), 0, .46, 0, ch); box(.45, .55, .06, mat('#5a3a22'), 0, .75, .2, ch); for (const [a, b] of [[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]]) box(.05, .46, .05, mat('#4a2e1a'), a, .23, b, ch); }
  const portrait = new THREE.Mesh(new THREE.PlaneGeometry(.56, .7), new THREE.MeshStandardMaterial({ map: portraitT, transparent: true, alphaTest: .3, roughness: .7 })); portrait.position.set(-.9, 1.55, -2.18); R0.add(portrait); CABIN.portrait = portrait;
  windowPane(R0, v(.9, 1.45, -2.19), 0, .55, .5); windowPane(R0, v(1.8, 1.45, -2.19), 0, .55, .5);
  shaft(v(1.35, 1.75, -1.9).add(CABIN.g.position), 1.0, 2.6, .9, .1, '#d8e4ec', .16, scene);
  const bunk = box(.9, .5, 2.0, mat('#5a3a22'), 2.1, .25, -1.0, R0); box(.8, .12, 1.9, new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 4, '#8a3a3a', ['#e8dcc0', '#3a5a7a', '#c8a050'], .5, 220, 18)), roughness: 1 }), 2.1, .56, -1.0, R0);
  const chest = box(.9, .5, .5, mat('#3a2a1e'), -2.0, .25, -1.6, R0); box(.95, .06, .55, brassM, -2.0, .5, -1.6, R0, false);
  CABIN.lamp = new THREE.Group(); CABIN.lamp.position.set(0, 2.25, -.2); R0.add(CABIN.lamp); rope(v(0, 0, 0), v(0, -.45, 0), .01, CABIN.lamp, blackM);
  const lg = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, .22, 10), new THREE.MeshStandardMaterial({ color: '#d8c8a0', transparent: true, opacity: .8, roughness: .2 })); lg.position.y = -.58; CABIN.lamp.add(lg); box(.22, .04, .22, brassM, 0, -.46, 0, CABIN.lamp, false); box(.22, .04, .22, brassM, 0, -.7, 0, CABIN.lamp, false);
  const door = new THREE.Group(); door.position.set(-2.59, 0, .9); R0.add(door); const dm = box(.06, 1.9, .9, new THREE.MeshStandardMaterial({ map: tex(plankTex('#6a4628', 88, 5)), roughness: .8 }), 0, .95, .45, door); CABIN.door = door;
  CABIN.key = new THREE.PointLight('#d8e4f0', 0, 7, 1.6); CABIN.key.position.set(1.3, 1.6, -1.6); R0.add(CABIN.key);
}
// the forecastle: bunks, sea chests with boots, clay pipes, oilskins on pegs; the stores beside it (casks, sacks, hams)
export const FOC = room(v(40, 0, 320), 5.0, 2.1, 4.0, { floor: '#5a4430' });
export const FOCX = {};
{
  const R0 = FOC.inner;
  for (const s of [-1, 1]) for (const y of [.3, 1.15]) { box(.9, .08, 2.6, mat('#5a3a22'), s * 2.0, y, -.6, R0); box(.8, .1, 2.5, new THREE.MeshStandardMaterial({ map: tex(noiseCanvas(256, 7 + y * 10 + s, s > 0 ? '#5a6a7a' : '#7a5a4a', ['#e8dcc0', '#3a3a3a'], .4, 180, 14)), roughness: 1 }), s * 2.0, y + .09, -.6, R0); box(.9, .25, .06, mat('#4a2e1a'), s * 2.0, y + .1, .7, R0); }
  const chestC = (() => { const c = P.cv(256, 128), x = c.getContext('2d'); x.fillStyle = '#4a6a5a'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#c9a35a'; x.fillRect(0, 0, 256, 8); x.fillRect(0, 120, 256, 8); x.fillRect(118, 40, 20, 26); grainLite(x, 256, 128, 3); return c; })();
  FOCX.chests = [-1.1, 0, 1.1].map((px, i) => { const g = new THREE.Group(); g.position.set(px, 0, .3 - i * .1); R0.add(g); const ch = new THREE.Mesh(new THREE.BoxGeometry(.8, .45, .45), [mat('#3a5a4a'), mat('#3a5a4a'), mat('#4a6a5a'), mat('#3a5a4a'), new THREE.MeshStandardMaterial({ map: tex(chestC) }), mat('#3a5a4a')]); ch.position.y = .225; ch.castShadow = true; ch.receiveShadow = true; g.add(ch); return g; });
  // boots: tall leather sea boots (a leg and a foot), stood on the chests and the floor
  const bootM = mat('#2a1e16', { roughness: .45 });
  FOCX.boots = [[-1.25, .45, .3], [-1.0, .45, .32], [.85, 0, .9], [1.1, 0, .92], [0, .45, .2]].map(([px, py, pz], i) => { const g = new THREE.Group(); g.position.set(px, py, pz); g.rotation.y = i * .7; R0.add(g); const leg = new THREE.Mesh(new THREE.CylinderGeometry(.075, .07, .42, 10), bootM); leg.position.y = .27; leg.castShadow = true; g.add(leg); const ft = box(.13, .1, .26, bootM, 0, .05, .06, g); ft.castShadow = true; const rim = new THREE.Mesh(new THREE.TorusGeometry(.075, .012, 6, 14), mat('#4a3424')); rim.rotation.x = Math.PI / 2; rim.position.y = .48; g.add(rim); return g; });
  // clay pipes: a white bowl on a long thin stem, resting on the chest lids
  const clayM = mat('#ece6d8', { roughness: .6 });
  FOCX.pipes = [[-1.1, .46, .38, .3], [.05, .46, .3, -.5], [1.15, .46, .32, 1.1]].map(([px, py, pz, ry]) => { const g = new THREE.Group(); g.position.set(px, py, pz); g.rotation.y = ry; R0.add(g); const stem = new THREE.Mesh(new THREE.CylinderGeometry(.008, .01, .32, 6), clayM); stem.rotation.z = Math.PI / 2; stem.position.set(.12, .01, 0); g.add(stem); const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.03, .02, .06, 10), clayM); bowl.position.set(-.04, .04, 0); g.add(bowl); const ash = new THREE.Mesh(new THREE.CircleGeometry(.024, 10), mat('#3a3430')); ash.rotation.x = -Math.PI / 2; ash.position.set(-.04, .071, 0); g.add(ash); return g; });
  // oilskins on pegs on the back wall, a ship's lantern, a porthole
  const oilC = (() => { const c = P.cv(256, 512), x = c.getContext('2d'); P.card(x, P.cutPoly([[70, 20], [186, 20], [230, 120], [240, 500], [16, 500], [26, 120]], 5, 4, 3), '#d9a93a', { lw: 5 }); x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(128, 20, 112, 480); return c; })();
  for (const px of [-.9, -.3]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.55, 1.1), new THREE.MeshStandardMaterial({ map: tex(oilC), alphaTest: .5, roughness: .4 })); m.position.set(px, 1.25, -1.97); R0.add(m); }
  windowPane(R0, v(.9, 1.4, -1.99), 0, .4, .4); windowPane(R0, v(1.6, 1.4, -1.99), 0, .4, .4);
  shaft(v(1.25, 1.6, -1.8).add(FOC.g.position), .7, 2.4, .9, 0, '#d8e4ec', .14, scene);
  FOC.key = new THREE.PointLight('#d8e4f0', 0, 7, 1.6); FOC.key.position.set(1.2, 1.5, -1.2); R0.add(FOC.key);
}
export const STORE = room(v(80, 0, 320), 5.0, 2.1, 4.0, { floor: '#5a4430' });
{
  const R0 = STORE.inner, labC = s => { const c = P.cv(256, 96), x = c.getContext('2d'); x.font = '60px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1e1a16'; x.fillText(s, 128, 50); return c; };
  // casks stood upright (FLOUR, WATER, PORK, BEEF), sacks, a hanging row of hams and onions, crates
  [[-1.8, -1.3, 'WATER'], [-1.05, -1.4, 'WATER'], [-.3, -1.45, 'FLOUR'], [.45, -1.4, 'PORK'], [1.2, -1.3, 'BEEF'], [1.9, -1.2, 'WATER'], [-1.5, -.55, 'FLOUR'], [1.6, -.45, 'SUGAR']].forEach(([px, pz, s], i) => {
    const b = barrel(v(px, 0, pz), R0); const lb = new THREE.Mesh(new THREE.PlaneGeometry(.5, .19), new THREE.MeshStandardMaterial({ map: tex(labC(s)), transparent: true, depthWrite: false })); lb.position.set(0, .05, .315); b.add(lb); b.rotation.y = (i % 3 - 1) * .2; });
  const sackC = noiseCanvas(256, 12, '#c8b088', ['#a89068', '#e0cca8'], .4, 300, 10);
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.32, 12, 10), new THREE.MeshStandardMaterial({ map: tex(sackC), roughness: 1 })); m.scale.set(1, .7, .8); m.position.set(-1.4 + i * .65, .22, .4 + (i % 2) * .2); m.castShadow = true; m.receiveShadow = true; R0.add(m); }
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.position.set(-1.6 + i * .62, 2.0, -.2); R0.add(g); rope(v(0, 0, 0), v(0, -.35, 0), .008, g); const ham = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), mat(i % 2 ? '#8a4a2a' : '#c8a060', { roughness: .5 })); ham.scale.set(.8, 1.3, .8); ham.position.y = -.5; ham.castShadow = true; g.add(ham); }
  crate(v(1.9, 0, .5), .6, R0); crate(v(1.9, .6, .45), .5, R0);
  windowPane(R0, v(0, 1.5, -1.99), 0, .4, .4);
  STORE.key = new THREE.PointLight('#d8e4f0', 0, 7, 1.6); STORE.key.position.set(0, 1.6, -1.0); R0.add(STORE.key);
}
// the hold: a long low space, barrels in tiers on both sides, a shaft of light from the open fore hatch; nine of them can glow
export const HOLD = room(v(120, 0, 320), 6.2, 2.6, 16, { floor: '#4a3828', wall: plankTex('#5a4630', 61, 18) });
export const BARRELS = [];
{
  const R0 = HOLD.inner, bM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#8a6440', 82, 10)), roughness: .8 });
  const endC = (() => { const c = P.cv(128, 128), x = c.getContext('2d'); x.fillStyle = '#9a7048'; x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.fill(); x.strokeStyle = 'rgba(40,24,10,.6)'; x.lineWidth = 3; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(64 + i * 17, 6); x.lineTo(64 + i * 17, 122); x.stroke(); } x.lineWidth = 7; x.strokeStyle = '#2a2622'; x.beginPath(); x.arc(64, 64, 58, 0, TAU); x.stroke(); x.fillStyle = '#3a2416'; x.beginPath(); x.arc(64, 64, 8, 0, TAU); x.fill(); return c; })();
  const endM = new THREE.MeshStandardMaterial({ map: tex(endC), roughness: .8 });
  const geo = new THREE.CylinderGeometry(.34, .34, .95, 16, 1); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 1 + .12 * (1 - (2 * y / .95) ** 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } geo.computeVertexNormals(); }
  const hoopM = mat('#2a2622', { metalness: .4, roughness: .5 });
  for (const s of [-1, 1]) for (let tier = 0; tier < 3; tier++) for (let k = 0; k < 18; k++) {
    if (tier === 2 && k % 2) continue;
    const g = new THREE.Group(); g.position.set(s * (2.0 - tier * .02), .36 + tier * .66, -7.4 + k * .82 + (tier % 2) * .41); g.rotation.z = Math.PI / 2; R0.add(g);
    const b = new THREE.Mesh(geo, [bM, endM, endM]); b.castShadow = true; b.receiveShadow = true; g.add(b);
    for (const yy of [-.38, -.24, .24, .38]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.355 * (1 + .12 * (1 - (2 * yy / .95) ** 2)), .012, 4, 20), hoopM); h.rotation.x = Math.PI / 2; h.position.y = yy; g.add(h); }
    BARRELS.push({ g, b, s, tier, k });
  }
  // the nine empties (red oak): marked with a red ring of glow when revealed
  const glowRing = (() => { const c = P.cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 30, 64, 64, 64); g.addColorStop(0, 'rgba(255,60,40,0)'); g.addColorStop(.75, 'rgba(255,70,40,.9)'); g.addColorStop(1, 'rgba(255,70,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const pick = [[1, 0, 3], [1, 0, 5], [1, 1, 4], [-1, 0, 6], [-1, 1, 7], [1, 0, 8], [-1, 0, 9], [1, 1, 10], [-1, 1, 11]];
  HOLD.empties = pick.map(([s, tier, k]) => { const B = BARRELS.find(b => b.s === s && b.tier === tier && b.k === k); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowRing, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); sp.scale.setScalar(1.15); sp.position.copy(B.g.position).add(v(-s * .5, 0, 0)); R0.add(sp); return { B, sp }; });
  shaft(v(0, 2.6, 2).add(HOLD.g.position), 1.4, 3.2, .25, 0, '#d8e4ec', .22, scene);
  const hatchLight = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), new THREE.MeshBasicMaterial({ color: '#d8e4ec' })); hatchLight.rotation.x = Math.PI / 2; hatchLight.position.set(0, 2.59, 1.6); R0.add(hatchLight);
  HOLD.key = new THREE.SpotLight('#d8e4f0', 0, 14, .7, .6, 1.4); HOLD.key.position.set(0, 2.5, 1.6); HOLD.key.target.position.set(0, 0, 0); R0.add(HOLD.key, HOLD.key.target); HOLD.key.castShadow = true;
  HOLD.fill = new THREE.PointLight('#c8a070', 0, 10, 1.6); HOLD.fill.position.set(0, 1.8, -3); R0.add(HOLD.fill);
}
// fumes rising from the barrels (the theory): soft green-yellow wisps
const fumeC = (() => { const c = P.cv(128, 256), x = c.getContext('2d'); x.lineCap = 'round'; for (let k = 0; k < 3; k++) { x.strokeStyle = ['rgba(190,210,120,.55)', 'rgba(220,230,150,.4)', 'rgba(160,190,100,.35)'][k]; x.lineWidth = 14 - k * 3; x.beginPath(); for (let y = 250; y > 6; y -= 6) { const xx = 64 + Math.sin(y * .035 + k * 2) * (24 + k * 6); y === 250 ? x.moveTo(xx, y) : x.lineTo(xx, y); } x.stroke(); } return new THREE.CanvasTexture(c); })();
export const FUMES = [...Array(14)].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, 1.0), new THREE.MeshBasicMaterial({ map: fumeC, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 })); scene.add(m); return m; });
export function roomsSway(t, k = 1) { for (const R of [CABIN, FOC, STORE, HOLD]) { R.inner.rotation.z = Math.sin(t * .9) * .02 * k; R.inner.rotation.x = Math.sin(t * .7 + 1) * .008 * k; } if (CABIN.lamp) { CABIN.lamp.rotation.z = Math.sin(t * .9 - .6) * .18 * k; CABIN.lamp.rotation.x = Math.sin(t * .7) * .05 * k; } }
