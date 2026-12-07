/* Zona musical: busca canciones con la API pública de iTunes Search
   (https://itunes.apple.com/search) — no requiere API key ni backend propio. */
(function () {
  const form = document.getElementById('musicForm');
  if (!form) return;

  const input = document.getElementById('musicQuery');
  const statusEl = document.getElementById('musicStatus');
  const resultsEl = document.getElementById('musicResults');
  let currentAudio = null;
  let currentPlayingBtn = null;

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  function stopCurrent() {
    if (currentAudio) { currentAudio.pause(); currentAudio.currentTime = 0; }
    if (currentPlayingBtn) currentPlayingBtn.textContent = '▶';
    currentAudio = null; currentPlayingBtn = null;
  }

  function renderResults(tracks) {
    resultsEl.innerHTML = '';
    if (!tracks.length) {
      resultsEl.innerHTML = '<p class="music-empty">No encontramos resultados. Prueba con otro término.</p>';
      return;
    }
    tracks.forEach(track => {
      const card = document.createElement('div');
      card.className = 'track-card';
      card.innerHTML = `
        <img src="${track.artworkUrl100 || ''}" alt="" width="56" height="56" loading="lazy" />
        <div class="track-info">
          <strong>${escapeHtml(track.trackName)}</strong>
          <span>${escapeHtml(track.artistName)}</span>
        </div>
        <button class="track-play" type="button" aria-label="Reproducir adelanto de 30 segundos">▶</button>
      `;
      const playBtn = card.querySelector('.track-play');
      if (!track.previewUrl) {
        playBtn.disabled = true;
        playBtn.title = 'Sin adelanto disponible';
      } else {
        playBtn.addEventListener('click', () => {
          if (currentPlayingBtn === playBtn) { stopCurrent(); return; }
          stopCurrent();
          const audio = new Audio(track.previewUrl);
          audio.addEventListener('ended', stopCurrent);
          audio.play().catch(() => { statusEl.textContent = 'No se pudo reproducir el adelanto.'; });
          currentAudio = audio; currentPlayingBtn = playBtn;
          playBtn.textContent = '⏸';
        });
      }
      resultsEl.appendChild(card);
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const term = input.value.trim();
    if (!term) { statusEl.textContent = 'Escribe algo para buscar.'; return; }
    stopCurrent();
    statusEl.textContent = 'Buscando…';
    resultsEl.innerHTML = '';
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&limit=8`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Respuesta no válida de la API');
      const data = await response.json();
      const tracks = data.results || [];
      renderResults(tracks);
      statusEl.textContent = tracks.length
        ? `${tracks.length} resultado(s) para "${term}".`
        : `Sin resultados para "${term}".`;
    } catch (err) {
      statusEl.textContent = 'No se pudo conectar con el buscador de música. Revisa tu conexión a internet.';
    }
  });
})();
