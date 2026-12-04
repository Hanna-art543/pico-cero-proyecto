import { addDays } from './dates.js';
import { ENCUESTA_TIPO } from './constants.js';
import { matriculados } from './model.js';

export function fechasEncuesta(act, prm) {
  const ant = ENCUESTA_TIPO[act.tipo] === 'examen' ? prm.antExamen : prm.antTrabajo;
  return { apertura: addDays(act.fecha, -ant), cierre: act.fecha };
}
export function estadoEnc(e, hoy) {
  if (e.estado === 'borrador') return 'borrador';
  if (e.estado === 'cerrada') return 'cerrada';
  return hoy < e.apertura ? 'programada' : hoy < e.cierre ? 'abierta' : 'cerrada';
}
export function statsEnc(db, e) {
  const N = matriculados(db, e.curso).length, R = e.respuestas, n = R.length;
  const base = R.map((r) => +r.q1).filter((v) => v >= 1 && v <= 5);
  const vm = base.length ? base.reduce((a, b) => a + b, 0) / base.length : 0;
  return { N, n, vm, alt: base.filter((x) => x >= 4).length, part: N ? n / N : 0,
    dist: [1, 2, 3, 4, 5].map((k) => base.filter((x) => x === k).length) };
}
export const lecturaVm = (vm) => vm < 2.5 ? { nivel: 'baja', t: 'Carga baja: no hay motivo para revisar la fecha.' }
  : vm < 3.5 ? { nivel: 'moderada', t: 'Carga moderada: el docente puede revisar los comentarios.' }
  : { nivel: 'alta', t: 'Carga elevada: conviene analizar si la mayoría está afectada.' };
