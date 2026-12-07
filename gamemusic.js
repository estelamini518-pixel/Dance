/* Música de DanceBeat: una canción compuesta (batería, bajo, acordes y melodía) que se genera con
   Web Audio. Las notas del juego salen de la melodía, así que siguen la música de verdad. */
(function () {
  const SONGS = {
    facil:   { bpm: 96,  bars: 12, density: 0.7,  eighths: false, seed: 11 },
    medio:   { bpm: 108, bars: 14, density: 0.55, eighths: true,  seed: 23 },
    dificil: { bpm: 120, bars: 16, density: 0.72, eighths: true,  seed: 37 }
  };
  const COUNT_IN = 2; // compases solo de ritmo antes de la melodía
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
  const ROOTS = [33, 29, 36, 31];
  const SCALE = [69, 72, 74, 76, 79, 81, 84, 86]; // La menor pentatónica (A4 …)

  function rng(seed) { let s = seed; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  let ctx = null, master = null, stopTimer = null, noiseBuf = null;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.8;
      const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return true;
  }

  function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function kick(t) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); env(g, t, 0.005, 0.95, 0.32); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.35); }
  function noise(t, type, freq, q, peak, dur) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; env(g, t, 0.003, peak, dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
  }
  const snare = (t) => { noise(t, 'bandpass', 1900, 0.8, 0.5, 0.16); const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 190; env(g, t, 0.002, 0.3, 0.1); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.12); };
  const hat = (t, open) => noise(t, 'highpass', 7500, 0.7, open ? 0.2 : 0.13, open ? 0.14 : 0.045);
  function tone(t, m, type, dur, peak, cutoff, dest) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = type; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = cutoff; env(g, t, 0.01, peak, dur);
    o.connect(f); f.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + 0.05);
  }

  function create(key) {
    const cfg = SONGS[key] || SONGS.facil;
    const beat = 60 / cfg.bpm, bar = beat * 4, rand = rng(cfg.seed);
    const totalBars = COUNT_IN + cfg.bars;
    const chart = []; // { ms, lane, midi }
    const melody = []; // { t (s), midi, len }
    let idx = 3, lastLane = -1, run = 0;
    for (let b = COUNT_IN; b < totalBars; b++) {
      const steps = cfg.eighths ? 8 : 4, stepLen = bar / steps;
      for (let s = 0; s < steps; s++) {
        const strong = cfg.eighths ? s % 2 === 0 : true;
        const chance = strong ? Math.min(1, cfg.density + 0.2) : cfg.density * 0.6;
        const isFinalBeat = b === totalBars - 1 && s === 0;
        if (!isFinalBeat && rand() > chance) continue;
        idx = Math.max(0, Math.min(7, idx + [-2, -1, -1, 0, 1, 1, 2][Math.floor(rand() * 7)]));
        let lane = idx >> 1; if (lane === lastLane && ++run >= 2) { lane = (lane + 1) % 4; run = 0; } else if (lane !== lastLane) run = 0;
        lastLane = lane;
        const t = b * bar + s * stepLen;
        melody.push({ t, midi: SCALE[lane * 2 + (idx & 1)], len: stepLen * 1.6 });
        chart.push({ ms: t * 1000, lane, midi: SCALE[lane * 2 + (idx & 1)] });
      }
    }
    const duration = (totalBars + 1) * bar;

    function start(lead) {
      if (!ensure()) return null;
      if (ctx.state === 'suspended') ctx.resume();
      const T = ctx.currentTime + lead;
      for (let b = 0; b < totalBars; b++) {
        const t0 = T + b * bar, ch = CHORDS[b % 4];
        [0, 2].forEach((k) => kick(t0 + k * beat));
        if (b >= 1) { snare(t0 + beat); snare(t0 + 3 * beat); }
        for (let e = 0; e < 8; e++) hat(t0 + e * beat / 2, e === 7);
        if (cfg.eighths) kick(t0 + 2.5 * beat);
        for (let e = 0; e < 8; e++) tone(t0 + e * beat / 2, ROOTS[b % 4] + (e % 4 === 3 ? 12 : 0), 'sawtooth', beat * 0.45, 0.22, 420);
        ch.forEach((m) => { tone(t0, m + 12, 'triangle', bar * 0.95, 0.07, 1800); });
      }
      melody.forEach((n) => tone(T + n.t, n.midi, 'square', n.len, 0.11, 2600));
      clearTimeout(stopTimer);
      return { startPerf: performance.now() + lead * 1000, startCtx: T };
    }
    function stop() {
      if (!ctx) return;
      const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0.0001, t + 0.25);
      // se crea un nuevo bus para la próxima partida
      clearTimeout(stopTimer);
      stopTimer = setTimeout(() => { try { ctx.close(); } catch (e) { /* */ } ctx = null; }, 600);
    }
    return { bpm: cfg.bpm, chart, duration: duration * 1000, start, stop };
  }

  /* Sonidos de acierto/fallo */
  function hit(midi, rating) {
    if (!ctx) return;
    const t = ctx.currentTime;
    if (rating === 'miss') { tone(t, 40, 'sine', 0.18, 0.25, 300); return; }
    tone(t, midi + 12, 'triangle', 0.25, rating === 'perfect' ? 0.28 : 0.18, 4000);
  }
  window.DanceBeatMusic = { create, hit };
})();
