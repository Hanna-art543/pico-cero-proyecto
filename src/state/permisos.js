/** Quién puede ejecutar cada acción (PDF1 §2 y §7). Se aplica en un solo lugar: el dispatch del proveedor. */
export const PERMISOS = {
  ACT_CONFIRM: ['docente'], ACT_UPDATE: ['docente'], ACT_DELETE: ['docente'], EJEC_ADD: ['docente'],
  ENC_SAVE: ['docente'], ENC_PUBLISH: ['docente'], ENC_CLOSE: ['docente'], ENC_DELETE: ['docente'],
  ENC_RESPOND: ['estudiante', 'delegado'], RECORDAR: ['delegado'], AVISAR: ['delegado'], NOTIF_READ: ['estudiante', 'delegado'],
  SEMANAL_RESPOND: ['estudiante', 'delegado'], FERIADO_ADD: ['coord'], FERIADO_DEL: ['coord'],
  SEM_NEW: ['coord'], SEM_IMPORT: ['coord'], SEM_DELETE: ['coord'], SEM_ACTIVATE: ['coord'], CURSO_ADD: ['coord'], CURSO_DELETE: ['coord'], PLAN_SET: ['coord'], SILABO_META: ['coord', 'docente'], SILABO_ACTS: ['coord', 'docente'], CURSO_DOCENTES: ['coord'], DOCENTE_ADD: ['coord'], ESTUDIANTES_ADD: ['coord'], MATRICULA_SET: ['coord'], RESET_ALL: ['coord'],
};

export const ROLES = { coord: 'Coordinación', docente: 'Docente', estudiante: 'Estudiante', delegado: 'Delegado' };

export const MENU = {
  coord: ['ciclo', 'semestres', 'feriados', 'carga', 'encuestas', 'mecanismos', 'actividad'],
  docente: ['resumen', 'miscursos', 'registrar', 'encuestas', 'simulacion', 'cronograma', 'carga', 'mecanismos', 'actividad'],
  estudiante: ['resumen', 'miscursos', 'mio', 'encuestas', 'mecanismos'],
  delegado: ['resumen', 'miscursos', 'mio', 'encuestas', 'seguimiento', 'mecanismos'],
};

export const NOMBRES = {
  resumen: 'Resumen', ciclo: 'Estado del ciclo', semestres: 'Periodos y plan', miscursos: 'Mis cursos', registrar: 'Registrar actividad',
  cronograma: 'Cronograma general', feriados: 'Feriados', mio: 'Mi cronograma', carga: 'Carga académica', encuestas: 'Encuestas', seguimiento: 'Seguimiento del curso',
  mecanismos: 'Mecanismos y reglas', simulacion: 'Simulación del flujo', actividad: 'Actividad reciente',
};
