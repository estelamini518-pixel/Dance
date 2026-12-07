/* DanceBeat: minijuego de ritmo de DanceFlow.
   Usa window.DanceFlowAPI (definido en app.js) para guardar el mejor puntaje,
   mostrar notificaciones y toasts, y para que se revisen los desbloqueos. */
(function () {
  const board = document.getElementById('gameBoard');
  if (!board) return; // la sección del juego no está en esta página

  const lanesEls = Array.from(document.querySelectorAll('.lane'));
  const overlay = document.getElementById('gameOverlay');
  const resultPanel = document.getElementById('gameResult');
  const scoreEl = document.getElementById('gameScore');
  const comboEl = document.getElementById('gameCombo');
  const ratingFlashEl = document.getElementById('gameRatingFlash');
  const startBtn = document.getElementById('startGame');
  const playAgainBtn = document.getElementById('playAgain');
  const difficultyButtons = Array.from(document.querySelectorAll('#difficultySelect .chip'));
  const laneButtons = Array.from(document.querySelectorAll('.lane-btn'));
  const resultTitle = document.getElementById('resultTitle');
  const resultScore = document.getElementById('resultScore');
  const resultDetail = document.getElementById('resultDetail');

  const DIFFICULTIES = {
    facil:   { label: 'Fácil',   interval: 850, travel: 2600, count: 20, perfect: 150, great: 270, good: 400 },
    medio:   { label: 'Medio',   interval: 650, travel: 2100, count: 26, perfect: 120, great: 220, good: 330 },
    dificil: { label: 'Difícil', interval: 480, travel: 1600, count: 32, perfect: 100, great: 180, good: 280 }
  };

  let currentDifficulty = 'facil';
  let playing = false;
  let notes = [];
  let score = 0, combo = 0, bestCombo = 0;
  let perfectCount = 0, greatCount = 0, goodCount = 0, missCount = 0;
  let spawnTimer = null, judgeTimer = null, song = null;

  difficultyButtons.forEach(btn => btn.addEventListener('click', () => {
    if (playing) return;
    difficultyButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentDifficulty = btn.dataset.difficulty;
  }));

  function spawnNote(lane) {
    const laneEl = lanesEls[lane];
    const el = document.createElement('div');
    el.className = `note lane-color-${lane}`;
    laneEl.appendChild(el);
    const cfg = DIFFICULTIES[currentDifficulty];
    const travelDistance = Math.max(laneEl.clientHeight - 16, 120);
    el.animate(
      [{ transform: 'translateY(-48px)' }, { transform: `translateY(${travelDistance}px)` }],
      { duration: cfg.travel, easing: 'linear', fill: 'forwards' }
    );
    return el;
  }

  function resetState() {
    score = 0; combo = 0; bestCombo = 0;
    perfectCount = 0; greatCount = 0; goodCount = 0; missCount = 0;
    notes = [];
    lanesEls.forEach(l => l.querySelectorAll('.note').forEach(n => n.remove()));
    updateHud();
  }

  function startGame() {
    if (playing) return;
    playing = true;
    resetState();
    overlay.classList.add('hidden');
    resultPanel.classList.add('hidden');
    startBtn.disabled = true; startBtn.textContent = 'Jugando…';

    const cfg = DIFFICULTIES[currentDifficulty];
    const M = window.DanceBeatMusic;
    song = M ? M.create(currentDifficulty) : null;
    const lead = 0.4;
    let startPerf = performance.now() + lead * 1000;
    if (song) { const info = song.start(lead); if (info) startPerf = info.startPerf; else song = null; }
    // Si no hay audio disponible, se juega igual con un patrón de ritmo
    const chart = song ? song.chart : Array.from({ length: cfg.count }, (_, i) => ({ ms: 4000 + i * cfg.interval, lane: (i * 7 + (i >> 2)) % 4, midi: 69 }));
    let next = 0;

    spawnTimer = setInterval(() => {
      const now = performance.now();
      while (next < chart.length && now >= startPerf + chart[next].ms - cfg.travel) {
        const c = chart[next++];
        const el = spawnNote(c.lane);
        notes.push({ lane: c.lane, midi: c.midi, targetTime: startPerf + c.ms, el, judged: false });
      }
      if (next >= chart.length) { clearInterval(spawnTimer); spawnTimer = null; }
    }, 20);

    judgeTimer = setInterval(() => {
      const now = performance.now();
      notes.forEach(note => {
        if (note.judged) return;
        if (now - note.targetTime > cfg.good) judgeNote(note, 'miss');
      });
      if (next >= chart.length && notes.every(n => n.judged)) {
        setTimeout(endGame, 700);
        clearInterval(judgeTimer); judgeTimer = null;
      }
    }, 40);
  }

  function judgeNote(note, forcedRating) {
    if (note.judged) return;
    note.judged = true;
    const now = performance.now();
    const diff = Math.abs(now - note.targetTime);
    const cfg = DIFFICULTIES[currentDifficulty];
    let rating = forcedRating;
    if (!rating) {
      if (diff <= cfg.perfect) rating = 'perfect';
      else if (diff <= cfg.great) rating = 'great';
      else if (diff <= cfg.good) rating = 'good';
      else rating = 'miss';
    }
    applyRating(rating);
    if (window.DanceBeatMusic) window.DanceBeatMusic.hit(note.midi, rating);
    note.el.classList.add(`judged-${rating}`);
    setTimeout(() => note.el.remove(), 180);
  }

  function applyRating(rating) {
    const points = { perfect: 100, great: 70, good: 40, miss: 0 }[rating];
    if (rating === 'miss') {
      combo = 0; missCount += 1;
    } else {
      combo += 1; bestCombo = Math.max(bestCombo, combo);
      if (rating === 'perfect') perfectCount += 1;
      else if (rating === 'great') greatCount += 1;
      else goodCount += 1;
    }
    const multiplier = 1 + Math.floor(combo / 10) * 0.2;
    score += Math.round(points * multiplier);
    updateHud();
    flashRating(rating);
    if (navigator.vibrate && rating !== 'miss') navigator.vibrate(15);
  }

  function flashRating(rating) {
    const labels = { perfect: '¡PERFECTO!', great: '¡GENIAL!', good: 'BIEN', miss: 'FALLASTE' };
    ratingFlashEl.textContent = labels[rating];
    ratingFlashEl.className = `rating-flash show rating-${rating}`;
    clearTimeout(flashRating._t);
    flashRating._t = setTimeout(() => ratingFlashEl.classList.remove('show'), 420);
  }

  function updateHud() { scoreEl.textContent = score; comboEl.textContent = combo; }

  function handleLaneInput(lane) {
    if (!playing) return;
    const cfg = DIFFICULTIES[currentDifficulty];
    const now = performance.now();
    let best = null, bestDiff = Infinity;
    notes.forEach(note => {
      if (note.judged || note.lane !== lane) return;
      const diff = Math.abs(now - note.targetTime);
      if (diff < bestDiff) { bestDiff = diff; best = note; }
    });
    const laneBtn = laneButtons[lane];
    if (laneBtn) { laneBtn.classList.add('pressed'); setTimeout(() => laneBtn.classList.remove('pressed'), 120); }
    if (best && bestDiff <= cfg.good) judgeNote(best);
  }

  laneButtons.forEach(btn => btn.addEventListener('click', () => handleLaneInput(Number(btn.dataset.lane))));
  window.addEventListener('keydown', (e) => {
    if (!playing) return;
    const map = { d: 0, f: 1, j: 2, k: 3 };
    const lane = map[e.key.toLowerCase()];
    if (lane !== undefined) { e.preventDefault(); handleLaneInput(lane); }
  });

  function endGame() {
    if (!playing) return;
    playing = false;
    clearInterval(spawnTimer); clearInterval(judgeTimer);
    if (song) { song.stop(); song = null; }
    startBtn.disabled = false; startBtn.textContent = '▶ Comenzar juego';

    const totalJudged = perfectCount + greatCount + goodCount + missCount;
    const accuracy = totalJudged ? Math.round(((perfectCount + greatCount + goodCount) / totalJudged) * 100) : 0;
    const isNewBest = window.DanceFlowAPI ? window.DanceFlowAPI.setBestScore(score) : false;

    resultTitle.textContent = isNewBest ? '¡Nuevo mejor puntaje! 🏆' : '¡Resultado!';
    resultScore.textContent = `Puntaje: ${score} · Combo máximo: ${bestCombo}`;
    resultDetail.textContent = `Perfectos: ${perfectCount} · Geniales: ${greatCount} · Bien: ${goodCount} · Fallos: ${missCount} · Precisión: ${accuracy}%`;
    resultPanel.classList.remove('hidden');

    if (window.DanceFlowAPI) {
      if (isNewBest && score > 0) {
        window.DanceFlowAPI.notify('¡Nuevo mejor puntaje en DanceBeat! 🏆', { body: `Llegaste a ${score} puntos. ¡Sigue así!` });
      }
      window.DanceFlowAPI.toast(isNewBest ? `¡Nuevo mejor puntaje: ${score}!` : `Puntaje: ${score}`);
    }
  }

  startBtn.addEventListener('click', startGame);
  playAgainBtn.addEventListener('click', () => { resultPanel.classList.add('hidden'); startGame(); });
})();
