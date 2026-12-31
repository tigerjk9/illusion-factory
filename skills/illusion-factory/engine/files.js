// PNG, PDF and STL in and out. Compression is passed in, so the module works in Node and in the browser.
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
export const join = (parts) => { const o = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; };

/** image: { w, h, ch: 1 or 3, d: Uint8Array }. dpi is written into the file so that it prints at the right size. */
export function encodePng({ w, h, ch, d }, deflate, dpi = 0) {
  const raw = new Uint8Array(h * (w * ch + 1)); for (let y = 0; y < h; y++) raw.set(d.subarray(y * w * ch, (y + 1) * w * ch), y * (w * ch + 1) + 1);
  const chunk = (t, body) => { const o = new Uint8Array(12 + body.length), v = new DataView(o.buffer); v.setUint32(0, body.length); o.set(ascii(t), 4); o.set(body, 8); v.setUint32(8 + body.length, crc(o.subarray(4, 8 + body.length))); return o; };
  const head = new Uint8Array(13), v = new DataView(head.buffer); v.setUint32(0, w); v.setUint32(4, h); head[8] = 8; head[9] = ch === 3 ? 2 : 0;
  const phys = new Uint8Array(9); new DataView(phys.buffer).setUint32(0, Math.round(dpi / 0.0254)); new DataView(phys.buffer).setUint32(4, Math.round(dpi / 0.0254)); phys[8] = 1;
  return join([Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), chunk('IHDR', head), ...(dpi ? [chunk('pHYs', phys)] : []), chunk('IDAT', deflate(raw)), chunk('IEND', new Uint8Array())]);
}

/** PNG bytes to { w, h, data } with RGBA pixels. */
export function decodePng(b, inflate) {
  if (b[0] !== 137 || b[1] !== 80) throw new Error('This is not a PNG file');
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), idat = []; let w, h, bits, type, pal, trns;
  for (let o = 8; o < b.length;) {
    const n = v.getUint32(o), t = String.fromCharCode(...b.subarray(o + 4, o + 8)), body = b.subarray(o + 8, o + 8 + n);
    if (t === 'IHDR') { w = v.getUint32(o + 8); h = v.getUint32(o + 12); bits = body[8]; type = body[9]; if (body[12]) throw new Error('Interlaced PNG is not supported. Save it again without interlacing'); }
    if (t === 'PLTE') pal = body; if (t === 'tRNS') trns = body; if (t === 'IDAT') idat.push(body); if (t === 'IEND') break; o += 12 + n;
  }
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type], bpp = Math.max(1, ch * bits >> 3), row = Math.ceil(w * ch * bits / 8), raw = inflate(join(idat)), data = new Uint8ClampedArray(w * h * 4); let prev = new Uint8Array(row);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)], l = raw.slice(y * (row + 1) + 1, (y + 1) * (row + 1));
    for (let i = 0; i < row; i++) { const a = i >= bpp ? l[i - bpp] : 0, u = prev[i], c = i >= bpp ? prev[i - bpp] : 0; let p = 0; if (f === 1) p = a; else if (f === 2) p = u; else if (f === 3) p = (a + u) >> 1; else if (f === 4) { const e = a + u - c, da = Math.abs(e - a), db = Math.abs(e - u), dc = Math.abs(e - c); p = da <= db && da <= dc ? a : db <= dc ? u : c; } l[i] = l[i] + p; }
    const get = (k) => bits === 8 ? l[k] : bits === 16 ? l[k * 2] : (l[k * bits >> 3] >> (8 - bits - (k * bits & 7))) & ((1 << bits) - 1), top = bits < 8 ? 255 / ((1 << bits) - 1) : 1;
    for (let x = 0; x < w; x++) {
      const q = (y * w + x) * 4, k = x * ch; let r, g, bl, a = 255;
      if (type === 3) { const i = get(k); r = pal[i * 3]; g = pal[i * 3 + 1]; bl = pal[i * 3 + 2]; if (trns && i < trns.length) a = trns[i]; } else if (ch < 3) { r = g = bl = get(k) * top; if (ch === 2) a = get(k + 1); } else { r = get(k); g = get(k + 1); bl = get(k + 2); if (ch === 4) a = get(k + 3); }
      data[q] = r; data[q + 1] = g; data[q + 2] = bl; data[q + 3] = a;
    }
    prev = l;
  }
  return { w, h, data };
}

/** A PDF whose pages are images at an exact size in millimetres. pages: [{ image, mmW, mmH }] */
export function encodePdf(pages, deflate) {
  const pt = (mm) => (mm * 72 / 25.4).toFixed(3), parts = [ascii('%PDF-1.4\n')], at = []; let size = parts[0].length;
  const add = (...p) => { at.push(size); const a = [ascii(`${at.length} 0 obj\n`), ...p, ascii('\nendobj\n')]; for (const x of a) { parts.push(x); size += x.length; } };
  add(ascii('<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>')); add(ascii(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`));
  pages.forEach(({ image, mmW, mmH }, i) => {
    const n = 3 + i * 3, draw = ascii(`${pt(mmW)} 0 0 ${pt(mmH)} 0 0 cm /I Do`), z = deflate(image.d);
    add(ascii(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt(mmW)} ${pt(mmH)}] /Contents ${n + 1} 0 R /Resources << /XObject << /I ${n + 2} 0 R >> >> >>`));
    add(ascii(`<< /Length ${draw.length} >>\nstream\n`), draw, ascii('\nendstream'));
    add(ascii(`<< /Type /XObject /Subtype /Image /Width ${image.w} /Height ${image.h} /ColorSpace /${image.ch === 3 ? 'DeviceRGB' : 'DeviceGray'} /BitsPerComponent 8 /Interpolate false /Filter /FlateDecode /Length ${z.length} >>\nstream\n`), z, ascii('\nendstream'));
  });
  const x = size; parts.push(ascii(`xref\n0 ${at.length + 1}\n0000000000 65535 f \n${at.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${at.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`));
  return join(parts);
}

/** Binary STL from { positions: Float32Array (mm), indices: Uint32Array }. */
export function encodeStl({ positions: p, indices: t }) {
  const n = t.length / 3, o = new Uint8Array(84 + n * 50), v = new DataView(o.buffer); o.set(ascii('illusion-factory, millimetres')); v.setUint32(80, n, true);
  for (let i = 0; i < n; i++) {
    const a = t[i * 3] * 3, b = t[i * 3 + 1] * 3, c = t[i * 3 + 2] * 3, q = 84 + i * 50;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    [nx / l, ny / l, nz / l, p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]].forEach((x, k) => v.setFloat32(q + k * 4, x, true));
  }
  return o;
}

/** Binary STL to a flat Float32Array, nine numbers per triangle. */
export function decodeStl(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = v.getUint32(80, true); if (b.length !== 84 + n * 50) throw new Error('This is not a binary STL file');
  const o = new Float32Array(n * 9); for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) o[i * 9 + k] = v.getFloat32(84 + i * 50 + 12 + k * 4, true); return o;
}
