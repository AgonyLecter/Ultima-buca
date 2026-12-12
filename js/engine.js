'use strict';
// ============================================================
//  ENGINE "LAMPADA" v2 — renderer WebGL per FOUL.
//  Risoluzione piena + antialiasing, shadow map della lampada,
//  tone mapping filmico. Niente filtri che stancano gli occhi.
//  Creato da AgonyApp.
// ============================================================

// ---------- matematica ----------
const M4 = {
  persp(fov, a, n, f) { const t = 1 / Math.tan(fov / 2), m = new Float32Array(16); m[0] = t / a; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m; },
  look(e, c, u) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
  },
  mul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
  inv(a) {
    const o = new Float32Array(16);
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7],
      a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11], a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11,
      b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30,
      b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!d) return o; d = 1 / d;
    o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d; o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
    o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d; o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
    o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d; o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
    o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d; o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
    return o;
  },
  model(x, y, z, r, s = 1) {
    const m = new Float32Array(16);
    if (r) { m[0] = r[0] * s; m[1] = r[1] * s; m[2] = r[2] * s; m[4] = r[3] * s; m[5] = r[4] * s; m[6] = r[5] * s; m[8] = r[6] * s; m[9] = r[7] * s; m[10] = r[8] * s; }
    else { m[0] = m[5] = m[10] = s; }
    m[12] = x; m[13] = y; m[14] = z; m[15] = 1; return m;
  }
};
const M3 = {
  axis(x, y, z, a) { const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c]; },
  mul(a, b) { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[j] * b[i * 3] + a[3 + j] * b[i * 3 + 1] + a[6 + j] * b[i * 3 + 2]; return o; },
  ortho(m) {
    let x = [m[0], m[1], m[2]], y = [m[3], m[4], m[5]]; let l = Math.hypot(...x); x = x.map(v => v / l);
    const d = x[0] * y[0] + x[1] * y[1] + x[2] * y[2]; y = y.map((v, i) => v - d * x[i]); l = Math.hypot(...y); y = y.map(v => v / l);
    const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; return [...x, ...y, ...z];
  },
  basis(zx, zy, zz) {
    let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = zz, xy = 0, xz = -zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return [xx, xy, xz, yx, yy, yz, zx, zy, zz];
  },
  basisY(yx, yy, yz) {
    let l = Math.hypot(yx, yy, yz); yx /= l; yy /= l; yz /= l;
    const ax = Math.abs(yy) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let zx = yy * ax[2] - yz * ax[1], zy = yz * ax[0] - yx * ax[2], zz = yx * ax[1] - yy * ax[0];
    l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    const xx = yy * zz - yz * zy, xy = yz * zx - yx * zz, xz = yx * zy - yy * zx;
    return [xx, xy, xz, yx, yy, yz, zx, zy, zz];
  }
};

// ---------- geometria in CPU (per modellare) ----------
const Geo = {
  box(sx, sy, sz) {
    const P = [], N = [], I = [], h = [sx / 2, sy / 2, sz / 2];
    for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const u = n[1] !== 0 ? [1, 0, 0] : [0, 1, 0];
      const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      const b = P.length / 3;
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let k = 0; k < 3; k++) P.push((n[k] + u[k] * a + v[k] * c) * h[k]); N.push(...n); }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    return { P, N, I };
  },
  sphere(sg = 18, rg = 12) {
    const P = [], N = [], I = [];
    for (let j = 0; j <= rg; j++) { const t = j / rg * Math.PI; for (let i = 0; i <= sg; i++) { const p = i / sg * Math.PI * 2; const x = Math.sin(t) * Math.cos(p), y = Math.cos(t), z = Math.sin(t) * Math.sin(p); P.push(x, y, z); N.push(x, y, z); } }
    for (let j = 0; j < rg; j++) for (let i = 0; i < sg; i++) { const a = j * (sg + 1) + i, b = a + sg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    return { P, N, I };
  },
  lathe(prof, sg = 32) {
    const P = [], N = [], I = [];
    for (let j = 0; j < prof.length; j++) for (let i = 0; i <= sg; i++) { const a = i / sg * Math.PI * 2; P.push(Math.cos(a) * prof[j][0], prof[j][1], Math.sin(a) * prof[j][0]); N.push(0, 1, 0); }
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < sg; i++) { const a = j * (sg + 1) + i, b = a + sg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    return Geo.smooth({ P, N, I });
  },
  capsule(r0, r1, L, sg = 14) {
    const prof = [];
    for (let k = 0; k <= 5; k++) { const a = Math.PI / 2 * (1 - k / 5); prof.push([Math.cos(a) * r1, L + Math.sin(a) * r1]); }
    for (let k = 0; k <= 5; k++) { const a = -Math.PI / 2 * (k / 5); prof.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
    return Geo.lathe(prof, sg);
  },
  smooth(g) {
    const key = i => Math.round(g.P[i * 3] * 1e4) + ',' + Math.round(g.P[i * 3 + 1] * 1e4) + ',' + Math.round(g.P[i * 3 + 2] * 1e4);
    const n = g.P.length / 3, acc = new Map(), ks = new Array(n);
    for (let i = 0; i < n; i++) { ks[i] = key(i); if (!acc.has(ks[i])) acc.set(ks[i], [0, 0, 0]); }
    for (let t = 0; t < g.I.length; t += 3) {
      const a = g.I[t] * 3, b = g.I[t + 1] * 3, c = g.I[t + 2] * 3, P = g.P;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const v of [g.I[t], g.I[t + 1], g.I[t + 2]]) { const s = acc.get(ks[v]); s[0] += nx; s[1] += ny; s[2] += nz; }
    }
    let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += g.P[i * 3]; cy += g.P[i * 3 + 1]; cz += g.P[i * 3 + 2]; } cx /= n; cy /= n; cz /= n;
    let sgn = 0; for (let i = 0; i < n; i++) { const s = acc.get(ks[i]); sgn += s[0] * (g.P[i * 3] - cx) + s[1] * (g.P[i * 3 + 1] - cy) + s[2] * (g.P[i * 3 + 2] - cz); }
    const f = sgn < 0 ? -1 : 1;
    g.N = new Array(n * 3);
    for (let i = 0; i < n; i++) { const s = acc.get(ks[i]); const l = Math.hypot(...s) || 1; g.N[i * 3] = f * s[0] / l; g.N[i * 3 + 1] = f * s[1] / l; g.N[i * 3 + 2] = f * s[2] / l; }
    return g;
  },
  xf(g, r, t = [0, 0, 0]) {
    const P = [], N = [];
    const [a, b, c, d, e, f, gg, h, k] = r;
    const A = e * k - f * h, B = -(d * k - f * gg), C = d * h - e * gg, D = -(b * k - c * h), E = a * k - c * gg, F = -(a * h - b * gg), G = b * f - c * e, H = -(a * f - c * d), K = a * e - b * d;
    for (let i = 0; i < g.P.length; i += 3) {
      const x = g.P[i], y = g.P[i + 1], z = g.P[i + 2];
      P.push(r[0] * x + r[3] * y + r[6] * z + t[0], r[1] * x + r[4] * y + r[7] * z + t[1], r[2] * x + r[5] * y + r[8] * z + t[2]);
      const nx = g.N[i], ny = g.N[i + 1], nz = g.N[i + 2];
      const ox = A * nx + B * ny + C * nz, oy = D * nx + E * ny + F * nz, oz = G * nx + H * ny + K * nz; const l = Math.hypot(ox, oy, oz) || 1;
      N.push(ox / l, oy / l, oz / l);
    }
    return { P, N, I: g.I.slice() };
  },
  merge(list) {
    const P = [], N = [], I = [];
    for (const g of list) { const b = P.length / 3; for (const v of g.P) P.push(v); for (const v of g.N) N.push(v); for (const i of g.I) I.push(i + b); }
    return { P, N, I };
  }
};
const S3 = (x, y = x, z = x) => [x, 0, 0, 0, y, 0, 0, 0, z];

// ---------- GL ----------
const Engine = (() => {
  const cv = document.getElementById('gl');
  const gl = cv.getContext('webgl', { antialias: true, alpha: false, depth: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) { document.body.innerHTML = '<p style="color:#b33;font:20px monospace;padding:30px">WebGL non disponibile su questo dispositivo.</p>'; throw new Error('no webgl'); }
  const HP = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision > 0 ? 'highp' : 'mediump';
  const DERIV = !!gl.getExtension('OES_standard_derivatives');
  const ANISO = gl.getExtension('EXT_texture_filter_anisotropic');

  function upload(g) {
    if (g.P.length / 3 > 65535) throw new Error('mesh troppo grande');
    const b = { c: g.I.length };
    b.p = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b.p); gl.bufferData(gl.ARRAY_BUFFER, g.P instanceof Float32Array ? g.P : new Float32Array(g.P), gl.STATIC_DRAW);
    b.n = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b.n); gl.bufferData(gl.ARRAY_BUFFER, g.N instanceof Float32Array ? g.N : new Float32Array(g.N), gl.STATIC_DRAW);
    b.i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.I instanceof Uint16Array ? g.I : new Uint16Array(g.I), gl.STATIC_DRAW);
    if (g.T) { b.t = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b.t); gl.bufferData(gl.ARRAY_BUFFER, g.T instanceof Float32Array ? g.T : new Float32Array(g.T), gl.STATIC_DRAW); }
    return b;
  }
  function cone(r0, r1, h, sg = 32) {
    const P = [], N = [], I = [], sl = (r1 - r0) / h, nl = Math.hypot(1, sl);
    for (let i = 0; i <= sg; i++) { const a = i / sg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(c * r0, 0, s * r0, c * r1, -h, s * r1); N.push(c / nl, sl / nl, s / nl, c / nl, sl / nl, s / nl); }
    for (let i = 0; i < sg; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    return { P, N, I };
  }

  function prog(vs, fs) {
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + '\n' + s.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n')); return o; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'aP'); gl.bindAttribLocation(p, 1, 'aN'); gl.bindAttribLocation(p, 2, 'aT'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }

  const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
`;
  const VS = `
attribute vec3 aP;attribute vec3 aN;attribute vec2 aT;
uniform mat4 uVP,uM;
varying vec3 vW,vN,vL;varying vec2 vUV;
void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=mat3(uM[0].xyz,uM[1].xyz,uM[2].xyz)*aN;vL=aP;vUV=aT;gl_Position=uVP*w;}`;

  const VS_SH = `attribute vec3 aP;uniform mat4 uLVP,uM;void main(){gl_Position=uLVP*uM*vec4(aP,1.);}`;
  const FS_SH = `precision ${HP} float;
void main(){float d=gl_FragCoord.z;vec4 r=fract(d*vec4(16777216.,65536.,256.,1.));r-=r.xxyz*vec4(0.,1./256.,1./256.,1./256.);gl_FragColor=r;}`;

  // materiali: 0 colore, 1 panno, 2 bilia, 3 emissivo, 4 legno, 5 muro, 6 pavimento, 7 pelle, 8 stoffa abito
  const FS = `${DERIV ? '#extension GL_OES_standard_derivatives : enable\n#define DERIV 1' : ''}
precision ${HP} float;
varying vec3 vW,vN,vL;varying vec2 vUV;
uniform sampler2D uTA,uTN,uTR;uniform float uTexMode,uTexS,uMetal;
uniform float uMat,uTime,uLI,uStripe,uSpec,uNum,uExpo,uKind,uWet,uEmi;
uniform vec4 uFx;uniform vec3 uFxC;uniform vec4 uBl[10];
uniform vec3 uCol,uCam,uLP;
uniform vec3 uPk[6];
uniform vec4 uEm,uPh;
uniform mat4 uLVP;
uniform sampler2D uSM,uNT;
${NOISE}
float unpack(vec4 c){return dot(c,vec4(1./16777216.,1./65536.,1./256.,1.));}
float shadow(vec3 p,vec3 n){
  vec4 l=uLVP*vec4(p+n*.018,1.);vec3 s=l.xyz/l.w*.5+.5;
  if(s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.)return 1.;
  float r=0.,o=1./1024.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){r+=step(s.z-.0018,unpack(texture2D(uSM,s.xy+vec2(float(i),float(j))*o*1.3)));}
  return r/9.;
}
vec3 perturb(vec3 N,vec3 p,vec2 uv,vec3 nm){
#ifdef DERIV
  vec3 dp1=dFdx(p),dp2=dFdy(p);vec2 du1=dFdx(uv),du2=dFdy(uv);
  vec3 a=cross(dp2,N),b=cross(N,dp1);vec3 T=a*du1.x+b*du2.x,B=a*du1.y+b*du2.y;
  float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));return normalize(mat3(T*iv,-B*iv,N)*nm);
#else
  return N;
#endif
}
float spotF(vec3 p){vec3 d=p-uLP;float l=length(d);float c=dot(d/l,vec3(0.,-1.,0.));return smoothstep(.6,.95,c)*2.6/(1.+.35*l*l);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec3 N=normalize(vN);vec3 V=normalize(uCam-vW);
  vec3 alb=uCol;float spec=uSpec,gloss=60.,wrap=0.;vec3 emi=vec3(0.);float ao=1.;
  int m=int(uMat+.5);
  if(m==1){
    vec2 q=vW.xz;
    float f=fbm(q*70.)*.35+fbm(q*5.)*.65;
    alb=vec3(.020,.115,.050)*(.8+.4*f);
    float st=smoothstep(.62,.72,fbm(q*2.2+vec2(7.,3.)));alb=mix(alb,vec3(.045,.012,.008),st*.55);
    alb*=.9+.2*smoothstep(1.1,0.,length(q*vec2(.75,1.5)));
    spec=.04;gloss=8.;
    if(uWet>0.){float pd=smoothstep(.45,.6,fbm(q*3.+vec2(3.,1.)));alb*=1.-.45*uWet;spec=mix(.04,1.4,uWet*(.4+.6*pd));gloss=mix(8.,140.,uWet);}
  }else if(m==2){
    vec3 l=normalize(vL);vec3 iv=vec3(.80,.74,.60);
    if(uStripe<-.5){alb=iv;alb=mix(alb,vec3(.5,.02,.02),smoothstep(.93,.95,l.z));}
    else{
      alb=(uStripe>.5&&abs(l.y)>.52)?iv:uCol;
      float a=abs(l.x);
      if(a>.82){
        vec2 uv=vec2(l.z*sign(l.x),l.y)/.57*.5+.5;
        float d=smoothstep(.835,.85,a);alb=mix(alb,iv,d);
        float t=texture2D(uNT,vec2((uNum+clamp(uv.x,0.,1.))/16.,1.-clamp(uv.y,0.,1.))).r;
        alb=mix(alb,vec3(.03),t*d);
      }
    }
    spec=1.2;gloss=120.;
    int k=int(uKind+.5);
    if(k==1){alb=mix(vec3(.16,.16,.18),alb,.3);spec=2.6;gloss=220.;}
    else if(k==2){alb=vec3(.10,.20,.24);spec=4.;gloss=320.;emi=vec3(.06,.14,.17)*pow(1.-max(dot(N,V),0.),2.)*2.5;}
    else if(k==3){alb=vec3(.85,.55,.12)*(.85+.15*n2(l.xy*12.));spec=3.5;gloss=160.;}
    else if(k==4){alb=vec3(.84,.80,.74);float d=length(l.xy);
      if(l.z>0.){if(d<.45)alb=vec3(.42,.025,.02)*(.6+.5*n2(vec2(atan(l.y,l.x)*6.,d*20.)));if(d<.2)alb=vec3(.005);}
      if(d>.45||l.z<0.)alb=mix(alb,vec3(.45,.03,.03),smoothstep(.62,.66,n2(l.xy*9.+l.z*7.))*.6);
      spec=2.;gloss=160.;}
    else if(k==5){alb=vec3(.72,.65,.48)*(.8+.2*n2(l.xy*20.));float cr=smoothstep(.03,0.,abs(n2(l.xz*5.+l.y*3.)-.5));alb*=1.-.7*cr;spec=.8;gloss=60.;}
    else if(k==6){alb=vec3(.04,.03,.03);float band=smoothstep(.13,.1,abs(l.y));emi=vec3(1.,.12,.03)*band*(.35+.35*sin(uTime*7.));spec=1.6;gloss=120.;}
  }else if(m==3){alb=vec3(0.);emi=uCol;}
  else if(m==4){
    float g=fbm(vec2((vW.x+vW.z)*1.2,(vW.y*26.+vW.z*8.+vW.x*8.)));
    alb=mix(uCol*.5,uCol,g)*(.85+.3*n2(vW.xz*60.));gloss=40.;
  }else if(m==5){
    float q=vW.x+vW.z;float s=smoothstep(.45,.55,fract(q*4.));
    alb=mix(vec3(.050,.038,.024),vec3(.036,.028,.018),s)*(.6+.6*fbm(vec2(q*2.,vW.y*2.)));
    float drip=smoothstep(.55,.72,fbm(vec2(q*3.,vW.y*.4+n2(vec2(q*8.,0.))*.6)));alb*=1.-.55*drip;
    if(vW.y<-.15){alb=vec3(.035,.016,.009)*(.7+.5*fbm(vec2(q*4.,vW.y*30.)));if(vW.y>-.18)alb*=.5;}
    spec=.05;gloss=10.;
  }else if(m==6){
    float id=floor(vW.z*5.);float off=h21(vec2(id,3.));
    float e=smoothstep(0.,.03,fract(vW.z*5.))*smoothstep(1.,.97,fract(vW.z*5.));
    float j=smoothstep(0.,.008,fract(vW.x*.6+off));
    alb=vec3(.045,.028,.016)*(.6+.7*fbm(vec2(vW.x*2.,id*7.+vW.z)))*(.4+.6*e*j);
    spec=.15;gloss=20.;
  }else if(m==7){float wr=fbm(vW.xz*260.+vW.y*90.);alb=uCol*(.8+.35*fbm(vW.xy*60.+vW.z*20.))*(.85+.3*wr);float vein=smoothstep(.04,0.,abs(fbm(vW.xz*45.+vec2(vW.y*30.))-.5));alb=mix(alb,vec3(.10,.12,.16)*length(uCol)*1.8,vein*.45);wrap=.5;spec=.35;gloss=24.;}
  else if(m==8){alb=uCol*(.85+.3*fbm(vec2(vW.x*30.+vW.z*30.,vW.y*30.)));spec=.18;gloss=12.;wrap=.2;}
  float metal=0.;
  if(uTexMode>.5){
    int tm=int(uTexMode+.5);vec2 uv=vUV;
    if(tm==2)uv=vW.xz*uTexS;else if(tm==3)uv=vec2(vW.x+vW.z,vW.y)*uTexS;
    else if(tm==4){vec3 an=abs(N);uv=(an.x>an.y&&an.x>an.z)?vW.zy:(an.y>an.z?vW.xz:vW.xy);uv*=uTexS;}
    vec3 ta=pow(texture2D(uTA,uv).rgb,vec3(2.2));vec3 nm=texture2D(uTN,uv).xyz*2.-1.;vec4 tr=texture2D(uTR,uv);
    N=perturb(N,vW,uv,nm);
    float rough=tm==1?tr.g:tr.r;
    if(tm==1){alb=ta*uCol;metal=tr.b*uMetal;ao*=mix(1.,tr.r,.8);spec=mix(1.1,.05,rough)+metal*1.5;gloss=mix(180.,5.,rough);}
    else if(m==1){float lu=dot(ta,vec3(.3,.59,.11));alb=mix(alb,vec3(.03,.16,.07)*(.45+lu*2.2),.85);spec=.05;gloss=6.;}
    else if(m==4){alb=ta*1.15*vec3(1.,.8,.65);spec=mix(.9,.1,rough);gloss=mix(90.,10.,rough);}
    else if(m==6){alb=ta*.55;spec=mix(.6,.05,rough);gloss=mix(60.,8.,rough);}
    else if(m==5){alb=ta*mix(.38,.5,step(-.15,vW.y))*vec3(1.,.9,.8);spec=.1;gloss=12.;}
  }
  if((m==1||m==4)&&vW.y>-.05){
    for(int i=0;i<6;i++){vec3 pk=uPk[i];vec2 d=vW.xz-pk.xy;float r=length(d);float pr=abs(pk.z);float rn=r/pr;
      if(pk.z<0.){if(rn<1.08){float tth=abs(fract(d.x/pr*3.5)-.5)*2.;float yy=d.y/pr;
          alb=vec3(.10,.015,.012);spec=.3;
          if(abs(yy)<.5-.28*tth)alb=vec3(.58,.5,.36)*(.8+.2*n2(d*300.));
          if(abs(yy-(tth-.5)*.2)<.045)alb=vec3(.01,0.,0.);
          gloss=40.;}
      }else if(rn<1.45){float an=atan(d.y,d.x);float t=fract(an*11./6.2832+pk.x*3.);float tooth=1.+.3*pow(1.-abs(2.*t-1.),1.5);
        if(rn<1.){alb=vec3(.02,.0,.002)*rn*rn;spec=0.;emi=vec3(.012,0.,0.)*(1.-rn);ao=rn*.5;}
        else if(rn<tooth){alb=vec3(.55,.48,.34)*(.75+.25*n2(vec2(an*30.,rn*12.)));spec=.6;gloss=50.;}
        else if(rn<tooth+.08){ao=.5;}
      }}
  }
  if((m==1||m==4||m==6)&&vW.y>-.9){
    for(int i=0;i<10;i++){vec4 b=uBl[i];if(b.w>0.){float d=length(vW.xz-b.xy)/b.z;d+=(fbm(vW.xz*18.+float(i)*7.)-.5)*.7;
      float k=smoothstep(1.,.75,d)*b.w;float dr=step(.45,fbm(vW.xz*60.+float(i)))*smoothstep(1.6,1.,d)*b.w*.8;k=max(k,dr);
      if(k>0.){alb=mix(alb,vec3(.075,.002,.002)*(.6+.5*fbm(vW.xz*40.)),k);spec=mix(spec,1.6,k);gloss=mix(gloss,90.,k);}}}
  }
  vec3 L=uLP-vW;float ld=length(L);L/=ld;
  float sh=shadow(vW,N);
  float sp=spotF(vW)*uLI;
  float df=max((dot(N,L)+wrap)/(1.+wrap),0.);
  vec3 lc=vec3(1.,.78,.5);
  vec3 col=alb*(vec3(.0022,.002,.0026)*ao+lc*df*sp*sh*ao);
  vec3 H=normalize(L+V);
  col+=mix(lc,lc*alb*4.,metal)*pow(max(dot(N,H),0.),gloss)*spec*sp*sh*(gloss/60.+.3)*.5;
  vec3 eL=uEm.xyz-vW;float ed=length(eL);col+=alb*vec3(1.,.3,.06)*uEm.w*max(dot(N,eL/ed)+.2,0.)/(1.+300.*ed*ed);
  vec3 pL=uPh.xyz-vW;float pd=length(pL);col+=alb*vec3(1.,.03,.015)*uPh.w*(.3+.7*max(dot(N,pL/pd),0.))/(1.+1.2*pd*pd);
  if(m==8||m==7&&uCol.r<.1)col+=vec3(.022,.004,.003)*pow(1.-max(dot(N,V),0.),4.);
  vec3 fL=uFx.xyz-vW;float fd=length(fL);col+=alb*uFxC*uFx.w*max(dot(N,fL/fd)+.2,0.)/(1.+8.*fd*fd);
  col+=emi+alb*uEmi;
  col=aces(col*uExpo);
  gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.);
}`;

  const FS_CONE = `precision ${HP} float;
varying vec3 vW,vN,vL;
uniform vec3 uCam;uniform float uTime,uLI,uH;
${NOISE}
void main(){vec3 N=normalize(vN);vec3 V=normalize(uCam-vW);float f=abs(dot(N,V));float h=clamp(-vL.y/uH,0.,1.);
  float sm=fbm(vW.xz*2.+vec2(uTime*.05,-uTime*.04)+vec2(vW.y*1.5,-vW.y*1.1));
  float a=f*f*f*(1.-h*.9)*(.25+sm*sm*1.4)*.05*uLI;
  gl_FragColor=vec4(vec3(1.,.8,.55)*a,1.);}`;

  const FS_SMOKE = `precision ${HP} float;
varying vec3 vW,vN,vL;
uniform float uTime,uA;uniform vec3 uTint;
${NOISE}
void main(){vec2 p=vL.xy;float r=length(p);
  float n=fbm(p*2.5+vec2(0.,-uTime*.35))*fbm(p*5.+vec2(uTime*.15,-uTime*.6));
  float a=smoothstep(1.,.15,r)*n*uA;
  gl_FragColor=vec4(uTint*a,1.);}`;
  const FS_GLOW = `precision ${HP} float;
varying vec3 vW,vN,vL;uniform float uA;uniform vec3 uTint;
void main(){float r=length(vL.xy);float a=exp(-r*r*5.)*.6+exp(-r*r*40.)*.6;gl_FragColor=vec4(uTint*a*uA*smoothstep(1.,.8,r),1.);}`;

  const FS_PART = `precision ${HP} float;
varying vec3 vW,vN,vL;uniform float uA,uShape;uniform vec3 uTint;
void main(){vec2 p=vL.xy;float r=length(p);float a;
  if(uShape>1.5){a=step(abs(p.x),.25)*step(abs(p.y),1.);}            // scheggia
  else if(uShape>.5){a=smoothstep(1.,.0,r);a*=a;}                     // morbida
  else{a=smoothstep(1.,.7,r);}                                         // goccia piena
  a*=uA;gl_FragColor=vec4(uTint*a,a);}`;
  const VS_Q = `attribute vec3 aP;varying vec2 vUv;void main(){vUv=aP.xy*.5+.5;gl_Position=vec4(aP.xy,0.,1.);}`;
  const FS_VIG = `precision mediump float;varying vec2 vUv;uniform float uTen;uniform vec2 uAsp;
void main(){vec2 c=(vUv-.5)*uAsp;float v=smoothstep(.95-uTen*.25,.25,length(c));gl_FragColor=vec4(vec3(mix(.25,1.,v)),1.);}`;
  const FS_FLASH = `precision mediump float;uniform vec4 uFlash;void main(){gl_FragColor=uFlash;}`;

  const P = {
    scene: prog(VS, FS), sh: prog(VS_SH, FS_SH), part: prog(VS, FS_PART), cone: prog(VS, FS_CONE), smoke: prog(VS, FS_SMOKE), glow: prog(VS, FS_GLOW),
    vig: prog(VS_Q, FS_VIG), flash: prog(VS_Q, FS_FLASH)
  };
  const quad = upload({ P: [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], N: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], I: [0, 1, 2, 0, 2, 3] });

  const SM = 1024;
  const smTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, smTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SM, SM, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const smRB = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, smRB); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SM, SM);
  const smFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, smFB);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, smTex, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, smRB);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const numTex = gl.createTexture();
  (function () {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 64); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = 'bold 34px Georgia, "Noto Serif", serif';
    for (let n = 1; n < 16; n++) x.fillText(String(n), n * 64 + 32, 34);
    gl.bindTexture(gl.TEXTURE_2D, numTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  })();

  // ---------- texture ----------
  const texCache = {};
  function tex(url) {
    if (texCache[url]) return texCache[url];
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 255, 255]));
    const im = new Image(); im.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      const pot = (im.width & (im.width - 1)) === 0 && (im.height & (im.height - 1)) === 0;
      if (pot) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); }
      else { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (ANISO) gl.texParameterf(gl.TEXTURE_2D, ANISO.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      t.ready = true;
    };
    im.src = url; texCache[url] = t; return t;
  }
  // ---------- caricatore glTF (mesh + materiali PBR) ----------
  async function gltf(base, file = 'model.gltf') {
    const J = await (await fetch(base + file)).json();
    const bufs = await Promise.all(J.buffers.map(async b => new Uint8Array(await (await fetch(base + b.uri)).arrayBuffer())));
    const acc = i => {
      const a = J.accessors[i], v = J.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
      const C = a.componentType === 5126 ? Float32Array : a.componentType === 5123 ? Uint16Array : a.componentType === 5125 ? Uint32Array : Uint8Array;
      const bpe = C.BYTES_PER_ELEMENT, stride = v.byteStride || n * bpe, off = (v.byteOffset || 0) + (a.byteOffset || 0), src = bufs[v.buffer];
      const out = new C(a.count * n), dv = new DataView(src.buffer, src.byteOffset);
      for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) { const o = off + k * stride + c * bpe; out[k * n + c] = C === Float32Array ? dv.getFloat32(o, true) : C === Uint16Array ? dv.getUint16(o, true) : C === Uint32Array ? dv.getUint32(o, true) : dv.getUint8(o); }
      return out;
    };
    const texOf = ti => ti == null ? null : tex(base + J.images[J.textures[ti.index].source].uri);
    const mats = (J.materials || []).map(m => { const p = m.pbrMetallicRoughness || {}; return { name: m.name, a: texOf(p.baseColorTexture), n: texOf(m.normalTexture), r: texOf(p.metallicRoughnessTexture), col: (p.baseColorFactor || [1, 1, 1, 1]).slice(0, 3), metal: p.metallicFactor ?? 1, alpha: m.alphaMode }; });
    const out = [];
    const local = n => { if (n.matrix) return new Float32Array(n.matrix); const t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1]; const [x, y, z, w] = q; const r = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]; return new Float32Array([r[0] * s[0], r[1] * s[0], r[2] * s[0], 0, r[3] * s[1], r[4] * s[1], r[5] * s[1], 0, r[6] * s[2], r[7] * s[2], r[8] * s[2], 0, t[0], t[1], t[2], 1]); };
    const walk = (ni, parent) => {
      const n = J.nodes[ni], M = M4.mul(parent, local(n));
      if (n.mesh != null) for (const p of J.meshes[n.mesh].primitives) {
        const g = { P: acc(p.attributes.POSITION), N: p.attributes.NORMAL != null ? acc(p.attributes.NORMAL) : null, T: p.attributes.TEXCOORD_0 != null ? acc(p.attributes.TEXCOORD_0) : null, I: acc(p.indices) };
        if (!g.N) { g.N = new Float32Array(g.P.length); }
        if (g.I instanceof Uint32Array) g.I = new Uint16Array(g.I);
        out.push({ name: n.name, mesh: upload(g), M, mat: mats[p.material] || { col: [.5, .5, .5], metal: 0 } });
      }
      for (const c of n.children || []) walk(c, M);
    };
    const id = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    for (const ni of J.scenes[J.scene || 0].nodes) walk(ni, id);
    return out;
  }

  const solid = c => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(c)); return t; };
  const flatN = solid([128, 128, 255, 255]), white = solid([255, 200, 0, 255]);
  let scrW = 0, scrH = 0, scale = 1;
  function resize(s) {
    if (s) scale = s;
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * scale;
    scrW = Math.round(innerWidth * dpr); scrH = Math.round(innerHeight * dpr);
    cv.width = scrW; cv.height = scrH;
    return { scrW, scrH, scale };
  }

  function bindMesh(m) {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.p); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.n); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(1);
    if (m.t) { gl.bindBuffer(gl.ARRAY_BUFFER, m.t); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(2); } else { gl.disableVertexAttribArray(2); gl.vertexAttrib2f(2, 0, 0); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
  }
  function billboards(pr, list, vp, time) {
    if (!list.length) return;
    const s = P[pr]; gl.useProgram(s.p); bindMesh(quad); gl.uniformMatrix4fv(s.u.uVP, false, vp);
    if (s.u.uTime) gl.uniform1f(s.u.uTime, time);
    for (const k of list) { gl.uniform1f(s.u.uA, k.a); gl.uniform3fv(s.u.uTint, k.tint); gl.uniformMatrix4fv(s.u.uM, false, k.M); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); }
  }

  function render(f) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, smFB); gl.viewport(0, 0, SM, SM);
    gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    let s = P.sh; gl.useProgram(s.p); gl.uniformMatrix4fv(s.u.uLVP, false, f.lvp);
    let last = null;
    for (const o of f.objs) { if (o.hide || o.noCast) continue; if (o.mesh !== last) { bindMesh(o.mesh); last = o.mesh; } gl.uniformMatrix4fv(s.u.uM, false, o.M); gl.drawElements(gl.TRIANGLES, o.mesh.c, gl.UNSIGNED_SHORT, 0); }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, scrW, scrH);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    s = P.scene; gl.useProgram(s.p); const u = s.u;
    gl.uniformMatrix4fv(u.uVP, false, f.vp); gl.uniformMatrix4fv(u.uLVP, false, f.lvp); gl.uniform3fv(u.uCam, f.cam); gl.uniform3fv(u.uLP, f.lp);
    gl.uniform1f(u.uLI, f.li); gl.uniform1f(u.uTime, f.time); gl.uniform3fv(u.uPk, f.pockets);
    gl.uniform4fv(u.uEm, f.ember); gl.uniform4fv(u.uPh, f.phone); gl.uniform1f(u.uExpo, f.expo); gl.uniform1f(u.uWet, f.wet || 0); gl.uniform4fv(u.uBl, f.blood); gl.uniform4fv(u.uFx, f.fx); gl.uniform3fv(u.uFxC, f.fxc);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, smTex); gl.uniform1i(u.uSM, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, numTex); gl.uniform1i(u.uNT, 1);
    gl.uniform1i(u.uTA, 2); gl.uniform1i(u.uTN, 3); gl.uniform1i(u.uTR, 4);
    last = null;
    for (const o of f.objs) {
      if (o.hide) continue;
      if (o.mesh !== last) { bindMesh(o.mesh); last = o.mesh; }
      gl.uniformMatrix4fv(u.uM, false, o.M); gl.uniform1f(u.uMat, o.mat); gl.uniform3fv(u.uCol, o.col);
      if (o.tex && o.tex.a) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, o.tex.a); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, o.tex.n || flatN); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, o.tex.r || white); gl.uniform1f(u.uTexMode, o.tex.mode); gl.uniform1f(u.uTexS, o.tex.s || 1); gl.uniform1f(u.uMetal, o.tex.metal ?? 1); }
      else gl.uniform1f(u.uTexMode, 0);
      gl.uniform1f(u.uSpec, o.spec || 0); gl.uniform1f(u.uStripe, o.stripe || 0); gl.uniform1f(u.uNum, o.num || 0); gl.uniform1f(u.uKind, o.kind || 0); gl.uniform1f(u.uEmi, o.emi || 0);
      gl.drawElements(gl.TRIANGLES, o.mesh.c, gl.UNSIGNED_SHORT, 0);
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    s = P.cone; gl.useProgram(s.p);
    gl.uniformMatrix4fv(s.u.uVP, false, f.vp); gl.uniform3fv(s.u.uCam, f.cam); gl.uniform1f(s.u.uTime, f.time); gl.uniform1f(s.u.uLI, f.li);
    for (const c of f.cones) { bindMesh(c.mesh); gl.uniform1f(s.u.uH, c.h); gl.uniformMatrix4fv(s.u.uM, false, c.M); gl.drawElements(gl.TRIANGLES, c.mesh.c, gl.UNSIGNED_SHORT, 0); }
    billboards('smoke', f.smokes, f.vp, f.time);
    if (f.parts.length) {
      s = P.part; gl.useProgram(s.p); bindMesh(quad); gl.uniformMatrix4fv(s.u.uVP, false, f.vp);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const k of f.parts) if (!k.add) { gl.uniform1f(s.u.uA, k.a); gl.uniform1f(s.u.uShape, k.shape); gl.uniform3fv(s.u.uTint, k.tint); gl.uniformMatrix4fv(s.u.uM, false, k.M); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); }
      gl.blendFunc(gl.ONE, gl.ONE);
      for (const k of f.parts) if (k.add) { gl.uniform1f(s.u.uA, k.a); gl.uniform1f(s.u.uShape, k.shape); gl.uniform3fv(s.u.uTint, k.tint); gl.uniformMatrix4fv(s.u.uM, false, k.M); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); }
    }
    billboards('glow', f.glows, f.vp, f.time);
    gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
    s = P.vig; gl.useProgram(s.p); bindMesh(quad); gl.uniform1f(s.u.uTen, f.ten); gl.uniform2f(s.u.uAsp, scrW / scrH, 1);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    if (f.flash[3] > 0.003) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); s = P.flash; gl.useProgram(s.p); gl.uniform4fv(s.u.uFlash, f.flash); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
  }

  return { gl, cv, upload, cone, quad, resize, render, tex, gltf, get size() { return [scrW, scrH]; } };
})();
