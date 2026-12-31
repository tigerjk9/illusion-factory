// One solid, a different shadow from every lamp.
//
// Millimetres. x runs right, y runs away from you, z runs up, and the shape stands on z = 0.
// The front lamp shines along +y onto the back wall. The side lamp shines along -x onto the left wall.
// Both lamps are level with z = 0, so the shadow stands on the table however far the wall is.
// Seen from inside that corner, both shadows read the right way round.
// Every silhouette is kept as a distance field, so the solid is the smooth intersection of all light cones.
import { mask, trim, sdf, sample } from './raster.js';

const ROWS = 320; // silhouette resolution

/** A gap that runs right across a silhouette would cut the solid in two. Bridge it with a thin post. */
export function bridgeGaps(m, post) {
  const o = { w: m.w, h: m.h, d: m.d.slice() }, runs = [], span = (y) => { let a = -1, b = -1; for (let x = 0; x < m.w; x++) if (m.d[y * m.w + x]) { if (a < 0) a = x; b = x; } return a < 0 ? null : [a, b]; };
  for (let y = 0; y < m.h; y++) {
    if (span(y)) continue; let e = y; while (e < m.h && !span(e)) e++;
    if (!y || e === m.h) { y = e; continue; }
    const middle = (r) => { const on = []; for (let x = 0; x < m.w; x++) if (m.d[r * m.w + x]) on.push(x); return on; };
    const up = middle(y - 1), down = new Set(middle(e)), both = up.filter((x) => down.has(x)), list = both.length ? both : up, c = list[list.length >> 1];
    for (let r = y - 1; r <= e; r++) for (let x = Math.max(0, Math.round(c - post / 2)); x < Math.min(m.w, Math.round(c + post / 2)); x++) o.d[r * m.w + x] = 1;
    if (e - y > m.h * 0.01) runs.push({ from: 1 - e / m.h, to: 1 - y / m.h }); y = e;
  }
  return { mask: o, runs };
}

const noise3 = (seed) => {
  const h = (i, j, k) => { let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647) ^ Math.imul(seed + 1, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const s = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = s(x - i), v = s(y - j), w = s(z - k); return mix(mix(mix(h(i, j, k), h(i + 1, j, k), u), mix(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), mix(mix(h(i, j, k + 1), h(i + 1, j, k + 1), u), mix(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w); };
};

/**
 * front, side: masks
 * height: mm. lamp: distance from lamp to the middle of the piece in mm, 0 for sunlight.
 * cells: number of letters when each letter pair should be its own block on the diagonal.
 * airy: 0 to 1, how much stone to remove that no shadow needs. base: plinth height in mm, 0 for none.
 */
export function sculpt({ front, side, height = 60, lamp = 0, cells = 0, airy = 0, base = 3, detail = 0, seed = 1, post = 1.6 }) {
  if (!front || !side) throw new Error('A shadow sculpture needs a front shape and a side shape');
  const notes = [], px = height / ROWS, H = height, L = lamp || Infinity;
  if (lamp && lamp < height * 2.5) throw new Error(`The lamp is too close. Use at least ${Math.ceil(height * 2.5)} mm for a ${height} mm piece`);
  const A0 = trim(front, ROWS, cells < 2), B0 = trim(side, ROWS, cells < 2), a = bridgeGaps(A0, post / px), b = bridgeGaps(B0, post / px);
  for (const [n, g] of [['front', a], ['side', b]]) if (g.runs.length) notes.push({ kind: 'gap', where: n, count: g.runs.length });
  if (cells > 1) { const wide = (A0.w + B0.w) / 2 * px * (1 - 1 / cells); if (lamp) { const lost = Math.round(wide / L * 100); if (lost > 2) notes.push({ kind: 'near', percent: lost }); } else notes.push({ kind: 'far', metres: Math.ceil(Math.max(A0.w, B0.w) * px / 0.05 / 500) / 2 }); }
  const A = sdf(a.mask), B = sdf(b.mask), wA = A0.w * px, wB = B0.w * px;
  const cellA = wA / (cells || 1), cellB = wB / (cells || 1);
  const step = H / (detail || Math.min(120, H * Math.cbrt((cells > 1 ? 7e6 : 3.6e6) / (wA * wB * H)))), gx = wA / 2 * (1 + wB / 2 / L), gy = wB / 2 * (1 + wA / 2 / L), gz = H * (1 + Math.max(wA, wB) / 2 / L), m = step * 2.5;
  // Letter blocks stand corner to corner, so their plinth is a strip along the diagonal and reaches a little further out.
  const run = cells > 1 && base ? Math.hypot(gx, gy) : 0, thick = run && 2 * gx * gy / cells / run + 1.5, ex = run ? (run * gx + thick * gy) / run : gx, ey = run ? (run * gy + thick * gx) / run : gy, edge = base ? 1.5 + m : m;
  const nx = Math.ceil((ex + edge) * 2 / step) + 1, ny = Math.ceil((ey + edge) * 2 / step) + 1, z0 = -base - m, nz = Math.ceil((gz + m - z0) / step) + 1;
  if (nx * ny * nz > 4e7) throw new Error('The piece is too wide for this much detail. Use shorter words or lower --detail');
  const x0 = -(nx - 1) / 2 * step, y0 = -(ny - 1) / 2 * step, F = new Float32Array(nx * ny * nz), pA = new Int32Array(F.length).fill(-1), pB = new Int32Array(F.length).fill(-1);
  const at = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * step, y = y0 + j * step, z = z0 + k * step, tA = lamp ? L / (L + y) : 1, tB = lamp ? L / (L - x) : 1;
    const u = x * tA, v = y * tB, zA = z * tA, zB = z * tB;
    let f = Math.min(sample(A, (u + wA / 2) / px, (H - zA) / px), sample(B, (v + wB / 2) / px, (H - zB) / px)) * px;
    if (cells > 1) { const c = Math.min(cells - 1, Math.max(0, Math.floor((u + wA / 2) / cellA))), lo = -wB / 2 + c * cellB; f = Math.min(f, Math.min(v - lo, lo + cellB - v)); }
    f = Math.min(f, z + 0.001);
    const q = at(i, j, k); F[q] = f;
    if (f > 0) { pA[q] = Math.floor((H * 1.2 - zA) / step) * 4096 + Math.floor((u + ex + edge) / step); pB[q] = Math.floor((H * 1.2 - zB) / step) * 4096 + Math.floor((v + ey + edge) / step); }
  }

  const posts = [], lip = Math.min(0.4, step * 0.6);
  const addPost = (p) => { for (let k = 0; k < nz; k++) { const z = z0 + k * step; if (z < p.z0 - step || z > p.z1 + step) continue; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const r = Math.hypot(x0 + i * step - p.x, y0 + j * step - p.y); if (r > post * 2) continue; const q = at(i, j, k); F[q] = Math.max(F[q], Math.min(Math.max(post / 2, step * 0.8) - r, z - p.z0, p.z1 - z)); } } };
  const addBase = () => { if (base) for (let k = 0; k < nz; k++) { const z = z0 + k * step; if (z > step * 3) break; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const r = 3, X = x0 + i * step, Y = y0 + j * step, dx = Math.abs(run ? (X * gx + Y * gy) / run : X) - (run || gx + 1.5) + r, dy = Math.abs(run ? (Y * gx - X * gy) / run : Y) - (thick || gy + 1.5) + r, e = r - Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - Math.min(Math.max(dx, dy), 0), q = at(i, j, k); F[q] = Math.max(F[q], Math.min(e, z + base, lip - z)); } } };
  const label = () => {
    const id = new Int32Array(F.length), list = [], stack = [], N = [1, -1, nx, -nx, nx * ny, -nx * ny];
    for (let s = 0; s < F.length; s++) if (F[s] > 0 && !id[s]) { const c = { id: list.length + 1, n: 0, low: s }; list.push(c); id[s] = c.id; stack.push(s); while (stack.length) { const q = stack.pop(); c.n++; if (q < c.low) c.low = q; for (const d of N) { const r = q + d; if (F[r] > 0 && !id[r]) { id[r] = c.id; stack.push(r); } } } }
    return { id, list };
  };
  // Loose pieces: drop the ones no shadow would miss, stand the others on a thin post.
  const settle = () => { for (let round = 0; round < 6; round++) {
    const { id, list } = label(); if (list.length < 2) return; const main = list.reduce((p, c) => c.n > p.n ? c : p), seen = [new Map(), new Map()];
    for (let q = 0; q < F.length; q++) if (id[q] && pA[q] >= 0) [pA, pB].forEach((p, s) => { let e = seen[s].get(p[q]); if (!e) seen[s].set(p[q], e = new Set()); e.add(id[q]); });
    const gone = new Set(), alone = new Map(), touches = new Map(list.map((c) => [c.id, []])); // pixels only this piece covers
    for (const M of seen) for (const e of M.values()) { for (const c of e) touches.get(c).push(e); if (e.size === 1) for (const c of e) alone.set(c, (alone.get(c) || 0) + 1); }
    for (const c of [...list].sort((p, q) => p.n - q.n)) {
      if (c === main) continue;
      if ((alone.get(c.id) || 0) * step * step < 1.2) { gone.add(c.id); for (const e of touches.get(c.id)) if (e.size > 1) { e.delete(c.id); if (e.size === 1) for (const o of e) alone.set(o, (alone.get(o) || 0) + 1); } continue; }
      const kl = Math.floor(c.low / (nx * ny)), j = Math.floor((c.low % (nx * ny)) / nx), i0 = c.low % nx; let i1 = i0; while (F[at(i1 + 1, j, kl)] > 0 && (i1 - i0) * step < post * 2) i1++;
      const i = (i0 + i1) >> 1; let e = kl - 1; while (e > 0 && F[at(i, j, e)] <= 0) e--; if (e <= 0) continue;
      const p = { x: x0 + i * step, y: y0 + j * step, z0: z0 + (e - 2) * step, z1: z0 + (kl + 2) * step }; if ((kl - e) * step > 1) posts.push(p); addPost(p);
    }
    for (let q = 0; q < F.length; q++) if (gone.has(id[q])) { F[q] = Math.min(-step * 0.1, -Math.abs(F[q])); pA[q] = pB[q] = -1; }
  } };
  addBase(); settle(); if (airy > 0) { carve({ F, pA, pB, nx, ny, nz, z0, step, H, airy, seed, base }); addBase(); posts.forEach(addPost); settle(); }
  if (posts.length) notes.push({ kind: 'post', count: posts.length });
  const solid = label().list.length, mesh = surfaceNets(F, nx, ny, nz, x0, y0, z0, step);
  if (!mesh.indices.length) throw new Error('These shapes share no solid. Check that both pictures have something in them');
  if (solid > 1) notes.push({ kind: 'loose', count: solid });
  let vol = 0; const P = mesh.positions, T = mesh.indices; for (let t = 0; t < T.length; t += 3) { const i = T[t] * 3, j = T[t + 1] * 3, k = T[t + 2] * 3; vol += (P[i] * (P[j + 1] * P[k + 2] - P[j + 2] * P[k + 1]) - P[i + 1] * (P[j] * P[k + 2] - P[j + 2] * P[k]) + P[i + 2] * (P[j] * P[k + 1] - P[j + 1] * P[k])) / 6; }
  return { ...mesh, targets: { front: A0, side: B0 }, info: { height: H, base, lamp, width: wA, depth: wB, step, pieces: solid, volume: vol / 1000, grams: vol / 1000 * 1.24, triangles: T.length / 3 }, notes };
}

// Take away stone that neither shadow needs, in lumps, without ever breaking the piece apart.
function carve({ F, pA, pB, nx, ny, nz, z0, step, H, airy, seed, base }) {
  const cs = Math.max(2, Math.round(H / 21 / step)), cx = Math.ceil(nx / cs), cy = Math.ceil(ny / cs), kz = Math.ceil(nz / cs), n = cx * cy * kz, keep = new Uint8Array(n), sets = Array.from({ length: n }, () => null);
  const cell = (q) => { const k = Math.floor(q / (nx * ny)), j = Math.floor((q % (nx * ny)) / nx), i = q % nx; return ((k / cs | 0) * cy + (j / cs | 0)) * cx + (i / cs | 0); };
  const count = [new Map(), new Map()];
  for (let q = 0; q < F.length; q++) if (F[q] > step * 0.25) { const c = cell(q); keep[c] = 1; (sets[c] ||= [new Set(), new Set()]); sets[c][0].add(pA[q]); sets[c][1].add(pB[q]); }
  for (let c = 0; c < n; c++) if (sets[c]) for (const s of [0, 1]) for (const p of sets[c][s]) count[s].set(p, (count[s].get(p) || 0) + 1);
  const f = noise3(seed), order = []; for (let c = 0; c < n; c++) if (keep[c]) { const i = c % cx, j = (c / cx | 0) % cy, k = c / (cx * cy) | 0; order.push([f(i * 0.33, j * 0.33, k * 0.33) + 0.25 * f(i * 0.9 + 9, j * 0.9, k * 0.9), c, i, j, k]); }
  order.sort((p, q) => p[0] - q[0]); const total = order.length, goal = total * (1 - airy), low = Math.floor(-z0 / step / cs); let left = total;
  const has = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < cx && j < cy && k < kz && (base && k < low ? 1 : keep[(k * cy + j) * cx + i]);
  const simple = (i, j, k) => { // do the kept neighbours stay connected to each other without this cell?
    const on = (a, b, c) => (a || b || c) && has(i + a, j + b, k + c), six = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], start = six.filter((d) => on(...d)); if (!start.length) return false;
    const seen = new Set([String(start[0])]), st = [start[0]]; while (st.length) { const [a, b, c] = st.pop(); for (const [p, q, r] of six) { const e = [a + p, b + q, c + r]; if (Math.max(...e.map(Math.abs)) > 1 || !on(...e) || seen.has(String(e))) continue; seen.add(String(e)); st.push(e); } }
    return start.every((d) => seen.has(String(d)));
  };
  for (let pass = 0, moved = 1; pass < 6 && moved && left > goal; pass++) { moved = 0; for (const [, c, i, j, k] of order) {
    if (!keep[c] || left <= goal) continue; let free = true; for (const s of [0, 1]) { for (const p of sets[c][s]) if (count[s].get(p) < 2) { free = false; break; } if (!free) break; }
    if (!free || !simple(i, j, k)) continue; keep[c] = 0; left--; moved++; for (const s of [0, 1]) for (const p of sets[c][s]) count[s].set(p, count[s].get(p) - 1);
  } }
  const g = (i, j, k) => has(Math.min(cx - 1, Math.max(0, i)), Math.min(cy - 1, Math.max(0, j)), Math.min(kz - 1, Math.max(0, k))) ? 1 : 0;
  const soft = new Float32Array(n); for (let k = 0; k < kz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) soft[(k * cy + j) * cx + i] = 0.58 * g(i, j, k) + 0.07 * (g(i + 1, j, k) + g(i - 1, j, k) + g(i, j + 1, k) + g(i, j - 1, k) + g(i, j, k + 1) + g(i, j, k - 1));
  const S = (i, j, k) => soft[(Math.min(kz - 1, Math.max(0, k)) * cy + Math.min(cy - 1, Math.max(0, j))) * cx + Math.min(cx - 1, Math.max(0, i))];
  for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) {
    if (F[q] <= -step * 2) continue; const x = (i + 0.5) / cs - 0.5, y = (j + 0.5) / cs - 0.5, z = (k + 0.5) / cs - 0.5, a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = x - a, v = y - b, w = z - c;
    const l = (p, r, t) => p + (r - p) * t, s = l(l(l(S(a, b, c), S(a + 1, b, c), u), l(S(a, b + 1, c), S(a + 1, b + 1, c), u), v), l(l(S(a, b, c + 1), S(a + 1, b, c + 1), u), l(S(a, b + 1, c + 1), S(a + 1, b + 1, c + 1), u), v), w);
    F[q] = Math.min(F[q], (s - 0.24) * cs * step * 1.3);
  }
}

/** Smooth, closed surface where the field crosses zero. */
export function surfaceNets(F, nx, ny, nz, x0, y0, z0, step) {
  const id = new Int32Array(F.length).fill(-1), P = [], T = [], O = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1], E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  const g = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0, q = (k * ny + j) * nx; i < nx - 1; i++, q++) {
    let bits = 0; for (let c = 0; c < 8; c++) { g[c] = F[q + O[c]]; if (g[c] > 0) bits |= 1 << c; } if (!bits || bits === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) { if ((g[a] > 0) === (g[b] > 0)) continue; const t = g[a] / (g[a] - g[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    id[q] = P.length / 3; P.push(x0 + (i + x / n) * step, y0 + (j + y / n) * step, z0 + (k + z / n) * step);
  }
  const quad = (a, b, c, d, out) => { if (out) T.push(a, b, c, a, c, d); else T.push(a, c, b, a, d, c); }, X = 1, Y = nx, Z = nx * ny;
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1, q = (k * ny + j) * nx + 1; i < nx - 1; i++, q++) {
    const s = F[q] > 0;
    if (s !== F[q + X] > 0) quad(id[q - Y - Z], id[q - Z], id[q], id[q - Y], s);
    if (s !== F[q + Y] > 0) quad(id[q - X - Z], id[q - X], id[q], id[q - Z], s);
    if (s !== F[q + Z] > 0) quad(id[q - X - Y], id[q - Y], id[q], id[q - X], s);
  }
  return { positions: Float32Array.from(P), indices: Uint32Array.from(T) };
}
