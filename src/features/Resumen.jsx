import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { alcance, esEst, cursoDe } from '../state/selectors.js';
import { ROLES } from '../state/permisos.js';
import { mapaPuntos, cargaGrupo, puntos, afecta, diasHabiles, addDays, fmt, fmtL, estadoEnc, TIPOS, tono } from '../core/index.js';
import { Titulo, Msg, Kpi, Kpis, Card, Btn, Peso, Dot, Semaforo, Tabla, pc } from '../components/ui.jsx';
import { Barras } from '../components/charts.jsx';
import { GrupoSelect } from '../components/Layout.jsx';

export default function Resumen({ irA }) {
  const { state, dispatch, db, rol, user } = useApp();
  const [grupo, setGrupo] = useState(null);
  const A = alcance(state, grupo), m = mapaPuntos(db), K = state.prm.K, est = esEst(rol), hoy = state.hoy;
  const serie = diasHabiles(db, hoy, 20).map((d) => ({ d, v: cargaGrupo(m, A.S, d, K) }));
  const max = serie.reduce((a, b) => (b.v > a.v ? b : a), { v: 0, d: hoy }), rojos = serie.filter((x) => x.v >= state.prm.rojo).length;
  const prox7 = Array.from({ length: 8 }, (_, i) => addDays(hoy, i));
  const sobre = A.S.filter((s) => prox7.some((d) => puntos(m, s, d) > K)).length;
  const encAb = db.encuestas.filter((e) => A.cursos.includes(e.curso) && estadoEnc(e, hoy) === 'abierta');
  const actsC = db.acts.filter((a) => A.cursos.includes(a.curso) && (!est || afecta(a, user, db)));
  const prox = actsC.filter((a) => a.fecha >= hoy && a.fecha <= addDays(hoy, 14)).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const alertas = serie.filter((x) => x.v >= state.prm.verde).map((x) => ({ ...x, as: db.acts.filter((a) => a.fecha === x.d && A.S.some((s) => afecta(a, s, db))) }));
  const notifs = state.notifs.filter((n) => n.para === user && !n.leida && n.sem === state.activo);
  const pend = est ? encAb.filter((e) => !e.participantes.some((p) => p.sid === user)) : [];
  return (
    <>
      <Titulo sub={`${ROLES[rol]} · ${A.etiqueta} · Hoy simulado ${fmtL(hoy)}`}>Resumen</Titulo>
      {rol !== 'estudiante' && rol !== 'delegado' && <div className="mb-3"><GrupoSelect db={db} valor={A.grupo} onChange={setGrupo} cursos={A.cursos} conTodos={rol === 'coord'} /></div>}
      {notifs.length > 0 && (
        <Msg nivel="w"><b>Notificaciones ({notifs.length})</b>
          <ul className="list-disc pl-5 text-xs my-1">{notifs.map((n, i) => <li key={i}>{n.txt} <span className="text-slate-500">· {n.fecha}</span></li>)}</ul>
          <Btn sm onClick={() => dispatch({ type: 'NOTIF_READ' })}>Marcar como leídas</Btn></Msg>
      )}
      {pend.length > 0 && <Msg nivel="w">Tienes <b>{pend.length}</b> encuesta(s) por responder. <Btn sm variant="vt" onClick={() => irA('encuestas')}>Responder</Btn></Msg>}
      <Msg><b>El sistema recomienda e informa; la decisión final es del docente.</b> Recomendación con Dijkstra al programar · encuestas de carga antes de cada actividad.</Msg>
      <Kpis>
        <Kpi valor={A.cursos.length} label={est ? 'Mis cursos' : 'Cursos'} />
        <Kpi valor={est ? 1 : A.S.length} label={est ? 'Estudiante' : 'Estudiantes del grupo'} />
        <Kpi valor={actsC.length} label="Actividades registradas" />
        <Kpi valor={pc(max.v)} label={`Carga máxima ${est ? '(tuya)' : 'del grupo'} · ${fmt(max.d)}`} />
        <Kpi valor={rojos} label="Días en rojo (próx. 4 semanas)" />
        <Kpi valor={encAb.length} label="Encuestas abiertas" />
        <Kpi valor={est ? (sobre ? 'Sí' : 'No') : sobre} label={est ? '¿Superas K en los próximos 7 días?' : 'Estudiantes sobrecargados (próx. 7 días)'} />
      </Kpis>
      <Card title={`Carga ${est ? 'diaria' : 'del grupo'} por día · próximas 4 semanas (G(d) con K = ${K})`}>
        {serie.length ? <Barras data={serie} prm={state.prm} /> : <p className="text-slate-500 text-sm">No quedan días hábiles en el semestre.</p>}
      </Card>
      <div className="grid md:grid-cols-2 gap-4">
        <Card title="Próximas actividades (14 días)">
          {prox.length ? <Tabla><thead><tr><th>Fecha</th><th>Curso</th><th>Actividad</th><th>Peso</th></tr></thead>
            <tbody>{prox.map((a) => <tr key={a.id}><td className="whitespace-nowrap">{fmt(a.fecha)}</td><td><Dot color={cursoDe(db, a.curso).color} />{cursoDe(db, a.curso).corto}</td><td>{a.nombre} <span className="text-xs text-slate-500">{TIPOS[a.tipo]}</span></td><td><Peso p={a.peso} /></td></tr>)}</tbody></Tabla>
            : <p className="text-slate-500 text-sm">No hay actividades en los próximos 14 días.</p>}
        </Card>
        <Card title="Alertas">
          {alertas.length ? alertas.map((x) => <Msg key={x.d} nivel={x.v >= state.prm.rojo ? 'e' : 'w'}><b>{fmtL(x.d)}:</b> {x.as.length} actividad(es) (pesos {x.as.map((a) => a.peso).join(', ')}) → carga {pc(x.v)} <Semaforo t={tono(state.prm, x.v)} /></Msg>)
            : <p className="text-slate-500 text-sm">Sin días en amarillo o rojo en las próximas 4 semanas.</p>}
        </Card>
      </div>
    </>
  );
}
