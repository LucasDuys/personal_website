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
uniform sampler2D tone, edge, form, hair; uniform vec4 box, crop; uniform vec3 A, B, lamp;
uniform float up, rows, rise, flat0, flat1, bg, hf, paper, fade; uniform vec2 focus;
void main(){
  vec2 p = px(), uv = (p - box.xy)/box.zw; float s = box.w/1000.;
  float near = length((p - focus)/R.y), e = rise*rise*(3.-2.*rise), a = ss(0., 1., rise*1.9 - near*.62 - .12*sin(p.x*.004+1.));
  vec2 F = cubic(form, clamp(uv, 0., 1.)).rg; vec4 E = vec4(0);
  vec2 eu = clamp(uv, vec2(.002), vec2(.998)); float dm = (cubic(edge, vec2(eu.x*.5, eu.y)).r - .5)*40.*box.w/1056., dh = (cubic(edge, vec2(eu.x*.5+.5, eu.y)).r - .5)*40.*box.w/1056.;
  if (uv.x < 0. || uv.x > 1. || uv.y < 0.) { dm = -20.; dh = -20.; F.x = 0.; }
  float body = ss(0., .22, F.x), w = press(p);
  // the relief bends the rules: over the shoulders, along the folds
  float lift = F.x*up + (F.y-.4)*body*9.;
  float ph = p.y/R.y*rows - a*lift*rows/200. - w*2.2, g = grad(ph);
  float m = sat(dm/ (1.2/D) + .5)*step(.001, a), hm = sat(dh/(1.2/D) + .5)*m;
  // light
  vec2 dh1 = vec2(dFdx(F.x), -dFdy(F.x))*D; vec3 n = normalize(vec3(-dh1*box.w*.24 , 1.)), l = normalize(vec3(lamp.xy - p, lamp.z));
  vec2 wg = vec2(dFdx(w), -dFdy(w))*D; n = normalize(n - vec3(wg*9., 0.));
  float t0 = texture(tone, uv).r; vec2 ld = l.xy*s*3.2/box.zw; float em = texture(tone, uv + ld).r - texture(tone, uv - ld).r;
  float dif = sat(dot(n, l)*1.05 - .12), rim = pow(sat(1.-n.z), 1.5)*sat(dot(normalize(n.xy+1e-4), normalize(l.xy+1e-4))+.2);
  float v = mix((t0-.3)*1.35, t0*dif*1.75 - .03, .72) - em*1.5 + rim*.35;
  v = clamp(v, .035, .93);
  float vh = clamp((t0-.30)*1.55*(.42 + .9*dif) + .06 + rim*.25 - em*.8, .03, .95);
  // two sets of rules: the full set only comes in where he is
  float inn = m*a, lineNo = floor(ph*.5+.5), far = (abs(p.x-focus.x) + (hash(lineNo)-.5)*R.x*.16)/R.x;
  float tb = bg*(1.-ss(.20, .50, far))*(1. + .9*exp(-pow((dm+10.)/(60.*s+1.), 2.))*(1.-m));
  float bw0 = mix(flat0, tb, a), we = mix(bw0, v*1.0, inn), wo = mix(mix(flat1, 0., a), v, inn);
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
  L = sat(L);
  o = vec4(mix(A, B, L), 1.)*fade;
}`;

// The finger on the relief: a small wave equation, r = height, g = speed
export const WAVE = `
uniform sampler2D prev; uniform vec2 a, b; uniform float force, damp;
void main(){ ivec2 c = ivec2(gl_FragCoord.xy), z = textureSize(prev, 0)-1; vec4 v = texelFetch(prev, c, 0);
  float s = texelFetch(prev, clamp(c+ivec2(1,0),ivec2(0),z),0).r + texelFetch(prev, clamp(c-ivec2(1,0),ivec2(0),z),0).r + texelFetch(prev, clamp(c+ivec2(0,1),ivec2(0),z),0).r + texelFetch(prev, clamp(c-ivec2(0,1),ivec2(0),z),0).r;
  float q = v.g + (s*.25 - v.r)*.9; q *= damp; vec2 p = gl_FragCoord.xy/vec2(z+1)*R, pa = p-a, ba = b-a; float h = clamp(dot(pa,ba)/(dot(ba,ba)+1e-4),0.,1.), d = length(pa-ba*h)/(R.y*.05);
  q += force*exp(-d*d); o = vec4((v.r + q)*.997, q, 0, 1); }`;
