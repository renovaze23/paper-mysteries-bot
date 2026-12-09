// Paper Mysteries: YouTube channel art in the Paper Mystery Cartoon style (construction-paper cut-outs, ink rims, grain).
//   ?m=banner  -> 2560x1440 (title, tagline and characters inside the 1546x423 safe area)
//   ?m=profile -> 800x800 (reads inside the circle crop)
import { mulberry, TAU } from '/core/lib.js';
import { INK, cv, cvHi, cutPoly, cutEllipse, card, grain, path } from '../dancing-plague-1518/paper.js';
import * as C from '../dancing-plague-1518/cast.js';

const W = innerWidth, H = innerHeight, cnv = document.getElementById('c'); cnv.width = W; cnv.height = H;
const x = cnv.getContext('2d'), M = new URLSearchParams(location.search).get('m') || 'banner';

const CAST = {
  troffea: { kind: 'dress', main: '#9a4a32', dark: '#6e3020', accent: '#3f5a8a', apron: '#efe8d6', skin: '#f2d0ae', hair: '#7a4a28', hairStyle: 'none', hat: 'coif', face: { lashes: true, freckles: true, iris: '#4a6a8a' }, hose: '#d9d0ba', shoe: '#b3261e', seed: 11 },
  doc1: { kind: 'robe', main: '#1e1a1c', skin: '#f0cfae', hair: '#d4d0c8', hairStyle: 'bald', hat: 'doctor', face: { beard: true, wrinkles: true, iris: '#5a6a5a' }, hose: '#1a1a1a', shoe: '#1a1410', seed: 31 },
  drummer: { kind: 'jerkin', main: '#b3261e', dark: '#7a1a14', accent: '#e8c45a', slash: '#e8c45a', skin: '#f2d0ae', hair: '#c88a3a', hairStyle: 'tufts', hat: 'feather', hatCol: '#2a3a5a', face: { freckles: true }, hose: '#e8c45a', shoe: '#2e241c', garter: '#b3261e', seed: 41 },
  baker: { kind: 'tunic', main: '#8a7a5a', dark: '#5e5240', apron: '#f2ece0', skin: '#efc4a0', hair: '#3a2a1e', hairStyle: 'bald', hat: 'flatcap', hatCol: '#e8e0d0', face: { moustache: true, bigNose: true, headW: 1.06 }, hose: '#5a4a3a', shoe: '#2e241c', seed: 21 },
};

// ---------- a paper character composed in 2D from the film's own part drawings (600 px per metre) ----------
function part(w, h, draw) { const c = cvHi(w, h, 2); const info = draw(c.getContext('2d')); return { c, info }; }
function charCanvas(who, o = {}) {
  const S = 1, CW = 1400, CH = 1500, ox = CW / 2, oy = 1380;                 // feet at (ox, oy)
  const c = cv(CW, CH), k = c.getContext('2d');
  const body = part(420, 720, q => C.drawBody(q, who));
  const head = part(520, 440, q => C.drawHead(q, who, { emo: o.emo || 'happy', look: o.look || [0, 0], k: 3 }));
  const hat = who.hat && who.hat !== 'none' ? part(600, C.hatH(who), q => C.drawHat(q, who)) : null;
  const armL = part(160, 440, q => C.drawArm(q, 1, who)), armR = part(160, 440, q => C.drawArm(q, -1, who));
  const legL = part(130, 180, q => C.drawLeg(q, 0, who)), legR = part(130, 180, q => C.drawLeg(q, 1, who));
  const put = (p, px, py, rot = 0) => { k.save(); k.translate(px, py); k.rotate(rot); k.drawImage(p.c, -p.info.ax, -p.info.ay, p.info.W, p.info.H); k.restore(); };
  const hop = o.hop || 0;
  k.save(); k.translate(ox, oy - hop); k.rotate(o.tilt || 0); k.translate(-ox, -(oy - hop));
  // 3D rotation.z (counter-clockwise, y up) becomes a negative canvas rotation (y down)
  put(legL, ox - 38, oy - hop - 166, -(o.legL || 0)); put(legR, ox + 40, oy - hop - 166, -(o.legR || 0));
  put(body, ox, oy - hop);
  const neckY = oy - hop - 645, hatY = who.hat === 'coif' || who.hat === 'doctor' ? 300 : 330;
  k.save(); k.translate(ox, neckY); k.rotate(-(o.head || 0)); put(head, 0, 0); if (hat) put(hat, 0, -hatY); k.restore();
  const sw = who.kind === 'robe' ? 129 : 120;
  put(armL, ox - sw, oy - hop - 612, -(o.armL || 0)); put(armR, ox + sw, oy - hop - 612, -(o.armR || 0));
  if (o.prop) o.prop(k, ox, oy - hop);
  k.restore();
  return { c, ox, oy };
}
// place a character canvas with a lifted-paper shadow
function placeChar(ch, fx, fy, scale) {
  x.save(); x.shadowColor = 'rgba(10,6,20,.55)'; x.shadowBlur = 18 * scale * 2; x.shadowOffsetX = 10 * scale * 2; x.shadowOffsetY = 14 * scale * 2;
  x.drawImage(ch.c, fx - ch.ox * scale, fy - ch.oy * scale, ch.c.width * scale, ch.c.height * scale); x.restore();
}

// ---------- paper scenery ----------
function sky(top, mid, hor) { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(.38, mid); g.addColorStop(.62, hor); g.addColorStop(1, hor); x.fillStyle = g; x.fillRect(0, 0, W, H); }
function stars(n, seed, y1 = H * .6, scale = 1) {
  const R = mulberry(seed);
  for (let i = 0; i < n; i++) {
    const sx = R() * W, sy = R() * y1, r = (2 + R() * 5) * scale;
    if (R() < .18) {   // a few cut-paper four-point stars
      const pts = []; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, rr = k % 2 ? r * .9 : r * 3; pts.push([sx + Math.cos(a) * rr, sy + Math.sin(a) * rr]); }
      card(x, cutPoly(pts, seed + i, 1, .4), '#f6e7b8', { lw: 2 }); x.lineWidth = 2; x.strokeStyle = INK; path(x, pts); x.stroke();
    } else { x.beginPath(); x.arc(sx, sy, r * .6, 0, TAU); x.fillStyle = `rgba(250,240,210,${.4 + R() * .5})`; x.fill(); }
  }
}
function moon(cx, cy, r, crescent = true) {
  x.save(); x.shadowColor = 'rgba(255,220,150,.55)'; x.shadowBlur = r * .6;
  const m = cutEllipse(cx, cy, r, r, 7, 60, .008); card(x, m, '#f4e6bf', { lw: 5 }); x.restore();
  x.save(); path(x, m); x.clip();
  x.fillStyle = 'rgba(190,160,110,.35)'; for (const [dx, dy, rr] of [[-.3, -.2, .18], [.25, .3, .12], [.1, -.4, .08], [-.1, .35, .1]]) { x.beginPath(); x.arc(cx + dx * r, cy + dy * r, rr * r, 0, TAU); x.fill(); }
  if (crescent) { x.fillStyle = 'rgba(30,24,60,.0)'; }
  x.restore();
  x.lineWidth = 6; x.strokeStyle = INK; path(x, m); x.stroke();
}
function roofline(y0, h, seed, col, winCol, spireX = null, scale = 1) {
  // a row of gable-fronted houses as one paper cut, lit windows punched through
  const R = mulberry(seed), pts = [[-20, H + 20], [-20, y0]]; const wins = [], hs = [];
  let px = -20;
  while (px < W + 20) {
    const w = (140 + R() * 120) * scale, hh = (h * (.65 + R() * .35)), gy = y0 + h - hh;
    pts.push([px, gy + .45 * w * .9], [px + w / 2, gy - .2 * w], [px + w, gy + .45 * w * .9]);
    if (R() < .3) pts.push([px + w * .8, gy + .2 * w], [px + w * .8, gy - .15 * w], [px + w * .9, gy - .15 * w], [px + w * .9, gy + .3 * w]);   // chimney
    for (let r = 0; r < 3; r++) for (let cI = 0; cI < 2; cI++) if (R() < .55) wins.push([px + w * (.28 + cI * .3), gy + w * .55 + r * w * .42, w * .14, w * .2]);
    hs.push([px, gy + .45 * w * .9, w]); px += w;
  }
  if (spireX != null) { const sb = y0 - h * .1; pts.splice(2, 0); }
  pts.push([W + 20, y0], [W + 20, H + 20]);
  const cutp = cutPoly(pts, seed + 1, 1, 1.5); card(x, cutp, col, { lw: 6 });
  x.save(); path(x, cutp); x.clip();
  x.strokeStyle = 'rgba(14,8,18,.75)'; x.lineWidth = 5;
  for (const [hx, ey, w] of hs) { x.beginPath(); x.moveTo(hx, ey); x.lineTo(hx, H); x.moveTo(hx, ey + w * .02); x.lineTo(hx + w, ey + w * .02); x.moveTo(hx, ey + w * .48); x.lineTo(hx + w, ey + w * .48); x.moveTo(hx + w * .5, ey - w * .55); x.lineTo(hx + w * .5, ey); x.stroke(); }
  for (const [wx, wy, ww, wh] of wins) { x.fillStyle = winCol; x.fillRect(wx, wy, ww, wh); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(wx + ww / 2 - 2, wy, 4, wh); x.fillRect(wx, wy + wh / 2 - 2, ww, 4); x.save(); x.shadowColor = winCol; x.shadowBlur = 30; x.fillStyle = 'rgba(255,200,120,.12)'; x.fillRect(wx - 6, wy - 6, ww + 12, wh + 12); x.restore(); }
  grain(x, W, H, .5); x.restore();
  x.lineWidth = 6; x.strokeStyle = INK; path(x, cutp); x.stroke();
}
function spire(cx, base, h, w, col) {
  const pts = [[cx - w, base], [cx - w, base - h * .45], [cx - w * .7, base - h * .45], [cx - w * .7, base - h * .62], [cx - w * .45, base - h * .62], [cx, base - h], [cx + w * .45, base - h * .62], [cx + w * .7, base - h * .62], [cx + w * .7, base - h * .45], [cx + w, base - h * .45], [cx + w, base]];
  const p = cutPoly(pts, 77, 2, 1.5); card(x, p, col, { lw: 5 });
  x.save(); path(x, p); x.clip(); x.fillStyle = 'rgba(255,200,120,.25)'; for (let i = 0; i < 3; i++) x.fillRect(cx - w * .5 + i * w * .38, base - h * .4, w * .16, h * .14); grain(x, W, H, .5); x.restore();
  x.lineWidth = 5; x.strokeStyle = INK; path(x, p); x.stroke();
}
function title(text, cx, cy, size, gold = []) {
  x.font = `${size}px "Lilita One"`; x.textBaseline = 'middle'; x.textAlign = 'left';
  const words = text.split(' '), sp = size * .28, ws = words.map(w => x.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  let px = cx - tot / 2;
  words.forEach((w, i) => {
    x.save(); x.translate(px + ws[i] / 2, cy); x.rotate((i % 2 ? 1 : -1) * .025);
    x.lineJoin = 'round';
    x.fillStyle = 'rgba(8,5,16,.6)'; x.fillText(w, -ws[i] / 2 + size * .05, size * .09);                  // paper shadow
    x.lineWidth = size * .2; x.strokeStyle = '#120d0a'; x.strokeText(w, -ws[i] / 2, 0);
    x.fillStyle = gold.includes(i) ? '#ffcf3a' : '#fff6e2'; x.fillText(w, -ws[i] / 2, 0);
    x.save(); x.globalCompositeOperation = 'source-atop'; x.restore();
    x.restore(); px += ws[i] + sp;
  });
}

function banner() {
  sky('#0d0f2a', '#2a2350', '#b0603e');
  stars(260, 3, H * .7, 1.4);
  moon(W * .74, H * .26, 120);
  // far hills and the town: three paper layers
  const hill = cutPoly([[-20, H], [-20, H * .5], [W * .2, H * .44], [W * .45, H * .49], [W * .7, H * .43], [W + 20, H * .48], [W + 20, H]], 5, 6, 4);
  card(x, hill, '#3d3566', { lw: 6 }); x.lineWidth = 6; x.strokeStyle = INK; path(x, hill); x.stroke();
  spire(W * .2, H * .6, 560, 52, '#6a3f4a');
  roofline(H * .47, 230, 21, '#3a2440', '#ffc46a', null, 1.25);
  roofline(H * .55, 220, 33, '#24162c', '#ffb050', null, 1.5);
  const gr = cutPoly([[-20, H], [-20, H * .645], [W + 20, H * .645], [W + 20, H]], 9, 8, 2);
  card(x, gr, '#2a201f', { lw: 6 }); x.save(); path(x, gr); x.clip(); const R = mulberry(4);
  for (let r = 0; r < 20; r++) for (let i = 0; i < 70; i++) { const cx = i * 40 + (r % 2) * 20 + R() * 6, cy = H * .66 + r * 26; x.beginPath(); x.ellipse(cx, cy, 16, 9, 0, 0, TAU); x.fillStyle = `rgba(${130 + R() * 40 | 0},${100 + R() * 30 | 0},${95 + R() * 30 | 0},.28)`; x.fill(); }
  grain(x, W, H, .6); x.restore(); x.lineWidth = 6; x.strokeStyle = INK; path(x, gr); x.stroke();
  const fy = H * .648, sc = .25;
  placeChar(charCanvas(CAST.troffea, { emo: 'giddy', armL: -2.4, armR: 2.2, legL: -.45, hop: 30, tilt: .06, head: .1 }), 610, fy, sc);
  placeChar(charCanvas(CAST.drummer, { emo: 'happy', armL: .25, armR: .6, prop: (k, ox, oy) => { const d = part(220, 200, q => C.drawProp(q, 'drum')); k.drawImage(d.c, ox - 110, oy - 470, 220, 200); } }), 780, fy, sc * .95);
  placeChar(charCanvas(CAST.baker, { emo: 'shock', armL: -.6, armR: .7, look: [-.8, 0] }), 1790, fy, sc * .97);
  placeChar(charCanvas(CAST.doc1, { emo: 'curious', armL: .55, look: [-.6, .2] }), 1950, fy, sc);
  // the title in the middle of the safe area
  title('PAPER MYSTERIES', W / 2, H * .415, 150, [1]);
  x.font = '50px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = 12; x.strokeStyle = '#120d0a'; x.strokeText('STRANGE TRUE HISTORY, CUT FROM PAPER', W / 2, H * .49); x.fillStyle = '#f4e6bf'; x.fillText('STRANGE TRUE HISTORY, CUT FROM PAPER', W / 2, H * .49);
  // vignette
  const v = x.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
  if (new URLSearchParams(location.search).get('guide')) { x.strokeStyle = '#0f0'; x.lineWidth = 3; x.strokeRect(W / 2 - 773, H / 2 - 211.5, 1546, 423); x.strokeStyle = '#ff0'; x.strokeRect(W / 2 - 1117.5, H / 2 - 211.5, 2235, 423); }
}

function profile() {
  const g = x.createRadialGradient(W / 2, H * .45, 40, W / 2, H / 2, W * .62); g.addColorStop(0, '#3a3270'); g.addColorStop(1, '#0d0f2a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  stars(60, 8, H * .55, 1.2);
  moon(W * .68, H * .3, 82);
  // a big gold question mark cut from paper, behind her shoulder
  x.save(); x.font = '230px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.translate(W * .31, H * .31); x.rotate(-.18);
  x.fillStyle = 'rgba(8,5,16,.55)'; x.fillText('?', 12, 16); x.lineJoin = 'round'; x.lineWidth = 24; x.strokeStyle = '#120d0a'; x.strokeText('?', 0, 0); x.fillStyle = '#ffcf3a'; x.fillText('?', 0, 0); x.restore();
  // Frau Troffea, head and shoulders, looking up at the moon with curious eyes
  const ch = charCanvas(CAST.troffea, { emo: 'curious', look: [.6, -.6], armL: .05, armR: -.05 });
  placeChar(ch, W * .5, H * 1.3, .64);
  // paper ring at the edge of the circle crop
  x.save(); x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 8, 0, TAU); x.lineWidth = 16; x.strokeStyle = '#120d0a'; x.stroke(); x.restore();
  const v = x.createRadialGradient(W / 2, H / 2, W * .3, W / 2, H / 2, W * .55); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.4)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
}

document.fonts.load('96px "Lilita One"').then(() => document.fonts.ready).then(() => {
  M === 'profile' ? profile() : banner();
  window.render = () => {}; window.DUR = 1; window.READY = true;
});
