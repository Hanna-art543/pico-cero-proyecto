import { validISO, isWeekend } from './dates.js';
import { feriado, enSem } from './model.js';
import { validarLimite } from './limites.js';

export const CSV_EJEMPLO = `curso,actividad,tipo,fecha,peso
IHC,Práctica de usabilidad,practica,2026-10-14,3
OYM,Examen de recuperación,examen,2026-12-08,5
EST,Laboratorio 4,practica,,2
AC,Informe de buses,trabajo,2026-13-02,3
FIS,Control de lectura,tarea,2026-10-20,1
AC,Laboratorio de memoria caché,practica,2026-10-21,2
IHC,Entrega de wireframes,trabajo,2026-10-17,3`;

/** Lee CSV (, o ;) o JSON. Devuelve {filas} o {err}. */
export function parsearCSV(txt) {
  txt = String(txt || '').trim();
  if (!txt) return { err: 'El contenido está vacío.' };
  if (txt[0] === '[' || txt[0] === '{') {
    try { const j = JSON.parse(txt); return { filas: Array.isArray(j) ? j : [j] }; }
    catch (e) { return { err: 'No se pudo leer el JSON: ' + e.message }; }
  }
  const L = txt.split(/\r?\n/).filter((l) => l.trim());
  const sep = L[0].includes(';') ? ';' : ',';
  const hd = L[0].split(sep).map((x) => x.trim().toLowerCase());
  for (const k of ['curso', 'actividad', 'tipo', 'fecha']) if (!hd.includes(k)) return { err: `Falta la columna «${k}» en la cabecera.` };
  return { filas: L.slice(1).map((l) => { const v = l.split(sep), o = {}; hd.forEach((k, i) => { o[k] = (v[i] || '').trim(); }); return o; }) };
}

const TIPO_N = { examen: 'examen', sustitutorio: 'sustitutorio', trabajo: 'trabajo', tarea: 'tarea', practica: 'practica', 'práctica': 'practica', otra: 'otra', proyecto: 'proyecto', evaluacion: 'evaluacion' };
const PESO_DEF = { examen: 5, sustitutorio: 5, trabajo: 3, practica: 3, proyecto: 5, evaluacion: 3, tarea: 2, otra: 2 };

/** Valida fila por fila e indica cuál falla y por qué (PDF1 §3, validación de datos). */
export function validarFilas(db, filas) {
  const extra = [];  // actividades de examen aceptadas antes en este mismo archivo
  return filas.map((o, i) => {
    const e = [], fila = i + 2;
    ['curso', 'actividad', 'tipo', 'fecha'].forEach((k) => { if (!String(o[k] ?? '').trim()) e.push(`campo «${k}» vacío`); });
    let fecha = String(o.fecha || '').trim();
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(fecha)) fecha = fecha.split('/').reverse().join('-');
    const c = db.cursos.find((x) => x.id.toLowerCase() === String(o.curso || '').toLowerCase() || x.nombre.toLowerCase() === String(o.curso || '').toLowerCase());
    if (o.curso && !c) e.push(`curso desconocido «${o.curso}»`);
    const t = TIPO_N[String(o.tipo || '').toLowerCase()];
    if (o.tipo && !t) e.push(`tipo desconocido «${o.tipo}»`);
    if (fecha && !validISO(fecha)) e.push(`fecha inválida «${o.fecha}» (use AAAA-MM-DD)`);
    else if (fecha) {
      if (!enSem(db, fecha)) e.push('fecha fuera del semestre');
      else if (feriado(db, fecha)) e.push(`evaluación en día bloqueado (feriado: ${feriado(db, fecha).nombre})`);
      else if (isWeekend(fecha)) e.push('evaluación en día bloqueado (fin de semana)');
    }
    const peso = o.peso ? +o.peso : (PESO_DEF[t] || 2);
    if (!(Number.isInteger(peso) && peso >= 1 && peso <= 5)) e.push('peso fuera de 1–5');
    if (c && fecha && db.acts.some((a) => a.curso === c.id && a.nombre === String(o.actividad) && a.fecha === fecha)) e.push('registro duplicado (ya existe)');
    if (c && t && !e.length) {
      const L = validarLimite({ acts: [...db.acts, ...extra] }, { curso: c.id, tipo: t, nombre: String(o.actividad) });
      if (!L.ok) e.push(L.clase === 'sustitutorio' ? `el curso ya tiene su sustitutorio (máx. ${L.max}); cambie la fecha del existente` : `el curso ya tiene ${L.n} exámenes (máx. ${L.max} + 1 sustitutorio); cambie la fecha de uno existente`);
      else extra.push({ curso: c.id, tipo: t, nombre: String(o.actividad), fecha, id: 'csv' + i });
    }
    return { fila, e, pesoDef: !o.peso, act: e.length ? null : { curso: c.id, nombre: String(o.actividad), tipo: t, fecha, peso, origen: 'cronograma' } };
  });
}
