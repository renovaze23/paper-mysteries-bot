// Renders the diorama test to an mp4: node experiments/diorama/render.mjs <three dir> <out.mp4> [w h fps]
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process';
import { createRequire } from 'module';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const [threeDir, out, W = '720', H = '1280', FPS = '24'] = process.argv.slice(2);
const here = path.dirname(new URL(import.meta.url).pathname);
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  const f = u.startsWith('/three/') ? path.join(threeDir, u.slice(7)) : path.join(here, u === '/' ? 'index.html' : u);
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise(r => srv.listen(0, r));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +W, height: +H } });
page.on('console', m => console.log('page:', m.text())); page.on('pageerror', e => console.log('error:', e.message));
await page.goto(`http://localhost:${srv.address().port}/?w=${W}&h=${H}`);
await page.waitForFunction(() => window.READY, null, { timeout: 60000 });
const dur = await page.evaluate(() => window.DUR), N = Math.round(dur * FPS);
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now();
for (let f = 0; f < N; f++) {
  const b64 = await page.evaluate(t => { window.render(t); return document.querySelector('canvas').toDataURL('image/jpeg', .93).split(',')[1]; }, f / FPS);
  ff.stdin.write(Buffer.from(b64, 'base64'));
  if (f % 24 === 0) console.log(`frame ${f}/${N}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
ff.stdin.end(); await new Promise(r => ff.on('close', r)); await browser.close(); srv.close(); console.log('done', out);
