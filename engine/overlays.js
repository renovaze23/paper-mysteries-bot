// Paper Mysteries film engine: the 2D paper overlays drawn over the 3D frame (on the overlay canvas, under the captions).
// Every overlay keeps clear of the caption band at 74% of the height: cards rest above 68%, and enter from ABOVE, never up
// through the captions (a lesson of the Flannan Isles film). Each draw function takes (t, o, t0, t1): o is the overlay's
// description from film.json, t0/t1 the time it is on screen.
import { ox, W as SW, H as SH, P, C, mulberry, TAU } from './core.js';

const INK = P.INK;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
export const CAPTION_Y = SH * .74, SAFE_BOTTOM = SH * .68;

export const txt = (s, x, y, fs, col = INK, al = 'center', font = 'Lilita One') => { ox.font = `${fs}px "${font}"`; ox.textAlign = al; ox.textBaseline = 'middle'; ox.fillStyle = col; ox.fillText(s, x, y); ox.textAlign = 'start'; };
// fit text into a width: shrink the font until it fits
const fitTxt = (s, x, y, fs, maxW, col = INK, font = 'Lilita One') => { ox.font = `${fs}px "${font}"`; const w = ox.measureText(s).width; if (w > maxW) fs *= maxW / w; txt(s, x, y, fs, col, 'center', font); };
export const paper = (x0, y0, w, h, col, rot = 0) => { ox.save(); ox.translate(x0 + w / 2, y0 + h / 2); ox.rotate(rot); ox.shadowColor = 'rgba(0,0,0,.45)'; ox.shadowBlur = 30; ox.shadowOffsetY = 14; ox.fillStyle = col; ox.fillRect(-w / 2, -h / 2, w, h); ox.shadowColor = 'transparent'; ox.lineWidth = 6; ox.strokeStyle = INK; ox.strokeRect(-w / 2, -h / 2, w, h); ox.restore(); };
export const bounceIn = (t, t0, d = .18) => { const u = ss(t0 - .02, t0 + d, t); return [u, 1 + .1 * Math.exp(-(t - t0 - d) * 10) * Math.cos((t - t0) * 25) * (t > t0 + d ? 1 : 0)]; };
export const tint = (col, a) => { if (a <= 0) return; ox.fillStyle = col.replace('A', a); ox.fillRect(0, 0, SW, SH); };
// an overlay leaves by sliding up and out over its last .2 s (or stays to the cut when the shot ends with it)
const outK = (t, t1) => ss(t1 - .2, t1, t);
// the dark scrim behind a card fades slowly (in .7 s, out .6 s): a fast dim reads as a light pop and fails the picture gate
const scrimK = (t, t0, t1) => ss(t0 - .15, t0 + .55, t) * (1 - ss(t1 - .6, t1, t));
// word-wrap for paper text
function wrap(s, maxW, fs, font) { ox.font = `${fs}px "${font}"`; const words = String(s).split(/\s+/), lines = []; let cur = '';
  for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (ox.measureText(tst).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tst; } if (cur) lines.push(cur); return lines; }

// ---------- map: a paper map of the real coastlines around a place, a pin, pulsing rings, the name on a tag ----------
let GEO = null;
export async function loadGeo() { if (!GEO) GEO = await fetch(new URL('./geo/countries50.json', import.meta.url)).then(r => r.json()); return GEO; }
export function map(t, o, t0, t1) {
  if (!GEO) return; const [u, b] = bounceIn(t, t0), out = outK(t, t1);
  tint('rgba(6,10,16,A)', .5 * scrimK(t, t0, t1));
  const w = SW * .84, h = SH * .5, x0 = SW / 2 - w / 2, y0 = SH * .1 - (1 - u) * SH * .7 - out * SH * .75;
  const lat = +o.lat || 0, lon = +o.lon || 0, k = Math.cos(lat * Math.PI / 180);
  // span: degrees of longitude across the card (default 9). Out at sea, it widens until some coast is in view, so the map is never blank
  if (o._span == null) { let sp = +(o.span || 9); const hits = sp2 => GEO.some(c => c.r.some(r => r.some(([lo, la]) => Math.abs(lo - lon) < sp2 * .45 && Math.abs(la - lat) < sp2 * (h / w) * k * .45))); while (sp < 80 && !hits(sp)) sp *= 1.5; o._span = sp; }
  const span = o._span;
  const lonSpan = span, latSpan = span * (h / w) * k;
  const px = lo => x0 + w * ((lo - lon) / lonSpan + .5), py = la => y0 + h * (.5 - (la - lat) / latSpan);
  ox.save(); ox.translate(SW / 2, y0 + h / 2); ox.scale(b, b); ox.rotate(-.02); ox.translate(-SW / 2, -(y0 + h / 2));
  paper(x0, y0, w, h, '#a9bfcc');
  ox.save(); ox.beginPath(); ox.rect(x0, y0, w, h); ox.clip();
  const labels = [];
  for (const c of GEO) for (const ring of c.r) {
    let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9; for (const [lo, la] of ring) { minx = Math.min(minx, lo); maxx = Math.max(maxx, lo); miny = Math.min(miny, la); maxy = Math.max(maxy, la); }
    if (maxx < lon - lonSpan || minx > lon + lonSpan || maxy < lat - latSpan || miny > lat + latSpan) continue;
    ox.beginPath(); ring.forEach(([lo, la], i) => i ? ox.lineTo(px(lo), py(la)) : ox.moveTo(px(lo), py(la))); ox.closePath();
    ox.fillStyle = '#e9dfc4'; ox.fill(); ox.lineWidth = 3.5; ox.strokeStyle = INK; ox.lineJoin = 'round'; ox.stroke();
    const area = (px(maxx) - px(minx)) * (py(miny) - py(maxy)); const lx = (minx + maxx) / 2, ly = (miny + maxy) / 2; if (area > w * h * .06 && maxx - minx < 90 && Math.abs(lx - lon) < lonSpan * .45 && Math.abs(ly - lat) < latSpan * .45) labels.push([c.n, lx, ly, area]);
  }
  // country names: the biggest few, kept inside the card and off the pin
  labels.sort((a, b2) => b2[3] - a[3]); const seen = new Set();
  for (const [n, lo, la] of labels) { if (seen.has(n) || seen.size >= 2) continue; seen.add(n); const X = clamp(px(lo), x0 + w * .18, x0 + w * .82), Y = clamp(py(la), y0 + h * .15, y0 + h * .85); if (Math.hypot(X - px(lon), Y - py(lat)) < w * .15) continue; txt(n.toUpperCase(), X, Y, SW * .04, '#6a5a48', 'center', 'IM Fell English'); }
  if (o.sea) txt(String(o.sea).toUpperCase(), x0 + w * (o.seaX ?? .22), y0 + h * (o.seaY ?? .8), SW * .032, '#3a5a72', 'center', 'IM Fell English');
  const fx = clamp(px(lon), x0 + w * .12, x0 + w * .88), fy = clamp(py(lat), y0 + h * .3, y0 + h * .9);
  for (let i = 0; i < 3; i++) { const q = ((t - t0 - .6) * .9 + i / 3) % 1; if (t > t0 + .6) { ox.strokeStyle = `rgba(196,42,30,${.8 * (1 - q)})`; ox.lineWidth = 5; ox.beginPath(); ox.arc(fx, fy, 14 + q * 80, 0, TAU); ox.stroke(); } }
  ox.restore();
  const pu = ss(t0 + .35, t0 + .6, t);
  if (pu > 0) { const dy = (1 - pu) * -SH * .08; ox.fillStyle = '#c42a1e'; ox.strokeStyle = INK; ox.lineWidth = 5; ox.beginPath(); ox.arc(fx, fy - 46 + dy, 20, Math.PI, 0); ox.lineTo(fx, fy + dy); ox.closePath(); ox.fill(); ox.stroke(); ox.fillStyle = '#f4efe2'; ox.beginPath(); ox.arc(fx, fy - 46 + dy, 7, 0, TAU); ox.fill(); }
  if (pu >= 1 && o.label) { const lw = Math.min(SW * .5, SW * .05 + String(o.label).length * SW * .027), right = fx + lw + 40 < x0 + w; ox.save(); ox.translate(clamp(right ? fx + 30 : fx - 30 - lw, x0 + 12, x0 + w - lw - 12), fy - 100); ox.rotate(-.03); paper(0, -32, lw, 64, '#f4efe2'); fitTxt(String(o.label).toUpperCase(), lw / 2, 2, SW * .044, lw - 24); ox.restore(); }
  ox.restore();
}

// ---------- calendar: a tear-off calendar, the days ripped away from the first date to the last; the last day circled ----------
const WD = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'], MON = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
function days(from, to) {   // 'YYYY-MM-DD' → at most 8 pages, always the first and the last
  const a = new Date(from + 'T12:00:00Z'), b = new Date((to || from) + 'T12:00:00Z'); if (isNaN(a)) return [];
  const n = Math.max(0, Math.round((b - a) / 864e5)), step = Math.max(1, Math.ceil(n / 7)), out = [];
  for (let i = 0; i <= n; i += step) out.push(new Date(a.getTime() + i * 864e5)); if (out[out.length - 1].getTime() !== b.getTime() && n) out.push(b);
  return out.map(d => ({ d: d.getUTCDate(), wd: WD[d.getUTCDay()], m: MON[d.getUTCMonth()], y: d.getUTCFullYear(), sun: d.getUTCDay() === 0 }));
}
export function calendar(t, o, t0, t1) {
  let to = o.to; if (o.days != null && (o.from || o.date)) { const a = new Date((o.from || o.date) + 'T12:00:00Z'); if (!isNaN(a)) to = new Date(a.getTime() + +o.days * 864e5).toISOString().slice(0, 10); }
  const D = days(o.from || o.date, to); if (!D.length) return; const [u, b] = bounceIn(t, t0, .15), out = outK(t, t1);
  tint('rgba(6,10,16,A)', .45 * scrimK(t, t0, t1));
  const w = SW * .54, h = w * 1.15, cx = SW / 2, y0 = SH * .17 - (1 - u) * SH * .7 - out * SH * .7;
  ox.save(); ox.translate(cx, y0 + h / 2); ox.scale(b, b); ox.rotate(.03); ox.translate(-cx, -(y0 + h / 2));
  const n = D.length - 1, flipEnd = t1 - .45, tt = n ? clamp((t - t0 - .15) / Math.max(.3, flipEnd - t0 - .15)) : 1, k = Math.min(n, Math.floor(tt * n + 1e-6)), f = tt * n - k;
  // the header names the month of the page on top (it was always the last page's month, so October pages read DECEMBER)
  const head = D[k < n && f > .35 ? k + 1 : k]; paper(cx - w / 2, y0, w, h * .22, '#b3261e'); fitTxt(`${head.m} ${head.y}`, cx, y0 + h * .11, w * .1, w * .9, '#f4efe2');
  const page = (i, yy, rot, a) => { const P2 = D[i]; ox.save(); ox.globalAlpha = a; ox.translate(cx, yy + h * .39); ox.rotate(rot); paper(-w / 2, -h * .39, w, h * .78, '#f4efe2'); txt(String(P2.d), 0, -h * .04, w * .48, P2.sun ? '#b3261e' : INK); txt(P2.wd, 0, h * .27, w * .085, '#6a5a48'); ox.restore(); };
  page(Math.min(n, k + 1), y0 + h * .22, 0, 1);
  if (k < n) page(k, y0 + h * .22 + f * f * SH * .5, f * .6, (1 - f) ** .6);   // the falling page fades out: no pop when it is gone
  const c = ss(flipEnd, flipEnd + .25, t); if (k === n && c > 0 && o.circle !== false) { ox.strokeStyle = '#c42a1e'; ox.lineWidth = 10; ox.beginPath(); ox.ellipse(cx, y0 + h * .57, w * .34, h * .26, -.1, -1.4, -1.4 + TAU * c); ox.stroke(); }
  ox.restore();
}

// ---------- newspaper: a front page slaps down, masthead, date, a big headline, a woodcut box ----------
export function newspaper(t, o, t0, t1) {
  const [u, b] = bounceIn(t, t0, .16), out = outK(t, t1); tint('rgba(6,10,16,A)', .45 * scrimK(t, t0, t1));
  const w = SW * .82, h = SH * .5, x0 = SW / 2 - w / 2, y0 = SH * .1 - (1 - u) * SH * .7 - out * SH * .7;
  ox.save(); ox.translate(SW / 2, y0 + h / 2); ox.scale(b, b); ox.rotate(-.035); ox.translate(-SW / 2, -(y0 + h / 2));
  paper(x0, y0, w, h, '#ece4d0');
  fitTxt(String(o.masthead || 'THE DAILY NEWS'), SW / 2, y0 + h * .09, w * .11, w * .9, INK, 'IM Fell English');
  ox.fillStyle = INK; ox.fillRect(x0 + w * .05, y0 + h * .155, w * .9, 4); ox.fillRect(x0 + w * .05, y0 + h * .2, w * .9, 2);
  if (o.date) txt(String(o.date).toUpperCase(), SW / 2, y0 + h * .178, w * .032, '#4a3a2a', 'center', 'IM Fell English');
  const lines = wrap(String(o.headline || '').toUpperCase(), w * .88, w * .1, 'Lilita One').slice(0, 3), hf = lines.length > 2 ? w * .085 : w * .1;
  lines.forEach((L, i) => fitTxt(L, SW / 2, y0 + h * (.29 + i * .105), hf, w * .9));
  const yb = y0 + h * (.3 + lines.length * .105);
  if (o.subhead) { const sl = wrap(String(o.subhead), w * .86, w * .042, 'IM Fell English').slice(0, 2); sl.forEach((L, i) => txt(L, SW / 2, yb + i * w * .05, w * .042, '#3a2e22', 'center', 'IM Fell English')); }
  // columns of grey "text" and a picture box
  const R = mulberry(7), top = yb + h * .12; ox.fillStyle = 'rgba(40,30,20,.35)';
  for (let c = 0; c < 3; c++) for (let r = 0; top + r * 14 < y0 + h * .95; r++) { const cx0 = x0 + w * (.05 + c * .31); if (c === 2 && top + r * 14 < top + h * .22) continue; ox.fillRect(cx0, top + r * 14, w * .27 * (.7 + R() * .3), 5); }
  ox.strokeStyle = INK; ox.lineWidth = 4; ox.strokeRect(x0 + w * .67, top - 4, w * .28, h * .2); ox.fillStyle = 'rgba(40,30,20,.18)'; ox.fillRect(x0 + w * .67, top - 4, w * .28, h * .2);
  ox.restore();
}

// ---------- theory cards: up to four cards, each dropping in from above on its word, resting in a pile above the captions ----------
const ICONS = {};
const L5 = () => { ox.lineWidth = 5; ox.strokeStyle = INK; ox.lineJoin = 'round'; ox.lineCap = 'round'; };
ICONS.serpent = (x, y, w) => { L5(); ox.fillStyle = '#3a6a8a'; ox.fillRect(x - w * .42, y + w * .12, w * .84, w * .16);
  for (const [cx, r] of [[-.24, .11], [.02, .12]]) { ox.fillStyle = '#4a7a4a'; ox.beginPath(); ox.arc(x + cx * w, y + w * .14, r * w, Math.PI, 0); ox.arc(x + cx * w, y + w * .14, (r - .06) * w, 0, Math.PI, true); ox.closePath(); ox.fill(); ox.stroke(); }
  ox.fillStyle = '#4a7a4a'; ox.beginPath(); ox.moveTo(x + w * .16, y + w * .14); ox.quadraticCurveTo(x + w * .2, y - w * .2, x + w * .3, y - w * .2); ox.lineTo(x + w * .4, y - w * .14); ox.lineTo(x + w * .3, y - w * .1); ox.quadraticCurveTo(x + w * .26, y + w * .02, x + w * .24, y + w * .14); ox.closePath(); ox.fill(); ox.stroke();
  ox.fillStyle = '#ffe06a'; ox.beginPath(); ox.arc(x + w * .3, y - w * .17, 6, 0, TAU); ox.fill(); ox.fillStyle = INK; ox.beginPath(); ox.arc(x + w * .305, y - w * .17, 2.5, 0, TAU); ox.fill(); };
ICONS.ship = (x, y, w) => { L5(); ox.fillStyle = '#3a4a6a'; ox.fillRect(x - w * .42, y + w * .14, w * .84, w * .14);
  ox.fillStyle = '#1a1a1e'; ox.beginPath(); ox.moveTo(x - w * .3, y + w * .1); ox.lineTo(x + w * .32, y + w * .1); ox.lineTo(x + w * .24, y + w * .2); ox.lineTo(x - w * .24, y + w * .2); ox.closePath(); ox.fill(); ox.stroke();
  for (const [mx, mh] of [[-.1, .4], [.12, .34]]) { ox.beginPath(); ox.moveTo(x + mx * w, y + w * .1); ox.lineTo(x + mx * w, y + (.1 - mh) * w); ox.stroke(); ox.fillStyle = '#e8dcc0'; ox.beginPath(); ox.moveTo(x + mx * w + 3, y + (.12 - mh) * w); ox.lineTo(x + (mx + .16) * w, y + (.06 - mh * .4) * w); ox.lineTo(x + mx * w + 3, y + w * .04); ox.closePath(); ox.fill(); ox.stroke(); } };
ICONS.dagger = (x, y, w) => { ox.save(); ox.translate(x, y + w * .08); ox.rotate(-.6); L5();
  ox.fillStyle = '#c8ccd0'; ox.beginPath(); ox.moveTo(-w * .04, -w * .05); ox.lineTo(0, -w * .38); ox.lineTo(w * .04, -w * .05); ox.closePath(); ox.fill(); ox.stroke();
  ox.fillStyle = '#c9a35a'; ox.fillRect(-w * .1, -w * .06, w * .2, w * .04); ox.strokeRect(-w * .1, -w * .06, w * .2, w * .04);
  ox.fillStyle = '#4a2e1a'; ox.fillRect(-w * .03, -w * .02, w * .06, w * .16); ox.strokeRect(-w * .03, -w * .02, w * .06, w * .16); ox.restore();
  ox.fillStyle = '#b3261e'; ox.beginPath(); ox.arc(x + w * .16, y + w * .04, 9, 0, TAU); ox.fill(); ox.beginPath(); ox.moveTo(x + w * .16 - 9, y + w * .04); ox.lineTo(x + w * .16, y + w * .04 - 22); ox.lineTo(x + w * .16 + 9, y + w * .04); ox.fill(); };
ICONS.ghost = (x, y, w) => { L5(); ox.fillStyle = '#f4f2ec'; ox.beginPath(); ox.moveTo(x - w * .22, y + w * .26); ox.lineTo(x - w * .22, y - w * .08); ox.arc(x, y - w * .08, w * .22, Math.PI, 0); ox.lineTo(x + w * .22, y + w * .26);
  for (let i = 0; i < 4; i++) ox.quadraticCurveTo(x + w * (.22 - (i + .5) * .11), y + w * (i % 2 ? .3 : .2), x + w * (.22 - (i + 1) * .11), y + w * .26); ox.closePath(); ox.fill(); ox.stroke();
  ox.fillStyle = INK; for (const s of [-1, 1]) { ox.beginPath(); ox.ellipse(x + s * w * .08, y - w * .08, w * .035, w * .055, 0, 0, TAU); ox.fill(); } ox.beginPath(); ox.ellipse(x, y + w * .04, w * .04, w * .05, 0, 0, TAU); ox.fill(); };
ICONS.skull = (x, y, w) => { L5(); ox.fillStyle = '#efe8d6'; ox.beginPath(); ox.arc(x, y - w * .06, w * .2, Math.PI * .85, Math.PI * .15); ox.lineTo(x + w * .12, y + w * .2); ox.lineTo(x - w * .12, y + w * .2); ox.closePath(); ox.fill(); ox.stroke();
  ox.fillStyle = INK; for (const s of [-1, 1]) { ox.beginPath(); ox.arc(x + s * w * .08, y - w * .04, w * .055, 0, TAU); ox.fill(); } ox.beginPath(); ox.moveTo(x, y + w * .04); ox.lineTo(x - w * .03, y + w * .1); ox.lineTo(x + w * .03, y + w * .1); ox.fill();
  for (let i = -2; i <= 2; i++) { ox.beginPath(); ox.moveTo(x + i * w * .04, y + w * .14); ox.lineTo(x + i * w * .04, y + w * .2); ox.stroke(); } };
ICONS.question = (x, y, w) => { txt('?', x, y + w * .02, w * .62, '#c42a1e'); ox.lineWidth = 5; ox.strokeStyle = INK; ox.font = `${w * .62}px "Lilita One"`; ox.textAlign = 'center'; ox.textBaseline = 'middle'; ox.strokeText('?', x, y + w * .02); ox.textAlign = 'start'; };
ICONS.eye = (x, y, w) => { L5(); ox.fillStyle = '#f4efe2'; ox.beginPath(); ox.moveTo(x - w * .34, y); ox.quadraticCurveTo(x, y - w * .28, x + w * .34, y); ox.quadraticCurveTo(x, y + w * .28, x - w * .34, y); ox.closePath(); ox.fill(); ox.stroke();
  ox.fillStyle = '#3a6a8a'; ox.beginPath(); ox.arc(x, y, w * .12, 0, TAU); ox.fill(); ox.stroke(); ox.fillStyle = INK; ox.beginPath(); ox.arc(x, y, w * .055, 0, TAU); ox.fill(); };
ICONS.footprint = (x, y, w) => { ox.fillStyle = INK; for (const [dx, dy, r] of [[-.12, .06, 1], [.12, -.14, 1]]) { ox.beginPath(); ox.ellipse(x + dx * w, y + dy * w + w * .06, w * .07 * r, w * .12, 0, 0, TAU); ox.fill(); for (let k = 0; k < 4; k++) { ox.beginPath(); ox.arc(x + dx * w - w * .06 + k * w * .04, y + dy * w - w * .1, w * .022, 0, TAU); ox.fill(); } } };
ICONS.hoof = (x, y, w) => { ox.fillStyle = INK; for (const [dx, dy] of [[-.12, .1], [.12, -.12]]) { ox.beginPath(); ox.arc(x + dx * w, y + dy * w, w * .1, Math.PI * .1, Math.PI * 1.9); ox.lineTo(x + dx * w, y + dy * w + w * .02); ox.closePath(); ox.fill(); } };
ICONS.ufo = (x, y, w) => { L5(); ox.fillStyle = '#9ad0b8'; ox.beginPath(); ox.arc(x, y - w * .02, w * .13, Math.PI, 0); ox.fill(); ox.stroke(); ox.fillStyle = '#b8bcc4'; ox.beginPath(); ox.ellipse(x, y + w * .02, w * .34, w * .08, 0, 0, TAU); ox.fill(); ox.stroke();
  ox.fillStyle = 'rgba(255,230,120,.6)'; ox.beginPath(); ox.moveTo(x - w * .12, y + w * .08); ox.lineTo(x + w * .12, y + w * .08); ox.lineTo(x + w * .24, y + w * .34); ox.lineTo(x - w * .24, y + w * .34); ox.closePath(); ox.fill(); };
ICONS.wave = (x, y, w) => { L5(); ox.fillStyle = '#3a7a82'; ox.beginPath(); ox.moveTo(x - w * .4, y + w * .26); ox.quadraticCurveTo(x - w * .3, y - w * .3, x + w * .1, y - w * .22); ox.quadraticCurveTo(x + w * .3, y - w * .18, x + w * .2, y - w * .02); ox.quadraticCurveTo(x + w * .08, y - w * .12, x + w * .02, y - w * .02); ox.quadraticCurveTo(x + w * .2, y + w * .2, x + w * .4, y + w * .26); ox.closePath(); ox.fill(); ox.stroke(); };
ICONS.fire = (x, y, w) => { L5(); for (const [s, c] of [[1, '#e8541c'], [.66, '#ffa02c'], [.36, '#ffe08a']]) { ox.fillStyle = c; ox.beginPath(); ox.moveTo(x, y + w * .26); ox.bezierCurveTo(x - w * .3 * s, y + w * .2, x - w * .2 * s, y - w * .1, x, y - w * .3 * s); ox.bezierCurveTo(x + w * .2 * s, y - w * .1, x + w * .3 * s, y + w * .2, x, y + w * .26); ox.fill(); if (s === 1) ox.stroke(); } };
ICONS.poison = (x, y, w) => { L5(); ox.fillStyle = '#5a8a4a'; ox.beginPath(); ox.moveTo(x - w * .06, y - w * .3); ox.lineTo(x + w * .06, y - w * .3); ox.lineTo(x + w * .06, y - w * .12); ox.lineTo(x + w * .18, y + w * .02); ox.lineTo(x + w * .18, y + w * .28); ox.lineTo(x - w * .18, y + w * .28); ox.lineTo(x - w * .18, y + w * .02); ox.lineTo(x - w * .06, y - w * .12); ox.closePath(); ox.fill(); ox.stroke();
  ICONS.skull(x, y + w * .12, w * .45); };
ICONS.storm = (x, y, w) => { L5(); ox.fillStyle = '#6a7480'; for (const [dx, dy, r] of [[-.14, 0, .14], [.04, -.08, .17], [.2, .02, .12]]) { ox.beginPath(); ox.arc(x + dx * w, y + dy * w - w * .06, r * w, 0, TAU); ox.fill(); ox.stroke(); }
  ox.fillStyle = '#ffd23a'; ox.beginPath(); ox.moveTo(x, y + w * .04); ox.lineTo(x - w * .08, y + w * .2); ox.lineTo(x, y + w * .2); ox.lineTo(x - w * .05, y + w * .34); ox.lineTo(x + w * .1, y + w * .14); ox.lineTo(x + w * .02, y + w * .14); ox.lineTo(x + w * .08, y + w * .04); ox.closePath(); ox.fill(); ox.stroke(); };
ICONS.devil = (x, y, w) => { L5(); ox.fillStyle = '#b3261e'; ox.beginPath(); ox.arc(x, y + w * .04, w * .2, 0, TAU); ox.fill(); ox.stroke(); for (const s of [-1, 1]) { ox.beginPath(); ox.moveTo(x + s * w * .12, y - w * .1); ox.quadraticCurveTo(x + s * w * .22, y - w * .2, x + s * w * .2, y - w * .32); ox.quadraticCurveTo(x + s * w * .12, y - w * .2, x + s * w * .04, y - w * .14); ox.closePath(); ox.fillStyle = '#efe8d6'; ox.fill(); ox.stroke(); }
  ox.fillStyle = '#ffe06a'; for (const s of [-1, 1]) { ox.beginPath(); ox.ellipse(x + s * w * .08, y, w * .04, w * .025, s * .4, 0, TAU); ox.fill(); } ox.beginPath(); ox.moveTo(x - w * .1, y + w * .1); ox.quadraticCurveTo(x, y + w * .18, x + w * .1, y + w * .1); ox.stroke(); };
// canids in profile, facing right (wolf, wolf-dog, hyena): one silhouette, its back sloped, ears and tail varied
function canid(x, y, w, c) {
  y += w * .06; w *= .82;   // the ear tips stay inside the card's picture box
  const sl = c.slope || 0, P = (a, b) => [x + a * w, y + b * w];
  const pts = [[-.46, .04 - (c.tail === 'curl' ? .2 : 0)], [-.3, -.08 + sl], [-.05, -.1 + sl * .5], [.12, -.13], [.2, -.2], [.22, -.27],
    c.ear === 'round' ? [.24, -.34] : c.ear === 'flop' ? [.2, -.3] : [.26, -.39], c.ear === 'flop' ? [.25, -.18] : [.3, -.27], [.34, -.24],
    [c.snout || .47, -.17], [(c.snout || .47) + .02, -.13], [.38, -.09], [.26, -.04], [.2, .06], [.21, .3], [.14, .3], [.13, .1], [-.02, .07],
    [-.17, .1 + sl * .3], [-.18, .3], [-.26, .3], [-.26, .17], [-.31, .07], [-.36, .05], [-.46, .08 - (c.tail === 'curl' ? .2 : 0)]];
  L5(); ox.fillStyle = c.col; ox.beginPath(); pts.forEach(([a, b], i) => { const [X, Y] = P(a, b); i ? ox.lineTo(X, Y) : ox.moveTo(X, Y); }); ox.closePath(); ox.fill(); ox.stroke();
  if (c.stripe) { ox.strokeStyle = c.stripe; ox.lineWidth = w * .035; ox.beginPath(); ox.moveTo(...P(-.3, -.06 + sl)); ox.lineTo(...P(-.05, -.08 + sl * .5)); ox.lineTo(...P(.12, -.11)); ox.stroke(); }
  if (c.spots) { ox.fillStyle = 'rgba(30,20,10,.55)'; for (const [a, b] of [[-.2, -.01], [-.08, .01], [.04, -.03], [-.14, -.06], [.08, .03], [-.25, .02]]) { ox.beginPath(); ox.arc(...P(a, b), w * .022, 0, TAU); ox.fill(); } }
  if (c.collar) { ox.strokeStyle = '#b3261e'; ox.lineWidth = w * .035; ox.beginPath(); ox.moveTo(...P(.19, -.19)); ox.lineTo(...P(.27, -.05)); ox.stroke(); }
  ox.fillStyle = '#e0a020'; ox.beginPath(); ox.arc(...P(.33, -.2), w * .025, 0, TAU); ox.fill(); ox.fillStyle = INK; ox.beginPath(); ox.arc(...P((c.snout || .47) + .02, -.15), w * .018, 0, TAU); ox.fill();
}
ICONS.wolf = (x, y, w) => canid(x, y, w, { col: '#7a5a3c', stripe: '#2a1a10' });
ICONS.wolfdog = (x, y, w) => canid(x, y, w, { col: '#8a8478', ear: 'flop', collar: 1, snout: .44 });
ICONS.hyena = (x, y, w) => canid(x, y, w, { col: '#b09060', slope: .1, ear: 'round', spots: 1, snout: .44 });
ICONS.avalanche = (x, y, w) => { L5(); ox.fillStyle = '#8a96a8'; ox.beginPath(); ox.moveTo(x - w * .44, y + w * .3); ox.lineTo(x - w * .05, y - w * .36); ox.lineTo(x + w * .44, y + w * .3); ox.closePath(); ox.fill(); ox.stroke();
  ox.fillStyle = '#f4f6fa'; ox.beginPath(); ox.moveTo(x - w * .05, y - w * .36); ox.lineTo(x - w * .2, y - w * .1); ox.lineTo(x - w * .02, y - w * .16); ox.lineTo(x + w * .14, y - w * .06); ox.closePath(); ox.fill(); ox.stroke();
  ox.fillStyle = '#ffffff'; for (const [a, b, r] of [[-.22, .12, .1], [-.08, .2, .12], [.08, .14, .09], [-.3, .24, .08]]) { ox.beginPath(); ox.arc(x + a * w, y + b * w, r * w, 0, TAU); ox.fill(); ox.stroke(); } };
ICONS.crane = (x, y, w) => { L5(); ox.fillStyle = '#9a9894';
  ox.beginPath(); ox.moveTo(x - w * .26, y + w * .02); ox.quadraticCurveTo(x - w * .1, y - w * .12, x + w * .14, y - w * .06); ox.quadraticCurveTo(x + w * .3, y, x + w * .34, y + w * .1); ox.quadraticCurveTo(x + w * .1, y + w * .14, x - w * .26, y + w * .02); ox.closePath(); ox.fill(); ox.stroke();
  ox.beginPath(); ox.moveTo(x - w * .2, y); ox.quadraticCurveTo(x - w * .26, y - w * .2, x - w * .2, y - w * .32); ox.stroke();
  ox.fillStyle = '#9a9894'; ox.beginPath(); ox.arc(x - w * .19, y - w * .34, w * .05, 0, TAU); ox.fill(); ox.stroke(); ox.fillStyle = '#c42a1a'; ox.beginPath(); ox.arc(x - w * .19, y - w * .37, w * .03, 0, TAU); ox.fill();
  ox.beginPath(); ox.moveTo(x - w * .23, y - w * .34); ox.lineTo(x - w * .36, y - w * .3); ox.stroke();
  for (const lx of [-.02, .06]) { ox.beginPath(); ox.moveTo(x + lx * w, y + w * .1); ox.lineTo(x + (lx - .02) * w, y + w * .34); ox.stroke(); } };
ICONS.owl = (x, y, w) => { L5(); ox.fillStyle = '#8a6a4a'; ox.beginPath(); ox.ellipse(x, y + w * .04, w * .2, w * .27, 0, 0, TAU); ox.fill(); ox.stroke();
  ox.fillStyle = '#c8b090'; ox.beginPath(); ox.ellipse(x, y + w * .1, w * .12, w * .16, 0, 0, TAU); ox.fill();
  ox.strokeStyle = 'rgba(90,60,30,.8)'; ox.lineWidth = 3; for (let k = 0; k < 4; k++) { ox.beginPath(); ox.moveTo(x - w * .08, y + w * (.02 + k * .06)); ox.lineTo(x + w * .08, y + w * (.02 + k * .06)); ox.stroke(); } L5();
  for (const s of [-1, 1]) { ox.fillStyle = '#e8dcc0'; ox.beginPath(); ox.arc(x + s * w * .085, y - w * .1, w * .075, 0, TAU); ox.fill(); ox.stroke(); ox.fillStyle = INK; ox.beginPath(); ox.arc(x + s * w * .085, y - w * .1, w * .035, 0, TAU); ox.fill(); }
  ox.fillStyle = '#e8b030'; ox.beginPath(); ox.moveTo(x - w * .025, y - w * .05); ox.lineTo(x + w * .025, y - w * .05); ox.lineTo(x, y); ox.closePath(); ox.fill();
  ox.fillStyle = '#5a3a1e'; ox.fillRect(x - w * .3, y + w * .3, w * .6, w * .05); };
ICONS.animal = (x, y, w) => { L5(); ox.fillStyle = '#5a4a3a'; ox.beginPath(); ox.ellipse(x, y + w * .06, w * .26, w * .14, 0, 0, TAU); ox.fill(); ox.stroke(); ox.beginPath(); ox.arc(x + w * .26, y - w * .06, w * .1, 0, TAU); ox.fill(); ox.stroke();
  for (const dx of [-.16, -.06, .08, .18]) { ox.beginPath(); ox.moveTo(x + dx * w, y + w * .16); ox.lineTo(x + dx * w, y + w * .3); ox.stroke(); } ox.fillStyle = '#ffe06a'; ox.beginPath(); ox.arc(x + w * .29, y - w * .08, 4, 0, TAU); ox.fill(); };
ICONS.cross = (x, y, w) => { L5(); ox.fillStyle = '#c9a35a'; ox.fillRect(x - w * .04, y - w * .3, w * .08, w * .58); ox.strokeRect(x - w * .04, y - w * .3, w * .08, w * .58); ox.fillRect(x - w * .18, y - w * .16, w * .36, w * .08); ox.strokeRect(x - w * .18, y - w * .16, w * .36, w * .08); };
ICONS.letter = (x, y, w) => { L5(); ox.fillStyle = '#f4ecd8'; ox.fillRect(x - w * .3, y - w * .18, w * .6, w * .4); ox.strokeRect(x - w * .3, y - w * .18, w * .6, w * .4); ox.beginPath(); ox.moveTo(x - w * .3, y - w * .18); ox.lineTo(x, y + w * .06); ox.lineTo(x + w * .3, y - w * .18); ox.stroke(); ox.fillStyle = '#b3261e'; ox.beginPath(); ox.arc(x, y + w * .06, w * .05, 0, TAU); ox.fill(); };
ICONS.clock = (x, y, w) => { L5(); ox.fillStyle = '#efe6cc'; ox.beginPath(); ox.arc(x, y, w * .27, 0, TAU); ox.fill(); ox.stroke(); ox.beginPath(); ox.moveTo(x, y); ox.lineTo(x, y - w * .18); ox.moveTo(x, y); ox.lineTo(x + w * .12, y + w * .05); ox.stroke(); };
ICONS.key = (x, y, w) => { L5(); ox.strokeStyle = '#c9a35a'; ox.lineWidth = 9; ox.beginPath(); ox.arc(x - w * .18, y, w * .1, 0, TAU); ox.moveTo(x - w * .08, y); ox.lineTo(x + w * .3, y); ox.moveTo(x + w * .22, y); ox.lineTo(x + w * .22, y + w * .1); ox.moveTo(x + w * .3, y); ox.lineTo(x + w * .3, y + w * .1); ox.stroke(); };
ICONS.money = (x, y, w) => { L5(); ox.fillStyle = '#e8c45a'; for (let i = 0; i < 3; i++) { ox.beginPath(); ox.ellipse(x - w * .08 + i * w * .08, y + w * .12 - i * w * .08, w * .16, w * .06, 0, 0, TAU); ox.fill(); ox.stroke(); } txt('$', x + w * .08, y - w * .04, w * .14, INK); };
ICONS.house = (x, y, w) => { L5(); ox.fillStyle = '#e8dcc0'; ox.fillRect(x - w * .22, y - w * .04, w * .44, w * .3); ox.strokeRect(x - w * .22, y - w * .04, w * .44, w * .3); ox.fillStyle = '#7a3a2e'; ox.beginPath(); ox.moveTo(x - w * .3, y - w * .02); ox.lineTo(x, y - w * .28); ox.lineTo(x + w * .3, y - w * .02); ox.closePath(); ox.fill(); ox.stroke(); ox.fillStyle = '#3a2a1e'; ox.fillRect(x - w * .05, y + w * .1, w * .1, w * .16); };
ICONS.person = (x, y, w) => { L5(); ox.fillStyle = '#41644c'; ox.beginPath(); ox.moveTo(x - w * .18, y + w * .3); ox.quadraticCurveTo(x, y - w * .1, x + w * .18, y + w * .3); ox.closePath(); ox.fill(); ox.stroke(); ox.fillStyle = '#f2d0ae'; ox.beginPath(); ox.arc(x, y - w * .12, w * .12, 0, TAU); ox.fill(); ox.stroke(); };
// everyday objects a story names (a coat found in an outhouse, trousers in the woods, an empty carriage)
const poly = (pts, x, y, w, fill) => { L5(); ox.fillStyle = fill; ox.beginPath(); pts.forEach(([a, b], i) => i ? ox.lineTo(x + a * w, y + b * w) : ox.moveTo(x + a * w, y + b * w)); ox.closePath(); ox.fill(); ox.stroke(); };
ICONS.coat = (x, y, w) => { poly([[-.1, -.28], [.1, -.28], [.3, -.18], [.36, .2], [.26, .22], [.22, -.02], [.22, .32], [-.22, .32], [-.22, -.02], [-.26, .22], [-.36, .2], [-.3, -.18]], x, y, w, '#6a4a32');
  ox.fillStyle = '#d8c8a8'; ox.beginPath(); ox.moveTo(x - w * .1, y - w * .28); ox.lineTo(x, y - w * .06); ox.lineTo(x + w * .1, y - w * .28); ox.closePath(); ox.fill(); ox.stroke();
  ox.beginPath(); ox.moveTo(x, y - w * .06); ox.lineTo(x, y + w * .32); ox.stroke(); ox.fillStyle = '#c9a35a'; for (const k of [.04, .14, .24]) { ox.beginPath(); ox.arc(x + w * .04, y + k * w, 5, 0, TAU); ox.fill(); } };
ICONS.trousers = (x, y, w) => { poly([[-.2, -.28], [.2, -.28], [.24, .32], [.06, .32], [0, -.04], [-.06, .32], [-.24, .32]], x, y, w, '#4a5a6a');
  ox.fillStyle = '#3a2a1e'; ox.fillRect(x - w * .2, y - w * .28, w * .4, w * .06); ox.strokeRect(x - w * .2, y - w * .28, w * .4, w * .06); };
ICONS.carriage = (x, y, w) => { poly([[-.3, -.2], [.22, -.2], [.3, -.12], [.3, .14], [-.3, .14]], x, y, w, '#2a2a34');
  ox.fillStyle = '#e8d8a8'; ox.fillRect(x - w * .22, y - w * .14, w * .16, w * .14); ox.strokeRect(x - w * .22, y - w * .14, w * .16, w * .14); ox.fillRect(x + w * .04, y - w * .14, w * .16, w * .14); ox.strokeRect(x + w * .04, y - w * .14, w * .16, w * .14);
  for (const dx of [-.2, .2]) { ox.fillStyle = '#8a5a2a'; ox.beginPath(); ox.arc(x + dx * w, y + w * .2, w * .1, 0, TAU); ox.fill(); ox.stroke(); ox.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; ox.moveTo(x + dx * w + Math.cos(a) * w * .1, y + w * .2 + Math.sin(a) * w * .1); ox.lineTo(x + dx * w - Math.cos(a) * w * .1, y + w * .2 - Math.sin(a) * w * .1); } ox.stroke(); } };
ICONS.hat = (x, y, w) => { poly([[-.14, .1], [-.13, -.24], [.13, -.24], [.14, .1]], x, y, w, '#1a1a1e'); ox.fillStyle = '#7a2a22'; ox.fillRect(x - w * .14, y + w * .02, w * .28, w * .05);
  poly([[-.3, .1], [.3, .1], [.26, .16], [-.26, .16]], x, y, w, '#1a1a1e'); };
ICONS.boot = (x, y, w) => { poly([[-.14, -.28], [.06, -.28], [.06, .08], [.3, .14], [.3, .26], [-.14, .26]], x, y, w, '#4a2e1a'); ox.beginPath(); ox.moveTo(x - w * .14, y + w * .2); ox.lineTo(x + w * .3, y + w * .2); ox.stroke(); };
ICONS.gun = (x, y, w) => { poly([[-.32, -.1], [.3, -.1], [.3, -.02], [-.06, -.02], [-.1, .06], [-.2, .26], [-.32, .22], [-.24, .02], [-.32, .0]], x, y, w, '#3a3a40'); ox.fillStyle = '#6a4a2a'; poly([[-.3, -.02], [-.1, -.02], [-.18, .24], [-.3, .2]], x, y, w, '#6a4a2a'); };
ICONS.rope = (x, y, w) => { L5(); ox.strokeStyle = '#a8864a'; ox.lineWidth = 12; ox.beginPath(); ox.moveTo(x, y - w * .32); ox.lineTo(x, y - w * .04); ox.stroke(); ox.beginPath(); ox.ellipse(x, y + w * .12, w * .14, w * .16, 0, 0, TAU); ox.stroke();
  ox.lineWidth = 3; ox.strokeStyle = INK; ox.beginPath(); ox.ellipse(x, y + w * .12, w * .2, w * .22, 0, 0, TAU); ox.stroke(); ox.beginPath(); ox.ellipse(x, y + w * .12, w * .08, w * .1, 0, 0, TAU); ox.stroke(); };
ICONS.bottle = (x, y, w) => { poly([[-.05, -.32], [.05, -.32], [.05, -.16], [.14, -.06], [.14, .3], [-.14, .3], [-.14, -.06], [-.05, -.16]], x, y, w, '#3a6a4a'); ox.fillStyle = '#f0e6cc'; ox.fillRect(x - w * .12, y + w * .02, w * .24, w * .14); ox.strokeRect(x - w * .12, y + w * .02, w * .24, w * .14); };
ICONS.ring = (x, y, w) => { L5(); ox.strokeStyle = INK; ox.lineWidth = 16; ox.beginPath(); ox.arc(x, y + w * .08, w * .17, 0, TAU); ox.stroke(); ox.strokeStyle = '#e8c45a'; ox.lineWidth = 9; ox.stroke(); L5();
  poly([[-.07, -.1], [.07, -.1], [.1, -.17], [0, -.27], [-.1, -.17]], x, y, w, '#9ad8f0'); };
ICONS.candle = (x, y, w) => { poly([[-.08, -.06], [.08, -.06], [.08, .3], [-.08, .3]], x, y, w, '#f0e8d0'); ox.fillStyle = '#ffb02c'; ox.beginPath(); ox.moveTo(x, y - w * .3); ox.quadraticCurveTo(x + w * .07, y - w * .14, x, y - w * .1); ox.quadraticCurveTo(x - w * .07, y - w * .14, x, y - w * .3); ox.fill(); ox.stroke(); };
ICONS.axe = (x, y, w) => { poly([[-.03, -.3], [.03, -.3], [.03, .32], [-.03, .32]], x, y, w, '#8a5a2a'); poly([[.03, -.28], [.26, -.34], [.3, -.1], [.03, -.12]], x, y, w, '#b8bcc4'); };
ICONS.blood = (x, y, w) => { L5(); ox.fillStyle = '#a01c16'; for (const [dx, dy, r] of [[0, 0, 1], [-.2, .18, .5], [.2, .2, .4]]) { ox.beginPath(); ox.arc(x + dx * w, y + dy * w + w * .06, w * .1 * r, 0, Math.PI); ox.lineTo(x + dx * w, y + dy * w - w * .16 * r); ox.closePath(); ox.fill(); ox.stroke(); } };
ICONS.lantern = (x, y, w) => { poly([[-.12, -.18], [.12, -.18], [.14, .24], [-.14, .24]], x, y, w, '#ffd27a'); ox.fillStyle = '#2a2a2a'; ox.fillRect(x - w * .16, y - w * .24, w * .32, w * .07); ox.fillRect(x - w * .16, y + w * .22, w * .32, w * .06);
  ox.beginPath(); ox.arc(x, y - w * .28, w * .06, Math.PI, 0); ox.stroke(); ox.beginPath(); ox.moveTo(x - w * .05, y - w * .18); ox.lineTo(x - w * .05, y + w * .22); ox.moveTo(x + w * .05, y - w * .18); ox.lineTo(x + w * .05, y + w * .22); ox.stroke(); };
ICONS.coffin = (x, y, w) => { poly([[-.1, -.32], [.1, -.32], [.18, -.16], [.12, .32], [-.12, .32], [-.18, -.16]], x, y, w, '#5a3a22'); ox.fillStyle = '#c9a35a'; ox.fillRect(x - w * .015, y - w * .18, w * .03, w * .2); ox.fillRect(x - w * .07, y - w * .12, w * .14, w * .03); };
ICONS.bone = (x, y, w) => { ox.save(); ox.translate(x, y); ox.rotate(-.5); L5(); ox.fillStyle = '#efe8d6'; ox.fillRect(-w * .24, -w * .04, w * .48, w * .08); ox.strokeRect(-w * .24, -w * .04, w * .48, w * .08);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { ox.beginPath(); ox.arc(sx * w * .26, sy * w * .05, w * .06, 0, TAU); ox.fill(); ox.stroke(); } ox.restore(); };
ICONS.train = (x, y, w) => { poly([[-.32, -.1], [.1, -.1], [.1, -.22], [.28, -.22], [.28, .18], [-.32, .18]], x, y, w, '#2a3a5a'); poly([[-.26, -.22], [-.16, -.22], [-.16, -.1], [-.26, -.1]], x, y, w, '#3a3a3a');
  for (const dx of [-.22, 0, .2]) { ox.fillStyle = '#7a1a16'; ox.beginPath(); ox.arc(x + dx * w, y + w * .22, w * .07, 0, TAU); ox.fill(); ox.stroke(); } };
ICONS.plane = (x, y, w) => { poly([[-.34, .0], [.3, -.04], [.34, .02], [.3, .06], [-.34, .06]], x, y, w, '#c8ccd2'); poly([[-.06, .0], [.08, .0], [-.04, -.3], [-.12, -.3]], x, y, w, '#a8b0b8'); poly([[-.06, .06], [.08, .06], [-.04, .3], [-.12, .3]], x, y, w, '#a8b0b8'); poly([[-.34, .0], [-.24, .0], [-.32, -.14]], x, y, w, '#a8b0b8'); };
ICONS.map = (x, y, w) => { poly([[-.32, -.22], [-.1, -.26], [.1, -.22], [.32, -.26], [.32, .24], [.1, .28], [-.1, .24], [-.32, .28]], x, y, w, '#efe2c0'); ox.setLineDash([6, 6]); ox.beginPath(); ox.moveTo(x - w * .24, y + w * .14); ox.quadraticCurveTo(x - w * .04, y - w * .14, x + w * .16, y + w * .02); ox.stroke(); ox.setLineDash([]);
  ox.strokeStyle = '#b3261e'; ox.lineWidth = 7; ox.beginPath(); ox.moveTo(x + w * .12, y - w * .04); ox.lineTo(x + w * .22, y + w * .08); ox.moveTo(x + w * .22, y - w * .04); ox.lineTo(x + w * .12, y + w * .08); ox.stroke(); };
export const ICON_NAMES = Object.keys(ICONS);
function card1(t, t0, x, y, rot, label, icon, t1, face, sc = 1) {
  const [u, b] = bounceIn(t, t0); if (u <= 0) return; const out = outK(t, t1), w = SW * .4 * sc, h = SW * .46 * sc;
  ox.save(); ox.translate(x, y - (1 - u) * SH * .6 - out * SH * .7); ox.rotate(rot + (1 - u) * .25); ox.scale(b, b); paper(-w / 2, -h / 2, w, h, '#f4ecd8');
  if (face) { const fw = w * .84, fh = h * .6; ox.fillStyle = '#c8b898'; ox.fillRect(-fw / 2, -h * .44, fw, fh); ox.save(); ox.beginPath(); ox.rect(-fw / 2, -h * .44, fw, fh); ox.clip(); const hw = fw * .95, hh = hw * 440 / 520; ox.drawImage(face, -hw / 2, -h * .44 + fh - hh * .98, hw, hh); ox.restore(); ox.strokeStyle = INK; ox.lineWidth = 4; ox.strokeRect(-fw / 2, -h * .44, fw, fh); }
  else (ICONS[icon] || ICONS.question)(0, -h * .1, w); if (label) fitTxt(String(label).toUpperCase(), 0, h * .36, SW * (String(label).length > 10 ? .044 : .052), w * .9); ox.restore();
}
// the pile: positions for 1..4 cards, every card's bottom edge above 68% and each label left readable by the next
// on a medium or close shot the face fills the top half: the cards sit smaller, lower, over the chest (still above 68%)
const PILES_LOW = { 1: [[.5, .575, -.04]], 2: [[.27, .57, -.07], [.73, .58, .06]], 3: [[.2, .55, -.07], [.5, .565, .05], [.8, .55, -.06]], 4: [[.2, .5, -.07], [.5, .56, .05], [.8, .5, -.06], [.5, .44, .03]] };
const PILES = { 1: [[.5, .3, -.04]], 2: [[.3, .24, -.07], [.7, .3, .06]], 3: [[.3, .2, -.07], [.7, .27, .06], [.4, .5, -.04]], 4: [[.29, .19, -.07], [.71, .2, .06], [.29, .47, .04], [.71, .48, -.05]] };
export function cards(t, o, t0, t1, at, cast) {
  const items = (o.items || []).slice(0, 4), low = !!o._close, P2 = low ? PILES_LOW : PILES, pos = P2[items.length] || P2[1], sc = low ? (items.length > 2 ? .62 : .78) : 1;
  tint('rgba(6,8,14,A)', .5 * scrimK(t, t0, t1));
  items.forEach((it, i) => { const tt = it.word && at ? at(it.word) - .06 : t0 + i * .5; const [px, py, rot] = pos[i]; const who = it.who && cast?.[it.who] && !cast[it.who].animal ? cast[it.who] : null;
    card1(t, tt, SW * px, SH * py, rot, it.label || who?.name, it.icon, t1, who ? headCanvas(it.who, who) : null, sc); });
}

// ---------- stamp: a red rubber stamp slams onto the frame (GONE, UNSOLVED, CASE CLOSED) ----------
export function stamp(t, o, t0, t1) {
  const g = ss(t0 - .05, t0 + .12, t), out = outK(t, t1); if (g <= 0) return; const s = String(o.text || 'UNSOLVED').toUpperCase();
  ox.save(); ox.translate(SW * (o.x ?? .5), SH * (o.y ?? .38)); ox.rotate(o.rot ?? -.16); const k = 1 + .6 * (1 - g); ox.scale(k, k); ox.globalAlpha = g * (1 - out);
  ox.font = `${SW * .12}px "Lilita One"`; const w = Math.min(SW * .8, ox.measureText(s).width + SW * .1), h = SW * .17;
  ox.strokeStyle = '#d43a2a'; ox.lineWidth = 12; ox.strokeRect(-w / 2, -h / 2, w, h); ox.lineWidth = 4; ox.strokeRect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28);
  fitTxt(s, 0, 6, SW * .12, w - SW * .08, '#d43a2a');
  // the ink is never solid: speckle it with the frame showing through
  const R = mulberry(3); ox.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 160; i++) { ox.beginPath(); ox.arc((R() - .5) * w, (R() - .5) * h, 1 + R() * 4, 0, TAU); ox.fill(); } ox.globalCompositeOperation = 'source-over';
  ox.restore();
}

// ---------- counter: a big number counts up on its line (110 FT, 3 MEN, 20 MILES), a gold ticker bar under it ----------
export function counter(t, o, t0, t1) {
  const u = ss(t0, t0 + Math.max(.5, Math.min(1.4, (t1 - t0) * .6)), t), out = outK(t, t1); if (t < t0) return;
  const val = +o.value || 0, n = Math.round(val * u), s = `${o.prefix || ''}${n.toLocaleString('en-US')}${o.unit ? ' ' + o.unit : ''}`.toUpperCase();
  const y = SH * (o.y ?? .3) - out * SH * .5, fs = SW * .2;
  ox.save(); ox.globalAlpha = ss(t0, t0 + .1, t); ox.lineJoin = 'round'; ox.font = `${fs}px "Lilita One"`; ox.textAlign = 'center'; ox.textBaseline = 'middle';
  const w = ox.measureText(s).width, f2 = w > SW * .86 ? fs * SW * .86 / w : fs; ox.font = `${f2}px "Lilita One"`;
  ox.lineWidth = f2 * .14; ox.strokeStyle = '#120d0a'; ox.strokeText(s, SW / 2, y); ox.fillStyle = '#ffcf3a'; ox.fillText(s, SW / 2, y);
  if (o.label) { ox.font = `${SW * .06}px "Lilita One"`; ox.lineWidth = SW * .014; ox.strokeText(String(o.label).toUpperCase(), SW / 2, y + f2 * .62); ox.fillStyle = '#fffaf0'; ox.fillText(String(o.label).toUpperCase(), SW / 2, y + f2 * .62); }
  ox.restore();
}

// ---------- portraits: the people of the story as paper portrait cards (their drawn face, a name plate) ----------
const headCache = {};
function headCanvas(id, who) { if (!headCache[id]) { const c = P.cvHi(520, 440, 2); C.drawHead(c.getContext('2d'), who, { emo: 'calm' }); headCache[id] = c; } return headCache[id]; }
export function portraits(t, o, t0, t1, at, cast) {
  const ids = (o.who || []).slice(0, 3), n = ids.length; if (!n) return; const out = outK(t, t1);
  tint('rgba(6,8,14,A)', .45 * scrimK(t, t0, t1));
  const w = n === 1 ? SW * .5 : n === 2 ? SW * .4 : SW * .3, gap = SW * .03, tot = n * w + (n - 1) * gap;
  ids.forEach((id, i) => { const who = cast[id]; if (!who || who.animal) return; const tt = (o.words?.[i] && at) ? at(o.words[i]) - .06 : t0 + i * .3; const [u, b] = bounceIn(t, tt); if (u <= 0) return;
    const cx = SW / 2 - tot / 2 + w / 2 + i * (w + gap), cy = SH * (n === 1 ? .3 : .28) + (i % 2 ? SH * .03 : 0), h = w * 1.3;
    ox.save(); ox.translate(cx, cy - (1 - u) * SH * .6 - out * SH * .7); ox.rotate((i - (n - 1) / 2) * .05 + (1 - u) * .2); ox.scale(b, b);
    paper(-w / 2, -h / 2, w, h, '#f4ecd8'); ox.fillStyle = '#c8b898'; ox.fillRect(-w * .42, -h * .44, w * .84, h * .64); ox.strokeStyle = INK; ox.lineWidth = 4; ox.strokeRect(-w * .42, -h * .44, w * .84, h * .64);
    const hc = headCanvas(id, who), hw = w * .8, hh = hw * 440 / 520; ox.save(); ox.beginPath(); ox.rect(-w * .42, -h * .44, w * .84, h * .64); ox.clip(); ox.drawImage(hc, -hw / 2, -h * .44 + h * .64 - hh * .98, hw, hh); ox.restore();
    const nm = String(who.name || id).toUpperCase(); fitTxt(nm, 0, h * .3, w * .11, w * .86); if (who.role) fitTxt(String(who.role).toUpperCase(), 0, h * .42, w * .065, w * .86, '#6a5a48', 'IM Fell English');
    ox.restore(); });
}

// ---------- document: an old letter or report slides in; a few handwritten lines, a signature ----------
export function document_(t, o, t0, t1) {
  const [u, b] = bounceIn(t, t0, .2), out = outK(t, t1); tint('rgba(6,10,16,A)', .45 * scrimK(t, t0, t1));
  const w = SW * .74, h = SH * .46, x0 = SW / 2 - w / 2, y0 = SH * .12 - (1 - u) * SH * .7 - out * SH * .7;
  ox.save(); ox.translate(SW / 2, y0 + h / 2); ox.scale(b, b); ox.rotate(.025); ox.translate(-SW / 2, -(y0 + h / 2));
  paper(x0, y0, w, h, '#efe2c4'); const g = ox.createRadialGradient(SW / 2, y0 + h / 2, h * .2, SW / 2, y0 + h / 2, h * .8); g.addColorStop(0, 'rgba(120,80,30,0)'); g.addColorStop(1, 'rgba(120,80,30,.28)'); ox.fillStyle = g; ox.fillRect(x0, y0, w, h);
  if (o.title) fitTxt(String(o.title).replace(/\\n|\n/g, ' ').toUpperCase(), SW / 2, y0 + h * .1, w * .07, w * .86, INK);
  const lines = String(o.text || '').replace(/\\n/g, '\n').split(/\n+/).flatMap(p => wrap(p.trim(), w * .82, w * .062, 'IM Fell English')).filter(Boolean).slice(0, 7), shown = ss(t0 + .2, t0 + .2 + lines.length * .35, t) * lines.length;
  lines.forEach((L, i) => { if (i > shown) return; ox.globalAlpha = clamp(shown - i); txt(L, x0 + w * .09, y0 + h * (.24 + i * .09), w * .062, '#2a1e14', 'left', 'IM Fell English'); ox.globalAlpha = 1; });
  if (o.signature) txt(String(o.signature), x0 + w * .9, y0 + h * .9, w * .07, '#2a2a5a', 'right', 'IM Fell English');
  ox.restore();
}

// ---------- screen effects ----------
export function rain(t, k = 1, wind = .35) {
  if (k <= 0) return; ox.save(); ox.lineCap = 'round';
  for (let i = 0; i < 260; i++) { const R = mulberry(i * 7 + 3), d = i % 3, sp = [1.1, 1.6, 2.4][d], len = [26, 44, 80][d] * SH / 1920, x0 = R() * (SW + 400) - 200 - SH * wind * .5, ph = R();
    const y = (((t * sp + ph) % 1) * (SH + 300)) - 150, x = x0 + y * wind;
    ox.strokeStyle = `rgba(205,220,240,${Math.min(.6, [.16, .24, .32][d] * k)})`; ox.lineWidth = [1.5, 2.2, 3.2][d] * SW / 1080; ox.beginPath(); ox.moveTo(x, y); ox.lineTo(x + len * wind, y + len); ox.stroke(); }
  ox.restore();
}
export function snow(t, k = 1) {
  if (k <= 0) return; ox.save();
  for (let i = 0; i < 220; i++) { const R = mulberry(i * 11 + 5), d = i % 3, sp = [.06, .1, .16][d], r = [2, 3.2, 5][d] * SW / 1080, ph = R();
    const y = ((t * sp + ph) % 1) * (SH + 40) - 20, x = R() * SW + Math.sin(t * (.6 + d * .3) + i) * 18 * (d + 1);
    ox.fillStyle = `rgba(250,252,255,${[.45, .6, .8][d] * k})`; ox.beginPath(); ox.arc(x, y, r, 0, TAU); ox.fill(); }
  ox.restore();
}
export function flashback(t, k = 1) { tint('rgba(90,60,30,A)', .16 * k); const g = ox.createRadialGradient(SW / 2, SH * .45, SH * .25, SW / 2, SH * .45, SH * .7); g.addColorStop(0, 'rgba(20,12,6,0)'); g.addColorStop(1, `rgba(20,12,6,${.55 * k})`); ox.fillStyle = g; ox.fillRect(0, 0, SW, SH);
  const R = mulberry(Math.floor(t * 12) * 13 + 1); ox.strokeStyle = `rgba(240,225,200,${.25 * k})`; ox.lineWidth = 2; for (let i = 0; i < 3; i++) { const x = R() * SW; ox.beginPath(); ox.moveTo(x, 0); ox.lineTo(x + (R() - .5) * 20, SH); ox.stroke(); } }
// a lightning flash: one bright frame, then a second, weaker flicker; never a pure white frame (the picture gate's flash check)
export function lightning(t, t0) { const a = t - t0; if (a < 0 || a > .45) return; const k = a < .06 ? .55 : a > .16 && a < .22 ? .3 : 0; tint('rgba(230,236,255,A)', k); }
export function fade(k) { tint('rgba(0,0,0,A)', k); }
// a mist wall wiping across the frame (the spray that takes people away): eased, never fully white
export function mistWipe(t, t0, d = .6) { const q = (t - t0) / d; if (q < 0 || q > 1.2) return; const R = mulberry(9);
  for (let i = 0; i < 40; i++) { const x = (q * 1.6 - .3 - R() * .3) * SW, y = R() * SH, r = SW * (.1 + R() * .18), a = .7 * Math.sin(Math.PI * clamp(q)); const g = ox.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(238,244,248,${a})`); g.addColorStop(1, 'rgba(238,244,248,0)'); ox.fillStyle = g; ox.fillRect(x - r, y - r, r * 2, r * 2); } }
