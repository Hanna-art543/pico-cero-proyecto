import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { misCursos, cursoDe, yo } from '../state/selectors.js';
import { matriculados, afecta, fmt, fmtL, TIPOS, PESOS, diff } from '../core/index.js';
import { Titulo, Card, Btn, Peso, Tabla, Msg, Field, inputCls, Badge } from '../components/ui.jsx';
import { EstadoAct } from './MiCronograma.jsx';

export default function MisCursos({ irA }) {
  const { state, dispatch, db, rol, toast } = useApp();
  const [edit, setEdit] = useState(null);
  const ids = misCursos(state), doc = rol === 'docente', hoy = state.hoy;
  const guardar = () => {
    if (!edit.nombre.trim()) return toast('Ingrese un nombre', 'e');
    if (dispatch({ type: 'ACT_UPDATE', id: edit.id, nombre: edit.nombre.trim(), tipo: edit.tipo, peso: edit.peso })) { setEdit(null); toast('✔ Actividad actualizada'); }
  };
  return (
    <>
      <Titulo sub={doc ? `Cursos asignados en el semestre ${state.activo}. Puede gestionar las actividades de sus cursos.` : `Cursos en los que estás matriculado/a en el semestre ${state.activo}.`}>Mis cursos</Titulo>
      {!ids.length && <Msg nivel="w">No tiene cursos en este semestre.</Msg>}
      {ids.map((id) => {
        const c = cursoDe(db, id), N = matriculados(db, id).length, as = db.acts.filter((a) => a.curso === id && (doc || afecta(a, state.sesion.user, db))).sort((a, b) => a.fecha.localeCompare(b.fecha));
        return (
          <Card key={id} title={<span style={{ borderLeft: `5px solid ${c.color}`, paddingLeft: 8 }}>{c.nombre} <span className="text-xs font-normal text-slate-500">{c.codigo} · {c.cr} créditos · {N} matriculados</span></span>}
            right={doc && <Btn sm variant="pri" onClick={() => irA('registrar')}>➕ Nueva actividad</Btn>}>
            {c.horario && <p className="text-xs text-slate-500 mb-2">Horario: {c.horario}</p>}
            <Tabla><thead><tr><th>Fecha</th><th>Actividad</th><th>Tipo</th><th>Peso</th><th>Estado</th>{doc && <th></th>}</tr></thead>
              <tbody>{as.map((a) => edit?.id === a.id ? (
                <tr key={a.id}><td>{fmt(a.fecha)}</td>
                  <td><input className={inputCls} value={edit.nombre} onChange={(e) => setEdit({ ...edit, nombre: e.target.value })} /></td>
                  <td><select className={inputCls} value={edit.tipo} onChange={(e) => setEdit({ ...edit, tipo: e.target.value })}>{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
                  <td><select className={inputCls} value={edit.peso} onChange={(e) => setEdit({ ...edit, peso: +e.target.value })}>{PESOS.map((p) => <option key={p.p} value={p.p}>{p.p} · {p.n}</option>)}</select></td>
                  <td /><td className="whitespace-nowrap"><Btn sm variant="ok" onClick={guardar}>Guardar</Btn> <Btn sm onClick={() => setEdit(null)}>Cancelar</Btn></td></tr>
              ) : (
                <tr key={a.id}><td className="whitespace-nowrap">{fmt(a.fecha)}</td><td>{a.nombre}</td><td>{TIPOS[a.tipo]}</td><td><Peso p={a.peso} /></td><td><EstadoAct fecha={a.fecha} hoy={hoy} /></td>
                  {doc && <td className="whitespace-nowrap">
                    <Btn sm onClick={() => setEdit({ id: a.id, nombre: a.nombre, tipo: a.tipo, peso: a.peso })}>Editar</Btn>{' '}
                    <Btn sm disabled={a.fecha <= hoy} title="Abre el registro con la recomendación de Dijkstra" onClick={() => { sessionStorage.setItem('cca_editar', a.id); irA('registrar'); }}>Cambiar fecha</Btn>{' '}
                    <Btn sm variant="danger" onClick={() => window.confirm(`¿Eliminar «${a.nombre}»?`) && dispatch({ type: 'ACT_DELETE', id: a.id })}>Eliminar</Btn></td>}
                </tr>))}
                {!as.length && <tr><td colSpan="6" className="text-slate-500">Sin actividades registradas.</td></tr>}
              </tbody></Tabla>
          </Card>
        );
      })}
    </>
  );
}
