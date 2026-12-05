import { useApp } from '../state/AppContext.jsx';
import { cursoDe } from '../state/selectors.js';
import { matriculados, mapaPuntos, cargaGrupo, statsEnc, estadoEnc, fmt, fmtF } from '../core/index.js';
import { Titulo, Card, Btn, Tabla, Kpi, Kpis, descargarTexto, pc, r2 } from '../components/ui.jsx';
import { BadgeEnc } from './Encuestas.jsx';

export default function Ciclo() {
  const { state, db } = useApp();
  const m = mapaPuntos(db), hoy = state.hoy, prm = state.prm;
  const fechas = [...new Set(db.acts.map((a) => a.fecha))];
  const filas = db.cursos.filter((c) => !c.externo).map((c) => {
    const S = matriculados(db, c.id), es = db.encuestas.filter((e) => e.curso === c.id && e.estado !== 'borrador');
    const gs = fechas.map((d) => cargaGrupo(m, S, d, prm.K));
    const part = es.length ? es.reduce((t, e) => t + statsEnc(db, e).part, 0) / es.length : null;
    return { c, S: S.length, acts: db.acts.filter((a) => a.curso === c.id).length, enc: es.length, part, ejec: state.ejec.filter((e) => e.semestre === state.activo && e.curso === c.id).length,
      max: gs.length ? Math.max(...gs) : 0, rojos: gs.filter((g) => g >= prm.rojo).length };
  });
  const pub = db.encuestas.filter((e) => e.estado !== 'borrador');
  const ej = state.ejec.filter((e) => e.semestre === state.activo);
  const descargar = () => descargarTexto(`reporte_ciclo_${state.activo}.txt`, [
    `REPORTE DEL CICLO · ${state.activo} · hoy simulado ${fmtF(hoy)}`, '',
    ...filas.map((f) => `${f.c.corto}: ${f.S} matric., ${f.acts} actividades, ${f.enc} encuestas, participación ${f.part == null ? '—' : pc(100 * f.part)}, ${f.ejec} ejecuciones, carga máx. ${pc(f.max)}, ${f.rojos} días en rojo`)].join('\n'));
  return (
    <>
      <Titulo sub={`Semestre ${state.activo} · hoy simulado ${fmt(hoy)}`}>Estado del ciclo académico y reportes</Titulo>
      <Kpis><Kpi valor={db.cursos.length} label="Cursos" /><Kpi valor={db.estudiantes.length} label="Estudiantes" /><Kpi valor={db.acts.length} label="Actividades" /><Kpi valor={pub.length} label="Encuestas publicadas" /></Kpis>
      <Card title="Reporte por curso" right={<Btn sm onClick={descargar}>⬇ Descargar reporte del ciclo (.txt)</Btn>}>
        <Tabla><thead><tr><th>Curso</th><th>Docente(s)</th><th>Matric.</th><th>Actividades</th><th>Encuestas</th><th>Participación media</th><th>Ejecuciones</th><th>Carga máx. del grupo</th><th>Días en rojo</th></tr></thead>
          <tbody>{filas.map((f) => <tr key={f.c.id}><td>{f.c.corto}</td><td className="text-xs">{f.c.docentes.map((d) => (db.docentes[d] || { nombre: d }).nombre).join(', ')}</td><td>{f.S}</td><td>{f.acts}</td><td>{f.enc}</td><td>{f.part == null ? '—' : pc(100 * f.part)}</td><td>{f.ejec}</td><td>{pc(f.max)}</td><td>{f.rojos}</td></tr>)}</tbody></Tabla>
      </Card>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Encuestas del semestre">
          {pub.length ? <Tabla><thead><tr><th>Curso</th><th>Encuesta</th><th>Estado</th><th>Resp.</th><th>Vm</th></tr></thead><tbody>{pub.map((e) => { const s = statsEnc(db, e); return <tr key={e.id}><td>{cursoDe(db, e.curso).corto}</td><td className="text-xs">{e.titulo}</td><td><BadgeEnc e={e} hoy={hoy} /></td><td>{s.n}/{s.N}</td><td>{s.n ? r2(s.vm) : '—'}</td></tr>; })}</tbody></Tabla> : <p className="text-sm text-stone-500">Aún no hay encuestas publicadas.</p>}
        </Card>
        <Card title="Últimas ejecuciones del algoritmo">
          {ej.length ? <Tabla><thead><tr><th>Cuándo</th><th>Docente</th><th>Curso · actividad</th><th>d₀ → recomendada</th></tr></thead><tbody>{ej.slice(0, 10).map((e) => <tr key={e.id}><td className="text-xs whitespace-nowrap">{e.hora}</td><td className="text-xs">{(db.docentes[e.docente] || { nombre: e.docente }).nombre}</td><td className="text-xs">{e.cursoNombre} · {e.actividad}</td><td className="text-xs whitespace-nowrap">{fmt(e.d0)} → <b>{e.mejor ? fmt(e.mejor) : 'sin fecha válida'}</b></td></tr>)}</tbody></Tabla> : <p className="text-sm text-stone-500">Aún no se ha ejecutado el algoritmo en este semestre.</p>}
        </Card>
      </div>
    </>
  );
}
