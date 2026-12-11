// The Ellen Austin (1881): the hand-directed shots. The engine stages each shot from film.json, then the function named in
// the shot's "hand" finishes the frame. Ships ride the swell, so cameras and people on deck are given in the ship's own
// frame (x across, y up from the keel line, z along: +z the bow) and turned into the world every frame.
// SHIP = the derelict (no name on her), OTHER = the Ellen Austin, BOAT = the ship's boat.
// editing: a snap punch-in on the word that lands each beat
const PUNCH = { crew_vanish: ['vanished', .16], captain_shock: ['gone', .2], captain_storm: ['lost', .12], captain_fine: ['missing', .12], spyglass_end: ['aboard', .14] };
// the picture gate should read a punch-in as a move, not a cut
export function moves(s) { const p = PUNCH[s.hand], m = p ? [s.atW(p[0]) - .04, s.atW(p[0]) + .12] : [];
  if (s.hand === 'spyglass_view') { const d = (s.t1 - s.t0) / 3; for (let k = 0; k <= 8; k++) m.push(s.t0 + d * k / 8); }   // the glass irises open
  if (s.hand === 'storm_hit') { const w = s.atW('storm'); for (let k = -8; k <= 6; k++) m.push(w + k * .05); }   // the lightning's double flash
  if (s.hand === 'never_seen') { const w = s.atW('never'); for (let k = -4; k <= 8; k++) m.push(w + k * .1); }   // the shimmer on "never"
  return m; }
export function setup(X) {
  const { THREE, camera, SETS, RIG, v, lerp, clamp, twos, walk, P: TP } = X, P = X.E0.P;
  const O = SETS.open_sea, SHIP = O.SHIP, OTHER = O.OTHER, BOAT = O.BOAT, M = SETS.manor;
  const CAP = RIG.captain, S1 = RIG.sailor1, S2 = RIG.sailor2, S3 = RIG.sailor3;
  const W = (obj, p) => { obj.updateWorldMatrix(true, false); return obj.localToWorld(v(p[0], p[1], p[2])); };
  const face = r => { r.root.updateWorldMatrix(true, false); const p = r.root.getWorldPosition(v(0, 0, 0)), pr = r.root.parent ? r.root.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion(), py = new THREE.Euler().setFromQuaternion(pr, 'YXZ').y; r.root.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) - py; };
  const cam = (pos, tgt, fov) => { camera.fov = fov; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt); camera.updateProjectionMatrix(); for (const r of Object.values(RIG)) if (r && r.root && r.root.visible) face(r); };
  const camL = (ship, p, t, fov) => cam(W(ship.body, [p[0], ship.deckY(p[2]) + p[1], p[2]]), W(ship.body, [t[0], ship.deckY(t[2]) + t[1], t[2]]), fov);
  const hand = (t, a = 1) => { camera.position.x += Math.sin(t * 1.9) * .015 * a; camera.position.y += Math.sin(t * 1.4 + 1) * .012 * a; };
  const head = r => { r.root.updateWorldMatrix(true, true); return r.headG.getWorldPosition(v(0, 0, 0)); };
  // stand someone on a ship's deck at (x, z) in its frame
  const onDeck = (r, ship, x, z) => { r.root.visible = true; const w = W(ship.body, [x, ship.deckY(z), z]); if (r.root.parent) { r.root.parent.updateWorldMatrix(true, false); r.root.parent.worldToLocal(w); } r.root.position.copy(w); face(r); };
  const hide = (...rs) => rs.forEach(r => r && (r.root.visible = false));

  // ---------- the spyglass: a black mask with a round hole, a thin brass rim, held in front of the lens ----------
  const glassC = (() => { const c = P.cv(576, 1024), x = c.getContext('2d'), R = 250; x.fillStyle = '#050403'; x.fillRect(0, 0, 576, 1024);
    x.globalCompositeOperation = 'destination-out'; const g = x.createRadialGradient(288, 470, R - 26, 288, 470, R); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.beginPath(); x.arc(288, 470, R, 0, Math.PI * 2); x.fill(); x.globalCompositeOperation = 'source-over';
    x.strokeStyle = 'rgba(201,163,90,.9)'; x.lineWidth = 7; x.beginPath(); x.arc(288, 470, R + 2, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(288, 470 - R + 30); x.lineTo(288, 470 + R - 30); x.moveTo(288 - R + 30, 470); x.lineTo(288 + R - 30, 470); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glassC, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  glass.renderOrder = 999; glass.frustumCulled = false; X.scene.add(glass); glass.visible = false;
  function spyglass(k = 1) {   // put the mask .3 m in front of the lens, big enough to cover the frame's width
    const d = .3, h = 2 * d * Math.tan(camera.fov * Math.PI / 360), w = h * camera.aspect;
    glass.visible = true; glass.position.copy(camera.position).add(camera.getWorldDirection(v(0, 0, 0)).multiplyScalar(d)); glass.quaternion.copy(camera.quaternion);
    glass.scale.set(w * 1.04 * (1 + (1 - k) * 2), h * 1.04 * (1 + (1 - k) * 2), 1); }
  // a knit cap left on the empty deck
  const capC = (() => { const c = P.cv(256, 160), x = c.getContext('2d'); x.fillStyle = '#2a2a30'; x.strokeStyle = '#111'; x.lineWidth = 6;
    x.beginPath(); x.moveTo(30, 130); x.quadraticCurveTo(128, -40, 226, 130); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#3a3a44'; x.fillRect(26, 112, 204, 30); x.strokeRect(26, 112, 204, 30); return c; })();
  // her cargo, lashed by the main hatch: barrels and crates, dry and untouched
  for (const [x, z] of [[1.6, -.2], [1.6, .5], [1.95, .15], [-1.6, 1.4]]) X.barrel(v(x, SHIP.deckY(z), z), SHIP.body);
  for (const [x, z, k] of [[1.6, 1.4, .7], [-1.6, -.3, .75], [-1.55, .5, .6]]) X.crate(v(x, SHIP.deckY(z), z), k, SHIP.body);
  // the captain's brass spyglass, drawn side-on: eyepiece at his eye, the tube out to his raised left hand
  const teleC = (() => { const c = P.cv(640, 120), x = c.getContext('2d'); x.lineJoin = 'round'; x.strokeStyle = '#1a120a'; x.lineWidth = 6;
    const seg = (x0, x1, h0, h1, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(x0, 60 - h0); x.lineTo(x1, 60 - h1); x.lineTo(x1, 60 + h1); x.lineTo(x0, 60 + h0); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = 'rgba(255,240,190,.55)'; x.fillRect(Math.min(x0, x1) + 8, 60 - Math.max(h0, h1) * .55, Math.abs(x1 - x0) - 16, 5); };
    seg(20, 250, 46, 40, '#b8862e'); seg(250, 430, 36, 31, '#c9973a'); seg(430, 590, 27, 23, '#d6a848');
    x.fillStyle = '#5a3a1a'; x.fillRect(40, 14, 26, 92); x.strokeRect(40, 14, 26, 92); x.fillRect(236, 20, 18, 80); x.strokeRect(236, 20, 18, 80); x.fillRect(418, 29, 14, 62); x.strokeRect(418, 29, 14, 62);
    x.fillStyle = '#2a1c10'; x.fillRect(590, 42, 30, 36); x.strokeRect(590, 42, 30, 36);
    x.fillStyle = '#1f3448'; x.beginPath(); x.ellipse(20, 60, 12, 46, 0, 0, Math.PI * 2); x.fill(); x.stroke(); x.fillStyle = 'rgba(190,230,255,.6)'; x.beginPath(); x.ellipse(18, 44, 4, 12, 0, 0, Math.PI * 2); x.fill();
    return c; })();
  // the wheel's pedestal: moved to the wheel's forward side for the stern shot, so it stands behind the wheel, not in front
  let ped = null; SHIP.body.traverse(o => { const g = o.geometry?.parameters; if (o.isMesh && g && Math.abs((g.height ?? 0) - .9) < .01 && Math.abs((g.width ?? 0) - .5) < .01 && Math.abs(o.position.z + 14.6) < .05) ped = o; });
  const pedZ = ped ? ped.position.z : 0;
  // clear the near foreground: anything of the ship's (a headsail's foot, a stay) within R of the lens and above head height is hidden for this frame
  const hidden = [];
  function clearNear(ship, R = 2.5) { camera.updateMatrixWorld(); ship.body.traverse(o => { if (!o.isMesh || !o.visible || o === cap || o.geometry.type === 'CylinderGeometry') return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const c = o.localToWorld(g.boundingSphere.center.clone()), r = g.boundingSphere.radius * o.getWorldScale(v(0, 0, 0)).x;
    if (c.distanceTo(camera.position) - r < R && c.y > camera.position.y - .2) { o.visible = false; hidden.push(o); } }); }
  const tele = X.cardFlat(teleC, .8, .15, v(0, 0, 0), CAP.bodyG); tele.visible = false;
  function spyUp(k = 1) {   // raise the glass: right arm down, left arm out to hold the far end, the tube level with his eye
    CAP.drop && CAP.drop('binoculars'); CAP.shR.rotation.z = .12; CAP.shL.rotation.z = -2.0 * k;
    tele.visible = true; tele.position.set(-.43, 1.215, .07); tele.rotation.set(0, 0, 0); }
  const cap = X.cardFlat(capC, .6, .37, v(0, 0, 0), SHIP.body, { side: THREE.DoubleSide }); cap.visible = false;

  const H = {
    _frame({ s }) { while (hidden.length) hidden.pop().visible = true; if (ped) ped.position.z = pedZ; glass.visible = false; cap.visible = false; tele.visible = false; },
    // l1: close on the captain at the rail of the Ellen Austin, the glass to his eyes, the sea bright behind him
    spyglass_captain({ t, lin: u }) {
      onDeck(CAP, OTHER, -2.7, -6.2); CAP.face({ emo: 'curious', look: [-1, 0], k: twos(t) }); spyUp();
      camL(OTHER, [-.55, 1.75, lerp(-4.1, -4.4, u)], [-2.7, 1.45, -6.2], 40); hand(t, .5);
      return { focus: head(CAP), aper: 18 };
    },
    // what he sees: the derelict through the glass, yawing on the swell, nobody at her wheel
    spyglass_view({ t, lin: u }) { const c = W(SHIP.body, [0, SHIP.deckY(0) + 6, 0]); cam(v(c.x + 52, 3.2 + Math.sin(t * 1.7) * .25, c.z + 34), v(c.x + Math.sin(t * .9) * .6, c.y + .5, c.z), 30); spyglass(clamp(u * 3)); return { aper: 2 }; },
    // his men row across to her: low on the water beside the boat, the derelict's black side towering over them
    row_over({ t, lin: u }) {
      const bp = BOAT.G.position; cam(v(bp.x + 3.6, 1.15, bp.z + 3.8 - u * .4), v(bp.x - 1.2, 2.6, bp.z - 2.0), 44); hand(t, .6);
      return { focus: head(S2), aper: 14 };
    },
    // l2: days later: the three on her forward deck, by the hatch; on "vanished" they go
    crew_vanish({ t, lin: u, s }) {
      for (const [r, x, z] of [[S3, -.42, 10.5], [S2, .15, 9.5], [S1, .8, 10.4]]) if (r.root.visible || t < s.atW('vanished')) { const was = r.root.visible; onDeck(r, SHIP, x, z); r.root.visible = was; }
      camL(SHIP, [.2, 1.4, lerp(14.2, 13.8, u)], [.15, 1.12, 9.8], 48); clearNear(SHIP); hand(t, .5);
      return { focus: W(SHIP.body, [.2, SHIP.deckY(10) + 1.2, 9.9]), aper: 14 };
    },
    // l3: the Ellen Austin herself, close on her bow wave and her name
    ellen_wide({ t, lin: u }) {
      O.sail(OTHER, t, 60, 40, .9, { roll: 1 });
      camL(OTHER, [lerp(7.6, 9.6, u), lerp(1.2, 1.6, u), lerp(14.6, 16.2, u)], [3.2, lerp(.8, 1.6, u), 11.2], 40); hand(t, .4);
      return { aper: 6 };
    },
    // l4: the derelict looked perfect: sunlit, every sail drawing
    derelict_perfect({ t, lin: u }) { camL(SHIP, [lerp(13, 12, u), 1.5, lerp(16, 14.5, u)], [0, 8, 0], 50); return { aper: 6 }; },
    // sails set: from the deck, looking up the foremast at the full sails
    sails_up({ t, lin: u }) { camL(SHIP, [1.8, 1.4, -.6], [0, lerp(12, 16, u), 8.2], 56); return { aper: 6 }; },
    // cargo dry: down by the open main hatch, the barrels stowed
    cargo({ t, lin: u }) { camL(SHIP, [lerp(3.2, 3.0, u), 2.3, lerp(-4.4, -3.9, u)], [.6, .4, .9], 46); return { focus: W(SHIP.body, [1.6, SHIP.deckY(.3) + .5, .3]), aper: 12 }; },
    // not one soul: high over the stern, the wheel turning by itself
    empty_wheel({ t, lin: u }) {
      SHIP.wheel.rotation.z = Math.sin(t * 1.3) * .9 + t * .4; if (ped) ped.position.z = -14.0;
      camL(SHIP, [lerp(1.9, 1.6, u), 2.1, lerp(-17.3, -16.9, u)], [0, 1.45, -14.3], 42); return { focus: SHIP.wheel.getWorldPosition(v(0, 0, 0)), aper: 14 };
    },
    // l5: the captain sends them: close, pointing across the water
    captain_orders({ t, lin: u }) {
      onDeck(CAP, OTHER, -2.7, -6.2); CAP.face({ emo: 'proud', look: [-1, 0], k: twos(t) });
      camL(OTHER, [-.55, 1.7, lerp(-4.1, -4.4, u)], [-2.7, 1.35, -6.2], 42); hand(t, .5); return { focus: head(CAP), aper: 16 };
    },
    // the two ships sailing on together, close enough to hail
    side_by_side({ t, lin: u }) {
      O.sail(SHIP, t, 0, 0, .9, { roll: 1 }); O.sail(OTHER, t, -14, -12, .9, { roll: 1 });
      cam(v(lerp(26, 24, u), 5, lerp(-22, -20, u)), v(-6, 5, -2), 46); return { aper: 5 };
    },
    // l6: the storm: the derelict heeling in the rain, lightning on "storm"
    storm_hit({ t, lin: u }) { return {}; },
    captain_storm({ t, lin: u }) {
      onDeck(CAP, OTHER, -2.7, -6.2); CAP.face({ emo: 'scared', look: [-1, -.2], k: twos(t) });
      camL(OTHER, [-.55, 1.65, lerp(-4.1, -4.4, u)], [-2.7, 1.4, -6.2], 42); hand(t, 1.4); return { focus: head(CAP), aper: 16 };
    },
    // l7: out of the fog, the derelict again
    fog_return({ t, lin: u }) { return {}; },
    // l8: her deck empty: the hatch, the rope, a knit cap rolling in the scuppers
    deck_empty({ t, lin: u }) {
      cap.visible = true; cap.position.set(.3, SHIP.deckY(9.6) + .01, 9.6); cap.rotation.set(-1.15, 0, .25);
      camL(SHIP, [.2, 1.4, lerp(14.2, 13.9, u)], [.15, .95, 9.8], 48); clearNear(SHIP); hand(t, .5);
      return { focus: W(SHIP.body, [.3, SHIP.deckY(9.6), 9.6]), aper: 14 };
    },
    captain_shock({ t, lin: u }) { return { aper: 20 }; },
    // l9: a second crew rows away toward her
    second_crew({ t, lin: u }) { return {}; },
    never_seen({ t, lin: u }) { return {}; },
    // l10: the twist: the Ellen Austin sailing on in sunshine, the register over her
    safe_arrival({ t, lin: u }) {
      hide(); O.sail(OTHER, t, 0, 0, .9, { roll: 1 }); SHIP.G.visible = false;
      camL(OTHER, [lerp(16, 15, u), 2.0, lerp(24, 22.5, u)], [0, 7, 2], 48); return { aper: 6 };
    },
    captain_fine({ t, lin: u }) {
      onDeck(CAP, OTHER, -2.7, -6.2); CAP.face({ emo: 'smug', look: [-1, 0], k: twos(t) });
      camL(OTHER, [-.55, 1.7, lerp(-4.1, -4.4, u)], [-2.7, 1.35, -6.2], 42); hand(t, .4); return { focus: head(CAP), aper: 16 };
    },
    tale_print({ t, lin: u }) { return {}; },
    made_up({ t, lin: u }) { return { aper: 6 }; },
    // the end: back on the captain at his glass: it loops into the first frame
    spyglass_end({ t, lin: u }) {
      onDeck(CAP, OTHER, -2.7, -6.2); CAP.face({ emo: 'curious', look: [-1, 0], k: twos(t) }); spyUp();
      camL(OTHER, [-.55, 1.75, lerp(-4.1, -4.4, u)], [-2.7, 1.45, -6.2], 40); hand(t, .5);
      return { focus: head(CAP), aper: 18 };
    },
  };
  // ---------- light: a golden afternoon for the legend, cold for the loss, bright again for the record ----------
  const GOLD = ['day', 'dusk', .3], COLD = ['grey', 'storm', .35], BRIGHT = ['day', 'dusk', .15];
  const MOOD = { spyglass_captain: GOLD, spyglass_view: GOLD, row_over: GOLD, crew_vanish: ['day', 'grey', .45], ellen_wide: GOLD, derelict_perfect: GOLD, sails_up: GOLD, cargo: GOLD,
    empty_wheel: ['day', 'grey', .3], captain_orders: GOLD, side_by_side: GOLD, deck_empty: COLD, captain_shock: COLD, second_crew: ['grey', 'grey', 0], never_seen: COLD,
    safe_arrival: BRIGHT, captain_fine: BRIGHT, spyglass_end: GOLD };
  // a soft warm key from just left of the lens on faces in close-up, so they read bright and round against the sea
  const key = new THREE.PointLight('#ffd9a8', 0, 6, 1.5); X.scene.add(key);
  const FACES = new Set(['spyglass_captain', 'captain_orders', 'captain_storm', 'captain_shock', 'captain_fine', 'spyglass_end', 'crew_vanish', 'row_over', 'second_crew']);
  for (const r of [CAP, S1, S2, S3]) r && r.root.traverse(o => { if (o.isMesh) o.receiveShadow = false; });   // no rigging shadows striping across faces
  // editing: a snap punch-in on the word that lands each beat
  const out = { _frame(a) { key.intensity = 0; H._frame(a); } };
  for (const [k, f] of Object.entries(H)) if (k !== '_frame') out[k] = a => { const r = f(a) || {};
    if (MOOD[k] && !r.mood) r.mood = MOOD[k];
    if (PUNCH[k]) { const w = a.s.atW(PUNCH[k][0]); if (w != null) { const q = clamp((a.t - w + .04) / .16); camera.fov *= 1 - PUNCH[k][1] * q * q * (3 - 2 * q); camera.updateProjectionMatrix(); } }
    if (FACES.has(k)) { const d = camera.getWorldDirection(v(0, 0, 0)), side = v(-d.z, 0, d.x).normalize(); key.position.copy(camera.position).addScaledVector(side, -.9).add(v(0, .5, 0)); key.intensity = k === 'captain_storm' ? 1.2 : 3.0; }
    return r; };
  return out;
}
// sound cues: oars in the water, the hull creaking
export function events({ SH0 }) {
  const E = [];
  for (const s of SH0) if (s.hand === 'row_over' || s.hand === 'second_crew') E.push({ t: s.t0 + .1, type: 'oars', dur: s.t1 - s.t0 });
  return E;
}
