// Sílabo en .txt: encabezado + evaluaciones. Reutiliza las reglas del CSV.
import { validarFilas } from './csv.js';

export const SILABO_FORMATO = `# Sílabo del curso (comentarios con #)
SILABO|<id o código del curso>|<nombre del sílabo (opcional)>
EVALUACION|<nombre>|<tipo>|<fecha AAAA-MM-DD o dd/mm/aaaa>|<peso 1-5 (opcional)>`;

export function buscarCurso(db, ref) {
  const r = String(ref || '').trim().toLowerCase();
  if (!r) return null;
  return db.cursos.find((c) => [c.id, c.codigo, c.corto, c.nombre].some((x) => String(x || '').toLowerCase() === r)) || null;
}

export function parseSilabo(texto) {
  const errores = [], evals = [];
  let cab = null;
  String(texto || '').replace(/^﻿/, '').split(/\r?\n/).forEach((raw, i) => {
    const linea = i + 1, t = raw.trim();
    if (!t || t.startsWith('#')) return;
    const p = t.split('|').map((x) => x.trim()), k = p[0].toUpperCase();
    if (k === 'SILABO') {
      if (cab) return errores.push({ linea, msg: 'El encabezado SILABO aparece más de una vez' });
      if (!p[1]) return errores.push({ linea, msg: 'SILABO necesita el curso (id o código)' });
      cab = { curso: p[1], nombre: p[2] || '', linea };
    } else if (k === 'EVALUACION') {
      if (!cab) errores.push({ linea, msg: 'EVALUACION antes del encabezado SILABO' });
      evals.push({ linea, actividad: p[1] || '', tipo: p[2] || '', fecha: p[3] || '', peso: p[4] || '' });
    } else errores.push({ linea, msg: `Línea no reconocida «${p[0]}»` });
  });
  if (!cab) errores.push({ linea: 0, msg: 'Falta el encabezado SILABO|curso' });
  if (!evals.length) errores.push({ linea: 0, msg: 'El sílabo no tiene evaluaciones' });
  return { ok: !errores.length, errores, cab, evals };
}

// cursoEsperado: id del curso al que se sube el archivo (opcional)
export function validarSilabo(db, parsed, cursoEsperado) {
  const out = { errores: [...parsed.errores], curso: null, filas: [], validas: [] };
  if (!parsed.cab) return out;
  const c = buscarCurso(db, parsed.cab.curso);
  if (!c) { out.errores.push({ linea: parsed.cab.linea, msg: `Curso desconocido «${parsed.cab.curso}»` }); return out; }
  if (cursoEsperado && c.id !== cursoEsperado) {
    out.errores.push({ linea: parsed.cab.linea, msg: `Este sílabo es de «${c.corto}», no del curso seleccionado` }); return out;
  }
  out.curso = c;
  const res = validarFilas(db, parsed.evals.map((e) => ({ ...e, curso: c.id })));
  out.filas = res.map((r, i) => ({
    linea: parsed.evals[i].linea, actividad: parsed.evals[i].actividad, tipo: parsed.evals[i].tipo,
    fecha: parsed.evals[i].fecha, peso: r.act?.peso ?? parsed.evals[i].peso, e: r.e,
    act: r.act ? { ...r.act, origen: 'silabo' } : null,
  }));
  out.validas = out.filas.filter((f) => f.act).map((f) => f.act);
  return out;
}

export function plantillaSilabo(c) {
  return `# Sílabo de ${c.nombre}\nSILABO|${c.codigo || c.id}|Sílabo ${c.corto}\n# EVALUACION|nombre|tipo|fecha|peso\nEVALUACION|Práctica calificada 1|practica|AAAA-MM-DD|3\n`;
}
