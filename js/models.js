'use strict';
// ============================================================
//  Modelli scolpiti in codice: il Padrone.
//  Creato da AgonyApp.
// ============================================================
const Models = (() => {
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const g = (dx, dy, sx, sy) => Math.exp(-(dx * dx) / (sx * sx) - (dy * dy) / (sy * sy));

  // testa: sfera unitaria deformata (x destra, y su, z avanti)
  function headPt(x, y, z) {
    let r = 1; const fz = sm(0.3, 0.85, z);
    for (const s of [-1, 1]) {
      r -= 0.17 * g(x - s * 0.33, y - 0.13, 0.16, 0.115) * fz;          // orbite profonde
      r -= 0.075 * g(x - s * 0.52, y + 0.30, 0.17, 0.2) * sm(0.2, 0.7, z); // guance scavate
      r -= 0.05 * g(x - s * 0.86, y - 0.22, 0.2, 0.25);                  // tempie
      r += 0.045 * g(x - s * 0.55, y + 0.02, 0.18, 0.08) * fz;          // zigomi
    }
    r += 0.07 * g(x, y - 0.31, 0.6, 0.075) * sm(0.45, 0.9, z);           // arcata sopraccigliare
    r += 0.32 * g(x, y + 0.03, 0.07, 0.2) * sm(0.72, 0.97, z);           // naso lungo
    r += 0.11 * g(x, y + 0.2, 0.12, 0.055) * sm(0.72, 0.97, z);          // punta / narici
    r -= 0.075 * g(x, y + 0.45, 0.36, 0.022) * sm(0.45, 0.9, z);         // bocca sottile e larga
    r += 0.025 * g(x, y + 0.52, 0.26, 0.04) * sm(0.45, 0.9, z);
    r += 0.09 * g(x, y + 0.86, 0.2, 0.14) * sm(0.3, 0.9, z);             // mento
    let X = x * r, Y = y * r, Z = z * r;
    Y *= 1.27; X *= 0.8; Z *= 0.93;
    if (Y < 0) { const k = Math.min(1, -Y / 1.27); X *= 1 - 0.33 * k * k; Z *= 1 - 0.1 * k; }
    if (Z < 0) Z *= 1.12;
    return [X, Y, Z];
  }
  function head() {
    const s = Geo.sphere(56, 42);
    for (let i = 0; i < s.P.length; i += 3) { const p = headPt(s.P[i], s.P[i + 1], s.P[i + 2]); s.P[i] = p[0]; s.P[i + 1] = p[1]; s.P[i + 2] = p[2]; }
    return Geo.smooth(s);
  }
  function limb(a, b, r0, r1) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
    return Geo.xf(Geo.capsule(r0, r1, L, 14), M3.basisY(...d), a);
  }
  function ell(c, sx, sy, sz, rot) {
    const e = Geo.xf(Geo.sphere(20, 14), S3(sx, sy, sz));
    return rot ? Geo.xf(e, rot, c) : Geo.xf(e, S3(1), c);
  }

  // costruisce il Padrone seduto in (0, 0, pz), rivolto verso +z
  function padrone(pz) {
    const HS = 0.14, HC = [0, 0.75, pz + 0.17], tilt = M3.axis(1, 0, 0, 0.16);
    const HR = M3.mul(tilt, S3(HS));
    const hw = p => { const q = [HR[0] * p[0] + HR[3] * p[1] + HR[6] * p[2], HR[1] * p[0] + HR[4] * p[1] + HR[7] * p[2], HR[2] * p[0] + HR[5] * p[1] + HR[8] * p[2]]; return [q[0] + HC[0], q[1] + HC[1], q[2] + HC[2]]; };
    const skin = [], hands = [], suit = [], hat = [], band = [], shirt = [], tie = [], gold = [], eyeball = [];

    skin.push(Geo.xf(head(), HR, HC));
    for (const s of [-1, 1]) skin.push(Geo.xf(ell([s * 0.79, 0.02, -0.05], 0.07, 0.21, 0.15), HR, HC)); // orecchie
    // occhi: bulbi scuri dentro le orbite
    const eyes = [-1, 1].map(s => { const d = [s * 0.33, 0.13, 0.93], l = Math.hypot(...d); const p = headPt(d[0] / l, d[1] / l, d[2] / l); return hw([p[0] * 0.9, p[1] * 0.97, p[2] * 0.9]); });
    for (const e of eyes) eyeball.push(ell(e, 0.012, 0.009, 0.01));
    // collo
    skin.push(limb([0, 0.49, pz + 0.13], [0, 0.62, pz + 0.16], 0.047, 0.044));
    // cappello (fedora) — profilo nello spazio della testa
    const hp = [[0, 1.42], [0.45, 1.46], [0.82, 1.38], [0.95, 1.15], [0.99, 0.8], [1.02, 0.6], [1.04, 0.56], [1.5, 0.54], [1.66, 0.6], [1.69, 0.57], [1.5, 0.5], [1.05, 0.5], [0.98, 0.5]];
    hat.push(Geo.xf(Geo.xf(Geo.lathe(hp, 40), S3(1, 1, 1.12)), HR, HC));
    // piega in cima al cappello
    hat.push(Geo.xf(Geo.xf(Geo.lathe([[0.0, 1.47], [0.3, 1.45], [0.32, 1.40], [0, 1.38]], 24), S3(1.2, 1, 0.6)), HR, HC));
    band.push(Geo.xf(Geo.xf(Geo.lathe([[1.0, 0.82], [1.035, 0.80], [1.045, 0.62], [1.03, 0.58]], 40), S3(1, 1, 1.12)), HR, HC));
    // busto con giacca, curvo in avanti
    const tp = [[0.0, -0.32], [0.19, -0.32], [0.22, -0.25], [0.215, -0.1], [0.22, 0.1], [0.25, 0.27], [0.28, 0.37], [0.27, 0.43], [0.2, 0.48], [0.1, 0.5], [0.055, 0.51], [0, 0.515]];
    const torso = Geo.xf(Geo.lathe(tp, 36), S3(1.22, 1, 0.6));
    for (let i = 0; i < torso.P.length; i += 3) torso.P[i + 2] += (torso.P[i + 1] + 0.32) * 0.18;
    suit.push(Geo.xf(Geo.smooth(torso), S3(1), [0, 0, pz]));
    // camicia e cravatta nello scollo
    const lean = M3.axis(1, 0, 0, 0.3);
    shirt.push(Geo.xf(Geo.box(0.1, 0.2, 0.01), lean, [0, 0.39, pz + 0.298]));
    tie.push(Geo.xf(Geo.box(0.03, 0.19, 0.012), lean, [0, 0.37, pz + 0.306]));
    tie.push(Geo.xf(Geo.box(0.042, 0.03, 0.018), lean, [0, 0.462, pz + 0.3]));
    for (const s of [-1, 1]) { // risvolti della giacca
      const r = M3.mul(lean, M3.axis(0, 0, 1, -s * 0.32));
      suit.push(Geo.xf(Geo.box(0.06, 0.24, 0.014), r, [s * 0.058, 0.37, pz + 0.307]));
    }
    // braccia
    for (const s of [-1, 1]) {
      const sh = [s * 0.31, 0.41, pz + 0.12], el = [s * 0.36, 0.2, (pz - 0.69) / 2 + 0.05], wr = [s * 0.31, 0.085, -0.69];
      suit.push(ell(sh, 0.08, 0.065, 0.085));
      suit.push(limb(sh, el, 0.066, 0.058));
      suit.push(limb(el, wr, 0.056, 0.046));
      shirt.push(limb([wr[0], wr[1], wr[2] - 0.02], [wr[0], wr[1] + 0.004, wr[2] + 0.012], 0.045, 0.043)); // polsino
      // mano: palmo + dita lunghe che scavalcano la sponda
      const pc = [s * 0.30, 0.074, -0.635];
      hands.push(ell(pc, 0.047, 0.019, 0.055));
      const fx = [-0.03, -0.01, 0.01, 0.03];
      fx.forEach((dx, i) => {
        const len = [0.05, 0.062, 0.058, 0.045][s < 0 ? 3 - i : i];
        const a = [pc[0] + dx * s, 0.076, -0.6], b = [a[0] + dx * 0.15, 0.08, a[2] + len], c = [b[0], 0.03, b[2] + 0.018], d = [c[0], -0.005, c[2] + 0.004];
        hands.push(limb(a, b, 0.0095, 0.009)); hands.push(limb(b, c, 0.009, 0.0082)); hands.push(limb(c, d, 0.008, 0.0065));
        if (i === (s < 0 ? 1 : 2)) gold.push(Geo.xf(Geo.lathe([[0.0118, 0.0], [0.0128, 0.003], [0.0118, 0.006], [0.0102, 0.003], [0.0118, 0]], 16), M3.basisY(b[0] - a[0], b[1] - a[1], b[2] - a[2]), [a[0] + (b[0] - a[0]) * 0.55, a[1] + (b[1] - a[1]) * 0.55, a[2] + (b[2] - a[2]) * 0.55]));
      });
      const th = [pc[0] - s * 0.045, 0.072, -0.65];
      hands.push(limb(th, [th[0] - s * 0.012, 0.07, th[2] + 0.045], 0.011, 0.009));
    }
    // sigaretta all'angolo della bocca
    const mp = (() => { const d = [0.2, -0.45, 0.93], l = Math.hypot(...d); return hw(headPt(d[0] / l, d[1] / l, d[2] / l)); })();
    const cigEnd = [mp[0] + 0.03, mp[1] - 0.025, mp[2] + 0.07];
    const cig = limb(mp, cigEnd, 0.0045, 0.0045);
    return {
      parts: [
        { geo: Geo.merge(skin), mat: 7, col: [.05, .045, .04], spec: .2 },
        { geo: Geo.merge(hands), mat: 7, col: [.30, .27, .22], spec: .3 },
        { geo: Geo.merge(suit), mat: 8, col: [.016, .015, .018], spec: .5 },
        { geo: Geo.merge(hat), mat: 8, col: [.013, .012, .012], spec: .4 },
        { geo: Geo.merge(band), mat: 8, col: [.07, .008, .008], spec: .4 },
        { geo: Geo.merge(shirt), mat: 0, col: [.30, .28, .24], spec: .1 },
        { geo: Geo.merge(tie), mat: 8, col: [.11, .004, .004], spec: .5 },
        { geo: Geo.merge(gold), mat: 0, col: [.55, .36, .08], spec: 3 },
        { geo: Geo.merge(eyeball), mat: 0, col: [.004, .002, .002], spec: 4 },
        { geo: cig, mat: 0, col: [.6, .58, .52], spec: .1 }
      ],
      eyes: eyes.map(e => [e[0], e[1], e[2] + 0.008]), ember: cigEnd
    };
  }
  return { padrone };
})();
