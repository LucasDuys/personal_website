// Renderer, shared uniforms and shader parts, one finishing pass (light bloom, tone curve, grain).
import * as THREE from '../_shared/three.module.js';
export { THREE };
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;
export function rng(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const U = {
  uT: { value: 0 }, uPx: { value: 0.0004 }, uOn: { value: 0 }, uOff: { value: 0 }, uAmb: { value: 1 }, uSign: { value: 0 }, uBlue: { value: 0 },
  uPtr: { value: V3(0, -99, 0) }, uPtrA: { value: 0 }, uRip: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, -99)) },
};
export const GL = /* glsl */`
uniform float uT, uPx, uOn, uOff, uAmb, uSign, uBlue, uPtrA; uniform vec3 uPtr; uniform vec4 uRip[8];
const vec3 MID = vec3(.0070,.0110,.0452), SAF = vec3(.888,.440,.030), POW = vec3(.521,.694,.855), COB = vec3(.018,.080,.400), FOG = vec3(.0022,.0036,.0125);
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
export const camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.12, 260);
let renderer, rt, post, postScene, postCam; let W = 1, H = 1, q = 1;
export const size = () => ({ W, H, q });

export function start(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false;
  scene.background = new THREE.Color().setRGB(0.0010, 0.0017, 0.0060);
  rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: rt.texture }, r: { value: new THREE.Vector2() }, uT: U.uT, uBloom: { value: 1 }, uVig: { value: 1 } },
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
export function resize(w, h, quality) {
  W = w; H = h; q = quality; const cap = Math.min(window.devicePixelRatio || 1, Math.sqrt(3.75e6 / (w * h))), pr = Math.max(0.5, cap * q);
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false); const x = Math.floor(w * pr), y = Math.floor(h * pr);
  rt.samples = q > 0.8 ? 4 : 2; rt.setSize(x, y); rt.dispose(); post.uniforms.r.value.set(x, y); camera.aspect = w / h;
}
export function render() {
  U.uPx.value = 2 * Math.tan(camera.fov * Math.PI / 360) / post.uniforms.r.value.y;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}
export const info = () => renderer.info;

// Puts an HTML element of (w x h) css px exactly on a plane of the world: origin top left, sx = metres per css px.
const M = new THREE.Matrix4(), VP = new THREE.Matrix4(), T = new THREE.Matrix4();
export function pin(el, obj, sx, ox, oy) {
  obj.updateWorldMatrix(true, false);
  VP.set(W / 2, 0, 0, W / 2, 0, -H / 2, 0, H / 2, 0, 0, 1, 0, 0, 0, 0, 1);
  T.set(sx, 0, 0, ox, 0, -sx, 0, oy, 0, 0, 1, 0, 0, 0, 0, 1);
  M.copy(VP).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(obj.matrixWorld).multiply(T); const e = M.elements;
  // the z row does not matter to a flat page
  e[2] = e[6] = e[14] = 0; e[10] = 1; el.style.transform = 'matrix3d(' + e.map((x) => +x.toFixed(9)).join(',') + ')'; return e[15];
}
const texLoader = new THREE.TextureLoader();
export function tex(url, srgb = true) { return new Promise((ok, no) => texLoader.load(url, (t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; ok(t); }, undefined, no)); }
export const upload = (t) => renderer.initTexture(t);
export const compile = () => renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera));
