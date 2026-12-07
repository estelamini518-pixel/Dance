/* Pantalla de bienvenida (splash): se muestra una vez por sesión */
(function () {
  const s = document.getElementById('splash'); if (!s) return;
  let seen = false;
  try { seen = sessionStorage.getItem('danceflow_splash') === '1'; sessionStorage.setItem('danceflow_splash', '1'); } catch (e) { /* sin sessionStorage */ }
  if (seen) { s.remove(); return; }
  setTimeout(() => { s.classList.add('hide'); setTimeout(() => s.remove(), 600); }, 1500);
})();
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const styleInfo = {
  'Hip-hop': { title: 'Fundamentos de hip-hop', description: 'Practica rebotes, pasos laterales y actitud urbana.', steps: ['Flexiona ligeramente las rodillas y encuentra el pulso.', 'Haz dos pasos laterales hacia cada lado.', 'Añade movimientos suaves de hombros y brazos.', 'Repite la secuencia con música a velocidad cómoda.'] },
  'Salsa': { title: 'Primeros pasos de salsa', description: 'Descubre el paso básico y coordina tus movimientos.', steps: ['Mantén el torso relajado y cuenta del 1 al 6.', 'Da un paso al frente y regresa al centro.', 'Alterna con el otro pie manteniendo el ritmo.', 'Practica sin giros hasta sentirte con confianza.'] },
  'Bachata': { title: 'Bachata desde cero', description: 'Aprende el desplazamiento lateral de cuatro tiempos.', steps: ['Cuenta uno, dos, tres y marca el cuatro.', 'Da tres pasos hacia un lado y marca suavemente.', 'Repite en dirección contraria.', 'Mantén las rodillas relajadas y el movimiento cómodo.'] },
  'Ballet': { title: 'Bases de ballet', description: 'Trabaja postura, equilibrio y movimientos controlados.', steps: ['Coloca los pies en una posición cómoda y estable.', 'Alarga la espalda sin tensar los hombros.', 'Practica elevaciones suaves de talones con apoyo.', 'Termina con respiraciones y estiramientos ligeros.'] },
  'K-pop': { title: 'K-pop: secuencia inicial', description: 'Coordina brazos y pasos con una secuencia corta.', steps: ['Marca cuatro tiempos con los pies.', 'Añade un movimiento sencillo de brazos.', 'Une los movimientos lentamente frente a un espejo.', 'Repite la secuencia y aumenta la velocidad poco a poco.'] },
  'Reggaetón': { title: 'Reggaetón: perreo con técnica', description: 'Trabaja el rebote de cadera y el desplazamiento al ritmo urbano.', steps: ['Flexiona rodillas y encuentra el golpe grave de la música.', 'Marca el rebote de cadera sin mover los hombros.', 'Añade un paso lateral cada cuatro tiempos.', 'Combiná rebote y desplazamiento con confianza.'] },
  'Contemporáneo': { title: 'Contemporáneo: cuerpo y respiración', description: 'Explora caídas controladas, contracción y expansión del torso.', steps: ['Respira profundo y deja caer los hombros.', 'Practica una contracción suave del torso hacia adentro.', 'Deja caer el peso del cuerpo y recupera el centro.', 'Unite el movimiento con una respiración larga final.'] }
};

const UNLOCK_META = {
  'Reggaetón': { cardId: 'styleReggaeton', reqId: 'reqReggaeton', icon: '🔥', number: '06 / URBANO', storageKey: 'danceflow_unlocked_reggaeton' },
  'Contemporáneo': { cardId: 'styleContemporaneo', reqId: 'reqContemporaneo', icon: '✧', number: '07 / ARTÍSTICO', storageKey: 'danceflow_unlocked_contemporaneo' }
};

/* ---------- Estado ---------- */
let selectedStyle = null;
let completed = Number(localStorage.getItem('danceflow_completed') || 0);
let bestScore = Number(localStorage.getItem('danceflow_bestscore') || 0);
function readJSON(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch (e) { return fallback; } }
let learned = new Set(readJSON('danceflow_learned', []));
let meditationSeconds = Number(localStorage.getItem('danceflow_meditation_seconds') || 0);

const countEl = $('#completedCount');
const toastEl = $('#toast');
let toastTimer;

function toast(message) { toastEl.textContent = message; toastEl.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600); }

function computeLevel() {
  if (completed >= 5 || bestScore >= 3000 || learned.size >= 12) return 'Experto';
  if (completed >= 2 || bestScore >= 1200 || learned.size >= 5) return 'Intermedio';
  return 'Principiante';
}

function renderCount() { countEl.textContent = completed; }

/* ---------- Desbloqueo de coreografías ---------- */
function checkUnlocks({ silent = false } = {}) {
  Object.entries(UNLOCK_META).forEach(([styleName, meta]) => {
    const card = document.getElementById(meta.cardId);
    const reqEl = document.getElementById(meta.reqId);
    if (!card || !reqEl) return;
    const already = localStorage.getItem(meta.storageKey) === '1';
    const unlockType = card.dataset.unlock;
    const target = Number(card.dataset.unlockValue);
    const current = unlockType === 'routines' ? completed : bestScore;
    const unit = unlockType === 'routines' ? 'rutinas' : 'pts';
    reqEl.textContent = already ? 'Desbloqueado ✓' : `${Math.min(current, target)} / ${target} ${unit}`;

    if (!already && current >= target) {
      localStorage.setItem(meta.storageKey, '1');
      card.classList.remove('locked');
      card.querySelector('.lock-icon')?.classList.remove('lock-icon');
      const iconEl = card.querySelector('.style-icon');
      if (iconEl) iconEl.textContent = meta.icon;
      if (!silent) {
        setTimeout(() => toast(`¡Nueva coreografía desbloqueada: ${styleName}! 🎉`), 2200);
        sendLocalNotification('¡Coreografía desbloqueada! 🔓', { body: `${styleName} ya está disponible para practicar.` });
      }
    } else if (already) {
      card.classList.remove('locked');
    }
  });
  updateHeroStats();
}

function updateHeroStats() {
  const unlockedCount = $$('.style-card').filter(c => !c.classList.contains('locked')).length;
  const heroStyleCount = $('#heroStyleCount'); if (heroStyleCount) heroStyleCount.textContent = String(unlockedCount).padStart(2, '0');
  const heroBestScore = $('#heroBestScore'); if (heroBestScore) heroBestScore.textContent = bestScore;
}

function refreshProgressUI(options) {
  const silent = !!(options && options.silent);
  renderCount();
  const level = computeLevel();
  const bestMini = $('#bestScoreMini'); if (bestMini) bestMini.textContent = bestScore;
  const levelChip = $('#levelChip'); if (levelChip) levelChip.textContent = level;
  const levelBadge = $('#levelBadge'); if (levelBadge) levelBadge.textContent = level;
  const bestScoreDisplay = $('#bestScoreDisplay'); if (bestScoreDisplay) bestScoreDisplay.textContent = bestScore;
  const learnedEl = $('#learnedCount'); if (learnedEl) learnedEl.textContent = learned.size;
  const medEl = $('#meditationMinutes'); if (medEl) medEl.textContent = Math.floor(meditationSeconds / 60);
  checkUnlocks({ silent });
  document.dispatchEvent(new CustomEvent('danceflow:progress'));
}

/* ---------- Selección de estilo y rutina ---------- */
$$('.style-card').forEach(card => card.addEventListener('click', () => {
  if (card.classList.contains('locked')) {
    const reqEl = card.querySelector('.lock-req');
    toast(`Todavía no disponible. ${reqEl ? reqEl.textContent : 'Sigue practicando para desbloquearlo.'}`);
    return;
  }
  $$('.style-card').forEach(item => item.classList.remove('selected'));
  card.classList.add('selected'); selectedStyle = card.dataset.style;
  const info = styleInfo[selectedStyle];
  if (info) {
    $('#routineTitle').textContent = info.title; $('#routineDescription').textContent = info.description;
    $('#routineSteps ol').innerHTML = info.steps.map(step => `<li>${step}</li>`).join('');
  }
  $('#routineSteps').classList.add('hidden'); $('#startRoutine').textContent = 'Comenzar rutina →';
  toast(`Elegiste ${selectedStyle}. ¡A bailar!`);
  document.dispatchEvent(new CustomEvent('danceflow:style', { detail: { style: selectedStyle } }));
  if (location.hash !== '#pasos') location.hash = 'pasos';
}));

$('#startRoutine').addEventListener('click', () => { $('#routineSteps').classList.remove('hidden'); $('#startRoutine').textContent = 'Rutina en progreso ↓'; $('#routineSteps').scrollIntoView({behavior:'smooth',block:'nearest'}); });

$('#completeRoutine').addEventListener('click', () => {
  completed += 1; localStorage.setItem('danceflow_completed', String(completed));
  $('#routineSteps').classList.add('hidden'); $('#startRoutine').textContent = 'Comenzar otra vez →';
  toast('¡Rutina completada! Cada paso cuenta ✨');
  sendLocalNotification('¡Rutina completada! 🎉', { body: `Ya llevas ${completed} rutina(s) completada(s). ¡Sigue así!` });
  refreshProgressUI();
});

$('#resetProgress').addEventListener('click', () => {
  if (completed === 0 && bestScore === 0 && learned.size === 0 && meditationSeconds === 0) { toast('Todavía no hay progreso que reiniciar.'); return; }
  completed = 0; bestScore = 0; learned = new Set(); meditationSeconds = 0;
  localStorage.setItem('danceflow_completed', '0');
  localStorage.setItem('danceflow_bestscore', '0');
  localStorage.removeItem('danceflow_learned');
  localStorage.removeItem('danceflow_meditation_seconds');
  Object.values(UNLOCK_META).forEach(meta => {
    localStorage.removeItem(meta.storageKey);
    const card = document.getElementById(meta.cardId);
    if (card) {
      card.classList.add('locked');
      const iconEl = card.querySelector('.style-icon');
      if (iconEl) { iconEl.textContent = '🔒'; iconEl.classList.add('lock-icon'); }
    }
  });
  refreshProgressUI({ silent: true });
  toast('Tu progreso se ha reiniciado en este dispositivo.');
});

function updateConnection() { const status = $('#connectionStatus'); status.innerHTML = navigator.onLine ? '<i></i> Conectado' : '<i style="background:#ffbd69;box-shadow:0 0 10px #ffbd69"></i> Sin conexión'; }
window.addEventListener('online', updateConnection); window.addEventListener('offline', updateConnection); updateConnection();

let swRegistration = null;
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js')
      .then(reg => { swRegistration = reg; })
      .catch(() => toast('No se pudo activar el modo sin conexión.'));
  });
}

/* ---------- Instalación (Añadir a pantalla de inicio / escritorio) ---------- */
let deferredInstallPrompt = null;
const installButton = $('#installButton');

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButton.classList.remove('hidden');
});

installButton.addEventListener('click', async () => {
  if (!deferredInstallPrompt) {
    toast('Ya está instalada o tu navegador no lo permite ahora.');
    return;
  }
  deferredInstallPrompt.prompt();
  const { outcome } = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installButton.classList.add('hidden');
  toast(outcome === 'accepted' ? '¡DanceFlow instalada! 🎉' : 'Instalación cancelada.');
});

window.addEventListener('appinstalled', () => {
  installButton.classList.add('hidden');
  toast('DanceFlow ya está instalada en tu dispositivo.');
});

/* ---------- Notificaciones ---------- */
const enableNotificationsBtn = $('#enableNotifications');
const testNotificationBtn = $('#testNotification');
const notifyDot = $('#notifyDot');
const notifyStatusText = $('#notifyStatusText');

function updateNotifyUI() {
  if (!('Notification' in window)) {
    notifyStatusText.textContent = 'Tu navegador no soporta notificaciones.';
    enableNotificationsBtn.classList.add('hidden');
    return;
  }
  const permission = Notification.permission;
  if (permission === 'granted') {
    notifyDot.style.background = '#75e5bd'; notifyDot.style.boxShadow = '0 0 10px #75e5bd';
    notifyStatusText.textContent = 'Notificaciones activadas';
    enableNotificationsBtn.classList.add('hidden');
    testNotificationBtn.classList.remove('hidden');
  } else if (permission === 'denied') {
    notifyDot.style.background = '#ff6b6b'; notifyDot.style.boxShadow = '0 0 10px #ff6b6b';
    notifyStatusText.textContent = 'Notificaciones bloqueadas. Actívalas en los ajustes del navegador.';
    enableNotificationsBtn.classList.add('hidden');
    testNotificationBtn.classList.add('hidden');
  } else {
    notifyDot.style.background = '#ffbd69'; notifyDot.style.boxShadow = '0 0 10px #ffbd69';
    notifyStatusText.textContent = 'Notificaciones desactivadas';
    enableNotificationsBtn.classList.remove('hidden');
    testNotificationBtn.classList.add('hidden');
  }
}

async function sendLocalNotification(title, options = {}) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    if (swRegistration) {
      await swRegistration.showNotification(title, { icon: './icon-192.png', badge: './icon-192.png', vibrate: [100, 60, 100], ...options });
    } else {
      new Notification(title, { icon: './icon-192.png', ...options });
    }
  } catch (e) {
    new Notification(title, { icon: './icon-192.png', ...options });
  }
}

enableNotificationsBtn.addEventListener('click', async () => {
  if (!('Notification' in window)) { toast('Tu navegador no soporta notificaciones.'); return; }
  const permission = await Notification.requestPermission();
  updateNotifyUI();
  if (permission === 'granted') {
    sendLocalNotification('¡Notificaciones activadas! 🔔', { body: 'Te avisaremos cuando completes una rutina o superes tu puntaje.' });
  } else if (permission === 'denied') {
    toast('No se activaron las notificaciones.');
  }
});

testNotificationBtn.addEventListener('click', () => {
  toast('Enviando recordatorio…');
  setTimeout(() => sendLocalNotification('¡Hora de bailar! 💃', { body: 'Dedica unos minutos a tu rutina de hoy.' }), 1200);
});

/* ---------- Animación de aparición al hacer scroll ---------- */
const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if ('IntersectionObserver' in window && !prefersReducedMotion) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('in'); revealObserver.unobserve(entry.target); }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => revealObserver.observe(el));
} else {
  $$('.reveal').forEach(el => el.classList.add('in'));
}

/* ---------- API compartida para game.js y music.js ---------- */
window.DanceFlowAPI = {
  toast,
  notify: sendLocalNotification,
  getCompleted: () => completed,
  getBestScore: () => bestScore,
  setBestScore(value) {
    if (value > bestScore) {
      bestScore = value;
      localStorage.setItem('danceflow_bestscore', String(bestScore));
      refreshProgressUI();
      return true;
    }
    return false;
  },
  refreshProgressUI,
  computeLevel,
  isStyleUnlocked(styleName) {
    const meta = UNLOCK_META[styleName];
    return !meta || localStorage.getItem(meta.storageKey) === '1';
  },
  unlockRequirement(styleName) {
    const meta = UNLOCK_META[styleName]; if (!meta) return '';
    const el = document.getElementById(meta.reqId); return el ? el.textContent : '';
  },
  isLearned: (id) => learned.has(id),
  learnedCount: () => learned.size,
  toggleLearned(id) {
    if (learned.has(id)) learned.delete(id); else learned.add(id);
    localStorage.setItem('danceflow_learned', JSON.stringify([...learned]));
    const before = computeLevel();
    refreshProgressUI();
    const after = computeLevel();
    if (after !== before) toast(`¡Subiste de nivel: ${after}! 🏅`);
    return learned.has(id);
  },
  addMeditationSeconds(seconds) {
    meditationSeconds += Math.max(0, Math.round(seconds));
    localStorage.setItem('danceflow_meditation_seconds', String(meditationSeconds));
    refreshProgressUI();
  },
  getMeditationSeconds: () => meditationSeconds,
  readJSON
};

updateNotifyUI();
refreshProgressUI({ silent: true });
