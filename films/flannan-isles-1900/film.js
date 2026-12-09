// The Flannan Isles (December 1900): the shots. Narration offsets P[line] place each voice line; each beat is timed to its words.
// Characters pose on twos; the camera, the sea, rain, smoke and spray move on ones. Captions sit at one fixed height (74%).
export function setup(E, WORDS) {
  const { THREE, scene, camera, post, makeChar, walk: walk0, run: run0, mood, caption, CAST, v, ox, P: PP, mulberry, W: SW, H: SH,
    seaSet, SURF, groundH, windowsGlow, CMP, STAIR, WEST, LH, HOUSE, COMPOUND, LANDING, WESTL, ARCHTOR, HESP, BOAT, FLARE, KITCHEN, BEDROOM, OILSKIN } = E;
  // ---------- timing ----------
  const L = Object.fromEntries(WORDS.map(l => [l.id, l]));
  const GAP = { l2: .3, l3: .25, l4: .2, l5: .25, l6: .2, l7: .25, l8: .25, l9: .3, l10: .3, l11: .3, l12: .35, l13: .45 };
  const P = {}; { let t0 = 0; for (const l of WORDS) { P[l.id] = t0; const nx = WORDS[WORDS.indexOf(l) + 1]; t0 += L[l.id].speech1 + (nx ? (GAP[nx.id] ?? .2) : 0); } }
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
  const KEY = new Set(['three', 'keepers', 'vanished', 'tiny', 'island', 'clock', 'stopped', 'scotland', '1900', 'ship', 'dark', 'storms', 'christmas', 'whistle', 'flare', 'nobody', 'flag', 'alone', 'gate', 'door', 'beds', 'unmade', 'fire', 'cold', 'days', 'oilskin', 'gone', 'one', 'peg', 'storm', 'shirtsleeves', 'west', 'twisted', 'box', '110', 'feet', 'wave', 'serpent', 'kidnappers', 'murder', 'never', 'found', 'coat']);
  const CH = [];
  for (const l of WORDS) {
    let cur = null;
    l.words.forEach((w, i) => {
      const gap = i ? w.t0 - l.words[i - 1].t1 : 99;
      if (!cur || cur.words.length >= 3 || gap > .2 || /[.,!?:]$/.test(l.words[i - 1]?.w || '') && cur.words.length >= 1) { cur = { words: [], times: [], key: [] }; CH.push(cur); cur.line = l.id; }
      const bare = w.w.toLowerCase().replace(/[^a-z0-9,' -]/g, '').replace(/,$/, '');
      cur.key.push(KEY.has(bare) ? cur.words.length : -1);
      cur.words.push(w.w.toUpperCase().replace(/[.!?:]/g, '').replace(/,$/, '')); cur.times.push(P[l.id] + w.t0); cur.t1 = P[l.id] + w.t1;
    });
  }
  CH.forEach((c, i) => { c.t0 = c.times[0]; const nx = CH[i + 1]; c.end = nx && nx.line === c.line ? nx.times[0] : c.t1 + .35; c.key = c.key.filter(k => k >= 0); });

  // ---------- the cast ----------
  const ducat = makeChar(CAST.ducat), marshall = makeChar(CAST.marshall), mac = makeChar(CAST.macarthur), moore = makeChar(CAST.moore);
  const people = [ducat, marshall, mac, moore];
  for (const r of people) scene.add(r.root);
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o });
  const glowS = (() => { const c = PP.cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,220,150,1)'); g.addColorStop(.3, 'rgba(255,170,80,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const puffS = (() => { const c = PP.cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.55, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const mkLantern = () => { const g = new THREE.Group(); const gl = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, .18, 10), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb050', emissiveIntensity: 2.2 })); gl.position.y = -.16; g.add(gl);
    for (const yy of [-.05, -.26]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.18, .03, .18), mat('#22282a', { metalness: .5 })); b.position.y = yy; g.add(b); }
    const li = new THREE.PointLight('#ffb060', 0, 8, 1.6); li.position.y = -.16; g.add(li); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowS, color: '#ffc070', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(.7); sp.position.y = -.16; g.add(sp); g.userData.li = li; return g; };
  const lantD = mkLantern(); ducat.handR.add(lantD);
  const lantG = mkLantern(); scene.add(lantG);   // the lantern left lying in the yard
  // spray: white puffs for the gust that wipes the keepers away, and for the bow slamming into the swell
  const spray = [...Array(30)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffS, color: '#eef4f8', transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); return s; });
  // the ghost outlines of the two coats that were gone: dashed paper outlines on the empty pegs
  const ghostC = (() => { const W2 = 300, H2 = 560, c = PP.cv(W2 * 2, H2 * 2), x = c.getContext('2d'); x.scale(2, 2);
    const pts = [[150, 14], [176, 30], [212, 44], [246, 110], [262, 330], [250, 520], [190, 548], [110, 548], [50, 520], [38, 330], [54, 110], [88, 44], [124, 30]];
    x.setLineDash([22, 14]); x.lineWidth = 9; x.strokeStyle = '#f4efe2'; x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.stroke();
    x.setLineDash([]); x.font = '120px "Lilita One"'; x.fillStyle = 'rgba(244,239,226,.9)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 150, 290); return new THREE.CanvasTexture(c); })();
  const ghosts = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.56 * 1.2 * 300 / 300, 1.05 * 1.2), new THREE.MeshBasicMaterial({ map: ghostC, transparent: true, depthWrite: false, opacity: 0 })); m.geometry.translate(0, -.6, 0); m.position.copy(KITCHEN.pegs[i]).add(v(.03, .02, 0)); m.rotation.y = Math.PI / 2; KITCHEN.g.add(m); return m; });

  function hideAll() {
    for (const r of people) { r.rest(); r.root.visible = false; r.root.position.set(0, 0, 0); r.root.rotation.set(0, 0, 0); r.root.scale.setScalar(1); }
    lantD.visible = false; lantD.userData.li.intensity = 0; lantG.visible = false; lantG.userData.li.intensity = 0;
    spray.forEach(s => s.visible = false); ghosts.forEach(g => g.material.opacity = 0);
    ARCHTOR.hide(); HESP.hide(); BOAT.G.visible = false; FLARE.set(0);
    LH.on(0, 0); windowsGlow(0); HOUSE.doorway.material.emissiveIntensity = 0; HOUSE.doorG.rotation.y = 0; COMPOUND.leaves.forEach(l => l.rotation.y = 0);
    KITCHEN.fire.emissiveIntensity = 0; KITCHEN.fireLight.intensity = 0; KITCHEN.oil.emissiveIntensity = 0; KITCHEN.oilLight.intensity = 0; KITCHEN.door.rotation.y = 0; KITCHEN.pend.rotation.z = 0;
    OILSKIN.rotation.set(0, Math.PI / 2, 0);
  }
  const SUBJ = { p: v(0, 0, 0) };
  function cam(pos, tgt, fov, aper = 14, focusP = tgt, maxCoc = 6) {
    SUBJ.p.copy(focusP); camera.fov = fov; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt); camera.updateProjectionMatrix();
    post.dof.focus = camera.position.distanceTo(focusP); post.dof.aper = aper; post.dof.maxCoc = maxCoc;
  }
  const shake = (t, t0, a = .04, d = 9) => { const k = Math.exp(-Math.max(0, t - t0) * d) * (t >= t0 ? 1 : 0); camera.position.x += Math.sin(t * 90) * a * k; camera.position.y += Math.cos(t * 77) * a * k; };
  const handheld = (t, a = 1) => { camera.position.x += Math.sin(t * 1.9) * .012 * a; camera.position.y += Math.sin(t * 1.4 + 1) * .01 * a; };
  const bob = (t, a = 1) => { camera.position.y += Math.sin(t * 1.1) * .35 * a; camera.position.x += Math.sin(t * .8 + 1) * .15 * a; };   // a camera riding the swell
  // stand a character at (x, z) on the ground (or at floor height y), turned to the camera plus yawOff
  function put(r, x, z, yawOff = 0, s = 1, y = null) { r.root.visible = true; r.root.position.set(x, y ?? groundH(x, z) - .02, z); r.root.rotation.set(0, Math.atan2(camera.position.x - x, camera.position.z - z) + yawOff, 0); r.root.scale.setScalar(s); return r; }
  const face = (r, emo, look = [0, 0], t = 0) => r.face({ emo, look, k: twos(t) });
  const proj = p => { camera.updateMatrixWorld(); const q = p.clone().project(camera); return [(q.x + 1) / 2 * SW, (1 - q.y) / 2 * SH]; };
  const heading = (G, dx, dz) => { G.rotation.y = Math.atan2(dx, dz); };   // point a ship's bow (+z) along (dx, dz)

  // ---------- shot times ----------
  const T = {
    s1: 0, wipe: at('l1', 'vanished') - .12, isle: at('l1', 'island') - .12, clock: at('l1', 'and') - .06,
    s2: P.l2 - .05, ship: at('l2', 'a', 0) - .08,
    s3: P.l3 - .05, cal: at('l3', 'until') - .12,
    s4: P.l4 - .05, whistle: at('l4', 'whistle'), fired: at('l4', 'fired') - .1, nobody: at('l4', 'nobody') - .1, noflag: at('l4', 'no', 1) - .1,
    s5: P.l5 - .05,
    s6: P.l6 - .05, door6: at('l6', 'the', 1) - .1, beds: at('l6', 'the', 2) - .1,
    s7: P.l7 - .05,
    s8: P.l8 - .05, but8: at('l8', 'but') - .05,
    s9: P.l9 - .05, out9: at('l9', 'in', 1) - .12,
    s10: P.l10 - .05, iron: at('l10', 'iron') - .1, box: at('l10', 'and') - .1,
    s11: P.l11 - .05, others: at('l11', 'others') - .12,
    s12: P.l12 - .05, s13: P.l13 - .05, coat: at('l13', 'coat'), out: end('l13') + .25,
  };

  // ---------- 2D overlays ----------
  const INK = PP.INK;
  const txt = (s, x, y, fs, col = INK, al = 'center', font = 'Lilita One') => { ox.font = `${fs}px "${font}"`; ox.textAlign = al; ox.textBaseline = 'middle'; ox.fillStyle = col; ox.fillText(s, x, y); ox.textAlign = 'start'; };
  const paper = (x0, y0, w, h, col, rot = 0) => { ox.save(); ox.translate(x0 + w / 2, y0 + h / 2); ox.rotate(rot); ox.shadowColor = 'rgba(0,0,0,.45)'; ox.shadowBlur = 30; ox.shadowOffsetY = 14; ox.fillStyle = col; ox.fillRect(-w / 2, -h / 2, w, h); ox.shadowColor = 'transparent'; ox.lineWidth = 6; ox.strokeStyle = INK; ox.strokeRect(-w / 2, -h / 2, w, h); ox.restore(); };
  const bounceIn = (t, t0, d = .18) => { const u = ss(t0 - .02, t0 + d, t); return [u, 1 + .1 * Math.exp(-(t - t0 - d) * 10) * Math.cos((t - t0) * 25) * (t > t0 + d ? 1 : 0)]; };
  // rain: slanted streaks on ones, in three depths (far thin and slow, near long and fast)
  function rain(t, k = 1, wind = .35) {
    if (k <= 0) return; ox.save(); ox.lineCap = 'round';
    for (let i = 0; i < 260; i++) { const R = mulberry(i * 7 + 3), d = i % 3, sp = [1.1, 1.6, 2.4][d], len = [26, 44, 80][d] * SH / 1920, x0 = R() * (SW + 400) - 200 - SH * wind * .5, ph = R();
      const y = (((t * sp + ph) % 1) * (SH + 300)) - 150, x = x0 + y * wind;
      ox.strokeStyle = `rgba(205,220,240,${Math.min(.6, [.16, .24, .32][d] * k)})`; ox.lineWidth = [1.5, 2.2, 3.2][d] * SW / 1080; ox.beginPath(); ox.moveTo(x, y); ox.lineTo(x + len * wind, y + len); ox.stroke(); }
    ox.restore(); }
  const tint = (col, a) => { if (a <= 0) return; ox.fillStyle = col.replace('A', a); ox.fillRect(0, 0, SW, SH); };
  // a flashback frame: warm sepia wash, a soft dark border, film scratches flickering on twos
  function flashFrame(t, k = 1) { tint('rgba(90,60,30,A)', .16 * k); const g = ox.createRadialGradient(SW / 2, SH * .45, SH * .25, SW / 2, SH * .45, SH * .7); g.addColorStop(0, 'rgba(20,12,6,0)'); g.addColorStop(1, `rgba(20,12,6,${.55 * k})`); ox.fillStyle = g; ox.fillRect(0, 0, SW, SH);
    const R = mulberry(Math.floor(t * 12) * 13 + 1); ox.strokeStyle = `rgba(240,225,200,${.25 * k})`; ox.lineWidth = 2; for (let i = 0; i < 3; i++) { const x = R() * SW; ox.beginPath(); ox.moveTo(x, 0); ox.lineTo(x + (R() - .5) * 20, SH); ox.stroke(); } }
  // "Scotland, December 1900": a paper map of the north of Scotland; the Flannan Isles pinned out in the Atlantic west of Lewis
  const MAINLAND = [[-3.05, 54.98], [-3.6, 54.88], [-4.4, 54.68], [-4.86, 54.64], [-5.15, 54.85], [-5.0, 55.05], [-4.9, 55.4], [-4.9, 55.75], [-5.35, 55.75], [-5.6, 55.3], [-5.8, 55.32], [-5.65, 55.9], [-5.6, 56.25], [-5.7, 56.5], [-6.2, 56.7], [-5.75, 56.9], [-5.6, 57.1], [-5.85, 57.5], [-5.4, 57.9], [-5.2, 58.3], [-5.0, 58.62], [-4.4, 58.55], [-3.4, 58.62], [-3.02, 58.65], [-3.1, 58.4], [-3.9, 57.88], [-4.25, 57.5], [-3.4, 57.72], [-2.0, 57.7], [-1.8, 57.5], [-2.1, 57.1], [-2.5, 56.7], [-2.8, 56.45], [-2.6, 56.28], [-3.2, 56.05], [-2.6, 56.0], [-2.0, 55.8], [-2.2, 55.6], [-2.7, 55.3]];
  const ISLES = [[[-6.25, 58.52], [-6.12, 58.3], [-6.38, 58.18], [-6.6, 57.92], [-6.95, 57.73], [-7.1, 57.82], [-7.06, 58.05], [-6.95, 58.25], [-6.6, 58.38]],
    [[-7.2, 57.68], [-7.15, 57.4], [-7.3, 57.1], [-7.45, 57.0], [-7.5, 57.35], [-7.45, 57.65]],
    [[-6.2, 57.65], [-5.7, 57.25], [-5.95, 57.05], [-6.5, 57.2], [-6.75, 57.45], [-6.4, 57.4]],
    [[-6.25, 56.6], [-5.7, 56.45], [-5.85, 56.3], [-6.35, 56.3]]];
  const FLAN = [-7.59, 58.29];
  function map(t) {
    const t0 = T.s2, [u, b] = bounceIn(t, t0);
    tint('rgba(6,10,16,A)', .5 * u);
    const w = SW * .84, h = SH * .5, x0 = SW / 2 - w / 2, y0 = SH * .1 + (1 - u) * SH * .6;
    const lon0 = -8.3, lon1 = -1.4, lat0 = 54.5, lat1 = 59.0, px = lo => x0 + w * (lo - lon0) / (lon1 - lon0), py = la => y0 + h * (1 - (la - lat0) / (lat1 - lat0));
    ox.save(); ox.translate(SW / 2, y0 + h / 2); ox.scale(b, b); ox.rotate(-.02); ox.translate(-SW / 2, -(y0 + h / 2));
    paper(x0, y0, w, h, '#a9bfcc');
    ox.save(); ox.beginPath(); ox.rect(x0, y0, w, h); ox.clip();
    const land = pts => { ox.beginPath(); pts.forEach(([lo, la], i) => i ? ox.lineTo(px(lo), py(la)) : ox.moveTo(px(lo), py(la))); ox.closePath(); ox.fillStyle = '#e9dfc4'; ox.fill(); ox.lineWidth = 4; ox.strokeStyle = INK; ox.lineJoin = 'round'; ox.stroke(); };
    land(MAINLAND); ISLES.forEach(land);
    txt('SCOTLAND', px(-3.9), py(56.9), SW * .05, '#6a5a48', 'center', 'IM Fell English');
    txt('ATLANTIC', px(-7.2), py(55.6), SW * .034, '#3a5a72', 'center', 'IM Fell English'); txt('OCEAN', px(-7.2), py(55.3), SW * .034, '#3a5a72', 'center', 'IM Fell English');
    // the pin drops onto the isles, then rings pulse out from it
    const pu = ss(t0 + .35, t0 + .6, t), fx = px(FLAN[0]), fy = py(FLAN[1]);
    for (let i = 0; i < 3; i++) { const q = ((t - t0 - .6) * .9 + i / 3) % 1; if (t > t0 + .6) { ox.strokeStyle = `rgba(196,42,30,${.8 * (1 - q)})`; ox.lineWidth = 5; ox.beginPath(); ox.arc(fx, fy, 14 + q * 80, 0, Math.PI * 2); ox.stroke(); } }
    ox.restore();
    if (pu > 0) { const dy = (1 - pu) * -SH * .08; ox.fillStyle = '#c42a1e'; ox.strokeStyle = INK; ox.lineWidth = 5; ox.beginPath(); ox.arc(fx, fy - 46 + dy, 20, Math.PI, 0); ox.lineTo(fx, fy + dy); ox.closePath(); ox.fill(); ox.stroke(); ox.fillStyle = '#f4efe2'; ox.beginPath(); ox.arc(fx, fy - 46 + dy, 7, 0, Math.PI * 2); ox.fill(); }
    if (pu >= 1) { ox.save(); ox.translate(fx + 34, fy - 96); ox.rotate(-.03); paper(0, -32, SW * .36, 64, '#f4efe2'); txt('FLANNAN ISLES', SW * .18, 2, SW * .044, INK); ox.restore(); }
    ox.restore();
  }
  // "until the day after Christmas": a tear-off calendar, the days ripped away until the 26th
  const DAYS = [[19, 'WEDNESDAY'], [20, 'THURSDAY'], [21, 'FRIDAY'], [22, 'SATURDAY'], [23, 'SUNDAY'], [24, 'MONDAY'], [25, 'TUESDAY'], [26, 'WEDNESDAY']];
  function calendar(t) {
    const t0 = T.cal, [u, b] = bounceIn(t, t0, .15);
    tint('rgba(6,10,16,A)', .45 * u);
    const w = SW * .54, h = w * 1.15, cx = SW / 2, y0 = SH * .17 + (1 - u) * SH * .6;
    ox.save(); ox.translate(cx, y0 + h / 2); ox.scale(b, b); ox.rotate(.03); ox.translate(-cx, -(y0 + h / 2));
    paper(cx - w / 2, y0, w, h * .22, '#b3261e'); txt('DECEMBER 1900', cx, y0 + h * .11, w * .1, '#f4efe2');
    const n = DAYS.length - 1, tt = clamp((t - t0 - .15) / (end('l3') - .25 - t0 - .15)), k = Math.min(n, Math.floor(tt * n + 1e-6)), f = tt * n - k;
    const page = (i, yy, rot, a) => { const [d, dn] = DAYS[i]; ox.save(); ox.globalAlpha = a; ox.translate(cx, yy + h * .39); ox.rotate(rot); paper(-w / 2, -h * .39, w, h * .78, '#f4efe2'); txt(String(d), 0, -h * .04, w * .48, d === 25 ? '#b3261e' : INK); txt(dn, 0, h * .27, w * .085, '#6a5a48'); ox.restore(); };
    page(Math.min(n, k + 1), y0 + h * .22, 0, 1);
    if (k < n) page(k, y0 + h * .22 + f * f * SH * .5, f * .6, 1 - f * .3);
    const c = ss(end('l3') - .3, end('l3') - .05, t); if (k === n && c > 0) { ox.strokeStyle = '#c42a1e'; ox.lineWidth = 10; ox.beginPath(); ox.ellipse(cx, y0 + h * .57, w * .34, h * .26, -.1, -1.4, -1.4 + Math.PI * 2 * c); ox.stroke(); }
    ox.restore();
  }
  // "a box kept 110 feet above the sea": a ruler climbing the cliff from the waterline to the crevice; the empty space marked
  function measure(t) {
    const base = proj(v(WESTL.cliffX - 4, -40, WESTL.cz)), top = proj(v(WESTL.cliffX - .3, WESTL.cy, WESTL.cz)), u = ss(at('l10', 'kept') - .1, at('l10', 'feet') + .2, t);
    if (u <= 0) return; const x = top[0] - SW * .02, yb = base[1], yt = lerp(yb, top[1], u);
    ox.save(); ox.lineCap = 'round'; ox.strokeStyle = '#ffcf3a'; ox.lineWidth = 7; ox.shadowColor = 'rgba(0,0,0,.6)'; ox.shadowBlur = 10;
    ox.beginPath(); ox.moveTo(x, yb); ox.lineTo(x, yt); ox.stroke(); ox.lineWidth = 5;
    for (let i = 0; i <= 11; i++) { const yy = lerp(yb, top[1], i / 11); if ((yb - yy) > (yb - yt) + 1) break; ox.beginPath(); ox.moveTo(x - (i % 5 ? 12 : 22), yy); ox.lineTo(x + (i % 5 ? 12 : 22), yy); ox.stroke(); }
    const n = Math.round(110 * u); ox.shadowBlur = 0; ox.save(); ox.translate(x - SW * .2, yt); ox.lineJoin = 'round'; ox.font = `${SW * .07}px "Lilita One"`; ox.textAlign = 'center'; ox.textBaseline = 'middle'; ox.lineWidth = SW * .016; ox.strokeStyle = '#120d0a'; ox.strokeText(`${n} FT`, 0, 0); ox.fillStyle = '#ffcf3a'; ox.fillText(`${n} FT`, 0, 0); ox.restore();
    const g = ss(at('l10', 'gone') - .1, at('l10', 'gone') + .15, t);
    if (g > 0) { const bw = SW * .16, bh = SW * .11; ox.setLineDash([16, 12]); ox.strokeStyle = `rgba(255,255,255,${g})`; ox.lineWidth = 6; ox.strokeRect(top[0] - bw / 2, top[1] - bh / 2, bw, bh); ox.setLineDash([]);
      ox.save(); ox.translate(top[0] + bw * .9, top[1] - bh * .9); ox.rotate(-.18); ox.scale(1 + .4 * (1 - g), 1 + .4 * (1 - g)); ox.globalAlpha = g; ox.strokeStyle = '#d43a2a'; ox.lineWidth = 9; ox.strokeRect(-SW * .14, -SW * .055, SW * .28, SW * .11); txt('GONE', 0, 4, SW * .075, '#d43a2a'); ox.restore(); }
    ox.restore();
  }
  // "Officials blamed a giant wave": a paper wave in three layers rises up the cliff, curls and breaks over the landing
  function wave(t) {
    const t0 = at('l11', 'blamed') - .15, tc = at('l11', 'wave') + .1, k = ss(t0, tc, t), br = ss(tc, tc + .45, t), out = ss(T.others - .35, T.others, t);
    if (k <= 0 || out >= 1) return; const land = proj(v(WESTL.slab.x0, WESTL.slab.y, WEST.z));
    const crestY = lerp(SH * 1.08, land[1] - SH * .06, k) + br * SH * .05 + out * SH * .6;
    const yAt = (x, dy, amp, ph, i) => { const cur = Math.exp(-(((x - land[0]) / (SW * .3)) ** 2)); return crestY + dy - cur * SH * .08 * (1 - br * .5) + Math.sin(i * .9 + ph + t * 3) * amp; };
    const layer = (dy, col, amp, ph, foam) => { ox.beginPath(); ox.moveTo(-20, SH + 20);
      for (let i = 0; i <= 40; i++) { const x = i / 40 * (SW + 40) - 20; ox.lineTo(x, yAt(x, dy, amp, ph, i)); }
      ox.lineTo(SW + 20, SH + 20); ox.closePath(); const top = crestY + dy - SH * .1, gr = ox.createLinearGradient(0, top, 0, top + SH * .45); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
      ox.fillStyle = gr; ox.fill(); ox.lineWidth = 6; ox.strokeStyle = INK; ox.stroke();
      // streaks of foam running down the face of the water, a paper-cut white line under the crest
      ox.save(); ox.clip(); ox.strokeStyle = 'rgba(230,240,240,.55)'; ox.lineWidth = 4; ox.lineCap = 'round';
      for (let j = 1; j <= 3; j++) { ox.beginPath(); for (let i = 0; i <= 40; i++) { const x = i / 40 * (SW + 40) - 20, y = yAt(x, dy, amp * .6, ph + j, i) + j * SH * .045 + Math.sin(i * 1.7 + j) * 6; if ((i + j * 3) % 9 < 5) ox.lineTo(x, y); else ox.moveTo(x, y); } ox.stroke(); } ox.restore();
      if (foam) { const RR = mulberry(11); for (let i = 0; i <= 40; i++) { const x = i / 40 * (SW + 40) - 20 + (RR() - .5) * 14, cur = Math.exp(-(((x - land[0]) / (SW * .3)) ** 2)), rx = 14 + RR() * 16 + cur * 22, ry = 8 + RR() * 7 + cur * 8;
          ox.fillStyle = RR() < .3 ? '#d8e6e8' : '#f6f8f6'; ox.lineWidth = 3; ox.beginPath(); ox.ellipse(x, yAt(x, dy, amp, ph, i) - ry * .3, rx, ry, (RR() - .5) * .5, 0, Math.PI * 2); ox.fill(); ox.stroke(); } } };
    ox.save(); layer(SH * .12, ['#1e3c46', '#0a161c'], 18, 0, false); layer(SH * .05, ['#2c5a64', '#10242a'], 22, 1.7, false); layer(0, ['#3a7a82', '#14303a'], 26, 3.1, true);
    if (br > 0) { const R = mulberry(5); for (let i = 0; i < 40; i++) { const a = -Math.PI * (.1 + .8 * R()), r = br * SH * (.08 + .22 * R()), x = land[0] + Math.cos(a) * r * 1.3, y = land[1] + Math.sin(a) * r - SH * .02; ox.fillStyle = `rgba(244,248,250,${.9 * (1 - br * .6) * (1 - out)})`; ox.beginPath(); ox.arc(x, y, 8 + R() * 26 * (1 - br * .4), 0, Math.PI * 2); ox.fill(); } }
    ox.restore();
  }
  // the whispered theories: three cards slap in on their words
  const theoryCard = (t, t0, x, y, rot, label, draw) => { const [u, b] = bounceIn(t, t0); if (u <= 0) return; const w = SW * .42, h = SW * .48;
    ox.save(); ox.translate(x, y - (1 - u) * SH * .6); ox.rotate(rot + (1 - u) * .25); ox.scale(b, b); paper(-w / 2, -h / 2, w, h, '#f4ecd8'); draw(0, -h * .1, w); txt(label, 0, h * .36, SW * (label.length > 10 ? .044 : .052), INK); ox.restore(); };
  const serpentD = (x, y, w) => { ox.lineWidth = 5; ox.strokeStyle = INK; ox.lineJoin = 'round';
    ox.fillStyle = '#3a6a8a'; ox.fillRect(x - w * .42, y + w * .12, w * .84, w * .16);
    for (const [cx, r] of [[-.24, .11], [.02, .12]]) { ox.fillStyle = '#4a7a4a'; ox.beginPath(); ox.arc(x + cx * w, y + w * .14, r * w, Math.PI, 0); ox.arc(x + cx * w, y + w * .14, (r - .06) * w, 0, Math.PI, true); ox.closePath(); ox.fill(); ox.stroke(); }
    ox.fillStyle = '#4a7a4a'; ox.beginPath(); ox.moveTo(x + w * .16, y + w * .14); ox.quadraticCurveTo(x + w * .2, y - w * .2, x + w * .3, y - w * .2); ox.lineTo(x + w * .4, y - w * .14); ox.lineTo(x + w * .3, y - w * .1); ox.quadraticCurveTo(x + w * .26, y + w * .02, x + w * .24, y + w * .14); ox.closePath(); ox.fill(); ox.stroke();
    ox.fillStyle = '#ffe06a'; ox.beginPath(); ox.arc(x + w * .3, y - w * .17, 6, 0, Math.PI * 2); ox.fill(); ox.fillStyle = INK; ox.beginPath(); ox.arc(x + w * .305, y - w * .17, 2.5, 0, Math.PI * 2); ox.fill();
    ox.strokeStyle = '#f4f6f4'; ox.lineWidth = 4; for (let i = 0; i < 6; i++) { ox.beginPath(); ox.arc(x - w * .36 + i * w * .14, y + w * .14, w * .03, Math.PI, 0); ox.stroke(); } };
  const shipD = (x, y, w) => { ox.lineWidth = 5; ox.strokeStyle = INK; ox.lineJoin = 'round'; ox.fillStyle = '#3a4a6a'; ox.fillRect(x - w * .42, y + w * .14, w * .84, w * .14);
    ox.fillStyle = '#1a1a1e'; ox.beginPath(); ox.moveTo(x - w * .3, y + w * .1); ox.lineTo(x + w * .32, y + w * .1); ox.lineTo(x + w * .24, y + w * .2); ox.lineTo(x - w * .24, y + w * .2); ox.closePath(); ox.fill(); ox.stroke();
    for (const [mx, mh] of [[-.1, .4], [.12, .34]]) { ox.beginPath(); ox.moveTo(x + mx * w, y + w * .1); ox.lineTo(x + mx * w, y + (.1 - mh) * w); ox.stroke(); ox.fillStyle = '#2a2a2e'; ox.beginPath(); ox.moveTo(x + mx * w + 3, y + (.12 - mh) * w); ox.lineTo(x + (mx + .16) * w, y + (.06 - mh * .4) * w); ox.lineTo(x + mx * w + 3, y + w * .04); ox.closePath(); ox.fill(); ox.stroke(); }
    ox.fillStyle = '#e8dcc0'; ox.beginPath(); ox.moveTo(x - w * .4, y + w * .2); ox.lineTo(x - w * .26, y + w * .2); ox.lineTo(x - w * .28, y + w * .24); ox.lineTo(x - w * .38, y + w * .24); ox.closePath(); ox.fill(); ox.stroke();
    for (let i = 0; i < 3; i++) { ox.fillStyle = INK; ox.beginPath(); ox.arc(x - w * (.37 - i * .04), y + w * .18, 5, 0, Math.PI * 2); ox.fill(); } };
  const daggerD = (x, y, w) => { ox.save(); ox.translate(x, y + w * .08); ox.rotate(-.6); ox.lineWidth = 5; ox.strokeStyle = INK;
    ox.fillStyle = '#c8ccd0'; ox.beginPath(); ox.moveTo(-w * .04, -w * .05); ox.lineTo(0, -w * .38); ox.lineTo(w * .04, -w * .05); ox.closePath(); ox.fill(); ox.stroke();
    ox.fillStyle = '#c9a35a'; ox.fillRect(-w * .1, -w * .06, w * .2, w * .04); ox.strokeRect(-w * .1, -w * .06, w * .2, w * .04);
    ox.fillStyle = '#4a2e1a'; ox.fillRect(-w * .03, -w * .02, w * .06, w * .16); ox.strokeRect(-w * .03, -w * .02, w * .06, w * .16); ox.restore();
    ox.fillStyle = '#b3261e'; ox.beginPath(); ox.arc(x + w * .16, y + w * .04, 9, 0, Math.PI * 2); ox.fill(); ox.beginPath(); ox.moveTo(x + w * .16 - 9, y + w * .04); ox.lineTo(x + w * .16, y + w * .04 - 22); ox.lineTo(x + w * .16 + 9, y + w * .04); ox.fill(); };
  function theories(t) {
    tint('rgba(6,8,14,A)', .5 * ss(T.others - .05, T.others + .25, t));
    theoryCard(t, at('l11', 'sea') - .06, SW * .3, SH * .2, -.07, 'SEA SERPENT?', serpentD);
    theoryCard(t, at('l11', 'kidnappers') - .06, SW * .7, SH * .27, .06, 'KIDNAPPED?', shipD);
    theoryCard(t, at('l11', 'murder') - .06, SW * .4, SH * .555, -.04, 'MURDER?', daggerD);
  }

  // ---------- render ----------
  function render(t) {
    hideAll();
    let fade = 1, over = null, overAfter = null, rainK = 0, wind = .35, flash = 0;
    const tc = twos(t);
    seaSet(t, { amp: 1.3, foam: 1 }); SURF.set(t, 1); COMPOUND.halyardSet(t);
    if (t < T.isle) {
      // 1a. Night, a storm. The three keepers stand at their door in lantern light... a burst of spray sweeps across them, and they are gone.
      //     The door swings in the wind; the lantern lies in the yard, still burning.
      mood('door', 'door', 0, v(CMP.x, CMP.y, 5)); windowsGlow(1); LH.on(1, t); rainK = 1; wind = .45;
      HOUSE.doorway.material.emissiveIntensity = 1.4; const dw = HOUSE.doorW;
      const u = ss(0, T.isle, t);
      cam(v(dw.x + lerp(1.3, .9, u), dw.y + 1.55, lerp(9.0, 8.2, u)), v(dw.x - .1, dw.y + 1.25, 4.0), 42, 10, v(dw.x, dw.y + 1.2, 4.4));
      handheld(t, 1.2);
      const gone = t > T.wipe + .2;
      if (!gone) {
        const d = put(ducat, dw.x - .1, 4.55, 0, 1.08), m = put(marshall, dw.x - .78, 4.15, .1, 1.05), a = put(mac, dw.x + .62, 4.2, -.08, 1.04);
        lantD.visible = true; lantD.userData.li.intensity = 2.5; d.shR.rotation.z = .35;
        const look = t > T.wipe - .5;
        face(d, look ? 'scared' : 'worried', look ? [-.7, .1] : [.1, -.1], t); face(m, look ? 'shock' : 'worried', look ? [-.8, .2] : [.4, 0], t); face(a, look ? 'scared' : 'calm', look ? [-.6, .1] : [-.3, 0], t);
        if (look) { m.shL.rotation.z = -1.1; a.shR.rotation.z = .9; }
      } else { lantG.visible = true; lantG.position.set(dw.x + .2, dw.y + .1, 4.6); lantG.rotation.set(0, .3, 1.45); lantG.userData.li.intensity = 2.0 * (.85 + .15 * Math.sin(t * 23)); }
      HOUSE.doorG.rotation.y = gone ? 1.2 + Math.sin(t * 5) * .25 * Math.exp(-(t - T.wipe) * 1.2) : .9;
      // the spray: a wall of white blowing left to right across the yard
      spray.forEach((s, i) => { const R = mulberry(i + 3), q = (t - T.wipe) / .5 - R() * .35; if (q < 0 || q > 1.1) return; s.visible = true;
        s.position.set(dw.x - 3.2 + q * 6.4 + (R() - .5), dw.y + .2 + R() * 2.4, 4.4 + (R() - .5) * 1.4); s.scale.setScalar(1.2 + R() * 1.6); s.material.opacity = .85 * Math.sin(Math.PI * clamp(q)); });
      shake(t, T.wipe, .05, 5);
    } else if (t < T.clock) {
      // 1b. ...from a tiny island: high over Eilean Mor in the black storm, the lighthouse dark, surf all round it
      mood('storm', 'storm', 0, v(0, 0, 0)); rainK = .6;
      const u = ss(T.isle, T.clock, t);
      cam(v(lerp(95, 80, u), lerp(70, 64, u), lerp(110, 120, u)), v(-6, -8, 0), 40, 0);
    } else if (t < T.s2) {
      // 1c. ...and the clock had stopped: the kitchen clock, still, its pendulum hanging dead
      mood('room', 'room', 0, v(0, 1, 398)); seaSet(t, { on: false }); SURF.set(t, 0);
      const u = ss(T.clock, T.s2, t), c = v(-1.2, 1.78, 397.85);
      cam(v(-1.2 + lerp(.28, .18, u), 1.8, lerp(398.95, 398.6, u)), c, 34, 18, v(-1.2, 1.87, 397.83));
    } else if (t < T.ship) {
      // 2a. Scotland, December 1900: the paper map of the north of Scotland, the isles pinned out in the Atlantic
      mood('storm', 'storm', 0, v(0, 0, 0)); rainK = .4;
      cam(v(60, -36, 200), v(0, -30, 0), 46, 0);
      over = map;
    } else if (t < T.s3) {
      // 2b. ...a passing ship saw the light had gone dark: the Archtor steams past at night, portholes lit; beyond her the island, its tower black
      mood('storm', 'storm', 0, v(10, -35, 150)); rainK = .5;
      const u = ss(T.ship, T.s3, t);
      ARCHTOR.G.visible = true; ARCHTOR.G.position.set(lerp(30, 6, u), -40, 168); heading(ARCHTOR.G, -1, 0); ARCHTOR.float(t, { pitch: .6, roll: .6 }); ARCHTOR.lights(1); ARCHTOR.fx(t, .8);
      cam(v(lerp(14, 8, u), -36.2, 205), v(lerp(2, -2, u), -24, 60), 46, 0); bob(t, .6);
    } else if (t < T.cal) {
      // 3a. Storms kept the relief boat away: the Hesperus slamming into heavy seas, spray bursting over the bow
      mood('grey', 'grey', 0, v(300, -38, 300)); rainK = .8; wind = .55;
      seaSet(t, { amp: 2.6, foam: 1.4 });
      HESP.G.visible = true; HESP.G.position.set(300, -40, 300); heading(HESP.G, .3, 1); HESP.float(t, { pitch: 1.4, roll: 1.2 }); HESP.fx(t, 1);
      cam(v(318, -35.5, 318), v(298, -33, 303), 44, 0); bob(t, 1.2);
      spray.forEach((s, i) => { const R = mulberry(i + 40), q = ((t * .9 + R()) % 1); if (R() > .7) return; s.visible = true; s.position.set(300 + 3 + (R() - .5) * 6, -36 + q * 7, 300 + 18 + R() * 3); s.scale.setScalar(2 + q * 4); s.material.opacity = .55 * Math.sin(Math.PI * q); });
    } else if (t < T.s4) {
      // 3b. ...until the day after Christmas: the calendar's days tear away to the 26th, over the storm
      mood('grey', 'grey', 0, v(300, -38, 300)); rainK = .5; seaSet(t, { amp: 2.2, foam: 1.3 });
      HESP.G.visible = true; HESP.G.position.set(300, -40, 300); heading(HESP.G, .3, 1); HESP.float(t, { pitch: 1.2, roll: 1 }); HESP.fx(t, 1);
      cam(v(325, -34, 330), v(298, -33, 300), 50, 0); bob(t, .8);
      over = calendar;
    } else if (t < T.fired) {
      // 4a. It blew its whistle: the Hesperus off the island, steam bursting white from the whistle on her funnel
      mood('grey', 'grey', 0, v(150, -35, 10)); rainK = .25;
      HESP.G.visible = true; HESP.G.position.set(150, -40, 5); heading(HESP.G, 25, -40); HESP.float(t, { pitch: .5, roll: .5 }); HESP.fx(t, .7, t - T.whistle + .05);
      const u = ss(T.s4, T.fired, t);
      cam(v(lerp(186, 182, u), -33.5, lerp(42, 40, u)), v(148, -30, 4), 40, 0); bob(t, .4);
    } else if (t < T.nobody) {
      // 4b. Fired a flare: a red rocket climbs from her deck over the cliffs and bursts, lighting the rock red
      mood('grey', 'grey', 0, v(110, -20, 0)); rainK = .2;
      HESP.G.visible = true; HESP.G.position.set(150, -40, 5); heading(HESP.G, 25, -40); HESP.float(t, { pitch: .5, roll: .5 }); HESP.fx(t, .7);
      FLARE.g.userData.lk = 1; FLARE.set((t - T.fired - .05) / 1.1, v(147, -34, 6), v(105, 18, -6));
      const u = ss(T.fired, T.nobody, t);
      cam(v(176, -37, 30), v(lerp(135, 120, u), lerp(-22, -8, u), 0), 48, 0); bob(t, .35);
    } else if (t < T.noflag) {
      // 4c. Nobody answered: the station on the clifftop, silent; the flare's red star sinking behind it
      mood('grey', 'grey', 0, v(-4, 8, 0)); rainK = .2;
      FLARE.set(1.0 + (t - T.nobody) * .5, v(147, -34, 6), v(105, 18, -6));
      const u = ss(T.nobody, T.noflag, t);
      FLARE.g.userData.lk = .05;
      cam(v(150, -6, 40), v(-6, lerp(15, 16, u), 0), lerp(13, 11.5, u), 0);
    } else if (t < T.s5) {
      // 4d. No flag flew: the bare flagstaff against the cloud, its halyard whipping in the wind
      mood('grey', 'grey', 0, COMPOUND.flag.position); rainK = .3;
      const f = COMPOUND.flag.position, u = ss(T.noflag, T.s5, t);
      cam(v(f.x + 2.6, f.y + .8, f.z + 3.6), v(f.x - .2, f.y + lerp(7.2, 8.2, u), f.z), 46, 0);
    } else if (t < T.s6) {
      // 5. The new keeper climbed up to the lighthouse alone: Moore on the cliff stair, the sea far below, the clifftop above
      mood('grey2', 'grey2', 0, LANDING.pt(30)); rainK = .3; wind = .4;
      const k = lerp(44, 34, (t - T.s5) / (T.s6 - T.s5)), p = LANDING.pt(k);
      cam(v(p.x + 3.4, p.y + 1.6, STAIR.z + 6.8), v(p.x - 1.2, p.y + 1.6, STAIR.z), 46, 12, p.clone().add(v(0, 1, 0)));
      const r = put(moore, p.x, STAIR.z - .1, .5, 1.05, p.y - .02); walk(r, tc * 9, 1); r.root.position.y += (k % 1) * LANDING.rise * .5; face(r, 'worried', [-.6, .4], t);
    } else if (t < T.door6) {
      // 6a. The gate was shut: Moore at the compound gate, the house beyond it dead and dark
      mood('grey', 'grey', 0, v(COMPOUND.gx, CMP.y, 10)); rainK = .2;
      const g = COMPOUND.gx, zb = COMPOUND.zb, u = ss(T.s6, T.door6, t);
      cam(v(g + lerp(2.9, 2.6, u), CMP.y + 1.6, zb + lerp(5.4, 5.0, u)), v(g - .2, CMP.y + 1.3, zb), 42, 12, v(g + .5, CMP.y + 1.2, zb + 1));
      const r = put(moore, g + .55, zb + 1.0, -.35, 1.05); face(r, 'puzzled', [-.7, .2], t);
      if (t > at('l6', 'shut') + .1) { r.shR.rotation.z = 1.2; COMPOUND.leaves[1].rotation.y = -ss(at('l6', 'shut') + .25, T.door6, t) * .5; }
    } else if (t < T.beds) {
      // 6b. The door was shut: Moore knocks at the station door; nothing; it gives a little under his hand
      mood('grey', 'grey', 0, HOUSE.doorW); rainK = .15;
      const d = HOUSE.doorW, u = ss(T.door6, T.beds, t);
      cam(v(d.x + lerp(2.4, 2.1, u), d.y + 1.55, d.z + lerp(4.4, 3.9, u)), v(d.x - .1, d.y + 1.2, d.z), 42, 12, v(d.x + .7, d.y + 1.2, d.z + .9));
      const r = put(moore, d.x + .85, d.z + .85, -.3, 1.05); face(r, 'worried', [-.8, .1], t);
      const kn = t > at('l6', 'shut', 1) - .2 && t < at('l6', 'shut', 1) + .5; if (kn) r.shR.rotation.z = 1.5 + Math.sin(tc * 30) * .15;
      HOUSE.doorG.rotation.y = ss(T.beds - .45, T.beds, t) * .25;
    } else if (t < T.s7) {
      // 6c. The beds, unmade: the keepers' room, three iron beds, blankets thrown back, the pillows still dented
      mood('room', 'room', 0, v(40, 1, 398)); seaSet(t, { on: false }); SURF.set(t, 0);
      const u = ss(T.beds, T.s7, t);
      cam(v(40 + lerp(1.1, .7, u), lerp(1.75, 1.6, u), lerp(401.7, 401.2, u)), v(40 - .1, .6, 398.3), 50, 12, v(40, .6, 398.5));
    } else if (t < T.s8) {
      // 7. The fire was cold, as if no one had been there for days: Moore at the black range, his hand held out to it; grey ash, no warmth
      mood('room', 'room', 0, v(0, 1, 398)); seaSet(t, { on: false }); SURF.set(t, 0);
      const u = ss(T.s7, T.s8, t);
      cam(v(lerp(1.5, 1.35, u), 1.3, lerp(402.0, 401.6, u)), v(.45, .9, 398.7), 46, 14, v(.7, .7, 398.7));
      const r = put(moore, .2, 399.35, .3, 1.0, 0); r.shL.rotation.z = -1.3; face(r, t > at('l7', 'as') ? 'sad' : 'puzzled', [-.6, -.3], t);
    } else if (t < T.s9) {
      // 8. Two of their oilskin coats were gone (dashed outlines on two empty pegs)... but one still hung on its peg (the camera pans to it)
      mood('room', 'room', 0, v(-2, 1.5, 398.6)); seaSet(t, { on: false }); SURF.set(t, 0);
      const pz = lerp(398.4, 399.1, ss(T.but8 - .1, T.but8 + .55, t));
      cam(v(-.75, 1.5, pz + .55), v(-2.7, 1.45, pz), 40, 10, v(-2.6, 1.5, pz));
      const gk = ss(at('l8', 'gone') - .2, at('l8', 'gone') + .1, t) * (1 - ss(T.but8 + .3, T.but8 + .7, t)); ghosts.forEach(g => g.material.opacity = gk);
      OILSKIN.rotation.z = Math.sin(t * 1.7) * .03;
    } else if (t < T.out9) {
      // 9a. FLASHBACK. One man had gone out into a winter storm: night, the lamp lit, the range glowing; the door bangs open on the storm
      //     and MacArthur, in his shirtsleeves, runs out into it
      mood('flash', 'flash', 0, v(-1, 1, 399.5)); seaSet(t, { on: false }); SURF.set(t, 0); flash = 1;
      KITCHEN.oil.emissiveIntensity = 2.2; KITCHEN.oilLight.intensity = 3.2; KITCHEN.fire.emissiveIntensity = 1.6; KITCHEN.fireLight.intensity = 2.2; KITCHEN.pend.rotation.z = Math.sin(t * Math.PI) * .25;
      const op = ss(at('l9', 'gone') - .15, at('l9', 'gone') + .1, t); KITCHEN.door.rotation.y = -op * 1.5 - Math.sin(t * 6) * .06 * op;
      cam(v(1.4, 1.45, 402.1), v(-1.9, 1.1, 399.9), 46, 12, v(-1.5, 1.1, 400.1));
      const rs = at('l9', 'out') - .1, k = clamp((t - rs) / (T.out9 - rs - .25));
      if (k < 1) { const x = lerp(-.5, -3.3, k), z = lerp(400.55, 400.3, k); const r = put(mac, x, z, k > 0 ? -.9 : 0, 1.04, 0); if (k > 0) run(r, tc * 13, 1); face(r, k > 0 ? 'shock' : 'scared', [-.9, .1], t); }
      rainK = op * .6;
    } else if (t < T.s10) {
      // 9b. ...in just his shirtsleeves: outside in the storm, the white shirt running through the rain past the lit house
      mood('storm', 'storm', 0, v(10, 7, 13)); windowsGlow(1); LH.on(1, t); flash = 1; rainK = 1.2; wind = .7;
      const k = clamp((t - T.out9) / (T.s10 - T.out9)), x = lerp(-3.2, -7.6, k), z = lerp(10.3, 11.0, k), gy = groundH(-4, 11);
      cam(v(lerp(1.6, .6, k), gy + 1.35, 16.5), v(lerp(-4.2, -6.2, k), gy + 1.9, 8.5), 46, 12, v(x, gy + 1, z));
      const r = put(mac, x, z, .55, 1.04); run(r, tc * 13, 1); face(r, 'scared', [.9, .2], t); r.bodyG.rotation.z -= .12;
    } else if (t < T.iron) {
      // 10a. At the west landing: the concrete platform on the west cliff, its crane, the surf below
      mood('grey2', 'grey2', 0, v(WEST.x - 4, WEST.y, WEST.z)); rainK = .2; seaSet(t, { amp: 1.6, foam: 1.2 });
      const u = ss(T.s10, T.iron, t);
      cam(v(lerp(-140, -134, u), lerp(-12, -13, u), lerp(46, 42, u)), v(WEST.x - 2, -25, WEST.z), 40, 0); bob(t, .3);
    } else if (t < T.box) {
      // 10b. ...iron railings were twisted: close along the bent posts, the sea far below
      mood('grey2', 'grey2', 0, v(WEST.x - 4, WEST.y, WEST.z)); rainK = .2; seaSet(t, { amp: 1.6, foam: 1.2 });
      const s = WESTL.slab, u = ss(T.iron, T.box, t);
      cam(v(s.x0 - 2.3, s.y + 1.7, lerp(s.z0 + 1.0, s.z0 + 2.4, u)), v(s.x0 + .3, s.y + .5, lerp(s.z0 + 3.2, s.z0 + 4.6, u)), 46, 10, v(s.x0 - .2, s.y + .7, s.z0 + 3));
    } else if (t < T.s11) {
      // 10c. ...and a box kept 110 feet above the sea was gone: the camera rises up the cliff, a ruler climbs to the empty crevice
      mood('grey2', 'grey2', 0, v(WESTL.cliffX, WESTL.cy, WESTL.cz)); rainK = .2; seaSet(t, { amp: 1.6, foam: 1.2 });
      const u = ss(T.box, at('l10', 'feet') + .3, t);
      cam(v(-118, lerp(-30, -18, u), 36), v(lerp(-80, -73, u), lerp(-28, -14, u), lerp(8, 12, u)), 42, 0);
      overAfter = measure;
    } else if (t < T.others) {
      // 11a. Officials blamed a giant wave: from the sea, the west cliff; a paper wave rises up the rock and breaks over the landing
      mood('grey2', 'grey2', 0, v(WEST.x - 4, WEST.y, WEST.z)); rainK = .3; seaSet(t, { amp: 2.0, foam: 1.3 });
      cam(v(-150, -32, 46), v(-82, -20, 7), 40, 0); bob(t, .5);
      overAfter = wave; shake(t, at('l11', 'wave') + .1, .25, 3);
    } else if (t < T.s12) {
      // 11b. Others whispered of a sea serpent, kidnappers... or murder: the island black in the storm; the theory cards slap in
      mood('storm', 'storm', 0, v(0, 0, 0)); rainK = .5;
      const u = ss(T.others, T.s12, t);
      cam(v(lerp(140, 130, u), -28, lerp(90, 84, u)), v(-6, 0, 0), 36, 0); bob(t, .4);
      over = theories;
    } else if (t < T.s13) {
      // 12. The three men were never found: dusk; the light burning again over an empty sea, the island small in it
      mood('dusk', 'dusk', 0, v(0, 0, 0)); LH.on(1, t, .7);
      const u = ss(T.s12, T.s13, t);
      cam(v(lerp(110, 130, u), lerp(-22, -18, u), lerp(150, 175, u)), v(-8, 4, 0), 34, 0);
    } else {
      // 13. So why did one man run out without his coat? The empty kitchen; the door knocking in the wind; a slow push in to the one
      //     oilskin swaying on its peg. Hard cut on "coat"
      mood('room', 'room', 0, v(-2, 1.5, 399)); seaSet(t, { on: false }); SURF.set(t, 0);
      const u = ss(T.s13, T.coat, t);
      KITCHEN.door.rotation.y = -.55 - Math.sin(t * 2.3) * .2;
      cam(v(lerp(-.3, -1.65, u), lerp(1.45, 1.3, u), lerp(400.6, 399.55, u)), v(-2.6, lerp(1.25, 1.2, u), lerp(399.4, 399.1, u)), lerp(44, 36, u), 16, v(-2.5, 1.3, 399.1));
      OILSKIN.rotation.z = Math.sin(t * 2.3 - .6) * .06; OILSKIN.rotation.x = Math.sin(t * 1.7) * .03;
      if (t >= T.out) fade = 0;
    }
    people.forEach((r, i) => { if (!r.root.visible) return; const b = tc * 2.2 + i * 1.7; r.headG.rotation.z += Math.sin(b) * .02; r.shL.rotation.z += Math.sin(b * .9) * .035; r.shR.rotation.z -= Math.sin(b * .8 + 1) * .035; });
    post.vig.uniforms.fade.value = fade;
    scene.updateMatrixWorld(true); post.composer.render();
    ox.clearRect(0, 0, SW, SH);
    if (fade > 0) {
      if (overAfter) overAfter(t);
      rain(t, rainK, wind);
      if (flash) flashFrame(t, flash);
      if (over) over(t);
      if (t < T.out) cap(t);
    }
  }
  function cap(t) { const c = CH.find(c => t >= c.t0 && t < c.end); if (!c) return; caption(c.words, c.key, SH * .74, c.times, t, SW / 2, .72, false); }

  // ---------- sound cues for the mix ----------
  const EV = [];
  for (const l of WORDS) EV.push({ t: P[l.id], type: 'voice', id: l.id });
  const bed = (type, a, b) => EV.push({ t: a, type, dur: b - a });
  bed('stormbed', 0, T.clock); bed('roomtone', T.clock, T.s2); bed('stormbed', T.s2, T.s3); bed('engine', T.ship, T.s3);
  bed('gale', T.s3, T.s4); bed('seabed', T.s4, T.s6); bed('roomtone', T.beds, T.s9); bed('stormbed', T.s9, T.s10); bed('seabed', T.s10, T.others); bed('stormbed', T.others, T.s12); bed('seabed', T.s12, T.s13); bed('roomtone', T.s13, T.out);
  bed('rain', 0, T.isle); bed('rain', T.out9, T.s10);
  EV.push({ t: 0, type: 'boom' }, { t: T.wipe, type: 'gust' }, { t: T.wipe + .2, type: 'doorbang' }, { t: T.isle, type: 'cut' });
  EV.push({ t: T.clock, type: 'tick', dur: at('l1', 'stopped') - T.clock }, { t: at('l1', 'stopped') + .05, type: 'hit' });
  EV.push({ t: T.s2, type: 'slap' }, { t: T.s2 + .4, type: 'pin' }, { t: T.ship, type: 'whoosh' }, { t: at('l2', 'dark'), type: 'low' });
  EV.push({ t: T.s3, type: 'crash' }, { t: T.s3 + 1.1, type: 'crash' }, { t: T.cal, type: 'slap' });
  { const t0 = T.cal + .15, t1 = end('l3') - .25; for (let i = 0; i < 7; i++) EV.push({ t: t0 + i / 7 * (t1 - t0), type: 'tear' }); }
  EV.push({ t: T.whistle, type: 'whistle' }, { t: T.fired, type: 'flare' }, { t: T.fired + .55, type: 'pop' }, { t: T.nobody, type: 'silence', dur: T.noflag - T.nobody }, { t: T.noflag, type: 'flap', dur: T.s5 - T.noflag });
  { for (let t = T.s5 + .1; t < T.s6; t += 1 / 4.3) EV.push({ t, type: 'step' }); }
  EV.push({ t: at('l6', 'shut') + .25, type: 'gate' }, { t: at('l6', 'shut', 1) - .15, type: 'knock' }, { t: T.beds - .45, type: 'creak' }, { t: T.beds, type: 'low' });
  EV.push({ t: T.s8, type: 'low' }, { t: at('l8', 'gone') - .1, type: 'pop' }, { t: T.but8, type: 'reveal' });
  EV.push({ t: T.s9, type: 'flash' }, { t: at('l9', 'gone') - .1, type: 'doorbang' }, { t: at('l9', 'out') - .1, type: 'run', dur: T.out9 - at('l9', 'out') }, { t: T.out9, type: 'gust' }, { t: T.out9 + .1, type: 'run', dur: T.s10 - T.out9 });
  EV.push({ t: T.s10, type: 'flashout' }, { t: T.iron, type: 'metal' }, { t: at('l10', 'kept'), type: 'rise', dur: at('l10', 'feet') + .3 - at('l10', 'kept') }, { t: at('l10', 'gone'), type: 'stamp' });
  EV.push({ t: at('l11', 'blamed') - .15, type: 'swell', dur: at('l11', 'wave') + .1 - at('l11', 'blamed') + .15 }, { t: at('l11', 'wave') + .1, type: 'wavecrash' });
  EV.push({ t: T.others, type: 'whisper', dur: T.s12 - T.others }, { t: at('l11', 'sea') - .06, type: 'slap' }, { t: at('l11', 'kidnappers') - .06, type: 'slap' }, { t: at('l11', 'murder') - .06, type: 'slap' });
  EV.push({ t: T.s12, type: 'low' }, { t: T.s13, type: 'doorknock', dur: T.coat - T.s13 }, { t: T.coat, type: 'sting' }, { t: T.out, type: 'cut' });
  EV.sort((a, b) => a.t - b.t);
  return { render, DUR, EV, T, P };
}
