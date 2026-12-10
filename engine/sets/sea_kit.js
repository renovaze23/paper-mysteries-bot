// The sea kit: a Gerstner swell (GPU, with the same sum on the CPU for anything that floats), a steamer, a sailing brigantine,
// a rowing boat and a distress flare. Lifted from Flannan Isles (1900) and Mary Celeste (1872).
import { THREE, P, mulberry, TAU, scene, camera, tex, mat, box, v, lerp, plankTex, grainLite, glowT, smokeT, rope, spar, ropeM, mastM, ironM, brassM, moodHooks, skyEnv } from '../core.js';
const ironM2 = ironM;
export const SEA = { amp: 1, speed: .85, t: 0, y: 0 };
const WAVES = [[.35, .62, 38, .55], [1.15, .34, 22, .5], [-.55, .24, 13.5, .45], [2.3, .12, 7.8, .4], [-1.8, .07, 4.8, .3]];
const WV = WAVES.map(([a, A, L, Q]) => { const k = TAU / L; return { dx: Math.cos(a), dz: Math.sin(a), A, k, om: Math.sqrt(9.8 * k), Q }; });
const AMP_SUM = WV.reduce((s, w) => s + w.A, 0);
export function seaH(x, z, t = SEA.t) { let y = 0; for (const w of WV) y += w.A * SEA.amp * Math.sin(w.k * (w.dx * x + w.dz * z) - w.om * SEA.speed * t); return y; }
// the slope of the sea at a point: d(height)/dx, d(height)/dz (for pitching and rolling)
export function seaSlope(x, z, t = SEA.t) { let gx = 0, gz = 0; for (const w of WV) { const c = Math.cos(w.k * (w.dx * x + w.dz * z) - w.om * SEA.speed * t) * w.A * SEA.amp * w.k; gx += c * w.dx; gz += c * w.dz; } return [gx, gz]; }
const seaU = { uT: { value: 0 }, uAmp: { value: 1 }, uOff: { value: new THREE.Vector3() }, uW: { value: WV.map(w => new THREE.Vector4(w.dx, w.dz, w.A, w.k)) }, uW2: { value: WV.map(w => new THREE.Vector2(w.om, w.Q)) }, uAmpSum: { value: AMP_SUM }, uFoam: { value: 1 }, uDeep: { value: new THREE.Color('#0e2226') } };
export const seaM = new THREE.MeshPhysicalMaterial({ color: '#2a4a4c', roughness: .24, metalness: 0, clearcoat: .25, clearcoatRoughness: .35, envMapIntensity: .55 });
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
        normal = normalize(normal + (viewMatrix * vec4(a - b, 0., a - c2, 0.)).xyz * .28); }`);
};
const seaG = new THREE.PlaneGeometry(460, 460, 320, 320); seaG.rotateX(-Math.PI / 2);
export const SEAMESH = new THREE.Mesh(seaG, seaM); SEAMESH.frustumCulled = false; SEAMESH.receiveShadow = true; scene.add(SEAMESH);
export function seaSet(t, o = {}) {
  SEA.t = t; SEA.amp = o.amp ?? 1; SEAMESH.visible = o.on ?? true;
  seaU.uT.value = t * SEA.speed; seaU.uAmp.value = SEA.amp; seaU.uFoam.value = o.foam ?? 1;
  // the plane follows the camera in whole grid steps, so the swell never slides
  const step = 460 / 320, cx = Math.round(camera.position.x / step) * step, cz = Math.round((camera.position.z - 120 * Math.sign(1)) / step) * step;
  SEAMESH.position.set(cx, SEA.y, cz); seaU.uOff.value.set(cx, 0, cz);
}
SEAMESH.visible = false;
moodHooks.push((A, B, u, a, b) => { seaM.color.set(A.sea).lerp(new THREE.Color(B.sea), u); seaU.uDeep.value.set(A.deep).lerp(new THREE.Color(B.deep), u); seaM.envMap = skyEnv(u < .5 ? a : b); });

// ---------- the steamer (Flannan Isles) ----------
function hullPaintSteamC(o) {   // v 0 = rail cap .. .5 = waterline .. 1 = keel; u = along the hull (plates)
  const w = 1024, h = 512, c = P.cv(w, h), x = c.getContext('2d'), R = mulberry(o.seed || 3);
  const band = (v0, v1, col) => { x.fillStyle = col; x.fillRect(0, v0 * h, w, (v1 - v0) * h + 1); };
  band(0, .045, o.rail || '#2a2a2a'); band(.045, .5, o.hull || '#1c1a1a'); band(.5, 1, o.bottom || '#8a3324'); band(.47, .5, o.boot || '#e8e2d2');
  if (o.stripe) band(.07, .085, o.stripe);
  x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2; for (let r = 0; r < 12; r++) { const y = .05 * h + r * h * .075; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); for (let k = 0; k < 10; k++) { const bx = (k * 103 + r * 51) % w; x.beginPath(); x.moveTo(bx, y); x.lineTo(bx, y + h * .075); x.stroke(); } }
  x.fillStyle = 'rgba(200,200,190,.35)'; for (let r = 0; r < 12; r++) for (let k = 0; k < 40; k++) { x.beginPath(); x.arc((k * 26 + r * 13) % w, .05 * h + r * h * .075 + 3, 1.4, 0, TAU); x.fill(); }   // rivets
  for (let i = 0; i < 70; i++) { const sx = R() * w, l = 20 + R() * 120, g = x.createLinearGradient(0, .05 * h, 0, .05 * h + l); g.addColorStop(0, 'rgba(150,80,40,.35)'); g.addColorStop(1, 'rgba(150,80,40,0)'); x.fillStyle = g; x.fillRect(sx, .05 * h, 2 + R() * 3, l); }   // rust weeping
  if (o.ports) for (let k = 0; k < 18; k++) { const px = 60 + k * 52; x.fillStyle = '#c9a35a'; x.beginPath(); x.arc(px, h * .16, 9, 0, TAU); x.fill(); x.fillStyle = '#20262a'; x.beginPath(); x.arc(px, h * .16, 6, 0, TAU); x.fill(); }
  grainLite(x, w, h, o.seed || 3); return c;
}
function portsC() { const w = 1024, h = 512, c = P.cv(w, h), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let k = 0; k < 18; k++) { if (k % 3 === 1) continue; x.fillStyle = '#ffc070'; x.beginPath(); x.arc(60 + k * 52, h * .16, 6, 0, TAU); x.fill(); } return c; }
function hullPartsSteam(L, B, D, o = {}) {
  const NS = 56, NG = 26, keel = -(o.draft ?? 2.6), bul = o.bulwark ?? .95;
  const half = s => { const bow = s > .5 ? Math.pow(Math.max(0, Math.cos((s - .5) / .5 * Math.PI / 2)), .75) : 1; const stern = s < .14 ? .74 + .26 * Math.sin(s / .14 * Math.PI / 2) : 1; return Math.max(.04, B / 2 * bow * stern); };
  const deckY = s => D + .5 * Math.pow(Math.abs(2 * s - 1), 2.2) * (s > .5 ? 1.3 : .8);
  const shapeX = (s, q) => { const e = lerp(2.6, 1.25, Math.min(1, Math.max(0, (s - .55) / .45))); return 1 - Math.pow(1 - q, e); };
  const top = s => deckY(s) + bul;
  const P3 = (s, q, side) => { const tp = top(s), y = keel + (tp - keel) * q; return v(side * half(s) * shapeX(s, q), y, (s - .5) * L); };
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= NS; i++) { const s = i / NS, tp = top(s);
    for (let j = 0; j <= NG; j++) { const g = j / NG, side = g < .5 ? -1 : 1, q = Math.abs(g - .5) * 2, p = P3(s, q, side); pos.push(p.x, p.y, p.z);
      const vv = p.y > 0 ? .5 * (tp - p.y) / tp : .5 + .5 * (-p.y) / (-keel); uv.push(s * L / 12, 1 - vv); } }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NG; j++) { const a = i * (NG + 1) + j, b = a + NG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const outer = new THREE.BufferGeometry(); outer.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); outer.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); outer.setIndex(idx); outer.computeVertexNormals();
  const tpos = [P3(0, .5, 0).setY((keel + top(0)) / 2).setX(0)], tuv = [[.5, .5]], tidx = [];
  for (let j = 0; j <= NG; j++) { const g = j / NG, side = g < .5 ? -1 : 1, q = Math.abs(g - .5) * 2, p = P3(0, q, side); tpos.push(p); tuv.push([.5 - p.x / B, (p.y - keel) / (top(0) - keel)]); if (j) tidx.push(0, j + 1, j); }
  const transom = new THREE.BufferGeometry(); transom.setFromPoints(tpos); transom.setAttribute('uv', new THREE.Float32BufferAttribute(tuv.flat(), 2)); transom.setIndex(tidx); transom.computeVertexNormals();
  const ip = [], iu = [], rp = [], ru = [], dp = [], du = [];
  for (let i = 0; i <= NS; i++) { const s = i / NS, dy = deckY(s), tp = top(s), qd = (dy - keel) / (tp - keel), hw = half(s);
    const xd = hw * shapeX(s, qd) - .1, xt = hw - .1, z = (s - .5) * L;
    for (const side of [-1, 1]) { ip.push(side * xd, dy, z, side * xt, tp, z); iu.push(s * L / 6, 0, s * L / 6, 1); rp.push(side * xt, tp, z, side * (hw + .03), tp + .02, z); ru.push(s * L / 6, 0, s * L / 6, 1); }
    dp.push(-xd, dy, z, xd, dy, z); du.push(0, s * L / 5, 1.6, s * L / 5); }
  const strips = (p, u, stride) => { const g = new THREE.BufferGeometry(), id = []; for (let i = 0; i < NS; i++) for (let k = 0; k < stride; k++) { const a = (i * stride + k) * 2, b = ((i + 1) * stride + k) * 2; id.push(a, b, a + 1, b, b + 1, a + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals(); return g; };
  return { outer, transom, inner: strips(ip, iu, 2), rail: strips(rp, ru, 2), deck: strips(dp, du, 1), half, deckY, top, L, B, keel };
}
function nameSteamC(name, w = 1024, h = 200, col = '#efe6d0') { const c = P.cv(w, h), x = c.getContext('2d'); x.font = `${h * .55}px "Lilita One"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(name, w / 2, h * .5); return c; }
const houseC = (w, h, win, seed, col) => { const S = 100, c = P.cv(w * S, h * S), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, w * S, h * S); for (let i = 0; i < w * S; i += 22) { x.fillStyle = 'rgba(0,0,0,.07)'; x.fillRect(i, 0, 2, h * S); } x.fillStyle = '#5a4a3a'; x.fillRect(0, h * S - 12, w * S, 12);
  for (let k = 0; k < win; k++) { const cx = (k + .5) * w * S / win; x.fillStyle = '#c9a35a'; x.fillRect(cx - 24, h * S * .28 - 4, 48, h * S * .36 + 8); x.fillStyle = '#26303a'; x.fillRect(cx - 19, h * S * .28, 38, h * S * .36); } grainLite(x, w * S, h * S, seed); return c; };
export function makeSteamer(o = {}) {
  const G = new THREE.Group(), body = new THREE.Group(); G.add(body);
  const L = o.L || 38, B = o.B || 6.6, D = o.D || 2.0, H = hullPartsSteam(L, B, D, { draft: 2.8, bulwark: 1.0 });
  const hullM = new THREE.MeshStandardMaterial({ map: tex(hullPaintSteamC(o)), roughness: .7, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: o.ports ? tex(portsC()) : null, emissiveIntensity: 0 });
  const outer = new THREE.Mesh(H.outer, hullM); outer.castShadow = outer.receiveShadow = true; body.add(outer);
  body.add(new THREE.Mesh(H.transom, mat(o.hull || '#1c1a1a', { side: THREE.DoubleSide })));
  body.add(new THREE.Mesh(H.inner, mat('#4a4a46', { side: THREE.DoubleSide })), new THREE.Mesh(H.rail, mat(o.rail || '#2a2a2a', { side: THREE.DoubleSide })));
  const deckM = new THREE.MeshStandardMaterial({ map: tex(plankTex('#9a805a', (o.seed || 3) + 9, 22)), roughness: .85, side: THREE.DoubleSide }); deckM.map.wrapS = deckM.map.wrapT = THREE.RepeatWrapping;
  const deck = new THREE.Mesh(H.deck, deckM); deck.receiveShadow = true; body.add(deck);
  const dyz = z => H.deckY(z / L + .5);
  for (const side of [-1, 1]) { const s = .86, z = (s - .5) * L, nb = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .62), new THREE.MeshStandardMaterial({ map: tex(nameSteamC(o.name || 'HESPERUS')), transparent: true, roughness: .6, depthWrite: false })); nb.position.set(side * (H.half(s) + .07), H.deckY(s) + .4, z); nb.rotation.y = side * Math.PI / 2 + side * -.22; body.add(nb); }
  // the deckhouse amidships, the bridge on top of it, the funnel behind the bridge
  const hc = o.house || '#e8e0cc', y1 = dyz(-1);
  const dhSide = new THREE.MeshStandardMaterial({ map: tex(houseC(10, 2.2, 5, 61, hc)), roughness: .8 }), dhEnd = new THREE.MeshStandardMaterial({ map: tex(houseC(4, 2.2, 2, 62, hc)), roughness: .8 });
  const dh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 10), [dhSide, dhSide, mat('#6a6458'), mat('#6a6458'), dhEnd, dhEnd]); dh.position.set(0, y1 + 1.1, -1); dh.castShadow = dh.receiveShadow = true; body.add(dh);
  const brSide = new THREE.MeshStandardMaterial({ map: tex(houseC(3, 1.6, 3, 63, hc)), roughness: .8 }), brEnd = new THREE.MeshStandardMaterial({ map: tex(houseC(5.6, 1.6, 4, 64, hc)), roughness: .8 });
  const br = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.6, 3), [brSide, brSide, mat('#5a544a'), mat('#5a544a'), brEnd, brEnd]); br.position.set(0, y1 + 3.0, 2.2); br.castShadow = true; body.add(br);
  box(6.2, .1, 3.4, mat('#4a4438'), 0, y1 + 3.85, 2.2, body);
  const fz = -2.6, fy = y1 + 2.2, fr = .85;
  const fun = new THREE.Mesh(new THREE.CylinderGeometry(fr, fr, 5.2, 24), mat(o.funnel || '#c89a4a', { roughness: .55 })); fun.position.set(0, fy + 2.6, fz); fun.rotation.x = -.1; fun.castShadow = true; body.add(fun);
  const ftop = new THREE.Mesh(new THREE.CylinderGeometry(fr + .02, fr + .02, 1.1, 24), mat('#141414', { roughness: .5 })); ftop.position.set(0, 2.05, 0); fun.add(ftop);
  if (o.band) { const bnd = new THREE.Mesh(new THREE.CylinderGeometry(fr + .015, fr + .015, .5, 24), mat(o.band)); bnd.position.y = .9; fun.add(bnd); }
  const whistleP = v(0, fy + 4.6, fz + fr + .05), funTop = v(0, fy + 5.4, fz - .5);
  // masts and stays; lifeboats on davits; navigation lights
  const fm = 11, mz = -12.5, mh = 13; spar(v(0, dyz(fm), fm), v(0, dyz(fm) + 14, fm), .2, .1, body, mastM); spar(v(0, dyz(mz), mz), v(0, dyz(mz) + mh, mz), .18, .09, body, mastM);
  rope(v(0, dyz(fm) + 13.5, fm), v(0, H.top(.995), L / 2 - .2), .025, body); rope(v(0, dyz(fm) + 13, fm), v(0, dyz(mz) + mh - .3, mz), .02, body); rope(v(0, dyz(mz) + mh - .3, mz), v(0, H.top(.01), -L / 2 + .3), .025, body);
  for (const side of [-1, 1]) { rope(v(0, dyz(fm) + 10, fm), v(side * (H.half(.79) + .05), H.top(.79), fm - 1), .02, body); rope(v(0, dyz(mz) + 9, mz), v(side * (H.half(.17) + .05), H.top(.17), mz - 1), .02, body); }
  for (const side of [-1, 1]) { const b = makeBoat({ seed: (o.seed || 3) + side + 7 }); b.G.scale.setScalar(.85); b.G.position.set(side * 2.9, y1 + 2.35, -7.5); body.add(b.G);
    for (const dz of [-1.6, 1.6]) { const a = v(side * 2.3, y1 + 1, -7.5 + dz); spar(a, a.clone().add(v(side * .2, 2.4, 0)), .05, .05, body, ironM); spar(a.clone().add(v(side * .2, 2.4, 0)), a.clone().add(v(side * .8, 2.6, 0)), .045, .045, body, ironM); } }
  const navM = c => new THREE.MeshBasicMaterial({ color: c, fog: false });
  const navs = [['#ffffff', v(0, dyz(fm) + 9, fm + .25)], ['#ff3a2a', v(2.85, y1 + 3.3, 2.4)], ['#3aff7a', v(-2.85, y1 + 3.3, 2.4)]].map(([c, p]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), navM(c)); m.position.copy(p); body.add(m);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.scale.setScalar(2.2); sp.position.copy(p); body.add(sp); return [m, sp]; });
  const smoke = [...Array(14)].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, color: '#3a3836', transparent: true, depthWrite: false, opacity: 0 })); scene.add(sp); return sp; });
  const steam = [...Array(10)].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, color: '#f4f4f0', transparent: true, depthWrite: false, opacity: 0 })); scene.add(sp); return sp; });
  const ship = { G, body, H, L, B, hullM, navs, smoke, steam, whistleP, funTop, deckY: dyz,
    float(t, o2 = {}) {
      const p = G.position; p.y = SEA.y; const yaw = G.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
      const hm = (seaH(p.x, p.z, t) * .6 + seaH(p.x + s * 10, p.z + c * 10, t) * .2 + seaH(p.x - s * 10, p.z - c * 10, t) * .2);
      const [gx, gz] = seaSlope(p.x, p.z, t), fwd = gx * s + gz * c, side = gx * c - gz * s;
      body.position.y = hm * .75 - .1; body.rotation.x = -fwd * .4 * (o2.pitch ?? 1); body.rotation.z = side * .6 * (o2.roll ?? 1) + Math.sin(t * .7) * .02;
    },
    lights(k) { hullM.emissiveIntensity = 1.4 * k; navs.forEach(([m, sp]) => { m.visible = k > .01; sp.visible = k > .01; sp.material.opacity = k; }); },
    // funnel smoke streaming aft with the wind; whistle steam: wh = seconds since the whistle blew (-1 = none)
    fx(t, smokeK = 1, wh = -1) { G.updateMatrixWorld(true);
      smoke.forEach((sp, i) => { const ph = (t * .35 + i / smoke.length) % 1, b = body.localToWorld(funTop.clone()); sp.visible = smokeK > 0; sp.position.copy(b).add(v(Math.sin(i * 3.1) * ph * 2, ph * 6, -ph * 16).applyAxisAngle(v(0, 1, 0), G.rotation.y)); sp.scale.setScalar(1.6 + ph * 7); sp.material.opacity = smokeK * .5 * Math.sin(Math.PI * ph) ** .7; });
      steam.forEach((sp, i) => { const q = wh < 0 ? -1 : wh - i * .04; sp.visible = q > 0 && q < 1.4; if (!sp.visible) return; const b = body.localToWorld(whistleP.clone()); sp.position.copy(b).add(v((i % 3 - 1) * .3, q * 3.2 + i * .12, -q * 1.5 + .4).applyAxisAngle(v(0, 1, 0), G.rotation.y)); sp.scale.setScalar(.8 + q * 3); sp.material.opacity = .9 * Math.min(1, q * 6) * Math.max(0, 1 - q / 1.4); }); },
    hide() { G.visible = false; smoke.forEach(s => s.visible = false); steam.forEach(s => s.visible = false); },
  };
  return ship;
}

// ---------- the brigantine (Mary Celeste) ----------
function hullPaintSailC(o) {   // the girth texture: v 0 = rail cap .. .5 = waterline .. 1 = keel; u = along the hull (planks)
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
const whiteM = mat('#e8e0cc', { roughness: .8 }), blackM = mat('#1e1a18', { roughness: .6 }), whiteSM = mat('#e8e0cc', { roughness: .8 });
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
  for (let j = 0; j <= NG; j++) { const g = j / NG, side = g < .5 ? -1 : 1, q = Math.abs(g - .5) * 2, p = P3(0, q, side); tpos.push(p); tuv.push([.5 - p.x / B, (p.y - keel) / (top(0) - keel)]); if (j) tidx.push(0, j + 1, j); }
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
function nameSailC(name, port, w = 1024, h = 256, col = '#e8c45a', bg = null) { const c = P.cv(w, h), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.font = `${h * .42}px "Lilita One"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(name, w / 2, h * .38); if (port) { x.font = `${h * .2}px "Lilita One"`; x.fillText(port, w / 2, h * .76); } return c; }
// the whole ship. o: { hull, stripe, bottom, rail, seed, name, port, set: 'ghost' | 'full' }
export function makeShip(o = {}) {
  const G = new THREE.Group(), body = new THREE.Group(); G.add(body);   // G sits on the sea; body rolls and pitches
  const L = o.L || 31, B = o.B || 7.8, D = o.D || 1.7, H = hullParts(L, B, D, o);
  const hullM = new THREE.MeshStandardMaterial({ map: tex(hullPaintSailC(o)), roughness: .75, side: THREE.DoubleSide });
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
  for (const side of [-1, 1]) { const s = .86, z = zs(s), nb = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .5), new THREE.MeshStandardMaterial({ map: tex(nameSailC(o.name || 'MARY CELESTE', null, 1024, 200)), transparent: true, roughness: .6, depthWrite: false })); nb.position.set(side * (H.half(s) + .06), H.deckY(s) + .45, z); nb.rotation.y = side * Math.PI / 2 + side * -.28; body.add(nb); }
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
  const boomG = new THREE.Group(); boomG.position.set(0, 0, MZ); body.add(boomG); const rel = p => p.clone().sub(v(0, 0, MZ));   // boom and gaff swing about the mainmast
  spar(rel(boomA), rel(boomB), .14, .1, boomG); spar(rel(gaffA), rel(gaffB), .11, .08, boomG);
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
  if (!ghost) S.main = sail(boomG, rel(gaffA).add(v(0, -.2, -.3)), rel(gaffB).add(v(0, -.2, -.1)), rel(boomB).add(v(0, .2, .2)), rel(boomA).add(v(0, .25, -.3)), { wind: v(1, 0, .1).normalize(), depth: 1.5, seed: 43 });
  else { const fm = new THREE.Mesh(new THREE.CylinderGeometry(.32, .22, boomA.distanceTo(boomB) - .6, 10), new THREE.MeshStandardMaterial({ map: tex(sailC({ seed: 44 })), roughness: .95 })); fm.position.copy(rel(boomA)).lerp(rel(boomB), .5).add(v(0, .35, 0)); fm.quaternion.setFromUnitVectors(v(0, 1, 0), boomB.clone().sub(boomA).normalize()); fm.castShadow = true; boomG.add(fm); }   // the mainsail furled on the boom
  boomG.rotation.y = ghost ? .55 : -.25;   // unattended, the ghost ship's boom has swung out over the side
  // a few loose lines streaming from the torn yards (ghost only)
  const loose = []; if (ghost) for (let i = 0; i < 4; i++) { const g = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 3 + i, 4), ropeM); g.geometry.translate(0, -(3 + i) / 2, 0); g.position.set(-5 + i * 3.2, yards[i % 3].y, FZ + .5); body.add(g); loose.push(g); }
  const sails = Object.values(S);
  const ship = {
    G, body, H, S, sails, wheel, chocks, boomG, boat, cabin, loose, L, B, deckY: z => dyz(z), FZ, MZ, ghost,
    // float on the sea: heave with the height under the hull, pitch and roll with the slope; o.drift = forward speed (m/s), o.yaw
    float(t, o2 = {}) {
      const p = G.position; p.y = SEA.y; const yaw = G.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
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
  const m = new THREE.MeshStandardMaterial({ map: tex(hullPaintSailC({ hull: '#e8e0cc', stripe: '#3a5a7a', rail: '#6a4a2e', bottom: '#5a6a5a', seed: o.seed || 9, dirty: 'rgba(80,70,50,.3)' })), roughness: .8, side: THREE.DoubleSide });
  const out = new THREE.Mesh(H.outer, m); out.castShadow = true; body.add(out); body.add(new THREE.Mesh(H.transom, m));
  const inside = new THREE.Mesh(H.deck, new THREE.MeshStandardMaterial({ map: tex(plankTex('#9a7a52', 21, 8)), roughness: .9, side: THREE.DoubleSide })); body.add(inside);
  body.add(new THREE.Mesh(H.rail, mat('#6a4a2e', { side: THREE.DoubleSide })));
  for (const z of [-1.1, 0, 1.0]) box(1.4, .06, .28, mat('#8a6a46'), 0, .38, z, body);
  const oars = []; for (const s of [-1, 1]) { const oar = new THREE.Group(); oar.position.set(s * .8, .55, -.1); body.add(oar); const sh = spar(v(0, 0, 0), v(s * 2.6, -.6, 0), .03, .03, oar, mat('#c8a878')); const bl = box(.5, .03, .16, mat('#c8a878'), s * 2.7, -.62, 0, oar); oars.push(oar); }
  return { G, body, H, oars, float(t, x, z, k = 1) { G.position.set(x, SEA.y, z); const [gx, gz] = seaSlope(x, z, t); body.position.y = seaH(x, z, t) * k - .1; body.rotation.x = -gz * .6 * k; body.rotation.z = gx * .8 * k; } };
}

// ---------- the distress flare ----------
export const FLARE = (() => { const g = new THREE.Group(); g.visible = false; scene.add(g);   // hidden until a shot fires it
  const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ff3a1e', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.add(star);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffd0b0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.add(core);
  const trail = [...Array(22)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, color: '#d8d0cc', transparent: true, depthWrite: false })); g.add(s); return s; });
  const light = new THREE.PointLight('#ff4020', 0, 160, 1.2); g.add(light);
  return { g, star, core, trail, light, set(q, from, to) { g.visible = q > 0; if (q <= 0) { light.intensity = 0; return; }
    const climb = Math.min(1, q / .45), p = from.clone().lerp(to, 1 - (1 - climb) ** 2); p.y -= Math.max(0, q - .45) * 2.2;
    const burst = q > .45, fadeK = Math.max(0, Math.min(1, 1.6 - q * .6));
    star.position.copy(p); core.position.copy(p); star.scale.setScalar(burst ? 9 : 2.4); core.scale.setScalar(burst ? 2.6 : 1.1); star.material.opacity = core.material.opacity = fadeK;
    light.position.copy(p); light.intensity = (burst ? 260 : 80) * fadeK * (g.userData.lk ?? 1);
    trail.forEach((s, i) => { const u = i / trail.length * climb, tp = from.clone().lerp(to, 1 - (1 - u) ** 2); s.position.copy(tp).add(v(Math.sin(i) * .3 * (climb - u), 0, 0)); s.scale.setScalar(.6 + (climb - u) * 4); s.material.opacity = .45 * (1 - (climb - u) * .8) * fadeK; }); } };
})();
