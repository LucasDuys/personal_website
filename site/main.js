// One loop: a smoothed scroll position drives everything, so nothing starts or stops abruptly.
const $ = (s) => document.querySelector(s), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = $('.hero'), page = $('.page'), head = $('header'), figs = [...document.querySelectorAll('.pic')].map((pic) => ({ f: pic.parentElement, pic })), say = $('.say');
root.classList.add('js'); requestAnimationFrame(() => setTimeout(() => root.classList.add('go'), calm ? 0 : 380));
say.innerHTML = say.textContent.trim().split(/\s+/).map((w) => `<b>${w}</b>`).join(' '); const words = [...say.children];
const marks = document.querySelectorAll('section[id]'), links = document.querySelectorAll('nav a');
const clamp = (v) => Math.min(1, Math.max(0, v)), io = (v) => v * v * (3 - 2 * v), mid = (e) => { const r = e.getBoundingClientRect(); return r; };

// The photo as a living picture: a depth map lets the room move a little behind him, as from a hand-held camera.
const cv = $('canvas'), img = $('#shot'); let gl, U, on = false, mx = 0, my = 0, ex = 0, ey = 0;
async function living() {
  if (calm || innerWidth < 900) return; gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return; await img.decode();
  const d = new Image(); d.src = 'depth.jpg'; await d.decode(); const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0,1);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D i,d;uniform vec2 c,o,m;uniform float t;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){vec2 u=v*c+o;float z=texture2D(d,u).r;z=texture2D(d,u+m*(z-.45)).r;vec2 q=u+m*(z-.45);vec3 k=texture2D(i,q).rgb;float l=dot(k,vec3(.3,.6,.1));
    k*=1.+.035*smoothstep(.35,.9,l)*sin(t*.9+q.x*5.);k+=(h(gl_FragCoord.xy+fract(t)*517.)-.5)*.035*(.4+l);gl_FragColor=vec4(k,1);}`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return; gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  [img, d].forEach((im, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, w); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); });
  U = Object.fromEntries(['i', 'd', 'c', 'o', 'm', 't'].map((n) => [n, gl.getUniformLocation(p, n)])); gl.uniform1i(U.i, 0); gl.uniform1i(U.d, 1); on = true; size();
}
function size() { if (!on) return; const k = Math.min(devicePixelRatio, 1.25); cv.width = Math.min(2880, innerWidth * k); cv.height = cv.width * innerHeight / innerWidth; gl.viewport(0, 0, cv.width, cv.height); const w = innerWidth / innerHeight, i = 2560 / 1533, c = w > i ? [1, i / w] : [w / i, 1]; gl.uniform2f(U.c, ...c); gl.uniform2f(U.o, (1 - c[0]) * .62, (1 - c[1]) * .38); }
addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true }); addEventListener('resize', size);

let s = scrollY, prev = performance.now(), key = '';
function tick(now) {
  const dt = Math.min(50, now - prev); prev = now; const k = calm ? 1 : 1 - Math.exp(-dt / 95); s += (scrollY - s) * k; if (Math.abs(scrollY - s) < .1) s = scrollY; const H = innerHeight, off = scrollY - s; // off: how far the smoothed page still has to go
  const g = calm ? 0 : io(clamp(s / (H * .75))), c = calm ? 0 : clamp((s - H * 1.1) / (H * 1)), id = g.toFixed(4) + c.toFixed(4) + s.toFixed(1) + H;
  if (id !== key) { key = id; root.style.setProperty('--g', g); root.style.setProperty('--c', c); dispatchEvent(new CustomEvent('glide', { detail: off })); hero.classList.toggle('next', s > H * .62);
    head.classList.toggle('ink', page.getBoundingClientRect().top < 50);
    const at = [...marks].filter((m) => m.getBoundingClientRect().top < H * .5).pop(); links.forEach((l) => l.classList.toggle('on', !!at && l.hash === '#' + at.id)); const r = say.getBoundingClientRect(), f = clamp((H * .86 - (r.top + off)) / (H * .62 + r.height * .35)); words.forEach((w, n) => w.classList.toggle('on', calm || f * (words.length + 1) > n + .5));
    for (const { f: fig, pic } of figs) { const q = fig.getBoundingClientRect(), t = clamp((H * 1.05 - (q.top + off)) / (H * .85)), a = clamp((H - (q.top + off)) / (H + q.height)); if (calm) continue; pic.style.setProperty('--s', .72 + .28 * (1 - Math.pow(1 - t, 3))); pic.style.setProperty('--py', (-10.7 + a * 10.7) + '%'); } }
  if (on && s < H * 2.1) { ex += (mx - ex) * (1 - Math.exp(-dt / 420)); ey += (my - ey) * (1 - Math.exp(-dt / 420)); const T = now / 1000; gl.uniform2f(U.m, ex * .016 + Math.sin(T * .31) * .0042, ey * .01 + Math.sin(T * .23 + 1) * .003); gl.uniform1f(U.t, T % 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); cv.classList.add('on'); }
  requestAnimationFrame(tick);
}
living().catch(() => {}); requestAnimationFrame(tick);
