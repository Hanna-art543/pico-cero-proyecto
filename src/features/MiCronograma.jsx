import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { yo, cursoDe } from '../state/selectors.js';
import { afecta, mapaPuntos, puntos, cargaInd, cargaGrupo, fmt, diff, tono } from '../core/index.js';
import { Titulo, Card, Btn, Peso, Dot, Semaforo, Tabla, Badge, pc } from '../components/ui.jsx';
import Calendario from '../components/Calendario.jsx';

export function EstadoAct({ fecha, hoy }) {
  const d = diff(hoy, fecha);
  return d < 0 ? <Badge kind="reem">Realizada</Badge> : d === 0 ? <Badge kind="vt">Hoy</Badge> : <Badge kind="tent">Pendiente · en {d} día{d > 1 ? 's' : ''}</Badge>;
}

export default function MiCronograma() {
  const { state, db } = useApp();
  const [pasadas, setPasadas] = useState(false);
  const s = yo(state), m = mapaPuntos(db), prm = state.prm, todos = db.estudiantes.map((x) => x.id), hoy = state.hoy;
  const as = db.acts.filter((a) => afecta(a, s, db)).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const npas = new Set(as.filter((a) => a.fecha < hoy).map((a) => a.fecha)).size;
  const dias = [...new Set(as.map((a) => a.fecha))].filter((d) => pasadas || d >= hoy);
  return (
    <>
      <Titulo sub={`${s.nombre} · ${s.cursos.map((c) => cursoDe(db, c).corto).join(', ')} · solo tus cursos matriculados. No puedes modificar fechas.`}>Mi cronograma individual</Titulo>
      <Card><Calendario db={db} cursos={s.cursos} est={s.id} prm={prm} hoy={hoy} /></Card>
      <Card title="Actividades y carga diaria" right={<Btn sm onClick={() => setPasadas(!pasadas)}>{pasadas ? 'Ocultar' : 'Mostrar'} fechas pasadas ({npas})</Btn>}>
        <Tabla>
          <thead><tr><th>Fecha</th><th>Curso</th><th>Actividad</th><th>Peso</th><th>Estado</th><th>Tu carga del día</th><th>Semáforo</th><th>Promedio de la escuela</th></tr></thead>
          <tbody>
            {dias.length === 0 && <tr><td colSpan="8" className="text-slate-500">Sin actividades pendientes.</td></tr>}
            {dias.map((d) => {
              const ad = as.filter((a) => a.fecha === d), pts = puntos(m, s.id, d), v = cargaInd(pts, prm.K);
              return ad.map((a, i) => (
                <tr key={a.id} className={d < hoy ? 'opacity-60' : ''}>
                  {i === 0 && <td rowSpan={ad.length} className="whitespace-nowrap font-semibold">{fmt(d)}</td>}
                  <td><Dot color={cursoDe(db, a.curso).color} />{cursoDe(db, a.curso).corto}</td><td>{a.nombre}</td><td><Peso p={a.peso} /></td><td><EstadoAct fecha={a.fecha} hoy={hoy} /></td>
                  {i === 0 && <><td rowSpan={ad.length}><b>{pts} pts · {pc(v)}</b></td><td rowSpan={ad.length}><Semaforo t={tono(prm, v)} /></td><td rowSpan={ad.length} className="text-slate-500">{pc(cargaGrupo(m, todos, d, prm.K))}</td></>}
                </tr>
              ));
            })}
          </tbody>
        </Tabla>
      </Card>
    </>
  );
}
