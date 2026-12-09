// Character sheets for approval: ?p=0 the cast, ?p=1 expressions, ?p=2 the field and the crowd
import { TAU } from '/core/lib.js';
import { INK, cv, cvHi, grain } from './paper.js';
import * as C from './cast.js';
import * as Hs from './horse.js';
import { CAST, HORSES } from './cast-specs.js';
const W = innerWidth, H = innerHeight, cnv = document.getElementById('c'); cnv.width = W; cnv.height = H;
const x = cnv.getContext('2d');
function part(w, h, draw) { const c = cvHi(w, h, 2); const info = draw(c.getContext('2d')); return { c, info }; }
const put = (k, p, px, py, rot = 0, s = 1) => { k.save(); k.translate(px, py); k.rotate(rot); if (Array.isArray(s)) k.scale(s[0], s[1]); else k.scale(s, s); k.drawImage(p.c, -p.info.ax, -p.info.ay, p.info.W, p.info.H); k.restore(); };
const swOf = who => ['robe', 'vestment', 'dalmatic', 'habit'].includes(who.kind) ? 129 : 120;
function parts(who, o) {
  return {
    body: part(420, 720, q => C.drawBody(q, who)),
    head: part(520, 440, q => C.drawHead(q, who, { emo: o.emo || 'calm', look: o.look || [0, 0], k: 3 })),
    hat: who.hat && who.hat !== 'none' ? part(600, C.hatH(who), q => C.drawHat(q, who)) : null,
    armL: part(160, 440, q => C.drawArm(q, 1, who)), armR: part(160, 440, q => C.drawArm(q, -1, who)),
    legL: part(130, 180, q => C.drawLeg(q, 0, who)), legR: part(130, 180, q => C.drawLeg(q, 1, who)),
    prop: o.prop ? part(...({ binoculars: [180, 120], whip: [40, 300] })[o.prop], q => C.drawProp(q, o.prop)) : null,
  };
}
// a standing character on its own canvas (feet at ox, oy)
function charCanvas(who, o = {}) {
  const CW = 1400, CH = 1500, ox = CW / 2, oy = 1380, c = cv(CW, CH), k = c.getContext('2d'), P = parts(who, o);
  k.save(); k.translate(ox, oy); k.rotate(o.tilt || 0); k.translate(-ox, -oy);
  put(k, P.legL, ox - 38, oy - 166, o.legL || 0); put(k, P.legR, ox + 40, oy - 166, o.legR || 0); put(k, P.body, ox, oy);
  const neckY = oy - 645, hatY = who.hat === 'coif' ? 300 : who.hat === 'cloche' ? 300 : 330;
  k.save(); k.translate(ox, neckY); k.rotate(-(o.head || 0)); put(k, P.head, 0, 0); if (P.hat) { k.save(); k.rotate(o.hatRot || 0); put(k, P.hat, 0, -hatY); k.restore(); } k.restore();
  const sw = swOf(who);
  put(k, P.armL, ox - sw, oy - 612, -(o.armL || 0));
  k.save(); k.translate(ox + sw, oy - 612); k.rotate(-(o.armR || 0)); if (P.prop) put(k, P.prop, 0, 384, o.propRot || 0); put(k, P.armR, 0, 0); k.restore();
  k.restore(); return { c, ox, oy };
}
// a horse (and optionally its rider in the racing crouch) on its own canvas; ground at oy. pose: 0..1 through the gallop
function horseCanvas(hw, rider, o = {}) {
  const CW = 2000, CH = 2000, c = cv(CW, CH), k = c.getContext('2d'), hs = o.hs || 1.3, ls = .82, ns = 1.05;
  const body = part(900, 460, q => Hs.drawHorseBody(q, hw));
  const head = part(560, 600, q => Hs.drawHorseHead(q, hw, { emo: o.hemo, look: o.hlook || 0, rein: !!rider }));
  const legs = [0, 1, 2, 3].map(i => part(140, 420, q => Hs.drawHorseLeg(q, hw, i)));
  const tail = part(260, 420, q => Hs.drawHorseTail(q, hw));
  const bx = CW / 2, by = CH - 140 - (180 + 400 * ls) * hs;     // body anchor (middle of the back) in canvas px
  const S = Hs.HORSE_SOCK, at = ([px, py]) => [bx + (px - 450) * hs, by + (py - 120) * hs];
  const ph = (o.pose ?? .25) * TAU, g = o.gallop ?? 1;
  const legRot = [Math.sin(ph) * .55 * g - .1, Math.sin(ph + .6) * .55 * g - .1, -Math.sin(ph + 2.2) * .5 * g + .12, -Math.sin(ph + 2.8) * .5 * g + .12];
  // far legs first (darker), tail, body, head, near legs, then the rider
  put(k, tail, ...at(S.tail), .55 + Math.sin(ph) * .1 * g, hs);
  put(k, legs[0], ...at(S.legs[0]), legRot[0], [hs * 1.05, hs * ls]); put(k, legs[2], ...at(S.legs[2]), legRot[2], [hs * 1.05, hs * ls]);
  put(k, body, bx, by, 0, hs);
  put(k, head, ...at(S.neck), (o.neck ?? .22) + Math.sin(ph) * .05 * g, hs * ns);
  put(k, legs[1], ...at(S.legs[1]), legRot[1], [hs * 1.05, hs * ls]); put(k, legs[3], ...at(S.legs[3]), legRot[3], [hs * 1.05, hs * ls]);
  if (rider) {
    const who = rider.who, P = parts(who, rider), rs = rider.s || 1, lean = rider.lean ?? .55;
    const [sx, sy] = at([600, 90]);        // the seat: jockeys perch forward, over the withers side of the saddle
    k.save(); k.translate(sx, sy); k.scale(rs, rs);
    put(k, P.legR, 70, -60, -.95);          // far leg: knee forward over the withers, boot back
    k.save(); k.rotate(lean);   // the body pivots at the seat (body y 470)
    put(k, P.armL, -120, -370, -(rider.armL ?? 1.35));
    put(k, P.body, 0, 242);
    k.save(); k.translate(0, -403); k.rotate(-lean * .7 - (rider.head || 0)); put(k, P.head, 0, 0); if (P.hat) put(k, P.hat, 0, -330); k.restore();
    put(k, P.armR, 120, -370, -(rider.armR ?? 1.5));
    k.restore();
    put(k, P.legL, 110, -40, -1.05);       // near leg
    k.restore();
  }
  return { c, ox: CW / 2, oy: CH - 140 };
}
function place(ch, fx, fy, s) { x.save(); x.shadowColor = 'rgba(30,20,10,.35)'; x.shadowBlur = 20; x.shadowOffsetX = 8; x.shadowOffsetY = 10; x.drawImage(ch.c, fx - ch.ox * s, fy - ch.oy * s, ch.c.width * s, ch.c.height * s); x.restore(); }
function headOnly(who, emo, cx, cy, s, look) {
  const h = part(520, 440, q => C.drawHead(q, who, { emo, look: look || [0, 0], k: 3 }));
  const hat = who.hat && who.hat !== 'none' ? part(600, C.hatH(who), q => C.drawHat(q, who)) : null;
  const hatY = who.hat === 'cloche' ? 300 : 330;
  x.save(); x.translate(cx, cy); x.scale(s, s); x.shadowColor = 'rgba(30,20,10,.3)'; x.shadowBlur = 14; x.shadowOffsetY = 8;
  x.drawImage(h.c, -260, -412 + 200, 520, 440); if (hat) x.drawImage(hat.c, -300, -250 - hatY + 200, 600, hat.info.H);
  x.restore();
}
function horseHead(hw, emo, cx, cy, s) { const h = part(560, 600, q => Hs.drawHorseHead(q, hw, { emo, rein: false })); x.save(); x.translate(cx, cy); x.scale(s, s); x.shadowColor = 'rgba(30,20,10,.3)'; x.shadowBlur = 14; x.shadowOffsetY = 8; x.drawImage(h.c, -330, -300, 560, 600); x.restore(); }
function label(t, cx, cy, size, col = '#1e1915') { x.font = `${size}px "Lilita One"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(t, cx, cy); }
function bg() { x.fillStyle = '#e9dfc8'; x.fillRect(0, 0, W, H); grain(x, W, H, .8); }

document.fonts.load('96px "Lilita One"').then(() => {
  const page = +(new URLSearchParams(location.search).get('p') || 0);
  bg();
  const fy = 1180, s = .6;
  if (page === 0) {
    label('THE DEAD JOCKEY · BELMONT PARK 1923 · CAST', W / 2, 70, 60);
    place(charCanvas(CAST.frank, { emo: 'proud', armR: .25, prop: 'whip', propRot: .2 }), 300, fy, s);
    label(CAST.frank.name, 300, fy + 70, 46); label(CAST.frank.role, 300, fy + 118, 30, '#6a5a48');
    place(horseCanvas(HORSES.sweetkiss, { who: CAST.frank, emo: 'proud' }, { pose: .2 }), 1060, fy, .5);
    label(HORSES.sweetkiss.name + ' (+ FRANK RIDING)', 1060, fy + 70, 46); label(HORSES.sweetkiss.role, 1060, fy + 118, 30, '#6a5a48');
    place(charCanvas(CAST.frayling, { emo: 'happy', look: [-.4, 0], armL: -.15 }), 1760, fy, s);
    label(CAST.frayling.name, 1760, fy + 70, 46); label(CAST.frayling.role, 1760, fy + 118, 30, '#6a5a48');
    place(charCanvas(CAST.steward, { emo: 'curious', armR: 2.3, prop: 'binoculars', propRot: -2.3 }), 2240, fy, s);
    label(CAST.steward.name, 2240, fy + 70, 46); label(CAST.steward.role, 2240, fy + 118, 30, '#6a5a48');
  } else if (page === 1) {
    label('EXPRESSIONS', W / 2, 70, 60);
    const rows = [['frank', ['proud', 'happy', 'exhausted', 'dead']], ['frayling', ['happy', 'shock', 'sad']], ['steward', ['curious', 'shock', 'sad']]];
    rows.forEach(([k, emos], r) => { label(CAST[k].name, 200, 300 + r * 400, 40); emos.forEach((e, i) => { headOnly(CAST[k], e, 600 + i * 400, 320 + r * 400, .56, e === 'happy' ? [-.3, 0] : [0, 0]); label(e, 600 + i * 400, 470 + r * 400, 30, '#6a5a48'); }); });
    label('SWEET KISS', 2250, 130, 40);
    [['calm', 360], ['scared', 750], ['sad', 1140]].forEach(([e, y]) => { horseHead(HORSES.sweetkiss, e, 2240, y, .58); label(e, 2210, y + 190, 30, '#6a5a48'); });
  } else {
    label('THE FIELD AND THE CROWD', W / 2, 70, 60);
    place(horseCanvas(HORSES.dark, { who: CAST.rival1, emo: 'angry' }, { pose: .55 }), 470, 1060, .42);
    place(horseCanvas(HORSES.grey, { who: CAST.rival2, emo: 'scared' }, { pose: .85 }), 1150, 1060, .42);
    label('RIVAL JOCKEYS', 810, 1120, 46); label('on No. 3 and No. 5', 810, 1166, 30, '#6a5a48');
    place(charCanvas(CAST.punter, { emo: 'happy', armR: 2.6, armL: -2.6 }), 1880, 1060, .5);
    place(charCanvas(CAST.lady, { emo: 'giddy', look: [.4, 0] }), 2130, 1060, .5);
    place(charCanvas(CAST.punter2, { emo: 'shock' }), 2380, 1060, .5);
    label(CAST.punter.name, 2130, 1120, 46); label('boaters, flat caps, cloches', 2130, 1166, 30, '#6a5a48');
  }
  window.render = () => {}; window.DUR = 1; window.EV = []; window.READY = true;
});
