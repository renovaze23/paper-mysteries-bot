// Renders a diorama test page to an mp4, or a few stills.
//   node experiments/diorama/render.mjs <three dir> <out.mp4> [w h fps] [--page town|hinterkaifeck] [--range f0:f1 (frame chunk)] [--times 1,5,9 (stills to <out>-<t>.jpg)]
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process';
import { createRequire } from 'module';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const argv = process.argv.slice(2), flag = k => { const i = argv.indexOf(k); if (i < 0) return null; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const page0 = flag('--page') || 'town', times = flag('--times'), range = flag('--range'), extra = flag('--q') || '';
const [threeDir, out, W = '720', H = '1280', FPS = '24'] = argv;
const here = path.dirname(new URL(import.meta.url).pathname);
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  const f = u.startsWith('/three/') ? path.join(threeDir, u.slice(7)) : path.join(here, u.endsWith('/') ? u + 'index.html' : u);
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise(r => srv.listen(0, r));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +W, height: +H } });
page.on('console', m => { if (!/GL Driver|cloned/.test(m.text())) console.log('page:', m.text()); }); page.on('pageerror', e => console.log('error:', e.message));
await page.goto(`http://localhost:${srv.address().port}/${page0 === 'town' ? '' : page0 + '/'}?w=${W}&h=${H}&${extra}`);
await page.waitForFunction(() => window.READY, null, { timeout: 120000 });
const grab = t => page.evaluate(t => window.frame ? window.frame(t) : (window.render(t), document.querySelector('canvas').toDataURL('image/jpeg', .93).split(',')[1]), t);
if (times) {
  for (const t of times.split(',').map(Number)) fs.writeFileSync(`${out}-${t}.jpg`, Buffer.from(await grab(t), 'base64'));
} else {
  const dur = await page.evaluate(() => window.DUR), NT = Math.round(dur * FPS);
  const [F0, N] = range ? range.split(':').map(Number).map((v, i) => i ? Math.min(v, NT) : v) : [0, NT];
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = F0; f < N; f++) { const b = Buffer.from(await grab(f / FPS), 'base64'); if (!ff.stdin.write(b)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 48 === 0) console.log(`frame ${f}/${N}  ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
}
await browser.close(); srv.close(); console.log('done', out);
