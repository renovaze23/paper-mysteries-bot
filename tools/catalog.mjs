// Writes engine/catalog.json: every set, view (with its description and spots), mood and overlay icon the director may use,
// plus the character vocabulary. The AI director is given this, and the validator checks film.json against it.
//   node tools/catalog.mjs <lemo-opuscar> <engine>
import fs from 'fs'; import path from 'path';
const [lib, eng] = process.argv.slice(2);
const { openDemo, closeServer } = await import(path.resolve(lib, 'core/render/page.mjs'));
const { browser, page } = await openDemo(path.resolve(eng), { w: 270, h: 480, q: 'catalog=1&ss=1' });
const cat = await page.evaluate(() => window.CATALOG); await browser.close(); closeServer();
cat.cast = {
  kind: ['suit', 'oilskin', 'shirt', 'reefer', 'dress', 'gown', 'habit', 'jerkin', 'jersey', 'jockey', 'flapper', 'robe', 'vestment', 'dalmatic'],
  hat: ['none', 'boater', 'bowler', 'camelaucum', 'captain', 'cloche', 'coif', 'doctor', 'feather', 'firehelmet', 'flatcap', 'jockeycap', 'knit', 'sailor', 'souwester', 'tophat'],
  hairStyle: ['tufts', 'bald', 'bob', 'bun', 'fringe', 'long', 'slick', 'tonsure'],
  face: { beard: 'bool', moustache: 'bool', bigNose: 'bool', iris: 'colour' },
  colours: ['main', 'trouser', 'hatCol', 'skin', 'hair', 'accent'],
  emo: ['calm', 'proud', 'happy', 'giddy', 'curious', 'puzzled', 'worried', 'scared', 'shock', 'dazed', 'exhausted', 'idea', 'deadpan', 'smug', 'sad', 'angry', 'fume', 'dead'],
  action: ['stand', 'walk', 'run', 'point', 'wave', 'hail', 'hands_up', 'shrug', 'think', 'cower', 'lie', 'hold:flag', 'hold:bowler', 'hold:pitchfork', 'hold:umbrella', 'hold:hatoff', 'hold:binoculars', 'hold:whip', 'hold:shovel'],
};
cat.overlays = {
  map: { lat: 'number', lon: 'number', span: 'degrees across (default 9)', label: 'pin tag', sea: 'optional sea name' },
  calendar: { from: 'YYYY-MM-DD', to: 'YYYY-MM-DD' },
  newspaper: { masthead: 'paper name', date: 'text', headline: 'short', subhead: 'optional' },
  cards: { items: '1-4 of {icon, label, word}: each card drops on its word' },
  stamp: { text: 'GONE / UNSOLVED / CASE CLOSED...' },
  counter: { value: 'number', unit: 'text', prefix: 'optional', label: 'optional' },
  portraits: { who: '1-3 cast ids', words: 'optional: the word each portrait drops on' },
  document: { title: 'text', text: 'a few short lines', signature: 'name' },
};
cat.camera = { move: ['drift', 'push_in', 'pull_out', 'pan_left', 'pan_right', 'rise', 'static'], handheld: '0-3', shake_word: 'a word of the line' };
cat.frame = { type: ['wide', 'medium', 'closeup'], on: 'cast id (medium/closeup frame that face at 40% height)' };
cat.fx = ['rain', 'snow', 'flashback', 'mist_wipe', 'lightning', 'lightning:<word>'];
cat.sfx = ['knock', 'creak', 'doorbang', 'whistle', 'flare', 'wavecrash', 'gate', 'heartbeat', 'shimmer', 'crowd', 'thunder', 'gunshot'];
fs.writeFileSync(path.join(eng, 'catalog.json'), JSON.stringify(cat, null, 1));
console.log(Object.entries(cat.sets).map(([k, s]) => `${k}: ${Object.keys(s.views).length} views`).join('\n'));
