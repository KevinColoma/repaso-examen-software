export const DAY_MS = 86_400_000;
export const MINUTE_MS = 60_000;

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function matchesSearch(text, query) {
  const tokens = normalizeSearchText(query).trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const haystack = normalizeSearchText(text);
  return tokens.every((token) => haystack.includes(token));
}

export function shuffle(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function plural(count, singular, pluralForm) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function formatPercent(value, digits = 0) {
  if (!Number.isFinite(value)) return '—';
  return `${(value * 100).toFixed(digits)} %`;
}

export function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatLongDate(date = new Date()) {
  return new Intl.DateTimeFormat('es-EC', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

export function formatExamDate(timestamp) {
  const text = new Intl.DateTimeFormat('es-EC', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(timestamp));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function toDateTimeLocal(timestamp) {
  const date = new Date(timestamp);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatShortDate(timestamp) {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const time = new Intl.DateTimeFormat('es-EC', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);

  if (localDateKey(date) === localDateKey(today)) return `Hoy, ${time}`;
  if (localDateKey(date) === localDateKey(yesterday)) return `Ayer, ${time}`;
  return new Intl.DateTimeFormat('es-EC', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  if (hours > 0) return `${hours} h ${minutes} min`;
  if (minutes > 0) return `${minutes}:${String(rest).padStart(2, '0')} min`;
  return `${rest} s`;
}

export function formatTimer(milliseconds) {
  const total = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function nextReviewLabel(intervalDays) {
  if (intervalDays <= 0) return 'ahora';
  if (intervalDays < 1) {
    const minutes = Math.max(1, Math.round(intervalDays * 24 * 60));
    return `en ${plural(minutes, 'minuto', 'minutos')}`;
  }
  if (intervalDays === 1) return 'mañana';
  if (intervalDays < 30) return `en ${Math.round(intervalDays)} días`;
  const months = Math.round(intervalDays / 30);
  return `en ${plural(months, 'mes', 'meses')}`;
}

export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

export function subjectSelectionLabel(value, db) {
  if (!value || value === 'all') return 'Todas las materias';
  if (value.startsWith('area:')) {
    const area = db.meta.areas.find((a) => a.id === value.slice(5));
    return area ? `Área: ${area.name}` : 'Área';
  }
  if (value.startsWith('subject:')) {
    const subject = db.meta.subjects.find((s) => s.id === value.slice(8));
    return subject ? subject.name : 'Materia';
  }
  return 'Selección';
}

export function questionsForSelection(db, value) {
  if (!value || value === 'all') return db.questions;
  if (value.startsWith('area:')) {
    const area = value.slice(5);
    return db.questions.filter((q) => q.area === area);
  }
  if (value.startsWith('subject:')) {
    const subject = value.slice(8);
    return db.questions.filter((q) => q.subject === subject);
  }
  return db.questions;
}
