import { DAY_MS, MINUTE_MS, clamp, localDateKey, shuffle } from './utils.js?v=1.7.1';

export const EASE_DEFAULT = 2.5;
export const EASE_MIN = 1.3;
export const EASE_MAX = 2.8;
export const NEW_LIMIT_DEFAULT = 10;
export const WRONG_RETRY_MINUTES = 10;

export function emptyProgress(now = Date.now()) {
  return {
    seen: 0,
    correct: 0,
    wrong: 0,
    streak: 0,
    ease: EASE_DEFAULT,
    interval: 0,
    reps: 0,
    lapses: 0,
    due: now,
    last: null,
  };
}

export function normalizeProgress(raw, now = Date.now()) {
  const base = emptyProgress(now);
  if (!raw || typeof raw !== 'object') return base;
  const number = (value, fallback) =>
    Number.isFinite(Number(value)) ? Number(value) : fallback;
  return {
    seen: Math.max(0, Math.round(number(raw.seen, base.seen))),
    correct: Math.max(0, Math.round(number(raw.correct, base.correct))),
    wrong: Math.max(0, Math.round(number(raw.wrong, base.wrong))),
    streak: Math.max(0, Math.round(number(raw.streak, base.streak))),
    ease: clamp(number(raw.ease, base.ease), EASE_MIN, EASE_MAX),
    interval: Math.max(0, number(raw.interval, base.interval)),
    reps: Math.max(0, Math.round(number(raw.reps, base.reps))),
    lapses: Math.max(0, Math.round(number(raw.lapses, base.lapses))),
    due: number(raw.due, base.due),
    last: Number.isFinite(Number(raw.last)) ? Number(raw.last) : null,
  };
}

/**
 * Programa una respuesta. Acierto: 1 día, 3 días y luego intervalos crecientes.
 * Fallo: vuelve en 10 minutos y baja la facilidad (estilo Anki simplificado).
 */
export function review(rawProgress, correct, now = Date.now()) {
  const progress = normalizeProgress(rawProgress, now);
  const next = { ...progress, seen: progress.seen + 1, last: now };

  if (correct) {
    next.correct += 1;
    next.streak += 1;
    next.reps += 1;
    if (next.reps === 1) next.interval = 1;
    else if (next.reps === 2) next.interval = 3;
    else next.interval = Math.max(1, Math.round((progress.interval || 1) * progress.ease));
    next.ease = clamp(progress.ease + 0.05, EASE_MIN, EASE_MAX);
    next.due = now + next.interval * DAY_MS;
  } else {
    next.wrong += 1;
    next.streak = 0;
    next.reps = 0;
    next.lapses += 1;
    next.interval = WRONG_RETRY_MINUTES / (24 * 60);
    next.ease = clamp(progress.ease - 0.2, EASE_MIN, EASE_MAX);
    next.due = now + WRONG_RETRY_MINUTES * MINUTE_MS;
  }

  return next;
}

export function isSeen(progress) {
  return Boolean(progress && progress.seen > 0);
}

export function isDue(progress, now = Date.now()) {
  return isSeen(progress) && progress.due <= now;
}

export function isMastered(progress) {
  return Boolean(progress && progress.interval >= 7);
}

export function countSrs(db, state, { now = Date.now(), newLimit = NEW_LIMIT_DEFAULT } = {}) {
  let due = 0;
  let fresh = 0;
  for (const question of db.questions) {
    const progress = state.progress[question.id];
    if (!isSeen(progress)) fresh += 1;
    else if (progress.due <= now) due += 1;
  }
  return {
    due,
    new: fresh,
    newInQueue: Math.min(fresh, newLimit),
    total: due + Math.min(fresh, newLimit),
  };
}

export function buildSrsQueue(
  db,
  state,
  { now = Date.now(), newLimit = NEW_LIMIT_DEFAULT, dueLimit = Number.POSITIVE_INFINITY } = {},
) {
  const due = [];
  const fresh = [];
  for (const question of db.questions) {
    const progress = state.progress[question.id];
    if (!isSeen(progress)) fresh.push(question);
    else if (progress.due <= now) due.push({ question, due: progress.due });
  }
  due.sort((a, b) => a.due - b.due);
  const reviewQuestions = due.slice(0, Math.max(0, dueLimit));
  const newQuestions = shuffle(fresh).slice(0, Math.max(0, newLimit));
  return [
    ...reviewQuestions.map((item) => ({ question: item.question, kind: 'due' })),
    ...newQuestions.map((question) => ({ question, kind: 'new' })),
  ];
}

export function computeStreak(days = {}, now = Date.now()) {
  const cursor = new Date(now);
  cursor.setHours(12, 0, 0, 0);
  if (!days[localDateKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days[localDateKey(cursor)] > 0) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function computeGlobalStats(db, state, now = Date.now()) {
  let seen = 0;
  let mastered = 0;
  let due = 0;
  let answers = 0;
  let correct = 0;

  for (const question of db.questions) {
    const progress = state.progress[question.id];
    if (!isSeen(progress)) continue;
    seen += 1;
    answers += progress.seen;
    correct += progress.correct;
    if (isMastered(progress)) mastered += 1;
    if (progress.due <= now) due += 1;
  }

  const total = db.questions.length;
  return {
    total,
    seen,
    newCount: total - seen,
    mastered,
    due,
    answers,
    correct,
    accuracy: answers > 0 ? correct / answers : null,
    streak: computeStreak(state.days, now),
    today: state.days[localDateKey(new Date(now))] || 0,
    coverage: total > 0 ? seen / total : 0,
  };
}

export function computeSubjectStats(db, state, now = Date.now()) {
  return db.meta.subjects.map((subject) => {
    const questions = db.questions.filter((q) => q.subject === subject.id);
    let seen = 0;
    let answers = 0;
    let correct = 0;
    let mastered = 0;
    let due = 0;
    for (const question of questions) {
      const progress = state.progress[question.id];
      if (!isSeen(progress)) continue;
      seen += 1;
      answers += progress.seen;
      correct += progress.correct;
      if (isMastered(progress)) mastered += 1;
      if (progress.due <= now) due += 1;
    }
    return {
      ...subject,
      total: questions.length,
      seen,
      answers,
      correct,
      mastered,
      due,
      accuracy: answers > 0 ? correct / answers : null,
      coverage: questions.length > 0 ? seen / questions.length : 0,
    };
  });
}

export function computeAreaStats(db, state, now = Date.now()) {
  const subjects = computeSubjectStats(db, state, now);
  return db.meta.areas.map((area) => {
    const list = subjects.filter((s) => s.area === area.id);
    const total = list.reduce((sum, s) => sum + s.total, 0);
    const seen = list.reduce((sum, s) => sum + s.seen, 0);
    const answers = list.reduce((sum, s) => sum + s.answers, 0);
    const correct = list.reduce((sum, s) => sum + s.correct, 0);
    const mastered = list.reduce((sum, s) => sum + s.mastered, 0);
    const due = list.reduce((sum, s) => sum + s.due, 0);
    return {
      ...area,
      total,
      seen,
      answers,
      correct,
      mastered,
      due,
      accuracy: answers > 0 ? correct / answers : null,
      coverage: total > 0 ? seen / total : 0,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Plan hacia el examen final                                          */
/* ------------------------------------------------------------------ */

// Jueves 17 de diciembre de 2026, 13:00 (Ecuador, UTC-5).
export const DEFAULT_EXAM_AT = 1_797_530_400_000;

const EXAM_PHASES = {
  base: {
    label: 'Base',
    total: 40,
    minNew: 20,
    exam: 'Simulacro de 20 preguntas · 30 min',
    tip: 'Cubre las nuevas de hoy y repasa lo que ya vence.',
  },
  moderado: {
    label: 'Moderado',
    total: 50,
    minNew: 25,
    exam: 'Simulacro de 30 preguntas · 45 min',
    tip: 'Sube el ritmo: más nuevas y un simulacro corto.',
  },
  fuerte: {
    label: 'Fuerte',
    total: 65,
    minNew: 30,
    exam: 'Simulacro de 40 preguntas · 60 min',
    tip: 'Semana clave: nuevas, repasos y un simulacro completo.',
  },
  intensivo: {
    label: 'Intensivo',
    total: 85,
    minNew: 35,
    exam: 'Simulacro de 40 preguntas · 45 min',
    tip: 'Prioriza las falladas y practica con tiempo real.',
  },
  final: {
    label: 'Último repaso',
    total: 100,
    minNew: 20,
    exam: 'Simulacro final de 40 preguntas · 45 min',
    tip: 'Último día: repasa falladas; no estrenes material nuevo.',
  },
  examday: {
    label: 'Día del examen',
    total: 40,
    minNew: 0,
    exam: 'Repaso rápido de 20 preguntas',
    tip: 'Día del examen: repaso ligero, hidrátate y descansa.',
  },
  post: {
    label: 'Finalizado',
    total: 0,
    minNew: 0,
    exam: 'Práctica libre',
    tip: 'El examen ya pasó. Puedes seguir practicando.',
  },
};

/**
 * Días de calendario que faltan para el examen. 0 = es hoy, -1 = ya pasó.
 */
export function daysUntilExam(examAt, now = Date.now()) {
  if (!Number.isFinite(Number(examAt))) return null;
  const exam = new Date(Number(examAt));
  const today = new Date(now);
  const examDay = Date.UTC(exam.getFullYear(), exam.getMonth(), exam.getDate());
  const todayDay = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((examDay - todayDay) / DAY_MS);
}

/**
 * Calcula el plan diario. La cantidad de preguntas nuevas sube si el examen
 * se acerca o si el estudiante va retrasado con la cobertura; los repasos
 * vencidos ocupan el resto de la meta diaria.
 */
export function getExamPlan(db, state, now = Date.now()) {
  const examAt = Number(state.settings?.examAt) || DEFAULT_EXAM_AT;
  const daysLeft = daysUntilExam(examAt, now);
  const passed = now > examAt;

  let phaseKey = 'base';
  if (passed) phaseKey = 'post';
  else if (daysLeft === 0) phaseKey = 'examday';
  else if (daysLeft === 1) phaseKey = 'final';
  else if (daysLeft <= 3) phaseKey = 'intensivo';
  else if (daysLeft <= 6) phaseKey = 'fuerte';
  else if (daysLeft <= 9) phaseKey = 'moderado';

  const phase = EXAM_PHASES[phaseKey];
  const counts = countSrs(db, state, { now, newLimit: 0 });
  const unseen = counts.new;
  const due = counts.due;
  const coverageNew = daysLeft && daysLeft > 0 ? Math.ceil(unseen / daysLeft) : 0;

  let newTarget = 0;
  if (phaseKey !== 'examday' && phaseKey !== 'post' && daysLeft > 0) {
    newTarget = Math.min(unseen, Math.max(phase.minNew, coverageNew));
    newTarget = Math.min(newTarget, 60, Math.max(0, phase.total - 10));
  }

  const reviewTarget = Math.min(due, Math.max(0, phase.total - newTarget));
  const totalTarget = newTarget + reviewTarget;
  const today = localDateKey(new Date(now));
  const answeredToday = state.days?.[today] || 0;
  const newToday = state.newDays?.[today] || 0;
  const total = db.questions.length;
  const seen = total - unseen;
  const projectedSeen = passed
    ? seen
    : Math.min(total, seen + newTarget * Math.max(0, daysLeft || 0));
  const newDone = newTarget === 0 || newToday >= newTarget;
  const totalDone = totalTarget === 0 || answeredToday >= totalTarget;

  return {
    examAt,
    daysLeft,
    passed,
    phase: phaseKey,
    label: phase.label,
    tip: phase.tip,
    examRecommendation: phase.exam,
    total,
    seen,
    unseen,
    due,
    newTarget,
    reviewTarget,
    totalTarget,
    answeredToday,
    newToday,
    newProgress: newTarget > 0 ? Math.min(1, newToday / newTarget) : 1,
    progress: totalTarget > 0 ? Math.min(1, answeredToday / totalTarget) : 1,
    completed: newDone && totalDone,
    estimatedMinutes: Math.max(1, Math.round(totalTarget * 1.25)),
    projectedCoverage: total > 0 ? projectedSeen / total : 0,
  };
}
