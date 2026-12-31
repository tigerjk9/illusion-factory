// Built-in silhouettes, drawn in a 100 x 100 box. Solid outlines read best as shadows.
import { fill, mask, move, bounds, pathToContours } from './raster.js';

export const SHAPES = {
  heart: 'M50 92 C20 66 4 50 4 30 C4 14 16 5 28 5 C38 5 46 11 50 20 C54 11 62 5 72 5 C84 5 96 14 96 30 C96 50 80 66 50 92 Z',
  star: 'M50 3 L62 37 L98 38 L69 60 L79 95 L50 74 L21 95 L31 60 L2 38 L38 37 Z',
  cat: 'M16 97 C12 78 18 62 28 53 C20 46 17 36 19 24 L20 4 L34 15 C41 12 49 12 56 15 L69 4 L71 25 C73 37 69 47 61 53 C70 60 75 70 76 82 C82 80 85 73 82 65 C79 57 86 53 90 59 C97 72 91 88 77 93 L77 97 Z',
  rabbit: 'M24 97 C16 84 19 68 32 59 C25 53 23 43 28 36 C31 32 34 30 37 29 C29 16 28 5 34 3 C41 1 46 14 47 27 L52 27 C54 13 60 1 67 3 C73 6 70 18 62 30 C69 34 73 42 71 50 C70 55 67 58 63 60 C76 68 82 80 78 90 C83 87 90 91 87 97 Z',
  bird: 'M4 45 L18 38 C22 26 34 20 45 26 C52 30 55 37 62 41 C70 36 80 28 96 26 C92 34 88 39 82 44 L98 46 C88 54 78 56 72 58 C66 70 56 77 46 78 L48 92 L56 97 L38 97 L42 79 C26 77 17 66 17 51 Z',
  fish: 'M3 52 C14 30 36 20 56 28 C62 31 68 36 73 42 L97 21 C91 40 91 62 97 82 L73 60 C66 68 58 74 48 76 L40 90 L33 74 C20 71 9 63 3 52 Z',
  whale: 'M4 60 C4 38 24 26 46 30 C62 33 70 44 78 46 C84 47 86 40 84 34 C78 32 74 26 74 18 C82 18 88 22 90 28 C93 22 97 19 99 19 C99 30 95 36 92 40 C93 62 80 82 50 83 L30 83 C14 83 4 74 4 60 Z M23 36 L23 23 C22 14 14 14 12 18 C12 10 22 6 27 13 C31 5 42 8 42 17 C39 13 32 14 31 23 L31 36 Z',
  dinosaur: 'M2 74 C16 76 25 68 30 58 C35 48 45 44 54 42 L56 22 C56 10 66 4 78 6 L92 9 C97 11 97 17 95 22 L76 27 L76 31 L90 33 L88 38 L74 39 C73 46 72 52 70 57 L80 60 L78 65 L67 64 C65 70 62 74 60 77 L62 91 L70 97 L52 97 L50 81 L42 81 L38 91 L44 97 L27 97 L28 78 C18 84 8 82 2 74 Z',
  moon: 'M64 4 C32 4 8 25 8 51 C8 77 31 97 58 97 C74 97 87 90 94 80 C66 86 44 71 42 50 C40 31 49 13 64 4 Z',
  sun: 'M50 1 L59 19 L76 8 L76 28 L96 27 L85 44 L99 55 L82 63 L89 82 L70 79 L66 98 L50 85 L34 98 L30 79 L11 82 L18 63 L1 55 L15 44 L4 27 L24 28 L24 8 L41 19 Z',
  bolt: 'M58 2 L16 56 L44 56 L34 98 L84 38 L55 38 Z',
  tree: 'M50 2 L76 32 L63 32 L85 58 L68 58 L94 84 L57 84 L57 98 L43 98 L43 84 L6 84 L32 58 L15 58 L37 32 L24 32 Z',
  house: 'M50 4 L97 46 L85 46 L85 97 L15 97 L15 46 L3 46 L20 31 L20 10 L33 10 L33 19 Z',
  rocket: 'M50 1 C66 14 71 32 70 52 L88 74 L88 90 L67 80 L60 88 L57 98 L43 98 L40 88 L33 80 L12 90 L12 74 L30 52 C29 32 34 14 50 1 Z',
  crown: 'M4 20 L27 48 L50 8 L73 48 L96 20 L88 92 L12 92 Z',
  key: 'M50 2 C68 2 80 14 80 29 C80 41 72 51 60 55 L60 66 L74 66 L74 76 L60 76 L60 83 L70 83 L70 93 L60 93 L60 98 L42 98 L42 55 C29 51 20 41 20 29 C20 14 32 2 50 2 Z',
  note: 'M34 12 L90 2 L90 74 C90 85 80 90 70 90 C60 90 53 85 53 77 C53 68 62 63 72 64 L77 65 L77 30 L47 35 L47 84 C47 94 38 98 28 98 C17 98 10 93 10 85 C10 77 19 72 28 73 L34 74 Z',
  question: 'M16 32 C16 13 31 2 51 2 C71 2 86 14 86 31 C86 45 76 51 68 56 C62 60 60 63 60 72 L40 72 C39 58 44 51 53 45 C61 40 65 37 65 31 C65 24 59 20 51 20 C42 20 37 25 36 34 Z M38 80 L62 80 L62 98 L38 98 Z',
  apple: 'M52 26 C52 16 56 7 66 2 L70 8 C62 13 59 19 58 25 C76 17 95 29 94 53 C93 77 77 98 64 97 C58 97 55 94 50 94 C45 94 42 97 36 97 C22 97 6 77 6 53 C6 29 27 17 45 26 Z',
  person: 'M50 2 C60 2 66 9 66 18 C66 25 63 30 58 33 L80 38 L97 20 L99 27 L84 50 L64 52 L64 66 L74 97 L60 97 L50 72 L40 97 L26 97 L36 66 L36 52 L16 50 L1 27 L3 20 L20 38 L42 33 C37 30 34 25 34 18 C34 9 40 2 50 2 Z',
};

/** A named shape or raw SVG path data as a mask `size` pixels high, cropped to its outline. */
export function shapeMask(nameOrPath, size = 512) {
  const c = SHAPES[nameOrPath] ? pathToContours(SHAPES[nameOrPath]) : pathToContours(nameOrPath);
  return contourMask(c, size);
}

export function contourMask(contours, size = 512) {
  if (!contours.length) throw new Error('Nothing to draw: the outline is empty');
  const b = bounds(contours), k = size / b.h, w = Math.max(1, Math.round(b.w * k));
  if (w > size * 14) throw new Error('This outline is too flat to become a shadow. Give it more height');
  return fill(move(contours, k, k, -b.x0 * k, -b.y0 * k), w, size);
}

/** A word as one mask. With `cells`, every letter gets an equal slot and the full height, so two words can share blocks. */
export function wordMask(font, text, { cells = false, size = 512 } = {}) {
  if (!text.trim()) throw new Error('The word is empty');
  if (!cells) return contourMask(font.text(text.trim(), 0.03), size);
  const one = font.letters(text.replace(/\s/g, '')).map((l) => contourMask(l.contours, size)), w = Math.ceil(Math.max(...one.map((m) => m.w)) * 1.08), o = mask(w * one.length, size);
  one.forEach((m, i) => { const dx = i * w + ((w - m.w) >> 1); for (let y = 0; y < size; y++) for (let x = 0; x < m.w; x++) if (m.d[y * m.w + x]) o.d[y * o.w + x + dx] = 1; });
  return o;
}
