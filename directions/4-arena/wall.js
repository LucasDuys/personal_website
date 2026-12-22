// The stage screen and the stage in front of it.
import { THREE, V3, mat, scene } from './core.js';
export const WALL = { z: 34, y: 11, w: 62, h: 19.5 };
export function wall() {
  const root = new THREE.Group(); scene.add(root); root.position.set(0, WALL.y, WALL.z); root.rotation.y = Math.PI;
  const u = { uGlow: { value: 0 }, uTap: { value: new THREE.Vector4(0, 0, -99, 0) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(WALL.w, WALL.h), mat({ uniforms: u, vertexShader: 'varying vec2 p; varying vec3 w; void main(){ p = position.xy; vec4 q = modelMatrix*vec4(position,1.); w = q.xyz; gl_Position = projectionMatrix*viewMatrix*q; }', fragmentShader: /* glsl */`
    uniform float uGlow; uniform vec4 uTap; varying vec2 p; varying vec3 w;
    float fold(vec2 q, float k){ return q.y - (sin(q.x*.21 + uT*.13 + k)*3.1 + sin(q.x*.083 - uT*.09 + k*2.)*4.2 - q.x*.10*sin(k)); }
    void main(){ vec2 q = p; float d = length(q - uTap.xy); float tt = uT - uTap.z; float ring = exp(-pow((d - tt*15.)/(1.4 + tt*2.), 2.))*exp(-tt*1.6)*step(0., tt); q.y += ring*1.3;
      float a = fold(q, .7), b = fold(q + vec2(3., 2.4), 2.6), c = fold(q - vec2(5., 3.), 4.4); vec3 base = mix(vec3(.004,.020,.105), vec3(.016,.110,.420), smoothstep(-11., 9., q.y + q.x*.12));
      vec3 col = base; col = mix(col, vec3(.0035,.013,.066), smoothstep(5.2, -.6, abs(a+3.2))*.86*smoothstep(1., -1.5, a)); col += vec3(.060,.245,.640)*exp(-pow(max(a, 0.)*.42, 1.25))*smoothstep(-.9, .5, a)*.80; col += vec3(.030,.120,.400)*exp(-abs(b)*.38)*.6; col += vec3(.120,.260,.460)*exp(-pow(abs(c)*.9, 1.1))*.16;
      col += vec3(.32,.50,.74)*ring*.34; vec2 led = p*9.; float fw = fwidth(led.x) + fwidth(led.y); float g = smoothstep(.5, .28, length(fract(led)-.5)); col = mix(col, col*(.45 + g*1.35), smoothstep(.75, .22, fw)*.55); vec2 pan = abs(fract(p/vec2(3.2, 3.25)) - .5); col *= 1. - .10*smoothstep(.494, .5, max(pan.x, pan.y));
      gl_FragColor = vec4(fogged(col*uGlow, distance(cameraPosition, w)*.6), 1.); }` })); root.add(m);
  // stage floor: black gloss with the screen lying in it
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(72, 38), mat({ uniforms: u, vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix*vec4(position,1.); w = q.xyz; gl_Position = projectionMatrix*viewMatrix*q; }', fragmentShader: /* glsl */`
    uniform float uGlow; varying vec3 w; void main(){ vec3 e = w - cameraPosition; float d = length(e); e /= d; vec3 c = MID*.07*uAmb; float f = .06 + .94*pow(1.-abs(e.y), 4.5);
      if (e.z > 0.) { float t = (34. - w.z)/max(e.z, .001); vec2 h = vec2(w.x + e.x*t, 1.2 - e.y*t); float in_ = smoothstep(31.5, 27., abs(h.x))*smoothstep(21.5, 16., h.y); float st = .85 + .15*sin(h.x*1.7 + sin(uT*.2)*2.)*sin(h.x*.43 + 1.); c += vec3(.020,.105,.360)*in_*st*f*uGlow*1.3; c += vec3(.012,.060,.22)*uGlow*.22*exp(-(34.-w.z)*.10); }
      vec2 g = abs(fract(w.xz/vec2(2.4)) - .5); c += MID*.22*smoothstep(.494, .5, max(g.x, g.y))*exp(-d*.06)*uAmb; gl_FragColor = vec4(fogged(c, d), 1.); }` })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 1.2, 16); scene.add(fl);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(72, 1.2, 0.2), mat({ vertexShader: 'varying vec3 w; void main(){ w = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: 'varying vec3 w; void main(){ gl_FragColor = vec4(fogged(MID*.12 + mix(COB,POW,.3)*.5*smoothstep(.06, .03, abs(w.y-1.1)), distance(cameraPosition, w)), 1.); }' })); lip.position.set(0, 0.59, -3.1); scene.add(lip);
  return { root, m, u, fl };
}
