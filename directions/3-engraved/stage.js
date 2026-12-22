import { makeGL, image, halves } from './gl.js'; import * as S from './shaders.js';
// One plate behind everything. T is how far the visitor is, in screens. Everything here is drawn from T, the light and the finger.
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255), C = { ox: hex('#2A0203'), navy: hex('#01101F'), ultra: hex('#14107A'), sage: hex('#B9C4B6'), bone: hex('#ECE8DF'), seal: hex('#D6301F'), mid: hex('#51606C') };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (T, a, b) => clamp((T - a) / (b - a)), io = (x) => x * x * (3 - 2 * x), io3 = (x) => x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, out = (x) => 1 - (1 - x) ** 4, mix = (a, b, k) => a + (b - a) * k;
const GROUNDS = [[2.62, 3.05, C.navy, C.ultra], [3.92, 4.3, C.ultra, C.sage], [8.68, 9.08, C.sage, C.navy], [10.62, 11.0, C.navy, C.sage], [11.7, 12.05, C.sage, C.ox]];
// turning rosettes: x, y, size, lobes, depth, copies, strength; one set per scene, they close to a circle before they change
const ROSES = [[0.9, [[0.7, 0.5, 0.60, 18, 0.24, 9], [0.7, 0.5, 0.92, 30, 0.12, 7], [0.12, 0.9, 0.34, 11, 0.42, 9]]], [2.85, [[0.665, 0.5, 0.56, 24, 0.15, 8], [0.665, 0.5, 0.80, 36, 0.20, 9], [0.665, 0.5, 1.08, 14, 0.13, 9]]], [4.1, [[0.2, 0.5, 0.42, 16, 0.4, 9], [0.2, 0.5, 0.74, 28, 0.16, 8], [0.95, 1.0, 0.30, 9, 0.5, 9]]], [6.9, [[0.5, 0.5, 0.62, 20, 0.34, 10], [0.5, 0.5, 0.98, 34, 0.14, 8], [0.5, 0.5, 1.3, 40, 0.10, 7]]], [8.85, [[0.27, 0.62, 0.44, 13, 0.36, 10], [0.27, 0.62, 0.78, 26, 0.16, 8], [0.98, 0.04, 0.38, 17, 0.3, 9]]], [10.8, [[0.5, 0.56, 0.52, 22, 0.42, 10], [0.5, 0.56, 0.90, 32, 0.16, 9], [0.5, 0.56, 1.2, 40, 0.09, 7]]], [99]];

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

export async function createStage(canvas) {
  const G = makeGL(canvas); if (!G) return null; const { gl, view } = G, A = 'assets/', P = '../_shared/photos/';
  const run = { engrave: G.program(S.ENGRAVE), wave: G.program(S.WAVE), ground: G.program(S.GROUND), rose: G.program(S.GUILLOCHE, S.GUILLOCHE_V), marks: G.program(S.MARKS), medal: G.program(S.MEDAL), fan: G.program(S.FAN), print: G.program(S.PRINT), key: G.program(S.KEY) };
  const meta = await (await fetch(A + 'plates.json')).json(), plate = async (n) => { const m = meta[n], [tone, edge, hair, form] = await Promise.all([image(G, `${A}${n}-tone.webp`), image(G, `${A}${n}-sdf.webp`), image(G, `${A}${n}-hair.webp`, { mip: true }), halves(G, `${A}${n}.bin`, m.wl, m.hl)]); return { tone, edge, hair, form, m }; };
  const plates = { back: await plate('back') }, photos = {}; const photo = (n) => photos[n] ??= image(G, P + n + '.webp', { rgb: true, mip: true });
  const later = Promise.all([plate('talk').then((p) => { plates.talk = p; }), plate('portrait').then((p) => { plates.portrait = p; }), photo('back').then((t) => { photos.backT = t; })]);
  await document.fonts.load('500 40px "Noto Serif Display"', '2'); await document.fonts.load('500 40px "Hanken Grotesk"', 'option'); const relief = reliefMap(G);
  const keyFont = (s) => `500 ${s}px "Hanken Grotesk"`, optT = glyphMap(G, 380, 380, (x, w) => { x.lineWidth = 11; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(w * 0.27, w * 0.27); x.lineTo(w * 0.41, w * 0.27); x.lineTo(w * 0.60, w * 0.56); x.lineTo(w * 0.73, w * 0.56); x.moveTo(w * 0.56, w * 0.27); x.lineTo(w * 0.73, w * 0.27); x.stroke(); x.font = keyFont(50); x.textAlign = 'center'; x.fillText('option', w / 2, w * 0.80); });
  const tabT = glyphMap(G, 620, 380, (x, w, h) => { x.lineWidth = 11; x.beginPath(); x.moveTo(w * 0.36, h * 0.40); x.lineTo(w * 0.60, h * 0.40); x.moveTo(w * 0.545, h * 0.27); x.lineTo(w * 0.61, h * 0.40); x.lineTo(w * 0.545, h * 0.53); x.moveTo(w * 0.645, h * 0.25); x.lineTo(w * 0.645, h * 0.55); x.stroke(); x.font = keyFont(50); x.textAlign = 'center'; x.fillText('tab', w / 2, h * 0.80); });
  let waves = null, L = null;

  function resize(w, h, dpr) {
    const d = Math.min(dpr, 2, Math.sqrt(6e6 / (w * h))); Object.assign(view, { w, h, d: Math.round(w * d) / w }); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    if (waves) waves.forEach((t) => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }); const k = Math.max(w, h) / 300; waves = [G.target(Math.round(w / k), Math.round(h / k)), G.target(Math.round(w / k), Math.round(h / k))];
    const tall = w / h < 0.9, u = tall ? Math.min(w / 390, h / 780) : Math.min(w / 2560, h / 1440);
    const fig = (n, H, cx, dy = 0) => { const m = meta[n], W = H * m.w / m.h; return [cx - W / 2, h - H + dy, W, H]; };
    L = tall ? { tall, u, su: u * 1.6, back: fig('back', h * 0.70, w * 0.56), talk: fig('talk', h * 0.86, w * 0.47), portrait: fig('portrait', h * 0.54, w * 0.54), grid: [80, 125], medal: [w * 0.5, h * 0.67, Math.min(w * 0.43, h * 0.27)], fan: [0.74, 0.44], print: w * 0.86, rose: [0.5, 0.68], leadTo: w * 0.06 }
      : { tall, u, su: u, back: fig('back', h * 0.955, w * 0.655), talk: fig('talk', h * 0.95, w * 0.52), portrait: fig('portrait', h * 0.95, w * 0.70), grid: [100, 100], medal: [w * 0.665, h * 0.5, Math.min(w * 0.23, h * 0.385)], fan: [0.5, 1], print: Math.min(1102, 1240 * u), rose: null, leadTo: w * 0.05 };
    const sh = tall ? [w * 0.5 - 172 * u, h * 0.43, 344 * u, 430 * u] : [w * 0.70 - 580 * u, h * 0.5 - 610 * u, 1160 * u, 1220 * u], pad = tall ? 16 * u : 62 * u; L.sheet = sh; L.area = [sh[0] + pad, sh[1] + pad, sh[2] - pad * 2, sh[3] - pad * 2]; L.pick = tall ? [52, 46] : [58, 38];
    L.printBox = [w / 2 - L.print / 2, h / 2 - L.print * 713 / 1102 / 2, L.print, L.print * 713 / 1102];
  }
  const blend = (on) => { if (on) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND); };

  function render(s) { // s: T, time, dt, rise0, strike, lamp, from/to of the finger, force, keys, dom
    const { T } = s, { w, h, d } = view, wv = { wave: waves[0].tex, mouse: [0, 0, 0] }; view.t = s.time;
    if (s.waving) { blend(false); for (let i = 0; i < s.steps; i++) { const [a, b] = waves; gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); gl.useProgram(null); run.wave({ prev: a.tex, a: [s.from[0], h - s.from[1]], b: [s.to[0], h - s.to[1]], force: s.force / s.steps, damp: 0.985, wave: a.tex }); waves.reverse(); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); wv.wave = waves[0].tex; }
    gl.viewport(0, 0, canvas.width, canvas.height); blend(false);
    const engrave = (n, o) => { const p = plates[n]; if (!p) return; const b = L[n]; run.engrave({ ...wv, tone: p.tone, edge: p.edge, form: p.form, hair: p.hair, box: b, crop: p.m.crop, lamp: s.lamp, focus: [b[0] + b[2] / 2, b[1] + b[3] * 0.4], paper: 0, fade: 1, glow: 0, photo: 0.28, fold: 9, hf: { back: 74, talk: 74, portrait: 82 }[n], ...o }); };
    const print = (box, tex, o) => { const m = o.margin; run.print({ ...wv, photo: tex, area: box, sheet: [box[0] - m, box[1] - m, box[2] + m * 2, box[3] + m * 2], u: L.su, paper: C.bone, ink: C.navy, lens: 0, eye: [0, 0, 1], shade: 1, rows: 150, ...o }); };

    if (T < 0.95) { // 1. him, from behind, out of straight rules
      const rise = s.rise0 * (1 - io(seg(T, 0.12, 0.6))), sw = io(seg(T, 0.42, 0.95)); return engrave('back', { A: C.ox, B: C.bone, rows: 200, up: -19, rise, flat0: mix(0.3 * s.drawn, 1.8, sw), flat1: 0, bg: mix(0.27, 1.8, sw), glow: 1 - sw });
    }
    if (T > 6.02 && T < 9.1 && T < 7.9 && plates.talk) engraveTalk(); else {
      let A = C.navy, B = C.navy, q = 0, g = -1; GROUNDS.forEach((x, i) => { if (T >= x[0]) { [, , A, B] = x; q = seg(T, x[0], x[1]); g = i; } }); run.ground({ ...wv, A, B, q, rows: 100, down: 1 });
      if (T > 12.0 && plates.portrait) { const r = io(seg(T, 12.0, 12.5)), l = seg(T, 11.85, 12.1); if (q >= 1) return engrave('portrait', { A: C.ox, B: C.bone, rows: 250, up: -15, fold: 2.5, photo: 0.62, rise: r, flat0: 0.3 * l * 1.25, flat1: 0, bg: 0.27, glow: r }); }
      blend(true); roses(q > 0.5 ? B : A);
    }
    blend(true); const u = L.u;
    if (T < 3.1) { // 2. the lines are cut into ten thousand marks on a sheet
      const cut = io(seg(T, 0.95, 1.2)), k = io3(seg(T, 1.14, 1.75)), up = seg(T, 2.5, 3.05) ** 2 * -1.25 * h, full = [0, 0, w, h], big = [-60, -60, w + 120, h + 120], lerp = (a, b) => a.map((v, i) => mix(v, b[i], k)), area = lerp(full, L.area), sheet = lerp(big, L.sheet); area[1] += up; sheet[1] += up;
      run.marks({ ...wv, sheet, area, grid: k > 0 || !L.tall ? L.grid : [L.grid[0], 100], pick: L.pick, cut, strike: s.strike, lead: s.lead * (1 - seg(T, 2.42, 2.55)), leadTo: L.leadTo, u: L.su, thick: mix(0.05 * h / 100, L.tall ? 0.8 * u : 1.25 * u, k), paper: C.bone, ink: cut < 1 ? C.ox.map((v, i) => mix(v, C.mid[i], cut)) : C.mid, seal: C.seal, note: C.bone });
    }
    if (T > 2.72 && T < 4.35) { // 3. the medal: opens from a line, turns, closes to a line
      const a = io3(seg(T, 2.78, 3.3)), z = io3(seg(T, 3.72, 4.06)), [x, y, r] = L.medal, turn = (1 - a) * -1.555 + z * 1.555, edge = seg(T, 2.74, 2.84) * (1 - seg(T, 4.16, 4.26));
      if (edge > 0) run.medal({ ...wv, rect: [x - r * 1.12, y - r * 1.12, r * 2.24, r * 2.24], at: [x, mix(y, h * L.fan[0], z)], spin: [turn + s.tilt[1] * 0.35 * (1 - z) * a, (s.tilt[0] * 0.62 + Math.sin(s.time * 0.5) * 0.10) * (1 - z) * a], rad: r, N: L.tall ? 62 : 96, K: -4.6, relief, A: C.ultra, B: C.bone, seal: C.seal, lamp: [s.lamp[0], s.lamp[1], 0.75] });
    }
    if (T > 4.0 && T < 6.02) { // 4. one line, five hundred lines
      const f = seg(T, 4.02, 4.28), g = seg(T, 4.28, 5.1), pan = io3(seg(T, 5.6, 6.0)), c = C.navy.map((v, i) => mix(C.bone[i], v, seg(T, 4.05, 4.2)));
      run.fan({ ...wv, front: f < 1 ? io(f) * 0.34 : mix(0.34, 1.05, g), pan: pan * 1.02, zoom: mix(L.fan[1], 2, pan), mid: mix(L.fan[0], 0.5, pan), u: L.su, width: 1, ink: c });
    }
    function engraveTalk() { // 5. the same lines on paper draw him talking
      const r = io(seg(T, 6.02, 6.62)), o = T > 7.35 ? 1 - seg(T, 7.45, 7.85) : 1; engrave('talk', { A: C.navy, B: C.sage, rows: 250, up: -13, fold: 5, photo: 0.6, rise: r * o, flat0: mix(0.44, 1, 1 - o), flat1: mix(0.44, 1, 1 - o), bg: 0.16 * o, paper: 1 });
    }
    if (T > 7.0 && T < 9.15 && photos.backT) { const b = L.printBox.slice(), a = out(seg(T, 7.05, 7.6)); b[1] += (1 - a) * h * 1.1 - seg(T, 8.55, 9.1) ** 2 * 1.3 * h; print(b, photos.backT, { flood: seg(T, 7.6, 8.15), lens: 1 - seg(T, 7.6, 8.1), eye: [s.lamp[0], s.lamp[1], 150 * L.su], margin: (L.tall ? 12 : 44) * u }); }
    if (T > 8.7 && T < 11.1) for (const [i, k] of s.keys.entries()) if (k.box && k.box[1] < h && k.box[1] + k.box[3] > 0) run.key({ ...wv, rect: [k.box[0] - 70 * u, k.box[1] - 70 * u, k.box[2] + 140 * u, k.box[3] + 190 * u], box: k.box, down: k.down, u: k.box[3] / 380, rows: 40, glyph: i ? tabT : optT, A: C.navy.map((v) => v + 0.02), B: C.bone, lamp: [s.lamp[0], s.lamp[1], 420 * L.su] });

    function roses(g) {
      let i = ROSES.findIndex((r) => T < r[0]) - 1; if (i < 0) return; const [a, set] = ROSES[i], b = ROSES[i + 1][0], open = Math.min(io(seg(T, a, a + 0.3)), 1 - io(seg(T, b - 0.18, b))), light = g[1] > 0.5, ink = light ? C.navy : C.bone;
      set.forEach(([x, y, z, lobes, depth, copies], j) => run.rose({ at: [w * (L.rose && x > 0.3 ? L.rose[0] : x), h * (L.rose && x > 0.3 ? L.rose[1] : y)], size: z * (L.tall ? w * 0.95 : h) * mix(0.94, 1, open), lobes, depth: depth * open, turn: s.time * 0.022 * (j % 2 ? -1 : 1) + T * 0.16 * (j % 2 ? 1 : -1), copies, weight: Math.max(1 / d, 0.9 * L.su), ink: [...ink, (light ? 0.17 : 0.15) * (0.35 + 0.65 * open)] }, { count: 3200, instances: copies }));
    }
  }
  // engraved versions of the pictures for the cards: drawn once, copied out
  async function card(name, target) {
    const tex = await photo(name), W = target.width, H = target.height, keep = { ...view }, cw = canvas.width, ch = canvas.height; canvas.width = Math.max(cw, W); canvas.height = Math.max(ch, H);
    Object.assign(view, { w: W, h: H, d: 1 }); gl.viewport(0, 0, W, H); blend(false); const ar = tex.w / tex.h, wide = W / H < ar, bw = wide ? H * ar : W, bh = wide ? H : W / ar;
    run.print({ wave: blank.tex, mouse: [0, 0, 0], photo: tex, area: [(W - bw) / 2, 0, bw, bh], sheet: [-9, -9, W + 18, H + 18], flood: 0, lens: 0, eye: [0, 0, 1], shade: 0, rows: H / 5.2, u: 1, paper: C.bone, ink: C.navy });
    target.getContext('2d').drawImage(canvas, 0, canvas.height - H, W, H, 0, 0, W, H); canvas.width = cw; canvas.height = ch; Object.assign(view, keep);
  }
  const blank = G.target(4, 4);
  return { render, resize, card, later, layout: () => L, lost: () => gl.isContextLost() };
}
