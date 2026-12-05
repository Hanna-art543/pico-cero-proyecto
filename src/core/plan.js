/**
 * Plan de estudios (catálogo permanente de la escuela) y periodos académicos.
 * El plan se carga una vez; cada periodo (2026-B, 2027-A…) solo activa los ciclos que le corresponden:
 * A = ciclos impares (I, III, V, VII, IX) · B = ciclos pares (II, IV, VI, VIII, X).
 */
export const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const ORD_ANIO = { primer: 1, segundo: 2, tercer: 3, cuarto: 4, quinto: 5 };
const ORD_SEM = { primer: 1, segundo: 2, tercer: 3, cuarto: 4, quinto: 5, sexto: 6, séptimo: 7, septimo: 7, octavo: 8, noveno: 9, décimo: 10, decimo: 10 };
const quitarTildes = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

const MINUSC = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en', 'a', 'al', 'o', 'u', 'un', 'una', 'para', 'con', 'por']);
const ESPECIAL = { nosql: 'NoSQL', devops: 'DevOps', lego: 'LEGO', ia: 'IA', unsa: 'UNSA', iot: 'IoT' };
/** «GESTIÓN DE PROYECTOS» → «Gestión de Proyectos» (los números romanos se conservan). */
export function titulo(nombre) {
  return nombre.toLowerCase().split(/\s+/).map((w, i) => {
    if (ESPECIAL[w]) return ESPECIAL[w];
    if (/^(i{1,3}|iv|v|vi{1,3}|ix|x)$/.test(w)) return w.toUpperCase();
    if (i > 0 && MINUSC.has(w)) return w;
    return w.charAt(0).toUpperCase() + w.slice(1);
  }).join(' ');
}
/** Siglas para el nombre corto: «Gestión de Proyectos» → «GP». */
export function siglas(nombre) {
  const s = nombre.split(/\s+/).filter((w) => !MINUSC.has(w.toLowerCase()) && !/^\(.*\)$/.test(w)).map((w) => w[0]).join('').toUpperCase().slice(0, 5);
  return s.length >= 2 ? s : nombre.slice(0, 8);
}

/**
 * Lee el plan de estudios en texto plano:
 *   PRIMER AÑO / Primer Semestre / «1. 2501101 | ÁLGEBRA LINEAL | 4 créditos» ((E) al final del nombre = electivo).
 * Devuelve { ok, errores[{linea,msg}], avisos[], plan:{ciclos[{n,romano,anio,cursos[]}], cursos[]} }.
 */
export function parsePlan(texto) {
  const errores = [], avisos = [], ciclos = [], cursos = [], codigos = new Map();
  let anio = null, ciclo = null;
  String(texto || '').replace(/^﻿/, '').split(/\r?\n/).forEach((raw, i) => {
    const ln = i + 1, l = raw.trim();
    if (!l || l.startsWith('```') || /^\[cite/i.test(l)) return;
    const err = (msg) => errores.push({ linea: ln, msg, texto: l });
    let m = quitarTildes(l).toLowerCase().match(/^(primer|segundo|tercer|cuarto|quinto)\s+ano$/);
    if (m) { anio = ORD_ANIO[m[1]]; ciclo = null; return; }
    m = quitarTildes(l).toLowerCase().match(/^(primer|segundo|tercer|cuarto|quinto|sexto|septimo|octavo|noveno|decimo)\s+semestre$/);
    if (m) {
      const n = ORD_SEM[m[1]];
      if (anio == null) return err('el semestre aparece antes de indicar el año');
      if (Math.ceil(n / 2) !== anio) return err(`el ${m[1]} semestre no pertenece al año ${anio}`);
      if (ciclos.some((c) => c.n === n)) return err(`el semestre ${n} está repetido`);
      ciclo = { n, romano: ROMANOS[n - 1], anio, cursos: [] }; ciclos.push(ciclo); return;
    }
    m = l.match(/^\d+\.\s*(\d+)\s*\|\s*(.+?)\s*\|\s*(\d+)\s*cr[eé]ditos?\s*$/i);
    if (m) {
      if (!ciclo) return err('hay un curso fuera de un semestre');
      const codigo = m[1], cr = +m[3]; let nombre = m[2].trim(); const electivo = /\(E\)\s*$/i.test(nombre);
      if (electivo) nombre = nombre.replace(/\s*\(E\)\s*$/i, '');
      if (codigo.length !== 7) avisos.push({ linea: ln, msg: `el código ${codigo} no tiene 7 dígitos` });
      if (codigos.has(codigo)) return err(`el código ${codigo} está repetido (línea ${codigos.get(codigo)})`);
      if (cr < 0 || cr > 10) return err(`créditos fuera de rango (${cr})`);
      codigos.set(codigo, ln);
      const c = { codigo, nombre: titulo(nombre), nombreOriginal: nombre, cr, electivo, ciclo: ciclo.n, anio: ciclo.anio };
      ciclo.cursos.push(c); cursos.push(c); return;
    }
    err('línea no reconocida (se esperaba «PRIMER AÑO», «Primer Semestre» o «1. 2501101 | NOMBRE | 4 créditos»)');
  });
  if (!ciclos.length) errores.push({ linea: 0, msg: 'no se encontró ningún semestre con cursos' });
  ciclos.forEach((c) => { if (!c.cursos.length) avisos.push({ linea: 0, msg: `el ciclo ${c.romano} no tiene cursos` }); });
  return { ok: !errores.length, errores, avisos, plan: { ciclos, cursos } };
}

/** Periodo «AAAA-A» o «AAAA-B»: indica qué ciclos del plan se dictan. Devuelve null si el id no sigue ese formato. */
export function infoPeriodo(id) {
  const m = /^(\d{4})-([AB])$/i.exec(String(id || '').trim());
  if (!m) return null;
  const letra = m[2].toUpperCase(), par = letra === 'B';
  return { anio: +m[1], letra, ciclos: par ? [2, 4, 6, 8, 10] : [1, 3, 5, 7, 9], etiqueta: par ? 'pares' : 'impares' };
}
export const nombrePeriodo = (id) => { const p = infoPeriodo(id); return p ? `Periodo ${id} (ciclos ${p.etiqueta})` : `Periodo ${id}`; };
export const etiquetaCiclo = (n) => `Año ${Math.ceil(n / 2)} · Ciclo ${ROMANOS[n - 1]}`;

/** Curso del periodo que corresponde a un curso del plan (se enlazan por código). */
export const ofertaDe = (db, pc) => db.cursos.find((c) => c.codigo === pc.codigo) || null;
/** Datos de un curso del periodo creado a partir del plan. */
export const cursoDesdePlan = (pc, docentes = []) => ({
  id: pc.codigo, nombre: pc.nombre, corto: siglas(pc.nombre), codigo: pc.codigo, cr: pc.cr, docentes, horario: '', externo: false, planCodigo: pc.codigo, ciclo: pc.ciclo, electivo: pc.electivo,
});
