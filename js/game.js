'use strict';
// ============================================================
//  FOUL — "Ultima Buca"   ·   demo giocabile v0.2
//  Creato da AgonyApp
// ============================================================

const hud = document.getElementById('hud');
const cx = hud.getContext('2d');
const U = g => Engine.upload(g);

// ---------- costanti tavolo ----------
const W = 2.24, H = 1.12, R = 0.037, RW = 0.12;
const POCKETS = [
  [-W / 2 - 0.015, -H / 2 - 0.015, 0.085], [W / 2 + 0.015, -H / 2 - 0.015, 0.085],
  [-W / 2 - 0.015, H / 2 + 0.015, 0.085], [W / 2 + 0.015, H / 2 + 0.015, 0.085],
  [0, -H / 2 - 0.03, 0.074], [0, H / 2 + 0.03, 0.074]
];
const pocketU = new Float32Array(POCKETS.flat());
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
add(MS.b(0.026, 0.026, 0.026), 0, [.02, .06, .22], 0.72, 0.063, H / 2 + 0.06, { spec: .2 });     // gesso
add(MS.b(0.1, 0.02, 0.1), 0, [.04, .04, .045], -0.62, 0.06, -(H / 2 + 0.06), { spec: 2 });        // posacenere
// sedia
add(MS.b(0.64, 1.25, 0.06), 4, [.07, .022, .01], 0, 0.0, -1.32, { spec: .3 });
add(MS.b(0.6, 0.07, 0.5), 4, [.07, .022, .01], 0, -0.36, -1.1, { spec: .3 });
// il Padrone
const PZ = -1.05;
const PAD = Models.padrone(PZ);
for (const p of PAD.parts) add(U(p.geo), p.mat, p.col, 0, 0, 0, { spec: p.spec });
const eyeObjs = PAD.eyes.map(e => add(MS.sph, 3, [0, 0, 0], e[0], e[1], e[2], { s: 0.0032, noCast: true }));
const emberObj = add(MS.sph, 3, [2, .5, .1], ...PAD.ember, { s: 0.0055, noCast: true });
// telefono rosso
add(MS.b(0.13, 0.22, 0.06), 0, [.20, .01, .01], -1.3, 0.35, -2.53, { spec: 1.5 });
add(MS.b(0.04, 0.16, 0.04), 0, [.16, .008, .008], -1.36, 0.36, -2.49, { spec: 1.5 });
const phoneBulb = add(MS.sph, 3, [0, 0, 0], -1.3, 0.52, -2.53, { s: 0.022, noCast: true });
// stecca
const stick = add(MS.stick, 4, [.42, .25, .1], 0, 0, 0, { spec: 1, hide: true });
const stickTip = add(MS.tip, 0, [.03, .07, .25], 0, 0, 0, { hide: true });
const cones = [{ mesh: MS.beam, h: 1.44, M: M4.model(LP[0], 1.44, LP[2], null, 1) }];
const LVP = M4.mul(M4.persp(125 * Math.PI / 180, 1, 0.3, 3.2), M4.look(LP, [LP[0], LP[1] - 1, LP[2]], [0, 0, -1]));

// ---------- bilie ----------
let balls = [];
function mkBall(n, x, z) {
  const b = { n, x, z, vx: 0, vz: 0, on: true, rot: M3.ortho(M3.axis(0.3, 1, 0.2, Math.random() * 6)), ob: null };
  b.ob = add(MS.ball, 2, n ? BALL_COL[n > 8 ? n - 8 : n] : [1, 1, 1], x, R, z, { s: R, spec: 1, stripe: n === 0 ? -1 : n > 8 ? 1 : 0, num: n });
  return b;
}
function rack() {
  for (const b of balls) { const i = objs.indexOf(b.ob); if (i >= 0) objs.splice(i, 1); }
  balls = [mkBall(0, -W / 4, 0)];
  const nums = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15].sort(() => Math.random() - 0.5);
  nums.splice(4, 0, 8);
  let k = 0; const x0 = W / 4, dx = 2 * R * 0.866 + 0.001;
  for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) balls.push(mkBall(nums[k++], x0 + row * dx, (i - row / 2) * (2 * R + 0.001)));
}
const cue = () => balls[0];

// ---------- fisica ----------
let shot = null;
function physics(dt) {
  const n = Math.max(1, Math.ceil(dt / (1 / 480))); const h = dt / n;
  for (let s = 0; s < n; s++) {
    for (const b of balls) {
      if (!b.on) continue;
      const sp = Math.hypot(b.vx, b.vz); if (sp === 0) continue;
      const ns = Math.max(0, sp - (0.42 + 0.3 * sp) * h);
      if (ns < 0.006) { b.vx = b.vz = 0; continue; }
      b.vx *= ns / sp; b.vz *= ns / sp; b.x += b.vx * h; b.z += b.vz * h;
      const bx = W / 2 - R, bz = H / 2 - R;
      if (Math.abs(b.x) > bx && Math.abs(b.z) < H / 2 - 0.1) { b.x = Math.sign(b.x) * bx; if (b.vx * Math.sign(b.x) > 0) { const v = Math.abs(b.vx); b.vx = -b.vx * 0.76; b.vz *= 0.92; rail(b, v); } }
      if (Math.abs(b.z) > bz && Math.abs(b.x) < W / 2 - 0.1 && Math.abs(b.x) > 0.08) { b.z = Math.sign(b.z) * bz; if (b.vz * Math.sign(b.z) > 0) { const v = Math.abs(b.vz); b.vz = -b.vz * 0.76; b.vx *= 0.92; rail(b, v); } }
      for (const p of POCKETS) { if (Math.hypot(b.x - p[0], b.z - p[1]) < p[2] - R * 0.25) { pot(b, p); break; } }
      if (b.on && (Math.abs(b.x) > W / 2 + 0.07 || Math.abs(b.z) > H / 2 + 0.07)) { let best = POCKETS[0], bd = 9; for (const p of POCKETS) { const d = Math.hypot(b.x - p[0], b.z - p[1]); if (d < bd) { bd = d; best = p; } } pot(b, best); }
    }
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i]; if (!a.on) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const c = balls[j]; if (!c.on) continue;
        const dx = a.x - c.x, dz = a.z - c.z, d2 = dx * dx + dz * dz;
        if (d2 >= 4 * R * R || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, ov = (2 * R - d) / 2;
        a.x += nx * ov; a.z += nz * ov; c.x -= nx * ov; c.z -= nz * ov;
        const vn = (a.vx - c.vx) * nx + (a.vz - c.vz) * nz;
        if (vn < 0) { const imp = -(1 + 0.94) * vn / 2; a.vx += imp * nx; a.vz += imp * nz; c.vx -= imp * nx; c.vz -= imp * nz; hit(a, c, -vn); }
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
  if (a.n === 0 || c.n === 0) { const o = a.n === 0 ? c : a; shot.touched.add(o.n); if (shot.first == null) shot.first = o.n; }
}
const sinking = [];
function pot(b, p) {
  b.on = false; b.sx = b.x; b.sz = b.z; b.px = p[0]; b.pz = p[1]; b.st = 0; sinking.push(b);
  SFX.gulp(); shake(0.01);
  if (shot) { shot.potted.push(b.n); if (b.n) popup(b.x, 0.1, b.z, '+' + val(b.n), '#8ec5ff'); }
}

// ---------- stato ----------
const S = {
  state: 'title', night: 1, score: 0, shown: 0, target: 300, shots: 7, aimDir: [1, 0], power: 0,
  t: 0, tally: null, lines: [], line: null, lineT: 0, cam: null, best: 0, ringing: false, firstShot: true
};
try { S.best = +localStorage.getItem('foul_best') || 0; } catch (e) { }
const LINES = {
  intro: n => n === 1 ? ['Tuo padre mi doveva dei soldi.', 'Adesso me li devi tu.', `Stanotte voglio ${S.target}. Hai ${S.shots} tiri.`, 'Il pavimento è vecchio. Non farlo arrabbiare.']
    : [`Notte ${n}. Il debito cresce.`, `${S.target}. ${S.shots} tiri.`, 'Le buche ricordano il tuo odore.'],
  none: ['Mh.', 'Tuo padre almeno ci provava.', 'Il legno scricchiola. Senti?', 'Tic. Tac.', 'Le buche hanno fame.', 'Non guardare me. Guarda il tavolo.'],
  good: ['Fortuna.', 'Non abituarti.', 'Ancora.', 'Le bocche ringraziano.', 'Così mi piaci.'],
  foul: ['FALLO. La bianca è mia.', 'La bianca non si dà in pasto.', 'Hai sentito? Ha masticato.'],
  last: ['Ultimo tiro. Il telefono è per te.', 'Rispondi dopo. Se c\'è un dopo.'],
  paid: ['Pagato. Per stanotte.', 'Domani il debito raddoppia.'],
  rerack: ['Il tavolo è vuoto. Le rimetto.']
};
const pick = a => a[Math.floor(Math.random() * a.length)];
function say(t) { S.lines.push(t); }

// ---------- camera ----------
const CAMS = {
  aim: { e: [0, 1.85, 1.72], t: [0, -0.2, -0.5], fov: 48 },
  boss: { e: [0.06, 0.78, 0.55], t: [0, 0.62, -1.05], fov: 34 },
  title: { e: [1.5, 0.9, 1.7], t: [0, 0.2, -0.5], fov: 44 }
};
S.cam = { e: CAMS.title.e.slice(), t: CAMS.title.t.slice(), fov: 44 };
let camGoal = 'title', shakeA = 0, VP = null, IVP = null, VIEW = null, camE = [0, 0, 0];
function shake(a) { shakeA = Math.max(shakeA, a); }

// ---------- effetti ----------
let li = 1, flick = 0, blackout = 0, flash = [0, 0, 0, 0], ten = 0, emberT = 0, eyeT = 0, phoneI = 0, eyeI = 0, emberI = 0.4;
const smokes = [], popups = [];
function popup(x, y, z, txt, col) { popups.push({ x, y, z, txt, col, t: 0 }); }

// ---------- input ----------
// sinistra: rotella mira fine · destra: stecca (potenza) · centro: tocca il tavolo per mirare
const ctl = { aimId: null, fineId: null, fineY: 0, powId: null, powY0: 0 };
function zones() {
  const w = innerWidth, h = innerHeight, sw = Math.min(110, w * 0.12);
  return { w, h, sw, top: h * 0.3, bot: h * 0.88 };
}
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
function aimAt(px, py) {
  const p = toTable(px, py), c = cue(), dx = p[0] - c.x, dz = p[1] - c.z, l = Math.hypot(dx, dz);
  if (l > 0.02) S.aimDir = [dx / l, dz / l];
}
function rotAim(a) { const [x, z] = S.aimDir, c = Math.cos(a), s = Math.sin(a); S.aimDir = [x * c - z * s, x * s + z * c]; }
function goFull() {
  try { const d = document.documentElement; const r = (d.requestFullscreen || d.webkitRequestFullscreen); if (r) { const p = r.call(d); if (p && p.catch) p.catch(() => { }); } } catch (e) { }
  try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { }); } catch (e) { }
}
addEventListener('pointerdown', e => {
  SFX.init();
  if (S.state === 'title') { goFull(); startRun(); return; }
  if (S.state === 'intro') { S.lineT = 99; return; }
  if (S.state === 'tally') { if (S.tally) S.tally.t = Math.max(S.tally.t, 2.4); return; }
  if (S.state !== 'aim' || !IVP) return;
  const z = zones();
  if (e.clientX > z.w - z.sw * 1.15 && ctl.powId === null) { ctl.powId = e.pointerId; ctl.powY0 = Math.max(z.top, Math.min(e.clientY, z.top + 30)); S.power = 0; return; }
  if (e.clientX < z.sw && ctl.fineId === null) { ctl.fineId = e.pointerId; ctl.fineY = e.clientY; return; }
  if (ctl.aimId === null) { ctl.aimId = e.pointerId; aimAt(e.clientX, e.clientY); }
});
addEventListener('pointermove', e => {
  if (S.state !== 'aim') return;
  const z = zones();
  if (e.pointerId === ctl.powId) { S.power = Math.max(0, Math.min(1, (e.clientY - ctl.powY0) / (z.bot - z.top - 30))); }
  else if (e.pointerId === ctl.fineId) { rotAim((e.clientY - ctl.fineY) * 0.0018); ctl.fineY = e.clientY; }
  else if (e.pointerId === ctl.aimId) aimAt(e.clientX, e.clientY);
});
function endPointer(e) {
  if (e.pointerId === ctl.powId) { ctl.powId = null; if (S.state === 'aim' && S.power > 0.06) shoot(); else S.power = 0; }
  if (e.pointerId === ctl.fineId) ctl.fineId = null;
  if (e.pointerId === ctl.aimId) ctl.aimId = null;
}
addEventListener('pointerup', endPointer); addEventListener('pointercancel', e => { if (e.pointerId === ctl.powId) { ctl.powId = null; S.power = 0; } endPointer(e); });

function shoot() {
  const c = cue(), sp = 0.4 + S.power * 5.6;
  c.vx = S.aimDir[0] * sp; c.vz = S.aimDir[1] * sp;
  SFX.cue(S.power); shake(0.003 + S.power * 0.008);
  shot = { rails: 0, touched: new Set(), first: null, potted: [] };
  S.shots--; S.state = 'roll'; S.power = 0; S.firstShot = false; ctl.aimId = ctl.fineId = ctl.powId = null;
}

// ---------- flusso ----------
function startRun() { S.night = 1; S.score = 0; S.shown = 0; S.target = 300; S.shots = 7; rack(); startNight(); }
function startNight() {
  S.state = 'intro'; camGoal = 'boss'; S.lines = LINES.intro(S.night).slice(); S.line = null; S.lineT = 0;
  const c = cue(), t = balls[1]; const dx = t.x - c.x, dz = t.z - c.z, l = Math.hypot(dx, dz); S.aimDir = [dx / l, dz / l];
  SFX.creak();
}
function endShot() {
  const s = shot; shot = null;
  const objPots = s.potted.filter(n => n !== 0), foul = s.potted.includes(0);
  const labels = []; let chips = 0, mult = 1;
  for (const n of objPots) chips += val(n);
  if (objPots.length) {
    if (s.rails) { mult += Math.min(s.rails, 4); labels.push(['SPONDA +' + Math.min(s.rails, 4), '#ffab5c']); }
    if (objPots.length > 1) { mult += 2 * (objPots.length - 1); labels.push(['COMBO ×' + objPots.length, '#ff6a5a']); }
    if (s.touched.size >= 2) { mult += 1; labels.push(['CARAMBOLA +1', '#e9d77a']); }
    if (objPots.includes(8)) { mult *= 2; labels.push(['LA NERA ×2', '#c79bff']); blackout = 0.35; SFX.sting(); }
  }
  let total = chips * mult;
  if (foul) { total = 0; S.shots = Math.max(0, S.shots - 1); labels.length = 0; flash = [0.5, 0, 0, 0.4]; shake(0.025); SFX.foul(); eyeT = 1.6; respawnCue(); }
  S.tally = { chips, mult, total, labels, foul, t: 0, added: false, n: objPots.length };
  S.state = 'tally';
  if (foul) say(pick(LINES.foul)); else if (!objPots.length) say(pick(LINES.none)); else if (total >= 60) say(pick(LINES.good));
  if (total > 0) SFX.chips();
}
function respawnCue() {
  const c = cue(); c.on = true; c.vx = c.vz = 0; c.x = -W / 4; c.z = 0;
  for (let k = 0; k < 40; k++) { if (!balls.some(b => b !== c && b.on && Math.hypot(b.x - c.x, b.z - c.z) < 2.2 * R)) break; c.z = (Math.random() - 0.5) * (H - 4 * R); c.x = -W / 4 - Math.random() * 0.3; }
  const i = sinking.indexOf(c); if (i >= 0) sinking.splice(i, 1);
}
function afterTally() {
  S.tally = null;
  if (S.score >= S.target) { S.state = 'paid'; S.t = 0; camGoal = 'boss'; S.lines.push(...LINES.paid); SFX.paid(); SFX.ring(false); S.ringing = false; return; }
  if (S.shots <= 0) { startFall(); return; }
  if (balls.slice(1).every(b => !b.on)) { say(LINES.rerack[0]); const c = cue(), cx0 = c.x, cz0 = c.z; rack(); balls[0].x = cx0; balls[0].z = cz0; if (balls.slice(1).some(b => Math.hypot(b.x - cx0, b.z - cz0) < 2.2 * R)) respawnCue(); }
  if (S.shots === 1 && !S.ringing) { S.ringing = true; SFX.ring(true); say(pick(LINES.last)); }
  S.state = 'aim';
}
function startFall() {
  S.state = 'fall'; S.t = 0; SFX.ring(false); S.ringing = false; SFX.sting(); SFX.creak(); shake(0.05); blackout = 0.6;
  if (S.night > S.best) { S.best = S.night; try { localStorage.setItem('foul_best', S.best); } catch (e) { } }
}

// ---------- update ----------
let last = performance.now(), T = 0;
function update(dt) {
  T += dt; S.t += dt;
  const goal = CAMS[camGoal]; const k = 1 - Math.exp(-dt * (S.state === 'fall' ? 1 : 2.2));
  if (S.state === 'title') { const a = T * 0.07; goal.e = [Math.sin(a) * 1.9, 0.95 + Math.sin(T * 0.13) * 0.1, Math.cos(a) * 1.9 + 0.1]; }
  for (let i = 0; i < 3; i++) { S.cam.e[i] += (goal.e[i] - S.cam.e[i]) * k; S.cam.t[i] += (goal.t[i] - S.cam.t[i]) * k; }
  S.cam.fov += (goal.fov - S.cam.fov) * k;
  shakeA *= Math.exp(-dt * 6);
  const br = [Math.sin(T * 0.6) * 0.008, Math.sin(T * 0.8 + 1) * 0.005, Math.sin(T * 0.45 + 2) * 0.006];
  camE = [S.cam.e[0] + br[0] + (Math.random() - 0.5) * shakeA * 2, S.cam.e[1] + br[1] + (Math.random() - 0.5) * shakeA * 2, S.cam.e[2] + br[2]];
  let tgt = S.cam.t;
  if (S.state === 'fall') { const f = Math.min(1, S.t / 2.2); camE[1] -= f * f * 3.2; tgt = [S.cam.t[0], S.cam.t[1] - f * 2.6, S.cam.t[2]]; }
  VIEW = M4.look(camE, tgt, [0, 1, 0]);
  VP = M4.mul(M4.persp(S.cam.fov * Math.PI / 180, innerWidth / innerHeight, 0.03, 30), VIEW); IVP = M4.inv(VP);

  const goalTen = S.state === 'title' ? 0.05 : S.state === 'fall' ? 1 : Math.min(1, (S.shots <= 2 ? 0.4 : 0) + (S.shots <= 1 ? 0.35 : 0));
  ten += (goalTen - ten) * Math.min(1, dt * 1.5);

  flick -= dt; blackout -= dt;
  if (flick <= 0 && Math.random() < dt * (0.12 + ten * 0.8)) { flick = 0.04 + Math.random() * 0.1; SFX.flicker(); }
  let l = 1 + Math.sin(T * 50) * 0.01 + Math.sin(T * 7.3) * 0.015;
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
  eyeI = eyeT > 0 ? 3 : 0.5 + 0.2 * Math.sin(T * 0.7);
  for (const e of eyeObjs) e.col.set([eyeI, eyeI * 0.04, eyeI * 0.02]);
  const ring = S.ringing && (T % 3) < 0.9 && ((T % 3) < 0.35 || (T % 3) > 0.45);
  phoneI += ((ring ? 1.6 : 0) - phoneI) * Math.min(1, dt * 25);
  phoneBulb.col.set([phoneI * 2, phoneI * 0.1, phoneI * 0.05]);
  flash[3] *= Math.exp(-dt * 3);

  if (S.state === 'roll' || sinking.length) physics(Math.min(dt, 1 / 30));
  for (let i = sinking.length - 1; i >= 0; i--) { const b = sinking[i]; b.st += dt * 3; if (b.st >= 1) sinking.splice(i, 1); }
  if (S.state === 'roll' && !moving()) endShot();

  if (!S.line && S.lines.length) { S.line = S.lines.shift(); S.lineT = 0; }
  if (S.line) { S.lineT += dt; if (S.lineT > 1.3 + S.line.length * 0.055) S.line = null; }
  if (S.state === 'intro' && !S.line && !S.lines.length) { S.state = 'aim'; camGoal = 'aim'; }

  if (S.state === 'tally') {
    const t = S.tally; t.t += dt;
    if (t.t > 1.3 && !t.added) { t.added = true; S.score += t.total; if (t.total) { SFX.mult(); shake(0.006 + Math.min(0.02, t.total / 8000)); } }
    if (t.t > 2.7 && S.shown >= S.score - 0.5) afterTally();
  }
  if (S.state === 'paid' && S.t > 4.5 && !S.lines.length && !S.line) { S.night++; S.target = Math.round(S.target * 1.8 / 10) * 10; S.shots = 7; rack(); startNight(); }
  if (S.state === 'fall' && S.t > 5) { S.state = 'title'; camGoal = 'title'; blackout = 0; rack(); }
  if (S.shown < S.score) { const step = Math.max(1, Math.ceil((S.score - S.shown) * dt * 4)); const before = Math.floor(S.shown / 10); S.shown = Math.min(S.score, S.shown + step); if (Math.floor(S.shown / 10) !== before) SFX.tick(Math.floor(S.shown / 10) % 24); }
  if (S.state === 'title') S.shown = S.score;

  if (S.state === 'aim') {
    const c = cue(), gap = R + 0.015 + S.power * 0.3 + (S.power ? 0 : Math.sin(T * 2.5) * 0.004), pitch = 0.09;
    const ax = S.aimDir[0] * Math.cos(pitch), ay = -Math.sin(pitch), az = S.aimDir[1] * Math.cos(pitch);
    const tip = [c.x - S.aimDir[0] * gap, R + 0.006, c.z - S.aimDir[1] * gap];
    const rot = M3.basis(ax, ay, az);
    stick.M = M4.model(tip[0] - ax * 0.672, tip[1] - ay * 0.672, tip[2] - az * 0.672, rot);
    stickTip.M = M4.model(tip[0] - ax * 0.012, tip[1] - ay * 0.012, tip[2] - az * 0.012, rot);
    stick.hide = stickTip.hide = false;
  } else stick.hide = stickTip.hide = true;

  for (const p of popups) p.t += dt;
  while (popups.length && popups[0].t > 1.6) popups.shift();
}

// ---------- render ----------
function bill(x, y, z, s) {
  const r = [VIEW[0] * s, VIEW[4] * s, VIEW[8] * s, VIEW[1] * s, VIEW[5] * s, VIEW[9] * s, 0, 0, s];
  return M4.model(x, y, z, r, 1);
}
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
    ...PAD.eyes.map(e => ({ a: eyeI * 0.25, tint: [1, .05, .02], M: bill(e[0], e[1], e[2] + 0.005, 0.03) }))
  ];
  if (phoneI > 0.02) glows.push({ a: phoneI, tint: [1, .05, .02], M: bill(-1.3, 0.52, -2.5, 0.25) });
  Engine.render({
    vp: VP, lvp: LVP, cam: camE, lp: LP, li, time: T, pockets: pocketU,
    ember: new Float32Array([...PAD.ember, emberI * 0.5]), phone: new Float32Array([-1.3, 0.52, -2.45, phoneI]),
    objs, cones, smokes: smk, glows, ten, flash, expo: 1.7
  });
  drawHud();
}

// ---------- HUD ----------
const SERIF = 'Georgia, "Noto Serif", "Times New Roman", serif';
function txt(t, x, y, s, col, al = 'left', sh = 'rgba(0,0,0,.85)', w = 'bold') {
  cx.font = `${w} ${s}px ${SERIF}`; cx.textAlign = al; cx.textBaseline = 'middle';
  if (sh) { cx.fillStyle = sh; cx.fillText(t, x, y + Math.max(1, s / 14)); }
  cx.fillStyle = col; cx.fillText(t, x, y);
}
function rrect(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
function panel(x, y, w, h, u) { rrect(x, y, w, h, 8 * u); cx.fillStyle = 'rgba(10,6,4,.62)'; cx.fill(); cx.strokeStyle = 'rgba(160,110,60,.25)'; cx.lineWidth = 1.5 * u; cx.stroke(); }
function drawHud() {
  const w = hud.width, h = hud.height, u = h / 400, sc = w / innerWidth;
  cx.clearRect(0, 0, w, h);
  if (S.state === 'title') { drawTitle(w, h, u); return; }
  if (S.state === 'aim') drawAim(u);
  if (S.state !== 'fall') {
    const pw = 150 * u, ph = 76 * u, px = 14 * u, py = 12 * u;
    panel(px, py, pw, ph, u);
    txt('NOTTE ' + S.night, px + 12 * u, py + 15 * u, 12 * u, '#d8b47c');
    txt('Debito', px + 12 * u, py + 35 * u, 11 * u, '#9a7a58', 'left', null, 'normal');
    txt(String(S.target), px + pw - 12 * u, py + 35 * u, 15 * u, '#ff6a52', 'right');
    txt('Pagato', px + 12 * u, py + 54 * u, 11 * u, '#9a7a58', 'left', null, 'normal');
    const pulse = S.shown < S.score ? 1 + Math.sin(T * 40) * 0.05 : 1;
    txt(String(Math.floor(S.shown)), px + pw - 12 * u, py + 54 * u, 15 * u * pulse, '#8ec5ff', 'right');
    const f = Math.min(1, S.shown / S.target);
    rrect(px + 12 * u, py + 65 * u, pw - 24 * u, 4 * u, 2 * u); cx.fillStyle = 'rgba(255,255,255,.08)'; cx.fill();
    if (f > 0) { rrect(px + 12 * u, py + 65 * u, (pw - 24 * u) * f, 4 * u, 2 * u); cx.fillStyle = f >= 1 ? '#8dffa6' : '#8ec5ff'; cx.fill(); }
    const tw = 118 * u, tx = w - tw - 14 * u;
    panel(tx, py, tw, 42 * u, u);
    txt('TIRI', tx + 12 * u, py + 14 * u, 11 * u, '#9a7a58', 'left', null);
    for (let i = 0; i < 7; i++) {
      const on = i < S.shots, bx = tx + 17 * u + i * 14 * u, by = py + 29 * u;
      cx.beginPath(); cx.arc(bx, by, 4.8 * u, 0, 7);
      cx.fillStyle = on ? (S.shots <= 1 && T % 0.6 < 0.3 ? '#ff4030' : '#efe4cc') : 'rgba(255,255,255,.08)'; cx.fill();
    }
  }
  for (const p of popups) {
    const [sx, sy, wv] = project(p.x, p.y + p.t * 0.12, p.z); if (wv <= 0) continue;
    cx.globalAlpha = Math.min(1, (1.6 - p.t) * 2); txt(p.txt, sx, sy, 14 * u * (1 + Math.max(0, 0.6 - p.t * 2)), p.col, 'center'); cx.globalAlpha = 1;
  }
  if (S.state === 'tally' && S.tally) drawTally(w, h, u);
  if (S.state === 'aim') drawControls(w, h, u, sc);
  if (S.line) {
    const n = Math.min(S.line.length, Math.floor(S.lineT * 32)), y = h - 40 * u;
    cx.font = `italic ${15 * u}px ${SERIF}`; const tw = cx.measureText(S.line).width;
    rrect(w / 2 - tw / 2 - 18 * u, y - 17 * u, tw + 36 * u, 34 * u, 10 * u); cx.fillStyle = 'rgba(0,0,0,.6)'; cx.fill();
    txt(S.line.slice(0, n), w / 2 - tw / 2, y, 15 * u, '#e0573f', 'left', 'rgba(0,0,0,.9)', 'italic');
  }
  if (S.state === 'paid') { cx.globalAlpha = Math.min(1, S.t); txt('DEBITO PAGATO', w / 2, h * 0.38, 34 * u, '#8dffa6', 'center'); cx.globalAlpha = 1; }
  if (S.state === 'fall') {
    cx.fillStyle = `rgba(0,0,0,${Math.min(1, S.t / 2.2)})`; cx.fillRect(0, 0, w, h);
    if (S.t > 2.4) { cx.globalAlpha = Math.min(1, (S.t - 2.4) * 1.5); txt("Un'altra buca.", w / 2, h / 2, 32 * u, '#c4321f', 'center', null, 'italic'); txt('Sei arrivato alla notte ' + S.night, w / 2, h / 2 + 34 * u, 12 * u, '#7a5a46', 'center', null, 'normal'); cx.globalAlpha = 1; }
  }
}
function drawControls(w, h, u, sc) {
  const z = zones(), sw = z.sw * sc, top = z.top * sc, bot = z.bot * sc;
  // stecca a destra (potenza)
  const cxp = w - sw * 0.5, trackH = bot - top;
  rrect(cxp - 16 * u, top - 8 * u, 32 * u, trackH + 16 * u, 16 * u); cx.fillStyle = 'rgba(10,6,4,.55)'; cx.fill();
  cx.strokeStyle = 'rgba(160,110,60,.3)'; cx.lineWidth = 1.5 * u; cx.stroke();
  const p = S.power, off = p * (trackH - 40 * u);
  // riempimento potenza
  if (p > 0) { rrect(cxp - 12 * u, top, 24 * u, off + 20 * u, 12 * u); const gcol = p > 0.85 ? 'rgba(255,60,40,.45)' : p > 0.5 ? 'rgba(255,160,70,.4)' : 'rgba(220,180,120,.3)'; cx.fillStyle = gcol; cx.fill(); }
  // la stecca disegnata
  const sy = top + off;
  cx.save(); rrect(cxp - 16 * u, top - 8 * u, 32 * u, trackH + 16 * u, 16 * u); cx.clip();
  const grd = cx.createLinearGradient(cxp - 6 * u, 0, cxp + 6 * u, 0); grd.addColorStop(0, '#5a3214'); grd.addColorStop(0.5, '#c08a4c'); grd.addColorStop(1, '#4a2810');
  cx.fillStyle = grd; cx.beginPath(); cx.moveTo(cxp - 3 * u, sy); cx.lineTo(cxp + 3 * u, sy); cx.lineTo(cxp + 6 * u, sy + 80 * u); cx.lineTo(cxp - 6 * u, sy + 80 * u); cx.closePath(); cx.fill();
  cx.fillStyle = '#2a4a8a'; cx.fillRect(cxp - 3 * u, sy - 4 * u, 6 * u, 5 * u); cx.restore();
  txt(p > 0 ? Math.round(p * 100) + '%' : 'TIRA', cxp, top - 20 * u, 11 * u, p > 0 ? '#ffd9a0' : '#9a7a58', 'center');
  if (!p) { cx.globalAlpha = 0.5 + 0.5 * Math.sin(T * 4); txt('▼', cxp, sy + 100 * u, 14 * u, '#d8b47c', 'center', null); cx.globalAlpha = 1; }
  // rotella mira fine a sinistra
  const lx = sw * 0.5;
  rrect(lx - 16 * u, top - 8 * u, 32 * u, trackH + 16 * u, 16 * u); cx.fillStyle = 'rgba(10,6,4,.55)'; cx.fill(); cx.stroke();
  const ang = Math.atan2(S.aimDir[1], S.aimDir[0]);
  cx.save(); cx.beginPath(); rrect(lx - 14 * u, top - 6 * u, 28 * u, trackH + 12 * u, 14 * u); cx.clip();
  for (let i = -20; i <= 20; i++) { const yy = (top + bot) / 2 + ((i * 14 * u + ang * 500 * u) % (trackH + 40 * u)); if (yy < top - 6 * u || yy > bot + 6 * u) continue; const d = 1 - Math.abs(yy - (top + bot) / 2) / (trackH / 2 + 10 * u); cx.fillStyle = `rgba(216,180,124,${0.15 + 0.5 * d})`; cx.fillRect(lx - 9 * u, yy, 18 * u, 2 * u); }
  cx.restore();
  txt('MIRA', lx, top - 20 * u, 11 * u, '#9a7a58', 'center');
  if (S.firstShot) {
    const hint = 'Tocca il tavolo per mirare  ·  rotella a sinistra per la mira fine  ·  tira giù la stecca a destra per colpire';
    cx.font = `normal ${11 * u}px ${SERIF}`; const hw = cx.measureText(hint).width;
    rrect(w / 2 - hw / 2 - 14 * u, h - 30 * u, hw + 28 * u, 24 * u, 12 * u); cx.fillStyle = 'rgba(0,0,0,.7)'; cx.fill();
    txt(hint, w / 2, h - 18 * u, 11 * u, '#e6c690', 'center', null, 'normal');
  }
}
function drawAim(u) {
  const c = cue(); const d = S.aimDir;
  let best = 9, hitB = null;
  for (const b of balls) {
    if (b === c || !b.on) continue;
    const ox = b.x - c.x, oz = b.z - c.z, tp = ox * d[0] + oz * d[1]; if (tp <= 0) continue;
    const pd2 = ox * ox + oz * oz - tp * tp, rr = 4 * R * R; if (pd2 > rr) continue;
    const t = tp - Math.sqrt(rr - pd2); if (t < best) { best = t; hitB = b; }
  }
  let tw = 9; const bx = W / 2 - R, bz = H / 2 - R;
  if (d[0]) tw = Math.min(tw, ((d[0] > 0 ? bx : -bx) - c.x) / d[0]);
  if (d[1]) tw = Math.min(tw, ((d[1] > 0 ? bz : -bz) - c.z) / d[1]);
  const t = Math.min(best, tw), ex = c.x + d[0] * t, ez = c.z + d[1] * t;
  line(c.x, c.z, ex, ez, u, 'rgba(255,245,225,.75)', 1.6);
  const [gx, gy] = project(ex, R, ez), [gx2] = project(ex + R, R, ez);
  cx.strokeStyle = 'rgba(255,245,225,.8)'; cx.lineWidth = 1.5 * u; cx.beginPath(); cx.arc(gx, gy, Math.abs(gx2 - gx), 0, 7); cx.stroke();
  if (hitB && best <= tw) {
    let nx = hitB.x - ex, nz = hitB.z - ez; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    line(hitB.x, hitB.z, hitB.x + nx * 0.4, hitB.z + nz * 0.4, u, 'rgba(255,110,80,.85)', 1.6);
  } else {
    let rx = d[0], rz = d[1]; if (Math.abs(Math.abs(ex) - bx) < 1e-3) rx = -rx; else rz = -rz;
    line(ex, ez, ex + rx * 0.3, ez + rz * 0.3, u, 'rgba(255,245,225,.3)', 1.2);
  }
}
function line(x0, z0, x1, z1, u, col, wd) {
  const a = project(x0, R, z0), b = project(x1, R, z1);
  cx.strokeStyle = col; cx.lineWidth = wd * u; cx.setLineDash([6 * u, 5 * u]); cx.lineDashOffset = -T * 20 * u;
  cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); cx.stroke(); cx.setLineDash([]);
}
function drawTally(w, h, u) {
  const t = S.tally, tt = t.t, y = h * 0.3, bw = 92 * u, bh = 48 * u;
  const wob = a => Math.sin(T * 8 + a) * 0.035;
  if (t.foul) {
    const s = 1 + Math.max(0, 0.6 - tt) * 1.2;
    cx.save(); cx.translate(w / 2 + (Math.random() - .5) * 5 * u * Math.max(0, 1 - tt), y); cx.rotate(wob(0) * 1.5); cx.scale(s, s);
    txt('FOUL', 0, 0, 64 * u, '#ff3a2a', 'center', 'rgba(60,0,0,.9)'); cx.restore();
    txt('La bianca è caduta  ·  −1 tiro', w / 2, y + 48 * u, 13 * u, '#ff9a88', 'center', 'rgba(0,0,0,.9)', 'italic');
    return;
  }
  if (!t.n) { if (tt < 1.4) txt('Niente.', w / 2, y, 24 * u, 'rgba(200,160,120,' + Math.max(0, 1 - tt / 1.4) + ')', 'center', null, 'italic'); return; }
  t.labels.forEach((l, i) => { if (tt > 0.15 + i * 0.18) txt(l[0], w / 2, y - 42 * u - i * 17 * u, 12 * u, l[1], 'center'); });
  const pop = d => tt > d ? 1 + Math.max(0, 0.25 - (tt - d)) * 2 : 1;
  const box = (x, d, fill, top, val) => { cx.save(); cx.translate(x, y); cx.rotate(wob(d * 3)); cx.scale(pop(d), pop(d)); rrect(-bw / 2, -bh / 2, bw, bh, 8 * u); cx.fillStyle = fill; cx.fill(); rrect(-bw / 2, -bh / 2, bw, 5 * u, 3 * u); cx.fillStyle = top; cx.fill(); txt(String(val), 0, 2 * u, 26 * u, '#fff', 'center'); cx.restore(); };
  if (tt > 0.1) box(w / 2 - bw * 0.62, 0.1, '#163e86', '#3c7be0', t.chips);
  if (tt > 0.35) txt('×', w / 2, y, 24 * u, '#efe4cc', 'center');
  if (tt > 0.5) box(w / 2 + bw * 0.62, 0.5, '#861616', '#e03c3c', t.mult);
  if (tt > 1.0) { const s = 1 + Math.max(0, 1.4 - tt) * 1.2, big = t.total >= 300; cx.save(); cx.translate(w / 2, y + 52 * u); cx.scale(s, s); txt('+' + t.total, 0, 0, (big ? 34 : 26) * u, big ? '#ffd35a' : '#8ec5ff', 'center'); cx.restore(); }
}
function drawTitle(w, h, u) {
  const g = cx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(0.5, 'rgba(0,0,0,.15)'); g.addColorStop(1, 'rgba(0,0,0,.7)');
  cx.fillStyle = g; cx.fillRect(0, 0, w, h);
  const fl = Math.random() < 0.04 ? 0.4 : 1;
  cx.globalAlpha = fl; txt('FOUL', w / 2, h * 0.36, 112 * u, '#d22a1c', 'center', 'rgba(40,0,0,.9)'); cx.globalAlpha = 1;
  txt('U L T I M A   B U C A', w / 2, h * 0.36 + 66 * u, 15 * u, '#d8b47c', 'center');
  txt('Tuo padre aveva un debito. Ora è tuo.', w / 2, h * 0.36 + 92 * u, 12 * u, '#8a6a50', 'center', null, 'italic');
  if (T % 1.6 < 1.1) txt('Tocca per giocare', w / 2, h * 0.8, 16 * u, '#efe4cc', 'center', 'rgba(0,0,0,.9)', 'normal');
  if (S.best) txt('Notte più lunga: ' + S.best, w / 2, h * 0.8 + 24 * u, 11 * u, '#7a5a46', 'center', null, 'normal');
  txt('Creato da AgonyApp', w - 12 * u, h - 14 * u, 10 * u, '#6a4a36', 'right', null, 'normal');
}

// ---------- loop + qualità adattiva ----------
const QF = +new URLSearchParams(location.search).get('q') || 0;
let qScale = QF || 0.85, fpsAcc = 0, fpsN = 0, fps = 60, lowT = 0;
function resize() {
  Engine.resize(qScale);
  const d = Math.min(window.devicePixelRatio || 1, 2);
  hud.width = Math.round(innerWidth * d); hud.height = Math.round(innerHeight * d);
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
resize(); rack();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 1) {
    fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0;
    if (!QF && fps < 42 && qScale > 0.5) { lowT++; if (lowT >= 2) { qScale = Math.max(0.5, qScale * 0.85); resize(); lowT = 0; } } else lowT = 0;
  }
  update(dt); render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__foul = { S, balls: () => balls, shoot, startRun, get fps() { return fps; }, get q() { return qScale; }, setAim(x, z, p) { S.aimDir = [x, z]; S.power = p; }, cam(n) { camGoal = n; } };
