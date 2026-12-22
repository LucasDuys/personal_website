// Lucas against the light, close to us: the real outline of the from-behind photo, black, with a thin broken rim, in the haze of the hall.
import { THREE, mat, ADD, scene, tex } from './core.js';
export const HIM = { ratio: 1370 / 1123, top: 105 / 1123, hem: 1306 / 1123, wide: 0.893 }; // all in widths of the picture: height, top of the hair, where the page may cut him off, his shoulders
export async function him() {
  const t = await tex('img/him.webp', false), g = new THREE.Group(); scene.add(g);
  const u = { t: { value: t }, uBr: { value: 0 } }; const geo = new THREE.PlaneGeometry(1, HIM.ratio, 1, 32); geo.translate(0, -HIM.ratio / 2, 0);
  const m = new THREE.Mesh(geo, mat({ transparent: true, depthWrite: false, depthTest: false, uniforms: u, vertexShader: `uniform float uBr; varying vec2 v; void main(){ v = uv; vec3 p = position; p.y += .0042*uBr*smoothstep(.15, .62, v.y); p.x *= 1. + .0050*uBr*smoothstep(.2, .5, v.y)*smoothstep(.72, .58, v.y); p.x += .0026*sin(uT*.37)*v.y; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform sampler2D t; varying vec2 v; void main(){ vec4 s = texture2D(t, v); float a = smoothstep(.08, .88, s.r); if (a < .004) discard; float head = smoothstep(.66, .76, v.y), left = smoothstep(.8, .2, v.x); vec3 c = vec3(.0011,.0018,.0056) + POW*s.g*uOn*(.62 + .55*head + .25*left*uSign); gl_FragColor = vec4(c, a); }` })); m.renderOrder = 8; g.add(m);
  // the crowd's light hanging in the air behind him, brightest round head and shoulders
  const hz = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.2), mat({ ...ADD, depthTest: false, uniforms: u, vertexShader: 'varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; void main(){ float d = dot(v, v); float a = exp(-d*3.2)*smoothstep(1., .45, d); float s = .84 + .16*sin(v.x*7. + uT*.21)*sin(v.y*5. - uT*.17); gl_FragColor = vec4((POW*.030 + COB*.070)*a*s*uOn, 0.); }` })); hz.position.set(-0.04, -0.42, -0.02); hz.renderOrder = 7; g.add(hz);
  return { g, u };
}
