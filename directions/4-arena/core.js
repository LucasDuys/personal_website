// Renderer, shared uniforms and shader parts, one finishing pass (light bloom, tone curve, grain).
import * as THREE from '../_shared/three.module.js';
export { THREE };
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;
export function rng(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const U = {
  uT: { value: 0 }, uPx: { value: 0.0004 }, uOn: { value: 0 }, uOff: { value: 0 }, uAmb: { value: 1 }, uSign: { value: 0 }, uTwo: { value: 0 },
  uPtr: { value: V3(0, -99, 0) }, uPtrA: { value: 0 }, uRip: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, -99)) },
};
export const GL = /* glsl */`
uniform float uT, uPx, uOn, uOff, uAmb, uSign, uTwo, uPtrA; uniform vec3 uPtr; uniform vec4 uRip[8];
const vec3 MID = vec3(.0070,.0110,.0452), SAF = vec3(.888,.440,.030), POW = vec3(.521,.694,.855), COB = vec3(.018,.080,.400), FOG = vec3(.0020,.0036,.0125);
vec3 fogged(vec3 c, float d){ return mix(FOG, c, exp(-pow(max(d,0.)*.0062, 1.7))); }
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float hash1(float n){ return fract(sin(n*12.9898)*43758.5453); }
float sat(float x){ return clamp(x, 0., 1.); }
`;
export function mat(o) {
  return new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: GL + o.vertexShader, fragmentShader: GL + o.fragmentShader });
}
export const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };

export const scene = new THREE.Scene();
let renderer, post, postScene, postCam, cam, VW = 1, VH = 1;

export function start() {
  renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false; renderer.setPixelRatio(1);
  scene.background = new THREE.Color().setRGB(0.00152, 0.00273, 0.00913);
  post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, r: { value: new THREE.Vector2() }, uT: U.uT, uBloom: { value: 1 }, uVig: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */`
      varying vec2 v; uniform sampler2D t; uniform vec2 r; uniform float uT, uBloom, uVig;
      float h(vec2 p){ vec3 a = fract(vec3(p.xyx)*.1031); a += dot(a, a.yzx+33.33); return fract((a.x+a.y)*a.z); }
      vec3 soft(float l, float j){ vec2 e = exp2(l)/r; float c = cos(j), s = sin(j); vec2 a = vec2(c,s)*e*.75, b = vec2(-s,c)*e*.75;
        return .25*(textureLod(t, v+a, l).rgb + textureLod(t, v-a, l).rgb + textureLod(t, v+b, l).rgb + textureLod(t, v-b, l).rgb); }
      vec3 tone(vec3 c){ float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25*x*x : .04; c -= o*.6; float p = max(c.r, max(c.g, c.b)); const float s = .72; if (p < s) return c;
        float d = 1.-s, n = 1. - d*d/(p + d - s); c *= n/p; float g = 1. - 1./(.10*(p - n) + 1.); return mix(c, vec3(n), g); }
      void main(){
        float j = h(gl_FragCoord.xy)*6.283; vec3 c = max(textureLod(t, v, 0.).rgb, 0.);
        vec3 b = soft(2.,j)*.16 + soft(3.,j)*.13 + soft(4.,j)*.10 + soft(5.,j)*.075 + soft(6.,j)*.055 + soft(7.,j)*.035;
        c = c*.9 + b*uBloom*.62; vec2 q = (v-.5)*vec2(1., .82); c *= 1. - uVig*smoothstep(.30, .86, length(q))*.62;
        c = tone(max(c, 0.)); c = mix(c*12.92, 1.055*pow(max(c, 1e-5), vec3(1./2.4)) - .055, step(.0031308, c));
        float n = h(gl_FragCoord.xy + fract(uT*7.13)*vec2(311., 173.)) + h(gl_FragCoord.xy*1.37 + fract(uT*3.7)*vec2(97., 211.)) - 1.; float L = dot(c, vec3(.3,.6,.1));
        c += n*(.010 + .016*smoothstep(0., .22, L)*(1.-smoothstep(.5, 1., L))); gl_FragColor = vec4(c, 1.); }` });
  postScene = new THREE.Scene(); postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); m.frustumCulled = false; postScene.add(m);
  return renderer;
}

// One picture on the page: its own camera, its own canvas in the layout, drawn by the one shared renderer.
export class View {
  constructor(canvas, o) { Object.assign(this, { canvas, cam: new THREE.PerspectiveCamera(30, 1, 0.12, 260), rt: null, w: 0, h: 0, x: 0, y: 0, on: false, t: 0, seen: 0, vig: 1, ptr: V3(0, -99, 0), ptrA: 0, rip: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, -99)) }, o); this.ctx = canvas.getContext('2d', { alpha: false }); }
  size(q) { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; const pr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.75e6 / (w * h))) * q, x = Math.round(w * pr), y = Math.round(h * pr); this.w = w; this.h = h; this.cam.aspect = w / h; if (x !== this.x || y !== this.y) { this.x = this.canvas.width = x; this.y = this.canvas.height = y; this.free(); } }
  free() { this.rt?.dispose(); this.rt = null; }
  use() { cam = this.cam; VW = this.w; VH = this.h; }
  draw() {
    if (!this.rt) this.rt = new THREE.WebGLRenderTarget(this.x, this.y, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    const s = renderer.getSize(TWO2); if (s.x < this.x || s.y < this.y) renderer.setSize(Math.max(s.x, this.x), Math.max(s.y, this.y), false);
    U.uPx.value = 2 * Math.tan(this.cam.fov * Math.PI / 360) / this.y; renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, this.cam);
    post.uniforms.t.value = this.rt.texture; post.uniforms.r.value.set(this.x, this.y); post.uniforms.uVig.value = this.vig; renderer.setRenderTarget(null); renderer.setViewport(0, 0, this.x, this.y); renderer.setScissorTest(true); renderer.setScissor(0, 0, this.x, this.y); renderer.render(postScene, postCam); renderer.setScissorTest(false);
    const H = renderer.domElement.height; this.ctx.drawImage(renderer.domElement, 0, H - this.y, this.x, this.y, 0, 0, this.x, this.y); // the picture belongs to the page and scrolls with it
  }
}
const TWO2 = new THREE.Vector2();
export const info = () => renderer.info;
// where a point of the page (px in the picture in use) lies on the plane z of its world
const N0 = V3(), D0 = V3(); export function onPlane(x, y, z) { N0.set(x / VW * 2 - 1, 1 - y / VH * 2, 0.5).unproject(cam); D0.subVectors(N0, cam.position); return V3().copy(cam.position).addScaledVector(D0, (z - cam.position.z) / D0.z); }
export function toScreen(v) { N0.copy(v).project(cam); return [(N0.x + 1) / 2 * VW, (1 - N0.y) / 2 * VH]; }


const texLoader = new THREE.TextureLoader();
export function tex(url, srgb = true) { return new Promise((ok, no) => texLoader.load(url, (t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; ok(t); }, undefined, no)); }
export const upload = (t) => renderer.initTexture(t);
export const compile = (c) => renderer.compileAsync(scene, c);
