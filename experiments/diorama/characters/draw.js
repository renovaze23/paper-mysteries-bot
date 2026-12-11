// Hand-painted 2.5D cut-out figures, drawn in code. Each figure is drawn as separate layers (back arm, legs, body, head, front arm,
// prop) on 400 x 1000 canvases that share one coordinate frame, so they can be stacked a little apart in depth.
let sd = 3; const rnd = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646;
export const CW = 400, CH = 1000;
const INK = '#2a1c14';
const mk = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return c; };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = x => Math.max(0, Math.min(255, Math.round(k >= 0 ? x + (255 - x) * k : x * (1 + k)))); return `rgb(${f(r)},${f(g)},${f(b)})`; };

// fill a shape with its colour, painterly light (upper left), fabric grain, then an ink outline
function paint(g, pathFn, col, o = {}) {
  g.save(); g.beginPath(); pathFn(g); g.fillStyle = col; g.fill();
  g.clip();
  const b = o.box || [0, 0, CW, CH];
  const lg = g.createLinearGradient(b[0], b[1], b[0] + b[2], b[1] + b[3] * .4); lg.addColorStop(0, 'rgba(255,236,205,.28)'); lg.addColorStop(.5, 'rgba(255,236,205,0)'); lg.addColorStop(1, 'rgba(20,10,30,.38)');
  g.fillStyle = lg; g.fillRect(0, 0, CW, CH);
  if (o.grain !== false) { for (let i = 0; i < (o.grainN || 2600); i++) { const x = b[0] + rnd() * b[2], y = b[1] + rnd() * b[3]; g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; g.fillRect(x, y, 2, 2); } }
  if (o.weave) { g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 1; for (let y = b[1]; y < b[1] + b[3]; y += 5) { g.beginPath(); g.moveTo(b[0], y); g.lineTo(b[0] + b[2], y + 3); g.stroke(); } }
  if (o.after) o.after(g);
  g.restore();
  g.beginPath(); pathFn(g); g.lineWidth = o.lw || 5; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); }
const line = (g, pts, w = 3, col = INK, a = 1) => { g.save(); g.globalAlpha = a; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) pts[i].length === 4 ? g.quadraticCurveTo(...pts[i]) : g.lineTo(...pts[i]); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); g.restore(); };
const dot = (g, x, y, r, col) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); };
const folds = (g, list, a = .35) => { for (const f of list) line(g, f, 3, 'rgba(25,12,8,1)', a); };

// ---------- parts ----------
function legs(g, s, which) {
  if (s.skirt) { // a long skirt hides the legs: only the boots show under it
    if (which === 'R') return;
    for (const x of [172, 228]) paint(g, c => { c.moveTo(x - 24, 905); c.lineTo(x + 22, 905); c.quadraticCurveTo(x + 34, 950, x + 30, 962); c.lineTo(x - 26, 962); c.closePath(); }, s.boots, { grain: false }); return; }
  for (const [x, k] of (which === 'L' ? [[172, -1]] : [[230, 1]])) {
    paint(g, c => { c.moveTo(x - 26, 520); c.lineTo(x + 26, 520); c.quadraticCurveTo(x + 28 + k * 4, 720, x + 22, 905); c.lineTo(x - 22, 905); c.quadraticCurveTo(x - 30, 720, x - 26, 520); c.closePath(); }, s.trousers, { weave: true, box: [x - 30, 520, 60, 390] });
    folds(g, [[[x - 10, 640], [x + 6, 660, x + 14, 700]], [[x - 14, 800], [x, 815, x + 12, 840]]]);
    paint(g, c => { c.moveTo(x - 25, 880); c.lineTo(x + 24, 880); c.lineTo(x + 26, 935); c.quadraticCurveTo(x + 48, 940, x + 46, 962); c.lineTo(x - 28, 962); c.quadraticCurveTo(x - 30, 940, x - 25, 880); c.closePath(); }, s.boots, { grain: false });
    line(g, [[x - 20, 898], [x + 22, 896]], 2, 'rgba(255,255,255,.35)'); }
}
function body(g, s) {
  const bot = s.coatLen || 600, hw = s.skirt ? 150 : 108;
  // the coat / dress
  paint(g, c => { c.moveTo(118, 255); c.quadraticCurveTo(200, 232, 282, 255); c.quadraticCurveTo(300, 270, 300, 300); c.lineTo(296, 470);
    c.quadraticCurveTo(200 + hw, bot - 120, 200 + hw, bot); c.quadraticCurveTo(200, bot + 18, 200 - hw, bot); c.quadraticCurveTo(200 - hw, bot - 120, 104, 470); c.lineTo(100, 300); c.quadraticCurveTo(100, 270, 118, 255); c.closePath(); },
    s.coat, { weave: true, box: [60, 240, 280, bot - 230], after: c => {
      if (s.waistcoat) { c.fillStyle = s.waistcoat; c.beginPath(); c.moveTo(170, 270); c.lineTo(230, 270); c.lineTo(238, 520); c.lineTo(162, 520); c.closePath(); c.fill(); for (let y = 300; y < 510; y += 40) dot(c, 200, y, 5, '#c9a24a'); }
      if (s.shirt) { c.fillStyle = s.shirt; c.beginPath(); c.moveTo(178, 250); c.lineTo(222, 250); c.lineTo(212, 300); c.lineTo(188, 300); c.closePath(); c.fill(); }
      if (s.collar) { c.fillStyle = s.collar; c.beginPath(); c.moveTo(160, 250); c.quadraticCurveTo(200, 296, 240, 250); c.lineTo(232, 244); c.quadraticCurveTo(200, 278, 168, 244); c.closePath(); c.fill(); }
      if (s.apron) { c.fillStyle = s.apron; c.beginPath(); c.moveTo(150, 470); c.lineTo(250, 470); c.quadraticCurveTo(272, 700, 268, bot - 25); c.lineTo(132, bot - 25); c.quadraticCurveTo(128, 700, 150, 470); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 2; c.setLineDash([6, 6]); c.strokeRect(150, 476, 100, 8); c.setLineDash([]); for (const x of [175, 215, 240]) line(c, [[x, 520], [x + 6, 650, x + 2, bot - 40]], 3, 'rgba(0,0,0,.12)'); }
      if (s.belt) { c.fillStyle = s.belt; c.fillRect(100, 470, 200, 22); c.fillStyle = '#b89140'; c.fillRect(188, 468, 26, 26); c.fillStyle = s.belt; c.fillRect(194, 474, 14, 14); }
      if (s.buttons) for (let y = 300; y < Math.min(bot - 40, 700); y += 52) { dot(c, 214, y, 6, '#1d1410'); dot(c, 212, y - 2, 2, 'rgba(255,255,255,.4)'); }
      if (s.lapels) { c.fillStyle = shade(s.coat, -.25); c.beginPath(); c.moveTo(160, 252); c.lineTo(198, 380); c.lineTo(176, 300); c.closePath(); c.moveTo(240, 252); c.lineTo(202, 380); c.lineTo(224, 300); c.closePath(); c.fill(); }
      if (s.shawl) { c.fillStyle = s.shawl; c.beginPath(); c.moveTo(104, 262); c.quadraticCurveTo(200, 236, 296, 262); c.lineTo(300, 330); c.quadraticCurveTo(200, 430, 100, 330); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 2; for (let k = 0; k < 9; k++) { c.beginPath(); c.moveTo(110 + k * 22, 300); c.lineTo(120 + k * 20, 360); c.stroke(); }
        for (let x = 108; x < 296; x += 9) line(c, [[x, 330 + Math.abs(200 - x) * -.5 + 50], [x + 1, 345 + Math.abs(200 - x) * -.5 + 50]], 2, shade(s.shawl, -.3)); }
      if (s.snow) { c.fillStyle = '#f2f5fa'; for (let k = 0; k < 14; k++) { c.beginPath(); c.ellipse(118 + k * 12 + rnd() * 6, 258 - Math.sin(k / 13 * Math.PI) * 18 + rnd() * 4, 9, 5, 0, 0, 7); c.fill(); } }
      if (s.pockets) for (const k of [-1, 1]) { const x = 200 + k * 58; c.fillStyle = shade(s.coat, -.18); c.fillRect(x - 26, 528, 52, 12); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2; c.strokeRect(x - 26, 528, 52, 12);
        c.setLineDash([4, 4]); c.strokeStyle = 'rgba(230,210,170,.35)'; c.strokeRect(x - 30, 524, 60, 56); c.setLineDash([]); }
      if (s.watch) { line(c, [[180, 372], [200, 400, 226, 380]], 2.5, '#d8b45a'); dot(c, 226, 380, 5, '#d8b45a'); }
      if (s.lace) for (let x = 166; x <= 234; x += 9) { c.fillStyle = '#f7f2e6'; c.beginPath(); c.arc(x, 262 + Math.abs(200 - x) * -.12 + 8, 5, 0, Math.PI); c.fill(); }
      if (s.pocketSquare) { c.fillStyle = '#c9b48a'; c.beginPath(); c.moveTo(150, 330); c.lineTo(176, 330); c.lineTo(168, 316); c.lineTo(160, 322); c.lineTo(154, 314); c.closePath(); c.fill(); }
      folds(c, [[[150, 520], [140, 600, 146, bot - 30]], [[255, 540], [262, 620, 258, bot - 30]], [[200, 600], [206, 680, 200, bot - 10]]], .28);
    } });
  // the neck
  paint(g, c => { c.moveTo(182, 205); c.lineTo(218, 205); c.lineTo(220, 252); c.quadraticCurveTo(200, 262, 180, 252); c.closePath(); }, s.skin, { grain: false });
}
function arm(g, s, side, pose) {
  const sx = 200 + side * 100;
  const pts = { down: [[sx, 268], [sx + side * 18, 420], [sx + side * 12, 560]], raise: [[sx, 268], [sx + side * 26, 400], [sx + side * 2, 470]], hold: [[sx, 268], [sx + side * 20, 410], [sx + side * 16, 520]], book: [[sx, 268], [sx + side * 14, 400], [sx - side * 40, 440]] }[pose];
  const [a, b, h] = pts, W = 26;
  paint(g, c => { c.moveTo(a[0] - W, a[1] - 6); c.quadraticCurveTo(b[0] - W - 6, b[1], h[0] - W + 6, h[1] - 10); c.lineTo(h[0] + W - 4, h[1] - 10); c.quadraticCurveTo(b[0] + W + 6, b[1], a[0] + W, a[1] - 6); c.quadraticCurveTo(a[0], a[1] - 30, a[0] - W, a[1] - 6); c.closePath(); },
    s.sleeve || s.coat, { weave: true, box: [Math.min(a[0], h[0]) - 40, a[1] - 30, 80, h[1] - a[1] + 40] });
  folds(g, [[[b[0] - 10, b[1] - 10], [b[0], b[1] + 6, b[0] + 12, b[1] - 6]]], .35);
  paint(g, c => { c.moveTo(h[0] - 24, h[1] - 14); c.lineTo(h[0] + 22, h[1] - 14); c.lineTo(h[0] + 20, h[1] + 2); c.lineTo(h[0] - 22, h[1] + 2); c.closePath(); }, s.cuff || shade(s.sleeve || s.coat, -.2), { grain: false, lw: 3 });
  paint(g, c => { c.moveTo(h[0] - 18, h[1] + 2); c.quadraticCurveTo(h[0] - 24, h[1] + 30, h[0] - 8, h[1] + 44); c.quadraticCurveTo(h[0] + 6, h[1] + 50, h[0] + 18, h[1] + 38); c.quadraticCurveTo(h[0] + 26, h[1] + 18, h[0] + 18, h[1] + 2); c.closePath(); }, s.gloves || s.skin, { grain: false, lw: 4 });
  for (let k = 0; k < 3; k++) line(g, [[h[0] - 8 + k * 8, h[1] + 26], [h[0] - 7 + k * 8, h[1] + 40]], 1.6, INK, .55);
  line(g, [[h[0] + side * 16, h[1] + 12], [h[0] + side * 24, h[1] + 22, h[0] + side * 18, h[1] + 30]], 2, INK, .6);
  if (s.patch) paint(g, c => { c.ellipse(b[0], b[1] + 4, 15, 22, side * .2, 0, 7); }, shade(s.sleeve || s.coat, .12), { grain: false, lw: 2, after: c => { c.setLineDash([3, 4]); c.strokeStyle = 'rgba(240,220,180,.6)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(b[0], b[1] + 4, 12, 19, side * .2, 0, 7); c.stroke(); c.setLineDash([]); } });
  return [h[0], h[1] + 22];
}
function head(g, s) {
  const cx = 200, cy = 140;
  // hair behind the head (buns, long hair)
  if (s.hair && s.bun) paint(g, c => { c.ellipse(cx, cy - 66, 34, 26, 0, 0, 7); }, s.hair, { grain: false });
  // ears
  for (const k of [-1, 1]) paint(g, c => { c.ellipse(cx + k * 60, cy + 6, 12, 19, 0, 0, 7); }, shade(s.skin, -.05), { grain: false, lw: 4 });
  // the face
  paint(g, c => { c.moveTo(cx - 58, cy - 30); c.quadraticCurveTo(cx - 62, cy + 40, cx - 36, cy + 68); c.quadraticCurveTo(cx, cy + 92, cx + 36, cy + 68); c.quadraticCurveTo(cx + 62, cy + 40, cx + 58, cy - 30); c.quadraticCurveTo(cx, cy - 92, cx - 58, cy - 30); c.closePath(); }, s.skin,
    { grain: false, box: [cx - 70, cy - 90, 140, 180], after: c => {
      const blush = c.createRadialGradient(cx - 34, cy + 28, 0, cx - 34, cy + 28, 26); blush.addColorStop(0, 'rgba(210,90,80,.3)'); blush.addColorStop(1, 'rgba(210,90,80,0)'); c.fillStyle = blush; c.fillRect(0, 0, CW, CH);
      const b2 = c.createRadialGradient(cx + 34, cy + 28, 0, cx + 34, cy + 28, 26); b2.addColorStop(0, 'rgba(210,90,80,.26)'); b2.addColorStop(1, 'rgba(210,90,80,0)'); c.fillStyle = b2; c.fillRect(0, 0, CW, CH); } });
  if (s.faceless) { // the stranger: the face lost in the shadow of the hat
    g.save(); g.beginPath(); g.ellipse(cx, cy + 10, 60, 86, 0, 0, 7); g.clip(); const sh = g.createLinearGradient(0, cy - 80, 0, cy + 90); sh.addColorStop(0, '#05040a'); sh.addColorStop(.75, '#0d0b12'); sh.addColorStop(1, 'rgba(13,11,18,.6)'); g.fillStyle = sh; g.fillRect(0, 0, CW, CH); g.restore();
    dot(g, cx - 20, cy + 4, 2.2, 'rgba(255,214,160,.55)'); dot(g, cx + 20, cy + 4, 2.2, 'rgba(255,214,160,.55)'); }
  else {
    // eyes: lid line, iris, glint
    for (const k of [-1, 1]) { const ex = cx + k * 22, ey = cy + 4;
      if (s.blink) { line(g, [[ex - 12, ey], [ex, ey + 5, ex + 12, ey]], 3.2); line(g, [[ex - 14, ey - 18 - (s.brow || 0)], [ex, ey - 24 - (s.brow || 0), ex + 13, ey - 17]], 4.5, s.browCol || shade(s.hair || '#4a3a2c', -.2)); continue; }
      g.save(); g.beginPath(); g.ellipse(ex, ey, 11, 6.5, 0, 0, 7); g.fillStyle = '#f4eee4'; g.fill(); g.clip(); dot(g, ex + 1, ey + 1, 5.6, s.eyes || '#4a3524'); dot(g, ex + 1, ey + 1, 2.6, '#120c08'); g.restore();
      dot(g, ex + 3, ey - 1, 1.6, '#fff');
      line(g, [[ex - 12, ey - 1], [ex, ey - 9, ex + 12, ey - 1]], 3.2);
      line(g, [[ex - 14, ey - 18 - (s.brow || 0)], [ex, ey - 24 - (s.brow || 0), ex + 13, ey - 17]], 4.5, s.browCol || shade(s.hair || '#4a3a2c', -.2));
      if (s.age > 50) { line(g, [[ex + k * 12, ey + 2], [ex + k * 18, ey + 6]], 1.6, INK, .5); line(g, [[ex - 8, ey + 9], [ex, ey + 12, ex + 8, ey + 9]], 1.5, INK, .4); } }
    // nose, mouth
    line(g, [[cx + 3, cy + 6], [cx - 6, cy + 30, cx + 1, cy + 34]], 3, INK, .8); line(g, [[cx - 7, cy + 36], [cx + 2, cy + 38, cx + 8, cy + 35]], 2.5, INK, .7);
    if (!s.beard) { line(g, [[cx - 14, cy + 54], [cx, cy + 58 + (s.smile || 0), cx + 14, cy + 54]], 3.4, '#6e2f2a'); line(g, [[cx - 8, cy + 62], [cx + 8, cy + 62]], 2, '#a0574d', .6); }
    if (s.age > 50) { for (const y of [-42, -34]) line(g, [[cx - 22, cy + y], [cx, cy + y - 4, cx + 22, cy + y]], 1.6, INK, .35); line(g, [[cx - 22, cy + 34], [cx - 26, cy + 46, cx - 18, cy + 58]], 1.8, INK, .35); line(g, [[cx + 22, cy + 34], [cx + 26, cy + 46, cx + 18, cy + 58]], 1.8, INK, .35); }
    if (s.mustache) paint(g, c => { c.moveTo(cx - 30, cy + 50); c.quadraticCurveTo(cx - 14, cy + 36, cx, cy + 44); c.quadraticCurveTo(cx + 14, cy + 36, cx + 30, cy + 50); c.quadraticCurveTo(cx + 12, cy + 50, cx, cy + 48); c.quadraticCurveTo(cx - 12, cy + 50, cx - 30, cy + 50); c.closePath(); }, s.mustache, { grain: false, lw: 3 });
    if (s.beard) { paint(g, c => { c.moveTo(cx - 58, cy + 10); c.quadraticCurveTo(cx - 56, cy + 112, cx, cy + 124); c.quadraticCurveTo(cx + 56, cy + 112, cx + 58, cy + 10); c.quadraticCurveTo(cx + 46, cy + 46, cx + 26, cy + 46); c.quadraticCurveTo(cx, cy + 36, cx - 26, cy + 46); c.quadraticCurveTo(cx - 46, cy + 46, cx - 58, cy + 10); c.closePath(); }, s.beard, { grain: false, lw: 4,
        after: c => { for (let k = 0; k < 70; k++) { const x = cx - 50 + rnd() * 100, y = cy + 50 + rnd() * 60; line(c, [[x, y], [x + (rnd() - .5) * 6, y + 12 + rnd() * 10]], 1.6, rnd() > .5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.25)'); } } });
      line(g, [[cx - 10, cy + 60], [cx, cy + 63, cx + 10, cy + 60]], 2.6, '#5b2b26'); }
  }
  if (s.upCollar) { for (const k of [-1, 1]) paint(g, c => { c.moveTo(cx + k * 6, cy + 104); c.lineTo(cx + k * 62, cy + 112); c.lineTo(cx + k * 58, cy + 52); c.quadraticCurveTo(cx + k * 36, cy + 70, cx + k * 6, cy + 76); c.closePath(); }, s.coat, { lw: 4 }); }
  // hair on top
  if (s.hair && !s.scarf) paint(g, c => { c.moveTo(cx - 62, cy + 4); c.quadraticCurveTo(cx - 70, cy - 86, cx, cy - 88); c.quadraticCurveTo(cx + 70, cy - 86, cx + 62, cy + 4); c.quadraticCurveTo(cx + 50, cy - 40, cx + 10, cy - 48); c.quadraticCurveTo(cx - 40, cy - 52, cx - 62, cy + 4); c.closePath(); }, s.hair,
    { grain: false, after: c => { for (let k = 0; k < 26; k++) { const x = cx - 50 + k * 4; line(c, [[x, cy - 80], [x + 8, cy - 60, x - 2 + (k > 12 ? 20 : -14), cy - 20]], 1.4, 'rgba(255,255,255,.22)'); } } });
  // a headscarf tied under the chin
  if (s.scarf) { paint(g, c => { c.moveTo(cx - 70, cy + 40); c.quadraticCurveTo(cx - 80, cy - 96, cx, cy - 98); c.quadraticCurveTo(cx + 80, cy - 96, cx + 70, cy + 40); c.quadraticCurveTo(cx + 58, cy + 70, cx + 40, cy + 74); c.quadraticCurveTo(cx + 58, cy - 10, cx + 40, cy - 40); c.quadraticCurveTo(cx, cy - 62, cx - 40, cy - 40); c.quadraticCurveTo(cx - 58, cy - 10, cx - 40, cy + 74); c.quadraticCurveTo(cx - 58, cy + 70, cx - 70, cy + 40); c.closePath(); }, s.scarf,
      { box: [cx - 80, cy - 100, 160, 180], after: c => { c.fillStyle = 'rgba(255,255,255,.5)'; for (let y = cy - 90; y < cy + 70; y += 18) for (let x = cx - 76; x < cx + 76; x += 18) dot(c, x + (y / 18 % 2) * 9, y, 2.4, 'rgba(255,250,235,.55)'); } });
    paint(g, c => { c.moveTo(cx - 10, cy + 84); c.lineTo(cx - 28, cy + 118); c.lineTo(cx - 8, cy + 112); c.lineTo(cx, cy + 92); c.lineTo(cx + 8, cy + 112); c.lineTo(cx + 26, cy + 120); c.lineTo(cx + 10, cy + 84); c.closePath(); }, s.scarf, { lw: 3 }); }
  // hats
  if (s.hat === 'felt' || s.hat === 'stranger') { const col = s.hatCol, wide = s.hat === 'stranger' ? 112 : 92;
    paint(g, c => { c.moveTo(cx - 54, cy - 46); c.quadraticCurveTo(cx - 52, cy - 120, cx, cy - 122); c.quadraticCurveTo(cx + 52, cy - 120, cx + 54, cy - 46); c.closePath(); }, col, { box: [cx - 60, cy - 125, 120, 80] });
    line(g, [[cx - 40, cy - 112], [cx, cy - 96, cx + 40, cy - 112]], 3, INK, .6);
    paint(g, c => { c.moveTo(cx - 52, cy - 64); c.lineTo(cx + 52, cy - 64); c.lineTo(cx + 54, cy - 46); c.lineTo(cx - 54, cy - 46); c.closePath(); }, s.band || shade(col, -.4), { grain: false, lw: 3 });
    paint(g, c => { c.ellipse(cx, cy - 44, wide, 16, 0, 0, 7); }, shade(col, -.1), { box: [cx - wide, cy - 60, wide * 2, 32] });
    if (s.snow) { g.fillStyle = '#eef2f8'; g.beginPath(); g.moveTo(cx - wide + 14, cy - 50); for (let x = cx - wide + 14; x <= cx + wide - 14; x += 6) g.lineTo(x, cy - 53 - Math.abs(Math.sin(x * .13)) * 3 - (Math.abs(x - cx) < 54 ? 0 : 2)); g.lineTo(cx + wide - 14, cy - 47); g.closePath(); g.fill();
      g.beginPath(); g.ellipse(cx, cy - 119, 30, 5, 0, 0, 7); g.fill(); } }
  if (s.hat === 'bowler') { paint(g, c => { c.moveTo(cx - 56, cy - 46); c.quadraticCurveTo(cx - 60, cy - 132, cx, cy - 132); c.quadraticCurveTo(cx + 60, cy - 132, cx + 56, cy - 46); c.closePath(); }, s.hatCol, { box: [cx - 60, cy - 135, 120, 90], after: c => line(c, [[cx - 30, cy - 118], [cx - 10, cy - 128, cx + 8, cy - 126]], 6, 'rgba(255,255,255,.35)') });
    paint(g, c => { c.moveTo(cx - 56, cy - 62); c.lineTo(cx + 56, cy - 62); c.lineTo(cx + 57, cy - 48); c.lineTo(cx - 57, cy - 48); c.closePath(); }, '#15100c', { grain: false, lw: 3 });
    paint(g, c => { c.moveTo(cx - 80, cy - 44); c.quadraticCurveTo(cx, cy - 58, cx + 80, cy - 44); c.quadraticCurveTo(cx + 84, cy - 36, cx + 76, cy - 34); c.quadraticCurveTo(cx, cy - 46, cx - 76, cy - 34); c.quadraticCurveTo(cx - 84, cy - 36, cx - 80, cy - 44); c.closePath(); }, s.hatCol, { grain: false, lw: 4 }); }
  if (s.hat === 'cloche') { paint(g, c => { c.moveTo(cx - 70, cy - 14); c.quadraticCurveTo(cx - 76, cy - 116, cx, cy - 118); c.quadraticCurveTo(cx + 76, cy - 116, cx + 70, cy - 14); c.quadraticCurveTo(cx + 40, cy - 34, cx, cy - 36); c.quadraticCurveTo(cx - 40, cy - 34, cx - 70, cy - 14); c.closePath(); }, s.hatCol, { box: [cx - 76, cy - 120, 152, 110] });
    paint(g, c => { c.moveTo(cx - 64, cy - 46); c.quadraticCurveTo(cx, cy - 62, cx + 64, cy - 46); c.lineTo(cx + 62, cy - 34); c.quadraticCurveTo(cx, cy - 50, cx - 62, cy - 34); c.closePath(); }, s.band, { grain: false, lw: 3 });
    paint(g, c => { c.ellipse(cx + 42, cy - 52, 12, 10, 0, 0, 7); }, '#e8d9b8', { grain: false, lw: 3 }); }
}
// props, held in the front hand
function prop(g, s, [hx, hy]) {
  if (s.prop === 'lantern') { const x = hx, y = hy + 8;
    line(g, [[x - 14, y], [x, y - 22, x + 14, y]], 4);
    paint(g, c => { c.moveTo(x - 22, y + 4); c.lineTo(x + 22, y + 4); c.lineTo(x + 16, y + 16); c.lineTo(x - 16, y + 16); c.closePath(); }, '#3c3a36', { grain: false, lw: 3 });
    const gl = g.createRadialGradient(x, y + 46, 2, x, y + 46, 60); gl.addColorStop(0, 'rgba(255,210,120,.9)'); gl.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = gl; g.fillRect(x - 70, y - 10, 140, 120);
    paint(g, c => { c.rect(x - 18, y + 16, 36, 56); }, '#ffd48a', { grain: false, lw: 3, after: c => { const f = c.createRadialGradient(x, y + 48, 1, x, y + 48, 16); f.addColorStop(0, '#fffbe8'); f.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = f; c.fillRect(x - 20, y + 20, 40, 50); } });
    for (const k of [-1, 0, 1]) line(g, [[x + k * 12, y + 16], [x + k * 12, y + 72]], 3, '#2a2622');
    paint(g, c => { c.moveTo(x - 22, y + 72); c.lineTo(x + 22, y + 72); c.lineTo(x + 24, y + 84); c.lineTo(x - 24, y + 84); c.closePath(); }, '#3c3a36', { grain: false, lw: 3 }); }
  if (s.prop === 'case') { const x = hx, y = hy + 10;
    line(g, [[x - 14, y + 6], [x - 14, y - 6, x, y - 8], [x + 14, y - 6, x + 14, y + 6]], 5, '#3a2618');
    paint(g, c => { c.moveTo(x - 62, y + 6); c.lineTo(x + 62, y + 6); c.lineTo(x + 64, y + 98); c.lineTo(x - 64, y + 98); c.closePath(); }, '#7a4b2a', { box: [x - 64, y, 128, 100], after: c => { c.strokeStyle = '#4a2c18'; c.lineWidth = 6; for (const k of [-34, 34]) { c.beginPath(); c.moveTo(x + k, y + 6); c.lineTo(x + k, y + 98); c.stroke(); } dot(c, x - 34, y + 30, 5, '#c9a24a'); dot(c, x + 34, y + 30, 5, '#c9a24a'); } }); }
  if (s.prop === 'notebook') { const x = hx - 10, y = hy - 10;
    paint(g, c => { c.moveTo(x - 30, y - 30); c.lineTo(x + 34, y - 26); c.lineTo(x + 30, y + 46); c.lineTo(x - 34, y + 42); c.closePath(); }, '#efe6cf', { grain: false, lw: 3, after: c => { for (let k = 0; k < 6; k++) line(c, [[x - 24, y - 16 + k * 10], [x + 22, y - 12 + k * 10]], 1.5, 'rgba(40,40,90,.45)'); } });
    paint(g, c => { c.moveTo(x - 34, y - 32); c.lineTo(x - 26, y - 33); c.lineTo(x - 30, y + 44); c.lineTo(x - 38, y + 43); c.closePath(); }, '#5a1e18', { grain: false, lw: 2 }); }
  if (s.prop === 'book') { const x = hx + 16, y = hy - 4;
    paint(g, c => { c.moveTo(x - 26, y - 34); c.lineTo(x + 26, y - 30); c.lineTo(x + 24, y + 36); c.lineTo(x - 28, y + 32); c.closePath(); }, '#2b1f2e', { grain: false, lw: 3, after: c => { line(c, [[x, y - 20], [x - 1, y + 20]], 3, '#c9a24a'); line(c, [[x - 10, y - 6], [x + 10, y - 5]], 3, '#c9a24a'); } });
    for (let k = 0; k < 9; k++) dot(g, x - 30 + Math.sin(k * .7) * 6, y + 40 + k * 7, 3, '#b8903c'); }
  if (s.prop === 'pail') { const x = hx, y = hy + 12;
    line(g, [[x - 26, y + 14], [x, y - 22, x + 26, y + 14]], 3.5, '#4a4642');
    paint(g, c => { c.moveTo(x - 32, y + 14); c.lineTo(x + 32, y + 14); c.lineTo(x + 24, y + 80); c.lineTo(x - 24, y + 80); c.closePath(); }, '#9aa0a4', { box: [x - 32, y + 10, 64, 72], after: c => { line(c, [[x - 30, y + 30], [x + 30, y + 30]], 3, 'rgba(0,0,0,.25)'); line(c, [[x - 26, y + 62], [x + 26, y + 62]], 3, 'rgba(0,0,0,.25)'); } });
    paint(g, c => { c.ellipse(x, y + 14, 32, 7, 0, 0, 7); }, '#f4f1e6', { grain: false, lw: 3 }); }
}

// ---------- the figure: returns its layers, back to front ----------
function frameOf(c, kind) { const g = c.getContext('2d'); g.translate(12, 60); g.scale(.94, .94);
  if (kind === 'head') { g.translate(200, 236); g.scale(1.22, 1.22); g.translate(-200, -236); }
  else { g.translate(200, 0); g.scale(1.14, 1); g.translate(-200, 0); }
  return g; }
// where the joints are, in the layers' canvas pixels (after frameOf), and where the lantern hangs
const TB = (x, y) => [12 + .94 * (200 + 1.14 * (x - 200)), 60 + .94 * y];
export const PIVOT = { backArm: TB(100, 262), frontArm: TB(300, 262), legL: TB(172, 520), legR: TB(230, 520), body: TB(200, 520), head: TB(200, 236), lantern: TB(302, 546) };
export function figure(s) {
  sd = s.seed || 7;
  const L = { backArm: mk(), legL: mk(), legR: mk(), body: mk(), head: mk(), headBlink: mk(), frontArm: mk(), prop: mk() };
  arm(frameOf(L.backArm), s, -1, s.backPose || 'down');
  legs(frameOf(L.legL), s, 'L'); legs(frameOf(L.legR), s, 'R');
  body(frameOf(L.body), s);
  sd = (s.seed || 7) + 100; head(frameOf(L.head, 'head'), s);
  sd = (s.seed || 7) + 100; head(frameOf(L.headBlink, 'head'), { ...s, blink: true });
  const hand = arm(frameOf(L.frontArm), s, 1, s.pose || 'down');
  prop(frameOf(L.prop), s, hand);
  return L;
}
