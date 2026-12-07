import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const data = JSON.parse(fs.readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));

test('el banco tiene las 215 preguntas exactas', () => {
  assert.equal(data.questions.length, 215);
  assert.equal(data.meta.total, 215);
  assert.equal(data.cases.length, 1);
  assert.equal(data.questions.filter((q) => q.caseId).length, 10);
});

test('cada pregunta tiene cuatro opciones y una respuesta válida', () => {
  for (const q of data.questions) {
    assert.equal(q.options.length, 4, `${q.id} no tiene 4 opciones`);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3, `${q.id} respuesta inválida`);
    assert.ok(q.question.trim().length > 0, `${q.id} sin enunciado`);
    assert.ok(q.options.every((option) => option.trim().length > 0), `${q.id} opción vacía`);
  }
});

test('los conteos por materia y área son consistentes', () => {
  const totalSubjects = data.meta.subjects.reduce((sum, subject) => sum + subject.count, 0);
  const totalAreas = data.meta.areas.reduce((sum, area) => sum + area.count, 0);
  assert.equal(totalSubjects, 215);
  assert.equal(totalAreas, 215);
  for (const subject of data.meta.subjects) {
    const count = data.questions.filter((q) => q.subject === subject.id).length;
    assert.equal(count, subject.count, `Conteo incorrecto en ${subject.name}`);
  }
});

test('no hay enunciados duplicados', () => {
  const normalize = (text) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const seen = new Set();
  for (const q of data.questions) {
    const key = normalize(q.question);
    assert.ok(!seen.has(key), `Enunciado duplicado: ${q.id}`);
    seen.add(key);
  }
});
