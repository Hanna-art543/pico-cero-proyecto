export const TIPOS = { examen: 'Examen', sustitutorio: 'Sustitutorio', evaluacion: 'Evaluación continua', trabajo: 'Trabajo', tarea: 'Tarea', practica: 'Práctica', proyecto: 'Proyecto', otra: 'Otra' };

export const PESOS = [
  { p: 1, n: 'Muy baja', e: 'Control de lectura breve, tarea corta' },
  { p: 2, n: 'Baja', e: 'Tarea semanal, cuestionario' },
  { p: 3, n: 'Media', e: 'Práctica de laboratorio, informe' },
  { p: 4, n: 'Alta', e: 'Práctica calificada, avance de proyecto' },
  { p: 5, n: 'Muy alta', e: 'Examen parcial o final, entrega final' },
];

/** Parámetros del modelo (PDF2 §5.4). Valores de prueba, a calibrar con el grupo. */
export const PRM_DEF = { W: 2, lambda: 5, beta: 1, mu: 20, K: 10, G: 3, verde: 40, rojo: 70, antExamen: 7, antTrabajo: 3 };

/** Qué tipos de actividad usan la ventana de encuesta de "examen" o de "trabajo" (PDF1 §6). */
export const ENCUESTA_TIPO = { examen: 'examen', sustitutorio: 'examen', trabajo: 'trabajo', practica: 'trabajo', proyecto: 'trabajo' };
