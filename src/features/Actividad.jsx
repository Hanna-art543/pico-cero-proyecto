import { useApp } from '../state/AppContext.jsx';
import { Titulo, Card, Tabla, Btn } from '../components/ui.jsx';
import { fmt } from '../core/index.js';

export default function Actividad() {
  const { state, dispatch, rol, confirmar, toast } = useApp();
  const reiniciar = async () => {
    if (!(await confirmar({ titulo: '¿Reiniciar los datos de demostración?', txt: 'Se borrarán todos los datos guardados en este navegador y se volverá a los datos de demostración.', okTxt: 'Reiniciar', danger: true }))) return;
    if (dispatch({ type: 'RESET_ALL' })) toast('Los datos volvieron a su estado inicial.', 'o', 'Datos reiniciados');
  };
  const ej = state.ejec.filter((e) => e.semestre === state.activo);
  return (
    <>
      <Titulo sub="Registro de eventos en este navegador (se conserva al recargar).">Actividad reciente</Titulo>
      <Card title={`Historial de ejecuciones del algoritmo (${ej.length})`}>
        <Tabla><thead><tr><th>Cuándo</th><th>Curso · actividad</th><th>Fuente</th><th>Peso</th><th>d₀ → recomendada</th><th>Costo</th><th>Alternativas (fecha · costo · carga resultante · sobrecargados)</th></tr></thead>
          <tbody>{ej.map((e) => (
            <tr key={e.id}><td className="text-xs whitespace-nowrap">{e.hora}</td><td className="text-xs">{e.cursoNombre} · {e.actividad}</td><td className="text-xs">{e.fuente}</td><td>{e.peso}</td>
              <td className="text-xs whitespace-nowrap">{fmt(e.d0)} → <b>{e.mejor ? fmt(e.mejor) : 'sin fecha válida'}</b></td><td>{e.costo ?? '—'}</td>
              <td className="text-xs">{e.alternativas.map(([d, c, g, n]) => `${fmt(d)} · ${c} · ${g}% · ${n}`).join('  |  ')}</td></tr>))}
            {!ej.length && <tr><td colSpan="7" className="text-stone-400">Aún no hay ejecuciones.</td></tr>}</tbody></Tabla>
      </Card>
      <Card title="Bitácora de eventos" right={rol === 'coord' && <Btn sm variant="danger" onClick={reiniciar}>Reiniciar datos de demostración</Btn>}>
        <Tabla><thead><tr><th>Cuándo</th><th>Evento</th></tr></thead><tbody>{state.log.map((l, i) => <tr key={i}><td className="text-xs text-stone-500 whitespace-nowrap">{l.t}</td><td>{l.txt}</td></tr>)}</tbody></Tabla>
      </Card>
    </>
  );
}
