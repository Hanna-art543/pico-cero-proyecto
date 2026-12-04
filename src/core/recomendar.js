import { wdIndex, wdISO, diff, dow, validISO, isWeekend, fmt, DIASL } from './dates.js';
import { feriado, enSem, docenteDisponible, matriculados, mapaPuntos, cargaGrupo } from './model.js';
import { costoDia } from './costo.js';
import { dijkstra, caminoHasta } from './dijkstra.js';

/** Motivo por el que un día NO es candidato (restricciones duras, PDF1 §9), o null si es válido. */
export function motivoExclusion(db, d, { q, examenes, prm, hoy }) {
  const f = feriado(db, d);
  if (!enSem(db, d)) return 'Fuera del semestre';
  if (f) return 'Feriado: ' + f.nombre;
  if (hoy && d < hoy) return 'Fecha pasada';
  if (q.docente && !docenteDisponible(db, q.docente, d)) return 'Docente no disponible';
  const e = examenes.find((x) => Math.abs(diff(x.fecha, d)) < prm.G * 7);
  if (e) return `A menos de ${prm.G} semanas de «${e.nombre}» (${fmt(e.fecha)}): ${Math.abs(diff(e.fecha, d))} días`;
  return null;
}

export function validarTentativa(db, d0, doc, hoy) {
  if (!d0 || !validISO(d0)) return { ok: false, nivel: 'e', txt: 'Elija una fecha tentativa.' };
  if (!enSem(db, d0)) return { ok: false, nivel: 'e', txt: `Fuera del semestre (${fmt(db.sem.inicio)} – ${fmt(db.sem.fin)}).` };
  if (isWeekend(d0)) return { ok: false, nivel: 'e', txt: 'Es fin de semana: elija un día hábil (lunes a viernes).' };
  if (hoy && d0 < hoy) return { ok: false, nivel: 'e', txt: `La fecha ya pasó (hoy simulado: ${fmt(hoy)}).` };
  if (doc && !docenteDisponible(db, doc, d0)) return { ok: false, nivel: 'e', txt: `El docente no está disponible los ${DIASL[dow(d0)].toLowerCase()}.` };
  const f = feriado(db, d0);
  if (f) return { ok: true, feriado: true, nivel: 'w', txt: `Su fecha tentativa es feriado (${f.nombre}). Se calcula igual, pero solo se proponen fechas válidas.` };
  return { ok: true, nivel: 'o', txt: 'Fecha tentativa válida.' };
}

/**
 * Recomendación en tiempo real (PDF2 §5): grafo O → días candidatos → F y Dijkstra.
 * Función pura: no toca estado ni UI.
 */
export function recomendar(db, q, prm, hoy) {
  const p = +q.peso, S = matriculados(db, q.curso), m = mapaPuntos(db, q.excluir), i0 = wdIndex(q.d0);
  const ventana = [];
  for (let i = i0 - prm.W; i <= i0 + prm.W; i++) ventana.push(wdISO(i));
  const examenes = q.tipo === 'examen' ? db.acts.filter((a) => a.curso === q.curso && a.tipo === 'examen' && a.id !== q.excluir) : [];

  const excl = {}, nodos = [];
  for (const d of ventana) {
    const r = motivoExclusion(db, d, { q, examenes, prm, hoy });
    if (r) excl[d] = r; else nodos.push(d);
  }

  const cand = nodos.map((d) => {
    const c = costoDia({ d, d0: q.d0, S, m, peso: p, prm });
    return { ...c, antes: cargaGrupo(m, S, d, prm.K), despues: cargaGrupo(m, S, d, prm.K, p), tentativa: d === q.d0 };
  });

  const g = { nodes: ['O', ...nodos, 'F'], adj: { O: cand.map((c) => [c.d, c.costo]), F: [] } };
  cand.forEach((c) => { g.adj[c.d] = [['F', 0]]; });
  const dj = dijkstra(g, 'O');
  const path = caminoHasta(dj, 'F');

  const porFecha = [...cand];
  cand.sort((a, b) => dj.dist[a.d] - dj.dist[b.d] || a.d.localeCompare(b.d));
  const por = Object.fromEntries(cand.map((c) => [c.d, c]));

  return { q: { ...q }, prm: { ...prm }, S, m, ventana, excl, cand, porFecha, por, g, dj, path,
    mejor: path[1] || null, sinFechaValida: cand.length === 0,
    tentAntes: cargaGrupo(m, S, q.d0, prm.K), tentDespues: cargaGrupo(m, S, q.d0, prm.K, p) };
}
