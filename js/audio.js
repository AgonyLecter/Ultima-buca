'use strict';
// ============================================================
//  Audio di FOUL: tutto sintetizzato, passa in un riverbero da
//  seminterrato. Musica drone che cresce con la tensione,
//  battito cardiaco, respiro, sparo, acufene.
//  Creato da AgonyApp.
// ============================================================
const SFX = (() => {
  let ac = null, master = null, dry = null, wet = null, noiseBuf = null, ringTimer = null, heartTimer = null, heartBpm = 0;
  let music = null, musicLvl = 0, breathT = null;
  // suoni veri: se esiste sounds/<nome>.mp3|.ogg|.wav viene usato al posto del sintetizzato
  const NAMES = ['gunshot', 'cock', 'spin', 'heartbeat', 'breath', 'ball', 'ball2', 'pocket', 'cushion', 'cue', 'phone', 'ambient', 'music', 'tension', 'flicker', 'splat', 'creak', 'crunch', 'foul', 'sting', 'coin', 'paid', 'tinnitus'];
  const BUF = {}; let loops = {};
  async function loadSamples() {
    let list = []; try { list = await (await fetch('sounds/list.json')).json(); } catch (e) { }
    await Promise.all(list.map(async f => { const n = f.replace(/\.[a-z0-9]+$/i, ''); if (!NAMES.includes(n)) return;
      try { const r = await fetch('sounds/' + f); if (!r.ok) return; const ab = await r.arrayBuffer(); BUF[n] = await new Promise((ok, ko) => ac.decodeAudioData(ab, ok, ko)); } catch (e) { }
    }));
    if (BUF.ambient) loop('ambient', 0.5); if (BUF.music) loop('music', 0);
    if (BUF.tension) loop('tension', 0);
  }
  function play(n, gain = 1, rate = 1, w = 0.6) {
    if (!BUF[n]) return false; const s = ac.createBufferSource(); s.buffer = BUF[n]; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
    const g = ac.createGain(); g.gain.value = gain; s.connect(g); out(g, w); s.start(); return true;
  }
  function loop(n, gain) { if (!BUF[n]) return; const s = ac.createBufferSource(); s.buffer = BUF[n]; s.loop = true; const g = ac.createGain(); g.gain.value = gain; s.connect(g); g.connect(dry); const sw = ac.createGain(); sw.gain.value = 0.3; g.connect(sw); sw.connect(wet); s.start(); loops[n] = g; }

  function impulse(sec, decay) {
    const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay) * (i < 40 ? i / 40 : 1); }
    return b;
  }
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.9;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ac.destination);
    dry = ac.createGain(); dry.gain.value = 1; dry.connect(master);
    const conv = ac.createConvolver(); conv.buffer = impulse(2.6, 3.2);
    wet = ac.createGain(); wet.gain.value = 0.35; wet.connect(conv); conv.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startAmbience(); startMusic(); loadSamples();
  }
  function out(node, w = 1) { node.connect(dry); const s = ac.createGain(); s.gain.value = w; node.connect(s); s.connect(wet); }
  function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function noise(dur, freq, q, gain, type = 'bandpass', when = 0, w = 1, slide = 0) {
    const t = ac.currentTime + when, s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + dur); f.Q.value = q;
    const g = ac.createGain(); env(g, t, 0.002, gain, dur);
    s.connect(f); f.connect(g); out(g, w); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function tone(freq, dur, gain, type = 'sine', when = 0, slideTo = 0, w = 1, att = 0.004) {
    const t = ac.currentTime + when, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ac.createGain(); env(g, t, att, gain, dur);
    o.connect(g); out(g, w); o.start(t); o.stop(t + att + dur + 0.05);
  }

  function startAmbience() {
    const g = ac.createGain(); g.gain.value = 0.035; g.connect(master);
    [50, 100, 150.3].forEach((f, i) => { const o = ac.createOscillator(); o.type = i ? 'sine' : 'sawtooth'; o.frequency.value = f; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; const og = ac.createGain(); og.gain.value = [0.2, 0.45, 0.15][i]; o.connect(lp); lp.connect(og); og.connect(g); o.start(); });
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160; const ng = ac.createGain(); ng.gain.value = 0.5; s.connect(f); f.connect(ng); ng.connect(g); s.start();
  }
  // drone musicale: due pad scordati + cluster dissonante che entra con la tensione + note sparse
  function startMusic() {
    const bus = ac.createGain(); bus.gain.value = 0.0; bus.connect(dry); const sw = ac.createGain(); sw.gain.value = 0.6; bus.connect(sw); sw.connect(wet);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 2; lp.connect(bus);
    const mk = (f, type, g) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; const og = ac.createGain(); og.gain.value = g; o.connect(og); og.connect(lp); o.start(); return { o, og }; };
    const pads = [mk(55, 'sawtooth', 0.22), mk(55.4, 'sawtooth', 0.2), mk(82.4, 'triangle', 0.18), mk(110.6, 'sine', 0.1)];
    const tense = [mk(58.3, 'sawtooth', 0), mk(77.8, 'sawtooth', 0), mk(116.5, 'triangle', 0)];
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.07; const lg = ac.createGain(); lg.gain.value = 160; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    music = { bus, lp, pads, tense };
    const notes = [220, 233.1, 261.6, 277.2, 311.1, 329.6, 207.7, 196];
    (function plink() {
      if (musicLvl > 0.05 && Math.random() < 0.6) { const f = notes[Math.floor(Math.random() * notes.length)] / (Math.random() < 0.5 ? 2 : 1); tone(f, 3.5, 0.05 + musicLvl * 0.05, 'triangle', 0, 0, 2, 0.01); tone(f * 2.01, 2, 0.015, 'sine', 0, 0, 2); }
      setTimeout(plink, 2500 + Math.random() * 5000);
    })();
  }
  function setMusic(level, tension) {
    if (!ac || !music) return;
    musicLvl = level; const t = ac.currentTime;
    music.bus.gain.setTargetAtTime((loops.music ? 0.05 : 0.18) * level, t, 1.2);
    if (loops.music) loops.music.gain.setTargetAtTime(0.5 * level * (1 - tension * 0.6), t, 1.5);
    if (loops.tension) loops.tension.gain.setTargetAtTime(0.7 * tension * level, t, 1.5);
    music.lp.frequency.setTargetAtTime(300 + tension * 900, t, 1.5);
    music.tense.forEach((x, i) => x.og.gain.setTargetAtTime(tension * [0.16, 0.12, 0.08][i], t, 1.5));
  }
  function beat() {
    const t = ac.currentTime, v = Math.min(1, 0.4 + heartBpm / 200);
    if (play('heartbeat', v, Math.min(2.2, Math.max(1, heartBpm / 55)), 0.1)) return;
    [0, 0.13].forEach((d, i) => { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(i ? 52 : 60, t + d); o.frequency.exponentialRampToValueAtTime(32, t + d + 0.15); const g = ac.createGain(); env(g, t + d, 0.008, (i ? 0.45 : 0.6) * v, 0.18); o.connect(g); g.connect(master); o.start(t + d); o.stop(t + d + 0.3); });
  }

  return {
    init,
    get ready() { return !!ac; },
    loaded() { return Object.keys(BUF); },
    music(level, tension) { setMusic(level, tension); },
    heart(bpm) {
      if (!ac || bpm === heartBpm) return; heartBpm = bpm; clearTimeout(heartTimer);
      if (!bpm) return;
      (function loop() { beat(); heartTimer = setTimeout(loop, 60000 / heartBpm); })();
    },
    breath(on) {
      if (!ac) return; clearTimeout(breathT); if (!on) return;
      if (BUF.breath) { (function b() { play('breath', 0.6, 1, 0.3); breathT = setTimeout(b, BUF.breath.duration * 1000); })(); return; }
      (function b() { noise(1.1, 700, 0.8, 0.05, 'bandpass', 0, 0.3, 400); noise(1.4, 500, 0.8, 0.04, 'bandpass', 1.3, 0.3, 300); breathT = setTimeout(b, 3200); })();
    },
    click(v) { if (!ac) return; if (play(Math.random() < 0.5 || !BUF.ball2 ? 'ball' : 'ball2', Math.min(1, 0.15 + v / 3), 1, 0.4)) return; const k = Math.min(1, v / 3); noise(0.012, 3500, 0.7, 0.25 + 0.6 * k, 'highpass', 0, 0.4); tone(3100 + 600 * Math.random(), 0.05, 0.05 + 0.15 * k, 'sine', 0, 0, 0.4); tone(4900, 0.03, 0.04 * k, 'sine', 0, 0, 0.3); },
    thud(v) { if (!ac) return; if (play('cushion', Math.min(1, 0.2 + v / 3), 1, 0.5)) return; const k = Math.min(1, v / 3); tone(110, 0.14, 0.2 + 0.4 * k, 'sine', 0, 60, 0.6); noise(0.06, 500, 1, 0.15 * k, 'lowpass', 0, 0.5); },
    cue(p) { if (!ac) return; if (play('cue', 0.4 + p * 0.6, 1, 0.4)) return; noise(0.02, 2500, 1, 0.4 + 0.5 * p, 'bandpass', 0, 0.4); tone(900, 0.04, 0.15 * p, 'triangle', 0, 400, 0.3); },
    gulp() { if (!ac) return; if (play('pocket', 1, 1, 0.8)) return; tone(180, 0.3, 0.35, 'sine', 0, 45, 0.8); noise(0.25, 300, 2, 0.25, 'lowpass', 0, 0.8); noise(0.15, 1200, 3, 0.12, 'bandpass', 0.05, 0.6); tone(70, 0.45, 0.3, 'sine', 0.1, 35, 0.8); },
    crunch() { if (!ac) return; if (play('crunch', 0.8, 1, 0.6)) return; for (let i = 0; i < 4; i++) noise(0.04, 1500 + Math.random() * 2000, 2, 0.25, 'bandpass', i * 0.03, 0.5); },
    tick(i) { if (!ac) return; tone(440 * Math.pow(1.06, Math.min(i, 30)), 0.06, 0.07, 'square', 0, 0, 0.3); },
    chips() { if (!ac) return; if (play('coin', 0.7, 1, 0.4)) return; tone(660, 0.12, 0.12, 'square', 0, 0, 0.4); tone(990, 0.15, 0.08, 'square', 0.05, 0, 0.4); },
    mult() { if (!ac) return; tone(220, 0.25, 0.18, 'sawtooth', 0, 440, 0.5); noise(0.2, 900, 1, 0.18, 'bandpass', 0, 0.5); },
    foul() { if (!ac) return; if (play('foul', 1, 1, 1)) return; [110, 116.5, 155].forEach(f => tone(f, 1.4, 0.16, 'sawtooth', 0, 0, 1)); noise(0.6, 120, 1, 0.5, 'lowpass', 0, 1); },
    paid() { if (!ac) return; if (play('paid', 0.8, 1, 1)) return; [262, 330, 392, 523].forEach((f, i) => tone(f, 0.6, 0.1, 'triangle', i * 0.09, 0, 1.2)); },
    sting() { if (!ac) return; if (play('sting', 1, 1, 1)) return; [55, 58.3, 82.4, 87.3].forEach(f => tone(f, 2.5, 0.18, 'sawtooth', 0, 0, 1.5)); noise(2, 80, 0.7, 0.6, 'lowpass', 0, 1.5); },
    creak() { if (!ac) return; if (play('creak', 0.8, 1, 1)) return; const t = ac.currentTime, o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(95, t + 0.6); o.frequency.linearRampToValueAtTime(60, t + 1.2); const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 8; const g = ac.createGain(); env(g, t, 0.2, 0.1, 1.1); o.connect(f); f.connect(g); out(g, 1.2); o.start(t); o.stop(t + 1.4); },
    cock() { if (!ac) return; if (play('cock', 1, 1, 0.6)) return; noise(0.03, 2200, 4, 0.5, 'bandpass', 0, 0.7); noise(0.025, 3200, 5, 0.6, 'bandpass', 0.16, 0.7); tone(1800, 0.03, 0.1, 'square', 0.16, 0, 0.5); },
    spin() { if (!ac) return; if (play('spin', 1, 1, 0.6)) return; for (let i = 0; i < 14; i++) noise(0.015, 4000, 6, 0.25 * (1 - i / 14), 'bandpass', i * 0.045, 0.5); },
    gunshot() {
      if (!ac) return;
      if (BUF.gunshot) { play('gunshot', 1.2, 0.85, 1.5); tone(60, 0.6, 1.0, 'sine', 0, 26, 1.5); noise(0.5, 6000, 0.4, 0.8, 'lowpass', 0, 2, 200); if (BUF.tinnitus) setTimeout(() => play('tinnitus', 0.5, 1, 0.2), 200); master.gain.setValueAtTime(0.9, ac.currentTime + 0.15); master.gain.linearRampToValueAtTime(0.3, ac.currentTime + 0.5); master.gain.linearRampToValueAtTime(0.9, ac.currentTime + 5); return; }
      noise(0.6, 9000, 0.4, 1.4, 'lowpass', 0, 2.2, 250); noise(0.08, 3000, 0.3, 1.2, 'highpass', 0, 1);
      tone(70, 0.5, 1.2, 'sine', 0, 28, 1.5); tone(140, 0.2, 0.6, 'triangle', 0, 50, 1.5);
      const t = ac.currentTime, o = ac.createOscillator(); o.frequency.value = 4100; const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t + 0.2); g.gain.exponentialRampToValueAtTime(0.06, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 6); o.connect(g); g.connect(master); o.start(t); o.stop(t + 6.2);
      master.gain.setValueAtTime(0.9, t + 0.15); master.gain.linearRampToValueAtTime(0.25, t + 0.5); master.gain.linearRampToValueAtTime(0.9, t + 5);
    },
    splat() { if (!ac) return; if (play('splat', 1, 1, 0.6)) return; noise(0.3, 400, 1, 0.4, 'lowpass', 0, 0.6); for (let i = 0; i < 6; i++) noise(0.05, 800 + Math.random() * 600, 2, 0.15, 'bandpass', 0.05 + i * 0.07, 0.6); },
    ring(on) {
      if (!ac) return; clearInterval(ringTimer); ringTimer = null; if (!on) return;
      if (BUF.phone) { const b2 = () => play('phone', 0.7, 1, 1.2); b2(); ringTimer = setInterval(b2, Math.max(2500, BUF.phone.duration * 1000 + 600)); return; }
      const burst = () => { for (let i = 0; i < 2; i++) { tone(440, 0.35, 0.05, 'square', i * 0.45, 0, 1.2); tone(480, 0.35, 0.05, 'square', i * 0.45, 0, 1.2); } };
      burst(); ringTimer = setInterval(burst, 3000);
    },
    flicker() { if (!ac) return; if (play('flicker', 0.6, 1, 0.3)) return; noise(0.08, 3000, 0.5, 0.12, 'highpass', 0, 0.3); }
  };
})();
