'use strict';
// Suoni sintetizzati: niente file audio, tutto generato al volo.
const SFX = (() => {
  let ac = null, master = null, hum = null, noiseBuf = null, ringTimer = null;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startHum();
  }

  function noise(dur, freq, q, gain, type = 'bandpass', when = 0) {
    const t = ac.currentTime + when;
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  function tone(freq, dur, gain, type = 'sine', when = 0, slideTo = 0) {
    const t = ac.currentTime + when;
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }

  function startHum() {
    // ronzio della lampada + stanza
    const g = ac.createGain(); g.gain.value = 0.05; g.connect(master);
    [50, 100, 150.5].forEach((f, i) => {
      const o = ac.createOscillator(); o.type = i ? 'sine' : 'sawtooth'; o.frequency.value = f;
      const og = ac.createGain(); og.gain.value = [0.25, 0.5, 0.15][i];
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
      o.connect(lp); lp.connect(og); og.connect(g); o.start();
    });
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180;
    const ng = ac.createGain(); ng.gain.value = 0.35;
    s.connect(f); f.connect(ng); ng.connect(g); s.start();
    hum = g;
  }

  return {
    init,
    get ready() { return !!ac; },
    click(v) { if (!ac) return; const k = Math.min(1, v / 3); noise(0.05, 2400 + 1600 * k, 3, 0.15 + 0.6 * k); tone(1800 + 900 * k, 0.03, 0.05 * k + 0.01, 'triangle'); },
    thud(v) { if (!ac) return; const k = Math.min(1, v / 3); tone(90, 0.12, 0.15 + 0.35 * k, 'sine', 0, 55); noise(0.08, 300, 1, 0.1 * k); },
    cue(p) { if (!ac) return; noise(0.06, 1400, 2, 0.3 + 0.5 * p); tone(220, 0.08, 0.2 * p, 'triangle', 0, 120); },
    gulp() { if (!ac) return; tone(160, 0.35, 0.4, 'sine', 0, 40); noise(0.3, 220, 2, 0.25, 'lowpass'); tone(70, 0.5, 0.3, 'sine', 0.08, 35); },
    tick(i) { if (!ac) return; tone(440 * Math.pow(1.06, Math.min(i, 30)), 0.06, 0.08, 'square'); },
    chips() { if (!ac) return; tone(660, 0.12, 0.15, 'square'); tone(990, 0.15, 0.1, 'square', 0.05); },
    mult() { if (!ac) return; tone(220, 0.25, 0.2, 'sawtooth', 0, 440); noise(0.2, 900, 1, 0.2); },
    foul() { if (!ac) return; [110, 116.5, 155].forEach(f => tone(f, 1.4, 0.18, 'sawtooth')); noise(0.6, 120, 1, 0.5, 'lowpass'); },
    paid() { if (!ac) return; [262, 330, 392, 523].forEach((f, i) => tone(f, 0.5, 0.12, 'triangle', i * 0.09)); },
    sting() { if (!ac) return; [55, 58.3, 82.4, 87.3].forEach(f => tone(f, 2.5, 0.2, 'sawtooth')); noise(2, 80, 0.7, 0.6, 'lowpass'); },
    creak() { if (!ac) return; const t = ac.currentTime; const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(95, t + 0.6); o.frequency.linearRampToValueAtTime(60, t + 1.2); const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 8; const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3); o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + 1.4); },
    ring(on) {
      if (!ac) return;
      clearInterval(ringTimer); ringTimer = null;
      if (!on) return;
      const burst = () => { for (let i = 0; i < 2; i++) { tone(440, 0.35, 0.06, 'square', i * 0.45); tone(480, 0.35, 0.06, 'square', i * 0.45); } };
      burst(); ringTimer = setInterval(burst, 3000);
    },
    flicker() { if (!ac) return; noise(0.08, 3000, 0.5, 0.15, 'highpass'); }
  };
})();
