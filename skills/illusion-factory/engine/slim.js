// Fewer triangles, same shape. Collapses edges while the surface moves less than `tolerance` mm,
// and never opens, folds or pinches the skin.
export function slim({ positions, indices, info }, tolerance = Math.min(0.08, Math.max(0.03, (info?.step || 0.5) * 0.08))) {
  const n = positions.length / 3, P = Float64Array.from(positions), T = Uint32Array.from(indices), m = T.length / 3, dead = new Uint8Array(m), Q = new Float64Array(n * 10), A = new Float64Array(n); let left = m;
  const plane = (t, w) => { const a = T[t * 3] * 3, b = T[t * 3 + 1] * 3, c = T[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-12) { w[4] = 0; return; } x /= l; y /= l; z /= l; w[0] = x; w[1] = y; w[2] = z; w[3] = -(x * P[a] + y * P[a + 1] + z * P[a + 2]); w[4] = l / 2; }, w = [0, 0, 0, 0, 0];
  for (let t = 0; t < m; t++) { plane(t, w); const [a, b, c, d, s] = w; for (let e = 0; e < 3; e++) { const v = T[t * 3 + e], q = v * 10; Q[q] += s * a * a; Q[q + 1] += s * a * b; Q[q + 2] += s * a * c; Q[q + 3] += s * a * d; Q[q + 4] += s * b * b; Q[q + 5] += s * b * c; Q[q + 6] += s * b * d; Q[q + 7] += s * c * c; Q[q + 8] += s * c * d; Q[q + 9] += s * d * d; A[v] += s; } }
  // mean squared distance to the original planes around both ends
  const cost = (u, v, x, y, z) => { const a = u * 10, b = v * 10, q = (i) => Q[a + i] + Q[b + i]; return Math.max(0, q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9)) / (A[u] + A[v] || 1); };
  const start = new Uint32Array(n + 1), list = new Uint32Array(m * 3), dirty = new Uint8Array(n), seen = new Int32Array(n).fill(-1), other = new Int32Array(n).fill(-1); let mark = 0;
  const flips = (v, u, x, y, z) => { // would a triangle around v turn over or become a sliver?
    for (let i = start[v]; i < start[v + 1]; i++) { const t = list[i] * 3; if (dead[list[i]]) continue; const k = T[t] === v ? 0 : T[t + 1] === v ? 1 : 2, a = T[t + (k + 1) % 3], b = T[t + (k + 2) % 3]; if (a === u || b === u) continue;
      const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], cr = (px, py, pz) => { const vx = px - P[a * 3], vy = py - P[a * 3 + 1], vz = pz - P[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
      const o = cr(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]), c = cr(x, y, z), lo = Math.hypot(...o), lc = Math.hypot(...c), long = Math.max(ux * ux + uy * uy + uz * uz, (x - P[a * 3]) ** 2 + (y - P[a * 3 + 1]) ** 2 + (z - P[a * 3 + 2]) ** 2, (x - P[b * 3]) ** 2 + (y - P[b * 3 + 1]) ** 2 + (z - P[b * 3 + 2]) ** 2);
      if (lc < long * 0.02) return true; if (lo > 1e-9 && o[0] * c[0] + o[1] * c[1] + o[2] * c[2] < 0.5 * lo * lc) return true; }
    return false; };
  const joined = (u, v) => { // a clean edge has two triangles, and its ends share exactly two neighbours
    mark++; let both = 0, tris = 0; for (let i = start[u]; i < start[u + 1]; i++) { if (dead[list[i]]) continue; const t = list[i] * 3; for (let e = 0; e < 3; e++) seen[T[t + e]] = mark; if (T[t] === v || T[t + 1] === v || T[t + 2] === v) tris++; }
    for (let i = start[v]; i < start[v + 1]; i++) { if (dead[list[i]]) continue; const t = list[i] * 3; for (let e = 0; e < 3; e++) { const k = T[t + e]; if (k !== u && k !== v && seen[k] === mark && other[k] !== mark) { other[k] = mark; both++; } } }
    return tris === 2 && both === 2; };
  for (let pass = 0; pass < 24; pass++) {
    start.fill(0); for (let t = 0; t < m; t++) if (!dead[t]) for (let e = 0; e < 3; e++) start[T[t * 3 + e] + 1]++; for (let i = 0; i < n; i++) start[i + 1] += start[i]; const at = start.slice(0, n); for (let t = 0; t < m; t++) if (!dead[t]) for (let e = 0; e < 3; e++) list[at[T[t * 3 + e]]++] = t; dirty.fill(0);
    const limit = (tolerance * Math.min(1, 0.1 + pass * 0.12)) ** 2; let done = 0;
    for (let t = 0; t < m; t++) { if (dead[t]) continue; for (let e = 0; e < 3; e++) {
      const u = T[t * 3 + e], v = T[t * 3 + (e + 1) % 3]; if (u > v || dirty[u] || dirty[v]) continue; let best = Infinity, x = 0, y = 0, z = 0;
      for (const f of [0, 1, 0.5]) { const a = P[u * 3] + (P[v * 3] - P[u * 3]) * f, b = P[u * 3 + 1] + (P[v * 3 + 1] - P[u * 3 + 1]) * f, c = P[u * 3 + 2] + (P[v * 3 + 2] - P[u * 3 + 2]) * f, k = cost(u, v, a, b, c); if (k < best) { best = k; x = a; y = b; z = c; } }
      if (best > limit || !joined(u, v) || flips(u, v, x, y, z) || flips(v, u, x, y, z)) continue;
      for (const c of [u, v]) for (let i = start[c]; i < start[c + 1]; i++) { const q = list[i] * 3; if (!dead[list[i]]) dirty[T[q]] = dirty[T[q + 1]] = dirty[T[q + 2]] = 1; }
      for (let i = start[v]; i < start[v + 1]; i++) { const r = list[i]; if (dead[r]) continue; const q = r * 3; if (T[q] === u || T[q + 1] === u || T[q + 2] === u) { dead[r] = 1; left--; } else for (let g = 0; g < 3; g++) if (T[q + g] === v) T[q + g] = u; }
      P[u * 3] = x; P[u * 3 + 1] = y; P[u * 3 + 2] = z; for (let i = 0; i < 10; i++) Q[u * 10 + i] += Q[v * 10 + i]; A[u] += A[v]; done++; break;
    } }
    if (pass > 8 && done < left * 0.004) break;
  }
  const id = new Int32Array(n).fill(-1), out = [], idx = new Uint32Array(left * 3); let k = 0; for (let t = 0; t < m; t++) if (!dead[t]) for (let e = 0; e < 3; e++) { const v = T[t * 3 + e]; if (id[v] < 0) { id[v] = out.length / 3; out.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } idx[k++] = id[v]; }
  return { positions: Float32Array.from(out), indices: idx };
}
