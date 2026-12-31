// A page to print: RGB pixels at a known resolution, with labels and a ruler to check the print size.
import { fill, move, bounds } from './raster.js';

export function sheet(mmW, mmH, dpi) { const k = dpi / 25.4, w = Math.round(mmW * k), h = Math.round(mmH * k); return { w, h, ch: 3, d: new Uint8Array(w * h * 3).fill(255), k, mmW, mmH, dpi }; }

/** Fill outlines given in millimetres from the top left corner. */
export function ink(s, contours, rgb) {
  const b = bounds(contours), x0 = Math.max(0, Math.floor(b.x0 * s.k) - 1), y0 = Math.max(0, Math.floor(b.y0 * s.k) - 1), w = Math.min(s.w, Math.ceil(b.x1 * s.k) + 2) - x0, h = Math.min(s.h, Math.ceil(b.y1 * s.k) + 2) - y0; if (w <= 0 || h <= 0) return;
  const m = fill(move(contours, s.k, s.k, -x0, -y0), w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m.d[y * w + x]) s.d.set(rgb, ((y + y0) * s.w + x + x0) * 3);
}
export const rect = (x, y, w, h) => [[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]];
export const ring = (x, y, r, t) => { const c = (q, d) => Array.from({ length: 180 }, (_, i) => { const a = d * i * Math.PI / 90; return [x + q * Math.cos(a), y + q * Math.sin(a)]; }); return [c(r + t / 2, 1), c(r - t / 2, -1)]; };
/** Text with its baseline at y. size is the height of a capital letter in mm. align: 0 left, 0.5 centre, 1 right. */
export function label(s, font, text, x, y, size, rgb, align = 0) {
  if (!font) return 0; const cap = bounds(font.text('H')).h, k = size / cap, c = font.text(text, 0.02), b = bounds(c); ink(s, move(c, k, k, x - (b.x0 + b.w * align) * k, y), rgb); return b.w * k;
}
export function ruler(s, font, x, y, rgb) { ink(s, rect(x, y, 50, 0.4), rgb); for (let i = 0; i <= 5; i++) ink(s, rect(x + i * 10 - 0.2, y - (i % 5 ? 1.5 : 3), 0.4, i % 5 ? 1.5 : 3), rgb); label(s, font, '50 mm', x + 52, y + 0.4, 2.2, rgb); }
