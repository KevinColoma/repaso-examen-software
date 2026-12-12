import { DEFAULT_EXAM_AT, NEW_LIMIT_DEFAULT, normalizeProgress } from './srs.js?v=1.7.1';
import { DEFAULT_PALETTE, PALETTES } from './theme.js?v=1.7.1';

export const STORAGE_KEY = 'repaso-preguntas-v1';
export const EXPORT_APP = 'repaso-preguntas';
export const EXPORT_VERSION = 1;
export const STATE_VERSION = 3;
const MAX_HISTORY = 80;

export function defaultState() {
  const now = Date.now();
  return {
    version: STATE_VERSION,
    createdAt: now,
    updatedAt: now,
    settings: {
      theme: 'auto',
      palette: DEFAULT_PALETTE,
      shuffleOptions: true,
      newPerSession: NEW_LIMIT_DEFAULT,
      examAt: DEFAULT_EXAM_AT,
      reminderEnabled: false,
      reminderTime: '19:00',
      reminderSound: true,
      textSize: 'normal',
      examLayout: 'moodle',
    },
    progress: {},
    days: {},
    newDays: {},
    history: [],
  };
}

function normalizeHistoryEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const mode = ['practice', 'exam', 'srs'].includes(entry.mode) ? entry.mode : 'practice';
  const total = Math.max(0, Math.round(Number(entry.total) || 0));
  const correct = Math.max(0, Math.min(total, Math.round(Number(entry.correct) || 0)));
  const durationSec = Math.max(0, Math.round(Number(entry.durationSec) || 0));
  const date = Number.isFinite(Number(entry.date)) ? Number(entry.date) : Date.now();
  return {
    mode,
    date,
    total,
    correct,
    durationSec,
    subjectLabel: typeof entry.subjectLabel === 'string' ? entry.subjectLabel : 'Todas las materias',
  };
}

export function normalizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;

  const theme = ['auto', 'light', 'dark'].includes(raw.settings?.theme)
    ? raw.settings.theme
    : base.settings.theme;
  const rawVersion = Number(raw.version) || 0;
  let palette = PALETTES.some((item) => item.id === raw.settings?.palette)
    ? raw.settings.palette
    : base.settings.palette;
  // Migración única: los estados antiguos que seguían en Papel pasan a Clásico.
  if (rawVersion < 3 && palette === 'papel') palette = base.settings.palette;
  const newPerSession = Number(raw.settings?.newPerSession);
  const examAt = Number(raw.settings?.examAt);
  const reminderTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.settings?.reminderTime)
    ? raw.settings.reminderTime
    : base.settings.reminderTime;
  const textSize = ['normal', 'large', 'xlarge'].includes(raw.settings?.textSize)
    ? raw.settings.textSize
    : base.settings.textSize;
  const examLayout = ['moodle', 'compact'].includes(raw.settings?.examLayout)
    ? raw.settings.examLayout
    : base.settings.examLayout;
  const settings = {
    theme,
    palette,
    shuffleOptions: raw.settings?.shuffleOptions !== false,
    newPerSession: Number.isFinite(newPerSession)
      ? Math.min(50, Math.max(1, Math.round(newPerSession)))
      : base.settings.newPerSession,
    examAt: Number.isFinite(examAt) && examAt > 0 ? examAt : base.settings.examAt,
    reminderEnabled: raw.settings?.reminderEnabled === true,
    reminderTime,
    reminderSound: raw.settings?.reminderSound !== false,
    textSize,
    examLayout,
  };

  const progress = {};
  if (raw.progress && typeof raw.progress === 'object') {
    for (const [id, value] of Object.entries(raw.progress)) {
      if (/^q\d{3}$/.test(id) && value && typeof value === 'object') {
        progress[id] = normalizeProgress(value);
      }
    }
  }

  const days = {};
  if (raw.days && typeof raw.days === 'object') {
    for (const [key, value] of Object.entries(raw.days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key) && Number(value) > 0) {
        days[key] = Math.round(Number(value));
      }
    }
  }

  const newDays = {};
  if (raw.newDays && typeof raw.newDays === 'object') {
    for (const [key, value] of Object.entries(raw.newDays)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key) && Number(value) > 0) {
        newDays[key] = Math.round(Number(value));
      }
    }
  }

  const history = Array.isArray(raw.history)
    ? raw.history.map(normalizeHistoryEntry).filter(Boolean).slice(0, MAX_HISTORY)
    : [];

  const createdAt = Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : base.createdAt;

  return {
    version: STATE_VERSION,
    createdAt,
    updatedAt: Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : Date.now(),
    settings,
    progress,
    days,
    newDays,
    history,
  };
}

export function loadState(storage = globalThis.localStorage) {
  if (!storage) return defaultState();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return normalizeState(JSON.parse(raw));
  } catch (error) {
    console.warn('No se pudo leer el progreso guardado:', error);
    return defaultState();
  }
}

export function saveState(state, storage = globalThis.localStorage) {
  if (!storage) return false;
  try {
    state.updatedAt = Date.now();
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.warn('No se pudo guardar el progreso:', error);
    return false;
  }
}

export function buildExport(state) {
  return JSON.stringify(
    {
      app: EXPORT_APP,
      exportVersion: EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2,
  );
}

export function parseImport(text) {
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  const raw = payload?.app === EXPORT_APP && payload.state ? payload.state : payload;
  if (!raw || typeof raw !== 'object') {
    throw new Error('El archivo no contiene un progreso válido.');
  }
  if (!raw.progress && !raw.settings && !raw.history && !raw.days) {
    throw new Error('El archivo no tiene el formato de respaldo de esta app.');
  }
  return normalizeState(raw);
}

export function removeState(storage = globalThis.localStorage) {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn('No se pudo borrar el progreso:', error);
  }
}
