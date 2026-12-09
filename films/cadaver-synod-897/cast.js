// The cast of Rome, 897 (the Cadaver Synod), extended from the 1518 cast: drawn as construction-paper cards (Paper Mystery Cartoon style).
// Every drawing takes a character spec `who`, so one set of functions draws the whole town:
//   who = { kind: 'dress'|'tunic'|'robe'|'jerkin', main, dark, accent, apron, skin, hair, hairStyle, hat,
//           face: { beard, moustache, lashes, wrinkles, freckles, headW, headH }, hose, shoe, seed }
// Canvases use the same logical sizes and anchors as the style's settler, so the rig geometry is shared:
//   body 420x720 (feet at 210,712), head 520x440 (neck 260,412), hat 600x300|520 (brim 300,250),
//   arm 160x440 (shoulder 80,30), leg 130x180 (hip 64,6).
import { mulberry, TAU } from '/core/lib.js';
import { INK, cutEllipse, cutPoly, path, card, grain, stitch, button, buckle, twill, felt, sweat, begin } from './paper.js';

const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
const LINEN = '#efe8d6', LINEN_D = '#d9d0ba';

// ---------- body ----------
export function drawBody(x, who) {
  const W = 420, H = 720; begin(x, W, H);
  const sd = who.seed || 3, main = who.main, dark = who.dark || shade(main, .72);
  const fold = (pts) => { x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 3; x.beginPath(); x.moveTo(pts[0], pts[1]); x.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); x.stroke(); };
  const sideShade = (shape) => { x.save(); path(x, shape); x.clip(); x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.moveTo(262, 40); x.lineTo(420, 40); x.lineTo(420, 720); x.lineTo(278, 720); x.fill(); twill(x, W, H); x.restore(); path(x, shape); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); };
  if (who.kind === 'dress') {
    // skirt (to just above the ankle), pleats, hem band
    const sk = cutPoly([[120, 300], [300, 300], [372, 650], [48, 650]], sd + 1, 6, 3);
    card(x, sk, main, { lw: 5 });
    x.save(); path(x, sk); x.clip();
    for (const fx of [90, 130, 172, 214, 256, 298, 338]) fold([fx * .55 + 95, 310, fx, 480, fx * 1.08 - 18, 650]);
    x.fillStyle = dark; x.fillRect(0, 618, W, 34); stitch(x, [[50, 624], [370, 624]], 'rgba(255,240,210,.5)');
    x.restore(); sideShade(sk);
    // apron
    if (who.apron) {
      const ap = cutPoly([[146, 300], [274, 300], [292, 600], [128, 600]], sd + 2, 4, 2.5);
      card(x, ap, who.apron, { lw: 4 });
      x.save(); path(x, ap); x.clip(); x.strokeStyle = 'rgba(120,100,70,.25)'; x.lineWidth = 2; for (const fx of [170, 210, 250]) { x.beginPath(); x.moveTo(fx, 310); x.lineTo(fx + 4, 600); x.stroke(); } x.restore();
      stitch(x, [[134, 588], [288, 588]], 'rgba(120,100,70,.5)');
    }
    // bodice: laced front
    const bo = cutPoly([[128, 70], [292, 70], [306, 304], [114, 304]], sd + 3, 4, 2);
    card(x, bo, who.accent || dark, { lw: 5 });
    x.save(); path(x, bo); x.clip(); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(262, 60, 60, 260); x.restore();
    card(x, cutPoly([[188, 80], [232, 80], [230, 300], [190, 300]], sd + 4, 3, 1), LINEN_D, { lw: 3 });
    x.strokeStyle = '#3a2a1a'; x.lineWidth = 2.6; for (let i = 0; i < 7; i++) { const y = 100 + i * 28; x.beginPath(); x.moveTo(184, y); x.lineTo(236, y + 22); x.moveTo(236, y); x.lineTo(184, y + 22); x.stroke(); }
    for (let i = 0; i < 8; i++) for (const ex of [182, 238]) { x.beginPath(); x.arc(ex, 100 + i * 28, 3, 0, TAU); x.fillStyle = '#c9a35a'; x.fill(); }
    // chemise partlet (white collar over the shoulders)
    card(x, cutPoly([[110, 50], [310, 50], [300, 104], [210, 128], [120, 104]], sd + 5, 4, 2), LINEN, { lw: 4 });
    x.strokeStyle = 'rgba(150,130,100,.5)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(126 + i * 21, 56); x.lineTo(130 + i * 20, 98); x.stroke(); }
  } else if (who.kind === 'robe') {
    // physician: long dark robe, fur-trimmed front, white falling collar, a purse at the belt
    const rb = cutPoly([[128, 64], [292, 64], [330, 330], [364, 684], [56, 684], [90, 330]], sd + 1, 6, 3);
    card(x, rb, main, { lw: 5 });
    x.save(); path(x, rb); x.clip();
    for (const fx of [110, 160, 262, 316]) fold([fx, 360, fx - 6, 520, fx - 12, 684]);
    x.restore(); sideShade(rb);
    for (const s of [-1, 1]) {   // fur facings
      const fr = cutPoly([[210 + s * 6, 70], [210 + s * 52, 70], [210 + s * 70, 684], [210 + s * 12, 684]], sd + 2 + s, 6, 4);
      card(x, fr, '#6b4a32', { lw: 3.5 });
      x.save(); path(x, fr); x.clip(); const R = mulberry(sd + 9 + s); x.strokeStyle = 'rgba(40,25,15,.45)'; x.lineWidth = 1.6;
      for (let i = 0; i < 260; i++) { const px = 210 + s * (8 + R() * 60), py = 70 + R() * 614; x.beginPath(); x.moveTo(px, py); x.lineTo(px + R() * 4 - 2, py + 6 + R() * 6); x.stroke(); }
      x.restore();
    }
    card(x, cutPoly([[110, 296], [310, 296], [312, 322], [108, 322]], sd + 6, 4, 1.2), '#1d1712', { lw: 3 });
    card(x, cutPoly([[300, 320], [344, 318], [348, 380], [302, 384]], sd + 7, 2, 1.5), '#5a3b26', { lw: 3 });
    card(x, cutPoly([[120, 50], [210, 64], [196, 132], [104, 110]], sd + 4, 3, 2), LINEN, { lw: 4 });
    card(x, cutPoly([[300, 50], [210, 64], [224, 132], [316, 110]], sd + 5, 3, 2), LINEN, { lw: 4 });
  } else if (who.kind === 'vestment' || who.kind === 'dalmatic' || who.kind === 'habit') {
    const k = who.kind, main = who.main, acc = who.accent || '#d9a93a';
    if (k !== 'habit') {   // white alb to the floor under everything
      const al = cutPoly([[132, 64], [288, 64], [330, 360], [350, 690], [70, 690], [90, 360]], sd + 11, 6, 2.5);
      card(x, al, who.alb || LINEN, { lw: 5 });
      x.save(); path(x, al); x.clip(); for (const fx of [110, 150, 270, 312]) fold([fx, 470, fx - 4, 580, fx - 8, 690]); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(268, 40, 160, 700); x.restore();
      path(x, al); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    }
    if (k === 'vestment') {
      // bell chasuble from the shoulders to the shins, gold orphrey column, pallium (white Y band with black crosses)
      const ch = cutPoly([[150, 56], [270, 56], [330, 160], [372, 380], [380, 560], [210, 590], [40, 560], [48, 380], [90, 160]], sd + 1, 8, 3);
      card(x, ch, main, { lw: 5 });
      x.save(); path(x, ch); x.clip();
      for (const fx of [96, 140, 280, 324]) fold([fx, 220, fx - 10, 400, fx - 20, 570]);
      x.fillStyle = acc; x.fillRect(190, 40, 40, 560); x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(190, 40, 40, 560);
      const R = mulberry(sd + 2); for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(210, 150 + i * 50, 7, 0, TAU); x.fillStyle = i % 2 ? '#b3261e' : '#2f6a8a'; x.fill(); x.lineWidth = 2; x.stroke(); }
      if (who.dusty) { for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${200 + R() * 40 | 0},${200 + R() * 30 | 0},${170 + R() * 30 | 0},${.12 + R() * .2})`; x.beginPath(); x.ellipse(40 + R() * 340, 60 + R() * 520, 6 + R() * 20, 4 + R() * 10, R() * 3, 0, TAU); x.fill(); }
        x.strokeStyle = 'rgba(40,30,20,.55)'; x.lineWidth = 2.5; for (const [a, b2] of [[120, 470], [300, 420], [250, 540]]) { x.beginPath(); x.moveTo(a, b2); x.lineTo(a + 14, b2 + 22); x.lineTo(a + 4, b2 + 34); x.lineTo(a + 18, b2 + 52); x.stroke(); } }
      x.restore(); sideShade(ch);
      const pa = cutPoly([[112, 70], [168, 60], [210, 150], [252, 60], [308, 70], [234, 186], [234, 470], [186, 470], [186, 186]], sd + 3, 4, 1.5);
      card(x, pa, who.dusty ? '#d8d2bc' : '#f6f2e6', { lw: 4 });
      x.strokeStyle = '#1a1412'; x.lineWidth = 7; x.lineCap = 'butt';
      for (const [cx, cy] of [[146, 92], [274, 92], [210, 260], [210, 400]]) { x.beginPath(); x.moveTo(cx - 13, cy); x.lineTo(cx + 13, cy); x.moveTo(cx, cy - 13); x.lineTo(cx, cy + 13); x.stroke(); }
      card(x, cutPoly([[150, 46], [270, 46], [262, 82], [210, 96], [158, 82]], sd + 5, 3, 1.5), who.amice || LINEN, { lw: 4 });
    } else if (k === 'dalmatic') {
      // deacon: wide knee-length dalmatic with two red clavi
      const dl = cutPoly([[134, 62], [286, 62], [330, 280], [350, 520], [70, 520], [90, 280]], sd + 1, 6, 3);
      card(x, dl, main, { lw: 5 });
      x.save(); path(x, dl); x.clip(); for (const fx of [120, 300]) fold([fx, 300, fx - 6, 420, fx - 10, 520]);
      x.fillStyle = acc; for (const cx of [150, 254]) { x.fillRect(cx, 50, 18, 480); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2; x.strokeRect(cx, 50, 18, 480); }
      x.restore(); sideShade(dl); stitch(x, [[78, 506], [342, 506]]);
      card(x, cutPoly([[160, 50], [260, 50], [250, 86], [210, 100], [170, 86]], sd + 5, 3, 1.5), LINEN, { lw: 4 });
    } else {
      // monk's habit: coarse brown robe to the ankles, rope belt with a knotted end, cowl behind the neck
      card(x, cutPoly([[96, 30], [324, 30], [312, 118], [210, 140], [108, 118]], sd + 7, 4, 3), shade(main, .8), { lw: 4 });
      const hb = cutPoly([[132, 64], [288, 64], [322, 300], [348, 690], [72, 690], [98, 300]], sd + 1, 6, 3);
      card(x, hb, main, { lw: 5 });
      x.save(); path(x, hb); x.clip(); for (const fx of [114, 166, 258, 306]) fold([fx, 330, fx - 4, 510, fx - 8, 690]); x.restore(); sideShade(hb);
      card(x, cutPoly([[100, 296], [320, 296], [322, 316], [98, 316]], sd + 6, 6, 2), '#d8c08a', { lw: 3 });
      card(x, cutPoly([[240, 308], [256, 308], [262, 520], [246, 520]], sd + 8, 4, 2), '#d8c08a', { lw: 3 });
      for (const ky of [400, 470]) card(x, cutEllipse(254, ky, 13, 10, sd + ky, 10, .1), '#c8ac78', { lw: 3 });
      card(x, cutPoly([[150, 56], [270, 56], [250, 104], [210, 118], [170, 104]], sd + 5, 3, 2), shade(main, .85), { lw: 4 });
    }
  } else {
    // tunic (townsman, knee length) or jerkin (musician, short, with slashes and puffed breeches)
    const short = who.kind === 'jerkin', hem = short ? 470 : 590;
    if (short) {
      const br = cutPoly([[96, 440], [324, 440], [338, 560], [82, 560]], sd + 8, 5, 3);
      card(x, br, who.accent || dark, { lw: 4 });
      x.save(); path(x, br); x.clip(); x.fillStyle = who.slash || '#e8c45a'; for (const fx of [120, 170, 230, 280]) { x.beginPath(); x.ellipse(fx, 500, 9, 46, 0, 0, TAU); x.fill(); } x.restore();
    }
    const tu = cutPoly([[130, 66], [290, 66], [322, 300], [344, hem], [76, hem], [98, 300]], sd + 1, 6, 3);
    card(x, tu, main, { lw: 5 });
    x.save(); path(x, tu); x.clip();
    for (const fx of [116, 166, 258, 306]) fold([fx, 330, fx - 4, (330 + hem) / 2, fx - 8, hem]);
    if (short) { x.fillStyle = who.slash || '#e8c45a'; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(150 + i * 30, 180, 6, 34, 0, 0, TAU); x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke(); } }
    x.restore(); sideShade(tu);
    stitch(x, [[84, hem - 12], [336, hem - 12]]);
    x.beginPath(); x.moveTo(210, 72); x.lineTo(212, 300); x.lineWidth = 3.5; x.strokeStyle = INK; x.stroke();
    for (let i = 0; i < 4; i++) button(x, 226, 110 + i * 46, 7);
    card(x, cutPoly([[100, 290], [320, 290], [322, 318], [98, 318]], sd + 6, 5, 1.5), '#2a211a', { lw: 3 });
    buckle(x, 210, 304, 30, 26);
    if (who.apron) {   // baker's apron, dusted with flour
      const ap = cutPoly([[132, 250], [288, 250], [300, hem + 10], [120, hem + 10]], sd + 2, 4, 2.5);
      card(x, ap, who.apron, { lw: 4 });
      x.save(); path(x, ap); x.clip(); const R = mulberry(sd + 3);
      for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,250,.45)'; x.beginPath(); x.ellipse(130 + R() * 170, 260 + R() * 300, 4 + R() * 14, 3 + R() * 8, R() * 3, 0, TAU); x.fill(); }
      x.strokeStyle = 'rgba(120,100,70,.25)'; x.lineWidth = 2; for (const fx of [170, 210, 250]) { x.beginPath(); x.moveTo(fx, 262); x.lineTo(fx + 4, hem); x.stroke(); }
      x.restore();
      card(x, cutPoly([[190, 66], [204, 66], [214, 252], [200, 252]], sd + 4, 2, 1), who.apron, { lw: 2.5 });
    }
    // shirt collar
    card(x, cutPoly([[150, 50], [270, 50], [256, 96], [210, 110], [164, 96]], sd + 5, 3, 2), LINEN, { lw: 4 });
    if (who.scarf) card(x, cutPoly([[236, 92], [270, 88], [276, 200], [244, 196]], sd + 10, 3, 2), who.scarf, { lw: 3.5 });
  }
  grain(x, W, H);
  return { W, H, ax: 210, ay: 712 };
}

// ---------- leg: hose or stocking and a wide "cow-mouth" shoe of the 1510s ----------
export function drawLeg(x, side, who) {
  const W = 130, H = 180; begin(x, W, H);
  const sd = (who.seed || 3) * 7 + side, hose = who.hose || '#7a6a58', shoe = who.shoe || '#2e241c';
  const lg = cutPoly([[44, 0], [86, 0], [84, 140], [46, 140]], sd, 3, 1.4);
  card(x, lg, hose, { lw: 3 });
  x.save(); path(x, lg); x.clip(); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(side ? 70 : 44, 0, 16, 140);
  x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 1.2; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(48 + i * 6, 0); x.lineTo(49 + i * 6, 140); x.stroke(); }
  x.restore();
  if (who.garter) { card(x, cutPoly([[42, 64], [88, 64], [88, 74], [42, 74]], sd + 3, 2, .8), who.garter, { lw: 2 }); }
  // the shoe: very broad blunt toe, slashed vamp, strap
  x.save(); x.translate(0, -4);
  const sh = cutPoly([[30, 134], [100, 134], [122, 150], [120, 172], [10, 172], [8, 150]], sd + 5, 3, 1.5);
  card(x, sh, shoe, { lw: 3.5 });
  x.save(); path(x, sh); x.clip();
  const g = x.createLinearGradient(0, 134, 0, 172); g.addColorStop(0, 'rgba(255,240,220,.18)'); g.addColorStop(.6, 'rgba(255,240,220,0)'); x.fillStyle = g; x.fillRect(0, 134, W, 40);
  x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 2.4; for (const fx of [40, 56, 72, 88]) { x.beginPath(); x.moveTo(fx, 144); x.lineTo(fx + 2, 164); x.stroke(); }   // slashes
  x.fillStyle = 'rgba(255,245,230,.2)'; x.beginPath(); x.ellipse(side ? 84 : 46, 156, 16, 4, 0, 0, TAU); x.fill();
  x.restore();
  card(x, cutPoly([[30, 140], [100, 140], [100, 147], [30, 147]], sd + 7, 3, .8), shade(shoe, .7), { lw: 2 });
  card(x, cutPoly([[8, 168], [122, 168], [122, 176], [8, 176]], sd + 9, 4, .8), '#120f0c', { lw: 2.5, rim: false });
  x.restore();
  grain(x, W, H);
  return { W, H, ax: 64, ay: 6 };
}

// ---------- arm ----------
export function drawArm(x, side, who) {
  const W = 160, H = 440; begin(x, W, H);
  const sd = (who.seed || 3) * 11 + (side > 0 ? 1 : 2), main = who.sleeve || (who.kind === 'dress' ? (who.accent || who.main) : who.main);
  const robe = ['robe', 'vestment', 'dalmatic', 'habit'].includes(who.kind), dress = who.kind === 'dress';
  const sl = robe ? cutPoly([[34, 20], [126, 20], [138, 330], [26, 330]], sd, 5, 3) : cutPoly([[40, 20], [120, 20], [116, 330], [46, 330]], sd, 5, 3);
  card(x, sl, main, { lw: 5 });
  x.save(); path(x, sl); x.clip(); twill(x, W, H, 'rgba(0,0,0,.10)'); x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(98, 18, 40, 320);
  if (who.kind === 'jerkin') { x.fillStyle = who.slash || '#e8c45a'; for (const yy of [80, 160, 240]) for (const xx of [62, 82, 102]) { x.beginPath(); x.ellipse(xx, yy, 5, 24, 0, 0, TAU); x.fill(); } }
  x.restore();
  x.strokeStyle = 'rgba(10,10,10,.4)'; x.lineWidth = 3; for (const fy of [150, 200, 252]) { x.beginPath(); x.moveTo(50, fy); x.quadraticCurveTo(80, fy + 12, 110, fy - 2); x.stroke(); }
  if (robe) card(x, cutPoly([[24, 296], [140, 296], [142, 340], [22, 340]], sd + 1, 4, 3), who.cuff || '#6b4a32', { lw: 4 });
  else if (dress) { card(x, cutPoly([[38, 300], [122, 300], [130, 352], [30, 352]], sd + 1, 4, 3), LINEN, { lw: 3.5 }); x.strokeStyle = 'rgba(150,130,100,.5)'; x.lineWidth = 1.6; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(40 + i * 12, 304); x.lineTo(36 + i * 13, 350); x.stroke(); } }
  else { card(x, cutPoly([[36, 290], [124, 290], [122, 338], [38, 338]], sd + 1, 3, 2), who.dark || shade(main, .75), { lw: 4 }); card(x, cutPoly([[46, 334], [116, 334], [114, 350], [48, 350]], sd + 3, 3, 1.5), LINEN, { lw: 2.5 }); }
  // hand (back of a loose fist, thumb on the body side)
  const hx = 80, hy = 384, th = side > 0 ? 1 : -1, SK = who.skin || '#f2d0ae';
  card(x, cutPoly([[hx + th * 34, hy - 14], [hx + th * 50, hy + 4], [hx + th * 44, hy + 24], [hx + th * 26, hy + 18]], sd + 5, 2, 1.5), SK, { lw: 3.5 });
  const palm = cutPoly([[hx - 36, hy - 36], [hx + 36, hy - 36], [hx + 40, hy + 6], [hx + 30, hy + 34], [hx - 30, hy + 34], [hx - 40, hy + 6]], sd + 2, 3, 1.6);
  card(x, palm, SK, { lw: 4 });
  x.save(); path(x, palm); x.clip(); x.fillStyle = 'rgba(160,90,60,.22)'; x.fillRect(hx + 22, hy - 40, 22, 80); x.fillStyle = 'rgba(160,90,60,.16)'; x.fillRect(hx - 44, hy + 14, 88, 24); x.restore();
  x.strokeStyle = 'rgba(110,55,35,.75)'; x.lineWidth = 2.6; x.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const fx = hx - 18 + i * 18; x.beginPath(); x.moveTo(fx, hy + 12); x.lineTo(fx, hy + 32); x.stroke(); }
  x.beginPath(); x.moveTo(hx - 30, hy + 12); x.quadraticCurveTo(hx, hy + 6, hx + 30, hy + 12); x.stroke();
  x.fillStyle = 'rgba(255,240,225,.45)'; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(hx - 27 + i * 18, hy + 6, 5, 3, 0, 0, TAU); x.fill(); }
  grain(x, W, H);
  return { W, H, ax: 80, ay: 30 };
}

// ---------- hats ----------
export const hatH = who => who.hat === 'coif' ? 520 : 300;
export function drawHat(x, who) {
  const W = 600, H = hatH(who); begin(x, W, H);
  const sd = (who.seed || 3) * 13;
  if (who.hat === 'coif') {
    // linen cap: dome over the crown, a turned-back edge over the forehead, lappets down past the ears
    for (const s of [-1, 1]) {
      const lp = cutPoly([[300 + s * 236, 250], [300 + s * 262, 260], [300 + s * 250, 470], [300 + s * 206, 470], [300 + s * 200, 280]], sd + s, 3, 2);
      card(x, lp, LINEN, { lw: 4 });
      x.save(); path(x, lp); x.clip(); x.fillStyle = 'rgba(120,100,80,.18)'; x.fillRect(300 + (s > 0 ? 226 : -260), 250, 34, 230); x.restore();
    }
    const dome = [], N = 26;
    for (let i = 0; i <= N; i++) { const a = Math.PI + i / N * Math.PI; dome.push([300 + Math.cos(a) * 262, 286 + Math.sin(a) * 118]); }
    dome.push([520, 290], [300, 272], [80, 290]);
    const d = cutPoly(dome, sd + 3, 1, 2.2);
    card(x, d, LINEN, { lw: 5 });
    x.save(); path(x, d); x.clip();
    x.strokeStyle = 'rgba(140,120,90,.35)'; x.lineWidth = 2.2; for (let i = 0; i < 9; i++) { const a = Math.PI * (1.12 + i * .095); x.beginPath(); x.moveTo(300, 250); x.quadraticCurveTo(300 + Math.cos(a) * 140, 250 + Math.sin(a) * 90, 300 + Math.cos(a) * 250, 286 + Math.sin(a) * 110); x.stroke(); }
    x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.ellipse(470, 230, 70, 80, 0, 0, TAU); x.fill();
    x.restore();
    card(x, cutPoly([[78, 270], [300, 252], [522, 270], [524, 296], [300, 280], [76, 296]], sd + 4, 6, 1.5), LINEN_D, { lw: 4 });
  } else if (who.hat === 'doctor') {
    // academic biretta of a doctor of medicine: soft square cap, three stiff ridges on top, a tuft, a scarlet lining showing at the rim
    const col = who.hatCol || '#1d1814';
    for (const [x0, x1, top] of [[196, 262, 96], [266, 334, 78], [338, 404, 96]]) {
      const rd = cutPoly([[x0, 168], [x0 + 6, top + 10], [(x0 + x1) / 2, top], [x1 - 6, top + 10], [x1, 168]], sd + x0, 3, 1.5);
      card(x, rd, col, { lw: 4 });
      x.save(); path(x, rd); x.clip(); x.fillStyle = 'rgba(255,240,220,.12)'; x.fillRect(x0, top, 14, 90); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(x1 - 16, top, 16, 90); x.restore();
    }
    const tf = cutEllipse(300, 76, 20, 16, sd + 9, 14, .1); card(x, tf, '#7a1a14', { lw: 3.5 });
    const cr = cutPoly([[170, 160], [430, 160], [446, 238], [154, 238]], sd + 1, 6, 2);
    card(x, cr, col, { lw: 5 });
    x.save(); path(x, cr); x.clip(); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(370, 150, 90, 100); x.fillStyle = 'rgba(255,240,220,.1)'; x.fillRect(160, 160, 300, 14); felt(x, W, H, sd); x.restore();
    path(x, cr); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    card(x, cutPoly([[150, 232], [450, 232], [452, 258], [148, 258]], sd + 3, 6, 1.2), '#8a1e18', { lw: 4 });
  } else if (who.hat === 'camelaucum') {
    // the papal camelaucum of the 800s: tall white cone with a rounded tip, a jewelled gold band at the rim
    const cn = cutPoly([[176, 246], [206, 140], [250, 60], [300, 26], [350, 60], [394, 140], [424, 246]], sd + 1, 4, 2);
    card(x, cn, who.hatCol || '#f4efe2', { lw: 5 });
    x.save(); path(x, cn); x.clip(); x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.moveTo(330, 20); x.lineTo(440, 250); x.lineTo(360, 250); x.fill();
    x.strokeStyle = 'rgba(140,120,90,.3)'; x.lineWidth = 2.5; for (const fx of [240, 300, 360]) { x.beginPath(); x.moveTo(300, 40); x.lineTo(fx, 240); x.stroke(); } felt(x, W, H, sd);
    if (who.cobweb) { x.strokeStyle = 'rgba(250,250,250,.7)'; x.lineWidth = 1.6; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(206, 140); x.lineTo(206 + Math.cos(i * .5 - .2) * 110, 140 + Math.sin(i * .5 - .2) * 110); x.stroke(); } for (const r of [30, 60, 90]) { x.beginPath(); x.arc(206, 140, r, -.2, 2.3); x.stroke(); } }
    x.restore();
    card(x, cutEllipse(300, 26, 16, 14, sd + 4, 12, .1), '#d9a93a', { lw: 3.5 });
    card(x, cutPoly([[166, 216], [434, 216], [440, 262], [160, 262]], sd + 3, 6, 1.5), who.dusty ? '#a88a3a' : '#d9a93a', { lw: 4 });
    for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(196 + i * 42, 239, 9, 0, TAU); x.fillStyle = i % 2 ? '#b3261e' : '#2f8a5a'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = INK; x.stroke(); }
  } else if (who.hat === 'flatcap' || who.hat === 'feather') {
    if (who.hat === 'feather') { const fp = cutPoly([[380, 200], [470, 60], [500, 50], [420, 200]], sd + 5, 3, 3); card(x, fp, '#c0392b', { lw: 3.5 }); x.strokeStyle = 'rgba(80,10,10,.6)'; x.lineWidth = 2; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(410 + i * 10, 190 - i * 18); x.lineTo(440 + i * 10, 186 - i * 18); x.stroke(); } }
    const cp = cutEllipse(300, 210, 250, 58, sd + 1, 30, .02);
    card(x, cp, who.hatCol || '#3a3048', { lw: 5 });
    x.save(); path(x, cp); x.clip(); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, 222, W, 60); x.fillStyle = 'rgba(255,240,220,.12)'; x.beginPath(); x.ellipse(250, 186, 150, 22, 0, 0, TAU); x.fill(); felt(x, W, H, sd); x.restore();
    path(x, cp); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    card(x, cutPoly([[110, 232], [490, 232], [494, 262], [106, 262]], sd + 2, 6, 1.5), shade(who.hatCol || '#3a3048', .7), { lw: 4 });
  }
  grain(x, W, H, .6);
  return { W, H, ax: 300, ay: 250 };
}

// ---------- head and face ----------
const EMO = {
  proud:    { eye: 1.0, pup: 11, brow: -.3, lidT: .25, lidB: .15, mouth: 'smile', blush: .35, sweat: 0 },
  happy:    { eye: 1.0, pup: 12, brow: -.6, lidT: 0, lidB: .3, mouth: 'grin', blush: .5, sweat: 0 },
  giddy:    { eye: 1.05, pup: 12, brow: -.7, lidT: 0, lidB: .35, mouth: 'tongue', blush: .6, sweat: 0 },
  curious:  { eye: 1.08, pup: 10, brow: .35, lidT: 0, lidB: 0, mouth: 'hmm', blush: .25, sweat: 0 },
  puzzled:  { eye: 1.05, pup: 10, brow: .6, lidT: .1, lidB: 0, mouth: 'wobble', blush: .3, sweat: 0, browTilt: 1 },
  worried:  { eye: 1.05, pup: 9, brow: 1, lidT: .1, lidB: 0, mouth: 'wobble', blush: .2, sweat: 1 },
  scared:   { eye: 1.15, pup: 7, brow: 1.3, lidT: 0, lidB: 0, mouth: 'grimace', blush: .1, sweat: 2 },
  shock:    { eye: 1.3, pup: 5, brow: 1.8, lidT: 0, lidB: 0, mouth: 'gape', blush: 0, sweat: 3 },
  dazed:    { eye: 1.0, pup: 6, brow: .5, lidT: .38, lidB: .12, mouth: 'o', blush: .15, sweat: 1, spiral: 0 },
  exhausted:{ eye: 1.0, pup: 8, brow: .9, lidT: .5, lidB: .18, mouth: 'pant', blush: .55, sweat: 3 },
  idea:     { eye: 1.15, pup: 9, brow: -.9, lidT: 0, lidB: .1, mouth: 'grin', blush: .4, sweat: 0 },
  deadpan:  { eye: 1.0, pup: 8, brow: 0, lidT: .45, lidB: .2, mouth: 'flat', blush: .1, sweat: 1 },
  smug:     { eye: 1.0, pup: 10, brow: -.4, lidT: .4, lidB: .1, mouth: 'smile', blush: .3, sweat: 0 },
  sad:      { eye: 1.0, pup: 9, brow: 1.2, lidT: .3, lidB: 0, mouth: 'frown', blush: .1, sweat: 0 },
  angry:    { eye: 1.0, pup: 8, brow: 0, angry: 1, lidT: .2, lidB: .1, mouth: 'shout', blush: .9, sweat: 0 },
  fume:     { eye: 1.0, pup: 8, brow: 0, angry: 1, lidT: .25, lidB: .1, mouth: 'grimace', blush: .9, sweat: 0 },
  dead:     { eye: 1.0, pup: 8, brow: .3, lidT: 0, lidB: 0, mouth: 'slack', blush: 0, sweat: 0, dead: 1 },
  calm:     { eye: 1.0, pup: 10, brow: 0, lidT: .3, lidB: .1, mouth: 'flat', blush: .25, sweat: 0 },
};
export const EMOTIONS = Object.keys(EMO);
export function drawHead(x, who, o = {}) {
  const W = 520, H = 440; begin(x, W, H);
  const F = who.face || {}, SK = who.skin || '#f2d0ae', SKD = shade(SK, .88), HAIR = who.hair || '#5b3b22';
  const emo = o.emo || 'calm', look = o.look || [0, 0], k = o.k || 0, E = EMO[emo];
  const shake = (emo === 'scared' || emo === 'shock') ? Math.sin(k * 7.3) * 2.5 : 0;
  const rx = 230 * (F.headW || 1), ry = 196 * (F.headH || 1), cy = 228 + (196 - ry) * .5;
  const sdd = (who.seed || 3) * 17;
  // hair behind the head (long hair, bun)
  if (who.hairStyle === 'long') card(x, cutPoly([[260 - rx * .95, 150], [260, 20], [260 + rx * .95, 150], [260 + rx * 1.02, 400], [260 - rx * 1.02, 400]], sdd + 1, 4, 4), HAIR, { lw: 4 });
  // ears
  if (who.hat !== 'coif') for (const s of [-1, 1]) { card(x, cutEllipse(260 + s * (rx - 8), 250, 34, 46, sdd + 70 + s, 16, .03), SK, { lw: 4 }); x.beginPath(); x.arc(260 + s * (rx - 8), 252, 16, s > 0 ? -1.2 : 1.9, s > 0 ? 1.2 : 4.4); x.lineWidth = 3; x.strokeStyle = 'rgba(120,60,40,.6)'; x.stroke(); }
  // side hair
  if (who.hairStyle !== 'none' && who.hat !== 'coif') for (const s of [-1, 1]) {
    const lo = who.hairStyle === 'bald' || who.hairStyle === 'tonsure' ? 40 : 0;
    const tf = cutPoly([[260 + s * (rx * .65), 70 + lo], [260 + s * (rx + 6), 120 + lo], [260 + s * (rx - 16), 176 + lo], [260 + s * (rx + 2), 200 + lo], [260 + s * (rx - 40), 196 + lo], [260 + s * (rx * .52), 100 + lo]], sdd + 80 + s, 2, 3);
    card(x, tf, HAIR, { lw: 4 });
    x.save(); path(x, tf); x.clip(); x.lineCap = 'round';
    for (let i = 0; i < 7; i++) { x.strokeStyle = i % 2 ? 'rgba(255,230,190,.28)' : 'rgba(0,0,0,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(260 + s * (rx * .6 + i * 10), 78 + lo + i * 4); x.quadraticCurveTo(260 + s * (rx * .85 + i * 4), 120 + lo + i * 6, 260 + s * (rx * .9 + i * 3), 186 + lo + i * 2); x.stroke(); }
    x.restore();
  }
  // head
  const head = cutEllipse(260 + shake, cy, rx, ry, sdd + 21, 40, .01);
  card(x, head, emo === 'shock' ? shade(SK, 1.03) : SK, { lw: 5 });
  x.save(); path(x, head); x.clip();
  x.fillStyle = SKD; x.globalAlpha = .55; x.beginPath(); x.ellipse(260 + rx * .9 + shake, 240, 90, 230, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
  if (who.hairStyle === 'long' || who.hairStyle === 'fringe') { card(x, cutPoly([[260 - rx, 40], [260 + rx, 40], [260 + rx * .9, 120], [260 + rx * .3, 96], [260, 118], [260 - rx * .4, 92], [260 - rx * .9, 124]], sdd + 2, 3, 3), HAIR, { lw: 4 }); }
  if (who.hairStyle === 'tonsure') { const top = [], bot = []; for (let i = 0; i <= 16; i++) { const an = Math.PI + i / 16 * Math.PI, px = 260 + Math.cos(an) * rx * 1.06, py = cy - 30 + Math.sin(an) * ry * .62; top.push([px, py]); bot.push([px, py + 30 + (i % 2 ? 14 : 0)]); } card(x, cutPoly([...top, ...bot.reverse()], sdd + 9, 1, 1.5), HAIR, { lw: 4 }); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(214, cy - ry * .78, 46, 12, -.25, 0, TAU); x.fill(); }
  if (F.corpse) { x.fillStyle = 'rgba(90,110,80,.22)'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(70,60,70,.45)'; x.lineWidth = 3; for (const [a, b] of [[150, 120], [372, 150], [330, 380]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a + 18, b + 14); x.lineTo(a + 8, b + 30); x.stroke(); } }
  if (F.stubble) { const RR = mulberry(5); x.fillStyle = 'rgba(70,45,30,.45)'; for (let i = 0; i < 70; i++) { const a = .35 + RR() * 2.45, r = 150 + RR() * 30; x.beginPath(); x.arc(260 + shake + Math.cos(a) * r * 1.05, 236 + Math.sin(a) * r * .95, 2, 0, TAU); x.fill(); } }
  if (F.wrinkles) { x.strokeStyle = 'rgba(120,70,50,.5)'; x.lineWidth = 2.5; for (const yy of [92, 108]) { x.beginPath(); x.moveTo(190, yy); x.quadraticCurveTo(260, yy - 8, 330, yy); x.stroke(); } for (const s of [-1, 1]) for (const a of [-.3, 0, .3]) { x.beginPath(); x.moveTo(260 + s * 108, 214 + a * 30); x.lineTo(260 + s * 128, 210 + a * 44); x.stroke(); } }
  if (F.beard) { const bd = cutPoly([[260 - rx * .8, 268], [260 - rx * .62, 380], [260 - rx * .3, 424], [260, 438], [260 + rx * .3, 424], [260 + rx * .62, 380], [260 + rx * .8, 268], [260 + rx * .66, 300], [260 + rx * .34, 376], [260, 404], [260 - rx * .34, 376], [260 - rx * .66, 300]], sdd + 3, 3, 2.5); card(x, bd, HAIR, { lw: 4 }); x.save(); path(x, bd); x.clip(); x.strokeStyle = 'rgba(255,230,190,.25)'; x.lineWidth = 2; for (let i = 0; i < 16; i++) { const px = 260 - rx * .7 + i * rx * .09; x.beginPath(); x.moveTo(px, 300); x.lineTo(px + 3, 380); x.stroke(); } x.restore(); }
  x.restore(); path(x, head); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  // blush + freckles
  if (E.blush) { x.fillStyle = `rgba(220,100,90,${E.blush * (F.lashes ? 1.25 : 1)})`; for (const cx of [116, 404]) { x.beginPath(); x.ellipse(cx + shake, 304, 38, 22, 0, 0, TAU); x.fill(); } }
  if (F.freckles) { x.fillStyle = 'rgba(150,80,50,.55)'; for (const [fx, fy] of [[100, 286], [118, 296], [134, 284], [386, 286], [404, 298], [420, 284]]) { x.beginPath(); x.arc(fx + shake, fy, 3.2, 0, TAU); x.fill(); } }
  // eyes
  const blink = E.dead ? 1 : (o.blink || 0);
  if (F.corpse || E.dead) for (const ex of [212, 308]) { const g = x.createRadialGradient(ex + shake, 218, 10, ex + shake, 218, 72); g.addColorStop(0, 'rgba(60,40,70,.5)'); g.addColorStop(1, 'rgba(60,40,70,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(ex + shake, 218, 72, 72, 0, 0, TAU); x.fill(); }
  for (const [ex0, s] of [[212, -1], [308, 1]]) {
    const ex = ex0 + shake, erx = 50 * E.eye, ery = 60 * E.eye * (1 - blink * .92);
    const e = cutEllipse(ex, 214, erx, Math.max(4, ery), 30 + s, 26, .012);
    if (!E.dead) card(x, e, '#fbf8f1', { lw: 4, rim: false });
    if (blink < .8) {
      x.save(); path(x, e); x.clip();
      const lg = x.createLinearGradient(0, 214 - ery, 0, 214 - ery + 26); lg.addColorStop(0, 'rgba(90,70,80,.32)'); lg.addColorStop(1, 'rgba(90,70,80,0)'); x.fillStyle = lg; x.fillRect(ex - 70, 214 - ery, 140, 26);
      const px = ex + look[0] * 20 - s * 4, py = 222 + look[1] * 18, ir = E.pup * 1.55 + 4;
      x.beginPath(); x.arc(px, py, ir, 0, TAU); x.fillStyle = F.iris || '#6b4a2c'; x.fill();
      x.beginPath(); x.arc(px, py + ir * .25, ir * .7, 0, Math.PI); x.fillStyle = 'rgba(255,255,255,.22)'; x.fill();
      x.beginPath(); x.arc(px, py, ir, 0, TAU); x.lineWidth = 2.2; x.strokeStyle = '#2a1a10'; x.stroke();
      x.beginPath(); x.arc(px, py, E.pup, 0, TAU); x.fillStyle = INK; x.fill();
      x.beginPath(); x.arc(px - ir * .38, py - ir * .42, Math.max(2.2, ir * .26), 0, TAU); x.fillStyle = '#fff'; x.fill();
      x.beginPath(); x.arc(px + ir * .4, py + ir * .38, Math.max(1.2, ir * .12), 0, TAU); x.fillStyle = 'rgba(255,255,255,.7)'; x.fill();
      x.fillStyle = SK; if (E.lidT) x.fillRect(ex - 70, 214 - ery - 4, 140, ery * 2 * E.lidT + 4); if (E.lidB) x.fillRect(ex - 70, 214 + ery - ery * 2 * E.lidB, 140, ery * 2 * E.lidB + 4);
      x.lineWidth = 5; x.strokeStyle = INK;
      if (E.lidT) { x.beginPath(); x.moveTo(ex - erx, 214 - ery + ery * 2 * E.lidT); x.lineTo(ex + erx, 214 - ery + ery * 2 * E.lidT); x.stroke(); }
      if (E.lidB) { x.beginPath(); x.moveTo(ex - erx, 214 + ery - ery * 2 * E.lidB + 8); x.quadraticCurveTo(ex, 214 + ery - ery * 2 * E.lidB - 14, ex + erx, 214 + ery - ery * 2 * E.lidB + 8); x.stroke(); }
      x.restore();
    }
    if (!E.dead) { path(x, e); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); }
    if (E.dead) { x.lineCap = 'round'; x.beginPath(); x.moveTo(ex - 44, 214); x.quadraticCurveTo(ex, 240, ex + 44, 214); x.lineWidth = 7; x.strokeStyle = INK; x.stroke(); x.lineWidth = 4; for (const t of [-.6, 0, .6]) { const lx = ex + t * 40; x.beginPath(); x.moveTo(lx, 228 - Math.abs(t) * 10); x.lineTo(lx + t * 6, 244 - Math.abs(t) * 10); x.stroke(); } }
    if (F.lashes) { x.lineWidth = 4; x.lineCap = 'round'; const ly = 214 - ery + ery * 2 * (E.lidT || 0); for (const a of [0, 1, 2]) { const lx = ex + s * (erx * (.55 + a * .18)); x.beginPath(); x.moveTo(lx, ly + a * 8); x.lineTo(lx + s * 14, ly - 12 + a * 8); x.stroke(); } }
    // brows
    const bt = E.browTilt ? (s > 0 ? 1.2 : -.4) : 1, bb = E.brow * bt;
    const by = 214 - ery - 22 - Math.max(0, bb) * 14;
    x.beginPath();
    if (E.angry) { x.moveTo(ex + s * 50, by - 18); x.lineTo(ex - s * 30, by + 18); }
    else if (bb >= 0) { x.moveTo(ex + s * 48, by + 6); x.lineTo(ex - s * 10, by - bb * 16 - 4); }
    else { x.moveTo(ex - 44, by + 8); x.quadraticCurveTo(ex, by + bb * 30, ex + 44, by + 8); }
    x.lineWidth = F.lashes ? 9 : 13; x.lineCap = 'round'; x.strokeStyle = shade(HAIR, .7); x.stroke();
    x.save(); x.setLineDash([2, 4]); x.lineWidth = F.lashes ? 5 : 8; x.strokeStyle = 'rgba(255,220,180,.35)'; x.stroke(); x.restore();
  }
  // nose
  x.beginPath(); x.ellipse(266 + shake, 300, 20, 8, 0, 0, TAU); x.fillStyle = 'rgba(170,95,65,.16)'; x.fill();
  x.beginPath(); x.moveTo(262 + shake, 270); x.quadraticCurveTo(284 + shake + (F.bigNose ? 14 : 0), 292 + (F.bigNose ? 8 : 0), 262 + shake, 300 + (F.bigNose ? 6 : 0)); x.lineWidth = 4; x.strokeStyle = 'rgba(120,60,40,.8)'; x.stroke();
  // moustache (over the mouth area, under the nose)
  const mx = 262 + shake, my = 344;
  // mouth
  const inside = (pathFn, teeth = true, tongue = true) => {
    x.save(); pathFn(); x.fillStyle = '#4a1716'; x.fill(); x.clip();
    if (tongue) { x.beginPath(); x.ellipse(mx, my + 40, 40, 24, 0, 0, TAU); x.fillStyle = '#d0605a'; x.fill(); }
    if (teeth) { x.fillStyle = '#fbf8f1'; x.fillRect(mx - 80, my - 60, 160, 28); }
    x.restore(); pathFn(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  };
  x.lineCap = 'round'; x.lineJoin = 'round';
  const lipCol = F.lashes ? '#a8433c' : INK;
  if (E.mouth === 'smile') { x.beginPath(); x.moveTo(mx - 50, my - 8); x.quadraticCurveTo(mx, my + 30, mx + 52, my - 10); x.lineWidth = 6; x.strokeStyle = lipCol; x.stroke(); }
  else if (E.mouth === 'grin') inside(() => { x.beginPath(); x.moveTo(mx - 62, my - 14); x.quadraticCurveTo(mx, my - 4, mx + 62, my - 14); x.quadraticCurveTo(mx + 40, my + 50, mx, my + 52); x.quadraticCurveTo(mx - 40, my + 50, mx - 62, my - 14); x.closePath(); });
  else if (E.mouth === 'tongue') { inside(() => { x.beginPath(); x.moveTo(mx - 62, my - 14); x.quadraticCurveTo(mx, my - 4, mx + 62, my - 14); x.quadraticCurveTo(mx + 40, my + 46, mx, my + 48); x.quadraticCurveTo(mx - 40, my + 46, mx - 62, my - 14); x.closePath(); }); x.beginPath(); x.ellipse(mx + 14, my + 46, 18, 16, 0, 0, Math.PI); x.fillStyle = '#d0605a'; x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); }
  else if (E.mouth === 'wobble') { x.beginPath(); x.moveTo(mx - 40, my + 4); for (let i = 1; i <= 8; i++) x.lineTo(mx - 40 + i * 10, my + 4 + (i % 2 ? -7 : 7)); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); }
  else if (E.mouth === 'grimace') { inside(() => { x.beginPath(); x.roundRect(mx - 56, my - 18, 112, 40, 14); }, true, false); x.beginPath(); for (let i = 1; i < 5; i++) { x.moveTo(mx - 56 + i * 22.4, my - 18); x.lineTo(mx - 56 + i * 22.4, my + 22); } x.moveTo(mx - 56, my + 2); x.lineTo(mx + 56, my + 2); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); }
  else if (E.mouth === 'hmm') { x.beginPath(); x.moveTo(mx - 10, my + 6); x.quadraticCurveTo(mx + 20, my - 2, mx + 46, my - 12); x.lineWidth = 6; x.strokeStyle = lipCol; x.stroke(); }
  else if (E.mouth === 'gape') inside(() => { x.beginPath(); x.ellipse(mx, my + 14, 36, 50, 0, 0, TAU); });
  else if (E.mouth === 'o') inside(() => { x.beginPath(); x.ellipse(mx + 4, my + 6, 14, 18, 0, 0, TAU); }, false, false);
  else if (E.mouth === 'pant') inside(() => { x.beginPath(); x.ellipse(mx, my + 10, 34, 26 + Math.sin(k * 2.1) * 6, 0, 0, TAU); }, false, true);
  else if (E.mouth === 'flat') { x.beginPath(); x.moveTo(mx - 34, my + 2); x.lineTo(mx + 36, my); x.lineWidth = 6; x.strokeStyle = lipCol; x.stroke(); }
  else if (E.mouth === 'shout') { inside(() => { x.beginPath(); x.moveTo(mx - 66, my - 20); x.lineTo(mx + 66, my - 20); x.lineTo(mx + 44, my + 56); x.lineTo(mx - 44, my + 56); x.closePath(); }); x.fillStyle = '#fbf8f1'; x.fillRect(mx - 40, my + 42, 80, 12); }
  else if (E.mouth === 'slack') { inside(() => { x.beginPath(); x.ellipse(mx + 6, my + 18, 30, 40, .15, 0, TAU); }, false, false); x.fillStyle = '#e8dfc0'; x.fillRect(mx - 14, my - 20, 14, 18); x.fillRect(mx + 14, my - 18, 12, 14); x.lineWidth = 2; x.strokeStyle = INK; x.strokeRect(mx - 14, my - 20, 14, 18); x.strokeRect(mx + 14, my - 18, 12, 14); }
  else if (E.mouth === 'frown') { x.beginPath(); x.moveTo(mx - 44, my + 16); x.quadraticCurveTo(mx, my - 14, mx + 46, my + 14); x.lineWidth = 6; x.strokeStyle = lipCol; x.stroke(); }
  if (F.moustache) { for (const s of [-1, 1]) { const ms = cutPoly([[mx, my - 30], [mx + s * 26, my - 34], [mx + s * 66, my - 18], [mx + s * 74, my - 6], [mx + s * 40, my - 16], [mx + s * 4, my - 16]], sdd + 5 + s, 2, 1.5); card(x, ms, HAIR, { lw: 3.5 }); } }
  const sp = [[452, 150, 1], [70, 170, .8], [470, 260, .7]];
  for (let i = 0; i < E.sweat; i++) sweat(x, sp[i][0] + shake, sp[i][1] + (o.drip || 0) * (i + 1) * 6, sp[i][2]);
  if (E.angry) { x.save(); x.translate(430, 92); x.strokeStyle = '#d02a20'; x.lineWidth = 9; x.lineCap = 'round'; for (const a of [0, 1, 2, 3]) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(8, -26); x.quadraticCurveTo(8, -8, 26, -8); x.stroke(); } x.restore(); }
  if (emo === 'shock' || emo === 'idea') { x.lineWidth = 6; x.strokeStyle = emo === 'idea' ? '#f2c230' : INK; for (const [a, r] of [[-2.6, 250], [-2.2, 255], [-.95, 255], [-.55, 250]]) { x.beginPath(); x.moveTo(260 + Math.cos(a) * r, 228 + Math.sin(a) * r * .86); x.lineTo(260 + Math.cos(a) * (r + 22), 228 + Math.sin(a) * (r + 22) * .86); x.stroke(); } }
  grain(x, W, H);
  return { W, H, ax: 260, ay: 412 };
}

// ---------- props held in the hand ----------
export function drawProp(x, kind) {
  const D = { shovel: [80, 400], drum: [220, 200], stick: [60, 180], pipe: [40, 240], book: [200, 150], torch: [80, 300], shoe: [140, 90] }[kind];
  const [W, H] = D; begin(x, W, H);
  if (kind === 'drum') {   // tabor: wood shell with rope tension, skin head seen from the side
    card(x, cutPoly([[20, 40], [200, 40], [200, 180], [20, 180]], 1, 4, 2), '#9b5b30', { lw: 4 });
    x.strokeStyle = '#e8d8b0'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(26 + i * 30, 46); x.lineTo(56 + i * 30, 174); x.moveTo(56 + i * 30, 46); x.lineTo(26 + i * 30, 174); x.stroke(); }
    card(x, cutPoly([[14, 30], [206, 30], [206, 50], [14, 50]], 2, 4, 1), '#6b3a1e', { lw: 3 }); card(x, cutPoly([[14, 170], [206, 170], [206, 190], [14, 190]], 3, 4, 1), '#6b3a1e', { lw: 3 });
    return { W, H, ax: 110, ay: 30 };
  }
  if (kind === 'shovel') {   // long wooden handle, a flat iron blade at the bottom
    card(x, cutPoly([[34, 10], [46, 10], [46, 300], [34, 300]], 21, 3, .6), '#9a6a3a', { lw: 3 });
    card(x, cutPoly([[22, 6], [58, 6], [58, 22], [22, 22]], 22, 2, .5), '#7a5030', { lw: 3 });
    card(x, cutPoly([[14, 296], [66, 296], [70, 360], [40, 392], [10, 360]], 23, 3, 1.2), '#6a6a70', { lw: 4 });
    x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(20, 304, 10, 50); x.fillStyle = 'rgba(90,60,30,.6)'; x.beginPath(); x.ellipse(40, 372, 22, 12, 0, 0, TAU); x.fill();
    return { W, H, ax: 40, ay: 120 };
  }
  if (kind === 'stick') { card(x, cutPoly([[24, 20], [36, 20], [34, 176], [26, 176]], 4, 2, .5), '#c8a070', { lw: 3 }); card(x, cutEllipse(30, 20, 18, 18, 5, 12), '#e8d0a0', { lw: 3 }); return { W, H, ax: 30, ay: 140 }; }
  if (kind === 'pipe') { card(x, cutPoly([[12, 10], [28, 10], [30, 230], [10, 230]], 6, 3, .6), '#b88a52', { lw: 3 }); for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(20, 70 + i * 30, 4, 0, TAU); x.fillStyle = INK; x.fill(); } return { W, H, ax: 20, ay: 40 }; }
  if (kind === 'book') { card(x, cutPoly([[10, 20], [190, 20], [190, 140], [10, 140]], 7, 3, 1.5), '#5a2a22', { lw: 4 }); card(x, cutPoly([[20, 26], [96, 22], [96, 134], [20, 136]], 8, 3, 1), '#efe4c8', { lw: 3 }); card(x, cutPoly([[104, 22], [180, 26], [180, 136], [104, 134]], 9, 3, 1), '#efe4c8', { lw: 3 }); x.strokeStyle = 'rgba(60,40,20,.55)'; x.lineWidth = 2; for (let i = 0; i < 8; i++) for (const bx of [28, 112]) { x.beginPath(); x.moveTo(bx, 40 + i * 11); x.lineTo(bx + 60 - (i % 3) * 8, 40 + i * 11); x.stroke(); } return { W, H, ax: 100, ay: 20 }; }
  if (kind === 'torch') { card(x, cutPoly([[32, 70], [48, 70], [46, 296], [34, 296]], 10, 3, 1), '#6b4a30', { lw: 3 }); card(x, cutPoly([[22, 60], [58, 60], [54, 100], [26, 100]], 11, 2, 1.5), '#3a2a1a', { lw: 3 }); return { W, H, ax: 40, ay: 200 }; }
  if (kind === 'shoe') { card(x, cutPoly([[20, 30], [100, 30], [130, 50], [128, 80], [8, 80], [6, 50]], 12, 3, 1.5), '#b3261e', { lw: 4 }); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2.4; for (const fx of [36, 56, 76, 96]) { x.beginPath(); x.moveTo(fx, 42); x.lineTo(fx + 2, 70); x.stroke(); } card(x, cutPoly([[6, 76], [130, 76], [130, 86], [6, 86]], 13, 4, .8), '#120f0c', { lw: 2.5, rim: false }); return { W, H, ax: 70, ay: 86 }; }
}
