// Lucas against the light: a black figure with a thin broken rim, standing in the air of the hall. No photo colours.
import { THREE, mat, ADD, scene, tex } from './core.js';
export const HIM = { h: 1.8265, w: 0.659, feet: 0.004 }; // metres of the whole picture; the soles sit this far above its lower edge
export async function him() {
  const t = await tex('img/him.webp', false), g = new THREE.Group(); scene.add(g); g.position.set(0, 1.2, 0);
  const u = { t: { value: t }, uBr: { value: 0 }, uRim: { value: 1 }, uFade: { value: 1 } }; const geo = new THREE.PlaneGeometry(HIM.w, HIM.h, 1, 24); geo.translate(0, HIM.h / 2 - HIM.feet * HIM.h, 0);
  const VS = `uniform float uBr; varying vec2 v; varying vec3 w; void main(){ v = uv; vec3 p = position; float up = smoothstep(.45, .85, v.y); p.y += .0032*uBr*up; p.x *= 1. + .0045*uBr*smoothstep(.5, .75, v.y)*smoothstep(.95, .85, v.y); p.x += .003*sin(uT*.37)*v.y; vec4 q = modelMatrix*vec4(p,1.); w = q.xyz; gl_Position = projectionMatrix*viewMatrix*q; }`;
  const m = new THREE.Mesh(geo, mat({ transparent: true, depthWrite: false, uniforms: u, vertexShader: VS, fragmentShader: `uniform sampler2D t; uniform float uRim, uFade; varying vec2 v; varying vec3 w; void main(){ vec4 s = texture2D(t, v); float a = smoothstep(.10, .86, s.r)*uFade; if (a < .004) discard;
      float left = smoothstep(.75, .25, v.x), head = smoothstep(.84, .90, v.y); float lit = uOn*(1.-uOff); vec3 cool = POW*(.40 + .5*head)*lit, warm = SAF*(.30*left*(1.-head) + .16*left*head)*uSign; vec3 c = vec3(.0011,.0017,.0050) + (cool + warm)*s.g*uRim*1.5; gl_FragColor = vec4(c, a); }` })); m.renderOrder = 8; g.add(m);
  // haze behind him: the crowd's light hanging in the air, brightest round head and shoulders
  const hz = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.2), mat({ ...ADD, uniforms: u, vertexShader: 'varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: `uniform float uFade; varying vec2 v; void main(){ float d = dot(v*vec2(1., .92), v*vec2(1., .92)); float a = exp(-d*3.4)*smoothstep(1., .55, d); float s = .85 + .15*sin(v.x*7. + uT*.21)*sin(v.y*5. - uT*.17); gl_FragColor = vec4((POW*.020 + COB*.055)*a*s*uOn*(1.-uOff)*uFade, 0.); }` })); hz.position.set(0, 1.42, -0.25); hz.renderOrder = 7; g.add(hz);
  return { g, u, t, m };
}
