// A still picture that moves when a striped film slides across it.
// Every frame is cut into strips one slit wide. The slits show one frame at a time, and your eye joins the strips.
// Slits are a whole number of printer dots, otherwise the bars drift against the picture and the frames bleed together.
import { sheet, ink, rect, label, ruler } from './sheet.js';

export function planStripes({ frames, slit = 0.5, dpi = 300, width = 150, height = 110 }) {
  if (frames < 3 || frames > 12) throw new Error('Use 3 to 12 frames. Six is a good start: more frames are smoother but darker');
  const dots = Math.max(2, Math.round(slit * dpi / 25.4)), mm = dots * 25.4 / dpi; return { frames, dots, slit: mm, period: mm * frames, dpi, width, height };
}

/** frames: masks of one size. Returns the picture page and the film page. */
export function stripeSheets(list, options = {}, font = null, words = {}) {
  const p = planStripes({ ...options, frames: list.length }), W = Math.round(p.width / 25.4 * p.dpi), H = Math.round(p.height / 25.4 * p.dpi), mmW = 210, mmH = 148.5, page = () => sheet(mmW, mmH, p.dpi), a = page(), b = page();
  for (const f of list) if (f.w !== list[0].w || f.h !== list[0].h) throw new Error('All frames must be the same size');
  const x0 = Math.round((a.w - W) / 2), y0 = Math.round(12 * a.k), rgb = options.rgb || [28, 32, 58];
  for (let x = 0; x < W; x++) { const f = list[Math.floor(x / p.dots) % p.frames], u = Math.min(f.w - 1, Math.floor((x + 0.5) * f.w / W)); for (let y = 0; y < H; y++) if (f.d[Math.min(f.h - 1, Math.floor((y + 0.5) * f.h / H)) * f.w + u]) a.d.set(rgb, ((y + y0) * a.w + x + x0) * 3); }
  const wide = p.dots * p.frames, pad = Math.round(8 * a.k), hang = Math.ceil(12 * a.k / wide) * wide; // the film is wider than the picture so that it can slide
  for (let x = -hang; x < W + hang; x++) if (((x % wide) + wide) % wide >= p.dots) for (let y = -pad; y < H + pad; y++) { const X = x + x0, Y = y + y0; if (X >= 0 && X < b.w && Y >= 0 && Y < b.h) b.d.set([0, 0, 0], (Y * b.w + X) * 3); }
  const grey = [120, 124, 140], y = mmH - 7; if (words.title) label(a, font, words.title, mmW / 2, y - 7, 5, rgb, 0.5); // below the film, so the stripes never cover it
  for (const [s, t] of [[a, words.picture || 'PICTURE: PLAIN PAPER, 100% SIZE'], [b, words.film || 'FILM: CLEAR SHEET, SAME PRINTER, 100% SIZE']]) { ruler(s, font, 10, y, grey); label(s, font, t, mmW - 10, y + 0.4, 2.2, grey, 1); }
  return { picture: a, film: b, plan: { ...p, x0, y0, W, H } };
}

/** Lay the film on the picture, moved by `shift` dots, and read what shows through the slits. */
export function lookThroughFilm(picture, film, { x0, y0, W, H, dots, frames }, shift, w, h) {
  const out = new Uint8Array(w * h), got = new Uint8Array(w * h), dark = (p, x, y) => x < 0 || x >= p.w ? 0 : p.data[(y * p.w + x) * 4] < 128 ? 1 : 0, wide = dots * frames;
  for (let j = 0; j < h; j++) { const y = y0 + Math.floor((j + 0.5) * H / h); for (let i = 0; i < w; i++) {
    const X = x0 + Math.floor((i + 0.5) * W / w); let n = 0, d = 0; for (let x = X - (wide >> 1); x < X + wide - (wide >> 1); x++) if (x >= x0 && x < x0 + W && !dark(film, x - shift, y)) { n++; d += dark(picture, x, y); }
    out[j * w + i] = n ? Math.round(255 * d / n) : 0; got[j * w + i] = n ? 1 : 0;
  } }
  return { shade: out, got };
}
