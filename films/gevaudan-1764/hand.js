// The Beast of Gévaudan (1764-1767): the hand-directed shots. The engine stages each shot from film.json, then the function
// named in the shot's "hand" finishes the frame (cast placed by hand, the camera, props, the beast's leaps and falls).
// World: the town set's road out (z -105 to -140) runs between fenced fields into the dark wood (z -140 and on).
const PUNCH = {};
export function moves(s) { const p = PUNCH[s.hand]; return p ? [s.atW(p[0]) - .04, s.atW(p[0]) + .12] : []; }
export function setup(X) {
  const { THREE, camera, RIG, v, lerp, clamp, twos } = X, P = X.E0.P;
  const B = RIG.beast, WF = RIG.wolf, JE = RIG.jeanne;
  const ss = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const cam = (pos, tgt, fov) => { camera.fov = fov; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
  const faceCam = r => { const p = r.root.position; r.root.rotation.set(0, Math.atan2(camera.position.x - p.x, camera.position.z - p.z), 0); };
  const head = r => { r.root.updateWorldMatrix(true, true); return r.headG.getWorldPosition(v(0, 0, 0)); };
  // place a person at (x, z) on the ground, turned to the camera
  const put = (r, x, z, y = 0) => { r.root.visible = true; r.root.position.set(x, y, z); faceCam(r); };
  // an animal side-on to the camera, heading +1 (to the right of frame) or -1, at scale k
  const putA = (r, x, z, dir = 1, k = 1, y = 0) => { r.root.visible = true; r.root.position.set(x, y, z); faceCam(r); r.root.scale.set(dir * k, k, k); };
  // the beast's leap: u 0..1 through one bound (take-off, flight stretched out, landing)
  function leap(r, u, h = .9) {
    r.rest(); const f = Math.sin(u * Math.PI);
    r.bodyG.position.y = f * h; r.bodyG.rotation.z = lerp(.28, -.3, u);
    for (const L of r.legs) L.g.rotation.z = L.front ? lerp(.3, 1.25, ss(0, .45, u)) - ss(.75, 1, u) * .9 : lerp(-.2, -1.25, ss(0, .4, u)) + ss(.7, 1, u) * .8;
    r.headG.rotation.z = lerp(.1, -.18, u); r.tailG.rotation.z = -1.1 + f * .4;
  }
  function gallop(r, ph) { r.rest(); r.gait(ph, 3, ph); }
  // a warm key light from beside the lens on the faces that carry a shot (the sky behind them is brighter than they are)
  const keyL = new THREE.PointLight('#ffd2a0', 0, 7, 1.4); X.scene.add(keyL);
  function key(p, k = 3) { const d = camera.getWorldDirection(v(0, 0, 0)), side = v(-d.z, 0, d.x).normalize(); keyL.position.copy(p).addScaledVector(d, -1.6).addScaledVector(side, -.8).add(v(0, .6, 0)); keyL.intensity = k; }
  const R = RIG, MA = R.marie, KI = R.king, AN = R.antoine, D1 = R.soldier1, D2 = R.soldier2, CH = R.chastel;
  const cv = (w, h, draw) => { const c = P.cv(w, h); draw(c.getContext('2d'), w, h); return c; };
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const flat = (c, w, h, parent, opt = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, alphaTest: .05, side: THREE.DoubleSide, roughness: .9, ...opt })); m.visible = false; parent.add(m); return m; };
  // ---------- props, drawn as paper cards ----------
  // a flintlock musket, side-on: walnut stock, a long dark barrel, the lock and its flint
  const gunC = cv(900, 90, (x, W, H) => { x.lineJoin = 'round'; x.strokeStyle = '#1a120a'; x.lineWidth = 5;
    x.fillStyle = '#6a3e1e'; x.beginPath(); x.moveTo(8, 30); x.lineTo(240, 40); x.lineTo(300, 46); x.lineTo(640, 44); x.lineTo(640, 58); x.lineTo(300, 62); x.lineTo(200, 66); x.lineTo(20, 84); x.lineTo(8, 60); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#3a3a3e'; x.fillRect(250, 34, 640, 11); x.strokeRect(250, 34, 640, 11); x.fillStyle = '#8a8a90'; x.fillRect(260, 36, 620, 3);
    x.fillStyle = '#4a4a50'; x.beginPath(); x.moveTo(250, 46); x.lineTo(300, 46); x.lineTo(296, 64); x.lineTo(256, 62); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#c9a24a'; x.fillRect(262, 22, 10, 16); x.strokeRect(262, 22, 10, 16);
    x.strokeStyle = '#2a1a10'; x.lineWidth = 4; x.beginPath(); x.arc(250, 70, 14, 0, Math.PI); x.stroke(); });
  const GUN = {}; for (const [k, r] of Object.entries({ D1, D2, AN, CH })) if (r) GUN[k] = flat(gunC, 1.25, .125, r.bodyG);
  // aim: the musket level at the shoulder, pointing to screen left (the rig faces us), the left arm out under the barrel
  function aim(k, r, kick = 0) { const g = GUN[k]; if (!g) return null; g.visible = true; g.position.set(-.38 + kick * .08, .9 + kick * .03, .09); g.rotation.set(0, 0, kick * .25);
    r.shL.rotation.z = -1.25 - kick * .2; r.shR.rotation.z = -.75; r.bodyG.rotation.z = kick * .06; g.updateWorldMatrix(true, false); return g.localToWorld(v(-.62, .0, 0)); }
  function shoulder(k, r) { const g = GUN[k]; if (!g) return; g.visible = true; g.position.set(.26, .95, .08); g.rotation.set(0, 0, 1.25); r.shR.rotation.z = .35; }
  // the spear: a long ash pole and an iron blade
  const spearC = cv(900, 60, (x) => { x.strokeStyle = '#1a120a'; x.lineWidth = 4; x.fillStyle = '#b08a5a'; x.fillRect(10, 24, 760, 12); x.strokeRect(10, 24, 760, 12);
    x.fillStyle = '#9aa0a8'; x.beginPath(); x.moveTo(770, 16); x.lineTo(890, 30); x.lineTo(770, 44); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#3a2a1a'; x.fillRect(756, 20, 16, 20); });
  const SPEAR = MA ? flat(spearC, 1.5, .1, MA.bodyG) : null;
  // the king's crown, on his wig
  const crownC = cv(300, 180, (x) => { x.strokeStyle = '#3a2408'; x.lineWidth = 7; x.fillStyle = '#e8b830'; x.beginPath(); x.moveTo(20, 170); x.lineTo(20, 60); x.lineTo(80, 110); x.lineTo(150, 20); x.lineTo(220, 110); x.lineTo(280, 60); x.lineTo(280, 170); x.closePath(); x.fill(); x.stroke();
    for (const [cx, col] of [[80, '#b3261e'], [150, '#2a5ab0'], [220, '#b3261e']]) { x.fillStyle = col; x.beginPath(); x.arc(cx, 140, 16, 0, Math.PI * 2); x.fill(); x.stroke(); } });
  const CROWN = KI ? flat(crownC, .34, .2, KI.headG) : null;
  // muzzle flash and powder smoke
  const flashM = new THREE.SpriteMaterial({ map: X.E0.glowT || null, color: '#ffd080', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const flash = new THREE.Sprite(flashM); flash.visible = false; X.scene.add(flash);
  const smokeC = cv(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 10, 128, 128, 126); g.addColorStop(0, 'rgba(225,222,214,.85)'); g.addColorStop(.6, 'rgba(200,198,192,.45)'); g.addColorStop(1, 'rgba(200,198,192,0)'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 126, 0, Math.PI * 2); x.fill(); });
  const smokes = [...Array(10)].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(smokeC), transparent: true, depthWrite: false, opacity: 0 })); sp.visible = false; X.scene.add(sp); return sp; });
  let smokeN = 0;
  // a shot fired at time t0 from the muzzle point m, toward dir: one bright frame-pair of flash, then a slow cloud
  function fire(m, t, t0, dir = -1) { const a = t - t0; if (a < 0 || !m) return;
    if (a < .1) { flash.visible = true; flash.position.copy(m).add(v(dir * .15, 0, 0)); flash.scale.setScalar(a < .05 ? 1.1 : .6); flashM.opacity = a < .05 ? 1 : .6; }
    for (let k = 0; k < 4; k++) { const sp = smokes[(smokeN++) % smokes.length], age = a - k * .03; if (age < 0) continue; sp.visible = true; sp.position.copy(m).add(v(dir * (.2 + age * .5 + k * .12), age * .15 + k * .03, 0)); sp.scale.setScalar(.35 + age * .5 + k * .08); sp.material.opacity = Math.max(0, .8 - age * .35); } }
  // glowing eyes in the dark: two amber sprites that blink (u = how open, 0..1)
  const eyeM = new THREE.SpriteMaterial({ map: X.E0.glowT || null, color: '#ffb030', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const eyes = [0, 1].map(() => { const e = new THREE.Sprite(eyeM); e.visible = false; X.scene.add(e); return e; });
  const pupC = cv(64, 64, (x) => { x.fillStyle = '#fff0a0'; x.beginPath(); x.ellipse(32, 32, 26, 13, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#1a0a00'; x.beginPath(); x.ellipse(32, 32, 4, 12, 0, 0, Math.PI * 2); x.fill(); });
  const pupM = new THREE.SpriteMaterial({ map: tex(pupC), transparent: true, depthWrite: false, fog: false });
  const pups = [0, 1].map(() => { const e = new THREE.Sprite(pupM); e.visible = false; X.scene.add(e); return e; });
  function eyesAt(p, size, open = 1, sep = 1) { if (open <= 0) return; for (const k of [0, 1]) { const q = p.clone().add(v((k ? 1 : -1) * size * 1.1 * sep, 0, 0));
    eyes[k].visible = true; eyes[k].position.copy(q); eyes[k].scale.set(size * 4, size * 4 * open, 1); pups[k].visible = true; pups[k].position.copy(q); pups[k].scale.set(size * 2, size * 1.1 * open, 1); } }
  const blink = (t, ph = 0) => { const c = ((t + ph) % 2.6); return c < .12 ? Math.abs(c - .06) / .06 : 1; };
  // a stone plinth for the stuffed wolf at Versailles
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.4, .7, .6), new THREE.MeshStandardMaterial({ color: '#d8ccb4', roughness: .8 })); plinth.visible = false; X.scene.add(plinth);
  // its brass plaque
  const plaqueC = cv(600, 160, (x) => { x.fillStyle = '#c9a24a'; x.fillRect(0, 0, 600, 160); x.strokeStyle = '#5a3a10'; x.lineWidth = 10; x.strokeRect(8, 8, 584, 144); x.fillStyle = '#3a2408'; x.textAlign = 'center'; x.font = 'bold 50px "IM Fell English", serif'; x.fillText('THE BEAST', 300, 72); x.font = '34px "IM Fell English", serif'; x.fillText('OF GÉVAUDAN', 300, 122); });
  const plaque = flat(plaqueC, .62, .165, plinth); plaque.position.set(0, .05, .305); plaque.visible = true;
  // a dead animal: on its back, legs up (the cartoon way), eyes crossed out
  function dead(r, k) { r.rest(); r.bodyG.rotation.z = Math.PI * k; r.bodyG.position.y = k * r.bodyG.children[0].geometry?.parameters?.height * 0 + k * .6; for (const L of r.legs) L.g.rotation.z = k * (L.front ? .3 : -.3); }
  const H = {
    _frame() { keyL.intensity = 0; flash.visible = false; for (const e of [...eyes, ...pups, ...smokes]) e.visible = false; plinth.visible = false;
      for (const g of Object.values(GUN)) g.visible = false; if (SPEAR) SPEAR.visible = false; if (CROWN) CROWN.visible = true; },
    // l1 THE HOOK. Dusk. Low in the long grass beside the road: the girl runs at us screaming; the beast is already in the air
    // behind her, a second bound closing the gap. The camera drives in the whole time.
    hook_lunge({ t, s, lin: u }) {
      const a = t - s.t0;
      put(JE, lerp(.62, .42, u), lerp(-114.0, -113.2, u)); JE.face({ emo: 'shock', look: [-.7, .15], k: twos(t) });
      // two bounds; on frame 0 it is already at the top of the first one, jaws open
      const b1 = (a + .5) / 1.1, b = a < .6 ? b1 : Math.min(1, (a - .6) / 1.3), bx = a < .6 ? lerp(-2.75, -1.95, b1) : lerp(-1.95, -1.6, b);
      putA(B, bx, lerp(-116.4, -115.5, u), 1, 1.45); leap(B, Math.min(b, 1), a < .6 ? 1.15 : .95); B.face({ emo: 'angry', k: twos(t), snarl: 1 });
      cam(v(lerp(1.15, .9, u), lerp(1.0, 1.08, u), lerp(-109.0, -110.0, u)), v(lerp(-.95, -.55, u), 1.3, -116), lerp(50, 41, u));
      key(head(JE), 3.2);
      return { focus: v(0, 1.2, -115), aper: 7 };
    },
    // ...and the king's best hunters: two dragoons at the wood's edge at night fire into the trees; the eyes are still there
    hunters_fire({ t, s, lin: u }) {
      put(D1, -.5, -144.2); put(D2, .7, -145.2); cam(v(lerp(3.0, 2.6, u), 1.45, lerp(-138.4, -139.2, u)), v(-.8, 1.4, -147), 44);
      const k1 = ss(s.atW('hunters'), s.atW('hunters') + .08, t) * (1 - ss(s.atW('hunters') + .1, s.atW('hunters') + .5, t)), k2 = ss(s.atW('hunters') + .25, s.atW('hunters') + .33, t) * (1 - ss(s.atW('hunters') + .35, s.atW('hunters') + .7, t));
      const m1 = aim('D1', D1, k1), m2 = aim('D2', D2, k2); D1.face({ emo: 'angry', look: [-1, 0], k: twos(t) }); D2.face({ emo: 'worried', look: [-1, 0], k: twos(t) });
      fire(m1, t, s.atW('hunters')); fire(m2, t, s.atW('hunters') + .25); eyesAt(v(-3.4, 1.1, -151), .06, blink(t));
      key(head(D1), 2.6); return { focus: head(D1), aper: 10 };
    },
    // couldn't stop it: push in on the trees; the smoke drifts across; the eyes blink and stay
    eyes_trees({ t, s, lin: u }) {
      cam(v(lerp(-1.2, -2.2, u), 1.25, lerp(-143, -146, u)), v(-3.4, 1.1, -151), lerp(40, 30, u)); fire(v(-5.2, 1.3, -148.5), t, s.t0 - .9, 1);
      eyesAt(v(-3.4, 1.1, -151), .06, blink(t, .5)); return { focus: v(-3.4, 1.1, -151), aper: 6 };
    },
    rooftops() { return {}; },
    // l3 alone in the pastures: the girl small by the fence at dusk, the wood dark behind; two eyes at the treeline
    pasture_wide({ t, lin: u }) {
      put(JE, -.9, -121); JE.face({ emo: 'calm', look: [.3, 0], k: twos(t) }); cam(v(lerp(1.8, 1.5, u), 1.4, lerp(-111, -112, u)), v(-.8, 1.4, -130), 42);
      eyesAt(v(-3.0, .7, -141), .07, blink(t)); key(head(JE), 2); return { focus: head(JE), aper: 8 };
    },
    // she feels it: closer, she looks back; behind the fence a long red back moves low through the field
    pasture_watch({ t, lin: u }) {
      put(JE, -.9, -121); JE.face({ emo: 'worried', look: [-.9, -.1], k: twos(t) }); cam(v(lerp(.3, .1, u), 1.35, lerp(-116.4, -117, u)), v(-1.3, 1.3, -122.5), 40);
      putA(B, lerp(-4.6, -3.4, u), -125, 1, 1.4); B.gait(t * 6, 1, t); B.bodyG.position.y = -.42; B.face({ emo: 'calm', k: twos(t) });
      key(head(JE), 3); return { focus: head(JE), aper: 12 };
    },
    // l4 bigger than any wolf: out of the trees, the beast beside an ordinary grey wolf; it dwarfs it
    beast_reveal({ t, lin: u }) {
      putA(B, lerp(-1.6, -1.1, u), -146, 1, 1.5); B.gait(t * 5, 1, t); B.face({ emo: 'angry', k: twos(t), snarl: .6 });
      putA(WF, lerp(.6, 1.0, u), -144.6, 1, 1.0); WF.gait(t * 5 + 1, 1, t); WF.face({ emo: 'calm', k: twos(t) });
      cam(v(lerp(1.6, 1.3, u), 1.3, lerp(-137.5, -138.5, u)), v(-.2, 1.15, -146), 44); key(head(B), 3);
      return { focus: head(B), aper: 10, mood: ['night', 'dusk', .35] };
    },
    // reddish fur: close along its flank to the head, the coat lit warm
    beast_fur({ t, lin: u }) {
      putA(B, 0, -146, 1, 1.5); B.rest(); B.gait(t * 2, 0, t); B.face({ emo: 'angry', k: twos(t), snarl: .4 });
      cam(v(lerp(-.2, .9, u), 1.4, -143.6), v(lerp(.2, 1.2, u), 1.25, -146), 38); key(head(B), 4);
      return { focus: v(.8, 1.2, -146), aper: 14, mood: ['night', 'dusk', .45] };
    },
    // a dark stripe down its back: high, looking down the length of the spine
    beast_stripe({ t, lin: u }) {
      putA(B, 0, -146, 1, 1.5); B.rest(); B.gait(t * 2, 0, t); B.face({ emo: 'angry', k: twos(t), snarl: .6 });
      cam(v(lerp(-1.8, -.2, u), 2.15, -142.4), v(lerp(-.5, .7, u), 1.3, -146), 42); key(v(0, 1.4, -146), 4);
      return { focus: v(0, 1.4, -146), aper: 12, mood: ['night', 'dusk', .45] };
    },
    // l5 Marie-Jeanne Vallet, spear in hand on the road at dusk
    marie_stand({ t, lin: u }) {
      put(MA, .1, -118); MA.face({ emo: 'angry', look: [-.6, 0], k: twos(t) }); SPEAR.visible = true; SPEAR.position.set(.34, .85, .1); SPEAR.rotation.set(0, 0, 1.5); MA.shR.rotation.z = .3; MA.shL.rotation.z = -.25;
      cam(v(lerp(.7, .55, u), 1.55, lerp(-112.6, -113.1, u)), v(.05, 1.75, -118), 42); key(head(MA), 3); return { focus: head(MA), aper: 14 };
    },
    // drove a spear into its chest: it leaps at her; on "chest" the spear goes home and it rears back
    marie_spear({ t, s, lin: u }) {
      const hit = s.atW('chest'), k = ss(hit - .35, hit, t), back = ss(hit, hit + .35, t);
      put(MA, .8, -118); MA.face({ emo: 'angry', look: [-1, 0], k: twos(t) }); SPEAR.visible = true; SPEAR.position.set(-.5 - k * .35, 1.0, .1); SPEAR.rotation.set(0, 0, .08); MA.shL.rotation.z = -1.4 - k * .1; MA.shR.rotation.z = -.5; MA.bodyG.rotation.z = -k * .08;
      putA(B, lerp(-2.2, -1.55, k) - back * .6, -118.4, 1, 1.35); leap(B, lerp(.2, .55, k), .6); B.bodyG.rotation.z += back * .5; B.face({ emo: back > .1 ? 'shock' : 'angry', k: twos(t), snarl: 1 });
      cam(v(-.1, 1.35, lerp(-111.0, -111.6, u)), v(-.35, 1.2, -118), 46); key(head(MA), 3); return { focus: v(-.4, 1.2, -118), aper: 10 };
    },
    // and it ran: away down the road into the dark wood, tail low
    beast_flees({ t, lin: u }) {
      putA(B, lerp(-.6, 2.2, u), lerp(-120, -126, u), 1, 1.35); gallop(B, t * 9); B.face({ emo: 'scared', k: twos(t) });
      cam(v(1.4, 1.2, -112), v(lerp(.2, 1.2, u), 1.0, -123), 44); return { aper: 6 };
    },
    // l6 the king, crowned, orders it done
    king_orders({ t, lin: u }) { KI.face({ emo: 'angry', look: [.4, 0], k: twos(t) }); KI.shR.rotation.z = 1.6; if (CROWN) { CROWN.position.set(0, .66, .03); } return {}; },
    // soldiers: the dragoons march down the road in step, muskets shouldered
    dragoons_ride({ t, lin: u }) {
      for (const [r, k, x] of [[D1, 'D1', -.5], [D2, 'D2', .6]]) { put(r, x, lerp(-122, -119, u)); X.walk(r, t * 7, 1); shoulder(k, r); r.face({ emo: 'angry', look: [0, 0], k: twos(t) }); }
      cam(v(.2, 1.35, -113.5), v(0, 1.3, -121), 42); key(head(D1), 2.4); return { focus: head(D1), aper: 12 };
    },
    // then his best wolf hunters: the king's gun-bearer at the wood's edge with his hounds
    hunters_arrive({ t, lin: u }) {
      put(AN, -.2, -144.4); AN.face({ emo: 'proud', look: [-.4, 0], k: twos(t) }); shoulder('AN', AN);
      cam(v(lerp(1.6, 1.3, u), 1.5, lerp(-139, -139.8, u)), v(-.2, 1.3, -144.4), 40); key(head(AN), 3); return { focus: head(AN), aper: 12 };
    },
    // l7 1765: he takes aim down the forest path
    antoine_aim({ t, lin: u }) {
      put(AN, .5, -168); AN.face({ emo: 'angry', look: [-1, 0], k: twos(t) }); aim('AN', AN);
      cam(v(lerp(1.3, 1.1, u), 1.15, lerp(-163.4, -164.0, u)), v(.15, 1.9, -168), 40); key(head(AN), 3); return { focus: head(AN), aper: 14 };
    },
    // shot: the flash; the grey wolf goes over
    wolf_falls({ t, s, lin: u }) {
      const k = ss(s.t0 + .1, s.t0 + .45, t); putA(WF, -.2, -171, -1, 1.2); WF.rest(); dead(WF, k); WF.face({ emo: k > .5 ? 'dead' : 'shock', k: twos(t) });
      fire(v(2.2, 1.35, -168), t, s.t0 - .02, -1); cam(v(.3, 1.2, -165.5), v(-.2, .7, -171), 42); return { focus: v(-.2, .7, -171), aper: 10 };
    },
    // l8 stuffed and sent to Versailles: the wolf on a plinth in the hall, the king delighted
    wolf_stuffed({ t, lin: u }) {
      plinth.visible = true; plinth.position.set(41.7, .35, -1.3); putA(WF, 41.6, -1.3, -1, 1.15, .7); WF.rest(); WF.face({ emo: 'angry', k: 0, snarl: .7 });
      put(KI, 40.5, -.7); KI.face({ emo: 'happy', look: [.7, 0], k: twos(t) }); KI.shR.rotation.z = 1.3 + Math.sin(t * 7) * .15; CROWN.position.set(0, .66, .03);
      cam(v(lerp(41.6, 41.3, u), 1.55, lerp(4.6, 4.0, u)), v(41.15, 1.0, -1.1), 44); key(head(KI), 2.5); return { focus: v(41.2, 1.1, -1.1), aper: 12 };
    },
    antoine_hero({ t, lin: u }) {
      plinth.visible = true; plinth.position.set(42.3, .35, -1.6); putA(WF, 42.2, -1.6, -1, 1.15, .7); WF.rest(); WF.face({ emo: 'angry', k: 0, snarl: .7 });
      put(AN, 40.7, -.6); AN.face({ emo: 'proud', look: [.2, 0], k: twos(t) }); AN.bodyG.rotation.z = Math.sin(t * 3) * .03; put(KI, 41.5, -.9); KI.face({ emo: 'happy', look: [-.8, 0], k: twos(t) }); KI.shL.rotation.z = -1.2; CROWN.position.set(0, .66, .03);
      cam(v(41.3, 1.55, lerp(4.6, 4.1, u)), v(41.25, 1.05, -1.1), 46); key(head(AN), 2.5); return { focus: head(AN), aper: 12 };
    },
    // l9 ten weeks later: the snow, quiet
    winter_calm({ t, lin: u }) { cam(v(lerp(2.0, 1.6, u), 1.5, lerp(-136, -137, u)), v(-.2, 1.4, -150), 44); return { mood: ['night', 'night', 0] }; },
    // the killing started again: two eyes in the trees, then the beast steps out, snarling
    beast_returns({ t, s, lin: u }) {
      const k = ss(s.t0 + .2, s.t1 - .2, t); eyesAt(v(-.3, 1.2, -149.5), .06, 1 - k);
      putA(B, lerp(-1.6, -.6, k), -149, 1, 1.4); B.gait(t * 5, k > .05 && k < .95 ? 1 : 0, t); B.face({ emo: 'angry', k: twos(t), snarl: 1 }); B.root.visible = k > 0;
      cam(v(lerp(.8, .4, u), 1.3, lerp(-140.5, -142.5, u)), v(-.4, 1.1, -149), lerp(40, 34, u)); key(head(B), 3 * k);
      return { focus: v(-.4, 1.1, -149), aper: 10 };
    },
    // l10 1767: Jean Chastel walks the forest path, musket shouldered
    chastel_walk({ t, lin: u }) {
      put(CH, lerp(.3, .1, u), lerp(-171, -168, u)); X.walk(CH, t * 6, 1); shoulder('CH', CH); CH.face({ emo: 'calm', look: [0, 0], k: twos(t) });
      cam(v(.5, 1.5, lerp(-162.4, -162.8, u)), v(.2, 1.95, -169), 40); key(head(CH), 3); return { focus: head(CH), aper: 12 };
    },
    // shot: he fires
    chastel_fire({ t, s, lin: u }) {
      const ks = s.atW('shot'), kick = ss(ks, ks + .06, t) * (1 - ss(ks + .1, ks + .5, t));
      put(CH, .5, -168); CH.face({ emo: 'angry', look: [-1, 0], k: twos(t) }); const m = aim('CH', CH, kick); fire(m, t, ks);
      cam(v(1.2, 1.55, lerp(-162.4, -162.9, u)), v(.2, 1.75, -168), 42); key(head(CH), 3); return { focus: head(CH), aper: 14 };
    },
    // another beast: it goes over in the bracken
    beast_falls({ t, s, lin: u }) {
      const k = ss(s.t0 + .05, s.t0 + .4, t); putA(B, -.2, -171, -1, 1.35); B.rest(); dead(B, k); B.face({ emo: k > .5 ? 'dead' : 'shock', k: twos(t), snarl: 1 - k });
      fire(v(2.4, 1.35, -168), t, s.t0 - .2, -1); cam(v(.3, 1.2, -165.4), v(-.2, .75, -171), 44); return { focus: v(-.2, .75, -171), aper: 10 };
    },
    // l11 the killing stopped: morning sun on the pasture; the girl safe, smiling
    pasture_peace({ t, lin: u }) {
      put(JE, -.6, -118); JE.face({ emo: 'happy', look: [.2, 0], k: twos(t) }); cam(v(lerp(.9, .6, u), 1.45, lerp(-113.6, -114.4, u)), v(-.5, 1.35, -118), 40); key(head(JE), 2);
      return { focus: head(JE), aper: 14, mood: ['day', 'dawn', .3] };
    },
    // l12 its remains were never found: the plinth at Versailles, empty
    empty_grave({ t, lin: u }) { plinth.visible = true; plinth.position.set(41.7, .35, -1.3);
      cam(v(lerp(42.2, 41.8, u), lerp(1.45, 1.2, u), lerp(3.2, 2.2, u)), v(41.7, .8, -1.3), 40); return { focus: v(41.7, .8, -1.3), aper: 12, mood: ['candle', 'candle', 0] }; },
    theories() { return {}; },
    // l13 the question: the eyes in the dark trees, pushing in hard on them: it cuts straight back to the leap of frame 0
    eyes_end({ t, lin: u }) {
      cam(v(.9, 1.15, lerp(-140.6, -147.6, u)), v(.9, 1.12, -151), lerp(40, 24, u)); eyesAt(v(.9, 1.12, -151), .06, blink(t, 1.3));
      return { focus: v(.9, 1.12, -151), aper: 6 };
    },
  };
  return H;
}
