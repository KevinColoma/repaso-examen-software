#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'questions.json'), 'utf8'));
const qs = data.questions;
const errors = [];
const warnings = [];

const norm = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const ids = new Set();
const texts = new Map();
const answerDist = { A: 0, B: 0, C: 0, D: 0 };
const subjectIds = new Set(data.meta.subjects.map((s) => s.id));
const caseIds = new Set(data.cases.map((c) => c.id));

for (const q of qs) {
  if (ids.has(q.id)) errors.push(`ID duplicado: ${q.id}`);
  ids.add(q.id);
  if (!subjectIds.has(q.subject)) errors.push(`${q.id}: materia desconocida ${q.subject}`);
  if (!q.question || !q.question.trim()) errors.push(`${q.id}: enunciado vacío`);
  if (!Array.isArray(q.options) || q.options.length !== 4) {
    errors.push(`${q.id}: ${q.options?.length} opciones`);
  }
  if (q.options?.some((o) => !o || !o.trim())) errors.push(`${q.id}: opción vacía`);
  if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) {
    errors.push(`${q.id}: respuesta inválida ${q.answer}`);
  } else {
    answerDist['ABCD'[q.answer]] += 1;
  }
  if (q.caseId && !caseIds.has(q.caseId)) errors.push(`${q.id}: caso inexistente ${q.caseId}`);
  if (q.caseId && !q.casePart) warnings.push(`${q.id}: caso sin número de parte`);
  if (!q.caseId && q.casePart) errors.push(`${q.id}: parte de caso sin caso`);

  const key = norm(q.question);
  if (texts.has(key)) warnings.push(`Enunciado repetido: ${q.id} y ${texts.get(key)}`);
  else texts.set(key, q.id);

  if (q.question.includes('\uFFFD')) errors.push(`${q.id}: carácter de reemplazo en el texto`);
  if (q.question.includes('[Caso')) errors.push(`${q.id}: quedó el corchete del caso`);
  if (/^Pregunta\s+\d+\./i.test(q.question)) errors.push(`${q.id}: quedó el prefijo Pregunta N.`);
}

if (data.meta.total !== qs.length) errors.push(`meta.total ${data.meta.total} != ${qs.length}`);
if (qs.length !== 215) errors.push(`Se esperaban 215 preguntas y hay ${qs.length}`);

const bySubject = new Map();
const byArea = new Map();
for (const q of qs) {
  bySubject.set(q.subject, (bySubject.get(q.subject) || 0) + 1);
  byArea.set(q.area, (byArea.get(q.area) || 0) + 1);
}
for (const s of data.meta.subjects) {
  if ((bySubject.get(s.id) || 0) !== s.count) errors.push(`Conteo de ${s.name}: meta ${s.count}, real ${bySubject.get(s.id)}`);
}
for (const a of data.meta.areas) {
  if ((byArea.get(a.id) || 0) !== a.count) errors.push(`Conteo del área ${a.name}: meta ${a.count}, real ${byArea.get(a.id)}`);
}

const caseQ = qs.filter((q) => q.caseId);
const longest = qs.reduce((a, b) => (b.question.length > a.question.length ? b : a));
const longestOption = qs.reduce((best, q) => {
  const n = Math.max(...q.options.map((o) => o.length));
  return n > best.n ? { n, q } : best;
}, { n: 0, q: null });

const lines = [];
lines.push('# Informe de validación');
lines.push('');
lines.push(`- Preguntas totales: **${qs.length}**`);
lines.push(`- Casos de estudio: **${data.cases.length}** (${caseQ.length} preguntas asociadas)`);
lines.push(`- Materias: **${data.meta.subjects.length}** en **${data.meta.areas.length}** áreas`);
lines.push(`- Distribución de respuestas: A=${answerDist.A}, B=${answerDist.B}, C=${answerDist.C}, D=${answerDist.D}`);
lines.push(`- Enunciado más largo: ${longest.id} (${longest.question.length} caracteres)`);
lines.push(`- Opción más larga: ${longestOption.q.id} (${longestOption.n} caracteres)`);
lines.push('');
lines.push('## Preguntas por área y materia');
lines.push('');
for (const area of data.meta.areas) {
  lines.push(`### ${area.name} (${area.count})`);
  for (const s of data.meta.subjects.filter((x) => x.area === area.id)) {
    lines.push(`- ${s.name}: ${s.count}`);
  }
  lines.push('');
}
lines.push('## Casos de estudio');
lines.push('');
for (const c of data.cases) {
  lines.push(`- **${c.title}** (${c.id}): ${c.text.length} caracteres, ${caseQ.filter((q) => q.caseId === c.id).length} preguntas.`);
}
lines.push('');
lines.push('## Primer y último enunciado por materia');
lines.push('');
for (const s of data.meta.subjects) {
  const list = qs.filter((q) => q.subject === s.id);
  const first = list[0];
  const last = list[list.length - 1];
  lines.push(`### ${s.name}`);
  lines.push(`- ${first.id}: ${first.question.slice(0, 130)}${first.question.length > 130 ? '…' : ''}`);
  if (list.length > 1) {
    lines.push(`- ${last.id}: ${last.question.slice(0, 130)}${last.question.length > 130 ? '…' : ''}`);
  }
  lines.push('');
}
if (warnings.length) {
  lines.push('## Advertencias');
  lines.push('');
  warnings.forEach((w) => lines.push(`- ${w}`));
  lines.push('');
}
lines.push('## Resultado');
lines.push('');
lines.push(errors.length === 0 ? '✅ Sin errores estructurales.' : `❌ ${errors.length} error(es):`);
errors.forEach((e) => lines.push(`- ${e}`));

const report = lines.join('\n');
fs.writeFileSync(path.join(ROOT, 'INFORME-VALIDACION.md'), `${report}\n`, 'utf8');

console.log(report);
if (errors.length) process.exitCode = 1;
