// The Dancing Plague of 1518: the shots. Narration offsets P[line] (s) place each voice line; every beat is timed to its words.
// Characters pose on twos, camera and lights move on ones.
export function setup(E, WORDS) {
  const { THREE, scene, camera, post, makeChar, dance, collapse, mood, caption, CAST, crowdSpec, torches, torchesSet, stage, stageTorch, lastTorch, SHRINE, v, card2, C, W: SW, H: SH } = E;
  const P = { l1: .6, l2: 7.3, l3: 11.4, l4: 15.0, l5: 18.4, l6: 23.5, l7: 25.9, l8: 27.7, l9: 32.8, l10: 34.6, l11: 39.8, l12: 46.9, l13: 51.4 };
  const DUR = 56.8;
  const L = Object.fromEntries(WORDS.map(l => [l.id, l]));
  const at = (id, w, n = 0) => { const ws = L[id].words.filter(x => x.w.toLowerCase().startsWith(w.toLowerCase())); return P[id] + ws[n].t0; };
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ss = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
  const lerp = (a, b, u) => a + (b - a) * u;
  const lv = (a, b, u) => a.clone().lerp(b, u);
  const twos = t => Math.floor(t * 12) / 12;

  // ---------- captions: chunks of up to 3 words, broken at pauses; key words in gold ----------
  const KEY = new Set(['in 1518', 'strasbourg', 'dance', 'music', 'party', 'stop', 'days', 'neighbour', 'another', 'hundreds', 'night', 'doctors', 'cure', 'dancing', 'stage', 'musicians', 'not', 'collapsed', 'never', 'shrine', 'red', 'shoes', 'stopped', 'bread', 'panic', 'nobody', 'explained', 'again']);
  const CH = [];
  for (const l of WORDS) {
    let cur = null;
    l.words.forEach((w, i) => {
      const gap = i ? w.t0 - l.words[i - 1].t1 : 99;
      if (!cur || cur.words.length >= 3 || gap > .2) { cur = { words: [], times: [], key: [] }; CH.push(cur); cur.line = l.id; }
      cur.key.push(KEY.has(w.w.toLowerCase()) ? cur.words.length : -1);
      cur.words.push(w.w.toUpperCase()); cur.times.push(P[l.id] + w.t0); cur.t1 = P[l.id] + w.t1;
    });
  }
  CH.forEach((c, i) => { c.t0 = c.times[0]; const nx = CH[i + 1]; c.end = nx && nx.line === c.line ? nx.times[0] : c.t1 + .35; c.key = c.key.filter(k => k >= 0); });
  // the l1 opening card stays two lines short: "IN 1518" then "STRASBOURG" etc. as spoken

  // ---------- the cast ----------
  const R = {};
  for (const k of Object.keys(CAST)) { R[k] = makeChar(CAST[k], 2); scene.add(R[k].root); }
  R.red = makeChar({ ...CAST.troffea, shoe: '#b3261e', seed: 11 }, 2); scene.add(R.red.root);
  R.A = makeChar(crowdSpec(201), 2); R.B = makeChar(crowdSpec(204), 2); R.Cw = makeChar({ ...crowdSpec(206), kind: 'dress', hat: 'coif', hairStyle: 'none', apron: '#e0d8c0', accent: '#5a4a6a', face: { lashes: true, freckles: false } }, 2);
  for (const k of ['A', 'B', 'Cw']) scene.add(R[k].root);
  R.drummer.hold('stick', 1); R.doc1.hold('book', -1);
  // the drum hangs in front of the drummer's belly; the pipe runs from the piper's mouth down to his hands
  const drum = card2(220, 200, x => C.drawProp(x, 'drum'), 2).mesh; drum.position.set(-.06, .62, .05); R.drummer.bodyG.add(drum);
  const pipe = card2(40, 240, x => C.drawProp(x, 'pipe'), 2).mesh; pipe.scale.set(1.2, 1.85, 1); pipe.position.set(.02, 1.17, .06); pipe.rotation.z = .1; R.piper.bodyG.add(pipe);
  const leads = Object.values(R);
  // crowd: 34 townsfolk at paper resolution 1, laid out with at least 1 m between dancers, clear of the well, the stage and the lead spots
  const SPOT = { troffea: v(-1.2, 0, -6.6), baker: v(1.4, 0, -2.0), A: v(1.9, 0, -4.6), B: v(-.5, 0, -3.4), Cw: v(-2.2, 0, -1.4), doc1: v(4.7, 0, -1.4), doc2: v(3.5, 0, -1.7) };
  const crowd = [], RR = mulberry(9001);
  const free = (x, z) => {
    if (Math.hypot(x - 3.6, z + 3.2) < 1.5) return false;                  // well
    if (x > 2.9 && x < 8.0 && z > -8.1 && z < -4.7) return false;          // stage
    for (const s of Object.values(SPOT)) if (Math.hypot(x - s.x, z - s.z) < 1.15) return false;
    for (const c of crowd) if (Math.hypot(x - c.p.x, z - c.p.z) < 1.0) return false;
    return true;
  };
  for (let i = 0, tries = 0; crowd.length < 34 && tries < 5000; tries++) {
    const x = -7.6 + RR() * 15.2, z = -7.8 + RR() * 10.6;
    if (!free(x, z)) continue;
    const r = makeChar(crowdSpec(i), 1); scene.add(r.root);
    crowd.push({ r, p: v(x, 0, z), ph: RR() * 6.28, rate: .85 + RR() * .3, style: ['jig', 'jig', 'stomp', 'sway', 'spin', 'jig'][Math.floor(RR() * 6)], en: .7 + RR() * .3, emo: ['giddy', 'happy', 'dazed', 'giddy', 'exhausted'][Math.floor(RR() * 5)] });
    i++;
  }
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  window.CROWD_LAYOUT = crowd.map(c => [c.p.x, c.p.z]).concat(Object.values(SPOT).map(s => [s.x, s.z]));

  // Troffea's front door: a plank door that swings out from the painted doorway, a dark hall behind it
  const doorG = new THREE.Group(); doorG.position.set(-1.46 - .525, 0, -8.985); scene.add(doorG);
  {
    const dark = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 2.05), new THREE.MeshStandardMaterial({ color: '#120c08', roughness: 1 })); dark.position.set(.525, 1.025, 0); doorG.add(dark);
    const pc = E.P.cv(256, 512), x = pc.getContext('2d');
    x.fillStyle = '#3f5a7a'; x.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 5; i++) { x.fillStyle = `rgba(0,0,0,${.08 + (i % 2) * .06})`; x.fillRect(i * 51, 0, 51, 512); x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 3; x.strokeRect(i * 51, 0, 51, 512); }
    x.strokeStyle = '#1e1c1a'; x.lineWidth = 14; for (const y of [100, 410]) { x.beginPath(); x.moveTo(0, y); x.lineTo(200, y); x.stroke(); }
    x.fillStyle = '#1e1c1a'; x.beginPath(); x.arc(215, 262, 10, 0, 6.3); x.fill();
    const t = new THREE.CanvasTexture(pc); t.colorSpace = THREE.SRGBColorSpace;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.05, .05), new THREE.MeshStandardMaterial({ map: t, roughness: .9 })); panel.position.set(.525, 1.025, .03);
    panel.castShadow = panel.receiveShadow = true;
    const hinge = new THREE.Group(); hinge.add(panel); doorG.add(hinge); doorG.userData.hinge = hinge;
  }
  {
    const bg = new THREE.Group(); bg.position.set(7.9, .9, -2.4); scene.add(bg);
    const wick = new THREE.MeshStandardMaterial({ color: '#a8824a', roughness: 1 });
    const pts = [[0, 0], [.22, 0], [.3, .12], [.31, .14], [.29, .14], [.2, .02], [0, .02]].map(p => new THREE.Vector2(p[0], p[1]));
    const bask = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), wick); bask.castShadow = bask.receiveShadow = true; bg.add(bask);
    const lc = E.P.cv(256, 128), lx = lc.getContext('2d'); lx.fillStyle = '#a8662e'; lx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 600; i++) { lx.fillStyle = `rgba(${(i % 3 === 0) ? '255,220,160' : '90,50,20'},.15)`; lx.fillRect((i * 37) % 256, (i * 61) % 128, 3, 2); }
    lx.strokeStyle = '#e8c890'; lx.lineWidth = 6; for (const x0 of [60, 128, 196]) { lx.beginPath(); lx.moveTo(x0 - 20, 30); lx.lineTo(x0 + 20, 98); lx.stroke(); }
    lx.fillStyle = '#2a1428'; for (const [ex, ey] of [[40, 70], [150, 40], [210, 90], [100, 100]]) { lx.beginPath(); lx.ellipse(ex, ey, 6, 3, .6, 0, 6.3); lx.fill(); }
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
    const loafM = new THREE.MeshStandardMaterial({ map: lt, roughness: .8 });
    [[0, .1, 0, 0], [-.11, .1, .07, .6], [.11, .1, -.05, -.4], [.02, .19, -.02, 1.2]].forEach(([lx0, ly, lz, ry]) => { const l = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 10), loafM); l.scale.set(1.35, .62, .85); l.position.set(lx0, ly, lz); l.rotation.y = ry; l.castShadow = l.receiveShadow = true; bg.add(l); });
  }
  // the red shoe left on the cobbles
  const shoe = card2(140, 90, x => C.drawProp(x, 'shoe'), 2).mesh; shoe.position.set(.35, 0, -.6); shoe.rotation.y = .25; scene.add(shoe);

  // ---------- helpers ----------
  function hideAll() { leads.forEach(r => { r.root.visible = false; }); crowd.forEach(c => c.r.root.visible = false); stage.visible = false; stageTorch.g.visible = false; lastTorch.g.visible = false; shoe.visible = false; }
  const face2cam = (r, k = .5) => { const p = r.root.position; r.root.rotation.y = clamp(Math.atan2(camera.position.x - p.x, camera.position.z - p.z), -1.2, 1.2) * k; };
  function cam(pos, tgt, fov, aper = 30, focusP = tgt, maxCoc = 10) {
    SUBJ = focusP.clone();
    camera.fov = fov; camera.position.copy(pos); camera.lookAt(tgt); camera.updateProjectionMatrix();
    post.dof.focus = camera.position.distanceTo(focusP); post.dof.aper = aper; post.dof.maxCoc = maxCoc;
  }
  const breath = (t, a = 1) => { camera.position.x += Math.sin(t * 1.9) * .006 * a; camera.position.y += Math.sin(t * 1.4 + 1) * .005 * a; };
  // walking on twos: legs swing, body bobs, arms counter-swing; ph advances with distance so feet don't skate much
  function walk(r, ph) { r.rest(); const s = Math.sin(ph); r.hipL.rotation.z = s * .42; r.hipR.rotation.z = -s * .42; r.bodyG.position.y = Math.abs(Math.cos(ph)) * .025; r.shL.rotation.z = -s * .25 - .06; r.shR.rotation.z = -s * .25 + .06; r.headG.rotation.z = s * .03; }
  const STEP = 2.6;   // radians of phase per metre walked
  // a dancer may not stand right in front of the lens or between the camera and what the shot is about
  let SUBJ = null;
  const fwd = new THREE.Vector3();
  function blocks(p) {
    const d = p.clone().setY(1.1).sub(camera.position), dist = d.length();
    if (dist < 2.3) return true;
    camera.getWorldDirection(fwd);
    const along = d.dot(fwd); if (along < 0) return false;
    const subjD = SUBJ ? SUBJ.distanceTo(camera.position) : 99;
    if (along > subjD - .6) return false;
    const perp = Math.sqrt(Math.max(0, dist * dist - along * along));
    return perp < .55 + along * Math.tan(camera.fov * Math.PI / 360) * (9 / 16) * .9;
  }
  function crowdDance(t, en = 1, rate = 1, emoOverride = null, filter = null) {
    const tc = twos(t);
    for (const c of crowd) {
      if ((filter && !filter(c)) || blocks(c.p)) { c.r.root.visible = false; continue; }
      c.r.root.visible = true; c.r.root.position.copy(c.p);
      if (c.style === 'exhausted' || en < .45) dance(c.r, c.ph + tc * 4.2 * c.rate * rate, 'exhausted', 1);
      else dance(c.r, c.ph + tc * 6.9 * c.rate * rate, c.style, c.en * en);
      face2cam(c.r, .45);
      c.r.face({ emo: emoOverride || c.emo, look: [0, 0], k: 2 });
    }
  }
  const hh = (x, z) => Math.max(0, -z * .18) + Math.sin(x * .2) * .4 + Math.sin(-z * .33 + 1) * .3;   // hill height at shrine-local x, z

  // ---------- the shots ----------
  const T = {
    door: at('l1', 'stepped') - .45, out1: at('l1', 'street') + .35, twitch: at('l1', 'dance') - .5, dance1: at('l1', 'dance'),
    feet: P.l2 - .05, face2: P.l2 + 2.1, worry: at('l2', "couldn't"),
    lapse0: at('l3', 'days') + .25, lapse1: P.l4 - .35,
    tap: at('l4', 'neighbour'), join: at('l4', 'joined') + .1, an1: at('l4', 'another', 0), an2: at('l4', 'another', 1),
    night5: at('l5', 'night'),
    more: at('l7', 'more'),
    built: at('l8', 'built'), hired: at('l8', 'hired'), musicOn: at('l8', 'musicians') + .55, out8: at('l8', 'dance', 0),
    stop: P.l9 + .05,
    fall: at('l10', 'collapsed') - .1, never: at('l10', 'never'),
    shoes: at('l11', 'given') - .25, slow: at('l11', 'slowly') - .3, stopped: at('l11', 'stopped'),
    bread: P.l12, panic: at('l12', 'mass') - .15,
    again: at('l13', 'again'), out: 55.55,
  };
  function render(t) {
    E.WIND.value = t; hideAll();
    const tc = twos(t);
    let torchOn = 0, fade = 1;
    const tr = R.troffea;
    if (t < T.feet) {
      // 1. Hot afternoon. Crane down from the roofs and the cathedral spire to her blue door; she steps out, looks round, starts to dance
      torchOn = mood('day', 'day', 0, v(0, 0, -4));
      const u = ss(0, T.door - .2, t);
      const p0 = v(-4.6, 2.4, 4.5), p1 = v(-.4, 1.5, -1.6);
      const c0 = v(-4.75, 34, -46), c1 = v(-1.35, 1.25, -8.2);
      const pos = lv(p0, p1, u), tg = lv(c0, c1, Math.pow(u, .7));
      pos.z += -ss(T.dance1, T.feet, t) * .7;   // slow push in once she dances
      cam(pos, tg, lerp(52, 40, u), 26, v(-1.3, 1.1, -7.2), 8); breath(t, u);
      doorG.userData.hinge.rotation.y = -ss(T.door, T.door + .45, t) * 1.7;
      tr.root.visible = true; tr.rest();
      const w0 = T.door + .3, w1 = T.out1;
      if (t < w0) { tr.root.position.set(-1.46, 0, -9.3); tr.root.visible = t > T.door + .1; }
      else if (t < w1) { const k = (t - w0) / (w1 - w0), z = lerp(-9.3, -6.9, ss(0, 1, k)); tr.root.position.set(lerp(-1.46, -1.25, k), 0, z); walk(tr, (z + 9.3) * STEP * 2.2); }
      else {
        tr.root.position.set(-1.25, 0, -6.9);
        if (t < T.twitch) { tr.headG.rotation.z = Math.sin(tc * 3) * .04; tr.shL.rotation.z = -.08; tr.shR.rotation.z = .08; }
        else if (t < T.dance1) { const k = (tc - T.twitch) / (T.dance1 - T.twitch); tr.hipR.rotation.z = .25 * Math.abs(Math.sin(k * 9)); tr.bodyG.rotation.z = -.04 * k; }   // a foot twitches
        else dance(tr, (tc - T.dance1) * 6.6, 'jig', ss(T.dance1, T.dance1 + .6, t));
      }
      const look = t < T.out1 + .5 ? [.2, 0] : t < T.out1 + 1.1 ? [-.7, -.1] : t < T.twitch ? [.6, -.1] : [0, .5];
      tr.face({ emo: t < T.twitch ? 'curious' : t < T.dance1 ? 'puzzled' : 'giddy', look, k: 1, blink: (tc > T.out1 + 1.2 && tc < T.out1 + 1.3) ? 1 : 0 });
      face2cam(tr, .4);
      cap(t, SH * .74);
    } else if (t < P.l3) {
      // 2. No music. Insert on her feet on the cobbles, then her face: a puzzled smile going to worry
      torchOn = mood('day', 'day', 0, v(-1, 0, -6));
      tr.root.visible = true; tr.root.position.set(-1.25, 0, -6.9); dance(tr, (tc - T.dance1) * 6.6, 'jig', 1); face2cam(tr, .25);
      if (t < T.face2) {
        const k = ss(T.feet, T.face2, t);
        cam(v(lerp(-.55, -.85, k), .26, -5.15), v(-1.3, .2, -6.9), 38, 70, v(-1.25, .2, -6.9), 14);
        tr.face({ emo: 'giddy', look: [0, .4], k: 2 });
      } else {
        const k = ss(T.face2, P.l3, t);
        cam(v(-.95, 1.7, lerp(-4.7, -5.0, k)), v(-1.25, 1.36 + Math.sin(tc * 6.6 * 2) * .03, -6.9), 34, 40, v(-1.25, 1.6, -6.9), 12); breath(t);
        tr.face({ emo: t < T.worry ? 'puzzled' : 'worried', look: t < T.worry ? [.3, 0] : [.1, .2], k: Math.floor(t * 12), drip: Math.floor((t - T.worry) * 6) / 2 });
      }
      cap(t, t < T.face2 ? SH * .3 : SH * .9);
    } else if (t < P.l4) {
      // 3. She danced for days: one locked frame, the sun wheels over and back, she keeps going, more dazed each night
      const k = ss(T.lapse0, T.lapse1, t), seg = k * 4;
      const MO = ['day', 'dusk', 'night', 'dawn', 'day'], i = Math.min(3, Math.floor(seg)), f = seg - i;
      torchOn = mood(MO[i], MO[i + 1], ss(0, 1, f), v(0, 0, -4));
      cam(v(2.6, 2.1, 3.2), v(-.9, 1.25, -6.6), 44, 20, v(-1.25, 1, -6.9), 6);
      tr.root.visible = true; tr.root.position.set(-1.25, 0, -6.9);
      const sp = 6.6 * (1 + k * 2.5);
      dance(tr, (tc - T.dance1) * 6.6 + (k * 4) * 12, k < .55 ? 'jig' : 'sway', 1 - k * .35); face2cam(tr, .4);
      tr.face({ emo: k < .2 ? 'giddy' : k < .55 ? 'dazed' : 'exhausted', look: [0, 0], k: Math.floor(t * 12) });
      // time-lapse passers-by: three townsfolk zip across the square
      [[.15, -2.0, 1], [.42, -3.6, -1], [.7, -1.1, 1]].forEach(([k0, z, d], j) => {
        const c = crowd[j].r, u2 = (k - k0) / .14; if (u2 < 0 || u2 > 1) return;
        c.root.visible = true; const xx = lerp(-7 * d, 7 * d, u2); c.root.position.set(xx, 0, z); walk(c, xx * STEP * d); c.root.rotation.y = 0; c.face({ emo: 'curious', look: [-d, 0], k: 1 });
      });
      cap(t, SH * .8);
    } else if (t < P.l5) {
      // 4. The baker watches from his door, his foot taps, he joins. A pan finds two more neighbours joining
      torchOn = mood('day', 'day', 0, v(2, 0, -3));
      const pk = ss(T.an1 - .7, T.an1 - .05, t);
      cam(lv(v(6.0, 1.5, 2.4), v(4.4, 1.7, 4.0), pk), lv(v(7.9, 1.3, -1.9), v(.6, 1.2, -4.4), pk), lerp(38, 44, pk), 28, lv(v(8.0, 1.1, -1.9), v(1.0, 1.1, -4.2), pk), 8); breath(t);
      tr.root.visible = true; tr.root.position.copy(SPOT.troffea); dance(tr, (tc - T.dance1) * 6.6 + 40, 'jig', .9); face2cam(tr, .4); tr.face({ emo: 'dazed', look: [0, 0], k: 1 });
      const b = R.baker; b.root.visible = true; b.rest(); b.root.position.set(8.0, 0, -1.9); b.root.rotation.y = -.35;
      if (t < T.tap) { b.face({ emo: 'curious', look: [-.9, 0], k: 1 }); b.shL.rotation.z = .1; b.shR.rotation.z = -.1; }
      else if (t < T.join) { b.hipR.rotation.z = .22 * Math.abs(Math.sin((tc - T.tap) * 14)); b.face({ emo: 'puzzled', look: [-.6, .4], k: 1 }); }
      else { dance(b, (tc - T.join) * 7, 'stomp', ss(T.join, T.join + .4, t)); b.face({ emo: 'giddy', look: [-.4, 0], k: 1 }); }
      for (const [r, tj, sp, st] of [[R.A, T.an1, SPOT.A, 'jig'], [R.B, T.an2, SPOT.B, 'spin']]) {
        r.root.visible = true; r.rest(); r.root.position.copy(sp); face2cam(r, .5);
        if (t < tj) r.face({ emo: 'curious', look: [-.5, 0], k: 1 });
        else { dance(r, (tc - tj) * 7, st, ss(tj, tj + .25, t)); r.face({ emo: 'giddy', look: [0, 0], k: 1 }); r.bodyG.scale.multiplyScalar(t - tj < .09 ? 1.06 : 1); }
      }
      cap(t, SH * .76);
    } else if (t < P.l6) {
      // 5. Within a month, hundreds: a high crane over the packed square, dusk falling into torch-lit night
      const k = ss(P.l5, P.l6, t);
      torchOn = mood('dusk', 'night', ss(T.night5 - 1.6, T.night5 + .4, t), v(0, 0, -3));
      cam(lv(v(1.2, 6.5, 9.5), v(2.4, 13, 12.5), k), lv(v(0, .5, -3.5), v(-.5, 0, -4), k), 46, 10, v(0, 0, -3), 4);
      crowdDance(t, 1);
      for (const [r, nm, st] of [[tr, 'troffea', 'sway'], [R.baker, 'baker', 'stomp'], [R.A, 'A', 'jig'], [R.B, 'B', 'spin'], [R.Cw, 'Cw', 'jig']]) { r.root.visible = true; r.root.position.copy(SPOT[nm]); dance(r, tc * 6.9 + nm.length, st, .9); face2cam(r, .4); r.face({ emo: nm === 'troffea' ? 'exhausted' : 'giddy', look: [0, -.5], k: 1 }); }
      cap(t, SH * .3);
    } else if (t < P.l7) {
      // 6. The city doctors by the well, heads in a book, trying to think, while the town dances behind them
      torchOn = mood('night', 'night', 0, v(4, 0, -2));
      cam(lv(v(4.1, 1.6, 3.4), v(4.1, 1.6, 2.9), ss(P.l6, P.l7, t)), v(4.1, 1.4, -1.6), 40, 45, v(4.1, 1.4, -1.6), 14); breath(t);
      crowdDance(t, .9, .9);
      for (const [r, nm] of [[R.doc1, 'doc1'], [R.doc2, 'doc2']]) { r.root.visible = true; r.rest(); r.root.position.copy(SPOT[nm]); face2cam(r, .3); r.headG.rotation.z = (nm === 'doc1' ? .08 : -.1) + Math.sin(tc * 2) * .02; }
      R.doc1.shL.rotation.z = .55; R.doc2.shR.rotation.z = -.15; R.doc2.shL.rotation.z = .05;
      R.doc1.face({ emo: 'puzzled', look: [-.5, .8], k: 1, blink: (tc > P.l6 + 1.1 && tc < P.l6 + 1.2) ? 1 : 0 });
      R.doc2.face({ emo: 'worried', look: [.6, .7], k: 1 });
      cap(t, SH * .8);
    } else if (t < P.l8) {
      // 7. "More dancing." Snap in on the old doctor: hand up, eyes lit, proud
      torchOn = mood('night', 'night', 0, v(4, 0, -2));
      const sn = t >= T.more - .05;
      cam(sn ? v(4.55, 1.62, 1.05 - ss(T.more, P.l8, t) * .25) : v(3.8, 1.6, 1.6), sn ? v(4.75, 1.3, -1.4) : v(4.1, 1.45, -1.6), sn ? 36 : 40, 40, v(4.7, 1.6, -1.4), 14);
      crowdDance(t, .9, .9);
      const d1 = R.doc1, d2 = R.doc2; d1.root.visible = d2.root.visible = true;
      d1.rest(); d2.rest(); d1.root.position.copy(SPOT.doc1); d2.root.position.copy(SPOT.doc2); face2cam(d1, .3); face2cam(d2, .3);
      d1.shL.rotation.z = .55;
      const up = ss(T.more - .1, T.more + .12, t); d1.shR.rotation.z = up * 2.75; d1.headG.scale.setScalar(t > T.more && t < T.more + .09 ? 1.08 : 1);
      if (d1.hat) d1.hat.position.y = d1.hatY + (t > T.more ? Math.max(0, .1 * Math.sin(Math.min(Math.PI, (t - T.more) * 8))) : 0);
      d1.face({ emo: t < T.more ? 'puzzled' : t < T.more + .5 ? 'idea' : 'proud', look: [0, 0], k: 1 });
      d2.face({ emo: t < T.more + .2 ? 'worried' : 'shock', look: [1, -.3], k: Math.floor(t * 12) });
      cap(t, SH * .9);
    } else if (t < P.l9) {
      // 8. A stage goes up in three hammer blows, the musicians hop on, the crowd dances harder
      torchOn = mood('night', 'night', 0, v(4, 0, -4));
      const k = ss(P.l8, P.l9, t);
      cam(lv(v(8.3, .8, .9), v(6.8, 1.05, .7), k), lv(v(5.2, 1.5, -6.3), v(5.4, 1.7, -6.5), k), 42, 26, v(5.4, 1.5, -6.4), 10); breath(t);
      stage.visible = true; const hits = [T.built, T.built + .3, T.built + .6];
      const sc = t < hits[0] ? .02 : t < hits[1] ? .4 : t < hits[2] ? .72 : 1;
      stage.scale.set(1, sc, 1); stageTorch.g.visible = t > hits[2]; stageTorch.on = ss(hits[2], hits[2] + .3, t);
      const energy = t < T.musicOn ? .8 : 1.15, rate = t < T.musicOn ? .9 : 1.25;
      crowdDance(t, energy, rate, t > T.out8 ? 'giddy' : null);
      const dr = R.drummer, pp = R.piper, deck = .96;
      for (const [r, x0, tj] of [[dr, 4.5, T.hired + .05], [pp, 6.3, T.hired + .35]]) {
        r.rest(); if (t < tj) continue; r.root.visible = true; const hop = Math.max(0, Math.sin(Math.min(Math.PI, (t - tj) * 9))) * .25;
        r.root.position.set(x0, deck + hop, -6.7); face2cam(r, .35);
      }
      const beat = Math.max(0, Math.sin((tc - T.musicOn) * 2 * Math.PI * 2.2));
      if (t > T.hired) {
        dr.bodyG.position.y = t > T.musicOn ? beat * .02 : 0; dr.shL.rotation.z = .25; dr.shR.rotation.z = t > T.musicOn ? .35 + beat * .5 : .2;
        dr.face({ emo: t > T.musicOn ? 'happy' : 'proud', look: [0, 0], k: 1 });
        pp.shL.rotation.z = .33; pp.shR.rotation.z = -.19; pp.headG.rotation.z = t > T.musicOn ? Math.sin(tc * 7) * .05 : 0; pp.bodyG.position.y = t > T.musicOn ? beat * .015 : 0;
        pp.face({ emo: 'calm', look: [0, 0], k: 1 });
      }
      for (const [r, nm, st] of [[tr, 'troffea', 'jig'], [R.baker, 'baker', 'stomp'], [R.A, 'A', 'jig'], [R.B, 'B', 'spin'], [R.Cw, 'Cw', 'jig']]) { if (blocks(SPOT[nm])) continue; r.root.visible = true; r.root.position.copy(SPOT[nm]); dance(r, tc * 6.9 * rate + nm.length, st, energy); face2cam(r, .4); r.face({ emo: 'giddy', look: [0, 0], k: 1 }); }
      cap(t, SH * .3);
    } else if (t < P.l10) {
      // 9. "It did not go well." The music stops dead; the baker, wrung out, turns and looks at us
      torchOn = mood('night', 'night', 0, v(1, 0, -2));
      cam(v(1.42, 1.46, .3), v(1.4, 1.14, -2.0), 33, 45, v(1.4, 1.38, -2), 14);
      stage.visible = true; stage.scale.set(1, 1, 1); stageTorch.g.visible = true; stageTorch.on = 1;
      crowdDance(t, .3, .6, 'exhausted');
      const b = R.baker; b.root.visible = true; b.root.position.copy(SPOT.baker); dance(b, tc * 3.5, 'exhausted', .6); b.root.rotation.y = 0; b.bodyG.rotation.z *= .35;
      b.face({ emo: t < P.l9 + .15 ? 'exhausted' : 'deadpan', look: [0, 0], k: Math.floor(t * 12), drip: Math.floor((t - P.l9) * 6) / 2 });
      cap(t, SH * .82);
    } else if (t < P.l11) {
      // 10. Low and serious: a dancer sinks to the cobbles while feet keep moving round her
      torchOn = mood('night', 'black', ss(T.never - 1, P.l11, t) * .25, v(-2, 0, -1.4));
      const k = ss(P.l10, P.l11, t);
      cam(lv(v(-1.4, .55, 1.6), v(-2.9, .62, 2.3), k), lv(v(-2.2, .8, -1.4), v(-3.05, .3, -1.4), ss(T.fall, T.fall + 1.4, t)), lerp(40, 48, k), 60, v(-2.2, .5, -1.4), 16);
      stage.visible = true; stageTorch.g.visible = true; stageTorch.on = 1;
      crowdDance(t, .3, .55, 'exhausted');
      const c = R.Cw; c.root.visible = true; c.root.position.copy(SPOT.Cw); face2cam(c, .25);
      if (t < T.fall) { dance(c, tc * 3.5, 'exhausted', 1); c.face({ emo: 'exhausted', look: [0, .3], k: Math.floor(t * 12) }); }
      else { collapse(c, ss(T.fall, T.fall + 1.1, t)); c.face({ emo: t < T.never ? 'exhausted' : 'sad', look: [0, 0], k: 3, blink: t > T.never + .2 ? 1 : 0 }); }
      for (const [r, nm] of [[R.B, 'B'], [R.A, 'A'], [tr, 'troffea']]) { if (blocks(SPOT[nm])) continue; r.root.visible = true; r.root.position.copy(SPOT[nm]); dance(r, tc * 4 + nm.length, 'exhausted', 1); face2cam(r, .4); r.face({ emo: 'exhausted', look: [0, 0], k: 1 }); }
      cap(t, SH * .78);
    } else if (t < P.l12) {
      // 11. Dawn on the hill: the dancers led up to the shrine, given red shoes, and slowly it stops
      torchOn = mood('dawn', 'dawn', 0, v(SHRINE.x, 0, SHRINE.z - 4));
      const S = SHRINE;
      if (t < T.shoes) {
        const k = ss(P.l11, T.shoes, t);
        cam(v(S.x + .4, hh(.4, 6) + 1.5 + k * .3, S.z + 6.5), v(S.x + .4, 2.9, S.z - 11), 44, 14, v(S.x, 1, S.z - 1), 6); breath(t);
        [[tr, -.2, 0], [R.baker, .6, 1.4], [R.A, -.5, 2.6], [R.B, .4, 3.8]].forEach(([r, x0, lag]) => {
          // they cross the frame toward the chapel path, the way paper figures walk: side-on to us
          r.root.visible = true; const xx = lerp(-1.4, 2.2, k) - lag * .55, z = -2.2 - x0 * .5; r.root.position.set(S.x + xx, hh(xx, z), S.z + z);
          if (r === tr) dance(r, tc * 3.2, 'sway', .6); else walk(r, xx * STEP * 1.6);
          r.root.rotation.y = .45; r.face({ emo: r === tr ? 'dazed' : 'exhausted', look: [0, -.3], k: 1 });
        });
      } else if (t < T.slow) {
        // insert: the red shoes, still stepping on the dewy path
        const r = R.red, z = -1.0, x0 = .3; r.root.visible = true; r.root.position.set(S.x + x0, hh(x0, z), S.z + z); r.root.rotation.y = 0;
        dance(r, tc * 3.4, 'sway', .9); r.hipL.rotation.z = Math.sin(tc * 3.4) * .18; r.hipR.rotation.z = -Math.sin(tc * 3.4) * .18;
        const gy = hh(x0, z);
        cam(v(S.x + x0 + .35, gy + .3, S.z + z + 1.2 - ss(T.shoes, T.slow, t) * .2), v(S.x + x0, gy + .16, S.z + z), 36, 70, v(S.x + x0, gy + .15, S.z + z), 16);
        r.face({ emo: 'dazed', look: [0, 0], k: 1 });
      } else {
        const r = R.red, z = -1.0, x0 = .3, gy = hh(x0, z); r.root.visible = true; r.root.position.set(S.x + x0, gy, S.z + z); r.root.rotation.y = 0;
        const en = 1 - ss(T.slow, T.stopped + .2, t);
        // the phase slows with the energy, so she winds down rather than freezing
        const ph = 3.4 * (Math.min(t, T.stopped + .3) - T.slow) * (1 - .5 * ss(T.slow, T.stopped + .3, t)) + T.slow * 3.4;
        if (en > .02) dance(r, Math.floor(ph * 12 / 3.4) / 12 * 3.4, 'sway', en); else r.rest();
        cam(v(S.x + x0 + .5, gy + 1.65, S.z + z + 2.4 - ss(T.slow, P.l12, t) * .4), v(S.x + x0, gy + 1.2, S.z + z), 36, 30, v(S.x + x0, gy + 1.4, S.z + z), 12);
        r.face({ emo: en > .4 ? 'exhausted' : en > .05 ? 'dazed' : 'calm', look: [0, 0], k: 1, blink: t > T.stopped + .35 && t < T.stopped + .5 ? 1 : 0 });
      }
      cap(t, SH * .8);
    } else if (t < P.l13) {
      // 12. Poisoned bread? The baker's loaves at dusk. Mass panic? The empty square, one red shoe on the cobbles
      torchOn = mood('dusk', 'dusk', 0, v(2, 0, -2)) * .4;
      shoe.visible = true; shoe.position.set(.35, 0, -.6); shoe.rotation.set(0, .25, 0); shoe.scale.setScalar(1.3);
      if (t < T.panic) cam(v(lerp(7.25, 7.4, ss(T.bread, T.panic, t)), 1.3, -1.45), v(7.9, .98, -2.4), 36, 50, v(7.9, 1.0, -2.4), 14);
      else { const k = ss(T.panic, P.l13, t); cam(v(lerp(.75, .6, k), .42, lerp(1.5, 1.05, k)), v(-.4, .55, -6), 42, 50, v(.35, .1, -.6), 14); }
      cap(t, t < T.panic ? SH * .8 : SH * .3);
    } else {
      // 13. Night. One torch, one shoe. A drumbeat, the shoe twitches, the torch gutters out
      torchOn = mood('black', 'black', 0, v(1, 0, -1)) ;
      for (const T2 of torches) T2.on = 0;
      lastTorch.g.visible = true; lastTorch.on = t < T.out - .35 ? 1 : t < T.out ? (.4 + .6 * Math.abs(Math.sin(t * 61))) * (1 - ss(T.out - .35, T.out, t)) : 0;
      shoe.visible = true; shoe.scale.setScalar(1.3); const tw = t - (T.again + .12);
      shoe.position.set(.35, tw > 0 ? Math.max(0, Math.sin(Math.min(Math.PI, tw * 14))) * .05 : 0, -.6); shoe.rotation.set(0, .25, tw > 0 ? Math.sin(Math.min(Math.PI, tw * 14)) * .12 : 0);
      const k = ss(P.l13, T.out, t);
      cam(v(lerp(1.45, .95, k), lerp(.62, .36, k), lerp(2.7, 1.25, k)), v(lerp(.6, .4, k), lerp(.4, .14, k), -.8), 40, 50, v(.35, .1, -.6), 14);
      fade = t < T.out ? 1 : Math.max(0, 1 - (t - T.out) / .1) * .25 * (1 - ss(T.out, T.out + .8, t));
      cap(t, SH * .3);
    }
    if (t < P.l13) for (const T2 of torches) if (T2 !== stageTorch && T2 !== lastTorch) T2.on = 1;
    torchesSet(t, Math.max(torchOn, t >= P.l13 ? 1 : 0), torches);
    // fades: rise from black at the open, dips across the time-lapse and into the shrine
    fade *= ss(0, .5, t);
    fade *= 1 - .9 * (1 - ss(P.l11 - .15, P.l11 + .25, t)) * ss(P.l11 - .45, P.l11 - .15, t);
    post.vig.uniforms.fade.value = fade;
    scene.updateMatrixWorld(true); post.composer.render();
  }
  function cap(t, y) {
    const c = CH.find(c => t >= c.t0 && t < c.end);
    if (!c) return caption(null);
    caption(c.words, c.key, SH * .74, c.times, t);   // one fixed caption position for the whole film
  }
  const _render = render;

  // ---------- events for the sound mix ----------
  const EV = [];
  for (const id of Object.keys(P)) EV.push({ t: P[id], type: 'voice', id });
  EV.push({ t: 0, type: 'bell' }, { t: 1.55, type: 'bell' }, { t: 0, type: 'amb_day' });
  EV.push({ t: T.door, type: 'door' });
  // clogs: her steps out of the door, then every planted foot of the jig (sampled from the dance phase)
  for (let t = T.door + .3; t < T.out1; t += .42) EV.push({ t, type: 'step' });
  const clogs = (a, b, ph0, rate, vol = 1) => { let prev = 0; for (let t = a; t < b; t += 1 / 48) { const s2 = Math.sin(((Math.floor(t * 12) / 12) - ph0) * rate * 2); if (s2 < 0 && prev >= 0) EV.push({ t, type: 'clog', vol }); prev = s2; } };
  clogs(T.dance1, P.l3, T.dance1, 6.6);
  EV.push({ t: T.lapse0, type: 'whoosh' }, { t: T.lapse0 + .1, type: 'timelapse' });
  EV.push({ t: P.l4, type: 'amb_day' }, { t: T.join, type: 'pop' }, { t: T.an1, type: 'pop' }, { t: T.an2, type: 'pop' });
  clogs(T.join, P.l5, T.join, 7, .8);
  EV.push({ t: P.l5, type: 'crowd', dur: P.l9 - P.l5 + .2 }, { t: P.l5, type: 'amb_night' });
  EV.push({ t: T.more, type: 'sting' });
  EV.push({ t: T.built, type: 'hammer' }, { t: T.built + .3, type: 'hammer' }, { t: T.built + .6, type: 'hammer' }, { t: T.hired + .05, type: 'pop' }, { t: T.hired + .35, type: 'pop' });
  EV.push({ t: T.musicOn, type: 'music', dur: T.stop - T.musicOn });
  EV.push({ t: T.stop, type: 'recordstop' });
  EV.push({ t: T.fall + .95, type: 'thud' });
  EV.push({ t: P.l11 - .3, type: 'whoosh' }, { t: P.l11, type: 'amb_hill', dur: P.l12 - P.l11 }, { t: T.stopped + .3, type: 'bell_far' });
  EV.push({ t: P.l12, type: 'amb_dusk', dur: P.l13 - P.l12 });
  EV.push({ t: P.l13, type: 'amb_torch', dur: T.out - P.l13 }, { t: T.again + .1, type: 'drum' }, { t: T.out - .35, type: 'gutter' });
  EV.sort((a, b) => a.t - b.t);
  return { render: _render, DUR, EV };
}
