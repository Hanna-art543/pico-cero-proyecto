// Encuesta semanal por semestre (ciclo): «¿Qué tal fue tu semana?» de 1 a 5, contestada al cerrar la semana.
// La carga académica que ve coordinación sale solo de estas respuestas (promedio de todos los estudiantes del ciclo).
import { addDays } from './dates.js';

export const SEMANAL_ABRE = 4;   // viernes de la semana (lunes + 4)
export const SEMANAL_CIERRA = 6; // domingo de la semana

/** Ciclo de un curso del periodo: el propio o el que indica el plan de estudios por código. */
export function cicloCurso(plan, c) {
  if (c.ciclo) return c.ciclo;
  return plan?.cursos?.find((p) => p.codigo === c.codigo)?.ciclo || null;
}
/** Ciclo de un estudiante: el más frecuente entre sus cursos. */
export function cicloEstudiante(plan, db, est) {
  const cuenta = {};
  (est.cursos || []).forEach((id) => {
    const c = db.cursos.find((x) => x.id === id), n = c && cicloCurso(plan, c);
    if (n) cuenta[n] = (cuenta[n] || 0) + 1;
  });
  const l = Object.entries(cuenta).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  return l.length ? +l[0][0] : null;
}
/** Ciclos presentes en el periodo (con al menos un estudiante), ordenados. */
export function ciclosActivos(plan, db) {
  return [...new Set(db.estudiantes.map((s) => cicloEstudiante(plan, db, s)).filter(Boolean))].sort((a, b) => a - b);
}
export const estudiantesDeCiclo = (plan, db, n) => db.estudiantes.filter((s) => cicloEstudiante(plan, db, s) === n);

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

export const regSemanal = (db, ini, ciclo) => (db.semanal && db.semanal[ini] && db.semanal[ini][ciclo]) || { resp: [], part: [] };
export function statsSemanal(plan, db, ini, ciclo) {
  const N = estudiantesDeCiclo(plan, db, ciclo).length, R = regSemanal(db, ini, ciclo).resp, n = R.length;
  return { N, n, part: N ? n / N : 0, prom: n ? R.reduce((a, b) => a + b, 0) / n : null,
    dist: [1, 2, 3, 4, 5].map((k) => R.filter((x) => x === k).length) };
}
/** Lectura de referencia del promedio semanal (misma escala que las encuestas por actividad). */
export const lecturaSemanal = (p) => (p == null ? { nivel: 'nd', t: 'Sin respuestas' } : p < 2.5 ? { nivel: 'baja', t: 'Carga baja' } : p < 3.5 ? { nivel: 'moderada', t: 'Carga moderada' } : { nivel: 'alta', t: 'Carga alta' });
