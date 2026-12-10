// Construction-paper cut-outs: rough scissor edges, flat card colour, fibre grain, thin ink line.
// Each character is a stack of separate cards (body, head, hat, arms) so real light throws
// small shadows between the layers.
import { mulberry, TAU } from '/core/lib.js';

export const INK = '#1e1915';
export function cv(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
// Character cards are drawn at RES x their logical size: the code draws in logical pixels (600 px per metre),
// the canvas holds RES x as many, so close-ups stay sharp (a head fills ~900 screen px in a close-up).
export const RES = 2;
export function cvHi(w, h, r = RES) { const c = cv(w * r, h * r); c._res = r; return c; }
export const begin = (x, W, H) => { const r = x.canvas._res || RES; x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, W, H); x.lineCap = 'butt'; x.lineJoin = 'miter'; x.setLineDash([]); };

function makeGrain(n, seed, k = 1) {   // k: pixels per logical pixel (fibres keep their size, the noise gets finer)
  const c = cv(n, n), x = c.getContext('2d'), R = mulberry(seed), img = x.createImageData(n, n), d = img.data;
  for (let i = 0; i < n * n; i++) { const v = R(); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v < .5 ? 0 : 255; d[i * 4 + 3] = Math.abs(v - .5) * 40; }
  x.putImageData(img, 0, 0);
  x.lineCap = 'round'; x.scale(k, k); n /= k;
  for (let i = 0; i < n * 1.6; i++) {
    const px = R() * n, py = R() * n, a = R() * TAU, l = 3 + R() * 16;
    x.strokeStyle = R() < .5 ? 'rgba(60,40,20,.10)' : 'rgba(255,255,255,.18)'; x.lineWidth = .5 + R() * .8;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + .6) * l * .5, py + Math.sin(a + .6) * l * .5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  return c;
}
export const GRAIN = makeGrain(512 * RES, 11, RES);

// Scissor-cut outline: points along an ellipse / polygon with small straight facets and jitter,
// like paper cut by hand (no perfect curves).
export function cutEllipse(cx, cy, rx, ry, seed, n = 34, jit = .012) {
  const R = mulberry(seed), pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + (R() - .5) * 2 * jit; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  return pts;
}
export function cutPoly(pts, seed, sub = 4, jit = 2.2) {
  const R = mulberry(seed), out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    for (let j = 0; j < sub; j++) { const u = j / sub; out.push([a[0] + (b[0] - a[0]) * u + (R() - .5) * jit * (j ? 1 : .3), a[1] + (b[1] - a[1]) * u + (R() - .5) * jit * (j ? 1 : .3)]); }
  }
  return out;
}
export function path(x, pts) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); }

// Fill a cut shape: flat colour, a faint lighter rim where the scissors cut (paper core shows), ink line.
export function card(x, pts, col, o = {}) {
  path(x, pts);
  x.fillStyle = col; x.fill();
  if (o.rim !== false) { x.save(); path(x, pts); x.clip(); x.lineWidth = o.rimW || 5; x.strokeStyle = 'rgba(255,250,240,.28)'; x.stroke(); x.restore(); }
  if (o.line !== false) { x.lineWidth = o.lw || 4; x.strokeStyle = INK; x.lineJoin = 'round'; x.stroke(); }
}
export function grain(x, w, h, a = .9) {
  x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; const pt = x.createPattern(GRAIN, 'repeat'); pt.setTransform(new DOMMatrix().scale(1 / RES)); x.fillStyle = pt; x.fillRect(0, 0, w, h); x.restore();
}

// ---------- The cast: a settler in a long coat, built as separate cards ----------
// All parts are drawn on canvases at 600 px per metre; anchors in canvas pixels.
export const PPM = 600;
export const SKIN = '#f2d0ae', COAT = '#41644c', COAT_D = '#2f4b38', SCARF = '#b5432f', HAT = '#45342a', BOOT = '#24201c', MITT = '#7a5332', TROUSER = '#4a4a52';

// body: coat, trousers, boots. canvas 420 x 720, feet at bottom (y=712), neck at y=60
export function stitch(x, pts, col = 'rgba(240,225,190,.55)') { x.save(); x.setLineDash([7, 6]); x.lineWidth = 2.5; x.strokeStyle = col; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) x.lineTo(p[0], p[1]); x.stroke(); x.restore(); }
export function button(x, cx, cy, r = 9) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fillStyle = '#c9a35a'; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.arc(cx - r * .3, cy - r * .3, r * .3, 0, TAU); x.fillStyle = '#f4dc9c'; x.fill(); }
// fine diagonal twill: woven wool seen up close
export function twill(x, w, h, col = 'rgba(0,0,0,.09)') {
  x.save(); x.strokeStyle = col; x.lineWidth = 1.1;
  for (let d = -h; d < w; d += 5) { x.beginPath(); x.moveTo(d, 0); x.lineTo(d + h * .6, h); x.stroke(); }
  x.restore();
}
export function drawBody(x, seed = 3, legs = true) {
  const W = 420, H = 720; begin(x, W, H);
  // legs + knee patch + boots with folded tops and buckles
  if (legs) {
  card(x, cutPoly([[150, 560], [196, 560], [194, 670], [148, 670]], seed + 1), TROUSER);
  card(x, cutPoly([[226, 560], [272, 560], [274, 670], [228, 670]], seed + 2), TROUSER);
  card(x, cutPoly([[232, 600], [266, 598], [268, 632], [234, 634]], seed + 12, 2, 1.5), '#5d5a4c', { lw: 2.5 }); stitch(x, [[236, 604], [262, 602], [264, 628], [238, 630], [236, 604]]);
  for (const [bx, sd] of [[124, 3], [218, 4]]) {
    card(x, cutPoly([[bx + 4, 650], [bx + 78, 646], [bx + 82, 712], [bx - 4, 712]], seed + sd, 3), BOOT);
    card(x, cutPoly([[bx + 2, 640], [bx + 80, 638], [bx + 82, 662], [bx, 664]], seed + sd + 20, 3, 1.5), '#3a332c', { lw: 3 });
    card(x, cutPoly([[bx + 30, 684], [bx + 52, 684], [bx + 52, 700], [bx + 30, 700]], seed + sd + 30, 1, .8), '#b8b4a6', { lw: 2 });
  }
  }
  // long coat
  const coat = cutPoly([[132, 70], [288, 70], [326, 330], [356, 590], [64, 590], [94, 330]], seed + 5, 6, 3);
  card(x, coat, COAT, { lw: 5 });
  x.save(); path(x, coat); x.clip();
  card(x, cutPoly([[250, 70], [300, 70], [340, 330], [370, 600], [262, 600], [258, 330]], seed + 6, 4, 3), COAT_D, { line: false, rim: false });
  // fold creases in the hem
  x.strokeStyle = 'rgba(20,30,22,.45)'; x.lineWidth = 3;
  for (const fx of [120, 168, 300]) { x.beginPath(); x.moveTo(fx, 420); x.quadraticCurveTo(fx - 6, 500, fx - 12, 588); x.stroke(); }
  twill(x, W, H);
  // wear: the hem and the front edge rubbed lighter, a few loose fibres
  const RW = mulberry(seed + 40); x.fillStyle = 'rgba(230,220,180,.10)';
  for (let i = 0; i < 60; i++) { x.beginPath(); x.ellipse(70 + RW() * 280, 572 + RW() * 18, 3 + RW() * 10, 2 + RW() * 3, 0, 0, TAU); x.fill(); }
  x.strokeStyle = 'rgba(230,220,180,.25)'; x.lineWidth = 1;
  for (let i = 0; i < 26; i++) { const fx = 70 + RW() * 280; x.beginPath(); x.moveTo(fx, 586); x.quadraticCurveTo(fx + 3, 592, fx + RW() * 8 - 4, 597); x.stroke(); }
  x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.moveTo(110, 92); x.lineTo(310, 92); x.lineTo(300, 128); x.lineTo(118, 122); x.fill();   // shadow under the collar
  x.restore(); path(x, coat); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  stitch(x, [[76, 578], [344, 578]]); stitch(x, [[218, 90], [220, 578]]);
  // patch on the coat (sewn with cross stitches)
  card(x, cutPoly([[110, 440], [160, 434], [164, 484], [112, 488]], seed + 13, 2, 2), '#6b5536', { lw: 3 });
  for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(114 + i * 14, 432); x.lineTo(122 + i * 14, 442); x.moveTo(122 + i * 14, 432); x.lineTo(114 + i * 14, 442); x.lineWidth = 2; x.strokeStyle = '#e8d8b0'; x.stroke(); }
  // pockets with flaps
  for (const [px, sd] of [[104, 14], [244, 15]]) { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(px + 2, 403, 70, 8); card(x, cutPoly([[px, 380], [px + 70, 380], [px + 72, 404], [px - 2, 404]], seed + sd, 3, 1.5), COAT_D, { lw: 3 }); button(x, px + 36, 396, 6); }
  // front opening + buttons
  x.beginPath(); x.moveTo(210, 80); x.lineTo(212, 588); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
  for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(190, 140 + i * 64); x.lineTo(206, 140 + i * 64); x.lineWidth = 2.5; x.strokeStyle = INK; x.stroke(); button(x, 228, 140 + i * 64); }   // buttons + buttonholes
  // satchel strap (shoulder to hip) and bag
  card(x, cutPoly([[120, 74], [146, 70], [330, 360], [306, 372]], seed + 16, 6, 2), '#6e4a2c', { lw: 3 }); stitch(x, [[134, 80], [318, 362]], 'rgba(255,230,180,.5)');
  card(x, cutPoly([[268, 340], [370, 334], [376, 440], [272, 446]], seed + 17, 4, 2.5), '#7d5634', { lw: 4 });
  card(x, cutPoly([[266, 336], [372, 330], [370, 384], [270, 390]], seed + 18, 4, 2), '#664328', { lw: 3 });
  card(x, cutPoly([[312, 370], [330, 370], [330, 398], [312, 398]], seed + 19, 1, .8), '#c9a35a', { lw: 2 });
  // belt
  card(x, cutPoly([[98, 300], [322, 300], [324, 330], [96, 330]], seed + 7, 5, 1.5), '#2a211a', { lw: 3 });
  card(x, cutPoly([[190, 294], [234, 294], [234, 336], [190, 336]], seed + 8, 2, 1), '#c9a35a', { lw: 3 });
  x.fillStyle = '#2a211a'; x.fillRect(200, 304, 24, 22);
  // linen collar (period falling band) + scarf
  card(x, cutPoly([[126, 52], [208, 62], [196, 118], [112, 100]], seed + 20, 3, 2), '#efe9da', { lw: 4 });
  card(x, cutPoly([[294, 52], [212, 62], [224, 118], [308, 100]], seed + 21, 3, 2), '#efe9da', { lw: 4 });
  card(x, cutPoly([[250, 104], [288, 100], [298, 250], [258, 244]], seed + 10, 4, 3), SCARF);
  x.save(); x.strokeStyle = 'rgba(80,20,10,.5)'; x.lineWidth = 3; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(258, 140 + i * 36); x.lineTo(294, 132 + i * 36); x.stroke(); } x.restore();
  for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(262 + i * 9, 236); x.lineTo(262 + i * 9, 258); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); }
  grain(x, W, H);
  return { W, H, ax: 210, ay: 712 };
}

// leg: breeches to the knee, wool stocking, buckled latchet shoe; a separate card so it can swing.
// canvas 130 x 180 (logical), hip at (64, 6)
const STOCK = '#d8cfb8', SHOE = '#2a221c';
export function buckle(x, cx, cy, w, h) {   // brass buckle: frame, bevel light on top-left, dark slot, pin
  x.save(); x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, 2); x.fillStyle = '#c9a35a'; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.moveTo(cx - w / 2 + 2, cy + h / 2 - 3); x.lineTo(cx - w / 2 + 2, cy - h / 2 + 2); x.lineTo(cx + w / 2 - 3, cy - h / 2 + 2); x.lineWidth = 1.6; x.strokeStyle = '#f6e3a8'; x.stroke();
  x.fillStyle = '#2a211a'; x.fillRect(cx - w / 2 + w * .26, cy - h / 2 + h * .28, w * .48, h * .44);
  x.beginPath(); x.moveTo(cx, cy - h * .22); x.lineTo(cx, cy + h * .22); x.lineWidth = 1.6; x.strokeStyle = '#e0c27a'; x.stroke(); x.restore();
}
export function drawLeg(x, side = 0, seed = 90) {
  const W = 130, H = 180; begin(x, W, H);
  // wool stocking (calf), knitted ribs
  const st = cutPoly([[42, 66], [88, 66], [84, 140], [46, 140]], seed + 11 + side, 3, 1.4);
  card(x, st, STOCK, { lw: 3 });
  x.save(); path(x, st); x.clip(); x.strokeStyle = 'rgba(120,100,70,.28)'; x.lineWidth = 1.2;
  for (let i = 0; i < 8; i++) { const px = 46 + i * 5.6; x.beginPath(); x.moveTo(px, 68); x.lineTo(px + 1, 140); x.stroke(); }
  x.fillStyle = 'rgba(90,70,50,.22)'; x.fillRect(side ? 72 : 42, 66, 16, 76); x.restore();   // calf in shade on the outer side
  // breeches, gathered at the knee band with two buttons
  const br = cutPoly([[38, 0], [92, 0], [90, 64], [40, 64]], seed + side, 4, 2);
  card(x, br, TROUSER, { lw: 3.5 });
  x.save(); path(x, br); x.clip(); x.strokeStyle = 'rgba(20,20,26,.35)'; x.lineWidth = 2;
  for (const fx of [52, 66, 80]) { x.beginPath(); x.moveTo(fx, 40); x.quadraticCurveTo(fx + 2, 52, fx - 1, 64); x.stroke(); }
  x.restore();
  if (side) { card(x, cutPoly([[48, 14], [80, 12], [82, 40], [50, 42]], seed + 7, 2, 1.2), '#5d5a4c', { lw: 2 }); stitch(x, [[52, 17], [77, 15], [78, 37], [53, 39], [52, 17]]); }
  card(x, cutPoly([[38, 58], [92, 58], [92, 72], [38, 72]], seed + 13 + side, 3, 1), '#3a3a42', { lw: 2.5 });
  for (const bx of [side ? 82 : 46]) { x.beginPath(); x.arc(bx, 65, 3.4, 0, TAU); x.fillStyle = '#c9a35a'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = INK; x.stroke(); }
  // shoe: rounded toe seen from the front, tongue, latchet strap, buckle, sole and heel edge
  x.save(); x.translate(0, -4);   // sole bottom stays at y 172 (the leg length the rig expects)
  const sh = cutPoly([[30, 136], [100, 136], [114, 156], [112, 170], [18, 170], [16, 156]], seed + 3 + side, 3, 1.5);
  card(x, sh, SHOE, { lw: 3.5 });
  x.save(); path(x, sh); x.clip();
  const g = x.createLinearGradient(0, 136, 0, 170); g.addColorStop(0, 'rgba(255,240,220,.16)'); g.addColorStop(.5, 'rgba(255,240,220,0)'); x.fillStyle = g; x.fillRect(0, 136, W, 34);
  x.beginPath(); x.ellipse(side ? 80 : 50, 150, 14, 4, -.2, 0, TAU); x.fillStyle = 'rgba(255,245,230,.22)'; x.fill();   // polish glint on the toe
  x.restore();
  card(x, cutPoly([[48, 126], [82, 126], [80, 144], [50, 144]], seed + 15 + side, 2, 1), '#3a2f26', { lw: 2.5 });          // tongue
  card(x, cutPoly([[34, 142], [96, 142], [96, 150], [34, 150]], seed + 17 + side, 3, .8), '#3a2f26', { lw: 2 });          // latchet strap
  buckle(x, 65, 146, 20, 15);
  card(x, cutPoly([[14, 168], [116, 168], [116, 176], [14, 176]], seed + 19 + side, 4, .8), '#120f0c', { lw: 2.5, rim: false });   // sole
  x.strokeStyle = 'rgba(255,240,220,.25)'; x.lineWidth = 1.2; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(20, 166); x.lineTo(110, 166); x.stroke(); x.setLineDash([]);   // welt stitching
  x.restore();
  grain(x, W, H);
  return { W, H, ax: 64, ay: 6 };
}

// head: big wide oval with an expressive face. canvas 520 x 440, neck at (260, 412)
// o.emo: 'proud' | 'happy' | 'worried' | 'scared' | 'shock' ; o.look [-1..1, -1..1] ; o.blink 0..1 ; o.k frame seed (wobble)
export const SKIN_D = '#d9ae88';
export function sweat(x, cx, cy, s) {
  x.beginPath(); x.moveTo(cx, cy - 22 * s); x.quadraticCurveTo(cx + 14 * s, cy, cx, cy + 10 * s); x.quadraticCurveTo(cx - 14 * s, cy, cx, cy - 22 * s);
  x.fillStyle = '#bfe3ff'; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.arc(cx - 3 * s, cy - 2 * s, 3 * s, 0, TAU); x.fillStyle = '#fff'; x.fill();
}
export function drawHead(x, o = {}) {
  const W = 520, H = 440; begin(x, W, H);
  const emo = o.emo || 'proud', look = o.look || [0, 0], k = o.k || 0;
  const E = {
    proud:   { eye: 1.0, pup: 11, brow: -.3, lidT: .25, lidB: .15, mouth: 'smile', blush: .35, sweat: 0 },
    happy:   { eye: 1.0, pup: 12, brow: -.6, lidT: 0, lidB: .3, mouth: 'grin', blush: .5, sweat: 0 },
    worried: { eye: 1.05, pup: 9, brow: 1, lidT: .1, lidB: 0, mouth: 'wobble', blush: .2, sweat: 1 },
    scared:  { eye: 1.15, pup: 7, brow: 1.3, lidT: 0, lidB: 0, mouth: 'grimace', blush: .1, sweat: 2 },
    shock:   { eye: 1.3, pup: 5, brow: 1.8, lidT: 0, lidB: 0, mouth: 'gape', blush: 0, sweat: 3 },
    whistle: { eye: 1.0, pup: 11, brow: -.5, lidT: .3, lidB: .12, mouth: 'pucker', blush: .4, sweat: 0 },
    curious: { eye: 1.08, pup: 10, brow: .35, lidT: 0, lidB: 0, mouth: 'hmm', blush: .25, sweat: 0 },
    squint:  { eye: 1.0, pup: 10, brow: .2, lidT: .34, lidB: .22, mouth: 'hmm', blush: .2, sweat: 1 },
  }[emo];
  const shake = (emo === 'scared' || emo === 'shock') ? Math.sin(k * 7.3) * 2.5 : 0;
  // ears (behind the head)
  for (const s of [-1, 1]) { card(x, cutEllipse(260 + s * 222, 250, 34, 46, 70 + s, 16, .03), SKIN, { lw: 4 }); x.beginPath(); x.arc(260 + s * 222, 252, 16, s > 0 ? -1.2 : 1.9, s > 0 ? 1.2 : 4.4); x.lineWidth = 3; x.strokeStyle = 'rgba(120,60,40,.6)'; x.stroke(); }
  // hair tufts under the hat line
  for (const s of [-1, 1]) {
    const tf = cutPoly([[260 + s * 150, 70], [260 + s * 236, 120], [260 + s * 214, 176], [260 + s * 232, 200], [260 + s * 190, 196], [260 + s * 120, 100]], 80 + s, 2, 3);
    card(x, tf, '#5b3b22', { lw: 4 });
    x.save(); path(x, tf); x.clip(); x.lineCap = 'round';   // strands
    for (let i = 0; i < 7; i++) { x.strokeStyle = i % 2 ? 'rgba(160,110,70,.5)' : 'rgba(30,18,10,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(260 + s * (140 + i * 10), 78 + i * 4); x.quadraticCurveTo(260 + s * (196 + i * 4), 120 + i * 6, 260 + s * (206 + i * 3), 186 + i * 2); x.stroke(); }
    x.restore();
  }
  const head = cutEllipse(260 + shake, 228, 230, 196, 21, 40, .01);
  card(x, head, emo === 'shock' ? '#f0d6bd' : SKIN, { lw: 5 });
  // one hard crescent of shade (paper on paper) on the side away from the key light
  x.save(); path(x, head); x.clip(); x.fillStyle = SKIN_D; x.globalAlpha = .55;
  x.beginPath(); x.ellipse(452 + shake, 240, 90, 230, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
  // sideburns + stubble
  x.fillStyle = '#5b3b22';
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(260 + s * 206, 150); x.lineTo(260 + s * 222, 240); x.lineTo(260 + s * 196, 236); x.closePath(); x.fill(); }
  const RR = mulberry(5); x.fillStyle = 'rgba(70,45,30,.45)';
  for (let i = 0; i < 70; i++) { const a = .35 + RR() * 2.45, r = 150 + RR() * 30; x.beginPath(); x.arc(260 + shake + Math.cos(a) * r * 1.05, 236 + Math.sin(a) * r * .95, 2, 0, TAU); x.fill(); }
  x.restore(); path(x, head); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  // blush + freckles
  if (E.blush) { x.fillStyle = `rgba(220,100,90,${E.blush})`; for (const cx of [116, 404]) { x.beginPath(); x.ellipse(cx + shake, 304, 38, 22, 0, 0, TAU); x.fill(); } }
  x.fillStyle = 'rgba(150,80,50,.55)'; for (const [fx, fy] of [[100, 286], [118, 296], [134, 284], [386, 286], [404, 298], [420, 284]]) { x.beginPath(); x.arc(fx + shake, fy, 3.2, 0, TAU); x.fill(); }
  // eyes
  const blink = o.blink || 0;
  for (const [ex0, s] of [[212, -1], [308, 1]]) {
    const ex = ex0 + shake, rx = 50 * E.eye, ry = 60 * E.eye * (1 - blink * .92);
    const e = cutEllipse(ex, 214, rx, Math.max(4, ry), 30 + s, 26, .012);
    card(x, e, '#fbf8f1', { lw: 4, rim: false });
    if (blink < .8) {
      x.save(); path(x, e); x.clip();
      const px = ex + look[0] * 20 - s * 4, py = 222 + look[1] * 18;
      // soft shadow the upper lid casts on the eyeball (the white is a card under the lid)
      const lg = x.createLinearGradient(0, 214 - ry, 0, 214 - ry + 26); lg.addColorStop(0, 'rgba(90,70,80,.32)'); lg.addColorStop(1, 'rgba(90,70,80,0)'); x.fillStyle = lg; x.fillRect(ex - 70, 214 - ry, 140, 26);
      // iris (warm brown, darker rim, lighter lower half), pupil, two catch-lights
      const ir = E.pup * 1.55 + 4;
      x.beginPath(); x.arc(px, py, ir, 0, TAU); x.fillStyle = '#6b4a2c'; x.fill();
      x.beginPath(); x.arc(px, py + ir * .25, ir * .7, 0, Math.PI); x.fillStyle = '#9a7244'; x.fill();
      x.beginPath(); x.arc(px, py, ir, 0, TAU); x.lineWidth = 2.2; x.strokeStyle = '#2a1a10'; x.stroke();
      x.beginPath(); x.arc(px, py, E.pup, 0, TAU); x.fillStyle = INK; x.fill();
      x.beginPath(); x.arc(px - ir * .38, py - ir * .42, Math.max(2.2, ir * .26), 0, TAU); x.fillStyle = '#fff'; x.fill();
      x.beginPath(); x.arc(px + ir * .4, py + ir * .38, Math.max(1.2, ir * .12), 0, TAU); x.fillStyle = 'rgba(255,255,255,.7)'; x.fill();
      // lids (skin cards over the eye)
      x.fillStyle = SKIN; if (E.lidT) x.fillRect(ex - 70, 214 - ry - 4, 140, ry * 2 * E.lidT + 4); if (E.lidB) x.fillRect(ex - 70, 214 + ry - ry * 2 * E.lidB, 140, ry * 2 * E.lidB + 4);
      x.lineWidth = 5; x.strokeStyle = INK;
      if (E.lidT) { x.beginPath(); x.moveTo(ex - rx, 214 - ry + ry * 2 * E.lidT); x.lineTo(ex + rx, 214 - ry + ry * 2 * E.lidT); x.stroke(); }
      if (E.lidB) { x.beginPath(); x.moveTo(ex - rx, 214 + ry - ry * 2 * E.lidB + 8); x.quadraticCurveTo(ex, 214 + ry - ry * 2 * E.lidB - 14, ex + rx, 214 + ry - ry * 2 * E.lidB + 8); x.stroke(); }
      x.restore();
    }
    path(x, e); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
    // brows: thick paper strips; >0 = inner end up (worry), <0 = raised arch (happy)
    const by = 214 - ry - 22 - Math.max(0, E.brow) * 14;
    x.beginPath();
    if (E.brow >= 0) { x.moveTo(ex + s * 48, by + 6); x.lineTo(ex - s * 10, by - E.brow * 16 - 4); }
    else { x.moveTo(ex - 44, by + 8); x.quadraticCurveTo(ex, by + E.brow * 30, ex + 44, by + 8); }
    x.lineWidth = 13; x.lineCap = 'round'; x.strokeStyle = '#3d2716'; x.stroke();
    x.save(); x.setLineDash([2, 4]); x.lineWidth = 8; x.strokeStyle = 'rgba(130,90,55,.55)'; x.stroke(); x.restore();   // hair texture in the brow
  }
  // nose: a little shade under it, then the line
  x.beginPath(); x.ellipse(266 + shake, 300, 20, 8, 0, 0, TAU); x.fillStyle = 'rgba(170,95,65,.16)'; x.fill();
  x.beginPath(); x.moveTo(262 + shake, 270); x.quadraticCurveTo(284 + shake, 292, 262 + shake, 300); x.lineWidth = 4; x.strokeStyle = 'rgba(120,60,40,.8)'; x.stroke();
  // mouth
  const mx = 262 + shake, my = 344;
  const inside = (pathFn, teeth = true, tongue = true) => {
    x.save(); pathFn(); x.fillStyle = '#2a0f0d'; x.fill(); x.clip();
    if (tongue) { x.beginPath(); x.ellipse(mx, my + 40, 40, 24, 0, 0, TAU); x.fillStyle = '#d0605a'; x.fill(); }
    if (teeth) { x.fillStyle = '#fbf8f1'; x.fillRect(mx - 80, my - 60, 160, 12 + (emo === 'grimace' ? 0 : 0) + 60 - 44); }
    x.restore(); pathFn(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  };
  x.lineCap = 'round'; x.lineJoin = 'round';
  if (E.mouth === 'smile') { x.beginPath(); x.moveTo(mx - 50, my - 8); x.quadraticCurveTo(mx, my + 30, mx + 52, my - 10); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); }
  else if (E.mouth === 'grin') inside(() => { x.beginPath(); x.moveTo(mx - 62, my - 14); x.quadraticCurveTo(mx, my - 4, mx + 62, my - 14); x.quadraticCurveTo(mx + 40, my + 50, mx, my + 52); x.quadraticCurveTo(mx - 40, my + 50, mx - 62, my - 14); x.closePath(); });
  else if (E.mouth === 'wobble') { x.beginPath(); x.moveTo(mx - 40, my + 4); for (let i = 1; i <= 8; i++) x.lineTo(mx - 40 + i * 10, my + 4 + (i % 2 ? -7 : 7)); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); }
  else if (E.mouth === 'grimace') inside(() => { x.beginPath(); x.roundRect(mx - 56, my - 18, 112, 40, 14); }, true, false);
  else if (E.mouth === 'pucker') { x.beginPath(); x.ellipse(mx + 6, my + 4, 13, 15, 0, 0, TAU); x.fillStyle = '#4a1716'; x.fill(); x.lineWidth = 9; x.strokeStyle = '#c2645a'; x.stroke(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); }
  else if (E.mouth === 'hmm') { x.beginPath(); x.moveTo(mx - 10, my + 6); x.quadraticCurveTo(mx + 20, my - 2, mx + 46, my - 12); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); }
  else if (E.mouth === 'gape') inside(() => { x.beginPath(); x.ellipse(mx, my + 18, 32, 40, 0, 0, TAU); }, true, false);
  if (E.mouth === 'grimace') { x.beginPath(); for (let i = 1; i < 5; i++) { x.moveTo(mx - 56 + i * 22.4, my - 18); x.lineTo(mx - 56 + i * 22.4, my + 22); } x.moveTo(mx - 56, my + 2); x.lineTo(mx + 56, my + 2); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); }
  // sweat drops
  const sp = [[452, 150, 1], [70, 170, .8], [470, 260, .7]];
  for (let i = 0; i < E.sweat; i++) sweat(x, sp[i][0] + shake, sp[i][1] + (o.drip || 0) * (i + 1) * 6, sp[i][2]);
  // shock lines around the head
  if (emo === 'shock') { x.lineWidth = 6; x.strokeStyle = INK; for (const [a, r] of [[-2.6, 250], [-2.2, 255], [-.95, 255], [-.55, 250]]) { x.beginPath(); x.moveTo(260 + Math.cos(a) * r, 228 + Math.sin(a) * r * .86); x.lineTo(260 + Math.cos(a) * (r + 22), 228 + Math.sin(a) * (r + 22) * .86); x.stroke(); } }
  grain(x, W, H);
  return { W, H, ax: 260, ay: 412 };
}

// hat: capotain with a wide brim. canvas 600 x 300, brim centre at (300, 250)
// felt: fine speckle, a darker side away from the key light, a soft dent in the crown, worn lighter edges
export function felt(x, w, h, seed) {
  const R = mulberry(seed); x.save(); x.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < w * h / 90; i++) { x.fillStyle = R() < .5 ? 'rgba(0,0,0,.18)' : 'rgba(255,240,220,.07)'; x.fillRect(R() * w, R() * h, 1 + R() * 1.6, 1 + R() * 1.6); }
  x.restore();
}
export function drawHat(x) {
  const W = 600, H = 300; begin(x, W, H);
  const crown = cutPoly([[182, 36], [300, 28], [418, 36], [446, 236], [154, 236]], 41, 5, 3);
  card(x, crown, HAT, { lw: 5 });
  x.save(); path(x, crown); x.clip();
  x.fillStyle = 'rgba(0,0,0,.32)'; x.beginPath(); x.moveTo(360, 20); x.lineTo(450, 20); x.lineTo(460, 240); x.lineTo(372, 240); x.fill();   // shaded side
  const g = x.createLinearGradient(0, 30, 0, 90); g.addColorStop(0, 'rgba(255,235,210,.16)'); g.addColorStop(1, 'rgba(255,235,210,0)'); x.fillStyle = g; x.fillRect(150, 28, 300, 62);   // top catches the light
  x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 3; x.beginPath(); x.moveTo(230, 44); x.quadraticCurveTo(300, 70, 372, 44); x.stroke();   // crown dent
  x.strokeStyle = 'rgba(255,240,220,.14)'; x.lineWidth = 2; x.beginPath(); x.moveTo(232, 48); x.quadraticCurveTo(300, 74, 370, 48); x.stroke();
  x.strokeStyle = 'rgba(255,240,220,.14)'; x.lineWidth = 3; for (const hx of [214, 262]) { x.beginPath(); x.moveTo(hx, 70); x.lineTo(hx - 6, 172); x.stroke(); }
  felt(x, W, H, 45); x.restore();
  path(x, crown); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  // band + stitches
  card(x, cutPoly([[160, 174], [440, 174], [444, 214], [156, 214]], 42, 6, 2), '#1b1410', { lw: 4 });
  stitch(x, [[166, 180], [436, 180]], 'rgba(200,170,120,.35)'); stitch(x, [[162, 208], [440, 208]], 'rgba(200,170,120,.35)');
  buckle(x, 300, 194, 58, 44);
  // brim: lighter top edge where the felt is worn, darker underside lip
  const brim = cutPoly([[30, 218], [570, 218], [584, 262], [16, 262]], 43, 9, 3);
  card(x, brim, HAT, { lw: 5 });
  x.save(); path(x, brim); x.clip();
  x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 246, W, 20);
  x.strokeStyle = 'rgba(255,235,210,.22)'; x.lineWidth = 3; x.beginPath(); x.moveTo(36, 223); x.lineTo(564, 223); x.stroke();
  x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(420, 214, 170, 52);
  felt(x, W, H, 46); x.restore();
  path(x, brim); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  grain(x, W, H, .6);
  return { W, H, ax: 300, ay: 250 };
}

// arm: sleeve with folds and elbow wear, turned-back cuff, a bare hand (back of a loose fist; the thumb on the
// body side, so side = +1 for the figure's left arm (screen left), -1 for the right). canvas 160 x 440, shoulder at (80, 30)
export function drawArm(x, seed = 51, side = 1) {
  const W = 160, H = 440; begin(x, W, H);
  const sl = cutPoly([[40, 20], [120, 20], [116, 330], [46, 330]], seed, 5, 3);
  card(x, sl, COAT_D, { lw: 5 });
  x.save(); path(x, sl); x.clip();
  twill(x, W, H, 'rgba(0,0,0,.10)');
  x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(98, 18, 24, 320);                                                     // the sleeve's shaded side (same side as the head's)
  x.fillStyle = 'rgba(255,240,210,.09)'; x.beginPath(); x.ellipse(82, 186, 24, 30, 0, 0, TAU); x.fill();           // worn elbow
  x.restore();
  x.strokeStyle = 'rgba(10,20,14,.5)'; x.lineWidth = 3; for (const fy of [150, 200, 252]) { x.beginPath(); x.moveTo(50, fy); x.quadraticCurveTo(80, fy + 12, 110, fy - 2); x.stroke(); }
  stitch(x, [[62, 30], [64, 290]]);
  // turned-back cuff with a button and buttonhole
  card(x, cutPoly([[34, 286], [126, 286], [124, 340], [36, 340]], seed + 1, 3, 2), '#2b4334', { lw: 4 });
  x.strokeStyle = 'rgba(255,240,210,.18)'; x.lineWidth = 2; x.beginPath(); x.moveTo(40, 292); x.lineTo(120, 292); x.stroke();
  x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(side > 0 ? 44 : 96, 313); x.lineTo(side > 0 ? 62 : 114, 313); x.stroke();
  button(x, side > 0 ? 106 : 54, 313, 6);
  // linen shirt cuff peeking out
  card(x, cutPoly([[46, 336], [116, 336], [114, 350], [48, 350]], seed + 3, 3, 1.5), '#e8e1d0', { lw: 2.5 });
  // hand: back of the fist, knuckles, finger tips curled under, thumb on the body side
  const hx = 80, hy = 384, th = side > 0 ? 1 : -1;
  card(x, cutPoly([[hx + th * 34, hy - 14], [hx + th * 50, hy + 4], [hx + th * 44, hy + 24], [hx + th * 26, hy + 18]], seed + 5, 2, 1.5), SKIN, { lw: 3.5 });   // thumb (behind)
  const palm = cutPoly([[hx - 36, hy - 36], [hx + 36, hy - 36], [hx + 40, hy + 6], [hx + 30, hy + 34], [hx - 30, hy + 34], [hx - 40, hy + 6]], seed + 2, 3, 1.6);
  card(x, palm, SKIN, { lw: 4 });
  x.save(); path(x, palm); x.clip();
  x.fillStyle = 'rgba(160,90,60,.22)'; x.fillRect(hx + 22, hy - 40, 22, 80);                                        // shade on the side away from the key
  x.fillStyle = 'rgba(160,90,60,.16)'; x.fillRect(hx - 44, hy + 14, 88, 24);                                        // curled fingers in shadow
  x.restore();
  x.strokeStyle = 'rgba(110,55,35,.75)'; x.lineWidth = 2.6; x.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const fx = hx - 27 + i * 18 + 9; x.beginPath(); x.moveTo(fx, hy + 12); x.lineTo(fx, hy + 32); x.stroke(); }   // finger splits
  x.beginPath(); x.moveTo(hx - 30, hy + 12); x.quadraticCurveTo(hx, hy + 6, hx + 30, hy + 12); x.stroke();          // knuckle line
  x.fillStyle = 'rgba(255,240,225,.45)'; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(hx - 27 + i * 18, hy + 6, 5, 3, 0, 0, TAU); x.fill(); }   // knuckle highlights
  x.strokeStyle = 'rgba(150,80,55,.35)'; x.lineWidth = 1.6; for (const k of [-10, 6]) { x.beginPath(); x.moveTo(hx + k, hy - 26); x.lineTo(hx + k * 1.4, hy + 2); x.stroke(); }   // tendons
  grain(x, W, H);
  return { W, H, ax: 80, ay: 30 };
}

// lantern (paper card, shown unlit: the light inside is real). Pierced tin cap, ring, riveted frame,
// horn/glass panes with a candle and flame inside. canvas 200 x 320, ring at (100, 20)
export function drawLantern(x) {
  const W = 200, H = 320; begin(x, W, H);
  const TIN = '#2b2520';
  x.beginPath(); x.arc(100, 40, 30, Math.PI, 0); x.lineWidth = 9; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.arc(100, 40, 30, Math.PI * 1.15, Math.PI * 1.6); x.lineWidth = 2.5; x.strokeStyle = 'rgba(255,240,220,.4)'; x.stroke();
  // cone cap with punched vents
  card(x, cutPoly([[70, 46], [130, 46], [160, 96], [40, 96]], 61, 3, 1.5), TIN, { lw: 4 });
  x.fillStyle = '#e9b866'; for (const [vx, vy] of [[86, 62], [100, 60], [114, 62], [72, 80], [86, 78], [100, 77], [114, 78], [128, 80]]) { x.beginPath(); x.arc(vx, vy, 2.6, 0, TAU); x.fill(); }
  x.strokeStyle = 'rgba(255,240,220,.3)'; x.lineWidth = 2; x.beginPath(); x.moveTo(72, 50); x.lineTo(46, 92); x.stroke();
  // panes
  card(x, cutPoly([[54, 96], [146, 96], [140, 250], [60, 250]], 62, 3, 1.5), '#ffd889', { lw: 4 });
  const g = x.createRadialGradient(100, 170, 4, 100, 170, 64); g.addColorStop(0, '#fffbe8'); g.addColorStop(.5, 'rgba(255,220,140,.6)'); g.addColorStop(1, 'rgba(255,190,100,0)');
  x.fillStyle = g; x.fillRect(54, 96, 92, 154);
  // candle + flame
  card(x, cutPoly([[90, 190], [110, 190], [110, 246], [90, 246]], 64, 2, .8), '#f3ead2', { lw: 2.5 });
  x.beginPath(); x.moveTo(92, 192); x.quadraticCurveTo(95, 204, 93, 212); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,240,.9)'; x.stroke();   // wax drip
  x.beginPath(); x.moveTo(100, 150); x.quadraticCurveTo(112, 172, 100, 186); x.quadraticCurveTo(88, 172, 100, 150); x.fillStyle = '#ffb347'; x.fill();
  x.beginPath(); x.moveTo(100, 162); x.quadraticCurveTo(106, 175, 100, 184); x.quadraticCurveTo(94, 175, 100, 162); x.fillStyle = '#fffdf0'; x.fill();
  x.beginPath(); x.moveTo(100, 184); x.lineTo(100, 191); x.lineWidth = 2; x.strokeStyle = INK; x.stroke();
  // pane reflections
  x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(62, 110); x.lineTo(66, 150); x.stroke(); x.beginPath(); x.moveTo(132, 112); x.lineTo(129, 132); x.stroke();
  // frame bars with rivets
  for (const px of [77, 123]) { x.beginPath(); x.moveTo(px, 98); x.lineTo(px + (px < 100 ? 1.5 : -1.5), 248); x.lineWidth = 5; x.strokeStyle = TIN; x.stroke(); }
  card(x, cutPoly([[50, 92], [150, 92], [150, 104], [50, 104]], 65, 3, .8), TIN, { lw: 3 });
  card(x, cutPoly([[44, 250], [156, 250], [162, 290], [38, 290]], 63, 3, 1.5), TIN, { lw: 4 });
  x.fillStyle = '#9a8a70'; for (const rx of [56, 77, 100, 123, 144]) { x.beginPath(); x.arc(rx, 98, 2.4, 0, TAU); x.fill(); x.beginPath(); x.arc(rx, 262, 2.6, 0, TAU); x.fill(); }
  x.strokeStyle = 'rgba(255,240,220,.25)'; x.lineWidth = 2; x.beginPath(); x.moveTo(46, 254); x.lineTo(154, 254); x.stroke();
  grain(x, W, H, .5);
  return { W, H, ax: 100, ay: 20 };
}
