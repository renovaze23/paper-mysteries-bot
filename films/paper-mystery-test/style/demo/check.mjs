// open the film page, print the obstacle boxes and every frame where the character overlaps one
// usage: LIB=<library> node check.mjs   (run from anywhere; checks the scene in this folder)
import path from 'path'; import { fileURLToPath } from 'url';
const LIB = process.env.LIB, dir = path.dirname(fileURLToPath(import.meta.url));
if (!LIB) { console.error('set LIB to the Lemo-Opuscar library folder'); process.exit(1); }
const { chromium } = await import(LIB + '/node_modules/playwright-core/index.mjs');
const { ARGS, EXE } = await import(LIB + '/core/render/browser.mjs');
const { serve, pageURL } = await import(LIB + '/core/render/serve.mjs');
const { server: srv, port } = await serve(LIB, 0);
const b = await chromium.launch({ args: ARGS, executablePath: EXE });
const pg = await b.newPage({ viewport: { width: 540, height: 960 } });
pg.on('pageerror', e => console.log('PAGEERR', e.message));
await pg.goto(pageURL(LIB, port, dir) + '?m=move&ss=1'); await pg.waitForFunction(() => window.READY, null, { timeout: 180000 });
const obs = await pg.evaluate(() => window.OBSTACLES());
for (const o of obs) if (Math.abs((o.x0 + o.x1) / 2) < 12 && (o.z0 + o.z1) / 2 > -14) console.log('OBS', o.kind, [o.x0, o.x1, o.z0, o.z1].map(v => v.toFixed(2)).join(' '));
const hits = await pg.evaluate(() => window.CHECK());
console.log('HITS', hits.length); for (const h of hits.slice(0, 40)) console.log(JSON.stringify(h));
await b.close(); srv.close();
