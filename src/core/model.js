import { isWeekend, dow } from './dates.js';

// db = { sem:{inicio,fin}, docentes:{id:{disp:[1..5]}}, cursos[], estudiantes[], holidays[], acts[] }
export const feriado = (db, iso) => db.holidays.find((h) => h.fecha === iso);
export const enSem = (db, iso) => iso >= db.sem.inicio && iso <= db.sem.fin;
export const habil = (db, iso) => enSem(db, iso) && !isWeekend(iso) && !feriado(db, iso);
export const matriculados = (db, c) => db.estudiantes.filter((s) => s.cursos.includes(c)).map((s) => s.id);
export const docDisp = (db, doc) => (db.docentes[doc] || { disp: [1, 2, 3, 4, 5] }).disp;
export const docenteDisponible = (db, doc, iso) => docDisp(db, doc).includes(dow(iso));

export const afecta = (a, s, db) => {
  const id = s.id || s;
  return a.alumnos ? a.alumnos.includes(id) : (db.estudiantes.find((e) => e.id === id) || { cursos: [] }).cursos.includes(a.curso);
};

/** C[s][d]: suma de pesos de las actividades del estudiante s en el día d (PDF2 §4). */
export function mapaPuntos(db, excluirId) {
  const m = new Map();
  for (const a of db.acts) {
    if (a.id === excluirId) continue;
    for (const s of db.estudiantes) {
      if (afecta(a, s, db)) { const k = s.id + '|' + a.fecha; m.set(k, (m.get(k) || 0) + a.peso); }
    }
  }
  return m;
}
export const puntos = (m, s, d) => m.get(s + '|' + d) || 0;

/** carga_s(d) = mín(100, 100·C/K) */
export const cargaInd = (c, K) => Math.min(100, (100 * c) / K);
/** G(d) = promedio de carga_s(d) sobre los estudiantes del curso */
export const cargaGrupo = (m, S, d, K, extra = 0) =>
  S.length ? S.reduce((t, s) => t + cargaInd(puntos(m, s, d) + extra, K), 0) / S.length : 0;
