// The cast of Belmont Park, 1923 (the dead jockey), extended from the 897 and 1518 casts: drawn as construction-paper cards (Paper Mystery Cartoon style).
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
      card(x, fr, who.fur || '#6b4a32', { lw: 3.5 });
      x.save(); path(x, fr); x.clip(); const R = mulberry(sd + 9 + s); x.strokeStyle = who.fur ? 'rgba(0,0,0,0)' : 'rgba(40,25,15,.45)'; x.lineWidth = 1.6;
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
  } else if (who.kind === 'jockey') {
    // racing silks: a fitted satin jersey (hoops, sash or stars), a small collar, then white breeches flared at the thigh
    const br = cutPoly([[118, 318], [302, 318], [340, 420], [322, 568], [232, 572], [210, 470], [188, 572], [98, 568], [80, 420]], sd + 8, 5, 2.5);
    card(x, br, who.breech || '#f2ede0', { lw: 5 });
    x.save(); path(x, br); x.clip(); fold([150, 340, 128, 450, 138, 560]); fold([272, 340, 294, 450, 284, 560]); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(262, 300, 100, 300); x.restore();
    path(x, br); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    const js = cutPoly([[130, 66], [290, 66], [314, 200], [308, 334], [112, 334], [106, 200]], sd + 1, 6, 2.5);
    card(x, js, main, { lw: 5 });
    x.save(); path(x, js); x.clip();
    const acc = who.accent || '#f4f0e4';
    if (who.silks === 'hoops') { x.fillStyle = acc; for (let y = 96; y < 340; y += 76) x.fillRect(0, y, W, 38); }
    else if (who.silks === 'sash') { x.fillStyle = acc; x.beginPath(); x.moveTo(120, 60); x.lineTo(176, 60); x.lineTo(320, 300); x.lineTo(320, 360); x.lineTo(270, 360); x.closePath(); x.fill(); }
    else if (who.silks === 'stars') { x.fillStyle = acc; for (const [cx2, cy2] of [[160, 130], [262, 130], [210, 220], [150, 290], [270, 290]]) { x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 12 : 28; x.lineTo(cx2 + Math.cos(a) * r, cy2 + Math.sin(a) * r); } x.fill(); } }
    else if (who.silks === 'halves') { x.fillStyle = acc; x.fillRect(210, 40, 200, 320); }
    const g2 = x.createLinearGradient(110, 0, 320, 0); g2.addColorStop(0, 'rgba(255,255,255,.22)'); g2.addColorStop(.35, 'rgba(255,255,255,0)'); g2.addColorStop(.7, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = g2; x.fillRect(0, 0, W, H);  // satin sheen
    for (const fx of [150, 270]) fold([fx, 110, fx + (fx < 210 ? 10 : -10), 220, fx, 330]);
    x.restore(); path(x, js); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    card(x, cutPoly([[110, 318], [310, 318], [312, 340], [108, 340]], sd + 6, 5, 1.2), who.accent2 || shade(main, .7), { lw: 3 });
    card(x, cutPoly([[158, 52], [262, 52], [252, 92], [210, 110], [168, 92]], sd + 5, 3, 1.5), acc, { lw: 4 });
    x.beginPath(); x.moveTo(210, 92); x.lineTo(210, 150); x.lineWidth = 3; x.strokeStyle = INK; x.stroke();
  } else if (who.kind === 'suit') {
    // 1920s suit: trousers, a single-breasted jacket to the hip, white shirt, tie, lapels, pocket square
    const tr = cutPoly([[112, 430], [308, 430], [318, 604], [222, 604], [210, 486], [198, 604], [102, 604]], sd + 8, 5, 2);
    card(x, tr, who.trouser || shade(main, .8), { lw: 5 });
    x.save(); path(x, tr); x.clip(); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(262, 420, 80, 200); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2.5; for (const fx of [156, 264]) { x.beginPath(); x.moveTo(fx, 440); x.lineTo(fx, 604); x.stroke(); } x.restore();
    const jk = cutPoly([[124, 64], [296, 64], [318, 280], [324, 472], [96, 472], [102, 280]], sd + 1, 6, 2.5);
    card(x, jk, main, { lw: 5 });
    x.save(); path(x, jk); x.clip(); for (const fx of [118, 302]) fold([fx, 300, fx, 390, fx - (fx < 210 ? -6 : 6), 470]); if (who.pinstripe) { x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 1.5; for (let i = 0; i < 24; i++) { x.beginPath(); x.moveTo(96 + i * 10, 60); x.lineTo(96 + i * 10, 480); x.stroke(); } } x.restore(); sideShade(jk);
    card(x, cutPoly([[168, 62], [252, 62], [210, 210]], sd + 3, 2, 1), LINEN, { lw: 3.5 });
    card(x, cutPoly([[202, 78], [218, 78], [226, 182], [210, 204], [194, 182]], sd + 4, 2, 1), who.accent || '#8a1e18', { lw: 3 });
    card(x, cutPoly([[198, 66], [222, 66], [220, 84], [200, 84]], sd + 9, 1, .5), who.accent || '#8a1e18', { lw: 2.5 });
    for (const sg of [-1, 1]) card(x, cutPoly([[210 + sg * 46, 62], [210 + sg * 76, 66], [210 + sg * 56, 150], [210 + sg * 4, 232], [210 + sg * 2, 214]], sd + 10 + sg, 2, 1), shade(main, .82), { lw: 3.5 });
    x.beginPath(); x.moveTo(212, 230); x.lineTo(214, 472); x.lineWidth = 3.5; x.strokeStyle = INK; x.stroke();
    for (const by of [262, 330]) button(x, 228, by, 7);
    card(x, cutPoly([[258, 150], [298, 146], [300, 160], [258, 164]], sd + 12, 1, .5), shade(main, .7), { lw: 2.5 });
    card(x, cutPoly([[264, 136], [272, 124], [282, 138], [292, 126], [296, 150], [262, 152]], sd + 13, 1, .8), who.square || LINEN, { lw: 2.5 });
    for (const px2 of [130, 250]) card(x, cutPoly([[px2, 380], [px2 + 46, 378], [px2 + 46, 392], [px2, 394]], sd + px2, 1, .6), shade(main, .7), { lw: 2.5 });
    if (who.watch) { x.strokeStyle = '#d9b04a'; x.lineWidth = 3; x.beginPath(); x.moveTo(228, 300); x.quadraticCurveTo(250, 330, 280, 312); x.stroke(); }
  } else if (who.kind === 'shirt') {
    // shirtsleeves: a collarless white work shirt under a dark waistcoat, braces showing below it (no coat)
    const tr = cutPoly([[112, 430], [308, 430], [318, 604], [222, 604], [210, 486], [198, 604], [102, 604]], sd + 8, 5, 2);
    card(x, tr, who.trouser || '#3a3430', { lw: 5 });
    x.save(); path(x, tr); x.clip(); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(262, 420, 80, 200); x.restore();
    const sh = cutPoly([[126, 64], [294, 64], [310, 280], [312, 450], [108, 450], [110, 280]], sd + 1, 6, 2.5);
    card(x, sh, main, { lw: 5 });
    x.save(); path(x, sh); x.clip(); x.strokeStyle = 'rgba(90,80,70,.35)'; x.lineWidth = 3; for (const fx of [132, 150, 272, 290]) fold([fx, 120, fx + 6, 260, fx - 4, 440]); x.restore(); sideShade(sh);
    const wc = cutPoly([[134, 70], [186, 66], [210, 180], [234, 66], [286, 70], [300, 300], [292, 420], [214, 440], [206, 440], [128, 420], [120, 300]], sd + 2, 5, 2);
    card(x, wc, who.accent || '#2a2a34', { lw: 5 });
    x.beginPath(); x.moveTo(210, 182); x.lineTo(210, 438); x.lineWidth = 3; x.strokeStyle = INK; x.stroke();
    for (const by of [220, 270, 320, 370]) button(x, 222, by, 6);
    card(x, cutPoly([[176, 58], [244, 58], [238, 80], [182, 80]], sd + 3, 2, 1), main, { lw: 3.5 });
    x.strokeStyle = '#7a2a22'; x.lineWidth = 9; for (const bx of [160, 262]) { x.beginPath(); x.moveTo(bx, 418); x.lineTo(bx + (bx < 210 ? 4 : -4), 450); x.stroke(); }
  } else if (who.kind === 'reefer' || who.kind === 'jersey' || who.kind === 'oilskin') {
    // 1870s seafarers: the captain's double-breasted reefer jacket with brass buttons; a sailor's striped jersey; a yellow oilskin coat
    const tr = cutPoly([[112, 430], [308, 430], [318, 604], [222, 604], [210, 486], [198, 604], [102, 604]], sd + 8, 5, 2);
    card(x, tr, who.trouser || shade(main, .8), { lw: 5 });
    x.save(); path(x, tr); x.clip(); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(262, 420, 80, 200); x.restore();
    if (who.kind === 'jersey') {
      const jk = cutPoly([[124, 64], [296, 64], [312, 280], [316, 462], [104, 462], [108, 280]], sd + 1, 6, 2.5);
      card(x, jk, main, { lw: 5 });
      x.save(); path(x, jk); x.clip(); x.fillStyle = who.stripe || '#efe8d6'; for (let y = 96; y < 470; y += 44) x.fillRect(90, y, 240, 20); for (const fx of [118, 302]) fold([fx, 300, fx, 390, fx - (fx < 210 ? -6 : 6), 460]); x.restore(); sideShade(jk);
      card(x, cutPoly([[160, 58], [260, 58], [252, 86], [168, 86]], sd + 3, 2, 1), shade(main, .8), { lw: 3.5 });
      if (who.kerchief) { card(x, cutPoly([[150, 70], [270, 70], [226, 150], [210, 168], [194, 150]], sd + 4, 2, 1.2), who.kerchief, { lw: 3.5 }); }
      card(x, cutPoly([[106, 436], [314, 436], [316, 466], [104, 466]], sd + 6, 4, 1), shade(main, .75), { lw: 3.5 });
    } else if (who.kind === 'oilskin') {
      const jk = cutPoly([[120, 64], [300, 64], [330, 300], [350, 560], [70, 560], [90, 300]], sd + 1, 6, 3);
      card(x, jk, main, { lw: 5 });
      x.save(); path(x, jk); x.clip(); for (const fx of [110, 160, 262, 312]) fold([fx, 320, fx - 4, 440, fx - 10, 560]); x.fillStyle = 'rgba(255,255,240,.22)'; x.beginPath(); x.ellipse(150, 200, 22, 120, .1, 0, TAU); x.fill(); x.restore(); sideShade(jk);
      x.beginPath(); x.moveTo(210, 80); x.lineTo(212, 560); x.lineWidth = 3.5; x.strokeStyle = INK; x.stroke();
      for (const by of [140, 230, 320, 410]) { x.beginPath(); x.arc(226, by, 6, 0, TAU); x.fillStyle = '#2a2622'; x.fill(); }
      card(x, cutPoly([[150, 56], [270, 56], [262, 96], [158, 96]], sd + 3, 2, 1), shade(main, .85), { lw: 3.5 });
    } else {
      const jk = cutPoly([[120, 64], [300, 64], [322, 280], [330, 500], [90, 500], [98, 280]], sd + 1, 6, 2.5);
      card(x, jk, main, { lw: 5 });
      x.save(); path(x, jk); x.clip(); for (const fx of [118, 302]) fold([fx, 300, fx, 400, fx - (fx < 210 ? -6 : 6), 500]); x.restore(); sideShade(jk);
      card(x, cutPoly([[172, 62], [248, 62], [210, 168]], sd + 3, 2, 1), LINEN, { lw: 3.5 });
      card(x, cutPoly([[186, 66], [234, 66], [226, 92], [210, 100], [194, 92]], sd + 4, 2, 1), who.accent || '#16141a', { lw: 3 });
      for (const sg of [-1, 1]) card(x, cutPoly([[210 + sg * 40, 62], [210 + sg * 78, 66], [210 + sg * 64, 168], [210 + sg * 10, 200]], sd + 10 + sg, 2, 1), shade(main, .8), { lw: 3.5 });
      x.beginPath(); x.moveTo(240, 196); x.lineTo(246, 500); x.lineWidth = 3.5; x.strokeStyle = INK; x.stroke();
      for (const by of [222, 290, 358, 426]) for (const bx of [184, 270]) { x.beginPath(); x.arc(bx, by, 9, 0, TAU); x.fillStyle = '#d9b04a'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = INK; x.stroke(); x.fillStyle = 'rgba(255,255,230,.6)'; x.beginPath(); x.arc(bx - 3, by - 3, 3, 0, TAU); x.fill(); }
      for (const px2 of [116, 262]) card(x, cutPoly([[px2, 400], [px2 + 46, 398], [px2 + 46, 412], [px2, 414]], sd + px2, 1, .6), shade(main, .7), { lw: 2.5 });
    }
  } else if (who.kind === 'anorak' || who.kind === 'sweater') {
    // 1950s Soviet ski tourists: a pull-over canvas ski anorak (hood bunched at the collar, a laced neck, a kangaroo pocket,
    // a drawstring hem) or a thick hand-knitted sweater (roll neck, cable ribs, a patterned band across the chest), over ski trousers
    const tr = cutPoly([[112, 430], [308, 430], [318, 604], [222, 604], [210, 486], [198, 604], [102, 604]], sd + 8, 5, 2);
    card(x, tr, who.trouser || '#2e3440', { lw: 5 });
    x.save(); path(x, tr); x.clip(); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(262, 420, 80, 200); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 3; for (const fx of [150, 270]) fold([fx, 460, fx + 4, 530, fx - 2, 600]); x.restore();
    if (who.kind === 'anorak') {
      const hood = cutPoly([[120, 40], [300, 40], [312, 96], [270, 120], [150, 120], [108, 96]], sd + 9, 4, 3); card(x, hood, shade(main, .82), { lw: 4.5 });
      const jk = cutPoly([[112, 70], [308, 70], [334, 280], [348, 488], [72, 488], [86, 280]], sd + 1, 7, 3.2);
      card(x, jk, main, { lw: 5 });
      x.save(); path(x, jk); x.clip(); x.strokeStyle = 'rgba(0,0,0,.26)'; x.lineWidth = 3.5;
      for (const fx of [104, 150, 270, 318]) fold([fx, 150, fx + (fx < 210 ? 8 : -8), 320, fx - (fx < 210 ? 4 : -4), 486]);
      fold([130, 250, 210, 272, 292, 250]); x.fillStyle = 'rgba(255,255,240,.14)'; x.beginPath(); x.ellipse(150, 190, 26, 110, .08, 0, TAU); x.fill(); x.restore(); sideShade(jk);
      const pk = cutPoly([[138, 320], [282, 320], [292, 420], [128, 420]], sd + 4, 3, 1.5); card(x, pk, shade(main, .9), { lw: 3.5 });
      stitch(x, [[140, 330], [280, 330]], 'rgba(255,240,210,.45)'); x.beginPath(); x.moveTo(210, 322); x.lineTo(210, 418); x.lineWidth = 3; x.strokeStyle = INK; x.stroke();
      x.beginPath(); x.moveTo(210, 72); x.lineTo(210, 210); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
      x.strokeStyle = who.accent || '#d8d0bc'; x.lineWidth = 3; for (let k = 0; k < 5; k++) { const yy = 92 + k * 24; x.beginPath(); x.moveTo(198, yy); x.lineTo(222, yy + 12); x.moveTo(222, yy); x.lineTo(198, yy + 12); x.stroke(); }
      card(x, cutPoly([[76, 470], [344, 470], [348, 494], [72, 494]], sd + 6, 5, 1.2), shade(main, .72), { lw: 3.5 });
      x.strokeStyle = who.accent || '#d8d0bc'; x.lineWidth = 3; for (const tx of [178, 242]) { x.beginPath(); x.moveTo(tx, 494); x.lineTo(tx + (tx < 210 ? -6 : 6), 532); x.stroke(); card(x, cutEllipse(tx + (tx < 210 ? -6 : 6), 538, 8, 10, sd + tx, 8, .05), '#2a2622', { lw: 2.5 }); }
    } else {
      const jk = cutPoly([[118, 66], [302, 66], [324, 280], [330, 470], [90, 470], [96, 280]], sd + 1, 7, 3);
      card(x, jk, main, { lw: 5 });
      x.save(); path(x, jk); x.clip(); x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 4;
      for (let fx = 106; fx < 330; fx += 22) { x.beginPath(); for (let yy = 70; yy < 470; yy += 18) { x.moveTo(fx - 5, yy); x.lineTo(fx, yy + 9); x.lineTo(fx + 5, yy); } x.stroke(); }
      const band = who.accent || '#efe8d6'; x.fillStyle = band; x.fillRect(80, 150, 260, 74); x.fillStyle = who.accent2 || shade(main, .6);
      for (let k = 0; k < 11; k++) { const cx2 = 100 + k * 24; x.beginPath(); x.moveTo(cx2, 160); x.lineTo(cx2 + 11, 187); x.lineTo(cx2, 214); x.lineTo(cx2 - 11, 187); x.closePath(); x.fill(); }
      x.fillRect(80, 150, 260, 6); x.fillRect(80, 218, 260, 6); x.restore(); sideShade(jk);
      const rn = cutPoly([[148, 34], [272, 34], [266, 84], [154, 84]], sd + 3, 3, 1.5); card(x, rn, shade(main, .9), { lw: 4 });
      x.save(); path(x, rn); x.clip(); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 3; for (let k = 0; k < 14; k++) { x.beginPath(); x.moveTo(150 + k * 9, 34); x.lineTo(152 + k * 9, 84); x.stroke(); } x.restore();
      const hb = cutPoly([[88, 444], [332, 444], [334, 482], [86, 482]], sd + 6, 5, 1.2); card(x, hb, shade(main, .85), { lw: 4 });
      x.save(); path(x, hb); x.clip(); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 3; for (let k = 0; k < 30; k++) { x.beginPath(); x.moveTo(90 + k * 8.2, 444); x.lineTo(90 + k * 8.2, 482); x.stroke(); } x.restore();
    }
  } else if (who.kind === 'gown') {
    // an 1870s day dress: fitted bodice buttoned down the front, white lace collar, a full skirt to the floor with a ruffle, an apron (pinafore) for a child
    const sk = cutPoly([[126, 300], [294, 300], [348, 560], [384, 690], [36, 690], [72, 560]], sd + 1, 6, 3);
    card(x, sk, who.skirt || main, { lw: 5 });
    x.save(); path(x, sk); x.clip(); for (const fx of [70, 120, 170, 250, 300, 350]) fold([fx * .5 + 105, 310, fx, 500, fx * 1.1 - 21, 690]); x.fillStyle = shade(who.skirt || main, .78); x.fillRect(0, 640, W, 60); x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 3; for (let i = 0; i < 20; i++) { x.beginPath(); x.moveTo(30 + i * 19, 640); x.lineTo(36 + i * 19, 690); x.stroke(); } x.restore(); sideShade(sk);
    if (who.apron) { const ap = cutPoly([[140, 290], [280, 290], [300, 600], [120, 600]], sd + 2, 4, 2.5); card(x, ap, who.apron, { lw: 4 }); x.save(); path(x, ap); x.clip(); x.strokeStyle = 'rgba(120,100,70,.25)'; x.lineWidth = 2; for (const fx of [170, 210, 250]) { x.beginPath(); x.moveTo(fx, 300); x.lineTo(fx + 4, 600); x.stroke(); } x.restore(); for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(130 + i * 23, 600, 11, 0, Math.PI); x.fillStyle = who.apron; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); } }
    const bo = cutPoly([[132, 66], [288, 66], [300, 230], [292, 318], [210, 334], [128, 318], [120, 230]], sd + 3, 4, 2);
    card(x, bo, main, { lw: 5 });
    x.save(); path(x, bo); x.clip(); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(262, 60, 60, 280); for (const fx of [170, 250]) fold([fx, 120, fx + (fx < 210 ? 8 : -8), 220, fx, 320]); x.restore();
    for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(210, 120 + i * 30, 5.5, 0, TAU); x.fillStyle = who.btn || '#2a2622'; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke(); }
    const col = cutPoly([[150, 58], [270, 58], [262, 98], [230, 112], [210, 102], [190, 112], [158, 98]], sd + 5, 2, 1.5); card(x, col, '#f6f0e2', { lw: 3.5 });
    x.fillStyle = '#f6f0e2'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(160 + i * 12.5, 104 + Math.sin(i) * 4, 6, 0, TAU); x.fill(); }
    if (who.brooch) { card(x, cutEllipse(210, 92, 13, 15, sd + 6, 12, .05), who.brooch, { lw: 3 }); }
  } else if (who.kind === 'flapper') {
    // 1920s day dress: straight drop waist, a sash low on the hips, a pleated knee-length skirt, a long string of pearls
    const sk = cutPoly([[118, 360], [302, 360], [336, 568], [84, 568]], sd + 2, 6, 2.5);
    card(x, sk, who.skirt || main, { lw: 5 });
    x.save(); path(x, sk); x.clip(); for (const fx of [120, 150, 180, 210, 240, 270, 300]) { x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 3; x.beginPath(); x.moveTo(fx * .9 + 21, 370); x.lineTo(fx * 1.14 - 30, 568); x.stroke(); } x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(262, 350, 100, 230); x.restore();
    path(x, sk); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    const bd = cutPoly([[132, 64], [288, 64], [298, 200], [304, 372], [116, 372], [122, 200]], sd + 1, 6, 2);
    card(x, bd, main, { lw: 5 });
    x.save(); path(x, bd); x.clip(); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(262, 50, 60, 340); x.restore();
    card(x, cutPoly([[110, 344], [310, 344], [314, 382], [106, 382]], sd + 6, 6, 1.5), who.accent || '#1e1a2a', { lw: 4 });
    card(x, cutEllipse(276, 364, 24, 22, sd + 7, 14, .08), who.accent2 || '#e8d8b8', { lw: 3.5 });
    card(x, cutPoly([[170, 60], [250, 60], [210, 128]], sd + 3, 2, 1), who.skin || '#f2d0ae', { lw: 3.5 });
    x.fillStyle = '#fbf6ea'; x.strokeStyle = 'rgba(30,25,20,.6)'; x.lineWidth = 1.5;
    for (let i = 0; i <= 18; i++) { const u = i / 18, px3 = 210 + Math.sin(u * Math.PI * 2) * 52 * (1 - u * .2), py3 = 70 + Math.sin(u * Math.PI) * 190; x.beginPath(); x.arc(px3, py3, 6, 0, TAU); x.fill(); x.stroke(); }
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
  if (who.leg === 'ski' || who.leg === 'sock') {
    // ski trousers tucked into a thick wool sock; 'ski': a laced leather ski boot over it; 'sock': the sock alone (no boot)
    const lg = cutPoly([[38, 0], [92, 0], [92, 96], [38, 96]], sd, 3, 1.4); card(x, lg, who.trouser || '#2e3440', { lw: 3.5 });
    x.save(); path(x, lg); x.clip(); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(side ? 72 : 38, 0, 22, 100); x.restore();
    const sk = cutPoly([[36, 88], [94, 88], [96, 140], [120, 150], [122, 172], [22, 172], [30, 146]], sd + 3, 4, 1.6); const sc = who.sock || '#d8cdb6';
    card(x, sk, sc, { lw: 3.5 }); x.save(); path(x, sk); x.clip(); x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 2.5; for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(40 + k * 7, 88); x.lineTo(40 + k * 7, 130); x.stroke(); } x.fillStyle = who.sockBand || '#8a2a22'; x.fillRect(30, 92, 70, 9); x.restore();
    if (who.leg === 'ski') {
      const bt = cutPoly([[34, 116], [96, 116], [100, 140], [122, 150], [122, 172], [20, 172], [28, 140]], sd + 5, 3, 1.2); card(x, bt, who.shoe || '#4a2e1e', { lw: 4 });
      x.strokeStyle = '#e8dcc0'; x.lineWidth = 2.5; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(52, 124 + k * 9); x.lineTo(84, 128 + k * 9); x.stroke(); }
      card(x, cutPoly([[18, 166], [124, 166], [124, 178], [18, 178]], sd + 9, 4, .8), '#120e0a', { lw: 2.5, rim: false });
    }
    grain(x, W, H); return { W, H, ax: 64, ay: 6 };
  }
  if (who.leg === 'boot' || who.leg === 'trouser' || who.leg === 'stocking') { drawLeg20(x, side, who, sd, W, H); grain(x, W, H); return { W, H, ax: 64, ay: 6 }; }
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

// 1920s legs: tall riding boots (jockeys), trouser and Oxford shoe (men), stocking and T-strap shoe (women)
function drawLeg20(x, side, who, sd, W, H) {
  const shoe = who.shoe || '#1e1a16';
  if (who.leg === 'boot') {
    card(x, cutPoly([[40, 0], [90, 0], [88, 44], [42, 44]], sd, 2, 1), who.breech || '#f2ede0', { lw: 3 });
    const bt = cutPoly([[40, 34], [90, 34], [86, 136], [100, 148], [116, 158], [116, 172], [26, 172], [34, 150], [44, 136]], sd + 2, 3, 1.2);
    card(x, bt, shoe, { lw: 4 });
    x.save(); path(x, bt); x.clip(); x.fillStyle = 'rgba(255,245,230,.22)'; x.fillRect(side ? 52 : 48, 40, 9, 96); x.fillStyle = 'rgba(255,245,230,.16)'; x.beginPath(); x.ellipse(side ? 92 : 50, 160, 18, 4, 0, 0, TAU); x.fill(); x.restore();
    card(x, cutPoly([[38, 30], [92, 30], [92, 48], [38, 48]], sd + 4, 2, .8), who.bootTop || '#8a5a30', { lw: 3 });
    card(x, cutPoly([[22, 168], [120, 168], [120, 177], [22, 177]], sd + 9, 4, .8), '#0e0c0a', { lw: 2.5, rim: false });
  } else if (who.leg === 'trouser') {
    const lg = cutPoly([[38, 0], [92, 0], [94, 150], [36, 150]], sd, 3, 1.4);
    card(x, lg, who.hose || '#3a3430', { lw: 3.5 });
    x.save(); path(x, lg); x.clip(); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(side ? 72 : 38, 0, 22, 150); x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 2; x.beginPath(); x.moveTo(65, 0); x.lineTo(65, 150); x.stroke(); x.restore();
    const sh = cutPoly([[30, 144], [100, 144], [120, 156], [120, 172], [24, 172], [26, 152]], sd + 5, 3, 1.2);
    card(x, sh, shoe, { lw: 3.5 });
    x.save(); path(x, sh); x.clip(); x.fillStyle = 'rgba(255,245,230,.2)'; x.beginPath(); x.ellipse(side ? 96 : 44, 154, 16, 4, 0, 0, TAU); x.fill(); x.restore();
    if (who.spats) card(x, cutPoly([[32, 136], [96, 136], [100, 156], [30, 156]], sd + 6, 2, .8), '#efe8d6', { lw: 2.5 });
    card(x, cutPoly([[22, 168], [122, 168], [122, 176], [22, 176]], sd + 9, 4, .8), '#0e0c0a', { lw: 2.5, rim: false });
  } else {
    const lg = cutPoly([[48, 0], [82, 0], [78, 148], [54, 148]], sd, 3, 1);
    card(x, lg, who.hose || '#e8c8a8', { lw: 3 });
    x.save(); path(x, lg); x.clip(); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(side ? 70 : 48, 0, 12, 150); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(side ? 56 : 62, 10, 5, 130); x.restore();
    const sh = cutPoly([[42, 146], [90, 146], [108, 158], [108, 172], [38, 172], [40, 156]], sd + 5, 3, 1);
    card(x, sh, shoe, { lw: 3.5 });
    card(x, cutPoly([[54, 136], [76, 136], [78, 150], [52, 150]], sd + 7, 1, .5), shoe, { lw: 2.5 });
    card(x, cutPoly([[38, 168], [108, 168], [108, 176], [38, 176]], sd + 9, 4, .6), '#0e0c0a', { lw: 2.5, rim: false });
    card(x, cutPoly([[38, 168], [50, 168], [48, 180], [40, 180]], sd + 10, 1, .3), '#0e0c0a', { lw: 2 });
  }
}

// ---------- arm ----------
export function drawArm(x, side, who) {
  const W = 160, H = 440; begin(x, W, H);
  const sd = (who.seed || 3) * 11 + (side > 0 ? 1 : 2), main = who.sleeve || (who.kind === 'dress' ? (who.accent || who.main) : who.main);
  const robe = ['robe', 'vestment', 'dalmatic', 'habit'].includes(who.kind), dress = who.kind === 'dress';
  if (who.bareArm) {   // short cap sleeve, bare arm
    const ar = cutPoly([[52, 60], [108, 60], [104, 350], [56, 350]], sd + 7, 4, 1.5);
    card(x, ar, who.skin || '#f2d0ae', { lw: 4 });
    x.save(); path(x, ar); x.clip(); x.fillStyle = 'rgba(160,90,60,.18)'; x.fillRect(90, 50, 20, 310); x.restore();
    if (who.bangle) card(x, cutPoly([[52, 318], [108, 318], [108, 332], [52, 332]], sd + 8, 2, .6), who.bangle, { lw: 2.5 });
    const cs = cutPoly([[34, 16], [126, 16], [124, 100], [36, 100]], sd, 4, 2);
    card(x, cs, main, { lw: 4.5 }); x.save(); path(x, cs); x.clip(); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(98, 10, 40, 100); x.restore();
  } else {
  const sl = robe ? cutPoly([[34, 20], [126, 20], [138, 330], [26, 330]], sd, 5, 3) : cutPoly([[40, 20], [120, 20], [116, 330], [46, 330]], sd, 5, 3);
  card(x, sl, main, { lw: 5 });
  x.save(); path(x, sl); x.clip(); twill(x, W, H, 'rgba(0,0,0,.10)'); x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(98, 18, 40, 320);
  if (who.kind === 'jerkin') { x.fillStyle = who.slash || '#e8c45a'; for (const yy of [80, 160, 240]) for (const xx of [62, 82, 102]) { x.beginPath(); x.ellipse(xx, yy, 5, 24, 0, 0, TAU); x.fill(); } }
  x.restore();
  x.strokeStyle = 'rgba(10,10,10,.4)'; x.lineWidth = 3; for (const fy of [150, 200, 252]) { x.beginPath(); x.moveTo(50, fy); x.quadraticCurveTo(80, fy + 12, 110, fy - 2); x.stroke(); }
  if (robe) card(x, cutPoly([[24, 296], [140, 296], [142, 340], [22, 340]], sd + 1, 4, 3), who.cuff || '#6b4a32', { lw: 4 });
  else if (dress) { card(x, cutPoly([[38, 300], [122, 300], [130, 352], [30, 352]], sd + 1, 4, 3), LINEN, { lw: 3.5 }); x.strokeStyle = 'rgba(150,130,100,.5)'; x.lineWidth = 1.6; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(40 + i * 12, 304); x.lineTo(36 + i * 13, 350); x.stroke(); } }
  else if (who.kind === 'jockey') { x.save(); path(x, sl); x.clip(); if (who.sleeveHoops) { x.fillStyle = who.accent; for (let y = 60; y < 330; y += 76) x.fillRect(0, y, W, 38); } x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(44, 18, 14, 320); x.restore(); path(x, sl); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); card(x, cutPoly([[42, 316], [118, 316], [116, 342], [44, 342]], sd + 1, 3, 1.5), who.cuff || who.accent || LINEN, { lw: 3.5 }); }
  else if (who.kind === 'anorak' || who.kind === 'sweater') { const cf = cutPoly([[40, 300], [120, 300], [118, 352], [42, 352]], sd + 1, 3, 1.2); card(x, cf, shade(main, .8), { lw: 4 }); x.save(); path(x, cf); x.clip(); x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 3; for (let k = 0; k < 10; k++) { x.beginPath(); x.moveTo(44 + k * 8, 300); x.lineTo(44 + k * 8, 352); x.stroke(); } x.restore(); }
  else { card(x, cutPoly([[36, 290], [124, 290], [122, 338], [38, 338]], sd + 1, 3, 2), who.dark || shade(main, .75), { lw: 4 }); card(x, cutPoly([[46, 334], [116, 334], [114, 350], [48, 350]], sd + 3, 3, 1.5), LINEN, { lw: 2.5 }); }
  }
  // hand (back of a loose fist, thumb on the body side)
  const hx = 80, hy = 384, th = side > 0 ? 1 : -1, SK = who.glove || who.skin || '#f2d0ae';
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
export const hatH = who => who.hat === 'coif' || who.hat === 'hood' ? 520 : who.hat === 'cloche' ? 340 : 300;
export function drawHat(x, who) {
  const W = 600, H = hatH(who); begin(x, W, H);
  const sd = (who.seed || 3) * 13;
  if (who.hat === 'hood') {
    // a cloth hood: a pointed cowl over the crown, falling down both sides of the face to the shoulders; the face shows in the opening
    const HC = who.hatCol || '#1c1c22', HD = shade(HC, .7), HL = shade(HC, 1.6);
    const cowl = cutPoly([[300, 8], [372, 40], [470, 120], [548, 250], [574, 400], [580, 520], [468, 520], [500, 400], [496, 300], [440, 236], [300, 214], [160, 236], [104, 300], [100, 400], [132, 520], [20, 520], [26, 400], [52, 250], [130, 120], [228, 40]], sd + 7, 2, 2.5);
    card(x, cowl, HC, { lw: 5 });
    x.save(); path(x, cowl); x.clip();
    x.fillStyle = HD; x.beginPath(); x.moveTo(300, 8); x.lineTo(580, 260); x.lineTo(580, 520); x.lineTo(470, 520); x.lineTo(500, 300); x.closePath(); x.fill();
    x.strokeStyle = HL; x.globalAlpha = .35; x.lineWidth = 4; for (const k of [0, 1, 2]) { x.beginPath(); x.moveTo(250 - k * 40, 60 + k * 30); x.quadraticCurveTo(140 - k * 20, 200, 120 - k * 26, 420 + k * 20); x.stroke(); } x.globalAlpha = 1;
    x.restore();
    // the inner edge of the opening, in shadow
    x.beginPath(); x.moveTo(104, 300); x.quadraticCurveTo(140, 236, 300, 214); x.quadraticCurveTo(460, 236, 496, 300); x.lineWidth = 12; x.strokeStyle = HD; x.stroke(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
  } else if (who.hat === 'coif') {
    // linen cap (coif): dome over the crown, a turned-back edge over the forehead, lappets down past the ears.
    // hood: the same cut in dark cloth (hatCol), lappets longer: a cloaked, hooded figure
    const LINEN = who.hat === 'hood' ? (who.hatCol || '#1c1c22') : '#efe8d6', LINEN_D = who.hat === 'hood' ? shade(who.hatCol || '#1c1c22', .75) : '#d9d0ba';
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
  } else if (who.hat === 'jockeycap') {
    // quartered silk skull cap with a short peak and a pom-pom
    const dm = []; for (let i = 0; i <= 24; i++) { const a = Math.PI + i / 24 * Math.PI; dm.push([300 + Math.cos(a) * 214, 254 + Math.sin(a) * 196]); }
    const d = cutPoly(dm, sd + 1, 1, 1.5);
    card(x, d, who.hatCol || who.main, { lw: 5 });
    x.save(); path(x, d); x.clip(); x.fillStyle = who.hatCol2 || who.accent || '#f4f0e4'; x.beginPath(); x.moveTo(300, 254); x.lineTo(300, 0); x.lineTo(0, 0); x.lineTo(0, 254); x.closePath(); x.fill();
    x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(450, 200, 80, 120, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.ellipse(220, 120, 60, 26, -.5, 0, TAU); x.fill(); x.restore();
    path(x, d); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    x.beginPath(); x.moveTo(300, 58); x.lineTo(300, 254); x.lineWidth = 3; x.strokeStyle = 'rgba(30,25,20,.5)'; x.stroke();
    card(x, cutPoly([[96, 240], [504, 240], [478, 282], [300, 292], [122, 282]], sd + 2, 6, 1.5), shade(who.hatCol || who.main, .55), { lw: 4 });
    card(x, cutEllipse(300, 56, 26, 22, sd + 3, 14, .1), who.hatCol2 || who.accent || '#f4f0e4', { lw: 3.5 });
  } else if (who.hat === 'tophat') {
    // a Victorian clergyman's top hat: a tall slightly flared crown, a band, a narrow curled brim
    const col = who.hatCol || '#16141a';
    const cr = cutPoly([[214, 34], [386, 34], [378, 232], [222, 232]], sd + 1, 3, 1.2); card(x, cr, col, { lw: 5 });
    x.save(); path(x, cr); x.clip(); x.fillStyle = 'rgba(255,240,220,.14)'; x.fillRect(238, 40, 34, 190); felt(x, W, H, sd); x.restore();
    card(x, cutPoly([[222, 196], [378, 196], [378, 228], [222, 228]], sd + 2, 2, .6), '#2a2622', { lw: 3.5 });
    card(x, cutPoly([[150, 236], [190, 222], [410, 222], [450, 236], [430, 262], [170, 262]], sd + 3, 3, 1), shade(col, 1.2), { lw: 4.5 });
  } else if (who.hat === 'bowler') {
    const dm = []; for (let i = 0; i <= 24; i++) { const a = Math.PI + i / 24 * Math.PI; dm.push([300 + Math.cos(a) * 160, 240 + Math.sin(a) * 150]); }
    const d = cutPoly(dm, sd + 1, 1, 1.5); card(x, d, who.hatCol || '#1e1a18', { lw: 5 });
    x.save(); path(x, d); x.clip(); x.fillStyle = 'rgba(255,240,220,.16)'; x.beginPath(); x.ellipse(250, 140, 50, 70, -.3, 0, TAU); x.fill(); x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(140, 206, 320, 34); felt(x, W, H, sd); x.restore();
    path(x, d); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    card(x, cutEllipse(300, 246, 236, 24, sd + 2, 30, .02), shade(who.hatCol || '#1e1a18', 1.2), { lw: 4 });
  } else if (who.hat === 'firehelmet') {
    // 1919 leather fire helmet: tall ribbed crown, long rear brim (the "duckbill"), a brass eagle and the front shield
    const col = who.hatCol || '#1a1612';
    card(x, cutPoly([[40, 232], [300, 214], [560, 226], [586, 262], [300, 272], [60, 270]], sd + 3, 5, 1.5), shade(col, 1.15), { lw: 4.5 });
    const dm = []; for (let i = 0; i <= 24; i++) { const a = Math.PI + i / 24 * Math.PI; dm.push([300 + Math.cos(a) * 150, 236 + Math.sin(a) * 170]); }
    const d = cutPoly(dm, sd + 1, 1, 1.5); card(x, d, col, { lw: 5 });
    x.save(); path(x, d); x.clip(); x.strokeStyle = 'rgba(255,240,220,.18)'; x.lineWidth = 5; for (const a of [-.9, -.45, 0, .45, .9]) { x.beginPath(); x.moveTo(300, 70); x.quadraticCurveTo(300 + a * 120, 120, 300 + a * 170, 240); x.stroke(); } x.fillStyle = 'rgba(255,240,220,.14)'; x.beginPath(); x.ellipse(250, 130, 40, 70, -.3, 0, TAU); x.fill(); x.restore();
    card(x, cutPoly([[244, 104], [356, 104], [370, 236], [230, 236]], sd + 4, 3, 1), who.shield || '#d9b04a', { lw: 4 });
    x.save(); x.font = '90px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1a1612'; x.fillText(String(who.badge ?? 31), 300, 176); x.restore();
    card(x, cutPoly([[282, 50], [318, 50], [330, 80], [270, 80]], sd + 5, 2, 1), '#d9b04a', { lw: 3 });
  } else if (who.hat === 'sailor') {
    // the navy "dixie cup": a white canvas cap, upturned brim, a top seam
    const col = who.hatCol || '#f4f2ea';
    const cr = cutPoly([[176, 120], [424, 120], [440, 238], [160, 238]], sd + 1, 4, 1.2); card(x, cr, col, { lw: 5 });
    x.save(); path(x, cr); x.clip(); x.fillStyle = 'rgba(80,90,110,.16)'; x.fillRect(370, 110, 80, 140); x.strokeStyle = 'rgba(80,90,110,.3)'; x.lineWidth = 2; x.beginPath(); x.moveTo(170, 150); x.lineTo(430, 150); x.stroke(); x.restore();
    card(x, cutEllipse(300, 122, 126, 16, sd + 3, 24, .02), shade(col, .95), { lw: 4 });
    const br = cutPoly([[130, 196], [470, 196], [480, 258], [120, 258]], sd + 2, 6, 2); card(x, br, col, { lw: 5 });
    x.save(); path(x, br); x.clip(); x.strokeStyle = 'rgba(80,90,110,.35)'; x.lineWidth = 2; for (const y of [212, 228, 244]) { x.beginPath(); x.moveTo(120, y); x.lineTo(480, y); x.stroke(); } x.restore();
  } else if (who.hat === 'boater') {
    const straw = who.hatCol || '#e2c47e';
    card(x, cutEllipse(300, 244, 262, 30, sd + 2, 30, .02), straw, { lw: 4 });
    const cr = cutPoly([[160, 140], [440, 140], [444, 238], [156, 238]], sd + 1, 4, 1.2); card(x, cr, straw, { lw: 5 });
    x.save(); path(x, cr); x.clip(); x.strokeStyle = 'rgba(120,80,30,.35)'; x.lineWidth = 2; for (let y = 146; y < 240; y += 9) { x.beginPath(); x.moveTo(150, y); x.lineTo(450, y + 2); x.stroke(); } x.fillStyle = who.band || '#1e2a52'; x.fillRect(150, 198, 300, 32); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(390, 130, 60, 120); x.restore();
    path(x, cr); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    card(x, cutEllipse(300, 142, 140, 16, sd + 3, 24, .02), shade(straw, 1.05), { lw: 4 });
  } else if (who.hat === 'cloche') {
    const col = who.hatCol || '#7a2e3a';
    const bl = cutPoly([[56, 322], [104, 282], [140, 180], [200, 96], [300, 64], [400, 96], [460, 180], [496, 282], [544, 322], [470, 336], [300, 310], [130, 336]], sd + 1, 3, 2);
    card(x, bl, col, { lw: 5 });
    x.save(); path(x, bl); x.clip(); x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(470, 200, 90, 160, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,240,220,.14)'; x.beginPath(); x.ellipse(220, 120, 90, 34, -.3, 0, TAU); x.fill(); felt(x, W, H, sd);
    x.fillStyle = who.band || '#1e1a2a'; x.beginPath(); x.moveTo(110, 236); x.quadraticCurveTo(300, 214, 490, 236); x.lineTo(500, 266); x.quadraticCurveTo(300, 244, 100, 266); x.fill(); x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.moveTo(56, 322); x.lineTo(104, 282); x.quadraticCurveTo(300, 262, 496, 282); x.lineTo(544, 322); x.fill(); x.restore();
    path(x, bl); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; card(x, cutEllipse(450 + Math.cos(a) * 18, 240 + Math.sin(a) * 18, 16, 16, sd + 10 + i, 10, .05), who.flower || '#f2e6d0', { lw: 2.5 }); }
    card(x, cutEllipse(450, 240, 10, 10, sd + 20, 10, .05), '#d9a93a', { lw: 2.5 });
  } else if (who.hat === 'captain') {
    // a merchant captain's peaked cap: a soft flat crown, a black leather peak, a gold band and badge
    const col = who.hatCol || '#1a2034';
    const cr = cutPoly([[110, 130], [490, 130], [470, 206], [130, 206]], sd + 1, 4, 1.5); card(x, cr, col, { lw: 5 });
    x.save(); path(x, cr); x.clip(); x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(110, 130, 380, 18); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(400, 120, 100, 100); felt(x, W, H, sd); x.restore();
    card(x, cutPoly([[150, 196], [450, 196], [446, 236], [154, 236]], sd + 2, 4, 1), who.band || '#1e1a18', { lw: 4 });
    x.fillStyle = '#d9b04a'; x.fillRect(150, 202, 300, 7); x.fillRect(150, 224, 300, 7);
    card(x, cutEllipse(300, 172, 30, 24, sd + 4, 14, .05), '#d9b04a', { lw: 3.5 }); x.fillStyle = '#1a2034'; x.beginPath(); x.moveTo(300, 156); x.lineTo(310, 176); x.lineTo(290, 176); x.fill();
    const pk = cutPoly([[160, 232], [440, 232], [420, 262], [300, 278], [180, 262]], sd + 3, 6, 1.2); card(x, pk, '#0e0c0a', { lw: 4 });
    x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.ellipse(250, 248, 60, 6, 0, 0, TAU); x.fill();
  } else if (who.hat === 'bicorne') {
    // a black felt bicorne worn side to side (Napoleon, officers 1780-1830): a wide crescent, a tricolour cockade, gold edging
    const col = who.hatCol || '#121014';
    const bc = cutPoly([[20, 262], [70, 196], [150, 120], [240, 84], [300, 78], [360, 84], [450, 120], [530, 196], [580, 262], [470, 240], [300, 228], [130, 240]], sd + 1, 4, 1.5);
    card(x, bc, col, { lw: 5 });
    x.save(); path(x, bc); x.clip(); x.fillStyle = 'rgba(255,255,255,.09)'; x.beginPath(); x.ellipse(220, 140, 120, 30, -.35, 0, TAU); x.fill(); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(430, 60, 170, 220); felt(x, W, H, sd); x.restore();
    x.strokeStyle = who.band || '#c9a24a'; x.lineWidth = 7; x.beginPath(); x.moveTo(34, 256); x.quadraticCurveTo(300, 210, 566, 256); x.stroke();
    card(x, cutEllipse(300, 176, 40, 40, sd + 4, 16, .05), '#1f3f8f', { lw: 3.5 }); card(x, cutEllipse(300, 176, 27, 27, sd + 5, 14, .05), '#f2ede2', { lw: 2.5 }); card(x, cutEllipse(300, 176, 14, 14, sd + 6, 12, .05), '#b8262b', { lw: 2 });
  } else if (who.hat === 'ushanka') {
    // a Soviet fur hat: a cloth crown, a deep fur band turned up all round, the ear flaps down and tied under the chin (or up)
    const fur = who.hatCol || '#5a4632', cl = who.hatCloth || '#2e2a26';
    const dm = []; for (let i = 0; i <= 22; i++) { const a = Math.PI + i / 22 * Math.PI; dm.push([300 + Math.cos(a) * 190, 214 + Math.sin(a) * 140]); }
    card(x, cutPoly(dm, sd + 1, 2, 2), cl, { lw: 5 });
    const furry = (poly, s2) => { const P2 = cutPoly(poly, s2, 6, 5); card(x, P2, fur, { lw: 4.5 }); x.save(); path(x, P2); x.clip(); const R = mulberry(s2); for (let k = 0; k < 260; k++) { x.strokeStyle = R() < .5 ? 'rgba(255,240,210,.22)' : 'rgba(0,0,0,.3)'; x.lineWidth = 2 + R() * 2; const px = 40 + R() * 520, py = R() * 300; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - .5) * 8, py + 8 + R() * 10); x.stroke(); } x.restore(); };
    furry([[96, 150], [504, 150], [516, 252], [84, 252]], sd + 2);
    if (who.flaps !== 'up') for (const s2 of [-1, 1]) furry([[300 + s2 * 160, 220], [300 + s2 * 222, 220], [300 + s2 * 214, 296], [300 + s2 * 170, 298]], sd + 4 + s2);
  } else if (who.hat === 'knit') {
    // a sailor's knitted wool cap, rolled at the brim
    const col = who.hatCol || '#8a2a22';
    const dm = []; for (let i = 0; i <= 22; i++) { const a = Math.PI + i / 22 * Math.PI; dm.push([300 + Math.cos(a) * 200, 240 + Math.sin(a) * 150]); }
    const d = cutPoly(dm, sd + 1, 2, 2); card(x, d, col, { lw: 5 });
    x.save(); path(x, d); x.clip(); x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 3; for (let i = -8; i <= 8; i++) { x.beginPath(); x.moveTo(300 + i * 26, 250); x.quadraticCurveTo(300 + i * 18, 160, 300 + i * 6, 90); x.stroke(); } x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(400, 80, 120, 180); x.restore();
    const rb = cutPoly([[96, 200], [504, 200], [508, 262], [92, 262]], sd + 2, 6, 2); card(x, rb, shade(col, .85), { lw: 4.5 });
    x.save(); path(x, rb); x.clip(); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 3; for (let i = 0; i < 26; i++) { x.beginPath(); x.moveTo(100 + i * 16, 202); x.lineTo(100 + i * 16, 262); x.stroke(); } x.restore();
  } else if (who.hat === 'souwester') {
    // an oilskin sou'wester: a round crown, the long brim sloping down at the back
    const col = who.hatCol || '#d9a93a';
    card(x, cutPoly([[40, 250], [140, 214], [300, 206], [460, 214], [576, 262], [560, 292], [300, 262], [60, 284]], sd + 2, 5, 1.5), shade(col, .9), { lw: 4.5 });
    const dm = []; for (let i = 0; i <= 22; i++) { const a = Math.PI + i / 22 * Math.PI; dm.push([300 + Math.cos(a) * 170, 232 + Math.sin(a) * 150]); }
    const d = cutPoly(dm, sd + 1, 2, 1.5); card(x, d, col, { lw: 5 });
    x.save(); path(x, d); x.clip(); x.strokeStyle = 'rgba(80,50,10,.35)'; x.lineWidth = 3; for (const a of [-.8, 0, .8]) { x.beginPath(); x.moveTo(300, 84); x.quadraticCurveTo(300 + a * 120, 140, 300 + a * 160, 236); x.stroke(); } x.fillStyle = 'rgba(255,255,240,.3)'; x.beginPath(); x.ellipse(240, 140, 34, 60, -.3, 0, TAU); x.fill(); x.restore();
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
  if (who.hairStyle === 'bob') card(x, cutPoly([[260 - rx * .98, 140], [260, 24], [260 + rx * .98, 140], [260 + rx * 1.08, 340], [260 + rx * .8, 362], [260 + rx * .62, 320], [260 - rx * .62, 320], [260 - rx * .8, 362], [260 - rx * 1.08, 340]], sdd + 1, 3, 3), HAIR, { lw: 4 });
  if (who.hairStyle === 'bun') { card(x, cutEllipse(260, 44, 74, 56, sdd + 1, 20, .04), HAIR, { lw: 4 }); x.strokeStyle = 'rgba(255,230,190,.3)'; x.lineWidth = 3; x.beginPath(); x.arc(250, 40, 40, 3.6, 5.6); x.stroke(); }
  if (who.hairStyle === 'long') card(x, cutPoly([[260 - rx * .95, 150], [260, 20], [260 + rx * .95, 150], [260 + rx * 1.02, 400], [260 - rx * 1.02, 400]], sdd + 1, 4, 4), HAIR, { lw: 4 });
  // ears
  if (who.hat !== 'coif' && who.hat !== 'hood') for (const s of [-1, 1]) { card(x, cutEllipse(260 + s * (rx - 8), 250, 34, 46, sdd + 70 + s, 16, .03), SK, { lw: 4 }); x.beginPath(); x.arc(260 + s * (rx - 8), 252, 16, s > 0 ? -1.2 : 1.9, s > 0 ? 1.2 : 4.4); x.lineWidth = 3; x.strokeStyle = 'rgba(120,60,40,.6)'; x.stroke(); }
  // side hair
  if (who.hairStyle !== 'none' && who.hat !== 'coif' && who.hat !== 'hood') for (const s of [-1, 1]) {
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
  if (who.hairStyle === 'bob') { card(x, cutPoly([[260 - rx, 40], [260 + rx, 40], [260 + rx * .96, 150], [260 + rx * .5, 100], [260 - rx * .2, 120], [260 - rx * .7, 96], [260 - rx * .96, 160]], sdd + 2, 3, 2.5), HAIR, { lw: 4 }); x.strokeStyle = 'rgba(255,230,190,.3)'; x.lineWidth = 3; x.beginPath(); x.moveTo(260 - rx * .6, 70); x.quadraticCurveTo(260, 50, 260 + rx * .6, 80); x.stroke(); }
  if (who.hairStyle === 'slick') { card(x, cutPoly([[260 - rx * .96, 150], [260 - rx * .9, 70], [260 - rx * .3, 30], [260 + rx * .5, 34], [260 + rx * .96, 110], [260 + rx * .9, 150], [260 + rx * .6, 92], [260 - rx * .1, 84], [260 - rx * .7, 110]], sdd + 2, 3, 2), HAIR, { lw: 4 }); x.strokeStyle = 'rgba(255,240,220,.35)'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(260 - rx * .5 + i * 30, 50 + i * 2); x.quadraticCurveTo(260 + i * 20, 46, 260 + rx * .6, 90 - i * 4); x.stroke(); } }
  if (who.hairStyle === 'bun') { for (const sg of [-1, 1]) card(x, cutPoly([[262, 30], [260 + sg * rx * .7, 50], [260 + sg * rx * .98, 150], [260 + sg * rx * .7, 126], [260 + sg * rx * .3, 80], [262, 76]], sdd + 2 + sg, 3, 2), HAIR, { lw: 4 }); x.strokeStyle = 'rgba(255,230,190,.3)'; x.lineWidth = 3; for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(264, 44); x.quadraticCurveTo(260 + sg * rx * .6, 60, 260 + sg * rx * .85, 128); x.stroke(); } }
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
  // mask: a cloth band across the eyes with eye holes (face.mask: true or a colour)
  if (F.mask) { const MC = typeof F.mask === 'string' ? F.mask : '#17151a', band = cutPoly([[260 - rx * 1.02, 150], [260 + rx * 1.02, 150], [260 + rx * 1.0, 272], [262, 262], [260 - rx * 1.0, 272]], sdd + 91, 3, 2);
    x.save(); path(x, band); x.fillStyle = MC; x.fill();
    x.globalCompositeOperation = 'destination-out'; for (const ex of [212, 308]) { x.beginPath(); x.ellipse(ex + shake, 216, 30, 22, 0, 0, TAU); x.fill(); } x.restore();
    // the eyes show through the holes: redraw a pupil in each
    for (const ex of [212, 308]) { x.beginPath(); x.ellipse(ex + shake, 216, 30, 22, 0, 0, TAU); x.fillStyle = '#fbf8f1'; x.fill(); x.beginPath(); x.arc(ex + shake + look[0] * 10, 220 + look[1] * 8, 11, 0, TAU); x.fillStyle = INK; x.fill(); }
    path(x, band); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); for (const ex of [212, 308]) { x.beginPath(); x.ellipse(ex + shake, 216, 30, 22, 0, 0, TAU); x.lineWidth = 4; x.stroke(); }
    for (const s2 of [-1, 1]) { x.beginPath(); x.moveTo(260 + s2 * rx * .98, 200); x.quadraticCurveTo(260 + s2 * (rx + 40), 214, 260 + s2 * (rx + 30), 250); x.lineWidth = 10; x.strokeStyle = MC; x.stroke(); } }
  // nose
  x.beginPath(); x.ellipse(266 + shake, 300, 20, 8, 0, 0, TAU); x.fillStyle = 'rgba(170,95,65,.16)'; x.fill();
  x.beginPath(); x.moveTo(262 + shake, 270); x.quadraticCurveTo(284 + shake + (F.bigNose ? 14 : 0), 292 + (F.bigNose ? 8 : 0), 262 + shake, 300 + (F.bigNose ? 6 : 0)); x.lineWidth = 4; x.strokeStyle = 'rgba(120,60,40,.8)'; x.stroke();
  // moustache (over the mouth area, under the nose)
  const mx = 262 + shake, my = 344;
  // mouth
  const inside = (pathFn, teeth = true, tongue = true) => {
    x.save(); pathFn(); x.fillStyle = '#2a0f0d'; x.fill(); x.clip();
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
  else if (E.mouth === 'gape') inside(() => { x.beginPath(); x.ellipse(mx, my + 18, 32, 40, 0, 0, TAU); }, true, false);   // no tongue: under a moustache it read as sticking the tongue out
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
export const PROP_SIZE = { flag: [200, 360], bowler: [300, 200], pitchfork: [110, 420], umbrella: [420, 800], hatoff: [300, 150], binoculars: [180, 120], whip: [40, 300], shovel: [80, 400], drum: [220, 200], stick: [60, 180], pipe: [40, 240], book: [200, 150], torch: [80, 300], shoe: [140, 90],
  dagger: [60, 240], sword: [80, 520], lantern: [140, 240], letter: [200, 150], purse: [150, 150], cup: [110, 130] };
export function drawProp(x, kind) {
  const D = PROP_SIZE[kind];
  const [W, H] = D; begin(x, W, H);
  if (kind === 'drum') {   // tabor: wood shell with rope tension, skin head seen from the side
    card(x, cutPoly([[20, 40], [200, 40], [200, 180], [20, 180]], 1, 4, 2), '#9b5b30', { lw: 4 });
    x.strokeStyle = '#e8d8b0'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(26 + i * 30, 46); x.lineTo(56 + i * 30, 174); x.moveTo(56 + i * 30, 46); x.lineTo(26 + i * 30, 174); x.stroke(); }
    card(x, cutPoly([[14, 30], [206, 30], [206, 50], [14, 50]], 2, 4, 1), '#6b3a1e', { lw: 3 }); card(x, cutPoly([[14, 170], [206, 170], [206, 190], [14, 190]], 3, 4, 1), '#6b3a1e', { lw: 3 });
    return { W, H, ax: 110, ay: 30 };
  }
  if (kind === 'flag') { card(x, cutPoly([[16, 10], [26, 10], [26, 352], [16, 352]], 71, 3, .4), '#c8a070', { lw: 2.5 }); const fl = cutPoly([[26, 14], [190, 26], [180, 80], [194, 136], [26, 130]], 72, 3, 2); card(x, fl, '#c8261e', { lw: 4 }); x.save(); path(x, fl); x.clip(); x.fillStyle = 'rgba(0,0,0,.18)'; for (const fx of [70, 130]) { x.beginPath(); x.ellipse(fx, 80, 14, 70, 0, 0, TAU); x.fill(); } x.restore(); return { W, H, ax: 21, ay: 300 }; }
  if (kind === 'bowler') { const dm = []; for (let i = 0; i <= 20; i++) { const a = Math.PI + i / 20 * Math.PI; dm.push([150 + Math.cos(a) * 90, 150 + Math.sin(a) * 100]); } card(x, cutPoly(dm, 81, 1, 1), '#1e1a18', { lw: 4 }); x.fillStyle = 'rgba(255,240,220,.16)'; x.beginPath(); x.ellipse(120, 90, 26, 40, -.3, 0, TAU); x.fill(); card(x, cutEllipse(150, 154, 140, 18, 82, 24, .02), '#2a2622', { lw: 4 }); return { W, H, ax: 150, ay: 150 }; }
  if (kind === 'pitchfork') { card(x, cutPoly([[50, 60], [60, 60], [60, 410], [50, 410]], 41, 3, .5), '#a8784a', { lw: 3 }); card(x, cutPoly([[18, 52], [92, 52], [92, 66], [18, 66]], 42, 2, .5), '#5a5a60', { lw: 3 }); for (const tx of [22, 46, 70, 88]) card(x, cutPoly([[tx - 4, 4], [tx + 4, 4], [tx + 4, 60], [tx - 4, 60]], 43 + tx, 2, .4), '#6a6a72', { lw: 2.5 }); return { W, H, ax: 55, ay: 250 }; }
  if (kind === 'umbrella') { const cn = []; for (let i = 0; i <= 16; i++) { const a = Math.PI + i / 16 * Math.PI; cn.push([210 + Math.cos(a) * 200, 200 + Math.sin(a) * 150]); } for (let i = 7; i >= 0; i--) cn.push([10 + i * 50 + 25, 200 + (i % 2 ? 0 : 14)]); card(x, cutPoly(cn, 51, 1, 1.5), '#16141a', { lw: 4 }); x.save(); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 3; for (const a of [-1.2, -.6, 0, .6, 1.2]) { x.beginPath(); x.moveTo(210, 52); x.quadraticCurveTo(210 + Math.sin(a) * 120, 120, 210 + Math.sin(a) * 196, 200); x.stroke(); } x.restore(); x.fillStyle = 'rgba(160,190,220,.25)'; x.beginPath(); x.ellipse(150, 110, 70, 30, -.5, 0, TAU); x.fill(); card(x, cutPoly([[205, 40], [215, 40], [215, 760], [205, 760]], 52, 3, .4), '#2a2420', { lw: 2.5 }); x.beginPath(); x.arc(196, 760, 14, 0, Math.PI); x.lineWidth = 10; x.strokeStyle = INK; x.stroke(); x.lineWidth = 6; x.strokeStyle = '#4a3020'; x.stroke(); card(x, cutEllipse(210, 40, 8, 10, 53, 8, .1), '#2a2420', { lw: 2.5 }); return { W, H, ax: 210, ay: 740 }; }
  if (kind === 'hatoff') { card(x, cutEllipse(150, 110, 140, 22, 61, 24, .02), '#e2c47e', { lw: 4 }); card(x, cutPoly([[70, 40], [230, 40], [232, 104], [68, 104]], 62, 3, 1), '#e2c47e', { lw: 4 }); x.fillStyle = '#1e2a52'; x.fillRect(70, 74, 162, 22); x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(70, 74, 162, 22); return { W, H, ax: 150, ay: 100 }; }
  if (kind === 'binoculars') { for (const bx of [46, 134]) { card(x, cutPoly([[bx - 30, 20], [bx + 30, 20], [bx + 34, 100], [bx - 34, 100]], bx, 3, 1), '#2a2622', { lw: 4 }); card(x, cutEllipse(bx, 100, 30, 12, bx + 1, 16, .05), '#6a8aa0', { lw: 3 }); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(bx - 22, 30, 6, 60); } card(x, cutPoly([[70, 40], [110, 40], [110, 64], [70, 64]], 5, 1, .5), '#8a7a60', { lw: 3 }); return { W, H, ax: 90, ay: 60 }; }
  if (kind === 'whip') { card(x, cutPoly([[16, 10], [24, 10], [22, 290], [18, 290]], 31, 3, .4), '#3a2a1e', { lw: 2.5 }); card(x, cutPoly([[12, 230], [28, 230], [28, 296], [12, 296]], 32, 2, .6), '#6a4a2a', { lw: 3 }); card(x, cutPoly([[14, 0], [34, 4], [24, 22], [12, 16]], 33, 1, .5), '#2a1e16', { lw: 2.5 }); return { W, H, ax: 20, ay: 260 }; }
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
  if (kind === 'dagger') {   // a short blade pointing up out of the fist
    card(x, cutPoly([[30, 6], [42, 40], [40, 150], [20, 150], [18, 40]], 51, 2, .5), '#c8ccd2', { lw: 3 });
    x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(30, 20); x.lineTo(30, 140); x.stroke();
    card(x, cutPoly([[4, 150], [56, 150], [56, 166], [4, 166]], 52, 2, .5), '#c9a35a', { lw: 3 });
    card(x, cutPoly([[22, 166], [38, 166], [38, 226], [22, 226]], 53, 2, .5), '#4a2a1a', { lw: 3 });
    card(x, cutEllipse(30, 230, 10, 10, 54, 10), '#c9a35a', { lw: 3 });
    return { W, H, ax: 30, ay: 196 };
  }
  if (kind === 'sword') {
    card(x, cutPoly([[40, 6], [52, 30], [50, 400], [30, 400], [28, 30]], 55, 3, .5), '#c8ccd2', { lw: 3 });
    x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(40, 24); x.lineTo(40, 390); x.stroke();
    card(x, cutPoly([[6, 400], [74, 400], [74, 418], [6, 418]], 56, 2, .5), '#c9a35a', { lw: 3 });
    card(x, cutPoly([[32, 418], [48, 418], [48, 494], [32, 494]], 57, 2, .5), '#3a2418', { lw: 3 });
    card(x, cutEllipse(40, 500, 12, 12, 58, 10), '#c9a35a', { lw: 3 });
    return { W, H, ax: 40, ay: 456 };
  }
  if (kind === 'lantern') {   // hangs from the hand by its ring: iron frame, glowing glass
    x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.arc(70, 22, 16, 0, TAU); x.stroke();
    card(x, cutPoly([[40, 40], [100, 40], [112, 70], [28, 70]], 61, 2, .5), '#2a2a2e', { lw: 3 });
    const gl = cutPoly([[36, 70], [104, 70], [104, 190], [36, 190]], 62, 2, .5); card(x, gl, '#ffd27a', { lw: 4 });
    x.save(); path(x, gl); x.clip(); const g = x.createRadialGradient(70, 130, 4, 70, 130, 70); g.addColorStop(0, '#fff6d0'); g.addColorStop(1, 'rgba(255,170,60,.4)'); x.fillStyle = g; x.fillRect(30, 66, 80, 130); x.restore();
    x.strokeStyle = '#2a2a2e'; x.lineWidth = 6; for (const lx of [36, 70, 104]) { x.beginPath(); x.moveTo(lx, 70); x.lineTo(lx, 190); x.stroke(); }
    card(x, cutPoly([[28, 190], [112, 190], [104, 214], [36, 214]], 63, 2, .5), '#2a2a2e', { lw: 3 });
    return { W, H, ax: 70, ay: 24 };
  }
  if (kind === 'letter') {   // a folded letter with a red wax seal
    card(x, cutPoly([[10, 20], [190, 14], [194, 130], [12, 136]], 64, 3, 1), '#f2e8cc', { lw: 4 });
    x.strokeStyle = 'rgba(60,40,30,.55)'; x.lineWidth = 3; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(30, 40 + i * 18); x.lineTo(170 - (i % 2) * 30, 38 + i * 18); x.stroke(); }
    card(x, cutEllipse(150, 110, 16, 16, 65, 14), '#b3261e', { lw: 3 });
    return { W, H, ax: 30, ay: 110 };
  }
  if (kind === 'purse') {   // a leather coin purse tied at the neck, coins peeking
    card(x, cutPoly([[30, 50], [120, 50], [140, 110], [118, 144], [32, 144], [10, 110]], 66, 4, 2), '#7a4a2a', { lw: 4 });
    card(x, cutPoly([[50, 30], [100, 30], [96, 54], [54, 54]], 67, 2, 1), '#6a3a1e', { lw: 3 });
    for (const [cx, cy] of [[60, 70], [84, 64], [104, 74]]) card(x, cutEllipse(cx, cy, 14, 8, cx, 12), '#e8c45a', { lw: 3 });
    return { W, H, ax: 75, ay: 40 };
  }
  if (kind === 'cup') {   // a goblet (poison...)
    card(x, cutPoly([[10, 10], [100, 10], [86, 60], [62, 76], [62, 104], [84, 124], [26, 124], [48, 104], [48, 76], [24, 60]], 68, 3, 1), '#c9a35a', { lw: 4 });
    x.fillStyle = '#5a1a2a'; x.fillRect(16, 14, 78, 12);
    return { W, H, ax: 55, ay: 90 };
  }
  if (kind === 'shoe') { card(x, cutPoly([[20, 30], [100, 30], [130, 50], [128, 80], [8, 80], [6, 50]], 12, 3, 1.5), '#b3261e', { lw: 4 }); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2.4; for (const fx of [36, 56, 76, 96]) { x.beginPath(); x.moveTo(fx, 42); x.lineTo(fx + 2, 70); x.stroke(); } card(x, cutPoly([[6, 76], [130, 76], [130, 86], [6, 86]], 13, 4, .8), '#120f0c', { lw: 2.5, rim: false }); return { W, H, ax: 70, ay: 86 }; }
}
