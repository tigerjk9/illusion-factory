import { shapeMask, wordMask } from '../skills/illusion-factory/engine/shapes.js';
import { openFont } from '../skills/illusion-factory/engine/font.js';
import { sculpt } from '../skills/illusion-factory/engine/sculpt.js';
import { slim } from '../skills/illusion-factory/engine/slim.js';
import { encodeStl, decodeStl } from '../skills/illusion-factory/engine/files.js';
import { proveShadow } from '../skills/illusion-factory/engine/prove.js';
const font = fetch(new URL('../skills/illusion-factory/assets/BlackHanSans-Regular.ttf', import.meta.url)).then((r) => r.arrayBuffer()).then((b) => openFont(new Uint8Array(b)));
self.onmessage = async ({ data: { id, front, side, style, file } }) => {
  try {
    const letters = style === 'letters', f = front.word || side.word ? await font : null, m = (x) => x.word ? wordMask(f, x.word, { cells: letters }) : shapeMask(x.shape);
    const s = sculpt({ front: m(front), side: m(side), cells: letters ? [...front.word.replace(/\s/g, '')].length : 0, lamp: letters ? 0 : 600, airy: style === 'lace' ? 0.7 : 0, detail: file ? 0 : front.word || side.word ? 56 : 84 });
    const stl = encodeStl(file ? slim(s) : s), tri = decodeStl(stl), match = ['front', 'side'].map((v) => proveShadow(tri, s.targets[v], s.info, v).iou);
    self.postMessage(file ? { id, file: true, stl, match } : { id, positions: s.positions, indices: s.indices, info: s.info, match });
  } catch (e) { self.postMessage({ id, error: e.message }); }
};
