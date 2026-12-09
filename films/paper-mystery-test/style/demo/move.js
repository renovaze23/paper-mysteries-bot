// Acting test (~10 s): walk-in whistling -> notices the post -> lantern over the carving ->
// shock, hop back, drops the lantern, runs -> the lantern alone on the ground, flame dies.
// Character pose and position are stepped on twos (12 fps); camera, light and fog move every frame.
import { mulberry } from '/core/lib.js';

export function setup(S) {
  const { THREE, scene, camera, post, settler: s, setMood, caption, mist, WIND, flick } = S;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ss = u => { u = cl(u); return u * u * (3 - 2 * u); };
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const lerp = (a, b, u) => a + (b - a) * u;
  const twos = t => Math.floor(t * 12 + 1e-6) / 12;
  // ---------- timing comes from the narration: where each line is placed, and its word timings ----------
  const P = { l1: .25, l2: 4.0, l3: 6.1, l3b: 8.85, l4: 10.1, l4b: 12.15, l5: 14.23 };
  const W = {}; for (const L of S.words) W[L.id] = L;
  const wordAt = (id, i) => P[id] + W[id].words[i].t0, lineEnd = id => P[id] + W[id].speech1;
  const shock = wordAt('l4b', 0);
  const T = { s2: lineEnd('l1') + .12, s3: lineEnd('l2') + .32, s4: lineEnd('l3b') + .3, shock, s5: shock + 1.68 };
  Object.assign(T, { stop: T.s2 + .6, hm: T.s2 + .7, raise: T.s2 + 1.25, cro: wordAt('l3b', 0), hop: shock + .08, land: shock + .42, turn: shock + .73, run: shock + .93, die: lineEnd('l5') - .35 });
  const DUR = +(lineEnd('l5') + 1.0).toFixed(2);
  const POST = V(1.25, 0, .2);
  const ARM_LOW = 1.75;   // arm angle at the end of the post insert (the lantern at the bottom letters)

  // ---------- walk: x(t) and gait phase, both closed-form ----------
  const v0 = 1.4, tDec = T.stop - .4, dDec = T.stop - tDec;   // constant speed, then a short ease to a stop at x = 0
  const X0 = -(v0 * tDec + v0 * dDec / 2);
  const walkX = t => { const x0 = X0; if (t < tDec) return x0 + v0 * t; const u = Math.min(t, T.stop) - tDec; return x0 + v0 * tDec + v0 * (u - u * u / (2 * dDec)); };
  const walkSpeed = t => t < tDec ? v0 : Math.max(0, v0 * (1 - (t - tDec) / dDec));
  const walkPhase = t => { const u = Math.min(t, T.stop); const d = walkX(u) - walkX(0); return d / .7 * Math.PI; };   // one step per 0.7 m
  // run: accelerate to 3.4 m/s heading -x, cadence 2.3 Hz
  const runX = t => { const u = Math.max(0, t - T.run), a = 6, vmax = 3.4, ta = vmax / a; return u < ta ? -.5 * a * u * u : -(.5 * a * ta * ta + vmax * (u - ta)); };
  const runPhase = t => -runX(t) / 1.1 * Math.PI + Math.max(0, t - T.run) * 4;

  // escape route (XZ polyline, checked against the scene by window.CHECK): from the end of shot 4,
  // right of the barrels, up the lane, left into the gap between the two houses, on into the fog
  let ESC = null;
  function escapeAt(t) {
    if (!ESC) {
      const x0 = walkX(T.stop) - .25 + runX(T.s5);
      const pts = [[x0, .95], [-1.0, -2.3], [-1.0, -4.5], [-1.98, -6.2], [-1.98, -16]];
      const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      ESC = { pts, len };
    }
    const d = Math.max(0, t - T.s5) * 3.4, { pts, len } = ESC;
    let i = 1; while (i < pts.length - 1 && len[i] < d) i++;
    const u = cl((d - len[i - 1]) / (len[i] - len[i - 1]));
    return { x: lerp(pts[i - 1][0], pts[i][0], u), z: lerp(pts[i - 1][1], pts[i][1], u) };
  }
  // the last shot's camera sits behind the dropped lantern; it pans after him with a little lag
  function escapeCam(t) { const l = s.lanternRoot.position; return V(l.x + .55, lerp(.62, .72, ss(seg(t, T.s5, DUR))), l.z + lerp(1.15, 1.35, ss(seg(t, T.s5, DUR)))); }

  function gait(phase, amp, lean, armL = true) {
    const sw = Math.sin(phase);
    s.hipL.rotation.z = amp * sw; s.hipR.rotation.z = -amp * sw;
    // body drops while the legs are spread so the boots stay on the ground; tiny extra bounce
    const spread = Math.abs(amp * sw);
    s.bodyG.position.y = -s.legLen * (1 - Math.cos(spread)) + Math.abs(Math.cos(phase)) * amp * .03;
    s.bodyG.rotation.z = lean + Math.sin(phase * 2) * amp * .02;
    s.headG.rotation.z = Math.sin(phase * 2 + .6) * amp * .06;
    if (armL) s.shL.rotation.z = -amp * sw * .9;
  }

  // ---------- the character's pose at time t (before camera) ----------
  let lanternFrom = null;   // hand position + rotation at the drop
  function pose(t) {
    const tc = twos(t); s.rest(); s.lantern(true);
    if (tc < T.stop + .05) {                                         // walking in, whistling
      const sp = walkSpeed(tc) / v0;
      s.root.position.set(walkX(t), 0, 1.4); s.root.rotation.y = .12;
      gait(walkPhase(tc), .42 * sp, -.05 * sp);
      s.shR.rotation.z = .12 + Math.sin(walkPhase(tc)) * .1 * sp;
      s.lantG.rotation.z = -s.shR.rotation.z + Math.sin(walkPhase(tc) + 1.2) * .22 * sp;
      const blink = (tc > 1.15 && tc < 1.24) ? 1 : 0;
      s.face({ emo: tc < 1.7 ? 'happy' : 'proud', look: tc < 1.7 ? [-.4, -.05] : [.7, -.05], blink });
    } else if (tc < T.shock) {                                        // notice, lean in, raise the lantern
      s.root.position.set(walkX(T.stop), 0, 1.4); s.root.rotation.y = .12;
      const r = ss(seg(tc, T.raise, T.raise + .45)), lean = ss(seg(tc, T.hm + .1, T.raise + .3));
      s.bodyG.rotation.z = -.14 * lean; s.headG.rotation.z = -.1 * lean;
      s.bodyG.position.x = .06 * lean;
      s.shR.rotation.z = lerp(.12, 2.25, r) + (r > .99 ? Math.sin(tc * 3) * .04 : 0);
      s.shL.rotation.z = lerp(0, .5, lean);                           // other hand to the hip-ish
      const swing = Math.sin((tc - T.raise) * 7) * .25 * Math.exp(-Math.max(0, tc - T.raise - .3) * 2.5) * r;
      s.lantG.rotation.z = -(s.shR.rotation.z + s.bodyG.rotation.z) + swing;
      if (tc >= T.s3) {                                                 // reading the post: the arm (and the light) travels down the letters
        const dw = ss(seg(tc, T.s3 + .2, T.s4 - .15));
        s.shR.rotation.z = lerp(2.25, ARM_LOW, dw) + Math.sin(tc * 3) * .03; s.bodyG.rotation.z = -.14 - .05 * dw;
        s.lantG.rotation.z = -(s.shR.rotation.z + s.bodyG.rotation.z) + Math.sin(tc * 2.2) * .06;
      }
      let emo = tc < T.hm ? 'proud' : tc < T.raise + .2 ? 'curious' : 'squint', look = tc < T.hm ? [.7, -.05] : [1, -.25];
      if (tc >= T.s4) {
        const dn = ss(seg(tc, T.s4, T.s4 + .45));
        s.shR.rotation.z = lerp(ARM_LOW, .35, dn); s.bodyG.rotation.z *= 1 - dn; s.headG.rotation.z = 0; s.bodyG.position.x *= 1 - dn;
        s.lantG.rotation.z = -(s.shR.rotation.z + s.bodyG.rotation.z) + Math.sin((tc - T.s4) * 6) * .2 * Math.exp(-(tc - T.s4) * 2);
        const k = tc - T.s4, span = T.shock - T.s4;
        look = k < span * .3 ? [-1, 0] : k < span * .62 ? [1, -.05] : [0, .1];
        s.headG.rotation.z = k < span * .3 ? .06 : k < span * .62 ? -.06 : 0;
        emo = k < span * .62 ? 'worried' : 'scared';
      }
      s.face({ emo, look, k: Math.floor(t * 12), drip: tc > T.s4 ? Math.floor((tc - T.s4) * 3) : 0 });
    } else if (tc < T.run) {                                          // shock, hop back, hands up, turn
      const x0 = walkX(T.stop), hopU = seg(tc, T.hop, T.land), landU = seg(tc, T.land, T.land + .14);
      s.root.position.set(x0 - .25 * ss(hopU), Math.sin(Math.PI * hopU) * .28, 1.4 - .45 * ss(hopU)); s.root.rotation.y = .12;
      s.bodyG.scale.set(1 + .06 * Math.sin(Math.PI * landU), 1 - .1 * Math.sin(Math.PI * landU), 1);
      const up = ss(seg(tc, T.shock, T.hop + .06));
      s.shL.rotation.z = -2.5 * up; s.shR.rotation.z = lerp(2.25, 2.6, up);
      s.hipL.rotation.z = -.35 * Math.sin(Math.PI * hopU); s.hipR.rotation.z = .35 * Math.sin(Math.PI * hopU);
      s.headG.scale.setScalar(tc < T.shock + .09 ? 1.1 : 1);
      const hj = seg(tc, T.shock, T.shock + .5);
      s.hat.position.y = .56 + .22 * Math.sin(Math.PI * hj); s.hat.rotation.z = .25 * Math.sin(Math.PI * hj * 2);
      s.held = tc < T.hop;
      if (!s.held) s.shR.rotation.z = lerp(2.25, 2.6, up);
      const turned = tc >= T.turn;
      s.face({ emo: tc < T.shock ? 'squint' : (turned ? 'scared' : 'shock'), look: turned ? [-1, 0] : [1, -.3], k: Math.floor(t * 12), drip: Math.floor((tc - T.shock) * 6) });
    } else {                                                           // run away, -x
      const x0 = walkX(T.stop) - .25;
      if (t < T.s5) { s.root.position.set(x0 + runX(t), 0, .95); s.root.rotation.y = .12; }
      else { const p = escapeAt(t); s.root.position.set(p.x, 0, p.z); const c = escapeCam(t); s.root.rotation.y = Math.atan2(c.x - p.x, c.z - p.z); }
      gait(runPhase(tc), .85, .2, false);
      s.shL.rotation.z = -2.4 + Math.sin(runPhase(tc)) * .3; s.shR.rotation.z = 2.4 - Math.sin(runPhase(tc)) * .3;   // arms flailing up
      s.held = false;
      s.face({ emo: 'shock', look: [-1, 0], k: Math.floor(t * 12), drip: Math.floor((tc - T.shock) * 6) });
    }
  }

  // ---------- the dropped lantern: thrown from the hand, falls, bounces, lies on its side ----------
  function placeLantern(t) {
    if (s.held) return;
    if (!lanternFrom) {               // hand at the drop (posed once, then cached)
      pose(T.hop - 1e-3); scene.updateMatrixWorld(true);
      const p = new THREE.Vector3(), q = new THREE.Quaternion(); s.hand.getWorldPosition(p); s.hand.getWorldQuaternion(q);
      lanternFrom = { p, ang: new THREE.Euler().setFromQuaternion(q).z + s.lantG.rotation.z };
      pose(t);
    }
    const L = s.lanternRoot, u = t - T.hop, g = 9.8, vy = 1.1, vx = .12, vz = .3;
    const yRest = .29, tHit = (vy + Math.sqrt(vy * vy + 2 * g * (lanternFrom.p.y - yRest))) / g;
    s.lantG.rotation.set(0, 0, 0);
    if (u < tHit) {
      L.position.set(lanternFrom.p.x + vx * u, lanternFrom.p.y + vy * u - .5 * g * u * u, lanternFrom.p.z + vz * u);
      L.rotation.set(0, .12, lanternFrom.ang + u * 6);
    } else {
      const b = u - tHit, by = Math.max(0, .9 * b - .5 * g * b * b);         // one small bounce
      L.position.set(lanternFrom.p.x + vx * tHit + .15 * Math.min(b, .3), yRest + by, lanternFrom.p.z + vz * tHit);
      L.rotation.set(0, .12, lerp(lanternFrom.ang + tHit * 6, 1.42, ss(b / .25)));
    }
    L.updateMatrixWorld(true);
  }

  // ---------- shots ----------
  const shots = [
    { t0: 0, cam: t => { const x = walkX(t); return [V(x + .35, 1.15, 5.0), V(x + .05, 1.0, 0)]; }, fov: 46, aper: 25 },
    { t0: T.s2, cam: t => { const u = ss(seg(t, T.s2, T.s3)); return [V(lerp(-1.3, -.7, u), lerp(.55, .75, u), lerp(4.0, 3.1, u)), V(lerp(.1, .45, u), lerp(1.35, 1.55, u), .6)]; }, fov: 52, aper: 55 },
    { t0: T.s3, cam: t => { const a = .16, n = V(Math.sin(a), 0, Math.cos(a));
        // close on the top letters, then pull back and round to a two-shot: his arm comes in from frame left holding the
        // lantern up to the post, so the light always has a hand on it; the whole word reads by the time it is said
        const v = ss(seg(t, T.s3 + .3, T.cro + .1));
        const c0 = POST.clone().add(n.multiplyScalar(1.45)); c0.y = 1.65;
        const c = c0.lerp(V(1.6, 1.2, 3.55), v), tg = V(POST.x - .02, 1.55, POST.z).lerp(V(.98, 1.08, .8), v);
        return [c, tg]; }, fov: 50, aper: 32, subject: () => V(POST.x, 1.05, POST.z) },
    { t0: T.s4, cam: t => { const u = ss(seg(t, T.s4, T.s5)); return [V(lerp(.15, .05, u), lerp(1.2, 1.15, u), lerp(3.55, 3.85, u)), V(-.15, 1.15, .9)]; }, fov: 50, aper: 45 },
    { t0: T.s5, cam: t => { const c = escapeCam(t), l = s.lanternRoot.position, r = escapeAt(Math.max(T.s5, t - .12));
        // look between the lantern and the runner, weighted to him, so both stay in frame
        const tg = V(lerp(l.x, r.x, .8), .8, lerp(l.z, r.z, .8)); return [c, tg]; }, fov: 50, aper: 30, subject: () => s.root.position.clone().add(V(0, 1.1, 0)) },
  ];
  // caption chunks: break after punctuation or every 3 words
  const KEY = /^(1590|off|croatoan|gone|nobody|one|hundred)$/i, CH = [];
  for (const id of Object.keys(P)) {
    let cur = null; const ws = W[id].words;
    ws.forEach((w, i) => {
      if (!cur) cur = { words: [], times: [], key: [], t0: P[id] + w.t0 };
      cur.words.push(w.w.toUpperCase()); cur.times.push(P[id] + w.t0); if (KEY.test(w.w.replace(/[^\w]/g, ''))) cur.key.push(cur.words.length - 1);
      const txt = W[id].text, endP = /[.,?!]/.test(txt.slice(txt.indexOf(w.w) + w.w.length, txt.indexOf(w.w) + w.w.length + 1));
      const pc = txt.charAt(txt.indexOf(w.w) + w.w.length);
      if ('.?!'.includes(pc) && pc) cur.words[cur.words.length - 1] += pc;
      if (cur.words.length >= 3 || endP || i === ws.length - 1) { CH.push(cur); cur = null; }
    });
    // punctuation back on the shown words
    for (const c of CH) c.words = c.words.map(x => x);
  }
  CH.sort((a, b) => a.t0 - b.t0);
  CH.forEach((c, i) => { const nx = CH[i + 1]; c.t1 = nx ? Math.min(nx.t0, c.times[c.times.length - 1] + 1.6) : c.times[c.times.length - 1] + 1.2; });
  const shotAt = t => { let k = 0; for (let i = 0; i < shots.length; i++) if (t >= shots[i].t0) k = i; return k; };

  const R = mulberry(5);
  function render(t) {
    WIND.value = t; setMood('dusk');
    pose(t); placeLantern(t);
    const k = shotAt(t), sh = shots[k], [cp, ct] = sh.cam(t);
    // handheld breath, every frame
    cp.x += Math.sin(t * 2.1 + k) * .006; cp.y += Math.sin(t * 1.7 + 1 + k) * .005;
    if (t > T.shock && t < T.shock + .25) { const a = (1 - (t - T.shock) / .25) * .03; cp.x += Math.sin(t * 90) * a; cp.y += Math.cos(t * 77) * a; }   // shake on the shock
    camera.fov = sh.fov; camera.position.copy(cp); camera.lookAt(ct); camera.updateProjectionMatrix();
    const subj = sh.subject ? sh.subject() : s.root.position.clone().add(V(0, 1.2, 0));
    post.dof.focus = cp.distanceTo(subj); post.dof.aper = sh.aper; post.dof.maxCoc = 14;
    // lantern flame: flickers, gutters after the drop, dies at T.die
    let fl = flick(t);
    if (t > T.land) fl *= .75 + .25 * Math.sin(t * 37) * Math.sin(t * 13);
    const die = t < T.die ? 1 : Math.max(0, 1 - (t - T.die) / .35) * (.5 + .5 * Math.sin(t * 60));
    const glass = s.lantG.children[0].material; glass.color.set('#2c2824').lerp(new THREE.Color('#d8cfc0'), Math.min(1, .15 + .85 * die * (.85 + .15 * fl)));   // glass goes dark with the flame
    s.light.intensity = 4.5 * fl * die; s.glow.material.opacity = Math.min(1, .9 * fl) * die * (s.held ? 1 : .55); s.glow.visible = die > .02;
    // fade in at the head, out at the tail; 2-frame dips into hard cuts
    let fade = Math.min(1, t / .25) * (t > DUR - .55 ? Math.max(0, (DUR - t) / .55) : 1);
    for (const c of [T.s2, T.s3, T.s4, T.s5]) if (t > c - .07 && t < c) fade *= .35;
    post.vig.uniforms.fade.value = fade;
    mist.forEach(m => m.position.x = m.userData.x0 + t * m.userData.v);
    // captions: the narration in chunks of 2-3 words; each word pops as it is said, key words in gold
    const ch = CH.find(c => t >= c.t0 && t < c.t1);
    const inPost = t >= T.s3 && t < T.s4;   // post shot: caption in the dark space left of the post, never over the letters
    if (ch) { if (inPost) caption(ch.words, ch.key, H * .8, ch.times, t, S.W * .31, .56); else caption(ch.words, ch.key, H * .72, ch.times, t); } else caption(null);
    scene.updateMatrixWorld(true); s.sync();
    post.composer.render();
  }
  const { H } = S;

  // ---------- sound cues ----------
  const EV = [];
  const addSteps = (phaseFn, ta, tb, kind) => { let prev = Math.floor(phaseFn(ta) / Math.PI); for (let t = ta; t < tb; t += 1 / 120) { const c = Math.floor(phaseFn(t) / Math.PI); if (c !== prev) { EV.push({ t: +t.toFixed(3), type: kind }); prev = c; } } };
  addSteps(walkPhase, .05, T.stop + .01, 'step');
  addSteps(runPhase, T.run, DUR - .3, 'runstep');
  for (const id of Object.keys(P)) EV.push({ t: P[id], type: 'narr', id });
  EV.push({ t: T.raise, type: 'rustle' }, { t: T.raise + .1, type: 'creak' }, { t: T.raise + .55, type: 'creak' },
    { t: T.s3, type: 'riser' }, { t: T.s4, type: 'unease' },
    { t: T.shock, type: 'hit' }, { t: T.hop, type: 'whoosh' }, { t: T.land, type: 'land' },
    { t: T.hop + .44, type: 'clank' }, { t: T.hop + .62, type: 'clank2' },
    { t: T.run, type: 'runmusic' }, { t: T.die, type: 'flameout' }, { t: T.stop, type: 'walk_end' });
  EV.sort((a, b) => a.t - b.t);
  // ---------- collision check: everything solid near the action, as XZ boxes ----------
  function obstacles() {
    const out = [], skip = new Set([s.root, s.lanternRoot, ...mist]);
    scene.updateMatrixWorld(true);
    for (const o of scene.children) {
      if (skip.has(o) || o.isLight || !o.visible && !mist.includes(o)) continue;
      if (o.isInstancedMesh && o.count > 1000) continue;                      // grass
      const b = new THREE.Box3().setFromObject(o);
      if (!isFinite(b.min.x) || (b.max.x - b.min.x) * (b.max.z - b.min.z) > 60 || b.max.y < .05) continue;   // ground, sea, sky, palisade ring
      out.push({ x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, y1: b.max.y, kind: o.type + (o.children.length ? '/group' : '') });
    }
    return out;
  }
  window.OBSTACLES = obstacles;
  window.CHECK = (r = .3) => {
    const obs = obstacles(), hits = [];
    for (let t = 0; t < DUR; t += 1 / 24) {
      pose(t); const p = s.root.position;
      for (const o of obs) if (p.x > o.x0 - r && p.x < o.x1 + r && p.z > o.z0 - r && p.z < o.z1 + r) hits.push({ t: +t.toFixed(2), x: +p.x.toFixed(2), z: +p.z.toFixed(2), kind: o.kind, box: [o.x0, o.x1, o.z0, o.z1].map(v => +v.toFixed(2)) });
    }
    return hits;
  };
  return { render, DUR, EV };
}
