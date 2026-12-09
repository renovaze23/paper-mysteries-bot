// The Dead Jockey (Belmont Park, 4 June 1923): the shots. Narration offsets P[line] (s) place each voice line; each beat is timed
// to its words. Characters pose on twos, horses gallop and the camera moves on ones. Captions sit at one fixed height (74%).
export function setup(E, WORDS) {
  const { THREE, scene, camera, post, makeChar, makeHorse, mount, dismount, walk, run, mood, caption, CAST, HORSES, crowdSpec, crowdCheer, flagsSet, lampsSet, shafts,
    FINISH_X, FENCES, TRACK, RAIL_IN, STABLE, stableG, scaleNeedle, chalkboard, PADDOCK, nameplate, FUNERAL, funeralG, rainSet, v, card2, C, P: PP, ox, W: SW, H: SH } = E;
  // ---------- timing: lines packed tight, a breath only before the big beats ----------
  const L = Object.fromEntries(WORDS.map(l => [l.id, l]));
  const GAP = { l2: .26, l6: .3, l8: .55, l9: .25, l10: .3, l12: .3, l13: .45 };
  const P = {}; { let t0 = 0; for (const l of WORDS) { t0 += P.prev === undefined ? 0 : 0; P[l.id] = t0; t0 += L[l.id].speech1 + (GAP['l' + (+l.id.slice(1) + 1)] ?? .2); } }
  const at = (id, w, n = 0) => { const ws = L[id].words.filter(x => x.w.toLowerCase().replace(/[^a-z0-9-]/g, '').startsWith(w.toLowerCase())); return P[id] + ws[n].t0; };
  const end = id => P[id] + L[id].speech1;
  const DUR = Math.ceil((end('l13') + .55) * 24) / 24;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ss = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
  const lerp = (a, b, u) => a + (b - a) * u;
  const twos = t => Math.floor(t * 12) / 12;
  const flap = t => Math.floor(t * 8) % 2 === 0;

  // ---------- captions: chunks of up to 3 words, broken at pauses; key words in gold ----------
  const KEY = new Set(['horse', 'race', 'won', 'dead', 'man', 'new', 'york', '1923', 'frank', 'hayes', 'real', 'jockey', 'stables', 'never', 'single', 'chance', 'sweet', 'kiss', '20-to-1', 'starved', 'days', 'weight', 'began', 'fence', 'lead', 'crowd', 'wild', 'first', 'head', "didn't", 'wave', 'move', 'congratulate', 'slid', 'saddle', 'heart', 'stopped', 'middle', 'body', 'stayed', 'skipped', 'weigh-in', 'official', 'three', 'buried', 'silks', 'again', 'death']);
  const CH = [];
  for (const l of WORDS) {
    let cur = null;
    l.words.forEach((w, i) => {
      const gap = i ? w.t0 - l.words[i - 1].t1 : 99;
      if (!cur || cur.words.length >= 3 || gap > .2 || (w.w === '20-TO-1' && cur.words.length >= 1)) { cur = { words: [], times: [], key: [] }; CH.push(cur); cur.line = l.id; }
      const bare = w.w.toLowerCase().replace(/[^a-z0-9'-]/g, '');
      cur.key.push(KEY.has(bare) ? cur.words.length : -1);
      cur.words.push(w.w.toUpperCase().replace(/[.,!?]/g, '')); cur.times.push(P[l.id] + w.t0); cur.t1 = P[l.id] + w.t1;
    });
  }
  CH.forEach((c, i) => { c.t0 = c.times[0]; const nx = CH[i + 1]; c.end = nx && nx.line === c.line ? nx.times[0] : c.t1 + .35; c.key = c.key.filter(k => k >= 0); });

  // ---------- the cast ----------
  const frank = makeChar(CAST.frank), work = makeChar(CAST.frankWork), fray = makeChar(CAST.frayling), stew = makeChar(CAST.steward);
  const riv1 = makeChar(CAST.rival1), riv2 = makeChar(CAST.rival2);
  for (const r of [frank, work, fray, stew, riv1, riv2]) scene.add(r.root);
  const sk = makeHorse(HORSES.sweetkiss), hd = makeHorse(HORSES.dark), hg = makeHorse(HORSES.grey);
  for (const h of [sk, hd, hg]) scene.add(h.root);
  work.hold('pitchfork', 1); stew.hold('flag', 1);
  // Frank's cap as a card for Miss Frayling to hold out
  const capCard = card2(600, 300, x => C.drawHat(x, CAST.frank), 2).mesh; capCard.scale.setScalar(.55); fray.handL.add(capCard); capCard.position.set(0, .02, .03);
  // the rail crowd near the finish (full rigs), and mourners
  const rail = [];
  [-5.4, -4.2, -3.0, -1.6, -.4, 2.8, 4.0, 5.2, 6.4].forEach((x, i) => { const r = makeChar(crowdSpec(i, i % 3 === 2 ? 'lady' : 'man'), 1); scene.add(r.root); rail.push({ r, x, ph: i * 1.9 }); });
  const mourners = [0, 1, 2, 3].map(i => { const r = makeChar(crowdSpec(30 + i, i % 2 ? 'mourner' : 'mourner-lady'), 1); r.hold('umbrella', 1); scene.add(r.root); return r; });
  // flying boater hats when the crowd goes wild
  const hats = [0, 1, 2, 3, 4, 5].map(i => { const m = card2(300, 150, x => C.drawProp(x, 'hatoff'), 1).mesh; m.scale.setScalar(.8); scene.add(m); return m; });
  // straw flying off the pitchfork
  const straws = [...Array(16)].map((_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.12, .015), new THREE.MeshStandardMaterial({ color: i % 2 ? '#e8c878' : '#c8a050', side: THREE.DoubleSide })); scene.add(m); return m; });
  // turf clods kicked up by the hooves
  const clods = [...Array(18)].map((_, i) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(.035 + (i % 3) * .015), new THREE.MeshStandardMaterial({ color: i % 3 ? '#4a3a24' : '#4e6a2e', roughness: 1 })); m.castShadow = true; scene.add(m); return m; });
  const capLid = card2(600, 300, x => C.drawHat(x, CAST.frank), 2).mesh; capLid.scale.setScalar(.5); capLid.rotation.set(-1.1, 0, .25); capLid.position.set(.05, .42, -.35); funeralG.userData.coffinG.add(capLid);
  const people = [frank, work, fray, stew, riv1, riv2, ...rail.map(c => c.r), ...mourners];
  function hideAll() {
    for (const r of [frank, riv1, riv2]) dismount(r);
    for (const r of people) { r.root.visible = false; }
    for (const h of [sk, hd, hg]) h.root.visible = false;
    for (const m of [...hats, ...straws, ...clods, capLid]) m.visible = false;
    shafts.forEach(s => s.visible = false);
    fray.handL.children.forEach(c => c.visible = false);
  }
  const placeH = (h, x, z, y = 0) => { h.root.visible = true; h.root.position.set(x, y, z); h.root.rotation.set(0, 0, 0); };
  const tmp = new THREE.Vector3();
  const wpos = o => { o.updateWorldMatrix(true, false); return o.getWorldPosition(new THREE.Vector3()); };
  let SUBJ = null;
  function cam(pos, tgt, fov, aper = 18, focusP = tgt, maxCoc = 6) {
    SUBJ = focusP.clone();
    camera.fov = fov; camera.position.copy(pos); camera.lookAt(tgt); camera.updateProjectionMatrix();
    post.dof.focus = camera.position.distanceTo(focusP); post.dof.aper = aper; post.dof.maxCoc = maxCoc;
  }
  const shake = (t, t0, a = .04, d = 9) => { const k = Math.exp(-Math.max(0, t - t0) * d) * (t >= t0 ? 1 : 0); camera.position.x += Math.sin(t * 90) * a * k; camera.position.y += Math.cos(t * 77) * a * k; };
  const handheld = (t, a = 1) => { camera.position.x += Math.sin(t * 1.9) * .01 * a; camera.position.y += Math.sin(t * 1.4 + 1) * .008 * a; };
  // a horse at racing speed: position x(t), stride phase and clods thrown behind
  const SPEED = 13.5, STRIDE = 2.3;
  function race(h, x0, t0, t, z, ph0 = 0, speed = SPEED) { const x = x0 + (t - t0) * speed; placeH(h, x, z); const p = ph0 + (t - t0) * STRIDE; h.gallop(p, 1); return { x, p }; }
  function kick(h, t, seed = 0) { // clods from the hind hooves, arcs over half a second
    clods.forEach((c, i) => { if (i % 3 !== seed) return; const k = ((t * 2.2 + i * .37) % 1), hx = h.root.position.x - .9 - k * 2.4; c.visible = true; c.position.set(hx, .05 + Math.sin(k * Math.PI) * .6, h.root.position.z + ((i * 7) % 5 - 2) * .1); c.rotation.set(k * 9, k * 7, 0); });
  }
  function rider(r, h, t, o = {}) {
    const p = o.p ?? 0, pump = Math.sin(p * Math.PI * 2);
    mount(r, h, { lean: o.lean ?? .62, pump: o.dead ? 0 : pump * (o.pumpAmt ?? 1), counter: -h.bodyG.rotation.z * .7, bob: -Math.abs(Math.sin(p * Math.PI * 2)) * .02, dead: o.dead || 0, loll: o.dead ? Math.sin(p * Math.PI * 2 + 1) * .16 : 0 });
    r.face({ emo: o.emo || 'proud', look: o.look || [.6, 0], k: twos(t) });
  }
  function railCrowd(t, cheer, emo) {
    rail.forEach((c, i) => { const r = c.r; r.rest(); r.root.visible = true; r.root.position.set(c.x, 0, -7.25 - (i % 2) * .5);
      if (cheer) { const j = Math.max(0, Math.sin(twos(t) * 10 + c.ph)); r.bodyG.position.y = j * .08; r.shL.rotation.z = -(2.5 + j * .3); r.shR.rotation.z = 2.5 + j * .3; }
      r.face({ emo: typeof emo === 'function' ? emo(i) : emo, look: [.5, 0], k: twos(t) }); });
  }

  // ---------- shot times ----------
  const T = {
    hook: 0, cDead: at('l1', 'dead') - .06, s2: P.l2 - .05, frank2: at('l2', 'frank') - .08, s3: P.l3 - .05, never: at('l3', 'never') - .1,
    s4: P.l4 - .05, sweet4: at('l4', 'sweet') - .1, odds: at('l4', '20-to-1') - .25, s5: P.l5 - .05, weight: at('l5', 'just') - .1,
    s6: P.l6 - .1, fence: at('l6', 'fence') - .1, lead: at('l6', 'sweet') - .12, s7: P.l7 - .1, crossed: at('l7', 'she') - .1, head: at('l7', 'head'),
    s8: P.l8 - .25, move: at('l8', 'he') - .1, s9: P.l9 - .1, slid: at('l9', 'he') - .1, s10: P.l10 - .1, heart: at('l10', 'his') - .1, stayed: at('l10', 'and') - .1,
    s11: P.l11 - .1, win: at('l11', 'the', 1) - .12, official: at('l11', 'official', 1), s12: P.l12 - .1, buried: at('l12', 'he') - .12, s13: P.l13 - .1, called: at('l13', 'people') - .1, death: at('l13', 'sweet', 1) - .1, out: end('l13') + .3,
  };

  // ---------- 2D inserts drawn on the overlay (paper style) ----------
  const paperBg = (x0, y0, w, h, col, rot = 0, seed = 1) => { ox.save(); ox.translate(x0 + w / 2, y0 + h / 2); ox.rotate(rot); ox.shadowColor = 'rgba(0,0,0,.45)'; ox.shadowBlur = 30; ox.shadowOffsetY = 14; ox.fillStyle = col; ox.fillRect(-w / 2, -h / 2, w, h); ox.shadowColor = 'transparent'; ox.lineWidth = 6; ox.strokeStyle = PP.INK; ox.strokeRect(-w / 2, -h / 2, w, h); };
  const txt = (s, x, y, fs, col = PP.INK, al = 'center', font = 'Lilita One') => { ox.font = `${fs}px "${font}"`; ox.textAlign = al; ox.textBaseline = 'middle'; ox.fillStyle = col; ox.fillText(s, x, y); };
  function oddsBoard(t) {   // the bookmakers' chalkboard: the field and their odds, a chalk ring around Sweet Kiss
    const u = ss(T.odds, T.odds + .2, t), k = 1 + .06 * Math.exp(-(t - T.odds) * 8);
    ox.fillStyle = `rgba(10,8,6,${.55 * u})`; ox.fillRect(0, 0, SW, SH);
    ox.save(); ox.translate(SW / 2, SH * .36); ox.scale(k * u, k * u); ox.rotate(-.03);
    paperBg(-SW * .42, -SH * .2, SW * .84, SH * .4, '#24302c', 0); ox.restore();
    ox.lineWidth = 14; ox.strokeStyle = '#6a4a2a'; ox.strokeRect(-SW * .42 - 8, -SH * .2 - 8, SW * .84 + 16, SH * .4 + 16);
    txt('4TH RACE · STEEPLECHASE', 0, -SH * .155, SW * .055, 'rgba(244,240,228,.9)');
    ox.strokeStyle = 'rgba(244,240,228,.7)'; ox.lineWidth = 4; ox.beginPath(); ox.moveTo(-SW * .36, -SH * .125); ox.lineTo(SW * .36, -SH * .125); ox.stroke();
    [['No. 3  GALLANT', '2-1'], ['No. 5  SILVER BELL', '3-1'], ['No. 7  SWEET KISS', '20-1']].forEach(([a, b], i) => { const y = -SH * .07 + i * SH * .085; txt(a, -SW * .36, y, SW * .06, 'rgba(244,240,228,.92)', 'left'); txt(b, SW * .36, y, SW * .075, i === 2 ? '#ffcf3a' : 'rgba(244,240,228,.92)', 'right'); });
    const ring = ss(T.odds + .35, T.odds + .9, t);
    if (ring > 0) { ox.strokeStyle = '#ffcf3a'; ox.lineWidth = 9; ox.lineCap = 'round'; ox.beginPath(); ox.ellipse(SW * .27, SH * .1, SW * .14, SH * .04, -.05, -.5, -.5 + ring * Math.PI * 2.15); ox.stroke(); }
    ox.restore();
  }
  function resultCard(t) {   // the official result slip, then the OFFICIAL stamp slams down on "official"
    const u = ss(T.win - .25, T.win + .05, t);
    ox.fillStyle = `rgba(10,8,6,${.6 * u})`; ox.fillRect(0, 0, SW, SH);
    ox.save(); ox.translate(SW / 2, SH * .34 + (1 - u) * SH * .5); ox.rotate(.04 - (1 - u) * .2);
    paperBg(-SW * .4, -SH * .21, SW * .8, SH * .42, '#f3ead2', 0); ox.restore();
    txt('BELMONT PARK', 0, -SH * .165, SW * .07); txt('JUNE 4, 1923 · 4TH RACE', 0, -SH * .12, SW * .042, '#6a5a48');
    ox.strokeStyle = PP.INK; ox.lineWidth = 4; ox.beginPath(); ox.moveTo(-SW * .32, -SH * .095); ox.lineTo(SW * .32, -SH * .095); ox.stroke();
    txt('WINNER', 0, -SH * .06, SW * .05, '#6a5a48'); txt('No. 7  SWEET KISS', 0, -SH * .015, SW * .075, '#1e4a2e'); txt('RIDER: F. HAYES', 0, SH * .035, SW * .055);
    txt('WEIGH-IN:', -SW * .08, SH * .09, SW * .045, '#6a5a48'); txt('WAIVED', SW * .16, SH * .09, SW * .05, '#b3261e');
    const st = t - T.official + .05;
    if (st > 0) { const k = st < .08 ? 2.2 - st / .08 * 1.2 : 1 + .05 * Math.exp(-(st - .08) * 14) * Math.cos((st - .08) * 40); ox.save(); ox.translate(SW * .02, SH * .155); ox.rotate(-.12); ox.scale(k, k); ox.globalAlpha = Math.min(1, st / .05) * .92; ox.strokeStyle = '#c8261e'; ox.lineWidth = 12; ox.strokeRect(-SW * .34, -SH * .045, SW * .68, SH * .09); ox.font = `${SW * .13}px "Lilita One"`; ox.textAlign = 'center'; ox.textBaseline = 'middle'; ox.fillStyle = '#c8261e'; ox.fillText('OFFICIAL', 0, SH * .004); ox.restore(); }
    ox.restore();
  }
  function newspaper(t) {    // the paper spins in: "JOCKEY DIES IN SADDLE"
    const u = ss(T.s12, T.s12 + .45, t), spin = (1 - u) * 7, sc = .2 + u * .8;
    ox.fillStyle = `rgba(8,8,10,${.6 * u})`; ox.fillRect(0, 0, SW, SH);
    ox.save(); ox.translate(SW / 2, SH * .35); ox.rotate(spin - .05); ox.scale(sc, sc);
    paperBg(-SW * .43, -SH * .24, SW * .86, SH * .48, '#ece6d6', 0); ox.restore();
    txt('THE EVENING NEWS', 0, -SH * .2, SW * .06, '#2a2622');
    ox.fillStyle = '#2a2622'; ox.fillRect(-SW * .38, -SH * .175, SW * .76, 5); ox.fillRect(-SW * .38, -SH * .168, SW * .76, 2);
    txt('JOCKEY DIES', 0, -SH * .125, SW * .12, '#16141a'); txt('IN SADDLE,', 0, -SH * .065, SW * .12, '#16141a'); txt('WINS RACE', 0, -SH * .005, SW * .12, '#b3261e');
    // a halftone "photo" of the horse and a few columns of text
    ox.fillStyle = '#9a948a'; ox.fillRect(-SW * .38, SH * .035, SW * .36, SH * .17); ox.fillStyle = '#4a4640'; for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) { ox.beginPath(); ox.arc(-SW * .36 + i * SW * .038, SH * .05 + k * SH * .028, 3 + ((i + k) % 3), 0, Math.PI * 2); ox.fill(); }
    ox.fillStyle = 'rgba(40,36,30,.55)'; for (let i = 0; i < 12; i++) ox.fillRect(SW * .02, SH * .04 + i * SH * .0135, SW * (.34 - (i % 4 === 3 ? .1 : 0)), 5);
    ox.restore();
  }
  function ecg(t, t0, flatAt) {   // the heart monitor trace over the replay: beats, then a flat line
    const x0 = SW * .06, x1 = SW * .94, y0 = SH * .2, run = clamp((t - t0) / 1.2), xs = x0 + (x1 - x0) * Math.min(1, (t - t0) / 2.6);
    ox.save(); ox.fillStyle = 'rgba(0,0,0,.35)'; ox.fillRect(0, y0 - SH * .06, SW, SH * .12);
    ox.lineWidth = 7; ox.lineJoin = 'round'; ox.strokeStyle = '#7dff9a'; ox.shadowColor = '#3aff6a'; ox.shadowBlur = 18; ox.beginPath();
    const flatX = x0 + (x1 - x0) * clamp((flatAt - t0) / 2.6);
    for (let px = x0; px <= xs; px += 3) { let y = y0; if (px < flatX) { const ph = ((px - x0) / (SW * .18)) % 1; y -= ph > .4 && ph < .44 ? (ph - .4) * 25 * SH * .05 : ph >= .44 && ph < .48 ? (.48 - ph) * 25 * SH * .05 - SH * .07 * (ph < .46 ? 0 : 0) : ph >= .48 && ph < .52 ? -(ph - .48) * 25 * SH * .025 : 0; } px === x0 ? ox.moveTo(px, y) : ox.lineTo(px, y); }
    ox.stroke(); if (run > 0) { ox.beginPath(); ox.arc(xs, y0, 9, 0, Math.PI * 2); ox.fillStyle = '#d8ffe0'; ox.fill(); }
    ox.restore();
  }

  // ---------- the shots ----------
  function render(t) {
    hideAll(); flagsSet(t); rainSet(t);
    const tc = twos(t);
    let fade = 1, over = null, cheer = 0, lampsOn = 0, flash = 0;
    if (t < T.s2) {
      // 1. The hook: frame 0 is the finish. Sweet Kiss thunders past the post, the stands on their feet, and the rider is slumped, not moving
      mood('day', 'day', 0, v(0, 0, 0)); cheer = 1;
      const s = race(sk, -10.5, 0, t, 1.5, .1), g1 = race(hg, -12.2, 0, t, -.6, .45), d1 = race(hd, -13.4, 0, t, -2.6, .8);
      rider(frank, sk, t, { p: s.p, dead: 1, lean: .95, emo: 'dead' }); rider(riv2, hg, t, { p: g1.p, emo: 'scared' }); rider(riv1, hd, t, { p: d1.p, emo: 'angry' });
      kick(sk, t, 0); kick(hg, t, 1);
      railCrowd(t, true, i => i % 2 ? 'happy' : 'giddy');
      if (t < T.cDead) { const u = t / T.cDead; cam(v(s.x + lerp(.9, .4, u), lerp(1.0, 1.25, u), lerp(9.6, 8.6, u)), v(s.x + .3, 1.45, 0), 42, 10, v(s.x + .4, 1.6, 1.5)); shake(t, 0, .05, 5); }
      else { const hp = wpos(frank.headG); cam(hp.clone().add(v(.5, .15, 2.7)), hp.clone().add(v(.1, -.15, 0)), 32, 22, hp); handheld(t, 2); }
    } else if (t < T.frank2) {
      // 2. New York, 1923: the grandstand from across the track, flags snapping, a slow crane down onto the finish
      mood('day', 'day', 0, v(0, 0, -10)); cheer = 0;
      const u = ss(T.s2, T.frank2, t);
      cam(v(lerp(9, 6, u), lerp(9, 4.5, u), lerp(26, 20, u)), v(-2, lerp(4.5, 4.2, u), -14), 44, 30, v(-2, 4, -14), 3);
      railCrowd(t, false, 'curious');
      const p0 = (t - T.s2) * 1.3; placeH(hg, -6 + (t - T.s2) * 2.2, 2.5); hg.gallop(p0, .35); placeH(hd, -10 + (t - T.s2) * 2.4, 0); hd.gallop(p0 + .4, .35);
    } else if (t < T.s3) {
      // 2b. Frank Hayes wasn't even a real jockey: a stable hand with a pitchfork, a shrug to camera
      mood('stable', 'stable', 0, STABLE); lampsOn = 1; shafts.forEach(s => s.visible = true);
      const u = ss(T.frank2, T.s3, t);
      work.rest(); work.root.visible = true; work.root.position.copy(STABLE).add(v(.5, 0, -.6));
      const real = at('l2', 'real') - .1;
      if (t > real) { const k = ss(real, real + .2, t); work.shL.rotation.z = -.9 * k; work.shR.rotation.z = .9 * k; work.headG.rotation.z = .08 * k; work.face({ emo: 'deadpan', look: [0, 0], k: tc }); }
      else { work.shR.rotation.z = .3; work.face({ emo: 'proud', look: [-.4, 0], k: tc }); }
      placeH(sk, STABLE.x - 1.2, STABLE.z - 1.9); sk.stand(t, .05); sk.face({ emo: 'calm', look: .4 });
      cam(STABLE.clone().add(v(lerp(.9, .7, u), 1.75, lerp(3.6, 3.1, u))), STABLE.clone().add(v(.2, 1.5, -.8)), 40, 16, STABLE.clone().add(v(.5, 1.6, -.6)));
    } else if (t < T.never) {
      // 3. He cleaned stables: forking hay, straw flying; Sweet Kiss steals a nibble of his cap
      mood('stable', 'stable', 0, STABLE); lampsOn = 1; shafts.forEach(s => s.visible = true);
      const u = ss(T.s3, T.never, t), cyc = (tc - T.s3) * 2.2;
      work.rest(); work.root.visible = true; work.root.position.copy(STABLE).add(v(-.2, 0, -1.0));
      const sw = Math.sin(cyc * Math.PI * 2); work.shR.rotation.z = .5 + sw * .6; work.shL.rotation.z = -.2 + sw * .3; work.bodyG.rotation.z = -.1 - Math.max(0, sw) * .12; work.face({ emo: 'exhausted', look: [.5, .4], k: tc });
      straws.forEach((m, i) => { const k = ((cyc + i / straws.length) % 1); m.visible = true; m.position.copy(STABLE).add(v(.2 + k * 1.6, .3 + Math.sin(k * Math.PI) * 1.3, -1.0 + (i % 4) * .1)); m.rotation.set(k * 6, k * 4 + i, k * 9); });
      placeH(sk, STABLE.x - 2.3, STABLE.z - 2.2); sk.stand(t, -.1 + Math.sin(t * 3) * .05); sk.face({ emo: 'calm', look: .8 });
      cam(STABLE.clone().add(v(lerp(-.4, -.6, u), 1.4, lerp(3.4, 3.0, u))), STABLE.clone().add(v(-.6, 1.3, -1.4)), 42, 14, STABLE.clone().add(v(-.2, 1.4, -1.0)));
    } else if (t < T.s4) {
      // 3b. He had never won a single race: the chalkboard "WINS: 0", Frank's sigh
      mood('stable', 'stable', 0, STABLE); lampsOn = 1; shafts.forEach(s => s.visible = true);
      const u = ss(T.never, T.s4, t);
      work.rest(); work.root.visible = true; work.root.position.copy(STABLE).add(v(1.7, 0, -2.6)); work.face({ emo: 'sad', look: [.7, -.3], k: tc }); work.shR.rotation.z = .25; work.headG.rotation.z = -.1;
      cam(STABLE.clone().add(v(2.75, lerp(1.95, 1.9, u), lerp(.9, .3, u))), STABLE.clone().add(v(2.75, 1.85, -3.1)), 38, 16, STABLE.clone().add(v(2.75, 1.9, -3.1)));
    } else if (t < T.sweet4) {
      // 4. But one owner gave him a chance: Miss Frayling steps into the light and holds out his racing cap
      mood('stable', 'stable', 0, STABLE); lampsOn = 1; shafts.forEach(s => s.visible = true);
      const u = ss(T.s4, T.sweet4, t), wk = ss(T.s4, T.s4 + 1.0, t);
      fray.rest(); fray.root.visible = true; fray.root.position.copy(STABLE).add(v(lerp(2.8, .8, wk), 0, -.8)); if (wk < 1) walk(fray, tc * 9); fray.shL.rotation.z = -lerp(.2, 1.4, ss(T.s4 + .7, T.s4 + 1.1, t)); fray.face({ emo: 'happy', look: [-.6, 0], k: tc });
      capCard.visible = true; capCard.rotation.z = -fray.shL.rotation.z;
      work.rest(); work.root.visible = true; work.root.position.copy(STABLE).add(v(-.2, 0, -.9)); work.drop('pitchfork');
      const lit = at('l4', 'chance') - .05; work.face({ emo: t > lit ? 'happy' : 'curious', look: [.6, 0], k: tc }); if (t > lit) { work.bodyG.position.y = Math.max(0, Math.sin((t - lit) * 14)) * .05 * Math.exp(-(t - lit) * 3); work.shL.rotation.z = -.6; work.shR.rotation.z = .6; }
      cam(STABLE.clone().add(v(.3, 1.55, lerp(3.9, 3.5, u))), STABLE.clone().add(v(.3, 1.3, -.8)), 42, 16, STABLE.clone().add(v(.35, 1.6, -.8)));
    } else if (t < T.odds) {
      // 4b. A horse called Sweet Kiss: her face, lashes fluttering
      mood('stable', 'stable', 0, STABLE); lampsOn = 1; shafts.forEach(s => s.visible = true);
      const u = ss(T.sweet4, T.odds, t);
      placeH(sk, STABLE.x - .2, STABLE.z - 1.6); sk.stand(t, .08); const blink = Math.floor(t * 6) % 7 === 3; sk.face({ emo: blink ? 'tired' : 'calm', look: 1 });
      const hp = wpos(sk.neckG).add(v(.55, .85, 0));
      cam(hp.clone().add(v(lerp(.5, .3, u), .05, lerp(3.2, 2.7, u))), hp.clone().add(v(0, -.1, 0)), 34, 20, hp);
      work.root.visible = false;
    } else if (t < T.s5) {
      // 4c. A twenty-to-one long shot: the bookmakers' board over the stable
      mood('stable', 'stable', 0, STABLE); lampsOn = 1;
      placeH(sk, STABLE.x - .2, STABLE.z - 1.6); sk.stand(t, .08); sk.face({ emo: 'calm', look: 1 });
      const hp = wpos(sk.neckG).add(v(.55, .85, 0)); cam(hp.clone().add(v(.3, .05, 2.7)), hp.clone().add(v(0, -.1, 0)), 34, 20, hp);
      over = oddsBoard;
    } else if (t < T.weight) {
      // 5. Some say he starved himself for days: Frank on the scale, sweating, hollow-eyed, the needle trembling down
      mood('stable', 'stable', 0, STABLE); lampsOn = 1; shafts.forEach(s => s.visible = true);
      const u = ss(T.s5, T.weight, t), sc = stableG.userData.scale;
      frank.rest(); frank.root.visible = true; frank.root.position.copy(STABLE).add(v(-3.0, .12, -.55)); frank.root.scale.setScalar(1);
      frank.bodyG.scale.x = lerp(1, .9, u); frank.bodyG.position.x = Math.sin(t * 30) * .004; frank.shL.rotation.z = -.1; frank.shR.rotation.z = .1; frank.face({ emo: 'exhausted', look: [-.3, .3], k: tc });
      scaleNeedle().rotation.z = lerp(-.9, -.15, u) + Math.sin(t * 9) * .03;
      cam(STABLE.clone().add(v(lerp(-2.0, -2.25, u), 1.65, lerp(2.6, 2.1, u))), STABLE.clone().add(v(-3.05, 1.5, -.5)), 40, 16, STABLE.clone().add(v(-3.0, 1.6, -.5)));
    } else if (t < T.s6) {
      // 5b. Just to make the weight: the dial close-up, the needle settles on the mark
      mood('stable', 'stable', 0, STABLE); lampsOn = 1;
      const u = ss(T.weight, T.s6, t);
      scaleNeedle().rotation.z = lerp(-.15, .12, ss(T.weight, T.weight + .6, t)) + Math.sin(t * 20) * .01 * (1 - u);
      const dp = STABLE.clone().add(v(-3.38, 1.95, -.8));
      cam(dp.clone().add(v(.05, 0, lerp(1.7, 1.35, u))), dp, 34, 22, dp);
    } else if (t < T.fence) {
      // 6. The race began: the steward's flag drops, three horses explode off the line
      mood('day', 'day', 0, v(-40, 0, 0));
      const t0 = T.s6, go = t0 + .35, dt = Math.max(0, t - go), xs = -44;
      const ease = d => d * d * 2.2 / (1 + d * 1.2);   // quick acceleration from a standstill
      for (const [h, r, z, off, emo] of [[sk, frank, 1.5, 0, 'proud'], [hg, riv2, -.6, .25, 'scared'], [hd, riv1, -2.6, .5, 'angry']]) {
        placeH(h, xs + ease(dt) * 5 + off * .4, z); if (dt > 0) h.gallop(dt * STRIDE * Math.min(1, dt * 2) + off, Math.min(1, dt * 3)); else h.stand(t, -.05);
        rider(r, h, t, { p: dt * STRIDE + off, emo, pumpAmt: Math.min(1, dt * 3) });
      }
      stew.rest(); stew.root.visible = true; stew.root.position.set(xs + 1.4, 0, -7.4); stew.shR.rotation.z = t < go ? 2.6 : lerp(2.6, .6, ss(go, go + .15, t)); stew.props.flag.rotation.z = -stew.shR.rotation.z * .3; stew.face({ emo: 'shock', look: [-.3, 0], k: tc });
      const u = ss(t0, T.fence, t);
      cam(v(xs + lerp(1.0, 3.2, u), 1.25, 8.2), v(xs + lerp(.6, 3.0, u), 1.45, -1), 40, 16, v(xs + 1, 1.4, 1.5));
      shake(t, go, .05, 6);
      if (dt > 0) kick(sk, t, 0);
    } else if (t < T.lead) {
      // 6b. Fence after fence: Sweet Kiss soars over the brush, slow motion at the top of the arc
      mood('day', 'day', 0, v(FENCES[0], 0, 0));
      const d = t - T.fence, slow = d < .35 ? d : .35 + (d - .35) * .45, fx = FENCES[0];
      const jx = fx - 2.2 + slow * 6.2, jump = clamp((jx - (fx - 2.0)) / 4.0);
      placeH(sk, jx, 1.5); sk.gallop(slow * STRIDE, 1, jump > 0 && jump < 1 ? jump : -1); rider(frank, sk, t, { p: slow * STRIDE, lean: lerp(.62, .3, Math.sin(jump * Math.PI)), emo: 'proud' });
      placeH(hg, jx - 3.2, -.6); hg.gallop(slow * STRIDE + .3, 1, clamp((jx - 3.2 - (fx - 2)) / 4) > 0 && clamp((jx - 3.2 - (fx - 2)) / 4) < 1 ? clamp((jx - 3.2 - (fx - 2)) / 4) : -1); rider(riv2, hg, t, { p: slow * STRIDE + .3, emo: 'scared' });
      cam(v(fx + 1.4, .45, 6.2), v(fx, 1.9, 0), 40, 14, v(jx, 1.6, 1.5));
    } else if (t < T.s7) {
      // 6c. Sweet Kiss took the lead: tracking alongside as she draws past the grey and the dark horse. His eyes start to close
      mood('day', 'day', 0, v(-10, 0, 0)); cheer = .4;
      const t0 = T.lead, s = race(sk, -18, t0, t, 1.5, .2, SPEED * 1.06), g1 = race(hg, -16.2, t0, t, -.6, .5), d1 = race(hd, -15.4, t0, t, -2.6, .75, SPEED * .97);
      const fadeEyes = ss(t0 + .5, T.s7 - .1, t);
      rider(frank, sk, t, { p: s.p, emo: fadeEyes > .6 ? 'exhausted' : 'proud', lean: lerp(.62, .8, fadeEyes) }); rider(riv2, hg, t, { p: g1.p, emo: 'shock' }); rider(riv1, hd, t, { p: d1.p, emo: 'angry' });
      kick(sk, t, 0); kick(hg, t, 1); kick(hd, t, 2);
      cam(v(s.x + .6, 1.6, 7.6), v(s.x - .6, 1.5, -.5), 40, 14, v(s.x, 1.5, 1.5)); handheld(t, 3);
    } else if (t < T.crossed) {
      // 7. The crowd went wild: the stands on their feet, boaters flying, Miss Frayling jumping at the rail
      mood('day', 'day', 0, v(0, 0, -8)); cheer = 1;
      railCrowd(t, true, i => i % 3 ? 'happy' : 'giddy');
      fray.rest(); fray.root.visible = true; fray.root.position.set(1.1, 0, -7.1); const j = Math.max(0, Math.sin(tc * 11)); fray.bodyG.position.y = j * .1; fray.shL.rotation.z = -2.6; fray.shR.rotation.z = 2.6; fray.face({ emo: 'giddy', look: [.3, 0], k: tc });
      hats.forEach((m, i) => { const k = clamp((t - T.s7 - i * .12) / 1.4); m.visible = k > 0 && k < 1; m.position.set(-4 + i * 1.9, 2.4 + Math.sin(k * Math.PI) * 3.2 + k * 1, -8.5 - (i % 2)); m.rotation.set(0, 0, k * 9 * (i % 2 ? 1 : -1)); });
      const u = ss(T.s7, T.crossed, t);
      cam(v(lerp(.6, .9, u), lerp(1.7, 2.0, u), lerp(-1.5, -2.6, u)), v(.6, 2.6, -10), 44, 20, v(1.1, 1.6, -7.1)); handheld(t, 3);
    } else if (t < T.s8) {
      // 7b. She crossed the line first, by a head: low at the finish line, the nose in front; a photo flash freezes it
      mood('day', 'day', 0, v(0, 0, 0)); cheer = 1;
      const hT = T.head - .02, tt = t > hT + .1 ? hT + .1 + (t - hT - .1) * .12 : t;   // freeze after the flash
      const s = race(sk, FINISH_X - 1.45 - (hT - T.crossed) * SPEED, T.crossed, tt, 1.5, .1), g1 = race(hg, FINISH_X - 1.95 - (hT - T.crossed) * SPEED, T.crossed, tt, -.6, .45);
      rider(frank, sk, tt, { p: s.p, dead: 1, lean: .95, emo: 'dead' }); rider(riv2, hg, tt, { p: g1.p, emo: 'shock' });
      railCrowd(tt, true, 'happy');
      cam(v(FINISH_X - .5, .75, 8.4), v(FINISH_X - .55, 1.75, 0), 40, 12, v(FINISH_X, 1.5, 1.5));
      flash = Math.exp(-Math.max(0, t - hT) * 9) * (t >= hT ? 1 : 0);
    } else if (t < T.move) {
      // 8. But Frank didn't wave: the crowd noise drains away; Sweet Kiss slows to a walk, her rider hunched over her neck
      mood('day', 'hush', ss(T.s8, T.s8 + 1, t), v(20, 0, 0));
      const d = t - T.s8, sp = Math.max(1.4, 8 - d * 5), x = 22 + d * sp * .6, en = clamp(sp / 8);
      placeH(sk, x, 1.5); sk.gallop(d * (1 + en * 1.3), en * .7 + .2); rider(frank, sk, t, { p: d * 1.4, dead: 1, lean: .98, emo: 'dead' });
      railCrowd(t, false, 'curious');
      cam(v(x + 2.6, 1.3, 7.2), v(x, 1.4, 0), 36, 14, v(x, 1.4, 1.5));
    } else if (t < T.s9) {
      // 8b. He didn't move at all: close on his face, the eyes shut, the head rocking with each step
      mood('hush', 'hush', 0, v(24, 0, 0));
      const d = t - T.s8, x = 22 + d * 1.6;
      placeH(sk, x, 1.5); sk.gallop(d * 1.2, .25); rider(frank, sk, t, { p: d * 1.2, dead: 1, lean: 1.0, emo: 'dead' });
      const hp = wpos(frank.headG), u = ss(T.move, T.s9, t);
      cam(hp.clone().add(v(.4, .15, lerp(3.0, 2.4, u))), hp.clone().add(v(.05, -.15, 0)), 32, 24, hp);
    } else if (t < T.slid) {
      // 9. When they ran over to congratulate him: Miss Frayling and the steward run onto the turf, beaming
      mood('hush', 'hush', 0, v(26, 0, 0));
      const x = 26; placeH(sk, x, 1.5); sk.stand(t, -.15); rider(frank, sk, t, { dead: 1, lean: 1.0, emo: 'dead' });
      const u = ss(T.s9, T.slid, t);
      fray.rest(); fray.root.visible = true; fray.root.position.set(x + lerp(-4.0, -1.4, u), 0, lerp(-3.5, 2.0, u)); run(fray, tc * 10, 1 - ss(T.slid - .3, T.slid, t)); fray.face({ emo: 'happy', look: [.6, 0], k: tc });
      stew.rest(); stew.root.visible = true; stew.root.position.set(x + lerp(-5.0, -2.0, u), 0, lerp(-4.2, 1.2, u)); run(stew, tc * 10 + 1.3, 1 - ss(T.slid - .3, T.slid, t)); stew.face({ emo: 'happy', look: [.6, 0], k: tc }); stew.drop('flag');
      cam(v(x - .4, 1.55, 9.2), v(x - .5, 1.3, 1), 44, 14, v(x - .5, 1.4, 2));
    } else if (t < T.s10) {
      // 9b. He slid out of the saddle: slow, sideways, onto the grass; the smiles fall
      mood('hush', 'hush', 0, v(26, 0, 0));
      const x = 26, u = ss(T.slid, T.slid + .9, t);
      placeH(sk, x, 1.5); sk.stand(t, -.15 + u * .2); sk.face({ emo: u > .5 ? 'scared' : 'calm', look: -1 });
      rider(frank, sk, t, { dead: 1, lean: 1.0, emo: 'dead' });
      const lg = frank._lean; lg.rotation.z = lerp(-1.0, -1.57, u); lg.position.set(-u * .95, -u * u * 1.0, u * 1.1);
      fray.rest(); fray.root.visible = true; fray.root.position.set(x - 1.4, 0, 2.0); fray.face({ emo: u > .25 ? 'shock' : 'happy', look: [.6, 0], k: tc }); if (u > .25) { fray.shL.rotation.z = -1.3; fray.shR.rotation.z = 2.4; }
      stew.rest(); stew.root.visible = true; stew.root.position.set(x - 2.0, 0, 1.2); stew.face({ emo: u > .3 ? 'shock' : 'happy', look: [.6, 0], k: tc });
      cam(v(x - .2, 1.3, 9.0), v(x - .3, .95, 1), 44, 14, v(x + .2, 1.2, 2)); shake(t, T.slid + .8, .03, 8);
    } else if (t < T.heart) {
      // 10. Frank Hayes was dead: from above, he lies on the turf, cap fallen; the steward takes off his hat
      mood('hush', 'hush', 0, v(26, 0, 0));
      const x = 26; dismount(frank);
      frank.rest(); frank.root.visible = true; frank.root.position.set(x + .1, .03, 2.4); frank.root.rotation.set(-Math.PI / 2, 0, .35); frank.face({ emo: 'dead', look: [0, 0] }); frank.hat.position.set(.55, .38, .01); frank.hat.rotation.z = -.9; frank.shL.rotation.z = -.5; frank.shR.rotation.z = .3;
      stew.rest(); stew.root.visible = true; stew.root.position.set(x - .9, 0, 1.4); stew.face({ emo: 'sad', look: [.4, .5], k: tc });
      const off = ss(T.s10 + .3, T.s10 + .7, t); if (off > 0) { stew.hat.visible = false; stew.hold('bowler', 1); stew.shR.rotation.z = lerp(2.4, .5, ss(T.s10 + .7, T.s10 + 1.1, t)); } else { stew.drop('bowler'); stew.shR.rotation.z = off * 2.4; }
      placeH(sk, x - 1.8, -.3); sk.stand(t, .25); sk.face({ emo: 'sad', look: .5 });
      const u = ss(T.s10, T.heart, t);
      cam(v(x + .3, lerp(5.2, 4.6, u), 4.6), v(x - .2, .2, 1.9), 40, 18, v(x, .2, 2.4));
    } else if (t < T.s11) {
      // 10b. His heart had stopped in the middle of the race, and his body just stayed on: a sepia replay with a heart trace going flat
      mood('replay', 'replay', 0, v(-10, 0, 0));
      dismount(frank);
      const t0 = T.heart, s = race(sk, -20, t0, t, 1.5, .1), g1 = race(hg, -21.5, t0, t, -.6, .4);
      const flatAt = at('l10', 'stopped') + .15, dead = ss(flatAt, flatAt + .3, t);
      rider(frank, sk, t, { p: s.p, dead, lean: lerp(.62, .97, dead), emo: dead > .5 ? 'dead' : 'exhausted' }); rider(riv2, hg, t, { p: g1.p, emo: 'shock' });
      kick(sk, t, 0);
      cam(v(s.x + .9, 1.5, 6.6), v(s.x + .1, 1.55, 0), 38, 14, v(s.x, 1.5, 1.5));
      over = () => ecg(t, t0 + .05, flatAt);
    } else if (t < T.win) {
      // 11. Officials skipped the weigh-in: at the scale the steward waves it away, shaking his head
      mood('stable', 'stable', 0, STABLE); lampsOn = 1; shafts.forEach(s => s.visible = true);
      const u = ss(T.s11, T.win, t);
      stew.rest(); stew.root.visible = true; stew.root.position.copy(STABLE).add(v(-1.9, 0, -.3)); stew.drop('bowler'); stew.drop('flag'); stew.hat.visible = true;
      const wv = Math.sin(tc * 12) * .25; stew.shR.rotation.z = 1.6 + wv; stew.headG.rotation.z = Math.sin(tc * 9) * .12; stew.face({ emo: 'sad', look: [-.5, 0], k: tc });
      scaleNeedle().rotation.z = -.9;
      cam(STABLE.clone().add(v(lerp(-1.8, -2.1, u), 1.6, lerp(3.4, 3.0, u))), STABLE.clone().add(v(-2.4, 1.5, -.5)), 40, 16, STABLE.clone().add(v(-1.9, 1.6, -.3)));
    } else if (t < T.s12) {
      // 11b. The win was official: the result slip, and the stamp
      mood('stable', 'stable', 0, STABLE); lampsOn = 1;
      stew.rest(); stew.root.visible = true; stew.root.position.copy(STABLE).add(v(-1.9, 0, -.3)); stew.face({ emo: 'sad', look: [-.5, 0], k: tc });
      cam(STABLE.clone().add(v(-2.1, 1.6, 3.0)), STABLE.clone().add(v(-2.4, 1.5, -.5)), 40, 16, STABLE.clone().add(v(-1.9, 1.6, -.3)));
      over = resultCard;
      shake(t, T.official, .06, 10);
    } else if (t < T.buried) {
      // 12. Three days later: the evening paper spins in
      mood('rain', 'rain', 0, FUNERAL);
      cam(FUNERAL.clone().add(v(0, 2, 6)), FUNERAL.clone().add(v(0, 1, -2)), 44, 20, FUNERAL.clone().add(v(0, 1, -2)));
      over = newspaper;
    } else if (t < T.s13) {
      // 12b. Buried in his racing silks: rain on the umbrellas, his green-and-white cap on the coffin lid
      mood('rain', 'rain', 0, FUNERAL);
      const u = ss(T.buried, T.s13, t);
      mourners.forEach((m, i) => { m.rest(); m.root.visible = true; m.root.position.copy(FUNERAL).add(v([-1.7, -.8, .9, 1.8][i], 0, -3.4 - (i % 2) * .5)); m.shR.rotation.z = 1.25; m.props.umbrella.rotation.z = -1.25; m.face({ emo: 'sad', look: [0, .4], k: tc }); });
      fray.rest(); fray.root.visible = true; fray.root.position.copy(FUNERAL).add(v(-.3, 0, -3.2)); fray.face({ emo: 'sad', look: [0, .5], k: tc });
      stew.rest(); stew.root.visible = true; stew.root.position.copy(FUNERAL).add(v(.45, 0, -3.5)); stew.hat.visible = false; stew.hold('bowler', 1); stew.shR.rotation.z = .6; stew.face({ emo: 'sad', look: [0, .5], k: tc });
      dismount(frank); frank.rest(); frank.root.visible = false;
      capLid.visible = true;
      const cp = FUNERAL.clone().add(v(0, .8, -2.4));
      cam(cp.clone().add(v(.25, lerp(2.0, 1.75, u), lerp(3.8, 3.2, u))), cp.clone().add(v(0, .2, -.4)), 40, 22, cp);
    } else if (t < T.called) {
      // 13. And Sweet Kiss never raced again: alone at the paddock fence at dusk, mist, the low sun behind her
      mood('dusk', 'dusk', 0, PADDOCK); lampsOn = 1;
      const u = ss(T.s13, T.called, t);
      placeH(sk, PADDOCK.x - .6, PADDOCK.z - .4); sk.stand(t, .22 + Math.sin(t * .8) * .03); sk.face({ emo: 'sad', look: 0 });
      cam(PADDOCK.clone().add(v(lerp(1.3, .9, u), 1.5, lerp(4.4, 3.6, u))), PADDOCK.clone().add(v(.1, 1.5, -.6)), 40, 16, PADDOCK.clone().add(v(.1, 1.5, -.4)));
    } else {
      // 13b. People called her... Sweet Kiss of Death: the stall nameplate; OF DEATH is scratched in beneath her name. Hard cut to black.
      mood('dusk', 'dusk', 0, PADDOCK); lampsOn = 1;
      const u = ss(T.called, T.out, t);
      nameplate(ss(T.death + .25, T.death + .75, t));
      placeH(sk, PADDOCK.x - .6, PADDOCK.z - .4); sk.stand(t, .22); sk.face({ emo: 'sad', look: 0 });
      const np = PADDOCK.clone().add(v(1.5, 3.05, -4.42));
      cam(np.clone().add(v(lerp(.3, 0, u), lerp(-.9, -.05, u), lerp(6.0, 2.9, ss(T.called, T.death + .4, t)))), np.clone().add(v(0, lerp(-.6, 0, u), 0)), 34, 22, np);
      shake(t, T.death + .3, .03, 9);
      if (t >= T.out) fade = 0;
    }
    { const nearIn = camera.position.z > RAIL_IN - .4 && camera.position.z < 30 && Math.abs(camera.position.x) < 200; TRACK.userData.inner.forEach(m => m.visible = !nearIn); }
    crowdCheer(t, cheer); lampsSet(t, lampsOn);
    post.vig.uniforms.fade.value = fade;
    scene.updateMatrixWorld(true); post.composer.render();
    ox.clearRect(0, 0, SW, SH);
    if (over) over(t);
    if (flash > 0) { ox.fillStyle = `rgba(255,252,240,${flash * .85})`; ox.fillRect(0, 0, SW, SH); }
    if (t < T.out) cap(t);
  }
  function cap(t) {
    const c = CH.find(c => t >= c.t0 && t < c.end);
    if (!c) return;
    caption(c.words, c.key, SH * .74, c.times, t, SW / 2, .86, false);
  }

  // ---------- sound cues for the mix ----------
  const EV = [];
  for (const l of WORDS) EV.push({ t: P[l.id], type: 'voice', id: l.id });
  EV.push({ t: 0, type: 'boom' }, { t: 0, type: 'gallop', dur: T.s2, n: 3, vol: 1 }, { t: 0, type: 'crowd', dur: T.s2 + .4, vol: 1 }, { t: T.cDead, type: 'heartstop' });
  EV.push({ t: T.s2, type: 'whoosh' }, { t: T.s2, type: 'crowd', dur: T.frank2 - T.s2 + .3, vol: .35 }, { t: T.s2, type: 'rag', dur: T.s6 - T.s2 });
  EV.push({ t: T.frank2, type: 'amb_stable', dur: T.s6 - T.frank2 }, { t: at('l2', 'real'), type: 'boing' });
  for (let k = 0; k < 3; k++) EV.push({ t: T.s3 + .15 + k * .45, type: 'fork' });
  EV.push({ t: T.s3 + .5, type: 'snort' }, { t: T.never, type: 'chalk' }, { t: T.s4 + .2, type: 'steps', dur: 1.0, vol: .6 }, { t: at('l4', 'chance'), type: 'ding' });
  EV.push({ t: T.sweet4 + .1, type: 'whinny', vol: .5 }, { t: T.odds, type: 'chalk' }, { t: T.odds + .35, type: 'chalkring' });
  EV.push({ t: T.s5, type: 'stomach' }, { t: T.s5 + .2, type: 'clank' }, { t: T.weight + .45, type: 'tick' });
  EV.push({ t: T.s6, type: 'bugle' }, { t: T.s6 + .35, type: 'bell' }, { t: T.s6 + .35, type: 'gallop', dur: T.s7 - T.s6 - .35, n: 3, vol: 1 }, { t: T.s6, type: 'crowd', dur: T.s8 - T.s6, vol: .8, swell: 1 }, { t: T.s6 + .2, type: 'race', dur: T.s8 - T.s6 + .2 });
  EV.push({ t: T.fence, type: 'whoosh' }, { t: T.fence + 1.0, type: 'thud', vol: .6 }, { t: T.lead + .7, type: 'heartbeat2' });
  EV.push({ t: T.s7, type: 'cheer' }, { t: T.crossed, type: 'gallop', dur: T.head - T.crossed + .1, n: 2, vol: 1 }, { t: T.head - .02, type: 'flash' });
  EV.push({ t: T.s8, type: 'hush', dur: T.s10 - T.s8 }, { t: T.s8, type: 'trot', dur: T.s9 - T.s8 }, { t: T.s9, type: 'steps', dur: T.slid - T.s9, vol: .9, fast: 1 }, { t: T.slid + .85, type: 'body' }, { t: T.slid + .4, type: 'gasp' });
  EV.push({ t: T.s10, type: 'drone', dur: T.s11 - T.s10 }, { t: T.heart, type: 'ecg', flat: at('l10', 'stopped') + .15, dur: T.s11 - T.heart }, { t: T.heart, type: 'gallop', dur: T.s11 - T.heart, n: 2, vol: .45, muffled: 1 });
  EV.push({ t: T.s11, type: 'amb_stable', dur: T.s12 - T.s11, vol: .5 }, { t: T.win - .25, type: 'paper' }, { t: T.official, type: 'stamp' });
  EV.push({ t: T.s12, type: 'paper' }, { t: T.s12, type: 'rain', dur: T.s13 - T.s12 + .3 }, { t: T.buried + .3, type: 'thunder' }, { t: T.s12, type: 'sad', dur: DUR - T.s12 });
  EV.push({ t: T.s13, type: 'amb_dusk', dur: DUR - T.s13 }, { t: T.s13 + .6, type: 'whinny', vol: .3, sad: 1 }, { t: T.death + .3, type: 'sting' }, { t: T.out, type: 'cut' });
  return { render, DUR, EV, T, P };
}
