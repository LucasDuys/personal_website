import { makeGL, image, halves } from './gl.js'; import * as S from './shaders.js';
// The plate lies in the page behind the words. It is a little taller than the window and moves along with the scroll, so what is drawn never slips against the text.
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255), C = { ox: hex('#2A0203'), navy: hex('#01101F'), sage: hex('#B9C4B6'), bone: hex('#ECE8DF'), seal: hex('#D6301F'), mid: hex('#51606C') };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (T, a, b) => clamp((T - a) / (b - a)), io = (x) => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k;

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

const LOOK = { back: { up: -19, fold: 9, photo: 0.22, back: 0.45, expo: 1.14 }, portrait: { up: -14, fold: 2, photo: 0.8, back: 0.4, expo: 1 } };
export async function createStage(canvas) {
  const G = makeGL(canvas); if (!G) return null; const { gl, view } = G, A = 'assets/', P = '../_shared/photos/';
  const run = { engrave: G.program(S.ENGRAVE), wave: G.program(S.WAVE), ground: G.program(S.GROUND), thread: G.program(S.THREAD, S.THREAD_V), marks: G.program(S.MARKS), medal: G.program(S.MEDAL), fan: G.program(S.FAN), print: G.program(S.PRINT), key: G.program(S.KEY) };
  const meta = await (await fetch(A + 'plates.json')).json(), plate = async (n) => { const m = meta[n], [tone, edge, hair, form] = await Promise.all([image(G, `${A}${n}-tone.webp`), image(G, `${A}${n}-sdf.webp`), image(G, `${A}${n}-hair.webp`, { mip: true }), halves(G, `${A}${n}.bin`, m.wl, m.hl)]); return { tone, edge, hair, form, m }; };
  const plates = { back: await plate('back') }, photos = {}; const photo = (n) => photos[n] ??= image(G, P + n + '.webp', { rgb: true, mip: true });
  const later = Promise.all([photo('talk').then((t) => { photos.talkT = t; }), plate('portrait').then((p) => { plates.portrait = p; }), 0]);
  await document.fonts.load('500 40px "Noto Serif Display"', '2'); await document.fonts.load('600 40px "Hanken Grotesk"', 'option'); const relief = reliefMap(G);
  const keyFont = (s) => `600 ${s}px "Hanken Grotesk"`, optT = glyphMap(G, 380, 380, (x, w) => { x.lineWidth = 15; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(w * 0.27, w * 0.27); x.lineTo(w * 0.41, w * 0.27); x.lineTo(w * 0.60, w * 0.56); x.lineTo(w * 0.73, w * 0.56); x.moveTo(w * 0.56, w * 0.27); x.lineTo(w * 0.73, w * 0.27); x.stroke(); x.font = keyFont(60); x.textAlign = 'center'; x.fillText('option', w / 2, w * 0.80); });
  const tabT = glyphMap(G, 620, 380, (x, w, h) => { x.lineWidth = 15; x.beginPath(); x.moveTo(w * 0.36, h * 0.40); x.lineTo(w * 0.60, h * 0.40); x.moveTo(w * 0.545, h * 0.27); x.lineTo(w * 0.61, h * 0.40); x.lineTo(w * 0.545, h * 0.53); x.moveTo(w * 0.645, h * 0.25); x.lineTo(w * 0.645, h * 0.55); x.stroke(); x.font = keyFont(60); x.textAlign = 'center'; x.fillText('tab', w / 2, h * 0.80); });
  let waves = null, over = 0, cell = 1, w0 = 0, verts = 0; const vao = gl.createVertexArray(), vbo = gl.createBuffer(), plain = gl.createVertexArray();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); gl.bindVertexArray(plain);

  function resize(w, h, dpr) {
    over = Math.round(w < 861 ? 200 : 150); const ch = h + over * 2, d = Math.min(dpr, 2, Math.sqrt(7e6 / (w * ch))); canvas.width = Math.round(w * d); canvas.height = Math.round(ch * d); Object.assign(view, { w, h, d: canvas.width / w, C: [w, canvas.height / (canvas.width / w)] }); canvas.style.width = w + 'px'; canvas.style.height = view.C[1] + 'px';
    if (waves) waves.forEach((t) => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }); cell = Math.max(w, ch) / 300; const a = Math.ceil(w / cell), b = Math.ceil(ch / cell) + 1; waves = [G.target(a, b), G.target(a, b)];
  }
  function thread(data) { gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); verts = data.length / 6; }
  const blend = (on) => { if (on) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND); };

  function render(s, L) { // s: scroll, light, finger and how far each plate has come; L: where things are in the page
    const { w, h, d } = view, u = L.u, y0 = clamp(Math.round(s.y * d) / d - over, 0, Math.max(0, L.end - view.C[1])), sees = (b, m = 0) => b && b[1] - m < y0 + view.C[1] && b[1] + b[3] + m > y0;
    if (canvas._y !== y0) { canvas._y = y0; canvas.style.transform = `translate3d(0,${y0}px,0)`; } view.y0 = y0;
    const n0 = Math.floor(y0 / cell), shift = n0 - w0; if (shift) w0 = n0; const W0 = [0, w0 * cell, waves[0].w * cell, waves[0].h * cell], wv = { W0, wave: waves[0].tex, veil: 1 };
    if (s.waving || shift) { blend(false); const N = s.waving ? s.steps : 1; for (let i = 0; i < N; i++) { const [a, b] = waves; gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); run.wave({ W0, rect: [0, y0, w, view.C[1]], prev: a.tex, a: s.from, b: s.to, force: s.waving ? s.force / N : 0, damp: 0.985, shift: i ? 0 : shift, wave: a.tex, veil: 1 }); waves.reverse(); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); wv.wave = waves[0].tex; }
    gl.viewport(0, 0, canvas.width, canvas.height); blend(false); const page = [0, y0, w, view.C[1]], lamp = s.lamp;
    run.ground({ ...wv, rect: page, A: C.ox, B: C.sage, N: C.navy, edge: L.edge, band: L.tall ? 70 : 190 * u, pitch: L.tall ? 6 : 12 * u });
    const engrave = (n, b, o) => { const p = plates[n]; if (p) run.engrave({ ...wv, tone: p.tone, edge: p.edge, form: p.form, hair: p.hair, box: b, crop: p.m.crop, lamp, focus: [b[0] + b[2] / 2, b[1] + b[3] * 0.4], paper: 0, rows: 280, flat0: 0.27, flat1: 0, glow: 0.8, B: C.bone, hf: { back: 74, portrait: 82 }[n], ...LOOK[n], ...o }); };
    if (sees(L.hero)) engrave('back', L.back, { rect: L.hero, A: C.ox, rise: s.rise0, flat0: 0.27 * s.drawn, keep: L.tall ? L.keep : [mix(-600 * u, L.keep[0], io(s.open)), ...L.keep.slice(1)], top: L.top, foot: L.foot });
    if (sees(L.last)) engrave('portrait', L.portrait, { rect: L.last, A: C.navy, rise: seg(s.face, 0.12, 1), flat0: 0.27 * io(seg(s.face, 0, 0.2)), glow: 0.8 * io(seg(s.face, 0, 0.3)), keep: L.keep, top: L.top2, foot: [1e6, 1] });
    blend(true);
    if (verts) { gl.bindVertexArray(vao); run.thread({ ...wv, A: C.bone, B: C.navy, edge: L.edge.map((v) => v - (L.tall ? 25 : 60 * u)), weight: Math.max(1 / d, L.tall ? 0.8 : 1.5 * u), grown: s.grown, tip: 300 * L.u }, { count: verts }); gl.bindVertexArray(plain); }
    if (sees(L.ten, 160 * u) && s.ten > 0) { const b = L.ten, p = L.tall ? 12 : 48 * u, m = p * 2.4; run.marks({ ...wv, veil: s.ten >= 1 ? 1 : io(s.ten), rect: [b[0] - m, b[1] - m, b[2] + m * 2, b[3] + m * 2.6], sheet: b, area: [b[0] + p, b[1] + p, b[2] - p * 2, b[3] - p * 2], grid: L.tall ? [80, 125] : [250, 40], pick: L.tall ? [44, 52] : [148, 17], strike: s.strike, u: L.tall ? 1.4 : u, thick: L.tall ? 0.7 : 1.3 * u, paper: C.bone, ink: C.mid, seal: C.seal }); }
    if (sees(L.medal) && s.medal > 0) { const [x, y, z] = L.medal, r = z / 2, a = io(s.medal); run.medal({ ...wv, rect: [x - z * 0.08, y - z * 0.08, z * 1.16, z * 1.16], at: [x + r, y + r], th: 0.07, spin: [(a - 1) * 1.57 + s.tilt[1] * 0.3 * a, s.tilt[0] * 0.55 * a], rad: r, N: L.tall ? 58 : 70, K: -4.6, relief, A: C.ox, B: C.bone, seal: C.seal, lamp: [lamp[0], lamp[1], 0.75] }); }
    if (sees(L.fan) && s.fan > 0) { const b = L.fan; run.fan({ ...wv, rect: b, front: 1 - (1 - s.fan) ** 1.7, high: L.mid ? 2 * Math.min(L.mid - b[1], b[1] + b[3] - L.mid) - 4 : b[3] - 4, mid: L.mid ?? b[1] + b[3] / 2, u: L.tall ? 0.7 : u, x0: b[0], x1: b[0] + b[2], ink: C.bone }); }
    if (sees(L.talk, 120 * u) && photos.talkT) { const b = L.talk, p = L.tall ? 8 : 20 * u, m = 110 * u, ih = (b[2] - p * 2) * 708 / 1108; run.print({ ...wv, rect: [b[0] - m, b[1] - m, b[2] + m * 2, b[3] + m * 2.6], photo: photos.talkT, sheet: b, area: [b[0] + p, b[1] + b[3] / 2 - Math.max(ih, b[3] - p * 2) / 2, b[2] - p * 2, Math.max(ih, b[3] - p * 2)], cut: s.etch, flood: s.talk, lens: 1 - s.talk, eye: [lamp[0], lamp[1], (L.tall ? 60 : 170) * u], shade: 0.7, rows: L.tall ? 96 : 156, u, paper: C.bone, ink: C.navy }); }
    s.keys.forEach((k, i) => { const b = L.keys[i]; if (sees(b, 60 * u)) { const q = b[3] / 380; run.key({ ...wv, rect: [b[0] - 70 * q, b[1] - 70 * q, b[2] + 140 * q, b[3] + 190 * q], box: b, down: k.down, u: q, rows: 40, glyph: i ? tabT : optT, A: C.navy, B: C.sage.map((v) => v * 1.04), lamp: [lamp[0], lamp[1], 420 * L.u * (L.tall ? 2 : 1)] }); } });
  }
  // engraved versions of the pictures for the cards: drawn once, copied out
  async function card(name, target) {
    const tex = await photo(name), W = target.width, H = target.height, keep = { ...view }; Object.assign(view, { w: W, h: H, d: 1, C: [W, H], y0: 0 }); gl.viewport(0, 0, W, H); blend(false); const ar = tex.w / tex.h, wide = W / H < ar, bw = wide ? H * ar : W, bh = wide ? H : W / ar;
    run.print({ W0: [0, 0, W, H], wave: blank.tex, veil: 1, photo: tex, area: [(W - bw) / 2, 0, bw, bh], sheet: [-9, -9, W + 18, H + 18], cut: 1, flood: 0, lens: 0, eye: [0, 0, 1], shade: 0, rows: H / 5.2, u: 1, paper: C.bone, ink: C.navy });
    target.getContext('2d').drawImage(canvas, 0, canvas.height - H, W, H, 0, 0, W, H); Object.assign(view, keep);
  }
  const blank = G.target(4, 4);
  return { render, resize, thread, card, later, meta };
}
