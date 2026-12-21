// Paper Mysteries film engine: the shot runner. Reads film.json (written by the director bot) and voice/words.json (the voice bot),
// builds the sets the film uses, makes the cast, and plays the shots: timing from the narration's words, the camera from the
// set's views (with push-ins, framing on a character's face, handheld), the cast placed on the set's spots, overlays, captions
// at 74%, screen effects. Exposes the render contract: window.READY, window.render(t), window.DUR, window.EV (sound cues).
//   index.html?dir=<folder with film.json and voice/words.json>   (default: this folder)
import * as E0 from './core.js';
import * as O from './overlays.js';
import { SEA, seaSet } from './sets/sea_kit.js';
import { makeAnimal, ANIMALS } from './animals.js';
const { THREE, scene, camera, post, W: SW, H: SH, ox, v, mulberry, makeChar, walk: walk0, run: run0, mood, caption, shadowBox, Q, puffT } = E0;

// ---------- defaults for a character spec (the director writes only what matters) ----------
const SPEC0 = { kind: 'suit', main: '#3a3a44', trouser: '#2a2a30', leg: 'trouser', shoe: '#120f0c', hat: 'none', hatCol: '#2a2420', skin: '#f2cca8', hair: '#4a3a2e', hairStyle: 'tufts', face: {} };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
const twos = t => Math.floor(t * 12) / 12;
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9']/g, '');
const keep = fn => (r, ph, en) => { const y = r.root.rotation.y, sc = r.root.scale.x; fn(r, ph, en); r.root.rotation.y = y; r.root.scale.setScalar(sc); };
const walk = keep(walk0), run = keep(run0);

// catalog mode (?catalog=1): build every set and list what a director can use, for the AI bots
async function catalog() {
  const names = await fetch('./sets/index.json').then(r => r.json()), out = { sets: {} };
  for (const n of names) { const mod = await import(`./sets/${n}.js`); const S = mod.build({ ...E0, scene, opts: {} }); S.group.visible = false;
    out.sets[n] = { desc: mod.desc, opts: mod.opts || {}, views: Object.fromEntries(Object.entries(S.views).map(([k, vw]) => [k, { desc: vw.desc, mood: vw.mood, spots: Object.keys(vw.spots || {}), path: !!vw.path, lit: !!vw.lit, rain: !!vw.rain }])) }; }
  out.moods = E0.MOOD_NAMES; out.icons = O.ICON_NAMES;
  window.CATALOG = out; window.READY = true; window.DUR = 1; window.render = () => {};
}
export async function start() {
  if (Q.has('catalog')) return catalog();
  const dir = (Q.get('dir') || '.').replace(/\/$/, '');
  const [film, WORDS] = await Promise.all([fetch(`${dir}/film.json`).then(r => r.json()), fetch(`${dir}/voice/words.json`).then(r => r.json())]);
  await Promise.all([document.fonts.load('96px "Lilita One"'), document.fonts.load('32px "IM Fell English"'), document.fonts.load('40px "Fredoka"').catch(() => {})]);
  await document.fonts.ready;
  E0.LOOK.real = film.look === 'real' || E0.Q.get('look') === 'real';   // the realistic light (sky light, AO, rim, grade): core.js
  if ((film.shots || []).some(s => s.overlay?.type === 'map')) await O.loadGeo();

  // ---------- timing: each voice line placed after the last, with a breath between ----------
  const L = Object.fromEntries(WORDS.map(l => [l.id, l]));
  const P = {}; { let t0 = film.lead ?? 0; WORDS.forEach((l, i) => { P[l.id] = t0; const nx = WORDS[i + 1]; t0 += l.speech1 + (nx ? (film.gaps?.[nx.id] ?? .25) : 0); }); }
  const end = id => P[id] + L[id].speech1;
  // the time a word starts: "word" or "word#2" (the second time it is said in that line); falls back to the line's start
  const at = (id, w, edge = 't0') => { const l = L[id]; if (!l) return 0; if (w == null || w === '') return P[id];
    const [ww, nn] = String(w).split('#'), k = Math.max(0, (+nn || 1) - 1), m = l.words.filter(x => norm(x.w).startsWith(norm(ww)));
    if (!m[k]) { console.warn(`no word "${w}" in ${id}`); return P[id]; } return P[id] + m[k][edge]; };
  const last = WORDS[WORDS.length - 1].id, OUT = end(last) + (film.tail ?? .25);
  const DUR = Math.ceil((OUT + .05) * 24) / 24;

  // ---------- the sets: each built once, in its own group; only the shot's set is shown ----------
  const used = [...new Set(film.shots.map(s => s.set))];
  const SETS = {};
  for (const name of used) { const mod = await import(`./sets/${name}.js`); SETS[name] = mod.build({ ...E0, scene, opts: film.sets?.[name] || {} }); SETS[name].group.visible = false; }

  // ---------- the cast ----------
  const CAST = {}, RIG = {};
  const newAnimal = (kind, sp = {}, seed = 5) => { const r = makeAnimal(THREE, E0.cardMesh, E0.P, { ...sp, kind, seed }); r.root.userData.isRig = true; scene.add(r.root); r.root.visible = false; return r; };
  for (const [id, sp] of Object.entries(film.cast || {})) {
    if (ANIMALS.includes(sp.kind)) { CAST[id] = { ...sp, animal: true, name: sp.name || id }; RIG[id] = newAnimal(sp.kind, { col: sp.main || sp.col, mane: sp.hair || sp.mane, saddle: sp.saddle }, id.length * 13 + 5); continue; }
    const who = { ...SPEC0, ...sp, face: { ...(sp.face || {}) }, seed: sp.seed ?? (id.length * 17 + 3) }; CAST[id] = who; RIG[id] = makeChar(who); scene.add(RIG[id].root); RIG[id].root.visible = false; }
  // a hand-written script (film.script): its setup() gets the sets, the cast and the engine, and returns per-shot functions;
  // a shot with "hand": "<name>" calls that function every frame, after the normal staging, to take over the camera, the
  // acting, props and effects. It may also give extra sound cues (events) and moves (for the picture gate).
  const HANDMOD = film.script ? await import(`${dir.startsWith(".") || dir.startsWith("/") ? dir : "./" + dir}/${film.script}`) : null;
  let HAND = {};
  // a rider's mount: "ride:horse" / "ride:mule" makes one for that rider (colour from mount_col); "ride:<animal cast id>" uses that animal
  const MOUNT = {};
  for (const sh of film.shots || []) for (const c of sh.cast || []) { const [act, arg] = String(c.action || '').split(':'); if (act !== 'ride') continue;
    const key = RIG[arg]?.animal ? arg : `${c.who}:${arg || 'horse'}:${c.mount_col || ''}`; if (!MOUNT[key] && !RIG[arg]?.animal) MOUNT[key] = newAnimal(ANIMALS.includes(arg) ? arg : 'horse', { col: c.mount_col }, c.who.length * 11 + 3); c._mount = key; }
  const mountOf = c => c._mount ? (MOUNT[c._mount] || RIG[c._mount]) : null;
  const puffs = [...Array(12)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: '#b8b0a4', transparent: true, depthWrite: false, depthTest: false, opacity: 0, toneMapped: true })); scene.add(s); s.visible = false; return s; });

  // ---------- captions: 1-3 words, break on pauses and punctuation; keywords in gold ----------
  const KEY = new Set((film.keywords || []).map(norm));
  const CH = [];
  for (const l of WORDS) { let cur = null;
    l.words.forEach((w, i) => { const gap = i ? w.t0 - l.words[i - 1].t1 : 99;
      if (!cur || cur.words.length >= 3 || gap > .2 || (/[.,!?:;]$/.test(l.words[i - 1]?.w || '') && cur.words.length >= 1)) { cur = { words: [], times: [], key: [], line: l.id }; CH.push(cur); }
      cur.key.push(KEY.has(norm(w.w)) ? cur.words.length : -1);
      cur.words.push(w.w.toUpperCase().replace(/(\d):(\d)/g, '$1\u2236$2').replace(/[.!?:;"“”]/g, '').replace(/\u2236/g, ':').replace(/,$/, '')); cur.times.push(P[l.id] + w.t0); cur.t1 = P[l.id] + w.t1; }); }
  CH.forEach((c, i) => { c.t0 = c.times[0]; const nx = CH[i + 1]; c.end = nx && nx.line === c.line ? nx.times[0] : c.t1 + .35; c.key = c.key.filter(k => k >= 0); });

  // ---------- the shots: each starts on its word and runs to the next shot ----------
  const SH0 = film.shots.map((s, i) => ({ ...s, i, t0: i === 0 ? 0 : at(s.line, s.from_word) - (s.lead ?? .06) }));
  SH0.forEach((s, i) => { s.t1 = i + 1 < SH0.length ? SH0[i + 1].t0 : DUR + 1; s.set0 = SETS[s.set]; s.view0 = s.set0?.views[s.view];
    if (!s.view0) throw new Error(`shot ${i}: no view "${s.view}" in set "${s.set}"`);
    s.atW = w => at(s.line, w); s.sh = { t0: s.t0, t1: s.t1, props: s.props || {} };
    for (const [k, val] of Object.entries(s.props || {})) { if (k.endsWith('_word')) s.sh[k.slice(0, -5)] = s.atW(val); else s.sh[k] = val; }
    s.shakeT = s.camera?.shake_word ? s.atW(s.camera.shake_word) : null;
    s.lightT = (s.fx || []).filter(f => String(f).startsWith('lightning')).map(f => String(f).includes(':') ? s.atW(String(f).split(':')[1]) : s.t0 + .1); });

  if (HANDMOD) HAND = HANDMOD.setup({ ...E0, E0, scene, camera, SETS, RIG, CAST, SH0, P, L, at, end, DUR, OUT, ss, lerp, clamp, twos, walk, run, O }) || {};

  // ---------- helpers ----------
  const tA = v(0, 0, 0), tB = v(0, 0, 0), up = v(0, 1, 0), qW = new THREE.Quaternion();
  function camSet(pos, tgt, fov) { camera.fov = fov; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt); camera.updateProjectionMatrix(); }
  // the set's local frame for a ride view (a ship's deck, a boat): points given there are turned into the world
  const rideObj = view => view.ride ? view.ride.obj() : null;
  const toWorld = (obj, p) => { obj.updateWorldMatrix(true, false); return p.clone().applyMatrix4(obj.matrixWorld); };
  function spotPos(s, view, name, i, n, tgt) {
    const sp = (view.spots || {})[name] ?? (name == null ? Object.values(view.spots || {})[i] : null);
    if (sp) return sp.length === 3 ? v(sp[0], sp[1], sp[2]) : v(sp[0], null, sp[1]);
    // no spot: stand in a row across the camera's view, at the point it looks at
    camera.updateMatrixWorld(); const m = camera.matrixWorld.elements, right = v(m[0], 0, m[2]).normalize();
    const p = tgt.clone().add(right.multiplyScalar((i - (n - 1) / 2) * .8)); return v(p.x, null, p.z);
  }
  function place(r, c, pos, view, obj, s) {
    const ground = view.ride?.ground || s.set0.ground || (() => 0);
    const y = pos.y ?? ground(pos.x, pos.z) - .02;
    if (obj) obj.add(r.root); else scene.add(r.root);
    r.root.visible = true; r.root.position.set(pos.x, y, pos.z); r.root.scale.setScalar(c.scale ?? 1);
  }
  function faceCam(r, yawOff = 0) { const par = r.root.parent; par.updateWorldMatrix(true, false); const lc = par.worldToLocal(camera.position.clone()), p = r.root.position; r.root.rotation.set(0, Math.atan2(lc.x - p.x, lc.z - p.z) + yawOff, 0); }
  const headW = r => { r.headG.updateWorldMatrix(true, false); return r.headG.getWorldPosition(v(0, 0, 0)).add(v(0, .22 * Math.abs(r.root.scale.y), 0)); };
  // a pose for each action, on twos
  function pose(r, c, s, t, tc, ph) {
    const a = String(c.action || 'stand'), [act, arg] = a.split(':');
    if (r.animal) { r.rest(); r.gait(ph * 7, act === 'run' ? 3 : act === 'trot' ? 2 : act === 'walk' ? 1 : 0, tc); return; }
    if (act === 'walk' || act === 'drag') walk(r, ph * (act === 'drag' ? 5 : 7.5)); else if (act === 'run') run(r, ph * 11); else r.rest();
    if (act === 'ride') { r.hipL.rotation.z = -.55; r.hipR.rotation.z = .55; r.shR.rotation.z = .55; r.shL.rotation.z = -.55; r.bodyG.rotation.z = Math.sin(tc * 9) * .02; }
    if (act === 'stab') { r.hold('dagger', 1); const k = Math.max(0, Math.sin(tc * 7)); r.shR.rotation.z = 1.0 + k * 1.2; r.bodyG.rotation.z = -.05 - k * .06; }
    if (act === 'fight') { r.hold(arg === 'sword' ? 'sword' : 'dagger', 1); r.shR.rotation.z = 1.5 + Math.sin(tc * 8) * .8; r.shL.rotation.z = -1.3 - Math.sin(tc * 8 + 2) * .6; r.bodyG.rotation.z = Math.sin(tc * 4) * .07; }
    if (act === 'row') { const k = Math.sin(tc * 3.2); r.shR.rotation.z = 1.0 + k * .45; r.shL.rotation.z = -1.0 - k * .45; r.bodyG.rotation.x = k * .12; }
    if (act === 'dig') { r.hold('shovel', 1); const k = Math.sin(tc * 4); r.shR.rotation.z = .6 + k * .5; r.bodyG.rotation.x = .1 + k * .08; }
    if (act === 'carry') { r.shR.rotation.z = 1.25; r.shL.rotation.z = -1.25; r.bodyG.rotation.x = -.05; }
    if (act === 'drag') { r.shR.rotation.z = .35; r.shL.rotation.z = -.35; r.bodyG.rotation.z = .1; }
    if (act === 'kneel') { r.bodyG.position.y = -.16; r.hipL.rotation.z = -1.1; r.hipR.rotation.z = 1.1; }
    if (act === 'pray') { r.bodyG.position.y = -.16; r.hipL.rotation.z = -1.1; r.hipR.rotation.z = 1.1; r.shR.rotation.z = .9; r.shL.rotation.z = -.9; r.headG.rotation.x = .1; }
    if (act === 'point') r.shR.rotation.z = 1.45 + Math.sin(tc * 3) * .04;
    if (act === 'wave') r.shR.rotation.z = 2.4 + Math.sin(tc * 9) * .35;
    if (act === 'hail') { r.shR.rotation.z = 2.4; r.shL.rotation.z = -2.4; }
    if (act === 'hands_up' || act === 'shock') { r.shR.rotation.z = 2.3 + Math.sin(tc * 7) * .08; r.shL.rotation.z = -2.3 - Math.sin(tc * 7) * .08; }
    if (act === 'shrug') { r.shR.rotation.z = .7; r.shL.rotation.z = -.7; r.headG.rotation.z = .12; }
    if (act === 'think') { r.shR.rotation.z = 2.6; r.headG.rotation.z = -.1; }
    if (act === 'cower') { r.bodyG.rotation.x = .15; r.shR.rotation.z = 2.0; r.shL.rotation.z = -2.0; r.bodyG.scale.y = .94; }
    if (act === 'hold' && arg) { r.hold(arg, 1); if (arg === 'binoculars') { r.shR.rotation.z = 2.05; r.shL.rotation.z = -2.05; } else if (arg === 'lantern' || arg === 'torch') r.shR.rotation.z = 1.1; else if (arg === 'dagger' || arg === 'sword') r.shR.rotation.z = .9; else r.shR.rotation.z = .5; }
    // breathing: everyone sways a little (never stock-still)
    const b = tc * 2.2 + (c.who.length * 1.7); r.headG.rotation.z += Math.sin(b) * .02; r.shL.rotation.z += Math.sin(b * .9) * .035; r.shR.rotation.z -= Math.sin(b * .8 + 1) * .035;
  }
  function hideAll() { for (const r of [...Object.values(RIG), ...Object.values(MOUNT)]) { r.rest(); r.root.visible = false; for (const k in r.props) r.drop(k); } puffs.forEach(p => p.visible = false); for (const S of Object.values(SETS)) S.group.visible = false; }

  // ---------- stage one frame: the set, the camera, the cast posed and placed (no drawing yet) ----------
  const isLie = c => String(c.action || '').split(':')[0] === 'lie';
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qC = new THREE.Quaternion(), X1 = v(1, 0, 0), Z1 = v(0, 0, 1), Y1 = v(0, 1, 0);
  // lying down: the paper figure laid on its back (tilted up toward the camera so a low camera still reads it), head to one side
  function layDown(r, c) {
    const yaw = r.root.rotation.y, sc = c.scale ?? 1;
    r.root.quaternion.copy(qA.setFromAxisAngle(Y1, yaw)).multiply(qB.setFromAxisAngle(X1, -1.2)).multiply(qC.setFromAxisAngle(Z1, Math.PI / 2));
    // centre the body on its spot (the feet are the pivot) and lift it off the ground
    r.root.position.add(v(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(.75 * sc)); r.root.position.y += .06 * sc;
  }
  const ACT = c => String(c.action || 'stand').split(':');
  // moving along the view's path (or from spot to spot): walkers, runners, draggers, and riders given somewhere to go
  const moving = (c, view) => { const [a] = ACT(c); return ['walk', 'run', 'trot', 'drag'].includes(a) || (a === 'ride' && (!!c.to || (!!view.path && c.spot === 'path'))); };
  // an animal (or a mount) shows its side to the camera, turned to the way it goes on screen (or c.facing)
  function profile(r, c, sc, p0, p1) {
    faceCam(r); let left = c.facing === 'left';
    if (p0 && p1) { const a = p0.clone().project(camera), b = p1.clone().project(camera); if (Math.abs(b.x - a.x) > 1e-4) left = b.x < a.x; }
    r.root.scale.set(left ? -sc : sc, sc, sc);
  }
  let HIDDEN = [];
  function stage(t, fix) {
    hideAll(); for (const m of HIDDEN) m.visible = true; HIDDEN = [];
    const s = SH0.find(x => t >= x.t0 && t < x.t1) || SH0[SH0.length - 1], view = s.view0, S = s.set0, tc = twos(t);
    const dur = Math.max(.3, s.t1 - s.t0), lin = clamp((t - s.t0) / dur), mv = s.camera?.move || 'drift';
    let u = mv === 'static' ? .5 : ss(0, 1, lin);
    S.group.visible = true; S.reset?.(t, s.sh);
    // the sea: on in sets that have one, at the set's sea level
    if (S.seaY != null) { SEA.y = S.seaY; seaSet(t, { amp: view.sea?.amp ?? 1.2, foam: view.sea?.foam ?? 1 }); } else seaSet(t, { on: false });
    view.frame?.(t, u, s.sh);
    // the camera: the view's own move, then the shot's push in / pull out / drift
    let [pos, tgt, fov] = view.cam(u); pos = pos.clone(); tgt = tgt.clone();
    const obj = rideObj(view);
    if (obj && !view.ride.camWorld) { pos = toWorld(obj, pos); tgt = toWorld(obj, tgt); }
    const d = tgt.clone().sub(pos);
    if (mv === 'push_in') { pos.addScaledVector(d, lerp(0, .18, lin)); fov *= lerp(1, .9, lin); }
    if (mv === 'pull_out') { pos.addScaledVector(d, lerp(.15, -.05, lin)); fov *= lerp(.9, 1.04, lin); }
    if (mv === 'pan_left' || mv === 'pan_right') { const side = mv === 'pan_left' ? -1 : 1, r0 = v(d.z, 0, -d.x).normalize().multiplyScalar(d.length() * .08 * side); tgt.addScaledVector(r0, lerp(-1, 1, lin)); }
    if (mv === 'rise') { pos.y += lerp(-.08, .12, lin) * d.length(); }
    camSet(pos, tgt, fov);
    // the cast on their spots
    const list = (s.cast || []).filter(c => RIG[c.who]);
    const placed = [], seated = new Map();   // a mount carries up to two riders: the second sits behind the first
    list.forEach((c, i) => {
      const r = RIG[c.who], vt = c.vanish_word ? s.atW(c.vanish_word) : null, ap = c.appear_word ? s.atW(c.appear_word) : null;
      if (ap != null && t < ap) return;
      let k = 0, gone = false; if (vt != null) { k = ss(vt, vt + .12, t); if (k >= 1) gone = true; }   // gone: still placed (the camera keeps its aim on the spot), never drawn
      let pos2, p0 = null, p1 = null; const mv2 = moving(c, view);
      if (mv2 && view.path && (c.spot == null || c.spot === 'path') && !c.to) { const p = view.path(lin), a = view.path(Math.max(0, lin - .02)), b = view.path(Math.min(1, lin + .02)); pos2 = v(p[0], p[1], p[2]); p0 = v(a[0], a[1], a[2]); p1 = v(b[0], b[1], b[2]); }
      else if (mv2 && c.to) { const a = spotPos(s, view, c.spot, i, list.length, tgt), b = spotPos(s, view, c.to, i, list.length, tgt); pos2 = a.clone().lerp(b, lin); pos2.y = a.y; p0 = a; p1 = b; }
      else pos2 = spotPos(s, view, c.spot, i, list.length, tgt);
      const M = mountOf(c);
      if (M && ACT(c)[0] === 'ride') {   // the mount stands on the spot, the rider sits in its saddle
        const nth = seated.get(M) || 0; seated.set(M, nth + 1); if (!nth) place(M, c, pos2, view, obj, s);
        M.bodyG.add(r.root); r.root.visible = true; r.root.position.copy(M.saddle).add(v(-.42 * nth, -.3 + .04 * nth, .02 - .03 * nth)); r.root.rotation.set(0, 0, 0); r.root.scale.setScalar(1);
      } else place(r, c, pos2, view, obj, s);
      if (gone) { r.root.scale.setScalar(c.scale ?? 1); puffAt(i, headW(r), t - vt); r.root.visible = false; return; }   // the puff's place is worked out from this frame alone: the renderer draws 2 s chunks in separate pages, so nothing may carry over from earlier frames
      placed.push({ r, c, i, k, vt, M: M && ACT(c)[0] === 'ride' ? M : null, p0, p1 });
    });
    // framing on a face: the camera comes in on the character's head, which sits at 40% of the frame (clear of the captions);
    // someone lying down is filmed from above
    const fr = s.frame, fo = fr && fr.type !== 'wide' && RIG[fr.on], foC = fo && list.find(c => c.who === fr.on), foLie = foC && isLie(foC);
    // pose everyone first (rest() clears the turn and scale), so the head is where it will be drawn
    for (const { r, c, M } of placed) { pose(r, c, s, t, tc, t - s.t0); if (M) { const pace = c.pace || (moving(c, view) ? 'run' : 'stand'); pose(M, { ...c, action: pace === 'gallop' ? 'run' : pace }, s, t, tc, t - s.t0); M.root.scale.setScalar(c.scale ?? 1); } else r.root.scale.setScalar(c.scale ?? 1); }
    const turn = () => { for (const { r, c, i, M, p0, p1 } of placed) {
      const yaw = c.turn ?? 0;
      if (M) { profile(M, c, c.scale ?? 1, p0, p1); continue; }
      if (r.animal) { profile(r, c, c.scale ?? 1, p0, p1); continue; }
      if ((c.action === 'walk' || c.action === 'run') && view.path) { const p0 = view.path(Math.max(0, lin - .02)), p1 = view.path(Math.min(1, lin + .02)); r.root.rotation.set(0, Math.atan2(p1[0] - p0[0], p1[2] - p0[2]) + yaw, 0); }
      else if ((c.action === 'walk' || c.action === 'run') && c.to) { const a = r.root.position, b = spotPos(s, view, c.to, i, list.length, tgt); r.root.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z) + yaw, 0); }
      else faceCam(r, yaw);
      if (isLie(c)) { const q0 = r.userData0 || (r.userData0 = v(0, 0, 0)); q0.copy(r.root.position); layDown(r, c); }
    }
    // carrying someone (held across the arms) or dragging them (laid on the ground behind, pulled along)
    for (const { r, c, p0, p1 } of placed) { const [act, arg] = ACT(c); if ((act !== 'carry' && act !== 'drag') || !arg) continue;
      const tp = placed.find(p => p.c.who === arg); if (!tp) continue; const T = tp.r, sc = c.scale ?? 1;
      if (act === 'carry') { T.root.position.copy(r.root.position).add(v(0, .92 * sc, 0)); faceCam(T); const yw = T.root.rotation.y;
        T.root.quaternion.copy(qA.setFromAxisAngle(Y1, yw)).multiply(qC.setFromAxisAngle(Z1, Math.PI / 2)); T.root.position.add(v(Math.sin(yw), 0, Math.cos(yw)).multiplyScalar(.22)).add(v(Math.cos(yw), 0, -Math.sin(yw)).multiplyScalar(.7 * sc)); }
      else { camera.updateMatrixWorld(); const m = camera.matrixWorld.elements, right = v(m[0], 0, m[2]).normalize();
        let sgn = 1; if (p0 && p1) { const a = p0.clone().project(camera), b = p1.clone().project(camera); sgn = b.x >= a.x ? 1 : -1; }
        T.root.position.copy(r.root.position).addScaledVector(right, -sgn * .55 * sc); T.root.position.y = r.root.position.y; faceCam(T); layDown(T, tp.c); T.userData0 = null; }
    } };
    const unLay = () => { for (const { r, c } of placed) if (isLie(c) && r.userData0) r.root.position.copy(r.userData0); };
    turn();
    let look = tgt.clone();
    if (fo && foC && (fo.root.visible || foC.vanish_word)) {   // after a vanishing the camera stays where it was
      const h = headW(fo), visH = fr.type === 'closeup' ? .75 : 1.7, f2 = fr.type === 'closeup' ? 34 : 40;
      const dist = (visH / 2) / Math.tan(f2 * Math.PI / 360) * (mv === 'push_in' ? lerp(1.08, .94, lin) : mv === 'pull_out' ? lerp(.94, 1.08, lin) : lerp(1.02, .98, lin));
      const dir = camera.position.clone().sub(h); dir.y = 0; if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1); dir.normalize();
      let cp, tg;
      if (foLie) { tg = h.clone(); cp = h.clone().addScaledVector(dir, dist * .55).add(v(0, dist * .85, 0)); look = h.clone(); }
      else {
        // someone else standing between the camera and the face would fill the frame with a huge blurred head: swing round them
        const others = placed.filter(p => p.r !== fo && p.r.root.visible && !isLie(p.c)).map(p => headW(p.r));
        const blocked = d => others.some(o => { const w = o.clone().sub(h); w.y = 0; const along = w.dot(d); if (along < .15 || along > dist + .3) return false;
          return w.addScaledVector(d, -along).length() < .55 + .25 * along / dist; });
        if (blocked(dir)) for (const a of [.45, -.45, .8, -.8, 1.2, -1.2]) { const d2 = dir.clone().applyAxisAngle(v(0, 1, 0), a); if (!blocked(d2)) { dir.copy(d2); break; } }
        dir.y = Math.max(0, (camera.position.y - h.y) / Math.max(.01, camera.position.distanceTo(h)) * .3); dir.normalize();
        tg = h.clone().add(v(0, -visH * .1, 0)); cp = h.clone().addScaledVector(dir, dist); cp.y = h.y + .02; look = h.clone().add(v(0, -(fr.type === 'closeup' ? .075 : .17), 0)); }
      camSet(cp, tg, f2);
      unLay(); turn();   // face the new camera
    }
    for (const { r, c, k, vt, i } of placed) {
      const emo = c.emo2 && c.emo2_word && t >= s.atW(c.emo2_word) ? c.emo2 : (c.emo || (isLie(c) ? 'dead' : 'calm'));
      const lk = c.look2 && c.emo2_word && t >= s.atW(c.emo2_word) ? c.look2 : (c.look || [0, 0]);
      r.face({ emo, look: lk, k: tc });
      if (k > 0) { r.root.scale.setScalar(c.scale ?? 1); const hp = headW(r); r.root.scale.set((c.scale ?? 1) * (1 - k * .7), (c.scale ?? 1) * (1 - k), (c.scale ?? 1) * (1 - k * .7)); puffAt(i, hp, t - vt); if (k > .4) r.root.visible = false; }   // the puff stays where the head was, not where the shrinking head sinks to
    }
    // camera life: handheld drift, the swell, a shake on a word
    const hh = s.camera?.handheld ?? view.handheld ?? .6;
    camera.position.x += Math.sin(t * 1.9) * .012 * hh; camera.position.y += Math.sin(t * 1.4 + 1) * .01 * hh;
    if (view.bob) { camera.position.y += Math.sin(t * 1.1) * .35 * view.bob; camera.position.x += Math.sin(t * .8 + 1) * .15 * view.bob; }
    if (obj && view.ride.ride && !view.ride.camWorld) { const upW = up.clone().applyQuaternion(obj.getWorldQuaternion(qW)); camera.up.copy(v(0, 1, 0).lerp(upW, view.ride.ride)); }
    if (s.shakeT != null) { const a = t - s.shakeT, kk = a >= 0 ? Math.exp(-a * 7) : 0; camera.position.x += Math.sin(t * 90) * .05 * kk; camera.position.y += Math.cos(t * 77) * .05 * kk; }
    // the camera operator's fix for this shot: step back (or widen) until everyone who must be seen is in frame, and lift out
    // small things (a tombstone, a column, a tree) that stand between the camera and them
    if (fix) {
      if (fix.aim) look.add(fix.aim);
      if (fix.k !== 1) { const off = camera.position.clone().sub(look); camera.position.copy(look).addScaledVector(off, fix.k); }
      if (fix.fov) { camera.fov = fix.fov; camera.updateProjectionMatrix(); }
      for (const m of fix.hide) { if (m.visible) { m.visible = false; HIDDEN.push(m); } }
    }
    camera.lookAt(look);
    camera.updateMatrixWorld();
    HAND._frame?.({ t, s, lin });   // every frame, hand shot or not: the script resets its own props
    const hf = s.hand && HAND[s.hand] ? HAND[s.hand]({ t, s, lin, u: t - s.t0, at: s.atW, tc, placed, headW, look }) || {} : {};
    if (s.hand && !HAND[s.hand]) console.warn(`no hand "${s.hand}"`);
    camera.updateMatrixWorld();
    const focus = hf.focus || (fo && (fo.root.visible || foC?.vanish_word) ? headW(fo) : tgt);   // focus stays on the spot someone vanished from
    return { s, view, S, lin, fo, fr, focus, look, placed, mv, hf };
  }

  // ---------- the camera operator: worked out once per shot, from its start, middle and end ----------
  const box3 = new THREE.Box3(), ray = new THREE.Raycaster(), ndc = v(0, 0, 0); ray.camera = camera;
  // only solid meshes block (sprites, lines and points never do)
  const solids = root => { const out = []; root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible) out.push(o); }); return out; };
  const cast_ = (objs) => { try { return ray.intersectObjects(objs, false); } catch (e) { return []; } };
  const isRig = o => { for (let p = o; p; p = p.parent) if (p.userData.isRig) return true; return false; };
  for (const r of Object.values(RIG)) r.root.userData.isRig = true;
  // the parts of a character that must be in frame: the head with its hat (always), the whole body in a wide shot
  function needBoxes(ctx, samp) {
    const out = [], { placed, fo, fr } = ctx; scene.updateMatrixWorld(true);
    const who = fo && fo.root.visible ? placed.filter(p => p.r === fo) : placed.filter(p => p.r.root.visible && !(p.vt != null) && !(moving(p.c, ctx.view) && samp !== 1));
    for (const { r, c } of who) {
      r.root.updateMatrixWorld(true);
      out.push({ b: box3.clone().setFromObject(r.headG), head: !r.animal });
      if (!fo && !isLie(c)) out.push({ b: box3.clone().setFromObject(r.bodyG), head: false });
      const M = mountOf(c); if (!fo && M && M.root.visible) out.push({ b: box3.clone().setFromObject(M.bodyG), head: false });
    }
    return out;
  }
  function fits(boxes) {
    camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    for (const { b, head } of boxes) {
      for (let k = 0; k < 8; k++) {
        ndc.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).project(camera);
        if (ndc.z > 1 || ndc.z < -1) return false;
        if (Math.abs(ndc.x) > .9) return false;
        if (ndc.y > .9) return false;
        if (head && ndc.y < -.42) return false;    // heads stay above the captions (74% down the frame)
      }
    }
    return true;
  }
  function blockers(ctx) {
    const hits = new Set(), objs = solids(ctx.S.group).filter(o => !isRig(o));
    for (const { r } of ctx.placed) { if (!r.root.visible) continue; if (ctx.fo && ctx.fo.root.visible && r !== ctx.fo) continue;
      r.root.updateMatrixWorld(true); box3.setFromObject(r.bodyG); const pts = [headW(r), box3.getCenter(v(0, 0, 0))];
      for (const p of pts) { const dir = p.clone().sub(camera.position), L = dir.length(); ray.set(camera.position, dir.normalize()); ray.far = L - .15; ray.near = .05;
        for (const h of cast_(objs)) { const o = h.object; if (!o.visible || isRig(o) || !o.isMesh) continue;
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
          const rad = o.geometry.boundingSphere.radius * Math.max(...o.getWorldScale(v(0, 0, 0)).toArray());
          const lampy = [o.parent, o.parent?.parent].some(g => g && g.children.some(k => k.isLight || k.isSprite)) || (o.material?.emissiveIntensity > 0 && o.material?.emissive?.getHex());
          if (rad < 4.5 && !lampy) hits.add(o); break; } } }
    return [...hits];
  }
  window._fitDbg = t => { const s = SH0.find(x => t >= x.t0 && t < x.t1); const ctx = stage(t, null), bx = needBoxes(ctx, 1); camera.updateMatrixWorld();
    return bx.map(({ b, head }) => { const out = []; for (let k = 0; k < 8; k++) { ndc.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).project(camera); out.push(ndc.toArray().map(x => +x.toFixed(2))); } return { head, min: b.min.toArray().map(x => +x.toFixed(2)), max: b.max.toArray().map(x => +x.toFixed(2)), out }; }); };
  function computeFix(s) {
    const fix = { k: 1, fov: null, hide: [] }, ends = [s.t0 + .04, (s.t0 + Math.min(s.t1, DUR)) / 2, Math.min(s.t1, DUR) - .04];
    if (!(s.cast || []).some(c => RIG[c.who])) return fix;
    let kMax = 1, fovMax = 0;
    // aim: turn the camera (sideways only) so the people who must be seen are centred, when the view was set up for another spot
    { const ctx = stage(ends[1], null), boxes = needBoxes(ctx, 1);
      if (boxes.length && !(ctx.fo && ctx.fo.root.visible)) { const cen = v(0, 0, 0); boxes.forEach(({ b }) => cen.add(b.getCenter(v(0, 0, 0)))); cen.multiplyScalar(1 / boxes.length);
        camera.updateMatrixWorld(); const m = camera.matrixWorld.elements, right = v(m[0], 0, m[2]).normalize(); const d = right.dot(cen.clone().sub(ctx.look));
        if (Math.abs(d) > .25) fix.aim = right.multiplyScalar(d); } }
    ends.forEach((ts, samp) => {
      const ctx = stage(ts, fix.aim ? { k: 1, fov: null, hide: [], aim: fix.aim } : null), boxes = needBoxes(ctx, samp); if (!boxes.length) return;
      const p0 = camera.position.clone(), L = ctx.look.clone(), f0 = camera.fov;
      // how far back the camera may go before something big is behind it (a wall)
      const back = p0.clone().sub(L).normalize(); ray.set(p0, back); ray.near = .05; ray.far = 40;
      const wall = cast_(solids(ctx.S.group).filter(o => !isRig(o))).find(h => h.distance > .05);
      const kWall = wall ? Math.max(1, (p0.distanceTo(L) + wall.distance - .3) / p0.distanceTo(L)) : 3;
      let k = 1, f = f0;
      while (k < Math.min(3, kWall)) { camera.position.copy(L).addScaledVector(p0.clone().sub(L), k); camera.lookAt(L); if (fits(boxes)) break; k *= 1.08; }
      k = Math.min(k, 3, kWall); camera.position.copy(L).addScaledVector(p0.clone().sub(L), k); camera.lookAt(L);
      while (!fits(boxes) && f < 62) { f *= 1.06; camera.fov = f; }
      camera.fov = f0; kMax = Math.max(kMax, k); if (f > f0 + .1) fovMax = Math.max(fovMax, f);
    });
    fix.k = kMax; fix.fov = fovMax || null;
    // with the camera where it will be, find what stands in the way
    const hide = new Set();
    ends.forEach(ts => { const ctx = stage(ts, { ...fix, hide: [] }); for (const o of blockers(ctx)) hide.add(o); });
    fix.hide = [...hide];
    return fix;
  }

  // ---------- render one frame ----------
  // auto exposure: a night shot stays dark and moody, but never so dark that a phone shows a black screen. Each shot is
  // measured once, in its middle (the same in every render worker), and lifted until its picture reaches LUMA_MIN.
  const LUMA_MIN = film.luma_min ?? 42, probeC = document.createElement('canvas'); probeC.width = 27; probeC.height = 48;
  const pc = probeC.getContext('2d', { willReadFrequently: true });
  const luma = () => { pc.drawImage(E0.renderer.domElement, 0, 0, 27, 48); const d = pc.getImageData(0, 0, 27, 34).data; let a = 0;
    for (let i = 0; i < d.length; i += 4) a += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; return a / (d.length / 4); };
  function exposeFor(s0) {
    let G = 1;
    for (const q of [.3, .8]) {
      const tp = Math.min(s0.t0 + q * (Math.min(s0.t1, DUR) - s0.t0), DUR - .01); let g = 1;
      for (let k = 0; k < 4; k++) { E0.renderer.toneMappingExposure = g; draw3d(tp, s0); const m = luma();
        (window.LUMA ||= {})[s0.i + '@' + q] = { luma: +m.toFixed(1), gain: +g.toFixed(2) };
        if (m >= LUMA_MIN * .93) break; g = Math.min(9, g * Math.min(4, (LUMA_MIN / Math.max(m, 2)) ** 1.8)); }
      G = Math.max(G, g);
    }
    return G;
  }
  function render(t) {
    const s0 = SH0.find(x => t >= x.t0 && t < x.t1) || SH0[SH0.length - 1];
    if (!s0.fix) { s0.fix = computeFix(s0); (window.FIXES ||= {})[s0.i] = { k: +s0.fix.k.toFixed(2), fov: s0.fix.fov, hide: s0.fix.hide.length }; }
    if (s0.gain == null) s0.gain = exposeFor(s0);
    E0.renderer.toneMappingExposure = s0.gain;
    const s = draw3d(t, s0), view = s.view0;
    if (t >= OUT) { ox.clearRect(0, 0, SW, SH); return; }
    drawOverlay(t, s, view);
  }
  function draw3d(t, s0) {
    const { s, view, S, lin, fo, focus, hf } = stage(t, s0.fix);
    // light: the mood, keyed from the camera's side onto the subject
    if (hf.mood) mood(hf.mood[0], hf.mood[1] ?? hf.mood[0], hf.mood[2] ?? 0, focus); else
    mood(s.mood || view.mood || 'grey', s.mood_to || s.mood || view.mood || 'grey', s.mood_to ? ss(.2, .9, lin) : 0, focus);
    if (E0.LOOK.real) E0.post.grade.uniforms.seed.value = (t * 24) % 97;
    const dF = camera.position.distanceTo(focus); scene.fog.density = Math.min(scene.fog.density, (view.fogK ?? .6) / Math.max(1, dF));
    shadowBox(clamp(dF * .7, 6, 70));
    post.dof.focus = camera.position.distanceTo(focus); post.dof.aper = hf.aper ?? (fo ? 22 : 12); post.dof.maxCoc = hf.maxCoc ?? 6;
    hf.after?.(t);   // a hand shot's last word on lights and effects, after the mood
    const lit = s.lit ?? view.lit; if (S.lights) S.lights(t, lit ? 1 : 0, s.view);
    if (E0.lampsSet) E0.lampsSet(t, lit ? 1 : 0);
    const fade = t >= OUT ? 0 : 1;
    post.vig.uniforms.fade.value = fade;
    scene.updateMatrixWorld(true); post.composer.render();
    return s;
  }
  function drawOverlay(t, s, view) {
    // the overlay canvas: weather, the overlay, then the caption on top
    ox.clearRect(0, 0, SW, SH);
    const fx = (s.fx || []).map(String);
    const rainK = fx.includes('rain') ? 1 : (view.rain || 0), snowK = fx.includes('snow') ? 1 : (view.snow || 0);
    if (rainK) O.rain(t, rainK, view.wind ?? .35);
    if (snowK) O.snow(t, snowK);
    if (fx.includes('flashback')) O.flashback(t, 1);
    for (const lt of s.lightT) O.lightning(t, lt);
    if (fx.includes('mist_wipe')) O.mistWipe(t, s.t0 - .1);
    const ov = s.overlay;
    if (ov && O[ov.type === 'document' ? 'document_' : ov.type]) { const o0 = ov.from_word ? s.atW(ov.from_word) - .06 : s.t0 + .05, o1 = ov.to_word && s.atW(ov.to_word) < s.t1 - .35 ? s.atW(ov.to_word) : s.t1 + 1;   // a card that lasts to the end of the shot stays through the cut (no slide-out flash)
      if (t >= o0 - .1) O[ov.type === 'document' ? 'document_' : ov.type](t, ov.type === 'cards' && s.frame && s.frame.type !== 'wide' ? { ...ov, _close: 1 } : ov, o0, o1, s.atW, CAST); }
    if (t < OUT) { const c = CH.find(c => t >= c.t0 && t < c.end); if (c) caption(c.words, c.key, SH * .74, c.times, t, SW / 2, .72, false); }
  }
  function puffAt(i, p, age) { const pf = puffs[i % puffs.length], q = age / .45; if (q < 0 || q > 1) return; if (p) pf.userData.p = p.clone(); if (!pf.userData.p) return; pf.visible = true; pf.position.copy(pf.userData.p); const e = 1 - (1 - q) ** 3; pf.scale.setScalar(.35 + e * .85); pf.material.rotation = q * .6 + i; pf.material.color.set('#b8b0a4').multiplyScalar(1 / Math.max(1, E0.renderer.toneMappingExposure)); pf.material.opacity = q < .55 ? 1 : 1 - (q - .55) / .45; }

  // ---------- sound cues for the mix bot ----------
  const EV = [];
  for (const l of WORDS) EV.push({ t: P[l.id], type: 'voice', id: l.id });
  SH0.forEach((s, i) => {
    const view = s.view0;
    if (i) EV.push({ t: s.t0, type: 'cut' });
    const amb = (view.rain || (s.fx || []).includes('rain')) ? 'rain' : s.set0.seaY != null ? 'sea' : (view.wind ? 'wind' : (view.lit || s.lit) ? 'room' : 'air');
    EV.push({ t: s.t0, type: 'bed', bed: amb, dur: Math.min(s.t1, DUR) - s.t0 });
    for (const lt of s.lightT) EV.push({ t: lt, type: 'thunder' });
    if (s.shakeT != null) EV.push({ t: s.shakeT, type: 'hit' });
    for (const c of s.cast || []) { if (c.vanish_word) EV.push({ t: s.atW(c.vanish_word), type: 'pop' });
      if (c.action === 'walk' || c.action === 'run') { const step = c.action === 'run' ? 1 / 5.2 : 1 / 2.4; for (let tt = s.t0 + .1; tt < Math.min(s.t1, DUR); tt += step) EV.push({ t: tt, type: 'step' }); } }
    const ov = s.overlay; if (ov) { const o0 = ov.from_word ? s.atW(ov.from_word) - .06 : s.t0 + .05;
      if (ov.type === 'cards') (ov.items || []).forEach((it, k) => EV.push({ t: it.word ? s.atW(it.word) - .06 : o0 + k * .5, type: 'slap' }));
      else if (ov.type === 'stamp') EV.push({ t: o0, type: 'stamp' });
      else if (ov.type === 'counter') EV.push({ t: o0, type: 'tick', dur: .9 });
      else if (ov.type === 'calendar') EV.push({ t: o0, type: 'tear' });
      else EV.push({ t: o0, type: 'whoosh' }); }
    for (const x of s.sfx || []) EV.push({ t: x.word ? s.atW(x.word) : s.t0, type: x.type, dur: x.dur });
  });
  if (HANDMOD?.events) for (const e of HANDMOD.events({ at, P, SH0, DUR })) EV.push(e);
  EV.push({ t: OUT, type: 'end' });
  EV.sort((a, b) => a.t - b.t);
  // moves: when an overlay element slides in or out, or lightning strikes; the picture gate does not count these as cuts or light pops
  const moves = s => { const m = [...s.lightT], ov = s.overlay; if (ov) { const o0 = ov.from_word ? s.atW(ov.from_word) - .06 : s.t0 + .05, o1 = ov.to_word && s.atW(ov.to_word) < s.t1 - .35 ? s.atW(ov.to_word) : s.t1 + 1;   // a card that lasts to the end of the shot stays through the cut (no slide-out flash)
    m.push(o0, Math.min(o1, s.t1)); for (const [k, it] of (ov.items || []).entries()) m.push(it.word ? s.atW(it.word) - .06 : o0 + k * .5);
    if (ov.type === 'portraits') (ov.who || []).slice(0, 3).forEach((_, k) => m.push(ov.words?.[k] ? s.atW(ov.words[k]) - .06 : o0 + k * .3)); }   // each portrait drops in on its own word
    if (HANDMOD?.moves) m.push(...(HANDMOD.moves(s) || []));
    return m.filter(x => x < DUR).map(x => +x.toFixed(3)); };
  window.SHOTS = SH0.map(s => ({ i: s.i, t0: s.t0, t1: Math.min(s.t1, DUR), set: s.set, view: s.view, moves: moves(s) }));
  window.DBG = () => ({ cam: camera.position.toArray().map(x => +x.toFixed(2)), fov: camera.fov, rigs: Object.fromEntries(Object.entries(RIG).map(([k, r]) => [k, [r.root.visible, r.root.parent?.type, r.root.position.toArray().map(x => +x.toFixed(2)), r.root.scale.x]])) });
  window._near = (t, R = 9) => { render(t); const out = []; scene.traverseVisible(o => { if (!o.isMesh && !o.isSprite && !o.isPoints) return; const p = o.getWorldPosition(v(0, 0, 0)); const d = p.distanceTo(camera.position); if (d < R) out.push([o.type, o.geometry?.type, o.material?.type, +d.toFixed(2), p.toArray().map(x => +x.toFixed(2))]); }); return { cam: camera.position.toArray(), out }; };
  window.render = render; window.CAM = camera; window.DUR = DUR; window.EV = EV; window.P = P;
  render(+(Q.get('t0') || 0)); window.READY = true;
}
start().catch(e => { console.error(e.stack || e); throw e; });
