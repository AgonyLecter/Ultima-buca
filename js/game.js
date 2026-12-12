'use strict';
// ============================================================
//  FOUL — "Ultima Buca"   ·   v0.3  ciclo roguelike completo
//  Creato da AgonyApp
// ============================================================

const hud = document.getElementById('hud');
const cx = hud.getContext('2d');
const U = g => Engine.upload(g);
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- tavolo ----------
const W = 2.24, H = 1.12, R = 0.037, RW = 0.12;
const POCKETS = [
  [-W / 2 - 0.015, -H / 2 - 0.015, 0.085], [W / 2 + 0.015, -H / 2 - 0.015, 0.085],
  [-W / 2 - 0.015, H / 2 + 0.015, 0.085], [W / 2 + 0.015, H / 2 + 0.015, 0.085],
  [0, -H / 2 - 0.03, 0.074], [0, H / 2 + 0.03, 0.074]
];
const pocketU = new Float32Array(18);
const LP = [0, 1.48, 0];
const BALL_COL = { 1: [.62, .40, .02], 2: [.02, .06, .32], 3: [.42, .02, .015], 4: [.13, .025, .20], 5: [.58, .16, .015], 6: [.015, .17, .06], 7: [.20, .03, .015], 8: [.008, .008, .009] };
const val = n => n === 8 ? 50 : 10 + n * 2;

// ---------- mesh ----------
const MS = {
  ball: U(Geo.sphere(28, 20)), sph: U(Geo.sphere(12, 9)),
  floor: U(Geo.box(12, 0.02, 12)), wallB: U(Geo.box(12, 5, 0.1)), wallS: U(Geo.box(0.1, 5, 12)),
  cloth: U(Geo.box(W, 0.02, H)), railL: U(Geo.box(W + 2 * RW, 0.06, RW)), railS: U(Geo.box(RW, 0.06, H)),
  apron: U(Geo.box(W + 2 * RW, 0.2, H + 2 * RW)),
  leg: U(Geo.lathe([[0.05, 0], [0.07, -0.05], [0.055, -0.15], [0.045, -0.45], [0.06, -0.55], [0.06, -0.6], [0, -0.6]], 18)),
  shade: U(Engine.cone(0.09, 0.36, 0.2)), beam: U(Engine.cone(0.3, 1.2, 1.44)), cord: U(Geo.box(0.01, 2, 0.01)),
  stick: U(Geo.xf(Geo.lathe([[0.006, 0.66], [0.0065, 0.64], [0.007, 0.3], [0.009, -0.2], [0.012, -0.6], [0.012, -0.64], [0, -0.65]], 14), M3.basisY(0, 0, 1))),
  tip: U(Geo.xf(Geo.lathe([[0, 0.012], [0.0055, 0.01], [0.006, 0], [0, 0]], 12), M3.basisY(0, 0, 1))),
  b: (sx, sy, sz) => U(Geo.box(sx, sy, sz))
};

// ---------- scena ----------
const objs = [];
function add(mesh, mat, col, x, y, z, o = {}) { const ob = Object.assign({ mesh, mat, col: new Float32Array(col), M: M4.model(x, y, z, o.r || null, o.s || 1), spec: 0 }, o); objs.push(ob); return ob; }
const WOOD = [.20, .065, .028];
add(MS.floor, 6, [1, 1, 1], 0, -0.81, 0, { noCast: true });
add(MS.wallB, 5, [1, 1, 1], 0, 1.7, -2.6, { noCast: true });
add(MS.wallS, 5, [1, 1, 1], -3.4, 1.7, 0, { noCast: true }); add(MS.wallS, 5, [1, 1, 1], 3.4, 1.7, 0, { noCast: true });
add(MS.wallB, 5, [1, 1, 1], 0, 1.7, 3.3, { noCast: true });
add(MS.cloth, 1, [1, 1, 1], 0, -0.01, 0);
add(MS.railL, 4, WOOD, 0, 0.02, -(H / 2 + RW / 2), { spec: .5 }); add(MS.railL, 4, WOOD, 0, 0.02, H / 2 + RW / 2, { spec: .5 });
add(MS.railS, 4, WOOD, -(W / 2 + RW / 2), 0.02, 0, { spec: .5 }); add(MS.railS, 4, WOOD, W / 2 + RW / 2, 0.02, 0, { spec: .5 });
add(MS.apron, 4, [.12, .038, .016], 0, -0.11, 0, { spec: .3 });
for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(MS.leg, 4, [.12, .038, .016], sx * (W / 2 + 0.02), -0.2, sz * (H / 2 + 0.02), { spec: .3 });
add(MS.shade, 0, [.02, .07, .03], LP[0], 1.64, LP[2], { spec: 1.5, noCast: true });
add(MS.cord, 0, [.01, .01, .01], LP[0], 2.64, LP[2], { noCast: true });
add(MS.b(0.026, 0.026, 0.026), 0, [.02, .06, .22], 0.72, 0.063, H / 2 + 0.06, { spec: .2 });
add(MS.b(0.1, 0.02, 0.1), 0, [.04, .04, .045], -0.62, 0.06, -(H / 2 + 0.06), { spec: 2 });
// il Padrone, nell'ombra
const PZ = -1.5;
add(MS.b(0.64, 1.25, 0.06), 4, [.04, .012, .006], 0, 0.0, PZ - 0.27, { spec: .2 });
add(MS.b(0.6, 0.07, 0.5), 4, [.04, .012, .006], 0, -0.36, PZ - 0.05, { spec: .2 });
const PAD = Models.padrone(PZ);
for (const p of PAD.parts) add(U(p.geo), p.mat, p.col, 0, 0, 0, { spec: p.spec });
const eyeObjs = PAD.eyes.map(e => add(MS.sph, 3, [0, 0, 0], e[0], e[1], e[2], { s: 0.0032, noCast: true }));
const emberObj = add(MS.sph, 3, [2, .5, .1], ...PAD.ember, { s: 0.0055, noCast: true });
add(MS.b(0.13, 0.22, 0.06), 0, [.20, .01, .01], -1.3, 0.35, -2.53, { spec: 1.5 });
add(MS.b(0.04, 0.16, 0.04), 0, [.16, .008, .008], -1.36, 0.36, -2.49, { spec: 1.5 });
const phoneBulb = add(MS.sph, 3, [0, 0, 0], -1.3, 0.52, -2.53, { s: 0.022, noCast: true });
const stick = add(MS.stick, 4, [.42, .25, .1], 0, 0, 0, { spec: 1, hide: true });
const stickTip = add(MS.tip, 0, [.03, .07, .25], 0, 0, 0, { hide: true });
const cones = [{ mesh: MS.beam, h: 1.44, M: M4.model(LP[0], 1.44, LP[2], null, 1) }];
const LVP = M4.mul(M4.persp(125 * Math.PI / 180, 1, 0.3, 3.2), M4.look(LP, [LP[0], LP[1] - 1, LP[2]], [0, 0, -1]));

// ---------- partita (run) ----------
let run = null, turn = null;
function newRun() {
  run = { night: 1, turn: 0, teeth: 4, gessi: [], stecca: STECCHE[0], set: {}, boss: null, closed: [], disabled: -1, clock: 1380, bossOrder: shuffle(BOSSES.filter(b => !b.final)) };
  stick.col.set(run.stecca.wood);
}
const has = id => run.gessi.some((g, i) => g.def.id === id && i !== run.disabled);
const gflag = k => run.gessi.reduce((a, g, i) => i === run.disabled ? a : a || g.def[k], 0);
function maxShots() { let n = RUN.baseShots + (run.stecca.shots || 0); run.gessi.forEach((g, i) => { if (i !== run.disabled && g.def.shots) n += g.def.shots; }); return Math.max(2, n); }
function pocketScale() { return (run && gflag('pocket')) || 1; }
function updatePockets() {
  const ps = pocketScale();
  POCKETS.forEach((p, i) => { pocketU[i * 3] = p[0]; pocketU[i * 3 + 1] = p[1]; pocketU[i * 3 + 2] = run && run.closed.includes(i) ? -p[2] : p[2] * ps; });
}
const isOpen = i => !(run && run.closed.includes(i));

// ---------- bilie ----------
let balls = [];
const sinking = [];
function mkBall(n, x, z) {
  const sp = run && run.set[n];
  const b = { n, x, z, vx: 0, vz: 0, on: true, rot: M3.ortho(M3.axis(0.3, 1, 0.2, Math.random() * 6)), ob: null, sp, m: 1, bites: 0 };
  if (sp && sp.mass) b.m = sp.mass;
  if (n === 0 && run) b.m = run.stecca.cueMass || 1;
  b.ob = add(MS.ball, 2, n ? BALL_COL[n > 8 ? n - 8 : n] : [1, 1, 1], x, R, z, { s: R, spec: 1, stripe: n === 0 ? -1 : n > 8 ? 1 : 0, num: n, kind: sp ? sp.kind : 0 });
  return b;
}
function rack() {
  for (const b of balls) { const i = objs.indexOf(b.ob); if (i >= 0) objs.splice(i, 1); }
  sinking.length = 0;
  balls = [mkBall(0, -W / 4, 0)];
  const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15]);
  nums.splice(4, 0, 8);
  let k = 0; const x0 = W / 4, dx = 2 * R * 0.866 + 0.001;
  for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) balls.push(mkBall(nums[k++], x0 + row * dx, (i - row / 2) * (2 * R + 0.001)));
}
const cue = () => balls[0];

// ---------- fisica ----------
let shot = null;
function nearOpenCorner(x, z) { return isOpen((x < 0 ? 0 : 1) + (z < 0 ? 0 : 2)); }
function physics(dt) {
  const n = Math.max(1, Math.ceil(dt / (1 / 480))); const h = dt / n;
  const fr = run && run.boss && run.boss.friction ? run.boss.friction : 1, ps = pocketScale();
  for (let s = 0; s < n; s++) {
    for (const b of balls) {
      if (!b.on) continue;
      const sp = Math.hypot(b.vx, b.vz); if (sp === 0) continue;
      const ns = Math.max(0, sp - (0.42 + 0.3 * sp) * fr * h);
      if (ns < 0.006) { b.vx = b.vz = 0; continue; }
      b.vx *= ns / sp; b.vz *= ns / sp; b.x += b.vx * h; b.z += b.vz * h;
      const bx = W / 2 - R, bz = H / 2 - R;
      const cornerX = Math.abs(b.z) > H / 2 - 0.1 && nearOpenCorner(b.x, b.z);
      if (Math.abs(b.x) > bx && !cornerX) { b.x = Math.sign(b.x) * bx; if (b.vx * Math.sign(b.x) > 0) { const v = Math.abs(b.vx); b.vx = -b.vx * 0.76; b.vz *= 0.92; rail(b, v); } }
      const cornerZ = Math.abs(b.x) > W / 2 - 0.1 && nearOpenCorner(b.x, b.z);
      const sideZ = Math.abs(b.x) < 0.08 && isOpen(b.z < 0 ? 4 : 5);
      if (Math.abs(b.z) > bz && !cornerZ && !sideZ) { b.z = Math.sign(b.z) * bz; if (b.vz * Math.sign(b.z) > 0) { const v = Math.abs(b.vz); b.vz = -b.vz * 0.76; b.vx *= 0.92; rail(b, v); } }
      for (let i = 0; i < 6; i++) { if (!isOpen(i)) continue; const p = POCKETS[i]; if (Math.hypot(b.x - p[0], b.z - p[1]) < p[2] * ps - R * 0.25) { pot(b, p); break; } }
      if (b.on && (Math.abs(b.x) > W / 2 + 0.07 || Math.abs(b.z) > H / 2 + 0.07)) {
        let best = null, bd = 9; POCKETS.forEach((p, i) => { if (!isOpen(i)) return; const d = Math.hypot(b.x - p[0], b.z - p[1]); if (d < bd) { bd = d; best = p; } });
        if (best && bd < 0.25) pot(b, best); else { b.x = Math.max(-bx, Math.min(bx, b.x)); b.z = Math.max(-bz, Math.min(bz, b.z)); b.vx *= -0.5; b.vz *= -0.5; }
      }
    }
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i]; if (!a.on) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const c = balls[j]; if (!c.on) continue;
        const dx = a.x - c.x, dz = a.z - c.z, d2 = dx * dx + dz * dz;
        if (d2 >= 4 * R * R || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, ov = (2 * R - d), wa = c.m / (a.m + c.m), wc = a.m / (a.m + c.m);
        a.x += nx * ov * wa; a.z += nz * ov * wa; c.x -= nx * ov * wc; c.z -= nz * ov * wc;
        const vn = (a.vx - c.vx) * nx + (a.vz - c.vz) * nz;
        if (vn < 0) { const imp = -(1 + 0.94) * vn / (1 / a.m + 1 / c.m); a.vx += imp / a.m * nx; a.vz += imp / a.m * nz; c.vx -= imp / c.m * nx; c.vz -= imp / c.m * nz; hit(a, c, -vn); }
      }
    }
  }
  for (const b of balls) {
    if (!b.on) continue; const sp = Math.hypot(b.vx, b.vz); if (sp < 1e-4) continue;
    b.rot = M3.mul(M3.axis(b.vz / sp, 0, -b.vx / sp, sp * dt / R), b.rot);
    if (Math.random() < 0.05) b.rot = M3.ortho(b.rot);
  }
}
function moving() { return balls.some(b => b.on && (b.vx || b.vz)) || sinking.length > 0; }
function rail(b, v) { SFX.thud(v); if (shot && b.n === 0) shot.rails++; }
function hit(a, c, v) {
  SFX.click(v);
  if (!shot) return;
  if (a.sp && a.sp.id === 'dente') a.bites++;
  if (c.sp && c.sp.id === 'dente') c.bites++;
  if (a.n === 0 || c.n === 0) shot.touched.add(a.n === 0 ? c.n : a.n);
}
function pot(b, p) {
  b.on = false; b.sx = b.x; b.sz = b.z; b.px = p[0]; b.pz = p[1]; b.st = 0; sinking.push(b);
  SFX.gulp(); shake(0.008);
  if (!shot) return;
  shot.potted.push(b);
  if (b.n) popup(b.x, 0.1, b.z, '+' + val(b.n) * (b.sp && b.sp.id === 'piombo' ? 2 : 1), '#8ec5ff');
  if (b.sp && b.sp.id === 'bomba') {
    SFX.sting(); shake(0.03); flash = [1, .5, .2, .25];
    for (const o of balls) { if (!o.on || o === b) continue; const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz); if (d < 0.45 && d > 0) { const f = 2.2 * (1 - d / 0.45); o.vx += dx / d * f; o.vz += dz / d * f; } }
  }
}

// ---------- stato ----------
const S = { state: 'title', t: 0, aimDir: [1, 0], power: 0, lines: [], line: null, lineT: 0, best: 0, ringing: false, firstShot: true, tally: null, reward: null, shop: null, msg: null, msgT: 0 };
try { S.best = +localStorage.getItem('foul_best') || 0; } catch (e) { }
function say(o) { S.lines.push(tr(o)); }
function toast(t) { S.msg = t; S.msgT = 2.2; }

// ---------- camera ----------
const CAMS = {
  aim: { e: [0, 1.85, 1.72], t: [0, -0.2, -0.5], fov: 48 },
  boss: { e: [0.05, 0.75, 0.35], t: [0, 0.62, -1.5], fov: 36 },
  shop: { e: [0, 0.95, 0.55], t: [0, 0.15, -0.9], fov: 46 },
  title: { e: [1.5, 0.9, 1.7], t: [0, 0.2, -0.6], fov: 44 }
};
const cam = { e: CAMS.title.e.slice(), t: CAMS.title.t.slice(), fov: 44 };
let camGoal = 'title', shakeA = 0, VP = null, IVP = null, VIEW = null, camE = [0, 0, 0];
function shake(a) { shakeA = Math.max(shakeA, a); }

// ---------- effetti ----------
let li = 1, flick = 0, blackout = 0, flash = [0, 0, 0, 0], ten = 0, emberT = 0, eyeT = 0, phoneI = 0, eyeI = 0, emberI = 0.4;
const smokes = [], popups = [];
function popup(x, y, z, txt, col) { popups.push({ x, y, z, txt, col, t: 0 }); }

// ---------- pulsanti HUD ----------
let btns = [];
function btn(x, y, w, h, fn) { btns.push({ x, y, w, h, fn }); }

// ---------- input ----------
const ctl = { aimId: null, fineId: null, fineY: 0, powId: null, powY0: 0 };
function zones() { const w = innerWidth, h = innerHeight, sw = Math.min(110, w * 0.12); return { w, h, sw, top: h * 0.3, bot: h * 0.88 }; }
function toTable(px, py) {
  const nx = px / innerWidth * 2 - 1, ny = 1 - py / innerHeight * 2;
  const a = xf(IVP, [nx, ny, -1, 1]), b = xf(IVP, [nx, ny, 1, 1]);
  const t = (R - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t];
}
function xf(m, v) { const o = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) o[i] = m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2] + m[12 + i] * v[3]; return [o[0] / o[3], o[1] / o[3], o[2] / o[3]]; }
function project(x, y, z) {
  const v = [x, y, z, 1], o = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) o[i] = VP[i] * v[0] + VP[4 + i] * v[1] + VP[8 + i] * v[2] + VP[12 + i] * v[3];
  return [(o[0] / o[3] * 0.5 + 0.5) * hud.width, (1 - (o[1] / o[3] * 0.5 + 0.5)) * hud.height, o[3]];
}
function aimAt(px, py) { const p = toTable(px, py), c = cue(), dx = p[0] - c.x, dz = p[1] - c.z, l = Math.hypot(dx, dz); if (l > 0.02) S.aimDir = [dx / l, dz / l]; }
function rotAim(a) { const [x, z] = S.aimDir, c = Math.cos(a), s = Math.sin(a); S.aimDir = [x * c - z * s, x * s + z * c]; }
function goFull() {
  try { const d = document.documentElement; const r = (d.requestFullscreen || d.webkitRequestFullscreen); if (r) { const p = r.call(d); if (p && p.catch) p.catch(() => { }); } } catch (e) { }
  try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { }); } catch (e) { }
}
addEventListener('pointerdown', e => {
  SFX.init();
  const sc = hud.width / innerWidth, px = e.clientX * sc, py = e.clientY * sc;
  for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) { b.fn(); return; } }
  const st = S.state;
  if (st === 'title') { goFull(); startRun(); return; }
  if (st === 'night') { S.lineT = 99; return; }
  if (st === 'banner') { S.t = 99; return; }
  if (st === 'tally') { if (S.tally) S.tally.t = Math.max(S.tally.t, S.tally.end - 0.3); return; }
  if (st === 'reward' && S.t > 0.6) { afterReward(); return; }
  if (st === 'dawn' && S.t > 1.2) { afterDawn(); return; }
  if ((st === 'win' && S.t > 4) || (st === 'fall' && S.t > 3.5)) { toTitle(); return; }
  if (st !== 'aim' || !IVP) return;
  const z = zones();
  if (e.clientX > z.w - z.sw * 1.15 && e.clientY > z.top - 30 && ctl.powId === null) { ctl.powId = e.pointerId; ctl.powY0 = Math.max(z.top, Math.min(e.clientY, z.top + 30)); S.power = 0; return; }
  if (e.clientX < z.sw && e.clientY > z.top - 30 && ctl.fineId === null) { ctl.fineId = e.pointerId; ctl.fineY = e.clientY; return; }
  if (ctl.aimId === null) { ctl.aimId = e.pointerId; aimAt(e.clientX, e.clientY); }
});
addEventListener('pointermove', e => {
  if (S.state !== 'aim') return;
  const z = zones();
  if (e.pointerId === ctl.powId) S.power = Math.max(0, Math.min(1, (e.clientY - ctl.powY0) / (z.bot - z.top - 30)));
  else if (e.pointerId === ctl.fineId) { rotAim((e.clientY - ctl.fineY) * 0.0018); ctl.fineY = e.clientY; }
  else if (e.pointerId === ctl.aimId) aimAt(e.clientX, e.clientY);
});
function endPointer(e) {
  if (e.pointerId === ctl.powId) { ctl.powId = null; if (S.state === 'aim' && S.power > 0.06) shoot(); else S.power = 0; }
  if (e.pointerId === ctl.fineId) ctl.fineId = null;
  if (e.pointerId === ctl.aimId) ctl.aimId = null;
}
addEventListener('pointerup', endPointer);
addEventListener('pointercancel', e => { if (e.pointerId === ctl.powId) { ctl.powId = null; S.power = 0; } endPointer(e); });

function wobbleDir(d) { if (!run.stecca.wobble) return d; const a = Math.sin(T * 5.3) * 0.012 + Math.sin(T * 8.1) * 0.006; return [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a)]; }
function shoot() {
  const c = cue(), sp = (0.4 + S.power * 5.6) * (run.stecca.power || 1), d = wobbleDir(S.aimDir);
  c.vx = d[0] * sp; c.vz = d[1] * sp;
  SFX.cue(S.power); shake(0.003 + S.power * 0.008);
  for (const b of balls) b.bites = 0;
  shot = { rails: 0, touched: new Set(), potted: [], first: turn.first, ringing: S.ringing };
  turn.shots--; turn.first = false; S.state = 'roll'; S.power = 0; S.firstShot = false; ctl.aimId = ctl.fineId = ctl.powId = null;
  turn.clockTarget = Math.min(turn.clockEnd, turn.clockTarget + 120 / turn.maxShots);
}

// ---------- flusso della notte ----------
function startRun() { newRun(); startNight(); }
function startNight() {
  run.turn = 0; run.clock = 1380; turn = null; S.state = 'night'; S.t = 0; camGoal = 'boss';
  S.lines = LINES.night[Math.min(run.night, LINES.night.length) - 1].map(tr); S.line = null; S.lineT = 0;
  SFX.creak(); updatePockets();
}
function setupTurn() {
  const tg = RUN.targets(run.night)[run.turn];
  run.boss = null; run.closed = []; run.disabled = -1;
  if (run.turn === 2) {
    run.boss = run.night >= RUN.nights ? BOSSES.find(b => b.final) : run.bossOrder[(run.night - 1) % run.bossOrder.length];
    if (run.boss.closed) run.closed = shuffle([0, 1, 2, 3, 4, 5]).slice(0, run.boss.closed);
    if (run.boss.disable && run.gessi.length) run.disabled = Math.floor(Math.random() * run.gessi.length);
  }
  const ms = maxShots();
  turn = { target: tg, score: 0, shown: 0, shots: ms, maxShots: ms, first: true, forgiven: false, clockEnd: 1380 + 120 * (run.turn + 1), clockTarget: 1380 + 120 * run.turn };
  run.clock = turn.clockTarget;
  S.ringing = false; SFX.ring(false);
  rack(); updatePockets();
  const c = cue(), t = balls[1], dx = t.x - c.x, dz = t.z - c.z, l = Math.hypot(dx, dz); S.aimDir = [dx / l, dz / l];
  S.state = 'banner'; S.t = 0; camGoal = 'aim';
  if (run.boss) { SFX.sting(); blackout = 0.3; } else SFX.creak();
}
function computeShot(s) {
  const pots = s.potted.filter(b => b.n !== 0), foul = s.potted.some(b => b.n === 0);
  const c = { pots, rails: s.rails, touched: s.touched.size, first: s.first, last: turn.shots === 0, foul, chips: 0, mult: 1, flat: 0, teeth: 0, run, ringing: s.ringing };
  const lines = [];
  for (const b of pots) {
    let v = val(b.n); if (b.sp && b.sp.id === 'piombo') v *= 2; if (b.sp && b.sp.id === 'vetro') v += 60; c.chips += v;
    if (b.sp && b.sp.id === 'occhio') { c.mult += 3; lines.push([tr(b.sp.name), '+3 ' + tr(STR.mult), b.sp.col]); }
    if (b.sp && b.sp.id === 'oro') { c.teeth += 3; lines.push([tr(b.sp.name), '+3 🦷', b.sp.col]); }
    if (b.sp && b.sp.id === 'vetro' && Math.random() < 0.25) { run.set[b.n] = null; toast(tr(STR.glassBroke)); }
  }
  const dente = BILIE.find(x => x.id === 'dente');
  for (const b of balls) if (b.bites) { c.flat += 10 * b.bites; lines.push([tr(dente.name), '+' + 10 * b.bites, dente.col]); }
  if (pots.length) {
    if (s.rails) { c.mult += Math.min(s.rails, 4); lines.push([fmt(STR.rails, { n: Math.min(s.rails, 4) }), '', '#ffab5c']); }
    if (pots.length > 1) { c.mult += 2 * (pots.length - 1); lines.push([fmt(STR.combo, { n: pots.length }), '', '#ff6a5a']); }
    if (s.touched.size >= 2) { c.mult += 1; lines.push([tr(STR.carom), '', '#e9d77a']); }
  }
  const trig = [];
  const runG = after => run.gessi.forEach((g, i) => { if (i === run.disabled || !g.def.score || !!g.def.after !== after) return; const r = g.def.score(c, g); if (r) { lines.push([tr(g.def.name), r, g.def.col]); trig.push(i); } });
  runG(false);
  if (pots.length && run.stecca.mult) { c.mult += run.stecca.mult; lines.push([tr(run.stecca.name), '+' + run.stecca.mult + ' ' + tr(STR.mult), '#d8cfb8']); }
  if (pots.some(b => b.n === 8)) { const f = gflag('eight') || 2; c.mult *= f; lines.push([tr(STR.eight).replace('2', f), '', '#c79bff']); blackout = 0.35; SFX.sting(); }
  runG(true);
  let total = Math.round(c.chips * c.mult) + c.flat, penalty = 0, forgiven = false;
  if (foul) {
    if (has('perdono') && !turn.forgiven) { turn.forgiven = true; forgiven = true; }
    else { total = 0; penalty = run.boss && run.boss.foulCost ? run.boss.foulCost : 1; c.teeth = 0; }
  }
  return { chips: c.chips, mult: c.mult, flat: c.flat, total, lines, foul, forgiven, penalty, teeth: c.teeth, n: pots.length, trig };
}
function endShot() {
  const s = shot; shot = null;
  const r = computeShot(s);
  if (r.foul) {
    respawnCue(); eyeT = 1.6;
    if (r.penalty) { turn.shots = Math.max(0, turn.shots - r.penalty); flash = [0.5, 0, 0, 0.4]; shake(0.025); SFX.foul(); say(rnd(LINES.foul)); }
  } else if (!r.n && !r.flat) say(rnd(LINES.none)); else if (r.total >= 100) say(rnd(LINES.good));
  r.t = 0; r.added = false; r.end = 1.6 + Math.min(6, r.lines.length) * 0.22;
  S.tally = r; S.state = 'tally';
  if (r.total > 0) SFX.chips();
}
function respawnCue() {
  const c = cue(); c.on = true; c.vx = c.vz = 0; c.x = -W / 4; c.z = 0;
  for (let k = 0; k < 40; k++) { if (!balls.some(b => b !== c && b.on && Math.hypot(b.x - c.x, b.z - c.z) < 2.2 * R)) break; c.z = (Math.random() - 0.5) * (H - 4 * R); c.x = -W / 4 - Math.random() * 0.3; }
  const i = sinking.indexOf(c); if (i >= 0) sinking.splice(i, 1);
}
function afterTally() {
  S.tally = null;
  if (turn.score >= turn.target) {
    const left = turn.shots, base = RUN.reward[run.turn], interest = Math.min(5, Math.floor(run.teeth / 5));
    S.reward = { base, left, interest, total: base + left + interest };
    run.teeth += S.reward.total; run.clock = turn.clockEnd; turn.clockTarget = turn.clockEnd;
    S.state = 'reward'; S.t = 0; SFX.paid(); SFX.ring(false); S.ringing = false; say(rnd(LINES.turnWin));
    return;
  }
  if (turn.shots <= 0) { startFall(); return; }
  if (balls.slice(1).every(b => !b.on)) { say(LINES.rerack[0]); const c = cue(), x0 = c.x, z0 = c.z; rack(); balls[0].x = x0; balls[0].z = z0; if (balls.slice(1).some(b => Math.hypot(b.x - x0, b.z - z0) < 2.2 * R)) respawnCue(); }
  if (run.boss && run.boss.cheat) cheat();
  if (turn.shots === 1 && !S.ringing) { S.ringing = true; SFX.ring(true); say(rnd(LINES.last)); }
  S.state = 'aim';
}
function cheat() {
  const cand = balls.filter(b => b.on && b.n !== 0); if (!cand.length) return;
  const b = rnd(cand);
  for (let k = 0; k < 30; k++) {
    const x = (Math.random() - 0.5) * (W - 0.3), z = (Math.random() - 0.5) * (H - 0.3);
    if (!balls.some(o => o !== b && o.on && Math.hypot(o.x - x, o.z - z) < 2.4 * R)) { b.x = x; b.z = z; break; }
  }
  blackout = 0.22; SFX.flicker(); SFX.creak();
}
function afterReward() {
  if (run.turn < 2) { run.turn++; openShop(false); }
  else { S.state = 'dawn'; S.t = 0; run.clock = 1440 + 360; flash = [.35, .45, .6, .3]; S.lines = []; S.line = null; LINES.dawn.forEach(say); camGoal = 'boss'; }
}
function afterDawn() {
  if (run.night > S.best) { S.best = run.night; try { localStorage.setItem('foul_best', S.best); } catch (e) { } }
  if (run.night >= RUN.nights) { S.state = 'win'; S.t = 0; S.lines = []; S.line = null; SFX.paid(); return; }
  run.night++; run.turn = 0; openShop(true);
}
function startFall() {
  S.state = 'fall'; S.t = 0; SFX.ring(false); S.ringing = false; SFX.sting(); SFX.creak(); shake(0.05); blackout = 0.6;
  if (run.night > S.best) { S.best = run.night; try { localStorage.setItem('foul_best', S.best); } catch (e) { } }
}
function toTitle() { S.state = 'title'; camGoal = 'title'; blackout = 0; run = null; turn = null; S.lines = []; S.line = null; rack(); updatePockets(); }

// ---------- negozio ----------
function rollOffers() {
  const out = [], ownedG = run.gessi.map(g => g.def.id);
  for (let i = 0; i < 3; i++) {
    const r = Math.random(); let it = null;
    for (let k = 0; k < 30 && !it; k++) {
      if (r < 0.6) { const g = rnd(GESSI); if (!ownedG.includes(g.id) && !out.some(o => o.def === g)) it = { type: 'gesso', def: g }; }
      else if (r < 0.85) { const b = rnd(BILIE); if (!out.some(o => o.def === b)) it = { type: 'bilia', def: b }; }
      else { const s = rnd(STECCHE.slice(1)); if (s !== run.stecca && !out.some(o => o.def === s)) it = { type: 'stecca', def: s }; }
    }
    if (it) out.push(it);
  }
  return out;
}
function openShop(nightNext) {
  S.shop = { offers: rollOffers(), reroll: 2, sel: -1, nightNext: !!nightNext };
  S.state = 'shop'; S.t = 0; camGoal = 'shop'; run.closed = []; run.disabled = -1; run.boss = null; updatePockets();
}
function buy(i) {
  const o = S.shop.offers[i]; if (!o || o.sold) return;
  if (run.teeth < o.def.price) { toast(tr(STR.poor)); SFX.thud(1); return; }
  if (o.type === 'gesso') { if (run.gessi.length >= 4) { toast(tr(STR.full)); SFX.thud(1); return; } run.gessi.push({ def: o.def, n: 0 }); }
  else if (o.type === 'bilia') { const all = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15], free = all.filter(n => !run.set[n]); run.set[rnd(free.length ? free : all)] = o.def; }
  else { run.stecca = o.def; stick.col.set(run.stecca.wood); }
  run.teeth -= o.def.price; o.sold = true; SFX.chips();
}
function sellGesso(i) { const g = run.gessi[i]; if (!g) return; run.teeth += Math.floor(g.def.price / 2); run.gessi.splice(i, 1); S.shop.sel = -1; SFX.tick(5); }
function reroll() { if (run.teeth < S.shop.reroll) { toast(tr(STR.poor)); return; } run.teeth -= S.shop.reroll; S.shop.reroll++; S.shop.offers = rollOffers(); SFX.flicker(); }
function leaveShop() { if (S.shop.nightNext) startNight(); else setupTurn(); }

// ---------- update ----------
let last = performance.now(), T = 0;
const fmtClock = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
function update(dt) {
  T += dt; S.t += dt; S.msgT -= dt;
  const goal = CAMS[camGoal]; const k = 1 - Math.exp(-dt * (S.state === 'fall' ? 1 : 2.2));
  if (S.state === 'title') { const a = T * 0.07; goal.e = [Math.sin(a) * 1.9, 0.95 + Math.sin(T * 0.13) * 0.1, Math.cos(a) * 1.9 + 0.1]; }
  for (let i = 0; i < 3; i++) { cam.e[i] += (goal.e[i] - cam.e[i]) * k; cam.t[i] += (goal.t[i] - cam.t[i]) * k; }
  cam.fov += (goal.fov - cam.fov) * k;
  shakeA *= Math.exp(-dt * 6);
  const br = [Math.sin(T * 0.6) * 0.008, Math.sin(T * 0.8 + 1) * 0.005, Math.sin(T * 0.45 + 2) * 0.006];
  camE = [cam.e[0] + br[0] + (Math.random() - 0.5) * shakeA * 2, cam.e[1] + br[1] + (Math.random() - 0.5) * shakeA * 2, cam.e[2] + br[2]];
  let tgt = cam.t;
  if (S.state === 'fall') { const f = Math.min(1, S.t / 2.2); camE[1] -= f * f * 3.2; tgt = [cam.t[0], cam.t[1] - f * 2.6, cam.t[2]]; }
  VIEW = M4.look(camE, tgt, [0, 1, 0]);
  VP = M4.mul(M4.persp(cam.fov * Math.PI / 180, innerWidth / innerHeight, 0.03, 30), VIEW); IVP = M4.inv(VP);

  const inTurn = turn && ['aim', 'roll', 'tally', 'banner'].includes(S.state);
  const goalTen = S.state === 'fall' ? 1 : inTurn ? Math.min(1, (turn.shots <= 2 ? 0.4 : 0) + (turn.shots <= 1 ? 0.35 : 0) + (run.boss ? 0.2 : 0)) : 0.05;
  ten += (goalTen - ten) * Math.min(1, dt * 1.5);

  flick -= dt; blackout -= dt;
  if (flick <= 0 && Math.random() < dt * (0.1 + ten * 0.7)) { flick = 0.04 + Math.random() * 0.1; SFX.flicker(); }
  let l = 1 + Math.sin(T * 50) * 0.01 + Math.sin(T * 7.3) * 0.015;
  if (inTurn && run.boss && run.boss.dark) l *= 0.42;
  if (S.state === 'dawn') l *= 0.6;
  if (flick > 0) l *= 0.35 + Math.random() * 0.3;
  if (blackout > 0) l *= 0.06;
  if (S.state === 'fall') l *= Math.max(0, 1 - S.t * 0.6);
  li += (l - li) * Math.min(1, dt * 30);

  emberT += dt; const inh = (emberT % 7) < 1.1 ? Math.sin((emberT % 7) / 1.1 * Math.PI) : 0;
  emberI = 0.35 + inh * 1.4 + Math.sin(T * 13) * 0.05;
  emberObj.col.set([2.4 * emberI, 0.6 * emberI, 0.1 * emberI]);
  if (Math.random() < dt * (3 + inh * 10)) smokes.push({ x: PAD.ember[0], y: PAD.ember[1] + 0.005, z: PAD.ember[2], t: 0, vx: (Math.random() - 0.5) * 0.03, seed: Math.random() * 9 });
  for (const s of smokes) { s.t += dt; s.y += dt * 0.06; s.x += s.vx * dt + Math.sin(T * 0.8 + s.seed) * 0.0012; }
  while (smokes.length && smokes[0].t > 5) smokes.shift();
  eyeT -= dt; if (eyeT < -6 && Math.random() < dt * (0.08 + ten * 0.5)) eyeT = 0.3 + Math.random() * 0.4;
  eyeI = eyeT > 0 ? 3 : 0.6 + 0.25 * Math.sin(T * 0.7);
  for (const e of eyeObjs) e.col.set([eyeI, eyeI * 0.04, eyeI * 0.02]);
  const ring = S.ringing && (T % 3) < 0.9 && ((T % 3) < 0.35 || (T % 3) > 0.45);
  phoneI += ((ring ? 1.6 : 0.12) - phoneI) * Math.min(1, dt * 25);
  phoneBulb.col.set([phoneI * 2, phoneI * 0.1, phoneI * 0.05]);
  flash[3] *= Math.exp(-dt * 3);
  if (run && turn && turn.clockTarget > run.clock && S.state !== 'dawn') run.clock += Math.min(turn.clockTarget - run.clock, dt * 40);

  if (S.state === 'roll' || sinking.length) physics(Math.min(dt, 1 / 30));
  for (let i = sinking.length - 1; i >= 0; i--) { const b = sinking[i]; b.st += dt * 3; if (b.st >= 1) sinking.splice(i, 1); }
  if (S.state === 'roll' && !moving()) endShot();

  if (!S.line && S.lines.length) { S.line = S.lines.shift(); S.lineT = 0; }
  if (S.line) { S.lineT += dt; if (S.lineT > 1.4 + S.line.length * 0.055) S.line = null; }
  if (S.state === 'night' && !S.line && !S.lines.length && S.t > 1) setupTurn();
  if (S.state === 'banner' && S.t > (run.boss ? 3.6 : 2.4)) S.state = 'aim';

  if (S.state === 'tally') {
    const t = S.tally; t.t += dt;
    if (t.t > t.end - 0.4 && !t.added) { t.added = true; turn.score += t.total; run.teeth += t.teeth; if (t.total) { SFX.mult(); shake(0.006 + Math.min(0.02, t.total / 8000)); } }
    if (t.t > t.end + 0.9 && turn.shown >= turn.score - 0.5) afterTally();
  }
  if (S.state === 'fall' && S.t > 7) toTitle();
  if (turn && turn.shown < turn.score) { const step = Math.max(1, Math.ceil((turn.score - turn.shown) * dt * 4)); const before = Math.floor(turn.shown / 10); turn.shown = Math.min(turn.score, turn.shown + step); if (Math.floor(turn.shown / 10) !== before) SFX.tick(Math.floor(turn.shown / 10) % 24); }

  if (S.state === 'aim') {
    const c = cue(), gap = R + 0.015 + S.power * 0.3 + (S.power ? 0 : Math.sin(T * 2.5) * 0.004), pitch = 0.09, d = wobbleDir(S.aimDir);
    const ax = d[0] * Math.cos(pitch), ay = -Math.sin(pitch), az = d[1] * Math.cos(pitch);
    const tip = [c.x - d[0] * gap, R + 0.006, c.z - d[1] * gap], rot = M3.basis(ax, ay, az);
    stick.M = M4.model(tip[0] - ax * 0.672, tip[1] - ay * 0.672, tip[2] - az * 0.672, rot);
    stickTip.M = M4.model(tip[0] - ax * 0.012, tip[1] - ay * 0.012, tip[2] - az * 0.012, rot);
    stick.hide = stickTip.hide = false;
  } else stick.hide = stickTip.hide = true;

  for (const p of popups) p.t += dt;
  while (popups.length && popups[0].t > 1.6) popups.shift();
}

// ---------- render ----------
function bill(x, y, z, s) { return M4.model(x, y, z, [VIEW[0] * s, VIEW[4] * s, VIEW[8] * s, VIEW[1] * s, VIEW[5] * s, VIEW[9] * s, 0, 0, s], 1); }
function render() {
  for (const b of balls) {
    let y = R, s = R, x = b.x, z = b.z, show = b.on;
    if (sinking.indexOf(b) >= 0) { const f = b.st; x = b.sx + (b.px - b.sx) * Math.min(1, f * 1.6); z = b.sz + (b.pz - b.sz) * Math.min(1, f * 1.6); y = R - f * f * 0.12; s = R * (1 - f * 0.3); show = true; }
    b.ob.hide = !show;
    if (show) b.ob.M = M4.model(x, y, z, b.rot, s);
  }
  const smk = smokes.map(s => ({ a: Math.min(1, s.t * 2) * Math.max(0, 1 - s.t / 5) * 0.06 * (0.4 + li * 0.6), tint: [.55, .5, .47], M: bill(s.x, s.y, s.z, 0.015 + s.t * 0.03) }));
  const glows = [
    { a: li, tint: [1, .75, .45], M: bill(LP[0], 1.47, LP[2], 0.32) },
    { a: emberI * 0.5, tint: [1, .35, .06], M: bill(...PAD.ember, 0.035) },
    ...PAD.eyes.map(e => ({ a: eyeI * 0.25, tint: [1, .05, .02], M: bill(e[0], e[1], e[2] + 0.005, 0.035) }))
  ];
  if (phoneI > 0.02) glows.push({ a: phoneI, tint: [1, .05, .02], M: bill(-1.3, 0.52, -2.5, 0.25) });
  Engine.render({
    vp: VP, lvp: LVP, cam: camE, lp: LP, li, time: T, pockets: pocketU,
    ember: new Float32Array([...PAD.ember, emberI * 0.5]), phone: new Float32Array([-1.3, 0.52, -2.45, phoneI * 1.4]),
    objs, cones, smokes: smk, glows, ten, flash, expo: S.state === 'dawn' ? 1.3 : 1.7
  });
  drawHud();
}

// ---------- HUD: primitive ----------
const SERIF = 'Georgia, "Noto Serif", "Times New Roman", serif';
function txt(t, x, y, s, col, al = 'left', sh = 'rgba(0,0,0,.85)', w = 'bold') {
  cx.font = `${w} ${s}px ${SERIF}`; cx.textAlign = al; cx.textBaseline = 'middle';
  if (sh) { cx.fillStyle = sh; cx.fillText(t, x, y + Math.max(1, s / 14)); }
  cx.fillStyle = col; cx.fillText(t, x, y);
}
function wrap(t, maxW, s, w = 'normal') {
  cx.font = `${w} ${s}px ${SERIF}`; const out = []; let ln = '';
  for (const word of t.split(' ')) { const tst = ln ? ln + ' ' + word : word; if (cx.measureText(tst).width > maxW && ln) { out.push(ln); ln = word; } else ln = tst; }
  if (ln) out.push(ln); return out;
}
function rrect(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
function panel(x, y, w, h, u, a = .62) { rrect(x, y, w, h, 8 * u); cx.fillStyle = `rgba(10,6,4,${a})`; cx.fill(); cx.strokeStyle = 'rgba(160,110,60,.25)'; cx.lineWidth = 1.5 * u; cx.stroke(); }
function button(label, x, y, w, h, u, fn, col = '#b3261e', dis = false) {
  rrect(x, y, w, h, h / 2); cx.fillStyle = dis ? 'rgba(60,40,30,.6)' : col; cx.fill();
  cx.strokeStyle = 'rgba(255,220,180,.25)'; cx.lineWidth = 1.5 * u; cx.stroke();
  txt(label, x + w / 2, y + h / 2, h * 0.42, dis ? '#8a7a6a' : '#fff3e0', 'center', 'rgba(0,0,0,.5)');
  btn(x, y, w, h, fn);
}

// ---------- HUD ----------
function drawHud() {
  const w = hud.width, h = hud.height, u = h / 400, sc = w / innerWidth;
  cx.clearRect(0, 0, w, h); btns = [];
  const st = S.state;
  if (st === 'title') { drawTitle(w, h, u); return; }
  if (st === 'aim') drawAim(u);
  if (['aim', 'roll', 'tally', 'banner'].includes(st)) drawTopBar(w, h, u);
  for (const p of popups) {
    const [sx, sy, wv] = project(p.x, p.y + p.t * 0.12, p.z); if (wv <= 0) continue;
    cx.globalAlpha = Math.min(1, (1.6 - p.t) * 2); txt(p.txt, sx, sy, 14 * u * (1 + Math.max(0, 0.6 - p.t * 2)), p.col, 'center'); cx.globalAlpha = 1;
  }
  if (st === 'tally' && S.tally) drawTally(w, h, u);
  if (st === 'aim') drawControls(w, h, u, sc);
  if (st === 'banner') drawBanner(w, h, u);
  if (st === 'night') drawNightIntro(w, h, u);
  if (st === 'reward') drawReward(w, h, u);
  if (st === 'shop') drawShop(w, h, u);
  if (st === 'dawn') drawDawn(w, h, u);
  if (st === 'win') drawWin(w, h, u);
  if (S.line && st !== 'shop') {
    const n = Math.min(S.line.length, Math.floor(S.lineT * 32)), y = h - 40 * u;
    cx.font = `italic ${15 * u}px ${SERIF}`; const tw = cx.measureText(S.line).width;
    rrect(w / 2 - tw / 2 - 18 * u, y - 17 * u, tw + 36 * u, 34 * u, 10 * u); cx.fillStyle = 'rgba(0,0,0,.65)'; cx.fill();
    txt(S.line.slice(0, n), w / 2 - tw / 2, y, 15 * u, '#e0573f', 'left', 'rgba(0,0,0,.9)', 'italic');
  }
  if (S.msgT > 0 && S.msg) { cx.globalAlpha = Math.min(1, S.msgT * 2); cx.font = `bold ${13 * u}px ${SERIF}`; const tw = cx.measureText(S.msg).width; rrect(w / 2 - tw / 2 - 14 * u, h * 0.52 - 14 * u, tw + 28 * u, 28 * u, 14 * u); cx.fillStyle = 'rgba(80,10,5,.85)'; cx.fill(); txt(S.msg, w / 2, h * 0.52, 13 * u, '#ffd9c0', 'center', null); cx.globalAlpha = 1; }
  if (st === 'fall') {
    cx.fillStyle = `rgba(0,0,0,${Math.min(1, S.t / 2.2)})`; cx.fillRect(0, 0, w, h);
    if (S.t > 2.4) { cx.globalAlpha = Math.min(1, (S.t - 2.4) * 1.5); txt(tr(STR.fall), w / 2, h / 2, 32 * u, '#c4321f', 'center', null, 'italic'); txt(fmt(STR.reached, { n: run.night }), w / 2, h / 2 + 34 * u, 12 * u, '#7a5a46', 'center', null, 'normal'); cx.globalAlpha = 1; }
  }
}
function drawTopBar(w, h, u) {
  const pw = 160 * u, px = 14 * u, py = 12 * u;
  panel(px, py, pw, 78 * u, u);
  txt(tr(STR.night) + ' ' + run.night + '  ·  ' + fmt(STR.turn, { n: run.turn + 1 }), px + 12 * u, py + 15 * u, 11 * u, '#d8b47c');
  txt(tr(STR.debt), px + 12 * u, py + 36 * u, 11 * u, '#9a7a58', 'left', null, 'normal');
  txt(String(turn.target), px + pw - 12 * u, py + 36 * u, 15 * u, '#ff6a52', 'right');
  txt(tr(STR.paid), px + 12 * u, py + 55 * u, 11 * u, '#9a7a58', 'left', null, 'normal');
  const pulse = turn.shown < turn.score ? 1 + Math.sin(T * 40) * 0.05 : 1;
  txt(String(Math.floor(turn.shown)), px + pw - 12 * u, py + 55 * u, 15 * u * pulse, '#8ec5ff', 'right');
  const f = Math.min(1, turn.shown / turn.target);
  rrect(px + 12 * u, py + 66 * u, pw - 24 * u, 4 * u, 2 * u); cx.fillStyle = 'rgba(255,255,255,.08)'; cx.fill();
  if (f > 0) { rrect(px + 12 * u, py + 66 * u, (pw - 24 * u) * f, 4 * u, 2 * u); cx.fillStyle = f >= 1 ? '#8dffa6' : '#8ec5ff'; cx.fill(); }
  txt(fmtClock(run.clock), w / 2, py + 18 * u, 22 * u, '#efe4cc', 'center');
  if (run.boss) txt(tr(run.boss.name).toUpperCase() + '  —  ' + tr(run.boss.desc), w / 2, py + 40 * u, 10.5 * u, '#ff6a52', 'center', 'rgba(0,0,0,.9)', 'italic');
  const gs = run.gessi, gw = 92 * u, gy = py + (run.boss ? 52 : 38) * u;
  gs.forEach((g, i) => {
    const gx = w / 2 - (gs.length * (gw + 6 * u)) / 2 + i * (gw + 6 * u);
    const lit = S.tally && S.tally.trig.includes(i) && S.tally.t > 0.2 && S.tally.t < S.tally.end ? 1 + Math.sin(T * 30) * 0.06 : 1;
    cx.save(); cx.translate(gx + gw / 2, gy + 10 * u); cx.scale(lit, lit);
    rrect(-gw / 2, -10 * u, gw, 20 * u, 10 * u); cx.fillStyle = i === run.disabled ? 'rgba(40,40,40,.8)' : 'rgba(10,6,4,.7)'; cx.fill();
    cx.strokeStyle = g.def.col; cx.lineWidth = 1.6 * u; cx.stroke();
    txt(tr(g.def.name), 0, 0, 9 * u, i === run.disabled ? '#666' : '#efe4cc', 'center', null);
    if (i === run.disabled) { cx.strokeStyle = '#ff3a2a'; cx.beginPath(); cx.moveTo(-gw / 2 + 6 * u, 0); cx.lineTo(gw / 2 - 6 * u, 0); cx.stroke(); }
    cx.restore();
  });
  const n = turn.maxShots, tw = Math.max(118, 26 + n * 14) * u, tx = w - tw - 14 * u;
  panel(tx, py, tw, 60 * u, u);
  txt(tr(STR.shots), tx + 12 * u, py + 14 * u, 11 * u, '#9a7a58', 'left', null);
  for (let i = 0; i < n; i++) {
    cx.beginPath(); cx.arc(tx + 17 * u + i * 14 * u, py + 30 * u, 4.8 * u, 0, 7);
    cx.fillStyle = i < turn.shots ? (turn.shots <= 1 && T % 0.6 < 0.3 ? '#ff4030' : '#efe4cc') : 'rgba(255,255,255,.08)'; cx.fill();
  }
  txt('🦷 ' + run.teeth, tx + 12 * u, py + 48 * u, 12 * u, '#e9c46a', 'left', null);
}
function drawControls(w, h, u, sc) {
  const z = zones(), sw = z.sw * sc, top = z.top * sc, bot = z.bot * sc, cxp = w - sw * 0.5, trackH = bot - top;
  rrect(cxp - 16 * u, top - 8 * u, 32 * u, trackH + 16 * u, 16 * u); cx.fillStyle = 'rgba(10,6,4,.55)'; cx.fill();
  cx.strokeStyle = 'rgba(160,110,60,.3)'; cx.lineWidth = 1.5 * u; cx.stroke();
  const p = S.power, off = p * (trackH - 40 * u);
  if (p > 0) { rrect(cxp - 12 * u, top, 24 * u, off + 20 * u, 12 * u); cx.fillStyle = p > 0.85 ? 'rgba(255,60,40,.45)' : p > 0.5 ? 'rgba(255,160,70,.4)' : 'rgba(220,180,120,.3)'; cx.fill(); }
  const sy = top + off, wc = run.stecca.wood.map(v => Math.round(Math.min(1, v * 1.6) * 255));
  cx.save(); rrect(cxp - 16 * u, top - 8 * u, 32 * u, trackH + 16 * u, 16 * u); cx.clip();
  const grd = cx.createLinearGradient(cxp - 6 * u, 0, cxp + 6 * u, 0); grd.addColorStop(0, `rgb(${wc.map(v => v * .5 | 0)})`); grd.addColorStop(0.5, `rgb(${wc})`); grd.addColorStop(1, `rgb(${wc.map(v => v * .4 | 0)})`);
  cx.fillStyle = grd; cx.beginPath(); cx.moveTo(cxp - 3 * u, sy); cx.lineTo(cxp + 3 * u, sy); cx.lineTo(cxp + 6 * u, sy + 80 * u); cx.lineTo(cxp - 6 * u, sy + 80 * u); cx.closePath(); cx.fill();
  cx.fillStyle = '#2a4a8a'; cx.fillRect(cxp - 3 * u, sy - 4 * u, 6 * u, 5 * u); cx.restore();
  txt(p > 0 ? Math.round(p * 100) + '%' : tr(STR.pull), cxp, top - 20 * u, 11 * u, p > 0 ? '#ffd9a0' : '#9a7a58', 'center');
  if (!p) { cx.globalAlpha = 0.5 + 0.5 * Math.sin(T * 4); txt('▼', cxp, sy + 100 * u, 14 * u, '#d8b47c', 'center', null); cx.globalAlpha = 1; }
  const lx = sw * 0.5;
  rrect(lx - 16 * u, top - 8 * u, 32 * u, trackH + 16 * u, 16 * u); cx.fillStyle = 'rgba(10,6,4,.55)'; cx.fill(); cx.stroke();
  const ang = Math.atan2(S.aimDir[1], S.aimDir[0]);
  cx.save(); rrect(lx - 14 * u, top - 6 * u, 28 * u, trackH + 12 * u, 14 * u); cx.clip();
  for (let i = -20; i <= 20; i++) { const yy = (top + bot) / 2 + ((i * 14 * u + ang * 500 * u) % (trackH + 40 * u)); if (yy < top - 6 * u || yy > bot + 6 * u) continue; const d = 1 - Math.abs(yy - (top + bot) / 2) / (trackH / 2 + 10 * u); cx.fillStyle = `rgba(216,180,124,${0.15 + 0.5 * d})`; cx.fillRect(lx - 9 * u, yy, 18 * u, 2 * u); }
  cx.restore();
  txt(tr(STR.aim), lx, top - 20 * u, 11 * u, '#9a7a58', 'center');
  if (S.firstShot) {
    const hint = tr(STR.hint); cx.font = `normal ${11 * u}px ${SERIF}`; const hw = cx.measureText(hint).width;
    rrect(w / 2 - hw / 2 - 14 * u, h - 30 * u, hw + 28 * u, 24 * u, 12 * u); cx.fillStyle = 'rgba(0,0,0,.7)'; cx.fill();
    txt(hint, w / 2, h - 18 * u, 11 * u, '#e6c690', 'center', null, 'normal');
  }
}
function tracePath(maxSeg, maxLen) {
  const c = cue(); let x = c.x, z = c.z, [dx, dz] = S.aimDir; const pts = [[x, z]]; let hitB = null, len = 0;
  const bx = W / 2 - R, bz = H / 2 - R;
  for (let seg = 0; seg < maxSeg; seg++) {
    let best = 9; hitB = null;
    for (const b of balls) {
      if (b === c || !b.on) continue;
      const ox = b.x - x, oz = b.z - z, tp = ox * dx + oz * dz; if (tp <= 1e-6) continue;
      const pd2 = ox * ox + oz * oz - tp * tp, rr = 4 * R * R; if (pd2 > rr) continue;
      const t = tp - Math.sqrt(rr - pd2); if (t < best) { best = t; hitB = b; }
    }
    let tw = 9, wall = 0;
    if (dx) { const t = ((dx > 0 ? bx : -bx) - x) / dx; if (t < tw) { tw = t; wall = 1; } }
    if (dz) { const t = ((dz > 0 ? bz : -bz) - z) / dz; if (t < tw) { tw = t; wall = 2; } }
    let t = Math.min(best, tw);
    if (len + t > maxLen) { t = maxLen - len; hitB = null; x += dx * t; z += dz * t; pts.push([x, z]); break; }
    x += dx * t; z += dz * t; len += t; pts.push([x, z]);
    if (hitB && best <= tw) break; hitB = null;
    if (wall === 1) dx = -dx; else dz = -dz;
  }
  return { pts, hitB, end: [x, z] };
}
function drawAim(u) {
  const dark = run.boss && run.boss.dark;
  const segs = Math.max(1, gflag('aim') || 1, run.stecca.aim || 1) + 1;
  const p = tracePath(segs, dark ? 0.5 : 6);
  for (let i = 0; i < p.pts.length - 1; i++) line(p.pts[i][0], p.pts[i][1], p.pts[i + 1][0], p.pts[i + 1][1], u, i === 0 ? 'rgba(255,245,225,.75)' : 'rgba(255,245,225,.38)', i === 0 ? 1.6 : 1.2);
  const [ex, ez] = p.end; const [gx, gy] = project(ex, R, ez), [gx2] = project(ex + R, R, ez);
  cx.strokeStyle = 'rgba(255,245,225,.8)'; cx.lineWidth = 1.5 * u; cx.beginPath(); cx.arc(gx, gy, Math.abs(gx2 - gx), 0, 7); cx.stroke();
  if (p.hitB) {
    let nx = p.hitB.x - ex, nz = p.hitB.z - ez; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    const L = (run.stecca.aim ? 0.8 : 0.4) * (dark ? 0.5 : 1);
    line(p.hitB.x, p.hitB.z, p.hitB.x + nx * L, p.hitB.z + nz * L, u, 'rgba(255,110,80,.85)', 1.6);
  }
}
function line(x0, z0, x1, z1, u, col, wd) {
  const a = project(x0, R, z0), b = project(x1, R, z1);
  cx.strokeStyle = col; cx.lineWidth = wd * u; cx.setLineDash([6 * u, 5 * u]); cx.lineDashOffset = -T * 20 * u;
  cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); cx.stroke(); cx.setLineDash([]);
}
function drawTally(w, h, u) {
  const t = S.tally, tt = t.t, y = h * 0.5, bw = 96 * u, bh = 50 * u;
  const wob = a => Math.sin(T * 8 + a) * 0.035;
  if (t.foul && !t.forgiven) {
    const s = 1 + Math.max(0, 0.6 - tt) * 1.2;
    cx.save(); cx.translate(w / 2 + (Math.random() - .5) * 5 * u * Math.max(0, 1 - tt), y - 20 * u); cx.rotate(wob(0) * 1.5); cx.scale(s, s);
    txt('FOUL', 0, 0, 64 * u, '#ff3a2a', 'center', 'rgba(60,0,0,.9)'); cx.restore();
    txt(fmt(STR.foulSub, { n: t.penalty }), w / 2, y + 28 * u, 13 * u, '#ff9a88', 'center', 'rgba(0,0,0,.9)', 'italic');
    return;
  }
  if (t.forgiven) txt(tr(STR.foulFree), w / 2, y - 140 * u, 12 * u, '#c0c0c0', 'center', 'rgba(0,0,0,.9)', 'italic');
  if (!t.n && !t.flat) { if (tt < 1.4) txt(tr(STR.nothing), w / 2, y, 24 * u, 'rgba(200,160,120,' + Math.max(0, 1 - tt / 1.4) + ')', 'center', null, 'italic'); return; }
  const L = t.lines.slice(-5);
  L.forEach((l, i) => {
    const d = 0.15 + i * 0.22; if (tt < d) return;
    const yy = y - 54 * u - (L.length - 1 - i) * 16 * u, s = 1 + Math.max(0, 0.15 - (tt - d)) * 2;
    cx.save(); cx.translate(w / 2, yy); cx.scale(s, s);
    txt(l[0] + (l[1] ? '   ' + l[1] : ''), 0, 0, 12 * u, l[2], 'center', 'rgba(0,0,0,.9)');
    cx.restore();
  });
  const pop = d => tt > d ? 1 + Math.max(0, 0.25 - (tt - d)) * 2 : 1;
  const box = (x, d, fill, top, v, lab) => { cx.save(); cx.translate(x, y); cx.rotate(wob(d * 3)); cx.scale(pop(d), pop(d)); rrect(-bw / 2, -bh / 2, bw, bh, 8 * u); cx.fillStyle = fill; cx.fill(); rrect(-bw / 2, -bh / 2, bw, 5 * u, 3 * u); cx.fillStyle = top; cx.fill(); txt(String(v), 0, 3 * u, 22 * u, '#fff', 'center'); txt(lab, 0, -bh / 2 - 8 * u, 8 * u, '#cbb', 'center', null); cx.restore(); };
  const dd = 0.1 + Math.max(0, L.length - 1) * 0.22;
  box(w / 2 - bw * 0.62, dd, '#163e86', '#3c7be0', t.chips + (t.flat ? '+' + t.flat : ''), tr(STR.points));
  txt('×', w / 2, y, 24 * u, '#efe4cc', 'center');
  box(w / 2 + bw * 0.62, dd + 0.2, '#861616', '#e03c3c', Math.round(t.mult * 10) / 10, tr(STR.mult));
  if (tt > t.end - 0.5) { const s = 1 + Math.max(0, t.end - tt) * 1.2, big = t.total >= turn.target * 0.5; cx.save(); cx.translate(w / 2, y + 54 * u); cx.scale(s, s); txt('+' + t.total, 0, 0, (big ? 34 : 26) * u, big ? '#ffd35a' : '#8ec5ff', 'center'); cx.restore(); if (t.teeth) txt('+' + t.teeth + ' 🦷', w / 2, y + 82 * u, 13 * u, '#e9c46a', 'center'); }
}
function drawBanner(w, h, u) {
  const a = Math.min(1, S.t * 3) * Math.min(1, ((run.boss ? 3.6 : 2.4) - S.t) * 2);
  cx.globalAlpha = Math.max(0, a);
  cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fillRect(0, h * 0.32, w, h * 0.3);
  txt(fmt(STR.turn, { n: run.turn + 1 }) + '   ·   ' + fmtClock(1380 + 120 * run.turn) + ' → ' + fmtClock(1380 + 120 * (run.turn + 1)), w / 2, h * 0.39, 14 * u, '#d8b47c', 'center');
  txt(fmt(STR.owe, { d: turn.target }), w / 2, h * 0.47, 30 * u, '#ff6a52', 'center');
  if (run.boss) { txt(tr(STR.boss), w / 2, h * 0.54, 10 * u, '#9a7a58', 'center', null); txt(tr(run.boss.name) + ': ' + tr(run.boss.desc), w / 2, h * 0.585, 14 * u, '#ff3a2a', 'center', null, 'italic'); }
  cx.globalAlpha = 1;
}
function drawNightIntro(w, h, u) {
  cx.globalAlpha = Math.min(1, S.t * 0.8);
  txt(tr(STR.night) + ' ' + run.night + ' / ' + RUN.nights, w / 2, h * 0.14, 14 * u, '#9a7a58', 'center');
  txt(fmtClock(1380), w / 2, h * 0.24, 44 * u, '#efe4cc', 'center');
  cx.globalAlpha = 1;
}
function drawReward(w, h, u) {
  const r = S.reward, pw = 260 * u, ph = 170 * u, px = w / 2 - pw / 2, py = h * 0.18;
  panel(px, py, pw, ph, u, .82);
  txt(tr(STR.turnPaid), w / 2, py + 24 * u, 20 * u, '#8dffa6', 'center');
  [[tr(STR.reward), r.base], [tr(STR.left), r.left], [tr(STR.interest), r.interest]].forEach((row, i) => { if (S.t < 0.25 + i * 0.25) return; txt(row[0], px + 22 * u, py + (58 + i * 24) * u, 13 * u, '#cdb898', 'left', null, 'normal'); txt('+' + row[1] + ' 🦷', px + pw - 22 * u, py + (58 + i * 24) * u, 13 * u, '#e9c46a', 'right', null); });
  if (S.t > 1) { txt(tr(STR.total), px + 22 * u, py + 140 * u, 15 * u, '#efe4cc'); txt('🦷 ' + run.teeth, px + pw - 22 * u, py + 140 * u, 17 * u, '#ffd35a', 'right'); }
  if (S.t > 1.2 && T % 1.4 < 1) txt(tr(STR.cont), w / 2, py + ph + 20 * u, 12 * u, '#cdb898', 'center', null, 'normal');
}
function drawCard(o, x, y, cw, ch, u, onBuy) {
  const d = o.def, kind = o.type === 'gesso' ? STR.kGesso : o.type === 'bilia' ? STR.kBilia : STR.kStecca;
  const lift = o.sold ? 0 : Math.sin(T * 2 + x) * 2 * u;
  cx.save(); cx.translate(0, lift); if (o.sold) cx.globalAlpha = 0.35;
  rrect(x, y, cw, ch, 10 * u); const g = cx.createLinearGradient(0, y, 0, y + ch); g.addColorStop(0, '#2a1a12'); g.addColorStop(1, '#120a07'); cx.fillStyle = g; cx.fill();
  cx.strokeStyle = 'rgba(200,150,90,.35)'; cx.lineWidth = 1.5 * u; cx.stroke();
  if (o.type === 'gesso') { rrect(x + 8 * u, y + 8 * u, cw - 16 * u, 46 * u, 6 * u); cx.fillStyle = d.col; cx.fill(); cx.fillStyle = 'rgba(255,255,255,.18)'; for (let k = 0; k < 6; k++) cx.fillRect(x + 14 * u + k * (cw - 28 * u) / 6, y + 12 * u, 2 * u, 38 * u); }
  else { rrect(x + 8 * u, y + 8 * u, cw - 16 * u, 46 * u, 6 * u); cx.fillStyle = '#1a2a1a'; cx.fill(); }
  if (o.type === 'bilia') { cx.beginPath(); cx.arc(x + cw / 2, y + 31 * u, 16 * u, 0, 7); cx.fillStyle = d.col; cx.fill(); cx.strokeStyle = 'rgba(0,0,0,.5)'; cx.stroke(); cx.beginPath(); cx.arc(x + cw / 2 - 5 * u, y + 25 * u, 4 * u, 0, 7); cx.fillStyle = 'rgba(255,255,255,.6)'; cx.fill(); }
  if (o.type === 'stecca') { const wc = d.wood.map(v => Math.round(Math.min(1, v * 1.6) * 255)); cx.save(); cx.translate(x + cw / 2, y + 31 * u); cx.rotate(-0.4); cx.fillStyle = `rgb(${wc})`; cx.fillRect(-50 * u, -3 * u, 100 * u, 6 * u); cx.fillStyle = '#2a4a8a'; cx.fillRect(46 * u, -3 * u, 5 * u, 6 * u); cx.restore(); }
  txt(tr(kind), x + 14 * u, y + 66 * u, 8.5 * u, '#9a7a58', 'left', null);
  const nm = wrap(tr(d.name), cw - 24 * u, 13 * u, 'bold'); nm.forEach((l, i) => txt(l, x + 14 * u, y + (82 + i * 15) * u, 13 * u, '#efe4cc', 'left', null));
  const ds = wrap(tr(d.desc), cw - 24 * u, 10 * u); ds.slice(0, 5).forEach((l, i) => txt(l, x + 14 * u, y + (84 + nm.length * 15 + 6 + i * 13) * u, 10 * u, '#bfa888', 'left', null, 'normal'));
  if (o.type === 'bilia') txt(tr(STR.replaces), x + 14 * u, y + ch - 44 * u, 8.5 * u, '#7a6a5a', 'left', null, 'italic');
  cx.restore();
  if (onBuy) button(o.sold ? tr(STR.sold) : d.price + ' 🦷', x + 14 * u, y + ch - 34 * u, cw - 28 * u, 26 * u, u, onBuy, run.teeth >= d.price ? '#8a2018' : '#4a2a20', o.sold);
}
function drawShop(w, h, u) {
  const sh = S.shop;
  cx.fillStyle = 'rgba(0,0,0,.45)'; cx.fillRect(0, 0, w, h);
  txt(tr(STR.shop), w / 2, 26 * u, 22 * u, '#d8b47c', 'center');
  txt(tr(STR.shopSub), w / 2, 48 * u, 11 * u, '#9a7a58', 'center', null, 'italic');
  txt('🦷 ' + run.teeth, w - 20 * u, 26 * u, 18 * u, '#ffd35a', 'right');
  txt(tr(STR.night) + ' ' + run.night + '  ·  ' + fmtClock(run.clock), 20 * u, 26 * u, 12 * u, '#9a7a58', 'left');
  const cw = 150 * u, ch = 210 * u, gap = 16 * u, nO = Math.max(1, sh.offers.length), tot = nO * cw + (nO - 1) * gap, x0 = w / 2 - tot / 2 - 70 * u, y0 = 66 * u;
  sh.offers.forEach((o, i) => drawCard(o, x0 + i * (cw + gap), y0, cw, ch, u, () => buy(i)));
  const ix = x0 + tot + 24 * u, iw = Math.min(200 * u, w - ix - 16 * u);
  panel(ix, y0, iw, ch, u, .7);
  txt(tr(STR.yours), ix + 10 * u, y0 + 14 * u, 8.5 * u, '#9a7a58', 'left', null);
  for (let i = 0; i < 4; i++) {
    const g = run.gessi[i], gy = y0 + 26 * u + i * 26 * u;
    rrect(ix + 10 * u, gy, iw - 20 * u, 22 * u, 11 * u); cx.fillStyle = g ? (sh.sel === i ? 'rgba(120,30,20,.8)' : 'rgba(30,18,12,.9)') : 'rgba(255,255,255,.04)'; cx.fill();
    if (g) {
      cx.strokeStyle = g.def.col; cx.lineWidth = 1.4 * u; cx.stroke();
      txt(sh.sel === i ? tr(STR.sell) + ' +' + Math.floor(g.def.price / 2) + ' 🦷' : tr(g.def.name) + (g.def.grow && g.n ? ' (' + g.n + ')' : ''), ix + iw / 2, gy + 11 * u, 9.5 * u, '#efe4cc', 'center', null);
      btn(ix + 10 * u, gy, iw - 20 * u, 22 * u, () => { if (sh.sel === i) sellGesso(i); else sh.sel = i; });
    }
  }
  const sy = y0 + 136 * u;
  txt(tr(STR.kStecca) + ': ' + tr(run.stecca.name), ix + 10 * u, sy, 9.5 * u, '#cdb898', 'left', null);
  for (let n = 1; n <= 15; n++) {
    const bx = ix + 16 * u + ((n - 1) % 8) * ((iw - 26 * u) / 8), by = sy + 22 * u + Math.floor((n - 1) / 8) * 20 * u, sp = run.set[n];
    cx.beginPath(); cx.arc(bx, by, 7 * u, 0, 7);
    const c = BALL_COL[n > 8 ? n - 8 : n]; cx.fillStyle = sp ? sp.col : `rgb(${c.map(v => Math.min(255, Math.pow(v, 0.45) * 255 | 0))})`; cx.fill();
    if (sp) { cx.strokeStyle = '#fff'; cx.lineWidth = 1.2 * u; cx.stroke(); }
    else if (n > 8) { cx.save(); cx.beginPath(); cx.arc(bx, by, 7 * u, 0, 7); cx.clip(); cx.fillStyle = '#e8dcc0'; cx.fillRect(bx - 7 * u, by - 7 * u, 14 * u, 3.5 * u); cx.fillRect(bx - 7 * u, by + 3.5 * u, 14 * u, 3.5 * u); cx.restore(); }
  }
  const by = y0 + ch + 16 * u;
  button(tr(STR.reroll) + '  ' + sh.reroll + ' 🦷', w / 2 - 210 * u, by, 170 * u, 34 * u, u, reroll, '#3a2a20', run.teeth < sh.reroll);
  button((sh.nightNext ? tr(STR.nextNight) : tr(STR.next)) + ' →', w / 2 + 20 * u, by, 190 * u, 34 * u, u, leaveShop, '#8a2018');
}
function drawDawn(w, h, u) {
  const a = Math.min(1, S.t * 0.7);
  cx.fillStyle = `rgba(40,60,90,${0.25 * a})`; cx.fillRect(0, 0, w, h);
  cx.globalAlpha = a;
  txt('06:00', w / 2, h * 0.24, 46 * u, '#dfe8f5', 'center');
  txt(tr(STR.dawn), w / 2, h * 0.36, 18 * u, '#a8c0e0', 'center');
  txt(fmt(STR.survived, { n: run.night }), w / 2, h * 0.44, 13 * u, '#cdd8e8', 'center', null, 'italic');
  if (S.t > 1.2 && T % 1.4 < 1) txt(tr(STR.cont), w / 2, h * 0.62, 12 * u, '#a8b8d0', 'center', null, 'normal');
  cx.globalAlpha = 1;
}
function drawWin(w, h, u) {
  cx.fillStyle = `rgba(0,0,0,${Math.min(0.85, S.t * 0.3)})`; cx.fillRect(0, 0, w, h);
  if (S.t > 1) { cx.globalAlpha = Math.min(1, S.t - 1); txt(tr(STR.win), w / 2, h * 0.36, 38 * u, '#ffd35a', 'center'); }
  if (S.t > 2.5) { cx.globalAlpha = Math.min(1, S.t - 2.5); txt(tr(STR.winSub), w / 2, h * 0.5, 14 * u, '#cdb898', 'center', null, 'italic'); }
  if (S.t > 4.5) { cx.globalAlpha = Math.min(1, S.t - 4.5); txt(tr(STR.winSub2), w / 2, h * 0.6, 22 * u, '#c4321f', 'center', null, 'italic'); }
  cx.globalAlpha = 1;
}
function drawTitle(w, h, u) {
  const g = cx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(0.5, 'rgba(0,0,0,.15)'); g.addColorStop(1, 'rgba(0,0,0,.7)');
  cx.fillStyle = g; cx.fillRect(0, 0, w, h);
  cx.globalAlpha = Math.random() < 0.04 ? 0.4 : 1; txt('FOUL', w / 2, h * 0.34, 112 * u, '#d22a1c', 'center', 'rgba(40,0,0,.9)'); cx.globalAlpha = 1;
  txt(tr(STR.sub), w / 2, h * 0.34 + 66 * u, 15 * u, '#d8b47c', 'center');
  txt(tr(STR.tag), w / 2, h * 0.34 + 92 * u, 12 * u, '#8a6a50', 'center', null, 'italic');
  if (T % 1.6 < 1.1) txt(tr(STR.tap), w / 2, h * 0.78, 16 * u, '#efe4cc', 'center', 'rgba(0,0,0,.9)', 'normal');
  if (S.best) txt(fmt(STR.best, { n: S.best }), w / 2, h * 0.78 + 24 * u, 11 * u, '#7a5a46', 'center', null, 'normal');
  txt(tr(STR.by), w - 12 * u, h - 14 * u, 10 * u, '#6a4a36', 'right', null, 'normal');
  ['it', 'en'].forEach((l, i) => button(l.toUpperCase(), 14 * u + i * 58 * u, h - 40 * u, 50 * u, 28 * u, u, () => setLang(l), LANG.cur === l ? '#8a2018' : '#2a1a12'));
}

// ---------- loop + qualità adattiva ----------
const QF = +new URLSearchParams(location.search).get('q') || 0;
let qScale = QF || 0.85, fpsAcc = 0, fpsN = 0, fps = 60, lowT = 0;
function resize() { Engine.resize(qScale); const d = Math.min(window.devicePixelRatio || 1, 2); hud.width = Math.round(innerWidth * d); hud.height = Math.round(innerHeight * d); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
resize(); rack(); updatePockets();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 1) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; if (!QF && fps < 42 && qScale > 0.5) { lowT++; if (lowT >= 2) { qScale = Math.max(0.5, qScale * 0.85); resize(); lowT = 0; } } else lowT = 0; }
  update(dt); render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__foul = { S, get run() { return run; }, get turn() { return turn; }, balls: () => balls, shoot, startRun, setupTurn, openShop, buy, afterTally, afterReward, afterDawn, get fps() { return fps; }, setAim(x, z, p) { S.aimDir = [x, z]; S.power = p; } };
