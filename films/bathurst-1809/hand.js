// Benjamin Bathurst (1809): the hand-directed shots. The engine stages each shot from film.json, then the function named in
// the shot's "hand" finishes the frame: camera, acting, props and light. _frame runs every frame and resets our own props.

export function setup(X) {
  const { THREE, scene, camera, SETS, RIG, CAST, v, ss, lerp, clamp, twos, walk, mat, box, cardMesh } = X, P = X.E0.P;
  const Y = SETS.inn_yard, T = SETS.town, F = SETS.farm, M = SETS.manor;
  const HX = Y.HEAD.x;   // where the horses' heads are (x); the team stands at z -6.15 / -7.05
  const I = SETS.interiors?.K || {}, { cardFlat } = X, TAU = Math.PI * 2;
  const INK = '#1a1410';
  // ---------- paper props ----------
  // his trousers, found in the wood: pale buff breeches, two bullet holes, not a drop of blood
  const trouC = (() => { const c = P.cv(512, 512), x = c.getContext('2d');
    const leg = (pts, col) => { x.fillStyle = col; x.strokeStyle = INK; x.lineWidth = 7; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); x.stroke(); };
    leg([[150, 60], [362, 60], [372, 120], [300, 250], [330, 470], [262, 480], [248, 270], [236, 270], [190, 476], [120, 466], [178, 240], [140, 120]], '#d8c8a0');
    x.fillStyle = '#6a5a40'; x.fillRect(150, 60, 212, 34); x.strokeRect(150, 60, 212, 34);   // waistband
    for (const bx of [176, 256, 336]) { x.fillStyle = '#b8a070'; x.beginPath(); x.arc(bx, 77, 8, 0, TAU); x.fill(); x.stroke(); }
    x.strokeStyle = 'rgba(80,60,30,.35)'; x.lineWidth = 3; for (const [a, b, c2, d] of [[256, 100, 250, 250], [200, 200, 230, 300], [300, 220, 290, 360]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); }
    x.fillStyle = 'rgba(60,70,40,.25)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(150 + Math.random() * 220, 300 + Math.random() * 160, 20, 10, 0, 0, TAU); x.fill(); }   // moss and mud
    for (const [hx, hy] of [[214, 168], [292, 196]]) { x.fillStyle = '#0a0806'; x.beginPath(); x.arc(hx, hy, 11, 0, TAU); x.fill(); x.strokeStyle = '#3a2a16'; x.lineWidth = 4; x.beginPath();
      for (let k = 0; k < 10; k++) { const a2 = k / 10 * TAU, r = k % 2 ? 15 : 21; x.lineTo(hx + Math.cos(a2) * r, hy + Math.sin(a2) * r); } x.closePath(); x.stroke(); }
    return c; })();
  const trou = cardFlat(trouC, .9, .9, v(0, 0, 0), T.group, { side: THREE.DoubleSide }); trou.geometry.translate(0, -.45, 0);
  trou.rotation.x = -Math.PI / 2; trou.rotation.z = .5; trou.position.set(-.3, .03, -168.1); trou.scale.setScalar(1.3); trou.visible = false;
  // the skeleton under the stable threshold: a paper skeleton lying in the pit, the back of the skull broken in
  const skelC = (() => { const c = P.cv(1024, 384), x = c.getContext('2d'); x.strokeStyle = INK; x.lineWidth = 6; x.fillStyle = '#e8dfc6';
    const bone = (x0, y0, x1, y1, w = 14) => { x.save(); x.translate(x0, y0); x.rotate(Math.atan2(y1 - y0, x1 - x0)); const l = Math.hypot(x1 - x0, y1 - y0);
      x.beginPath(); x.moveTo(0, -w / 2); x.lineTo(l, -w / 2); x.arc(l, 0, w * .75, -Math.PI / 2, Math.PI / 2); x.lineTo(0, w / 2); x.arc(0, 0, w * .75, Math.PI / 2, Math.PI * 1.5); x.fill(); x.stroke(); x.restore(); };
    // spine and ribs
    for (let i = 0; i < 11; i++) { x.beginPath(); x.ellipse(250 + i * 28, 192, 11, 14, 0, 0, TAU); x.fill(); x.stroke(); }
    for (let i = 0; i < 6; i++) { const rx = 270 + i * 30; for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(rx, 192); x.quadraticCurveTo(rx + 30, 192 + sg * 80, rx + 4, 192 + sg * 96); x.lineWidth = 12; x.strokeStyle = INK; x.stroke(); x.lineWidth = 6; x.strokeStyle = '#e8dfc6'; x.stroke(); } }
    x.strokeStyle = INK; x.lineWidth = 6;
    // pelvis
    x.beginPath(); x.ellipse(580, 192, 40, 66, 0, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#3a2a1a'; x.beginPath(); x.ellipse(584, 192, 16, 22, 0, 0, TAU); x.fill(); x.fillStyle = '#e8dfc6';
    // arms
    bone(286, 120, 400, 90); bone(400, 90, 500, 130, 11); bone(286, 264, 410, 300); bone(410, 300, 520, 262, 11);
    // legs
    bone(610, 160, 790, 140, 16); bone(790, 140, 960, 150, 13); bone(610, 224, 790, 250, 16); bone(790, 250, 960, 236, 13);
    // the skull, turned on its side: the back of it smashed in
    x.beginPath(); x.arc(180, 192, 74, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.ellipse(120, 192, 30, 40, 0, 0, TAU); x.fill(); x.stroke();
    x.fillStyle = '#1a1410'; for (const [ex, ey] of [[150, 160], [150, 224]]) { x.beginPath(); x.ellipse(ex, ey, 18, 16, 0, 0, TAU); x.fill(); } x.beginPath(); x.moveTo(118, 186); x.lineTo(108, 198); x.lineTo(118, 206); x.fill();
    for (let k = 0; k < 6; k++) x.fillRect(96, 168 + k * 10, 10, 6);
    x.fillStyle = '#2a1a10'; x.beginPath(); x.moveTo(226, 140); x.lineTo(250, 168); x.lineTo(232, 182); x.lineTo(254, 210); x.lineTo(226, 236); x.lineTo(240, 200); x.lineTo(218, 186); x.closePath(); x.fill();
    x.strokeStyle = '#2a1a10'; x.lineWidth = 3; for (const [a2, b2, c2, d2] of [[226, 150, 200, 130], [250, 168, 220, 160], [254, 210, 230, 226], [226, 236, 206, 256]]) { x.beginPath(); x.moveTo(a2, b2); x.lineTo(c2, d2); x.stroke(); }
    // earth over it
    x.fillStyle = 'rgba(40,26,14,.55)'; for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(Math.random() * 1024, Math.random() > .5 ? 20 + Math.random() * 60 : 300 + Math.random() * 70, 30 + Math.random() * 50, 14 + Math.random() * 18, 0, 0, TAU); x.fill(); }
    return c; })();
  let pitM = null; const oldBones = [];
  F.group.traverse(o => { if (!o.isMesh) return; const g = o.geometry.parameters || {};
    if (o.geometry.type === 'CircleGeometry' && Math.abs(g.radius - .75) < 1e-3) pitM = o;
    if (o.geometry.type === 'SphereGeometry' && Math.abs(g.radius - .13) < 1e-3) oldBones.push(o);
    if (o.geometry.type === 'BoxGeometry' && Math.abs(g.width - .42) < 1e-3 && Math.abs(g.height - .05) < 1e-3) oldBones.push(o); });
  oldBones.forEach(o => o.visible = false);
  let skel = null;
  if (pitM) { pitM.scale.set(2.2, 1.15, 1); skel = cardFlat(skelC, 1.75, .66, v(0, 0, 0), pitM.parent, { side: THREE.DoubleSide }); skel.geometry.translate(0, -.33, 0);
    skel.rotation.x = -Math.PI / 2; skel.position.copy(pitM.position).add(v(-.05, .02, 0)); }
  const SKULL = () => skel ? skel.localToWorld(v(-.875 + 180 / 1024 * 1.75, .33 - 192 / 384 * .66, 0)) : v(1.0, .09, 1.9);
  // a character walking a path of points over [t0, t1], feet stepping on twos
  function walkPath(r, pts, t, t0, t1, face = true) {
    const u = clamp((t - t0) / (t1 - t0)), n = pts.length - 1, f = u * n, i = Math.min(n - 1, Math.floor(f)), w = f - i;
    const a = pts[i], b = pts[i + 1]; r.root.visible = true;
    r.root.position.set(lerp(a[0], b[0], w), 0, lerp(a[1], b[1], w));
    if (u < 1) walk(r, twos(t) * 7.5, 1); else r.rest();
    if (face) { const dx = b[0] - a[0]; r.root.scale.x = dx < 0 ? -Math.abs(r.root.scale.x) : Math.abs(r.root.scale.x); }
    r.root.rotation.y = Math.atan2(camera.position.x - r.root.position.x, camera.position.z - r.root.position.z);
  }
  const cam = (pos, tgt, fov) => { camera.fov = fov; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt); camera.updateProjectionMatrix(); };
  const hand = (t, a = 1) => { camera.position.x += Math.sin(t * 1.9) * .012 * a; camera.position.y += Math.sin(t * 1.4 + 1) * .01 * a; };
  const B = RIG.bathurst;
  const hide = (...rs) => rs.forEach(r => r && (r.root.visible = false));
  const head = r => { r.root.updateWorldMatrix(true, true); return r.headG.getWorldPosition(v(0, 0, 0)); };
  // over the shoulder: the camera behind fg (side: how far to fg's side), looking at bg's face; pushes in over the shot
  const overShoulder = (fg, bg, back, side, fov, u, up = .12) => { const a = head(fg), b = head(bg), d = a.clone().sub(b); d.y = 0; d.normalize();
    const r = v(-d.z, 0, d.x), p = a.clone().addScaledVector(d, back - u * .15).addScaledVector(r, side); p.y = a.y + up; cam(p, b.clone().add(v(0, -.15, 0)), fov); return b; };
  // frame people by their heads: the camera stands back from their middle, off to one side (side: + right)
  const frameOn = (rs, back, side, fov, u, up = .15) => { const hs = rs.filter(r => r.root.visible).map(head); if (!hs.length) return null;
    const m = hs.reduce((a, b) => a.add(b), v(0, 0, 0)).multiplyScalar(1 / hs.length); m.y -= .25;
    cam(v(m.x + side, m.y + up, m.z + back - u * .3), m, fov); return m; };

  return {
    _frame({ t, s }) { trou.visible = s.set === 'town' && s.view === 'forest_path'; },
    // l1: he walks toward us across the cobbles, away from the lit inn door and its swan sign, out to the coach
    hook_walk({ t, s, u }) {
      walkPath(B, [[3.9, -1.4], [1.7, -3.0]], t, s.t0 - .7, s.t1 + .5);
      B.face({ emo: 'worried', look: [-.3, -.2], k: twos(t) });
      cam(v(lerp(-1.0, -1.15, u), 1.5, lerp(-4.9, -5.0, u)), v(4.0, 1.85, -1.0), 42); hand(t, .6);
      return { focus: head(B), aper: 16 };
    },
    // the wide: the coach and team waiting; he crosses to the horses' heads and goes round them, out of sight
    round_horses({ t, s, u }) {
      walkPath(B, [[.1, -3.7], [HX - .25, -5.25], [HX - .55, -6.4], [HX - .05, -8.0]], t, s.t0 - .25, s.t1 - .15);
      B.face({ emo: 'calm', look: [-1, 0], k: twos(t) });
      const k = clamp(u / (s.t1 - s.t0));
      cam(v(lerp(-1.5, -1.6, k), 1.3, lerp(3.0, 2.5, k)), v(lerp(-1.6, -1.7, k), 1.2, -6.2), 58); hand(t, .5);
      return { focus: v(HX, 1.3, -6.2), aper: 10 };
    },
    // the far side of the team: nobody comes round. The horses shift and steam; the yard stays empty
    other_side({ t, s, u }) {
      hide(B);
      cam(v(lerp(-3.9, -3.8, u / 1.3), 1.45, lerp(-11.6, -11.2, u / 1.3)), v(-3.0, 1.15, -6.6), 46); hand(t, .5);
      return { focus: v(HX - .3, 1.4, -8.0), aper: 16 };
    },
    // l3: the soldiers at the inn door; then he sends them off
    guards({ t, s, u }) { frameOn([RIG.soldier1, RIG.soldier2], 3.9, -2.2, 40, u / 1.9); hand(t, .4); return {}; },
    send_away({ t, s, u }) {
      const S1 = RIG.soldier1; walkPath(S1, [[4.1, .6], [4.3, -4.2]], t, s.t0 + .1, s.t1 + .5);
      frameOn([B], 3.6, -2.0, 42, u); hand(t, .4); return { focus: head(B) };
    },
    // l4: the clock says nine; he steps out of the inn door first
    clock_nine({ t, s, u }) {
      const C = I.clock?.getWorldPosition(v(0, 0, 0)); if (!C) return {};
      I.pend && (I.pend.rotation.z = Math.sin(t * Math.PI) * .25);
      cam(v(C.x + lerp(.25, .1, u), C.y + .02, C.z + lerp(1.75, 1.35, u)), v(C.x, C.y - .02, C.z), 34); return { focus: C, aper: 14 };
    },
    steps_out({ t, s, u }) {
      walkPath(B, [[4.7, -1.0], [3.5, -2.0]], t, s.t0, s.t1 - .3); B.face({ emo: 'worried', look: [-1, 0], k: twos(t) });
      cam(v(lerp(1.3, 1.5, u), 1.55, lerp(1.6, 1.3, u)), v(4.0, 1.4, -1.4), 40); hand(t, .5); return { focus: head(B) };
    },
    // l5: the courier comes out with a lantern, a few moments behind him
    krause_out({ t, s, u }) {
      const K = RIG.krause; walkPath(K, [[4.7, -1.0], [3.7, -1.6]], t, s.t0, s.t1 - .6); K.face({ emo: 'calm', look: [-1, 0], k: twos(t) });
      cam(v(lerp(1.4, 1.6, u), 1.55, lerp(2.0, 1.7, u)), v(4.0, 1.45, -1.2), 40); hand(t, .5); return { focus: head(K) };
    },
    // the yard, high and wide: the coach, the team, the lantern: and no one. Krause holds the light up
    empty_yard({ t, s, u }) {
      hide(B); const K = RIG.krause; K.root.position.set(1.9, 0, -2.3); K.root.rotation.y = Math.atan2(camera.position.x - 1.9, camera.position.z + 2.3);
      K.face({ emo: 'shock', look: [-1, -.2], k: twos(t) });
      cam(v(lerp(3.9, 3.7, u), lerp(2.6, 2.5, u), lerp(2.4, 2.0, u)), v(-1.2, .9, -6.6), 52); hand(t, .3);
      return { focus: v(-1, 1.2, -6.4), aper: 10 };
    },
    // l6: the innkeeper woman and her son, caught: over her shoulder onto the frightened boy
    inn_family({ t, s, u }) {   // stand her close behind her son, both in the narrow frame
      const F2 = RIG.frau, S2 = RIG.son, r = v(1, 0, 0).applyQuaternion(camera.quaternion); r.y = 0; r.normalize();
      F2.root.position.copy(S2.root.position).addScaledVector(r, -.62).add(v(0, 0, -.35));
      F2.root.rotation.y = Math.atan2(camera.position.x - F2.root.position.x, camera.position.z - F2.root.position.z);
      frameOn([F2, S2], 3.6, -.6, 42, u, .35); hand(t, .3); return { focus: head(S2) }; },
    // l7: the women find the trousers on the path; then close on them, two holes, no blood
    wood_women({ t, s, u }) { return { focus: v(-.3, .2, -167.9) }; },
    trousers({ t, s, u }) {
      cam(v(lerp(.1, .0, u), lerp(1.25, 1.05, u), lerp(-166.8, -167.1, u)), v(-.3, .05, -168.2), 40); hand(t, .3);
      return { focus: v(-.3, .05, -168.1), aper: 14 };
    },
    trousers_push({ t, s, u }) {
      cam(v(-.28, lerp(.85, .7, u), lerp(-167.35, -167.5, u)), v(-.3, .03, -168.25), 34); hand(t, .2);
      return { focus: v(-.3, .05, -168.2), aper: 16 };
    },
    // l8: Napoleon, close enough to read his face
    napoleon({ t, s, u }) { overShoulder(RIG.phillida, RIG.napoleon, 1.1, .32, 40, u); hand(t, .3); return { focus: head(RIG.napoleon) }; },
    // l9: the workmen in the stable, closer
    dig({ t, s, u }) { overShoulder(RIG.workman2, RIG.workman1, 1.3, -.4, 44, u, .45); hand(t, .4); return {}; },
    pit({ t, s, u }) { const S = SKULL(); cam(v(S.x + lerp(.2, .5, u), lerp(2.2, 2.0, u), S.z + lerp(2.4, 2.1, u)), v(S.x + .55, .02, S.z), 40); return { focus: v(S.x + .55, .05, S.z), aper: 12 }; },
    // l10: right down on the broken skull
    skull({ t, s, u }) { const S = SKULL(); cam(v(S.x + .05, lerp(.95, .75, u), S.z + lerp(.75, .6, u)), v(S.x, .02, S.z), 36); return { focus: S, aper: 16 }; },
    // l12: back in the empty yard; then he walks toward us again, out of the inn door: the story starts over
    end_yard({ t, s, u }) {
      hide(B); cam(v(lerp(3.9, 3.3, u / 1.9), lerp(2.6, 2.3, u / 1.9), lerp(2.4, 1.6, u / 1.9)), v(-1.6, 1.0, -6.6), 50); hand(t, .3);
      return { focus: v(-2.8, 1.3, -6.4), aper: 10 };
    },
    end_loop({ t, s, u }) {
      walkPath(B, [[4.6, -1.1], [3.9, -1.4]], t, s.t0, s.t1 + .8);
      B.face({ emo: 'worried', look: [-.3, -.2], k: twos(t) });
      cam(v(-1.0, 1.5, -4.9), v(4.0, 1.85, -1.0), 42); hand(t, .6);
      return { focus: head(B), aper: 16 };
    },
  };
}
// extra sound cues: hooves stamping and harness in the yard shots
export function events({ at, SH0 }) {
  const E = [];
  for (const s of SH0) if (s.set === 'inn_yard' && /yard|far/.test(s.view)) { E.push({ t: s.t0 + .15, type: 'harness' }); E.push({ t: s.t0 + .8, type: 'hoof' }); }
  return E;
}
