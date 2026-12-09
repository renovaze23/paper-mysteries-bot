// Resumable render: the film in 2 s chunks (48 frames), each chunk its own mp4 in out/chunks, written to a temp name and
// renamed when complete, so a container restart loses at most one chunk per worker. Run again to continue; when every chunk
// exists they are joined losslessly into out/video.mp4.
//   node films/devils-footprints-1855/render_chunks.mjs [--workers 3] [--q 'ss=2']
import fs from 'fs'; import path from 'path'; import { spawn, execFileSync } from 'child_process';
import { openDemo, closeServer } from '../../core/render/page.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dir = 'films/devils-footprints-1855', W = 1080, H = 1920, FPS = 24, CH = 48, WK = +opt('--workers', 3), Q = opt('--q', 'ss=2');
const cdir = path.resolve(dir, 'out', 'chunks'); fs.mkdirSync(cdir, { recursive: true });
for (const n of fs.readdirSync(cdir)) if (n.endsWith('.part.mp4')) fs.unlinkSync(path.join(cdir, n));
const probe = await openDemo(dir, { w: W, h: H, q: Q }); const DUR = await probe.page.evaluate(() => window.DUR); await probe.browser.close();
const TOTAL = Math.round(DUR * FPS), NC = Math.ceil(TOTAL / CH), name = i => path.join(cdir, `c_${String(i).padStart(3, '0')}.mp4`);
const todo = [...Array(NC).keys()].filter(i => !fs.existsSync(name(i)));
console.log(`${NC} chunks, ${NC - todo.length} done, ${todo.length} to render`);
const t0 = Date.now(); let next = 0, doneN = 0;
await Promise.all([...Array(Math.min(WK, todo.length))].map(async (_, w) => {
  const { browser, page } = await openDemo(dir, { w: W, h: H, q: Q });
  while (next < todo.length) {
    const i = todo[next++], a = i * CH, b = Math.min(TOTAL, a + CH), part = name(i).replace('.mp4', '.part.mp4');
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', path.basename(part)], { cwd: cdir, stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise(r => ff.on('close', r));
    for (let f = a; f < b; f++) {
      await page.evaluate(t => window.render(t), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end(); const code = await closed;
    if (code !== 0) throw new Error(`ffmpeg failed on chunk ${i}`);
    fs.renameSync(part, name(i)); doneN++;
    console.log(`chunk ${i} (frames ${a}-${b - 1}) w${w}  ${doneN}/${todo.length}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  await browser.close();
}));
fs.writeFileSync(path.join(cdir, 'list.txt'), [...Array(NC).keys()].map(i => `file '${path.basename(name(i))}'`).join('\n'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', '../video.mp4'], { cwd: cdir, stdio: 'inherit' });
console.log('done', path.resolve(dir, 'out', 'video.mp4'), TOTAL, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + 's');
closeServer();
