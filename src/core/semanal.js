// Encuesta semanal del semestre (periodo A o B): «¿Qué tal fue tu semana?» de 1 a 5, contestada al cerrar la semana.
// La carga académica que ve coordinación sale solo de estas respuestas (promedio de todos los estudiantes del semestre).
import { addDays } from './dates.js';
import { infoPeriodo } from './plan.js';

export const SEMANAL_ABRE = 4;   // viernes de la semana (lunes + 4)
export const SEMANAL_CIERRA = 6; // domingo de la semana

/** «Semestre B», «Semestre A»: la encuesta es de todos los estudiantes matriculados en el periodo. */
export const etiquetaSemestre = (id) => { const p = infoPeriodo(id); return p ? `Semestre ${p.letra}` : `Semestre ${id}`; };

/** Semanas del semestre: lunes a domingo; la encuesta se abre el viernes y cierra el domingo. */
export function semanasSem(db) {
  const r = [];
  for (let ini = db.sem.inicio, n = 1; ini <= db.sem.fin; ini = addDays(ini, 7), n++)
    r.push({ n, ini, fin: addDays(ini, 6), abre: addDays(ini, SEMANAL_ABRE), cierra: addDays(ini, SEMANAL_CIERRA) });
  return r;
}
export const estadoSemanal = (w, hoy) => (hoy < w.abre ? 'programada' : hoy <= w.cierra ? 'abierta' : 'cerrada');
export const semanaAbierta = (db, hoy) => semanasSem(db).find((w) => estadoSemanal(w, hoy) === 'abierta') || null;
export const proximaSemanal = (db, hoy) => semanasSem(db).find((w) => hoy < w.abre) || null;

export const regSemanal = (db, ini) => { const r = db.semanal && db.semanal[ini]; return r && Array.isArray(r.resp) ? r : { resp: [], part: [] }; };
export function statsSemanal(db, ini) {
  const N = db.estudiantes.length, R = regSemanal(db, ini).resp, n = R.length;
  return { N, n, part: N ? n / N : 0, prom: n ? R.reduce((a, b) => a + b, 0) / n : null,
    dist: [1, 2, 3, 4, 5].map((k) => R.filter((x) => x === k).length) };
}
/** Lectura de referencia del promedio semanal (misma escala que las encuestas por actividad). */
export const lecturaSemanal = (p) => (p == null ? { nivel: 'nd', t: 'Sin respuestas' } : p < 2.5 ? { nivel: 'baja', t: 'Carga baja' } : p < 3.5 ? { nivel: 'moderada', t: 'Carga moderada' } : { nivel: 'alta', t: 'Carga alta' });
