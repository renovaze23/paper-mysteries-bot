// The Devil's Footprints (Devon, February 1855): the shots. Narration offsets P[line] place each voice line; each beat is timed
// to its words. Characters pose on twos; the prints, the camera, smoke and water move on ones. Captions sit at one fixed height (74%).
export function setup(E, WORDS) {
  const { THREE, scene, camera, post, makeChar, walk: walk0, run: run0, mood, caption, CAST, lampsSet, v, ox, P: PP, mulberry,
    seaSet, groundH, snowThaw, windowsGlow, smokeSet, TERRACE, ACROSS, WALL, DRAIN, TRAILS, STUDY, HOUNDS, POSTLAMP, W: SW, H: SH } = E;
  // ---------- timing ----------
  const L = Object.fromEntries(WORDS.map(l => [l.id, l]));
  const GAP = { l2: .25, l3: .15, l4: .2, l5: .22, l6: .22, l7: .22, l8: .3, l9: .25, l10: .3, l11: .25, l12: .3, l13: .45 };
  const P = {}; { let t0 = 0; for (const l of WORDS) { P[l.id] = t0; const nx = WORDS[WORDS.indexOf(l) + 1]; t0 += L[l.id].speech1 + (nx ? (GAP[nx.id] ?? .18) : 0); } }
  const norm = s => s.toLowerCase().replace(/[^a-z0-9,'-]/g, '');
  const at = (id, w, n = 0) => { const ws = L[id].words.filter(x => norm(x.w).startsWith(w.toLowerCase())); if (!ws[n]) throw new Error(`no word ${w} in ${id}`); return P[id] + ws[n].t0; };
  const wend = (id, w, n = 0) => { const ws = L[id].words.filter(x => norm(x.w).startsWith(w.toLowerCase())); return P[id] + ws[n].t1; };
  const end = id => P[id] + L[id].speech1;
  const DUR = Math.ceil((end('l13') + .5) * 24) / 24;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ss = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
  const lerp = (a, b, u) => a + (b - a) * u;
  const twos = t => Math.floor(t * 12) / 12;
  const keep = fn => (r, ph, en) => { const y = r.root.rotation.y, sc = r.root.scale.x; fn(r, ph, en); r.root.rotation.y = y; r.root.scale.setScalar(sc); };
  const walk = keep(walk0), run = keep(run0);

  // ---------- captions ----------
  const KEY = new Set(['hoofprints', 'overnight', 'rooftops', 'devon', '1855', 'snow', 'single', 'mile', 'gardens', 'fields', 'towns', 'walls', 'top', 'drainpipe', '4', 'inches', 'other', 'end', 'both', 'sides', 'river', 'times', 'satan', 'dogs', 'terrified', 'vicar', 'kangaroos', 'made', 'up', 'rats', 'badgers', 'balloon', 'nothing', 'melted', 'gone', 'what', 'go']);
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
  const baker = makeChar(CAST.baker), farmer = makeChar(CAST.farmer), boy = makeChar(CAST.boy), vicar = makeChar(CAST.vicar), hunter = makeChar(CAST.hunter), hunter2 = makeChar(CAST.hunter2), wife = makeChar(CAST.wife);
  const people = [baker, farmer, boy, vicar, hunter, hunter2, wife];
  for (const r of people) scene.add(r.root);
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o });
  const glowS = (() => { const c = PP.cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,220,150,1)'); g.addColorStop(.3, 'rgba(255,170,80,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const mkLantern = () => { const g = new THREE.Group(); const gl = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, .18, 10), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb050', emissiveIntensity: 2.2 })); gl.position.y = -.16; g.add(gl);
    for (const yy of [-.05, -.26]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.18, .03, .18), mat('#22282a', { metalness: .5 })); b.position.y = yy; g.add(b); }
    const li = new THREE.PointLight('#ffb060', 0, 8, 1.6); li.position.y = -.16; g.add(li); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowS, color: '#ffc070', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(.7); sp.position.y = -.16; g.add(sp); g.userData.li = li; return g; };
  const lantF = mkLantern(); farmer.handR.add(lantF); const lantH = mkLantern(); hunter.handR.add(lantH); const lantW = mkLantern(); wife.handR.add(lantW);
  // breath clouds and the thaw's drips
  const sprites = n => [...Array(n)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowS, color: '#f4f6ff', transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); return s; });
  const breath = sprites(6), drips = sprites(16);
  // the horned shadow that slides across a cottage wall (a soft-edged silhouette laid on the wall)
  const hornC = (() => { const c = PP.cv(512, 768), x = c.getContext('2d'); x.filter = 'blur(3px)'; x.fillStyle = 'rgba(2,2,6,.95)';
    x.beginPath(); x.moveTo(140, 768); x.bezierCurveTo(120, 560, 150, 420, 200, 380); x.bezierCurveTo(150, 300, 170, 200, 256, 190); x.bezierCurveTo(342, 200, 362, 300, 312, 380); x.bezierCurveTo(362, 420, 392, 560, 372, 768); x.fill();
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(256 + s * 50, 220); x.bezierCurveTo(256 + s * 110, 170, 256 + s * 120, 90, 256 + s * 90, 30); x.bezierCurveTo(256 + s * 150, 100, 256 + s * 130, 200, 256 + s * 80, 250); x.fill(); }
    return c; })();
  const moonC = (() => { const c = PP.cv(256, 256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 30, 128, 128, 128); g.addColorStop(0, 'rgba(240,244,255,1)'); g.addColorStop(.36, 'rgba(240,244,255,1)'); g.addColorStop(.4, 'rgba(180,200,255,.35)'); g.addColorStop(1, 'rgba(120,150,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.fillStyle = 'rgba(170,180,200,.35)'; for (const [a, b, r] of [[110, 110, 14], [150, 140, 10], [120, 155, 8]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } return new THREE.CanvasTexture(c); })();
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonC, transparent: true, depthWrite: false, fog: false })); moon.scale.setScalar(70); moon.position.set(-160, 150, -420); scene.add(moon);
  const horn = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(hornC), transparent: true, depthWrite: false, opacity: 0, fog: false })); scene.add(horn);

  function hideAll() {
    for (const r of people) { r.rest(); r.root.visible = false; r.root.position.set(0, 0, 0); r.root.rotation.set(0, 0, 0); r.root.scale.setScalar(1); r.root.userData.base = null; }
    for (const T of Object.values(TRAILS)) T.hide();
    HOUNDS.forEach(h => h.root.visible = false);
    STUDY.g.visible = false; STUDY.key.intensity = 0; lantF.visible = lantH.visible = lantW.visible = false; [lantF, lantH, lantW].forEach(l => l.userData.li.intensity = 0);
    breath.forEach(b => b.visible = false); moon.visible = false; drips.forEach(b => b.visible = false); horn.visible = false;
    TERRACE.forEach(C => { C.doorG.rotation.y = 0; C.doorway.material.emissiveIntensity = 0; });
    snowThaw(0);
  }
  const SUBJ = { p: v(0, 0, 0) };
  function cam(pos, tgt, fov, aper = 14, focusP = tgt, maxCoc = 6) {
    SUBJ.p.copy(focusP); camera.fov = fov; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt); camera.updateProjectionMatrix();
    post.dof.focus = camera.position.distanceTo(focusP); post.dof.aper = aper; post.dof.maxCoc = maxCoc;
  }
  const shake = (t, t0, a = .04, d = 9) => { const k = Math.exp(-Math.max(0, t - t0) * d) * (t >= t0 ? 1 : 0); camera.position.x += Math.sin(t * 90) * a * k; camera.position.y += Math.cos(t * 77) * a * k; };
  const handheld = (t, a = 1) => { camera.position.x += Math.sin(t * 1.9) * .012 * a; camera.position.y += Math.sin(t * 1.4 + 1) * .01 * a; };
  // put a character on the snow at (x, z), turned to face the camera (plus yawOff)
  function put(r, x, z, yawOff = 0, s = 1) { r.root.visible = true; r.root.position.set(x, groundH(x, z) - .02, z); r.root.rotation.set(0, Math.atan2(camera.position.x - x, camera.position.z - z) + yawOff, 0); r.root.scale.setScalar(s); return r; }
  const face = (r, emo, look = [0, 0], t = 0) => r.face({ emo, look, k: twos(t) });
  const puff = (sp, p, q, s = .3, op = .5) => { if (q <= 0 || q >= 1) return; sp.visible = true; sp.position.copy(p).add(v(q * .15, q * .3, 0)); sp.scale.setScalar(s * (.4 + q)); sp.material.opacity = op * Math.sin(Math.PI * q); };
  // a trail revealed from k0 to its end (or k1) over [t0, t1]: returns the current count
  const reveal = (T, t, t0, t1, k0 = 0, k1 = T.count, o = {}) => { const k = lerp(k0, k1, clamp((t - t0) / (t1 - t0))); T.show(k, o); return k; };

  // ---------- shot times ----------
  const T = {
    hook: 0, s2: P.l2 - .05, villagers: at('l2', 'villagers') - .35,
    s3: P.l3 - .05, small: at('l3', 'small') - .1, mile: at('l3', 'mile') - .1,
    s4: P.l4 - .05, s5: P.l5 - .05, keep: at('l5', 'and') - .05,
    s6: P.l6 - .05, just: at('l6', 'just') - .05, came: at('l6', 'and') + .1,
    s7: P.l7 - .05, s8: P.l8 - .05, satan: at('l8', 'marks') - .05,
    s9: P.l9 - .05, back: at('l9', 'and') - .02,
    s10: P.l10 - .05, then10: at('l10', 'then') - .05,
    s11: P.l11 - .05, rats: at('l11', 'rats'), badgers: at('l11', 'badgers'), balloon: at('l11', 'runaway'), nothing: at('l11', 'nothing') - .4,
    s12: P.l12 - .05, s13: P.l13 - .05, go: at('l13', 'go'), out: end('l13') + .3,
  };

  // ---------- 2D overlays (paper cards) ----------
  const INK = PP.INK;
  const txt = (s, x, y, fs, col = INK, al = 'center', font = 'Lilita One') => { ox.font = `${fs}px "${font}"`; ox.textAlign = al; ox.textBaseline = 'middle'; ox.fillStyle = col; ox.fillText(s, x, y); ox.textAlign = 'start'; };
  const paper = (x0, y0, w, h, col, rot = 0) => { ox.save(); ox.translate(x0 + w / 2, y0 + h / 2); ox.rotate(rot); ox.shadowColor = 'rgba(0,0,0,.45)'; ox.shadowBlur = 30; ox.shadowOffsetY = 14; ox.fillStyle = col; ox.fillRect(-w / 2, -h / 2, w, h); ox.shadowColor = 'transparent'; ox.lineWidth = 6; ox.strokeStyle = INK; ox.strokeRect(-w / 2, -h / 2, w, h); ox.restore(); };
  const bounceIn = (t, t0, d = .18) => { const u = ss(t0 - .02, t0 + d, t); return [u, 1 + .1 * Math.exp(-(t - t0 - d) * 10) * Math.cos((t - t0) * 25) * (t > t0 + d ? 1 : 0)]; };
  // "mile after mile": a map of the Exe estuary, the trail inking itself from town to town
  // each town: name, dot x, dot y, label x, label y, align (every label kept inside the map and clear of the trail)
  const TOWNS = [['TOPSHAM', .58, .2, .62, .17, 'left'], ['LYMPSTONE', .63, .38, .67, .35, 'left'], ['EXMOUTH', .72, .56, .84, .5, 'center'], ['DAWLISH', .3, .66, .26, .63, 'right'], ['TEIGNMOUTH', .26, .86, .26, .94, 'center']];
  const mapPath = [[.5, .08], [.58, .2], [.55, .3], [.63, .38], [.66, .47], [.72, .56], [.62, .6], [.48, .52], [.4, .58], [.3, .66], [.34, .76], [.26, .86]];
  function map(t) {
    const t0 = T.mile, [u, b] = bounceIn(t, t0);
    ox.fillStyle = `rgba(8,10,16,${.5 * u})`; ox.fillRect(0, 0, SW, SH);
    const w = SW * .8, h = SH * .5, x0 = SW / 2 - w / 2, y0 = SH * .12 + (1 - u) * SH * .6;
    ox.save(); ox.translate(SW / 2, y0 + h / 2); ox.scale(b, b); ox.rotate(-.02); ox.translate(-SW / 2, -(y0 + h / 2));
    paper(x0, y0, w, h, '#efe4c8');
    // the estuary: a blue wedge widening to the sea at the bottom right
    ox.fillStyle = '#9ab4c8'; ox.strokeStyle = INK; ox.lineWidth = 4; ox.beginPath(); ox.moveTo(x0 + w * .52, y0); ox.bezierCurveTo(x0 + w * .54, y0 + h * .3, x0 + w * .5, y0 + h * .5, x0 + w * .56, y0 + h * .72); ox.lineTo(x0 + w, y0 + h * .62); ox.lineTo(x0 + w, y0 + h); ox.lineTo(x0 + w * .48, y0 + h); ox.bezierCurveTo(x0 + w * .44, y0 + h * .7, x0 + w * .47, y0 + h * .4, x0 + w * .47, y0); ox.closePath(); ox.fill(); ox.stroke();
    txt('RIVER EXE', x0 + w * .76, y0 + h * .86, SW * .03, '#2a4a6a', 'center', 'IM Fell English');
    for (const [n, px, py, lx, ly, al] of TOWNS) { ox.fillStyle = INK; ox.beginPath(); ox.arc(x0 + w * px, y0 + h * py, 9, 0, Math.PI * 2); ox.fill(); txt(n, x0 + w * lx, y0 + h * ly, SW * .032, INK, al, 'IM Fell English'); }
    // the trail: hoof dots along the path, inking in
    const k = clamp((t - t0 - .15) / (T.s4 - t0 - .35)), segs = mapPath.length - 1, tot = k * segs;
    for (let i = 0; i < segs; i++) { const f = clamp(tot - i); if (f <= 0) break; const [ax, ay] = mapPath[i], [bx, by] = mapPath[i + 1]; const n = 7;
      for (let j = 0; j < n * f; j++) { const q = j / n, px = x0 + w * lerp(ax, bx, q), py = y0 + h * lerp(ay, by, q); ox.fillStyle = '#b3261e'; ox.beginPath(); ox.ellipse(px - 4, py, 3.5, 5, 0, 0, Math.PI * 2); ox.ellipse(px + 4, py, 3.5, 5, 0, 0, Math.PI * 2); ox.fill(); } }
    txt('DEVON, 1855', x0 + w * .24, y0 + h * .07, SW * .04, '#6a5a48', 'center', 'IM Fell English');
    ox.restore();
  }
  // The Times, 16 February 1855: the page slaps in, the quote is underlined in red as it is read
  function times(t) {
    const t0 = T.s8, [u, b] = bounceIn(t, t0);
    ox.fillStyle = `rgba(8,8,12,${.6 * u})`; ox.fillRect(0, 0, SW, SH);
    const w = SW * .82, h = SH * .46, x0 = SW / 2 - w / 2, y0 = SH * .14 + (1 - u) * SH * .6;
    ox.save(); ox.translate(SW / 2, y0 + h / 2); ox.scale(b, b); ox.rotate(.02); ox.translate(-SW / 2, -(y0 + h / 2));
    paper(x0, y0, w, h, '#ece4d0');
    txt('THE TIMES', SW / 2, y0 + h * .1, SW * .085, INK, 'center', 'IM Fell English');
    ox.fillStyle = INK; ox.fillRect(x0 + w * .06, y0 + h * .17, w * .88, 4); ox.fillRect(x0 + w * .06, y0 + h * .2, w * .88, 2);
    txt('FRIDAY, FEBRUARY 16, 1855', SW / 2, y0 + h * .245, SW * .026, '#4a4038', 'center', 'IM Fell English');
    // columns of grey type, and the quote
    ox.fillStyle = 'rgba(60,50,40,.35)'; for (let c = 0; c < 2; c++) for (let i = 0; i < 16; i++) ox.fillRect(x0 + w * (.06 + c * .46), y0 + h * (.3 + i * .04), w * (.4 - (i % 5 === 4 ? .15 : 0)), 5);
    const qy = y0 + h * .56, fs = SW * .04, lh = h * .085; ox.fillStyle = '#f6eed8'; ox.fillRect(x0 + w * .05, qy - h * .1, w * .9, h * .33);
    ox.strokeStyle = INK; ox.lineWidth = 3; ox.strokeRect(x0 + w * .05, qy - h * .1, w * .9, h * .33);
    // the paper's own words (16 Feb 1855), shortened only at the start
    const lines = ['\u201c\u2026the superstitious go so far', 'as to believe that they are', 'the marks of Satan himself.\u201d'];
    lines.forEach((ln, i) => txt(ln, SW / 2, qy - h * .03 + i * lh, fs, INK, 'center', 'IM Fell English'));
    const k = ss(at('l8', 'some'), wend('l8', 'himself'), t); ox.strokeStyle = '#c42a1e'; ox.lineWidth = 6;
    lines.forEach((ln, i) => { const f = clamp(k * 3 - i); if (f <= 0) return; ox.font = `${fs}px "IM Fell English"`; const lw = ox.measureText(ln).width, uy = qy - h * .03 + i * lh + fs * .62; ox.beginPath(); ox.moveTo(SW / 2 - lw / 2, uy); ox.lineTo(SW / 2 - lw / 2 + lw * f, uy); ox.stroke(); });
    ox.restore();
  }
  // the vicar's idea: a thought bubble with two kangaroos bounding over the snow, leaving prints; it pops when he owns up
  const roo = (x, y, s, ph, flip = 1) => {   // a cartoon kangaroo in profile, mid-bound
    ox.save(); ox.translate(x, y); ox.scale(s * flip, s); ox.rotate(-.15 + Math.sin(ph) * .12);
    ox.fillStyle = '#b8743a'; ox.strokeStyle = INK; ox.lineWidth = 5 / s;
    ox.beginPath(); ox.ellipse(0, 0, 60, 42, -.4, 0, Math.PI * 2); ox.fill(); ox.stroke();                     // body
    ox.beginPath(); ox.moveTo(-50, 20); ox.quadraticCurveTo(-130, 40, -150, 90); ox.lineTo(-138, 96); ox.quadraticCurveTo(-110, 56, -40, 36); ox.closePath(); ox.fill(); ox.stroke();   // tail
    ox.beginPath(); ox.ellipse(46, -52, 26, 20, -.3, 0, Math.PI * 2); ox.fill(); ox.stroke();                    // head
    ox.beginPath(); ox.ellipse(64, -46, 22, 12, 0, 0, Math.PI * 2); ox.fill(); ox.stroke();                      // snout
    for (const ex of [30, 42]) { ox.beginPath(); ox.ellipse(ex, -80, 7, 20, -.2, 0, Math.PI * 2); ox.fill(); ox.stroke(); }   // ears
    ox.fillStyle = INK; ox.beginPath(); ox.arc(52, -58, 5, 0, Math.PI * 2); ox.fill();
    const lg = Math.sin(ph) * .6; ox.fillStyle = '#a8662e'; ox.save(); ox.translate(-10, 30); ox.rotate(.6 + lg); ox.fillRect(-10, 0, 22, 60); ox.strokeRect(-10, 0, 22, 60); ox.fillRect(-10, 52, 54, 16); ox.strokeRect(-10, 52, 54, 16); ox.restore();
    ox.restore(); };
  function bubble(t) {
    const t0 = at('l10', 'blamed'), u = ss(t0, t0 + .25, t), pop = ss(at('l10', 'admitted'), at('l10', 'admitted') + .2, t);
    if (u <= 0 || pop >= 1) return;
    const cx = SW * .5, cy = SH * .26, r = SW * .38 * u * (1 + pop * .3);
    ox.save(); ox.globalAlpha = 1 - pop;
    for (const [bx, by, br] of [[.87, .44, .025], [.82, .395, .04]]) { ox.fillStyle = '#fbf6ea'; ox.strokeStyle = INK; ox.lineWidth = 5; ox.beginPath(); ox.arc(SW * bx, SH * by, SW * br * u, 0, Math.PI * 2); ox.fill(); ox.stroke(); }
    ox.fillStyle = '#fbf6ea'; ox.strokeStyle = INK; ox.lineWidth = 6; ox.beginPath();
    for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, rr = r * (1 + .07 * Math.sin(a * 7)); ox.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .72); } ox.closePath(); ox.fill(); ox.stroke();
    ox.save(); ox.beginPath(); ox.ellipse(cx, cy, r * .9, r * .64, 0, 0, Math.PI * 2); ox.clip();
    ox.fillStyle = '#dfe6f2'; ox.fillRect(cx - r, cy + r * .1, 2 * r, r);   // snow
    ox.fillStyle = '#9aa8c4'; for (let i = 0; i < 14; i++) { const px = cx - r * .9 + i * r * .14; ox.beginPath(); ox.ellipse(px, cy + r * .3 + Math.sin(i) * 4, 6, 8, 0, 0, Math.PI * 2); ox.fill(); }
    const ph = (t - t0) * 9; /* two kangaroos bounding on the spot, side by side: no drifting into each other, no wrap-around jumps */ roo(cx - r * .38 + Math.sin(ph * .5) * r * .04, cy + r * .02 - Math.abs(Math.sin(ph)) * 40, .5 * u, ph); roo(cx + r * .3 + Math.sin(ph * .5 + 1) * r * .04, cy + r * .14 - Math.abs(Math.sin(ph + 1.5)) * 34, .42 * u, ph + 1.5);
    ox.restore(); ox.restore();
  }
  // the theories: three cards slap in on their words; on "nothing" a red stamp crosses them all out
  const theoryCard = (t, t0, x, y, rot, label, draw) => { const [u, b] = bounceIn(t, t0); if (u <= 0) return; const w = SW * .4, h = SW * .46;
    ox.save(); ox.translate(x, y + (1 - u) * SH * .5); ox.rotate(rot); ox.scale(b, b); paper(-w / 2, -h / 2, w, h, '#f4ecd8'); draw(0, -h * .08, w); txt(label, 0, h * .36, SW * .052, INK); ox.restore(); };
  const ratD = (x, y, w) => { ox.fillStyle = '#7a7068'; ox.strokeStyle = INK; ox.lineWidth = 5; ox.beginPath(); ox.ellipse(x, y, w * .26, w * .15, 0, 0, Math.PI * 2); ox.fill(); ox.stroke(); ox.beginPath(); ox.moveTo(x + w * .2, y - w * .06); ox.lineTo(x + w * .38, y + w * .02); ox.lineTo(x + w * .2, y + w * .08); ox.fill(); ox.stroke(); ox.beginPath(); ox.arc(x + w * .14, y - w * .14, w * .06, 0, Math.PI * 2); ox.fill(); ox.stroke(); ox.fillStyle = INK; ox.beginPath(); ox.arc(x + w * .26, y - w * .02, 5, 0, Math.PI * 2); ox.fill(); ox.strokeStyle = '#c89090'; ox.lineWidth = 6; ox.beginPath(); ox.moveTo(x - w * .24, y + w * .04); ox.quadraticCurveTo(x - w * .44, y + w * .2, x - w * .4, y - w * .1); ox.stroke(); };
  const badgerD = (x, y, w) => { ox.strokeStyle = INK; ox.lineWidth = 5; ox.lineJoin = 'round';
    ox.fillStyle = '#2a2624'; for (const lx of [-.2, -.08, .1, .2]) { ox.beginPath(); ox.roundRect(x + w * lx - w * .035, y + w * .04, w * .07, w * .13, 6); ox.fill(); ox.stroke(); }   // legs
    ox.fillStyle = '#8a8480'; ox.beginPath(); ox.ellipse(x - w * .04, y, w * .28, w * .14, 0, 0, Math.PI * 2); ox.fill(); ox.stroke();   // grey body
    ox.fillStyle = '#5a5450'; ox.beginPath(); ox.moveTo(x - w * .3, y - w * .02); ox.lineTo(x - w * .38, y - w * .06); ox.lineTo(x - w * .31, y + w * .04); ox.closePath(); ox.fill(); ox.stroke();   // tail
    ox.fillStyle = '#f4f0e8'; ox.beginPath(); ox.moveTo(x + w * .16, y - w * .12); ox.quadraticCurveTo(x + w * .34, y - w * .14, x + w * .44, y + w * .02); ox.quadraticCurveTo(x + w * .32, y + w * .1, x + w * .16, y + w * .08); ox.closePath(); ox.fill(); ox.stroke();   // white face
    ox.save(); ox.clip(); ox.fillStyle = '#1a1816'; ox.beginPath(); ox.moveTo(x + w * .16, y - w * .06); ox.lineTo(x + w * .44, y + w * .0); ox.lineTo(x + w * .44, y + w * .035); ox.lineTo(x + w * .16, y + w * .02); ox.closePath(); ox.fill(); ox.restore();   // the black stripe through the eye
    ox.fillStyle = '#1a1816'; ox.beginPath(); ox.arc(x + w * .44, y + w * .015, 7, 0, Math.PI * 2); ox.fill();   // nose
    ox.fillStyle = '#fff'; ox.beginPath(); ox.arc(x + w * .3, y - w * .015, 4, 0, Math.PI * 2); ox.fill();
    ox.fillStyle = '#8a8480'; ox.beginPath(); ox.ellipse(x + w * .19, y - w * .11, w * .03, w * .025, 0, 0, Math.PI * 2); ox.fill(); ox.stroke(); };   // ear
  const balloonD = (x, y, w) => { ox.strokeStyle = INK; ox.lineWidth = 5; ox.fillStyle = '#c84a2e'; ox.beginPath(); ox.ellipse(x, y - w * .1, w * .22, w * .26, 0, 0, Math.PI * 2); ox.fill(); ox.stroke(); ox.fillStyle = '#e8c45a'; for (const s of [-1, 1]) { ox.beginPath(); ox.ellipse(x + s * w * .1, y - w * .1, w * .04, w * .25, 0, 0, Math.PI * 2); ox.fill(); } ox.beginPath(); ox.moveTo(x - w * .12, y + w * .12); ox.lineTo(x - w * .07, y + w * .22); ox.moveTo(x + w * .12, y + w * .12); ox.lineTo(x + w * .07, y + w * .22); ox.stroke(); ox.fillStyle = '#8a5a30'; ox.fillRect(x - w * .08, y + w * .22, w * .16, w * .08); ox.strokeRect(x - w * .08, y + w * .22, w * .16, w * .08); ox.beginPath(); ox.moveTo(x, y + w * .3); ox.lineTo(x - w * .04, y + w * .38); ox.stroke(); };
  function theories(t) {
    const d = ss(T.s11 - .05, T.s11 + .25, t); ox.fillStyle = `rgba(8,10,16,${.45 * d})`; ox.fillRect(0, 0, SW, SH);
    theoryCard(t, T.rats - .05, SW * .3, SH * .22, -.08, 'RATS?', ratD);
    theoryCard(t, T.badgers - .05, SW * .72, SH * .27, .07, 'BADGERS?', badgerD);
    theoryCard(t, T.balloon - .05, SW * .36, SH * .53, -.04, 'A BALLOON?', balloonD);
    const k = ss(T.nothing + .05, T.nothing + .3, t);
    if (k > 0) { ox.save(); ox.translate(SW / 2, SH * .36); ox.rotate(-.18); ox.scale(1 + .3 * (1 - k), 1 + .3 * (1 - k)); ox.globalAlpha = k; ox.strokeStyle = '#c42a1e'; ox.lineWidth = 16; const w = SW * .74, h = SW * .3; ox.strokeRect(-w / 2, -h / 2, w, h); txt('NO MATCH', 0, 6, SW * .13, '#c42a1e'); ox.restore(); }
  }

  // ---------- render ----------
  const ROOF = TRAILS.roof, LANE = TRAILS.lane, FIELDS = TRAILS.fields, WA = TRAILS.wallA, WB = TRAILS.wallB, DA = TRAILS.drainA, DB = TRAILS.drainB, RA = TRAILS.riverA, RB = TRAILS.riverB, WOOD = TRAILS.wood, END = TRAILS.end;
  function render(t) {
    hideAll();
    let fade = 1, over = null, lampsOn = 0, overAfter = null, win = 0;
    const tc = twos(t);
    seaSet(t, { amp: .1, foam: 0 }); smokeSet(t, 1);
    if (t < T.s2) {
      // 1. Moonlight on a row of snowy roofs. Hoofprints already cross the first roof, and new ones press in by themselves,
      //    step after step, along all four roofs and over the last ridge. The camera tracks the walker nobody can see.
      mood('night', 'night', 0, v(0, 4, 0)); win = 1;
      const k = reveal(ROOF, t, -.3, T.s2 - .25, 9, ROOF.count, { scale: 2.1 });
      const head = ROOF.pt(k), u = ss(0, T.s2, t);
      cam(v(head.x - 3.4, head.y + 1.7, head.z + 7.2), v(head.x - .5, head.y - .9, head.z), 46, 10, head);   // the trail so far runs through the middle of frame 0; the walker heads right
      moon.visible = true;
      handheld(t, 1.5);
    } else if (t < T.villagers) {
      // 2. Devon, England, 1855: dawn over the snowbound village, the church tower, smoke rising, the estuary beyond
      mood('dawn', 'dawn', 0, v(0, 0, 0)); win = .25;
      const u = ss(T.s2, T.villagers, t);
      cam(v(lerp(26, 20, u), lerp(16, 12, u), lerp(34, 27, u)), v(lerp(-2, -3, u), 2, lerp(-4, -2, u)), 44, 3, v(0, 3, 0));
      LANE.show(LANE.count, { noPuff: true, scale: 1.3 });
    } else if (t < T.s3) {
      // 2b. ...villagers woke up to fresh snow: the baker opens her door, stretches, breath clouding, then looks down
      mood('dawn', 'dawn', 0, v(-2.4, 1, 3)); win = .25;
      const u = ss(T.villagers, T.s3, t), C = TERRACE[1];
      C.doorG.rotation.y = -ss(T.villagers, T.villagers + .5, t) * 1.7; C.doorway.material.emissiveIntensity = .5;
      cam(v(lerp(.6, .2, u), 1.45, lerp(6.6, 6.0, u)), v(-2.3, 1.15, 2.6), 44, 18, v(-2.4, 1.2, 2.8));
      const step = ss(T.villagers + .3, T.villagers + 1.1, t), b = put(baker, -2.44, lerp(1.9, 2.9, step), 0);
      if (step < 1) walk(b, tc * 9, .8 * (step > 0 && step < 1 ? 1 : 0));
      const stretch = ss(T.villagers + 1.0, T.villagers + 1.4, t) * (1 - ss(at('l2', 'fresh') - .2, at('l2', 'fresh'), t));
      b.shL.rotation.z = -2.6 * stretch; b.shR.rotation.z = 2.6 * stretch;
      face(b, t < at('l2', 'snow') - .1 ? (stretch > .5 ? 'happy' : 'calm') : 'curious', t < at('l2', 'snow') - .1 ? [0, .3] : [.3, -.9], t);
      puff(breath[0], v(-2.3, 1.42, 3.1), ((t - T.villagers - 1.1) % 1.3) / 1.3, .35, .5);
      LANE.show(LANE.count, { noPuff: true, scale: 1.3 });
    } else if (t < T.mile) {
      // 3. ...and one single line of small hoofprints: her shocked face, then a low glide along the line of prints
      mood('dawn', 'dawn', 0, v(0, 0, 5)); win = .25;
      const C = TERRACE[1]; C.doorG.rotation.y = -1.7; C.doorway.material.emissiveIntensity = .5;
      LANE.show(LANE.count, { noPuff: true, scale: 1.3 });
      if (t < T.small) {
        const u = ss(T.s3, T.small, t);
        cam(v(-1.6, 1.25, lerp(5.6, 5.1, u)), v(-2.45, 1.2, 2.9), 40, 18, v(-2.45, 1.25, 2.9));
        const b = put(baker, -2.44, 2.9, 0); face(b, 'shock', [.5, -.7], t); b.shL.rotation.z = -.5; b.shR.rotation.z = .8 + Math.sin(tc * 20) * .04; b.headG.rotation.z = .08;
        shake(t, T.s3, .02, 6);
      } else {
        const u = ss(T.small, T.mile, t);
        cam(v(lerp(-11.5, -6, u), 1.55, 7.6), v(lerp(-9.5, -4, u), .0, 5.0), 44, 12, v(lerp(-9.8, -4.3, u), .02, 5.2));
        const b = put(baker, -2.44, 2.9, .4); face(b, 'scared', [.6, -.5], t);
      }
    } else if (t < T.s4) {
      // 3b. ...mile after mile: the map of the estuary, the trail inking through town after town
      mood('dawn', 'dawn', 0, v(0, 0, 0)); win = .2;
      const u = ss(T.mile, T.s4, t);
      cam(v(lerp(30, 34, u), lerp(30, 36, u), lerp(40, 46, u)), v(0, 0, -6), 44, 2, v(0, 0, 0));
      LANE.show(LANE.count, { noPuff: true, scale: 2.4 }); FIELDS.show(FIELDS.count, { noPuff: true, scale: 2.4 });
      over = map;
    } else if (t < T.s5) {
      // 4. They crossed gardens, fields, whole towns: up from the garden gate, over the cabbage rows, high over the fields
      mood('dawn', 'dawn', 0, v(30, 0, 30)); win = .2;
      const u = ss(T.s4, T.s5, t), e = u * u;
      cam(v(lerp(17.5, 8, e), lerp(1.6, 34, e), lerp(13.5, 4, e)), v(lerp(20.5, 34, u), lerp(.2, 0, u), lerp(20, 40, u)), lerp(48, 50, u), lerp(16, 2, u), v(lerp(20.4, 34, u), 0, lerp(20, 40, u)));
      LANE.show(LANE.count, { noPuff: true, scale: lerp(1.3, 3, u) }); FIELDS.show(FIELDS.count, { noPuff: true, scale: lerp(1.3, 3.2, u) });
    } else if (t < T.s6) {
      // 5. High walls: the prints walk right up to the foot of a high garden wall; the farmer, lantern raised, looks up... the camera
      //    rises over the top and there they go, on along the snow on the coping
      mood('dawn', 'dawn', 0, v(-25, 1, 10)); win = .2;
      const kA = reveal(WA, t, T.s5 - .1, at('l5', 'walls') + .1, 2, WA.count, { scale: 1.4 });
      const kB = reveal(WB, t, T.keep + .15, at('l5', 'top') + .3, 0, WB.count, { scale: 1.6 });
      if (t < T.keep) {
        const u = ss(T.s5, T.keep, t);
        cam(v(lerp(-23.4, -23.7, u), lerp(1.9, 1.6, u), lerp(18.6, 17.8, u)), v(-25.4, lerp(.5, 1.5, ss(at('l5', 'walls'), T.keep, t)), 10.8), 46, 14, v(-25.2, .3, 12));
        const f = put(farmer, -24.5, 12.5, -.2); lantF.visible = true; lantF.userData.li.intensity = .6; f.shR.rotation.z = 1.2; face(f, t < at('l5', 'walls') ? 'curious' : 'puzzled', [-.3, t < at('l5', 'walls') ? -.6 : .8], t);
      } else {
        const u = ss(T.keep, T.s6, t), hd = WB.pt(kB);
        cam(v(lerp(-24.2, -21.5, u), lerp(2.6, 4.1, u), lerp(12.8, 12.6, u)), v(lerp(-23.8, hd.x + .5, u), WALL.top + .1, WALL.z), 46, 14, hd);
        const f = put(farmer, -24.5, 12.5, -.2); lantF.visible = true; lantF.userData.li.intensity = .6; f.shR.rotation.z = 2.3; face(f, 'shock', [.4, .9], t);
        WA.show(WA.count, { noPuff: true, scale: 1.4 });
      }
    } else if (t < T.came) {
      // 6. A drainpipe just 4 inches wide: the prints go right up to the iron mouth and stop. The boy kneels to look in
      mood('dawn', 'dawn', 0, v(DRAIN.x, 0, 26)); win = .2;
      const kA = reveal(DA, t, T.s6 - .1, at('l6', 'drainpipe') + .2, 2, DA.count, { scale: 1.2, noPuff: true });   // no puff: it would glow over the pipe mouth
      if (t < T.just) { const u = ss(T.s6, T.just, t); cam(v(DRAIN.x + lerp(2.4, 1.9, u), lerp(1.7, 1.4, u), DRAIN.z1 + lerp(4.6, 3.8, u)), v(DRAIN.x + .1, DRAIN.y + .15, DRAIN.z1 + .3), 44, 14, v(DRAIN.x, DRAIN.y, DRAIN.z1 + .5));
        const b = put(boy, DRAIN.x - .5, DRAIN.z1 + .25, .35, .8); face(b, 'curious', [.8, -.5], t); /* beside the mouth, pointing at it, never in front of it */ b.headG.rotation.z = .15; b.shR.rotation.z = 1.3; b.shL.rotation.z = -.3; }
      else { const u = ss(T.just, T.came, t); DA.show(DA.count, { noPuff: true, scale: 1.2 }); cam(v(DRAIN.x + lerp(.05, .02, u), DRAIN.y + lerp(.16, .12, u), DRAIN.z1 + lerp(1.15, .8, u)), v(DRAIN.x, DRAIN.y + .03, DRAIN.z1), 40, 8, v(DRAIN.x, DRAIN.y, DRAIN.z1)); }
    } else if (t < T.s7) {
      // 6b. ...and came out the other end: over the bank, the prints step out of the far mouth, one by one; the boy's head pops up
      mood('dawn', 'dawn', 0, v(DRAIN.x, 0, 22)); win = .2;
      DA.show(DA.count, { noPuff: true, scale: 1.2 });
      const kB = reveal(DB, t, T.came + .15, T.s7 - .1, 0, DB.count, { scale: 1.3 });
      const u = ss(T.came, T.s7, t);
      cam(v(DRAIN.x - lerp(1.6, 2.4, u), lerp(1.5, 1.8, u), DRAIN.z0 - lerp(3.0, 3.6, u)), v(DRAIN.x - .4, DRAIN.y + .2, DRAIN.z0 - .6), 44, 14, v(DRAIN.x, DRAIN.y, DRAIN.z0 - .5));
      const pk = ss(at('l6', 'other') - .1, at('l6', 'other') + .15, t), b = put(boy, DRAIN.x + .2, 25.1, 0, .8); b.root.position.y = groundH(DRAIN.x, 25) + DRAIN.h - .95 + pk * .5; face(b, 'shock', [-.2, -.6], t);
    } else if (t < T.s8) {
      // 7. Both sides of a wide river: down the bank to the water's edge... then the camera flies across the estuary to the far shore
      mood('grey', 'grey', 0, v(3, 0, -70));
      RA.show(RA.count, { noPuff: true, scale: 1.6 });
      const kB = reveal(RB, t, at('l7', 'sides') - .1, T.s8 - .1, 0, RB.count, { scale: 1.8 });
      const u = ss(T.s7, T.s8 - .1, t), e = u * u * (3 - 2 * u);
      cam(v(lerp(5.2, 4.2, e), lerp(2.6, 3.2, e) + Math.sin(Math.PI * e) * 6, lerp(-29, -104.5, e)), v(lerp(3.3, 1.7, e), lerp(-1, -.2, e), lerp(-40, -114, e)), 48, lerp(10, 12, e), v(lerp(3.3, 1.7, e), -1, lerp(-39, -113, e)));
    } else if (t < T.satan) {
      // 8. The Times: the newspaper slaps in over the night lane, the quote underlined as it is read
      mood('night', 'night', 0, v(0, 0, 5)); win = 1; lampsOn = 1;
      cam(v(-6, 1.8, 9.5), v(-1, 1.2, 2), 46, 6, v(-2, 1, 3)); LANE.show(LANE.count, { noPuff: true, scale: 1.3 });
      over = times;
    } else if (t < T.s9) {
      // 8b. ...the marks of Satan himself: villagers huddle at a door with a lantern; a horned shadow slides over the wall behind them
      mood('night', 'night', 0, v(2, 1, 2)); win = 1; lampsOn = 1;
      const u = ss(T.satan, T.s9, t);
      cam(v(lerp(3.5, 3.2, u), 1.2, lerp(7.2, 6.5, u)), v(1.6, 1.5, 2.1), 46, 16, v(2.2, 1.3, 2.9));
      const w = put(wife, 2.5, 2.95, -.3); const fr = ss(at('l8', 'himself') - .05, at('l8', 'himself') + .2, t); w.shR.rotation.z = lerp(.15, 2.3, fr); w.shL.rotation.z = -lerp(.15, 2.3, fr);
      const f = put(farmer, 1.8, 3.3, -.25); lantF.visible = true; lantF.userData.li.intensity = 3.2; f.shR.rotation.z = 1.25 + Math.sin(t * 9) * .03 * fr; f.shL.rotation.z = -lerp(.1, 1.4, fr);   // his lantern lights the wall; it trembles once he sees
      const turn = ss(at('l8', 'himself') - .1, at('l8', 'himself') + .2, t);
      face(w, turn > .5 ? 'scared' : 'worried', [lerp(.3, -.9, turn), lerp(.2, .5, turn)], t); face(f, turn > .5 ? 'shock' : 'worried', [lerp(-.2, -.9, turn), lerp(.1, .5, turn)], t); 
      horn.visible = true; horn.material.opacity = .97 * ss(T.satan, T.satan + .3, t); horn.position.set(lerp(.5, .95, u), 1.45, 2.13); horn.rotation.set(0, 0, Math.sin(t * 7) * .02); horn.scale.setScalar(lerp(.7, .74, u)); horn.material.opacity *= .95 + .05 * Math.sin(t * 23);
      TERRACE[2].doorway.material.emissiveIntensity = .2;
    } else if (t < T.back) {
      // 9. One story says hunters followed the trail with dogs: side-on at the edge of the wood, the hounds nose along the prints
      mood('wood', 'wood', 0, v(52, 1, 48));
      WOOD.show(WOOD.count, { noPuff: true, scale: 1.5 }); FIELDS.show(FIELDS.count, { noPuff: true, scale: 1.5 });
      const u = ss(T.s9, T.back, t);
      cam(v(lerp(49.0, 49.3, u), lerp(1.45, 1.4, u), lerp(44.6, 45.6, u)), v(52.4, .75, lerp(50.0, 51.0, u)), 48, 12, v(52.3, .5, lerp(49.4, 50.4, u)));
      HOUNDS.forEach((d, i) => { d.root.visible = true; d.root.scale.setScalar(1.6); const z = lerp(48.6, 49.6, u) + i * 1.5, x = 51.9 + i * 1.3; d.root.position.set(x, groundH(x, z), z); d.root.rotation.y = -Math.PI / 2 - .5; d.sniff(t + i * .7); });
      const h = put(hunter, lerp(52.4, 52.5, u), lerp(51.6, 52.2, u), 0, 1); lantH.visible = true; lantH.userData.li.intensity = 2.2; h.shR.rotation.z = 1.5; walk(h, tc * 7, .5); face(h, 'curious', [.4, 0], t);
      const h2 = put(hunter2, lerp(54.6, 54.7, u), lerp(53.8, 54.4, u), 0, 1); walk(h2, tc * 7 + 1, .5); face(h2, 'worried', [-.3, 0], t);
    } else if (t < T.s10) {
      // 9b. ...and the dogs came back terrified: they burst out of the trees (screen left), tails tucked, and bolt across in front of the hunt
      //     Placed by projection (9:16): hounds cross ndc x -.75 -> +.85 on a 3/4 diagonal (flat cards must not run edge-on), mid-frame on "terrified";
      //     both hunters stay inside +-.5; the camera tilts down so the dark canopy never becomes a dead black band.
      mood('wood2', 'wood2', 0, v(53, 1, 49));
      WOOD.show(WOOD.count, { noPuff: true, scale: 1.5 });
      const u = ss(T.back, T.s10, t);
      cam(v(lerp(50.6, 50.4, u), lerp(1.75, 1.65, u), lerp(44.4, 44.1, u)), v(53.0, .5, 50.0), 50, 10, v(53.0, .5, 49.6));
      const PATH = [[55.7, 50.8, 51.17, 47.78], [56.8, 52.0, 51.46, 48.42]];
      HOUNDS.forEach((d, i) => { const [x0, z0, x1, z1] = PATH[i]; d.root.visible = true; d.root.scale.setScalar(1.6); const q = clamp((t - T.back - .02 - i * .2) / 1.73), x = lerp(x0, x1, q), z = lerp(z0, z1, q);
        d.root.position.set(x, groundH(x, z), z); d.root.rotation.y = 2.556; d.run(t * 24 + i * 2, 1); d.tailP.rotation.z = -1.7; d.headP.rotation.z = -.3; });
      const sc = ss(T.back + .3, T.back + .6, t);
      const h = put(hunter, 52.66, 51.81, .35, 1); lantH.visible = true; lantH.userData.li.intensity = 2.4; h.shR.rotation.z = lerp(1.5, 2.4, sc); h.shL.rotation.z = -lerp(.2, 1.2, sc); face(h, sc > .5 ? 'shock' : 'curious', [lerp(.2, -.7, sc), -.3], t);
      const h2 = put(hunter2, 54.79, 52.35, .3, 1); h2.shL.rotation.z = -lerp(.2, 2.3, sc); face(h2, sc > .5 ? 'scared' : 'worried', [lerp(-.3, -.8, sc), -.3], t); shake(t, T.back + .3, .03, 4);
    } else if (t < T.s11) {
      // 10. A vicar blamed escaped kangaroos (the bubble)... then admitted he'd made it up (a sheepish grin, the bubble pops)
      mood('study', 'study', 0, v(0, 1, 398)); STUDY.g.visible = true; STUDY.key.intensity = 1.6; lampsOn = 1;
      const u = ss(T.s10, T.s11, t);
      cam(v(lerp(.5, .3, u), lerp(1.55, 1.5, u), lerp(401.2, 400.6, u)), v(0, 1.35, 398.6), 44, 16, v(0, 1.4, 398.4));
      const r = put(vicar, .1, 398.25, 0); r.root.position.y = 0;
      const own = t > at('l10', 'admitted') - .1;
      face(r, own ? 'smug' : (t < at('l10', 'escaped') ? 'idea' : 'proud'), own ? [.6, -.2] : [-.3, .6], t);
      if (!own) { r.shR.rotation.z = 2.4 + Math.sin(tc * 8) * .1; r.shL.rotation.z = -.3; } else { r.shR.rotation.z = 2.7; r.shL.rotation.z = -.5; r.headG.rotation.z = -.12; r.hat && (r.hat.position.y = r.hatY + .05); }
      over = bubble;
    } else if (t < T.s12) {
      // 11. Others said rats, badgers, a runaway balloon: cards over the prints on the wall top. Nothing explained all of it
      mood('dawn', 'dawn', 0, v(-20, 2, 10)); win = .2;
      const u = ss(T.s11, T.s12, t);
      WB.show(WB.count, { noPuff: true, scale: 1.6 }); WA.show(WA.count, { noPuff: true, scale: 1.4 });
      cam(v(lerp(-14.2, -14.8, u), lerp(3.6, 3.2, u), lerp(11.8, 11.3, u)), v(-22, WALL.top, WALL.z), 44, 10, v(-18, WALL.top, WALL.z));
      over = theories;
    } else if (t < T.s13) {
      // 12. Then the snow melted... and the trail was gone: grey thaw on the lane, drips from the eaves, the prints soften and vanish
      mood('thaw', 'thaw', 0, v(0, 0, 5));   /* cut straight into the thaw light: a .6 s sun swing after the cut swept the eave shadow off the snow in one frame */
      const u = ss(T.s12, T.s13, t), th = ss(T.s12 + .2, at('l12', 'gone') + .1, t);
      snowThaw(th * .85);
      LANE.show(LANE.count, { noPuff: true, scale: 1.3 * (1 - th * .5) });
      cam(v(lerp(-7, -5, u), lerp(1.4, 1.2, u), lerp(7.6, 7.2, u)), v(lerp(-2, 1, u), .4, 4.2), 46, 12, v(-1.5, .3, 5));
      drips.forEach((d, i) => { const R = mulberry(i + 9), x = -9 + R() * 18, ph = ((t * 1.2 + R()) % 1); d.visible = true; d.position.set(x, 2.4 - ph * 2.3, 2.75); d.scale.setScalar(.06); d.material.opacity = .8 * (1 - ph); d.material.color.set('#e8f0ff'); });
    } else {
      // 13. So what walked through Devon that night... and where did it go? Night again; the prints come down the lane, straight at us.
      //     The last one lands right under the lens on "go". Hard cut
      mood('night', 'night', 0, v(4, 0, 5)); win = 1; lampsOn = 1;
      const k = reveal(END, t, T.s13 - .1, T.go + .05, 3, END.count, { scale: 1.25 }); moon.visible = true;
      const u = ss(T.s13, T.go, t);
      cam(v(8.3, lerp(.75, .55, u), 5.0), v(lerp(1, 4, u), .05, 5.0), 44, 26, END.pt(k));
      handheld(t, 1);
      if (t >= T.go) shake(t, T.go, .05, 6);
      if (t >= T.out) fade = 0;
    }
    people.forEach((r, i) => { if (!r.root.visible) return; const b = tc * 2.2 + i * 1.7; r.headG.rotation.z += Math.sin(b) * .02; r.headG.rotation.x = (r.headG.rotation.x || 0) + Math.sin(b * .7) * .02; r.shL.rotation.z += Math.sin(b * .9) * .035; r.shR.rotation.z -= Math.sin(b * .8 + 1) * .035; r.bodyG.rotation.z = (r.bodyG.rotation.z || 0) + Math.sin(b * .5) * .01; });
    windowsGlow(win); lampsSet(t, lampsOn);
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
  // a crunch for every print that presses in on screen
  const steps = (Tr, t0, t1, k0, k1, vol = 1) => { for (let i = Math.ceil(k0); i < k1; i++) { const t = t0 + (i - k0) / (k1 - k0) * (t1 - t0); if (t >= t0 && t < t1) EV.push({ t, type: 'step', vol }); } };
  steps(ROOF, -.3, T.s2 - .25, 9, ROOF.count, 1);
  steps(TRAILS.wallA, T.s5 - .1, at('l5', 'walls') + .1, 2, TRAILS.wallA.count, .8); steps(TRAILS.wallB, T.keep + .15, at('l5', 'top') + .3, 0, TRAILS.wallB.count, .7);
  steps(TRAILS.drainA, T.s6 - .1, at('l6', 'drainpipe') + .2, 2, TRAILS.drainA.count, .7); steps(TRAILS.drainB, T.came + .15, T.s7 - .1, 0, TRAILS.drainB.count, .8);
  steps(TRAILS.riverB, at('l7', 'sides') - .1, T.s8 - .1, 0, TRAILS.riverB.count, .6);
  steps(END, T.s13 - .1, T.go + .05, 3, END.count, 1);
  EV.push({ t: 0, type: 'boom' }, { t: 0, type: 'night', dur: T.s2 }, { t: T.s2 - .02, type: 'cut' });
  EV.push({ t: T.s2, type: 'dawn', dur: T.s5 - T.s2 }, { t: T.s2 + .1, type: 'rooster' }, { t: T.villagers, type: 'door' }, { t: at('l2', 'snow'), type: 'gasp' }, { t: T.s3, type: 'hit' });
  EV.push({ t: T.mile, type: 'slap' }, { t: T.mile + .15, type: 'scratch', dur: T.s4 - T.mile - .4 });
  EV.push({ t: T.s4, type: 'whoosh' }, { t: T.s5, type: 'dawn', dur: T.s7 - T.s5 }, { t: at('l5', 'walls') + .05, type: 'hit' }, { t: T.keep + .1, type: 'rise', dur: T.s6 - T.keep });
  EV.push({ t: T.just, type: 'pipe', dur: T.came - T.just }, { t: T.came, type: 'cut' }, { t: at('l6', 'other') + .05, type: 'pop' });
  EV.push({ t: T.s7, type: 'water', dur: T.s8 - T.s7 }, { t: T.s7 + .3, type: 'whoosh' });
  EV.push({ t: T.s8, type: 'slap' }, { t: at('l8', 'some'), type: 'scratch', dur: wend('l8', 'himself') - at('l8', 'some') }, { t: T.satan, type: 'night', dur: T.s9 - T.satan }, { t: T.satan + .05, type: 'shadow' });
  EV.push({ t: T.s9, type: 'woodnight', dur: T.s10 - T.s9 }, { t: T.s9 + .2, type: 'sniff', dur: T.back - T.s9 - .3 }, { t: T.back + .05, type: 'yelp' }, { t: T.back + .1, type: 'scamper', dur: 1.2 });
  EV.push({ t: T.s10, type: 'study', dur: T.s11 - T.s10 }, { t: at('l10', 'blamed'), type: 'bloop' }, { t: at('l10', 'kangaroos'), type: 'boing', dur: at('l10', 'then') - at('l10', 'kangaroos') }, { t: at('l10', 'admitted'), type: 'pop' });
  EV.push({ t: T.s11, type: 'dawn', dur: T.s12 - T.s11 }, { t: T.rats - .05, type: 'slap' }, { t: T.badgers - .05, type: 'slap' }, { t: T.balloon - .05, type: 'slap' }, { t: T.nothing + .28, type: 'stamp' });
  EV.push({ t: T.s12, type: 'thaw', dur: T.s13 - T.s12 });
  EV.push({ t: T.s13, type: 'night', dur: DUR - T.s13 }, { t: T.go, type: 'sting' }, { t: T.out, type: 'cut' });
  EV.sort((a, b) => a.t - b.t);
  return { render, DUR, EV, T, P };
}
