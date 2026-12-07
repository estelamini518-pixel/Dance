/* Academia: el bailarín que enseña los pasos + el bailarín animado del inicio.
   Usa DanceRig (dancer.js), DANCE_STEPS (dance-steps.js) y DanceFlowAPI (app.js). */
(function () {
  if (!window.DanceRig || !window.DANCE_STEPS || !window.DanceFlowAPI) return;
  const API = window.DanceFlowAPI;
  const STEPS = window.DANCE_STEPS;
  const ORDER = ['Hip-hop', 'Salsa', 'Bachata', 'Ballet', 'K-pop', 'Reggaetón', 'Contemporáneo'].filter((k) => STEPS[k]);
  const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const $ = (id) => document.getElementById(id);
  const esc = (t) => { const d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; };

  function watchVisible(el, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver((entries) => entries.forEach((e) => cb(e.isIntersecting)), { threshold: 0.2 }).observe(el);
  }

  /* ===================== Bailarín del inicio (hero) ===================== */
  const heroEl = $('heroDancer');
  if (heroEl) {
    const pick = (style, id) => STEPS[style].find((s) => s.id === id);
    const showcase = {
      bpm: 100, snap: false,
      poses: [].concat(pick('Hip-hop', 'hh-lateral').poses, pick('K-pop', 'kp-impacto').poses, pick('Salsa', 'sa-cadera').poses, pick('Reggaetón', 'rg-rebote').poses)
    };
    const heroRig = DanceRig.create(heroEl, { label: 'Bailarín animado en tono neón' });
    const heroPlayer = DanceRig.createPlayer(heroRig, { onBeat: (beat, seg, silent) => { if (!silent) heroRig.pulse(); } });
    heroPlayer.setStep(showcase);
    if (reduced) {
      heroRig.render(pick('K-pop', 'kp-impacto').poses[2].pose);
    } else {
      let heroVisible = true;
      const sync = () => { if (heroVisible && !document.hidden) heroPlayer.play(); else heroPlayer.pause(); };
      watchVisible(heroEl, (v) => { heroVisible = v; sync(); });
      document.addEventListener('visibilitychange', sync);
      sync();
    }
  }

  /* ===================== Academia ===================== */
  const stageEl = $('academyStage');
  if (!stageEl) return;

  const tabsEl = $('academyTabs'), listEl = $('academySteps');
  const countEl = $('academyCount'), cueEl = $('academyCue'), dotsEl = $('academyBeats');
  const playBtn = $('academyPlay'), prevBtn = $('academyPrev'), nextBtn = $('academyNext');
  const styleLabel = $('academyStyleLabel'), levelLabel = $('academyLevel');
  const stepName = $('stepName'), stepDesc = $('stepDesc'), stepTips = $('stepTips'), learnedBtn = $('stepLearned');
  const speedBtns = Array.from(document.querySelectorAll('#academySpeed .chip'));

  const rig = DanceRig.create(stageEl, { label: 'Instructor de baile' });
  let style = ORDER[0], stepIdx = 0, wantsPlay = !reduced, visible = false, clickOn = false, audioCtx = null;

  const player = DanceRig.createPlayer(rig, {
    onBeat(beat, segIndex, silent) {
      const step = player.step;
      countEl.textContent = (step.counts && step.counts[beat] != null) ? step.counts[beat] : String(beat + 1);
      Array.from(dotsEl.children).forEach((d, i) => d.classList.toggle('on', i === beat));
      const seg = player.segments[segIndex];
      if (seg) cueEl.textContent = seg.say;
      if (silent) return;
      rig.pulse();
      countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop');
      tick(beat === 0);
    }
  });

  /* Sonido del compás (WebAudio, sin archivos) */
  function ensureAudio() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) { audioCtx = null; }
  }
  function tick(accent) {
    if (!clickOn || !audioCtx) return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = 'triangle'; osc.frequency.value = accent ? 1320 : 880;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(accent ? 0.35 : 0.22, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + 0.1);
  }

  function currentStep() { return STEPS[style][stepIdx]; }

  function updateLevelLabel() {
    const st = currentStep();
    levelLabel.textContent = `${st.level} · ${Math.round(st.bpm * player.speed)} bpm`;
  }

  function renderTabs() {
    tabsEl.innerHTML = '';
    ORDER.forEach((name) => {
      const unlocked = API.isStyleUnlocked(name);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tab' + (name === style ? ' active' : '') + (unlocked ? '' : ' locked');
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(name === style));
      b.textContent = (unlocked ? '' : '🔒 ') + name;
      b.addEventListener('click', () => {
        if (!unlocked) { API.toast(`🔒 ${name} está bloqueado. ${API.unlockRequirement(name)}`); return; }
        selectStyle(name);
      });
      tabsEl.appendChild(b);
    });
  }

  function renderSteps() {
    listEl.innerHTML = '';
    STEPS[style].forEach((st, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'step-item' + (i === stepIdx ? ' active' : '');
      b.innerHTML = `<span class="step-num">${i + 1}</span><span class="step-info"><strong>${esc(st.name)}</strong><small>${esc(st.level)} · ${st.bpm} bpm</small></span><span class="step-check" aria-label="${API.isLearned(st.id) ? 'Aprendido' : ''}">${API.isLearned(st.id) ? '✓' : ''}</span>`;
      b.addEventListener('click', () => selectStep(i));
      listEl.appendChild(b);
    });
  }

  function renderDetail() {
    const st = currentStep();
    stepName.textContent = st.name;
    stepDesc.textContent = st.desc;
    stepTips.innerHTML = st.tips.map((t) => `<li>${esc(t)}</li>`).join('');
    const q = `cómo bailar ${st.name} ${style} paso a paso tutorial`;
    $('stepVideo').href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
    const done = API.isLearned(st.id);
    learnedBtn.textContent = done ? 'Aprendido ✓ (quitar)' : 'Marcar como aprendido ✓';
    learnedBtn.classList.toggle('done', done);
  }

  function renderDots() {
    dotsEl.innerHTML = '';
    for (let i = 0; i < player.totalBeats; i++) dotsEl.appendChild(document.createElement('i'));
  }

  /* Video real opcional: si existe videos/<id>.mp4 (o .webm), se muestra a la persona bailando
     en lugar del muñeco animado. Los videos los pones tú (ver LEEME). */
  let videoEl = null, videoToken = 0;
  const videoCache = {};
  async function findVideo(id) {
    if (id in videoCache) return videoCache[id];
    if (!/^https?:$/.test(location.protocol)) return (videoCache[id] = null);
    for (const ext of ['mp4', 'webm']) {
      try { const r = await fetch(`videos/${id}.${ext}`, { method: 'HEAD' }); const ct = r.headers.get('content-type') || ''; if (r.ok && /video/.test(ct)) return (videoCache[id] = `videos/${id}.${ext}`); } catch (e) { /* sin red */ }
    }
    return (videoCache[id] = null);
  }
  function clearVideo() { if (videoEl) { videoEl.remove(); videoEl = null; } rig.svg.style.display = ''; stageEl.classList.remove('has-video'); }
  async function tryVideo(st) {
    const token = ++videoToken;
    const url = await findVideo(st.id);
    if (token !== videoToken) return;
    clearVideo();
    if (!url) return;
    videoEl = document.createElement('video');
    Object.assign(videoEl, { src: url, loop: true, muted: true, playsInline: true, preload: 'auto' });
    videoEl.setAttribute('aria-label', `Video real: ${st.name}`);
    videoEl.playbackRate = player.speed;
    rig.svg.style.display = 'none'; stageEl.classList.add('has-video'); stageEl.appendChild(videoEl);
    applyVideoState();
  }
  function applyVideoState() {
    if (!videoEl) return;
    videoEl.style.transform = $('academyMirror').checked ? 'scaleX(-1)' : '';
    if (visible && wantsPlay && !document.hidden) videoEl.play().catch(() => {}); else videoEl.pause();
  }

  function loadStep() {
    const st = currentStep();
    clearVideo(); tryVideo(st);
    player.setStep(st);
    styleLabel.textContent = style;
    rig.svg.setAttribute('aria-label', `Instructor demostrando ${st.name} de ${style}`);
    renderDots(); renderSteps(); renderDetail(); updateLevelLabel();
    player.setStep(st); // vuelve a dibujar con los puntos listos (actualiza cuenta y texto)
    sync();
  }

  function selectStyle(name) { style = name; stepIdx = 0; renderTabs(); loadStep(); }
  function selectStep(i) { stepIdx = (i + STEPS[style].length) % STEPS[style].length; loadStep(); }

  function updatePlayBtn() {
    const on = wantsPlay;
    playBtn.textContent = on ? '⏸' : '▶';
    playBtn.setAttribute('aria-label', on ? 'Pausar' : 'Reproducir');
    playBtn.setAttribute('aria-pressed', String(on));
  }
  function sync() {
    if (visible && wantsPlay && !document.hidden) player.play(); else player.pause();
    updatePlayBtn(); applyVideoState();
  }

  playBtn.addEventListener('click', () => { wantsPlay = !wantsPlay; sync(); });
  prevBtn.addEventListener('click', () => selectStep(stepIdx - 1));
  nextBtn.addEventListener('click', () => selectStep(stepIdx + 1));
  speedBtns.forEach((b) => b.addEventListener('click', () => {
    speedBtns.forEach((x) => x.classList.toggle('active', x === b));
    player.setSpeed(Number(b.dataset.speed)); if (videoEl) videoEl.playbackRate = player.speed;
    updateLevelLabel();
  }));
  $('academyMirror').addEventListener('change', (e) => { rig.setMirror(e.target.checked); applyVideoState(); });
  $('academyClick').addEventListener('change', (e) => { clickOn = e.target.checked; if (clickOn) ensureAudio(); });
  learnedBtn.addEventListener('click', () => {
    const st = currentStep();
    const now = API.toggleLearned(st.id);
    API.toast(now ? `¡Paso aprendido: ${st.name}! ✨` : 'Paso marcado como pendiente.');
  });

  document.addEventListener('visibilitychange', sync);
  watchVisible(stageEl, (v) => { visible = v; sync(); });

  document.addEventListener('danceflow:style', (e) => {
    const name = e.detail && e.detail.style;
    if (name && STEPS[name] && API.isStyleUnlocked(name)) { wantsPlay = !reduced ? true : wantsPlay; selectStyle(name); }
  });
  document.addEventListener('danceflow:progress', () => { renderTabs(); renderSteps(); renderDetail(); });

  renderTabs();
  loadStep();
})();
