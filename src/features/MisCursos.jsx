import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { misCursos, cursoDe } from '../state/selectors.js';
import { matriculados, afecta, fmt, TIPOS, PESOS, validarLimite, mensajeLimite, claseExamen, LIMITES } from '../core/index.js';
import { Titulo, Card, Btn, Peso, Tabla, Msg, Badge, Vacio, inputCls } from '../components/ui.jsx';
import PanelSilabo, { SilaboLink } from '../components/Silabo.jsx';
import { EstadoAct } from './MiCronograma.jsx';

export default function MisCursos({ irA }) {
  const { state, dispatch, db, rol, toast, modal, confirmar } = useApp();
  const [edit, setEdit] = useState(null), [silabo, setSilabo] = useState(null);
  const ids = misCursos(state), doc = rol === 'docente', hoy = state.hoy;

  const guardar = () => {
    const a = db.acts.find((x) => x.id === edit.id);
    if (!edit.nombre.trim()) return toast('Escriba un nombre para la actividad.', 'e', 'Falta el nombre');
    const L = validarLimite(db, { curso: a.curso, tipo: edit.tipo, nombre: edit.nombre, excluirId: a.id });
    if (!L.ok) return modal({ nivel: 'w', ...mensajeLimite(L, cursoDe(db, a.curso).corto) });
    if (dispatch({ type: 'ACT_UPDATE', id: edit.id, nombre: edit.nombre.trim(), tipo: edit.tipo, peso: edit.peso })) {
      setEdit(null); toast(`«${edit.nombre.trim()}» se guardó con peso ${edit.peso}.`, 'o', 'Actividad actualizada');
    }
  };
  const eliminar = async (a) => {
    if (!(await confirmar({ titulo: '¿Eliminar esta actividad?', txt: `Se eliminará «${a.nombre}» del cronograma de los estudiantes.`, okTxt: 'Eliminar', danger: true }))) return;
    if (dispatch({ type: 'ACT_DELETE', id: a.id })) toast(`«${a.nombre}» se eliminó del cronograma.`, 'o', 'Actividad eliminada');
  };

  return (
    <>
      <Titulo sub={doc ? 'Gestione las actividades de sus cursos.' : 'Cursos en los que estás matriculado/a.'}>Mis cursos</Titulo>
      {!ids.length && <Msg nivel="w">No tiene cursos en este semestre.</Msg>}
      {ids.map((id) => {
        const c = cursoDe(db, id), N = matriculados(db, id).length, as = db.acts.filter((a) => a.curso === id && (doc || afecta(a, state.sesion.user, db))).sort((a, b) => a.fecha.localeCompare(b.fecha));
        const nEx = as.filter((a) => claseExamen(a) === 'examen').length, nSu = as.filter((a) => claseExamen(a) === 'sustitutorio').length;
        const lleno = nEx >= LIMITES.examen && nSu >= LIMITES.sustitutorio;
        return (
          <Card key={id} title={<span className="flex items-center gap-2"><span className="w-1 h-5 rounded-full" style={{ background: c.color }} />{c.nombre}</span>}
            right={doc ? <span className="flex gap-1.5"><Btn sm onClick={() => setSilabo(silabo === id ? null : id)}>Sílabo</Btn><Btn sm variant="pri" onClick={() => irA('registrar')}>Nueva actividad</Btn></span> : <SilaboLink curso={c} />}>
            <p className="text-xs text-stone-400 mb-3">{c.codigo} · {c.cr} créditos · {N} matriculados{c.horario ? ` · ${c.horario}` : ''}
              {doc && <> · Exámenes {nEx}/{LIMITES.examen} · Sustitutorio {nSu}/{LIMITES.sustitutorio}{lleno && <> <Badge kind="tent">Completo: solo cambiar fechas</Badge></>}</>}</p>
            {doc && silabo === id && <div className="mb-3"><PanelSilabo curso={c} onClose={() => setSilabo(null)} /></div>}
            <Tabla><thead><tr><th>Fecha</th><th>Actividad</th><th>Tipo</th><th>Peso</th><th>Estado</th>{doc && <th></th>}</tr></thead>
              <tbody>{as.map((a) => edit?.id === a.id ? (
                <tr key={a.id}><td>{fmt(a.fecha)}</td>
                  <td><input className={inputCls} value={edit.nombre} onChange={(e) => setEdit({ ...edit, nombre: e.target.value })} /></td>
                  <td><select className={inputCls} value={edit.tipo} onChange={(e) => setEdit({ ...edit, tipo: e.target.value })}>{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
                  <td><select className={inputCls} value={edit.peso} onChange={(e) => setEdit({ ...edit, peso: +e.target.value })}>{PESOS.map((p) => <option key={p.p} value={p.p}>{p.p} · {p.n}</option>)}</select></td>
                  <td /><td className="whitespace-nowrap space-x-1"><Btn sm variant="pri" onClick={guardar}>Guardar</Btn><Btn sm onClick={() => setEdit(null)}>Cancelar</Btn></td></tr>
              ) : (
                <tr key={a.id}><td className="whitespace-nowrap">{fmt(a.fecha)}</td><td>{a.nombre}</td><td className="text-stone-500">{TIPOS[a.tipo]}</td><td><Peso p={a.peso} /></td><td><EstadoAct fecha={a.fecha} hoy={hoy} /></td>
                  {doc && <td className="whitespace-nowrap space-x-1">
                    <Btn sm onClick={() => setEdit({ id: a.id, nombre: a.nombre, tipo: a.tipo, peso: a.peso })}>Editar</Btn>
                    <Btn sm disabled={a.fecha <= hoy} title="Abre el registro con la recomendación de fechas" onClick={() => { try { sessionStorage.setItem('cca_editar', a.id); } catch { /* sin storage */ } irA('registrar'); }}>Cambiar fecha</Btn>
                    <Btn sm variant="danger" onClick={() => eliminar(a)}>Eliminar</Btn></td>}
                </tr>))}
                {!as.length && <tr><td colSpan="6"><Vacio>Sin actividades registradas.</Vacio></td></tr>}
              </tbody></Tabla>
          </Card>
        );
      })}
    </>
  );
}
