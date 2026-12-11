import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { highlightText, matchesSearch, normalizeSearchText } from '../js/utils.js';

const data = JSON.parse(fs.readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));

test('la búsqueda ignora mayúsculas y tildes', () => {
  assert.equal(normalizeSearchText('Programación'), 'programacion');
  assert.ok(matchesSearch('¿Qué es el diseño de software?', 'diseno'));
  assert.ok(matchesSearch('¿Qué es el diseño de software?', 'DISENO'));
  assert.ok(matchesSearch('Patrón Observer', 'patron observer'));
  assert.ok(matchesSearch('Patrón Observer', 'observer patron'));
});

test('la búsqueda exige todas las palabras', () => {
  assert.ok(matchesSearch('Arquitectura de software en tres capas', 'arquitectura capas'));
  assert.equal(matchesSearch('Arquitectura de software en tres capas', 'arquitectura base datos'), false);
  assert.equal(matchesSearch('cualquier texto', ''), true);
});

test('se puede buscar por enunciado, respuesta y materia', () => {
  const q = data.questions.find((item) => item.options[item.answer].includes('sujeto notifique'));
  const haystack = `${q.question} ${q.options[q.answer]} ${q.subjectName}`;
  assert.ok(matchesSearch(haystack, 'observer'));
  assert.ok(matchesSearch(haystack, 'sujeto notifique'));
  assert.ok(matchesSearch(haystack, 'arquitectura'));
});

test('el resaltado conserva tildes y escapa HTML', () => {
  const marked = highlightText('Programación y diseño', 'programacion diseno');
  assert.ok(marked.includes('<mark>Programación</mark>'));
  assert.ok(marked.includes('<mark>diseño</mark>'));
  assert.equal(highlightText('a < b', 'b'), 'a &lt; <mark>b</mark>');
  assert.equal(highlightText('texto', ''), 'texto');
});
