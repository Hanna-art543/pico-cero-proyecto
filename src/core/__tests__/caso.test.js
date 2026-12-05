import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseTxt, construirDB, recomendar, PRM_DEF, dijkstra } from '../index.js';

const txt = readFileSync(new URL('./fixtures/caso.txt', import.meta.url), 'utf8');
const r = parseTxt(txt);
const db = construirDB(r.datos);
const q = { ...r.datos.programar, docente: 'DC' };
const R = recomendar(db, q, { ...PRM_DEF, ...r.datos.params });

test('el archivo del caso se lee sin errores', () => assert.equal(r.ok, true, JSON.stringify(r.errores)));

test('PDF2 §5.6: costos por día (42, 41, 76, 45, 122)', () => {
  const esperado = { '2026-11-16': 42, '2026-11-17': 41, '2026-11-18': 76, '2026-11-19': 45, '2026-11-20': 122 };
  for (const [d, c] of Object.entries(esperado)) assert.ok(Math.abs(R.por[d].costo - c) < 1e-9, `${d}: ${R.por[d]?.costo}`);
});
test('PDF2 §5.6: recomienda el martes con costo 41', () => {
  assert.equal(R.mejor, '2026-11-17'); assert.equal(R.dj.dist.F, 41);
});
test('PDF2 §4: carga del grupo por día (10, 20, 50, 30, 70 %)', () => {
  const antes = Object.fromEntries(R.cand.map((c) => [c.d, Math.round(c.antes)]));
  assert.deepEqual(antes, { '2026-11-16': 10, '2026-11-17': 20, '2026-11-18': 50, '2026-11-19': 30, '2026-11-20': 70 });
});
test('PDF2 §5.6: el miércoles deja 1 sobrecargado y el viernes 2', () => {
  assert.equal(R.por['2026-11-18'].nsob, 1); assert.equal(R.por['2026-11-20'].nsob, 2);
});
test('sin fecha válida: no inventa una propuesta (PDF1 §9)', () => {
  const R2 = recomendar(db, { ...q, docente: 'DC' }, { ...PRM_DEF, W: 0 }, '2026-12-01');
  assert.equal(R2.sinFechaValida, true); assert.equal(R2.mejor, null);
});
test('Dijkstra genérico: camino más corto en un grafo pequeño', () => {
  const g = { nodes: ['A', 'B', 'C'], adj: { A: [['B', 5], ['C', 1]], C: [['B', 1]], B: [] } };
  assert.equal(dijkstra(g, 'A').dist.B, 2);
});

import { parsePlan, infoPeriodo, etiquetaCiclo, titulo, siglas, ofertaDe, cursoDesdePlan } from '../index.js';
const planTxt = readFileSync(new URL('./fixtures/plan_estudios.txt', import.meta.url), 'utf8');
test('plan de estudios: 10 ciclos, 87 cursos, 24 electivos', () => {
  const r = parsePlan(planTxt);
  assert.equal(r.ok, true, JSON.stringify(r.errores));
  assert.deepEqual(r.plan.ciclos.map((c) => c.cursos.length), [7, 7, 8, 7, 8, 7, 7, 12, 13, 11]);
  assert.equal(r.plan.cursos.length, 87);
  assert.equal(r.plan.cursos.filter((c) => c.electivo).length, 24);
  assert.equal(new Set(r.plan.cursos.map((c) => c.codigo)).size, 87);
  const ihc = r.plan.cursos.find((c) => c.codigo === '2502226');
  assert.deepEqual([ihc.nombre, ihc.cr, ihc.ciclo, ihc.anio], ['Interacción Humano Computador', 3, 4, 2]);
});
test('plan: detecta códigos repetidos, semestre fuera de año y líneas raras', () => {
  const r = parsePlan('PRIMER AÑO\nTercer Semestre\n1. 2501101 | A | 4 créditos\nPrimer Semestre\n1. 2501101 | B | 4 créditos\nhola');
  assert.equal(r.ok, false);
  assert.equal(r.errores.length, 3);
});
test('periodos: A = ciclos impares, B = pares', () => {
  assert.deepEqual(infoPeriodo('2026-B').ciclos, [2, 4, 6, 8, 10]);
  assert.deepEqual(infoPeriodo('2027-a').ciclos, [1, 3, 5, 7, 9]);
  assert.equal(infoPeriodo('2026'), null);
  assert.equal(etiquetaCiclo(4), 'Año 2 · Ciclo IV');
});
test('títulos y siglas', () => {
  assert.equal(titulo('MANTENIMIENTO, CONFIGURACIÓN, DESPLIEGUE Y EVOLUCIÓN DE SOFTWARE'), 'Mantenimiento, Configuración, Despliegue y Evolución de Software');
  assert.equal(titulo('BASE DE DATOS NOSQL'), 'Base de Datos NoSQL');
  assert.equal(titulo('ESTRUCTURAS DISCRETAS II'), 'Estructuras Discretas II');
  assert.equal(siglas('Gestión de Proyectos'), 'GP');
});
test('el curso del periodo se enlaza con el plan por código', () => {
  const pc = parsePlan(planTxt).plan.cursos.find((c) => c.codigo === '2504252');
  const c = cursoDesdePlan(pc, ['WB']);
  assert.equal(ofertaDe({ cursos: [c] }, pc).id, '2504252');
  assert.equal(ofertaDe({ cursos: [] }, pc), null);
});

import { parseSilabo, validarSilabo } from '../index.js';
test('sílabo .txt: válidas, límite de exámenes y fuera de semestre', () => {
  const db = construirDB(parseTxt(readFileSync(new URL('../../data/semestre_2026B.txt', import.meta.url), 'utf8')).datos);
  const sil = readFileSync(new URL('../../data/silabo_ejemplo_IHC.txt', import.meta.url), 'utf8');
  const p = parseSilabo(sil); assert.ok(p.ok);
  const r = validarSilabo(db, p);
  assert.equal(r.curso.corto.length > 0, true);
  assert.deepEqual(r.filas.map((f) => !!f.act), [true, true, false, false]);
  assert.ok(r.validas.every((a) => a.origen === 'silabo'));
  assert.ok(validarSilabo(db, p, 'otro').errores.length);
  assert.equal(parseSilabo('EVALUACION|a|examen|2026-12-01').ok, false);
});

import { cicloEstudiante, ciclosActivos, semanasSem, estadoSemanal, statsSemanal } from '../index.js';
test('encuesta semanal: ciclo del estudiante, ventana viernes–domingo y promedio', () => {
  const db = construirDB(parseTxt(readFileSync(new URL('../../data/semestre_2026B.txt', import.meta.url), 'utf8')).datos);
  const plan = parsePlan(planTxt).plan;
  assert.deepEqual(ciclosActivos(plan, db), [4]);
  assert.equal(cicloEstudiante(plan, db, db.estudiantes[0]), 4);
  const w = semanasSem(db)[0];
  assert.equal(estadoSemanal(w, w.ini), 'programada'); assert.equal(estadoSemanal(w, w.abre), 'abierta');
  assert.equal(estadoSemanal(w, w.cierra), 'abierta'); assert.equal(estadoSemanal(w, '2026-09-01'), 'cerrada');
  db.semanal = { [w.ini]: { 4: { resp: [2, 4], part: ['E01', 'E02'] } } };
  const st = statsSemanal(plan, db, w.ini, 4); assert.equal(st.prom, 3); assert.equal(st.N, 12);
});
