// Paper animals: a horse, a mule, a dog, drawn as construction-paper cards in the cast's style, side-on (cartoon profile),
// with legs on pivots for a walk, a trot and a gallop, a nodding head and a swishing tail.
// The rig speaks the same language as a character rig (root, bodyG, headG, face(), rest()...) so the shot runner can place,
// turn and frame it like anyone else. A rider sits on the saddle (rig.saddle, in the animal's own frame).
//   makeAnimal(THREE, cardMesh, P, { kind: 'horse'|'mule'|'dog', col, mane, saddle: true, seed })
import { INK, card, cutPoly, cutEllipse, grain, begin, path } from './paper.js';

const lerp2 = (a, b, u) => a + (b - a) * u;
const mulb = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
// proportions in metres (the animal faces +x): torso, neck, head, legs
const KIND = {
  horse: { len: .78, tall: .32, back: 1.32, neck: [.55, .58], head: [.62, .3], leg: .86, legX: [.48, -.5], ear: .12, tail: .62, scale: 1, col: '#7a4a2a', mane: '#2a1a10' },
  mule:  { len: .66, tall: .3, back: 1.12, neck: [.42, .44], head: [.6, .28], leg: .74, legX: [.4, -.42], ear: .3, tail: .4, scale: 1, col: '#6a5a4a', mane: '#3a2e24' },
  dog:   { len: .44, tall: .2, back: .58, neck: [.2, .16], head: [.36, .24], leg: .38, legX: [.26, -.28], ear: .14, tail: .3, scale: 1, col: '#8a6a44', mane: '#5a4028' },
  // wild canids: a lean grey wolf, and "the beast" (Gévaudan, 1764): calf-sized, russet, a dark stripe down its back, a long tufted tail, a snarl
  wolf:  { len: .56, tall: .22, back: .78, neck: [.26, .18], head: [.48, .24], leg: .52, legX: [.36, -.38], ear: .13, tail: .5, scale: 1, col: '#80807a', mane: '#4a4a46', wild: 1 },
  beast: { len: .74, tall: .3, back: 1.0, neck: [.3, .2], head: [.6, .32], leg: .64, legX: [.48, -.5], ear: .15, tail: .78, scale: 1, col: '#8e4626', mane: '#1e120a', wild: 1, stripe: 1 },
};
export const ANIMALS = Object.keys(KIND);
const PPM = 600;

export function makeAnimal(THREE, cardMesh, P, o = {}) {
  const K = KIND[o.kind] || KIND.horse, kind = KIND[o.kind] ? o.kind : 'horse', canid = kind === 'dog' || !!K.wild;
  const col = o.col || K.col, dark = shade(col, .72), mane = o.mane || K.mane, sd = (o.seed || 5) * 7;
  const white = /^#?(f|e)/i.test(col.replace('#', '')) && parseInt(col.replace('#', '').slice(0, 2), 16) > 200;
  const M = v => v * PPM;
  const mk = (w, h, draw) => { const c = P.cvHi(w, h, 2); return cardMesh(c, draw(c.getContext('2d'), w, h)); };
  const root = new THREE.Group(), bodyG = new THREE.Group(); root.add(bodyG);
  // ---- torso + neck (one card; anchor at the ground under the middle of the back) ----
  const BW = M(K.len * 2 + K.neck[0] + .5), BH = M(K.back + K.neck[1] + .3), ax = M(K.len + .25), gy = BH;
  const by = gy - M(K.back - K.tall);          // torso centre line (px)
  const body = mk(BW, BH, (x) => {
    begin(x, BW, BH);
    const L_ = M(K.len), T_ = M(K.tall);
    // a wild canid's body: high withers, a deep chest, the belly tucked up to lean hindquarters (an ellipse reads as a sausage)
    const torso = K.wild ? cutPoly([[ax - L_ * 1.0, by - T_ * .55], [ax - L_ * .6, by - T_ * .95], [ax - L_ * .1, by - T_ * .88], [ax + L_ * .45, by - T_ * 1.1], [ax + L_ * .85, by - T_ * .9], [ax + L_ * 1.05, by - T_ * .2],
      [ax + L_ * 1.0, by + T_ * .55], [ax + L_ * .7, by + T_ * 1.05], [ax + L_ * .2, by + T_ * .95], [ax - L_ * .3, by + T_ * .45], [ax - L_ * .75, by + T_ * .5], [ax - L_ * 1.05, by + T_ * .1]], sd + 1, 5, 1.4)
      : cutEllipse(ax, by, M(K.len), M(K.tall), sd + 1, 44, .01);
    const nx0 = ax + M(K.len * .62), ny0 = by - M(K.tall * .5), nx1 = ax + M(K.len * .62 + K.neck[0]), ny1 = by - M(K.tall * .3 + K.neck[1]);
    const neck = cutPoly([[nx0 - M(.12), by + M(K.tall * .2)], [nx0 - M(.08), ny0], [nx1 - M(.16), ny1], [nx1 + M(.08), ny1 + M(.02)], [nx1 + M(.04), ny1 + M(.2)], [ax + M(K.len * .95), by + M(K.tall * .1)]], sd + 2, 4, 2);
    card(x, neck, col, { lw: 5 }); card(x, torso, col, { lw: 5 });
    // shading under the belly, a highlight along the back
    x.save(); path(x, torso); x.clip(); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, by + M(K.tall * .35), BW, M(K.tall)); x.fillStyle = 'rgba(255,240,220,.16)'; x.fillRect(0, by - M(K.tall), BW, M(K.tall * .3)); grain(x, BW, BH, .6); x.restore();
    path(x, torso); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    // mane along the top of the neck (not on a dog: a collar instead)
    if (K.wild) {   // a bristling ruff down the neck and over the shoulders, in the dark coat colour
      const rf = []; const n = 11; for (let i = 0; i <= n; i++) { const u = i / n, px = lerp2(nx1 - M(.1), ax + M(K.len * .1), u), py = lerp2(ny1 + M(.02), by - M(K.tall * .95), u); rf.push([px + (i % 2 ? M(.04) : -M(.02)), py - (i % 2 ? M(.09) : 0)]); }
      for (let i = n; i >= 0; i--) { const u = i / n, px = lerp2(nx1 - M(.04), ax + M(K.len * .16), u), py = lerp2(ny1 + M(.16), by - M(K.tall * .6), u); rf.push([px, py]); }
      card(x, cutPoly(rf, sd + 3, 1, 1.2), K.stripe ? shade(col, .78) : shade(col, .85), { lw: 4 });
      // a lighter chest
      x.save(); path(x, neck); x.clip(); x.fillStyle = 'rgba(255,236,210,.22)'; x.beginPath(); x.ellipse(ax + M(K.len * .95), by + M(K.tall * .15), M(.12), M(.2), .3, 0, Math.PI * 2); x.fill(); x.restore();
      if (K.stripe) {   // the dark stripe along the spine, from the ruff to the tail
        x.save(); path(x, torso); x.clip(); x.fillStyle = mane; x.beginPath(); x.moveTo(ax - M(K.len * 1.05), by - M(K.tall * .2)); x.quadraticCurveTo(ax, by - M(K.tall * .45), ax + M(K.len * .9), by - M(K.tall * .55));
        x.lineTo(ax + M(K.len * .9), by - M(K.tall * 1.2)); x.lineTo(ax - M(K.len * 1.1), by - M(K.tall * 1.2)); x.closePath(); x.fill();
        x.strokeStyle = 'rgba(30,18,10,.55)'; x.lineWidth = M(.012); const RR = mulb(sd + 77); for (let i = 0; i < 11; i++) { const sx = ax - M(K.len * .85) + i * M(K.len * .16) + (RR() - .5) * M(.04), y0 = by - M(K.tall * (.25 + RR() * .1)); x.beginPath(); x.moveTo(sx, y0); x.quadraticCurveTo(sx - M(.02), y0 + M(K.tall * .3), sx - M(.06), y0 + M(K.tall * (.45 + RR() * .3))); x.stroke(); }   // dark streaks down the flank
        x.restore(); path(x, torso); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); }
    } else if (kind === 'dog') { x.lineWidth = M(.04); x.strokeStyle = '#b3261e'; x.beginPath(); x.moveTo(nx1 - M(.1), ny1 + M(.1)); x.lineTo(nx1 + M(.06), ny1 + M(.14)); x.stroke(); }
    else { const mn = []; for (let i = 0; i <= 8; i++) { const u = i / 8, px = nx0 - M(.06) + (nx1 - M(.14) - (nx0 - M(.06))) * u, py = ny0 + (ny1 - ny0) * u; mn.push([px - M(.05), py - (i % 2 ? M(.05) : 0)]); }
      for (let i = 8; i >= 0; i--) { const u = i / 8, px = nx0 - M(.06) + (nx1 - M(.14) - (nx0 - M(.06))) * u, py = ny0 + (ny1 - ny0) * u; mn.push([px + M(.04), py + M(.05)]); }
      card(x, cutPoly(mn, sd + 3, 1, 1.5), mane, { lw: 4 }); }
    // the saddle and blanket
    if (o.saddle !== false && !canid) {
      card(x, cutPoly([[ax - M(.36), by - M(K.tall * .92)], [ax + M(.3), by - M(K.tall * .92)], [ax + M(.26), by - M(K.tall * .1)], [ax - M(.32), by - M(K.tall * .1)]], sd + 4, 3, 1.5), o.blanket || '#7a2a22', { lw: 4 });
      card(x, cutPoly([[ax - M(.26), by - M(K.tall * 1.12)], [ax - M(.14), by - M(K.tall * .9)], [ax + M(.14), by - M(K.tall * .9)], [ax + M(.24), by - M(K.tall * 1.16)], [ax + M(.2), by - M(K.tall * .72)], [ax - M(.22), by - M(K.tall * .72)]], sd + 5, 2, 1.5), '#5a3a22', { lw: 4 });
    }
    if (white) { x.fillStyle = 'rgba(180,190,210,.12)'; x.fillRect(0, 0, BW, BH); }
    return { W: BW, H: BH, ax, ay: gy };
  });
  bodyG.add(body.mesh);
  // ---- head (pivots at the top of the neck) ----
  const HW = M(K.head[0] + .2), HH = M(K.head[1] + K.ear + .2), hax = M(.12), hay = M(K.ear + .12);
  const headC = P.cvHi(HW, HH, 2), head = cardMesh(headC, { W: HW, H: HH, ax: hax, ay: hay });
  const drawHead = (blink = 0, snarl = 0, dead = 0) => { const x = headC.getContext('2d'); begin(x, HW, HH);
    if (K.wild) { drawWild(x, blink, snarl, dead); grain(x, HW, HH, .5); head.t.needsUpdate = true; return; }
    const hx = hax, hy = hay, L = M(K.head[0]), T = M(K.head[1]);
    // ears
    for (const [dx, s] of [[-.02, 1], [.06, 0]]) card(x, cutPoly([[hx + M(dx), hy + M(.02)], [hx + M(dx + .04), hy - M(K.ear)], [hx + M(dx + .1), hy + M(.04)]], sd + 10 + s, 2, 1.2), s ? dark : col, { lw: 4 });
    const hd = cutPoly([[hx - M(.06), hy - M(.02)], [hx + L * .45, hy - M(.04)], [hx + L, hy + T * .45], [hx + L * .98, hy + T * .95], [hx + L * .6, hy + T], [hx + L * .2, hy + T * .7], [hx - M(.08), hy + T * .5]], sd + 11, 4, 1.5);
    card(x, hd, col, { lw: 5 });
    x.save(); path(x, hd); x.clip(); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(hx - M(.1), hy + T * .62, L + M(.1), T); x.restore();
    // muzzle, nostril, mouth
    card(x, cutEllipse(hx + L * .86, hy + T * .7, L * .17, T * .3, sd + 12, 20, .02), kind === 'dog' ? INK : shade(col, .85), { lw: 4 });
    if (kind !== 'dog') { x.fillStyle = INK; x.beginPath(); x.ellipse(hx + L * .9, hy + T * .62, M(.018), M(.012), .4, 0, Math.PI * 2); x.fill(); }
    x.lineWidth = 4; x.strokeStyle = INK; x.beginPath(); x.moveTo(hx + L * .7, hy + T * .92); x.quadraticCurveTo(hx + L * .8, hy + T * .98, hx + L * .95, hy + T * .9); x.stroke();
    // the eye (a big round cartoon eye)
    const ex = hx + L * .38, ey = hy + T * .3, er = M(.055 * (kind === 'dog' ? .9 : 1));
    if (blink > .5) { x.lineWidth = 5; x.beginPath(); x.moveTo(ex - er, ey); x.quadraticCurveTo(ex, ey + er * .6, ex + er, ey); x.stroke(); }
    else { x.fillStyle = '#fbf8f1'; x.beginPath(); x.ellipse(ex, ey, er, er * 1.15, 0, 0, Math.PI * 2); x.fill(); x.lineWidth = 4; x.stroke(); x.fillStyle = INK; x.beginPath(); x.arc(ex + er * .3, ey + er * .1, er * .45, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex + er * .15, ey - er * .15, er * .15, 0, Math.PI * 2); x.fill(); }
    if (kind !== 'dog' && o.bridle !== false) { x.lineWidth = M(.02); x.strokeStyle = '#3a2418'; x.beginPath(); x.moveTo(hx + L * .2, hy + T * .05); x.lineTo(hx + L * .72, hy + T * .62); x.moveTo(hx + L * .5, hy + T * .05); x.lineTo(hx + L * .52, hy + T * .8); x.stroke(); }
    grain(x, HW, HH, .5);
    head.t.needsUpdate = true; };
  // a wild head: a long tapering snout, pointed ears, a narrow amber eye under a heavy brow, and a mouth that pulls back into a snarl
  function drawWild(x, blink, snarl, dead) {
    const hx = hax, hy = hay, L = M(K.head[0]), T = M(K.head[1]), jaw = snarl * T * .34;
    for (const [dx, s] of [[-.03, 1], [.05, 0]]) card(x, cutPoly([[hx + M(dx), hy + M(.04)], [hx + M(dx + .02), hy - M(K.ear)], [hx + M(dx + .11), hy + M(.03)]], sd + 10 + s, 2, 1.2), s ? shade(col, .6) : col, { lw: 4 });
    // the lower jaw first (it drops when it snarls): dark gums, a row of teeth
    const lj = cutPoly([[hx + L * .2, hy + T * .72], [hx + L * .96, hy + T * .74 + jaw * .5], [hx + L * .9, hy + T * .9 + jaw], [hx + L * .3, hy + T * 1.0]], sd + 13, 2, 1);
    card(x, lj, shade(col, .8), { lw: 4 });
    if (snarl > .05) { x.fillStyle = '#5a1012'; x.beginPath(); x.moveTo(hx + L * .3, hy + T * .7); x.lineTo(hx + L * .97, hy + T * .7); x.lineTo(hx + L * .92, hy + T * .74 + jaw); x.lineTo(hx + L * .32, hy + T * .86); x.closePath(); x.fill();
      x.fillStyle = '#f6f0dc'; x.strokeStyle = INK; x.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) { const u = .36 + i * .1, tx = hx + L * u, big = i === 4 ? 1.8 : 1; x.beginPath(); x.moveTo(tx - M(.018), hy + T * .69); x.lineTo(tx + M(.018), hy + T * .69); x.lineTo(tx, hy + T * .69 + M(.035) * big * snarl); x.closePath(); x.fill(); x.stroke();
        const ly = hy + T * .74 + jaw * (u - .2) / .8; x.beginPath(); x.moveTo(tx - M(.016), ly + jaw * .3); x.lineTo(tx + M(.016), ly + jaw * .3); x.lineTo(tx, ly + jaw * .3 - M(.03) * (i === 1 ? 1.6 : 1) * snarl); x.closePath(); x.fill(); x.stroke(); } }
    // skull and snout (the upper jaw)
    const hd = cutPoly([[hx - M(.07), hy + M(.0)], [hx + L * .3, hy - M(.03)], [hx + L * .55, hy + T * .18], [hx + L, hy + T * .46], [hx + L * 1.02, hy + T * .62], [hx + L * .96, hy + T * .72], [hx + L * .4, hy + T * .74], [hx + L * .12, hy + T * .82], [hx - M(.1), hy + T * .5]], sd + 11, 4, 1.4);
    card(x, hd, col, { lw: 5 });
    x.save(); path(x, hd); x.clip(); x.fillStyle = 'rgba(255,236,210,.2)'; x.fillRect(hx + L * .3, hy + T * .55, L, T * .25);   // pale muzzle
      x.fillStyle = K.stripe ? 'rgba(30,18,10,.5)' : 'rgba(0,0,0,.18)'; x.fillRect(hx - M(.1), hy - M(.05), L * .6, T * .16); x.restore();
    if (snarl > .05) { x.strokeStyle = 'rgba(30,18,10,.7)'; x.lineWidth = 3; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(hx + L * (.62 + i * .08), hy + T * (.3 + i * .05)); x.quadraticCurveTo(hx + L * (.66 + i * .08), hy + T * (.38 + i * .05), hx + L * (.62 + i * .08), hy + T * (.46 + i * .05)); x.stroke(); } }   // wrinkles over the snout
    // the nose
    x.fillStyle = INK; x.beginPath(); x.ellipse(hx + L * .99, hy + T * .5, M(.035), M(.026), .2, 0, Math.PI * 2); x.fill();
    // the eye: almond, amber, a black slit; a heavy brow slanting down to the nose when it snarls
    const ex = hx + L * .36, ey = hy + T * .3, er = M(.045);
    if (dead) { x.lineWidth = 5; x.strokeStyle = INK; x.beginPath(); x.moveTo(ex - er, ey - er * .7); x.lineTo(ex + er, ey + er * .7); x.moveTo(ex - er, ey + er * .7); x.lineTo(ex + er, ey - er * .7); x.stroke(); }
    else if (blink > .5) { x.lineWidth = 5; x.strokeStyle = INK; x.beginPath(); x.moveTo(ex - er, ey); x.quadraticCurveTo(ex, ey + er * .5, ex + er, ey); x.stroke(); }
    else { x.fillStyle = K.stripe ? '#ffcf3a' : '#e8c060'; x.beginPath(); x.moveTo(ex - er * 1.2, ey + er * .1); x.quadraticCurveTo(ex, ey - er * 1.1, ex + er * 1.2, ey - er * .1); x.quadraticCurveTo(ex, ey + er * .9, ex - er * 1.2, ey + er * .1); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
      x.fillStyle = INK; x.beginPath(); x.ellipse(ex + er * .15, ey, er * .2, er * .6, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex - er * .3, ey - er * .25, er * .14, 0, Math.PI * 2); x.fill(); }
    x.lineWidth = 7; x.strokeStyle = INK; x.beginPath(); x.moveTo(ex - er * 1.4, ey - er * (1.1 + snarl * .2)); x.lineTo(ex + er * 1.5, ey - er * (.9 - snarl * .9)); x.stroke();
  }
  drawHead();
  const headG = new THREE.Group(); headG.position.set((M(K.len * .62 + K.neck[0]) - M(.08)) / PPM - 0, K.back - K.tall + K.tall * .3 + K.neck[1] - .02, .01); headG.add(head.mesh); bodyG.add(headG);
  // ---- tail ----
  const TW = M(K.wild ? .36 : .3), TH = M(K.tail + .1);
  const tail = mk(TW, TH, (x) => { begin(x, TW, TH); if (K.wild) { const tl = cutPoly([[TW * .4, M(.02)], [TW * .62, M(.03)], [TW * .8, TH * .55], [TW * .66, TH], [TW * .44, TH * .97], [TW * .22, TH * .55]], sd + 20, 4, 2); card(x, tl, col, { lw: 4 }); x.save(); path(x, tl); x.clip(); x.fillStyle = mane; x.fillRect(0, TH * (K.stripe ? .72 : .82), TW, TH); x.restore(); path(x, tl); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); }
    else if (kind === 'dog') card(x, cutPoly([[TW * .5, M(.04)], [TW * .7, M(.06)], [TW * .4, TH], [TW * .3, TH * .96]], sd + 20, 3, 1.2), col, { lw: 4 });
    else card(x, cutPoly([[TW * .4, M(.02)], [TW * .65, M(.04)], [TW * .9, TH * .7], [TW * .7, TH], [TW * .4, TH * .94], [TW * .2, TH * .6]], sd + 20, 4, 2), mane, { lw: 4 }); return { W: TW, H: TH, ax: TW * .5, ay: M(.04) }; });
  const tailG = new THREE.Group(); tailG.position.set(-K.len + .04, K.back - K.tall * .55, -.01); tailG.rotation.z = kind === 'dog' ? -2.4 : K.wild ? -.55 : -.35; tailG.add(tail.mesh); bodyG.add(tailG);
  // ---- legs: near pair in front of the body, far pair behind it ----
  const hipY = K.back - K.tall * .55, LW = M(.16), LH = M(hipY + .03);
  const legCard = (far) => mk(LW, LH, (x) => { begin(x, LW, LH); const c2 = far ? shade(col, .78) : col;
    card(x, cutPoly([[LW * .1, 0], [LW * .9, 0], [LW * .78, LH * .55], [LW * .72, LH - M(.1)], [LW * .3, LH - M(.1)], [LW * .26, LH * .55]], sd + (far ? 31 : 30), 3, 1.2), c2, { lw: 4 });
    card(x, cutPoly([[LW * .22, LH - M(.11)], [LW * .82, LH - M(.11)], [LW * .9, LH - 2], [LW * .14, LH - 2]], sd + 32, 2, 1), canid ? c2 : '#2a2420', { lw: 4 });
    if (white && !canid) { x.fillStyle = 'rgba(160,170,190,.15)'; x.fillRect(0, 0, LW, LH); }
    return { W: LW, H: LH, ax: LW * .5, ay: M(.02) }; });
  const LWw = M(.3);
  const wildLeg = (far, front) => mk(LWw, LH, (x) => { begin(x, LWw, LH); const c2 = far ? shade(col, .7) : col, cx = LWw * .5, th = M(K.tall * .55);
    const pts = front ? [[cx - th * .55, 0], [cx + th * .5, 0], [cx + M(.05), LH * .45], [cx + M(.04), LH - M(.1)], [cx + M(.11), LH - M(.07)], [cx + M(.12), LH - 3], [cx - M(.06), LH - 3], [cx - M(.05), LH * .5], [cx - th * .5, LH * .2]]
      : [[cx - th * .7, 0], [cx + th * .55, 0], [cx + th * .3, LH * .35], [cx - M(.04), LH * .58], [cx + M(.02), LH - M(.1)], [cx + M(.1), LH - M(.07)], [cx + M(.11), LH - 3], [cx - M(.07), LH - 3], [cx - M(.08), LH * .62], [cx - th * .45, LH * .42], [cx - th * .8, LH * .15]];
    card(x, cutPoly(pts, sd + (far ? 31 : 30) + (front ? 0 : 5), 3, 1.2), c2, { lw: 4 });
    x.strokeStyle = INK; x.lineWidth = 2.5; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(cx + M(.02 + k * .035), LH - M(.04)); x.lineTo(cx + M(.04 + k * .035), LH - 2); x.stroke(); }   // claws
    return { W: LWw, H: LH, ax: LWw * .5, ay: M(.02) }; });
  const legs = [];
  for (const [i, lx] of [[0, K.legX[0]], [1, K.legX[1]]]) for (const far of [true, false]) {
    const g = new THREE.Group(); g.position.set(lx + (far ? .06 : 0), hipY, far ? -.02 : .02); g.add((K.wild ? wildLeg(far, i === 0) : legCard(far)).mesh); bodyG.add(g); legs.push({ g, front: i === 0, far });
  }
  const dummy = () => new THREE.Group();
  const rig = {
    animal: kind, who: o, root, bodyG, headG, tailG, legs, hat: null, props: {},
    shL: dummy(), shR: dummy(), hipL: dummy(), hipR: dummy(), handL: dummy(), handR: dummy(),
    saddle: new THREE.Vector3(-.04, K.back - .02, .03),
    _f: '',
    face(f) { const b = (Math.floor((f.k || 0) * 0.7 + sd) % 9 === 0) ? 1 : 0, sn = K.wild ? (f.snarl ?? ({ angry: 1, fume: 1, scared: .5, shock: .8 }[f.emo] ?? 0)) : 0, dd = f.emo === 'dead' ? 1 : 0, key = `${b}|${sn.toFixed(2)}|${dd}`;
      if (key !== this._f) { this._f = key; drawHead(dd ? 0 : b, dd ? 0 : sn, dd); } },
    hold() { return null; }, drop() {},
    rest() { for (const g of [bodyG, root, headG, tailG]) g.rotation.set(0, 0, 0); tailG.rotation.z = kind === 'dog' ? -2.4 : K.wild ? -.55 : -.35; bodyG.position.set(0, 0, 0); bodyG.scale.set(1, 1, 1); root.scale.set(1, 1, 1); for (const L of legs) L.g.rotation.set(0, 0, 0); },
    // a gait: speed 0 = standing (a tail swish, a head bob), 1 = walk, 2 = trot, 3 = gallop
    gait(ph, speed = 1, tc = 0) {
      const amp = [0, .32, .42, .62][speed] ?? .4, f = [1, 1, 1.4, 1.8][speed] ?? 1;
      legs.forEach((L, i) => { const off = speed >= 3 ? (L.front ? 0 : Math.PI * .6) + (L.far ? .5 : 0) : (L.front ? 0 : Math.PI) + (L.far ? Math.PI : 0); L.g.rotation.z = Math.sin(ph * f + off) * amp; });
      bodyG.position.y = speed ? Math.abs(Math.sin(ph * f)) * (speed >= 3 ? .07 : .025) : 0;
      if (speed >= 3) bodyG.rotation.z = Math.sin(ph * f) * .05;
      headG.rotation.z = Math.sin(ph * f + 1) * (speed ? .08 : .03) + (speed >= 3 ? -.12 : 0);
      tailG.rotation.z = (kind === 'dog' ? -2.4 : K.wild ? -.55 : -.35) + Math.sin(tc * 3.1) * (kind === 'dog' ? .35 : .12) - (speed >= 3 ? (K.wild ? .7 : .5) : 0);
    },
  };
  return rig;
}
