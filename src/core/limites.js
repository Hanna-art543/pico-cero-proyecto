import { fmt } from './dates.js';

/** Máximo de exámenes por curso: 3 exámenes regulares + 1 sustitutorio (4 en total). */
export const LIMITES = { examen: 3, sustitutorio: 1 };

/** 'sustitutorio' | 'examen' | null. Reconoce también datos antiguos donde el sustitutorio se guardó como tipo «examen». */
export const claseExamen = (a) => {
  if (a.tipo === 'sustitutorio') return 'sustitutorio';
  if (a.tipo === 'examen') return /sustitutor/i.test(a.nombre || '') ? 'sustitutorio' : 'examen';
  return null;
};

/** ¿Se puede agregar (o convertir) una actividad de este tipo en el curso? `excluirId` = la actividad que se está editando. */
export function validarLimite(db, { curso, tipo, nombre, excluirId }) {
  const clase = claseExamen({ tipo, nombre });
  if (!clase) return { ok: true };
  const existentes = db.acts.filter((a) => a.curso === curso && a.id !== excluirId && claseExamen(a) === clase).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const max = LIMITES[clase];
  return { ok: existentes.length < max, clase, n: existentes.length, max, existentes };
}

/** Texto para el modal cuando se supera el límite. */
export function mensajeLimite(L, corto) {
  const lineas = L.existentes.map((a) => `${a.nombre} · ${fmt(a.fecha)}`);
  if (L.clase === 'sustitutorio') {
    return { titulo: `${corto} ya tiene su sustitutorio`, txt: `Solo se admite ${LIMITES.sustitutorio} examen sustitutorio por curso, y ya está registrado.`, lineas,
      consejo: 'Qué hacer: en «Mis cursos» pulse «Cambiar fecha» en el sustitutorio existente para moverlo a otra fecha.' };
  }
  return { titulo: `${corto} ya tiene ${L.n} exámenes`, txt: `Cada curso admite como máximo ${LIMITES.examen} exámenes y ${LIMITES.sustitutorio} sustitutorio. No se pueden agregar más exámenes.`, lineas,
    consejo: 'Qué hacer: en «Mis cursos» pulse «Cambiar fecha» en el examen que desea mover. Si necesita otra evaluación, regístrela como trabajo, práctica o evaluación continua.' };
}
