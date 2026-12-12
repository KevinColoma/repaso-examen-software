import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_EXAM_AT,
  buildSrsQueue,
  computeGlobalStats,
  computeStreak,
  countSrs,
  daysUntilExam,
  getExamPlan,
  normalizeProgress,
  review,
} from '../js/srs.js';
import { buildExport, defaultState, parseImport } from '../js/store.js';
import { localDateKey } from '../js/utils.js';

const NOW = Date.UTC(2026, 11, 7, 12, 0, 0);

test('un acierto nuevo programa el repaso para mañana', () => {
  const p = review(undefined, true, NOW);
  assert.equal(p.seen, 1);
  assert.equal(p.correct, 1);
  assert.equal(p.reps, 1);
  assert.equal(p.interval, 1);
  assert.equal(p.due, NOW + 86_400_000);
});

test('el segundo y tercer acierto amplían el intervalo', () => {
  let p = review(undefined, true, NOW);
  p = review(p, true, NOW);
  assert.equal(p.interval, 3);
  const ease = p.ease;
  p = review(p, true, NOW);
  assert.equal(p.interval, Math.round(3 * ease));
  assert.ok(p.interval >= 7);
});

test('un fallo devuelve la pregunta en 10 minutos y baja la facilidad', () => {
  const p = review(normalizeProgress({ seen: 4, ease: 2.5, interval: 10, reps: 3 }), false, NOW);
  assert.equal(p.reps, 0);
  assert.equal(p.lapses, 1);
  assert.equal(p.interval, 10 / (24 * 60));
  assert.equal(p.due, NOW + 10 * 60_000);
  assert.equal(p.ease, 2.3);
  assert.equal(p.streak, 0);
});

test('la racha cuenta días consecutivos y tolera el día de hoy vacío', () => {
  const today = new Date(NOW);
  const days = {};
  for (let i = 0; i < 3; i += 1) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days[localDateKey(d)] = 2;
  }
  assert.equal(computeStreak(days, NOW), 3);
  const withoutToday = { ...days };
  delete withoutToday[localDateKey(today)];
  assert.equal(computeStreak(withoutToday, NOW), 2);
});

test('countSrs separa pendientes, nuevas y límite diario', () => {
  const db = {
    questions: [
      { id: 'q001' },
      { id: 'q002' },
      { id: 'q003' },
    ],
  };
  const state = {
    progress: {
      q001: normalizeProgress({ seen: 2, due: NOW - 1000, interval: 2 }),
      q002: normalizeProgress({ seen: 1, due: NOW + 86_400_000, interval: 1 }),
    },
  };
  const counts = countSrs(db, state, { now: NOW, newLimit: 5 });
  assert.deepEqual(counts, { due: 1, new: 1, newInQueue: 1, total: 2 });
});

test('buildSrsQueue prioriza vencidas y limita las nuevas', () => {
  const db = {
    questions: [
      { id: 'q001' },
      { id: 'q002' },
      { id: 'q003' },
      { id: 'q004' },
    ],
  };
  const state = {
    progress: {
      q001: normalizeProgress({ seen: 1, due: NOW - 5000, interval: 1 }),
      q002: normalizeProgress({ seen: 1, due: NOW - 1000, interval: 1 }),
      q003: normalizeProgress({ seen: 1, due: NOW + 5000, interval: 1 }),
    },
  };
  const queue = buildSrsQueue(db, state, { now: NOW, newLimit: 1 });
  assert.equal(queue.length, 3);
  assert.equal(queue[0].question.id, 'q001');
  assert.equal(queue[1].question.id, 'q002');
  assert.equal(queue[2].kind, 'new');
});

test('las métricas globales suman intentos y cobertura', () => {
  const db = {
    questions: [{ id: 'q001' }, { id: 'q002' }, { id: 'q003' }],
    meta: { subjects: [], areas: [] },
  };
  const state = {
    progress: {
      q001: normalizeProgress({ seen: 3, correct: 2, interval: 10, due: NOW + 1000 }),
      q002: normalizeProgress({ seen: 1, correct: 1, interval: 1, due: NOW - 1000 }),
    },
    days: {},
  };
  const stats = computeGlobalStats(db, state, NOW);
  assert.equal(stats.seen, 2);
  assert.equal(stats.answers, 4);
  assert.equal(stats.correct, 3);
  assert.equal(stats.accuracy, 0.75);
  assert.equal(stats.due, 1);
  assert.equal(stats.mastered, 1);
  assert.equal(stats.coverage, 2 / 3);
});

test('el respaldo conserva el progreso al exportar e importar', () => {
  const state = {
    version: 1,
    createdAt: NOW,
    updatedAt: NOW,
    settings: { theme: 'dark', shuffleOptions: false, newPerSession: 20 },
    progress: { q001: normalizeProgress({ seen: 2, correct: 1, due: NOW, interval: 1 }) },
    days: { [localDateKey(new Date(NOW))]: 4 },
    history: [{ mode: 'exam', date: NOW, total: 10, correct: 7, durationSec: 300, subjectLabel: 'Todo' }],
  };
  const imported = parseImport(buildExport(state));
  assert.equal(imported.settings.theme, 'dark');
  assert.equal(imported.settings.newPerSession, 20);
  assert.equal(imported.progress.q001.seen, 2);
  assert.equal(imported.history[0].correct, 7);
  assert.equal(imported.days[localDateKey(new Date(NOW))], 4);
});

test('un respaldo inválido se rechaza', () => {
  assert.throws(() => parseImport('{"foo":1}'), /formato/);
  assert.throws(() => parseImport('no es json'), /JSON/);
});

function fakeDb(total = 215) {
  return {
    questions: Array.from({ length: total }, (_, index) => ({
      id: `q${String(index + 1).padStart(3, '0')}`,
    })),
    meta: { subjects: [], areas: [] },
  };
}

function examPlanState() {
  return {
    settings: { examAt: DEFAULT_EXAM_AT },
    progress: {},
    days: {},
    newDays: {},
  };
}

const at = (iso) => new Date(iso).getTime();

test('la cuenta regresiva usa días de calendario', () => {
  assert.equal(daysUntilExam(DEFAULT_EXAM_AT, at('2026-12-07T12:00:00-05:00')), 10);
  assert.equal(daysUntilExam(DEFAULT_EXAM_AT, at('2026-12-16T23:00:00-05:00')), 1);
  assert.equal(daysUntilExam(DEFAULT_EXAM_AT, at('2026-12-17T12:00:00-05:00')), 0);
  assert.equal(daysUntilExam(DEFAULT_EXAM_AT, at('2026-12-18T12:00:00-05:00')), -1);
});

test('el plan se intensifica a medida que se acerca el examen', () => {
  const db = fakeDb(215);
  const state = examPlanState();
  const early = getExamPlan(db, state, at('2026-12-07T12:00:00-05:00'));
  const middle = getExamPlan(db, state, at('2026-12-12T12:00:00-05:00'));
  const late = getExamPlan(db, state, at('2026-12-16T12:00:00-05:00'));

  assert.equal(early.phase, 'base');
  assert.equal(early.daysLeft, 10);
  assert.equal(early.newTarget, 22);
  assert.equal(early.totalTarget, 22);
  assert.equal(early.projectedCoverage, 1);

  assert.equal(middle.phase, 'fuerte');
  assert.ok(middle.newTarget > early.newTarget);
  assert.ok(middle.totalTarget > early.totalTarget);

  assert.equal(late.phase, 'final');
  assert.ok(late.newTarget >= middle.newTarget);
  assert.ok(late.totalTarget > middle.totalTarget);
});

test('el plan limita los repasos y prioriza el espacio disponible', () => {
  const db = fakeDb(215);
  const state = examPlanState();
  for (let i = 0; i < 50; i += 1) {
    const id = `q${String(i + 1).padStart(3, '0')}`;
    state.progress[id] = normalizeProgress({ seen: 1, due: NOW - 1000, interval: 1 });
  }
  const plan = getExamPlan(db, state, at('2026-12-07T12:00:00-05:00'));
  assert.equal(plan.due, 50);
  assert.equal(plan.newTarget, 20);
  assert.equal(plan.reviewTarget, 20);
  assert.equal(plan.totalTarget, 40);
  assert.equal(plan.phase, 'base');
});

test('el día del examen solo repasa lo vencido y después se cierra el plan', () => {
  const db = fakeDb(215);
  const state = examPlanState();
  state.progress.q001 = normalizeProgress({ seen: 2, due: NOW - 1000, interval: 1 });
  const examDay = getExamPlan(db, state, at('2026-12-17T12:00:00-05:00'));
  assert.equal(examDay.phase, 'examday');
  assert.equal(examDay.newTarget, 0);
  assert.equal(examDay.reviewTarget, 1);

  const after = getExamPlan(db, state, at('2026-12-17T14:00:00-05:00'));
  assert.equal(after.phase, 'post');
  assert.equal(after.totalTarget, 0);
  assert.equal(after.completed, true);
});

test('la cola de repaso respeta el límite de vencidas', () => {
  const db = fakeDb(3);
  const state = examPlanState();
  state.progress.q001 = normalizeProgress({ seen: 1, due: NOW - 3000, interval: 1 });
  state.progress.q002 = normalizeProgress({ seen: 1, due: NOW - 2000, interval: 1 });
  state.progress.q003 = normalizeProgress({ seen: 1, due: NOW - 1000, interval: 1 });
  const queue = buildSrsQueue(db, state, { now: NOW, newLimit: 0, dueLimit: 2 });
  assert.equal(queue.length, 2);
  assert.deepEqual(queue.map((item) => item.question.id), ['q001', 'q002']);
});

test('el estado nuevo incluye la fecha del examen y el registro de nuevas', () => {
  const fresh = defaultState();
  assert.equal(fresh.settings.examAt, DEFAULT_EXAM_AT);
  assert.equal(fresh.settings.palette, 'clasico');
  assert.equal(fresh.settings.reminderEnabled, false);
  assert.equal(fresh.settings.reminderTime, '19:00');
  assert.equal(fresh.settings.reminderSound, true);
  assert.equal(fresh.settings.textSize, 'normal');
  assert.deepEqual(fresh.newDays, {});

  const imported = parseImport(
    JSON.stringify({
      settings: { examAt: DEFAULT_EXAM_AT, theme: 'dark' },
      progress: {},
      days: {},
      newDays: { '2026-12-07': 3 },
      history: [],
    }),
  );
  assert.equal(imported.settings.examAt, DEFAULT_EXAM_AT);
  assert.equal(imported.settings.palette, 'clasico');
  assert.equal(imported.newDays['2026-12-07'], 3);

  const withPalette = parseImport(
    JSON.stringify({
      settings: { examAt: DEFAULT_EXAM_AT, palette: 'pizarra' },
      progress: {},
    }),
  );
  assert.equal(withPalette.settings.palette, 'pizarra');

  const invalidPalette = parseImport(
    JSON.stringify({
      settings: { examAt: DEFAULT_EXAM_AT, palette: 'neon' },
      progress: {},
    }),
  );
  assert.equal(invalidPalette.settings.palette, 'clasico');

  const migrated = parseImport(
    JSON.stringify({
      version: 2,
      settings: { examAt: DEFAULT_EXAM_AT, palette: 'papel' },
      progress: {},
    }),
  );
  assert.equal(migrated.settings.palette, 'clasico');

  const explicitPaper = parseImport(
    JSON.stringify({
      version: 3,
      settings: { examAt: DEFAULT_EXAM_AT, palette: 'papel' },
      progress: {},
    }),
  );
  assert.equal(explicitPaper.settings.palette, 'papel');

  const reminders = parseImport(
    JSON.stringify({
      settings: { reminderTime: '99:99', reminderEnabled: true, reminderSound: false },
      progress: {},
    }),
  );
  assert.equal(reminders.settings.reminderTime, '19:00');
  assert.equal(reminders.settings.reminderEnabled, true);
  assert.equal(reminders.settings.reminderSound, false);

  const textSize = parseImport(
    JSON.stringify({ settings: { textSize: 'xlarge' }, progress: {} }),
  );
  assert.equal(textSize.settings.textSize, 'xlarge');

  const invalidTextSize = parseImport(
    JSON.stringify({ settings: { textSize: 'gigante' }, progress: {} }),
  );
  assert.equal(invalidTextSize.settings.textSize, 'normal');

  assert.equal(fresh.settings.examLayout, 'moodle');

  const compactExam = parseImport(
    JSON.stringify({ settings: { examLayout: 'compact' }, progress: {} }),
  );
  assert.equal(compactExam.settings.examLayout, 'compact');

  const invalidExamLayout = parseImport(
    JSON.stringify({ settings: { examLayout: 'clasico' }, progress: {} }),
  );
  assert.equal(invalidExamLayout.settings.examLayout, 'moodle');
});
