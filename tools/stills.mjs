// Render stills of a film: one per shot (at 50% of the shot), or at given times. Writes <out>/s_<i>.jpg and prints the shot list.
//   node tools/stills.mjs <lib> <engine dir> <film dir relative to engine> <out dir> [--at 1.2,3.4] [--size 540x960]
import fs from 'fs'; import path from 'path';
const [lib, eng, filmDir, out, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const { openDemo, closeServer } = await import(path.resolve(lib, 'core/render/page.mjs'));
const [w, h] = opt('--size', '540x960').split('x').map(Number);
fs.mkdirSync(out, { recursive: true });
const { browser, page } = await openDemo(path.resolve(eng), { w, h, q: `dir=${filmDir}&ss=1` });
const shots = await page.evaluate(() => window.SHOTS), DUR = await page.evaluate(() => window.DUR);
const times = opt('--at', null) ? opt('--at').split(',').map(Number) : shots.map(s => s.t0 + (s.t1 - s.t0) * +opt('--frac', .5));
console.log('DUR', DUR); shots.forEach(s => console.log(s.i, s.t0.toFixed(2), s.t1.toFixed(2), s.set, s.view));
for (const [i, t] of times.entries()) { await page.evaluate(t => window.render(t), t); await page.screenshot({ path: path.join(out, `s_${String(i).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 85 }); }
await browser.close(); closeServer();
