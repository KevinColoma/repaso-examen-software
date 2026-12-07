#!/usr/bin/env node
/**
 * Convierte Consolidado.txt en data/questions.json.
 *
 * Formato de entrada (bloques separados por línea en blanco):
 *   [Caso de estudio: ...] Pregunta 1. ¿...?
 *   A. ...
 *   B. ...
 *   C. ...
 *   D. ...
 *   ANSWER: C
 *
 * El bloque 110 del archivo original contiene dos preguntas independientes
 * sin línea en blanco entre ellas; el parser las separa por la línea ANSWER.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEFAULT_SOURCE = 'C:/Users/kevoe/Downloads/Consolidado.txt';
const source = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_SOURCE;
const outFile = path.join(ROOT, 'data', 'questions.json');

const AREAS = [
  { id: 'desarrollo', name: 'Desarrollo de software' },
  { id: 'datos', name: 'Datos y sistemas' },
  { id: 'ia', name: 'Inteligencia artificial' },
  { id: 'seguridad', name: 'Seguridad' },
  { id: 'requisitos-ux', name: 'Requisitos y UX' },
  { id: 'investigacion', name: 'Investigación' },
];

const SUBJECTS = [
  { id: 'arquitectura', name: 'Arquitectura de software', area: 'desarrollo' },
  { id: 'microservicios', name: 'Microservicios y SOA', area: 'desarrollo' },
  { id: 'movil', name: 'Desarrollo móvil', area: 'desarrollo' },
  { id: 'web', name: 'Desarrollo web', area: 'desarrollo' },
  { id: 'backend', name: 'Programación backend', area: 'desarrollo' },
  { id: 'videojuegos', name: 'Videojuegos', area: 'desarrollo' },
  { id: 'graficos', name: 'Computación gráfica', area: 'desarrollo' },
  { id: 'pruebas', name: 'Pruebas de software', area: 'desarrollo' },
  { id: 'bases-datos', name: 'Bases de datos', area: 'datos' },
  { id: 'sistemas-informacion', name: 'Sistemas de información', area: 'datos' },
  { id: 'sistemas-operativos', name: 'Sistemas operativos', area: 'datos' },
  { id: 'distribuidos', name: 'Sistemas distribuidos', area: 'datos' },
  { id: 'ia', name: 'Inteligencia artificial', area: 'ia' },
  { id: 'seguridad-software', name: 'Seguridad de software', area: 'seguridad' },
  { id: 'ciberseguridad', name: 'Ciberseguridad', area: 'seguridad' },
  { id: 'requisitos', name: 'Ingeniería de requisitos', area: 'requisitos-ux' },
  { id: 'ux', name: 'UX y usabilidad', area: 'requisitos-ux' },
  { id: 'investigacion', name: 'Metodología de investigación', area: 'investigacion' },
];

const SUBJECT_BY_ID = new Map(SUBJECTS.map((s) => [s.id, s]));
const LETTERS = ['A', 'B', 'C', 'D'];

function subjectForBlock(blockNo, questionNoInBlock) {
  // Las secciones del archivo original están ordenadas por materia.
  if (blockNo <= 10) return 'arquitectura';
  if (blockNo <= 20) return 'ia';
  if (blockNo <= 30) return 'distribuidos';
  if (blockNo <= 40) return 'microservicios';
  if (blockNo <= 50) return 'graficos';
  if (blockNo <= 60) return 'movil';
  if (blockNo <= 75) return 'seguridad-software';
  if (blockNo <= 90) return 'videojuegos';
  if (blockNo <= 95) return 'bases-datos';
  if (blockNo <= 100) return 'backend';
  if (blockNo <= 110) {
    return questionNoInBlock === 1 ? 'requisitos' : 'bases-datos';
  }
  if (blockNo <= 124) return 'ciberseguridad';
  if (blockNo <= 134) return 'ux';
  if (blockNo <= 159) return 'investigacion';
  if (blockNo <= 169) return 'pruebas';
  if (blockNo <= 179) return 'web';
  if (blockNo <= 197) return 'bases-datos';
  if (blockNo <= 199) return 'sistemas-informacion';
  if (blockNo === 208) return 'distribuidos';
  if (blockNo <= 213) return 'sistemas-operativos';
  if (blockNo === 214) return 'ciberseguridad';
  throw new Error(`Bloque sin materia asignada: ${blockNo}`);
}

function splitBlocks(text) {
  return text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((b) => b.split('\n').map((l) => l.trim()).filter(Boolean))
    .filter((b) => b.length > 0);
}

function parseQuestions() {
  if (!fs.existsSync(source)) {
    throw new Error(`No se encontró el archivo fuente: ${source}`);
  }
  const blocks = splitBlocks(fs.readFileSync(source, 'utf8'));
  const questions = [];
  const cases = [];
  const caseIndex = new Map();
  const errors = [];

  blocks.forEach((lines, blockIdx) => {
    const blockNo = blockIdx + 1;
    let current = { preamble: [], options: [], answer: null };
    let questionNoInBlock = 0;

    const finalize = () => {
      if (!current.answer) return;
      questionNoInBlock += 1;
      const where = `bloque ${blockNo}, pregunta ${questionNoInBlock}`;
      if (current.options.length !== 4) {
        errors.push(`${where}: ${current.options.length} opciones (se esperaban 4)`);
      }
      const optionLetters = current.options.map((o) => o.letter.toUpperCase()).join('');
      if (current.options.length === 4 && optionLetters !== 'ABCD') {
        errors.push(`${where}: opciones desordenadas (${optionLetters})`);
      }
      if (current.preamble.length === 0) {
        errors.push(`${where}: sin enunciado`);
      }

      let preamble = [...current.preamble];
      let caseId = null;
      let casePart = null;

      const joined = preamble.join(' ').trim();
      const caseMatch = joined.match(/^\[([\s\S]+?)\]\s*([\s\S]*)$/);
      if (caseMatch) {
        const caseText = caseMatch[1].trim();
        if (!caseIndex.has(caseText)) {
          const titleMatch = caseText.match(/Caso de estudio:\s*([^.]+)\./i);
          const id = `caso-${cases.length + 1}`;
          cases.push({
            id,
            title: titleMatch ? titleMatch[1].trim() : `Caso ${cases.length + 1}`,
            text: caseText,
          });
          caseIndex.set(caseText, id);
        }
        caseId = caseIndex.get(caseText);
        const rest = caseMatch[2].trim();
        const partMatch = rest.match(/^Pregunta\s+(\d+)\.\s*([\s\S]*)$/i);
        if (partMatch) {
          casePart = Number(partMatch[1]);
          preamble = [partMatch[2].trim()];
        } else {
          preamble = [rest];
        }
      }

      let topic = null;
      if (preamble.length > 1) {
        topic = preamble[0];
        preamble = [preamble.slice(1).join(' ')];
      }

      const subjectId = subjectForBlock(blockNo, questionNoInBlock);
      const subject = SUBJECT_BY_ID.get(subjectId);
      const answerIndex = LETTERS.indexOf(current.answer);
      if (answerIndex < 0) {
        errors.push(`${where}: ANSWER inválido (${current.answer})`);
      }

      const options = current.options.map((o) => o.text.trim());
      if (options.some((o) => !o)) errors.push(`${where}: opción vacía`);

      const q = {
        id: `q${String(questions.length + 1).padStart(3, '0')}`,
        number: questions.length + 1,
        subject: subjectId,
        subjectName: subject.name,
        area: subject.area,
        sourceBlock: blockNo,
        topic,
        caseId,
        casePart,
        question: preamble.join(' ').trim(),
        options,
        answer: answerIndex,
      };
      questions.push(q);
      current = { preamble: [], options: [], answer: null };
    };

    for (const line of lines) {
      const answerMatch = line.match(/^ANSWER\s*:?\s*([A-D])\s*[.)]?\s*$/i);
      if (answerMatch) {
        current.answer = answerMatch[1].toUpperCase();
        finalize();
        continue;
      }

      const optionMatch = line.match(/^([A-Da-d])[.)]\s*(.+)$/);
      if (optionMatch && current.preamble.length > 0 && current.options.length < 4) {
        current.options.push({ letter: optionMatch[1], text: optionMatch[2].trim() });
        continue;
      }

      if (current.options.length > 0) {
        // Continuación excepcional de la última opción.
        current.options[current.options.length - 1].text += ` ${line}`;
      } else {
        current.preamble.push(line);
      }
    }

    if (current.preamble.length || current.options.length || current.answer) {
      errors.push(`bloque ${blockNo}: quedó contenido sin ANSWER al final`);
    }
  });

  if (errors.length) {
    console.error('Errores de parseo:');
    errors.forEach((e) => console.error(' -', e));
    process.exitCode = 1;
  }

  // Completar conteos por materia y área.
  const subjects = SUBJECTS.map((s) => ({
    ...s,
    count: questions.filter((q) => q.subject === s.id).length,
  }));
  const areas = AREAS.map((a) => ({
    ...a,
    count: questions.filter((q) => q.area === a.id).length,
  }));

  const output = {
    meta: {
      title: 'Banco de preguntas consolidado',
      description: 'Preguntas de repaso con respuesta única, organizadas por área y materia.',
      source: path.basename(source),
      generatedAt: new Date().toISOString(),
      total: questions.length,
      areas,
      subjects,
    },
    cases,
    questions,
  };

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log(`OK: ${questions.length} preguntas, ${cases.length} caso(s), ${subjects.length} materias.`);
  console.log(`Escrito: ${outFile}`);
  return output;
}

parseQuestions();
