import { autotest, SILABO_FORMATO } from '../core/index.js';
import casoTxt from '../data/demo_caso_documento.txt?raw';
import { Titulo, Card, Badge, Formula, Tabla } from '../components/ui.jsx';

const B = { i: <Badge kind="impl">Implementada</Badge>, p: <Badge kind="parc">Parcial</Badge>, n: <Badge kind="pend">Pendiente</Badge>, r: <Badge kind="reem">Reemplazada</Badge> };
const FUNCIONES = [
  ['Límite por curso: 3 exámenes + 1 sustitutorio (después solo se cambian fechas)', 'i'],
  ['Plan de estudios cargado desde .txt y periodos A/B con ciclos, apertura de cursos, docentes y matrícula', 'i'], ['Carga masiva del periodo desde archivo .txt (validación por línea)', 'i'],
  ['Feriados del periodo (coordinación) y calendario del cronograma (docentes)', 'i'], ['Encuesta semanal por semestre (1–5) y carga académica de coordinación basada en ella', 'i'], ['Cronogramas individuales y actualización automática', 'i'],
  ['Registro y edición de actividades con peso 1–5', 'i'], ['Grafo en capas y Dijkstra con recomendación en tiempo real (núcleo puro y probado)', 'i'], ['Escenario del caso del documento con autotest', 'i'],
  ['Historial de ejecuciones del algoritmo', 'i'], ['Encuestas: crear, configurar preguntas, publicar, responder, procesar y reportar', 'i'], ['Seguimiento del delegado: participación, recordatorios y avisos', 'i'],
  ['Inicio de sesión por rol, permisos centralizados y persistencia en el navegador', 'i'], ['Reporte del ciclo (.txt)', 'i'], ['Sílabo por curso: documento adjunto (PDF/DOCX, en el navegador) y evaluaciones desde .txt con validación', 'i'], ['Valores de K, λ, β, μ y umbrales del semáforo (falta calibrar con el grupo)', 'p'],
  ['Reasignación por lotes de todo el ciclo', 'r'], ['Vista Actual/Propuesto y estados aceptado/rechazado', 'r'],
];
const PEND = ['Columna «sección» (varios grupos del mismo curso)', 'Fijar curso o evaluación con candado', 'Simular antes de fijar', 'Pico inevitable', 'Cursos ancla', 'Días de clase según horario',
  'Bitácora de cambios por actividad (quién cambió qué fecha y cuándo)', 'Exportar cronograma a CSV / PDF / .ics', 'Histórico de carga planificada vs. real', 'Perfiles guardados de parámetros', 'Carga efectiva por feriados', 'Vacaciones y fecha límite de notas',
  'Demostración guiada paso a paso — se mantiene el recorrido de Dijkstra en «Registrar actividad»'];

export default function Mecanismos() {
  const ok = autotest(casoTxt);
  return (
    <>
      <Titulo sub="Cómo funciona el sistema">Mecanismos y reglas</Titulo>
      <div className="grid md:grid-cols-2 gap-4">
        <Card kind="dj" title="1 · Recomendación con Dijkstra"><p className="text-sm">Al programar una actividad, el docente elige una fecha tentativa; el sistema calcula la carga de los estudiantes del curso y propone las fechas de menor costo. Recomienda e informa; <b>no impone</b>.</p></Card>
        <Card kind="vt" title="2 · Encuestas de carga"><p className="text-sm">Antes de cada actividad el sistema abre una encuesta (1–5). El docente ve promedio y distribución y decide si coordina un cambio. Es independiente de Dijkstra: ninguno llama al otro.</p></Card>
      </div>
      <Card title="Límite de exámenes por curso"><p className="text-sm">Cada curso admite como máximo <b>3 exámenes</b> y <b>1 examen sustitutorio</b>. Cuando se alcanza el límite no se pueden agregar más: solo se puede <b>cambiar la fecha</b> de los existentes desde «Mis cursos» → «Cambiar fecha». Si se intenta agregar otro, el sistema lo avisa y explica qué hacer.</p></Card>
      <Card title="Dijkstra vs. encuestas"><Tabla><thead><tr><th></th><th>Dijkstra</th><th>Encuestas</th></tr></thead><tbody>
        {[['Momento', 'Al programar una actividad', 'Cuando se aproxima la actividad'], ['Quién inicia', 'Docente', 'Docente la publica; el sistema la abre y cierra'], ['Información', 'Cronogramas y pesos', 'Valoraciones de estudiantes'],
          ['Resultado', 'Recomendación', 'Promedio, distribución y comentarios'], ['Decisión final', 'Docente', 'Docente']].map(([a, b, c]) => <tr key={a}><td><b>{a}</b></td><td>{b}</td><td>{c}</td></tr>)}</tbody></Tabla></Card>
      <div className="grid md:grid-cols-2 gap-4">
        <Card title="Prioridad de las restricciones"><ol className="list-decimal pl-5 text-sm space-y-1"><li><b>Fechas no disponibles</b> (duras): feriados, fuera del semestre, días sin disponibilidad del docente.</li><li><b>Fechas establecidas</b>: lo ya programado entra como carga.</li><li><b>Reglas del modelo</b>: ventana ±W y separación mínima G entre exámenes del mismo curso.</li><li><b>Optimización</b>: menor carga de los estudiantes del curso y menor distancia a la fecha tentativa.</li></ol>
          <p className="text-xs text-stone-500 mt-2">Si no existe ninguna fecha válida en la ventana, se conserva la fecha tentativa y se avisa al docente.</p></Card>
        <Card title="Fórmula del costo"><Formula>{`costo(d) = Δ(d) + λ·|d−d₀| + β·p·máx(0, d₀−d) + μ·N_sob(d)

Δ(d)  = promedio[(C_s(d)+p)² − C_s(d)²]   empeoramiento del día
λ     = castigo por alejarse de la fecha tentativa
β     = castigo por adelantar (más cuanto más pesada)
μ     = castigo por estudiante que supera K`}</Formula></Card>
      </div>
      <Card title="Formato del plan de estudios (.txt)"><Formula>{`PRIMER AÑO
Primer Semestre
1. 2501101 | ÁLGEBRA LINEAL | 4 créditos
2. 2504261 | MACHINE LEARNING I (E) | 4 créditos     ← (E) = electivo
...
Segundo Semestre ... SEGUNDO AÑO ...`}</Formula></Card>
      <Card title="Formato de los archivos .txt del periodo"><Formula>{`SEMESTRE|id|nombre|inicio|fin
DOCENTE|id|nombre completo|días disponibles (1..5)
CURSO|id|nombre|nombre corto|código|créditos|docentes (id;id)|horario|externo (0/1)
ESTUDIANTE|id|nombre|cursos (id;id)|delegado de (id;id)
FERIADO|fecha|nombre|tipo
ACTIVIDAD|curso|nombre|tipo|fecha|peso|alumnos (opcional)|origen (opcional)
PROGRAMAR|curso|nombre|tipo|peso|fecha tentativa        (solo en escenarios de demostración)
PARAM|W, lambda, beta, mu, K o G|valor                  (opcional)`}</Formula>
        <p className="text-xs text-stone-500 mt-3 mb-1">Sílabo de un curso (se carga desde «Sílabo» en el curso):</p>
        <Formula>{SILABO_FORMATO}</Formula></Card>
      <Card title="Estado de las funciones" right={<span className="text-xs">Autotest del caso del documento: {ok ? <b className="text-emerald-700">✔ coincide (42/41/76/45/122, recomienda el martes)</b> : <b className="text-red-700">✖ no coincide</b>}</span>}>
        <Tabla><tbody>{FUNCIONES.map(([n, s]) => <tr key={n}><td>{n}</td><td>{B[s]}</td></tr>)}{PEND.map((n) => <tr key={n}><td>{n}</td><td>{B.n}</td></tr>)}</tbody></Tabla>
      </Card>
    </>
  );
}
