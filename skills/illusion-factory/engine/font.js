// Just enough TrueType to turn text into outlines (glyf tables, cmap 4 and 12). No dependencies.
export function openFont(buffer) {
  const v = new DataView(buffer.buffer ? buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) : buffer), T = {};
  const tag = (o) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
  for (let i = 0, n = v.getUint16(4); i < n; i++) { const o = 12 + i * 16; T[tag(o)] = v.getUint32(o + 8); }
  if (!T.glyf || !T.loca || !T.cmap) throw new Error('This font has no TrueType outlines. Use a .ttf font (not .otf or .woff2)');
  const units = v.getUint16(T.head + 18), long = v.getInt16(T.head + 50), nh = v.getUint16(T.hhea + 34);
  let best = 0, fmt = 0;
  for (let i = 0, n = v.getUint16(T.cmap + 2); i < n; i++) { const o = T.cmap + v.getUint32(T.cmap + 4 + i * 8 + 4), f = v.getUint16(o); if ((f === 12 || f === 4) && f > fmt) { best = o; fmt = f; } }
  const glyphOf = (c) => {
    if (fmt === 12) { for (let i = 0, n = v.getUint32(best + 12); i < n; i++) { const o = best + 16 + i * 12; if (c >= v.getUint32(o) && c <= v.getUint32(o + 4)) return v.getUint32(o + 8) + c - v.getUint32(o); } return 0; }
    const sc = v.getUint16(best + 6) / 2, e = best + 14, s = e + sc * 2 + 2, d = s + sc * 2, r = d + sc * 2;
    for (let i = 0; i < sc; i++) if (c <= v.getUint16(e + i * 2)) {
      const a = v.getUint16(s + i * 2); if (c < a) return 0; const ro = v.getUint16(r + i * 2); if (!ro) return (c + v.getInt16(d + i * 2)) & 0xffff;
      const g = v.getUint16(r + i * 2 + ro + (c - a) * 2); return g ? (g + v.getInt16(d + i * 2)) & 0xffff : 0;
    }
    return 0;
  };
  const loca = (g) => T.glyf + (long ? v.getUint32(T.loca + g * 4) : v.getUint16(T.loca + g * 2) * 2);
  const outline = (g, depth = 0) => {
    let o = loca(g); if (o === loca(g + 1) || depth > 5) return []; const nc = v.getInt16(o); o += 10; const out = [];
    if (nc < 0) {
      let flags; do {
        flags = v.getUint16(o); const sub = v.getUint16(o + 2); o += 4; let dx = 0, dy = 0, a = 1, b = 0, c = 0, d = 1;
        if (flags & 1) { dx = v.getInt16(o); dy = v.getInt16(o + 2); o += 4; } else { dx = v.getInt8(o); dy = v.getInt8(o + 1); o += 2; }
        const f = () => { const k = v.getInt16(o) / 16384; o += 2; return k; };
        if (flags & 8) a = d = f(); else if (flags & 64) { a = f(); d = f(); } else if (flags & 128) { a = f(); b = f(); c = f(); d = f(); }
        for (const k of outline(sub, depth + 1)) out.push(k.map(([x, y]) => [a * x + c * y + dx, b * x + d * y + dy]));
      } while (flags & 32);
      return out;
    }
    const ends = []; for (let i = 0; i < nc; i++, o += 2) ends.push(v.getUint16(o)); o += 2 + v.getUint16(o);
    const n = ends[nc - 1] + 1, fl = []; while (fl.length < n) { const f = v.getUint8(o++); fl.push(f); if (f & 8) for (let r = v.getUint8(o++); r--;) fl.push(f); }
    const axis = (short, same) => { let p = 0; return fl.map((f) => { if (f & short) { const d = v.getUint8(o++); p += f & same ? d : -d; } else if (!(f & same)) { p += v.getInt16(o); o += 2; } return p; }); };
    const X = axis(2, 16), Y = axis(4, 32);
    for (let c = 0, s = 0; c < nc; s = ends[c++] + 1) {
      const m = ends[c] - s + 1; if (m < 2) continue; const at = (k) => { const i = s + (k + m) % m; return [X[i], Y[i], fl[i] & 1]; };
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1]; let first = 0; while (first < m && !at(first)[2]) first++;
      let p = first < m ? at(first) : mid(at(0), at(1)); if (first === m) first = 0; const line = [[p[0], p[1]]];
      for (let k = 1; k <= m; k++) {
        const q = at(first + k); if (q[2]) { line.push([q[0], q[1]]); p = q; continue; }
        const nx = at(first + k + 1), e = nx[2] ? nx : mid(q, nx); if (nx[2]) k++;
        for (let t = 1; t <= 8; t++) { const u = t / 8, w = 1 - u; line.push([w * w * p[0] + 2 * w * u * q[0] + u * u * e[0], w * w * p[1] + 2 * w * u * q[1] + u * u * e[1]]); } p = e;
      }
      out.push(line);
    }
    return out;
  };
  return {
    units,
    /** One entry per character: outlines with y down, in font units, plus the advance width. */
    letters(text) {
      return [...text].map((ch) => { const g = glyphOf(ch.codePointAt(0)); if (!g && ch.trim()) throw new Error(`The font has no letter for "${ch}"`); return { ch, advance: v.getUint16(T.hmtx + Math.min(g, nh - 1) * 4), contours: outline(g).map((c) => c.map(([x, y]) => [x, -y])) }; });
    },
    /** The whole text on one line. */
    text(text, tracking = 0) { let x = 0; const out = []; for (const l of this.letters(text)) { for (const c of l.contours) out.push(c.map(([a, b]) => [a + x, b])); x += l.advance + tracking * units; } return out; },
  };
}
