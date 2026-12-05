import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { ciclosActivos, semanasSem, estadoSemanal, statsSemanal, lecturaSemanal, etiquetaCiclo, fmt, fmtF } from '../core/index.js';
import { Titulo, Card, Chips, Tabla, Kpi, Kpis, Msg, pc, r2 } from '../components/ui.jsx';

const COL = { baja: '#2E7D32', moderada: '#E0A800', alta: '#C62828', nd: '#D6D3D1' };
const TXT = { baja: 'text-emerald-700', moderada: 'text-amber-700', alta: 'text-red-700', nd: 'text-stone-400' };

function GraficoSemanal({ filas }) {
  const W = 56 + filas.length * 34, H = 190, base = 150, alto = 120, y = (v) => base - (alto * (v - 1)) / 4;
  return (
    <div className="overflow-x-auto">
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: Math.max(W, 520) }}>
        {[1, 2, 3, 4, 5].map((v) => <g key={v}><line className="ax" x1="34" x2={W} y1={y(v)} y2={y(v)} opacity={v === 1 ? 1 : 0.25} /><text x="26" y={y(v) + 3} textAnchor="end">{v}</text></g>)}
        <line x1="34" x2={W} y1={y(2.5)} y2={y(2.5)} stroke="#2E7D32" strokeDasharray="3 3" opacity=".6" />
        <line x1="34" x2={W} y1={y(3.5)} y2={y(3.5)} stroke="#C62828" strokeDasharray="3 3" opacity=".6" />
        {filas.map((f, i) => {
          const x = 44 + i * 34, l = lecturaSemanal(f.st.prom);
          return <g key={f.w.n}>
            {f.st.prom != null && <rect x={x} y={y(f.st.prom)} width="22" height={base - y(f.st.prom)} rx="3" fill={COL[l.nivel]}><title>{`Semana ${f.w.n}: promedio ${r2(f.st.prom)} · ${f.st.n}/${f.st.N} respuestas`}</title></rect>}
            <text x={x + 11} y={base + 16} textAnchor="middle">S{f.w.n}</text>
          </g>;
        })}
      </svg>
    </div>
  );
}

export default function CargaSemestral() {
  const { state, db } = useApp();
  const ciclos = ciclosActivos(state.plan, db), hoy = state.hoy;
  const [sel, setSel] = useState(null);
  const n = ciclos.includes(sel) ? sel : ciclos[0];
  if (!ciclos.length) return <><Titulo sub="Carga percibida por semestre.">Carga académica</Titulo><Msg nivel="w">El periodo aún no tiene estudiantes matriculados en cursos con ciclo definido.</Msg></>;
  const todas = semanasSem(db);
  const filas = todas.map((w) => ({ w, est: estadoSemanal(w, hoy), st: statsSemanal(state.plan, db, w.ini, n) }));
  const cerradas = filas.filter((f) => f.est === 'cerrada' && f.st.n > 0);
  const ult = cerradas[cerradas.length - 1], pico = cerradas.length ? cerradas.reduce((a, b) => (b.st.prom > a.st.prom ? b : a)) : null;
  const media = cerradas.length ? cerradas.reduce((t, f) => t + f.st.prom, 0) / cerradas.length : null;
  const ultAbierta = filas.find((f) => f.est === 'abierta');
  return (
    <>
      <Titulo sub="Percepción de los estudiantes de cada semestre: promedio de la encuesta semanal (1 = semana liviana · 5 = semana muy cargada).">Carga académica</Titulo>
      <div className="mb-3"><Chips valor={n} onChange={setSel} opciones={ciclos.map((c) => ({ v: c, label: `${etiquetaCiclo(c).split(' · ')[1]} semestre` }))} /></div>
      <Kpis>
        <Kpi valor={ult ? r2(ult.st.prom) : '—'} label={ult ? `Última semana cerrada (S${ult.w.n})` : 'Última semana cerrada'} />
        <Kpi valor={media != null ? r2(media) : '—'} label="Promedio del periodo" />
        <Kpi valor={pico ? `S${pico.w.n} · ${r2(pico.st.prom)}` : '—'} label="Semana más cargada" />
        <Kpi valor={ult ? pc(100 * ult.st.part) : '—'} label="Participación última semana" />
      </Kpis>
      {ultAbierta && <Msg nivel="i">La encuesta de la semana {ultAbierta.w.n} está abierta hasta el {fmt(ultAbierta.w.cierra)}: {ultAbierta.st.n} de {ultAbierta.st.N} estudiantes respondieron.</Msg>}
      <Card title={`Promedio semanal · ${etiquetaCiclo(n)}`}>
        <GraficoSemanal filas={filas} />
        <p className="text-xs text-stone-500 mt-1">Verde &lt; 2,5 · amarillo 2,5–3,4 · rojo ≥ 3,5. Solo se grafican semanas con respuestas.</p>
      </Card>
      <Card title="Detalle por semana">
        <Tabla><thead><tr><th>Semana</th><th>Fechas</th><th>Estado</th><th>Respuestas</th><th>Promedio</th><th>Lectura</th></tr></thead>
          <tbody>{filas.map((f) => { const l = lecturaSemanal(f.st.prom); return (
            <tr key={f.w.n}><td>S{f.w.n}</td><td className="text-xs whitespace-nowrap">{fmtF(f.w.ini)} – {fmtF(f.w.fin)}</td>
              <td className="text-xs">{f.est === 'abierta' ? 'Abierta' : f.est === 'programada' ? `Se abre el ${fmt(f.w.abre)}` : 'Cerrada'}</td>
              <td>{f.st.n}/{f.st.N}</td><td>{f.st.n ? r2(f.st.prom) : '—'}</td><td className={`text-xs font-semibold ${TXT[l.nivel]}`}>{l.t}</td></tr>); })}</tbody></Tabla>
      </Card>
      {ciclos.length > 1 && (
        <Card title="Comparación entre semestres (última semana cerrada)">
          <Tabla><thead><tr><th>Semestre</th><th>Respuestas</th><th>Promedio</th></tr></thead><tbody>{ciclos.map((c) => {
            const w = [...todas].reverse().find((x) => estadoSemanal(x, hoy) === 'cerrada' && statsSemanal(state.plan, db, x.ini, c).n > 0), st = w && statsSemanal(state.plan, db, w.ini, c);
            return <tr key={c}><td>{etiquetaCiclo(c)}</td><td>{st ? `${st.n}/${st.N} (S${w.n})` : '—'}</td><td>{st ? r2(st.prom) : '—'}</td></tr>; })}</tbody></Tabla>
        </Card>
      )}
      <p className="text-xs text-stone-500">Para ver la carga de un curso concreto (actividades por día y cursos que chocan), cada docente usa su pantalla de Carga académica.</p>
    </>
  );
}
