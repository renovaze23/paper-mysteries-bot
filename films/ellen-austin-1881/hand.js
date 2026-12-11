// The Ellen Austin (1881): the hand-directed shots. The engine stages each shot from film.json, then the function named in
// the shot's "hand" finishes the frame. Ships ride the swell, so cameras and people on deck are given in the ship's own
// frame (x across, y up from the keel line, z along: +z the bow) and turned into the world every frame.
// SHIP = the derelict (no name on her), OTHER = the Ellen Austin, BOAT = the ship's boat.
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
  const cap = X.cardFlat(capC, .42, .26, v(0, 0, 0), SHIP.body, { side: THREE.DoubleSide }); cap.visible = false;

  return {
    _frame({ s }) { glass.visible = false; cap.visible = false; },
    // l1: close on the captain at the rail of the Ellen Austin, the glass to his eyes, the sea bright behind him
    spyglass_captain({ t, lin: u }) {
      onDeck(CAP, OTHER, -2.7, -6.2); CAP.face({ emo: 'curious', look: [-1, 0], k: twos(t) });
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
      for (const [r, x, z] of [[S1, -1.2, 10.2], [S2, .3, 9.3], [S3, 1.5, 10.6]]) if (r.root.visible || t < s.atW('vanished')) { const was = r.root.visible; onDeck(r, SHIP, x, z); r.root.visible = was; }
      camL(SHIP, [.4, 1.55, lerp(14.2, 13.8, u)], [.1, 1.15, 9.6], 46); hand(t, .5);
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
      SHIP.wheel.rotation.z = Math.sin(t * 1.3) * .9 + t * .4;
      camL(SHIP, [lerp(-1.6, -1.3, u), 3.1, -16.8], [0, 1.0, -14.3], 46); return { focus: SHIP.wheel.getWorldPosition(v(0, 0, 0)), aper: 14 };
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
      cap.visible = true; cap.position.set(.3, SHIP.deckY(9.6) + .01, 9.6); cap.rotation.set(-Math.PI / 2, 0, Math.sin(t * .8) * .2);
      camL(SHIP, [.4, 1.55, lerp(14.2, 13.9, u)], [.1, .9, 9.6], 46); hand(t, .5);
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
      onDeck(CAP, OTHER, -2.7, -6.2); CAP.face({ emo: 'curious', look: [-1, 0], k: twos(t) });
      camL(OTHER, [-.55, 1.75, lerp(-4.1, -4.4, u)], [-2.7, 1.45, -6.2], 40); hand(t, .5);
      return { focus: head(CAP), aper: 18 };
    },
  };
}
// sound cues: oars in the water, the hull creaking
export function events({ SH0 }) {
  const E = [];
  for (const s of SH0) if (s.hand === 'row_over' || s.hand === 'second_crew') E.push({ t: s.t0 + .1, type: 'oars', dur: s.t1 - s.t0 });
  return E;
}
