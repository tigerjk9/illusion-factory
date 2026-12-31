// Loops that read well through slits: solid shapes, big movement, the last frame leading back to the first.
// Each motion maps a phase from 0 to 1 onto outlines in a 150 x 110 box.
import { pathToContours, move } from './raster.js';
import { SHAPES } from './shapes.js';

const T = Math.PI * 2, circle = (x, y, r, ry = r) => Array.from({ length: 48 }, (_, i) => [x + r * Math.cos(i * T / 48), y + ry * Math.sin(i * T / 48)]);
const limb = (x, y, X, Y, a, b = a) => { const n = Math.atan2(Y - y, X - x), arc = (cx, cy, r, from) => Array.from({ length: 13 }, (_, i) => { const t = from + i * Math.PI / 12; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; }); return [...arc(X, Y, b, n - Math.PI / 2), ...arc(x, y, a, n + Math.PI / 2)]; };
const leg = (x, y, up, low, hip, knee, a, b, c) => { const kx = x + up * Math.sin(hip), ky = y + up * Math.cos(hip), fx = kx + low * Math.sin(hip - knee), fy = ky + low * Math.cos(hip - knee); return [limb(x, y, kx, ky, a, b), limb(kx, ky, fx, fy, b, c), limb(fx, fy, fx + 6 * Math.cos(hip - knee), fy - 6 * Math.sin(hip - knee), c)]; };
// Parts may overlap in any direction, so give them all the same winding before they are filled together.
const solid = (c) => c.map((k) => k.reduce((n, [x, y], i) => { const [X, Y] = k[(i + 1) % k.length]; return n + x * Y - X * y; }, 0) < 0 ? [...k].reverse() : k);
const spin = (c, x, y, a) => c.map((k) => k.map(([p, q]) => [x + (p - x) * Math.cos(a) - (q - y) * Math.sin(a), y + (p - x) * Math.sin(a) + (q - y) * Math.cos(a)]));

export const MOTIONS = {
  walk(p) { // half a stride is enough: with the legs swapped the outline is the same
    const a = p * T / 2, bob = 2.2 * Math.cos(a * 2), hx = 75, hy = 60 + bob, step = (q) => { const s = Math.sin(q); return leg(hx, hy, 22, 21, 0.55 * s, 0.12 + 0.85 * Math.max(0, Math.cos(q)), 6.4, 5, 3.6); };
    const arm = (q) => { const h = 0.62 * Math.sin(q), ex = hx + 1 + 15 * Math.sin(h), ey = hy - 24 + 15 * Math.cos(h); return [limb(hx + 1, hy - 24, ex, ey, 4.4, 3.6), limb(ex, ey, ex + 13 * Math.sin(h + 0.7), ey + 13 * Math.cos(h + 0.7), 3.6, 2.8)]; };
    return solid([circle(hx + 4, hy - 41, 9.5), limb(hx + 2, hy - 23, hx, hy, 9, 7.5), ...step(a), ...step(a + Math.PI), ...arm(a + Math.PI), ...arm(a)]);
  },
  bird(p) {
    const f = Math.sin(p * T), y = 58 - 5 * f, w = -40 * f, bend = 10 * Math.cos(p * T);
    return solid([...move(pathToContours('M18 0 C6 -10 -18 -9 -34 -1 L-56 -9 L-50 0 L-57 9 L-34 6 C-16 14 8 13 18 4 L30 2 Z'), 1, 1, 82, y), [[92, y - 2], [84, y + w * 0.55 - 6], [66, y + w + bend], [44, y + w * 1.06 + bend * 1.5], [56, y + w * 0.55 + 4], [62, y + 2]], [[88, y - 1], [96, y + w * 0.5 - 5], [92, y + w * 0.9 + bend], [80, y + w * 0.95 + bend], [76, y + w * 0.4 + 2], [72, y + 1]]]);
  },
  fish(p) {
    const a = p * T, up = [], down = []; for (let i = 0; i <= 40; i++) { const t = i / 40, x = 128 - 92 * t, sway = 11 * t * t * Math.sin(a - t * 3.2), r = 25 * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, t * 1.02 + 0.01)))) * (1 - 0.45 * t) + 2; up.push([x, 56 + sway - r]); down.unshift([x, 56 + sway + r]); }
    const t = 11 * Math.sin(a - 3.2), u = 20 * Math.sin(a - 4.1); return solid([[...up, ...down], [[40, 56 + t], [14, 32 + u], [20, 56 + u], [14, 80 + u]]]);
  },
  gear(p) {
    const n = 9, r = []; for (let i = 0; i < n * 4; i++) { const a = (i + 0.5) * T / (n * 4) + p * T / n, k = i % 4 < 2 ? 47 : 36; r.push([75 + k * Math.cos(a), 55 + k * Math.sin(a)]); } return [r, circle(75, 55, 13).reverse()];
  },
  heart(p) { const s = 0.78 + 0.22 * Math.max(0, Math.sin(p * T)) ** 0.7 + 0.08 * Math.max(0, Math.sin(p * T * 2 - 1)); return move(pathToContours(SHAPES.heart), s, s, 75 - 50 * s, 56 - 48 * s); },
  pinwheel(p) { const out = []; for (let i = 0; i < 4; i++) out.push(...spin([[[75, 55], [75, 6], [112, 20], [92, 46]]], 75, 55, (i + p) * T / 4)); return out; },
};
export const BOX = { w: 150, h: 110 };
