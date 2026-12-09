// Sweet Kiss and the other racehorses, drawn as construction-paper cards in profile (facing +x), in parts so a rig can gallop:
//   body 900x460 (anchor: the middle of the back, 450,120), neck+head 560x600 (anchor: the base of the neck, 140,560),
//   leg 140x420 (anchor: the top, 70,14), tail 260x420 (anchor: the dock, 210,20).
// who = { coat, coatD, mane, blaze, socks: [fl, fr, hl, hr], cloth, clothNum, numCol, lashes, seed }
import { mulberry, TAU } from '/core/lib.js';
import { INK, cutEllipse, cutPoly, path, card, grain, begin } from './paper.js';

const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
const coatShade = (x, pts, who, W, H) => {
  x.save(); path(x, pts); x.clip();
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,235,200,.16)'); g.addColorStop(.45, 'rgba(255,235,200,0)'); g.addColorStop(.75, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.3)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const R = mulberry((who.seed || 5) + 3); x.strokeStyle = 'rgba(0,0,0,.08)'; x.lineWidth = 2;
  for (let i = 0; i < 70; i++) { const px = R() * W, py = R() * H; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 10 + R() * 8, py + 2); x.stroke(); }
  x.restore();
};

export function drawHorseBody(x, who) {
  const W = 900, H = 460; begin(x, W, H);
  const sd = who.seed || 5, coat = who.coat || '#8a4a26';
  // barrel: rump on the left, chest on the right; belly curve underneath
  const bd = cutPoly([[120, 190], [150, 120], [230, 82], [360, 96], [520, 100], [660, 86], [760, 110], [828, 170], [846, 250], [818, 330], [740, 370], [640, 372], [520, 352], [380, 356], [250, 360], [160, 330], [116, 270]], sd + 1, 4, 2.5);
  card(x, bd, coat, { lw: 5 });
  coatShade(x, bd, who, W, H);
  x.save(); path(x, bd); x.clip();
  x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.ellipse(230, 250, 110, 120, 0, 0, TAU); x.fill();         // hindquarter muscle
  x.fillStyle = 'rgba(255,235,200,.1)'; x.beginPath(); x.ellipse(220, 200, 70, 60, -.4, 0, TAU); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 3; x.beginPath(); x.moveTo(720, 140); x.quadraticCurveTo(700, 260, 740, 360); x.stroke();   // shoulder line
  x.beginPath(); x.moveTo(320, 340); x.quadraticCurveTo(420, 310, 560, 336); x.stroke();                                                        // ribs / belly
  x.restore();
  path(x, bd); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  if (who.cloth !== false) {
    // saddle cloth with the race number, the small racing saddle on top, the girth strap
    const cl = cutPoly([[420, 96], [612, 96], [620, 290], [410, 290]], sd + 4, 3, 1.5);
    card(x, cl, who.cloth || '#f4f0e4', { lw: 4.5 });
    x.save(); path(x, cl); x.clip(); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(410, 250, 220, 50); x.restore();
    x.font = '120px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = who.numCol || INK; x.fillText(String(who.clothNum ?? 7), 516, 200);
    card(x, cutPoly([[600, 104], [620, 104], [628, 370], [606, 370]], sd + 6, 3, 1), '#e8dcc0', { lw: 3 });
    card(x, cutPoly([[440, 80], [596, 80], [610, 112], [426, 112]], sd + 5, 3, 1.5), who.saddle || '#5a3420', { lw: 4 });
    x.fillStyle = 'rgba(255,240,220,.25)'; x.fillRect(450, 86, 120, 6);
  }
  if (who.harness) {
    // a cart horse's harness: back pad and belly band, the breast strap, the breeching around the quarters, brass fittings
    const lt = who.harness;
    card(x, cutPoly([[120, 200], [300, 176], [306, 200], [126, 226]], sd + 11, 3, 1), lt, { lw: 3.5 });
    card(x, cutPoly([[150, 290], [400, 300], [400, 322], [150, 314]], sd + 12, 3, 1), lt, { lw: 3.5 });
    card(x, cutPoly([[520, 84], [600, 84], [612, 120], [508, 120]], sd + 13, 3, 1.5), shade(lt, .8), { lw: 4 });
    card(x, cutPoly([[540, 110], [578, 110], [590, 368], [552, 368]], sd + 14, 3, 1), lt, { lw: 3.5 });
    card(x, cutPoly([[580, 230], [840, 220], [842, 246], [582, 256]], sd + 15, 3, 1), lt, { lw: 3.5 });
    for (const [bx, by] of [[560, 100], [302, 188], [566, 240], [410, 310]]) { x.beginPath(); x.arc(bx, by, 8, 0, TAU); x.fillStyle = '#d9b04a'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = INK; x.stroke(); }
  }
  grain(x, W, H);
  return { W, H, ax: 450, ay: 120 };
}

export function drawHorseHead(x, who, o = {}) {
  const W = 560, H = 600; begin(x, W, H);
  const sd = (who.seed || 5) * 3, coat = who.coat || '#8a4a26', mane = who.mane || '#1e1612';
  // mane behind the neck crest
  const mn = cutPoly([[30, 560], [60, 420], [130, 300], [230, 190], [300, 136], [330, 120], [300, 160], [240, 230], [180, 300], [120, 400], [90, 560]], sd + 1, 3, 4);
  card(x, mn, mane, { lw: 4 });
  x.save(); path(x, mn); x.clip(); x.strokeStyle = 'rgba(255,240,220,.18)'; x.lineWidth = 2; for (let i = 0; i < 18; i++) { x.beginPath(); x.moveTo(60 + i * 14, 520 - i * 22); x.lineTo(30 + i * 14, 540 - i * 22); x.stroke(); } x.restore();
  // neck
  const nk = cutPoly([[70, 580], [260, 580], [300, 430], [350, 300], [380, 220], [330, 150], [250, 200], [160, 320], [100, 440]], sd + 2, 4, 2.5);
  card(x, nk, coat, { lw: 5 }); coatShade(x, nk, who, W, H);
  x.save(); path(x, nk); x.clip(); x.strokeStyle = 'rgba(0,0,0,.2)'; x.lineWidth = 3; x.beginPath(); x.moveTo(250, 560); x.quadraticCurveTo(270, 400, 340, 260); x.stroke(); x.restore();
  path(x, nk); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  // ears
  for (const [ex, sh] of [[318, 0], [352, 1]]) { const er = cutPoly([[ex - 18, 112], [ex - 4 + sh * 6, 30], [ex + 18, 108]], sd + 3 + sh, 2, 1.5); card(x, er, shade(coat, sh ? 1 : .8), { lw: 4 }); }
  // head: long face down to the muzzle, jaw underneath
  const hd = cutPoly([[296, 108], [360, 82], [404, 96], [470, 190], [522, 270], [528, 316], [500, 344], [452, 346], [420, 316], [370, 280], [330, 250], [292, 200], [282, 150]], sd + 4, 3, 2);
  card(x, hd, coat, { lw: 5 }); coatShade(x, hd, who, W, H);
  x.save(); path(x, hd); x.clip();
  x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(340, 230, 46, 40, 0, 0, TAU); x.fill();        // cheek
  x.fillStyle = shade(coat, .7); x.beginPath(); x.ellipse(500, 320, 50, 34, .5, 0, TAU); x.fill();         // muzzle
  if (who.blaze) { x.fillStyle = '#f4efe2'; x.beginPath(); x.moveTo(370, 92); x.lineTo(396, 100); x.quadraticCurveTo(470, 200, 512, 292); x.lineTo(492, 300); x.quadraticCurveTo(430, 200, 370, 92); x.fill(); }
  x.restore(); path(x, hd); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  // forelock
  card(x, cutPoly([[318, 96], [372, 84], [378, 126], [356, 150], [336, 132], [320, 150]], sd + 5, 2, 2), mane, { lw: 3.5 });
  // eye (a big friendly cartoon eye), lashes for a mare
  const ex = 372, ey = 158, look = o.look || 0, dead = o.emo === 'dead', scared = o.emo === 'scared';
  const e = cutEllipse(ex, ey, 26, scared ? 30 : 24, sd + 6, 18, .02);
  card(x, e, '#fbf8f1', { lw: 4 });
  if (o.emo === 'sad' || o.emo === 'tired') { x.save(); path(x, e); x.clip(); x.fillStyle = '#2a1a10'; x.beginPath(); x.arc(ex + 6 + look * 6, ey + 6, 12, 0, TAU); x.fill(); x.fillStyle = coat; x.fillRect(ex - 30, ey - 30, 60, 26); x.restore(); x.beginPath(); x.moveTo(ex - 26, ey - 4); x.lineTo(ex + 26, ey - 4); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); }
  else { x.beginPath(); x.arc(ex + 6 + look * 6, ey + 2, scared ? 9 : 13, 0, TAU); x.fillStyle = '#2a1a10'; x.fill(); x.beginPath(); x.arc(ex + 2 + look * 6, ey - 3, 4, 0, TAU); x.fillStyle = '#fff'; x.fill(); }
  path(x, e); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
  if (who.lashes) { x.lineWidth = 4; x.lineCap = 'round'; for (const a of [-.9, -.5, -.1]) { x.beginPath(); x.moveTo(ex + Math.cos(a) * 26, ey + Math.sin(a) * 24); x.lineTo(ex + Math.cos(a) * 40, ey + Math.sin(a) * 38); x.stroke(); } }
  if (o.emo === 'sad') { x.fillStyle = '#9ad0f0'; x.beginPath(); x.moveTo(ex + 14, ey + 26); x.quadraticCurveTo(ex + 24, ey + 46, ex + 14, ey + 52); x.quadraticCurveTo(ex + 4, ey + 46, ex + 14, ey + 26); x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke(); }
  // nostril and mouth
  x.beginPath(); x.ellipse(506, 296, 9, 14, .5, 0, TAU); x.fillStyle = '#1a100c'; x.fill();
  x.beginPath(); x.moveTo(468, 336); x.quadraticCurveTo(500, 330, 520, 318); x.lineWidth = 3.5; x.strokeStyle = INK; x.stroke();
  // bridle: noseband, cheek strap, browband, the bit ring
  const lc = who.bridle || '#3a2214';
  x.lineCap = 'round'; x.lineWidth = 9; x.strokeStyle = INK;
  const strap = (pts) => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) x.lineTo(p[0], p[1]); x.lineWidth = 11; x.strokeStyle = INK; x.stroke(); x.lineWidth = 6; x.strokeStyle = lc; x.stroke(); };
  strap([[440, 236], [486, 222]]); strap([[436, 238], [420, 300]]); strap([[338, 112], [330, 250], [436, 238]]); strap([[310, 128], [392, 104]]);
  x.beginPath(); x.arc(452, 318, 11, 0, TAU); x.lineWidth = 5; x.strokeStyle = '#c9c4b8'; x.stroke();
  // rein back toward the rider
  if (o.rein !== false) { x.beginPath(); x.moveTo(452, 318); x.quadraticCurveTo(330, 380, 210, 330); x.lineWidth = 9; x.strokeStyle = INK; x.stroke(); x.lineWidth = 5; x.strokeStyle = lc; x.stroke(); }
  grain(x, W, H);
  return { W, H, ax: 140, ay: 560 };
}

export function drawHorseLeg(x, who, idx = 0) {
  const W = 140, H = 420; begin(x, W, H);
  const sd = (who.seed || 5) * 7 + idx, coat = who.coat || '#8a4a26', hind = idx >= 2;
  const lg = cutPoly(hind
    ? [[14, 0], [126, 0], [118, 120], [90, 200], [86, 300], [92, 350], [100, 384], [40, 384], [48, 350], [50, 300], [44, 200], [28, 120]]
    : [[22, 0], [118, 0], [104, 150], [88, 220], [88, 310], [96, 352], [102, 384], [42, 384], [48, 352], [50, 310], [50, 220], [40, 150]], sd, 3, 1.6);
  card(x, lg, idx % 2 ? shade(coat, .82) : coat, { lw: 4.5 }); coatShade(x, lg, who, W, H);
  x.save(); path(x, lg); x.clip();
  x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(84, 0, 60, H);
  if (who.socks && who.socks[idx]) { x.fillStyle = '#f4efe2'; x.beginPath(); x.moveTo(0, 300); x.quadraticCurveTo(70, 286, 140, 300); x.lineTo(140, 420); x.lineTo(0, 420); x.fill(); }
  else { x.fillStyle = 'rgba(20,12,8,.55)'; x.fillRect(0, 290, W, 130); }   // dark lower legs (bay points)
  x.restore(); path(x, lg); x.lineWidth = 4.5; x.strokeStyle = INK; x.stroke();
  card(x, cutPoly([[38, 380], [104, 380], [112, 412], [30, 412]], sd + 3, 2, 1), '#2a221c', { lw: 4 });
  x.fillStyle = 'rgba(255,240,220,.2)'; x.fillRect(44, 386, 30, 6);
  grain(x, W, H);
  return { W, H, ax: 70, ay: 14 };
}

export function drawHorseTail(x, who) {
  const W = 260, H = 420; begin(x, W, H);
  const sd = (who.seed || 5) * 11, mane = who.mane || '#1e1612';
  const tl = cutPoly([[190, 0], [236, 20], [230, 120], [200, 240], [170, 330], [120, 410], [90, 380], [60, 404], [70, 330], [110, 230], [150, 110], [176, 30]], sd, 3, 3);
  card(x, tl, mane, { lw: 4.5 });
  x.save(); path(x, tl); x.clip(); x.strokeStyle = 'rgba(255,240,220,.2)'; x.lineWidth = 2.4; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(200 - i * 4, 20); x.quadraticCurveTo(180 - i * 10, 200, 120 - i * 6, 400); x.stroke(); } x.restore();
  grain(x, W, H);
  return { W, H, ax: 210, ay: 20 };
}

// leg sockets on the body canvas (body pixels): front far/near, hind far/near; neck socket; tail socket
export const HORSE_SOCK = { legs: [[760, 290], [710, 300], [250, 280], [196, 292]], neck: [760, 200], tail: [140, 150] };
