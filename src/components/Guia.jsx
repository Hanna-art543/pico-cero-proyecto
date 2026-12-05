import { useEffect, useState } from 'react';
import { MENU } from '../state/permisos.js';
import { Btn } from './ui.jsx';

const BIENVENIDA = (q) => ({ titulo: 'Bienvenido/a', txt: `Este recorrido dura un minuto y te muestra lo esencial para ${q}. Puedes salir cuando quieras.` });
const FIN = { target: 'ayuda', titulo: 'Eso es todo', txt: 'Puedes repetir esta guía cuando quieras desde el botón «?» de la parte superior.' };
const RAIL = { target: 'rail', titulo: 'Panel lateral', txt: 'Siempre a la vista: la fecha de hoy, las próximas actividades, encuestas abiertas y notificaciones.' };
const MENU_PASO = { vista: 'resumen', target: 'menu', titulo: 'Menú', txt: 'Desde aquí cambias de pantalla. Solo ves las opciones que corresponden a tu rol.' };

const EST = [
  { ...BIENVENIDA('consultar tu carga y responder encuestas') },
  { vista: 'resumen', target: 'pagina', titulo: 'Resumen', txt: 'Tu carga diaria de las próximas semanas, tus alertas y las encuestas que tienes pendientes.' },
  MENU_PASO,
  { vista: 'mio', target: 'pagina', titulo: 'Mi cronograma', txt: 'Calendario con tus actividades y tu carga de cada día. Es de solo lectura: las fechas las define el docente.' },
  { vista: 'miscursos', target: 'pagina', titulo: 'Mis cursos y sílabos', txt: 'Tus cursos con sus actividades. Si el docente adjuntó el sílabo, aparece arriba a la derecha de cada curso con «Ver» y «Descargar».' },
  { vista: 'encuestas', target: 'pagina', titulo: 'Encuestas de carga', txt: 'Arriba está la encuesta semanal de tu semestre: cada viernes se abre «¿Qué tal fue tu semana?» (1 a 5) y la respondes hasta el domingo. Debajo aparecen las encuestas de tus cursos, antes de cada actividad. Todo es anónimo: solo se registra que participaste.' },
  RAIL, FIN,
];

const PASOS = {
  docente: [
    BIENVENIDA('programar actividades sin sobrecargar a tus estudiantes'),
    { vista: 'resumen', target: 'pagina', titulo: 'Resumen', txt: 'La carga de tu grupo por día, las alertas de días en amarillo o rojo y las próximas actividades.' },
    MENU_PASO,
    { vista: 'registrar', target: 'reg-form', titulo: 'Registrar una actividad', txt: 'Elige el curso, el tipo, el nombre y el peso (1 a 5). Cada curso admite hasta 3 exámenes y 1 sustitutorio.' },
    { vista: 'registrar', target: 'reg-fecha', titulo: 'Fecha tentativa', txt: 'Indica la fecha que tienes en mente. El sistema no la impone: te propone alternativas con menos carga para el grupo.' },
    { vista: 'registrar', target: 'reg-calcular', titulo: 'Calcular y confirmar', txt: 'Al calcular verás las alternativas ordenadas. Elige una y pulsa «Confirmar fecha»: una ventana te confirmará que los cronogramas se actualizaron.' },
    { vista: 'miscursos', target: 'pagina', titulo: 'Mis cursos', txt: 'Edita, elimina o cambia la fecha de tus actividades. Si un curso ya tiene 3 exámenes y su sustitutorio, solo podrás cambiar sus fechas.' },
    { vista: 'miscursos', target: 'pagina', titulo: 'Sílabo del curso', txt: 'Con el botón «Sílabo» de cada curso adjuntas el documento (PDF o DOCX) y cargas un .txt con sus evaluaciones. Verás una vista previa fila por fila y solo se importan las válidas; las que superan 3 exámenes + 1 sustitutorio o caen en feriado se rechazan con el motivo. Hay una plantilla descargable.' },
    { vista: 'encuestas', target: 'pagina', titulo: 'Encuestas', txt: 'Crea y publica encuestas de percepción de carga. Los resultados son anónimos y te ayudan a decidir si conviene mover una fecha.' },
    { vista: 'simulacion', target: 'pagina', titulo: 'Simulación del flujo', txt: 'Ensayo guiado y aislado: publica un trabajo, adelanta los días, mira los votos, acepta o rechaza el cambio y revisa cómo queda en los horarios. No toca los datos reales.' },
    RAIL, FIN,
  ],
  estudiante: EST,
  delegado: [
    ...EST.slice(0, 6),
    { vista: 'seguimiento', target: 'pagina', titulo: 'Seguimiento del curso', txt: 'Como delegado/a no creas encuestas: eliges uno de tus cursos con el filtro, ves quién participó (no qué respondió), recuerdas a tus compañeros responder y los avisas cuando el docente cambia una fecha.' },
    RAIL, FIN,
  ],
  coord: [
    BIENVENIDA('administrar el periodo y supervisar la carga'),
    { vista: 'ciclo', target: 'pagina', titulo: 'Estado del ciclo', txt: 'Indicadores por curso, encuestas del semestre y las últimas ejecuciones del algoritmo. Puedes descargar el reporte.' },
    MENU_PASO,
    { vista: 'semestres', target: 'pagina', titulo: 'Periodos y plan de estudios', txt: 'Carga el plan de estudios una vez. Luego crea el periodo (A = ciclos impares, B = pares), abre los cursos de cada ciclo, asígnales docente y matricula a los estudiantes.' },
    { vista: 'semestres', target: 'pagina', titulo: 'Sílabo por curso', txt: 'En cada curso abierto, el botón «Sílabo» te deja adjuntar el documento y cargar sus evaluaciones desde un .txt validado (máx. 3 exámenes + 1 sustitutorio por curso). Los docentes también pueden hacerlo en sus propios cursos.' },
    { vista: 'feriados', target: 'pagina', titulo: 'Feriados', txt: 'Registra los feriados y días no disponibles del periodo. El algoritmo y las validaciones los excluyen. El cronograma de actividades lo manejan los docentes, no coordinación.' },
    { vista: 'carga', target: 'pagina', titulo: 'Carga académica por semestre', txt: 'Elige un semestre (por ejemplo IV) y mira el promedio semanal que marcaron sus estudiantes en la encuesta «¿Qué tal fue tu semana?», con participación, semana más cargada y detalle por semana.' },
    { vista: 'encuestas', target: 'pagina', titulo: 'Encuestas semanales', txt: 'Cada viernes se abre una encuesta por semestre y cierra el domingo. Aquí consultas, semana por semana, el promedio, la distribución de respuestas y cuántos participaron. Las respuestas son anónimas.' },
    { vista: 'mecanismos', target: 'pagina', titulo: 'Mecanismos y formatos', txt: 'Aquí está el formato de los archivos .txt (periodo y sílabo), el estado de las funciones y el autotest del caso del documento.' },
    RAIL, FIN,
  ],
};

const ANCHO = 340;

/** Vista guiada: resalta una parte de la pantalla y explica para qué sirve. */
export default function Guia({ rol, setVista, onClose }) {
  const pasos = (PASOS[rol] || []).filter((p) => !p.vista || MENU[rol].includes(p.vista));
  const [i, setI] = useState(0), [rect, setRect] = useState(null);
  const p = pasos[i], ult = i === pasos.length - 1;

  useEffect(() => { if (p.vista) setVista(p.vista); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let vivo = true;
    const medir = () => {
      if (!vivo) return;
      const el = p.target && document.querySelector(`[data-tour="${p.target}"]`);
      if (!el) return setRect(null);
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    const t = setTimeout(medir, 180);
    window.addEventListener('resize', medir); window.addEventListener('scroll', medir, true);
    return () => { vivo = false; clearTimeout(t); window.removeEventListener('resize', medir); window.removeEventListener('scroll', medir, true); };
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const f = (e) => { if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowRight' && !ult) setI((x) => x + 1); else if (e.key === 'ArrowLeft' && i > 0) setI((x) => x - 1); };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [i, ult, onClose]);

  const vw = window.innerWidth, vh = window.innerHeight, ancho = Math.min(ANCHO, vw - 24);
  let pos = { left: (vw - ancho) / 2, bottom: 24 };                       // sin objetivo o objetivo muy grande: abajo al centro
  if (rect && rect.height < vh * 0.55) {
    const left = Math.max(12, Math.min(rect.left, vw - ancho - 12));
    pos = rect.top + rect.height + 200 < vh ? { left, top: rect.top + rect.height + 14 } : { left, top: Math.max(12, rect.top - 190) };
  } else if (!rect) pos = { left: (vw - ancho) / 2, top: vh / 2 - 100 };

  return (
    <div className="fixed inset-0 z-[70]">
      <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} style={rect ? undefined : { background: 'rgba(28,25,23,.55)' }} />
      {rect && <div className="absolute pointer-events-none rounded-xl transition-all duration-200" style={{ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12, boxShadow: '0 0 0 9999px rgba(28,25,23,.55)' }} />}
      <div role="dialog" aria-label="Vista guiada" className="absolute bg-white rounded-2xl shadow-2xl p-5 modal-in" style={{ width: ancho, ...pos }}>
        <div className="flex items-center justify-between text-xs text-stone-400 mb-2"><span>Paso {i + 1} de {pasos.length}</span><button type="button" onClick={onClose} className="hover:text-stone-700">Salir</button></div>
        <h4 className="font-semibold text-stone-900">{p.titulo}</h4>
        <p className="text-sm text-stone-600 mt-1">{p.txt}</p>
        <div className="flex items-center justify-between mt-4">
          <div className="flex gap-1">{pasos.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-4 bg-unsa-guinda' : 'w-1.5 bg-stone-200'}`} />)}</div>
          <div className="flex gap-2">
            {i > 0 && <Btn sm onClick={() => setI(i - 1)}>Anterior</Btn>}
            <Btn sm variant="pri" onClick={() => (ult ? onClose() : setI(i + 1))}>{ult ? 'Finalizar' : 'Siguiente'}</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
