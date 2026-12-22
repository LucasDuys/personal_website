// Every line on this page is one idea: a phase that counts lines across the plate, and a box filter that asks how much of a pixel the line covers.
// The filter is exact at any size, so lines never shimmer: when they get finer than a pixel they become an even tone.
export const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 R; uniform float D, T; uniform sampler2D wave; uniform vec3 mouse;
#define PI 3.14159265
vec2 px(){ return vec2(gl_FragCoord.x, R.y*D - gl_FragCoord.y)/D; }
float I(float x, float w){ float n = floor(x+.5); return n*w + clamp(x-n, -.5*w, .5*w); }
// coverage of lines of width w (share of the spacing) centred on whole x; g = spacings per pixel
float rule(float x, float w, float g){ g = max(g*1.15, 1e-4); return (I(x+.5*g, w) - I(x-.5*g, w))/g; }
float grad(float x){ return length(vec2(dFdx(x), dFdy(x))); }
float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float sat(float x){ return clamp(x, 0., 1.); }
float ss(float a, float b, float x){ return smoothstep(a, b, x); }
vec4 cubic(sampler2D s, vec2 uv){ // b-spline from four taps
  vec2 z = vec2(textureSize(s, 0)), c = uv*z - .5, f = fract(c); c -= f;
  vec2 f2 = f*f, f3 = f2*f, w0 = (1.-f)*(1.-f)*(1.-f)/6., w3 = f3/6., w1 = (4.-6.*f2+3.*f3)/6., w2 = 1.-w0-w1-w3;
  vec2 a = w0+w1, b = w2+w3, p = (c - .5 + w1/a)/z, q = (c + 1.5 + w3/b)/z;
  return (texture(s,p)*a.x + texture(s,vec2(q.x,p.y))*b.x)*a.y + (texture(s,vec2(p.x,q.y))*a.x + texture(s,q)*b.x)*b.y;
}
float press(vec2 p){ return cubic(wave, vec2(p.x/R.x, 1.-p.y/R.y)).r; }
out vec4 o;
`;
export const VERT = `#version 300 es
uniform vec2 R; uniform vec4 rect;
void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 p = rect.xy + c*rect.zw; gl_Position = vec4(p.x/R.x*2.-1., 1.-p.y/R.y*2., 0., 1.); }`;

// A person, drawn only with lines. A = dark, B = light; whatever the ink, the picture stays positive.
export const ENGRAVE = `
uniform sampler2D tone, edge, form, hair; uniform vec4 box, crop; uniform float glow; uniform vec3 A, B, lamp;
uniform float up, fold, photo, rows, rise, flat0, flat1, bg, hf, paper, fade; uniform vec2 focus;
void main(){
  vec2 p = px(), uv = (p - box.xy)/box.zw; float s = box.w/1000.;
  float near = length((p - focus)/R.y), e = rise*rise*(3.-2.*rise), a = ss(0., 1., rise*1.9 - near*.62 - .12*sin(p.x*.004+1.));
  vec2 F = cubic(form, clamp(uv, 0., 1.)).rg; vec4 E = vec4(0);
  vec2 eu = clamp(uv, vec2(.002), vec2(.998)); float dm = (cubic(edge, vec2(eu.x*.5, eu.y)).r - .5)*40.*box.w/1056., dh = (cubic(edge, vec2(eu.x*.5+.5, eu.y)).r - .5)*40.*box.w/1056.;
  if (uv.x < 0. || uv.x > 1. || uv.y < 0.) { dm = -20.; dh = -20.; F.x = 0.; }
  float body = ss(0., .22, F.x), w = press(p);
  // the relief bends the rules: over the shoulders, along the folds
  float lift = F.x*up + (F.y-.4)*body*fold;
  float ph = p.y/R.y*rows - a*lift*rows/200. - w*2.2, g = grad(ph);
  float m = sat(dm/ (1.2/D) + .5)*step(.001, a), hm = sat(dh/(1.2/D) + .5)*m;
  // light
  vec2 dh1 = vec2(dFdx(F.x), -dFdy(F.x))*D; vec3 n = normalize(vec3(-dh1*box.w*.24 , 1.)), l = normalize(vec3(lamp.xy - p, lamp.z));
  vec2 wg = vec2(dFdx(w), -dFdy(w))*D; n = normalize(n - vec3(wg*9., 0.));
  float t0 = texture(tone, uv).r; vec2 ld = l.xy*s*3.2/box.zw; float em = texture(tone, uv + ld).r - texture(tone, uv - ld).r;
  float dif = sat(dot(n, l)*1.05 - .12), rim = pow(sat(1.-n.z), 1.5)*sat(dot(normalize(n.xy+1e-4), normalize(l.xy+1e-4))+.2);
  float v = mix((t0-.3)*1.35, t0*dif*1.75 - .03, 1.-photo) - em*1.5 + rim*.35;
  v = clamp(v, .035, .93);
  float vh = clamp((t0-.30)*1.55*(.42 + .9*dif) + .06 + rim*.25 - em*.8, .03, .95);
  // two sets of rules: the full set only comes in where he is
  float inn = m*a, lineNo = floor(ph*.5+.5), far = (abs(p.x-focus.x) + (hash(lineNo)-.5)*R.x*.16)/R.x;
  // round him: on dark ground the rules stay and run out in points, on paper they only shade the side away from the light
  float tb = paper > .5 ? 1. - bg*(1.-ss(.10, .30, far + .05*sign(l.x)*sign(p.x-focus.x))) : bg*(1.-ss(.20, .50, far)), tb1 = paper > .5 ? tb : 0.;
  float we = mix(mix(flat0, tb, a), v, inn), wo = mix(mix(flat1, tb1, a), v, inn);
  float L = rule(ph*.5, we*.5, g*.5) + rule(ph*.5+.5, wo*.5, g*.5);
  // cross-hatching cuts the darks a second time
  float ph2 = (p.x*.78 + p.y*.62)/R.y*rows*.92 + a*lift*.9*rows/200. - w*1.4, dk = ss(.42, .05, v)*inn*(1.-hm);
  L *= 1. - rule(ph2, .5*dk, grad(ph2))*paper;
  // curls: strands with their own direction
  vec2 hu = (uv - crop.xy)/crop.zw; float c = texture(hair, clamp(hu, 0., 1.)).r*2.-1., tt = acos(clamp(c, -.999, .999))/PI*.5, hg = hf/(crop.w*box.w)/D*1.15;
  float wh = vh*ss(0., .8, a*1.3), hl = mix(sat((wh*.5 - (.5-tt))/hg + .5)*min(1., wh/hg*1.0), wh, ss(.4, .8, hg));
  hl = min(hl, 1.);
  L = mix(L, hl, hm*ss(.25, .75, a));
  // the outline itself, thick on the side away from the light
  float side = sat(dot(normalize(n.xy+1e-4), normalize(l.xy+1e-4))*.5+.5), ow = mix(2.4, .7, side)*s*1.2, oc = sat((ow - abs(dm + ow*.3))*D + .5)*a*paper;
  L *= 1. - oc*(1.-hm*.5);
  // the light stands behind the paper: the dark ink lets a little of it through
  float gl = glow*exp(-pow(length(p - lamp.xy)/(R.y*.30), 2.))*(1.-m*.75);
  L = sat(L); o = vec4(mix(A + gl*A*3.2 + gl*vec3(.035,.012,.008), B, L), 1.)*fade;
}`;

// The finger on the relief: a small wave equation, r = height, g = speed
export const WAVE = `
uniform sampler2D prev; uniform vec2 a, b; uniform float force, damp;
void main(){ ivec2 c = ivec2(gl_FragCoord.xy), z = textureSize(prev, 0)-1; vec4 v = texelFetch(prev, c, 0);
  float s = texelFetch(prev, clamp(c+ivec2(1,0),ivec2(0),z),0).r + texelFetch(prev, clamp(c-ivec2(1,0),ivec2(0),z),0).r + texelFetch(prev, clamp(c+ivec2(0,1),ivec2(0),z),0).r + texelFetch(prev, clamp(c-ivec2(0,1),ivec2(0),z),0).r;
  float q = v.g + (s*.25 - v.r)*.9; q *= damp; vec2 p = gl_FragCoord.xy/vec2(z+1)*R, pa = p-a, ba = b-a; float h = clamp(dot(pa,ba)/(dot(ba,ba)+1e-4),0.,1.), d = length(pa-ba*h)/(R.y*.05);
  q += force*exp(-d*d); o = vec4((v.r + q)*.997, q, 0, 1); }`;

// The ground takes a new colour the way ink does, through its lines
export const GROUND = `
uniform vec3 A, B; uniform float q, rows, down;
void main(){ vec2 p = px(); float y = p.y/R.y, f = clamp(q*1.7 - .7*mix(1.-y, y, down), 0., 1.); o = vec4(mix(A, B, rule(y*rows - .5, f*f*(3.-2.*f), rows/R.y/D)), 1.); }`;

// Guilloche: epitrochoids, worked out point by point, k turned copies of one curve
export const GUILLOCHE_V = `#version 300 es
uniform vec2 R, at; uniform float D, size, lobes, depth, turn, copies, weight; out float side;
vec2 curve(float t, float k){ float d = depth*(.55 + .45*k/copies), a = turn + k*6.2831853/(lobes*copies); vec2 c = vec2((1.+1./lobes)*cos(t) - d*cos((lobes+1.)*t), (1.+1./lobes)*sin(t) - d*sin((lobes+1.)*t)); return mat2(cos(a), sin(a), -sin(a), cos(a))*c; }
void main(){ float t = float(gl_VertexID >> 1)/1599.*6.2831853, k = float(gl_InstanceID); vec2 c = curve(t, k), n = curve(t+.0008, k) - c; n = normalize(vec2(-n.y, n.x));
  side = (gl_VertexID & 1) == 0 ? -1. : 1.; float w = weight*.5 + 1./D; side *= w; vec2 p = at + c*size + n*side; gl_Position = vec4(p.x/R.x*2.-1., 1.-p.y/R.y*2., 0., 1.); }`;
export const GUILLOCHE = `in float side; uniform vec4 ink; uniform float weight; void main(){ float a = sat((weight*.5 - abs(side))*D + .5)*min(1., weight*D)*ink.a; o = vec4(ink.rgb*a, a); }`;

const SHEET = `
float boxShade(vec2 p, vec4 b, float s){ vec2 a = (p - b.xy)/s, c = (b.xy + b.zw - p)/s; vec2 q = 1./(1.+exp(-a*2.2)) - 1./(1.+exp(c*2.2)); return max(0., q.x)*max(0., q.y); }
float inBox(vec2 p, vec4 b){ vec2 a = min(p - b.xy, b.xy + b.zw - p); return sat(a.x*D + .5)*sat(a.y*D + .5); }
float shadow(vec2 p, vec4 b, float u){ return .30*boxShade(p, b + vec4(0., 14., 0., 0.)*u, 12.*u) + .34*boxShade(p, b + vec4(30., 90., -60., -30.)*u, 60.*u); }
`;
// Ten thousand marks on a sheet, two in another ink
export const MARKS = SHEET + `
uniform vec4 sheet, area; uniform vec2 grid, pick; uniform float cut, strike, lead, leadTo, u, thick; uniform vec3 paper, ink, seal, note;
void main(){ vec2 p = px(); float in0 = inBox(p, sheet), sh = shadow(p, sheet, u)*(1.-in0);
  vec2 cell = area.zw/grid, c = (p - area.xy)/cell; vec2 id = floor(c), d = (fract(c)-.5)*cell; float e = 6.*u; vec2 mid = area.xy + (id+.5)*cell;
  float gx = press(mid + vec2(e,0)) - press(mid - vec2(e,0)), gy = press(mid + vec2(0,e)) - press(mid - vec2(0,e)), an = clamp((gx+gy)*2.6, -1.5, 1.5)*cut; d = mat2(cos(an), -sin(an), sin(an), cos(an))*d;
  bool ok = id.x >= 0. && id.y >= 0. && id.x < grid.x && id.y < grid.y, mine = id.y == pick.y && (id.x == pick.x || id.x == pick.x+1.);
  float hl = mix(.62, .31, cut)*cell.x, th = thick*mix(1., 1.-.55*pow(sat(abs(d.x)/hl), 2.), cut);
  float m = ok && !mine ? sat((hl-abs(d.x))*D+.5)*sat((th-abs(d.y))*D+.5)*min(1., th*2.*D) : 0.;
  vec3 col = mix(paper, ink, m);
  vec2 pc = area.xy + (pick + vec2(1., .5))*cell; // the hairline out to the words
  float ly = pc.y, lx0 = mix(pc.x - cell.x, leadTo, lead); float ln = lead > 0. ? sat(p.x - lx0)*sat(pc.x - cell.x*1.1 - p.x)*sat((.8*max(1.,u) - abs(p.y-ly))*D+.5) : 0.;
  col = mix(col, paper, lead > 0. ? sat((3.*u - abs(p.y-ly)))*sat(p.x - lx0)*sat(pc.x - cell.x - p.x) : 0.); col = mix(col, seal, ln);
  for (int k = 0; k < 2; k++) if (strike > 0.) { float z = mix(26., 1.25, 1.-pow(1.-strike, 3.)); vec2 q = p - (area.xy + (pick + vec2(float(k)+.5, .5))*cell), hs = vec2(.36, .17)*cell.x*z; float t2 = hs.y*(1.-.5*pow(sat(abs(q.x)/hs.x), 2.)); col = mix(col, seal, sat((hs.x-abs(q.x))*D+.5)*sat((t2-abs(q.y))*D+.5)*ss(0., .5, strike)); }
  float a = in0 + sh; vec3 r = col*in0; float lo = ln*(1.-in0); o = vec4(mix(r, note, lo), max(a, lo)); }`;

// A medal, ruled by machine: straight lines pushed aside by the height of the relief
export const MEDAL = `
uniform vec2 at, spin; uniform float rad, N, K; uniform sampler2D relief; uniform vec3 A, B, seal, lamp;
float bead(vec2 q, out float id){ float r = length(q), th = atan(q.x, q.y)/(2.*PI)*70.; id = mod(floor(th+.5), 70.); float dt = (th - floor(th+.5))/70.*2.*PI*.865; vec2 d = vec2(dt, r-.865)/.0335; return sqrt(max(0., 1.-dot(d,d))); }
float height(vec2 q){ float r = length(q), id; float h = cubic(relief, q*vec2(.5,-.5)/.80+.5).r*step(r, .795); h += .62*bead(q, id); h += .75*ss(.915, .945, r)*(1.-ss(.975, 1., r)) + .3*ss(.80,.81,r)*(1.-ss(.815,.825,r)); return h; }
void main(){ vec2 d = (px() - at)/rad; d.y = -d.y; float cx = cos(spin.x), sx = sin(spin.x), cy = cos(spin.y), sy = sin(spin.y);
  mat3 M = mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy)*mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx); vec3 r = vec3(0,0,-1.)*M, oo = vec3(d, 0.)*M; if (abs(r.z) < .012) r.z = .012*sign(r.z + 1e-6);
  float back = r.z > 0. ? -1. : 1., th = .075; vec2 q = oo.xy - r.xy*(oo.z/r.z); for (int i = 0; i < 4; i++) q = oo.xy + r.xy*((height(q)*.045*back - oo.z)/r.z);
  float pxl = 1./rad/D, f = abs(r.z), ed = (1.-length(q)), face = sat(ed/fwidth(ed) + .5); vec3 l = normalize(vec3((lamp.xy - px())/rad*vec2(1.,-1.), lamp.z)); 
  float hh = height(q), e = .004; vec3 n = normalize(vec3(-(height(q+vec2(e,0)) - hh)/e*.055, -(height(q+vec2(0,e)) - hh)/e*.055, 1.)); n = M*(n*vec3(1.,1.,back)); float dif = sat(dot(n, l)*1.05), id; float b = bead(q, id);
  float rr = length(q), ph = rr > .80 ? rr*N*1.02 : q.y*N + hh*K, v = clamp(dif*dif*1.35 + .02 + .35*pow(sat(dot(reflect(-l, n), vec3(0,0,1.))), 12.), .05, .97);
  float w = press(px()); ph += w*.8; float L = rule(ph, v, min(grad(ph), 3.)); if (rr > .80 && b > .02) { float bp = (rr-.865)*N*1.9; L = rule(bp + b*2., clamp(v*1.15, .06, 1.), grad(bp)); }
  vec3 col = mix(A, B, L); if (b > .02 && id == 1.) col = mix(seal*.55, seal, sat(.35+dif*.9));
  // the reeded edge
  float a2 = dot(r.xy, r.xy), b2 = dot(oo.xy, r.xy), c2 = dot(oo.xy, oo.xy) - 1., dd = b2*b2 - a2*c2; float edge = 0.; vec3 ecol = A;
  if (dd > 0. && a2 > 1e-6) { float t = (-b2 - sqrt(dd))/a2, z = oo.z + r.z*t; vec2 s = oo.xy + r.xy*t; float an = atan(s.x, s.y)/(2.*PI)*280.; float zz = (abs(z*back + th*.5) - th*.5); edge = sat(-zz/max(fwidth(z), 1e-4) + .5); float ed2 = sat(dot(M*vec3(s, 0.), l)*1.1); ecol = mix(A, B, rule(an, clamp(ed2*.8+.12, .1, .9), min(fwidth(an), 4.))); }
  float a = max(face, edge); o = vec4(mix(ecol, col, face)*a, a); }`;

// One line becomes five hundred
export const FAN = `
uniform float front, pan, zoom, u, width, mid; uniform vec3 ink; // zoom: height of all 500 lines in screens
void main(){ vec2 p = px(); p.y = R.y*.5 + (p.y - mid*R.y)/zoom; p.x += pan*R.x; float x = p.x/R.x, w = press(px())*3.4*u*ss(.3, .7, x); p.y += w/zoom;
  float b[6] = float[6](.40, .58, .72, .84, .95, 9.); float n[5] = float[5](1., 5., 25., 100., 500.); float t[5] = float[5](5.2, 3.8, 3., 2.2, 1.35);
  float cov = 0., y = p.y/R.y, tp = u*width/max(zoom, .3);
  if (x < b[0]) { cov = sat((t[0]*.5*tp - abs(p.y-R.y*.5))*D*zoom + .5); }
  else for (int k = 1; k < 5; k++) if (x < b[k] || k == 4) { if (x < b[k-1]) break; float s = clamp((x-b[k-1])/(b[k]-b[k-1]), 0., 1.), e = s*s*s*(s*(s*6.-15.)+10.), de = 30.*s*s*(s-1.)*(s-1.)/((b[k]-b[k-1])*R.x), N0 = n[k-1], m = n[k]/N0;
    float c = floor(y*N0), q0 = y*N0 - c - .5, q = q0/max(e, 1e-4), ph = q*m, gy = N0*m/R.y/max(e,1e-4), gx = q*m*de/max(e,1e-4), g = length(vec2(gx, gy)); float th = mix(t[k-1], t[k], ss(0., .4, s))*tp;
    if (abs(q) < .5 + .5/m) cov = rule(ph + (mod(m,2.) < .5 ? .5 : 0.), min(k == 4 ? .56 : 1., th*g), g/D/zoom)*step(abs(ph), m*.5);
    float par = sat((t[k-1]*.5*tp*(1.-ss(0., .5/m, e*.5)) - abs(q0)*R.y/N0)*D*zoom + .5)*step(e, .3); cov = max(cov, par); break; }
  float tip = front*1.12 - .10*hash(floor(y*500.))*ss(.2, .9, x); cov *= sat((tip - x)*R.x/(14.*u)); o = vec4(ink*cov, cov); }`;

// A photograph on paper: first only lines, then the lines fill with its colours
export const PRINT = SHEET + `
uniform sampler2D photo; uniform vec4 sheet, area; uniform float flood, rows, u, lens, shade; uniform vec3 paper, ink, eye;
void main(){ vec2 p = px(), uv = (p - area.xy)/area.zw; float in0 = inBox(p, sheet), im = inBox(p, area), sh = shadow(p, sheet, u)*(1.-in0)*shade;
  vec2 cu = clamp(uv, 0., 1.); float lo = dot(textureLod(photo, cu, 4.5).rgb, vec3(.3,.55,.15)), li = dot(textureLod(photo, cu, .6).rgb, vec3(.3,.55,.15)), v = clamp(pow(li, .82) + (li-lo)*1.1, .03, .97);
  float ph = uv.y*rows - (lo-.5)*4.5 - press(p)*1.6, g = grad(ph), L = rule(ph, v, g), ph2 = (uv.x*area.z/area.w*.8 + uv.y*.6)*rows - (lo-.5)*3., dk = ss(.36, .06, v); L *= 1.-rule(ph2, dk*.5, grad(ph2));
  float f = clamp(flood*1.7 - .7*uv.x + lens*1.3*exp(-pow(length(p - eye.xy)/(eye.z), 4.)), 0., 1.); f = f*f*(3.-2.*f);
  vec3 col = mix(mix(ink, paper, L), texture(photo, cu).rgb, rule(ph + .5, f, g)); col = mix(paper, col, im); o = vec4(col*in0, in0 + sh); }`;

// A key cut in relief, lines run over it; press it and the relief goes flat
export const KEY = `
uniform vec4 box; uniform float down, u, rows; uniform sampler2D glyph; uniform vec3 A, B, lamp;
float rb(vec2 q, vec2 b, float r){ q = abs(q) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float top(vec2 p){ vec2 q = p - box.xy - box.zw*.5; float d = -rb(q, box.zw*.5, 46.*u), k = -rb(q + vec2(0., 10.*u), box.zw*.5 - vec2(44., 40.)*u, 34.*u); float dish = dot(q/box.zw, q/box.zw)*.32; return (.55*ss(0., 16.*u, d) + (1.-dish)*ss(-3.*u, 26.*u, k)*(1.-.62*down)); }
void main(){ vec2 p = px(), q = p - box.xy - box.zw*.5; float d = -rb(q, box.zw*.5, 46.*u), h = top(p), e = 1.5*u; vec2 uv = (q + vec2(0., (10. + 22.*(1.-down) )*u))/box.zw + .5; float G = cubic(glyph, clamp(uv, 0., 1.)).r;
  vec3 n = normalize(vec3(-(top(p+vec2(e,0)) - top(p-vec2(e,0)))/(2.*e)*30.*u, -(top(p+vec2(0,e)) - top(p-vec2(0,e)))/(2.*e)*30.*u, 1.)), l = normalize(vec3(lamp.xy - p, lamp.z)); float dif = sat(dot(n, l)), v = clamp(pow(dif, 1.6)*.92, .06, .94);
  float ph = (p.y - box.y)/box.w*rows + h*4.2 + press(p)*1.2 - G*1.4, L = rule(ph, mix(v, .03, G), grad(ph)), m = sat(d*D + .5);
  float s = .5*exp(-pow(max(0., -rb(q - vec2(0., 26.*u), box.zw*.5, 60.*u)*-1.)/(46.*u), 2.)); vec3 c = mix(A, B, L); o = vec4(c*m, m + (1.-m)*s*.8); }`;
