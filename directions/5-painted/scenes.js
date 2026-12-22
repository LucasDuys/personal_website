// What is painted on every poster. Coordinates are css pixels; times are seconds after the paint-over starts.
import { hex, rng, STRIDE as F } from './paint.js';

export class Marks { // a list of brush strokes
  constructor(seed = 1) { this.a = []; this.r = rng(seed); }
  put(x0, y0, x1, y1, x2, y2, w, c, { dry = 0.1, t = 0, dt = 0.2, kind = 0, clip = 0, jit = 0.03 } = {}) { const j = (this.r() - 0.5) * jit * 2; this.a.push(x0, y0, x1, y1, x2, y2, w, this.r(), c[0] + j, c[1] + j, c[2] + j, dry, t, dt, kind, clip); return this; }
  line(x0, y0, x2, y2, w, c, o = {}) { const b = (o.bend || 0) * Math.hypot(x2 - x0, y2 - y0), l = Math.hypot(x2 - x0, y2 - y0) || 1; return this.put(x0, y0, (x0 + x2) / 2 - (y2 - y0) / l * b, (y0 + y2) / 2 + (x2 - x0) / l * b, x2, y2, w, c, o); }
  /** hatch a convex shape with parallel strokes */
  fill(pts, ang, w, c, o = {}) {
    const cs = Math.cos(ang), sn = Math.sin(ang), q = pts.map(([x, y]) => [x * cs + y * sn, -x * sn + y * cs]), lo = Math.min(...q.map((p) => p[1])), hi = Math.max(...q.map((p) => p[1])), n = Math.max(1, Math.round((hi - lo) / (w * 0.62))), t = o.t || 0, span = o.span || 0.2;
    for (let i = 0; i < n; i++) { const v = lo + (i + 0.5) / n * (hi - lo); let a = 1e9, b = -1e9; q.forEach((p, k) => { const e = q[(k + 1) % q.length]; if ((p[1] - v) * (e[1] - v) <= 0 && p[1] !== e[1]) { const u = p[0] + (e[0] - p[0]) * (v - p[1]) / (e[1] - p[1]); a = Math.min(a, u); b = Math.max(b, u); } }); if (b <= a) continue;
      const k = this.r() < 0.5, x = k ? b - w * 0.1 : a + w * 0.1, y = k ? a + w * 0.1 : b - w * 0.1, m = (this.r() - 0.5) * w * 0.12, col = o.shade ? o.shade(i / n) : c; this.put(x * cs - v * sn, x * sn + v * cs, (x + y) / 2 * cs - (v + m) * sn, (x + y) / 2 * sn + (v + m) * cs, y * cs - v * sn, y * sn + v * cs, w * (0.95 + this.r() * 0.2), col, { ...o, t: t + span * i / n, dt: o.dt || 0.16 }); }
    return this;
  }
  done(sort = true) { if (!sort) return new Float32Array(this.a); const n = this.a.length / F, id = [...Array(n).keys()].sort((p, q) => this.a[p * F + 12] - this.a[q * F + 12] || p - q), out = new Float32Array(this.a.length); id.forEach((k, i) => out.set(this.a.slice(k * F, k * F + F), i * F)); return out; }
}
const C = { navy: hex('#101B40'), ink: hex('#0B1230'), blue: hex('#1F4AA8'), sky: hex('#5F8BD0'), pale: hex('#B4CDE8'), teal: hex('#5FA3A0'), deep: hex('#1B4B55'), mint: hex('#BFD9C6'), green: hex('#1F5C3A'), yellow: hex('#F6C232'), cream: hex('#FFF6E0'), paper: hex('#EADFCB'), coral: hex('#CE3E43'), wine: hex('#7E1F2C'), pink: hex('#F2A08C'), wood: hex('#B9762B'), woodD: hex('#7A4318') };
export const COL = C;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), lerp = (a, b, t) => a + (b - a) * t;

/** 10,000 dabs, two of them yellow */
export function crowd(L, t0 = 0.36) {
  const { px, pw, py, ph } = L, top = py + ph * 0.13, bot = py + ph + 20, x0 = L.x0, x1 = L.x1, xc = (x0 + x1) / 2, N = 10000, under = new Marks(3), m = new Marks(8), bowl = ph * 0.10;
  const yy = (v, x) => lerp(top, bot, v) - bowl * (1 - v * 0.8) * (((x - xc) / (x1 - x0) * 2) ** 2 - 0.4);
  for (let i = 0; i < 15; i++) { const v = (i + 0.4) / 15, a = x0 + 24 * under.r(), y0 = yy(v, a), y1 = yy(v, x1); under.put(a, y0, xc, 2 * yy(v, xc) - (y0 + y1) / 2, x1 + 40, y1, ph / 15 * 1.5, i % 3 ? C.ink : mix(C.ink, C.green, 0.45), { t: t0 + 0.012 * i, dt: 0.2, dry: 0.05 }); }
  const rows = (s) => { const out = []; let v = 0.02, n = 0; while (v < 1) { const z = s * lerp(0.42, 2.1, v ** 1.15); out.push([v, z]); n += Math.floor((x1 - x0) / (z * 1.02)); v += z * 0.84 / (bot - top); } return [out, n]; };
  let lo = 1, hi = 60; for (let i = 0; i < 40; i++) { const s = (lo + hi) / 2; rows(s)[1] >= N ? lo = s : hi = s; }
  const [R, total] = rows(lo); let drop = total - N; const pal = [C.navy, C.blue, C.green, C.deep, C.teal, C.sky, hex('#2D6E52'), hex('#3A2A5A'), C.wine, C.mint, C.pale], pw_ = [15, 14, 15, 15, 10, 7, 11, 9, 6, 2, 2], sum = pw_.reduce((a, b) => a + b), spots = [];
  const skin = ['#E0A06A', '#B9673F', '#7F3F2C', '#2A1A2C', '#5B2F2C'].map(hex), heads = new Marks(4); const mid = R.findIndex(([v]) => v > 0.56); let count = 0, two = [];
  R.forEach(([v, z], j) => { let n = Math.floor((x1 - x0) / (z * 1.02)); const k = Math.min(drop, j < 6 ? Math.ceil(drop / (6 - j)) : drop); n -= k; drop -= k; const at = j === mid ? Math.round(n * L.two) : -9;
    for (let i = 0; i < n; i++) { const xs = x0, x = xs + (i + 0.5 + (j % 2 ? 0.25 : -0.25) + (m.r() - 0.5) * 0.35) / n * (x1 - xs), y = yy(v, x) + (m.r() - 0.5) * z * 0.3; count++;
      if (i === at || i === at + 1) { two.push([x, y, z]); continue; }
      let u = m.r() * sum, c = 0; while ((u -= pw_[c]) > 0) c++; const t = t0 + 0.1 + 0.5 * v + 0.06 * (i / n), b = mix(pal[c], C.ink, 0.25 * m.r()), sk = skin[Math.floor(m.r() * 5)]; if (z > 6 * (L.phone ? 0.5 : 1)) heads.put(x, y - z * 0.52, x, y - z * 0.56, x + 0.1, y - z * 0.52, z * 0.5, sk, { kind: 2, dry: 0, t: t + 0.02, dt: 0.04, jit: 0.03 }); m.put(x - z * 0.1, y - z * 0.02, x, y - z * 0.06, x + z * 0.1, y + z * 0.12, z * 0.92, b, { kind: 2, dry: 0.02, t, dt: 0.05, jit: 0.04 }); } });
  // the two: same dabs, one colour nobody else has, on their feet with both arms up
  const y2 = new Marks(2), s2 = Math.max(1.8, 38 / two[0][2] * (L.phone ? 0.5 : 1)); two.forEach(([x, y, z], i) => { const q = z * s2, X = two[0][0] + (i ? q * 0.98 : -q * 0.98), t = t0 + 0.86 + i * 0.1; y2.put(X, y - q * 1.4, X, y, X, y + q * 1.1, q * 3.1, C.ink, { t: t - 0.04, dt: 0.06, dry: 0.12, kind: 2 }); y2.put(X, y - q * 0.55, X, y, X, y + q * 0.75, q * 0.98, C.yellow, { t, dt: 0.1, dry: 0, kind: 2, jit: 0 }); y2.put(X - q * 0.12, y - q * 1.02, X, y - q * 1.06, X + q * 0.12, y - q * 1.02, q * 0.6, C.yellow, { t: t + 0.05, dt: 0.06, dry: 0, kind: 2, jit: 0 }); for (const d of [-1, 1]) y2.put(X + d * q * 0.36, y - q * 0.35, X + d * q * 0.7, y - q * 0.7, X + d * q * 0.62, y - q * 1.5, q * 0.27, C.yellow, { t: t + 0.08, dt: 0.1, dry: 0, kind: 2, jit: 0 }); });
  m.a.push(...[]); const all = new Marks(1); all.a = m.a.concat(heads.a); return { under: under.done(), dabs: all.done(), two: y2.done(), count, at: two.map(([x, y]) => [x, y]) };
}

/** 70 lanes. One runner is through, the yellow one is right behind */
export function race(L, t0 = 0.36) {
  const { px, pw, py, ph, W } = L, yb = py + ph + 14, yt = py + ph * 0.05, bx0 = px + pw * 0.01, bx1 = px + pw * 0.99, tx0 = px + pw * 0.2, tx1 = px + pw * 0.86, n = 70, m = new Marks(5), X = (u, d) => lerp(lerp(bx0, bx1, u), lerp(tx0, tx1, u), d), Y = (d) => lerp(yb, yt, d), lw = (d) => lerp(bx1 - bx0, tx1 - tx0, d) / n;
  for (let i = 0; i < 26; i++) { const u = (i + 0.5) / 26; m.put(X(u, -0.02), Y(-0.02), X(u, 0.5), Y(0.5), X(u, 1.0 + 0.012 * Math.sin(i * 2.3)), Y(1.0 + 0.012 * Math.sin(i * 2.3)), (bx1 - bx0) / 26 * 1.5, mix(C.blue, C.navy, 0.34 + 0.16 * Math.sin(i * 1.7)), { t: t0 + 0.1 * m.r() + i * 0.004, dt: 0.22, dry: 0.08 }); }
  for (let i = 0; i <= n; i++) { const u = i / n; m.put(X(u, -0.02), Y(-0.02), X(u, 0.5), Y(0.5), X(u, 0.985), Y(0.985), Math.max(1.1, lw(0.3) * 0.1), mix(C.pale, C.cream, 0.5), { t: t0 + 0.2 + 0.1 * u, dt: 0.2, dry: 0.3 }); }
  for (let k = 0; k < 2; k++) m.put(X(-0.015, 0.885), Y(0.885 + k * 0.012), X(0.5, 0.885), Y(0.885 + k * 0.012), X(1.015, 0.885), Y(0.885 + k * 0.012), lw(0.9) * 0.75, C.cream, { t: t0 + 0.34 + k * 0.06, dt: 0.18, dry: 0.12 });
  const r = rng(21), run = [...Array(n).keys()].map((i) => ({ i, end: 0.10 + 0.60 * Math.pow(r(), 0.75), ph: r() * 6, c: [C.cream, C.pale, C.teal, C.pink, C.mint, C.sky][Math.floor(r() * 6)], w: r() }));
  Object.assign(run[27], { end: 0.94, first: true, c: C.cream }); Object.assign(run[40], { end: 0.83, second: true, c: C.yellow });
  const place = run.slice().sort((a, b) => b.end - a.end)[1]; if (!place.second) throw new Error('yellow must be second');
  const T0 = t0 + 0.6, D = 1.15, strokes = (t) => { const g = Math.min(1, Math.max(0, (t - T0) / D)), s = new Marks(9); for (const q of run) { const a = Math.max(0, g - q.w * 0.06), d = q.end * (1 - (1 - a) ** (q.second || q.first ? 2.2 : 1.7 + q.w)) - 0.02, u = (q.i + 0.5) / n, big = q.second ? 3.0 : q.first ? 2.2 : 1.75, w = lw(d) * big, x = X(u, d), y = Y(d), go = g < 1 ? Math.sin(t * 24 + q.ph) : Math.sin(q.ph), tail = q.second || q.first ? d + 0.02 : Math.min(d, 0.2 + q.w * 0.12);
      if (tail > 0.01) s.put(X(u, d - tail), Y(d - tail), X(u, d - tail / 2), Y(d - tail / 2), x, y + w, lw(d - tail / 2) * (q.second ? 1.0 : 0.5), q.c, { dt: 0, dry: q.second ? 0.05 : q.first ? 0.3 : 0.55, jit: 0 });
      for (const k of [-1, 1]) s.put(x + k * w * 0.2, y + w * 0.6, x + k * w * 0.25, y + w * 1.0, x + k * w * 0.2, y + w * (1.45 + 0.35 * go * k), w * 0.26, q.second ? C.woodD : C.ink, { dt: 0, dry: 0 });
      for (const k of [-1, 1]) s.put(x + k * w * 0.42, y - w * 0.3, x + k * w * 0.72, y - w * 0.02, x + k * w * 0.5, y - w * 0.3 * go * k - w * 0.1, w * 0.2, hex('#B9673F'), { dt: 0, dry: 0 });
      s.put(x, y - w * 0.45, x, y, x, y + w * 0.62, w * 0.82, q.c, { dt: 0, dry: 0, jit: 0 }); s.put(x - w * 0.05, y - w * 0.86, x, y - w * 0.9, x + w * 0.05, y - w * 0.86, w * 0.58, q.i % 3 ? C.ink : hex('#5B2F2C'), { dt: 0, dry: 0 }); }
    return s.done(false); };
  return { ground: m.done(), strokes, from: T0, to: T0 + D };
}

/** one stroke on the left, and the 500 it turns into */
export function fan(L, t0 = 0) {
  const { pw, ph } = L, r = rng(11), n = 500, bh = Math.min(ph * 0.25, pw * 0.13), bx0 = pw * 0.035 + bh * 0.3, bx1 = bx0 + pw * 0.2, yc = ph * 0.5, x0 = bx1 + pw * 0.045, x1 = pw + 20, cols = [C.cream, C.cream, C.navy, C.blue, C.yellow, C.mint, C.pink, C.cream, C.sky];
  // columns get taller to the right, so the field opens like a funnel; exactly 500 places
  const half = (x) => ph * lerp(0.13, 0.475, ((x - x0) / (x1 - x0)) ** 0.8), place = (g) => { const o = []; for (let x = x0 + g * 0.9; x < x1; x += g * 1.95) { const h = half(x), k = Math.max(1, Math.round(h * 2 / (g * 0.62))); for (let i = 0; i < k; i++) o.push([x + (i % 2 ? g * 0.42 : -g * 0.42), ((i + 0.5) / k * 2 - 1) * h]); } return o; };
  let lo = 4, hi = 200; for (let i = 0; i < 40; i++) { const g = (lo + hi) / 2; place(g).length >= n ? lo = g : hi = g; } const all = place(lo); while (all.length > n) all.splice(Math.floor(r() * all.length), 1);
  const g = lo, id = all.map(([x, y]) => ({ x, y: y + yc, a: y / ph * 0.62, c: cols[Math.floor(r() * cols.length)], j: r(), sx: lerp(bx0, bx1, r()), sy: yc + (r() - 0.5) * bh * 0.7, w: g * lerp(0.34, 0.46, r()), l: g * lerp(0.62, 0.8, r()) })), T0 = t0 + 0.26, D = 0.95, self = { from: t0, to: T0 + D, count: id.length, sway: 0 };
  self.strokes = (t) => { const s = new Marks(4), e0 = Math.min(1, Math.max(0, (t - t0) / 0.26)), e = 1 - (1 - e0) ** 2, q = Math.min(1, Math.max(0, (t - T0) / D)), out = [];
    if (q > 0) for (const p of id) { const d = (p.x - x0) / (x1 - x0), a = Math.min(1, Math.max(0, (q - d * 0.32 - p.j * 0.08) / 0.6)); if (!a) continue; const o = 1 - (1 - a) ** 3, x = lerp(p.sx, p.x, o), y = lerp(p.sy, p.y, o * o * (3 - 2 * o)) + self.sway * g * 1.6 * d * Math.sin(p.x * 0.012 + p.j * 2), an = p.a * o + self.sway * 0.5 * d, cx = Math.cos(an) * p.l, cy = Math.sin(an) * p.l; s.put(x - cx, y - cy, x, y + p.w * 0.08, x + cx, y + cy, p.w, mix(C.cream, p.c, Math.min(1, o * 1.4)), { dt: 0, dry: 0.12, jit: 0.03 }); }
    if (e > 0) for (let k = 0; k < 2; k++) s.put(bx0, yc + bh * 0.05, lerp(bx0, bx1, 0.5 * e), yc - bh * 0.06, lerp(bx0, bx1, e), yc + k * bh * 0.02, bh * (1 - k * 0.1), C.cream, { dt: 0, dry: k ? 0.34 : 0.03, jit: 0.012 });
    return s.done(false); };
  return self;
}

/** far away on the stage: the thing itself, on an easel, painted over. bx = the covered canvas, floor = where the crowd starts */
export function stage(b, floor, t0) {
  const m = new Marks(14), { x, y, w, h } = b, cx = x + w / 2, l = Math.max(4, w * 0.026), glow = ['#B4343C', '#D85A3C', '#EFA03A', '#F6C232'].map(hex);
  for (let k = 0; k < 4; k++) for (let i = 0; i < 9 - k; i++) { const u = (i + 0.5) / (9 - k) - 0.5, W = w * (1.7 - k * 0.17); m.line(cx + u * W, floor + h * 0.12, cx + u * W * 0.97, y - h * (0.36 - k * 0.09) + h * 0.55 * Math.abs(u) ** 1.6, w * 0.24, glow[k], { t: t0 + k * 0.06 + 0.008 * i, dt: 0.16, dry: 0.16 }); }
  for (const s of [-1, 1]) m.line(cx + s * w * 0.2, y + h * 0.5, cx + s * w * 0.33, floor + h * 0.14, l * 1.5, C.woodD, { t: t0 + 0.26, dt: 0.1, dry: 0.04 }); m.line(cx - w * 0.1, y - h * 0.09, cx + w * 0.1, y - h * 0.09, l * 1.8, C.woodD, { t: t0 + 0.26, dt: 0.1, dry: 0.04 });
  m.fill([[x - l, y - l], [x + w + l, y - l], [x + w + l, y + h + l], [x - l, y + h + l]], 0, h * 0.2, C.cream, { t: t0 + 0.3, span: 0.08, dt: 0.12, dry: 0 }); m.line(x - w * 0.1, y + h * 1.06, x + w * 1.1, y + h * 1.06, l * 2, C.wood, { t: t0 + 0.42, dt: 0.12, dry: 0.04 });
  const X = x - w * 0.24, q = h * 0.27, Y = floor - q * 1.1; m.line(X, Y - q * 0.2, X, Y + q * 1.8, q * 0.8, C.ink, { t: t0 + 0.46, dt: 0.1, dry: 0 }); m.line(X + q * 0.2, Y, X + q * 1.0, Y - q * 0.75, q * 0.26, C.ink, { t: t0 + 0.5, dt: 0.1, dry: 0 }); m.line(X, Y - q * 0.95, X + 0.5, Y - q * 1.0, q * 0.56, hex('#5B2F2C'), { t: t0 + 0.5, dt: 0.05, dry: 0 });
  return m.done();
}

/** one coat over the canvas on the stage */
export function patch(w, h, c, t0) { const m = new Marks(Math.round(t0 * 1000) % 97 + 3), n = 4, b = h / n * 1.42; for (let i = 0; i < n; i++) { const y = h * (i + 0.5) / n, L = i % 2 === 0, a = -b * (0.1 - 0.2 * m.r()), e = w + b * (0.1 - 0.2 * m.r()); m.put(L ? a : e, y + h * 0.02, w / 2, y - h * 0.03 + h * 0.05 * m.r(), L ? e : a, y - h * 0.01, b, c, { t: t0 + i * 0.09, dt: 0.22, dry: 0.03, jit: 0.018 }); } return m.done(); }

/** a laptop; the screen itself is real html */
export function laptop(L, S, t0 = 0.36) {
  const m = new Marks(12), { x, y, w, h } = S, b = w * 0.028, X0 = x - b, X1 = x + w + b, Y0 = y - b * 1.3, Y1 = y + h + b * 1.2, cy = Y1 + w * 0.012, d = Math.min(w * 0.17, L.py + L.ph - cy - 6), o = { dry: 0.02 };
  m.fill([[X0 - w * 0.12, cy + d * 0.82], [X1 + w * 0.12, cy + d * 0.82], [X1 + w * 0.17, cy + d * 1.35], [X0 - w * 0.15, cy + d * 1.35]], 0.01, d * 0.3, hex('#123B26'), { t: t0, span: 0.1, dry: 0.2 });
  m.fill([[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]], 0, b * 2.4, C.ink, { ...o, t: t0 + 0.05, span: 0.2, dt: 0.18 }); for (const [a, c, e, f] of [[X0, Y0, X1, Y0], [X0, Y1, X1, Y1], [X0, Y0, X0, Y1], [X1, Y0, X1, Y1]]) m.line(a, c, e, f, b * 1.1, C.ink, { t: t0 + 0.24, dt: 0.14, dry: 0 });
  m.line(X0 + b, Y0 - b * 0.35, X1 - b * 2, Y0 - b * 0.35, b * 0.34, hex('#5B6C9A'), { t: t0 + 0.42, dt: 0.16, dry: 0.4 });
  const k = w * 0.055, p = (u, v) => [lerp(X0 - k * v, X1 + k * v, u), cy + d * v]; m.fill([p(0, 0), p(1, 0), p(1, 1), p(0, 1)], 0, d * 0.22, C.mint, { t: t0 + 0.18, span: 0.12, dry: 0.03, shade: (i) => mix(hex('#D8E2D2'), hex('#8FB0A6'), i) });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) { const v = 0.1 + r * 0.125, a = p(0.07 + i * 0.0618, v), c = p(0.07 + i * 0.0618 + 0.047, v); m.line(a[0], a[1], c[0], c[1], d * 0.092, C.ink, { t: t0 + 0.3 + 0.012 * i + 0.03 * r, dt: 0.06, dry: 0.04 }); }
  const f = p(0.36, 0.78), g = p(0.64, 0.78); m.line(f[0], f[1], g[0], g[1], d * 0.24, hex('#A9C6BA'), { t: t0 + 0.46, dt: 0.12, dry: 0.06 }); const e = p(0, 1), q = p(1, 1); m.line(e[0], e[1] + d * 0.02, q[0], q[1] + d * 0.02, d * 0.09, hex('#5E8078'), { t: t0 + 0.48, dt: 0.16, dry: 0.05 });
  return m.done();
}
