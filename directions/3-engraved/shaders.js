// Every line on this page is one idea: a phase that counts lines across the plate, and a box filter that asks how much of a pixel the line covers.
// The filter is exact at any size, so lines never shimmer: when they get finer than a pixel they become an even tone.
// R: window, C: canvas, Y0: where the canvas lies in the page. All places are places in the page.
export const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 R, C; uniform float D, Y0; uniform vec4 W0; uniform sampler2D wave; uniform float veil;
#define PI 3.14159265
vec2 px(){ return vec2(gl_FragCoord.x, C.y*D - gl_FragCoord.y)/D + vec2(0., Y0); }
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
float press(vec2 p){ return cubic(wave, vec2((p.x-W0.x)/W0.z, 1.-(p.y-W0.y)/W0.w)).r; }
out vec4 o;
// things come and go the way ink does: through the rules of the plate, 120 to a screen
void lay(vec4 c){ o = veil >= 1. ? c : c*rule(px().y/R.y*120., veil, 120./R.y/D); }
`;
export const VERT = `#version 300 es
uniform vec2 C; uniform float Y0; uniform vec4 rect;
void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 p = rect.xy + c*rect.zw; gl_Position = vec4(p.x/C.x*2.-1., 1.-(p.y-Y0)/C.y*2., 0., 1.); }`;

// A person, drawn only with lines. A = dark, B = light; whatever the ink, the picture stays positive.
export const ENGRAVE = `
uniform sampler2D tone, edge, form, hair; uniform vec4 box, crop; uniform float glow, back, expo; uniform vec3 A, B, lamp;
uniform float up, fold, photo, rows, rise, flat0, flat1, hf, paper; uniform float top; uniform vec2 foot; uniform vec4 keep; // keep: rules run out before the words (left, taper) and round the edge of the area (right, taper)
uniform vec2 focus;
void main(){
  float rowsEnd; vec2 p = px(), uv = (p - box.xy)/box.zw; float s = box.w/1000.;
  float near = length((p - focus)/R.y), e = rise*rise*(3.-2.*rise), a = ss(0., 1., rise*1.9 - near*.62 - .12*sin(p.x*.004+1.));
  vec2 F = cubic(form, clamp(uv, 0., 1.)).rg; vec4 E = vec4(0);
  vec2 eu = clamp(uv, vec2(.002), vec2(.998)); float dm = (cubic(edge, vec2(eu.x*.5, eu.y)).r - .5)*40.*box.w/1056., dh = (cubic(edge, vec2(eu.x*.5+.5, eu.y)).r - .5)*40.*box.w/1056.;
  if (uv.x < 0. || uv.x > 1. || uv.y < 0.) { dm = -20.; dh = -20.; F.x = 0.; }
  float body = ss(0., .22, F.x), w = press(p);
  // the relief bends the rules: over the shoulders, along the folds
  float lift = F.x*up + (F.y-.4)*body*fold;
  float ph = p.y/R.y*rows - a*lift*rows/200. - w*2.9, g = grad(ph);
  float m = sat(dm/ (1.2/D) + .5)*step(.001, a), hm = sat(dh/(1.2/D) + .5)*m;
  // light
  vec2 dh1 = vec2(dFdx(F.x), -dFdy(F.x))*D; vec3 n = normalize(vec3(-dh1*box.w*.24 , 1.)), l = normalize(vec3(lamp.xy - p, lamp.z));
  vec2 wg = vec2(dFdx(w), -dFdy(w))*D; n = normalize(n - vec3(wg*9., 0.));
  float t0 = texture(tone, uv).r; vec2 ld = l.xy*s*3.2/box.zw; float em = texture(tone, uv + ld).r - texture(tone, uv - ld).r;
  float dif = sat(dot(n, l)*1.05 - .12), rim = pow(sat(1.-n.z), 1.5)*sat(dot(normalize(n.xy+1e-4), normalize(l.xy+1e-4))+.2);
  float v = mix((t0-.3)*1.35, t0*dif*1.75 - .03, 1.-photo)*expo - em*1.5 + rim*.35;
  // a second light behind him keeps the far edge clear of the ground
  vec2 gd = normalize(vec2(dFdx(dm), -dFdy(dm)) + 1e-5); float be = back*exp(-max(dm, 0.)/(17.*s))*sat(dot(-gd, vec2(.96, -.28))*1.4 - .1); v = clamp(max(v, be), .05, .80);
  float vh = clamp(max((t0-.27)*1.75*(.5 + .85*dif) + .09 + rim*.25 - em*.8, be*.7), .05, .88);
  // two sets of rules: the full set only comes in where he is
  float inn = m*a, lineNo = floor(p.y/R.y*rows*.5+.5), h0 = hash(lineNo), run = ss(keep.x, keep.x + keep.y, p.x - h0*keep.y*1.1)*(1.-ss(keep.z - keep.w, keep.z, p.x + h0*keep.w*.8))*ss(top, top + R.y*.05, p.y + h0*R.y*.02);
  // the rules of the ground run out in points before they reach the words
  float end = 1. - ss(foot.x - foot.y, foot.x, p.y + h0*foot.y*.35 + pow(abs(p.x-focus.x)/R.x*2.2, 2.)*foot.y*.9); run *= end; v *= end; vh *= end; rowsEnd = end;
  float we = mix(flat0*run, v, inn), wo = mix(flat1*run, v, inn);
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
  gl += gl > .001 ? (hash2(gl_FragCoord.xy)-.5)*.05 : 0.;
  L = sat(L); o = vec4(mix(A + gl*(A*1.5 + vec3(.012)), B, L), 1.);
}`;

// The finger on the relief: a small wave equation, r = height, g = speed
export const WAVE = `
uniform sampler2D prev; uniform vec2 a, b; uniform float force, damp; uniform int shift;
void main(){ ivec2 c = ivec2(gl_FragCoord.xy), z = textureSize(prev, 0)-1; c.y -= shift; if (c.y < 0 || c.y > z.y) { o = vec4(0); return; } vec4 v = texelFetch(prev, c, 0);
  float s = texelFetch(prev, clamp(c+ivec2(1,0),ivec2(0),z),0).r + texelFetch(prev, clamp(c-ivec2(1,0),ivec2(0),z),0).r + texelFetch(prev, clamp(c+ivec2(0,1),ivec2(0),z),0).r + texelFetch(prev, clamp(c-ivec2(0,1),ivec2(0),z),0).r;
  float q = v.g + (s*.25 - v.r)*.9; q *= damp; vec2 p = vec2(W0.x, W0.y) + vec2(gl_FragCoord.x/float(z.x+1), 1.-gl_FragCoord.y/float(z.y+1))*W0.zw, pa = p-a, ba = b-a; float h = clamp(dot(pa,ba)/(dot(ba,ba)+1e-4),0.,1.), d = length(pa-ba*h)/(R.y*.05);
  q += force*exp(-d*d); o = vec4((v.r + q)*.997, q, 0, 1); }`;

// The ground of the page: where a chapter ends its colour goes over into the next one through swelling rules
export const GROUND = `
uniform vec3 A, B, N; uniform vec2 edge; uniform float band, pitch;
void main(){ vec2 p = px(); float w = press(p)*1.6, ph = p.y/pitch - w, g = 1./pitch/D; vec2 t = clamp((p.y - edge + band*.8)/band, 0., 1.); t = t*t*(3.-2.*t); o = vec4(mix(mix(A, B, rule(ph, t.x, g)), N, rule(ph, t.y, g)), 1.); }`;

// The thread: a few rules of the first plate that leave it and run through the whole page, round every plate, to the last one
export const THREAD_V = `#version 300 es
layout(location=0) in vec4 a; layout(location=1) in vec2 b; uniform vec2 C; uniform float D, Y0, weight; uniform vec4 W0; uniform sampler2D wave; out float side, len; out vec2 pos;
void main(){ vec2 p = a.xy; float w = textureLod(wave, vec2((p.x-W0.x)/W0.z, 1.-(p.y-W0.y)/W0.w), 0.).r; side = b.x*(weight*.5 + 1./D); len = b.y; p += a.zw*side + a.zw*w*weight*9.; pos = p; gl_Position = vec4(p.x/C.x*2.-1., 1.-(p.y-Y0)/C.y*2., 0., 1.); }`;
export const THREAD = `in float side, len; in vec2 pos; uniform vec3 A, B; uniform vec2 edge; uniform float weight, grown, tip;
void main(){ float k = sat((grown - len)/tip), w = weight*mix(.2, 1., k), a = sat((w*.5 - abs(side))*D + .5)*min(1., w*D)*step(len, grown); float light = step(edge.x, pos.y)*(1.-step(edge.y, pos.y)); o = vec4(mix(A, B, light)*a, a); }`;

const SHEET = `
float boxShade(vec2 p, vec4 b, float s){ vec2 a = (p - b.xy)/s, c = (b.xy + b.zw - p)/s; vec2 q = 1./(1.+exp(-a*2.2)) - 1./(1.+exp(c*2.2)); return max(0., q.x)*max(0., q.y); }
float inBox(vec2 p, vec4 b){ vec2 a = min(p - b.xy, b.xy + b.zw - p); return sat(a.x*D + .5)*sat(a.y*D + .5); }
float shadow(vec2 p, vec4 b, float u){ return .30*boxShade(p, b + vec4(0., 14., 0., 0.)*u, 12.*u) + .34*boxShade(p, b + vec4(30., 90., -60., -30.)*u, 60.*u); }
`;
// Ten thousand marks on a sheet, two in another ink
export const MARKS = SHEET + `
uniform vec4 sheet, area; uniform vec2 grid, pick; uniform float strike, u, thick; uniform vec3 paper, ink, seal;
void main(){ vec2 p = px(); float in0 = inBox(p, sheet), sh = shadow(p, sheet, u)*(1.-in0);
  vec2 cell = area.zw/grid, c = (p - area.xy)/cell; vec2 id = floor(c), d = (fract(c)-.5)*cell; float e = 6.*u; vec2 mid = area.xy + (id+.5)*cell;
  float gx = press(mid + vec2(e,0)) - press(mid - vec2(e,0)), gy = press(mid + vec2(0,e)) - press(mid - vec2(0,e)), an = clamp((gx+gy)*2.6, -1.5, 1.5); d = mat2(cos(an), -sin(an), sin(an), cos(an))*d;
  bool ok = id.x >= 0. && id.y >= 0. && id.x < grid.x && id.y < grid.y;
  vec2 q0 = p - (area.xy + (pick + vec2(2., .5))*cell); float cw = min(cell.x, cell.y), clear = strike > 0. ? sat(1. - ss(2.4, 2.9, max(abs(q0.x)/cw*.72, abs(q0.y)/cw)))*strike : 0.;
  float hl = .33*cell.y, th = thick*(1.-.5*pow(sat(abs(d.y)/hl), 2.)), m = ok ? sat((hl-abs(d.y))*D+.5)*sat((th-abs(d.x))*D+.5)*min(1., th*2.*D)*(1.-clear) : 0.;
  vec3 col = mix(paper, ink, m);
  // my co-founder and me: two strokes, struck in red
  for (int k = 0; k < 2; k++) if (strike > 0.) { float z = mix(9., 1., 1.-pow(1.-strike, 3.)); vec2 q = q0 - vec2((float(k)-.5)*3.*cw, 0.), hs = vec2(.52*cw, 1.9*cw)*z; float t2 = hs.x*(1.-.5*pow(sat(abs(q.y)/hs.y), 2.)); col = mix(col, seal, sat((hs.y-abs(q.y))*D+.5)*sat((t2-abs(q.x))*D+.5)*ss(0., .5, strike)); }
  lay(vec4(col*in0, in0 + sh)); }`;

// A medal, ruled by machine: straight lines pushed aside by the height of the relief
export const MEDAL = `
uniform vec2 at, spin; uniform float rad, N, K, th; uniform sampler2D relief; uniform vec3 A, B, seal, lamp;
float bead(vec2 q, out float id){ float r = length(q), th = atan(q.x, q.y)/(2.*PI)*70.; id = mod(floor(th+.5), 70.); float dt = (th - floor(th+.5))/70.*2.*PI*.865; vec2 d = vec2(dt, r-.865)/.0335; return sqrt(max(0., 1.-dot(d,d))); }
float height(vec2 q){ float r = length(q), id; float h = cubic(relief, q*vec2(.5,-.5)/.80+.5).r*step(r, .795); h += .62*bead(q, id); h += .75*ss(.915, .945, r)*(1.-ss(.975, 1., r)) + .3*ss(.80,.81,r)*(1.-ss(.815,.825,r)); return h; }
void main(){ vec2 d = (px() - at)/rad; d.y = -d.y; float cx = cos(spin.x), sx = sin(spin.x), cy = cos(spin.y), sy = sin(spin.y);
  mat3 M = mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy)*mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx); vec3 r = vec3(0,0,-1.)*M, oo = vec3(d, 0.)*M; if (abs(r.z) < .012) r.z = .012*sign(r.z + 1e-6);
  float back = r.z > 0. ? -1. : 1.; vec2 q = oo.xy - r.xy*(oo.z/r.z); for (int i = 0; i < 4; i++) q = oo.xy + r.xy*((height(q)*.045*back - oo.z)/r.z);
  float pxl = 1./rad/D, f = abs(r.z), ed = (1.-length(q)), face = sat(ed/fwidth(ed) + .5); vec3 l = normalize(vec3((lamp.xy - px())/rad*vec2(1.,-1.), lamp.z)); 
  float hh = height(q), e = .004; vec3 n = normalize(vec3(-(height(q+vec2(e,0)) - hh)/e*.055, -(height(q+vec2(0,e)) - hh)/e*.055, 1.)); n = M*(n*vec3(1.,1.,back)); float dif = sat(dot(n, l)*1.05), id; float b = bead(q, id);
  float rr = length(q), ph = rr > .80 ? rr*N*1.02 : q.y*N + hh*K, v = clamp(dif*dif*1.35 + .02 + .35*pow(sat(dot(reflect(-l, n), vec3(0,0,1.))), 12.), .05, .97);
  float w = press(px()); ph += w*.8; float L = rule(ph, v, min(grad(ph), 3.)); if (rr > .80 && b > .02) { float bp = (rr-.865)*N*1.9; L = rule(bp + b*2., clamp(v*1.15, .06, 1.), grad(bp)); }
  vec3 col = mix(A, B, L); if (b > .02 && id == 1.) col = mix(seal*.55, seal, sat(.35+dif*.9));
  // the reeded edge
  float a2 = dot(r.xy, r.xy), b2 = dot(oo.xy, r.xy), c2 = dot(oo.xy, oo.xy) - 1., dd = b2*b2 - a2*c2; float edge = 0.; vec3 ecol = A;
  if (dd > 0. && a2 > 1e-6) { float t = (-b2 - sqrt(dd))/a2, z = oo.z + r.z*t; vec2 s = oo.xy + r.xy*t; float an = atan(s.x, s.y)/(2.*PI)*280.; float zz = (abs(z*back + th*.5) - th*.5); edge = sat(-zz/max(fwidth(z), 1e-4) + .5); float ed2 = sat(dot(M*vec3(s, 0.), l)*1.1); ecol = mix(A, B, rule(an, clamp(ed2*.8+.12, .1, .9), min(fwidth(an), 4.))); }
  float a = max(face, edge); lay(vec4(mix(ecol, col, face)*a, a)); }`;

// One line becomes five hundred
export const FAN = `
uniform float front, high, u, x0, x1, mid; uniform vec3 ink;
void main(){ vec2 p = px(); float wv = press(p)*3.4*u, W = x1 - x0, x = (p.x - x0)/W, H = high; p.y += wv*ss(.1, .5, x);
  float b[5] = float[5](.07, .31, .51, .68, .82), n[5] = float[5](1., 5., 25., 100., 500.), t[5] = float[5](3., 2.8, 2.4, 2., 1.15);
  float cov = 0., dy = p.y - mid, y = dy/H + .5;
  if (x < b[0]) cov = sat((t[0]*.5*u - abs(dy))*D + .5)*step(0., x);
  else for (int k = 1; k < 5; k++) if (x < b[k] || k == 4) { float s = clamp((x-b[k-1])/(b[k]-b[k-1]), 0., 1.), e = max(1e-4, s*s*s*(s*(s*6.-15.)+10.)), de = 30.*s*s*(s-1.)*(s-1.)/((b[k]-b[k-1])*W), N0 = n[k-1], m = n[k]/N0;
    float c = clamp(floor(y*N0), 0., N0-1.), q0 = y*N0 - c - .5, q = q0/e, ph = q*m, g = length(vec2(ph*de/e, N0*m/H/e)), th = mix(t[k-1], t[k], ss(0., .4, s))*u;
    cov = rule(ph + (mod(m,2.) < .5 ? .5 : 0.), min(k == 4 ? .54 : 1., th*g), g/D)*step(abs(ph), m*.5);
    cov = max(cov, sat((t[k-1]*.5*u*(1.-ss(0., .5/m, e*.5)) - abs(q0)*H/N0)*D + .5)*step(e, .3)); break; }
  float tip = front*1.14 - .10*hash(floor(y*500.))*ss(.1, .7, x); cov *= sat((tip - x)*W/(14.*u)); lay(vec4(ink*cov, cov)); }`;

// A photograph on paper: first only lines, then the lines fill with its colours
export const PRINT = SHEET + `
uniform sampler2D photo; uniform vec4 sheet, area; uniform float flood, rows, u, lens, shade, cut; uniform vec3 paper, ink, eye;
void main(){ vec2 p = px(), uv = (p - area.xy)/area.zw; float in0 = inBox(p, sheet), im = inBox(p, area), sh = shadow(p, sheet, u)*(1.-in0)*shade;
  vec2 cu = clamp(uv, 0., 1.); float lo = dot(textureLod(photo, cu, 4.5).rgb, vec3(.3,.55,.15)), li = dot(textureLod(photo, cu, .6).rgb, vec3(.3,.55,.15)), v = clamp(li*.84 + (li-lo)*.95 + .02, .03, .90);
  float ph = uv.y*rows - (lo-.5)*3.2 - press(p)*1.6, g = grad(ph); v = mix(1., v, ss(0., 1., cut*1.8 - .8*uv.x)); float L = rule(ph, v, g), ph2 = (uv.x*area.z/area.w*.8 + uv.y*.6)*rows - (lo-.5)*3., dk = ss(.36, .06, v); L *= 1.-rule(ph2, dk*.5, grad(ph2));
  float f = clamp(flood*1.7 - .7*uv.x + lens*1.3*exp(-pow(length(p - eye.xy)/(eye.z), 4.)), 0., 1.); f = f*f*(3.-2.*f);
  vec3 col = mix(mix(ink, paper, L), texture(photo, cu).rgb, rule(ph + .5, f, g)); col = mix(paper, col, im); lay(vec4(col*in0, in0 + sh)); }`;

// A key cut in relief, lines run over it; press it and the relief goes flat
export const KEY = `
uniform vec4 box; uniform float down, u, rows; uniform sampler2D glyph; uniform vec3 A, B, lamp;
float rb(vec2 q, vec2 b, float r){ q = abs(q) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float top(vec2 p){ vec2 q = p - box.xy - box.zw*.5; float d = -rb(q, box.zw*.5, 46.*u), k = -rb(q + vec2(0., 10.*u), box.zw*.5 - vec2(44., 40.)*u, 34.*u); float dish = dot(q/box.zw, q/box.zw)*.32; return (.55*ss(0., 16.*u, d) + (1.-dish)*ss(-3.*u, 26.*u, k)*(1.-.62*down)); }
void main(){ vec2 p = px(), q = p - box.xy - box.zw*.5; float d = -rb(q, box.zw*.5, 46.*u), h = top(p), e = 1.5*u; vec2 uv = (q + vec2(0., 20.*u))/box.zw + .5; float G = cubic(glyph, clamp(uv, 0., 1.)).r;
  vec3 n = normalize(vec3(-(top(p+vec2(e,0)) - top(p-vec2(e,0)))/(2.*e)*30.*u, -(top(p+vec2(0,e)) - top(p-vec2(0,e)))/(2.*e)*30.*u, 1.)), l = normalize(vec3(lamp.xy - p, lamp.z)); float dif = sat(dot(n, l)), v = clamp(pow(dif, 1.6)*.92, .06, .94);
  float ph = (p.y - box.y)/box.w*rows + h*4.2 + press(p)*1.2, L = rule(ph, min(v*.8, .42)*(1.-G), grad(ph)), m = sat(d*D + .5); L = max(L, ss(.35, .65, G)); G = 0.;
  float sd = max(0., rb(q - vec2(0., 24.*u), box.zw*.5 - 8.*u, 50.*u)), s = .36*exp(-pow(sd/(26.*u), 2.)); vec3 c = mix(A, B, L); lay(vec4(c*m, m + (1.-m)*s)); }`;
