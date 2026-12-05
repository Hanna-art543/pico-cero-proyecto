import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { yo, cursoDe } from '../state/selectors.js';
import { matriculados, statsEnc, estadoEnc, fmt } from '../core/index.js';
import { Titulo, Card, Btn, Tabla, Badge, Chips, Msg, r2, pc } from '../components/ui.jsx';
import { BadgeEnc } from './Encuestas.jsx';

export default function Seguimiento() {
  const { state, dispatch, db, user, toast } = useApp();
  const s = yo(state), todos = s.delegadoDe || [], hoy = state.hoy;
  const [fil, setFil] = useState('TODOS');
  const cursos = fil === 'TODOS' ? todos : todos.filter((c) => c === fil);
  const av = state.avisos.filter((a) => a.sem === state.activo && cursos.includes(a.curso));
  const recordar = (e) => {
    const pend = matriculados(db, e.curso).filter((x) => !e.participantes.some((p) => p.sid === x) && x !== user);
    if (!pend.length) return toast('Todos tus compañeros ya respondieron esta encuesta.', 'i', 'Sin pendientes');
    if (dispatch({ type: 'RECORDAR', id: e.id })) toast(`Se envió un recordatorio a ${pend.length} compañeros que aún no responden «${e.titulo}».`, 'o', 'Recordatorio enviado');
  };
  const avisar = (a) => { const i = state.avisos.indexOf(a); if (dispatch({ type: 'AVISAR', index: i })) toast(`Tus compañeros recibieron el aviso: «${a.nombre}» pasa del ${fmt(a.de)} al ${fmt(a.a)}.`, 'o', 'Aviso enviado'); };
  return (
    <>
      <Titulo sub="Como delegado/a ves la participación (quién respondió, no qué respondió) y los resultados agregados de las encuestas de tu curso.">Seguimiento del curso</Titulo>
      <Msg nivel="i">Los delegados <b>no crean ni publican encuestas</b>: eso lo hace el docente del curso. Aquí solo das seguimiento a la participación y avisas a tus compañeros.</Msg>
      <Card title="Mis cursos como delegado/a">
        <Chips valor={fil} onChange={setFil} opciones={[{ v: 'TODOS', label: 'Todos', sub: todos.length }, ...todos.map((c) => ({ v: c, label: cursoDe(db, c).corto, sub: matriculados(db, c).length + ' est.' }))]} />
      </Card>
      <Card kind="vt" title={<>Cambios de fecha para avisar <Badge kind="vt">Enlace con el docente</Badge></>}>
        {av.length ? <Tabla><thead><tr><th>Curso</th><th>Actividad</th><th>Cambio</th><th></th></tr></thead><tbody>{av.map((a, i) => (
          <tr key={i}><td>{cursoDe(db, a.curso).corto}</td><td>{a.nombre}</td><td>{fmt(a.de)} → <b>{fmt(a.a)}</b></td><td>{a.enviado ? <Badge kind="impl">Aviso enviado</Badge> : <Btn sm variant="vt" onClick={() => avisar(a)}>Avisar a compañeros</Btn>}</td></tr>))}</tbody></Tabla>
          : <p className="text-xs text-stone-500">Cuando un docente cambie una fecha de tu curso, aparecerá aquí.</p>}
      </Card>
      {cursos.map((id) => {
        const c = cursoDe(db, id), S = matriculados(db, id), es = db.encuestas.filter((e) => e.curso === id && e.estado !== 'borrador');
        return (
          <Card key={id} title={<span style={{ borderLeft: `5px solid ${c.color}`, paddingLeft: 8 }}>{c.nombre} <span className="text-xs font-normal text-stone-500">{S.length} matriculados · docente(s): {c.docentes.map((d) => (db.docentes[d] || { nombre: d }).nombre).join(', ')}</span></span>}>
            {es.length ? <Tabla><thead><tr><th>Encuesta</th><th>Estado</th><th>Participación</th><th>Vm</th><th>Pendientes</th><th></th></tr></thead><tbody>{es.map((e) => {
              const st2 = statsEnc(db, e), abierta = estadoEnc(e, hoy) === 'abierta';
              return <tr key={e.id}><td className="text-xs">{e.titulo}</td><td><BadgeEnc e={e} hoy={hoy} /></td><td>{st2.n}/{st2.N} ({pc(100 * st2.part)})</td><td>{st2.n >= 3 ? r2(st2.vm) : <span className="text-xs text-stone-400">desde 3 respuestas</span>}</td>
                <td className="text-xs">{S.filter((x) => !e.participantes.some((p) => p.sid === x)).length}</td><td>{abierta && <Btn sm onClick={() => recordar(e)}>Recordar a pendientes</Btn>}</td></tr>;
            })}</tbody></Tabla> : <p className="text-xs text-stone-500">Aún no hay encuestas publicadas en este curso.</p>}
          </Card>
        );
      })}
    </>
  );
}
