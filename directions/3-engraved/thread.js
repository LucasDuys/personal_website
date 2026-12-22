// The thread: seven rules that leave the first plate, run through the page round every picture, and end in the last plate.
// A route is a list of corners (straight runs, right angles); each rule keeps its own distance d from it, so they never cross.
const n = ([ax, ay], [bx, by]) => { const l = Math.hypot(bx - ax, by - ay) || 1; return [(by - ay) / l, -(bx - ax) / l]; }; // the side a rule with d > 0 lies on
export function route(pts, d, r0, step) {
  const P = pts.map((p, i) => { const a = i ? n(pts[i - 1], p) : n(p, pts[i + 1]), b = i < pts.length - 1 ? n(p, pts[i + 1]) : null, same = b && Math.abs(a[0] * b[0] + a[1] * b[1]) > 0.5; return [p[0] + (a[0] + (b && !same ? b[0] : 0)) * d, p[1] + (a[1] + (b && !same ? b[1] : 0)) * d, a, b]; }), out = [];
  const line = (x0, y0, x1, y1) => { const k = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step)); for (let i = 0; i < k; i++) out.push([x0 + (x1 - x0) * i / k, y0 + (y1 - y0) * i / k]); };
  let [x, y] = P[0]; for (let i = 1; i < P.length; i++) {
    const [qx, qy, a, b] = P[i]; if (!b || Math.abs(a[0] * b[0] + a[1] * b[1]) > 0.5) { line(x, y, qx, qy); x = qx; y = qy; continue; }
    const din = [-a[1], a[0]], dout = [-b[1], b[0]], inner = dout[0] * a[0] + dout[1] * a[1] > 0, room = Math.min(Math.hypot(qx - x, qy - y), Math.hypot(P[i + 1][0] - qx, P[i + 1][1] - qy) / (P[i + 1][3] ? 2 : 1)), r = Math.max(2, Math.min(room, inner ? r0 - d : r0 + d)), sx = qx - din[0] * r, sy = qy - din[1] * r; line(x, y, sx, sy);
    const cx = sx + dout[0] * r, cy = sy + dout[1] * r; for (let k = 0; k < 12; k++) { const t = k / 12 * Math.PI / 2; out.push([cx - dout[0] * r * Math.cos(t) + din[0] * r * Math.sin(t), cy - dout[1] * r * Math.cos(t) + din[1] * r * Math.sin(t)]); } x = qx + dout[0] * r; y = qy + dout[1] * r;
  } out.push([x, y]); return out;
}
// round a circle: straight down, a small bend, along the circle, a small bend, straight on. Every rule keeps its distance.
export const across = (pts, [cx, cy, R], y0, d) => part(pts.map(([x, y]) => [y, x]), [cy, cx, R], y0, -d).map(([y, x]) => [x, y]); // the same for a thread that runs from left to right
export function part(pts, [cx, cy, R], x0, d) {
  const s = d <= 0 ? -1 : 1, k = Math.abs(d), f = R * 0.28, yf = Math.sqrt((R + f) ** 2 - f * f), yt = yf * (R + k) / (R + f), near = ([x, y]) => Math.abs(x - x0 - d) < 1 && Math.abs(y - cy) < yf + 20; return pts.flatMap((p, i) => { const q = pts[i + 1]; return q && near(p) && near(q) ? [0, 1, 2, 3, 4].map((j) => [p[0] + (q[0] - p[0]) * j / 5, p[1] + (q[1] - p[1]) * j / 5]) : [p]; }).map(([x, y]) => { const Y = Math.abs(y - cy); if (Math.abs(x - x0 - d) > 1 || Y > yf) return [x, y]; return [x0 + s * (Y < yt ? Math.sqrt((R + k) ** 2 - Y * Y) : f - Math.sqrt(Math.max(0, (f - k) ** 2 - (yf - Y) ** 2))), y]; });
}
// ribbons for the graphics card: x, y, normal, side, length so far. Rules that go the longer way round run faster, so all arrive together at the anchors.
export function ribbons(lines, anchors, main) {
  const v = [], len = lines.map((L) => { let s = 0; return L.map((p, i) => i ? s += Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0); }), hits = lines.map((L, j) => [0, ...anchors.map((f) => { const i = L.findIndex(f); return i < 0 ? null : len[j][i]; })]);
  for (const [j, L] of lines.entries()) { const from = hits[j], to = hits[main], even = (s) => { let k = 0; while (k + 1 < from.length && from[k + 1] !== null && s >= from[k + 1]) k++; const more = from[k + 1] ?? null; return more === null ? to[k] + s - from[k] : to[k] + (s - from[k]) / (more - from[k]) * (to[k + 1] - to[k]); };
    for (let i = 0; i < L.length; i++) { const p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l, s = even(len[j][i]), a = [L[i][0], L[i][1], nx, ny, -1, s], b = [L[i][0], L[i][1], nx, ny, 1, s]; if (!i && v.length) v.push(...v.slice(-6), ...a); v.push(...a, ...b); } }
  return new Float32Array(v);
}
// self-check: node thread.js
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('thread.js')) { const a = route([[0, 0], [0, 100], [100, 100]], 5, 20, 10), b = route([[0, 0], [0, 100], [100, 100]], -5, 20, 10), far = (p, L) => Math.min(...L.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))); console.assert(a[0][0] === 5 && b[0][0] === -5, 'offset side'); console.assert(a.at(-1)[1] === 95 && b.at(-1)[1] === 105, 'offset after the turn'); console.assert(a.every((p) => far(p, b) > 8), 'rules keep their distance'); const c = part([[5, -10], [5, 0]], [0, 0, 50], 0, 5); console.assert(c.at(-1)[0] > 50 && c.at(-1)[0] < 60, 'parts round the circle'); console.log('ok'); }
