import {
  escapeHtml,
  formatDuration,
  formatExamDate,
  formatPercent,
  formatShortDate,
  formatTimer,
  highlightText,
  localDateKey,
  matchesSearch,
  nextReviewLabel,
  plural,
  questionsForSelection,
  shuffle,
  subjectSelectionLabel,
  toDateTimeLocal,
} from './utils.js?v=1.7.1';
import {
  buildExport,
  defaultState,
  loadState,
  parseImport,
  removeState,
  saveState,
} from './store.js?v=1.8.3';
import {
  DEFAULT_EXAM_AT,
  buildSrsQueue,
  computeAreaStats,
  computeGlobalStats,
  computeSubjectStats,
  getExamPlan,
  review,
} from './srs.js?v=1.7.1';
import { PALETTES, getPalette } from './theme.js?v=1.7.1';

const app = document.getElementById('app');

const ICONS = {
  home: '<path d="m3 10.5 9-7.5 9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/>',
  practice: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
  exam: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h3"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 3-4 4 3 5-7"/>',
  settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M1 14h6M9 8h6M17 16h6"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="m20 6-11 11-5-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-1.5 4L19 12H5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  upload: '<path d="M12 21V9"/><path d="m7 14 5-5 5 5"/><path d="M5 3h14"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 15H6L5 6"/><path d="M10 11v6M14 11v6"/>',
  sparkles: '<path d="m12 3 1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z"/><path d="m19 15 .8 1.7L21.5 17.5l-1.7.8L19 20l-.8-1.7-1.7-.8 1.7-.8L19 15z"/><path d="m5 14 .6 1.4L7 16l-1.4.6L5 18l-.6-1.4L3 16l1.4-.6L5 14z"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/><path d="m14 4-4 16"/>',
  gamepad: '<path d="M6 12h4M8 10v4"/><path d="M15 11h.01M18 13h.01"/><path d="M17.3 6H6.7a4 4 0 0 0-3.9 3.1L2 15.3A2.5 2.5 0 0 0 6.5 17l1.2-1.7h8.6L17.5 17a2.5 2.5 0 0 0 4.5-1.7l-.8-6.2A4 4 0 0 0 17.3 6z"/>',
  flame: '<path d="M12 22c4.4 0 8-3.1 8-7 0-3.4-2.4-5.6-4.4-7.8C14.3 5.7 13 4.1 13 2c-2 2-3 4.2-3 6 0 1.4.5 2.4 1 3.2-1.6-.3-2.8-1.4-3.5-2.7C6.4 10 6 11.6 6 13c0 3.9 3.6 9 6 9z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  play: '<path d="m8 5 11 7-11 7V5z"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  trophy: '<path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
};

const MODE_LABELS = {
  practice: 'Práctica',
  exam: 'Examen',
  srs: 'Repaso',
};

const MODE_ICONS = {
  practice: 'practice',
  exam: 'exam',
  srs: 'refresh',
};

let db = null;
let state = loadState();
let session = null;
let lastResult = null;
let routePath = '/home';
let reviewFilter = 'all';
let questionsQuery = '';
let questionsSubject = 'all';
let questionsFilter = 'all';
let timedReviewMinutes = 10;

const QUESTION_FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'new', label: 'Sin ver' },
  { id: 'seen', label: 'Vistas' },
  { id: 'failed', label: 'Falladas' },
];
let timerInterval = null;
let reminderTimer = null;
let audioContext = null;
let finishing = false;
let autoFinishPending = false;
let guardBusy = false;
let deferredPrompt = null;

const REMINDER_LAST_KEY = 'repaso-reminder-last-v1';
const APP_VERSION = '1.8.5';
const UPDATE_ATTEMPT_KEY = 'repaso-update-attempt';
let updateInProgress = false;
let updateCheckAt = 0;

function icon(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

function applyTheme() {
  const setting = state.settings.theme;
  const palette = getPalette(state.settings.palette);
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const dark = setting === 'dark' || (setting === 'auto' && prefersDark);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.palette = palette.id;
  document.documentElement.dataset.textSize = state.settings.textSize || 'normal';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? palette.dark : palette.light);
}

function renderUpdateGate(version, failed = false) {
  let gate = document.getElementById('update-gate');
  if (!gate) {
    gate = document.createElement('div');
    gate.id = 'update-gate';
    gate.className = 'update-gate';
    document.body.append(gate);
  }
  gate.innerHTML = `
    <div class="update-card">
      <p class="kicker">Actualización obligatoria</p>
      <h2>${failed ? 'No se pudo actualizar' : 'Actualizando la app'}</h2>
      <p>${failed
        ? 'Cierra la app, comprueba tu conexión y vuelve a abrirla.'
        : `Preparando la versión ${escapeHtml(version)}…`}</p>
      ${failed
        ? '<button class="btn primary" type="button" id="retry-update">Reintentar</button>'
        : '<span class="spinner" aria-hidden="true"></span>'}
    </div>`;
  if (failed) {
    gate.querySelector('#retry-update')?.addEventListener('click', () => {
      try {
        sessionStorage.removeItem(UPDATE_ATTEMPT_KEY);
      } catch {
        // Sin sessionStorage, se reintenta igualmente.
      }
      updateInProgress = false;
      gate.remove();
      checkForUpdate({ force: true });
    });
  }
}

async function applyMandatoryUpdate(version) {
  if (updateInProgress) return;
  updateInProgress = true;
  let attempts = 0;
  try {
    attempts = Number(sessionStorage.getItem(UPDATE_ATTEMPT_KEY)) || 0;
  } catch {
    // Sin sessionStorage, se permite un intento.
  }
  renderUpdateGate(version, attempts >= 2);
  if (attempts >= 2) {
    updateInProgress = false;
    return;
  }
  try {
    sessionStorage.setItem(UPDATE_ATTEMPT_KEY, String(attempts + 1));
  } catch {
    // Se continúa sin contador.
  }
  try {
    const registrations = await navigator.serviceWorker?.getRegistrations?.() || [];
    await Promise.all(registrations.map((registration) => registration.unregister()));
    if (window.caches) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
    const url = new URL(location.href);
    url.searchParams.set('v', version);
    url.hash = '#/home';
    location.replace(url.toString());
  } catch (error) {
    console.error('No se pudo actualizar:', error);
    updateInProgress = false;
    renderUpdateGate(version, true);
  }
}

async function checkForUpdate({ force = false } = {}) {
  if (updateInProgress || !db || !navigator.onLine) return;
  if (session && !force) return;
  if (!force && Date.now() - updateCheckAt < 5 * 60 * 1000) return;
  updateCheckAt = Date.now();
  try {
    const response = await fetch('./sw.js', { cache: 'no-store' });
    if (!response.ok) return;
    const text = await response.text();
    const match = text.match(/VERSION\s*=\s*'([^']+)'/);
    if (!match) return;
    const serverVersion = match[1];
    if (serverVersion === APP_VERSION) {
      try {
        sessionStorage.removeItem(UPDATE_ATTEMPT_KEY);
      } catch {
        // Sin sessionStorage no hay nada que limpiar.
      }
      return;
    }
    if (session) return;
    await applyMandatoryUpdate(serverVersion);
  } catch {
    // Sin conexión o sin acceso a sw.js: se usa la versión instalada.
  }
}

function notificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

function ensureAudioContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  return audioContext;
}

function playReminderChime() {
  if (!state.settings.reminderSound) return;
  const context = ensureAudioContext();
  if (!context) return;
  const start = context.currentTime;
  [880, 1174.66].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const from = start + index * 0.14;
    const to = from + 0.28;
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, from);
    gain.gain.exponentialRampToValueAtTime(0.08, from + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, to);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(from);
    oscillator.stop(to + 0.02);
  });
}

async function showLocalNotification(title, body) {
  if (notificationPermission() !== 'granted') return false;
  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration?.showNotification) {
        await registration.showNotification(title, {
          body,
          icon: './icons/icon-192.png',
          badge: './icons/icon-192.png',
          tag: 'repaso-recordatorio',
          renotify: true,
          data: { url: './' },
        });
        return true;
      }
    }
    new Notification(title, { body, icon: './icons/icon-192.png' });
    return true;
  } catch (error) {
    console.warn('No se pudo mostrar la notificación:', error);
    return false;
  }
}

function markReminderDelivered() {
  try {
    localStorage.setItem(REMINDER_LAST_KEY, localDateKey());
  } catch {
    // Sin almacenamiento, el recordatorio se puede repetir.
  }
}

async function deliverReminder(force = false) {
  if (!db || (!force && !state.settings.reminderEnabled)) return;
  if (!force && session) {
    markReminderDelivered();
    return;
  }
  const plan = getExamPlan(db, state);
  if (!force && plan.passed) {
    markReminderDelivered();
    return;
  }
  const pending = Math.max(0, plan.totalTarget - plan.answeredToday);
  if (!force && (plan.totalTarget === 0 || pending === 0)) {
    markReminderDelivered();
    return;
  }
  const body = pending > 0
    ? `${plural(pending, 'respuesta pendiente', 'respuestas pendientes')} del plan de hoy.`
    : 'Plan de hoy completado.';
  playReminderChime();
  const shown = await showLocalNotification('Repaso pendiente', body);
  if (!shown) toast(`Recordatorio: ${body}`, 'info', 6000);
  if (!force) markReminderDelivered();
}

function scheduleReminder() {
  if (reminderTimer) {
    window.clearTimeout(reminderTimer);
    reminderTimer = null;
  }
  if (!db || !state.settings.reminderEnabled) return;
  const parts = state.settings.reminderTime.split(':').map(Number);
  if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return;
  const now = new Date();
  const target = new Date(now);
  target.setHours(parts[0], parts[1], 0, 0);
  const today = localDateKey(now);
  let last = null;
  try {
    last = localStorage.getItem(REMINDER_LAST_KEY);
  } catch {
    // Sin almacenamiento, se usa el horario normal.
  }
  if (now >= target && last !== today) {
    reminderTimer = window.setTimeout(() => {
      deliverReminder();
      scheduleReminder();
    }, 1200);
    return;
  }
  if (now >= target) target.setDate(target.getDate() + 1);
  const delay = Math.min(Math.max(1000, target.getTime() - now.getTime()), 2147483647);
  reminderTimer = window.setTimeout(() => {
    deliverReminder();
    scheduleReminder();
  }, delay);
}

async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    toast('Este navegador no admite notificaciones del sistema.', 'error');
    return;
  }
  const permission = await Notification.requestPermission();
  if (permission === 'granted') {
    toast('Notificaciones activadas.', 'success');
    if (state.settings.reminderEnabled) scheduleReminder();
  } else {
    toast('No se concedió permiso para las notificaciones.', 'error');
  }
  if (routePath === '/settings') renderSettings();
}

async function testReminder() {
  if (notificationPermission() === 'default') {
    await requestNotificationPermission();
  }
  await deliverReminder(true);
}

function isStandalone() {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function currentRoute() {
  const raw = location.hash.startsWith('#/') ? location.hash.slice(1) : '/home';
  const [path, query = ''] = raw.split('?');
  return { path: path || '/home', params: new URLSearchParams(query) };
}

function go(hash) {
  if (location.hash === hash) renderRoute();
  else location.hash = hash;
}

function setActiveNav(path) {
  document.querySelectorAll('[data-route]').forEach((link) => {
    link.classList.toggle('active', link.dataset.route === path);
  });
}

function toast(message, type = 'info', duration = 3600) {
  const container = document.getElementById('toasts');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `${icon(type === 'error' ? 'alert' : type === 'success' ? 'check' : 'info')}<span>${escapeHtml(message)}</span>`;
  container.append(el);
  requestAnimationFrame(() => el.classList.add('show'));
  window.setTimeout(() => {
    el.classList.remove('show');
    window.setTimeout(() => el.remove(), 250);
  }, duration);
}

function confirmDialog({
  title,
  message,
  confirmText = 'Aceptar',
  cancelText = 'Cancelar',
  danger = false,
}) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'dialog';
    dialog.innerHTML = `
      <form method="dialog" class="dialog-card">
        <h2>${escapeHtml(title)}</h2>
        <p>${escapeHtml(message)}</p>
        <div class="dialog-actions">
          <button type="button" class="btn ghost" data-cancel>${escapeHtml(cancelText)}</button>
          <button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-confirm>${escapeHtml(confirmText)}</button>
        </div>
      </form>`;
    document.body.append(dialog);
    const close = (value) => {
      dialog.close();
      dialog.remove();
      resolve(value);
    };
    dialog.querySelector('[data-confirm]').addEventListener('click', () => close(true));
    dialog.querySelector('[data-cancel]').addEventListener('click', () => close(false));
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      close(false);
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) close(false);
    });
    dialog.showModal();
  });
}

function questionsForCase(caseId) {
  return db.questions.filter((q) => q.caseId === caseId);
}

function modeLabel(mode) {
  return MODE_LABELS[mode] || 'Práctica';
}

function examCountdown(plan) {
  if (plan.passed) return 'Examen finalizado';
  if (plan.daysLeft === 0) return 'Es hoy';
  if (plan.daysLeft === 1) return 'Falta 1 día';
  return `Faltan ${plan.daysLeft} días`;
}

function shorten(text, length = 120) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  return clean.length > length ? `${clean.slice(0, length - 1)}…` : clean;
}

function accuracyClass(value) {
  if (value === null || value === undefined) return '';
  if (value >= 0.8) return 'is-good';
  if (value < 0.6) return 'is-bad';
  return 'is-mid';
}

async function init() {
  applyTheme();
  bindGlobalEvents();
  updateInstallButtons();
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) history.replaceState(null, '', '#/home');
  try {
    const response = await fetch('./data/questions.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    db = await response.json();
    pruneProgress();
    renderRoute();
    scheduleReminder();
    checkForUpdate({ force: true });
  } catch (error) {
    renderLoadError(error);
  }
  registerServiceWorker();
}

function pruneProgress() {
  const valid = new Set(db.questions.map((q) => q.id));
  let changed = false;
  for (const id of Object.keys(state.progress)) {
    if (!valid.has(id)) {
      delete state.progress[id];
      changed = true;
    }
  }
  if (changed) saveState(state);
}

function renderLoadError(error) {
  app.innerHTML = `
    <section class="panel error-panel">
      <div class="error-icon">${icon('alert')}</div>
      <h1>No se pudieron cargar las preguntas</h1>
      <p>La app necesita abrirse desde un servidor local o desde su dirección publicada. Abrir el archivo <code>index.html</code> directamente con <code>file://</code> no permite cargar los datos.</p>
      <p>En la carpeta del proyecto ejecuta:</p>
      <pre>npm start</pre>
      <p>y entra a <a href="http://localhost:4173">http://localhost:4173</a>.</p>
      <p class="muted">Detalle: ${escapeHtml(error?.message || 'error desconocido')}</p>
    </section>`;
}

async function renderRoute() {
  if (!db) return;
  const { path, params } = currentRoute();

  if (session && !session.finished && path !== '/session' && !guardBusy) {
    guardBusy = true;
    const ok = await confirmDialog({
      title: session.mode === 'exam' ? 'Salir del examen' : 'Salir de la sesión',
      message:
        session.mode === 'exam'
          ? 'Se perderá este intento y las respuestas no entregadas. El progreso de las preguntas ya respondidas en otros modos no se toca.'
          : 'Las preguntas que ya respondiste quedaron guardadas. ¿Quieres salir?',
      confirmText: 'Salir',
      cancelText: 'Seguir',
      danger: session.mode === 'exam',
    });
    guardBusy = false;
    if (!ok) {
      history.replaceState(null, '', '#/session');
      renderRoute();
      return;
    }
    disposeSession();
  }

  if (path === '/session' && !session) {
    history.replaceState(null, '', '#/home');
    renderRoute();
    return;
  }
  if (path === '/results' && !lastResult) {
    history.replaceState(null, '', '#/home');
    renderRoute();
    return;
  }
  if (!['/home', '/practice', '/exam', '/session', '/results', '/stats', '/questions', '/timed', '/settings'].includes(path)) {
    history.replaceState(null, '', '#/home');
    renderRoute();
    return;
  }

  routePath = path;
  document.body.classList.toggle('in-session', path === '/session');
  document.body.classList.toggle(
    'moodle-exam',
    path === '/session' && session?.mode === 'exam' && session.layout === 'moodle',
  );
  if (path !== '/session') stopTimer();
  setActiveNav(path);
  window.scrollTo(0, 0);

  if (path === '/home') renderHome();
  else if (path === '/practice') renderPracticeSetup(params);
  else if (path === '/exam') renderExamSetup(params);
  else if (path === '/session') renderQuiz();
  else if (path === '/results') renderResults();
  else if (path === '/stats') renderStats();
  else if (path === '/questions') renderQuestions(params);
  else if (path === '/timed') renderTimedReview();
  else if (path === '/settings') renderSettings();
  requestAnimationFrame(() => window.scrollTo(0, 0));
}

/* ------------------------------------------------------------------ */
/* Inicio                                                              */
/* ------------------------------------------------------------------ */

function getFailedQuestions() {
  return db.questions
    .filter((question) => (state.progress[question.id]?.wrong || 0) > 0)
    .sort((a, b) => {
      const pa = state.progress[a.id] || {};
      const pb = state.progress[b.id] || {};
      return (
        (pb.lapses || 0) - (pa.lapses || 0) ||
        (pb.wrong || 0) - (pa.wrong || 0) ||
        (pa.due || 0) - (pb.due || 0)
      );
    });
}

function getTimedReviewPool() {
  const ranked = db.questions
    .map((question) => ({ question, progress: state.progress[question.id] }))
    .sort((a, b) => {
      const sa = a.progress?.seen || 0;
      const sb = b.progress?.seen || 0;
      if (sa !== sb) return sa - sb;
      const la = a.progress?.last || 0;
      const lb = b.progress?.last || 0;
      return la - lb;
    });
  const lowSeen = ranked.filter((entry) => (entry.progress?.seen || 0) <= 2);
  return (lowSeen.length ? lowSeen : ranked).map((entry) => entry.question);
}

function timedQuestionCount(minutes) {
  return Math.max(1, Math.round(minutes / 1.25));
}

function renderHome() {
  const stats = computeGlobalStats(db, state);
  const plan = getExamPlan(db, state);
  const areas = computeAreaStats(db, state);
  const failed = getFailedQuestions();
  const recent = state.history.slice(0, 3);
  const planDone = plan.completed;
  const planEmpty = plan.totalTarget === 0;
  const planAction = planDone || planEmpty ? 'start-srs-ahead' : 'start-srs';
  const planTitle = plan.passed
    ? 'Examen finalizado'
    : plan.phase === 'examday' && planEmpty
      ? 'Día del examen'
      : planEmpty
        ? 'Sin pendientes para hoy'
        : planDone
          ? 'Plan completado'
          : `${plural(plan.totalTarget, 'pregunta', 'preguntas')}`;
  const planCaption = plan.passed
    ? `El examen fue el ${formatExamDate(plan.examAt)}`
    : planEmpty
      ? 'No hay preguntas pendientes.'
      : `${plan.answeredToday}/${plan.totalTarget} respuestas · ${plan.newToday}/${plan.newTarget} nuevas · ~${plan.estimatedMinutes} min`;
  const planGo = planDone || planEmpty ? 'Repasar extra' : 'Iniciar plan';
  const countdownValue = plan.passed ? '—' : plan.daysLeft;
  const countdownUnit = plan.passed ? 'finalizado' : plan.daysLeft === 1 ? 'día' : 'días';

  app.innerHTML = `
    <section class="brief">
      <div class="brief-main">
        <p class="kicker">Examen de fin de carrera · Software</p>
        <h1>Repaso del examen</h1>
        <p class="brief-date">${escapeHtml(formatExamDate(plan.examAt))}</p>
        <p class="brief-meta">${db.meta.total} preguntas · ${db.meta.subjects.length} materias · fase ${escapeHtml(plan.label.toLowerCase())}</p>
      </div>
      <div class="countdown">
        <strong>${countdownValue}</strong>
        <span>${countdownUnit}</span>
      </div>
    </section>

    <div class="ledger" aria-label="Resumen de progreso">
      <div><span>Racha</span><strong>${stats.streak}<small> d</small></strong></div>
      <div><span>Precisión</span><strong>${stats.accuracy === null ? '—' : formatPercent(stats.accuracy)}</strong></div>
      <div><span>Vistas</span><strong>${stats.seen}<small>/${stats.total}</small></strong></div>
      <div><span>Dominadas</span><strong>${stats.mastered}</strong></div>
    </div>

    <section class="work-block plan-block">
      <div class="block-head">
        <div><p class="kicker">Plan de hoy</p><h2>${escapeHtml(planTitle)}</h2></div>
        <span class="phase-label phase-${plan.phase}">${escapeHtml(plan.label)}</span>
      </div>
      <div class="plan-figures">
        <div><strong>${plan.newTarget}</strong><span>nuevas</span></div>
        <div><strong>${plan.reviewTarget}</strong><span>repasos</span></div>
        <div><strong>${plan.totalTarget}</strong><span>total</span></div>
        <div><strong>${plan.estimatedMinutes}</strong><span>min aprox.</span></div>
      </div>
      <div class="progress-line"><i style="width:${Math.round(plan.progress * 100)}%"></i></div>
      <p class="micro">${escapeHtml(planCaption)}</p>
      <button class="btn primary" data-action="${planAction}">${planGo}</button>
    </section>

    <div class="tool-list">
      <a class="tool-row" href="#/practice">
        <span class="tool-index">01</span>
        <span class="tool-copy"><strong>Práctica libre</strong><small>Corrección inmediata. Filtra por materia o área.</small></span>
        <span class="tool-meta">10–40</span>
      </a>
      <a class="tool-row" href="#/exam">
        <span class="tool-index">02</span>
        <span class="tool-copy"><strong>Simulacro</strong><small>${escapeHtml(plan.examRecommendation)}</small></span>
        <span class="tool-meta">cronometrado</span>
      </a>
      <button class="tool-row" type="button" data-action="start-failed-review">
        <span class="tool-index">03</span>
        <span class="tool-copy"><strong>Repaso de falladas</strong><small>${failed.length ? 'Preguntas que has fallado al menos una vez.' : 'Aún no hay falladas registradas.'}</small></span>
        <span class="tool-meta">${failed.length}</span>
      </button>
      <a class="tool-row" href="#/timed">
        <span class="tool-index">04</span>
        <span class="tool-copy"><strong>Repaso por tiempo</strong><small>Sin ver o poco vistas, en una sesión corta.</small></span>
        <span class="tool-meta">5–20 min</span>
      </a>
      <a class="tool-row" href="#/questions">
        <span class="tool-index">05</span>
        <span class="tool-copy"><strong>Preguntas y respuestas</strong><small>Banco completo con buscador.</small></span>
        <span class="tool-meta">${db.meta.total}</span>
      </a>
    </div>

    <section class="work-block">
      <div class="block-head">
        <h2>Materias</h2>
        <a class="text-link" href="#/stats">Progreso</a>
      </div>
      <div class="area-table">
        <div class="area-row area-head"><span>Área</span><span>Total</span><span>Vistas</span><span>Precisión</span></div>
        ${areas.map((area) => `
          <a class="area-row" href="#/practice?area=${area.id}">
            <span class="area-name">${escapeHtml(area.name)}</span>
            <span>${area.total}</span>
            <span>${area.seen}/${area.total}</span>
            <span class="${accuracyClass(area.accuracy)}">${area.accuracy === null ? '—' : formatPercent(area.accuracy)}</span>
          </a>`).join('')}
      </div>
    </section>

    ${recent.length ? `
      <section class="work-block">
        <div class="block-head"><h2>Últimas sesiones</h2><a class="text-link" href="#/stats">Historial</a></div>
        <div class="history-list">${recent.map(renderHistoryRow).join('')}</div>
      </section>` : ''}
  `;
}

function renderHistoryRow(entry) {
  const pct = entry.total > 0 ? Math.round((entry.correct / entry.total) * 100) : 0;
  return `
    <div class="history-row">
      <span class="history-icon mode-${entry.mode}">${icon(MODE_ICONS[entry.mode] || 'practice')}</span>
      <span class="history-main">
        <strong>${modeLabel(entry.mode)} · ${entry.correct}/${entry.total}</strong>
        <small>${escapeHtml(entry.subjectLabel || 'Todas las materias')}</small>
      </span>
      <span class="history-score ${pct >= 80 ? 'is-good' : pct < 60 ? 'is-bad' : ''}">${pct}%</span>
      <time>${escapeHtml(formatShortDate(entry.date))}</time>
    </div>`;
}

/* ------------------------------------------------------------------ */
/* Preguntas y respuestas                                             */
/* ------------------------------------------------------------------ */

function browseSubjectOptions(selected) {
  const groups = db.meta.areas.map((area) => {
    const subjects = db.meta.subjects.filter((subject) => subject.area === area.id);
    return `
      <optgroup label="${escapeHtml(area.name)}">
        <option value="area:${area.id}" ${selected === `area:${area.id}` ? 'selected' : ''}>Todo el área · ${area.count}</option>
        ${subjects.map((subject) => `
          <option value="subject:${subject.id}" ${selected === `subject:${subject.id}` ? 'selected' : ''}>${escapeHtml(subject.name)} · ${subject.count}</option>`).join('')}
      </optgroup>`;
  }).join('');
  return `
    <select id="questions-subject" aria-label="Filtrar por materia">
      <option value="all" ${selected === 'all' ? 'selected' : ''}>Todas las materias · ${db.meta.total}</option>
      ${groups}
    </select>`;
}

function renderQuestions(params) {
  const area = params.get('area');
  const subject = params.get('subject');
  if (area && db.meta.areas.some((item) => item.id === area)) {
    questionsSubject = `area:${area}`;
  } else if (subject && db.meta.subjects.some((item) => item.id === subject)) {
    questionsSubject = `subject:${subject}`;
  }

  app.innerHTML = `
    <div class="browse-view">
      <a class="back-link" href="#/home">${icon('arrowLeft')} Inicio</a>
      <header class="page-head">
        <p class="kicker">Banco de preguntas</p>
        <h1>Preguntas y respuestas</h1>
        <p>Enunciado y respuesta correcta. Sin opciones.</p>
      </header>

      <section class="browse-controls">
        <div class="search-box">
          ${icon('search')}
          <input
            id="questions-search"
            type="search"
            value="${escapeHtml(questionsQuery)}"
            placeholder="Buscar pregunta o respuesta…"
            aria-label="Buscar pregunta o respuesta"
            autocomplete="off"
            spellcheck="false">
          <button class="search-clear" type="button" data-action="clear-questions-search" aria-label="Limpiar búsqueda" ${questionsQuery ? '' : 'hidden'}>${icon('x')}</button>
        </div>
        <div class="browse-filter">${browseSubjectOptions(questionsSubject)}</div>
        <div class="filter-chips" id="questions-filters" role="group" aria-label="Filtrar por estado"></div>
        <p class="browse-count" id="questions-count" aria-live="polite"></p>
      </section>

      <div id="questions-results" class="browse-results"></div>
    </div>`;

  renderQuestionResults();
}

function renderBrowseItem(q, query = '') {
  const answer = q.options[q.answer];
  const caseData = q.caseId ? db.cases.find((item) => item.id === q.caseId) : null;
  const tags = [
    caseData ? `Caso · ${caseData.title}${q.casePart ? ` · parte ${q.casePart}` : ''}` : '',
    q.topic || '',
  ].filter(Boolean);

  return `
    <article class="browse-item">
      <span class="browse-num">${String(q.number).padStart(3, '0')}</span>
      <div class="browse-item-body">
        <p class="browse-question">${highlightText(q.question, query)}</p>
        <p class="browse-answer">
          <span class="browse-answer-label">${icon('check')} Correcta</span>
          <span>${highlightText(answer, query)}</span>
        </p>
        ${tags.length ? `<div class="browse-tags">${tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join('')}</div>` : ''}
      </div>
    </article>`;
}

function clearQuestionsSearch() {
  questionsQuery = '';
  const input = document.getElementById('questions-search');
  if (input) {
    input.value = '';
    input.focus();
  }
  const clear = document.querySelector('[data-action="clear-questions-search"]');
  if (clear) clear.hidden = true;
  renderQuestionResults();
}

function resetQuestionFilters() {
  questionsQuery = '';
  questionsSubject = 'all';
  questionsFilter = 'all';
  renderQuestions(new URLSearchParams());
}

function renderQuestionResults() {
  if (routePath !== '/questions') return;
  const container = document.getElementById('questions-results');
  const count = document.getElementById('questions-count');
  if (!container) return;

  const base = questionsForSelection(db, questionsSubject);
  const counts = { all: base.length, new: 0, seen: 0, failed: 0 };
  for (const question of base) {
    const progress = state.progress[question.id];
    if (!progress || progress.seen === 0) counts.new += 1;
    if (progress && progress.seen > 0) counts.seen += 1;
    if (progress && progress.wrong > 0) counts.failed += 1;
  }
  if (!QUESTION_FILTERS.some((filter) => filter.id === questionsFilter)) {
    questionsFilter = 'all';
  }

  const filters = document.getElementById('questions-filters');
  if (filters) {
    filters.innerHTML = QUESTION_FILTERS.map((filter) => `
      <button
        class="filter-chip ${questionsFilter === filter.id ? 'is-active' : ''}"
        type="button"
        data-action="set-question-filter"
        data-filter="${filter.id}"
        aria-pressed="${questionsFilter === filter.id}">
        ${filter.label}<span>${counts[filter.id]}</span>
      </button>`).join('');
  }

  const byStatus = base.filter((question) => {
    const progress = state.progress[question.id];
    if (questionsFilter === 'new') return !progress || progress.seen === 0;
    if (questionsFilter === 'seen') return Boolean(progress && progress.seen > 0);
    if (questionsFilter === 'failed') return Boolean(progress && progress.wrong > 0);
    return true;
  });

  const filtered = byStatus.filter((q) => {
    const caseData = q.caseId ? db.cases.find((item) => item.id === q.caseId) : null;
    const areaName = db.meta.areas.find((item) => item.id === q.area)?.name || '';
    const haystack = [
      q.question,
      q.options[q.answer],
      q.subjectName,
      areaName,
      q.topic || '',
      caseData ? caseData.title : '',
      q.casePart ? `parte ${q.casePart}` : '',
      String(q.number),
    ].join(' ');
    return matchesSearch(haystack, questionsQuery);
  });

  if (count) {
    count.textContent = questionsQuery.trim() || questionsFilter !== 'all'
      ? `${filtered.length} de ${base.length} preguntas`
      : `${filtered.length} preguntas`;
  }

  if (!filtered.length) {
    const message = questionsQuery.trim()
      ? `No hay preguntas que coincidan con «${escapeHtml(questionsQuery.trim())}».`
      : questionsFilter === 'failed'
        ? 'No hay preguntas falladas en esta selección.'
        : questionsFilter === 'new'
          ? 'No hay preguntas sin ver en esta selección.'
          : 'No hay preguntas en este filtro.';
    container.innerHTML = `
      <div class="browse-empty">
        <span class="browse-empty-icon">${icon('search')}</span>
        <strong>Sin resultados</strong>
        <p>${message}</p>
        <button class="btn small" type="button" data-action="reset-questions-filters">Limpiar filtros</button>
      </div>`;
    return;
  }

  const groups = db.meta.subjects
    .map((subject) => ({
      subject,
      items: filtered.filter((q) => q.subject === subject.id),
    }))
    .filter((group) => group.items.length > 0);

  container.innerHTML = groups.map(({ subject, items }) => `
    <section class="browse-group">
      <div class="browse-subject">
        <h2>${escapeHtml(subject.name)}</h2>
        <span>${items.length}</span>
      </div>
      <div class="browse-group-list">
        ${items.map((q) => renderBrowseItem(q, questionsQuery)).join('')}
      </div>
    </section>`).join('');
}

/* ------------------------------------------------------------------ */
/* Configuración de práctica y examen                                  */
/* ------------------------------------------------------------------ */

function subjectSelect(selected) {
  const groups = db.meta.areas.map((area) => {
    const subjects = db.meta.subjects.filter((subject) => subject.area === area.id);
    return `
      <optgroup label="${escapeHtml(area.name)}">
        <option value="area:${area.id}" ${selected === `area:${area.id}` ? 'selected' : ''}>Todo el área · ${area.count} preguntas</option>
        ${subjects.map((subject) => `
          <option value="subject:${subject.id}" ${selected === `subject:${subject.id}` ? 'selected' : ''}>${escapeHtml(subject.name)} · ${subject.count}</option>`).join('')}
      </optgroup>`;
  }).join('');
  return `
    <select name="subject" data-subject-select aria-label="Materia">
      <option value="all" ${selected === 'all' ? 'selected' : ''}>Todo el banco · ${db.meta.total} preguntas</option>
      ${groups}
    </select>`;
}

function countOptions(available, mode) {
  if (available <= 0) return '<option value="0">Sin preguntas</option>';
  if (mode === 'exam') {
    const candidates = [10, 20, 30, 40, 50, 60, 70].filter((n) => n < available);
    if (available <= 70) candidates.push(available);
    const preferred = Math.min(40, available);
    return [...new Set(candidates)].map((n) => {
      const value = n === available ? 'all' : String(n);
      const label = n === available
        ? (available <= 10 ? `Todas (${n})` : `${n} preguntas`)
        : `${n} preguntas`;
      return `<option value="${value}" ${n === preferred ? 'selected' : ''}>${label}</option>`;
    }).join('');
  }
  const candidates = [10, 20, 40].filter((n) => n < available);
  candidates.push(available);
  const preferred = Math.min(10, available);
  return [...new Set(candidates)].map((n) => {
    const value = n === available ? 'all' : String(n);
    const label = n === available ? `Todas (${n})` : `${n} preguntas`;
    return `<option value="${value}" ${n === preferred ? 'selected' : ''}>${label}</option>`;
  }).join('');
}

function setupSelection(params) {
  const area = params.get('area');
  const subject = params.get('subject');
  if (area && db.meta.areas.some((item) => item.id === area)) return `area:${area}`;
  if (subject && db.meta.subjects.some((item) => item.id === subject)) return `subject:${subject}`;
  return 'all';
}

function focusSelect() {
  return `
    <select name="focus" data-focus-select aria-label="Enfoque">
      <option value="all" selected>Todo el banco</option>
      <option value="weak">Reforzar debilidades</option>
    </select>`;
}

function getWeaknessQuestions(selection = 'all') {
  const base = questionsForSelection(db, selection);
  const failed = [];
  const lowSeen = [];
  const unseen = [];
  base.forEach((question) => {
    const progress = state.progress[question.id];
    const seen = progress?.seen || 0;
    const wrong = progress?.wrong || 0;
    const lapses = progress?.lapses || 0;
    const last = progress?.last || 0;
    if (wrong > 0) failed.push({ question, wrong, lapses, last });
    else if (seen > 0 && seen <= 2) lowSeen.push({ question, seen, last });
    else if (seen === 0) unseen.push({ question });
  });
  failed.sort((a, b) => b.wrong - a.wrong || b.lapses - a.lapses || a.last - b.last);
  lowSeen.sort((a, b) => a.seen - b.seen || a.last - b.last);
  return [...failed, ...lowSeen, ...shuffle(unseen)].map((entry) => entry.question);
}

function getSelectionPool(selection, focus) {
  return focus === 'weak' ? getWeaknessQuestions(selection) : questionsForSelection(db, selection);
}

function availableLabel(available, focus) {
  if (focus === 'weak') {
    return available > 0
      ? `${available} preguntas para reforzar debilidades`
      : 'No hay preguntas para reforzar en esta selección.';
  }
  return `${available} preguntas disponibles`;
}

function renderPracticeSetup(params) {
  const selected = setupSelection(params);
  const available = questionsForSelection(db, selected).length;
  app.innerHTML = `
    <a class="back-link" href="#/home">${icon('arrowLeft')} Inicio</a>
    <header class="page-head">
      <p class="kicker">Práctica libre</p>
      <h1>Elige qué repasar</h1>
      <p>Corrección inmediata. Opciones barajadas salvo que las desactives.</p>
    </header>
    <form class="panel form" id="practice-form" data-mode="practice">
      <label class="field"><span>Materia</span>${subjectSelect(selected)}</label>
      <label class="field"><span>Enfoque</span>${focusSelect()}</label>
      <p class="hint" data-focus-hint hidden>Incluye preguntas sin ver, vistas 1 o 2 veces y falladas; prioriza las falladas.</p>
      <div class="field-row">
        <label class="field"><span>Cantidad</span><select name="count" id="practice-count">${countOptions(available, 'practice')}</select></label>
        <label class="check-field"><input type="checkbox" name="shuffle" ${state.settings.shuffleOptions ? 'checked' : ''}><span>Barajar opciones</span></label>
      </div>
      <p class="hint" data-available>${available} preguntas disponibles</p>
      <div class="notice">${icon('info')} Cada respuesta actualiza tu repaso espaciado.</div>
      <button class="btn primary block" type="submit" ${available === 0 ? 'disabled' : ''}>${icon('play')} Empezar práctica</button>
    </form>`;
}

function timedReviewSummary() {
  const pool = getTimedReviewPool();
  const count = Math.min(timedQuestionCount(timedReviewMinutes), pool.length);
  return `${count} preguntas · ~${timedReviewMinutes} min · ${pool.length} disponibles`;
}

function renderTimedReview() {
  const pool = getTimedReviewPool();
  if (!pool.length) {
    app.innerHTML = `
      <a class="back-link" href="#/home">${icon('arrowLeft')} Inicio</a>
      <div class="browse-empty">
        <strong>No hay preguntas disponibles</strong>
        <a class="btn small" href="#/home">Volver</a>
      </div>`;
    return;
  }
  const minutes = [5, 10, 15, 20];
  app.innerHTML = `
    <a class="back-link" href="#/home">${icon('arrowLeft')} Inicio</a>
    <header class="page-head">
      <p class="kicker">Repaso</p>
      <h1>Repaso por tiempo</h1>
      <p>Prioriza las preguntas sin ver y después las que solo has visto una o dos veces.</p>
    </header>
    <section class="panel">
      <p class="kicker">Duración</p>
      <div class="time-options">
        ${minutes.map((value) => `
          <button class="time-option ${timedReviewMinutes === value ? 'is-active' : ''}" type="button" data-action="set-timed-minutes" data-minutes="${value}">
            <strong>${value}</strong><span>min</span>
          </button>`).join('')}
      </div>
      <p class="hint" id="timed-summary">${escapeHtml(timedReviewSummary())}</p>
      <div class="notice">${icon('info')} Corrección inmediata. La duración es estimada y puedes salir cuando quieras.</div>
      <button class="btn primary block" type="button" data-action="start-timed-review">Empezar repaso</button>
    </section>`;
}

function setTimedMinutes(minutes) {
  if (![5, 10, 15, 20].includes(minutes)) return;
  timedReviewMinutes = minutes;
  document.querySelectorAll('[data-action="set-timed-minutes"]').forEach((button) => {
    button.classList.toggle('is-active', Number(button.dataset.minutes) === minutes);
  });
  const summary = document.getElementById('timed-summary');
  if (summary) summary.textContent = timedReviewSummary();
}

function startTimedReview() {
  const pool = getTimedReviewPool();
  if (!pool.length) {
    toast('No hay preguntas para repasar.');
    return;
  }
  const count = Math.min(timedQuestionCount(timedReviewMinutes), pool.length);
  startSession({
    mode: 'practice',
    pool: pool.slice(0, count),
    count,
    shuffleOptions: state.settings.shuffleOptions,
    subjectLabel: `Repaso ${timedReviewMinutes} min`,
  });
}

function renderExamSetup(params) {
  const selected = setupSelection(params);
  const available = questionsForSelection(db, selected).length;
  app.innerHTML = `
    <a class="back-link" href="#/home">${icon('arrowLeft')} Inicio</a>
    <header class="page-head">
      <p class="kicker">Simulacro</p>
      <h1>Configura el simulacro</h1>
      <p>Sin pistas ni corrección hasta el final. Puedes moverte entre preguntas y marcarlas.</p>
    </header>
    <form class="panel form" id="exam-form" data-mode="exam">
      <label class="field"><span>Materia</span>${subjectSelect(selected)}</label>
      <label class="field"><span>Enfoque</span>${focusSelect()}</label>
      <p class="hint" data-focus-hint hidden>Incluye preguntas sin ver, vistas 1 o 2 veces y falladas; prioriza las falladas.</p>
      <div class="field-row">
        <label class="field"><span>Cantidad</span><select name="count" id="exam-count">${countOptions(available, 'exam')}</select></label>
        <label class="field"><span>Tiempo</span>
          <select name="minutes" aria-label="Tiempo del examen">
            <option value="15">15 minutos</option>
            <option value="30">30 minutos</option>
            <option value="45">45 minutos</option>
            <option value="60" selected>60 minutos</option>
            <option value="90">90 minutos</option>
          </select>
        </label>
      </div>
      <label class="check-field"><input type="checkbox" name="shuffle" ${state.settings.shuffleOptions ? 'checked' : ''}><span>Barajar opciones</span></label>
      <p class="hint" data-available>${available} preguntas disponibles</p>
      <div class="notice">${icon('clock')} El examen se entrega solo al terminar el tiempo.</div>
      <button class="btn primary block" type="submit" ${available === 0 ? 'disabled' : ''}>${icon('exam')} Comenzar examen</button>
    </form>`;
}

function refreshCountOptions(form) {
  const mode = form.dataset.mode || 'practice';
  const selection = form.elements.subject.value;
  const focus = form.elements.focus?.value === 'weak' ? 'weak' : 'all';
  const available = getSelectionPool(selection, focus).length;
  const count = form.elements.count;
  count.innerHTML = countOptions(available, mode);
  const hint = form.querySelector('[data-available]');
  if (hint) hint.textContent = availableLabel(available, focus);
  const focusHint = form.querySelector('[data-focus-hint]');
  if (focusHint) focusHint.hidden = focus !== 'weak';
  const submit = form.querySelector('button[type="submit"]');
  if (submit) submit.disabled = available === 0;
}

function startPracticeFromForm(form) {
  const data = new FormData(form);
  const selection = String(data.get('subject') || 'all');
  const focus = data.get('focus') === 'weak' ? 'weak' : 'all';
  const fullPool = getSelectionPool(selection, focus);
  const count = data.get('count') === 'all'
    ? fullPool.length
    : Math.min(Number(data.get('count')), fullPool.length);
  const pool = focus === 'weak' ? fullPool.slice(0, count) : fullPool;
  const shuffleOptions = form.elements.shuffle.checked;
  state.settings.shuffleOptions = shuffleOptions;
  saveState(state);
  const selectionLabel = subjectSelectionLabel(selection, db);
  startSession({
    mode: 'practice',
    pool,
    count,
    shuffleOptions,
    subjectLabel: focus === 'weak'
      ? `Reforzar debilidades · ${selectionLabel}`
      : selectionLabel,
  });
}

function startExamFromForm(form) {
  const data = new FormData(form);
  const selection = String(data.get('subject') || 'all');
  const focus = data.get('focus') === 'weak' ? 'weak' : 'all';
  const fullPool = getSelectionPool(selection, focus);
  const count = data.get('count') === 'all'
    ? fullPool.length
    : Math.min(Number(data.get('count')), fullPool.length);
  const pool = focus === 'weak' ? fullPool.slice(0, count) : fullPool;
  const minutes = Math.max(1, Number(data.get('minutes')) || 60);
  const shuffleOptions = form.elements.shuffle.checked;
  state.settings.shuffleOptions = shuffleOptions;
  saveState(state);
  const selectionLabel = subjectSelectionLabel(selection, db);
  startSession({
    mode: 'exam',
    pool,
    count,
    minutes,
    shuffleOptions,
    subjectLabel: focus === 'weak'
      ? `Reforzar debilidades · ${selectionLabel}`
      : selectionLabel,
  });
}

/* ------------------------------------------------------------------ */
/* Sesión                                                              */
/* ------------------------------------------------------------------ */

function makeItem(question, shuffleOptions, kind = null) {
  const order = shuffleOptions ? shuffle([0, 1, 2, 3]) : [0, 1, 2, 3];
  return {
    question,
    kind,
    options: order.map((original) => ({ text: question.options[original], original })),
    correct: order.indexOf(question.answer),
  };
}

function startSession({
  mode,
  pool,
  count,
  minutes = null,
  shuffleOptions = true,
  srsQueue = null,
  subjectLabel = 'Todas las materias',
}) {
  let items;
  if (mode === 'srs' && srsQueue) {
    items = srsQueue.map((entry) => makeItem(entry.question, shuffleOptions, entry.kind));
  } else {
    const selected = shuffle(pool).slice(0, Math.max(0, count));
    items = selected.map((question) => makeItem(question, shuffleOptions));
  }
  if (!items.length) {
    toast('No hay preguntas para esa selección.', 'error');
    return;
  }
  stopTimer();
  const now = Date.now();
  session = {
    mode,
    items,
    answers: Array(items.length).fill(null),
    flags: new Set(),
    index: 0,
    startedAt: now,
    endAt: mode === 'exam' && minutes ? now + minutes * 60_000 : null,
    minutes,
    finished: false,
    scheduled: new Set(),
    caseOpen: false,
    mapOpen: false,
    subjectLabel,
    layout: mode === 'exam' ? state.settings.examLayout : null,
  };
  reviewFilter = 'all';
  go('#/session');
}

function startFailedReview() {
  const failed = getFailedQuestions();
  if (!failed.length) {
    toast('Aún no tienes preguntas falladas.');
    return;
  }
  const limit = 20;
  const selected = failed.slice(0, limit);
  startSession({
    mode: 'practice',
    pool: selected,
    count: selected.length,
    shuffleOptions: state.settings.shuffleOptions,
    subjectLabel: selected.length < failed.length
      ? `Falladas · ${selected.length} de ${failed.length}`
      : 'Falladas',
  });
  if (failed.length > limit) {
    toast(`Sesión con las ${limit} falladas más urgentes.`);
  }
}

function startSrs(ahead = false) {
  const plan = getExamPlan(db, state);
  if (ahead) {
    const queue = buildSrsQueue(db, state, { newLimit: 0, dueLimit: 20 });
    if (queue.length) {
      startSession({
        mode: 'srs',
        srsQueue: queue,
        shuffleOptions: state.settings.shuffleOptions,
        subjectLabel: 'Repaso extra',
      });
      return;
    }
    const random = shuffle(db.questions).slice(0, Math.min(10, db.questions.length));
    startSession({
      mode: 'srs',
      srsQueue: random.map((question) => ({ question, kind: 'ahead' })),
      shuffleOptions: state.settings.shuffleOptions,
      subjectLabel: 'Repaso extra',
    });
    return;
  }

  const reviewDone = Math.max(0, plan.answeredToday - plan.newToday);
  const remainingNew = Math.max(0, plan.newTarget - plan.newToday);
  const remainingReview = Math.max(0, plan.reviewTarget - reviewDone);
  const queue = buildSrsQueue(db, state, {
    newLimit: remainingNew,
    dueLimit: remainingReview,
  });
  if (!queue.length) {
    toast('No hay preguntas pendientes para hoy.');
    return;
  }
  startSession({
    mode: 'srs',
    srsQueue: queue,
    shuffleOptions: state.settings.shuffleOptions,
    subjectLabel: 'Plan de hoy',
  });
}

function currentItem() {
  return session ? session.items[session.index] : null;
}

function renderQuiz() {
  if (!session) {
    go('#/home');
    return;
  }
  if (session.mode === 'exam' && session.layout === 'moodle') {
    renderMoodleQuiz();
    return;
  }
  const item = currentItem();
  const q = item.question;
  const chosen = session.answers[session.index];
  const caseData = q.caseId ? db.cases.find((c) => c.id === q.caseId) : null;
  const caseTotal = q.caseId ? questionsForCase(q.caseId).length : 0;
  const isExam = session.mode === 'exam';
  const nextLabel = session.index === session.items.length - 1
    ? (isExam ? 'Entregar' : 'Ver resultados')
    : 'Siguiente';
  const progress = Math.round(((session.index + 1) / session.items.length) * 100);

  app.innerHTML = `
    <div class="quiz">
      <header class="quiz-top">
        <button class="icon-btn" data-action="quit-session" aria-label="Salir de la sesión">${icon('x')}</button>
        <div class="quiz-center">
          <span class="mode-pill mode-${session.mode}">${modeLabel(session.mode)}</span>
          <span class="quiz-count">${session.index + 1} / ${session.items.length}</span>
        </div>
        <div class="quiz-tools">
          ${isExam ? `<button class="icon-btn" data-action="toggle-map" aria-label="Mapa de preguntas">${icon('grid')}</button>` : ''}
          <button class="icon-btn flag-btn ${session.flags.has(session.index) ? 'is-active' : ''}" data-action="toggle-flag" aria-label="Marcar pregunta" aria-pressed="${session.flags.has(session.index)}">${icon('flag')}</button>
        </div>
      </header>
      <div class="progress-track"><span style="width:${progress}%"></span></div>
      <div class="quiz-body">
        <div class="q-meta">
          <span class="subject-pill">${escapeHtml(q.subjectName)}</span>
          ${q.casePart ? `<span class="part-pill">Parte ${q.casePart} de ${caseTotal}</span>` : ''}
          ${session.mode === 'srs' ? `<span class="kind-pill kind-${item.kind || 'due'}">${item.kind === 'new' ? 'Nueva' : item.kind === 'ahead' ? 'Adelanto' : 'Repaso'}</span>` : ''}
        </div>
        ${caseData ? `
          <details class="case-box" id="case-details" ${session.caseOpen ? 'open' : ''}>
            <summary>
              <span class="case-icon">${icon('book')}</span>
              <span class="case-summary"><strong>Caso de estudio</strong><small>${escapeHtml(caseData.title)}</small></span>
              ${icon('chevronRight', 'case-chevron')}
            </summary>
            <div class="case-text">${escapeHtml(caseData.text)}</div>
          </details>` : ''}
        ${q.topic ? `<p class="topic-label">${escapeHtml(q.topic)}</p>` : ''}
        <h1 class="q-text">${escapeHtml(q.question)}</h1>
        <div class="options" id="options" role="radiogroup" aria-label="Alternativas">
          ${item.options.map((option, index) => `
            <button class="option" data-action="select-option" data-index="${index}" role="radio" aria-checked="false">
              <span class="option-letter">${'ABCD'[index]}</span>
              <span class="option-text">${escapeHtml(option.text)}</span>
              <span class="option-state"></span>
            </button>`).join('')}
        </div>
        <div class="feedback" id="feedback" role="status" aria-live="polite" hidden></div>
      </div>
      <footer class="quiz-footer">
        <button class="btn ghost" data-action="prev-question" ${session.index === 0 ? 'disabled' : ''}>${icon('arrowLeft')} <span class="footer-label">Anterior</span></button>
        <div class="footer-center">
          ${isExam ? `<span class="timer" id="timer">${formatTimer((session.endAt || Date.now()) - Date.now())}</span>` : `<span class="footer-hint">${session.answers[session.index] == null ? 'Elige una respuesta' : 'Respuesta guardada'}</span>`}
        </div>
        <button class="btn primary" data-action="next-question" ${!isExam && chosen == null ? 'disabled' : ''}>${nextLabel} ${icon('arrowRight')}</button>
      </footer>
      ${isExam ? mapOverlay() : ''}
    </div>`;

  paintAnswerState();
  ensureTimer();
}

function renderMoodleQuiz() {
  const item = currentItem();
  const q = item.question;
  const chosen = session.answers[session.index];
  const caseData = q.caseId ? db.cases.find((c) => c.id === q.caseId) : null;
  const caseTotal = q.caseId ? questionsForCase(q.caseId).length : 0;
  const total = session.items.length;
  const answered = session.answers.filter((answer) => answer != null).length;
  const flagged = session.flags.has(session.index);
  const nextLabel = session.index === total - 1 ? 'Entregar' : 'Siguiente';
  const progress = Math.round(((session.index + 1) / total) * 100);

  app.innerHTML = `
    <div class="quiz quiz-moodle${session.mapOpen ? ' moodle-map-open' : ''}">
      <header class="quiz-top moodle-top">
        <button class="icon-btn" data-action="quit-session" aria-label="Salir del examen">${icon('x')}</button>
        <div class="quiz-center">
          <span class="mode-pill mode-exam">Simulacro</span>
          <span class="quiz-count">${session.index + 1} / ${total}</span>
        </div>
        <div class="quiz-tools">
          <span class="timer" id="timer" data-timer>${formatTimer((session.endAt || Date.now()) - Date.now())}</span>
          <button class="icon-btn moodle-nav-toggle" data-action="toggle-map" aria-label="Navegación del examen" aria-expanded="${session.mapOpen}">${icon('grid')}</button>
        </div>
      </header>
      <div class="progress-track"><span style="width:${progress}%"></span></div>
      <div class="moodle-layout">
        <main class="moodle-main">
          <section class="moodle-question-card" aria-label="Pregunta ${session.index + 1}">
            <div class="moodle-qmeta">
              <div class="moodle-qmeta-top">
                <p class="moodle-qnum">Pregunta ${session.index + 1}</p>
                <p class="moodle-state ${chosen == null ? 'is-unanswered' : 'is-answered'}">${chosen == null ? 'Sin responder aún' : 'Respondida'}</p>
              </div>
              <div class="moodle-grade">
                <span>Puntúa como</span>
                <strong>1,00</strong>
              </div>
              <div class="moodle-flag-slot">
                <button class="flag-btn moodle-flag-link ${flagged ? 'is-active' : ''}" data-action="toggle-flag" aria-label="Marcar pregunta" aria-pressed="${flagged}">${icon('flag')} <span>Marcar pregunta</span></button>
                ${flagged ? '<span class="moodle-flag-note">Marcada</span>' : ''}
              </div>
            </div>
            <div class="moodle-qcontent">
              <p class="moodle-eyebrow">${escapeHtml(q.subjectName)}</p>
              ${caseData ? `
                <details class="case-box" id="case-details" ${session.caseOpen ? 'open' : ''}>
                  <summary>
                    <span class="case-icon">${icon('book')}</span>
                    <span class="case-summary"><strong>Caso de estudio</strong><small>${escapeHtml(caseData.title)}</small></span>
                    ${icon('chevronRight', 'case-chevron')}
                  </summary>
                  <div class="case-text">${escapeHtml(caseData.text)}</div>
                </details>` : ''}
              ${q.casePart ? `<p class="moodle-instruction moodle-part">Parte ${q.casePart} de ${caseTotal}</p>` : q.topic ? `<p class="topic-label">${escapeHtml(q.topic)}</p>` : ''}
              <h1 class="q-text">${escapeHtml(q.question)}</h1>
              <p class="moodle-instruction">Seleccione una:</p>
              <div class="options moodle-options" id="options" role="radiogroup" aria-label="Alternativas">
                ${item.options.map((option, index) => `
                  <button class="option moodle-option" data-action="select-option" data-index="${index}" role="radio" aria-checked="${chosen === index}">
                    <span class="moodle-radio" aria-hidden="true"></span>
                    <span class="option-letter">${'ABCD'[index]}</span>
                    <span class="option-text">${escapeHtml(option.text)}</span>
                    <span class="option-state"></span>
                  </button>`).join('')}
              </div>
              <div class="feedback" id="feedback" role="status" aria-live="polite" hidden></div>
            </div>
          </section>
        </main>
        <aside class="moodle-side" id="moodle-side" aria-label="Navegación del cuestionario">
          <div class="moodle-side-head">
            <div><strong>Navegación por el cuestionario</strong><small class="map-subtitle">${answered} de ${total} respondidas</small></div>
            <button class="icon-btn moodle-side-close" data-action="close-map" aria-label="Cerrar navegación">${icon('x')}</button>
          </div>
          <div class="map-legend"><span><i class="legend-dot answered"></i>Respondida</span><span><i class="legend-dot flagged"></i>Marcada</span><span><i class="legend-dot current"></i>Actual</span></div>
          <div class="map-grid moodle-grid">${mapCells()}</div>
          <div class="moodle-side-time">
            <span>Tiempo restante</span>
            <strong class="timer" data-timer>${formatTimer((session.endAt || Date.now()) - Date.now())}</strong>
          </div>
          <div class="moodle-side-foot">
            <p class="moodle-side-count">${answered} de ${total} respondidas</p>
            <button class="btn primary block" data-action="submit-exam">Terminar intento</button>
          </div>
        </aside>
      </div>
      <div class="moodle-backdrop" data-action="close-map" ${session.mapOpen ? '' : 'hidden'}></div>
      <footer class="quiz-footer moodle-footer">
        <button class="btn ghost" data-action="prev-question" ${session.index === 0 ? 'disabled' : ''}>${icon('arrowLeft')} <span class="footer-label">Anterior</span></button>
        <span class="footer-hint">${answered} de ${total} respondidas</span>
        <button class="btn primary" data-action="next-question">${nextLabel} ${icon('arrowRight')}</button>
      </footer>
    </div>`;

  paintAnswerState();
  ensureTimer();
}

function mapOverlay() {
  return `
    <div class="map-overlay" id="map-overlay" ${session.mapOpen ? '' : 'hidden'}>
      <div class="map-panel">
        <div class="map-head">
          <div><strong>Mapa del examen</strong><small class="map-subtitle">${session.answers.filter((a) => a != null).length} de ${session.items.length} respondidas</small></div>
          <button class="icon-btn" data-action="close-map" aria-label="Cerrar mapa">${icon('x')}</button>
        </div>
        <div class="map-legend"><span><i class="legend-dot answered"></i>Respondida</span><span><i class="legend-dot flagged"></i>Marcada</span><span><i class="legend-dot current"></i>Actual</span></div>
        <div class="map-grid">${mapCells()}</div>
        <button class="btn primary block" data-action="submit-exam">Entregar examen</button>
      </div>
    </div>`;
}

function mapCells() {
  return session.items.map((item, index) => {
    const classes = ['map-cell'];
    if (session.answers[index] != null) classes.push('is-answered');
    if (session.flags.has(index)) classes.push('is-flagged');
    if (index === session.index) classes.push('is-current');
    const label = `Pregunta ${index + 1}${session.answers[index] != null ? ', respondida' : ', sin responder'}${session.flags.has(index) ? ', marcada' : ''}`;
    return `<button class="${classes.join(' ')}" data-action="jump-question" data-index="${index}" aria-label="${label}">${index + 1}</button>`;
  }).join('');
}

function refreshMap() {
  if (!session) return;
  const answered = session.answers.filter((answer) => answer != null).length;
  const summary = `${answered} de ${session.items.length} respondidas`;
  document.querySelectorAll('#map-overlay .map-grid, .quiz-moodle .map-grid').forEach((grid) => {
    grid.innerHTML = mapCells();
  });
  document.querySelectorAll('#map-overlay .map-subtitle, .quiz-moodle .map-subtitle, .quiz-moodle .moodle-side-count').forEach((el) => {
    el.textContent = summary;
  });
}

function paintAnswerState() {
  const item = currentItem();
  if (!item) return;
  const chosen = session.answers[session.index];
  const isExam = session.mode === 'exam';
  const buttons = document.querySelectorAll('#options .option');

  buttons.forEach((button, index) => {
    button.classList.remove('is-selected', 'is-correct', 'is-wrong', 'is-muted');
    const stateEl = button.querySelector('.option-state');
    if (stateEl) stateEl.innerHTML = '';
    button.setAttribute('aria-checked', chosen === index ? 'true' : 'false');
    if (isExam) {
      button.disabled = false;
      if (chosen === index) button.classList.add('is-selected');
      return;
    }
    button.disabled = chosen != null;
    if (chosen == null) return;
    if (index === item.correct) {
      button.classList.add('is-correct');
      if (stateEl) stateEl.innerHTML = icon('check');
    } else if (index === chosen) {
      button.classList.add('is-wrong');
      if (stateEl) stateEl.innerHTML = icon('x');
    } else {
      button.classList.add('is-muted');
    }
  });

  const moodleState = document.querySelector('.moodle-state');
  if (moodleState) {
    const answered = chosen != null;
    moodleState.textContent = answered ? 'Respondida' : 'Sin responder aún';
    moodleState.classList.toggle('is-answered', answered);
    moodleState.classList.toggle('is-unanswered', !answered);
  }

  const feedback = document.getElementById('feedback');
  if (feedback) {
    if (!isExam && chosen != null) {
      const progress = state.progress[item.question.id];
      const ok = chosen === item.correct;
      feedback.hidden = false;
      feedback.className = `feedback ${ok ? 'is-correct' : 'is-wrong'}`;
      feedback.innerHTML = `
        <div class="feedback-title">${icon(ok ? 'check' : 'x')} ${ok ? '¡Correcto!' : 'Incorrecto'}</div>
        <p>${ok
          ? `La verás ${nextReviewLabel(progress?.interval || 0)}.`
          : `La respuesta correcta es <strong>«${escapeHtml(item.options[item.correct].text)}»</strong>. Volverá ${nextReviewLabel(progress?.interval || 0)}.`}</p>`;
    } else {
      feedback.hidden = true;
      feedback.innerHTML = '';
    }
  }

  const next = document.querySelector('[data-action="next-question"]');
  if (next) next.disabled = !isExam && chosen == null;

  const hint = document.querySelector('.footer-hint');
  if (hint) hint.textContent = chosen == null ? 'Elige una respuesta' : 'Respuesta guardada';

  const flagButton = document.querySelector('.flag-btn');
  if (flagButton) {
    flagButton.classList.toggle('is-active', session.flags.has(session.index));
    flagButton.setAttribute('aria-pressed', String(session.flags.has(session.index)));
  }

  const flagSlot = document.querySelector('.moodle-flag-slot');
  if (flagSlot) {
    const note = flagSlot.querySelector('.moodle-flag-note');
    if (session.flags.has(session.index) && !note) {
      const badge = document.createElement('span');
      badge.className = 'moodle-flag-note';
      badge.textContent = 'Marcada';
      flagSlot.append(badge);
    } else if (!session.flags.has(session.index) && note) {
      note.remove();
    }
  }

  refreshMap();
}

function selectOption(index) {
  if (!session) return;
  if (session.mode !== 'exam' && session.answers[session.index] != null) return;
  const item = currentItem();
  if (!item) return;
  session.answers[session.index] = index;

  if (session.mode !== 'exam' && !session.scheduled.has(session.index)) {
    scheduleQuestion(item.question, index === item.correct);
    session.scheduled.add(session.index);
    saveState(state);
  }
  paintAnswerState();
}

function scheduleQuestion(question, correct, now = Date.now()) {
  const wasNew = !state.progress[question.id]?.seen;
  state.progress[question.id] = review(state.progress[question.id], correct, now);
  const key = localDateKey(new Date(now));
  state.days[key] = (state.days[key] || 0) + 1;
  if (wasNew) state.newDays[key] = (state.newDays[key] || 0) + 1;
}

function nextQuestion() {
  if (!session) return;
  const item = currentItem();
  if (session.mode !== 'exam' && session.answers[session.index] == null) return;
  if (session.index < session.items.length - 1) {
    session.index += 1;
    session.mapOpen = false;
    renderQuiz();
    window.scrollTo(0, 0);
  } else {
    requestFinish();
  }
}

function previousQuestion() {
  if (!session || session.index === 0) return;
  session.index -= 1;
  session.mapOpen = false;
  renderQuiz();
  window.scrollTo(0, 0);
}

function jumpQuestion(index) {
  if (!session) return;
  const target = Number(index);
  if (!Number.isInteger(target) || target < 0 || target >= session.items.length) return;
  session.index = target;
  session.mapOpen = false;
  renderQuiz();
  window.scrollTo(0, 0);
}

function toggleFlag() {
  if (!session) return;
  if (session.flags.has(session.index)) session.flags.delete(session.index);
  else session.flags.add(session.index);
  paintAnswerState();
}

function toggleMap(force) {
  if (!session || session.mode !== 'exam') return;
  session.mapOpen = typeof force === 'boolean' ? force : !session.mapOpen;
  const moodle = document.querySelector('.quiz-moodle');
  if (moodle) {
    moodle.classList.toggle('moodle-map-open', session.mapOpen);
    const backdrop = moodle.querySelector('.moodle-backdrop');
    if (backdrop) backdrop.hidden = !session.mapOpen;
    const toggle = moodle.querySelector('.moodle-nav-toggle');
    if (toggle) toggle.setAttribute('aria-expanded', String(session.mapOpen));
    if (session.mapOpen) refreshMap();
    return;
  }
  const overlay = document.getElementById('map-overlay');
  if (!overlay) return;
  overlay.hidden = !session.mapOpen;
  if (session.mapOpen) refreshMap();
}

function closeMap() {
  toggleMap(false);
}

function ensureTimer() {
  if (!session || session.mode !== 'exam' || timerInterval) return;
  timerInterval = window.setInterval(tickTimer, 500);
  tickTimer();
}

function tickTimer() {
  if (!session || session.mode !== 'exam' || !session.endAt) {
    stopTimer();
    return;
  }
  const remaining = session.endAt - Date.now();
  document.querySelectorAll('[data-timer]').forEach((el) => {
    el.textContent = formatTimer(remaining);
    el.classList.toggle('is-danger', remaining <= 60_000);
  });
  if (remaining <= 0) {
    stopTimer();
    requestFinish(true);
  }
}

function stopTimer() {
  if (timerInterval) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }
}

function disposeSession() {
  stopTimer();
  session = null;
  finishing = false;
  autoFinishPending = false;
}

async function requestFinish(auto = false) {
  if (!session || session.finished) return;
  if (finishing) {
    if (auto) autoFinishPending = true;
    return;
  }
  finishing = true;
  if (session.mode === 'exam' && !auto) {
    const unanswered = session.answers.filter((answer) => answer == null).length;
    const ok = await confirmDialog({
      title: 'Entregar examen',
      message: unanswered > 0
        ? `Quedan ${plural(unanswered, 'pregunta sin responder', 'preguntas sin responder')}. ¿Entregar de todas formas?`
        : '¿Revisaste todas tus respuestas? Esta acción cierra el intento.',
      confirmText: 'Entregar',
      cancelText: 'Seguir respondiendo',
    });
    if (!ok) {
      finishing = false;
      if (autoFinishPending) {
        autoFinishPending = false;
        finishSession();
      }
      return;
    }
  }
  finishSession();
}

function finishSession() {
  if (!session || session.finished) return;
  const current = session;
  const total = current.items.length;
  let correct = 0;

  current.items.forEach((item, index) => {
    const chosen = current.answers[index];
    if (chosen === item.correct) correct += 1;
    if (current.mode === 'exam' && chosen != null && !current.scheduled.has(index)) {
      scheduleQuestion(item.question, chosen === item.correct);
      current.scheduled.add(index);
    }
  });

  const durationSec = Math.max(1, Math.round((Date.now() - current.startedAt) / 1000));
  state.history.unshift({
    mode: current.mode,
    date: Date.now(),
    total,
    correct,
    durationSec,
    subjectLabel: current.subjectLabel,
  });
  state.history = state.history.slice(0, 80);
  saveState(state);

  lastResult = {
    mode: current.mode,
    subjectLabel: current.subjectLabel,
    items: current.items,
    answers: [...current.answers],
    total,
    correct,
    durationSec,
    startedAt: current.startedAt,
    finishedAt: Date.now(),
    flags: [...current.flags],
  };
  reviewFilter = 'all';
  stopTimer();
  session = null;
  finishing = false;
  autoFinishPending = false;
  go('#/results');
}

async function quitSession() {
  if (!session) return;
  const isExam = session.mode === 'exam';
  const answered = session.answers.filter((answer) => answer != null).length;
  const ok = await confirmDialog({
    title: isExam ? 'Salir del examen' : 'Salir de la sesión',
    message: isExam
      ? `Se perderá este intento${answered ? ` (${plural(answered, 'respuesta registrada', 'respuestas registradas')})` : ''}. ¿Salir?`
      : 'Las respuestas que ya diste quedaron guardadas en tu progreso.',
    confirmText: 'Salir',
    cancelText: 'Seguir',
    danger: isExam,
  });
  if (!ok) return;
  disposeSession();
  go('#/home');
}

/* ------------------------------------------------------------------ */
/* Resultados                                                          */
/* ------------------------------------------------------------------ */

function renderResults() {
  if (!lastResult) {
    go('#/home');
    return;
  }
  const r = lastResult;
  const pct = r.total > 0 ? Math.round((r.correct / r.total) * 100) : 0;
  const wrong = r.total - r.correct;
  const title = r.mode === 'exam'
    ? 'Simulacro completado'
    : r.mode === 'srs'
      ? 'Repaso completado'
      : 'Práctica completada';
  const groups = new Map();
  r.items.forEach((item, index) => {
    const name = item.question.subjectName;
    if (!groups.has(name)) groups.set(name, { total: 0, correct: 0 });
    const group = groups.get(name);
    group.total += 1;
    if (r.answers[index] === item.correct) group.correct += 1;
  });

  app.innerHTML = `
    <a class="back-link" href="#/home">${icon('arrowLeft')} Inicio</a>
    <section class="result-hero ${pct >= 60 ? 'is-good' : 'is-bad'}">
      <p class="kicker">Resultado · ${modeLabel(r.mode)}</p>
      <div class="score-ring" style="--score:${pct}">
        <div class="score-inner"><strong>${pct}%</strong><span>${r.correct} de ${r.total}</span></div>
      </div>
      <h1>${title}</h1>
      <p>${wrong > 0 ? `Te quedan ${plural(wrong, 'pregunta por reforzar', 'preguntas por reforzar')}.` : 'Respondiste todo correctamente.'}</p>
      <div class="result-meta">
        <span>${icon('clock')} ${formatDuration(r.durationSec)}</span>
        <span>${icon('book')} ${escapeHtml(r.subjectLabel)}</span>
      </div>
    </section>

    <section class="panel">
      <h2>Por materia</h2>
      <div class="result-subjects">
        ${[...groups.entries()].map(([name, group]) => {
          const groupPct = Math.round((group.correct / group.total) * 100);
          return `<div class="subject-score"><span>${escapeHtml(name)}</span><span class="mini-bar"><i style="width:${groupPct}%"></i></span><strong>${group.correct}/${group.total}</strong></div>`;
        }).join('')}
      </div>
    </section>

    <section class="panel">
      <div class="section-head">
        <h2>Revisión</h2>
        ${wrong > 0 ? `<button class="btn small ghost" data-action="toggle-review-filter">${reviewFilter === 'wrong' ? 'Ver todas' : 'Solo falladas'}</button>` : ''}
      </div>
      <div id="review-list" class="review-list">${renderReviewItems(r)}</div>
    </section>

    <div class="result-actions">
      ${wrong > 0 ? `<button class="btn primary block" data-action="retry-wrong">${icon('practice')} Repetir falladas (${wrong})</button>` : ''}
      <a class="btn block" href="${r.mode === 'exam' ? '#/exam' : '#/practice'}">${r.mode === 'exam' ? 'Nuevo examen' : 'Seguir practicando'}</a>
      <a class="btn ghost block" href="#/home">Volver al inicio</a>
    </div>`;
}

function renderReviewItems(r) {
  const entries = r.items
    .map((item, index) => ({ item, index, chosen: r.answers[index] }))
    .filter((entry) => reviewFilter === 'all' || entry.chosen !== entry.item.correct);
  if (!entries.length) {
    return `<p class="empty-note">${reviewFilter === 'wrong' ? 'No hay falladas en esta sesión.' : 'No hay preguntas para revisar.'}</p>`;
  }
  return entries.map(({ item, index, chosen }) => {
    const ok = chosen === item.correct;
    const chosenText = chosen == null ? 'Sin responder' : item.options[chosen].text;
    const correctText = item.options[item.correct].text;
    return `
      <details class="review-card ${ok ? 'is-good' : 'is-bad'}">
        <summary>
          <span class="review-status">${icon(ok ? 'check' : 'x')}</span>
          <span class="review-title">${index + 1}. ${escapeHtml(shorten(item.question.question, 105))}</span>
          ${icon('chevronRight', 'review-chevron')}
        </summary>
        <div class="review-body">
          <p class="review-question">${escapeHtml(item.question.question)}</p>
          <p class="review-answer ${ok ? 'is-good' : 'is-bad'}"><span>Tu respuesta</span>${escapeHtml(chosenText)}</p>
          ${ok ? '' : `<p class="review-answer is-correct"><span>Respuesta correcta</span>${escapeHtml(correctText)}</p>`}
        </div>
      </details>`;
  }).join('');
}

function retryWrong() {
  if (!lastResult) return;
  const wrongQuestions = lastResult.items
    .filter((item, index) => lastResult.answers[index] !== item.correct)
    .map((item) => item.question);
  if (!wrongQuestions.length) {
    toast('No hay preguntas falladas.');
    return;
  }
  startSession({
    mode: 'practice',
    pool: wrongQuestions,
    count: wrongQuestions.length,
    shuffleOptions: state.settings.shuffleOptions,
    subjectLabel: `Falladas · ${lastResult.subjectLabel}`,
  });
}

/* ------------------------------------------------------------------ */
/* Progreso                                                            */
/* ------------------------------------------------------------------ */

function renderStats() {
  const stats = computeGlobalStats(db, state);
  const areas = computeAreaStats(db, state);
  const subjects = computeSubjectStats(db, state);
  const plan = getExamPlan(db, state);
  const history = state.history.slice(0, 20);
  app.innerHTML = `
    <a class="back-link" href="#/home">${icon('arrowLeft')} Inicio</a>
    <header class="page-head">
      <p class="kicker">Seguimiento</p>
      <h1>Progreso</h1>
    </header>

    <section class="panel exam-plan-panel phase-${plan.phase}">
      <div class="section-head">
        <div><p class="eyebrow">Examen final</p><h2>${escapeHtml(examCountdown(plan))}</h2></div>
        <span class="phase-label phase-${plan.phase}">${escapeHtml(plan.label)}</span>
      </div>
      <p class="muted">${escapeHtml(formatExamDate(plan.examAt))}</p>
      <div class="plan-metrics">
        <div><strong>${plan.newTarget}</strong><span>nuevas hoy</span></div>
        <div><strong>${plan.reviewTarget}</strong><span>repasos hoy</span></div>
        <div><strong>${formatPercent(plan.projectedCoverage)}</strong><span>cobertura si cumples</span></div>
      </div>
      <p class="hint">${escapeHtml(plan.tip)}</p>
    </section>

    <div class="stats-grid">
      <div class="stat-card"><span>${icon('flame')}</span><strong>${stats.streak}</strong><small>días de racha</small></div>
      <div class="stat-card"><span>${icon('target')}</span><strong>${stats.accuracy === null ? '—' : formatPercent(stats.accuracy)}</strong><small>precisión</small></div>
      <div class="stat-card"><span>${icon('book')}</span><strong>${stats.seen}<small>/${stats.total}</small></strong><small>preguntas vistas</small></div>
      <div class="stat-card"><span>${icon('trophy')}</span><strong>${stats.mastered}</strong><small>dominadas</small></div>
    </div>

    <section class="panel">
      <div class="section-head"><h2>Cobertura</h2><span class="muted">${Math.round(stats.coverage * 100)} %</span></div>
      <div class="big-bar"><span style="width:${Math.round(stats.coverage * 100)}%"></span></div>
      <p class="muted">${stats.today > 0 ? `Hoy respondiste ${plural(stats.today, 'pregunta', 'preguntas')}.` : 'Aún no has respondido preguntas hoy.'} ${stats.due > 0 ? `Tienes ${plural(stats.due, 'pregunta pendiente', 'preguntas pendientes')} para repasar.` : 'No tienes repasos pendientes.'}</p>
    </section>

    <section class="panel">
      <h2>Por área</h2>
      <div class="stat-rows">
        ${areas.map((area) => `
          <a class="stat-row" href="#/practice?area=${area.id}">
            <span class="stat-name">${escapeHtml(area.name)}</span>
            <span class="stat-bar"><i style="width:${Math.round(area.coverage * 100)}%"></i></span>
            <span class="stat-value">${area.seen}/${area.total}</span>
            <span class="stat-accuracy ${accuracyClass(area.accuracy)}">${area.accuracy === null ? '—' : formatPercent(area.accuracy)}</span>
          </a>`).join('')}
      </div>
    </section>

    <section class="panel">
      <h2>Por materia</h2>
      ${db.meta.areas.map((area) => {
        const list = subjects.filter((subject) => subject.area === area.id);
        return `
          <div class="subject-group">
            <h3>${escapeHtml(area.name)}</h3>
            ${list.map((subject) => `
              <a class="stat-row compact" href="#/practice?subject=${subject.id}">
                <span class="stat-name">${escapeHtml(subject.name)}</span>
                <span class="stat-bar"><i style="width:${Math.round(subject.coverage * 100)}%"></i></span>
                <span class="stat-value">${subject.seen}/${subject.total}</span>
                <span class="stat-accuracy ${accuracyClass(subject.accuracy)}">${subject.accuracy === null ? '—' : formatPercent(subject.accuracy)}</span>
              </a>`).join('')}
          </div>`;
      }).join('')}
    </section>

    <section class="panel">
      <h2>Historial</h2>
      ${history.length ? `<div class="history-list">${history.map(renderHistoryRow).join('')}</div>` : '<p class="empty-note">Todavía no completaste ninguna sesión.</p>'}
    </section>`;
}

/* ------------------------------------------------------------------ */
/* Ajustes                                                             */
/* ------------------------------------------------------------------ */

function renderSettings() {
  const plan = getExamPlan(db, state);
  const currentPalette = getPalette(state.settings.palette);
  const permission = notificationPermission();
  const permissionLabel = {
    granted: 'Activadas',
    denied: 'Bloqueadas',
    default: 'Sin permiso',
    unsupported: 'No disponible',
  }[permission];
  const themes = [
    { id: 'auto', label: 'Automático', icon: 'monitor' },
    { id: 'light', label: 'Claro', icon: 'sun' },
    { id: 'dark', label: 'Oscuro', icon: 'moon' },
  ];
  const textSizes = [
    { id: 'normal', label: 'Normal' },
    { id: 'large', label: 'Grande' },
    { id: 'xlarge', label: 'Muy grande' },
  ];
  app.innerHTML = `
    <a class="back-link" href="#/home">${icon('arrowLeft')} Inicio</a>
    <header class="page-head">
      <p class="eyebrow">Configuración</p>
      <h1>Ajustes</h1>
    </header>

    <section class="panel">
      <h2>Examen final</h2>
      <label class="field">
        <span>Fecha y hora</span>
        <input type="datetime-local" id="exam-at" value="${toDateTimeLocal(state.settings.examAt)}">
      </label>
      <p class="hint">${escapeHtml(examCountdown(plan))} · ${escapeHtml(formatExamDate(state.settings.examAt))}</p>
      <p class="muted">El plan de repaso se intensifica automáticamente a medida que se acerca la fecha.</p>
      <button class="btn small ghost" data-action="reset-exam-date">Restaurar 17 dic 2026, 13:00</button>
    </section>

    <section class="panel">
      <h2>Plan automático</h2>
      <p class="muted">Las preguntas nuevas y los repasos de cada día se calculan con los días que faltan y tu cobertura actual.</p>
      <div class="plan-summary">
        <div><strong>${plan.totalTarget}</strong><span>hoy</span></div>
        <div><strong>${plan.newTarget}</strong><span>nuevas</span></div>
        <div><strong>${plan.reviewTarget}</strong><span>repasos</span></div>
      </div>
      <p class="hint">${escapeHtml(plan.tip)}</p>
      <label class="check-field"><input type="checkbox" id="shuffle-default" ${state.settings.shuffleOptions ? 'checked' : ''}><span>Barajar las opciones por defecto</span></label>
    </section>

    <section class="panel">
      <h2>Diseño del examen</h2>
      <p class="muted">Solo cambia la vista del simulacro. Práctica, repaso y resultados no cambian.</p>
      <div class="segmented">
        <button type="button" class="${state.settings.examLayout === 'moodle' ? 'is-active' : ''}" data-action="set-exam-layout" data-layout="moodle">
          ${icon('grid')}<span>Moodle</span>
        </button>
        <button type="button" class="${state.settings.examLayout === 'compact' ? 'is-active' : ''}" data-action="set-exam-layout" data-layout="compact">
          ${icon('list')}<span>Compacto</span>
        </button>
      </div>
      <p class="hint">Moodle muestra la pregunta a la izquierda y la navegación a la derecha. Usa siempre su paleta azul, sin importar el tema activo. En el móvil, la navegación se abre con el botón de cuadrícula. El cambio se aplica al próximo examen.</p>
    </section>

    <section class="panel">
      <div class="block-head">
        <h2>Recordatorios</h2>
        <span class="phase-label">${escapeHtml(permissionLabel)}</span>
      </div>
      <label class="check-field"><input type="checkbox" id="reminder-enabled" ${state.settings.reminderEnabled ? 'checked' : ''}><span>Recordarme repasar</span></label>
      <div class="field-row">
        <label class="field">
          <span>Hora</span>
          <input type="time" id="reminder-time" value="${escapeHtml(state.settings.reminderTime)}" ${state.settings.reminderEnabled ? '' : 'disabled'}>
        </label>
        <label class="check-field"><input type="checkbox" id="reminder-sound" ${state.settings.reminderSound ? 'checked' : ''}><span>Sonido</span></label>
      </div>
      <div class="stack">
        ${permission === 'granted' ? '' : `<button class="btn block" data-action="enable-notifications" ${permission === 'unsupported' ? 'disabled' : ''}>Activar notificaciones</button>`}
        <button class="btn block" data-action="test-reminder">Probar aviso</button>
      </div>
      <p class="hint">Funciona con la app abierta o al volver a abrirla. Para avisos con la app cerrada hace falta un servidor push.</p>
      ${permission === 'denied' ? '<p class="hint">El navegador bloqueó las notificaciones; habilítalas en los ajustes del sitio.</p>' : ''}
    </section>

    <section class="panel">
      <div class="block-head">
        <h2>Tema</h2>
        <span class="phase-label">${escapeHtml(currentPalette.name)}</span>
      </div>
      <div class="theme-grid">
        ${PALETTES.map((palette) => `
          <button type="button" class="theme-option ${state.settings.palette === palette.id ? 'is-active' : ''}" data-action="set-palette" data-palette="${palette.id}" aria-pressed="${state.settings.palette === palette.id}">
            <span class="theme-swatch swatch-${palette.id}" aria-hidden="true"></span>
            <span class="theme-option-copy"><strong>${escapeHtml(palette.name)}</strong><small>${escapeHtml(palette.description)}</small></span>
          </button>`).join('')}
      </div>
      <p class="kicker theme-mode-label">Modo</p>
      <div class="segmented">
        ${themes.map((theme) => `
          <button type="button" class="${state.settings.theme === theme.id ? 'is-active' : ''}" data-action="set-theme" data-theme="${theme.id}">
            ${icon(theme.icon)}<span>${theme.label}</span>
          </button>`).join('')}
      </div>
      <p class="hint">El modo claro/oscuro se mantiene en cada paleta.</p>
    </section>

    <section class="panel">
      <h2>Lectura</h2>
      <div class="segmented">
        ${textSizes.map((size) => `
          <button type="button" class="${state.settings.textSize === size.id ? 'is-active' : ''}" data-action="set-text-size" data-size="${size.id}">
            <span>${size.label}</span>
          </button>`).join('')}
      </div>
      <p class="hint">Tamaño del enunciado y las opciones. Se guarda en este dispositivo.</p>
    </section>

    <section class="panel">
      <h2>Instalar en el móvil</h2>
      <p class="muted">Agrega la app a la pantalla de inicio para abrirla como una aplicación y usarla sin internet.</p>
      <button class="btn block" data-action="install-app">${icon('download')} Instalar aplicación</button>
      <p class="hint" id="install-status">${isStandalone() ? 'La app ya está instalada.' : 'En Chrome: menú ⋮ → «Instalar aplicación» o «Agregar a pantalla de inicio».'}</p>
    </section>

    <section class="panel">
      <h2>Datos</h2>
      <p class="muted">Tu progreso vive solo en este navegador. Exporta un respaldo antes de borrar datos o cambiar de dispositivo.</p>
      <div class="stack">
        <button class="btn block" data-action="export-progress">${icon('download')} Exportar progreso</button>
        <button class="btn block" data-action="import-progress">${icon('upload')} Importar respaldo</button>
        <input type="file" id="import-file" accept="application/json,.json" hidden>
        <button class="btn danger block" data-action="reset-progress">${icon('trash')} Borrar todo el progreso</button>
      </div>
    </section>

    <section class="panel">
      <h2>Aplicación</h2>
      <p class="muted">${db.meta.total} preguntas · ${db.meta.subjects.length} materias · ${db.meta.areas.length} áreas.</p>
      <p class="hint">Fuente: ${escapeHtml(db.meta.source)}. Preguntas y respuestas conservadas tal como fueron consolidadas.</p>
      <button class="btn block" data-action="refresh-app">${icon('refresh')} Buscar actualización</button>
      <p class="version">Repaso PWA · versión 1.2 🤙🏻 😜</p>
    </section>`;
}

function setTheme(theme) {
  if (!['auto', 'light', 'dark'].includes(theme)) return;
  state.settings.theme = theme;
  saveState(state);
  applyTheme();
  renderSettings();
}

function setPalette(paletteId) {
  if (!PALETTES.some((palette) => palette.id === paletteId)) return;
  state.settings.palette = paletteId;
  saveState(state);
  applyTheme();
  renderSettings();
}

function setTextSize(size) {
  if (!['normal', 'large', 'xlarge'].includes(size)) return;
  state.settings.textSize = size;
  saveState(state);
  applyTheme();
  renderSettings();
}

function setExamLayout(layout) {
  if (!['moodle', 'compact'].includes(layout)) return;
  state.settings.examLayout = layout;
  saveState(state);
  renderSettings();
}

function resetExamDate() {
  state.settings.examAt = DEFAULT_EXAM_AT;
  saveState(state);
  renderSettings();
  toast('Fecha del examen restaurada.', 'success');
}

function exportProgress() {
  try {
    const blob = new Blob([buildExport(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `repaso-progreso-${localDateKey()}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast('Respaldo exportado.', 'success');
  } catch (error) {
    console.error(error);
    toast('No se pudo exportar el respaldo.', 'error');
  }
}

async function importProgress(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const imported = parseImport(text);
    const ok = await confirmDialog({
      title: 'Importar respaldo',
      message: `Se reemplazará el progreso actual por el del archivo (${imported.history.length} sesiones registradas). ¿Continuar?`,
      confirmText: 'Importar',
      danger: true,
    });
    if (!ok) return;
    state = imported;
    pruneProgress();
    saveState(state);
    applyTheme();
    renderSettings();
    toast('Progreso importado.', 'success');
  } catch (error) {
    toast(error.message || 'No se pudo importar el archivo.', 'error');
  }
}

async function resetProgress() {
  const ok = await confirmDialog({
    title: 'Borrar progreso',
    message: 'Se eliminarán el historial, las estadísticas y la programación del repaso. Las preguntas se conservan. Esta acción no se puede deshacer.',
    confirmText: 'Borrar todo',
    danger: true,
  });
  if (!ok) return;
  const createdAt = state.createdAt;
  const settings = { ...state.settings };
  state = defaultState();
  state.createdAt = createdAt;
  state.settings = settings;
  removeState();
  saveState(state);
  applyTheme();
  renderSettings();
  toast('Progreso borrado.', 'success');
}

async function refreshApp() {
  if (!navigator.onLine) {
    toast('Necesitas conexión a internet para buscar una actualización.', 'error');
    return;
  }
  const ok = await confirmDialog({
    title: 'Buscar actualización',
    message: 'Se borrará la caché de la app y se recargará. Tu progreso no se pierde. Necesitas estar conectado a internet.',
    confirmText: 'Actualizar',
  });
  if (!ok) return;
  try {
    const registrations = await navigator.serviceWorker?.getRegistrations?.() || [];
    await Promise.all(registrations.map((registration) => registration.unregister()));
    if (window.caches) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
    location.reload();
  } catch (error) {
    console.error(error);
    toast('No se pudo actualizar. Recarga la página manualmente.', 'error');
  }
}

async function installApp() {
  if (isStandalone()) {
    toast('La app ya está instalada.');
    return;
  }
  if (!deferredPrompt) {
    toast('Abre el menú de Chrome y elige «Instalar aplicación» o «Agregar a pantalla de inicio».', 'info', 6500);
    return;
  }
  deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  deferredPrompt = null;
  updateInstallButtons();
  if (choice.outcome === 'accepted') toast('Instalación iniciada.', 'success');
}

function updateInstallButtons() {
  const top = document.getElementById('install-top');
  if (top) {
    top.hidden = !deferredPrompt || isStandalone();
    top.setAttribute('aria-label', 'Instalar aplicación');
  }
}

/* ------------------------------------------------------------------ */
/* Eventos                                                             */
/* ------------------------------------------------------------------ */

function bindGlobalEvents() {
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    switch (action) {
      case 'start-srs':
        event.preventDefault();
        startSrs(false);
        break;
      case 'start-srs-ahead':
        event.preventDefault();
        startSrs(true);
        break;
      case 'start-failed-review':
        event.preventDefault();
        startFailedReview();
        break;
      case 'set-timed-minutes':
        setTimedMinutes(Number(target.dataset.minutes));
        break;
      case 'start-timed-review':
        event.preventDefault();
        startTimedReview();
        break;
      case 'select-option':
        selectOption(Number(target.dataset.index));
        break;
      case 'next-question':
        nextQuestion();
        break;
      case 'prev-question':
        previousQuestion();
        break;
      case 'toggle-flag':
        toggleFlag();
        break;
      case 'toggle-map':
        toggleMap();
        break;
      case 'close-map':
        closeMap();
        break;
      case 'jump-question':
        jumpQuestion(target.dataset.index);
        break;
      case 'quit-session':
        quitSession();
        break;
      case 'submit-exam':
        requestFinish();
        break;
      case 'toggle-review-filter':
        reviewFilter = reviewFilter === 'wrong' ? 'all' : 'wrong';
        if (lastResult) {
          const list = document.getElementById('review-list');
          if (list) list.innerHTML = renderReviewItems(lastResult);
          target.textContent = reviewFilter === 'wrong' ? 'Ver todas' : 'Solo falladas';
        }
        break;
      case 'retry-wrong':
        retryWrong();
        break;
      case 'clear-questions-search':
        clearQuestionsSearch();
        break;
      case 'set-question-filter':
        questionsFilter = target.dataset.filter;
        renderQuestionResults();
        break;
      case 'reset-questions-filters':
        resetQuestionFilters();
        break;
      case 'set-theme':
        setTheme(target.dataset.theme);
        break;
      case 'set-palette':
        setPalette(target.dataset.palette);
        break;
      case 'set-text-size':
        setTextSize(target.dataset.size);
        break;
      case 'set-exam-layout':
        setExamLayout(target.dataset.layout);
        break;
      case 'reset-exam-date':
        resetExamDate();
        break;
      case 'export-progress':
        exportProgress();
        break;
      case 'import-progress':
        document.getElementById('import-file')?.click();
        break;
      case 'reset-progress':
        resetProgress();
        break;
      case 'install-app':
        installApp();
        break;
      case 'enable-notifications':
        requestNotificationPermission();
        break;
      case 'test-reminder':
        testReminder();
        break;
      case 'refresh-app':
        refreshApp();
        break;
      default:
        break;
    }
  });

  document.addEventListener('submit', (event) => {
    if (event.target.id === 'practice-form') {
      event.preventDefault();
      startPracticeFromForm(event.target);
    } else if (event.target.id === 'exam-form') {
      event.preventDefault();
      startExamFromForm(event.target);
    }
  });

  document.addEventListener('input', (event) => {
    if (event.target.id === 'questions-search') {
      questionsQuery = event.target.value;
      const clear = document.querySelector('[data-action="clear-questions-search"]');
      if (clear) clear.hidden = !questionsQuery;
      renderQuestionResults();
    }
  });

  document.addEventListener('change', (event) => {
    const target = event.target;
    if (target.id === 'questions-subject') {
      questionsSubject = target.value;
      renderQuestionResults();
    } else if (target.matches('[data-subject-select], [data-focus-select]')) {
      const form = target.closest('form');
      if (form) refreshCountOptions(form);
    } else if (target.id === 'exam-at') {
      const timestamp = new Date(target.value).getTime();
      if (!Number.isFinite(timestamp)) {
        toast('La fecha del examen no es válida.', 'error');
        renderSettings();
        return;
      }
      state.settings.examAt = timestamp;
      saveState(state);
      renderSettings();
      toast('Plan de examen actualizado.', 'success');
    } else if (target.id === 'shuffle-default') {
      state.settings.shuffleOptions = target.checked;
      saveState(state);
    } else if (target.id === 'reminder-enabled') {
      state.settings.reminderEnabled = target.checked;
      saveState(state);
      if (target.checked && notificationPermission() === 'default') {
        requestNotificationPermission();
      }
      scheduleReminder();
      renderSettings();
    } else if (target.id === 'reminder-time') {
      if (/^([01]\d|2[0-3]):[0-5]\d$/.test(target.value)) {
        state.settings.reminderTime = target.value;
        saveState(state);
        scheduleReminder();
      }
    } else if (target.id === 'reminder-sound') {
      state.settings.reminderSound = target.checked;
      saveState(state);
      if (target.checked) playReminderChime();
    } else if (target.id === 'import-file') {
      importProgress(target.files?.[0]);
      target.value = '';
    }
  });

  document.addEventListener('toggle', (event) => {
    if (event.target?.id === 'case-details' && session) {
      session.caseOpen = event.target.open;
    }
  }, true);

  document.addEventListener('keydown', (event) => {
    if (
      routePath === '/questions' &&
      event.key === '/' &&
      !event.target.matches('input, select, textarea')
    ) {
      event.preventDefault();
      document.getElementById('questions-search')?.focus();
      return;
    }
    if (!session || routePath !== '/session') return;
    if (event.target.matches('input, select, textarea')) return;
    const key = event.key;
    if (key === 'Escape') {
      event.preventDefault();
      if (session.mapOpen) closeMap();
      else quitSession();
      return;
    }
    if (key === 'ArrowLeft') {
      event.preventDefault();
      previousQuestion();
      return;
    }
    if (key === 'ArrowRight') {
      event.preventDefault();
      nextQuestion();
      return;
    }
    if (key === 'Enter' && !event.target.closest('button, a, summary')) {
      event.preventDefault();
      nextQuestion();
      return;
    }
    if (key.toLowerCase() === 'f') {
      event.preventDefault();
      toggleFlag();
      return;
    }
    if (key.toLowerCase() === 'm' && session.mode === 'exam') {
      event.preventDefault();
      toggleMap();
      return;
    }
    const number = Number(key);
    if (number >= 1 && number <= 4) {
      event.preventDefault();
      selectOption(number - 1);
      return;
    }
    const letterIndex = 'abcd'.indexOf(key.toLowerCase());
    if (letterIndex >= 0) {
      event.preventDefault();
      selectOption(letterIndex);
    }
  });

  window.addEventListener('hashchange', () => renderRoute());
  window.addEventListener('beforeunload', (event) => {
    if (session && session.mode === 'exam' && !session.finished) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    updateInstallButtons();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    updateInstallButtons();
    toast('App instalada. Ya puedes usarla sin internet.', 'success');
  });
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    if (state.settings.theme === 'auto') applyTheme();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      tickTimer();
      scheduleReminder();
      checkForUpdate();
    }
  });
  document.addEventListener('pointerdown', () => {
    if (state.settings.reminderSound) ensureAudioContext();
  }, { passive: true });
  window.addEventListener('offline', () => toast('Sin conexión. La app sigue funcionando.', 'info'));
  window.addEventListener('online', () => {
    toast('Conexión restablecida.', 'success');
    checkForUpdate({ force: true });
  });
}

/* ------------------------------------------------------------------ */
/* Service worker                                                      */
/* ------------------------------------------------------------------ */

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  const start = async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', {
        scope: './',
        updateViaCache: 'none',
      });
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            toast('Nueva versión disponible. Ve a Ajustes → Buscar actualización.', 'info', 6000);
          }
        });
      });
    } catch (error) {
      console.warn('No se pudo registrar el service worker:', error);
    }
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
