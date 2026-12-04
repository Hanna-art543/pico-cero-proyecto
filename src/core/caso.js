import { parseTxt, construirDB } from './parser.js';
import { recomendar } from './recomendar.js';
import { PRM_DEF } from './constants.js';

/** Resultado esperado del ejemplo del PDF 2 §5.6 (grupo de IHC, Práctica calificada 2, peso 4, tentativa miércoles). */
export const ESPERADO_CASO = { costos: { '2026-11-16': 42, '2026-11-17': 41, '2026-11-18': 76, '2026-11-19': 45, '2026-11-20': 122 }, recomendada: '2026-11-17', dist: 41 };

export function coincideCaso(R) {
  if (!R || R.mejor !== ESPERADO_CASO.recomendada || R.dj.dist.F !== ESPERADO_CASO.dist) return false;
  return Object.entries(ESPERADO_CASO.costos).every(([d, c]) => R.por[d] && Math.abs(R.por[d].costo - c) < 1e-9);
}
export function construirCaso(txt) { const r = parseTxt(txt); return r.ok ? construirDB(r.datos) : null; }
export function autotest(txt) {
  const r = parseTxt(txt); if (!r.ok) return false;
  const db = construirDB(r.datos), q = r.datos.programar;
  return coincideCaso(recomendar(db, { curso: q.curso, tipo: q.tipo, peso: q.peso, d0: q.d0, docente: 'DC' }, { ...PRM_DEF, ...r.datos.params }));
}
