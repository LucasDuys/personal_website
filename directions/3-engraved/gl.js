import { HEAD, VERT } from './shaders.js';
// The little WebGL needed here: programs with named uniforms, textures, one quad.
export function makeGL(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) return null;
  gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.bindVertexArray(gl.createVertexArray());
  const view = { w: 1, h: 1, d: 1, t: 0 };
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const program = (frag, vert = VERT) => {
    const p = gl.createProgram(), f = sh(gl.FRAGMENT_SHADER, HEAD + frag), v = sh(gl.VERTEX_SHADER, vert); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(f) + gl.getShaderInfoLog(v) + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = { at: gl.getUniformLocation(p, a.name), type: a.type }; }
    return (vals, { mode = gl.TRIANGLE_STRIP, count = 4, instances = 0 } = {}) => {
      gl.useProgram(p); let unit = 0; const all = { R: [view.w, view.h], D: view.d, T: view.t, rect: [0, 0, view.w, view.h], ...vals };
      for (const k in u) { const { at, type } = u[k], x = all[k]; if (x === undefined) throw new Error('uniform ' + k);
        if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(at, unit++); }
        else if (type === gl.FLOAT) x.length ? gl.uniform1fv(at, x) : gl.uniform1f(at, x); else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, x); else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, x); else if (type === gl.FLOAT_VEC4) gl.uniform4fv(at, x); else gl.uniform1i(at, x); }
      instances ? gl.drawArraysInstanced(mode, 0, count, instances) : gl.drawArrays(mode, 0, count);
    };
  };
  const texture = (src, { w, h, internal = gl.RGBA8, format = gl.RGBA, type = gl.UNSIGNED_BYTE, mip = false } = {}) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); w ? gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, src) : gl.texImage2D(gl.TEXTURE_2D, 0, internal, format, type, src);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  };
  const target = (w, h) => { const tex = texture(null, { w, h, internal: gl.RGBA16F, type: gl.HALF_FLOAT }), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { tex, fb, w, h }; };
  return { gl, view, program, texture, target };
}
export const image = async (gl, url, opt = {}) => { const b = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); const t = gl.texture(b, { internal: opt.rgb ? gl.gl.RGBA8 : gl.gl.R8, format: opt.rgb ? gl.gl.RGBA : gl.gl.RED, ...opt }); t.w = b.width; t.h = b.height; b.close(); return t; };
export const halves = async (gl, url, w, h) => gl.texture(new Uint16Array(await (await fetch(url)).arrayBuffer()), { w, h, internal: gl.gl.RG16F, format: gl.gl.RG, type: gl.gl.HALF_FLOAT });
