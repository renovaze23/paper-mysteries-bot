// The Mary Celeste (Atlantic, December 1872): the shots. Narration offsets P[line] place each voice line; each beat is timed to
// its words. Characters pose on twos, the sea, the ships and the camera move on ones. Captions sit at one fixed height (74%).
export function setup(E, WORDS) {
  const { THREE, scene, camera, post, makeChar, walk: walk0, mood, caption, CAST, lampsSet, shafts, v, card2, cardFlat, box, mat, C, P: PP, ox, tex, mulberry,
    SEA, seaH, seaSet, SEAMESH, SHIP, DEI, YAWL, TOW, TOW2, towSet, CABIN, FOC, FOCX, STORE, HOLD, BARRELS, FUMES, roomsSway, drawLog, drawPortrait, W: SW, H: SH } = E;
  // ---------- timing ----------
  const L = Object.fromEntries(WORDS.map(l => [l.id, l]));
  const GAP = { l2: .22, l3: .2, l4: .22, l5: .28, l6: .25, l7: .28, l8: .28, l9: .15, l10: .4, l11: .18, l12: .3, l13: .5 };
  const P = {}; { let t0 = 0; for (const l of WORDS) { P[l.id] = t0; const nx = WORDS[WORDS.indexOf(l) + 1]; t0 += L[l.id].speech1 + (nx ? (GAP[nx.id] ?? .18) : 0); } }
  const at = (id, w, n = 0) => { const ws = L[id].words.filter(x => x.w.toLowerCase().replace(/[^a-z0-9,-]/g, '').startsWith(w.toLowerCase())); if (!ws[n]) throw new Error(`no word ${w} in ${id}`); return P[id] + ws[n].t0; };
  const wend = (id, w, n = 0) => { const ws = L[id].words.filter(x => x.w.toLowerCase().replace(/[^a-z0-9,-]/g, '').startsWith(w.toLowerCase())); return P[id] + ws[n].t1; };
  const end = id => P[id] + L[id].speech1;
  const DUR = Math.ceil((end('l13') + .55) * 24) / 24;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ss = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
  const lerp = (a, b, u) => a + (b - a) * u;
  const twos = t => Math.floor(t * 12) / 12;
  const keep = fn => (r, ph, en) => { const y = r.root.rotation.y, sc = r.root.scale.x; fn(r, ph, en); r.root.rotation.y = y; r.root.scale.setScalar(sc); };
  const walk = keep(walk0);

  // ---------- captions ----------
  const KEY = new Set(['ship', 'itself', '10', 'gone', '1872', 'atlantic', 'nobody', 'aboard', 'crew', 'captain', 'wife', '2-year-old', 'daughter', 'nothing', 'wrong', '6', 'months', 'boots', 'pipes', 'left', 'lifeboat', 'missing', 'log', '9', 'island', 'pirates', 'cargo', '1,700', 'barrels', 'alcohol', 'empty', 'explosion', 'rope', 'snapped', 'never', 'seen', 'you', 'abandon']);
  const CH = [];
  for (const l of WORDS) {
    let cur = null;
    l.words.forEach((w, i) => {
      const gap = i ? w.t0 - l.words[i - 1].t1 : 99;
      if (!cur || cur.words.length >= 3 || gap > .2 || /[.,!?:]$/.test(l.words[i - 1]?.w || '') && cur.words.length >= 2) { cur = { words: [], times: [], key: [] }; CH.push(cur); cur.line = l.id; }
      const bare = w.w.toLowerCase().replace(/[^a-z0-9,' -]/g, '').replace(/,$/, '');
      cur.key.push(KEY.has(bare) ? cur.words.length : -1);
      cur.words.push(w.w.toUpperCase().replace(/[.!?:]/g, '').replace(/,$/, '')); cur.times.push(P[l.id] + w.t0); cur.t1 = P[l.id] + w.t1;
    });
  }
  CH.forEach((c, i) => { c.t0 = c.times[0]; const nx = CH[i + 1]; c.end = nx && nx.line === c.line ? nx.times[0] : c.t1 + .35; c.key = c.key.filter(k => k >= 0); });

  // ---------- the cast ----------
  const captain = makeChar(CAST.captain), wife = makeChar(CAST.wife), daughter = makeChar(CAST.daughter), mate = makeChar(CAST.mate), sailor = makeChar(CAST.sailor);
  const deveau = makeChar(CAST.deveau), deiS = makeChar(CAST.deiSailor), deiS2 = makeChar({ ...CAST.deiSailor, hatCol: '#7a2a22', skin: '#d8a880', face: { beard: true }, seed: 57 });
  // the rest of the ten aboard: five more sailors, varied in jersey, cap and face
  const CREWV = [['#3a2a22', '#e0d4bc', '#c8a028', '#e2b48e', { moustache: true }], ['#24324a', '#c8d0d8', '#5a5a5a', '#b88660', { beard: true }], ['#4a1e1e', '#e8dcc4', '#2a4a7a', '#f0c8a2', { freckles: true }],
    ['#2e3a2a', '#d8ccb0', '#8a2a22', '#a8784e', { bigNose: true, moustache: true }], ['#1e2a48', '#efe8d6', '#d9a93a', '#e8bd96', {}]];
  const crew = CREWV.map(([m, st, hc, sk, fc], i) => makeChar({ ...CAST.sailor, main: m, stripe: st, hatCol: hc, skin: sk, face: fc, hair: ['#2a1e18', '#5b3b22', '#8a5a2a', '#1e1612', '#c89058'][i], seed: 61 + i * 3 }));
  const people = [captain, wife, daughter, mate, sailor, deveau, deiS, deiS2, ...crew];
  for (const r of people) scene.add(r.root);
  // props: the brass spyglass, the captain's lantern
  const brass = mat('#c9a35a', { metalness: .8, roughness: .3 });
  const spy = new THREE.Group(); { const a = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, .32, 12), brass); a.rotation.x = Math.PI / 2; a.position.z = .16; spy.add(a); const b = new THREE.Mesh(new THREE.CylinderGeometry(.045, .055, .22, 12), mat('#3a2a1e')); b.rotation.x = Math.PI / 2; b.position.z = .02; spy.add(b); }
  deveau.bodyG.add(spy); spy.position.set(.12, 1.38, .06); spy.rotation.set(0, Math.PI / 2, 0); spy.scale.setScalar(1.35);
  const glowS = (() => { const c = PP.cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,220,150,1)'); g.addColorStop(.3, 'rgba(255,170,80,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const mkLantern = () => { const g = new THREE.Group(); const gl = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, .18, 10), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb050', emissiveIntensity: 2.2 })); gl.position.y = -.16; g.add(gl); box(.18, .03, .18, mat('#22282a', { metalness: .5 }), 0, -.05, 0, g, false); box(.18, .03, .18, mat('#22282a', { metalness: .5 }), 0, -.26, 0, g, false); const li = new THREE.PointLight('#ffb060', 0, 7, 1.6); li.position.y = -.16; g.add(li); g.userData.li = li; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowS, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(.8); s.position.y = -.16; g.add(s); return g; };
  const lant = mkLantern(); captain.handR.add(lant);
  // the dashed outline of the missing yawl, laid on the chocks: small white dashes that pop in one by one
  const dashes = []; { const n = 34; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x0 = Math.sin(a) * .85, z0 = Math.cos(a) * 2.3 * (1 - .12 * Math.max(0, Math.cos(a))), x1 = Math.sin(a + .09) * .85, z1 = Math.cos(a + .09) * 2.3; const m = new THREE.Mesh(new THREE.BoxGeometry(.06, .03, Math.hypot(x1 - x0, z1 - z0) * .6), new THREE.MeshBasicMaterial({ color: '#fffaf0' })); m.position.set(x0, 0, z0); m.lookAt(x1, 0, z1); SHIP.body.add(m); m.position.y = SHIP.deckY(-7.1) + .5; m.position.z += -7.1; dashes.push(m); } }
  // the island of Santa Maria on the horizon (flashback): a pale hill card, no fog
  const isleC = (() => { const c = PP.cv(1024, 256), x = c.getContext('2d'); PP.card(x, PP.cutPoly([[0, 256], [60, 200], [180, 150], [300, 90], [380, 70], [470, 110], [560, 96], [700, 150], [860, 190], [1024, 240], [1024, 256]], 4, 6, 3), '#8a9aa8', { lw: 4 }); x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.moveTo(300, 90); x.lineTo(380, 70); x.lineTo(420, 150); x.fill(); return c; })();
  const isle = cardFlat(isleC, 140, 35, v(0, -2, 0), scene, { fog: false }); isle.material.fog = false; isle.material.emissive = new THREE.Color('#6a7a88'); isle.material.emissiveIntensity = .5;
  const poofs = [...Array(10)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowS, color: '#fff4dc', transparent: true, depthWrite: false })); scene.add(s); return s; });
  const sparks = [...Array(24)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowS, color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(.1); scene.add(s); return s; });
  // the portrait figures, drawn from the same paper cards as the cast
  const part = (w, h, draw) => { const c = PP.cvHi(w, h, 1); const info = draw(c.getContext('2d')); return { c, info }; };
  const portraitParts = [captain, wife, daughter].map(r => ({ who: r.who, body: part(420, 720, q => C.drawBody(q, r.who)), head: part(520, 440, q => C.drawHead(q, r.who, { emo: 'calm', look: [0, 0], k: 3 })), hat: r.who.hat && r.who.hat !== 'none' ? part(600, C.hatH(r.who), q => C.drawHat(q, r.who)) : null }));
  const putP = (k, p, px, py, s) => { k.drawImage(p.c, px - p.info.ax * s, py - p.info.ay * s, p.info.W * s, p.info.H * s); };
  function family(x, a) {
    [[0, 168, 600, .4], [1, 348, 606, .38], [2, 258, 664, .28]].forEach(([i, cx, fy, s]) => {
      if (a[i] <= .01) return; const F = portraitParts[i], sh = 1 - (1 - a[i]) * .25;
      x.save(); x.globalAlpha = a[i]; x.translate(cx, fy); x.scale(sh, sh); x.translate(-cx, -fy);
      putP(x, F.body, cx, fy, s); putP(x, F.head, cx, fy - 645 * s, s); if (F.hat) putP(x, F.hat, cx, fy - 645 * s - 330 * s, s); x.restore();
    });
  }
  let lastPortrait = '';
  const portrait = a => { const kk = a.map(q => q.toFixed(2)).join(); if (kk === lastPortrait) return; lastPortrait = kk; drawPortrait(a, family); };

  function hideAll() {
    for (const r of people) { r.rest(); r.root.visible = false; if (r.root.parent !== scene) scene.add(r.root); r.root.position.set(0, 0, 0); r.root.rotation.set(0, 0, 0); r.root.scale.setScalar(1); }
    for (const R of [CABIN, FOC, STORE, HOLD]) R.g.visible = false;
    [CABIN.key, FOC.key, STORE.key, HOLD.key, HOLD.fill].forEach(l => l.intensity = 0);
    SHIP.G.visible = false; DEI.G.visible = false; YAWL.G.visible = false; TOW.visible = TOW2.visible = false; isle.visible = false;
    spy.visible = false; lant.visible = false; lant.userData.li.intensity = 0; dashes.forEach(d => d.visible = false); sparks.forEach(s => s.visible = false); poofs.forEach(s => s.visible = false); FUMES.forEach(f => f.visible = false);
    HOLD.empties.forEach(e => e.sp.material.opacity = 0); shafts.forEach(s => s.visible = false); CABIN.door.rotation.y = 0;
    SHIP.wheel.rotation.z = 0; SHIP.boat.G.visible = false; SHIP.boomG.rotation.y = .55;
  }
  const SUBJ = { p: v(0, 0, 0) };
  function cam(pos, tgt, fov, aper = 18, focusP = tgt, maxCoc = 6) {
    SUBJ.p.copy(focusP); camera.fov = fov; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt); camera.updateProjectionMatrix();
    post.dof.focus = camera.position.distanceTo(focusP); post.dof.aper = aper; post.dof.maxCoc = maxCoc;
  }
  // a camera riding a ship's body: positions are in the ship's local frame, so the horizon rolls as on deck (ride 0..1 blends toward a level camera)
  const tA = new THREE.Vector3(), tB = new THREE.Vector3(), tC = new THREE.Vector3();
  function camOn(ship, pos, tgt, fov, aper = 18, focusL = tgt, ride = 1, maxCoc = 6) {
    ship.G.updateMatrixWorld(true); const M = ship.body.matrixWorld;
    tA.copy(pos).applyMatrix4(M); tB.copy(tgt).applyMatrix4(M); tC.copy(focusL).applyMatrix4(M);
    cam(tA, tB, fov, aper, tC, maxCoc);
    if (ride > 0) { const up = v(0, 1, 0).applyQuaternion(ship.body.getWorldQuaternion(new THREE.Quaternion())); camera.up.copy(v(0, 1, 0).lerp(up, ride)); camera.lookAt(tB); }
  }
  const shake = (t, t0, a = .04, d = 9) => { const k = Math.exp(-Math.max(0, t - t0) * d) * (t >= t0 ? 1 : 0); camera.position.x += Math.sin(t * 90) * a * k; camera.position.y += Math.cos(t * 77) * a * k; };
  const handheld = (t, a = 1) => { camera.position.x += Math.sin(t * 1.9) * .012 * a; camera.position.y += Math.sin(t * 1.4 + 1) * .01 * a; };
  // put a character in the world (or on a ship's deck, in its frame), turned to face the camera
  function put(r, x, y, z, yawOff = 0) { if (r.root.parent !== scene) scene.add(r.root); r.root.visible = true; r.root.position.set(x, y, z); r.root.rotation.set(0, Math.atan2(camera.position.x - x, camera.position.z - z) + yawOff, 0); return r; }
  function putOn(r, ship, x, z, yOff = 0, yawOff = 0) {
    ship.body.add(r.root); r.root.visible = true; r.root.position.set(x, ship.deckY(z) + yOff, z);
    ship.G.updateMatrixWorld(true); const lc = ship.body.worldToLocal(camera.position.clone()); r.root.rotation.set(0, Math.atan2(lc.x - x, lc.z - z) + yawOff, 0); return r;
  }
  function putIn(r, boat, x, z, yOff = 0, yawOff = 0) { boat.body.add(r.root); r.root.visible = true; r.root.position.set(x, yOff, z); boat.G.updateMatrixWorld(true); const lc = boat.body.worldToLocal(camera.position.clone()); r.root.rotation.set(0, Math.atan2(lc.x - x, lc.z - z) + yawOff, 0); return r; }
  const face = (r, emo, look = [0, 0], t = 0) => r.face({ emo, look, k: twos(t) });
  // ships on the sea: place, yaw, float
  function sail(ship, t, x, z, yaw, o = {}) { ship.G.visible = true; ship.G.position.set(x, 0, z); ship.G.rotation.set(0, yaw, 0); ship.float(t, o); }

  // ---------- shot times ----------
  const T = {
    hook: 0, deck1: at('l1', 'and') - .05,
    s2: P.l2 - .05, spot: at('l2', 'sailors') - .05, drift: at('l2', 'drifting') - .05,
    s3: P.l3 - .55, nobody: at('l3', 'nobody') - .05, climb: at('l3', 'so') - .05,
    s4: P.l4 - .05, noCap: at('l4', 'no', 1) - .05, notEven: at('l4', 'not') - .05, wifeW: at('l4', 'wife'), dauW: at('l4', 'daughter'),
    s5: P.l5 - .05, six: at('l5', '6') - .05, boots: at('l5', 'their') - .05, pipes: at('l5', 'pipes'),
    s6: P.l6 - .05, missing: at('l6', 'missing'),
    s7: P.l7 - .05, nine: at('l7', '9') - .05, island: at('l7', 'with') - .05,
    s8: P.l8 - .05, but8: at('l8', 'but') - .05,
    s9: P.l9 - .05, emptyW: at('l9', 'empty'),
    s10: P.l10 - .05, so10: at('l10', 'so') - .05, tied: at('l10', 'tied') - .05,
    s11: P.l11 - .05, snap: at('l11', 'snapped') + .08,
    s12: P.l12 - .05, s13: P.l13 - .05, you: at('l13', 'you'), out: end('l13') + .3,
  };

  // ---------- 2D overlays (paper) ----------
  const txt = (s, x, y, fs, col = PP.INK, al = 'center', font = 'Lilita One') => { ox.font = `${fs}px "${font}"`; ox.textAlign = al; ox.textBaseline = 'middle'; ox.fillStyle = col; ox.fillText(s, x, y); };
  const paper = (x0, y0, w, h, col, rot = 0) => { ox.save(); ox.translate(x0 + w / 2, y0 + h / 2); ox.rotate(rot); ox.shadowColor = 'rgba(0,0,0,.45)'; ox.shadowBlur = 30; ox.shadowOffsetY = 14; ox.fillStyle = col; ox.fillRect(-w / 2, -h / 2, w, h); ox.shadowColor = 'transparent'; ox.lineWidth = 6; ox.strokeStyle = PP.INK; ox.strokeRect(-w / 2, -h / 2, w, h); ox.restore(); };
  // the spyglass view: black outside a circle, a brass rim, a soft edge
  function spyglass(t) {
    const r = SW * .44, cx = SW / 2, cy = SH * .4;
    ox.save(); ox.fillStyle = '#060504'; ox.beginPath(); ox.rect(0, 0, SW, SH); ox.arc(cx, cy, r, 0, Math.PI * 2, true); ox.fill('evenodd');
    const g = ox.createRadialGradient(cx, cy, r * .75, cx, cy, r); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); ox.fillStyle = g; ox.beginPath(); ox.arc(cx, cy, r, 0, Math.PI * 2); ox.fill();
    ox.lineWidth = SW * .035; ox.strokeStyle = '#a8823a'; ox.beginPath(); ox.arc(cx, cy, r + SW * .017, 0, Math.PI * 2); ox.stroke(); ox.lineWidth = 6; ox.strokeStyle = PP.INK; ox.beginPath(); ox.arc(cx, cy, r, 0, Math.PI * 2); ox.stroke(); ox.beginPath(); ox.arc(cx, cy, r + SW * .035, 0, Math.PI * 2); ox.stroke();
    ox.strokeStyle = 'rgba(255,240,200,.35)'; ox.lineWidth = 5; ox.beginPath(); ox.arc(cx, cy, r + SW * .017, -2.6, -1.7); ox.stroke(); ox.restore();
  }
  // nine days: a desk calendar, its pages tearing away from NOV 25 to DEC 4
  function calendar(t) {
    const t0 = T.nine, u = ss(t0 - .1, t0 + .15, t), flips = clamp((t - t0 - .1) / (T.island - t0 - .35)) * 9;
    ox.fillStyle = `rgba(8,6,4,${.45 * u})`; ox.fillRect(0, 0, SW, SH);
    const w = SW * .56, h = SH * .3, x0 = SW / 2 - w / 2, y0 = SH * .2 + (1 - u) * SH * .5;
    const date = k => { const d = 25 + k; return d <= 30 ? ['NOV', d] : ['DEC', d - 30]; };
    const pageAt = (k, dx, dy, rot, a) => { ox.save(); ox.globalAlpha = a; ox.translate(x0 + w / 2 + dx, y0 + h / 2 + dy); ox.rotate(rot); paper(-w / 2, -h / 2, w, h, '#f4ede0'); ox.fillStyle = '#b3261e'; ox.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, h * .26); const [m, d] = date(k); txt(m, 0, -h / 2 + h * .14, h * .17, '#fff6e6'); txt(String(d), 0, h * .12, h * .5, PP.INK); txt('1872', 0, h * .4, h * .09, '#6a5a48'); ox.restore(); };
    const k = Math.min(9, Math.floor(flips)), f = flips - k;
    pageAt(Math.min(9, k + 1), 0, 0, 0, 1);
    if (k < 9) pageAt(k, f * SW * .5, -f * SH * .15 + f * f * SH * .3, f * 1.4, 1 - f * .5);
    else pageAt(9, 0, 0, 0, 1);
    for (let i = 0; i < 6; i++) { ox.fillStyle = '#5a5a60'; ox.beginPath(); ox.arc(x0 + w * (.18 + i * .128), y0 + 6, 9, 0, Math.PI * 2); ox.fill(); }
    if (k >= 9) { const p = ss(T.island - .3, T.island - .15, t); txt('9 DAYS', SW / 2, y0 + h + SH * .07, SW * .1 * (1 + .2 * (1 - p)), '#ffcf3a'); }
  }
  // "Pirates?": a Jolly Roger card slaps in, then a red cross is scrawled over it
  function pirates(t) {
    const u = ss(T.s8 - .05, T.s8 + .18, t), bounce = 1 + .12 * Math.exp(-(t - T.s8 - .18) * 10) * Math.cos((t - T.s8) * 25) * (t > T.s8 + .18 ? 1 : 0);
    ox.fillStyle = 'rgba(10,8,6,.55)'; ox.fillRect(0, 0, SW, SH);
    ox.save(); ox.translate(SW / 2, SH * .38 + (1 - u) * SH * .6); ox.rotate(-.05 * (1 - u) + .03); ox.scale(bounce, bounce);
    const w = SW * .74, h = SW * .5; paper(-w / 2, -h / 2, w, h, '#16141a');
    ox.fillStyle = '#f4efe2'; ox.beginPath(); ox.ellipse(0, -h * .1, w * .12, w * .11, 0, 0, Math.PI * 2); ox.fill(); ox.fillRect(-w * .07, -h * .02, w * .14, h * .12);
    ox.fillStyle = '#16141a'; for (const s of [-1, 1]) { ox.beginPath(); ox.ellipse(s * w * .045, -h * .12, w * .03, w * .034, 0, 0, Math.PI * 2); ox.fill(); } ox.beginPath(); ox.moveTo(0, -h * .05); ox.lineTo(-w * .015, -h * .01); ox.lineTo(w * .015, -h * .01); ox.fill();
    for (let i = 0; i < 4; i++) ox.fillRect(-w * .05 + i * w * .03, h * .04, w * .012, h * .06);
    ox.strokeStyle = '#f4efe2'; ox.lineCap = 'round'; ox.lineWidth = w * .045; for (const s of [-1, 1]) { ox.beginPath(); ox.moveTo(-w * .22 * s, h * .1); ox.lineTo(w * .22 * s, h * .36); ox.stroke(); }
    const xk = ss(T.s8 + .55, T.s8 + .75, t), xk2 = ss(T.s8 + .7, T.s8 + .9, t);
    ox.strokeStyle = '#d42a1e'; ox.lineWidth = w * .07;
    if (xk > 0) { ox.beginPath(); ox.moveTo(-w * .42, -h * .42); ox.lineTo(-w * .42 + w * .84 * xk, -h * .42 + h * .84 * xk); ox.stroke(); }
    if (xk2 > 0) { ox.beginPath(); ox.moveTo(w * .42, -h * .42); ox.lineTo(w * .42 - w * .84 * xk2, -h * .42 + h * .84 * xk2); ox.stroke(); }
    ox.restore();
  }
  // the flashback look: a warm sepia wash and a soft paper vignette (the voice says "maybe")
  const sepia = k => { if (k <= 0) return; ox.fillStyle = `rgba(120,80,30,${.16 * k})`; ox.fillRect(0, 0, SW, SH); };

  // ---------- render ----------
  function render(t) {
    hideAll();
    let fade = 1, over = null, lampsOn = 0, overAfter = null;
    const tc = twos(t);
    roomsSway(t, 1);
    if (t < T.deck1) {
      // 1. The ghost ship ploughs out of the fog: torn sails flogging, nobody aboard. The camera skims the swell toward her bow
      mood('fog', 'fog', 0, v(0, 0, 0)); seaSet(t, { amp: 1.0 });
      sail(SHIP, t, 0, t * .8, -.15, { roll: 1.3 });
      const u = ss(0, T.deck1, t), cx = lerp(19, 15, u), cz = lerp(37, 30, u);
      cam(v(cx, lerp(2.2, 3.4, u) + seaH(cx, cz, t) * .35, cz), v(lerp(-1.5, -1, u), lerp(11, 10.5, u), lerp(3, 4, u)), 54, 8, v(0, 6, 4));
      handheld(t, 2.5);
    } else if (t < T.s2) {
      // 1b. ...and all ten people on board were gone: high over the stern, the whole company on deck, and one by one they vanish in a puff
      mood('fog', 'fog', 0, v(0, 0, -4)); seaSet(t, { amp: 1.0 });
      sail(SHIP, t, 0, t * .8, -.15, { roll: 1.1 });
      const u = ss(T.deck1, T.s2, t);
      camOn(SHIP, v(lerp(7.4, 7.0, u), SHIP.deckY(-6.6) + lerp(3.3, 3.15, u), lerp(-6.5, -6.8, u)), v(-.4, SHIP.deckY(-6.6) + 1.15, -6.8), 50, 12, v(0, SHIP.deckY(-6.6) + 1.0, -6.7), .8);
      // the ten, posed like a ship's photograph: back row first; the little girl is last
      const TEN = [[crew[4], -1.1, -8.55], [crew[2], -1.1, -7.7], [crew[3], -1.1, -6.85], [crew[0], -1.1, -6.0], [crew[1], -1.1, -5.15], [sailor, .7, -5.1], [mate, .7, -8.3], [captain, .7, -7.4], [wife, .7, -6.55], [daughter, .9, -5.85]];
      const p0 = at('l1', 'people'), p1 = at('l1', 'gone') + .12;
      TEN.forEach(([r, x, z], i) => {
        const tv = p0 + i * (p1 - p0) / 9, k = ss(tv, tv + .1, t);
        if (k < 1) { const c = putOn(r, SHIP, x, z, 0, 0); c.root.scale.set(1 - k * .7, 1 - k, 1 - k * .7); if (r === daughter) c.root.scale.multiplyScalar(.55);
          face(c, t < tv - .5 ? 'calm' : 'worried', [Math.sin(i * 2.1) * .4, .2], t); c.headG.rotation.z = Math.sin(tc * 2 + i) * .06; if (r === captain) { c.shR.rotation.z = .4; } }
        const pf = poofs[i], q = (t - tv) / .45;
        if (q > 0 && q < 1) { SHIP.body.updateMatrixWorld(true); pf.visible = true; pf.position.copy(SHIP.body.localToWorld(v(x, SHIP.deckY(z) + (r === daughter ? .5 : .9), z))); pf.scale.setScalar(.4 + q * 1.4); pf.material.opacity = (1 - q) * .9; }
      });
      SHIP.wheel.rotation.z = Math.sin(t * 1.3) * .9 + t * .4;
      handheld(t, 1);
    } else if (t < T.spot) {
      // 2. 1872: high over a vast grey Atlantic, one tiny ship adrift
      mood('day', 'day', 0, v(0, 0, 0)); seaSet(t, { amp: 1.1 });
      sail(SHIP, t, 0, 0, -.9, { roll: 1.2 });
      const u = ss(T.s2, T.spot, t);
      cam(v(lerp(-50, -44, u), lerp(70, 64, u), lerp(70, 62, u)), v(0, 2, 0), 40, 2, v(0, 4, 0));
    } else if (t < T.drift) {
      // 2b. Sailors spot her: the Dei Gratia's mate at her rail, spyglass to his eye
      mood('day', 'day', 0, v(60, 0, 40)); seaSet(t, { amp: 1.1 });
      sail(DEI, t, 60, 40, .9, { roll: 1 });
      const u = ss(T.spot, T.drift, t);
      camOn(DEI, v(-1.4, DEI.deckY(9) + 1.75, lerp(12.6, 12.2, u)), v(1.6, DEI.deckY(9) + 1.5, 8.6), 44, 18, v(1.6, DEI.deckY(9) + 1.4, 8.8), .7);
      const d = putOn(deveau, DEI, 1.6, 8.8, 0, 0); spy.visible = true; d.shR.rotation.z = 2.05; d.shL.rotation.z = -.35;
      face(d, 'curious', [.9, 0], t);
      const s = putOn(deiS, DEI, -.4, 5.6, 0, .2); face(s, 'curious', [.6, 0], t); s.shR.rotation.z = 2.4; s.shL.rotation.z = -.3;
      handheld(t, 1.5);
    } else if (t < T.s3) {
      // 2c. ...drifting in the middle of the Atlantic: through the spyglass, the Mary Celeste yawing, her sails in rags
      mood('day', 'day', 0, v(0, 0, 0)); seaSet(t, { amp: 1.1 });
      sail(SHIP, t, 0, 0, -1.25 + Math.sin(t * .4) * .1, { roll: 1.3 });
      const u = ss(T.drift, T.s3, t);
      cam(v(lerp(64, 60, u), 5 + seaH(64, 40, t) * .6, lerp(70, 66, u)), v(0, lerp(9, 9.5, u), 0), lerp(27, 24, u), 2, v(0, 8, 0));
      camera.position.x += Math.sin(t * 2.3) * .5; camera.position.y += Math.sin(t * 1.7) * .4;
      over = spyglass;
    } else if (t < T.nobody) {
      // 3. They shout: the boarding party rows under her black side; the mate stands and hails, hands cupped
      mood('day', 'day', 0, v(5, 0, 0)); seaSet(t, { amp: .9 });
      sail(SHIP, t, 0, 0, 0, { roll: .8 });
      YAWL.G.visible = true; YAWL.float(t, 6.2, 2.0, .7); YAWL.G.rotation.y = .1;
      const u = ss(T.s3, T.nobody, t);
      cam(v(lerp(12.5, 12, u), 2.0 + seaH(12, 7, t) * .4, lerp(8.6, 8.1, u)), v(4.6, 3.0, 1.4), 46, 12, v(6.2, 1.6, 2.3));
      const d = putIn(deveau, YAWL, 0, .5, .25, 0); d.shL.rotation.z = -2.6; d.shR.rotation.z = 2.6; d.headG.rotation.z = .12; face(d, 'angry', [-.5, -.6], t);
      const s1 = putIn(deiS, YAWL, -.35, -.9, -.25, 0), s2 = putIn(deiS2, YAWL, .35, -.2, -.3, 0); face(s1, 'worried', [-.6, -.6], t); face(s2, 'curious', [-.5, -.7], t);
      YAWL.oars.forEach((o, i) => o.rotation.set(0, Math.sin(t * 2) * .2, 0));
      handheld(t, 2);
    } else if (t < T.climb) {
      // 3b. Nobody answers: the silent deck from the rail. A torn sail lifts and falls. A loose line swings
      mood('day', 'fog', .4, v(0, 0, 0)); seaSet(t, { amp: .9 });
      sail(SHIP, t, 0, 0, 0, { roll: .8 });
      const u = ss(T.nobody, T.climb, t);
      camOn(SHIP, v(3.4, SHIP.deckY(4) + 2.2, lerp(-3, -2.4, u)), v(-1, SHIP.deckY(4) + 3.8, 9), 50, 10, v(0, SHIP.deckY(6) + 2, 7), .9);
    } else if (t < T.s4) {
      // 3c. So they climb aboard: the mate swings a leg over the rail
      mood('day', 'fog', .4, v(0, 0, 0)); seaSet(t, { amp: .9 });
      sail(SHIP, t, 0, 0, 0, { roll: .8 });
      const u = ss(T.climb, T.s4 - .1, t);
      camOn(SHIP, v(-1.6, SHIP.deckY(-1) + 1.35, lerp(-1.4, -1.0, u)), v(2.6, SHIP.deckY(1) + 1.7, 1.4), 44, 16, v(2.9, SHIP.deckY(1) + 1.6, 1.4), .9);
      const d = putOn(deveau, SHIP, 3.35, 1.4, lerp(-.95, 0, u) + Math.sin(u * Math.PI) * .25, 0); d.root.rotation.z = lerp(-.35, 0, u);
      d.hipR.rotation.z = lerp(1.4, 0, u); d.hipL.rotation.z = lerp(-.2, 0, u); d.shL.rotation.z = lerp(-.4, -.2, u); d.shR.rotation.z = lerp(2.2, .3, u); face(d, 'worried', [-.3, 0], t);
      handheld(t, 1.5);
    } else if (t < T.noCap) {
      // 4. No crew: the boarding party stands on an empty deck, turning, calling. Nobody
      mood('fog', 'fog', 0, v(0, 0, 0)); seaSet(t, { amp: .9 });
      sail(SHIP, t, 0, 0, 0, { roll: .8 });
      const u = ss(T.s4, T.noCap, t);
      camOn(SHIP, v(lerp(2.6, 2.3, u), SHIP.deckY(-6) + 1.9, lerp(-8.6, -8.0, u)), v(-.2, SHIP.deckY(-2) + 1.5, 1), 46, 14, v(.6, SHIP.deckY(-3) + 1.2, -3.2), .9);
      const d = putOn(deveau, SHIP, 1.5, -3.6, 0, 0), s = putOn(deiS, SHIP, -1.5, -.6, 0, .3);
      face(d, 'worried', [Math.sin(tc * 3) * .8, 0], t); d.headG.rotation.z = Math.sin(tc * 3) * .1; d.shL.rotation.z = -2.5; d.shR.rotation.z = .4;
      face(s, 'scared', [.6, 0], t); s.shL.rotation.z = -.5; s.shR.rotation.z = .5;
    } else if (t < T.notEven) {
      // 4b. No captain: inside the captain's cabin. The door creaks open on the mate's silhouette; the room is empty
      mood('cabin', 'cabin', 0, CABIN.g.position); CABIN.g.visible = true; CABIN.key.intensity = 5; shafts.forEach(s => s.visible = true); SEAMESH.visible = false;
      const u = ss(T.noCap, T.notEven, t), o = ss(T.noCap, T.noCap + .5, t);
      CABIN.door.rotation.y = -o * 1.5; CABIN.doorLight.intensity = 14 * o;
      const R = CABIN.g.position; cam(R.clone().add(v(lerp(1.7, 1.5, u), 1.3, lerp(-1.6, -1.4, u))), R.clone().add(v(-2.0, 1.05, .9)), 46, 12, R.clone().add(v(-2.6, 1.1, 1.35)));
      const d = put(deveau, R.x - 2.75, 0, R.z + 1.35); face(d, 'scared', [.6, 0], t); d.shR.rotation.z = .5; d.shL.rotation.z = -.4;
    } else if (t < T.s5) {
      // 4c. Not even his wife, or their two-year-old daughter: the family portrait on the cabin wall. They vanish from it, one by one
      mood('cabin', 'cabin', 0, CABIN.g.position); CABIN.g.visible = true; CABIN.key.intensity = 5;
      const u = ss(T.notEven, T.s5, t);
      portrait([1 - ss(T.notEven + .05, T.notEven + .4, t), 1 - ss(T.wifeW + .05, T.wifeW + .4, t), 1 - ss(T.dauW + .05, T.dauW + .45, t)]);
      const R = CABIN.g.position; cam(R.clone().add(v(-.9, 1.5, lerp(-.75, -1.0, u))), R.clone().add(v(-.9, 1.52, -2.2)), 40, 20, R.clone().add(v(-.9, 1.55, -2.18)));
      handheld(t, .6);
    } else if (t < T.boots) {
      // 5. But nothing was wrong. Six months of food and water: the stores, full. Casks, sacks, hams swinging
      mood('cabin', 'cabin', 0, STORE.g.position); STORE.g.visible = true; STORE.key.intensity = 9;
      const u = ss(T.s5, T.boots, t), R = STORE.g.position;
      cam(R.clone().add(v(lerp(-1.3, 1.25, u), 1.45, 1.9)), R.clone().add(v(lerp(-.9, 1.05, u), .9, -1.2)), 50, 14, R.clone().add(v(lerp(-.9, 1.1, u), .9, -1.0)));
      const d = put(deveau, R.x + 1.2, 0, R.z - .95, -.3); d.root.scale.setScalar(.85); face(d, t < T.six ? 'puzzled' : 'curious', [-.5, .3], t); d.shR.rotation.z = .3 + ss(T.six, T.six + .4, t) * 1.6;
    } else if (t < T.s6) {
      // 5b. Their boots, their pipes... all left behind: the forecastle, low along the sea chests
      mood('cabin', 'cabin', 0, FOC.g.position); FOC.g.visible = true; FOC.key.intensity = 9; shafts.forEach(s => s.visible = true);
      const u = ss(T.boots, T.s6, t), R = FOC.g.position, pz = ss(T.pipes - .3, T.pipes + .2, t);
      cam(R.clone().add(v(lerp(.45, lerp(.2, -.5, pz), u), lerp(1.15, .74, pz), lerp(1.85, 1.05, pz))), R.clone().add(v(lerp(-.75, -.92, pz), lerp(.55, .47, pz), lerp(.25, .4, pz))), lerp(48, 30, pz), 20, R.clone().add(v(lerp(-.9, -.92, pz), .5, lerp(.25, .4, pz))));
    } else if (t < T.s7) {
      // 6. Only the lifeboat was missing: from the mainmast down onto the empty chocks; a dashed outline traces the boat that isn't there
      mood('fog', 'fog', 0, v(0, 0, -7)); seaSet(t, { amp: .9 });
      sail(SHIP, t, 0, 0, 0, { roll: .8 });
      const u = ss(T.s6, T.s7, t);
      camOn(SHIP, v(lerp(1.8, 1.4, u), SHIP.deckY(-4) + lerp(4.6, 4.0, u), lerp(-2.6, -3.2, u)), v(0, SHIP.deckY(-7) + .3, -7.3), 48, 14, v(0, SHIP.deckY(-7) + .4, -7.1), .8);
      const k = ss(T.s6 + .2, T.missing + .1, t); dashes.forEach((d, i) => { d.visible = i / dashes.length < k; });
      const d = putOn(deveau, SHIP, 1.4, -9.0, 0, 0); face(d, 'worried', [-.4, .4], t); d.shR.rotation.z = .3; d.shL.rotation.z = -.3;
    } else if (t < T.nine) {
      // 7. The last log entry: the logbook open on the cabin table; the camera sinks to the page
      mood('cabin', 'cabin', 0, CABIN.g.position); CABIN.g.visible = true; CABIN.key.intensity = 5; shafts.forEach(s => s.visible = true);
      const u = ss(T.s7, T.nine, t), R = CABIN.g.position;
      cam(R.clone().add(v(lerp(.6, .25, u), lerp(1.9, 1.35, u), lerp(1.2, .5, u))), R.clone().add(v(.25, .82, -.05)), 42, 20, R.clone().add(v(.3, .83, -.05)));
    } else if (t < T.island) {
      // 7b. Nine days earlier: the page; a calendar tears from November 25 to December 4
      mood('cabin', 'cabin', 0, CABIN.g.position); CABIN.g.visible = true; CABIN.key.intensity = 5;
      const R = CABIN.g.position; cam(R.clone().add(v(.32, 1.25, .25)), R.clone().add(v(.3, .82, -.05)), 36, 22, R.clone().add(v(.3, .83, -.05)));
      over = calendar;
    } else if (t < T.s8) {
      // 7c. ...with an island in sight: November 25. The ship alive: the captain at the rail, his wife and daughter, an island on the horizon
      mood('day', 'day', 0, v(0, 0, -8)); seaSet(t, { amp: .7 });
      sail(SHIP, t, 0, 0, 0, { roll: .6 });
      const u = ss(T.island, T.s8, t);
      camOn(SHIP, v(lerp(1.9, 1.7, u), SHIP.deckY(-5) + 1.6, lerp(-1.4, -1.8, u)), v(-6, SHIP.deckY(-5) + 1.9, -6.0), 46, 12, v(-2.2, SHIP.deckY(-5) + 1.3, -4.6), .8);
      isle.visible = true; { const fw = camera.getWorldDirection(new THREE.Vector3()); fw.y = 0; fw.normalize(); isle.position.copy(camera.position).addScaledVector(fw, 260).setY(-3); isle.lookAt(camera.position.x, -3, camera.position.z); }
      const c = putOn(captain, SHIP, -2.6, -4.6, 0, 0), w = putOn(wife, SHIP, -1.95, -3.0, 0, 0), dd = putOn(daughter, SHIP, -1.45, -3.4, 0, 0); dd.root.scale.setScalar(.56);
      c.shR.rotation.z = 2.3; face(c, 'proud', [-.6, -.1], t); face(w, 'happy', [.4, 0], t); face(dd, 'giddy', [-.4, .2], t); w.shR.rotation.z = .9; dd.shL.rotation.z = -2.4;
      overAfter = () => sepia(1);
    } else if (t < T.but8) {
      // 8. Pirates?
      mood('fog', 'fog', 0, v(0, 0, 0)); seaSet(t, { amp: .9 }); sail(SHIP, t, 0, 0, -.6, { roll: 1 });
      cam(v(16, 4, 22), v(0, 7, 0), 46, 8, v(0, 6, 0));
      over = pirates;
    } else if (t < T.s9) {
      // 8b. ...the cargo was still there: down the hold between tiers of barrels, light falling from the hatch
      mood('hold', 'hold', 0, HOLD.g.position); HOLD.g.visible = true; HOLD.key.intensity = 40; HOLD.fill.intensity = 7; shafts.forEach(s => s.visible = true); SEAMESH.visible = false;
      const u = ss(T.but8, T.s9, t), R = HOLD.g.position;
      const dz = lerp(-1.6, 2.5, u), dx = lerp(.5, .85, u);
      cam(R.clone().add(v(lerp(-.4, -.3, u), lerp(1.9, 1.6, u), dz + lerp(4.6, 4.2, u))), R.clone().add(v(dx - .45, lerp(1.0, 1.1, u), dz - 2.5)), 50, 10, R.clone().add(v(dx, 1.0, dz)));
      const d = put(deveau, R.x + dx, 0, R.z + dz, 0); walk(d, twos(t - T.but8) * 9, 1); face(d, 'curious', [Math.sin(tc * 1.4) * .9, .1], t); d.headG.rotation.z = Math.sin(tc * 1.4) * .08;
    } else if (t < T.s10) {
      // 9. Except nine of them... were empty: the mate knocks along the barrels; nine ring hollow and glow red, one by one
      mood('hold', 'hold', 0, HOLD.g.position); HOLD.g.visible = true; HOLD.key.intensity = 40; HOLD.fill.intensity = 7; shafts.forEach(s => s.visible = true); SEAMESH.visible = false;
      const u = ss(T.s9, T.s10, t), R = HOLD.g.position;
      const zc = lerp(-1.5, .7, u);
      cam(R.clone().add(v(-1.42, 1.25, zc)), R.clone().add(v(2.0, 1.0, zc + .15)), 62, 10, R.clone().add(v(1.6, 1.0, zc)));
      const d = put(deveau, R.x + 1.05, 0, R.z + zc + .66, .35); d.root.scale.setScalar(.82); const knock = (twos(t) * 5.5) % 1; d.shL.rotation.z = -1.3 - (knock < .3 ? .45 : 0); face(d, t < T.emptyW ? 'curious' : 'shock', [-.7, .1], t);
      HOLD.empties.forEach((e, i) => { const t0 = T.s9 + .2 + i * (T.emptyW - T.s9 - .1) / 9, k = ss(t0, t0 + .08, t); e.B.em.emissiveIntensity = k * (.55 + .15 * Math.sin(t * 8 + i)); e.sp.material.opacity = k * (.22 + .06 * Math.sin(t * 9 + i)); e.sp.scale.setScalar(.95); });
    } else if (t < T.so10) {
      // 10. Maybe the captain feared an explosion: the hold at night, fumes curling up from the barrels, his lantern too close
      mood('hold', 'hold', 0, HOLD.g.position); HOLD.g.visible = true; HOLD.fill.intensity = .6; SEAMESH.visible = false;
      const u = ss(T.s10, T.so10, t), R = HOLD.g.position;
      cam(R.clone().add(v(lerp(-.7, -.5, u), 1.5, lerp(3.6, 3.0, u))), R.clone().add(v(.5, 1.25, 0)), 42, 16, R.clone().add(v(.4, 1.3, .2)));
      const c = put(captain, R.x + .4, 0, R.z + .2, .3); lant.visible = true; lant.userData.li.intensity = 9; c.shR.rotation.z = lerp(1.0, .5, ss(T.so10 - .6, T.so10, t)); c.shL.rotation.z = -.4 - ss(T.s10 + .8, T.s10 + 1.2, t) * 1.6;
      face(c, t < T.s10 + .9 ? 'curious' : 'scared', [.5, -.2], t);
      FUMES.forEach((f, i) => { const k = ((t * .45 + i * .19) % 1), side = i % 2 ? 1 : -1; f.visible = true; f.position.set(R.x + side * 1.6 - side * k * .5, R.y + .5 + k * 1.6, R.z - 2 + (i % 7) * .7); f.rotation.y = Math.atan2(camera.position.x - f.position.x, camera.position.z - f.position.z); f.material.opacity = Math.sin(k * Math.PI) * .55; f.scale.setScalar(.8 + k * .8); });
      overAfter = () => sepia(.8);
    } else if (t < T.tied) {
      // 10b. ...so everyone climbed into the lifeboat: from the rail, down to the yawl alongside: the crew, the captain's wife with the little girl
      mood('dusk', 'dusk', 0, v(5, 0, -6)); seaSet(t, { amp: 1.3 });
      sail(SHIP, t, 0, 0, 0, { roll: 1 });
      YAWL.G.visible = true; YAWL.float(t, 5.6, -6.5, .8); YAWL.G.rotation.y = 0;
      const u = ss(T.so10, T.tied, t);
      cam(v(lerp(13.6, 13.0, u), 2.9 + seaH(13, -2, t) * .3, lerp(-1.2, -1.7, u)), v(5.4, 1.0, -6.6), 40, 12, v(5.6, .9, -6.5));
      const w = putIn(wife, YAWL, .3, -.3, -.15), d = putIn(daughter, YAWL, .05, -.2, .05), c = putIn(captain, YAWL, -.3, -1.4, -.25), m = putIn(mate, YAWL, -.35, .9, -.3), s = putIn(sailor, YAWL, .4, 1.4, -.35);
      d.root.scale.setScalar(.5); face(w, 'worried', [0, -.6], t); face(d, 'puzzled', [0, -.6], t); face(c, 'worried', [0, -.7], t); face(m, 'scared', [0, -.6], t); face(s, 'worried', [0, -.6], t); w.shR.rotation.z = .9; c.shL.rotation.z = -2.6;
      overAfter = () => sepia(.6);
    } else if (t < T.s11) {
      // 10c. ...tied to the ship by a rope: high astern, the ship sailing on, the yawl towing behind on a long line
      mood('dusk', 'dusk', 0, v(0, 0, -20)); seaSet(t, { amp: 1.4 });
      const sz = (t - T.tied) * 2.2; sail(SHIP, t, 0, 0, sz * 0, { roll: 1.1 }); SHIP.G.position.z = sz;
      YAWL.G.visible = true; YAWL.float(t, .4, sz - 34, 1.1); YAWL.G.rotation.y = 0;
      cam(v(-1.0, 4.4, sz - 44), v(0, 1.6, sz - 25), 46, 6, v(.4, 1, sz - 34));
      SHIP.G.updateMatrixWorld(true); YAWL.G.updateMatrixWorld(true);
      towSet(SHIP.body.localToWorld(v(0, SHIP.deckY(-15) + .3, -15.4)), YAWL.body.localToWorld(v(0, .45, 2.3)), 1.2);
      for (const [r, x, z, y] of [[captain, -.3, -1.3, -.3], [wife, .3, -.2, -.2], [mate, -.35, .9, -.3], [sailor, .4, 1.4, -.35]]) { const c = putIn(r, YAWL, x, z, y); face(c, 'worried', [0, .3], t); }
      const d = putIn(daughter, YAWL, .05, -.1, -.05); d.root.scale.setScalar(.5); face(d, 'sad', [0, .2], t);
      overAfter = () => sepia(.6);
    } else if (t < T.s12) {
      // 11. Then the rope snapped: close on the taut line between the boat and the ship. It parts, both ends whip away
      mood('dusk', 'dusk', 0, v(0, 0, -20)); seaSet(t, { amp: 1.4 });
      const sz = (t - T.tied) * 2.2; sail(SHIP, t, 0, 0, 0, { roll: 1.1 }); SHIP.G.position.z = sz;
      YAWL.G.visible = true; YAWL.float(t, .4, sz - 34 - Math.max(0, t - T.snap) * 3, 1.1);
      SHIP.G.updateMatrixWorld(true); YAWL.G.updateMatrixWorld(true);
      const A = SHIP.body.localToWorld(v(0, SHIP.deckY(-15) + .3, -15.4)), B = YAWL.body.localToWorld(v(0, .45, 2.3)), mid = A.clone().lerp(B, .55); mid.y -= .9;
      const sn = t < T.snap ? -1 : (t - T.snap) / .5;
      towSet(A, B, 1.2 - (t < T.snap ? ss(T.s11, T.snap, t) * .9 : 0), sn, t);
      cam(B.clone().add(v(1.0, 2.3, -3.8)), B.clone().add(v(0, -.3, 3.5)), 44, 6, mid);
      shake(t, T.snap, .12, 7);
      if (t >= T.snap) sparks.forEach((s, i) => { const k = (t - T.snap) * (2 + i % 5), a = i * 2.4; s.visible = k < 1; s.position.copy(mid).add(v(Math.cos(a) * k * .8, Math.sin(a * 1.3) * k * .6 + .2, Math.sin(a) * k * .8)); s.scale.setScalar(.06 * (1 - k)); });
      overAfter = () => sepia(.6);
    } else if (t < T.s13) {
      // 12. Not one of them was ever seen again: the yawl alone in a heaving sea, the ship sailing away into the fog; the camera rises and leaves them
      mood('dusk', 'night', ss(T.s12, T.s13, t), v(0, 0, -40)); seaSet(t, { amp: 1.5 });
      const sz = (t - T.tied) * 2.2 + (t - T.snap) * 2.5; sail(SHIP, t, 0, 0, 0, { roll: 1.1 }); SHIP.G.position.z = sz + 8;
      const bz = (T.tied - T.tied) - 34 + (T.s12 - T.tied) * 2.2; YAWL.G.visible = true; YAWL.float(t, .4, bz, 1.2);
      const u = ss(T.s12, T.s13, t);
      cam(v(lerp(-3.5, -14, u), lerp(1.8, 22, u * u), bz - lerp(6, 30, u)), v(.4, lerp(1, 0, u), bz + lerp(3, 0, u)), lerp(44, 40, u), lerp(14, 4, u), v(.4, .5, bz));
      for (const [r, x, z, y, emo] of [[captain, -.3, -1.3, -.15, 'shock'], [wife, .3, -.2, -.2, 'sad'], [mate, -.35, .9, -.3, 'scared'], [sailor, .4, 1.4, -.35, 'worried']]) { const c = putIn(r, YAWL, x, z, y); face(c, emo, [0, .3], t); if (r === captain) { c.shR.rotation.z = 2.4; c.shL.rotation.z = -.4; } }
      const d = putIn(daughter, YAWL, .05, -.1, -.05); d.root.scale.setScalar(.5); face(d, 'sad', [0, .2], t);
      fade = 1 - ss(T.s13 - .3, T.s13 - .02, t) * .55;
      overAfter = () => sepia(.6 * (1 - u));
    } else {
      // 13. What would make YOU abandon a perfectly good ship?: back to the ghost ship in the fog, the wheel turning by itself. Hard cut
      mood('fog', 'fog', 0, v(0, 0, -10)); seaSet(t, { amp: 1.0 });
      sail(SHIP, t, 0, t * .8, -.15, { roll: 1.3 });
      const u = ss(T.s13, T.out, t);
      SHIP.wheel.rotation.z = Math.sin(t * 1.3) * .9 + t * .4;
      camOn(SHIP, v(lerp(.9, .45, u), SHIP.deckY(-15.6) + lerp(1.1, 1.35, u), lerp(-17.6, -16.2, u)), v(-.1, SHIP.deckY(-10) + 3.4, -8), lerp(54, 44, u), 14, v(0, SHIP.deckY(-14.3) + 1.15, -14.3), .8);
      fade = .5 + .5 * ss(T.s13 - .05, T.s13 + .2, t);
      if (t >= T.out) fade = 0;
    }
    people.forEach((r, i) => { if (!r.root.visible) return; const b = tc * 2.2 + i * 1.7; r.headG.rotation.z += Math.sin(b) * .025; r.headG.rotation.x = (r.headG.rotation.x || 0) + Math.sin(b * .7) * .02; r.shL.rotation.z += Math.sin(b * .9) * .04; r.shR.rotation.z -= Math.sin(b * .8 + 1) * .04; r.bodyG.rotation.z = (r.bodyG.rotation.z || 0) + Math.sin(b * .5) * .012; });
    lampsSet(t, lampsOn);
    post.vig.uniforms.fade.value = fade;
    scene.updateMatrixWorld(true); post.composer.render();
    ox.clearRect(0, 0, SW, SH);
    if (overAfter) overAfter(t);
    if (over) over(t);
    if (t < T.out) cap(t);
  }
  function cap(t) { const c = CH.find(c => t >= c.t0 && t < c.end); if (!c) return; caption(c.words, c.key, SH * .74, c.times, t, SW / 2, .72, false); }

  // ---------- sound cues for the mix ----------
  const EV = [];
  for (const l of WORDS) EV.push({ t: P[l.id], type: 'voice', id: l.id });
  EV.push({ t: 0, type: 'boom' }, { t: 0, type: 'sea', dur: T.s2, vol: 1 }, { t: 0, type: 'flog', dur: T.deck1, vol: 1 }, { t: T.deck1 - .1, type: 'cut' }, { t: T.s2 - .02, type: 'cut' });
  { const p0 = at('l1', 'people'), p1 = at('l1', 'gone') + .12; for (let i = 0; i < 10; i++) EV.push({ t: p0 + i * (p1 - p0) / 9, type: 'poof', i }); }
  EV.push({ t: T.s2, type: 'sea', dur: T.s4 - T.s2, vol: .8 }, { t: T.s2, type: 'gulls', dur: T.spot - T.s2 }, { t: T.spot + .1, type: 'spyglass' }, { t: T.drift, type: 'flog', dur: T.s3 - T.drift, vol: .3 });
  EV.push({ t: T.s3 + .1, type: 'oars', dur: T.nobody - T.s3 }, { t: at('l3', 'shout') + .25, type: 'ahoy' }, { t: T.nobody, type: 'silence', dur: T.climb - T.nobody }, { t: T.nobody + .3, type: 'creak', vol: .8 }, { t: T.climb + .2, type: 'climb' });
  EV.push({ t: T.s4, type: 'deckwind', dur: T.noCap - T.s4 }, { t: T.noCap, type: 'door' }, { t: T.noCap, type: 'cabin', dur: T.s5 - T.noCap }, { t: T.notEven + .1, type: 'vanish' }, { t: T.wifeW + .1, type: 'vanish' }, { t: T.dauW + .1, type: 'vanish' });
  EV.push({ t: T.s5, type: 'cabin', dur: T.s6 - T.s5 }, { t: T.s5 + .45, type: 'creak', vol: .5 }, { t: T.six, type: 'tick' }, { t: T.pipes + .1, type: 'clink' });
  EV.push({ t: T.s6, type: 'deckwind', dur: T.s7 - T.s6 });
  for (let i = 0; i < 10; i++) EV.push({ t: T.s6 + .2 + i * (T.missing + .1 - T.s6 - .2) / 10, type: 'dash', i });
  EV.push({ t: T.s7, type: 'cabin', dur: T.s8 - T.s7 }, { t: T.s7 + .2, type: 'quill', dur: .9 });
  for (let i = 0; i < 9; i++) EV.push({ t: T.nine + .1 + (i + .5) * (T.island - T.nine - .35) / 9, type: 'flip', i });
  EV.push({ t: T.island, type: 'sea', dur: T.s8 - T.island, vol: .5 }, { t: T.island, type: 'gulls', dur: T.s8 - T.island }, { t: T.island, type: 'warm', dur: T.s8 - T.island });
  EV.push({ t: T.s8, type: 'slap' }, { t: T.s8 + .55, type: 'scrawl' }, { t: T.s8 + .7, type: 'scrawl' }, { t: T.but8, type: 'hold', dur: T.s10 - T.but8 });
  for (let i = 0; i < 9; i++) EV.push({ t: T.s9 + .2 + i * (T.emptyW - T.s9 - .1) / 9, type: 'knock', i });
  EV.push({ t: T.emptyW, type: 'hollow' });
  EV.push({ t: T.s10, type: 'hiss', dur: T.so10 - T.s10 }, { t: T.s10, type: 'heartbeat', dur: T.so10 - T.s10 }, { t: T.so10, type: 'storm', dur: T.s12 - T.so10 }, { t: T.tied, type: 'strain', dur: T.snap - T.tied });
  EV.push({ t: T.snap, type: 'snap' }, { t: T.s12, type: 'storm', dur: T.s13 - T.s12, vol: .7 }, { t: T.s12, type: 'lost', dur: T.s13 - T.s12 });
  EV.push({ t: T.s13, type: 'sea', dur: DUR - T.s13, vol: .8 }, { t: T.s13, type: 'wheel', dur: DUR - T.s13 }, { t: T.you, type: 'sting' }, { t: T.out, type: 'cut' });
  return { render, DUR, EV, T, P };
}
