// The Dyatlov Pass incident (1959): the hand-directed shots. The engine stages each shot from film.json, then the function
// named in the shot's "hand" finishes the frame (cast placed by hand on the slope, the camera, the tent's cuts, props).
// World (sets/ural_pass.js): the tent at the origin on a dug shelf, its long axis along x; downhill is +z. The prints run
// down to the forest edge (z ~86); the big pine at (6, 95), the fire at its foot; the ravine at z 116; the office at x 400.
// Respect: no body and no injury is ever shown. The night is told with the living; the inquest with papers.
const PUNCH = { hook_slash: 'inside', burst_out: 'and', slits_close: 'slashed', autopsy: 'crushed', geiger: 'radiation', avalanche: 'avalanche', loop_tent: 'cut' };
export function moves(s) { const p = PUNCH[s.hand]; return p ? [s.atW(p) - .04, s.atW(p) + .12] : []; }
export function setup(X) {
  const { THREE, camera, RIG, v, lerp, clamp, twos, walk, run } = X, P = X.E0.P;
  const U = X.SETS.ural_pass, G = U.ground, TENT = U.TENT, FIRE = U.FIRE, PINE = U.PINE, RAV = U.RAV, OX = U.OFF.x;
  const ss = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const V = (a, b, u) => a.clone().lerp(b, u);
  const cam = (pos, tgt, fov) => { camera.fov = fov; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
  const faceCam = r => { const p = r.root.position; r.root.rotation.set(0, Math.atan2(camera.position.x - p.x, camera.position.z - p.z), 0); };
  const head = r => { r.root.updateWorldMatrix(true, true); return r.headG.getWorldPosition(v(0, 0, 0)); };
  const gp = (x, z, dy = 0) => v(x, G(x, z) + dy, z);
  // a person standing on the snow at (x, z), turned to the camera; skis pitched to the slope under them
  function put(r, x, z, o = {}) { r.root.visible = true; r.root.position.set(x, G(x, z) + (o.y || 0), z); r.root.scale.setScalar(o.k || 1); faceCam(r);
    const S = SKI[r.who.name]; if (S && o.ski) { S.g.visible = true; const a = r.root.rotation.y, fx = Math.sin(a), fz = Math.cos(a); S.g.rotation.x = -Math.atan2(G(x + fx * .6, z + fz * .6) - G(x - fx * .6, z - fz * .6), 1.2);
      for (const p of S.poles) p.visible = true; } }
  // a warm key from beside the lens on the faces that carry a shot (a torch, a fire, a lamp)
  const keyL = new THREE.PointLight('#ffd2a0', 0, 7, 1.4); X.scene.add(keyL);
  function key(p, k = 3, col = '#ffd2a0') { const d = camera.getWorldDirection(v(0, 0, 0)), side = v(-d.z, 0, d.x).normalize(); keyL.color.set(col); keyL.position.copy(p).addScaledVector(d, -1.6).addScaledVector(side, -.8).add(v(0, .6, 0)); keyL.intensity = k; }
  // a cold rim from behind for the night figures, so the dark wool reads against the dark slope
  const rimL = new THREE.PointLight('#a8c4ff', 0, 9, 1.3); X.scene.add(rimL);
  function rim(p, k = 3) { const d = camera.getWorldDirection(v(0, 0, 0)); rimL.position.copy(p).addScaledVector(d, 2.2).add(v(.6, 1.4, 0)); rimL.intensity = k; }
  // ---------- props: skis and poles for each skier (wooden skis, bamboo poles with leather baskets) ----------
  const skiM = new THREE.MeshStandardMaterial({ color: '#7a4a28', roughness: .6 }), tipM = new THREE.MeshStandardMaterial({ color: '#5a3418', roughness: .6 });
  const poleM = new THREE.MeshStandardMaterial({ color: '#c8b07a', roughness: .5 }), baskM = new THREE.MeshStandardMaterial({ color: '#3a2418', roughness: .8 });
  const SKI = {};
  for (const r of Object.values(RIG)) { if (!r.who || r.animal || r.who.leg !== 'ski') continue; const g = new THREE.Group(); g.visible = false; r.root.add(g);
    for (const sx of [-.075, .075]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.07, .022, 1.7), skiM); b.position.set(sx, .012, .22); b.castShadow = true; g.add(b);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(.07, .022, .16), tipM); tip.position.set(sx, .05, 1.1); tip.rotation.x = -.5; g.add(tip); }
    const poles = [r.handL, r.handR].map((h, i) => { const p = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .62, 6), poleM); c.position.y = -.17; p.add(c);
      const bk = new THREE.Mesh(new THREE.TorusGeometry(.04, .008, 4, 10), baskM); bk.rotation.x = Math.PI / 2; bk.position.y = -.4; p.add(bk); p.rotation.z = i ? -.14 : .14; p.visible = false; h.add(p); return p; });
    SKI[r.who.name] = { g, poles }; }
  // a searcher's avalanche probe: a long steel rod pushed into the snow
  const probeM = new THREE.MeshStandardMaterial({ color: '#8a8e94', metalness: .6, roughness: .4 });
  const PROBES = ['searcher', 'searcher2'].map(k => { const r = RIG[k]; if (!r) return null; const p = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, 2.2, 6), probeM); p.position.set(0, -.5, .02); p.visible = false; r.handR.add(p); return p; });
  const R = RIG;
  const H = {
    _frame() { keyL.intensity = 0; rimL.intensity = 0; for (const S of Object.values(SKI)) { S.g.visible = false; for (const p of S.poles) p.visible = false; } for (const p of PROBES) if (p) p.visible = false; U.GEIGER.position.set(OX + .3, .82, -.55); },

    // l1 THE HOOK. Night, storm. Close on the lit tent: a blade is already halfway down the canvas from inside, the shadow of
    // whoever holds it thrown on the cloth; it saws down to the hem on "inside". The camera creeps in the whole time.
    hook_slash({ t, s, lin: u }) {
      const tIn = s.atW('inside'), k = lerp(.5, 1, ss(-.05, tIn, t) * .3 + clamp(t / tIn) * .7);
      U.tent({ cut: [{ k, open: ss(tIn, tIn + .7, t) * .55 }], glow: 1, knife: 0, wob: Math.sin(t * 31) * .12, shadow: 0 });
      cam(V(v(2.0, 1.0, 3.5), v(1.5, .92, 2.85), ss(0, 1, u)), V(v(-.32, .78, .45), v(-.26, .72, .5), u), lerp(40, 38, u));
      return { focus: v(-.24, .7, .55), aper: 10, mood: ['night', 'storm', .4] };
    },
    // ...and ran out: the slit gapes, mittened hands haul it wide, and three of them stumble out past us into the dark, in socks
    burst_out({ t, s, lin: u }) {
      const a = t - s.t0; U.tent({ cut: [{ k: 1, open: lerp(.6, 1, ss(0, .4, a)) }], glow: 1, hands: ss(0, .25, a) * (1 - ss(.55, .8, a)) });
      const who = [[R.igor_n, -.4, .25, 'scared'], [R.zina_n, .35, .5, 'shock'], [R.georgy_n, -1.0, .75, 'scared']];
      who.forEach(([r, x, d, emo], i) => { const b = a - d; if (b < 0) { r.root.visible = false; return; }
        const z = 1.3 + b * 2.2; put(r, x + b * (1.4 + i * .3), z); run(r, b * 11 + i, 1); r.face({ emo, look: [i === 1 ? -.4 : .4, -.1], k: twos(t) }); });
      cam(v(lerp(-1.6, -1.9, u), 1.35, lerp(6.4, 6.8, u)), v(.5, .75, 1.6), 44);
      key(v(-.3, 1, 2.2), 2.4, '#ffc080'); rim(v(-.3, 1, 2.2), 2.5);
      return { focus: v(-.2, .9, 2.4), aper: 8, mood: ['night', 'storm', .4] };
    },
    // in their socks: low at the snow, a pair of wool socks running past, the prints left behind them
    sock_feet({ t, s, lin: u }) {
      const r = R.nikolai_n, x = lerp(-.4, .7, u), z = lerp(3.4, 4.4, u); put(r, x, z); run(r, t * 11, 1); r.face({ emo: 'scared', k: twos(t) });
      U.TRAILS[1].show(z - .4); U.TRAILS[3].show(z - .2);
      cam(v(x + 1.35, G(x, z) + .2, z + 1.0), v(x - .05, G(x, z) + .24, z - .1), 30); key(v(x, G(x, z) + .3, z), 2.2, '#ffc080'); rim(v(x, G(x, z) + .3, z), 2);
      return { focus: v(x, G(x, z) + .15, z), aper: 9, mood: ['night', 'storm', .3] };
    },

    // l2 the Northern Urals: from low on the bare slope, the long white mountain going up into the dusk, the tent a speck
    range_dusk({ t, lin: u }) {
      U.tent({ glow: .7 });
      cam(gp(lerp(-5, -4, u), 30, 1.5), gp(0, lerp(-10, -12, u), lerp(5, 6, u)), 46);
      return { focus: gp(0, 0, 1), aper: 4, mood: ['dusk', 'night', .25] };
    },

    // l3 ten young skiers come up out of the forest toward us in a long line, poles working, by day
    ski_trek({ t, lin: u }) {
      const order = ['igor', 'zina', 'georgy', 'lyuda', 'yudin', 'rustem', 'nikolai', 'semyon', 'sasha', 'yurid'];
      order.forEach((k, i) => { const r = R[k]; if (!r) return; const z = lerp(71.2, 69.6, u) + i * 1.55, x = Math.sin(i * 1.3) * 1.1 + i * .22 - .6;
        put(r, x, z, { ski: true }); walk(r, t * 4.2 + i * 1.7, .55); r.face({ emo: i % 3 ? 'calm' : 'happy', look: [.1, 0], k: twos(t) }); });
      const lead = head(R.igor); cam(gp(lerp(2.2, 1.8, u), 64.6, 1.75), v(lead.x - 1.0, lead.y - .2, lead.z + 4), 44); key(lead, 2.2, '#fff0dc');
      return { focus: head(R.zina), aper: 10, mood: ['day', 'day', 0] };
    },
    // "One fell sick and turned back": Yudin, poles in one hand, waves goodbye; Igor waves back; the line goes on behind
    yudin_back({ t, s, lin: u }) {
      const Y = R.yudin, I = R.igor; put(Y, .1, 70.4, { ski: true }); put(I, -1.1, 73.2, { ski: true });
      Y.rest(); Y.shR.rotation.z = 2.5 + Math.sin(t * 7) * .3; Y.face({ emo: 'sad', look: [-.4, 0], k: twos(t) });
      I.rest(); I.shL.rotation.z = -2.3 - Math.sin(t * 7 + 1) * .3; I.face({ emo: 'happy', look: [.5, 0], k: twos(t) });
      SKI[Y.who.name].poles[1].visible = false;
      cam(gp(lerp(.5, .35, u), 65.2, 1.25), v(-.1, G(0, 71) + 1.98, 71.2), 42); key(head(Y), 2.6, '#fff0dc');
      return { focus: head(Y), aper: 14, mood: ['day', 'day', 0] };
    },

    // l4 they camp on the bare slope at dusk: the tent up and lit, the skis stood in the snow; three of them by it
    camp_pitch({ t, lin: u }) {
      U.tent({ glow: .55 });
      const who = [[R.igor, 1.2, 2.2, 'happy'], [R.rustem, 2.4, 2.0, 'calm'], [R.zina, -.6, 2.4, 'happy']];
      who.forEach(([r, x, z, emo], i) => { put(r, x, z); r.rest(); r.bodyG.position.y = Math.sin(t * 2 + i) * .004; r.face({ emo, look: [-.3 + i * .3, 0], k: twos(t) }); });
      cam(v(lerp(5.6, 5.1, u), 1.9, lerp(8.6, 8.0, u)), v(.4, .95, .9), 42); key(head(R.igor), 2.2, '#ffc890');
      return { focus: head(R.igor), aper: 12, mood: ['dusk', 'night', .45] };
    },
    // "Dead Mountain": far below, low, looking up the whole bald slope in the dark; the tent a tiny warm light under the summit
    dead_mountain({ t, lin: u }) {
      U.tent({ glow: 1 });
      cam(gp(lerp(3, 2.6, u), lerp(34, 31, u), .6), gp(0, lerp(-14, -12, u), 4.5), lerp(36, 32, u));
      return { focus: gp(0, 0, 1), aper: 3, mood: ['night', 'storm', .3] };
    },

    // l5 weeks later, grey daylight: two searchers come on the tent half buried, its downhill wall cut open
    search_find({ t, lin: u }) {
      U.tent({ found: 1, cut: [{ k: 1, open: 1 }, { k: 1, open: .8 }, { k: 1, open: .7 }] });
      put(R.searcher, 1.7, 2.9, { ski: true }); R.searcher.rest(); R.searcher.shR.rotation.z = .9 + Math.sin(t * 2) * .05; R.searcher.face({ emo: 'shock', look: [-.6, -.1], k: twos(t) });
      put(R.searcher2, .1, 2.9, { ski: true }); R.searcher2.face({ emo: 'scared', look: [-.7, 0], k: twos(t) });
      cam(v(lerp(4.6, 4.2, u), 1.5, lerp(9.0, 8.4, u)), v(1.0, .95, 1.8), 44); key(head(R.searcher), 2, '#f0f0ff');
      return { focus: head(R.searcher), aper: 10, mood: ['grey', 'grey', 0] };
    },
    // "slashed open from the inside": close on the three cuts, the canvas edges stirring in the wind
    slits_close({ t, lin: u }) {
      U.tent({ found: 1, cut: [{ k: 1, open: .9 + Math.sin(t * 5) * .1 }, { k: 1, open: .75 + Math.sin(t * 6 + 1) * .08 }, { k: 1, open: .65 + Math.sin(t * 4 + 2) * .08 }] });
      cam(v(lerp(.5, .3, u), lerp(1.15, 1.05, u), lerp(2.9, 2.4, u)), v(-.05, .62, .55), lerp(42, 36, u));
      return { focus: v(-.05, .6, .6), aper: 8, mood: ['grey', 'grey', 0] };
    },

    // l6 the prints lead downhill: low and gliding along them, down toward the far black line of the forest
    prints_down({ t, lin: u }) {
      U.TRAILS.forEach(T => T.show());
      const z = lerp(6, 13, u); cam(gp(.7, z, lerp(.75, 1.4, u)), gp(1.4, z + 7, -.2), 46);
      return { focus: gp(1.2, z + 3, 0), aper: 6, mood: ['grey', 'grey', 0] };
    },
    // "Socks... one shoe... bare feet": straight down over three prints side by side, the camera stepping from one to the next
    prints_three({ t, s, lin: u }) {
      U.TRIO.visible = true;
      const p = U.TRIO.at(1).add(v(0, 0, .3)), h = lerp(3.1, 2.8, ss(0, 1, u));
      cam(v(p.x + .02, p.y + h, p.z + .1 + .08 * h), v(p.x, p.y, p.z), 40);
      return { focus: p, aper: 10, mood: ['grey', 'grey', 0] };
    },

    // l7 the tall pine at the forest edge: start low on the burnt-out fire, tilt up the trunk to the snapped branches
    pine_day({ t, lin: u }) {
      U.fire(t, 0, .35); const fp = FIRE.g.position;
      cam(v(PINE.x + lerp(8, 7.4, u), PINE.y + 1.6, PINE.z - lerp(9.5, 8.8, u)), V(v(fp.x, fp.y + 1.6, fp.z), v(PINE.x, PINE.y + 5.2, PINE.z), ss(.05, .95, u)), 52);
      return { focus: v(PINE.x, PINE.y + 1.5, PINE.z), aper: 6, mood: ['grey', 'grey', 0] };
    },
    // "two": that night, the two of them in only their underwear, hunched over a few embers under the pine, the storm blowing
    fire_night({ t, lin: u }) {
      U.fire(t, 1, .5); const fp = FIRE.g.position;
      const A = R.georgy_n, B = R.yurid_n; put(A, fp.x - .5, fp.z + .55); put(B, fp.x + .5, fp.z + .45);
      for (const [r, i] of [[A, 0], [B, 1]]) { r.rest(); r.shL.rotation.z = .55; r.shR.rotation.z = -.55; r.bodyG.position.x = Math.sin(t * 47 + i * 2) * .006; r.bodyG.position.y = -.03; r.headG.rotation.z = Math.sin(t * 1.3 + i) * .04; }
      A.face({ emo: 'scared', look: [.3, -.3], k: twos(t) }); B.face({ emo: 'sad', look: [-.3, -.3], k: twos(t) });
      cam(v(fp.x + lerp(.2, .05, u), G(fp.x, fp.z) + 1.25, fp.z - lerp(4.6, 4.1, u)), v(fp.x, G(fp.x, fp.z) + 1.05, fp.z + .4), 42);
      key(v(fp.x, G(fp.x, fp.z) + .4, fp.z), 2.4, '#ff9a50'); rim(v(fp.x, G(fp.x, fp.z) + .8, fp.z + .5), 1.6);
      return { focus: head(A), aper: 12, mood: ['night', 'storm', .5] };
    },

    // l8 three more, struggling back up the slope toward the tent's light, bent into the wind; from beside the tent we watch them come
    climb_back({ t, lin: u }) {
      U.tent({ glow: .9, cut: [{ k: 1, open: 1 }] });
      const who = [[R.igor_n, -.6, 11.5, 'scared'], [R.zina_n, .9, 15.5, 'worried'], [R.rustem, -1.6, 20.5, 'scared']];
      who.forEach(([r, x, z, emo], i) => { put(r, x + Math.sin(t * .7 + i) * .1, z - u * .5); walk(r, t * 3.2 + i * 2, .6); r.bodyG.rotation.x = .18; r.face({ emo, look: [0, .3], k: twos(t) }); });
      cam(v(lerp(2.8, 2.5, u), 2.35, lerp(.2, .6, u)), gp(-.5, 15, .9), lerp(40, 36, u));
      key(head(R.igor_n), 1.6, '#ffc080'); rim(head(R.zina_n), 2.2);
      return { focus: head(R.zina_n), aper: 5, mood: ['night', 'storm', .4] };
    },

    // l9 May: deep in the forest, searchers probing the snow of the ravine with long rods
    ravine_may({ t, lin: u }) {
      const A = R.searcher, B = R.searcher2, za = RAV.z - 2.3, zb = RAV.z - 2.9; put(A, -.8, RAV.z - 3.6); put(B, .8, RAV.z - 4.0);
      for (const [r, i, p] of [[A, 0, PROBES[0]], [B, 1, PROBES[1]]]) { r.rest(); const push = Math.max(0, Math.sin(t * 2.6 + i * 1.8)); r.shR.rotation.z = .5 - push * .2; r.bodyG.position.y = -push * .03; if (p) { p.visible = true; p.position.y = -.5 - push * .12; } }
      A.face({ emo: 'worried', look: [.4, -.4], k: twos(t) }); B.face({ emo: 'sad', look: [-.4, -.4], k: twos(t) });
      cam(gp(lerp(-.3, -.1, u), RAV.z - 8.8, 1.6), gp(0, RAV.z - 3.8, 1.75), 44); key(head(A), 1.8, '#f4f4ff');
      return { focus: head(A), aper: 8, mood: ['day', 'grey', .5] };
    },
    // "with crushed chests and a fractured skull": the forensic report on the desk, the camera going to each drawing
    autopsy({ t, s, lin: u }) {
      U.office({ open: 1 });
      const page = v(OX + .1, .823, -.5), ribs = v(OX + .016, .823, -.466), skull = v(OX + .196, .823, -.474);
      const a = ss(s.atW('crushed') - .25, s.atW('chests') + .1, t), b = ss(s.atW('fractured') - .3, s.atW('skull'), t);
      const tg = V(V(page, ribs, a), skull, b), h = lerp(.95, .42, Math.max(a, b) * .9 + .1 * u);
      cam(v(tg.x, tg.y + h, tg.z + h * .14), tg, 40);
      return { focus: tg, aper: 12, mood: ['room', 'candle', .4] };
    },
    // l10 radiation: a sweater laid out on the desk, the counter's probe passing over it; on "radiation" the needle swings up
    geiger({ t, s, lin: u }) {
      const r = ss(s.atW('radiation') - .35, s.atW('radiation') + .3, t);
      U.office({ geiger: 1, needle: .12 + r * .7 + Math.sin(t * 23) * .02 * r, probe: Math.sin(t * 1.8) * .5 + .5 }); U.COVER.visible = false;
      U.GEIGER.position.set(OX - .05, .82, -.98);
      const dial = v(OX - .09, .96, -.98), A = [v(OX - .2, 1.85, .05), v(OX - .2, .82, -.66)], B = [v(OX - .09, 1.45, -.62), dial], k = ss(s.atW('radiation') - .7, s.atW('radiation') + .1, t);
      cam(V(A[0], B[0], k), V(A[1], B[1], k), lerp(40, 38, k));
      return { focus: V(A[1], B[1], k), aper: 12, mood: ['room', 'candle', .4] };
    },
    // l11 "a compelling natural force": the case file, tied and lettered, straight down from above; the stamp lands on "force"
    verdict({ t, lin: u }) {
      U.office({}); const c = v(OX + .1, .826, -.5);
      cam(v(c.x - .01, c.y + lerp(1.3, 1.18, u), c.z + .06), v(c.x - .01, c.y, c.z - .14), 40);
      return { focus: c, aper: 12, mood: ['room', 'candle', .4] };
    },
    // "In 2020, Russia said: an avalanche": from the side, a slab breaks above the tent and slides down on it
    avalanche({ t, s, lin: u }) {
      const k = ss(s.atW('avalanche') - .9, s.atW('avalanche') + .7, t); U.slab(k); U.tent({ glow: .5 * (1 - k) });
      cam(v(lerp(5.2, 4.6, u), lerp(1.9, 1.7, u), lerp(7.6, 7.0, u)), v(-.6, 1.6, -5.5), 50);
      if (k > .5) camera.position.y += Math.sin(t * 60) * .03 * (1 - k);
      return { focus: v(0, 1, -2), aper: 4, mood: ['night', 'grey', .35] };
    },
    // l12 not everyone believes it: the whole bare slope from above, the tent and the trails
    theories({ t, lin: u }) {
      U.tent({ found: 1, cut: [{ k: 1, open: 1 }, { k: 1, open: .8 }, { k: 1, open: .7 }] }); U.TRAILS.forEach(T => T.show());
      cam(v(lerp(-16, -14, u), lerp(9, 8.2, u), lerp(-8, -6, u)), gp(2, 22, 0), 42);
      return { focus: gp(1, 10, 0), aper: 3, mood: ['grey', 'grey', 0] };
    },

    // l13 the question: back at the tent in the storm, the canvas lit; we drift in, and on "cut" a blade breaks through again.
    // Its last frame is the first frame of the film (the knife a third of the way down): the video loops.
    loop_tent({ t, s, lin: u }) {
      const tc = s.atW('cut'), k = .5 * ss(tc - .1, s.t1, t) ** .8;
      U.tent({ cut: k > .002 ? [{ k, open: 0 }] : [], glow: 1, knife: k > .002 ? 0 : -1, wob: Math.sin(t * 31) * .12, shadow: 0 });
      const e = ss(0, 1, u);
      cam(V(v(3.4, 1.5, 6.0), v(2.0, 1.0, 3.5), e), V(v(-.4, .85, .2), v(-.32, .78, .45), e), lerp(42, 40, e));
      return { focus: v(-.24, .7, .55), aper: 10, mood: ['night', 'storm', .4] };
    },
  };
  return H;
}
