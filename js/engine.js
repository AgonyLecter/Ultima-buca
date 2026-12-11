'use strict';
// ============================================================
//  ENGINE "LAMPADA" — renderer WebGL scritto a mano per FOUL.
//  Scena 3D a bassa risoluzione -> post-processing CRT/dither.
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
  // matrice modello: traslazione + rotazione 3x3 (colonne) + scala uniforme
  model(x, y, z, r, s = 1) {
    const m = new Float32Array(16);
    if (r) { m[0] = r[0] * s; m[1] = r[1] * s; m[2] = r[2] * s; m[4] = r[3] * s; m[5] = r[4] * s; m[6] = r[5] * s; m[8] = r[6] * s; m[9] = r[7] * s; m[10] = r[8] * s; }
    else { m[0] = m[5] = m[10] = s; }
    m[12] = x; m[13] = y; m[14] = z; m[15] = 1; return m;
  }
};
const M3 = {
  id() { return [1, 0, 0, 0, 1, 0, 0, 0, 1]; },
  axis(x, y, z, a) { const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c]; },
  mul(a, b) { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[j] * b[i * 3] + a[3 + j] * b[i * 3 + 1] + a[6 + j] * b[i * 3 + 2]; return o; },
  ortho(m) { // ri-ortonormalizza (evita deriva numerica)
    let x = [m[0], m[1], m[2]], y = [m[3], m[4], m[5]]; let l = Math.hypot(...x); x = x.map(v => v / l);
    const d = x[0] * y[0] + x[1] * y[1] + x[2] * y[2]; y = y.map((v, i) => v - d * x[i]); l = Math.hypot(...y); y = y.map(v => v / l);
    const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; return [...x, ...y, ...z];
  },
  basis(zx, zy, zz) { // terna con asse z dato
    let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = zz, xy = 0, xz = -zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return [xx, xy, xz, yx, yy, yz, zx, zy, zz];
  }
};

// ---------- GL ----------
const Engine = (() => {
  const cv = document.getElementById('gl');
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  if (!gl) { document.body.innerHTML = '<p style="color:#b33;font:20px monospace;padding:30px">WebGL non disponibile su questo dispositivo.</p>'; throw new Error('no webgl'); }
  const HP = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision > 0 ? 'highp' : 'mediump';

  function mesh(pos, nor, idx) {
    const b = { c: idx.length };
    b.p = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b.p); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    b.n = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b.n); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(nor), gl.STATIC_DRAW);
    b.i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return b;
  }
  function box(sx, sy, sz) {
    const P = [], N = [], I = [], h = [sx / 2, sy / 2, sz / 2];
    for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const u = n[1] !== 0 ? [1, 0, 0] : [0, 1, 0];
      const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      const b = P.length / 3;
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let k = 0; k < 3; k++) P.push((n[k] + u[k] * a + v[k] * c) * h[k]); N.push(...n); }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    return mesh(P, N, I);
  }
  function sphere(sg = 18, rg = 12) {
    const P = [], N = [], I = [];
    for (let j = 0; j <= rg; j++) { const t = j / rg * Math.PI; for (let i = 0; i <= sg; i++) { const p = i / sg * Math.PI * 2; const x = Math.sin(t) * Math.cos(p), y = Math.cos(t), z = Math.sin(t) * Math.sin(p); P.push(x, y, z); N.push(x, y, z); } }
    for (let j = 0; j < rg; j++) for (let i = 0; i < sg; i++) { const a = j * (sg + 1) + i, b = a + sg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    return mesh(P, N, I);
  }
  function cone(r0, r1, h, sg = 28) {
    const P = [], N = [], I = [], sl = (r1 - r0) / h, nl = Math.hypot(1, sl);
    for (let i = 0; i <= sg; i++) { const a = i / sg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(c * r0, 0, s * r0, c * r1, -h, s * r1); N.push(c / nl, sl / nl, s / nl, c / nl, sl / nl, s / nl); }
    for (let i = 0; i < sg; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    return mesh(P, N, I);
  }

  function prog(vs, fs) {
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + '\n' + s.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n')); return o; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'aP'); gl.bindAttribLocation(p, 1, 'aN'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); const nm = info.name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }

  const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
`;
  const VS = `
attribute vec3 aP;attribute vec3 aN;
uniform mat4 uVP,uM;
varying vec3 vW,vN,vL;
void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=mat3(uM[0].xyz,uM[1].xyz,uM[2].xyz)*aN;vL=aP;gl_Position=uVP*w;}`;

  // materiali: 0 colore, 1 panno, 2 bilia, 3 emissivo, 4 legno, 5 muro, 6 pavimento, 7 pelle
  const FS = `precision ${HP} float;
varying vec3 vW,vN,vL;
uniform float uMat,uTime,uLI,uStripe,uSpec,uR;
uniform vec3 uCol,uCam,uLP;
uniform vec4 uB[16];
uniform vec3 uPk[6];
uniform vec4 uEm,uPh;
${NOISE}
float spotF(vec3 p){vec3 d=p-uLP;float l=length(d);float c=dot(d/l,vec3(0.,-1.,0.));return smoothstep(.36,.95,c)*3.6/(1.+.4*l*l);}
float ballSh(vec3 p){float s=1.;for(int i=0;i<16;i++){vec4 b=uB[i];if(b.w>.5){
  vec3 sp=uLP+(b.xyz-uLP)*((p.y-uLP.y)/(b.y-uLP.y));
  float d=length(p.xz-sp.xz);s*=mix(.15,1.,smoothstep(uR*.55,uR*1.6,d));
  float c=length(p.xz-b.xz);s*=mix(.35,1.,smoothstep(0.,uR*1.1,c));}}return s;}
void main(){
  vec3 N=normalize(vN);vec3 V=normalize(uCam-vW);
  vec3 alb=uCol;float spec=uSpec;float sh=1.;vec3 emi=vec3(0.);
  int m=int(uMat+.5);
  if(m==1){
    vec2 q=vW.xz;
    float f=fbm(q*55.)*.45+fbm(q*4.)*.55;
    alb=vec3(.030,.19,.095)*(.65+.7*f);
    float st=smoothstep(.60,.70,fbm(q*2.1+vec2(7.,3.)));alb=mix(alb,vec3(.09,.025,.015),st*.5);
    float st2=smoothstep(.72,.76,fbm(q*6.+vec2(1.,8.)));alb=mix(alb,vec3(.12,.12,.10),st2*.35);
    alb*=.8+.35*smoothstep(1.1,0.,length(q*vec2(.75,1.5)));
    sh=ballSh(vW);
  }else if(m==2){
    vec3 l=normalize(vL);vec3 iv=vec3(.86,.82,.70);
    if(uStripe<-.5){alb=iv;alb=mix(alb,vec3(.55,.03,.03),smoothstep(.92,.94,l.z));}
    else{alb=(uStripe>.5&&abs(l.y)>.5)?iv:uCol;float a=abs(l.x);alb=mix(alb,iv,smoothstep(.84,.86,a));alb=mix(alb,vec3(.05),smoothstep(.95,.96,a)*.9);}
  }else if(m==3){alb=vec3(0.);emi=uCol;}
  else if(m==4){
    float g=fbm(vec2((vW.x+vW.z)*1.5,(vW.y*30.+vW.z*9.+vW.x*9.)));
    alb=mix(uCol*.45,uCol,g)*(.8+.4*n2(vW.xz*90.));
  }else if(m==5){
    float q=vW.x+vW.z;float s=step(.5,fract(q*5.));
    alb=mix(vec3(.12,.095,.06),vec3(.085,.07,.045),s)*(.55+.7*fbm(vec2(q*2.,vW.y*2.)));
    float drip=smoothstep(.55,.7,fbm(vec2(q*3.,vW.y*.4+n2(vec2(q*8.,0.))*.6)));alb*=1.-.6*drip;
    if(vW.y<-.15){alb=vec3(.07,.035,.02)*(.7+.5*fbm(vec2(q*4.,vW.y*30.)));if(vW.y>-.19)alb*=.4;}
  }else if(m==6){
    float id=floor(vW.z*5.);float off=h21(vec2(id,3.));
    float e=smoothstep(0.,.04,fract(vW.z*5.))*smoothstep(1.,.96,fract(vW.z*5.));
    float j=smoothstep(0.,.01,fract(vW.x*.6+off))*1.;
    alb=vec3(.075,.05,.032)*(.55+.8*fbm(vec2(vW.x*2.,id*7.+vW.z)))*(.35+.65*e*j);
    float st=smoothstep(.62,.7,fbm(vW.xz*1.3));alb=mix(alb,vec3(.03,.008,.005),st*.7);
  }else if(m==7){alb=uCol*(.8+.4*fbm(vW.xy*40.));}
  if((m==1||m==4)&&vW.y>-.05){
    for(int i=0;i<6;i++){vec3 pk=uPk[i];vec2 d=vW.xz-pk.xy;float r=length(d);float rn=r/pk.z;
      if(rn<1.4){float an=atan(d.y,d.x);float t=fract(an*9./6.2832+pk.x);float tooth=1.+.38*(1.-abs(2.*t-1.));
        if(rn<1.){alb=vec3(.05,.0,.005)*rn;spec=0.;sh=.2;emi=vec3(.02,0.,0.)*(1.-rn);}
        else if(rn<tooth){alb=vec3(.72,.64,.48)*(.6+.4*n2(vec2(an*25.,rn*9.)));spec=.5;}
        else if(rn<tooth+.06){alb*=.3;}
      }}
  }
  vec3 L=uLP-vW;float ld=length(L);L/=ld;
  float sp=spotF(vW)*uLI;
  float df=max(dot(N,L),0.);
  vec3 lc=vec3(1.,.80,.52);
  vec3 col=alb*(vec3(.02,.018,.024)+lc*df*sp*sh);
  vec3 H=normalize(L+V);
  col+=lc*pow(max(dot(N,H),0.),70.)*spec*sp*sh;
  col+=alb*.10*pow(1.-max(dot(N,V),0.),3.)*sp;
  vec3 eL=uEm.xyz-vW;float ed=length(eL);col+=alb*vec3(1.,.32,.07)*uEm.w*max(dot(N,eL/ed),0.)/(1.+60.*ed*ed);
  vec3 pL=uPh.xyz-vW;float pd=length(pL);col+=alb*vec3(1.,.04,.02)*uPh.w*(.3+.7*max(dot(N,pL/pd),0.))/(1.+1.2*pd*pd);
  col+=emi;
  gl_FragColor=vec4(col,1.);
}`;

  // cono di luce volumetrico con fumo
  const FS_CONE = `precision ${HP} float;
varying vec3 vW,vN,vL;
uniform vec3 uCam;uniform float uTime,uLI,uH;
${NOISE}
void main(){vec3 N=normalize(vN);vec3 V=normalize(uCam-vW);float f=abs(dot(N,V));float h=clamp(-vL.y/uH,0.,1.);
  float sm=fbm(vW.xz*2.5+vec2(uTime*.07,-uTime*.05)+vec2(vW.y*1.7,vW.y*-1.3));
  float sm2=fbm(vW.xy*4.-vec2(0.,uTime*.12));
  float a=f*f*(1.-h*.85)*(.15+1.3*sm*sm2)*.11*uLI;
  gl_FragColor=vec4(vec3(1.,.78,.48)*a,1.);}`;

  // fumo di sigaretta (billboard)
  const FS_SMOKE = `precision ${HP} float;
varying vec3 vW,vN,vL;
uniform float uTime,uA;
${NOISE}
void main(){vec2 p=vL.xy;float r=length(p*vec2(1.,.6));
  float n=fbm(p*3.+vec2(0.,-uTime*.4))*fbm(p*6.+vec2(uTime*.2,-uTime*.7));
  float a=smoothstep(1.,.1,r)*n*uA*smoothstep(-1.,-.6,p.y);
  gl_FragColor=vec4(vec3(.5,.45,.42)*a,1.);}`;

  const VS_POST = `attribute vec3 aP;varying vec2 vUv;void main(){vUv=aP.xy*.5+.5;gl_Position=vec4(aP.xy,0.,1.);}`;
  const FS_POST = `precision ${HP} float;
varying vec2 vUv;
uniform sampler2D uTex;uniform vec2 uRes;uniform float uTime,uTen,uScan;uniform vec4 uFlash;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
vec3 tap(vec2 px){return texture2D(uTex,(px+.5)/uRes).rgb;}
void main(){
  vec2 c=vUv-.5;vec2 uv=.5+c*(1.+.07*dot(c,c)*4.)*.985;
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec2 px=floor(uv*uRes);
  float ab=floor(uTen*2.5+.3*step(.985,h21(vec2(floor(uTime*20.),3.))));
  float jit=step(.993,h21(vec2(floor(uTime*30.),px.y)))*floor(h21(px.yy+uTime)*6.-3.);
  px.x+=jit;
  vec3 col=vec3(tap(px+vec2(ab,0.)).r,tap(px).g,tap(px-vec2(ab,0.)).b);
  // bloom povero: media dei vicini luminosi
  vec3 bl=tap(px+vec2(2.,0.))+tap(px-vec2(2.,0.))+tap(px+vec2(0.,2.))+tap(px-vec2(0.,2.));
  col+=max(bl*.25-.55,0.)*.9;
  col=pow(col,vec3(.82));
  col=mix(col,uFlash.rgb,uFlash.a);
  float lv=13.;col+=(b4(px)-.5)/lv;col=floor(col*lv+.5)/lv;
  col+=(h21(px+fract(uTime*7.)*91.)-.5)*.035;
  float row=fract(uv.y*uRes.y);col*=1.-uScan*pow(abs(row-.5)*2.,2.);
  col*=smoothstep(1.,.28,length(c*vec2(1.,1.15))*(1.25+uTen*.35));
  gl_FragColor=vec4(col,1.);
}`;

  const P = { scene: prog(VS, FS), cone: prog(VS, FS_CONE), smoke: prog(VS, FS_SMOKE), post: prog(VS_POST, FS_POST) };
  const quad = mesh([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 1, 2, 0, 2, 3]);

  // render target a bassa risoluzione
  let fbo = null, tex = null, rb = null, lowW = 0, lowH = 0, scrW = 0, scrH = 0;
  function resize(maxH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    scrW = Math.round(innerWidth * dpr); scrH = Math.round(innerHeight * dpr);
    cv.width = scrW; cv.height = scrH;
    const scale = Math.max(2, Math.round(scrH / maxH));
    lowH = Math.ceil(scrH / scale); lowW = Math.ceil(scrW / scale);
    if (!fbo) { fbo = gl.createFramebuffer(); tex = gl.createTexture(); rb = gl.createRenderbuffer(); }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, lowW, lowH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, lowW, lowH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { lowW, lowH, scrW, scrH };
  }

  function bindMesh(m) {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.p); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.n); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
  }

  // f = frame: {vp, cam, lp, li, time, balls(Float32Array 64), pockets(Float32Array 18), ember, phone, R, objs, cones, smokes, ten, flash, scan}
  function render(f) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, lowW, lowH);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    let s = P.scene; gl.useProgram(s.p); const u = s.u;
    gl.uniformMatrix4fv(u.uVP, false, f.vp); gl.uniform3fv(u.uCam, f.cam); gl.uniform3fv(u.uLP, f.lp);
    gl.uniform1f(u.uLI, f.li); gl.uniform1f(u.uTime, f.time); gl.uniform4fv(u.uB, f.balls); gl.uniform3fv(u.uPk, f.pockets);
    gl.uniform4fv(u.uEm, f.ember); gl.uniform4fv(u.uPh, f.phone); gl.uniform1f(u.uR, f.R);
    let last = null;
    for (const o of f.objs) {
      if (o.hide) continue;
      if (o.mesh !== last) { bindMesh(o.mesh); last = o.mesh; }
      gl.uniformMatrix4fv(u.uM, false, o.M); gl.uniform1f(u.uMat, o.mat); gl.uniform3fv(u.uCol, o.col);
      gl.uniform1f(u.uSpec, o.spec || 0); gl.uniform1f(u.uStripe, o.stripe || 0);
      gl.drawElements(gl.TRIANGLES, o.mesh.c, gl.UNSIGNED_SHORT, 0);
    }
    // trasparenti additivi
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    s = P.cone; gl.useProgram(s.p);
    gl.uniformMatrix4fv(s.u.uVP, false, f.vp); gl.uniform3fv(s.u.uCam, f.cam); gl.uniform1f(s.u.uTime, f.time); gl.uniform1f(s.u.uLI, f.li);
    for (const c of f.cones) { bindMesh(c.mesh); gl.uniform1f(s.u.uH, c.h); gl.uniformMatrix4fv(s.u.uM, false, c.M); gl.drawElements(gl.TRIANGLES, c.mesh.c, gl.UNSIGNED_SHORT, 0); }
    s = P.smoke; gl.useProgram(s.p); bindMesh(quad);
    gl.uniformMatrix4fv(s.u.uVP, false, f.vp); gl.uniform1f(s.u.uTime, f.time);
    for (const k of f.smokes) { gl.uniform1f(s.u.uA, k.a); gl.uniformMatrix4fv(s.u.uM, false, k.M); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); }
    gl.depthMask(true); gl.disable(gl.BLEND);

    // post
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, scrW, scrH); gl.disable(gl.DEPTH_TEST);
    s = P.post; gl.useProgram(s.p); bindMesh(quad);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(s.u.uTex, 0);
    gl.uniform2f(s.u.uRes, lowW, lowH); gl.uniform1f(s.u.uTime, f.time); gl.uniform1f(s.u.uTen, f.ten);
    gl.uniform1f(s.u.uScan, f.scan); gl.uniform4fv(s.u.uFlash, f.flash);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  }

  return { gl, cv, box, sphere, cone, quad, resize, render, get low() { return [lowW, lowH]; } };
})();
