// The Corpse on Trial (Rome, 897): the shots. Narration offsets P[line] (s) place each voice line; each beat is timed to its words.
// Characters pose on twos, camera and lights move on ones. Captions sit at one fixed height for the whole film.
export function setup(E, WORDS) {
  const { THREE, scene, camera, post, makeChar, mood, caption, CAST, crowdSpec, candles, candlesSet, torches, torchFlame, shafts, THRONE, GRAVE, coffin, coffinLid, dirtPile, RIVER, waterU, splash, CELL, v, card2, C, P: PP, ox, W: SW, H: SH } = E;
  // line offsets: packed tight (retention), a slightly longer breath only before the big beats
  const L = Object.fromEntries(WORDS.map(l => [l.id, l]));
  const GAP = { l5: .35, l7: .3, l9: .4, l11: .4, l13: .4 };
  const P = {}; { let t0 = 0; for (const l of WORDS) { P[l.id] = t0; t0 += L[l.id].speech1 + (GAP['l' + (+l.id.slice(1) + 1)] ?? .22); } }
  const at = (id, w, n = 0) => { const ws = L[id].words.filter(x => x.w.toLowerCase().startsWith(w.toLowerCase())); return P[id] + ws[n].t0; };
  const end = id => P[id] + L[id].speech1;
  const DUR = Math.ceil((end('l13') + 1.4) * 24) / 24;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ss = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
  const lerp = (a, b, u) => a + (b - a) * u;
  const lv = (a, b, u) => a.clone().lerp(b, u);
  const twos = t => Math.floor(t * 12) / 12;
  const speaking = (id, t) => L[id].words.some(w => t >= P[id] + w.t0 && t < P[id] + w.t1);
  const flap = t => Math.floor(t * 8) % 2 === 0;

  // ---------- captions: chunks of up to 3 words, broken at pauses; key words in gold ----------
  const KEY = new Set(['897', 'pope', 'corpse', 'trial', 'formosus', 'nine', 'months', 'stephen', 'hated', 'dug', 'robes', 'throne', 'charges', 'lying', 'illegally', "can't", 'talk', 'terrified', 'deacon', 'answer', 'verdict', 'guilty', 'three', 'fingers', 'river', 'tiber', "didn't", 'monk', 'miracles', 'rome', 'prison', 'strangled']);
  const CH = [];
  for (const l of WORDS) {
    let cur = null;
    l.words.forEach((w, i) => {
      const gap = i ? w.t0 - l.words[i - 1].t1 : 99;
      if (!cur || cur.words.length >= 3 || gap > .2) { cur = { words: [], times: [], key: [] }; CH.push(cur); cur.line = l.id; }
      const bare = w.w.toLowerCase().replace(/[^a-z0-9']/g, '');
      cur.key.push(KEY.has(bare) ? cur.words.length : -1);
      cur.words.push(w.w.toUpperCase()); cur.times.push(P[l.id] + w.t0); cur.t1 = P[l.id] + w.t1;
    });
  }
  CH.forEach((c, i) => { c.t0 = c.times[0]; const nx = CH[i + 1]; c.end = nx && nx.line === c.line ? nx.times[0] : c.t1 + .35; c.key = c.key.filter(k => k >= 0); });

  // ---------- the cast ----------
  const R = {};
  for (const k of ['stephen', 'formosus', 'deacon', 'monk']) { R[k] = makeChar(CAST[k], 2); scene.add(R[k].root); }
  R.dig1 = makeChar(crowdSpec(1, 'roman'), 2); R.dig2 = makeChar(crowdSpec(2, 'roman'), 2); R.dig1.hold('shovel', 1); R.dig2.hold('shovel', -1);
  R.g1 = makeChar(crowdSpec(3, 'roman'), 2); R.g2 = makeChar(crowdSpec(4, 'roman'), 2);
  for (const k of ['dig1', 'dig2', 'g1', 'g2']) scene.add(R[k].root);
  // torches carried by the guards on the bridge
  const gT = [R.g1, R.g2].map(r => { r.hold('torch', 1); const g = new THREE.Group(); g.position.set(0, .2, 0); r.props.torch.add(g); return torchFlame(g, .05, 7); });
  const leads = Object.values(R);
  // basilica crowd: Romans, monks and clerics along both colonnades, turned in toward the nave
  const crowd = [];
  const spots = [[-3.3, -10.4], [-2.6, -9.2], [-3.5, -8.0], [-2.5, -6.8], [-3.4, -5.6], [-2.4, -4.4], [-3.3, -3.2], [3.3, -10.4], [2.6, -9.2], [3.5, -8.0], [2.5, -6.8], [3.4, -5.6], [2.4, -4.4], [3.3, -3.2], [-1.6, -2.2], [1.7, -2.4]];
  spots.forEach(([x, z], i) => { const r = makeChar(crowdSpec(10 + i), 1); scene.add(r.root); crowd.push({ r, p: v(x, 0, z), side: Math.sign(x), ph: i * 1.3, emo: ['curious', 'worried', 'shock', 'puzzled'][i % 4] }); });
  // the mob that turns on Stephen: turned to face the dais
  const mob = [[-1.5, -6.6], [-.5, -7.2], [.6, -6.9], [1.6, -6.4], [-1.0, -5.4], [1.0, -5.3], [0, -4.6], [-2.1, -4.8], [2.1, -4.7]].map(([x, z], i) => { const r = makeChar(crowdSpec(60 + i), 1); scene.add(r.root); return { r, x, z }; });
  // riverbank onlookers at dawn
  const bank = [0, 1, 2, 3].map(i => { const r = makeChar(crowdSpec(40 + i, ['roman', 'romana', 'romana', 'roman'][i]), 2); scene.add(r.root); return r; });

  // ---------- props built for the shots ----------
  const dirtM = new THREE.MeshStandardMaterial({ color: '#4a3624', roughness: 1 });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), dirtM); mound.scale.set(1.25, .22, .6); mound.position.copy(GRAVE).add(v(0, 0, -4)); mound.castShadow = mound.receiveShadow = true; scene.add(mound);
  const clods = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(.05 + (i % 3) * .02), dirtM); m.castShadow = true; scene.add(m); clods.push(m); }
  // the fly that circles the corpse
  const fly = card2(60, 40, x => { x.setTransform(2, 0, 0, 2, 0, 0); x.fillStyle = 'rgba(220,235,255,.7)'; x.beginPath(); x.ellipse(20, 12, 13, 8, -.5, 0, 6.3); x.ellipse(40, 12, 13, 8, .5, 0, 6.3); x.fill(); x.strokeStyle = PP.INK; x.lineWidth = 2; x.stroke(); x.fillStyle = '#1a1a1e'; x.beginPath(); x.ellipse(30, 24, 9, 11, 0, 0, 6.3); x.fill(); return { W: 60, H: 40, ax: 30, ay: 24 }; }, 2).mesh;
  fly.scale.setScalar(.6); scene.add(fly);
  // golden "miracle" rays behind the body on the bank
  const rays = card2(800, 800, x => { x.setTransform(2, 0, 0, 2, 0, 0); for (let k = 0; k < 16; k++) { const a0 = k / 16 * 6.283, a1 = a0 + .18; x.beginPath(); x.moveTo(400, 400); x.lineTo(400 + Math.cos(a0) * 400, 400 + Math.sin(a0) * 400); x.lineTo(400 + Math.cos(a1) * 400, 400 + Math.sin(a1) * 400); x.closePath(); x.fillStyle = k % 2 ? '#ffd86a' : '#ffe9a8'; x.fill(); } return { W: 800, H: 800, ax: 400, ay: 400 }; }, 1).mesh;
  rays.material.transparent = true; rays.material.alphaTest = .01; rays.material.emissive = new THREE.Color('#ffcf5a'); rays.material.emissiveIntensity = .9; rays.castShadow = false; scene.add(rays);
  const sparks = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#fff2b0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(.08); scene.add(s); sparks.push(s); }
  // bubbles where the body sank
  const bubbles = []; for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.04 + (i % 3) * .02, 10, 8), new THREE.MeshStandardMaterial({ color: '#cfe0ff', roughness: .1, transparent: true, opacity: .7 })); scene.add(b); bubbles.push(b); }

  // ---------- helpers ----------
  function hideAll() { R.formosus.hipL.visible = R.formosus.hipR.visible = true; seatClip.constant = 1e4; leads.forEach(r => r.root.visible = false); crowd.forEach(c => c.r.root.visible = false); bank.forEach(r => r.root.visible = false); mob.forEach(m => m.r.root.visible = false); fly.visible = false; rays.visible = false; sparks.forEach(s => s.visible = false); bubbles.forEach(b => b.visible = false); clods.forEach(c => c.visible = false); splash(-1); }
  let SUBJ = null;
  function cam(pos, tgt, fov, aper = 30, focusP = tgt, maxCoc = 10) {
    SUBJ = focusP.clone();
    camera.fov = fov; camera.position.copy(pos); camera.lookAt(tgt); camera.updateProjectionMatrix();
    post.dof.focus = camera.position.distanceTo(focusP); post.dof.aper = aper; post.dof.maxCoc = maxCoc;
  }
  const breath = (t, a = 1) => { camera.position.x += Math.sin(t * 1.9) * .006 * a; camera.position.y += Math.sin(t * 1.4 + 1) * .005 * a; };
  const shake = (t, t0, a = .04) => { const k = Math.exp(-Math.max(0, t - t0) * 9) * (t >= t0 ? 1 : 0); camera.position.x += Math.sin(t * 90) * a * k; camera.position.y += Math.cos(t * 77) * a * k; };
  function walk(r, ph) { r.rest(); const s = Math.sin(ph); r.hipL.rotation.z = s * .42; r.hipR.rotation.z = -s * .42; r.bodyG.position.y = Math.abs(Math.cos(ph)) * .025; r.shL.rotation.z = -s * .25 - .06; r.shR.rotation.z = -s * .25 + .06; r.headG.rotation.z = s * .03; }
  const face2cam = (r, k = .5) => { const p = r.root.position; r.root.rotation.y = clamp(Math.atan2(camera.position.x - p.x, camera.position.z - p.z), -1.2, 1.2) * k; };
  const fwd = new THREE.Vector3();
  function blocks(p) {
    const d = p.clone().setY(1.1).sub(camera.position), dist = d.length();
    if (dist < 1.6) return true;
    camera.getWorldDirection(fwd); const along = d.dot(fwd); if (along < 0) return false;
    const subjD = SUBJ ? SUBJ.distanceTo(camera.position) : 99; if (along > subjD - .6) return false;
    const perp = Math.sqrt(Math.max(0, dist * dist - along * along));
    return perp < .45 + along * Math.tan(camera.fov * Math.PI / 360) * (9 / 16) * .7;
  }
  // the basilica crowd: idle sway, faces per beat; angry: fists up and a step toward the dais
  function crowdShow(t, emo, angry = 0) {
    const tc = twos(t);
    for (const c of crowd) {
      const p = c.p.clone(); if (angry) p.z -= angry * .8; p.x -= c.side * angry * .3;
      if (blocks(p)) { c.r.root.visible = false; continue; }
      const r = c.r; r.root.visible = true; r.rest(); r.root.position.copy(p); r.root.rotation.y = -c.side * .55;
      r.bodyG.rotation.z = Math.sin(tc * 1.3 + c.ph) * .02;
      if (angry) { const pump = Math.abs(Math.sin(tc * 5 + c.ph)); r.shL.rotation.z = -(2.4 + pump * .3) * (c.ph % 2.6 > 1.3 ? 1 : .2); r.shR.rotation.z = (2.4 + pump * .3); r.bodyG.position.y = pump * .03; }
      r.face({ emo: angry ? (Math.floor(tc * 6 + c.ph) % 2 ? 'angry' : 'fume') : (typeof emo === 'function' ? emo(c) : emo || c.emo), look: [-c.side * .5, 0], k: tc });
    }
  }
  // seated on the throne his long alb would hang down through the seat: clip him below the seat top while he sits
  const seatClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e4);
  R.formosus.root.traverse(o => { if (o.isMesh) { o.material.clippingPlanes = [seatClip]; if (o.customDepthMaterial) o.customDepthMaterial.clippingPlanes = [seatClip]; } });
  // Formosus on the throne: a little sunk into the seat, slumped; tilt and loll per beat
  function throneSit(r, tilt = .06, loll = .25, drop = 0) {
    r.root.visible = true; r.rest();
    r.root.position.set(THRONE.x, THRONE.y + .2 + drop, THRONE.z + .16); r.root.rotation.y = 0;
    r.bodyG.rotation.z = -tilt; r.bodyG.scale.y = .96;
    r.headG.rotation.z = loll; if (r.hat) { r.hat.rotation.z = loll * .7; r.hat.position.y = r.hatY - .01; }
    r.shL.rotation.z = -.05; r.shR.rotation.z = .05; r.hipL.rotation.z = -.08; r.hipR.rotation.z = .1; r.hipL.visible = r.hipR.visible = false; seatClip.constant = -(THRONE.y + .55); // legs and hem would poke through the seat
    r.face({ emo: 'dead', look: [0, 0] });
  }
  function stephenAt(r, x, y, z) { r.root.visible = true; r.rest(); r.root.position.set(x, y, z); }
  function deaconStand(r, x, z, t, tremble = 1) { r.root.visible = true; r.rest(); r.root.position.set(x, .5, z); r.bodyG.position.x = Math.sin(twos(t) * 40) * .006 * tremble; r.shL.rotation.z = -.12; r.shR.rotation.z = .12; }

  // ---------- shot times ----------
  const T = {
    s2: P.l2 - .2, s3: P.l3 - .1, s4: P.l4 - .1, dug: at('l4', 'dug'), s4b: at('l4', 'dressed') - .15, robes: at('l4', 'robes'), propped: at('l4', 'propped'),
    s5: P.l5 - .3, s6: P.l6 - .15, corpse6: at('l6', 'corpse'), lying: at('l6', 'lying'), illegal: at('l6', 'illegally'),
    s7: P.l7 - .2, s8: P.l8 - .1, answer: at('l8', 'answer'), s9: P.l9 - .2, guilty: at('l9', 'guilty'),
    s10: P.l10 - .2, cut: at('l10', 'cut'), s10b: at('l10', 'threw') - .5, threw: at('l10', 'threw'), river: at('l10', 'river'),
    s11: P.l11 - .2, surf: end('l11') - .1, s12: P.l12 - .15, pulled: at('l12', 'pulled'), whisper: at('l12', 'people') - .1, rome: at('l12', 'rome') - .25,
    s13: P.l13 - .2, prison: at('l13', 'prison'), strangled: at('l13', 'strangled'), out: end('l13') + .25,
  };

  // ---------- the shots ----------
  function render(t) {
    E.WIND.value = t; waterU.time.value = t; hideAll();
    const tc = twos(t);
    let candleOn = 0, torchOn = 0, fade = 1, over = null;
    const st = R.stephen, fo = R.formosus, de = R.deacon, mo = R.monk;
    shafts.forEach(s => s.visible = false);
    if (t < T.s2) {
      // 1. The hook. Frame 0 already shows the whole idea: a corpse on a throne, a pope screaming at it, the camera driving in.
      //    Hard cut to the dead face on "dead", hard cut back wide to the whole court on "put"
      candleOn = mood('interior', 'interior', 0, v(0, 0, -10)); shafts.forEach(s => s.visible = true);
      const cDead = at('l1', 'dead') - .04, cPut = at('l1', 'put') - .04;
      if (t < cDead) { const u = clamp(t / cDead); cam(v(lerp(-.45, -.25, u), lerp(2.1, 2.0, u), lerp(-6.2, -7.9, u)), v(-.3, 1.55, -12.3), 42, 22, v(-.4, 1.6, -12.2), 8); shake(t, 0, .05); }
      else if (t < cPut) { const u = ss(cDead, cPut, t); cam(v(.12, 2.0, lerp(-9.85, -10.1, u)), v(0, 1.7, -12.85), 32, 16, v(0, 1.9, -12.8), 8); }
      else { const u = ss(cPut, T.s2, t); cam(v(lerp(.5, .3, u), lerp(2.7, 2.6, u), lerp(-4.0, -4.6, u)), v(0, 1.35, -11.8), 46, 26, v(0, 1.5, -12), 8); shake(t, at('l1', 'trial'), .02); }
      throneSit(fo, .06, t > cDead ? .4 : .22);
      stephenAt(st, -1.2, .25, -11.45); st.root.rotation.y = .15; st.shR.rotation.z = 1.85 + Math.sin(tc * 9) * .05; st.bodyG.rotation.z = Math.sin(tc * 9) * .02; st.face({ emo: flap(t) ? 'angry' : 'fume', look: [.8, 0], k: tc });
      deaconStand(de, 1.0, -12.3, t); de.root.rotation.y = -.3; de.face({ emo: 'scared', look: [-.7, 0], k: tc });
      crowdShow(t, t > cPut ? 'shock' : (c => c.emo));
    } else if (t < T.s3) {
      // 2. Nine months dead: his grave at night, the tombstone, the moon behind the cypresses
      torchOn = mood('night', 'night', 0, GRAVE.clone().add(v(0, 0, -4)));
      const u = ss(T.s2, T.s3, t);
      cam(GRAVE.clone().add(v(lerp(1.4, .6, u), lerp(.7, .95, u), lerp(-.6, -2.0, u))), GRAVE.clone().add(v(0, .75, -5.1)), 36, 26, GRAVE.clone().add(v(0, .8, -5.1)), 8);
      mound.visible = true; coffin.position.y = -.9; coffinLid.position.set(0, .48, 0); coffinLid.rotation.set(0, 0, 0);
      waterU.time.value = t;
    } else if (t < T.s4) {
      // 3. Stephen the Sixth: smug, then furious at the name
      candleOn = mood('interior', 'interior', 0, v(-1.6, 0, -11)); shafts.forEach(s => s.visible = true);
      const u = ss(T.s3, T.s4, t);
      cam(v(-1.15, lerp(1.95, 1.9, u), lerp(-8.5, -8.9, u)), v(-1.7, 1.62, -11.6), 34, 24, v(-1.7, 1.8, -11.6), 8);
      stephenAt(st, -1.7, .25, -11.6); st.root.rotation.y = .1;
      const hated = at('l3', 'hated');
      st.face({ emo: t < hated - .15 ? 'smug' : (flap(t) ? 'angry' : 'fume'), look: t < hated - .15 ? [.4, 0] : [0, 0], k: tc });
      if (t > hated - .15) { st.headG.rotation.z = Math.sin(tc * 14) * .05; st.shL.rotation.z = -.5; st.shR.rotation.z = .5; } else { st.shL.rotation.z = -.15; st.shR.rotation.z = .15; }
      shake(t, hated, .02);
      crowdShow(t, 'worried');
    } else if (t < T.s4b) {
      // 4a. They dig him up: two diggers, earth flying, the coffin hauled out of the pit, the lid off
      torchOn = mood('night', 'night', 0, GRAVE.clone().add(v(0, 0, -4)));
      const u = ss(T.s4, T.s4b, t);
      cam(GRAVE.clone().add(v(lerp(.5, .3, u), lerp(2.9, 2.7, u), lerp(1.6, 1.1, u))), GRAVE.clone().add(v(0, .3, -4.4)), 48, 26, GRAVE.clone().add(v(0, .3, -4)), 8);
      const dk = ss(T.s4 + .2, T.dug, t);
      mound.visible = dk < .5; mound.scale.y = .22 * (1 - dk * 2);
      coffin.position.y = lerp(-.9, .02, ss(T.dug - .1, T.s4b - .25, t));
      const lid = ss(T.s4b - .4, T.s4b - .1, t); coffinLid.position.set(lerp(0, .3, lid), .48 + lid * .3, lerp(0, .5, lid)); coffinLid.rotation.x = lid * .9;
      [[R.dig1, -1.65, -4.7, .35, 0], [R.dig2, 1.6, -4.8, -.35, 1.7]].forEach(([r, x, z, ry, ph]) => {
        r.root.visible = true; r.rest(); r.root.position.copy(GRAVE).add(v(x, 0, z)); r.root.rotation.y = ry;
        const cyc = Math.sin(tc * 7 + ph), side = x < 0 ? 1 : -1;
        r.bodyG.rotation.z = side * (-.15 - Math.max(0, cyc) * .25); r.shR.rotation.z = .4 + cyc * .5; r.shL.rotation.z = -.4 + cyc * .5;
        r.hipL.rotation.z = -.15; r.hipR.rotation.z = .15; r.face({ emo: 'exhausted', look: [side * .6, .5], k: tc });
      });
      clods.forEach((c, i) => { const k = ((t - T.s4) * 1.2 + i / clods.length) % 1, side = i % 2 ? 1 : -1; c.visible = t < T.dug + .2; c.position.copy(GRAVE).add(v(side * (.4 + k * 1.6), .1 + k * 2.2 - k * k * 2.2, -4 + (i % 3) * .2)); c.rotation.set(k * 6, k * 4, 0); });
      if (t > T.dug - .1) { fo.root.visible = true; fo.rest(); fo.root.position.copy(GRAVE).add(v(.82, coffin.position.y + .47, -4.0)); fo.root.rotation.set(-Math.PI / 2 + .35, 0, Math.PI / 2); fo.face({ emo: 'dead' }); fo.root.visible = lid > .2; }
    } else if (t < T.s5) {
      // 4b. Dressed in his robes and propped on the throne: he drops into the seat, the hat drops onto his head, a monk props him up
      candleOn = mood('interior', 'interior', 0, v(0, 0, -12)); shafts.forEach(s => s.visible = true);
      const u = ss(T.s4b, T.s5, t);
      { const pb = ss(T.propped - .7, T.propped + .2, t); cam(v(lerp(.35, .6, pb), lerp(1.75, 1.8, pb), lerp(lerp(-8.8, -9.3, u), -8.2, pb)), v(lerp(0, .3, pb), 1.42, -12.9), lerp(36, 42, pb), 22, v(0, 1.6, -12.9), 8); breath(t); }
      const dropU = ss(T.s4b, T.s4b + .35, t), bounce = Math.sin(clamp((t - T.s4b - .35) / .3) * Math.PI) * .06 * (t > T.s4b + .35 ? 1 : 0);
      const tilt = t < T.propped ? lerp(.05, .35, ss(T.robes, T.robes + .5, t)) : lerp(.35, .05, ss(T.propped, T.propped + .5, t));
      throneSit(fo, tilt, tilt * 1.2, (1 - dropU) * 1.6 + bounce);
      if (fo.hat) { const hd = ss(T.robes - .1, T.robes + .25, t); fo.hat.position.y = fo.hatY + (1 - hd) * .9; fo.hat.visible = hd > 0; }
      if (t > T.propped - .6) {
        const k = ss(T.propped - .6, T.propped, t); mo.root.visible = true; mo.rest(); mo.root.position.set(lerp(2.4, 1.02, k), .5, -12.95); mo.root.rotation.y = -.3; if (k < 1) walk(mo, k * 6); mo.shL.rotation.z = -.95 * ss(T.propped - .2, T.propped + .1, t); mo.face({ emo: 'worried', look: [-.6, 0], k: tc });
      }
    } else if (t < T.s6) {
      // 5. The trial begins: the whole nave from the doors, the court assembled, a slow push toward the throne
      candleOn = mood('interior', 'interior', 0, v(0, 0, -8)); shafts.forEach(s => s.visible = true);
      const u = ss(T.s5, T.s6, t);
      cam(v(0, lerp(4.4, 3.6, u), lerp(4.5, 2.6, u)), v(0, 1.6, -12), 42, 30, v(0, 1.5, -11), 6);
      throneSit(fo, .06, .25); stephenAt(st, -1.7, .25, -11.6); st.root.rotation.y = .3; st.face({ emo: 'smug', look: [.6, 0] });
      deaconStand(de, 1.15, -12.3, t); de.face({ emo: 'worried', look: [-.5, 0] });
      crowdShow(t, 'curious');
    } else if (t < T.s7) {
      // 6. The charges: Stephen screaming over his shoulder at the dead man; jabs on "lying" and "illegally"; the head lolls
      candleOn = mood('interior', 'interior', 0, v(-1, 0, -12)); shafts.forEach(s => s.visible = true);
      const u = ss(T.s6, T.s7, t);
      if (t < T.lying - .05) { cam(v(lerp(-3.7, -3.4, u), 1.8, lerp(-8.9, -9.2, u)), v(-.5, 1.5, -12.5), 36, 22, v(-1.3, 1.7, -12), 8); breath(t); }
      else cam(v(-1.15, 1.95, lerp(-9.3, -9.6, u)), v(-1.4, 1.68, -11.75), 32, 18, v(-1.45, 1.8, -11.75), 8);
      throneSit(fo, .06, t > T.corpse6 + .1 ? .42 : .2);
      stephenAt(st, -1.45, .25, -11.75); st.root.rotation.y = -.25;
      const jab = Math.max(ss(T.lying - .1, T.lying + .05, t) * (1 - ss(T.lying + .3, T.lying + .6, t)), ss(T.illegal - .1, T.illegal + .05, t) * (1 - ss(T.illegal + .4, T.illegal + .8, t)));
      st.shR.rotation.z = 1.5 + jab * .5 + Math.sin(tc * 9) * .04; st.shL.rotation.z = -.4 - jab * .3; st.bodyG.rotation.z = -jab * .08;
      st.face({ emo: speaking('l6', t) && flap(t) ? 'angry' : 'fume', look: [.9, 0], k: tc });
      shake(t, T.lying, .015); shake(t, T.illegal, .015);
      crowdShow(t, 'shock');
    } else if (t < T.s8) {
      // 7. A dead man can't talk: his face, silence, a fly
      candleOn = mood('interior', 'interior', 0, v(0, 0, -12));
      const u = ss(T.s7, T.s8, t);
      cam(v(.12, 2.0, lerp(-10.6, -10.85, u)), v(0, 1.78, -12.85), 28, 16, v(0, 1.93, -12.75), 8);
      throneSit(fo, .06, .42);
      fly.visible = true; const a = t * 5.2; fly.position.set(Math.cos(a) * .32 + .05, 2.1 + Math.sin(a * 1.7) * .1, -12.6 + Math.sin(a) * .12); fly.lookAt(camera.position);
    } else if (t < T.s9) {
      // 8. The deacon is pushed up beside the body and has to answer for him
      candleOn = mood('interior', 'interior', 0, v(.5, 0, -12)); shafts.forEach(s => s.visible = true);
      const u = ss(T.s8, T.s9, t);
      if (t < T.answer - .1) { cam(v(lerp(1.5, 1.2, u), 1.8, lerp(-8.8, -9.3, u)), v(.5, 1.45, -12.6), 36, 22, v(.7, 1.7, -12.5), 8); breath(t); }
      else cam(v(.75, 1.95, -10.1), v(.6, 1.72, -12.5), 32, 18, v(.8, 1.8, -12.4), 8);
      throneSit(fo, .06, .42);
      const k = ss(T.s8, T.s8 + 1.4, t);
      deaconStand(de, lerp(2.4, 1.0, k), -12.3, t, k); if (k < 1) walk(de, k * 7); de.root.rotation.y = -.15;
      const talk = t > T.answer - .1 && t < end('l8') + .2;
      de.face({ emo: talk ? (flap(t) ? 'scared' : 'worried') : (k < 1 ? 'shock' : 'scared'), look: t < T.answer ? [-.8, 0] : [0, .1], k: tc, drip: (t - T.s8) * 2 });
      if (k < 1) { mo.root.visible = true; mo.rest(); mo.root.position.set(lerp(3.2, 1.9, k), .5, -12.1); walk(mo, k * 7); mo.shL.rotation.z = -1.3; mo.face({ emo: 'deadpan', look: [-.6, 0] }); }
      crowdShow(t, 'worried');
    } else if (t < T.s10) {
      // 9. The verdict: Stephen from below, fist up, slammed down on "guilty"; a red stamp hits the frame
      candleOn = mood('interior', 'interior', 0, v(-1.6, 0, -11)); shafts.forEach(s => s.visible = true);
      cam(v(-1.15, 1.3, -8.6), v(-1.6, 1.8, -11.6), 38, 20, v(-1.7, 1.8, -11.6), 8);
      shake(t, T.guilty, .05);
      stephenAt(st, -1.7, .25, -11.6); st.root.rotation.y = .12;
      const up = ss(T.s9, T.guilty - .25, t) * (1 - ss(T.guilty - .05, T.guilty + .08, t));
      st.shR.rotation.z = .3 + up * 2.6; st.shL.rotation.z = -.2;
      st.face({ emo: t < T.guilty - .05 ? 'smug' : 'angry', look: [0, 0], k: tc });
      if (t > T.guilty) over = () => stamp(t - T.guilty);
    } else if (t < T.s10b) {
      // 10a. The three fingers: a paper insert, the blessing hand and the scissors, the fingers fall away
      candleOn = mood('interior', 'interior', 0, v(0, 0, -12));
      cam(v(0, 1.8, -9.5), v(0, 1.6, -12.9), 34);
      throneSit(fo, .06, .42);
      over = () => snip(t - T.s10, t);
    } else if (t < T.s11) {
      // 10b. Thrown into the Tiber at night: the guards on the bridge, the body arcs down into the river, a splash
      torchOn = mood('night', 'night', 0, RIVER.clone().add(v(4, 0, -5)));
      waterU.deep.value.set('#0b1626'); waterU.light.value.set('#2c4866'); waterU.moon.value.set('#cfe0ff'); waterU.moonX.value = 0;
      const u = ss(T.s10b, T.s11, t);
      cam(RIVER.clone().add(v(lerp(-8.4, -7.8, u), 2.4, 7.0)), RIVER.clone().add(v(4.8, lerp(4.6, 1.4, ss(T.threw + .2, T.threw + 1.2, t)), -5)), 40, 30, RIVER.clone().add(v(5, 2, -5)), 6);
      [[R.g1, -6.2, .3], [R.g2, -3.6, -.3]].forEach(([r, z, ry]) => { r.root.visible = true; r.rest(); r.root.position.copy(RIVER).add(v(5.6, 4.4, z)); r.root.rotation.y = -.7 + ry; r.shR.rotation.z = 2.2; r.face({ emo: 'deadpan', look: [-.4, .6] }); });
      const tf = T.threw + .15, fu = clamp((t - tf) / .95);
      fo.root.visible = true; fo.rest(); fo.face({ emo: 'dead' });
      if (t < tf) { fo.root.position.copy(RIVER).add(v(5.0, 4.9, -5)); fo.root.rotation.set(0, -.7, Math.PI / 2); }
      else { fo.root.position.copy(RIVER).add(v(5.0 - fu * 2.0, 4.9 + fu * 1.2 - fu * fu * 6.5, -5 + fu * .6)); fo.root.rotation.set(0, -.7, Math.PI / 2 + fu * 3.2); fo.root.visible = fu < .98; }
      splash(clamp((t - tf - .95) / 1.1), RIVER.clone().add(v(2.6, -.33, -4.4)));
    } else if (t < T.s12) {
      // 11. "But it didn't stay there": the water settles; bubbles; the body bobs up to the surface
      torchOn = mood('night', 'night', 0, RIVER.clone().add(v(2.8, 0, -4)));
      waterU.deep.value.set('#0b1626'); waterU.light.value.set('#2c4866'); waterU.moonX.value = 2.5;
      cam(RIVER.clone().add(v(.6, .9, 2.2)), RIVER.clone().add(v(2.6, -.1, -4.2)), 34, 24, RIVER.clone().add(v(2.8, -.2, -4.4)), 8);
      bubbles.forEach((b, i) => { const k = ((t - T.s11) * .9 + i / bubbles.length) % 1; b.visible = true; b.position.copy(RIVER).add(v(2.6 + Math.sin(i * 2.1) * .3, -.36 + k * .06, -4.4 + Math.cos(i * 1.7) * .2)); b.scale.setScalar(1 - k * .6); });
      const up = ss(T.surf - .3, T.s12, t);
      fo.root.visible = up > 0; fo.rest(); fo.root.position.copy(RIVER).add(v(3.4, lerp(-.95, -.42, up) + Math.sin(t * 3) * .02, -4.4)); fo.root.rotation.set(0, 0, Math.PI / 2); fo.face({ emo: 'dead' });
    } else if (t < T.rome) {
      // 12. Dawn: the monk wades in and drags the body to the bank; Romans gather and whisper about miracles; golden rays
      torchOn = mood('dawn', 'dawn', 0, RIVER.clone().add(v(0, 0, 1)));
      waterU.deep.value.set('#2a4258'); waterU.light.value.set('#8aa4b4'); waterU.moon.value.set('#ffd8a8'); waterU.moonX.value = 1.5;
      const wh = t > T.whisper;
      const u = ss(T.s12, T.rome, t);
      cam(RIVER.clone().add(v(lerp(2.2, 1.6, u), wh ? 1.6 : 1.45, wh ? 7.6 : 6.4)), RIVER.clone().add(v(0, wh ? .55 : .3, .8)), wh ? 44 : 38, 26, RIVER.clone().add(v(0, .6, 1)), 8);
      const pull = ss(T.pulled, T.pulled + 1.6, t);
      fo.root.visible = true; fo.rest(); fo.root.position.copy(RIVER).add(v(.9, lerp(-.42, .12, pull), lerp(-.3, 1.7, pull))); fo.root.rotation.set(0, 0, Math.PI / 2); fo.face({ emo: 'dead' });
      mo.root.visible = true; mo.rest(); mo.root.position.copy(RIVER).add(v(1.45, lerp(-.75, .1, pull), lerp(-.4, 2.0, pull))); mo.bodyG.rotation.z = .35 - pull * .2; mo.shL.rotation.z = -.9; mo.shR.rotation.z = -.6; mo.root.rotation.y = -.3;
      mo.face({ emo: wh ? 'curious' : 'worried', look: [-.6, .5], k: tc });
      if (wh) {
        const k = ss(T.whisper, T.whisper + .8, t);
        rays.visible = true; rays.position.copy(RIVER).add(v(.1, .45, 1.4)); rays.rotation.z = t * .2; rays.scale.setScalar(.4 + k * .9); rays.material.opacity = k * .85;
        sparks.forEach((s, i) => { s.visible = true; const a = t * .8 + i * .52; s.position.copy(RIVER).add(v(.2 + Math.cos(a) * (.6 + i % 3 * .3), .5 + ((t * .4 + i * .13) % 1) * 1.2, 1.5 + Math.sin(a) * .3)); s.material.opacity = k * (.5 + .5 * Math.sin(t * 9 + i)); });
        bank.forEach((r, i) => { r.root.visible = true; r.rest(); const x = [-1.9, -1.1, 1.3, 2.1][i]; r.root.position.copy(RIVER).add(v(x, .25, [2.6, 3.4, 3.3, 2.5][i])); r.root.rotation.y = -Math.sign(x) * .4; r.headG.rotation.z = Math.sign(x) * .12; r.shL.rotation.z = i % 2 ? -1.9 : -.2; r.face({ emo: ['shock', 'curious', 'shock', 'puzzled'][i], look: [-Math.sign(x) * .6, .4], k: tc }); });
      }
    } else if (t < T.s13) {
      // 12b. Rome turns on Stephen: first the mob from the dais, surging up the nave, fists up; then Stephen shrinking back
      candleOn = mood('interior', 'interior', 0, v(0, 0, -9)); shafts.forEach(s => s.visible = true);
      const mid = T.rome + 1.0;
      if (t < mid) {
        const u = ss(T.rome, mid, t);
        cam(v(0, 2.1, -11.4), v(0, 1.45, -6.5), 44, 24, v(0, 1.5, -8), 8); shake(t, T.rome, .015);
        mob.forEach((m, i) => { const r = m.r; r.root.visible = true; r.rest(); r.root.position.set(m.x, 0, m.z - u * 1.4); r.root.rotation.y = Math.PI + m.x * -.06; const pump = Math.abs(Math.sin(tc * 6 + i)); r.shR.rotation.z = (2.5 + pump * .3); r.shL.rotation.z = i % 2 ? -(2.5 + pump * .3) : -.3; r.bodyG.position.y = pump * .03; r.face({ emo: Math.floor(tc * 6 + i) % 2 ? 'angry' : 'fume', look: [0, 0], k: tc }); });
      } else {
        const u = ss(mid, T.s13, t);
        cam(v(-.1, 1.95, lerp(-9.4, -9.8, u)), v(-.2, 1.7, -12.0), 34, 22, v(-.2, 1.8, -12.0), 8);
        stephenAt(st, -.2, .5, -12.0); st.root.rotation.y = 0; st.bodyG.position.x = Math.sin(tc * 40) * .006; st.shL.rotation.z = -1.0; st.shR.rotation.z = 1.0; st.bodyG.position.z = -u * .2;
        st.face({ emo: 'scared', look: [Math.sin(tc * 3) * .7, 0], k: tc, drip: u * 3 });
      }
    } else {
      // 13. Prison: Stephen behind bars in moonlight; a guard's shadow grows on the wall; on "strangled" the candle dies; black
      candleOn = mood('cell', 'cell', 0, CELL.clone());
      const u = ss(T.s13, T.strangled, t);
      cam(CELL.clone().add(v(.15, lerp(1.7, 1.75, u), lerp(5.2, 3.4, u))), CELL.clone().add(v(0, 1.45, -.6)), 38, 26, CELL.clone().add(v(0, 1.6, -.6)), 8);
      stephenAt(st, CELL.x, 0, CELL.z - .6); st.bodyG.position.x = Math.sin(tc * 40) * .006; st.shL.rotation.z = -.35; st.shR.rotation.z = .35;
      st.face({ emo: t < T.prison ? 'worried' : 'scared', look: t > T.prison + .4 ? [-.8, 0] : [0, 0], k: tc, drip: (t - T.s13) * 2 });
      if (st.hat) st.hat.visible = false;
      const gs = E.guardShadow(), gk = ss(T.prison, T.strangled, t);
      gs.visible = gk > 0; gs.material.opacity = gk; gs.scale.setScalar(.8 + gk * .9); gs.position.set(-2.1 + gk * .8, 1.5 + gk * .6, -2.47);
      const cc = E.cellCandle(); cc.on = t < T.strangled + .1 ? 1 : 0;
      E.cellBeam().material.opacity = .35 * (1 - ss(T.strangled + .05, T.strangled + .3, t));
      candleOn *= 1;
      fade = 1 - ss(T.strangled + .1, T.strangled + .35, t) * .85;
      if (t > T.out) fade = 0;
    }
    if (st.hat && t < T.s13) st.hat.visible = true;
    if (fo.hat && !(t >= T.s4b && t < T.s5)) fo.hat.visible = true;
    candlesSet(t, candleOn, candles);
    candlesSet(t, torchOn, torches);
    post.vig.uniforms.fade.value = fade;
    // a light-shaft plane right in front of (or at) the camera reads as a flickering striped box: drop it for that frame
    shafts.forEach(s => { const d = camera.position.z - s.position.z; if (d > -.6 && d < 3) s.visible = false; });
    scene.updateMatrixWorld(true); post.composer.render();
    // overlays: inserts and stamps, then the caption at its fixed height
    ox.clearRect(0, 0, SW, SH);
    if (over) over();
    if (t < T.out) cap(t);
  }
  function cap(t) {
    const c = CH.find(c => t >= c.t0 && t < c.end);
    if (!c) return;
    caption(c.words, c.key, SH * .74, c.times, t, SW / 2, .86, false);
  }
  function header(t) {
    const big = 1 - ss(T.s2 - .35, T.s2, t);
    const line = (txt, y, fs, col) => { ox.font = `${fs}px "Lilita One"`; ox.textAlign = 'center'; ox.textBaseline = 'middle'; ox.lineJoin = 'round'; ox.lineWidth = fs * .24; ox.strokeStyle = '#120d0a'; ox.strokeText(txt, SW / 2, y + fs * .05); ox.lineWidth = fs * .17; ox.strokeText(txt, SW / 2, y); ox.fillStyle = col; ox.fillText(txt, SW / 2, y); };
    if (big > 0) { ox.save(); ox.globalAlpha = big; const k = 1 + .02 * Math.sin(t * 6); ox.translate(SW / 2, SH * .12); ox.scale(k, k); ox.translate(-SW / 2, -SH * .12); line('HE PUT A', SH * .085, Math.round(SW * .085), '#fffaf0'); line('CORPSE ON TRIAL', SH * .145, Math.round(SW * .11), '#ffcf3a'); ox.restore(); }
    if (big < 1) { ox.save(); ox.globalAlpha = 1 - big; line('ROME 897 · THE CORPSE ON TRIAL', SH * .07, Math.round(SW * .048), '#fffaf0'); ox.restore(); }
  }
  // GUILTY: a red rubber stamp slammed onto the frame
  function stamp(a) {
    const k = a < .1 ? 2.4 - a / .1 * 1.4 : 1 + .06 * Math.exp(-(a - .1) * 14) * Math.cos((a - .1) * 40);
    ox.save(); ox.translate(SW / 2, SH * .5); ox.rotate(-.18); ox.scale(k, k); ox.globalAlpha = Math.min(1, a / .06);
    const w = SW * .78, h = SW * .26;
    ox.lineWidth = SW * .022; ox.strokeStyle = '#c4231a'; ox.strokeRect(-w / 2, -h / 2, w, h); ox.lineWidth = SW * .008; ox.strokeRect(-w / 2 + SW * .025, -h / 2 + SW * .025, w - SW * .05, h - SW * .05);
    ox.font = `${Math.round(SW * .17)}px "Lilita One"`; ox.textAlign = 'center'; ox.textBaseline = 'middle'; ox.fillStyle = '#c4231a'; ox.fillText('GUILTY', 0, SW * .01);
    ox.globalCompositeOperation = 'destination-out'; const RR = mulberry(7); for (let i = 0; i < 260; i++) { ox.globalAlpha = .5 * RR(); ox.beginPath(); ox.arc((RR() - .5) * w, (RR() - .5) * h, 1 + RR() * 5, 0, 6.283); ox.fill(); }
    ox.restore();
  }
  // the blessing hand: three raised fingers, the scissors close, the fingers drop away as paper scraps
  const handC = PP.cv(600, 800);
  {
    const x = handC.getContext('2d'), sk = CAST.formosus.skin;
    PP.card(x, PP.cutPoly([[200, 780], [400, 780], [410, 560], [190, 560]], 3, 4, 2), '#7a4a5a', { lw: 8 });
    PP.card(x, PP.cutPoly([[180, 560], [420, 560], [430, 470], [170, 470]], 4, 4, 2), '#d8d0b8', { lw: 8 });
    PP.card(x, PP.cutPoly([[160, 480], [440, 480], [450, 330], [150, 340]], 5, 4, 2), sk, { lw: 8 });
    PP.card(x, PP.cutPoly([[150, 420], [110, 360], [150, 320], [200, 380]], 6, 2, 2), sk, { lw: 7 });
    PP.card(x, PP.cutPoly([[340, 340], [430, 330], [420, 400], [350, 410]], 7, 2, 2), sk, { lw: 7 });
  }
  const fingerC = PP.cv(100, 300); { const x = fingerC.getContext('2d'); PP.card(x, PP.cutPoly([[20, 290], [80, 290], [82, 40], [50, 10], [18, 40]], 8, 3, 2), CAST.formosus.skin, { lw: 7 }); x.strokeStyle = 'rgba(80,90,60,.5)'; x.lineWidth = 3; for (const y of [120, 200]) { x.beginPath(); x.moveTo(30, y); x.lineTo(70, y); x.stroke(); } }
  function snip(a, t) {
    ox.fillStyle = '#2a1820'; ox.fillRect(0, 0, SW, SH); PP.grain(ox, SW, SH, .7);
    const s = SW / 640, cx = SW * .44, cy = SH * .36, cutT = T.cut - T.s10 + .25;
    ox.save(); ox.translate(cx, cy); ox.scale(s, s);
    ox.drawImage(handC, -300, -200);
    for (let i = 0; i < 3; i++) {
      const fx = -100 + i * 70, f = Math.max(0, a - cutT - i * .08), fall = f > 0 ? f * f * 2600 : 0;
      ox.save(); ox.translate(fx, 140 + fall); ox.rotate(f * (i - 1) * 3); ox.drawImage(fingerC, -50, -300); ox.restore();
    }
    // scissors closing across the fingers
    const close = clamp((a - cutT + .25) / .25), open = .5 * (1 - close);
    for (const sgn of [-1, 1]) { ox.save(); ox.translate(200, 110); ox.rotate(sgn * open); ox.fillStyle = '#b8bcc4'; ox.strokeStyle = PP.INK; ox.lineWidth = 8; ox.beginPath(); ox.moveTo(0, 0); ox.lineTo(-460, sgn * 14); ox.lineTo(-460, sgn * 4); ox.lineTo(0, -sgn * 22); ox.closePath(); ox.fill(); ox.stroke(); ox.beginPath(); ox.ellipse(70, sgn * 40, 52, 34, 0, 0, 6.283); ox.lineWidth = 22; ox.strokeStyle = '#b3261e'; ox.stroke(); ox.restore(); }
    ox.restore();
  }
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; }

  // ---------- events for the sound mix ----------
  const EV = [];
  for (const id of Object.keys(P)) EV.push({ t: P[id], type: 'voice', id });
  EV.push({ t: 0, type: 'amb_church', dur: T.s2 }, { t: 0, type: 'boom' });
  EV.push({ t: T.s2, type: 'amb_night', dur: T.s3 - T.s2 }, { t: T.s2 + .6, type: 'owl' });
  EV.push({ t: T.s3, type: 'amb_church', dur: T.s4 - T.s3 }, { t: at('l3', 'hated'), type: 'sting' });
  EV.push({ t: T.s4, type: 'amb_night', dur: T.s4b - T.s4 });
  for (let k = 0; k < 6; k++) EV.push({ t: T.s4 + .15 + k * .43, type: 'dig' });
  EV.push({ t: T.dug + .3, type: 'creak' }, { t: T.s4b - .45, type: 'lid' });
  EV.push({ t: T.s4b, type: 'amb_church', dur: T.s5 - T.s4b }, { t: T.s4b + .35, type: 'thud' }, { t: T.robes + .2, type: 'pop' }, { t: T.propped, type: 'creak' });
  EV.push({ t: T.s5, type: 'amb_church', dur: T.s10b - T.s5 }, { t: T.s5 + .1, type: 'boom' }, { t: T.s5, type: 'crowd', dur: T.s7 - T.s5 });
  EV.push({ t: T.lying, type: 'hit' }, { t: T.illegal, type: 'hit' }, { t: T.corpse6 + .1, type: 'creak' });
  EV.push({ t: T.s7, type: 'fly', dur: T.s8 - T.s7 });
  EV.push({ t: T.s8, type: 'steps', dur: 1.4 }, { t: T.s8 + .2, type: 'gulp' }, { t: T.s8, type: 'crowd', dur: T.s9 - T.s8, vol: .5 });
  EV.push({ t: T.guilty, type: 'slam' }, { t: T.guilty, type: 'stamp' });
  EV.push({ t: T.cut + .25, type: 'snip' }, { t: T.cut + .35, type: 'scraps' });
  EV.push({ t: T.s10b, type: 'amb_river', dur: T.s12 - T.s10b }, { t: T.threw + .15, type: 'whoosh' }, { t: T.threw + 1.1, type: 'splash' });
  EV.push({ t: T.s11, type: 'bubbles', dur: T.s12 - T.s11 }, { t: T.surf, type: 'bloop' });
  EV.push({ t: T.s12, type: 'amb_dawn', dur: T.rome - T.s12 }, { t: T.pulled, type: 'wade' }, { t: T.whisper, type: 'whisper', dur: T.rome - T.whisper }, { t: T.whisper + .1, type: 'shimmer' });
  EV.push({ t: T.rome, type: 'amb_church', dur: T.s13 - T.rome }, { t: T.rome, type: 'angry', dur: T.s13 - T.rome + .3 });
  EV.push({ t: T.s13, type: 'amb_cell', dur: T.strangled - T.s13 + .4 }, { t: T.s13 + .1, type: 'door' }, { t: T.prison, type: 'heart', dur: T.strangled - T.prison }, { t: T.strangled + .1, type: 'snuff' }, { t: T.out, type: 'final' });
  EV.sort((a, b) => a.t - b.t);
  return { render, DUR, EV };
}
