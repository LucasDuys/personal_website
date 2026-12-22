import { makeGL, image, halves } from './gl.js'; import * as S from './shaders.js';
// One plate behind everything. T is how far the visitor is, in screens. Everything here is drawn from T, the light and the finger.
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255), C = { ox: hex('#2A0203'), navy: hex('#01101F'), ultra: hex('#14107A'), sage: hex('#B9C4B6'), bone: hex('#ECE8DF'), seal: hex('#D6301F'), mid: hex('#51606C') };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (T, a, b) => clamp((T - a) / (b - a)), io = (x) => x * x * (3 - 2 * x), io3 = (x) => x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, out = (x) => 1 - (1 - x) ** 4, mix = (a, b, k) => a + (b - a) * k;
// three grounds: oxblood for his story, sage for Recall, navy for work and contact
const GROUNDS = [[4.5, 4.78, C.ox, C.sage], [6.52, 6.8, C.sage, C.navy]];

function reliefMap(G) { // the figure 2 between two branches, rounded like a struck coin
  const n = 640, c = new OffscreenCanvas(n, n), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `500 ${n * 0.66}px "Noto Serif Display"`; x.fillText('2', n * 0.5, n * 0.735);
  for (const side of [-1, 1]) { x.lineWidth = n * 0.008; x.strokeStyle = '#fff'; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = Math.PI / 2 - side * (0.10 + i / 40 * 2.12), r = n * 0.408; x[i ? 'lineTo' : 'moveTo'](n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r); } x.stroke();
    for (let i = 0; i < 12; i++) for (const io of [-1, 1]) { const a = Math.PI / 2 - side * (0.24 + i * 0.168), r = n * (0.408 + io * 0.032), k = 1 - i * 0.03; x.save(); x.translate(n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r); x.rotate(a - side * (Math.PI / 2 + io * side * -0.5 * side)); x.beginPath(); x.ellipse(0, 0, n * 0.044 * k, n * 0.0145 * k, 0, 0, 7); x.fill(); x.restore(); } }
  const d = x.getImageData(0, 0, n, n).data, h = new Float32Array(n * n), R = 13; // rounded bevel by a running distance (two passes, chamfer)
  for (let i = 0; i < n * n; i++) h[i] = d[i * 4 + 3] > 127 ? 1e3 : 0; const D = [[1, 1], [n, 1], [n + 1, 1.414], [n - 1, 1.414]]; for (let i = n + 1; i < n * n; i++) for (const [o, w] of D) h[i] = Math.min(h[i], h[i - o] + w); for (let i = n * n - n - 2; i >= 0; i--) for (const [o, w] of D) h[i] = Math.min(h[i], h[i + o] + w);
  for (let i = 0; i < n * n; i++) { const q = Math.min(1, h[i] / R); h[i] = Math.sqrt(1 - (1 - q) ** 2); } const gl = G.gl, t = new Float32Array(n * n); for (let y = 1; y < n - 1; y++) for (let X = 1; X < n - 1; X++) { const i = y * n + X; t[i] = (h[i] * 4 + (h[i - 1] + h[i + 1] + h[i - n] + h[i + n]) * 2 + h[i - n - 1] + h[i - n + 1] + h[i + n - 1] + h[i + n + 1]) / 16; }
  return G.texture(t, { w: n, h: n, internal: gl.R16F, format: gl.RED, type: gl.FLOAT });
}
function glyphMap(G, w, h, draw) { const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = '#fff'; draw(x, w, h); return G.texture(c, { internal: G.gl.R8, format: G.gl.RED }); }

const LOOK = { back: { up: -19, fold: 9, photo: 0.22, back: 0.45, expo: 1.14 }, talk: { up: -13, fold: 1.5, photo: 0.93, back: 0.8, expo: 1 }, portrait: { up: -14, fold: 2, photo: 0.8, back: 0.4, expo: 1 } };
export async function createStage(canvas) {
  const G = makeGL(canvas); if (!G) return null; const { gl, view } = G, A = 'assets/', P = '../_shared/photos/';
  const run = { engrave: G.program(S.ENGRAVE), wave: G.program(S.WAVE), ground: G.program(S.GROUND), rose: G.program(S.GUILLOCHE, S.GUILLOCHE_V), marks: G.program(S.MARKS), medal: G.program(S.MEDAL), fan: G.program(S.FAN), print: G.program(S.PRINT), key: G.program(S.KEY) };
  const meta = await (await fetch(A + 'plates.json')).json(), plate = async (n) => { const m = meta[n], [tone, edge, hair, form] = await Promise.all([image(G, `${A}${n}-tone.webp`), image(G, `${A}${n}-sdf.webp`), image(G, `${A}${n}-hair.webp`, { mip: true }), halves(G, `${A}${n}.bin`, m.wl, m.hl)]); return { tone, edge, hair, form, m }; };
  const plates = { back: await plate('back') }, photos = {}; const photo = (n) => photos[n] ??= image(G, P + n + '.webp', { rgb: true, mip: true });
  const later = Promise.all([plate('talk').then((p) => { plates.talk = p; }), plate('portrait').then((p) => { plates.portrait = p; }), Promise.resolve()]);
  await document.fonts.load('500 40px "Noto Serif Display"', '2'); await document.fonts.load('600 40px "Hanken Grotesk"', 'option'); const relief = reliefMap(G);
  const keyFont = (s) => `600 ${s}px "Hanken Grotesk"`, optT = glyphMap(G, 380, 380, (x, w) => { x.lineWidth = 15; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(w * 0.27, w * 0.27); x.lineTo(w * 0.41, w * 0.27); x.lineTo(w * 0.60, w * 0.56); x.lineTo(w * 0.73, w * 0.56); x.moveTo(w * 0.56, w * 0.27); x.lineTo(w * 0.73, w * 0.27); x.stroke(); x.font = keyFont(60); x.textAlign = 'center'; x.fillText('option', w / 2, w * 0.80); });
  const tabT = glyphMap(G, 620, 380, (x, w, h) => { x.lineWidth = 15; x.beginPath(); x.moveTo(w * 0.36, h * 0.40); x.lineTo(w * 0.60, h * 0.40); x.moveTo(w * 0.545, h * 0.27); x.lineTo(w * 0.61, h * 0.40); x.lineTo(w * 0.545, h * 0.53); x.moveTo(w * 0.645, h * 0.25); x.lineTo(w * 0.645, h * 0.55); x.stroke(); x.font = keyFont(60); x.textAlign = 'center'; x.fillText('tab', w / 2, h * 0.80); });
  let waves = null, L = null;

  function resize(w, h, dpr) {
    const d = Math.min(dpr, 2, Math.sqrt(6e6 / (w * h))); Object.assign(view, { w, h, d: Math.round(w * d) / w }); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    if (waves) waves.forEach((t) => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }); const k = Math.max(w, h) / 300; waves = [G.target(Math.round(w / k), Math.round(h / k)), G.target(Math.round(w / k), Math.round(h / k))];
    const tall = w / h < 0.9, u = tall ? Math.min(w / 390, h / 780) : Math.min(w / 2560, h / 1440);
    const fig = (n, H, cx, dy = 0) => { const m = meta[n], W = H * m.w / m.h; return [cx - W / 2, h - H + dy, W, H]; };
    const left = tall ? -w : 1215 * u, cx = tall ? w * 0.5 : (left + w - 70 * u) / 2, cy = tall ? h * 0.675 : h * 0.5 + 48 * u, sh = tall ? [cx - 166 * u, cy - 232 * u, 332 * u, 464 * u] : [cx - 555 * u, cy - 572 * u, 1110 * u, 1144 * u], pad = tall ? 14 * u : 56 * u;
    L = { tall, u, su: tall ? u * 1.7 : u, left, cx, cy, back: fig('back', h * (tall ? 0.665 : 0.955), cx + (tall ? 0 : 20 * u)), talk: fig('talk', h * (tall ? 0.86 : 1.26), cx - (tall ? 0 : 10) * u, h * (tall ? 0.18 : 0.33)), portrait: fig('portrait', h * (tall ? 0.72 : 1.2), cx + (tall ? 0 : 60 * u), h * (tall ? 0.10 : 0.275)),
      keep: tall ? [-w * 2, w * 0.1, w * 3, w * 0.1] : [left, 330 * u, w * 2, w * 0.1], top: tall ? h * 0.30 : -h, grid: tall ? [80, 125] : [100, 100], pick: tall ? [44, 52] : [57, 40], medal: tall ? Math.min(w * 0.42, h * 0.28) : 560 * u, sheet: sh, area: [sh[0] + pad, sh[1] + pad, sh[2] - pad * 2, sh[3] - pad * 2], fan: tall ? [0, w, 0.52] : [left + 30 * u, w, 1136 / 1440 * u * 1440 / h] };
  }
  const blend = (on) => { if (on) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND); };

  function render(s) { // s: T, time, rise0, drawn, open, strike, lamp, the finger (from, to, force), keys
    const { T } = s, { w, h, d } = view, wv = { wave: waves[0].tex, veil: 1 }, u = L.u;
    if (s.waving) { blend(false); for (let i = 0; i < s.steps; i++) { const [a, b] = waves; gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); run.wave({ prev: a.tex, a: [s.from[0], h - s.from[1]], b: [s.to[0], h - s.to[1]], force: s.force / s.steps, damp: 0.985, wave: a.tex, veil: 1 }); waves.reverse(); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); wv.wave = waves[0].tex; }
    gl.viewport(0, 0, canvas.width, canvas.height); blend(false);
    const engrave = (n, o) => { const p = plates[n], b = L[n]; run.engrave({ ...wv, tone: p.tone, edge: p.edge, form: p.form, hair: p.hair, box: b, crop: p.m.crop, lamp: s.lamp, focus: [b[0] + b[2] / 2, b[1] + b[3] * 0.4], paper: 0, rows: 280, flat0: 0.27, flat1: 0, keep: L.keep, top: L.top, hf: { back: 74, talk: 74, portrait: 82 }[n], ...LOOK[n], ...o }); };

    if (T < 1.56 && plates.talk) { // 1. straight rules, him from behind, straight again, him talking
      const a = s.rise0 * (1 - io(seg(T, 0.46, 0.62))), b = io(seg(T, 0.62, 0.82)) * (1 - io(seg(T, 1.2, 1.36))), k = L.keep; engrave(T < 0.62 ? 'back' : 'talk', { A: C.ox, B: C.bone, rise: T < 0.62 ? a : b, flat0: 0.27 * s.drawn * (1 - seg(T, 1.44, 1.54)), glow: 0.8, keep: L.tall ? k : [mix(-600 * u, k[0], io(s.open)), k[1], k[2], k[3]] });
    } else if (T > 7.68 && plates.portrait) engrave('portrait', { A: C.navy, B: C.bone, rise: seg(s.face, 0.12, 1), flat0: 0.27 * io(seg(s.face, 0, 0.2)), glow: 0.8 * io(seg(s.face, 0, 0.3)) });
    else {
      let A = C.ox, B = C.ox, q = 0; for (const x of GROUNDS) if (T >= x[0]) { [, , A, B] = x; q = seg(T, x[0], x[1]); } run.ground({ ...wv, A, B, q, rows: 120, down: 0 });
      blend(true); if (T > 1.5 && T < 6.6 && !(T > 3.4 && T < 4.6)) { const c = q > 0.5 ? B : A, light = c[1] > 0.5, ink = [...(light ? C.navy : C.bone), light ? 0.2 : 0.17], open = T < 4 ? Math.min(io(seg(T, 1.5, 1.75)), 1 - io(seg(T, 3.2, 3.4))) : Math.min(io(seg(T, 4.62, 4.8)), 1 - io(seg(T, 6.4, 6.6))); // the rosette stands behind the object only
        for (const [z, lobes, depth, copies, dir] of [[0.52, 14, 0.066, 12, 1], [0.60, 18, 0.050, 12, -1]]) run.rose({ at: [L.cx, L.cy], size: z * (L.tall ? w * 0.95 : h * 0.98), lobes, depth: depth * (0.3 + 0.7 * open), turn: dir * (s.time * 0.012 + T * 0.22), copies, weight: Math.max(1 / d, L.su), left: L.left - w * 0.02, ink: [ink[0], ink[1], ink[2], ink[3] * open] }, { count: 3200, instances: copies }); }
    }
    blend(true); const flip = (r, k) => [r[0], L.cy + (r[1] - L.cy) * k, r[2], r[3] * k];
    if (T > 1.36 && T < 2.5) { // 2. the rules swell into a sheet and are cut into ten thousand marks; two are struck in red
      const k = Math.cos(Math.PI / 2 * io(seg(T, 2.24, 2.42))), v = seg(T, 1.36, 1.56); if (k > 0.004) run.marks({ ...wv, veil: v >= 1 ? 1 : 0.27 + 0.73 * io(v), sheet: flip(L.sheet, k), area: flip(L.area, k), grid: L.grid, pick: L.pick, strike: s.strike, u: L.su, thick: (L.tall ? 0.7 : 1.35) * u, paper: C.bone, ink: C.mid, seal: C.seal });
    }
    if (T > 2.4 && T < 3.5) { // 3. turned over it is a medal: seventy beads, the second one red
      const a = io(seg(T, 2.4, 2.6)), z = io(seg(T, 3.2, 3.38)), r = L.medal, thin = seg(T, 3.34, 3.44);
      run.medal({ ...wv, veil: 1 - seg(T, 3.44, 3.5), rect: [L.cx - r * 1.15, L.cy - r * 1.15, r * 2.3, r * 2.3], at: [L.cx, L.cy], th: mix(0.07, 0.006, thin), spin: [(a - 1) * 1.57 + z * 1.57 + s.tilt[1] * 0.3 * a * (1 - z), s.tilt[0] * 0.55 * a * (1 - z)], rad: r, N: L.tall ? 60 : 92, K: -4.6, relief, A: C.ox, B: C.bone, seal: C.seal, lamp: [s.lamp[0], s.lamp[1], 0.75] });
    }
    if (T > 3.38 && T < 4.66) { const f = seg(T, 3.38, 3.74); run.fan({ ...wv, veil: 1 - io(seg(T, 4.46, 4.62)), front: mix(L.tall ? 0.5 : 0.6, 1, seg(f, 0, 0.12)) * (f < 0.12 ? 0.75 : 0.45 + 0.55 * (1 - (1 - seg(f, 0.12, 1)) ** 1.6)), span: L.fan[2], mid: L.cy / h + (L.tall ? 0.015 : 0), u: L.tall ? L.u * 0.62 : L.su, x0: L.fan[0], x1: L.fan[1], ink: C.bone }); } // 4. one line becomes five hundred
    if (T > 4.4 && T < 6.95) s.keys.forEach((k, i) => { if (k.box && k.box[1] < h && k.box[1] + k.box[3] > 0) run.key({ ...wv, rect: [k.box[0] - 70 * u, k.box[1] - 70 * u, k.box[2] + 140 * u, k.box[3] + 190 * u], box: k.box, down: k.down, u: k.box[3] / 380, rows: 40, glyph: i ? tabT : optT, A: C.navy, B: C.sage.map((v) => v * 1.04), lamp: [s.lamp[0], s.lamp[1], 420 * L.su] }); });
  }
  // engraved versions of the pictures for the cards: drawn once, copied out
  async function card(name, target) {
    const tex = await photo(name), W = target.width, H = target.height, keep = { ...view }, cw = canvas.width, ch = canvas.height; canvas.width = Math.max(cw, W); canvas.height = Math.max(ch, H);
    Object.assign(view, { w: W, h: H, d: 1 }); gl.viewport(0, 0, W, H); blend(false); const ar = tex.w / tex.h, wide = W / H < ar, bw = wide ? H * ar : W, bh = wide ? H : W / ar;
    run.print({ wave: blank.tex, veil: 1, photo: tex, area: [(W - bw) / 2, 0, bw, bh], sheet: [-9, -9, W + 18, H + 18], flood: 0, lens: 0, eye: [0, 0, 1], shade: 0, rows: H / 5.2, u: 1, paper: C.bone, ink: C.navy });
    target.getContext('2d').drawImage(canvas, 0, canvas.height - H, W, H, 0, 0, W, H); canvas.width = cw; canvas.height = ch; Object.assign(view, keep);
  }
  const blank = G.target(4, 4);
  return { render, resize, card, later, talk: later, layout: () => L, lost: () => gl.isContextLost() };
}
