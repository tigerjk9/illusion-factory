// Independent checks. Nothing here reuses the maths that made the piece: it takes the finished file,
// throws light at it, and compares what comes out with the picture that was asked for.
import { mask, overlap } from './raster.js';

function triangle(c, m) { // every pixel centre inside the triangle
  const y0 = Math.max(0, Math.ceil(Math.min(c[0][1], c[1][1], c[2][1]) - 0.5)), y1 = Math.min(m.h - 1, Math.floor(Math.max(c[0][1], c[1][1], c[2][1]) - 0.5));
  for (let y = y0; y <= y1; y++) {
    let a = Infinity, b = -Infinity; const q = y + 0.5;
    for (let e = 0; e < 3; e++) { const p = c[e], r = c[(e + 1) % 3]; if (p[1] === r[1] || q < Math.min(p[1], r[1]) || q > Math.max(p[1], r[1])) continue; const x = p[0] + (q - p[1]) * (r[0] - p[0]) / (r[1] - p[1]); if (x < a) a = x; if (x > b) b = x; }
    for (let x = Math.max(0, Math.ceil(a - 0.5)), n = Math.min(m.w - 1, Math.floor(b - 0.5)); x <= n; x++) m.d[y * m.w + x] = 1;
  }
}

/** Shadow of STL triangles (nine floats each) on the wall behind them, compared with the wanted silhouette. */
export function proveShadow(tri, target, { height, lamp, base = 0 }, view) {
  const k = target.h / height, pad = Math.round(target.h * 0.12), w = target.w + pad * 2, h = target.h + pad * 2, seen = mask(w, h), want = mask(w, h);
  for (let y = 0; y < target.h; y++) for (let x = 0; x < target.w; x++) want.d[(y + pad) * w + x + pad] = target.d[y * target.w + x];
  for (let i = 0; i < tri.length; i += 9) {
    const c = []; for (let v = 0; v < 9; v += 3) {
      const x = tri[i + v], y = tri[i + v + 1], z = tri[i + v + 2]; let u, q;
      if (view === 'front') { const t = lamp ? lamp / (lamp + y) : 1; u = x * t; q = z * t; } else { const t = lamp ? lamp / (lamp - x) : 1; u = y * t; q = z * t; }
      c.push([(u + target.w / k / 2) * k + pad, (height - q) * k + pad]);
    }
    const area = (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[2][0] - c[0][0]) * (c[1][1] - c[0][1]); if (Math.abs(area) > 1e-9) triangle(c, seen);
  }
  // The plinth throws a ground line of its own. It is not part of the picture, so the check starts just above it.
  const ground = Math.floor(pad + target.h - (base ? 0.5 * k : 0));
  const cut = (m) => { const o = mask(w, h); o.d.set(m.d.subarray(0, Math.max(0, Math.min(h, ground)) * w)); return o; };
  return { ...overlap(cut(seen), cut(want)), seen, want };
}

/** Is every edge shared by exactly two triangles? Slicers want a closed skin. */
export function checkSkin({ indices: t }) {
  const n = new Map(); let open = 0, crowded = 0; for (let i = 0; i < t.length; i += 3) for (let e = 0; e < 3; e++) { const a = t[i + e], b = t[i + (e + 1) % 3], k = a < b ? a * 67108864 + b : b * 67108864 + a; n.set(k, (n.get(k) || 0) + 1); }
  for (const c of n.values()) { if (c % 2) open++; else if (c > 2) crowded++; } return { closed: open === 0, open, crowded };
}

const luma = ({ w, h, data }) => { const o = new Float32Array(w * h); for (let i = 0; i < o.length; i++) { const a = data[i * 4 + 3] / 255; o[i] = (data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114) * a + 255 * (1 - a); } return o; };
/** Average an RGBA picture down (or read it up) to w x h. */
export function resize(p, w, h) {
  const o = { w, h, data: new Uint8ClampedArray(w * h * 4) };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.floor(x * p.w / w), x1 = Math.max(x0 + 1, Math.floor((x + 1) * p.w / w)), y0 = Math.floor(y * p.h / h), y1 = Math.max(y0 + 1, Math.floor((y + 1) * p.h / h)), t = [0, 0, 0]; let n = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const q = (j * p.w + i) * 4, a = p.data[q + 3] / 255; for (let c = 0; c < 3; c++) t[c] += p.data[q + c] * a + 255 * (1 - a); n++; }
    for (let c = 0; c < 3; c++) o.data[(y * w + x) * 4 + c] = t[c] / n; o.data[(y * w + x) * 4 + 3] = 255;
  }
  return o;
}
/** How alike two pictures of one size are: 1 is the same, 0 is unrelated (mean structural similarity over 8 x 8 tiles). */
export function alike(a, b) {
  const p = luma(a), q = luma(b); let sum = 0, n = 0;
  for (let y = 0; y + 8 <= a.h; y += 4) for (let x = 0; x + 8 <= a.w; x += 4) {
    let sp = 0, sq = 0, pp = 0, qq = 0, pq = 0; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const u = p[(y + j) * a.w + x + i], v = q[(y + j) * a.w + x + i]; sp += u; sq += v; pp += u * u; qq += v * v; pq += u * v; }
    const mp = sp / 64, mq = sq / 64, vp = pp / 64 - mp * mp, vq = qq / 64 - mq * mq, c = pq / 64 - mp * mq; sum += (2 * mp * mq + 6.5) * (2 * c + 58.5) / ((mp * mp + mq * mq + 6.5) * (vp + vq + 58.5)); n++;
  }
  return sum / n;
}
/** What the slits show against the frame that should be there. */
export function proveFrame({ shade, got }, frame) { const m = { d: new Uint8Array(shade.length) }, f = { d: new Uint8Array(shade.length) }; for (let i = 0; i < shade.length; i++) if (got[i]) { m.d[i] = shade[i] > 127 ? 1 : 0; f.d[i] = frame.d[i]; } return overlap(m, f).iou; }
