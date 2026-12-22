// Nine shots on one axis: into the hall and back out. A shot rests while you scroll through it; between two shots the camera takes a short, direct move.
import { THREE, V3, clamp } from './core.js';
// rest from, rest to (in screens), then eye, target, field of view at the start of the rest, and how far the eye drifts during it. m: portrait screens
export const SHOTS = [
  { id: 'now',     a: 0.00, b: 0.55, eye: [-1.20, 2.25, 4.85], to: [-1.20, 2.2, -10], fov: 30, drift: [0.06, 0.005, -0.12], m: { eye: [-0.34, 2.25, 5.6], to: [-0.34, 2.05, -10], fov: 34 } },
  { id: 'two',     a: 0.88, b: 1.58, eye: [0.0, 9.6, -20], to: [0.6, 3.4, -100], fov: 30, drift: [0.3, 0.1, -2.2], m: { eye: [6, 9.6, -30], to: [10.2, 2.4, -108], fov: 40 } },
  { id: 'seventy', a: 1.90, b: 2.62, eye: [-0.8, 6.2, -23.4], to: [-0.4, 1.80, -58], fov: 30, drift: [0.8, 0, -0.5], m: { eye: [-0.6, 7.4, -20], to: [-0.4, -1.2, -58], fov: 45 } },
  { id: 'x500',    a: 2.94, b: 3.62, eye: [3.0, 8.4, -19.5], to: [1.4, 3.2, -58], fov: 30, drift: [-0.7, -0.1, -0.3], m: { eye: [2, 8.4, -14], to: [1.4, -1.0, -58], fov: 50 } },
  { id: 'talk',    a: 3.94, b: 4.62, eye: [0.0, 6.2, -28], to: [0.0, 4.4, -58], fov: 30, drift: [0, 0, 0], m: { eye: [0, 6.2, -28], to: [5.7, 1.2, -58], fov: 56 } },
  { id: 'recall',  a: 4.96, b: 5.72, eye: [-14.5, 9.0, -45], to: [-14.5, 9.0, -80], fov: 30, drift: [0.25, 0, -0.5], m: { eye: [-14.5, 9, -48], to: [-14.5, 9, -80], fov: 34 } },
  { id: 'recall2', a: 6.02, b: 6.74, eye: [14.5, 9.0, -45], to: [14.5, 9.0, -80], fov: 30, drift: [0.25, 0, -0.5], m: { eye: [14.5, 9, -48], to: [14.5, 9, -80], fov: 34 } },
  { id: 'work',    a: 7.06, b: 7.80, eye: [0.0, 3.4, -39], to: [0.0, 1.62, -62], fov: 30, drift: [0.2, 0, -0.25], m: { eye: [0, 4.4, -38], to: [0, 1.6, -62], fov: 47 } },
  { id: 'contact', a: 8.12, b: 8.50, eye: [-1.20, 2.25, 4.85], to: [-1.20, 2.2, -10], fov: 30, drift: [0.04, 0.005, -0.08], m: { eye: [-0.34, 2.25, 5.6], to: [-0.34, 2.05, -10], fov: 34 } },
];
export const END = 8.5, EYE = V3(...SHOTS[4].eye);
let P = false;
// the edge of the stage has to run right under the headline, on every screen: that sets how far the first and the last shot look up or down
export const LEDGE = -2.8; export function frame(portrait, base) { P = portrait; for (const s of [SHOTS[0], SHOTS[8]]) { const v = P ? s.m : s, edge = -Math.atan((v.eye[1] - 1.2) / (v.eye[2] - LEDGE)), off = Math.atan((0.5 - base) * 2 * Math.tan(v.fov * Math.PI / 360)); v.to[1] = v.eye[1] + Math.tan(edge - off) * (v.eye[2] - v.to[2]); } }
const smooth = (t) => t * t * t * (t * (6 * t - 15) + 10);
const pose = (i, d, o) => { const s = SHOTS[i], v = P ? s.m : s; for (let k = 0; k < 3; k++) { o[k] = v.eye[k] + s.drift[k] * d; o[k + 3] = v.to[k] + s.drift[k] * d * 0.3; } o[6] = v.fov; return o; };
// which shot, how far into the move to the next one (0 to 1, eased), how far through the rest
export function where(s) { let i = 0; while (i < SHOTS.length - 1 && s >= SHOTS[i + 1].a) i++; const c = SHOTS[i], n = SHOTS[i + 1]; const raw = n && s > c.b ? clamp((s - c.b) / (n.a - c.b)) : 0; return { i, raw, k: smooth(raw), d: clamp((s - c.a) / (c.b - c.a)) }; }
// left in the middle of a move, the hall settles on the nearest shot
export const settle = (s) => { const w = where(s); return w.raw === 0 ? s : w.raw < 0.5 ? SHOTS[w.i].b : SHOTS[w.i + 1].a; };
const A = [], B = [], C = [], E = V3(), L = V3(), X = V3(), Y = V3(), Z = V3(), UP = V3(0, 1, 0);
export function fly(cam, w, t, px, py) {
  pose(w.i, w.d, A); if (w.raw > 0) { pose(w.i, 1, A); pose(w.i + 1, 0, B); for (let k = 0; k < 7; k++) C[k] = A[k] + (B[k] - A[k]) * w.k; } else for (let k = 0; k < 7; k++) C[k] = A[k];
  E.set(C[0], C[1], C[2]); L.set(C[3], C[4], C[5]); Z.subVectors(L, E).normalize(); X.crossVectors(Z, UP).normalize(); Y.crossVectors(X, Z);
  const near = w.i === 0 || w.i === 8 ? 0.10 : w.i === 5 || w.i === 6 ? 0.25 : 0.7; E.addScaledVector(X, px * near).addScaledVector(Y, -py * near * 0.4);
  if (w.i === 0) E.addScaledVector(X, Math.sin(t * 0.31) * 0.012).addScaledVector(Y, Math.sin(t * 0.43) * 0.006); // a hand holding the camera
  cam.position.copy(E); cam.up.copy(UP); cam.lookAt(L); cam.fov = C[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
