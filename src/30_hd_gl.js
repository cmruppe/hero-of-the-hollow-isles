// Modern renderer, part 1: WebGL core. A sprite batcher (rotated, tinted quads with wind sway and
// hit flash), a terrain shader (painted ground, animated water, drifting cloud shadows) and a post
// chain (bloom, colour grade, vignette). Visual only: it reads game state and never changes it.
(function (HH) {
'use strict';
const GL = HH.hdgl = {};

const VS_SPRITE = `
attribute vec2 aPos; attribute vec2 aUV; attribute vec4 aCol; attribute vec2 aFx;
uniform vec2 uRes; uniform float uTime; uniform float uGust;
varying vec2 vUV; varying vec4 vCol; varying float vFlash;
void main() {
  vec2 p = aPos;
  float gust = pow(0.5 + 0.5 * sin(aPos.x * 0.021 + aPos.y * 0.012 - uTime * 1.25), 6.0) * uGust;
  p.x += aFx.x * (sin(uTime * 1.7 + aPos.x * 0.045 + aPos.y * 0.03) * 0.8 + sin(uTime * 3.1 + aPos.x * 0.13) * 0.25 + gust * (2.6 + sin(uTime * 9.0 + aPos.x) * 0.5));
  vUV = aUV; vCol = aCol; vFlash = aFx.y;
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;
const FS_SPRITE = `
precision mediump float;
uniform sampler2D uTex; uniform float uSil; varying vec2 vUV; varying vec4 vCol; varying float vFlash;
void main() {
  vec4 t = texture2D(uTex, vUV);            // premultiplied
  if (uSil > 0.5) { gl_FragColor = vec4(vec3(1.0 - t.a * vCol.a), 1.0); return; } // shadow silhouette
  vec3 c = mix(t.rgb * vCol.rgb, vec3(1.0, 0.97, 0.9) * t.a, vFlash);
  gl_FragColor = vec4(c, t.a) * vCol.a;
}`;

const VS_QUAD = `
attribute vec2 aPos; uniform vec4 uRect; uniform vec2 uRes; varying vec2 vUV;
void main() { vUV = aPos; vec2 p = uRect.xy + aPos * uRect.zw; gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0); }`;
const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }`;
const FS_TERRAIN = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uGround; uniform sampler2D uMask; uniform float uTime; uniform float uClouds; uniform vec2 uWorld; uniform vec3 uDeep; uniform vec3 uShallow;
uniform sampler2D uRefl; uniform sampler2D uNorm; uniform float uUltra; uniform float uBump; uniform vec2 uOff; uniform vec3 uSky; uniform vec4 uLp[8];
varying vec2 vUV;
${NOISE}
void main() {
  vec2 px = vUV * vec2(256.0, 176.0);
  vec3 col = texture2D(uGround, vUV).rgb;
  if (uBump > 0.5) {
    // relief lighting: stones facing a light brighten, the far sides darken, wet tops glint
    vec3 n = texture2D(uNorm, vUV).xyz * 2.0 - 1.0;
    float rel = 0.0, sp = 0.0;
    for (int i = 0; i < 8; i++) {
      vec4 l = uLp[i];
      if (l.z > 0.0) {
        vec2 d = l.xy - px; float dist = length(d);
        float att = clamp(1.0 - dist / l.z, 0.0, 1.0); att *= att * l.w;
        vec3 L = normalize(vec3(d, 22.0));
        rel += att * (dot(n, L) - L.z);
        vec3 h = normalize(L + vec3(0.0, 0.0, 1.0));
        sp += att * pow(max(dot(n, h), 0.0), 40.0);
      }
    }
    col *= 1.0 + clamp(rel * 2.2, -0.45, 0.7);
    col += vec3(1.0, 0.85, 0.6) * sp * 0.35;
  }
  float raw = texture2D(uMask, vUV).r;
  if (raw > 0.02) {
    float n = noise(px * 0.16 + vec2(uTime * 0.35, 0.0)) * 0.6 + noise(px * 0.05 - uTime * 0.12) * 0.4;
    float m = raw + (n - 0.5) * 0.22;
    float w = smoothstep(0.44, 0.51, m);
    vec2 q = (px + uWorld) * 0.085;
    float c = sin(q.x * 1.3 + uTime * 1.1 + sin(q.y * 1.7 + uTime * 0.7)) + sin(q.y * 1.1 - uTime * 0.9 + sin(q.x * 0.9 + uTime * 0.4));
    float depth = smoothstep(0.7, 1.0, raw);
    vec3 wc = mix(uShallow, uDeep, depth);
    wc *= 0.92 + 0.08 * noise(q * 2.0 + uTime * 0.5);
    wc += vec3(0.55, 0.65, 0.6) * pow(max(0.0, c * 0.5), 5.0) * (0.35 + 0.65 * depth);
    if (uUltra > 0.5) {
      // see-through shallows (refracted ground), caustics, sky and mirrored scene
      vec2 rip = vec2(sin(q.y * 2.1 + uTime * 1.7), cos(q.x * 1.9 - uTime * 1.4)) * 0.0045;
      vec3 under = texture2D(uGround, vUV + rip).rgb * vec3(0.62, 0.84, 0.86);
      float cn = abs(noise(px * 0.21 + vec2(uTime * 0.55, uTime * 0.2)) - noise(px * 0.27 - vec2(uTime * 0.4, -uTime * 0.35) + 7.0));
      under += vec3(0.9, 1.0, 0.9) * pow(1.0 - cn, 9.0) * 0.3;
      wc = mix(under, wc, 0.35 + 0.65 * depth);
      float fres = 0.35 + 0.25 * depth;
      wc = mix(wc, uSky, fres * 0.45);
      vec2 su = (px + uOff) / vec2(256.0, 176.0);
      vec4 rf = texture2D(uRefl, vec2(su.x, 1.0 - su.y) + rip * 2.2);
      wc = wc * (1.0 - rf.a * 0.62) + rf.rgb * 0.62 * vec3(0.82, 0.92, 1.0);
      float wave = smoothstep(0.75, 1.0, sin(m * 30.0 - uTime * 2.3 + n * 4.0)) * smoothstep(0.43, 0.5, m) * (1.0 - smoothstep(0.55, 0.72, m));
      wc = mix(wc, vec3(0.95, 0.98, 1.0), wave * 0.22);
    }
    float sp = pow(noise(px * 0.9 + vec2(uTime * 1.3, -uTime * 0.7)) * noise(px * 0.37 - vec2(uTime * 0.6, uTime * 0.9)), 10.0) * 9.0 * depth;
    wc += vec3(sp);
    float foam = smoothstep(0.42, 0.48, m) * (1.0 - smoothstep(0.48, 0.6, m));
    wc = mix(wc, vec3(0.92, 0.97, 1.0), foam * (0.55 + 0.35 * sin(uTime * 2.2 + px.x * 0.25 + px.y * 0.2)));
    col = mix(col * (1.0 - 0.22 * smoothstep(0.2, 0.46, m)), wc, w);
  }
  vec2 cp = (px + uWorld) * 0.011 + vec2(uTime * 0.018, uTime * 0.007);
  float cl = smoothstep(0.52, 0.78, noise(cp) * 0.7 + noise(cp * 2.3) * 0.3);
  col *= 1.0 - cl * 0.2 * uClouds;
  gl_FragColor = vec4(col, 1.0);
}`;
const FS_BRIGHT = `
precision mediump float; uniform sampler2D uTex; uniform sampler2D uLight; uniform float uUseLight; varying vec2 vUV;
void main() { vec3 c = texture2D(uTex, vUV).rgb * mix(vec3(1.0), texture2D(uLight, vUV).rgb * 2.0, uUseLight); float l = dot(c, vec3(0.3, 0.55, 0.15)); gl_FragColor = vec4(c * smoothstep(0.8, 1.05, l) * 1.4, 1.0); }`;
const FS_BLUR = `
precision mediump float; uniform sampler2D uTex; uniform vec2 uDir; varying vec2 vUV;
void main() {
  vec3 c = texture2D(uTex, vUV).rgb * 0.227;
  c += (texture2D(uTex, vUV + uDir * 1.385).rgb + texture2D(uTex, vUV - uDir * 1.385).rgb) * 0.316;
  c += (texture2D(uTex, vUV + uDir * 3.231).rgb + texture2D(uTex, vUV - uDir * 3.231).rgb) * 0.070;
  gl_FragColor = vec4(c, 1.0);
}`;
const FS_FINAL = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uTex; uniform sampler2D uBloom; uniform sampler2D uLight; uniform float uUseLight; uniform vec2 uPx; uniform float uTime; varying vec2 vUV;
uniform float uShaft; uniform vec3 uGrade; uniform float uFog; uniform float uHaze; uniform float uGrain; uniform float uFlash; uniform vec2 uDrift;
// weather belongs to a screen: while two screens scroll past, each half of the view gets its own
// sun shafts, fog, haze, grade and lightning, laid out in that screen's own coordinates
uniform vec2 uScrollP; uniform vec2 uScrollD; uniform vec4 uFx2; uniform vec3 uGrade2;
${NOISE}
void main() {
  vec2 uv = vUV;
  float tm = mod(uTime, 300.0);
  vec2 S = vec2(vUV.x, 1.0 - vUV.y) * vec2(256.0, 176.0);
  vec2 L = S + uScrollP;
  float inB = (uScrollD.x != 0.0 || uScrollD.y != 0.0) && (L.x < 0.0 || L.x >= 256.0 || L.y < 0.0 || L.y >= 176.0) ? 1.0 : 0.0;
  L -= uScrollD * vec2(256.0, 176.0) * inB;
  vec2 lv = vec2(L.x / 256.0, 1.0 - L.y / 176.0);
  float shaft = mix(uShaft, uFx2.x, inB), fog = mix(uFog, uFx2.y, inB), haze = mix(uHaze, uFx2.z, inB), flash = mix(uFlash, uFx2.w, inB);
  vec3 grade = mix(uGrade, uGrade2, inB);
  if (haze > 0.0) uv.x += (noise(vec2(lv.y * 40.0, tm * 2.0)) - 0.5) * 0.004 * haze;
  vec3 c = texture2D(uTex, uv).rgb * mix(vec3(1.0), texture2D(uLight, uv).rgb * 2.0, uUseLight) + texture2D(uBloom, uv).rgb * 0.55;
  if (shaft > 0.0) {
    // sunbeams slanting from the upper left of the screen they fall on
    float p = lv.x * 0.62 + (1.0 - lv.y) * 0.78;
    float r = noise(vec2(p * 9.0 + mod(uDrift.x, 50.0), tm * 0.06)) * noise(vec2(p * 23.0 - tm * 0.03, 3.0));
    float fall = smoothstep(1.4, 0.3, lv.x * 0.5 + (1.0 - lv.y) * 0.25 + 0.6 - (1.0 - lv.y) * 0.9);
    c += vec3(1.0, 0.9, 0.65) * pow(r, 2.2) * shaft * 0.55 * (0.4 + 0.6 * fall);
  }
  if (fog > 0.0) {
    vec2 f = lv * vec2(3.0, 2.0) + mod(uDrift, 50.0);
    float fg = noise(f) * 0.6 + noise(f * 2.3 - tm * 0.02) * 0.4;
    c = mix(c, vec3(0.72, 0.76, 0.82), smoothstep(0.35, 0.85, fg) * fog);
  }
  c *= grade;
  c += vec3(flash);
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, 1.12);                       // saturation
  c = c * vec3(1.03, 1.0, 0.95) + vec3(0.0, 0.004, 0.018); // warm highlights, cool lift
  c = c / (1.0 + c * 0.18) * 1.12;                  // soft filmic shoulder
  vec2 d = vUV - 0.5; float v = 1.0 - dot(d, d) * 0.55;
  c *= v;
  if (uGrain > 0.0) c += (hash(floor(uv * 256.0) + fract(uTime) * 91.0) - 0.5) * uGrain;
  gl_FragColor = vec4(c, 1.0);
}`;

// the bare picture, for finding a fault (GL.off.terrain, GL.off.post)
const FS_PLAIN = `
precision mediump float; uniform sampler2D uTex; varying vec2 vUV;
void main() { gl_FragColor = vec4(texture2D(uTex, vUV).rgb, 1.0); }`;

const FS_SHCOMP = `
precision mediump float; uniform sampler2D uTex; uniform vec3 uTint; varying vec2 vUV;
void main() { float s = texture2D(uTex, vUV).r; gl_FragColor = vec4(mix(uTint, vec3(1.0), s), 1.0); }`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s));
  return s;
}
function program(gl, vs, fs, attrs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
  return { p, u };
}

GL.texture = function (src, opts, reuse) {
  const gl = GL.gl;
  opts = opts || {};
  const t = reuse || gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !src.data && !opts.straight);
  if (src.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, src.w, src.h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, src.data);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  const f = opts.nearest ? gl.NEAREST : gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
};
// an empty RGBA texture, to be filled with GL.sub
GL.alloc = function (w, h) {
  const gl = GL.gl, t = gl.createTexture();
  GL.flush();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  GL.tex = null;
  return t;
};
function target(gl, w, h) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fb, w, h };
}

const MAXQ = 6000, FPV = 10;
GL.init = function (canvas) {
  const o = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
  const gl = canvas.getContext('webgl', o) || canvas.getContext('experimental-webgl', o);
  if (!gl) return false;
  GL.gl = gl; GL.canvas = canvas;
  GL.sprite = program(gl, VS_SPRITE, FS_SPRITE, ['aPos', 'aUV', 'aCol', 'aFx']);
  GL.terrain = program(gl, VS_QUAD, FS_TERRAIN, ['aPos']);
  GL.bright = program(gl, VS_QUAD, FS_BRIGHT, ['aPos']);
  GL.blur = program(gl, VS_QUAD, FS_BLUR, ['aPos']);
  GL.final = program(gl, VS_QUAD, FS_FINAL, ['aPos']);
  GL.shcomp = program(gl, VS_QUAD, FS_SHCOMP, ['aPos']);
  GL.plain = program(gl, VS_QUAD, FS_PLAIN, ['aPos']);
  GL.minmax = gl.getExtension('EXT_blend_minmax');
  GL.fx = { gust: 0, shaft: 0, grade: [1, 1, 1], fog: 0, haze: 0, grain: 0, flash: 0, drift: [0, 0] };
  GL.mode = null; GL.forceBlend = null;
  GL.verts = new Float32Array(MAXQ * 4 * FPV);
  GL.vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, GL.vbo);
  gl.bufferData(gl.ARRAY_BUFFER, GL.verts.byteLength, gl.DYNAMIC_DRAW);
  const idx = new Uint16Array(MAXQ * 6);
  for (let i = 0, v = 0; i < MAXQ * 6; i += 6, v += 4) { idx[i] = v; idx[i + 1] = v + 1; idx[i + 2] = v + 2; idx[i + 3] = v; idx[i + 4] = v + 2; idx[i + 5] = v + 3; }
  GL.ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, GL.ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  GL.quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, GL.quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);
  GL.n = 0; GL.tex = null; GL.blend = 'normal';
  return true;
};
GL.resize = function (w, h) {
  const gl = GL.gl;
  if (GL.w === w && GL.h === h) return;
  GL.w = w; GL.h = h;
  GL.canvas.width = w; GL.canvas.height = h;
  GL.scene = target(gl, w, h);
  const bw = Math.max(32, w >> 2), bh = Math.max(32, h >> 2);
  GL.bA = target(gl, bw, bh); GL.bB = target(gl, bw, bh);
  GL.lt = target(gl, bw, bh);
  GL.sh = target(gl, bw, bh); GL.rf = target(gl, bw, bh);
  GL.blank = GL.blank || (() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 255, 0])); return t; })();
};

// passes switched off for finding a fault on one device (?gpuinfo, 95_hd.js); shared with HD.off
GL.off = {};
GL.black = () => GL.blackTex || (GL.blackTex = (() => { const gl = GL.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); GL.tex = null; return t; })());
// ---- sprite batch (coordinates in game px, 256 x 176) ----
GL.begin = function (time) {
  const gl = GL.gl;
  gl.bindFramebuffer(gl.FRAMEBUFFER, GL.scene.fb);
  gl.viewport(0, 0, GL.w, GL.h);
  gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  GL.time = time;
};
GL.flush = function () {
  const gl = GL.gl;
  if (!GL.n || !GL.tex) { GL.n = 0; return; }
  const sp = GL.sprite;
  gl.useProgram(sp.p);
  gl.uniform2f(sp.u.uRes, 256, 176); gl.uniform1f(sp.u.uTime, GL.time);
  gl.uniform1f(sp.u.uGust, GL.fx.gust); gl.uniform1f(sp.u.uSil, GL.blend === 'min' ? 1 : 0);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, GL.tex); gl.uniform1i(sp.u.uTex, 0);
  gl.enable(gl.BLEND);
  if (GL.blend === 'min') {
    if (GL.minmax) { gl.blendEquation(GL.minmax.MIN_EXT); gl.blendFunc(gl.ONE, gl.ONE); } else gl.blendFunc(gl.DST_COLOR, gl.ZERO);
  } else if (GL.blend === 'add') gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.bindBuffer(gl.ARRAY_BUFFER, GL.vbo);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, GL.verts.subarray(0, GL.n * 4 * FPV));
  const st = FPV * 4;
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, st, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, st, 8);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, st, 16);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, st, 32);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, GL.ibo);
  gl.drawElements(gl.TRIANGLES, GL.n * 6, gl.UNSIGNED_SHORT, 0);
  if (GL.blend === 'min' && GL.minmax) gl.blendEquation(gl.FUNC_ADD);
  GL.n = 0;
};
// Draw sprite s (from the atlas) with its anchor at (x, y). o: {rot, sx, sy, r, g, b, a, sway, flash, add, tex}
GL.alphaMul = 1; // everything drawn fades by this (a foe in the fog, 90_fog.js)
GL.draw = function (s, x, y, o) {
  if (GL.off.sprites) return;
  o = o || {};
  const M = GL.mode;
  if (M && (M.k === 'sh' ? (o.add || o.noCast) : o.noRefl)) return;
  const tex = o.tex || (s.pg && s.pg.tex) || GL.atlasTex, blend = GL.forceBlend || (o.add ? 'add' : 'normal');
  if (tex !== GL.tex || blend !== GL.blend || GL.n >= MAXQ) { GL.flush(); GL.tex = tex; GL.blend = blend; }
  const sx = o.sx === undefined ? 1 : o.sx, sy = o.sy === undefined ? 1 : o.sy;
  const w = s.w * sx, h = s.h * sy, ax = s.ax * sx, ay = s.ay * sy;
  const rot = o.rot || 0, c = Math.cos(rot), sn = Math.sin(rot);
  let r = o.r === undefined ? 1 : o.r, g = o.g === undefined ? 1 : o.g, b = o.b === undefined ? 1 : o.b, a = (o.a === undefined ? 1 : o.a) * GL.alphaMul;
  if (M) { if (M.k === 'sh') a *= M.a; else { r *= M.t[0]; g *= M.t[1]; b *= M.t[2]; a *= M.a; } }
  const sway = o.sway || 0, flash = o.flash || 0;
  let u0 = s.u0, u1 = s.u1;
  if (sx < 0) { /* negative scale mirrors through the anchor; uv stays */ }
  const pts = [[-ax, -ay, u0, s.v0, sway], [w - ax, -ay, u1, s.v0, sway], [w - ax, h - ay, u1, s.v1, 0], [-ax, h - ay, u0, s.v1, 0]];
  let k = GL.n * 4 * FPV;
  const V = GL.verts;
  for (const [px, py, u, v, sw] of pts) {
    let vx = x + px * c - py * sn, vy = y + px * sn + py * c;
    if (M) {
      if (M.k === 'sh') { const hgt = M.gy - vy; if (hgt > 0) { vx += hgt * M.sx; vy = M.gy + hgt * M.sy; } }
      else vy = 2 * M.gy - vy;
    }
    V[k++] = vx; V[k++] = vy;
    V[k++] = u; V[k++] = v;
    V[k++] = r; V[k++] = g; V[k++] = b; V[k++] = a;
    V[k++] = sw; V[k++] = flash;
  }
  GL.n++;
};

function fullQuad(prog, rect, res) {
  const gl = GL.gl;
  gl.bindBuffer(gl.ARRAY_BUFFER, GL.quad);
  for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
  gl.uniform4f(prog.u.uRect, rect[0], rect[1], rect[2], rect[3]);
  gl.uniform2f(prog.u.uRes, res[0], res[1]);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
}
// Terrain quad for one room at offset (ox, oy) in game px.
GL.terrainQuad = function (ground, mask, ox, oy, world, water, clouds, u) {
  u = u || {};
  GL.flush();
  const gl = GL.gl, t = GL.terrain;
  if (GL.off.terrain) {
    gl.disable(gl.BLEND); gl.useProgram(GL.plain.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ground); gl.uniform1i(GL.plain.u.uTex, 0);
    fullQuad(GL.plain, [ox, oy, 256, 176], [256, 176]); GL.tex = null; return;
  }
  gl.disable(gl.BLEND);
  gl.useProgram(t.p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ground); gl.uniform1i(t.u.uGround, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mask); gl.uniform1i(t.u.uMask, 1);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1f(t.u.uTime, GL.time); gl.uniform2f(t.u.uWorld, world[0], world[1]);
  gl.uniform1f(t.u.uClouds, clouds === false ? 0 : 1);
  gl.uniform3f(t.u.uDeep, water.deep[0], water.deep[1], water.deep[2]);
  gl.uniform3f(t.u.uShallow, water.shallow[0], water.shallow[1], water.shallow[2]);
  gl.uniform1f(t.u.uUltra, u.ultra ? 1 : 0); gl.uniform2f(t.u.uOff, ox, oy);
  const sky = u.sky || [0.6, 0.75, 0.9]; gl.uniform3f(t.u.uSky, sky[0], sky[1], sky[2]);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, u.refl ? GL.rf.tex : GL.blank); gl.uniform1i(t.u.uRefl, 2);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, u.norm || GL.blank); gl.uniform1i(t.u.uNorm, 3);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1f(t.u.uBump, u.norm && u.lights ? 1 : 0);
  if (u.norm && u.lights) { const L = new Float32Array(32); u.lights.slice(0, 8).forEach((l, i) => L.set([l.x - ox, l.y - oy, l.r, l.k], i * 4)); gl.uniform4fv(t.u['uLp[0]'], L); }
  fullQuad(t, [ox, oy, 256, 176], [256, 176]);
  GL.tex = null;
};
// Upload part of a texture from ImageData (premultiplied like the rest of the atlas).
GL.sub = function (tex, x, y, img) {
  const gl = GL.gl;
  GL.flush();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, img);
  GL.tex = null;
};
// Light map: everything drawn between lightBegin and lightEnd adds light (stored at half scale so
// lights can brighten up to 2x). end() multiplies the scene by it when it was used this frame.
GL.lightBegin = function (r, g, b) {
  const gl = GL.gl;
  GL.flush();
  gl.bindFramebuffer(gl.FRAMEBUFFER, GL.lt.fb);
  gl.viewport(0, 0, GL.lt.w, GL.lt.h);
  gl.clearColor(r / 2, g / 2, b / 2, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  GL.useLight = true;
};
GL.lightEnd = function () {
  const gl = GL.gl;
  GL.flush();
  gl.bindFramebuffer(gl.FRAMEBUFFER, GL.scene.fb);
  gl.viewport(0, 0, GL.w, GL.h);
};
// Cast shadows: between shadowBegin and shadowEnd, sprites drawn with GL.mode = {k:'sh', gy, sx, sy, a}
// land as soft silhouettes in a quarter-size buffer (darkest wins), which is blurred and multiplied in.
GL.shadowBegin = function () {
  const gl = GL.gl;
  GL.flush();
  gl.bindFramebuffer(gl.FRAMEBUFFER, GL.sh.fb);
  gl.viewport(0, 0, GL.sh.w, GL.sh.h);
  gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  GL.forceBlend = 'min';
};
GL.shadowEnd = function (tint) {
  const gl = GL.gl;
  GL.flush();
  GL.forceBlend = null; GL.mode = null; GL.blend = 'normal';
  gl.disable(gl.BLEND);
  const blurTo = (dst, src, dx, dy) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h);
    gl.useProgram(GL.blur.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex); gl.uniform1i(GL.blur.u.uTex, 0);
    gl.uniform2f(GL.blur.u.uDir, dx, dy);
    fullQuad(GL.blur, [0, 1, 1, -1], [1, 1]);
  };
  blurTo(GL.bB, GL.sh, 1 / GL.sh.w, 0);
  blurTo(GL.sh, GL.bB, 0, 1 / GL.sh.h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, GL.scene.fb);
  gl.viewport(0, 0, GL.w, GL.h);
  gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO);
  const p = GL.shcomp;
  gl.useProgram(p.p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, GL.sh.tex); gl.uniform1i(p.u.uTex, 0);
  gl.uniform3f(p.u.uTint, tint[0], tint[1], tint[2]);
  fullQuad(p, [0, 1, 1, -1], [1, 1]);
  GL.tex = null;
};
// Mirror image of the scene for water: sprites drawn with GL.mode = {k:'rf', gy, t, a} flip about
// their ground line into a quarter-size buffer that the terrain shader samples under water.
GL.reflBegin = function () {
  const gl = GL.gl;
  GL.flush();
  gl.bindFramebuffer(gl.FRAMEBUFFER, GL.rf.fb);
  gl.viewport(0, 0, GL.rf.w, GL.rf.h);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
};
GL.reflEnd = function () {
  const gl = GL.gl;
  GL.flush();
  GL.mode = null;
  gl.bindFramebuffer(gl.FRAMEBUFFER, GL.scene.fb);
  gl.viewport(0, 0, GL.w, GL.h);
};
// Post chain: bright pass, blur, composite to the screen.
GL.end = function () {
  GL.flush();
  const gl = GL.gl;
  gl.disable(gl.BLEND);
  const pass = (prog, dst, src, setup) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
    gl.viewport(0, 0, dst ? dst.w : GL.w, dst ? dst.h : GL.h);
    gl.useProgram(prog.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex); gl.uniform1i(prog.u.uTex, 0);
    if (setup) setup(prog);
    fullQuad(prog, [0, 1, 1, -1], [1, 1]);
  };
  const lit = (p) => { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, GL.lt.tex); gl.uniform1i(p.u.uLight, 2); gl.uniform1f(p.u.uUseLight, GL.useLight && !GL.off.light ? 1 : 0); gl.activeTexture(gl.TEXTURE0); };
  pass(GL.bright, GL.bA, GL.scene, lit);
  pass(GL.blur, GL.bB, GL.bA, (p) => gl.uniform2f(p.u.uDir, 1.5 / GL.bA.w, 0));
  pass(GL.blur, GL.bA, GL.bB, (p) => gl.uniform2f(p.u.uDir, 0, 1.5 / GL.bA.h));
  if (GL.off.post) { pass(GL.plain, null, GL.scene); GL.tex = null; GL.useLight = false; return; }
  pass(GL.final, null, GL.scene, (p) => {
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, GL.off.bloom ? GL.black() : GL.bA.tex); gl.uniform1i(p.u.uBloom, 1);
    gl.activeTexture(gl.TEXTURE0);
    if (p.u.uTime) gl.uniform1f(p.u.uTime, GL.time);
    const f = GL.fx;
    gl.uniform1f(p.u.uShaft, f.shaft); gl.uniform3f(p.u.uGrade, f.grade[0], f.grade[1], f.grade[2]);
    gl.uniform1f(p.u.uFog, f.fog); gl.uniform1f(p.u.uHaze, f.haze); gl.uniform1f(p.u.uGrain, f.grain); gl.uniform1f(p.u.uFlash, f.flash);
    gl.uniform2f(p.u.uDrift, f.drift[0], f.drift[1]);
    const sc = f.scroll || { p: [0, 0], d: [0, 0] }, b = f.b || f;
    if (p.u.uScrollP) { gl.uniform2f(p.u.uScrollP, sc.p[0], sc.p[1]); gl.uniform2f(p.u.uScrollD, sc.d[0], sc.d[1]); gl.uniform4f(p.u.uFx2, b.shaft, b.fog, b.haze, b.flash); gl.uniform3f(p.u.uGrade2, b.grade[0], b.grade[1], b.grade[2]); }
    if (p.u.uPx) gl.uniform2f(p.u.uPx, GL.w, GL.h);
    lit(p);
  });
  GL.tex = null;
  GL.useLight = false;
};
})(globalThis.HH = globalThis.HH || {});
