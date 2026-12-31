#!/usr/bin/env node
// illusion-factory: make an illusion, then prove that it works. Needs Node 18 or newer, nothing to install.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve, extname, basename } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { fill, move, bounds, mask, maskFromPixels, pathToContours } from '../engine/raster.js';
import { SHAPES, shapeMask, wordMask } from '../engine/shapes.js';
import { openFont } from '../engine/font.js';
import { sculpt } from '../engine/sculpt.js';
import { slim } from '../engine/slim.js';
import { mirrorSheet, lookInMirror } from '../engine/mirror.js';
import { stripeSheets, lookThroughFilm } from '../engine/stripes.js';
import { MOTIONS, BOX } from '../engine/motions.js';
import { encodePng, decodePng, encodePdf, encodeStl, decodeStl } from '../engine/files.js';
import { proveShadow, proveFrame, checkSkin, alike, resize } from '../engine/prove.js';
import { sculpturePage, mirrorPage, stripesPage } from '../engine/page.js';

const HELP = `illusion-factory

  shadow   One solid, two shadows. Writes sculpture.stl for a 3D printer.
           --front X --side X     what each lamp should draw
           --height 60            mm
           --lamp 600             mm from lamp to piece, or "sun" for parallel light
           --airy 0.7             0 is solid, 0.9 is coral. Removes stone no shadow needs
           --letters              two words of equal length, one block per letter pair (lamp: sun)
           --base 3               plinth in mm, 0 for none        --seed 1   another coral pattern

  mirror   A picture you can only read in a cylinder mirror. Writes print.pdf at real size.
           --picture X            a photo, a drawing or a shape
           --cylinder 66          mirror diameter in mm (a drink can is about 66)
           --eye 400,400          how far away and how high your eye is, in mm
           --paper a4             a4, a3 or letter                 --color "#F0532D"   for shapes and words

  stripes  A still print that moves when a striped film slides over it. Writes print.pdf (picture, film).
           --motion walk          ${Object.keys(MOTIONS).join(', ')}
           --frames folder        or your own PNG frames, in name order
           --module file.mjs      or a module: export default (phase) => 'SVG path in a ${BOX.w} x ${BOX.h} box'
           --count 6              frames, 3 to 12                  --slit 0.5   mm     --dpi 300   your printer
           --title "Happy birthday"   a line printed under the picture

  shapes   List the built-in shapes.

  X can be a built-in shape, a word as text:LOVE, SVG path data starting with M, or an image file.
  Every command takes --out folder and --font file.ttf. Add --invert when a photo has a light shape on dark.
  Exit code 2 means the piece was made but the proof is weak. Read report.json and look at proof.png.`;

const fail = (m) => { console.error(`error: ${m}`); process.exit(1); };
let args; try { args = parseArgs({ allowPositionals: true, options: { front: { type: 'string' }, side: { type: 'string' }, height: { type: 'string' }, lamp: { type: 'string' }, airy: { type: 'string' }, letters: { type: 'boolean' }, base: { type: 'string' }, seed: { type: 'string' }, detail: { type: 'string' }, picture: { type: 'string' }, cylinder: { type: 'string' }, tall: { type: 'string' }, eye: { type: 'string' }, paper: { type: 'string' }, color: { type: 'string' }, motion: { type: 'string' }, frames: { type: 'string' }, module: { type: 'string' }, count: { type: 'string' }, slit: { type: 'string' }, title: { type: 'string' }, dpi: { type: 'string' }, out: { type: 'string' }, font: { type: 'string' }, invert: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } }); } catch (e) { fail(e.message); }
const o = args.values, kind = args.positionals[0]; if (o.help || !kind) { console.log(HELP); process.exit(kind || o.help ? 0 : 1); }
const num = (k, d, lo, hi) => { if (o[k] === undefined) return d; const v = Number(o[k]); if (!Number.isFinite(v) || v < lo || v > hi) fail(`--${k} must be a number from ${lo} to ${hi}`); return v; };
const fontFile = o.font ? resolve(o.font) : fileURLToPath(new URL('../assets/BlackHanSans-Regular.ttf', import.meta.url)), font = (() => { try { return openFont(readFileSync(fontFile)); } catch (e) { fail(`Cannot read the font ${fontFile}: ${e.message}`); } })();

function image(file) {
  if (!existsSync(file)) fail(`There is no shape or file called "${file}". Run "shapes" for the built-in ones, or write text:${basename(file)} for a word`);
  if (extname(file).toLowerCase() !== '.png') { // let whatever converter this computer has do the reading
    const dir = mkdtempSync(join(tmpdir(), 'illusion-')), png = join(dir, 'in.png');
    try { for (const [c, a] of [['ffmpeg', ['-v', 'error', '-y', '-i', file, '-frames:v', '1', png]], ['magick', [file, png]], ['sips', ['-s', 'format', 'png', file, '--out', png]], ['convert', [file, png]]]) { spawnSync(c, a, { stdio: 'ignore' }); if (existsSync(png)) return decodePng(readFileSync(png), inflateSync); } } finally { rmSync(dir, { recursive: true, force: true }); }
    fail(`Could not open ${file}. Save it as PNG and try again`);
  }
  return decodePng(readFileSync(file), inflateSync);
}
function shape(x, name) {
  if (!x) fail(`--${name} is missing. Try --${name} cat, --${name} text:LOVE or --${name} photo.png`);
  if (x.startsWith('text:')) return wordMask(font, x.slice(5), { cells: !!o.letters }); if (Object.hasOwn(SHAPES, x) || /^\s*[Mm]\s*-?\.?\d/.test(x)) return shapeMask(x); return maskFromPixels(image(resolve(x)), o.invert);
}
const out = resolve(o.out || `illusion-${kind}`), save = (n, d) => { mkdirSync(out, { recursive: true }); writeFileSync(join(out, n), d); };
const pct = (v) => `${(v * 100).toFixed(1)}%`, png = (s, dpi) => encodePng(s, deflateSync, dpi);
/** Panels next to each other on white. */
function panels(list) { const gap = 24, h = Math.max(...list.map((p) => p.h)), w = list.reduce((n, p) => n + p.w + gap, gap), d = new Uint8Array(w * (h + gap * 2) * 3).fill(255); let x = gap; for (const p of list) { for (let y = 0; y < p.h; y++) d.set(p.d.subarray(y * p.w * 3, (y + 1) * p.w * 3), ((y + gap) * w + x) * 3); x += p.w + gap; } return { w, h: h + gap * 2, ch: 3, d }; }
const paint = (w, h, f) => { const d = new Uint8Array(w * h * 3); for (let i = 0; i < w * h; i++) d.set(f(i), i * 3); return { w, h, d }; };
function finish(report, good, lines) { save('report.json', `${JSON.stringify({ made: kind, ok: good, ...report }, null, 2)}\n`); lines.forEach((l) => console.log(l)); console.log(`${good ? 'PROOF OK' : 'PROOF WEAK'}  ${out}`); process.exitCode = good ? 0 : 2; }

const NOTES = { gap: (n) => `The ${n.where} shape has a gap right across it (like the dot of an i). A thin post bridges it, and it shows in the shadow.`, post: (n) => `${n.count} loose part(s) stand on thin posts. The posts show in the shadow.`, near: (n) => `The lamp is close for a row of letter blocks. The end letters lose about ${n.percent}% of their height. Move the lamp away (--lamp sun).`, far: (n) => `Keep both lamps at least ${n.metres} m away. From there the letters differ in size by 5% or less.`, loose: (n) => `The piece is in ${n.count} separate parts. Use a plinth (--base 3) or other shapes.` };

try {
  if (kind === 'shapes') console.log(Object.keys(SHAPES).join('\n'));
  else if (kind === 'shadow') {
    const lamp = o.lamp === 'sun' || (o.letters && !o.lamp) ? 0 : num('lamp', 600, 50, 100000), front = shape(o.front, 'front'), side = shape(o.side, 'side');
    let cells = 0; if (o.letters) { const n = [o.front, o.side].map((s) => s?.startsWith('text:') ? [...s.slice(5).replace(/\s/g, '')].length : 0); if (!n[0] || n[0] !== n[1]) fail(`--letters needs two words with the same number of letters (got ${n[0]} and ${n[1]}). Without --letters any two words work`); cells = n[0]; }
    const set = { front, side, cells, lamp, height: num('height', 60, 10, 400), airy: num('airy', 0, 0, 1), base: num('base', 3, 0, 40), seed: num('seed', 1, 0, 1e6) }, s = sculpt({ ...set, detail: num('detail', 0, 20, 300) }), light = slim(s), stl = encodeStl(light); save('sculpture.stl', stl);
    const tri = decodeStl(readFileSync(join(out, 'sculpture.stl'))), P = {}, view = []; for (const v of ['front', 'side']) { const p = proveShadow(tri, s.targets[v], s.info, v); P[v] = { match: +p.iou.toFixed(4), extra: +p.extra.toFixed(4), missing: +p.missing.toFixed(4) }; const { w, h } = p.seen; view.push(paint(w, h, (i) => p.want.d[i] ? [31, 33, 66] : [232, 234, 240]), paint(w, h, (i) => p.seen.d[i] ? (p.want.d[i] ? [31, 33, 66] : [240, 83, 45]) : p.want.d[i] ? [54, 160, 240] : [232, 234, 240])); }
    save('proof.png', png(panels(view))); const small = sculpt({ ...set, detail: Math.min(80, s.info.height / s.info.step) }); save('look.html', sculpturePage('Two shadows', small));
    const skin = checkSkin(light), i = s.info, size = [i.width, i.depth, i.height + i.base].map((v) => Math.round(v)), M = lamp ? (lamp + i.height * 2) / lamp : 1;
    finish({ shadows: P, sizeMm: size, grams: Math.round(i.grams), closed: skin.closed, parts: i.pieces, triangles: light.indices.length / 3, lampMm: lamp || 'sun', notes: s.notes.map((n) => NOTES[n.kind](n)) }, Math.min(P.front.match, P.side.match) >= 0.93 && i.pieces === 1 && skin.closed, [
      `front shadow ${pct(P.front.match)}  side shadow ${pct(P.side.match)}`, `${size.join(' x ')} mm, about ${Math.round(i.grams)} g solid PLA, ${i.pieces} part, skin ${skin.closed ? 'closed' : 'open'}, ${(stl.length / 1e6).toFixed(1)} MB`,
      lamp ? `Two lamps at right angles, ${Math.round(lamp / 10)} cm from the piece, as low as the plinth. A phone lying on its side works. A wall ${Math.round(i.height * 2 / 10)} cm behind shows the shadow ${M.toFixed(2)} times as big.` : 'Made for sunlight or far lamps.', ...s.notes.map((n) => `note: ${NOTES[n.kind](n)}`)]);
  } else if (kind === 'mirror') {
    const x = o.picture; if (!x) fail('--picture is missing. Try --picture photo.png or --picture cat'); const paper = { a4: [210, 297], a3: [297, 420], letter: [215.9, 279.4] }[(o.paper || 'a4').toLowerCase()]; if (!paper) fail('--paper must be a4, a3 or letter');
    let pic; if (x.startsWith('text:') || Object.hasOwn(SHAPES, x) || /^\s*[Mm]\s*-?\.?\d/.test(x)) { const m = shape(x, 'picture'), c = (o.color || '#F0532D').match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); if (!c) fail('--color must look like #F0532D'); const pad = 20, w = m.w + pad * 2, h = m.h + pad * 2; pic = { w, h, data: new Uint8ClampedArray(w * h * 4) }; for (let y = 0; y < m.h; y++) for (let X = 0; X < m.w; X++) if (m.d[y * m.w + X]) pic.data.set([...c.slice(1).map((k) => parseInt(k, 16)), 255], ((y + pad) * w + X + pad) * 4); } else pic = image(resolve(x));
    const eye = (o.eye || '400,400').split(',').map(Number); if (eye.length !== 2 || eye.some((v) => !(v >= 100 && v <= 5000))) fail('--eye must look like 400,400 (mm away, mm up)');
    const dpi = num('dpi', 200, 72, 600), { sheet, plan } = mirrorSheet(pic, { radius: num('cylinder', 66, 15, 300) / 2, tall: num('tall', 115, 20, 1000), away: eye[0], up: eye[1], paperW: paper[0], paperH: paper[1], dpi }, font), bytes = png(sheet, dpi);
    save('print.png', bytes); save('print.pdf', encodePdf([{ image: sheet, mmW: paper[0], mmH: paper[1] }], deflateSync)); save('look.html', mirrorPage('Only the mirror can read it', bytes, plan));
    const page = decodePng(readFileSync(join(out, 'print.png')), inflateSync), w = 360, h = Math.max(8, Math.round(w * pic.h / pic.w)), want = resize(pic, w, h), seen = lookInMirror(page, plan, w, h), like = alike(seen, want), rgb = (p) => paint(p.w, p.h, (i) => p.data.subarray(i * 4, i * 4 + 3));
    save('proof.png', png(panels([rgb(want), rgb(seen), rgb(resize(page, Math.round(h * paper[0] / paper[1]) || 1, h))])));
    finish({ match: +like.toFixed(4), cylinderMm: plan.radius * 2, pictureInMirrorMm: [Math.round(plan.half * 2), Math.round(plan.height)], eyeMm: eye }, like >= 0.75, [`mirror picture ${pct(like)} alike, ${Math.round(plan.half * 2)} x ${Math.round(plan.height)} mm in the glass`, `Print print.pdf at 100% on ${(o.paper || 'A4').toUpperCase()}. Check the 50 mm ruler. Stand a ${Math.round(plan.radius * 2)} mm mirror cylinder on the ring.`, `Look with one eye from ${eye[0] / 10} cm away and ${eye[1] / 10} cm up.`]);
  } else if (kind === 'stripes') {
    const n = num('count', 6, 3, 12), k = 4, W = BOX.w * k, H = BOX.h * k; let frames;
    if (o.frames) { const dir = resolve(o.frames); if (!existsSync(dir)) fail(`There is no folder ${dir}`); const files = readdirSync(dir).filter((f) => /\.png$/i.test(f)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })); if (files.length < 3 || files.length > 12) fail(`${dir} has ${files.length} PNG files. Use 3 to 12`); frames = files.map((f) => maskFromPixels(image(join(dir, f)), o.invert)); } else {
      let f; if (o.module) { f = (await import(pathToFileURL(resolve(o.module)).href)).default; if (typeof f !== 'function') fail('The module must export a default function: (phase) => SVG path'); } else { const name = o.motion || 'walk'; if (!Object.hasOwn(MOTIONS, name)) fail(`--motion must be one of ${Object.keys(MOTIONS).join(', ')}`); f = MOTIONS[name]; }
      frames = Array.from({ length: n }, (_, i) => { const c = f(i / n); return fill(move(typeof c === 'string' ? pathToContours(c) : c, k, k, 0, 0), W, H); });
    }
    if (frames.some((f) => !f.d.some(Boolean))) fail('One of the frames is empty'); const dpi = num('dpi', 300, 72, 1200), r = stripeSheets(frames, { slit: num('slit', 0.5, 0.1, 5), dpi }, font, o.title ? { title: o.title } : {}), a = png(r.picture, dpi), b = png(r.film, dpi); save('picture.png', a); save('film.png', b); save('print.pdf', encodePdf([r.picture, r.film].map((s) => ({ image: s, mmW: s.mmW, mmH: s.mmH })), deflateSync)); save('look.html', stripesPage('Slide the film', frames));
    const A = decodePng(readFileSync(join(out, 'picture.png')), inflateSync), B = decodePng(readFileSync(join(out, 'film.png')), inflateSync), w = 150, h = 110, small = frames.map((f) => { const m = mask(w, h); for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) m.d[y * w + X] = f.d[Math.floor((y + 0.5) * f.h / h) * f.w + Math.floor((X + 0.5) * f.w / w)]; return m; });
    const seen = frames.map((_, i) => lookThroughFilm(A, B, r.plan, i * r.plan.dots, w, h)), own = seen.map((s, i) => proveFrame(s, small[i])), next = seen.map((s, i) => proveFrame(s, small[(i + 1) % small.length])), low = Math.min(...own);
    save('proof.png', png(panels(seen.map((s) => paint(w, h, (i) => { const v = 255 - s.shade[i]; return [v, v, v]; }))))); const moving = own.reduce((t, v, i) => t + v - next[i], 0) / own.length, notes = []; if (moving < 0.02) notes.push('Neighbouring frames are almost the same, so little will seem to move. Make the movement bigger.'); const cut = frames.flatMap((f, i) => { for (let X = 0; X < f.w; X++) if (f.d[X] || f.d[(f.h - 1) * f.w + X]) return [i + 1]; for (let Y = 0; Y < f.h; Y++) if (f.d[Y * f.w] || f.d[Y * f.w + f.w - 1]) return [i + 1]; return []; }); if (cut.length) notes.push(`Frame ${cut.join(', ')} touches the edge of the picture and is probably cut off. Make it smaller or move it.`);
    finish({ frames: own.map((v) => +v.toFixed(3)), slitMm: +r.plan.slit.toFixed(4), dotsPerSlit: r.plan.dots, dpi, lightThrough: +(1 / frames.length).toFixed(3), notes }, low >= 0.75 && moving >= 0.02, [`frames through the film: ${own.map(pct).join(' ')}`, `slit ${r.plan.slit.toFixed(3)} mm = ${r.plan.dots} dots at ${dpi} dpi, ${frames.length} frames, ${Math.round(100 / frames.length)}% of the light gets through`, 'Print page 1 on paper and page 2 on clear film, same printer, 100% size. Slide the film sideways.', ...notes.map((t) => `note: ${t}`)]);
  } else fail(`Unknown command "${kind}". Use shadow, mirror, stripes or shapes`);
} catch (e) { fail(e.message); }
