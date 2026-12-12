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


  // mano anatomica: polso nell'origine, dita verso +z, palmo in giù; le dita scavalcano il bordo e scendono
  function hand(s, k = 1) {
    const skin = [], nail = [], ring = [], th = -s; // il pollice va verso il centro
    const P = (x, y, z) => [x * k, y * k, z * k];
    // palmo, più largo alle nocche
    const palm = Geo.sphere(20, 14);
    for (let i = 0; i < palm.P.length; i += 3) { let x = palm.P[i], y = palm.P[i + 1], z = palm.P[i + 2]; const w = 0.032 + 0.01 * (z * 0.5 + 0.5); palm.P[i] = x * w * k; palm.P[i + 1] = (y < 0 ? y * 0.006 : y * 0.016) * k + 0.012 * k; palm.P[i + 2] = (z * 0.04 + 0.038) * k; }
    skin.push(Geo.smooth(palm));
    skin.push(limb(P(0, 0.011, -0.03), P(0, 0.012, 0.01), 0.026 * k, 0.03 * k)); // polso
    const fx = [-0.027, -0.009, 0.009, 0.027], L = [0.05, 0.06, 0.057, 0.043];
    fx.forEach((x0, i) => {
      const idx = th > 0 ? 3 - i : i, len = L[idx] * 1.3, r = 0.0078 - idx * 0.0004;
      const kn = P(x0 * 0.95, 0.019, 0.074), p1 = P(x0 * 1.05, 0.022, 0.074 + len * 0.45), p2 = P(x0 * 1.08, 0.0, 0.074 + len * 0.45 + 0.016), p3 = P(x0 * 1.08, -0.026, 0.074 + len * 0.45 + 0.02);
      skin.push(ell(kn, 0.0088 * k, 0.0068 * k, 0.0085 * k));                           // nocca
      skin.push(limb(P(x0 * 0.6, 0.024, 0.01), P(x0 * 0.9, 0.02, 0.066), 0.0024 * k, 0.0022 * k)); // tendine
      skin.push(limb(kn, p1, r * k, r * 0.92 * k)); skin.push(ell(p1, r * 0.97 * k, r * 0.95 * k, r * 0.98 * k));
      skin.push(limb(p1, p2, r * 0.9 * k, r * 0.82 * k)); skin.push(ell(p2, r * 0.85 * k, r * 0.83 * k, r * 0.86 * k));
      skin.push(limb(p2, p3, r * 0.8 * k, r * 0.68 * k));
      // unghia lunga e sporca
      const d = [p3[0] - p2[0], p3[1] - p2[1], p3[2] - p2[2]], bz = M3.basis(...d);
      nail.push(Geo.xf(Geo.xf(Geo.sphere(10, 8), S3(0.0055 * k, 0.0022 * k, 0.011 * k)), bz, [p3[0] + 0.0035 * k, p3[1] - 0.004 * k, p3[2] + 0.004 * k]));
      if (idx === 2) ring.push(Geo.xf(Geo.lathe([[r * k * 1.15, 0], [r * k * 1.35, 0.003 * k], [r * k * 1.15, 0.006 * k], [r * k * 0.95, 0.003 * k], [r * k * 1.15, 0]], 16), M3.basisY(p1[0] - kn[0], p1[1] - kn[1], p1[2] - kn[2]), [kn[0] + (p1[0] - kn[0]) * 0.5, kn[1] + (p1[1] - kn[1]) * 0.5, kn[2] + (p1[2] - kn[2]) * 0.5]));
    });
    // pollice
    const t0 = P(th * 0.03, 0.008, 0.02), t1 = P(th * 0.05, 0.005, 0.05), t2 = P(th * 0.052, 0.0, 0.075);
    skin.push(limb(t0, t1, 0.011 * k, 0.0095 * k)); skin.push(ell(t1, 0.01 * k, 0.0095 * k, 0.01 * k)); skin.push(limb(t1, t2, 0.009 * k, 0.0075 * k));
    nail.push(Geo.xf(Geo.xf(Geo.sphere(10, 8), S3(0.006 * k, 0.0022 * k, 0.009 * k)), M3.basis(t2[0] - t1[0], 0, t2[2] - t1[2]), [t2[0], t2[1] + 0.006 * k, t2[2] + 0.002 * k]));
    return { skin, nail, ring };
  }
  // revolver: canna lungo +z, impugnatura in basso
  function revolver() {
    const metal = [], wood = [];
    const Z = M3.basisY(0, 0, 1);
    metal.push(Geo.xf(Geo.lathe([[0.0062, 0.11], [0.0068, 0.105], [0.0062, 0.03], [0.0075, 0.025], [0, 0.024]], 14), Z, [0, 0.016, 0]));
    metal.push(Geo.xf(Geo.box(0.004, 0.005, 0.085), S3(1), [0, 0.0235, 0.065]));
    const cyl = Geo.lathe([[0, 0.034], [0.012, 0.034], [0.0165, 0.03], [0.0168, 0.004], [0.012, 0], [0, 0]], 20);
    metal.push(Geo.xf(cyl, Z, [0, 0.012, -0.008]));
    metal.push(Geo.xf(Geo.box(0.013, 0.034, 0.05), S3(1), [0, 0.004, -0.012]));
    metal.push(Geo.xf(Geo.box(0.006, 0.012, 0.012), M3.axis(1, 0, 0, -0.5), [0, 0.026, -0.04]));
    metal.push(Geo.xf(Geo.lathe([[0.012, 0.002], [0.014, 0.002], [0.014, -0.002], [0.012, -0.002]], 16), M3.axis(0, 0, 1, Math.PI / 2), [0, -0.016, -0.004]));
    wood.push(Geo.xf(ell([0, 0, 0], 0.0085, 0.032, 0.016), M3.axis(1, 0, 0, 0.35), [0, -0.03, -0.042]));
    return { metal: Geo.merge(metal), wood: Geo.merge(wood), muzzle: [0, 0.016, 0.112] };
  }

  // costruisce il Padrone seduto in (0, 0, pz), rivolto verso +z
  function padrone(pz) {
    const HS = 0.14, HC = [0, 0.75, pz + 0.17], tilt = M3.axis(1, 0, 0, 0.16);
    const HR = M3.mul(tilt, S3(HS));
    const hw = p => { const q = [HR[0] * p[0] + HR[3] * p[1] + HR[6] * p[2], HR[1] * p[0] + HR[4] * p[1] + HR[7] * p[2], HR[2] * p[0] + HR[5] * p[1] + HR[8] * p[2]]; return [q[0] + HC[0], q[1] + HC[1], q[2] + HC[2]]; };
    const skin = [], hands = [], nailsL = [], suit = [], hat = [], band = [], shirt = [], tie = [], gold = [], eyeball = [];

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
    // braccia: il destro (s=+1, quello della pistola) è un gruppo a parte che si può alzare
    const R_ = { suit: [], hands: [], nails: [], shirt: [], gold: [] };
    for (const s of [-1, 1]) {
      const G = s > 0 ? R_ : { suit, hands, nails: nailsL, shirt, gold };
      const sh = [s * 0.31, 0.41, pz + 0.12], el = [s * 0.36, 0.2, (pz - 0.69) / 2 + 0.05], wr = [s * 0.31, 0.07, -0.715];
      G.suit.push(ell(sh, 0.08, 0.065, 0.085));
      G.suit.push(limb(sh, el, 0.066, 0.058));
      G.suit.push(limb(el, wr, 0.056, 0.046));
      G.shirt.push(limb([wr[0], wr[1], wr[2] - 0.022], [wr[0], wr[1] + 0.002, wr[2] + 0.01], 0.044, 0.042));
      const hd = hand(s, 1.18);
      for (const g of hd.skin) G.hands.push(Geo.xf(g, S3(1), wr));
      for (const g of hd.nail) G.nails.push(Geo.xf(g, S3(1), wr));
      for (const g of hd.ring) G.gold.push(Geo.xf(g, S3(1), wr));
    }
    // sigaretta all'angolo della bocca
    const mp = (() => { const d = [0.2, -0.45, 0.93], l = Math.hypot(...d); return hw(headPt(d[0] / l, d[1] / l, d[2] / l)); })();
    const cigEnd = [mp[0] + 0.03, mp[1] - 0.025, mp[2] + 0.07];
    const cig = limb(mp, cigEnd, 0.0045, 0.0045);
    return {
      parts: [
        { geo: Geo.merge(skin), mat: 7, col: [.05, .045, .04], spec: .2 },
        { geo: Geo.merge(hands), mat: 7, col: [.21, .17, .135], spec: .3 },
        { geo: Geo.merge(suit), mat: 8, col: [.016, .015, .018], spec: .5 },
        { geo: Geo.merge(hat), mat: 8, col: [.013, .012, .012], spec: .4 },
        { geo: Geo.merge(band), mat: 8, col: [.07, .008, .008], spec: .4 },
        { geo: Geo.merge(shirt), mat: 0, col: [.30, .28, .24], spec: .1 },
        { geo: Geo.merge(tie), mat: 8, col: [.11, .004, .004], spec: .5 },
        { geo: Geo.merge(gold.length ? gold : [Geo.box(0.001, 0.001, 0.001)]), mat: 0, col: [.55, .36, .08], spec: 3 },
        { geo: Geo.merge(eyeball), mat: 0, col: [.004, .002, .002], spec: 4 },
        { geo: cig, mat: 0, col: [.6, .58, .52], spec: .1 },
        { geo: Geo.merge(nailsL), mat: 0, col: [.16, .13, .08], spec: 2.5 },
        { geo: Geo.merge(R_.suit), mat: 8, col: [.016, .015, .018], spec: .5, group: 'rarm' },
        { geo: Geo.merge(R_.hands), mat: 7, col: [.21, .17, .135], spec: .3, group: 'rarm' },
        { geo: Geo.merge(R_.nails), mat: 0, col: [.16, .13, .08], spec: 2.5, group: 'rarm' },
        { geo: Geo.merge(R_.shirt), mat: 0, col: [.30, .28, .24], spec: .1, group: 'rarm' },
        { geo: Geo.merge(R_.gold), mat: 0, col: [.55, .36, .08], spec: 3, group: 'rarm' }
      ],
      shoulder: [0.31, 0.41, pz + 0.12], gunHand: [0.31 - 0.01, 0.1, -0.64],
      eyes: eyes.map(e => [e[0], e[1], e[2] + 0.008]), ember: cigEnd
    };
  }

  // ---------- totem dei gessi (oggetti sulla sponda) ----------
  const BONE = [.5, .44, .32], GOLD = [.6, .38, .08], DRED = [.12, .01, .01];
  const tooth = s => Geo.xf(Geo.lathe([[0, 0.03], [0.008, 0.028], [0.011, 0.02], [0.01, 0.01], [0.006, 0.0], [0.003, -0.006], [0, -0.008]], 14), S3(s));
  function totem(type, col) {
    const P = []; // parti: {geo, mat, col, spec, kind, anim, pivot}
    const put = (geo, mat, c, spec, extra) => P.push(Object.assign({ geo, mat, col: c, spec }, extra || {}));
    if (type === 'skull') {
      put(ell([0, 0.026, 0], 0.024, 0.023, 0.028), 7, BONE, .4);
      put(Geo.xf(Geo.box(0.03, 0.012, 0.024), S3(1), [0, 0.008, 0.012]), 7, BONE, .4, { anim: 'jaw', pivot: [0, 0.012, -0.002] });
      for (const s of [-1, 1]) put(ell([s * 0.009, 0.03, 0.022], 0.007, 0.008, 0.006), 0, [.005, .002, .002], 0);
      put(ell([0, 0.022, 0.027], 0.004, 0.005, 0.004), 0, [.01, .004, .004], 0);
    } else if (type === 'hand') {
      const hd = hand(1, 0.55);
      put(Geo.merge(hd.skin.map(g => Geo.xf(g, S3(1), [0, 0.012, -0.03]))), 7, [.21, .17, .135], .3);
      put(Geo.merge(hd.nail.map(g => Geo.xf(g, S3(1), [0, 0.012, -0.03]))), 0, [.16, .13, .08], 2.5);
      put(Geo.xf(Geo.lathe([[0, 0.004], [0.016, 0.003], [0.017, 0], [0, -0.001]], 14), M3.basisY(0, 0, -1), [0, 0.018, -0.046]), 0, [.25, .01, .01], .8);
    } else if (type === 'eye') {
      put(Geo.lathe([[0, 0.004], [0.02, 0.006], [0.026, 0.014], [0.027, 0.012], [0.02, 0.002], [0, 0]], 20), 0, [.03, .02, .02], .6);
      put(Geo.xf(Geo.sphere(18, 14), S3(0.019)), 2, [.84, .80, .74], 1, { kind: 4, anim: 'eye', pivot: [0, 0.022, 0] });
    } else if (type === 'candle') {
      put(Geo.lathe([[0, 0.055], [0.009, 0.054], [0.0105, 0.045], [0.011, 0.01], [0.013, 0.004], [0.012, 0], [0, 0]], 16), 7, [.55, .5, .38], .3);
      put(limb([0, 0.054, 0], [0, 0.061, 0], 0.0012, 0.0012), 0, [.01, .01, .01], 0);
      put(Geo.xf(Geo.sphere(10, 8), S3(0.004, 0.009, 0.004)), 3, [3, 1.4, .3], 0, { anim: 'flame', pivot: [0, 0.068, 0] });
      put(Geo.lathe([[0, 0.003], [0.02, 0.003], [0.022, 0], [0, 0]], 16), 0, GOLD, 2);
    } else if (type === 'contract') {
      put(Geo.xf(Geo.box(0.06, 0.002, 0.08), M3.axis(0, 1, 0, 0.3), [0, 0.001, 0]), 0, [.42, .38, .30], .1);
      for (let k = 0; k < 6; k++) put(Geo.xf(Geo.box(0.04 - (k % 2) * 0.01, 0.0005, 0.002), M3.axis(0, 1, 0, 0.3), [-0.004 + k * 0.0, 0.0025, -0.028 + k * 0.009]), 0, [.05, .04, .04], 0);
      put(Geo.xf(Geo.lathe([[0, 0.004], [0.009, 0.004], [0.011, 0.002], [0.01, 0], [0, 0]], 16), S3(1), [0.012, 0.002, 0.024]), 0, [.35, .01, .01], 1.5, { anim: 'seal' });
    } else if (type === 'coins') {
      for (let k = 0; k < 5; k++) put(Geo.xf(Geo.lathe([[0, 0.003], [0.012, 0.003], [0.0125, 0.0015], [0.012, 0], [0, 0]], 18), S3(1), [(k % 2) * 0.002, k * 0.003, (k % 3) * 0.0015]), 0, GOLD, 3);
      put(Geo.xf(tooth(0.7), M3.axis(1, 0, 0, 0.3), [0.022, 0.006, 0.005]), 0, GOLD, 3);
      put(Geo.xf(tooth(0.6), M3.axis(0, 0, 1, 1.2), [-0.02, 0.005, -0.006]), 0, GOLD, 3);
    } else if (type === 'jaw') {
      const half = (up) => { const parts = [Geo.xf(Geo.box(0.05, 0.008, 0.026), S3(1), [0, 0, 0])]; for (let k = 0; k < 6; k++) parts.push(Geo.xf(Geo.lathe([[0.0035, 0], [0.002, 0.008], [0, 0.011]], 8), up ? S3(1, -1, 1) : S3(1), [-0.02 + k * 0.008, up ? -0.004 : 0.004, 0.006])); return parts; };
      const lowG = half(false), upG = half(true);
      put(Geo.xf(lowG[0], S3(1), [0, 0.004, 0]), 0, DRED, .8);
      for (const t of lowG.slice(1)) put(Geo.xf(t, S3(1), [0, 0.004, 0]), 7, BONE, .6);
      put(Geo.xf(upG[0], S3(1), [0, 0.016, 0]), 0, DRED, .8, { anim: 'jawUp', pivot: [0, 0.016, -0.013] });
      upG.slice(1).forEach(t => put(Geo.xf(t, S3(1), [0, 0.016, 0]), 7, BONE, .6, { anim: 'jawUp', pivot: [0, 0.016, -0.013] }));
    } else if (type === 'tooth') {
      put(Geo.xf(tooth(1.1), S3(1), [0, 0.009, 0]), 7, [.62, .58, .48], .9);
    } else if (type === 'mirror') {
      put(Geo.xf(Geo.lathe([[0, 0.002], [0.022, 0.002], [0.022, 0], [0, 0]], 24), M3.axis(1, 0, 0, 1.2), [0, 0.022, 0]), 0, [.002, .002, .003], 6);
      put(Geo.xf(Geo.lathe([[0.022, 0.003], [0.026, 0.003], [0.026, -0.001], [0.022, -0.001]], 24), M3.axis(1, 0, 0, 1.2), [0, 0.022, 0]), 0, [.4, .4, .42], 3);
      put(limb([0, 0, -0.01], [0, 0.012, -0.004], 0.003, 0.003), 0, [.4, .4, .42], 3);
    } else if (type === 'necklace') {
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; put(Geo.xf(tooth(0.45), M3.axis(Math.cos(a + 1.57), 0, Math.sin(a + 1.57), 1.4), [Math.cos(a) * 0.024, 0.004, Math.sin(a) * 0.024]), 7, [.6, .48, .2], 2); }
    } else if (type === 'phone') {
      put(Geo.xf(Geo.box(0.04, 0.02, 0.03), S3(1), [0, 0.01, 0]), 0, [.25, .01, .01], 1.5, { anim: 'ring' });
      put(limb([-0.022, 0.026, 0], [0.022, 0.026, 0], 0.006, 0.006), 0, [.2, .01, .01], 1.5, { anim: 'ring' });
    } else {
      put(Geo.xf(Geo.box(0.026, 0.026, 0.026), S3(1), [0, 0.013, 0]), 0, col, .3);
    }
    return P;
  }

  // ---------- stecche ----------
  function stick(id) {
    const base = [[0.006, 0.66], [0.0065, 0.64], [0.007, 0.3], [0.009, -0.2], [0.012, -0.6], [0.012, -0.64], [0, -0.65]];
    let prof = base, extra = [], ec = [.5, .35, .08], es = 3;
    const ring = (y, r0, r1, h) => Geo.lathe([[r0, y + h], [r1, y + h], [r1, y], [r0, y]], 14);
    if (id === 'lunga') prof = [[0.0052, 0.88], [0.0058, 0.86], [0.0065, 0.4], [0.0085, -0.2], [0.011, -0.6], [0.011, -0.64], [0, -0.65]];
    else if (id === 'spezzata') { prof = [[0.006, 0.66], [0.0065, 0.64], [0.007, 0.3], [0.0085, 0.0], [0.0095, -0.1], [0.011, -0.13], [0.004, -0.15], [0.0095, -0.18], [0, -0.2]]; extra = [ring(0.02, 0.0084, 0.0094, 0.05), ring(0.1, 0.0081, 0.009, 0.03)]; ec = [.01, .01, .01]; es = .3; }
    else if (id === 'osso') { prof = []; for (let y = 0.66; y >= -0.64; y -= 0.02) { const t = (0.66 - y) / 1.3, r = 0.006 + 0.006 * t + 0.0022 * Math.max(0, Math.cos((y * 7) * Math.PI * 2)) ** 6; prof.push([r, y]); } prof.push([0, -0.65]); }
    else if (id === 'padre') { extra = [-0.1, -0.35, -0.55].map(y => ring(y, 0.0098, 0.0128, 0.012)); }
    else if (id === 'piombo') { extra = [0, -0.25, -0.5].map(y => ring(y, 0.009, 0.0135, 0.04)); ec = [.12, .12, .13]; }
    const R = M3.basisY(0, 0, 1);
    return { main: Geo.xf(Geo.lathe(prof, 14), R), extra: extra.length ? Geo.xf(Geo.merge(extra), R) : null, ec, es };
  }
  return { padrone, totem, stick, hand, revolver };
})();
