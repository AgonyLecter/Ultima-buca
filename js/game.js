'use strict';
// ============================================================
//  FOUL — "Ultima Buca"   ·   demo grafica giocabile
//  Creato da AgonyApp
// ============================================================

const G = Engine.gl;
const hud = document.getElementById('hud');
const cx = hud.getContext('2d');

// ---------- costanti tavolo ----------
const W = 2.24, H = 1.12, R = 0.037, RW = 0.12;
const POCKETS = [
  [-W / 2 - 0.015, -H / 2 - 0.015, 0.085], [W / 2 + 0.015, -H / 2 - 0.015, 0.085],
  [-W / 2 - 0.015, H / 2 + 0.015, 0.085], [W / 2 + 0.015, H / 2 + 0.015, 0.085],
  [0, -H / 2 - 0.03, 0.074], [0, H / 2 + 0.03, 0.074]
];
const pocketU = new Float32Array(POCKETS.flat());
const LP = [0, 1.48, 0];
const BALL_COL = { 1: [.78, .55, .04], 2: [.05, .12, .48], 3: [.58, .04, .03], 4: [.24, .05, .32], 5: [.72, .26, .03], 6: [.03, .30, .12], 7: [.32, .06, .03], 8: [.018, .018, .02] };
const val = n => n === 8 ? 50 : 10 + n * 2;

// ---------- mesh ----------
const MS = {
  ball: Engine.sphere(16, 12), sph: Engine.sphere(10, 8),
  floor: Engine.box(12, 0.02, 12), wallB: Engine.box(12, 5, 0.1), wallS: Engine.box(0.1, 5, 12),
  cloth: Engine.box(W, 0.02, H), railL: Engine.box(W + 2 * RW, 0.06, RW), railS: Engine.box(RW, 0.06, H),
  apron: Engine.box(W + 2 * RW, 0.2, H + 2 * RW), leg: Engine.box(0.13, 0.62, 0.13),
  shade: Engine.cone(0.09, 0.36, 0.2), beam: Engine.cone(0.33, 1.2, 1.44), cord: Engine.box(0.012, 2, 0.012),
  stick: Engine.box(0.016, 0.016, 1.3), stickTip: Engine.box(0.017, 0.017, 0.03),
  b: (sx, sy, sz) => Engine.box(sx, sy, sz)
};

// ---------- scena statica ----------
const objs = [];
function add(mesh, mat, col, x, y, z, o = {}) { const ob = Object.assign({ mesh, mat, col: new Float32Array(col), M: M4.model(x, y, z, o.r || null, o.s || 1), spec: 0 }, o); objs.push(ob); return ob; }
const WOOD = [.36, .13, .06], DARK = [.03, .028, .03], SKIN = [.26, .2, .17];
add(MS.floor, 6, [1, 1, 1], 0, -0.81, 0);
add(MS.wallB, 5, [1, 1, 1], 0, 1.7, -2.6);
add(MS.wallS, 5, [1, 1, 1], -3.4, 1.7, 0); add(MS.wallS, 5, [1, 1, 1], 3.4, 1.7, 0);
add(MS.wallB, 5, [1, 1, 1], 0, 1.7, 3.3);
add(MS.cloth, 1, [1, 1, 1], 0, -0.01, 0);
add(MS.railL, 4, WOOD, 0, 0.02, -(H / 2 + RW / 2), { spec: .35 }); add(MS.railL, 4, WOOD, 0, 0.02, H / 2 + RW / 2, { spec: .35 });
add(MS.railS, 4, WOOD, -(W / 2 + RW / 2), 0.02, 0, { spec: .35 }); add(MS.railS, 4, WOOD, W / 2 + RW / 2, 0.02, 0, { spec: .35 });
add(MS.apron, 4, [.2, .07, .035], 0, -0.11, 0);
for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(MS.leg, 4, [.18, .06, .03], sx * (W / 2 + 0.02), -0.5, sz * (H / 2 + 0.02));
add(MS.shade, 0, [.04, .11, .05], LP[0], 1.64, LP[2], { spec: .8 });
const bulb = add(MS.sph, 3, [3, 2.4, 1.5], LP[0], 1.495, LP[2], { s: 0.045 });
add(MS.cord, 0, [.01, .01, .01], LP[0], 2.64, LP[2]);
add(MS.b(0.028, 0.028, 0.028), 0, [.05, .12, .35], 0.72, 0.064, H / 2 + 0.06);           // gesso
add(MS.b(0.11, 0.025, 0.11), 0, [.05, .05, .05], -0.55, 0.0625, -(H / 2 + 0.06), { spec: .9 }); // posacenere
// il Padrone (scalato attorno al suo posto: più grande del normale)
const PZ = -0.98, PK = 1.35;
function addP(mesh, mat, col, x, y, z, o = {}) {
  const r = o.r ? o.r.map(v => v * PK) : [PK, 0, 0, 0, PK, 0, 0, 0, PK];
  return add(mesh, mat, col, x * PK, y * PK, PZ + (z - PZ) * PK, Object.assign({}, o, { r, s: o.s || 1 }));
}
addP(MS.b(0.62, 1.15, 0.07), 4, [.12, .045, .02], 0, -0.05, PZ - 0.27);
addP(MS.b(0.58, 0.07, 0.5), 4, [.12, .045, .02], 0, -0.33, PZ - 0.05);
addP(MS.b(0.46, 0.55, 0.28), 0, DARK, 0, 0.02, PZ - 0.04, { spec: .1 });
addP(MS.b(0.56, 0.12, 0.30), 0, DARK, 0, 0.25, PZ - 0.04, { spec: .1 });
addP(MS.b(0.08, 0.08, 0.08), 7, SKIN, 0, 0.33, PZ);
addP(MS.sph, 7, [.17, .13, .11], 0, 0.43, PZ, { r: [0.095, 0, 0, 0, 0.14, 0, 0, 0, 0.1] });
addP(MS.b(0.11, 0.008, 0.01), 3, [.09, 0, 0], 0, 0.375, PZ + 0.094);            // bocca
addP(MS.b(0.38, 0.012, 0.34), 0, [.018, .016, .015], 0, 0.5, PZ);
addP(MS.b(0.21, 0.13, 0.19), 0, [.018, .016, .015], 0, 0.57, PZ - 0.01);
addP(MS.b(0.215, 0.025, 0.195), 0, [.12, .02, .02], 0, 0.52, PZ - 0.01);           // nastro
for (const sx of [-1, 1]) {
  addP(MS.b(0.11, 0.32, 0.12), 0, DARK, sx * 0.28, 0.1, PZ);
  addP(MS.b(0.1, 0.09, 0.26), 0, DARK, sx * 0.25, 0.0, PZ + 0.15);
  addP(MS.sph, 7, SKIN, sx * 0.24, 0.045, -0.72, { s: 0.055 });
  addP(MS.b(0.022, 0.014, 0.022), 0, [.6, .45, .1], sx * 0.215, 0.09, -0.71, { spec: 1.5 });
}
addP(MS.b(0.006, 0.006, 0.06), 0, [.8, .78, .7], 0.045, 0.385, PZ + 0.13);
const ember = addP(MS.sph, 3, [2, .5, .1], 0.045, 0.385, PZ + 0.163, { s: 0.008 });
const EMB = [0.045 * PK, 0.385 * PK, PZ + 0.17 * PK];
const eyes = [-1, 1].map(sx => addP(MS.sph, 3, [0, 0, 0], sx * 0.036, 0.465, PZ + 0.097, { s: 0.0085 }));
// telefono rosso
add(MS.b(0.13, 0.22, 0.06), 0, [.32, .02, .02], -1.3, 0.35, -2.53, { spec: .6 });
add(MS.b(0.04, 0.16, 0.04), 0, [.25, .015, .015], -1.36, 0.36, -2.49, { spec: .6 });
const phoneBulb = add(MS.sph, 3, [0, 0, 0], -1.3, 0.52, -2.53, { s: 0.025 });
// stecca
const stick = add(MS.stick, 4, [.5, .3, .12], 0, 0, 0, { spec: .5, hide: true });
const stickTip = add(MS.stickTip, 0, [.08, .15, .4], 0, 0, 0, { hide: true });
const cones = [{ mesh: MS.beam, h: 1.44, M: M4.model(LP[0], 1.44, LP[2], null, 1) }];

// ---------- bilie ----------
let balls = [];
function mkBall(n, x, z) { const b = { n, x, z, vx: 0, vz: 0, on: true, rot: M3.axis(0.3, 1, 0.2, Math.random() * 6), ob: null }; b.rot = M3.ortho(b.rot); b.ob = add(MS.ball, 2, n ? BALL_COL[n > 8 ? n - 8 : n] : [1, 1, 1], x, R, z, { s: R, spec: 1.1, stripe: n === 0 ? -1 : n > 8 ? 1 : 0 }); return b; }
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
let shot = null; // statistiche del tiro in corso
function physics(dt) {
  const n = Math.max(1, Math.ceil(dt / (1 / 480))); const h = dt / n;
  for (let s = 0; s < n; s++) {
    for (const b of balls) {
      if (!b.on) continue;
      const sp = Math.hypot(b.vx, b.vz); if (sp === 0) continue;
      const ns = Math.max(0, sp - (0.42 + 0.3 * sp) * h);
      if (ns < 0.006) { b.vx = b.vz = 0; continue; }
      b.vx *= ns / sp; b.vz *= ns / sp; b.x += b.vx * h; b.z += b.vz * h;
      // sponde (con varchi alle buche)
      const bx = W / 2 - R, bz = H / 2 - R;
      if (Math.abs(b.x) > bx && Math.abs(b.z) < H / 2 - 0.1) { b.x = Math.sign(b.x) * bx; if (b.vx * Math.sign(b.x) > 0) { const v = Math.abs(b.vx); b.vx = -b.vx * 0.76; b.vz *= 0.92; rail(b, v); } }
      if (Math.abs(b.z) > bz && Math.abs(b.x) < W / 2 - 0.1 && Math.abs(b.x) > 0.08) { b.z = Math.sign(b.z) * bz; if (b.vz * Math.sign(b.z) > 0) { const v = Math.abs(b.vz); b.vz = -b.vz * 0.76; b.vx *= 0.92; rail(b, v); } }
      // buche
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
        if (vn < 0) {
          const imp = -(1 + 0.94) * vn / 2;
          a.vx += imp * nx; a.vz += imp * nz; c.vx -= imp * nx; c.vz -= imp * nz;
          hit(a, c, -vn);
        }
      }
    }
  }
  // rotazione di rotolamento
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
  SFX.gulp(); shake(0.012);
  if (shot) { shot.potted.push(b.n); if (b.n) popup(b.x, 0.1, b.z, '+' + val(b.n), '#7fb8ff', 1); }
}

// ---------- stato di gioco ----------
const S = {
  state: 'title', night: 1, score: 0, shown: 0, target: 300, shots: 7, aimDir: [1, 0], power: 0,
  drag: null, t: 0, tally: null, lines: [], line: null, lineT: 0, cam: null, fallT: 0, best: 0, ringing: false
};
try { S.best = +localStorage.getItem('foul_best') || 0; } catch (e) { }

const LINES = {
  intro: n => n === 1 ? ['Tuo padre mi doveva dei soldi.', 'Adesso me li devi tu.', `Stanotte voglio ${S.target}. Hai ${S.shots} tiri.`, 'Il pavimento è vecchio. Non farlo arrabbiare.']
    : [`Notte ${n}. Il debito cresce.`, `${S.target}. ${S.shots} tiri.`, 'Le buche hanno ricordato il tuo odore.'],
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
  aim: { e: [0, 1.8, 1.78], t: [0, -0.25, -0.62], fov: 50 },
  boss: { e: [0.08, 0.62, 0.95], t: [0, 0.47, -1.0], fov: 42 },
  title: { e: [1.5, 0.9, 1.7], t: [0, 0.05, -0.3], fov: 44 }
};
S.cam = { e: CAMS.title.e.slice(), t: CAMS.title.t.slice(), fov: 44 };
let camGoal = 'title', shakeA = 0, VP = null, IVP = null, camE = [0, 0, 0];
function shake(a) { shakeA = Math.max(shakeA, a); }

// ---------- effetti ----------
let li = 1, flick = 0, blackout = 0, flash = [0, 0, 0, 0], ten = 0, emberT = 0, eyeT = 0, phoneI = 0;
const smokes = [];
const popups = [];
function popup(x, y, z, txt, col, big = 0) { popups.push({ x, y, z, txt, col, t: 0, big }); }

// ---------- input ----------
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
function goFull() {
  try { const d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen || (() => { })).call(d)?.catch?.(() => { }); } catch (e) { }
  try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { }); } catch (e) { }
}
addEventListener('pointerdown', e => {
  SFX.init();
  if (S.state === 'title') { goFull(); startRun(); return; }
  if (S.state === 'intro') { S.lineT = 99; return; }
  if (S.state === 'tally') { if (S.tally) S.tally.t = Math.max(S.tally.t, 2.4); return; }
  if (S.state === 'aim' && IVP) { S.drag = { s: toTable(e.clientX, e.clientY), id: e.pointerId }; S.power = 0; }
});
addEventListener('pointermove', e => {
  if (!S.drag || S.state !== 'aim' || e.pointerId !== S.drag.id) return;
  const p = toTable(e.clientX, e.clientY), dx = S.drag.s[0] - p[0], dz = S.drag.s[1] - p[1], l = Math.hypot(dx, dz);
  if (l > 0.025) S.aimDir = [dx / l, dz / l];
  S.power = Math.min(1, Math.max(0, (l - 0.02) / 0.55));
});
addEventListener('pointerup', e => {
  if (!S.drag || e.pointerId !== S.drag.id) return; S.drag = null;
  if (S.state === 'aim' && S.power > 0.04) shoot(); else S.power = 0;
});

function shoot() {
  const c = cue(), sp = 0.4 + S.power * 5.6;
  c.vx = S.aimDir[0] * sp; c.vz = S.aimDir[1] * sp;
  SFX.cue(S.power); shake(0.004 + S.power * 0.01);
  shot = { rails: 0, touched: new Set(), first: null, potted: [] };
  S.shots--; S.state = 'roll'; S.power = 0; stick.hide = stickTip.hide = true;
}

// ---------- flusso ----------
function startRun() {
  S.night = 1; S.score = 0; S.shown = 0; S.target = 300; S.shots = 7; rack(); startNight();
}
function startNight() {
  S.state = 'intro'; camGoal = 'boss'; S.lines = LINES.intro(S.night).slice(); S.line = null; S.lineT = 0; S.aimDir = [1, 0];
  SFX.creak();
}
function endShot() {
  const s = shot; shot = null;
  const objPots = s.potted.filter(n => n !== 0), foul = s.potted.includes(0);
  const labels = []; let chips = 0, mult = 1;
  for (const n of objPots) chips += val(n);
  if (objPots.length) {
    if (s.rails) { mult += Math.min(s.rails, 4); labels.push(['SPONDA +' + Math.min(s.rails, 4), '#ff9a3c']); }
    if (objPots.length > 1) { mult += 2 * (objPots.length - 1); labels.push(['COMBO ×' + objPots.length, '#ff5a5a']); }
    if (s.touched.size >= 2) { mult += 1; labels.push(['CARAMBOLA +1', '#e6d36a']); }
    if (objPots.includes(8)) { mult *= 2; labels.push(['LA NERA ×2', '#c084ff']); blackout = 0.35; SFX.sting(); }
  }
  let total = chips * mult;
  if (foul) { total = 0; S.shots = Math.max(0, S.shots - 1); labels.length = 0; labels.push(['FOUL  −1 TIRO', '#ff2a2a']); flash = [0.6, 0, 0, 0.55]; shake(0.03); SFX.foul(); eyeT = 1.6; respawnCue(); }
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
  if (S.score >= S.target) {
    S.state = 'paid'; S.t = 0; camGoal = 'boss'; S.lines.push(...LINES.paid); SFX.paid(); SFX.ring(false); S.ringing = false;
    return;
  }
  if (S.shots <= 0) { startFall(); return; }
  if (balls.slice(1).every(b => !b.on)) { say(LINES.rerack[0]); const c = cue(), cx0 = c.x, cz0 = c.z; rack(); balls[0].x = cx0; balls[0].z = cz0; if (balls.slice(1).some(b => Math.hypot(b.x - cx0, b.z - cz0) < 2.2 * R)) respawnCue(); }
  if (S.shots === 1 && !S.ringing) { S.ringing = true; SFX.ring(true); say(pick(LINES.last)); }
  S.state = 'aim';
}
function startFall() {
  S.state = 'fall'; S.t = 0; SFX.ring(false); S.ringing = false; SFX.sting(); SFX.creak(); shake(0.06); blackout = 0.6;
  if (S.night > S.best) { S.best = S.night; try { localStorage.setItem('foul_best', S.best); } catch (e) { } }
}

// ---------- update ----------
let last = performance.now(), T = 0, fpsAcc = 0, fpsN = 0, fps = 60;
function update(dt) {
  T += dt; S.t += dt;
  // camera
  const goal = CAMS[camGoal]; const k = 1 - Math.exp(-dt * (S.state === 'fall' ? 1 : 2.4));
  if (S.state === 'title') { const a = T * 0.08; goal.e = [Math.sin(a) * 1.9, 0.8 + Math.sin(T * 0.13) * 0.1, Math.cos(a) * 1.9 + 0.2]; }
  for (let i = 0; i < 3; i++) { S.cam.e[i] += (goal.e[i] - S.cam.e[i]) * k; S.cam.t[i] += (goal.t[i] - S.cam.t[i]) * k; }
  S.cam.fov += (goal.fov - S.cam.fov) * k;
  shakeA *= Math.exp(-dt * 6);
  const br = [Math.sin(T * 0.7) * 0.012, Math.sin(T * 0.9 + 1) * 0.008, Math.sin(T * 0.5 + 2) * 0.01];
  camE = [S.cam.e[0] + br[0] + (Math.random() - 0.5) * shakeA * 2, S.cam.e[1] + br[1] + (Math.random() - 0.5) * shakeA * 2, S.cam.e[2] + br[2]];
  let tgt = S.cam.t;
  if (S.state === 'fall') { // il pavimento cede
    const f = Math.min(1, S.t / 2.2); camE[1] -= f * f * 3.2; tgt = [S.cam.t[0], S.cam.t[1] - f * 2.6, S.cam.t[2]];
  }
  const asp = innerWidth / innerHeight;
  VP = M4.mul(M4.persp(S.cam.fov * Math.PI / 180, asp, 0.03, 30), M4.look(camE, tgt, [0, 1, 0])); IVP = M4.inv(VP);

  // tensione
  const goalTen = S.state === 'title' ? 0.1 : S.state === 'fall' ? 1 : Math.min(1, (S.shots <= 2 ? 0.45 : 0) + (S.shots <= 1 ? 0.35 : 0) + 0.15);
  ten += (goalTen - ten) * Math.min(1, dt * 1.5);

  // lampada che sfarfalla
  flick -= dt; blackout -= dt;
  if (flick <= 0 && Math.random() < dt * (0.25 + ten * 1.2)) { flick = 0.04 + Math.random() * 0.12; SFX.flicker(); }
  let l = 1 + Math.sin(T * 50) * 0.015 + Math.sin(T * 7.3) * 0.02;
  if (flick > 0) l *= 0.25 + Math.random() * 0.4;
  if (blackout > 0) l *= 0.05;
  if (S.state === 'fall') l *= Math.max(0, 1 - S.t * 0.6);
  li += (l - li) * Math.min(1, dt * 30);
  bulb.col.set([3 * li, 2.4 * li, 1.5 * li]);

  // brace e fumo
  emberT += dt; const inh = (emberT % 7) < 1.1 ? Math.sin((emberT % 7) / 1.1 * Math.PI) : 0;
  const ei = 0.35 + inh * 1.4 + Math.sin(T * 13) * 0.05;
  ember.col.set([2.2 * ei, 0.55 * ei, 0.1 * ei]);
  if (Math.random() < dt * (3 + inh * 10)) smokes.push({ x: EMB[0] + Math.random() * 0.01, y: EMB[1] + 0.01, z: EMB[2], t: 0, vx: (Math.random() - 0.5) * 0.03 });
  for (const s of smokes) { s.t += dt; s.y += dt * 0.07; s.x += s.vx * dt + Math.sin(T + s.t * 2) * 0.0015; }
  while (smokes.length && smokes[0].t > 5) smokes.shift();
  // occhi
  eyeT -= dt; if (eyeT < -6 && Math.random() < dt * ten * 0.5) eyeT = 0.25 + Math.random() * 0.4;
  const eI = eyeT > 0 ? 1.6 : 0.3 + 0.12 * Math.sin(T * 0.7); for (const e of eyes) e.col.set([eI, eI * 0.05, eI * 0.02]);
  // telefono
  const ring = S.ringing && (T % 3) < 0.9 && ((T % 3) < 0.35 || (T % 3) > 0.45);
  phoneI += ((ring ? 1.6 : 0) - phoneI) * Math.min(1, dt * 25);
  phoneBulb.col.set([phoneI * 2, phoneI * 0.1, phoneI * 0.05]);
  flash[3] *= Math.exp(-dt * 3);

  // fisica
  if (S.state === 'roll' || sinking.length) physics(Math.min(dt, 1 / 30));
  for (let i = sinking.length - 1; i >= 0; i--) { const b = sinking[i]; b.st += dt * 3; if (b.st >= 1) sinking.splice(i, 1); }
  if (S.state === 'roll' && !moving()) endShot();

  // dialoghi
  if (!S.line && S.lines.length) { S.line = S.lines.shift(); S.lineT = 0; }
  if (S.line) { S.lineT += dt; if (S.lineT > 1.2 + S.line.length * 0.055) { S.line = null; } }
  if (S.state === 'intro' && !S.line && !S.lines.length) { S.state = 'aim'; camGoal = 'aim'; }
  if (S.state === 'intro' && S.lineT >= 99) S.line = null;

  if (S.state === 'tally') {
    const t = S.tally; t.t += dt;
    if (t.t > 1.3 && !t.added) { t.added = true; S.score += t.total; if (t.total) { SFX.mult(); shake(0.008 + Math.min(0.03, t.total / 8000)); } }
    if (t.t > 2.7 && S.shown >= S.score - 0.5) afterTally();
  }
  if (S.state === 'paid' && S.t > 4.5 && !S.lines.length && !S.line) { S.night++; S.target = Math.round(S.target * 1.8 / 10) * 10; S.shots = 7; rack(); startNight(); }
  if (S.state === 'fall' && S.t > 5) { S.state = 'title'; camGoal = 'title'; blackout = 0; rack(); }
  // contatore punti
  if (S.shown < S.score) { const step = Math.max(1, Math.ceil((S.score - S.shown) * dt * 4)); const before = Math.floor(S.shown / 10); S.shown = Math.min(S.score, S.shown + step); if (Math.floor(S.shown / 10) !== before) SFX.tick(Math.floor(S.shown / 10) % 24); }
  if (S.state === 'title') S.shown = S.score;

  // stecca
  if (S.state === 'aim') {
    const c = cue(), gap = R + 0.02 + S.power * 0.28 + Math.sin(T * 3) * 0.004, pitch = 0.1;
    const ax = S.aimDir[0] * Math.cos(pitch), ay = -Math.sin(pitch), az = S.aimDir[1] * Math.cos(pitch);
    const tip = [c.x - S.aimDir[0] * gap, R + 0.012, c.z - S.aimDir[1] * gap];
    const rot = M3.basis(ax, ay, az);
    stick.M = M4.model(tip[0] - ax * 0.68, tip[1] - ay * 0.68, tip[2] - az * 0.68, rot);
    stickTip.M = M4.model(tip[0] - ax * 0.015, tip[1] - ay * 0.015, tip[2] - az * 0.015, rot);
    stick.hide = stickTip.hide = false;
  } else stick.hide = stickTip.hide = true;

  for (const p of popups) p.t += dt;
  while (popups.length && popups[0].t > 1.6) popups.shift();
}

// ---------- render ----------
const ballU = new Float32Array(64);
function render() {
  ballU.fill(0);
  let k = 0;
  for (const b of balls) {
    let y = R, s = R, x = b.x, z = b.z, show = b.on;
    const si = sinking.indexOf(b);
    if (si >= 0) { const f = b.st; x = b.sx + (b.px - b.sx) * Math.min(1, f * 1.6); z = b.sz + (b.pz - b.sz) * Math.min(1, f * 1.6); y = R - f * f * 0.12; s = R * (1 - f * 0.3); show = true; }
    b.ob.hide = !show;
    if (show) { b.ob.M = M4.model(x, y, z, b.rot, s); if (b.on && k < 16) { ballU.set([x, y, z, 1], k * 4); k++; } }
  }
  const smk = smokes.map(s => {
    const sz = 0.02 + s.t * 0.035, cr = [VP[0], VP[4], VP[8]], cu = [VP[1], VP[5], VP[9]];
    const lr = Math.hypot(...cr), lu = Math.hypot(...cu);
    const r = [cr[0] / lr, cr[1] / lr, cr[2] / lr, cu[0] / lu, cu[1] / lu, cu[2] / lu, 0, 0, 1];
    return { a: Math.min(1, s.t * 2) * Math.max(0, 1 - s.t / 5) * 0.12 * (0.4 + li * 0.6), M: M4.model(s.x, s.y, s.z, r, sz) };
  });
  Engine.render({
    vp: VP, cam: camE, lp: LP, li, time: T, balls: ballU, pockets: pocketU,
    ember: new Float32Array([EMB[0], EMB[1], EMB[2], (ember.col[0] / 2.2) * 0.6]), phone: new Float32Array([-1.3, 0.52, -2.45, phoneI]),
    R, objs, cones, smokes: smk, ten, flash, scan: 0.22
  });
  drawHud();
}

// ---------- HUD ----------
const F = (s, b = true) => `${b ? 'bold ' : ''}${s}px "Courier New", Courier, monospace`;
function txt(t, x, y, s, col, al = 'left', sh = '#000', bold = true) {
  cx.font = F(s, bold); cx.textAlign = al; cx.textBaseline = 'middle';
  if (sh) { cx.fillStyle = sh; cx.fillText(t, x + Math.max(1, s / 12), y + Math.max(1, s / 12)); }
  cx.fillStyle = col; cx.fillText(t, x, y);
}
function panel(x, y, w, h, c = 'rgba(8,4,3,.78)', b = '#3a1a10') { cx.fillStyle = c; cx.fillRect(x, y, w, h); cx.strokeStyle = b; cx.lineWidth = 2; cx.strokeRect(x + 1, y + 1, w - 2, h - 2); }
function drawHud() {
  const w = hud.width, h = hud.height, u = h / 400; // unità
  cx.clearRect(0, 0, w, h);
  cx.imageSmoothingEnabled = false;
  if (S.state === 'title') { drawTitle(w, h, u); return; }

  // linea di mira
  if (S.state === 'aim') drawAim(u);

  // pannello debito
  if (S.state !== 'fall') {
    const pw = 150 * u, ph = 74 * u, px = 12 * u, py = 10 * u;
    panel(px, py, pw, ph);
    txt('NOTTE ' + S.night, px + 10 * u, py + 13 * u, 13 * u, '#c9a36a');
    txt('DEBITO', px + 10 * u, py + 32 * u, 10 * u, '#8a6a4a');
    txt(String(S.target), px + pw - 10 * u, py + 32 * u, 16 * u, '#ff4a3a', 'right');
    txt('PAGATO', px + 10 * u, py + 52 * u, 10 * u, '#8a6a4a');
    const sc = Math.floor(S.shown), pulse = S.shown < S.score ? 1 + Math.sin(T * 40) * 0.06 : 1;
    txt(String(sc), px + pw - 10 * u, py + 52 * u, 16 * u * pulse, '#7fb8ff', 'right');
    const f = Math.min(1, S.shown / S.target);
    cx.fillStyle = '#1b0d08'; cx.fillRect(px + 8 * u, py + 64 * u, pw - 16 * u, 4 * u);
    cx.fillStyle = f >= 1 ? '#7fff9a' : '#7fb8ff'; cx.fillRect(px + 8 * u, py + 64 * u, (pw - 16 * u) * f, 4 * u);
    // tiri
    const tx = w - 12 * u;
    panel(tx - 110 * u, py, 110 * u, 40 * u);
    txt('TIRI', tx - 100 * u, py + 13 * u, 10 * u, '#8a6a4a');
    for (let i = 0; i < 7; i++) {
      const on = i < S.shots, bx = tx - 100 * u + 6 * u + i * 13.5 * u, by = py + 28 * u;
      cx.fillStyle = on ? (S.shots <= 1 ? (T % 0.5 < 0.25 ? '#ff3030' : '#e8dcc0') : '#e8dcc0') : '#2a1810';
      cx.beginPath(); cx.arc(bx, by, 4.5 * u, 0, 7); cx.fill();
    }
  }
  // popup
  for (const p of popups) {
    const [sx, sy, wv] = project(p.x, p.y + p.t * 0.12, p.z); if (wv <= 0) continue;
    const a = Math.min(1, (1.6 - p.t) * 2), sc = 1 + Math.max(0, 0.6 - p.t * 2);
    cx.globalAlpha = a; txt(p.txt, sx, sy, (p.big ? 18 : 13) * u * sc, p.col, 'center'); cx.globalAlpha = 1;
  }
  // conteggio stile Balatro
  if (S.state === 'tally' && S.tally) drawTally(w, h, u);
  // potenza
  if (S.state === 'aim' && S.drag) {
    const bh = 120 * u, bx = w - 26 * u, by = h / 2 - bh / 2;
    panel(bx - 6 * u, by - 6 * u, 20 * u, bh + 12 * u);
    const p = S.power; cx.fillStyle = p > 0.85 ? '#ff2a2a' : p > 0.5 ? '#ff9a3c' : '#c9a36a';
    cx.fillRect(bx, by + bh * (1 - p), 8 * u, bh * p);
  } else if (S.state === 'aim' && S.night === 1 && S.shots === 7) {
    txt('TRASCINA INDIETRO E RILASCIA', w / 2, h - 18 * u, 11 * u, T % 1.2 < 0.8 ? '#c9a36a' : '#5a4030', 'center');
  }
  // battuta del Padrone
  if (S.line) {
    const n = Math.min(S.line.length, Math.floor(S.lineT * 32));
    const s = S.line.slice(0, n), y = h - 44 * u;
    cx.font = F(15 * u); const tw = cx.measureText(S.line).width;
    panel(w / 2 - tw / 2 - 16 * u, y - 16 * u, tw + 32 * u, 32 * u, 'rgba(0,0,0,.72)', '#2a0806');
    const jit = ten > 0.5 ? (Math.random() - 0.5) * u * 1.5 : 0;
    txt(s, w / 2 - tw / 2 + jit, y, 15 * u, '#d23a2a', 'left', '#000');
  }
  if (S.state === 'paid') {
    const a = Math.min(1, S.t);
    cx.globalAlpha = a; txt('DEBITO PAGATO', w / 2, h * 0.4, 34 * u * (1 + Math.max(0, 0.3 - S.t * 0.3)), '#7fff9a', 'center'); cx.globalAlpha = 1;
  }
  if (S.state === 'fall') {
    cx.fillStyle = `rgba(0,0,0,${Math.min(1, S.t / 2.2)})`; cx.fillRect(0, 0, w, h);
    if (S.t > 2.4) { const a = Math.min(1, (S.t - 2.4) * 1.5); cx.globalAlpha = a; txt("UN'ALTRA BUCA.", w / 2 + (Math.random() - .5) * 3 * u, h / 2, 30 * u, '#b3261e', 'center'); txt('Sei arrivato alla notte ' + S.night, w / 2, h / 2 + 34 * u, 12 * u, '#6a4a3a', 'center'); cx.globalAlpha = 1; }
  }
}
function drawAim(u) {
  const c = cue(); const d = S.aimDir;
  // primo contatto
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
  const alpha = 0.5 + S.power * 0.5;
  dots(c.x, c.z, ex, ez, u, `rgba(232,220,192,${alpha})`);
  const [gx, gy] = project(ex, R, ez); const [gx2] = project(ex + R, R, ez);
  cx.strokeStyle = `rgba(232,220,192,${alpha})`; cx.lineWidth = Math.max(1, u); cx.beginPath(); cx.arc(gx, gy, Math.abs(gx2 - gx), 0, 7); cx.stroke();
  if (hitB && best <= tw) {
    let nx = hitB.x - ex, nz = hitB.z - ez; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    dots(hitB.x, hitB.z, hitB.x + nx * 0.35, hitB.z + nz * 0.35, u, 'rgba(255,90,70,.9)');
  } else {
    let rx = d[0], rz = d[1]; if (Math.abs(Math.abs(ex) - bx) < 1e-3) rx = -rx; else rz = -rz;
    dots(ex, ez, ex + rx * 0.3, ez + rz * 0.3, u, 'rgba(232,220,192,.35)');
  }
}
function dots(x0, z0, x1, z1, u, col) {
  const a = project(x0, R, z0), b = project(x1, R, z1); const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.floor(l / (6 * u));
  cx.fillStyle = col; const s = Math.max(2, Math.round(2 * u));
  const off = (T * 3) % 1;
  for (let i = 0; i <= n; i++) { const f = (i + off) / Math.max(1, n); if (f > 1) break; cx.fillRect(Math.round(a[0] + (b[0] - a[0]) * f - s / 2), Math.round(a[1] + (b[1] - a[1]) * f - s / 2), s, s); }
}
function drawTally(w, h, u) {
  const t = S.tally, tt = t.t;
  const y = h * 0.3, bw = 92 * u, bh = 46 * u;
  const wob = a => Math.sin(T * 9 + a) * 0.04;
  if (t.foul) {
    const s = 1 + Math.max(0, 0.6 - tt) * 1.2;
    cx.save(); cx.translate(w / 2 + (Math.random() - .5) * 6 * u * Math.max(0, 1 - tt), y); cx.rotate(wob(0) * 2); cx.scale(s, s);
    txt('FOUL', 0, 0, 64 * u, '#ff2a2a', 'center', '#300'); cx.restore();
    txt('LA BIANCA È CADUTA  ·  −1 TIRO', w / 2, y + 48 * u, 12 * u, '#ff8a7a', 'center');
    return;
  }
  if (!t.n) { if (tt < 1.4) txt('NIENTE', w / 2, y, 24 * u, 'rgba(160,120,90,' + Math.max(0, 1 - tt / 1.4) + ')', 'center'); return; }
  // etichette
  t.labels.forEach((l, i) => { if (tt > 0.15 + i * 0.18) txt(l[0], w / 2, y - 40 * u - i * 16 * u, 12 * u, l[1], 'center'); });
  const pop = (d) => 1 + Math.max(0, 0.25 - (tt - d)) * 2 * (tt > d ? 1 : 0);
  if (tt > 0.1) { cx.save(); cx.translate(w / 2 - bw * 0.62, y); cx.rotate(wob(1)); cx.scale(pop(0.1), pop(0.1)); cx.fillStyle = '#123a7a'; cx.fillRect(-bw / 2, -bh / 2, bw, bh); cx.fillStyle = '#2a6ad0'; cx.fillRect(-bw / 2, -bh / 2, bw, 4 * u); txt(String(t.chips), 0, 2 * u, 26 * u, '#fff', 'center'); cx.restore(); }
  if (tt > 0.35) txt('×', w / 2, y, 24 * u, '#e8dcc0', 'center');
  if (tt > 0.5) { cx.save(); cx.translate(w / 2 + bw * 0.62, y); cx.rotate(wob(2)); cx.scale(pop(0.5), pop(0.5)); cx.fillStyle = '#7a1212'; cx.fillRect(-bw / 2, -bh / 2, bw, bh); cx.fillStyle = '#d02a2a'; cx.fillRect(-bw / 2, -bh / 2, bw, 4 * u); txt(String(t.mult), 0, 2 * u, 26 * u, '#fff', 'center'); cx.restore(); }
  if (tt > 1.0) { const s = 1 + Math.max(0, 1.4 - tt) * 1.2; const big = t.total >= 300; cx.save(); cx.translate(w / 2 + (big ? (Math.random() - .5) * 4 * u : 0), y + 50 * u); cx.scale(s, s); txt('+' + t.total, 0, 0, (big ? 34 : 26) * u, big ? '#ffcf4a' : '#7fb8ff', 'center'); cx.restore(); }
}
function drawTitle(w, h, u) {
  const g = cx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.5, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.65)');
  cx.fillStyle = g; cx.fillRect(0, 0, w, h);
  const fl = Math.random() < 0.06 ? 0.35 : 1;
  const letters = 'FOUL'; cx.font = F(110 * u); const lw = cx.measureText('FOUL').width; let x = w / 2 - lw / 2;
  for (let i = 0; i < 4; i++) {
    const ch = letters[i], cw = cx.measureText(ch).width; const dim = (i === 2 && (T % 4) > 3.6) ? 0.25 : fl;
    cx.globalAlpha = dim; txt(ch, x + cw / 2 + (Math.random() < 0.03 ? 4 * u : 0), h * 0.36, 110 * u, '#d4241a', 'center', '#2a0000');
    cx.globalAlpha = 1; x += cw;
  }
  txt('ULTIMA  BUCA', w / 2, h * 0.36 + 64 * u, 16 * u, '#c9a36a', 'center');
  txt('Tuo padre aveva un debito. Ora è tuo.', w / 2, h * 0.36 + 88 * u, 11 * u, '#7a5a40', 'center');
  if (T % 1.4 < 0.95) txt('TOCCA PER GIOCARE', w / 2, h * 0.78, 15 * u, '#e8dcc0', 'center');
  if (S.best) txt('Notte più lunga: ' + S.best, w / 2, h * 0.78 + 22 * u, 10 * u, '#6a4a3a', 'center');
  txt('Creato da AgonyApp', w - 10 * u, h - 12 * u, 9 * u, '#5a4030', 'right');
}

// ---------- loop ----------
function resize() {
  const r = Engine.resize(215);
  hud.width = r.lowW * 2; hud.height = r.lowH * 2;
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
resize(); rack();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  fpsAcc += dt; fpsN++; if (fpsAcc > 1) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
  update(dt); render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__foul = { S, balls: () => balls, update, render, shoot, startRun, get fps() { return fps; }, setAim(x, z, p) { S.aimDir = [x, z]; S.power = p; } };
