import { addDays, isWeekend } from './dates.js';
import { feriado } from './model.js';
/** Próximos n días hábiles (lun–vie) desde `desde`, sin feriados, dentro del semestre. */
export function diasHabiles(db, desde, n) {
  const r = []; let d = desde;
  while (r.length < n && d <= db.sem.fin) { if (!isWeekend(d) && !feriado(db, d)) r.push(d); d = addDays(d, 1); }
  return r;
}
