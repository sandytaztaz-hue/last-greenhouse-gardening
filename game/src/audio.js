// audio.js — WebAudio synthesized SFX + ambient loop. No audio files.
// One job: every sound the garden makes, built from oscillators.
export function createAudio() {
  let ctx = null;
  let ambientOn = false;
  let master = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.2, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(master);
    o.start(); o.stop(c.currentTime + dur);
  }

  function noiseBurst(dur, vol, lowpass) {
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = lowpass || 1200;
    const g = c.createGain();
    g.gain.value = vol || 0.15;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
  }

  const sfx = {
    plant() { tone(320, 0.12, 'triangle', 0.25, 180); noiseBurst(0.08, 0.08, 900); },
    water() {
      tone(520, 0.25, 'sine', 0.12, 260);
      noiseBurst(0.3, 0.12, 2400);
    },
    harvest() { tone(660, 0.1, 'triangle', 0.22); setTimeout(() => tone(880, 0.14, 'triangle', 0.22), 90); },
    coin() { tone(1180, 0.09, 'square', 0.1); setTimeout(() => tone(1560, 0.16, 'square', 0.1), 80); },
    pest() { tone(220, 0.22, 'sawtooth', 0.14, 160); setTimeout(() => tone(196, 0.22, 'sawtooth', 0.14, 140), 200); },
    frost() { tone(1240, 0.5, 'sine', 0.14, 1560); setTimeout(() => tone(1560, 0.6, 'sine', 0.1, 1860), 250); },
  };

  function startAmbient() {
    const c = ensure();
    if (!c || ambientOn) return;
    ambientOn = true;
    // Soft birdsong: random chirps on a slow timer.
    const chirp = () => {
      if (!ambientOn) return;
      const base = 2200 + Math.random() * 1400;
      tone(base, 0.09, 'sine', 0.045, base * 1.4);
      setTimeout(() => tone(base * 1.15, 0.07, 'sine', 0.035, base * 0.9), 120);
      setTimeout(chirp, 2500 + Math.random() * 5000);
    };
    setTimeout(chirp, 1200);
    // Gentle rain wash: looped filtered noise, very quiet.
    const len = c.sampleRate * 2;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf; src.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.4;
    const g = c.createGain();
    g.gain.value = 0.018;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
  }

  return {
    unlock() { ensure(); startAmbient(); },
    play(name) { if (sfx[name]) sfx[name](); },
  };
}
