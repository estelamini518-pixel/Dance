/* Centro de calma: sonidos de relajación generados con Web Audio (sin archivos, sin internet),
   mezclador, temporizador con fade-out y guía de respiración. */
(function () {
  const $ = (id) => document.getElementById(id);
  const startBtn = $('calmStart');
  if (!startBtn) return;
  const API = window.DanceFlowAPI || { toast() {}, notify() {}, addMeditationSeconds() {} };
  const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const LAYERS = [
    { id: 'pad', label: 'Armonía suave', icon: '🌌' },
    { id: 'rain', label: 'Lluvia', icon: '🌧' },
    { id: 'ocean', label: 'Olas', icon: '🌊' },
    { id: 'wind', label: 'Viento', icon: '🍃' },
    { id: 'bowls', label: 'Cuencos', icon: '🔔' }
  ];
  const PRESETS = {
    profunda: { pad: 80, rain: 0, ocean: 20, wind: 15, bowls: 25 },
    lluvia: { pad: 25, rain: 85, ocean: 0, wind: 20, bowls: 0 },
    oceano: { pad: 30, rain: 0, ocean: 85, wind: 25, bowls: 10 },
    cuencos: { pad: 35, rain: 0, ocean: 0, wind: 8, bowls: 85 },
    bosque: { pad: 20, rain: 25, ocean: 0, wind: 75, bowls: 15 }
  };

  /* ---------- Controles ---------- */
  const levels = Object.assign({}, PRESETS.profunda);
  let master = 0.7;
  const mixerEl = $('calmMixer');
  const sliders = {};
  LAYERS.forEach((l) => {
    const row = document.createElement('label');
    row.className = 'mixer-row';
    row.innerHTML = `<span>${l.icon} ${l.label}</span><input type="range" min="0" max="100" value="${levels[l.id]}" aria-label="${l.label}">`;
    const input = row.querySelector('input');
    sliders[l.id] = input;
    input.addEventListener('input', () => { levels[l.id] = Number(input.value); applyLevels(); clearPresetActive(); });
    mixerEl.appendChild(row);
  });
  function clearPresetActive() { document.querySelectorAll('#calmPresets .chip').forEach((c) => c.classList.remove('active')); }

  document.querySelectorAll('#calmPresets .chip').forEach((chip) => chip.addEventListener('click', () => {
    const p = PRESETS[chip.dataset.preset]; if (!p) return;
    clearPresetActive(); chip.classList.add('active');
    LAYERS.forEach((l) => { levels[l.id] = p[l.id]; sliders[l.id].value = p[l.id]; });
    applyLevels();
  }));
  $('calmMaster').addEventListener('input', (e) => { master = Number(e.target.value) / 100; applyLevels(); });

  let minutes = 10;
  const timeEl = $('calmTime');
  document.querySelectorAll('#calmDuration .chip').forEach((chip) => chip.addEventListener('click', () => {
    if (running) return;
    document.querySelectorAll('#calmDuration .chip').forEach((c) => c.classList.toggle('active', c === chip));
    minutes = Number(chip.dataset.min); showTime(minutes * 60);
  }));
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function showTime(s) { timeEl.textContent = fmt(s); }

  /* ---------- Motor de audio ---------- */
  let ctx = null, out = null, layerGain = {}, analyser = null, nodes = [], bowlTimer = null;

  function noiseBuffer(kind) {
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.18; }
    }
    // cruce suave para que el bucle no haga clic
    const f = 2000; for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[len - f + i] * (1 - k); }
    return buf;
  }
  function noiseSource(kind) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuffer(kind); s.loop = true; s.start(); nodes.push(s); return s;
  }
  function lfo(freq, depth, target) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq; g.gain.value = depth; o.connect(g); g.connect(target); o.start(); nodes.push(o); return o;
  }

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    out = ctx.createGain(); out.gain.value = 0;
    analyser = ctx.createAnalyser(); analyser.fftSize = 512;
    out.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);
    LAYERS.forEach((l) => { const g = ctx.createGain(); g.gain.value = 0; g.connect(out); layerGain[l.id] = g; });

    // Armonía: acorde de La menor añadido, dos voces desafinadas por nota y movimiento lento
    const pad = layerGain.pad;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.4; lp.connect(pad);
    lfo(0.05, 350, lp.frequency);
    [110, 164.81, 220, 261.63, 329.63].forEach((f, i) => {
      [-4, 4].forEach((det) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = det;
        g.gain.value = 0.07 / (1 + i * 0.25);
        lfo(0.04 + i * 0.013, 0.03, g.gain);
        o.connect(g); g.connect(lp); o.start(); nodes.push(o);
      });
    });

    // Lluvia: ruido rosa filtrado
    const rain = noiseSource('pink'), rhp = ctx.createBiquadFilter(), rlp = ctx.createBiquadFilter(), rg = ctx.createGain();
    rhp.type = 'highpass'; rhp.frequency.value = 900; rlp.type = 'lowpass'; rlp.frequency.value = 7500; rg.gain.value = 0.9;
    rain.connect(rhp); rhp.connect(rlp); rlp.connect(rg); rg.connect(layerGain.rain);

    // Olas: ruido marrón con la amplitud subiendo y bajando
    const oc = noiseSource('brown'), olp = ctx.createBiquadFilter(), swell = ctx.createGain();
    olp.type = 'lowpass'; olp.frequency.value = 650; swell.gain.value = 0.55;
    lfo(0.11, 0.45, swell.gain); lfo(0.07, 220, olp.frequency);
    oc.connect(olp); olp.connect(swell); swell.connect(layerGain.ocean);

    // Viento: ruido con filtro pasa banda que se mueve
    const wd = noiseSource('pink'), wbp = ctx.createBiquadFilter(), wg = ctx.createGain();
    wbp.type = 'bandpass'; wbp.frequency.value = 520; wbp.Q.value = 1.6; wg.gain.value = 1.3;
    lfo(0.09, 260, wbp.frequency); lfo(0.05, 0.5, wg.gain);
    wd.connect(wbp); wbp.connect(wg); wg.connect(layerGain.wind);
    return true;
  }

  const BOWL_NOTES = [220, 261.63, 293.66, 329.63, 392, 440];
  function bowl() {
    if (!ctx || levels.bowls <= 0) return;
    const base = BOWL_NOTES[Math.floor(Math.random() * BOWL_NOTES.length)], t = ctx.currentTime;
    [[1, 0.5, 7], [2.76, 0.18, 4.5], [5.4, 0.07, 2.5]].forEach(([mul, amp, dur]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = base * mul;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(layerGain.bowls); o.start(t); o.stop(t + dur + 0.1);
    });
  }
  function scheduleBowls() { bowl(); bowlTimer = setTimeout(scheduleBowls, 6500 + Math.random() * 5000); }

  function applyLevels(ramp) {
    if (!ctx) return;
    const t = ctx.currentTime, r = ramp || 0.4;
    LAYERS.forEach((l) => { const g = layerGain[l.id].gain; g.cancelScheduledValues(t); g.setTargetAtTime((levels[l.id] / 100) * 0.9, t, r / 3); });
    if (running && !fading) { out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(master, t, 0.15); }
  }


  /* ---------- Música real (adelantos de iTunes Search, sin API key) ---------- */
  const realList = $('realList'), realStatus = $('realStatus'), realWith = $('realWithSession');
  const real = { tracks: [], idx: -1, audio: null, playing: false };
  function realVol() { return Math.max(0, Math.min(1, master)); }
  function realRender() {
    realList.textContent = '';
    real.tracks.forEach((t, i) => {
      const row = document.createElement('div'); row.className = 'track-card' + (i === real.idx && real.playing ? ' playing' : '');
      const img = document.createElement('img'); img.alt = ''; img.width = 48; img.height = 48; img.loading = 'lazy'; img.src = t.artworkUrl100 || '';
      const info = document.createElement('div'); info.className = 'track-info';
      const n = document.createElement('strong'); n.textContent = t.trackName; const a = document.createElement('span'); a.textContent = t.artistName;
      info.append(n, a);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'track-play'; b.textContent = (i === real.idx && real.playing) ? '⏸' : '▶';
      b.setAttribute('aria-label', 'Reproducir o pausar ' + t.trackName);
      b.addEventListener('click', () => { if (i === real.idx && real.playing) realPause(); else realPlay(i); });
      row.append(img, info, b); realList.appendChild(row);
    });
  }
  function realPlay(i) {
    if (!real.tracks.length) return;
    realStop(true);
    real.idx = ((i % real.tracks.length) + real.tracks.length) % real.tracks.length;
    const t = real.tracks[real.idx];
    const au = new Audio(t.previewUrl); au.volume = realVol(); real.audio = au; real.playing = true;
    au.addEventListener('ended', () => { if (real.playing && real.audio === au) realPlay(real.idx + 1); });
    au.addEventListener('error', () => { realStatus.textContent = 'No se pudo reproducir esa canción.'; real.playing = false; realRender(); });
    au.play().catch(() => { realStatus.textContent = 'Toca ▶ para reproducir (el navegador pidió una acción tuya).'; real.playing = false; realRender(); });
    realStatus.textContent = `Sonando: ${t.trackName} — ${t.artistName}`;
    realRender();
  }
  function realPause() { if (real.audio) real.audio.pause(); real.playing = false; realRender(); }
  function realStop(keepIdx) { if (real.audio) { real.audio.pause(); real.audio = null; } real.playing = false; if (!keepIdx) real.idx = -1; }
  function realFadeOut(ms) {
    const au = real.audio; if (!au) return; real.playing = false;
    const v0 = au.volume, t0 = Date.now();
    const id = setInterval(() => { const k = Math.min(1, (Date.now() - t0) / ms); au.volume = v0 * (1 - k); if (k >= 1) { clearInterval(id); au.pause(); if (real.audio === au) real.audio = null; realRender(); } }, 100);
  }
  async function realLoad(q, chip) {
    document.querySelectorAll('#realChips .chip').forEach((c) => c.classList.toggle('active', c === chip));
    realStatus.textContent = 'Buscando música…'; realList.textContent = '';
    try {
      const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&limit=12`);
      if (!res.ok) throw new Error('api');
      const data = await res.json();
      real.tracks = (data.results || []).filter((t) => t.previewUrl); real.idx = -1; realStop();
      realStatus.textContent = real.tracks.length ? `${real.tracks.length} canciones. Pulsa ▶ en una o comienza la meditación.` : 'No se encontraron canciones. Prueba otro tipo.';
      realRender();
    } catch (e) { realStatus.textContent = 'No se pudo conectar. La música real necesita internet; los sonidos de la mezcla funcionan sin conexión.'; }
  }
  document.querySelectorAll('#realChips .chip').forEach((chip) => chip.addEventListener('click', () => realLoad(chip.dataset.q, chip)));
  $('calmMaster').addEventListener('input', () => { if (real.audio) real.audio.volume = realVol(); });

  /* ---------- Sesión ---------- */
  let running = false, fading = false, endAt = 0, startedAt = 0, tickTimer = null, breathTimer = null;

  async function start() {
    if (!ctx && !build()) { API.toast('Tu navegador no permite reproducir audio aquí.'); return; }
    try { await ctx.resume(); } catch (e) { /* ignorar */ }
    running = true; fading = false;
    startedAt = Date.now(); endAt = startedAt + minutes * 60000;
    applyLevels(1.5);
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setValueAtTime(out.gain.value, ctx.currentTime);
    out.gain.linearRampToValueAtTime(master, ctx.currentTime + 3);
    scheduleBowls();
    if (realWith.checked && real.tracks.length && !real.playing) realPlay(real.idx < 0 ? 0 : real.idx);
    startBtn.textContent = 'Terminar sesión'; startBtn.classList.add('active');
    document.querySelectorAll('#calmDuration .chip').forEach((c) => { c.disabled = true; });
    breathe(0);
    tickTimer = setInterval(tick, 500); tick();
  }

  function tick() {
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    showTime(left);
    if (left <= 6 && !fading && ctx) { realFadeOut(6000); fading = true; out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setValueAtTime(out.gain.value, ctx.currentTime); out.gain.linearRampToValueAtTime(0, ctx.currentTime + 6); }
    if (left <= 0) stop(true);
  }

  function stop(completed) {
    if (!running) return;
    running = false;
    clearInterval(tickTimer); clearTimeout(bowlTimer); clearTimeout(breathTimer);
    const secs = Math.min((Date.now() - startedAt) / 1000, minutes * 60);
    if (real.audio && real.playing) realFadeOut(completed ? 300 : 1200);
    if (ctx) {
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + (completed ? 0.3 : 1.2));
      setTimeout(() => { if (!running && ctx && ctx.state === 'running') ctx.suspend(); }, 1600);
    }
    fading = false;
    startBtn.textContent = 'Comenzar meditación'; startBtn.classList.remove('active');
    document.querySelectorAll('#calmDuration .chip').forEach((c) => { c.disabled = false; });
    showTime(minutes * 60);
    setBreath('Listo', 'idle');
    if (secs >= 30) {
      API.addMeditationSeconds(secs);
      const m = Math.floor(secs / 60);
      API.toast(completed ? `Sesión completa 🧘 +${m} min a tu progreso` : `Sumaste ${m > 0 ? m + ' min' : 'tu sesión'} a tu progreso 🌙`);
      if (completed) API.notify('Sesión de calma terminada 🧘', { body: `Meditaste ${minutes} minutos. ¡Qué bien se siente!`, tag: 'danceflow-calma' });
    }
  }
  startBtn.addEventListener('click', () => { if (running) stop(false); else start(); });
  document.addEventListener('visibilitychange', () => { if (running) tick(); });

  /* ---------- Guía de respiración (4 inhala · 2 pausa · 6 exhala) ---------- */
  const orb = $('breathOrb'), breathText = $('breathText');
  function setBreath(text, phase, secs) {
    breathText.textContent = text;
    orb.dataset.phase = phase;
    orb.style.setProperty('--dur', (secs || 0.6) + 's');
  }
  function breathe(step) {
    if (!running) return;
    const plan = [['Inhala', 'in', 4], ['Sostén', 'hold', 2], ['Exhala', 'out', 6]][step % 3];
    setBreath(plan[0], plan[1], reduced ? 0.01 : plan[2]);
    breathTimer = setTimeout(() => breathe(step + 1), plan[2] * 1000);
  }

  showTime(minutes * 60);
  setBreath('Listo', 'idle');
  window.DanceFlowCalm = { get running() { return running; }, get analyser() { return analyser; }, get ctx() { return ctx; } };
})();
