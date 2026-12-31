import { SHAPES } from '../skills/illusion-factory/engine/shapes.js';
import { MOTIONS, BOX } from '../skills/illusion-factory/engine/motions.js';
import { fill, move, pathToContours } from '../skills/illusion-factory/engine/raster.js';
import { mirrorSheet } from '../skills/illusion-factory/engine/mirror.js';
import { stripeSheets } from '../skills/illusion-factory/engine/stripes.js';
import { openFont } from '../skills/illusion-factory/engine/font.js';
import { sculptureView, mirrorView, stripesView } from '../skills/illusion-factory/engine/views.js';
import { encodePdf } from '../skills/illusion-factory/engine/files.js';
import { KO } from './ko.js';

const $ = (id) => document.getElementById(id), all = (q) => [...document.querySelectorAll(q)];
const SAY = { making: 'Carving…', proof: (a, b) => `Measured on the finished model: right wall ${a}, left wall ${b} correct.`, need: 'Letters needs two words of the same length.', failed: (m) => `That did not work: ${m}`, lift: 'Lift the mirror', put: 'Put the mirror down', filmOff: 'Take the film off', filmOn: 'Put the film on', copied: 'Copied', noGl: 'This browser cannot show 3D. Try another browser.', names: {} };
const EN = Object.fromEntries(all('[data-t]').map((e) => [e.dataset.t, e.textContent])), LABEL = Object.fromEntries(all('[data-label]').map((e) => [e.dataset.label, e.getAttribute('aria-label')]));
let ko = new URLSearchParams(location.search).get('lang') === 'ko' || (!location.search.includes('lang=') && /^ko/.test(navigator.language)), say = SAY;
const jobs = []; // re-run when the language changes
function speak() {
  say = ko ? { ...SAY, ...KO.say } : SAY; document.documentElement.lang = ko ? 'ko' : 'en'; document.title = ko ? '착시 공장' : 'Illusion Factory'; $('lang').textContent = ko ? 'English' : '한국어';
  for (const e of all('[data-t]')) e.textContent = (ko && KO.text[e.dataset.t]) || EN[e.dataset.t]; for (const e of all('[data-label]')) e.setAttribute('aria-label', (ko && KO.label[e.dataset.label]) || LABEL[e.dataset.label]);
  for (const e of all('[data-hold]')) { e.placeholder = ko ? '또는 낱말' : 'or a word'; e.setAttribute('aria-label', e.placeholder); } for (const e of all('[data-name]')) { const n = say.names[e.dataset.name] || e.dataset.name; e.title = n; e.setAttribute('aria-label', n); } jobs.forEach((f) => f());
}
$('lang').onclick = () => { ko = !ko; speak(); };
const save = (data, name, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const watch = (canvas, api) => new IntersectionObserver(([e]) => { api.paused = !e.isIntersecting; }).observe(canvas);
const icon = (path, box = '0 0 100 100') => `<svg viewBox="${box}" aria-hidden="true"><path d="${path}"/></svg>`;
const pdf = async (pages) => { const packed = new Map(); let miss = []; const pass = () => { miss = []; let i = 0; return encodePdf(pages, (b) => { const k = i++; if (packed.has(k)) return packed.get(k); miss.push([k, b.slice()]); return new Uint8Array(0); }); }; pass(); await Promise.all(miss.map(async ([k, b]) => packed.set(k, new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer())))); return pass(); };
let font; const theFont = () => font ||= fetch(new URL('../skills/illusion-factory/assets/BlackHanSans-Regular.ttf', import.meta.url)).then((r) => r.arrayBuffer()).then((b) => openFont(new Uint8Array(b)));

// One lump, two shadows
{
  const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), pick = { front: { shape: 'cat' }, side: { shape: 'heart' } }; let style = 'lace', turn = 0, view, state = ['making'], timer;
  const tell = () => { const [k, ...a] = state; $('shadowSay').textContent = typeof say[k] === 'function' ? say[k](...a) : say[k]; }; jobs.push(tell);
  const set = (...s) => { state = s; tell(); };
  try { view = sculptureView($('room'), { sky: 0.13 }); watch($('room'), view); } catch { set('noGl'); }
  const count = (x) => x.word ? [...x.word.replace(/\s/g, '')].length : 0, twin = () => count(pick.front) > 1 && count(pick.front) === count(pick.side);
  const show = () => { for (const w of ['front', 'side']) all(`#${w}Shapes button`).forEach((b) => b.setAttribute('aria-pressed', b.dataset.name === pick[w].shape)); all('[data-style]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.style === style)); };
  const make = (file = false) => { if (style === 'letters' && !twin()) { set('need'); return; } set('making'); worker.postMessage({ id: file ? turn : ++turn, ...pick, style, file }); };
  worker.onmessage = ({ data: d }) => { if (d.id !== turn) return; if (d.error) { set('failed', d.error); return; } if (d.file) save(d.stl, 'sculpture.stl', 'model/stl'); else if (view) { view.setMesh(d, d.info); view.yaw = 0; } if (view) set('proof', ...d.match.map((v) => `${(v * 100).toFixed(1)}%`)); };
  worker.onerror = () => set('failed', 'worker');
  for (const w of ['front', 'side']) {
    for (const n of ['cat', 'heart', 'dinosaur', 'star', 'rabbit', 'whale', 'key', 'rocket', 'tree']) { const b = document.createElement('button'); b.type = 'button'; b.dataset.name = n; b.innerHTML = icon(SHAPES[n]); b.onclick = () => { pick[w] = { shape: n }; $(w).value = ''; if (style === 'letters') style = 'solid'; show(); make(); }; $(`${w}Shapes`).append(b); }
    $(w).oninput = () => { clearTimeout(timer); timer = setTimeout(() => { let any = false; for (const q of ['front', 'side']) { const v = $(q).value.trim(); if (v && pick[q].word !== v) { pick[q] = { word: v }; any = true; } } if (!any) return; if (style === 'letters' && !twin()) style = 'solid'; show(); make(); }, 450); };
  }
  all('[data-style]').forEach((b) => { b.onclick = () => { style = b.dataset.style; show(); make(); }; });
  $('shadowForm').onsubmit = (e) => e.preventDefault(); $('stl').onclick = () => make(true); show(); make();
}

// Draw a mess
{
  const pad = $('pad'), g = pad.getContext('2d', { willReadFrequently: true }), inks = ['#1F2142', '#F0532D', '#1E8FE0', '#FFBD29', '#17A673']; let ink = inks[1], view, queued = false, from = null;
  const page = (dpi, mesh, f, words) => mirrorSheet({ w: 600, h: 400, data: g.getImageData(0, 0, 600, 400).data }, { dpi, mesh }, f, words);
  const refresh = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; const { sheet, plan } = page(96, 90); if (view) view.set(sheet, plan); }); };
  const wipe = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 400); };
  const cat = () => { wipe(); const put = (p, k, x, y, c) => { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = c; g.fill(new Path2D(p)); g.restore(); }; put(SHAPES.sun, 1.25, 430, 24, inks[3]); put(SHAPES.cat, 3.3, 110, 34, inks[1]); g.fillStyle = inks[4]; g.fillRect(24, 358, 552, 18); g.fillStyle = '#fff'; for (const x of [222, 262]) { g.beginPath(); g.arc(x, 112, 10, 0, 7); g.fill(); } };
  cat(); try { const { sheet, plan } = page(96, 90); view = mirrorView($('can'), sheet, plan, { tall: 96, table: [0.36, 0.71, 0.95] }); watch($('can'), view); } catch { /* the drawing card still works */ }
  new IntersectionObserver(([e], o) => { if (e.isIntersecting && view) { view.drop(true); word(); o.disconnect(); } }, { threshold: 0.6 }).observe($('can'));
  const word = () => { $('drop').textContent = view?.down ? say.lift : say.put; }; jobs.push(word); $('drop').onclick = () => { if (!view) return; view.drop(!view.down); view.home(); word(); };
  for (const c of inks) { const b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', c); b.setAttribute('aria-pressed', c === ink); b.onclick = () => { ink = c; all('#inks button').forEach((q) => q.setAttribute('aria-pressed', q === b)); }; $('inks').append(b); }
  const at = (e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * 600 / r.width, (e.clientY - r.top) * 400 / r.height]; }, line = (p, q) => { g.strokeStyle = ink; g.lineWidth = 20; g.lineCap = 'round'; g.beginPath(); g.moveTo(...p); g.lineTo(q[0] + 0.01, q[1]); g.stroke(); refresh(); };
  pad.onpointerdown = (e) => { pad.setPointerCapture(e.pointerId); from = at(e); line(from, from); }; pad.onpointermove = (e) => { if (from) { const p = at(e); line(from, p); from = p; } }; pad.onpointerup = pad.onpointercancel = () => { from = null; };
  $('clear').onclick = () => { wipe(); refresh(); }; $('sample').onclick = () => { cat(); refresh(); };
  $('photo').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const im = await createImageBitmap(f), k = Math.max(600 / im.width, 400 / im.height); wipe(); g.drawImage(im, 300 - im.width * k / 2, 200 - im.height * k / 2, im.width * k, im.height * k); refresh(); } catch (x) { alert(say.failed(x.message)); } e.target.value = ''; };
  $('mpdf').onclick = async () => { const { sheet } = page(200, 260, await theFont(), ko ? KO.mirror : {}); save(await pdf([{ image: sheet, mmW: 210, mmH: 297 }]), 'mirror.pdf', 'application/pdf'); };
}

// A still print that walks
{
  const frames = (n, k) => Array.from({ length: 6 }, (_, i) => fill(move(MOTIONS[n](i / 6), k, k, 0, 0), BOX.w * k, BOX.h * k)), wide = matchMedia('(max-width: 900px)').matches; let now = 'walk';
  const view = stripesView($('strip'), frames(now, 5), { strips: wide ? 34 : 52, speed: 7 }); watch($('strip'), view); const word = () => { $('filmBtn').textContent = view.film ? say.filmOff : say.filmOn; }; jobs.push(word); $('filmBtn').onclick = () => { view.film = !view.film; word(); };
  for (const n of Object.keys(MOTIONS)) { const b = document.createElement('button'); b.type = 'button'; b.dataset.name = n; b.setAttribute('aria-pressed', n === now); b.innerHTML = icon(MOTIONS[n](n === 'walk' ? 0.6 : 0.2).map((c) => `M${c.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`).join(''), `0 0 ${BOX.w} ${BOX.h}`); b.onclick = () => { now = n; view.set(frames(n, 5)); all('#motions button').forEach((q) => q.setAttribute('aria-pressed', q === b)); }; $('motions').append(b); }
  $('spdf').onclick = async () => { const s = stripeSheets(frames(now, 4), {}, await theFont(), ko ? KO.stripes : {}); save(await pdf([s.picture, s.film].map((p) => ({ image: p, mmW: p.mmW, mmH: p.mmH }))), 'stripes.pdf', 'application/pdf'); };
}
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('cmd').textContent); $('copy').textContent = say.copied; } catch { getSelection().selectAllChildren($('cmd')); } };
speak();
