// The light of the big screen: slow folds of blue behind Recall. One flat pass at half size, it is soft anyway.
import { THREE } from './core.js';
export function wave(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, powerPreference: 'high-performance' }); r.outputColorSpace = THREE.LinearSRGBColorSpace; const s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const u = { uT: { value: 0 }, uA: { value: 1 }, uTap: { value: new THREE.Vector3(0, 0, -99) } }; const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: /* glsl */`
    varying vec2 v; uniform float uT, uA; uniform vec3 uTap; float h(vec2 p){ vec3 a = fract(vec3(p.xyx)*.1031); a += dot(a, a.yzx+33.33); return fract((a.x+a.y)*a.z); }
    float fold(vec2 q, float k){ return q.y - (sin(q.x*.21 + uT*.11 + k)*3.1 + sin(q.x*.083 - uT*.07 + k*2.)*4.2 - q.x*.10*sin(k)); }
    void main(){ vec2 q = (v - .5)*vec2(17.*uA, 17.); float d = length(q - uTap.xy), t = uT - uTap.z, ring = exp(-pow((d - t*13.)/(1.4 + t*2.), 2.))*exp(-t*1.5)*step(0., t); q.y += ring*1.2;
      float a = fold(q, .7), b = fold(q + vec2(3., 2.4), 2.6), c = fold(q - vec2(5., 3.), 4.4); vec3 col = mix(vec3(.0030,.0130,.070), vec3(.0085,.052,.215), smoothstep(-10., 9., q.y + q.x*.12));
      col = mix(col, vec3(.0028,.010,.050), smoothstep(5.2, -.6, abs(a+3.2))*.86*smoothstep(1., -1.5, a)); col += vec3(.036,.150,.400)*exp(-pow(max(a, 0.)*.42, 1.25))*smoothstep(-.9, .5, a)*.72; col += vec3(.016,.070,.240)*exp(-abs(b)*.38)*.55; col += vec3(.110,.230,.400)*exp(-pow(abs(c)*.9 + .0001, 1.1))*.10; col += vec3(.30,.46,.66)*ring*.22;
      col = mix(col*12.92, 1.055*pow(col, vec3(1./2.4)) - .055, step(.0031308, col)); col += (h(gl_FragCoord.xy + fract(uT)*91.) - .5)*.016; gl_FragColor = vec4(col, 1.); }` })); m.frustumCulled = false; s.add(m);
  return { u, size() { const w = canvas.clientWidth, h = canvas.clientHeight; r.setPixelRatio(1); r.setSize(Math.round(w * 0.5), Math.round(h * 0.5), false); u.uA.value = w / h; }, draw(t) { u.uT.value = t; r.render(s, c); } };
}
