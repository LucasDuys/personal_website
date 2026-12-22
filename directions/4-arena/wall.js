// The big screen at the far end of the hall. It is only on for Recall.
import { THREE, mat, scene } from './core.js';
export const WALL = { z: -80, y: 9, w: 70, h: 26 };
export function wall() {
  const root = new THREE.Group(); scene.add(root); root.position.set(0, WALL.y, WALL.z); root.visible = false;
  const u = { uGlow: { value: 0 }, uTap: { value: new THREE.Vector4(0, 0, -99, 0) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(WALL.w, WALL.h), mat({ uniforms: u, vertexShader: 'varying vec2 p; varying vec3 w; void main(){ p = position.xy; vec4 q = modelMatrix*vec4(position,1.); w = q.xyz; gl_Position = projectionMatrix*viewMatrix*q; }', fragmentShader: /* glsl */`
    uniform float uGlow; uniform vec4 uTap; varying vec2 p; varying vec3 w;
    float fold(vec2 q, float k){ return q.y - (sin(q.x*.21 + uT*.13 + k)*3.1 + sin(q.x*.083 - uT*.09 + k*2.)*4.2 - q.x*.10*sin(k)); }
    void main(){ vec2 q = p; float d = length(q - uTap.xy); float tt = uT - uTap.z; float ring = exp(-pow((d - tt*15.)/(1.4 + tt*2.), 2.))*exp(-tt*1.6)*step(0., tt); q.y += ring*1.3;
      float a = fold(q, .7), b = fold(q + vec2(3., 2.4), 2.6), c = fold(q - vec2(5., 3.), 4.4); vec3 base = mix(vec3(.003,.013,.070), vec3(.010,.066,.265), smoothstep(-11., 9., q.y + q.x*.12));
      vec3 col = base; col = mix(col, vec3(.0035,.013,.066), smoothstep(5.2, -.6, abs(a+3.2))*.86*smoothstep(1., -1.5, a)); col += vec3(.045,.180,.470)*exp(-pow(max(a, 0.)*.42, 1.25))*smoothstep(-.9, .5, a)*.80; col += vec3(.020,.085,.290)*exp(-abs(b)*.38)*.6; col += vec3(.120,.260,.460)*exp(-pow(abs(c)*.9, 1.1))*.16;
      col += vec3(.32,.50,.74)*ring*.34; vec2 led = p*9.; float fw = fwidth(led.x) + fwidth(led.y); float g = smoothstep(.5, .28, length(fract(led)-.5)); col = mix(col, col*(.45 + g*1.35), smoothstep(.75, .22, fw)*.22);  
      gl_FragColor = vec4(fogged(col*uGlow, distance(cameraPosition, w)*.6), 1.); }` })); root.add(m);
  return { root, u };
}
