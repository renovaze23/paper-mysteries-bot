import { TAU } from '/core/lib.js';
import { INK, cv, cvHi, cutPoly, card, grain, path } from './paper.js';
import * as C from './cast.js';
import { CAST } from './cast-specs.js';
const W = innerWidth, H = innerHeight, cnv = document.getElementById('c'); cnv.width = W; cnv.height = H;
const x = cnv.getContext('2d');
function part(w, h, draw) { const c = cvHi(w, h, 2); const info = draw(c.getContext('2d')); return { c, info }; }
function charCanvas(who, o = {}) {
  const CW = 1400, CH = 1500, ox = CW / 2, oy = 1380, c = cv(CW, CH), k = c.getContext('2d');
  const body = part(420, 720, q => C.drawBody(q, who));
  const head = part(520, 440, q => C.drawHead(q, who, { emo: o.emo || 'calm', look: o.look || [0, 0], k: 3 }));
  const hat = who.hat && who.hat !== 'none' ? part(600, C.hatH(who), q => C.drawHat(q, who)) : null;
  const armL = part(160, 440, q => C.drawArm(q, 1, who)), armR = part(160, 440, q => C.drawArm(q, -1, who));
  const legL = part(130, 180, q => C.drawLeg(q, 0, who)), legR = part(130, 180, q => C.drawLeg(q, 1, who));
  const put = (p, px, py, rot = 0) => { k.save(); k.translate(px, py); k.rotate(rot); k.drawImage(p.c, -p.info.ax, -p.info.ay, p.info.W, p.info.H); k.restore(); };
  k.save(); k.translate(ox, oy); k.rotate(o.tilt || 0); k.translate(-ox, -oy);
  put(legL, ox - 38, oy - 166); put(legR, ox + 40, oy - 166); put(body, ox, oy);
  const neckY = oy - 645, hatY = who.hat === 'coif' ? 300 : 330;
  k.save(); k.translate(ox, neckY); k.rotate(-(o.head || 0)); put(head, 0, 0); if (hat) k.save(), k.rotate(o.hatRot || 0), put(hat, 0, -hatY), k.restore(); k.restore();
  const sw = ['robe', 'vestment', 'dalmatic', 'habit'].includes(who.kind) ? 129 : 120;
  put(armL, ox - sw, oy - 612, -(o.armL || 0)); put(armR, ox + sw, oy - 612, -(o.armR || 0));
  k.restore(); return { c, ox, oy, head, hat, hatY };
}
function place(ch, fx, fy, s) { x.save(); x.shadowColor = 'rgba(30,20,10,.35)'; x.shadowBlur = 20; x.shadowOffsetX = 8; x.shadowOffsetY = 10; x.drawImage(ch.c, fx - ch.ox * s, fy - ch.oy * s, ch.c.width * s, ch.c.height * s); x.restore(); }
function headOnly(who, emo, cx, cy, s, look, extra = {}) {
  const h = part(520, 440, q => C.drawHead(q, who, { emo, look: look || [0, 0], k: 3 }));
  const hat = who.hat && who.hat !== 'none' ? part(600, C.hatH(who), q => C.drawHat(q, who)) : null;
  x.save(); x.translate(cx, cy); x.scale(s, s); x.rotate(extra.tilt || 0); x.shadowColor = 'rgba(30,20,10,.3)'; x.shadowBlur = 14; x.shadowOffsetY = 8;
  x.drawImage(h.c, -260, -412 + 200, 520, 440); if (hat) { x.save(); x.rotate(extra.hatRot || 0); x.drawImage(hat.c, -300, -250 - 330 + 200, 600, hat.info.H); x.restore(); }
  x.restore();
}
function label(t, cx, cy, size, col = '#1e1915') { x.font = `${size}px "Lilita One"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(t, cx, cy); }
function bg() { x.fillStyle = '#e9dfc8'; x.fillRect(0, 0, W, H); grain(x, W, H, .8); }

document.fonts.load('96px "Lilita One"').then(() => {
  const page = +(new URLSearchParams(location.search).get('p') || 0);
  bg();
  if (page === 0) {
    label('THE CORPSE ON TRIAL · ROME 897 · CAST', W / 2, 70, 60);
    const fy = 1180, s = .62, cols = [['stephen', { emo: 'angry', armR: 1.9 }], ['formosus', { emo: 'dead', tilt: -.06, head: .22, hatRot: .18, armL: -.08, armR: .08 }], ['deacon', { emo: 'scared', look: [-.7, 0] }], ['monk', { emo: 'sad' }]];
    cols.forEach(([k, o], i) => { const cx = 330 + i * 520; place(charCanvas(CAST[k], o), cx, fy, s); label(CAST[k].name, cx, fy + 70, 46); label(CAST[k].role, cx, fy + 118, 30, '#6a5a48'); });
    const cx = 330 + 4 * 470 + 60; place(charCanvas(CAST.roman, { emo: 'shock' }), cx - 90, fy, s * .9); place(charCanvas(CAST.romana, { emo: 'worried', look: [-.6, 0] }), cx + 110, fy, s * .9);
    label(CAST.roman.name, cx + 10, fy + 70, 46); label(CAST.roman.role, cx + 10, fy + 118, 30, '#6a5a48');
  } else {
    label('EXPRESSIONS', W / 2, 70, 60);
    const rows = [['stephen', ['angry', 'smug', 'shock', 'scared']], ['formosus', ['dead', 'dead']], ['deacon', ['scared', 'worried', 'shock', 'puzzled']]];
    rows.forEach(([k, emos], r) => { label(CAST[k].name, 200, 300 + r * 430, 40); emos.forEach((e, i) => { headOnly(CAST[k], e, 620 + i * 470, 330 + r * 430, .62, e === 'scared' ? [-.5, .2] : [0, 0], k === 'formosus' && i === 1 ? { tilt: .35, hatRot: .25 } : {}); label(k === 'formosus' && i === 1 ? 'slumped' : e, 620 + i * 470, 490 + r * 430, 32, '#6a5a48'); }); });
  }
  window.render = () => {}; window.DUR = 1; window.EV = []; window.READY = true;
});
