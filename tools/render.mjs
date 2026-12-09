// Bot 8, the renderer: renders a film job to <job>/out/video.mp4 in 2 s chunks (resumable: run again to continue after a stop),
// first writing <job>/events.json (the sound cues and the shot list) for the sound bot. The job folder must sit inside the engine
// folder (engine/jobs/<name>), so the page can fetch it.
//   node tools/render.mjs <lemo-opuscar> <engine> <job dir> [--workers 2] [--events-only] [--size 1080x1920] [--q ss=2]
import fs from 'fs'; import path from 'path'; import { spawn, execFileSync } from 'child_process';
const [lib, eng, jobArg, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const { openDemo, closeServer } = await import(path.resolve(lib, 'core/render/page.mjs'));
const job = path.resolve(jobArg), rel = path.relative(path.resolve(eng), job);
if (rel.startsWith('..')) { console.error('the job folder must be inside the engine folder'); process.exit(2); }
const [W, H] = opt('--size', '1080x1920').split('x').map(Number), FPS = 24, CH = 48, WK = +opt('--workers', 2), Q = `dir=${rel}&${opt('--q', 'ss=2')}`,
  DL = +opt('--deadline', 0);  // epoch ms: past it, no new chunk is started (the run stops with code 75 and a later run continues)
const probe = await openDemo(path.resolve(eng), { w: W, h: H, q: Q });
const info = await probe.page.evaluate(() => ({ dur: window.DUR, ev: window.EV, shots: window.SHOTS }));
await probe.browser.close();
fs.writeFileSync(path.join(job, 'events.json'), JSON.stringify(info, null, 1));
console.log('events.json:', info.ev.length, 'cues,', info.shots.length, 'shots,', info.dur.toFixed(2), 's');
if (rest.includes('--events-only')) { closeServer(); process.exit(0); }
const cdir = path.join(job, 'out', 'chunks'); fs.mkdirSync(cdir, { recursive: true });
for (const n of fs.readdirSync(cdir)) if (n.endsWith('.part.mp4')) fs.unlinkSync(path.join(cdir, n));
const TOTAL = Math.round(info.dur * FPS), NC = Math.ceil(TOTAL / CH), name = i => path.join(cdir, `c_${String(i).padStart(3, '0')}.mp4`);
const todo = [...Array(NC).keys()].filter(i => !fs.existsSync(name(i)));
console.log(`${NC} chunks, ${NC - todo.length} done, ${todo.length} to render`);
const t0 = Date.now(); let next = 0, doneN = 0;
await Promise.all([...Array(Math.min(WK, todo.length))].map(async (_, w) => {
  const { browser, page } = await openDemo(path.resolve(eng), { w: W, h: H, q: Q });
  while (next < todo.length && !(DL && Date.now() > DL)) {
    const i = todo[next++], a = i * CH, b = Math.min(TOTAL, a + CH), part = name(i).replace('.mp4', '.part.mp4');
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', path.basename(part)], { cwd: cdir, stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise(r => ff.on('close', r));
    for (let f = a; f < b; f++) {
      await page.evaluate(t => window.render(t), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 95, timeout: 600000 });   // software 3D can take many seconds a frame
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end(); if (await closed !== 0) throw new Error(`ffmpeg failed on chunk ${i}`);
    fs.renameSync(part, name(i)); doneN++;
    console.log(`chunk ${i + 1}/${NC} w${w}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  await browser.close();
}));
const left = [...Array(NC).keys()].filter(i => !fs.existsSync(name(i))).length;
if (left) { console.log(`time is up: ${left} chunks left for the next run`); closeServer(); process.exit(75); }
fs.writeFileSync(path.join(cdir, 'list.txt'), [...Array(NC).keys()].map(i => `file '${path.basename(name(i))}'`).join('\n'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', '../video.mp4'], { cwd: cdir, stdio: 'inherit' });
console.log('video', path.join(job, 'out', 'video.mp4'), TOTAL, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + 's');
closeServer();
