// The Molasses Flood (Boston, 15 January 1919): the shots. Narration offsets P[line] (s) place each voice line; each beat is
// timed to its words. Characters pose on twos, the molasses and the camera move on ones. Captions sit at one fixed height (74%).
export function setup(E, WORDS) {
  const { THREE, scene, camera, post, makeChar, makeHorse, walk: walk0, run: run0, mood, era, caption, CAST, HORSES, crowdSpec, lampsSet, shafts,
    STREET, EL, EL_Y, TRAIN, elBend, elReset, FIRE, fireKnock, thermo, TANK, TR, TH, SEAM, tankBurst, tankReset, RIVETS, leak, patchPlane,
    WAVE, waveSet, dropsSet, FLOOD, floodSet, molM, COURT, v, card2, cardFlat, box, mat, barrel, crate, C, P: PP, ox, woodM, ironM2, mulberry, W: SW, H: SH } = E;
  // ---------- timing: lines packed tight, a breath only before the big beats ----------
  const L = Object.fromEntries(WORDS.map(l => [l.id, l]));
  const GAP = { l2: .25, l5: .3, l6: .12, l7: .15, l9: .35, l10: .4, l11: .3, l13: .45 };
  const P = {}; { let t0 = 0; for (const l of WORDS) { P[l.id] = t0; const nx = WORDS[WORDS.indexOf(l) + 1]; t0 += L[l.id].speech1 + (nx ? (GAP[nx.id] ?? .18) : 0); } }
  const at = (id, w, n = 0) => { const ws = L[id].words.filter(x => x.w.toLowerCase().replace(/[^a-z0-9-]/g, '').startsWith(w.toLowerCase())); return P[id] + ws[n].t0; };
  const end = id => P[id] + L[id].speech1;
  const DUR = Math.ceil((end('l13') + .6) * 24) / 24;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ss = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
  const lerp = (a, b, u) => a + (b - a) * u;
  const twos = t => Math.floor(t * 12) / 12;
  // walk/run cycles reset the rig: keep the yaw (turned to camera) and the scale
  const keep = fn => (r, ph, en) => { const y = r.root.rotation.y, sc = r.root.scale.x; fn(r, ph, en); r.root.rotation.y = y; r.root.scale.setScalar(sc); };
  const walk = keep(walk0), run = keep(run0);

  // ---------- captions: chunks of up to 3 words, broken at pauses; key words in gold ----------
  const KEY = new Set(['wave', 'killed', '21', 'water', 'molasses', '1919', 'giant', 'tank', '2 million', 'gallons', 'leaked', 'brown', 'nobody', 'kids', 'candy', 'warm', 'machine-gun', 'rivets', 'burst', '25', 'high', '35', 'steel', 'railway', 'firehouse', 'outrun', 'caught', 'out', 'cold', 'glue', 'waist-deep', 'bomb', 'court', 'never', 'tested', 'hot', 'summer', 'smell']);
  const CH = [];
  for (const l of WORDS) {
    let cur = null;
    l.words.forEach((w, i) => {
      const gap = i ? w.t0 - l.words[i - 1].t1 : 99;
      if (!cur || cur.words.length >= 3 || gap > .2) { cur = { words: [], times: [], key: [] }; CH.push(cur); cur.line = l.id; }
      const bare = w.w.toLowerCase().replace(/[^a-z0-9' -]/g, '');
      cur.key.push(KEY.has(bare) ? cur.words.length : -1);
      cur.words.push(w.w.toUpperCase().replace(/[.,!?]/g, '')); cur.times.push(P[l.id] + w.t0); cur.t1 = P[l.id] + w.t1;
    });
  }
  CH.forEach((c, i) => { c.t0 = c.times[0]; const nx = CH[i + 1]; c.end = nx && nx.line === c.line ? nx.times[0] : c.t1 + .35; c.key = c.key.filter(k => k >= 0); });

  // ---------- the cast ----------
  const worker = makeChar(CAST.worker), worker2 = makeChar(CAST.worker2), boss = makeChar(CAST.boss), kid1 = makeChar(CAST.kid1), kid2 = makeChar(CAST.kid2);
  const driver = makeChar(CAST.driver), fireman = makeChar(CAST.fireman), sailor = makeChar(CAST.sailor), sailor2 = makeChar(CAST.sailor2), judge = makeChar(CAST.judge), sniffer = makeChar(CAST.sniffer);
  const extras = [0, 1, 2, 3, 4, 5].map(i => makeChar(crowdSpec(i, i === 2 || i === 5 ? 'lady' : 'man'), 1));
  const people = [worker, worker2, boss, kid1, kid2, driver, fireman, sailor, sailor2, judge, sniffer, ...extras];
  for (const r of people) scene.add(r.root);
  const horse = makeHorse(HORSES.cart); scene.add(horse.root);
  // props
  const brush = new THREE.Group(); { const h = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .32, 8), woodM); h.position.y = .1; brush.add(h); const b = box(.12, .07, .04, mat('#c8b080'), 0, -.08, 0, brush, false); const tip = box(.12, .06, .045, mat('#5a3a20', { roughness: .4 }), 0, -.14, 0, brush, false); }
  boss.handL.add(brush); brush.position.set(0, -.02, .03); brush.rotation.z = .4;
  const mkCup = () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(.07, .06, .12, 14, 1, true), mat('#a8aaa8', { metalness: .7, roughness: .35, side: THREE.DoubleSide })); g.add(c); const bt = new THREE.Mesh(new THREE.CircleGeometry(.06, 14), mat('#8a8a88')); bt.rotation.x = -Math.PI / 2; bt.position.y = -.06; g.add(bt); const fill = new THREE.Mesh(new THREE.CircleGeometry(.065, 14), molM); fill.rotation.x = -Math.PI / 2; fill.position.y = .0; g.add(fill); g.userData.fill = fill; return g; };
  const cup1 = mkCup(), cup2 = mkCup(); kid1.handR.add(cup1); cup1.position.set(0, -.02, .05); kid2.handR.add(cup2); cup2.position.set(0, -.02, .05);
  const sandwich = box(.16, .06, .12, mat('#e8c890'), 0, 0, .04, worker.handR, false);
  const gavel = new THREE.Group(); { const h = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .36, 8), mat('#4a2a18')); h.position.y = .12; gavel.add(h); const hd = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .2, 12), mat('#3a2014', { roughness: .4 })); hd.rotation.z = Math.PI / 2; hd.position.y = .3; gavel.add(hd); }
  judge.handR.add(gavel); gavel.position.set(0, -.02, .04); gavel.rotation.z = Math.PI;
  const newsC = (() => { const c = PP.cv(600, 760), x = c.getContext('2d'); x.fillStyle = '#ece6d6'; x.fillRect(0, 0, 600, 760); x.strokeStyle = PP.INK; x.lineWidth = 8; x.strokeRect(4, 4, 592, 752);
    x.font = '50px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2a2622'; x.fillText('THE BOSTON POST', 300, 60); x.fillRect(30, 96, 540, 6);
    x.font = '96px "Lilita One"'; x.fillStyle = '#16141a'; x.fillText('ANARCHIST', 300, 170); x.fillStyle = '#b3261e'; x.fillText('BOMB!', 300, 270);
    x.fillStyle = '#16141a'; x.beginPath(); x.arc(300, 500, 130, 0, Math.PI * 2); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.arc(256, 456, 40, 0, Math.PI * 2); x.fill();
    x.fillRect(270, 350, 60, 40); x.strokeStyle = '#8a6a3a'; x.lineWidth = 9; x.beginPath(); x.moveTo(300, 352); x.quadraticCurveTo(330, 300, 380, 318); x.stroke();
    x.fillStyle = '#ffcf3a'; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; x.beginPath(); x.moveTo(384, 316); x.lineTo(384 + Math.cos(a) * 34, 316 + Math.sin(a) * 34); x.lineTo(384 + Math.cos(a + .3) * 14, 316 + Math.sin(a + .3) * 14); x.fill(); }
    x.fillStyle = 'rgba(40,36,30,.5)'; for (let i = 0; i < 4; i++) x.fillRect(40, 660 + i * 22, 520 - (i % 2) * 120, 9); return c; })();
  const news = cardFlat(newsC, .62, .78, v(0, 0, 0), scene); news.geometry.translate(0, -.39, 0);
  // the cart: a flat wagon with two barrels, pulled by the cart horse
  const wagon = new THREE.Group(); scene.add(wagon);
  { box(1.5, .3, 2.8, woodM, 0, .95, 0, wagon); for (const s of [-1, 1]) box(.08, .38, 2.8, woodM, s * .75, 1.29, 0, wagon); box(1.5, .45, .3, woodM, 0, 1.4, 1.1, wagon);
    const spC = (() => { const c = PP.cv(256, 256), x = c.getContext('2d'); x.fillStyle = '#7a5a3a'; x.beginPath(); x.arc(128, 128, 124, 0, Math.PI * 2); x.fill(); x.fillStyle = '#3a2a1e'; x.beginPath(); x.arc(128, 128, 104, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#8a6a44'; x.lineWidth = 12; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108); x.stroke(); } x.fillStyle = '#5a4a3a'; x.beginPath(); x.arc(128, 128, 22, 0, Math.PI * 2); x.fill(); return c; })();
    const capM = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(spC), transparent: true, alphaTest: .5 }); capM.map.colorSpace = THREE.SRGBColorSpace;
    wagon.userData.wheels = [];
    for (const [wx, wz] of [[-.82, -.95], [.82, -.95], [-.82, 1.0], [.82, 1.0]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .08, 24), [mat('#3a2a1e'), capM, capM]); w.rotation.z = Math.PI / 2; w.position.set(wx, .55, wz); w.castShadow = true; wagon.add(w); wagon.userData.wheels.push(w); }
    for (const s of [-1, 1]) { const sh = box(.06, .06, 1.9, woodM, s * .42, .95, 2.3, wagon); sh.rotation.x = .12; }
    barrel(v(-.35, 1.1, -.6), wagon); barrel(v(.35, 1.1, -.2), wagon); }
  // debris: barrels, planks and hats tossed on the wave
  const plankM = woodM.clone(); plankM.color = new THREE.Color('#8a7a6a'); const debris = [...Array(8)].map((_, i) => { const m = i < 3 ? barrel(v(0, 0, 0), scene) : box(.22, .07, .9 + (i % 3) * .25, plankM, 0, 0, 0, scene); return m; });
  const hats = [...Array(5)].map((_, i) => { const m = card2(600, 300, x => C.drawHat(x, i % 2 ? CAST.worker : CAST.driver), 1).mesh; m.scale.setScalar(.55); scene.add(m); return m; });
  const flyCap = card2(600, 300, x => C.drawHat(x, CAST.worker), 2).mesh; flyCap.scale.setScalar(.55); scene.add(flyCap);
  const floatHat = card2(600, 300, x => C.drawHat(x, CAST.worker2), 2).mesh; floatHat.scale.setScalar(.55); scene.add(floatHat);
  // drips (glossy beads) and the squirt jet, molasses jets from the rivet holes
  const drips = [...Array(10)].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 10), molM); scene.add(m); return m; });
  const jets = [...Array(14)].map(() => { const g = new THREE.CylinderGeometry(.035, .05, 1, 8, 1, true); g.translate(0, -.5, 0); const m = new THREE.Mesh(g, molM); scene.add(m); return m; });
  const puddleM = molM.clone(); puddleM.sheen = 0; puddleM.envMapIntensity = .25; const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 32), puddleM); puddle.rotation.x = -Math.PI / 2; scene.add(puddle);
  // icicles on the barber's awning (melting in the warm day)
  const iceM = new THREE.MeshPhysicalMaterial({ color: '#dff0ff', roughness: .1, transmission: .6, thickness: .2, transparent: true, opacity: .85 });
  const icicles = [...Array(7)].map((_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(.04 + (i % 3) * .015, .3 + (i * 37 % 5) * .08, 8), iceM); m.rotation.x = Math.PI; scene.add(m); return m; });
  const iceDrops = [...Array(7)].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), iceM); scene.add(m); return m; });
  // lanterns for the night rescue
  const mkLantern = () => { const g = new THREE.Group(); const gl = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, .18, 10), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb050', emissiveIntensity: 2.2 })); gl.position.y = -.14; g.add(gl); box(.18, .03, .18, ironM2, 0, -.03, 0, g, false); box(.18, .03, .18, ironM2, 0, -.24, 0, g, false); const li = new THREE.PointLight('#ffb060', 0, 9, 1.6); li.position.y = -.14; g.add(li); g.userData.li = li; return g; };
  const leakKey = new THREE.PointLight('#ffc890', 0, 6, 1.5); leakKey.position.set(8.9, 2.7, -47.3); scene.add(leakKey);   // a soft warm key on the weeping seam, so the gloss reads
  const lant1 = mkLantern(), lant2 = mkLantern(), lant3 = mkLantern(); sailor.handR.add(lant1); sailor2.handL.add(lant2); fireman.handR.add(lant3);
  const glowS = (() => { const c = PP.cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,220,150,1)'); g.addColorStop(.3, 'rgba(255,170,80,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  for (const l of [lant1, lant2, lant3]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowS, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(.9); s.position.y = -.14; l.add(s); }
  // sparks (brakes, rivets)
  const sparkM = new THREE.SpriteMaterial({ map: glowS, color: '#ffb040', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const sparks = [...Array(30)].map(() => { const s = new THREE.Sprite(sparkM); s.scale.setScalar(.12); scene.add(s); return s; });
  // the moon at night
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = PP.cv(256, 256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 30, 128, 128, 128); g.addColorStop(0, 'rgba(240,244,255,1)'); g.addColorStop(.42, 'rgba(230,236,255,1)'); g.addColorStop(.46, 'rgba(160,180,230,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.fillStyle = 'rgba(180,190,215,.5)'; for (const [a, b, r] of [[110, 100, 14], [150, 140, 10], [120, 150, 8]]) { x.beginPath(); x.arc(a, b, r, 0, Math.PI * 2); x.fill(); } return new THREE.CanvasTexture(c); })(), transparent: true, fog: false, depthWrite: false }));
  moon.scale.setScalar(26); scene.add(moon);
  // the crack in the cobbles (today) with a bead of molasses oozing up, and the smell wisps rising from it
  const crackC = (() => { const c = PP.cv(512, 512), x = c.getContext('2d'); x.strokeStyle = '#120c08'; x.lineCap = 'round'; const R = mulberry(9); const seg = (px, py, a, l, w) => { if (l < 12) return; const nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); seg(nx, ny, a + (R() - .5) * .9, l * .78, w * .78); if (R() < .45) seg(nx, ny, a + (R() < .5 ? 1 : -1) * (.6 + R() * .6), l * .55, w * .6); }; seg(256, 256, 0, 70, 12); seg(256, 256, Math.PI, 70, 12); seg(256, 256, 2.2, 40, 8); return c; })();
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(crackC), transparent: true, roughness: 1, depthWrite: false })); crack.material.map.colorSpace = THREE.SRGBColorSpace; crack.rotation.x = -Math.PI / 2; scene.add(crack);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(.06, 20, 14), molM); scene.add(bead);
  const wispC = (() => { const c = PP.cv(128, 512), x = c.getContext('2d'); x.lineCap = 'round'; for (let k = 0; k < 3; k++) { x.strokeStyle = ['rgba(150,90,40,.85)', 'rgba(200,140,70,.7)', 'rgba(120,70,30,.6)'][k]; x.lineWidth = 9 - k * 2; x.beginPath(); for (let y = 500; y > 10; y -= 6) { const xx = 64 + Math.sin(y * .03 + k * 2) * (22 + k * 6); y === 500 ? x.moveTo(xx, y) : x.lineTo(xx, y); } x.stroke(); } return c; })();
  const wispT = new THREE.CanvasTexture(wispC);
  const wisps = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.1, .45), new THREE.MeshBasicMaterial({ map: wispT, transparent: true, depthWrite: false, side: THREE.DoubleSide })); scene.add(m); return m; });

  crate(v(7.75, 0, -42.9), .75); crate(v(6.95, 0, -43.0), .6);   // lunch crates by the yard
  const surgeG = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), surgeB = surgeG.attributes.position.array.slice();
  const surge = new THREE.Mesh(surgeG, molM); surge.castShadow = true; scene.add(surge);
  function surgeSet(t, u) { surge.visible = u > 0; if (u <= 0) return; const p = surgeG.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const x = surgeB[i], y = surgeB[i + 1], z = surgeB[i + 2], n = 1 + .08 * Math.sin(x * 7 + t * 5) * Math.sin(z * 6 - t * 4) + .05 * Math.sin(y * 9 + t * 7); p[i] = x * n; p[i + 1] = y * n; p[i + 2] = z * n; } surgeG.attributes.position.needsUpdate = true; surgeG.computeVertexNormals();
    const rise = ss(0, .35, u), slump = ss(.45, 1, u); surge.position.copy(TANK.position); surge.scale.set(lerp(9, 19, u), lerp(1, 13, rise) * (1 - slump * .75), lerp(9, 19, u)); }
  const handList = [brush, cup1, cup2, sandwich, gavel, lant1, lant2, lant3];
  function hideAll() {
    for (const r of people) { r.rest(); r.root.visible = false; r.root.position.y = 0; }
    horse.root.visible = false; wagon.visible = false; news.visible = false;
    for (const m of [...debris, ...hats, flyCap, floatHat, ...drips, ...jets, puddle, ...icicles, ...iceDrops, ...sparks, moon, crack, bead, ...wisps]) m.visible = false;
    handList.forEach(h => h.visible = false); [lant1, lant2, lant3].forEach(l => l.userData.li.intensity = 0);
    shafts.forEach(s => s.visible = false);
    WAVE.visible = false; dropsSet(0, 0); FLOOD.visible = false; surge.visible = false;
    era(false, true); elReset(); fireKnock(0); tankReset(); patchPlane.userData.reveal && (patchPlane.userData.reveal.value = 1); leak.visible = true;
    TRAIN.position.set(0, 0, -200); STREET.userData.thermo.visible = true;
  }
  const SUBJ = { p: v(0, 0, 0) };
  function cam(pos, tgt, fov, aper = 18, focusP = tgt, maxCoc = 6) {
    SUBJ.p.copy(focusP);
    camera.fov = fov; camera.position.copy(pos); camera.lookAt(tgt); camera.updateProjectionMatrix();
    post.dof.focus = camera.position.distanceTo(focusP); post.dof.aper = aper; post.dof.maxCoc = maxCoc;
  }
  const shake = (t, t0, a = .04, d = 9) => { const k = Math.exp(-Math.max(0, t - t0) * d) * (t >= t0 ? 1 : 0); camera.position.x += Math.sin(t * 90) * a * k; camera.position.y += Math.cos(t * 77) * a * k; };
  const rumble = (t, a) => { camera.position.x += (Math.sin(t * 61) + Math.sin(t * 37)) * a * .5; camera.position.y += (Math.cos(t * 53) + Math.sin(t * 29)) * a * .5; };
  const handheld = (t, a = 1) => { camera.position.x += Math.sin(t * 1.9) * .01 * a; camera.position.y += Math.sin(t * 1.4 + 1) * .008 * a; };
  // put a character on the set, turned to face the camera (paper cards read best square-on), an optional yaw offset
  function put(r, x, y, z, yawOff = 0) { r.root.visible = true; r.root.position.set(x, y, z); r.root.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z) + yawOff; return r; }
  const face = (r, emo, look = [0, 0], t = 0) => r.face({ emo, look, k: twos(t) });
  const rad = r => { r.shL.rotation.z = -.15; r.shR.rotation.z = .15; };
  // the cart horse pulling the wagon along +z (head toward +z); p = stride phase
  function cart(x, z, p, en, t, emo = 'calm') {
    wagon.visible = true; wagon.position.set(x, 0, z); wagon.userData.wheels.forEach(w => w.rotation.x = -p * 2.6);
    horse.root.visible = true; horse.root.position.set(x, 0, z + 2.75); horse.root.rotation.set(0, -Math.PI / 2, 0); horse.gallop(p, en); horse.face({ emo, look: .3 });
    const d = put(driver, x, .95, z + 1.0); d.root.scale.setScalar(.95); face(driver, emo === 'scared' ? 'shock' : 'calm', [.4, 0], t); return d;
  }
  // the wave travelling along heading `hd` (0 = toward +z), its front at (x, z)
  function wave(t, x, z, hd = 0, o = {}) { WAVE.visible = true; WAVE.position.set(x, 0, z); WAVE.rotation.set(0, hd, 0); WAVE.scale.set(o.sx ?? 1, 1, o.sz ?? 1); waveSet(t, o); if (o.drops !== 0) dropsSet(t, o.drops ?? 1, o); }
  function flood(t, x, z, hd, y, amp = .05) { FLOOD.visible = true; FLOOD.position.set(x, 0, z); FLOOD.rotation.set(0, hd, 0); floodSet(t, y, amp); }
  // debris riding on the face of the wave (in the wave's frame)
  const tmpV = new THREE.Vector3();
  function tossDebris(t, n = 8, o = {}) {
    WAVE.updateMatrixWorld();
    debris.slice(0, n).forEach((m, i) => { const ph = (t * (.5 + i * .07) + i * .37) % 1; tmpV.set((i / (n - 1) - .5) * (o.w ?? 16), 1.5 + Math.sin(ph * Math.PI) * 6.5 * (o.h ?? 1), 1.2 + ph * 1.5); tmpV.applyMatrix4(WAVE.matrixWorld); m.visible = true; m.position.copy(tmpV); m.rotation.set(t * (2 + i), t * (1.3 + i * .4), t * (1.7 + i * .2)); });
    hats.forEach((m, i) => { const ph = (t * .8 + i * .21) % 1; tmpV.set((i / 4 - .5) * 10, 3 + ph * 4.5, 2.5 + ph * 2); tmpV.applyMatrix4(WAVE.matrixWorld); m.visible = true; m.position.copy(tmpV); m.rotation.set(t * 3 + i, t * 2, t * 4 + i); });
  }

  // ---------- shot times ----------
  const T = {
    hook: 0, notWater: at('l1', 'and') - .05, molasses: at('l1', 'it', 1) - .05, mol: at('l1', 'molasses'),
    s2: P.l2 - .05, tank2: at('l2', 'a') - .05, held: at('l2', 'held') - .05,
    s3: P.l3 - .05, painted: at('l3', 'the') - .05, notice: at('l3', 'so', 1) - .05,
    s4: P.l4 - .05, eat: at('l4', 'and') - .05,
    s5: P.l5 - .05, jan: at('l5', 'january') - .05, heard: at('l5', 'people') - .05, mg: at('l5', 'machine-gun'),
    s6: P.l6 - .05, popping: at('l6', 'popping') - .05,
    s7: P.l7 - .05, burst: at('l7', 'burst'), high: at('l7', 'a') - .05, roared: at('l7', 'roared') - .05,
    s8: P.l8 - .05, fire: at('l8', 'and') - .05,
    s9: P.l9 - .05, caught: at('l9', 'and') - .05, getOut: at('l9', 'you', 1),
    s10: P.l10 - .05, rescue: at('l10', 'rescuers') - .05,
    s11: P.l11 - .05, bomb: at('l11', 'bomb'), court: at('l11', 'but') - .05, tankW: at('l11', 'tank'), never: at('l11', 'it') - .05, tested: at('l11', 'tested'),
    s13: P.l13 - .05, people: at('l13', 'people') - .05, sniff: at('l13', 'say'), still: at('l13', 'you') - .05, smell: at('l13', 'smell'), out: end('l13') + .3,
  };

  // ---------- 2D inserts drawn on the overlay (paper style) ----------
  const paperBg = (x0, y0, w, h, col, rot = 0) => { ox.save(); ox.translate(x0 + w / 2, y0 + h / 2); ox.rotate(rot); ox.shadowColor = 'rgba(0,0,0,.45)'; ox.shadowBlur = 30; ox.shadowOffsetY = 14; ox.fillStyle = col; ox.fillRect(-w / 2, -h / 2, w, h); ox.shadowColor = 'transparent'; ox.lineWidth = 6; ox.strokeStyle = PP.INK; ox.strokeRect(-w / 2, -h / 2, w, h); ox.restore(); };
  const txt = (s, x, y, fs, col = PP.INK, al = 'center') => { ox.font = `${fs}px "Lilita One"`; ox.textAlign = al; ox.textBaseline = 'middle'; ox.fillStyle = col; ox.fillText(s, x, y); };
  // the goop hits the lens: glossy blobs slap on from the top, run down, the frame goes brown
  function splat(t, t0) {
    const u = t - t0; if (u < 0) return;
    const R = mulberry(77);
    for (let i = 0; i < 26; i++) {
      const bx = R() * SW, delay = R() * .14, r = SW * (.12 + R() * .22), slide = Math.max(0, u - delay) * (60 + R() * 90);
      if (u < delay) continue;
      const k = Math.min(1, (u - delay) / .08), by = -r * .3 + R() * SH * .75 * Math.min(1, (u - delay) * 4) + slide;
      const g = ox.createRadialGradient(bx - r * .3, by - r * .3, r * .05, bx, by, r * k);
      g.addColorStop(0, '#7a3a12'); g.addColorStop(.35, '#4a2008'); g.addColorStop(1, '#260f03');
      ox.fillStyle = g; ox.beginPath(); ox.ellipse(bx, by, r * k, r * k * 1.15, 0, 0, Math.PI * 2); ox.fill();
      ox.fillRect(bx - r * .25 * k, by, r * .5 * k, slide * 1.4 + r * .5);   // the run
      ox.fillStyle = 'rgba(255,230,190,.55)'; ox.beginPath(); ox.ellipse(bx - r * .35, by - r * .45, r * .18 * k, r * .07 * k, -.5, 0, Math.PI * 2); ox.fill();
    }
    const full = ss(t0 + .18, t0 + .4, t);
    if (full > 0) { const g = ox.createLinearGradient(0, 0, SW, SH); g.addColorStop(0, `rgba(70,30,8,${full})`); g.addColorStop(.5, `rgba(40,16,4,${full})`); g.addColorStop(1, `rgba(28,10,2,${full})`); ox.fillStyle = g; ox.fillRect(0, 0, SW, SH);
      ox.fillStyle = `rgba(255,225,180,${.35 * full})`; for (let i = 0; i < 5; i++) { const sx = SW * (.15 + i * .18), sy = SH * .2 + (u * 90 * (1 + i * .3)) % (SH * .6); ox.beginPath(); ox.ellipse(sx, sy, SW * .015, SH * .05, 0, 0, Math.PI * 2); ox.fill(); } }
  }
  // the gauge: a paper cut-away of the tank filling to the brim, the gallon counter rolling up
  function gauge(t) {
    const u = ss(T.held - .05, T.held + .2, t), fill = ss(T.held + .1, T.s3 - .25, t);
    ox.fillStyle = `rgba(10,8,6,${.45 * u})`; ox.fillRect(0, 0, SW, SH);
    ox.save(); ox.translate(SW / 2, SH * .37 + (1 - u) * SH * .4); ox.rotate(-.03 * (1 - u));
    paperBg(-SW * .42, -SH * .22, SW * .84, SH * .44, '#f1e8d0');
    const tw = SW * .52, th = SH * .27, tx = -tw / 2, ty = -SH * .17;
    ox.save(); ox.beginPath(); ox.rect(tx, ty, tw, th); ox.clip();
    const lvl = ty + th * (1 - fill), g = ox.createLinearGradient(0, lvl, 0, ty + th); g.addColorStop(0, '#6a2e0c'); g.addColorStop(1, '#2a1004'); ox.fillStyle = g;
    ox.beginPath(); ox.moveTo(tx, ty + th); for (let px = 0; px <= tw; px += 8) ox.lineTo(tx + px, lvl + Math.sin(px * .03 + t * 8) * 6 * (1 - fill * .6)); ox.lineTo(tx + tw, ty + th); ox.fill();
    ox.fillStyle = 'rgba(255,220,170,.35)'; ox.fillRect(tx + tw * .08, lvl + 10, tw * .05, th * fill * .8);
    ox.restore();
    ox.lineWidth = 8; ox.strokeStyle = PP.INK; ox.strokeRect(tx, ty, tw, th); ox.beginPath(); ox.moveTo(tx - 12, ty); ox.lineTo(0, ty - SH * .035); ox.lineTo(tx + tw + 12, ty); ox.stroke();
    ox.fillStyle = PP.INK; for (let r = 1; r < 6; r++) for (let k = 0; k < 14; k++) { ox.beginPath(); ox.arc(tx + (k + .5) * tw / 14, ty + r * th / 6, 3, 0, Math.PI * 2); ox.fill(); }
    // a tiny man for scale
    ox.fillStyle = PP.INK; const mx = tx + tw + SW * .05, my = ty + th; ox.fillRect(mx - 3, my - SH * .03, 6, SH * .03); ox.beginPath(); ox.arc(mx, my - SH * .034, 8, 0, Math.PI * 2); ox.fill();
    const n = Math.round(2300000 * fill / 1000) * 1000;
    txt(n.toLocaleString('en-US'), 0, SH * .145, SW * .11, '#6a2e0c'); txt('GALLONS', 0, SH * .19, SW * .05, '#6a5a48');
    ox.restore();
  }
  // the blueprint, and NEVER TESTED stamped across it
  function blueprint(t) {
    const u = ss(T.never - .05, T.never + .2, t);
    ox.fillStyle = `rgba(6,8,12,${.55 * u})`; ox.fillRect(0, 0, SW, SH);
    ox.save(); ox.translate(SW / 2, SH * .36 + (1 - u) * SH * .5); ox.rotate(.03 - (1 - u) * .2);
    paperBg(-SW * .42, -SH * .2, SW * .84, SH * .4, '#1e4a8a');
    ox.strokeStyle = 'rgba(220,235,255,.18)'; ox.lineWidth = 2; for (let i = -10; i <= 10; i++) { ox.beginPath(); ox.moveTo(i * SW * .04, -SH * .2); ox.lineTo(i * SW * .04, SH * .2); ox.stroke(); ox.beginPath(); ox.moveTo(-SW * .42, i * SH * .02); ox.lineTo(SW * .42, i * SH * .02); ox.stroke(); }
    ox.strokeStyle = '#e8f0ff'; ox.lineWidth = 5; const tw = SW * .44, th = SH * .2, tx = -tw / 2, ty = -SH * .13; ox.strokeRect(tx, ty, tw, th); ox.beginPath(); ox.moveTo(tx, ty); ox.lineTo(0, ty - SH * .03); ox.lineTo(tx + tw, ty); ox.stroke();
    for (let r = 1; r < 6; r++) { ox.beginPath(); ox.moveTo(tx, ty + r * th / 6); ox.lineTo(tx + tw, ty + r * th / 6); ox.stroke(); }
    ox.lineWidth = 3; ox.beginPath(); ox.moveTo(tx - SW * .05, ty); ox.lineTo(tx - SW * .05, ty + th); ox.moveTo(tx, ty + th + SH * .02); ox.lineTo(tx + tw, ty + th + SH * .02); ox.stroke();
    txt('50 FT', tx - SW * .1, ty + th / 2, SW * .04, '#e8f0ff'); txt('90 FT', 0, ty + th + SH * .04, SW * .04, '#e8f0ff'); txt('MOLASSES TANK · 1915', 0, -SH * .175, SW * .05, '#e8f0ff');
    const st = t - T.tested + .04;
    if (st > 0) { const k = st < .08 ? 2.2 - st / .08 * 1.2 : 1 + .05 * Math.exp(-(st - .08) * 14) * Math.cos((st - .08) * 40); ox.save(); ox.translate(0, SH * .01); ox.rotate(-.14); ox.scale(k, k); ox.globalAlpha = Math.min(1, st / .05) * .94; ox.fillStyle = 'rgba(240,235,225,.15)'; ox.fillRect(-SW * .38, -SH * .06, SW * .76, SH * .12); ox.strokeStyle = '#e8352a'; ox.lineWidth = 13; ox.strokeRect(-SW * .38, -SH * .06, SW * .76, SH * .12); ox.font = `${SW * .1}px "Lilita One"`; ox.textAlign = 'center'; ox.textBaseline = 'middle'; ox.fillStyle = '#e8352a'; ox.fillText('NEVER TESTED', 0, SH * .004); ox.restore(); }
    ox.restore();
  }

  // ---------- the shots ----------
  const TANKP = TANK.position, LEAK = v(SEAM.x - .03, 1.8, SEAM.z - .8);
  function render(t) {
    hideAll(); leakKey.intensity = (t >= T.s3 && t < T.s4) ? 3.2 : 0;
    const tc = twos(t);
    let fade = 1, over = null, lampsOn = 0;
    if (t < T.notWater) {
      // 1. The hook: frame 0, the brown wall of molasses roaring down the street under the el, a dock worker running for his life
      mood('chaos', 'chaos', 0, v(0, 0, -6));
      const zf = -9 + t * 8.5, zc = zf + 13.5 - t * .8;
      cam(v(4.6, 1.15, zc), v(-1.2, 5.4, zf - 3), 58, 12, v(-.8, 1.4, zf + 4.5)); rumble(t, .05); shake(t, 0, .12, 4);
      wave(t, 0, zf, 0, { w: 10.5, h: 1.0 }); tossDebris(t, 8);
      const wz = zf + 4.4 + t * .6; const w = put(worker, -.9, 0, wz, .55); run(w, tc * 9, 1); w.shL.rotation.z = -2.6; w.shR.rotation.z = 2.2; face(w, 'shock', [-.6, 0], t);
      const e = put(extras[0], 2.3, 0, wz + 2.2, .5); run(e, tc * 9 + 1.5, 1); face(e, 'scared', [-.5, 0], t);
      const e2 = put(extras[2], -3.6, 0, zf + 2.2, .5); run(e2, tc * 9 + .7, 1); face(e2, 'shock', [-.5, 0], t);
    } else if (t < T.molasses) {
      // 1b. "and it wasn't water": low under the curl, the crest hangs over him in slow motion, droplets suspended against the sky
      mood('chaos', 'chaos', 0, v(0, 0, 4));
      const u = (t - T.notWater), ts = 2.0 + u * .25, zf = 3 + u * 1.2;
      cam(v(3.0, .6, zf + 9.0), v(-.6, 4.4, zf + 1.6), 58, 14, v(-.3, 1.4, zf + 3.6)); rumble(t, .02);
      wave(ts, 0, zf, 0, { w: 10.5, h: 1.0 }); tossDebris(ts, 8);
      const w = put(worker, -.4, 0, zf + 3.4, .5); run(w, 1.2 + u * 2, .9); w.shL.rotation.z = -2.8; w.shR.rotation.z = 2.4; w.bodyG.rotation.z = .12; face(w, 'shock', [-.8, -.6], t);
    } else if (t < T.s2) {
      // 1c. "It was molasses": it crashes over the camera. Splat. The lens goes brown.
      mood('chaos', 'chaos', 0, v(0, 0, 4));
      const u = t - T.molasses, zf = 5 + u * 6;
      cam(v(1.6, 1.3, zf + 5.0 - u * 1.5), v(0, 3.8, zf), 52, 14, v(0, 3, zf)); rumble(t, .06); shake(t, T.mol, .15, 5);
      wave(2.3 + u, 0, zf, 0, { w: 10.5, h: 1.0 + u * .1 }); tossDebris(2.3 + u, 8);
      over = tt => splat(tt, T.mol - .02);
    } else if (t < T.tank2) {
      // 2. Boston, 1919: a calm winter noon on Commercial Street. The el train rumbles in, a cart plods, the great tank stands in the yard
      mood('winter', 'winter', 0, v(2, 0, -24));
      const u = ss(T.s2, T.tank2, t);
      cam(v(lerp(6.5, 6.0, u), lerp(16, 14.5, u), lerp(16, 11, u)), v(lerp(12, 13, u), 5.5, -44), 50, 30, v(10, 3, -30), 2);
      TRAIN.position.z = -38 + (t - T.s2) * 9;
      cart(-3.2, -6 + (t - T.s2) * 1.4, (t - T.s2) * 1.2, .3, t);
      [[-7.9, -2, 1], [-7.6, 4, -1], [7.9, -10, 1], [8.1, 1, -1]].forEach(([x, z, d], i) => { const e = put(extras[i], x, .14, z + d * (t - T.s2) * 1.1); walk(e, tc * 6 + i, .8); face(e, 'calm', [0, 0], t); });
    } else if (t < T.held) {
      // 2b. A giant tank by the harbor: low at its foot, tilting up the riveted brown wall to the sky, a tiny worker for scale
      mood('winter', 'winter', 0, v(14, 0, -46));
      const u = ss(T.tank2, T.held, t);
      cam(v(8.4, 1.0, -37.2), v(lerp(11, 15, u), lerp(3, 13.5, u), lerp(-46, -50, u)), 52, 30, v(10.5, 6, -48), 2);
      const w = put(worker, 9.6, 0, -45.6); walk(w, tc * 6, .7); face(w, 'curious', [.6, -.6], t);
    } else if (t < T.s3) {
      // 2c. held 2 million gallons: the tank from the street, and the paper cut-away filling to the brim as the counter rolls
      mood('winter', 'winter', 0, v(14, 0, -46));
      const u = ss(T.held, T.s3, t);
      cam(v(lerp(-2, -1, u), 2.4, lerp(-20, -22, u)), v(18, 8, -48), 48, 30, v(18, 7, -48), 2);
      over = gauge;
    } else if (t < T.painted) {
      // 3. It leaked so badly: the seams weep; glossy streaks run down the brown steel and drip into a puddle
      mood('winter', 'winter', 0, SEAM);
      const u = ss(T.s3, T.painted, t);
      patchPlane.userData.reveal.value = 0;
      cam(v(lerp(8.3, 8.6, u), lerp(1.9, 1.6, u), lerp(-46.6, -47.1, u)), v(10.4, lerp(2.1, 1.4, u), -48.7), 42, 20, LEAK);
      drips.forEach((d, i) => { const k = ((t * .9 + i * .29) % 1); d.visible = true; d.position.set(SEAM.x - .06, 1.65 - k * k * 1.65, SEAM.z - .7 - (i % 3) * .12); d.scale.set(1, 1 + k * 1.6, 1); });
      puddle.visible = true; puddle.position.set(SEAM.x - .45, .01, SEAM.z - .8); puddle.scale.set(.6, .45, 1);
    } else if (t < T.notice) {
      // 3b. the company painted it brown: the company man slaps brown paint over the leak, stroke by stroke
      mood('winter', 'winter', 0, SEAM);
      const u = ss(T.painted, T.notice, t);
      patchPlane.userData.reveal.value = ss(T.painted + .15, T.notice - .2, t);
      cam(v(6.8, 1.5, -45.1), v(9.95, 1.62, -48.2), 44, 18, v(9.8, 1.5, -47.8));
      const b = put(boss, 9.75, 0, -47.75); brush.visible = true;
      const st = Math.sin((t - T.painted) * 9); b.shL.rotation.z = -2.0 - st * .35; b.shR.rotation.z = .3; b.bodyG.rotation.z = st * .03; b.headG.rotation.z = .12; face(b, 'proud', [-.6, -.2], t);
      puddle.visible = true; puddle.position.set(SEAM.x - .45, .01, SEAM.z - .8); puddle.scale.set(.6, .45, 1);
    } else if (t < T.s4) {
      // 3c. so nobody would notice: he turns to us, whistling, all innocence... and a fresh leak squirts him in the ear
      mood('winter', 'winter', 0, SEAM);
      const u = ss(T.notice, T.s4, t), sq = T.notice + .55;
      cam(v(lerp(7.1, 7.4, u), 1.45, lerp(-45.2, -45.6, u)), v(9.8, 1.45, -47.9), 40, 18, v(9.8, 1.5, -47.8));
      const b = put(boss, 9.75, 0, -47.75); brush.visible = true; b.shL.rotation.z = -.4; b.shR.rotation.z = .3;
      if (t < sq) { face(b, 'smug', [.2, .2], t); b.headG.rotation.z = Math.sin(t * 6) * .04; }
      else { const k = ss(sq, sq + .1, t); face(b, 'shock', [-.6, 0], t); b.bodyG.rotation.z = -.08 * k; b.headG.rotation.z = -.15 * k; b.shR.rotation.z = 1.2 * k; }
      if (t > sq - .05) jets.slice(0, 1).forEach(j => { const k = ss(sq - .05, sq + .1, t); j.visible = true; j.position.set(SEAM.x - .05, 1.75, SEAM.z + .15); j.rotation.set(0, 0, Math.PI / 2 - .25); j.scale.set(1, .4 + k * .5, 1); });
      if (t > sq) drips.slice(0, 5).forEach((d, i) => { const k = ((t - sq) * 3 + i * .2) % 1; d.visible = true; d.position.set(SEAM.x - .3 - k * .8, 1.7 - k * k * .4, SEAM.z + .15 + Math.sin(i) * .05); });
    } else if (t < T.eat) {
      // 4. Kids would scoop up the drips: two kids under the tank, tin cups held high under a weeping seam
      mood('winter', 'winter', 0, SEAM);
      const u = ss(T.s4, T.eat, t);
      cam(v(7.2, 1.0, lerp(-46.4, -46.8, u)), v(10.0, 1.05, -49.7), 48, 18, v(9.7, 1.0, -49.7));
      const k1 = put(kid1, 9.7, 0, -49.3); k1.root.scale.setScalar(.72); k1.headG.scale.setScalar(1.18); cup1.visible = true; k1.shR.rotation.z = 2.7 + Math.sin(t * 5) * .05; k1.shL.rotation.z = -.3; face(k1, 'happy', [.3, -.8], t);
      const k2 = put(kid2, 9.55, 0, -50.25); k2.root.scale.setScalar(.7); k2.headG.scale.setScalar(1.2); cup2.visible = true; k2.shR.rotation.z = 2.6; k2.shL.rotation.z = -.2; face(k2, 'giddy', [.2, -.8], t);
      cup1.userData.fill.position.y = -.05 + ss(T.s4, T.eat, t) * .045; cup2.userData.fill.position.y = -.05 + ss(T.s4, T.eat, t) * .04;
      drips.forEach((d, i) => { const k = ((t * 1.1 + i * .23) % 1), z0 = i % 2 ? -49.4 : -50.35; d.visible = true; d.position.set(SEAM.x - .55 - (i % 2) * .05, 3.7 - k * k * 2.2, z0); d.scale.set(1, 1.4, 1); });
    } else if (t < T.s5) {
      // 4b. and eat them like candy: a sticky grin, a lick... and above them the great wall creaks
      mood('winter', 'winter', 0, SEAM);
      const u = ss(T.eat, T.s5, t);
      cam(v(7.75, lerp(.95, 1.1, u), -47.9), v(lerp(9.8, 10.8, u), lerp(.95, 4.2, ss(T.eat + .5, T.s5, t)), -49.4), 44, 16, v(9.7, 1.0, -49.3));
      const k1 = put(kid1, 9.7, 0, -49.3); k1.root.scale.setScalar(.72); k1.headG.scale.setScalar(1.18); cup1.visible = true; k1.shR.rotation.z = 1.9 + Math.sin(t * 9) * .12; k1.headG.rotation.z = -.1; face(k1, 'giddy', [.4, .3], t);
      const k2 = put(kid2, 9.5, 0, -50.2); k2.root.scale.setScalar(.7); k2.headG.scale.setScalar(1.2); cup2.visible = true; k2.shR.rotation.z = 2.0; face(k2, 'happy', [-.4, .2], t);
      cup1.userData.fill.position.y = 0; cup2.userData.fill.position.y = -.01;
      if (t > T.eat + .6) shake(t, T.eat + .6, .015, 3);
    } else if (t < T.jan) {
      // 5. Then, one strangely warm January day: the barber's thermometer shoots up; the icicles over it melt and drip
      mood('winter', 'warm', ss(T.s5, T.jan, t), v(-8, 0, 1));
      const u = ss(T.s5, T.jan, t);
      thermo(lerp(2, 40, ss(T.s5 + .2, T.jan - .1, t)));
      cam(v(-7.6, lerp(1.8, 1.85, u), lerp(2.9, 2.6, u)), v(-9.2, 1.85, 1.2), 40, 16, v(-9.17, 1.8, 1.2));
      icicles.forEach((m, i) => { m.visible = true; const l = 1 - u * .45; m.scale.set(1, l, 1); m.position.set(-9.05, 2.95 - .2 * l, .75 + i * .14); });
      iceDrops.forEach((d, i) => { const k = ((t * 1.4 + i * .31) % 1); d.visible = u > .2; d.position.set(-9.05, 2.7 - k * k * 2.2, .75 + i * .14); });
    } else if (t < T.heard) {
      // 5b. lunch on the crates by the yard: coats open, caps off, faces turned up to the sun
      mood('warm', 'warm', 0, v(8, 0, -44));
      const u = ss(T.jan, T.heard, t);
      cam(v(lerp(9.2, 9.0, u), 1.5, lerp(-37.9, -38.4, u)), v(8.1, 1.45, -43.6), 46, 20, v(8, 1.2, -43.4));
      thermo(40);
      const w = put(worker, 7.7, .38, -43.2); sandwich.visible = true; w.shR.rotation.z = 1.6 + Math.sin(t * 4) * .1; w.shL.rotation.z = -.3; face(w, 'happy', [-.2, -.3], t); w.hipL.rotation.z = .2; w.hipR.rotation.z = -.2;
      const w2 = put(worker2, 8.9, 0, -44.0); w2.hat.visible = false; w2.shR.rotation.z = 2.3 + Math.sin(t * 14) * .25; w2.shL.rotation.z = -.4; face(w2, 'exhausted', [0, -.6], t);
      const e = put(extras[1], 6.6, 0, -44.6); e.shL.rotation.z = -.2; e.shR.rotation.z = .25; face(e, 'calm', [.3, -.5], t);
    } else if (t < T.s6) {
      // 5c. ...people heard a sound like machine-gun fire: everyone freezes mid-bite and snaps round toward the tank
      mood('warm', 'warm', 0, v(8, 0, -44));
      const u = ss(T.heard, T.s6, t), snap = T.mg - .05;
      cam(v(lerp(9.0, 8.7, u), 1.5, lerp(-38.4, -39.8, u)), v(8.1, 1.45, -43.6), 42, 20, v(8.2, 1.4, -43.6));
      const k = ss(snap, snap + .12, t);
      const w = put(worker, 7.7, .38, -43.2, -.35 * k); sandwich.visible = true; w.shR.rotation.z = lerp(1.6, 1.1, k); face(w, k > .5 ? 'shock' : 'happy', k > .5 ? [.8, -.4] : [-.2, -.3], t);
      const w2 = put(worker2, 8.9, 0, -44.0, -.4 * k); w2.hat.visible = false; w2.shR.rotation.z = lerp(2.3, .4, k); face(w2, k > .5 ? 'scared' : 'exhausted', k > .5 ? [.9, -.3] : [0, -.6], t);
      const e = put(extras[1], 6.6, 0, -44.6, -.3 * k); face(e, k > .5 ? 'shock' : 'calm', [.9, -.3], t); e.shL.rotation.z = -.2 - k * .8; e.shR.rotation.z = .25 + k * .8;
      if (t > snap) shake(t, snap, .02, 2);
    } else if (t < T.popping) {
      // 6. It was the rivets: along the seam they shoot out one after another, straight at us, molasses spurting from every hole
      mood('warm', 'warm', 0, SEAM);
      const u = ss(T.s6, T.popping, t);
      cam(v(lerp(8.4, 8.2, u), lerp(2.1, 2.5, u), -46.3), v(10.5, lerp(2.4, 3.6, u), -48), 42, 20, v(10.5, 2.6, -48));
      shake(t, T.s6, .03, 1);
      RIVETS.forEach(r => { const tp = T.s6 + .05 + r.i * .028 + (r.base.z > SEAM.z ? .012 : 0), a = t - tp; if (a > 0) { r.m.position.set(r.base.x - a * 18, r.base.y + a * 2 - a * a * 4.9, r.base.z + (r.base.z - SEAM.z) * a * 22); r.m.rotation.set(a * 30, a * 20, 0); if (a > .5) r.m.visible = false; } });
      jets.forEach((j, i) => { const yy = .7 + i * .3, tp = T.s6 + .05 + ((yy - .5) / .17) * .028, a = t - tp; if (a > 0) { j.visible = true; j.position.set(SEAM.x - .02, yy, SEAM.z + (i % 2 ? .13 : -.13)); j.rotation.set(0, 0, Math.PI / 2 - .35 - Math.min(.5, a * .4)); j.scale.set(1, Math.min(1.6, a * 6), 1); } });
      sparks.forEach((s, i) => { const r = RIVETS[i * 2 + 1], a = t - (T.s6 + .05 + r.i * .028); if (a > 0 && a < .12) { s.visible = true; s.position.set(SEAM.x - .1 - a * 3, r.base.y, r.base.z); s.scale.setScalar(.25 * (1 - a / .12)); } });
    } else if (t < T.s7) {
      // 6b. popping out of the tank: one zings past the worker and takes his cap clean off
      mood('warm', 'warm', 0, v(8, 0, -44));
      const u = ss(T.popping, T.s7, t), hit = T.popping + .35;
      cam(v(lerp(9.5, 9.3, u), 1.55, lerp(-40.2, -40.6, u)), v(7.9, 1.6, -43.3), 42, 18, v(7.8, 1.6, -43.3));
      const w = put(worker, 7.75, .38, -43.2, .2); sandwich.visible = t < hit; face(w, t < hit ? 'scared' : 'shock', [.7, -.5], t); w.shL.rotation.z = -.4; w.shR.rotation.z = t < hit ? 1.0 : 2.7;
      if (t > hit) { w.hat.visible = false; const a = t - hit; flyCap.visible = true; flyCap.position.set(7.7 - a * 3.5, 2.05 + a * 2.2 - a * a * 6, -43.0 + a * 1.2); flyCap.rotation.set(a * 6, a * 9, a * 12); }
      sparks.slice(0, 6).forEach((s, i) => { const a = t - hit + i * .03; if (a > -.25 && a < .1) { s.visible = true; s.position.set(9.5 - (a + .25) * 12, 2.1, -43.6 + (a + .25) * 1.5); s.scale.setScalar(.16); } });
    } else if (t < T.high) {
      // 7. The tank burst! The panels peel open like a flower, the roof lifts and drops in, a brown mountain heaves out
      mood('chaos', 'chaos', 0, v(10, 0, -40));
      const u = ss(T.burst - .05, T.high + .4, t);
      tankBurst(u); surgeSet(t, ss(T.burst, T.high + .6, t));
      cam(v(-5.2, 7.6 + u * .3, -15.5 + u * .5), v(21, 8.4, -48), 46, 30, v(20, 6, -48), 2); shake(t, T.burst, .2, 3); rumble(t, .03 * u);
      if (u > .3) wave(t, 24 - 13.5 - (u - .3) * 9, -48, -Math.PI / 2, { w: 15, h: (u - .3) * 1.4, len: .25, drops: u });
      const e = put(extras[3], 11.5 - (t - T.s7) * 2.2, 0, -33.5 + (t - T.s7) * 1.2, 0); run(e, tc * 9, 1); face(e, 'shock', [.7, -.3], t); e.shL.rotation.z = -2.6; e.shR.rotation.z = 2.6;
    } else if (t < T.roared) {
      // 7b. A wave of molasses, 25 feet high: it rears up over the yard, higher than the elevated railway, and comes on
      mood('chaos', 'chaos', 0, v(4, 0, -44));
      const u = ss(T.high, T.roared, t);
      tankBurst(1);
      const zw = -44 + u * 9;
      cam(v(8.2, 1.3, lerp(-25.5, -25.0, u)), v(8.8, lerp(5.2, 5.8, u), -40), 58, 26, v(10, 4, zw)); rumble(t, .05);
      wave(t, 11, zw, .12, { w: 12, h: 1.05 }); tossDebris(t, 6, { w: 14 });
      TRAIN.position.z = -62 + (t - T.high) * 4;
      [[6.6, -34.6, 0], [11.2, -35.4, 3], [9.0, -33.2, 5]].forEach(([x, z, i], k) => { const e = put(extras[i], x, 0, z + (t - T.high) * 2.4, .45); run(e, tc * 9 + k, 1); face(e, 'shock', [.8, -.4], t); e.shL.rotation.z = -2.5; e.shR.rotation.z = 2.4; });
    } else if (t < T.s8) {
      // 7c. ...roared down the street at 35 miles an hour: looking down from the el, the cart and the crowd flee, the wave chewing up the street behind
      mood('chaos', 'chaos', 0, v(0, 0, 0));
      const tt = t - T.roared, zf = -16 + tt * 10.5;
      cam(v(-4.2, 5.2, zf + 16.5), v(.8, 1.4, zf + 3), 50, 24, v(.5, 1.4, zf + 7)); rumble(t, .06);
      wave(t, 0, zf, 0, { w: 10.5, h: 1.0 }); tossDebris(t, 8);
      cart(2.9, zf + 4.8 + tt * .5, tt * 2.4, 1, t, 'scared'); driver.shR.rotation.z = 2.4; driver.shL.rotation.z = -2.4;
      [[-1.2, 6.5, 0], [-4.0, 4.8, 2], [.9, 10.4, 4]].forEach(([x, dz, i], k) => { const e = put(extras[i], x, 0, zf + dz + tt * .3, .4); run(e, tc * 10 + k * 1.3, 1); face(e, 'scared', [-.4, -.3], t); e.shL.rotation.z = -2.6; e.shR.rotation.z = 2.5; });
      const w = put(worker, -2.3, 0, zf + 8.6 + tt * .2, .4); run(w, tc * 10 + .6, 1); face(w, 'shock', [-.5, -.3], t);
    } else if (t < T.fire) {
      // 8. It bent the steel of the elevated railway: the wave slams the columns, the deck sags, the train screeches to a stop at the edge
      mood('chaos', 'chaos', 0, v(3, 0, -30));
      const u = ss(T.s8, T.fire, t), hitT = T.s8 + .6, b = ss(hitT, hitT + 1.1, t);
      tankBurst(1);
      elBend(-28.5, b);
      const brake = ss(T.s8, hitT + .9, t); TRAIN.position.z = lerp(-58, -44, 1 - (1 - brake) * (1 - brake));
      cam(v(-6.2, lerp(8.8, 8.4, u), -11.5), v(4, 6.0, -34), 50, 30, v(4, 6.5, -34)); rumble(t, .04); shake(t, hitT, .1, 4);
      wave(t, 13 - (t - T.s8) * 6.5, -34, -Math.PI / 2, { w: 15, h: 1.0 }); tossDebris(t, 5, { w: 12 });
      sparks.forEach((s, i) => { if (brake > .05 && brake < .97) { const k = ((t * 6 + i * .37) % 1); s.visible = true; s.position.set(4 + (i % 2 ? 1.1 : -1.1), EL_Y + 1.3 - k * .9 + (TRAIN.position.z > -45 ? 0 : 0), TRAIN.position.z + 6.4 + k * .6); s.scale.setScalar(.14 * (1 - k)); } });
    } else if (t < T.s9) {
      // 8b. ...and knocked a firehouse off its foundations: Engine 31 heaves backwards, the bell swinging, the fireman clinging to the door
      mood('chaos', 'chaos', 0, v(-8, 0, -19));
      const u = ss(T.fire, T.s9, t), xf = 4 - (t - T.fire) * 9, k = ss(-6.5, -13, xf);
      fireKnock(k); elBend(-28.5, 1); tankBurst(1);
      cam(v(lerp(-3.4, -3.0, u), lerp(7.2, 7.5, u), lerp(-4.0, -3.4, u)), v(-10.4, 3.4, -19.5), 52, 26, v(-9.5, 4, -19)); rumble(t, .05); shake(t, T.fire + 1.45, .14, 4);
      wave(t, xf, -22.5, -Math.PI / 2, { w: 8.5, h: .75 }); tossDebris(t, 5, { w: 8, h: .7 });
      const f = put(fireman, -8.7 - k * 4.4, .14 + Math.sin(k * Math.PI) * 1.6, -15.6, 0); f.root.rotation.z = k * 1.1; face(f, k > .1 ? 'shock' : 'scared', [.8, -.2], t); f.shL.rotation.z = -2.7; f.shR.rotation.z = 1.4 + Math.sin(t * 20) * .1;
    } else if (t < T.caught) {
      // 9. You couldn't outrun it: the world drains of colour; a man runs, slow, the brown wall gaining
      mood('chaos', 'hush', ss(T.s9, T.s9 + .8, t), v(-2, 0, 10));
      const tt = (t - T.s9) * .45, zr = 6 + tt * 3, zf = zr - 7.5 + tt * 2.4;
      cam(v(-7.4, 1.5, zr + .3), v(-1.6, 2.0, zr - .5), 50, 18, v(-2, 1.4, zr)); handheld(t, 2);
      wave(10 + tt, 0, zf, 0, { w: 10.5, h: 1.0 }); tossDebris(10 + tt, 4);
      const w = put(worker2, -2, 0, zr); run(w, tt * 6, 1); w.shL.rotation.z = -2.2; w.shR.rotation.z = 2.0; face(w, 'scared', [-.8, -.2], t);
    } else if (t < T.s10) {
      // 9b. And once it caught you... you couldn't get out: stuck to the chest, straining, sinking; on "out" only his hands and hat remain above it
      mood('hush', 'hush', 0, v(-2, 0, 10));
      const u = ss(T.caught, T.s10, t), sink = ss(T.getOut - .2, T.getOut + .6, t);
      flood(t, 0, 40, 0, .55, .03);
      cam(v(lerp(-5.6, -5.0, u), lerp(1.2, .95, sink), 11.4), v(-2, lerp(1.0, .7, sink), 10), 40, 16, v(-2, 1.0, 10)); handheld(t, 1.5);
      const w = put(worker2, -2, lerp(-.25, -.92, sink), 10); w.hat.visible = sink < .55; const pull = Math.sin(t * 3.2);
      w.shL.rotation.z = -2.5 - pull * .3; w.shR.rotation.z = 2.5 - pull * .3; w.bodyG.rotation.z = pull * .06; face(w, sink > .3 ? 'shock' : 'scared', [0, -.8], t);
      if (sink > .5) { floatHat.visible = true; floatHat.position.set(-1.45, .58, 10.3); floatHat.rotation.set(-1.45, 0, .3 + Math.sin(t) * .1); }
    } else if (t < T.rescue) {
      // 10. By nightfall it turned cold and thick, like glue: the street at night, one glossy brown sheet, the el bent, lanterns
      mood('night', 'night', 0, v(0, 0, -10)); lampsOn = 1;
      const u = ss(T.s10, T.rescue, t);
      elBend(-28.5, 1); fireKnock(1); tankBurst(1);
      flood(t * .2, 0, 40, 0, .55, .015);
      cam(v(lerp(-1.0, -1.4, u), lerp(1.25, 1.55, u), lerp(9.6, 8.8, u)), v(.6, lerp(1.1, 1.6, u), -8), 46, 22, v(0, .8, 4), 4);
      moon.visible = true; moon.position.set(camera.position.x + 22, camera.position.y + 48, camera.position.z - 150);
      cart(-2.8, -3, 0, 0, t, 'sad'); horse.root.position.y = -.35; wagon.position.y = -.3; wagon.rotation.z = .1; driver.root.visible = false;
      debris.slice(0, 5).forEach((m, i) => { m.visible = true; m.position.set([-4, 3, 1.5, -1, 5][i], .6 + Math.sin(t + i) * .01, [-8, -14, 4, -18, -2][i]); m.rotation.set(.2 * i, i, Math.PI / 2 * (i % 2)); });
      hats.slice(0, 3).forEach((m, i) => { m.visible = true; m.position.set([-.6, 1.6, 3.6][i], .57, [6.4, 2.2, -4][i]); m.rotation.set(-1.5, 0, i); });
      const s1 = put(sailor, -.4, -.15, 3.3); lant1.visible = true; lant1.userData.li.intensity = 5; s1.shR.rotation.z = 2.1; face(s1, 'worried', [-.3, -.4], t);
      const s2 = put(sailor2, -1.5, -.1, -.6); lant2.visible = true; lant2.userData.li.intensity = 5; s2.shL.rotation.z = -2.1; face(s2, 'sad', [.2, -.4], t);
    } else if (t < T.s11) {
      // 10b. Rescuers waded in waist-deep: sailors and a fireman pushing through it, lanterns swinging, every step a struggle
      mood('night', 'night', 0, v(0, 0, 4)); lampsOn = 1;
      const u = ss(T.rescue, T.s11, t), tt = t - T.rescue;
      elBend(-28.5, 1); fireKnock(1); tankBurst(1);
      flood(t * .3, 0, 40, 0, .55, .02);
      cam(v(lerp(2.3, 2.0, u), 1.3, lerp(11.2, 10.4, u)), v(-.2, 1.15, 4.4), 46, 18, v(0, 1.2, 5.2));
      moon.visible = true; moon.position.set(camera.position.x - 40, camera.position.y + 70, camera.position.z - 160);
      [[sailor, .7, 5.6, lant1, 'shR', 2.2], [sailor2, -1.2, 4.4, lant2, 'shL', -2.2], [fireman, 1.9, 3.2, lant3, 'shR', 2.3]].forEach(([r, x, z, l, sh, a], i) => {
        const pz = z + tt * .35, ph = tc * 2.2 + i; const c = put(r, x, -.02 + Math.sin(ph * 2) * .02, pz);
        walk(c, ph, .25); c.bodyG.rotation.z = Math.sin(ph) * .08; c[sh].rotation.z = a + Math.sin(ph * 1.3) * .12; l.visible = true; l.userData.li.intensity = 6; face(c, i === 2 ? 'exhausted' : 'worried', [0, -.3], t); if (sh === 'shR') c.shL.rotation.z = -.6 - Math.sin(ph) * .2; else c.shR.rotation.z = .6 + Math.sin(ph) * .2;
      });
    } else if (t < T.court) {
      // 11. The company blamed a bomb: in court the company man waves the newspaper. ANARCHIST BOMB!
      mood('court', 'court', 0, COURT); lampsOn = 1; shafts.forEach(s => s.visible = true);
      const u = ss(T.s11, T.court, t), up = ss(T.bomb - .4, T.bomb - .1, t);
      cam(COURT.clone().add(v(lerp(-.3, -.6, u), 1.55, lerp(3.0, 2.6, u))), COURT.clone().add(v(-1.5, 1.45, -.6)), 40, 16, COURT.clone().add(v(-1.5, 1.5, -.5)));
      const b = put(boss, COURT.x - 1.6, 0, COURT.z - .6); b.shL.rotation.z = -lerp(.3, 2.3, up); b.shR.rotation.z = lerp(.3, 2.3, up); face(b, 'angry', [.3, 0], t); b.bodyG.rotation.z = Math.sin(t * 7) * .02 * up;
      news.visible = true; news.position.copy(b.root.position).add(v(0, lerp(1.0, 2.15, up), .12)); news.rotation.set(0, b.root.rotation.y, Math.sin(t * 7) * .04 * up); news.scale.setScalar(lerp(.6, 1, up));
      const j = put(judge, COURT.x + .1, .55, COURT.z - 2.9); face(j, 'puzzled', [-.5, 0], t);
    } else if (t < T.never) {
      // 11b. But the court blamed the tank: the judge's gavel comes down. BANG.
      mood('court', 'court', 0, COURT); lampsOn = 1; shafts.forEach(s => s.visible = true);
      const u = ss(T.court, T.never, t), bang = T.tankW - .03;
      cam(COURT.clone().add(v(lerp(.5, .35, u), lerp(1.95, 2.0, u), lerp(1.9, 1.5, u))), COURT.clone().add(v(0, 2.05, -2.9)), 46, 18, COURT.clone().add(v(0, 2.0, -2.9)));
      const j = put(judge, COURT.x + .05, .55, COURT.z - 2.9); gavel.visible = true;
      const lift = t < bang ? ss(T.court, bang - .12, t) : 1 - ss(bang, bang + .06, t) + ss(bang + .3, bang + .7, t) * .3;
      j.shR.rotation.z = lerp(.6, 2.6, lift); face(j, t < bang ? 'fume' : 'angry', [0, 0], t); shake(t, bang, .07, 9);
    } else if (t < T.s13) {
      // 11c. ...it was never even tested: the tank's blueprint, NEVER TESTED stamped across it
      mood('court', 'court', 0, COURT); lampsOn = 1;
      cam(COURT.clone().add(v(.3, 1.9, 1.3)), COURT.clone().add(v(0, 1.9, -2.9)), 40, 18, COURT.clone().add(v(0, 2.0, -2.9)));
      const j = put(judge, COURT.x + .05, .55, COURT.z - 2.9); gavel.visible = true; j.shR.rotation.z = .8; face(j, 'fume', [0, 0], t);
      over = blueprint;
    } else if (t < T.people) {
      // 13. And on hot summer days: the same street, today. Trees, a cafe umbrella, a man fanning himself with his boater
      mood('summer', 'summer', 0, v(-7, 0, 2)); era(true);
      const u = ss(T.s13, T.people, t);
      cam(v(lerp(-3.4, -3.8, u), 1.6, lerp(7.4, 6.6, u)), v(-7.7, 1.55, 1.8), 42, 20, v(-7.6, 1.5, 2));
      const s = put(sniffer, -7.6, .14, 2); s.hat.visible = false; s.shR.rotation.z = 2.2 + Math.sin(t * 13) * .3; s.shL.rotation.z = -.2; face(s, 'exhausted', [0, -.3], t);
      [[-8.0, -4, 0], [-7.8, -9, 5]].forEach(([x, z, i]) => { const e = put(extras[i], x, .14, z + (t - T.s13) * 1.1); walk(e, tc * 6 + i, .7); face(e, 'calm', [0, 0], t); });
    } else if (t < T.still) {
      // 13b. people in Boston say...: he stops. Sniffs. Sniffs again. Something sweet on the air.
      mood('summer', 'summer', 0, v(-7, 0, 2)); era(true);
      const u = ss(T.people, T.still, t);
      cam(v(lerp(-6.2, -6.4, u), 1.7, lerp(3.9, 3.6, u)), v(-7.6, 1.62, 2), 36, 18, v(-7.6, 1.65, 2));
      const s = put(sniffer, -7.6, .14, 2); s.hat.visible = false; const sn = Math.max(0, Math.sin((t - T.people) * 9)); s.headG.rotation.z = .05; s.headG.position.y = 1.075 + sn * .015; s.shL.rotation.z = -.15; s.shR.rotation.z = .15; face(s, t < T.sniff ? 'curious' : 'puzzled', [-.4, -.5], t);
      wisps.forEach((m, i) => { const k = ((t * .5 + i * .33) % 1); m.visible = true; m.position.set(-7.95 + i * .05, 1.05 + k * .55, 2.15 + i * .03); m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z); m.material.opacity = Math.sin(k * Math.PI) * .7; });
    } else {
      // 13c. ...you can still smell it: down to a crack in the cobbles, where a bead of molasses oozes up and glistens. Hard cut.
      mood('summer', 'summer', 0, v(-6.5, 0, 3)); era(true);
      const u = ss(T.still, T.smell + .4, t);
      cam(v(-5.4, lerp(1.7, .75, u), lerp(4.4, 4.0, u)), v(lerp(-7.4, -6.3, u), lerp(1.6, .05, u), lerp(2.0, 2.9, u)), 38, 20, v(-6.3, .05, 2.9));
      const s = put(sniffer, -7.6, .14, 2); s.hat.visible = false; face(s, 'shock', [.3, .8], t); s.shL.rotation.z = -.2; s.shR.rotation.z = .2;
      crack.visible = true; crack.position.set(-6.3, .006, 2.9);
      const b = ss(T.still + .2, T.smell + .3, t); bead.visible = true; bead.position.set(-6.3, .0, 2.9); bead.scale.set(1 + b * .6, .2 + b * .8, 1 + b * .6);
      wisps.forEach((m, i) => { const k = ((t * .5 + i * .33) % 1); m.visible = true; m.position.set(-6.3 + (i - 1) * .08, .2 + k * .55, 2.9); m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z); m.material.opacity = Math.sin(k * Math.PI) * .75 * b; });
      if (t >= T.out) fade = 0;
    }
    lampsSet(t, lampsOn);
    post.vig.uniforms.fade.value = fade;
    scene.updateMatrixWorld(true); post.composer.render();
    ox.clearRect(0, 0, SW, SH);
    if (over) over(t);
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
  EV.push({ t: 0, type: 'boom' }, { t: 0, type: 'roar', dur: T.s2, vol: 1 }, { t: .15, type: 'scream', vol: .5 }, { t: 0, type: 'crash_debris', dur: T.s2 }, { t: T.mol - .02, type: 'splat' }, { t: T.s2 - .02, type: 'cut' });
  EV.push({ t: T.s2, type: 'harbor', dur: T.s5 - T.s2 }, { t: T.s2, type: 'eltrain', dur: T.tank2 - T.s2 + .4, vol: .8 }, { t: T.s2, type: 'clop', dur: T.tank2 - T.s2 }, { t: T.tank2, type: 'creak', vol: .7 }, { t: T.held + .1, type: 'gloop', dur: T.s3 - T.held - .3 });
  for (let k = 0; k < 6; k++) EV.push({ t: T.s3 + .25 + k * .55, type: 'drip' });
  for (let k = 0; k < 6; k++) EV.push({ t: T.painted + .15 + k * .35, type: 'brush' });
  EV.push({ t: T.notice, type: 'whistle' }, { t: T.notice + .55, type: 'squirt' }, { t: T.notice + .6, type: 'boing' });
  for (let k = 0; k < 5; k++) EV.push({ t: T.s4 + .2 + k * .4, type: 'plink' });
  EV.push({ t: T.eat + .2, type: 'slurp' }, { t: T.eat + .6, type: 'creak', vol: 1, deep: 1 });
  EV.push({ t: T.s5, type: 'thermo', dur: T.jan - T.s5 }, { t: T.jan, type: 'birds', dur: T.mg - T.jan }, { t: T.mg - .1, type: 'mgun', dur: 1.6 });
  EV.push({ t: T.s6, type: 'rivets', dur: T.popping - T.s6 + .2 }, { t: T.popping + .35, type: 'ping' }, { t: T.popping + .1, type: 'groan', dur: T.s7 - T.popping });
  EV.push({ t: T.burst, type: 'burst' }, { t: T.burst, type: 'roar', dur: T.s9 - T.burst + .3, vol: 1 }, { t: T.high + .3, type: 'screams', dur: T.s9 - T.high - .3 }, { t: T.roared, type: 'gallop', dur: T.s8 - T.roared, n: 1, vol: .8 }, { t: T.roared + .3, type: 'whinny' });
  EV.push({ t: T.s8 + .6, type: 'metal', dur: 1.6 }, { t: T.s8, type: 'brakes', dur: 1.6 }, { t: T.fire + 1.6, type: 'crash' }, { t: T.fire + .2, type: 'firebell', dur: T.s9 - T.fire - .2 });
  EV.push({ t: T.s9, type: 'hush', dur: T.s10 - T.s9 }, { t: T.s9, type: 'heartbeat', dur: T.s10 - T.s9 }, { t: T.caught + .2, type: 'squelch', dur: T.s10 - T.caught - .4 }, { t: T.getOut + .3, type: 'gulp' });
  EV.push({ t: T.s10, type: 'night', dur: T.s11 - T.s10 }, { t: T.rescue, type: 'wade', dur: T.s11 - T.rescue });
  EV.push({ t: T.s11, type: 'courtroom', dur: T.s13 - T.s11 }, { t: T.bomb - .4, type: 'paper' }, { t: T.bomb, type: 'tympani' }, { t: T.tankW - .03, type: 'gavel' }, { t: T.never - .05, type: 'paper' }, { t: T.tested, type: 'stamp' });
  EV.push({ t: T.s13, type: 'summer', dur: DUR - T.s13 }, { t: T.sniff - .1, type: 'sniff' }, { t: T.sniff + .35, type: 'sniff' }, { t: T.smell, type: 'sting' }, { t: T.out, type: 'cut' });
  return { render, DUR, EV, T, P };
}
