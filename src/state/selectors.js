import { matriculados } from '../core/index.js';

export const DB = (st) => st.dbs[st.activo];
export const SEMACT = (st) => st.semestres.find((s) => s.id === st.activo);
export const esEst = (rol) => rol === 'estudiante' || rol === 'delegado';
/** Colores de curso dentro de la paleta: guinda y neutros (los colores propios de cada curso en los datos se ignoran). */
export const TONOS_CURSO = ['#781D32', '#A64D63', '#44403C', '#78716C', '#5B2A36', '#8C6B73'];
export const colorCurso = (db, id) => TONOS_CURSO[Math.max(0, db.cursos.findIndex((c) => c.id === id)) % TONOS_CURSO.length];
export const cursoDe = (db, id) => { const c = db.cursos.find((x) => x.id === id); return c ? { ...c, color: colorCurso(db, id) } : { id, nombre: id, corto: id, color: '#78716C', docentes: [] }; };
export const yo = (st) => DB(st).estudiantes.find((s) => s.id === st.sesion?.user);

export function usuarios(st, rol) {
  const db = DB(st); if (!db) return [];
  if (rol === 'coord') return [['COORD', 'Dirección de Escuela EPIS']];
  if (rol === 'docente') return Object.entries(db.docentes).filter(([id]) => db.cursos.some((c) => c.docentes.includes(id))).map(([id, d]) => [id, d.completo]);
  if (rol === 'estudiante') return db.estudiantes.filter((s) => !(s.delegadoDe || []).length).map((s) => [s.id, `${s.id} · ${s.nombre}`]);
  return db.estudiantes.filter((s) => (s.delegadoDe || []).length).map((s) => [s.id, `${s.id} · ${s.nombre} (delegado/a de ${s.delegadoDe.map((c) => cursoDe(db, c).corto).join(', ')})`]);
}

export function misCursos(st) {
  const db = DB(st); if (!db || !st.sesion) return [];
  const { rol, user } = st.sesion;
  if (rol === 'docente') return db.cursos.filter((c) => c.docentes.includes(user)).map((c) => c.id);
  if (esEst(rol)) return yo(st)?.cursos || [];
  return db.cursos.map((c) => c.id);
}

/** Alcance de lo que ve cada rol (PDF1 §2): coordinación todo, docente el grupo de su curso, estudiante solo lo suyo. */
export function alcance(st, grupo) {
  const db = DB(st), { rol, user } = st.sesion;
  if (rol === 'coord') {
    const g = grupo && db.cursos.some((c) => c.id === grupo) ? grupo : 'TODOS';
    return { S: g === 'TODOS' ? db.estudiantes.map((s) => s.id) : matriculados(db, g), cursos: db.cursos.map((c) => c.id), etiqueta: g === 'TODOS' ? 'todos los estudiantes' : 'grupo de ' + cursoDe(db, g).corto, grupo: g };
  }
  if (rol === 'docente') {
    const mc = misCursos(st), g = mc.includes(grupo) ? grupo : mc[0];
    return { S: g ? matriculados(db, g) : [], cursos: mc, etiqueta: g ? 'grupo de ' + cursoDe(db, g).corto : 'sin cursos asignados', grupo: g };
  }
  return { S: [user], cursos: misCursos(st), etiqueta: 'tu cronograma', grupo: null };
}

export function nombreUsuario(st) {
  const db = DB(st), { rol, user } = st.sesion;
  if (rol === 'coord') return 'Dirección de Escuela EPIS';
  if (rol === 'docente') return (db.docentes[user] || { completo: user }).completo;
  const s = yo(st); return s ? s.nombre : user;
}
