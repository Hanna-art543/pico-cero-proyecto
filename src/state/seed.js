import sem2026B from '../data/semestre_2026B.txt?raw';
import planTxt from '../data/plan_estudios.txt?raw';
import { parseTxt, parsePlan, construirDB, fechasEncuesta, semanasSem, PRM_DEF } from '../core/index.js';

export const PREG_BASE = { id: 'q1', tipo: 'escala', texto: '¿Qué tan alta es tu carga académica en estos días, considerando tus pendientes en todos tus cursos? (1 = muy baja, 5 = muy alta)', base: true };

const barajar = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function precargarEncuestas(db) {
  const act = (c, n) => db.acts.find((a) => a.curso === c && a.nombre === n);
  const mk = (a, extra, part, resp) => {
    const f = fechasEncuesta(a, PRM_DEF);
    db.encuestas.push({ id: 'S' + (++db.seqE), curso: a.curso, actId: a.id, titulo: `Carga académica – ${a.nombre}`, preguntas: [{ ...PREG_BASE }, ...extra], apertura: f.apertura, cierre: f.cierre,
      estado: 'publicada', creador: 'WB', creada: '2026-11-02', publicada: '2026-11-02', participantes: part.map((s) => ({ sid: s, fecha: '2026-11-04' })), respuestas: barajar(resp) });
  };
  const a1 = act('IHC', 'Examen parcial 2'), a2 = act('OYM', 'Examen 2');
  if (a1) mk(a1, [{ id: 'q2', tipo: 'texto', texto: '¿Qué pendientes tienes esa semana? (opcional)' }], ['E02', 'E03', 'E04', 'E05', 'E06'],
    [{ q1: 5, q2: 'Examen de OyM el mismo día' }, { q1: 4, q2: 'Proyecto de Arquitectura esa semana' }, { q1: 4 }, { q1: 3, q2: 'Carga normal' }, { q1: 4, q2: 'Dos evaluaciones el mismo día y un informe' }]);
  if (a2) mk(a2, [{ id: 'q2', tipo: 'opcion', texto: 'Si la fecha se moviera, ¿qué día preferirías?', opciones: ['Lunes', 'Martes', 'Jueves', 'Viernes', 'Mantener la fecha'] }], ['E03', 'E05', 'E09', 'E11'],
    [{ q1: 4, q2: 'Viernes' }, { q1: 3, q2: 'Mantener la fecha' }, { q1: 4, q2: 'Viernes' }, { q1: 3, q2: 'Lunes' }]);
}

// Datos de demostración (ficticios): respuestas anónimas de la encuesta semanal del IV semestre en las semanas ya cerradas.
function precargarSemanal(db, hoy) {
  db.semanal = {};
  semanasSem(db).filter((w) => w.cierra < hoy).forEach((w) => {
    const ids = db.estudiantes.map((e) => e.id).slice(0, db.estudiantes.length - (w.n % 3));
    const resp = ids.map((_, i) => Math.max(1, Math.min(5, Math.round(2 + 0.3 * Math.min(w.n, 8) + (((i * 7 + w.n * 3) % 3) - 1) * 0.8))));
    db.semanal[w.ini] = { 4: { resp, part: ids } };
  });
}

export const planInicial = () => ({ ...parsePlan(planTxt).plan, fuente: 'plan_estudios.txt (precargado)' });

export function estadoInicial() {
  const r = parseTxt(sem2026B), db = construirDB(r.datos);
  precargarEncuestas(db); precargarSemanal(db, '2026-11-04');
  const s = r.datos.semestre;
  return {
    v: 1, plan: planInicial(), sesion: null, hoy: '2026-11-04', prm: { ...PRM_DEF }, activo: s.id,
    semestres: [{ id: s.id, nombre: s.nombre, inicio: s.inicio, fin: s.fin, creado: 'Precargado desde semestre_2026B.txt' }],
    dbs: { [s.id]: db }, ejec: [], notifs: [], avisos: [], ultimo: null,
    log: [{ t: 'Inicio', txt: 'Coordinación cargó el semestre 2026-B desde semestre_2026B.txt (cursos, estudiantes, feriados y evaluaciones).' }],
  };
}
