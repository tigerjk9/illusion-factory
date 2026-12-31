// Masks, outlines and distance fields. Runs in Node and in the browser, no dependencies.
// A mask is { w, h, d: Uint8Array } with 1 = shape, row 0 at the top.
// Contours are arrays of closed polylines [[x, y], ...] with y pointing down.

export const mask = (w, h) => ({ w, h, d: new Uint8Array(w * h) });

/** SVG path data (M L H V C S Q T A Z, absolute or relative) to contours. */
export function pathToContours(path, step = 14) {
  const tok = path.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) || [];
  const out = []; let cur = null, i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, prev = '';
  const n = () => { const v = parseFloat(tok[i++]); if (!Number.isFinite(v)) throw new Error(`Bad number in SVG path near "${tok.slice(Math.max(0, i - 4), i + 2).join(' ')}"`); return v; };
  const to = (a, b) => { cur.push([a, b]); x = a; y = b; };
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
    const C = cmd.toUpperCase(), r = cmd !== C, ox = r ? x : 0, oy = r ? y : 0;
    if (C === 'Z') { x = sx; y = sy; cur = null; prev = C; if (i < tok.length && !/[a-zA-Z]/.test(tok[i])) throw new Error('Number after Z in SVG path'); continue; }
    if (C === 'M') { x = ox + n(); y = oy + n(); sx = x; sy = y; cur = [[x, y]]; out.push(cur); cmd = r ? 'l' : 'L'; prev = C; continue; }
    if (!cur) { cur = [[x, y]]; out.push(cur); }
    if (C === 'L') to(ox + n(), oy + n());
    else if (C === 'H') to(ox + n(), y);
    else if (C === 'V') to(x, oy + n());
    else if (C === 'C' || C === 'S') {
      const x0 = x, y0 = y, smooth = C === 'S';
      const x1 = smooth ? (/[CS]/.test(prev) ? 2 * x - px : x) : ox + n(), y1 = smooth ? (/[CS]/.test(prev) ? 2 * y - py : y) : oy + n();
      const x2 = ox + n(), y2 = oy + n(), x3 = ox + n(), y3 = oy + n();
      for (let k = 1; k <= step; k++) { const t = k / step, u = 1 - t; to(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3); }
      px = x2; py = y2;
    } else if (C === 'Q' || C === 'T') {
      const x0 = x, y0 = y, smooth = C === 'T';
      const x1 = smooth ? (/[QT]/.test(prev) ? 2 * x - px : x) : ox + n(), y1 = smooth ? (/[QT]/.test(prev) ? 2 * y - py : y) : oy + n();
      const x2 = ox + n(), y2 = oy + n();
      for (let k = 1; k <= step; k++) { const t = k / step, u = 1 - t; to(u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2); }
      px = x1; py = y1;
    } else if (C === 'A') {
      let rx = Math.abs(n()), ry = Math.abs(n()); const phi = n() * Math.PI / 180, large = n(), sweep = n(), ex = ox + n(), ey = oy + n(), x0 = x, y0 = y;
      if (!rx || !ry) { to(ex, ey); prev = C; continue; }
      const c = Math.cos(phi), s = Math.sin(phi), dx = (x0 - ex) / 2, dy = (y0 - ey) / 2, ax = c * dx + s * dy, ay = -s * dx + c * dy;
      const l = ax * ax / (rx * rx) + ay * ay / (ry * ry); if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
      const q = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * ay * ay - ry * ry * ax * ax) / (rx * rx * ay * ay + ry * ry * ax * ax || 1))) * (!!large === !!sweep ? -1 : 1);
      const cx1 = q * rx * ay / ry, cy1 = -q * ry * ax / rx, cx = c * cx1 - s * cy1 + (x0 + ex) / 2, cy = s * cx1 + c * cy1 + (y0 + ey) / 2;
      const a0 = Math.atan2((ay - cy1) / ry, (ax - cx1) / rx); let da = Math.atan2((-ay - cy1) / ry, (-ax - cx1) / rx) - a0;
      if (sweep && da < 0) da += 2 * Math.PI; if (!sweep && da > 0) da -= 2 * Math.PI;
      const m = Math.max(6, Math.ceil(Math.abs(da) / 0.16));
      for (let k = 1; k <= m; k++) { const a = a0 + da * k / m; to(cx + rx * Math.cos(a) * c - ry * Math.sin(a) * s, cy + rx * Math.cos(a) * s + ry * Math.sin(a) * c); }
    } else throw new Error(`SVG path command "${cmd}" is not supported`);
    prev = C;
  }
  return out.filter((c) => c.length > 2);
}

export function bounds(contours) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of contours) for (const [x, y] of c) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}

export const move = (contours, sx, sy, dx, dy) => contours.map((c) => c.map(([x, y]) => [x * sx + dx, y * sy + dy]));

/** Non-zero winding fill, sampled at pixel centres. Adds to an existing mask when one is given. */
export function fill(contours, w, h, into = mask(w, h)) {
  const rows = Array.from({ length: h }, () => []);
  for (const c of contours) for (let k = 0; k < c.length; k++) {
    const [ax, ay] = c[k], [bx, by] = c[(k + 1) % c.length]; if (ay === by) continue;
    const dir = ay < by ? 1 : -1, y0 = Math.min(ay, by), y1 = Math.max(ay, by);
    for (let y = Math.max(0, Math.ceil(y0 - 0.5)); y < h && y + 0.5 < y1; y++) rows[y].push([ax + (y + 0.5 - ay) * (bx - ax) / (by - ay), dir]);
  }
  rows.forEach((r, y) => {
    r.sort((a, b) => a[0] - b[0]); let wind = 0;
    for (let k = 0; k < r.length - 1; k++) {
      wind += r[k][1]; if (!wind) continue;
      for (let x = Math.max(0, Math.ceil(r[k][0] - 0.5)); x < w && x + 0.5 < r[k + 1][0]; x++) into.d[y * w + x] = 1;
    }
  });
  return into;
}

/** Tight box around the shape in a mask, or null when it is empty. */
export function box(m) {
  let x0 = m.w, y0 = m.h, x1 = -1, y1 = -1;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.d[y * m.w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Crop to the shape and scale so that it is exactly `h` pixels high. */
export function trim(m, h, sides = true) {
  const b = box(m); if (!b) throw new Error('The picture has no shape in it'); if (!sides) { b.x0 = 0; b.w = m.w; }
  const w = Math.max(1, Math.round(b.w * h / b.h)), o = mask(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o.d[y * w + x] = m.d[(b.y0 + Math.min(b.h - 1, Math.floor((y + 0.5) * b.h / h))) * m.w + b.x0 + Math.min(b.w - 1, Math.floor((x + 0.5) * b.w / w))];
  return o;
}

export const flip = (m) => { const o = mask(m.w, m.h); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) o.d[y * m.w + x] = m.d[y * m.w + m.w - 1 - x]; return o; };

/** RGBA pixels to a mask: by transparency when there is any, otherwise dark on light (Otsu threshold). */
export function maskFromPixels({ w, h, data }, invert = false) {
  const m = mask(w, h), n = w * h; let clear = 0; for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 128) clear++;
  if (clear > n * 0.02) { for (let i = 0; i < n; i++) m.d[i] = data[i * 4 + 3] >= 128 ? 1 : 0; } else {
    const lum = new Uint8Array(n), hist = new Float64Array(256);
    for (let i = 0; i < n; i++) { lum[i] = Math.round(data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114); hist[lum[i]]++; }
    let sum = 0; for (let k = 0; k < 256; k++) sum += k * hist[k];
    let sb = 0, wb = 0, best = -1, lo = 127, hi = 127;
    for (let k = 0; k < 256; k++) { wb += hist[k]; if (!wb || wb === n) continue; sb += k * hist[k]; const v = wb * (n - wb) * (sb / wb - (sum - sb) / (n - wb)) ** 2; if (v > best * (1 + 1e-9)) { best = v; lo = hi = k; } else if (v >= best * (1 - 1e-9)) hi = k; }
    for (let i = 0; i < n; i++) m.d[i] = lum[i] <= (lo + hi) / 2 ? 1 : 0;
  }
  if (invert) for (let i = 0; i < n; i++) m.d[i] ^= 1;
  return m;
}

function edt(f, w, h) { // squared distance to the nearest zero (Felzenszwalb and Huttenlocher)
  const N = Math.max(w, h), v = new Int32Array(N), z = new Float64Array(N + 1), g = new Float64Array(N), d = new Float64Array(N);
  const line = (n) => {
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < n; q++) { let s; do { s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; }
    for (let q = 0, j = 0; q < n; q++) { while (z[j + 1] < q) j++; d[q] = (q - v[j]) ** 2 + g[v[j]]; }
  };
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) g[y] = f[y * w + x]; line(h); for (let y = 0; y < h; y++) f[y * w + x] = d[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) g[x] = f[y * w + x]; line(w); for (let x = 0; x < w; x++) f[y * w + x] = d[x]; }
  return f;
}

/** Signed distance in pixels, positive inside. Everything beyond the mask counts as outside. */
export function sdf(m) {
  const w = m.w + 2, h = m.h + 2, a = new Float64Array(w * h), b = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const on = x && y && x <= m.w && y <= m.h && m.d[(y - 1) * m.w + x - 1]; a[y * w + x] = on ? 1e12 : 0; b[y * w + x] = on ? 0 : 1e12; }
  edt(a, w, h); edt(b, w, h);
  const s = new Float32Array(w * h); for (let i = 0; i < s.length; i++) s[i] = a[i] > 0 ? Math.sqrt(a[i]) - 0.5 : 0.5 - Math.sqrt(b[i]);
  return { w, h, s };
}

/** Read a distance field at a point given in mask pixels. */
export function sample(f, px, py) {
  const x = px + 0.5, y = py + 0.5, cx = Math.min(f.w - 1.001, Math.max(0, x)), cy = Math.min(f.h - 1.001, Math.max(0, y));
  const i = cx | 0, j = cy | 0, u = cx - i, v = cy - j, k = j * f.w + i, s = f.s;
  const inside = (s[k] * (1 - u) + s[k + 1] * u) * (1 - v) + (s[k + f.w] * (1 - u) + s[k + f.w + 1] * u) * v;
  return x === cx && y === cy ? inside : inside - Math.hypot(x - cx, y - cy);
}

/** Overlap of two masks: 1 means identical. */
export function overlap(a, b) {
  let both = 0, any = 0, extra = 0, missing = 0, want = 0;
  for (let i = 0; i < a.d.length; i++) { const p = a.d[i], q = b.d[i]; both += p & q; any += p | q; extra += p & ~q & 1; missing += q & ~p & 1; want += q; }
  return { iou: any ? both / any : 1, extra: want ? extra / want : 0, missing: want ? missing / want : 0 };
}
