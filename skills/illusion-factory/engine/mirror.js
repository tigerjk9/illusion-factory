// A picture that only makes sense in a cylinder mirror.
// Millimetres. The cylinder stands at the origin, the paper is z = 0, you sit at y = -away and look down from z = up.
// Every point of the picture is hung on the cylinder's axis plane. The ray from the eye to it hits the mirror,
// bounces, and lands on the paper. That landing spot is where the point is printed.
import { sheet, ink, rect, ring, label, ruler } from './sheet.js';

export function bounce(px, pz, r, away, up) {
  const dx = px, dy = away, dz = pz - up, a = dx * dx + dy * dy, b = -dy * away, c = away * away - r * r, q = b * b - a * c; if (q <= 0) return null;
  const t = (-b - Math.sqrt(q)) / a, hx = dx * t, hy = -away + dy * t, hz = up + dz * t, n = 2 * (dx * hx + dy * hy) / (r * r), s = hz / -dz;
  return s > 0 ? [hx + (dx - n * hx) * s, hy + (dy - n * hy) * s] : null;
}

/** Largest picture that fits the paper. aspect = picture width / height. */
export function planMirror({ aspect, radius = 33, tall = 115, away = 400, up = 400, paperW = 210, paperH = 297, margin = 10 }) {
  const lift = 4, room = 16; // clear of the foot of the can, and space for the notes
  const extent = (hw) => { const h = 2 * hw / aspect; let x = radius, y0 = -radius, y1 = radius; for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) { const p = bounce(-hw + 2 * hw * i / 40, lift + h * j / 40, radius, away, up); if (!p) return null; x = Math.max(x, Math.abs(p[0])); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } return { x, y0, y1, h }; };
  const ok = (hw) => { const e = extent(hw); return e && e.h + lift <= tall && e.x <= paperW / 2 - margin && e.y1 - e.y0 <= paperH - margin * 2 - room; };
  let lo = 0, hi = radius * 0.94; if (ok(hi)) lo = hi; else for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; }
  if (lo < radius * 0.2) throw new Error('This picture is too tall or too thin for the cylinder. Use a wider picture, a smaller cylinder or larger paper');
  const e = extent(lo); return { half: lo, height: e.h, lift, radius, away, up, paperW, paperH, cx: paperW / 2, cy: margin + e.y1 + (paperH - margin * 2 - room - (e.y1 - e.y0)) / 2 };
}

/** picture: { w, h, data } RGBA. Returns the page to print. */
export function mirrorSheet(picture, options = {}, font = null, words = {}) {
  const p = planMirror({ ...options, aspect: picture.w / picture.h }), s = sheet(p.paperW, p.paperH, options.dpi || 200), N = options.mesh || 260, at = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const [x, y] = bounce(-p.half + 2 * p.half * i / N, p.lift + p.height * (1 - j / N), p.radius, p.away, p.up); at.push([(p.cx + x) * s.k, (p.cy - y) * s.k, i / N * picture.w, j / N * picture.h]); }
  const { w, h, data } = picture, tex = (u, v, o) => {
    const x = Math.min(w - 1.001, Math.max(0, u - 0.5)), y = Math.min(h - 1.001, Math.max(0, v - 0.5)), i = x | 0, j = y | 0, a = x - i, b = y - j;
    for (let c = 0; c < 3; c++) { let t = 0; for (const [q, k] of [[(j * w + i) * 4, (1 - a) * (1 - b)], [(j * w + Math.min(w - 1, i + 1)) * 4, a * (1 - b)], [(Math.min(h - 1, j + 1) * w + i) * 4, (1 - a) * b], [(Math.min(h - 1, j + 1) * w + Math.min(w - 1, i + 1)) * 4, a * b]]) { const m = data[q + 3] / 255; t += k * (data[q + c] * m + 255 * (1 - m)); } s.d[o + c] = Math.round(t); }
  };
  const tri = (a, b, c) => {
    const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) return;
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5)), x1 = Math.min(s.w - 1, Math.floor(Math.max(a[0], b[0], c[0]) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5)), y1 = Math.min(s.h - 1, Math.floor(Math.max(a[1], b[1], c[1]) - 0.5));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = x + 0.5 - c[0], Y = y + 0.5 - c[1], l = ((b[1] - c[1]) * X + (c[0] - b[0]) * Y) / d, m = ((c[1] - a[1]) * X + (a[0] - c[0]) * Y) / d, n = 1 - l - m; if (l < -1e-6 || m < -1e-6 || n < -1e-6) continue; tex(l * a[2] + m * b[2] + n * c[2], l * a[3] + m * b[3] + n * c[3], (y * s.w + x) * 3); }
  };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = at[j * (N + 1) + i], b = at[j * (N + 1) + i + 1], c = at[(j + 1) * (N + 1) + i], d = at[(j + 1) * (N + 1) + i + 1]; tri(a, b, c); tri(b, d, c); }
  const grey = [120, 124, 140]; ink(s, ring(p.cx, p.cy, p.radius, 0.35), grey);
  const lines = words.can || ['STAND THE', 'MIRROR HERE']; lines.forEach((t, i) => label(s, font, t, p.cx, p.cy + (i - (lines.length - 1) / 2) * 6 + 1.5, 3, grey, 0.5));
  ruler(s, font, 10, p.paperH - 8, grey); label(s, font, words.eye || `EYE: ${Math.round(p.away / 10)} CM AWAY, ${Math.round(p.up / 10)} CM UP`, p.paperW - 10, p.paperH - 7.6, 2.2, grey, 1);
  return { sheet: s, plan: p };
}

/** Look at the printed page in the mirror. Steps along each ray instead of using the formula above. */
export function lookInMirror(page, plan, w, h) {
  const { radius: r, away, up, half, height, lift, cx, cy } = plan, k = page.w / plan.paperW, out = { w, h, data: new Uint8ClampedArray(w * h * 4) }, inside = (p) => Math.hypot(p[0], p[1]) < r;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const target = [-half + 2 * half * (i + 0.5) / w, 0, lift + height * (1 - (j + 0.5) / h)], eye = [0, -away, up], pt = (t) => eye.map((e, c) => e + (target[c] - e) * t);
    let a = 1 - 2 * r / away, b = 1; while (inside(pt(a))) a -= 0.05; for (let n = 0; n < 40; n++) { const m = (a + b) / 2; if (inside(pt(m))) b = m; else a = m; }
    const hit = pt(a), ang = Math.atan2(hit[1], hit[0]), d = target.map((v, c) => v - eye[c]), along = d[0] * Math.cos(ang) + d[1] * Math.sin(ang), side = -d[0] * Math.sin(ang) + d[1] * Math.cos(ang); // flip the part that points into the wall
    const e = [-along * Math.cos(ang) - side * Math.sin(ang), -along * Math.sin(ang) + side * Math.cos(ang), d[2]], s = -hit[2] / e[2], x = Math.floor((cx + hit[0] + e[0] * s) * k), y = Math.floor((cy - hit[1] - e[1] * s) * k), o = (j * w + i) * 4;
    out.data[o + 3] = 255; for (let c = 0; c < 3; c++) out.data[o + c] = x >= 0 && y >= 0 && x < page.w && y < page.h ? page.data[(y * page.w + x) * 4 + c] : 255;
  }
  return out;
}
