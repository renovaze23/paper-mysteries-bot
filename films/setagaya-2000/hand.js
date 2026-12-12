// The Setagaya case (2000): the hand-directed shots. Respect first: the family is never shown (a framed photo of four paper
// silhouettes stands for them), nothing violent is shown, and the man is a faceless black paper shadow, never a face.
// Light: the night rooms are lit only by what was on in the house that night: the computer screen, the freezer, the moon
// round the curtains. after() turns the sky light almost off in those shots, so the practicals carry the picture.
const PUNCH = { shadow_window: ['stayed', .14], photo_shadow: ['four', .1], clock_hours: ['hours', .16], pc_glow: ['1:18', .12], evidence_wide: ['everything', .12],
  no_match: ['match', .16], poster: ['name', .18], house_end: ['stayed', .1] };
const NIGHT_IN = new Set(['photo', 'photo_shadow', 'clock_hours', 'freezer_open', 'cups', 'pc_glow', 'screen', 'bath_window', 'first_aid', 'bath_dawn', 'clock_forever']);
export function moves(s) {
  const p = PUNCH[s.hand], m = p ? [s.atW(p[0]) - .04, s.atW(p[0]) + .12] : [];
  if (s.hand === 'freezer_open') for (let k = 0; k <= 6; k++) m.push(s.t0 + k * .1);   // the drawer's light comes up as it slides out
  if (s.hand === 'house_end') { const w = s.atW('stayed'); for (let k = 0; k <= 4; k++) m.push(w + .3 + k * .05); }   // the upstairs light goes out
  if (s.hand === 'print_scan') { for (let k = 0; k < 14; k++) m.push(s.t0 + k * .1); }
  return m;
}
export function setup(X) {
  const { THREE, camera, SETS, RIG, v, lerp, clamp, twos } = X, P = X.E0.P, E = X.E0;
  const T = SETS.tokyo_house, LV = T.LV, KT = T.KT, BT = T.BT, EV = T.EV, TAU = Math.PI * 2;
  const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const cam = (pos, tgt, fov) => { camera.fov = fov; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt); camera.updateProjectionMatrix(); };
  const hand = (t, a = 1) => { camera.position.x += Math.sin(t * 1.9) * .006 * a; camera.position.y += Math.sin(t * 1.4 + 1) * .005 * a; };
  const punch = (s, t) => { const p = PUNCH[s.hand]; if (!p) return; const w = s.atW(p[0]); if (t >= w) { camera.fov /= 1 + p[1] * (1 - .25 * ss(w, w + 1.5, t)); camera.updateProjectionMatrix(); } };
  const wv = (S, x, y, z) => v(S.position.x + x, y, S.position.z + z);
  const tx = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const card = (c, w, h, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx(c), transparent: true, alphaTest: .02, roughness: .95, side: THREE.DoubleSide, ...o }));
    m.castShadow = false; m.receiveShadow = false; X.scene.add(m); m.visible = false; return m; };

  // ---------- the man: a black paper cut-out, no face, no features; a thin rim where a light is behind him ----------
  function manPath(x, k = 1, seat = false) {   // standing, about 1.75 m: canvas 300 x 760
    x.beginPath();
    x.moveTo(150, 28); x.bezierCurveTo(196, 26, 214, 62, 210, 98); x.bezierCurveTo(208, 126, 196, 146, 186, 156);   // head, a hood's rounded crown
    x.lineTo(190, 172); x.bezierCurveTo(240, 180, 270, 196, 278, 236);   // the right shoulder
    x.lineTo(292, 420); x.lineTo(270, 428); x.lineTo(252, 300);   // right arm hangs
    if (seat) { x.lineTo(250, 470); x.lineTo(50, 470); }
    else { x.lineTo(244, 440); x.lineTo(228, 740); x.lineTo(168, 742); x.lineTo(152, 470); x.lineTo(136, 742); x.lineTo(76, 740); x.lineTo(58, 440); }
    x.lineTo(50, 300); x.lineTo(32, 428); x.lineTo(10, 420); x.lineTo(24, 236);
    x.bezierCurveTo(30, 196, 60, 180, 110, 172); x.lineTo(114, 156); x.bezierCurveTo(104, 146, 92, 126, 90, 98); x.bezierCurveTo(86, 62, 104, 26, 150, 28);
    x.closePath();
  }
  function manC({ rim = null, seat = false, blur = 0, col = '#0b0b0e' } = {}) {
    const H = seat ? 480 : 760, c = P.cv(300, H), x = c.getContext('2d');
    if (blur) x.filter = `blur(${blur}px)`;
    manPath(x, 1, seat); x.fillStyle = col; x.fill();
    if (!blur) {   // paper: a faint fibre texture and a slightly lighter cut edge
      x.save(); x.clip(); const R = P.mulberry ? P.mulberry(7) : Math.random; for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${.025 * (R() || .5)})`; x.fillRect(R() * 300, R() * H, 1 + R() * 2, 6 + R() * 20); } x.restore();
      x.strokeStyle = 'rgba(70,66,60,.9)'; x.lineWidth = 3; manPath(x, 1, seat); x.stroke(); }
    if (rim) { x.save(); manPath(x, 1, seat); x.clip(); x.strokeStyle = rim; x.lineWidth = 10; x.shadowColor = rim; x.shadowBlur = 18; manPath(x, 1, seat); x.stroke(); x.restore();
      x.fillStyle = seat ? 'rgba(0,0,0,1)' : 'rgba(0,0,0,0)'; if (seat) x.fillRect(0, 300, 300, 180); }   // only the head and shoulders catch the light
    return c;
  }
  const MAN = card(manC({ rim: 'rgba(150,200,255,.0)' }), .69, 1.75);   // standing in the lane, back to us
  const SEAT = card(manC({ seat: true, rim: 'rgba(140,200,255,.95)' }), .62, .99);   // at the computer, the screen behind him
  const SHADE = card(manC({ seat: true, blur: 9, col: 'rgba(40,18,6,.82)' }), .5, .8, { depthWrite: false });   // his shadow on the lit curtain
  // the evidence bag with the blood sample: a tube of dark red, labelled type A
  const bloodC = (() => { const c = P.cv(320, 320), x = c.getContext('2d'); x.fillStyle = 'rgba(235,240,244,.92)'; x.fillRect(30, 30, 260, 260); x.strokeStyle = '#8a9298'; x.lineWidth = 3; x.strokeRect(30, 30, 260, 260);
    x.fillStyle = '#c8282a'; x.fillRect(30, 30, 260, 34); x.fillStyle = '#fff'; x.font = 'bold 22px monospace'; x.fillText('EVIDENCE', 108, 55);
    x.save(); x.translate(160, 175); x.rotate(-.5); x.fillStyle = '#f4f4f0'; x.strokeStyle = '#333'; x.lineWidth = 3; x.beginPath(); x.roundRect(-22, -95, 44, 190, 20); x.fill(); x.stroke();
    x.fillStyle = '#5a0a0e'; x.beginPath(); x.roundRect(-19, -10, 38, 102, 17); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(-14, -80, 6, 150);
    x.fillStyle = '#2a4a8a'; x.fillRect(-26, -110, 52, 26); x.restore();
    x.fillStyle = '#1a1a1a'; x.font = 'bold 26px monospace'; x.fillText('TYPE A', 182, 270); return c; })();
  const BLOOD = card(bloodC, .26, .26); BLOOD.rotation.x = -Math.PI / 2;
  // the scanner bar for "again and again": a thin green light swept over the print
  const SCAN = new THREE.Mesh(new THREE.PlaneGeometry(.36, .012), new THREE.MeshBasicMaterial({ color: '#4ac080', transparent: true, opacity: .75 })); SCAN.rotation.x = -Math.PI / 2; X.scene.add(SCAN); SCAN.visible = false;
  // the computer screen: 1:18 AM
  const items = EV.userData.items, fz = KT.userData.freezer, fzL = KT.userData.freezerLight, fz0 = fz.position.z;
  const clk = LV.userData.clock, setClock = mins => { clk.mh.rotation.z = -mins / 60 * TAU; clk.hh.rotation.z = -mins / 720 * TAU; };
  const facing = (m, p) => { m.position.copy(p); m.rotation.set(0, Math.atan2(camera.position.x - p.x, camera.position.z - p.z), 0); };
  const place = (r, p) => { r.root.visible = true; r.root.position.copy(p); r.root.rotation.set(0, Math.atan2(camera.position.x - p.x, camera.position.z - p.z), 0); };
  const head = r => { r.root.updateWorldMatrix(true, true); return r.headG.getWorldPosition(v(0, 0, 0)); };
  let night = false; const hiddenT = [];
  // the freezer drawer: its box lowered so the ice-cream tubs show over its rim from above
  for (const o of fz.children) { const g = o.geometry?.parameters; if (!g) continue; if (Math.abs(g.width - .62) < .01) { o.scale.y = .55; o.position.y = .2; } if (Math.abs(g.width - .1) < .01) o.position.y = .36; }
  let gapM = null; BT.userData.window.traverse(o => { if (o.material?.isMeshBasicMaterial) gapM = o.material; });
  const L = { hemi: E.hemi, key: E.key, fill: E.fill };
  const after = k => () => { if (!night) return; L.hemi.intensity *= k; L.key.intensity *= k * .5; L.fill.intensity = 0; };

  const H = {
    _frame({ t, s }) {
      while (hiddenT.length) hiddenT.pop().visible = true; T.frame(t); SHADE.scale.setScalar(1); MAN.visible = SEAT.visible = SHADE.visible = BLOOD.visible = SCAN.visible = false;
      fz.position.z = fz0; fzL.intensity = 0; LV.userData.screen.material.emissiveIntensity = 1.1; gapM.color.set('#0c1a24'); T.curtain.material.emissiveIntensity = .9; night = NIGHT_IN.has(s.hand);
      BLOOD.visible = s.set === 'tokyo_house' && s.view0 && ['evidence', 'poster'].includes(s.view); BLOOD.position.set(239.95, .797, -.28);
    },
    // l1: across the lane at night, the house quiet, one warm window upstairs; a slow push
    house_open({ t, lin: u, s }) { cam(v(lerp(.7, .45, u), lerp(1.45, 1.55, u), lerp(10.8, 9.9, u)), v(-.1, 2.9, -1), 44); hand(t, .4); return { aper: 5 }; },
    // "an intruder": he stands in the dark lane, back to us, looking at the house
    shadow_lane({ t, lin: u }) { cam(v(lerp(-2.2, -2.0, u), 1.35, lerp(8.6, 8.2, u)), v(.2, 2.2, 0), 46); facing(MAN, v(-.6, 0, 4.6)); MAN.position.y = .875; MAN.visible = true; hand(t, .3); return { focus: v(-.6, 1.3, 4.6), aper: 9 }; },
    // "a family of four": only their photo on the shelf, four paper silhouettes, in the screen's blue
    // l1 the hook: the family's photo on the shelf by the New Year rice cakes; a man's shadow slides over it and covers it on "four"
    photo_shadow({ t, lin: u, s }) {
      cam(wv(LV, lerp(-.3, -.32, u), lerp(1.52, 1.48, u), lerp(-.6, -.85, u)), wv(LV, -.38, 1.36, -2.02), 42); punch(s, t);
      const k = ss(s.t0 + .1, s.atW('four') + .1, t); SHADE.visible = true; SHADE.material.opacity = .9 * ss(s.t0, s.t0 + .3, t);
      SHADE.scale.setScalar(.75); SHADE.position.copy(wv(LV, lerp(.25, -.22, k), 1.42, -1.99)); SHADE.rotation.set(0, 0, 0);
      return { focus: wv(LV, -.25, 1.38, -2.02), aper: 16, after: after(.2) };
    },
    photo({ t, lin: u }) { cam(wv(LV, lerp(-.1, -.16, u), 1.42, lerp(-1.05, -1.3, u)), wv(LV, -.25, 1.37, -2.02), 34); hand(t, .3); return { focus: wv(LV, -.25, 1.38, -2.02), aper: 18, after: after(.2) }; },
    // "and then he didn't leave": close on the lit curtain; his shadow drifts in and stops dead on "leave"
    shadow_window({ t, lin: u, s }) {
      cam(v(lerp(-1.05, -1.2, u), lerp(3.05, 3.2, u), lerp(4.4, 3.9, u)), v(-1.4, 4.1, 0), 32); punch(s, t);
      const w = s.atW('stayed'), k = ss(s.t0, w, t); SHADE.visible = true; SHADE.material.opacity = ss(s.t0, s.t0 + .35, t); SHADE.position.set(lerp(-1.72, -1.38, k), 4.0 + Math.sin(t * 1.3) * .004, .075); SHADE.rotation.set(0, 0, 0);
      return { focus: v(-1.4, 4.1, .06), aper: 10 };
    },
    // l2 "for hours": the wall clock, its hands racing round in the dark
    clock_hours({ t, lin: u, s }) { cam(wv(LV, lerp(-.85, -.95, u), lerp(1.6, 1.68, u), lerp(-.35, -.7, u)), wv(LV, -1.15, 1.7, -2.19), 38); punch(s, t);
      setClock(78 + 540 * ss(s.t0, s.t1, t) ** 1.4); return { focus: wv(LV, -1.2, 1.85, -2.19), aper: 16, after: after(.25) }; },
    // l3: the kitchen dark; the freezer drawer slides out and its cold light spills over the floor
    freezer_open({ t, lin: u, s }) {
      const k = ss(s.t0, s.t0 + .6, t); fz.position.z = fz0 + .42 * k; fzL.intensity = 1.1 * k;
      cam(wv(KT, lerp(1.05, 1.15, u), lerp(1.95, 1.85, u), lerp(.35, .15, u)), wv(KT, 1.6, .35, -1.0), 46); hand(t, .3);
      return { focus: wv(KT, 1.6, .45, -1.0), aper: 12, after: after(.15) };
    },
    // "and ate their ice cream": the table, the cups he left, the spoons still in them; the freezer light from the side
    cups({ t, lin: u }) { fz.position.z = fz0 + .42; fzL.intensity = 1.1;
      cam(wv(KT, lerp(-.7, -.66, u), lerp(1.3, 1.25, u), lerp(.55, .48, u)), wv(KT, -.38, .78, -.04), 36); hand(t, .3); return { focus: wv(KT, -.4, .79, -.03), aper: 20, after: after(.5) }; },
    // l4 "at 1:18": the living room black but for the screen; he sits at it, back to us, the screen lighting his outline
    pc_glow({ t, lin: u, s }) {
      cam(wv(LV, lerp(.35, .55, u), lerp(1.45, 1.4, u), lerp(1.3, .85, u)), wv(LV, 1.4, 1.0, -1.7), 42); punch(s, t);
      SEAT.visible = true; SEAT.position.copy(wv(LV, 1.4, .45 + .495, -1.32)); SEAT.rotation.set(0, Math.atan2(camera.position.x - SEAT.position.x, camera.position.z - SEAT.position.z), 0);
      return { focus: wv(LV, 1.4, 1.1, -1.4), aper: 14, after: after(.12) };
    },
    // "the family computer went online": the screen, the dial-up box, 1:18 AM
    screen({ t, lin: u }) { cam(wv(LV, 1.4, lerp(1.1, 1.08, u), lerp(-1.0, -1.1, u)), wv(LV, 1.4, 1.0, -1.73), 40); hand(t, .2); LV.userData.screen.material.emissiveIntensity = .35; LV.userData.glow.intensity = 0; return { focus: wv(LV, 1.4, 1.01, -1.725), aper: 4, after: after(.12) }; },
    // l5: the lane, poles and wires, the vending machine glowing; the title line
    lane({ t, lin: u }) { cam(v(lerp(-3.6, -3.1, u), 1.6, lerp(5.7, 5.3, u)), v(4.6, 2.3, 1.2), 50); hand(t, .3); facing(MAN, v(.6, 0, 4.0)); MAN.position.y = .875; MAN.visible = true; return { focus: v(.6, 1.3, 4.0), aper: 4 }; },   // he stands in the lane, back to us, looking at the house
    lane_map({ t, lin: u }) { cam(v(-3.0, 1.6, 5.2), v(4.6, 2.3, 1.2), 50); return { aper: 3 }; },
    // l6: from the dark park, up at the side of the house: the small window high up, open
    park_side({ t, lin: u }) { cam(v(lerp(-8.2, -7.9, u), 1.3, lerp(-1.2, -1.7, u)), v(-3.5, 4.0, -3.6), 44); for (const cr of T.trees) { const g = cr.parent; if (Math.hypot(g.position.x - camera.position.x, g.position.z - camera.position.z) < 2.6) { g.visible = false; hiddenT.push(g); } }; hand(t, .4); return { focus: v(-3.5, 4.3, -3.6), aper: 8 }; },
    // "bathroom window": inside, the window slid open on the night, the screen gone, a branch outside
    bath_window({ t, lin: u }) { cam(wv(BT, lerp(.6, .5, u), lerp(1.3, 1.35, u), lerp(1.0, .8, u)), wv(BT, -.05, 1.2, -1.0), 50); hand(t, .3); return { focus: wv(BT, .3, 1.75, -1.07), aper: 10, after: after(.3) }; },
    // l7 "he was hurt": the first-aid box on the floor, lid open, the bandage unwound, in the screen's blue
    first_aid({ t, lin: u }) { cam(wv(LV, lerp(.55, .45, u), lerp(1.25, 1.15, u), lerp(.35, .15, u)), wv(LV, -.15, .1, -.85), 44); hand(t, .3); return { focus: wv(LV, -.1, .1, -.95), aper: 18, after: after(.15) }; },
    // l8 "when he finally left": the same window, the sky beyond it going grey
    bath_dawn({ t, lin: u }) { cam(wv(BT, lerp(.2, .1, u), 1.45, lerp(.55, .75, u)), wv(BT, .3, 1.72, -1.07), 40); gapM.color.set('#0c1a24').lerp(new THREE.Color('#6a7a9a'), .3 + .5 * u); return { focus: wv(BT, .3, 1.75, -1.07), aper: 10, mood: ['night', 'dawn', .35 * u], after: after(.4) }; },
    // "he left almost everything behind": the evidence table, all of it
    evidence_wide({ t, lin: u, s }) { cam(v(240, lerp(2.55, 2.45, u), lerp(.75, .55, u)), v(240, .78, -.62), 52); punch(s, t); return { focus: v(240, .8, -.6), aper: 6 }; },
    // l9 "his fingerprints": straight down on the latent print card
    ev_print({ t, lin: u }) { const c = items.print.getWorldPosition(v(0, 0, 0)); cam(v(c.x, lerp(1.4, 1.3, u), c.z + .22), v(c.x, .79, c.z - .14), 36); return { focus: v(c.x, .79, c.z - .14), aper: 10 }; },
    // "his blood": the sample, type A
    ev_blood({ t, lin: u }) { cam(v(239.95, lerp(1.4, 1.32, u), -.05), v(239.95, .79, -.38), 36); return { focus: v(239.95, .8, -.4), aper: 10 }; },
    // "his jacket, his hat, his bag": the camera steps along the table, landing on each word
    ev_things({ t, s }) {
      const tj = s.atW('jacket'), th = s.atW('hat'), tb = s.atW('bag'), xs = [238.85, 239.65, 240.35], zs = [-.65, -.85, -.6];
      const k = t < th ? ss(tj - .15, th - .05, t) : 1 + ss(th - .05, tb - .05, t), i = Math.min(1, Math.floor(k)), f = k - i;
      const x = lerp(xs[i], xs[Math.min(2, i + 1)], f), z = lerp(zs[i], zs[Math.min(2, i + 1)], f);
      cam(v(x, 1.75, z + .7), v(x, .79, z), 42); return { focus: v(x, .8, z), aper: 10 };
    },
    // l10: the grandmother walks from her door to theirs (the engine walks her); the camera low across the lane
    grandma_walk({ t, lin: u }) { const gp = RIG.grandma.root.position; cam(v(gp.x + 1.6, 1.45, gp.z + 4.6), v(gp.x - .4, 1.25, gp.z), 40); return { focus: head(RIG.grandma), aper: 8 }; },
    // "found them": the family's front door, the New Year wreath; we stop at the door
    door_morning({ t, lin: u }) { cam(v(lerp(1.75, 1.65, u), 1.45, lerp(3.1, 2.6, u)), v(1.5, 1.3, 0), 40); return { focus: v(1.5, 1.4, .1), aper: 12 }; },
    // l11: two detectives behind the table, looking over his things
    detectives({ t, lin: u }) {
      const d1 = RIG.det1, d2 = RIG.det2;
      cam(v(lerp(240.25, 240.1, u), 1.6, lerp(2.2, 1.95, u)), v(240.05, 1.2, -1.0), 48);
      place(d1, v(239.35, 0, -1.55)); place(d2, v(240.75, 0, -1.6));
      d1.face({ emo: 'worried', look: [.3, -.6], k: twos(t) }); d2.face({ emo: 'puzzled', look: [-.3, -.6], k: twos(t) });
      return { focus: v(240, 1.4, -1.5), aper: 8 };
    },
    // "again and again": the print under a scanner bar, sweeping, sweeping
    print_scan({ t, lin: u, s }) {
      const c = items.print.getWorldPosition(v(0, 0, 0)); cam(v(c.x, 1.25, c.z + .2), v(c.x, .79, c.z - .14), 32);
      const ph = ((t - s.t0) / .7) % 1, z = c.z - .3 + ph * .32; SCAN.visible = true; SCAN.position.set(c.x, .802, z);
      return { focus: v(c.x, .79, c.z - .14), aper: 10 };
    },
    // l12 "not one match": the print again, the stamp comes down (the overlay)
    no_match({ t, lin: u, s }) { const c = items.print.getWorldPosition(v(0, 0, 0)); cam(v(c.x, 1.32, c.z + .26), v(c.x, .79, c.z - .14), 38); punch(s, t); return { focus: v(c.x, .79, c.z - .14), aper: 6 }; },
    // l13: the law's page over the table, soft behind it
    law({ t, lin: u }) { cam(v(240, lerp(1.7, 1.6, u), lerp(1.2, 1.0, u)), v(240, .8, -.6), 46); return { focus: v(240, .8, -.6), aper: 1.5 }; },
    // "so his case can never expire": the clock again, running and running
    clock_forever({ t, lin: u, s }) { cam(wv(LV, lerp(-1.35, -1.25, u), lerp(1.55, 1.6, u), lerp(-.5, -.8, u)), wv(LV, -1.2, 1.78, -2.19), 40); setClock(200 + 900 * (t - s.t0) + 300 * (t - s.t0) ** 2); return { focus: wv(LV, -1.2, 1.85, -2.19), aper: 16, after: after(.25) }; },
    // l14 "twenty-six years later": the lane at night, the counter
    lane_years({ t, lin: u }) { cam(v(lerp(-2.4, -2.8, u), 1.55, lerp(5.3, 5.6, u)), v(4.6, 2.2, 1.2), 50); return { aper: 3 }; },
    // "police still have his fingerprints, his blood, his clothes": a slow drift over the whole table
    ev_pan({ t, lin: u }) { cam(v(lerp(239.0, 241.0, u), 1.75, .35), v(lerp(239.2, 240.8, u), .79, -.7), 46); return { focus: v(lerp(239.2, 240.8, u), .8, -.7), aper: 8 }; },
    // l15 "everything except his name": the poster, a black shape and NAME: ?
    poster({ t, lin: u, s }) { cam(v(240, 1.1, lerp(.35, -.2, u)), v(240, 1.08, -1.98), 40); punch(s, t); return { focus: v(240, 1.1, -1.98), aper: 10 }; },
    // l16 "so who was the man who stayed?": the house again, his shadow still on the curtain; then the light goes out
    house_end({ t, lin: u, s }) {
      cam(v(lerp(.45, .35, u), lerp(1.55, 1.6, u), lerp(9.9, 9.4, u)), v(-.4, 3.1, -1), 42); punch(s, t);
      const off = s.atW('stayed') + .35; SHADE.visible = t < off; SHADE.material.opacity = 1; SHADE.position.set(-1.38, 4.0, .075); SHADE.rotation.set(0, 0, 0);
      T.curtain.material.emissiveIntensity = t < off ? .9 : 0;
      return { aper: 5 };
    },
  };
  return H;
}
