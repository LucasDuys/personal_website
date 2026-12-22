// The one camera shot. s is the scroll position in screens. Every key: s, eye, target, field of view (portrait screens have their own eye and field of view).
import { THREE, V3, clamp } from './core.js';
export const EYE = V3(-12, 5.2, -22); // the only place from which the talk photo is a photo
export const MARK = { now: 0, two: 2.05, seventy: 3.75, x500: 5.35, talk: 6.93, recall: 8.45, recall2: 9.75, work: 11.0, contact: 12.75 }; export const END = 12.75;
const K = [
  // over his shoulder, then up past it
  [0.00, [-0.36, 2.74, 1.22], [-0.62, 3.42, -8.0], 35, [-0.22, 3.06, 1.62], [-0.10, 3.60, -8], 50],
  [0.45, [-0.66, 2.92, 0.98], [-1.10, 3.95, -8.0], 35, [-0.50, 3.16, 1.10], [-0.6, 4.0, -8], 50],
  [0.90, [-0.60, 4.05, -0.90], [-0.30, 5.90, -20], 36, 0, 0, 52],
  [1.35, [2.60, 8.60, -13.0], [-1.0, 8.4, -60], 36, [2.6, 8.6, -13], [-3, 8.0, -60], 54],
  // two lights left
  [1.85, [4.60, 13.2, -31.0], [-10.5, 8.6, -112], 28, 0, [-9.0, 9.5, -112], 40],
  [2.35, [1.50, 12.4, -41.0], [-11.0, 7.6, -112], 26, 0, [-8.6, 9.2, -112], 37],
  // down over the seventy, round the second highest
  [2.85, [-4.5, 11.2, -47.0], [-10.5, 2.6, -82], 34, 0, [-8, 2.6, -82], 48],
  [3.35, [-3.2, 9.00, -60.0], [-4.6, 5.4, -84], 36, 0, [-3, 6.4, -84], 52],
  [3.80, [5.20, 7.40, -71.0], [-5.2, 6.6, -83], 36, [6.4, 7.4, -68], [-1.6, 5.8, -82], 54],
  [4.25, [9.60, 6.30, -86.0], [-3.6, 5.6, -76], 37, [11.5, 6.3, -87], [-1.8, 4.6, -78], 54],
  [4.65, [4.20, 5.20, -94.0], [-0.6, 4.4, -66], 38, 0, 0, 54],
  // along the runway
  [5.05, [1.60, 3.90, -80.0], [0.10, 2.3, -52], 39, 0, [0.1, 3.0, -52], 56],
  [5.55, [0.40, 4.10, -61.0], [0.00, 2.7, -32], 39, 0, [0, 3.6, -32], 56],
  [6.05, [-0.6, 4.70, -44.0], [0.00, 5.2, -8], 38, 0, [0, 5.6, -8], 56],
  // swing until the pieces are one picture
  [6.50, [-6.4, 5.00, -30.0], [-1.0, 7.8, 2], 36, 0, 0, 60],
  [6.93, [EYE.x, EYE.y, EYE.z], [-1.0, 8.2, 4], 33, [EYE.x, EYE.y, EYE.z], [-1, 8.2, 4], 64],
  [7.30, [-8.6, 6.20, -14.0], [1.60, 8.9, 10], 34, 0, 0, 60],
  [7.75, [1.80, 8.80, 1.50], [8.00, 10.2, 34], 35, 0, [9.0, 10.2, 34], 50],
  // into the screen, along it
  [8.30, [9.60, 10.4, 12.2], [10.0, 10.4, 34], 35, [10.2, 10.6, 9.5], [10.2, 10.4, 34], 38],
  [9.00, [9.90, 10.4, 13.2], [9.80, 10.4, 34], 35, [10.2, 10.5, 10.2], [10.2, 10.4, 34], 38],
  [9.62, [-9.6, 10.4, 13.2], [-9.8, 10.4, 34], 35, [-10.2, 10.5, 10.2], [-10.2, 10.4, 34], 38],
  [10.2, [-9.9, 10.3, 12.4], [-9.6, 10.2, 34], 35, [-10.2, 10.5, 9.6], [-10.0, 10.3, 34], 38],
  // back and down: the folders come up out of the stage
  [10.8, [-1.6, 5.80, 1.20], [-0.3, 4.4, 26], 35, 0, 0, 60],
  [11.4, [0.60, 5.00, 2.20], [0.10, 4.1, 26], 35, 0, 0, 60],
  // round to the hall
  [11.95, [3.40, 4.00, 6.20], [16.0, 5.0, 8.0], 40, 0, 0, 60],
  [12.40, [0.50, 3.05, 3.10], [-3.0, 4.2, -9], 37, 0, 0, 54],
  [12.75, [-0.36, 2.86, 1.52], [-0.60, 3.35, -8], 35, [-0.05, 2.80, 1.9], [-0.05, 3.2, -8], 46],
];
const DIM = 7; let keys = [];
export function frame(portrait) {
  keys = K.map(([s, p, l, f, p2, l2, f2]) => ({ s, v: [...(portrait && p2 ? p2 : p), ...(portrait && l2 ? l2 : l), portrait ? f2 : f] }));
  keys.forEach((k, i) => { const a = keys[Math.max(0, i - 1)], b = keys[Math.min(keys.length - 1, i + 1)]; k.m = k.v.map((x, d) => { if (a === k || b === k) return (b.v[d] - a.v[d]) / (b.s - a.s) * 0.5; const l = (x - a.v[d]) / (k.s - a.s), r = (b.v[d] - x) / (b.s - k.s), w = (k.s - a.s) / (b.s - a.s); return (l * (1 - w) + r * w); }); });
}
export function sample(s, o) {
  s = clamp(s, 0, END); let i = 0; while (i < keys.length - 2 && keys[i + 1].s < s) i++; const a = keys[i], b = keys[i + 1], h = b.s - a.s, t = (s - a.s) / h, t2 = t * t, t3 = t2 * t;
  for (let d = 0; d < DIM; d++) o[d] = (2 * t3 - 3 * t2 + 1) * a.v[d] + (t3 - 2 * t2 + t) * h * a.m[d] + (-2 * t3 + 3 * t2) * b.v[d] + (t3 - t2) * h * b.m[d]; return o;
}
const A = new Array(DIM), B = new Array(DIM), C = new Array(DIM), X = V3(), Y = V3(), Z = V3(), UP = V3(0, 1, 0), P = V3(), L = V3();
const yaw = (v) => Math.atan2(v[3] - v[0], v[5] - v[2]);
export function fly(cam, s, t, px, py, hold) {
  sample(s, A); sample(s - 0.12, B); sample(s + 0.12, C); let r = yaw(C) - yaw(B); if (r > Math.PI) r -= 6.2832; if (r < -Math.PI) r += 6.2832;
  P.set(A[0], A[1], A[2]); L.set(A[3], A[4], A[5]); Z.subVectors(L, P); const dist = Z.length(); Z.divideScalar(dist); X.crossVectors(Z, UP).normalize(); Y.crossVectors(X, Z);
  // the pointer leans the camera round what it looks at; near him that is a few centimetres
  const near = clamp(P.distanceTo(HIM) / 9, 0.13, 1) * hold; P.addScaledVector(X, px * near * 0.95).addScaledVector(Y, -py * near * 0.42);
  const w = clamp(P.distanceTo(HIM) / 40, 0.012, 0.35) * hold; P.addScaledVector(X, Math.sin(t * 0.31) * w * 0.5).addScaledVector(Y, Math.sin(t * 0.43 + 1) * w * 0.35);
  cam.position.copy(P); cam.up.set(0, 1, 0); cam.lookAt(L); cam.rotateZ(clamp(r * 0.10, -0.09, 0.09)); if (cam.fov !== A[6]) { cam.fov = A[6]; } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
const HIM = V3(0, 2.8, 0);
