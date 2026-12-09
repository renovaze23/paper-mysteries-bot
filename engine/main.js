// Paper Mysteries film engine: the shot runner. Reads film.json (written by the director bot) and voice/words.json (the voice bot),
// builds the sets the film uses, makes the cast, and plays the shots: timing from the narration's words, the camera from the
// set's views (with push-ins, framing on a character's face, handheld), the cast placed on the set's spots, overlays, captions
// at 74%, screen effects. Exposes the render contract: window.READY, window.render(t), window.DUR, window.EV (sound cues).
//   index.html?dir=<folder with film.json and voice/words.json>   (default: this folder)
import * as E0 from './core.js';
import * as O from './overlays.js';
import { SEA, seaSet } from './sets/sea_kit.js';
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
  for (const [id, sp] of Object.entries(film.cast || {})) { const who = { ...SPEC0, ...sp, face: { ...(sp.face || {}) }, seed: sp.seed ?? (id.length * 17 + 3) }; CAST[id] = who; RIG[id] = makeChar(who); scene.add(RIG[id].root); RIG[id].root.visible = false; }
  const puffs = [...Array(12)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: '#f4f0e8', transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); s.visible = false; return s; });

  // ---------- captions: 1-3 words, break on pauses and punctuation; keywords in gold ----------
  const KEY = new Set((film.keywords || []).map(norm));
  const CH = [];
  for (const l of WORDS) { let cur = null;
    l.words.forEach((w, i) => { const gap = i ? w.t0 - l.words[i - 1].t1 : 99;
      if (!cur || cur.words.length >= 3 || gap > .2 || (/[.,!?:;]$/.test(l.words[i - 1]?.w || '') && cur.words.length >= 1)) { cur = { words: [], times: [], key: [], line: l.id }; CH.push(cur); }
      cur.key.push(KEY.has(norm(w.w)) ? cur.words.length : -1);
      cur.words.push(w.w.toUpperCase().replace(/[.!?:;"“”]/g, '').replace(/,$/, '')); cur.times.push(P[l.id] + w.t0); cur.t1 = P[l.id] + w.t1; }); }
  CH.forEach((c, i) => { c.t0 = c.times[0]; const nx = CH[i + 1]; c.end = nx && nx.line === c.line ? nx.times[0] : c.t1 + .35; c.key = c.key.filter(k => k >= 0); });

  // ---------- the shots: each starts on its word and runs to the next shot ----------
  const SH0 = film.shots.map((s, i) => ({ ...s, i, t0: i === 0 ? 0 : at(s.line, s.from_word) - (s.lead ?? .06) }));
  SH0.forEach((s, i) => { s.t1 = i + 1 < SH0.length ? SH0[i + 1].t0 : DUR + 1; s.set0 = SETS[s.set]; s.view0 = s.set0?.views[s.view];
    if (!s.view0) throw new Error(`shot ${i}: no view "${s.view}" in set "${s.set}"`);
    s.atW = w => at(s.line, w); s.sh = { t0: s.t0, t1: s.t1, props: s.props || {} };
    for (const [k, val] of Object.entries(s.props || {})) { if (k.endsWith('_word')) s.sh[k.slice(0, -5)] = s.atW(val); else s.sh[k] = val; }
    s.shakeT = s.camera?.shake_word ? s.atW(s.camera.shake_word) : null;
    s.lightT = (s.fx || []).filter(f => String(f).startsWith('lightning')).map(f => String(f).includes(':') ? s.atW(String(f).split(':')[1]) : s.t0 + .1); });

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
  const headW = r => { r.headG.updateWorldMatrix(true, false); return r.headG.getWorldPosition(v(0, 0, 0)).add(v(0, .22 * r.root.scale.x, 0)); };
  // a pose for each action, on twos
  function pose(r, c, s, t, tc, ph) {
    const a = String(c.action || 'stand'), [act, arg] = a.split(':');
    if (act === 'walk') walk(r, ph * 7.5); else if (act === 'run') run(r, ph * 11); else r.rest();
    if (act === 'point') r.shR.rotation.z = 1.45 + Math.sin(tc * 3) * .04;
    if (act === 'wave') r.shR.rotation.z = 2.4 + Math.sin(tc * 9) * .35;
    if (act === 'hail') { r.shR.rotation.z = 2.4; r.shL.rotation.z = -2.4; }
    if (act === 'hands_up' || act === 'shock') { r.shR.rotation.z = 2.3 + Math.sin(tc * 7) * .08; r.shL.rotation.z = -2.3 - Math.sin(tc * 7) * .08; }
    if (act === 'shrug') { r.shR.rotation.z = .7; r.shL.rotation.z = -.7; r.headG.rotation.z = .12; }
    if (act === 'think') { r.shR.rotation.z = 2.6; r.headG.rotation.z = -.1; }
    if (act === 'cower') { r.bodyG.rotation.x = .15; r.shR.rotation.z = 2.0; r.shL.rotation.z = -2.0; r.bodyG.scale.y = .94; }
    if (act === 'hold' && arg) { r.hold(arg, 1); if (arg === 'binoculars') { r.shR.rotation.z = 2.05; r.shL.rotation.z = -2.05; } else r.shR.rotation.z = .5; }
    if (act === 'lie') { r.root.rotation.z = Math.PI / 2; }
    // breathing: everyone sways a little (never stock-still)
    const b = tc * 2.2 + (c.who.length * 1.7); r.headG.rotation.z += Math.sin(b) * .02; r.shL.rotation.z += Math.sin(b * .9) * .035; r.shR.rotation.z -= Math.sin(b * .8 + 1) * .035;
  }
  function hideAll() { for (const r of Object.values(RIG)) { r.rest(); r.root.visible = false; for (const k in r.props) r.drop(k); } puffs.forEach(p => p.visible = false); for (const S of Object.values(SETS)) S.group.visible = false; }

  // ---------- render one frame ----------
  function render(t) {
    hideAll();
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
    const placed = [];
    list.forEach((c, i) => {
      const r = RIG[c.who], vt = c.vanish_word ? s.atW(c.vanish_word) : null, ap = c.appear_word ? s.atW(c.appear_word) : null;
      if (ap != null && t < ap) return;
      let k = 0; if (vt != null) { k = ss(vt, vt + .12, t); if (k >= 1) { puffAt(i, null, t - vt); return; } }
      let pos2;
      if ((c.action === 'walk' || c.action === 'run') && view.path && (c.spot == null || c.spot === 'path')) { const p = view.path(lin); pos2 = v(p[0], p[1], p[2]); }
      else if ((c.action === 'walk' || c.action === 'run') && c.to) { const a = spotPos(s, view, c.spot, i, list.length, tgt), b = spotPos(s, view, c.to, i, list.length, tgt); pos2 = a.clone().lerp(b, lin); pos2.y = a.y; }
      else pos2 = spotPos(s, view, c.spot, i, list.length, tgt);
      place(r, c, pos2, view, obj, s);
      placed.push({ r, c, i, k, vt });
    });
    // framing on a face: the camera comes in on the character's head, which sits at 40% of the frame (clear of the captions)
    const fr = s.frame, fo = fr && fr.type !== 'wide' && RIG[fr.on];
    if (fo && fo.root.visible) {
      const h = headW(fo), visH = fr.type === 'closeup' ? .75 : 1.7, f2 = fr.type === 'closeup' ? 34 : 40;
      const dir = camera.position.clone().sub(h); dir.y = Math.max(0, dir.y * .3); dir.normalize();
      const dist = (visH / 2) / Math.tan(f2 * Math.PI / 360) * (mv === 'push_in' ? lerp(1.08, .94, lin) : mv === 'pull_out' ? lerp(.94, 1.08, lin) : lerp(1.02, .98, lin));
      const tg = h.clone().add(v(0, -visH * .1, 0)), cp = h.clone().addScaledVector(dir, dist); cp.y = h.y + .02;
      camSet(cp, tg, f2);
    }
    // turn everyone to the camera (plus their own turn), then pose and face them
    for (const { r, c, i, k, vt } of placed) {
      let yaw = c.turn ?? 0;
      pose(r, c, s, t, tc, t - s.t0);   // pose first: rest() clears the root's turn and scale
      const lie = r.root.rotation.z; r.root.scale.setScalar(c.scale ?? 1);
      if ((c.action === 'walk' || c.action === 'run') && view.path) { const p0 = view.path(Math.max(0, lin - .02)), p1 = view.path(Math.min(1, lin + .02)); r.root.rotation.set(0, Math.atan2(p1[0] - p0[0], p1[2] - p0[2]) + yaw, 0); }
      else if ((c.action === 'walk' || c.action === 'run') && c.to) { const a = r.root.position, b = spotPos(s, view, c.to, i, list.length, tgt); r.root.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z) + yaw, 0); }
      else faceCam(r, yaw);
      r.root.rotation.z = lie;
      const emo = c.emo2 && c.emo2_word && t >= s.atW(c.emo2_word) ? c.emo2 : (c.emo || 'calm');
      const look = c.look2 && c.emo2_word && t >= s.atW(c.emo2_word) ? c.look2 : (c.look || [0, 0]);
      r.face({ emo, look, k: tc });
      if (k > 0) { r.root.scale.set((c.scale ?? 1) * (1 - k * .7), (c.scale ?? 1) * (1 - k), (c.scale ?? 1) * (1 - k * .7)); puffAt(i, headW(r), t - vt); }
    }
    // camera life: handheld drift, the swell, a shake on a word
    const hh = s.camera?.handheld ?? view.handheld ?? .6;
    camera.position.x += Math.sin(t * 1.9) * .012 * hh; camera.position.y += Math.sin(t * 1.4 + 1) * .01 * hh;
    if (view.bob) { camera.position.y += Math.sin(t * 1.1) * .35 * view.bob; camera.position.x += Math.sin(t * .8 + 1) * .15 * view.bob; }
    if (obj && view.ride.ride && !view.ride.camWorld) { const upW = up.clone().applyQuaternion(obj.getWorldQuaternion(qW)); camera.up.copy(v(0, 1, 0).lerp(upW, view.ride.ride)); }
    if (s.shakeT != null) { const a = t - s.shakeT, kk = a >= 0 ? Math.exp(-a * 7) : 0; camera.position.x += Math.sin(t * 90) * .05 * kk; camera.position.y += Math.cos(t * 77) * .05 * kk; }
    camera.lookAt(fo && fo.root.visible ? headW(fo).add(v(0, -(fr.type === 'closeup' ? .075 : .17), 0)) : tgt);
    camera.updateMatrixWorld();
    // light: the mood, keyed from the camera's side onto the subject
    const focus = fo && fo.root.visible ? headW(fo) : tgt;
    mood(s.mood || view.mood || 'grey', s.mood_to || s.mood || view.mood || 'grey', s.mood_to ? ss(.2, .9, lin) : 0, focus);
    const dF = camera.position.distanceTo(focus); scene.fog.density = Math.min(scene.fog.density, (view.fogK ?? .6) / Math.max(1, dF));
    shadowBox(clamp(dF * .7, 6, 70));
    post.dof.focus = camera.position.distanceTo(focus); post.dof.aper = fo ? 22 : 12; post.dof.maxCoc = 6;
    const lit = s.lit ?? view.lit; if (S.lights) S.lights(t, lit ? 1 : 0, s.view);
    if (E0.lampsSet) E0.lampsSet(t, lit ? 1 : 0);
    const fade = t >= OUT ? 0 : 1;
    post.vig.uniforms.fade.value = fade;
    scene.updateMatrixWorld(true); post.composer.render();
    // the overlay canvas: weather, the overlay, then the caption on top
    ox.clearRect(0, 0, SW, SH);
    if (fade <= 0) return;
    const fx = (s.fx || []).map(String);
    const rainK = fx.includes('rain') ? 1 : (view.rain || 0), snowK = fx.includes('snow') ? 1 : (view.snow || 0);
    if (rainK) O.rain(t, rainK, view.wind ?? .35);
    if (snowK) O.snow(t, snowK);
    if (fx.includes('flashback')) O.flashback(t, 1);
    for (const lt of s.lightT) O.lightning(t, lt);
    if (fx.includes('mist_wipe')) O.mistWipe(t, s.t0 - .1);
    const ov = s.overlay;
    if (ov && O[ov.type === 'document' ? 'document_' : ov.type]) { const o0 = ov.from_word ? s.atW(ov.from_word) - .06 : s.t0 + .05, o1 = ov.to_word ? s.atW(ov.to_word) : s.t1;
      if (t >= o0 - .1) O[ov.type === 'document' ? 'document_' : ov.type](t, ov, o0, o1, s.atW, CAST); }
    if (t < OUT) { const c = CH.find(c => t >= c.t0 && t < c.end); if (c) caption(c.words, c.key, SH * .74, c.times, t, SW / 2, .72, false); }
  }
  function puffAt(i, p, age) { const pf = puffs[i % puffs.length], q = age / .45; if (q < 0 || q > 1) return; if (p) pf.userData.p = p.clone(); if (!pf.userData.p) return; pf.visible = true; pf.position.copy(pf.userData.p); pf.scale.setScalar(.4 + q * 1.4); pf.material.opacity = (1 - q) * .9; }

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
  EV.push({ t: OUT, type: 'end' });
  EV.sort((a, b) => a.t - b.t);
  // moves: when an overlay element slides in or out, or lightning strikes; the picture gate does not count these as cuts or light pops
  const moves = s => { const m = [...s.lightT], ov = s.overlay; if (ov) { const o0 = ov.from_word ? s.atW(ov.from_word) - .06 : s.t0 + .05, o1 = ov.to_word ? s.atW(ov.to_word) : s.t1;
    m.push(o0, o1); for (const [k, it] of (ov.items || []).entries()) m.push(it.word ? s.atW(it.word) - .06 : o0 + k * .5); }
    return m.filter(x => x < DUR).map(x => +x.toFixed(3)); };
  window.SHOTS = SH0.map(s => ({ i: s.i, t0: s.t0, t1: Math.min(s.t1, DUR), set: s.set, view: s.view, moves: moves(s) }));
  window.render = render; window.DUR = DUR; window.EV = EV; window.P = P;
  render(+(Q.get('t0') || 0)); window.READY = true;
}
start().catch(e => { console.error(e.stack || e); throw e; });
