// Lucas as a volume: a dense mesh pushed out by a baked depth map, lit again with the lights of the hall.
import { THREE, V3, mat, scene, tex } from './core.js';
export async function relief({ map, nmap, w, h, lo, hi, scale, neck, skirt = 0.9 }) {
  const [a, b] = await Promise.all([tex(map), tex(nmap, false)]); 
  const g = new THREE.PlaneGeometry(w * scale, h * scale, 150, 186); const u = { t: { value: a }, n: { value: b }, uD: { value: new THREE.Vector2(lo * scale, hi * scale) }, uYaw: { value: 0 }, uPitch: { value: 0 }, uNeck: { value: new THREE.Vector4(...neck) }, uBr: { value: 0 },
    uLa: { value: new THREE.Color() }, uLb: { value: new THREE.Color() }, uKey: { value: new THREE.Color() }, uFill: { value: 1 }, uRimP: { value: 2.4 }, uFade: { value: 1 } };
  const m = new THREE.Mesh(g, mat({ transparent: true, depthWrite: true, uniforms: u, vertexShader: /* glsl */`
    uniform sampler2D n; uniform vec2 uD; uniform float uYaw, uPitch, uBr; uniform vec4 uNeck; varying vec2 v; varying vec3 e, w; varying float hd;
    void main(){ v = uv; vec3 p = position; float z = mix(uD.x, uD.y, texture2D(n, uv).b); float chest = smoothstep(uNeck.y, uNeck.y - .22, p.y); p.z += z*(1. + .025*uBr*chest); p.y += .0035*uBr*smoothstep(uNeck.y-.30, uNeck.y, p.y); p.x *= 1. + .004*uBr*chest;
      float k = smoothstep(uNeck.y - .015, uNeck.y + .075, p.y); hd = k; vec3 c = vec3(uNeck.x, uNeck.y, uNeck.z); vec3 q = p - c; float s = sin(uYaw*k), o = cos(uYaw*k); q.xz = vec2(q.x*o + q.z*s, -q.x*s + q.z*o); s = sin(uPitch*k); o = cos(uPitch*k); q.yz = vec2(q.y*o - q.z*s, q.y*s + q.z*o); p = c + q;
      vec4 W = modelMatrix*vec4(p, 1.); w = W.xyz; e = (inverse(modelMatrix)*vec4(cameraPosition, 1.)).xyz - p; gl_Position = projectionMatrix*viewMatrix*W; }`, fragmentShader: /* glsl */`
    uniform sampler2D t, n; uniform vec3 uLa, uLb, uKey; uniform float uFill, uRimP, uFade; varying vec2 v; varying vec3 e, w; varying float hd;
    void main(){ vec4 a = texture2D(t, v); float al = a.a*uFade*smoothstep(0., .02, v.y); if (al < .01) discard; vec2 sm = textureLod(n, v, 4.2).rg*2.-1., xy = mix(sm, texture2D(n, v).rg*2.-1., mix(.5, .34, hd)); vec3 N = vec3(xy, sqrt(max(1.-dot(xy,xy), .02))); vec3 E = normalize(e); float nv = max(dot(N, E), 0.);
      float rim = pow(1.-nv, uRimP); float edge = smoothstep(.95, .35, a.a); float side = smoothstep(-.45, .45, sm.x); float up = smoothstep(-.4, .8, N.y);
      float L = dot(a.rgb, vec3(.3,.59,.11)); float skin = smoothstep(.02, .10, a.r - a.b); float gloss = min(.22 + 14.*L, 1.6)*(1.-.75*skin); // curls and folds catch light where the photo is light
      vec3 rl = uLa*(1.-side)*(.45+.75*up) + uLb*side*(.55+.55*up); vec3 c = a.rgb*uFill*(.35 + .65*nv) + a.rgb*uKey*max(dot(N, normalize(vec3(-.35,.45,.8))), 0.);
      c += rl*rim*(.10 + gloss*.55); c += rl*edge*.10*rim; c += rl*a.rgb*1.1*pow(1.-nv, .8); gl_FragColor = vec4(c, al); }` }));
  m.renderOrder = 8; m.frustumCulled = false; const grp = new THREE.Group(); grp.add(m); scene.add(grp); return { grp, m, u, tall: h * scale };
}
